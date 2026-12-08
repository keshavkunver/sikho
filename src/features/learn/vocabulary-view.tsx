"use client";

import { useDeferredValue, useId, useMemo, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import clsx from "clsx";
import type { LearnerEntry } from "@/lib/data/catalog-types";
import { filterEntries, frequencyRanges, nextCount, paginate, STATUS_FILTER_LABELS, type StatusFilter } from "@/lib/learn/filter";
import { buildSearchIndex, searchEntries } from "@/lib/learn/search";
import type { ProgressState } from "@/lib/progress/store";
import { NativeText } from "./native-text";

interface Props {
  entries: LearnerEntry[];
  bcp47: string;
  rtl: boolean;
  progress: ProgressState;
  showNative: boolean;
  pageSize: number;
  onShowNative: (value: boolean) => void;
  onToggleLearned: (entryId: string) => void;
}

const FIELD = "min-h-11 rounded-md border border-sand bg-white px-3 text-base text-ink";

export function VocabularyView({ entries, bcp47, rtl, progress, showNative, pageSize, onShowNative, onToggleLearned }: Props) {
  const uid = useId();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [rangeId, setRangeId] = useState("all");
  const [count, setCount] = useState(pageSize);
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const deferredQuery = useDeferredValue(query);

  const ranges = useMemo(() => frequencyRanges(entries.length), [entries.length]);
  const index = useMemo(() => buildSearchIndex(entries), [entries]);
  const range = ranges.find((r) => r.id === rangeId) ?? null;

  const results = useMemo(() => {
    const filtered = filterEntries(entries, progress.entries, status, range);
    if (!deferredQuery.trim()) return filtered;
    const allowed = new Set(filtered.map((e) => e.id));
    return searchEntries(index, deferredQuery).filter((e) => allowed.has(e.id));
  }, [entries, progress.entries, status, range, deferredQuery, index]);

  const page = paginate(results, count);
  const reset = () => setCount(pageSize);

  function toggleOpen(id: string) {
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  return (
    <div className="space-y-4">
      <div className="surface grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
        <div className="sm:col-span-2 lg:col-span-1">
          <label htmlFor={`${uid}-search`} className="text-sm font-semibold">Search words</label>
          <div className="relative mt-1">
            <Search aria-hidden="true" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-taupe" />
            <input
              id={`${uid}-search`}
              type="search"
              data-testid="search-input"
              value={query}
              onChange={(e) => { setQuery(e.target.value); reset(); }}
              placeholder="Word, meaning, or rank"
              autoComplete="off"
              className={clsx(FIELD, "w-full pl-10 pr-11")}
            />
            {query ? (
              <button
                type="button"
                onClick={() => { setQuery(""); reset(); }}
                aria-label="Clear search"
                className="absolute right-0 top-0 inline-flex h-11 w-11 items-center justify-center text-taupe-strong hover:text-ink"
              >
                <X aria-hidden="true" size={18} />
              </button>
            ) : null}
          </div>
        </div>
        <div>
          <label htmlFor={`${uid}-status`} className="text-sm font-semibold">Show</label>
          <select id={`${uid}-status`} value={status} onChange={(e) => { setStatus(e.target.value as StatusFilter); reset(); }} className={clsx(FIELD, "mt-1 w-full")}>
            {(Object.keys(STATUS_FILTER_LABELS) as StatusFilter[]).map((key) => (
              <option key={key} value={key}>{STATUS_FILTER_LABELS[key]}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${uid}-range`} className="text-sm font-semibold">Frequency range</label>
          <select id={`${uid}-range`} value={rangeId} onChange={(e) => { setRangeId(e.target.value); reset(); }} className={clsx(FIELD, "mt-1 w-full")}>
            <option value="all">All ranks</option>
            {ranges.map((r) => (
              <option key={r.id} value={r.id}>{r.label}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center sm:col-span-2 lg:col-span-3">
          <button
            type="button"
            role="switch"
            aria-checked={showNative}
            data-testid="native-toggle"
            onClick={() => onShowNative(!showNative)}
            className="flex min-h-11 items-center gap-3 text-left"
          >
            <span aria-hidden="true" className={clsx("relative inline-block h-6 w-11 shrink-0 rounded-full border transition-colors", showNative ? "border-terracotta-strong bg-terracotta-strong" : "border-taupe bg-sand")}>
              <span className={clsx("absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all", showNative ? "left-6" : "left-1")} />
            </span>
            <span className="text-sm font-semibold">Show native script</span>
          </button>
        </div>
      </div>

      <p className="sr-only" aria-live="polite" role="status">
        {results.length} {results.length === 1 ? "word matches" : "words match"}
      </p>
      <p className="text-sm text-taupe-strong">
        Showing {page.shown} of {page.total} {page.total === 1 ? "word" : "words"}
      </p>

      {page.total === 0 ? (
        <div className="surface p-6 text-center">
          <p className="font-semibold">No words match.</p>
          <p className="mt-1 text-sm text-taupe-strong">Try a shorter search, or change the filters.</p>
        </div>
      ) : (
        <table role="table" className="block w-full text-left md:table">
          <caption className="sr-only">Words in order of how often they are used</caption>
          <thead role="rowgroup" className="sr-only md:not-sr-only md:table-header-group">
            <tr role="row" className="md:table-row">
              <th role="columnheader" scope="col" className="w-16 border-b border-sand px-3 py-2 text-sm font-semibold text-taupe-strong">Rank</th>
              <th role="columnheader" scope="col" className="border-b border-sand px-3 py-2 text-sm font-semibold text-taupe-strong">Romanized word</th>
              {showNative ? <th role="columnheader" scope="col" className="border-b border-sand px-3 py-2 text-sm font-semibold text-taupe-strong">Native script</th> : null}
              <th role="columnheader" scope="col" className="border-b border-sand px-3 py-2 text-sm font-semibold text-taupe-strong">English meaning</th>
              <th role="columnheader" scope="col" className="w-44 border-b border-sand px-3 py-2 text-sm font-semibold text-taupe-strong">Learned</th>
            </tr>
          </thead>
          {page.items.map((entry) => (
            <VocabRow
              key={entry.id}
              entry={entry}
              status={progress.entries[entry.id]?.status ?? null}
              expanded={open.has(entry.id)}
              showNative={showNative}
              bcp47={bcp47}
              rtl={rtl}
              onToggleOpen={toggleOpen}
              onToggleLearned={onToggleLearned}
            />
          ))}
        </table>
      )}

      {page.hasMore ? (
        <div className="flex justify-center">
          <button type="button" className="btn btn-primary" data-testid="load-more" onClick={() => setCount(nextCount(count, pageSize, results.length))}>
            Show {Math.min(pageSize, page.total - page.shown)} more
          </button>
        </div>
      ) : null}
    </div>
  );
}

const CELL = "block px-4 py-1 md:table-cell md:border-b md:border-sand md:px-3 md:py-3 md:align-top";

function VocabRow({
  entry, status, expanded, showNative, bcp47, rtl, onToggleOpen, onToggleLearned,
}: {
  entry: LearnerEntry;
  status: "learned" | "practice" | null;
  expanded: boolean;
  showNative: boolean;
  bcp47: string;
  rtl: boolean;
  onToggleOpen: (id: string) => void;
  onToggleLearned: (id: string) => void;
}) {
  const detailId = `detail-${entry.id}`;
  const learned = status === "learned";
  const details = detailItems(entry);
  return (
    <tbody role="rowgroup" className="mb-3 block rounded-lg border border-sand bg-white py-3 md:mb-0 md:table-row-group md:rounded-none md:border-0 md:bg-transparent md:py-0">
      <tr role="row" data-testid="vocab-row" data-rank={entry.rank} className="block md:table-row">
        <td role="cell" className={clsx(CELL, "text-sm text-taupe-strong md:w-16")}>
          <span className="md:sr-only">Rank </span>{entry.rank}
        </td>
        <td role="cell" className={CELL}>
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={expanded ? detailId : undefined}
            onClick={() => onToggleOpen(entry.id)}
            className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-left text-lg font-semibold hover:bg-clay"
          >
            {entry.romanization}
            <ChevronDown aria-hidden="true" size={16} className={clsx("shrink-0 transition-transform", expanded && "rotate-180")} />
            <span className="sr-only">{expanded ? "Hide details" : "Show details"}</span>
          </button>
          {status === "practice" ? <span className="ml-2 rounded bg-clay px-2 py-0.5 text-xs font-semibold text-taupe-strong">Needs practice</span> : null}
        </td>
        {showNative ? (
          <td role="cell" className={CELL}>
            <NativeText text={entry.native} bcp47={bcp47} rtl={rtl} className="text-2xl" />
          </td>
        ) : null}
        <td role="cell" className={CELL}>{entry.translation}</td>
        <td role="cell" className={clsx(CELL, "md:w-44")}>
          <button
            type="button"
            aria-pressed={learned}
            aria-label={`Mark ${entry.romanization} as learned`}
            data-testid="learned-toggle"
            onClick={() => onToggleLearned(entry.id)}
            className={clsx("btn w-full md:w-auto", learned && "btn-primary")}
          >
            <Check aria-hidden="true" size={18} className={learned ? "" : "opacity-40"} />
            Learned
          </button>
        </td>
      </tr>
      {expanded ? (
        <tr role="row" id={detailId} className="block md:table-row">
          <td role="cell" colSpan={showNative ? 5 : 4} className="block px-4 pb-1 md:table-cell md:border-b md:border-sand md:bg-ivory md:px-6 md:pb-4">
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
              <dt className="font-semibold text-taupe-strong">Native spelling</dt>
              <dd><NativeText text={entry.native} bcp47={bcp47} rtl={rtl} className="text-xl" /></dd>
              <dt className="font-semibold text-taupe-strong">Pronounced</dt>
              <dd>{entry.pronunciation}</dd>
              {details.map(([label, value]) => (
                <DetailItem key={label} label={label} value={value} />
              ))}
              {entry.example ? (
                <>
                  <dt className="font-semibold text-taupe-strong">Example</dt>
                  <dd>
                    <NativeText text={entry.example.native} bcp47={bcp47} rtl={rtl} className="block text-lg" />
                    {entry.example.romanization ? <span className="block">{entry.example.romanization}</span> : null}
                    <span className="block text-taupe-strong">{entry.example.translation}</span>
                  </dd>
                </>
              ) : null}
            </dl>
          </td>
        </tr>
      ) : null}
    </tbody>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="font-semibold text-taupe-strong">{label}</dt>
      <dd>{value}</dd>
    </>
  );
}

/** Only fields that have a value, so empty ones never render a label. */
function detailItems(entry: LearnerEntry): Array<[string, string]> {
  const items: Array<[string, string | null]> = [
    ["Other meanings", entry.alternativeTranslations.length > 0 ? entry.alternativeTranslations.join(", ") : null],
    ["Part of speech", entry.partOfSpeech],
    ["Base form", entry.lemma],
    ["Usage notes", entry.usageNotes],
    ["Formality", entry.register],
    ["Dialect", entry.dialect],
  ];
  return items.filter((item): item is [string, string] => item[1] !== null && item[1].trim() !== "");
}
