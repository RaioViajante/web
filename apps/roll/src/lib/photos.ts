import data from "../data/photos.json" with { type: "json" };

/** The commit type a photo gets in the notes. */
export type Kind = "fav" | "try" | "style" | "experiment";

export interface Photo {
  slug: string;
  title: string;
  favorite: boolean;
  kind: Kind;
  edit: string;
  /** The pixels of the file in src/photos (a test compares them). */
  width: number;
  height: number;
  note: string;
  story: string;
}

export const photos = data as Photo[];
export const favorites = photos.filter((photo) => photo.favorite);

export const photoPath = (photo: Photo) => `/photo/${photo.slug}/`;

/** The photo's size inside a box, at its own proportions. */
export function fit(photo: Photo, maxWidth: number, maxHeight: number) {
  const scale = Math.min(maxWidth / photo.width, maxHeight / photo.height);
  return {
    width: Math.round(photo.width * scale),
    height: Math.round(photo.height * scale),
  };
}
