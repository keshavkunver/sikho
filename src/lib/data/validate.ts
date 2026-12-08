import { ENTRY_VALIDATION_LEVELS, type Dataset, type VocabularyEntry } from "@/lib/schema/dataset";
import type { LanguageRegistry, LanguageRegistryEntry } from "@/lib/schema/language";

/**
 * Content checks that a schema cannot express: duplicates, rank consistency,
 * cross references, and the publication gate. Pure functions, shared by the
 * build pipeline, the CLI validator, and the unit tests.
 */

export type IssueLevel = "error" | "warning";

export interface Issue {
  level: IssueLevel;
  code: string;
  message: string;
  entryId?: string;
}

export interface DatasetCheckResult {
  issues: Issue[];
  /** True when there are no errors. A fixture can be valid without being publishable. */
  valid: boolean;
  /** True only for production datasets that pass every publication check. */
  publishable: boolean;
  stats: DatasetStats;
}

export interface DatasetStats {
  entryCount: number;
  targetEntryCount: number;
  withPronunciation: number;
  withAlternatives: number;
  withPartOfSpeech: number;
  withUsageNotes: number;
  withValidatedExample: number;
  withUnvalidatedExample: number;
  byValidation: Record<string, number>;
}

/** Strings that mean "not translated yet". A translation matching one is treated as missing. */
const PLACEHOLDER_PATTERN = /^(?:todo|tbd|tba|fixme|xxx|\?+|-+|n\/a|none|null|undefined|\.\.\.)$/i;

export function isPlaceholder(value: string): boolean {
  return PLACEHOLDER_PATTERN.test(value.trim());
}

function normalize(value: string): string {
  return value.normalize("NFC").trim().toLocaleLowerCase();
}

export function findDuplicateIds(entries: VocabularyEntry[]): Issue[] {
  const seen = new Set<string>();
  const issues: Issue[] = [];
  for (const entry of entries) {
    if (seen.has(entry.id)) {
      issues.push({ level: "error", code: "duplicate-id", message: `Entry id "${entry.id}" appears more than once.`, entryId: entry.id });
    }
    seen.add(entry.id);
  }
  return issues;
}

/**
 * An exact duplicate (same native spelling, romanization, and meaning) is an
 * error. The same native spelling with a different meaning is a homograph,
 * which is legitimate but worth a reviewer's glance, so it is a warning.
 */
export function findDuplicateEntries(entries: VocabularyEntry[]): Issue[] {
  const issues: Issue[] = [];
  const exact = new Map<string, string>();
  const byNative = new Map<string, string[]>();

  for (const entry of entries) {
    const native = entry.native.normalize("NFC").trim();
    const key = [native, normalize(entry.romanization), normalize(entry.translation)].join("\u0000");
    const existing = exact.get(key);
    if (existing) {
      issues.push({
        level: "error",
        code: "duplicate-entry",
        message: `"${entry.native}" (${entry.translation}) duplicates entry "${existing}".`,
        entryId: entry.id,
      });
    } else {
      exact.set(key, entry.id);
    }
    byNative.set(native, [...(byNative.get(native) ?? []), entry.id]);
  }

  for (const [native, ids] of byNative) {
    if (ids.length > 1) {
      const exactDuplicates = new Set(issues.map((issue) => issue.entryId));
      if (ids.slice(1).every((id) => exactDuplicates.has(id))) continue;
      issues.push({
        level: "warning",
        code: "repeated-native",
        message: `"${native}" appears ${ids.length} times (${ids.join(", ")}). Confirm these are distinct senses.`,
        entryId: ids[1],
      });
    }
  }
  return issues;
}

export function findMissingTranslations(entries: VocabularyEntry[]): Issue[] {
  const issues: Issue[] = [];
  for (const entry of entries) {
    if (isPlaceholder(entry.translation)) {
      issues.push({ level: "error", code: "missing-translation", message: `Entry "${entry.id}" has a placeholder translation ("${entry.translation}").`, entryId: entry.id });
    }
    for (const alt of entry.alternativeTranslations) {
      if (isPlaceholder(alt)) {
        issues.push({ level: "error", code: "missing-translation", message: `Entry "${entry.id}" has a placeholder alternative translation.`, entryId: entry.id });
      }
    }
    if (isPlaceholder(entry.romanization) || isPlaceholder(entry.pronunciation)) {
      issues.push({ level: "error", code: "missing-romanization", message: `Entry "${entry.id}" has a placeholder romanization or pronunciation.`, entryId: entry.id });
    }
  }
  return issues;
}

/** Ranks must be unique and run 1..N without gaps, and the file must be in rank order. */
export function checkRankConsistency(entries: VocabularyEntry[]): Issue[] {
  const issues: Issue[] = [];
  const ranks = new Map<number, string>();
  for (const entry of entries) {
    const existing = ranks.get(entry.rank);
    if (existing) {
      issues.push({ level: "error", code: "duplicate-rank", message: `Rank ${entry.rank} is used by both "${existing}" and "${entry.id}".`, entryId: entry.id });
    } else {
      ranks.set(entry.rank, entry.id);
    }
  }
  const missing: number[] = [];
  for (let rank = 1; rank <= entries.length; rank++) {
    if (!ranks.has(rank)) missing.push(rank);
  }
  if (missing.length > 0) {
    const shown = missing.slice(0, 10).join(", ");
    issues.push({
      level: "error",
      code: "rank-gap",
      message: `Ranks must run from 1 to ${entries.length} without gaps. Missing: ${shown}${missing.length > 10 ? ", ..." : ""}.`,
    });
  }
  for (let i = 1; i < entries.length; i++) {
    if (entries[i].rank < entries[i - 1].rank) {
      issues.push({ level: "warning", code: "rank-order", message: `Entries are not sorted by rank (rank ${entries[i].rank} follows ${entries[i - 1].rank}). They will be sorted on build.` });
      break;
    }
  }
  return issues;
}

export function computeStats(dataset: Dataset): DatasetStats {
  const byValidation: Record<string, number> = Object.fromEntries(ENTRY_VALIDATION_LEVELS.map((level) => [level, 0]));
  let withAlternatives = 0;
  let withPartOfSpeech = 0;
  let withUsageNotes = 0;
  let withValidatedExample = 0;
  let withUnvalidatedExample = 0;
  for (const entry of dataset.entries) {
    byValidation[entry.validation] += 1;
    if (entry.alternativeTranslations.length > 0) withAlternatives++;
    if (entry.partOfSpeech) withPartOfSpeech++;
    if (entry.usageNotes) withUsageNotes++;
    if (entry.example?.validated) withValidatedExample++;
    else if (entry.example) withUnvalidatedExample++;
  }
  return {
    entryCount: dataset.entries.length,
    targetEntryCount: dataset.meta.targetEntryCount,
    withPronunciation: dataset.entries.length,
    withAlternatives,
    withPartOfSpeech,
    withUsageNotes,
    withValidatedExample,
    withUnvalidatedExample,
    byValidation,
  };
}

/**
 * Checks a dataset against its registry entry. Errors make the dataset
 * unusable; production datasets must additionally pass the publication gate.
 */
export function checkDataset(dataset: Dataset, language: LanguageRegistryEntry | undefined): DatasetCheckResult {
  const { meta, entries } = dataset;
  const issues: Issue[] = [];

  if (!language) {
    issues.push({ level: "error", code: "unknown-language", message: `Dataset languageId "${meta.languageId}" is not in data/languages.json.` });
  } else {
    if (meta.direction !== language.direction) {
      issues.push({ level: "error", code: "direction-mismatch", message: `Dataset direction "${meta.direction}" does not match the registry ("${language.direction}").` });
    }
    if (!language.scripts.some((script) => script.code === meta.script.code)) {
      issues.push({ level: "error", code: "script-mismatch", message: `Dataset script ${meta.script.code} is not listed for ${language.englishName} in the registry.` });
    }
  }

  issues.push(...findDuplicateIds(entries));
  issues.push(...findDuplicateEntries(entries));
  issues.push(...findMissingTranslations(entries));
  issues.push(...checkRankConsistency(entries));

  const sourceIds = new Set(meta.sources.map((source) => source.id));
  if (sourceIds.size !== meta.sources.length) {
    issues.push({ level: "error", code: "duplicate-source", message: "Source ids in meta.sources must be unique." });
  }
  for (const entry of entries) {
    for (const ref of entry.sources) {
      if (!sourceIds.has(ref)) {
        issues.push({ level: "error", code: "unknown-source", message: `Entry "${entry.id}" cites source "${ref}", which is not listed in meta.sources.`, entryId: entry.id });
      }
    }
  }

  const unvalidatedExamples = entries.filter((entry) => entry.example && !entry.example.validated).length;
  if (unvalidatedExamples > 0) {
    issues.push({ level: "warning", code: "unvalidated-examples", message: `${unvalidatedExamples} example sentence(s) are not validated and will be hidden.` });
  }

  if (meta.kind === "fixture") {
    if (!/fixture/i.test(meta.title)) {
      issues.push({ level: "error", code: "fixture-unlabeled", message: `Fixture titles must contain the word "fixture" so they are never mistaken for real data.` });
    }
    if (meta.publishedAt !== null) {
      issues.push({ level: "error", code: "fixture-published", message: "Fixtures must have publishedAt: null." });
    }
  } else {
    issues.push(...publicationIssues(dataset));
  }

  const valid = !issues.some((issue) => issue.level === "error");
  return {
    issues,
    valid,
    publishable: valid && meta.kind === "production",
    stats: computeStats(dataset),
  };
}

/**
 * Codes raised by `publicationIssues`. A production dataset that fails only
 * these is simply not ready yet; any other error means the file is broken.
 */
export const PUBLICATION_GATE_CODES: ReadonlySet<string> = new Set([
  "entry-count",
  "not-validated",
  "no-reviewers",
  "no-publish-date",
  "no-frequency-source",
  "no-corpus",
  "entries-unreviewed",
  "entries-uncited",
]);

/** The publication gate. Every item here must hold before a dataset goes live. */
export function publicationIssues(dataset: Dataset): Issue[] {
  const { meta, entries } = dataset;
  const issues: Issue[] = [];
  const fail = (code: string, message: string) => issues.push({ level: "error", code, message });

  if (entries.length !== meta.targetEntryCount) {
    fail("entry-count", `Dataset has ${entries.length} entries; publication requires exactly ${meta.targetEntryCount}.`);
  }
  if (meta.validation.status !== "validated") {
    fail("not-validated", `Dataset validation status is "${meta.validation.status}"; publication requires "validated".`);
  }
  if (meta.validation.reviewers.length === 0) {
    fail("no-reviewers", "Publication requires at least one named reviewer in meta.validation.reviewers.");
  }
  if (!meta.publishedAt) {
    fail("no-publish-date", "Publication requires meta.publishedAt.");
  }
  if (!meta.sources.some((source) => source.usedFor.includes("frequency"))) {
    fail("no-frequency-source", "Publication requires a cited source used for frequency ranking.");
  }
  if (meta.corpus.type === "none") {
    fail("no-corpus", "Publication requires a real frequency corpus (corpus.type cannot be \"none\").");
  }
  const minimum = ENTRY_VALIDATION_LEVELS.indexOf("reviewed");
  const weak = entries.filter((entry) => ENTRY_VALIDATION_LEVELS.indexOf(entry.validation) < minimum);
  if (weak.length > 0) {
    fail("entries-unreviewed", `${weak.length} entries are below "reviewed" (first: "${weak[0].id}").`);
  }
  const uncited = entries.filter((entry) => entry.sources.length === 0);
  if (uncited.length > 0) {
    fail("entries-uncited", `${uncited.length} entries cite no source (first: "${uncited[0].id}").`);
  }
  return issues;
}

export function checkRegistry(registry: LanguageRegistry): Issue[] {
  const issues: Issue[] = [];
  const ids = new Set<string>();
  const slugs = new Set<string>();
  const isoCodes = new Map<string, string>();
  for (const language of registry.languages) {
    if (ids.has(language.id)) issues.push({ level: "error", code: "duplicate-language-id", message: `Language id "${language.id}" is duplicated.` });
    if (slugs.has(language.slug)) issues.push({ level: "error", code: "duplicate-slug", message: `Slug "${language.slug}" is duplicated.` });
    ids.add(language.id);
    slugs.add(language.slug);
    if (language.iso639_3) {
      const other = isoCodes.get(language.iso639_3);
      if (other) issues.push({ level: "warning", code: "shared-iso-code", message: `${language.englishName} and ${other} share ISO 639-3 "${language.iso639_3}".` });
      isoCodes.set(language.iso639_3, language.englishName);
    }
    if (language.status === "planned" && language.curationPriority !== null) {
      issues.push({ level: "warning", code: "priority-on-planned", message: `${language.englishName} has a curation priority but is only planned.` });
    }
  }
  return issues;
}
