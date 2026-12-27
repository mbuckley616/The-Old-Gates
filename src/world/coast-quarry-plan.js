/* The Gilded Coast's quarry: its numbers (Session 3727). A square hole in the scarp's foot, open to the east: a floor at 46 and
   five ledges round its other three sides, each `STEP` up and `WIDE` back from the last. `d` is how far a place is out from the
   floor's edge. The stone is drawn and solid by coast-quarry-pit.js; the land is kept under and behind it.
   `END` is the slope the north and south ledges run out into, too steep to climb */
import { lerp, smooth } from '../core/util.js';

export const F = { x0: -556, x1: -484, z0: 356, z1: 428, y: 46 }, STEP = 14, WIDE = 10, N = 5, OPEN = -485, END = 1.9;
export const top = (k) => F.y + STEP * (k + 1);                                   /* the height of ledge k, 0 the lowest */
export const endX = (k) => OPEN - (top(k) - F.y) / END;                           /* where its north and south arms stop */
export const out = (x, z) => Math.max(F.x0 - x, F.z0 - z, z - F.z1);
/* the pool in the lowest corner, before the tunnel's door; and the door itself, in the north face */
export const DOOR = { x: -508, z: F.z0, w: 3.2, h: 6.2 }, POOL = { x0: -534, x1: -495, z0: 360, z1: 376, y: F.y - 0.5, bed: F.y - 6.2 };
/* the slip the barges were hauled up, at the pool's east side: the way out of the water */
export const SLIPWAY = { x0: -508, x1: POOL.x1, z0: 361.5, z1: 367.5, y0: F.y - 5.6 };
export const inPool = (x, z) => x > POOL.x0 && x < POOL.x1 && z > POOL.z0 && z < POOL.z1;
export const wet = (x, z) => (inPool(x, z) ? POOL.y : -1e9);
/* the tunnel's other end, on the river's bank */
export const MOUTH = { x: -372, z: 27, y: 4.4, w: 3.2, h: 5.4 };
export const BOX = [-620, -330, 291, 490], BANK = [-388, -356, 20, 62];
/* what was thrown out of it, in heaps along its open side: x, z, how wide, how high. The road goes in between them */
const HEAPS = [[-466, 398, 13, 9], [-458, 421, 14, 8], [-474, 418, 9, 4.5], [-452, 384, 9, 4.5], [-470, 442, 11, 5]];

export function land(x, z, h) {
  const d = out(x, z); let y;
  if (d <= 0) y = F.y - 0.35 * smooth(-487, -489.5, x);
  else if (d < N * WIDE) { const k = Math.floor(d / WIDE), a = k ? top(k - 1) - 0.6 : F.y - (x < -490 ? 0.35 : 0); y = lerp(a, top(k) - 0.6, smooth(4, 8, d - k * WIDE)); }
  else y = lerp(top(N - 1) - 0.6, h, smooth(53, 61, d));
  if (x > endX(N - 1) - 6) y = Math.min(y, lerp(F.y + Math.max(0, OPEN - x) * END, 400, smooth(50, 54, d)));
  /* the pool's hole is wider than the pool, so that no land leans into it: the floor round it is the drawn one */
  if (x > POOL.x0 - 3 && x < POOL.x1 + 3 && z > POOL.z0 - 2.9 && z < POOL.z1 + 3) y = POOL.bed - 0.4;
  for (const q of HEAPS) { const r = Math.hypot(x - q[0], z - q[1]) / q[2]; if (r < 1) y = Math.max(y, F.y - 1 + q[3] * (1 - r * r) * (1 + 0.12 * Math.sin(x * 1.3) * Math.sin(z * 1.1))); }
  const e = Math.max(smooth(-478, -450, x), d > 50 ? smooth(53, 61, d) : 0), heap = HEAPS.some((q) => Math.hypot(x - q[0], z - q[1]) < q[2]);
  return heap ? Math.max(y, lerp(y, h, e)) : lerp(y, h, e);
}
/* a bank for the river's door to be cut in, and the sill before it */
export function bank(x, z, h) {
  const m = MOUTH, u = Math.abs(x - m.x), k = smooth(15, 7, u) * smooth(62, 46, z), sill = smooth(12, 6, u) * smooth(20, 24, z) * smooth(m.z + 1.5, m.z - 0.5, z);
  let y = Math.max(h, lerp(h, m.y + 7.4, k * smooth(m.z + 2.2, m.z + 7, z))); if (z < m.z + 2.2) y = lerp(y, m.y, sill); else if (u < 6) y = Math.min(y, lerp(m.y, y, smooth(m.z + 2.2, m.z + 7, z))); return y;
}
/* the rubble ramps, one up to each ledge: along x or z, from (a, its foot) to (b, its head), the strip across, foot and head heights */
export const RAMPS = [
  { ax: 'z', a: 421, b: 395, c: [-556, -551.2], y: [46, 60] }, { ax: 'z', a: 378, b: 351, c: [-566, -561.4], y: [60, 74] },
  { ax: 'x', a: -563, b: -536, c: [336, 340.6], y: [74, 88] }, { ax: 'x', a: -544, b: -571, c: [326, 330.6], y: [88, 102] },
  { ax: 'z', a: 364, b: 391, c: [-596, -591.4], y: [102, 116] },
];
