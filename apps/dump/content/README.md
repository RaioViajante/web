# content

how posts are written, dated, translated and retired.<br>
one `.mdx` file in `content/posts/` is one version of one post.

## publish a post

1. Create `content/posts/<slug>.mdx`. The filename is the URL:
   `content/posts/booting-512-bytes.mdx` → `/posts/booting-512-bytes`.
2. Add the frontmatter below and write the article. Start body headings at `##`;
   the `#` (h1) is the title from the frontmatter.
3. Commit and push. How it ships: [deployment](../../../docs/deployment.md).

No React file needs to change. Filenames use lowercase letters, digits and
hyphens only (`my-first-boot-sector.mdx`); anything else fails the build.

## frontmatter

```yaml
---
contentId: "booting-512-bytes"
locale: "en"
originalLocale: "en"
title: "I Wrote 512 Bytes and Somehow It Booted"
description: "My first steps into x86 real mode and boot sectors."
publishedAt: "2026-09-03"
updatedAt: "2026-10-05"
tags:
  - osdev
  - x86
  - assembly
draft: false
---
```

| Field | Required | Notes |
| --- | --- | --- |
| `contentId` | yes | Stable identity of the work: lowercase letters, digits, hyphens. Declared, never derived. |
| `locale` | yes | Language of this version: `en` or `pt-BR`. |
| `originalLocale` | yes | Language the work was first written in. Same on every version. |
| `title` | yes | Non-empty string. |
| `description` | yes | One or two sentences, for previews, `<meta>` and RSS. |
| `publishedAt` | yes | Original publication date, `YYYY-MM-DD`. Same on every version. |
| `updatedAt` | no | Meaningful revision date, `YYYY-MM-DD`, later than `publishedAt`. |
| `tags` | no | Stable tag ids. Lowercase letters, digits, hyphens. `[]` is fine. |
| `draft` | no | `true` hides the post everywhere; its route is a 404. |

Invalid frontmatter fails the build with a message naming the file and field.

## content identity

- `contentId` identifies the work, not a file or URL. Every version shares it.
  It never changes, even if the slug, title or filename does, and nothing derives
  it from them. The first English posts use their original slug as `contentId`:
  a one-time migration value, not a rule for new posts.
- `originalLocale` never changes. Exactly one version must be in that locale. It
  may be `draft: true`, so hiding an original keeps its provenance and its
  published translation stays valid.
- Two versions of a work may not share a `locale`. The build fails and names the
  `contentId`, the locale and the files.
- The loader accepts a work in one language only. The tests today expect every
  published post in both (`tests/comment-identity.test.ts`).
- The filename gives a version its slug and URL, nothing else. It never decides
  that two versions are the same work.
- `updatedAt` and `draft` belong to each version and are never copied between
  versions or inferred. Portuguese routes live under `/pt` and only published
  Portuguese records enter them.

## dates

Dates are written by hand. Git, the filesystem and the build never supply or
replace them: a commit can happen before or after publication.

`publishedAt`

- When the work was first made public. It decides ordering and RSS dates.
- A translation is not a new publication, so every version carries the original's
  date, also when the original is Portuguese. The build fails if they differ.
- Correct it only with independent evidence of publication. Otherwise keep the
  recorded date; do not infer or redistribute dates.

`updatedAt`

- For a later meaningful change to facts or prose. Used only for article and
  sitemap metadata and the "updated" line.
- Metadata cleanup, tag changes, migrations and automated changes do not count.
- The date may be verified from the commit that made the update (author date in
  UTC, the convention `publishedAt` follows). Put that evidence in the commit or
  PR that records it.
- Every version that received the update carries the same date; untouched versions
  keep none. The newest update replaces the earlier one. There is no changelog.

## tags

Tags are ids defined in `content/tags.json` and read through `lib/tags.ts`. Each
id has a display label and a URL slug per locale. To add or localize a tag, edit
the JSON.

- Every tag of a post needs a presentation in the post's own locale, or the build
  fails. There is no English fallback.
- Filtering uses the id. A slug only routes to it and never identifies a tag.
- English labels and `/tags/<id>` URLs stay unchanged. English lookup is
  case-insensitive, for old links; Portuguese lookup is exact.
- A slug is an NFC-normalized decoded path segment, encoded exactly once in its
  URL. Path separators, percent signs, whitespace and malformed Unicode are
  invalid.
- Canonical URLs come from the declared slug, never from the request.

## series

`lib/post-details.ts` lists each series as `contentIds` in reading order, so every
localized version of a part belongs to it. Series are not derived from tags. The
home page shows the parts that exist in its locale and omits the section when
there are none.

## translations

Today every post exists in both languages. A new translation:

- gets its own file, with a slug in its own language;
- keeps the work's `contentId`, `originalLocale`, `publishedAt` and tag list;
- leaves `updatedAt` unset unless there is a material update;
- needs every tag to have a presentation in its locale;
- contains everything the original does: same headings, code blocks, links and
  directives, in the same order;
- keeps code verbatim, but translates natural language in code comments and short
  quoted prose in `text` fences.

A new English item uses the non-legacy tag GUID in the feed.

## drafts

A `draft: true` post is left out of the home page, archive, tags, RSS, sitemap
and search. Its route is a 404 until it is published.

A work whose first-publication date is unknown cannot be a post record, because
`publishedAt` is required even for a draft. Keep it in
`content/drafts/<locale>/`, which the site never loads. On the release date:

1. Add `publishedAt` and move the file into `content/posts/`.
2. Run `pnpm content:routes`.
3. Run the full release checks before merge.

A draft translation is the exception: it takes the original's `publishedAt` and
needs no release date. See [drafts/README.md](drafts/README.md).

## routes and 404s

`pnpm content:routes` writes `lib/published-routes.generated.ts` (it also runs
before `dev` and `build`). The request proxy checks post and tag URLs against it
and never scans MDX per request.

- Decoded segments are compared, so old English URLs with percent-encoded
  unreserved characters still resolve.
- Encoded separators, leftover or invalid percent escapes, drafts and unknown
  slugs get the localized 404.
- Next.js first normalizes repeated separators and one trailing slash with its
  usual 308; a missing destination then gets the localized 404.
- No alias or new canonical is introduced.

## retire a work

1. In one commit, delete every localized `.mdx` file of its `contentId`.
2. Run `pnpm content:routes`.
3. Remove the work from series, links and fixtures that name it.
4. Keep its `contentId` in `LEGACY_ENGLISH_CONTENT_IDS` (`lib/rss-identity.ts`) if
   it is there, so its feed GUID is never reassigned. Never add an entry.
5. Add it to `tests/retired-content-ids.ts` and `tests/retired-content.test.ts`,
   which checks that no retired work reappears in a collection, feed, sitemap or
   search index.

Git history keeps the text. Old URLs get the localized 404: Next.js routes and the
proxy do not serve `410 Gone`, and nothing redirects to an unrelated page. Tags
only that work used leave the tag indexes but stay in `tags.json`.

## markdown

Posts are plain Markdown plus the shared blocks, compiled without a components
map:

- GitHub-flavored tables, strikethrough and footnotes, and automatic heading ids;
- highlighted code fences with the soft-block options (`title="…"`,
  `showLineNumbers`, `{8-9}`, `terminal`, `group`);
- `:::note`-style callouts. See [blocks.md](../../../docs/blocks.md).

The only raw markup allowed is the inline `<span lang="en">…</span>`, around an
English title or phrase in a Portuguese text, so assistive technology reads it in
the right language. Use it only in prose. Never put it in a heading, or around
code, file names, identifiers, commands, project names or loanwords that read as
Portuguese (deadline, retry, parser). A test enforces the markup and placement.
[i18n.md](../docs/i18n.md) has the policy, and how to correct a sentence that
later became false without rewriting the post.

## an empty folder

Posts are read from disk, so an empty `content/posts/` gives an empty site. A
placeholder whose name starts with `_` or `.` is ignored (`isPostFile()` in
`lib/posts.ts`).

## license

Articles here are Copyright RaioViajante, all rights reserved — not covered by
the repository's MIT license, which applies only to the source code. See the root
[`LICENSE`](../../../LICENSE).
