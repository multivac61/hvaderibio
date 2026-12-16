import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const port = process.argv[2] ?? "4397";
const browser = await chromium.launch({ headless: true, executablePath: chromium.executablePath() });
const samples = [];
const scripts = new Set();

for (let run = 0; run < 5; run++) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, serviceWorkers: "block" });
  const page = await context.newPage();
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
    globalThis.__lcp = [];
    new PerformanceObserver((list) => globalThis.__lcp.push(...list.getEntries())).observe({
      type: "largest-contentful-paint",
      buffered: true,
    });
  });
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 150,
    downloadThroughput: 1_600_000 / 8,
    uploadThroughput: 750_000 / 8,
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  page.on("response", (response) => {
    const pathname = new URL(response.url()).pathname;
    if (pathname.endsWith(".js")) scripts.add(pathname);
  });
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const data = await page.evaluate(() => ({
    lcp: globalThis.__lcp.at(-1)?.startTime ?? null,
    lcpTag: globalThis.__lcp.at(-1)?.element?.tagName ?? null,
    posters: document.querySelectorAll("a[data-movie-id]").length,
  }));
  samples.push(data);
  await context.close();
}
await browser.close();

const js = await Promise.all(
  [...scripts].sort().map(async (pathname) => {
    const raw = await readFile(join("build", pathname));
    return { path: pathname, raw: raw.length, gzip: gzipSync(raw).length };
  })
);
const lcpValues = samples.map(({ lcp }) => lcp).sort((a, b) => a - b);
console.log(JSON.stringify({ samples, medianLcp: lcpValues[2], initialJsGzip: js.reduce((sum, file) => sum + file.gzip, 0), js }, null, 2));
