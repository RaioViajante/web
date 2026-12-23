# drafts

manuscripts that are not posts yet.<br>
dump loads only `content/posts/`, so nothing here reaches a route, search, sitemap, feed or social card.

## publish a new original

1. Get the specific release date approved by the owner, in the project's
   established publication timezone.
2. Add it as `publishedAt` and set `draft: false`.
3. Move the file into `content/posts/`.
4. Run `pnpm content:routes` to regenerate `lib/published-routes.generated.ts`.
5. Run the complete release checks.

Never publish with a placeholder date or one inferred from repository history.

## publish a translation

It carries the original's `publishedAt`, already on record, and needs no release
date of its own.

## afterwards

`publishedAt` stays the work's first publication date, shared by every version. A
later edit may add `updatedAt`; it must not rewrite `publishedAt`. The rules are
in [content/README.md](../README.md).
