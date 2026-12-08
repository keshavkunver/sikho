import type { Metadata } from "next";
import Link from "next/link";
import { guides } from "@/content/guides";

const description = "Step by step guides for using Sikho word lists with Anki, Quizlet, Google Sheets, Notion, paper and more.";

export const metadata: Metadata = {
  title: "Guides",
  description,
  alternates: { canonical: "/guides" },
  openGraph: { title: "Guides | Sikho", description, url: "/guides", type: "website" },
};

export default function GuidesIndexPage() {
  return (
    <div className="page-container py-12 sm:py-16">
      <div className="reading-width">
        <p className="eyebrow">Guides</p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Guides</h1>
        <p className="mt-4 text-lg text-taupe-strong">
          Plain, step by step help for getting a Sikho word list into the tool you like, and for studying it well.
        </p>
      </div>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2">
        {guides.map((g) => (
          <li key={g.slug} className="surface p-5">
            <h2 className="text-xl font-semibold">
              <Link className="link" href={`/guides/${g.slug}`}>
                {g.title}
              </Link>
            </h2>
            <p className="mt-2 text-taupe-strong">{g.description}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
