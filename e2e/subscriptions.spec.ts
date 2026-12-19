import { expect, test } from "@playwright/test";
import { hoursAgo, mockYouTube, sampleData, signIn, type FakeYouTube } from "./mocks";

const DAY = 24;

/** The sample channels plus two that have gone quiet. */
function data(): FakeYouTube {
  const base = sampleData();
  const gamma = { id: "UCgamma", title: "Gamma Channel" };
  const delta = { id: "UCdelta", title: "Delta Channel" };
  return {
    channels: [...base.channels, gamma, delta],
    videos: [
      ...base.videos,
      { id: "vid-gamma", title: "Gamma's last video", publishedAt: hoursAgo(400 * DAY), channelId: gamma.id, channelTitle: gamma.title },
      { id: "vid-delta", title: "Delta's last video", publishedAt: hoursAgo(200 * DAY), channelId: delta.id, channelTitle: delta.title },
    ],
  };
}

test.describe("Subscriptions", () => {
  test("lists channels with the quietest first", async ({ page }) => {
    await signIn(page);
    await mockYouTube(page, data());
    await page.goto("/subscriptions");

    const rows = page.getByTestId("subscription-row");
    await expect(rows).toHaveCount(4);
    await expect(rows.nth(0)).toContainText("Gamma Channel");
    await expect(rows.nth(1)).toContainText("Delta Channel");
    await expect(rows.nth(0)).toContainText("Uploaded last year");
  });

  test("asks for permission before it can unsubscribe", async ({ page }) => {
    await signIn(page);
    await mockYouTube(page, data());
    await page.goto("/subscriptions");

    await page.getByRole("checkbox", { name: "Gamma Channel" }).click();
    await expect(page.getByRole("button", { name: "Allow unsubscribing" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Unsubscribe from/ })).toHaveCount(0);
  });

  test("unsubscribes from the selected channels", async ({ page }) => {
    await signIn(page, { canManage: true });
    const calls = await mockYouTube(page, data());
    await page.goto("/subscriptions");

    await expect(page.getByTestId("subscription-row").first()).toContainText("Uploaded");
    await page.getByRole("button", { name: "No uploads in 6 months" }).click();
    await expect(page.getByText("2 selected")).toBeVisible();

    await page.getByRole("button", { name: "Unsubscribe from 2 channels" }).click();
    await expect(page.getByRole("status")).toContainText("Unsubscribed from 2 channels");
    await expect(page.getByTestId("subscription-row")).toHaveCount(2);
    expect(calls.unsubscribed.sort()).toEqual(["sub-UCdelta", "sub-UCgamma"]);
  });
});
