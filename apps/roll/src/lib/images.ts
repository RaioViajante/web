import type { ImageMetadata } from "astro";
import { getImage } from "astro:assets";
import type { Photo } from "./photos";

const files = import.meta.glob<{ default: ImageMetadata }>("../photos/*.webp", {
  eager: true,
});

const WIDTHS = [160, 320, 640, 1040];

/**
 * The generated sizes of a photo up to `max` pixels wide. The file itself is
 * the largest one and is served as it is, never compressed a second time.
 */
export async function sources(photo: Photo, max = Infinity) {
  const file = files[`../photos/${photo.slug}.webp`]!.default;
  const sizes = await Promise.all(
    WIDTHS.filter((width) => width < file.width && width <= max).map(
      async (width) => ({
        width,
        src: (await getImage({ src: file, width, format: "webp", quality: 82 }))
          .src,
      }),
    ),
  );
  if (file.width <= max) sizes.push({ width: file.width, src: file.src });
  return {
    src: sizes.at(-1)!.src,
    srcset: sizes.map(({ src, width }) => `${src} ${width}w`).join(", "),
  };
}
