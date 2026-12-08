import type { Dataset, VocabularyEntry } from "@/lib/schema/dataset";

/**
 * Flat row shape shared by CSV, TSV, and XLSX so the three formats can never
 * drift apart. Unvalidated example sentences are omitted from every export.
 */

export interface ColumnDef {
  key: string;
  header: string;
  value: (entry: VocabularyEntry) => string | number;
}

export const COLUMNS: ColumnDef[] = [
  { key: "rank", header: "rank", value: (e) => e.rank },
  { key: "native", header: "native", value: (e) => e.native },
  { key: "romanization", header: "romanization", value: (e) => e.romanization },
  { key: "pronunciation", header: "pronunciation", value: (e) => e.pronunciation },
  { key: "english", header: "english", value: (e) => e.translation },
  { key: "alternative_meanings", header: "alternative_meanings", value: (e) => e.alternativeTranslations.join("; ") },
  { key: "part_of_speech", header: "part_of_speech", value: (e) => e.partOfSpeech ?? "" },
  { key: "lemma", header: "lemma", value: (e) => e.lemma ?? "" },
  { key: "register", header: "register", value: (e) => e.register ?? "" },
  { key: "dialect", header: "dialect", value: (e) => e.dialect ?? "" },
  { key: "usage_notes", header: "usage_notes", value: (e) => e.usageNotes ?? "" },
  { key: "example_native", header: "example_native", value: (e) => (e.example?.validated ? e.example.native : "") },
  { key: "example_romanization", header: "example_romanization", value: (e) => (e.example?.validated ? (e.example.romanization ?? "") : "") },
  { key: "example_english", header: "example_english", value: (e) => (e.example?.validated ? e.example.translation : "") },
  { key: "entry_id", header: "entry_id", value: (e) => e.id },
];

/** Byte-order mark so Excel opens UTF-8 CSV files with the right encoding. */
export const UTF8_BOM = "﻿";

function csvCell(value: string | number): string {
  const text = String(value).normalize("NFC");
  // Neutralize spreadsheet formula injection without changing real words:
  // a leading =, +, -, or @ is prefixed with an apostrophe only when the cell
  // would otherwise be read as a formula.
  const safe = /^[=+\-@]/.test(text) && !/^-\d/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(dataset: Dataset): string {
  const lines = [COLUMNS.map((c) => c.header).join(",")];
  for (const entry of dataset.entries) {
    lines.push(COLUMNS.map((c) => csvCell(c.value(entry))).join(","));
  }
  return UTF8_BOM + lines.join("\r\n") + "\r\n";
}

/** TSV cells cannot contain tabs or line breaks, so they are collapsed to spaces. */
function tsvCell(value: string | number): string {
  return String(value).normalize("NFC").replace(/[\t\r\n]+/g, " ").trim();
}

export const TSV_COLUMNS = ["Native", "English", "Romanization", "Pronunciation", "Notes", "Rank", "ID", "Tags"] as const;

/**
 * Flashcard TSV. The `#` header lines are Anki's documented file headers
 * (Anki 2.1.54+): they preset the separator, disable HTML, name the columns,
 * and point duplicate detection at the stable entry id so homographs (two
 * entries with the same native spelling) import as separate notes.
 */
export function toFlashcardTsv(dataset: Dataset, deckName: string): string {
  const tag = `sikho sikho-${dataset.meta.languageId}`;
  const header = [
    "#separator:tab",
    "#html:false",
    `#columns:${TSV_COLUMNS.join("\t")}`,
    `#deck:${deckName}`,
    `#guid column:${TSV_COLUMNS.indexOf("ID") + 1}`,
    `#tags column:${TSV_COLUMNS.indexOf("Tags") + 1}`,
  ];
  const rows = dataset.entries.map((e) => {
    const back = [e.translation, ...e.alternativeTranslations].join(", ");
    return [e.native, back, e.romanization, e.pronunciation, e.usageNotes ?? "", e.rank, `sikho-${e.id}`, tag].map(tsvCell).join("\t");
  });
  return [...header, ...rows].join("\n") + "\n";
}
