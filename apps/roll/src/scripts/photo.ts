// The arrows are plain links. With script, the next photo is fetched and fully
// decoded before it replaces this one, so the frame never changes shape around
// the old picture and the opening layer does not play again.

interface Next {
  view: HTMLElement;
  title: string;
  canonical: string;
}
const cache = new Map<string, Promise<Next>>();
const announcer = document.querySelector<HTMLElement>("[data-status]")!;
const view = () => document.querySelector<HTMLElement>("[data-view]")!;
const arrow = (rel: string) =>
  view().querySelector<HTMLAnchorElement>(`a[rel="${rel}"]`)!;

function load(path: string) {
  let next = cache.get(path);
  if (!next) {
    next = (async () => {
      const response = await fetch(path);
      if (!response.ok) throw new Error(`${path}: ${response.status}`);
      const page = new DOMParser().parseFromString(
        await response.text(),
        "text/html",
      );
      const view = document.importNode(
        page.querySelector<HTMLElement>("[data-view]")!,
        true,
      );
      await view.querySelector("img")!.decode();
      return {
        view,
        title: page.title,
        canonical: page.querySelector<HTMLLinkElement>("link[rel=canonical]")!
          .href,
      };
    })();
    cache.set(path, next);
    next.catch(() => cache.delete(path));
  }
  return next;
}

let wanted = location.pathname;
function preload() {
  for (const rel of ["prev", "next"]) load(arrow(rel).pathname).catch(() => {});
}

async function show(path: string, push: boolean) {
  wanted = path;
  let next: Next;
  try {
    next = await load(path);
    await next.view.querySelector("img")!.decode();
  } catch {
    if (wanted === path) location.assign(path);
    return;
  }
  if (wanted !== path) return;
  const old = view();
  const focused = old.contains(document.activeElement)
    ? document.activeElement!.getAttribute("rel")
    : null;
  // A copy, so the cached view can be shown again later.
  const fresh = next.view.cloneNode(true) as HTMLElement;
  // The decoded picture itself moves over: a clone would have to load again.
  const picture = next.view.querySelector("img")!;
  fresh.querySelector("img")!.replaceWith(picture);
  next.view.querySelector("figure")!.prepend(picture.cloneNode());
  old.replaceWith(fresh);
  if (push) history.pushState(null, "", path);
  document.title = next.title;
  document.querySelector<HTMLLinkElement>("link[rel=canonical]")!.href =
    next.canonical;
  if (focused) arrow(focused).focus();
  announcer.textContent = fresh.querySelector("h1")!.textContent;
  preload();
}

/** Steps from the photo asked for last, so quick presses add up. */
async function step(rel: "prev" | "next") {
  const from = wanted;
  if (from === location.pathname) return show(arrow(rel).pathname, true);
  try {
    const { view } = await load(from);
    if (wanted === from)
      await show(
        view.querySelector<HTMLAnchorElement>(`a[rel="${rel}"]`)!.pathname,
        true,
      );
  } catch {
    // The pending photo failed; show() already falls back to a page load.
  }
}

document.addEventListener("click", (event) => {
  if (event.button || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.shiftKey || !(event.target instanceof Element)) return;
  const link = event.target.closest('a[rel="prev"], a[rel="next"]');
  if (!link) return;
  event.preventDefault();
  void step(link.getAttribute("rel") as "prev" | "next");
});
addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key === "ArrowLeft") void step("prev");
  else if (event.key === "ArrowRight") void step("next");
  else return;
  event.preventDefault();
});
addEventListener("popstate", () => void show(location.pathname, false));
preload();
