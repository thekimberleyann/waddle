/*
  ============================================================================
  THE ONLY FILE TO EDIT FOR CONTENT.
  ============================================================================
  Every word that appears on the invitation and its info pages, the countdown target
  date, and the animation timing all live here. If you want to change the hosts' names,
  the date, the address, the itinerary, or how long the opening animation runs, this is
  the single place to do it. The other components hold no hard-coded copy or numbers,
  they all read from the seven exported objects below, which keeps the design and the
  animation code untouched when you just want to swap in real details.

  Everything committed here is placeholder content. Replace it and you have your own
  invitation. The wording suits a gender reveal because that is what the duck artwork
  was drawn for, but nothing in the engine cares: change the copy and it is a birthday,
  an engagement, a housewarming, or a retirement party.

  The seven exports, in the order they appear:
    - invite:        every line printed on the invitation card itself.
    - moreInfo:      the "Click for more info" link label plus the whole /info screen
                     (title, subtitle, the three tiles, the closing note).
    - ui:            the words that are not ON the card but are still read: the landing
                     prompt, the countdown placard's heading, the print button.
    - site:          your deployed URL, the browser tab title, the link-preview copy.
    - itineraryPage: the /info/itinerary schedule (title, back label, the time rows).
    - party:         the single absolute instant the countdown clock counts down to.
    - timing:        every stage boundary of the opening animation, in seconds.

  ONE WARNING BEFORE YOU SHARE IT. The address appears in three places below: the
  `location` / `cityStateZip` lines on the card, the Google Maps `href` on the
  Directions tile, and that tile's blurb. If you put a private home address in here,
  remember that anyone holding the link can read it, and that a link pasted into a group
  chat travels further than you expect. The same goes for the photo-upload link.
*/

// Every word printed on the invitation card itself, in the order it appears.
export const invite = {
  headlineTop: "He or She?", // small-caps line above the ducks
  headlineScript: "Waddle it be?", // playful script line below the ducks
  joinLine: "Please join us for a", // small-caps lead-in
  eventScript: "Gender Reveal", // the large script centerpiece
  celebrating: "Celebrating the parents to be", // small-caps sub-line
  parents: "Jordan & Riley", // the hosts, shown prominently
  date: "Wednesday, August 5", // human-readable date line
  time: "6:30 PM", // human-readable time line
  location: "100 Example Avenue", // street address, on its own line
  cityStateZip: "Anytown, TX 00000", // city, state and zip, on the line beneath it
};

// The /info screen, reached by tapping the "Click for more info" link under the address
// on the front invitation. It is a full page on the same butter/cream stationery: a big
// script title, a small-caps subtitle, a row of tappable tiles (directions, itinerary,
// photo upload), and a closing note with a signature. Edit the title, the tile
// text/links, and the note here.
export const moreInfo = {
  // The tappable link text shown UNDER the address on the invitation.
  linkLabel: "Click for more info",
  // The big script heading on the info screen.
  title: "Baby Example 2027",
  // A small-caps sub-line under the title.
  subtitle: "Everything you need to know",
  // The link that returns from the info screen to the invitation.
  backLabel: "Back to the invitation",
  // The bottom note on the info screen, with the signature on its own line below it.
  note: "We are excited to celebrate with you! This is placeholder copy: write your own note to your guests here, and sign it on the line below.",
  noteSignature: "With love, the hosts",
  // The three tiles. `external: true` opens the href in a new browser tab (for links
  // that leave the site, like the map or the photo album); `external: false` is an
  // in-site link (the itinerary page below).
  //
  // `blurb2` is an OPTIONAL second line under the main blurb. Leave it as an empty
  // string on any tile that does not need one (the page only renders it when it has
  // text). Every tile carries the field so they all share one shape.
  tiles: [
    {
      tag: "Directions",
      title: "Map & directions",
      blurb: "Get turn by turn directions to the party.",
      blurb2: "Put any parking or arrival instructions on this second line.",
      cta: "Open in Maps",
      // Point this at your own venue. The `destination` query param is just the
      // address, URL-encoded. Keep it in step with invite.location above.
      href: "https://www.google.com/maps/dir/?api=1&destination=100%20Example%20Avenue%2C%20Anytown%2C%20TX",
      external: true,
    },
    {
      tag: "Schedule",
      title: "Itinerary",
      blurb: "See the run of show, from arrival to the big reveal and beyond.",
      blurb2: "",
      cta: "View itinerary",
      href: "/info/itinerary",
      external: false,
    },
    {
      tag: "Photos",
      title: "Add your photos",
      blurb: "Share the pictures you take during the party.",
      blurb2: "",
      cta: "Add photos",
      // A shared album or upload link. A Dropbox "file request" works well here, since
      // guests can upload without needing an account of their own. Replace this
      // placeholder, and note that anyone with the invitation link can reach it.
      href: "https://example.com/your-photo-upload-link",
      external: true,
    },
  ],
};

// The words that are not printed ON the card but are still read by every guest: the
// landing prompt, the countdown placard's heading, the print button, and the browser tab
// and link-preview copy.
//
// These lived scattered across the components until an audit found them. They are here so
// that "invite.ts is the only file you edit" is actually TRUE, rather than true of the
// card and quietly false of the first words anyone sees.
export const ui = {
  // The prompt under the closed envelope on the landing screen, and the label a screen
  // reader announces for that tap target.
  tapToOpen: "Tap to open",
  tapToOpenAria: "Tap to open the invitation",
  // The heading on the countdown placard at the bottom of the finished scene.
  bannerTitle: "Waddle it be? Countdown!",
  // The button on /print.
  printButtonLabel: "Print this invitation",
};

// The browser tab and the link preview: what people see BEFORE they open the invitation.
//
// Keep all of it vague. This is the copy that unfurls when the link is pasted into a
// group chat, and a preview that announces the occasion has spoiled the surprise before
// anyone has tapped anything.
export const site = {
  // CHANGE THIS to your own deployed domain. Next resolves the generated preview image
  // against it, so if it points somewhere else your invitation's preview will try to load
  // a stranger's image.
  url: "https://waddle-gamma.vercel.app",
  tabTitle: "You are invited!",
  shareTitle: "You Are Invited",
  shareDescription: "You are invited.",
  // The alt text on the generated preview image, for screen readers and for clients that
  // cannot render it.
  shareImageAlt: "A closed envelope. You are invited.",
};

// The /info/itinerary page (linked from the middle tile on the info screen). The rows
// render in the order given here, as a time column beside the activity, so keep them in
// chronological order. The first row's time should match `invite.time` above.
export const itineraryPage = {
  title: "Itinerary",
  backLabel: "Back",
  rows: [
    { time: "6:30 PM", text: "Guests arrive and settle in" },
    { time: "7:00 PM", text: "Snacks, desserts, celebrating" },
    { time: "7:30 PM", text: "The Big Reveal & Photos" },
    { time: "8:30 PM", text: "Wind Down and Farewells" },
  ],
};

// Drives the live countdown clock inside the invitation banner.
export const party = {
  // Date.UTC keeps this unambiguous across time zones: the value is a single absolute
  // instant in milliseconds, so every guest counts down to the same moment no matter
  // where their device clock is set. Month is 0-indexed, so 7 means August.
  //
  // Work out the UTC offset for YOUR date, not for today. Most of the US is on daylight
  // saving in August (Central = CDT = UTC-5), so 6:30 PM local is 23:30 UTC. In January
  // that same clock time would be 00:30 the NEXT day (CST = UTC-6). Get this wrong and
  // the countdown hits zero an hour early, or on the wrong day entirely, and unlike a
  // typo you cannot fix it after the guests have already seen it.
  targetUtcMs: Date.UTC(2026, 7, 5, 23, 30), // Wed Aug 5 2026, 6:30 PM US Central

  // DEMO MODE. When set, the party is always this many days from whenever the page is
  // loaded, and the date printed on the card is derived to match (snapped to the time
  // of day in `invite.time` above). The countdown therefore never expires.
  //
  // This exists so a public demo does not rot: a fixed date is in the past a month
  // later, and a visitor lands on a dead invitation reading all zeros.
  //
  // A REAL invitation must delete this line. A real party happens on a real day, and a
  // countdown that quietly re-targets itself every time a guest reloads is worse than
  // useless: it would tell them the party is always a month away.
  rollingDays: 30 as number | undefined,
};

// Every animation stage boundary, in seconds, collected in one place so the opening
// sequence is tunable without hunting through the motion components.
export const timing = {
  // The envelope sits closed at center and opens IN PLACE (it does not slide in), so
  // dragStart + dragDur are just a short pre-open beat that lands the SETTLE stage right
  // before OPEN. Kept tiny on purpose so the flap opens about a second after the visitor
  // taps, rather than after a long pause.
  dragStart: 0.15, // start of the brief pre-open beat
  dragDur: 0.5, // length of that beat (SETTLE = dragStart + dragDur = 0.65s)
  open: 1.0, // flap opens ~1s after the tap to open
  recede: 1.8, // envelope fades away behind the emerged card. Kept early on purpose:
  //             the BANNER stage has to land after HOLD (= recede + 1), so pulling
  //             recede in is what lets the duck start sooner.
  // (There is deliberately no `hold` knob here. The pause on the finished card is
  // derived in Scene.tsx as recede + RECEDE_TO_HOLD_S, so the hold can never begin
  // before the envelope has finished fading. A `hold` value here would read like a dial
  // you could turn, when in fact nothing would happen: adjust `recede` instead.)
  bannerStart: 3.0, // when the baby duck + countdown start running in from the left
  bannerDur: 5.5, // how long the duck's run-in takes (the banner slides in faster: see
  //                BANNER_SLIDE_DUR_S in Scene.tsx). Deliberately long so it reads as a
  //                calm waddle rather than a dash.
};
