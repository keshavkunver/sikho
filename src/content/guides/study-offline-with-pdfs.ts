import type { Guide } from "./types";

export const studyOfflineWithPdfs: Guide = {
  slug: "study-offline-with-pdfs",
  title: "Study offline with printable PDFs",
  description: "Download the printable PDF word list and use it on paper or on a device with no internet.",
  intro: ["Paper and offline files need no app, no account and no signal. The printable PDF is a clean word list you can use anywhere."],
  whatYouNeed: ["A PDF viewer, which most computers and phones already have.", "Optional: a printer, a pen, and some index cards."],
  steps: [
    { title: "Download the PDF", body: ["On your language's page, choose \"Printable PDF\". Save it to your device."] },
    { title: "Decide how to use it", body: ["You can read it on screen offline, or print it. Printing a few pages at a time is easier than the whole list."] },
    { title: "Print a small section", body: ["In your PDF viewer, choose Print and set a page range, such as the first two pages. Double sided printing saves paper."] },
    { title: "Study with cover and recall", body: ["Cover the meaning with a card or your hand, say the word aloud, try to recall the meaning, then check."] },
    { title: "Mark your progress", body: ["Put a dot next to words you know and a line under words you want to see again. Return to the marked words the next day."] },
  ],
  troubleshooting: [
    { problem: "Native script characters do not print correctly.", fix: "Try printing from a different PDF viewer, or choose Print as image if your viewer offers it. Fonts are embedded in the PDF, so the file itself should be fine." },
    { problem: "The text is too small.", fix: "Zoom in on screen, or print at actual size rather than shrink to fit." },
    { problem: "I want to add my own notes.", fix: "Use the CSV or XLSX download in a spreadsheet instead, where you can type in extra columns." },
  ],
  downloadFormats: ["pdf"],
  related: ["learn-your-first-2000-words"],
};
