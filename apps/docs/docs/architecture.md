# Architecture

## The RaioViajante ecosystem

RaioViajante's internet presence is split across separate subdomains, each with a distinct role:

- **`raioviajante.com`** — root / personal internet home
- **`dump.raioviajante.com`** — writing
- **`docs.raioviajante.com`** — public technical documentation (this app)
- **`lab.raioviajante.com`** — experiments
- **`roll.raioviajante.com`** — photos

Each subdomain is its own app in the `RaioViajante/web` monorepo and its own deployment. This app, `apps/docs`, covers only `docs.raioviajante.com`.

## Role of this site

`docs.raioviajante.com` is the public technical documentation layer of the RaioViajante identity. It exists to make genuinely useful technical documentation about RaioViajante projects and systems navigable and searchable for the public. It is not a portfolio, blog, marketing site, or a wholesale mirror of internal project documentation.

## Repository documentation vs. public documentation

This app maintains a strict separation between two kinds of documentation:

- **Repository documentation** — lives in `docs/` (this directory, `apps/docs/docs/`). It documents how to develop, maintain, and reason about this app itself: architecture, content philosophy, design system, development workflow, deployment. It is read by contributors and agents, not published to the site. Monorepo-wide documentation lives in the repository root's `docs/`.
- **Public documentation** — lives in `src/content/docs/`, rendered by Astro, on the shared shell, as the actual pages of docs.raioviajante.com.

Do not place public-facing content in `docs/`, and do not place repository-maintenance notes in `src/content/docs/`.

## Status

The Astro application is initialized. The content collection is rendered from `src/content/docs/`, with the current public routes grouped under `projects/` and `raioviajante/`. The approved visual system, article navigation, table of contents, and heading permalinks are implemented in the application.
