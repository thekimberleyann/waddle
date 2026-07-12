/*
  /print screen. A printable, paper-ready version of the invitation: JUST the front
  card, with no animation, no envelope, no countdown, and no duck at the bottom. It also
  drops the "Click for more info" link (showMoreInfoLink={false}), because a "click" link
  is meaningless on paper.

  On screen this shows the card with a "Print this invitation" button. When actually
  printed, everything except the card is hidden by the print stylesheet below.

  TWO THINGS THAT MATTER FOR PRINTING (both handled in PRINT_CSS):

  1. print-color-adjust: exact. Browsers do NOT print background colours or images by
     default (they assume you want to save ink). The card's butter/cream stripes are a
     background-image, so without this the card would come out of the printer as a blank
     white rectangle with only the text on it. This forces the stripes, the frilly oval
     and the gold to print as designed.

  2. A real physical size. On screen the card is sized in px/vw, which means nothing to a
     printer. In print we pin the card to 5in wide; at the card's fixed 11:15 aspect that
     makes it about 6.8in tall, so it lands comfortably on US Letter with room to trim.

  The card itself is the same Invitation component the live site uses, so the printed
  keepsake can never drift out of sync with the real invitation.
*/

import Invitation from "../Invitation";
import ParentArt from "../art/ParentArt";
import PrintButton from "./PrintButton";

const PRINT_CSS = `
  /* --- On-screen preview --- */
  .print-sheet {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1.75rem;
    padding: 2rem 1.25rem;
    box-sizing: border-box;
    background: var(--cream);
  }
  /* The card's width lives HERE, on the wrapper, because Invitation's own root is
     width:100% (an inline style, which a class could not override anyway). */
  .print-card { width: min(92vw, 480px); }

  /* --- The printed page --- */
  @media print {
    /* Anything chrome-like (the button, the on-screen note) disappears on paper. */
    .no-print { display: none !important; }

    @page { size: auto; margin: 0.5in; }

    html, body { background: #ffffff !important; }

    .print-sheet {
      min-height: auto !important;
      padding: 0 !important;
      background: #ffffff !important;
      display: block !important;
    }

    /* A real, physical size: 5in wide, so the 11:15 card is about 6.8in tall. */
    .print-card {
      width: 5in !important;
      margin: 0 auto !important;
      /* Never let the card be split across two sheets. */
      break-inside: avoid;
      page-break-inside: avoid;
    }

    /* THE IMPORTANT ONE: force the stripes, the oval and the gold to actually print,
       instead of the browser stripping every background to save ink. */
    .print-card, .print-card * {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
  }
`;

export default function PrintScreen() {
  return (
    <>
      {/* dangerouslySetInnerHTML is the plain way to ship a raw stylesheet from a server
          component; the content is a static literal above, with no user input in it. */}
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />

      <main className="print-sheet text-ink">
        {/* The invitation itself: the SAME component the live site renders, minus the
            "Click for more info" link. Keep this `variant` in step with the one in
            app/page.tsx, so the printed card always matches the live invitation.

            NOTE ON THE DATE. This passes no dateLine/timeLine, so the card falls back to
            the literal `invite.date` / `invite.time`. That is deliberate: printing is for
            a REAL invitation, and a real invitation has `party.rollingDays` deleted, so
            the fallback IS the true date. If you print while demo mode is still on, this
            page will show the configured date while the live site shows a rolled one.
            That is a signal you left rollingDays in, not a bug to paper over here. */}
        <div className="print-card">
          <Invitation
            ornament={<ParentArt variant="lineup" />}
            showMoreInfoLink={false}
          />
        </div>

        <PrintButton />

        {/* A short note for whoever is doing the printing. Hidden on the paper. */}
        <p
          className="no-print font-serif text-ink-soft"
          style={{
            fontSize: "0.8rem",
            lineHeight: 1.5,
            textAlign: "center",
            maxWidth: "30rem",
          }}
        >
          Prints at about 5 by 6.8 inches, centered on the page. If the stripes come out
          blank, switch on &quot;Background graphics&quot; in your printer dialog.
        </p>
      </main>
    </>
  );
}
