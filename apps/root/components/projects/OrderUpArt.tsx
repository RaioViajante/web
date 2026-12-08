import { orderUpCard, type OrderUpImage } from "@raioviajante/design/order-up";
import { StuccoPlay } from "./StuccoPlay";
import "./stucco-art.css";
import "./order-up-art.css";

// The art repeats the demo's own screens, in its own English, so it is the
// same in both languages and hidden from assistive technology.

function Slides({
  images,
  sizes,
}: {
  images: readonly OrderUpImage[];
  sizes: string;
}) {
  return images.map((image, index) => (
    // eslint-disable-next-line @next/next/no-img-element -- static derivative with its own srcset
    <img
      key={image.src}
      className={`st-sl s${index + 1}`}
      src={image.src}
      srcSet={image.srcSet}
      sizes={sizes}
      alt=""
      width={image.width}
      height={image.height}
      loading="lazy"
      decoding="async"
    />
  ));
}

/** A browser and a phone cycling through the demo's screens on the brand's order red. */
export function OrderUpArt() {
  return (
    <StuccoPlay className="ou">
      <span className="st-win">
        <span className="st-bar">
          <i />
          <i />
          <i />
          <span className="st-url">raioviajante.com/work/order-up</span>
        </span>
        <span className="st-view">
          <Slides
            images={orderUpCard.desktop}
            sizes="(max-width: 760px) 72vw, 300px"
          />
        </span>
      </span>
      <span className="st-phone">
        <span className="st-pv">
          <Slides
            images={orderUpCard.mobile}
            sizes="(max-width: 760px) 22vw, 90px"
          />
        </span>
      </span>
    </StuccoPlay>
  );
}
