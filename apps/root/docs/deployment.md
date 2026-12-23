# root deployment

how raioviajante.com ships.

```
domain ············· raioviajante.com (www.raioviajante.com redirects to it)
host ··············· Vercel, from the RaioViajante/web monorepo
root directory ····· apps/root
```

- Vercel detects the Next.js App Router project automatically. `vercel.json` only pins the framework
  and the Ignored Build Step; keep it that small unless a real need appears.
- dump, docs, lab, roll and go are separate apps in the same monorepo, each deployed by its own
  Vercel project. Never implement them as local routes here.

## future redirect

bryanalvarenga.com.br is intended to redirect permanently to raioviajante.com once its DNS is
configured. That DNS and redirect have not been set up yet; do not configure them until explicitly
requested.

## read next

<pre>
<a href="../../../docs/deployment.md">deployment.md</a> ······· topology, build settings, Ignored Build Step
<a href="architecture.md">architecture.md</a> ····· how root is built
</pre>
