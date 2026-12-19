import { expect, test } from "@playwright/test";
import { mockYouTube, sampleData, signIn, waitForSavedCache } from "./mocks";

test.describe("Feed", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("lists recent uploads newest first, hides Shorts and live, then ends", async ({ page }) => {
    await mockYouTube(page, sampleData());
    await page.goto("/");

    const cards = page.getByTestId("video-card");
    await expect(page.getByTestId("caught-up")).toBeVisible();
    await expect(cards).toHaveCount(3);
    await expect(cards.nth(0)).toContainText("Fresh upload");
    await expect(cards.nth(1)).toContainText("Two minute video");
    await expect(cards.nth(2)).toContainText("Beta long video");

    await expect(page.getByText("Quick short")).toHaveCount(0);
    await expect(page.getByText("Live right now")).toHaveCount(0);
    await expect(page.getByText("Old video")).toHaveCount(0);
    await expect(page.getByText("2 videos were hidden")).toBeVisible();
  });

  test("filters change what's shown", async ({ page }) => {
    await mockYouTube(page, sampleData());
    await page.goto("/settings");

    await page.getByLabel("Hide Shorts").click();
    await page.getByLabel("Minimum length (minutes)").fill("5");
    await page.getByRole("checkbox", { name: "Beta Channel" }).click();

    await page.getByRole("navigation").getByRole("link", { name: "Feed" }).click();
    await expect(page.getByTestId("caught-up")).toBeVisible();
    const cards = page.getByTestId("video-card");
    // Shorts are now shown, but the 5 minute minimum hides them again,
    // and Beta Channel is excluded entirely.
    await expect(cards).toHaveCount(1);
    await expect(cards.first()).toContainText("Fresh upload");
  });

  test("a longer window shows older videos", async ({ page }) => {
    await mockYouTube(page, sampleData());
    await page.goto("/settings");
    await page.getByRole("button", { name: "14 days" }).click();
    await page.getByRole("navigation").getByRole("link", { name: "Feed" }).click();

    await expect(page.getByText("Old video")).toBeVisible();
    await expect(page.getByTestId("caught-up")).toContainText("last 14 days");
  });

  test("marking a video watched hides it", async ({ page }) => {
    await mockYouTube(page, sampleData());
    await page.goto("/");
    const card = page.getByTestId("video-card").filter({ hasText: "Fresh upload" });
    await card.hover();
    await card.getByRole("button", { name: "mark as watched" }).click();
    await expect(page.getByText("Fresh upload")).toHaveCount(0);
  });

  test("reuses cached results on reload instead of spending quota", async ({ page }) => {
    const calls = await mockYouTube(page, sampleData());
    await page.goto("/");
    await expect(page.getByTestId("caught-up")).toBeVisible();
    await waitForSavedCache(page, "uploads");
    const before = { ...calls };

    await page.reload();
    await expect(page.getByTestId("caught-up")).toBeVisible();
    expect(calls).toEqual(before);
  });

  test("explains when the daily API quota has run out", async ({ page }) => {
    await mockYouTube(page, { ...sampleData(), failWith: "quotaExceeded" });
    await page.goto("/");
    await expect(page.getByRole("alert")).toContainText("daily quota");
  });
});
