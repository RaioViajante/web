# Architecture

## Monorepo model

RaioViajante/web holds independently deployable web applications that share
repository infrastructure: one pnpm workspace, one lockfile, one CI workflow,
and common conventions. It is not a single application split into parts; each
app has its own purpose, framework, and production deployment.

## Applications

- **`apps/root`** — the personal home of the ecosystem at `raioviajante.com`:
  a small index of who, what is being built, and where the other sites are. Its
  client case pages (`/projects/stucco`, `/pt/projects/stucco`) show a static
  demo served from `public/` at `/work/stucco/`. Only those two pages may frame
  it and only `/work/*` may be framed, both same-origin (`security/headers.ts`);
  a link into a case page must be a full navigation, because the CSP belongs to
  the document. `/work/*` answers `noindex` and stays out of the sitemap and
  search.
- **`apps/dump`** — personal technical writing: posts authored as MDX, with an
  archive, tags, RSS feed, and comments.
- **`apps/docs`** — curated public technical documentation for projects and
  systems, with search.
- **`apps/lab`** — interactive experiments and prototypes inside a consistent
  site shell.
- **`apps/roll`** — a photo hobby at `roll.raioviajante.com`: 22 photos on a
  table, one page each, and notes. It has its own design, is English only and
  has no search, so it is not in `SITES`; `site/sites.ts` describes it as `ROLL`
  and the shared footer of the four sites lists it last.
- **`apps/go`** — personal short links at `go.raioviajante.com`: temporary
  redirects in `vercel.json`, generated from `apps/go/links.json`, and one static
  404 page. It is `GO` in `site/sites.ts`, not in `SITES`, and no site lists it.

The sites link to one another by their full URLs. None of them implements
another site as a local route.

## Isolation

- Apps do not import from one another.
- Each app owns its framework configuration, linting, formatting, TypeScript
  settings, and build output.
- Each app is built and deployed on its own; a change to one app does not
  require changes to another.
- Code moves out of an app only when there is a real shared responsibility
  with more than one consumer.

## Frameworks

| App  | Framework                        |
| ---- | -------------------------------- |
| root | Next.js (App Router)             |
| dump | Next.js (App Router) with MDX    |
| docs | Astro (plain content collection) |
| lab  | Astro                            |
| roll | Astro, no UI framework           |
| go   | None: Vercel redirects           |

The split follows what each site needs. There is no goal of converging on one
framework.

## Where code belongs

Four shared locations sit beside the apps. Each answers one question.

| Location          | Holds                                                                                                                                                         |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `site/`           | Neutral site identity: the production origins, contact/company constants, and the locale registry with per-app locale participation ([i18n.md](i18n.md)) |
| `packages/design` | Visual language and shared user-facing behavior: tokens, styles, artwork, components, sound, search UI, the social-image renderer, theme color                |
| `seo/`            | Metadata, sitemap, robots and manifest helpers, `SeoHead.astro`, JSON-LD, SEO checks                                                                          |
| `security/`       | HTTP security policy (CSP, headers), network-origin and `security.txt` tooling                                                                                |

Dependency direction (enforced by `security/boundaries.test.mjs`):

```text
site/ ◀── packages/design, seo/, security/, links/, apps/*
seo/, security/ ──▶ site/ (seo/ may also read design's theme color)
packages/design ──▶ site/
apps/* ──▶ packages/design, seo/, security/, site/
site/ imports nothing; nothing shared imports an app; apps never import one another
```

Rules of thumb: a fact about a site (its origin, an email, a company number)
is written once in `site/`. Anything that describes how a page looks or behaves
for a visitor belongs in `packages/design`. Anything that only crawlers,
browsers' network layer or deployment read belongs in `seo/` or `security/`.
There are no re-export shims: import from the canonical location. The shared
top-level paths are watched by each app's Ignored Build Step (see
[deployment.md](deployment.md)).

## Shared packages

Shared code lives in `packages/`, with one allowed direction:

```text
apps/* ──depends on──▶ packages/*
packages/* never depend on apps/*
```

```text
packages/
└── design/    @raioviajante/design — design system: tokens, styles, artwork, sound, blocks, components
```

An app depends on a package through `workspace:*` and imports it through the
package's `exports`, not by a relative path into `packages/`. Two exceptions
read a file rather than import a module, because the tool needs a path: Root and
Dump pass the shared font file to `next/font/local`
(`../../../packages/design/fonts/…`), and Dump's `/giscus.css` route reads
`packages/design/styles/tokens.css` at build time to theme the comments frame.

## Shared design policy

Root, dump, docs and lab consume the shared design system in `@raioviajante/design`.
The package contains tokens and styles, artwork, Web Audio sound, static React
components, soft-block highlighting and markup, and browser behavior. Every
shared piece has one implementation. Apps own their font loading, routes,
content and experiment-specific behavior.

Next.js apps render the components on the server; Astro apps render through
`@astrojs/react` at build time with no hydration. Shared `behavior` handles
sound, search, avatar animation and block controls. Lab enhances its benches
with small plain TypeScript Astro scripts and shares pure logic with Node tests.

`styles.css` replaced the legacy color primitives and editorial shell entries;
the old exports have been removed and the cleanup is complete. The migration
history is kept in [design-migration-plan](design-migration-plan.md); rules are
in [design-system](design-system.md) and [blocks](blocks.md).

Each consumer documents its own mapping: see root's
[design notes](../apps/root/docs/design.md) and lab's
[design notes](../apps/lab/docs/design.md).

Roll keeps its own visual identity (see [its rules](../apps/roll/AGENTS.md)). It
imports only the reduced-motion helper from the design package, and
`security/boundaries.test.mjs` holds it to that.

Go has no design to share: its 404 page is plain HTML with a few lines of CSS.

Play is intentionally allowed its own visual identity. When it joins the
repository, it must not automatically inherit the shared RaioViajante design
package.

## Workspace

- One pnpm workspace (`pnpm-workspace.yaml`) covering `apps/*` and
  `packages/*`.
- One root `pnpm-lock.yaml` for every app.
- Each app remains a separate package (`@raioviajante/<app>`) with its own
  dependency declarations. Versions of the same dependency may intentionally
  differ between apps.

## Deployment topology

One Git repository feeds six Vercel projects. Each project builds only its own
app directory:

```text
RaioViajante/web (main)
├── apps/root ──▶ Vercel project raioviajante.com ──▶ raioviajante.com
├── apps/dump ──▶ Vercel project dump             ──▶ dump.raioviajante.com
├── apps/docs ──▶ Vercel project docs             ──▶ docs.raioviajante.com
├── apps/lab  ──▶ Vercel project lab              ──▶ lab.raioviajante.com
├── apps/roll ──▶ Vercel project roll             ──▶ roll.raioviajante.com
└── apps/go   ──▶ Vercel project go               ──▶ go.raioviajante.com
```

See [deployment](deployment.md) for the operational details.
