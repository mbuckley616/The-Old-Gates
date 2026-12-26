// The Old Gates — a thing that is worn, off the body, for the shop's card, the book, what lies on the ground and what
// hangs in a rented room (Session 3611). While the player's body is the old one this is rig.js's wornPiece, as it
// always was; when the player wears the new figure (actors/people.js, `figureLevel`) the piece is cut from the new
// figure in that look instead, so that what is shown is what will be worn. main.js hands the switch over
// (`pieceSwitch`), so that nothing here imports the people's module and no circle is made.
import { wornPiece, bodyMaterial } from './rig.js';
import { figurePiece } from './figure.js';

let on = () => false, mat = null;
export function pieceSwitch(f) { on = f; }
export function pieceFor(spec, slot) {
  if (!on()) return wornPiece(spec, slot);
  const g = figurePiece(spec, slot); if (!g) return null;
  if (!mat) { mat = bodyMaterial(); mat.side = THREE.DoubleSide; }   /* both faces: it is hollow now, and seen into */
  const m = new THREE.Mesh(g, mat); m.userData.kind = slot;
  return m;
}
