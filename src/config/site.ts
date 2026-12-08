/**
 * Site-wide configuration. Everything a maintainer might want to change
 * without touching components lives here or in the sibling config files.
 */
export const siteConfig = {
  name: "sikho",
  /** Canonical origin, no trailing slash. Set NEXT_PUBLIC_SITE_URL in production. */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3005").replace(/\/$/, ""),
  tagline: "Learn a language. Connect with a human.",
  description:
    "The most frequently used words in languages around the world. Learn online, download them, or bring them into your favorite learning tools. Always free.",
  /** Set to the public repository URL when it exists. Null hides every GitHub link. */
  githubUrl: null as string | null,
  /** Where corrections go. Null falls back to the GitHub issues link, then to the form-free instructions page. */
  correctionsEmail: null as string | null,
  /** Creator details. Name and links are intentionally configurable; nothing here is invented. */
  creator: {
    name: null as string | null,
    links: [] as Array<{ label: string; href: string }>,
  },
  /** Code license is separate from dataset licenses, which live in each dataset's metadata. */
  codeLicense: "MIT",
} as const;
