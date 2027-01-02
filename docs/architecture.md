# architecture

how the pieces fit: seven web apps, one shared design package, three neutral folders.

RaioViajante/web is not one application split into parts. Each app has its own purpose,
framework and production deployment. They share one pnpm workspace, one lockfile, one CI
workflow and common conventions.

## apps

<pre>
root ····· <a href="https://raioviajante.com">raioviajante.com</a>, the personal home and index
dump ····· <a href="https://dump.raioviajante.com">dump</a>, personal technical writing in MDX
docs ····· <a href="https://docs.raioviajante.com">docs</a>, curated public technical documentation
lab ······ <a href="https://lab.raioviajante.com">lab</a>, interactive experiments and prototypes
roll ····· <a href="https://roll.raioviajante.com">roll</a>, a photo hobby with its own design
go ······· <a href="https://go.raioviajante.com">go</a>, personal short links: redirects only
</pre>

The sites link to one another by full URL. None implements another site as a local route.

### root's cases

- The case pages `/projects/stucco`, `/projects/quadra` and `/projects/order-up` (and their
  `/pt` counterparts) show static demos served from `public/` at `/work/<case>/`.
- Only those pages may frame a demo, and only `/work/*` may be framed, both same-origin
  (`security/headers.ts`).
- A link into a case page must be a full navigation, because the CSP belongs to the document.
- `/work/*` answers `noindex` and stays out of the sitemap and search.

### listen

listen is a personal read-aloud tool with one user, its owner. It has two parts: `apps/listen/api`
(Java), live on Google Cloud Run, and [`apps/listen/web`](../apps/listen/web/README.md)
(static Astro), which is ready to configure on Vercel after its first merge:

- The [API](../apps/listen/api/README.md) signs its owner in, reports its health and refuses everything else. Its
  modules are Java packages, and a test keeps them apart. [infra/listen](../infra/listen/README.md)
  describes its cloud, which the owner applies by hand.
- `LISTEN` in `site/sites.ts`, outside `SITES`: no search, locales, footer or sitemap lists it.
- The home page checks the session with the API and displays the owner's menu. The public pages
  use the shared legal and 404 templates. The production check includes the web host and its
  same-origin health and anonymous session endpoints.

The choices behind it are in [decisions/](decisions/README.md).

### roll and go

- **roll** has 22 photos on a table, one page each, and notes. It is English only and has no
  search, so it is not in `SITES`: `site/sites.ts` describes it as `ROLL`, and the shared footer
  of the four sites lists it last.
- **go** is temporary redirects in `vercel.json`, generated from `apps/go/links.json`, and one
  static 404 page. It is `GO` in `site/sites.ts`, not in `SITES`, and no site lists it.

## isolation

- Apps never import one another.
- Each app owns its framework configuration, linting, formatting, TypeScript settings and
  build output.
- Each app builds and deploys on its own; changing one does not require changing another.
- Code moves out of an app only when there is a real shared responsibility with more than one
  consumer.

## frameworks

```
root ····· Next.js (App Router)
dump ····· Next.js (App Router) with MDX
docs ····· Astro (plain content collection)
lab ······ Astro
roll ····· Astro, no UI framework
go ······· none: Vercel redirects
```

The split follows what each site needs. There is no goal of converging on one framework.

## where code belongs

Five shared locations sit beside the apps. Each answers one question.

| location                 | holds                                                                                                                                                |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `site/`                  | Neutral site identity: production origins, contact and company constants, owner location, the locale registry and participation ([i18n.md](i18n.md)) |
| `packages/design`        | Visual language and shared visitor-facing behavior: tokens, styles, artwork, components, sound, search UI, social-image renderer, theme color        |
| `packages/observability` | The server logger of root and dump ([observability.md](observability.md))                                                                            |
| `seo/`                   | Metadata, sitemap, robots and manifest helpers, `SeoHead.astro`, JSON-LD, SEO checks                                                                 |
| `security/`              | HTTP security policy (CSP, headers), network-origin and `security.txt` tooling, the Ignored Build Step                                               |

Rules of thumb:

- A fact about a site (its origin, an email, a company number) is written once in `site/`.
- How a page looks or behaves for a visitor belongs in `packages/design`.
- What only crawlers, the browser's network layer or deployment read belongs in `seo/` or
  `security/`.
- No re-export shims: import from the canonical location.
- Each app's Ignored Build Step watches the shared paths ([deployment.md](deployment.md)).

### dependency direction

Enforced by `security/boundaries.test.mjs`:

```text
site/ ◀── packages/design, seo/, security/, links/, apps/*
seo/, security/ ──▶ site/ (and design's theme color, nothing else from it)
packages/design ──▶ site/
packages/observability imports nothing; only root and dump import it
apps/* ──▶ packages/design, seo/, security/, site/
site/ imports nothing; security/ never imports seo/
nothing shared imports an app; apps never import one another
```

## shared packages

The packages are `packages/design` (`@raioviajante/design`) and `packages/observability`
(`@raioviajante/observability`). Apps depend on packages; packages never depend on apps.

An app declares a package with `workspace:*` and imports it through the package's `exports`, not
by a relative path into `packages/`. Two exceptions read a file, because the tool needs a path:

- Root and Dump pass the shared font file to `next/font/local`
  (`../../../packages/design/fonts/…`).
- Dump's `/giscus.css` route reads `packages/design/styles/tokens.css` at build time to theme the
  comments frame.

## shared design policy

- Root, Dump, Docs and Lab consume the shared system. Every shared piece has one implementation.
- Apps own their font loading, routes, content and experiment-specific behavior.
- Next.js apps render the components on the server. Astro apps render them through
  `@astrojs/react` at build time, with no hydration.
- Shared `behavior` handles sound, search, avatar animation, block controls and page motion. Lab
  enhances its benches with small plain TypeScript Astro scripts and shares pure logic with Node
  tests.
- **roll** keeps its own identity ([its rules](../apps/roll/AGENTS.md)). It imports only the
  reduced-motion helper, and `security/boundaries.test.mjs` holds it to that.
- **go** has no design to share: its 404 page is plain HTML with a few lines of CSS.
- **Play** may have its own visual identity. When it joins the repository, it must not
  automatically inherit the shared design package.

## workspace

- One pnpm workspace (`pnpm-workspace.yaml`) covers `apps/*`, `packages/*` and `apps/listen/web`.
  listen's API is a Maven project beside it, outside the workspace.
- One root `pnpm-lock.yaml` serves every app.
- Each app is its own package (`@raioviajante/<app>`) with its own dependency declarations.
  Versions of the same dependency may intentionally differ between apps.

## deployment topology

One Git repository feeds seven Vercel projects. Each builds only its own app directory:

```text
RaioViajante/web (main)
├── apps/root ──▶ Vercel project raioviajante.com ──▶ raioviajante.com
├── apps/dump ──▶ Vercel project dump             ──▶ dump.raioviajante.com
├── apps/docs ──▶ Vercel project docs             ──▶ docs.raioviajante.com
├── apps/lab  ──▶ Vercel project lab              ──▶ lab.raioviajante.com
├── apps/roll ──▶ Vercel project roll             ──▶ roll.raioviajante.com
└── apps/go   ──▶ Vercel project go               ──▶ go.raioviajante.com
```

## read next

<pre>
<a href="deployment.md">deployment.md</a> ················ how it ships
<a href="decisions/README.md">decisions/</a> ··················· why it is this way
<a href="design-system.md">design-system.md</a> ············· how it looks and sounds
<a href="blocks.md">blocks.md</a> ···················· code and content blocks
<a href="../apps/root/docs/design.md">root design</a> ·················· how root uses the system
<a href="../apps/lab/docs/design.md">lab design</a> ··················· how lab uses the system
<a href="design-migration-plan.md">design-migration-plan.md</a> ····· the finished migration, history only
</pre>
