import type { DatasetMeta, VocabularyEntry } from "@/lib/schema/dataset";
import type { LanguageRegistryEntry } from "@/lib/schema/language";

/**
 * Shapes of the generated catalog (`src/generated/catalog.json`). Type-only
 * imports, so client components can use these without bundling zod.
 */

/**
 * - `published`: a production dataset passed every publication check.
 * - `fixture`: development-only demo data. Never present in a production build.
 * - `coming-soon`: everything else.
 */
export type Availability = "published" | "fixture" | "coming-soon";

export type DownloadFormat = "csv" | "tsv" | "xlsx" | "pdf" | "json" | "zip";

export interface DownloadFile {
  format: DownloadFormat;
  /** Public path, e.g. "/downloads/hindi/sikho-hindi-v1.0.0.csv". */
  href: string;
  fileName: string;
  bytes: number;
}

export interface DatasetSummary {
  kind: DatasetMeta["kind"];
  title: string;
  version: string;
  publishedAt: string | null;
  lastUpdated: string;
  entryCount: number;
  targetEntryCount: number;
  script: DatasetMeta["script"];
  variant: string | null;
  corpus: DatasetMeta["corpus"];
  methodology: DatasetMeta["methodology"];
  translationSources: string[];
  romanizationSystem: DatasetMeta["romanizationSystem"];
  pronunciationGuide: string;
  license: DatasetMeta["license"];
  sources: DatasetMeta["sources"];
  validation: DatasetMeta["validation"];
  downloads: DownloadFile[];
}

export interface CatalogLanguage extends LanguageRegistryEntry {
  availability: Availability;
  dataset: DatasetSummary | null;
}

export interface Catalog {
  generatedAt: string;
  /** True only in development and test builds. The site shows a banner when set. */
  includesFixtures: boolean;
  languages: CatalogLanguage[];
}

/** The subset of an entry the learning interface needs, shipped to the browser. */
export type LearnerEntry = Pick<
  VocabularyEntry,
  | "id"
  | "rank"
  | "native"
  | "romanization"
  | "pronunciation"
  | "translation"
  | "alternativeTranslations"
  | "partOfSpeech"
  | "lemma"
  | "usageNotes"
  | "register"
  | "dialect"
> & {
  /** Present only when the example is validated. */
  example: { native: string; romanization: string | null; translation: string } | null;
};

export function toLearnerEntry(entry: VocabularyEntry): LearnerEntry {
  return {
    id: entry.id,
    rank: entry.rank,
    native: entry.native,
    romanization: entry.romanization,
    pronunciation: entry.pronunciation,
    translation: entry.translation,
    alternativeTranslations: entry.alternativeTranslations,
    partOfSpeech: entry.partOfSpeech,
    lemma: entry.lemma,
    usageNotes: entry.usageNotes,
    register: entry.register,
    dialect: entry.dialect,
    example: entry.example?.validated
      ? { native: entry.example.native, romanization: entry.example.romanization, translation: entry.example.translation }
      : null,
  };
}

export const FORMAT_LABELS: Record<DownloadFormat, { label: string; description: string }> = {
  zip: { label: "Everything (ZIP)", description: "Every format below, plus a README with license and methodology." },
  pdf: { label: "Printable PDF", description: "A clean word list for studying on paper." },
  csv: { label: "CSV", description: "Plain spreadsheet text with every field, in UTF-8." },
  tsv: { label: "TSV for flashcards", description: "Tab-separated flashcards, with Anki import header lines at the top." },
  xlsx: { label: "Excel (XLSX)", description: "A spreadsheet with a word list and an About sheet." },
  json: { label: "JSON", description: "The complete dataset with all metadata, for developers." },
};

export const FORMAT_ORDER: DownloadFormat[] = ["zip", "pdf", "csv", "tsv", "xlsx", "json"];
