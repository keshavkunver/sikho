import path from "node:path";
import { analyze, formatFindings, hasErrors } from "@/lib/data/pipeline";

/** Validates the registry and every dataset without writing anything. Pass --fixtures to include fixtures. */
const root = path.resolve(__dirname, "..");
const analysis = analyze({ root, env: process.env, argv: process.argv.slice(2), siteUrl: "http://localhost:3005" });

console.log(formatFindings(analysis.findings));
const errors = analysis.findings.filter((finding) => finding.level === "error").length;
const warnings = analysis.findings.length - errors;
console.log(`\n${analysis.registry?.languages.length ?? 0} languages, ${analysis.production.size} production dataset(s), ${analysis.fixtures.size} fixture(s) checked. ${errors} error(s), ${warnings} warning(s).`);
process.exit(hasErrors(analysis.findings) ? 1 : 0);
