# content

what an experiment may claim, where each one comes from, and how it is numbered.

## what belongs here

Every experiment is grounded in real project code, tests or artifacts, or is openly a
teaching model. An unfinished project is welcome; invented functionality is not. A
reproduction stays faithful to its pinned revision. A page never implies that a
project's unimplemented scheduler, compiler or runtime exists.

## the experiments

001 to 003 were published on 2026-09-13, 004 to 007 on 2026-10-30.

| ID  | Experiment               | Status | Fidelity    | Provenance                                                                                                             |
| --- | ------------------------ | ------ | ----------- | ---------------------------------------------------------------------------------------------------------------------- |
| 007 | image compression lab    | active | runs here   | Mochifile `f674bf1`: the problem and its image-engine notes as inspiration; real browser encoding, no Mochifile engine |
| 006 | tiny language playground | active | simulated   | yanawa `7fd082e`: syntax and compiler-architecture notes; yanawa has no compiler, so this is an educational subset     |
| 005 | pathfinding playground   | active | runs here   | none: a teaching implementation written for the Lab; no source project or revision                                     |
| 004 | scheduler simulator      | active | simulated   | Orbit `2967494`: job settings (retries, timeout) as inspiration; teaching model, no Orbit scheduler exists             |
| 003 | boot sector              | done   | source only | x86-os-experiment `e966889`: actual assembly and documented BIOS output                                                |
| 002 | execution states         | active | simulated   | Orbit `cd97666`: Execution lifecycle rules and domain tests                                                            |
| 001 | filename classifier      | active | runs here   | Sweep `3544d36`: final-extension classifier and tests                                                                  |

What the first three reproduce, and what they do not:

- **001** reproduces Python 3.14 POSIX suffix behavior, lowercases the suffix and applies
  Sweep's category sets. It does not inspect files.
- **002** reproduces the domain guards: cancellation from queued or running, nonblank
  failure messages, and no success or failure rule on integer exit codes. Timestamps are
  browser samples. No command runs and no state persists.
- **003** shows real assembly excerpts with comments omitted, and attributes the result
  to the project's learning notes. No generated machine bytes, no emulator.

004 to 007 have their own pages: [scheduler](scheduler-simulator.md),
[pathfinding](pathfinding-playground.md), [language](tiny-language-playground.md) and
[compression](image-compression-lab.md).

## languages

Every experiment has an English and a Brazilian Portuguese version. The Portuguese one
is written by hand, keeps the `contentId` (the experiment `id`) and `originalLocale: en`,
and has its own slug:

| ID  | English slug               | Portuguese slug             |
| --- | -------------------------- | --------------------------- |
| 007 | `image-compression-lab`    | `compressao-de-imagens`     |
| 006 | `tiny-language-playground` | `linguagem-minima`          |
| 005 | `pathfinding-playground`   | `busca-de-caminhos`         |
| 004 | `scheduler-simulator`      | `simulador-de-agendamento`  |
| 003 | `boot-sector`              | `setor-de-boot`             |
| 002 | `execution-states`         | `estados-de-execucao`       |
| 001 | `filename-classifier`      | `classificador-de-arquivos` |

- `id`, `project`, `revision`, `created`, `source`, `status`, `fidelity` and `surface` are
  inherited from the English record and checked by `validateExperiments`. Only the
  authored text differs.
- Visible labels are never raw keys. `status` and `fidelity` go through
  `src/lib/copy.ts`. `created` is a long date in the page's locale.
- Fidelity and related rows live in `src/data/experiment-content.ts`. A related row that
  points to an English page, such as the learning notes, says so in words ("em inglês")
  and carries `hreflang="en"`. An English title is marked `lang="en"`.
- Both languages render `notes` (the pinned revision and the page's limits) under
  Fidelity.

Technical identifiers stay exact in both languages: Orbit's status values (`QUEUED`,
`RUNNING`, ...) and field names, Sweep's categories (`Images`, `Documents`, `Archives`,
`Other`), assembly, registers, hex values and revisions.

- The Portuguese classifier shows translated category names (`Imagens`, `Documentos`,
  `Arquivos compactados`, `Outros`). The destination keeps Sweep's real folder
  (`~/Downloads/Images/...`), marked `lang="en"`. The logic only sees the identifiers.
- `start`, `succeed`, `fail` and `cancel` are Orbit's method names. Portuguese buttons and
  messages use verbs ("iniciar", "concluir com sucesso", "falhar", "cancelar"), and the
  transition table shows the identifier next to the verb.

## numbering

- Ids are sequential from `001`, with at least three digits. Earlier demonstration numbers
  were design fixtures.
- A published experiment keeps its number forever. Never reuse one. A revision does not
  change it.
- Keep the data array highest number first; the home page uses that order.
- `created` is the experiment's original Lab date, not the source commit's date or the
  date a translation went live. It never supplies `lastmod` or `dateModified`.
- `done` describes the bounded Lab experiment, not its source project.

## content model

Fields of `src/data/experiments.ts`:

```text
id, slug ····························· permanent number and route
contentId, locale, originalLocale ···· identity of the work and this version
title, description ··················· home page copy
status ······························· active, done or archived
project, revision ···················· pinned provenance; 005 has no revision
fidelity ····························· runs here, simulated or source only
created ······························ Lab publication date
source ······························· optional public repository URL
what, notes ·························· purpose, boundaries, provenance; notes are optional
titlePlural ·························· optional, for a translated title that is a plural
surface ······························ optional key of the interactive bench
```

There is no database, CMS or plugin registry. Keep the approved shell and the shared
content column.

## source links

- Check a link without signing in before publishing it. Omit `source` when the repository
  is not public; never substitute a fake destination. Private evidence can support an
  approved experiment without being exposed.
- Keep the revision visible in the notes. When behavior changes, recheck the source and
  its tests and update the provenance deliberately.
- On 2026-12-23 the five source repositories answered 200 without signing in. 005 has no
  source link because it has no source project.

## retired fixtures

The parser, cron and filesystem-classifier demonstration routes were removed without
redirects. The design export's demonstrations are historical reference, not features.

## page titles

```text
home ·········· lab — things may break.
experiment ···· <experiment title> — lab
```

`src/lib/site.ts` owns the pattern. Content changes do not redefine it.
