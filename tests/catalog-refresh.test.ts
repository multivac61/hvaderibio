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

  test("rejects an empty today even if later days have showtimes", () => {
    const { showtimes } = parse_listings([parseHTML("").document, listing("2026-12-17")]);
    expect(() => assert_listing_dates(showtimes, now)).toThrow(/Today's listing has no showtimes/);
  });
});
