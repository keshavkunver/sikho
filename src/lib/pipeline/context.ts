import path from "node:path";
import type { LanguageAdapter, LanguageConfig, SourceRecord } from "./types";

/**
 * Directory layout (all relative to the repository root):
 *   data/sources/registry.json       committed: machine-readable source registry
 *   data/raw/<lang>/                 gitignored: verbatim downloads
 *   data/staging/<lang>/*.jsonl      gitignored: parsed, normalized source records
 *   data/processed/<lang>/           committed: curated vocabulary + tiers + coverage
 *   data/exports/<lang>/             generated downloads (also copied to public/downloads at build)
 *   data/reports/<lang>/             committed: quality, coverage, review queue reports
 *   config/languages/<lang>.json     committed: per-language pipeline config
 */
export function createPaths(root: string) {
  const join = (...parts: string[]) => path.join(root, ...parts);
  return {
    root,
    registry: join("data", "sources", "registry.json"),
    langConfig: (lang: string) => join("config", "languages", `${lang}.json`),
    raw: (lang: string, file = "") => join("data", "raw", lang, file),
    staging: (lang: string, file = "") => join("data", "staging", lang, file),
    processed: (lang: string, file = "") => join("data", "processed", lang, file),
    exports: (lang: string, file = "") => join("data", "exports", lang, file),
    reports: (lang: string, file = "") => join("data", "reports", lang, file),
  };
}
export type PipelinePaths = ReturnType<typeof createPaths>;

export interface Logger {
  info(message: string, fields?: Record<string, unknown>): void;
  warn(message: string, fields?: Record<string, unknown>): void;
  error(message: string, fields?: Record<string, unknown>): void;
}

export interface StageContext {
  language: LanguageConfig;
  adapter: LanguageAdapter;
  paths: PipelinePaths;
  registry: SourceRecord[];
  log: Logger;
  /** Fixed per run (ISO timestamp) so transformations are deterministic. */
  now: string;
}

export interface StageResult {
  stage: string;
  inputs: string[];
  outputs: string[];
  counts: Record<string, number>;
  warnings: string[];
}

export type StageName =
  | "acquire"
  | "validate"
  | "parse"
  | "merge"
  | "rank"
  | "enrich"
  | "quality"
  | "coverage"
  | "export"
  | "import";

export const STAGE_ORDER: StageName[] = ["acquire", "validate", "parse", "merge", "rank", "enrich", "quality", "coverage", "export", "import"];
