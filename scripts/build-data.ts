import path from "node:path";
import { formatFindings, hasErrors, runPipeline } from "@/lib/data/pipeline";

/**
 * Builds everything the site reads from data/: the catalog, learner entries,
 * downloads, and quality reports. Exits 1 on any error so a bad dataset can
 * never reach a deploy. Run by `npm run data:build` before dev and build.
 */
async function main() {
  const root = path.resolve(__dirname, "..");
  const result = await runPipeline({
    root,
    env: process.env,
    argv: process.argv.slice(2),
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3005",
  });

  const problems = result.findings.filter((finding) => finding.level === "error");
  const notes = result.findings.filter((finding) => finding.level === "warning");
  if (notes.length > 0) console.warn(`Data warnings (${notes.length}):\n${formatFindings(notes)}\n`);
  if (!result.ok || hasErrors(result.findings)) {
    console.error(`\nData build FAILED with ${problems.length} error(s):\n${formatFindings(problems)}\n`);
    process.exit(1);
  }

  const catalog = result.catalog;
  if (!catalog) process.exit(1);
  const available = catalog.languages.filter((language) => language.availability !== "coming-soon");
  console.log(
    `Data build OK${result.includeFixtures ? " (fixtures included)" : ""}: ${catalog.languages.length} languages, ${available.length} available (${available.map((language) => `${language.id}:${language.availability}`).join(", ") || "none"}).`,
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
