import type { Metadata } from "next";
import Link from "next/link";
import { LanguageLibrary } from "@/components/language-library";
import { siteConfig } from "@/config/site";
import { getLibraryItems } from "@/lib/data/catalog";

export const metadata: Metadata = {
  title: { absolute: `sikho | ${siteConfig.tagline}` },
  description: siteConfig.description,
  alternates: { canonical: "/" },
};

const FACTS = [
  { title: "100% free", text: "Nothing to buy, ever." },
  { title: "No accounts", text: "Open the page and start." },
  { title: "Complete downloads", text: "The whole list, not a sample." },
  { title: "Open vocabulary data", text: "Reuse it, with credit." },
];

const WAYS = [
  { title: "Learn directly on the website", text: "Browse the words, flip through them, and quiz yourself in the browser." },
  { title: "Download the complete vocabulary", text: "Take the full list as a spreadsheet, a printable PDF, or flashcard-ready files." },
  { title: "Import into another learning app", text: "Bring the words into the tools you already use.", href: "/guides", cta: "Read the guides" },
];

export default function HomePage() {
  const items = getLibraryItems();
  return (
    <>
      <section className="page-container pb-12 pt-14 sm:pt-20">
        <h1 className="max-w-3xl text-4xl font-semibold sm:text-6xl sm:leading-[1.1]">Learn a language. Connect with a human.</h1>
        <p className="reading-width mt-6 text-lg text-taupe-strong sm:text-xl">
          Discover the most frequently used words in languages around the world. Learn online, download them, or bring them into your
          favorite learning tools. Always free.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#languages" className="btn btn-primary">
            Explore languages
          </a>
          <Link href="/mission" className="btn">
            Why Sikho exists
          </Link>
        </div>
        <ul className="mt-14 grid grid-cols-2 gap-x-6 gap-y-8 border-t border-sand pt-8 lg:grid-cols-4">
          {FACTS.map((fact) => (
            <li key={fact.title}>
              <p className="font-serif text-2xl font-semibold text-ink">{fact.title}</p>
              <p className="mt-1 text-sm text-taupe-strong">{fact.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="languages" aria-labelledby="languages-heading" className="page-container scroll-mt-4 pt-8">
        <h2 id="languages-heading" className="text-3xl font-semibold">
          Find your language
        </h2>
        <p className="reading-width mt-3 text-taupe-strong">
          Languages marked Available are ready to learn and download. The rest are on the way.
        </p>
        <div className="mt-8">
          <LanguageLibrary items={items} />
        </div>
      </section>

      <section aria-labelledby="ways-heading" className="page-container pt-24">
        <h2 id="ways-heading" className="text-3xl font-semibold">
          Three ways to use Sikho
        </h2>
        <ol className="mt-8 grid gap-10 md:grid-cols-3">
          {WAYS.map((way, index) => (
            <li key={way.title} className="border-t border-ink pt-4">
              <p className="font-serif text-lg text-terracotta-strong">{index + 1}</p>
              <h3 className="mt-1 text-xl font-semibold">{way.title}</h3>
              <p className="mt-2 text-taupe-strong">{way.text}</p>
              {way.href ? (
                <Link href={way.href} className="link mt-2 inline-flex min-h-11 items-center font-semibold">
                  {way.cta}
                </Link>
              ) : null}
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="mission-heading" className="page-container pt-24">
        <div className="reading-width">
          <h2 id="mission-heading" className="text-3xl font-semibold">
            Why this exists
          </h2>
          <p className="mt-4 text-lg">
            Language is how people reach each other. Sikho gives you the words that matter most in a language, free, so you can say hello
            to someone in the language they grew up with.
          </p>
          <p className="mt-4 text-taupe-strong">
            The South Asian list is an initial collection, not every regional and indigenous language. More will be added, and you can
            help by reporting a correction or suggesting a language.
          </p>
          <ul className="mt-6 flex flex-wrap gap-x-6">
            {[
              { href: "/mission", label: "Read our mission" },
              { href: "/method", label: "The 2,000-Word Method" },
              { href: "/creator", label: "Meet the creator" },
              { href: "/guides", label: "Guides" },
            ].map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="link inline-flex min-h-11 items-center font-semibold">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
