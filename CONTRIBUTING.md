# contributing

thanks for taking a look. this is a personal project: small, focused changes and clear
issues are the easiest to act on. for anything large, open an issue first.

Security vulnerabilities do not belong in issues: see [SECURITY.md](SECURITY.md).

## setup

```sh
pnpm install --frozen-lockfile           # from the repository root
pnpm --filter @raioviajante/<site> dev   # root, dump, docs, lab or roll
```

Node.js comes from [`.nvmrc`](.nvmrc) and pnpm from `packageManager` in
[`package.json`](package.json). Change the lockfile only through pnpm.

## checking your change

Run what is relevant, and say in the pull request what you ran.

| Change                                                                              | Run                                                                                              |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Documentation or content                                                            | `pnpm format:check` and `pnpm links:test`; for site links, `pnpm links:check` after `pnpm build` |
| Code in one app                                                                     | that app's own scripts, for example `pnpm --filter @raioviajante/dump test`                      |
| `packages/design`, `site/`, `seo/`, `security/`, or workspace or dependency changes | `NEXT_PUBLIC_SITE_URL=https://dump.raioviajante.com pnpm validate`                               |
| Anything visual                                                                     | also desktop and mobile widths, keyboard focus and `pnpm browser:check`                          |

Which packages have which scripts is in [AGENTS.md](AGENTS.md#validation-and-git). CI runs
the full blocking set on every pull request. Lighthouse runs there as a non-blocking signal,
so you do not need to run it locally.

## commits and pull requests

- Use [Conventional Commits](https://www.conventionalcommits.org/) in English, for example
  `fix(dump): keep the archive sorted`. Allowed types are the standard ones plus `content`
  for posts. CI checks the commits of each pull request.
- Keep a pull request to one purpose, without unrelated generated files. The template lists
  what reviewers look for.

```sh
pnpm commits:check     # check your commits
pnpm hooks:install     # optional: check each message as you commit
pnpm hooks:uninstall   # undo it
```

The hook sets only this repository's `core.hooksPath`.

## licenses

The repository is not under a single license. Code is MIT ([LICENSE](LICENSE)); the
documentation content is CC BY 4.0; posts, roll's photos and their texts, the client demos,
and the artwork and character assets are all rights reserved; the fonts keep their own open
licenses. Each of those folders has its own license file, and the [README](README.md) lists
them.

## read next

<pre>
<a href="docs/architecture.md">docs/architecture.md</a> ···· what belongs where
<a href="docs/development.md">docs/development.md</a> ····· day-to-day commands
<a href="docs/ci.md">docs/ci.md</a> ·············· what CI runs
<a href="AGENTS.md">AGENTS.md</a> ··············· the rules for working in the code
</pre>
