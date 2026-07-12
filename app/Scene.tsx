"use client";

/*
  Scene.tsx
  ============================================================================
  Phase 3: the scene orchestrator. This is the single component that plays the
  whole opening animation, in order, and then leaves the finished invitation on
  screen with a live countdown. It owns ONLY the choreography (positions, timing,
  z-order). Every piece of art and every word of copy lives in the Phase 1/2
  components it composes, so this file never draws or writes anything itself.

  Why "use client": framer-motion animates in the browser and we read the real
  wall clock (the child Countdown) plus a user tap to begin. None of that exists
  on the server, so the whole orchestrator is a client component.

  ---------------------------------------------------------------------------
  THE TWO RENDER PHASES (read this first)
  ---------------------------------------------------------------------------
  This component paints one of two things:

    1. LANDING (started === false): a full-screen tap target showing the closed
               envelope art and a serif prompt. Rendered on the server AND on the
               first client paint, identically, so hydration is clean. The sequence
               does NOT auto-start; it waits here for an explicit gesture.
    2. ANIMATED (started === true): the ordered stage machine below plays the full
               opening for EVERYONE who taps, then leaves the finished invitation
               with a live countdown. There is no Replay control: to see the
               opening again a visitor simply revisits the invitation.

  (There used to be a third phase in front of these, gated on a `mounted` flag, which
  painted nothing but the background until React hydrated. It made the invitation a
  BLANK PAGE on a slow connection and unreadable with JavaScript off. It is gone; see
  the note at the `started` declaration.)

  Because the opening is now gated behind a deliberate user tap, it plays the same
  way for every visitor regardless of prefers-reduced-motion. The tap IS the
  consent, so there is no separate reduced-motion (no-motion) branch anymore.

  ---------------------------------------------------------------------------
  THE STAGE MACHINE
  ---------------------------------------------------------------------------
  The sequence is a plain, ordered list of named stages. When the visitor taps to
  begin (started flips true) we schedule one setTimeout per stage that flips a
  single `stage` string in state at the right moment (all times derive from
  `timing` in invite.ts, converted seconds->ms). Because the stages are strictly
  ordered, every actor decides where it should be by asking "have we reached stage
  X yet?" (see `reached` below) rather than by holding its own animation state.
  That keeps each actor's target in one place and lets a later polish agent retune
  a single stage without touching the others.

  The envelope does NOT glide in from anywhere. It is born closed at dead center,
  exactly where the visitor saw (and tapped) it on the landing, and it opens IN
  PLACE. That means DRAG and SETTLE are VESTIGIAL pre-open beats: no actor moves during
  them, and nothing ever asks `reached("DRAG")` or `reached("SETTLE")`. They survive only
  as ordering placeholders ahead of OPEN.

  So `timing.dragStart` and `timing.dragDur` do NOT control the pause between the tap and
  the flap, whatever their names suggest. That pause is `timing.open` alone, an absolute
  offset from the tap. The two drag values have no effect of their own. What they CAN do
  is push SETTLE past OPEN if you enlarge them, which used to rewind the animation, and is
  why the scheduler now clamps the stage monotonically (see the timeline effect below).

  Stage        Trigger (seconds)                 What is on screen
  -----------  --------------------------------  ---------------------------------
  IDLE_START   0                                 The closed envelope sitting at dead
                                                 center (no jump from the landing).
  DRAG         timing.dragStart (0.15)           Vestigial beat. Nothing moves; the
                                                 envelope is still closed at center.
  SETTLE       dragStart + dragDur (0.65)        Vestigial beat. Still the closed
                                                 envelope at center, about to open.
  OPEN         timing.open (1.0)                 Envelope flap swings open in place;
                                                 the card slides up out of the
                                                 envelope mouth, zooming to full
                                                 size, and confetti rains down.
  RECEDE       timing.recede (1.8)               Envelope fades and shrinks away
                                                 BEHIND the card.
  HOLD         recede + 1.0 (2.8)                Just the finished card.
  BANNER       timing.bannerStart (3.0)          Baby duck and the countdown banner
                                                 run in from off the left edge; the
                                                 banner is faster, so it arrives
                                                 first and the duck waddles in behind.
  PARKED       bannerStart + bannerDur (8.5)     Baby + banner at rest, bottom
                                                 center; countdown keeps ticking.
*/

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { useCallback, useEffect, useRef, useState } from "react";

import Background from "./art/Background";
import BabyDuck from "./art/BabyDuck";
import Envelope from "./art/Envelope";
import Banner from "./art/Banner";
import Invitation from "./Invitation";
import Countdown from "./Countdown";
// `invite` is used only by the <noscript> fallback on the landing, which prints the
// essential details as plain text for a visitor whose JavaScript never runs.
import { invite, timing, ui } from "./invite";
import { useEventTime } from "./eventTime";

/*
  The ordered stage list. `reached(stage)` compares the current stage's position
  in this array against a target's position, so ONLY the ordering here matters,
  never the string values themselves.
*/
const STAGE_ORDER = [
  "IDLE_START",
  "DRAG",
  "SETTLE",
  "OPEN",
  "RECEDE",
  "HOLD",
  "BANNER",
  "PARKED",
] as const;

type Stage = (typeof STAGE_ORDER)[number];

/*
  ---------------------------------------------------------------------------
  DERIVED SUB-STAGE BEATS (all in SECONDS, all sourced from `timing`)
  ---------------------------------------------------------------------------
  The reveal half needs a few finer moments than the eight named stages give us
  (a flap that opens just before the card, a fade that finishes before the hold).
  Rather than invent unrelated magic numbers, every beat here is carved OUT of an
  existing gap in `timing`, so if the owner retimes invite.ts these stay in
  proportion. Kept in one block on purpose.
*/

// The pause we leave between RECEDE and HOLD so the envelope has visibly finished
// fading out behind the card before the hold begins. Used BOTH to schedule the HOLD
// stage below and to size the envelope's recede fade, so the two can never drift
// apart.
const RECEDE_TO_HOLD_S = 1.0;

// The card should look like it comes OUT of the envelope, so the flap (Envelope's
// own ~450ms CSS swing, which fires the instant we hit OPEN) must lead the card.
// The card waits this long before it springs up. A fraction of the OPEN->RECEDE
// gap keeps the lead proportional if the owner moves those stages.
const OPEN_LEAD_S = (timing.recede - timing.open) * 0.3;

// How long the envelope takes to fade + shrink away behind the card once the card
// has emerged. A fraction of the RECEDE->HOLD gap so it settles comfortably
// before the hold, never still fading once the card is meant to stand alone.
const RECEDE_FADE_S = RECEDE_TO_HOLD_S * 0.6;

/*
  Every stage's trigger time in SECONDS, all derived from `timing` so the owner
  tunes the whole sequence from invite.ts alone. IDLE_START is the initial state
  so it has no timer. The two derived boundaries are SETTLE (a vestigial pre-open
  beat: it just lands a short pause between the tap and the flap) and HOLD (which
  waits out the envelope's fade so it is visibly gone before the long hold).
  Kept as one block on purpose.
*/
const STAGE_AT_SECONDS: Record<Exclude<Stage, "IDLE_START">, number> = {
  DRAG: timing.dragStart,
  SETTLE: timing.dragStart + timing.dragDur,
  OPEN: timing.open,
  RECEDE: timing.recede,
  // Small beat: let the envelope finish fading out first (see RECEDE_TO_HOLD_S).
  HOLD: timing.recede + RECEDE_TO_HOLD_S,
  BANNER: timing.bannerStart,
  PARKED: timing.bannerStart + timing.bannerDur,
};

/*
  ---------------------------------------------------------------------------
  Shared layout constants (percent / vw / vh, never fixed pixels)
  ---------------------------------------------------------------------------
  Choreography is expressed in viewport units so it survives phone-to-desktop
  widths. The polish agent will refine responsiveness, but nothing here should
  break on a narrow screen. `clamp()` keeps each actor a sensible size at both
  extremes.
*/
const ENVELOPE_W = "clamp(170px, 34vw, 260px)"; // envelope box width
// The baby duckling box width, now expressed in CONTAINER QUERY WIDTH units (cqw)
// of the bottom group's query container (see GROUP_W / the container wrapper in the
// bottom actor). 1cqw = 1% of the group container width, and that container is
// bound to 0.9 * CARD_W, so the baby scales in lockstep with the invitation card
// instead of the raw viewport. Kept deliberately small (18cqw): the baby art is TALL
// (496x704), and the card's height is capped so it always clears this bottom group,
// so a shorter baby frees vertical budget and lets the invitation card grow. The row
// budget is baby 18 + gap 3 + placard 71 = 92cqw, so the row sits comfortably INSIDE
// the container with a little slack on each side. See the arithmetic by GROUP_W below.
const BABY_W = "18cqw"; // baby duckling box width, as a share of the group container
// NOTE: the invitation card's width (CARD_W), its vertical centre (CARD_CENTER_TOP)
// and the non-overlap budget are defined AFTER GROUP_BOTTOM below, because they are
// derived from it. See the "INVITATION CARD SIZING + NON-OVERLAP BUDGET" block.

// Where the invitation card is born: a little BELOW its final centered rest, so
// as it rises it reads as sliding UP and OUT of the (centered) envelope mouth.
// Kept small and in vh so it stays proportional on any height. Paired with the
// subtle zoom below (the card also grows from CARD_EMERGE_SCALE up to full size).
const CARD_EMERGE_DROP = "7vh";
// The card's starting scale as it emerges from the envelope mouth: small, so it
// looks like it is being drawn out of the envelope, then it zooms to full (1.0)
// as it rises to center. Kept subtle (about half size, not a tiny speck) so the
// zoom reads as a gentle grow, not a pop.
const CARD_EMERGE_SCALE = 0.5;

/*
  ---------------------------------------------------------------------------
  BABY-DUCK RUN-IN + IDLE (the BANNER and PARKED stages only)
  ---------------------------------------------------------------------------
  These drive the second half of the show: the baby duck and the countdown banner
  both run in from off the left edge, then park at bottom center and idle while the
  countdown ticks. There is no longer any drawn string tying the two together (it
  was removed from Banner.tsx because it read as a stray line), so the baby simply
  LEADS the banner in as a pair of independent actors. All offsets are in vw / vh
  (never fixed pixels) and every timing sub-beat is carved out of
  timing.bannerStart / timing.bannerDur so retiming the run in invite.ts keeps the
  whole entrance in proportion.
*/

// Where the baby + banner rest: near the BOTTOM edge, closer than before (lowered
// from clamp(3,5,6)vh, so the duck + countdown sit lower on the screen).
// vh only, so it scales with viewport height; the small floor keeps them from ever
// kissing the very bottom edge on a tiny screen.
const GROUP_BOTTOM = "clamp(1vh, 2vh, 2.5vh)";

/*
  ---------------------------------------------------------------------------
  INVITATION CARD SIZING + NON-OVERLAP BUDGET
  ---------------------------------------------------------------------------
  The redesigned card (Invitation.tsx) is a fixed 11:15 PORTRAIT box: its HEIGHT is
  always width * 15/11 (wider and shorter than the old 3:5). The hard requirement is
  that the opened card must NEVER
  cover the baby duckling + countdown banner parked at the bottom, on ANY screen,
  including a short landscape phone (the worst case, e.g. 700x360).

  The trick: instead of centering the card at 50vh (which is impossible to keep
  clear of a real ~150px bottom group on a 360px-tall screen without shrinking the
  card to nothing), we reserve a keep-out band at the bottom, reserve a small
  margin at the top, and let the card live in the BAND between them, centered
  within that band. On tall screens the band is centered near 50vh (so the card
  still looks centered); on short screens the band's centre naturally sits higher,
  which nudges the card up and guarantees clearance. All of this is expressed in
  viewport units + a couple of px floors, so it holds at every size with no JS.

  THE BUG THIS FIXES. The bottom group's reserved height used to be a FIXED guess in
  px/vh, e.g. clamp(85px, 11vh, 120px). But the group has no fixed height: the baby and
  the countdown are BOTH sized in container units off GROUP_W, which is 0.9 * CARD_W,
  so the group's real height SCALES WITH THE CARD. On screens where the real group grew
  taller than that fixed guess, the group's top pushed up into the card's band and the
  card sat on top of the countdown. Browser zoom changed which cap in the min() won,
  so the overlap appeared and disappeared depending on zoom. The reserve has to TRACK
  the card, not guess at it.

  THE FIX: express the reserve as a fraction of CARD_W, then solve the resulting
  circular dependency (W depends on the reserve, the reserve depends on W) in CLOSED
  FORM so it is still pure CSS with no JS:

    Let  W  = CARD_W
         k  = GROUP_H_RATIO, the group's height as a fraction of W (see below)
         H' = HEIGHT_FREE = 100dvh - GROUP_BOTTOM - CARD_GROUP_GAP - TOP_KEEPOUT
              (every bit of vertical space EXCEPT the group's own height)

    When the card is height-bound it exactly fills the band:
         band = H' - k*W               (free height minus the group's REAL height)
         W    = band * 11/15           (the 11:15 aspect: width = height * 11/15)
      => W    = (H' - k*W) * 11/15
      => W * (1 + (11/15)k) = (11/15) * H'
      => W = [ (11/15) / (1 + (11/15)k) ] * H'          <-- W_FACTOR below

    W no longer mentions the reserve, so the reserve can now be derived FROM W with no
    loop: BOTTOM_GROUP_RESERVE = k * W. The card is centred in the band, and the band
    is exactly what is left after the group's REAL height, so the card can never reach
    the group at any viewport size or zoom level.

  WHY k = 0.32 safely covers the real group. Everything in the group is a share of
  GROUP_W = 0.9 * CARD_W, so every part of it is a fixed fraction of W:
    - Baby: BABY_W = 18cqw of GROUP_W = 0.162 * W wide, and the painting is 1.42x as
      tall as it is wide (496x704), so about 0.23 * W tall.
    - Countdown placard: 1em = GROUP_FONT = 3.6cqw of GROUP_W = 0.0324 * W. Its content
      runs about 7.4em tall (padding 2.16 + a two-line title 2.4 + gap 0.46 + the clock
      2.4), so about 0.24 * W tall.
  The taller of the two is ~0.24 * W, so k = 0.32 leaves roughly a third of headroom for
  the border, the shadow, and any extra wrap. Crucially every one of these ratios is
  SCALE INVARIANT (each is a share of the same GROUP_W), so the title wraps and the group
  stacks identically at every card size and at every browser zoom level. That is exactly
  what makes the duck and the countdown resize in lockstep with the invite.
*/
const TOP_KEEPOUT = "4vh"; // small margin so the card never touches the top edge
const CARD_GROUP_GAP = "3vh"; // guaranteed clear gap between card and group

// The bottom group's height as a fraction of CARD_W (see the derivation above).
const GROUP_H_RATIO = 0.32;

// Every bit of vertical space EXCEPT the group's own height. 100dvh (dynamic viewport
// height) tracks the real visible height on mobile as the URL bar shows/hides.
const HEIGHT_FREE = `calc(100dvh - ${GROUP_BOTTOM} - ${CARD_GROUP_GAP} - ${TOP_KEEPOUT})`;

// The closed-form height-bound width: (11/15) / (1 + (11/15)*k). About 0.594 at k=0.32.
const W_FACTOR = 11 / 15 / (1 + (11 / 15) * GROUP_H_RATIO);

// The card width: the smaller of the two "pretty size" caps (96vw phone width, 32rem
// desktop cap) and the closed-form height-bound width above. Because the height-bound
// term already accounts for the group's real height, no cap here can ever cause an
// overlap.
const CARD_W = `min(96vw, 32rem, calc(${HEIGHT_FREE} * ${W_FACTOR.toFixed(4)}))`;

// The group's real height, DERIVED from the card so it can never be underestimated.
const BOTTOM_GROUP_RESERVE = `calc(${CARD_W} * ${GROUP_H_RATIO})`;
// Total space reserved up from the viewport bottom that the card must stay above.
const BOTTOM_KEEPOUT = `calc(${GROUP_BOTTOM} + ${BOTTOM_GROUP_RESERVE} + ${CARD_GROUP_GAP})`;
// The vertical band the card may occupy, from TOP_KEEPOUT down to the keep-out.
const CARD_BAND_H = `calc(100dvh - ${BOTTOM_KEEPOUT} - ${TOP_KEEPOUT})`;
// Where the card's own centre is pinned: the middle of that band (the wrapper below
// keeps -translate-y-1/2 to centre the card box on this point).
const CARD_CENTER_TOP = `calc(${TOP_KEEPOUT} + (${CARD_BAND_H}) / 2)`;

/*
  ---------------------------------------------------------------------------
  BOTTOM GROUP WIDTH (the baby + banner), DERIVED FROM THE CARD WIDTH
  ---------------------------------------------------------------------------
  HARD INVARIANT: the bottom group (baby duckling + countdown banner) must
  ALWAYS be visibly NARROWER than the invitation card, on EVERY screen size. We
  guarantee this by construction, not by hoping fixed pixels stay small enough:
  the group is bound to a fraction of CARD_W itself, so it can never outgrow the
  card no matter how far the card shrinks (a short landscape phone can squeeze the
  card down to about 140px wide, where the OLD fixed ~180px+ banner would have been
  WIDER than the card).

  GROUP_W is the width of a CSS query container (containerType inline-size) that we
  wrap the bottom flex row in. Everything inside that container is then sized in
  container units (cqw = 1% of GROUP_W) or in em off a font-size that is itself set
  in cqw, so the baby, the banner placard, and the countdown all scale DOWN in
  lockstep as the card shrinks (and, because a browser zoom scales every CSS unit
  uniformly, they stay locked to the invite at any zoom level too).

  The row budget: the baby is 18cqw, the gap 3cqw, and the countdown placard is a
  FIXED 71cqw (18 + 3 + 71 = 92cqw), so the row is 92% of GROUP_W and is centred in
  it. The placard used to flex to fill the remaining 79cqw; it was pinned to 71cqw
  (79 * 0.9) to make the countdown ~10% narrower, and GROUP_FONT was cut
  by the same 10% below so the placard's text and padding shrink with it. Together
  that makes the whole countdown about 10% smaller while the duck is untouched.

  Because GROUP_W is literally 0.9 * CARD_W, the group is always 90% of the card
  width, hence always narrower than the card at every size. There is no size at which
  the group can equal or exceed the card, because the relationship is a fixed 0.9
  multiplier in pure CSS calc().
*/
const GROUP_W = `calc(${CARD_W} * 0.9)`;

// The base font-size for everything inside the group, set in cqw so it tracks the
// group container width (hence the card width). Banner.tsx and Countdown.tsx size all
// of their internals in em, so this ONE number drives the countdown's text, padding,
// radius and gaps. It was cut 10% (4cqw -> 3.6cqw) to make the countdown ~10% smaller
// paired with the placard's 71cqw width below, the whole countdown shrinks
// ~10% while the baby duck (sized by BABY_W) is left alone. It is applied to a
// DESCENDANT of the container (the flex row), never the container element itself,
// because an element's own cqw resolves against its ANCESTOR container, not itself.
const GROUP_FONT = "3.6cqw";

// The countdown placard's width, as a fixed share of GROUP_W. Pinned (rather than
// letting it flex to fill) so it can be made deliberately smaller: 71cqw is 79cqw * 0.9,
// i.e. 10% narrower than the space it used to fill. Baby 18 + gap 3 + placard 71 =
// 92cqw, so the row is centred inside GROUP_W with a little slack on each side.
const BANNER_W = "71cqw";

// The gap between the baby and the banner, also in cqw so it shrinks with the group.
// Part of the baby 18 + gap 3 + placard 71 = 92cqw budget, so the row sits inside
// GROUP_W (centred, with a little slack each side) and can never overflow it.
const GROUP_GAP = "3cqw";

// The container name, so the containment is explicit and self-documenting even
// though our cqw usages here would resolve to the nearest container anyway.
const GROUP_CONTAINER = "babygroup";

// The run-in start. Both actors begin fully off the LEFT edge (negative vw) and travel
// to their resting slot (x:0). They share the SAME off-screen start; the banner pulls
// AHEAD during the run purely because it slides in faster than the duck (see
// BANNER_SLIDE_DUR_S), so the countdown arrives first and the slower duck waddles in
// behind it.
const RUN_IN_FROM_VW = -96; // vw: the shared off-screen start for both actors

// RUN cadence. While running in, the duck does a quick, shallow vertical bob that
// reads as fast little steps, plus a small forward lean into the direction of
// travel (it faces and moves RIGHT, so the lean is a few positive/clockwise
// degrees). Faster and deeper than the idle bob so the run looks lively. The step
// period is carved from bannerDur, giving roughly a fixed number of steps across
// the run no matter how the owner retimes it.
// The bob and lean were BOTH dialled back (bob -1.5vh -> -0.8vh, lean 6 -> 3 degrees)
// because the run read as choppy: a tall bob repeated many times over the run makes the
// duck look like it is jittering rather than waddling. A shallower lift plus a gentler
// lean, spread over the now-longer bannerDur, gives a smooth waddle.
const RUN_BOB = "-0.8vh"; // step lift on each stride (up is negative); gentle, not jumpy
const RUN_LEAN = 3; // degrees of forward (clockwise) lean while running
// Fewer, slower strides across the run (was bannerDur / 8). With the longer bannerDur
// this makes each step noticeably calmer instead of a rapid flutter.
const RUN_STEP_PERIOD_S = timing.bannerDur / 5;

// IDLE bob at rest (PARKED). Deliberately slow and tiny so the parked scene stays
// alive under the ticking countdown without being distracting. Loops forever.
const IDLE_BOB = "-0.7vh"; // gentle rise on each idle breath
const IDLE_PERIOD_S = 2.4; // seconds per idle bob cycle (slow = calm, not busy)

// BANNER sway. Purely a motion flourish now that the tow-string is gone: the placard
// pivots about its own TOP-LEFT corner (transformOrigin is set to that corner below),
// which still reads as a card swinging from a hook. It swings a few degrees while it
// slides in, then a much smaller amount forever at rest.
const BANNER_SWAY_RUN = 4; // degrees of swing while moving (kept small: a wider swing
//                            made the slide-in read as choppy)
const BANNER_SWAY_IDLE = 2.2; // degrees of the gentle pendulum at rest
const BANNER_SWAY_PERIOD_S = 2.8; // seconds per idle pendulum cycle (slow)

// How long the countdown placard takes to fade away once the clock reaches zero. Slow
// and gentle on purpose: the placard should drift out of the scene, not blink off.
const COUNTDOWN_FADE_OUT_S = 1.6;

// The countdown banner slides in FASTER than the duck (the DUCK is the
// slower of the two). This is the banner's travel time: a fraction of the duck's run
// (timing.bannerDur), so the banner reaches its resting slot well before the duck,
// which is still waddling in behind it.
const BANNER_SLIDE_DUR_S = timing.bannerDur * 0.65;

// Z-order. Background lives at -z-10 (set inside Background). The envelope must
// end up BEHIND the card during RECEDE, so it sits below the card at all times.
const Z_ENVELOPE = 10;
const Z_BABY = 15;
const Z_CARD = 30;

export default function Scene({
  // The parent-duck artwork dropped into the TOP of the invitation card (the card's
  // ornament slot). REQUIRED: every route passes its own ParentArt, so there is no
  // fallback to maintain and the card can never render without its art.
  ornament,
}: {
  ornament: ReactNode;
}) {
  // The event instant and the date/time lines printed on the card, resolved together in
  // one place. In demo mode (party.rollingDays) both are re-derived on the client so the
  // countdown never expires; with rollingDays unset these are simply the values from
  // invite.ts. Threading BOTH from a single source is deliberate: the card advertising
  // one date while the clock counts to another is the exact bug this prevents.
  const { targetUtcMs, dateLine, timeLine } = useEventTime();

  // The current stage. Starts at IDLE_START on both server and first client paint
  // (deterministic, no hydration surprises), then advances via the timers below
  // once the visitor taps to begin.
  const [stage, setStage] = useState<Stage>("IDLE_START");

  // Has the visitor tapped the landing to begin? false initially, so the sequence
  // NEVER auto-starts: we show the landing and wait for an explicit gesture. Once
  // true it stays true for the life of this mount. The timeline effect below is gated
  // on this, so no timers are scheduled until the tap.
  //
  // NOTE: `started` is false on the SERVER and on the first client paint alike, which
  // is what lets the landing be server-rendered (see the LANDING branch below). There
  // used to be an extra `mounted` gate here that painted nothing but the striped
  // Background until React hydrated. That made the invitation a BLANK PAGE on a slow
  // connection, and completely unreadable if JavaScript never ran: the date and the
  // address existed nowhere in the HTML. The gate was a leftover from when the first
  // render depended on a browser-only value; it no longer does, so it is gone.
  const [started, setStarted] = useState(false);

  /*
    Has the countdown reached zero? Once the party moment passes there is nothing left
    to count down to, so the countdown PLACARD fades away and only the baby duck stays
    parked at the bottom. Without this the banner would sit there forever showing a dead
    00 / 00 / 00 / 00, which is the one thing a live invitation should never do.

    The flag is set by Countdown's `onComplete`, which it fires exactly once when it
    crosses into the done state (see Countdown.tsx). Two cases fall out of this for free:
      - The clock runs out while someone is watching: the placard fades out under them.
      - Someone opens the invite AFTER the party: Countdown reads the wall clock in its
        mount effect, so it is already done within the first frames, long before the
        banner is due to slide in at timing.bannerStart. The placard therefore never
        appears at all (no flash of zeros), while the duck still waddles in as usual.

    Never reset: `started` is a one-way flip and there is no replay control, so once the
    party is over the countdown stays gone for the life of the mount.
  */
  const [countdownDone, setCountdownDone] = useState(false);

  // Stable identity so Countdown's effect (which lists onComplete in its deps) does not
  // re-subscribe on every render of this component.
  const handleCountdownDone = useCallback(() => setCountdownDone(true), []);

  // Guards the reveal confetti so it fires AT MOST once, even though the effect below
  // re-runs on every stage change. A ref (not state) because flipping it must not
  // trigger a re-render. See the effect for why it is latched AFTER the dynamic import
  // rather than before it.
  const confettiFiredRef = useRef(false);

  // Start the sequence. Called by the landing tap, and only ever once: `started` is a
  // one-way flip and there is no Replay control (to watch the opening again a visitor
  // simply revisits the invitation, which returns them to the tap-to-open screen).
  // Because this only fires from an explicit user gesture, the animation plays for
  // EVERYONE, reduced-motion preference or not: the tap is the consent.
  const play = useCallback(() => setStarted(true), []);

  // Schedule the stage changes once the show starts. Every stage after IDLE_START gets
  // one setTimeout; we collect the ids and clear them all on cleanup, so a fast
  // navigation away can never fire setStage after unmount. Nothing is scheduled until
  // `started` is true, so the landing sits still with no timers running behind it.
  useEffect(() => {
    if (!started) return;

    const ids = (
      Object.entries(STAGE_AT_SECONDS) as [Stage, number][]
    ).map(([name, seconds]) =>
      // seconds -> ms. Times are relative to this run, never Date.now()/random, so the
      // sequence is identical on every load.
      setTimeout(
        () =>
          // MONOTONIC CLAMP: only ever move the stage FORWARD.
          //
          // Each stage gets its own independent absolute timer, and every actor asks
          // `reached(X)` (an index comparison into STAGE_ORDER) to decide where it should
          // be. So a plain `setStage(name)` lets a late-firing timer for an EARLIER stage
          // drag the whole scene backwards: `opened` flips back to false, the flap shuts,
          // and the card retracts into the envelope mid-reveal.
          //
          // That is not hypothetical. invite.ts explicitly invites you to retune `timing`,
          // and any out-of-order value gets you there: set `bannerStart` earlier than the
          // derived HOLD, or `dragDur` long enough to push SETTLE past `open`, and the
          // animation rewinds. Clamping here means a mis-ordered config can only ever make
          // a stage land early, never un-happen.
          setStage((current) =>
            STAGE_ORDER.indexOf(name) > STAGE_ORDER.indexOf(current) ? name : current,
          ),
        Math.max(0, seconds * 1000),
      ),
    );

    return () => ids.forEach(clearTimeout);
  }, [started]);

  // "Have we reached stage X yet?" Used by every actor to pick its target. Because
  // STAGE_ORDER is strictly ordered, this is just an index comparison.
  const rank = STAGE_ORDER.indexOf(stage);
  const reached = (name: Stage) => rank >= STAGE_ORDER.indexOf(name);

  // Named booleans read more clearly at the actor call sites below.
  const opened = reached("OPEN"); // flap open + card emerging
  const receded = reached("RECEDE"); // envelope fading out behind the card
  const bannerIn = reached("BANNER"); // baby + banner have entered
  const parked = reached("PARKED"); // baby + banner have settled at bottom center
  // The baby duck "runs" only during the BANNER run-in stage; at PARKED it switches
  // to the slow idle bob. Keying off the exact stage (not cumulative `reached`) means
  // the fast step cadence stops the instant it arrives and never bleeds into rest.
  const running = stage === "BANNER";

  /*
    -------------------------------------------------------------------------
    A SCREEN-WIDE CONFETTI SHOWER AT THE REVEAL (OPEN stage)
    -------------------------------------------------------------------------
    The instant the card springs out of the envelope (the OPEN stage, where
    `opened` first goes true) we fire a shower of confetti across the WHOLE screen
    in the theme colours (several bursts spread along the top edge, raining down).
    This effect is declared BEFORE any early return so React
    always calls the same hooks in the same order on every render; all of the actual
    gating happens inside.

    Gating, in order:
      - !started: do nothing on the landing (no tap yet). The sequence never reaches
        OPEN before the tap, but we gate explicitly so the puff can never fire behind
        the landing screen.
      - !opened: do nothing until we actually reach the reveal.
      - confettiFiredRef: fire AT MOST once per run (the effect re-runs on every
        later stage change, but the ref latches after the first shot; play() clears
        it so a fresh run gets its own puff).

    Because the show only plays after an explicit tap, the puff now plays for
    EVERYONE who taps, regardless of prefers-reduced-motion.

    canvas-confetti is imported DYNAMICALLY inside the effect so the library only
    ever loads in the browser, keeping server-side rendering safe (it touches
    window/document at module scope). A cancelled flag covers the case where the
    component unmounts during the async import.
  */
  useEffect(() => {
    if (!started) return; // still on the landing: no tap yet
    if (!opened) return; // not at the reveal yet
    if (confettiFiredRef.current) return; // already fired this run
    let cancelled = false;
    import("canvas-confetti").then((mod) => {
      // Bail if this effect was torn down while the chunk was still downloading.
      if (cancelled) return;

      // Latch HERE, after the await, rather than before it. Latching before the import
      // meant a teardown-and-rerun (React StrictMode's double-invoke in dev, a Fast
      // Refresh, or any future remount) would set the flag, cancel the in-flight
      // import, then early-return on the flag it had just set: the confetti never fired
      // at all. Production never double-invokes, which is exactly why this hid. Setting
      // it at the moment we are actually about to fire keeps the "at most once"
      // guarantee without that hole.
      if (confettiFiredRef.current) return;
      confettiFiredRef.current = true;

      const confetti = mod.default;
      // Gender-neutral theme palette only (butter, cream, mint, gold, white).
      // No pink or blue by design.
      const colors = ["#f6e7a8", "#fbf6e9", "#cfe3cf", "#c9a24b", "#ffffff"];
      // A screen-WIDE shower rather than one centered puff (the confetti
      // should fall everywhere, not just over the envelope/card). We fire several
      // bursts spaced across the full width, each launched from just above the top
      // edge and aimed straight DOWN (angle 270), so gravity rains them across the
      // whole viewport top-to-bottom. A longer `ticks` lets each piece survive the
      // full fall instead of fading mid-screen. The tap to begin is an explicit user
      // gesture, so this is always wanted (we do NOT self-suppress for reduced
      // motion here).
      const xs = [0.1, 0.3, 0.5, 0.7, 0.9]; // launch columns across the width
      xs.forEach((x) => {
        confetti({
          particleCount: 45,
          startVelocity: 38,
          spread: 90,
          angle: 270, // straight down, so it rains from the top edge
          gravity: 1.1,
          scalar: 0.9,
          ticks: 280, // live long enough to fall the full screen height
          origin: { x, y: 0 }, // along the very top, spread across the whole width
          colors,
          disableForReducedMotion: false,
        });
      });
    });

    return () => {
      cancelled = true;
    };
  }, [started, opened]);

  /*
    -------------------------------------------------------------------------
    PHASE 1: THE LANDING (server-rendered, until the visitor taps)
    -------------------------------------------------------------------------
    A single large tap/click target that fills the screen: the striped Background,
    the closed envelope art centered, and a serif "Tap to open" prompt beneath it
    that breathes with a gentle pulse. Using a real <button> makes the whole area
    keyboard-activatable (Enter/Space) and focusable for free, so it is accessible
    without hand-rolling role/tabIndex/onKeyDown. Tapping calls play(), which starts
    the sequence for EVERY visitor (the gesture is the consent, so a reduced-motion
    preference does not short-circuit it).

    THIS BRANCH IS SERVER-RENDERED, and that is the whole point. `started` is false on
    the server and on the first client paint alike, and nothing in here reads a
    browser-only value, so the markup hydrates byte-for-byte. Previously an extra
    `mounted` gate withheld all of this until React had hydrated, which meant the
    server sent a BLANK striped page: a guest on a slow phone stared at an empty
    yellow screen while the bundle downloaded, and a guest without JavaScript could
    never read the invitation at all. Now the envelope and the prompt arrive in the
    very first byte of HTML.

    The <noscript> block below is the hard floor beneath that: if JavaScript never
    runs, the tap can never work, so the essential details are printed as plain text.
    An invitation that cannot tell you when and where is not an invitation.
  */
  if (!started) {
    return (
      <button
        type="button"
        onClick={play}
        aria-label={ui.tapToOpenAria}
        className="relative block min-h-dvh w-full cursor-pointer overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-inset"
      >
        <Background />

        {/* No JavaScript: the envelope can never be opened, so give the guest the
            invitation in plain text rather than a pretty envelope that does nothing. */}
        <noscript>
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center"
            style={{ zIndex: 50, width: "min(90vw, 30rem)" }}
          >
            <div
              className="font-serif text-ink"
              style={{
                background: "var(--card)",
                border: "1px solid var(--gold)",
                borderRadius: "1rem",
                padding: "1.75rem 1.5rem",
                boxShadow: "0 6px 22px rgba(120, 100, 50, 0.16)",
                lineHeight: 1.6,
              }}
            >
              <p style={{ fontSize: "1.6rem", marginBottom: "0.75rem" }}>
                {invite.eventScript}
              </p>
              <p>{invite.celebrating}</p>
              <p style={{ fontWeight: 600 }}>{invite.parents}</p>
              <p style={{ marginTop: "0.75rem" }}>
                {invite.date} at {invite.time}
              </p>
              <p>{invite.location}</p>
              <p>{invite.cityStateZip}</p>
            </div>
          </div>
        </noscript>

        {/* Centered prompt: closed envelope over a serif "Tap to open" line. The
            group is absolutely centered and animates only opacity/scale, so it
            never reflows the layout. */}
        <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-5">
          {/* The closed envelope art, sized like it will be when it glides in. */}
          <div style={{ width: ENVELOPE_W }}>
            <Envelope open={false} />
          </div>

          {/* "Tap to open" in the invite's warm ink, breathing with a slow, subtle
              pulse (opacity + a hair of scale) so it invites a tap without shouting.
              A gentle infinite tween, gated behind the tap by virtue of living on
              the landing only. */}
          <motion.p
            className="font-serif text-lg uppercase tracking-[0.3em] text-ink"
            initial={{ opacity: 0.65, scale: 1 }}
            animate={{ opacity: [0.65, 1, 0.65], scale: [1, 1.04, 1] }}
            transition={{ duration: 2.2, ease: "easeInOut", repeat: Infinity }}
          >
            {ui.tapToOpen}
          </motion.p>
        </div>
      </button>
    );
  }

  /*
    -------------------------------------------------------------------------
    PHASE 3: THE ANIMATED STAGE (after the tap)
    -------------------------------------------------------------------------
    Every actor is an absolutely-positioned centering wrapper (left/top 1/2 with
    a -translate to pin its own center on that point) holding a motion.div that
    animates x/y OFFSETS from that center. Splitting the static centering
    transform (outer div) from the animated transform (inner motion.div) keeps
    the two from fighting over the single CSS `transform` property.
  */
  return (
    <div className="relative min-h-dvh overflow-hidden">
      <Background />

      {/* ---------------------------------------------------------------
          ENVELOPE. Sits closed at dead-center from the very start (it no longer
          slides in), exactly where it was on the tap-to-open landing, so there is
          no jump. Its flap opens at OPEN. At RECEDE it fades and shrinks; it already
          sits below the card (Z_ENVELOPE < Z_CARD) so it recedes behind the
          invitation exactly as required, letting the card cover it and the envelope
          then vanish.
         --------------------------------------------------------------- */}
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{ width: ENVELOPE_W, zIndex: Z_ENVELOPE }}
      >
        <motion.div
          // The envelope no longer slides in. It is born at dead-center (x:0) and
          // stays there, exactly matching the closed envelope the visitor tapped on
          // the landing, so there is no visible jump between the landing and the
          // animation. It simply waits closed at center and then opens in place.
          initial={{ x: "0vw", y: 0, opacity: 1, scale: 1 }}
          animate={{
            // Pinned at center the whole time (no glide-in).
            x: "0vw",
            y: 0,
            // Once the card has emerged, fade + shrink away. The envelope already
            // sits below the card (Z_ENVELOPE < Z_CARD), so shrinking reads as it
            // settling BEHIND the finished invitation and then disappearing.
            opacity: receded ? 0 : 1,
            scale: receded ? 0.5 : 1,
          }}
          transition={{
            // No horizontal tween anymore; only the recede fade/shrink is animated,
            // on the shorter recede beat so it is clearly gone before the hold.
            opacity: { duration: RECEDE_FADE_S, ease: "easeIn" },
            scale: { duration: RECEDE_FADE_S, ease: "easeIn" },
          }}
        >
          {/* The boolean drives the component's own internal CSS flap transition. */}
          <Envelope open={opened} />
        </motion.div>
      </div>

      {/* ---------------------------------------------------------------
          INVITATION CARD. Invisible until OPEN, then it slides UP and OUT of the
          envelope mouth: it starts low (CARD_EMERGE_DROP below center), small
          (CARD_EMERGE_SCALE) and faint, partially hidden at the centered
          envelope's mouth, then rises to dead center while zooming to full size,
          so it pans up to exact center and ends COVERING the envelope. It stays
          there on top for the rest of the sequence. A spring gives it a soft "pop"
          as it settles.
         --------------------------------------------------------------- */}
      <div
        className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{ top: CARD_CENTER_TOP, width: CARD_W, zIndex: Z_CARD }}
      >
        <motion.div
          // Born just BELOW its final center (CARD_EMERGE_DROP), small
          // (CARD_EMERGE_SCALE) and invisible, sitting at the centered envelope's
          // mouth. It then springs UP and zooms to full size, so it reads as the
          // card sliding out of the open envelope rather than fading in mid-air.
          initial={{ y: CARD_EMERGE_DROP, scale: CARD_EMERGE_SCALE, opacity: 0 }}
          animate={{
            y: opened ? "0vh" : CARD_EMERGE_DROP,
            scale: opened ? 1 : CARD_EMERGE_SCALE,
            opacity: opened ? 1 : 0,
          }}
          transition={{
            // OPEN_LEAD_S delay on every property: the flap (Envelope's own CSS
            // swing) opens first, THEN the card comes out. The spring gives a soft
            // pop as it settles; opacity uses a plain fade so it does not wobble.
            y: {
              type: "spring",
              stiffness: 170,
              damping: 16,
              mass: 0.9,
              delay: OPEN_LEAD_S,
            },
            scale: {
              type: "spring",
              stiffness: 170,
              damping: 16,
              mass: 0.9,
              delay: OPEN_LEAD_S,
            },
            opacity: { duration: 0.35, ease: "easeOut", delay: OPEN_LEAD_S },
          }}
        >
          {/* The duck art the page passed in. `ornament` is REQUIRED (see the props
              above): there is no fallback, so the card can never render art-less. */}
          <Invitation ornament={ornament} dateLine={dateLine} timeLine={timeLine} />
        </motion.div>
      </div>

      {/* ---------------------------------------------------------------
          BABY DUCK + BANNER (the run-in). Anchored to the bottom center and kept
          BELOW the card (Z_BABY < Z_CARD). Both actors run in from off the left edge;
          at PARKED the duck idles with a gentle bob and the banner sways softly while
          the live countdown keeps ticking. There is no drawn string between them (it
          was removed from Banner.tsx), so the duck simply leads the banner in.

          Why duck and banner are on SEPARATE motion layers (not one group slide):
          they must move at DIFFERENT speeds and sway/bob independently. The banner is
          on a faster tween (BANNER_SLIDE_DUR_S) than the duck (timing.bannerDur), so
          the countdown arrives and settles first while the duck waddles in behind it.
          They are flex siblings (duck left, banner right) and each only animates
          transforms (x / y / rotate), which never reflow the layout, so the group box
          itself stays centered on screen the whole time.

          Small-screen note: the group (duck + banner) is centered as a unit, so on
          the narrowest phones the countdown sits a touch right of dead-center
          because the duck occupies the left. That is a deliberate tradeoff to keep
          the duck fully on-screen rather than clipping it off the left edge.

          SIZING (the invariant): the flex row lives inside a query container whose
          width is GROUP_W = 0.9 * CARD_W, so the whole group is always 10% narrower
          than the card (see GROUP_W above for the per-size arithmetic and the
          worst case). The baby is a fixed 18cqw, the gap 3cqw, and the placard a
          fixed BANNER_W = 71cqw (it does NOT flex to fill), so the row is
          18 + 3 + 71 = 92cqw and is centred inside the container with a little slack
          on each side. The row also carries font-size GROUP_FONT (in cqw), which
          Banner.tsx and Countdown.tsx inherit and multiply by their em sizes, so every
          glyph and every padding scales down together as the card shrinks.
         --------------------------------------------------------------- */}
      <div
        className="absolute left-1/2 -translate-x-1/2"
        style={{ bottom: GROUP_BOTTOM, zIndex: Z_BABY }}
      >
        {/* The QUERY CONTAINER. Its width is bound to 0.9 * CARD_W, and declaring
            containerType inline-size makes every cqw unit used by its descendants
            resolve to THIS width. That is the single knob that guarantees the group
            can never grow wider than the card. containerName is set so the intent is
            explicit. We deliberately do NOT put the cqw-based font-size on this same
            element, because an element's own cqw resolves against its ancestor
            container, not itself; the font-size lives on the flex row (a descendant)
            just below. */}
        <div
          style={{
            containerType: "inline-size",
            containerName: GROUP_CONTAINER,
            width: GROUP_W,
          }}
        >
          {/* The flex row (a DESCENDANT of the container, so its cqw units and its
              cqw-based font-size both resolve to GROUP_W). font-size here is inherited
              by the Banner and Countdown below, whose internals are all in em. */}
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              // The row is now 92cqw (baby 18 + gap 3 + placard 71) rather than the
              // full 100cqw, so centre it inside GROUP_W and let the slack fall evenly
              // on both sides.
              justifyContent: "center",
              gap: GROUP_GAP,
              fontSize: GROUP_FONT,
            }}
          >
          {/* THE BABY DUCK. Runs in (x tween, it LEADS), bobbing quickly and
              leaning forward while running, then eases to a slow idle bob once
              parked. x, y and rotate are independent transform channels, so one
              motion layer carries all three with per-property transitions and
              nothing fights over the single CSS transform. transformOrigin at the
              feet makes the forward lean pivot from the ground, like a real run. */}
          <motion.div
            style={{
              width: BABY_W,
              flex: "0 0 auto",
              transformOrigin: "50% 92%",
            }}
            initial={{ x: `${RUN_IN_FROM_VW}vw`, y: "0vh", rotate: 0, opacity: 0 }}
            animate={{
              // Horizontal run-in: off the left edge until BANNER, then home to
              // the resting slot.
              x: bannerIn ? "0vw" : `${RUN_IN_FROM_VW}vw`,
              opacity: bannerIn ? 1 : 0,
              // Vertical bob + lean. While running: a fast, shallow two-step bob
              // and a steady forward lean. While parked: a slow, tiny idle bob and
              // upright. Before the run: flat and still. The keyframe arrays loop.
              y: running
                ? ["0vh", RUN_BOB, "0vh", RUN_BOB, "0vh"]
                : parked
                  ? ["0vh", IDLE_BOB, "0vh"]
                  : "0vh",
              rotate: running ? RUN_LEAN : 0,
            }}
            transition={{
              // The duck glides in over the run. easeInOut (not easeOut) so it eases
              // GENTLY into motion instead of snapping to full speed at the start,
              // which is what made the entrance read as fast and choppy.
              x: { duration: timing.bannerDur, ease: "easeInOut" },
              opacity: { duration: timing.bannerDur * 0.4, ease: "easeOut" },
              // Bob loop: quick cadence while running, slow calm cadence at rest,
              // a short settle otherwise.
              y: running
                ? {
                    duration: RUN_STEP_PERIOD_S,
                    ease: "easeInOut",
                    repeat: Infinity,
                  }
                : parked
                  ? {
                      duration: IDLE_PERIOD_S,
                      ease: "easeInOut",
                      repeat: Infinity,
                    }
                  : { duration: 0.3, ease: "easeOut" },
              // Lean eases in as the run starts and back to upright when parked.
              rotate: { duration: 0.4, ease: "easeInOut" },
            }}
          >
            <BabyDuck facing="right" />
          </motion.div>

          {/* THE BANNER. Now LEADS the duck: it starts level with the duck but slides
              in on a FASTER duration tween (BANNER_SLIDE_DUR_S), so the countdown
              settles first while the slower duck waddles in behind it. It swings a few
              degrees while moving, easing to a subtle pendulum at rest. transformOrigin
              is the top-left corner so it swings from that corner, not its own center.
              The live countdown ticks inside and stays fully visible. */}
          <motion.div
            style={{
              transformOrigin: "left top",
              // PINNED width rather than flexing to fill: the placard is a fixed
              // BANNER_W (71cqw of GROUP_W), which is 10% narrower than the 79cqw it
              // used to stretch across. Together with the 10% smaller GROUP_FONT this
              // is what makes the countdown ~10% smaller overall. Because 71cqw is a
              // share of GROUP_W (= 0.9 * CARD_W), it still scales in lockstep with the
              // invitation at every size and zoom. minWidth 0 lets the long title wrap
              // rather than force the placard wider than its 71cqw slot.
              flex: `0 0 ${BANNER_W}`,
              minWidth: 0,
            }}
            initial={{
              x: `${RUN_IN_FROM_VW}vw`,
              rotate: 0,
              opacity: 0,
            }}
            animate={{
              x: bannerIn ? "0vw" : `${RUN_IN_FROM_VW}vw`,
              // countdownDone wins over everything: once the party moment has passed the
              // placard fades out (or never fades in at all, if the invite is opened
              // after the fact). Only the placard goes; the duck below is untouched and
              // stays parked, so it simply keeps standing where it waddled to.
              opacity: countdownDone ? 0 : bannerIn ? 1 : 0,
              // Swing while sliding in; a tiny pendulum forever once parked. It keeps
              // swaying as it fades, which reads as the placard drifting away.
              rotate: running
                ? [0, -BANNER_SWAY_RUN, 0, BANNER_SWAY_RUN * 0.5, 0]
                : parked
                  ? [0, -BANNER_SWAY_IDLE, 0, BANNER_SWAY_IDLE, 0]
                  : 0,
            }}
            transition={{
              // Duration tween that is FASTER than the duck's run (BANNER_SLIDE_DUR_S
              // is a fraction of timing.bannerDur), so the countdown slides in and
              // settles first while the slower duck is still waddling in behind it (by
              // request the duck is the slower of the two). A duration tween keeps the
              // relative speeds directly controllable.
              x: {
                duration: BANNER_SLIDE_DUR_S,
                // easeInOut so the countdown also eases gently into motion rather than
                // snapping off the line, matching the duck's smoother entrance.
                ease: "easeInOut",
              },
              // Two different opacity beats. Fading OUT at the end of the countdown gets
              // its own slow, gentle tween so the placard drifts away rather than
              // blinking off; fading IN keeps the original run-in timing.
              opacity: countdownDone
                ? { duration: COUNTDOWN_FADE_OUT_S, ease: "easeInOut" }
                : { duration: timing.bannerDur * 0.4, ease: "easeOut" },
              // Sway loop: a wider drag-swing while running (paced roughly to the
              // step cadence), a slow gentle pendulum at rest, a short settle
              // otherwise.
              rotate: running
                ? {
                    duration: RUN_STEP_PERIOD_S * 2,
                    ease: "easeInOut",
                    repeat: Infinity,
                  }
                : parked
                  ? {
                      duration: BANNER_SWAY_PERIOD_S,
                      ease: "easeInOut",
                      repeat: Infinity,
                    }
                  : { duration: 0.5, ease: "easeOut" },
            }}
          >
            {/* width 100% makes the placard fill this flex item (the fixed BANNER_W
                71cqw slot), so the banner is always exactly its share of GROUP_W and
                stays centered as a unit. Banner spreads style onto its root, so this
                is all it takes; the placard inside also stretches to 100%. */}
            <Banner style={{ width: "100%" }}>
              <Countdown
                targetUtcMs={targetUtcMs}
                // Fires once when the clock crosses zero, which fades this placard away
                // (see countdownDone above). The duck stays.
                onComplete={handleCountdownDone}
              />
            </Banner>
          </motion.div>
          </div>
        </div>
      </div>

      {/* No Replay control by design. A visitor who wants to see the opening again can
          simply revisit the invitation (for example via "Click for more info" and back),
          which lands them on the tap-to-open landing. A pill sitting on the finished
          card was clutter for a one-off keepsake, so it was removed. */}
    </div>
  );
}
