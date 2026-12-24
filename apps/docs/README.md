# docs

public technical documentation, at [docs.raioviajante.com](https://docs.raioviajante.com).<br>
for projects and systems built under RaioViajante. not a portfolio, a blog, a marketing site or a mirror of every repository's `docs/`.

## what's inside

```text
src/content/docs/ ······· the public pages, in English
src/content/docs/pt/ ···· the same pages, in Portuguese
src/pages/ ·············· routes, search index, sitemap, social cards
src/components/ ········· home, legal pages, page header and frame
src/lib/ ················ navigation, identities, copy, dates, SEO
docs/ ··················· how this app works; not published
docs/sources/ ··········· evidence behind the project pages; not published
tests/ ·················· Node tests, including a real production build
```

Astro, TypeScript and Markdown, with the shared design system and client-side
search over a static index. The published pages cover five projects (Sweep,
Mochifile, Orbit, Ordelis and yanawa) and two RaioViajante conventions. A project
gets a page only when its behavior is implemented, stable and useful to publish.
Plans are never published as current behavior.

## run it

From the repository root:

```sh
pnpm install
pnpm --filter @raioviajante/docs dev
pnpm --filter @raioviajante/docs typecheck
pnpm --filter @raioviajante/docs test
pnpm --filter @raioviajante/docs build
```

## license

<pre>
code ············· <a href="../../LICENSE">MIT</a>
documentation ···· <a href="src/content/docs/LICENSE">CC BY 4.0</a>
</pre>

## read next

<pre>
<a href="docs/architecture.md">architecture.md</a> ···· what goes where
<a href="docs/content.md">content.md</a> ········· what gets published, and its evidence
<a href="docs/design.md">design.md</a> ·········· layout, headings, search, dates
<a href="docs/development.md">development.md</a> ····· commands and checks
<a href="docs/deployment.md">deployment.md</a> ······ how it ships
<a href="AGENTS.md">AGENTS.md</a> ·········· rules for whoever touches the code
</pre>
