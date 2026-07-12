# waddle

An animated, mobile-friendly event invitation you send as a link.

Tap the closed envelope. The flap opens in place, the invitation card rises out of it,
confetti showers the screen, and a duck waddles in from the left leading a live countdown
to the party. Behind the card sit an info screen, an itinerary, and a printable version.

**Live demo:** https://waddle-gamma.vercel.app

The demo's countdown rolls (always 30 days out), so it never expires. Tap the envelope.

The theme is butter yellow, cream and gold, deliberately never pink or blue, so the
artwork never gives a gender reveal away. But the engine does not know what the occasion
is. Rewrite the copy in one file and it is a birthday, an engagement, a housewarming, or
a retirement party.

---

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:3000 and tap the envelope.

---

## Editing the content

**`app/invite.ts` is the only file you need.** Nothing else holds hard-coded copy, dates
or links. It exports seven objects:

| Export | Controls |
| --- | --- |
| `invite` | Every line printed on the invitation card (names, date, time, address). |
| `moreInfo` | The `/info` screen: title, subtitle, the three tiles and their links, and the closing note plus signature. |
| `ui` | The words that are not on the card but are still read: the "Tap to open" prompt, the countdown placard's heading, the print button. |
| `site` | Your deployed URL, the browser tab title, and the link-preview copy. |
| `itineraryPage` | The `/info/itinerary` schedule rows. |
| `party` | The single instant the countdown counts down to. |
| `timing` | Every stage boundary of the opening animation, in seconds. |

The one thing not in there is the choice of duck art, which is a `variant` prop set in
`app/page.tsx` and `app/print/page.tsx`. Keep those two in step.

### Read this before you share the link

The address you put in `invite.ts` appears on the card, in the Google Maps link, and in
the Directions tile's blurb. **If that is a private home address, anyone holding the link
can read it**, and an invitation link pasted into a group chat travels a great deal
further than you expect. The same applies to the photo-upload link, which by design lets
anyone who opens it upload files.

That is not a quirk of this template. It is the trade-off you accept the moment an
invitation is a URL instead of a card. Use a venue name where you can, and keep the
deployment unlisted.

### The countdown date

`party.targetUtcMs` is an absolute instant, so every guest counts down to the same moment
regardless of their device's time zone:

```ts
targetUtcMs: Date.UTC(2026, 7, 5, 23, 30), // Wed Aug 5 2026, 6:30 PM US Central
```

Work out the UTC offset **for your event's date**, not for today. Most of the US is on
daylight saving in August (Central = CDT = UTC-5), so 6:30 PM local is 23:30 UTC. In
January that same clock time would be 00:30 the *next* day (CST = UTC-6). Get it wrong
and the clock hits zero an hour early, or on the wrong day, and unlike a typo you cannot
quietly fix it once the guests have already looked.

Month is 0-indexed in `Date.UTC`, so `7` means August.

### Demo mode: a countdown that never expires

The live demo sets `party.rollingDays: 30`. The party is then always thirty days from
whenever the page is loaded, snapped to the time of day in `invite.time`, and the date
printed on the card is derived to match. That keeps a public demo from rotting: a fixed
date is in the past a month later, and a visitor would land on a dead invitation reading
all zeros.

**Delete that line for a real invitation.** A real party happens on a real day, and a
countdown that silently re-targets itself on every reload would tell your guests the
party is perpetually a month away.

Both the clock and the card's date come from one resolver (`app/eventTime.ts`), so they
cannot drift apart. It is a hook rather than a plain function because the rolled value
depends on `Date.now()`, which the server cannot know: the first render, server and
client alike, uses the static values from `invite.ts`, and the rolled value swaps in
after mount. That is what keeps hydration clean.

---

## Pages

| Route | What it is |
| --- | --- |
| `/` | The invitation. The full animated opening, then the finished card with the live countdown. |
| `/info` | Reached from the "Click for more info" link on the card. Three tiles: map directions, the itinerary, and a link for guests to upload their party photos. Closes with a note and signature. |
| `/info/itinerary` | The run of show. |
| `/print` | A printable version: just the front card, no animation, no info link. |
| `/couple`, `/lineup` | The two duck-art options, kept live so the choice stays reversible. |
| `/preview-assets` | A developer page showing the art components on their own. |

Plus `/opengraph-image`, a generated link-preview card showing a closed envelope reading
"You Are Invited". Both the title and the description are deliberately uninformative, so
pasting the link into a group chat does not spoil the occasion before anyone taps. (Next
inherits the page description into the preview when you do not set one, so you cannot get
an empty description by simply omitting it. Keep the string in `site` vague instead.)

Set `site.url` in `app/invite.ts` to your own deployed domain, or the preview image will
resolve against someone else's.

---

## The opening animation

`app/Scene.tsx` runs the sequence as timed stages: the flap opening, the card emerging,
the envelope receding, a hold on the finished card, then the banner and the duck. Every
boundary is a number in `timing` in `app/invite.ts`, in seconds, so the pacing is tunable
without touching the motion code.

Two of those numbers are **not** the knobs their names suggest, and it is worth knowing
which:

- **`dragStart` / `dragDur`** do nothing on their own. They are leftovers from a version
  where the envelope slid in; it now opens in place. The pause between the tap and the
  flap is `open` alone. Enlarging them only risks pushing a vestigial stage past `open`.
- **The hold** is not configurable at all. It is derived from `recede`, so it can never
  begin before the envelope has finished fading. Adjust `recede` instead.

The scheduler clamps the stage so it can only ever move forward. Without that, an
out-of-order `timing` value lets a late timer for an earlier stage drag the scene
backwards, shutting the flap and retracting the card mid-reveal.

---

## Stack

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Framer Motion, canvas-confetti.
EB Garamond and Parisienne via `next/font`.

---

## How this was built

Built by Kimberley Ann with the assistance of Claude (Anthropic).

The starting point was a real invitation I built for a family gender reveal. This is the
generic version of it: every name, address, photograph and private link removed, and the
content pulled out into a single config file so the same animation can carry any occasion.
Claude helped with the extraction, an audit of the animation's stage machine, and the
documentation you are reading.

---

## License

MIT. Go invite someone.
