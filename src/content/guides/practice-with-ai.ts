import type { Guide } from "./types";

export const practiceWithAi: Guide = {
  slug: "practice-with-ai",
  title: "Practice with an AI assistant",
  description: "How to use a general AI chat assistant to quiz yourself on Sikho words, safely and with the right expectations.",
  intro: [
    "You can paste a small chunk of a Sikho list into a general purpose AI chat assistant and ask it to quiz you. Sikho does not have an AI feature, and nothing here depends on a particular product.",
    "AI assistants can make mistakes, especially with translations and pronunciation in less common languages. Treat the Sikho list as your reference.",
  ],
  whatYouNeed: ["An AI chat assistant of your choice.", "A small piece of your Sikho list to copy, such as 20 to 30 words."],
  steps: [
    { title: "Copy a small chunk", body: ["Open your CSV or the language page and copy 20 to 30 words with their meanings. Smaller chunks are easier to check."] },
    { title: "Check what you are pasting", body: ["Only paste the word list. Do not paste personal information, such as your name, contact details or private messages."] },
    { title: "Ask for a quiz", body: ["For example: \"Here is a list of words with meanings. Quiz me one at a time. Show the native word and ask me for the English meaning. Tell me if I am right, then move on.\""] },
    { title: "Try different practice styles", body: ["Ask for a multiple choice quiz, a matching game, or short sentences that use words from the list. Say that it should only use the words you pasted."] },
    { title: "Check against Sikho", body: ["If the assistant says something that disagrees with your Sikho list, trust the list and check it. If you think the list is wrong, report it on the corrections page."] },
  ],
  troubleshooting: [
    { problem: "The assistant adds words I did not give it.", fix: "Tell it to use only the words you pasted, and to say so if it needs something else." },
    { problem: "The pronunciation or translation looks suspicious.", fix: "Compare with the Sikho list. For pronunciation, listen to a native speaker or a trusted audio dictionary." },
    { problem: "The quiz loses track of the list.", fix: "Paste the list again at the start of a new conversation, with fewer words." },
  ],
  downloadFormats: ["csv"],
  thirdParty: {
    name: "AI chat assistants",
    disclosure:
      "AI services are run by other companies, have their own fees, limits and privacy policies, and may use what you type in ways you should check. Sikho does not endorse a product.",
  },
  related: ["learn-your-first-2000-words"],
};
