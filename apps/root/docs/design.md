# Design

The root site is the first implementation of the editorial RaioViajante design.
Its visual reference is bero.land: a charcoal canvas, restrained monospaced
typography, numbered navigation and sections, dotted leader rows, generous
whitespace, and a small centered footer. The character illustration and content
are original to RaioViajante.

Root uses the shared design system in `@raioviajante/design`. `app/layout.tsx`
imports `@raioviajante/design/styles.css` and renders the shared `<Behavior />`
script once. Each page renders `components/RootShell.tsx`, which configures the
shared `Shell` (sidebar, sound toggle, 740px column, footer) with root's pages
and the search menu item. Page parts (`IndexHeader`, `PageHeader`, `Section`,
`LeaderRow`), the `Quote` block, `LegalPage` and `NotFoundPage` also come from
the package. Internal links use `next/link` for client-side navigation, without
prefetching. `lib/seo.ts` lists every page's title and description; it feeds
page metadata, the social cards under `/og/`, `sitemap.xml` and `robots.txt`.

Root keeps only what is its own, in `app/globals.css` and `components/`: the
avatar flip (`AvatarCoin`), the hover descriptions on home rows (`PreviewRow`),
the projects pages and their sketches, the gallery board, and the font binding
for `next/font`.
Artwork is not stored in the app: the avatar frames, the gallery images and the
"work of art" sticker come from `packages/design/assets`. Gallery styles are scoped to its route; the shared shell keeps its existing geometry.

Root has routes for home, about, projects, all projects, the Stucco., Quadra and Order Up! cases, contact, gallery, this site, setup,
search, privacy, and terms of use, and a 404 page (`app/not-found.tsx`) built on
the shared template. The primary navigation contains the local content
routes except Setup,
which is linked from the home page. The footer links to the four independently
deployed sites and to roll. The home page shows recent dump posts from its public RSS feed;
the feed is eligible for revalidation after 60 seconds. A known-post fallback
keeps the section populated if the feed is unavailable. The footer contains the
supplied public email. Its CNPJ
line shows the CNPJ supplied by the user. The footer links to the root site's
privacy policy and terms of use.

Typography is the shared token scale (Noto Sans Mono, 16.5px body, 1.82 line
height, 740px column), taken from root's earlier values. Primary links comes from
`lib/links.ts`: the user's social and interest profiles, GitHub, the video-code
organization and the public email. Setup has a real route and a typed
gear list (`lib/setup.ts`) based on the user's supplied model names. An item
with an owner-supplied affiliate link shows it with `rel="sponsored"` below the
affiliate disclosure; the others say no trusted link is available.
The home page links to Setup under "Other links" after "Latest writing".
Linked rows are clickable across their full width. Primary links and project
rows on the home page reveal their descriptions after 400 ms of pointer hover,
or immediately on keyboard focus. On every page, in both languages, a link
that leaves the four sites (profiles, Setup's affiliate links, project
actions, GitHub, the ANPD guide) opens in a new tab and says so to assistive
technology; the email and every RaioViajante destination stay in the tab.
The one exception is a case's demo layer, whose "New tab" button opens
its static demo (`/work/stucco/`, `/work/quadra/`, `/work/order-up/`) in a new tab by design, and says so. The avatar flips on click
with a separate two-part flip sound.
Its ten-frame illustration loops every three seconds after the frames have
loaded. Reduced motion keeps the centered portrait still and disables the flip.
Sound is off until enabled by the visitor; the shared preference is the
`rv-sound` cookie on `.raioviajante.com`.
Its text toggle sits alone at the top of the reading column.

### Projects

The projects area implements the approved Claude Design handoffs
(`reference/raioviajante-projects.zip` and its successor in `reference/new/`,
both local and untracked) inside the shared shell, with the project facts
verified for the first one kept where the second differs. Facts and English copy live in `lib/projects.ts`; Portuguese copy in
`ptProjectsCopy` (`lib/pt.ts`), typed by the same `ProjectsCopy`, including every
word drawn inside the sketches. Components are in `components/projects/`.

- **Cards.** Home (00.1) and `/projects` share one compact card: the
  project's small sketch in a 16:10 frame with its status over the art, top
  right, on the page's gray; then icon, name, kind, the short description
  and where to see it (the docs, the lab experiment, the site or
  the repository; "no public link yet" for Morrowferry). The cards stand in
  two columns, the second a step lower; one column on phones.
- **Home (00.1).** The four featured projects (Mochifile, Ordelis, Refrain,
  Orbit), then "All projects, including client work" to `/projects`.
- **`/projects`.** "02. My projects": the same four, and a "Show 4 more
  projects" button (`aria-expanded`) that shows yanawa, Sweep, Hum and
  Morrowferry in place and becomes "Show fewer projects". Without
  JavaScript they stay hidden and "View all projects" lists every one. The
  earlier interactive sketches (Mochifile's tabs, Ordelis's approval, the
  Orbit simulation, the Refrain record) were retired with this design.
  Then "02.1 Cases": Stucco. (client work), Quadra (an academic
  project) and Order Up! (an own product), each card a browser and a phone
  showing its demo.
- **`/projects/all`.** All eight projects as smaller tiles in the same two
  stepped columns, filtered by kind (all, tools, music, systems, languages,
  games, gardens) with pressed-state buttons and a polite count; the step follows the
  tiles that are shown. Without JavaScript every tile stays visible. The sidebar
  keeps "projects" current (`navigationParent` in `lib/routes.ts`).
- **Honesty.** Status is a word with a solid (usable) or dashed (still being
  built) mark. Example numbers are labelled; Orbit is described as not
  scheduling or running anything yet; Ordelis and Hum sketches say they show a
  planned workflow or interface. Refrain links to its own site.
  Morrowferry has a private repository, which is never linked; it says "no public link yet".
- **Artwork.** The project icons are 128-pixel derivatives in
  `packages/design/assets/projects/`
  (`pnpm --filter @raioviajante/design project-icons`); Refrain's is the
  garden's own icon. Sweep and Hum have no
  logo yet, so their icon slot shows their initial on a square in their sketch
  colors (`.pj-letter`, CSS only); replace it when a logo is approved. The sketches are drawn
  in code: HTML/CSS, SVG and a token-colored pixel scene for Morrowferry.
  Their colors are the project-artwork tokens in
  `packages/design/styles/project-art.css`, loaded only by these pages; the
  page chrome stays gray, and there are no gradients, glows or shadows,
  except in Refrain's.
- **Refrain's art.** Refrain is a digital garden, tended slowly, not a music
  journal (it began as one), and its card dresses as the site: dotted
  paper, the name and "a digital garden, tended slowly" in Verdana, dry vines
  along the top and a bare tree on its ground
  (`components/projects/RefrainArt.tsx`). Verdana is the site's own typeface
  and a system one, so the art loads no font file and falls back to DejaVu
  Sans or Geneva. Frames wider than 460px also show the garden's marks for
  how grown a page is; the catalog shows a lower version. The tree and the
  vines are derived by `pnpm --filter @raioviajante/design refrain-art`; the
  rest is CSS and SVG. While the card is hovered or focused the wind moves
  them and blows a few leaves across; at rest there are no leaves in the air,
  and under reduced motion nothing moves.
- **Delivery.** No server-rendered `style` attributes (the CSP blocks them):
  timings and positions are classes in `cards.css`, `pages.css`, `minis.css`,
  `catalog-minis.css` and `refrain-art.css`. The home page loads the cards
  and the sketches; only `/projects` loads the cases' art and the "show more"
  script.
- **Motion.** Looping animations play only while a card is hovered or has
  focus, and otherwise rest on a complete frame (WCAG 2.2.2). Everything
  stops under reduced motion.

### Cases: Stucco., Quadra and Order Up!

The cases share their page's parts: the facts, the tour
(`components/projects/CaseTour.tsx`), the demo layer (`CaseDemo.tsx`), the
numbered sections and the way back. Quadra and Order Up! are told with brand
boards and share their whole page (`BoardCase.tsx`, `board-case.css`, copy
typed by `BoardCaseCopy` in `lib/case.ts`); each case's file adds only its
copy, images, demo and colors. Their cards share the browser and phone of
`stucco-art.css`.

#### Stucco. (client work)

`/projects/stucco` and its Portuguese counterpart tell the case, implementing
the approved prototype (`reference/stucco-demo/`, local and untracked). The
copy is in `lib/stucco.ts` and `ptStuccoCopy` (`lib/pt.ts`), where the owner's
Portuguese is the original. Images are derived from the kit by
`pnpm --filter @raioviajante/design stucco-art <kit>` into
`packages/design/assets/projects/stucco/`, and imported from the generated
`@raioviajante/design/stucco`, so other pages never bundle them.

- **Card.** A code-drawn browser and phone repeat the demo's hero. The art is
  decorative, keeps the demo's own English in both languages, and is the one
  place Barlow appears on Root, loaded from the demo's file. It rests on photo
  01 until 45% of it is in view, pauses on hover or keyboard focus and stays
  still under reduced motion. By the approved design it runs on its own once in
  view, unlike the other cards' loops, which play only on hover or focus. Its
  only link goes to the case, as a full navigation (see
  `docs/architecture.md`).
- **Demo layer.** A native modal dialog, portaled to the body so the page
  motion's transforms cannot affect it. The frame grows from the tour or the
  button by FLIP. Esc also works from inside the demo, since it is same-origin.
- **`/work/stucco/`.** The demo is static and has no inline styles or scripts,
  so it runs under the same CSP without a nonce; `next.config.ts` sends its
  headers and `proxy.ts` skips its files. The bare path redirects to
  `index.html` because the demo's relative paths need a URL inside its folder.
- **Exceptions to the visual rules.** They apply to every case, only
  inside its approved design. Here the frames of the tour, the card art, the
  brand art and the demo layer have shadows, the card art has a photo scrim
  that repeats the demo's, and the layer's backdrop is blurred, as the
  gallery's is.

#### Quadra (academic project)

`/projects/quadra` and its Portuguese counterpart tell the events and
space-booking system Bryan made with Rafael for a university, reimagined as
the fictional Quadra (copy in `lib/quadra.ts` and `ptQuadraCopy`). The
institution is never named; the demo's people, groups and numbers are
invented, and the case keeps the original system and the portfolio concepts
apart. The credit links Rafael's LinkedIn profile, in a new tab. Images are
derived from the handoff by
`pnpm --filter @raioviajante/design quadra-art <handoff>` into
`packages/design/assets/projects/quadra/` and imported from the generated
`@raioviajante/design/quadra`.

- **Card.** The demo's screens in the browser and the phone, on the brand's
  court-blue background, with the same slideshow rules as Stucco.'s.
- **`/work/quadra/`.** The demo is the handoff's front-end build, about 20
  screens, unchanged except where the site's rules require: its two
  typefaces (Schibsted Grotesk and Geist Mono, OFL) are served from its own
  folder instead of Google Fonts, its icon and its selects' arrow are files
  instead of `data:` URLs (`img-src 'self'`), and its state lives in the page's memory instead of `localStorage`,
  so a reload starts over and nothing is stored (the case and the demo say
  so). Its templates write `style` attributes, so `/work/quadra/*` (and, for the
  same reason, `/work/order-up/*`) has `style-src-attr 'unsafe-inline'`; its scripts stay as strict as everywhere
  else (`docs/security-headers.md`). When the demo uses Esc itself (a dialog,
  a drawer, a popover, its search results, its menu) it marks the key handled, and the demo
  layer stays open.

#### Order Up! (own product)

`/projects/order-up` and its Portuguese counterpart tell the restaurant
ordering product Bryan designed and built, in operation since 2025,
redesigned under the fictional Order Up! identity for a US market (copy in
`lib/order-up.ts` and `ptOrderUpCopy`). The original product's name is never
used; Lou & Dot's and Paloma are fictional, every price, order and guest is
sample data, and the case keeps the original product and the case's concepts
apart. The engineering rows are the product's real stack, as the owner
confirmed. Images are derived from the owner's kit (`order-up/`, local and
untracked) by `pnpm --filter @raioviajante/design order-up-art <kit>` into
`packages/design/assets/projects/order-up/` and imported from the generated
`@raioviajante/design/order-up`. The kit's brand files are named against
their pictures (the red cover is `03-flow.png`); the script maps them by
picture.

- **Card.** The kit's four desktop screens in the browser and four guest
  screens in the phone, on the brand's order red, with the same slideshow
  rules as Stucco.'s.
- **`/work/order-up/`.** The demo is the kit's front-end build, about 20
  views, unchanged except where the site's rules require: its CSS and scripts
  are files instead of inline blocks, its three inline `onsubmit` handlers
  are `data-go` routes handled by one listener in `js/main.js`, its four
  check marks are SVG files instead of `data:` URLs, and its four typefaces
  (Rubik, Shrikhand, Bagel Fat One and Alfa Slab One, OFL) are served from
  its own folder instead of Google Fonts. After CodeQL's review, its view dispatch calls
  only the views it defines and its names escape every ampersand, not the
  first. The food is Microsoft Fluent Emoji
  (MIT, `img/LICENSE`). It keeps its state in page memory and stores nothing.
  A short block at the end of its stylesheet keeps every section whole at
  every size while keeping the kit's look (the full list is in its
  comment). Rows and tables scroll when they do not fit, page cards no
  longer shrink on short screens, the restaurant panel's detail panel moves
  below the page from 761 to 1179px, the order board takes two columns
  where its columns would be too narrow, and the guest screens' view
  switcher sits at the bottom up to 1340px instead of over the storefront.
  As the kit does on phones, some side parts hide on mid-size screens: the
  menu's category list (up to 1366px) and category column (under 960px),
  the settings' section list and the site's header links (under 960px),
  and the "printer online" pill (761 to 1179px). On the site the two
  storefront phones show whole, the steps' art follows each step's words
  where the steps stack, and on phones the kitchen preview shows its first
  two tickets, legible.

### Gallery

The gallery is RaioViajante's sixteen drawings behind one sticker. The page
opens on the Work of Art sticker alone, gently floating, with a small muted
hint below it. Activating its keyboard-accessible button peels the sticker
off the page (`gallery-cover-peel`: it is pressed, lifts with a tilt and is
flicked away, shrinking, while the hint fades) with the `gallery-spread`
voice; once that animation ends the sticker is gone for the visit and the
drawings take its place and the focus (a labelled region). The cover keeps
the shared hover voice but is marked `data-sound-on="hover"`: `GalleryBoard`
plays its one activation voice by hand, and the pop below is the only other
manual sound dispatch. Under reduced motion the sticker leaves at once with
the plain `gallery` click; without JavaScript the drawings are simply there
and the sticker is not shown. The Branding sticker sheet, the avatar frames,
the profile pictures, the section navigation and the ZIP download were
removed from the page by the owner's decision. Their files stay in the
shared design package: Contact draws its stickers from the sheet's preview
(regenerate it with
`pnpm --filter @raioviajante/design exec node scripts/gallery-art.mjs`); the
full sheet, the avatar-frame sheet and the profile pictures are unused for
now.

The drawings form a responsive overlapping collage on a 12-column grid,
placed in reading order so keyboard order follows the layout. Each piece
pops in once as it scrolls into view, with the shared `gallery` voice
(`lib/gallery-pop.ts`); the first ones pop where the sticker was. Only that
script hides a piece, so without JavaScript, in print and under reduced
motion the artwork stays visible, and reduced motion also drops the sound.
The artwork model lives in `lib/gallery.ts`, the client interaction in
`components/GalleryBoard.tsx`, and the route styles in
`app/gallery/gallery.css`.

Selecting a piece opens a native modal dialog with its title, its place in
the sixteen, unboxed ←/→ controls named Previous artwork / Next artwork,
arrow-key navigation that wraps, Escape, and focus restoration. The dialog
keeps keyboard focus inside, makes the background inert, and locks page
scrolling. Each drawing downloads as its full-size WebP. No game artwork is
included.

The homepage avatar and favicon also come from the user's
art collection. The supplied favicon PNG is
the source for the multi-size `app/favicon.ico`, `app/icon.png`,
`app/apple-icon.png`, and the 192-pixel icon referenced by `app/manifest.ts`.
This Site describes the root app and links to the public source repository.

### About and Contact

Both follow the handoff in `reference/new/` (local and untracked), with their
copy in `lib/about.ts`, `lib/contact.ts` and `ptAbout` / `ptContact`.

- **About** (`components/AboutPage.tsx`) carries the avatar above its title
  (the shared flipping avatar, at 96px) and Bryan's own words: who he is, what
  he does, three Dump posts about learning (real titles and paths in each
  language; the handoff's other two posts do not exist on Dump and are left
  out), the four places, "Right now" (each project's status from the projects
  copy, so it never disagrees with the cards), his tools as plain pills, a
  link to Setup and life away from the screen. It ends with the one
  invitation card on Root outside the CV, to Contact. On phones each leader row becomes
  name over note.
- **Contact** (`components/ContactPage.tsx`, `ContactMail.tsx`) opens with its title (typed like every page title, `docs/design-system.md`), the "Hi!" sticker and
  "Open to new projects" as a word with a gray mark. The email card writes
  an email, copies the address (Root allows clipboard-write for this; the
  result is announced, and a failure says the address instead) and offers
  seven subjects as pressed buttons that fill the email's subject line and
  change a polite hint. Then six things he is up for, a guide to pitching
  with an example and three steps, four messages that are not work (each
  card an email with its subject) and the profiles from `lib/links.ts`,
  Dump's feed and the four places. On phones a "Write to me" button stays at
  the bottom once the card has scrolled past (`IntersectionObserver`;
  hidden and out of the tab order until then). The stickers ("Hi!", the
  thumbs-up that appears on copy, the one peeking with a cat) are cells of
  the gallery's sheet, decorative and without shadows; the cards carry no
  glyph icons, by the design rules.

### CV

`components/CvPage.tsx`, with the owner's approved text in `lib/cv.ts` and
`ptCv`. It is not in the sidebar; search, the sitemap and `llms.txt` list it.

- **On screen** it is the About page's parts: leader rows, plain pills and the
  closing invitation to Contact, plus the jobs and the print button
  (`components/PrintButton.tsx`, which calls `window.print()`).
- **In print** the page is replaced by a separate sheet with the same copy: one
  white A4 page with the experience drawn as a commit graph. Its colors are the
  `--paper` tokens, used nowhere else. `app/cv/cv.css` scopes every print rule
  to a document that has the sheet, because Next keeps a page's stylesheet
  after a client navigation. The sheet clips what does not fit, so after a
  change to the text run `e2e/cv.spec.ts`, which measures the room left.

The supplied Gallery export in the local `reference/` directory is the visual and
interaction specification for this redesign. It is locally excluded from Git; its
runtime and prototype source are not production dependencies.
