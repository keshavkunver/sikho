# Sikho: current plan

Owner: Claude Code. MVP is built and verified; remaining work is data and configuration.

## State
- App, pipeline, downloads, learner, editorial pages, SEO, tests, and docs are done. See [CHECKLIST.md](../../CHECKLIST.md) for done vs pending.
- Verified: lint, typecheck, 200 unit tests, 92 Playwright tests (desktop, mobile, production, axe), production build, `verify:no-fixtures`.
- Uncommitted: everything after the scaffold commit.

## Contracts
- Registry `data/languages.json`; datasets `data/datasets/<id>.json`; fixtures `data/fixtures/<id>.json`. Schemas in `src/lib/schema/`.
- Build output (gitignored): `src/generated/`, `public/downloads/`, `reports/`. Fixtures only with `SIKHO_INCLUDE_FIXTURES=1` or `--fixtures`, never on Vercel production.
- Dev port 3005. e2e uses 3405 (fixtures) and 3406 (production) via `tests/e2e/serve.mjs`.

## Gotchas
- `npm run test:e2e` leaves a fixture build in `src/generated` and `public/downloads`. Run `npm run build` before `verify:no-fixtures`.
- `next start` serves `public/` from disk, so never probe `/downloads/` on the e2e production server.
- `cacheComponents` is off on purpose: language routes need `dynamicParams = false` so unknown slugs 404.

## Next
1. Curate and import the Hindi dataset (see DATASETS.md), then Nepali, Punjabi, Bangla.
2. Open each download format in Excel, Numbers, Google Sheets, and Anki by hand and record results in DATASETS.md.
3. Fill in `src/config/site.ts` and `researchReferences`.
