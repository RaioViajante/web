# Browser and accessibility checks

`pnpm browser:check` drives the five built apps in Chromium with Playwright and
axe. It is separate from `pnpm validate` on purpose: it needs browser binaries
and local sockets. It runs nothing against public hosts.

## What it checks

- **Every sitemap document** of every app, discovered from the app's own
  `/sitemap.xml` (no second route list), plus each app's `/search` page (noindex,
  so not in a sitemap), `/search?q=…` and one missing route (404). Currently
  root 9, dump 45, docs 7 and lab 6 sitemap pages, 79 documents in all.
- **Two viewports each**, 1440 and 390 CSS pixels (height 900 and 844), asserted
  from `window.innerWidth`: 158 page audits.
- **Per page:** an axe scan with the default rule set plus the experimental
  `label-content-name-mismatch` rule (WCAG 2.5.3, Label in Name; zero violations
  required; nothing is suppressed); exactly one `h1` and one `main`; no
  horizontal document overflow and nothing outside the viewport unless a
  scrollable container clips it (code blocks); no broken images after scrolling;
  no page error, console error or console warning.
- **Interaction, with the real keyboard** (`e2e/interactions.spec.ts`): skip link
  and navigation with the shared 2px focus ring (read from `base.css` and
  `tokens.css`, not restated); search input, scope buttons, result selection and
  `?q=` with the bare canonical and `noindex, follow`; the sound toggle (no
  cookie before it is used, `rv-sound` on and off after, host-only on localhost);
  dump's comments placeholder, the no-`IntersectionObserver` fallback, the
  failure message with Try again (one script after the retry) and the sign-in
  return (`?giscus=`); "on this page" on the longest dump and docs pages (at
  390px the whole h1 is in the first viewport and the list is a closed native
  disclosure that opens and closes from the keyboard, also without JavaScript;
  at 1440px it stays open; root and lab have none); every control in each lab
  experiment reachable by Tab;
  and reduced motion (the avatar loop and every CSS animation stop; the home page
  is checked first to have motion to stop).
- **Page motion.** Content fades in for up to about a second after a page
  appears, and targets below the fold stay transparent until they scroll into
  view (`docs/design-system.md`, "Motion"). Before each axe run the suite
  calls `settleMotion` (`e2e/support.ts`): it switches reduced motion on,
  which settles every target at once, clears the emulation and waits for
  finite animations, so axe sees the whole page at rest and skips nothing as
  transparent. The cascade itself is covered by
  `packages/design/tests/motion.test.ts`.
- **`e2e/harness.spec.ts`** injects a missing alt, an unnamed button, an
  overflowing element, a broken image, a console error and a page error into a
  real page and requires the audit to name each, so a green run means something.

- **roll** has its own spec, `e2e/roll.spec.ts`, because it does not use the shared
  shell: the same page audit at both viewports on every page type (one photo page
  stands for all of them), its headers, internal links and files, and the home,
  photo and table interactions.

## Why Giscus is outside it

Comments are third-party and cross-origin. Every non-local request is blocked
and reported, except giscus's `client.js`, which is answered with an empty file
so our own placeholder and failure UI run deterministically. The giscus frame
internals are not our DOM and are never audited; the first-party page is
audited before anything scrolls. Network behaviour toward giscus is the job of
`pnpm security:origins`.

## Running it

```sh
NEXT_PUBLIC_SITE_URL=https://dump.raioviajante.com pnpm -r build
pnpm exec playwright install chromium   # once per machine
pnpm browser:check
```

It reuses servers already listening on the usual local ports and otherwise
starts the built apps with `security/local-servers.mjs`, stopping the ones it
started. A missing build exits with a message naming the app. The suite takes a
few minutes (about 3.5 for the pages, 1 for the interactions). Locally there are
no retries, so a flaky result is visible; CI runs it the same way.

Failures name app, route, viewport and cause, for example
`[docs] /projects/sweep/cli/ [390px]: horizontal document overflow:
scrollWidth=414 clientWidth=390`. Screenshots and traces of failed tests are
written to `e2e/.results/` (ignored by git); no video is recorded.

## Scope

Chromium only. The config has one project, so adding Firefox or WebKit later is
a config change. The Firefox WebDriver checks in `security/` and `seo/` remain
as they are. Lighthouse and performance budgets and link and resource checking
are `performance.md` and `links.md`. How CI installs the browser and runs this
check is in `ci.md`.
