<script lang="ts">
  import "../app.css";
  import { onMount } from "svelte";
  import { afterNavigate, onNavigate } from "$app/navigation";
  import { track_input_modality } from "#lib/input-modality.js";
  import { can_view_transition } from "#lib/view-transition.js";
  import { stress_modes, ui_stress, type StressMode } from "#lib/ui-stress.svelte.js";
  import { replace_stress_query } from "#lib/stress-navigation.js";

  let { children } = $props();

  $effect(track_input_modality);

  // From here on, content the app adds fades in (.fade-in in app.css); what
  // was prerendered is already showing.
  onMount(() => {
    document.documentElement.dataset.started = "";
    if (import.meta.env.DEV) {
      const requested = new URL(location.href).searchParams.get("data");
      if (stress_modes.some((mode) => mode === requested)) ui_stress.mode = requested as StressMode;
    }
  });

  const stress_labels: Record<StressMode, string> = {
    demo: "Demo",
    worst: "Worst case",
    empty: "Empty",
    one: "One",
    many: "1,000",
  };
  let stress_open = $state(false);
  let stress_trigger: HTMLButtonElement | undefined = $state();

  const set_stress_mode = (mode: StressMode) => {
    ui_stress.mode = mode;
    stress_open = false;
    const url = new URL(location.href);
    if (mode === "demo") url.searchParams.delete("data");
    else url.searchParams.set("data", mode);
    void replace_stress_query(url).then(() => stress_trigger?.focus({ preventScroll: true }));
  };

  afterNavigate(() => {
    if (!import.meta.env.DEV || ui_stress.mode === "demo") return;
    const url = new URL(location.href);
    if (url.searchParams.get("data") === ui_stress.mode) return;
    url.searchParams.set("data", ui_stress.mode);
    void replace_stress_query(url);
  });

  onNavigate((navigation) => {
    if (navigation.shallow || !can_view_transition()) return;
    return new Promise((resolve) => {
      document.documentElement.dataset.routeTransition = "";
      const transition = document.startViewTransition(async () => {
        resolve();
        await navigation.complete;
      });
      const clear_route_transition = () => delete document.documentElement.dataset.routeTransition;
      void transition.finished.then(clear_route_transition, clear_route_transition);
    });
  });
</script>

<svelte:head>
  <!-- DNS prefetch for cinema ticket purchase domains -->
  <link rel="dns-prefetch" href="https://www.sambio.is" />
  <link rel="dns-prefetch" href="https://eu.internet-ticketing.com" />
  <link rel="dns-prefetch" href="https://www.bioparadis.is" />
  <link rel="dns-prefetch" href="https://www.smarabio.is" />
</svelte:head>

{@render children()}

{#if import.meta.env.DEV}
  <div
    class="fixed top-[calc(env(safe-area-inset-top,0px)+0.5rem)] right-[calc(env(safe-area-inset-right,0px)+0.5rem)] z-30 flex flex-col items-end text-xs">
    <button
      bind:this={stress_trigger}
      type="button"
      aria-label="Demo data / Worst case"
      aria-expanded={stress_open}
      onclick={() => (stress_open = !stress_open)}
      class="rounded-full border border-white/30 bg-neutral-950 px-3 py-1.5 text-white shadow-lg active:scale-[0.97]">
      Data: {stress_labels[ui_stress.mode]}
    </button>
    {#if stress_open}
      <div
        role="group"
        aria-label="Demo data / Worst case"
        class="mt-1 flex max-w-[calc(100vw-1rem)] flex-col rounded-xl border border-white/30 bg-neutral-950 p-1 text-white shadow-lg">
        {#each stress_modes as mode (mode)}
          <button
            type="button"
            aria-pressed={ui_stress.mode === mode}
            onclick={() => set_stress_mode(mode)}
            class="rounded-lg px-3 py-1.5 text-left whitespace-nowrap active:scale-[0.97] {ui_stress.mode === mode
              ? 'bg-white text-black'
              : 'text-neutral-300'}">
            {stress_labels[mode]}
          </button>
        {/each}
      </div>
    {/if}
  </div>
{/if}
