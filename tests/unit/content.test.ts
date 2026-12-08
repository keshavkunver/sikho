import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { researchReferences } from "@/config/research";
import { missionBuilding, missionClosing, missionOpening, missionPromise, missionPullQuote } from "@/content/mission";
import { methodBuildSteps, methodLimitations } from "@/content/method";

const root = join(__dirname, "..", "..");
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const DASHES = /[—–]/;

describe("editorial copy", () => {
  it("has no em or en dashes in content, config, components, or page files", () => {
    const files = [
      ...walk(join(root, "src/content")),
      ...walk(join(root, "src/components/content")),
      join(root, "src/config/research.ts"),
      join(root, "src/config/verified-workflows.ts"),
      ...["mission", "creator", "method", "open-data", "guides", "corrections"].flatMap((d) =>
        walk(join(root, "src/app", d)).filter((f) => f.endsWith(".tsx")),
      ),
    ];
    expect(files.length).toBeGreaterThan(10);
    for (const f of files) expect(DASHES.test(readFileSync(f, "utf8")), f).toBe(false);
  });

  it("keeps the required mission lines", () => {
    const all = [...missionOpening, missionBuilding, missionPromise, missionPullQuote, missionClosing].join("\n");
    expect(all).toContain("You don't need to become fluent to make someone feel seen.");
    expect(all).toContain("Sometimes, a few words are enough.");
    expect(all).toContain("That's why I'm building Sikho.");
    expect(all).toContain("Have you ever been surrounded by people but felt disconnected because you couldn't speak their language?");
    expect(all).toContain("It's not necessarily about how well you speak.");
  });

  it("lists all six method limitations", () => {
    expect(methodLimitations).toHaveLength(6);
    const text = methodLimitations.map((l) => l.title.toLowerCase()).join(" | ");
    for (const phrase of ["coverage is not comprehension", "differ between languages", "spoken and written", "lemmas", "grammar, pronunciation", "no universal guarantee"]) {
      expect(text).toContain(phrase);
    }
    expect(methodBuildSteps.length).toBeGreaterThanOrEqual(4);
  });

  it("only lists research references that are complete (none fabricated)", () => {
    for (const r of researchReferences) {
      expect(r.title && r.authors && r.url && r.note).toBeTruthy();
      expect(r.url).toMatch(/^https:\/\//);
      expect(r.year).toBeGreaterThan(1900);
    }
  });

  it("method page renders the typed limitations and research config", () => {
    const src = readFileSync(join(root, "src/app/method/page.tsx"), "utf8");
    expect(src).toContain("methodLimitations");
    expect(src).toContain("researchReferences");
  });
});
