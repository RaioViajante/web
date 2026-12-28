# continuous integration

what GitHub Actions checks, what blocks a merge, and the rules the workflows follow.<br>
CI only validates. Vercel alone deploys.

<pre>
ci.yml ······················ quality, dependency-audit, observational: this page
codeql.yml ·················· static analysis, <a href="security-maintenance.md#codeql">security-maintenance.md</a>
production-check.yml ········ weekly check of the live hosts, <a href="operations.md#production-check">operations.md</a>
security-maintenance.yml ···· weekly expiry and audit checks, <a href="security-maintenance.md">security-maintenance.md</a>
</pre>

## required checks

A ruleset on `main` requires the checks named **`quality`** and
**`dependency-audit`**. `observational (non-blocking)` and CodeQL are not
required. The settings checklist and the current state are in
[operations.md](operations.md).

## triggers and permissions

- **Triggers:** `pull_request`, push to `main`, and `workflow_dispatch`. Never
  `pull_request_target`.
- **No path filters.** Shared folders (`packages/design`, `site/`, `security/`,
  `seo/`, `perf/`, `links/`, `e2e/`) feed the apps, and wrongly skipping a run
  costs more than the minutes it saves.
- **Concurrency:** a newer push to a pull request cancels its older run. Runs for
  `main` and manual runs are grouped by commit, so a newer `main` commit never
  cancels an older one's validation.
- **Permissions:** `contents: read` and nothing else; no job widens it. Checkout
  uses `persist-credentials: false`.
- **No secrets**, so pull requests from forks run the same way.
- **Untrusted input:** no `${{ }}` expression appears inside a `run:` block.
  Event values (only commit SHAs and the event name) reach scripts through `env:`.

## jobs

### quality (blocking)

Deterministic, 30-minute timeout, no retries. In order:

1. Reject any `package-lock.json` or `yarn.lock`.
2. `node commits/check.mjs`: [commit messages](#commit-messages).
3. `pnpm validate`: format, lint, typecheck, tests, the build of the five apps that
   have one, then `site:check`, `security:check`, `seo:check`, `links:test` and
   `commits:test`. The next steps use these builds.
4. `pnpm browser:check`: Playwright and axe in Chromium, 1440 and 390 px.
5. `pnpm seo:verify`: the SEO contract over HTTP.
6. `node security/verify-http.mjs`: headers and CSP over HTTP.
7. `ORIGINS_SKIP_THIRD_PARTY=1 pnpm security:origins`: the Firefox origin check
   without third-party traffic.
8. `pnpm perf:check`: page weight, image and font rules.
9. `pnpm links:check`: internal links and first-party resources.

### dependency-audit (blocking)

`pnpm audit:check`, 15-minute timeout, independent of `quality`. It asks the
package registry about advisories, so it can start failing with no commit: a new
advisory, a fix for an accepted one, or an exception reaching its date
([security-maintenance.md](security-maintenance.md)).

### observational (never required)

Runs after `quality` passes, with its own build. It may fail without failing the
workflow; a summary and a `::warning` report each check that did not succeed.

- `pnpm perf:lighthouse`: scores vary with the machine ([performance.md](performance.md)).
- `pnpm security:origins`: also visits giscus.app, a third party that may be down.
- `pnpm links:external`: remote sites rate-limit, block bots and go down.

## setup

Every job uses `.github/actions/setup`. Versions come from the repository's own pins.

```
Node ········ .nvmrc
pnpm ········ package.json#packageManager
packages ···· pnpm install --frozen-lockfile
cache ······· the pnpm store, keyed on pnpm-lock.yaml; never node_modules or builds
Chromium ···· installed by Playwright on every run, never cached
Firefox ····· 157.0.1, pinned in the action; the origin check reads FIREFOX_BIN
```

- Chromium is not cached so that a Playwright upgrade cannot meet a stale browser.
- The origin check drives Firefox over WebDriver BiDi. Bump that version deliberately.
- `dependency-audit` skips both browsers.

## commit messages

`quality` runs commitlint on the commits an event introduces. The rules are the
standard Conventional Commits ones plus the `content` type for posts
(`commitlint.config.mjs`).

| Event               | Range checked                             |
| ------------------- | ----------------------------------------- |
| `pull_request`      | the PR's base commit to its head commit   |
| push to `main`      | the push's `before` to its `after` commit |
| `workflow_dispatch` | none: there is no range, so it is skipped |

- A branch's first push (an all-zero previous SHA) is skipped, with a message.
- A push whose previous commit is missing or malformed, which a forced push can
  cause, fails instead of letting unchecked commits through.
- Merge commits made by git or GitHub are ignored (commitlint's defaults).
- Older history that predates the convention is never checked.
- The checkout uses `fetch-depth: 0`: a shallow clone lacks the base commit, and a
  targeted fetch would need extra logic for forks.

```sh
pnpm commits:check                              # origin/main..HEAD
pnpm commits:check -- --from <ref> --to <ref>   # an explicit range
pnpm commits:test                               # the tooling's tests, in pnpm validate
pnpm hooks:install                              # optional commit-msg hook, this clone only
```

CI is authoritative with or without the hook.

## action pinning

Every external action, in the workflows and in the composite action, is pinned to a
full commit SHA with a `# vX.Y.Z` comment. When a tag is an annotated object, pin the
commit it points to. The workflow files hold the current versions;
[Dependabot](security-maintenance.md#dependabot) proposes updates.

## failure artifacts

- `quality`, on failure: `e2e/.results` (screenshots, traces) and `perf/.results`.
- `observational`, always: `perf/.results` (Lighthouse reports).
- Kept 7 days. Never `node_modules` or builds.

## guard

`security/workflows.test.mjs` runs in `pnpm security:check`, so in `pnpm validate`. It
fails when a workflow or action:

- uses an action without a 40-character SHA and a version comment;
- uses `pull_request_target`, `write-all`, `id-token`, a secret, or any `write`
  permission (CodeQL's `security-events: write` is the one exception);
- drops the concurrency cancellation, a job timeout or the frozen install;
- keeps checkout credentials, or puts an expression in a `run:` block;
- tolerates failures in `quality`, drops one of its checks, or lets it run
  `perf:lighthouse`, `links:external` or the origin check with third parties;
- stops the dependency audit from blocking;
- schedules a run daily or on a busy minute;
- removes CodeQL's fork guard, or loosens the Dependabot rules (actions weekly, majors
  ungrouped, no auto-merge).

## read next

<pre>
<a href="operations.md">operations.md</a> ·············· the same checks by hand, and GitHub settings
<a href="security-maintenance.md">security-maintenance.md</a> ···· audit, CodeQL, Dependabot
<a href="browser-checks.md">browser-checks.md</a> ·········· what the browser step covers
<a href="development.md">development.md</a> ············· running things locally
</pre>
