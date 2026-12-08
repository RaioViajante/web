"use client";

import Image from "next/image";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type KeyboardEvent,
} from "react";
import { art } from "@raioviajante/design/art";
import { prefersReducedMotion } from "@raioviajante/design/reduced-motion";
import { playSound } from "@raioviajante/design/sound";
import {
  artworks,
  fill,
  localizeArtwork,
  stepArtwork,
  type Artwork,
  type GalleryCopy,
} from "../lib/gallery";
import { animationsSettle, attachPiecePop } from "../lib/gallery-pop";
import { collageSizes } from "../lib/gallery-layout";

/**
 * The cover's three moments: the sticker alone, the sticker peeling off
 * (gallery.css, `gallery-cover-peel`), and the drawings.
 */
type Phase = "closed" | "peeling" | "open";

function Picture({
  artwork,
  viewing = false,
}: {
  artwork: Artwork;
  viewing?: boolean;
}) {
  return (
    <Image
      {...artwork.image}
      alt={artwork.alt}
      sizes={
        viewing ? "(max-width: 700px) 85vw, 900px" : collageSizes(artwork.id)
      }
      loading={viewing ? "eager" : "lazy"}
    />
  );
}

function GalleryDialog({
  titleId,
  onDismiss,
  onKeyDown,
  children,
  closeLabel,
}: {
  titleId: string;
  onDismiss: () => void;
  onKeyDown?: (event: KeyboardEvent<HTMLDialogElement>) => void;
  children: ReactNode;
  closeLabel: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [closing, setClosing] = useState(false);
  useEffect(() => {
    const dialog = ref.current!;
    const previous =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(timer.current);
      dialog.close();
      document.body.style.overflow = overflow;
      previous?.focus({ preventScroll: true });
    };
  }, []);
  function close() {
    if (closing) return;
    setClosing(true);
    timer.current = setTimeout(onDismiss, prefersReducedMotion() ? 0 : 160);
  }
  return (
    <dialog
      ref={ref}
      className="gallery-dialog"
      aria-labelledby={titleId}
      data-closing={closing}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onKeyDown={(event) => {
        if (event.key === "Tab") {
          const controls = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>(
              "button:not(:disabled), a[href], input:not(:disabled)",
            ),
          );
          const first = controls[0];
          const last = controls.at(-1);
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }
        onKeyDown?.(event);
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          const rect = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          )
            close();
        }
      }}
    >
      <button
        className="gallery-control gallery-close"
        type="button"
        onClick={close}
        autoFocus
      >
        {closeLabel}
      </button>
      {children}
    </dialog>
  );
}

/**
 * The "work of art" sticker, alone. Clicking it peels it off the page, and
 * the drawings pop in where it was, each as it scrolls into view. Without
 * JavaScript the drawings are simply there (gallery.css, `scripting: none`).
 */
export function GalleryBoard({ copy }: { copy: GalleryCopy }) {
  const { ui } = copy;
  const items = artworks.map((item) => localizeArtwork(item, copy));
  const step = (item: Artwork, direction: number) =>
    localizeArtwork(stepArtwork(item, direction), copy);
  const [phase, setPhase] = useState<Phase>("closed");
  const [view, setView] = useState<Artwork | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const collage = useRef<HTMLDivElement>(null);
  // The cover plays one voice per activation: the burst while it peels off,
  // or the plain gallery click when nothing animates (`data-sound-on="hover"`).
  function reveal() {
    if (phase !== "closed") return;
    const reduced = prefersReducedMotion();
    setPhase(reduced ? "open" : "peeling");
    playSound(reduced ? "gallery" : "gallery-spread");
  }
  // Show the drawings once the sticker is off the page.
  useLayoutEffect(() => {
    if (phase !== "peeling" || !board.current) return;
    let current = true;
    void animationsSettle(board.current, ["gallery-cover-peel"]).then(() => {
      if (current) setPhase("open");
    });
    return () => {
      current = false;
    };
  }, [phase]);
  // Before paint, so the pieces never flash visible and then disappear. The
  // sticker that had focus is gone, so focus moves to the drawings.
  useLayoutEffect(() => {
    if (phase !== "open" || !collage.current) return;
    collage.current.focus({ preventScroll: true });
    return attachPiecePop(collage.current);
  }, [phase]);
  return (
    <div className="gallery-redesign" ref={board} data-phase={phase}>
      <div className="gallery-cover" hidden={phase === "open"}>
        <button
          type="button"
          aria-expanded={phase === "open"}
          aria-controls="gallery-collection"
          aria-label={ui.reveal}
          data-sound="gallery"
          data-sound-on="hover"
          aria-disabled={phase !== "closed" || undefined}
          onClick={reveal}
        >
          <Image {...art.workOfArt} alt={ui.coverAlt} sizes="160px" priority />
        </button>
        <span className="gallery-cover-hint" aria-hidden="true">
          {ui.hint}
        </span>
      </div>
      <div
        id="gallery-collection"
        ref={collage}
        className="gallery-collage"
        role="region"
        aria-label={fill(ui.collection, { n: items.length })}
        tabIndex={-1}
        hidden={phase !== "open"}
      >
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`gallery-piece gallery-piece--${item.id}`}
            data-sound="gallery"
            aria-label={fill(ui.view, { title: item.title })}
            aria-haspopup="dialog"
            onClick={() => setView(item)}
          >
            <Picture artwork={item} />
          </button>
        ))}
      </div>
      {view && (
        <GalleryDialog
          titleId="gallery-view-title"
          onDismiss={() => setView(null)}
          closeLabel={ui.close}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              setView(step(view, event.key === "ArrowLeft" ? -1 : 1));
            }
          }}
        >
          <header className="gallery-view-header">
            {artworks.findIndex((item) => item.id === view.id) + 1} /{" "}
            {artworks.length}
          </header>
          <div className="gallery-view-stage">
            <div key={view.id} className="gallery-view-art">
              <Picture artwork={view} viewing />
            </div>
            <div className="gallery-view-navigation">
              <button
                type="button"
                className="gallery-control gallery-arrow"
                aria-label={ui.previous}
                onClick={() => setView(step(view, -1))}
              >
                <span aria-hidden="true">←</span>
              </button>
              <button
                type="button"
                className="gallery-control gallery-arrow"
                aria-label={ui.next}
                onClick={() => setView(step(view, 1))}
              >
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
          <footer className="gallery-view-footer">
            <div
              className="gallery-view-description"
              aria-live="polite"
              aria-atomic="true"
            >
              <div className="gallery-meta">
                <h2 id="gallery-view-title">{view.title}</h2>
                <span className="gallery-dots" />
                <span>{copy.kind}</span>
              </div>
            </div>
            <a
              className="gallery-control"
              href={view.download.src}
              download={view.download.filename}
            >
              {ui.download}
            </a>
          </footer>
        </GalleryDialog>
      )}
    </div>
  );
}
