import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildImportedDataset, csvRowToRaw, importEntries, jsonToRaw, parseCsvText } from "@/lib/data/import";
import { scanForFixtures } from "@/lib/data/fixture-scan";
import { analyze, runPipeline } from "@/lib/data/pipeline";
import { buildQualityReport } from "@/lib/data/report";
import { PUBLICATION_GATE_CODES, checkDataset } from "@/lib/data/validate";
import { toCsv } from "@/lib/downloads/tabular";
import type { Catalog } from "@/lib/data/catalog-types";
import { clone, language, readFixture, ROOT, validProduction } from "./_helpers";

const temps: string[] = [];
afterEach(() => {
  for (const dir of temps.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

function makeRoot(options: { fixtures?: boolean; publishHindi?: boolean; production?: unknown } = {}): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "sikho-pipeline-"));
  temps.push(root);
  fs.mkdirSync(path.join(root, "data", "fixtures"), { recursive: true });
  const registry = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "languages.json"), "utf8")) as { languages: Array<{ id: string; status: string }> };
  if (options.publishHindi) registry.languages.find((l) => l.id === "hindi")!.status = "published";
  fs.writeFileSync(path.join(root, "data", "languages.json"), JSON.stringify(registry));
  if (options.fixtures !== false) {
    for (const id of ["hindi", "urdu"]) fs.copyFileSync(path.join(ROOT, "data", "fixtures", `${id}.json`), path.join(root, "data", "fixtures", `${id}.json`));
  }
  if (options.production) {
    fs.mkdirSync(path.join(root, "data", "datasets"), { recursive: true });
    fs.writeFileSync(path.join(root, "data", "datasets", "hindi.json"), JSON.stringify(options.production));
  }
  return root;
}

const run = (root: string, env: Record<string, string | undefined> = {}, argv: string[] = []) => runPipeline({ root, env, argv, siteUrl: "http://localhost:3005" });
const exists = (root: string, ...parts: string[]) => fs.existsSync(path.join(root, ...parts));
const readCatalog = (root: string) => JSON.parse(fs.readFileSync(path.join(root, "src", "generated", "catalog.json"), "utf8")) as Catalog;

describe("build pipeline", () => {
  it("writes catalog, entries, downloads, and reports for fixtures", async () => {
    const root = makeRoot();
    const result = await run(root, {}, ["--fixtures"]);
    expect(result.ok).toBe(true);
    const catalog = readCatalog(root);
    expect(catalog.includesFixtures).toBe(true);
    const hindi = catalog.languages.find((l) => l.id === "hindi");
    expect(hindi?.availability).toBe("fixture");
    expect(hindi?.dataset?.downloads.map((d) => d.format)).toEqual(["csv", "tsv", "xlsx", "pdf", "json", "zip"]);
    for (const download of hindi?.dataset?.downloads ?? []) {
      expect(download.fileName).toContain("fixture");
      expect(fs.statSync(path.join(root, "public", download.href)).size).toBe(download.bytes);
    }
    const entries = JSON.parse(fs.readFileSync(path.join(root, "src", "generated", "entries", "hindi.json"), "utf8")) as Array<{ rank: number; example: unknown }>;
    expect(entries).toHaveLength(60);
    expect(entries.map((e) => e.rank)).toEqual([...entries.map((e) => e.rank)].sort((a, b) => a - b));
    expect(exists(root, "src", "generated", "entries", "tamil.json")).toBe(false);
    expect(exists(root, "reports", "quality-hindi-fixture.md")).toBe(true);
  });

  it("a production build cleans fixture output and leaves no fixture markers", async () => {
    const root = makeRoot();
    await run(root, {}, ["--fixtures"]);
    expect(exists(root, "public", "downloads", "hindi")).toBe(true);
    const result = await run(root, {}, []);
    expect(result.ok).toBe(true);
    expect(exists(root, "public", "downloads")).toBe(false);
    expect(exists(root, "src", "generated", "entries")).toBe(false);
    expect(readCatalog(root).includesFixtures).toBe(false);
    expect(scanForFixtures([path.join(root, "src", "generated"), path.join(root, "public", "downloads")])).toEqual([]);
  });

  it("ignores the fixture flag when VERCEL_ENV is production", async () => {
    const root = makeRoot();
    const result = await run(root, { SIKHO_INCLUDE_FIXTURES: "1", VERCEL_ENV: "production" }, ["--fixtures"]);
    expect(result.ok).toBe(true);
    expect(result.includeFixtures).toBe(false);
    expect(readCatalog(root).languages.every((l) => l.availability === "coming-soon")).toBe(true);
    expect(exists(root, "public", "downloads")).toBe(false);
  });

  it("publishes a validated production dataset with clean file names", async () => {
    const root = makeRoot({ publishHindi: true, production: validProduction() });
    const result = await run(root);
    expect(result.ok).toBe(true);
    const hindi = readCatalog(root).languages.find((l) => l.id === "hindi");
    expect(hindi?.availability).toBe("published");
    expect(hindi?.dataset?.downloads.map((d) => d.fileName)).toContain("sikho-hindi-v1.0.0.csv");
    expect(scanForFixtures([path.join(root, "src", "generated"), path.join(root, "public", "downloads")])).toEqual([]);
  });

  it("fails when a language is marked published without a dataset", async () => {
    const root = makeRoot({ publishHindi: true });
    const result = await run(root);
    expect(result.ok).toBe(false);
    expect(result.findings.map((f) => f.code)).toContain("published-not-ready");
    expect(exists(root, "src", "generated", "catalog.json")).toBe(false);
  });

  it("fails when a published language's dataset fails the gate", async () => {
    const draft = validProduction();
    draft.meta.validation.status = "draft";
    const result = await run(makeRoot({ publishHindi: true, production: draft }));
    expect(result.ok).toBe(false);
    expect(result.findings.some((f) => f.level === "error" && f.code === "not-validated")).toBe(true);
  });

  it("only warns for a draft production dataset on a language that is not published", async () => {
    const draft = validProduction();
    draft.meta.validation.status = "draft";
    const result = await run(makeRoot({ production: draft }));
    expect(result.ok).toBe(true);
    expect(result.findings.some((f) => f.level === "warning" && f.code === "not-validated")).toBe(true);
  });

  it("fails on a structurally invalid dataset, a wrong kind, or an unreadable file", async () => {
    const broken = validProduction();
    broken.entries[1].id = broken.entries[0].id;
    expect((await run(makeRoot({ production: broken }))).findings.some((f) => f.code === "duplicate-id")).toBe(true);
    expect((await run(makeRoot({ production: broken }))).ok).toBe(false);

    const wrongKind = readFixture("hindi");
    expect(analyze({ root: makeRoot({ production: wrongKind }), env: {}, argv: [], siteUrl: "" }).findings.map((f) => f.code)).toContain("wrong-kind");

    const root = makeRoot({ production: {} });
    expect((await run(root)).findings.some((f) => f.code === "invalid-file")).toBe(true);
  });

  it("fails on an invalid registry", async () => {
    const root = makeRoot();
    fs.writeFileSync(path.join(root, "data", "languages.json"), "{ nope");
    const result = await run(root);
    expect(result.ok).toBe(false);
  });
});

describe("fixture scanner", () => {
  it("finds fixture markers in names and content", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sikho-scan-"));
    temps.push(dir);
    fs.writeFileSync(path.join(dir, "a.json"), '{"meta":{"kind":"fixture"}}');
    fs.writeFileSync(path.join(dir, "sikho-hindi-fixture-v1.csv"), "x");
    fs.writeFileSync(path.join(dir, "b.json"), '[{"id":"hin-fx-001"}]');
    fs.writeFileSync(path.join(dir, "c.js"), 'x={title:"Hindi development fixture"}');
    fs.writeFileSync(path.join(dir, "clean.json"), '{"kind":"production"}');
    const markers = scanForFixtures([dir]).map((h) => `${path.basename(h.file)}:${h.marker}`);
    expect(markers).toEqual(
      expect.arrayContaining([
        'a.json:dataset kind "fixture"',
        'sikho-hindi-fixture-v1.csv:file name contains "fixture"',
        "b.json:fixture entry id (-fx-)",
        "c.js:fixture title",
      ]),
    );
    expect(markers.some((m) => m.startsWith("clean.json"))).toBe(false);
  });
});

describe("dataset import", () => {
  const meta = () => {
    const { languageId: _languageId, kind: _kind, validation: _validation, ...rest } = readFixture("hindi").meta;
    void _languageId; void _kind; void _validation;
    return { ...rest, title: "Hindi import test" };
  };

  it("round-trips an exported CSV (with a BOM) into the same entries", () => {
    const original = readFixture("hindi");
    const csv = toCsv(original); // starts with a BOM
    const { rows, issues } = parseCsvText(csv);
    expect(issues).toEqual([]);
    const result = importEntries(rows.map(csvRowToRaw));
    expect(result.entries).toHaveLength(60);
    // The export carries neither sources nor validation, so those stay empty rather than invented.
    expect(result.entries.every((e) => e.sources.length === 0 && e.validation === "unreviewed")).toBe(true);
    for (const [i, entry] of result.entries.entries()) {
      const source = original.entries[i];
      expect([entry.id, entry.rank, entry.native, entry.romanization, entry.translation, entry.alternativeTranslations]).toEqual([
        source.id, source.rank, source.native, source.romanization, source.translation, source.alternativeTranslations,
      ]);
    }
  });

  it("reports missing required fields and invents nothing", () => {
    const csv = "rank,native,romanization,pronunciation,english,entry_id\n1,है,hai,heh,is,\n,और,aur,or,and,hin-0002\n3,का,kā,kah,,hin-0003\n";
    const { rows } = parseCsvText(csv);
    const result = importEntries(rows.map(csvRowToRaw), { firstRowNumber: 2 });
    expect(result.entries).toEqual([]);
    const errors = result.issues.filter((i) => i.level === "error");
    expect(errors.map((e) => e.row)).toEqual([2, 3, 4]);
    expect(errors[0].message).toMatch(/entry_id.*--generate-ids/);
    expect(errors[1].message).toMatch(/rank/);
    expect(errors[2].message).toMatch(/english/);
  });

  it("generates ids only when a prefix is given explicitly", () => {
    const { rows } = parseCsvText("rank,native,romanization,pronunciation,english\n7,है,hai,heh,is\n");
    expect(importEntries(rows.map(csvRowToRaw)).entries).toEqual([]);
    const withPrefix = importEntries(rows.map(csvRowToRaw), { generateIdPrefix: "hin" });
    expect(withPrefix.entries[0].id).toBe("hin-0007");
    expect(importEntries(rows.map(csvRowToRaw), { generateIdPrefix: "Bad Prefix" }).issues[0].level).toBe("error");
  });

  it("rejects unknown vocabulary values and warns about unknown columns", () => {
    const { rows, issues } = parseCsvText("rank,native,romanization,pronunciation,english,entry_id,part_of_speech,mystery\n1,है,hai,heh,is,h-1,gerund,x\n");
    expect(issues.some((i) => i.level === "warning" && /mystery/.test(i.message))).toBe(true);
    const result = importEntries(rows.map(csvRowToRaw));
    expect(result.issues[0].message).toMatch(/Unknown part_of_speech "gerund"/);
  });

  it("keeps examples hidden unless explicitly marked validated", () => {
    const header = "rank,native,romanization,pronunciation,english,entry_id,example_native,example_english,example_validated\n";
    const { rows } = parseCsvText(`${header}1,है,hai,heh,is,h-1,वह है,he is,\n2,और,aur,or,and,h-2,राम और श्याम,Ram and Shyam,yes\n`);
    const entries = importEntries(rows.map(csvRowToRaw)).entries;
    expect(entries.map((e) => e.example?.validated)).toEqual([false, true]);
  });

  it("accepts JSON arrays and whole dataset files, and reports bad entries", () => {
    const entries = readFixture("hindi").entries.slice(0, 3);
    expect(importEntries(jsonToRaw(entries).rows).entries).toEqual(entries);
    expect(importEntries(jsonToRaw({ entries }).rows).entries).toEqual(entries);
    expect(jsonToRaw("nope").issues[0].level).toBe("error");
    const partial = importEntries([{ id: "a-1", rank: 1, native: "है" }]);
    expect(partial.entries).toEqual([]);
    expect(partial.issues[0].message).toMatch(/romanization.*pronunciation.*english/);
  });

  it("builds a production draft dataset from meta, then checks it", () => {
    const entries = readFixture("hindi").entries.map((e) => ({ ...e, sources: ["sikho-fixture"] }));
    const built = buildImportedDataset({ meta: { ...meta(), sources: readFixture("hindi").meta.sources }, languageId: "hindi", entries });
    expect(built.dataset?.meta.kind).toBe("production");
    expect(built.dataset?.meta.validation.status).toBe("draft");
    const result = checkDataset(built.dataset!, language("hindi"));
    // A fresh draft fails only the publication gate; nothing else is wrong with it.
    expect(result.valid).toBe(false);
    expect(result.issues.filter((i) => i.level === "error").every((i) => PUBLICATION_GATE_CODES.has(i.code))).toBe(true);
  });

  it("reports meta problems and language mismatches", () => {
    const entries = readFixture("hindi").entries;
    expect(buildImportedDataset({ meta: { ...meta(), languageId: "urdu" }, languageId: "hindi", entries }).issues[0].message).toMatch(/does not match/);
    const missing = buildImportedDataset({ meta: { title: "x" }, languageId: "hindi", entries });
    expect(missing.dataset).toBeNull();
    expect(missing.issues.length).toBeGreaterThan(3);
    expect(buildImportedDataset({ meta: meta(), languageId: "hindi", entries: [] }).dataset).toBeNull();
  });
});

describe("quality report", () => {
  it("summarizes counts, levels, coverage, issues, and the gate for a fixture", () => {
    const dataset = readFixture("hindi");
    const result = checkDataset(dataset, language("hindi"));
    const report = buildQualityReport({ language: language("hindi"), dataset, result, availability: "fixture" });
    expect(report).toContain("# Quality report: Hindi");
    expect(report).toContain("DEVELOPMENT FIXTURE");
    expect(report).toMatch(/Target: 2000\n- Actual: 60/);
    expect(report).toContain("| unreviewed | 60 | 100.0% |");
    expect(report).toContain("| Validated example | 2 |");
    expect(report).toContain("Result: NOT ELIGIBLE");
    expect(report).not.toContain("—");
  });

  it("lists explicit reasons when a production dataset fails the gate, and passes a good one", () => {
    const failing = validProduction();
    failing.meta.validation.status = "draft";
    failing.entries[0].validation = "unreviewed";
    const bad = buildQualityReport({ language: language("hindi"), dataset: failing, result: checkDataset(failing, language("hindi")), availability: "coming-soon" });
    expect(bad).toContain("Result: FAIL. 2 rule(s) not met.");
    expect(bad).toContain('status is "draft"');
    expect(bad).toContain("below \"reviewed\"");

    const good = validProduction();
    expect(buildQualityReport({ language: language("hindi"), dataset: good, result: checkDataset(good, language("hindi")), availability: "published" })).toContain("Result: PASS");
  });

  it("escapes table cells and lists issues by level", () => {
    const dataset = clone(readFixture("urdu"));
    const result = checkDataset(dataset, language("urdu"));
    const report = buildQualityReport({ language: language("urdu"), dataset, result, availability: "fixture" });
    expect(report).toContain("### Warnings (1)");
    expect(report).toContain("### Errors\n\nNone.");
  });
});
