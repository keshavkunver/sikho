import { expect, test } from "@playwright/test";

// These run against a real production build (no fixtures flag, no fixture files).

test("homepage has no fixture banner and no available languages yet", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Learn a language. Connect with a human.");
  await expect(page.getByText(/Development build/)).toHaveCount(0);
  await expect(page.getByText(/test data/i)).toHaveCount(0);
  await expect(page.getByText("Available", { exact: true })).toHaveCount(0);
});

test("fixture languages are plain coming-soon pages with no vocabulary or downloads", async ({ page }) => {
  const response = await page.goto("/languages/hindi");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/coming soon/i);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.getByTestId("vocab-row")).toHaveCount(0);
  await expect(page.locator("a[download]")).toHaveCount(0);
});

// Note: `next start` serves public/ from disk, and the fixture build that runs
// after this one writes its downloads there, so probing /downloads/ over HTTP
// here would be testing the harness. The real exclusion checks are
// `verify:no-fixtures` (run by serve.mjs right after the production build) and
// the assertions above that this build links to no downloads.

test("sitemap lists no language pages until one is published", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain("/mission");
  expect(xml).not.toMatch(/\/languages\/[a-z-]+/);
});

test("open data page is honest when nothing is published", async ({ page }) => {
  await page.goto("/open-data");
  await expect(page.getByText(/first collections are being curated/i)).toBeVisible();
  await expect(page.locator('a[href^="/downloads/"]')).toHaveCount(0);
});

test("robots.txt points at the sitemap", async ({ request }) => {
  expect(await (await request.get("/robots.txt")).text()).toMatch(/sitemap:/i);
});
