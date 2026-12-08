import type { ReactNode } from "react";

/** A bordered note. `tone="warning"` is used for things we could not verify. */
export function Callout({ title, tone = "note", children }: { title?: string; tone?: "note" | "warning"; children: ReactNode }) {
  const border = tone === "warning" ? "border-terracotta-strong" : "border-sand";
  const bg = tone === "warning" ? "bg-clay" : "bg-white";
  return (
    <aside className={`rounded-lg border-l-4 border ${border} ${bg} p-4 text-base`} role="note">
      {title ? <p className="font-semibold text-ink">{title}</p> : null}
      <div className={title ? "mt-1" : ""}>{children}</div>
    </aside>
  );
}
