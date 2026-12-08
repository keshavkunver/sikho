import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = ["/", "/languages", "/languages/hindi", "/languages/urdu", "/mission", "/creator", "/method", "/open-data", "/corrections", "/guides", "/guides/import-into-anki", "/languages/spanish"];

for (const path of PAGES) {
  test(`${path} has no WCAG A/AA violations`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)).toEqual([]);
  });
}

test("flashcard view has no violations once a card is showing", async ({ page }) => {
  await page.goto("/languages/hindi");
  await expect(page.getByTestId("learned-toggle").first()).toBeEnabled();
  await page.getByTestId("tab-flashcards").click();
  await page.getByTestId("start-flashcards").click();
  await page.getByTestId("reveal").click();
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
});
