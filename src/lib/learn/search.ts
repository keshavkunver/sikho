import type { LearnerEntry } from "../data/catalog-types";

/**
 * Client-side search. Latin text (translations, romanization, pronunciation)
 * is compared case- and diacritic-insensitively. Native script is compared
 * after NFC normalization only, because stripping combining marks would
 * destroy Devanagari vowel signs and Arabic-script marks.
 */

export function foldLatin(text: string): string {
  return text.normalize("NFD").replace(/\p{M}+/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
}

export function normalizeNative(text: string): string {
  return text.normalize("NFC").replace(/\s+/g, " ").trim();
}

const NATIVE_CHAR = /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u;
export const isNativeQuery = (query: string) => NATIVE_CHAR.test(query);

interface IndexedEntry {
  entry: LearnerEntry;
  native: string;
  translations: string[];
  alternatives: string[];
  romanization: string[];
  pronunciation: string[];
}

export interface SearchIndex {
  items: IndexedEntry[];
}

/** Splits "to go; to leave" style glosses into comparable variants, with and without a leading "to ". */
function glossVariants(text: string): string[] {
  const variants: string[] = [];
  for (const part of text.split(/[;,]/)) {
    const folded = foldLatin(part);
    if (!folded) continue;
    variants.push(folded);
    const stripped = folded.replace(/^(to|a|an|the) /, "");
    if (stripped !== folded) variants.push(stripped);
  }
  return variants;
}

export function buildSearchIndex(entries: readonly LearnerEntry[]): SearchIndex {
  return {
    items: entries.map((entry) => ({
      entry,
      native: normalizeNative(entry.native),
      translations: glossVariants(entry.translation),
      alternatives: entry.alternativeTranslations.flatMap(glossVariants),
      romanization: [foldLatin(entry.romanization)],
      pronunciation: [foldLatin(entry.pronunciation)],
    })),
  };
}

/** 0 exact, 1 prefix, 2 word-start, 3 substring, null no match. */
function matchTier(field: string, query: string): number | null {
  if (field === query) return 0;
  if (field.startsWith(query)) return 1;
  if (field.includes(` ${query}`)) return 2;
  if (field.includes(query)) return 3;
  return null;
}

function bestTier(fields: readonly string[], query: string): number | null {
  let best: number | null = null;
  for (const field of fields) {
    const tier = matchTier(field, query);
    if (tier !== null && (best === null || tier < best)) best = tier;
  }
  return best;
}

// Within a tier, meanings and the romanized word beat pronunciation and alternatives.
const FIELD_PENALTY = { translations: 0, romanization: 0, pronunciation: 1, alternatives: 2 } as const;

function scoreLatin(item: IndexedEntry, query: string): number | null {
  let best: number | null = null;
  for (const field of ["translations", "romanization", "pronunciation", "alternatives"] as const) {
    const tier = bestTier(item[field], query);
    if (tier === null) continue;
    const score = tier * 10 + FIELD_PENALTY[field];
    if (best === null || score < best) best = score;
  }
  return best;
}

function scoreNative(item: IndexedEntry, query: string): number | null {
  const tier = matchTier(item.native, query);
  return tier === null ? null : tier * 10;
}

const RANK_QUERY = /^#?\s*(\d{1,7})$/;

/** Returns matching entries best first. An empty query returns every entry in the given order. */
export function searchEntries(index: SearchIndex, rawQuery: string): LearnerEntry[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) return index.items.map((item) => item.entry);

  const rankMatch = RANK_QUERY.exec(trimmed);
  const rank = rankMatch ? Number.parseInt(rankMatch[1], 10) : null;
  const native = isNativeQuery(trimmed);
  const query = native ? normalizeNative(trimmed) : foldLatin(trimmed);
  if (!query) return index.items.map((item) => item.entry);

  const scored: Array<{ entry: LearnerEntry; score: number }> = [];
  for (const item of index.items) {
    // A rank hit outranks any text hit; text hits still follow so "12" can find "12 o'clock".
    if (rank !== null && item.entry.rank === rank) {
      scored.push({ entry: item.entry, score: -1 });
      continue;
    }
    const score = native ? scoreNative(item, query) : scoreLatin(item, query);
    if (score !== null) scored.push({ entry: item.entry, score });
  }
  scored.sort((a, b) => a.score - b.score || a.entry.rank - b.entry.rank);
  return scored.map((s) => s.entry);
}
