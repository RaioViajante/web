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
