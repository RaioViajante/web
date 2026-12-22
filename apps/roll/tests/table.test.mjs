import assert from "node:assert/strict";
import test from "node:test";
import { photos } from "../src/lib/photos.ts";
import {
  MAX_SCALE,
  MIN_SCALE,
  CENTER,
  REACH,
  eyeFor,
  keepNear,
  layTable,
  parallax,
  zoomAt,
} from "../src/lib/table.ts";

const pile = layTable(photos);

test("the pile is the same every time and stays on the table", () => {
  assert.deepEqual(layTable(photos), pile);
  for (const { x, y, width, height } of pile) {
    assert.ok(x >= 0 && x + width <= 3000);
    assert.ok(y >= 0 && y + height <= 2000);
  }
});

test("favorites are bigger than the tries", () => {
  const long = (i) => Math.max(pile[i].width, pile[i].height);
  photos.forEach((photo, i) =>
    photo.favorite
      ? assert.ok(long(i) >= 260 && long(i) <= 350)
      : assert.ok(long(i) >= 150 && long(i) <= 230),
  );
});

test("depth follows the pile, from 0.80 to 1.25", () => {
  const sorted = [...pile].sort((a, b) => a.depth - b.depth);
  assert.equal(sorted[0].depth, 0.8);
  assert.equal(sorted.at(-1).depth, 1.25);
  for (let i = 1; i < sorted.length; i++)
    assert.ok(sorted[i].z >= sorted[i - 1].z);
});

test("zoom keeps the point under the cursor and stays in range", () => {
  const view = { x: 40, y: -20, scale: 0.68 };
  const next = zoomAt(view, 300, 200, 1.5);
  const world = (v) => (300 - v.x) / v.scale;
  assert.ok(Math.abs(world(next) - world(view)) < 1e-9);
  assert.equal(zoomAt(view, 0, 0, 100).scale, MAX_SCALE);
  assert.equal(zoomAt(view, 0, 0, 0.001).scale, MIN_SCALE);
});

test("the pile cannot be lost, and every photo can be centered", () => {
  const middle = { x: 720, y: 441 };
  const view = { x: 1e5, y: -1e5, scale: 1 };
  const kept = keepNear(view, middle);
  assert.equal(middle.x - kept.x - CENTER.x, -REACH.x);
  assert.equal(middle.y - kept.y - CENTER.y, REACH.y);
  assert.deepEqual(keepNear(kept, middle), kept);
  for (const { x, y, width, height, depth } of pile) {
    assert.ok(Math.abs(eyeFor(x + width / 2, CENTER.x, depth)) <= REACH.x);
    assert.ok(Math.abs(eyeFor(y + height / 2, CENTER.y, depth)) <= REACH.y);
  }
});

test("eyeFor brings a photo to the middle, its own drift included", () => {
  const eye = eyeFor(1900, 1511, 1.25);
  assert.ok(Math.abs(1900 + parallax(1.25, eye) - (1511 + eye)) < 1e-9);
});
