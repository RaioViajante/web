# root development

commands and conventions for apps/root.

Node.js 24 and pnpm 12.30.1 (recorded in `package.json`). Run these from `apps/root`, or from the
monorepo root as `pnpm --filter @raioviajante/root <script>`.

```
pnpm install ·········· install from the manifests and lockfile
pnpm dev ·············· development server at http://localhost:3000
pnpm lint ············· ESLint
pnpm typecheck ········ generate Next.js route types, check TypeScript
pnpm test ············· Node's built-in test runner over tests/
pnpm format:check ····· check formatting with Prettier
pnpm format ··········· apply Prettier formatting
pnpm build ············ production build
pnpm start ············ serve the production build, after pnpm build
```

## structure and conventions

- `app/layout.tsx` defines the root document and metadata and starts the shared behavior.
  `components/RootShell.tsx` is the shell every page uses; `app/page.tsx` renders the index.
- Next.js App Router, React, TypeScript and pnpm. Keep the architecture simple and dependencies
  minimal; add tools only when needed.
- Write repository content in English.
- ESLint 9 is kept for compatibility with Next.js's bundled plugins; pnpm reports its upstream
  deprecation notice. Upgrade when those plugins support ESLint 10.
- Inspect existing work before editing. Keep `reference/` read-only and excluded from Git, ESLint,
  Prettier and TypeScript.
- `next.config.ts` disables generated agent rules to preserve `AGENTS.md`.
- The monorepo's `pnpm-workspace.yaml` allows the native resolver build script ESLint uses.
- Commit the root `pnpm-lock.yaml` with dependency changes. Generated Next.js files, dependencies
  and local environment files are ignored.
- Make meaningful, coherent commits using the Git rules in the
  [repository AGENTS.md](../../../AGENTS.md#validation-and-git).

## before committing

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm format:check
pnpm build
```

- Review the diff and stage only the intended work.
- When documentation changes, check its accuracy, local links and consistency.
- For UI changes, compare desktop and mobile with the editorial reference and check navigation,
  focus states and horizontal overflow.

## read next

<pre>
<a href="../../../docs/development.md">development.md</a> ····· the whole workspace
<a href="design.md">design.md</a> ·········· what root adds to the shared design
</pre>
