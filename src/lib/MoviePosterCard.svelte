<script lang="ts">
  import { goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { open_on_space } from "#lib/open-on-space.js";
  import { POSTER_SIZES, poster_srcset, preload_detail_poster } from "#lib/poster-image.js";
  import { EAGER_POSTER_COUNT, LEAD_POSTER_COUNT } from "#lib/programme.js";
  import { reveal_on_load } from "#lib/motion.js";
  import { preload_trailer_cover } from "#lib/trailer-cover.js";
  import PosterTilt from "#lib/PosterTilt.svelte";

  import type { ProgrammeEntry } from "#lib/programme.js";

  type Props = {
    movie: Pick<ProgrammeEntry, "id" | "title" | "path" | "poster_id" | "trailer_id">;
    index: number;
  };

  const { movie, index }: Props = $props();
  const display_title = $derived(movie.title.trim() || "Ónefnd kvikmynd");
  const poster_id = $derived(movie.poster_id ?? movie.id);

  let failed_id = $state<number | null>(null);
  const failed = $derived(failed_id === movie.id);
  let touchStart: Touch | null = null;

  const handleTouchStart = (event: TouchEvent) => {
    touchStart = event.touches.length === 1 ? event.touches[0] : null;
  };

  const isTap = (touch: Touch) =>
    touchStart &&
    touch.identifier === touchStart.identifier &&
    Math.hypot(touch.clientX - touchStart.clientX, touch.clientY - touchStart.clientY) < 10;

  // A pinch or a drag can finish right where it started. Once the finger
  // leaves the tap area, coming back must not open the movie.
  const handleTouchMove = (event: TouchEvent) => {
    if (event.touches.length !== 1 || !isTap(event.touches[0])) touchStart = null;
  };

  const handleTouchEnd = (event: TouchEvent) => {
    const tap = event.touches.length === 0 && event.changedTouches.length === 1 && isTap(event.changedTouches[0]);
    touchStart = null;
    if (!tap) return;

    // iOS Safari can retain the previously tapped link's hover state after
    // history navigation and consume the next synthetic click. Navigate from
    // the real touch event instead; preventDefault suppresses the later click.
    event.preventDefault();
    void goto(resolve("/movie/[id]", { id: movie.path }));
  };
</script>

<a
  href={resolve("/movie/[id]", { id: movie.path })}
  data-movie-id={movie.id}
  {@attach preload_trailer_cover(movie.trailer_id)}
  onpointerenter={() => preload_detail_poster(poster_id)}
  onfocus={() => preload_detail_poster(poster_id)}
  onkeydown={open_on_space}
  ontouchstart={handleTouchStart}
  ontouchmove={handleTouchMove}
  ontouchend={handleTouchEnd}
  ontouchcancel={() => (touchStart = null)}
  class="movie-poster-card poster-card relative block aspect-2/3 w-full touch-manipulation overflow-visible rounded-lg"
  style="touch-action: manipulation; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;">
  <PosterTilt id={poster_id}>
    <!-- Posters further down wait in the dark box until loaded, then fade
         in whole (PosterTilt eases the opacity). The first screen shows at
         once, as prerendered. -->
    {#if failed}
      <div class="movie-poster-image flex h-full w-full items-center justify-center rounded-lg px-3 text-center">
        <span class="line-clamp-4 text-sm font-medium wrap-anywhere text-neutral-300">{display_title}</span>
      </div>
    {:else}
      <picture>
        <source type="image/webp" srcset={poster_srcset(poster_id)} sizes={POSTER_SIZES} />
        <img
          src="/{poster_id}.webp"
          alt={display_title}
          fetchpriority={index < LEAD_POSTER_COUNT ? "high" : "low"}
          loading={index < EAGER_POSTER_COUNT ? "eager" : "lazy"}
          decoding="async"
          width="720"
          height="1080"
          onerror={() => (failed_id = movie.id)}
          style:view-transition-name="poster-{movie.id}"
          {@attach index >= EAGER_POSTER_COUNT && reveal_on_load}
          class="movie-poster-image pointer-events-none relative h-full w-full rounded-lg object-cover data-loading:opacity-0" />
      </picture>
    {/if}
  </PosterTilt>
</a>

<style>
  /* Keyboard focus draws its ring on the image so it moves along with it. */
  .movie-poster-card:focus-visible {
    outline: none;
    box-shadow: none !important;
  }

  .movie-poster-card:focus-visible .movie-poster-image {
    outline: 2px solid rgb(255 255 255 / 0.9);
    outline-offset: 3px;
  }
</style>
