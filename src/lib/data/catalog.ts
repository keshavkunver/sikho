import { readFile } from "node:fs/promises";
import path from "node:path";
import catalogJson from "../../generated/catalog.json";
import type { Catalog, CatalogLanguage, LearnerEntry } from "./catalog-types";
import { groupLanguages, isAvailable } from "./availability";
import type { LibraryItem } from "../library-search";

/**
 * Server-side catalog access. Do not import this from client components: the
 * catalog carries full dataset metadata. Pass `LibraryItem`s to the browser.
 *
 * Loading strategy: `catalog.json` is a static JSON import, bundled into the
 * server build. Per-language entries are read from disk at build time, because
 * every page is prerendered. A template `import()` was tried first and fails
 * when `src/generated/entries/` is empty, which is the normal production case
 * until a dataset is published.
 */

export { groupLanguages, isAvailable };
export { availabilityLabel, pageIndexing, pageKind } from "./availability";

const catalog = catalogJson as unknown as Catalog;

export function getCatalog(): Catalog {
  return catalog;
}

export function getLanguages(): CatalogLanguage[] {
  return catalog.languages;
}

export function getLanguageBySlug(slug: string): CatalogLanguage | undefined {
  return catalog.languages.find((language) => language.slug === slug);
}

export async function getEntries(languageId: string): Promise<LearnerEntry[]> {
  // Read at build time (every page is prerendered), so nothing is needed at
  // runtime and no entries directory has to exist in a production build.
  const file = path.join(process.cwd(), "src", "generated", "entries", `${path.basename(languageId)}.json`);
  return JSON.parse(await readFile(file, "utf8")) as LearnerEntry[];
}

export function toLibraryItem(language: CatalogLanguage): LibraryItem {
  return {
    slug: language.slug,
    englishName: language.englishName,
    nativeName: language.nativeName,
    bcp47: language.bcp47,
    direction: language.direction,
    iso639_1: language.iso639_1,
    iso639_3: language.iso639_3,
    group: language.group,
    availability: language.availability,
    entryCount: language.dataset?.entryCount ?? null,
  };
}

export function getLibraryItems(): LibraryItem[] {
  return getLanguages().map(toLibraryItem);
}
