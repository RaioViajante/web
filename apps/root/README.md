# raioviajante.com

a personal home directory on the internet: who, what, where.<br>
not a portfolio, résumé or sales landing page.

## routes

```
/ ······················ home
/about ················· personal introduction
/projects ·············· projects and cases
/projects/all ·········· every project, by kind
/projects/stucco ······· case: client work
/projects/quadra ······· case: academic project
/projects/order-up ····· case: own product
/contact ··············· contact email and message guidance
/gallery ··············· animated collection of original character art
/this-site ············· the four sites that share a design, and their source code
/setup ················· personal gear, with affiliate links where supplied
/search ················ this site and the other RaioViajante sites
/privacy ··············· privacy information for this site
/terms ················· terms of use for this site
```

Each route also ships in Brazilian Portuguese under `/pt`. All are declared in `lib/routes.ts`. The
cases' static demos are served from `public/` at `/work/stucco/`, `/work/quadra/` and
`/work/order-up/`, outside the sitemap and search.

[dump](https://dump.raioviajante.com), [docs](https://docs.raioviajante.com),
[lab](https://lab.raioviajante.com) and [roll](https://roll.raioviajante.com) are independent
websites and must not become local routes.

## run it

Node.js 24 and pnpm 12.30.1.

```sh
pnpm install
pnpm dev # http://localhost:3000
```

Next.js (App Router), React and TypeScript, checked with ESLint and Prettier, deployed on Vercel.

## visual reference

The editorial design is inspired by [bero.land](https://bero.land). The original character, site
content and responsive implementation belong to RaioViajante. An older Claude Design export,
`reference/claude-export/`, is untracked historical material kept locally.

## read next

<pre>
<a href="docs/architecture.md">architecture.md</a> ····· routes, rendering, Portuguese
<a href="docs/design.md">design.md</a> ··········· what root adds to the shared design
<a href="docs/development.md">development.md</a> ······ commands and conventions
<a href="docs/deployment.md">deployment.md</a> ······· how it ships
<a href="AGENTS.md">AGENTS.md</a> ··········· rules for whoever touches the code
</pre>
