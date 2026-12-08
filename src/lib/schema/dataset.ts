import { z } from "zod";
import { SLUG_PATTERN, TextDirectionSchema } from "./language";

/**
 * Vocabulary dataset schema. One JSON file per language holds dataset-level
 * metadata plus the frequency-ranked entries. The website, every download
 * format, and the quality report are all generated from this one file.
 */

export const PART_OF_SPEECH = [
  "noun",
  "pronoun",
  "verb",
  "adjective",
  "adverb",
  "postposition",
  "preposition",
  "conjunction",
  "particle",
  "interjection",
  "determiner",
  "numeral",
  "auxiliary",
  "phrase",
  "other",
] as const;
export const PartOfSpeechSchema = z.enum(PART_OF_SPEECH);
export type PartOfSpeech = z.infer<typeof PartOfSpeechSchema>;

export const RegisterSchema = z.enum(["formal", "neutral", "informal", "polite", "colloquial", "literary"]);
export type Register = z.infer<typeof RegisterSchema>;

/** Ordered weakest to strongest. Publication requires at least "reviewed". */
export const ENTRY_VALIDATION_LEVELS = ["unreviewed", "machine-checked", "reviewed", "native-speaker-verified"] as const;
export const EntryValidationSchema = z.enum(ENTRY_VALIDATION_LEVELS);
export type EntryValidation = z.infer<typeof EntryValidationSchema>;

const nonBlank = z.string().trim().min(1);

export const ExampleSchema = z
  .object({
    native: nonBlank,
    romanization: nonBlank.nullable(),
    translation: nonBlank,
    /** Only validated examples are shown on the website or exported. */
    validated: z.boolean(),
  })
  .strict();
export type Example = z.infer<typeof ExampleSchema>;

export const VocabularyEntrySchema = z
  .object({
    /** Stable across versions. Learning progress is keyed by this id. */
    id: z.string().regex(SLUG_PATTERN),
    rank: z.number().int().positive(),
    native: nonBlank,
    /** Standardized scheme named in `romanizationSystem` (e.g. ISO 15919). */
    romanization: nonBlank,
    /** Intuitive respelling for English speakers. Not interchangeable with romanization. */
    pronunciation: nonBlank,
    translation: nonBlank,
    alternativeTranslations: z.array(nonBlank),
    partOfSpeech: PartOfSpeechSchema.nullable(),
    lemma: nonBlank.nullable(),
    usageNotes: nonBlank.nullable(),
    register: RegisterSchema.nullable(),
    dialect: nonBlank.nullable(),
    example: ExampleSchema.nullable(),
    /** Ids from the dataset's `sources` list. */
    sources: z.array(z.string().min(1)),
    validation: EntryValidationSchema,
  })
  .strict();
export type VocabularyEntry = z.infer<typeof VocabularyEntrySchema>;

export const DatasetKindSchema = z.enum(["production", "fixture"]);
export type DatasetKind = z.infer<typeof DatasetKindSchema>;

export const DatasetValidationStatusSchema = z.enum(["draft", "in-review", "validated"]);
export type DatasetValidationStatus = z.infer<typeof DatasetValidationStatusSchema>;

export const CorpusTypeSchema = z.enum(["subtitles", "web", "news", "books", "spoken", "social", "mixed", "none"]);

export const SourceSchema = z
  .object({
    id: z.string().min(1),
    title: nonBlank,
    url: z.url().nullable(),
    /** SPDX identifier where one exists, otherwise a short license name. */
    license: nonBlank,
    attribution: nonBlank.nullable(),
    usedFor: z.array(z.enum(["frequency", "translation", "romanization", "pronunciation", "examples", "review"])).min(1),
  })
  .strict();
export type Source = z.infer<typeof SourceSchema>;

export const DatasetMetaSchema = z
  .object({
    languageId: z.string().regex(SLUG_PATTERN),
    kind: DatasetKindSchema,
    title: nonBlank,
    variant: nonBlank.nullable(),
    script: z.object({ code: z.string().regex(/^[A-Z][a-z]{3}$/), name: nonBlank }).strict(),
    direction: TextDirectionSchema,
    /** Semantic version. Bump the major version when entry ids change meaning. */
    version: z.string().regex(/^\d+\.\d+\.\d+$/),
    publishedAt: z.iso.date().nullable(),
    lastUpdated: z.iso.date(),
    targetEntryCount: z.number().int().positive(),
    corpus: z
      .object({
        name: nonBlank,
        type: CorpusTypeSchema,
        description: nonBlank,
        url: z.url().nullable(),
      })
      .strict(),
    methodology: z
      .object({
        ranking: nonBlank,
        tokenization: nonBlank,
        lemmatization: nonBlank,
      })
      .strict(),
    translationSources: z.array(nonBlank).min(1),
    romanizationSystem: z.object({ name: nonBlank, description: nonBlank }).strict(),
    pronunciationGuide: nonBlank,
    license: z
      .object({
        /** SPDX identifier, e.g. "CC-BY-SA-4.0". */
        id: nonBlank,
        name: nonBlank,
        url: z.url().nullable(),
        attribution: nonBlank,
      })
      .strict(),
    sources: z.array(SourceSchema),
    validation: z
      .object({
        status: DatasetValidationStatusSchema,
        reviewers: z.array(nonBlank),
        notes: nonBlank.nullable(),
      })
      .strict(),
  })
  .strict();
export type DatasetMeta = z.infer<typeof DatasetMetaSchema>;

export const DatasetSchema = z
  .object({
    $schema: z.string().optional(),
    schemaVersion: z.literal(1),
    meta: DatasetMetaSchema,
    entries: z.array(VocabularyEntrySchema).min(1),
  })
  .strict();
export type Dataset = z.infer<typeof DatasetSchema>;
