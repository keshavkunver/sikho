import Link from "next/link";
import type { DatasetSummary } from "@/lib/data/catalog-types";

const VALIDATION_LABEL: Record<DatasetSummary["validation"]["status"], string> = {
  draft: "Draft",
  "in-review": "In review",
  validated: "Validated",
};

function Row({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-sand py-4 sm:grid sm:grid-cols-[12rem_1fr] sm:gap-6">
      <dt className="text-sm font-bold uppercase tracking-wider text-taupe-strong">{term}</dt>
      <dd className="mt-1 text-ink sm:mt-0">{children}</dd>
    </div>
  );
}

export function PronunciationGuide({ dataset }: { dataset: DatasetSummary }) {
  return (
    <section aria-labelledby="pronunciation-heading">
      <h2 id="pronunciation-heading" className="text-2xl font-semibold">
        How to say it
      </h2>
      <div className="reading-width mt-3 space-y-3">
        <p>{dataset.pronunciationGuide}</p>
        <p>
          <span className="font-semibold">Romanization: </span>
          {dataset.romanizationSystem.name}. {dataset.romanizationSystem.description}
        </p>
      </div>
    </section>
  );
}

export function DatasetSources({ dataset }: { dataset: DatasetSummary }) {
  const { license, corpus, methodology } = dataset;
  return (
    <section aria-labelledby="sources-heading">
      <h2 id="sources-heading" className="text-2xl font-semibold">
        Sources and license
      </h2>
      <dl className="mt-4 border-b border-sand">
        <Row term="Corpus">
          {corpus.url ? (
            <a href={corpus.url} className="link" rel="noopener">
              {corpus.name}
            </a>
          ) : (
            corpus.name
          )}
          . {corpus.description}
        </Row>
        <Row term="Ranking">{methodology.ranking}</Row>
        <Row term="Tokenization">{methodology.tokenization}</Row>
        <Row term="Lemmatization">{methodology.lemmatization}</Row>
        <Row term="Translations">
          <ul className="list-disc space-y-1 pl-5">
            {dataset.translationSources.map((source) => (
              <li key={source}>{source}</li>
            ))}
          </ul>
        </Row>
        {dataset.sources.length > 0 ? (
          <Row term="Cited sources">
            <ul className="space-y-3">
              {dataset.sources.map((source) => (
                <li key={source.id}>
                  {source.url ? (
                    <a href={source.url} className="link" rel="noopener">
                      {source.title}
                    </a>
                  ) : (
                    source.title
                  )}
                  <span className="block text-sm text-taupe-strong">
                    License: {source.license}
                    {source.attribution ? `. ${source.attribution}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </Row>
        ) : null}
        <Row term="Dataset license">
          {license.url ? (
            <a href={license.url} className="link" rel="noopener">
              {license.name}
            </a>
          ) : (
            license.name
          )}{" "}
          ({license.id}). <span className="block text-sm text-taupe-strong">Attribution: {license.attribution}</span>
        </Row>
        <Row term="Validation">
          {VALIDATION_LABEL[dataset.validation.status]}
          {dataset.validation.notes ? `. ${dataset.validation.notes}` : ""}
        </Row>
        <Row term="Version">
          {dataset.version}, last updated {dataset.lastUpdated}
        </Row>
      </dl>
      <p className="mt-4 text-sm text-taupe-strong">
        Learn how the lists are built on{" "}
        <Link href="/method" className="link">
          The 2,000-Word Method
        </Link>
        .
      </p>
    </section>
  );
}
