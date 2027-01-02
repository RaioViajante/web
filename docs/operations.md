# operations

the runbook: what to run before a push, what to look at after a deploy, what to renew.<br>
this is the one place that records production state. other pages link here.

## production state

The repository, the GitHub checks and the six Vercel projects have been run and verified
in production; go since 2026-12-22. "First push" and "First deploy" record what was
inspected then, and are the checklist for repeating it on a new setup.
The listen API sign-in is deployed. The listen web host still needs its
[first Vercel deployment and DNS setup](deployment.md#listen-web).

## before every push

Node comes from `.nvmrc` and pnpm from `packageManager`.

| Step                   | Command                                                            | Explained in                                       |
| ---------------------- | ------------------------------------------------------------------ | -------------------------------------------------- |
| Install                | `pnpm install --frozen-lockfile`                                   | [development.md](development.md)                   |
| Main validation        | `NEXT_PUBLIC_SITE_URL=https://dump.raioviajante.com pnpm validate` | [ci.md](ci.md)                                     |
| Browser, accessibility | `pnpm browser:check`                                               | [browser-checks.md](browser-checks.md)             |
| SEO over HTTP          | `pnpm seo:verify`                                                  | [seo.md](seo.md)                                   |
| Headers and CSP        | `node security/verify-http.mjs`                                    | [security-headers.md](security-headers.md)         |
| Network origins        | `ORIGINS_SKIP_THIRD_PARTY=1 pnpm security:origins`                 | [network-origins.md](network-origins.md)           |
| Page weight            | `pnpm perf:check`                                                  | [performance.md](performance.md)                   |
| Links                  | `pnpm links:check`                                                 | [links.md](links.md)                               |
| Dependency audit       | `pnpm audit:check`                                                 | [security-maintenance.md](security-maintenance.md) |
| Commit messages        | `pnpm commits:check`                                               | [ci.md](ci.md#commit-messages)                     |

- The browser, SEO, header, origin, weight and link steps use the builds that
  `pnpm validate` just made.
- `pnpm perf:lighthouse` and `pnpm links:external` are observational; in CI they only warn.
- The audit needs the network and can start failing without a commit. `pnpm audit` shows
  the advisories. The only accepted ones are in `security/audit-exceptions.json`, with
  their expiry dates.

## first push

Once, from a branch, with a pull request into `main`, so everything runs on real
GitHub-hosted x64 runners. Inspect:

- **`quality`**: Node and pnpm from the repository pins, Chromium installed
  `--with-deps`, the pinned Firefox and its libraries, the run time against the
  30-minute limit, the failure artifacts, and the commit-message step (base to head).
- **`dependency-audit`**: passes with only the currently reviewed advisories.
- **`observational (non-blocking)`**: runs after `quality`; its results are
  information, never a gate.
- **CodeQL**: the SARIF upload, the same-repository and Dependabot behavior, and the
  skip for external fork pull requests ([security-maintenance.md](security-maintenance.md#codeql)).
- **Dependabot**: accepts `.github/dependabot.yml` and finds the local composite action.
- **Schedules**: accepted in every workflow.

Only a remote runner can show the x64 image and its Firefox libraries, `--with-deps` on
that image, real timings, the CodeQL upload and Dependabot's glob for the composite action.

## github settings

Manual; no commit does this.

**Settings > Rules or Branches, for `main`**

- Require the checks **`quality`** and **`dependency-audit`**, and **`api`** and **`infra`** once
  they have run on `main`. Leave
  `observational (non-blocking)` optional.
- Consider CodeQL as a required check only after its first successful run, once the
  check name it actually emits is known.
- Require pull requests and block force pushes. The commit-message check is a step of
  `quality`, so requiring `quality` requires it.

**Settings > Actions**

- Default workflow permissions: read-only.

**Settings > Code security**

- Dependabot alerts on. Dependabot security updates off, on purpose
  ([why](security-maintenance.md#dependabot)).
- Secret scanning and push protection on, where available.
- CodeQL on **advanced setup** (this repository's workflow), with default setup off.

Merge Dependabot pull requests with a merge commit, not squash
([why](security-maintenance.md#codeql)).

## deploy

Vercel alone deploys, from `main`, one deployment per project
([deployment.md](deployment.md)).

- Wait for all six. "Canceled by Ignored Build Step" is the intended result when nothing
  relevant changed, not a failure ([deployment.md](deployment.md#ignored-build-step)).
- Confirm the rule on the first real pushes: a change under `packages/design`, `packages/observability`,
  `security/`, `seo/` or `site/` rebuilds all six; a change in one app rebuilds only that
  app; docs-only changes rebuild none.
- A shallow clone that lacks the previous commit always builds, which is intended.

## first deploy: live checks

On `raioviajante.com`, `dump.`, `docs.`, `lab.` and `roll.`. Roll has no search, sound,
Portuguese or `llms.txt`, so those items do not apply to it.

- **Headers:** CSP, `Strict-Transport-Security`, `X-Content-Type-Options`,
  `Referrer-Policy`, `Permissions-Policy` and `Cross-Origin-Opener-Policy` as in
  [security-headers.md](security-headers.md). On root and dump a nonce is present and
  differs between two requests. SecurityHeaders.com and Mozilla Observatory give a second
  opinion.
- **security.txt:** `/.well-known/security.txt` over HTTPS, the expected body and
  canonical, and `Content-Type: text/plain; charset=utf-8`
  ([security-txt.md](security-txt.md)). The Astro preview omits the charset, so look at
  the real response.
- **Routing and SEO** ([seo.md](seo.md)): `www` redirects to the apex; canonical hosts;
  trailing slashes on docs and lab; a missing page answers 404 and is `noindex`; `/search`
  is `noindex, follow` and absent from the sitemap; live `sitemap.xml`, `robots.txt` and
  dump's `rss.xml`.
- **Privacy** ([privacy-storage.md](privacy-storage.md)): no `rv-sound` cookie before an
  interaction; after turning sound on, `Domain=.raioviajante.com; Path=/; Secure; SameSite=Lax`.
- **Giscus on dump** ([network-origins.md](network-origins.md)): GitHub sign-in and the
  OAuth return, the `giscus-session` behavior, posting a comment, a populated discussion,
  and the frame's network requests.
- **Vercel:** root and dump render dynamically, caching headers are as intended, and no
  unexpected Vercel client script or analytics is injected.

### go

`go.raioviajante.com` only redirects, so only the headers and security.txt items above
apply. Check too, with `curl -sI`:

- `/` and a shortcut such as `/github` answer 307 with the right `location`;
- `/github/` answers 308 to `/github`;
- an unknown path answers **404** with the page from `public/404.html`, and `/404.css`
  answers 200;
- the security headers are present on the 404 page. Redirects do not get them: Vercel
  answers those with only its own `Strict-Transport-Security: max-age=63072000` (seen on
  2026-12-23), which is expected.

### not required

- **HSTS preload:** the header carries the `preload` token, but submitting the domain to
  the preload list is a separate decision. Evaluate it only once every subdomain is proven
  to serve HTTPS; it is hard to undo.
- **Search Console and Bing Webmaster Tools:** optional. The sites are indexable without
  submitting anything.

## production check

`.github/workflows/production-check.yml` runs `node security/verify-production.mjs` every
Thursday (07:23 UTC) and by hand. It only reads, uses no secrets, and compares the live hosts
with the commit on `main`:

- **every host** that is deployed (`UNPUBLISHED_HOSTS` in `site/sites.ts` lists the others): the
  `security.txt` rules, and a certificate valid for at least 14 days;
  Vercel [renews 14 to 30 days before expiry](https://vercel.com/docs/domains/working-with-ssl).
- **root, dump, docs, lab, roll:** `/` answers 200 without a redirect, with the headers and CSP
  of `security/headers.ts`.
- **go:** `/` and `/github` answer 307 to the right place; an unknown path answers 404 with the
  headers.
- **dump:** `/rss.xml` answers 200 with well-formed XML and at least one post.

A failure shows in the Actions list. GitHub e-mails it to whoever created the workflow or last
changed its schedule, if their notification settings allow. Each request is retried once. A
run while a deployment is still going out can fail: run it again. It is weekly, so it is not an
uptime monitor, and GitHub stops schedules after about 60 days without repository activity.

What the apps log is in [observability.md](observability.md).

## scheduled maintenance

| What                 | When                                                                             | How                                                                                       |
| -------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| security.txt renewal | before the window opens on 2027-09-01 (`Expires` 2027-10-01)                     | [security-txt.md](security-txt.md#renewal); the guard fails inside 30 days                |
| Audit exceptions     | before each exception expires (none at present)                                  | re-run `pnpm audit`, then remove or renew in `security/audit-exceptions.json`             |
| Scheduled workflows  | weekly, Monday (maintenance), Wednesday (CodeQL) and Thursday (production check) | GitHub disables schedules after about 60 days without activity: review by hand            |
| Dependabot (actions) | weekly, Monday                                                                   | review the pull request; pnpm packages are reviewed by hand until GitHub supports pnpm 12 |

## recovery

`main` only changes through reviewed, CI-checked pull requests, so undo a bad change by
merging a revert; Vercel deploys it like any other commit.

No rollback mechanism is configured here and none has been exercised. Vercel can redeploy
an earlier deployment, but this repository does not depend on that and it has not been
tried.

## deferred and accepted

| Item                                                | Status                                                                                                             |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Dependabot for pnpm packages                        | Accepted limitation; re-evaluate when GitHub supports pnpm 12                                                      |
| Legal facts for dump, docs, lab                     | Omitted on purpose until the owner supplies them ([design-migration-plan.md](design-migration-plan.md) lists them) |
| 404 sticker (190 KB PNG, 640px)                     | Accepted: shown at 300px, so 2x is covered; only on error pages                                                    |
| Search illustration at 3x desktop                   | Accepted: 320px source for a 150px slot                                                                            |
| Unused artwork `head-box.png`, `work-of-art-pt.png` | Owner decision whether to keep                                                                                     |
