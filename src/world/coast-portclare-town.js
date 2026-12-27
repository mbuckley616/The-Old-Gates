/* Portclare's town (Session 3723): its houses, laid by the house kit; the three buildings that are not houses (the chapel,
   the harbour office, the rope walk); and the pictures hung at the doors that will be opened one day (`DOORS`) */
import { rng } from '../core/util.js';
import { heightAt } from './land.js';
import * as L from './coast-plan.js';
import { lay } from './coast-kit.js';
import { C, B, S, WD, Stone, door, pane, sign, yawOf } from './coast-portclare-stone.js';
import { TOWN, MAIN, APRON, FORT, LOTS, STRIP, poolD, wallD } from './coast-portclare-plan.js';

export const CHAPEL = { x: 378, z: 713, hx: 8.5, hz: 4.6 }, OFFICE = { x: 434.4, z: 777, h: 5.4 }, ROPE = { a: [446, 611.6], b: [502, 620.6], half: 3.3 };
const P = L.STREETS.port;
/* the doors piece 21 may open: what it is, and the place whose nearest house it is (or its own) */
export const DOORS = [['inn', 'jug', 424, 676], ['sail loft', 'sail', 470, 646], ['shop', 'fish', 430, 712], ['shop', 'lamp', 384, 660], ['warehouse', 'crate', 432, 746], ['house', 'star', 362, 642], ['house', 'key', 404, 752], ['house', 'gull', 330, 736]];
export const LANES = [[[324, 690], [324, 822]], [[300, 767], [432, 768]], [[330, 819], [452, 818]], [[372, 690], [372, 648]], [[424, 640], [426, 670]], [[488, 634], [530, 630]]];
let D = null;
export const quarter = () => D;
export function buildTown(g, zone) {
  D = lay(g, zone, { id: 'portclare', look: 'port', bounds: [282, 540, 606, 838], block: 60,
    ok: (x, z) => L.inPoly(x, z, TOWN) && wallD(x, z) > (z < 640 && x > 352 ? 7.6 : STRIP) && poolD(x, z) > 13.6 && heightAt(x, z) > 2.3,
    keep: [[FORT.x - 24, FORT.x + 24, FORT.z - 24, FORT.z + 30], ...LOTS, [OFFICE.x - 7, OFFICE.x + 14, OFFICE.z - 7.5, OFFICE.z + 8], { poly: [[442, 606], [506, 616], [505, 626.5], [441, 617]] }],
    open: (x, z) => poolD(x, z) < 14 || Math.hypot(x - 352, z - 614) < 9,
    streets: [{ pts: MAIN, wide: 8.5, storeys: [2, 3], shops: 0.35, gap: 0.15 },
      { pts: APRON, wide: 14, sides: 'right', look: 'basins', stores: 0.45, storeys: [3, 4], width: [6.5, 9], depth: [8, 11], wash: 0, gap: 0.3 },
      ...P.map((s, i) => ({ ...s, wide: i === 4 ? 5.5 : 6, gap: 0.45 })),
      ...LANES.map((pts) => ({ pts, wide: 5, gap: 0.6 }))] });
  const M = new Stone(3725, zone), T = new Stone(37251, zone), lit = [];
  chapel(M, T); office(M, T, lit); rope(M, T);
  /* what is left of the houses that stood on the empty plots: a course or two of their walls */
  const R = rng(37252); M.ink(C.dark, B, 0.1); for (const [x0, x1, z0, z1] of LOTS.slice(1)) for (let x = x0 + 3; x < x1 - 5; x += 8.5) for (let z = z0 + 2.5; z < z1 - 6; z += 9.5) for (const [a, b, hx, hz] of [[3.4, 0, 3.4, 0.28], [0, 3.6, 0.28, 3.6], [6.8, 3, 0.28, 3]]) { if (R() < 0.25) continue; const y = heightAt(x + a, z + b); M.block(x + a, y - 1.2, y + R.range(0.2, 0.6), z + b, hx * R.range(0.6, 1), hz * R.range(0.6, 1), 0); }
  const doors = DOORS.map(([what, pic, x, z]) => { let b = null, d = 1e9; for (const h of D.houses) { const q = Math.hypot(h.x - x, h.z - z); if (q < d && !h.taken) { d = q; b = h; } } if (!b) return null; b.taken = what; const side = b.w / 2 - 0.45, y = b.F + Math.min(b.sy[1], 3.4) - 0.1, f = b.d / 2 + (b.zs[0] || 0); sign(T, b.x + side * b.cs + f * b.sn, y, b.z - side * b.sn + f * b.cs, b.yaw - Math.PI / 2, pic); return [what, b.id, Math.round(b.x), Math.round(b.z)]; });
  g.add(M.done('coast:portclare:town'), T.done('coast:portclare:town:things', true));
  return { D, doors, lit };
}
/* a pitched roof one can stand on: along `yaw`, half-length a, half-width b */
function pitched(M, x, y, z, a, b, rise, yaw, over = 0.45) { M.ink(C.tile, 0, 0.12).roof(x, y, z, a + over, b + over, rise, yaw, C.tile2, 0.16); if (M.zone) { const Y = (lx, lz) => y + rise * (1 - Math.abs(lz) / (b + over)); M.zone.floor(x, z, a + over, b + over, yaw, Y, false); for (let k = 0; k < 5; k++) M.zone.box(x, z, a + over * 0.6, (b + over) * (1 - (k + 0.6) / 5), yaw, y - 0.1 + rise * k / 5, y + rise * (k + 0.6) / 5 - 0.1); } }
function chapel(M, T) {
  const { x, z, hx, hz } = CHAPEL, y = heightAt(x + hx, z) + 0.2, lo = Math.min(heightAt(x + hx, z), heightAt(x + hx + 6, z)) - 2, e = y + 7;
  M.ink(C.white, 1, 0.05).block(x, lo, e, z, hx, hz, 0, { floor: false }); M.ink(C.dark, B, 0.05).box(x, y - 0.2, z, hx + 0.14, 0.75, hz + 0.14); pitched(M, x, e, z, hx, hz, 2.6, 0, 0.35);
  for (const s of [-1, 1]) for (const a of [-5, 0, 5]) { M.ink(C.dark, B, 0.05).block(x + a + 2.5, lo, e - 1.6, z + s * (hz + 0.35), 0.45, 0.4, 0, { floor: false }); pane(T, x + a, y + 4, z + s * hz, s > 0 ? 0 : Math.PI, 0.42, 1.1); }
  /* its front: a wall higher than the roof, a round window, an arch with a bell in it */
  const fx = x + hx + 0.3; M.ink(C.white, 1, 0.05).block(fx, lo, e + 2.6, z, 0.45, hz + 0.3, 0); M.ink(C.coping, S, 0.05).box(fx, e + 2.6, z, 0.6, 0.14, hz + 0.45); for (const s of [-1, 1]) M.ink(C.white, 1, 0.05).block(fx, e + 2.6, e + 5.2, z + s * 1.15, 0.42, 0.42, 0, { floor: false }); M.block(fx, e + 5.2, e + 5.8, z, 0.5, 1.7, 0, { high: true }); M.ink(C.tile, 0, 0.1).roof(fx, e + 5.8, z, 1.9, 0.75, 0.9, Math.PI / 2, C.tile2); T.ink(C.gold, 0, 0.1).drum(fx, e + 3.7, z, 0.5, 0.26, 0.85, 9, true, 0.8, true); T.ink(C.wood, WD).bar([fx, e + 4.65, z - 0.8], [fx, e + 4.65, z + 0.8], 0.09);
  T.ink(C.coping, S, 0.05); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; T.box(fx + 0.47, e - 0.4 + Math.sin(a) * 0.95, z + Math.cos(a) * 0.95, 0.06, 0.2, 0.2); } T.ink(0x20262a, 0, 0).box(fx + 0.46, e - 0.4, z, 0.03, 0.62, 0.62).box(fx + 0.465, e - 0.4, z, 0.03, 0.85, 0.35).box(fx + 0.465, e - 0.4, z, 0.03, 0.35, 0.85);
  door(T, fx + 0.45, y, z, Math.PI / 2, 0.95, 3, C.blue); sign(T, fx + 0.45, y + 3.7, z + 2.6, 0, 'bell');
  M.ink(C.pale, B, 0.05).block(fx + 1.4, lo, y - 0.18, z, 1, 2.2, 0);
}
function office(M, T, lit) {
  const { x, z, h } = OFFICE, y = Math.max(heightAt(x, z), 2.6) + 0.35, lo = 0.5, e = y + 8.4; M.ink(C.pale, B, 0.05).block(x, lo, y + 3.6, z, h, h, 0, { floor: false }); M.ink(0xc99a72, 1, 0.05).block(x, y + 3.6, e, z, h - 0.1, h - 0.1, 0, { floor: false }); M.ink(C.coping, S, 0.05).box(x, y + 3.6, z, h + 0.16, 0.16, h + 0.16).box(x, e - 0.1, z, h + 0.3, 0.2, h + 0.3);
  const r = h + 0.55, tw = 2.3, A = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => [x + a, e + 0.1, z + b]), I = [[-tw, -tw], [tw, -tw], [tw, tw], [-tw, tw]].map(([a, b]) => [x + a, e + 2.1, z + b]); M.ink(C.tile, 0, 0.12); for (let k = 0; k < 4; k++) M.quad(A[(k + 1) % 4], A[k], I[k], I[(k + 1) % 4], 0.88, 0.88, 1, 1); M.ink(C.tile2, 0).quad(A[0], A[1], A[2], A[3], 0.5, 0.5, 0.5, 0.5); if (M.zone) { M.zone.floor(x, z, r, r, 0, (a, b) => e + 0.1 + 2 * Math.min(1, (r - Math.max(Math.abs(a), Math.abs(b))) / (r - tw))); for (let k = 0; k < 4; k++) M.zone.box(x, z, r - k * (r - tw) / 4 - 0.4, r - k * (r - tw) / 4 - 0.4, 0, e + k * 0.5 - 0.1, e + k * 0.5 + 0.2); }
  /* the look-out over it, from which every ship that came in was written down; two of its panes are boarded */
  M.ink(0xc99a72, 1, 0.05).block(x, e, e + 5, z, tw, tw, 0, { floor: false }); M.ink(C.coping, S, 0.05).block(x, e + 5, e + 5.25, z, tw + 0.5, tw + 0.5, 0, { high: true }); for (const a of [-1, 1]) for (const b of [-1, 1]) T.ink(C.white, WD, 0.1).box(x + a * (tw - 0.25), e + 6.4, z + b * (tw - 0.25), 0.14, 1.2, 0.14); T.ink(0x20262a, 0, 0).box(x, e + 6.4, z, tw - 0.45, 1.15, tw - 0.45); T.ink(0xffc766, 5, 0).box(x + tw - 0.42, e + 6.4, z, 0.05, 0.95, tw - 0.7); T.ink(C.grey, WD, 0.2).box(x, e + 6.2, z + tw - 0.4, 1.2, 0.5, 0.05, 0).box(x + 0.2, e + 6.9, z + tw - 0.38, 1.1, 0.12, 0.05); if (M.zone) M.zone.box(x, z, tw - 0.2, tw - 0.2, 0, e + 5, e + 7.7); lit.push([x + tw + 0.6, e + 6.4, z, 1, 0.62, 0.28, 12]);
  const t = tw + 0.5, Q = [[-t, -t], [t, -t], [t, t], [-t, t]].map(([a, b]) => [x + a, e + 7.6, z + b]), top = [x, e + 9.8, z]; M.ink(C.tile, 0, 0.12); for (let k = 0; k < 4; k++) M.tri(Q[(k + 1) % 4], Q[k], top, 0.88, 0.88, 1); M.ink(C.tile2, 0).quad(Q[0], Q[1], Q[2], Q[3], 0.5, 0.5, 0.5, 0.5); if (M.zone) for (let k = 0; k < 5; k++) { const q = t * (1 - (k + 0.5) / 5); M.zone.box(x, z, q, q, 0, e + 7.6 + k * 0.44, e + 8.04 + k * 0.44); M.zone.floor(x, z, q, q, 0, e + 8.04 + k * 0.44, true); } T.ink(C.iron, 0).bar([x, e + 9.6, z], [x, e + 11.6, z], 0.04); T.bar([x - 0.7, e + 11, z], [x + 0.7, e + 11, z], 0.03);
  for (const [yaw, a, b] of [[Math.PI / 2, 1, 0], [0, 0, 1], [Math.PI, 0, -1]]) for (const o of [-3.2, 0, 3.2]) { const px = x + a * h + (b ? o : 0), pz = z + b * h + (a ? o : 0); pane(T, px - a * 0.1, y + 5.8, pz - b * 0.1, yaw, 0.5, 0.95, a === 1 && o === 0); if (!(a === 1 && o === 0)) pane(T, px, y + 1.9, pz, yaw, 0.45, 0.7); }
  door(T, x + h, y, z, Math.PI / 2, 0.95, 2.6, C.blue); sign(T, x + h, y + 3.2, z - 1.9, 0, 'anchor'); M.ink(C.pale, B, 0.05).block(x + h + 0.8, lo, y - 0.12, z, 0.8, 1.6, 0);
}
function rope(M, T) {
  const { a, b, half } = ROPE, x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, yaw = yawOf(a, b), y = 2.9, c = Math.cos(yaw), s = Math.sin(yaw), e = y + 3.4, at = (u, v) => [x + u * c + v * s, z - u * s + v * c];
  M.ink(C.white, 1, 0.06).block(x, 0.8, e, z, l, half, yaw, { floor: false }); M.ink(C.dark, B, 0.05).box(x, y - 0.4, z, l + 0.12, 0.8, half + 0.12, yaw); pitched(M, x, e, z, l, half, 1.9, yaw, 0.5);
  for (let k = 0; k < 14; k++) for (const f of [-1, 1]) { const [px, pz] = at(-l + (k + 0.5) * l / 7, f * half); T.ink(C.wood, WD, 0.1).box(px, y + 1.9, pz, 1.1, 0.75, 0.05, yaw); T.ink(k % 5 === 2 ? 0x20262a : [C.door, C.blue, 0x6f6a55][k % 3], WD, 0.25); for (const q of [-0.52, 0.52]) { const [ix, iz] = at(-l + (k + 0.5) * l / 7 + q, f * (half + 0.05)); T.box(ix, y + 1.9, iz, 0.47, 0.66, 0.05, yaw); } }
  const [dx, dz] = at(-l, 0); door(T, dx, y, dz, yaw - Math.PI / 2, 1.1, 2.5, C.door); const [ex, ez] = at(-l, 1.9); sign(T, ex, y + 3, ez, yaw + Math.PI, 'rope');
}
