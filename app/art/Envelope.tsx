/*
  Envelope.tsx
  ============================================================================
  A closed envelope whose triangular top flap can OPEN when the `open` prop
  flips to true. Pure presentational SVG (no hooks, no "use client"); the only
  moving part is a CSS transition driven entirely by the boolean.

  HOW THE FLAP OPENS (the important bit, read this):
  - The flap is its own <path>. To make it swing open we rotate it, but a plain
    SVG rotation happens around the element's LOCAL coordinate origin (0,0),
    which for us is the top-left of the whole viewBox. That would fling the flap
    across the canvas. We fix this with two CSS properties on the flap:
        transform-box: fill-box;   -> the transform coordinate system becomes the
                                      flap path's OWN bounding box, not the SVG.
        transform-origin: top;     -> rotate about the TOP edge of that box,
                                      i.e. the flap's hinge along the envelope's
                                      top edge, exactly where a real flap hinges.
  - With that hinge in place, closed = no rotation (flap lies flat over the
    pocket), open = scaleY(-1) which folds the triangle up and back over the top
    edge, the way a real envelope flap falls open. scaleY(-1) about a top hinge
    reads as "opening upward/back" and, unlike a 3D rotateX, needs no perspective
    to look right.
  - A CSS `transition` on `transform` means simply toggling `open` animates the
    swing smoothly, no JavaScript animation loop required.

  Colours: cream/butter body with a thin gold trim, matching the invitation
  palette. className/style spread onto the root <svg> for the animating parent.
*/

import React from "react";

type EnvelopeProps = {
  // false = flap closed over the pocket, true = flap swung open.
  open?: boolean;
  className?: string;
  style?: React.CSSProperties;
};

export default function Envelope({
  open = false,
  className,
  style,
}: EnvelopeProps) {
  return (
    <svg
      viewBox="0 0 240 170"
      width="100%"
      role="img"
      aria-label={open ? "Open envelope" : "Closed envelope"}
      className={className}
      style={{
        // When the flap opens it folds UP and back over the top hinge, so the
        // triangle's tip swings ABOVE the top of this viewBox (to about y=-56).
        // An SVG's root element clips to its viewBox by default, which was cutting
        // off that flap tip when fully open. overflow:visible lets the opened flap
        // paint above the envelope so its tip is always shown. It changes nothing
        // when closed (the closed art sits entirely inside the viewBox), and it
        // does not alter the envelope's layout box or the open/close animation.
        overflow: "visible",
        ...style,
      }}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* ------------------------------------------------------------------
          ENVELOPE BODY (the pocket). A rounded rectangle in cream with a thin
          gold border. Drawn first so everything else layers on top.
         ------------------------------------------------------------------ */}
      <rect
        x="10"
        y="20"
        width="220"
        height="130"
        rx="10"
        fill="var(--cream)"
        stroke="var(--gold)"
        strokeWidth="2.5"
      />

      {/* The two diagonal seams of a closed envelope's front, running from the
          bottom corners up toward the centre. Subtle butter lines for depth. */}
      <path
        d="M12 148 L120 96 L228 148"
        fill="none"
        stroke="var(--butter)"
        strokeWidth="2"
        opacity="0.9"
      />
      {/* Lower triangular front panel, a faint butter fill so the pocket reads
          as a real envelope face rather than a flat rectangle. */}
      <path
        d="M12 150 L120 100 L228 150 Z"
        fill="var(--butter-soft)"
        opacity="0.5"
      />

      {/* A small wax-seal style dot where the flap point meets the body, a
          warm gold accent that stays put whether the flap is open or closed. */}
      <circle cx="120" cy="92" r="9" fill="var(--gold)" opacity="0.85" />
      <circle cx="120" cy="92" r="4" fill="var(--butter-soft)" />

      {/* ------------------------------------------------------------------
          TOP FLAP. Its own path so it can move independently. The transform
          properties live in `style` because transform-box / transform-origin
          are CSS, not SVG presentation attributes. See the file header for the
          full explanation of the hinge technique.
         ------------------------------------------------------------------ */}
      <path
        // The flap is a triangle spanning the full top edge, point-down to the
        // centre of the envelope, i.e. a normal envelope flap at rest.
        d="M10 30 L120 96 L230 30 Q230 20 220 20 L20 20 Q10 20 10 30 Z"
        fill="var(--butter)"
        stroke="var(--gold)"
        strokeWidth="2.5"
        strokeLinejoin="round"
        style={{
          // Make the flap's OWN bounding box the reference frame for transforms
          // so transform-origin "top" means the flap's top edge (its hinge).
          transformBox: "fill-box",
          transformOrigin: "top",
          // Closed: identity. Open: fold up-and-back over the top hinge.
          transform: open ? "scaleY(-1)" : "scaleY(1)",
          // Smooth swing on any open/closed toggle. Ease-out feels like a flap
          // settling. 450ms is quick but readable.
          transition: "transform 450ms ease-out",
        }}
      />
    </svg>
  );
}
