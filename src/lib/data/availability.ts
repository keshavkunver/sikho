import type { Availability, CatalogLanguage } from "./catalog-types";

/**
 * Pure helpers over catalog languages. Kept free of generated-data imports so
 * they can be unit tested and used anywhere.
 */

/** A language has a vocabulary page when it is published or (in development) a fixture. */
export function isAvailable(language: Pick<CatalogLanguage, "availability">): boolean {
  return language.availability !== "coming-soon";
}

export type PageIndexing = "index" | "noindex";

/** Only real published datasets are indexed. Fixtures and coming-soon notices never are. */
export function pageIndexing(language: Pick<CatalogLanguage, "availability">): PageIndexing {
  return language.availability === "published" ? "index" : "noindex";
}

export type PageKind = "vocabulary" | "coming-soon";

export function pageKind(language: Pick<CatalogLanguage, "availability">): PageKind {
  return isAvailable(language) ? "vocabulary" : "coming-soon";
}

export function availabilityLabel(availability: Availability): string {
  if (availability === "published") return "Available";
  if (availability === "fixture") return "Available (test data)";
  return "Coming soon";
}

/** Languages the site curates first, in this order, within the South Asian group. */
export const PRIORITY_SLUGS = ["hindi", "nepali", "punjabi", "bangla"] as const;

export interface GroupedLanguages<T> {
  southAsian: T[];
  world: T[];
}

type Groupable = Pick<CatalogLanguage, "slug" | "group" | "availability">;

/**
 * Splits languages into the two display groups. Within each group available
 * languages come first; otherwise registry order is preserved, except the
 * priority languages lead the South Asian group.
 */
export function groupLanguages<T extends Groupable>(languages: readonly T[]): GroupedLanguages<T> {
  const priorityRank = (slug: string): number => {
    const index = (PRIORITY_SLUGS as readonly string[]).indexOf(slug);
    return index === -1 ? PRIORITY_SLUGS.length : index;
  };
  const order = (list: T[], usePriority: boolean): T[] =>
    list
      .map((language, index) => ({ language, index }))
      .sort((a, b) => {
        const availability = Number(!isAvailable(a.language)) - Number(!isAvailable(b.language));
        if (availability !== 0) return availability;
        if (usePriority) {
          const priority = priorityRank(a.language.slug) - priorityRank(b.language.slug);
          if (priority !== 0) return priority;
        }
        return a.index - b.index;
      })
      .map((item) => item.language);

  return {
    southAsian: order(
      languages.filter((language) => language.group === "south-asian"),
      true,
    ),
    world: order(
      languages.filter((language) => language.group === "world"),
      false,
    ),
  };
}
