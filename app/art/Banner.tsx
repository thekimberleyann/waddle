/*
  Banner.tsx
  ============================================================================
  The countdown placard that slides in beside the baby duckling at the bottom of the
  scene. It is a styled flexbox <div> so it can hold arbitrary React children: the
  live <Countdown> clock with its own layout, fonts, and animation flow naturally
  with real CSS (laying that out inside a pure-SVG foreignObject is fussy and sizes
  badly across browsers).

  NOTE: there used to be a small drawn tow-string from the placard's top-left corner
  up to the duck's bill. It was removed (it read as a stray line trying to
  attach the countdown to the card), so the placard now floats on its own and the
  baby simply leads it in.

  Presentational only: no hooks, no state, no "use client". className/style are
  spread onto the ROOT element so a framer-motion parent can size, position, and
  animate the whole placard (Scene.tsx slides it in and gives it a gentle swing).

  SIZING NOTE (why em everywhere): this placard sits at the bottom of the scene, where
  it MUST always stay narrower than the invitation card, even on a short landscape
  phone where the card shrinks to about 140px. To make that possible the parent
  (Scene.tsx) wraps this banner in a container-query container bound to 0.9 * the card
  width, PINS the placard to a fixed share of that container (BANNER_W = 71cqw, it does
  not flex to fill), and gives it a font-size expressed in cqw (container units). So
  every internal dimension here is written in em (a multiple of that inherited
  font-size), not fixed px. When the card shrinks, the inherited font-size shrinks, and
  the whole placard, its padding and its radius all scale down together. On a normal
  ~360px card the inherited base is ~13px, so these em values reproduce the banner's
  former fixed-px look (1em = ~13px). Only the border width and the drop shadow stay in
  px, on purpose, so the outline and lift stay crisp rather than thinning to nothing on
  a tiny card.
*/

import React from "react";
import { ui } from "../invite";

type BannerProps = {
  // The countdown clock (or any content) sits inside the placard body.
  children?: React.ReactNode;
  // Small heading shown above the children. Defaults to the invite theme line.
  // Defaults to ui.bannerTitle in invite.ts. It stays a PROP so the component can still
  // be dropped into /preview-assets or reused with any other heading, but the default is
  // no longer a literal: nothing ever passed a title, so that literal was silently the
  // shipped copy while looking like a placeholder.
  title?: string;
  className?: string;
  style?: React.CSSProperties;
};

export default function Banner({
  children,
  title = ui.bannerTitle,
  className,
  style,
}: BannerProps) {
  return (
    // Root is a plain inline-block wrapper. (It no longer needs relative
    // positioning or extra top padding for a tow-string, since that string was
    // removed.)
    <div className={className} style={{ display: "inline-block", ...style }}>
      {/* ----------------------------------------------------------------
          THE PLACARD. Rounded card on var(--card) with a gold border and a
          soft shadow so it floats. Flex column: title on top, children below.
         ---------------------------------------------------------------- */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "0.46em", // ~6px on a normal card, scales with the font-size
          // Fill the flex slot the parent gives us (a fixed share of the group
          // container width) instead of the old fixed minWidth:180. That is what
          // ties the placard width to the card width and keeps the whole group
          // narrower than the card at every size. minWidth:0 lets it shrink below
          // the title's intrinsic width on a tiny card (the title just wraps).
          width: "100%",
          minWidth: 0,
          padding: "1.08em 1.69em", // was 14px 22px; now scales with the font-size
          background: "var(--card)",
          border: "2px solid var(--gold)", // kept in px so the outline stays crisp
          borderRadius: "1.38em", // was 18px; scales with the font-size
          // Soft warm shadow to lift the placard off the striped background. Kept in
          // px on purpose so the lift reads the same rather than vanishing when tiny.
          boxShadow: "0 8px 20px rgba(107, 93, 62, 0.18)",
          color: "var(--ink)",
          textAlign: "center",
          boxSizing: "border-box", // include padding in the 100% width so it never
          // pushes the placard past its flex slot (and thus past GROUP_W)
        }}
      >
        {/* Title area above the children. Small-caps letter-spacing echoes the
            invitation's small-caps lines for a consistent look. */}
        <div
          style={{
            fontSize: "1em", // the base size (~13px on a normal card), now scaled
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "var(--ink-soft)",
          }}
        >
          {title}
        </div>

        {/* The children (the live countdown) sit here. */}
        <div>{children}</div>
      </div>
    </div>
  );
}
