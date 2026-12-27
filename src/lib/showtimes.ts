import type { Showtime } from "#lib/schemas.js";
import { reykjavik_date_after } from "#lib/reykjavik.js";

// Late at night keep the evening's later showtimes listed rather than none.
const LATEST_TODAY_CUTOFF_HOUR = 21;

// The scraper emits UTC ISO timestamps, which sort in Reykjavik wall-clock
// order. Compute the selected date once, since scrape buckets go stale at midnight.
export const visible_time_filter = (selected_day: string, now: Date) => {
  const date = reykjavik_date_after(now, Number(selected_day));
  const hour = selected_day === "0" ? Math.min(LATEST_TODAY_CUTOFF_HOUR, now.getUTCHours()) : 0;
  const start = `${date}T${String(hour).padStart(2, "0")}`;

  return (time: string) => {
    const utc = time.endsWith("Z") ? time : new Date(time).toISOString();
    return utc.startsWith(date) && utc >= start;
  };
};

/** Drop repeated listings of the same screening (same time and ticket link). */
export const unique_showtimes = (showtimes: readonly Showtime[]) => {
  const seen = new Set<string>();
  return showtimes.filter(({ time, purchase_url }) => {
    const key = `${time}-${purchase_url}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};
