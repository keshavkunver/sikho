# Deployment

Sikho is a fully static Next.js site. It needs no database, no environment
secrets, and no server runtime beyond what Vercel provides for static output.

## Vercel

1. Import the repository. The framework preset is Next.js.
2. Build command: `npm run build` (the default). It first runs the data
   pipeline, which validates every dataset and generates downloads, then
   `next build`.
3. Environment variables:
   - `NEXT_PUBLIC_SITE_URL`: the canonical origin, for example
     `https://sikho.example`. Used for canonical URLs, the sitemap, and Open
     Graph. Without it the site falls back to `http://localhost:3005`.
   - Do **not** set `SIKHO_INCLUDE_FIXTURES` in production. Fixtures are also
     blocked automatically when `VERCEL_ENV=production`.
4. Deploy. After the first production build, run
   `npm run verify:no-fixtures` locally against a production build, or add it
   to CI after `npm run build`.

Preview deployments (`VERCEL_ENV=preview`) show only real data unless you set
`SIKHO_INCLUDE_FIXTURES=1` on purpose.

## Other hosts

Any host that runs `next start` works (Node 20.9 or newer). Build with
`npm run build`, then `npm start`. Static export is not configured; downloads
are ordinary files under `public/downloads/`.

## Before each release

```
npm run check            # lint, typecheck, unit tests
npm run build            # data pipeline + production build
npm run verify:no-fixtures
npm run test:e2e         # builds and serves two sites, runs Playwright
```

## Configuration to fill in

Edit `src/config/site.ts`: `githubUrl`, `correctionsEmail`, and `creator`
(name and links). Nothing is invented: when a value is null the related
section or link is hidden, and the corrections page says plainly that the
channel is not configured yet.
