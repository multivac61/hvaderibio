<script lang="ts">
  import { AVAILABLE_DAYS, get_day_label } from "#lib/day-picker.js";
  import { holiday } from "#lib/holiday.js";
  import { get_programme_movies, type ProgrammeEntry } from "#lib/programme.js";
  import { reykjavik_date_after } from "#lib/reykjavik.js";
  import { selection } from "#lib/selection.svelte.js";

  type Props = {
    movies: readonly ProgrammeEntry[];
    cinemas: readonly string[];
    all: readonly string[];
    now: Date;
  };

  const eggs = [
    [140, -17, "#93eae4", "#157b82"],
    [180, 16, "#ffdb76", "#de7637"],
  ] as const;
  const { movies, cinemas, all, now }: Props = $props();
  const date = $derived(reykjavik_date_after(now, Number(selection.day)));
  // A cinema filter or the end of the evening doesn't make it a day off.
  const occasion = $derived(get_programme_movies(movies, "0", all, new Date(date)).length ? null : holiday(date));
  const greetings = { christmas: "Gleðileg jól!", easter: "Gleðilega páska!", "new-year": "Gleðilegt nýtt ár!" };
  const elsewhere = $derived(get_programme_movies(movies, selection.day, all, now).length > 0);
  const next = $derived(
    AVAILABLE_DAYS.find((day) => Number(day) > Number(selection.day) && get_programme_movies(movies, day, cinemas, now).length > 0)
  );
</script>

<section class="fade-in flex flex-col items-center px-2 pt-[clamp(2rem,10svh,6rem)] pb-6 text-center sm:pt-4">
  <svg viewBox="0 0 320 224" aria-hidden="true" class="mb-5 w-full max-w-[19rem]">
    <defs>
      <linearGradient id="velvet" x2="0" y2="1">
        <stop stop-color="#ff7665" /><stop offset=".18" stop-color="#ef4149" /><stop offset="1" stop-color="#740f30" />
      </linearGradient>
      <linearGradient id="trim" x2="0" y2="1">
        <stop stop-color="#72708b" /><stop offset=".22" stop-color="#39354d" /><stop offset="1" stop-color="#1c192a" />
      </linearGradient>
      <radialGradient id="light">
        <stop stop-color="#ff484c" stop-opacity=".25" /><stop offset="1" stop-color="#ff484c" stop-opacity="0" />
      </radialGradient>
      <path id="glint" d="M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10" />
    </defs>
    <ellipse cx="160" cy="117" rx="159" ry="107" fill="url(#light)" />
    <g fill="#ffd681">
      <use href="#glint" x="60" y="86" /><use href="#glint" x="262" y="117" /><use href="#glint" x="214" y="29" />
      <circle cx="77" cy="43" r="2" /><circle cx="242" cy="82" r="2.5" /><circle cx="43" cy="128" r="2" />
    </g>
    {#if occasion === "new-year"}
      {#each [[60, 44], [260, 62]] as [x, y] (x)}
        <g transform="translate({x} {y})" stroke="#ffce68" stroke-width="3" stroke-linecap="round">
          {#each Array.from({ length: 12 }, (_, i) => i) as i (i)}<path
              transform="rotate({i * 30})"
              d="M0-12V-24 M0-31v-1"
              stroke={i % 2 ? "#9aeeeb" : "#ffd688"} />{/each}
        </g>
      {/each}
    {/if}
    <ellipse cx="160" cy="206" rx="111" ry="6" fill="#522031" opacity=".55" />
    <rect x="92" y="168" width="136" height="36" rx="9" fill="url(#trim)" />
    <path d="M96 165 88 84Q84 47 116 44Q160 39 204 44Q236 47 232 84L224 165Z" fill="url(#velvet)" stroke="#fe7871" stroke-width="2" />
    <path
      d="M114 151 108 80Q107 64 124 62Q160 58 196 62Q213 64 212 80L206 151"
      stroke="#9c1531"
      stroke-width="3"
      fill="none"
      opacity=".58" />
    <rect x="93" y="148" width="134" height="40" rx="16" fill="url(#velvet)" />
    <path d="M105 165Q160 170 215 165" stroke="#8e1431" stroke-width="2" fill="none" />
    {#each [72, 217] as x (x)}
      <rect {x} y="122" width="31" height="85" rx="11" fill="url(#trim)" />
      <rect x={x - 3} y="116" width="37" height="26" rx="12" fill="url(#velvet)" />
      <path d="M{x + 5} 128h21" stroke="#ff9185" stroke-width="3" stroke-linecap="round" />
    {/each}
    {#if occasion === "christmas"}
      <g transform="rotate(-14 106 58)">
        <path d="M87 54Q55 47 53 86Q28 39 84 22Q134 5 158 55Z" fill="url(#velvet)" />
        <rect x="79" y="45" width="89" height="20" rx="10" fill="#fff4de" />
        <circle cx="53" cy="85" r="13" fill="#fff4de" />
      </g>
      <g fill="#fff">
        {#each [[27, 67], [83, 106], [189, 24], [285, 88], [255, 39], [49, 170], [276, 156]] as [x, y] (x)}
          <path
            transform="translate({x} {y})"
            d="M0-5V5M-4-2.5L4 2.5M-4 2.5 4-2.5"
            stroke="white"
            stroke-linecap="round"
            stroke-width="1.6" />
        {/each}
      </g>
    {/if}
    <ellipse cx="161" cy="155" rx="44" ry="5" fill="#600e27" opacity=".52" />
    {#if occasion === "easter"}
      {#each eggs as [x, angle, shell, ink] (x)}
        <g transform="translate({x} 125) rotate({angle})">
          <path d="M-21 6C-21-14-11-32 0-32S21-14 21 6A21 21 0 1 1-21 6" fill={shell} />
          <path d="m-19-4 9 7 10-7 10 7 9-7" fill="none" stroke={ink} stroke-width="4" />
          {#each [-11, 0, 11] as cx (cx)}<circle {cx} cy="12" r="2.6" fill={ink} />{/each}
          <ellipse cx="-7" cy="-17" rx="4" ry="7" fill="white" opacity=".6" transform="rotate(25 -7 -17)" />
        </g>
      {/each}
    {:else}
      <g transform="rotate(7 160 130)">
        <path d="M126 100 135 154H185L194 100Z" fill="#fff0ce" />
        <path d="m133 103 8 51h8l-4-51Zm21 0 2 51h8l2-51Zm21 0-4 51h8l8-51Z" fill="#e8383c" />
        <g fill="#ffe098" stroke="#ffbf54" stroke-width="1.5">
          {#each [[138, 98], [150, 89], [164, 86], [177, 92], [185, 99], [162, 101], [148, 101], [174, 101]] as [x, y] (x)}
            <path transform="translate({x} {y})" d="M-8 4Q-14-2-7-6Q-3-14 4-8Q13-9 10 0Q12 9 3 8Q-3 12-8 4" />
          {/each}
        </g>
        <rect x="124" y="102" width="72" height="7" rx="3.5" fill="#fff4da" />
      </g>
    {/if}
  </svg>
  <h2 class="text-3xl font-semibold tracking-tight text-balance text-white">{occasion ? greetings[occasion] : "Engar sýningar fundust"}</h2>
  <p class="mt-2 max-w-xs text-base text-balance text-neutral-400">
    {#if occasion}
      Engar sýningar eru skráðar {selection.day === "0" ? "í dag" : "þennan dag"}.
    {:else if elsewhere}
      Sýningar eru í boði í öðrum bíóum.
    {:else if movies.length === 0}
      Engar sýningar eru skráðar næstu daga.
    {:else}
      Prófaðu að velja annan dag eða kvikmyndahús
    {/if}
  </p>
  {#if elsewhere || next}
    <button
      type="button"
      onclick={() => {
        if (elsewhere) selection.cinema = "Öll";
        else if (next) selection.day = next;
      }}
      class="mt-5 min-h-11 rounded-full bg-white px-5 text-sm font-semibold text-neutral-950 transition-transform duration-150 ease-out motion-safe:active:scale-[0.97]">
      {elsewhere ? "Sjá öll bíó" : `Sjá sýningar ${next === "1" ? "á morgun" : "á " + get_day_label(next!, now).toLowerCase()}`}
    </button>
  {/if}
</section>
