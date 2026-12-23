# link checks

no broken links, no missing files: what is checked, and how to read a failure.

```
pnpm links:test ········ no build needed; part of pnpm validate
pnpm links:check ······· links:test, then a crawl of the local builds; blocks in CI
pnpm links:external ···· the same crawl, then asks external sites; never blocks in CI
```

`links:test` covers extraction and classification, relative links and anchors in the
repository's Markdown, and go's shortcuts against Root's links and the sites' route files
(`links/go-links.test.mjs`).

## what is crawled

Every sitemap page of root, dump, docs and lab, plus each app's `/search`. Links to any of
those four production hosts are mapped to the local server, so no DNS or internet is
needed. The 404 pages are not crawled.

Roll is not part of the crawl: `e2e/roll.spec.ts` resolves its internal links and files.
Links to roll and go count as external.

## one commit, no deployed content

Root shows dump's latest posts from dump's RSS at request time. The local servers
(`security/local-servers.mjs`) start Root with `DUMP_FEED_ORIGIN` set to the local dump, so
Root links what this commit publishes. Without that, removing a post would fail the crawl
until the removal was deployed.

- Root honours only a loopback `http` origin (`feedSourceOrigin` in
  `apps/root/lib/writing.ts`). Production never sets it and reads the deployed feed.
- A server already listening on a port is reused as it is, without this setting. Stop a
  running `next start` before trusting a crawl.

## internal links

Each distinct destination must answer 200. These fail:

- a 404, a malformed URL or an unsupported scheme;
- a `localhost`, private-address or `*.vercel.app` URL, or an external link that is not https;
- a `mailto:` that is not an address;
- a **redirect**: link to the destination, not to something that redirects. That includes
  trailing slashes: root and dump use `/x`, docs and lab use `/x/`;
- a fragment, on the same page or another, whose id does not exist in the real document.

No link is exempt. The one escape is `pendingRoutes` in `links/check.mjs`, for a route that
another open pull request creates: it allows a 404 only, is printed on every run, and is
empty now.

## known redirects

Read from dump's own config, not from a copy. Both are 308:

```
dump /about ···· root /about
dump /uses ····· root /setup
```

The check confirms they exist, are permanent and point where the config says. A link _to_
one of them still fails.

## first-party resources

Stylesheets, scripts, icons, the manifest, font and image preloads, `<img>` and `srcset`,
and `url()` inside stylesheets must be served by our own hosts, answer 200, be non-empty and
have a sensible content type.

`security/verify-http.mjs` checks headers and CSP on a sample of assets, and
`seo/verify-metadata.mjs` checks social images and icons.

## external links

The crawl validates only their syntax: absolute `https`, public host. `links:external` also
requests each one with a timeout and reports:

```
2xx ·············· ok
403, 429, 999 ···· blocked or rate limited
404, 410 ········· likely broken
no answer ········ unreachable
anything else ···· unexpected
```

None of these fails the run: remote availability is not ours to gate on. A broken internal
link still does.

## failures

```
[docs] / (+8 more): /projects/sweep/#missing-id: no element with that id
[docs] /: link to the redirect /about; link to https://raioviajante.com/about directly
```

Exit code 1 is a broken link; 2 means the apps could not start and nothing was checked.
