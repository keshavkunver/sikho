"use client";

import { useSyncExternalStore } from "react";
import {
  emptyProgress, getBrowserStorage, loadProgress, parseMajor, saveProgress, clearProgress,
  type ProgressState,
} from "@/lib/progress/store";
import { DEFAULT_PREFS, loadPrefs, savePrefs, type Preferences } from "@/lib/progress/prefs";

/**
 * Tiny external stores over localStorage, read with useSyncExternalStore.
 * The server snapshot is always the empty value, so hydration matches and the
 * real values appear right after hydration without an effect.
 */

interface Snapshot<T> {
  value: T;
  /** False when the browser refused to store anything. */
  persisted: boolean;
}

function createStore<T>(serverValue: T, read: () => T, write: (value: T) => boolean) {
  const server: Snapshot<T> = { value: serverValue, persisted: true };
  let snapshot: Snapshot<T> | null = null;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  const getSnapshot = (): Snapshot<T> => {
    if (snapshot === null) {
      snapshot = { value: read(), persisted: getBrowserStorage() !== null };
    }
    return snapshot;
  };

  return {
    server,
    getSnapshot,
    getServerSnapshot: () => server,
    subscribe(listener: () => void) {
      listeners.add(listener);
      const onStorage = () => {
        snapshot = null; // another tab changed it: re-read next time
        emit();
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
      };
    },
    set(value: T) {
      const persisted = write(value);
      snapshot = { value, persisted };
      emit();
    },
  };
}

type Store<T> = ReturnType<typeof createStore<T>>;

const progressStores = new Map<string, Store<ProgressState>>();

function progressStore(languageId: string, datasetMajor: number): Store<ProgressState> {
  const key = `${languageId}:${datasetMajor}`;
  let store = progressStores.get(key);
  if (!store) {
    store = createStore(
      emptyProgress(languageId, datasetMajor),
      () => loadProgress(getBrowserStorage(), languageId, datasetMajor),
      (state) => saveProgress(getBrowserStorage(), state),
    );
    progressStores.set(key, store);
  }
  return store;
}

export function useProgress(languageId: string, datasetVersion: string) {
  const store = progressStore(languageId, parseMajor(datasetVersion));
  const snap = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  return {
    progress: snap.value,
    persisted: snap.persisted,
    update: (fn: (state: ProgressState) => ProgressState) => store.set(fn(store.getSnapshot().value)),
    clear: () => {
      clearProgress(getBrowserStorage(), languageId);
      store.set(emptyProgress(languageId, parseMajor(datasetVersion)));
    },
    replace: (state: ProgressState) => store.set(state),
  };
}

const prefsStore = createStore<Preferences>(
  DEFAULT_PREFS,
  () => loadPrefs(getBrowserStorage()),
  (prefs) => savePrefs(getBrowserStorage(), prefs),
);

export function usePreferences() {
  const snap = useSyncExternalStore(prefsStore.subscribe, prefsStore.getSnapshot, prefsStore.getServerSnapshot);
  return {
    prefs: snap.value,
    update: (patch: Partial<Preferences>) => prefsStore.set({ ...prefsStore.getSnapshot().value, ...patch }),
  };
}
