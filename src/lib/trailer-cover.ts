const pending = new Map<Element, string>();
const images = new Map<string, HTMLImageElement>();
let observer: IntersectionObserver | undefined;
let mobile: MediaQueryList | undefined;

const cover_url = (id: string) => `https://img.youtube.com/vi/${id}/hqdefault.jpg`;

const observe_visible = (added?: Element) => {
  if (!mobile?.matches) {
    observer?.disconnect();
    return;
  }

  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.intersectionRatio < 0.5) continue;
        const id = pending.get(entry.target);
        if (!id) continue;

        // The movie page uses this exact image URL, so its <img> can reuse
        // the request started while the visitor was looking at the poster.
        const url = cover_url(id);
        if (!images.has(url)) {
          const image = new Image();
          image.fetchPriority = "low";
          image.src = url;
          images.set(url, image);
        }
        observer?.unobserve(entry.target);
        pending.delete(entry.target);
      }
    },
    { threshold: 0.5 }
  );
  if (added) observer.observe(added);
  else for (const element of pending.keys()) observer.observe(element);
};

const sync_mobile = () => observe_visible();

export const preload_trailer_cover = (id: string | null) => (element: Element) => {
  if (!id) return;
  pending.set(element, id);
  if (!mobile) {
    mobile = matchMedia("(max-width: 767px)");
    mobile.addEventListener("change", sync_mobile);
  }
  observe_visible(element);

  return () => {
    observer?.unobserve(element);
    pending.delete(element);
    if (pending.size === 0) {
      mobile?.removeEventListener("change", sync_mobile);
      mobile = undefined;
      observer?.disconnect();
      observer = undefined;
    }
  };
};
