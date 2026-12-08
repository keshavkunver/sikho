# sikho

Learn a language. Connect with a human.

Sikho (from the Hindi सीखो, "learn") is a free, open vocabulary library: the
2,000 most frequently used words in each supported language, for English
speakers. No accounts, no subscriptions, no ads. Every published collection is
available to download in full.

This is an independent educational project and an open-data initiative.

## Status

The product is built and tested, but **no real vocabulary dataset is published
yet**. Hindi, Nepali, Punjabi, and Bangla are first in line. Until a dataset
passes the publication checks, its language shows "Coming soon". The 60-word
Hindi and 20-word Urdu files in `data/fixtures/` are hand-written test data for
building the interface. They are never included in production builds.
See [CHECKLIST.md](CHECKLIST.md) for what is done and what is pending.

## Quick start

```bash
npm install
npm run dev          # http://localhost:3005 (real data only: every language is "coming soon")
SIKHO_INCLUDE_FIXTURES=1 npm run dev   # adds the Hindi and Urdu test fixtures
```

Node 20.9 or newer.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Builds data, then starts the dev server on port 3005 |
| `npm run build` | Validates data, generates downloads, builds the site |
| `npm run check` | Lint, typecheck, and unit tests |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | End-to-end and accessibility tests (Playwright) |
| `npm run data:validate` | Validate the registry and datasets (`-- --fixtures` to include fixtures) |
| `npm run data:import` | Import a CSV or JSON dataset (see DATASETS.md) |
| `npm run data:schemas` | Regenerate the JSON Schemas in `schemas/` |
| `npm run verify:no-fixtures` | Fail if any fixture data is in the build output |

## How it fits together

Static JSON in `data/` is validated with Zod and turned into a catalog,
per-language entries, and every download format by one pipeline. Pages are
statically generated. Learning progress lives in the browser's localStorage.
Read [docs/architecture.md](docs/architecture.md).

- Add a language or dataset: [DATASETS.md](DATASETS.md)
- Deploy: [docs/deployment.md](docs/deployment.md)

## Licenses

The website code is MIT licensed. Vocabulary datasets are licensed separately.
Each dataset states its own license, sources, and attribution in its metadata,
and in every download. Sikho does not claim ownership of third-party data.
Bundled Noto fonts (used for PDFs) are under the SIL Open Font License; see
`assets/fonts/OFL.txt`.

Built for human connection. Free for everyone.
