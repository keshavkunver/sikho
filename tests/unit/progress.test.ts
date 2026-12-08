import { describe, expect, it } from "vitest";
import {
  clearProgress, countProgress, emptyProgress, listSavedProgress, loadProgress, parseMajor,
  progressKey, resetProgress, saveProgress, setStatus, toggleLearned, type StorageLike,
} from "../../src/lib/progress/store";
import { DEFAULT_PREFS, loadPrefs, parsePrefs, PREFS_KEY, savePrefs } from "../../src/lib/progress/prefs";
import {
  applyImport, buildExport, exportFileName, parseImport, runImport, serializeExport, MAX_IMPORT_BYTES,
} from "../../src/lib/progress/transfer";

class FakeStorage implements StorageLike {
  data = new Map<string, string>();
  get length() { return this.data.size; }
  key(i: number) { return [...this.data.keys()][i] ?? null; }
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { this.data.set(k, v); }
  removeItem(k: string) { this.data.delete(k); }
}
const blocked = (): never => {
  throw new Error("blocked");
};
const BROKEN: StorageLike = {
  get length(): number { return blocked(); },
  key: blocked,
  getItem: blocked,
  setItem: blocked,
  removeItem: blocked,
};

const T1 = "2026-01-01T00:00:00.000Z";
const T2 = "2026-02-01T00:00:00.000Z";

describe("progress reducers", () => {
  it("sets, toggles and clears without mutating", () => {
    const s0 = emptyProgress("hindi", 1);
    const s1 = setStatus(s0, "a", "learned", T1);
    expect(s0.entries).toEqual({});
    expect(s1.entries.a).toEqual({ status: "learned", updatedAt: T1 });
    expect(toggleLearned(s1, "a", T2).entries).toEqual({});
    expect(toggleLearned(setStatus(s1, "a", "practice", T2), "a", T2).entries.a.status).toBe("learned");
    expect(resetProgress(s1).entries).toEqual({});
  });
  it("rejects unsafe ids", () => {
    const s = emptyProgress("hindi", 1);
    expect(setStatus(s, "__proto__", "learned", T1)).toBe(s);
  });
  it("counts only ids in the dataset", () => {
    let s = setStatus(emptyProgress("hindi", 1), "a", "learned", T1);
    s = setStatus(s, "b", "practice", T1);
    s = setStatus(s, "gone", "learned", T1);
    expect(countProgress(s, new Set(["a", "b", "c"]))).toEqual({ learned: 1, practice: 1 });
  });
  it("parses majors", () => {
    expect(parseMajor("2.1.0")).toBe(2);
    expect(parseMajor("nope")).toBe(1);
  });
});

describe("storage adapter", () => {
  it("round trips", () => {
    const storage = new FakeStorage();
    const s = setStatus(emptyProgress("hindi", 1), "a", "learned", T1);
    expect(saveProgress(storage, s)).toBe(true);
    expect(storage.getItem(progressKey("hindi"))).toContain("learned");
    expect(loadProgress(storage, "hindi", 1)).toEqual(s);
  });
  it("is per language", () => {
    const storage = new FakeStorage();
    saveProgress(storage, setStatus(emptyProgress("hindi", 1), "a", "learned", T1));
    expect(loadProgress(storage, "urdu", 1).entries).toEqual({});
  });
  it("starts empty on corrupted JSON or wrong shape", () => {
    const storage = new FakeStorage();
    storage.setItem(progressKey("hindi"), "{not json");
    expect(loadProgress(storage, "hindi", 1).entries).toEqual({});
    storage.setItem(progressKey("hindi"), JSON.stringify({ version: 9 }));
    expect(loadProgress(storage, "hindi", 1).entries).toEqual({});
    storage.setItem(progressKey("hindi"), "null");
    expect(loadProgress(storage, "hindi", 1).entries).toEqual({});
  });
  it("drops bad records but keeps good ones", () => {
    const storage = new FakeStorage();
    storage.setItem(progressKey("hindi"), JSON.stringify({
      version: 1, languageId: "hindi", datasetMajor: 1,
      entries: { good: { status: "learned", updatedAt: T1 }, bad: { status: "mastered", updatedAt: T1 }, worse: 5 },
    }));
    expect(Object.keys(loadProgress(storage, "hindi", 1).entries)).toEqual(["good"]);
  });
  it("survives unavailable storage", () => {
    const s = setStatus(emptyProgress("hindi", 1), "a", "learned", T1);
    for (const storage of [null, BROKEN]) {
      expect(saveProgress(storage, s)).toBe(false);
      expect(loadProgress(storage, "hindi", 1).entries).toEqual({});
      expect(clearProgress(storage, "hindi")).toBe(false);
      expect(listSavedProgress(storage)).toEqual([]);
    }
  });
  it("lists saved languages and clears one", () => {
    const storage = new FakeStorage();
    saveProgress(storage, setStatus(emptyProgress("urdu", 1), "a", "learned", T1));
    saveProgress(storage, setStatus(emptyProgress("hindi", 1), "a", "practice", T1));
    storage.setItem("other", "x");
    expect(listSavedProgress(storage).map((s) => s.languageId)).toEqual(["hindi", "urdu"]);
    expect(clearProgress(storage, "hindi")).toBe(true);
    expect(listSavedProgress(storage).map((s) => s.languageId)).toEqual(["urdu"]);
  });
});

describe("preferences", () => {
  it("round trips and defaults", () => {
    const storage = new FakeStorage();
    expect(loadPrefs(storage)).toEqual(DEFAULT_PREFS);
    const prefs = { showNative: true, direction: "english-first" as const, pageSize: 100 };
    expect(savePrefs(storage, prefs)).toBe(true);
    expect(loadPrefs(storage)).toEqual(prefs);
  });
  it("tolerates garbage and unavailable storage", () => {
    expect(parsePrefs("{oops")).toEqual(DEFAULT_PREFS);
    expect(parsePrefs(JSON.stringify({ showNative: "yes", direction: "up", pageSize: 7 }))).toEqual(DEFAULT_PREFS);
    expect(loadPrefs(null)).toEqual(DEFAULT_PREFS);
    expect(loadPrefs(BROKEN)).toEqual(DEFAULT_PREFS);
    expect(savePrefs(BROKEN, DEFAULT_PREFS)).toBe(false);
  });
  it("uses a separate key from progress", () => {
    expect(PREFS_KEY).toBe("sikho:v1:prefs");
  });
});

describe("transfer", () => {
  const hindi = setStatus(setStatus(emptyProgress("hindi", 1), "a", "learned", T1), "b", "practice", T1);

  it("exports the documented shape and file name", () => {
    const file = buildExport([hindi, emptyProgress("urdu", 1)], T2);
    expect(file).toMatchObject({ format: "sikho-progress", version: 1, exportedAt: T2 });
    expect(Object.keys(file.languages)).toEqual(["hindi"]);
    expect(exportFileName(T2)).toBe("sikho-progress-2026-02-01.json");
  });

  it("round trips through the file", () => {
    const text = serializeExport(buildExport([hindi], T2));
    const parsed = parseImport(text, { hindi: new Set(["a", "b"]) });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.warnings).toEqual([]);
    expect(applyImport(emptyProgress("hindi", 1), parsed.languages[0], "replace").entries).toEqual(hindi.entries);
  });

  it("keeps but reports unknown ids", () => {
    const text = serializeExport(buildExport([hindi], T2));
    const parsed = parseImport(text, { hindi: new Set(["a"]) });
    expect(parsed.ok && parsed.languages[0].unknownIds).toEqual(["b"]);
    expect(parsed.ok && parsed.languages[0].entries.b).toBeDefined();
    expect(parsed.ok && parsed.warnings[0]).toContain("1 saved word");
  });

  const good = () => JSON.parse(serializeExport(buildExport([hindi], T2)));
  const reject = (value: unknown) => expect(parseImport(typeof value === "string" ? value : JSON.stringify(value)).ok).toBe(false);

  it("rejects bad files without throwing", () => {
    reject("not json");
    reject("[]");
    reject("null");
    reject("42");
    reject({ ...good(), format: "other" });
    reject({ ...good(), version: 2 });
    reject({ ...good(), languages: [] });
    reject({ ...good(), languages: { "Bad Id": { datasetMajor: 1, entries: {} } } });
    reject({ ...good(), languages: { hindi: { datasetMajor: "1", entries: {} } } });
    reject({ ...good(), languages: { hindi: { datasetMajor: 1, entries: { a: { status: "mastered", updatedAt: T1 } } } } });
    reject({ ...good(), languages: { hindi: { datasetMajor: 1, entries: { a: { status: "learned", updatedAt: "nope" } } } } });
    reject(`{"format":"sikho-progress","version":1,"languages":{"hindi":{"datasetMajor":1,"entries":{"__proto__":{"status":"learned","updatedAt":"${T1}"}}}}}`);
    reject("x".repeat(MAX_IMPORT_BYTES + 1));
  });

  it("merges by newest record and replaces on request", () => {
    const existing = setStatus(setStatus(emptyProgress("hindi", 1), "a", "practice", T2), "c", "learned", T1);
    const incoming = { languageId: "hindi", datasetMajor: 1, unknownIds: [], entries: { a: { status: "learned" as const, updatedAt: T1 }, b: { status: "learned" as const, updatedAt: T1 } } };
    const merged = applyImport(existing, incoming, "merge");
    expect(merged.entries.a.status).toBe("practice");
    expect(Object.keys(merged.entries).sort()).toEqual(["a", "b", "c"]);
    expect(Object.keys(applyImport(existing, incoming, "replace").entries).sort()).toEqual(["a", "b"]);
    expect(Object.keys(existing.entries).sort()).toEqual(["a", "c"]);
  });

  it("runImport returns a summary and never throws", () => {
    const text = serializeExport(buildExport([hindi], T2));
    const ok = runImport(text, "merge", (id, major) => emptyProgress(id, major), { hindi: new Set(["a"]) });
    expect(ok.summary).toMatchObject({ ok: true, importedCount: 2, unknownCount: 1, languageIds: ["hindi"] });
    expect(ok.next).toHaveLength(1);
    const bad = runImport("nope", "merge", (id, major) => emptyProgress(id, major));
    expect(bad.summary.ok).toBe(false);
    expect(bad.summary.errors).toHaveLength(1);
    expect(bad.next).toEqual([]);
  });
});
