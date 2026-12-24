# comments

how article comments work: [giscus](https://giscus.app), stored in this repository's GitHub Discussions.<br>
code: `components/Comments.tsx`, mounted from `components/PostArticle.tsx`.

## configuration

Defined once in `lib/comment-key.ts`:

```text
repository ······· RaioViajante/web, Discussions enabled
repository id ···· R_kgDOUu8oYA
category ········· Comments, an open-ended discussion category
category id ······ DIC_kwDOUu8oYM4DGx0J
mapping ·········· specific, strict (data-strict="1")
term ············· posts/<contentId>
language ········· en for English articles, pt for Portuguese ones
```

- The [giscus GitHub App](https://github.com/apps/giscus) is installed and
  authorized for the repository.
- One discussion per work, shared by every localized version. The term does not
  depend on slug, title, locale or date. It equals the old `pathname` term of
  every post that existed then, so old discussions keep matching.
- giscus has one Portuguese interface, `pt`, and no `pt-BR`. Only the interface
  changes; the discussion is the same.
- Reactions and metadata emission are off.
- The theme is `/giscus.css`, generated from the shared tokens and served with a
  CORS header for the giscus iframe.

The ids come from GitHub's GraphQL API. To get them again, for example after
recreating the repository or category:

```graphql
query {
  repository(owner: "RaioViajante", name: "web") {
    id
    discussionCategories(first: 20) {
      nodes {
        id
        name
        slug
      }
    }
  }
}
```

## moderation

RaioViajante moderates the `Comments` category. Keep Discussions **enabled long
term**: they are the storage of every article's comments.

## loading

- Nothing contacts giscus.app or GitHub until the section is within 200px of the
  viewport. Until then the page shows a local status line. A short article may
  load comments immediately.
- The script is added at most once.
- Without `IntersectionObserver`, a "Load comments" button replaces the automatic
  load. A failed load shows a message and a "Try again" button.
- Exception: returning from GitHub sign-in, giscus puts its session in `?giscus=`.
  Only its own script reads and removes it, so the script then loads at once. The
  component does not read, copy or store the token.

## identity checks

A work with no discussion needs no entry: giscus creates one only when someone
posts the first comment, never on view.

- **Snapshot:** `tests/fixtures/giscus-discussions-snapshot.json`, taken
  2026-10-20 with a read-only query. One discussion existed, #14
  (`D_kwDOUu8oYM4AprNS`, category `Comments`), titled
  `posts/maybe-this-can-be-something-someday`, with strict marker
  `65f3e21f…fdfd48` (the SHA-1 of that exact term; with a leading slash it
  differs) and one comment (`DC_kwDOUu8oYM4BHTFa`). Comment bodies are not stored.
- **Offline:** `tests/comment-identity.test.ts` checks the key against the old
  term and the marker against the key's SHA-1. Missing or inconsistent evidence
  fails.
- **Live, read-only:** `node scripts/verify-giscus-identity.mjs`, from `apps/dump`
  with an authenticated `gh`. One GraphQL query resolves discussions the way
  giscus strict mode does: category plus marker, never the title. It fails if a
  key finds zero or several discussions, a different one, or a lost comment.

Run the live check before and after any change of key or mapping. Order of such a
change: snapshot, stable key, exact-identity proof in a preview browser,
independent review, controlled merge, production verification. Background:
issue #49.
