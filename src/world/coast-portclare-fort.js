/* Portclare's fort (Session 3723): a square of walls, four corner lookouts and a keep, the strongest thing in the town and the
   emptiest. Its yard has nothing in it but what nobody took away. The way up the keep is on its outside: long stones out of
   the west and south faces, from the north walk. The chest is at the top */
import { heightAt } from './land.js';
import { rng } from '../core/util.js';
import { C, B, S, WD, Stone, door, pane, sign, dirOf, yawOf } from './coast-portclare-stone.js';
import { FORT } from './coast-portclare-plan.js';

const F = FORT, X = F.x, Z = F.z, H = F.half, Y0 = F.y, W = Y0 + F.high, K = F.keep, KY = Y0 + K.top, T = 1.6;
export const KEEP_TOP = KY;
/* the long stones: [x, z, the height of its top, half across, half out, turned] up the west face, round the corner and along the south */
export const LEDGES = (() => { const o = [], w = K.x - K.half - 0.7, s = K.z + K.half + 0.7; let y = W; for (let i = 0; i < 5; i++) { y += 1.38; o.push([w, K.z - K.half + 1.9 + i * 2.5, y, 0.8, 0.95]); } for (let i = 0; i < 5; i++) { y += 1.38; o.push([K.x - K.half + 0.5 + i * 2.3, s, y, 0.8, 0.95]); } return o; })();

export function buildFort(g, zone) {
  const M = new Stone(37233, zone), D = new Stone(37234, zone), Q = new Stone(37235, zone), R = rng('coast:portclare:fort'), lo = Y0 - 4;
  const N = Z - H, So = Z + H, We = X - H, E = X + H, gw = 2.2, gh = Y0 + 4.6;
  /* the four walls; the south one has the gate in it */
  const wall = (a, b, y0 = lo, foot = 0.8) => { const [, , l] = dirOf(a, b), yaw = yawOf(a, b); M.ink(C.wall, B, 0.05).block((a[0] + b[0]) / 2, y0, W, (a[1] + b[1]) / 2, l / 2, T, yaw, { foot }); };
  wall([We - T, N], [E + T, N]); wall([We, N + T], [We, So - T]); wall([E, N + T], [E, So - T]); wall([We - T, So], [X - gw, So]); wall([X + gw, So], [E + T, So]); wall([X - gw, So], [X + gw, So], gh, 1);
  for (const f of [-1, 1]) for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI, b = (k + 1) / 10 * Math.PI, z = So + f * (T + 0.04), q = (t, r, dz = 0) => [X + f * Math.cos(t) * r, gh - gw + Math.sin(t) * r, z + f * dz], V = (p) => [p[0], gh + 0.02, p[2]]; M.ink(C.wall, B, 0.05).quad(q(a, gw), V(q(a, gw)), V(q(b, gw)), q(b, gw)); M.quad(q(b, gw), V(q(b, gw)), V(q(a, gw)), q(a, gw)); M.ink(C.coping, S, 0.08).quad(q(a, gw, 0.05), q(a, gw + 0.55, 0.05), q(b, gw + 0.55, 0.05), q(b, gw, 0.05)); }
  /* the grate, stuck half way up */
  D.ink(C.iron, 0, 0.1); for (let k = -4; k <= 4; k++) D.box(X + k * 0.48, gh - 0.35, So - 0.4, 0.05, 1.1, 0.05); for (const h of [0.2, -0.6, -1.2]) D.box(X, gh + h, So - 0.4, gw - 0.05, 0.05, 0.05);
  M.ink(C.wall, B, 0.05); const e = T - 0.27, no = (x, z) => Math.abs(x - X) > H - 3.4 && Math.abs(z - Z) > H - 3.4;
  M.parapet([We, N - e], [E, N - e], W, { skip: no }); M.parapet([We - e, N], [We - e, So], W, { skip: no }); M.parapet([E + e, N], [E + e, So], W, { skip: no, gone: 0.25 }); M.parapet([We, So + e], [E, So + e], W, { skip: no });
  /* the corner lookouts: square, a step up from the walk, four posts and a low tiled roof; one has lost its roof */
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const x = X + sx * (H + 1.2), z = Z + sz * (H + 1.2), h = 3.3, y = W + 0.6, c = h - 0.35, gone = sx > 0 && sz > 0;
    M.ink(C.wall, B, 0.05).block(x, lo - 1, y, z, h, h, 0, { foot: 0.75 }); M.ink(C.coping, S, 0.05).box(x, W - 0.4, z, h + 0.14, 0.14, h + 0.14);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { if (gone && a > 0) continue; M.ink(C.pale, B, 0.05).block(x + a * c, y - 0.05, y + 2.7, z + b * c, 0.35, 0.35, 0, { floor: false }); }
    M.ink(C.wall, B, 0.05); M.parapet([x + sx * (h - 0.27), z - h], [x + sx * (h - 0.27), z + h], y, { tooth: 0, high: 0.9 }); M.parapet([x - h, z + sz * (h - 0.27)], [x + h, z + sz * (h - 0.27)], y, { tooth: 0, high: 0.9 });
    if (!gone) { M.ink(C.wood, WD, 0.1).block(x, y + 2.7, y + 3, z, h, h, 0, { high: true, floor: false }); const r = h + 0.55, P = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => [x + a, y + 3, z + b]), t = [x, y + 5.4, z]; M.ink(C.tile, 0, 0.12); for (let k = 0; k < 4; k++) M.tri(P[(k + 1) % 4], P[k], t, 0.85, 0.85, 1); M.ink(C.tile2, 0).quad(P[0], P[1], P[2], P[3], 0.5, 0.5, 0.5, 0.5); if (zone) for (let k = 0; k < 6; k++) { const q = r * (1 - (k + 0.5) / 6); zone.box(x, z, q, q, 0, y + 3 + k * 0.4, y + 3.4 + k * 0.4); zone.floor(x, z, q, q, 0, y + 3.4 + k * 0.4, true); } }
  }
  /* the keep, against the north wall */
  M.ink(C.pale, B, 0.05).block(K.x, lo, KY, K.z, K.half, K.half, 0, { foot: 0.75, high: false }); M.ink(C.coping, S, 0.05); for (const h of [Y0 + 9, Y0 + 17.5]) M.box(K.x, h, K.z, K.half + 0.1, 0.13, K.half + 0.1);
  M.ink(C.dark, B, 0.05).box(K.x, KY - 0.35, K.z, K.half + 0.32, 0.34, K.half + 0.32);
  { const k = K.half + 0.05, last = LEDGES[LEDGES.length - 1]; M.ink(C.pale, B, 0.05); for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) M.parapet([K.x + a[0] * k, K.z + a[1] * k], [K.x + b[0] * k, K.z + b[1] * k], KY, { pitch: 2, skip: (x, z) => z > K.z + K.half - 1 && Math.abs(x - last[0]) < 2.6 }); }
  for (const [x, z, y, a, b] of LEDGES) { const w = x < K.x - K.half; M.ink(C.dark, B, 0.1).block(x, y - 0.5, y, z, w ? b : a, w ? a : b, 0, { high: true }); }
  /* the little room on its top, open to the south: the chest is in it */
  { const x = K.x + 3.2, z = K.z - 3.2, h = 2.6, y = KY; M.ink(C.wall, B, 0.05).block(x, y - 0.1, y + 3, z - h, h + 0.3, 0.35, 0, { floor: false }); for (const s of [-1, 1]) M.block(x + s * h, y - 0.1, y + 3, z, 0.35, h, 0, { floor: false }); for (const s of [-1, 1]) M.block(x + s * (h - 0.75), y - 0.1, y + 3, z + h, 0.8, 0.35, 0, { floor: false }); M.block(x, y + 2.35, y + 3, z + h, 0.96, 0.33, 0, { floor: false });
    M.ink(C.wood, WD, 0.1).box(x, y + 3.05, z, h + 0.3, 0.08, h + 0.3); if (zone) zone.box(x, z, h + 0.3, h + 0.3, 0, y + 2.97, y + 3.13); const r = h + 0.75, P = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => [x + a, y + 3.1, z + b]), t = [x, y + 6, z]; M.ink(C.tile, 0, 0.12); for (let k = 0; k < 4; k++) M.tri(P[(k + 1) % 4], P[k], t, 0.85, 0.85, 1); M.ink(C.tile2, 0).quad(P[0], P[1], P[2], P[3], 0.5, 0.5, 0.5, 0.5); if (zone) for (let k = 0; k < 6; k++) { const q = r * (1 - (k + 0.5) / 6); zone.box(x, z, q, q, 0, y + 3.1 + k * 0.48, y + 3.58 + k * 0.48); zone.floor(x, z, q, q, 0, y + 3.58 + k * 0.48, true); }
    M.ink(C.iron, 0).bar([x, y + 5.9, z], [x, y + 8.6, z], 0.05); }
  /* its shut door and its few windows, all dark */
  door(D, K.x, Y0 + 0.2, K.z + K.half, 0, 1.15, 3, C.door); sign(D, K.x + 1.9, Y0 + 3.3, K.z + K.half, -Math.PI / 2, 'tower');
  for (const h of [6.2, 13.5, 20.5]) for (const a of [-3.6, 3.6]) { D.ink(C.black, 0, 0).box(K.x + a, Y0 + h, K.z + K.half + 0.02, 0.16, 0.8, 0.05); D.box(K.x + K.half + 0.02, Y0 + h, K.z + a, 0.05, 0.8, 0.16); }
  /* the stair to the walk, against the east wall: its middle is gone, a stride across */
  { const x = E - T - 1.1, z0 = So - 5; M.stair(Q.ink(C.pale, S, 0.1), x, z0, Math.PI / 2, 8.2, 1.1, Y0, Y0 + 4.9, { from: lo }); M.stair(Q, x, z0 - 10, Math.PI / 2, 8.2, 1.1, Y0 + 4.9, W, { from: Y0 + 1.5 }); M.ink(C.pale, B, 0.05).block(x, lo, W - 0.01, z0 - 10 - 8.2 - 1, 1.1, 1.02, 0); }
  /* the yard: a dry well, a pole with no flag, racks with nothing on them, stone shot nobody fired */
  const flat = (x, z) => Math.max(Y0, heightAt(x, z));
  { const x = X - 7, z = Z + 7; M.ink(C.pale, B, 0.05); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; M.block(x + Math.cos(a) * 1.15, Y0 - 0.3, Y0 + 0.85, z + Math.sin(a) * 1.15, 0.2, 0.4, -a); } M.ink(C.black, 0, 0).drum(x, Y0 + 0.05, z, 1, 1, 0.05, 10); if (zone) zone.circle(x, z, 1.1, Y0 - 1, Y0 + 0.8); D.ink(C.grey, WD, 0.1); for (const s of [-1, 1]) D.bar([x + s * 1.2, Y0 + 0.8, z], [x + s * 1.2, Y0 + 2.6, z], 0.07); D.bar([x - 1.4, Y0 + 2.6, z], [x + 1.4, Y0 + 2.6, z], 0.07); }
  D.ink(C.grey, WD, 0.1).drum(X + 5.5, Y0 - 0.2, Z + 8, 0.13, 0.08, 11, 7); if (zone) zone.circle(X + 5.5, Z + 8, 0.14, Y0, Y0 + 10.8); D.ink(C.pale, S).block(X + 5.5, Y0 - 0.3, Y0 + 0.3, Z + 8, 0.8, 0.8, 0.2);
  for (const [x, z] of [[We + T + 0.6, Z + 2], [We + T + 0.6, Z + 6]]) { D.ink(C.grey, WD, 0.15); for (const s of [-1, 1]) { D.bar([x, Y0, z + s * 1.3], [x, Y0 + 1.6, z + s * 1.3], 0.06); } for (const h of [0.5, 1.4]) D.bar([x, Y0 + h, z - 1.4], [x, Y0 + h, z + 1.4], 0.05); if (zone) zone.box(x, z, 0.1, 1.4, 0, Y0, Y0 + 1.6); }
  for (let k = 0; k < 14; k++) { const i = k < 9 ? k : k - 9, row = k < 9 ? 3 : 2, x = X - 13.4 + (i % row) * 0.56 + (k < 9 ? 0 : 0.28), z = Z + 12 + Math.floor(i / row) * 0.56 + (k < 9 ? 0 : 0.28), y = Y0 + (k < 9 ? 0 : 0.42); D.ink(C.dark, 0, 0.15).drum(x, y, z, 0.16, 0.28, 0.16, 8, false).drum(x, y + 0.16, z, 0.28, 0.28, 0.2, 8, false).drum(x, y + 0.36, z, 0.28, 0.12, 0.18, 8); } if (zone) { zone.box(X - 12.8, Z + 12.6, 0.85, 0.85, 0, Y0 - 1, Y0 + 0.5); zone.floor(X - 12.8, Z + 12.6, 0.85, 0.85, 0, Y0 + 0.5); }
  void flat; void R; void pane; g.add(M.done('coast:portclare:fort'), D.done('coast:portclare:fort:things', true), Q.done('coast:portclare:fort:stair'));
  return { chest: { id: 'coast:portclare:keep', x: K.x + 3.2, z: K.z - 4.6, yaw: Math.PI, reach: 2 } };
}
