import type { Photo } from "./photos.ts";

// The pile on the table. A seeded generator, so every build and every visitor
// gets the same arrangement.

/** The point of the world the table opens on, and that depth is measured from. */
export const CENTER = { x: 1511, y: 1032 };
export const MIN_SCALE = 0.35;
export const MAX_SCALE = 2.6;
/** How far from CENTER the middle of the screen may go. */
export const REACH = { x: 1300, y: 900 };

export interface Placement {
  x: number;
  y: number;
  width: number;
  height: number;
  z: number;
  /** 0.80 at the bottom of the pile, 1.25 on top. */
  depth: number;
}

export function layTable(photos: readonly Photo[]): Placement[] {
  let seed = 23;
  const random = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const placed = photos.map((photo, i) => {
    const long = photo.favorite ? 260 + random() * 90 : 150 + random() * 80;
    const scale = long / Math.max(photo.width, photo.height);
    const width = Math.round(photo.width * scale);
    const height = Math.round(photo.height * scale);
    // A loose spiral: they overlap near the middle.
    const angle = i * 2.39996 + random() * 0.6;
    const radius = 70 + Math.sqrt(i + 1) * 120 + random() * 60;
    return {
      x: Math.round(1500 + Math.cos(angle) * radius * 1.35 - width / 2),
      y: Math.round(1000 + Math.sin(angle) * radius * 0.85 - height / 2),
      width,
      height,
      z: Math.round(random() * 40) + (photo.favorite ? 20 : 0),
      depth: 1,
    };
  });
  placed
    .map((_, i) => i)
    .sort((a, b) => placed[a]!.z - placed[b]!.z || a - b)
    .forEach((i, rank) => {
      placed[i]!.depth = 0.8 + (0.45 * rank) / Math.max(1, placed.length - 1);
    });
  return placed;
}

export interface View {
  x: number;
  y: number;
  scale: number;
}

/** Zooms around a point of the screen, which stays where it is. */
export function zoomAt(
  view: View,
  px: number,
  py: number,
  factor: number,
): View {
  const scale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, view.scale * factor));
  return {
    x: px - ((px - view.x) / view.scale) * scale,
    y: py - ((py - view.y) / view.scale) * scale,
    scale,
  };
}

/**
 * Keeps the middle of the screen near the pile, so it is always a short drag away. The
 * limits leave room for every photo to be centered, drift included.
 */
export function keepNear(view: View, middle: { x: number; y: number }): View {
  const axis = (at: number, half: number, center: number, reach: number) => {
    const eye = (half - at) / view.scale - center;
    const kept = Math.max(-reach, Math.min(reach, eye));
    return kept === eye ? at : half - (kept + center) * view.scale;
  };
  return {
    x: axis(view.x, middle.x, CENTER.x, REACH.x),
    y: axis(view.y, middle.y, CENTER.y, REACH.y),
    scale: view.scale,
  };
}

/** How much further than the table a photo moves, along one axis. */
export const parallax = (depth: number, eye: number) => -(depth - 1) * eye;

/** Where the eye has to be, along one axis, for a photo to sit in the middle. */
export const eyeFor = (position: number, center: number, depth: number) =>
  (position - center) / depth;
