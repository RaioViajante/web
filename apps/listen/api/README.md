# listen API

the Java side of listen.raioviajante.com: Spring Boot on Cloud Run, for one person.<br>
the base and the owner's sign-in exist: no reading, library or voice yet. it is live.

```
platform ···· configuration, errors, observability, security and the sign-in
account ····· who is signed in, and signing out
health ······ whether it runs, and whether it reaches the database
```

Each package under `com.raioviajante.listen` is a [Spring Modulith](https://spring.io/projects/spring-modulith)
module. `ModulesTest` fails when one uses another's internals.

## run it

Java 25, and Docker for the database.

```sh
cp .env.example .env
docker compose up -d
set -a && . ./.env && set +a

# apply the migrations as their own role, then end
LISTEN_DB_URL='jdbc:postgresql://localhost:5432/listen?user=listen_migrator&password=listen' \
  ./mvnw spring-boot:run -Dspring-boot.run.profiles=migrate

# http://localhost:8080/api/health
./mvnw spring-boot:run -Dspring-boot.run.profiles=local
```

The `local` profile also serves the OpenAPI document at `/api/openapi.json`. Metrics and the actuator
are on `http://127.0.0.1:9090/actuator`, never on the public port. The variables are described in
[.env.example](.env.example).

### signing in locally

Without the five sign-in variables the API runs and the sign-in is closed; with only some of them it
does not start. Use the OAuth App made for this computer
([infra/listen](../../../infra/listen/README.md#the-sign-in)), whose callback is on
`http://localhost:4321`, where the web app's development server will pass `/api` to this one. Chrome
and Firefox accept the `Secure` cookies on `http://localhost`; Safari does not.

## check it

```sh
./mvnw -B verify                                       # everything; Docker must be running
./mvnw -B test -Dtest='!DatabaseTest,!SignInTest'      # without Docker
./mvnw test -Dtest=OpenApiTest -Dopenapi.write         # after changing an endpoint
docker build -t listen-api . && ./smoke.sh listen-api  # the image starts, with its cache
```

`openapi.json` is committed because the web app's client will be generated from it. A test fails when
it does not match the code.

## endpoints

| Path                            | For                | Answers                                                             |
| ------------------------------- | ------------------ | ------------------------------------------------------------------- |
| `GET /api/health`               | anyone             | the process runs. Never touches the database: Cloud Run probes this |
| `GET /api/health/ready`         | with the probe key | the database answers. The answer is kept for five seconds           |
| `GET /api/auth/github`          | anyone             | a redirect to GitHub. Never touches the database                    |
| `GET /api/auth/callback/github` | anyone             | a redirect to the web app: see [the sign-in](#the-sign-in)          |
| `GET /api/me`                   | the owner          | their GitHub login and name, or 401                                 |
| `POST /api/auth/logout`         | the owner          | 204 and no more session, or 401                                     |
| anything else                   | nobody             | 404, to the owner too                                               |

An endpoint is closed until it is added to `Endpoints`, as open or for the owner. A write without the
CSRF token answers 403, whatever its address.

**The probe key.** Asking the database wakes it, and it is billed while awake, so only the deploy may
ask. The `X-Listen-Probe` header must hold `LISTEN_PROBE_KEY`; without it the answer is the same 404 as
for an address where nothing is, and an empty variable closes the endpoint. Locally:

```sh
curl -H 'X-Listen-Probe: local' http://localhost:8080/api/health/ready
```

Every error is an [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) problem with a `requestId`, also
in the `X-Request-Id` header. Its text depends only on the status. The exception is in the log line
with the same id, never in the answer.

## the sign-in

GitHub OAuth, with no scopes, for one account ([0001](../../../docs/decisions/0001-personal-only-access.md)).
`GitHubSignIn` is where to start reading.

```
/api/auth/github ············ makes a state and a PKCE verifier, puts them in a cookie, goes to GitHub
/api/auth/callback/github ··· checks them, trades the code for a token, asks who it is, drops the token
        the owner ··········· a new session, then /
        anyone else ········· no session and no row, then /not-owner
        it did not finish ··· /#sign-in-failed
```

| Cookie                  | Given to                    | Holds                                 | Lasts      |
| ----------------------- | --------------------------- | ------------------------------------- | ---------- |
| `__Host-listen_signin`  | who starts a sign-in        | the state and the verifier, signed    | 10 minutes |
| `__Host-listen_session` | the owner                   | the session's id and last day, signed | 90 days    |
| `__Host-listen-csrf`    | the owner, by `GET /api/me` | a random value that the page repeats  | the visit  |

- **Whoever does not press the button gets no cookie.**
- **A session ends** after 30 days without use, or 90 days after the sign-in, whichever comes first.
  Both are checked here, not trusted to the cookie. Signing in again replaces it.
- **A made-up session cookie costs no query**: its signature is checked first. Nor does one past its
  last day, or one over the rate limit. One whose session ended costs a single query in each instance, so a
  copy left in a lost computer cannot keep the database awake. `SignInTest` counts the connections.
- **The session holds three strings**: the account's number, login and name. The number is compared
  with `LISTEN_OWNER_ID` on every request.
- **Expired rows are removed at the next sign-in.** Spring Session would do it every minute, and so
  keep the database awake. If the database does not answer then, the sign-in did not finish. If it stops just after,
  or the browser still had a session, the answer is a 503 instead.
- **The sign-in's rate limit is shared.** Whoever comes through the web app has one of Vercel's few
  addresses, so someone who insists can keep the owner from signing in for a while. A session that is
  open does not notice.

## requests and trust

The Cloud Run address is public, and a request through Vercel looks like any other
([0002](../../../docs/decisions/0002-api-on-cloud-run.md)). So:

- **No `X-Forwarded-*` header changes what the API believes**: not the host, the scheme or the
  address.
- **One exception, for rate limits only.** With `LISTEN_TRUST_LAST_HOP=true` the last address of
  `X-Forwarded-For` is used, because Cloud Run writes it. What comes before it is the caller's claim.
  Through Vercel, that last address is one of Vercel's. An IPv6 `/64` counts as one address.
- **No trace context is accepted** from a caller, so none can choose our trace ids.
- **Rate limits** are per address on open endpoints, and per session anywhere else. They
  are set by path in `application.yml`, and counted in each instance's memory.
- **CSRF:** the page reads the `__Host-listen-csrf` cookie and sends it back as `X-CSRF-Token`, on
  every request that changes something.
- **Bodies** over 1 MB are refused before anything reads them, whoever sends them. Forms and uploads
  are off: the API speaks JSON, and large files will go straight to R2.

## the database

Neon sleeps when nobody uses it, and is billed while awake. The pool opens nothing at startup, keeps
nothing idle and never pings. `StartupTest` fails if a start opens a connection.

### migrations

In `src/main/resources/db/migration`, applied by Flyway. **They never run when the API starts.** The
same image with the `migrate` profile applies them and ends; in production that is a Cloud Run job,
which the deploy runs before the new revision exists.

**Every migration must work with the revision already running**, which serves until the traffic moves,
and again after a rollback:

1. **Expand** in one deploy: add the table or the nullable column, and fill it in.
2. Move the code to it.
3. **Contract** in a later deploy, when nothing uses the old shape: drop, rename, add `not null`.

A column is renamed by adding the new one, never with `rename`. Never edit a migration that was
applied. Lock little: `create index concurrently` goes in a migration of its own.

### two roles

| Role              | Used by           | May                                                  |
| ----------------- | ----------------- | ---------------------------------------------------- |
| `listen_migrator` | the migration job | everything in the schema, which it owns              |
| `listen_app`      | the API           | read and write rows, and use sequences. Nothing else |

`V1` sets this with default privileges, so **a migration that adds a table grants nothing**. The job
connects directly and not through the pooler, because Flyway's lock needs a session. The roles
themselves are created once: locally by `dev/roles.sql`, in production
[by hand](../../../infra/listen/README.md#first-time).

## the image

`Dockerfile` builds a Java runtime with only the modules in use and puts it on a base with no shell.
It runs as a user with no privileges.

**The start is recorded at build time** (Java's ahead-of-time cache), and later starts reuse the classes
it loaded. Time to the first 200 on `/api/health`, on an Apple Silicon Mac on 2026-12-28, medians:

```
                         image, 1 CPU, 512 MB    outside Docker, all CPUs
without the cache ······ 2.87 s                  1.25 s
with the cache ········· 1.70 s                  0.65 s
```

Seven runs each in the image, and ten outside. The times in the image include starting the container. Cloud Run's
CPU is slower than this one, so expect more there. The cache adds about 70 MB to the
image. It only works with the Java build, the collector and the jar files it was recorded with, which
is why the `Dockerfile` records it from the final files and the entry point repeats the same flags.

**GraalVM native image: not done.** It would start in a fraction of the time, but it needs a long build,
reachability metadata for each library that uses reflection, and a second way to run the tests. Worth
another look if cold starts bother in practice.

## read next

<pre>
<a href="../../../docs/observability.md#listen-api">observability.md</a> ···· what it logs, and what it never does
<a href="../../../docs/deployment.md#listen-api">deployment.md</a> ······· how it is deployed
<a href="../../../infra/listen/README.md">infra/listen</a> ········ Google Cloud, in Terraform
<a href="../../../docs/decisions/README.md">decisions</a> ··········· why it is built this way
</pre>
