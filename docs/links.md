# Link and resource checks

`pnpm links:check` crawls the local production builds (no DNS or internet) and
fails on a broken internal link or first-party resource. It first runs
`pnpm links:test`, the tests that need no build: extraction and classification,
relative Markdown links, and go's shortcuts against Root's links and the sites'
route files (`links/go-links.test.mjs`). Only those are part of `pnpm validate`.
`pnpm links:external` adds an observational check of external links.

## What is crawled

Every sitemap page of the four apps plus each app's `/search` page. Links on
any of the four production hosts are mapped to the matching local server, so
`https://docs.raioviajante.com/...` is checked against the local docs build. The
404 pages are not crawl targets. Roll is not part of this check: `e2e/roll.spec.ts`
resolves its internal links and files.

## One commit, no deployed content

Root renders Dump's latest posts from Dump's RSS at request time. The local
servers (`security/local-servers.mjs`, shared by every runtime check) start Root
with `DUMP_FEED_ORIGIN` set to the local Dump, so Root links what this commit's
Dump publishes rather than what production still serves. Without that, removing
a post fails the crawl until the removal is deployed. Root honours only a
loopback `http` origin (`feedSourceOrigin` in `apps/root/lib/writing.ts`);
production never sets it and keeps reading the deployed feed. No link is
exempted: a link to a missing page still fails. A server already listening on
a port is reused as it is, without this setting, so stop a locally running
`next start` before trusting a crawl.

## Internal links

Each distinct destination must answer 200. Fails: a 404, a malformed URL, a
`localhost`, private-address or `*.vercel.app` URL, a non-https external link,
an unsupported scheme, a `mailto:` that is not an address, and a **redirect**:
an internal link must point at the destination, not at something that
redirects, including a missing or extra trailing slash (the Next apps redirect
`/x/` to `/x`; the Astro apps use `/x/`, so their links must end in a slash).
Fragments are checked against the real target document, same page or another:
a docs heading link or the dump "on this page" list that points at an id that
does not exist fails. `mailto:` links are syntax-checked.

## Known redirects

Taken from the app's own config, not from a copy: dump's `/about` goes to the root
`/about` and `/uses` to the root `/setup` (both 308). The check confirms they
still exist, are permanent, point where the config says and land on a live page;
a link _to_ one of them still fails, so content links to the destination.

## First-party resources

Stylesheets, scripts, icons, the manifest, font and image preloads, `<img>` and
`srcset`, and the `url()` references inside stylesheets (fonts, images) must be
served from the app itself, answer 200, be non-empty and have a sensible content
type. `security/verify-http.mjs` checks headers and CSP on a sample of assets and
`seo/verify-metadata.mjs` checks social images and icons; this one follows what
the pages actually reference.

## External links

The deterministic gate only validates their syntax (absolute `https`, public
host). `pnpm links:external` also requests each one with a timeout,
reports 2xx as ok, 403/429/999 as "blocked or rate limited", 404/410 as "likely
broken" and anything else as unexpected, and **never fails the run**: remote
availability is not ours to gate on.

## Failures

```
[docs] / (+8 more): /projects/sweep/#missing-id: no element with that id
[docs] /: link to the redirect /about; link to https://raioviajante.com/about directly
```
