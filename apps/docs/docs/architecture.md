# architecture

what this app is, and where each kind of documentation goes.

`apps/docs` serves only `docs.raioviajante.com`: public technical documentation
about RaioViajante projects and systems, easy to navigate and search. It is its own
app and its own deployment in the monorepo. The other sites are described in the
[repository architecture](../../../docs/architecture.md).

## three kinds of documentation

```text
docs/ (repository root) ········ the whole monorepo; not published
apps/docs/docs/ ················ this app; not published
apps/docs/src/content/docs/ ···· the pages of docs.raioviajante.com
```

Never put public content in either `docs/` folder, and never put maintenance notes
in `src/content/docs/`.

## how a page is built

- Pages are a plain Astro content collection, grouped under `projects/` and
  `raioviajante/`, with Portuguese versions under `pt/`.
- `src/lib/identity.ts` validates every route and identity at build time.
- Shared React components render statically. There is no hydration.
- The output is static files in `dist/`.

## read next

<pre>
<a href="content.md">content.md</a> ···· what gets published, and its evidence
<a href="design.md">design.md</a> ····· layout, headings, search, dates
</pre>
