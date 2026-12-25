import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  retries: 0,
  use: { baseURL: "http://localhost:3123", trace: "off" },
  projects: [
    { name: "android-360", use: { ...devices["Pixel 7"], viewport: { width: 360, height: 740 } } },
    { name: "safari-360", use: { ...devices["iPhone 13"], viewport: { width: 360, height: 740 } } },
  ],
  webServer: {
    command: "npm run build && npm run start -- -p 3123",
    url: "http://localhost:3123",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: { ANTHROPIC_API_KEY: "", KUMUSTA_STORE: "memory" },
  },
});
