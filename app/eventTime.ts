"use client";

/*
  Resolves the event instant and the date/time lines printed on the card, honouring
  `party.rollingDays` (demo mode) when it is set.

  WHY THIS IS A HOOK AND NOT A PLAIN FUNCTION
  -------------------------------------------
  In demo mode the answer depends on `Date.now()`, which the server cannot know. If the
  server rendered "Thursday, August 11" and the browser then rendered a different day,
  React would report a hydration mismatch and the page could flicker or fail to attach.

  So this follows the same shape Countdown.tsx uses for its clock: the first render, on
  the server AND on the client, returns the STATIC values straight from invite.ts. Only
  after mount does the rolled value swap in. The two renders agree, and the correction
  lands in the same frame the countdown starts ticking, so nobody sees the seam.

  With `rollingDays` unset (a real invitation) there is nothing to resolve: the static
  values are the answer, the effect below does nothing, and this hook costs one render.
*/

import { useEffect, useState } from "react";
import { invite, party } from "./invite";

export type EventTime = {
  /** The instant the countdown counts down to. */
  targetUtcMs: number;
  /** The date line printed on the card, e.g. "Wednesday, August 5". */
  dateLine: string;
  /** The time line printed on the card, e.g. "6:30 PM". */
  timeLine: string;
};

/** The values as configured: what the server renders, and what a real invitation uses. */
const STATIC_EVENT_TIME: EventTime = {
  targetUtcMs: party.targetUtcMs,
  dateLine: invite.date,
  timeLine: invite.time,
};

/**
 * Parse a display time like "6:30 PM" into 24-hour parts.
 *
 * Returns null if it does not understand the string, in which case the caller keeps the
 * configured instant rather than guessing. A template will be handed all sorts of time
 * formats, and silently snapping an unparseable one to midnight would be worse than
 * leaving the demo's clock alone.
 */
function parseDisplayTime(value: string): { hours: number; minutes: number } | null {
  const m = value.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*([AaPp])\.?[Mm]\.?$/);
  if (!m) return null;

  const rawHour = parseInt(m[1], 10);
  const minutes = m[2] ? parseInt(m[2], 10) : 0;
  if (rawHour < 1 || rawHour > 12 || minutes > 59) return null;

  const isPm = m[3].toLowerCase() === "p";
  // 12 AM is hour 0 and 12 PM is hour 12; every other hour just adds 12 for PM.
  const hours = rawHour === 12 ? (isPm ? 12 : 0) : isPm ? rawHour + 12 : rawHour;

  return { hours, minutes };
}

/** Build the rolled event: N days from now, at the configured time of day. */
function resolveRolling(days: number): EventTime {
  // If we cannot read the configured time of day, DO NOT roll at all.
  //
  // The tempting shortcut is to roll the date and just skip the time snap. That silently
  // targets whatever o'clock the visitor happened to open the page, while the card still
  // prints the author's unparsed time string: write `time: "18:30"` and a guest arriving
  // at 09:14 sees a card saying 18:30 above a clock counting to 09:14. A nine-hour
  // disagreement between the two things this module exists to keep in step.
  //
  // Falling back to the configured instant is the honest failure: the demo's countdown
  // eventually expires, which is visible and fixable, rather than quietly lying.
  const timeOfDay = parseDisplayTime(invite.time);
  if (!timeOfDay) return STATIC_EVENT_TIME;

  const target = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  // Snap to the configured time of day so the demo always advertises a sensible evening
  // party. Local time deliberately: the card is read on the guest's clock, so "6:30 PM"
  // should mean 6:30 PM where they are.
  target.setHours(timeOfDay.hours, timeOfDay.minutes, 0, 0);

  return {
    targetUtcMs: target.getTime(),
    // Matches the "Wednesday, August 5" shape the card's layout splits on its comma.
    dateLine: target.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    }),
    // The time did not move, so keep the author's own wording ("6:30 PM", not "6:30 pm").
    timeLine: invite.time,
  };
}

export function useEventTime(): EventTime {
  const [eventTime, setEventTime] = useState<EventTime>(STATIC_EVENT_TIME);

  useEffect(() => {
    if (party.rollingDays === undefined) return; // a real invitation: nothing to resolve
    // Correcting after mount is the entire point of the static-then-swap pattern described
    // at the top of this file. The lint rule cannot distinguish this intentional one-shot
    // correction from an accidental render loop.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEventTime(resolveRolling(party.rollingDays));
  }, []);

  return eventTime;
}
