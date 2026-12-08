"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Download, RotateCcw, Upload } from "lucide-react";
import { countProgress, saveProgress, getBrowserStorage, listSavedProgress, loadProgress, parseMajor, type ProgressState } from "@/lib/progress/store";
import { buildExport, exportFileName, runImport, serializeExport, type ImportMode } from "@/lib/progress/transfer";

interface Props {
  languageId: string;
  languageName: string;
  datasetVersion: string;
  entryIds: ReadonlySet<string>;
  progress: ProgressState;
  persisted: boolean;
  onReplace: (state: ProgressState) => void;
  onReset: () => void;
}

export function ProgressPanel({ languageId, languageName, datasetVersion, entryIds, progress, persisted, onReplace, onReset }: Props) {
  const total = entryIds.size;
  const { learned, practice } = countProgress(progress, entryIds);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; lines: string[] } | null>(null);
  const [mode, setMode] = useState<ImportMode>("merge");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const resetTrigger = useRef<HTMLButtonElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  function exportProgress() {
    const now = new Date().toISOString();
    const states = listSavedProgress(getBrowserStorage());
    if (!states.some((s) => s.languageId === languageId) && Object.keys(progress.entries).length > 0) states.push(progress);
    const file = buildExport(states, now);
    const url = URL.createObjectURL(new Blob([serializeExport(file)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = exportFileName(now);
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setMessage({ tone: "ok", lines: ["Your progress file was downloaded."] });
  }

  async function importProgress(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    let text: string;
    try {
      text = await file.text();
    } catch {
      setMessage({ tone: "error", lines: ["That file could not be read."] });
      return;
    }
    const storage = getBrowserStorage();
    const { summary, next } = runImport(
      text,
      mode,
      (id, major) => (id === languageId ? progress : loadProgress(storage, id, major)),
      { [languageId]: entryIds },
    );
    if (!summary.ok) {
      setMessage({ tone: "error", lines: summary.errors });
      return;
    }
    for (const state of next) {
      if (state.languageId === languageId) onReplace({ ...state, datasetMajor: parseMajor(datasetVersion) });
      else saveProgress(storage, state);
    }
    const others = summary.languageIds.filter((id) => id !== languageId);
    setMessage({
      tone: "ok",
      lines: [
        `Imported progress for ${summary.importedCount} word${summary.importedCount === 1 ? "" : "s"}.`,
        ...(others.length > 0 ? [`It also included other languages (${others.join(", ")}), which are saved for when you open them.`] : []),
        ...summary.warnings,
      ],
    });
  }

  function closeDialog() {
    dialogRef.current?.close();
    resetTrigger.current?.focus();
  }

  return (
    <section aria-labelledby="progress-heading" className="surface p-4 sm:p-5" data-testid="progress-summary">
      <h2 id="progress-heading" className="text-xl">Your progress</h2>
      <p className="mt-2 text-lg font-semibold">
        {learned} of {total} learned
        {practice > 0 ? <span className="ml-2 text-base font-normal text-taupe-strong">({practice} need practice)</span> : null}
      </p>
      <div
        role="progressbar"
        aria-label={`${languageName} words learned`}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={learned}
        aria-valuetext={`${learned} of ${total} words learned`}
        className="mt-2 h-3 w-full overflow-hidden rounded-full bg-sand"
      >
        <div className="h-full bg-terracotta-strong" style={{ width: total > 0 ? `${(learned / total) * 100}%` : "0%" }} />
      </div>
      <p className="mt-3 text-sm text-taupe-strong">
        Your progress is saved on this device and in this browser only. Clearing your browser data or switching devices will
        reset it. Use Export to move it.
      </p>
      {!persisted ? (
        <p role="status" className="mt-3 rounded-md border border-terracotta bg-clay p-3 text-sm">
          This browser is not letting Sikho save anything, which can happen in private browsing. You can keep studying, but your
          progress will be lost when you leave this page. Export it first if you want to keep it.
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" className="btn" data-testid="export-progress" onClick={exportProgress}>
          <Download aria-hidden="true" size={18} /> Export progress
        </button>
        <label className="btn cursor-pointer focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-terracotta-strong">
          <Upload aria-hidden="true" size={18} /> Import progress
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            data-testid="import-progress"
            onChange={importProgress}
          />
        </label>
        <button
          type="button"
          ref={resetTrigger}
          className="btn btn-quiet"
          data-testid="reset-progress"
          onClick={() => dialogRef.current?.showModal()}
        >
          <RotateCcw aria-hidden="true" size={18} /> Reset progress
        </button>
      </div>

      <fieldset className="mt-3">
        <legend className="text-sm font-semibold">When importing</legend>
        <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {(["merge", "replace"] as const).map((value) => (
            <label key={value} className="flex min-h-11 items-center gap-2">
              <input type="radio" name="import-mode" value={value} checked={mode === value} onChange={() => setMode(value)} className="h-4 w-4 accent-terracotta-strong" />
              {value === "merge" ? "Combine with what I have now" : "Replace what I have now"}
            </label>
          ))}
        </div>
      </fieldset>

      <div aria-live="polite" className="mt-3 text-sm">
        {message ? (
          <div className={message.tone === "error" ? "rounded-md border border-terracotta bg-clay p-3" : ""}>
            {message.lines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        ) : null}
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="reset-title"
        onClose={() => resetTrigger.current?.focus()}
        className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-lg border border-sand bg-ivory p-5 text-ink backdrop:bg-ink/40"
      >
        <h3 id="reset-title" className="text-lg">Reset your {languageName} progress?</h3>
        <p className="mt-2 text-sm">
          This removes every word you marked as learned or needing practice for {languageName} in this browser. It cannot be
          undone. If you might want it back, export your progress first.
        </p>
        <div className="mt-4 flex flex-wrap justify-end gap-3">
          <button type="button" className="btn" onClick={closeDialog} autoFocus>Keep my progress</button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              onReset();
              setMessage({ tone: "ok", lines: ["Your progress was reset."] });
              closeDialog();
            }}
          >
            Reset progress
          </button>
        </div>
      </dialog>
    </section>
  );
}
