import { describe, expect, it } from "vitest";
import { checkDataset } from "@/lib/data/validate";
import { resolveCatalog, shouldIncludeFixtures, type CheckedDataset } from "@/lib/data/resolve";
import type { Dataset } from "@/lib/schema/dataset";
import { clone, language, readFixture, readRegistry, validProduction } from "./_helpers";

const checked = (dataset: Dataset, id = dataset.meta.languageId): [string, CheckedDataset] => [id, { dataset, result: checkDataset(dataset, language(id)) }];

describe("shouldIncludeFixtures", () => {
  it("is off by default", () => {
    expect(shouldIncludeFixtures({})).toBe(false);
    expect(shouldIncludeFixtures({ SIKHO_INCLUDE_FIXTURES: "0" })).toBe(false);
  });
  it("turns on with the env flag or --fixtures", () => {
    expect(shouldIncludeFixtures({ SIKHO_INCLUDE_FIXTURES: "1" })).toBe(true);
    expect(shouldIncludeFixtures({}, ["--fixtures"])).toBe(true);
  });
  it("never turns on in Vercel production", () => {
    expect(shouldIncludeFixtures({ SIKHO_INCLUDE_FIXTURES: "1", VERCEL_ENV: "production" }, ["--fixtures"])).toBe(false);
    expect(shouldIncludeFixtures({ SIKHO_INCLUDE_FIXTURES: "1", VERCEL_ENV: "preview" })).toBe(true);
  });
});

describe("availability", () => {
  const registry = readRegistry();
  const base = { registry, production: new Map<string, CheckedDataset>(), fixtures: new Map([checked(readFixture("hindi")), checked(readFixture("urdu"))]) };
  const availability = (out: ReturnType<typeof resolveCatalog>, id: string) => out.languages.find((l) => l.id === id)?.availability;

  it("is coming-soon for everything when fixtures are excluded", () => {
    const out = resolveCatalog({ ...base, includeFixtures: false });
    expect(out.errors).toEqual([]);
    expect(out.languages).toHaveLength(74);
    expect(out.languages.every((l) => l.availability === "coming-soon" && l.dataset === null)).toBe(true);
  });

  it("shows fixtures only for languages that have one", () => {
    const out = resolveCatalog({ ...base, includeFixtures: true });
    expect(availability(out, "hindi")).toBe("fixture");
    expect(availability(out, "urdu")).toBe("fixture");
    expect(availability(out, "tamil")).toBe("coming-soon");
    expect(out.languages.find((l) => l.id === "hindi")?.dataset?.kind).toBe("fixture");
  });

  it("publishes a language only when the registry says so and the dataset passes", () => {
    const published = { ...registry, languages: registry.languages.map((l) => (l.id === "hindi" ? { ...l, status: "published" as const } : l)) };
    const out = resolveCatalog({ ...base, registry: published, production: new Map([checked(validProduction())]), includeFixtures: false });
    expect(out.errors).toEqual([]);
    expect(availability(out, "hindi")).toBe("published");
  });

  it("does not publish a passing dataset the registry has not marked published", () => {
    const out = resolveCatalog({ ...base, production: new Map([checked(validProduction())]), includeFixtures: false });
    expect(availability(out, "hindi")).toBe("coming-soon");
  });

  it("errors when the registry says published but the dataset is missing or failing", () => {
    const published = { ...registry, languages: registry.languages.map((l) => (l.id === "hindi" ? { ...l, status: "published" as const } : l)) };
    const missing = resolveCatalog({ ...base, registry: published, includeFixtures: false });
    expect(missing.errors.join("\n")).toMatch(/Hindi is marked published but .*does not exist/);

    const draft = clone(validProduction());
    draft.meta.validation.status = "draft";
    const failing = resolveCatalog({ ...base, registry: published, production: new Map([checked(draft)]), includeFixtures: true });
    expect(failing.errors.join("\n")).toMatch(/fails publication checks[\s\S]*validated/);
    // A fixture must never stand in for a failing published dataset.
    expect(availability(failing, "hindi")).not.toBe("fixture");
  });
});
