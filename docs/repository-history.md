# repository history

this repository joins four older ones, with their Git histories preserved.

| Original repository             | Path in this repository | Import tag    |
| ------------------------------- | ----------------------- | ------------- |
| `RaioViajante/raioviajante.com` | `apps/root`             | `import/root` |
| `RaioViajante/dump`             | `apps/dump`             | `import/dump` |
| `RaioViajante/docs`             | `apps/docs`             | `import/docs` |
| `RaioViajante/lab`              | `apps/lab`              | `import/lab`  |

Each tag points at the last imported commit of that history. One initial commit and one
merge commit per import join the four. Never rewrite the imported history or its tags.

## what was preserved

Commits were rewritten only to move their files under `apps/<app>/`. For each one:

- author and committer names, emails and dates are unchanged;
- the commit message is unchanged;
- ancestry within each app's history is unchanged;
- the file tree is unchanged, apart from its new subdirectory.

Commit SHAs differ from the originals, because the tree paths changed.

## package managers

```
dump ················ npm
root ················ pnpm 12.4.1
docs, lab ··········· pnpm 10 on Vercel
after the import ···· one workspace and one lockfile, pnpm 12.4.1
now ················· pnpm 12.30.1, pinned in the root package.json
```

Merging the lockfiles reconciled a few transitive versions, recorded in the
`chore: establish pnpm workspace` commit.

## old references

- Issue references such as `#20` in imported dump commits mean the original
  `RaioViajante/dump` issue tracker, not this one.
- The original repositories remain available and are all archived.
- Dump's comments use GitHub Discussions on `RaioViajante/web`.
