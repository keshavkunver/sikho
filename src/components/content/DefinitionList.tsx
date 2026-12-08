import type { ReactNode } from "react";

export function DefinitionList({ items }: { items: Array<{ term: string; description: ReactNode }> }) {
  return (
    <dl className="divide-y divide-sand rounded-lg border border-sand bg-white">
      {items.map((item) => (
        <div key={item.term} className="grid gap-1 p-4 sm:grid-cols-[12rem_1fr] sm:gap-4">
          <dt className="font-semibold">{item.term}</dt>
          <dd className="text-taupe-strong">{item.description}</dd>
        </div>
      ))}
    </dl>
  );
}
