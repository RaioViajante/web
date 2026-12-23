# development

how to run and check this app. Node 24 and pnpm, like the rest of the repository.

## commands

From `apps/docs`, or from the root with `pnpm --filter @raioviajante/docs <script>`:

```text
pnpm install ······· install the workspace
pnpm dev ··········· local development server
pnpm build ········· production build in dist/
pnpm preview ······· serve the production build locally
pnpm check ········· Astro and TypeScript diagnostics
pnpm typecheck ····· the same, under the monorepo's name
pnpm test ·········· Node tests, including a cold production build
```

There is no lint or format script: match the existing style, tabs included.

## stack

- Astro content collection of Markdown (`src/content/docs/**/*.md`), TypeScript,
  and shared React components rendered statically. Starlight was removed.
- Search is the shared client-side search over `/search-index.json`, generated at
  build time (`/pt/search-index.json` for Portuguese).
- Keep dependencies few. Do not add another framework or documentation system
  without explicit instruction.

## before a commit

- Run `pnpm check`, `pnpm test` and `pnpm build`.
- One coherent change per commit, in Conventional Commits.
