import type { LearnerEntry } from "../data/catalog-types";
import type { EntryProgress } from "../progress/store";

export type StatusFilter = "all" | "learned" | "unlearned" | "practice";

export const STATUS_FILTER_LABELS: Record<StatusFilter, string> = {
  all: "All words",
  learned: "Learned",
  unlearned: "Not learned yet",
  practice: "Needs practice",
};

export function matchesStatus(entry: LearnerEntry, progress: Readonly<Record<string, EntryProgress>>, filter: StatusFilter): boolean {
  const status = progress[entry.id]?.status;
  switch (filter) {
    case "all":
      return true;
    case "learned":
      return status === "learned";
    case "unlearned":
      return status !== "learned";
    case "practice":
      return status === "practice";
  }
}

export interface RankRange {
  /** Stable id such as "1-100". */
  id: string;
  label: string;
  min: number;
  max: number;
}

const RANGE_BOUNDS: ReadonlyArray<readonly [number, number]> = [
  [1, 100],
  [101, 250],
  [251, 500],
  [501, 1000],
  [1001, 2000],
];

/**
 * Range options for a dataset of `total` entries. The last range is clipped to
 * the dataset size. When there would be only one range it equals "all", so
 * nothing is returned and the UI shows just "All ranks".
 */
export function frequencyRanges(total: number): RankRange[] {
  const ranges: RankRange[] = [];
  for (const [min, max] of RANGE_BOUNDS) {
    if (min > total) break;
    const clipped = Math.min(max, total);
    ranges.push({ id: `${min}-${clipped}`, label: `Words ${min} to ${clipped}`, min, max: clipped });
  }
  if (total > RANGE_BOUNDS[RANGE_BOUNDS.length - 1][1]) {
    const min = RANGE_BOUNDS[RANGE_BOUNDS.length - 1][1] + 1;
    ranges.push({ id: `${min}-${total}`, label: `Words ${min} to ${total}`, min, max: total });
  }
  return ranges.length <= 1 ? [] : ranges;
}

export function inRange(entry: LearnerEntry, range: Pick<RankRange, "min" | "max"> | null): boolean {
  return range === null || (entry.rank >= range.min && entry.rank <= range.max);
}

export function filterEntries(
  entries: readonly LearnerEntry[],
  progress: Readonly<Record<string, EntryProgress>>,
  status: StatusFilter,
  range: Pick<RankRange, "min" | "max"> | null,
): LearnerEntry[] {
  return entries.filter((entry) => inRange(entry, range) && matchesStatus(entry, progress, status));
}

export interface Page<T> {
  items: T[];
  shown: number;
  total: number;
  hasMore: boolean;
}

/** Incremental rendering: the first `count` items. */
export function paginate<T>(items: readonly T[], count: number): Page<T> {
  const shown = Math.max(0, Math.min(count, items.length));
  return { items: items.slice(0, shown), shown, total: items.length, hasMore: shown < items.length };
}

export function nextCount(current: number, step: number, total: number): number {
  return Math.min(current + Math.max(1, step), total);
}
