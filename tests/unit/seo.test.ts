import { describe, expect, it } from "vitest";
import type { CatalogLanguage } from "../../src/lib/data/catalog-types";
import { languageDescription, languageTitle } from "../../src/lib/seo/language-meta";
import { buildBreadcrumbJsonLd, buildDatasetJsonLd, serializeJsonLd } from "../../src/lib/seo/json-ld";
import { buildSitemapEntries } from "../../src/lib/seo/sitemap-entries";

const dataset = {
  version: "1.0.0",
  publishedAt: "2026-01-02",
  lastUpdated: "2026-02-03",
  entryCount: 2000,
  license: { id: "CC-BY-SA-4.0", name: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/", attribution: "Sikho" },
  downloads: [
    { format: "csv", href: "/downloads/hindi/a.csv", fileName: "a.csv", bytes: 1234 },
    { format: "zip", href: "/downloads/hindi/a.zip", fileName: "a.zip", bytes: 5678 },
  ],
};
const lang = (slug: string, availability: CatalogLanguage["availability"], name = slug): CatalogLanguage =>
  ({ slug, id: slug, englishName: name, bcp47: "hi", availability, dataset: availability === "coming-soon" ? null : dataset }) as unknown as CatalogLanguage;

describe("titles and descriptions", () => {
  it("builds a keyworded title for available languages", () => {
    expect(languageTitle(lang("hindi", "published", "Hindi"))).toBe("2,000 most common Hindi words, with English meanings");
  });
  it("builds a coming-soon title", () => {
    expect(languageTitle(lang("tamil", "coming-soon", "Tamil"))).toBe("Tamil is coming soon");
  });
  it("has no em dashes", () => {
    expect(languageDescription(lang("hindi", "published", "Hindi"))).not.toContain("—");
  });
});

describe("JSON-LD", () => {
  const site = { name: "sikho", url: "https://sikho.example", creatorName: null };
  it("builds a Dataset with distribution", () => {
    const ld = buildDatasetJsonLd(lang("hindi", "published", "Hindi"), site, "desc");
    expect(ld["@type"]).toBe("Dataset");
    expect(ld.isAccessibleForFree).toBe(true);
    expect(ld.inLanguage).toBe("hi");
    expect(ld.version).toBe("1.0.0");
    expect(ld.license).toBe("https://creativecommons.org/licenses/by-sa/4.0/");
    expect(ld.distribution).toHaveLength(2);
    expect(ld.distribution[0].contentUrl).toBe("https://sikho.example/downloads/hindi/a.csv");
    expect(ld.url).toBe("https://sikho.example/languages/hindi");
    expect(ld.creator["@type"]).toBe("Organization");
  });
  it("throws without a dataset", () => {
    expect(() => buildDatasetJsonLd(lang("tamil", "coming-soon"), site, "d")).toThrow();
  });
  it("builds a breadcrumb list with positions", () => {
    const ld = buildBreadcrumbJsonLd("https://sikho.example/", [
      { name: "Home", path: "/" },
      { name: "Languages", path: "/languages" },
    ]);
    expect(ld.itemListElement.map((i) => i.position)).toEqual([1, 2]);
    expect(ld.itemListElement[1].item).toBe("https://sikho.example/languages");
  });
  it("escapes < so a payload cannot close the script tag", () => {
    const out = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("<");
    expect(JSON.parse(out).name).toContain("</script>");
  });
});

describe("sitemap", () => {
  const entries = buildSitemapEntries(
    "https://sikho.example",
    [lang("hindi", "published"), lang("urdu", "fixture"), lang("tamil", "coming-soon")],
    ["anki"],
  );
  const urls = entries.map((e) => e.url);
  it("lists only published language pages", () => {
    expect(urls).toContain("https://sikho.example/languages/hindi");
    expect(urls).not.toContain("https://sikho.example/languages/urdu");
    expect(urls).not.toContain("https://sikho.example/languages/tamil");
  });
  it("lists static pages and guides", () => {
    for (const path of ["/", "/languages", "/mission", "/creator", "/method", "/open-data", "/guides", "/corrections", "/guides/anki"]) {
      expect(urls).toContain(`https://sikho.example${path === "/" ? "/" : path}`);
    }
  });
});
