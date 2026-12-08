import { describe, expect, it } from "vitest";
import { getGuide, guides } from "@/content/guides";

const REQUIRED = [
  "how-to-use-sikho",
  "import-into-anki",
  "import-into-quizlet",
  "study-with-google-sheets",
  "import-into-notion",
  "study-offline-with-pdfs",
  "practice-with-ai",
  "learn-your-first-2000-words",
];
const THIRD_PARTY_APPS = ["import-into-anki", "import-into-quizlet", "study-with-google-sheets", "import-into-notion"];

describe("guides", () => {
  it("has unique slugs matching the required eight", () => {
    const slugs = guides.map((g) => g.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect([...slugs].sort()).toEqual([...REQUIRED].sort());
  });

  it("has numbered steps, troubleshooting and metadata for every guide", () => {
    for (const g of guides) {
      expect(g.steps.length, g.slug).toBeGreaterThanOrEqual(3);
      expect(g.troubleshooting.length, g.slug).toBeGreaterThanOrEqual(1);
      expect(g.title && g.description && g.intro.length && g.whatYouNeed.length, g.slug).toBeTruthy();
      expect(g.downloadFormats.length, g.slug).toBeGreaterThan(0);
      expect(g.figures, g.slug).toBeUndefined();
      expect(getGuide(g.slug)).toBe(g);
      for (const r of g.related ?? []) expect(getGuide(r), `${g.slug} -> ${r}`).toBeDefined();
    }
  });

  it("discloses third-party terms and cites official docs", () => {
    for (const slug of THIRD_PARTY_APPS) {
      const g = getGuide(slug)!;
      expect(g.thirdParty?.disclosure, slug).toMatch(/fees/i);
      expect(g.verifiedAgainst?.length, slug).toBeGreaterThan(0);
      for (const v of g.verifiedAgainst!) {
        expect(v.url).toMatch(/^https:\/\//);
        expect(v.checked).toBe("2026-12-05");
      }
    }
    expect(getGuide("practice-with-ai")?.thirdParty).toBeDefined();
  });

  it("has no dashes or prices in guide text", () => {
    const text = JSON.stringify(guides);
    expect(text).not.toMatch(/[—–]/);
    expect(text).not.toMatch(/\$\d/);
  });

  it("returns undefined for unknown slugs", () => {
    expect(getGuide("nope")).toBeUndefined();
  });
});
