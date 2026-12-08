import { defineConfig, devices } from "@playwright/test";

// One command builds and serves two sites (see tests/e2e/serve.mjs):
//   3405: fixture build, exercises the learning interface with test data
//   3406: real production build, proves fixtures are excluded
const FIXTURE = "http://localhost:3405";
const PRODUCTION = "http://localhost:3406";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  expect: { timeout: 10_000 },
  use: { trace: "retain-on-failure" },
  projects: [
    { name: "desktop", testMatch: /fixture\.spec\.ts|a11y\.spec\.ts/, use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 }, baseURL: FIXTURE } },
    { name: "mobile", testMatch: /fixture\.spec\.ts|a11y\.spec\.ts|responsive\.spec\.ts/, use: { ...devices["Pixel 7"], baseURL: FIXTURE } },
    { name: "production", testMatch: /production\.spec\.ts/, use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 }, baseURL: PRODUCTION } },
  ],
  webServer: {
    command: "node tests/e2e/serve.mjs",
    url: FIXTURE,
    reuseExistingServer: false,
    timeout: 480_000,
    stdout: "pipe",
  },
});
