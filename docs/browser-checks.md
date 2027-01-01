# browser and accessibility checks

the six built apps in a real Chromium, with Playwright and axe.<br>
nothing here reaches a public host.

## run it

```sh
NEXT_PUBLIC_SITE_URL=https://dump.raioviajante.com pnpm -r build
pnpm exec playwright install chromium   # once per machine
pnpm browser:check
```

- Not part of `pnpm validate`: it needs a browser binary and local sockets.
- Servers already listening on the usual local ports are reused; stop stale ones first.
  Otherwise `security/local-servers.mjs` starts the built apps and stops them at the end. A
  missing build exits with a message naming the app.
- It takes several minutes. There are no retries, here or in CI, so a flaky result is
  visible. CI uses two workers; a local run uses one.

## page audits

**Pages** (`e2e/pages.spec.ts`): every document in each app's own `/sitemap.xml`, so there is
no second route list, plus `/search`, `/search?q=…` and one missing route. An app that
publishes Portuguese pages also has its `/pt` search and `/pt` missing route audited. Each
run prints how many pages it audited.

**Viewports:** 1440×900 and 390×844 CSS pixels, asserted from `window.innerWidth`.

`target-size` also runs on every page at 320px, where the footer's links wrap onto neighbouring
lines.

**Per page** (`e2e/audit.ts`):

- zero axe violations, with the default rules plus the experimental
  `label-content-name-mismatch` (WCAG 2.5.3, Label in Name) and `target-size` (WCAG 2.5.8),
  which is off by default. A target axe calls small passes only if a 24px square around its
  center answers a press. One exemption: roll's pile, where photos overlap on purpose;
- the right `<html lang>`, exactly one `h1` and one `main`;
- no horizontal overflow, and nothing outside the viewport unless a scrollable container
  clips it (code blocks);
- no broken image after scrolling;
- no page error, console error, console warning or non-local request.

**Motion:** content fades in, and targets below the fold stay transparent until they scroll
into view ([design-system.md](design-system.md), "Motion"). Before each axe run
`settleMotion` (`e2e/support.ts`) switches reduced motion on to settle everything, clears it
and waits for finite animations, so axe skips nothing as transparent. The cascade itself is
covered by `packages/design/tests/motion.test.ts`.

**Controls:** `e2e/harness.spec.ts` injects a missing alt, an unnamed button, two links too
close together, an overflowing element, a broken image, a console error and a page error into a
real page, and requires the audit to name each. A green run means something.

## interactions

Driven by the real keyboard in `e2e/interactions.spec.ts`:

- **Navigation:** skip link and nav links, with the shared 2px focus ring (read from
  `base.css` and `tokens.css`, not restated).
- **Search:** input, scope buttons, result selection, and `?q=` with the bare canonical and
  `noindex, follow`.
- **Sound toggle:** no cookie before it is used, `rv-sound` on and off after, host-only
  locally.
- **Dump's comments:** the placeholder, the fallback without `IntersectionObserver`, the
  failure message with Try again (one script after the retry) and the sign-in return
  (`?giscus=`).
- **"On this page"**, on the longest dump and docs pages: at 390px the whole h1 is in the
  first viewport and the list is a closed native disclosure that works from the keyboard and
  without JavaScript; at 1440px it stays open. Root and lab have none.
- **Lab:** every control in each experiment is reachable by Tab.
- **Reduced motion:** the avatar loop and every CSS animation stop. The home page is first
  checked to have motion to stop.

The other specs in `e2e/` cover the language control and Portuguese navigation of each app,
docs anchors, the font fallback, the gallery, and Root's projects and cases.

**Roll** has its own spec, `e2e/roll.spec.ts`, because it does not use the shared shell: the
same page audit at both viewports on every page type (one photo page stands for all), its
headers, internal links and files, and the home, photo and table interactions.

**Listen** has its own spec, `e2e/listen.spec.ts`. The API is mocked to cover session loading,
sign-in failure, owner rendering, and successful and failed sign-out. It also checks the public
pages at both viewports. Use `LISTEN_PREVIEW_PORT` if local port 4324 is occupied, or
`DOCS_PREVIEW_PORT` to move the Docs preview while Listen development uses port 4321.

## why giscus is outside it

Comments are third-party and cross-origin. Every non-local request is blocked and reported,
except giscus's `client.js`, which is answered with an empty file so our own placeholder and
failure UI run deterministically. The giscus frame is not our DOM and is never audited.
Network behavior toward giscus is the job of `pnpm security:origins`
([network-origins.md](network-origins.md)).

## failures

A failure names the app, route, viewport and cause:

```
[docs] /projects/sweep/cli/ [390px]: horizontal document overflow: scrollWidth=414 clientWidth=390
```

Screenshots and traces of failed tests go to `e2e/.results/` (ignored by git). No video is
recorded.

## scope

Chromium only. Adding Firefox or WebKit is one more project in `e2e/playwright.config.ts`.
The Firefox WebDriver check in `security/` is separate.

## read next

<pre>
<a href="ci.md">ci.md</a> ············· how CI installs the browser and runs this
<a href="performance.md">performance.md</a> ···· Lighthouse and page weight
<a href="links.md">links.md</a> ·········· links and resources
</pre>
