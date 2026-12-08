import type { Dataset } from "@/lib/schema/dataset";
import type { LanguageRegistry } from "@/lib/schema/language";
import type { Availability, CatalogLanguage, DatasetSummary, DownloadFile } from "./catalog-types";
import type { DatasetCheckResult } from "./validate";

/**
 * Fixture policy. Fixtures appear only when explicitly requested, and never in
 * a Vercel production deployment even if the flag leaks into its environment.
 * The build runs this before Next.js starts, so there is no framework cache
 * that could skip it.
 */
export function shouldIncludeFixtures(env: Record<string, string | undefined>, argv: string[] = []): boolean {
  if (env.VERCEL_ENV === "production") return false;
  return env.SIKHO_INCLUDE_FIXTURES === "1" || argv.includes("--fixtures");
}

export interface CheckedDataset {
  dataset: Dataset;
  result: DatasetCheckResult;
}

export interface ResolveInput {
  registry: LanguageRegistry;
  production: Map<string, CheckedDataset>;
  fixtures: Map<string, CheckedDataset>;
  includeFixtures: boolean;
  downloads?: Map<string, DownloadFile[]>;
}

export interface ResolveOutput {
  languages: CatalogLanguage[];
  /** Fatal problems: a language marked published whose dataset is missing or failing. */
  errors: string[];
}

export function summarize(dataset: Dataset, downloads: DownloadFile[]): DatasetSummary {
  const { meta } = dataset;
  return {
    kind: meta.kind,
    title: meta.title,
    version: meta.version,
    publishedAt: meta.publishedAt,
    lastUpdated: meta.lastUpdated,
    entryCount: dataset.entries.length,
    targetEntryCount: meta.targetEntryCount,
    script: meta.script,
    variant: meta.variant,
    corpus: meta.corpus,
    methodology: meta.methodology,
    translationSources: meta.translationSources,
    romanizationSystem: meta.romanizationSystem,
    pronunciationGuide: meta.pronunciationGuide,
    license: meta.license,
    sources: meta.sources,
    validation: meta.validation,
    downloads,
  };
}

/**
 * Decides what each language shows. A language is published only when the
 * registry says so AND its production dataset passes the publication gate. A
 * registry entry claiming "published" without that is a build error, never a
 * silent downgrade, so a broken dataset cannot quietly vanish from the site.
 */
export function resolveCatalog(input: ResolveInput): ResolveOutput {
  const errors: string[] = [];
  const languages = input.registry.languages.map((language): CatalogLanguage => {
    const production = input.production.get(language.id);
    const fixture = input.includeFixtures ? input.fixtures.get(language.id) : undefined;
    const downloads = input.downloads?.get(language.id) ?? [];

    let availability: Availability = "coming-soon";
    let dataset: DatasetSummary | null = null;

    if (language.status === "published") {
      if (!production) {
        errors.push(`${language.englishName} is marked published but data/datasets/${language.id}.json does not exist.`);
      } else if (!production.result.publishable) {
        const reasons = production.result.issues.filter((issue) => issue.level === "error").map((issue) => issue.message);
        errors.push(`${language.englishName} is marked published but fails publication checks:\n  - ${reasons.join("\n  - ")}`);
      } else {
        availability = "published";
        dataset = summarize(production.dataset, downloads);
      }
    } else if (fixture?.result.valid) {
      availability = "fixture";
      dataset = summarize(fixture.dataset, downloads);
    }

    return { ...language, availability, dataset };
  });
  return { languages, errors };
}
