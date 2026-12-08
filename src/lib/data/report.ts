import type { Dataset } from "@/lib/schema/dataset";
import { ENTRY_VALIDATION_LEVELS } from "@/lib/schema/dataset";
import type { LanguageRegistryEntry } from "@/lib/schema/language";
import { publicationIssues, type DatasetCheckResult, type Issue } from "./validate";
import type { Availability } from "./catalog-types";

/** Pure markdown generator for `reports/quality-<id>.md`. No clock, no filesystem. */

export interface ReportInput {
  language: LanguageRegistryEntry;
  dataset: Dataset;
  result: DatasetCheckResult;
  availability: Availability;
}

function percent(part: number, whole: number): string {
  if (whole === 0) return "0%";
  return `${((part / whole) * 100).toFixed(1)}%`;
}

function table(header: string[], rows: string[][]): string[] {
  const escape = (cell: string) => cell.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
  return [`| ${header.join(" | ")} |`, `| ${header.map(() => "---").join(" | ")} |`, ...rows.map((row) => `| ${row.map(escape).join(" | ")} |`)];
}

function issueSection(title: string, issues: Issue[]): string[] {
  if (issues.length === 0) return [`### ${title}`, "", "None.", ""];
  const rows = issues.map((issue) => [issue.code, issue.entryId ?? "", issue.message]);
  return [`### ${title} (${issues.length})`, "", ...table(["Code", "Entry", "Message"], rows), ""];
}

export function gateIssues(dataset: Dataset): Issue[] {
  return dataset.meta.kind === "production" ? publicationIssues(dataset) : [];
}

export function buildQualityReport({ language, dataset, result, availability }: ReportInput): string {
  const { meta } = dataset;
  const { stats } = result;
  const lines: string[] = [];
  lines.push(`# Quality report: ${language.englishName}`, "");
  if (meta.kind === "fixture") {
    lines.push("> DEVELOPMENT FIXTURE. This is test data, not a frequency list. It can never be published.", "");
  }
  lines.push(
    `- Dataset: ${meta.title}`,
    `- Kind: ${meta.kind}`,
    `- Version: ${meta.version}`,
    `- Last updated: ${meta.lastUpdated}`,
    `- Registry status: ${language.status}`,
    `- Availability on the site: ${availability}`,
    `- Validation status: ${meta.validation.status}`,
    `- Reviewers: ${meta.validation.reviewers.length > 0 ? meta.validation.reviewers.join(", ") : "none"}`,
    "",
    "## Entry count",
    "",
    `- Target: ${stats.targetEntryCount}`,
    `- Actual: ${stats.entryCount}`,
    `- Difference: ${stats.entryCount - stats.targetEntryCount >= 0 ? "+" : ""}${stats.entryCount - stats.targetEntryCount}`,
    `- Progress: ${percent(stats.entryCount, stats.targetEntryCount)}`,
    "",
    "## Entry validation levels",
    "",
    ...table(
      ["Level", "Entries", "Share"],
      ENTRY_VALIDATION_LEVELS.map((level) => [level, String(stats.byValidation[level] ?? 0), percent(stats.byValidation[level] ?? 0, stats.entryCount)]),
    ),
    "",
    "## Coverage",
    "",
    ...table(
      ["Field", "Entries", "Share"],
      [
        ["Pronunciation", String(stats.withPronunciation), percent(stats.withPronunciation, stats.entryCount)],
        ["Part of speech", String(stats.withPartOfSpeech), percent(stats.withPartOfSpeech, stats.entryCount)],
        ["Alternative translations", String(stats.withAlternatives), percent(stats.withAlternatives, stats.entryCount)],
        ["Usage notes", String(stats.withUsageNotes), percent(stats.withUsageNotes, stats.entryCount)],
        ["Validated example", String(stats.withValidatedExample), percent(stats.withValidatedExample, stats.entryCount)],
        ["Unvalidated example (hidden)", String(stats.withUnvalidatedExample), percent(stats.withUnvalidatedExample, stats.entryCount)],
      ],
    ),
    "",
    "## Issues",
    "",
    ...issueSection("Errors", result.issues.filter((issue) => issue.level === "error")),
    ...issueSection("Warnings", result.issues.filter((issue) => issue.level === "warning")),
    "## Publication gate",
    "",
  );
  if (meta.kind === "fixture") {
    lines.push("Result: NOT ELIGIBLE. Fixtures are development data and are never published.", "");
  } else {
    const gate = gateIssues(dataset);
    if (gate.length === 0 && result.publishable) {
      lines.push("Result: PASS. Every publication rule holds.", "");
    } else {
      lines.push(`Result: FAIL. ${gate.length} rule(s) not met.`, "");
      for (const issue of gate) lines.push(`- ${issue.message}`);
      if (gate.length === 0) lines.push("- The dataset has validation errors listed above.");
      lines.push("");
    }
  }
  return lines.join("\n");
}
