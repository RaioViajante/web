# listen web

- Read the root AGENTS.md and docs/design-system.md for the shared rules.
- This static Astro app is owner-only after sign-in. It uses the shared typeface, tokens, parts and
  templates. It has its own navigation and stays outside the shared sites, sound and search.
- Only the home page may mount React in the browser, through its bundled external module. No Astro
  client directives, inline scripts, inline styles or CSP exceptions.
- Keep API calls same-origin and use the generated contract. The API owns authentication, sessions
  and CSRF. The public pages never ask the API for a session.
- Follow README.md for local OAuth and the repository deployment notes for production.
