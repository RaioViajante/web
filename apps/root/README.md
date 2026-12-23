# raioviajante.com

The root of the RaioViajante internet identity: a personal home directory on the
internet. It is not intended to be a portfolio, résumé, or sales landing page.

## Scope

Internal routes:

- `/` — home
- `/about` — personal introduction
- `/cv` — the owner's CV, which prints as one A4 sheet; `/resume` redirects here
- `/projects` — projects
- `/projects/all` — every project, by kind
- `/projects/stucco` — a written-up client case
- `/contact` — contact email and message guidance
- `/gallery` — animated collection of original character art
- `/this-site` — notes on the four sites that share a design, and their source code
- `/setup` — personal gear, with affiliate links where supplied
- `/search` — search across this site and the other RaioViajante sites
- `/privacy` — privacy information for the root site
- `/terms` — terms of use for the root site

Each route above also ships in Brazilian Portuguese under `/pt` (`/pt`,
`/pt/about`, `/pt/projects` and so on), declared in `lib/routes.ts`. The client
case's static demo is served from `public/` at `/work/stucco/`, outside the
sitemap and search.

Related independent websites:

- [dump.raioviajante.com](https://dump.raioviajante.com)
- [lab.raioviajante.com](https://lab.raioviajante.com)
- [docs.raioviajante.com](https://docs.raioviajante.com)
- [roll.raioviajante.com](https://roll.raioviajante.com)

These external websites must not become local routes.

## Status and stack

The shared design system is implemented across all root routes,
sharing a common layout, navigation, and footer. The stack is Next.js (App
Router), React, TypeScript, pnpm, ESLint, and Prettier, ready to deploy to
Vercel at https://raioviajante.com. See [deployment](docs/deployment.md) for
details.

## Local development

Use Node.js 24 or newer and pnpm 12.30.1.

```sh
pnpm install
pnpm dev
```

Open http://localhost:3000. See [development](docs/development.md) for validation
and production commands.

## Visual reference

The current editorial design is inspired by [bero.land](https://bero.land).
The original character, site content, and responsive implementation belong to
RaioViajante. The older Claude Design reference remains locally in the
untracked `reference/claude-export/` directory as historical material.

## Documentation

- [Agent instructions](AGENTS.md)
- [Architecture](docs/architecture.md)
- [Design](docs/design.md)
- [Development](docs/development.md)
- [Deployment](docs/deployment.md)
