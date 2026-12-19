import { expect, test } from "@playwright/test";

test("shows the sign-in screen when signed out", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Search" })).toHaveCount(0);
});
