"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="page-container py-20">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="mt-2 text-4xl font-semibold">That did not work</h1>
      <p className="reading-width mt-4 text-lg text-taupe-strong">An unexpected error stopped this page from loading. Please try again.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={() => reset()} className="btn btn-primary">
          Try again
        </button>
        <Link href="/" className="btn">
          Go to the home page
        </Link>
      </div>
    </div>
  );
}
