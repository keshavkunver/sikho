import type { Metadata } from "next";
import Link from "next/link";
import { Callout } from "@/components/content/Callout";
import { siteConfig } from "@/config/site";
import { getLanguages } from "@/lib/data/catalog";
import { FORMAT_LABELS, FORMAT_ORDER } from "@/lib/data/catalog-types";

const description =
  "Every published Sikho vocabulary collection is free to download, print, study offline and reuse under its open license. No account needed.";

export const metadata: Metadata = {
  title: "Open data",
  description,
  alternates: { canonical: "/open-data" },
  openGraph: { title: "Open data | Sikho", description, url: "/open-data", type: "website" },
};

export default async function OpenDataPage() {
  const languages = (await getLanguages()).filter((l) => l.availability === "published" && l.dataset);
  const github = siteConfig.githubUrl;

  return (
    <div className="page-container py-12 sm:py-16">
      <div className="reading-width">
        <p className="eyebrow">Open data</p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Free means free.</h1>
        <div className="prose-sikho mt-6">
          <p>You don&apos;t need to create an account, enter your email, start a trial or pay for premium access.</p>
          <p>
            Every published vocabulary collection is available in full. Download it, print it, study it offline, import it into your
            favorite learning app or build something new with it, in accordance with its open license.
          </p>
          <p>You don&apos;t even have to use Sikho to benefit from Sikho.</p>
          <p className="font-serif text-2xl font-semibold">That&apos;s the point.</p>
        </div>

        <section aria-labelledby="catalog" className="mt-12">
          <h2 id="catalog" className="text-2xl font-semibold">
            Dataset catalog
          </h2>
          {languages.length === 0 ? (
            <p className="mt-3">
              The first collections are being curated and checked. Hindi, Nepali, Punjabi, and Bangla come first. Nothing is listed here
              until it passes our checks.
            </p>
          ) : (
            <ul className="mt-4 space-y-6">
              {languages.map((l) => {
                const d = l.dataset!;
                const files = FORMAT_ORDER.map((f) => d.downloads.find((x) => x.format === f)).filter((x) => x !== undefined);
                return (
                  <li key={l.id} className="surface p-5">
                    <h3 className="text-xl font-semibold">
                      <Link className="link" href={`/languages/${l.slug}`}>
                        {l.englishName}
                      </Link>
                    </h3>
                    <p className="mt-1 text-sm text-taupe-strong">
                      Version {d.version}, {d.entryCount.toLocaleString("en-US")} words, last updated {d.lastUpdated}
                    </p>
                    <p className="mt-2">
                      License:{" "}
                      {d.license.url ? (
                        <a className="link" href={d.license.url} rel="noopener noreferrer">
                          {d.license.name}
                        </a>
                      ) : (
                        d.license.name
                      )}{" "}
                      ({d.license.id})
                    </p>
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {files.map((f) => (
                        <li key={f.format}>
                          <a className="btn" href={f.href} download title={FORMAT_LABELS[f.format].description}>
                            {FORMAT_LABELS[f.format].label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="prose-sikho mt-12">
          <h2>Source documentation</h2>
          <p>Each dataset carries its own documentation. For every collection we record:</p>
          <ul>
            <li>the corpus the frequencies came from,</li>
            <li>how words were ranked,</li>
            <li>how text was split into words (tokenization),</li>
            <li>how word forms were grouped (lemmatization),</li>
            <li>where translations came from,</li>
            <li>the romanization system used, and</li>
            <li>its validation status.</li>
          </ul>
          <p>You can read these details on each language&apos;s page and inside the downloaded files.</p>

          <h2>Licenses</h2>
          <p>
            Where legally possible, we prefer permissive open-data licenses. We do not claim ownership of third-party data, and we do
            not apply a license that conflicts with the licenses of the sources a dataset is built from. Each dataset states its own
            license, so check it before you reuse the data.
          </p>
          <p>
            The code that runs this website has a separate license: {siteConfig.codeLicense}. It does not apply to the datasets.
          </p>

          <h2>Data methodology</h2>
          <p>
            Read how frequency lists work and what they cannot tell you on the <Link href="/method">method page</Link>.
          </p>

          <h2>Corrections</h2>
          <p>
            Found a mistake? Please tell us on the <Link href="/corrections">corrections page</Link>.
          </p>

          <h2>Data format</h2>
          <p>
            The JSON download contains the full dataset with its metadata. Its structure is described by a documented JSON schema, and
            a document called DATASETS.md explains each field and the rules for adding a dataset.
          </p>
          {github ? (
            <p>
              The schema, documentation and code are in the{" "}
              <a href={github} rel="noopener noreferrer">
                GitHub repository
              </a>
              .
            </p>
          ) : null}
        </div>

        {languages.length === 0 ? (
          <div className="mt-8">
            <Callout>Datasets in development are never listed here.</Callout>
          </div>
        ) : null}
      </div>
    </div>
  );
}
