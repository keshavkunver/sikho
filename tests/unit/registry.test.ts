import { describe, expect, it } from "vitest";
import { checkRegistry } from "@/lib/data/validate";
import { LanguageRegistrySchema } from "@/lib/schema/language";
import { clone, readRegistry } from "./_helpers";

const SOUTH_ASIAN = [
  "Hindi", "Nepali", "Punjabi", "Bangla", "Urdu", "Tamil", "Telugu", "Gujarati", "Marathi", "Malayalam", "Kannada", "Sinhala", "Odia", "Assamese",
  "Sindhi", "Pashto", "Kashmiri", "Maithili", "Bhojpuri", "Dhivehi", "Dzongkha", "Balochi", "Konkani", "Manipuri", "Sanskrit", "Dogri", "Santali",
  "Bodo", "Newar", "Awadhi", "Magahi", "Chhattisgarhi", "Garhwali", "Kumaoni", "Saraiki", "Tulu", "Rohingya", "Kokborok", "Mizo", "Khasi", "Garo",
];
const WORLD = [
  "Spanish", "French", "Mandarin Chinese", "Arabic", "Portuguese", "Japanese", "Korean", "German", "Italian", "Russian", "Turkish", "Vietnamese", "Thai",
  "Indonesian", "Filipino", "Persian", "Swahili", "Greek", "Dutch", "Polish", "Ukrainian", "Hebrew", "Malay", "Cantonese", "Romanian", "Swedish",
  "Norwegian", "Danish", "Finnish", "Hungarian", "Czech", "Amharic", "English",
];
const RTL_SCRIPTS = new Set(["Arab", "Hebr", "Thaa", "Syrc", "Adlm", "Nkoo"]);

describe("language registry", () => {
  const registry = readRegistry();
  const languages = registry.languages;

  it("has 74 languages that pass the schema", () => {
    expect(LanguageRegistrySchema.safeParse(registry).success).toBe(true);
    expect(languages).toHaveLength(74);
    expect(languages.filter((l) => l.group === "south-asian")).toHaveLength(41);
    expect(languages.filter((l) => l.group === "world")).toHaveLength(33);
  });

  it("has unique ids and slugs and no registry errors", () => {
    expect(new Set(languages.map((l) => l.id)).size).toBe(74);
    expect(new Set(languages.map((l) => l.slug)).size).toBe(74);
    expect(checkRegistry(registry).filter((issue) => issue.level === "error")).toEqual([]);
  });

  it("lists every required South Asian and world language", () => {
    // Some names carry a clarifier, e.g. "Newar (Nepal Bhasa)"; compare the leading name.
    const lead = (name: string) => name.replace(/\s*\(.*\)$/, "");
    const south = languages.filter((l) => l.group === "south-asian").map((l) => lead(l.englishName));
    const world = languages.filter((l) => l.group === "world").map((l) => lead(l.englishName));
    expect(south.sort()).toEqual([...SOUTH_ASIAN].sort());
    expect(world.sort()).toEqual([...WORLD].sort());
  });

  it("curates Hindi, Nepali, Punjabi, and Bangla first", () => {
    const inCuration = languages.filter((l) => l.status === "in-curation").sort((a, b) => (a.curationPriority ?? 99) - (b.curationPriority ?? 99));
    expect(inCuration.map((l) => l.id)).toEqual(["hindi", "nepali", "punjabi", "bangla"]);
    expect(inCuration.map((l) => l.curationPriority)).toEqual([1, 2, 3, 4]);
    expect(languages.filter((l) => l.status === "published")).toEqual([]);
  });

  it("has no flag emoji anywhere", () => {
    const flag = /[\u{1F1E6}-\u{1F1FF}]/u;
    expect(JSON.stringify(registry)).not.toMatch(flag);
  });

  it("sets direction rtl for right-to-left scripts", () => {
    for (const l of languages) {
      const expected = RTL_SCRIPTS.has(l.scripts[0].code) ? "rtl" : "ltr";
      expect(l.direction, l.id).toBe(expected);
    }
  });

  it("detects duplicate ids and slugs", () => {
    const broken = clone(registry);
    broken.languages[1].id = broken.languages[0].id;
    broken.languages[2].slug = broken.languages[0].slug;
    const codes = checkRegistry(broken).map((issue) => issue.code);
    expect(codes).toContain("duplicate-language-id");
    expect(codes).toContain("duplicate-slug");
  });

  it("rejects a direction that disagrees with the primary script", () => {
    const broken = clone(registry);
    broken.languages[4].direction = "ltr"; // Urdu is Arab, rtl
    expect(LanguageRegistrySchema.safeParse(broken).success).toBe(false);
  });
});
