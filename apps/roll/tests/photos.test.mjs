import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { favorites, fit, photos } from "../src/lib/photos.ts";

const folder = new URL("../src/photos/", import.meta.url);

/** The chunk names of a WebP file, and its pixel size. */
function webp(file) {
  assert.equal(file.toString("latin1", 0, 4), "RIFF");
  const chunks = [];
  let size;
  for (let at = 12; at + 8 <= file.length;) {
    const name = file.toString("latin1", at, at + 4);
    const body = at + 8;
    chunks.push(name);
    if (name === "VP8X")
      size = [
        file.readUIntLE(body + 4, 3) + 1,
        file.readUIntLE(body + 7, 3) + 1,
      ];
    else if (name === "VP8 " && !size)
      size = [
        file.readUInt16LE(body + 6) & 0x3fff,
        file.readUInt16LE(body + 8) & 0x3fff,
      ];
    else if (name === "VP8L" && !size) {
      const bits = file.readUInt32LE(body + 1);
      size = [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
    }
    const length = file.readUInt32LE(at + 4);
    at = body + length + (length % 2);
  }
  return { chunks, size };
}

test("every photo has its file, and every file its entry", async () => {
  const files = (await readdir(folder)).filter((name) => name !== "LICENSE");
  assert.deepEqual(files.sort(), photos.map((p) => `${p.slug}.webp`).sort());
});

for (const photo of photos)
  test(`${photo.slug}: no metadata, and the size is the file's`, async () => {
    const { chunks, size } = webp(
      await readFile(new URL(`${photo.slug}.webp`, folder)),
    );
    // The privacy page promises that location is removed.
    assert.ok(
      !chunks.includes("EXIF") && !chunks.includes("XMP "),
      `${chunks}`,
    );
    assert.deepEqual(size, [photo.width, photo.height]);
  });

test("every entry is complete", () => {
  assert.equal(new Set(photos.map((p) => p.slug)).size, photos.length);
  for (const photo of photos) {
    assert.match(photo.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(["fav", "try", "style", "experiment"].includes(photo.kind));
    for (const key of ["title", "edit", "note", "story"])
      assert.ok(photo[key].trim(), `${photo.slug}: ${key}`);
    if (photo.kind === "fav") assert.ok(photo.favorite, photo.slug);
    if (photo.kind === "try") assert.ok(!photo.favorite, photo.slug);
  }
  assert.ok(favorites.length > 1);
});

test("fit keeps the proportions inside the box", () => {
  const photo = { width: 1200, height: 1600 };
  assert.deepEqual(fit(photo, 720, 600), { width: 450, height: 600 });
  assert.deepEqual(fit(photo, 320, 600), { width: 320, height: 427 });
});
