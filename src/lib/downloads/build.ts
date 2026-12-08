import fs from "node:fs";
import path from "node:path";
import type { Dataset } from "@/lib/schema/dataset";
import type { LanguageRegistryEntry } from "@/lib/schema/language";
import type { DownloadFormat } from "@/lib/data/catalog-types";
import { toFlashcardTsv, toCsv } from "./tabular";
import { toPdf, FONT_DIR } from "./pdf";
import { toXlsx } from "./xlsx";
import { toZip } from "./zip";
import type { ExportContext } from "./readme";

export interface BuiltFile {
  format: DownloadFormat;
  fileName: string;
  bytes: Buffer;
}

export const SITE_NAME = "Sikho";

/** `sikho-hindi-v1.0.0`, or `sikho-hindi-fixture-v0.0.1` so test data cannot be mistaken for a release. */
export function downloadBaseName(language: LanguageRegistryEntry, dataset: Dataset): string {
  const fixture = dataset.meta.kind === "fixture" ? "-fixture" : "";
  return `sikho-${language.slug}${fixture}-v${dataset.meta.version}`;
}

/**
 * Builds every download for one dataset. Anki APKG is deliberately absent: see
 * DATASETS.md. The JSON file is the complete canonical dataset.
 */
export async function buildDownloads(
  language: LanguageRegistryEntry,
  dataset: Dataset,
  siteUrl: string,
  options: { fontDir?: string } = {},
): Promise<BuiltFile[]> {
  const sorted: Dataset = { ...dataset, entries: [...dataset.entries].sort((a, b) => a.rank - b.rank) };
  const context: ExportContext = { language, dataset: sorted, siteUrl: siteUrl.replace(/\/$/, ""), siteName: SITE_NAME };
  const base = downloadBaseName(language, sorted);
  const deckName = `${SITE_NAME}::${language.englishName}${sorted.meta.kind === "fixture" ? " (fixture)" : ""}`;

  const files: BuiltFile[] = [
    { format: "csv", fileName: `${base}.csv`, bytes: Buffer.from(toCsv(sorted), "utf8") },
    { format: "tsv", fileName: `${base}.tsv`, bytes: Buffer.from(toFlashcardTsv(sorted, deckName), "utf8") },
    { format: "xlsx", fileName: `${base}.xlsx`, bytes: await toXlsx(context) },
    { format: "pdf", fileName: `${base}.pdf`, bytes: await toPdf(context, options) },
    { format: "json", fileName: `${base}.json`, bytes: Buffer.from(JSON.stringify(sorted, null, 2) + "\n", "utf8") },
  ];

  const oflPath = path.join(options.fontDir ?? FONT_DIR, "OFL.txt");
  const zip = toZip({
    context,
    members: files.map(({ fileName, bytes }) => ({ fileName, bytes })),
    fontLicense: fs.existsSync(oflPath) ? fs.readFileSync(oflPath, "utf8") : null,
  });
  files.push({ format: "zip", fileName: `${base}-all.zip`, bytes: Buffer.from(zip) });
  return files;
}
