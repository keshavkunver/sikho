import { Download } from "lucide-react";
import { FORMAT_LABELS, FORMAT_ORDER, type DownloadFile } from "@/lib/data/catalog-types";

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Lists only the formats actually generated for this dataset, ZIP first. */
export function DownloadPanel({ downloads, languageName }: { downloads: DownloadFile[]; languageName: string }) {
  const sorted = FORMAT_ORDER.flatMap((format) => downloads.filter((file) => file.format === format));
  const zip = sorted.find((file) => file.format === "zip");
  const others = sorted.filter((file) => file.format !== "zip");
  if (sorted.length === 0) return null;

  return (
    <section aria-labelledby="download-heading" className="surface p-6 sm:p-8">
      <h2 id="download-heading" className="text-2xl font-semibold">
        Download the {languageName} vocabulary
      </h2>
      <p className="mt-2 max-w-xl text-taupe-strong">Free, with no account. Take the whole list with you.</p>
      {zip ? (
        <a href={zip.href} download={zip.fileName} className="btn btn-primary mt-5">
          <Download aria-hidden="true" size={18} />
          Download everything
          <span className="font-normal opacity-90">({formatBytes(zip.bytes)})</span>
        </a>
      ) : null}
      {others.length > 0 ? (
        <ul className="mt-6 divide-y divide-sand border-y border-sand">
          {others.map((file) => (
            <li key={file.format} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
              <div className="min-w-0">
                <p className="font-semibold text-ink">{FORMAT_LABELS[file.format].label}</p>
                <p className="text-sm text-taupe-strong">{FORMAT_LABELS[file.format].description}</p>
              </div>
              <a
                href={file.href}
                download={file.fileName}
                className="link inline-flex min-h-11 items-center font-semibold"
                aria-label={`Download ${FORMAT_LABELS[file.format].label} for ${languageName}`}
              >
                Download ({formatBytes(file.bytes)})
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
