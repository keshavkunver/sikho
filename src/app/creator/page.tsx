import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/config/site";

const description = "Who is building Sikho and why practical, free language resources matter to them.";

export const metadata: Metadata = {
  title: "Meet the creator",
  description,
  alternates: { canonical: "/creator" },
  openGraph: { title: "Meet the creator | Sikho", description, url: "/creator", type: "profile" },
};

export default function CreatorPage() {
  const { name, links } = siteConfig.creator;

  return (
    <div className="page-container py-12 sm:py-16">
      <div className="reading-width">
        <p className="eyebrow">About</p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Meet the creator</h1>

        <div className="prose-sikho mt-8">
          <p>{name ? `Hi, I'm ${name}, and I'm the person building Sikho.` : "Hi, I'm the person building Sikho."}</p>
          <p>I&apos;m comfortable speaking four languages and have dabbled in seven altogether.</p>
          <p>
            I&apos;m interested in how people actually pick up a language: the practical side of it, the words and phrases you can use
            this week, rather than only the theory.
          </p>
          <p>
            I care about the cultural connection that comes with learning a language, and I want good educational resources to be
            free for anyone who wants them.
          </p>
          <p>
            Sikho is my way of putting that into practice. To see why I started it, read <Link href="/mission">the mission</Link>.
            To see how the word lists are built, read <Link href="/method">the method</Link>.
          </p>
        </div>

        {links.length > 0 ? (
          <section aria-labelledby="links-heading" className="mt-10">
            <h2 id="links-heading" className="text-2xl font-semibold">
              Find me elsewhere
            </h2>
            <ul className="mt-3 space-y-1">
              {links.map((l) => (
                <li key={l.href}>
                  <a className="link inline-flex min-h-11 items-center" href={l.href} rel="noopener noreferrer">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}
