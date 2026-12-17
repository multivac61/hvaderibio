import { readdirSync } from "node:fs";
import { devices, expect, test } from "@playwright/test";

test("desktop: a loaded trailer cover appears without a fade", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ ...devices["Desktop Safari"], baseURL });
  const page = await context.newPage();
  const stand_in = readdirSync("static").find((file) => file.endsWith(".webp"))!;
  await page.route("https://img.youtube.com/**", (route) => route.fulfill({ path: `static/${stand_in}`, contentType: "image/webp" }));

  await page.goto("/movie/verity");
  const thumbnail = page.getByRole("link", { name: "Spila stiklu" }).filter({ visible: true }).locator("img");
  await expect(thumbnail).toHaveCSS("opacity", "1");
  await expect(thumbnail).toHaveCSS("transition-duration", "0s");
  await context.close();
});
