# performance checks

how heavy the pages may be, how fast they must score, and why each limit is what it is.

| Command                | What it checks                                                | Deterministic? | In CI      |
| ---------------------- | ------------------------------------------------------------- | -------------- | ---------- |
| `pnpm perf:check`      | page weight, image and font rules against `perf/budgets.json` | yes (bytes)    | blocks     |
| `pnpm perf:lighthouse` | Lighthouse scores and lab timings, mobile and desktop         | no (variance)  | only warns |

- Run `NEXT_PUBLIC_SITE_URL=https://dump.raioviajante.com pnpm -r build` first. Neither is
  part of `pnpm validate`: they need Chromium and local sockets.
- Both use the Chromium that Playwright manages and the servers from
  `security/local-servers.mjs`. Files they write go to `perf/.results/` (ignored by git).
- Repeat or narrow a Lighthouse run with
  `node perf/check-lighthouse.mjs --runs 3 --only docs/search`.

All numbers are **synthetic lab measurements** on one machine, not real-user Core Web Vitals.
Mobile is Lighthouse's default profile (simulated slow 4G, 4x CPU slowdown); desktop is its
desktop profile.

## pages measured

One per distinct runtime, not per URL (`perf/pages.mjs`):

```
root ···· home, gallery (the image-heavy page), search
dump ···· home, an article (MDX with highlighted code), search
docs ···· home, a reference page, search
lab ····· home, seven experiments (each loads different client code), search
```

Root and dump are Next, rendered per request (nonce CSP). Docs and lab are static Astro.
Roll and go are not measured.

## budgets

Limits live in `perf/budgets.json`. No tool rewrites them:
`node perf/check.mjs --baseline` prints the measurements and writes
`perf/.results/suggested.json`. Change the file by hand, in a reviewed commit, and say why.

**Hard, deterministic** (`perf:check`):

- per page: script, stylesheet, font, image, total transfer and request count. The rule is the
  measured baseline +15% + 4 KB (requests +3); reasons for exceptions are in
  [limits changed by hand](#limits-changed-by-hand);
- no request to a non-local origin, and no failed request;
- one self-hosted font file, downloaded once and preloaded;
- no image over 150 KB, and none empty or broken;
- every visible image has `width` and `height`.

**Hard, with variance handling** (`perf:lighthouse`):

```
performance ······· at least 90
accessibility ····· 100
best practices ···· at least 95
SEO ··············· 100; 69 for /search, which is noindex on purpose
CLS ··············· at most 0.02
```

A page below a floor is measured twice more and the median decides. The performance floor of
**90 is a regression guard, not the goal**: the target is **95**, and a score from 90 to 94
passes but is reported. The floor is not 95 because the same bytes scored 95-100 across runs.

**Soft** (printed, never failing): FCP, LCP, TBT and Speed Index against generous thresholds,
a performance score under 95, and images much larger than their slot.

## limits changed by hand

Each entry changed only the fields it names. All were measured on a cold mobile load, in bytes.

### docs search, total (October 2026)

The page loads the full search index, so its weight grows with the documentation. With the
yanawa, Orbit, Mochifile and Ordelis pages it measured 127,181 (the same on two runs), about
17,800 more than the previous `main` (an estimate: the total minus the measured index growth).
The recorded baseline had been 104,312.

```
English index, gzipped ······· 4,883 to 22,656 (27 to 103 entries, no duplicated text)
Portuguese index, gzipped ···· 5,351 to 24,439
max.total ···················· 124,928 to 143,360 (140 KiB)
```

The new limit is the old one plus the growth, rounded up. It left about 16 KB (12.7%), less
than the 150,528 the +15% + 4 KB rule would give. Revisit it when the index grows again, or if
a leaner index (shorter indexed bodies) is chosen.

### root home (November and December 2026)

Measured, after each change:

| Change                                                | Total   | Stylesheet | Font   | Image   | Requests |
| ----------------------------------------------------- | ------- | ---------- | ------ | ------- | -------- |
| Before                                                |         |            |        | 131,711 | 21       |
| Nov: four project cards with 128px icons              | 341,365 | 9,203      | 33,835 | 160,334 | 26       |
| Nov: the larger cards of `/projects`, Refrain's art   | 442,100 | 16,572     | 64,154 | 179,755 | 36       |
| Dec: Refrain's garden card, in Verdana, a system face | 432,319 |            | 33,839 | 200,268 | 29       |

Limits, where they changed:

| When               | `max.total` | `max.stylesheet` | `max.font` | `max.image` | `max.requests` |
| ------------------ | ----------- | ---------------- | ---------- | ----------- | -------------- |
| Before             |             |                  |            | 155,648     | 24             |
| Nov: project cards |             |                  |            | 184,320     | 29             |
| Nov: larger cards  | 498,048     | 22,784           | 73,728     | 204,800     | 39             |
| Dec: garden card   | 488,448     |                  | 43,008     |             | 32             |

- The November limits are the old ones plus the measured growth, so the headroom stayed the
  same. The December ones follow the savings.
- `max.image` has only 4.5 KB left: the next image on this page has to be paid for.
- Script measured 166,355 in November, under its unchanged 184,320. The home page loads no
  project script.
- Refrain's card draws a tree and a band of vines (44 KB of WebP). Its four cut-down typefaces
  and the `artFonts` exception they needed are gone, so every measured page again loads exactly
  one, preloaded, font file.
- The large sketches' code and styles load only on `/projects` (about 7 KB of gzipped script),
  and the catalog's on `/projects/all` (about 4 KB). The palettes in
  `packages/design/styles/project-art.css` load only on the pages that show them.

### docs and lab script (November 2026)

The page entrance motion (`packages/design/motion.ts`) ships in the shared behavior chunk. That
script, bundled, minified and gzipped alone (esbuild, `gzip -9`), measured 12,258 with it and
10,483 without: about 1.8 KB on every page. Docs and lab carry no framework runtime, so eight
pages would have failed, by 507 to 1,676. Trimming the motion code first saved only about 90.
Their `max.script` rose by 2,048:

| Page                                      | Measured       | `max.script` |
| ----------------------------------------- | -------------- | ------------ |
| docs home, reference, search              | 13,212         | 14,336       |
| lab home, boot sector                     | 17,753, 18,060 | 18,432       |
| lab execution states, filename classifier | 18,819, 18,661 | 19,456       |
| lab search                                | 14,843         | 16,384       |

The scheduler simulator and pathfinding pages passed unchanged, with 317 and 670 bytes to spare.
So did root and dump. The recorded `baseline` values are older than these measurements.

### lab experiments, stylesheet (November 2026)

Typed page titles (`styles/typed.css`) add 276 bytes of gzipped CSS to the shared stylesheet. The
experiment pages measured 13,404 against 13,312, so their `max.stylesheet` became 13,824. By the
same rule, `max.total` of boot-sector, execution-states and filename-classifier became 81,408.
The CSS was first cut from 80 per-character rules to 20 to keep the growth this small.

## what the shared script carries

Every page loads the shared behavior script, so a byte there is paid on every page of the four
sites.

### browser strings (December 2026)

`packages/design/catalog.ts` used to ship whole, in both languages, though scripts read about a third
of it. The strings they do read are now in `catalog-browser.ts`, and the rest stays on the server.
No limit changed. Measured on a cold mobile load, in bytes:

| Page                    | Before | After  | `max.script` |
| ----------------------- | ------ | ------ | ------------ |
| lab scheduler simulator | 22,520 | 21,047 | 22,528       |
| lab boot sector         | 18,390 | 16,917 | 18,432       |
| docs, all three pages   | 13,536 | 12,054 | 14,336       |

`packages/design/tests/browser-catalog.test.ts` bundles the script and fails if a server-only string
of either language is in it. Add a key to `catalog-browser.ts` only when a script reads it.

The origin tables in `site/sites.ts` are marked pure, so the script no longer carries them either.
That took another 74 to 83 bytes off each of these pages (scheduler simulator: 20,973).

## NO_LCP: when Lighthouse cannot collect an LCP

`NO_LCP` means Lighthouse found no largest-contentful-paint candidate and scored performance 0.
That is a collection failure, not a score, and it must not hide a page that really has no LCP.

- **Anywhere unexpected it fails**, and a run is never dropped from the counts.
- **No page is exempt today.** An entry in `knownNoLcp` (`perf/budgets.json`) is accepted only
  while Chromium itself observes a real LCP entry (`perf/browser-lcp.mjs`), and the page has
  visible content, answers 200, and has no page error or failed first-party request. If every run
  is `NO_LCP`, the page passes on that proof alone and **no Lighthouse score is reported**;
  otherwise the valid runs count.
- **Look for a scroll first.** Docs `/search/` on mobile was exempt until December 2026. The page
  focused its input on opening, `scroll-behavior: smooth` animated the way there, and Chromium
  records no LCP during that scroll. The opening focus now jumps (`packages/design/search/client.ts`).
- `perf/lighthouse-policy.test.mjs` covers these rules with fixtures, so they do not depend on the
  live quirk.

## first baseline

Three runs each, on 14 pages; four lab experiments were added later. This is the record of that
measurement. Current per-page weights are in `perf/budgets.json`.

- **Performance 95-100** on every page and profile where Lighthouse produced a score. The
  exception was docs search on mobile: `NO_LCP` in 11 of 13 baseline runs (fixed since, above).
- Accessibility and best practices 100 everywhere. SEO 100, except 69 on the four `/search` pages.
- CLS 0 and TBT under 40 ms on every page. Mobile LCP 1.2-3.0 s in the simulation, highest where
  the LCP is the search character or the gallery sheet; the unthrottled browser reported 0.1-0.2 s.
- Scores below 100 are simulated-throttling variance: root gallery on mobile ranged 95-100 over
  three runs with the same bytes.
- No genuine performance defect was found, so no fix was made.

First-party weight on a cold mobile load (transferred, gzip as served locally):

| App  | JS        | CSS | Font | Images    | Total     | Requests |
| ---- | --------- | --- | ---- | --------- | --------- | -------- |
| root | 153-163 K | 9 K | 33 K | 107-477 K | 313-691 K | 13-22    |
| dump | 149-150 K | 8 K | 33 K | 10-123 K  | 212-404 K | 13-23    |
| docs | 7 K       | 7 K | 32 K | 10-122 K  | 60-172 K  | 5-15     |
| lab  | 9-11 K    | 7 K | 33 K | 10-122 K  | 64-176 K  | 7-17     |

### where root's javascript goes

Root home shipped **153 KB transferred, 468 KB decoded** in 7 files, measured from the browser's
own network events (`perf/weight.mjs`). About 85% is the framework:

```
React DOM ·············· 72 KB / 224 KB
Next client runtime ···· 46 KB / 162 KB
router chunk ··········· 9 KB / 28 KB
bundler runtime ········ 6 KB
our shared behavior ···· 11 KB / 30 KB: sound, search, gallery reveal
```

Two tiny page chunks make up the rest. Splitting by route works: `/gallery` adds one 16 KB chunk
that other pages do not load, and dump's article adds none.

## fonts and images

- **Font:** one 32 KB variable WOFF2 per app, self-hosted, preloaded once (`next/font` in root and
  dump, an explicit link in docs and lab), with `font-display: optional`. No third-party font
  request. Refrain's card uses Verdana where the system has it and loads no file.
- **Largest images:** the gallery's character sheet (125 KB WebP) and the search character, which
  is the LCP of every search page.

### search illustration

The search page shows a 320px, 36 KB derivative in a 150px slot (100px on phones): 2x on desktop,
3x on phones. Since 2026-10-07 it replaces the 640px, 94 KB original, which cut about 60 KB from
the four `*/search` pages. A 3x desktop display would show it upscaled; that is rare and was judged
not worth the bytes.

Generate it from the untouched source in `packages/design/assets/search/source/` with
`pnpm --filter @raioviajante/design search-art`. A test checks its size and that it still matches
the source.

## read next

<pre>
<a href="browser-checks.md">browser-checks.md</a> ···· owns accessibility; Lighthouse's score is only a floor
<a href="links.md">links.md</a> ············· broken links and missing resources
<a href="ci.md">ci.md</a> ················ which checks block a merge
</pre>
