# network origins

every host the four sites may contact from the browser. anything else fails.

It catches an app quietly starting to contact a new host: an analytics snippet, an embed, a
font or image CDN, a copied tracking pixel.

```
security/headers.ts ·················· CSP: the browser blocks what is not allowed
security/network-origins.ts ·········· this policy: checks fail when the requests change
security/network-origins.test.mjs ···· the static check
security/verify-origins.mjs ·········· the runtime check
```

This policy detects; the CSP enforces. It catches requests a loosened CSP would let through.
The two lists are not identical: the CSP also names `'self'` and frame origins, while this
policy is about origins actually contacted.

Roll and go are outside it. Roll contacts only itself, held by its CSP and
`e2e/roll.spec.ts`. Go's one page loads only its own stylesheet, held by its CSP and
`apps/go/tests`.

## classes

- **Own:** the app's own origin.
- **Sibling:** `raioviajante.com`, `dump.`, `docs.` or `lab.`. Cross-origin, but first-party
  here. Every app may contact the other three, because search's "everywhere" scope reads
  their public `/search-index.json` (`packages/design/search/client.ts`). The runtime check
  fails if an app never requests an allowed sibling.
- **Third party:** everything else. Today only giscus, on dump.
- **Frame-internal:** what an approved third-party frame loads for itself. Reported, never
  enforced.
- `data:`, `blob:` and `about:` are internal, not network requests.

## approved third parties

Own and sibling origins come from `siteOrigins` in `site/sites.ts`. Only third parties are
listed by hand in `security/network-origins.ts`, page origins each with a reason.

| App  | Kind                                      | Origin               | Why                                                                                                          |
| ---- | ----------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------ |
| dump | origin the page contacts                  | `https://giscus.app` | giscus script, widget frame and discussions API; loaded when comments near the screen or on a sign-in return |
| dump | host an embedded frame may be served from | `https://giscus.app` | the comments widget frame                                                                                    |

Root, docs and lab have none. A test ties both entries to the CSP: the page origin must be
in it, the frame host must be in `frame-src`, and no GitHub CDN host may appear.

## enforced or reported

- **The page's own requests** (script, stylesheet, API, images, prefetches) must be own,
  sibling, or a third party approved for that state. Anything else fails.
- **The frame's host** must be approved. A frame served from anywhere else fails, whatever it
  loads. A frame that navigates or redirects is judged by its current document.
- **What the approved frame loads** (such as `github.githubassets.com` or avatar hosts) is
  reported with counts and does **not** fail. Giscus and GitHub can change those requests at
  any time, so a fixed list would break CI for reasons we cannot act on.
- **Before the trigger**, on a long article, no giscus or GitHub request may occur, and the
  initial HTML may contain no giscus script or frame. This is a hard requirement.
- **On a sign-in return** (`?giscus=` in the URL), giscus must load at once, exactly once,
  with no scroll. This is checked in the DOM, because the script may come from the HTTP cache.

## adding an origin

1. Add it to `thirdParties` (or `frameHosts`, for a frame) in `security/network-origins.ts`,
   with a specific reason and the state in which it is contacted. Do not add what a frame
   loads for itself.
2. If the page itself loads it, add it to the CSP in `security/headers.ts` (a separate,
   reviewed change) and run `node security/sync-vercel.mjs`.
3. Update the table above, the privacy pages and [privacy-storage.md](privacy-storage.md).
4. Run both checks below. Nothing updates the policy automatically.

## static check

Fast, with no browser or network. Part of `pnpm security:check` and `pnpm validate`:

```sh
node --test security/network-origins.test.mjs
```

It tests the policy against `siteOrigins` and the CSP, the classifier (including look-alike
hosts such as `raioviajante.com.evil.example`) and the failure message. It also scans shipped
source for absolute URLs given to `fetch`, `WebSocket`, `EventSource`, `sendBeacon`, `src`,
`srcSet`, `@import` and `url()`.

The scan sees only those literal forms. It cannot see URLs built at run time, ignores `href`
navigation, docs, tests and the CSP, and does not prove runtime behavior.

## runtime check

Separate, because it needs built apps, local sockets and Firefox:

```sh
pnpm -r build   # with NEXT_PUBLIC_SITE_URL=https://dump.raioviajante.com
pnpm security:origins
```

It reuses running local servers or starts the four built apps, then drives headless Firefox
over WebDriver BiDi, with no added dependency. `FIREFOX_BIN` overrides the binary. It uses
`*.localhost` hosts so the production sibling URLs are really requested. It:

- visits every sitemap document of the four apps;
- uses search's "everywhere" scope in each app;
- presses every control on each lab experiment;
- checks dump comments on a long article before the trigger, after scrolling to them
  (giscus.app requested, `client.js` exactly once, a frame served from giscus.app) and on a
  sign-in return.

A short article whose comments start within 200px of the first screen may load giscus on
arrival. That is allowed only when the section really is that near.

### modes

| Mode          | How                          | Used by               | Network                                  |
| ------------- | ---------------------------- | --------------------- | ---------------------------------------- |
| full          | no variable                  | the observational job | the real external services are contacted |
| deterministic | `ORIGINS_SKIP_THIRD_PARTY=1` | the blocking check    | controlled: nothing leaves the machine   |

In deterministic mode:

- sibling production origins are answered from the local servers, loopback passes, and every
  other request fails before it is sent;
- the after-scroll and sign-in states are skipped; the before-trigger requirement still runs;
- a short article's giscus request is blocked, not made; any other blocked origin fails the
  run;
- Firefox also gets a proxy that records and refuses every connection, to catch what
  interception cannot see. Mozilla, OpenH264 and Google update hosts are reported as
  browser-internal; any other host fails.

### results

```
exit 0 ···· pass
exit 1 ···· a policy violation or failed expectation
exit 2 ···· Firefox or a build is missing: nothing was verified
```

Failures name the app, page, origin and URL:

```
app dump page /posts/example (after comments trigger): unexpected frame host https://evil.example (request https://giscus.app/x)
app root page /: unexpected origin https://tracker.example (document) https://tracker.example/p.gif
```

## limits

- It sees only the requests Firefox reports. Cookies, storage and anything else inside the
  giscus frame that is not a request stay invisible.
- Only the paths above are exercised. A real sign-in (a top-level redirect through GitHub), a
  real token, posting and a populated discussion are not. The sign-in return uses a made-up
  `?giscus=` value.
- `Cross-Origin-Opener-Policy: same-origin` stays. Giscus's published source signs in with a
  `target="_top"` link and redirects, with no popup or `window.opener`, so the policy does not
  affect it. The real flow was not exercised.
- It runs on local production builds, not Vercel. The edge and the deployed hosts belong to
  the live checks in [operations.md](operations.md). No platform host is allowed in the policy.

## read next

<pre>
<a href="security-headers.md">security-headers.md</a> ···· the CSP itself
<a href="privacy-storage.md">privacy-storage.md</a> ····· what the browser stores
<a href="ci.md">ci.md</a> ·················· which job runs which mode
</pre>
