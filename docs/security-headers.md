# security headers

the HTTP security headers and Content Security Policy of the seven web apps.<br>
`security/headers.ts` is the only source; this page says what it does and why.

## where they come from

```
security/headers.ts ···················· shared values and the CSP builder for each app
apps/{root,dump}/proxy.ts ·············· a nonce and CSP for each document request
apps/{root,dump}/next.config.* ········· headers everywhere, static CSP
apps/{docs,lab,roll,go}/vercel.json ···· literal headers, generated
security/sync-vercel.mjs ··············· writes those literals; --check finds drift
security/headers.test.mjs ·············· policy tests, and an audit of the built HTML
```

- After changing a header, run `node security/sync-vercel.mjs`, then `pnpm security:check`.
  It audits every built HTML page of docs, lab and roll; go's page has its own tests.
- `security/` is watched by the Ignored Build Step, so a header change rebuilds every app.
- Astro preview sends the same values through its `server` option.
- The CSP is always an HTTP header, never only a meta tag: `frame-ancestors` requires HTTP.
- Astro keeps scripts and CSS external with `vite.build.assetsInlineLimit: 0` and
  `build.inlineStylesheets: "never"`. Shared React renders statically, with no hydrated
  islands. Shiki emits classes, not inline styles.

## policy by app

```
root, dump ···· nonce CSP, dynamic HTML
docs, lab ····· static CSP, external scripts and CSS only
roll ·········· static CSP; connects only to itself, since it reads no other site
listen ········ the same page policy as roll; its API sends separate Cloud Run headers
go ············ one 404 page with one stylesheet, so everything else is denied
```

- Script event-handler attributes are denied everywhere.
- Production never allows `unsafe-eval`. `unsafe-inline` exists only as
  `style-src-attr` on two demos ([below](#demo-exceptions)).
- Fixed `style` attributes are allowed by exact SHA-256 hash: on root, Next Image's
  `color:transparent` and ten gallery animation delays; on lab, `display:contents`.
- Development alone allows Next's `unsafe-eval` and injected styles, and omits the HTTPS
  upgrade.

### other origins

| App                   | Directive     | Origin                | Why                                                               |
| --------------------- | ------------- | --------------------- | ----------------------------------------------------------------- |
| root, dump, docs, lab | `connect-src` | the other three sites | search's "everywhere" scope reads each sibling's index            |
| dump                  | `script-src`  | `https://giscus.app`  | `client.js`; CSP2 fallback, nonce trust covers it in CSP3         |
| dump                  | `style-src`   | `https://giscus.app`  | the giscus client injects `/default.css` into the parent document |
| dump                  | `frame-src`   | `https://giscus.app`  | the comments widget                                               |

There are no others. The giscus frame makes its own API, GitHub and avatar requests under
its own policy, so dump's `connect-src` and `img-src` do not need those hosts. The frame
fetches dump's `giscus.css`, which has its own CORS header for `https://giscus.app`.

### demo exceptions

Root's case pages embed a client demo from `/work/`. The exceptions are all same-origin,
limited to these paths, and tested:

| Path                                                                               | Exception                                                                       |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `/projects/stucco`, `/projects/quadra`, `/projects/order-up` and their `/pt` pages | `frame-src 'self'`                                                              |
| `/work/*`                                                                          | `frame-ancestors 'self'`, plus `X-Robots-Tag: noindex, nofollow`                |
| `/work/quadra/*`, `/work/order-up/*`                                               | also `style-src-attr 'unsafe-inline'`: their templates write `style` attributes |

- Scripts in the demos stay `script-src 'self'` with `script-src-attr 'none'`. No other
  path gets the style exception (`demosWithStyleAttributes`).
- Demo files carry no nonce: `proxy.ts` skips them and `next.config.ts` gives them the
  static policy.
- A CSP belongs to the document, so a link into a case page must be a full navigation.
- Documents with a framing exception omit `upgrade-insecure-requests`. It would break the
  frame on local http, and they load only `'self'`, so production has nothing to upgrade.

### permissions and opener

- `Permissions-Policy` denies camera, microphone, geolocation, screen capture, payment,
  USB, fullscreen and clipboard reads. It keeps first-party audio and copying: code blocks
  on dump, docs and lab, and the address on root's contact page.
- Dump also allows clipboard writes for the giscus frame, matching its `allow` attribute.
  Firefox reports that iframe permission as unsupported, not as a CSP violation. Names come
  from the [W3C feature registry](https://github.com/w3c/webappsec-permissions-policy/blob/main/features.md).
- `Cross-Origin-Opener-Policy` is `same-origin` everywhere. Giscus's
  [sign-in link](https://github.com/giscus/giscus/blob/main/components/CommentBox.tsx) uses
  `target="_top"` and redirects back to the article, so no popup needs a weaker value.
- No third-party code is vendored.

## nonce flow

On root and dump, each request that reaches `proxy.ts`:

1. gets 16 random bytes from Node's `randomBytes`, in base64 (128 bits);
2. has any incoming `x-nonce` and CSP header overwritten, and both forwarded;
3. gets the identical CSP on the response.

Next reads the nonce from the **request CSP** and adds it to its own scripts, chunks and
streamed inline scripts; the app does not rewrite Next's HTML. Pages with JSON-LD read
`x-nonce` for that script.

`strict-dynamic` lets nonced scripts load their dependencies, including the giscus script
that dump inserts. CSP3 browsers then ignore `'self'` and the giscus origin for scripts;
those are fallbacks for older browsers. Other resource types keep their allowlists.

**Covered by the proxy:** HTML, errors, RSC, navigation and prefetch requests. It never
skips a request because of a prefetch header, since clients control those.

**Skipped:** `/_next/static`, `/_next/image`, and the exact icon, manifest, robots, sitemap
and search-index paths. Dump also skips its RSS feeds and `giscus.css`; root skips demo
files. Skipped responses get the policy without a nonce from the Next config. Next's image
optimizer keeps its own restrictive CSP.

**Social images** go through the proxy, because an unknown slug returns an HTML 404 that
needs a nonce. Valid images stay static and cacheable.

Next's guide is in the installed package:
`apps/root/node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md`.

## rendering and caching

```
root, dump ········· every document and the app 404 render on demand
docs, lab, roll ···· static HTML
go ················· one static file, no build
```

- Root's layout awaits `connection()` and dump's layout reads `headers()`, which opts their
  HTML into dynamic rendering.
- Documents answer `private, no-cache, no-store, max-age=0, must-revalidate`. HTML and RSC
  cannot use the full-route cache, ISR or a shared CDN cache. Never cache a document with
  its nonce for reuse.
- Root's RSS **data** fetch still revalidates every 60 seconds. Metadata, RSS, search JSON,
  CSS, fonts and images stay static and cached. Cache Components/PPR is off.
- The accepted cost is proxy and rendering work on every page and RSC request: more compute,
  and possibly more latency and cold starts than HTML from the CDN. Dump also compiles its
  MDX on article requests; no Markdown runtime reaches the browser. Local checks do not
  measure Vercel billing, regional latency or cold starts.

## checks

```sh
NEXT_PUBLIC_SITE_URL=https://dump.raioviajante.com pnpm -r build
NEXT_PUBLIC_SITE_URL=https://dump.raioviajante.com pnpm validate
node security/verify-http.mjs
git diff --check
```

`verify-http.mjs` covers root (3002), dump (3001), docs (4321) and lab (4322). It reuses
servers already running there, or starts the built apps and stops them afterwards. It uses
`next start` and `astro preview`, not development servers. Astro previews run with
`--ignore-lock`, which leaves an existing preview alone. Roll's headers are checked by
`e2e/roll.spec.ts`. Do not deploy to run these checks.

For a browser, use `root.localhost`, `dump.localhost`, `docs.localhost` and
`lab.localhost` at those ports. Bare `localhost` triggers the search client's
development-only cross-port probes; these names exercise the production allowlist instead.
Everywhere search still fetches the public sibling indexes. Never add a localhost origin to
the production CSP.

## limits

- Astro preview does not send the headers on its own missing-route page, so the verifier
  checks the built `404.html` instead. On Vercel the rule covers every path, errors
  included. Next's real 404s, unknown social images included, are checked locally.
- Giscus's script, stylesheet, frame, resizing and signed-out comments load under the CSP.
  Locally, Firefox's Local Network Access protection stops the public frame from reading the
  local theme, so only the CSS endpoint and its CORS header are checked, over HTTP.
- Not done locally: posting a comment, authorizing GitHub, or a signed-in round trip.
- Browser smoke checks are not a full accessibility audit or a cross-browser certification.
- This page claims no securityheaders.com, Mozilla Observatory or rollout result. Live
  results belong in [operations.md](operations.md).
- Node prints a harmless module-type warning for the shared TypeScript config.

## production values

Generated from the shared source. `NONCE` stands for that request's fresh base64 nonce.

### every app

```http
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), display-capture=(), payment=(), usb=(), fullscreen=(), autoplay=(self), clipboard-read=(), clipboard-write=(self)
Cross-Origin-Opener-Policy: same-origin
```

Dump alone differs in one:

```http
Permissions-Policy: camera=(), microphone=(), geolocation=(), display-capture=(), payment=(), usb=(), fullscreen=(), autoplay=(self), clipboard-read=(), clipboard-write=(self "https://giscus.app")
```

### root

```http
Content-Security-Policy: default-src 'none'; script-src 'nonce-NONCE' 'strict-dynamic' 'self'; script-src-attr 'none'; style-src 'self' 'nonce-NONCE'; style-src-attr 'unsafe-hashes' 'sha256-zlqnbDt84zf1iSefLU/ImC54isoprH/MRiVZGskwexk=' 'sha256-glVcboAKtochDFGJtZtEHB+8PinbkQ3Zs+JBdb16Bro=' 'sha256-X07oQsGROgs9wYLD+lijMY2iIelN/4aSMvIDApmWIN0=' 'sha256-yD0XL72ImrHoeEjZb2x8i7pwezVCo2O8SW9sfwFFRTI=' 'sha256-qzfgjtx9VjLMHQ2FIAuQWQggnS4LuddIA/yTkqUsKOw=' 'sha256-YzeYXIQ/1z3Lc0i1nVapxUWPpK1xxlieeIMY8Z+/5os=' 'sha256-bpZDAhvCt9BWCOwB/yQ0OlowNnvdWnaaXzOw8QYjWtQ=' 'sha256-KFTNqC9MZYIwbPno2GgtUUIwlk2LiBYCDFMF+tm5Q3I=' 'sha256-e0P0so8+HfpcCASroHjE6PY4cGXwskbycpnSZB6S0qs=' 'sha256-7upVpWVE14UVd1nzRt4JOo+cSLI/AuH3CPeEmYyXv8k=' 'sha256-HwfDJ0JwtZqKEekeT8jrp9MVlc/B1+Dr4T+9SFNNUEU='; img-src 'self'; font-src 'self'; connect-src 'self' https://dump.raioviajante.com https://docs.raioviajante.com https://lab.raioviajante.com; frame-src 'none'; worker-src 'none'; media-src 'none'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests
```

### dump

```http
Content-Security-Policy: default-src 'none'; script-src 'nonce-NONCE' 'strict-dynamic' 'self' https://giscus.app; script-src-attr 'none'; style-src 'self' 'nonce-NONCE' https://giscus.app; style-src-attr 'none'; img-src 'self'; font-src 'self'; connect-src 'self' https://raioviajante.com https://docs.raioviajante.com https://lab.raioviajante.com; frame-src https://giscus.app; worker-src 'none'; media-src 'none'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests
```

### docs

```http
Content-Security-Policy: default-src 'none'; script-src 'self'; script-src-attr 'none'; style-src 'self'; style-src-attr 'none'; img-src 'self'; font-src 'self'; connect-src 'self' https://raioviajante.com https://dump.raioviajante.com https://lab.raioviajante.com; frame-src 'none'; worker-src 'none'; media-src 'none'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests
```

### lab

```http
Content-Security-Policy: default-src 'none'; script-src 'self'; script-src-attr 'none'; style-src 'self'; style-src-attr 'unsafe-hashes' 'sha256-BDgIqUOjni0WelhOfIRW4cmSnxZNAa0L9tCq85UnRac='; img-src 'self'; font-src 'self'; connect-src 'self' https://raioviajante.com https://dump.raioviajante.com https://docs.raioviajante.com; frame-src 'none'; worker-src 'none'; media-src 'none'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests
```

### roll

```http
Content-Security-Policy: default-src 'none'; script-src 'self'; script-src-attr 'none'; style-src 'self'; style-src-attr 'none'; img-src 'self'; font-src 'self'; connect-src 'self'; frame-src 'none'; worker-src 'none'; media-src 'none'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests
```

### go

```http
Content-Security-Policy: default-src 'none'; style-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
```

## read next

<pre>
<a href="network-origins.md">network-origins.md</a> ···· which hosts the apps may contact
<a href="deployment.md">deployment.md</a> ········· how headers reach vercel
<a href="operations.md">operations.md</a> ········· live checks
</pre>
