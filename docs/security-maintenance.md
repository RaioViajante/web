# security maintenance

what runs without anyone asking, what blocks a merge, and what stays manual.

```
pnpm audit:check ············ dependency advisories: every pull request, main, weekly
pnpm security:check ········· headers, security.txt, storage, origins, workflow rules
dependabot ·················· weekly updates for GitHub Actions and the listen API
api job (ci.yml) ············ vulnerabilities in the listen API's image
CodeQL ······················ pull requests, main and weekly; not a required check
security-maintenance.yml ···· weekly security.txt expiry and audit
```

## dependency audit

`pnpm audit:check` (`security/audit-check.mjs`) runs `pnpm audit --json` for the whole tree and
for production dependencies, then applies `security/audit-exceptions.json`, the only place
exceptions live. It needs the registry, so it is **not** in the offline `pnpm validate`; CI runs
it as the separate blocking job `dependency-audit`.

It fails on:

- any critical advisory;
- any production HIGH, even an excepted one;
- any advisory without an exception, at any severity;
- an exception whose advisory is gone, whose id, severity or affected version changed, or that
  now has a fix;
- a new dependency path, or an exception in the wrong production/development class;
- an expired exception;
- missing audit data.

The rules are pure code with fixture tests (`security/audit-policy.test.mjs`).

### exceptions

There are currently no dependency-audit exceptions.

An exception is never a permanent waiver. It must expire no more than 60 days after its
decision. When the date passes, the gate fails and a person must review: fix or upgrade the
dependency, or renew deliberately by editing the decision and expiry in the JSON. Nothing
extends an exception automatically.

Three earlier exceptions were removed because GitHub withdrew the advisories. None of the
packages has a patched release to move to, and the gate still fails on any new advisory for
them.

| Package            | Withdrawn advisory                                                       | On         | Still in the tree through                                                     |
| ------------------ | ------------------------------------------------------------------------ | ---------- | ----------------------------------------------------------------------------- |
| `braces` 3.0.3     | [GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm) | 2026-10-23 | development ESLint tooling only (`eslint-config-next`, `eslint-plugin-astro`) |
| `sprintf-js` 1.0.3 | [GHSA-hp3w-g68c-fv3c](https://github.com/advisories/GHSA-hp3w-g68c-fv3c) | 2026-10-22 | dump's `gray-matter > js-yaml > argparse`, and Jest                           |
| `deepmerge` 4.3.1  | [GHSA-gcqx-w48m-w2h4](https://github.com/advisories/GHSA-gcqx-w48m-w2h4) | 2026-11-16 | Jest's `jest-config` only, in dump's tests                                    |

## patched within existing ranges

The lockfile resolves `js-yaml` to 3.15.3 and 4.3.3, and `ws` to 7.5.16 and 8.23.4.
Their existing parent ranges allow these updates.

## overrides

In `pnpm-workspace.yaml`. Each replaces a vulnerable version its owner still asks for. Remove
one when the owning package ships the fix.

| Override                        | Why                                                                                                                                                                                           | Remove when                                                            |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `fflate` 0.7.3 to 0.7.5         | satori pins 0.7.3, which has a denial of service in `unzipSync`                                                                                                                               | satori ships the fix                                                   |
| `satori` 0.25.0 to 0.33.5       | `@vercel/og` 0.11.1 pins 0.25.0, which escapes SVG incorrectly (GHSA-wx4j-mvgx-mqwp, fixed in 0.33.5)                                                                                         | `@vercel/og` ships it in a version we can use                          |
| `sharp` 0.34.5 to 0.35.5        | `@vercel/og` 0.11.1 asks for `^0.34.5`, with libvips/librsvg advisories fixed in 0.35.5                                                                                                       | same                                                                   |
| `zod` to 4.6.7                  | chromium-bidi accepts 3 or 4, but the lockfile kept 3.25.76 (GHSA-mrhx-c7xc-m3w5)                                                                                                             | the lockfile resolves a patched version without it                     |
| `minimatch` 9 and 10 to 11.0.31 | GHSA-g3hv-75wg-m249 and later advisories through GHSA-p9q2-3w37-w9wr                                                                                                                                                          | typescript-estree, glob and test-exclude ask for a patched range       |
| `glob` 9 to 14.0.1, to 15.0.14  | GHSA-3g3m-2fjr-6pw4 and later advisories through GHSA-w4g8-mp59-hhc3                                                                                                                                                          | Jest and its coverage tooling ask for a patched range                  |
| `minimatch` 3.1.5 to the shim   | same minimatch advisory; see [the shim](#minimatch-shim)                                                                                                                                      | eslint and its plugins ask for minimatch 11 or later, or stop using it |
| `css-what` 7 to 8.1.0           | svgo 4.1.0 asks for `^7.0.0`, which has no fix (GHSA-4x64-245j-54h4, GHSA-2xp8-p559-r942, GHSA-9j36-46c5-8qff)                                                                                | svgo asks for css-what 8                                               |
| `css-select` 6 to 7.0.0         | svgo 4.1.0 asks for 6, which asks for domutils 3; the fix is only in domutils 4.1.0 (GHSA-42h4-gpjh-8xhf, GHSA-qx47-vpjg-465w, GHSA-f3vc-4w2g-4762, GHSA-5pwf-qwq7-cwxj, GHSA-pvqx-4ghw-x6gp) | svgo asks for css-select 7                                             |
| `parse5` 7 to 8.1.1             | jsdom 26, `@types/jsdom`, hast-util-raw and hast-util-from-html ask for `^7.0.0`, which has no fix (GHSA-wp8c-jm64-5g84)                                                                      | those packages ask for parse5 8                                        |

- **Reported:** minimatch and glob on 2026-10-30, css-what on 2026-12-10, domutils and parse5 on
  2026-12-22.
- **`@vercel/og`:** 1.0.3 drops sharp and asks for satori 0.33.5, but does not load in Astro's
  prerender ("Dynamic require of fs"), so it is not used. Generated social images were compared
  before and after the satori and sharp overrides and are byte for byte identical.
- **ESM only:** css-what 8, css-select 7 and parse5 8 have no CommonJS build, which Node 24's
  `require` of ES modules covers.
- **svgo** calls only `is`, `selectAll` and `selectOne` from css-select; all three remain in 7.
  It is in the production class through astro, but docs and lab do not configure it. With
  css-what 8, output for one test SVG and the docs and lab builds were identical.
- **pnpm warns** that two minimatch overrides match the same dependency. The result is right:
  eslint and its plugins get the shim, the rest get 11.0.31.

### pinned: shiki

`packages/design` pins shiki to 4.4.3. In 4.6.0 the inlined Oniguruma WebAssembly fails to load
under the design tests' jsdom. Lift the pin when that works. Changing an override makes pnpm
re-resolve `packages/design`, so check that its direct dependencies did not move by accident.

### minimatch shim

minimatch 3.1.5 cannot be overridden directly. Its consumers (eslint 9, `@eslint/config-array`,
`@eslint/eslintrc`, `eslint-plugin-import`, `-jsx-a11y` and `-react`) call the module itself, and
minimatch 11 has only named exports. When this was decided, the newest eslint asked for
`^10.2.x`, also affected, so there was no upstream release to wait for.

`security/minimatch-compat` is a private package with one line of code:
`module.exports = require("minimatch-modern").minimatch`, where `minimatch-modern` is
`npm:minimatch@11.0.31`. It is a wrapper over a patched release, not a reimplementation and not
an upstream fix of 3.1.5. It says nothing about vulnerabilities in other glob or pattern code.

**Exposure.** The advisory covers every release below 11.0.1, but 3.1.5 has neither the
vulnerable `firstPhasePreProcess` nor the `optimizationLevel` option. That was checked in the
source and with a bounded reproduction. None of the consumers sets `optimizationLevel`, whose
default is 1. The shim removes a flagged release, without evidence of exposure.

**Evidence.** `security/minimatch-compat.test.mjs` resolves `minimatch` as eslint does and checks
the version, the call shape, 21 results taken from 3.1.5, the missing `makeRe` and the patched
limit. One-off comparisons with 3.1.5 were made in October 2026 on 11.0.3 and apply only to that release:

```
callable form ············ 5,730 of 5,733 combinations agreed
Minimatch class ·········· 1,323 of 1,323 agreed
with eslint's options ···· 12 of 2,176 differed, all paths with a .. segment
plugin rules ············· 7 of the 8 that call minimatch gave the same findings
```

**Known differences from 3.1.5:**

- There is no `makeRe`. `import/no-internal-modules` fails to load with `makeRe is not a
  function` if enabled with `allow` or `forbid`. No app enables it. A stand-in would hide wrong
  results, so none was added.
- `nonegate: true` with a leading extglob negation, `!(a|b)*`, differs. No config here sets it.
- With `dot: true` (and `matchBase: true` for `.*`), 3.1.5 matched `/abs/..` against `.*` and
  `**/.*`; 11 does not. No pattern or path in our configs is affected.
- At `optimizationLevel` 2, a pattern past `braceExpandMax` (100,000 by default) throws a
  `RangeError` ("too many patterns"). glob 15.0.14 uses level 2 with a limit of 10,000, so
  a glob that repeats `**/../<dir>` 14 or more times throws. No pattern here contains `**/..`.
  The limit bounds the work; it does not make a very large pattern free.
- More than 256 extglobs in a pattern throws a `TypeError` ("too many extglobs") at any level.
- `escape()` also escapes a leading `#` or `!`, and `unescape()` matches. No shim consumer calls
  either.

**Maintenance:**

- After changing eslint, `eslint-config-next` or the three plugins, run `pnpm audit:check` and
  `pnpm lint`. If one asks for a different minimatch 3 release, the override stops matching and
  the audit fails, as intended.
- After editing the shim, run `pnpm install` again, because `file:` copies it. It has no
  integrity hash: review it like code.
- The audit reports the shim's dependency as minimatch 11, so new advisories still show up.
- Once the shim is gone, review the other minimatch and glob overrides one by one.

**Watch:** [eslint/eslint](https://github.com/eslint/eslint),
[eslint/eslintrc](https://github.com/eslint/eslintrc),
[eslint/rewrite](https://github.com/eslint/rewrite) (`@eslint/config-array`),
[import-js/eslint-plugin-import](https://github.com/import-js/eslint-plugin-import),
[jsx-eslint/eslint-plugin-react](https://github.com/jsx-eslint/eslint-plugin-react),
[jsx-eslint/eslint-plugin-jsx-a11y](https://github.com/jsx-eslint/eslint-plugin-jsx-a11y)
and [isaacs/minimatch](https://github.com/isaacs/minimatch).

### fixed by updating

No exception, override or follow-up is left for these.

| Package                   | Now               | Advisories                                                                                                                                        | Published           |
| ------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| `next`                    | 16.4.6            | GHSA-mfr8-8qww-v76h, GHSA-vc7v-qv4w-wrv8, GHSA-7qx7-33qx-rqx2, GHSA-f3mh-rxg3-f5g2, GHSA-pc58-hwjq-p385, GHSA-rhh4-g77r-r9qj, GHSA-vvgp-ww4w-46vf | 2026-11-16 to 11-19 |
| `cross-spawn`             | 7.1.2             | GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh, GHSA-w3gc-668g-rf8f (Windows only)                                                                      | 2026-12-01 to 12-04 |
| `ws`                      | 8.23.1 and 7.5.14 | GHSA-37g9-w4hg-h9qr                                                                                                                               | 2026-12-01 to 12-04 |
| `minimatch` 11            | 11.0.10           | GHSA-cf2h-pxjq-68xw, GHSA-c859-jr93-m5j4, GHSA-hqmv-qgp3-jx75; 11.0.9 was skipped for GHSA-3924-r96c-gp9w                                         | 2026-12-01 to 12-04 |
| `glob` 14                 | 14.0.7            | GHSA-qxr8-q827-836c, GHSA-c6wh-w8c3-cv3g                                                                                                          | 2026-12-01 to 12-04 |
| `vite`                    | 8.3.8             | GHSA-p4f5-76q4-ffq7 (dev server only; the deployed sites run none)                                                                                | reported 2026-12-22 |
| `semver`                  | 7.8.6 and 6.3.2   | GHSA-rfgr-cjwv-66j6                                                                                                                               | reported 2026-12-22 |
| `pnpm`                    | 12.30.1           | GHSA-jg5c-8mvg-5wph (needs `enable-global-virtual-store`, which pnpm turns on for its own package-manager installs)                               | 2026-12-22          |
| `es-toolkit`              | 1.54.0            | GHSA-mc5p-3gj7-h877                                                                                                                               | 2026-12-22          |
| `postcss-selector-parser` | 7.2.1             | GHSA-67xj-gfww-g738                                                                                                                               | 2026-12-22          |

## dependabot

`.github/dependabot.yml` updates three things weekly: GitHub Actions, the listen API's Maven
dependencies, and the images in its `Dockerfile`, which are pinned by digest. The `postgres` image of
its tests and `compose.yaml` is updated by hand, in both places.

**GitHub Actions** are updated in the workflows and the local
composite action. Pins are full SHAs with a `# vX.Y.Z` comment, and Dependabot rewrites both.
For each of the three, minor and patch updates share one pull request and majors stay separate. At
most five are open, with no auto-merge, labels or reviewers.

**Java stays on 25**, the LTS release. Dependabot ignores new major versions of the `eclipse-temurin`
image and still proposes the patches of 25. It never touches `java.version` in `pom.xml` or
`java-version` in the workflows, so another LTS is a change by hand in all of them, and
`security/workflows.test.mjs` fails while they differ.

The `/.github/actions/*` entry is needed because the default for `/` covers only
`.github/workflows` and a root `action.yml`. Dependabot's first run (2026-10-07) updated
`/.github/actions/setup`, so the glob works.

**Package (pnpm) version updates are intentionally not automated.** This repository uses pnpm
12.30.1, and GitHub documents Dependabot pnpm support only through v10, so no unsupported
configuration, downgrade or other updater is used. Versions are reviewed by hand;
`pnpm audit:check` watches for advisories. Re-evaluate when GitHub documents support for the
pnpm version in use.

**Security updates and alerts** are separate GitHub settings. The intentional state: alerts
enabled, security updates disabled.

## codeql

`.github/workflows/codeql.yml` analyses `javascript-typescript` with `build-mode: none`, and
`java-kotlin` by watching Maven compile the listen API. Both use the default queries plus
`security-extended`. It runs on pull requests, pushes to `main`, weekly
(Wednesday 04:37 UTC) and manually. It runs on GitHub, not locally.

It is the one workflow that can write to GitHub: `security-events: write` to upload results, plus
`contents: read`. A test enforces that, and that CI stays read-only. GitHub's template adds
`packages: read` and `actions: read` only for private or internal repositories.

**The setting it relies on:** Settings > Advanced Security (Code security) > CodeQL analysis must
use this workflow, with GitHub's _default setup_ off. The two are alternatives.
[operations.md](operations.md) records the current settings.

Pull requests, as far as GitHub's documentation says:

- **Same-repository** pull requests run, with the job's `security-events: write`.
- **Dependabot** pull requests are same-repository, and GitHub says code scanning accepts their
  upload on `pull_request` even though the token is read-only. The trap is a Dependabot change
  _merged by squash_: the push to `main` runs read-only and the upload fails. Merge Dependabot
  pull requests with a merge commit or auto-merge, as GitHub recommends.
- **External fork** pull requests are skipped by a job-level condition
  (`head.repo.full_name == github.repository`). Their token is read-only and no documentation we
  found says the upload is accepted, so they get no extra access and no `pull_request_target`.
  Their code is analysed once merged. If GitHub confirms the upload works for forks, drop the
  condition.

CodeQL is **not** a required check. Making it one is a separate decision: only once its behavior
on these pull requests is understood and the check name it actually emits is known. The name is
not assumed here.

## scheduled maintenance

`.github/workflows/security-maintenance.yml` runs weekly (Monday 06:17 UTC) and manually. It is
read-only, uses no secrets, and regenerates or commits nothing:

- `node security/sync-vercel.mjs --check` fails if a `security.txt` or a generated `vercel.json`
  header differs from its source, or if `Expires` is past, within 30 days or too far ahead.
- `pnpm audit:check` catches a new advisory, a fix for an accepted one, or an exception reaching
  its date, even with no commits.

**Limit:** GitHub disables scheduled workflows in a public repository after about 60 days without
activity, so this is not a guarantee. Review by hand, whether or not Actions still runs:

```
security.txt ········ before 2027-09-01, when its renewal window opens (Expires 2027-10-01)
audit exceptions ···· before each one expires (none at present)
```

No bot files issues: that would need write access and would stop with the schedule.

## workflow policy

`security/workflows.test.mjs` (in `pnpm security:check`) scans every workflow and composite
action. It requires:

- full-SHA pins with version comments;
- no `pull_request_target`, no secrets, and no event text in shell;
- read-only top-level permissions, with one more for two jobs: CodeQL's `security-events`, and the
  listen deploy's `id-token`, which signs in to Google Cloud and changes nothing on GitHub;
- the listen deploy only from `main`, in its protected environment and in its order;
- concurrency, timeouts and off-peak weekly schedules;
- checkout without persisted credentials;
- no audit suppression.

## repository settings

Manual, on GitHub. This is the intended configuration; [operations.md](operations.md) records
what has been checked, with the Vercel and live-host checks.

- **`quality`** and **`dependency-audit`** are required checks, and **`api`** and **`infra`** are
  meant to be. `observational (non-blocking)`
  and CodeQL are not.
- CodeQL analysis uses the advanced workflow, not default setup.
- Dependabot **alerts** are enabled and **security updates** disabled, with secret scanning and
  push protection where available.
- Actions is enabled with read-only default workflow permissions.
- Dependabot pull requests are merged with a merge commit, not squash.

## read next

<pre>
<a href="ci.md">ci.md</a> ·················· the CI jobs
<a href="security-headers.md">security-headers.md</a> ···· headers and CSP
<a href="security-txt.md">security-txt.md</a> ········ the contact file and its renewal
<a href="network-origins.md">network-origins.md</a> ····· which hosts the apps may contact
<a href="operations.md">operations.md</a> ·········· live checks and current settings
</pre>
