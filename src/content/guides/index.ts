import { howToUseSikho } from "./how-to-use-sikho";
import { importIntoAnki } from "./import-into-anki";
import { importIntoNotion } from "./import-into-notion";
import { importIntoQuizlet } from "./import-into-quizlet";
import { learnYourFirst2000Words } from "./learn-your-first-2000-words";
import { practiceWithAi } from "./practice-with-ai";
import { studyOfflineWithPdfs } from "./study-offline-with-pdfs";
import { studyWithGoogleSheets } from "./study-with-google-sheets";
import type { Guide } from "./types";

export type { Guide, GuideStep } from "./types";

export const guides: Guide[] = [
  howToUseSikho,
  learnYourFirst2000Words,
  importIntoAnki,
  importIntoQuizlet,
  studyWithGoogleSheets,
  importIntoNotion,
  studyOfflineWithPdfs,
  practiceWithAi,
];

export function getGuide(slug: string): Guide | undefined {
  return guides.find((g) => g.slug === slug);
}
