"use client";

/*
  BackLink.tsx
  ============================================================================
  The "Back to the invitation" control on the /info screen. Its one job: ALWAYS land the
  visitor back on the invitation, which now lives at the site root ("/").

  Why this is not just history.back(), and not just <a href="/">:

  - A blind history.back() is WRONG here. The previous history entry is not always the
    invitation. A visitor who goes invite -> /info -> /info/itinerary -> /info (using the
    itinerary's own Back link) has /info/itinerary as the previous entry, so
    history.back() would bounce them to the itinerary instead of the invitation.

  - A plain <a href="/"> is always correct but always RELOADS the invitation, which
    replays the whole tap-to-open sequence even when the visitor had just watched it.

  So we do both, picking the right one: if the page we came from is an invitation page
  (any same-origin page that is not part of the /info section), we go back in history,
  which restores it exactly as they left it (already opened, animation finished). In
  every other case (arrived from the itinerary, a shared link, a fresh tab, no referrer)
  we navigate straight to "/" so they still end up on the invitation.

  We use a real <button> styled as a text link so it is keyboard operable and focusable
  for free. Everything here is plain browser API (document.referrer, window.history,
  window.location), not a Next router call, so it is safe under this modified Next build
  (see the README).
*/

// Where the invitation lives. Root, now that Option A is the final invite.
const INVITE_PATH = "/";

export default function BackLink({ label }: { label: string }) {
  const goBackToInvite = () => {
    // Did we arrive here from an invitation page (as opposed to looping around inside
    // the /info section, or landing on /info cold from a shared link)?
    let cameFromInvite = false;
    try {
      const ref = document.referrer;
      if (ref) {
        const from = new URL(ref);
        cameFromInvite =
          from.origin === window.location.origin &&
          !from.pathname.startsWith("/info");
      }
    } catch {
      // A malformed or opaque referrer: fall through and just navigate.
      cameFromInvite = false;
    }

    if (cameFromInvite && window.history.length > 1) {
      // Restores the invitation as they left it (already opened) rather than replaying.
      window.history.back();
    } else {
      // Guaranteed to land on the invitation no matter how they got here.
      window.location.href = INVITE_PATH;
    }
  };

  return (
    <button
      type="button"
      onClick={goBackToInvite}
      className="font-serif uppercase text-ink-soft"
      style={{
        background: "none",
        border: "none",
        padding: "0.15rem 0",
        cursor: "pointer",
        letterSpacing: "0.2em",
        fontSize: "0.8rem",
        textDecoration: "underline",
        textUnderlineOffset: "0.25em",
      }}
    >
      {label}
    </button>
  );
}
