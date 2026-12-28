# 0001: listen has one user, who signs in with GitHub

accepted, 2026-12-28

## context

listen reads texts aloud: articles, books and notes that its owner chose. It keeps a library, spends
a monthly quota of paid services, and stores texts that may be under copyright. None of that is meant
for other people. The code is public, so anyone can read how access works.

## decision

- Everything needs a session, except what cannot have one: the sign-in and privacy pages, static
  files, the health endpoints, the OAuth endpoints and the private podcast feed. A podcast app cannot
  sign in, so the feed's address holds a long random token that the owner can replace.
- Sign-in is GitHub OAuth with no scopes. One account is accepted, compared by its **numeric GitHub
  user id**. A username can be renamed and then taken by someone else; the number cannot.
- The number is configuration, read from an environment variable. It is not secret, but it is not a
  constant in the source either. If it is missing, nobody gets in.
- Anyone else who signs in is turned away, and nothing about them is stored.
- Sessions live in Postgres (Spring Session JDBC). The cookie is `HttpOnly`, `Secure`,
  `SameSite=Lax`, path `/`, on listen's own host. Requests that change something need a CSRF token.
- The API denies by default: an endpoint is closed until it is listed as open.

## alternatives

- **A password of our own:** one more secret to store, reset and protect from guessing.
- **Vercel's deployment protection:** it guards the web project, not the API, which has its own
  public address ([0002](0002-api-on-cloud-run.md)).
- **Signed tokens without a session table:** nothing to look up, but signing out everywhere would
  need a list of revoked tokens, which is a session table again.

## consequences

- No sign-up, roles or account pages to build.
- Access is as strong as the owner's GitHub account, which must have two-factor sign-in on.
- If GitHub is down, a new sign-in fails; an open session keeps working.
- Each authenticated request reads the session from the database.
- **To do with the sign-in (phase 2): sign the session cookie.** Spring Session looks up whatever id
  the cookie holds, so a request with a random one would reach Postgres and wake Neon, which is billed
  while awake. The cookie will carry an HMAC of the id, and one with a bad signature will be refused
  before any database lookup. The key will be a secret in Secret Manager.
