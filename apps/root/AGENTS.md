# AGENTS.md — apps/root

App-specific instructions for `@raioviajante/root`. Repository-wide rules are in
the root `AGENTS.md`.

## Purpose and routes

This app serves raioviajante.com: the personal internet home and index of the
RaioViajante ecosystem. It is not a portfolio, résumé, developer sales page, or
SaaS landing page, but it does show the owner's work: personal projects and, as
written-up cases, client work, academic projects and the owner's own product.
The CV at `/cv` is one page of it, outside the sidebar; its text is the owner's
(`lib/cv.ts`), so do not rewrite it or add a phone number, another email, a
company or a university name.

Its routes are `/`, `/about`, `/cv`, `/projects`, `/projects/all`, `/projects/stucco`,
`/projects/quadra`, `/projects/order-up`, `/contact`, `/gallery`, `/this-site`, `/setup`, `/search`,
`/privacy`, and `/terms`, plus a partial Portuguese tree (`/pt`, `/pt/about`, `/pt/cv`,
`/pt/projects`, `/pt/projects/all`, `/pt/projects/stucco`,
`/pt/projects/quadra`, `/pt/projects/order-up`, `/pt/contact`, `/pt/gallery`, `/pt/this-site`,
`/pt/setup`, `/pt/terms`, `/pt/privacy`, `/pt/search`, `/pt/search-index.json`)
declared in `lib/routes.ts`, and the static demos `/work/stucco/`,
`/work/quadra/` and `/work/order-up/` served from `public/` (noindex, outside the sitemap and search);
see `docs/architecture.md`. dump, docs, lab and roll are separate
apps with their own domains; link to their full URLs and never implement them as
routes here.

## Implementation

- Next.js App Router, React, TypeScript, with native CSS. Keep it small;
  prefer simple solutions.
- Do not add Tailwind, MDX, Shiki, UI libraries, or testing frameworks unless a
  task explicitly needs them.
- All pages share the shell, navigation, and footer from `@raioviajante/design`. Changing content
  lives in `lib/` where practical, separate from presentation.
- Extract components only where reuse exists within this app.
- `next.config.ts` sets `agentRules: false` so Next.js does not overwrite this
  hand-written file. Keep it.

## Design

- Follow [docs/design.md](docs/design.md). Preserve the shared design across
  the root routes and coordinate shared shell changes with the other apps.
- The previous design export was kept locally at `reference/claude-export/`.
  It is an untracked historical reference; where a local copy exists, treat it
  as read-only and never build inside it.
- Beyond the repository-wide design restraint, avoid skill bars, call-to-action
  sections, language logos, fake terminal chrome, and large animations. The
  closing invitations to Contact on the About page and the CV are the only
  approved call-to-action cards. Cases may frame their screenshots in browser and phone
  chrome and animate their demo layer (see the repository-wide case
  exceptions). The
  gallery is the other owner-approved exception: its Work of Art sticker
  peels off the page when clicked and the drawings pop in on scroll, each
  with its own voice; under reduced motion nothing animates and only the
  cover's plain click plays
  ([docs/design.md](docs/design.md)). Do not extend these to other pages.

## UI validation

For UI changes, besides the root validation matrix, check desktop and mobile
widths, navigation, hover and focus states, consistent containers, and the
absence of horizontal overflow.
