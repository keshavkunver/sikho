import type { Metadata } from "next";
import { Lora, Plus_Jakarta_Sans } from "next/font/google";
import { FixtureBanner } from "@/components/fixture-banner";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { siteConfig } from "@/config/site";
import { getCatalog } from "@/lib/data/catalog";
import "./globals.css";

/*
 * Fonts: only the two brand faces load site-wide. Native-script faces (Noto
 * Devanagari, Gurmukhi, Bengali, Naskh, Nastaliq) load on language pages only,
 * see src/components/native-fonts.ts. Other scripts use the CSS fallback stack.
 */
const lora = Lora({ subsets: ["latin", "latin-ext"], display: "swap", variable: "--font-lora" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin", "latin-ext"], display: "swap", variable: "--font-jakarta" });

/*
 * No site-wide canonical here: a canonical set in the root layout would point
 * every page without its own `alternates.canonical` at one URL. Each page sets
 * its own.
 */
export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: `sikho | ${siteConfig.tagline}`, template: "%s | sikho" },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    title: `sikho | ${siteConfig.tagline}`,
    description: siteConfig.description,
    url: "/",
    locale: "en",
  },
  twitter: { card: "summary", title: `sikho | ${siteConfig.tagline}`, description: siteConfig.description },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const { includesFixtures } = getCatalog();
  return (
    <html lang="en" className={`${lora.variable} ${jakarta.variable}`}>
      <body className="flex min-h-screen flex-col">
        <a
          href="#main-content"
          className="sr-only-focusable z-50 rounded bg-terracotta-strong px-4 py-3 font-semibold text-white focus:fixed focus:left-4 focus:top-4"
        >
          Skip to main content
        </a>
        {includesFixtures ? <FixtureBanner /> : null}
        <SiteHeader />
        <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
