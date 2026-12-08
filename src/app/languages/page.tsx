import type { Metadata } from "next";
import { LanguageLibrary } from "@/components/language-library";
import { getLibraryItems } from "@/lib/data/catalog";

export const metadata: Metadata = {
  title: "Languages",
  description: "Browse every language in the Sikho library. See which vocabulary lists are ready to learn and download, and which are coming soon.",
  alternates: { canonical: "/languages" },
};

export default function LanguagesPage() {
  return (
    <div className="page-container pt-12 sm:pt-16">
      <p className="eyebrow">Library</p>
      <h1 className="mt-2 text-4xl font-semibold sm:text-5xl">Languages</h1>
      <p className="reading-width mt-4 text-lg text-taupe-strong">
        Every language here gets the same treatment: the most frequently used words, with meanings and pronunciation, free to learn and
        download. Available languages come first.
      </p>
      <div className="mt-10">
        <LanguageLibrary items={getLibraryItems()} />
      </div>
    </div>
  );
}
