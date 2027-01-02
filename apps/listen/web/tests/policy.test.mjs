import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const read = (file) => readFile(new URL("../" + file, import.meta.url), "utf8");

test("the crawler can see noindex pages without discovering an API or sitemap", async () => {
  assert.match(
    await read("src/components/ListenLayout.astro"),
    /content="noindex, nofollow"/,
  );
  const robots = await read("public/robots.txt");
  assert.match(robots, /^Disallow: \/api\/$/m);
  assert.doesNotMatch(robots, /^Sitemap:/im);
});

test("Vercel forwards the API path and opts it out of external rewrite caching", async () => {
  const config = JSON.parse(await read("vercel.json"));
  const [rewrite] = config.rewrites;
  assert.equal(rewrite.source, "/api/:path*");
  const destination = new URL(rewrite.destination);
  assert.equal(destination.protocol, "https:");
  assert.match(destination.hostname, /^listen-api-[a-z0-9-]+\.a\.run\.app$/);
  assert.equal(destination.pathname, "/api/:path*");
  assert.deepEqual(
    config.headers.find(({ source }) => source === rewrite.source).headers,
    [{ key: "x-vercel-enable-rewrite-caching", value: "0" }],
  );
  const pages = new RegExp("^" + config.headers[1].source + "$");
  assert.ok(pages.test("/privacy"));
  assert.ok(!pages.test("/api/auth/callback/github"));
});
