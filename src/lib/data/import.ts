import Papa from "papaparse";
import { DatasetMetaSchema, PART_OF_SPEECH, ENTRY_VALIDATION_LEVELS, VocabularyEntrySchema, RegisterSchema, type Dataset, type VocabularyEntry } from "@/lib/schema/dataset";
import { COLUMNS } from "@/lib/downloads/tabular";

/**
 * Turns a contributor's CSV or JSON into a dataset file. The rule is simple:
 * read what is there, report what is missing, and never invent a translation,
 * rank, source, or id. The one exception is an id prefix the caller passes
 * explicitly (`generateIdPrefix`).
 */

export interface ImportIssue {
  level: "error" | "warning";
  /** 1-based spreadsheet row for CSV, or 1-based entry position for JSON. */
  row: number | null;
  message: string;
}

export interface ImportResult {
  entries: VocabularyEntry[];
  issues: ImportIssue[];
}

export interface ImportOptions {
  /** When set, a missing id becomes `<prefix>-<rank padded to 4 digits>`. Off by default. */
  generateIdPrefix?: string | null;
  /** Number reported for the first row. Use 2 for CSV so messages match spreadsheet rows (row 1 is the header). */
  firstRowNumber?: number;
}

/** Known CSV headers: the export columns, plus two extras an exported file does not carry. */
export const CSV_HEADERS = [...COLUMNS.map((column) => column.header), "sources", "validation", "example_validated"] as const;

/** A loosely typed row from either input format, before validation. */
type Raw = Record<string, unknown>;

export function parseCsvText(text: string): { rows: Raw[]; issues: ImportIssue[] } {
  // Strip a UTF-8 byte-order mark; Excel adds one and it would corrupt the first header.
  const clean = text.replace(/^﻿/, "");
  const parsed = Papa.parse<Record<string, string>>(clean, { header: true, skipEmptyLines: "greedy", transformHeader: (header) => header.trim().toLowerCase() });
  const issues: ImportIssue[] = parsed.errors
    .filter((error) => error.code !== "TooFewFields" && error.code !== "TooManyFields")
    .map((error) => ({ level: "error" as const, row: typeof error.row === "number" ? error.row + 2 : null, message: `CSV parse problem: ${error.message}` }));
  const unknown = (parsed.meta.fields ?? []).filter((field) => field && !(CSV_HEADERS as readonly string[]).includes(field));
  if (unknown.length > 0) issues.push({ level: "warning", row: null, message: `Ignored unknown column(s): ${unknown.join(", ")}.` });
  return { rows: parsed.data, issues };
}

function text(value: unknown): string {
  return typeof value === "string" ? value.normalize("NFC").trim() : "";
}

function orNull(value: unknown): string | null {
  const result = text(value);
  return result === "" ? null : result;
}

function splitList(value: unknown, separator: RegExp): string[] {
  return text(value)
    .split(separator)
    .map((part) => part.trim())
    .filter((part) => part !== "");
}

function parseBoolean(value: unknown): boolean | null {
  const normalized = text(value).toLowerCase();
  if (["true", "yes", "y", "1"].includes(normalized)) return true;
  if (["false", "no", "n", "0", ""].includes(normalized)) return false;
  return null;
}

/** Maps one CSV row (export column names) to the entry shape. Absent optional cells become null or empty. */
export function csvRowToRaw(row: Raw): Raw {
  const nativeExample = text(row.example_native);
  const englishExample = text(row.example_english);
  const hasExample = nativeExample !== "" || englishExample !== "";
  const validated = parseBoolean(row.example_validated);
  return {
    id: text(row.entry_id) || undefined,
    rank: text(row.rank) === "" ? undefined : Number(text(row.rank)),
    native: text(row.native),
    romanization: text(row.romanization),
    pronunciation: text(row.pronunciation),
    translation: text(row.english),
    alternativeTranslations: splitList(row.alternative_meanings, /;/),
    partOfSpeech: orNull(row.part_of_speech)?.toLowerCase() ?? null,
    lemma: orNull(row.lemma),
    usageNotes: orNull(row.usage_notes),
    register: orNull(row.register)?.toLowerCase() ?? null,
    dialect: orNull(row.dialect),
    example: hasExample
      ? { native: nativeExample, romanization: orNull(row.example_romanization), translation: englishExample, validated: validated === true }
      : null,
    sources: splitList(row.sources, /[;,]/),
    validation: orNull(row.validation)?.toLowerCase() ?? undefined,
    __badValidatedFlag: validated === null,
  };
}

/** Fills only fields that are optional by nature. Required fields stay undefined so validation reports them. */
function withOptionalDefaults(raw: Raw): Raw {
  return {
    alternativeTranslations: [],
    partOfSpeech: null,
    lemma: null,
    usageNotes: null,
    register: null,
    dialect: null,
    example: null,
    sources: [],
    validation: "unreviewed",
    ...Object.fromEntries(Object.entries(raw).filter(([, value]) => value !== undefined)),
  };
}

function describeZodIssues(error: { issues: Array<{ path: PropertyKey[]; message: string }> }): string {
  return error.issues.map((issue) => `${issue.path.length > 0 ? issue.path.join(".") : "entry"}: ${issue.message}`).join("; ");
}

/** Validates raw rows into entries. Invalid rows are reported and left out of `entries`. */
export function importEntries(rows: Raw[], options: ImportOptions = {}): ImportResult {
  const issues: ImportIssue[] = [];
  const entries: VocabularyEntry[] = [];
  const prefix = options.generateIdPrefix ?? null;
  if (prefix !== null && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(prefix)) {
    issues.push({ level: "error", row: null, message: `--generate-ids prefix "${prefix}" must be lowercase letters, digits, and hyphens.` });
    return { entries, issues };
  }

  rows.forEach((source, index) => {
    const position = index + (options.firstRowNumber ?? 1);
    const { __badValidatedFlag, ...raw } = source as Raw & { __badValidatedFlag?: boolean };
    const merged = withOptionalDefaults(raw);
    if (__badValidatedFlag) issues.push({ level: "error", row: position, message: "example_validated must be true or false." });

    if ((merged.id === undefined || merged.id === "") && prefix !== null && typeof merged.rank === "number" && Number.isInteger(merged.rank) && merged.rank > 0) {
      merged.id = `${prefix}-${String(merged.rank).padStart(4, "0")}`;
    }
    if (typeof merged.partOfSpeech === "string" && !(PART_OF_SPEECH as readonly string[]).includes(merged.partOfSpeech)) {
      issues.push({ level: "error", row: position, message: `Unknown part_of_speech "${merged.partOfSpeech}". Allowed: ${PART_OF_SPEECH.join(", ")}.` });
      return;
    }
    if (typeof merged.register === "string" && !RegisterSchema.safeParse(merged.register).success) {
      issues.push({ level: "error", row: position, message: `Unknown register "${merged.register}". Allowed: ${RegisterSchema.options.join(", ")}.` });
      return;
    }
    if (typeof merged.validation === "string" && !(ENTRY_VALIDATION_LEVELS as readonly string[]).includes(merged.validation)) {
      issues.push({ level: "error", row: position, message: `Unknown validation level "${merged.validation}". Allowed: ${ENTRY_VALIDATION_LEVELS.join(", ")}.` });
      return;
    }

    const missing: string[] = [];
    if (merged.id === undefined || merged.id === "") missing.push("entry_id (pass --generate-ids <prefix> to derive ids from ranks)");
    if (merged.rank === undefined || Number.isNaN(merged.rank)) missing.push("rank");
    if (!merged.native) missing.push("native");
    if (!merged.romanization) missing.push("romanization");
    if (!merged.pronunciation) missing.push("pronunciation");
    if (!merged.translation) missing.push("english");
    if (missing.length > 0) {
      issues.push({ level: "error", row: position, message: `Missing required field(s): ${missing.join(", ")}. Nothing is filled in automatically.` });
      return;
    }

    const parsed = VocabularyEntrySchema.safeParse(merged);
    if (!parsed.success) {
      issues.push({ level: "error", row: position, message: describeZodIssues(parsed.error) });
      return;
    }
    entries.push(parsed.data);
  });

  const uncited = entries.filter((entry) => entry.sources.length === 0).length;
  if (uncited > 0) {
    issues.push({ level: "warning", row: null, message: `${uncited} entries cite no source. Add a "sources" column (source ids from the meta file) before publication.` });
  }
  const unreviewed = entries.filter((entry) => entry.validation === "unreviewed").length;
  if (unreviewed > 0) {
    issues.push({ level: "warning", row: null, message: `${unreviewed} entries are "unreviewed". Publication requires "reviewed" or better.` });
  }
  return { entries, issues };
}

/** Accepts an array of entries, or an object with an `entries` array (a whole dataset file works too). */
export function jsonToRaw(value: unknown): { rows: Raw[]; issues: ImportIssue[] } {
  const list = Array.isArray(value) ? value : value && typeof value === "object" && Array.isArray((value as { entries?: unknown }).entries) ? (value as { entries: unknown[] }).entries : null;
  if (!list) return { rows: [], issues: [{ level: "error", row: null, message: "JSON input must be an array of entries or an object with an entries array." }] };
  const issues: ImportIssue[] = [];
  const rows: Raw[] = [];
  list.forEach((item, index) => {
    if (item && typeof item === "object" && !Array.isArray(item)) rows.push(item as Raw);
    else issues.push({ level: "error", row: index + 1, message: "Entry must be an object." });
  });
  return { rows, issues };
}

export interface BuildDatasetInput {
  meta: unknown;
  languageId: string;
  entries: VocabularyEntry[];
}

export type BuildDatasetResult = { dataset: Dataset; issues: ImportIssue[] } | { dataset: null; issues: ImportIssue[] };

/**
 * Combines dataset-level metadata with entries. `kind` defaults to "production"
 * and validation to a draft with no reviewers, unless the meta file says otherwise.
 */
export function buildImportedDataset({ meta, languageId, entries }: BuildDatasetInput): BuildDatasetResult {
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) {
    return { dataset: null, issues: [{ level: "error", row: null, message: "The meta file must be a JSON object." }] };
  }
  const given = meta as Record<string, unknown>;
  if (given.languageId !== undefined && given.languageId !== languageId) {
    return { dataset: null, issues: [{ level: "error", row: null, message: `meta.languageId "${String(given.languageId)}" does not match --language "${languageId}".` }] };
  }
  const withDefaults = {
    kind: "production",
    validation: { status: "draft", reviewers: [], notes: null },
    ...given,
    languageId,
  };
  const parsed = DatasetMetaSchema.safeParse(withDefaults);
  if (!parsed.success) {
    return { dataset: null, issues: parsed.error.issues.map((issue) => ({ level: "error" as const, row: null, message: `meta.${issue.path.join(".") || "(root)"}: ${issue.message}` })) };
  }
  if (entries.length === 0) {
    return { dataset: null, issues: [{ level: "error", row: null, message: "No valid entries to write." }] };
  }
  const sorted = [...entries].sort((a, b) => a.rank - b.rank);
  return {
    dataset: { $schema: "../../schemas/dataset.schema.json", schemaVersion: 1, meta: parsed.data, entries: sorted },
    issues: [],
  };
}
