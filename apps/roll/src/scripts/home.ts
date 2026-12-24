import { reducedMotionQuery } from "@raioviajante/design/reduced-motion";

const EVERY = 2600;
const home = document.querySelector<HTMLElement>("[data-home]")!;
const link = home.querySelector<HTMLAnchorElement>("[data-open]")!;
const caption = home.querySelector<HTMLElement>("[data-caption]")!;
const announcer = home.querySelector<HTMLElement>("[data-status]")!;
const slots = [...link.children];
const count = slots.length;
const wrap = (i: number) => (i + count) % count;
const motion = reducedMotionQuery();

/** The photo at a position; the first request for it starts its download. */
function frame(i: number) {
  const slot = slots[i]!;
  if (!(slot instanceof HTMLTemplateElement)) return slot as HTMLImageElement;
  const image = document.importNode(slot.content, true)
    .firstElementChild as HTMLImageElement;
  slot.replaceWith(image);
  slots[i] = image;
  return image;
}
const ready = (i: number) =>
  frame(i)
    .decode()
    .catch(() => {});

let current = 0;
let wanted = 0;
let playing = true;
let timer = 0;

async function show(i: number) {
  wanted = i;
  await Promise.all([ready(i), ready(wrap(i - 1))]);
  if (wanted !== i) return;
  current = i;
  // The photo before it stays underneath, like a pile.
  slots.forEach((slot, j) => {
    if (slot instanceof HTMLTemplateElement) return;
    if (j === i) slot.setAttribute("data-state", "current");
    else if (j === wrap(i - 1)) slot.setAttribute("data-state", "under");
    else slot.removeAttribute("data-state");
  });
  const { photo, title = "" } = frame(i).dataset;
  link.href = `/photo/${photo}/`;
  link.setAttribute("aria-label", `Open ${title}`);
  caption.textContent = `${title.toLowerCase()} · favorite ${i + 1} of ${count}`;
  schedule();
}

/** Waits while the tab is hidden or the keyboard is on the photo or the arrows. */
function schedule() {
  clearTimeout(timer);
  if (!playing || motion.matches || document.hidden) return;
  if (home.querySelector("main :focus-visible")) return;
  void ready(wrap(current + 1));
  timer = window.setTimeout(() => void show(wrap(current + 1)), EVERY);
}

/** Changing the photo by hand stops the slideshow. */
function step(by: number) {
  playing = false;
  clearTimeout(timer);
  // Said aloud only when changed by hand, never by the slideshow.
  const asked = wrap(wanted + by);
  void show(asked).then(() => {
    if (current === asked) announcer.textContent = caption.textContent;
  });
}

for (const button of home.querySelectorAll<HTMLElement>("[data-step]"))
  button.addEventListener("click", () => step(Number(button.dataset.step)));
addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key === "ArrowLeft") step(-1);
  else if (event.key === "ArrowRight") step(1);
  else return;
  event.preventDefault();
});
motion.addEventListener("change", schedule);
document.addEventListener("visibilitychange", schedule);
home.addEventListener("focusin", schedule);
home.addEventListener("focusout", () => setTimeout(schedule));
schedule();
