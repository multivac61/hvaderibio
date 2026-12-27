<script lang="ts">
  type Item = { value: string; label: string };
  import { is_keyboard_navigation } from "#lib/input-modality.js";
  import { on_radio_keydown } from "#lib/radio-group.js";

  type Props = {
    items: readonly Item[];
    selected: string;
    onSelect: (value: string) => void;
    /** The group's name for screen readers. */
    label: string;
  };

  const { items, selected, onSelect, label }: Props = $props();
  const values = $derived(items.map((item) => item.value));

  // One label style shared by the buttons and their highlighted copy, so the
  // copy's labels land on exactly the same pixels. Each item gets its label's
  // width and an equal share of what is left, so a long day name such as
  // Miðvikudag takes the room a short one does not need, and the four days
  // fit across a 320px phone's sheet.
  const label_class =
    "flex-auto rounded-lg px-1.5 py-2 text-center text-sm leading-4 font-medium whitespace-nowrap @max-[16rem]:grid @max-[16rem]:place-items-center @max-[16rem]:whitespace-normal @max-[16rem]:wrap-anywhere max-[22.5rem]:px-1 max-[22.5rem]:text-[13px]";
  const active_fill = "bg-pick-accent text-pick-on-accent";

  let row: HTMLDivElement | undefined = $state();
  let buttons: HTMLButtonElement[] = $state([]);
  // The row's size changes when the web font arrives or the screen turns, and
  // every edge of the highlight has to follow it.
  let layout_version = $state(0);
  let clip: string | undefined = $state();
  let animate = $state(false);
  // The highlight glides to a day pointed at, and follows the arrow keys at
  // once: a held key retargeted the glide over and over, trailing the
  // focus ring, and a keyboard action gets no animation.
  let glide = $state(true);

  $effect(() => {
    if (!row) return;
    const observer = new ResizeObserver(() => layout_version++);
    observer.observe(row);
    return () => observer.disconnect();
  });

  // The highlight is a second copy of the row drawn in the chosen style and
  // clipped to the chosen item. Moving the clip carries the fill and the
  // white text across together, which separately timed colour changes on
  // each button never quite manage.
  $effect(() => {
    void layout_version;
    const button = buttons[items.findIndex((item) => item.value === selected)];
    if (!row || !button) {
      clip = undefined;
      return;
    }
    const right = row.offsetWidth - button.offsetLeft - button.offsetWidth;
    glide = !is_keyboard_navigation();
    const bottom = row.offsetHeight - button.offsetTop - button.offsetHeight;
    clip = `inset(${button.offsetTop}px ${right}px ${bottom}px ${button.offsetLeft}px round 8px)`;
    if (!animate) requestAnimationFrame(() => (animate = true));
  });
</script>

<!-- A radio group: one tab stop, on the chosen item, and the arrow keys move
     the choice (radio-group.ts). -->
<div class="bg-pick-ink/[0.06] @container rounded-[14px] p-1.5">
  <div bind:this={row} role="radiogroup" aria-label={label} class="relative flex @max-[16rem]:grid @max-[16rem]:grid-cols-2">
    {#each items as item, i (item.value)}
      {const active = $derived(item.value === selected)}
      <!-- The button answers touches 8px above and below what it draws, so
           a finger need not land on a thin strip. -->
      <button
        bind:this={buttons[i]}
        type="button"
        role="radio"
        aria-checked={active}
        tabindex={active ? 0 : -1}
        onkeydown={(event) => on_radio_keydown(event, values, onSelect)}
        onclick={() => onSelect(item.value)}
        class="relative select-none [transition:color_150ms_ease,scale_150ms_cubic-bezier(0.23,1,0.32,1)] before:absolute before:inset-x-0 before:-inset-y-2 active:scale-[0.97] motion-reduce:active:scale-100 @max-[16rem]:before:inset-y-0 {label_class} {active &&
        !clip
          ? active_fill
          : 'text-pick-ink/60 hover:text-pick-ink'}">
        <!-- Grey even when chosen: the white comes from the copy, arriving
             with the fill rather than ahead of it. -->
        {item.label}
      </button>
    {/each}

    <!-- Until the buttons can be measured (the prerendered page, the first
         frame) the chosen button paints its own fill instead. -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 flex @max-[16rem]:grid @max-[16rem]:grid-cols-2 {active_fill} {animate && glide
        ? 'ease-glide transition-[clip-path] duration-250 motion-reduce:transition-none'
        : ''}"
      style:clip-path={clip}
      hidden={!clip}>
      {#each items as item (item.value)}
        <span class={label_class}>{item.label}</span>
      {/each}
    </div>
  </div>
</div>

<style>
  /* Focus only ever rests on the chosen item, under the copy's white fill,
     where the global ring, white too, could not be seen. It goes around the
     fill instead, in the track's padding. */
  button[aria-checked="true"]:focus-visible {
    outline: 1.5px solid rgb(255 255 255 / 0.85);
    outline-offset: 2px;
  }
</style>
