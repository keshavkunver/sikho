import type { CatalogLanguage } from "../data/catalog-types";

export interface SitemapEntry {
  url: string;
  lastModified?: string;
  changeFrequency?: "weekly" | "monthly" | "yearly";
  priority?: number;
}

export const STATIC_PATHS = ["/languages", "/mission", "/creator", "/method", "/open-data", "/guides", "/corrections"];

/** Only published datasets get a language entry. Fixtures and coming-soon pages are noindex. */
export function buildSitemapEntries(
  origin: string,
  languages: readonly Pick<CatalogLanguage, "slug" | "availability" | "dataset">[],
  guideSlugs: readonly string[],
): SitemapEntry[] {
  const at = (path: string) => `${origin.replace(/\/$/, "")}${path}`;
  return [
    { url: at("/"), changeFrequency: "weekly", priority: 1 },
    ...STATIC_PATHS.map((path) => ({ url: at(path), changeFrequency: "monthly" as const, priority: path === "/languages" ? 0.9 : 0.6 })),
    ...guideSlugs.map((slug) => ({ url: at(`/guides/${slug}`), changeFrequency: "monthly" as const, priority: 0.5 })),
    ...languages
      .filter((language) => language.availability === "published")
      .map((language) => ({
        url: at(`/languages/${language.slug}`),
        lastModified: language.dataset?.lastUpdated,
        changeFrequency: "monthly" as const,
        priority: 0.8,
      })),
  ];
}
