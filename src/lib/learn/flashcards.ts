import type { LearnerEntry } from "../data/catalog-types";
import type { EntryProgress } from "../progress/store";
import type { CardDirection } from "../progress/prefs";
import { inRange, type RankRange } from "./filter";

export type DeckScope = "all" | "unfamiliar" | "practice";

export interface DeckOptions {
  range: Pick<RankRange, "min" | "max"> | null;
  scope: DeckScope;
  shuffle: boolean;
  seed: number;
}

export type EmptyReason = "no-words" | "all-learned" | "no-practice";

export interface Deck {
  ids: string[];
  empty: { reason: EmptyReason; message: string } | null;
}

const EMPTY_MESSAGES: Record<EmptyReason, string> = {
  "no-words": "There are no words in that range.",
  "all-learned": "You have marked every word in this range as learned. Pick another range, or choose all words to review.",
  "no-practice": "No words are marked as needing practice yet. Mark a few as you study, then come back here.",
};

/** Deterministic PRNG, so a seed always yields the same shuffle. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates on a copy. */
export function shuffleSeeded<T>(items: readonly T[], seed: number): T[] {
  const out = items.slice();
  const random = mulberry32(seed);
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A different seed for each reshuffle, derived so tests stay deterministic. */
export function nextSeed(seed: number): number {
  return (Math.imul(seed >>> 0, 1664525) + 1013904223) >>> 0;
}

export function buildDeck(
  entries: readonly LearnerEntry[],
  progress: Readonly<Record<string, EntryProgress>>,
  options: DeckOptions,
): Deck {
  const inScope = entries.filter((entry) => inRange(entry, options.range));
  const selected = inScope.filter((entry) => {
    const status = progress[entry.id]?.status;
    if (options.scope === "unfamiliar") return status !== "learned";
    if (options.scope === "practice") return status === "practice";
    return true;
  });
  const ordered = [...selected].sort((a, b) => a.rank - b.rank).map((entry) => entry.id);
  if (ordered.length === 0) {
    const reason: EmptyReason =
      inScope.length === 0 ? "no-words" : options.scope === "practice" ? "no-practice" : "all-learned";
    return { ids: [], empty: { reason, message: EMPTY_MESSAGES[reason] } };
  }
  return { ids: options.shuffle ? shuffleSeeded(ordered, options.seed) : ordered, empty: null };
}

export type CardResult = "known" | "practice";

export interface SessionState {
  deck: readonly string[];
  index: number;
  revealed: boolean;
  direction: CardDirection;
  results: Readonly<Record<string, CardResult>>;
  done: boolean;
}

export type SessionAction =
  | { type: "reveal" }
  | { type: "hide" }
  | { type: "toggle-reveal" }
  | { type: "flip-direction" }
  | { type: "mark"; result: CardResult }
  | { type: "next" }
  | { type: "prev" }
  | { type: "restart" }
  | { type: "load"; deck: readonly string[] };

export function createSession(deck: readonly string[], direction: CardDirection): SessionState {
  return { deck, index: 0, revealed: false, direction, results: {}, done: deck.length === 0 };
}

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  const last = state.deck.length - 1;
  switch (action.type) {
    case "reveal":
      return state.done || state.revealed ? state : { ...state, revealed: true };
    case "hide":
      return state.done || !state.revealed ? state : { ...state, revealed: false };
    case "toggle-reveal":
      return state.done ? state : { ...state, revealed: !state.revealed };
    case "flip-direction":
      return { ...state, direction: state.direction === "native-first" ? "english-first" : "native-first" };
    case "mark": {
      // Marking needs the answer to have been seen, which keeps the results honest.
      if (state.done || !state.revealed) return state;
      const id = state.deck[state.index];
      const results = { ...state.results, [id]: action.result };
      return state.index >= last
        ? { ...state, results, revealed: false, done: true }
        : { ...state, results, index: state.index + 1, revealed: false };
    }
    case "next":
      if (state.done) return state;
      return state.index >= last ? { ...state, revealed: false, done: true } : { ...state, index: state.index + 1, revealed: false };
    case "prev":
      if (state.done) return state.deck.length > 0 ? { ...state, done: false, index: last, revealed: false } : state;
      return state.index > 0 ? { ...state, index: state.index - 1, revealed: false } : state;
    case "restart":
      return { ...state, index: 0, revealed: false, results: {}, done: state.deck.length === 0 };
    case "load":
      return createSession(action.deck, state.direction);
  }
}

export interface SessionCounts {
  total: number;
  known: number;
  practice: number;
  unseen: number;
}

export function sessionCounts(state: SessionState): SessionCounts {
  let known = 0;
  let practice = 0;
  for (const id of state.deck) {
    const result = state.results[id];
    if (result === "known") known += 1;
    else if (result === "practice") practice += 1;
  }
  return { total: state.deck.length, known, practice, unseen: state.deck.length - known - practice };
}

/** Ids marked "needs practice" in this session, in deck order, for a follow-up round. */
export function practiceIds(state: SessionState): string[] {
  return state.deck.filter((id) => state.results[id] === "practice");
}

export function currentCardId(state: SessionState): string | null {
  return state.done ? null : (state.deck[state.index] ?? null);
}
