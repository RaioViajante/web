# dump

a memory dump, hopefully readable.<br>
the publication at [dump.raioviajante.com](https://dump.raioviajante.com): things I build, learn and break. mostly computers.

## what's inside

A Next.js site that turns a folder of MDX files into posts, an archive, tags,
search and two RSS feeds, in English and Portuguese.

```text
app/ ··········· routes, feeds, sitemap, social cards
components/ ···· the dump shell, post lists, article, comments
content/ ······· published posts, drafts and localized tags
lib/ ··········· content pipeline, copy, feed, site config
scripts/ ······· route manifest, giscus identity check
tests/ ········· Jest specs
```

- Next.js (App Router), React and TypeScript.
- `lib/render-post.tsx` compiles MDX on the server with `@mdx-js/mdx`. The page
  ships no Markdown runtime. `gray-matter` reads the frontmatter.
- `remark-gfm`, `remark-directive`, `rehype-slug`, and the soft blocks and Shiki
  theme from `@raioviajante/design`.
- Comments are giscus, backed by GitHub Discussions.

## run it

Node 24, pinned in the root `.nvmrc`. From the repository root:

```sh
pnpm install
pnpm --filter @raioviajante/dump dev
pnpm --filter @raioviajante/dump format # applies Prettier
```

Checks:

```sh
pnpm --filter @raioviajante/dump format:check
pnpm --filter @raioviajante/dump lint
pnpm --filter @raioviajante/dump typecheck
pnpm --filter @raioviajante/dump test
pnpm --filter @raioviajante/dump build
```

## write a post

One file in `content/posts/` is one post, and its filename is the slug:
`content/posts/my-post.mdx` is served at `/posts/my-post` (`/pt/posts/...` for a
Portuguese one).

```yaml
---
contentId: "my-post"
locale: "en"
originalLocale: "en"
title: "Post title"
description: "One or two sentences. Used for previews, meta tags, and the feed."
publishedAt: "2026-01-30"
updatedAt: "2026-02-14"
tags:
  - a-tag
  - another-tag
draft: false
---
```

- `updatedAt`, `tags` and `draft` are optional; the rest is required.
- `publishedAt` is the work's original publication date, identical on every
  translation.
- `updatedAt` is only for a later meaningful editorial or factual revision.
- `draft: true` keeps a post out of every public route, list, feed, sitemap and
  search.
- An undated manuscript stays in `content/drafts/<locale>/` until its release
  date is known.

The full rules are in [content/README.md](content/README.md).

## license

<pre>
code ····· <a href="../../LICENSE">MIT</a>
posts ···· <a href="content/posts/LICENSE">Copyright RaioViajante, all rights reserved</a>
</pre>

## read next

<pre>
<a href="content/README.md">content/README.md</a> ······· posts, frontmatter, dates, tags
<a href="docs/design.md">design.md</a> ··············· pages, copy and rendering
<a href="docs/i18n.md">i18n.md</a> ················· english and portuguese
<a href="docs/comments.md">comments.md</a> ············· giscus and its identities
<a href="docs/production-origin.md">production-origin.md</a> ···· domain, URLs and DNS
</pre>
