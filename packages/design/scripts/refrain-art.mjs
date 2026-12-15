/**
 * Derives the Refrain card art from the approved handoff, which stays out of
 * the repository:
 *
 *   pnpm --filter @raioviajante/design refrain-art <card> <icon>
 *
 * `<card>` is the card's folder, with the bare tree and the dry vines in
 * `assets/`; `<icon>` is the garden's own 512-pixel icon. Run `project-icons`
 * afterwards: it derives the 128-pixel icon from the source written here. The
 * dotted paper, the ground and the falling leaves are drawn in CSS and SVG
 * (apps/root/components/projects/RefrainArt.tsx).
 */
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import sharp from "sharp";

const target = fileURLToPath(
  new URL("../assets/projects/refrain/", import.meta.url),
);
const iconSource = fileURLToPath(
  new URL("../assets/projects/source/refrain.webp", import.meta.url),
);

/** Sized for a card about 370 CSS pixels wide on a 2x screen. */
const images = [
  ["rf_tree.webp", "tree.webp", 480],
  ["rf_vine_top.webp", "vines.webp", 840],
];

async function main(card, icon) {
  if (!card || !icon) throw new Error("Pass the card folder and the icon file");
  await mkdir(target, { recursive: true });
  for (const [source, name, width] of images)
    await writeFile(
      join(target, name),
      await sharp(join(card, "assets", source))
        .resize({ width, withoutEnlargement: true, kernel: "lanczos3" })
        .webp({ quality: 72, alphaQuality: 80, effort: 6 })
        .toBuffer(),
    );
  await sharp(icon)
    .resize({ width: 384, kernel: "lanczos3" })
    .webp({ lossless: true, effort: 6 })
    .toFile(iconSource);
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  await main(process.argv[2], process.argv[3]);
