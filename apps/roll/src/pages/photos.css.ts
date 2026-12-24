import { favorites, fit, photos } from "../lib/photos";
import { layTable } from "../lib/table";

// Numbers that differ per photo. The CSP allows no style attributes, so they
// are written here at build time, and the layout needs no script.
export function GET() {
  const pile = layTable(photos);
  const rules = photos.flatMap((photo, i) => {
    const page = fit(photo, 720, 600);
    const { x, y, width, height, z } = pile[i]!;
    const home = fit(photo, 520, 470);
    const phone = fit(photo, 320, 440);
    return [
      `[data-photo="${photo.slug}"]{--ratio:${photo.width / photo.height};--page:${page.width}px}`,
      `.pile [data-photo="${photo.slug}"]{left:${x}px;top:${y}px;width:${width}px;height:${height}px;z-index:${z}}`,
      `.pile [data-photo="${photo.slug}"] img{animation-delay:${i * 30}ms}`,
      ...(favorites.includes(photo)
        ? [
            `.frame[data-photo="${photo.slug}"]{--home:${home.width}px;--phone:${phone.width}px}`,
          ]
        : []),
    ];
  });
  return new Response(`${rules.join("\n")}\n`, {
    headers: { "Content-Type": "text/css; charset=utf-8" },
  });
}
