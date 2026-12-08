import type { CatalogLanguage } from "../data/catalog-types";

const count = (n: number): string => n.toLocaleString("en-US");

export function languageTitle(language: Pick<CatalogLanguage, "englishName" | "dataset" | "availability">): string {
  if (language.availability === "coming-soon" || !language.dataset) return `${language.englishName} is coming soon`;
  return `${count(language.dataset.entryCount)} most common ${language.englishName} words, with English meanings`;
}

export function languageDescription(language: Pick<CatalogLanguage, "englishName" | "dataset" | "availability">): string {
  if (language.availability === "coming-soon" || !language.dataset) {
    return `A free ${language.englishName} vocabulary list is planned for Sikho. Browse the languages that are ready now.`;
  }
  return `The ${count(language.dataset.entryCount)} most frequently used ${language.englishName} words, each with its English meaning, romanization, and pronunciation. Learn them online or download the full list for free.`;
}
