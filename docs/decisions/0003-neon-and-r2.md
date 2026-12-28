# 0003: Neon for rows, Cloudflare R2 for files

accepted, 2026-12-28

## context

listen keeps two kinds of data: small rows that are searched and updated (the library, progress, notes,
settings, sessions) and large files that are only written and read back (texts, audio, voice notes).
The API sleeps when nobody uses it, and its storage should too.

## decision

- **Rows: Neon Postgres on the Launch plan**, region `aws-sa-east-1`, one Neon project per app. Launch
  is pay per use, with no monthly minimum and no per-project fee.
- **Files: Cloudflare R2**, keyed by id or content hash.

| Where    | What                                                                                                                          |
| -------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Postgres | library rows, progress, settings, pronunciations, notes and their anchors, quota meters, sessions, the hash of the feed token |
| R2       | full texts, translations, generated audio, voice notes, device models if we host them                                         |

- No full text and no audio in Postgres.
- Launch has no storage cap. The **1 GB limit is ours**, a ceiling to stay cheap. It is read from
  configuration, with an alert at 70% (700 MB today). Spending alerts are on in the Neon console.
- Migrations are Flyway, and run in the deploy, never when the API starts
  ([0006](0006-public-repository-deploys.md)).

## alternatives

- **Everything in Postgres:** one service, but audio would fill it and make every backup and branch
  heavy.
- **A database that is always on:** no wake-up time, but it is paid for while idle.
- **One database shared by several apps:** a mistake in one app could reach the data of another.

## consequences

- The database sleeps when idle, and the first query after that waits for it to wake.
- Anything that touches the database on a timer keeps it awake and billed. So the connection pool
  holds no idle connections, and Cloud Run's probes use `/api/health`, which does not query it. Only
  `/api/health/ready` does.
- A row and its file can disagree after a failure. The row is the truth.
- The limits and prices are the providers' and change. Copy in the app reads them from configuration.
