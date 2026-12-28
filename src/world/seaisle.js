/* global THREE */
// The island that breathes, as a shape (Session 3854; docs/regions/the-sea.md, section 1): how high it is at a place, what grows where, and where in the sea it lies
// each day. Nothing here moves and nothing here is drawn; world/seaisle-live.js does the one and world/seaisle-look.js the other.
//   Its own space: x across, z along, y up from the still water. It lies with its high end to -z and its low end to +z. It is a back: four hundred metres of one, that
// comes up for days and goes under for an hour. So it is long and has no bays; one flank goes down steep into deep water and the other runs out shallow under weed; nothing
// grows that the salt kills; and all that grows is combed one way, toward the high end, by the water that runs up it each time it goes down. That is also the way to run.
//   Nothing in the game says so.
//   A ship can come in to it at one place (Session 3918; his note, 28 Dec 2026: "clearly only one obviously accessible area to dock"): the shelf by the high end, which goes under last. All the rest
// of its shore has a brim of rock just under the water (`BRIM`), with heads of it standing out (`HEADS`), and the sea breaks on that; the end itself is a bare face.
import { clamp, fbm, lerp, rng, smooth } from '../core/util.js';
import { HARBOURS, SMALL, THINGS, WAYS } from './seachart.js';

/* metres. `brow`: the end that goes under last, where it falls into the sea */
export const G0 = { x: -110, z: -240, cell: 2.6, nx: 86, nz: 210 };
export const POOL = { x: -7, z: 30, r: 13.5, y: 2.72, deep: 0.62 }, CLEFT = { x: 5, z: 142, half: 7.5, yaw: 0.16 }, SHELF = { z: -148, half: 11, y: 1.95 }, BROW = -204, LOW = 214, FLOOR = -17;
/* the height of its middle line from end to end, and half its width: [z, high, half wide] */
const LINE = [[-240, -34, 26], [-226, -17, 34], [-212, -4.2, 41], [-204, 2.2, 45], [-192, 7.6, 49], [-174, 10.6, 53], [-150, 11.2, 57], [-116, 9.6, 63], [-70, 7.2, 71], [-24, 5.1, 76], [30, 4.2, 78], [80, 3.7, 75], [126, 3.1, 68], [168, 2.2, 56], [198, 1.0, 44], [222, -1.2, 34], [254, -5, 24], [286, -12, 14], [306, -20, 8]];
function line(z) { let i = 1; while (i < LINE.length - 1 && LINE[i][0] < z) i++; const a = LINE[i - 1], b = LINE[i], t = clamp((z - a[0]) / (b[0] - a[0]), 0, 1), s = t * t * (3 - 2 * t) * 0.5 + t * 0.5; return [lerp(a[1], b[1], s), lerp(a[2], b[2], t)]; }
/* how far over the shelf's edge a place is; and the shelf's own edge, at x */
const EDGE = 51.2;

/* what it is at a place, worked out once a corner: height, and how far round its side it is (0 its middle line, 1 about the water) */
function make(x, z) {
  const [c, w] = line(z), n = fbm(x * 0.013 + 3, z * 0.009, 3, 42), e = x > 0 ? 3.9 : 2.25, wide = w * (x > 0 ? 0.96 : 1.12) * (1 + 0.16 * fbm(z * 0.011, x > 0 ? 7 : 2, 3, 9)), r = Math.abs(x) / wide;
  let y = c - (x > 0 ? 11.5 : 8.2) * Math.pow(r, e); const dry = smooth(-1, 2.4, y);
  y += (1.5 * n + 0.75 * fbm(x * 0.045, z * 0.03, 3, 8) + 0.3 * fbm(x * 0.13, z * 0.08, 2, 5)) * dry;
  if (y < 1.6) y = lerp(y, 0.62 + (y - 1.6) * 0.72 + (y < 0 ? y * 0.3 : 0), smooth(1.6, 0.4, y) * (x < 0 ? 1 : 0.35));   /* the weed's shore, laid flatter */
  /* the hollow with the pool */
  { const d = Math.hypot((x - POOL.x) / 1.12, z - POOL.z) + 1.6 * fbm(x * 0.07, z * 0.07, 2, 3), bowl = POOL.y - POOL.deep + 2.4 * Math.pow(Math.max(0, d) / POOL.r, 2.6); y = lerp(Math.min(y, bowl), y, smooth(POOL.r * 1.0, POOL.r * 1.75, d)); if (d < POOL.r * 1.5) y = Math.max(y, Math.min(bowl, POOL.y + 0.5)); }
  /* the shelf on the steep side, near the high end: a ship can lie against it, for its edge falls straight into deep water */
  if (x > 14) { const k = smooth(SHELF.half + 9, SHELF.half, Math.abs(z - SHELF.z)); if (k > 0) { const back = x - 31, s = x > EDGE ? SHELF.y - 0.4 - (x - EDGE) * 4.2 : back > 0 ? SHELF.y + 0.12 * fbm(x * 0.1, z * 0.1, 2, 4) : SHELF.y + Math.pow(-back, 1.12) * 0.42; y = lerp(y, x > EDGE ? Math.min(s, y + 30) : Math.min(s, Math.max(y, SHELF.y)), k); } }
  return [Math.max(y, -40), r];
}
/* The brim: how wide it is, in metres out from the still water's line; how far under the water its top lies, least and most (less than a ship draws, and never out of it, so that where the
   water's line runs is what it was; she is stopped by it as if it stood `more` higher, so that no part of her slips over a low place in it); and where there is none: [the first z of it, the last] on the steep side and on the shallow, and the way in to the shelf, `way` metres to either side of it.
   Off the end itself there is none, for whoever leaps off it as it goes */
export const BRIM = { wide: 25, top: [-0.62, -1.05], steep: -199, shallow: -192, way: 35, more: 0.95 };
export const brimAt = (x, z, d) => { const end = x > 0 ? BRIM.steep : BRIM.shallow, k = smooth(end, end + 7, z) * (x > 0 ? smooth(BRIM.way, BRIM.way + 7, Math.abs(z - SHELF.z)) : 1); return k * smooth(BRIM.wide + 5, BRIM.wide - 3, d + 5 * fbm(x * 0.05, z * 0.05, 2, 61)); };
/* how still the water lies: in the way in to the shelf, and out from it, wider the further */
export const calmAt = (x, z) => (x < 34 ? 0 : smooth(34, 50, x) * smooth(112, 86, x) * smooth(38 + (x - 50) * 0.12, 22 + (x - 50) * 0.12, Math.abs(z - SHELF.z)));
export const N = G0.nx * G0.nz, H = new Float32Array(N), GIRTH = new Float32Array(N), SURF = new Float32Array(N), OUT = new Float32Array(N);
let made = false;
/* once: seventeen thousand corners, and how far each is from the water's edge */
export function shape() {
  if (made) return; made = true; const S = G0.cell; for (let j = 0, k = 0; j < G0.nz; j++) for (let i = 0; i < G0.nx; i++, k++) { const [y, r] = make(G0.x + i * S, G0.z + j * S); H[k] = y; GIRTH[k] = r * (i * S + G0.x < 0 ? -1 : 1); }
  const E = []; for (let j = 0, k = 0; j < G0.nz; j++) for (let i = 0; i < G0.nx; i++, k++) { const a = H[k] > 0; if ((i && a !== H[k - 1] > 0) || (j && a !== H[k - G0.nx] > 0)) E.push(i * S, j * S); }
  for (let j = 0, k = 0; j < G0.nz; j++) for (let i = 0; i < G0.nx; i++, k++) { let d = 1e9; for (let q = 0; q < E.length; q += 2) { const a = E[q] - i * S, b = E[q + 1] - j * S, l = a * a + b * b; if (l < d) d = l; } OUT[k] = (H[k] > 0 ? -1 : 1) * Math.sqrt(d); }
  for (let j = 0, k = 0; j < G0.nz; j++) for (let i = 0; i < G0.nx; i++, k++) { const x = G0.x + i * S, z = G0.z + j * S, d = OUT[k]; if (d <= 0 || d > 46) continue; const b = brimAt(x, z, d), t = lerp(BRIM.top[0], BRIM.top[1], 0.5 + fbm(x * 0.11, z * 0.07, 2, 19)); if (b > 0) H[k] = Math.max(H[k], lerp(-26, t, Math.pow(b, 0.4))); SURF[k] = b * smooth(2, 8, d); }
}
/* a number of the net at a place: on the very triangles that are drawn (seaisle-look.js cuts each square the same way) */
export function on(A, x, z, off) {
  const u = (x - G0.x) / G0.cell, v = (z - G0.z) / G0.cell, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= G0.nx - 1 || j >= G0.nz - 1) return off;
  const a = u - i, b = v - j, k = j * G0.nx + i, p = A[k], q = A[k + 1], r = A[k + G0.nx], s = A[k + G0.nx + 1]; return a + b <= 1 ? p + (q - p) * a + (r - p) * b : s + (r - s) * (1 - a) + (q - s) * (1 - b);
}
export const heightAt = (x, z) => on(H, x, z, -40);
/* metres outside the line where it meets the still water, under 0 within it; past the net, by how far past */
export function outside(x, z) { const S = G0.cell, X = clamp(x, G0.x, G0.x + (G0.nx - 1.01) * S), Z = clamp(z, G0.z, G0.z + (G0.nz - 1.01) * S); return on(OUT, X, Z, 0) + Math.hypot(x - X, z - Z); }
export const slopeAt = (x, z, d = 1.3) => Math.hypot(heightAt(x + d, z) - heightAt(x - d, z), heightAt(x, z + d) - heightAt(x, z - d)) / (2 * d);

/* ---------------- what grows ---------------- */
/* how much turf there is: none on the weed's shore, in the pool, on the bare back of the brow or about the cleft */
export function turfAt(x, z, y = heightAt(x, z)) {
  const n = fbm(x * 0.05, z * 0.028, 3, 12), pool = Math.hypot((x - POOL.x) / 1.12, z - POOL.z), cleft = Math.hypot((x - CLEFT.x) * 1.1, (z - CLEFT.z) * 0.62), shelf = x > 27 && Math.abs(z - SHELF.z) < SHELF.half + 6 ? 0 : 1;
  return smooth(1.75, 2.7, y + n * 1.3) * smooth(POOL.r * 0.98, POOL.r * 1.22, pool) * smooth(6.5, 12, cleft + n * 4) * smooth(-0.62, -0.18, fbm(x * 0.026 + 5, z * 0.016, 3, 77)) * smooth(0.8, 0.5, slopeAt(x, z)) * smooth(BROW + 9, BROW + 24, z + n * 12) * shelf;
}
/* the one that is as old as the place, on the shoulder over the shelf: it stands higher than the back does, so that it is seen from every side (Session 3918) */
export const GREAT = { x: 16, z: -157, h: 9 };
/* the heads of rock that stand out of the brim: [x, z, how far across, how high]. Solid, and white water about each */
export function heads() {
  const R = rng('sea:isle:heads'), out = []; for (let i = 0; i < 6000 && out.length < 92; i++) { const x = R.range(-108, 108), z = R.range(-200, 250), d = outside(x, z); if (d < 9 || d > BRIM.wide - 1 || on(SURF, x, z, 0) < 0.93) continue; const r = R.range(0.7, 2.3); if (out.some((q) => Math.hypot(q[0] - x, q[1] - z) < (R() < 0.35 ? 3.5 : 12))) continue; out.push([x, z, r, 0.35 + r * R.range(0.3, 0.8)]); } return out;
}
/* the trees: where, how tall, and which way round the few that are not quite combed lean */
export function trees() {
  const R = rng('sea:isle:trees'), out = []; for (let i = 0; i < 900 && out.length < 24; i++) { const x = R.range(-52, 44), z = R.range(-176, 104), y = heightAt(x, z); if (turfAt(x, z, y) < 0.55 || out.some((t) => Math.hypot(t.x - x, t.z - z) < (R() < 0.5 ? 6 : 17)) || PLANTS.some((p) => Math.hypot(p.x - x, p.z - z) < 4) || Math.hypot(x - POOL.x, z - POOL.z) < POOL.r + 5) continue; out.push({ x, z, y, h: R.range(2.3, 4.4), yaw: R.range(-0.3, 0.3), n: i }); } const g = GREAT; return [...out.filter((t) => Math.hypot(t.x - g.x, t.z - g.z) > 9), { x: g.x, z: g.z, y: heightAt(g.x, g.z), h: g.h, yaw: 0.1, n: 3, great: true }];
}
/* what is taken here and nowhere else. All of it from the pool to the low end: two hundred metres and more from where the last of it goes under. [kind, x, z] */
const ROWS = [['ebb_rose', -27, 16], ['ebb_rose', 13, 13], ['saltlamp', -23.5, 21], ['saltlamp', 11.5, 27], ['ebb_rose', 24, 32], ['saltlamp', -9, 48.5], ['ebb_rose', -30, 44], ['ebb_rose', 24, 55], ['ebb_rose', -8, 63], ['ebb_rose', -21, 73], ['ebb_rose', 15, 75], ['saltlamp', 3, 69]];
export const PLANTS = ROWS.map(([kind, x, z], i) => ({ i, kind, x, z, get y() { return heightAt(x, z); } }));
export const LABEL = { ebb_rose: 'Gather the ebb-rose', saltlamp: 'Gather the saltlamp' };

/* ---------------- where it is ---------------- */
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
export const wayAt = (x, z) => { let d = 1e9; for (const w of WAYS) for (let i = 1; i < w.pts.length; i++) d = Math.min(d, seg(x, z, w.pts[i - 1], w.pts[i])); return d; };
/* metres. From a way: never so near that a trader's hull meets it, never so far that she who sails by does not see it. From the others: so that no two share the sea's numbers (game/crossing.js, `pin`) */
export const ROOM = { near: 640, far: 980, thing: 1300, ice: 1500, small: 520, anew: 900, port: 1350, coast: 1900 };
/* the day's place, from the world's own seed: a stream of its own, so nothing else that rolls can move it. The first day it lies due north, for the links that begin beside it.
   `clear(x, z)`: whether that sea is open, asked of whoever knows the land (world/sea.js, `rough`) */
let days = null;
/* today's: never within `ROOM.anew` of where it lay yesterday. Each is found from the one before it, from the first day on (a hundredth of a millisecond a day), and kept */
export function placeOf(day, seed, clear) { if (!days || days.seed !== (seed || 0)) days = { seed: seed || 0, at: [null] }; for (let d = days.at.length; d <= day; d++) days.at.push(oneOf(d, seed, clear, days.at[d - 1])); return days.at[day]; }
function oneOf(day, seed, clear, was) {
  const R = rng(`sea:isle:${seed || 0}:${day}`), O = Object.entries(THINGS).filter(([id]) => id !== 'back'); let best = null;
  for (let i = 0; i < 4000; i++) {
    const x = Math.round(R.range(-2200, 4400)), z = Math.round(R.range(-8600, 600)), yaw = R.range(-Math.PI, Math.PI), w = wayAt(x, z); if (w < ROOM.near || w > ROOM.far || (was && Math.hypot(x - was.x, z - was.z) < ROOM.anew)) continue;
    if (O.some(([id, q]) => Math.hypot(q.x - x, q.z - z) < (id === 'ice' ? ROOM.ice : ROOM.thing)) || Object.values(SMALL).some((q) => Math.hypot(q.x - x, q.z - z) < ROOM.small) || Object.values(HARBOURS).some((q) => Math.hypot(q.x - x, q.z - z) < ROOM.port) || !clear(x, z)) continue;
    best = { x, z, yaw: day === 1 ? 0 : yaw, tries: i }; break;
  }
  return best;
}
