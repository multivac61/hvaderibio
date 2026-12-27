// Gregorian Easter, following the US Naval Observatory algorithm.
// https://aa.usno.navy.mil/faq/easter
function easter_sunday(year: number) {
  const century = Math.floor(year / 100);
  const cycle = year % 19;
  const correction = Math.floor((century - 17) / 25);
  let moon = (century - Math.floor(century / 4) - Math.floor((century - correction) / 3) + 19 * cycle + 15) % 30;
  if (moon === 29 || (moon === 28 && cycle > 10)) moon--;
  const weekday = (year + Math.floor(year / 4) + moon + 2 - century + Math.floor(century / 4)) % 7;
  return Date.UTC(year, 2, 28 + moon - weekday);
}

// Greetings decorate an empty programme. They never determine opening hours.
export function holiday(date: string) {
  const day = date.slice(5);
  if (["12-24", "12-25", "12-26"].includes(day)) return "christmas";
  if (day === "12-31" || day === "01-01") return "new-year";
  const days_from_easter = (Date.parse(date) - easter_sunday(Number(date.slice(0, 4)))) / 86_400_000;
  if (days_from_easter >= -3 && days_from_easter <= 1) return "easter";
  return null;
}
