# go

go.raioviajante.com, personal short links: `go.raioviajante.com/<shortcut>`
answers with a temporary redirect (307).

## Add or change a shortcut

1. Edit `links.json`: lowercase letters, digits and hyphens; an https destination.
2. Run `pnpm --filter @raioviajante/go sync` to update `vercel.json`.
3. Add it to `labels` in `links/go-links.test.mjs` if Root links the same
   profile, or to `unsourced` if nothing else in the repository names it.
   Shortcuts to our own sites need neither.
4. Run `pnpm --filter @raioviajante/go test` and `pnpm links:test`.
