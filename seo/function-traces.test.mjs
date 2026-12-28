import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

// Root and Dump render each document on request, and its theme color comes from
// tokens.css. Vercel ships only the files Next.js traced, and Next finds this
// one by reading the literal paths in packages/design/theme-color.ts. A path it
// cannot read there still works locally and fails in production, so this looks
// at the traces of the build. Run after `pnpm -r build`.
const root = resolve(fileURLToPath(import.meta.url), "../..");
const needed = [
  "packages/design/package.json",
  "packages/design/styles/tokens.css",
];

// `_global-error` replaces the root layout, so it has no theme color.
const traces = (dir) =>
  readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter(
      (entry) =>
        entry.name === "page.js.nft.json" &&
        !entry.parentPath.endsWith("_global-error"),
    )
    .map((entry) => join(entry.parentPath, entry.name));

for (const app of ["root", "dump"])
  test(`${app}: every page's function carries the theme color's files`, () => {
    const directory = join(root, "apps", app, ".next/server/app");
    assert.ok(
      existsSync(directory),
      `build the app first (pnpm --filter @raioviajante/${app} build)`,
    );
    const pages = traces(directory);
    assert.ok(pages.length > 5, `${app}: ${pages.length} traces found`);
    for (const page of pages) {
      const files = new Set(
        JSON.parse(readFileSync(page, "utf8")).files.map((file) =>
          relative(root, resolve(dirname(page), file)),
        ),
      );
      for (const file of needed)
        assert.ok(files.has(file), `${relative(root, page)} lacks ${file}`);
    }
  });
