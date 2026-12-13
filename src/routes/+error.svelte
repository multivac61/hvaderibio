<script lang="ts">
  import { resolve } from "$app/paths";
  import { page } from "$app/state";

  const status = $derived(page.status);

  const title = $derived(status === 404 ? "Síða fannst ekki" : "Villa kom upp");
</script>

<svelte:head>
  <title>{title} - Hvað er í bíó?</title>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<!-- One screen tall less <main>'s own padding (app.html), or the page would
     scroll. No background of its own, so the stars show. -->
<div
  class="flex min-h-[calc(100dvh-max(0.5rem,env(safe-area-inset-top,0px))-max(1rem,env(safe-area-inset-bottom,0px)))] items-center justify-center text-neutral-100 sm:min-h-[calc(100dvh-max(1rem,env(safe-area-inset-top,0px))-max(1rem,env(safe-area-inset-bottom,0px)))]">
  <div class="max-w-md px-4 text-center">
    <!-- Film reel, turning slowly in CSS so it runs off the main thread and
         keeps turning while scripts are busy. Still for reduced motion. -->
    <div class="mb-6 flex justify-center">
      <svg
        aria-hidden="true"
        class="h-24 w-24 animate-[spin_4s_linear_infinite] text-neutral-600 motion-reduce:animate-none"
        fill="currentColor"
        viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="1.5" fill="none" />
        <circle cx="12" cy="12" r="3" fill="currentColor" />
        <circle cx="12" cy="5" r="1.5" fill="currentColor" />
        <circle cx="12" cy="19" r="1.5" fill="currentColor" />
        <circle cx="5" cy="12" r="1.5" fill="currentColor" />
        <circle cx="19" cy="12" r="1.5" fill="currentColor" />
        <circle cx="7.5" cy="7.5" r="1.5" fill="currentColor" />
        <circle cx="16.5" cy="16.5" r="1.5" fill="currentColor" />
        <circle cx="16.5" cy="7.5" r="1.5" fill="currentColor" />
        <circle cx="7.5" cy="16.5" r="1.5" fill="currentColor" />
      </svg>
    </div>
    <h1 class="mb-4 text-6xl font-bold text-neutral-400">{status}</h1>
    <h2 class="mb-8 text-2xl font-bold">{title}</h2>
    <a
      href={resolve("/")}
      class="group relative inline-flex items-center gap-2 rounded-md bg-linear-to-br from-neutral-800 to-neutral-900 px-4 py-2 text-base text-neutral-300 transition-[color,background-color,scale] duration-150 ease-out hover:bg-neutral-700 hover:text-white active:scale-[0.97] motion-reduce:active:scale-100">
      <span
        class="absolute inset-0 rounded-md opacity-5 shadow-[inset_0_1px_1px_white] transition-opacity duration-200 group-hover:opacity-10"
      ></span>
      <svg aria-hidden="true" class="relative h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
      </svg>
      <span class="relative">Til baka á forsíðu</span>
    </a>
  </div>
</div>
