import fs from "node:fs";
import path from "node:path";
import type { Dataset } from "@/lib/schema/dataset";
import type { LanguageRegistry } from "@/lib/schema/language";
import { buildDownloads } from "@/lib/downloads/build";
import type { Catalog, DownloadFile, LearnerEntry } from "./catalog-types";
import { toLearnerEntry } from "./catalog-types";
import { loadDatasetDir, loadRegistry, type LoadedFile } from "./load";
import { buildQualityReport } from "./report";
import { resolveCatalog, shouldIncludeFixtures, type CheckedDataset } from "./resolve";
import { PUBLICATION_GATE_CODES, checkDataset, checkRegistry, type Issue } from "./validate";

/**
 * The whole data build, parameterized by a root directory so tests can run it
 * in a temp folder. `analyze` only reads and checks; `runPipeline` also cleans
 * and writes `src/generated`, `public/downloads`, and `reports`.
 */

export interface PipelineOptions {
  root: string;
  env: Record<string, string | undefined>;
  argv: string[];
  siteUrl: string;
}

export interface Finding {
  /** File or area the finding belongs to, e.g. "data/datasets/hindi.json". */
  scope: string;
  level: "error" | "warning";
  code: string;
  message: string;
  entryId?: string;
}

export interface Analysis {
  includeFixtures: boolean;
  registry: LanguageRegistry | null;
  production: Map<string, CheckedDataset>;
  fixtures: Map<string, CheckedDataset>;
  findings: Finding[];
}

export interface PipelineResult {
  ok: boolean;
  includeFixtures: boolean;
  findings: Finding[];
  catalog: Catalog | null;
}

const rel = (root: string, file: string) => path.relative(root, file).split(path.sep).join("/");

function toFindings(scope: string, issues: Issue[], downgradeGate: boolean): Finding[] {
  return issues.map((issue) => ({
    scope,
    level: downgradeGate && issue.level === "error" && PUBLICATION_GATE_CODES.has(issue.code) ? "warning" : issue.level,
    code: issue.code,
    message: downgradeGate && issue.level === "error" && PUBLICATION_GATE_CODES.has(issue.code) ? `Not publishable yet: ${issue.message}` : issue.message,
    entryId: issue.entryId,
  }));
}

function loadChecked(
  root: string,
  dir: string,
  expectedKind: "production" | "fixture",
  registry: LanguageRegistry,
  findings: Finding[],
): Map<string, CheckedDataset> {
  const checked = new Map<string, CheckedDataset>();
  for (const loaded of loadDatasetDir(dir) as LoadedFile<Dataset>[]) {
    const scope = rel(root, loaded.file);
    for (const message of loaded.errors) findings.push({ scope, level: "error", code: "invalid-file", message });
    const dataset = loaded.value;
    if (!dataset) continue;

    const expectedName = `${dataset.meta.languageId}.json`;
    if (path.basename(loaded.file) !== expectedName) {
      findings.push({ scope, level: "error", code: "file-name", message: `File name must be ${expectedName} to match meta.languageId.` });
    }
    if (dataset.meta.kind !== expectedKind) {
      findings.push({ scope, level: "error", code: "wrong-kind", message: `Datasets in ${expectedKind === "production" ? "data/datasets" : "data/fixtures"} must have kind "${expectedKind}", not "${dataset.meta.kind}".` });
    }
    const language = registry.languages.find((entry) => entry.id === dataset.meta.languageId);
    const result = checkDataset(dataset, language);
    // A production draft for a language that is not marked published is work in
    // progress, so failing the publication gate is a warning, not a build failure.
    const downgrade = expectedKind === "production" && language?.status !== "published";
    findings.push(...toFindings(scope, result.issues, downgrade));
    checked.set(dataset.meta.languageId, { dataset, result });
  }
  return checked;
}

export function analyze(options: PipelineOptions): Analysis {
  const { root } = options;
  const findings: Finding[] = [];
  const includeFixtures = shouldIncludeFixtures(options.env, options.argv);
  const production = new Map<string, CheckedDataset>();
  const fixtures = new Map<string, CheckedDataset>();

  const registryFile = path.join(root, "data", "languages.json");
  const loaded = loadRegistry(registryFile);
  for (const message of loaded.errors) findings.push({ scope: rel(root, registryFile), level: "error", code: "invalid-file", message });
  const registry = loaded.value;
  if (!registry) return { includeFixtures, registry, production, fixtures, findings };

  findings.push(...toFindings(rel(root, registryFile), checkRegistry(registry), false));

  for (const [id, checked] of loadChecked(root, path.join(root, "data", "datasets"), "production", registry, findings)) production.set(id, checked);
  // Fixtures are not even read unless requested, so they cannot break or leak into a production build.
  if (includeFixtures) {
    for (const [id, checked] of loadChecked(root, path.join(root, "data", "fixtures"), "fixture", registry, findings)) fixtures.set(id, checked);
  }

  const resolved = resolveCatalog({ registry, production, fixtures, includeFixtures });
  for (const message of resolved.errors) findings.push({ scope: "catalog", level: "error", code: "published-not-ready", message });
  if (options.env.VERCEL_ENV === "production") {
    for (const language of resolved.languages) {
      if (language.availability === "fixture" || language.dataset?.kind === "fixture") {
        findings.push({ scope: "catalog", level: "error", code: "fixture-in-production", message: `${language.englishName} resolved to fixture data in a production build.` });
      }
    }
  }
  return { includeFixtures, registry, production, fixtures, findings };
}

export function hasErrors(findings: Finding[]): boolean {
  return findings.some((finding) => finding.level === "error");
}

function removeDir(dir: string) {
  fs.rmSync(dir, { recursive: true, force: true });
}

function writeFile(file: string, content: string | Uint8Array) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

export async function runPipeline(options: PipelineOptions): Promise<PipelineResult> {
  const { root } = options;
  const generated = path.join(root, "src", "generated");
  const downloadsDir = path.join(root, "public", "downloads");
  const reportsDir = path.join(root, "reports");

  // Clean first, so a fixture build can never leave files behind for a production build.
  removeDir(generated);
  removeDir(downloadsDir);
  removeDir(reportsDir);

  const analysis = analyze(options);
  const { registry, production, fixtures, includeFixtures, findings } = analysis;
  if (!registry || hasErrors(findings)) return { ok: false, includeFixtures, findings, catalog: null };

  const first = resolveCatalog({ registry, production, fixtures, includeFixtures });
  const downloads = new Map<string, DownloadFile[]>();
  const entriesToWrite = new Map<string, LearnerEntry[]>();
  const datasetsToReport: Array<{ fileName: string; checked: CheckedDataset; availability: (typeof first.languages)[number]["availability"] }> = [];

  for (const language of first.languages) {
    if (language.availability === "coming-soon") continue;
    const checked = (language.availability === "published" ? production : fixtures).get(language.id);
    if (!checked) continue;
    const registryEntry = registry.languages.find((entry) => entry.id === language.id);
    if (!registryEntry) continue;

    const built = await buildDownloads(registryEntry, checked.dataset, options.siteUrl);
    const files: DownloadFile[] = [];
    for (const file of built) {
      writeFile(path.join(downloadsDir, language.id, file.fileName), file.bytes);
      files.push({ format: file.format, href: `/downloads/${language.id}/${file.fileName}`, fileName: file.fileName, bytes: file.bytes.byteLength });
    }
    downloads.set(language.id, files);
    entriesToWrite.set(language.id, checked.dataset.entries.map(toLearnerEntry));
  }

  const resolved = resolveCatalog({ registry, production, fixtures, includeFixtures, downloads });
  const catalog: Catalog = {
    generatedAt: new Date().toISOString(),
    includesFixtures: resolved.languages.some((language) => language.availability === "fixture"),
    languages: resolved.languages,
  };

  writeFile(path.join(generated, "catalog.json"), JSON.stringify(catalog, null, 2) + "\n");
  for (const [id, entries] of entriesToWrite) writeFile(path.join(generated, "entries", `${id}.json`), JSON.stringify(entries) + "\n");

  for (const language of resolved.languages) {
    const prod = production.get(language.id);
    const fixture = fixtures.get(language.id);
    if (prod) datasetsToReport.push({ fileName: `quality-${language.id}.md`, checked: prod, availability: language.availability === "published" ? "published" : "coming-soon" });
    if (fixture) datasetsToReport.push({ fileName: `quality-${language.id}-fixture.md`, checked: fixture, availability: language.availability === "fixture" ? "fixture" : "coming-soon" });
  }
  for (const item of datasetsToReport) {
    const language = registry.languages.find((entry) => entry.id === item.checked.dataset.meta.languageId);
    if (!language) continue;
    writeFile(path.join(reportsDir, item.fileName), buildQualityReport({ language, dataset: item.checked.dataset, result: item.checked.result, availability: item.availability }));
  }

  return { ok: true, includeFixtures, findings, catalog };
}

/** Plain-text table of findings for the CLI. */
export function formatFindings(findings: Finding[]): string {
  if (findings.length === 0) return "No issues found.";
  const rows = findings.map((finding) => [finding.level.toUpperCase(), finding.scope, finding.code, finding.entryId ?? "", finding.message.split("\n")[0]]);
  const header = ["LEVEL", "WHERE", "CODE", "ENTRY", "MESSAGE"];
  const widths = header.map((title, index) => Math.min(48, Math.max(title.length, ...rows.map((row) => row[index].length))));
  const pad = (cell: string, width: number) => (cell.length > width ? cell.slice(0, width - 1) + "…" : cell.padEnd(width));
  const lastIndex = header.length - 1;
  const line = (row: string[]) => row.map((cell, index) => (index === lastIndex ? cell : pad(cell, widths[index]))).join("  ");
  const out = [line(header), ...rows.map(line)];
  // Multi-line messages (schema errors) are printed in full below the table.
  const detailed = findings.filter((finding) => finding.message.includes("\n"));
  for (const finding of detailed) out.push("", `${finding.scope} (${finding.code}):`, finding.message);
  return out.join("\n");
}
