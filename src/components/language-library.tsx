"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { groupLanguages, isAvailable } from "@/lib/data/availability";
import { filterLanguages, type LibraryItem } from "@/lib/library-search";

const GROUPS = [
  { key: "southAsian", title: "South Asian languages" },
  { key: "world", title: "Popular world languages" },
] as const;

function Native({ item, className }: { item: LibraryItem; className: string }) {
  return (
    <span lang={item.bcp47} dir={item.direction} className={`native block w-fit ${className}`}>
      {item.nativeName}
    </span>
  );
}

function AvailableCard({ item }: { item: LibraryItem }) {
  return (
    <li>
      <Link
        href={`/languages/${item.slug}`}
        className="surface group flex h-full min-h-11 flex-col gap-1 p-4 hover:border-terracotta"
      >
        <span className="text-xs font-bold uppercase tracking-wider text-terracotta-strong">
          {item.availability === "fixture" ? "Available (test data)" : "Available"}
        </span>
        <span className="font-serif text-xl font-semibold text-ink group-hover:text-terracotta-strong">{item.englishName}</span>
        <Native item={item} className="text-lg text-ink" />
        {item.entryCount !== null ? (
          <span className="mt-1 text-sm text-taupe-strong">{item.entryCount.toLocaleString("en-US")} words</span>
        ) : null}
      </Link>
    </li>
  );
}

function SoonItem({ item }: { item: LibraryItem }) {
  return (
    <li className="rounded-md border border-dashed border-sand px-3 py-2 text-taupe-strong">
      <span className="block text-sm font-semibold">{item.englishName}</span>
      <span className="flex items-baseline justify-between gap-2">
        <Native item={item} className="text-sm" />
        <span className="shrink-0 text-xs">Coming soon</span>
      </span>
    </li>
  );
}

const gridClass = "grid gap-3 sm:grid-cols-2 lg:grid-cols-3";
const soonGridClass = "grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4";

export function LanguageLibrary({ items }: { items: LibraryItem[] }) {
  const [query, setQuery] = useState("");
  const inputId = useId();
  const searching = query.trim() !== "";
  const matches = useMemo(() => filterLanguages(items, query), [items, query]);
  const grouped = useMemo(() => groupLanguages(matches), [matches]);
  const total = items.length;

  return (
    <div>
      <div className="max-w-xl">
        <label htmlFor={inputId} className="block text-sm font-semibold text-ink">
          Search languages
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id={inputId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try Hindi, हिन्दी, or hi"
            autoComplete="off"
            spellCheck={false}
            className="min-h-11 w-full rounded-md border border-taupe bg-white px-3 text-base text-ink placeholder:text-taupe-strong"
          />
          {searching ? (
            <button type="button" className="btn" onClick={() => setQuery("")}>
              Clear
            </button>
          ) : null}
        </div>
        <p className="mt-2 text-sm text-taupe-strong" aria-live="polite" role="status">
          {searching ? `Showing ${matches.length} of ${total} languages` : `${total} languages`}
        </p>
      </div>

      {matches.length === 0 ? (
        <div className="surface mt-8 max-w-xl p-6">
          <p className="font-serif text-xl text-ink">No language matches &ldquo;{query.trim()}&rdquo;.</p>
          <p className="mt-2 text-taupe-strong">
            Check the spelling, or try the language&rsquo;s native name or two-letter code. If it is missing from the list, tell us on the{" "}
            <Link href="/corrections" className="link">
              corrections page
            </Link>
            .
          </p>
        </div>
      ) : null}

      {GROUPS.map(({ key, title }) => {
        const list = grouped[key];
        if (list.length === 0) return null;
        const available = list.filter(isAvailable);
        const soon = list.filter((item) => !isAvailable(item));
        return (
          <section key={key} aria-labelledby={`${inputId}-${key}`} className="mt-12">
            <h3 id={`${inputId}-${key}`} className="text-2xl font-semibold">
              {title}
            </h3>
            {available.length > 0 ? (
              <ul className={`${gridClass} mt-5`}>
                {available.map((item) => (
                  <AvailableCard key={item.slug} item={item} />
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-taupe-strong">No language in this group is ready yet. They are all on the way.</p>
            )}
            {soon.length > 0 ? (
              searching ? (
                <ul className={`${soonGridClass} mt-5`}>
                  {soon.map((item) => (
                    <SoonItem key={item.slug} item={item} />
                  ))}
                </ul>
              ) : (
                <details className="mt-5">
                  <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-terracotta-strong underline underline-offset-4">
                    Show all {soon.length} upcoming languages
                  </summary>
                  <ul className={`${soonGridClass} mt-3`}>
                    {soon.map((item) => (
                      <SoonItem key={item.slug} item={item} />
                    ))}
                  </ul>
                </details>
              )
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
