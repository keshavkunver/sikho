# Architecture

Sikho is a static site generated from validated JSON. There is no database, no
auth, and no backend. Learning progress lives in the visitor's browser.

## Layers

```
data/                      Source of truth (hand-edited or imported)
  languages.json           Registry: every language, published or not
  datasets/<id>.json       Production vocabulary (only when curated and verified)
  fixtures/<id>.json       Labeled dev test data, never shipped to production

src/lib/schema/            Zod schemas + TypeScript types (registry, dataset)
src/lib/data/              Pure content logic: validate, resolve availability, report, import
src/lib/downloads/         Pure generators: CSV, TSV, XLSX, PDF, JSON, ZIP, README
scripts/                   CLI wrappers: build-data, validate-data, import-dataset, verify-no-fixtures

src/generated/             Build output (gitignored): catalog.json, entries/<id>.json
public/downloads/          Build output (gitignored): every download file
reports/                   Build output (gitignored): quality report per dataset

src/lib/progress, learn/   Learning logic: storage, transfer, search, filters, flashcards (no React)
src/features/learn/        Learner UI (client components)
src/components/            Site shell, library, download panel, content helpers
src/app/                   Routes (all statically generated)
src/content/               Guides and editorial copy as typed data
src/config/                Site, creator, research references, verified workflows
```

Dependencies point one way: `app` and `components` use `features` and `lib`;
`lib/learn` and `lib/progress` know nothing about React; `lib/data` and
`lib/downloads` know nothing about Next.js.

## Data flow

1. `npm run data:build` (runs before `dev` and `build`) loads the registry and
   every dataset, validates them with Zod and the content checks, and decides
   each language's availability.
2. It writes `catalog.json`, one `entries/<id>.json` per available language,
   and every download file. Every format is generated from the same parsed
   dataset object, so formats cannot drift apart.
3. Next.js reads the generated JSON at build time and statically renders every
   page. Downloads are plain files served from `/downloads/`.

## Availability states

| State | Meaning | Indexed | Linked from library |
|---|---|---|---|
| `published` | Production dataset passed the publication gate | yes | yes |
| `fixture` | Dev test data, only when `SIKHO_INCLUDE_FIXTURES=1` or `--fixtures` | no | yes, with a banner |
| `coming-soon` | Everything else | no (noindex notice page) | muted, not a link |

A registry entry with `status: "published"` whose dataset is missing or fails
the gate is a **build error**, not a silent downgrade.

### Keeping fixtures out of production

- Fixtures live in a separate directory and have `kind: "fixture"`.
- `shouldIncludeFixtures` returns false whenever `VERCEL_ENV=production`.
- `build-data` deletes `src/generated` and `public/downloads` first, so a
  fixture build can never leave files behind for a production build.
- `npm run verify:no-fixtures` scans generated files and `.next` for fixture
  markers after a production build.

## Rendering and routing

Classic static model: `cacheComponents` is off and language routes use
`generateStaticParams` with `dynamicParams = false`, so unknown slugs return
404. Pages read generated JSON, never the network.

## Learning progress

Stored in `localStorage` per language (`sikho:v1:progress:<id>`), keyed by
stable entry id, so progress survives dataset updates. One status per word:
`learned` or `practice`. Export and import use a versioned JSON file with
strict validation. When storage is blocked the UI says so. Initial render is
always empty progress, so server and client markup match.

## Extension points

Future features (situational learning, schedules, etiquette guides,
native-speaker feedback, dialect vocabulary, community contributions) can be
added as new routes and optional dataset fields without changing the core
library. The schema is versioned (`schemaVersion`) and entry ids are stable.
