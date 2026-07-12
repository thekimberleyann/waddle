/*
  /info/itinerary screen. Linked from the middle tile on the /info screen. Same ducky
  full-screen style (butter/cream stripes, centered column) as the invitation and the
  info hub, so it feels like part of the same set. It lists the run of show as
  time + text rows on a soft white card.

  All copy comes from `itineraryPage` in invite.ts, so the couple edits the schedule
  there. Server component: static markup, no state. The "Back" link is a plain <a> to
  /info because that target is always known (this page is only reached from /info).
*/

import { itineraryPage } from "../../invite";

// The SAME stripes as the rest of the stationery.
const STRIPES =
  "repeating-linear-gradient(90deg, var(--cream) 0, var(--cream) 26px, var(--butter-soft) 26px, var(--butter-soft) 52px)";

export default function ItineraryScreen() {
  return (
    <main
      className="text-ink"
      style={{
        minHeight: "100dvh",
        backgroundImage: STRIPES,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "2rem",
        padding: "2rem 1.25rem",
        boxSizing: "border-box",
      }}
    >
      {/* Title, script like the other screens' headings. */}
      <header style={{ textAlign: "center" }}>
        <p
          className="font-script"
          style={{ fontSize: "clamp(2.4rem, 8vw, 3.4rem)", lineHeight: 1 }}
        >
          {itineraryPage.title}
        </p>
      </header>

      {/* The schedule, on a soft white card so the rows read clearly off the stripes.
          Each row is a fixed-width time column beside the activity, so all the times
          line up down the left edge. */}
      <ol
        className="border-gold"
        style={{
          listStyle: "none",
          margin: 0,
          padding: "1.75rem 1.9rem",
          background: "var(--card)",
          borderWidth: "1px",
          borderStyle: "solid",
          borderRadius: "1.25rem",
          boxShadow: "0 6px 22px rgba(120, 100, 50, 0.16)",
          width: "100%",
          maxWidth: "30rem",
          display: "flex",
          flexDirection: "column",
          gap: "1.1rem",
        }}
      >
        {itineraryPage.rows.map((r, i) => (
          <li
            key={i}
            style={{ display: "flex", gap: "1rem", alignItems: "baseline" }}
          >
            <span
              className="font-serif uppercase text-ink"
              style={{
                letterSpacing: "0.12em",
                fontSize: "0.9rem",
                fontWeight: 600,
                flex: "0 0 5.5rem",
                textAlign: "right",
                // tabular-nums keeps the times aligned even though the digits differ.
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {r.time}
            </span>
            <span
              className="font-serif text-ink-soft"
              style={{ fontSize: "1rem", lineHeight: 1.4 }}
            >
              {r.text}
            </span>
          </li>
        ))}
      </ol>

      {/* Back to the info hub (always the referrer for this page). */}
      <a
        href="/info"
        className="font-serif uppercase text-ink-soft"
        style={{
          letterSpacing: "0.2em",
          fontSize: "0.8rem",
          textDecoration: "underline",
          textUnderlineOffset: "0.25em",
        }}
      >
        {itineraryPage.backLabel}
      </a>
    </main>
  );
}
