# roll

roll.raioviajante.com, a programmer's photo hobby. Static Astro site: no
backend, no UI framework, no stored data.

```sh
pnpm --filter @raioviajante/roll dev
pnpm --filter @raioviajante/roll test
pnpm --filter @raioviajante/roll build
```

## Add a photo

1. Export it and remove its metadata. A test fails on EXIF or XMP.
2. Save it as WebP, 1600px on the long side, in `src/photos/<slug>.webp`.
3. Add an entry to `src/data/photos.json` with the file's own width and height.

Smaller sizes, its page, the table, the notes, the counts and the sitemap follow.
The new photo takes its place in the seeded pile, so the ones after it may move.

The photos, their texts and the preview image are all rights reserved
([license](src/photos/LICENSE)); the code is [MIT](../../LICENSE). The font, DM
Mono, comes from its npm package under the SIL Open Font License 1.1.
