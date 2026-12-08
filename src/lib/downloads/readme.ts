import type { Dataset } from "@/lib/schema/dataset";
import type { LanguageRegistryEntry } from "@/lib/schema/language";
import { COLUMNS } from "./tabular";

export interface ExportContext {
  language: LanguageRegistryEntry;
  dataset: Dataset;
  siteUrl: string;
  siteName: string;
}

export function fixtureNotice(dataset: Dataset): string | null {
  return dataset.meta.kind === "fixture"
    ? "DEVELOPMENT FIXTURE. This file is test data for building the Sikho website. It is not a frequency list, it has not been reviewed, and it must not be used for study or redistributed as a Sikho dataset."
    : null;
}

/** Lines shared by the README, the XLSX About sheet, and the PDF cover. */
export function aboutLines({ language, dataset, siteUrl, siteName }: ExportContext): Array<[string, string]> {
  const { meta } = dataset;
  const rows: Array<[string, string]> = [
    ["Collection", `${language.englishName} (${language.nativeName})`],
    ["Title", meta.title],
    ["Version", meta.version],
    ["Last updated", meta.lastUpdated],
    ["Published", meta.publishedAt ?? "Not published"],
    ["Entries", `${dataset.entries.length}`],
    ["Variant", meta.variant ?? "Not specified"],
    ["Script", `${meta.script.name} (${meta.script.code})`],
    ["Frequency corpus", `${meta.corpus.name}: ${meta.corpus.description}`],
    ["Ranking method", meta.methodology.ranking],
    ["Tokenization", meta.methodology.tokenization],
    ["Lemmatization", meta.methodology.lemmatization],
    ["Translations", meta.translationSources.join("; ")],
    ["Romanization", `${meta.romanizationSystem.name}. ${meta.romanizationSystem.description}`],
    ["Pronunciation", meta.pronunciationGuide],
    ["Validation", `${meta.validation.status}${meta.validation.notes ? `. ${meta.validation.notes}` : ""}`],
    ["License", `${meta.license.name} (${meta.license.id})${meta.license.url ? ` ${meta.license.url}` : ""}`],
    ["Attribution", meta.license.attribution],
    ["Source", `${siteName}, ${siteUrl}/languages/${language.slug}`],
  ];
  for (const source of meta.sources) {
    rows.push([`Cited source: ${source.id}`, `${source.title}${source.url ? ` (${source.url})` : ""}. License: ${source.license}.${source.attribution ? ` ${source.attribution}` : ""}`]);
  }
  return rows;
}

export function toReadme(context: ExportContext, fileNames: string[]): string {
  const { language, dataset, siteName } = context;
  const notice = fixtureNotice(dataset);
  const lines: string[] = [];
  lines.push(`${siteName}: ${language.englishName} vocabulary, version ${dataset.meta.version}`);
  lines.push("=".repeat(lines[0].length));
  lines.push("");
  if (notice) lines.push(notice, "");
  lines.push(
    "Free to use, share, print, and build on under the license below. No account needed.",
    "",
    "ABOUT THIS COLLECTION",
    "",
  );
  for (const [label, value] of aboutLines(context)) lines.push(`${label}: ${value}`);
  lines.push("", "FILES", "");
  const describe: Record<string, string> = {
    csv: "Spreadsheet-friendly. UTF-8 with a byte-order mark so Excel reads native scripts correctly.",
    tsv: "Tab-separated flashcards. The # lines at the top are Anki import headers; other apps may need them deleted.",
    xlsx: "Excel workbook with a Words sheet and an About sheet.",
    pdf: "Printable word list.",
    json: "Complete dataset with every field and all metadata.",
  };
  for (const name of fileNames) {
    const ext = name.split(".").pop() ?? "";
    lines.push(`- ${name}: ${describe[ext] ?? ""}`);
  }
  if (fileNames.some((name) => name.endsWith(".pdf"))) {
    lines.push("", "The PDF embeds Noto fonts under the SIL Open Font License 1.1. The license text is in FONTS-OFL.txt inside the ZIP.");
  }
  lines.push("", "CSV AND XLSX COLUMNS", "");
  const columnNotes: Record<string, string> = {
    rank: "Frequency rank. 1 is the most frequent.",
    native: "The word in its native script.",
    romanization: "Standardized romanization (see Romanization above).",
    pronunciation: "An intuitive English-style respelling. Not the same as romanization.",
    english: "Primary English meaning.",
    alternative_meanings: "Other meanings, separated by semicolons.",
    part_of_speech: "Noun, verb, and so on.",
    lemma: "Dictionary form, when different from the listed word.",
    register: "Formality, such as formal, polite, or informal.",
    dialect: "Regional variety, when the word is not standard.",
    usage_notes: "Short notes on how the word is used.",
    example_native: "A validated example sentence, when available.",
    example_romanization: "Romanized example sentence.",
    example_english: "English translation of the example.",
    entry_id: "Stable id. Stays the same across versions.",
  };
  for (const column of COLUMNS) lines.push(`- ${column.header}: ${columnNotes[column.key] ?? ""}`);
  lines.push("", "CORRECTIONS", "", `Found a mistake? Visit ${context.siteUrl}/corrections`, "");
  return lines.join("\n");
}
