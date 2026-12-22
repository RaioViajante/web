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
const order = document
  .querySelector<HTMLElement>("[data-order]")!
  .dataset.order!.split(" ");
/** The photo some steps away from another, around the ends. */
const beside = (path: string, by: number) =>
  order[(order.indexOf(path) + by + order.length) % order.length]!;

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

/** The address, with the final slash a visitor may have left out. */
function here() {
  return location.pathname.replace(/\/?$/, "/");
}
/** The photo on the page, and the one asked for last. */
let shown = here();
let wanted = shown;
function preload() {
  for (const by of [-1, 1]) load(beside(shown, by)).catch(() => {});
}

async function show(path: string, push: boolean) {
  wanted = path;
  // Back may have moved the address while this photo stayed on the page.
  const record = () => {
    if (push && path !== here()) history.pushState(null, "", path);
  };
  if (path === shown) return record();
  let next: Next;
  try {
    next = await load(path);
    await next.view.querySelector("img")!.decode();
  } catch {
    if (wanted === path) location.assign(path);
    return;
  }
  // Another press came in, or an earlier one already brought this photo.
  if (wanted !== path || shown === path) return;
  shown = path;
  const old = view();
  const links = 'a[rel="prev"], a[rel="next"], a.way';
  const focused = [...old.querySelectorAll(links)].indexOf(
    document.activeElement!,
  );
  // A copy, so the cached view can be shown again later.
  const fresh = next.view.cloneNode(true) as HTMLElement;
  // The decoded picture itself moves over: a clone would have to load again.
  const picture = next.view.querySelector("img")!;
  fresh.querySelector("img")!.replaceWith(picture);
  next.view.querySelector("figure")!.prepend(picture.cloneNode());
  old.replaceWith(fresh);
  record();
  document.title = next.title;
  document.querySelector<HTMLLinkElement>("link[rel=canonical]")!.href =
    next.canonical;
  if (focused >= 0)
    fresh.querySelectorAll<HTMLElement>(links)[focused]!.focus();
  announcer.textContent = fresh.querySelector("h1")!.textContent;
  preload();
}

/** Steps from the photo asked for last, so quick presses add up. */
const step = (by: number) => void show(beside(wanted, by), true);

document.addEventListener("click", (event) => {
  if (event.button || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.shiftKey || !(event.target instanceof Element)) return;
  const link = event.target.closest('a[rel="prev"], a[rel="next"]');
  if (!link) return;
  event.preventDefault();
  step(link.getAttribute("rel") === "prev" ? -1 : 1);
});
addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key === "ArrowLeft") step(-1);
  else if (event.key === "ArrowRight") step(1);
  else return;
  event.preventDefault();
});
addEventListener("popstate", () => void show(here(), false));
preload();
