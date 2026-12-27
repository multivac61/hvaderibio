import { expect, test } from "vitest";
import { holiday } from "../src/lib/holiday";

test("Christmas and New Year have separate greetings", () => {
  expect(holiday("2026-12-23")).toBeNull();
  for (const day of [24, 25, 26]) expect(holiday(`2026-12-${day}`)).toBe("christmas");
  expect(holiday("2026-12-27")).toBeNull();
  expect(holiday("2026-12-31")).toBe("new-year");
  expect(holiday("2027-01-01")).toBe("new-year");
  expect(holiday("2027-01-02")).toBeNull();
});

test("Easter follows the year from Maundy Thursday through Easter Monday", () => {
  expect(holiday("2026-04-01")).toBeNull();
  for (const day of [2, 3, 4, 5, 6]) expect(holiday(`2026-04-0${day}`)).toBe("easter");
  expect(holiday("2026-04-07")).toBeNull();
  expect(holiday("2027-03-28")).toBe("easter");
  expect(holiday("2027-04-05")).toBeNull();
  expect(holiday("2024-04-01")).toBe("easter");
});
