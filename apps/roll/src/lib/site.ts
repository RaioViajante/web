import { favorites, photoPath, photos } from "./photos";

export const SITE_NAME = "roll";
export const TAGLINE = "a programmer's photo hobby";
export const CAMERA = "iPhone 18 Pro";
export const DESCRIPTION =
  "photos from my phone, an iPhone 18 Pro. learning since dec 15, 2026.";
export const COUNTS = { photos: photos.length, favorites: favorites.length };
/** Shown on the terms and privacy pages; change it when their text changes. */
export const LEGAL_UPDATED = "december 22, 2026";

/** Every indexable page. */
export const paths = [
  "/",
  "/table/",
  "/notes/",
  "/about/",
  "/terms/",
  "/privacy/",
  ...photos.map(photoPath),
];
