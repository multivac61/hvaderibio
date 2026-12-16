// One definition of the poster sizes, so a preload hint asks for the same
// file the <img> picks and the poster is not downloaded twice.
export const poster_srcset = (id: number) => `/${id}-360w.webp 360w, /${id}.webp 720w, /${id}-1080w.webp 1080w`;

export const POSTER_SIZES = "(max-width: 640px) calc(50vw - 2rem), (max-width: 1024px) calc(33vw - 2rem), 360px";

export const DETAIL_POSTER_SIZES = "(min-width: 1280px) 480px, (min-width: 1024px) 400px, (min-width: 768px) 320px, 100vw";

const preloaded_posters = new Map<number, HTMLImageElement>();

/** Warm the larger poster while a desktop visitor considers its grid card. */
export function preload_detail_poster(id: number) {
  if (typeof window === "undefined" || id < 0 || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (preloaded_posters.has(id)) return;

  const image = new Image();
  image.decoding = "async";
  image.fetchPriority = "low";
  image.sizes = DETAIL_POSTER_SIZES;
  image.srcset = poster_srcset(id);
  image.src = `/${id}.webp`;
  preloaded_posters.set(id, image);
  if (preloaded_posters.size > 4) preloaded_posters.delete(preloaded_posters.keys().next().value!);
  void image.decode().catch(() => {
    if (preloaded_posters.get(id) === image) preloaded_posters.delete(id);
  });
}
