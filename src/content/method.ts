/** The six limitations the method page must always show. */
export const methodLimitations: Array<{ id: string; title: string; body: string }> = [
  {
    id: "coverage-not-comprehension",
    title: "Coverage is not comprehension",
    body: "Recognizing most of the words in a sentence is not the same as understanding it. Idioms, tone, grammar and context can change the meaning of words you know individually.",
  },
  {
    id: "languages-differ",
    title: "Frequency distributions differ between languages",
    body: "Some languages pack a lot of meaning into a small set of very common words. Others spread it across many word forms. A number that works as a rough guide in one language can mean something quite different in another.",
  },
  {
    id: "spoken-vs-written",
    title: "Spoken and written language differ",
    body: "The words people use in conversation are not the same as the words in books, news and websites. A list built from written text may miss everyday spoken words, and the reverse is also true.",
  },
  {
    id: "counting-units",
    title: "Words, lemmas and word families give different totals",
    body: "Is \"walk\", \"walks\" and \"walked\" one word or three? Counting forms, dictionary headwords (lemmas) or whole word families gives different totals, so 2,000 in one list is not always the same amount of language as 2,000 in another.",
  },
  {
    id: "more-than-words",
    title: "Grammar, pronunciation and cultural context matter",
    body: "Words alone do not make a conversation. Knowing how to put them together, say them so people understand you, and use them politely in context is just as important.",
  },
  {
    id: "no-guarantee",
    title: "There is no universal guarantee",
    body: "You may have seen claims that 2,000 words give you 90 percent comprehension. No such number holds for every language, every kind of text, or every learner, and we do not promise it.",
  },
];

export const methodBuildSteps: Array<{ title: string; body: string }> = [
  {
    title: "Choose a frequency corpus",
    body: "We start from a large collection of real text or speech in the language, and we record which one we used.",
  },
  {
    title: "Tokenize",
    body: "The text is split into individual words. Each language needs its own approach, because not every writing system puts spaces between words.",
  },
  {
    title: "Lemmatize",
    body: "Different forms of a word are grouped under one dictionary form, so the list is not full of near duplicates.",
  },
  {
    title: "Rank",
    body: "Words are ordered by how often they occur, with the ranking rules written down.",
  },
  {
    title: "Add translations and romanization",
    body: "Each word gets an English meaning and, where the script needs it, a romanization and pronunciation guide. We record where these came from.",
  },
  {
    title: "Review and check",
    body: "The list goes through automated checks and human review before it is published. Anything that fails stays off the site.",
  },
];
