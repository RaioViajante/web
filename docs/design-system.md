# design system

how the four sites look, sound and move.<br>
one visual identity, one implementation, in `packages/design`.

```
raioviajante.com ····· index: projects, latest writing, gallery
dump ················· reading: series, related posts, comments, code walkthroughs
docs ················· reference: sidebar contents, search, callouts, CLI reference
lab ·················· running things: benches, fidelity, notebook
```

The frame never changes between sites: owner clock, sound toggle, language control, sidebar,
centered page header, numbered sections, footer. Only what lives inside the frame does.

"All four sites" means root, dump, docs and lab. Roll has its own design and go only redirects; both
are outside this system.

### owner location clock

The shared utility row shows the owner's local time from `site/owner-location.ts`. When traveling,
edit only `ownerLocation.label` (a short label) and `ownerLocation.timeZone` (an IANA timezone),
then deploy all four apps. For Dublin:

```ts
export const ownerLocation = {
  label: "DUB",
  timeZone: "Europe/Dublin",
} as const;
```

It is not visitor-configurable and never uses browser location, geolocation, IP detection or the
visitor's timezone.

## 0. build once, reuse everywhere

Anything that appears on more than one page or site is **one shared implementation**. Never copy
markup or CSS between apps.

| shared piece                                        | used by          | pass in                                                 |
| --------------------------------------------------- | ---------------- | ------------------------------------------------------- |
| `styles/tokens.css`                                 | all four sites   | nothing                                                 |
| Shell: sidebar, sound toggle, column, footer        | every page       | site, PAGES items, active item, optional "on this page" |
| Sound player and preference                         | every page       | `data-sound` on elements                                |
| Search menu item                                    | every sidebar    | number, site, locale                                    |
| Search page                                         | all four sites   | site, locale, optional suggestions                      |
| Index header (avatar, name, line)                   | every index page | name, line                                              |
| Section heading `01.1 Title`                        | everywhere       | number, title                                           |
| Dotted leader row                                   | everywhere       | label, value, href                                      |
| Soft blocks: code, terminal, diff, callouts, tables | dump, docs, lab  | content                                                 |
| Lab bench frame                                     | lab              | caption, where it runs, children                        |
| Prev / next, related rows                           | dump, docs, lab  | links                                                   |
| Legal page template                                 | all four sites   | site-specific sections                                  |
| 404 page                                            | all four sites   | the site's line, "try instead" links                    |

### artwork

Images live once in `packages/design/assets/`. Components import them from the package (`Art`, `art`,
`gallery`). All files are exports of the original artwork.

```
character/avatar.png ··················· index headers and social cards
character/avatar-frames/ ··············· the index avatar's ten-frame loop (224px files)
search/search-character.png ············ search page (150px; 100px on phones)
search/head/static.png ················· search menu item (30px); never below 28px
search/not-found.png ··················· empty search (180px)
stickers/work-of-art.png ··············· root gallery cover
stickers/not-found.png ················· every 404
icons/source.png ······················· source of the favicon, app and home-screen icons
gallery/*.webp ························· root gallery
projects/*.webp ························ root's project icons (128px)
projects/stucco/ quadra/ order-up/ ····· root's cases: tour, brand and card images
projects/refrain/ ······················ Refrain's card art: bare tree and dry vines
social/*.jpg ··························· screens on the case pages' social cards
```

Derived files come from scripts, never from hand edits:

```sh
pnpm --filter @raioviajante/design icons
pnpm --filter @raioviajante/design search-art # from assets/search/source/
pnpm --filter @raioviajante/design project-icons # from assets/projects/source/
pnpm --filter @raioviajante/design stucco-art <kit> # local kit
pnpm --filter @raioviajante/design quadra-art <handoff>
pnpm --filter @raioviajante/design order-up-art <kit> # the owner's kit
pnpm --filter @raioviajante/design refrain-art
pnpm --filter @raioviajante/design social-art
```

## 1. principles

1. **One typeface.** Noto Sans Mono sets everything. Hierarchy comes from size, weight and position.
2. **The page is gray.** Color appears only inside code blocks, lab bench output and root's project
   sketches.
3. **Words, rules and position carry meaning.** Status is a word. Warnings escalate by rule weight.
   Selection is an underline or a 1px left rule.
4. **Whitespace organizes, not boxes.** Only code blocks and lab benches get a frame.
5. **Soft blocks.** Everything that interrupts prose (code, terminals, notes, tables, lab benches)
   sits on one surface: `#212121`, 10px corners, no border, label above. Only warnings are outlined.
   Sections are never boxed.
6. **Sound and character are identity.** Every site uses the root's sounds, the avatar and the
   sticker.
7. **Never:** gradients, glow, shadows, bento grids, colored badges, emoji, a second typeface, an
   accent color for links.

Approved exceptions to rule 7, each only in its place:

- **Root gallery.** Its artwork keeps its shadows: drawings pinned to a board.
- **Leader rows.** The pressed state keeps root's inset shadow.
- **Root's cases** (client work, academic projects and an own product), only inside each case's
  approved design. Framed screenshots, printed pieces and the demo layer have shadows. The layer's
  backdrop is blurred. The card art repeats the demo's photo scrim and uses the brand's typeface.
- **Refrain's card art.** Its site's own typeface (Verdana, a system face), its dotted paper and the
  ground that fades in.

The details are in [root's design notes](../apps/root/docs/design.md).

## 2. tokens

All tokens live in `packages/design/styles/tokens.css`. These are the main ones:

| token              | value                      | use                                             |
| ------------------ | -------------------------- | ----------------------------------------------- |
| `--bg`             | `#191919`                  | page                                            |
| `--fg`             | `#edf1f6`                  | text, titles, current item                      |
| `--fg-2`           | `#8792a1`                  | secondary text                                  |
| `--fg-3`           | `#8792a1`                  | section numbers, caps labels, meta              |
| `--line`           | `rgba(215, 223, 234, 0.3)` | rules, frames                                   |
| `--dots`           | `rgba(215, 223, 234, 0.3)` | dotted leaders                                  |
| `--rule-note`      | `#555555`                  | quiet frames on About, Contact and social cards |
| `--accent`         | `#b9a1d2`                  | text selection and focus ring only              |
| `--block`          | `#212121`                  | code blocks, benches                            |
| `--block-inner`    | `#262626`                  | inline code, active file tab                    |
| `--block-terminal` | `#161616`                  | terminals                                       |

Syntax colors:

```
keyword ········· #d8bd84
type ············ #bfa6d9
function ········ #8fb8d6
string ·········· #a8c791
number ·········· #de9f8c
comment ········· #9aa3af, italic
punctuation ····· --fg-2
```

### project artwork

The code-drawn sketches in root's project cards use their own palettes: `--mochi-*`, `--ordelis-*`,
`--refrain-*`, `--orbit-*`, `--yanawa-*`, `--sweep-*`, `--hum-*`, `--ferry-*`, and the cases'
`--stucco-*`, `--quadra-*` and `--order-up-*`. They are declared in `styles/project-art.css` (exported
as `@raioviajante/design/project-art.css`) and loaded only by the pages that show the sketches, so no
other page or site carries them. Their text pairs are held to 4.5:1 by `tests/contrast.test.ts`.

## 3. typography

The root site's original values are the reference for the system. Sizes are in px.

| role         | size / weight                                                    | where                            |
| ------------ | ---------------------------------------------------------------- | -------------------------------- |
| index title  | clamp(35.2, 4.4vw, 45.76) / 650 / 1.28                           | site index pages                 |
| page title   | clamp(35.2, 4.4vw, 45.76) / 650 / 1.28                           | pages, docs, experiments         |
| post title   | 44; 32 up to 720px wide                                          | dump posts                       |
| section      | 17.95 / 650, number 16.5 / 500 in `--fg-3`; number column 52.8px | everywhere                       |
| body         | 16.5 / 500 / 1.82                                                | everywhere                       |
| sidebar item | 15.84 / 500, padding 4.4px 13.2px                                | PAGES, ON THIS PAGE, EXPERIMENTS |
| code, tables | 13.5 / 1.6                                                       | everywhere                       |
| caps label   | 13.73, uppercase, +0.08em                                        | page label, sidebar groups       |
| sound toggle | 14.08 / 500                                                      | top center of the content column |
| footer       | 12.32 / 24px                                                     | everywhere                       |

Layout:

```
shell ·············· 1320px
sidebar ············ 228.8px
gutter ············· 61.6px
content column ····· 739.2px
section gap ········ 42.24px
```

Interaction (tokens `--hover-*`, `--ease-*`, `--press-*`):

- Sidebar items brighten in 220ms. The current one has a 1px `--fg-2` rule.
- A linked leader row brightens its name (`--hover-label`), brightens and scales its value by 1.8%
  (`--hover-note`, 560ms), and presses in on `:active`.
- Footer links go to `--hover-link` in 420ms.
- Selection and the focus ring use `--accent`; links never do.

## 4. structure (shared by all sites)

- **Sound toggle.** At the top center of the **content column**, not the page.
- **Sidebar.** Caps group labels; items numbered `00.`, `01.`; the current item has the 1px rule on
  its left. Groups: PAGES, ON THIS PAGE where useful, EXPERIMENTS on lab. **No SITES group**: the
  footer links the sites. Search is the last item of PAGES, numbered after the site's last top-level
  page.
- **Page header.** Centered: caps label (or breadcrumb in caps on docs), title, one line, meta row
  separated by middots. The first meta item is the status word in `--fg`.
- **Index header.** Avatar (a 114.4px circle), site name, one line.
- **Numbered sections.** `01.`, `01.1`, `01.2`. The same numbers appear in "on this page".
- **Dotted leader.** `name ····· value` for lists, metadata, statuses, tags and related links.
- **Soft blocks.** NOTE and IMPORTANT on `#212121`; WARNING outlined 1px `--fg-2`; DEPRECATED dotted.
  Quotes keep a 2px left rule. The contract is [blocks.md](blocks.md).
- **Related rows.** `title ····· site ↗`, linking pages about the same thing elsewhere. Every
  experiment lists some (docs, other experiments or its sources). A post links its Lab experiment
  where one exists ("try it"). The Sweep guide links its experiment and posts from "try it and read
  more". Not every post or docs page has such links.
- **Prev / next.** Caps label above title, no box.
- **Legal pages.** Terms of Use and Privacy Policy on every site: "In short" leaders first, then
  numbered sections, with site-specific ones (dump comments via giscus, docs accuracy and search, lab
  experiments).

### links that leave

`SiteLink` and `LeaderRow` take `newTab` (the page's locale). With it, a link that leaves the four
sites (`leavesEcosystem`) opens in a new tab, gets `noopener` added to its `rel`, and reads a visually
hidden "(opens in a new tab)" / "(abre em nova aba)" after its text. Nothing visible changes. The four
sites, paths and `mailto:` stay in the tab even when `newTab` is passed. Root passes it on every
external link.

### footer

The same on all four sites:

- The four sites, then roll. None is marked as current. Roll is only in English and says so on
  Portuguese pages.
- Email, CNPJ, and that site's own Terms of Use and Privacy Policy.
- Dump, Docs and Lab add one line, "About these sites", to Root's page about all four
  (`ABOUT_SITES_PATH` in `site/sites.ts`), chosen per locale like the other cross-site links. Root
  lists that page in its own PAGES instead.
- Cross-site links choose a destination per target host (`footerDestination`): the localized home
  only when both the rendered app and the target participate in the locale. Otherwise it is the
  English host, which says so inside the link ("dump (em inglês)") and carries `hreflang="en"`.
  Nothing is probed.

### search ("Ask RaioViajante")

- **Menu item.** Ends in the hand-on-chin head (30px, peeking above the row) and `⌘K` (`ctrl K` off
  Mac; `/` also opens it). On hover the head hops once and a "?" bubble pops.
- **Page.** The full character asks in a white sticker bubble, in the site's voice, and the bubble
  answers while you type ("found 4 things about “sweep”!", "hmm… nothing yet.").
- **Results.** Numbered leader rows grouped by site; scope "this site · everywhere". The selected row
  is marked with `aria-current`.
- **Empty search.** The sticker, "maybe I haven't built it yet." and a quiet "try …" sentence in small
  `--fg-2` text. Its words are buttons in the sentence's color, set apart only by weight; they only
  brighten on hover or focus, and fill the query.

```
root asks ········· what are you looking for?
dump asks ········· what are you curious about?
docs asks ········· what do you need to look up?
lab asks ·········· what do you want to poke at?

root suggests ····· projects, setup, about, gallery
dump suggests ····· orbit, assembly, language, scheduler
docs suggests ····· sweep, cli, tokens, commits
lab suggests ······ classifier, boot, execution
everywhere ········ one term from each other site: setup, assembly, cli, classifier
```

`SearchPage`'s optional `suggestions` replaces those English defaults: one list for "this site", one
for "everywhere". Terms come from each locale's published index, never English defaults shown in
Portuguese. Each app keeps its own lists, and tests check that they find something in its index
(Docs: [design.md](../apps/docs/docs/design.md)).

### shared catalogs

`packages/design/catalog.ts` holds one complete `SharedCatalog` per registry locale (`en`, `pt-BR`)
for the strings the package itself renders: shell, footer, clock, sound control, language control,
search, pager, legal chrome, 404 copy and soft blocks.

- `Record<LocaleId, SharedCatalog>` makes a missing locale or key a type error, and `catalogFor`
  throws for an unknown locale: there is no English fallback.
- The strings that browser code reads (sound, search results, soft blocks, the "on this page" name)
  are in `packages/design/catalog-browser.ts`, which every page downloads in every locale. The full
  catalog spreads them in, so each is written once, and is server-only: browser modules use
  `browserCatalogFor`. `tests/browser-catalog.test.ts` bundles the client script and fails if a
  server-only string of either locale is in it.
- Page prose, taglines, project and experiment text, legal bodies and each app's 404 voice stay in
  the apps.
- Shared components take the rendered `locale` explicitly. The route states it; nothing is read from
  the browser. The sound toggle carries `data-sound-locale`, so `initSound` repaints from the same
  catalog.

### language control

`LanguageControl` is navigation, not state. It renders static markup and stores nothing; `rv-sound`
remains the only preference.

- Its compact identity is the fixed token `LANG` plus the registry label in every locale: `LANG EN`,
  `LANG PT`. Every accessible name begins with that exact text, then a dash and the explanation in the
  page's language (WCAG 2.5.3).
- Participation is checked first. While either locale does not participate, it is a noninteractive
  status with no link or disclosure. All four sites participate in both locales today.
- Otherwise it is a link to the real counterpart the app supplies, or a native `<details>` that says
  the page is missing and links the other locale's home.
- On the search page it links the other search page, and the shared script adds `q` and nothing else.
- Each language name carries `lang` and each destination `hreflang`.
- `e2e/lang.spec.ts` renders the real markup into a styled app page to check the link, disclosure,
  `q` carrying, focus, 44px targets, phone overflow and axe.

### search locale

- The route states the locale (`SearchPage`'s `locale`, rendered as `data-search-locale`). The client
  never infers it and stores nothing.
- `validateIndex` rejects a response whose entries have a missing, unsupported or different locale,
  or another site. It never filters a bad entry.
- Participation gates federation only. The host's own index is always read for the route's locale:
  `loadCurrentSiteIndex` returns `ready` or `unavailable` (exposed as `data-search-state`), so a
  published but not yet advertised locale searches its own index.
- `loadFederatedSiteIndex` adds `skipped`: a non-participating peer is never requested or probed.
- "Everywhere" stays inside one locale. `loadEverywhere` validates `own` and each host's response
  before merging, so a host that answers with another site or locale is `unavailable` and the rest
  still search. It reports `unavailable` apart from `skipped`; an empty index (`[]`) is a success.
- Matching uses one rule for both locales (`normalizeSearchText`): lower-case with the registry `Intl`
  locale, Unicode-decompose, drop combining marks. "configuração" matches "configuracao".
- Dates use the registry `Intl` locale in UTC.
- `searchPagePath`, `searchIndexPath` and `searchLocaleHref` (carries `q` only, only between
  participating locales) build paths from the registry; they do not publish a route.

## 5. site features

### dump

- **Index:** latest post featured, posts by month, series, follow along (RSS, GitHub).
- **Post:** reading progress line, "on this page" in the sidebar, numbered sections, soft blocks,
  metadata leaders, prev/next, related by tag, **try it in the lab**, comments (giscus, with a theme
  built from these tokens).
- **Archive and tags:** leader lists; tags split into recurring / once.
- There is no About page: Root's covers it.

### docs

- **Home:** animated avatar, projects with status, and raioviajante standards.
- Two columns: sidebar (pages and "on this page") and content.
- **Guide pages:** breadcrumb label, status, steps, tables, callouts, **try it and read more**, last
  updated and edit on GitHub. Last updated comes only from explicit ISO-date `lastUpdated` frontmatter
  (never git history) and is omitted when absent.
- **Reference pages** render verified commands and behavior. Unknown versions, exit codes and
  changelogs are omitted. Tabs and file trees are used only where content needs them.
- **Search:** the sidebar item is the only entry point; the home has no search line of its own. "This
  site" searches docs pages and their sections; "everywhere" adds the other three sites' indexes.

### lab

- **Index:** filter all / active / done, fidelity explained, notebook.
- **Experiment template:** header `EXPERIMENT NNN · PROJECT`, then 01 Question, 02 Bench, 03 Fidelity,
  04 Related, prev/next. Numbers have three digits and are never reused.
- **Bench:** framed like a code block; the caption states where it runs; bands for controls, output,
  state and history.
- **Controls:** accepted actions solid, rejected actions dotted but still clickable, one primary at
  most, underline toggles.
- **Fidelity**, on every experiment:

```
runs here ······· real logic in the browser
simulated ······· rules ported from a pinned revision, or a teaching model
source only ····· real code, documented results
```

### 404

One shared design (Next's not-found page on root and dump, `404.html` on docs and lab): the "404 page
not found" sticker floating gently, "I looked everywhere.", a line in the site's voice, the requested
path in a soft block and "Try instead" leaders. Each site only passes its line and its links. An
optional "ask RaioViajante" row (`ask`) opens search; today only lab passes it.

## 5b. sound

Every site uses the same Web Audio synthesis and cookie preference. There are no audio files: every
voice is synthesized in `packages/design/sound/`. The kinds below (`[ROOT: kind]` in the original
design) are the voices root already had for that kind of event.

| event               | where                               | kind                                       |
| ------------------- | ----------------------------------- | ------------------------------------------ |
| toggle sound        | SOUND ON / OFF                      | `toggle`                                   |
| hover nav item      | sidebar, leaders                    | `nav`: very soft, at most one per 80ms     |
| open link / page    | any link                            | `nav`: two notes                           |
| open search         | sidebar item, `/` and `⌘K`          | `open`                                     |
| type in search      | search input                        | `tick`: the quietest, at most one per 45ms |
| move selection      | ↑ ↓ in results                      | `hover`                                    |
| copy                | code, terminal                      | `copy`                                     |
| switch tab / filter | docs tabs, lab filter, search scope | `click`                                    |
| expand / collapse   | long code                           | `click`                                    |
| action accepted     | lab bench                           | `success`                                  |
| action rejected     | lab bench                           | `reject`: never harsh                      |

Rules:

- Never play on page load.
- One preference across subdomains. localStorage is per subdomain, so the preference is the `rv-sound`
  cookie on `.raioviajante.com`. Reads have no side effects. An old localStorage value is honored until
  the next explicit toggle, which writes the cookie and removes it.
- Under reduced motion, hover, search selection and typing sounds are skipped; sounds that confirm an
  action still play.
- `data-sound-on="click"` keeps a control silent on hover. `data-sound-on="hover"` keeps its hover
  voice but leaves the activation to the control, which must then call `playSound` (the Root gallery
  cover).
- Hover sounds need the visitor's pointer to move. A control the page scrolls or animates under a
  resting pointer plays nothing: the browser re-fires `pointerover` at the last moved-to spot, while a
  real entry arrives at new coordinates first.
- One deliberate exception plays per item: the Root gallery's drawings pop in with `gallery` as they
  scroll into view, only after the visitor has clicked the Work of Art sticker, and never under reduced
  motion.
- The gallery has one voice of its own, timed to its animation: `gallery-spread`, as the sticker peels
  off the page. It is skipped under reduced motion, where nothing animates.

## 5c. motion

When a page appears, the chrome stays still and only the content of `<main id="main">` enters top to
bottom in a short, slightly springy cascade. One implementation: `packages/design/motion.ts` (started
last by `startBehavior()`; `attachMotion()` returns a stop function) and `styles/motion.css`. The
cascade has no sound.

### what moves

- Only targets inside `main`. The sound bar, sidebar and footer never move, on the first page or after
  a navigation. A first-visit cascade of the chrome was dropped because it needed a `sessionStorage`
  flag, and the sites store nothing but the sound preference
  ([privacy-storage.md](privacy-storage.md)).
- `selectTargets` walks the page: `.rv-leader` and `[data-motion]` always move on their own; `section`,
  `article`, `.rv-header`, `.prose`, lists directly in a `.rv-section` and `[data-motion-group]` are
  walked into; every other child is one target.
- Apps mark their own items rather than adding CSS: Root's project cards carry `data-motion="card"`,
  Lab's index entries `data-motion`. `data-motion="off"` opts an element out.
- Hidden, empty and absolutely or fixed positioned elements never move.

### order and timing

Targets go top first, then left to right when tops are within 12px, so the left card of a two-column
row comes first. Tokens in `tokens.css`, mirrored in `motion.ts` and kept equal by a test:

```
--enter-stagger ········· 65ms between targets
--enter-cap ············· 450ms, the last delay however many targets
--enter-fade ············ 180ms, opacity 0 to 1, ease-out
--enter-rise (-y) ······· 280ms from 12px, 0.99 / 1.01 squash
--enter-bounce (-y) ····· 500ms from 28px, 0.95 / 1.035: project cards and index avatar
```

Only opacity and transform change: no layout shift.

### the fold

- Only targets in the first viewport cascade on arrival.
- A target below waits (`data-motion-state="waiting"`, opacity 0 in `motion.css`) and enters once when
  it scrolls 40px into view, batched with the same stagger and cap.
- A target above the viewport (anchor jump, restored scroll, End) is shown at once, never left hidden.

### nothing hidden without a way back

- Nothing is hidden before the script runs, and content already painted is not hidden again. When the
  first contentful paint came before the script (usual for a Next hard load), the first viewport stays
  as it is and only below-the-fold targets wait.
- No inline style is written. A cascading target is held at its first keyframe by its own animation
  (`fill: "backwards"`); cancelling it shows the element as its stylesheet says.
- Without `animate`, `IntersectionObserver` or `matchMedia`, everything is visible.
- Focus inside a pending target shows it at once. A pointer press shows a waiting target but never
  snaps a moving one, which could slide it out from under the pointer and lose the click. The element
  holding focus is never moved.
- These settle everything: a click on a link to a fragment of the same page (before the browser
  scrolls, so it lands on the resting position), `hashchange`, a hidden document, `pagehide`, printing
  (`beforeprint`; `@media print` also shows waiting targets without the script), a route change, and
  switching reduced motion on.
- A page opened at a fragment (`/projects#id`) gets no motion at all.
- The rise is added to an element's own transform (`composite: "add"`), so one that already moves, such
  as the floating 404 art, does not jump when it ends.

### reduced motion

- No cascade and no transform: content is simply visible. The query is followed while the page is open.
- Package and app scripts read the preference through `@raioviajante/design/reduced-motion`
  (`prefersReducedMotion()` for a reading now, `reducedMotionQuery()` to follow changes), so motion and
  sound always agree. CSS keeps its own `@media` rules.
- `security/boundaries.test.mjs` fails on any other `matchMedia` call for the query in a TypeScript,
  JavaScript or Astro source file. Static demos under an app's `public/` (Root's `/work/`) keep their
  own code and are not checked.

### typed titles

- Every page title on the four sites is the shared `TypedTitle` (`components/typed-title.tsx`,
  `styles/typed.css`). It types itself once when the page appears, in reading order, in at most twenty
  45ms steps (a character each, or a few on a long title), so any title takes about a second. Then a
  block caret, the last character's shadow, blinks and goes.
- CSS only, from the first paint: no inline style (each step's place is a class), and only opacity and
  a shadow change, so nothing reflows or widens the page.
- `typed.ts` marks a title done once its caret has gone, or at once under reduced motion. A done title
  never types again.
- The heading's text stays the plain title for search and copying. An `aria-label` names it, since
  engines do not agree on the name of per-character spans.
- Under reduced motion and in print the title is simply there.

### between pages

- **Next.js (Root, Dump).** Navigation is client-side. The script watches the body, treats a changed
  pathname with a new `<main>` as a new page, settles the old page's pending work and cascades the new
  content. No `next/navigation` hook is needed.
- **Astro (Docs, Lab).** Each page is a new document and runs the same cascade when it loads. There is
  no `ClientRouter`, no `client:*` and no browser React.
- **Across sites.** The four sites are different origins, so a link between them is a full navigation
  and could never get a view transition. The new page cascades as on any first load.

**No cross-document view transition.** It was built twice (`@view-transition { navigation: auto }`) and
removed before release. In headless Chromium 153 under Playwright, the new page often skipped the
transition and raised an unhandled "Transition was aborted because of invalid state. ViewTransition
opt-in disabled" page error, which fails `pnpm browser:check`.

- It happened with the opt-in at top level or inside a media query, without the named groups, with a
  `rel=expect` render-blocking hint and without the motion code. It did not happen when the new page
  ran no script.
- Catching the promises of a skipped transition (`ready`, `finished`, `updateCallbackDone`, from
  `pagereveal` and `pageswap`) failed the same 6 tests. The new page's `pagereveal` fires about 8 ms
  in, before the shared script registers, and its `viewTransition` is `null` even for the earliest
  possible listener, so no page code can catch the error.
- Revisit it with a browser that reveals the new page reliably.

## 6. interactive behavior (lab)

Static React renders the initial state; plain TypeScript Astro scripts run the benches. Pure logic and
pinned provenance live in `apps/lab/src/lib` and `apps/lab/src/data`.

- **001 filename classifier.** Directory and filenames (one per line) to suffix, category, destination
  and counts. Suffix mirrors Python 3.14 POSIX `Path.suffix`, lowercased for matching: `.hidden` has
  none and `image.` has suffix `.`. Spaces are preserved. Categories are the ones on the docs Sweep
  page.
- **002 execution states.** Actions start / succeed / fail / cancel. Rejected actions log
  `rejected: <action> from <STATE>` and change nothing. Rules are verified against Orbit `cd97666`,
  including Java blank-message and signed integer rules: start from QUEUED; succeed/fail from RUNNING;
  cancel from QUEUED/RUNNING. Times come from the browser clock. "new example" resets.
- **003 boot sector.** Five sections verified against x86-os-experiment `e966889`: source and notes,
  previous/next, progress `n / 5`. It does not emulate a machine.

The later benches have their own notes:

<pre>
<a href="../apps/lab/docs/scheduler-simulator.md">004</a> ····· scheduler simulator
<a href="../apps/lab/docs/pathfinding-playground.md">005</a> ····· pathfinding playground
<a href="../apps/lab/docs/tiny-language-playground.md">006</a> ····· tiny language playground
<a href="../apps/lab/docs/image-compression-lab.md">007</a> ····· image compression lab
</pre>

## 7. facts and omissions

- Placeholders such as `[VERSION]`, `[DATE]`, `[REVISION]`, `[COMMIT]`, `[NOTE FROM LEARNING NOTES]`,
  exit codes, changelog entries and install commands are never rendered. An unknown fact is omitted.
- Dump series derive from real posts; reading time is computed at 220 words per minute.
- Legal pages: every `[CONFIRM]` fact (license, host, analytics, retention, governing law) is omitted
  until the owner supplies it ([operations.md](operations.md#deferred-and-accepted)). The template is
  not legal advice.

## 8. metadata, accessibility and delivery

### metadata

- Every indexable page has its own title, description, canonical URL and 1200×630 PNG for Open Graph
  and Twitter. No publication or modification date is invented.
- `seo/metadata.ts` owns URL and metadata conventions. Apps own their route inventories.
- Sitemaps include legal pages and exclude search (`noindex, follow`), 404 and image endpoints. Robots
  points at the canonical sitemap. Dump keeps RSS.
- `social-image.tsx` reads token colors at build time and draws three cards:

```
page ·········· avatar, site and title
site home ····· avatar, name, line, one quiet detail; the four sites at the foot
case ·········· kicker, name, line and address beside the card's browser and phone
```

On a site home card, this site is the brightest of the four. The quiet detail is a faint hex dump on
dump, the search line on docs, the fidelity rows on lab, and none on raioviajante.com.

### fonts and images

- Each app preloads the local Noto Sans Mono variable Latin WOFF2, with optional font display to
  prevent a late font swap. Next uses `next/font/local`; Astro uses `fonts.css`.
- Static TTF weights for social rendering and the OFL license live in `packages/design/fonts`.
- Images reserve dimensions and load lazily below the fold. No React runtime hydrates Astro pages.

### accessibility

- Landmarks are the banner (sound toggle), the sidebar with its navigation, one main and the footer.
- Buttons, tabs, toggles, inputs and search controls have a 44px target. Link lists (sidebar, leader
  rows, footer) keep their compact rhythm and meet the WCAG 2.2 24px target spacing. Inline prose links
  retain text flow.
- Regions that scroll sideways (wide tables, long code lines) become focusable, labelled regions only
  while they overflow (`scroll-regions.ts`).
- Keyboard focus uses the shared outline; the search input's bright underline is its own focus style.
  Search and lab use live feedback. All animation stops under reduced motion.
- Code comments and line numbers use `#9aa3af`; highlighted lines use `#2a2a2a`, to preserve at least
  4.5:1 text contrast.

### icons

`pnpm --filter @raioviajante/design icons` builds these from `assets/icons/source.png`:

```
favicon.ico ·············· 16, 32 and 48
icon.png ················· 512
icon-192.png ············· 192
apple-touch-icon.png ····· 180, on --bg
icon-maskable.png ········ 512, art in the safe zone, on --bg
```

It then copies them to the fixed URLs each host serves (`app/` file conventions on Next.js, `public/`
on Astro and for the manifest icons). These copies are the one exception to "never copy artwork into
an app": they are generated, and a test fails if any copy differs. Every site serves
`manifest.webmanifest` from the shared `webManifest`.

## read next

<pre>
<a href="blocks.md">blocks.md</a> ···················· code and content blocks
<a href="i18n.md">i18n.md</a> ······················ english and portuguese
<a href="../apps/root/docs/design.md">root design</a> ·················· gallery, projects, cases
<a href="design-migration-plan.md">design-migration-plan.md</a> ····· historical decisions and unresolved facts
</pre>
