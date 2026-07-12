"use client";

/*
  A small live countdown clock sized to sit inside the invitation banner.
  It shows DAYS / HRS / MIN / SEC ticking toward the party instant.

  Why "use client": it reads the real wall clock and updates every second, which
  is inherently browser-only state. The server has no idea what time "now" is for
  the visitor, so this component owns that entirely on the client.

  SIZING NOTE (why em, not Tailwind text-* or rem): this clock sits inside the banner
  placard at the bottom of the scene, which must always stay narrower than the
  invitation card, even on a short landscape phone. Scene.tsx pins that placard to a
  fixed share of a container-query container (BANNER_W = 71cqw of the group width) and
  sets a cqw-based font-size on the group, so this component sizes its digits, labels
  and gaps in em (multiples of that inherited font-size) instead of fixed rem/Tailwind
  steps. Fixed rem gaps and text sizes would NOT shrink as the card shrinks, so on a
  tiny card the row would overflow the placard and blow past the card width. In em,
  everything scales down in lockstep. On a normal ~360px card the inherited base is
  ~13px, so these em values reproduce the former look. There is deliberately no sm:
  breakpoint bump: the size tracks the card width continuously, so a viewport-width
  media query would be redundant.
*/

import { useEffect, useState } from "react";

// The four numbers we display, plus a flag for "the target has arrived".
type Parts = { d: number; h: number; m: number; s: number; done: boolean };

// Convert a remaining-milliseconds value into whole days/hours/minutes/seconds.
// Once we hit zero (or go negative) we clamp to all-zero and mark done, so the
// clock never shows negative time after the party moment passes.
function parts(ms: number): Parts {
  if (ms <= 0) return { d: 0, h: 0, m: 0, s: 0, done: true };
  const s = Math.floor(ms / 1000);
  return {
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
    done: false,
  };
}

// Two-digit padding so the numbers do not jump width as they tick (e.g. 09, 08).
function pad(n: number) {
  return n.toString().padStart(2, "0");
}

export default function Countdown({
  targetUtcMs,
  onComplete,
}: {
  targetUtcMs: number;
  onComplete?: () => void; // optional: fired once when the countdown reaches zero
}) {
  // now stays null on the server and on the very first client render. That is the
  // key to avoiding a hydration mismatch: the server has no clock, so we render a
  // stable placeholder (all zeros) that matches the client's first paint exactly,
  // then swap in the real time inside useEffect after mount.
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    // Seeding the clock from inside the effect is deliberate: it is the whole point
    // of the null-on-server pattern above (read the wall clock only after mount, so
    // server and first client render agree). The react-hooks lint rule cannot tell
    // this intentional one-shot seed apart from an accidental render loop, so we
    // silence it here rather than restructure a correct, hydration-safe pattern.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(Date.now());

    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      // Stop once the target is behind us. The banner is only faded to opacity 0 after
      // the party, never unmounted, so without this the clock would re-render an
      // invisible subtree once a second for as long as the tab stayed open.
      if (t >= targetUtcMs) clearInterval(id);
    }, 1000);

    return () => clearInterval(id);
  }, [targetUtcMs]);

  // Before the clock is live (now === null) we deliberately show a non-done
  // zero state so onComplete does not fire spuriously during hydration.
  const p =
    now === null
      ? { d: 0, h: 0, m: 0, s: 0, done: false }
      : parts(targetUtcMs - now);

  // Notify the parent exactly when we cross into the done state. Guarded on
  // p.done so it only reacts to that transition, not every tick.
  useEffect(() => {
    if (p.done) onComplete?.();
  }, [p.done, onComplete]);

  // Cells are ordered largest-to-smallest, the way people read a countdown.
  const cells: [string, number][] = [
    ["DAYS", p.d],
    ["HRS", p.h],
    ["MIN", p.m],
    ["SEC", p.s],
  ];

  return (
    // gap in em (~0.9em ~= 12px on a normal card, was gap-3) so the four cells
    // draw closer together as the banner shrinks instead of overflowing it.
    <div
      className="flex items-start justify-center"
      style={{ gap: "0.9em" }}
      // Once the party has passed, the scene fades this placard to opacity 0 but leaves
      // it mounted. A transparent element is still in the accessibility tree, so without
      // this a screen reader would read out "00 DAYS 00 HRS 00 MIN 00 SEC" from a banner
      // no sighted visitor can see.
      aria-hidden={p.done}
    >
      {cells.map(([label, value]) => (
        <div key={label} className="flex flex-col items-center">
          {/*
            tabular-nums keeps every digit the same width so the row does not
            shimmy as seconds tick. Warm ink to match the invitation text. The
            digit size is 1.5em (~20px on a normal card, was text-xl), scaling with
            the inherited cqw font-size; the old sm:text-2xl bump is dropped because
            the size now tracks the card width continuously.
          */}
          <span
            className="text-ink font-medium tabular-nums leading-none"
            style={{ fontSize: "1.5em" }}
          >
            {pad(value)}
          </span>
          {/* Tiny serif small-caps label, echoing the card's body typography.
              0.62em (~8px on a normal card, was text-[0.6rem]) and a small em top
              margin (was mt-1) so the label pair scales with the digits. */}
          <span
            className="text-ink-soft font-serif uppercase tracking-[0.2em]"
            style={{ fontSize: "0.62em", marginTop: "0.3em" }}
          >
            {label}
          </span>
        </div>
      ))}
    </div>
  );
}
