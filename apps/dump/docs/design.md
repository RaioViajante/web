# dump design

what dump adds to the [shared design system](../../../docs/design-system.md), and where its words come from.

## the shell

- `app/layout.tsx` imports the shared `styles.css`, binds the font through
  `next/font` and renders the shared `<Behavior />` script once.
- Every page renders `components/DumpShell.tsx`: the shared `Shell` with posts,
  archive, tags and search. A post counts as "posts" in the sidebar and adds its
  sections to "on this page".
- Navigation uses `next/link` through the shared `linkComponent` prop, without
  prefetching.
- `app/globals.css` holds only dump's own pieces: featured post, month lists,
  archive dates (stacked above the title on narrow screens), tag grid, reading
  progress bar and font binding.
- `lib/seo.ts` lists every page's title and description for metadata and the
  `/og/` cards.
- `/about` and `/uses` redirect permanently to `raioviajante.com/about` and
  `raioviajante.com/setup`. Neither is in the navigation or sitemap.

## pages

```text
home ······· newest post featured, older ones by month, series, follow
archive ···· posts by year and month
tags ······· recurring, and once so far
search ····· the shared search page, opened with / or ⌘K / Ctrl+K
article ···· reading time, progress bar, contents, neighbors, related posts, comments
```

- Home omits the series section when the locale has no published part, and numbers
  the next section without a gap. The only series today is jobs-mcp, curated in
  `lib/post-details.ts` until it becomes frontmatter.
- "On this page" marks the current section while scrolling.
- Reading time assumes 220 words per minute and excludes fenced code.
- Related posts share tags with the article; they are not picked by hand.
- An article links the matching Lab experiment when one is published in its
  language.
- RSS is `/rss.xml` in English and `/pt/rss.xml` in Portuguese. The follow section
  and autodiscovery link the feed of the page's locale. The titles differ ("dump
  RSS", "dump RSS (português)") so readers can tell them apart.

## articles

`lib/render-post.tsx` compiles posts on the server with `@mdx-js/mdx`. Code,
callouts, tables and footnotes use the shared soft blocks and theme; the syntax
is in [blocks.md](../../../docs/blocks.md). Code has line numbers only when a
fence asks for them. The `##` headings are numbered `01.`, `01.1`, `01.2`.

`/giscus.css` (`app/giscus.css/route.ts`) is generated at build time from the
shared `tokens.css`, because the iframe cannot read the page's custom properties.

## localized copy

Every string dump owns is in `lib/copy.ts`, one complete object per locale
(`satisfies Record<LocaleId, DumpCopy>`). Shared chrome, such as the footer,
search prompts and pager, stays in the catalog of `packages/design`.

- A missing key or locale fails type checking; `tests/copy.test.ts` compares the
  shapes. A Portuguese page never falls back to English.
- Components read `dumpCopy(locale)` and never branch on "is Portuguese"
  (`tests/localized-chrome.test.tsx`).
- Counts use `pluralCategory` (`Intl.PluralRules` of the registry locale). Zero
  takes the plural form.
- Dates use `formatPostDate`, in the registry's `Intl` locale and UTC:
  "September 27, 2026" or "27 de setembro de 2026". `<time datetime>` always has
  the ISO date.
- Portuguese search passes its own `suggestions` (`lib/search-suggestions.ts`),
  because the shared defaults are English words. A test checks that every site
  suggestion finds something in the Portuguese index.

## legal pages

Terms and Privacy use the shared legal template. A sentence that needs an
unconfirmed fact (a license, a retention period, a date) is left out, never shown
as a placeholder.

`/pt/terms` and `/pt/privacy` are translations of the English pages: same sections,
same facts, no added or removed clause, not a new revision. They need an owner and
legal review before they are published (see [i18n.md](i18n.md), "Legal pages").
