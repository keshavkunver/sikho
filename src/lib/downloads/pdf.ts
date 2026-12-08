import path from "node:path";
import PDFDocument from "pdfkit";
import * as fontkit from "fontkit";
import { aboutLines, fixtureNotice, type ExportContext } from "./readme";

/**
 * Printable PDF. Every script Sikho prints needs an embedded font that has the
 * glyphs, so the build fails loudly for an unsupported script or an uncovered
 * character instead of printing empty boxes ("tofu").
 */

export const FONT_DIR = path.join(process.cwd(), "assets", "fonts");

interface FontFiles {
  regular: string;
  bold: string;
}

const LATIN_FONT: FontFiles = { regular: "NotoSans-Regular.ttf", bold: "NotoSans-Bold.ttf" };

/** ISO 15924 script code to font files. Add a row (and the font) to print a new script. */
export const SCRIPT_FONTS: Record<string, FontFiles> = {
  Deva: { regular: "NotoSansDevanagari-Regular.ttf", bold: "NotoSansDevanagari-Bold.ttf" },
  Arab: { regular: "NotoNaskhArabic-Regular.ttf", bold: "NotoNaskhArabic-Bold.ttf" },
  Guru: { regular: "NotoSansGurmukhi-Regular.ttf", bold: "NotoSansGurmukhi-Regular.ttf" },
  Beng: { regular: "NotoSansBengali-Regular.ttf", bold: "NotoSansBengali-Regular.ttf" },
};

export function supportedScripts(): string[] {
  return Object.keys(SCRIPT_FONTS);
}

const INK = "#1f1b16";
const MUTED = "#6b6258";
const ACCENT = "#b65d43";
const RULE = "#d9cfc4";

/** Invisible layout characters have no glyph of their own and are handled by shaping. */
const IGNORABLE = /[­​-‏‪-‮⁠-⁤﻿︎️\r\n\t]/u;

const fontCache = new Map<string, fontkit.Font>();
function openFont(file: string): fontkit.Font {
  let font = fontCache.get(file);
  if (!font) {
    font = fontkit.openSync(file);
    fontCache.set(file, font);
  }
  return font;
}

/** Characters in `text` that the font file has no glyph for. */
export function findMissingGlyphs(fontFile: string, text: string): string[] {
  const font = openFont(fontFile);
  const missing = new Set<string>();
  for (const char of text.normalize("NFC")) {
    if (IGNORABLE.test(char)) continue;
    if (!font.hasGlyphForCodePoint(char.codePointAt(0) ?? 0)) missing.add(char);
  }
  return [...missing];
}

export function assertGlyphCoverage(fontFile: string, text: string, label: string): void {
  const missing = findMissingGlyphs(fontFile, text);
  if (missing.length > 0) {
    const shown = missing.map((char) => `${char} (U+${(char.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0")})`);
    throw new Error(`PDF font ${path.basename(fontFile)} has no glyph for ${label}: ${shown.slice(0, 8).join(", ")}${missing.length > 8 ? ", ..." : ""}.`);
  }
}

export interface PdfOptions {
  fontDir?: string;
}

interface Run {
  text: string;
  script: boolean;
}

export async function toPdf(context: ExportContext, options: PdfOptions = {}): Promise<Buffer> {
  const { dataset, language, siteName } = context;
  const { meta } = dataset;
  const fontDir = options.fontDir ?? FONT_DIR;

  const scriptFiles = SCRIPT_FONTS[meta.script.code];
  if (!scriptFiles) {
    throw new Error(`PDF export does not support the ${meta.script.name} script (${meta.script.code}) yet. Supported: ${supportedScripts().join(", ")}. Add a font to assets/fonts and a row to SCRIPT_FONTS.`);
  }
  const latinRegular = path.join(fontDir, LATIN_FONT.regular);
  const scriptRegular = path.join(fontDir, scriptFiles.regular);
  const scriptBold = path.join(fontDir, scriptFiles.bold);
  const rtl = meta.direction === "rtl";
  // Arabic-script text needs the right-to-left mirroring feature to render correctly.
  const scriptFeatures: PDFKit.Mixins.TextOptions["features"] = rtl ? ["rtla"] : [];

  // Fail before drawing anything if any character would print as a blank box.
  const latinText: string[] = [];
  const nativeText: string[] = [];
  for (const entry of dataset.entries) {
    nativeText.push(entry.native);
    latinText.push(entry.romanization, entry.translation);
  }
  assertGlyphCoverage(scriptRegular, nativeText.join(""), `the native words in ${language.englishName}`);
  assertGlyphCoverage(latinRegular, latinText.join(""), `the romanization or English text in ${language.englishName}`);

  const stamp = new Date(`${meta.lastUpdated}T00:00:00Z`);
  const doc = new PDFDocument({
    size: "A4",
    margins: { top: 54, bottom: 60, left: 48, right: 48 },
    bufferPages: true,
    info: {
      Title: `${siteName}: ${meta.title}`,
      Author: siteName,
      Subject: `${language.englishName} vocabulary, version ${meta.version}`,
      Creator: siteName,
      Producer: siteName,
      CreationDate: stamp,
      ModDate: stamp,
    },
  });
  const chunks: Buffer[] = [];
  doc.on("data", (chunk: Buffer) => chunks.push(chunk));
  const finished = new Promise<Buffer>((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  doc.registerFont("latin", latinRegular);
  doc.registerFont("latin-bold", path.join(fontDir, LATIN_FONT.bold));
  doc.registerFont("script", scriptRegular);
  doc.registerFont("script-bold", scriptBold);

  const left = doc.page.margins.left;
  const contentWidth = doc.page.width - left - doc.page.margins.right;
  const bottomLimit = () => doc.page.height - doc.page.margins.bottom;
  const hasLatinGlyph = (char: string) => findMissingGlyphs(latinRegular, char).length === 0;
  const hasScriptGlyph = (char: string) => findMissingGlyphs(scriptRegular, char).length === 0;

  /**
   * Splits cover text into runs, using the script font only where Latin has no
   * glyph. Spaces and punctuation stay in the current run so right-to-left
   * words are not split apart.
   */
  function toRuns(text: string): Run[] {
    const runs: Run[] = [];
    for (const char of text.normalize("NFC")) {
      const previous = runs[runs.length - 1];
      let script: boolean;
      if (IGNORABLE.test(char)) {
        script = previous?.script ?? false;
      } else if (/[\s\p{P}\p{N}]/u.test(char)) {
        script = previous?.script === true && hasScriptGlyph(char);
        if (!script && !hasLatinGlyph(char)) script = true;
      } else if (hasLatinGlyph(char)) {
        script = false;
      } else if (hasScriptGlyph(char)) {
        script = true;
      } else {
        throw new Error(`No embedded PDF font has a glyph for "${char}" (U+${(char.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0")}) in the About text.`);
      }
      if (previous && previous.script === script) previous.text += char;
      else runs.push({ text: char, script });
    }
    return runs;
  }

  function writeMixed(text: string, size: number, color: string, bold = false, extra: PDFKit.Mixins.TextOptions = {}): void {
    const runs = toRuns(text);
    runs.forEach((run, index) => {
      const font = run.script ? (bold ? "script-bold" : "script") : bold ? "latin-bold" : "latin";
      doc
        .font(font)
        .fontSize(size)
        .fillColor(color)
        .text(run.text, {
          ...extra,
          continued: index < runs.length - 1,
          features: run.script ? scriptFeatures : [],
        });
    });
    if (runs.length === 0) doc.font("latin").fontSize(size).text("", extra);
  }

  // Cover page.
  const notice = fixtureNotice(dataset);
  doc.rect(0, 0, doc.page.width, 10).fill(ACCENT);
  doc.y = 80;
  doc.font("latin-bold").fontSize(11).fillColor(ACCENT).text(siteName.toUpperCase(), left, doc.y, { characterSpacing: 2 });
  doc.moveDown(0.6);
  doc.font("latin-bold").fontSize(30).fillColor(INK).text(`${language.englishName} vocabulary`, left, doc.y, { width: contentWidth });
  doc.moveDown(0.2);
  writeMixed(language.nativeName, 26, INK, false, { width: contentWidth, align: rtl ? "right" : "left" });
  doc.moveDown(0.6);
  doc.font("latin").fontSize(12).fillColor(MUTED).text(`${dataset.entries.length} words ranked by frequency. Version ${meta.version}.`, left, doc.y, { width: contentWidth });
  doc.moveDown(1.2);

  if (notice) {
    const boxTop = doc.y;
    const pad = 12;
    const textHeight = doc.font("latin-bold").fontSize(10.5).heightOfString(notice, { width: contentWidth - pad * 2 });
    doc.rect(left, boxTop, contentWidth, textHeight + pad * 2).fill("#fde8d8");
    doc.rect(left, boxTop, 4, textHeight + pad * 2).fill("#9a3412");
    doc.font("latin-bold").fontSize(10.5).fillColor("#7c2d12").text(notice, left + pad + 4, boxTop + pad, { width: contentWidth - pad * 2 - 4 });
    doc.y = boxTop + textHeight + pad * 2 + 18;
  }

  doc.font("latin-bold").fontSize(13).fillColor(INK).text("About this collection", left, doc.y, { width: contentWidth });
  doc.moveDown(0.6);
  for (const [label, value] of aboutLines(context)) {
    if (label === "Collection") continue;
    if (doc.y > bottomLimit() - 60) doc.addPage();
    doc.font("latin-bold").fontSize(8.5).fillColor(MUTED).text(label.toUpperCase(), left, doc.y, { width: contentWidth, characterSpacing: 0.6 });
    writeMixed(value, 10, INK, false, { width: contentWidth, align: "left" });
    doc.moveDown(0.55);
  }
  if (doc.y > bottomLimit() - 70) doc.addPage();
  doc.moveDown(0.4);
  doc.font("latin").fontSize(9).fillColor(MUTED).text(
    "This PDF embeds Noto fonts, which are licensed under the SIL Open Font License 1.1. The vocabulary data is licensed as stated above.",
    left,
    doc.y,
    { width: contentWidth },
  );

  // Word table.
  const columns = [
    { key: "rank", header: "Rank", width: 44, align: "left" as const },
    { key: "native", header: "Native", width: 140, align: rtl ? ("right" as const) : ("left" as const) },
    { key: "romanization", header: "Romanization", width: 130, align: "left" as const },
    { key: "english", header: "English", width: contentWidth - 44 - 140 - 130, align: "left" as const },
  ];
  const pad = 6;
  const size = 11.5;
  const nativeSize = rtl ? 14 : 12.5;

  function drawHeader(y: number): number {
    const height = 24;
    doc.rect(left, y, contentWidth, height).fill(ACCENT);
    let x = left;
    for (const column of columns) {
      doc.font("latin-bold").fontSize(9.5).fillColor("#ffffff").text(column.header, x + pad, y + 7, { width: column.width - pad * 2, align: column.align });
      x += column.width;
    }
    return y + height;
  }

  doc.addPage();
  let y = drawHeader(doc.page.margins.top);
  let band = false;
  for (const entry of [...dataset.entries].sort((a, b) => a.rank - b.rank)) {
    const cells: Array<{ text: string; size: number; font: string; features: PDFKit.Mixins.TextOptions["features"]; width: number; align: "left" | "right"; color: string }> = [
      { text: String(entry.rank), size, font: "latin", features: [], width: columns[0].width, align: "left", color: MUTED },
      { text: entry.native.normalize("NFC"), size: nativeSize, font: "script", features: scriptFeatures, width: columns[1].width, align: columns[1].align, color: INK },
      { text: entry.romanization.normalize("NFC"), size, font: "latin", features: [], width: columns[2].width, align: "left", color: INK },
      { text: entry.translation.normalize("NFC"), size, font: "latin", features: [], width: columns[3].width, align: "left", color: INK },
    ];
    const rowHeight =
      Math.max(
        ...cells.map((cell) => doc.font(cell.font).fontSize(cell.size).heightOfString(cell.text, { width: cell.width - pad * 2, features: cell.features })),
      ) +
      pad * 2 -
      2;
    if (y + rowHeight > bottomLimit()) {
      doc.addPage();
      y = drawHeader(doc.page.margins.top);
      band = false;
    }
    if (band) doc.rect(left, y, contentWidth, rowHeight).fill("#faf6f1");
    doc.moveTo(left, y + rowHeight).lineTo(left + contentWidth, y + rowHeight).lineWidth(0.4).strokeColor(RULE).stroke();
    let x = left;
    for (const cell of cells) {
      doc.font(cell.font).fontSize(cell.size).fillColor(cell.color).text(cell.text, x + pad, y + pad - 1, { width: cell.width - pad * 2, align: cell.align, features: cell.features });
      x += cell.width;
    }
    y += rowHeight;
    band = !band;
  }

  // Footers need the final page count, so they are drawn after all pages exist.
  const range = doc.bufferedPageRange();
  for (let index = 0; index < range.count; index++) {
    doc.switchToPage(index);
    const footerY = doc.page.height - 38;
    // Writing inside the bottom margin would otherwise start a new page.
    doc.page.margins.bottom = 0;
    doc.font("latin").fontSize(8.5).fillColor(MUTED);
    doc.text(`${siteName} ${language.englishName}, v${meta.version}${meta.kind === "fixture" ? " (development fixture)" : ""}`, left, footerY, { width: contentWidth / 2, align: "left", lineBreak: false });
    doc.text(`Page ${index + 1} of ${range.count}`, left + contentWidth / 2, footerY, { width: contentWidth / 2, align: "right", lineBreak: false });
  }
  doc.flushPages();
  doc.end();
  return finished;
}
