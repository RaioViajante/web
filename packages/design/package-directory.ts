import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const NAME = "@raioviajante/design";

function isDesign(manifest: string) {
  try {
    return JSON.parse(readFileSync(manifest, "utf8")).name === NAME;
  } catch {
    return false;
  }
}

/**
 * How many directories the repository root is above the working directory: two
 * for `apps/<site>`, three for `apps/listen/web`. The package is recognized by
 * its name, not by a folder that happens to be called packages/design.
 *
 * It starts from `process.cwd()` because `import.meta.url` is the bundled
 * chunk, not this file, in Astro's prerender. Callers write both paths out as
 * literals: Next.js finds the files a function needs by reading them in the
 * source, and Root and Dump read tokens.css on every request
 * (seo/function-traces.test.mjs).
 */
export function levelsToRoot(): 2 | 3 {
  if (isDesign(resolve(process.cwd(), "../../packages/design/package.json")))
    return 2;
  if (isDesign(resolve(process.cwd(), "../../../packages/design/package.json")))
    return 3;
  throw new Error(
    `${NAME} not found from ${process.cwd()}: run from apps/<site> or apps/listen/web`,
  );
}
