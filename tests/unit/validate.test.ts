import { describe, expect, it } from "vitest";
import type { Dataset } from "@/lib/schema/dataset";
import { PUBLICATION_GATE_CODES, checkDataset, checkRankConsistency, findDuplicateEntries, findDuplicateIds, findMissingTranslations, publicationIssues } from "@/lib/data/validate";
import { clone, language, readFixture, validProduction } from "./_helpers";

const codes = (dataset: Dataset, lang = "hindi") => checkDataset(dataset, language(lang)).issues.map((issue) => issue.code);

describe("content checks", () => {
  it("flags duplicate ids", () => {
    const entries = clone(readFixture("hindi").entries);
    entries[1].id = entries[0].id;
    expect(findDuplicateIds(entries).map((i) => i.code)).toEqual(["duplicate-id"]);
  });

  it("treats an exact repeat as an error and a homograph as a warning", () => {
    const entries = clone(readFixture("hindi").entries);
    entries[1] = { ...entries[0], id: "hin-x-2", rank: 2 };
    expect(findDuplicateEntries(entries).map((i) => [i.level, i.code])).toContainEqual(["error", "duplicate-entry"]);

    const homograph = clone(readFixture("hindi").entries);
    homograph[1] = { ...homograph[0], id: "hin-x-2", rank: 2, translation: "something else entirely" };
    const found = findDuplicateEntries(homograph);
    expect(found.map((i) => [i.level, i.code])).toEqual([["warning", "repeated-native"]]);
  });

  it("flags placeholder translations, case-insensitively", () => {
    for (const placeholder of ["TODO", "tbd", "???", "n/a", "-"]) {
      const entries = clone(readFixture("hindi").entries);
      entries[0].translation = placeholder;
      expect(findMissingTranslations(entries).map((i) => i.code), placeholder).toContain("missing-translation");
    }
    const alt = clone(readFixture("hindi").entries);
    alt[0].alternativeTranslations = ["fine", "TBD"];
    expect(findMissingTranslations(alt).map((i) => i.code)).toContain("missing-translation");
    expect(findMissingTranslations(clone(readFixture("hindi").entries))).toEqual([]);
  });

  it("flags rank gaps and duplicate ranks", () => {
    const gap = clone(readFixture("hindi").entries);
    gap[5].rank = 99;
    expect(checkRankConsistency(gap).map((i) => i.code)).toContain("rank-gap");
    const dup = clone(readFixture("hindi").entries);
    dup[3].rank = dup[2].rank;
    expect(checkRankConsistency(dup).map((i) => i.code)).toContain("duplicate-rank");
    expect(checkRankConsistency(clone(readFixture("hindi").entries))).toEqual([]);
  });

  it("flags citations of unknown sources and direction or script mismatches", () => {
    const dataset = clone(readFixture("hindi"));
    dataset.entries[0].sources = ["nope"];
    dataset.meta.direction = "rtl";
    dataset.meta.script = { code: "Arab", name: "Arabic" };
    expect(codes(dataset)).toEqual(expect.arrayContaining(["unknown-source", "direction-mismatch", "script-mismatch"]));
  });

  it("rejects datasets for a language that is not in the registry", () => {
    expect(checkDataset(readFixture("hindi"), undefined).issues.map((i) => i.code)).toContain("unknown-language");
  });
});

describe("fixtures", () => {
  it("are valid but never publishable", () => {
    for (const id of ["hindi", "urdu"]) {
      const result = checkDataset(readFixture(id), language(id));
      expect(result.valid, id).toBe(true);
      expect(result.publishable, id).toBe(false);
    }
  });

  it("must say fixture in the title and have no publish date", () => {
    const dataset = clone(readFixture("hindi"));
    dataset.meta.title = "Hindi starter list";
    dataset.meta.publishedAt = "2026-12-05";
    expect(codes(dataset)).toEqual(expect.arrayContaining(["fixture-unlabeled", "fixture-published"]));
  });
});

describe("publication gate", () => {
  it("passes a complete production dataset", () => {
    const result = checkDataset(validProduction(), language("hindi"));
    expect(result.issues.filter((i) => i.level === "error")).toEqual([]);
    expect(result.publishable).toBe(true);
  });

  const rules: Array<[string, string, (d: Dataset) => void]> = [
    ["entry-count", "wrong entry count", (d) => (d.meta.targetEntryCount = d.entries.length + 1)],
    ["not-validated", "status not validated", (d) => (d.meta.validation.status = "in-review")],
    ["no-reviewers", "no reviewers", (d) => (d.meta.validation.reviewers = [])],
    ["no-publish-date", "no publish date", (d) => (d.meta.publishedAt = null)],
    ["no-frequency-source", "no frequency source", (d) => (d.meta.sources[0].usedFor = ["translation"])],
    ["no-corpus", "corpus none", (d) => (d.meta.corpus.type = "none")],
    ["entries-unreviewed", "entry below reviewed", (d) => (d.entries[3].validation = "machine-checked")],
    ["entries-uncited", "entry without a source", (d) => (d.entries[2].sources = [])],
  ];
  for (const [code, name, mutate] of rules) {
    it(`fails on ${name}`, () => {
      const dataset = validProduction();
      mutate(dataset);
      expect(publicationIssues(dataset).map((i) => i.code)).toContain(code);
      expect(checkDataset(dataset, language("hindi")).publishable).toBe(false);
    });
  }

  it("lists every gate rule in PUBLICATION_GATE_CODES", () => {
    for (const [code] of rules) expect(PUBLICATION_GATE_CODES.has(code)).toBe(true);
    expect(PUBLICATION_GATE_CODES.size).toBe(rules.length);
  });

  it("accepts native-speaker-verified entries as well as reviewed", () => {
    const dataset = validProduction();
    dataset.entries[0].validation = "native-speaker-verified";
    expect(publicationIssues(dataset)).toEqual([]);
  });
});
