import type { ReactNode } from "react";
import { invite, moreInfo } from "./invite";

/*
  Invitation.tsx
  ============================================================================
  The self-contained PORTRAIT invitation card, drawn to look like a piece of printed
  stationery. Presentational only: it takes no live state and runs no effects, so it
  stays a server component (no "use client"). A motion parent (Scene.tsx) sizes and
  positions the whole card from a wrapper, and drops the duck artwork in through the
  `ornament` slot.

  --- What the card looks like (two nested layers) ---
    1. STRIPED CARD BODY: a SQUARE-cornered rectangle (borderRadius 0, no border of
       its own) filled with vertical butter/cream stripes, drawn with a
       linear-gradient tile in the same spirit as art/Background.tsx. A soft warm
       drop shadow is what lifts it off the striped page behind it; the crisp square
       edge is deliberate, so the card reads like a real printed rectangle.
    2. FRILLY WHITE OVAL: a white (var(--card)) scalloped OVAL floats centered on
       the stripes with a clear margin of stripes on all four sides. It holds the
       ornament and every word of the copy, which are TOP-ALIGNED inside it (any
       slack lands at the bottom of the oval, not as a gap above the art).

  --- Why a scalloped ELLIPSE, drawn as inline SVG ---
  A CSS mask can only CARVE material away, so it can cut concave notches but not
  the CONVEX bumps that bulge OUTWARD like the reference frill. To get true
  outward bumps we draw the oval silhouette as one inline SVG path: a ring of
  bumps placed around an ellipse, each bump a smooth quadratic curve whose
  control point sits on a slightly LARGER ellipse so it always bulges outward
  (unambiguous, unlike an SVG arc whose sweep direction is easy to get wrong).
  Consecutive bumps meet at the baseline ellipse in a little cusp, which is
  exactly the scalloped "frill" read. The soft drop shadow rides the exact
  scalloped alpha via a CSS drop-shadow filter (a box-shadow would trace a plain
  rectangle and ignore the bumps).

  --- Why container-query units (cqw) for every size ---
  The card is a fixed 11:15 portrait box whose overall size is chosen by Scene.tsx
  (bounded by both the viewport width AND the free vertical space above the
  bottom duck+banner group). We mark the card as a query container and express the
  ornament size, all font sizes, and all spacing in cqw (1cqw = 1% of the card's
  width). The one thing NOT in cqw is the stripe tile, which is a plain percentage:
  see the long note on backgroundSize below for why an element's own cqw cannot
  resolve against itself. Because the card keeps a fixed aspect ratio,
  cqw is proportional to the card in BOTH dimensions, so the oval and every line
  of text scale together as ONE unit. Shrink the card (short/landscape phone) and
  the whole thing shrinks in lockstep, so nothing ever overflows the oval or the
  viewport. There are no fixed px font sizes that could spill on a short screen.
*/

// Nominal drawing space for the oval silhouette. The SVG stretches to the real
// oval region via preserveAspectRatio="none", so these are proportions, not
// pixels. The viewBox is nearly SQUARE (2000 x 2075, an aspect of about 0.96), which
// is what keeps each frill nearly circular: preserveAspectRatio="none" squashes the
// drawing into the oval region, so a viewBox far from the region's aspect would
// stretch every bump into an oval blob.
const VB_W = 2000;
const VB_H = 2075;

// How many frills ring the oval, and how far each one bulges past the baseline
// ellipse. Fifty small bumps give the soft, dense frill of the reference card.
const OVAL_BUMPS = 50;
const OVAL_BUMP = 50; // bulge depth in viewBox units (valley to bump apex)

// Build the scalloped-oval path once at module load (pure, deterministic).
// The scallop valleys ride a baseline ellipse; each bump's apex rides a slightly
// larger ellipse (baseline + OVAL_BUMP), so every bump is guaranteed to bulge
// OUTWARD. We connect valley i to valley i+1 with a quadratic curve through the
// outer control point, giving a smooth bump with a small cusp where bumps meet.
function ovalScallopPath(): string {
  const cx = VB_W / 2;
  const cy = VB_H / 2;

  // Baseline (valley) ellipse and the outer (bump apex) ellipse. A 2 unit pad
  // keeps even the outermost frill just inside the viewBox so it is never clipped.
  const rxBase = cx - OVAL_BUMP - 2;
  const ryBase = cy - OVAL_BUMP - 2;
  const rxTip = cx - 2;
  const ryTip = cy - 2;

  const step = (Math.PI * 2) / OVAL_BUMPS; // angle between neighbouring valleys
  const fx = (r: number, a: number) => (cx + r * Math.cos(a)).toFixed(2);
  const fy = (r: number, a: number) => (cy + r * Math.sin(a)).toFixed(2);

  // Start on the first valley, then sweep one bump per segment all the way round.
  const seg: string[] = [`M ${fx(rxBase, 0)} ${fy(ryBase, 0)}`];
  for (let i = 0; i < OVAL_BUMPS; i++) {
    const mid = (i + 0.5) * step; // bump apex sits half a step along, on the...
    const end = (i + 1) * step; // ...outer ellipse; segment ends on the next valley.
    seg.push(
      `Q ${fx(rxTip, mid)} ${fy(ryTip, mid)} ${fx(rxBase, end)} ${fy(ryBase, end)}`,
    );
  }
  seg.push("Z");
  return seg.join(" ");
}

const OVAL_PATH = ovalScallopPath();

export default function Invitation({
  ornament,
  className = "",
  showMoreInfoLink = true,
  dateLine = invite.date,
  timeLine = invite.time,
}: {
  ornament: ReactNode; // the parent-duck artwork; every caller supplies one
  className?: string; // lets a motion parent size and position the whole card
  // Whether to show the "Click for more info" link under the address. True on the live
  // invitation, where it is the way through to the /info screen. The PRINTABLE version
  // (/print) sets this false: on paper a "click" link is meaningless, and a printed
  // keepsake should carry only the invitation itself.
  showMoreInfoLink?: boolean;
  // The date and time printed on the card. They default to the values in invite.ts, so a
  // plain server-rendered caller (like /print) needs to pass nothing at all.
  //
  // The live scene overrides them because of demo mode (party.rollingDays): when the
  // countdown is rolling, the card must advertise the SAME day the clock is counting to,
  // or the two visibly contradict each other. The scene resolves both on the client via
  // useEventTime() and hands the answer down here.
  dateLine?: string;
  timeLine?: string;
}) {
  return (
    <div
      className={className}
      style={{
        // The card is a fixed 11:15 PORTRAIT box. Width comes from the parent
        // (Scene.tsx passes an explicit width sized to fit both the viewport
        // width and the free vertical space); height follows from the aspect
        // ratio, so the card can never grow taller than the space Scene budgeted.
        width: "100%",
        // Portrait aspect, now 11 / 15 (was 3 / 5): a WIDER and SHORTER card by
        // request (~10% wider, ~10% shorter). The copy is top-aligned into this
        // shorter oval below. Scene.tsx derives the card's height-limited width from
        // this same ratio, so if you retune it here, update the "* 11 / 15" term in
        // Scene's CARD_W too.
        aspectRatio: "11 / 15",
        position: "relative",
        // Mark the card as a query container so every child size below can be
        // written in cqw (1cqw = 1% of THIS card's width). container-type: size
        // is safe here because the card's size comes from width + aspectRatio,
        // not from its contents, so there is no size-feedback loop.
        containerType: "size",
        containerName: "invitecard",
        // SQUARE EDGE + SHADOW: the outer corners are square (borderRadius 0), so the
        // striped card reads as a crisp printed rectangle rather than a UI panel.
        // We keep a warm drop shadow so the card still floats off the striped page;
        // it is in cqw so it stays proportional at every card size.
        borderRadius: 0,
        boxShadow: "0 1.5cqw 4cqw rgba(120, 100, 50, 0.18)",
        // Clip the stripes to the square frame. The oval and its shadow live well
        // inside, so nothing we want to see is clipped.
        overflow: "hidden",
        // STRIPED FILL: vertical butter/cream stripes.
        //
        // WHY percentage tiling and NOT cqw: a container-query unit (cqw) resolves
        // against an element's nearest ANCESTOR container, never the element itself.
        // The card sets container-type on ITSELF, so cqw used in the card's OWN
        // background resolved against the viewport instead of the card, which made
        // the stripes huge on a wide screen (only ~3 showing). background-size in %
        // is relative to THIS element, so the count is fixed and card-relative no
        // matter the viewport or zoom. One tile = one cream half + one butter half;
        // at 10% wide, exactly 10 butter stripes span the card (always >= 5), which
        // matches the reference invite's density.
        backgroundImage:
          "linear-gradient(90deg, var(--cream) 0 50%, var(--butter) 50% 100%)",
        backgroundSize: "10% 100%",
        backgroundRepeat: "repeat",
      }}
    >
      {/*
        THE OVAL REGION. A centered box inset from the card edges so a thin margin
        of stripes still shows around the frilly oval on all four sides. The inset is
        kept TIGHT on purpose (3.5% of the card height top/bottom, 6% of the width
        left/right) so the white oval is as big as it can be: that is what buys room
        for the artwork plus nine lines of copy without shrinking the type. It holds
        the oval silhouette and the copy, both filling this region.
      */}
      <div style={{ position: "absolute", inset: "3.5% 6%" }}>
        {/*
          The scalloped white oval, behind the copy. It fills the oval region and
          carries a soft drop shadow that hugs the frilly edge (a drop-shadow
          filter follows the alpha of the path, unlike a box-shadow). aria-hidden
          because it is pure decoration.
        */}
        <svg
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            overflow: "visible",
            filter: "drop-shadow(0 1cqw 2.4cqw rgba(120, 100, 50, 0.16))",
          }}
        >
          <path d={OVAL_PATH} fill="var(--card)" />
        </svg>

        {/*
          THE COPY. TOP-ALIGNED inside the oval (see the container below), top to
          bottom, in the same order as the reference. Generous cqw side padding keeps
          every line inside the widest middle band of the ellipse so no text touches
          the scalloped edge. Font sizes and gaps are all in cqw, so the whole stack
          scales with the card.

          WHY THE FONT SIZES ARE THE ODD NUMBERS THEY ARE: they are not a type scale,
          they are TUNED so the full stack (artwork + nine lines) fits the 11:15 oval
          without any line touching the frilly border, with the longest small-caps line
          ("Celebrating the parents to be") as the binding constraint on width. If you
          change the card aspect or the size caps in Scene.tsx, the fit is no longer
          guaranteed and these need re-checking by eye. Colours and fonts come from the
          theme utility classes (font-serif = EB Garamond, font-script = Parisienne,
          text-ink / text-ink-soft).
        */}
        <div
          className="text-ink"
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            // TOP-ALIGNED, not centered: the parent artwork and the copy sit at the
            // TOP of the oval, so any leftover slack lands at the bottom (where the
            // "more info" link uses it) rather than opening a gap above the art.
            justifyContent: "flex-start",
            textAlign: "center",
            // A small 4% top padding sits the artwork close to the top of the oval.
            // NOTE CSS % padding is relative to WIDTH on every side, so the 11% sides
            // keep lines off the scalloped left/right edge and the 4% top/bottom keeps
            // the stack clear of the frilly top and bottom.
            padding: "4% 11%",
          }}
        >
          {/*
            Ornament slot: the ParentArt watercolor. Every caller passes one (the live
            invite through Scene, and the printable card directly), so it is required
            rather than optional and there is no empty-slot spacer to maintain.
          */}
          <div
            style={{
              marginBottom: "1.5cqw",
              display: "flex",
              justifyContent: "center",
            }}
          >
            {ornament}
          </div>

          {/* First line of copy under the artwork: small-caps serif ("He or She?"). */}
          <p
            className="font-serif uppercase tracking-[0.25em] text-ink-soft"
            style={{ fontSize: "3.3cqw", marginTop: "1.0cqw", marginBottom: "1.0cqw"}}
          >
            {invite.headlineTop}
          </p>

          {/* The playful script answer to that question ("Waddle it be?"). */}
          <p
            className="font-script text-ink"
            style={{ fontSize: "8.3cqw", marginBottom: "1.0cqw"}}
          >
            {invite.headlineScript}
          </p>

          {/* Lead-in, small caps. PLEASE JOIN US*/}
          <p
            className="font-serif uppercase tracking-[0.25em] text-ink-soft"
            style={{ fontSize: "2.9cqw" }}
          >
            {invite.joinLine}
          </p>

          {/* The centerpiece, large script. Sized so the longest line
              ("gender reveal") stays comfortably inside the oval's width. */}
          <p
            className="font-script text-ink"
            style={{ fontSize: "8.2cqw", margin: "1.2cqw 0", lineHeight: 1.05 }}
          >
            {invite.eventScript}
          </p>

          {/* Sub-line, small caps. This is the longest small-caps line
              ("Celebrating the parents to be"), so it is a touch smaller with tighter
              letter-spacing than the other small-caps lines and forced onto ONE line
              (whiteSpace nowrap). The reduced size keeps that single line inside the
              oval's usable width without touching the frilly edge. */}
          <p
            className="font-serif uppercase tracking-[0.15em] text-ink-soft"
            style={{ fontSize: "2.5cqw", whiteSpace: "nowrap" }}
          >
            {invite.celebrating}
          </p>

          {/* The couple, given the most prominence of the small-caps lines. */}
          <p
            className="font-serif uppercase tracking-[0.28em] text-ink"
            style={{ fontSize: "4.3cqw", marginTop: "2.2cqw" }}
          >
            {invite.parents}
          </p>


          {/*
            Date and time rendered as a single pipe-separated line, e.g.
            "WEDNESDAY | AUGUST 5 | 6:30 PM". We derive it from the date and time
            fields in invite.ts rather than hard-coding, so editing those updates this
            too. The date string ("Wednesday, August 5") splits on its comma into a
            weekday and a month/day part; the time drops a trailing ":00" for a more
            compact look, so a "6:00 PM" would render as "6 PM" while the real "6:30 PM"
            is left intact.
          */}
          {(() => {
            const [weekday, monthDay] = dateLine
              .split(",")
              .map((s) => s.trim());
            // "2:00 PM" -> "2 PM" for the terse banner-style line; other formats
            // (like "2:30 PM") are left intact so we never mangle a real time.
            const compactTime = timeLine.replace(/:00(?=\s*[AP]M)/i, "");
            const line = [weekday, monthDay, compactTime]
              .filter(Boolean)
              .join("  |  ");
            return (
              <p
                className="font-serif uppercase tracking-[0.22em] text-ink"
                style={{ fontSize: "2.9cqw", marginTop: "1.5cqw" }}
              >
                {line}
              </p>
            );
          })()}

          {/* Address line. */}
          <p
            className="font-serif uppercase tracking-[0.2em] text-ink-soft"
            style={{ fontSize: "2.6cqw", marginTop: "2.0cqw" }}
          >
            {invite.location}
          </p>

          {/* City, state and zip, under the street address. */}
          <p
            className="font-serif uppercase tracking-[0.2em] text-ink-soft"
            style={{ fontSize: "2.6cqw", marginTop: "1.2cqw" }}
          >
            {invite.cityStateZip}
          </p>

          {/* "Click for more info" link, UNDER the address, that navigates to the
              /info screen (directions, itinerary, photos). A plain <a>, not a router
              call, so it does an ordinary full navigation (the convention this modified
              Next build uses everywhere here: see the README). Gold + underlined so it
              clearly reads as a tappable link; sized in cqw so it scales with the card.
              Because the copy is top-aligned, this extra line simply uses the slack at
              the bottom of the oval.

              Omitted entirely on the printable card (/print), where a "click" link would
              be meaningless on paper. */}
          {showMoreInfoLink ? (
          <a
            href="/info"
            className="font-serif uppercase tracking-[0.2em]"
            style={{
              fontSize: "2.6cqw",
              marginTop: "2.4cqw",
              color: "var(--gold)",
              textDecoration: "underline",
              textUnderlineOffset: "0.25em",
            }}
          >
            {moreInfo.linkLabel}
          </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
