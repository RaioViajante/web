# security.txt

the contact file every host serves at `/.well-known/security.txt`.<br>
format: [RFC 9116](https://www.rfc-editor.org/rfc/rfc9116).

## hosts

```
https://raioviajante.com/.well-known/security.txt
https://dump.raioviajante.com/.well-known/security.txt
https://docs.raioviajante.com/.well-known/security.txt
https://lab.raioviajante.com/.well-known/security.txt
https://roll.raioviajante.com/.well-known/security.txt
https://go.raioviajante.com/.well-known/security.txt
```

## fields

```
Contact ················ mailto:mail@raioviajante.com
Expires ················ 2027-10-01T00:00:00Z
Preferred-Languages ···· en, pt
Canonical ·············· the host's own URL
```

`Expires` is a fixed timestamp, never generated per request. There is no `Encryption`,
`Acknowledgments`, `Policy` or `Hiring` field because no such destination exists. The file
is a contact channel only; it states no policy, response time or guarantee.

## source

```
security/security-txt.ts ·········· the only source: values, renderer, validator
security/sync-vercel.mjs ·········· writes the six files
security/security-txt.test.mjs ···· tests
apps/<app>/public/.well-known/ ···· generated and committed; do not edit by hand
```

The files are static in every app: no route, rendering change or runtime code.

## rules

`pnpm security:check` (part of `pnpm validate`) enforces the field, format and expiry
rules. Serving over HTTPS with the right type is a live check.

| Rule                  | RFC 9116                                                  | This repository, stricter                              |
| --------------------- | --------------------------------------------------------- | ------------------------------------------------------ |
| `Contact`             | required, may repeat                                      | the same single one on every host                      |
| `Expires`             | required, exactly one, should be under a year ahead       | UTC `Z` form, at least 30 days left, at most 366 ahead |
| `Preferred-Languages` | at most one                                               | required, the same on every host                       |
| `Canonical`           | optional, may repeat                                      | required, the host's own URL                           |
| Line endings          | LF or CRLF                                                | LF only                                                |
| Location and type     | under `/.well-known/`, HTTPS, `text/plain; charset=utf-8` | committed files equal the generated output             |

366 days approximates the RFC's "less than a year". A second `Contact` is valid in the
RFC but needs a source and validator change here.

## renewal

1. Move `expires` in `security/security-txt.ts` forward, under one year.
2. Run `node security/sync-vercel.mjs`, then `pnpm security:check`.
3. Commit the source and the six generated files, and deploy.

The guard only runs when validation runs, so renew when it first fails (30 days before
`Expires`) rather than waiting for the deadline.

## content type

The RFC requires `Content-Type: text/plain; charset=utf-8`. Locally, Next returns
`text/plain; charset=UTF-8` and Astro preview returns `text/plain` with no charset, so
only the Vercel response counts: check it live. Add header configuration only if a host
ever serves the file without the charset.

## read next

<pre>
<a href="operations.md">operations.md</a> ·············· the live check and the renewal date
<a href="security-maintenance.md">security-maintenance.md</a> ···· the weekly expiry check
<a href="../SECURITY.md">SECURITY.md</a> ················ reporting a vulnerability
</pre>
