/*
  /info screen. Reached by tapping "Click for more info" under the address on the
  invitation. It wears the same stationery as the invitation itself (the butter/cream
  STRIPES) so it reads as part of the same set: a centered column with a big script
  title, a small-caps subtitle, a row of tappable tiles (directions / itinerary /
  add-photos), and a closing note with a signature.

  All copy and links come from `moreInfo` in invite.ts (the one content file), so the
  couple can edit them without touching this layout. Plain <a> anchors are used
  throughout for ordinary full navigations (see the README: no router calls in this
  modified Next build); external tiles open in a new tab.

  Server component: static markup, no state. The only interactive bit is the back link,
  which is the small client component BackLink: it has to decide at click time whether
  to go back in history or navigate to "/", so it cannot be a plain anchor.
*/

import { moreInfo } from "../invite";
import BackLink from "./BackLink";

// The SAME vertical butter/cream stripes as the invitation's background and card, so
// this screen reads as part of the same stationery.
const STRIPES =
  "repeating-linear-gradient(90deg, var(--cream) 0, var(--cream) 26px, var(--butter-soft) 26px, var(--butter-soft) 52px)";

export default function InfoScreen() {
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
        gap: "2.5rem",
        padding: "2rem 1.25rem",
        boxSizing: "border-box",
      }}
    >
      {/* Heading: a script line over a small-caps lead, echoing the invite copy. */}
      <header style={{ textAlign: "center", maxWidth: "34rem" }}>
        <p
          className="font-script"
          style={{ fontSize: "clamp(2.4rem, 8vw, 3.4rem)", lineHeight: 1 }}
        >
          {moreInfo.title}
        </p>
        <p
          className="font-serif uppercase text-ink-soft"
          style={{
            letterSpacing: "0.25em",
            fontSize: "0.85rem",
            marginTop: "0.75rem",
          }}
        >
          {moreInfo.subtitle}
        </p>
      </header>

      {/* The tiles: side by side on wide screens, wrapping to a stack on narrow ones
          (flex-wrap plus a 15rem flex-basis does that with no media query). */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "1.25rem",
          justifyContent: "center",
          width: "100%",
          maxWidth: "56rem",
        }}
      >
        {moreInfo.tiles.map((t) => (
          <a
            key={t.href}
            href={t.href}
            // External links (map, photo album) open in a new tab and carry the safe
            // rel; the in-site itinerary link navigates in place.
            target={t.external ? "_blank" : undefined}
            rel={t.external ? "noopener noreferrer" : undefined}
            className="border-gold text-ink"
            style={{
              flex: "1 1 15rem",
              maxWidth: "18rem",
              display: "block",
              background: "var(--card)",
              borderWidth: "1px",
              borderStyle: "solid",
              borderRadius: "1.25rem",
              padding: "1.5rem 1.4rem",
              textDecoration: "none",
              boxShadow: "0 6px 22px rgba(120, 100, 50, 0.16)",
              transition: "transform 160ms ease, box-shadow 160ms ease",
            }}
          >
            <span
              className="font-serif uppercase"
              style={{
                display: "inline-block",
                background: "var(--gold)",
                color: "#3d3115",
                borderRadius: "999px",
                padding: "0.15em 0.7em",
                fontSize: "0.7rem",
                letterSpacing: "0.14em",
                marginBottom: "0.9rem",
              }}
            >
              {t.tag}
            </span>
            <p
              className="font-script text-ink"
              style={{ fontSize: "1.9rem", lineHeight: 1.05, marginBottom: "0.5rem" }}
            >
              {t.title}
            </p>
            <p
              className="font-serif text-ink-soft"
              style={{ fontSize: "0.95rem", lineHeight: 1.5, marginBottom: t.blurb2 ? "0.5rem" : "1.1rem" }}
            >
              {t.blurb}
            </p>
            {/* Optional second line (e.g. the parking note on the directions tile).
                Only rendered when the tile actually has one. */}
            {t.blurb2 ? (
              <p
                className="font-serif text-ink-soft"
                style={{ fontSize: "0.95rem", lineHeight: 1.5, marginBottom: "1.1rem" }}
              >
                {t.blurb2}
              </p>
            ) : null}
            <span
              className="font-serif uppercase text-ink"
              style={{
                letterSpacing: "0.2em",
                fontSize: "0.8rem",
                borderBottom: "1px solid var(--gold)",
                paddingBottom: "0.15rem",
              }}
            >
              {t.cta} &rarr;
            </span>
          </a>
        ))}
      </div>

      {/* The no-gifts note, plus a small link back to the invitation. */}
      <div style={{ textAlign: "center", maxWidth: "32rem", display: "flex", flexDirection: "column", alignItems: "center", gap: "1.25rem" }}>
        <p className="font-serif text-ink-soft" style={{ fontSize: "0.9rem", lineHeight: 1.5 }}>
          {moreInfo.note}
        </p>
        {/* The signature, in the invitation's script face so it reads as a hand-signed
            sign-off rather than more body copy. */}
        <p
          className="font-script text-ink"
          style={{ fontSize: "1.5rem", lineHeight: 1.2, marginTop: "-0.5rem" }}
        >
          {moreInfo.noteSignature}
        </p>
        <BackLink label={moreInfo.backLabel} />
      </div>
    </main>
  );
}
