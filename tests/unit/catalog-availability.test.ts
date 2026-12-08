import { describe, expect, it } from "vitest";
import type { Availability } from "../../src/lib/data/catalog-types";
import { availabilityLabel, groupLanguages, isAvailable, pageIndexing, pageKind } from "../../src/lib/data/availability";

type Fake = { slug: string; group: "south-asian" | "world"; availability: Availability };
const fake = (slug: string, group: Fake["group"], availability: Availability = "coming-soon"): Fake => ({ slug, group, availability });

describe("availability states", () => {
  it("treats published and fixture as available, coming-soon as not", () => {
    expect(isAvailable({ availability: "published" })).toBe(true);
    expect(isAvailable({ availability: "fixture" })).toBe(true);
    expect(isAvailable({ availability: "coming-soon" })).toBe(false);
  });
  it("indexes only published pages", () => {
    expect(pageIndexing({ availability: "published" })).toBe("index");
    expect(pageIndexing({ availability: "fixture" })).toBe("noindex");
    expect(pageIndexing({ availability: "coming-soon" })).toBe("noindex");
  });
  it("renders vocabulary pages for available and notices for coming-soon", () => {
    expect(pageKind({ availability: "fixture" })).toBe("vocabulary");
    expect(pageKind({ availability: "coming-soon" })).toBe("coming-soon");
  });
  it("labels states", () => {
    expect(availabilityLabel("published")).toBe("Available");
    expect(availabilityLabel("coming-soon")).toBe("Coming soon");
    expect(availabilityLabel("fixture")).toContain("test data");
  });
});

describe("groupLanguages", () => {
  const registry = [
    fake("urdu", "south-asian"),
    fake("tamil", "south-asian"),
    fake("bangla", "south-asian"),
    fake("hindi", "south-asian"),
    fake("punjabi", "south-asian"),
    fake("nepali", "south-asian"),
    fake("spanish", "world"),
    fake("french", "world", "published"),
    fake("german", "world"),
  ];
  it("splits groups", () => {
    const { southAsian, world } = groupLanguages(registry);
    expect(southAsian).toHaveLength(6);
    expect(world).toHaveLength(3);
  });
  it("leads South Asian with priority languages in order, then registry order", () => {
    const { southAsian } = groupLanguages(registry);
    expect(southAsian.map((l) => l.slug)).toEqual(["hindi", "nepali", "punjabi", "bangla", "urdu", "tamil"]);
  });
  it("puts available languages first, preserving registry order otherwise", () => {
    const withAvailable = registry.map((l) => (l.slug === "urdu" ? { ...l, availability: "fixture" as const } : l));
    expect(groupLanguages(withAvailable).southAsian[0].slug).toBe("urdu");
    expect(groupLanguages(registry).world.map((l) => l.slug)).toEqual(["french", "spanish", "german"]);
  });
  it("does not mutate input", () => {
    const copy = [...registry];
    groupLanguages(registry);
    expect(registry).toEqual(copy);
  });
});
