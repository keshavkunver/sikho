import type { CatalogLanguage, DownloadFormat } from "../data/catalog-types";

/** Serialize JSON-LD safely for an inline script: `<` becomes its unicode escape so no payload can close the tag. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export interface JsonLdSite {
  name: string;
  url: string;
  creatorName: string | null;
}

const MIME: Record<DownloadFormat, string> = {
  csv: "text/csv",
  tsv: "text/tab-separated-values",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pdf: "application/pdf",
  json: "application/json",
  zip: "application/zip",
};

export function languagePath(slug: string): string {
  return `/languages/${slug}`;
}

export function absoluteUrl(origin: string, path: string): string {
  return `${origin.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
}

export function buildBreadcrumbJsonLd(origin: string, items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(origin, item.path),
    })),
  };
}

/** schema.org Dataset for a published language. Throws if the language has no dataset. */
export function buildDatasetJsonLd(language: CatalogLanguage, site: JsonLdSite, description: string) {
  const dataset = language.dataset;
  if (!dataset) throw new Error(`Language ${language.slug} has no dataset`);
  const organization = { "@type": "Organization", name: site.name, url: site.url };
  const creator = site.creatorName ? { "@type": "Person", name: site.creatorName } : organization;
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: `${dataset.entryCount.toLocaleString("en-US")} most common ${language.englishName} words`,
    description,
    url: absoluteUrl(site.url, languagePath(language.slug)),
    version: dataset.version,
    license: dataset.license.url ?? dataset.license.name,
    inLanguage: language.bcp47,
    isAccessibleForFree: true,
    dateModified: dataset.lastUpdated,
    ...(dataset.publishedAt ? { datePublished: dataset.publishedAt } : {}),
    creator,
    publisher: organization,
    distribution: dataset.downloads.map((file) => ({
      "@type": "DataDownload",
      name: file.fileName,
      encodingFormat: MIME[file.format],
      contentUrl: absoluteUrl(site.url, file.href),
      contentSize: `${file.bytes} B`,
    })),
  };
}
