# Sikho

Workspace rules: [../AGENTS.md](../AGENTS.md). Read them first. These paths
resolve from this file's directory. If this is a standalone clone and the
parent file is absent, report the missing context and continue.

Free, open vocabulary library: the 2,000 most frequent words per language, for
English speakers. Next.js 16 (App Router), TypeScript strict, Tailwind v4,
static JSON datasets, no database, no accounts. Dev port **3005**.

- Setup, scripts, deploy: [README.md](README.md).
- Adding a language or dataset: [DATASETS.md](DATASETS.md).
- Structure and contracts: [docs/architecture.md](docs/architecture.md).
- Current state: [docs/ai/CURRENT_PLAN.md](docs/ai/CURRENT_PLAN.md).

Project rules:

- Never fabricate vocabulary, translations, ranks, or citations. Fixtures
  (`data/fixtures/`) are labeled test data and must never reach production.
- A language is "published" only when its dataset passes the publication gate
  (`src/lib/data/validate.ts`). The build fails otherwise.
- No pricing, accounts, ads, email gates, or AI features. Core vocabulary stays
  independent of any future monetization.
- Copy: friendly and plain, no em dashes, lowercase `sikho` wordmark.
- Do not list a download format unless it is generated and verified.
- Client components must not import zod or server modules.
- Run `npm run check`, `npm run test:e2e`, and a production build before handoff.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
