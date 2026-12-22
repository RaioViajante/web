# AGENTS.md — apps/roll

App-specific instructions for `@raioviajante/roll`. Repository-wide rules are in
root `AGENTS.md`; its shared design section does not apply here.

## Stack

- Astro, static output, plain TypeScript in `src/scripts`. No React.
- `site/`, `seo/` and `security/` are shared. From `packages/design` only
  `reduced-motion` may be imported (a test checks this).
- The CSP allows no inline style or script. Numbers that differ per photo are
  written to `/photos.css` at build time (`src/pages/photos.css.ts`).
- Pages work without script: photos are links, the pile is laid out in CSS.

## Design

- White page, `#141414` text, `#6f6f6f` quiet text, `#e6e6e6` lines. DM Mono at
  12px, self-hosted. Lowercase, except names such as iPhone, Vercel and Brazil.
- Shared with the other sites: 24px sides, a 1320px column, the footer's order.
- Home: one favorite over the previous one, every 2.6s. Changing it by hand
  stops it; it waits while the keyboard is on it.
- The table: drag with inertia, wheel or pinch to zoom, depth from 0.80 to 1.25,
  arrows and + − on the keyboard. All the way out, the wheel scrolls the page.
- A photo page swaps in place only after the next picture is decoded.
- Reduced motion: no slideshow, fades, easing or inertia.

## Content

- `src/data/photos.json` is the only source. `kind` is the commit type in the
  notes: `fav`, `try`, `style` (edited past a crop) or `experiment`.
- English only. Nothing is stored in the browser, and the privacy page says so:
  update it, and its date in `src/lib/site.ts`, before that changes.

## Validation

`format:check`, `lint`, `typecheck`, `test`, `build`, then `e2e/roll.spec.ts`
through `pnpm browser:check`.
