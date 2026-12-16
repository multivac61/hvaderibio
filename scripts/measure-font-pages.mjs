import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const label = process.argv[2];
const port = process.argv[3] ?? "4397";
const outDir = join("/tmp", `hvaderibio-${label}`);
await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: chromium.executablePath() });
const results = [];

for (const [name, route, viewport] of [
  ["home-mobile", "/", { width: 390, height: 844 }],
  ["home-desktop", "/", { width: 1280, height: 900 }],
  ["about-mobile", "/um", { width: 390, height: 844 }],
  ["about-desktop", "/um", { width: 1280, height: 900 }],
  ["movie-mobile", "/movie/18822", { width: 390, height: 844 }],
  ["movie-desktop", "/movie/18822", { width: 1280, height: 900 }],
  ["trailer-mobile", "/movie/coyote-vs-acme/trailer", { width: 390, height: 844 }],
  ["trailer-desktop", "/movie/coyote-vs-acme/trailer", { width: 1280, height: 900 }],
]) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion: "reduce", serviceWorkers: "block" });
  const page = await context.newPage();
  if (process.env.PERF_THUMBNAIL_FIXTURE) {
    await page.route("https://img.youtube.com/**", (route) =>
      route.fulfill({ path: process.env.PERF_THUMBNAIL_FIXTURE, contentType: "image/jpeg" })
    );
  }
  await page.addInitScript(() => {
    const RealDate = Date;
    const fixed = new RealDate("2026-10-03T09:00:00Z").getTime();
    globalThis.Date = class extends RealDate {
      constructor(...args) {
        super(...(args.length ? args : [fixed]));
      }
      static now() {
        return fixed;
      }
    };
  });
  const fonts = new Map();
  page.on("response", (response) => {
    const url = new URL(response.url());
    if (url.pathname.endsWith(".woff2") && response.ok()) fonts.set(response.url(), response);
  });
  await page.goto(`http://127.0.0.1:${port}${route}`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(outDir, `${name}.png`), fullPage: true, animations: "disabled" });
  const files = await Promise.all(
    [...fonts]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(async ([address, response]) => {
        const url = new URL(address);
        const firstParty = url.origin === `http://127.0.0.1:${port}`;
        return {
          path: firstParty ? url.pathname : address,
          bytes: (await response.body()).length,
          firstParty,
        };
      })
  );
  results.push({ name, route, fonts: files, totalBytes: files.reduce((sum, file) => sum + file.bytes, 0) });
  await context.close();
}
await browser.close();
await writeFile(join(outDir, "font-by-page.json"), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
