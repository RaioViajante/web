import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { hostOrigins } from "../../../site/sites.ts";
import { redirectsFor } from "../scripts/sync.mjs";

// Whether a destination agrees with Root's links and the sites' routes is
// checked in links/go-links.test.mjs: an app does not import another app.
const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
const text = read("links.json");
const links = JSON.parse(text);
const config = JSON.parse(read("vercel.json"));

test("vercel.json redirects are the ones links.json generates", () => {
  assert.deepEqual(
    config.redirects,
    redirectsFor(links),
    "run pnpm --filter @raioviajante/go sync",
  );
});

test("the root path and every shortcut redirect temporarily", () => {
  assert.deepEqual(config.redirects[0], {
    source: "/",
    destination: hostOrigins.root,
    permanent: false,
  });
  for (const redirect of config.redirects)
    assert.equal(redirect.permanent, false, redirect.source);
});

test("shortcuts are lowercase, without spaces, and never repeated", () => {
  for (const slug of Object.keys(links))
    assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `"${slug}"`);
  // JSON.parse keeps only the last of two equal keys, so count them in the text.
  const written = [...text.matchAll(/"([^"]*)"\s*:/g)].map(([, slug]) => slug);
  assert.deepEqual(written, [...new Set(written)]);
  assert.equal(written.length, Object.keys(links).length);
});

test("no shortcut hides the 404 page or another served file", () => {
  const served = readdirSync(new URL("../public/", import.meta.url));
  assert.ok(served.includes("404.html"));
  const taken = new Set(served.flatMap((name) => [name, name.split(".")[0]]));
  assert.ok(taken.has("404"));
  for (const slug of Object.keys(links)) assert.ok(!taken.has(slug), slug);
});

test("every destination is https and does not point back here", () => {
  for (const [slug, destination] of Object.entries(links)) {
    const url = new URL(destination);
    assert.equal(url.protocol, "https:", slug);
    assert.notEqual(url.origin, hostOrigins.go, `${slug} would loop`);
  }
});

test("the 404 page is plain HTML that its CSP allows", () => {
  const html = read("public/404.html");
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<meta name="robots" content="noindex"/);
  assert.equal(html.match(/<h1\b/g)?.length, 1);
  assert.ok(html.includes(`<a href="${hostOrigins.root}">`));
  assert.doesNotMatch(html, /<(?:script|style|img)\b|\sstyle=|\son\w+=|\ssrc=/i);
  // Absolute, because the page answers for paths of any depth.
  assert.deepEqual(
    [...html.matchAll(/<link\b[^>]*href="([^"]+)"/g)].map(([, href]) => href),
    ["/404.css"],
  );
  assert.doesNotMatch(read("public/404.css"), /@import|@font-face|url\(/);
});

test("the app has no dependencies and no build", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
  assert.equal(pkg.scripts.build, undefined);
});
