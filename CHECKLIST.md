# Checklist

Status as of 2026-12-05. "Done" means built and covered by checks that were
actually run (200 unit tests, 92 Playwright tests, lint, typecheck, production
build, `verify:no-fixtures`). Browser-level behavior was also looked at by hand
on desktop and a 375px emulated phone.

## Done

- [x] Next.js 16 app, TypeScript strict, Tailwind v4, Zod, lucide-react, Vitest, Playwright
- [x] Brand design system: palette, Lora and Plus Jakarta Sans, Noto fallbacks, AA contrast tested, reduced motion
- [x] Language registry: 74 languages (41 South Asian, 33 world), full metadata, schema and integrity tests
- [x] Homepage with searchable library, available vs coming-soon states, three ways to use Sikho, mission links
- [x] Language pages: facts, downloads, pronunciation guidance, sources and license, correction link
- [x] Vocabulary browser: search (English, native, romanized, pronunciation, rank), native-script toggle, learned filter, frequency ranges, incremental rendering, expandable word details, responsive card layout
- [x] Flashcards: reveal, direction, known / needs practice, review unfamiliar, ranges, shuffle, keyboard shortcuts
- [x] Local progress with export, import, and confirmed reset; clear "this device only" message; works when storage is blocked
- [x] Downloads generated from the one canonical dataset: CSV, TSV, XLSX, PDF, JSON, ZIP (with README and license). Round-trip tested, PDF glyph coverage checked, Devanagari and Arabic-script text render in PDFs
- [x] Data pipeline: import (CSV/JSON), validation, duplicate / missing translation / rank checks, count checks, publication gate, quality report, JSON Schemas
- [x] Fixtures kept apart and excluded from production (build wipes outputs, refuses under `VERCEL_ENV=production`, `verify:no-fixtures`)
- [x] Pages: mission, creator, 2,000-word method, open data, corrections, 8 guides
- [x] SEO: unique titles and descriptions, Open Graph, canonical URLs, sitemap (published languages only), robots, JSON-LD for published datasets, noindex for fixtures and coming-soon pages
- [x] Tests: registry, schema, duplicates, search, availability, flashcards, persistence, import/export, download accuracy, UTF-8, RTL, responsive (320px and phone), keyboard, axe accessibility, invalid routes, fixture exclusion
- [x] Docs: README, DATASETS.md, architecture, deployment

## Pending

- [ ] **No real dataset is published.** Hindi, Nepali, Punjabi, and Bangla need curated, sourced, reviewed data. Until then every language shows "Coming soon" in production.
- [ ] **Downloads not verified in real apps.** Excel, Numbers, and Anki could not be driven in the non-interactive session. CSV, XLSX, and the Anki TSV are tested by round trip only. Open each by hand before announcing compatibility.
- [ ] **Anki APKG** not offered (no tested generation pipeline).
- [ ] **Guides: some steps are unverified.** Quizlet's help pages blocked automated reading, so its steps rest on search summaries. Dialog labels in Anki, text-encoding handling in Google Sheets, and column-type mapping in Notion are flagged in the guides. Re-check against the live apps.
- [ ] **No screenshots in the guides** (the field exists but is unused).
- [ ] **Configure:** `siteConfig.githubUrl`, `correctionsEmail`, `creator.name` and links, `researchReferences` (verified sources only), `NEXT_PUBLIC_SITE_URL`.
- [ ] **PDF scripts:** only Devanagari, Perso-Arabic (Naskh), Gurmukhi, and Bengali fonts are bundled. Add fonts before publishing other scripts. Urdu PDFs use Naskh, not Nastaliq.
- [ ] **Native fonts on pages** are loaded for Devanagari, Gurmukhi, Bengali, Arabic-script, and Nastaliq only. Add more in `src/components/native-fonts.ts` as languages publish.
- [ ] Open Graph image, a real-device screen reader pass, and a Lighthouse run have not been done.
- [ ] Learner page size has no UI control (stored preference defaults to 50).
- [ ] `PageHeader` and `DefinitionList` content components are unused and could be removed.
- [ ] Not a git commit yet: the repo has only the scaffold's initial commit.
