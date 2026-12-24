# roll

a programmer's photo hobby, at [roll.raioviajante.com](https://roll.raioviajante.com).<br>
a static Astro site: no backend, no UI framework, no stored data.

## run it

```sh
pnpm --filter @raioviajante/roll dev
pnpm --filter @raioviajante/roll test
pnpm --filter @raioviajante/roll build
```

## add a photo

1. Export it and remove its metadata. A test fails on EXIF or XMP.
2. Save it as WebP, 1600px on the long side, in `src/photos/<slug>.webp`.
3. Add an entry to `src/data/photos.json` with the file's own width and height.

Smaller sizes, its page, the table, the notes, the counts and the sitemap follow.
The new photo takes its place in the seeded pile, so the ones after it may move.

## license

<pre>
photos, texts, preview image ····· <a href="src/photos/LICENSE">all rights reserved</a>
code ····························· <a href="../../LICENSE">MIT</a>
DM Mono, from its npm package ···· SIL Open Font License 1.1
</pre>

## read next

<pre>
<a href="AGENTS.md">AGENTS.md</a> ···· stack, design and content rules
</pre>
