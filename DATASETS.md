# Datasets: how Sikho's word lists are made

Everything on the site (language pages, the learner, every download) is generated from plain JSON files in `data/`. Adding a language is a data change, not a code change.

## The pieces

| File | What it is |
| --- | --- |
| `data/languages.json` | The registry: every language Sikho knows about, published or not. Edited by hand. |
| `data/datasets/<languageId>.json` | A real dataset: metadata plus ranked entries. Production only. |
| `data/fixtures/<languageId>.json` | Hand-written demo data for development. Never shipped. |
| `schemas/*.schema.json` | JSON Schemas for editors, generated from the Zod schemas with `npm run data:schemas`. |
| `src/generated/`, `public/downloads/`, `reports/` | Build output. Gitignored and wiped on every build. |

The source of truth for shapes is `src/lib/schema/language.ts` and `src/lib/schema/dataset.ts`.

## Add a language, step by step

1. **Registry entry.** Add (or find) the language in `data/languages.json`. Keep `status` at `planned` or `in-curation` until the data is truly ready. The first script listed is the one the dataset uses, and `direction` must match it.
2. **Prepare your word list** as CSV or JSON (see "Import" below) and a small meta file describing the dataset.
3. **Import:**
   ```
   npm run data:import -- --language hindi --input words.csv --meta meta.json
   ```
   This writes `data/datasets/hindi.json` (kind `production`, validation status `draft`) and prints every problem it finds.
4. **Validate** as often as you like: `npm run data:validate`.
5. **Review.** Raise entry `validation` levels as people check them, name reviewers in `meta.validation.reviewers`, then set `meta.validation.status` to `validated` and fill `meta.publishedAt`.
6. **Publish.** Set the registry `status` to `published`. The build then enforces the publication gate (below). If the gate fails, the build fails.
7. **Build:** `npm run data:build` (runs automatically before `dev` and `build`). Read `reports/quality-<id>.md` for the summary.

## Dataset file shape

```
{ "schemaVersion": 1, "meta": { ... }, "entries": [ ... ] }
```

Meta fields (all required unless noted):

- `languageId`, `kind` (`production` or `fixture`), `title`, `variant` (or null), `script` (`code` like `Deva`, plus `name`), `direction`.
- `version` (semantic: bump the major version if ids change meaning), `publishedAt` (date or null), `lastUpdated`, `targetEntryCount`.
- `corpus`: `name`, `type` (`subtitles`, `web`, `news`, `books`, `spoken`, `social`, `mixed`, `none`), `description`, `url`.
- `methodology`: `ranking`, `tokenization`, `lemmatization`.
- `translationSources`, `romanizationSystem` (`name`, `description`), `pronunciationGuide`.
- `license`: `id` (SPDX), `name`, `url`, `attribution`.
- `sources`: each with an `id`, `title`, `url`, `license`, `attribution`, and `usedFor` (any of `frequency`, `translation`, `romanization`, `pronunciation`, `examples`, `review`).
- `validation`: `status` (`draft`, `in-review`, `validated`), `reviewers`, `notes`.

Entry fields: `id`, `rank`, `native`, `romanization`, `pronunciation`, `translation`, `alternativeTranslations`, `partOfSpeech`, `lemma`, `usageNotes`, `register`, `dialect`, `example`, `sources` (ids from `meta.sources`), `validation`.

### Ids

An entry id is stable forever: learners' saved progress is keyed by it. Use a lowercase slug such as `hin-0001`. Never reuse an id for a different word. Do not renumber ids when ranks change.

### Validation levels

From weakest to strongest: `unreviewed`, `machine-checked`, `reviewed`, `native-speaker-verified`. Publication needs every entry at `reviewed` or better. Example sentences are shown and exported only when `validated` is true.

## The publication gate

A language is live only when the registry says `published` and its production dataset passes every rule:

1. Entry count equals `targetEntryCount` exactly.
2. `meta.validation.status` is `validated`.
3. At least one named reviewer.
4. `meta.publishedAt` is set.
5. At least one source with `usedFor` including `frequency`.
6. `corpus.type` is not `none`.
7. Every entry is `reviewed` or better.
8. Every entry cites at least one source.

Other checks (duplicate ids, exact duplicate entries, placeholder translations such as TODO or TBD, rank gaps or duplicates, unknown source ids, direction and script mismatches with the registry) apply to every dataset.

What fails the build:

- Any registry error, unreadable file, or schema error.
- Any structural dataset error, in any dataset.
- A registry entry marked `published` whose dataset is missing or fails the gate.
- Any fixture showing up when `VERCEL_ENV=production`.

A production dataset that only fails the gate, for a language not yet marked `published`, is treated as work in progress: it shows as a warning, its quality report is written, and the language stays "coming soon".

## Import CLI

```
npm run data:import -- --language <id> --input <file.csv|file.json> --meta <meta.json> [--out <path>] [--generate-ids <prefix>]
```

- **CSV** columns match the CSV export: `rank, native, romanization, pronunciation, english, alternative_meanings, part_of_speech, lemma, register, dialect, usage_notes, example_native, example_romanization, example_english, entry_id`. Three optional extra columns: `sources` (source ids separated by `;`), `validation` (a level), and `example_validated` (`true` or `false`). A UTF-8 byte-order mark is fine. Unknown columns are ignored with a warning.
- **JSON** is an array of entries (or an object with an `entries` array, so a whole dataset file also works).
- **Meta file** is the dataset `meta` object. `languageId` comes from `--language`. `kind` defaults to `production` and `validation` to a draft with no reviewers, unless the meta file says otherwise.

The importer never invents anything. Missing `rank`, `native`, `romanization`, `pronunciation`, or `english` is an error for that row, and a row with errors is not written. Missing optional cells become null or empty. An entry with no `sources` cell keeps an empty list (so it will fail the gate until you cite one), no `validation` cell means `unreviewed`, and an example is hidden unless `example_validated` says it was checked.

Ids are never guessed. If a file has no `entry_id` column, you can opt in with `--generate-ids hin`, which gives each row `hin-<rank padded to 4 digits>` (for example `hin-0007`). Use this only for the first import of a list; after that, ids come from the dataset file and must not change.

## Fixtures and why production excludes them

Fixtures are tiny hand-written lists (Hindi, Urdu) that let us build and test the interface before real data exists. They are not frequency lists and have never been reviewed.

- They live in `data/fixtures/`, separate from `data/datasets/`, and are not even read unless requested: `npm run data:build -- --fixtures` or `SIKHO_INCLUDE_FIXTURES=1`.
- `VERCEL_ENV=production` overrides both, so a leaked flag cannot add them to a live deploy.
- Every build deletes `src/generated`, `public/downloads`, and `reports` first, so a fixture build cannot leave files behind.
- Fixture download names contain `fixture` (for example `sikho-hindi-fixture-v0.0.1.csv`), and their README, XLSX, and PDF carry a warning notice.
- After a production build, run `npm run verify:no-fixtures`. It scans `src/generated`, `public/downloads`, and `.next` for fixture markers (kind `fixture`, file names with `fixture`, the `-fx-` id marker, fixture titles) and exits 1 if it finds any.

## Licenses

- Prefer permissive data licenses (CC0, CC BY, CC BY-SA, public domain). Record each source's license and required attribution in `meta.sources`.
- Never claim third-party data as ours. If a word list, corpus, or translation comes from someone else, it must be listed as a source with its license, and the dataset license must be compatible with it.
- Every download bundle states the dataset license and attribution (`README.txt` and `LICENSE-DATA.txt` in the ZIP, an About sheet in the XLSX, the PDF cover).
- The data license and the website code license are separate. The data files say so.
- The PDF embeds Noto fonts under the SIL Open Font License 1.1. The license text lives in `assets/fonts/OFL.txt` and is copied into the ZIP as `FONTS-OFL.txt`.

## Download formats and verification status

Each format is built from the same dataset by `src/lib/downloads/`. Files are named `sikho-<slug>-v<version>.<ext>`, and the bundle is `sikho-<slug>-v<version>-all.zip`.

| Format | Built with | Verified by automated tests | Verified in a real app |
| --- | --- | --- | --- |
| CSV | `tabular.ts` | Parses back with papaparse to exactly the dataset rows, UTF-8 BOM present, formula-injection guard leaves real words alone | UNVERIFIED (see below) |
| TSV | `tabular.ts` | Header lines and row count, native text round-trips byte-exactly | UNVERIFIED in Anki (see below) |
| XLSX | exceljs | Re-read with exceljs, rows and About sheet match | UNVERIFIED (see below) |
| PDF | pdfkit, Noto fonts | Valid `%PDF` file, multi-page, byte-identical across builds, glyph coverage check throws on missing glyphs | Rasterized with `pdftoppm` and read: Hindi (Devanagari) and Urdu (right-to-left Arabic script) render correctly |
| JSON | `JSON.stringify` | Equals the full canonical dataset | n/a |
| ZIP | fflate | Contents listed with `unzipSync`, members match the individual files | n/a |

Real-app check: Numbers, Microsoft Excel, and Anki are installed on the development Mac. On the most recent attempt, Numbers launched with the fixture CSV but no document window appeared in the non-interactive session and scripted access timed out, so no on-screen result could be read. Nothing was verified in Numbers, Excel, or Anki, and we do not claim those apps work. The Anki TSV header lines (`#separator`, `#columns`, `#guid column`, `#tags column`) follow Anki's documented text-import headers for version 2.1.54 and later, but that is from documentation, not a test. Before announcing any of these, open each file by hand and record the result here.

PDF notes: Arabic-script text uses the `rtla` font feature and a Naskh font, not Nastaliq. The build refuses to produce a PDF for a script with no embedded font, and fails if any character has no glyph, rather than printing blank boxes. Supported scripts: Devanagari, Arabic, Gurmukhi, Bengali. To add one, put a regular and bold font in `assets/fonts` (with its license in `OFL.txt` or beside it) and add a row to `SCRIPT_FONTS` in `src/lib/downloads/pdf.ts`.

## Why there is no Anki APKG

Sikho offers a flashcard TSV, not a `.apkg` deck. An APKG is a zipped SQLite collection that must exactly match Anki's internal schema, and we have no tested pipeline for creating or verifying one. We do not show download formats we have not verified, so APKG is left out until we can import one into Anki and check it. The TSV carries Anki's import headers, a stable guid column, and tags, so it should import as a deck in Anki 2.1.54 or newer. That has not been tested in Anki yet.

## Quality report

`reports/quality-<languageId>.md` (and `quality-<languageId>-fixture.md` for fixtures) is rewritten every build. It lists target against actual entry count, entries per validation level, coverage of pronunciation, part of speech, alternatives, usage notes, and examples, all errors and warnings, and the publication gate result with the reasons for any failure.

## Command reference

| Command | What it does |
| --- | --- |
| `npm run data:validate [-- --fixtures]` | Checks the registry and all datasets, prints a table, exits 1 on errors. Writes nothing. |
| `npm run data:build [-- --fixtures]` | Validates, then cleans and writes catalog, learner entries, downloads, and reports. |
| `npm run data:import -- ...` | Imports a CSV or JSON list into a dataset file. |
| `npm run data:schemas` | Regenerates `schemas/*.schema.json` after a schema change. |
| `npm run verify:no-fixtures` | Fails if any fixture trace is in build output. Run after a production build. |
