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

## how it was built

Added 2026-12-29, with the API's side of the sign-in.

- **The session cookie is signed.** Spring Session looks up whatever id the cookie holds, so a request
  with a random one would reach Postgres and wake Neon, which is billed while awake. The cookie holds
  the id, the last day it can be used and their HMAC-SHA256. One with a bad signature, or late, is
  dropped before any database access. The key is a secret in Secret Manager, and a previous key can stay accepted while it is replaced.
- **Starting a sign-in writes nothing either.** What must be remembered until GitHub answers is in a
  signed cookie of ten minutes, not in a session.
- **A session ends** after 30 days without use, or 90 days after the sign-in.
- **404 and 401.** An address that does not exist answers 404 to everyone, the owner included, except
  that a write without the CSRF token is refused with 403 before anything else is looked at. Only the
  known endpoints of the owner answer 401 when nobody is signed in, so that the page knows to offer the
  sign-in. Their addresses are in the public code anyway.
- **GitHub gives more than is used.** With no scopes, its answer is still the whole public profile. The
  API reads the number, login and name, keeps them for the owner only, and drops the token at once.
- **Being turned away also ends the session** the browser had, if any: whoever is there now is not the
  owner. The page cannot say which account it was, because that would put a login in an address
  ([0005](0005-java-observability.md)).
- **Vercel's previews cannot sign in.** They use the production API, and GitHub sends the browser back
  to the production address only. They show the signed-out page, behind Vercel's own protection.
