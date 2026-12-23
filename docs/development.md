# development

install, run and validate the repository on your machine.

## requirements

<pre>
Node.js ···· 24.20.0, pinned in <a href="../.nvmrc">.nvmrc</a>; the workspace requires Node 24
pnpm ······· 12.30.1, pinned as packageManager in <a href="../package.json">package.json</a>
</pre>

## install and run

```sh
pnpm install                              # every app, from the root lockfile
pnpm --filter @raioviajante/root dev      # or dump, docs, lab, roll
pnpm --filter @raioviajante/dump test     # any app script works the same way
```

- Scripts also work from inside an app's folder.
- No root command starts every app. Root and dump share Next's default port, and docs,
  lab and roll share Astro's, so running several at once needs explicit ports.
- Go has no `dev` script: it is redirects that only Vercel applies, plus a static 404 page.

## validate

```sh
NEXT_PUBLIC_SITE_URL=https://dump.raioviajante.com pnpm validate
```

It runs, in order:

```
format:check, lint, typecheck ···· in each package that defines them
test, build ······················ the same
site:check ······················· locale registry
security:check ··················· headers, security.txt, storage, origins, workflows
seo:check ························ SEO rules, and the built docs and lab
links:test ······················· link tooling, Markdown links, go's shortcuts
commits:test ····················· commit-message tooling
```

Which package defines which script is the table in
[AGENTS.md](../AGENTS.md#validation-and-git). Docs, lab and roll typecheck with
`astro check`. CI runs the same, then the browser, HTTP, weight and link checks
([ci.md](ci.md)).

## environment variables

Only dump needs one. `NEXT_PUBLIC_SITE_URL` is public configuration, not a secret: dump's
canonical origin, used by canonical links, Open Graph URLs, the RSS feed and the sitemap.
`apps/dump/lib/site.ts` takes the first of:

1. `NEXT_PUBLIC_SITE_URL`; production sets `https://dump.raioviajante.com`.
2. `VERCEL_PROJECT_PRODUCTION_URL`, which Vercel provides.
3. `http://localhost:3000`.

To reproduce production URLs locally:

```sh
NEXT_PUBLIC_SITE_URL=https://dump.raioviajante.com pnpm --filter @raioviajante/dump build
```

Root also reads `DUMP_FEED_ORIGIN`, set only by the local checks and never in production
([links.md](links.md#one-commit-no-deployed-content)).

## packages

- pnpm only. CI rejects `package-lock.json` and `yarn.lock`.
- One root `pnpm-lock.yaml`; apps have no lockfiles of their own.
- Apps declare their own dependencies. Versions do not need to match across apps.
- Upgrades are intentional and scoped to the app that needs them.
- Packages with install scripts are listed under `allowBuilds` in `pnpm-workspace.yaml`;
  pnpm fails the install for unlisted ones.

## generated output

Not committed, and never edited by hand:

```
node_modules/ ············ everywhere
.next/, next-env.d.ts ···· root, dump
dist/, .astro/ ··········· docs, lab, roll
*.tsbuildinfo ············ TypeScript
```

## read next

<pre>
<a href="../CONTRIBUTING.md">CONTRIBUTING.md</a> ···· what to run for which change
<a href="architecture.md">architecture.md</a> ···· how the pieces fit
<a href="ci.md">ci.md</a> ·············· what runs on a pull request
</pre>
