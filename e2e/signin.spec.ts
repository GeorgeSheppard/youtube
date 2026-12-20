import { expect, test } from "@playwright/test";
import { mockPlayer, mockYouTube, sampleData, signIn } from "./mocks";

test("shows the sign-in screen when signed out", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Search" })).toHaveCount(0);
});

test("a new tab shares the sign-in, and signing out applies to every tab", async ({ page, context }) => {
  await signIn(page);
  await mockYouTube(page, sampleData());
  await page.goto("/");
  await expect(page.getByTestId("caught-up")).toBeVisible();

  // A second tab, as if opened with "Open in new tab". No token is planted here.
  const tab = await context.newPage();
  await mockPlayer(tab);
  await mockYouTube(tab, sampleData());
  await tab.goto("/watch/vid-new");
  await expect(tab.getByRole("heading", { name: "Fresh upload" })).toBeVisible();
  await expect(tab.getByRole("button", { name: "Sign in with Google" })).toHaveCount(0);

  await tab.getByRole("button", { name: "sign out" }).click();
  await expect(tab.getByRole("button", { name: "Sign in with Google" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeVisible();
});
