# scheduler simulator (004)

a teaching model of a job scheduler. it is not Orbit, and the page says so.

## provenance

Orbit revision `2967494` defines a Job with a maximum number of retries and an execution
timeout. Its architecture notes list retries and distributed workers as outside the
initial scope. Nothing here reproduces an Orbit behavior: the revision is pinned only for
the job settings that inspired the controls. Fidelity is `simulated`, and the notes and
Fidelity rows state the gap.

## model

`src/lib/scheduler-sim.ts` is pure: no clock, randomness or I/O. Time is an integer tick.

- **Step:** settle running jobs, start ready jobs in first-ready order (ties by listing
  order), then record what each job holds during `[t, t+1)`. A slot freed in a tick is
  reused in the same tick.
- **States:** `pending`, `running`, `completed`, `failed`, `cancelled`. A pending job with
  `readyAt > now` is shown as waiting (not submitted, or backing off). Legal transitions
  are in `allowedTransitions`; `move` throws on any other.
- **Failures:** a job fails its first `failAttempts` attempts, by `error` (after its
  duration) or `hang` (never ends alone).
- **Timeout:** 0 means none. An attempt as long as its timeout succeeds; one tick longer
  times out. A hang without a timeout holds its slot until the tick limit.
- **Backoff:** `none`, `fixed` or `exponential` (base × 2^(retry−1)), capped at 64 ticks.
  There is no jitter, so every run repeats exactly.

Limits (`LIMITS`). An invalid configuration is refused with a named issue, never clamped
silently:

```text
jobs ················ 8
slots ··············· 4
duration ············ 20 ticks
timeout ············· 30 ticks
retries ············· 5
backoff base ········ 8 ticks
failing attempts ···· 6
submit tick ········· 30
run ················· 120 ticks
```

## page

- `SchedulerBench.tsx` renders the controls at build time. The script in
  `SchedulerSimulator.astro` reads the inputs, runs the model and draws the timeline, job
  table and log.
- Editing any input resets to tick 0.
- With `prefers-reduced-motion`, run jumps to the end and the speed slider is disabled.
  Step still moves one tick.
- Auto-run is a single `setTimeout` chain, cleared on pause, reset, edit and `pagehide`.
- Counted phrases are rendered at build time into a table (`scheduler-count.ts`), so the
  script ships no plural rules. A test compares the table with `countedFor`.
- The script imports its stylesheet, which Astro hoists to every experiment page (about
  1 KB compressed).

## tests

```text
tests/scheduler-sim.test.mjs ····· invariants, retries, backoff, timeouts, limits
tests/scheduler-copy.test.mjs ···· EN/PT parity, plurals, numbers, event wording
```
