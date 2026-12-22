import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { siteOrigins } from "../../../site/sites.ts";

// Writes the redirects of vercel.json from links.json. The headers in the same
// file belong to security/sync-vercel.mjs; each script leaves the other's key alone.

/** `permanent: false` is a 307 on Vercel, so a destination can change later. */
export function redirectsFor(links) {
  return [["", siteOrigins.root], ...Object.entries(links)].map(
    ([slug, destination]) => ({
      source: `/${slug}`,
      destination,
      permanent: false,
    }),
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const read = async (name) =>
    JSON.parse(await readFile(new URL(`../${name}`, import.meta.url), "utf8"));
  const config = await read("vercel.json");
  config.redirects = redirectsFor(await read("links.json"));
  await writeFile(
    new URL("../vercel.json", import.meta.url),
    `${JSON.stringify(config, null, 2)}\n`,
  );
}
