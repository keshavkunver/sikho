import fs from "node:fs";
import path from "node:path";
import { DatasetSchema, type Dataset } from "@/lib/schema/dataset";
import { LanguageRegistrySchema, type LanguageRegistry, type LanguageRegistryEntry } from "@/lib/schema/language";

export const ROOT = path.resolve(__dirname, "..", "..");

export function readRegistry(): LanguageRegistry {
  return LanguageRegistrySchema.parse(JSON.parse(fs.readFileSync(path.join(ROOT, "data", "languages.json"), "utf8")));
}

export function language(id: string): LanguageRegistryEntry {
  const found = readRegistry().languages.find((entry) => entry.id === id);
  if (!found) throw new Error(`No language ${id}`);
  return found;
}

export function readFixture(id: string): Dataset {
  return DatasetSchema.parse(JSON.parse(fs.readFileSync(path.join(ROOT, "data", "fixtures", `${id}.json`), "utf8")));
}

export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** A dataset that passes every publication rule, derived from the Hindi fixture. Test data only. */
export function validProduction(): Dataset {
  // Scrub the fixture wording so scanners for fixture markers see a clean production file.
  const text = JSON.stringify(readFixture("hindi")).replace(/development fixture/gi, "test collection").replace(/\(not a real dataset\)/g, "(test)");
  const dataset = DatasetSchema.parse(JSON.parse(text));
  dataset.meta.kind = "production";
  dataset.meta.title = "Hindi test collection";
  dataset.meta.version = "1.0.0";
  dataset.meta.publishedAt = "2026-12-05";
  dataset.meta.targetEntryCount = dataset.entries.length;
  dataset.meta.corpus = { name: "Test corpus", type: "subtitles", description: "A stand-in corpus for tests.", url: null };
  dataset.meta.sources = [{ id: "test-source", title: "Test source", url: null, license: "CC0-1.0", attribution: null, usedFor: ["frequency", "translation"] }];
  dataset.meta.validation = { status: "validated", reviewers: ["Test Reviewer"], notes: null };
  dataset.entries = dataset.entries.map((entry) => ({ ...entry, id: entry.id.replace("-fx-", "-"), sources: ["test-source"], validation: "reviewed" as const }));
  return dataset;
}

/** Hindi has a registry status of in-curation; this returns a copy marked published. */
export function publishedHindi(): LanguageRegistryEntry {
  return { ...language("hindi"), status: "published" };
}
