import type { ReactNode } from "react";

export function PageHeader({ eyebrow, title, lead }: { eyebrow?: string; title: string; lead?: ReactNode }) {
  return (
    <header className="reading-width">
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">{title}</h1>
      {lead ? <div className="mt-4 text-lg text-taupe-strong">{lead}</div> : null}
    </header>
  );
}
