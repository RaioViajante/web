# root architecture

a Next.js app, deployed on its own at raioviajante.com.

- `lib/routes.ts` declares every page; the [README](../README.md) lists them. Root also serves the
  cases' static demos under `/work/`.
- Dump, docs, lab and roll are separate apps on their own subdomains. Root links to them by URL and
  never imports their source code.
- `app/layout.tsx` imports `@raioviajante/design/styles.css` and renders the shared `<Behavior />`
  script. Pages use the shared `Shell` through `components/RootShell.tsx`.
- The shell, page parts, footer, artwork, sound and search come from the package. Root-specific
  styles and content stay in this app.

## rendering

Every page is rendered per request: the layout calls `connection()` so each document gets its own
CSP nonce. Responses are not cached.

## latest writing

- Home reads dump's public RSS feed in `lib/writing.ts`. It is a read-only integration; publishing
  still happens in dump.
- The feed request is cached and revalidated after 60 seconds, so new posts appear without
  redeploying root, on a visit after dump's feed is deployed and the cache refreshes.
- In English, a small known-post list keeps the section populated if the feed is unavailable.
- Portuguese reads dump's `/pt/rss.xml`, only while dump participates in Portuguese (it does today).
  Otherwise, or if the feed fails, it says so in Portuguese and links the English dump, labelled. It
  never shows English posts as Portuguese content.

## portuguese tree (pt-BR)

Every page exists in Portuguese under `/pt`, and root participates in Portuguese through `site/`.
The contract is [i18n.md](../../../docs/i18n.md).

- **Route registry.** `lib/routes.ts` declares which pages exist in which locale. Navigation,
  metadata, counterparts (`hreflang`), the sitemap, social cards and the search index all derive
  from it. `tests/routes.test.mjs` (Node's built-in runner) checks that every declared path is a
  built page and every built page is declared, plus the shared inventory rules.
- **Copy.** Portuguese editorial copy is root's own, in `lib/pt.ts`. Shared UI strings come from the
  `packages/design` catalog. English-only destinations are named as such in words and carry
  `hreflang="en"`.
- **Legal.** Terms and Privacy are translations of the English pages. No review by a lawyer is
  recorded and no page says which language prevails. The shared rules are in
  [i18n.md](../../../docs/i18n.md#legal-pages).
- **Locale.** The proxy sets `x-locale` from the URL, overwriting any client value. The one root
  layout renders `<html lang>` from it.
- **404.** `app/not-found.tsx` answers every miss in the language of the URL, with a real 404 and
  server-rendered HTML. Do not call `notFound()` from a root page: in Next.js 16 it produces a
  generic error document without `lang`.
- **Search.** `/pt/search-index.json` is static and lists only the published Portuguese pages
  (`locale: "pt-BR"`). The shared Portuguese search page reads it.

## read next

<pre>
<a href="design.md">design.md</a> ··········· what root adds to the shared design
<a href="../../../docs/architecture.md">architecture.md</a> ····· how the whole repository fits
</pre>
