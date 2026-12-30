# 0005: JSON logs, OpenTelemetry and Sentry on the server only

accepted, 2026-12-28

## context

[observability.md](../observability.md) sets the rules for root and dump: one JSON line per event, a
closed list of fields, nothing about the visitor, nothing from the browser, no new network origin.
listen's API is the first Java app and the first that runs outside Vercel. It needs the same rules,
plus enough to explain a slow or failed request.

## decision

- **Logs:** JSON on stdout with the same fields as the other apps, plus `request_id`, `trace_id` and
  the `severity` that Google Cloud reads. A field that is not on the list is dropped, not masked. One
  line per failed or slow request, not one per request.
- **Never recorded**, in logs, traces or errors: IP addresses, headers, cookies, query strings,
  bodies, e-mail addresses, and any text the owner reads or writes. A test sends all of these and
  looks for them in the output.
- **Cloud Run's own request log is excluded.** It holds the address, the user agent and the full URL,
  query string included, and the application cannot change that. Terraform keeps it from being stored.
- **Traces and metrics:** OpenTelemetry over OTLP to Grafana Cloud, off unless an endpoint is set.
- **Errors:** Sentry, in the API only and off unless a DSN is set, with request data, headers and user
  removed before sending.
- **The browser sends no telemetry to anyone.** The page reports nothing: only a failed
  call to the API is recorded, by the API.

## Cloud Run's own trace sample

Added 2026-12-29, after the first deploy. Separate from the OpenTelemetry above, Google records some
requests by itself, before the application sees them.

- **What it records:** [at most one request every ten seconds](https://docs.cloud.google.com/run/docs/trace)
  for each instance, with its timing. The caller can also ask for a request to be recorded. Google's
  [label for the address](https://docs.cloud.google.com/trace/docs/trace-labels) is defined as the
  complete URL. No trace existed yet when this was written, so what Cloud Run really puts there is not
  confirmed. Until it is, assume the host, the path and the query string.
- **Why it stays:** the rate cannot be set. Turning the Cloud Trace API off means turning off
  `cloudapis.googleapis.com`, which depends on it, and an organization policy needs an organization,
  which a personal project does not have.
- **Who can read it:** only who has a role in the Google Cloud project that allows it, such as owner,
  editor, viewer or Cloud Trace user. Google keeps it for 30 days.

**The rule: an address carries no data.** A path holds fixed words and opaque ids. Titles, text,
searches, e-mail addresses and tokens go in the body or in a header, never in the path or the query
string. `QueryParametersTest` fails when an endpoint declares a query parameter that is not on its
list, which is empty. Nothing checks the paths: that is for review, and for the
[audit](../../infra/listen/README.md#afterwards) after a deploy that adds routes.

**The one exception: GitHub's answer to a sign-in.** OAuth brings the browser back to
`/api/auth/callback/github?code=…&state=…`, and that cannot be changed. If Google records it, or Vercel
does on the way, neither value is of use: GitHub accepts a code once and for ten minutes, and only with
the client secret and the PKCE verifier; the state works only with the signed cookie of the browser
that started. Neither says who signed in. After it, the API answers with addresses that carry nothing:
`/`, `/not-owner` or `/#sign-in-failed`, whose fragment never leaves the browser. The callback is a
filter, not a controller, so `QueryParametersTest` does not see it.

**Open until phase 5: the podcast feed.** [0001](0001-personal-only-access.md) puts a long random token
in the feed's address, because a podcast app cannot sign in. This sample can record that address, so
the token alone in the path must not ship without a decision. The options:

- HTTP basic authentication on the feed, which keeps the secret in a header, if the podcast app
  supports it;
- the token in the path, accepting that it can be sampled, and easy to replace.

## alternatives

- **Sentry in the browser too:** it would show errors the API never sees, but adds a third-party
  origin, a script and visitor data, which every other site here avoids.
- **Google Cloud's own tracing and metrics:** one account fewer, but tied to where the API runs.
  OTLP can point elsewhere by changing a variable.
- **Keeping the request log and masking it:** masking happens after the line exists; excluding it does
  not depend on a pattern being right.

## consequences

- Without the request log, traffic counts come from metrics, and a request that never reaches the
  application leaves no line of ours.
- With request-based billing, Cloud Run slows the CPU between requests, so telemetry sent in the
  background can arrive late or be lost. It is flushed on shutdown, and logs stay the record to trust.
- An error only the page sees goes unreported.
