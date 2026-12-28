# blocks

the soft blocks shared by dump, docs and lab: code, callouts, tables and friends.<br>
this is the maintained markup and behavior contract.

```
packages/design/styles/blocks.css ········· styles
packages/design/blocks/ ··················· markup and highlighting
packages/design/blocks/client.ts ·········· behavior
packages/design/components/blocks.tsx ····· React components
```

## appearance

- A code block is a soft surface: `#212121`, 10px corners, no border, no header bar.
- File name and language sit **above** the block, outside it (`.block__meta`).
- The copy button floats in the top-right corner and appears on hover or keyboard focus. It is
  always visible on touch screens and on file tabs.
- Copy, tabs and expand controls have a 44px minimum target.
- Code is `13.5px / 1.6`, padding `18px 20px`.
- Line numbers are **off by default**. Turn them on only when the post refers to specific lines.
- Callouts, tables, figures and file trees use the same soft language. Only "careful" and
  "warning" callouts have an outline ("deprecated" is dotted).
- 28px between prose and any block.

## markup contract

Every source line is one `<span class="line">` inside `<pre><code>`, with **no newline characters
between lines**: numbered and diff lines are flex rows, so newlines would add blank lines.

```html
<div class="block [block--numbered] [block--collapsible is-collapsed]">
  <div class="block__meta">
    <span class="block__file">path/file.py</span><span>python</span>
  </div>
  <div class="block__body">
    <button type="button" class="block__copy">copy</button>
    <pre><code><span class="line" data-n="1"><span>…tokens…</span></span>…</code></pre>
  </div>
</div>
```

| block                 | class                                                                                                  | notes                                                      |
| --------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| code                  | `.block`                                                                                               | meta row optional (omit for short snippets)                |
| numbered + highlights | `.block--numbered`, `.line.is-hl`, `data-n`                                                            | highlighted lines: band `--code-highlight`, bright number  |
| several files         | `.block--tabs`, `.block__tab[aria-selected]`, `[role=tabpanel]`                                        | tabs inside the surface                                    |
| terminal              | `.block--terminal`, `.term-prompt` `.term-cmd` `.term-out` `.term-ok`                                  | darker surface `#161616`; copy takes only `.term-cmd`      |
| diff                  | `.block--diff`, `.line.add`, `.line.del`, `.diff-count`                                                | +/− drawn by CSS                                           |
| annotated             | `.mark` in a line + `ol.block__notes`                                                                  | numbered markers, notes under the code                     |
| collapsed             | `.block--collapsible.is-collapsed` + `.block__more`                                                    | shows 6 lines; use for blocks over 20 lines                |
| callout               | `.callout` (+ `--important`, `--warning`, `--careful`, `--deprecated`, `--til`) with `.callout__label` | labels: Note, Important, Warning, Deprecated, TIL, Careful |
| quote                 | `blockquote` + `cite`, `.pull`                                                                         | pull quote is centered, 22px                               |
| figure                | `figure` + `figcaption`                                                                                | images get the 10px radius                                 |
| table                 | `.table-block > table`                                                                                 | rows only, caps headers                                    |
| file tree             | `.block` with `.tree-branch` `.tree-dir`                                                               |                                                            |
| footnotes             | `sup a` + `ol.footnotes`                                                                               |                                                            |

Syntax tokens are `.tok-keyword .tok-type .tok-function .tok-string .tok-number .tok-comment
.tok-punct`. Their colors are the `--syn-*` tokens.

## localization

Nothing is hard-coded in the markup builders. The words come from the `blocks` section of the
shared catalog (`packages/design/catalog-browser.ts`), one complete set per registry locale: `copy`,
`copy commands`, `copied`, `show all N lines`, `show less`, the `Files` tab list name, `file N` tab
labels, the highlighted-line meta (`lines 2–3`), callout labels, footnote list and back-reference
names, and the names of sideways-scrolling regions.

- `buildBlock(model, locale?)`, `buildCallout(kind, children, label?, locale?)` and the React
  `CodeBlock`, `Callout` and `Footnotes` take an optional `locale`. Without one they render English.
- `rehypeSoftBlocks({ locale })` builds the markup for that locale. Without the option it uses the
  document's frontmatter `locale` (`vfile.data.astro.frontmatter.locale` in Astro content
  collections, `vfile.data.matter.locale`, `vfile.data.locale`), then English.
- An unsupported value throws; nothing falls back silently.
- An explicit callout label (`:::til[Fun fact]`) is the author's text and is not translated.
- `attachBlocks` repaints any control still in the default language from the catalog selected by
  `<html lang>`, so a page built without a locale is right in the browser too. It rewrites only the
  default locale's own words as built, never author text.

## markdown and mdx

Use `remark-directive`, then `remarkSoftCallouts` and `rehypeSoftBlocks` from
`@raioviajante/design/blocks`. Fenced code, callouts, tables and footnotes become the markup above;
there is no second implementation. Shiki highlights code at build time with a custom theme
(`blocks/theme.ts`) mapped to the `--syn-*` tokens and rendered as `.tok-*` classes.

````md
```python title="sweep/classify.py"

```

```asm title="boot.asm" showLineNumbers {8-9}

```

```sh terminal
$ nasm -f bin boot.asm -o boot.bin
SeaBIOS …
```

```diff title="sweep/config.py"

```

```python title="rules.py" group="setup"

```

```toml title="sweep.toml" group="setup"

```

```asm note="Pads with zeros up to byte 510." note="The boot signature."
times 510 - ($ - $$) db 0 [!1]
dw 0xAA55 [!2]
```

```tree
project/
├─ src/
│  └─ main.asm
```

:::note
…
:::

:::til[Fun fact]
…
:::

:::careful
…
:::
````

Fence meta:

```
title="…" ············· file name above the block
label="…" ············· language label above the block (default: the fence language)
showLineNumbers ······· numbered lines (off by default)
{8-9,12} ·············· highlighted lines
terminal ·············· lines starting with "$ " are commands, the rest is output
group="…" ············· adjacent fences with the same group become file tabs
note="…" (repeat) ····· notes under the block; mark lines with a trailing [!n]
expanded ·············· opt out of auto-collapse
```

- A fence with language `diff` is a diff (`+`/`-` lines); `tree` is a file tree.
- Callout kinds: `note`, `important`, `warning`, `deprecated`, `til`, `careful`. A directive label
  replaces the default label.
- Blocks over 20 lines collapse automatically to 6.
- Outside Markdown (Astro pages, React), `highlightBlock()` returns a model and
  `<CodeBlock model={…} />`, `<Callout>`, `<TableBlock>`, `<Figure>` and `<Footnotes>` render the
  same markup.

## behavior

- **copy** takes the visible panel's lines; on terminals, only the commands. The label reads
  `copied` for 1.5s in the page's language, a polite `role="status"` region announces it, and the
  label comes back from the catalog.
- **tabs** switch `aria-selected` and the matching `hidden` panel. Arrow keys, Home and End move
  between tabs.
- **show all / show less** toggles `.is-collapsed` and updates the label and `aria-expanded`.

## regression checklist

- [ ] No code block on the app has a border or a header bar.
- [ ] Code line height is 1.6 and blocks have a 10px radius.
- [ ] File/language row sits above the block.
- [ ] Copy works for code, tabs and terminals (terminal copies commands only).
- [ ] Numbers only appear when requested; highlighted lines work.
- [ ] Callouts, quotes, tables, figures and footnotes match this contract.
- [ ] Wide code scrolls inside the block; the page never scrolls sideways on a phone.

The package's playground (`pnpm --filter @raioviajante/design playground`) shows the blocks
outside an app.
