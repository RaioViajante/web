# development

how to run lab and what to check by hand. Node 24 and pnpm.

## commands

From `apps/lab`, or from the root with `pnpm --filter @raioviajante/lab <script>`:

```text
pnpm install ············ install the workspace
pnpm dev ················ local development server
pnpm build ·············· astro check, then the production build in dist/
pnpm preview ············ serve the production build locally
pnpm check ·············· Astro and TypeScript diagnostics
pnpm typecheck ·········· the same, under the monorepo's name
pnpm test ··············· Node tests
pnpm lint ··············· ESLint
pnpm format ············· apply Prettier
pnpm format:check ······· check formatting without writing
```

## before a commit

- Run `format:check`, `lint`, `typecheck`, `test` and `build`.
- One coherent change per commit, in Conventional Commits.
- Leave local design references untouched and uncommitted.

## check the pages

For UI changes, run `pnpm build && pnpm preview` and check in a browser:

- `/`, `/search/`, `/terms/`, `/privacy/`, every experiment, and their `/pt/` versions
  return 200. The slugs are in [content.md](content.md).
- Search, Terms, Privacy and unknown routes use the shared shell.
- Retired routes are a 404 without redirects: `/experiments/parser-playground/`,
  `/experiments/cron-visualizer/`, `/experiments/filesystem-classifier/`.
- The dark palette is there on the home page and when opening an experiment directly.
- Widths 320, 375, 768, 1024, 1152 and 1440: no horizontal page overflow.
- No console errors, broken links or missing assets.
- Document titles, favicon and internal links are right. Every source link opens without
  signing in; publish one only while its repository is public.

## check the experiments

- **Every bench, in both languages:** the same inputs give the same state, counts and
  outcomes, and the live text is in the page's language. Check Portuguese counts for 0, 1
  and several.
- **Every bench:** labeled controls, table headers, live feedback and visible keyboard
  focus. Try long input and expanded code at every width.
- **Classifier:** compare the initial examples and `PHOTO.PNG`, `README`,
  `archive.tar.gz`, `.hidden` and `notes.final.txt` with Sweep's pinned classifier and
  Python 3.14 `Path.suffix`. Long filenames wrap, and input is treated as text.
- **Execution states:** try all five states against all four operations. Rejections keep
  every field. Check nonzero success, zero-code failure, blank failure messages, queued
  cancellation without a start time, and a fresh example after completion. The exit code
  is Java's signed `int` and has no success convention.
- **Boot sector:** compare the instructions with the pinned assembly. Check the
  documented-result wording, the `dw 0xAA55` explanation, keyboard selection,
  previous/next and copy. Do not generate bytes or claim a fresh QEMU verification.
- **Other repositories are read-only evidence:** do not build, install or generate
  anything there.
