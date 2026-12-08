import {
  isRecord,
  isSafeEntryId,
  isValidLanguageId,
  parseEntryProgress,
  type EntryProgress,
  type ProgressState,
} from "./store";

/** Export and import of progress as a small JSON file. Never throws. */

export const TRANSFER_FORMAT = "sikho-progress";
export const TRANSFER_VERSION = 1;
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
const MAX_ENTRIES_PER_LANGUAGE = 100_000;

export interface TransferFile {
  format: typeof TRANSFER_FORMAT;
  version: typeof TRANSFER_VERSION;
  exportedAt: string;
  languages: Record<string, { datasetMajor: number; entries: Record<string, EntryProgress> }>;
}

export function buildExport(states: ProgressState[], now: string): TransferFile {
  const languages: TransferFile["languages"] = {};
  for (const state of states) {
    if (Object.keys(state.entries).length === 0) continue;
    languages[state.languageId] = { datasetMajor: state.datasetMajor, entries: { ...state.entries } };
  }
  return { format: TRANSFER_FORMAT, version: TRANSFER_VERSION, exportedAt: now, languages };
}

export function serializeExport(file: TransferFile): string {
  return JSON.stringify(file, null, 2);
}

export function exportFileName(now: string): string {
  return `sikho-progress-${now.slice(0, 10)}.json`;
}

export interface ParsedLanguage {
  languageId: string;
  datasetMajor: number;
  entries: Record<string, EntryProgress>;
  /** Entry ids in the file that are not in the current dataset. Kept, but reported. */
  unknownIds: string[];
}

export type ParseResult = { ok: true; languages: ParsedLanguage[]; warnings: string[] } | { ok: false; error: string };

/**
 * @param knownIds ids present in each dataset the site currently has loaded,
 *   keyed by language id. Languages missing from this map are not checked.
 */
export function parseImport(text: string, knownIds: Record<string, ReadonlySet<string>> = {}): ParseResult {
  if (text.length > MAX_IMPORT_BYTES) return { ok: false, error: "That file is too large to be a Sikho progress file." };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "That file is not valid JSON, so it cannot be a Sikho progress file." };
  }
  if (!isRecord(data)) return { ok: false, error: "That file does not look like a Sikho progress file." };
  if (data.format !== TRANSFER_FORMAT) return { ok: false, error: "That file is not a Sikho progress export." };
  if (data.version !== TRANSFER_VERSION) {
    return { ok: false, error: `That progress file uses version ${String(data.version)}, which this site cannot read.` };
  }
  if (!isRecord(data.languages)) return { ok: false, error: "That progress file has no languages section." };

  const languages: ParsedLanguage[] = [];
  for (const [languageId, value] of Object.entries(data.languages)) {
    if (!isValidLanguageId(languageId)) return { ok: false, error: `The language id "${languageId.slice(0, 40)}" is not valid.` };
    if (!isRecord(value) || !isRecord(value.entries)) {
      return { ok: false, error: `The progress for "${languageId}" is not in the expected shape.` };
    }
    const major = value.datasetMajor;
    if (typeof major !== "number" || !Number.isInteger(major) || major < 0) {
      return { ok: false, error: `The dataset version for "${languageId}" is missing or invalid.` };
    }
    const raw = Object.entries(value.entries);
    if (raw.length > MAX_ENTRIES_PER_LANGUAGE) return { ok: false, error: `Too many entries for "${languageId}".` };
    const entries: Record<string, EntryProgress> = {};
    const unknownIds: string[] = [];
    const known = knownIds[languageId];
    for (const [id, entry] of raw) {
      if (!isSafeEntryId(id)) return { ok: false, error: `An entry id for "${languageId}" is not valid.` };
      const parsed = parseEntryProgress(entry);
      if (!parsed) return { ok: false, error: `Entry "${id.slice(0, 40)}" for "${languageId}" has an unknown status or date.` };
      entries[id] = parsed;
      if (known && !known.has(id)) unknownIds.push(id);
    }
    languages.push({ languageId, datasetMajor: major, entries, unknownIds });
  }

  const warnings: string[] = [];
  for (const language of languages) {
    if (language.unknownIds.length > 0) {
      warnings.push(
        `${language.unknownIds.length} saved word${language.unknownIds.length === 1 ? "" : "s"} for ${language.languageId} are not in the current word list. They were kept but are not counted.`,
      );
    }
  }
  return { ok: true, languages, warnings };
}

export type ImportMode = "merge" | "replace";

/**
 * Combines a parsed language with what is already saved. Merge keeps the newer
 * record per word; replace discards the existing record for that language.
 */
export function applyImport(existing: ProgressState, incoming: ParsedLanguage, mode: ImportMode): ProgressState {
  if (mode === "replace") {
    return { ...existing, datasetMajor: incoming.datasetMajor, entries: { ...incoming.entries } };
  }
  const entries = { ...existing.entries };
  for (const [id, entry] of Object.entries(incoming.entries)) {
    const current = entries[id];
    if (!current || Date.parse(entry.updatedAt) > Date.parse(current.updatedAt)) entries[id] = entry;
  }
  return { ...existing, entries };
}

export interface ImportSummary {
  ok: boolean;
  errors: string[];
  warnings: string[];
  /** Entries applied, across every language in the file. */
  importedCount: number;
  unknownCount: number;
  languageIds: string[];
}

/** Convenience: parse and apply in one call. `load` supplies existing state per language. */
export function runImport(
  text: string,
  mode: ImportMode,
  load: (languageId: string, datasetMajor: number) => ProgressState,
  knownIds: Record<string, ReadonlySet<string>> = {},
): { summary: ImportSummary; next: ProgressState[] } {
  const parsed = parseImport(text, knownIds);
  if (!parsed.ok) {
    return {
      summary: { ok: false, errors: [parsed.error], warnings: [], importedCount: 0, unknownCount: 0, languageIds: [] },
      next: [],
    };
  }
  const next = parsed.languages.map((language) => applyImport(load(language.languageId, language.datasetMajor), language, mode));
  return {
    summary: {
      ok: true,
      errors: [],
      warnings: parsed.warnings,
      importedCount: parsed.languages.reduce((sum, l) => sum + Object.keys(l.entries).length, 0),
      unknownCount: parsed.languages.reduce((sum, l) => sum + l.unknownIds.length, 0),
      languageIds: parsed.languages.map((l) => l.languageId),
    },
    next,
  };
}
