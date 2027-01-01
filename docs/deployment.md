# deployment

how the seven Vercel projects are set up, when each one rebuilds, and how the listen API deploys.<br>
what is live, and what was checked, is in [operations.md](operations.md).

## projects

| Domain                  | Vercel project     | Root Directory | Framework |
| ----------------------- | ------------------ | -------------- | --------- |
| `raioviajante.com`      | `raioviajante.com` | `apps/root`    | Next.js   |
| `dump.raioviajante.com` | `dump`             | `apps/dump`    | Next.js   |
| `docs.raioviajante.com` | `docs`             | `apps/docs`    | Astro     |
| `lab.raioviajante.com`  | `lab`              | `apps/lab`     | Astro     |
| `roll.raioviajante.com` | `roll`             | `apps/roll`    | Astro     |
| `go.raioviajante.com`   | `go`               | `apps/go`      | none      |
| `listen.raioviajante.com` | `listen` | `apps/listen/web` | Astro |

Listen's [API](#listen-api) is live on Google Cloud Run. See the [web setup](#listen-web)
for the first release of `listen.raioviajante.com`.

- Every project deploys from `RaioViajante/web`, production branch `main`.
- `www.raioviajante.com` redirects (308) to `raioviajante.com`.
- Domains belong to the Vercel projects, not to the Git repository. Changing a project's
  repository or Root Directory does not move its domains.
- DNS for `raioviajante.com` is managed in Cloudflare.

## build and install

Vercel detects pnpm from `packageManager` and installs the whole workspace from the root
`pnpm-lock.yaml`, with the install-script policy in `pnpm-workspace.yaml`. The app's
`build` script then runs in its Root Directory. Install and build commands are not
overridden, on purpose. Go is the exception: it installs and builds nothing.

Social images are generated at build time from the shared fonts, artwork and tokens. No
external image service or secret is involved.

## vercel.json

Each app has an `apps/<app>/vercel.json`. Vercel reads it from the Root Directory, and it
wins over the same setting in the dashboard.

```
framework ········ nextjs (root, dump), astro (docs, lab, roll), null (go)
ignoreCommand ···· node ../../security/vercel-ignore.mjs, the shared script; listen uses one extra parent directory
headers ·········· security headers for docs, lab, roll, go and listen
```

- `node security/sync-vercel.mjs` generates the headers; `pnpm security:check` checks them.
- Root and dump set headers in their Next config, where dump's redirects live too.

### go

`apps/go` has no dependencies and no build. Its `vercel.json` also sets:

- `installCommand`: empty, so Vercel skips the install. `outputDirectory` is `public`,
  served as it is.
- `redirects`: generated from `apps/go/links.json` by
  `pnpm --filter @raioviajante/go sync`; a test keeps the two equal. `permanent: false` is
  a 307 on Vercel, so a destination can change later.
- `trailingSlash: false`: `/github/` is sent to `/github` instead of missing.

## ignored build step

Every project skips builds for commits that do not affect it. Each `vercel.json` holds the
same command, and the logic lives in one tested script:

```json
"ignoreCommand": "node ../../security/vercel-ignore.mjs"
```

Vercel runs it in the project's Root Directory before dependencies are installed, so it
needs only Node and git. The exit code decides: **1 builds, 0 skips**
([Vercel's rule](https://vercel.com/docs/project-configuration/project-settings#ignored-build-step)).

The script compares `VERCEL_GIT_PREVIOUS_SHA`, the commit of the project's last successful
deployment, with `HEAD`, so every commit in a push counts. It skips only when git proves
nothing changed in:

```
apps/<app> ········· the app itself, and no other app
package.json ······· workspace scripts and package-manager metadata
pnpm-* ············· the lockfile and the workspace file
packages/design ···· the shared package
packages/observability  the server logger of root and dump
security ··········· headers, security.txt, and this script: a new rule rebuilds all
seo ················ metadata, sitemap, robots, manifest and JSON-LD helpers
site ··············· canonical origins and contact constants
```

- **Anything doubtful builds:** a missing, malformed or unknown previous SHA, a previous
  commit that is not in the clone (shallow clones are common), an unrecognizable working
  directory, or a git error. A wrongly skipped deployment is the costly mistake.
- A shared path rebuilds all seven projects, even an app that does not use it: go does not
  use `packages/design`, and roll takes only its reduced-motion helper.
- Changes only under `docs/`, in the root README or in other apps skip a project.
- `apps/listen/web` is one level deeper, so its command is `node ../../../security/vercel-ignore.mjs`. It also watches
  `apps/listen/api/openapi.json`, the contract its client is generated from; nothing else in the
  API rebuilds it.
- **When an app starts using a new shared folder, add it to `sharedPaths` in the script
  first**, so a shared change can never skip one of its consumers.

`security/vercel-ignore.test.mjs` runs the real script in throwaway git repositories and
covers each rule above. It proves the script, not how Vercel evaluates the setting; that is
confirmed on real deployments ([operations.md](operations.md)).

## listen web

After merging the web app, follow these steps in order. The weekly production check includes the
host from this release.

1. Import `RaioViajante/web` as project `listen`. Choose Astro, set the Root Directory to
   `apps/listen/web`, and enable files outside the Root Directory. Use Node 24.x, production branch
   `main`, default install and build commands, standard preview protection, and no environment variables.
2. Add `listen.raioviajante.com` under the project's domains. Use the CNAME target that Vercel
   shows for that exact domain.
3. In the Cloudflare zone for `raioviajante.com`, set the `listen` CNAME to that target, with
   **DNS only**. Add a verification TXT only if Vercel requests one.
4. Wait for Vercel to show a valid domain and HTTPS. Check health, anonymous session, GitHub
   redirect, owner sign-in and sign-out, and rejection with another account. Verify the API
   keeps its own headers and supplies no cookie on an anonymous session request.

The production callback is on the custom domain. On Vercel previews the sign-in link takes the
owner to the production origin. The rewrite keeps API traffic same-origin for the browser.

## listen API

The one thing here that Vercel does not deploy. Live on Cloud Run since 2026-12-29. How its cloud was
set up is in [infra/listen](../infra/listen/README.md#first-time); the reasons, in
[0006](decisions/0006-public-repository-deploys.md).

`.github/workflows/listen-api-deploy.yml` starts on a push to `main` that changes `apps/listen/api`,
or by hand, and only while the repository variable `LISTEN_API_DEPLOY_ENABLED` is `true`:

1. **build:** run the tests, build the image and scan it. This job cannot sign in to Google.
2. **deploy** waits for the owner's approval of the `listen-production` environment, then:
   1. pushes the image;
   2. runs the migration job, from that image, and waits for it;
   3. creates the revision with no traffic, tagged `candidate`;
   4. asks `/api/health/ready` on the candidate's own address, with the
      [probe key](decisions/0006-public-repository-deploys.md);
   5. moves the traffic.

- **If a step fails, the current revision keeps serving.** A failure after step 2 leaves the database
  migrated, so every migration must work with the revision before it
  ([migrations](../apps/listen/api/README.md#migrations)).
- One deploy runs at a time, and a new one waits instead of cancelling it.
- Going back: [infra/listen](../infra/listen/README.md#afterwards).

## environment

Environment variables cannot live in `vercel.json`, so they are set in the dashboard.
Dashboard values cannot be read from the repository.

- **dump:** `NEXT_PUBLIC_SITE_URL` in Production sets the canonical origin. Without it dump
  falls back to `VERCEL_PROJECT_PRODUCTION_URL`
  ([development.md](development.md#environment-variables)).
- **The other projects** need no custom variables.

## owner checklist (vercel dashboard)

Only what cannot live in the repository. Screen names follow the dashboard as last
documented and may have moved slightly.

For every project (`raioviajante.com`, `dump`, `docs`, `lab`, `roll`, `go`):

1. **Root Directory.** Settings → Build and Deployment → Root Directory: as in the
   [projects](#projects) table. `vercel.json` is only read from this directory.
2. **Include files outside of the Root Directory in the Build Step.** Same section:
   enabled. The workspace install, the social images and the Ignored Build Step need files
   outside the app.
3. **Production branch.** Settings → Git (or Environments → Production → Branch Tracking):
   `main`.
4. **Domains.** Settings → Domains: as in the table, and for `raioviajante.com` the
   `www.raioviajante.com` redirect (308) to `raioviajante.com`. DNS stays in Cloudflare.
5. **Old Ignored Build Step (optional).** Settings → Build and Deployment: if a command was
   set by hand, set it back to Automatic. `vercel.json` overrides it either way.
6. **Node.js version.** Settings → Build and Deployment: `24.x`. A new project starts on
   Vercel's default, which may be newer. The app's `engines.node` overrides this setting:
   write `24.x`, never `>=24`, which takes the newest major Vercel offers. `apps/docs` has
   no `engines.node` of its own, so check its setting in particular.

Per project:

7. **docs: `VERCEL_DEEP_CLONE`.** Not needed: "last updated" dates come only from explicit
   `lastUpdated` frontmatter, never from git history. Harmless if still set.
8. **dump: `NEXT_PUBLIC_SITE_URL`.** Settings → Environment Variables: keep
   `https://dump.raioviajante.com` for Production. Preview may be left unset.

After changing a setting, or setting up a new project:

9. **Verify.** For go, use its list in
   [operations.md](operations.md#first-deploy-live-checks). For the others, check the
   sitemap, robots, social images, host 404, cross-origin search index, icons and manifest.
   Then check that a commit touching only `packages/design` rebuilds all seven projects, and
   one touching only `apps/docs` rebuilds only docs (Deployments shows "Canceled by Ignored
   Build Step" for the others).

Passing checks locally does not mean anything was deployed.

## read next

<pre>
<a href="operations.md">operations.md</a> ·········· production state, live checks
<a href="security-headers.md">security-headers.md</a> ···· what the headers are
<a href="ci.md">ci.md</a> ·················· what runs before a merge
</pre>
