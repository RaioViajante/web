import assert from "node:assert/strict";
import test from "node:test";
import { hostOrigins } from "../site/sites.ts";
import { contentSecurityPolicy, securityHeaders } from "./headers.ts";
import {
  certificateProblems,
  deployedHosts,
  headerProblems,
  minCertificateDays,
  readXml,
  responseProblems,
  rssProblems,
  withRetry,
} from "./verify-production.mjs";

// The pure parts only: nothing here uses the network.
const nonce = "AAAAAAAAAAAAAAAAAAAAAA==";
const served = (site) =>
  new Headers([
    ...securityHeaders(site).map(({ key, value }) => [key, value]),
    [
      "Content-Security-Policy",
      contentSecurityPolicy(
        site,
        ["root", "dump"].includes(site) ? nonce : undefined,
      ),
    ],
  ]);

test("the check visits every deployed host, and no host before it ships", () => {
  assert.deepEqual(deployedHosts, [
    "root",
    "dump",
    "docs",
    "lab",
    "roll",
    "go",
    "listen",
  ]);
});

test("a page must answer its status without redirecting", () => {
  assert.deepEqual(responseProblems({ status: 200 }, { status: 200 }), []);
  assert.deepEqual(
    responseProblems(
      { status: 308, location: "https://example.com/" },
      { status: 200 },
    ),
    ["status 308 to https://example.com/, expected 200"],
  );
  assert.equal(responseProblems({ status: 500 }, { status: 200 }).length, 1);
});

test("a redirect must keep its status and its destination", () => {
  const expected = { status: 307, location: "https://example.com" };
  for (const location of ["https://example.com", "https://example.com/"])
    assert.deepEqual(responseProblems({ status: 307, location }, expected), []);
  for (const location of ["https://example.com.evil.example", "/", null])
    assert.equal(
      responseProblems({ status: 307, location }, expected).length,
      1,
      String(location),
    );
  assert.equal(
    responseProblems({ ...expected, status: 308 }, expected).length,
    1,
  );
});

test("every host passes with exactly the headers of security/headers.ts", () => {
  for (const site of Object.keys(hostOrigins))
    assert.deepEqual(headerProblems(site, served(site)), [], site);
});

test("a missing or different header fails on every host", () => {
  for (const site of Object.keys(hostOrigins))
    for (const key of [...served(site).keys()]) {
      const missing = served(site);
      missing.delete(key);
      assert.equal(headerProblems(site, missing).length, 1, `${site} ${key}`);
      const changed = served(site);
      changed.set(key, "something else");
      assert.equal(headerProblems(site, changed).length, 1, `${site} ${key}`);
    }
});

test("root and dump need a nonce, and the static hosts must not have one", () => {
  for (const site of ["root", "dump"]) {
    const headers = served(site);
    headers.set("Content-Security-Policy", contentSecurityPolicy(site));
    assert.deepEqual(headerProblems(site, headers), ["the CSP has no nonce"]);
  }
  const docs = served("docs");
  docs.set("Content-Security-Policy", contentSecurityPolicy("docs", nonce));
  assert.equal(headerProblems("docs", docs).length, 1);
});

test("a certificate fails once Vercel's renewal window has passed", () => {
  const now = new Date("2026-12-24T00:00:00Z");
  const inDays = (days) =>
    new Date(now.getTime() + days * 86_400_000).toUTCString();
  assert.equal(minCertificateDays, 14);
  for (const days of [90, 21, 14])
    assert.deepEqual(certificateProblems(inDays(days), now), [], `${days}`);
  for (const days of [13.9, 1, -1])
    assert.equal(certificateProblems(inDays(days), now).length, 1, `${days}`);
  // The form Node's getPeerCertificate() reports.
  assert.deepEqual(certificateProblems("Feb 12 09:33:22 2027 GMT", now), []);
  assert.equal(certificateProblems(undefined, now).length, 1);
});

const feed = `<?xml version="1.0" encoding="UTF-8"?>
<!-- a comment with <tags> & more -->
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>dump &amp; more &#8212; &#x2014;</title>
    <atom:link href="https://example.com/rss.xml?a=1&amp;b=2" rel='self' />
    <item><title><![CDATA[a < b && c]]></title><link>https://example.com/a</link></item>
  </channel>
</rss>
`;

test("a well-formed feed passes", () => {
  assert.deepEqual(rssProblems(feed), []);
  assert.deepEqual(rssProblems(`\ufeff${feed}`), []);
  assert.ok(readXml(feed).paths.has("rss/channel/atom:link"));
});

test("a broken feed fails", () => {
  for (const [name, text] of Object.entries({
    empty: "",
    "an HTML page": "<!DOCTYPE html><html><body><p>hi</body></html>",
    truncated: feed.slice(0, -20),
    "a bare ampersand": feed.replace("&amp; more", "& more"),
    "a bare ampersand in an attribute": feed.replace("&amp;b", "&b"),
    "crossed tags": feed.replace("</link></item>", "</item></link>"),
    "an unquoted attribute": feed.replace('"2.0"', "2.0"),
    "a repeated attribute": feed.replace("rel='self'", "rel='self' rel='x'"),
    "an unclosed CDATA": feed.replace("]]>", ""),
    "two roots": `${feed}<rss/>`,
    "trailing text": `${feed}oops`,
    "leading space before the declaration": ` ${feed}`,
    "a control character": feed.replace("dump", "du\u0008mp"),
    "no items": feed.replace(/<item>.*<\/item>/, ""),
    "another document": "<feed><title>x</title></feed>",
  }))
    assert.notDeepEqual(rssProblems(text), [], name);
});

test("a check is retried once, on an error or a bad answer, and no more", async () => {
  const run = async (answers) => {
    let calls = 0;
    const result = await withRetry(
      async () => {
        const answer = answers[calls++];
        if (answer instanceof Error) throw answer;
        return answer;
      },
      (status) => status >= 500,
      0,
    ).catch((error) => error.message);
    return [result, calls];
  };
  assert.deepEqual(await run([200]), [200, 1]);
  assert.deepEqual(await run([404]), [404, 1]);
  assert.deepEqual(await run([503, 200]), [200, 2]);
  assert.deepEqual(await run([new Error("reset"), 200]), [200, 2]);
  assert.deepEqual(await run([503, 503, 200]), [503, 2]);
  assert.deepEqual(await run([new Error("a"), new Error("b")]), ["b", 2]);
});
