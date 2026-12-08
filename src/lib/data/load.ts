import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { DatasetSchema, type Dataset } from "@/lib/schema/dataset";
import { LanguageRegistrySchema, type LanguageRegistry } from "@/lib/schema/language";

/**
 * Filesystem loaders for the registry and dataset files. Every failure is
 * returned as readable text rather than thrown, so the build can list all
 * problems at once.
 */

export interface LoadedFile<T> {
  file: string;
  value: T | null;
  /** Empty when the file loaded and passed schema validation. */
  errors: string[];
}

function readJson(file: string): { value: unknown; error: string | null } {
  try {
    return { value: JSON.parse(fs.readFileSync(file, "utf8")), error: null };
  } catch (error) {
    return { value: null, error: `Could not read ${file} as JSON: ${error instanceof Error ? error.message : String(error)}` };
  }
}

function describeSchemaError(file: string, error: z.ZodError): string {
  return `${file} does not match its schema:\n${z.prettifyError(error)}`;
}

export function loadRegistry(file: string): LoadedFile<LanguageRegistry> {
  const raw = readJson(file);
  if (raw.error) return { file, value: null, errors: [raw.error] };
  const parsed = LanguageRegistrySchema.safeParse(raw.value);
  if (!parsed.success) return { file, value: null, errors: [describeSchemaError(file, parsed.error)] };
  return { file, value: parsed.data, errors: [] };
}

export function parseDataset(file: string, value: unknown): LoadedFile<Dataset> {
  const parsed = DatasetSchema.safeParse(value);
  if (!parsed.success) return { file, value: null, errors: [describeSchemaError(file, parsed.error)] };
  return { file, value: sortDatasetByRank(parsed.data), errors: [] };
}

export function loadDatasetFile(file: string): LoadedFile<Dataset> {
  const raw = readJson(file);
  if (raw.error) return { file, value: null, errors: [raw.error] };
  return parseDataset(file, raw.value);
}

/** Every `*.json` file in a directory, or an empty list when the directory does not exist. */
export function loadDatasetDir(dir: string): LoadedFile<Dataset>[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => loadDatasetFile(path.join(dir, name)));
}

/** Entries in rank order, so every output is stable whatever order the file was written in. */
export function sortDatasetByRank(dataset: Dataset): Dataset {
  return { ...dataset, entries: [...dataset.entries].sort((a, b) => a.rank - b.rank) };
}
