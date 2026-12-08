import path from "node:path";
import ExcelJS from "exceljs";
import Papa from "papaparse";
import { unzipSync, strFromU8 } from "fflate";
import { beforeAll, describe, expect, it } from "vitest";
import { buildDownloads, type BuiltFile } from "@/lib/downloads/build";
import { assertGlyphCoverage, findMissingGlyphs, FONT_DIR, toPdf } from "@/lib/downloads/pdf";
import { COLUMNS, toCsv } from "@/lib/downloads/tabular";
import type { Dataset } from "@/lib/schema/dataset";
import { clone, language, readFixture } from "./_helpers";

const SITE = "http://localhost:3005";
const byFormat = (files: BuiltFile[], format: string) => {
  const file = files.find((f) => f.format === format);
  if (!file) throw new Error(`no ${format}`);
  return file;
};
const expectedRows = (dataset: Dataset) => dataset.entries.map((e) => COLUMNS.map((c) => String(c.value(e)).normalize("NFC")));

describe.each([["hindi"], ["urdu"]])("%s downloads", (id) => {
  const dataset = readFixture(id);
  let files: BuiltFile[] = [];
  beforeAll(async () => {
    files = await buildDownloads(language(id), dataset, SITE);
  });

  it("names every file sikho-<slug>-fixture-v<version> with the right extension", () => {
    expect(files.map((f) => f.format)).toEqual(["csv", "tsv", "xlsx", "pdf", "json", "zip"]);
    for (const file of files) {
      const expected = file.format === "zip" ? `sikho-${id}-fixture-v0.0.1-all.zip` : `sikho-${id}-fixture-v0.0.1.${file.format}`;
      expect(file.fileName).toBe(expected);
      expect(file.bytes.byteLength).toBeGreaterThan(100);
    }
  });

  it("CSV has a BOM and parses back to exactly the dataset rows", () => {
    const bytes = byFormat(files, "csv").bytes;
    expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const parsed = Papa.parse<string[]>(bytes.toString("utf8").replace(/^﻿/, ""), { skipEmptyLines: true });
    expect(parsed.errors).toEqual([]);
    expect(parsed.data[0]).toEqual(COLUMNS.map((c) => c.header));
    expect(parsed.data.slice(1)).toEqual(expectedRows(dataset));
  });

  it("TSV has the Anki header lines and one row per entry", () => {
    const lines = byFormat(files, "tsv").bytes.toString("utf8").split("\n");
    expect(lines[0]).toBe("#separator:tab");
    expect(lines.filter((l) => l.startsWith("#")).length).toBe(6);
    const rows = lines.filter((l) => l !== "" && !l.startsWith("#"));
    expect(rows).toHaveLength(dataset.entries.length);
    for (const [i, row] of rows.entries()) {
      const cells = row.split("\t");
      expect(cells).toHaveLength(8);
      expect(cells[0]).toBe(dataset.entries[i].native.normalize("NFC"));
      expect(cells[6]).toBe(`sikho-${dataset.entries[i].id}`);
    }
  });

  it("XLSX re-reads to the same rows, with an About sheet that carries the fixture warning", async () => {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(byFormat(files, "xlsx").bytes as unknown as ArrayBuffer);
    const words = workbook.getWorksheet("Words");
    expect(words?.rowCount).toBe(dataset.entries.length + 1);
    const rows: string[][] = [];
    words?.eachRow((row, n) => {
      if (n === 1) return;
      rows.push(COLUMNS.map((_, i) => String(row.getCell(i + 1).value ?? "")));
    });
    expect(rows).toEqual(expectedRows(dataset));
    const about = workbook.getWorksheet("About");
    expect(String(about?.getRow(2).getCell(1).value)).toBe("WARNING");
  });

  it("JSON is the full canonical dataset", () => {
    const parsed: unknown = JSON.parse(byFormat(files, "json").bytes.toString("utf8"));
    expect(parsed).toEqual(JSON.parse(JSON.stringify(dataset)));
  });

  it("ZIP holds every format plus README, data license, and font license", () => {
    const entries = unzipSync(new Uint8Array(byFormat(files, "zip").bytes));
    const names = Object.keys(entries).sort();
    const formats = files.filter((f) => f.format !== "zip");
    expect(names).toEqual([...formats.map((f) => f.fileName), "FONTS-OFL.txt", "LICENSE-DATA.txt", "README.txt"].sort());
    for (const file of formats) expect(Buffer.from(entries[file.fileName]).equals(file.bytes)).toBe(true);
    expect(strFromU8(entries["README.txt"])).toContain("DEVELOPMENT FIXTURE");
    expect(strFromU8(entries["LICENSE-DATA.txt"])).toContain(dataset.meta.license.id);
    expect(strFromU8(entries["FONTS-OFL.txt"])).toContain("SIL OPEN FONT LICENSE");
  });

  it("round-trips native script byte-exactly through every text format", async () => {
    const csv = byFormat(files, "csv").bytes;
    const tsv = byFormat(files, "tsv").bytes;
    const json = byFormat(files, "json").bytes;
    const jsonEntries = (JSON.parse(json.toString("utf8")) as Dataset).entries;
    for (const [i, entry] of dataset.entries.entries()) {
      const native = Buffer.from(entry.native.normalize("NFC"), "utf8");
      expect(csv.includes(native), `csv ${entry.id}`).toBe(true);
      expect(tsv.includes(native), `tsv ${entry.id}`).toBe(true);
      expect(jsonEntries[i].native.normalize("NFC")).toBe(entry.native.normalize("NFC"));
    }
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(byFormat(files, "xlsx").bytes as unknown as ArrayBuffer);
    const natives = (workbook.getWorksheet("Words")?.getColumn(2).values as unknown[]).slice(2).map(String);
    expect(natives).toEqual(dataset.entries.map((e) => e.native.normalize("NFC")));
  });

  it("PDF is a valid, multi-page document", () => {
    const pdf = byFormat(files, "pdf").bytes;
    expect(pdf.subarray(0, 5).toString("latin1")).toBe("%PDF-");
    expect(pdf.subarray(-8).toString("latin1")).toContain("%%EOF");
    expect((pdf.toString("latin1").match(/\/Type \/Page\b/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
});

describe("formula injection guard", () => {
  it("leaves real words alone", () => {
    const dataset = readFixture("hindi");
    const csv = toCsv(dataset).replace(/^﻿/, "");
    const parsed = Papa.parse<string[]>(csv, { skipEmptyLines: true }).data.slice(1);
    expect(parsed).toEqual(expectedRows(dataset));
    expect(parsed.flat().some((cell) => /^'[=+\-@]/.test(cell))).toBe(false);
  });

  it("neutralizes formula-looking cells only", () => {
    const dataset = clone(readFixture("hindi"));
    dataset.entries[0].translation = "=HYPERLINK(\"x\")";
    dataset.entries[1].translation = "@cmd";
    dataset.entries[2].translation = "-5";
    dataset.entries[3].translation = "-ing (suffix)";
    const rows = Papa.parse<string[]>(toCsv(dataset).replace(/^﻿/, ""), { skipEmptyLines: true }).data;
    expect(rows[1][4]).toBe("'=HYPERLINK(\"x\")");
    expect(rows[2][4]).toBe("'@cmd");
    expect(rows[3][4]).toBe("-5");
    expect(rows[4][4]).toBe("'-ing (suffix)");
  });
});

describe("PDF fonts", () => {
  const devanagari = path.join(FONT_DIR, "NotoSansDevanagari-Regular.ttf");
  const naskh = path.join(FONT_DIR, "NotoNaskhArabic-Regular.ttf");

  it("finds glyphs for real text and none for an emoji", () => {
    expect(findMissingGlyphs(devanagari, "हिन्दी")).toEqual([]);
    expect(findMissingGlyphs(naskh, "اردو")).toEqual([]);
    expect(findMissingGlyphs(devanagari, "😀")).toEqual(["😀"]);
    expect(() => assertGlyphCoverage(devanagari, "नमस्ते 😀", "test")).toThrow(/U\+1F600/);
  });

  it("refuses to build a PDF containing a character the font lacks", async () => {
    const dataset = clone(readFixture("hindi"));
    dataset.entries[0].native = "है😀";
    await expect(toPdf({ language: language("hindi"), dataset, siteUrl: SITE, siteName: "Sikho" })).rejects.toThrow(/no glyph/);
  });

  it("refuses an unsupported script instead of printing blank boxes", async () => {
    const dataset = clone(readFixture("hindi"));
    dataset.meta.script = { code: "Taml", name: "Tamil" };
    await expect(toPdf({ language: language("hindi"), dataset, siteUrl: SITE, siteName: "Sikho" })).rejects.toThrow(/does not support the Tamil/);
  });

  it("is byte-identical across builds of the same data", async () => {
    const context = { language: language("urdu"), dataset: readFixture("urdu"), siteUrl: SITE, siteName: "Sikho" };
    const [a, b] = [await toPdf(context), await toPdf(context)];
    expect(a.equals(b)).toBe(true);
  });
});
