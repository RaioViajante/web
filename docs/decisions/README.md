# decisions

why things are the way they are, one page per decision.<br>
the other docs say how the repository works today; these say what was chosen, and against what.

## records

| Record                                    | Decision                                                | Status   |
| ----------------------------------------- | ------------------------------------------------------- | -------- |
| [0001](0001-personal-only-access.md)      | listen has one user, who signs in with GitHub           | accepted |
| [0002](0002-api-on-cloud-run.md)          | listen's API runs on Cloud Run, behind a Vercel rewrite | accepted |
| [0003](0003-neon-and-r2.md)               | Neon for rows, Cloudflare R2 for files                  | accepted |
| [0004](0004-hybrid-engines.md)            | server voices first, the device at 90% of a quota       | accepted |
| [0005](0005-java-observability.md)        | JSON logs, OpenTelemetry, Sentry on the server only     | accepted |
| [0006](0006-public-repository-deploys.md) | deploying the API from a public repository              | accepted |

**Accepted is not built.** A record says what was decided. What exists is in
[architecture.md](../architecture.md) and [deployment.md](../deployment.md).

## format

Copy the headings of any record. Keep it to about a page.

```
# NNNN: the decision, as a sentence
status and date
## context ········· the problem, and what limits the answer
## decision ········ what we do
## alternatives ···· what else was considered, and why not
## consequences ···· what gets better, what it costs, what to watch
```

- Number in order, four digits, and never reuse a number.
- Status is `accepted`, or `superseded by NNNN`.
- Do not rewrite an accepted record to say something else. Write a new one and mark the old one
  superseded. Fixing a typo or a link is fine.
- This repository is public: no secret, account id, e-mail or connection string.
