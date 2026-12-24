# root design

what root adds to the shared design system, and the exceptions approved for it.<br>
the visual reference is [bero.land](https://bero.land); the character and content are original to
RaioViajante.

A charcoal canvas, restrained monospaced type, numbered navigation and sections, dotted leader rows,
generous whitespace and a small centered footer. All of it comes from `@raioviajante/design`; the
rules are in [design-system.md](../../../docs/design-system.md).

## what root owns

```
components/RootShell.tsx ········ configures the shared Shell with root's pages and search
components/PreviewRow.tsx ······· hover descriptions on home rows
components/projects/ ············ projects pages, sketches and cases
components/GalleryBoard.tsx ····· the gallery board
app/globals.css ················· root's own pieces and the next/font binding
lib/seo.ts ······················ every page's title and description
lib/links.ts ···················· profiles, GitHub, the video-code organization, email
lib/setup.ts ···················· the gear list
```

- Internal links use `next/link` without prefetching.
- `lib/seo.ts` feeds page metadata, the social cards under `/og/` and `sitemap.xml`.
- Artwork is not stored in the app: it comes from `packages/design/assets`. Only the generated icons
  are copied here. The home avatar and the favicon come from the owner's art collection.
- Gallery styles are scoped to its route.
- The local `reference/` directory holds the design handoffs (`raioviajante-projects`, `new`,
  `stucco-demo`). It is untracked; its runtime and prototype source are not production dependencies.

## home and navigation

- The primary navigation has index, about, projects, contact, gallery, this site and search. Setup is
  linked from home, under "Other links" after "Latest writing".
- "Latest writing" reads dump's RSS feed ([architecture.md](architecture.md#latest-writing)).
- Linked rows are clickable across their full width. Primary links reveal their descriptions after
  400 ms of pointer hover, or immediately on keyboard focus.
- The avatar's ten-frame illustration loops every three seconds after the frames have loaded, and
  flips on click with its own two-part sound. Reduced motion keeps the centered portrait still and
  disables the flip.
- Sound is off until the visitor enables it.
- Setup's list is based on the owner's supplied model names. An item with an owner-supplied affiliate
  link shows it with `rel="sponsored"` below the affiliate disclosure; the others say no trusted link
  is available.
- The footer's email and CNPJ were supplied by the owner.

### external links

- On every page, in both languages, a link that leaves the four sites (profiles, affiliate links,
  project actions, GitHub, the ANPD guide) opens in a new tab and says so to assistive technology.
- The email and the four sites stay in the tab. So does roll, from the shared footer.
- One exception: the "New tab" button of a case's demo layer opens its static demo (`/work/stucco/`,
  `/work/quadra/`, `/work/order-up/`) in a new tab by design, and says so.

## projects

Implements the approved Claude Design handoffs. Where the second differs, the facts verified for the
first are kept.

```
lib/projects.ts ················· facts and English copy
ptProjectsCopy in lib/pt.ts ····· Portuguese copy, typed by the same ProjectsCopy
```

The copy includes every word drawn inside the sketches.

- **Cards.** Home (00.1) and `/projects` share one compact card: the project's small sketch in a 16:10
  frame with its status over the art, top right, on the page's gray; then icon, name, kind, short
  description and where to see it. The cards stand in two columns, the second a step lower; one column
  on phones.
- **Home (00.1).** The four featured projects (Mochifile, Ordelis, Refrain, Orbit), then "All projects,
  including client work" to `/projects`.
- **`/projects`.** "02. My projects" has the same four and a "Show 4 more projects" button
  (`aria-expanded`) that shows yanawa, Sweep, Hum and Morrowferry in place and becomes "Show fewer
  projects". Without JavaScript they stay hidden and "View all projects" lists every one. Then
  "02.1 Cases": Stucco., Quadra and Order Up!, each card a browser and a phone showing its demo.
- **`/projects/all`.** All eight projects as smaller tiles in the same stepped columns, filtered by
  kind (all, tools, music, systems, languages, games, gardens) with pressed-state buttons and a polite
  count. The step follows the tiles that are shown. Without JavaScript every tile stays visible. The
  sidebar keeps "projects" current (`navigationParent` in `lib/routes.ts`).

### honesty

- Status is a word with a solid (usable) or dashed (still being built) mark.
- Example numbers are labelled.
- Orbit is described as not scheduling or running anything yet. Ordelis and Hum sketches say they show
  a planned workflow or interface.
- Refrain links to its own site.
- Morrowferry has a private repository, which is never linked; it says "no public link yet".

### artwork

- Project icons are 128-pixel derivatives in `packages/design/assets/projects/`, made by
  `pnpm --filter @raioviajante/design project-icons`. Refrain's is the garden's own icon.
- Sweep and Hum have no logo yet: their icon slot shows their initial on a square in their sketch
  colors (`.pj-letter`, CSS only). Replace it when a logo is approved.
- Sketches are drawn in code: HTML/CSS, SVG and a token-colored pixel scene for Morrowferry. Their
  colors are tokens in `packages/design/styles/project-art.css`, loaded only by these pages.
- The page chrome stays gray. The sketches have no gradients, glows or shadows, except Refrain's.

### refrain's art

Refrain is a digital garden, tended slowly, not a music journal (it began as one), and its card dresses
as the site (`components/projects/RefrainArt.tsx`).

- Dotted paper, the name and "a digital garden, tended slowly" in Verdana, dry vines along the top and
  a bare tree on a ground that fades in.
- Verdana is the site's own typeface and a system one, so the art loads no font file and falls back to
  DejaVu Sans or Geneva.
- Frames wider than 460px also show the garden's marks for how grown a page is. The catalog shows a
  lower version.
- The tree and vines are derived by `pnpm --filter @raioviajante/design refrain-art`; the rest is CSS
  and SVG.
- While the card is hovered or focused the wind moves them and blows a few leaves across. At rest there
  are no leaves in the air, and under reduced motion nothing moves.

### delivery and motion

- No server-rendered `style` attributes: the CSP blocks them. Timings and positions are classes in
  `cards.css`, `pages.css`, `minis.css`, `catalog-minis.css` and `refrain-art.css`.
- Home loads only the cards and their sketches; only `/projects` loads the cases' art and the "show
  more" script.
- Looping animations play only while a card is hovered or has focus, and otherwise rest on a complete
  frame (WCAG 2.2.2). Everything stops under reduced motion.

## cases

Stucco. (client work), Quadra (academic project) and Order Up! (own product). They share the facts, the
tour (`CaseTour.tsx`), the demo layer (`CaseDemo.tsx`), the numbered sections and the way back. Quadra
and Order Up! are told with brand boards and share their whole page (`BoardCase.tsx`,
`board-case.css`, copy typed by `BoardCaseCopy` in `lib/case.ts`): each adds only its copy, images,
demo and colors.

| case      | copy                               | demo              | images                                                |
| --------- | ---------------------------------- | ----------------- | ----------------------------------------------------- |
| Stucco.   | `lib/stucco.ts`, `ptStuccoCopy`    | `/work/stucco/`   | `stucco-art <kit>`, `@raioviajante/design/stucco`     |
| Quadra    | `lib/quadra.ts`, `ptQuadraCopy`    | `/work/quadra/`   | `quadra-art <handoff>`, `@raioviajante/design/quadra` |
| Order Up! | `lib/order-up.ts`, `ptOrderUpCopy` | `/work/order-up/` | `order-up-art <kit>`, `@raioviajante/design/order-up` |

The scripts derive images from local, untracked kits into
`packages/design/assets/projects/<case>/`. Each case has its own import, so other pages never bundle
its images.

### exceptions to the visual rules

They apply to every case, only inside its approved design:

- The frames of the tour, the card art, the brand art and the demo layer have shadows.
- The card art has a photo scrim that repeats the demo's, and may use the brand's own typeface.
- The demo layer's backdrop is blurred, as the gallery's is.
- The card slideshow starts on its own once in view, unlike the other cards' loops.

### cards

- A code-drawn browser and phone (`stucco-art.css`). The art is decorative and keeps the demo's own
  English in both languages.
- The slideshow rests on its first frame until 45% of the art is in view, pauses on hover or keyboard
  focus and stays still under reduced motion.
- The only link goes to the case, as a full navigation
  ([architecture.md](../../../docs/architecture.md#roots-cases)).

### demo layer

- A native modal dialog, portaled to the body so the page motion's transforms cannot affect it. The
  frame grows from the tour or the button by FLIP.
- Esc also works from inside the demo, since it is same-origin. When the demo uses Esc itself, the
  layer stays open: Quadra marks the key handled (a dialog, a drawer, a popover, its search results,
  its menu), and Stucco.'s open menu is matched by `escapeGuard`.
- Demos are static files. `next.config.ts` sends their headers and `proxy.ts` skips their files. The
  bare path redirects to `index.html`, because the demo's relative paths need a URL inside its folder.
- `/work/quadra/*` and `/work/order-up/*` have `style-src-attr 'unsafe-inline'`, because their templates
  write `style` attributes. Their scripts stay as strict as everywhere else
  ([security-headers.md](../../../docs/security-headers.md)).

### stucco. (client work)

- Implements the approved prototype. The owner's Portuguese copy is the original.
- The card repeats the demo's hero and rests on photo 01. It is the one place Barlow appears on Root,
  loaded from the demo's file.
- The demo has no inline styles or scripts, so it runs under the same CSP without a nonce.

### quadra (academic project)

- The events and space-booking system Bryan made with Rafael for a university, reimagined as the
  fictional Quadra.
- The institution is never named. The demo's people, groups and numbers are invented. The case keeps
  the original system and the portfolio concepts apart.
- The credit links Rafael's LinkedIn profile, in a new tab.
- The card shows the demo's screens on the brand's court-blue background.
- The demo is the handoff's front-end build, about 20 screens, unchanged except where the site's rules
  require:
  - its two typefaces (Schibsted Grotesk and Geist Mono, OFL) are served from its own folder instead of
    Google Fonts;
  - its icon and its selects' arrow are files instead of `data:` URLs (`img-src 'self'`);
  - its state lives in page memory instead of `localStorage`, so a reload starts over and nothing is
    stored. The case and the demo say so.

### order up! (own product)

- The restaurant ordering product Bryan designed and built, in operation since 2025, redesigned under
  the fictional Order Up! identity for a US market.
- The original product's name is never used. Lou & Dot's and Paloma are fictional; every price, order
  and guest is sample data. The case keeps the original product and the case's concepts apart.
- The engineering rows are the product's real stack, as the owner confirmed.
- The kit's brand files are named against their pictures (the red cover is `03-flow.png`); the script
  maps them by picture.
- The card shows the kit's four desktop screens and four guest screens, on the brand's order red.
- The demo is the kit's front-end build, about 20 views, unchanged except where the site's rules
  require:
  - its CSS and scripts are files instead of inline blocks;
  - its three inline `onsubmit` handlers are `data-go` routes handled by one listener in `js/main.js`;
  - its four check marks are SVG files instead of `data:` URLs;
  - its four typefaces (Rubik, Shrikhand, Bagel Fat One and Alfa Slab One, OFL) are served from its own
    folder instead of Google Fonts;
  - after CodeQL's review, its view dispatch calls only the views it defines and its names escape every
    ampersand, not only the first.
- The food is Microsoft Fluent Emoji (MIT, `img/LICENSE`). It keeps its state in page memory and stores
  nothing.

A block at the end of the demo's stylesheet keeps every section whole at every size while keeping the
kit's look; its comment has the full list. The main changes:

```
any size ··········· rows and tables scroll when they do not fit
short screens ······ page cards no longer shrink
761 to 1179px ······ the restaurant panel's detail panel moves below the page
up to 1340px ······· the guest view switcher sits at the bottom, off the storefront
narrow columns ····· the order board takes two columns
stacked steps ······ the site's step art follows each step's words
site ··············· the two storefront phones show whole
phones ············· the kitchen preview shows its first two tickets, legible
```

As the kit does on phones, some side parts hide on mid-size screens: the menu's category list (up to
1366px) and category column (under 960px), the settings' section list and the site's header links
(under 960px), and the "printer online" pill (761 to 1179px).

## gallery

RaioViajante's sixteen drawings behind one sticker. `lib/gallery.ts` holds the artwork,
`components/GalleryBoard.tsx` the interaction, `lib/gallery-pop.ts` the pop and
`app/gallery/gallery.css` the styles. No game artwork is included.

### the cover

- The page opens on the Work of Art sticker alone, gently floating, with a small muted hint below.
- Activating its keyboard-accessible button peels it off the page (`gallery-cover-peel`: pressed, lifted
  with a tilt, flicked away shrinking while the hint fades) with the `gallery-spread` voice. Then the
  sticker is gone for the visit, and the drawings take its place and the focus (a labelled region).
- The cover keeps the shared hover voice but is marked `data-sound-on="hover"`: `GalleryBoard` plays its
  one activation voice by hand. The pop below is the only other manual sound.
- Under reduced motion the sticker leaves at once with the plain `gallery` click. Without JavaScript the
  drawings are simply there and the sticker is not shown.

### the drawings

- A responsive overlapping collage on a 12-column grid, placed in reading order so keyboard order
  follows the layout.
- Each piece pops in once as it scrolls into view, with the shared `gallery` voice; the first ones pop
  where the sticker was.
- Only that script hides a piece, so without JavaScript, in print and under reduced motion the artwork
  stays visible. Reduced motion also drops the sound.

### the dialog

- A native modal with the title, its place in the sixteen, unboxed ←/→ controls named Previous artwork /
  Next artwork, arrow-key navigation that wraps, Escape and focus restoration.
- It keeps keyboard focus inside, makes the background inert and locks page scrolling.
- Each drawing downloads as its full-size WebP.

### removed by the owner's decision

The Branding sticker sheet, the avatar frames, the profile pictures, the section navigation and the ZIP
download are not on the page. Their files stay in the shared package. Contact draws its stickers from
the sheet's preview, regenerated with
`pnpm --filter @raioviajante/design exec node scripts/gallery-art.mjs`. The full sheet, the avatar-frame
sheet and the profile pictures are unused for now.

## about

`components/AboutPage.tsx`, with copy in `lib/about.ts` and `ptAbout`.

- The shared flipping avatar above the title, at 96px, then Bryan's own words: who he is, what he does,
  three Dump posts about learning, the four places, "Right now", his tools as plain pills, a link to
  Setup and life away from the screen.
- The posts use real titles and paths in each language. The handoff's other two posts do not exist on
  Dump and are left out.
- "Right now" takes each project's status from the projects copy, so it never disagrees with the cards.
- It ends with the one invitation card on Root, to Contact.
- On phones each leader row becomes name over note.

## contact

`components/ContactPage.tsx` and `ContactMail.tsx`, with copy in `lib/contact.ts` and `ptContact`.

- Opens with the "Hi!" sticker, its typed title and "Open to new projects" as a word with a gray mark.
- **Email card.** Writes an email, copies the address and offers seven subjects as pressed buttons that
  fill the email's subject line and change a polite hint. Root allows clipboard-write for the copy; the
  result is announced, and a failure says the address instead.
- **Below it.** Six things he is up for, a guide to pitching with an example and three steps, four
  messages that are not work (each card an email with its subject), five profiles from `lib/links.ts`,
  Dump's feed and the four places.
- **Phones.** A "Write to me" button stays at the bottom once the card has scrolled past
  (`IntersectionObserver`); it is hidden and out of the tab order until then.
- **Stickers.** "Hi!", the thumbs-up that appears on copy and the one peeking with a cat are cells of the
  gallery's sheet, decorative and without shadows. The cards carry no glyph icons, by the design rules.

## this site

Describes the root app and the four sites, and links the public source repository.

## read next

<pre>
<a href="../../../docs/design-system.md">design-system.md</a> ····· tokens, structure, sound, motion
<a href="architecture.md">architecture.md</a> ······ routes, rendering, Portuguese
<a href="../AGENTS.md">AGENTS.md</a> ············ what else to avoid here
</pre>
