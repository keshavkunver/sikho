import { isRecord, type StorageLike } from "./store";

export const PREFS_KEY = "sikho:v1:prefs";

export type CardDirection = "native-first" | "english-first";
export const PAGE_SIZES = [25, 50, 100, 200] as const;

export interface Preferences {
  showNative: boolean;
  direction: CardDirection;
  pageSize: number;
}

export const DEFAULT_PREFS: Preferences = { showNative: false, direction: "native-first", pageSize: 50 };

export function parsePrefs(raw: string | null): Preferences {
  if (raw === null) return DEFAULT_PREFS;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return DEFAULT_PREFS;
  }
  if (!isRecord(data)) return DEFAULT_PREFS;
  return {
    showNative: typeof data.showNative === "boolean" ? data.showNative : DEFAULT_PREFS.showNative,
    direction:
      data.direction === "native-first" || data.direction === "english-first" ? data.direction : DEFAULT_PREFS.direction,
    pageSize:
      typeof data.pageSize === "number" && (PAGE_SIZES as readonly number[]).includes(data.pageSize)
        ? data.pageSize
        : DEFAULT_PREFS.pageSize,
  };
}

export function loadPrefs(storage: StorageLike | null): Preferences {
  if (!storage) return DEFAULT_PREFS;
  try {
    return parsePrefs(storage.getItem(PREFS_KEY));
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(storage: StorageLike | null, prefs: Preferences): boolean {
  if (!storage) return false;
  try {
    storage.setItem(PREFS_KEY, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}
