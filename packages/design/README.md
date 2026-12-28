# @raioviajante/design

the shared design system for raioviajante.com, dump, docs and lab.<br>
private, no build step: apps import the source.

## layout

```
styles/ ···················· tokens, base, blocks, search, motion, typed; index.css
styles/fonts.css ··········· font face for Astro
styles/project-art.css ····· root's project-sketch palettes
fonts/ ····················· Noto Sans Mono: WOFF2 for pages, TTF for social cards
assets/ ···················· character, stickers, search, gallery, icons, projects, social
sound/ ····················· Web Audio synthesis, sound map, shared preference, player
blocks/ ···················· Shiki theme, markup, remark/rehype plugins, client
components/ ················ shell, page parts, blocks, lab bench, legal and 404 pages
search/ ···················· shared search engine, client and locale rules
catalog.ts ················· the package's own words, one complete set per locale
catalog-browser.ts ········· the few of them that scripts read, sent to every page
behavior.ts ················ the one client script: sound, blocks, search, avatar, motion
social-image.tsx ··········· the social-card renderer (metadata rules live in seo/)
package-directory.ts ······· finds this package from an app, for the files read on the server
scripts/ ··················· generators for derived artwork
```

## use

```ts
import "@raioviajante/design/styles.css"; // tokens + base + blocks
import {
  Shell,
  PageHeader,
  Section,
  LeaderRow,
} from "@raioviajante/design/components";
```

- **Next.js**: render `<Behavior />` from `@raioviajante/design/behavior-react` once in the layout.
  Components are server components.
- **Astro**: render components with `@astrojs/react` (static, no hydration) and run the behavior
  from a script:
  `import { startBehavior } from "@raioviajante/design/behavior"; startBehavior();`
- **Markdown/MDX**: `remark-directive`, then `remarkSoftCallouts` and `rehypeSoftBlocks` from
  `@raioviajante/design/blocks`.
- **Sound**: add `data-sound="nav"` (and the kinds in `sound/events.ts`) to elements; call
  `playSound("success")` for events without an element. Nothing plays on load.
- **Artwork**: `<Art name="avatar" alt="…" />`; gallery images come from
  `@raioviajante/design/gallery`. Never copy files into an app.

## sound preference

One `rv-sound` cookie on `.raioviajante.com`. The old `rv-sound` localStorage value (root, dump) is
only read, never copied; the next toggle writes the cookie and removes it.

## checks

```sh
pnpm --filter @raioviajante/design format:check
pnpm --filter @raioviajante/design typecheck
pnpm --filter @raioviajante/design test
```

## deployment

Every app's Ignored Build Step (`security/vercel-ignore.mjs`) watches `packages/design`, so a change
here rebuilds all six apps. A new app gets the same `ignoreCommand` in its `vercel.json`; see
[deployment.md](../../docs/deployment.md#ignored-build-step).

## read next

<pre>
<a href="../../docs/design-system.md">design-system.md</a> ············· the rules and the full spec
<a href="../../docs/blocks.md">blocks.md</a> ···················· fence syntax and block markup
<a href="../../docs/design-migration-plan.md">design-migration-plan.md</a> ····· the finished migration
<a href="assets/LICENSE">assets/LICENSE</a> ··············· artwork: all rights reserved
</pre>
