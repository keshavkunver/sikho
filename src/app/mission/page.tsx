import type { Metadata } from "next";
import Link from "next/link";
import {
  missionBuilding,
  missionClosing,
  missionOpening,
  missionPromise,
  missionPullQuote,
  missionTitle,
} from "@/content/mission";

const description = "Why Sikho exists: a few words in someone's language can change how a conversation feels.";

export const metadata: Metadata = {
  title: "Our mission",
  description,
  alternates: { canonical: "/mission" },
  openGraph: { title: "Our mission | Sikho", description, url: "/mission", type: "article" },
};

export default function MissionPage() {
  return (
    <article className="page-container py-12 sm:py-20">
      <div className="reading-width mx-auto">
        <p className="eyebrow">Our mission</p>
        <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">{missionTitle}</h1>

        <div className="mt-10 space-y-7 font-serif text-xl leading-9">
          {missionOpening.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <p className="text-2xl font-semibold">{missionBuilding}</p>
          <p>{missionPromise}</p>
        </div>

        <blockquote className="my-14 border-l-4 border-terracotta-strong pl-6 sm:pl-8">
          <p className="font-serif text-2xl font-semibold leading-snug sm:text-3xl">{missionPullQuote}</p>
        </blockquote>

        <p className="font-serif text-2xl font-semibold">{missionClosing}</p>

        <p className="mt-16 text-base">
          <Link href="/languages" className="link inline-flex min-h-11 items-center">
            Browse the languages
          </Link>
        </p>
      </div>
    </article>
  );
}
