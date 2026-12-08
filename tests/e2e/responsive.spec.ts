import { expect, test } from "@playwright/test";

const PAGES = ["/", "/languages", "/languages/hindi", "/languages/urdu", "/mission", "/creator", "/method", "/open-data", "/corrections", "/guides", "/guides/import-into-anki"];

for (const path of PAGES) {
  test(`${path} has no horizontal scroll at phone width`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
  });
}

test("main controls meet the 44px touch target on a phone", async ({ page }) => {
  await page.goto("/languages/hindi");
  await expect(page.getByTestId("learned-toggle").first()).toBeVisible();
  for (const testId of ["learned-toggle", "native-toggle", "tab-vocabulary", "tab-flashcards", "export-progress"]) {
    const box = await page.getByTestId(testId).first().boundingBox();
    expect(box?.height, testId).toBeGreaterThanOrEqual(43.5);
  }
});

test("small phone (320px) still fits", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ["/", "/languages/hindi"]) {
    await page.goto(path);
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
    expect(scrollWidth, path).toBeLessThanOrEqual(innerWidth);
  }
});
