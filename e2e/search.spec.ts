import { expect, test } from "@playwright/test";
import { mockYouTube, sampleData, signIn, waitForSavedCache } from "./mocks";

test.describe("Search", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("shows results in rank order and counts the search", async ({ page }) => {
    const calls = await mockYouTube(page, {
      ...sampleData(),
      searchResults: ["vid-beta", "vid-short", "vid-new"],
    });
    await page.goto("/search");
    await expect(page.getByTestId("search-allowance")).toContainText("10 of 10");

    await page.getByLabel("search").fill("cats");
    await page.getByRole("button", { name: "Search" }).click();

    const results = page.getByTestId("search-result");
    await expect(results).toHaveCount(2); // the Short is filtered out
    await expect(results.nth(0)).toContainText("Beta long video");
    await expect(results.nth(1)).toContainText("Fresh upload");
    await expect(page.getByTestId("search-allowance")).toContainText("9 of 10");
    expect(calls.search).toBe(1);
    await waitForSavedCache(page, "search");

    // Searching for the same thing again comes from the cache.
    await page.goto("/search?q=cats");
    await expect(results).toHaveCount(2);
    await expect(page.getByTestId("search-allowance")).toContainText("9 of 10");
    expect(calls.search).toBe(1);
  });

  test("stops searching once the daily limit is used", async ({ page }) => {
    const calls = await mockYouTube(page, { ...sampleData(), searchResults: ["vid-new"] });
    await page.goto("/settings");
    await page.getByLabel("Searches per day").fill("1");

    await page.goto("/search?q=first");
    await expect(page.getByTestId("search-result")).toHaveCount(1);
    await expect(page.getByTestId("search-allowance")).toContainText("0 of 1");

    await page.goto("/search?q=second");
    await expect(page.getByRole("alert")).toContainText("used all of today's searches");
    expect(calls.search).toBe(1);
  });
});
