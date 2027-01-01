# browser storage and third parties

what the seven web apps store in the browser, and who else they contact.<br>
facts only: this is not a legal assessment.

Whether any consent mechanism is required is not answered here; that needs review by the site
owner.

**How it was checked:** source, built output and local production builds in headless Firefox
(WebDriver BiDi network log). Roll was not in the Firefox run;
`security/storage-inventory.test.mjs` scans its source and `e2e/roll.spec.ts` checks its
headers. Go runs no script and stores nothing: it redirects or shows a static 404 page.

**What keeps it true:** `security/storage-inventory.test.mjs`, in `pnpm security:check`. It
fails when a storage API, third-party script origin or analytics dependency appears that is
not listed, when our sources reference the giscus or old theme keys (the privacy pages may
name them), or when this page stops naming the keys.

## browser storage

| Mechanism                            | Where                           | Written by                                      | Status                                            |
| ------------------------------------ | ------------------------------- | ----------------------------------------------- | ------------------------------------------------- |
| Cookie `rv-sound`                    | root, dump, docs, lab           | our code, `packages/design/sound/preference.ts` | active, set only when sound is switched           |
| `localStorage` key `rv-sound`        | root, dump (legacy value only)  | older versions of our code                      | read-only legacy; removed on the next toggle      |
| `localStorage` key `giscus-session`  | dump origin, after sign-in      | the giscus script, running in the page          | only for visitors who sign in to comment          |
| `localStorage` key `starlight-theme` | docs origin, returning visitors | an older theme switcher                         | inactive legacy value; nothing reads or writes it |
| `localStorage` key `lab-theme`       | lab origin, returning visitors  | an older theme switcher                         | inactive legacy value; nothing reads or writes it |

Listen's API also sets the temporary `__Host-listen_signin` cookie during OAuth and the
owner-only `__Host-listen_session` and `__Host-listen-csrf` cookies. See
[the sign-in contract](../apps/listen/api/README.md#the-sign-in). The web app reads the CSRF
cookie for sign-out. It writes no browser storage.

No `sessionStorage`, IndexedDB, Cache
Storage or service workers. Search state, lab input and lab results live in page memory and
are lost on reload.

### rv-sound cookie

Remembers whether sound is on. The value is `on` or `off`, with no identifier. In production:

```
Path=/; Max-Age=31536000; SameSite=Lax; Domain=.raioviajante.com; Secure
```

- **Written** only when the visitor switches sound on or off. Loading a page, reading the
  preference and navigating write nothing. In a browser check on a dump page,
  `document.cookie` and `localStorage` were empty until the toggle was pressed.
- **Shared** by every `*.raioviajante.com` host, on purpose: one setting across the sites with
  sound. Root, dump, docs and lab read and write it. Roll has no sound and does neither, but
  the browser still sends it the cookie, as to any subdomain.
- **First party**, set from JavaScript, so not `HttpOnly`: the page code must read it.
- **Lasts** one year from the last change, or until the visitor clears it.
- **Elsewhere** (local development, `*.localhost`, look-alike domains) it gets no `Domain`, so
  it stays on that host. `Secure` is added only on `https:`, because browsers reject it over
  http.
- **Legacy:** older root and dump toggles used the same key in `localStorage`. That value is
  read only on its own origin and only when no cookie exists; reading changes nothing. The next
  toggle writes the cookie and removes it. Until then it is not shared with other subdomains.

### giscus-session

Not ours. The giscus script (`giscus.app/client.js`) runs in the dump page, so what it stores
belongs to dump's origin. From its published source:

1. After GitHub sign-in the visitor returns to the article with `?giscus=<value>` in the URL.
2. The script saves the value as `localStorage["giscus-session"]` on `dump.raioviajante.com`
   and removes the parameter from the address bar.
3. It reads the key whenever it loads, and removes it on logout or when it is rejected.

Our component only loads the script, and never reads, copies or stores the value (a test
checks that). Visitors who never sign in never have the key.

**Not established here:** how long the value stays valid and what the session grants. Giscus
and GitHub decide that. `localStorage` has no expiry, so the value stays until giscus removes
it or the visitor clears site data.

### theme

The palette is fixed: one dark theme (roll: one white page), with no `prefers-color-scheme`
rule, setting, bootstrap script or stored choice in any app. Until commit `160c802`
(2026-10-05) docs and lab had a theme switcher. A returning visitor may still hold its value,
which is inert. There is no cleanup code, on purpose.

## third parties

```
root, docs, lab, roll, go ···· none
dump ························· giscus.app, only when the comments load
inside the giscus frame ······ github.githubassets.com
```

- No app has analytics, telemetry, advertising, profiling or tracking-pixel code or
  dependencies. No Vercel client-side analytics script appears in built output.
- Root, dump, docs and lab have ordinary links to GitHub and other sites; roll links only to
  the other raioviajante sites. Links load nothing until followed.
- Search's "everywhere" scope fetches the other sites' public search indexes. Those are
  first-party origins (same owner).

### giscus on dump

`apps/dump/components/Comments.tsx`. The initial HTML has a local status line and no giscus
script, link hint or frame, so it contacts nothing. The script is added at most once:

```
comments within 200px of the viewport ···· loads; a short article can do this on arrival
no IntersectionObserver ·················· loads after "Load comments" is pressed
?giscus= in the URL ······················ loads at once, to finish the sign-in
```

**Seen in the local Firefox run**, on a long article: only first-party requests on opening.
After scrolling to the comments: `https://giscus.app/client.js`, `default.css`, the
`en/widget` frame, `api/discussions` requests, the first-party `/giscus.css` theme and
`https://github.githubassets.com/images/mona-loading-default.gif`.

With a made-up `?giscus=` value, the script loaded immediately and once, giscus removed the
parameter from the address bar, and the CSP reported no violation.

**Not tested:** a real sign-in, posting and populated discussions.<br>
**Not inspected:** cookies or storage that giscus.app or GitHub set inside their own frame,
and how long they keep them. They control those.

This inventory comes from local production builds. Live checks are in
[operations.md](operations.md).

## updating

When behavior changes, update this page and each app's privacy page, then the allowlists in
`security/storage-inventory.test.mjs`:

```
root ···· apps/root/app/privacy, apps/root/app/pt/privacy
dump ···· apps/dump/app/privacy, apps/dump/app/pt/privacy
docs ···· apps/docs/src/components/PrivacyPage.tsx
lab ····· apps/lab/src/components/LegalPages.tsx
roll ···· apps/roll/src/pages/privacy.astro
```

## read next

<pre>
<a href="network-origins.md">network-origins.md</a> ····· the origin policy and its checks
<a href="security-headers.md">security-headers.md</a> ···· headers and CSP
</pre>
