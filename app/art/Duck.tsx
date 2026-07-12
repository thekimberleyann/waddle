/*
  Duck.tsx
  ============================================================================
  The two adult ducks, taken DIRECTLY from the reference invitation. Rather than
  approximate them with hand-drawn SVG, we crop the actual watercolor ducks off the
  invite art (background removed, saved to /public/ducks) and render them as images.

  WHERE THIS IS ACTUALLY USED (be honest about it): nowhere in the live invitation.
  The art at the top of the card is ParentArt, which every page passes into Scene's
  `ornament` slot, and the opening animation has no adult ducks at all. Duck is rendered
  ONLY by the /preview-assets QA gallery. It is kept because it is a ready-made second
  art option if you want the two-duck look back; delete it, its two PNGs, and its
  /preview-assets section together if you do not.

  Design notes / WHY:
  - variant selects WHICH invite duck to show: "dressed" is the sage-green-bow duck,
    "plain" is the pale-yellow-bow duck.
  - Both source images are normalized to face RIGHT. `facing="left"` mirrors the image
    with a CSS scaleX(-1), so a pair can be set facing each other (dressed right, plain
    left).
  - className and style are spread onto the root <img> so a parent (including a
    framer-motion wrapper) can size and position the duck. width:100% + height:auto
    keeps the duck's own aspect ratio inside whatever box the parent gives it.
  - A plain <img> (not next/image) is used on purpose: these are small decorative
    assets, and a raw img avoids next/image's required explicit width/height and its
    layout wrapper, which would fight the animated parent.
*/

import React from "react";

type DuckProps = {
  // "dressed" = the sage-green-bow duck, "plain" = the pale-yellow-bow duck.
  variant: "dressed" | "plain";
  // Which way the duck looks. The source images face right; "left" mirrors them.
  facing?: "left" | "right";
  className?: string;
  style?: React.CSSProperties;
};

// The cropped, background-removed invite ducks live in /public/ducks.
const SRC: Record<DuckProps["variant"], string> = {
  dressed: "/ducks/parent-dressed.png", // sage-green gingham bow
  plain: "/ducks/parent-plain.png", // pale-yellow bow
};

export default function Duck({
  variant,
  facing = "right",
  className,
  style,
}: DuckProps) {
  return (
    <img
      src={SRC[variant]}
      alt={
        variant === "dressed"
          ? "Duckling with a sage-green bow"
          : "Duckling with a pale-yellow bow"
      }
      className={className}
      style={{
        width: "100%",
        height: "auto",
        display: "block",
        // Mirror in place for facing="left". The source art faces right.
        transform: facing === "left" ? "scaleX(-1)" : undefined,
        ...style,
      }}
      // Decorative art; drawn small, no priority hint needed.
      draggable={false}
    />
  );
}
