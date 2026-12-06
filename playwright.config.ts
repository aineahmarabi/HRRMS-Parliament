import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  workers: 1,
  use: { baseURL: "http://localhost:3100", viewport: { width: 1366, height: 800 } },
  webServer: { command: "npx next start -p 3100", url: "http://localhost:3100/login", reuseExistingServer: true, timeout: 120_000 },
});
