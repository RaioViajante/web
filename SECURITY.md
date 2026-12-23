# security policy

how to report a vulnerability, and what is covered.

## reporting a vulnerability

Report security vulnerabilities privately by email to **mail@raioviajante.com**.
Please do not open a public issue, pull request or discussion for a vulnerability
that has not been fixed.

Include enough to investigate:

- which site or part of the repository is affected (root, dump, docs, lab, roll,
  go, or a shared package or tool);
- what you observed, and what you expected;
- the steps, URL or request that reproduce it;
- your assessment of the impact, if you have one.

This is a personal project maintained by one person. There is no response-time
commitment, no bug bounty and no encrypted channel: please do not send secrets
or exploit details you would not want in plain email.

## scope

This repository is the source of five sites and the short links:

```
raioviajante.com
dump.raioviajante.com
docs.raioviajante.com
lab.raioviajante.com
roll.raioviajante.com
go.raioviajante.com
```

There are no release branches: the current `main` is the only supported version.

Each host's `/.well-known/security.txt` carries the same contact. It is generated
from `security/security-txt.ts`.

## read next

<pre>
<a href="docs/security-headers.md">security-headers.md</a> ········ headers and CSP
<a href="docs/security-maintenance.md">security-maintenance.md</a> ···· audits, dependabot, CodeQL
<a href="docs/security-txt.md">security-txt.md</a> ············ the contact file on each host
</pre>
