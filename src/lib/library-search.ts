import type { Availability } from "./data/catalog-types";

/** The small, serializable slice of a language the library UI needs in the browser. */
export interface LibraryItem {
  slug: string;
  englishName: string;
  nativeName: string;
  bcp47: string;
  direction: "ltr" | "rtl";
  iso639_1: string | null;
  iso639_3: string | null;
  group: "south-asian" | "world";
  availability: Availability;
  entryCount: number | null;
}

/** Lowercase, strip combining marks (so "Español" matches "espanol"), trim, collapse spaces. */
export function normalizeSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Matches English name, native name, or ISO 639-1/3 code. Native names are
 * compared both raw (lowercased) and with marks stripped, because in Indic
 * scripts the marks are vowel signs a user typed on purpose.
 */
export function matchesQuery(item: LibraryItem, query: string): boolean {
  const q = normalizeSearch(query);
  if (q === "") return true;
  const rawQuery = query.trim().toLowerCase();
  const haystacks = [
    normalizeSearch(item.englishName),
    normalizeSearch(item.nativeName),
    item.nativeName.toLowerCase(),
    item.iso639_1 ?? "",
    item.iso639_3 ?? "",
  ];
  if (haystacks.some((text) => text.includes(q))) return true;
  return rawQuery !== "" && haystacks.some((text) => text.includes(rawQuery));
}

export function filterLanguages<T extends LibraryItem>(items: readonly T[], query: string): T[] {
  return items.filter((item) => matchesQuery(item, query));
}
