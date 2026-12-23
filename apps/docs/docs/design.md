# design

what docs adds to the [shared design system](../../../docs/design-system.md).<br>
it has no visual language of its own: no accent color, no serif, no theme toggle.

## the shell

- `src/layouts/DocsShell.astro` is the one layout: head, shared shell
  (`src/components/DocsFrame.tsx`, rendered statically) and shared behavior script.
- Styles are `@raioviajante/design/styles.css` plus `src/styles/docs.css`, which
  holds only docs' own pieces. Noto Sans Mono comes from the shared `fonts.css`, with
  its Latin WOFF2 preloaded.
- Metadata comes from the shared `SeoHead`. `src/lib/seo.ts` lists the pages for the
  `/og/` cards and `sitemap.xml`.
- Two columns, like every site. "On this page" is in the sidebar under PAGES; there
  is no right column.

## pages

- `src/pages/[...slug].astro` (and its `pt/` twin) renders every document through
  `src/components/DocPage.astro`: breadcrumb, status and meta row, numbered sections,
  "last updated", "edit this page on GitHub", previous and next.
- Home, search, Terms, Privacy and the 404 are their own pages. Both homes are
  `src/components/HomePage.astro`.
- A `sub` page, such as the Sweep CLI reference, is listed under the nearest
  top-level page before it in `order` and numbered `01.1`, `01.2`, … Its breadcrumb is
  the folder, that page as a link, then its own label (`src/lib/nav.ts`). The home
  page names the sub pages under each project.
- Home omits a section with nothing to list in the locale and renumbers the rest.

## Markdown and headings

`astro.config.mjs` sets the pipeline: `remark-directive`, `remarkSoftCallouts`,
`rehypeSteps`, `rehypeSoftBlocks`, `rehype-slug`, `rehypeNumberSections`. Code is
highlighted at build time with the shared theme.

- `rehype-slug` runs after the block transformations and before numbering, so an id
  comes from the title alone. The number is presentation, never part of an id or a
  search title.
- `captureHeadings` saves each heading's text and slug in the frontmatter before
  numbering, then attaches the number to the same record. Nothing rebuilds a title
  from the rendered text or the metadata order.
- The contents list uses only numbered headings. Search also includes nested h2 and
  h3 headings.
- A section's search description keeps the page title, so a query such as
  `sweep classification` works.

## text and languages

- Interface text is in `src/lib/copy.ts`, a typed `Record<LocaleId, DocsCopy>`. Terms
  and Privacy keep one complete text per locale in their components. Nothing branches
  on a locale inline.
- Block controls and callout labels follow the document's `locale`, so Portuguese pages
  render `copiar`, `Nota` and `Aviso` at build time. The shared behavior only repairs a
  control still in English, from `<html lang>`. See
  [blocks.md](../../../docs/blocks.md#localization).
- The 404 stays English. See [i18n.md](../../../docs/i18n.md#404-behavior).

## search suggestions

Search is the shared client-side search. The "nothing found" terms are in
`src/lib/copy.ts` and reach `SearchPage` through its optional `suggestions` prop:

| Locale | This site | Everywhere |
| --- | --- | --- |
| English | `sweep`, `cli`, `tokens`, `commits` | `setup`, `assembly`, `classifier` |
| Portuguese | `sweep`, `cli`, `tipografia`, `commits` | `arquivos`, `classificação`, `bancadas` |

`tests/build.test.mjs` fails if one finds nothing in the built index of its locale.
`e2e/docs-locale-navigation.spec.ts` clicks every Portuguese one in both scopes.

## frontmatter and dates

- The fields are in `src/content.config.ts`. `order` decides the sidebar,
  previous/next and home order.
- Set `lastUpdated` (`YYYY-MM-DD`) only when the documentation itself was really edited
  that day. It is the only source of the visible date, the structured-data
  `dateModified` and the sitemap `lastmod`; without it none appears. Git dates are never
  used, because a commit can be a design or tooling change. No page sets one today.
- Dates go through `src/lib/date.ts`, in the page's `Intl` locale and UTC: "September
  27, 2026" or "27 de setembro de 2026", with the ISO value in `<time datetime>`.
- No version or commit hash is shown until the project publishes versions.
- No placeholder renders on a public page. Leave out a fact the repository does not have.

## avoid

Generic documentation-SaaS aesthetics, cards, bento grids, glassmorphism, gradients,
glow, decorative blobs, unnecessary animation, marketing heroes.
