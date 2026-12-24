# content

what docs publishes, how pages are identified, and the evidence and legal notes behind them.

## what belongs here

- **Factual:** what exists and how it works.
- **Useful:** it helps a reader understand or use something.
- **Maintainable:** worth the cost of keeping it accurate.
- **Technical:** systems and how they are built. Personal writing goes to
  `dump.raioviajante.com`.
- **Curated:** someone decided the page should exist. Internal docs of other
  repositories are never mirrored automatically.

Add a page or section only when real, stable content is ready, never as a
placeholder. When unsure whether something belongs here, or in `projects/` or
`raioviajante/`, ask. Hum or x86 material may come later; neither has a section now.

## pages and identities

Each project has an overview and one focused page listed under it. Every document
exists in both languages: 12 of 12.

| `contentId` | English | Portuguese |
| --- | --- | --- |
| `projects/sweep` | `/projects/sweep/` | `/pt/projetos/sweep/` |
| `projects/sweep/cli` | `/projects/sweep/cli/` | `/pt/projetos/sweep/cli/` |
| `projects/mochifile` | `/projects/mochifile/` | `/pt/projetos/mochifile/` |
| `projects/mochifile/architecture` | `/projects/mochifile/architecture/` | `/pt/projetos/mochifile/architecture/` |
| `projects/orbit` | `/projects/orbit/` | `/pt/projetos/orbit/` |
| `projects/orbit/api` | `/projects/orbit/api/` | `/pt/projetos/orbit/api/` |
| `projects/ordelis` | `/projects/ordelis/` | `/pt/projetos/ordelis/` |
| `projects/ordelis/security` | `/projects/ordelis/security/` | `/pt/projetos/ordelis/security/` |
| `projects/yanawa` | `/projects/yanawa/` | `/pt/projetos/yanawa/` |
| `projects/yanawa/design` | `/projects/yanawa/design/` | `/pt/projetos/yanawa/design/` |
| `raioviajante/design-language` | `/raioviajante/design-language/` | `/pt/raioviajante/linguagem-de-design/` |
| `raioviajante/repository-conventions` | `/raioviajante/repository-conventions/` | `/pt/raioviajante/convencoes-de-repositorio/` |

- Each page declares `contentId`, `locale`, `originalLocale` and its public `path`.
  An English page's `contentId` is its existing collection entry id. The Portuguese
  version lives in `src/content/docs/pt/`, shares the `contentId` and has its own path.
- `src/lib/identity.ts` validates routes and identities at build time.
- A Portuguese document has its own authored body, never an English fallback, and
  contains everything its original does. `tests/translation-parity.test.mjs` compares
  headings, callouts, tables, lists, paragraphs, code blocks and links, and fails when
  an English document has no Portuguese version.
- Before an original is withdrawn, keep a nonpublic provenance record of it.
- The model allows a document in one language only. It is then absent from the other
  language's navigation, and its `LANG` offers the other home.
- Terms and Privacy also exist in both languages: `/terms/`, `/pt/terms/`,
  `/privacy/`, `/pt/privacy/`.

`hum` is the only project on the home page without a page here; its row links to its
repository. A project that gains a page with `contentId: projects/<id>` is listed as
that page and its external row disappears (`HomePage.astro`), with no edit to the home
page.

## project pages and their evidence

Project pages are written from the source repositories, not from their READMEs, and
say what is implemented, partial or planned.

Mochifile, Orbit, Ordelis and yanawa each keep an unpublished record in
`apps/docs/docs/sources/<project>.md`: the source commit, a table of claims with status
and evidence, and how to re-verify. Update the record with the page, and re-check the
commit before changing a status. Sweep has no record yet.

When editing these pages:

- **Order:** Sweep is 1, Mochifile 1.2, Orbit 1.3, Ordelis 1.4 and yanawa 1.5. The
  focused page is at +0.01, except the Sweep CLI reference at 1.1. The RaioViajante
  pages are 2 and 3, so nothing needs renumbering.
- **Retired posts:** never link the retired Dump articles, such as `building-orbit` and
  `an-execution-is-more-than-...`. `tests/build.test.mjs` fails on them.
- **English words:** the parity test rejects standalone words such as `with` or `the`
  anywhere in Portuguese prose, including link targets. Pick another target if a URL
  contains them; the Mochifile pages link the ADR index for that reason.
- **Search:** the Dump search test needs `nenhum resultado publicado` to match nothing,
  so no Portuguese entry may contain all three words (the Ordelis security page says
  `divulgado`).
- **Weight:** the search page loads the whole index, so it grows with the
  documentation. Its budget, and why it was raised, is in
  [performance.md](../../../docs/performance.md).
- **Tests:** the build test and `e2e/docs-locale-navigation.spec.ts` read the page list,
  sidebar numbers and neighbors from the content files. Adding a page does not mean
  editing them.

## cross-site links

- The Portuguese Sweep guide links Lab's Portuguese experiment
  (`https://lab.raioviajante.com/pt/experiments/classificador-de-arquivos/`).
- Portuguese pages link Dump's Portuguese posts. Re-check the slugs against
  `apps/dump/content/posts` if a post is renamed.
- `pnpm links:check` follows both against the local builds. `pendingRoutes` in
  `links/check.mjs` is empty; add an entry only for a route that another open pull
  request creates.

## Portuguese legal pages

- `/pt/terms/` and `/pt/privacy/` are translations of the English Terms of Use and
  Privacy Policy (`src/components/TermsPage.tsx`, `PrivacyPage.tsx`): same sections and
  facts, no clause added or removed, and no date because the English pages show none.
  The Portuguese footer links them without the "em inglês" qualifier.
- Any change to an English legal text needs the Portuguese text reviewed in the same
  change.
- **Legal status.** The Portuguese texts are translated by hand and checked section
  by section against the English, which is the source
  ([i18n.md](../../../docs/i18n.md#legal-pages)). They are not legal advice, no review
  by a lawyer is recorded, and no page states or implies that either text prevails.
  Open questions, none answered by the pages and none added to them: the English
  sources identify no data controller beyond the operator and CNPJ, state no
  legal basis for processing, no data-subject rights (LGPD), no international
  transfer statement (the host is Vercel) and no last-updated date. Wording to
  read: "operado por … CNPJ", "a fonte de referência", "o provedor de hospedagem
  (Vercel)", "endereço IP, navegador e a página solicitada", the cookie clause,
  and the `starlight-theme` leftover.
- "a fonte de referência" translates "the authority". It replaced "a fonte definitiva",
  which was stronger than the English.
- The Search sentence of the Privacy Policy says "what you type is not sent to those
  sites" / "o que você digita não é enviado a esses sites". It must not say that nothing
  you type goes anywhere, because the shared `LANG` link can carry `?q=` to the site's
  own host.

## proposed legal amendments (require owner/legal approval; not published)

Found by the independent legal-content audit of the Terms and Privacy pages
(English and Portuguese). None is on any page: they would add a statement,
duty or right, which only the owner can decide with legal advice. Placeholders
are `[owner must supply]`; nothing below is an invented fact.

| Topic | Gap in the current English source (both languages) | Evidence |
| --- | --- | --- |
| Controller identification | Only "run by RaioViajante, CNPJ …" is stated; no operator legal name, no contact for data requests | `TermsPage.tsx` section "Who runs this"; legal name `[owner must supply]` |
| Legal basis | None stated for the cookie or the host's request data | `PrivacyPage.tsx` |
| Data-subject rights (LGPD art. 18) | No rights or request procedure | `PrivacyPage.tsx`; procedure `[owner must supply]` |
| International transfers | None stated; the host is Vercel | `PrivacyPage.tsx` section "On the way to the page" |
| Retention | Only the cookie's one-year life; nothing for the host's request data | `PrivacyPage.tsx` |
| Data protection officer, children | Not mentioned | `[owner must supply]` |
| Which text controls | No clause; `docs/i18n.md` only sets which text is maintained first | `docs/i18n.md` "legal pages" |
| Last-updated date | The English pages show none | `TermsPage.tsx`, `PrivacyPage.tsx` |
| Warranty | The summary row says "warranty: none — things may break" but no section carries a warranty clause | `TermsPage.tsx` `inShort` vs `sections` |
| Content licence | Docs content is CC BY 4.0 (`src/content/docs/LICENSE`) while the Terms say only "Code shown here follows the license of the repository it comes from" | `apps/docs/src/content/docs/LICENSE` |
| Operator wording | "operado por" in Portuguese can be misread against the LGPD term "operador" (a processor) | `TermsPage.tsx` |
| Legacy storage | The `starlight-theme` leftover is disclosed; no other legacy key is | `PrivacyPage.tsx` |
