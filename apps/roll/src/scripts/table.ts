import { prefersReducedMotion } from "@raioviajante/design/reduced-motion";
import {
  CENTER,
  MIN_SCALE,
  eyeFor,
  keepNear,
  parallax,
  zoomAt,
  type View,
} from "../lib/table";

const table = document.querySelector<HTMLElement>("[data-table]")!;
const surface = table.querySelector<HTMLElement>("[data-surface]")!;
const pile = table.querySelector<HTMLElement>("[data-pile]")!;
const caption = table.querySelector<HTMLElement>("[data-caption]")!;
const total = table.dataset.total!;
const items = [...pile.querySelectorAll<HTMLAnchorElement>("a")].map(
  (link) => ({
    link,
    image: link.querySelector("img")!,
    depth: Number(link.dataset.depth),
    x: link.offsetLeft,
    y: link.offsetTop,
    width: link.offsetWidth,
    height: link.offsetHeight,
  }),
);

let size = { width: surface.clientWidth, height: surface.clientHeight };
/** The point of the screen the table is centered on. */
const middle = () => ({ x: size.width / 2, y: size.height * 0.49 });
function opening(): View {
  // The same two scales as the stylesheet, which draws the first paint.
  const scale = matchMedia("(max-width: 900px)").matches ? 0.45 : 0.68;
  const { x, y } = middle();
  return { x: x - CENTER.x * scale, y: y - CENTER.y * scale, scale };
}
let drawn = opening();
let target = { ...drawn };
let velocity = { x: 0, y: 0 };

// ---------- drawing: one loop, asleep while nothing moves ----------

let running = false;
function wake() {
  if (running) return;
  running = true;
  requestAnimationFrame(frame);
}

function frame() {
  if (!pointers.size && Math.hypot(velocity.x, velocity.y) > 0.05) {
    target.x += velocity.x;
    target.y += velocity.y;
    velocity.x *= 0.93;
    velocity.y *= 0.93;
  } else if (!pointers.size) velocity = { x: 0, y: 0 };
  target = keepNear(target, middle());
  const ease = prefersReducedMotion() ? 1 : 0.18;
  let moving = velocity.x !== 0 || velocity.y !== 0;
  for (const key of ["x", "y", "scale"] as const) {
    const left = target[key] - drawn[key];
    if (Math.abs(left) > (key === "scale" ? 0.0005 : 0.1)) {
      drawn[key] += left * ease;
      moving = true;
    } else drawn[key] = target[key];
  }
  draw();
  if (moving) requestAnimationFrame(frame);
  else {
    running = false;
    sharpen();
  }
}

function draw() {
  const { x, y } = middle();
  const eyeX = (x - drawn.x) / drawn.scale - CENTER.x;
  const eyeY = (y - drawn.y) / drawn.scale - CENTER.y;
  pile.style.transform = `translate3d(${drawn.x}px, ${drawn.y}px, 0) scale(${drawn.scale})`;
  for (const { link, depth } of items)
    link.style.transform = `translate3d(${parallax(depth, eyeX)}px, ${parallax(depth, eyeY)}px, 0)`;
}

/** Asks for a bigger file for the photos in view that outgrew theirs. */
function sharpen() {
  for (const { image, width } of items) {
    const shown = Math.round(width * drawn.scale);
    if (shown <= parseInt(image.sizes) * 1.1) continue;
    const box = image.getBoundingClientRect();
    if (
      box.right > 0 &&
      box.left < size.width &&
      box.bottom > 0 &&
      box.top < innerHeight
    )
      image.sizes = `${shown}px`;
  }
}

// ---------- pointers: one drags, two pinch ----------

const pointers = new Map<number, { x: number; y: number }>();
let travelled = 0;
let movedAt = 0;

/** The middle of the fingers, and how far apart they are. */
function grip() {
  const [a, b] = [...pointers.values()];
  if (!a) return { x: 0, y: 0, spread: 0 };
  if (!b) return { ...a, spread: 0 };
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    spread: Math.hypot(a.x - b.x, a.y - b.y),
  };
}

surface.addEventListener("pointerdown", (event) => {
  // ctrl+click is the context menu on a Mac.
  if (event.button || event.ctrlKey || pointers.size === 2) return;
  if (!pointers.size) travelled = 0;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  velocity = { x: 0, y: 0 };
  target = { ...drawn };
  movedAt = performance.now();
  table.dataset.dragging = "";
});

// On the window, so a drag goes on when the pointer leaves the table.
addEventListener("pointermove", (event) => {
  if (!pointers.has(event.pointerId)) return;
  // The button came up somewhere that did not tell us.
  if (event.pointerType === "mouse" && !event.buttons) return release(event);
  const before = grip();
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  const after = grip();
  const dx = after.x - before.x;
  const dy = after.y - before.y;
  travelled +=
    Math.abs(dx) + Math.abs(dy) + Math.abs(after.spread - before.spread);
  target.x += dx;
  let glide = dy;
  // Zoomed all the way out, a finger scrolls the page, as the wheel does.
  if (
    event.pointerType === "touch" &&
    pointers.size === 1 &&
    target.scale <= MIN_SCALE + 0.001
  ) {
    scrollBy(0, -dy);
    glide = 0;
  } else target.y += dy;
  if (before.spread && after.spread) {
    const box = surface.getBoundingClientRect();
    target = zoomAt(
      target,
      after.x - box.left,
      after.y - box.top,
      after.spread / before.spread,
    );
  }
  target = keepNear(target, middle());
  drawn = { ...target };
  const now = performance.now();
  const elapsed = Math.max(1, now - movedAt);
  velocity =
    pointers.size === 1
      ? { x: (dx * 16) / elapsed, y: (glide * 16) / elapsed }
      : { x: 0, y: 0 };
  movedAt = now;
  wake();
});

function release(event: PointerEvent) {
  if (!pointers.delete(event.pointerId)) return;
  if (pointers.size) return;
  delete table.dataset.dragging;
  if (prefersReducedMotion() || performance.now() - movedAt > 80)
    velocity = { x: 0, y: 0 };
  // The click that ends a drag must not open the photo under it.
  if (travelled > 4) {
    const stop = (click: Event) => {
      click.preventDefault();
      click.stopPropagation();
    };
    addEventListener("click", stop, { capture: true, once: true });
    setTimeout(() => removeEventListener("click", stop, { capture: true }));
  }
  wake();
}
addEventListener("pointerup", release);
addEventListener("pointercancel", release);

// ---------- wheel and keys ----------

surface.addEventListener(
  "wheel",
  (event) => {
    // Zoomed all the way out, the wheel goes on to the footer; on the way back
    // the page returns to the table before the table zooms.
    const page = document.scrollingElement!;
    if (
      !event.ctrlKey &&
      ((event.deltaY > 0 && target.scale <= MIN_SCALE + 0.001) ||
        (event.deltaY < 0 && page.scrollTop > 0))
    )
      return;
    event.preventDefault();
    const box = surface.getBoundingClientRect();
    const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : 1);
    velocity = { x: 0, y: 0 };
    target = zoomAt(
      target,
      event.clientX - box.left,
      event.clientY - box.top,
      // A trackpad pinch arrives as ctrl+wheel with much smaller steps than a
      // mouse wheel turned with ctrl held.
      Math.exp(
        event.ctrlKey
          ? -Math.max(-15, Math.min(15, pixels)) * 0.01
          : -pixels * 0.0015,
      ),
    );
    wake();
  },
  { passive: false },
);

const pans: Record<string, [number, number]> = {
  ArrowLeft: [120, 0],
  ArrowRight: [-120, 0],
  ArrowUp: [0, 120],
  ArrowDown: [0, -120],
};
surface.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const pan = pans[event.key];
  const zoom = { "+": 1.2, "=": 1.2, "-": 1 / 1.2 }[event.key];
  if (pan) {
    target.x += pan[0];
    target.y += pan[1];
  } else if (zoom) {
    const { x, y } = middle();
    target = zoomAt(target, x, y, zoom);
  } else return;
  event.preventDefault();
  velocity = { x: 0, y: 0 };
  wake();
});

// ---------- captions, focus, filters, resize ----------

for (const { link, depth, x, y, width, height } of items) {
  const name = () => {
    const favorite = "favorite" in link.dataset ? " · ♥ favorite" : "";
    caption.textContent =
      link.getAttribute("aria-label")!.toLowerCase() + favorite;
  };
  const clear = () => (caption.textContent = total);
  link.addEventListener("pointerenter", name);
  link.addEventListener("pointerleave", clear);
  link.addEventListener("blur", clear);
  link.addEventListener("focus", () => {
    name();
    // Bring a photo reached with the keyboard to the middle.
    if (!link.matches(":focus-visible")) return;
    // The browser scrolls to where the photo was; the table comes to it instead.
    requestAnimationFrame(() => scrollTo(0, 0));
    const eye = {
      x: eyeFor(x + width / 2, CENTER.x, depth),
      y: eyeFor(y + height / 2, CENTER.y, depth),
    };
    const center = middle();
    target.x = center.x - (CENTER.x + eye.x) * target.scale;
    target.y = center.y - (CENTER.y + eye.y) * target.scale;
    velocity = { x: 0, y: 0 };
    wake();
  });
}

const filters = [...table.querySelectorAll<HTMLElement>("[data-show]")];
for (const button of filters)
  button.addEventListener("click", () => {
    const only = button.dataset.show === "favorites";
    for (const other of filters)
      other.setAttribute("aria-pressed", String(other === button));
    for (const { link } of items)
      link.inert = only && !("favorite" in link.dataset);
  });

new ResizeObserver(() => {
  const before = middle();
  size = { width: surface.clientWidth, height: surface.clientHeight };
  const after = middle();
  for (const view of [drawn, target]) {
    view.x += after.x - before.x;
    view.y += after.y - before.y;
  }
  wake();
}).observe(surface);

table.dataset.live = "";
draw();
