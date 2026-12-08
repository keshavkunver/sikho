import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Callout } from "@/components/content/Callout";
import { Steps } from "@/components/content/Steps";
import { Troubleshooting } from "@/components/content/Troubleshooting";
import { getGuide, guides } from "@/content/guides";
import { getLanguages } from "@/lib/data/catalog";
import { FORMAT_LABELS } from "@/lib/data/catalog-types";

export const dynamicParams = false;

export function generateStaticParams() {
  return guides.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) return {};
  const path = `/guides/${guide.slug}`;
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: path },
    openGraph: { title: `${guide.title} | Sikho`, description: guide.description, url: path, type: "article" },
  };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) notFound();

  const published = (await getLanguages()).filter((l) => l.availability === "published" && l.dataset);
  const example = published[0];
  const exampleLinks = example
    ? guide.downloadFormats.flatMap((f) => {
        const file = example.dataset!.downloads.find((d) => d.format === f);
        return file ? [{ format: f, href: file.href }] : [];
      })
    : [];
  const related = (guide.related ?? []).flatMap((s) => {
    const g = getGuide(s);
    return g ? [g] : [];
  });

  return (
    <article className="page-container py-12 sm:py-16">
      <div className="reading-width">
        <p className="eyebrow">
          <Link href="/guides">Guides</Link>
        </p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">{guide.title}</h1>
        <div className="prose-sikho mt-6">
          {guide.intro.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>

        {guide.thirdParty ? (
          <div className="mt-6">
            <Callout title={`About ${guide.thirdParty.name}`}>{guide.thirdParty.disclosure}</Callout>
          </div>
        ) : null}

        <section aria-labelledby="need" className="mt-10">
          <h2 id="need" className="text-2xl font-semibold">
            What you need
          </h2>
          <ul className="prose-sikho mt-3">
            {guide.whatYouNeed.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="downloads" className="mt-10">
          <h2 id="downloads" className="text-2xl font-semibold">
            Which download to use
          </h2>
          <p className="mt-3">
            This guide uses: {guide.downloadFormats.map((f) => FORMAT_LABELS[f].label).join(", ")}.
          </p>
          {exampleLinks.length > 0 && example ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {exampleLinks.map((l) => (
                <li key={l.format}>
                  <a className="btn" href={l.href} download>
                    {FORMAT_LABELS[l.format].label} ({example.englishName})
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3">
              Downloads appear on each language page once a collection is published. Browse the <Link className="link" href="/languages">languages</Link>.
            </p>
          )}
        </section>

        <section aria-labelledby="steps" className="mt-10">
          <h2 id="steps" className="text-2xl font-semibold">
            Steps
          </h2>
          <div className="mt-4">
            <Steps steps={guide.steps} />
          </div>
        </section>

        {guide.unverified && guide.unverified.length > 0 ? (
          <section aria-labelledby="unverified" className="mt-10">
            <h2 id="unverified" className="text-2xl font-semibold">
              What we could not check
            </h2>
            <div className="mt-4 space-y-3">
              {guide.unverified.map((u) => (
                <Callout key={u} tone="warning" title="We could not verify this step against current official documentation">
                  {u}
                </Callout>
              ))}
            </div>
          </section>
        ) : null}

        <section aria-labelledby="trouble" className="mt-10">
          <h2 id="trouble" className="text-2xl font-semibold">
            Troubleshooting
          </h2>
          <div className="mt-4">
            <Troubleshooting items={guide.troubleshooting} />
          </div>
        </section>

        {guide.verifiedAgainst && guide.verifiedAgainst.length > 0 ? (
          <section aria-labelledby="sources" className="mt-10">
            <h2 id="sources" className="text-2xl font-semibold">
              Checked against
            </h2>
            <ul className="prose-sikho mt-3">
              {guide.verifiedAgainst.map((v) => (
                <li key={v.url}>
                  <a href={v.url} rel="noopener noreferrer">
                    {v.label}
                  </a>
                  , checked {v.checked}.{v.note ? ` ${v.note}` : ""}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-taupe-strong">Apps change. If a screen looks different, follow the official help page above.</p>
          </section>
        ) : null}

        {related.length > 0 ? (
          <section aria-labelledby="related" className="mt-10">
            <h2 id="related" className="text-2xl font-semibold">
              Keep going
            </h2>
            <ul className="prose-sikho mt-3">
              {related.map((g) => (
                <li key={g.slug}>
                  <Link href={`/guides/${g.slug}`}>{g.title}</Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </article>
  );
}
