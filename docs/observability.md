# observability

what root and dump log on the server, how to read it, and what never goes in.<br>
no analytics, nothing in the browser, no new network origin.

```
packages/observability ············ the logger and the onRequestError helper
apps/{root,dump}/instrumentation.ts  Next hands every server error to it
apps/root/lib/writing.ts ·········· warns when dump's feed is not usable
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
