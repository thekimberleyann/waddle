/*
  Option A (/couple). The cozy "couple + baby" watercolor scene in the card's ornament
  slot. This is the ALTERNATIVE look: the home page (/) currently renders the "lineup"
  variant. Kept live so you can compare the two inside the real animated invitation and
  switch with a one-line change (see app/page.tsx). Scene is a client component, so this
  server page just hands off to it, passing the chosen ornament.
*/
import Scene from "../Scene";
import ParentArt from "../art/ParentArt";

export default function CoupleOption() {
  return <Scene ornament={<ParentArt variant="couple" />} />;
}
