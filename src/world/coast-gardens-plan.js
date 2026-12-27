/* The garden terraces: every measured number, and the ground they stand on (Session 3705). Metres, the region's own frame.
   THE GROUND. The land is a grid of 2 m whose points lie on even numbers, and it cannot fall sheer: between two of its
   points it leans. So every step is laid on even numbers, and what leans between them is always inside something: behind a
   wall's face, under the slab on top of it, or in the thickness of a wall two metres through. Move a number here by an odd
   amount and grey land comes out of a wall's foot. */
import { lerp } from '../core/util.js';

/* the seven terraces: where each begins, west to east, and the sea's edge; how high each lies. A drop is 5.5 m: under the
   six that anyone may fall and not be hurt, so whoever likes may go down the garden by its walls */
export const X = [480, 502, 524, 548, 574, 594, 622, 646], L = [36, 30.5, 25, 19.5, 14, 8.5, 3];
export const AX = -402;                      /* the water's line: the Great Court's fountain stands on it */
export const Z = { edge: -462, ride0: -460, ride1: -452, in0: -450, in1: -354, face: -352 };
/* the ride: one long slope down the north side, level where it passes the middle of each terrace (`REST`), open to it there */
export const REST = [488, 513, 536, 561, 584, 608, 634], FLAT = 3;
export function rideY(x) {
  if (x <= REST[0] + FLAT) return L[0];
  for (let k = 1; k < 7; k++) { const a = REST[k - 1] + FLAT, b = REST[k] - FLAT; if (x < a) return L[k - 1]; if (x < b) return lerp(L[k - 1], L[k], (x - a) / (b - a)); }
  return L[6];
}
export const stepOf = (x) => { let k = 0; while (k < 6 && x >= X[k + 1]) k++; return k; };
/* the quay's edge along the river, x 480 to 646; and its other end, the sea wall at x 646 */
export const QUAY = { x0: 480, z0: -319.5, x1: 646, z1: -347 }, quayZ = (x) => lerp(QUAY.z0, QUAY.z1, (x - QUAY.x0) / (QUAY.x1 - QUAY.x0));
/* the long pool on the third terrace, its bed let half a metre into the ground */
export const POOL = { x0: 530, x1: 538, z0: -436, z1: -368, deep: 0.5 };
/* behind the third wall: the grotto at the back of the wide fall, and the gallery that runs from it to the river front */
export const GROT = { x0: 540, x1: 547, z0: -408, z1: -396 }, GALL = { x0: 544, x1: 547, z1: -352 };
/* and the two small ones under the fifth */
export const NICHE = [-32, 32].map((o) => ({ o, half: 1.7, x0: 592 }));
/* where the ground is let down inside a wall, to the terrace below: points of the land, both ends counted */
const CUTS = [[540, 546, -408, -396, 3], [544, 546, -396, -354, 3], ...NICHE.map((n) => [592, 592, AX + n.o - 2, AX + n.o + 2, 5])];

export const LAND = [{ box: [480, 670, -462, -262], y(x, z, h) {
  if (z < -461 || (x < 481 && z > Z.face)) return h;                       /* the first row of points is the Court's edge, held level with it */
  if (x > 643) return Math.min(h, -4.5);                                   /* the sea, up to the wall */
  if (z > quayZ(x) - 3) return Math.min(h, -3.5);                          /* the river; the quay's edge is a slab over it */
  if (z > Z.face - 1 || x >= X[6]) return z <= Z.ride1 ? Math.max(3, rideY(x)) : 3;
  if (z < Z.in0 - 1) return rideY(x);
  const k = stepOf(x + 1); for (const c of CUTS) if (x >= c[0] && x <= c[1] && z >= c[2] && z <= c[3]) return L[c[4]];
  if (x >= POOL.x0 && x <= POOL.x1 && z >= POOL.z0 && z <= POOL.z1) return L[2] - POOL.deep;
  return x > X[k + 1] - 1 ? L[k + 1] : L[k];
} }];
/* what is grass; everything else in the garden is gravel or stone */
const sides = (x0, x1, a, b) => [-1, 1].map((s) => [x0, x1, Math.min(AX + s * a, AX + s * b), Math.max(AX + s * a, AX + s * b)]);
export const TURF = [...sides(507, 520.5, 5.5, 46), ...sides(589, 592.5, 12, 46), ...sides(598, 619, 3, 47)];
export function paint(T) {
  T.bare([{ box: [480, 646, -461, -262] }]);
  for (const [x0, x1, z0, z1] of TURF) T.grass([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
}
