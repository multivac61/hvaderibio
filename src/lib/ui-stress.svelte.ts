import type { ProgrammeEntry } from "#lib/programme.js";
import type { Movie } from "#lib/schemas.js";
import { SvelteDate } from "svelte/reactivity";

export const stress_modes = ["demo", "worst", "empty", "one", "many"] as const;
export type StressMode = (typeof stress_modes)[number];
export const ui_stress = $state<{ mode: StressMode }>({ mode: "demo" });

const titles = [
  "Ævintýri litla refaskyttunnar á norðurhveli jarðar: Langferðin heim 🎬✨",
  "Vísindaskáldsögukvikmyndaheimurinn",
  "Á",
  "🎥🌌🍿",
  "",
];

export function stress_entries(entries: readonly ProgrammeEntry[]): ProgrammeEntry[] {
  return entries.map((entry, index) => ({
    ...entry,
    title: titles[index % titles.length],
    poster_id: index === 4 ? -1 : entry.id,
  }));
}

export function many_entries(entries: readonly ProgrammeEntry[]): ProgrammeEntry[] {
  if (entries.length === 0) return [];
  return Array.from({ length: 1000 }, (_, index) => {
    const entry = entries[index % entries.length];
    return { ...entry, id: -index - 1, poster_id: entry.id, title: `${entry.title} ${index + 1}` };
  });
}

export function stress_time(times: readonly string[]): Date {
  const first = times.find((time) => !Number.isNaN(Date.parse(time)));
  return first ? new SvelteDate(`${first.slice(0, 10)}T09:00:00Z`) : new SvelteDate();
}

export function stress_movie(movie: Movie): Movie {
  return {
    ...movie,
    title: titles[0],
    description:
      "Myndin fylgir fjölskyldu sem ferðast um landið á kvikmyndahátíðinni. ".repeat(8) +
      "Á leiðinni kynnast þau ólíkum bíómenningarhefðum og nýjum vinum. 🎬✨",
    genres: ["Vísindaskáldsaga", "🎭 Ævintýri"],
    showtimes_by_day: Object.fromEntries(
      Object.entries(movie.showtimes_by_day).map(([day, cinemas]) => [
        day,
        Object.fromEntries(
          Object.entries(cinemas).map(([cinema, showtimes]) => [
            cinema,
            showtimes.map((showtime, index) => ({
              ...showtime,
              hall: index === 0 ? "Stóri salur kvikmyndahússins í miðbæ Reykjavíkur" : index === 1 ? "🎬" : "",
            })),
          ])
        ),
      ])
    ),
  };
}
