/*
  Home page: THE invitation.

  The invitation uses Option B: the three-duck family lineup wearing YELLOW bow ties
  (public/ducks/parents-lineup.png). The bows were recolored from the source art's blue
  and pink to yellow precisely so the artwork never hints at the answer.

  OPTION A IS SAVED, not deleted. The cozy nuzzling couple + baby watercolor still lives
  at public/ducks/parents-couple.png, is still a variant of ParentArt, and the /couple
  route still renders it. To switch back, change the `variant` below from "lineup" to
  "couple" (and the matching one in app/print/page.tsx so the printable card agrees).
  That is the only edit needed.

  Scene is a client component (framer-motion plus the live countdown clock run in the
  browser), so this server page simply hands off to it, passing the chosen parent art
  into the card's `ornament` slot. There is deliberately no wrapper layout here: Scene
  owns the full-viewport, overflow-hidden stage itself.
*/
import Scene from "./Scene";
import ParentArt from "./art/ParentArt";

export default function Home() {
  return <Scene ornament={<ParentArt variant="lineup" />} />;
}
