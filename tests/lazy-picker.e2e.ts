import { devices, expect, test } from "@playwright/test";

test.use({ viewport: { width: 1280, height: 800 }, userAgent: devices["Desktop Chrome"].userAgent });

test("hover fetches the picker before it is opened", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-10-03T09:00:00Z"));
  const scripts: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.endsWith(".js")) scripts.push(request.url());
  });
  await page.goto("/");
  await page.waitForLoadState("networkidle");

  const initial = new Set(scripts);
  const pill = page.locator("#select-cinemas-desktop");
  await pill.hover();
  await expect.poll(() => scripts.filter((url) => !initial.has(url)).length).toBeGreaterThan(0);

  await pill.click();
  await expect(page.locator(".programme-panel")).toBeVisible();
});
