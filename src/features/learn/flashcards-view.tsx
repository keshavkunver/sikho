"use client";

import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Eye, RefreshCw, Repeat, ChevronLeft, ChevronRight, Shuffle, Check, RotateCcw } from "lucide-react";
import clsx from "clsx";
import type { LearnerEntry } from "@/lib/data/catalog-types";
import { frequencyRanges } from "@/lib/learn/filter";
import {
  buildDeck, createSession, currentCardId, practiceIds, sessionCounts, sessionReducer, type CardResult, type DeckScope,
} from "@/lib/learn/flashcards";
import type { CardDirection } from "@/lib/progress/prefs";
import type { ProgressState } from "@/lib/progress/store";
import { NativeText } from "./native-text";

interface Props {
  entries: LearnerEntry[];
  bcp47: string;
  rtl: boolean;
  active: boolean;
  progress: ProgressState;
  direction: CardDirection;
  onDirection: (direction: CardDirection) => void;
  onResult: (entryId: string, result: CardResult) => void;
}

const FIELD = "min-h-11 w-full rounded-md border border-sand bg-white px-3 text-base text-ink";
const SCOPE_LABELS: Record<DeckScope, string> = {
  all: "All words",
  unfamiliar: "Words I have not learned",
  practice: "Words that need practice",
};

/** True when the key press belongs to typing or to a control that handles it itself. */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName);
}

export function FlashcardsView({ entries, bcp47, rtl, active, progress, direction, onDirection, onResult }: Props) {
  const ranges = useMemo(() => frequencyRanges(entries.length), [entries.length]);
  const byId = useMemo(() => new Map(entries.map((e) => [e.id, e])), [entries]);
  const [rangeId, setRangeId] = useState("all");
  const [scope, setScope] = useState<DeckScope>("all");
  const [shuffle, setShuffle] = useState(true);
  const [seed, setSeed] = useState(1);
  const [started, setStarted] = useState(false);
  const [emptyMessage, setEmptyMessage] = useState<string | null>(null);
  const [session, dispatch] = useReducer(sessionReducer, undefined, () => createSession([], "native-first"));
  const cardRef = useRef<HTMLDivElement>(null);

  function start(nextSeed: number) {
    const range = ranges.find((r) => r.id === rangeId) ?? null;
    const deck = buildDeck(entries, progress.entries, { range, scope, shuffle, seed: nextSeed });
    setEmptyMessage(deck.empty?.message ?? null);
    if (deck.empty) {
      setStarted(false);
      return;
    }
    dispatch({ type: "load", deck: deck.ids });
    setStarted(true);
  }

  function begin() {
    const nextSeed = Math.floor(Math.random() * 2 ** 31) + 1;
    setSeed(nextSeed);
    start(nextSeed);
  }

  // After a deck starts, move focus onto the card. Otherwise it stays on the
  // Start button, where Space would restart the deck instead of revealing.
  useEffect(() => {
    if (started) cardRef.current?.focus();
  }, [started, seed]);

  function mark(result: CardResult) {
    const id = currentCardId(session);
    if (!id || !session.revealed) return;
    onResult(id, result);
    dispatch({ type: "mark", result });
  }

  useEffect(() => {
    if (!active || !started) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTypingTarget(event.target) || document.querySelector("dialog[open]")) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target?.closest('[role="tab"]')) return;
      const onButton = target?.closest("button, a") !== null && target !== null;
      if (event.key === " ") {
        if (onButton) return; // the button's own click handles it
        event.preventDefault();
        dispatch({ type: "toggle-reveal" });
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        dispatch({ type: "next" });
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        dispatch({ type: "prev" });
      } else if (event.key === "1") {
        mark("practice");
      } else if (event.key === "2") {
        mark("known");
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  });

  const counts = sessionCounts(session);
  const cardId = currentCardId(session);
  const entry = cardId ? byId.get(cardId) : undefined;
  const nativeFirst = direction === "native-first";

  const announce = session.done
    ? `Deck finished. ${counts.known} known, ${counts.practice} need practice.`
    : entry
      ? `Card ${session.index + 1} of ${counts.total}. ${session.revealed ? `${entry.romanization}, ${entry.translation}` : ""}`
      : "";

  const front = entry && (nativeFirst ? <CardNative entry={entry} bcp47={bcp47} rtl={rtl} /> : <CardEnglish entry={entry} />);
  const back = entry && (nativeFirst ? <CardEnglish entry={entry} /> : <CardNative entry={entry} bcp47={bcp47} rtl={rtl} />);

  return (
    <div className="space-y-5">
      <fieldset className="surface p-4">
        <legend className="px-1 text-base font-semibold">Set up your cards</legend>
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="fc-range" className="text-sm font-semibold">Frequency range</label>
            <select id="fc-range" value={rangeId} onChange={(e) => setRangeId(e.target.value)} className={clsx(FIELD, "mt-1")}>
              <option value="all">All ranks</option>
              {ranges.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="fc-scope" className="text-sm font-semibold">Which words</label>
            <select id="fc-scope" value={scope} onChange={(e) => setScope(e.target.value as DeckScope)} className={clsx(FIELD, "mt-1")}>
              {(Object.keys(SCOPE_LABELS) as DeckScope[]).map((k) => <option key={k} value={k}>{SCOPE_LABELS[k]}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="fc-direction" className="text-sm font-semibold">Show first</label>
            <select
              id="fc-direction"
              value={direction}
              onChange={(e) => onDirection(e.target.value as CardDirection)}
              className={clsx(FIELD, "mt-1")}
            >
              <option value="native-first">Native script and romanization</option>
              <option value="english-first">English meaning</option>
            </select>
          </div>
          <label className="flex min-h-11 items-center gap-3 self-end text-sm font-semibold">
            <input type="checkbox" checked={shuffle} onChange={(e) => setShuffle(e.target.checked)} className="h-5 w-5 accent-terracotta-strong" />
            Shuffle the cards
          </label>
        </div>
        <div className="mt-4">
          <button type="button" className="btn btn-primary" onClick={begin} data-testid="start-flashcards">
            {started ? "Start a new deck" : "Start studying"}
          </button>
        </div>
        {emptyMessage ? <p role="status" className="mt-3 rounded-md border border-terracotta bg-clay p-3 text-sm">{emptyMessage}</p> : null}
      </fieldset>

      {started ? (
        <section aria-label="Flashcards" className="space-y-4">
          <p className="sr-only" aria-live="polite" role="status">{announce}</p>
          {session.done ? (
            <div className="surface p-6 text-center" data-testid="flashcard-summary">
              <h3 className="text-2xl">Deck finished</h3>
              <p className="mt-2">
                You knew {counts.known} of {counts.total}.
                {counts.practice > 0 ? ` ${counts.practice} need${counts.practice === 1 ? "s" : ""} more practice.` : " Nothing is waiting for practice."}
                {counts.unseen > 0 ? ` ${counts.unseen} were skipped.` : ""}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                {counts.practice > 0 ? (
                  <button type="button" className="btn btn-primary" onClick={() => dispatch({ type: "load", deck: practiceIds(session) })}>
                    <RefreshCw aria-hidden="true" size={18} /> Study the ones that need practice again
                  </button>
                ) : null}
                <button type="button" className="btn" onClick={() => dispatch({ type: "restart" })}>
                  <RotateCcw aria-hidden="true" size={18} /> Start over
                </button>
              </div>
            </div>
          ) : entry ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">Card {session.index + 1} of {counts.total}</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn" data-testid="flip-direction" onClick={() => onDirection(nativeFirst ? "english-first" : "native-first")}>
                    <Repeat aria-hidden="true" size={18} /> Flip direction
                  </button>
                  <button
                    type="button"
                    className="btn"
                    data-testid="shuffle"
                    onClick={() => {
                      const next = Math.floor(Math.random() * 2 ** 31) + 1;
                      setSeed(next);
                      setShuffle(true);
                      start(next);
                    }}
                  >
                    <Shuffle aria-hidden="true" size={18} /> Reshuffle
                  </button>
                </div>
              </div>
              <div
                ref={cardRef}
                tabIndex={-1}
                aria-label="Flashcard"
                role="group"
                data-testid="flashcard"
                data-seed={seed}
                className="surface flex min-h-72 flex-col items-center justify-center gap-4 p-6 text-center sm:min-h-80"
              >
                <div>{front}</div>
                {session.revealed ? (
                  <div className="border-t border-sand pt-4">{back}</div>
                ) : null}
              </div>
              {session.revealed ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <button type="button" className="btn" data-testid="mark-practice" onClick={() => mark("practice")}>
                    <RefreshCw aria-hidden="true" size={18} /> Needs practice
                  </button>
                  <button type="button" className="btn btn-primary" data-testid="mark-known" onClick={() => mark("known")}>
                    <Check aria-hidden="true" size={18} /> I know this
                  </button>
                </div>
              ) : (
                <button type="button" className="btn btn-primary w-full" data-testid="reveal" onClick={() => dispatch({ type: "reveal" })}>
                  <Eye aria-hidden="true" size={18} /> Show answer
                </button>
              )}
              <div className="flex justify-between gap-3">
                <button type="button" className="btn" disabled={session.index === 0} onClick={() => dispatch({ type: "prev" })}>
                  <ChevronLeft aria-hidden="true" size={18} /> Previous
                </button>
                <button type="button" className="btn" onClick={() => dispatch({ type: "next" })}>
                  Next <ChevronRight aria-hidden="true" size={18} />
                </button>
              </div>
              <p className="text-sm text-taupe-strong">
                Keyboard shortcuts when you are not typing: Space shows or hides the answer, Right arrow goes to the next card,
                Left arrow goes back, 1 means needs practice, 2 means I know this.
              </p>
            </>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

function CardNative({ entry, bcp47, rtl }: { entry: LearnerEntry; bcp47: string; rtl: boolean }) {
  return (
    <>
      <NativeText text={entry.native} bcp47={bcp47} rtl={rtl} className="block text-5xl sm:text-6xl" />
      <span className="mt-2 block text-xl text-taupe-strong">{entry.romanization}</span>
    </>
  );
}

function CardEnglish({ entry }: { entry: LearnerEntry }) {
  return (
    <>
      <span className="block text-3xl font-semibold sm:text-4xl">{entry.translation}</span>
      {entry.alternativeTranslations.length > 0 ? (
        <span className="mt-2 block text-base text-taupe-strong">Also: {entry.alternativeTranslations.join(", ")}</span>
      ) : null}
    </>
  );
}
