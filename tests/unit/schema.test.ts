import { describe, expect, it } from "vitest";
import { DatasetSchema, VocabularyEntrySchema } from "@/lib/schema/dataset";
import { clone, readFixture } from "./_helpers";

describe("dataset schema", () => {
  it("accepts the Hindi and Urdu fixtures", () => {
    expect(DatasetSchema.safeParse(readFixture("hindi")).success).toBe(true);
    expect(DatasetSchema.safeParse(readFixture("urdu")).success).toBe(true);
  });

  const mutations: Array<[string, (d: ReturnType<typeof readFixture>) => void]> = [
    ["rank of zero", (d) => (d.entries[0].rank = 0)],
    ["fractional rank", (d) => (d.entries[0].rank = 1.5)],
    ["uppercase id", (d) => (d.entries[0].id = "Hin-001")],
    ["blank native", (d) => (d.entries[0].native = "   ")],
    ["blank translation", (d) => (d.entries[0].translation = "")],
    ["unknown part of speech", (d) => ((d.entries[0] as { partOfSpeech: string }).partOfSpeech = "gerund")],
    ["unknown validation level", (d) => ((d.entries[0] as { validation: string }).validation = "great")],
    ["bad date", (d) => (d.meta.lastUpdated = "5 December")],
    ["bad version", (d) => (d.meta.version = "1.0")],
    ["bad script code", (d) => (d.meta.script.code = "devanagari")],
    ["bad license url", (d) => (d.meta.license.url = "not a url")],
    ["no entries", (d) => (d.entries = [])],
    ["unknown meta key", (d) => ((d.meta as Record<string, unknown>).extra = 1)],
    ["unknown entry key", (d) => ((d.entries[0] as Record<string, unknown>).extra = 1)],
    ["no translation sources", (d) => (d.meta.translationSources = [])],
  ];
  for (const [name, mutate] of mutations) {
    it(`rejects ${name}`, () => {
      const dataset = clone(readFixture("hindi"));
      mutate(dataset);
      expect(DatasetSchema.safeParse(dataset).success).toBe(false);
    });
  }

  it("rejects an example missing its translation", () => {
    const entry = clone(readFixture("hindi").entries[0]);
    entry.example = { native: "x", romanization: null, translation: "", validated: true };
    expect(VocabularyEntrySchema.safeParse(entry).success).toBe(false);
  });
});
