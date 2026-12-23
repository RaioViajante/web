# seo metadata and structured data

what every page of the four sites tells search engines, and the checks that keep it true.

It covers root, dump, docs and lab. Roll is checked by `e2e/roll.spec.ts` (canonical URLs and
social image), and go publishes no pages.

```
seo/metadata.ts ··········· titles, canonicals, social tags, sitemap, robots, manifest
seo/locale.ts ············· hreflang clusters and Open Graph locales
seo/structured-data.ts ···· the shared person and the JSON-LD builders
seo/SeoHead.astro ········· head tags of docs and lab; root and dump use Next metadata
seo/llms.ts ··············· the llms.txt files
seo/metadata-policy.ts ···· the rules the checks apply
```

## what every page has

- One title, description and canonical URL on the production host. Titles and descriptions
  are unique across all pages of a language.
- `og:*` and `twitter:*` tags, with a generated social card that exists at its URL.
- `lang` and `og:locale` of the language it renders: English, or Portuguese under `/pt`.
- Icon links, the manifest and `theme-color` (the page background, read from
  `styles/tokens.css`).
- On dump, a link to the RSS feed of the page's own language.

## identity

One person, `https://raioviajante.com/#person`, defined in `identity` in
`seo/structured-data.ts`. Published facts: the handle `RaioViajante`, the home URL and the
GitHub profile `https://github.com/RaioViajante`. Nothing else is claimed.

- The full node, with `sameAs`, is on Root's English home only. Other pages that name the
  person embed a reference (`@id`, name, url), because search engines do not follow `@id`
  across documents.
- The GitHub links on the root and dump homes carry `rel="me"`.

## structured data

| App  | Page                | Nodes                            |
| ---- | ------------------- | -------------------------------- |
| root | `/`                 | `Person`, `WebSite`              |
| root | `/pt`               | `WebPage` (references `WebSite`) |
| dump | `/`                 | `WebSite`, `Blog`                |
| dump | `/posts/<slug>`     | `BlogPosting`                    |
| docs | `/`                 | `WebSite`                        |
| docs | documentation pages | `TechArticle`, `BreadcrumbList`  |
| lab  | `/`                 | `WebSite`                        |

Every other page publishes no JSON-LD, in any language, and the checks enforce it
(`expectedTypes`).

- **Portuguese pages** publish the same nodes as their English counterparts, except Root's
  home: `/pt` references the `WebSite` by `@id` from a `WebPage`, since the full `Person`
  belongs on the English home only ([i18n.md](i18n.md), "Structured data"). The homes of dump,
  docs and lab repeat their host's full nodes unchanged, with the English description.
  `checkEntityLanguages` fails when a full `WebSite` or `Blog` node differs between two pages.
- **Language.** `BlogPosting`, `TechArticle` and `WebPage` (also nested as
  `mainEntityOfPage`) state the rendered locale. `WebSite` and `Blog` state the set of shipped
  locales. `BreadcrumbList` and `Person` state none.
- **Dates on posts.** `datePublished` is the publication date. A post with an explicit
  `updatedAt` also gets `dateModified` and a sitemap `lastmod`; a post without one gets
  neither, because a publication date is not a modification date. RSS keeps the publication
  date.
- **Dates on docs.** `dateModified`, `lastmod` and the visible "last updated" line come only
  from an explicit `lastUpdated`; no page has one today. Git dates are not used: they record
  repository changes, not edits of the text. Docs claim no publication date.
- **Authors.** Dump's posts, and the root and dump sites, name the shared person. Docs and
  lab do not: no page says who writes them. The docs content `LICENSE` names a copyright
  holder, which is not an authorship statement. Adding an author or `copyrightHolder` there
  needs an explicit decision.
- **Breadcrumbs.** Docs list only real pages: `docs`, the page a sub-page is listed under,
  then the page. The visible breadcrumb also shows folder names, which have no pages.
- **Images.** A post or docs article uses its own social card.
- **Not published:** `SearchAction` (search is not a URL-template query endpoint), publisher
  or logo, types for experiments (they are not a software product or a creative work in any
  sense the data states), and types for search, legal and archive pages.

`jsonLdScript` serializes the blocks and escapes `<`. Root and dump add a nonce. Docs and lab
use an inline block without one; when this was checked in Firefox against the production
builds, no block caused a CSP violation.

## indexing

```
/sitemap.xml ············· absolute production URLs; no search or 404 pages
/robots.txt ·············· Allow: / and the absolute sitemap URL
/llms.txt ················ a short, curated list of links, in English
/manifest.webmanifest ···· name, start URL, icons and colors
terms, privacy ··········· indexable and in the sitemaps
/search ·················· noindex, follow; not in the sitemaps
404 pages ················ a real 404, noindex, no canonical
```

- **Search pages** stay crawlable: robots.txt must not block them, or crawlers could not see
  the `noindex`. The canonical is always the bare search URL; `?q=` and tracking parameters
  never change it. Why noindex: before a query each page is a form with about 35 words,
  near-identical on all four sites, and results need typed input and JavaScript.
  `isSearchPath` in `seo/metadata.ts` is the one place that drives this.
- **404 pages.** On Vercel an unmatched URL in a Next app arrived without Next's own
  `noindex`, so root and dump also declare it (`notFoundMetadata`). Two identical tags on one
  page are harmless.
- **llms.txt** is optional documentation for readers and tools, not a crawler policy or a
  replacement for robots.txt and sitemaps. `seo/llms.ts` owns the text. No full-content
  mirror is generated.
- **Manifest.** `display` is `browser`: the sites have no service worker, offline mode or app
  shell, so they do not claim one.

## languages

`seo/` serializes and validates the locale facts that apps supply; it never discovers a
translation or infers one from a path, slug, title or filename. The registry in
`site/locales.ts` provides every spelling. The full contract is in [i18n.md](i18n.md).

- An app passes `locale` (default English) and `counterparts`: real, public pages in other
  locales, as `{ locale, path }` in the host's own form.
- A page without counterparts emits no `hreflang`, not even a self-reference, and no
  `og:locale:alternate`.
- A localized page canonicalizes to itself. A cluster lists the page, every counterpart, and
  `x-default` on the English member.
- Contradictory facts (a path outside its locale, a repeated locale) throw instead of
  publishing, even on a page with no counterpart.
- `checkLocaleInventory` validates an app's list of localized routes: every counterpart is a
  declared route in its own locale and lists the page back, and paths follow the host's
  trailing-slash form.
- `/search` and `/pt/search` follow the same `hreflang` and `og:locale` rules as documents,
  and take part in `checkAlternateReciprocity`.
- A 404 has no `hreflang`, and its `lang` must match the copy it renders. One exception: the
  check for a missing dump post still tolerates a document without `lang`
  (`seo/verify-metadata.mjs`).
- Every search-index entry must state its page's locale. Readers reject a whole index that
  has a missing or wrong one (`validateIndex` in `packages/design/search/locale.ts`).
- Sitemaps stay one per host with plain entries; `xhtml:link` alternates are rejected.
- One manifest, one English `/llms.txt`, one `robots.txt` and one `security.txt` per host, on
  purpose.

## checks

There is no list of pages: the inventory is each app's own `/sitemap.xml`. Build with
`NEXT_PUBLIC_SITE_URL=https://dump.raioviajante.com` first.

```
pnpm seo:check ······· the rules' tests, and the built docs and lab; in pnpm validate
pnpm seo:verify ······ all four apps over local HTTP; blocking in CI
pnpm seo:baseline ···· rewrites the English baseline; deliberate changes only
```

**`seo:check`** needs no sockets. It does not read `.next`: that layout is private to Next, and
a harmless update must not fail validation. Root and dump are left to `seo:verify`.

**`seo:verify`** starts or reuses the four apps. Exit code 1 is a broken rule; 2 means the apps
could not start and nothing was verified. Beyond every sitemap document it checks:

- search pages, also with `?q=` and tracking parameters, and missing routes;
- content types, social images and icons;
- `llms.txt`: the text matches `seo/llms.ts`, and every link is a verified sitemap page or
  dump's feed;
- `/.well-known/security.txt` against the shared policy, including expiry. Astro's preview
  omits the charset, which is accepted only locally; production must send UTF-8
  ([security-txt.md](security-txt.md));
- each search index: every entry states its locale and links to a published page.

**Rules per page:** one of each tag above; the canonical is absolute HTTPS on its own host,
with no query, equal to the sitemap URL; no `noindex`; `rel="me"` on the English root and dump
homes.

**Rules per app:**

- sitemap: production host, no duplicates, queries, fragments or 404s; `lastmod` only for
  dump posts and docs, never in the future;
- robots: `Allow`, one production `Sitemap` line, nothing blocking a sitemap page;
- manifest: `display: browser`, theme and background color;
- dump's `/rss.xml`: production URLs, real dates, every item in the sitemap;
- JSON-LD: valid, `https://schema.org`, the expected types, production URLs only, one shared
  person, no author on docs or lab, no publisher, `dateModified` equal to `lastmod`, real
  breadcrumb pages, and post headline and date agreeing with the page and the RSS item.

### english baseline

`seo/english-baseline.json` records English sitemap pages, discovery endpoints and
search-index pages that must keep being served, and the index's fields. `seo:check` holds
the built docs and lab to it, and `seo:verify` all four. It is a floor: added pages never fail it. Regenerate it only for a deliberate
English change, and review the diff.

RSS item identity is not part of it; dump pins that separately
([i18n.md](i18n.md#guid-compatibility)).

## not covered

- Whether a search engine accepts the markup, or what it does with it.
- Production redirects (`www` to the apex, `/search` to `/search/` on docs and lab) and the
  live canonical host: see [operations.md](operations.md#first-deploy-live-checks).
- The visible breadcrumb.
- The HTML is read with small regular expressions that match this repository's own markup,
  not a general parser.
