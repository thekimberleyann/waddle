/*
  BabyDuck.tsx
  ============================================================================
  The BABY duckling that waddles in from the left edge and leads the countdown banner
  into the bottom of the scene (there is no drawn string between them: see Banner.tsx).
  It is the processed watercolor artwork (public/ducks/baby-duck.png), NOT the
  old hand-drawn inline SVG: the side-profile "Abner" duckling (in little boots)
  given a YELLOW bow at the neck so it matches the parent-duck family art. Using the
  real painting keeps the baby in the same cozy style as the parents at the top of
  the card, instead of a separate cartoon look.

  Why an <img> (not the old inline SVG, and not next/image):
  - The art is a raster painting, so it is an image, not vector.
  - A plain <img> matches Duck.tsx / ParentArt.tsx: it avoids next/image's required
    explicit width/height and its layout wrapper, which would fight the animated
    framer-motion parent in Scene.tsx that sizes the duck in cqw (BABY_W) and drives
    its run-in x, bob y, and lean rotate.

  The public API is UNCHANGED from the old SVG version (facing / className / style),
  so Scene.tsx keeps calling <BabyDuck facing="right" /> exactly as before:
  - The source painting faces RIGHT, which is the direction the duck travels as it
    waddles in from the left edge, so facing="right" (the default, and what Scene
    passes) needs no transform.
  - facing="left" mirrors the image in place with a CSS scaleX(-1), the same trick
    the adult Duck uses, in case the duck is ever pointed the other way.
  - width:100% + height:auto let the duck fill whatever box the parent gives it
    while keeping the painting's own aspect ratio (the PNG is 496x704, so taller
    than wide; Scene's bottom-group reserve already accounts for this).
*/

import React from "react";

type BabyDuckProps = {
  // Which way the duckling looks. The source art faces right; "left" mirrors it.
  facing?: "left" | "right";
  className?: string;
  style?: React.CSSProperties;
};

export default function BabyDuck({
  facing = "right",
  className,
  style,
}: BabyDuckProps) {
  return (
    <img
      src="/ducks/baby-duck.png"
      alt="Baby duckling wearing a yellow bow"
      className={className}
      style={{
        width: "100%",
        height: "auto",
        display: "block",
        // Mirror in place for facing="left"; the source painting faces right.
        transform: facing === "left" ? "scaleX(-1)" : undefined,
        ...style,
      }}
      // Decorative art, drawn small and animated; no priority hint needed.
      draggable={false}
    />
  );
}
