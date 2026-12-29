# observability

what root, dump and the listen API log on the server, how to read it, and what never goes in.<br>
no analytics, nothing in the browser, no new network origin.

```
packages/observability ············ the logger and the onRequestError helper
apps/{root,dump}/instrumentation.ts  Next hands every server error to it
apps/root/lib/writing.ts ·········· warns when dump's feed is not usable
apps/listen/api ··················· the same line from Java: see listen API below
```

Docs, lab, roll and go are static, so they have nothing to log. The deployed hosts are checked
from outside once a week ([operations.md](operations.md#production-check)).

## the line

One JSON object per event, on one line, on stdout. Vercel collects it.

```json
{
  "app": "root",
  "env": "production",
  "level": "warn",
  "event": "writing_feed_http_error",
  "msg": "…",
  "status": 503
}
```

| Field         | Holds                                                                                                          |
| ------------- | -------------------------------------------------------------------------------------------------------------- |
| `app`         | `root` or `dump`                                                                                               |
| `env`         | `VERCEL_ENV`, or `NODE_ENV` when it is absent                                                                  |
| `release`     | `VERCEL_GIT_COMMIT_SHA`; omitted when it is absent                                                             |
| `level`       | `error`, `warn` or `info`                                                                                      |
| `event`       | a constant snake_case name, to filter on                                                                       |
| `msg`         | a sentence for a person                                                                                        |
| `route`       | the pathname, never the query                                                                                  |
| `status`      | an HTTP status, when one is known                                                                              |
| `duration_ms` | when a duration explains the event                                                                             |
| `error`       | `name`, `message` and `digest`; outside production also `stack`, truncated. The digest is the one Next reports |

`env` and `release` exist at run time only if the Vercel project exposes its system environment
variables. Without them a preview deployment says `production`, and so has no stack.

## never logged

IP addresses, headers, cookies, query strings, request bodies, e-mail addresses, and text a
visitor typed.

- The logger writes only the fields above and drops anything else it is given.
- It also removes query strings, e-mail addresses and IP addresses from every string, error
  messages included. It cannot recognize free text: never put visitor input in `msg` or in the
  message of an error.
- `packages/observability/tests` holds it to this.

## levels

- **`error`:** a request failed. Next reports it through `onRequestError`.
- **`warn`:** a page worked, but with a fallback.
- **`info`:** a rare event worth knowing. None today.

There is no log per request: Vercel already records those.

## events

| Event                        | App        | Level | Means                                                   |
| ---------------------------- | ---------- | ----- | ------------------------------------------------------- |
| `request_error`              | root, dump | error | a render, route handler or proxy threw                  |
| `writing_feed_http_error`    | root       | warn  | dump's feed answered `status`                           |
| `writing_feed_timeout`       | root       | warn  | no answer in five seconds                               |
| `writing_feed_network_error` | root       | warn  | no connection; the error message carries the cause code |
| `writing_feed_empty`         | root       | warn  | the feed has no valid post for the locale               |

**The feed warnings are not an outage alarm.** While Next holds a cached feed it serves that and
refreshes behind it, so the page never sees the failure. Without a cached feed, every visit to the
page that fails logs one. The production check reads the feed itself.

## reading them

Vercel dashboard → project → Logs. Everything here is stdout, which Vercel labels `info`
whatever the `level` field says, so search the text: `"level":"error"`, or an event name.
Next also prints an unhandled error to stderr by itself, with its stack and **without** our
redaction, another reason to keep visitor input out of error messages. Vercel
[keeps runtime logs](https://vercel.com/docs/logs/runtime) for an hour on Hobby and a day on Pro.

## listen API

Live on Cloud Run. `apps/listen/api` cannot use the package, so it follows the same rules in Java
([0005](decisions/0005-java-observability.md)).

**The line** has the fields above, with `app` as `listen-api`, `env` from `LISTEN_ENV` and `release`
from the image, plus:

| Field        | Holds                                                                                  |
| ------------ | -------------------------------------------------------------------------------------- |
| `severity`   | the level, by the name Google Cloud Logging reads                                      |
| `request_id` | the `X-Request-Id` of the response, also in the error the client saw                   |
| `trace_id`   | the trace of the request                                                               |
| `route`      | the pattern, such as `/api/texts/{id}`, not the path: a path can hold an id or a token |

| Event                  | Level | Means                                                                                  |
| ---------------------- | ----- | -------------------------------------------------------------------------------------- |
| `request_failed`       | error | a request answered 5xx                                                                 |
| `request_slow`         | warn  | it took `listen.slow-request` (2 s) or longer                                          |
| `auth_signed_in`       | info  | the owner signed in                                                                    |
| `auth_signed_out`      | info  | the owner signed out                                                                   |
| `auth_rejected`        | info  | another account signed in and was turned away. Not which                               |
| `auth_failed`          | warn  | a sign-in did not finish: cancelled, or GitHub did not answer                          |
| `auth_cookie_rejected` | warn  | a session cookie without our signature. At most one line a minute, and never its value |
| `app_log`              | any   | our own code, without an event name; startup, for example                              |
| `library_log`          | any   | a library's own line                                                                   |

Apart from the sign-in, a request that succeeds, or is refused with a 4xx, leaves no line. The metrics count it.

**Stricter than the package**, because libraries quote what they were given: while a request is being
served, a library's message and every exception's message are dropped, and only class names are kept.
Tomcat's are dropped at any time, because it quotes request lines and cookies before our code runs.

**Where it goes**

| What               | Where                                                 | On when                              |
| ------------------ | ----------------------------------------------------- | ------------------------------------ |
| logs               | stdout, which Cloud Run sends to Google Cloud Logging | always                               |
| traces and metrics | Grafana Cloud, over OTLP                              | `OTEL_EXPORTER_OTLP_ENDPOINT` is set |
| errors             | Sentry                                                | `SENTRY_DSN` is set                  |

- **A span** holds the method, route pattern, status and exception class. No path, no message.
- **A Sentry event** is built from a list: exception classes and stack frames, release, environment
  and request id. No request, user, breadcrumb or message.
- **Cloud Run's own request log** holds addresses, user agents and query strings, and the API cannot
  change it. `infra/listen/logging.tf` keeps it from being stored.
- **Limit:** Cloud Run slows the CPU between requests, so traces and metrics can arrive late. They are
  sent on shutdown, and can still be lost. The logs are the record to trust.

`RedactionTest` runs the API as its own process, sends it requests full of private values, a sign-in
that is turned away among them, and looks for them in the logs and in everything it sends.

## log drain (optional)

Nothing is configured, and nothing here needs it. A
[drain](https://vercel.com/docs/drains/using-drains) sends the logs to another service, to keep
them longer or to alert on them. It needs a Pro plan and is billed by volume.

**Before turning it on:** Vercel adds
[its own fields](https://vercel.com/docs/drains/reference/logs) to each record of a request,
among them the visitor's IP address, user agent, referer and the path with its query string.
Our logger cannot remove those. Sending them to a third party changes what the privacy pages must
say: review them and [privacy-storage.md](privacy-storage.md) first.

By hand, in the Vercel dashboard:

1. Add a drain for **Logs**, following Vercel's guide above.
2. Projects: only `raioviajante.com` and `dump`. The other four log nothing.
3. Sources: only **Functions**. Static, edge, firewall, redirect and build records hold none of
   these events.
4. Environment: only **Production**.
5. Destination: the service's native integration, or its HTTPS endpoint with NDJSON.
6. In the service, keep only records whose message is JSON with an `event` field, drop the
   `proxy` object on arrival, and alert on `"level":"error"`.

## read next

<pre>
<a href="operations.md">operations.md</a> ·········· production state, live checks
<a href="privacy-storage.md">privacy-storage.md</a> ····· what the browser stores
</pre>
