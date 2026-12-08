import { gallery } from "@raioviajante/design/gallery";

// The gallery: RaioViajante's drawings, behind the "work of art" sticker.
// Titles are artistic titles and are never translated; alt text is per
// locale (`GalleryCopy.alts`). The page's interaction is in
// components/GalleryBoard.tsx.

type Asset = { src: string; width: number; height: number };
export type Artwork = {
  id: string;
  title: string;
  alt: string;
  image: Asset;
  download: { src: string; filename: string };
};
const slug = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
function piece(id: string, title: string, image: Asset, alt: string): Artwork {
  return {
    id,
    title,
    image,
    alt,
    // The files keep the names they had while the gallery had categories.
    download: {
      src: image.src,
      filename: `raioviajante-personal-${slug(title)}.webp`,
    },
  };
}
export const artworks: readonly Artwork[] = [
  piece(
    "lab",
    "Neon Code Lab Celebration",
    gallery.laboratory,
    "RaioViajante in a lab coat holding a green flask among glowing tanks labelled with languages",
  ),
  piece(
    "portrait",
    "Melancholic Purple Portrait",
    gallery.purplePortrait,
    "Painted portrait of RaioViajante in a dark shirt on purple",
  ),
  piece(
    "castle",
    "Moonlit Castle Chase",
    gallery.graveyardRun,
    "RaioViajante running through a graveyard toward a castle under a full moon",
  ),
  piece("cow", "Muhh", gallery.cowMuhh, "A fluffy cow saying muhh on purple"),
  piece(
    "cats",
    "Three Playful Cats on Purple",
    gallery.blackCats,
    "Three black cats with orange eyes, one holding a fish",
  ),
  piece(
    "sunset",
    "Ukulele Sunset Beneath the Tree",
    gallery.sunsetGuitar,
    "RaioViajante playing ukulele under a tree at sunset by the sea",
  ),
  piece(
    "calves",
    "Playful Calves in Motion",
    gallery.calvesPlaying,
    "Two calves playing, one jumping",
  ),
  piece(
    "hospital",
    "Tired Patient and Binary Monitor",
    gallery.hospitalBed,
    "RaioViajante in a hospital bed next to a monitor showing binary",
  ),
  piece(
    "mirror",
    "Sad Man, Goofy Mirror Reflection",
    gallery.mirrorDonkey,
    "RaioViajante looking at a mirror that reflects him as a donkey",
  ),
  piece(
    "ferry",
    "The House of Two Cups",
    gallery.ferrymanBoat,
    "RaioViajante in a rowboat with a hooded ferryman, heading toward teacup houses under a full moon, in black and white",
  ),
  piece(
    "long-way-home",
    "The Long Way Home",
    gallery.longWayHome,
    "RaioViajante carrying a lantern through a purple forest toward a moonlit house, surrounded by gentle horned creatures and small shadow figures",
  ),
  piece(
    "songs-for-rain",
    "Songs for the Rain",
    gallery.songsForRain,
    "RaioViajante writing beside a black cat, an acoustic guitar and a glowing lantern while rain falls beyond the window",
  ),
  piece(
    "between-trees",
    "Something Between the Trees",
    gallery.somethingBetweenTrees,
    "A dark forest rendered in fine sepia lines, with a narrow path disappearing between tall trees",
  ),
  piece(
    "stillness-below",
    "The Stillness Below",
    gallery.stillnessBelow,
    "A dark lake beneath heavy clouds, rendered in fine sepia lines and framed by overhanging branches",
  ),
  piece(
    "midnight",
    "A Portrait of Midnight",
    gallery.portraitOfMidnight,
    "Painted portrait of a fluffy black cat with golden eyes on purple",
  ),
  piece(
    "quiet-bells",
    "When the Bells Go Quiet",
    gallery.quietBells,
    "RaioViajante in a yellow raincoat carrying a candle past a large lantern beneath hanging bells in the dark",
  ),
];
/** Replaces `{name}` placeholders; the copy keeps whole sentences so word order can differ. */
export function fill(
  template: string,
  values: Record<string, string | number>,
) {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(values[key]));
}

/**
 * Every user-facing Gallery string that is not artwork data. Titles are
 * artistic titles and are never part of the copy; `alts` overrides the
 * English alt text and is absent for English.
 */
export type GalleryCopy = {
  alts?: Record<string, string>;
  /** What an artwork is, beside its title in the viewer. */
  kind: string;
  ui: {
    /** The collection's accessible name; takes {n}. */
    collection: string;
    reveal: string;
    coverAlt: string;
    hint: string;
    view: string;
    close: string;
    download: string;
    previous: string;
    next: string;
  };
};

export const galleryCopy: GalleryCopy = {
  kind: "drawing",
  ui: {
    collection: "Drawings, {n} pieces",
    reveal: "Reveal the drawings",
    coverAlt: "RaioViajante under a sign that reads work of art",
    hint: "click the sticker",
    view: "View {title}",
    close: "close",
    download: "download",
    previous: "Previous artwork",
    next: "Next artwork",
  },
};

/** An artwork with the locale's alt text; titles and files are unchanged. */
export function localizeArtwork(artwork: Artwork, copy: GalleryCopy): Artwork {
  return { ...artwork, alt: copy.alts?.[artwork.id] ?? artwork.alt };
}

/** The artwork `direction` steps away, wrapping around. */
export function stepArtwork(artwork: Artwork, direction: number) {
  const index = artworks.findIndex((item) => item.id === artwork.id);
  return artworks[(index + direction + artworks.length) % artworks.length]!;
}
