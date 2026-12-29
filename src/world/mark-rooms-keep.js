/* The Mark, piece 16: the great hall of the keep at Caer Slíge, within (Session 4037). What its walls outside say is in here (`HALL`, mark-keep-hall.js: every number below is worked out from it): a middle 18 m wide, open
   from the floor to the ridge 47 m up; an aisle either side behind posts; a row of small lights under the eaves; the five tall lights over the door, their sills 10 m up; a long fire down the middle and its smoke out
   at the turret over it. The Mark has no king: seven captains hold it, chosen by the shout of this hall. So there is no throne. Seven chairs of one height stand in a half ring, nobody's in the middle but by
   number, each with its own colours behind it, and the seven linked rings are cut in the floor between them. Whoever speaks stands on the rings.
   In the aisles they live: beds shut in with other people's curtains, and a loft over them, up a stair from the door. Nobody is in it (piece 17): see `keep`.
   In the house's metres: x across, z out of the door, the floor at 0; its middle is the hall's middle */
import { Berth, N, W, SURF, spot, back, keepOf, roll, DIM } from './mark-rooms-kit.js';
import { HALL } from './mark-keep-hall.js';

const PI = Math.PI, TAU = PI * 2, YAW = -0.302145, F = HALL.floor, Z = (HALL.z1 - HALL.z0) / 2 - HALL.wall, X = HALL.aisle - HALL.wall, PX = HALL.nave - 1.3, SX = 10.6, ARC = 13.3, EAVE = HALL.clear[1] - F, RIDGE = HALL.ridge - F - 0.8, PIT = (RIDGE - EAVE) / SX, BAY = (HALL.z1 - HALL.z0) / HALL.bays, LOFT = 4.7, FOOT = 20.6, HEAD = 12.4, INN = 10.35;
const POSTS = [-3, -2, -1, 0, 1, 2, 3].map((i) => i * BAY), LIGHTS = [-2, -1, 0, 1, 2].map((i) => ({ x: i * 3.9, w: i ? 2.3 : 2.7, y0: 11 - F, y1: 34 - Math.abs(i) * 4.4 - F }));
const SIGN = { wave: [-0.7, 0, 0.7].map((d) => Array.from({ length: 7 }, (_, i) => [i / 3 - 1, d + 0.24 * Math.sin(i / 6 * TAU)])), bars: [-0.9, -0.3, 0.3, 0.9].map((d) => [[-0.9, d - 0.25], [0.9, d + 0.25]]), ring: [1, 0.5].map((r) => Array.from({ length: 13 }, (_, i) => [Math.cos(i / 12 * TAU) * r, Math.sin(i / 12 * TAU) * r])), peak: [-0.7, 0, 0.7].map((d) => [[-0.9, d - 0.4], [0, d + 0.4], [0.9, d - 0.4]]), star: [0, 1, 2, 3].map((k) => { const a = k / 4 * PI + 0.39; return [[-Math.cos(a), -Math.sin(a)], [Math.cos(a), Math.sin(a)]]; }) };
/* the seven, as they hang outside (`SEVEN`, mark-keep-kit.js) */
const SEVEN = [[0x8f2a1f, 0xd2c6a8, 'wave'], [0x27506e, 0xd2c6a8, 'bars'], [0xb27c2a, 0x26282d, 'ring'], [0x3f5d3a, 0xd2c6a8, 'peak'], [0x2a2d34, 0xc08a35, 'star'], [0xc4b795, 0x7e2a20, 'bars'], [0x5a2638, 0xc08a35, 'peak']];

function shell(K) {
  const lift = (lo, hi, f) => K.shellOf(() => { K.M.ink(lo, hi, 0); f(); });
  /* the long walls, a slit of light to a bay, high in the loft */
  for (const s of [-1, 1]) K.sub(s * X, 0, 0, -s * PI / 2, () => { const holes = []; for (let i = 0; i < 8; i++) { const u = (i - 3.5) * BAY; if (Math.abs(u) < Z - 1) holes.push([u - 0.75, u + 0.75, 5.7, 10.4]); } lift(N.rock2, SURF.stone, () => K.wall(-Z, Z, 0, ARC, 0, 1, holes, 1.1, 1.7)); for (const h of holes) K.pane((h[0] + h[1]) / 2, h[2], 1.5, h[3] - h[2], -0.75, { frame: 0, gain: 1.6, rows: 0, bars: 0 }); K.solid(-Z - 1, Z + 1, -0.5, ARC + 2, -1.6, 0); });
  /* the front, and the five lights as tall as masts */
  K.sub(0, 0, Z, PI, () => { lift(N.rock2, SURF.stone, () => { K.wall(-SX - 0.3, SX + 0.3, 0, 34, 0, 1, LIGHTS.map((l) => [-l.x - l.w / 2, -l.x + l.w / 2, l.y0, l.y1]), 1.2, 1.9); for (const l of LIGHTS) K.head(-l.x, l.w / 2, l.y1 - l.w * 0.85, l.y1, 0, 1, 1.2, { point: true }); for (const e of [-1, 1]) K.sheet([e > 0 ? SX : -X, 0, 0], [X - SX, 0, 0], [0, ARC, 0], [0, 0, 1], 1.7); });
    for (const l of LIGHTS) { K.pane(-l.x, l.y0, l.w, l.y1 - l.y0, -0.8, { frame: 0, gain: 0.8, bars: 0, rows: 0, flat: false }); K.ink(W.oak2, SURF.wood, 0.04); for (const e of [-1, 1]) K.b(-l.x + e * l.w * 0.17 - 0.07, -l.x + e * l.w * 0.17 + 0.07, l.y0, l.y1 - 0.4, -0.78, -0.55); for (let y = l.y0 + 2.6; y < l.y1 - 2; y += 2.9) K.b(-l.x - l.w / 2, -l.x + l.w / 2, y, y + 0.18, -0.78, -0.58); K.M.ink(N.rock3, SURF.slab, 0.04); K.b(-l.x - l.w / 2 - 0.2, -l.x + l.w / 2 + 0.2, l.y0 - 0.22, l.y0 + 0.02, -0.3, 0.16); }
    K.solid(-X, X, -0.5, 14, -2, 0); K.solid(-SX, SX, 14, 50, -2, 0); K.door(0, 0, 0.0, 2.05, 5.2, { leaves: 2, ink: 0x3c2a20, frame: W.oak2 }); K.ink(W.oak, SURF.wood, 0.05); K.b(-2.5, 2.5, 1.5, 1.78, 0.18, 0.32); for (const e of [-1, 1]) K.b(e * 1.9 - 0.1, e * 1.9 + 0.1, 1.4, 1.95, 0.04, 0.36); });
  /* the back */
  K.sub(0, 0, -Z, 0, () => { lift(N.rock2, SURF.stone, () => K.wall(-X, X, 0, 34, 0, 1, [-7, 0, 7].map((u) => [u - 0.85, u + 0.85, 13 - F, 22 - F]), 1.1, 1.9)); for (const u of [-7, 0, 7]) K.pane(u, 13 - F, 1.7, 9, -0.75, { frame: 0, gain: 1.4, bars: 0, rows: 0 }); K.solid(-X, X, -0.5, 50, -2, 0); });
  for (const s of [-1, 1]) K.sub(0, 0, s * Z, s > 0 ? PI : 0, () => K.shellOf(() => { K.M.ink(N.tar[2], SURF.wood, 0); const w = (RIDGE - 34) / PIT; for (let i = 0; i < 6; i++) { const a = -w + 2 * w * i / 6, b = -w + 2 * w * (i + 1) / 6, t = (x) => RIDGE - Math.abs(x) * PIT; K.Q([a, 34, 0.01], [b, 34, 0.01], [b, t(b) + 0.02, 0.01], [a, t(a) + 0.02, 0.01], [0, 0, 1]); } }));
  /* the floor: black flags; the way from the door to the ring laid paler */
  K.pavers(-X, X, -Z, Z, 0, 1.05, [0x3f4247, 0x474a50, 0x383b41, 0x4d5056], SURF.slab);
  /* the planked storey, its row of lights, and the lean of the aisles' own ceilings */
  for (const s of [-1, 1]) { K.sub(s * SX, 0, 0, -s * PI / 2, () => { const n = 24, w = 2 * Z / n, H = []; for (let i = 0; i < n; i++) { const c = -Z + w * (i + 0.5); H.push([c - 0.55, c + 0.55, 23.5 - F, 27 - F]); } K.shellOf(() => { for (let i = 0; i < n * 2; i++) { const a = -Z + w * i / 2, b = a + w / 2, hot = H[i >> 1], half = i % 2; K.M.ink(N.tar[(roll(i, s + 3, 4) * 5) | 0], SURF.wood, 0.05); const seg = (x0, x1, y0, y1) => { const m = Math.max(1, Math.ceil((y1 - y0) / 2.4)); for (let k = 0; k < m; k++) K.Q([x0, y0 + (y1 - y0) * k / m, 0], [x1, y0 + (y1 - y0) * k / m, 0], [x1, y0 + (y1 - y0) * (k + 1) / m, 0], [x0, y0 + (y1 - y0) * (k + 1) / m, 0], [0, 0, 1]); }; seg(a, b, ARC, hot[2]); seg(a, b, hot[3], EAVE + 0.1); if (half) seg(hot[1], b, hot[2], hot[3]); else seg(a, hot[0], hot[2], hot[3]); } });
      for (const h of H) K.pane((h[0] + h[1]) / 2, h[2], 1.1, h[3] - h[2], -0.1, { frame: 0.1, deep: 0.2, gain: 0.7, rows: 1 }); K.solid(-Z, Z, ARC, 50, -1.5, 0); K.ink(W.oak2, SURF.wood, 0.05); K.b(-Z, Z, ARC - 0.5, ARC + 0.25, -0.2, 0.5); K.b(-Z, Z, 21.2, 21.6, 0, 0.3); K.b(-Z, Z, EAVE - 0.4, EAVE + 0.1, -0.1, 0.4); });
    K.shellOf(() => { K.M.ink(N.tar[1], SURF.wood, 0); K.sheet([s * SX, ARC - 0.2, -Z], [s * (X - SX), 0, 0], [0, 0, 2 * Z], [0, -1, 0], 2); });
    /* the roof: its boards, seen from under */
    K.shellOf(() => { const n = 13, m = 16; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const y0 = EAVE + (RIDGE - EAVE) * i / n, y1 = EAVE + (RIDGE - EAVE) * (i + 1) / n, x0 = s * SX * (1 - i / n), x1 = s * SX * (1 - (i + 1) / n), z0 = -Z + 2 * Z * j / m, z1 = -Z + 2 * Z * (j + 1) / m; if (i === n - 1 && j > 6 && j < 9) continue; K.M.ink(N.tar[(roll(i, s + 2, 7) * 5) | 0], SURF.wood, 0.1); K.Q([x0, y0, z0], [x0, y0, z1], [x1, y1, z1], [x1, y1, z0], [-s * PIT, -1, 0]); } }); }
}
/* its bones: seven posts a side, and over each pair a great frame of the roof */
function bones(K) {
  const { M } = K; for (const z of POSTS) { for (const s of [-1, 1]) { const x = s * PX; M.ink(N.rock3, SURF.slab, 0.04).drum(x, 0, z, 0.82, 0.78, 0.5, 8, true).drum(x, 0.5, z, 0.68, 0.6, 0.25, 8, true); M.ink(W.oak2, SURF.wood, 0.04).drum(x, 0.7, z, 0.5, 0.44, ARC - 1.2, 10, false); M.ink(N.gilt, SURF.plain, 0.06); for (const y of [2.6, 2.85, 6.6]) M.drum(x, y, z, 0.52, 0.52, 0.07, 10, false); K.round(x, z, 0.6, 0, ARC);
      /* braces to the plate, and up into the roof */
      K.ink(W.oak2, SURF.wood, 0.05); for (const e of [-1, 1]) K.beam([x, ARC - 3, z], [x, ARC - 0.3, z + e * 2.1], 0.26, 0.3); K.b(x - 0.34, x + 0.34, ARC - 0.6, ARC, z - 0.34, z + 0.34); K.beam([x + s * 0.2, ARC, z], [s * (SX - 0.25), EAVE, z], 0.4, 0.44); K.beam([s * (SX - 0.3), 21.5, z], [s * 5.4, EAVE + 5.2, z], 0.34, 0.4);
      K.beam([s * SX, EAVE - 0.1, z], [0, RIDGE - 0.25, z], 0.4, 0.5); K.beam([s * 7.4, EAVE + 5.6, z], [s * 0.2, EAVE + 11.6, z], 0.26, 0.3); }
    K.ink(W.oak2, SURF.wood, 0.05); K.b(-7.7, 7.7, EAVE + 5.0, EAVE + 5.5, z - 0.24, z + 0.24); K.b(-0.2, 0.2, EAVE + 5.4, RIDGE - 0.3, z - 0.2, z + 0.2); }
  for (const s of [-1, 1]) for (const q of [0.33, 0.66]) { const x = s * SX * (1 - q), y = EAVE + (RIDGE - EAVE) * q - 0.35; K.beam([x, y, -Z], [x, y, Z], 0.24, 0.3); } K.beam([0, RIDGE - 0.35, -Z], [0, RIDGE - 0.35, Z], 0.4, 0.5);
  /* the ways up the turret, which the smoke takes */
  K.ink(W.oak2, SURF.wood); for (const e of [-1, 1]) K.beam([-1.6, RIDGE - 2.7, e * 3], [1.6, RIDGE - 2.7, e * 3], 0.3, 0.3);
}
/* a captain's chair: a seat like any of the seven, its back the stem of a ship they came in, their colours over it */
function seat(K, i, x, z, yaw) { const [c, q, sign] = SEVEN[i]; K.sub(x, 0, z, yaw, () => {
  K.ink(W.oak, SURF.wood, 0.04); K.b(-0.52, 0.52, 0, 0.3, -0.45, 0.5); K.ink(W.oak3, SURF.wood, 0.05); K.b(-0.46, 0.46, 0.3, 0.5, -0.4, 0.42); K.M.ink(c, SURF.cloth, 0.03); K.b(-0.38, 0.38, 0.5, 0.58, -0.36, 0.38); for (const e of [-1, 1]) { K.ink(W.oak2, SURF.wood, 0.04); K.b(e * 0.5 - 0.06, e * 0.5 + 0.06, 0, 0.86, -0.45, 0.42); K.tube([[e * 0.5, 0.86, 0.3], [e * 0.5, 0.96, 0.44], [e * 0.5, 0.9, 0.56], [e * 0.5, 0.8, 0.52]], 0.075, 0.03, { n: 7 }); }
  K.ink(W.oak3, SURF.wood, 0.05); for (let k = 0; k < 5; k++) { const a = -0.5 + k * 0.2, h = 2.0 - 0.16 * Math.abs(k - 2); K.b(a + 0.006, a + 0.194, 0.5, h, -0.5, -0.42); } K.ink(W.oak2, SURF.wood, 0.04); K.tube([[0, 1.9, -0.47], [0, 2.4, -0.5], [0, 2.72, -0.38], [0, 2.8, -0.16], [0, 2.66, -0.02], [0, 2.54, -0.1]], 0.13, 0.05, { n: 8 }); K.M.ink(N.gilt, SURF.plain, 0.05); for (const y of [0.62, 1.55]) K.b(-0.5, 0.5, y, y + 0.05, -0.42, -0.405);
  for (const L of SIGN[sign]) for (let k = 0; k + 1 < L.length; k++) K.beam([L[k][0] * 0.26, 1.12 + L[k][1] * 0.26, -0.41], [L[k + 1][0] * 0.26, 1.12 + L[k + 1][1] * 0.26, -0.41], 0.05, 0.035); K.top(-0.5, 0.5, 0.58, -0.42, 0.44); K.solid(-0.52, 0.52, 0, 2.3, -0.55, -0.4); for (const e of [-1, 1]) K.solid(e * 0.5 - 0.07, e * 0.5 + 0.07, 0, 0.92, -0.45, 0.5); }); void q; }
const RC = [0, -14.6], RR = 5.6, SEATS = [0, 1, 2, 3, 4, 5, 6].map((i) => { const a = (i - 3) / 3 * 1.32; return { x: RC[0] + Math.sin(a) * RR * 1.12, z: RC[1] - Math.cos(a) * RR, yaw: -a }; });
function ring(K) {
  /* one step up, all of them, and no more for any */
  const D = 0.3; K.pavers(-8.6, 8.6, -Z, -12.9, D, 0.8, [0x5d6066, 0x55585e, 0x666970], SURF.slab); K.deck(-8.6, 8.6, -Z, -12.9, D, D); K.M.ink(N.rock3, SURF.slab, 0.04); for (let i = 0; i < 10; i++) K.b(-8.6 + 1.72 * i + 0.01, -8.6 + 1.72 * (i + 1) - 0.01, 0, D - 0.004, -12.92, -12.6); K.deck(-8.6, 8.6, -12.92, -12.6, D - 0.004, D); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) K.b(s * 8.6 - 0.02, s * 8.6 + 0.02, 0, D - 0.004, -Z + 1.85 * i, -Z + 1.85 * (i + 1) - 0.02);
  K.sub(0, D, 0, 0, () => { SEATS.forEach((q, i) => seat(K, i, q.x, q.z, q.yaw));
    /* seven rings linked, let into the floor in bronze: whoever speaks stands on them */
    K.M.ink(0x9a7634, SURF.plain, 0.08); const c = [0, -15.3]; for (let j = 0; j < 7; j++) { const a = j / 7 * TAU + PI / 2, px = c[0] + Math.cos(a) * 1.15, pz = c[1] - Math.sin(a) * 1.15; for (let i = 0; i < 24; i++) { const u = i / 24 * TAU, v = (i + 1) / 24 * TAU, y = 0.008 + 0.002 * ((i + j) % 2), P = (t, r) => [px + Math.cos(t) * r, y, pz + Math.sin(t) * r]; K.Q(P(u, 0.7), P(v, 0.7), P(v, 0.82), P(u, 0.82), [0, 1, 0]); } }
    for (const [x, z] of [[-3.6, -18.4], [3.6, -18.4]]) { K.M.ink(W.iron, SURF.plain, 0.03).drum(x, 0, z, 0.34, 0.12, 0.12, 10, true).drum(x, 0.12, z, 0.05, 0.05, 1.5, 8, false).drum(x, 1.6, z, 0.16, 0.42, 0.26, 12, false); K.embers(x - 0.28, x + 0.28, z + 0.28, z - 0.28, 1.84, 1.84); K.lick(x, 1.84, z, 0.7, 0.8); K.round(x, z, 0.3, 0, 1.9); const q = K.w(x, z); K.fires.push({ x: q[0], y: K.o[1] + 2.0, z: q[1], r: 0.36, baked: true }); K.lamp(x, 2.3, z, 3.6, 13, false); }
    /* and one table, for what is signed */
    K.table(0, -12.95 + 0.0 - 5.9, 0.7, 0.4, 0.8, { trestle: false }); K.sub(0, 0.8, -18.85, 0.1, () => K.open(0, 0, 0)); K.candle(0.5, 0.8, -18.95, 0.16); K.M.ink(N.silver, SURF.plain, 0.04).drum(-0.5, 0.8, -18.8, 0.1, 0.14, 0.05, 12, true); });
  SEVEN.forEach(([c, q, sign], i) => K.sub((i - 3) * 2.55, 0, -Z + 0.35, 0, () => K.colours(0, 11.6 - 0.35 * Math.abs(i - 3), 0, 0.95, 7.2 - 0.35 * Math.abs(i - 3), c, SIGN[sign], q)));
}
/* the long fire, and the tables down both sides of it */
function fire(K) {
  K.fire(0, 0.4, { hx: 0.95, hz: 7.0, hi: 0.42, kerb: 0.42, r: 0.001, p: 0, n: 0, ink: N.rock }); for (const z of [-5.0, -1.4, 2.2, 5.8]) { K.sub(0, 0, z, PI / 2, () => K.logs(0, 0.05, 0, 1.15, 1.2)); K.lamp(0, 1.3, z, 11, 30, false); }
  /* a grate over it: one leaf of an iron gate of Ironhaven, laid flat. It did not keep them out */
  K.ink(W.iron, SURF.plain, 0.04); for (let i = 0; i <= 8; i++) { const x = -1.25 + 2.5 * i / 8; K.beam([x, 0.95, -4.3], [x, 0.95, -2.1], 0.05, 0.05); } for (const z of [-4.2, -3.2, -2.2]) K.beam([-1.35, 0.95, z], [1.35, 0.95, z], 0.07, 0.07); for (const e of [-1, 1]) for (const z of [-4.2, -2.2]) K.beam([e * 1.3, 0.4, z], [e * 1.3, 0.95, z], 0.08, 0.08); K.solid(-1.35, 1.35, 0.85, 1.0, -4.3, -2.1); K.cauldron(-0.45, 0.98, -3.4, 0.34, 1.86); K.M.ink(W.iron, SURF.plain, 0.05).drum(0.6, 0.98, -3.0, 0.3, 0.34, 0.07, 12, true); K.fishOf(0.42, 1.08, -3.0, 0.9, true);
  for (const s of [-1, 1]) { const x = s * 5.0; for (const z of [-4.6, 1.0, 6.6]) { K.sub(x, 0, z, PI / 2, () => { K.table(0, 0, 2.45, 0.5, 0.8); K.bench(0, -0.86, 2.2); K.bench(0, 0.86, 2.2); for (let i = 0; i < 7; i++) if (roll(i, Math.round(z + 20), s + 4) < 0.8) K.place(-2.1 + i * 0.68, 0.8, i % 2 ? 0.24 : -0.24, i + Math.round(z + 9)); K.candle(-1.2, 0.8, 0, 0.14); K.candle(1.1, 0.8, 0.02, 0.1); K.jug(0.1, 0.8, 0.02, z > 3 ? 0x35566c : W.clay); }); K.lamp(x, 1.25, z, 0.7, 5, false); }
    /* silver of Aurenne, with herring in it */
    K.M.ink(N.silver, SURF.plain, 0.05).drum(x, 0.8, 0.4, 0.09, 0.05, 0.12, 10, false).drum(x, 0.92, 0.4, 0.05, 0.3, 0.1, 14, false).drum(x, 0.97, 0.4, 0.28, 0.28, 0.01, 14, true); for (let i = 0; i < 4; i++) K.fishOf(x - 0.16, 1.02, 0.28 + i * 0.08, 0.7, true); K.lemons(x, 0.8, -4.0, 0.2, 9); K.tray(x, 0.8, 7.4, 0.34, s > 0 ? 0x5c1a17 : 0x2b3c55); }
  /* wheels of candles, let down on chains out of the dark */
  for (const z of [-9.75, 9.75]) for (const x of [-4.8, 4.8]) { K.wheel(x, 6.6, z, 1.25, EAVE + 5, 12); K.lamp(x, 6.9, z, 5, 18); }
  K.wheel(0, 8.4, -16.2, 1.7, EAVE + 5, 16); K.lamp(0, 8.6, -16.2, 6.5, 19);
}
/* the ship over the fire: the hall's own, hung from its roof keel down, her oars out */
function ship(K) { K.sub(0, 16.5, 0.4, PI / 2, () => { const l = 17; K.boat(0, 0, 0, 0, l, EAVE + 5 - 16.5, [N.tar[4], 0x7e2f26]); K.ink(W.oak3, SURF.wood, 0.05); for (const e of [-1, 1]) { K.tube([[e * l * 0.485, 0.55, 0], [e * l * 0.52, 1.6, 0], [e * l * 0.53, 2.7, 0], [e * l * 0.505, 3.5, 0], [e * l * 0.47, 3.75, 0], [e * l * 0.445, 3.5, 0], [e * l * 0.46, 3.2, 0]], 0.24, 0.09, { n: 8 }); K.tube([[e * l * 0.5, 0.7, 0], [e * l * 0.44, -1.0, 0], [e * l * 0.34, -2.0, 0]], 0.17, 0.15, { n: 6 }); }
  for (let i = 0; i < 9; i++) for (const e of [-1, 1]) { const x = -5.2 + i * 1.3, w = 0.15 * l * Math.pow(Math.max(0, 1 - Math.abs(x / l * 2) ** 2.5), 0.8), q = SEVEN[(i * 2 + (e > 0 ? 3 : 0)) % 7]; K.sub(x + 0.3, -0.06, e * (w + 0.05), e > 0 ? 0 : PI, () => K.shield(0, 0, 0, 0.44, q[0], i % 2)); K.oar([x - 0.35, 0.0, e * w], [x - 1.6, -1.7, e * (w + 2.5)]); } K.ink(W.oak3, SURF.wood); K.beam([0, -0.8, 0], [0, 5.6, 0], 0.22, 0.22); }); }
/* the aisles: beds below, a loft of boards over them, and the stair up from beside the door */
function* aisles(K) {
  const cloth = [N.silk, N.wine, 0x8a5a2c, 0x3c4d74, N.red, 0x59526a, N.green, 0x6d6a3a]; let c = 0;
  for (const s of [-1, 1]) {
    const a = s > 0 ? INN : -X, b = s > 0 ? X : -INN; K.boards(a, b, -Z, HEAD, LOFT, 0.34, 'x', N.deck); K.deck(a, b, -Z, HEAD, LOFT, 0.3); K.shellOf(() => { K.M.ink(N.tar[1], SURF.wood, 0); K.sheet([a, LOFT - 0.16, -Z], [b - a, 0, 0], [0, 0, HEAD + Z], [0, -1, 0], 1.3); }); K.ink(W.oak2, SURF.wood, 0.05); K.b(s * INN - 0.12, s * INN + 0.12, LOFT - 0.45, LOFT - 0.004, -Z, HEAD); K.b(a, b, LOFT - 0.45, LOFT - 0.004, HEAD - 0.1, HEAD); for (const z of POSTS) if (z < HEAD) K.b(Math.min(s * PX, b, s * X), Math.max(s * PX, a, s * X), LOFT - 0.5, LOFT - 0.16, z - 0.14, z + 0.14);
    /* its rail is oars */
    for (let i = 0; i < 6; i++) { const z0 = -Z + (HEAD + Z) * i / 6, z1 = -Z + (HEAD + Z) * (i + 1) / 6; K.ink(W.oak2, SURF.wood, 0.05); K.b(s * INN - 0.07, s * INN + 0.07, LOFT, LOFT + 1.1, z1 - 0.14, z1); for (const [k, y] of [0.42, 0.74, 1.04].entries()) K.oar([s * INN, LOFT + y, k % 2 ? z1 : z0], [s * INN, LOFT + y - 0.02, k % 2 ? z0 : z1], k !== 2); } K.solid(s * INN - 0.07, s * INN + 0.07, LOFT, LOFT + 1.1, -Z, HEAD);
    const x0 = s > 0 ? 11.2 : -12.75, x1 = s > 0 ? 12.75 : -11.2, n = K.zone.floors.length; K.flight(x0, x1, FOOT, HEAD, 0, LOFT, 26, { ink: W.board, riser: W.oak3 }); K.zone.floors[n].high = false; K.rail([s * 11.14, 0, FOOT - 0.1], [s * 11.14, LOFT, HEAD + 0.05], { h: 0.9, gap: 0.4 }); K.ink(W.oak2, SURF.wood, 0.05); { const u = s > 0 ? [INN, 11.14] : [-11.14, -INN]; K.b(u[0], u[1], LOFT + 0.98, LOFT + 1.08, HEAD - 0.1, HEAD); K.solid(u[0], u[1], LOFT, LOFT + 1.1, HEAD - 0.1, HEAD); }
    yield; /* under it, bay by bay */
    for (let i = 0; i < 5; i++) { const z = -Z + 3.4 + i * 6.4; if (i === (s > 0 ? 1 : 3)) continue; for (const e of [-1, 1]) K.bunk(s * (X - 0.03), z + e * 1.18, -s * PI / 2, { l: 2.15, d: 1.05, tiers: 2, y: 0.42, up: 1.2, cloth: [cloth[c++ % 8], cloth[(c + 3) % 8]], cover: [[N.red, N.blue, N.green, N.ochre][c % 4], [N.blue, N.ochre, N.red][c % 3]], fur: c % 2 ? N.fur : N.grey }); if (i % 2) K.kist(s * (X - 0.4), z + 2.75, 0.24, 0.42, 0.42, [0x4a5b52, 0x6a2e25, 0x3b5560][i % 3]); else K.barrel(s * (X - 0.45), z + 2.8, 0.3, 0.8); if (i % 2) K.boots(s * (X - 1.45), 0, z - 0.7, s * 1.4); K.lamp1(s * 11.6, 2.75, z, LOFT - 0.16, 1.2, 6); yield; }
    /* the loft: hammocks, and skins on the boards */
    for (let i = 0; i < 4; i++) { const z = -Z + 2.5 + i * BAY; K.hammock([s * (X - 0.1), LOFT + 2.75, z], [s * (PX + 0.3), LOFT + 2.8, z + 1.8], 0.62, i % 2 ? N.sail : 0x8a7f66, 0.4); if (i % 2) K.skin(s * 11.9, LOFT, z + 3.6, s * 1.2, 1.9, i > 2 ? N.white : N.fur); K.kist(s * (X - 0.32), z + 4.4, 0.24, 0.4, 0.4, [0x4a5b52, 0x5f4030, 0x3b5560, 0x6a2e25][i], LOFT); K.lamp1(s * 11.7, LOFT + 2.6, z + 3.4, ARC - 0.2, 1.3, 7); yield; }
  }
  /* the two bays without beds: where arms are kept, and where the wounded and the wet are seen to */
  K.sub(X, 0, -Z + 9.8, -PI / 2, () => { K.rack(-1.2, 1.0, 8); K.ink(W.oak2, SURF.wood, 0.05); K.b(0.3, 2.6, 1.7, 1.8, 0, 0.06); for (let i = 0; i < 4; i++) K.shield(0.62 + i * 0.56, 1.35, 0.04, 0.27, SEVEN[i][0], i % 2); for (let i = 0; i < 3; i++) { K.kist(0.7 + i * 0.95, 0.3, 0.42, 0.24, 0.44, W.oak3); } }); K.lamp1(11.4, 2.75, -Z + 9.8, LOFT - 0.16, 1.4, 7);
  K.sub(-X, 0, 13.0 - 10.0 + 0.6, PI / 2, () => { K.shelves(-1.6, -0.2, 0, 0.32, [0.5, 0.95, 1.4, 1.85], 0.16, (x, y, z) => K.bottle(x, y, z)); K.bunk(1.2, 0.03, 0, { l: 2.1, d: 0.95, y: 0.5, top: 0.9, cloth: [null], cover: [N.bone] }); K.stool(1.2, 1.4); }); K.lamp1(-11.4, 2.75, 3.6, LOFT - 0.16, 1.4, 7);
}
/* beside the door */
function door(K) {
  /* a garden's basin out of Aurenne, to wash the salt off in, and the lady who stood in it, who holds the coats */
  K.sub(-5.6, 0, 19.6, 0, () => { K.M.ink(N.marble, SURF.plaster, 0.02).drum(0, 0, 0, 0.55, 0.4, 0.2, 18, true).drum(0, 0.2, 0, 0.2, 0.17, 0.45, 12, false).drum(0, 0.62, 0, 0.22, 0.95, 0.3, 22, false).drum(0, 0.92, 0, 0.95, 1.0, 0.09, 22, false).drum(0, 1.0, 0, 0.9, 0.9, 0.01, 22, false); K.M.ink(0x2f5560, SURF.plain, 0).drum(0, 0.92, 0, 0.93, 0.93, 0.01, 22, true); K.round(0, 0, 0.95, 0.55, 1.01); K.round(0, 0, 0.5, 0, 0.62); });
  K.lady(-7.6, 21.8, PI - 0.4, { coat: N.blue, s: 1.25 }); K.lady(7.6, 21.8, PI + 0.4, { coat: N.red, s: 1.25, hat: false });
  K.sub(5.6, 0, Z, PI, () => K.rack(0, 1.0, 7)); K.rug(0, 14.6, 1.7, 5.4, 0x5e2430, 0xa07a34); K.rug(0, -9.7, 1.7, 2.4, 0x2d4650, 0x8a6a34);
  for (const e of [-1, 1]) K.sub(e * 3.3, 0, Z, PI, () => { K.M.ink(W.iron, SURF.plain, 0.03); K.beam([0, 2.6, 0], [0, 2.75, 0.55], 0.06, 0.06); K.M.drum(0, 2.72, 0.55, 0.08, 0.2, 0.2, 10, false); K.embers(-0.13, 0.13, 0.68, 0.42, 2.9, 2.9); K.lick(0, 2.9, 0.55, 0.36, 0.5); const q = K.w(0, 0.55); K.fires.push({ x: q[0], y: 3.0, z: q[1], r: 0.3, baked: true }); K.lamp(0, 3.2, 0.7, 2.6, 11, false); });
}

const at = (x, z) => spot({ yaw: YAW }, x, z), IN = at(0, Z - 0.75), box = (x0, z0, x1, z1) => { const p = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => at(x, z)); return [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))]; }; let tick = null;
export const KEEP_HALL = {
  id: 'mark-keep-hall', name: 'The Hall of the Seven', within: 'Within the great hall at Caer Slíge', door: { x: 713.915, z: -101.311, y: 142.54, yaw: 2.839448 }, stand: [IN[0], IN[1], YAW], leave: { x: IN[0], z: IN[1], r: 1.8 },
  roof: (a, b) => { const x = Math.abs(back(YAW, a, b)[0]); return x > SX - 0.4 ? ARC - 0.4 : RIDGE - 0.6 - x * PIT; }, light: { day: { ...DIM.day, fogD: 0.004 }, night: { ...DIM.night, fogD: 0.005 } }, air: 0.4, step: (a, b, y) => (y > 1 ? 'step_wood' : 'step_stone'),
  plan: [box(-X, -Z, X, Z)],
  *build(g, zone) {
    const K = new Berth(zone, 40373, YAW); K.L.base = [0.07, 0.07]; shell(K); yield; bones(K); yield; ring(K); yield; fire(K); yield; ship(K); yield; yield* aisles(K); yield; door(K); yield;
    const c = K.chestAt('keep', X - 0.5, -Z + 1.0, LOFT, -PI / 2, { reach: 2 }), out = K.close(g, 'mark-keep-hall', { lamp: [1.7, 2.6], sky: 2.4 }); tick = out.tick; return { ...out, chests: [c] };
  },
  tick: (p, dt) => tick && tick(p, dt),
  /* for piece 17: [who, x, z, the way they look, what they do, how high] */
  keep: keepOf(YAW, [...SEATS.map((q, i) => ['captain-' + (i + 1), q.x, q.z, q.yaw + PI, 'sit', 0.3]), ['speaker', 0, -14.4, 0, 'stand', 0.3], ['clerk', 1.2, -18.85, PI / 2, 'stand', 0.3] /* (at the table's end: he stood between it and the middle chair; his note, 29 Dec 2026, Session 4063) */, ['door-1', -2.9, 21.6, 0, 'stand'], ['door-2', 2.9, 21.6, 0, 'stand'], ['cook', 1.9, -3.2, PI / 2, 'work'], ['cook-boy', -1.9, 5.8, -PI / 2, 'work'],
    ...[-4.6, 1.0, 6.6].flatMap((z, i) => [-1, 1].flatMap((s) => [['bench-' + i + (s > 0 ? 'e' : 'w') + '-in', s * 4.14, z - 0.7, s > 0 ? -PI / 2 : PI / 2, 'sit'], ['bench-' + i + (s > 0 ? 'e' : 'w') + '-out', s * 5.86, z + 0.7, s > 0 ? PI / 2 : -PI / 2, 'sit']])), ['armourer', 11.6, -14.2, -PI / 2, 'work'], ['leech', -11.4, 4.8, PI / 2, 'stand'], ['asleep', 12.5, -19.4, 0, 'lie', 0.58], ['loft', -10.9, -4, PI / 2 * 3, 'stand', LOFT]]),
};
