/*
  Option B (/lineup). The same animated invitation with the three-duck family lineup in
  the card's ornament slot. This is what the home page (/) currently renders, so this
  route is a standalone view of the SAME look; its sibling /couple is the alternative.
  Kept live so the choice stays reversible: see app/page.tsx for the one-line switch.
  Scene is a client component, so this server page just hands off to it.
*/
import Scene from "../Scene";
import ParentArt from "../art/ParentArt";

export default function LineupOption() {
  return <Scene ornament={<ParentArt variant="lineup" />} />;
}
