# AGENTS.md

Instructions for RaioViajante/web. App `AGENTS.md` files add local rules;
explicit task instructions take precedence. `CLAUDE.md` mirrors this file.

## Repository

| Path                     | Package                       | Purpose                             |
| ------------------------ | ----------------------------- | ----------------------------------- |
| `apps/root`              | `@raioviajante/root`          | Personal home and ecosystem index   |
| `apps/dump`              | `@raioviajante/dump`          | Technical writing                   |
| `apps/docs`              | `@raioviajante/docs`          | Curated technical documentation     |
| `apps/lab`               | `@raioviajante/lab`           | Interactive experiments             |
| `apps/roll`              | `@raioviajante/roll`          | Photo hobby, with its own design    |
| `apps/go`                | `@raioviajante/go`            | Short links: redirects only         |
| `apps/listen/web`        | `@raioviajante/listen`        | Read-aloud tool, web                |
| `apps/listen/api`        | none: Maven, not pnpm         | Read-aloud tool, API (Cloud Run)    |
| `packages/design`        | `@raioviajante/design`        | Shared design, behavior and artwork |
| `packages/observability` | `@raioviajante/observability` | Server logs of root and dump        |

- Apps deploy independently and never import one another. Packages never import
  apps. Repository docs live in `docs/`; app maintenance docs in `apps/*/docs/`.
- Beside the apps: `site/` (origins and contact constants, imports nothing),
  `seo/` (metadata, sitemap, robots, manifest, JSON-LD) and `security/` (headers,
  security.txt, verification) import `site/`, never an app; `packages/design`
  may import `site/`; `packages/observability` imports nothing. No re-export shims. See `docs/architecture.md`.
- Use English for repository content, identifiers, comments, commits and GitHub
  metadata. Do not rewrite unrelated existing content just to enforce this.
  Portuguese is allowed only as an intentional public localized artifact:
  translated copy and content, localized metadata, catalog values, slugs and
  tag labels, reviewed legal copy, and tests or fixtures asserting Portuguese
  output. Code, identifiers, config keys, comments, docs, commits, PRs, issues
  and stable internal ids (`contentId`, route keys) stay English. See
  `docs/i18n.md`.
- Inspect relevant code and docs before editing. Preserve unrelated owner edits.
- pnpm 12.30.1 only, Node 24 from `.nvmrc`. One workspace and root lockfile;
  change the lockfile only through pnpm. Prefer named filters from the root.
- Scope dependency changes to the task. Do not unify intentional version
  differences. Packages with install scripts need workspace `allowBuilds` entries.

## Shared design

Read `docs/design-system.md` and `docs/blocks.md` for the implemented contract.

- Every repeated component, style, behavior, sound and artwork has one
  implementation in `packages/design`. Apps own routes, content and unique
  interactions. Play does not automatically inherit this system.
- `apps/roll` is outside this system: its own design (DM Mono, white page, no
  sound, search or Portuguese), described in `apps/roll/AGENTS.md`. It takes
  only the reduced-motion helper from the package. "All four apps" below means
  root, dump, docs and lab.
- `apps/go` is outside it too: redirects and one plain 404 page, described in
  `apps/go/AGENTS.md`.
- `apps/listen` is the owner's read-aloud tool: `web` is static Astro and `api`
  is Java on Cloud Run, described in `infra/listen`. `web` uses the shared tokens,
  font, parts and templates, but not the four-site shell, sound, search or
  Portuguese. See `docs/decisions/`. "All four apps" does not include it.
- All four apps load `@raioviajante/design/styles.css`. Colors come from
  `styles/tokens.css`; literals belong only there, in the tested Shiki mirror
  and in `styles/project-art.css` (Root's project-sketch palettes, loaded only
  by the pages that show them).
  Page chrome is gray; color belongs inside code, lab output and project sketches.
- One typeface: self-hosted Noto Sans Mono, preloaded by each app. Social cards
  use the shared renderer and token colors. Never copy a renderer into an app.
- Use words for status, warnings and controls. No decorative icons, gradients,
  glow, colored badges, emoji, bento grids or second typeface. Preserve the
  documented root gallery effects and the case and Refrain exceptions below;
  do not add shadows elsewhere.
- Cases on Root (client work, academic projects and an own product) are the one other
  exception, only inside each case's approved design: shadows on framed
  screenshots, printed pieces and the demo layer, a blurred backdrop on that
  layer, a photo scrim and the brand's own typeface inside the card art, and a
  card slideshow that runs once in view (paused on hover or focus, still under
  reduced motion). The page chrome stays gray and in Noto Sans Mono. A demo
  under `/work/` keeps its brand's own design. Refrain's card art is the one
  project sketch with the same latitude: its site's own typeface (Verdana, a
  system face, so no font file), dotted paper, a ground that fades in, and
  dry vines and a bare tree that move while the card is hovered or focused.
  See `apps/root/docs/design.md`.
- Artwork lives once in `packages/design/assets`, with its all-rights-reserved
  license. Use `Art`/gallery static imports, meaningful alt text (empty for
  decorative images), explicit dimensions and lazy loading below the fold.
- Site icons are generated from `assets/icons/source.png` with
  `pnpm --filter @raioviajante/design icons`; never edit the app copies. The
  search illustration is derived from `assets/search/source/` with
  `pnpm --filter @raioviajante/design search-art`.
- The avatar belongs on index headers and social cards; the search character
  belongs on search, the 404 sticker on 404, and the empty-search sticker on
  empty results. Search heads are at least 28px. Other placements need a task.
- Soft blocks use the shared markup and build-time custom Shiki theme.
- Next.js renders shared React on the server. Astro uses `@astrojs/react`
  statically: no `client:*` or browser React. Shared `behavior` handles common
  interactions; lab benches use small plain TypeScript Astro scripts.
  Listen's home is the exception: its own external module mounts React for
  session state without Astro client directives.
- Web Audio synthesis lives in `packages/design/sound`; no audio files or sound
  on load. Use `data-sound` / `playSound`, one `rv-sound` cookie on
  `.raioviajante.com`, and respect reduced motion.
- Keep one h1, semantic landmarks, visible keyboard focus, 44px standalone
  controls, 4.5:1 text contrast and live feedback. Inline prose links retain
  natural text flow. Outcomes must remain clear without color or sound.
- Never publish placeholders or invent dates, versions, permissions or legal
  facts. Omit unknown facts and record them in the report. Preserve source
  placeholders in historical briefs. Document implemented and planned work honestly.

## Java

`apps/listen/api` is the only Java app. Its `README.md` has the details:

- Java 25 and Maven through the wrapper (`./mvnw`), never a global `mvn`. It is
  not in the pnpm workspace and no pnpm script runs it.
- Validate from `apps/listen/api` with `./mvnw -B verify`. The integration tests
  start Postgres with Testcontainers, so Docker must be running.
- Migrations never run when the API starts. Each one must work with the revision
  already in production: expand first, contract in a later deploy. See
  `docs/decisions/0006-public-repository-deploys.md`.

## Public repository

Anyone can read this code and call the deployed API directly, so security never
depends on either being hidden. Never commit a secret, key, token, DSN,
connection string, owner e-mail or `.tfvars` with values: commit `*.example`
files with placeholders, and keep secrets in Google Secret Manager (API) and
Vercel environment variables (web). The owner's numeric GitHub id is not secret,
but it is configuration: read it from an environment variable, never a constant.
`ci.yml` runs on `pull_request` with no
secrets; never add `pull_request_target` or let fork code reach a secret. Only
the listen API's deploy workflow may sign in to a cloud, from `main`, through
the protected `listen-production` environment, with Workload Identity Federation
and no service account keys. Never post a Terraform plan or state publicly. Pin
actions by commit SHA, with the least `permissions:` per job. Fixtures use
public-domain texts and invented data only.

## Observability

Root and dump log server errors and fallbacks through `@raioviajante/observability`: one
JSON line per event on stdout, never per request, never from the browser. Never log IPs,
headers, cookies, query strings, bodies, e-mail or visitor text. See `docs/observability.md`.

## Branches and staging

The design migration is complete; `docs/design-migration-plan.md` is a historical
record, not instructions. Work on the branch the task names, and inspect the
current Git state (branch, status, recent log) before changing anything. Stage
explicit files or hunks; never `git add -A` or `git add .`. Preserve unrelated
uncommitted edits, including playground edits.

## Validation and Git

| Package       | Scripts with `pnpm --filter @raioviajante/<package>` |
| ------------- | ---------------------------------------------------- |
| root          | `format:check`, `lint`, `typecheck`, `test`, `build` |
| dump          | `format:check`, `lint`, `typecheck`, `test`, `build` |
| docs          | `typecheck`, `test`, `build`                         |
| lab           | `format:check`, `lint`, `typecheck`, `test`, `build` |
| roll          | `format:check`, `lint`, `typecheck`, `test`, `build` |
| go            | `test`                                               |
| design        | `format:check`, `typecheck`, `test`                  |
| observability | `format:check`, `typecheck`, `test`                  |

Docs has no lint or format scripts; go has nothing to build. Shared/workspace changes require:

```sh
NEXT_PUBLIC_SITE_URL=https://dump.raioviajante.com pnpm validate
```

For UI changes, check desktop/mobile, keyboard, focus, overflow and relevant
interactions. Report only checks actually run. Use Conventional Commits in
English (CI checks them with commitlint; try `pnpm commits:check`); review
staged diffs and commit meaningful validated progress.
Never push without explicit authorization or rewrite imported history/tags
(`import/root`, `import/dump`, `import/docs`, `import/lab`).

## Production and generated files

- See `docs/deployment.md`: seven Vercel projects, Root Directory `apps/<app>` (listen: `apps/listen/web`).
  Each app's `vercel.json` holds its framework and Ignored Build Step
  (`security/vercel-ignore.mjs`), which must keep watching the shared paths
  listed there. Dashboard settings, domains and environment (dump
  `NEXT_PUBLIC_SITE_URL`) are infrastructure; change them only when explicitly
  requested. Do not claim an unverified rollout. See `docs/operations.md`.
- Never edit generated `node_modules/`, `.next/`, `dist/`, `.astro/`, coverage,
  `*.tsbuildinfo` or framework-generated `next-env.d.ts` by hand.
- Root/docs/lab/roll/go have app rules. Dump's framework-generated `AGENTS.md` and
  `CLAUDE.md` remain intentionally gitignored.
