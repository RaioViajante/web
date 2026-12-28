# 0002: listen's API runs on Cloud Run, behind a Vercel rewrite

accepted, 2026-12-28

## context

The API is Java and Spring Boot, used by one person, a few times a day. It should cost almost nothing
when idle and sit near its database in São Paulo. The web app is on Vercel, like the other sites.

## decision

- `apps/listen/api` is a container on **Google Cloud Run**, region `southamerica-east1`, with zero
  minimum instances and a small maximum.
- `listen.raioviajante.com/api/*` is a **Vercel rewrite** to Cloud Run. The browser sees one origin,
  so the session cookie is first-party, and calls to the API need no CORS and only `'self'` in the CSP.
- **Large files do not pass through the API.** The browser uploads PDFs and voice notes straight to R2,
  with presigned URLs that the API issues.
- The Cloud Run address is public: the rewrite that names it will be in this repository. A rewrite
  cannot prove where a request came from, so **the API trusts nothing because it came through
  Vercel**: authentication, CSRF, limits and headers are its own.
- The API does not trust `X-Forwarded-Host`, which a direct caller can set. Its public origin is
  configuration.
- Rate limits are per session once someone is signed in. Requests through Vercel share a few
  addresses, so an address is the key only on endpoints that are open to everyone.

## alternatives

- **Vercel's container runtime.** One platform instead of two, and it also scales to zero. It is still
  [in beta](https://vercel.com/docs/functions/runtimes/container) (checked in December 2026). Cloud
  Run was chosen because it:
  - is a mature, standard container platform, so the image stays portable;
  - runs in São Paulo, next to the Neon database ([0003](0003-neon-and-r2.md));
  - comes with mature IAM, Secret Manager and Workload Identity Federation;
  - has jobs, which run the migrations from the same image
    ([0006](0006-public-repository-deploys.md)).
- **An API subdomain, called by the browser:** needs CORS and a cookie shared between hosts.
- **A small server that is always on:** no cold start, but it is paid for while idle and has to be
  patched.

## consequences

- After a quiet period the first request waits for the JVM. An ahead-of-time cache and Cloud Run's
  startup CPU boost come first; a GraalVM native image stays an option.
- Every API request makes one more hop, through Vercel.
- Direct uploads need the R2 origin in listen's CSP and a CORS rule on the bucket. Both come with the
  first upload feature; until then the page connects only to itself.
- There are two platforms to configure, and Google Cloud is described in Terraform.
