import Link from "next/link";
import { siteConfig } from "@/config/site";

const LINKS = [
  { href: "/creator", label: "Meet the Creator" },
  { href: "/method", label: "The 2,000-Word Method" },
  { href: "/open-data", label: "Open Data" },
  { href: "/corrections", label: "Report a Correction" },
];

const linkClass = "inline-flex min-h-11 items-center text-[0.9375rem] text-ink underline-offset-4 hover:text-terracotta-strong hover:underline";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-sand bg-clay">
      <div className="page-container py-10">
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={linkClass}>
                  {link.label}
                </Link>
              </li>
            ))}
            {siteConfig.githubUrl ? (
              <li>
                <a href={siteConfig.githubUrl} className={linkClass} rel="noopener">
                  GitHub
                </a>
              </li>
            ) : null}
          </ul>
        </nav>
        <p className="mt-6 font-serif text-lg text-ink">Built for human connection. Free for everyone.</p>
        <p className="mt-2 max-w-2xl text-sm text-taupe-strong">
          The website code and the vocabulary datasets have separate licenses. Each dataset states its own terms. See{" "}
          <Link href="/open-data" className="link">
            Open Data
          </Link>
          .
        </p>
      </div>
    </footer>
  );
}
