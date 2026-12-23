# pathfinding playground (005)

an interactive grid for BFS, DFS, Dijkstra and A\*.

## provenance

None: a teaching implementation written for the Lab. The record has no `revision` and no
`source` link. Fidelity is `runs here`: the page executes the algorithms in
`src/lib/pathfinding.ts`.

## model

- **Movement:** four directions. Entering a cell costs its weight: 1 for ground, 5 for
  mud. Walls cannot be entered. The start and goal can lie under mud, never under a wall.
- **Order:** neighbors are tried up, right, down, left. BFS uses a FIFO queue. DFS uses a
  stack, with neighbors pushed in reverse so "up" is tried first. Dijkstra and A\* take
  the lowest priority; ties go to the entry queued first, after A\* prefers the lower
  heuristic value.
- **Weights:** BFS and DFS count moves and ignore weights. Dijkstra and A\* use them. A\*'s
  heuristic is Manhattan distance, admissible and consistent because every move costs at
  least 1, so A\* stays optimal.
- **DFS** marks a cell when it is taken from the stack and keeps the parent of that entry.
  It finds a path whenever one exists and promises nothing about its length; the page and
  tests say so.
- **`stepSearch`** expands exactly one cell and skips stale duplicates in the same step.
  `solve` is bounded by `cells × 5 + 10` steps.
- **`compare`** solves the grid with all four and reports which paths are optimal by moves
  and by weight, using the minimum over the algorithms that found one. Tests check the
  optimal values against independent references.
- **`generate(seed)`** is seeded: about 24% walls and 12% mud. A seed can produce a grid
  with no path, and the page says so.

## page

- `PathfindingBench.tsx` renders the controls. The script in
  `PathfindingPlayground.astro` builds an ARIA `grid` with a roving tabindex.
- Every cell has a one-character mark and an accessible name, so no state depends on
  color.
- Arrow keys, Home, End and Enter/Space draw. Mouse and pen drag to draw. Touch draws tap
  by tap on purpose, so dragging still scrolls the page.
- The search is a single `setTimeout` chain, cleared on pause, reset, edit and `pagehide`.
- With `prefers-reduced-motion`, run finishes at once and the speed slider is disabled.
- The build renders which counts take the "one" wording and the script applies it
  (`oneCountsFor` / `pickForm`), so the script ships no plural rules. A test compares it
  with `countedFor` for every count up to 480.

Grid cells are 24, 28 or 34 px, below the 44 px rule for standalone controls. They are
cells of one grid: one tab stop with arrow-key movement. Tools and action buttons keep
44 px, and every edit works from the keyboard.

## tests

```text
tests/pathfinding.test.mjs ········· optimality, reachability, 120 generated grids
tests/pathfinding-copy.test.mjs ···· EN/PT parity, plurals, labels
```
