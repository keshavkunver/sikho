import type { Metadata } from "next";
import Link from "next/link";
import { Callout } from "@/components/content/Callout";
import { researchReferences } from "@/config/research";
import { methodBuildSteps, methodLimitations } from "@/content/method";

const description =
  "Why a few thousand common words are a useful starting point for everyday communication, and what a word count does not tell you.";

export const metadata: Metadata = {
  title: "The 2,000-word method",
  description,
  alternates: { canonical: "/method" },
  openGraph: { title: "The 2,000-word method | Sikho", description, url: "/method", type: "article" },
};

export default function MethodPage() {
  return (
    <div className="page-container py-12 sm:py-16">
      <div className="reading-width">
        <p className="eyebrow">Method</p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">The 2,000-word method</h1>

        <div className="prose-sikho mt-8">
          <p>
            In any language, a relatively small number of words show up again and again. A few hundred very common words make up a
            large share of everyday text and speech, while most other words appear rarely.
          </p>
          <p>
            That is the idea behind frequency-based vocabulary: start with the words you are most likely to meet. Learning around
            2,000 of the most common words, together with foundational grammar and plenty of listening and speaking practice, is a
            useful starting point for everyday communication.
          </p>
          <p>
            It is a starting point, not a finish line. Sikho lists are meant to help you take the first steps toward talking with
            people.
          </p>

          <h2 id="limits">What this does not mean</h2>
          <p>A word count is easy to misread. Please keep these limits in mind.</p>
        </div>
        <ul className="mt-6 space-y-4" aria-labelledby="limits">
          {methodLimitations.map((item) => (
            <li key={item.id} className="surface p-5">
              <h3 className="text-lg font-semibold">{item.title}</h3>
              <p className="mt-1 text-taupe-strong">{item.body}</p>
            </li>
          ))}
        </ul>

        <div className="prose-sikho mt-10">
          <h2 id="build">How Sikho builds its lists</h2>
          <p>Each language follows the same general pipeline. The specifics for each dataset are recorded with that dataset.</p>
        </div>
        <ol className="mt-4 space-y-3">
          {methodBuildSteps.map((s, i) => (
            <li key={s.title} className="surface p-4">
              <p className="font-semibold">
                {i + 1}. {s.title}
              </p>
              <p className="mt-1 text-taupe-strong">{s.body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4">
          For what each collection used, see the <Link className="link" href="/open-data">open data page</Link> and the page for each
          language.
        </p>

        <div className="prose-sikho mt-10">
          <h2 id="research">Research and further reading</h2>
        </div>
        {researchReferences.length === 0 ? (
          <div className="mt-3">
            <Callout>Verified references will be added here. We would rather list none than list something we have not checked.</Callout>
          </div>
        ) : (
          <ul className="mt-3 space-y-4">
            {researchReferences.map((r) => (
              <li key={r.url} className="surface p-4">
                <a className="link font-semibold" href={r.url} rel="noopener noreferrer">
                  {r.title}
                </a>
                <p className="text-sm text-taupe-strong">
                  {r.authors} ({r.year})
                </p>
                <p className="mt-1">{r.note}</p>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-10">
          Ready to start? Read the guide on <Link className="link" href="/guides/learn-your-first-2000-words">learning your first 2,000 words</Link>.
        </p>
      </div>
    </div>
  );
}
