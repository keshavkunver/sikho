import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="page-container py-20">
      <p className="eyebrow">404</p>
      <h1 className="mt-2 text-4xl font-semibold">We could not find that page</h1>
      <p className="reading-width mt-4 text-lg text-taupe-strong">
        The link may be old, or the language may not be in the library yet. Here are two good places to start.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/languages" className="btn btn-primary">
          Browse languages
        </Link>
        <Link href="/" className="btn">
          Go to the home page
        </Link>
      </div>
    </div>
  );
}
