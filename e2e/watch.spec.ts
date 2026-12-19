import { expect, test } from "@playwright/test";
import { mockPlayer, mockYouTube, sampleData, signIn } from "./mocks";

test.describe("Watching", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
    await mockPlayer(page);
    await mockYouTube(page, sampleData());
  });

  test("plays in the embedded player and covers the end screen", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Fresh upload" }).click();

    await expect(page).toHaveURL(/\/watch\/vid-new$/);
    const player = page.getByTestId("fake-player");
    await expect(player).toHaveAttribute("data-video-id", "vid-new");
    await expect(player).toHaveAttribute("data-host", "https://www.youtube-nocookie.com");
    await expect(player).toHaveAttribute("data-rel", "0");
    await expect(page.getByRole("heading", { name: "Fresh upload" })).toBeVisible();

    await page.evaluate(() =>
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).__ytPlayer.opts.events.onStateChange({ data: 0 })
    );
    await expect(page.getByTestId("player-cover")).toBeVisible();

    await page.getByTestId("player-cover").getByRole("link", { name: "Back to feed" }).click();
    await expect(page.getByTestId("caught-up")).toBeVisible();
    await expect(page.getByText("Fresh upload")).toHaveCount(0);
  });

  test("opens a video directly by its link", async ({ page }) => {
    await page.goto("/watch/vid-beta");
    await expect(page.getByRole("heading", { name: "Beta long video" })).toBeVisible();
    await expect(page.getByText("Description of Beta long video")).toBeVisible();
  });
});
