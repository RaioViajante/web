# architecture

how lab is built: static pages, with small scripts for the experiments.

Lab has its own deployment. Shared code belongs in packages, never in another app.
There is no server, database, CMS or experiment persistence.

## layout

```text
src/
  components/     LabFrame, LabIndex, experiment page parts, legal content
    surfaces/     static React bench markup and the Astro scripts that run it
  data/           experiments.ts (originals and translations)
                  experiment-content.ts (fidelity and related rows per locale)
                  boot-sector.ts (source excerpts and per-locale text)
  layouts/        BaseLayout.astro, ExperimentLayout.astro
  lib/            pure experiment logic, typed copy, routes, search, plurals, dates
  pages/          index, search, search-index.json, terms, privacy, 404, and the
                  same tree under pt/ (no pt/404: the 404 stays English)
    experiments/  [slug].astro, one static page per experiment and locale
  styles/         lab.css for the site, one file per larger experiment
tests/            Node tests for logic, catalogs, plurals, routes and search
```

## rendering

- React only renders the shared components and lab's compositions at build time.
  There is no hydration. Plain TypeScript Astro scripts run the benches and the index
  filter.
- `BaseLayout.astro` owns fonts and metadata: the shared `SeoHead`, fed by
  `src/lib/seo.ts`, which also lists the pages for `/og/` cards and `sitemap.xml`.
- `LabFrame` configures the shared shell, navigation and footer. Shared behavior runs
  search, sound, avatar and blocks. Lab keeps no copy of shared markup, assets or styles.
- Every experiment stays inside the shared content column. Wide code and results scroll
  within their blocks.
- The browser and the Node tests run the same logic from `src/lib`. Boot's assembly is
  highlighted at build time and its five panels switch locally.
- Search filters a static JSON index in the browser.

## experiment records

`src/data/experiments.ts` holds ids, status, fidelity and provenance. Each version
declares a stable `contentId`, its locale, the original locale and its own slug.

- English keeps its original path. `/pt/experiments/[slug]` builds only authored
  Portuguese versions. Counterparts come from the records, never from a slug.
- `validateExperiments` rejects duplicate versions, changed shared facts and a missing
  original, unless a withdrawn original has an explicit nonpublic provenance record.
- `created` and `revision` are facts about the experiment, not document dates.

## words and languages

- `src/lib/copy.ts`, `bench-copy.ts` and the per-experiment `*-copy.ts` files are typed
  `Record<LocaleId, …>` catalogs. A missing locale or key fails type checking, and nothing
  falls back to English. There are no `locale === ...` ternaries over user-facing text.
- Counts use `src/lib/plural.ts`: `Intl.PluralRules` categories, plus an explicit zero
  wording where CLDR would say "one".
- Dates use `src/lib/date.ts`: the registry's `Intl` locale, UTC, ISO in `<time datetime>`.
- Each bench gets its strings at build time, in the page. Scripts fill `{placeholders}`
  and never read the browser's language or storage.
- `src/lib/routes.ts` registers home, search, Terms and Privacy. Experiments are content
  records. Lab's locales are declared in `site/locales.ts`.
- `src/lib/search.ts` builds one index per locale. Portuguese has its own suggestions; a
  test checks that each finds a published Portuguese experiment.
- The Portuguese Terms and Privacy pages are translations of the English texts, pending
  owner and legal review. See [i18n.md](i18n.md).
