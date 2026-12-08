import { OFFICIAL_DOCS, WORKFLOWS_VERIFIED_ON } from "@/config/verified-workflows";
import { THIRD_PARTY_COMMON, type Guide } from "./types";

export const importIntoAnki: Guide = {
  slug: "import-into-anki",
  title: "Import a Sikho list into Anki",
  description: "Bring a Sikho word list into Anki, a flashcard app with spaced repetition, using the TSV file.",
  intro: [
    "Anki is a flashcard app that schedules reviews for you. Sikho's TSV file is made for it: it is a plain text file with tabs between columns, and it carries header lines that Anki reads on import.",
    "These steps are for the Anki desktop app, version 2.1.54 or newer.",
  ],
  whatYouNeed: [
    "The Anki desktop app, version 2.1.54 or newer.",
    "The TSV download (\"TSV for flashcards\") for your language, saved to your computer.",
  ],
  steps: [
    { title: "Download the TSV file", body: ["On your language's page, choose \"TSV for flashcards\". Keep the file as it is. Do not open and re-save it in a spreadsheet, because that can remove the header lines Anki reads."] },
    { title: "Start the import in Anki", body: ["Open Anki. In the menu bar, click File, then Import. Choose the TSV file you downloaded."] },
    { title: "Check the preview", body: ["Anki shows a preview of the file. The file is UTF-8 text, which Anki requires, so native scripts should appear correctly. The columns are Native, English, Romanization, Pronunciation, Notes, Rank, ID and Tags."] },
    { title: "Choose the note type and map the fields", body: ["Choose the Basic note type. Map the Native column to Front and the English column to Back. The import screen lets you pick which column in the file goes to which field."] },
    { title: "Import", body: ["Confirm the import. The cards appear in the deck you chose. Study them from the main Anki screen."], note: "The file also includes an ID column used as a unique identifier and a Tags column, set through header lines. If you import a newer version later, Anki can update the existing cards instead of duplicating them." },
  ],
  troubleshooting: [
    { problem: "The characters look broken.", fix: "Anki needs UTF-8 files. Re-download the TSV from Sikho and import it directly, without re-saving it in another program." },
    { problem: "Everything landed in one column.", fix: "Anki reads the separator from a header line in the file. If you edited the file, the first lines may have been changed. Download a fresh copy." },
    { problem: "Anki says the file has no headers or ignores them.", fix: "Header lines are supported in Anki 2.1.54 and newer. Update Anki, then try again." },
    { problem: "I imported twice and see duplicates or updates.", fix: "By default, Anki treats notes with the same first field as the same note and updates them. The import screen has a drop-down to ignore duplicates or import them as new notes." },
  ],
  downloadFormats: ["tsv"],
  thirdParty: { name: "Anki", disclosure: THIRD_PARTY_COMMON },
  verifiedAgainst: [
    { ...OFFICIAL_DOCS.ankiImportIntro, checked: WORKFLOWS_VERIFIED_ON },
    { ...OFFICIAL_DOCS.ankiTextFiles, checked: WORKFLOWS_VERIFIED_ON },
  ],
  unverified: [
    "The exact on-screen wording for choosing the Basic note type and for the field mapping controls. The official documentation says you can choose which field in the text file matches which field in the note, but it does not describe the labels, and they may differ between Anki versions.",
    "How to sync with AnkiWeb or mobile apps after importing. We did not check this.",
  ],
  related: ["learn-your-first-2000-words"],
};
