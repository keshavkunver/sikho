/**
 * Data pipeline contracts. Every stage reads and writes these shapes as JSONL
 * (one JSON object per line) so stages stay independently runnable and
 * testable. Language-specific behavior lives behind `LanguageAdapter`; nothing
 * outside `languages/<code>/` may hard-code Hindi.
 *
 * Provenance rule: every field that did not come straight from a source
 * carries a `provenance` marker, so algorithmic output can never be mistaken
 * for sourced or human-verified data.
 */

// ---------------------------------------------------------------- sources --

export type SourceStatus = "active" | "evaluation-only" | "quarantined";

/** Machine-readable source registry entry (data/sources/registry.json). */
export interface SourceRecord {
  /** Stable id, e.g. "shiberu-hi-freq-2026". */
  id: string;
  name: string;
  publisher: string;
  role: Array<"frequency" | "dictionary" | "sentences" | "evaluation-corpus">;
  languageCodes: string[];
  /** Exact URLs that were downloaded. */
  downloadUrls: string[];
  /** Page documenting the dataset and its license. */
  documentationUrl: string;
  version: string;
  /** ISO date the files were retrieved. */
  retrievedAt: string;
  license: {
    spdx: string;
    name: string;
    url: string | null;
    /** Where the license statement was read, and how confident we are in it. */
    evidence: string;
    verified: boolean;
  };
  attributionText: string;
  commercialUse: "allowed" | "not-allowed" | "unclear";
  redistribution: "allowed" | "allowed-with-conditions" | "not-allowed" | "unclear";
  shareAlike: boolean;
  /** Restrictions on derived datasets, audio, or anything else worth knowing. */
  restrictions: string[];
  /** active = may feed published data. evaluation-only = internal metrics, nothing derived is published. quarantined = unused. */
  status: SourceStatus;
  statusReason: string;
  /** Whether metrics computed from this source may be published on the website. */
  publishDerivedMetrics: boolean;
  files: Array<{ path: string; bytes: number; sha256: string; records: number | null }>;
}

/** Reference to a source from a record, with the specific item inside it. */
export interface SourceRef {
  sourceId: string;
  /** Item id inside the source (rank, Wiktionary page, Tatoeba sentence id). */
  itemId: string | null;
  url: string | null;
}

// ------------------------------------------------------------------ stages --

/** staging/<lang>/frequency.jsonl */
export interface FrequencyRecord {
  sourceId: string;
  rank: number;
  /** Exactly as it appeared in the source. */
  raw: string;
  perMillion: number;
}

export interface DictionarySense {
  glosses: string[];
  tags: string[];
  topics: string[];
  /** Set when this sense says "inflection / alternative form of <word>". */
  formOf: { word: string; kind: "inflection" | "alternative" }[];
  examples: Array<{ native: string; english: string | null; romanization: string | null }>;
}

export interface AudioRef {
  file: string;
  /** Wikimedia Commons file; per-file license, so never redistributed by Sikho. */
  url: string | null;
  tags: string[];
}

/** staging/<lang>/dictionary.jsonl (one per Wiktionary entry, i.e. per word and part of speech) */
export interface DictionaryEntry {
  sourceId: string;
  word: string;
  pos: string;
  senses: DictionarySense[];
  gender: Array<"masculine" | "feminine" | "neuter" | "common"> ;
  /** Transliteration shown by the source (scholarly, with diacritics). */
  romanization: string | null;
  ipa: string[];
  audio: AudioRef[];
  /** Related surface forms listed by the source (not full paradigms). */
  forms: Array<{ form: string; tags: string[]; romanization: string | null }>;
  alternativeSpellings: string[];
  etymologyNumber: number | null;
}

/** staging/<lang>/sentences.jsonl */
export interface SentencePair {
  sourceId: string;
  nativeId: string;
  englishId: string;
  native: string;
  english: string;
  nativeAuthor: string | null;
  englishAuthor: string | null;
  /** SPDX of the individual sentence, e.g. CC-BY-2.0-FR or CC0-1.0. */
  license: string;
}

// ---------------------------------------------------------- vocabulary model --

export type Provenance = "source" | "algorithmic" | "ai-suggested" | "human";

export type VerificationStatus =
  | "source_backed"
  | "cross_source_validated"
  | "algorithmically_enriched"
  | "needs_review"
  | "human_verified";

export type MatchMethod =
  | "exact-normalized"
  | "exact-lemma"
  | "spelling-variant"
  | "inflection-relationship"
  | "fallback"
  | "none";

export interface Marked<T> {
  value: T;
  provenance: Provenance;
  /** Source ids that back this value (empty for algorithmic output). */
  sources: string[];
}

export interface VocabSense {
  pos: string;
  definitions: string[];
  tags: string[];
  topics: string[];
}

export interface VocabExample {
  native: string;
  /** Beginner romanization of the sentence, marked algorithmic when generated. */
  romanization: Marked<string> | null;
  english: string;
  tatoebaId: string;
  englishTatoebaId: string;
  author: string | null;
  license: string;
  /** Which surface form of the headword appears in the sentence. */
  matchedForm: string;
  sourceId: string;
}

export interface QualityFlag {
  code: string;
  detail: string | null;
}

/** processed/<lang>/vocabulary.jsonl: the normalized vocabulary entry. */
export interface VocabularyRecord {
  /** Stable across dataset versions. Derived from language + normalized headword + homograph index, never from rank. */
  id: string;
  language_code: string;
  native_word: string;
  normalized_word: string;
  lemma: string;
  romanized_word: Marked<string> | null;
  /** Scholarly transliteration as published by the dictionary source. */
  romanization_scholarly: Marked<string> | null;
  romanization_standard: string | null;
  /** English-friendly respelling. Always algorithmic. */
  pronunciation_respelling: Marked<string> | null;
  ipa: Marked<string> | null;
  part_of_speech: string | null;
  grammatical_gender: string | null;
  senses: VocabSense[];
  english_definitions: string[];
  primary_english_definition: string | null;
  alternative_definitions: string[];
  inflected_forms: Array<{ form: string; tags: string[] }>;
  alternative_spellings: string[];
  frequency_rank: number;
  frequency_count: number | null;
  frequency_per_million: number;
  frequency_source: string;
  /** Curated learning rank. Equals frequency_rank only when no documented adjustment applies. */
  conversational_rank: number | null;
  conversational_relevance: number | null;
  /** Human-readable, documented factors behind conversational_relevance. */
  relevance_factors: Array<{ factor: string; value: number }>;
  difficulty_tier: number | null;
  categories: Array<Marked<string>>;
  usage_register: string | null;
  regional_variations: string[];
  example_sentences: VocabExample[];
  audio_references: AudioRef[];
  related_words: string[];
  source_references: SourceRef[];
  license_references: string[];
  verification_status: VerificationStatus;
  quality_flags: QualityFlag[];
  match: { method: MatchMethod; confidence: number; ambiguous: boolean; candidates: number };
  created_at: string;
  updated_at: string;
  dataset_version: string;
}

// ------------------------------------------------------------------ adapters --

/**
 * Everything language-specific. Implementing a new language means writing one
 * of these and a config file under config/languages/, not touching the stages.
 */
export interface LanguageAdapter {
  code: string;
  /** Unicode-aware normalization used for matching only. Never replaces the original. */
  normalize(text: string): string;
  /** Splits running text into word tokens (no punctuation, numbers kept separately). */
  tokenize(text: string): Array<{ text: string; kind: "word" | "number" | "other" }>;
  /** True when the token is written in the language's script. */
  isTargetScript(text: string): boolean;
  /** Scholarly transliteration generated by rule (used only when the source has none). */
  transliterate(word: string): { text: string; confident: boolean };
  /** Beginner-friendly romanization derived from scholarly form or from the word. */
  beginnerRomanization(word: string, scholarly: string | null): { text: string; confident: boolean };
  /** English-friendly respelling. */
  respell(beginner: string): string;
}

export interface LanguageConfig {
  code: string;
  registryId: string;
  name: string;
  script: { code: string; name: string };
  frequencySourceId: string;
  dictionarySourceId: string;
  sentenceSourceId: string;
  evaluationCorpora: Array<{ sourceId: string; type: "conversational" | "subtitles" | "news" | "web" | "wikipedia" | "mixed"; file: string }>;
  tiers: number[];
  /** How many ranked frequency rows to consider before dictionary matching. */
  candidatePool: number;
  datasetVersion: string;
}
