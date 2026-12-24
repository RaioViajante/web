# tiny language playground (006)

a teaching tokenizer, parser and interpreter for a small subset of yanawa's design notes.<br>
**it is not the yanawa compiler.**

## provenance

yanawa is in its language-design phase and has no verified compiler, so nothing here
reuses one. The page and the record say so. Fidelity is `simulated`.

Pinned to yanawa revision `7fd082e`:

- `docs/syntax.md`: `let`, `const`, `fn` with typed parameters and `->`, `if`/`elif`/`else`,
  `while`, `for` over `a..b`, `and`/`or`/`not`, string interpolation `"{name}"`, `//`
  comments and indentation blocks.
- `docs/compiler-architecture.md`: tokens, `INDENT`/`DEDENT`, diagnostics that name the
  unexpected input, and parser recovery at newlines and dedents. The diagnostic for
  `fn greet(name str):` follows the notes' own example.

**Left out:** structs, enums, traits, nullable types, arrays, switch, floats, imports,
errors as values and static type checking. The annotations `int`, `str` and `bool` are
checked when the program runs.

**Chosen here**, because the notes leave them open, and listed on the page: the end of
`a..b` is excluded, integer division truncates, and only spaces indent (a tab is a
diagnostic).

## pipeline

In `src/lib/tiny-language.ts`:

1. `tokenize` works line by line. Indentation levels become `indent`/`dedent` tokens.
2. `parse` is recursive descent. An error is recorded, the broken line and the block
   indented under it are skipped, and parsing continues, so later errors and later good
   lines are still reported.
3. `execute` walks the AST. Values are JavaScript numbers, strings and booleans held in
   `Map` scopes, so names such as `constructor` or `__proto__` are ordinary undefined
   names.

The source is never passed to `eval`, `Function`, `import()` or any JavaScript evaluator;
a test searches the module for them.

## limits

Hitting one (`LIMITS`) is a diagnostic, never a hang or a stack overflow:

```text
source ··········· 4,000 characters, 200 lines
tokens ··········· 3,000
nesting ·········· 24, blocks and expressions together
indentation ······ 12 levels
diagnostics ······ 12 from the parser, 50 in all
interpolation ···· 200 characters inside the braces
evaluation ······· 20,000 steps
calls ············ 30 nested
output ··········· 100 lines, 4,000 characters
strings ·········· 1,000 characters
integers ········· JavaScript's safe range
trace ············ the first 200 events
```

## page

- Diagnostics carry a code and arguments. `tiny-language-view.ts` words them from the
  locale's catalog, with the source line and a caret underline. Parser contexts and token
  descriptions are keys, not English text.
- Editing re-analyzes after 250 ms. Running, stepping and the three stages (tokens, tree,
  run) are explicit buttons.
- Output is revealed by trace event, so `step` shows what a statement produced.
- Plurals use the build-time `oneCountsFor` / `pickForm` pair, so the script ships no
  plural rules.

## tests

```text
tests/tiny-language.test.mjs ········· tokens, AST, errors, recovery, limits, no eval
tests/tiny-language-copy.test.mjs ···· EN/PT parity, diagnostics, examples, plurals
```
