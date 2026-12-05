<script lang="ts">
  import { CINEMA_DISPLAY_NAMES, CINEMA_URLS } from "#lib/constants.js";
  import { external_link_label, showtime_label } from "#lib/accessible-labels.js";
  import { reykjavik_time } from "#lib/reykjavik.js";
  import type { Showtime } from "#lib/schemas.js";
  import ShowtimeBadges from "#lib/ShowtimeBadges.svelte";

  type Props = {
    cinema: string;
    showtimes: readonly Showtime[];
  };

  const { cinema, showtimes }: Props = $props();
  const cinemaUrl = $derived(CINEMA_URLS[cinema]);
  const cinemaName = $derived(CINEMA_DISPLAY_NAMES[cinema] ?? cinema);

  const badge_count = (s: Showtime) =>
    Number(!!s.is_icelandic) +
    Number(!!s.is_3d) +
    Number(!!s.is_luxus) +
    Number(!!s.is_vip) +
    Number(!!s.is_atmos) +
    Number(!!s.is_max) +
    Number(!!s.is_flauel);
</script>

<div
  class="bg-programme-card hover:bg-programme-card-hover rounded-2xl border border-white/[0.06] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_6px_20px_rgba(0,0,0,0.2)] transition-colors duration-200 hover:border-white/10 md:p-4">
  <div class="mb-2 min-w-0 md:mb-3">
    {#if cinemaUrl}
      <a
        href={cinemaUrl}
        target="_blank"
        rel="external noopener noreferrer"
        aria-label={external_link_label(cinemaName)}
        class="-mx-1.5 inline-block max-w-full rounded-md px-1.5 py-0.5 text-sm font-semibold wrap-anywhere text-neutral-200 transition-colors duration-150 ease-out hover:text-white active:text-white md:text-base">
        {cinemaName}
      </a>
    {:else}
      <span class="inline-block max-w-full text-sm font-semibold wrap-anywhere text-neutral-200 md:text-base">{cinemaName}</span>
    {/if}
  </div>

  <!-- Format badges poke 6px above each time; leave room when rows wrap.
       Each time answers touches a little beyond its 32px box, within the gaps. -->
  <div class="flex flex-wrap gap-x-2 gap-y-3.5">
    {#each showtimes as showtime, i (`${showtime.time}-${i}`)}
      <a
        href={showtime.purchase_url}
        target="_blank"
        rel="external noopener noreferrer"
        aria-label={showtime_label(showtime)}
        class="group/time relative inline-flex items-center justify-center rounded bg-neutral-800 px-2 py-1.5 text-sm text-neutral-400 tabular-nums transition-[background-color,color,scale] duration-150 ease-out before:absolute before:-inset-x-1 before:-inset-y-1.5 hover:z-10 hover:bg-neutral-700 hover:text-white active:scale-[0.97] motion-reduce:active:scale-100 {badge_count(
          showtime
        ) >= 4
          ? 'min-w-28'
          : badge_count(showtime) === 3
            ? 'min-w-22'
            : ''}">
        <ShowtimeBadges {showtime} />
        <span>{reykjavik_time(showtime.time)}</span>
        <span
          aria-hidden="true"
          class="pointer-events-none absolute bottom-full left-1/2 mb-1.5 hidden max-w-[min(18rem,calc(100vw-2rem))] origin-bottom -translate-x-1/2 scale-95 truncate rounded bg-neutral-950/95 px-2 py-1 text-[10px] font-medium whitespace-nowrap text-neutral-300 opacity-0 shadow-lg transition-[opacity,scale] duration-150 ease-out group-hover/time:scale-100 group-hover/time:opacity-100 motion-reduce:scale-100 [@media(hover:hover)_and_(pointer:fine)]:block">
          {showtime.hall ? `${showtime.hall} · ` : ""}Kaupa miða
        </span>
      </a>
    {/each}
  </div>
</div>
