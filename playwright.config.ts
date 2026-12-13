import { defineConfig, devices } from "@playwright/test";

const port = process.env.PLAYWRIGHT_PORT ?? "4173";

// Browser tests for layout rules that only show up in a real engine. They run
// against the production build of whatever is in static/movies.json; CI copies
// tests/fixtures/movies.json there first.
export default defineConfig({
  testDir: "tests",
  testMatch: "*.e2e.ts",
  forbidOnly: !!process.env.CI,
  // CI's WebKit draws a few frames a second, and a test that times motion can
  // still lose a race there that it never loses on a laptop. A retry gets it
  // through; the report still marks it flaky, and its trace is kept.
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  // On CI, a failing test keeps its trace, uploaded by the workflow.
  use: { baseURL: `http://localhost:${port}`, trace: process.env.CI ? "retain-on-failure" : "off" },
  projects: [{ name: "iphone", use: { ...devices["iPhone 15"] } }],
  webServer: {
    command: `npm run build && npm run preview -- --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // The prerendered home page lists the programme as of the build; match
    // the fixture's day so it has posters to list.
    env: { PRERENDER_TIME: "2026-10-03T09:00:00Z" },
  },
});
