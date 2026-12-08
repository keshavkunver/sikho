import { describe, expect, it } from "vitest";
import { buildSearchIndex, foldLatin, isNativeQuery, searchEntries } from "../../src/lib/learn/search";
import { entry, HINDI, URDU } from "./learn-fixtures";

const ids = (list: { id: string }[]) => list.map((e) => e.id);
const hindi = buildSearchIndex(HINDI);

describe("search", () => {
  it("returns everything for an empty or blank query", () => {
    expect(ids(searchEntries(hindi, ""))).toEqual(ids(HINDI));
    expect(ids(searchEntries(hindi, "   "))).toEqual(ids(HINDI));
  });

  it("folds diacritics and case in Latin fields", () => {
    expect(foldLatin("  Jānā ")).toBe("jana");
    expect(ids(searchEntries(hindi, "KYA"))).toEqual(["h2"]);
    expect(ids(searchEntries(hindi, "kyā"))).toEqual(["h2"]);
    expect(ids(searchEntries(hindi, "jana"))).toEqual(["h3"]);
  });

  it("matches pronunciation", () => {
    expect(ids(searchEntries(hindi, "kyaa"))).toEqual(["h2"]);
    expect(ids(searchEntries(hindi, "jah-nah"))).toEqual(["h3"]);
  });

  it("matches English translations and alternatives, ignoring a leading 'to'", () => {
    expect(ids(searchEntries(hindi, "go"))[0]).toBe("h3");
    expect(ids(searchEntries(hindi, "leave"))).toEqual(["h3"]);
    expect(ids(searchEntries(hindi, "are"))).toContain("h1");
  });

  it("matches Devanagari by NFC substring", () => {
    expect(ids(searchEntries(hindi, "क्या"))).toEqual(["h2"]);
    expect(ids(searchEntries(hindi, "जा"))).toEqual(["h3"]);
    // decomposed nukta input still matches the composed form
    const index = buildSearchIndex([entry(1, { id: "x", native: "ज़रूर", translation: "certainly" })]);
    expect(ids(searchEntries(index, "ज़"))).toEqual(["x"]);
  });

  it("matches Urdu script", () => {
    const urdu = buildSearchIndex(URDU);
    expect(ids(searchEntries(urdu, "کیا"))).toEqual(["u2"]);
    expect(searchEntries(urdu, "xyz")).toEqual([]);
  });

  it("does not match Latin queries against native script or vice versa", () => {
    expect(searchEntries(hindi, "है")).toHaveLength(1);
    expect(searchEntries(hindi, "zzz")).toEqual([]);
  });

  it("detects native queries", () => {
    expect(isNativeQuery("hai")).toBe(false);
    expect(isNativeQuery("#12")).toBe(false);
    expect(isNativeQuery("है")).toBe(true);
    expect(isNativeQuery("ہے")).toBe(true);
  });

  it("handles rank queries with and without #", () => {
    expect(ids(searchEntries(hindi, "12"))[0]).toBe("h12");
    expect(ids(searchEntries(hindi, "#12"))).toEqual(["h12"]);
    expect(ids(searchEntries(hindi, "# 40"))).toEqual(["h40"]);
  });

  it("ranks exact above prefix above substring, then by frequency rank", () => {
    const index = buildSearchIndex([
      entry(1, { id: "sub", translation: "bear" }),
      entry(2, { id: "pre", translation: "ear drum" }),
      entry(3, { id: "exact", translation: "ear" }),
      entry(4, { id: "pre2", translation: "early" }),
    ]);
    expect(ids(searchEntries(index, "ear"))).toEqual(["exact", "pre", "pre2", "sub"]);
  });

  it("prefers meaning matches over pronunciation matches within a tier", () => {
    const index = buildSearchIndex([
      entry(1, { id: "pron", translation: "alpha", pronunciation: "tea" }),
      entry(2, { id: "mean", translation: "tea" }),
    ]);
    expect(ids(searchEntries(index, "tea"))).toEqual(["mean", "pron"]);
  });

  it("does not mutate the entries", () => {
    const copy = JSON.stringify(HINDI);
    searchEntries(hindi, "a");
    expect(JSON.stringify(HINDI)).toBe(copy);
  });
});
