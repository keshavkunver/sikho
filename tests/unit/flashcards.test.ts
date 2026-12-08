import { describe, expect, it } from "vitest";
import {
  buildDeck,
  createSession,
  currentCardId,
  nextSeed,
  practiceIds,
  sessionCounts,
  sessionReducer,
  shuffleSeeded,
  type SessionAction,
  type SessionState,
} from "../../src/lib/learn/flashcards";
import type { EntryProgress } from "../../src/lib/progress/store";
import { entry } from "./learn-fixtures";

const entries = [5, 1, 3, 2, 4].map((r) => entry(r));
const at = "2026-01-01T00:00:00.000Z";
const progress: Record<string, EntryProgress> = {
  e1: { status: "learned", updatedAt: at },
  e2: { status: "practice", updatedAt: at },
};
const base = { range: null, scope: "all", shuffle: false, seed: 1 } as const;

describe("shuffle", () => {
  it("is deterministic and a permutation", () => {
    const a = shuffleSeeded([1, 2, 3, 4, 5, 6, 7, 8], 42);
    expect(shuffleSeeded([1, 2, 3, 4, 5, 6, 7, 8], 42)).toEqual(a);
    expect([...a].sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
  it("differs for another seed and does not mutate", () => {
    const input = Array.from({ length: 30 }, (_, i) => i);
    const frozen = Object.freeze([...input]);
    expect(shuffleSeeded(frozen, 1)).not.toEqual(shuffleSeeded(frozen, nextSeed(1)));
    expect(frozen).toEqual(input);
  });
});

describe("buildDeck", () => {
  it("orders by rank when not shuffled", () => {
    expect(buildDeck(entries, progress, base).ids).toEqual(["e1", "e2", "e3", "e4", "e5"]);
  });
  it("honours scope", () => {
    expect(buildDeck(entries, progress, { ...base, scope: "unfamiliar" }).ids).toEqual(["e2", "e3", "e4", "e5"]);
    expect(buildDeck(entries, progress, { ...base, scope: "practice" }).ids).toEqual(["e2"]);
  });
  it("honours range", () => {
    expect(buildDeck(entries, progress, { ...base, range: { min: 2, max: 3 } }).ids).toEqual(["e2", "e3"]);
  });
  it("shuffles reproducibly", () => {
    const a = buildDeck(entries, {}, { ...base, shuffle: true, seed: 7 });
    expect(buildDeck(entries, {}, { ...base, shuffle: true, seed: 7 }).ids).toEqual(a.ids);
    expect([...a.ids].sort()).toEqual(["e1", "e2", "e3", "e4", "e5"]);
  });
  it("explains empty decks", () => {
    const allLearned = Object.fromEntries(entries.map((e) => [e.id, { status: "learned", updatedAt: at } as EntryProgress]));
    expect(buildDeck(entries, allLearned, { ...base, scope: "unfamiliar" }).empty?.reason).toBe("all-learned");
    expect(buildDeck(entries, {}, { ...base, scope: "practice" }).empty?.reason).toBe("no-practice");
    expect(buildDeck(entries, {}, { ...base, range: { min: 90, max: 99 } }).empty?.reason).toBe("no-words");
    expect(buildDeck(entries, {}, base).empty).toBeNull();
  });
});

const run = (state: SessionState, ...actions: SessionAction[]) => actions.reduce(sessionReducer, state);

describe("session reducer", () => {
  const start = createSession(["a", "b", "c"], "native-first");

  it("starts unrevealed on the first card", () => {
    expect(start).toMatchObject({ index: 0, revealed: false, done: false });
    expect(currentCardId(start)).toBe("a");
  });
  it("reveals, hides, toggles", () => {
    expect(run(start, { type: "reveal" }).revealed).toBe(true);
    expect(run(start, { type: "reveal" }, { type: "hide" }).revealed).toBe(false);
    expect(run(start, { type: "toggle-reveal" }, { type: "toggle-reveal" }).revealed).toBe(false);
  });
  it("flips direction and keeps reveal state", () => {
    const s = run(start, { type: "reveal" }, { type: "flip-direction" });
    expect(s.direction).toBe("english-first");
    expect(s.revealed).toBe(true);
  });
  it("ignores marking before reveal", () => {
    expect(run(start, { type: "mark", result: "known" })).toBe(start);
  });
  it("marks, advances, and hides the answer", () => {
    const s = run(start, { type: "reveal" }, { type: "mark", result: "known" });
    expect(s).toMatchObject({ index: 1, revealed: false, results: { a: "known" } });
  });
  it("finishes after the last card and reports counts", () => {
    const s = run(
      start,
      { type: "reveal" }, { type: "mark", result: "known" },
      { type: "reveal" }, { type: "mark", result: "practice" },
      { type: "next" },
    );
    expect(s.done).toBe(true);
    expect(sessionCounts(s)).toEqual({ total: 3, known: 1, practice: 1, unseen: 1 });
    expect(practiceIds(s)).toEqual(["b"]);
    expect(currentCardId(s)).toBeNull();
  });
  it("marking the last card completes the session", () => {
    const s = run(createSession(["a"], "native-first"), { type: "reveal" }, { type: "mark", result: "practice" });
    expect(s.done).toBe(true);
  });
  it("goes back, including out of the done state", () => {
    expect(run(start, { type: "prev" })).toBe(start);
    expect(run(start, { type: "next" }, { type: "prev" }).index).toBe(0);
    const done = run(createSession(["a", "b"], "native-first"), { type: "next" }, { type: "next" });
    expect(done.done).toBe(true);
    expect(run(done, { type: "prev" })).toMatchObject({ done: false, index: 1 });
  });
  it("restarts with results cleared and loads a new deck", () => {
    const s = run(start, { type: "reveal" }, { type: "mark", result: "known" }, { type: "restart" });
    expect(s).toMatchObject({ index: 0, results: {}, done: false });
    const loaded = run(start, { type: "flip-direction" }, { type: "load", deck: ["x"] });
    expect(loaded.deck).toEqual(["x"]);
    expect(loaded.direction).toBe("english-first");
  });
  it("treats an empty deck as done and never mutates", () => {
    expect(createSession([], "native-first").done).toBe(true);
    const frozen = Object.freeze({ ...start, results: Object.freeze({}) });
    expect(() => sessionReducer(frozen, { type: "reveal" })).not.toThrow();
  });
});
