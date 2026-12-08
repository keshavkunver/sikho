import type { Guide } from "./types";

export const howToUseSikho: Guide = {
  slug: "how-to-use-sikho",
  title: "How to use Sikho",
  description: "A five minute tour: pick a language, learn online, download the list, and study the way you like.",
  intro: [
    "Sikho is a free library of the most frequently used words in a language. You do not need an account. You can learn right in your browser, or download the list and take it anywhere.",
  ],
  whatYouNeed: ["A web browser.", "Nothing else. No account, email address or payment."],
  steps: [
    { title: "Pick a language", body: ["Open the languages page and choose a language. Only collections that have passed our checks are listed as ready."] },
    { title: "Read the language page", body: ["Each language page shows how many words the collection has, its version, and its license. It also explains where the data came from."] },
    { title: "Learn in your browser", body: ["Use the flashcards on the language page to go through the words a few at a time. Your progress stays on your own device."], note: "Because there is no account, clearing your browser data can reset your progress." },
    { title: "Or download the list", body: ["Choose the format that suits you: a printable PDF, a spreadsheet, a CSV or TSV file for flashcard apps, or JSON for developers. The ZIP has everything."] },
    { title: "Check anything that looks wrong", body: ["If you spot a mistake in a translation or pronunciation, please tell us on the corrections page. Native speakers are especially welcome to help."] },
  ],
  troubleshooting: [
    { problem: "I cannot find the language I want.", fix: "Only languages that have passed our checks are listed as ready. The others are still being curated. Check the languages page again later." },
    { problem: "My progress disappeared.", fix: "Progress is saved in your browser only. Clearing site data, using a private window or switching devices starts you fresh. Download the list if you want a copy that is fully yours." },
    { problem: "A file will not open.", fix: "Try a different format. CSV and PDF open almost everywhere. If text looks garbled, make sure your app is reading the file as UTF-8." },
  ],
  downloadFormats: ["pdf", "csv", "zip"],
  related: ["learn-your-first-2000-words", "study-offline-with-pdfs"],
};
