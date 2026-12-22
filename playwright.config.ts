import { defineConfig, devices } from "@playwright/test";

const PORT = 4173;
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [["html", { open: "never" }], ["github"]] : "list",
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // Lets a machine without Playwright's own Chromium use an installed Chrome.
        launchOptions: { executablePath: process.env.CHROME_PATH },
      },
    },
  ],
  webServer: {
    // Plain `vite` dev server. Every Google and YouTube call is mocked per test
    // via page.route(), so tests never touch the real APIs.
    command: `pnpm exec vite --port ${PORT} --host 127.0.0.1 --strictPort`,
    url: BASE_URL,
    // Google sign-in is mocked too, but the app won't start it without an id.
    env: { VITE_GOOGLE_CLIENT_ID: "test-client-id" },
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
