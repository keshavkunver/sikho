import fs from "node:fs";
import path from "node:path";

/**
 * Looks for development fixture traces in build output. Run after a
 * production build: any hit means test data could be served to visitors.
 */

export interface FixtureHit {
  file: string;
  marker: string;
}

const TEXT_EXTENSIONS = new Set([".json", ".js", ".mjs", ".cjs", ".html", ".txt", ".csv", ".tsv", ".md", ".rsc", ".xml", ".css"]);
/** Directories that hold framework caches or dev-only output, not shipped files. */
const SKIPPED_DIRS = new Set(["cache", "dev", "node_modules"]);
const MAX_TEXT_BYTES = 25 * 1024 * 1024;

const CONTENT_MARKERS: Array<{ name: string; pattern: RegExp }> = [
  { name: 'dataset kind "fixture"', pattern: /["']?kind["']?\s*:\s*["']fixture["']/ },
  { name: "fixture entry id (-fx-)", pattern: /\b[a-z]{2,}-fx-\d+/ },
  { name: "fixture title", pattern: /development fixture|\(not a real dataset\)/i },
  { name: "includesFixtures true", pattern: /["']?includesFixtures["']?\s*:\s*(?:true|!0)/ },
];

function* walk(dir: string): Generator<string> {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIPPED_DIRS.has(entry.name)) yield* walk(full);
    } else if (entry.isFile()) {
      yield full;
    }
  }
}

export function scanForFixtures(dirs: string[]): FixtureHit[] {
  const hits: FixtureHit[] = [];
  for (const dir of dirs) {
    for (const file of walk(dir)) {
      if (/fixture/i.test(path.basename(file))) hits.push({ file, marker: 'file name contains "fixture"' });
      if (!TEXT_EXTENSIONS.has(path.extname(file).toLowerCase())) continue;
      if (fs.statSync(file).size > MAX_TEXT_BYTES) continue;
      const text = fs.readFileSync(file, "utf8");
      for (const marker of CONTENT_MARKERS) {
        if (marker.pattern.test(text)) hits.push({ file, marker: marker.name });
      }
    }
  }
  return hits;
}
