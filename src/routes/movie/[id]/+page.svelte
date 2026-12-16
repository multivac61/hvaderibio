<script lang="ts">
  import { get_movie_programme } from "#lib/programme.js";
  import { get_youtube_id } from "#lib/video.js";
  import { DEFAULT_CINEMA_CHOICE, get_cinemas_for_choice, selection } from "#lib/selection.svelte.js";
  import ProgrammeControls from "#lib/ProgrammeControls.svelte";
  import FloatingControls from "#lib/FloatingControls.svelte";
  import MovieRatings, { META_SEPARATOR } from "#lib/MovieRatings.svelte";
  import CinemaShowtimeRow from "#lib/CinemaShowtimeRow.svelte";
  import PageMeta from "#lib/PageMeta.svelte";
  import { afterNavigate } from "$app/navigation";
  import { resolve } from "$app/paths";
  import { is_keyboard_navigation } from "#lib/input-modality.js";
  import { open_on_space } from "#lib/open-on-space.js";
  import { count_label } from "#lib/accessible-labels.js";
  import { reveal_on_load } from "#lib/motion.js";
  import { DETAIL_POSTER_SIZES, POSTER_SIZES, poster_srcset } from "#lib/poster-image.js";
  import { onMount } from "svelte";
  import { stress_movie, stress_time, ui_stress } from "#lib/ui-stress.svelte.js";

  const { data } = $props();
  const movie = $derived(import.meta.env.DEV && ui_stress.mode === "worst" ? stress_movie(data.movie) : data.movie);
  const display_title = $derived(movie.title.trim() || "Ónefnd kvikmynd");
  const cinema_options = $derived(data.cinema_options);

  // Extract YouTube video ID from trailer URL
  const youtube_id = $derived(get_youtube_id(movie.trailer_url));
  const transparent_pixel = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAACH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  let failed_poster_id = $state<number | null>(null);
  const poster_failed = $derived(failed_poster_id === movie.id);

  // Hydrate with the build's clock so SSR and client match, then switch to
  // the browser's clock on mount and on subsequent movie-to-movie navigations.
  let now = $state<Date | null>(null);
  const effective_now = $derived(
    import.meta.env.DEV && ui_stress.mode !== "demo"
      ? stress_time(
          Object.values(data.movie.showtimes_by_day).flatMap((cinemas) =>
            Object.values(cinemas).flatMap((shows) => shows.map((show) => show.time))
          )
        )
      : (now ?? new Date(data.built_at))
  );

  onMount(() => {
    now = new Date();
  });

  const selected_cinemas = $derived(get_cinemas_for_choice(selection.cinema, cinema_options));

  // Visitors arriving from a search engine or shared link have no in-site
  // page to go back to; send them to the programme instead of off the site.
  let came_from_site = $state(false);
  let back_link: HTMLAnchorElement | undefined = $state();
  afterNavigate(({ from, type }) => {
    now = new Date();
    // Come forward from this movie's trailer, the page behind is the
    // trailer: going back would loop to it, and from a trailer opened by
    // a shared link, on off the site.
    came_from_site = from !== null && !(type !== "popstate" && from.route.id === "/movie/[id]/trailer");
    // SvelteKit moves focus to <body> after navigating. Keyboard visitors
    // land on "Til baka" instead, so Enter returns them to their poster.
    if (came_from_site && is_keyboard_navigation()) back_link?.focus();
  });

  const goBack = (event: MouseEvent) => {
    if (!came_from_site) return;
    event.preventDefault();
    history.back();
  };

  const visible_showtimes = $derived.by(() => {
    const listed = get_movie_programme(movie, selection.day, selected_cinemas, effective_now);
    if (import.meta.env.DEV && ui_stress.mode === "empty") return [];
    if (import.meta.env.DEV && ui_stress.mode === "one")
      return listed[0] ? [{ ...listed[0], showtimes: listed[0].showtimes.slice(0, 1) }] : [];
    if (import.meta.env.DEV && ui_stress.mode === "many")
      return listed[0]
        ? [{ ...listed[0], showtimes: Array.from({ length: 1000 }, (_, index) => listed[0].showtimes[index % listed[0].showtimes.length]) }]
        : [];
    return listed;
  });
  // Nothing for a choice of the visitor's own: offer to clear it, back to
  // today in the capital, where most of the programme is. Not a hunt for
  // wherever else it plays, which could be the other end of the country.
  const chose_otherwise = $derived(selection.day !== "0" || selection.cinema !== DEFAULT_CINEMA_CHOICE);
  const clear_choice = () => {
    selection.day = "0";
    selection.cinema = DEFAULT_CINEMA_CHOICE;
  };
</script>

<PageMeta
  title="{display_title} - Hvað er í bíó?"
  description={movie.description.length > 160 ? `${movie.description.slice(0, 157).trimEnd()}…` : movie.description}
  path="/movie/{data.path}"
  image="/{movie.id}.webp" />

<svelte:head>
  {#if youtube_id}
    <link rel="preconnect" href="https://img.youtube.com" />
  {/if}
</svelte:head>

<div class="relative">
  <FloatingControls cinemaOptions={cinema_options} id="select-cinemas-movie-mobile" />

  <div class="container mx-auto max-w-7xl py-4 pb-28 md:px-8 md:py-8 lg:px-12 lg:py-10">
    <a
      bind:this={back_link}
      href={resolve("/")}
      onclick={goBack}
      onkeydown={open_on_space}
      class="relative -mx-2 mb-3 inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-sm text-neutral-400 transition-[color,scale] duration-150 ease-out before:absolute before:-inset-2 hover:text-white active:scale-[0.97] active:text-white motion-reduce:active:scale-100 md:mb-5">
      <svg aria-hidden="true" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
      </svg>
      Til baka
    </a>
    <div
      class="grid gap-6 md:grid-cols-[320px_minmax(0,1fr)] md:gap-8 lg:grid-cols-[400px_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[480px_minmax(0,1fr)] xl:gap-12">
      <!-- Poster (desktop) / Trailer (mobile if available) -->
      <div class="w-full md:mx-0">
        <!-- Mobile: Show trailer thumbnail if available, otherwise poster -->
        {#if youtube_id}
          <div
            class="fade-in aspect-video overflow-hidden rounded-md bg-neutral-900 [--fade-in:260ms] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-white/90 md:hidden">
            <!-- Phones hand the trailer to the YouTube app, which plays it best;
                 in the same tab, so without the app back still returns here. -->
            <a href="https://www.youtube.com/watch?v={youtube_id}" aria-label="Spila stiklu" class="group relative block h-full w-full">
              <img
                src="https://img.youtube.com/vi/{youtube_id}/hqdefault.jpg"
                alt=""
                width="1280"
                height="720"
                fetchpriority="high"
                loading="eager"
                decoding="async"
                {@attach reveal_on_load}
                class="h-full w-full object-cover transition-opacity duration-200 ease-out data-loading:opacity-0" />
              <div class="absolute inset-0 flex items-center justify-center bg-black/20 transition-colors group-hover:bg-black/40">
                <!-- Sinks when pressed, showing the tap landed while the YouTube app opens. -->
                <div
                  class="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 transition-transform duration-150 ease-out group-hover:scale-110 group-active:scale-[0.97] motion-reduce:group-hover:scale-100 motion-reduce:group-active:scale-100">
                  <svg aria-hidden="true" class="ml-0.5 h-6 w-6 text-neutral-900" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
              </div>
            </a>
          </div>
        {/if}
        <!-- Poster: always on desktop, on mobile only when there is no trailer.
             The blank source keeps hidden phones from downloading it. -->
        <div class="poster-card relative rounded-md {youtube_id ? 'hidden md:block' : 'block'}">
          <div class="relative h-full w-full rounded-[inherit] bg-neutral-900">
            {#if poster_failed}
              <div class="flex aspect-2/3 w-full items-center justify-center rounded-md bg-neutral-900 p-6 text-center shadow-2xl">
                <span class="line-clamp-4 text-lg font-medium wrap-anywhere text-neutral-300">{display_title}</span>
              </div>
            {:else}
              <div class="relative overflow-hidden rounded-md shadow-2xl">
                <!-- The grid's chosen poster file is already decoded when clicked.
                     Keep it visible until the detail image has arrived. -->
                <picture aria-hidden="true" class="absolute inset-0 block">
                  {#if youtube_id}
                    <source media="(max-width: 767px)" srcset={transparent_pixel} />
                  {/if}
                  <source type="image/webp" srcset={poster_srcset(movie.id)} sizes={POSTER_SIZES} />
                  <img
                    data-poster-preview
                    src={`/${movie.id}.webp`}
                    alt=""
                    width="720"
                    height="1080"
                    loading="eager"
                    decoding="sync"
                    fetchpriority="low"
                    class="h-full w-full object-cover" />
                </picture>
                <picture class="relative block">
                  {#if youtube_id}
                    <source media="(max-width: 767px)" srcset={transparent_pixel} />
                  {/if}
                  <source type="image/webp" srcset={poster_srcset(movie.id)} sizes={DETAIL_POSTER_SIZES} />
                  <img
                    src={`/${movie.id}.webp`}
                    alt=""
                    width="720"
                    height="1080"
                    fetchpriority="high"
                    loading="eager"
                    decoding="async"
                    onerror={() => (failed_poster_id = movie.id)}
                    {@attach reveal_on_load}
                    class="aspect-2/3 w-full rounded-md object-cover transition-opacity duration-200 ease-out data-loading:opacity-0" />
                </picture>
              </div>
            {/if}
          </div>
        </div>
      </div>

      <!-- Content -->
      <div class="min-w-0 space-y-4">
        <div>
          <h1 class="text-2xl font-bold text-balance wrap-anywhere text-white md:text-3xl">{display_title}</h1>

          <!-- Meta info: year, duration, genres + ratings on desktop. Each
               item after the first draws a "·" in the gap to its left. Where
               the row wraps, that falls outside the row and is clipped, so no
               line starts or ends with a separator. -->
          <div
            data-meta-row
            class="mt-1 -ml-1 flex flex-wrap items-center gap-x-5 gap-y-1 overflow-x-clip pl-1 text-sm text-neutral-400 tabular-nums">
            {#if movie.release_year > 0}
              <span>{movie.release_year}</span>
            {/if}
            {#if movie.duration_in_mins > 0}
              <span class={META_SEPARATOR}>{movie.duration_in_mins} mín</span>
            {/if}
            {#if movie.genres.length > 0}
              <span class={META_SEPARATOR}>{movie.genres.slice(0, 2).join(", ")}</span>
            {/if}
            <!-- eslint-disable svelte/no-navigation-without-resolve -->
            <MovieRatings {movie} desktop />
          </div>

          <!-- Ratings row - mobile only -->
          {#if movie.imdb?.star !== undefined || movie.rotten_tomatoes || movie.metacritic || movie.letterboxd?.score !== undefined}
            <div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral-400 tabular-nums md:hidden">
              <MovieRatings {movie} />
            </div>
          {/if}
        </div>

        {#if movie.description.trim()}
          <p class="text-sm leading-relaxed wrap-anywhere text-neutral-400 md:text-base">{movie.description}</p>
        {/if}

        <!-- Trailer (desktop only - mobile shows in hero position) -->
        {#if youtube_id}
          <div
            class="hidden aspect-video overflow-hidden rounded-md bg-neutral-900 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-white/90 md:block">
            <!-- The trailer plays on its own page, so back and forward step through it. -->
            <a
              href={resolve("/movie/[id]/trailer", { id: data.path })}
              aria-label="Spila stiklu"
              class="group relative block h-full w-full">
              <img
                src="https://img.youtube.com/vi/{youtube_id}/hqdefault.jpg"
                alt=""
                width="1280"
                height="720"
                loading="lazy"
                decoding="async"
                {@attach reveal_on_load}
                class="h-full w-full object-cover transition-opacity duration-200 ease-out data-loading:opacity-0" />
              <div class="absolute inset-0 flex items-center justify-center bg-black/20 transition-colors group-hover:bg-black/40">
                <div
                  class="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 transition-transform duration-150 ease-out group-hover:scale-110 group-active:scale-[0.97] motion-reduce:group-hover:scale-100 motion-reduce:group-active:scale-100">
                  <svg aria-hidden="true" class="ml-0.5 h-5 w-5 text-neutral-900" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
              </div>
            </a>
          </div>
        {/if}

        <!-- Showtimes -->
        <div class="pt-2 md:max-w-3xl">
          <div class="mb-5 hidden sm:block">
            <ProgrammeControls cinemaOptions={cinema_options} presentation="inline" id="select-cinemas-movie-desktop" />
          </div>

          <!-- eslint-disable svelte/no-navigation-without-resolve -->
          <!-- Announces the result of changing the day or cinema to screen readers. -->
          <p role="status" class="sr-only">
            {visible_showtimes.length > 0
              ? count_label(
                  visible_showtimes.reduce((n, row) => n + row.showtimes.length, 0),
                  "sýning",
                  "sýningar"
                )
              : "Engar sýningar fundust"}
          </p>
          {#key `${selection.day}-${selection.cinema}`}
            {#if visible_showtimes.length > 0}
              <div data-day-programme class="fade-in space-y-3">
                {#each visible_showtimes as { cinema, showtimes } (cinema)}
                  <CinemaShowtimeRow {cinema} {showtimes} />
                {/each}
              </div>
            {:else}
              <div data-day-programme class="fade-in bg-programme-card rounded-2xl border border-white/[0.06] p-4 text-sm text-neutral-400">
                <p>Engar sýningar fundust fyrir þetta val.</p>
                {#if chose_otherwise}
                  <button
                    type="button"
                    onclick={clear_choice}
                    class="ease-snappy mt-3 inline-flex items-center rounded-full bg-white/[0.08] px-3.5 py-2 font-medium text-white transition-[background-color,scale] duration-150 hover:bg-white/[0.14] active:scale-[0.97] motion-reduce:active:scale-100">
                    Hreinsa val
                  </button>
                {/if}
              </div>
            {/if}
          {/key}
        </div>
      </div>
    </div>
  </div>
</div>
