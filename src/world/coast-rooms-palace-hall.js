/* The palace's great hall (Session 3729): the grandest room in the game, and nothing like the Keep's in Ironhaven, which is grey stone,
   timber and fires. This is pale stone and gold with the sea's light moving on its vault. In by the court's south-east door, up the great
   stair, through an ante-room that lies over the road, and in at the middle of its north end.
     THE HALL   52 m long and 30.6 wide: a nave 21 m across between two rows of round pillars under a coffered vault 18 m up, and an aisle on
                either hand with twelve tall windows, the sea in the east ones and the river and the city in the west
     THE TABLES sixteen, in four rows, laid for two hundred and twenty-four
     THE DAIS   five steps up at the south end: the high table, and behind it the seat, in a gilt shell ten metres tall
   In the palace's own metres, its 0 the court's 44 (coast-palace-draw.js); the windows, the lunettes and the roof's height are the outside's */
import { G } from '../game/ctx.js';
import { House, K, G4, PI, SURF, STAIR, greatStair } from './coast-rooms-palace-build.js';
import { light } from './coast-rooms-palace-light.js';
import { PALACE_DAY, PALACE_NIGHT } from './coast-rooms-palace-gallery.js';

const ID = 'coast-great-hall', P = SURF.plain, F = STAIR.up;
export const HALL4 = { x: 15.3, n: 10.45, z0: 27.9, z1: 80.2, beam: F + 9.2, spring: F + 12.2, rise: 5.8, aisle: F + 8.7 };
const FLAT = 2;
const H = HALL4, STEP = 53.5 / 12, BAY = 53.5 / 6, WIN = G4(12).map((i) => 27.5 + (i + 0.5) * STEP), ROW = G4(11).map((i) => 27.5 + (i + 1) * STEP);
const ANTE = { x0: -13.4, x1: 6.8, z0: 17.8, z1: 26.4 }, DAIS = { z: 70.4, x: 9.4, y: F + 0.85, n: 5 }, APSE = { z: 80.2, r: 4.3, y: F + 5.6 };
const vault = (x) => H.spring + H.rise * Math.sqrt(Math.max(0, 1 - (x / H.n) ** 2));

function hall(S) {
  S.put(0, 0, 0, 0); S.part('shell', 37301);
  const win = (day) => WIN.map((c) => ({ c, hw: 1.35, y0: F, hs: 5.4, rise: 1.25, n: 8, win: true, pane: 0.8, up: 0.6, day, reach: 19, sill: false, key: true })), E = win(1.7), W = win(1.7), way = { c: 0, hw: 1.9, y0: F, hs: 4.6, rise: 1.9, n: 10, deep: 1.5, sill: false, ring: 0.45, trim: K.gilt, key: true };
  S.side('x', H.x, -1, H.z0, H.z1, F, H.aisle, E, { thick: 1.7 }); S.side('x', -H.x, 1, H.z0, H.z1, F, H.aisle, W, { thick: 1.7 });
  const top = (x) => (Math.abs(x) < H.n ? vault(x) : H.aisle); S.side('z', H.z0, 1, -H.x, H.x, F, top, [way], { thick: 1.4 });
  const shell = { c: 0, hw: APSE.r, y0: F, hs: APSE.y - F, rise: APSE.r, n: 16, sill: false, ring: 0.55, trim: K.gilt, deep: 0.02 }; S.side('z', H.z1, -1, -H.x, H.x, F, top, [shell], { thick: 0.4 });
  /* the beam the pillars carry, both its faces, and over it a wall with the roof's own round windows in it */
  const lun = G4(6).map((i) => ({ c: 27.5 + (i + 0.5) * BAY, hw: 1.5, y0: H.beam + 1.0, hs: 0.55, rise: 1.3, n: 10, win: true, pane: 0.7, day: 1.7, reach: 30, ring: 0.24, trim: K.gilt }));
  for (const s of [-1, 1]) { S.ink(K.white, P, 0.03); for (const i of G4(24)) { const a = H.z0 + (H.z1 - H.z0) * i / 24, b = H.z0 + (H.z1 - H.z0) * (i + 1) / 24; S.bx(Math.min(s * (H.n - 0.05), s * (H.n + 0.95)), Math.max(s * (H.n - 0.05), s * (H.n + 0.95)), H.aisle - 0.75, H.beam, a, b, false, 1, 0); }
    S.solid(s * (H.n + 0.45), (H.z0 + H.z1) / 2, 0.5, (H.z1 - H.z0) / 2, H.aisle - 0.75, H.beam + 3, true); S.cornice('x', s * (H.n - 0.05), -s, H.z0, H.z1, H.beam + 0.3, 1.5); S.side('x', s * H.n, -s, H.z0, H.z1, H.beam + 0.3, H.spring + 0.02, lun, { thick: 0.8, hex: K.white, occ: false });
    /* the aisle: its ceiling in panels, a cornice either side */
    const x0 = Math.min(s * (H.n + 0.95), s * H.x), x1 = Math.max(s * (H.n + 0.95), s * H.x); S.coffers(x0, x1, H.z0, H.z1, H.aisle, 1.98, K.sky); S.solid((x0 + x1) / 2, (H.z0 + H.z1) / 2, (x1 - x0) / 2, (H.z1 - H.z0) / 2, H.aisle, H.aisle + 0.6, true); S.cornice('x', s * H.x, -s, H.z0, H.z1, H.aisle - 0.24, 0.8);
    for (const i of G4(13)) { const z = Math.max(H.z0 + 0.35, Math.min(H.z1 - 0.35, 27.5 + i * STEP)), p = (d, y0, y1, hex, w) => { S.ink(hex, P, 0.03); S.bx(Math.min(s * H.x, s * (H.x - d)), Math.max(s * H.x, s * (H.x - d)), y0, y1, z - w, z + w, false, 1); }; p(0.17, F, F + 0.5, K.white, 0.42); for (const k of G4(5)) p(0.11, F + 0.5 + k * 1.4, F + 0.5 + (k + 1) * 1.4, K.white, 0.32); p(0.19, F + 7.5, F + 7.85, K.gilt, 0.42); } }
  for (const s of [-1, 1]) for (const [i, z] of ROW.entries()) S.pillar(s * H.n, z, F, H.aisle - 0.75 - F, 0.42);
  S.part('vault', 37306, 0, (l) => l.y > F + 6); S.barrel(0, H.n, H.spring, H.rise, H.z0, H.z1, STEP, K.sky, { n: 16, per: 2 }); S.solid(0, (H.z0 + H.z1) / 2, H.n + 1, (H.z1 - H.z0) / 2, H.spring + H.rise + 0.05, H.spring + H.rise + 1, true);
}
/* the gilt shell behind the seat: a round bay in the end wall, ribbed like a scallop from the seat's head to its rim */
function apse(S) {
  const n = 18, A = (i) => PI * i / n, R = APSE.r, X = (i, k = 1) => -Math.cos(A(i)) * R * k, Z = (i, k = 1) => APSE.z + Math.sin(A(i)) * R * k; S.part('apse', 37302);
  for (const i of G4(n)) { for (const j of G4(4)) { const y0 = F + (APSE.y - F) * j / 4, y1 = F + (APSE.y - F) * (j + 1) / 4; S.ink(j ? K.crimson : K.pale, j ? SURF.cloth : P, 0.05); S.q([X(i), y0, Z(i)], [X(i + 1), y0, Z(i + 1)], [X(i + 1), y1, Z(i + 1)], [X(i), y1, Z(i)], [0, y0, APSE.z]); } if (i % 2) { S.ink(K.gilt, P, 0.04); S.bar([X(i, 0.99), F + 1.4, Z(i, 0.99)], [X(i, 0.99), APSE.y, Z(i, 0.99)], 0.05); } const m = (i + 0.5), yaw = Math.atan2(X(m), Z(m) - APSE.z); S.Z.box(X(m, 1.06), Z(m, 1.06), R * PI / n / 2 + 0.1, 0.25, yaw, F, APSE.y + 4.4); }
  S.ink(K.gilt, P, 0.04); for (const i of G4(n)) { const p = (k, y) => [X(k, 0.985), y, Z(k, 0.985)]; S.q(p(i, APSE.y - 0.16), p(i + 1, APSE.y - 0.16), p(i + 1, APSE.y + 0.16), p(i, APSE.y + 0.16), [0, APSE.y, APSE.z]); }
  /* its ribs run out of one point low at the back, as a scallop's do */
  const hub = [0, APSE.y + 0.15, APSE.z + R * 0.96], rib = 15, seg = 7, at = (a, t, d) => { const e = [Math.cos(a) * -R, Math.sin(a) * R], x = e[0] * t, y = hub[1] + e[1] * t, r2 = Math.max(0, R * R - x * x - (y - hub[1]) ** 2), z = APSE.z + Math.sqrt(r2) * 0.96; const l = R; return [x * (1 - d / l), y - (y - hub[1]) * d / l, z - d * Math.sqrt(r2) / l]; };
  for (const i of G4(rib)) for (const j of G4(seg)) { const a = PI * i / rib, b = PI * (i + 1) / rib, m = (a + b) / 2, t = j / seg, u = (j + 1) / seg, dt = 0.42 * t * (1.1 - t * 0.4), du = 0.42 * u * (1.1 - u * 0.4), to = [0, APSE.y + 0.5, APSE.z - 6]; S.ink(K.gilt2, P, 0.05); if (j) S.q(at(a, t, 0), at(m, t, dt), at(m, u, du), at(a, u, 0), to); else S.t(hub, at(m, u, du), at(a, u, 0), to); S.ink(K.gilt, P, 0.05); if (j) S.q(at(m, t, dt), at(b, t, 0), at(b, u, 0), at(m, u, du), to); else S.t(hub, at(b, u, 0), at(m, u, du), to); }
  S.ink(K.gilt, P, 0.04); for (const i of G4(20)) { const p = (k, r) => [-Math.cos(PI * k / 20) * r, hub[1] + Math.sin(PI * k / 20) * r, APSE.z + 0.03]; S.q(p(i, R * 0.9), p(i + 1, R * 0.9), p(i + 1, R + 0.1), p(i, R + 0.1), [0, hub[1], 0]); }
  S.ink(K.gilt, P, 0.04).d(0, hub[1] - 0.42, hub[2] - 0.14, 0.12, 0.5, 0.42, 12, false, 1).d(0, hub[1], hub[2] - 0.14, 0.5, 0.1, 0.42, 12, true, 1);
  S.floorAt(-R, R, APSE.z - 0.1, APSE.z + R, DAIS.y); S.tiles(-R, R, APSE.z, APSE.z + R, DAIS.y, 0.8, K.pale, K.sea2, K.gilt2, 0);
}
function seat(S) {   /* the seat: white stone and gilt, a shell for its back, crimson to sit on */
  S.put(0, DAIS.y, APSE.z + 1.7, PI); S.ink(K.white, P, 0.03).bx(-1.5, 1.5, 0, 0.18, -1.1, 1.35, true).bx(-1.15, 1.15, 0.18, 0.36, -0.95, 0.95, true); S.y += 0.36; S.put(S.x, S.y, S.z, S.yaw);
  S.ink(K.gilt, P, 0.04).bx(-0.62, 0.62, 0, 0.4, -0.5, 0.42).ink(K.crimson, SURF.cloth, 0.04).bx(-0.55, 0.55, 0.4, 0.52, -0.42, 0.42); S.solid(0, 0, 0.62, 0.46, 0, 0.5); S.ink(K.gilt, P, 0.04); for (const e of [-1, 1]) { S.bx(e * 0.68 - 0.09, e * 0.68 + 0.09, 0, 0.82, -0.5, 0.46).d(e * 0.68, 0.82, 0.36, 0.12, 0.05, 0.14, 8); S.solid(e * 0.68, 0, 0.09, 0.48, 0, 0.85); } S.solid(0, -0.55, 0.72, 0.09, 0, 2.7, true);
  S.ink(K.crimson, SURF.cloth, 0.04).bx(-0.55, 0.55, 0.52, 1.75, -0.5, -0.43); S.ink(K.gilt, P, 0.04).bx(-0.74, 0.74, 0, 1.8, -0.62, -0.5); const n = 11; for (const i of G4(n)) { const a = PI * i / n, b = PI * (i + 1) / n, m = (a + b) / 2, R = 1.02, p = (t, r, z) => [-Math.cos(t) * r, 1.72 + Math.sin(t) * r, z]; S.ink(i % 2 ? K.gilt : K.gilt2, P, 0.03); S.t([0, 1.72, -0.5], p(a, R, -0.5), p(m, R * 1.07, -0.38), [0, 1.7, 9]).t([0, 1.72, -0.5], p(m, R * 1.07, -0.38), p(b, R, -0.5), [0, 1.7, 9]).t([0, 1.72, -0.6], p(a, R, -0.6), p(b, R, -0.6), [0, 1.7, -9]); } S.put(0, 0, 0, 0);
}
const cloth = (S, hl, hw, y, runner) => { S.ink(K.linen, SURF.cloth, 0.03); S.bx(-hl - 0.03, hl + 0.03, y, y + 0.012, -hw - 0.03, hw + 0.03, false, 1, FLAT); const n = Math.round(hl * 3); for (const s of [-1, 1]) for (const i of G4(n)) { const a = -hl - 0.03 + (2 * hl + 0.06) * i / n, b = -hl - 0.03 + (2 * hl + 0.06) * (i + 1) / n, k = i % 2 ? 0.03 : 0; S.q([a, y + 0.012, s * (hw + 0.03)], [b, y + 0.012, s * (hw + 0.03)], [b, y - 0.3, s * (hw + 0.05 + k)], [a, y - 0.3, s * (hw + 0.08 - k)], [0, y, s * 99]); } for (const s of [-1, 1]) S.q([s * (hl + 0.03), y + 0.012, -hw], [s * (hl + 0.03), y + 0.012, hw], [s * (hl + 0.06), y - 0.3, hw], [s * (hl + 0.06), y - 0.3, -hw], [s * 99, y, 0]);
  if (runner) { S.ink(runner, SURF.cloth, 0.04).bx(-hl - 0.05, hl + 0.05, y + 0.012, y + 0.018, -0.17, 0.17, false, 1, FLAT).ink(K.gilt, SURF.cloth, 0.03); for (const e of [-1, 1]) S.bx(-hl - 0.05, hl + 0.05, y + 0.012, y + 0.021, e * 0.16 - 0.015, e * 0.16 + 0.015, false, 1, FLAT); } };
const place = (S, x, y, z, s) => { S.ink(0xdfe3e2, P, 0.03).d(x, y, z, 0.115, 0.13, 0.012, 8, true, 1).ink(K.gilt, P, 0.05).d(x + 0.2, y, z - s * 0.1, 0.032, 0.012, 0.05, 5, false).d(x + 0.2, y + 0.05, z - s * 0.1, 0.02, 0.045, 0.07, 6, false).ink(0xb9bcbc, P, 0.03).bx(x - 0.17, x - 0.155, y, y + 0.006, z - 0.09, z + 0.09, false, 1, FLAT); };
const branch = (S, x, y, z) => { S.ink(K.gilt, P, 0.04).d(x, y, z, 0.1, 0.03, 0.06, 8, false).d(x, y + 0.06, z, 0.02, 0.02, 0.34, 6, false); S.b(x, y + 0.36, z, 0.22, 0.012, 0.012, 0, 1).b(x, y + 0.36, z, 0.012, 0.012, 0.22, 0, 1); for (const [a, b] of [[0, 0], [0.21, 0], [-0.21, 0], [0, 0.21], [0, -0.21]]) { S.ink(K.gilt).d(x + a, y + 0.38, z + b, 0.02, 0.04, 0.04, 6); S.candle(x + a, y + (a || b ? 0.42 : 0.46), z + b, 0.18); } S.glow(x, y + 0.72, z, 1.7, 0.8); };
function table(S, x, z, yaw, hl, hw, seats, runner) {
  S.put(x, F, z, yaw); S.ink(K.wood, SURF.wood, 0.05).bx(-hl, hl, 0.7, 0.76, -hw, hw, false, 1); for (const e of [-1, 0, 1]) S.bx(e * (hl - 0.5) - 0.06, e * (hl - 0.5) + 0.06, 0, 0.7, -hw * 0.6, hw * 0.6); S.solid(0, 0, hl, hw, 0, 0.77).shade(hl, hw, 0.45, 0.3); cloth(S, hl, hw, 0.76, runner);
  const p = 2 * hl / seats; for (const s of [-1, 1]) for (const i of G4(seats)) place(S, -hl + (i + 0.5) * p, 0.774, s * (hw - 0.2), s); for (const e of [-hl * 0.5, hl * 0.5]) branch(S, e, 0.78, 0); S.lamp(0, 1.7, 0, 3.4, 7.5);
  for (const [e, k] of [[0, 0], [-hl * 0.8, 1], [hl * 0.8, 2]]) { S.ink(K.gilt, P, 0.05).d(e, 0.78, 0, 0.07, 0.19, 0.09, 9, false); for (const [a, b, h] of [[0, 0, 0.09], [0.09, 0.02, 0.05], [-0.08, 0.05, 0.05], [0.01, -0.09, 0.05]]) S.ink([0xd98a2c, 0xa62f22, 0x7d8f35][(k + (h > 0.06 ? 1 : 0)) % 3], P, 0.12).d(e + a, 0.78 + h, b, 0.03, 0.055, 0.04, 6, false).d(e + a, 0.82 + h, b, 0.055, 0.02, 0.045, 6, true); }
  for (const s of [-1, 1]) { const w = s * (hw + 0.4); S.ink(K.white, SURF.wood, 0.03).bx(-hl + 0.1, hl - 0.1, 0.37, 0.42, w - 0.17, w + 0.17, false, 1); for (const e of [-1, 0, 1]) S.bx(e * (hl - 0.4) - 0.05, e * (hl - 0.4) + 0.05, 0, 0.37, w - 0.13, w + 0.13, false, 0.9); S.ink(K.crimson, SURF.cloth, 0.05).bx(-hl + 0.13, hl - 0.13, 0.42, 0.47, w - 0.155, w + 0.155); S.solid(0, w, hl - 0.1, 0.17, 0, 0.46); }
  S.put(0, 0, 0, 0);
}
function chair(S, x, y, z, yaw) { S.put(x, y, z, yaw); S.ink(K.gilt, SURF.wood, 0.05); for (const a of [-1, 1]) { S.bx(a * 0.25 - 0.03, a * 0.25 + 0.03, 0, 0.42, 0.18, 0.24).bx(a * 0.25 - 0.03, a * 0.25 + 0.03, 0, 1.25, -0.24, -0.18).d(a * 0.25, 1.25, -0.21, 0.045, 0.01, 0.1, 6); } S.bx(-0.28, 0.28, 0.38, 0.43, -0.24, 0.24).ink(K.crimson, SURF.cloth, 0.05).bx(-0.25, 0.25, 0.43, 0.5, -0.2, 0.22).bx(-0.22, 0.22, 0.6, 1.15, -0.235, -0.185); S.solid(0, 0, 0.28, 0.24, 0, 0.48); S.solid(0, -0.21, 0.28, 0.04, 0, 1.25, true).shade(0.27, 0.24, 0.4, 0.15); S.put(0, 0, 0, 0); }

export const banner = (S, x, y, z, yaw, hw, h, hex = K.crimson) => { S.put(x, y, z, yaw); const n = Math.max(3, Math.round(h / 0.9)), wave = (k) => 0.05 + 0.05 * Math.sin(k * 1.9); S.ink(hex, SURF.cloth, 0.03); for (const i of G4(n)) { const a = -h * i / n, b = -h * (i + 1) / n; for (const e of [0, 1]) S.q([-hw + e * hw, a, wave(i + e)], [e * hw, a, wave(i + e + 1)], [e * hw, b, wave(i + e + 2)], [-hw + e * hw, b, wave(i + e + 1)], [0, 0, 99]); }
  S.t([-hw, -h, wave(n)], [0, -h, wave(n + 1)], [-hw, -h - hw, wave(n)], [0, 0, 99]).t([hw, -h, wave(n + 2)], [0, -h, wave(n + 1)], [hw, -h - hw, wave(n + 2)], [0, 0, 99]); S.ink(K.gilt, P, 0.03).bx(-hw - 0.15, hw + 0.15, -0.05, 0.07, 0, 0.14); for (const e of [-1, 1]) S.bx(e * (hw - 0.09) - 0.035, e * (hw - 0.09) + 0.035, -h, -0.05, 0.11, 0.125, false, 1);
  /* the Crown's crown */
  const w = hw * 0.55, y0 = -h * 0.42; S.bx(-w, w, y0, y0 + w * 0.32, 0.12, 0.135, false, 1); for (const i of [-1, 0, 1]) S.t([i * w * 0.66 - w * 0.34, y0 + w * 0.32, 0.13], [i * w * 0.66 + w * 0.34, y0 + w * 0.32, 0.13], [i * w * 0.95, y0 + w * (i ? 1.2 : 1.45), 0.13], [0, y0, 99]); S.put(0, 0, 0, 0); };

function ante(S) {
  const A = ANTE, C = F + 7.4; S.part('ante', 37303); const w = [-10.6, -5.2, 0, 4.6].map((c) => ({ c, hw: 0.95, y0: F + 2.8, hs: 3.4, rise: 0.4, n: 6, win: true, pane: 0.7, day: 1.2, reach: 16 })), e = { c: 24, hw: 1.25, y0: F, hs: 3.1, rise: 1.25, n: 8, deep: 1.4, sill: false, ring: 0.3 }, s = { c: 0, hw: 1.9, y0: F, hs: 4.6, rise: 1.9, n: 10, deep: 0.02, sill: false, ring: 0.4, trim: K.gilt, key: true };
  S.side('z', A.z0, 1, A.x0, A.x1, F, C, w, { thick: 0.8, hex: 0x8fb0a6 }); S.side('z', A.z1, -1, A.x0, A.x1, F, C, [s], { thick: 0.01, hex: 0x8fb0a6 }); S.side('x', A.x1, -1, A.z0, A.z1, F, C, [e], { thick: 0.7, hex: 0x8fb0a6 }); S.side('x', A.x0, 1, A.z0, A.z1, F, C, [], { hex: 0x8fb0a6 }); S.coffers(A.x0, A.x1, A.z0, A.z1, C, 2.1, K.sea); S.solid((A.x0 + A.x1) / 2, (A.z0 + A.z1) / 2, 10.2, 4.4, C, C + 0.5, true);
  for (const [ax, at, f, u, v] of [['z', A.z0, 1, A.x0, A.x1], ['z', A.z1, -1, A.x0, A.x1], ['x', A.x0, 1, A.z0, A.z1], ['x', A.x1, -1, A.z0, A.z1]]) S.cornice(ax, at, f, u, v, C - 0.24, 0.8);
  S.floorAt(A.x0, 8.3, A.z0, A.z1, F); S.floorAt(-1.9, 1.9, A.z1, H.z0, F); S.tiles(A.x0, A.x1, A.z0, A.z1, F, 1.0, K.pale, 0xcfa184, K.deep, 0.4); S.star(-3.3, F + 0.008, 22, 2.4, 8, K.crimson, K.terra, K.white); S.tiles(A.x1, 8.25, 22.75, 25.25, F, 0.7, K.pale, K.sea, K.deep, 0); S.tiles(-1.9, 1.9, A.z1, H.z0, F, 0.76, K.pale, K.sea, K.deep, 0);
  /* the great doors, stood open into the hall */
  for (const s2 of [-1, 1]) { S.put(s2 * 1.95, F, H.z0 + 0.05, s2 > 0 ? -PI / 2 + 0.12 : PI / 2 - 0.12); const q = (a, b) => (s2 > 0 ? [a, b] : [-b, -a]); S.ink(K.white, SURF.wood, 0.03).bx(...q(0, 1.86), 0, 5.4, -0.06, 0.06); for (const f of [-1, 1]) for (const [a, b] of [[0.3, 1.5], [1.75, 3.3], [3.55, 5.1]]) { const lo = Math.min(f * 0.06, f * 0.08), hi = Math.max(f * 0.06, f * 0.08); S.ink(K.gilt, P, 0.04).bx(...q(0.2, 1.66), a, b, lo, hi).ink(K.sea, P, 0.03).bx(...q(0.28, 1.58), a + 0.08, b - 0.08, lo * 1.12, hi * 1.12); } S.solid(s2 * 0.93, 0, 0.93, 0.07, 0, 5.4, true); }
  S.put(-3.3, F + 4.6, 22, 0).crown(1.1, C - F - 4.9, 7, 14); for (const x of [-9, 5]) { S.put(x, F, A.z1 - 0.32, PI); S.ink(K.white, P, 0.03).bx(-0.95, 0.95, 0.36, 0.42, -0.26, 0.26); for (const q of [-0.7, 0.7]) S.bx(q - 0.1, q + 0.1, 0, 0.36, -0.2, 0.2); S.ink(K.crimson, SURF.cloth, 0.04).bx(-0.9, 0.9, 0.42, 0.49, -0.24, 0.24); S.solid(0, 0, 0.95, 0.26, 0, 0.48).shade(0.95, 0.26, 0.4, 0.2); } S.put(0, 0, 0, 0);
}
function* build(g, zone) {
  const S = new House(zone, 3730); S.part('stair', 37300, 0.35); greatStair(S, 1, K.crimson, { hang: (x, y, z, yaw) => { for (const e of [-2.7, 0, 2.7]) banner(S, x + e, y + 2.4, z, yaw, 0.95, 3.4, e ? K.crimson : K.deep); }, west: [{ c: 24, hw: 1.25, y0: F, hs: 3.1, rise: 1.25, n: 8, deep: 0.02, sill: false, ring: 0.34, trim: K.gilt, key: true }] }); yield;
  hall(S); yield; ante(S); apse(S);
  S.part('floor', 37304); S.floorAt(-H.x, H.x, H.z0, H.z1, F); S.tiles(-8.9, 8.9, H.z0, DAIS.z, F, 0.86, K.pale, K.sea, K.deep, 0.5); for (const s of [-1, 1]) S.tiles(Math.min(s * 8.9, s * H.x), Math.max(s * 8.9, s * H.x), H.z0, H.z1, F, 0.74, K.pale, 0xcfa184, K.deep, 0.35); S.star(0, F + 0.01, 32.2, 3.1, 16, K.deep, K.sea2, K.white); S.star(0, F + 0.01, 66.4, 2.6, 16, K.crimson, K.terra, K.white); S.ink(K.white, P, 0.05); for (const s of [-1, 1]) for (const c of WIN) S.level(Math.min(s * H.x, s * (H.x + 0.8)), Math.max(s * H.x, s * (H.x + 0.8)), c - 1.35, c + 1.35, F, 1, 1.4);
  /* the dais */
  const D = DAIS, r = (D.y - F) / D.n; for (const i of G4(D.n)) { const y = F + r * (i + 1), a = D.z + i * 0.36, b = i === D.n - 1 ? H.z1 : a + 0.4; S.ink(K.white, P, 0.03); const n = 14; for (const j of G4(n)) S.bx(-D.x + 2 * D.x * j / n, -D.x + 2 * D.x * (j + 1) / n, y - r, y, a, Math.min(b, a + 0.42)); S.ink(K.gilt, P, 0.04).bx(-D.x, D.x, y - 0.035, y + 0.002, a - 0.02, a + 0.02); S.floorAt(-D.x, D.x, a, H.z1, y); for (const e of [-1, 1]) S.ink(K.white, P, 0.03).bx(Math.min(e * D.x, e * (D.x - 0.05)), Math.max(e * D.x, e * (D.x - 0.05)), F, y, a, H.z1); }
  S.solid(0, (D.z + 1.6 + H.z1) / 2, D.x, (H.z1 - D.z - 1.6) / 2, F, D.y - 0.03, true); S.tiles(-D.x, D.x, D.z + 1.86, H.z1, D.y, 1.0, K.pale, K.sea2, K.gilt2, 0.3);
  /* a crimson way down the middle, from the doors to the seat */
  { const strip = (z0, z1, y, y2) => { const n = Math.max(1, Math.ceil((z1 - z0) / 1.5)); for (const i of G4(n)) { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n; S.ink(K.crimson, SURF.cloth, 0.05).bx(-1.05, 1.05, y - 0.01, y + 0.014, a, b, false, 1, FLAT).ink(K.gilt, SURF.cloth, 0.03); for (const e of [-1, 1]) S.bx(e * 0.94 - 0.05, e * 0.94 + 0.05, y - 0.01, y + 0.018, a, b, false, 1, FLAT); } }; strip(H.z0 + 0.4, D.z, F + 0.03); for (const i of G4(D.n - 1)) strip(D.z + i * 0.36 - 0.03, D.z + (i + 1) * 0.36, F + r * (i + 1) + 0.004); strip(D.z + (D.n - 1) * 0.36 - 0.03, 73.6, D.y); }
  S.part('things', 37305, 0.8); yield;
  for (const x of [-7.1, -3.25, 3.25, 7.1]) for (const z of [38.4, 45.4, 52.4, 59.4]) table(S, x, z, PI / 2, 2.6, 0.5, 7, x * x > 20 ? 0x2f6672 : K.crimson); yield;
  /* the high table */
  { const z = 75.4; S.put(0, D.y, z, 0); S.ink(K.wood, SURF.wood, 0.05).bx(-5.2, 5.2, 0.72, 0.8, -0.55, 0.55, false, 1); for (const e of [-4.6, -1.6, 1.6, 4.6]) S.bx(e - 0.12, e + 0.12, 0, 0.72, -0.4, 0.4); S.solid(0, 0, 5.2, 0.55, 0, 0.81).shade(5.2, 0.55, 0.5, 0.35); cloth(S, 5.2, 0.55, 0.8, K.crimson); for (const i of G4(9)) place(S, -4.6 + i * 1.15, 0.815, 0.3, 1); for (const e of [-3.4, 0, 3.4]) { branch(S, e, 0.82, -0.06); S.lamp(e, 1.8, 0, 3.4, 8); } S.put(0, 0, 0, 0); for (const i of G4(9)) if (i !== 4) chair(S, -4.6 + i * 1.15, D.y, z + 0.95, PI); }
  seat(S);
  for (const s of [-1, 1]) { banner(S, s * 7.3, F + 13.2, H.z1 - 0.04, PI, 1.25, 8.4); S.put(s * 5.6, D.y, 78.6, 0); S.ink(K.gilt, P, 0.05).d(0, 0, 0, 0.36, 0.12, 0.2, 10, false).d(0, 0.2, 0, 0.05, 0.05, 1.7, 8, false).d(0, 1.9, 0, 0.06, 0.34, 0.16, 10, true); for (const i of G4(9)) { const a = i / 9 * 2 * PI; S.candle(Math.cos(a) * 0.26, 2.06, Math.sin(a) * 0.26, 0.26, 0.03); } S.glow(0, 2.5, 0, 3, 1).lamp(0, 2.7, -0.3, 6, 13); S.solid(0, 0, 0.2, 0.2, 0, 2.2, true).shade(0.3, 0.3, 0.4, 0.2); }
  S.put(0, 0, 0, 0); for (const s of [-1, 1]) for (const [i, z] of ROW.entries()) { if (i % 2) S.put(s * (H.x - 0.02), F, z, -s * PI / 2).bracket(0, 2.6, 0.12, 2.6, 8.5); else if (z < 72) { S.put(s * (H.n - 0.42), F, z, -s * PI / 2).bracket(0, 3.0, 0, 2.6, 8.5); } }
  for (const z of [36, 45, 54, 63, 73.6]) S.put(0, F + 8.2, z, 0).crown(z > 70 ? 1.5 : 2.1, H.spring + H.rise - F - 8.4, z > 70 ? 11 : 15, 22, 24);
  /* the plate: behind the high table's end, a chest with a cloth half off it */
  S.put(0, 0, 0, 0); yield; const out = S.finish(g, ID, { up: 44, ways: WAYS }); yield; sail = out.sail;
  return { shell: out.shell, fires: [], chests: [{ id: 'coast:rooms-palace:hall', x: -2.85, z: 82.3, y: D.y, yaw: 0, tier: 3, reach: 2 }] };
}
let sail = null;
const WAYS = [{ from: [10, 0], to: [560, 330], secs: 180, at: 0.4, sail: 0x9a1f22 }, { from: [420, -900], to: [330, 700], secs: 420, at: 0.62, sail: 0xc98b2b }, { from: [820, 700], to: [640, -900], secs: 560, at: 0.45, sail: 0x2c4f8c }, { from: [-20, 90], to: [-900, 20], secs: 500, at: 0.18, big: 0.55, sail: 0xc98b2b }, { from: [-700, -40], to: [-20, -60], secs: 420, at: 0.7, big: 0.5 }];
const L = STAIR, A = ANTE;
export const GREAT = {
  id: ID, name: 'The Great Hall', within: 'Within the palace', door: { x: 436.2, z: -152, y: 44.9, yaw: PI / 2 }, stand: [9.6, 13, -PI / 2, 0], leave: { x: 8.7, z: 13, r: 1.5 }, exit: 'Go out to the court', street: 'The palace’s court',
  build, sun: true, air: 0.16, step: () => 'step_stone',
  roof: (x, z) => (z < 17.8 || (x > 8 && z < 26.9) ? L.ceil - 0.3 : z < H.z0 ? (z > A.z1 ? F + 6.4 : x > A.x1 ? F + 4.2 : F + 7) : z > H.z1 ? F + 9 : Math.abs(x) < H.n ? vault(x) - 0.25 : H.aisle - 0.3),
  plan: [[L.x0, L.a, L.x1, L.b], [A.x0, A.z0, L.x0, A.z1], [-H.x, H.z0, H.x, H.z1], [-APSE.r, H.z1, APSE.r, H.z1 + APSE.r]], light: { day: { ...PALACE_DAY, sunI: 7 }, night: PALACE_NIGHT },
  tick() { light(G.t, 44, 2.6); if (sail) sail(G.t); },
};
