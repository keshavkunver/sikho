import { describe, expect, it } from "vitest";
import { filterLanguages, normalizeSearch, type LibraryItem } from "../../src/lib/library-search";

const item = (over: Partial<LibraryItem>): LibraryItem => ({
  slug: "x",
  englishName: "X",
  nativeName: "X",
  bcp47: "en",
  direction: "ltr",
  iso639_1: null,
  iso639_3: null,
  group: "world",
  availability: "coming-soon",
  entryCount: null,
  ...over,
});

const items = [
  item({ slug: "hindi", englishName: "Hindi", nativeName: "हिन्दी", iso639_1: "hi", iso639_3: "hin", group: "south-asian" }),
  item({ slug: "spanish", englishName: "Spanish", nativeName: "Español", iso639_1: "es", iso639_3: "spa" }),
  item({ slug: "urdu", englishName: "Urdu", nativeName: "اردو", iso639_1: "ur", iso639_3: "urd", direction: "rtl" }),
  item({ slug: "bodo", englishName: "Bodo", nativeName: "बर'", iso639_1: null, iso639_3: "brx" }),
];
const slugs = (query: string) => filterLanguages(items, query).map((l) => l.slug);

describe("library search", () => {
  it("returns everything for an empty or blank query", () => {
    expect(slugs("")).toHaveLength(4);
    expect(slugs("   ")).toHaveLength(4);
  });
  it("matches English name case-insensitively", () => {
    expect(slugs("HIND")).toEqual(["hindi"]);
  });
  it("ignores diacritics", () => {
    expect(slugs("espanol")).toEqual(["spanish"]);
    expect(slugs("ESPAÑOL")).toEqual(["spanish"]);
  });
  it("matches native names", () => {
    expect(slugs("हिन्दी")).toEqual(["hindi"]);
    expect(slugs("اردو")).toEqual(["urdu"]);
  });
  it("matches ISO 639-1 and 639-3 codes", () => {
    expect(slugs("ur")).toContain("urdu");
    expect(slugs("brx")).toEqual(["bodo"]);
  });
  it("returns nothing for a miss", () => {
    expect(slugs("klingon")).toEqual([]);
  });
  it("normalizes whitespace", () => {
    expect(normalizeSearch("  Hin   Di ")).toBe("hin di");
  });
});
