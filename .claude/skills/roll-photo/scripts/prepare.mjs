#!/usr/bin/env node
// Prepares one photo for apps/roll:
//   node .claude/skills/roll-photo/scripts/prepare.mjs <original> <slug> [--replace]
// Turns the pixels upright, converts to sRGB, limits the long side to 1600px
// (never enlarging) and writes src/photos/<slug>.webp with no metadata at all.
// The original is only read. HEIC needs macOS (sips); sharp comes with Astro.
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const fail = (message) => {
  console.error(message);
  process.exit(1);
};
const args = process.argv.slice(2);
const replace = args.includes("--replace");
const [input, slug, ...rest] = args.filter((arg) => arg !== "--replace");
if (!input || !slug || rest.length)
  fail("usage: prepare.mjs <original> <slug> [--replace]");
if (!existsSync(input)) fail(`no such file: ${input}`);
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) fail(`not a slug: ${slug}`);

const app = fileURLToPath(new URL("../../../../apps/roll/", import.meta.url));
const output = join(app, "src/photos", `${slug}.webp`);
if (existsSync(output) && !replace)
  fail(`${output} exists; pass --replace only to swap that photo`);

if (!existsSync(output) && replace) fail(`no photo to replace: ${output}`);

const astro = join(app, "node_modules/astro/package.json");
if (!existsSync(astro)) fail("run pnpm install first");
const sharp = createRequire(realpathSync(astro))("sharp");

const temporary = mkdtempSync(join(tmpdir(), "roll-photo-"));
let photo;
try {
  let source = input;
  if (/\.hei[cf]$/i.test(input)) {
    source = join(temporary, "photo.tiff");
    execFileSync("sips", ["-s", "format", "tiff", input, "--out", source], {
      stdio: ["ignore", "ignore", "inherit"],
    });
  }
  // sharp writes sRGB and drops EXIF, XMP and the color profile by default.
  photo = await sharp(source)
    .rotate()
    .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 90 })
    .toBuffer();
} finally {
  rmSync(temporary, { recursive: true, force: true });
}

// Checked before anything is written, so a failure never costs the old file.
const { width, height, exif, xmp, icc, iptc } = await sharp(photo).metadata();
if (exif || xmp || icc || iptc) fail("metadata survived; nothing was written");
const partial = `${output}.partial`;
writeFileSync(partial, photo);
renameSync(partial, output);

console.log(output);
console.log(
  `"width": ${width}, "height": ${height}  (${Math.round(photo.length / 1024)} KB)`,
);
if (Math.max(width, height) < 1600)
  console.log("smaller than 1600px: ask whether a larger original exists");
