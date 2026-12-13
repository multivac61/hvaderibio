import { goto } from "$app/navigation";
import { resolve } from "$app/paths";

/** Rebuild the current path through SvelteKit so an app base is preserved. */
export const replace_stress_query = (url: URL) => {
  const root = resolve("/");
  const path = url.pathname.startsWith(root) ? url.pathname.slice(root.length) : url.pathname.replace(/^\//, "");
  // The generated route type expects a literal; this is the current app path.
  const current_path = `${path}${url.search}${url.hash}` as "";
  return goto(resolve(current_path), { shallow: true, replace: true });
};
