# listen web

The public sign-in screen and the owner's home. This static Astro app shares the design system.
A bundled React entry on the home page checks the session against the same-origin API. The privacy,
access denied and 404 pages render at build time and make no API calls. The pages carry
`noindex, nofollow`; listen is outside the shared search, site navigation and sitemap.

## run locally

Start the API in its [local profile](../api/README.md#signing-in-locally), then run
`pnpm --filter @raioviajante/listen dev` from the workspace root. Use `http://localhost:4321` for the
local OAuth callback. The dev server proxies `/api/` to `127.0.0.1:8080`. Preview uses port 4324
for the built pages and browser tests.

The committed API types come from [OpenAPI](../api/openapi.json). Run
`pnpm --filter @raioviajante/listen api:generate` when the contract changes. The test checks for drift.

## deploy

Follow the [listen deployment checklist](../../../docs/deployment.md#listen-web). The web app takes
no credentials or environment variables. Vercel rewrites `/api/` to Cloud Run without rewrite
caching. Preview hosts offer the sign-in link to the production origin, where the OAuth callback can
complete.
