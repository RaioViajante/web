# production origin

where dump lives and which setting decides its URLs.<br>
the canonical origin is `https://dump.raioviajante.com`.

## how the origin is chosen

`resolveSiteUrl()` in `lib/site.ts` takes the first one that is set:

1. `NEXT_PUBLIC_SITE_URL`: `https://dump.raioviajante.com` in production.
2. `VERCEL_PROJECT_PRODUCTION_URL`: Vercel's automatic production host.
3. `http://localhost:3000`: local development.

Metadata, canonicals, Open Graph URLs, structured data, the feeds' links,
`robots.txt` and the sitemap all derive from `site.url` or `absoluteUrl()`. That
one variable is enough; do not build URLs anywhere else.
`tests/site-origin.test.ts` checks the order and the production output.

Two deliberate exceptions:

- RSS GUIDs use the fixed production host from `site/`, whatever the build or
  deploy host, so they never change (`lib/rss-identity.ts`).
- The site-level Open Graph data in `app/layout.tsx` has no `url`, and the layout
  sets no canonical. An inherited one would point every page at the home page.

## Vercel

```text
project ··········· dump
root directory ···· apps/dump
deploys from ······ main of RaioViajante/web, by Vercel's Git integration
domain ············ dump.raioviajante.com, added and verified
environment ······· NEXT_PUBLIC_SITE_URL, on Production only
```

The apex `raioviajante.com` and `www` belong to root's project, not to this one.

## Cloudflare DNS

The record in the `raioviajante.com` zone:

```text
type ············ CNAME
name ············ dump
target ·········· 1d6a74d940b03953.vercel-dns-017.com.
proxy status ···· DNS only
TTL ············· Auto
```

The target is the project-specific value Vercel gave when the domain was added.

## read next

<pre>
<a href="../../../docs/deployment.md">deployment.md</a> ····· how every app ships
<a href="../../../docs/development.md#environment-variables">development.md</a> ···· the variable, locally
<a href="../../../docs/operations.md">operations.md</a> ····· checks before and after a push
</pre>
