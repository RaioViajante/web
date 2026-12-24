---
name: roll-photo
description: Add, replace or remove a photo on roll.raioviajante.com (apps/roll) - preparing the file without location or metadata, asking the owner for the title, note and story instead of inventing them, checking people and private details in the frame, updating photos.json and the tests that count photos, and looking at the result. Use when the owner hands over photos for roll, wants to change a photo's text, edit label or favorite, or someone asks for a photo to be taken down.
argument-hint: "[photo file or slug]"
---

# roll-photo

Design, code and content rules live in `apps/roll/AGENTS.md`; read it first. Git
and PR flow: `safe-pr`. This is only for the photos: a change to the pages, the
table or the design does not need it.

## 1. Look at the photo first

Open the original and look for what should not be published. Metadata removal
does not touch what is visible in the picture:

- **People.** If anyone is recognizable, ask the owner whether that person is
  fine with being published. Do not identify a stranger, and do not write that
  permission exists unless the owner said so. Without an explicit yes, do not
  publish the photo. For a child, ask about the parents' or guardians' permission.
- **Places and data.** House numbers, license plates, documents, screens, school
  or work badges, a view that gives away where someone lives. Point it out and
  let the owner decide: crop, another photo, or publish as it is.
- **Origin.** The terms say every photo is the owner's, and every photo page names
  one camera (`CAMERA` in `src/lib/site.ts`). If the photo came from someone else
  or from another camera, stop and say so.

## 2. Ask for the words

Only the owner knows them. Ask for everything missing in one message, per photo:

| Field      | What it is                                                                                                                                                |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`    | short, sentence case ("Before the storm"); also the alt text                                                                                              |
| `slug`     | from the title: lowercase, hyphens. It is the URL, so do not change it later                                                                              |
| `favorite` | `true` puts it in the home slideshow and makes it bigger on the table                                                                                     |
| `kind`     | `fav`: a favorite, cropped only. `try`: not a favorite. `style`: edited past a crop. `experiment`: a deliberate experiment. The last two may be favorites |
| `edit`     | what was really done: "crop", "sepia", "black and white", "duotone + grain"                                                                               |
| `note`     | one line, shown like a commit subject                                                                                                                     |
| `story`    | two to four short sentences: what worked, what did not, what was learned                                                                                  |

The owner may answer in Portuguese; the site is English only. Translate and tidy,
keep their meaning and their doubts, and show the final English text for approval
before committing. Voice: first person, plain, lowercase except names and "I",
honest about flaws. Never invent a place, a feeling, a date, a person or a lesson.
Read three entries in `src/data/photos.json` to match the tone.

## 3. Prepare the file

Keep the original outside the repository and never commit it: it may carry the
location, and the repository is public. Then, from the repository root:

```sh
node .claude/skills/roll-photo/scripts/prepare.mjs <original> <slug>
```

It turns the pixels upright, converts to sRGB, limits the long side to 1600px
and writes `apps/roll/src/photos/<slug>.webp` with no metadata, then prints the
width and height for the entry. It reads JPEG, PNG, WebP and, on macOS, HEIC. It
does not crop, filter or enlarge; edits are the owner's. Look at the file
it wrote: orientation, color, and a small source that will look soft.

## 4. Add the entry

- **Append to the end** of `src/data/photos.json`. The pile is seeded in order:
  appending leaves every other photo where it is, while inserting one moves all
  that follow it. The order is also the order of the arrows and the notes.
- The photo page, notes, table, counts and sitemap follow by themselves.
- Update what counts photos by hand, only as far as the new photo explains:
  - `e2e/roll.spec.ts`, for every photo: the number of sitemap pages; the arrow
    test, which wraps from the last photo to the first, so it must start on the
    new last one; and the number of Tab presses on the table (photos minus one),
    which does not fail but stops reaching every photo.
  - The same file, for a favorite: "favorite 1 of N", and the last favorite's URL
    in the home test. For any other photo: the number of `inert` links when the
    table shows only favorites.
  - the number of photos in `docs/architecture.md`, and in comments (search the
    repository for the old number).
- The table holds about 38 to 43 photos, depending on which are favorites, before
  one leaves it or cannot be centered; `tests/table.test.mjs` fails then. That is a layout decision for the owner, not
  a limit to raise quietly.

## 5. Replace, edit or remove

- **Replace:** `prepare.mjs <original> <slug> --replace`, then update `width`,
  `height` and `edit`.
- **Text or favorite only:** change the entry. `favorite` also changes the
  photo's size and height in the pile, so look at the table again, and it changes the favorite
  and `inert` counts above.
- **Remove:** delete the file and the entry, then fix the counts as above. The
  photos after it move, and the old URL answers 404. Several e2e tests open photos
  by slug; point them to another one.
- **Takedown request:** the privacy page promises removal within 7 days, with no
  explanation needed. Do it first and discuss later. Tell the owner that the file
  stays in the public Git history and in old deployments: erasing those is a
  separate decision for them, and history is never rewritten without an explicit
  request.

## 6. Verify

```sh
pnpm --filter @raioviajante/roll format:check
pnpm --filter @raioviajante/roll lint
pnpm --filter @raioviajante/roll typecheck
pnpm --filter @raioviajante/roll test
pnpm --filter @raioviajante/roll build
```

`test` fails if a file still has EXIF or XMP, if its size does not match the entry,
or if a file or entry has no pair. Then run `e2e/roll.spec.ts` through
`pnpm browser:check` (it needs every app built).

Look at your own build, at 1440 and 390, on the four places the photo appears:
its page, the table (is it hidden, or does it cover a face or a favorite?), the
notes, and the home if it is a favorite.

## 7. Report

Say which photos changed, the final English text of each, what the owner
confirmed about people in the frame, which counts were updated, and the checks
that ran. Leave unknown facts out and list them.
