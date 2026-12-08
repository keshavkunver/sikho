import path from "node:path";
import { scanForFixtures } from "@/lib/data/fixture-scan";

/**
 * Run after a production build (`npm run verify:no-fixtures`). Fails if any
 * generated data, download, or built file still carries development fixture
 * markers.
 */
const root = path.resolve(__dirname, "..");
const targets = ["src/generated", "public/downloads", ".next"].map((dir) => path.join(root, dir));
const hits = scanForFixtures(targets);

if (hits.length > 0) {
  console.error(`Fixture data found in build output (${hits.length}):`);
  for (const hit of hits) console.error(`  ${path.relative(root, hit.file)}: ${hit.marker}`);
  console.error("\nRebuild without SIKHO_INCLUDE_FIXTURES / --fixtures and try again.");
  process.exit(1);
}
console.log("No fixture data found in src/generated, public/downloads, or .next.");
