import fs from "node:fs";
import path from "node:path";
import { buildImportedDataset, csvRowToRaw, importEntries, jsonToRaw, parseCsvText, type ImportIssue } from "@/lib/data/import";
import { loadRegistry } from "@/lib/data/load";
import { formatFindings } from "@/lib/data/pipeline";
import { checkDataset } from "@/lib/data/validate";

/**
 * npm run data:import -- --language hindi --input words.csv --meta meta.json [--out data/datasets/hindi.json] [--generate-ids hin]
 * Reads a contributor's file; never invents translations, ranks, sources, or ids.
 */

function parseArgs(argv: string[]): Record<string, string> {
  const args: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith("--")) continue;
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) args[arg.slice(2)] = "true";
    else {
      args[arg.slice(2)] = next;
      i++;
    }
  }
  return args;
}

function printIssues(issues: ImportIssue[]) {
  for (const issue of issues) console.error(`${issue.level.toUpperCase()}${issue.row !== null ? ` (row ${issue.row})` : ""}: ${issue.message}`);
}

function fail(message: string): never {
  console.error(message);
  console.error("\nUsage: npm run data:import -- --language <id> --input <file.csv|file.json> --meta <meta.json> [--out <path>] [--generate-ids <prefix>]");
  process.exit(1);
}

const root = path.resolve(__dirname, "..");
const args = parseArgs(process.argv.slice(2));
const languageId = args.language;
if (!languageId || !args.input || !args.meta) fail("Missing --language, --input, or --meta.");
if (args["generate-ids"] === "true") fail("--generate-ids needs a prefix, for example --generate-ids hin.");

const inputPath = path.resolve(args.input);
const metaPath = path.resolve(args.meta);
const outPath = path.resolve(args.out ?? path.join(root, "data", "datasets", `${languageId}.json`));
for (const file of [inputPath, metaPath]) if (!fs.existsSync(file)) fail(`File not found: ${file}`);

const issues: ImportIssue[] = [];
let rows;
let firstRowNumber = 1;
if (inputPath.toLowerCase().endsWith(".csv")) {
  const parsed = parseCsvText(fs.readFileSync(inputPath, "utf8"));
  issues.push(...parsed.issues);
  rows = parsed.rows.map(csvRowToRaw);
  firstRowNumber = 2;
} else if (inputPath.toLowerCase().endsWith(".json")) {
  const parsed = jsonToRaw(JSON.parse(fs.readFileSync(inputPath, "utf8")));
  issues.push(...parsed.issues);
  rows = parsed.rows;
} else {
  fail("Input must be a .csv or .json file.");
}

const imported = importEntries(rows, { generateIdPrefix: args["generate-ids"] ?? null, firstRowNumber });
issues.push(...imported.issues);

let metaJson: unknown;
try {
  metaJson = JSON.parse(fs.readFileSync(metaPath, "utf8"));
} catch (error) {
  fail(`Could not read the meta file as JSON: ${error instanceof Error ? error.message : String(error)}`);
}
const built = buildImportedDataset({ meta: metaJson, languageId, entries: imported.entries });
issues.push(...built.issues);

const errors = issues.filter((issue) => issue.level === "error");
printIssues(issues);
if (!built.dataset || errors.length > 0) {
  console.error(`\nNothing written. ${errors.length} error(s) to fix first.`);
  process.exit(1);
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(built.dataset, null, 2) + "\n");
console.log(`\nWrote ${imported.entries.length} entries to ${path.relative(process.cwd(), outPath)} (kind ${built.dataset.meta.kind}, validation ${built.dataset.meta.validation.status}).`);

const registry = loadRegistry(path.join(root, "data", "languages.json")).value;
const language = registry?.languages.find((entry) => entry.id === languageId);
const result = checkDataset(built.dataset, language);
console.log("\nDataset checks:");
console.log(
  formatFindings(
    result.issues.map((issue) => ({ scope: path.basename(outPath), level: issue.level, code: issue.code, message: issue.message, entryId: issue.entryId })),
  ),
);
console.log(result.publishable ? "\nThis dataset passes the publication gate." : "\nNot publishable yet. That is expected for a draft; see DATASETS.md for the gate.");
