# image compression lab (007)

a teaching bench for what quality, size and format do to an image file and to the picture.<br>
it is not a compression product, and it does not reproduce Mochifile's interface, branding or engine.

## provenance

Mochifile revision `f674bf1`, read for its image-engine notes:

- ADR 0016: jSquash codecs, so results match across browsers. Browsers' own encoders
  differ, and Safari cannot encode WebP.
- ADR 0017: size targeting is a search over quality and dimensions, because encoders
  cannot be asked for a size.

This lab does the opposite on purpose. It uses the **browser's own encoders** through a
canvas, so its numbers differ from Mochifile's and between browsers. Fidelity is
`runs here` for the measurements: real encodes, real bytes. The notes state it is not
Mochifile's engine.

## privacy

- The file is decoded in the tab with `createImageBitmap` and never sent anywhere.
  `src/lib/image-compression.ts` has no network code; a test checks for it.
- No object URL is created and nothing is offered for download. Lab's CSP allows only
  `img-src 'self'`, so previews are canvases instead of `blob:` images. A test asserts it.

## limits

```text
file ············· 20 MB (decimal)
types tried ······ JPEG, PNG, WebP, GIF, BMP
decoded image ···· 36 megapixels
previews ········· 2,000 px on the long side
header read ······ the first 256 KiB
```

- Rejections are named: empty, too large, not an image, unsupported type, cannot be
  decoded, too many pixels.
- The image size is read from the header before decoding. An image whose size is not
  there, such as a JPEG behind a huge metadata block, is refused.
- A GIF or WebP whose header declares a smaller canvas than its frames is bounded by the
  browser, not by this check.
- Encoded previews are decoded at preview size, not at output size.

## resources

- Bitmaps are closed when another image replaces them and on `pagehide`. A page restored
  from the back/forward cache starts clean, because it no longer holds its image.
- Encode canvases shrink to 0 × 0 after use.
- The only timer is a 150 ms debounce, cleared on `pagehide`.

## model

- `CompressionSession` takes an `Encoder` (probe, decode, encode), so the page and the
  Node tests drive the same code. A newer load or encode makes older ones stale and drops
  their results.
- Output bytes are `blob.size`, never an estimate.
- A browser answers with PNG when it cannot encode a format. `classifyEncoded` compares
  the returned type with the requested one, and the page says so.
- JPEG output is drawn on white, because JPEG has no alpha.
- Resizing uses the canvas' high-quality smoothing, at a percentage of the original size.
- **Measured:** file sizes and the saved fraction.
- **Theoretical:** the uncompressed RGBA size, and uncompressed bytes per encoded byte.
- The quality sweep is ten real encodes, at 10 to 100, for the current format and size. It
  stops if the image or settings change.
- The difference view compares both pictures at one preview size, amplified 8 times.

## tests

```text
tests/image-compression.test.mjs ········· files, sizes, encoding, cleanup, no network
tests/image-compression-copy.test.mjs ···· EN/PT parity, plurals, number formats
```
