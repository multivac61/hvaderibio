<script lang="ts" module>
  // Both visible pills share one request. The menu and its Dialog/Popover
  // implementation are only needed after the visitor asks to open one.
  let picker_module: Promise<typeof import("#lib/ProgrammePicker.svelte")> | undefined;
  const load_picker = () =>
    (picker_module ??= import("#lib/ProgrammePicker.svelte").catch((error) => {
      picker_module = undefined;
      throw error;
    }));
</script>

<script lang="ts">
  import type { CinemaOption } from "#lib/cinemas.js";
  import { selection } from "#lib/selection.svelte.js";
  import { get_day_label } from "#lib/day-picker.js";
  import type ProgrammePicker from "#lib/ProgrammePicker.svelte";
  import { with_view_transition } from "#lib/view-transition.js";

  type Props = {
    cinemaOptions: readonly CinemaOption[];
    presentation: "header" | "floating" | "inline";
    id: string;
  };

  const { cinemaOptions, presentation, id }: Props = $props();
  let Picker: typeof ProgrammePicker | null = $state(null);
  const preload = () => void load_picker().catch(() => {});
  const open = async () => {
    Picker = (await load_picker()).default;
  };
  // A cinema clicked closes the picker, and the posters slide to their
  // places in the new programme rather than the whole grid being swapped in
  // one frame. Anything chosen with the picker still open (a day, a cinema
  // by the arrow keys) lands at once, its content fading in by itself: a
  // view transition takes every input until it ends, so a second day
  // clicked a moment after the first was lost, and a keyboard action gets
  // no animation. What is already chosen changes nothing.
  const select_cinema = (choice: string, slide: boolean) => {
    if (choice === selection.cinema) return;
    if (slide) with_view_transition(() => (selection.cinema = choice));
    else selection.cinema = choice;
  };
  const select_day = (day: string) => {
    if (day !== selection.day) selection.day = day;
  };
</script>

{#snippet phrase()}
  <span class="sr-only">Breyta vali:</span>
  <svg
    class="text-pick-highlight size-4 shrink-0"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.6"
    aria-hidden="true">
    <rect x="2.5" y="3.5" width="11" height="10" rx="2" /><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" stroke-linecap="round" />
  </svg>
  <span class="text-pick-ink font-semibold whitespace-nowrap">{get_day_label(selection.day)}</span>
  <span class="text-pick-ink/30" aria-hidden="true">·</span>
  <span class="text-pick-ink/80 min-w-0 truncate font-medium">{selection.cinema}</span>
  <svg
    class="programme-caret text-pick-ink/50 size-3.5 shrink-0"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    aria-hidden="true">
    <path d="M4.5 6.5 8 10l3.5-3.5" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
{/snippet}

{#if Picker}
  <Picker
    {cinemaOptions}
    cinema={selection.cinema}
    day={selection.day}
    onCinema={select_cinema}
    onDay={select_day}
    {presentation}
    {id}
    initiallyOpen />
{:else if presentation === "floating"}
  <button
    {id}
    type="button"
    aria-haspopup="dialog"
    aria-expanded="false"
    onpointerenter={preload}
    onpointerdown={preload}
    onfocus={preload}
    onclick={open}
    class="bg-pick-surface/80 ease-snappy flex h-11 max-w-full items-center gap-2 rounded-full px-4 text-[15px] shadow-(--pick-shadow-pill) backdrop-blur-2xl transition-transform duration-150 select-none active:scale-[0.97] motion-reduce:active:scale-100">
    {@render phrase()}
  </button>
{:else}
  <div class={presentation === "header" ? "flex justify-center" : ""}>
    <button
      {id}
      type="button"
      aria-haspopup="dialog"
      aria-expanded="false"
      onpointerenter={preload}
      onpointerdown={preload}
      onfocus={preload}
      onclick={open}
      style="height: {presentation === 'header' ? 48 : 40}px"
      class="ease-snappy bg-pick-surface/90 flex max-w-full items-center gap-2 rounded-full px-5 shadow-(--pick-shadow-pill) backdrop-blur-2xl transition-transform duration-150 select-none active:scale-[0.97] motion-reduce:active:scale-100 {presentation ===
      'header'
        ? 'text-[17px]'
        : 'text-[15px]'}">
      {@render phrase()}
    </button>
  </div>
{/if}
