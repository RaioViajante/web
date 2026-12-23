"use client";

/** Opens the browser's print dialog, which also saves as PDF. */
export function PrintButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="cv-print"
      data-sound="nav"
      onClick={() => window.print()}
    >
      <span>{label}</span>
      <span className="about-arrow" aria-hidden="true">
        ↓
      </span>
    </button>
  );
}
