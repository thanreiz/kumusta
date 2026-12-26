import { defineConfig, devices } from "@playwright/test";

// Each phone gets its own address, so the two together stay under the per-address limits.
const from = (address: string) => ({ extraHTTPHeaders: { "x-real-ip": address } });

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  retries: 0,
  use: { baseURL: "http://localhost:3123", trace: "off" },
  projects: [
    { name: "android-360", use: { ...devices["Pixel 7"], viewport: { width: 360, height: 740 }, ...from("10.0.0.1") } },
    { name: "safari-360", use: { ...devices["iPhone 13"], viewport: { width: 360, height: 740 }, ...from("10.0.0.2") } },
  ],
  webServer: {
    command: "npm run build && npm run start -- -p 3123",
    url: "http://localhost:3123",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: { ANTHROPIC_API_KEY: "", KUMUSTA_STORE: "memory" },
  },
});
