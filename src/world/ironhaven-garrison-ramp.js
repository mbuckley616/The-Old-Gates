/* Ironhaven, piece 8: the ramp from the Garrison up to the Keep's east gate (Session 3553).
   A road for carts and horses, where the Long Stair is for feet: 148 m long and 53 m up, an even slope of 36 in a
   hundred, 9 m wide between parapets. It leaves the street beside the Barracks and climbs north along the crag's east
   side, on solid work at first and then on pointed arches that grow with it to 30 m; turns on a bastion that stands
   over the city's wall; comes back south between that and the rock; and turns in over the rock's lip to the opening the Keep's own
   piece left for it at (56, -455). The land is not reshaped: it stands on its own piers, their feet in the ground. */
import { C, SURF } from './ironhaven-garrison-kit.js';

export const RAMP = { x: 93, z0: -376, z1: -484, half: 4.5, y0: 243.07, slope: 0.358, back: 81, turn: [75, 99, -498, -484], land: [76.5, 85.5, -459, -450], lip: 64, gate: -454.6, top: 296.56 };
const R = RAMP, Y1 = R.y0 + (R.z0 - R.z1) * R.slope, Y2 = Y1 + (R.land[2] - R.z1) * R.slope;
export const RAMP_Y = { turn: Y1, land: Y2 };

/* a parapet along x whose top follows `y(x)`, on z from z0 to z1 */
function parapet(K, x0, x1, z0, z1, y, h = 1.15) {
  const { M, Q } = K, n = Math.max(1, Math.round((x1 - x0) / 3)), o = 0.12;
  for (let i = 0; i < n; i++) {
    const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, ya = y(a), yb = y(b), f = (xa, xb, lo, hi, d, hex, surf, top) => { M.ink(hex, surf, 0.06); for (const [z, s] of [[z0 - d, -1], [z1 + d, 1]]) Q([xa, ya + lo, z], [xb, yb + lo, z], [xb, yb + hi, z], [xa, ya + hi, z], [0, 0, s], 0.9, 0.9, 1, 1); if (top) Q([xa, ya + hi, z1 + d], [xb, yb + hi, z1 + d], [xb, yb + hi, z0 - d], [xa, ya + hi, z0 - d], [0, 1, 0]); };
    f(a, b, -0.7, h, 0, C.dark, SURF.ruin, false); f(a, b, h, h + 0.2, o, C.trim2, SURF.plain, true); K.solid(a, b, Math.min(ya, yb) - 0.7, Math.max(ya, yb) + h + 0.2, z0, z1);
  }
  M.ink(C.trim2, SURF.plain, 0.06); for (const [x, s] of [[x0, -1], [x1, 1]]) Q([x, y(x) - 0.7, z0 - o], [x, y(x) - 0.7, z1 + o], [x, y(x) + h + 0.2, z1 + o], [x, y(x) + h + 0.2, z0 - o], [s, 0, 0]);
  K.floor(x0, x1, z0, z1, (lx) => y(lx) + h + 0.2);
}
/* a stretch of the road along the frame's x from 0 to L, its heights in the region (the frame's own y is 0); on arches
   of `bay` from `from` on, solid before; `ground(x, z)` in the frame */
function leg(K, L, ya, yb, half, { bay = 10, from = 0, lo, fine, rails = [true, true] }) {
  const { M, Q, B } = K, y = (x) => ya + (yb - ya) * x / L, n = Math.max(0, Math.round((L - from) / bay)), p = n ? (L - from) / n : 0, stone = (h) => M.ink(h, SURF.ruin, 0.06);
  const sides = (a, b, f0, f1, k) => { for (const s of [-1, 1]) Q([a, f0(a), s * half], [b, f0(b), s * half], [b, f1(b), s * half], [a, f1(a), s * half], [0, 0, s], k, k, 1, 1); };
  if (from > 0) { const m = Math.max(1, Math.round(from / 7)); for (let i = 0; i < m; i++) { stone(i % 2 ? C.dark : C.dark2); sides(from * i / m, from * (i + 1) / m, lo, (x) => y(x) - 0.4, 0.8); if (fine && i > 0) for (const s of [-1, 1]) { const x = from * i / m, h = y(x); stone(C.dark); if (h - lo(x) > 3.4) { B(x - 0.55, x + 0.55, lo(x), h - 1.2, s * half - (s > 0 ? 0 : 0.7), s * half + (s > 0 ? 0.7 : 0), 0.8, 2); K.solid(x - 0.55, x + 0.55, lo(x), h - 1.2, s * half - (s > 0 ? 0 : 0.7), s * half + (s > 0 ? 0.7 : 0)); } } }
    const q = Math.ceil(from / 2); for (let i = 0; i < q; i++) K.solid(from * i / q, from * (i + 1) / q, lo(from * i / q) - 1, y(from * i / q) - 0.15, -half, half); }
  for (let i = 0; i < n; i++) {
    /* a bay: half a pier at each end, a pointed arch between them right through, the road's slope on its back */
    const a = from + p * i, b = a + p, w = Math.min(1.9, p * 0.19), u0 = a + w, u1 = b - w, crown = y(a) - 1.7, r = (u1 - u0) / 2, spring = Math.max(lo(a) + 1.5, crown - r * 1.75), cx = (u0 + u1) / 2, m = fine ? 5 : 2;
    const curve = (t) => spring + (crown - spring) * Math.pow(1 - Math.pow(Math.abs(t), 1.9), 0.75);
    stone(i % 2 ? C.dark : C.dark2); sides(a, u0, lo, (x) => y(x) - 0.4, 0.75); sides(u1, b, lo, (x) => y(x) - 0.4, 0.75);
    for (const [x, s] of [[u0, 1], [u1, -1]]) Q([x, lo(x), -half], [x, lo(x), half], [x, spring, half], [x, spring, -half], [s, 0, 0], 0.6, 0.6, 0.75, 0.75);
    for (let k = -m; k < m; k++) { const t0 = k / m, t1 = (k + 1) / m, x0 = cx + t0 * r, x1 = cx + t1 * r, y0 = curve(t0), y1 = curve(t1); for (const s of [-1, 1]) Q([x0, y0, s * half], [x1, y1, s * half], [x1, y(x1) - 0.4, s * half], [x0, y(x0) - 0.4, s * half], [0, 0, s], 0.9, 0.9, 1, 1); Q([x0, y0, -half], [x1, y1, -half], [x1, y1, half], [x0, y0, half], [-(y1 - y0) * -1 * Math.sign(x1 - x0) * 0, -1, 0], 0.55, 0.55, 0.55, 0.55);
      if (fine) { M.ink(C.trim2, SURF.plain, 0.07); for (const s of [-1, 1]) { const e = s * (half + 0.06); Q([x0, y0, e], [x1, y1, e], [x1, y1 + 0.75, e], [x0, y0 + 0.75, e], [0, 0, s]); } stone(i % 2 ? C.dark : C.dark2); } }
    K.solid(a, u0, lo(a) - 1, y(a) - 0.6, -half, half); K.solid(u1, b, lo(b) - 1, y(u1) - 0.15, -half, half); for (let k = 0; k < 4; k++) { const x0 = u0 + (u1 - u0) * k / 4, x1 = u0 + (u1 - u0) * (k + 1) / 4; K.solid(x0, x1, curve(k === 1 || k === 2 ? 0.25 : 0.75) - 0.1, y(x0) - 0.15, -half, half); }
    if (fine) { for (const s of [-1, 1]) { const g = lo(a), h = y(a) - 1.4; if (i > 0 || from === 0) { stone(C.dark); const z0 = s > 0 ? half : -half - 0.8, z1 = z0 + 0.8; B(a - 0.8, a + 0.8, g, h, z0, z1, 0.75, 2); K.solid(a - 0.8, a + 0.8, g, h, z0, z1); M.ink(C.trim2, SURF.plain, 0.06); B(a - 0.95, a + 0.95, h, h + 0.3, z0 - 0.1, z1 + 0.1, 1, 0); } } }
  }
  /* the road: setts between flagged margins, a pale bar across it for the horses' feet every two metres */
  const cut = Math.max(1, Math.round(L / 4)); for (let i = 0; i < cut; i++) { const a = L * i / cut, b = L * (i + 1) / cut, up = (z0, z1, d = 0) => Q([a, y(a) + d, z1], [b, y(b) + d, z1], [b, y(b) + d, z0], [a, y(a) + d, z0], [0, 1, 0]); M.ink(C.sett[i % 2], SURF.stone, 0.05); up(-half + 1.4, half - 1.4); M.ink(C.flag[i % 2], SURF.slab, 0.05); up(-half + 0.6, -half + 1.4); up(half - 1.4, half - 0.6);
    if (fine) for (const f of [0.25, 0.75]) { const x = a + (b - a) * f; M.ink(C.trim2, SURF.plain, 0.06); Q([x - 0.13, y(x - 0.13) + 0.03, half - 1.4], [x + 0.13, y(x + 0.13) + 0.03, half - 1.4], [x + 0.13, y(x + 0.13) + 0.03, -half + 1.4], [x - 0.13, y(x - 0.13) + 0.03, -half + 1.4], [0, 1, 0]); } }
  K.floor(0, L, -half, half, y);
  rails.forEach((on, i) => { if (on) parapet(K, 0, L, i ? half - 0.6 : -half, i ? half : -half + 0.6, y); });
  return y;
}

export function ramp(M, zone, fine, make, groundAt, lamps) {
  const K = make(M, zone, fine), h = R.half, { B } = K, low = (f, lx, w = h) => { let m = 1e9; for (const s of [-w, 0, w]) { const [x, z] = f(lx, s); m = Math.min(m, groundAt(x, z)); } return m - 1; };
  /* the first leg, north; the second, back south between it and the rock */
  K.at(R.x, 0, R.z0, Math.PI / 2); const w1 = (a, b) => [R.x + b, R.z0 - a]; leg(K, R.z0 - R.z1, R.y0, Y1, h, { from: 28, bay: 10, lo: (x) => low(w1, x), fine });
  const y1 = (x) => R.y0 + R.slope * x; if (lamps) for (let k = 1; k < 7; k++) for (const s of k % 2 ? [1] : [-1]) post(K, k * 15, y1(k * 15) + 1.35, s * (h - 0.3), lamps, R.x, R.z0);
  for (const s of [-1, 1]) { const z = s * (h - 0.1), y = R.y0; M.ink(C.trim2, SURF.slab, 0.05); B(-1.1, 0.3, y - 1.2, y + 3.3, z - 0.7, z + 0.7, 0.85, 2); K.solid(-1.1, 0.3, y - 1.2, y + 3.55, z - 0.7, z + 0.7); M.ink(C.trim, SURF.plain, 0.05); B(-1.25, 0.45, y + 3.3, y + 3.55, z - 0.85, z + 0.85, 1, 0); K.floor(-1.25, 0.45, z - 0.85, z + 0.85, y + 3.55); K.lantern(-0.4, y + 3.9, z, 1.8); M.ink(C.iron, SURF.plain, 0.03); K.pyr(-0.4, y + 3.55, z, 0.4, 0.35, 0.15); if (lamps) { const [wx, wz] = K.w(-0.4, z); lamps.push({ x: wx, y: y + 4.4, z: wz, big: true }); } }
  K.at(R.back, 0, R.z1, -Math.PI / 2); const w2 = (a, b) => [R.back - b, R.z1 + a]; leg(K, R.land[2] - R.z1, Y1, Y2, h, { bay: 12.5, lo: (x) => low(w2, x), fine });
  /* the bastion they turn on */
  K.at(0, 0, 0, 0); { const [x0, x1, z0, z1] = R.turn; block(K, x0, x1, z0, z1, Y1, groundAt, fine);
    const lv = () => Y1; const px = (a, b, z) => parapet(K, a, b, z, z + 0.6, lv); px(x0, x1, z0); px(x0, R.back - h, z1 - 0.6); px(R.back + h, R.x - h, z1 - 0.6); px(R.x + h, x1, z1 - 0.6);
    for (const [x, a] of [[x0 + 0.3, 0], [x1 - 0.3, 0]]) K.in(x, 0, (z0 + z1) / 2, Math.PI / 2, () => parapet(K, -(z1 - z0) / 2 + 0.6, (z1 - z0) / 2 - 0.6, -0.3, 0.3, lv)); 
    /* a turret at each outer corner, a cone of slate on it */
    for (const x of [x0 + 0.6, x1 - 0.6]) { const z = z0 + 0.6, r = 2.3; M.ink(C.dark, SURF.ruin, 0.06); M.drum(x, Y1 - 5, z, 0.7, r, 4, fine ? 12 : 8, false, 0.7).drum(x, Y1 - 1, z, r, r, 6.2, fine ? 12 : 8, false, 0.9); M.ink(C.trim2, SURF.plain, 0.05); M.drum(x, Y1 + 4.9, z, r + 0.2, r + 0.2, 0.35, fine ? 12 : 8, false, 1); M.ink(C.slate, SURF.slab, 0.1); M.drum(x, Y1 + 5.2, z, r + 0.4, 0, 5, fine ? 12 : 8, false, 0.9); K.circle(x, z, r, Y1 - 4, Y1 + 5.2); K.circle(x, z, r * 0.6, Y1 + 5.2, Y1 + 6.6); K.floor(x - r - 0.4, x + r + 0.4, z - r - 0.4, z + r + 0.4, (a, b) => Y1 + 5.2 + 5 * Math.max(0, 1 - Math.hypot(a - x, b - z) / (r + 0.4)), false, (a, b) => Math.hypot(a - x, b - z) < r + 0.4);
      if (fine) for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; K.in(x + Math.sin(a) * r * 0.97, Y1 + 1.6, z + Math.cos(a) * r * 0.97, a, () => { K.pane(true); K.lancet(0, 0, 0.42, 1.9, 0.04, 3); }); } } }
  /* the landing by the rock, and the last stretch in over the lip */
  { const [x0, x1, z0, z1] = R.land; block(K, x0, x1, z0, z1, Y2, groundAt, fine); const lv = () => Y2; parapet(K, x0, x1, z1 - 0.6, z1, lv); K.in(x1 - 0.3, 0, (z0 + z1) / 2, Math.PI / 2, () => parapet(K, -(z1 - z0) / 2 + 0.6, (z1 - z0) / 2, -0.3, 0.3, lv)); }
  K.at(R.land[0], 0, R.gate, Math.PI); const w3 = (a, b) => [R.land[0] - a, R.gate - b]; leg(K, R.land[0] - R.lip, Y2, R.top, 3.6, { bay: 14, from: R.land[0] - R.lip, lo: (x) => Math.min(low(w3, x, 3.6), Y2 - 3), fine });
  /* and a flagged sill from there to the gate's threshold, half a metre over the last of the rock's round edge (land that
     rises steeply within 0.6 m of a body's feet stops it, floor or no floor), then down to the court's own level */
  { const a = R.land[0] - R.lip, b = R.land[0] - 61, c = R.land[0] - 57.2, y = (x) => R.top + (296.02 - R.top) * Math.max(0, (x - b) / (c - b)); M.ink(C.flag[0], SURF.slab, 0.05); K.Q([a, R.top, 3], [b, R.top, 3], [b, R.top, -3], [a, R.top, -3], [0, 1, 0]); M.ink(C.flag[1], SURF.slab, 0.05); K.Q([b, R.top, 3], [c, y(c), 3], [c, y(c), -3], [b, R.top, -3], [0, 1, 0]);
    for (const e of [-1, 1]) { M.ink(C.dark, SURF.ruin, 0.06); K.Q([a, R.top - 7, e * 3], [b, R.top - 1.4, e * 3], [b, R.top, e * 3], [a, R.top, e * 3], [0, 0, e]); K.Q([b, R.top - 1.4, e * 3], [c, 295.7, e * 3], [c, y(c), e * 3], [b, R.top, e * 3], [0, 0, e]); } K.floor(a - 0.1, c, -3, 3, y); K.solid(a, b, R.top - 7, R.top - 0.15, -3, 3); }
}
/* a mass from under the ground to a flagged top at y, with tall blind arches in its faces */
function block(K, x0, x1, z0, z1, y, groundAt, fine) {
  const { M, B, Q } = K, lo = Math.min(...[[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(([a, b]) => groundAt(a, b))) - 1.5;
  M.ink(C.dark2, SURF.ruin, 0.06); B(x0, x1, lo, y - 0.4, z0, z1, 0.75, 3); K.solid(x0, x1, lo, y - 0.5, z0, z1); K.floor(x0, x1, z0, z1, y); M.ink(C.trim2, SURF.plain, 0.05); B(x0 - 0.25, x1 + 0.25, y - 1.2, y - 0.8, z0 - 0.25, z1 + 0.25, 1, 0);
  M.ink(C.flag[0], SURF.slab, 0.05); Q([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0]);
  if (fine) for (const [cx, cz, a, w] of [[(x0 + x1) / 2, z1, 0, x1 - x0], [(x0 + x1) / 2, z0, Math.PI, x1 - x0], [x1, (z0 + z1) / 2, Math.PI / 2, z1 - z0], [x0, (z0 + z1) / 2, -Math.PI / 2, z1 - z0]]) K.in(cx, lo, cz, a, () => { const n = Math.max(1, Math.round(w / 8)), p = w / n; for (let i = 0; i < n; i++) { const u = (i + 0.5) * p - w / 2; M.ink(C.dark, SURF.ruin, 0.06); K.lancet(u, 3, p * 0.62, y - lo - 6.5, 0.05, 6); M.ink(C.deep, SURF.ruin, 0.06); K.lancet(u, 3, p * 0.5, y - lo - 7.4, 0.09, 6); } });
}
/* an iron lamp on a parapet: a post with one lantern */
export function post(K, x, y, z, lamps, ox, oz) {
  const { M, fine } = K; void ox; void oz; if (!fine) return; M.ink(C.iron, SURF.plain, 0.03); M.drum(x, y, z, 0.16, 0.08, 0.4, 6, false).drum(x, y + 0.4, z, 0.06, 0.05, 2.0, 5, false); K.lantern(x, y + 2.45, z, 1.2); K.circle(x, z, 0.12, y, y + 3); const [wx, wz] = K.w(x, z); if (lamps) lamps.push({ x: wx, y: y + 2.75, z: wz });
}
