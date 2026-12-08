"use client";

import { useState, useSyncExternalStore } from "react";

const noop = () => () => {};

/** Plain-text template with a Copy button. Without JS the text is still selectable. */
export function CopyTemplate({ id, text }: { id: string; text: string }) {
  // False on the server and before hydration, so the button never shows without JS.
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  return (
    <div>
      <label htmlFor={id} className="font-semibold">
        Correction template
      </label>
      <textarea
        id={id}
        readOnly
        value={text}
        rows={9}
        className="mt-2 w-full rounded-md border border-sand bg-white p-3 font-mono text-sm"
      />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {hydrated ? (
          <button type="button" className="btn" onClick={copy}>
            Copy template
          </button>
        ) : null}
        <span role="status" className="text-sm text-taupe-strong">
          {state === "copied" ? "Copied." : state === "failed" ? "Could not copy. Select the text and copy it yourself." : ""}
        </span>
      </div>
    </div>
  );
}
