import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const movies = JSON.parse(readFileSync(new URL("./fixtures/movies.json", import.meta.url), "utf8")) as {
  id: number;
  trailer_url?: string;
}[];

test("phone: scrolling a poster into view starts its trailer cover", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-10-03T09:00:00Z"));
  const requested: string[] = [];
  await page.route("https://img.youtube.com/**", (route) => {
    requested.push(route.request().url());
    return route.fulfill({ status: 200, contentType: "image/jpeg", body: "" });
  });

  await page.goto("/");
  const poster = page.locator("a[data-movie-id]").last();
  // Resolve the ID from the fixture so this stays valid if the programme order changes.
  const poster_id = await poster.getAttribute("data-movie-id");
  const trailer = movies.find(({ id }) => String(id) === poster_id)?.trailer_url?.match(/[?&]v=([^&]+)/)?.[1];
  expect(trailer).toBeTruthy();
  const cover = `https://img.youtube.com/vi/${trailer}/hqdefault.jpg`;

  await expect(poster).not.toBeInViewport();
  expect(requested).not.toContain(cover);
  await poster.scrollIntoViewIfNeeded();
  await expect.poll(() => requested).toContain(cover);

  await poster.click();
  await expect(page.locator('a[aria-label="Spila stiklu"] img').first()).toHaveAttribute("src", cover);
});

test("desktop: scrolling a poster into view starts its trailer cover", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.clock.setFixedTime(new Date("2026-10-03T09:00:00Z"));
  const requested: string[] = [];
  await page.route("https://img.youtube.com/**", (route) => {
    requested.push(route.request().url());
    return route.fulfill({ status: 200, contentType: "image/jpeg", body: "" });
  });

  await page.goto("/");
  const poster = page.locator("a[data-movie-id]").last();
  const poster_id = await poster.getAttribute("data-movie-id");
  const trailer = movies.find(({ id }) => String(id) === poster_id)?.trailer_url?.match(/[?&]v=([^&]+)/)?.[1];
  expect(trailer).toBeTruthy();
  const cover = `https://img.youtube.com/vi/${trailer}/hqdefault.jpg`;

  await expect(poster).not.toBeInViewport();
  expect(requested).not.toContain(cover);
  await poster.scrollIntoViewIfNeeded();
  await expect.poll(() => requested).toContain(cover);
});
