import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/demo-e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : 2,
  reporter: "list",
  outputDir: "artifacts/demo-playwright",
  use: {
    baseURL: "http://127.0.0.1:3403",
    browserName: "chromium",
    channel: "chrome",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    viewport: { width: 1440, height: 1000 },
  },
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3403",
    url: "http://127.0.0.1:3403/demo",
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
