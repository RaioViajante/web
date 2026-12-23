# go

personal short links, nothing to see.<br>
`go.raioviajante.com/<shortcut>` answers with a temporary redirect (307).

## add or change a shortcut

1. Edit `links.json`: lowercase letters, digits and hyphens; an https destination.
2. Run `pnpm --filter @raioviajante/go sync` to update `vercel.json`.
3. Add it to `labels` in `links/go-links.test.mjs` if Root links the same
   profile, or to `unsourced` if nothing else in the repository names it.
   Shortcuts to our own sites need neither.
4. Run the checks:

```sh
pnpm --filter @raioviajante/go test
pnpm links:test
```

## read next

<pre>
<a href="AGENTS.md">AGENTS.md</a> ········ rules for redirects, headers and the 404 page
<a href="../../docs/deployment.md">deployment.md</a> ···· how Vercel serves it
</pre>
