/**
 * The images inside the Refrain card art (Root's projects pages and home),
 * derived from the approved handoff by
 * `pnpm --filter @raioviajante/design refrain-art`.
 */
import tree from "../assets/projects/refrain/tree.webp";
import vines from "../assets/projects/refrain/vines.webp";

type StaticAsset = string | { src: string };

const url = (asset: StaticAsset) =>
  typeof asset === "string" ? asset : asset.src;

export const refrainArt = {
  /** A bare tree with a few dry leaves, on its patch of ground. */
  tree: { src: url(tree), width: 480, height: 392 },
  /** Dry vines hanging from the top edge. */
  vines: { src: url(vines), width: 840, height: 72 },
} as const;
