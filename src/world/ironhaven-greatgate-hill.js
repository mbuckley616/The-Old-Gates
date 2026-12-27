/* Water's great gate, the hill it was cut out of (Session 3788; his C on #3263). A crag standing out of the Tidewater, laid in the
   country's own land (`raw` in world/ironhaven.js), so that its rock, its grass, what grows on it and what one stands on are the
   land's. Numbers and plain functions, and no other module of the gate's: the land is made before any of them is */
import { smooth, fbm } from '../core/util.js';

/* the gate's own place: the middle of the slit's foot, the way it looks (north-west, at the city), the lake's middle water,
   the sill of the slit and how deep its stones are set. `u` is metres to the right as one looks at it, `d` metres in behind its face */
export const GATE = { x: 474, z: 80, n: [-0.7507, -0.6606], water: 215, sill: 216.6, foot: 203, cy: 224, r: 66 };
const [A, B] = GATE.n, CREST = GATE.water + 79, BED = 204, TOE = [[205, 205], [210.5, 212.8], [217.5, 216.7], [220.5, 220.5]];
export const inGate = (x, z) => { const dx = x - GATE.x, dz = z - GATE.z; return [dx * B - dz * A, -(dx * A + dz * B)]; };
/* how much of the hill there is at a place, 0 to 1: its toe is gentle, its sides are not */
function share(u, d) {
  const e = d - 46, r = Math.hypot(u / 112, e / (e > 0 ? 64 : 47)); if (r >= 1) return 0;
  return 1 - smooth(0.3, 1, r + 0.05 * fbm(u * 0.03 + 9, d * 0.03, 2, 377) * smooth(0.2, 0.6, r));
}
/* the land's height with the hill on it, where `h` is the lake's bed. Before the rings nothing: they stand in open water */
export function hillY(x, z, h) {
  const dx = x - GATE.x, dz = z - GATE.z; if (dx < -100 || dx > 190 || dz < -100 || dz > 170) return h;
  const [u, d] = inGate(x, z), w = Math.abs(u); if (d < -4 || d > 112 || w > 114 || (w < 65 && d < 38)) return h;
  const k = share(u, d); if (k <= 0) return h;
  let y = BED + (CREST - BED) * k; y += (fbm(u * 0.045, d * 0.045, 3, 371) * 13 + fbm(u * 0.16, d * 0.16, 2, 373) * 3) * smooth(0.02, 0.3, k) * smooth(0, 10, Math.abs(d - 42));
  /* a shore round it between the lake's lowest and highest water, that one who swims there can walk up */
  for (let i = 1; i < TOE.length; i++) if (y > TOE[i - 1][0] && y <= TOE[i][0]) { y = TOE[i - 1][1] + (y - TOE[i - 1][0]) * (TOE[i][1] - TOE[i - 1][1]) / (TOE[i][0] - TOE[i - 1][0]); break; }
  /* it stands in ledges, level enough to hold grass and trees, with a face under each: no two round it at one height */
  if (y > 219) { const up = 16, t = (y - 219) / up + fbm(u * 0.013, d * 0.013 + 5, 2, 379) * 1.1, i = Math.floor(t), f = t - i, e = f < 0.62 ? f * 0.18 : 0.1116 + (f - 0.62) / 0.38 * 0.8884; y += (i + e - t) * up * smooth(219, 225, y) * smooth(0, 9, Math.abs(d - 42) + (w > 67 ? 9 : 0)); }
  if (w < 67 && d < 47) y = Math.min(y, GATE.cy + Math.sqrt(Math.max(0, GATE.r * GATE.r - u * u)) - 3.2);
  return Math.max(h, y);
}
/* where the hill is clear of the water and of the gate's own stones: where grass and trees may be */
export function hillGreen(x, z) { const [u, d] = inGate(x, z); return d < -4 || d > 112 || Math.abs(u) > 114 || (Math.abs(u) < 70 && d < 49) ? 0 : smooth(0.16, 0.24, share(u, d)); }
/* its outline, to wipe the lake bed's mud off it: [x, z] */
export const hillEdge = (k = 0.86) => Array.from({ length: 48 }, (_, i) => { const a = i / 48 * Math.PI * 2, u = Math.cos(a) * 112 * k, e = Math.sin(a), d = 46 + e * (e > 0 ? 64 : 47) * k; return [GATE.x + B * u - A * d, GATE.z - A * u - B * d]; });
