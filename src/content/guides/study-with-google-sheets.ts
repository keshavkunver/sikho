import { OFFICIAL_DOCS, WORKFLOWS_VERIFIED_ON } from "@/config/verified-workflows";
import { THIRD_PARTY_COMMON, type Guide } from "./types";

export const studyWithGoogleSheets: Guide = {
  slug: "study-with-google-sheets",
  title: "Study with Google Sheets",
  description: "Import a Sikho CSV into Google Sheets, freeze the header row, filter, and tick off words you know.",
  intro: [
    "A spreadsheet is a simple, flexible way to study. You can sort the words, hide the ones you know, and add your own notes.",
  ],
  whatYouNeed: ["A Google account.", "The CSV (or TSV) download for your language."],
  steps: [
    { title: "Open Google Sheets and start the import", body: ["Open a spreadsheet in Google Sheets. Click File, then Import, and choose Upload to pick the file you downloaded."] },
    { title: "Choose how to import", body: ["Pick an import location, such as creating a new spreadsheet. For the separator, choose Detect automatically, or choose Comma for CSV and Tab for TSV. Then click Import data."] },
    { title: "Freeze the header row", body: ["Select the first row. Click View, then Freeze, and choose 1 row. The column names now stay visible as you scroll."] },
    { title: "Add a checkbox column", body: ["Add a new empty column. Select the cells in it, click Insert, then Checkbox. Tick a box when you know the word."] },
    { title: "Filter to what you still need", body: ["Select your data, click Data, then Create a filter. Use the filter arrow on your checkbox column to show only unticked words."], note: "A filter view (Data, then Create filter view) keeps your filter for you without changing what other people see, which helps if you share the sheet." },
  ],
  troubleshooting: [
    { problem: "Everything is squashed into one column.", fix: "Re-import and set the separator to Comma for CSV or Tab for TSV instead of automatic detection." },
    { problem: "Native script text looks broken.", fix: "Download the file again from Sikho and upload it without opening and saving it in another program first." },
    { problem: "My filter hides rows I want.", fix: "Open the filter arrow on the column and clear the filter, or turn the filter off from the Data menu." },
  ],
  downloadFormats: ["csv", "tsv", "xlsx"],
  thirdParty: { name: "Google Sheets", disclosure: THIRD_PARTY_COMMON },
  verifiedAgainst: [
    { ...OFFICIAL_DOCS.sheetsImport, checked: WORKFLOWS_VERIFIED_ON },
    { ...OFFICIAL_DOCS.sheetsFreeze, checked: WORKFLOWS_VERIFIED_ON, note: "Confirmed through search results summarizing this page." },
    { ...OFFICIAL_DOCS.sheetsFilter, checked: WORKFLOWS_VERIFIED_ON },
    { ...OFFICIAL_DOCS.sheetsCheckbox, checked: WORKFLOWS_VERIFIED_ON },
  ],
  unverified: [
    "How Google Sheets handles text encoding on import. The official page we read does not describe encoding options, so we cannot say what to do if a file is read incorrectly beyond re-downloading it.",
    "Conditional formatting steps. We did not check them, so this guide does not include them.",
  ],
  related: ["import-into-notion", "import-into-quizlet"],
};
