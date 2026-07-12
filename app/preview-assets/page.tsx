/*
  preview-assets/page.tsx
  ============================================================================
  A plain visual QA gallery for the art pieces in app/art/. It exists so the owner
  can open /preview-assets and eyeball each piece at a readable size, in every
  variant, without the opening animation running. Note the pieces are a MIX now:
  Envelope is inline SVG, while Duck / BabyDuck are watercolor PNGs behind an <img>.
  This is a server component (no interactivity needed) and it imports only from
  app/art/, so it can never drift from what the real invitation renders.

  Layout: a light neutral page with labelled cards, each holding one art piece
  sized large enough to inspect. The real striped Background is shown as its own
  swatch rather than covering the whole page, so the neutral backdrop keeps the
  other pieces legible.
*/

import React from "react";
import Duck from "../art/Duck";
import BabyDuck from "../art/BabyDuck";
import Envelope from "../art/Envelope";
import Banner from "../art/Banner";
import Background from "../art/Background";

// Small helper for a labelled QA tile. Local to this file (not exported), just
// to keep the gallery markup readable. Not a piece of the deliverable art.
function Tile({
  label,
  children,
  width = 220,
}: {
  label: string;
  children: React.ReactNode;
  width?: number;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
        padding: 18,
        background: "#ffffff",
        border: "1px solid #e5e0d2",
        borderRadius: 14,
        boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
      }}
    >
      <div style={{ width, maxWidth: "100%" }}>{children}</div>
      <div
        style={{
          fontSize: 13,
          color: "#6b5d3e",
          letterSpacing: "0.04em",
          textAlign: "center",
        }}
      >
        {label}
      </div>
    </div>
  );
}

export default function PreviewAssetsPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        // A translucent neutral wash over the real striped Background (rendered
        // below). Solid enough that the white art tiles stay legible, but sheer
        // enough that the actual Background stripes show through the gaps, which
        // is how the owner QAs the Background component in situ.
        background: "rgba(244, 242, 236, 0.72)",
        padding: "40px 24px 80px",
        color: "#6b5d3e",
      }}
    >
      {/* The real Background component, exactly as the invitation uses it:
          fixed, inset-0, behind everything. Shown through the translucent wash
          above so this page doubles as the Background swatch. */}
      <Background />
      <h1 style={{ fontSize: 28, marginBottom: 6 }}>Art asset preview</h1>
      <p style={{ marginBottom: 32, color: "#9a8c6a" }}>
        Visual QA for every component in app/art/. Not part of the final
        invitation flow.
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
          gap: 20,
          alignItems: "start",
        }}
      >
        {/* Adult ducks: both variants, both facings. */}
        <Tile label="Duck  dressed  facing right">
          <Duck variant="dressed" facing="right" />
        </Tile>
        <Tile label="Duck  dressed  facing left">
          <Duck variant="dressed" facing="left" />
        </Tile>
        <Tile label="Duck  plain  facing right">
          <Duck variant="plain" facing="right" />
        </Tile>
        <Tile label="Duck  plain  facing left">
          <Duck variant="plain" facing="left" />
        </Tile>

        {/* The two adult ducks facing inward. Not used by the invitation itself
            arranges them. (The live invitation uses ParentArt instead.) */}
        <Tile label="Ducks facing inward (dressed + plain)" width={260}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 4 }}>
            <div style={{ flex: 1 }}>
              <Duck variant="dressed" facing="right" />
            </div>
            <div style={{ flex: 1 }}>
              <Duck variant="plain" facing="left" />
            </div>
          </div>
        </Tile>

        {/* Baby duckling, both facings. Scene uses facing="right" (the direction it
            travels as it runs in from the left edge). */}
        <Tile label="BabyDuck  facing right">
          <BabyDuck facing="right" />
        </Tile>
        <Tile label="BabyDuck  facing left">
          <BabyDuck facing="left" />
        </Tile>

        {/* Baby next to adult, to confirm it clearly reads younger/rounder. */}
        <Tile label="Baby vs adult (size/proportion check)" width={260}>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8 }}>
            <div style={{ flex: 1 }}>
              <BabyDuck facing="right" />
            </div>
            <div style={{ flex: 1.3 }}>
              <Duck variant="plain" facing="left" />
            </div>
          </div>
        </Tile>

        {/* Envelope closed AND open, two instances side by side. */}
        <Tile label="Envelope  closed">
          <Envelope open={false} />
        </Tile>
        <Tile label="Envelope  open">
          <Envelope open />
        </Tile>

        {/* Banner with placeholder children standing in for the countdown. */}
        <Tile label="Banner (placeholder children)" width={240}>
          <Banner>
            <div style={{ fontSize: 22, fontWeight: 600 }}>07 : 12 : 45</div>
          </Banner>
        </Tile>

        {/* Background is a fixed full-viewport layer, so it cannot be boxed into
            a tile. It is rendered live behind THIS whole page (see the <main>
            note above), so the stripes visible in the gaps between these tiles
            ARE the Background component. This tile just points that out. */}
        <Tile label="Background (live behind this page)">
          <div
            style={{
              height: 120,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              fontSize: 13,
              color: "#9a8c6a",
              padding: 8,
            }}
          >
            The butter/cream stripes behind this page are the live Background
            component.
          </div>
        </Tile>
      </div>
    </main>
  );
}
