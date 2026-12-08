import { describe, expect, it } from "vitest";
import { filterEntries, frequencyRanges, matchesStatus, nextCount, paginate } from "../../src/lib/learn/filter";
import type { EntryProgress } from "../../src/lib/progress/store";
import { entry } from "./learn-fixtures";

const list = [1, 2, 3, 150, 300].map((r) => entry(r));
const at = "2026-01-01T00:00:00.000Z";
const progress: Record<string, EntryProgress> = {
  e1: { status: "learned", updatedAt: at },
  e2: { status: "practice", updatedAt: at },
};

describe("status filters", () => {
  it("filters each status", () => {
    const ids = (s: Parameters<typeof matchesStatus>[2]) => filterEntries(list, progress, s, null).map((e) => e.id);
    expect(ids("all")).toHaveLength(5);
    expect(ids("learned")).toEqual(["e1"]);
    expect(ids("practice")).toEqual(["e2"]);
    expect(ids("unlearned")).toEqual(["e2", "e3", "e150", "e300"]);
  });

  it("applies rank ranges inclusively", () => {
    expect(filterEntries(list, {}, "all", { min: 2, max: 150 }).map((e) => e.rank)).toEqual([2, 3, 150]);
  });
});

describe("frequencyRanges", () => {
  it("is empty when only one range would exist", () => {
    expect(frequencyRanges(50)).toEqual([]);
    expect(frequencyRanges(100)).toEqual([]);
  });
  it("shows only ranges that exist, clipped to the dataset size", () => {
    expect(frequencyRanges(150).map((r) => r.id)).toEqual(["1-100", "101-150"]);
    expect(frequencyRanges(2000).map((r) => r.id)).toEqual(["1-100", "101-250", "251-500", "501-1000", "1001-2000"]);
    expect(frequencyRanges(1200).at(-1)).toMatchObject({ min: 1001, max: 1200 });
  });
  it("covers entries beyond 2000", () => {
    expect(frequencyRanges(2500).at(-1)).toMatchObject({ min: 2001, max: 2500 });
  });
});

describe("pagination", () => {
  const items = Array.from({ length: 120 }, (_, i) => i);
  it("slices and reports remaining", () => {
    const page = paginate(items, 50);
    expect(page).toMatchObject({ shown: 50, total: 120, hasMore: true });
    expect(page.items).toHaveLength(50);
    expect(paginate(items, 500)).toMatchObject({ shown: 120, hasMore: false });
    expect(paginate([], 50)).toMatchObject({ shown: 0, total: 0, hasMore: false });
  });
  it("grows in steps and never past the total", () => {
    expect(nextCount(50, 50, 120)).toBe(100);
    expect(nextCount(100, 50, 120)).toBe(120);
  });
});
