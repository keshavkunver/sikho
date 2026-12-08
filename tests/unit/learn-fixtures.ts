import type { LearnerEntry } from "../../src/lib/data/catalog-types";

export function entry(rank: number, over: Partial<LearnerEntry> = {}): LearnerEntry {
  return {
    id: `e${rank}`,
    rank,
    native: `w${rank}`,
    romanization: `word${rank}`,
    pronunciation: `wurd${rank}`,
    translation: `meaning ${rank}`,
    alternativeTranslations: [],
    partOfSpeech: null,
    lemma: null,
    usageNotes: null,
    register: null,
    dialect: null,
    example: null,
    ...over,
  };
}

export const HINDI: LearnerEntry[] = [
  entry(1, { id: "h1", native: "है", romanization: "hai", pronunciation: "hay", translation: "is; are" }),
  entry(2, { id: "h2", native: "क्या", romanization: "kyā", pronunciation: "kyaa", translation: "what" }),
  entry(3, { id: "h3", native: "जाना", romanization: "jānā", pronunciation: "jah-nah", translation: "to go", alternativeTranslations: ["to leave"] }),
  entry(12, { id: "h12", native: "और", romanization: "aur", pronunciation: "or", translation: "and" }),
  entry(40, { id: "h40", native: "मैं", romanization: "maiṁ", pronunciation: "main", translation: "I" }),
];

export const URDU: LearnerEntry[] = [
  entry(1, { id: "u1", native: "ہے", romanization: "hai", pronunciation: "hay", translation: "is" }),
  entry(2, { id: "u2", native: "کیا", romanization: "kyā", pronunciation: "kyaa", translation: "what" }),
];
