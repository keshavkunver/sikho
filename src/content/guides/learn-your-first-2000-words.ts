import type { Guide } from "./types";

export const learnYourFirst2000Words: Guide = {
  slug: "learn-your-first-2000-words",
  title: "Learn your first 2,000 words",
  description: "A practical, unhyped study plan for working through a frequency list in small daily batches.",
  intro: [
    "A frequency list puts the most common words first, so the early words pay off quickly. This guide is a simple way to work through them. Results vary from person to person, and words are only one part of learning a language.",
  ],
  whatYouNeed: ["Your language's Sikho list, in whichever format you prefer.", "Ten to twenty minutes a day.", "Somewhere to say words aloud, even quietly."],
  steps: [
    { title: "Start in rank order", body: ["Begin at word 1 and work forward. The most common words appear everywhere, so you will meet them again soon."] },
    { title: "Learn in small daily batches", body: ["Take 10 new words a day, or fewer if that feels like too much. Small steady batches usually beat long, rare sessions."] },
    { title: "Say each word aloud", body: ["Read the word, say it out loud, and say the meaning. Hearing and speaking helps more than silent reading."] },
    { title: "Review on a schedule", body: ["Come back to older words after a day, a few days, then a week. Spaced review is built into flashcard apps, and you can do it by hand with a notebook."] },
    { title: "Use the Sikho flashcards", body: ["The flashcards on each language page take you through words a few at a time and remember your progress on your device."] },
    { title: "Pair words with listening and speaking", body: ["Find audio, videos or people in the language. Notice the words you have learned. Try one real sentence a day, even a simple one."] },
    { title: "Be patient with yourself", body: ["Some days you will forget things. That is normal. Read about what a word list can and cannot do on the method page."] },
  ],
  troubleshooting: [
    { problem: "I keep forgetting words.", fix: "Slow down the new words, and spend more of your time reviewing. Saying words in a short sentence can help them stick." },
    { problem: "I am bored.", fix: "Mix the order a little, change the format, or practice with a friend. Connecting with a person is the reason you started." },
    { problem: "I learned 2,000 words and still cannot follow conversations.", fix: "That is common. Grammar, listening and speaking practice matter as much as vocabulary. See the method page for the limits of a word count." },
  ],
  downloadFormats: ["pdf", "tsv", "csv"],
  related: ["import-into-anki", "study-offline-with-pdfs", "practice-with-ai"],
};
