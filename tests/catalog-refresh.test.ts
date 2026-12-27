import { describe, expect, test } from "vitest";
import { parseHTML } from "linkedom";
import { assert_listing_dates } from "../src/lib/catalog-refresh";
import { parse_listings } from "../src/lib/parse";

const listing = (date: string) =>
  parseHTML(`<a class="movie_title" href="/mynd/?id=1">Film</a>
    <a class="st-showtime-link" href="https://tickets.example/1" data-movie-id="1"
       data-cinema="Bíó Paradís" data-showtime="${date} 20:00:00">20:00</a>`).document;

describe("listing dates", () => {
  const now = new Date("2026-12-16T08:00:00Z");

  test("accepts the expected days", () => {
    const { showtimes } = parse_listings([listing("2026-12-16"), listing("2026-12-17")]);
    expect(() => assert_listing_dates(showtimes, now)).not.toThrow();
  });

  test("rejects a stale today and a skipped tomorrow", () => {
    const { showtimes } = parse_listings([listing("2026-12-15"), listing("2026-12-18")]);
    expect(() => assert_listing_dates(showtimes, now)).toThrow(/dagur=0.*2026-12-15.*2026-12-16/);
  });

  const closed = (day: number, extra = "") =>
    parseHTML(
      `<div id="daypicker"><li class="active"><a href="?dagur=${day}"><div class="date">${16 + day}.Des</div></a></li></div>${extra}`
    ).document;

  test("accepts a closed today and retains tomorrow", () => {
    const pages = [closed(0), listing("2026-12-17")];
    const { showtimes } = parse_listings(pages);
    expect(() => assert_listing_dates(showtimes, now, pages)).not.toThrow();
    expect(showtimes.get(1)?.[1]).toBeDefined();
  });

  test("requires a matching programme for every day before publishing an empty catalog", () => {
    const pages = [0, 1, 2, 3].map((day) => closed(day));
    expect(() => assert_listing_dates(new Map(), now, pages)).not.toThrow();
    pages[2] = closed(1);
    expect(() => assert_listing_dates(new Map(), now, pages)).toThrow(/dagur=2/);
  });

  test("rejects stale pages and unparsed screenings", () => {
    const pages = [closed(0, '<a class="st-showtime-link"></a>'), listing("2026-12-17")];
    const { showtimes } = parse_listings(pages);
    expect(() => assert_listing_dates(showtimes, now, pages)).toThrow(/dagur=0/);
    expect(() => assert_listing_dates(showtimes, new Date("2026-12-15"), [closed(0)])).toThrow(/dagur=0/);
  });

  test("rejects an empty today even if later days have showtimes", () => {
    const { showtimes } = parse_listings([parseHTML("").document, listing("2026-12-17")]);
    expect(() => assert_listing_dates(showtimes, now)).toThrow(/Cannot verify empty listing/);
  });
});
