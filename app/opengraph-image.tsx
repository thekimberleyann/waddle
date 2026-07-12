import { ImageResponse } from "next/og";
import { site, ui } from "./invite";

/*
  opengraph-image.tsx
  ============================================================================
  The share card: the image link-unfurlers (iMessage, WhatsApp, Slack, Facebook, ...)
  show when this invitation URL is pasted into a message. Next builds this
  file-convention route at build time and wires the <meta property="og:image"> tags
  automatically, pairing this image with the Open Graph title in layout.tsx.

  WHAT IT SHOWS: the CLOSED envelope over the words "You Are Invited", so the preview
  teases the invitation exactly the way the landing screen does, rather than giving the
  wording away.

  WHY it is built this way:
  - ImageResponse renders with Satori, which supports only a subset of CSS and (crucially)
    cannot reach the app's CSS custom properties or next/font faces. So every theme colour
    is inlined as a literal hex here, matching the tokens in globals.css exactly, and the
    type uses plain system serif families that render on Vercel's build image with no font
    files to ship. That keeps this route fully self-contained.
  - The envelope is redrawn below as a standalone SVG string (identical geometry to the
    CLOSED state of art/Envelope.tsx) and embedded as a base64 data URI in an <img>.
    We do NOT import the Envelope component: it paints with var(--cream) etc, which Satori
    cannot resolve, and Satori's direct inline-SVG support is limited, whereas a data-URI
    <img> it renders reliably.
  - Satori requires any element with more than one child to declare `display: flex`, so
    each grouping div sets it explicitly.
  - The card stays gender-neutral (butter/cream/gold only, no pink or blue).
*/

// Standard Open Graph card dimensions. 1200x630 is what unfurlers expect and crop
// cleanly to, so we render at exactly that.
export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

// Surfaced as og:image:alt for screen readers and any client that shows it.
export const alt = site.shareImageAlt;

// Theme colours, kept in sync with the tokens in app/globals.css. Duplicated here (not
// imported) because Satori has no access to CSS custom properties.
const CREAM = "#fbf6e9";
const BUTTER = "#f6e7a8";
const BUTTER_SOFT = "#fbf1c4";
const INK = "#6b5d3e";
const INK_SOFT = "#9a8c6a";
const GOLD = "#c9a24b";

// The closed envelope: the same paths as art/Envelope.tsx with `open` false (body, the
// two front seams, the wax-seal dot, and the triangular flap lying flat over the pocket),
// with the CSS variables swapped for literal hex.
const ENVELOPE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 170" width="240" height="170">
  <rect x="10" y="20" width="220" height="130" rx="10" fill="${CREAM}" stroke="${GOLD}" stroke-width="2.5"/>
  <path d="M12 148 L120 96 L228 148" fill="none" stroke="${BUTTER}" stroke-width="2" opacity="0.9"/>
  <path d="M12 150 L120 100 L228 150 Z" fill="${BUTTER_SOFT}" opacity="0.5"/>
  <circle cx="120" cy="92" r="9" fill="${GOLD}" opacity="0.85"/>
  <circle cx="120" cy="92" r="4" fill="${BUTTER_SOFT}"/>
  <path d="M10 30 L120 96 L230 30 Q230 20 220 20 L20 20 Q10 20 10 30 Z" fill="${BUTTER}" stroke="${GOLD}" stroke-width="2.5" stroke-linejoin="round"/>
</svg>`;

// Base64 so the whole image is self-contained: no network fetch at build time, and no
// dependency on the deployment's own URL being reachable while it is being built.
const ENVELOPE_DATA_URI = `data:image/svg+xml;base64,${Buffer.from(
  ENVELOPE_SVG,
).toString("base64")}`;

// The envelope art is 240x170 (an aspect of about 1.41), so these keep it undistorted.
const ENVELOPE_W = 460;
const ENVELOPE_H = Math.round((ENVELOPE_W * 170) / 240);

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          // A soft butter-to-cream wash: the warm stationery of the live page, without
          // redrawing every stripe (Satori's repeating-gradient support is unreliable).
          background: `linear-gradient(135deg, ${BUTTER_SOFT} 0%, ${CREAM} 55%, ${BUTTER} 100%)`,
          fontFamily: "Georgia, 'Times New Roman', serif",
          color: INK,
          // A thin inset gold frame so the card reads as an elegant edge rather than
          // bleeding to the image bounds.
          border: `10px solid ${GOLD}`,
        }}
      >
        {/* The closed envelope, teasing the invitation the same way the landing does.
            (This <img> is inside Satori, not the DOM, so next/image does not apply.) */}
        <img
          src={ENVELOPE_DATA_URI}
          alt=""
          width={ENVELOPE_W}
          height={ENVELOPE_H}
        />

        {/* The one line of copy. Deliberately says nothing about the occasion. */}
        <div
          style={{
            display: "flex",
            fontSize: 82,
            letterSpacing: 10,
            textTransform: "uppercase",
            marginTop: 44,
          }}
        >
          {site.shareTitle}
        </div>

        {/* A thin gold rule under the words for a finished, printed feel. */}
        <div
          style={{
            display: "flex",
            width: 240,
            height: 3,
            backgroundColor: GOLD,
            marginTop: 30,
          }}
        />

        {/* A whisper of a sub-line so the card is not bottom-heavy. Deliberately does
            NOT name the occasion, keeping the reveal a surprise until the tap. */}
        <div
          style={{
            display: "flex",
            fontSize: 26,
            letterSpacing: 6,
            textTransform: "uppercase",
            color: INK_SOFT,
            marginTop: 26,
          }}
        >
          {ui.tapToOpen}
        </div>
      </div>
    ),
    {
      // Reuse the exported size for the ImageResponse dimensions.
      ...size,
    },
  );
}
