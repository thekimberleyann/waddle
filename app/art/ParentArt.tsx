/*
  ParentArt.tsx
  ============================================================================
  The duck artwork that sits at the TOP of the invitation card, in the card's
  "ornament" slot. Two very different source paintings are wired up side by side as
  two live pages (/couple and /lineup), so you can compare them inside the real
  animated invitation rather than guessing from a thumbnail, then point the home
  page at whichever one you prefer.

  The two variants:
    - "couple":  one cozy watercolor scene of the two adult ducks nuzzling into a
                 heart with the baby duckling cradled between them (from Parent 1).
                 Tall, single composition. Its black background was removed.
    - "lineup":  the three-duck family row, two parents plus the baby (from Parent
                 2). Wide, short composition. Its bows were recolored from blue/pink
                 to yellow so the art never hints at the reveal answer, and its white
                 background was cut out.

  WHY the sizes are in cqw: this art renders INSIDE the invitation card, which is a
  container-query container (see Invitation.tsx, containerName "invitecard"). Sizing
  the wrapper width in cqw (1cqw = 1% of the card width) makes the art scale in
  lockstep with the card and the copy, so it stays in proportion whether the card is
  large on desktop or tiny on a short phone. Each variant gets its own default width
  because one is tall-and-narrow and the other is wide-and-short.

  A plain <img> (not next/image) is used on purpose, matching Duck.tsx: these are
  small decorative assets and a raw img avoids next/image's required explicit
  width/height and its layout wrapper, which would fight the card's cqw sizing.
*/

import React from "react";

type ParentVariant = "couple" | "lineup";

// The processed artwork lives in /public/ducks. Swap these PNGs for your own and the
// card picks them up; nothing else needs to change.
const SRC: Record<ParentVariant, string> = {
  couple: "/ducks/parents-couple.png",
  lineup: "/ducks/parents-lineup.png",
};

const ALT: Record<ParentVariant, string> = {
  couple: "Two parent ducks nuzzling with their baby duckling",
  lineup: "A family of three ducks wearing yellow bows",
};

// Default wrapper width per variant, in cqw of the card. The couple scene is
// portrait-ish so it needs less width; the lineup is a wide row so it spans more
// of the card. Chosen so each fills the top of the oval nicely without crowding
// the "He or She?" line just beneath it. A caller can override via `width`.
// These have been scaled down over successive card resizes (couple 40 -> 31.4cqw,
// lineup 64 -> 50cqw): each time the card grew wider, the cqw was reduced so the
// photo holds roughly its absolute size (and takes a little off the top), which also
// frees vertical room for the copy in the shorter 11:15 oval and keeps the photo,
// which sits at the TOP of the oval where the ellipse narrows, from touching the
// frilly edge. A caller can still override via `width`.
const DEFAULT_WIDTH: Record<ParentVariant, string> = {
  couple: "31.4cqw",
  lineup: "50cqw",
};

export default function ParentArt({
  variant,
  width,
  className,
  style,
}: {
  variant: ParentVariant;
  // Override the default cqw width if a layout ever needs a different size.
  width?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <img
      src={SRC[variant]}
      alt={ALT[variant]}
      className={className}
      style={{
        // width drives the size; height:auto preserves each painting's own aspect
        // ratio inside whatever the card gives us.
        width: width ?? DEFAULT_WIDTH[variant],
        height: "auto",
        display: "block",
        ...style,
      }}
      // Decorative art, drawn small; no priority hint needed.
      draggable={false}
    />
  );
}
