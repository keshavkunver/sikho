import type { Metadata } from "next";
import { Suspense } from "react";
import { CorrectionsBody } from "@/components/content/CorrectionsBody";
import { CorrectionsGuide } from "@/components/content/CorrectionsGuide";
import { siteConfig } from "@/config/site";

const description = "Found a wrong translation, romanization or ranking? Here is how to report a correction to Sikho.";

export const metadata: Metadata = {
  title: "Report a correction",
  description,
  alternates: { canonical: "/corrections" },
  openGraph: { title: "Report a correction | Sikho", description, url: "/corrections", type: "website" },
};

export default function CorrectionsPage() {
  return (
    <div className="page-container py-12 sm:py-16">
      <div className="reading-width">
        <p className="eyebrow">Corrections</p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Report a correction</h1>
        <div className="prose-sikho mt-6">
          <p>Thank you for helping. Word lists get better when people who speak the language check them.</p>
          <h2>What to include</h2>
          <ul>
            <li>The language.</li>
            <li>The rank or the word itself.</li>
            <li>What is wrong, for example a translation, romanization, pronunciation or note.</li>
            <li>Your suggested fix.</li>
            <li>How you know, such as a dictionary, or that you speak the language.</li>
          </ul>
        </div>

        <div className="mt-8">
          <Suspense fallback={<CorrectionsBody email={siteConfig.correctionsEmail} githubUrl={siteConfig.githubUrl} language="" word="" />}>
            <CorrectionsGuide email={siteConfig.correctionsEmail} githubUrl={siteConfig.githubUrl} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
