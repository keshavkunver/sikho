import type { DownloadFormat } from "@/lib/data/catalog-types";

export interface GuideStep {
  title: string;
  /** One string per paragraph. */
  body: string[];
  note?: string;
}

export interface Guide {
  slug: string;
  title: string;
  description: string;
  intro: string[];
  whatYouNeed: string[];
  steps: GuideStep[];
  troubleshooting: Array<{ problem: string; fix: string }>;
  /** Formats this guide uses. Rendered as example links only when a language is published. */
  downloadFormats: DownloadFormat[];
  /** Present when the guide depends on a third-party app or service. */
  thirdParty?: { name: string; disclosure: string };
  /** Official documentation the steps were checked against. */
  verifiedAgainst?: Array<{ label: string; url: string; checked: string; note?: string }>;
  /** Steps or details we could not verify. Rendered as a visible callout. */
  unverified?: string[];
  /** Reserved for accessible figures with alt text. Unused: no screenshots exist yet. */
  figures?: Array<{ src: string; alt: string; caption?: string }>;
  related?: string[];
}

export const THIRD_PARTY_COMMON =
  "Sikho is not affiliated with this service. It has its own fees, limits and terms, which can change at any time. Check the official site for the current details.";
