import { OFFICIAL_DOCS, WORKFLOWS_VERIFIED_ON } from "@/config/verified-workflows";
import { THIRD_PARTY_COMMON, type Guide } from "./types";

export const importIntoNotion: Guide = {
  slug: "import-into-notion",
  title: "Import a Sikho list into Notion",
  description: "Turn a Sikho CSV into a Notion database you can sort, filter and add your own notes to.",
  intro: ["Notion can turn a CSV file into a database, with one row per word. That makes it easy to add your own columns, such as a status or example sentence."],
  whatYouNeed: ["A Notion account.", "The CSV download for your language."],
  steps: [
    { title: "Start the import", body: ["In Notion, open Settings, then Import, then CSV. You can also type /csv on any page."] },
    { title: "Upload the file", body: ["Upload the CSV file you downloaded."] },
    { title: "Choose where it goes", body: ["Choose to create a new database, or import into an existing one. Then select the location."] },
    { title: "Match columns to properties", body: ["Notion asks you to map each CSV column to a Notion property. Keep the word and meaning columns as text. Rank can stay as text if a number does not import cleanly."] },
    { title: "Add your own study column", body: ["After the import, add a property of your own, such as a checkbox or a select list, to track which words you know."], note: "To add more data to an existing database later, open the database page and use Merge with CSV from the options at the top." },
  ],
  troubleshooting: [
    { problem: "Notion says the file is too large.", fix: "Notion limits file size per upload, and the limit depends on your plan. Import a smaller batch of rows, or download a smaller file." },
    { problem: "A column imported as the wrong type.", fix: "Mixed data usually imports as text. You can change a property's type afterwards, or map the column to a Text property during import." },
    { problem: "I cannot find Import in Settings.", fix: "Try typing /csv on a page instead, or search Notion's help center for the current import steps." },
  ],
  downloadFormats: ["csv"],
  thirdParty: { name: "Notion", disclosure: THIRD_PARTY_COMMON },
  verifiedAgainst: [{ ...OFFICIAL_DOCS.notionImport, checked: WORKFLOWS_VERIFIED_ON }],
  unverified: [
    "Which Sikho columns will import as which Notion property types. This depends on Notion's detection of your file, so check each mapping on screen.",
  ],
  related: ["study-with-google-sheets"],
};
