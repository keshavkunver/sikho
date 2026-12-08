import { OFFICIAL_DOCS, WORKFLOWS_VERIFIED_ON } from "@/config/verified-workflows";
import { THIRD_PARTY_COMMON, type Guide } from "./types";

export const importIntoQuizlet: Guide = {
  slug: "import-into-quizlet",
  title: "Import a Sikho list into Quizlet",
  description: "Paste a small batch of a Sikho word list into a Quizlet study set using its import option.",
  intro: [
    "Quizlet lets you create a study set by pasting text, with one term and one definition per line. A few hundred words at a time is a comfortable way to start.",
  ],
  whatYouNeed: [
    "A Quizlet account.",
    "The CSV or TSV download for your language, opened in a spreadsheet or text editor so you can copy from it.",
  ],
  steps: [
    { title: "Prepare your text", body: ["Open the CSV or TSV file in a spreadsheet. Copy just the Native column and the English column, for a batch of words, such as the next 50."], note: "Tab-separated text pasted from a spreadsheet works well, because each row becomes one line with a tab between the two columns." },
    { title: "Start a new study set", body: ["In Quizlet, create a new study set."] },
    { title: "Open the import option", body: ["Look for the link to import from Word, Excel, Google Docs, or similar. Click it to open a text box."] },
    { title: "Paste and choose the separator", body: ["Paste your text into the box. Choose the separator that sits between the term and the definition: Tab if you copied from a spreadsheet, or Comma for a CSV file."] },
    { title: "Import and check", body: ["Click Import. Look through the cards that appear and fix any line that split in the wrong place. Then save the set and study."] },
  ],
  troubleshooting: [
    { problem: "Each card has the whole line in one side.", fix: "The separator did not match your text. Change the separator choice, or copy again from a spreadsheet so there are tabs between columns." },
    { problem: "Commas inside a translation split the card wrongly.", fix: "Use Tab as the separator instead of Comma." },
    { problem: "I cannot find the import link.", fix: "Quizlet changes its screens often. Search Quizlet's help center for importing study sets, or use a different tool from the guides list." },
    { problem: "Native script characters look wrong.", fix: "Copy from the file again, and make sure the spreadsheet opened it as UTF-8." },
  ],
  downloadFormats: ["tsv", "csv"],
  thirdParty: { name: "Quizlet", disclosure: THIRD_PARTY_COMMON + " Some Quizlet study features may require a paid plan." },
  verifiedAgainst: [
    {
      ...OFFICIAL_DOCS.quizletCreate,
      checked: WORKFLOWS_VERIFIED_ON,
      note: "Quizlet's help center blocked our automated check. The import steps here come from search results that summarize this page.",
    },
  ],
  unverified: [
    "The exact current wording and position of Quizlet's import option, and the exact names of the separator choices. We could only confirm in summaries that an import option exists, that it accepts pasted text with a tab, comma or custom separator between term and definition, and that it ends with an Import button.",
    "Whether Quizlet limits how many terms you can import or which study modes need a paid plan. We could not confirm current limits.",
  ],
  related: ["import-into-anki", "study-with-google-sheets"],
};
