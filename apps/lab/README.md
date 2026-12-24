# lab

experiments and technical curiosities. things may break.<br>
live at [lab.raioviajante.com](https://lab.raioviajante.com). the shell is consistent, the experiments are allowed to misbehave.

## what's inside

```text
src/data/ ·········· the experiments: ids, provenance, words, source excerpts
src/lib/ ··········· pure logic, typed copy, routes, search
src/components/ ···· frame, index, page parts, benches
src/pages/ ········· routes, search index, sitemap, social cards
src/styles/ ········ lab-specific layout
tests/ ············· Node tests
```

Astro, TypeScript and static output. Shared React renders at build time without
hydration; small plain TypeScript scripts run the benches.

## run it

From the repository root:

```sh
pnpm install
pnpm --filter @raioviajante/lab dev
```

The other commands and the manual checks are in [development.md](docs/development.md).

## design reference

The approved Claude Design export was kept locally in `reference/claude-export/`.
It is gitignored and not part of the checkout. Where it exists it is read-only: do
not modify, move, format or commit it.

## read next

<pre>
<a href="docs/architecture.md">architecture.md</a> ···· how pages and benches fit
<a href="docs/content.md">content.md</a> ········· provenance, numbering, content model
<a href="docs/design.md">design.md</a> ·········· page structure and interaction
<a href="docs/development.md">development.md</a> ····· commands and manual checks
<a href="docs/i18n.md">i18n.md</a> ············ english and portuguese
<a href="docs/deployment.md">deployment.md</a> ······ how it ships
<a href="AGENTS.md">AGENTS.md</a> ·········· rules for whoever touches the code
</pre>

Experiments with a page of their own:

<pre>
<a href="docs/scheduler-simulator.md">scheduler-simulator.md</a> ········· 004
<a href="docs/pathfinding-playground.md">pathfinding-playground.md</a> ······ 005
<a href="docs/tiny-language-playground.md">tiny-language-playground.md</a> ···· 006
<a href="docs/image-compression-lab.md">image-compression-lab.md</a> ······· 007
</pre>
