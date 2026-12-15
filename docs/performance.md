# Performance checks

Two commands, both against the **local production builds** and neither part of
`pnpm validate` (they need Chromium and local sockets):

| Command                | What it is                                                    | Deterministic? |
| ---------------------- | ------------------------------------------------------------- | -------------- |
| `pnpm perf:check`      | page weight, image and font rules against `perf/budgets.json` | yes (bytes)    |
| `pnpm perf:lighthouse` | Lighthouse scores and lab timings, mobile and desktop         | no (variance)  |

Run `pnpm -r build` first (`NEXT_PUBLIC_SITE_URL=https://dump.raioviajante.com`).
Lighthouse uses the Chromium that Playwright already manages (the runner starts
it with a debugging port and Lighthouse attaches); no other browser is added.
Servers come from `security/local-servers.mjs`. Reports are written to
`perf/.results/` (ignored by git).

All numbers are **synthetic lab measurements** on one machine, not real-user
Core Web Vitals. Mobile is Lighthouse's default profile (simulated slow 4G,
4x CPU slowdown); desktop is its desktop profile.

## Representative pages

One per distinct runtime, not per URL (`perf/pages.mjs`): root home, gallery
(the image-heavy page) and search; dump home, an article (MDX with highlighted
code) and search; docs home, a reference page and search; lab home, the three
experiments (each loads different client code) and search. Root and Dump are Next
and rendered per request (nonce CSP); Docs and Lab are static Astro.

## Baseline (three runs each)

- **All 14 pages × 2 profiles score 95-100 in performance** wherever Lighthouse
  produces a score. The exception is the docs search page on mobile, where
  Lighthouse 13 intermittently cannot collect an LCP at all (`NO_LCP`, 11 of 13
  baseline runs) although the page renders and Chromium's own
  `PerformanceObserver` reports an LCP; see "NO_LCP" below.
- Accessibility and best practices are 100 everywhere. SEO is 100 except the
  four `/search` pages at 69: they are `noindex` on purpose (see `seo.md`), so
  Lighthouse's "blocked from indexing" audit fails by design.
- CLS 0 and TBT under 40 ms on every page. Mobile LCP is 1.2-3.0 s in the
  simulation, highest on pages whose LCP is the 36 KB search-character image or
  the gallery sheet; the unthrottled browser reports 0.1-0.2 s.
- Scores that dip below 100 are simulated-throttling variance (root gallery
  mobile ranged 95-100 over three runs with the same bytes).

First-party weight on a cold mobile load (transferred, gzip as served locally):

| App  | JS        | CSS | Font | Images    | Total     | Requests |
| ---- | --------- | --- | ---- | --------- | --------- | -------- |
| root | 153-163 K | 9 K | 33 K | 107-477 K | 313-691 K | 13-22    |
| dump | 149-150 K | 8 K | 33 K | 10-123 K  | 212-404 K | 13-23    |
| docs | 7 K       | 7 K | 32 K | 10-122 K  | 60-172 K  | 5-15     |
| lab  | 9-11 K    | 7 K | 33 K | 10-122 K  | 64-176 K  | 7-17     |

## Root's JavaScript

Root home ships **153 KB transferred, 468 KB decoded** in 7 files. About 85% is
the framework: React DOM (72 KB / 224 KB), the Next client runtime (46 KB /
162 KB), a router chunk (9 KB / 28 KB) and the bundler runtime (6 KB). Our own
code is the shared behaviour chunk (sound synthesis, search, gallery reveal;
11 KB / 30 KB) and two tiny page chunks. Splitting by route works: `/gallery`
adds one 16 KB chunk and the other pages do not load it; dump's article carries
the same framework with no extra chunk. Nothing unexpectedly large is pulled in.
This is measured from the browser's own network events (`perf/weight.mjs`), not
from source sizes. Docs and Lab ship 7-11 KB of script because they are static
Astro pages without a framework runtime.

## Search illustration

The search page showed a 640px, 94 KB PNG in a 150px slot (100px on phones),
and nothing else uses it. Since 2026-10-07 the page serves a 320px derivative
(36 KB; 2x on desktop and 3x on phones) generated from the untouched source in
`packages/design/assets/search/source/` by
`pnpm --filter @raioviajante/design search-art`. A test checks its size and that
it still matches the source, and the four `*/search` baselines in
`perf/budgets.json` dropped by about 60 KB of images and total transfer for that
reason. A 3x desktop display would show it upscaled to 150px of a 320px file;
that is rare and was judged not worth the bytes. Other artwork is unchanged.

## Budgets (`perf/budgets.json`)

- **Hard, deterministic** (`perf:check`): per page, first-party JS, CSS, font,
  image, total transfer and request count, each at the measured baseline +15% +
  4 KB (requests +3); no request to a non-local origin; no failed request; one
  self-hosted font file, downloaded once and preloaded; no image over 150 KB;
  every visible image has `width` and `height`.
- **Hard, with variance handling** (`perf:lighthouse`): performance >= 90,
  accessibility 100, best practices >= 95, SEO 100 (69 for `/search`), CLS <=
  0.02. A page below a floor is measured twice more and the median decides.
  The performance floor of **90 is a regression guard, not the goal**: the
  quality target is **95**, and a valid score from 90 to 94 passes but is
  reported as below target. The floor is not 95 because the same bytes scored
  95-100 across runs (simulated-throttling variance of up to five points).
- **Soft** (printed, never failing): FCP, LCP, TBT and Speed Index against
  generous thresholds, a performance score under the 95 target, and images much
  larger than their slot.
- **`docs/search` total (October 2026).** The Docs search page loads the full
  search index, so its weight grows with the documentation. With the yanawa,
  Orbit, Mochifile and Ordelis pages the page measures 127,181 bytes (the same
  on two runs), about 17,800 more than the same page on the previous `main`
  (an estimate: the total minus the measured index growth; the recorded
  baseline of 104,312 predates other changes to `main`): the English index
  went from 4,883 to 22,656 bytes gzipped (103 entries instead of 27, no
  duplicated text) and the Portuguese one from 5,351 to 24,439. The old limit
  of 124,928 bytes would have failed. The new `max.total` is 143,360 bytes
  (140 KiB), the old limit plus the growth rounded up, which leaves about 16 KB (12.7%) over
  the measurement, a little less than the 20.6 KB the old limit left over the
  recorded baseline, and less than the 150,528 bytes the +15% +4 KB rule would
  give. Only `total` of this one page changed; its
  script, stylesheet, font, image and request limits, and every other page, are
  as before. Revisit it when the index grows again, or if a leaner index
  (shorter indexed bodies) is chosen.
- **`root/home` image and requests (November 2026).** The redesigned home
  page shows four project cards (Mochifile, Ordelis, Refrain, Orbit), each
  with its approved icon, a 128-pixel WebP from
  `packages/design/assets/projects/`. The cards add 28,623 bytes of images
  and five requests (four icons and one stylesheet), measured on a cold mobile
  load: images went from 131,711 to 160,334 bytes and requests from 21 to 26.
  The old limits (155,648 bytes, 24 requests) would have failed. The new
  `max.image` is 184,320 bytes and `max.requests` 29: the old limits plus the
  measured growth, so the headroom over the measurement stays what it was.
  Only those two fields of this one page changed; the page's total, script,
  stylesheet and font limits and every other page are as before. The large
  sketches' code and styles load only on `/projects` (about 7 KB of gzipped
  script) and the catalog's on `/projects/all` (about 4 KB); the shared
  chunks carry no project code. The sketch palettes live in
  `packages/design/styles/project-art.css`, loaded only by those pages, so no
  other page or site carries them.
- **`root/home` cards and Refrain's art (November 2026).** The home page's
  four project cards became the larger cards of `/projects` (16:10 art,
  description and their own link), and Refrain's card draws the app's own art
  in its own four typefaces, cut down to the characters it uses (about 22 KB
  of WOFF in all, `budgets.artFonts`) with its paper and navy textures, torn
  edge and sleeve photo. Measured on a cold mobile load, total went from
  341,365 to 442,100 bytes, stylesheet from 9,203 to 16,572, font from 33,835
  to 64,154, image from 160,334 to 179,755 and requests from 26 to 36. The
  new limits are the old ones plus the measured growth, so the headroom stays
  what it was: `max.total` 498,048, `max.stylesheet` 22,784, `max.font`
  73,728, `max.image` 204,800 and `max.requests` 39. Script (166,355, under
  its unchanged 184,320) is the shared chunks' growth since the last
  baseline, not this change: the home page loads no project script. The
  art's typefaces load with the art, without a preload, so `perf:check`
  leaves them out of its one-interface-font and preload rules by name
  (`artFonts`) and still counts their bytes. The catalog's sketches and the
  cases' art never load on the home page. Every other page is as before.
- **`root/home` and Refrain's garden card (December 2026).** Refrain's card
  now draws the digital garden it became: a tree and a band of vines (44 KB of
  WebP) in Verdana, a system face. The four cut-down typefaces, the textures
  and the sleeve photo are gone, and with them `budgets.artFonts` and its
  exception in `perf:check`: every measured page again loads exactly one,
  preloaded, font file. Measured on a cold mobile load, total went from 442,100 to
  432,319 bytes, font from 64,154 to 33,839 and requests from 36 to 29, while
  image went from 179,755 to 200,268. The limits follow the savings:
  `max.total` 488,448, `max.font` 43,008 (what every other Root page has) and
  `max.requests` 32. `max.image` stays 204,800, which leaves 4.5 KB: the next
  image on this page has to be paid for. Every other page is as before.
- **Typed titles on Lab's experiment pages (November 2026).** Every page
  title now types itself (`styles/typed.css`, design-system "Motion"), which
  adds 276 bytes of gzipped CSS to the shared stylesheet. Lab's experiment
  pages were within a few hundred bytes of their stylesheet limit and
  measured 13,404 bytes against 13,312. Their `max.stylesheet` becomes
  13,824 (the old limit plus the growth, rounded up to 512 bytes), and the
  three lightest pages' `max.total` (boot-sector, execution-states,
  filename-classifier) 81,408 by the same rule. The typed CSS was first cut
  from 80 per-character rules to 20 (a long title types a few characters per
  step) to keep the growth this small. Every other page and field is as
  before.
- **Docs and Lab script (November 2026).** The shared page entrance motion
  (`packages/design/motion.ts`, design-system "Motion") ships in the shared
  behavior chunk every page loads. Bundled, minified and gzipped alone
  (esbuild, `gzip -9`), the behavior script measures 12,258 bytes with it and
  10,483 without, so it adds about 1.8 KB to every page. Docs and Lab carry no
  framework runtime, so their old script limits had little room: eight pages
  would fail, by 507 to 1,676 bytes (docs home, reference and search at 13,212
  bytes; lab home 17,753, boot sector 18,060, execution states 18,819,
  filename classifier 18,661, search 14,843). Trimming the motion code was
  tried first (one abort signal for its listeners, a single selector string)
  and saved about 90 bytes, which review fixes then spent; fitting the old
  limits would need the whole motion to cost under about 160 bytes on the
  boot sector page, which no version of it does. Their `max.script` rose by
  2 KiB (2,048 bytes), the motion's cost rounded up: 14,336 for the three
  docs pages, 18,432 for lab home and boot sector, 19,456 for execution
  states and filename classifier, 16,384 for lab search. Only that field of
  those eight pages changed. The Lab scheduler simulator and pathfinding
  pages pass with less headroom than before (317 and 670 bytes). Root and
  Dump, whose script is mostly the framework, pass unchanged. The recorded
  `baseline` values are older than these measurements and were left as they
  are.
- Budgets are never rewritten by a tool. `node perf/check.mjs --baseline` prints
  the measurements and writes `perf/.results/suggested.json`; change the file
  by hand in a reviewed commit and say why.

## NO_LCP: when Lighthouse cannot collect an LCP

`NO_LCP` means Lighthouse found no largest-contentful-paint candidate and scored
performance 0. That is a collection failure, not a score, and it must not hide a
page that really has no LCP. So:

- **Anywhere unexpected it fails**, and a run is never dropped from the counts.
- **One exception, written in `perf/budgets.json` (`knownNoLcp`):** docs
  `/search/` on mobile. A `NO_LCP` there is accepted only while Chromium itself
  observes a real LCP entry on the page (`perf/browser-lcp.mjs`), the page has
  visible content, answers 200, and has no page error or failed first-party
  request. The proof is existence only, with no numeric threshold. If the browser
  also sees no LCP, the check fails.
- Valid Lighthouse runs of that page still count normally. The output states how
  many runs were valid and how many were `NO_LCP`. If every run is `NO_LCP` the
  page passes on the browser proof alone and **no Lighthouse score is reported**
  for it.
- `perf/lighthouse-policy.test.mjs` covers these rules with fixtures (unexpected
  NO_LCP, the exception with and without a browser LCP, scores under 90, scores
  from 90 to 94, other floors, and the exception's exact scope), so they do not
  depend on the live quirk.

## Findings

- **Fonts:** one 32 KB variable WOFF2 per app, self-hosted, preloaded exactly
  once (`next/font` in Root and Dump, an explicit link in Docs and Lab), no
  third-party font request, `font-display: optional`. Refrain's card art uses
  Verdana where the system has it and loads no file.
- **Images:** all responses are real images; none is empty. The largest are the
  root gallery's character sheet (125 KB WebP) and the search character, the LCP
  of every search page, now the 320 px derivative described in
  [Search illustration](#search-illustration).
- No genuine performance defect was found, so no performance fix was made.

Relationship to `browser-checks.md`: `pnpm browser:check` owns accessibility
correctness (axe, keyboard, focus); Lighthouse's accessibility score here is only
a floor that must not drop. Link and resource integrity is `links.md`.
