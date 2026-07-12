"use client";

import { ui } from "../invite";

/*
  PrintButton.tsx
  ============================================================================
  The "Print this invitation" control on /print. A client component purely because it
  calls window.print(), which is a browser API and therefore cannot run on the server.

  It carries the class `no-print`, which the print stylesheet on the page hides, so the
  button never appears on the paper it just produced.
*/

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print border-gold text-ink"
      style={{
        background: "var(--card)",
        borderWidth: "1px",
        borderStyle: "solid",
        borderRadius: "999px",
        padding: "0.7rem 1.6rem",
        cursor: "pointer",
        fontFamily: "var(--font-serif), Georgia, serif",
        textTransform: "uppercase",
        letterSpacing: "0.2em",
        fontSize: "0.8rem",
        boxShadow: "0 6px 22px rgba(120, 100, 50, 0.16)",
      }}
    >
      {ui.printButtonLabel}
    </button>
  );
}
