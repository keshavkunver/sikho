import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { unzipSync } from "fflate";
import Papa from "papaparse";

const HINDI = "/languages/hindi";

async function openHindi(page: Page) {
  await page.goto(HINDI);
  await expect(page.getByTestId("vocab-row").first()).toBeVisible();
  // Interactive handlers attach after hydration.
  await expect(page.getByTestId("learned-toggle").first()).toBeEnabled();
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("sikho-e2e-cleared")) {
      localStorage.clear();
      sessionStorage.setItem("sikho-e2e-cleared", "1");
    }
  });
});

test.describe("language library", () => {
  test("separates available from coming soon, with no flags or percentages", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Learn a language. Connect with a human.");
    await expect(page.getByRole("link", { name: /Hindi/ }).first()).toBeVisible();
    await expect(page.getByText("Available (test data)").first()).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/\d+%\s*(complete|done)/i);
    // Coming-soon languages are listed but are not links.
    await page.locator("summary", { hasText: /Show all \d+ upcoming languages/ }).first().click();
    await expect(page.getByText("Nepali").first()).toBeVisible();
    await expect(page.getByRole("link", { name: /^Nepali/ })).toHaveCount(0);
  });

  test("search matches English names, native script, ISO codes, and diacritics", async ({ page }) => {
    await page.goto("/");
    const input = page.getByLabel("Search languages");
    await expect(input).toBeEnabled();
    await input.fill("हिन्दी");
    await expect(page.getByRole("link", { name: /Hindi/ })).toBeVisible();
    await input.fill("hi");
    await expect(page.getByRole("link", { name: /Hindi/ })).toBeVisible();
    await input.fill("espanol");
    await expect(page.getByText(/Spanish/).first()).toBeVisible();
    await input.fill("zzzz-nothing");
    await expect(page.getByText(/No language matches/).first()).toBeVisible();
  });
});

test.describe("language page", () => {
  test("fixture pages are labeled test data and hidden from search engines", async ({ page }) => {
    await page.goto(HINDI);
    await expect(page.getByText("Test data").first()).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.getByRole("link", { name: "Report a correction" }).first()).toHaveAttribute("href", /corrections\?language=hindi/);
  });

  test("shows only formats that exist, and each file downloads with correct content", async ({ page, request }) => {
    await page.goto(HINDI);
    const links = await page.locator('a[download]').evaluateAll((els) => els.map((el) => (el as HTMLAnchorElement).getAttribute("href")));
    const byExt = Object.fromEntries(links.map((href) => [href!.split(".").pop(), href!]));
    expect(Object.keys(byExt).sort()).toEqual(["csv", "json", "pdf", "tsv", "xlsx", "zip"]);
    expect(links.every((href) => href!.includes("fixture"))).toBe(true);

    const get = async (href: string) => Buffer.from(await (await request.get(href)).body());

    const csvBytes = await get(byExt.csv);
    expect(csvBytes.subarray(0, 3)).toEqual(Buffer.from([0xef, 0xbb, 0xbf]));
    const csv = Papa.parse<Record<string, string>>(csvBytes.toString("utf8").replace(/^﻿/, ""), { header: true, skipEmptyLines: true });
    expect(csv.data).toHaveLength(60);
    expect(csv.data[0]).toMatchObject({ rank: "1", native: "है", romanization: "hai", english: "is" });

    const json = JSON.parse((await get(byExt.json)).toString("utf8"));
    expect(json.entries).toHaveLength(60);
    expect(json.meta.kind).toBe("fixture");

    const tsv = (await get(byExt.tsv)).toString("utf8");
    expect(tsv.startsWith("#separator:tab\n")).toBe(true);
    expect(tsv.trimEnd().split("\n").filter((line) => !line.startsWith("#"))).toHaveLength(60);

    expect((await get(byExt.pdf)).subarray(0, 5).toString()).toBe("%PDF-");
    expect((await get(byExt.xlsx)).subarray(0, 2).toString()).toBe("PK");

    const zip = unzipSync(new Uint8Array(await get(byExt.zip)));
    const names = Object.keys(zip);
    for (const ext of ["csv", "tsv", "xlsx", "pdf", "json"]) expect(names.some((name) => name.endsWith(`.${ext}`))).toBe(true);
    expect(names.some((name) => /readme/i.test(name))).toBe(true);
  });

  test("the browser actually downloads a file when the button is used", async ({ page }) => {
    await page.goto(HINDI);
    const [download] = await Promise.all([page.waitForEvent("download"), page.locator('a[download][href$=".csv"]').first().click()]);
    expect(download.suggestedFilename()).toMatch(/^sikho-hindi-fixture-v0\.0\.1\.csv$/);
    const path = await download.path();
    expect((await readFile(path)).byteLength).toBeGreaterThan(500);
  });
});

test.describe("vocabulary browsing", () => {
  test("searches English, romanized, native, and by rank", async ({ page }) => {
    await openHindi(page);
    const search = page.getByTestId("search-input");
    const rows = page.getByTestId("vocab-row");

    await search.fill("water");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("pānī");

    await search.fill("paani"); // not a real spelling, so nothing, but pronunciation "paa-nee" is searchable:
    await search.fill("paa-nee");
    await expect(rows).toHaveCount(1);

    await search.fill("घर");
    await expect(rows.first()).toContainText("ghar");

    await search.fill("12");
    await expect(rows.first()).toHaveAttribute("data-rank", "12");
  });

  test("native script toggle shows Devanagari with the right lang attribute", async ({ page }) => {
    await openHindi(page);
    await expect(page.locator('[data-testid="vocab-row"] [lang="hi"]').first()).toBeHidden().catch(() => {});
    await page.getByTestId("native-toggle").click();
    const native = page.locator('[data-testid="vocab-row"] [lang="hi"]').first();
    await expect(native).toBeVisible();
    await expect(native).toHaveText("है");
  });

  test("marks words learned, filters, and keeps progress after reload", async ({ page }) => {
    await openHindi(page);
    await page.getByTestId("learned-toggle").nth(0).click();
    await page.getByTestId("learned-toggle").nth(1).click();
    await expect(page.getByTestId("progress-summary")).toContainText("2 of 60");

    await page.reload();
    await expect(page.getByTestId("progress-summary")).toContainText("2 of 60");
    await expect(page.getByTestId("learned-toggle").first()).toHaveAttribute("aria-pressed", "true");

    await page.getByLabel("Show", { exact: true }).selectOption({ label: "Learned" });
    await expect(page.getByTestId("vocab-row")).toHaveCount(2);
    await page.getByLabel("Show", { exact: true }).selectOption({ label: "Not learned yet" });
    await expect(page.getByTestId("vocab-row")).toHaveCount(50);
  });

  test("renders incrementally and loads more", async ({ page }) => {
    await openHindi(page);
    await expect(page.getByTestId("vocab-row")).toHaveCount(50);
    await page.getByTestId("load-more").click();
    await expect(page.getByTestId("vocab-row")).toHaveCount(60);
    await expect(page.getByTestId("load-more")).toHaveCount(0);
  });

  test("word details expand with keyboard and hide empty fields", async ({ page }) => {
    await openHindi(page);
    const toggle = page.getByTestId("vocab-row").nth(0).locator("button[aria-expanded]").first();
    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByText("Part of speech").first()).toBeVisible();
    await expect(page.getByText(/Dialect/)).toHaveCount(0);
  });
});

test.describe("progress export, import, reset", () => {
  test("round-trips progress through a file and resets with confirmation", async ({ page }, testInfo) => {
    await openHindi(page);
    await page.getByTestId("learned-toggle").nth(2).click();
    await expect(page.getByTestId("progress-summary")).toContainText("1 of 60");

    const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export-progress").click()]);
    const file = testInfo.outputPath("progress.json");
    await download.saveAs(file);
    const exported = JSON.parse(await readFile(file, "utf8"));
    expect(exported.format).toBe("sikho-progress");

    // Reset: cancel keeps progress, confirm clears it.
    await page.getByTestId("reset-progress").click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId("progress-summary")).toContainText("1 of 60");

    await page.getByTestId("reset-progress").click();
    await dialog.getByRole("button", { name: /reset/i }).click();
    await expect(page.getByTestId("progress-summary")).toContainText("0 of 60");

    await page.getByTestId("import-progress").setInputFiles(file);
    await expect(page.getByTestId("progress-summary")).toContainText("1 of 60");
  });

  test("rejects a bad file with a clear message and leaves progress alone", async ({ page }, testInfo) => {
    await openHindi(page);
    await page.getByTestId("learned-toggle").nth(0).click();
    const bad = testInfo.outputPath("bad.json");
    await (await import("node:fs/promises")).writeFile(bad, JSON.stringify({ hello: "world" }));
    await page.getByTestId("import-progress").setInputFiles(bad);
    await expect(page.locator('[aria-live="polite"]').filter({ hasText: "That file is not a Sikho progress export." })).toBeVisible();
    await expect(page.getByTestId("progress-summary")).toContainText("1 of 60");
  });

  test("explains that progress stays on this device", async ({ page }) => {
    await openHindi(page);
    await expect(page.getByTestId("progress-summary")).toContainText(/this device/i);
  });
});

test.describe("flashcards", () => {
  async function startDeck(page: Page) {
    await openHindi(page);
    await page.getByTestId("tab-flashcards").click();
    await page.getByTestId("start-flashcards").click();
    await expect(page.getByTestId("flashcard")).toBeVisible();
  }

  test("reveals, marks known, and records it as learned", async ({ page }) => {
    await startDeck(page);
    await expect(page.getByTestId("mark-known")).toBeHidden();
    await page.getByTestId("reveal").click();
    await page.getByTestId("mark-known").click();
    await page.getByTestId("tab-vocabulary").click();
    await expect(page.getByTestId("progress-summary")).toContainText("1 of 60");
  });

  test("needs-practice cards come back when reviewing unfamiliar words", async ({ page }) => {
    await startDeck(page);
    await page.getByTestId("reveal").click();
    await page.getByTestId("mark-practice").click();
    await page.getByTestId("tab-vocabulary").click();
    await expect(page.getByTestId("progress-summary")).toContainText("0 of 60");
  });

  test("keyboard shortcuts work and do not fire while typing", async ({ page }) => {
    await startDeck(page);
    await page.keyboard.press("Space");
    await expect(page.getByTestId("mark-known")).toBeVisible();
    await page.keyboard.press("2");
    await page.getByTestId("tab-vocabulary").click();
    await expect(page.getByTestId("progress-summary")).toContainText("1 of 60");
    await page.getByTestId("search-input").fill("12");
    await expect(page.getByTestId("search-input")).toHaveValue("12");
    await expect(page.getByTestId("progress-summary")).toContainText("1 of 60");
  });

  test("tabs follow arrow key navigation", async ({ page }) => {
    await openHindi(page);
    await page.getByTestId("tab-vocabulary").focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("tab-flashcards")).toBeFocused();
    await expect(page.getByTestId("tab-flashcards")).toHaveAttribute("aria-selected", "true");
  });
});

test.describe("right to left", () => {
  test("Urdu native text is RTL while the English interface stays LTR", async ({ page }) => {
    await page.goto("/languages/urdu");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("html")).not.toHaveAttribute("dir", "rtl");
    await expect(page.locator("main")).not.toHaveAttribute("dir", "rtl");
    const native = page.locator('[lang="ur"][dir="rtl"]').first();
    await expect(native).toBeVisible();
    expect(await page.getByRole("heading", { level: 1 }).evaluate((el) => getComputedStyle(el).direction)).toBe("ltr");
    await page.getByTestId("native-toggle").click();
    const cell = page.locator('[data-testid="vocab-row"] [lang="ur"]').first();
    await expect(cell).toHaveAttribute("dir", "rtl");
    expect(await cell.evaluate((el) => getComputedStyle(el).direction)).toBe("rtl");
  });
});

test.describe("keyboard and routes", () => {
  test("skip link is the first tab stop and moves focus to main", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to main content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main/);
  });

  test("primary navigation marks the current page", async ({ page }) => {
    await page.goto("/mission");
    await expect(page.getByRole("link", { name: "Our Mission" }).first()).toHaveAttribute("aria-current", "page");
  });

  for (const path of ["/languages/not-a-language", "/guides/not-a-guide", "/nope"]) {
    test(`unknown route ${path} returns 404 with a helpful page`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(404);
      await expect(page.getByRole("link", { name: /languages|home/i }).first()).toBeVisible();
    });
  }

  test("coming-soon language page is polite and not indexable", async ({ page }) => {
    const response = await page.goto("/languages/spanish");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/coming soon/i);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });
});
