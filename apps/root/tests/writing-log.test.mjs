import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

// Node's native TypeScript support does not resolve Next's extensionless imports.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      specifier.endsWith("/site/locales") ||
      specifier.endsWith("/site/sites")
    )
      return nextResolve(`${specifier}.ts`, context);
    return nextResolve(specifier, context);
  },
});

const { localeParticipation } = await import("../../../site/locales.ts");
const { getLatestWriting, getRecentPosts } = await import("../lib/writing.ts");

// What visitors saw before the warnings existed, and must keep seeing.
const fallback = [
  {
    title: "Translating the Site Without Pretending Everything Already Exists",
    url: "https://dump.raioviajante.com/posts/translating-the-site-without-pretending-everything-already-exists",
    date: "2026-10-19",
  },
  {
    title: "I Gave One Operation More Than One Deadline",
    url: "https://dump.raioviajante.com/posts/gave-one-operation-more-than-one-deadline",
    date: "2026-09-27",
  },
  {
    title: "I Kept Building and Stopped Writing It Down",
    url: "https://dump.raioviajante.com/posts/kept-building-and-stopped-writing-it-down",
    date: "2026-09-27",
  },
];

const post = (path) =>
  `<rss><channel><item><title>A post</title><link>https://dump.raioviajante.com${path}</link><pubDate>Mon, 19 Oct 2026 00:00:00 GMT</pubDate></item></channel></rss>`;

/** Runs `read` against a stubbed fetch and returns its result and the lines it logged. */
async function observe(t, fetchStub, read) {
  const fetchMock = t.mock.method(globalThis, "fetch", fetchStub);
  const out = t.mock.method(console, "log", () => {});
  const result = await read();
  const lines = out.mock.calls.map((call) => JSON.parse(call.arguments[0]));
  out.mock.restore();
  fetchMock.mock.restore();
  return { result, lines };
}

const failures = [
  {
    name: "an HTTP error",
    fetch: async () => new Response("down", { status: 503 }),
    event: "writing_feed_http_error",
    extra: { status: 503 },
  },
  {
    name: "a timeout",
    // The real rejection of AbortSignal.timeout, without the five seconds.
    fetch: async () => {
      const signal = AbortSignal.timeout(0);
      await new Promise((resolve) =>
        signal.addEventListener("abort", resolve, { once: true }),
      );
      throw signal.reason;
    },
    event: "writing_feed_timeout",
    error: "TimeoutError",
  },
  {
    name: "a network error",
    fetch: async () => {
      throw new TypeError("fetch failed", { cause: { code: "ENOTFOUND" } });
    },
    event: "writing_feed_network_error",
    error: "TypeError",
  },
  {
    name: "a feed without posts",
    fetch: async () => new Response("<rss><channel></channel></rss>"),
    event: "writing_feed_empty",
  },
];

for (const { name, fetch, event, extra = {}, error } of failures)
  for (const [locale, feed, expected] of [
    ["en", "/rss.xml", { state: "ready", posts: fallback }],
    ["pt-BR", "/pt/rss.xml", { state: "unavailable" }],
  ])
    test(`${name} keeps the ${locale} fallback and logs one warning`, async (t) => {
      const { result, lines } = await observe(t, fetch, () =>
        getLatestWriting(locale),
      );
      assert.deepEqual(result, expected);
      assert.equal(lines.length, 1);
      const [{ error: logged, env, ...line }] = lines;
      assert.equal(typeof env, "string");
      assert.deepEqual(line, {
        app: "root",
        level: "warn",
        event,
        msg: `Dump feed ${feed} is not usable; the page shows its fallback`,
        ...extra,
      });
      assert.equal(logged?.name, error);
    });

test("getRecentPosts itself returns the same fallback list", async (t) => {
  const { result } = await observe(t, failures[0].fetch, getRecentPosts);
  assert.deepEqual(result, fallback);
});

test("a feed that works logs nothing", async (t) => {
  for (const [locale, path] of [
    ["en", "/posts/a"],
    ["pt-BR", "/pt/posts/a"],
  ]) {
    const { result, lines } = await observe(
      t,
      async () => new Response(post(path)),
      () => getLatestWriting(locale),
    );
    assert.equal(result.state, "ready");
    assert.equal(result.posts.length, 1);
    assert.deepEqual(lines, []);
  }
});

test("a locale Dump does not publish is intentional, not a warning", async (t) => {
  const previous = localeParticipation.dump["pt-BR"];
  t.after(() => {
    localeParticipation.dump["pt-BR"] = previous;
  });
  localeParticipation.dump["pt-BR"] = false;
  const { result, lines } = await observe(t, failures[0].fetch, () =>
    getLatestWriting("pt-BR"),
  );
  assert.deepEqual(result, { state: "unavailable" });
  assert.deepEqual(lines, []);
});
