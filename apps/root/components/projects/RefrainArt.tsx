// Refrain's card art, in the garden's own clothes: dotted paper, dry vines
// along the top, a bare tree and the garden's name in Verdana, the site's own
// typeface and a system one, so no font file loads. Decorative: the card names
// and describes the project in text. Server-rendered; while the card is
// hovered or focused the wind moves the tree and the vines and blows a few
// leaves across, and under reduced motion nothing moves.

import { refrainArt } from "@raioviajante/design/refrain";
import type { ProjectArtCopy } from "../../lib/projects";
import "@raioviajante/design/project-art.css";
import "./refrain-art.css";

/** Each leaf's path, size, pace and color are its place in refrain-art.css. */
const LEAVES = 9;

function Leaf() {
  return (
    <span className="rf4-l">
      <i>
        <svg viewBox="0 0 22 11">
          <path d="M1 5.5C5 .5 15 .2 21 5.5 15 10.8 5 10.5 1 5.5Z" />
          <path d="M1.5 5.5H18" />
        </svg>
      </i>
    </span>
  );
}

function Drawing({ name }: { name: "tree" | "vines" }) {
  const { src, width, height } = refrainArt[name];
  return (
    // eslint-disable-next-line @next/next/no-img-element -- fixed derivative
    <img
      className={`rf4-${name}`}
      src={src}
      alt=""
      width={width}
      height={height}
      loading="lazy"
      decoding="async"
    />
  );
}

/** The art of the cards (16:10) and, with a lower frame, the catalog's tiles. */
export function RefrainArt({
  copy,
  size,
}: {
  copy: ProjectArtCopy["refrain"];
  size: "card" | "tile";
}) {
  return (
    <span className={`rf4 is-${size}`} aria-hidden="true">
      <span className="rf4-g" />
      <Drawing name="tree" />
      <Drawing name="vines" />
      <span className="rf4-ls">
        {Array.from({ length: LEAVES }, (_, index) => (
          <Leaf key={index} />
        ))}
      </span>
      <span className="rf4-tx">
        <span className="rf4-w">refrain</span>
        <span className="rf4-t">{copy.tagline}</span>
        <span className="rf4-r" />
        <span className="rf4-k">{copy.growth}</span>
      </span>
    </span>
  );
}
