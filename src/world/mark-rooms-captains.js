/* The Mark, piece 16: the captains' hall of Port Blackhand, within (Session 4037). The biggest ship they ever took, keel up, and the room is all of her: 44 m from end to end and nearly 12 from the floor to her keel. Her
   lines are the hall's own (`Hull`, mark-port-works.js; `HALL`, mark-port-build.js), so its walls, its small lights and its two louvres are where the town has them, and a fire burns under each.
   There is no lord's seat. Every captain has a chair he took, no two alike, round a table made of ships' sides. The ships themselves look on: the heads of eight of them stand out of her ribs.
   Two ends: the west is for cooking and for whoever has no bed; the east is a deck up two steps, with a chart to quarrel over and four beds behind silk. Nobody is in it (piece 17): see `keep`.
   In the house's metres, which are the region's: x along her, z out of the door, the floor at 0 */
import { Berth, N, W, SURF, keepOf, roll, DIM } from './mark-rooms-kit.js';
import { Hull } from './mark-port-works.js';
import { HALL } from './mark-port-build.js';

const PI = Math.PI, H = new Hull({ L: HALL.L, B: HALL.B, D: HALL.D, sheer: 1.5, fine: 2.6, full: 0.66, strakes: 13 }), L = HALL.L, P = HALL.door, UP = HALL.E - HALL.F, END = 22, OUT = HALL.B + HALL.out - 1.75, PW = 4.12, EV = 4.3, RISE = 4.5, DECK = 0.5, DX = 14.4;
const pt = (u, v, e, out) => { const p = H.pt(u, v, e, out); return [p[0], UP - p[1], p[2]]; };
/* how high she is over a place, and how wide at a height */
const over = (x, z) => { const u = Math.min(0.96, Math.abs(x) / L), c = Math.min(1, Math.abs(z) / H.half(u)) ** (1 / H.full), s = Math.sqrt(1 - c * c); return UP - (H.rim(u) + (H.keel(u) - H.rim(u)) * s) - 0.3; };
const wide = (x, y) => { const u = Math.min(0.96, Math.abs(x) / L), s = Math.min(1, Math.max(0, (UP - H.rim(u) - y) / (H.keel(u) - H.rim(u)))); return H.half(u) * Math.sqrt(1 - s * s) ** H.full - 0.18; };
const gable = (x) => EV + RISE * (1 - Math.abs(x - P) / PW);

function shell(K) {
  const us = []; for (let i = 0; i <= 44; i++) us.push((-END - 0.3 + (2 * END + 0.6) * i / 44) / L); for (let i = 0; i <= 14; i++) us.push((P - PW + 2 * PW * i / 14) / L); us.sort((a, b) => a - b); for (let i = us.length - 1; i > 0; i--) if (us[i] - us[i - 1] < 0.004) us.splice(i, 1);
  const n = 13, gone = (u, j, e) => { if (e < 0 || Math.abs(u * L - P) > PW) return false; return pt(u, (j + 0.5) / n, 1, 0)[1] < gable(u * L); }, ribs = [-20.4, -18.7, -16.3, -15.2, -11.2, -9.5, -6.25, -3.2, -1.4, 0.1, 2.15, 3.85, 5.9, 7.05, 9.75, 10.65, 12.8, 16.4, 17.6, 20.2].map((x) => x / L);   /* (each between two of her lights) */
  K.hullOf(pt, us, { strakes: n, gone, frames: ribs, rib: [0.32, 0.4], keel: 0.5, wales: [0.3, 0.62] });
  for (const e of [-1, 1]) for (let i = 0; i < 30; i++) { const a = -END - 0.3 + (2 * END + 0.6) * i / 30, b = a + (2 * END + 0.6) / 30; if (e > 0 && b > P - PW && a < P + PW) { for (const [p, q] of [[a, P - PW], [P + PW, b]]) if (q > p + 0.02) course(K, p, q, e); } else course(K, a, b, e); }
  for (const s of [-1, 1]) K.sub(s * END, 0, 0, -s * PI / 2, () => K.bulkhead(-H.half(END / L), H.half(END / L), (z) => over(END, z) + 0.45, { seed: s + 4, rail: [1.4, 3.6, 6.2], wide: 0.36 }));
}
function course(K, a, b, e) { const ha = H.half(a / L) - 0.42, hb = H.half(b / L) - 0.42, ya = UP - H.rim(a / L) + 0.22, yb = UP - H.rim(b / L) + 0.22; K.shellOf(() => { K.M.ink(N.rock, SURF.stone, 0); K.Q([a, 0, e * ha], [b, 0, e * hb], [b, yb / 2, e * hb], [a, ya / 2, e * ha], [0, 0, -e]); K.Q([a, ya / 2, e * ha], [b, yb / 2, e * hb], [b, yb, e * hb], [a, ya, e * ha], [0, 0, -e]); }); K.ink(W.oak2, SURF.wood, 0.05); K.beam([a, ya + 0.03, e * (ha - 0.06)], [b, yb + 0.03, e * (hb - 0.06)], 0.36, 0.24); }

/* the way in: a high porch with a steep roof, and the two great leaves at the end of it */
function porch(K) {
  K.shellOf(() => { for (const s of [-1, 1]) { K.M.ink(N.tar[3], SURF.wood, 0); K.sheet([P + s * PW, 0, 7.6], [0, 0, OUT - 7.6], [0, EV, 0], [-s, 0, 0], 1); K.M.ink(N.tar[0], SURF.wood, 0); K.sheet([P + s * PW, EV, 6.2], [0, 0, OUT - 6.2], [-s * PW, RISE, 0], [-s * RISE, -PW, 0], 1); }
    const m = 22; for (let i = 0; i < m; i++) { const a = P - PW + 2 * PW * i / m, b = P - PW + 2 * PW * (i + 1) / m; K.M.ink(N.tar[(roll(i, 4, 1) * 5) | 0], SURF.wood, 0.05); for (let k = 0; k < 5; k++) K.Q([a, gable(a) * k / 5, OUT], [b, gable(b) * k / 5, OUT], [b, gable(b) * (k + 1) / 5, OUT], [a, gable(a) * (k + 1) / 5, OUT], [0, 0, -1]); } });
  /* the timbers of the mouth of it, two ships' keels leaned together */
  K.ink(W.oak2, SURF.wood, 0.04); for (const s of [-1, 1]) { const Z = (y) => wide(P + s * 2, y) - 0.1; K.b(P + s * PW - 0.24, P + s * PW + 0.24, 0, EV + 0.2, Z(2) - 0.62, Z(2) + 0.1); let was = null; for (let i = 0; i <= 5; i++) { const x = P + s * PW * (1 - i / 5), y = gable(x) + 0.12, q = [x, y, Z(y) - 0.16]; if (was) K.beam(was, q, 0.72, 0.95); was = q; } for (const z of [9.2, 10.7]) { K.b(P + s * PW - 0.16, P + s * PW + 0.16, 0, EV, z - 0.14, z + 0.14); K.beam([P + s * PW, EV, z], [P, EV + RISE, z], 0.26, 0.26); K.beam([P + s * PW, EV - 0.05, z], [P, EV - 0.05, z], 0.22, 0.26); } }
  K.sub(P, 0, OUT, PI, () => { K.door(0, 0, 0, 1.9, 4.3, { leaves: 2, ink: 0x4b3022, frame: W.oak2 }); K.ink(W.oak, SURF.wood, 0.05); K.b(-2.3, 2.3, 1.55, 1.8, 0.16, 0.3); for (const e of [-1, 1]) K.b(e * 1.7 - 0.09, e * 1.7 + 0.09, 1.45, 1.95, 0.04, 0.34); });
  for (const s of [-1, 1]) K.solid(P + s * (PW - 0.06), P + s * (PW + 1.4), -0.5, 9, 7.9, OUT + 1); K.solid(P - PW, P + PW, -0.5, 12, OUT - 0.02, OUT + 1);
  /* boots off, wet things up, spears in the rack */
  K.sub(P - PW + 0.16, 0, 9.95, PI / 2, () => K.rack(0, 0.62, 5)); K.sub(P + PW - 0.16, 0, 9.95, -PI / 2, () => { K.ink(W.oak3, SURF.wood, 0.05); K.b(-0.62, 0.62, 1.72, 1.86, 0, 0.05); for (let i = 0; i < 4; i++) { const x = -0.48 + i * 0.32; K.M.ink(N.bone, SURF.plain, 0.05); K.beam([x, 1.79, 0.03], [x, 1.86, 0.17], 0.03, 0.03); if (i !== 2) K.hung([x - 0.12, 1.82, 0.16], [x + 0.12, 1.82, 0.16], 1.05 + 0.1 * i, [N.red, N.grey, 0, N.blue][i], 3); } });
  for (const [x, a] of [[P + 3.55, 0.3], [P + 3.5, 1.2], [P + 3.6, 2.6]]) K.boots(x, 0, 8.5 + a * 0.42, a); K.lady(P + 2.95, 11.1, PI + 0.5, { coat: N.wine, s: 1.12 });
}

/* a table of ships' sides, on her own knees */
function great(K, x, z, hx, hz) {
  const h = 0.8, inks = [0x57757c, N.deck[2], 0x7a3a2e, N.deck[0], N.ochre, 0x41616a, N.deck[4]]; for (let k = 0; k < 7; k++) { K.ink(inks[k], SURF.wood, 0.06); const a = z - hz + 2 * hz * k / 7, e = 0.12 * roll(k, 3, 9); K.b(x - hx - e, x + hx + 0.12 - e, h - 0.09, h, a + 0.005, a + 2 * hz / 7 - 0.005); }
  for (const q of [-0.8, 0, 0.8]) { K.ink(W.oak2, SURF.wood, 0.05); const u = x + q * hx; K.b(u - 0.1, u + 0.1, 0, 0.14, z - hz * 0.8, z + hz * 0.8); K.b(u - 0.1, u + 0.1, h - 0.22, h - 0.09, z - hz * 0.92, z + hz * 0.92); for (const s of [-1, 1]) K.bend([[u, 0.1, z + s * hz * 0.25], [u, 0.42, z + s * hz * 0.32], [u, h - 0.16, z + s * hz * 0.8]], 0.16, 0.18); K.solid(u - 0.1, u + 0.1, 0, h - 0.1, z - hz * 0.5, z + hz * 0.5); }
  K.top(x - hx, x + hx, h, z - hz, z + hz, h - 0.3); return h;
}
/* a sail hung on a spar with the town's sign on it: a black hand */
function hand(K, x, y, z, hx, h) { K.sub(x, y, z, 0, () => { const n = 12, m = 5, F = (i, k) => [(i / n * 2 - 1) * hx * (1 - 0.05 * Math.sin(k / m * PI)), -h * k / m, 0.12 + 0.34 * Math.sin(k / m * PI) * (1 - (i / n * 2 - 1) ** 2)]; for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { K.M.ink(i % 4 === 3 ? 0x9d9178 : N.sail, SURF.cloth, 0.03); K.Q(F(i, k + 1), F(i + 1, k + 1), F(i + 1, k), F(i, k), [0, 0.2, 1]); const B = (...a) => { const q = F(...a); q[2] -= 0.03; return q; }; K.Q(B(i, k + 1), B(i + 1, k + 1), B(i + 1, k), B(i, k), [0, 0, -1]); } K.ink(W.oak3, SURF.wood, 0.05); K.beam([-hx - 0.4, 0.06, 0.1], [hx + 0.4, 0.06, 0.1], 0.13, 0.13);
  const at = (u, v) => { const t = u / hx, k = (h * 0.56 - v) / h; return [u, v - h * 0.56, 0.15 + 0.34 * Math.sin(k * PI) * (1 - t * t)]; }, s = h * 0.2, pad = (p, q, w0, w1) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), a = [-(q[1] - p[1]) / d, (q[0] - p[0]) / d], N2 = 4; for (let i = 0; i < N2; i++) { const g = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, w0 + (w1 - w0) * t], A = g(i / N2), B = g((i + 1) / N2); K.Q(at((A[0] - a[0] * A[2]) * s, (A[1] - a[1] * A[2]) * s), at((B[0] - a[0] * B[2]) * s, (B[1] - a[1] * B[2]) * s), at((B[0] + a[0] * B[2]) * s, (B[1] + a[1] * B[2]) * s), at((A[0] + a[0] * A[2]) * s, (A[1] + a[1] * A[2]) * s), [0, 0, 1]); } };
  K.M.ink(0x15130f, SURF.cloth, 0.02); pad([0, -1.35], [0, -0.85], 0.42, 0.5); pad([0, -0.85], [0, 0.35], 0.5, 0.62); for (const [a, b, c, d, w] of [[-0.48, 0.3, -0.66, 1.35, 0.13], [-0.16, 0.34, -0.2, 1.75, 0.14], [0.17, 0.34, 0.25, 1.65, 0.14], [0.48, 0.28, 0.7, 1.25, 0.12], [0.5, -0.6, 1.2, 0.18, 0.15]]) pad([a, b], [c, d], w, w * 0.75); }); }

function middle(K) {
  K.rug(0.6, -0.6, 5.3, 2.5, 0x5e2430, 0xa07a34); K.rug(0.6, -0.6, 4.4, 1.7, 0x2d4650, 0x8a6a34, 0.036); const h = great(K, 0.6, -0.6, 3.9, 0.85), Z = -0.6;
  /* no two alike */
  K.gilded(-2.3, Z - 1.35, 0.05, N.rose); K.tubseat(-0.9, Z - 1.4, 0.1, N.fur); K.chair(0.5, Z - 1.42, 0, { arms: true, ink: 0x2f4a36 }); K.gilded(1.95, Z - 1.35, -0.1, 0x3a5a6a); K.tubseat(3.4, Z - 1.4, -0.1, N.white);
  K.tubseat(-2.2, Z + 1.4, PI + 0.1, N.white); K.gilded(-0.8, Z + 1.38, PI - 0.15, 0x7a6a3a); K.vertebra(0.6, Z + 1.35, 0.4, 1.12); K.chair(2.0, Z + 1.45, PI + 0.1, { arms: true, ink: 0x5c1a17 }); K.gilded(3.5, Z + 1.55, PI + 0.6, N.wine);
  K.sub(5.35, 0, Z, -PI / 2, () => K.settle(0, 0, 0, 0.62, 1.7)); K.vertebra(-4.15, Z + 0.1, 1.7, 1.15);
  for (const [x, z, i] of [[-2.2, -0.55, 0], [-0.9, -0.55, 1], [0.5, -0.55, 3], [1.9, -0.55, 2], [3.3, -0.55, 0], [-2.1, 0.55, 1], [-0.7, 0.55, 0], [0.7, 0.55, 2], [2.1, 0.55, 1]]) K.place(x, h, Z + z, i);
  K.tray(-1.5, h, Z, 0.36); K.tray(2.7, h, Z + 0.05, 0.32, 0x2b3c55); K.lemons(0.2, h, Z + 0.05, 0.24, 12); K.jug(1.1, h, Z - 0.1, 0x35566c); K.jug(-0.4, h, Z + 0.15); K.fishOf(1.4, h + 0.03, Z + 0.22, 1.2, true); for (const x of [-2.9, -0.2, 1.7, 3.9]) { K.M.ink(N.silver, SURF.plain, 0.04).drum(x, h, Z, 0.09, 0.03, 0.05, 10, false).drum(x, h + 0.05, Z, 0.02, 0.02, 0.16, 8, false).drum(x, h + 0.21, Z, 0.05, 0.05, 0.02, 8, true); K.candle(x, h + 0.23, Z, 0.1 + 0.05 * roll(Math.round(x * 3), 2, 2)); } K.lamp(-1.6, h + 0.5, Z, 0.7, 5, false); K.lamp(2.6, h + 0.5, Z, 0.7, 5, false);
  /* two lights out of one palace, and one of iron out of another */
  K.crystal(-1.2, 4.5, Z, 1.15, over(-1.2, Z) + 0.1, 14); K.lamp(-1.2, 4.8, Z, 3.4, 14); K.crystal(3.2, 4.2, Z, 0.95, over(3.2, Z) + 0.1, 12); K.lamp(3.2, 4.4, Z, 3.0, 13);
  /* across from the door: the hand, and the bell that calls them to eat, out of a church of the vale */
  hand(K, P, 7.1, -7.05, 2.35, 4.0); K.sub(P, 0, -6.35, 0, () => { K.ink(W.oak2, SURF.wood, 0.05); for (const e of [-1, 1]) { K.b(e * 0.95 - 0.1, e * 0.95 + 0.1, 0, 2.3, -0.1, 0.1); K.beam([e * 0.95, 0.06, -0.6], [e * 0.95, 0.06, 0.6], 0.16, 0.14); K.beam([e * 0.95, 0.08, 0.55], [e * 0.95, 1.2, 0.05], 0.1, 0.1); K.solid(e * 0.95 - 0.12, e * 0.95 + 0.12, 0, 2.3, -0.3, 0.3); } K.b(-1.2, 1.2, 2.3, 2.5, -0.13, 0.13); K.bell(0, 1.15, 0, 0.52, 2.35, undefined, 0.35); K.solid(-0.5, 0.5, 1.1, 2.0, -0.45, 0.45); });
  /* along the south wall, by the door: a pew for whoever is waiting to be heard; the north, a shelf of what is drunk */
  pew(K, 1.4, 7.0, PI, 1.6); pew(K, 5.3, 6.85, PI, 1.6); K.sub(0.8, 0, -7.55, 0, () => { K.shelves(-1.5, 1.5, 0, 0.34, [0.5, 0.95, 1.4, 1.85], 0.19, (x, y, z) => (roll(Math.round(x * 20), Math.round(y * 9), 3) < 0.7 ? K.bottle(x, y, z) : K.jug(x, y, z, [0x35566c, W.clay, 0x9a8f78][Math.round(x * 7 + 99) % 3]))); });
  for (const x of [3.6, 4.65]) K.tun(x, -6.85, 0.46, 0.55); K.barrel(5.8, -6.9, 0.34, 0.92); K.mug(5.75, 0.92, -6.8); K.sub(-2.35, 0, -7.6, 0, () => K.portrait(0, 2.05, 0.02, 0.5, 0.66, 1)); K.sub(6.9, 0, -7.25, 0.05, () => K.portrait(0, 2.1, 0.02, 0.44, 0.56, 0, { turned: true }));
}
function pew(K, x, z, yaw, hx) { K.sub(x, 0, z, yaw, () => { K.ink(W.oak2, SURF.wood, 0.05); for (const e of [-1, 1]) { K.b(e * hx - 0.05, e * hx + 0.05, 0, 0.98, -0.3, 0.26); K.M.ink(W.oak3, SURF.wood, 0.04).drum(e * hx, 0.98, -0.12, 0.06, 0.1, 0.1, 7, false).drum(e * hx, 1.08, -0.12, 0.1, 0.02, 0.16, 7, false); K.ink(W.oak2, SURF.wood, 0.05); } K.b(-hx, hx, 0.4, 0.46, -0.26, 0.2); K.ink(W.oak3, SURF.wood, 0.05); const n = Math.round(hx * 5); for (let i = 0; i < n; i++) K.b(-hx + 2 * hx * i / n + 0.02, -hx + 2 * hx * (i + 1) / n - 0.02, 0.46, 0.9, -0.3, -0.26); K.ink(W.oak2, SURF.wood, 0.05); K.b(-hx, hx, 0.88, 0.95, -0.32, -0.23); K.top(-hx, hx, 0.46, -0.26, 0.2); K.solid(-hx, hx, 0.4, 0.95, -0.33, -0.24); }); }

/* the west: where it is cooked, and where one sleeps who has no better */
function west(K) {
  K.fire(-15, 0, { hx: 1.7, hz: 0.95, r: 1.0, p: 7, reach: 19, n: 2, tiles: true }); K.cauldron(-15.6, 1.05, 0, 0.5, over(-15, 0) - 0.4); K.ink(W.iron, SURF.plain, 0.02); for (const e of [-1, 1]) { K.beam([-13.9, 0, e * 1.35], [-13.9, 1.5, e * 1.35], 0.05, 0.05); } K.beam([-13.9, 1.45, -1.5], [-13.9, 1.45, 1.5], 0.035, 0.035); K.M.ink(0x7a4422, SURF.plain, 0.1); K.tube([[-13.9, 1.45, -0.5], [-13.9, 1.43, -0.2], [-13.9, 1.43, 0.2], [-13.9, 1.45, 0.55]], 0.16, 0.13, { n: 9 });
  /* a cook's table with a floor of Aurenne laid on it */
  K.sub(-11.2, 0, -5.3, 0.04, () => { K.table(0, 0, 1.25, 0.5, 0.86, { trestle: false }); K.pavers(-1.2, 1.2, -0.46, 0.46, 0.868, 0.155, [0xd6cfbd, 0x3f5b78, 0xcfc6b0, 0xd6cfbd, 0x4f6c8a]); K.M.ink(W.bread, SURF.plain, 0.1); K.tube([[-0.8, 0.94, 0.05], [-0.6, 0.96, 0.06], [-0.4, 0.94, 0.08]], 0.07, 0.07); K.basket(0.05, 0.875, -0.1, 0.17, 0.14, 0x5a6b34); K.jug(0.95, 0.875, 0.2); K.fishOf(0.35, 0.9, 0.2, 1.0, true); K.fishOf(0.42, 0.9, 0.06, 0.9, true); });
  K.barrel(-9.35, -6.6, 0.36, 0.95); K.barrel(-10.2, -6.85, 0.34, 0.9); K.sack(-12.9, -6.3, 0.32, 0.62); K.sack(-13.5, -6.05, 0.28, 0.55); K.basket(-13.0, 0, -5.55, 0.28, 0.26, 0xa88a3a); K.amphora(-14.5, 0, -6.15, 1.1);
  /* hams and fish in the smoke */
  K.ink(W.oak3, SURF.wood, 0.05); for (const x of [-16.6, -13.2]) { K.beam([x, 4.7, -3.6], [x, 4.7, 3.6], 0.1, 0.1); for (const e of [-1, 1]) K.beam([x, 4.7, e * 3.4], [x, over(x, e * 3.4) + 0.2, e * 3.4], 0.03, 0.03); for (let i = 0; i < 11; i++) { const z = -3.2 + i * 0.64; if (i % 3 === 1) { K.M.ink(0x6a3423, SURF.plain, 0.12).drum(x, 3.75, z, 0.05, 0.15, 0.2, 9, false).drum(x, 3.95, z, 0.15, 0.11, 0.22, 9, false).drum(x, 4.17, z, 0.11, 0.03, 0.3, 9, false); K.ink(N.rope, SURF.thatch); K.beam([x, 4.4, z], [x, 4.68, z], 0.015, 0.015); } else K.fishOf(x, 4.65, z, 1.5); } }
  /* the crew's own table, and nobody's chairs */
  K.table(-12.2, 5.5, 2.1, 0.46, 0.78); K.bench(-12.2, 4.72, 1.9); K.bench(-12.2, 6.28, 1.9); for (let i = 0; i < 6; i++) K.place(-13.8 + i * 0.66, 0.78, 5.5 + (i % 2 ? 0.2 : -0.2), i); K.tray(-11.0, 0.78, 5.5, 0.28); K.candle(-12.6, 0.78, 5.5, 0.12); K.lamp(-12.6, 1.2, 5.5, 0.6, 5, false);
  /* round the fire: a wreck's bench, a whale's back, skins */
  K.bench(-15, 2.35, 1.5, 0.2); K.vertebra(-17.55, 1.05, 0.7, 1.1); K.vertebra(-17.6, -0.7, 2.0, 1.2); K.skin(-15.2, 0, 3.4, 0.2, 2.2, N.fur); K.skin(-12.2, 0, 1.5, 1.4, 1.9, N.white, true); K.tubseat(-12.55, -1.2, -PI / 2 - 0.2, N.grey);
  /* the beds */
  for (const [z, c, d] of [[-1.15, N.silk, N.ochre], [1.15, 0x59526a, N.red]]) K.bunk(-END + 0.03, z, PI / 2, { l: 2.1, d: 1.0, tiers: 2, y: 0.4, up: 1.12, cloth: [c, d], cover: [N.blue, N.green] });
  K.hammock([-19.6, 2.5, -wide(-19.6, 2.5) + 0.2], [-16.8, 2.6, -wide(-16.8, 2.6) + 0.3], 0.8, N.sail, 0.4); K.kist(-19.2, 3.6, 0.42, 0.24, 0.44, 0x4a5b52); K.wash([-19.5, 3.2, 2.9], [-15.6, 3.3, 5.6], [N.grey, N.white, 0x5f4030, null, 0x59626a, N.ochre], 0.85);
}
/* the east: her own after deck, two steps up */
function east(K) {
  const w = (x) => H.half(x / L) - 0.45; K.boards(DX, END + 0.1, -w(DX) - 0.2, w(DX) + 0.2, DECK, 0.28, 'x', N.deck); K.deck(DX, END, -w(DX), w(DX), DECK, DECK); K.ink(W.oak2, SURF.wood, 0.05); K.b(DX - 0.06, DX, 0, DECK - 0.006, -w(DX) - 0.1, w(DX) + 0.1); { K.b(DX - 0.42, DX - 0.36, 0, DECK / 2 - 0.006, -1.8, 1.8); K.boards(DX - 0.42, DX - 0.06, -1.8, 1.8, DECK / 2, 0.18, 'z', N.deck); K.deck(DX - 0.42, DX, -1.8, 1.8, DECK / 2, DECK / 2); for (const e of [-1, 1]) K.b(DX - 0.42, DX - 0.06, 0, DECK / 2, e * 1.8 - 0.03, e * 1.8 + 0.03); }
  for (const e of [-1, 1]) K.rail([DX + 0.08, DECK, e * 1.95], [DX + 0.08, DECK, e * (w(DX) - 0.15)], { h: 0.85, gap: 0.24 });
  K.sub(0, DECK, 0, 0, () => {
    /* the chart, on a door out of Ironhaven laid flat, and what holds it down */
    K.table(17.6, 0, 0.95, 1.35, 0.82, { trestle: false }); K.sub(17.6, 0, 0, PI / 2, () => K.spread(0, 0.835, 0, 1.15, 0.78)); K.candle(17.0, 0.83, 0.9, 0.16); K.mug(18.3, 0.83, -1.05); K.M.ink(N.gilt, SURF.plain, 0.05).drum(18.25, 0.83, 0.95, 0.07, 0.07, 0.03, 12, true); K.sub(16.95, 0.835, -0.8, 0.5, () => { K.M.ink(W.steel, SURF.plain, 0.03); K.b(-0.2, 0.1, 0, 0.012, -0.018, 0.018); K.M.ink(N.gilt, SURF.plain); K.b(0.1, 0.24, 0, 0.025, -0.02, 0.02); K.b(0.09, 0.115, 0, 0.025, -0.06, 0.06); }); K.lamp(17.6, 1.5, 0, 0.3, 5, false);
    K.gilded(17.6, -2.05, 0, 0x4f6a5a); K.stool(16.15, 0.5); K.tubseat(17.6, 2.1, PI, N.fur); K.lamp1(17.6, 2.75, 0, over(17.6, 0) - DECK + 0.1, 2.2, 10);
    /* four beds, two a side, a coast's silk on each */
    for (const [x, e, c, d] of [[16.2, -1, N.silk, N.red], [18.5, -1, 0x8a5a2c, N.blue], [16.2, 1, N.wine, N.green], [18.5, 1, 0x3c4d74, N.ochre]]) K.bunk(x, e * (w(x + 1.05) - 0.04), e > 0 ? PI : 0, { l: 2.1, d: 1.02, y: 0.44, top: 2.15, cloth: [c], cover: [d], fur: e > 0 ? N.white : N.fur });
    /* at her stern: the great gilt frame of a cabin's windows, with nothing behind it but planks; under it the strongest of their chests */
    K.sub(END, 0, 0, -PI / 2, () => { K.M.ink(N.gilt, SURF.plain, 0.08); for (const e of [-1, 1]) K.b(e * 1.75 - 0.08, e * 1.75 + 0.08, 1.5, 3.3, 0.02, 0.2); for (const y of [1.5, 3.3]) K.b(-1.95, 1.95, y - 0.09, y + 0.09, 0.02, 0.24); for (const u of [-0.58, 0.58]) K.b(u - 0.05, u + 0.05, 1.5, 3.3, 0.02, 0.16); K.chart(0, 2.4, 0.03, 0.5, 0.72, { frame: false }); for (const e of [-1, 1]) K.portrait(e * 1.15, 2.4, 0.03, 0.36, 0.52, e > 0 ? 2 : 0); });
    K.head('horse', END - 0.5, 4.6, 0, -PI / 2, 1.5, 0x35566c); for (const e of [-1, 1]) K.sub(END - 0.7, 0, e * 2.3, -PI / 2, () => K.sconce(0, 1.7, -0.68)); K.lamp(END - 1.0, 1.75, -2.3, 0.7, 5); K.lamp(END - 1.0, 1.75, 2.3, 0.7, 5);
  });
  K.fire(10, 0, { hx: 1.5, hz: 0.95, r: 1.0, p: 7, reach: 19, n: 2 }); K.skin(8.0, 0, 2.7, 0.7, 2.3, N.white); K.skin(11.9, 0, -2.6, 2.6, 2.1, N.fur);
  K.sub(10, 0, -3.35, 0, () => K.settle(0, 0, 0, 1.1, 1.6)); K.gilded(8.0, -2.4, 0.5, 0x7a6a3a); K.tubseat(12.3, 1.9, PI + 0.8, N.fur); K.vertebra(10.4, 2.6, 0.2, 1.2); K.gilded(7.35, 1.4, PI * 0.72, N.rose); K.sub(7.2, 0, 0, 0, () => { K.barrel(0, 0, 0.27, 0.6); K.mug(0.05, 0.6, 0.05); });
  K.sub(12.6, 0, -6.6, 0, () => K.rack(0, 0.8, 6)); K.sub(10.6, 0, 6.35, PI, () => { K.kist(0, 0.25, 0.5, 0.26, 0.5, 0x6a2e25); K.kist(-1.25, 0.25, 0.44, 0.24, 0.44, 0x3b5560); });
}
/* over all of it */
function above(K) {
  const paints = [N.blue, 0x7e2f26, N.green, 0x8a6a34, 0x41616a, 0x6a2a34, N.ochre, 0x2f5160]; let k = 0; for (const e of [-1, 1]) for (const [x, kind] of e > 0 ? [[-16.4, 'horse'], [2.05, 'lady'], [6.15, 'seal'], [12.3, 'bird']] : [[-12.3, 'bird'], [-2.05, 'seal'], [4.1, 'lady'], [12.3, 'horse']]) { const y = 5.3, z = wide(x, y); K.head(kind, x, y, e * (z - 0.55), e > 0 ? PI : 0, 1.35, paints[k++]); }
  K.boat(8.0, 7.2, -0.6, 0.12, 5.6, over(8.0, -0.6) + 0.1, [0x8a3a2e, N.bone]);
  for (const [x, c] of [[-10.6, 0x7e2f26], [-7.4, 0x2d4a60], [-4.3, 0x96703a], [11.6, 0x46603f], [14.6, 0x5c2a3a]]) K.sub(x, 0, 0, PI / 2, () => K.colours(0, over(x, 1.1) - 0.45, 0, 1.0, 2.6, c, x < -6 ? [[[-0.7, 0], [0.7, 0]], [[0, -0.7], [0, 0.7]]] : x < 0 ? [[[-0.7, -0.5], [0, 0.6], [0.7, -0.5]]] : [[[-0.6, 0.5], [0.6, -0.5]], [[-0.6, -0.5], [0.6, 0.5]]]));
  for (const [x, z] of [[-9.6, 3.0], [-9.6, -3.4], [-3.4, 3.7], [6.4, 3.4]]) K.lamp1(x, 2.9, z, over(x, z) + 0.15, 1.8, 9); K.lamp1(P, 3.3, 9.2, EV - 0.1, 2.0, 9);
  /* its lights: low down where her oars came out, and a few over them */
  for (const e of [1, -1]) for (const [v, list, w, h] of [[0.16, [-21, -17.5, -14, 1.2, 4.7, 8.2, 11.7, 15.2, 18.7], 1.0, 0.84], [0.4, [-12.5, 3, 8.5, 14], 0.84, 0.72]]) for (const x of e > 0 ? list : [...list, -8, -4.5]) { const y = pt(x / L, v, 1, 0)[1]; if (Math.abs(x) > 20 || y < 2) continue; K.sub(x, 0, e * (wide(x, y + h / 2) - 0.14), e > 0 ? PI : 0, () => K.pane(0, y - h / 2, w, h, 0, { gain: 2.2, deep: 0.1, frame: 0.13 })); }
}

const STAND = [P, OUT - 0.65]; let tick = null;
export const CAPTAINS = {
  id: 'mark-port-hall', name: 'The Captains’ Hall', within: 'Within the captains’ hall at Port Blackhand', door: { x: 544.5, z: 667.1, y: 9.96, yaw: PI }, stand: [...STAND, 0], leave: { x: STAND[0], z: STAND[1], r: 1.7 },
  roof: (x, z) => (Math.abs(x - P) < PW && z > 6.6 ? gable(x) - 0.2 : Math.max(1.5, over(x, z))), light: DIM, air: 0.3, step: 'step_wood',
  plan: [[-END, -5.6, END, 5.6], [-14, -8, 14, 8], [P - PW, 8, P + PW, OUT]],
  *build(g, zone) {
    const K = new Berth(zone, 40372, 0); K.L.base = [0.1, 0.07]; shell(K); yield; K.decking(-END - 0.1, DX, -8.4, 8.4, 0, 'x', 0.34); K.decking(P - PW, P + PW, 8.4, OUT, 0, 'x', 0.34); K.flanks(-END, END, (x) => H.half(x / L) - 0.5, { n: 24, top: 2, lean: { top: 6, at: (x, y) => wide(x, y) }, gaps: [[P - PW + 0.1, P + PW - 0.1, 1]] }); yield;
    porch(K); yield; middle(K); yield; west(K); yield; east(K); yield; above(K); yield;
    const c = K.chestAt('captains', END - 0.55, 0, DECK, -PI / 2, { reach: 2 }), out = K.close(g, 'mark-port-hall', { lamp: [1.8, 2.7] }); tick = out.tick; return { ...out, chests: [c] };
  },
  tick: (p, dt) => tick && tick(p, dt),
  /* for piece 17: [who, x, z, the way they look, what they do, how high]; the captains by their chairs, none of them at its head */
  keep: keepOf(0, [...[[-2.3, -1.95], [-0.9, -2.0], [0.5, -2.02], [1.95, -1.95], [3.4, -2.0]].map(([x, z], i) => ['captain-' + (i + 1), x, z, PI, 'sit']), ...[[-2.2, 0.8], [-0.8, 0.78], [0.6, 0.75], [2.0, 0.85], [3.5, 0.95]].map(([x, z], i) => ['captain-' + (i + 6), x, z, 0, 'sit']),
    ['cook', -11.2, -6.05, PI, 'work'], ['crew-1', -13.3, 4.72, PI, 'sit'], ['crew-2', -11.6, 4.72, PI, 'sit'], ['crew-3', -12.4, 6.28, 0, 'sit'], ['spit', -13.3, -1.6, PI / 2, 'work'], ['fire-west-1', -15.6, 2.35, 0, 'sit'], ['fire-west-2', -17.6, -0.7, -PI / 2, 'sit'], ['asleep-west', -21.4, -1.15, PI / 2, 'lie', 0.56], ['door-1', P - 2.4, 8.4, PI / 2, 'stand'], ['door-2', P + 2.4, 8.4, -PI / 2, 'stand'], ['waiting-1', 0.8, 6.95, 0, 'sit'], ['waiting-2', 5.0, 6.8, 0, 'sit'],
    ['fire-east-1', 9.5, -3.2, PI, 'sit'], ['fire-east-2', 7.35, 1.4, -PI * 0.3, 'sit'], ['fire-east-3', 12.3, 1.9, PI * 0.2, 'sit'], ['chart-1', 17.6, -2.05, PI, 'sit', DECK], ['chart-2', 16.1, -0.75, -PI / 2, 'stand', DECK], ['asleep-east', 18.5, -4.6, PI, 'lie', DECK + 0.6]]),
};
