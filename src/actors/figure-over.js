/* global THREE */
/* What a person wears that is their own, laid into their body's shape, and their hair drawn in under a hat (Session 3612; a file of its
   own since Session 3778, so that the thread that cuts bodies does this too: actors/bodyworker.js). actors/people.js says what is asked.
   Everything here is sums on what it is handed, and what it is handed can be posted to a thread: numbers and arrays, no functions */
import { HUMAN_BONES } from './bones.js';
import { wideOf, wideBack } from './figure-child.js';

/* (Session 3647: the figure's head is 12% larger and stands lower, so a hat is made 12% larger and `HAT_DY` lower: it
   sits on the head as it sat) */
export const HAT = 0.98 * 1.12, HAT_DY = -0.0165;
const HEAD = HUMAN_BONES.findIndex((b) => b[0] === 'head');
const onHead = (I, W, j) => { let w = 0; for (let k = j; k < j + 4; k++) if (I[k] === HEAD) w += W[k]; return w; };
/* a hat as rig.js's bones have it, brought down to where the figure's head is */
export function sunk(g) { const P = g.attributes.position.array, I = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array; for (let i = 0, j = 0; i < P.length; i += 3, j += 4) { const w = onHead(I, W, j); if (w > 0) P[i + 1] += HAT_DY * w; } return g; }
/* the hat's arrays after the body's. The body's is let go; the hat's is kept by whoever made it, for the same person's next shape */
function laid(g, e) {
  const n = g.attributes.position.count, out = new THREE.BufferGeometry();
  for (const k in g.attributes) { const a = g.attributes[k], b = e.at[k]; if (!b) throw new Error('what is worn has no ' + k); const T = new a.array.constructor(a.array.length + b.length); T.set(a.array); T.set(b, a.array.length); out.setAttribute(k, new THREE.BufferAttribute(T, a.itemSize, a.normalized)); }
  const ai = g.index.array, bi = e.index, I = new (n + e.at.position.length / 3 > 65535 ? Uint32Array : Uint16Array)(ai.length + bi.length); I.set(ai); for (let i = 0; i < bi.length; i++) I[ai.length + i] = bi[i] + n; out.setIndex(new THREE.BufferAttribute(I, 1)); out.userData = g.userData;
  g.dispose(); return out;
}
/* Hair under a hat (Session 3612): the figure's hair stands off the skull further than rig.js's, and came through a cap in
   flecks. `u` is the hollow of the hat, `{ c, r }`, an ellipsoid whose middle is at the brim; whatever of the head stands
   above the brim and outside it is drawn in onto it. What hangs below the brim is left as it grew. With `wrap` (a coif or a
   kerchief, `HS` times the size it was drawn for) that is everywhere but in the opening for the face, where a little shows at
   the temples, and below the ears in front (the jaw is not hair). With `kid` it is a child's: found on the grown head and
   carried over, the hat close to the head if `hug` */
function tuck(g, u) {
  const P = g.attributes.position.array, I = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, c0 = u.c[0], c1 = u.c[1] + HAT_DY, c2 = u.c[2], r = u.r, HS = u.HS, y0 = 1.548 + HAT_DY;
  for (let i = 0, j = 0; i < P.length; i += 3, j += 4) {
    let X = P[i], y = P[i + 1], Z = P[i + 2]; if (onHead(I, W, j) < 0.9) continue;
    if (u.kid && y > 1.5) { const q = wideBack(u.kid, [X / HS, 1.56 + (y - y0) / HS, Z / HS], u.hug); X = q[0] * HS; y = y0 + (q[1] - 1.56) * HS; Z = q[2] * HS; }
    if (u.wrap) { const hx = X / HS, hy = 1.56 + (y - 1.548) / HS, hz = Z / HS; if ((hz < -0.03 && hy < 1.768 - Math.abs(hx) * 0.12) || (hy < 1.665 && hz < 0.03)) continue; } else if (y <= c1) continue;
    const dx = (X - c0) / r[0], dy = (y - c1) / r[1], dz = (Z - c2) / r[2], d = Math.hypot(dx, dy, dz); if (!(d > 1)) continue;
    let x = c0 + dx / d * r[0], h = c1 + dy / d * r[1], z = c2 + dz / d * r[2];
    if (u.kid) { const q = wideOf(u.kid, [x / HS, 1.56 + (h - y0) / HS, z / HS], u.hug); x = q[0] * HS; h = y0 + (q[1] - 1.56) * HS; z = q[2] * HS; }
    P[i] = x; P[i + 1] = h; P[i + 2] = z;
  }
}
/* a shape with its person's own things on: `over` { at: { position, … }, index } and `under` as `tuck` has it, or neither */
export const withOver = (g, o) => { if (!o) return g; if (o.under) tuck(g, o.under); return laid(g, o.over); };
