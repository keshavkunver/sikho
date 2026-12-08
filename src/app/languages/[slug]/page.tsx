import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DatasetSources, PronunciationGuide } from "@/components/dataset-info";
import { DownloadPanel } from "@/components/download-panel";
import { JsonLd } from "@/components/json-ld";
import { nativeFontProps } from "@/components/native-fonts";
import { siteConfig } from "@/config/site";
import { LanguageLearner } from "@/features/learn/language-learner";
import { getEntries, getLanguageBySlug, getLanguages } from "@/lib/data/catalog";
import { isAvailable, pageIndexing } from "@/lib/data/availability";
import type { CatalogLanguage } from "@/lib/data/catalog-types";
import { buildBreadcrumbJsonLd, buildDatasetJsonLd, languagePath } from "@/lib/seo/json-ld";
import { languageDescription, languageTitle } from "@/lib/seo/language-meta";

/**
 * Registry slugs only. Available languages get a vocabulary page, the rest a
 * small noindex "coming soon" page. Anything else 404s.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return getLanguages().map((language) => ({ slug: language.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const language = getLanguageBySlug(slug);
  if (!language) return {};
  const title = languageTitle(language);
  const description = languageDescription(language);
  const indexable = pageIndexing(language) === "index";
  return {
    title,
    description,
    alternates: { canonical: languagePath(language.slug) },
    robots: indexable ? undefined : { index: false, follow: true },
    openGraph: { type: "website", title, description, url: languagePath(language.slug) },
    twitter: { card: "summary", title, description },
  };
}

function Breadcrumb({ name }: { name: string }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm">
      <ol className="flex flex-wrap items-center gap-x-2 text-taupe-strong">
        <li>
          <Link href="/" className="link inline-flex min-h-11 items-center">
            Home
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        <li>
          <Link href="/languages" className="link inline-flex min-h-11 items-center">
            Languages
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        <li aria-current="page" className="font-semibold text-ink">
          {name}
        </li>
      </ol>
    </nav>
  );
}

function ComingSoon({ language }: { language: CatalogLanguage }) {
  return (
    <div className="page-container pb-8 pt-6">
      <Breadcrumb name={language.englishName} />
      <p className="eyebrow mt-8">Coming soon</p>
      <h1 className="mt-2 text-4xl font-semibold sm:text-5xl">{language.englishName} is coming soon</h1>
      <p lang={language.bcp47} dir={language.direction} className="native mt-2 text-2xl text-taupe-strong">
        {language.nativeName}
      </p>
      <div className="reading-width mt-6 space-y-4 text-lg">
        <p>{language.description}</p>
        <p>
          When it is ready, this page will hold the most frequently used {language.englishName} words with English meanings,
          romanization, and pronunciation help, plus free downloads for spreadsheets, printing, and flashcard apps.
        </p>
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/languages" className="btn btn-primary">
          Back to all languages
        </Link>
        <Link href={`/corrections?language=${language.slug}`} className="btn">
          Suggest a correction or a language
        </Link>
      </div>
    </div>
  );
}

function Fact({ term, value }: { term: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase tracking-wider text-taupe-strong">{term}</dt>
      <dd className="mt-1 font-serif text-xl font-semibold text-ink">{value}</dd>
    </div>
  );
}

export default async function LanguagePage({ params }: Props) {
  const { slug } = await params;
  const language = getLanguageBySlug(slug);
  if (!language) notFound();

  const dataset = language.dataset;
  if (!isAvailable(language) || !dataset) return <ComingSoon language={language} />;

  const entries = await getEntries(language.id);
  const isFixture = language.availability === "fixture";
  const description = languageDescription(language);
  const fontProps = nativeFontProps(language.scripts[0].code, language.bcp47);

  return (
    <div {...fontProps}>
      {!isFixture ? (
        <>
          <JsonLd data={buildDatasetJsonLd(language, { name: siteConfig.name, url: siteConfig.url, creatorName: siteConfig.creator.name }, description)} />
          <JsonLd
            data={buildBreadcrumbJsonLd(siteConfig.url, [
              { name: "Home", path: "/" },
              { name: "Languages", path: "/languages" },
              { name: language.englishName, path: languagePath(language.slug) },
            ])}
          />
        </>
      ) : null}

      <div className="page-container pt-6">
        <Breadcrumb name={language.englishName} />

        {isFixture ? (
          <div role="note" className="mt-4 border-l-4 border-terracotta-strong bg-clay p-4">
            <p className="font-bold text-ink">Test data</p>
            <p className="mt-1 text-ink">
              This page uses hand-written test data to check the design. It is not real vocabulary and is hidden from search engines.
            </p>
          </div>
        ) : null}

        <h1 className="mt-6 text-4xl font-semibold sm:text-5xl">{language.englishName}</h1>
        <p lang={language.bcp47} dir={language.direction} className="native mt-2 text-3xl text-ink">
          {language.nativeName}
        </p>
        <p className="reading-width mt-4 text-lg text-taupe-strong">{language.description}</p>

        <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-6 border-y border-sand py-6 lg:grid-cols-4">
          <Fact term="Words" value={dataset.entryCount.toLocaleString("en-US")} />
          <Fact term="Dataset version" value={dataset.version} />
          <Fact term="Last updated" value={dataset.lastUpdated} />
          <Fact term="License" value={dataset.license.id} />
        </dl>

        <div className="mt-10">
          <DownloadPanel downloads={dataset.downloads} languageName={language.englishName} />
        </div>

        <div className="mt-14">
          <PronunciationGuide dataset={dataset} />
        </div>

        <section aria-labelledby="learn-heading" className="mt-14">
          <h2 id="learn-heading" className="text-2xl font-semibold">
            Learn the words
          </h2>
          <div className="mt-4">
            <LanguageLearner language={language} entries={entries} />
          </div>
        </section>

        <div className="mt-14">
          <DatasetSources dataset={dataset} />
        </div>

        <ul className="mt-10 flex flex-wrap gap-x-8">
          <li>
            <Link href={`/corrections?language=${language.slug}`} className="link inline-flex min-h-11 items-center font-semibold">
              Report a correction
            </Link>
          </li>
          <li>
            <Link href="/guides" className="link inline-flex min-h-11 items-center font-semibold">
              Using this in other apps
            </Link>
          </li>
        </ul>
      </div>
    </div>
  );
}
