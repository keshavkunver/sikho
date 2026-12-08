/**
 * Progress model and persistence. Pure: nothing here touches `window`.
 *
 * Design decision: every entry has at most one status, either "learned" or
 * "practice", and no record at all means "not started". Marking a word as
 * learned in the vocabulary table and answering "I know this" on a flashcard
 * are the same fact, so they write the same status. "Needs practice" from a
 * flashcard writes "practice". Un-marking a word removes its record.
 */

export type EntryStatus = "learned" | "practice";

export interface EntryProgress {
  status: EntryStatus;
  /** ISO 8601 timestamp, used to pick the newer side when merging imports. */
  updatedAt: string;
}

export interface ProgressState {
  version: 1;
  languageId: string;
  /** Major version of the dataset the ids came from. Ids may change across majors. */
  datasetMajor: number;
  entries: Record<string, EntryProgress>;
}

/** Subset of the DOM Storage interface, so tests can pass an in-memory fake. */
export interface StorageLike {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const PROGRESS_KEY_PREFIX = "sikho:v1:progress:";
export const progressKey = (languageId: string) => `${PROGRESS_KEY_PREFIX}${languageId}`;

const LANGUAGE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const isValidLanguageId = (value: string) => value.length <= 64 && LANGUAGE_ID.test(value);

const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);
export const isSafeEntryId = (id: string) => id.length > 0 && id.length <= 200 && !UNSAFE_KEYS.has(id);

export function emptyProgress(languageId: string, datasetMajor: number): ProgressState {
  return { version: 1, languageId, datasetMajor, entries: {} };
}

/** Major component of a semver-like string such as "1.0.0". Falls back to 1. */
export function parseMajor(version: string): number {
  const major = Number.parseInt(version.split(".")[0] ?? "", 10);
  return Number.isFinite(major) && major >= 0 ? major : 1;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Validates one entry record. Returns null when the shape is wrong. */
export function parseEntryProgress(value: unknown): EntryProgress | null {
  if (!isRecord(value)) return null;
  const { status, updatedAt } = value;
  if (status !== "learned" && status !== "practice") return null;
  if (typeof updatedAt !== "string" || Number.isNaN(Date.parse(updatedAt))) return null;
  return { status, updatedAt };
}

/**
 * Parses stored JSON for one language. Corrupt records are dropped one by one
 * so a single bad entry never costs the learner everything else.
 */
export function parseProgressState(raw: string | null, languageId: string, datasetMajor: number): ProgressState {
  const fresh = emptyProgress(languageId, datasetMajor);
  if (raw === null) return fresh;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return fresh;
  }
  if (!isRecord(data) || data.version !== 1 || data.languageId !== languageId || !isRecord(data.entries)) return fresh;
  const entries: Record<string, EntryProgress> = {};
  for (const [id, value] of Object.entries(data.entries)) {
    if (!isSafeEntryId(id)) continue;
    const parsed = parseEntryProgress(value);
    if (parsed) entries[id] = parsed;
  }
  const major = typeof data.datasetMajor === "number" && Number.isInteger(data.datasetMajor) ? data.datasetMajor : datasetMajor;
  return { version: 1, languageId, datasetMajor: major, entries };
}

// Reducers: return new objects, never mutate.

export function setStatus(state: ProgressState, entryId: string, status: EntryStatus | null, now: string): ProgressState {
  if (!isSafeEntryId(entryId)) return state;
  const entries = { ...state.entries };
  if (status === null) delete entries[entryId];
  else entries[entryId] = { status, updatedAt: now };
  return { ...state, entries };
}

export function toggleLearned(state: ProgressState, entryId: string, now: string): ProgressState {
  return setStatus(state, entryId, state.entries[entryId]?.status === "learned" ? null : "learned", now);
}

export function resetProgress(state: ProgressState): ProgressState {
  return { ...state, entries: {} };
}

export interface ProgressCounts {
  learned: number;
  practice: number;
}

/** Counts only ids that exist in the current dataset, so stale ids never inflate the total. */
export function countProgress(state: ProgressState, validIds: ReadonlySet<string>): ProgressCounts {
  let learned = 0;
  let practice = 0;
  for (const [id, entry] of Object.entries(state.entries)) {
    if (!validIds.has(id)) continue;
    if (entry.status === "learned") learned += 1;
    else practice += 1;
  }
  return { learned, practice };
}

// Storage adapter. Every call is guarded: private mode and quota errors must never break the page.

export function loadProgress(storage: StorageLike | null, languageId: string, datasetMajor: number): ProgressState {
  if (!storage) return emptyProgress(languageId, datasetMajor);
  try {
    return parseProgressState(storage.getItem(progressKey(languageId)), languageId, datasetMajor);
  } catch {
    return emptyProgress(languageId, datasetMajor);
  }
}

/** Returns false when the write failed, so the UI can warn that progress is not being saved. */
export function saveProgress(storage: StorageLike | null, state: ProgressState): boolean {
  if (!storage) return false;
  try {
    storage.setItem(progressKey(state.languageId), JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearProgress(storage: StorageLike | null, languageId: string): boolean {
  if (!storage) return false;
  try {
    storage.removeItem(progressKey(languageId));
    return true;
  } catch {
    return false;
  }
}

/** Every language that has saved progress, for export. Corrupt blobs are skipped. */
export function listSavedProgress(storage: StorageLike | null): ProgressState[] {
  if (!storage) return [];
  const found: ProgressState[] = [];
  try {
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (!key || !key.startsWith(PROGRESS_KEY_PREFIX)) continue;
      const languageId = key.slice(PROGRESS_KEY_PREFIX.length);
      if (!isValidLanguageId(languageId)) continue;
      const state = parseProgressState(storage.getItem(key), languageId, 1);
      if (Object.keys(state.entries).length > 0) found.push(state);
    }
  } catch {
    return found;
  }
  return found.sort((a, b) => a.languageId.localeCompare(b.languageId));
}

/** Returns a working localStorage, or null when it is missing, blocked, or read-only. */
export function getBrowserStorage(): StorageLike | null {
  try {
    if (typeof window === "undefined") return null;
    const storage = window.localStorage;
    const probe = "sikho:v1:probe";
    storage.setItem(probe, "1");
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}
