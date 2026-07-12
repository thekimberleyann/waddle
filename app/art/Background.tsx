/*
  Background.tsx
  ============================================================================
  The full-viewport backdrop: soft vertical butter-yellow and cream stripes,
  exactly like the reference invitation's photographed paper. Pure presentational
  component, no hooks, no "use client".

  Implementation notes / WHY:
  - The stripes are a `repeating-linear-gradient` rather than many DOM elements.
    One CSS value paints an infinite run of stripes, which is far lighter than
    rendering dozens of <rect>s or <div>s and it scales to any viewport for free.
  - Stripe geometry: each colour band is 52px wide, so one full yellow+cream
    repeat is 104px, which reads as several moderate stripes to a screen (matching
    the reference invite). Hard colour stops (two stops at the same position) give
    crisp stripe edges instead of a blurry gradient. Adjust the 52px to make the
    stripes wider or narrower.
  - The coloured band uses var(--butter) (#f6e7a8), a clearly-yellow soft butter,
    against the cream band var(--cream). We deliberately moved off the very pale
    var(--butter-soft) it used before, which barely showed; now the yellow stripe
    is obviously yellow yet still soft and pretty, not harsh.
  - The layer is fixed, inset-0, and -z-10 so it sits behind all content and does
    not scroll. It is pointer-events-none by nature of being a plain backdrop, but
    we set it explicitly so it can never intercept clicks.
  - A very soft radial "ambience" glow is layered on top of the stripes to warm
    the centre of the page, mimicking the gentle vignette/light in the reference
    photo. It is subtle on purpose.
*/

import React from "react";

type BackgroundProps = {
  className?: string;
};

/*
  The drifting ambient clouds. Each is a soft white radial-gradient blob (no hard
  edge, so it reads as haze rather than a shape) placed at a fixed spot on the
  striped sky, then slowly animated by the `.ambient-cloud` rule in globals.css.
  They are deliberately very low opacity and low contrast so they never compete
  with the invitation; they just keep the parked scene feeling alive.

  WHY the motion lives in CSS and only the placement lives here: keyframes cannot
  be inline React styles, but the per-cloud tempo (duration) and phase offset
  (negative delay, so the clouds are never synchronized) are per-element, so those
  two values ride inline here while the shared keyframe/easing lives in the sheet.
  Every value is viewport-relative (vw/vh/%) so the field of clouds scales with the
  screen instead of clumping on a phone.
*/
const CLOUDS = [
  // top, left in %, width/height in vw/vh, then its own slow clock (seconds) and a
  // negative delay that starts it partway through so the three never move as one.
  { top: "16%", left: "12%", w: "34vw", h: "16vh", duration: 58, delay: -4 },
  { top: "30%", left: "68%", w: "26vw", h: "13vh", duration: 74, delay: -28 },
  { top: "62%", left: "40%", w: "40vw", h: "18vh", duration: 66, delay: -46 },
];

export default function Background({ className }: BackgroundProps) {
  return (
    <div
      className={className}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: -10,
        pointerEvents: "none",
        // The stripes/glow layer must clip its own drifting clouds so a blob that
        // glides toward the edge never pokes past the backdrop or widens the page.
        overflow: "hidden",
        // Two stacked backgrounds, listed top-most first:
        //  1) a soft centred radial glow (warm butter fading to transparent),
        //  2) the vertical yellow/cream stripe pattern underneath it.
        // Each colour band is 52px, so the repeat period is 104px. The four
        // stops create hard edges: cream 0-52px, then clear butter yellow 52-104px.
        // The glow alpha is eased down a touch so it does not wash out the now
        // stronger yellow in the centre of the page.
        backgroundImage: `
          radial-gradient(120% 90% at 50% 30%, rgba(246, 231, 168, 0.28), rgba(251, 246, 233, 0) 60%),
          repeating-linear-gradient(
            90deg,
            var(--cream) 0px,
            var(--cream) 52px,
            var(--butter) 52px,
            var(--butter) 104px
          )
        `,
      }}
    >
      {CLOUDS.map((c, i) => (
        <div
          key={i}
          className="ambient-cloud"
          style={{
            position: "absolute",
            top: c.top,
            left: c.left,
            width: c.w,
            height: c.h,
            // Per-cloud tempo and phase (the shared keyframe/easing is in the sheet).
            animationDuration: `${c.duration}s`,
            animationDelay: `${c.delay}s`,
            // A soft white haze that fades fully to transparent at the rim, so the
            // blob has no visible edge. Kept faint (opacity nudged down from 0.5 to
            // 0.4 now that the yellow stripe is stronger) so the clouds still read
            // as gentle haze without bleaching the brighter stripes beneath them.
            backgroundImage:
              "radial-gradient(closest-side, rgba(255, 255, 255, 0.4), rgba(255, 255, 255, 0) 72%)",
          }}
        />
      ))}
    </div>
  );
}
