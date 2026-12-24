# design

what lab adds to the [shared design system](../../../docs/design-system.md) and its [blocks](../../../docs/blocks.md).

## structure

- `BaseLayout.astro` loads the shared `styles.css`, self-hosted Noto Sans Mono and
  `startBehavior()`. `LabFrame.tsx` renders the shared shell statically: PAGES,
  EXPERIMENTS, sound toggle, 739.2px content column, footer.
- `LabIndex.tsx` has the animated avatar and header, the all/active/done filters,
  descending permanent ids, what each fidelity means, and a dated notebook. The notebook
  is an anchor on the index, not a route.
- `ExperimentLayout.astro` gives every experiment the same numbered sections: Question,
  Bench, Fidelity, Related. Previous and next follow ascending ids. The execution states
  table sits with its bench so the numbers stay the same everywhere.
- Benches are made of the shared `LabBench`, `BenchBand`, `StateMark`, `ActionButton`,
  `ToggleButton`, `CodeBlock`, `Callout` and `TableBlock`.
- Search, Terms, Privacy and `404.html` use the shared templates.
- `src/styles/lab.css` holds only the index list and experiment layouts; the larger
  experiments have a file of their own. General bench helpers live in the design package.
  No local color literals, shell copies, Google Fonts or second typeface.

## interaction

- Accepted actions play success, rejected ones play reject. The preference is the shared
  `rv-sound` cookie, and nothing plays on load.
- Results and history use words, with live feedback that does not depend on color or
  sound.

**Filename classifier.** Updates suffix, category, destination preview and counts. Reset
restores the samples; sample buttons append input. Spaces in filenames are kept.
`image.` has suffix `.` and category Other, as in Python 3.14.

**Execution states.** Available transitions are solid controls. Rejected ones are dotted
but stay clickable, and a rejection leaves the state and every field unchanged. A failure
needs a nonblank message, by Java's rule. The exit code is a signed `int`, and zero does
not imply success.

**Boot sector.** Five sections with source, notes, selection, previous/next and live
progress. Section buttons take arrows, Home and End as well as Tab and Enter/Space. The
excerpts are the real source and the QEMU result is the documented one; the browser runs
no emulator. Without JavaScript, the first section and a link to the complete assembly
remain.

The newer experiments are described in their own pages, linked from
[content.md](content.md).

## unknown facts

The legal pages leave out an update date, log retention, analytics statements,
quoting and artwork permissions, and governing law until those facts are confirmed. The
[migration plan](../../../docs/design-migration-plan.md) records the omissions.
