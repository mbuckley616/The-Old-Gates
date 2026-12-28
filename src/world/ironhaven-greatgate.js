/* global THREE */
/* WATER'S GREAT GATE, within (Session 3788; his C on #3263, 27 Dec 2026: "The ruined great gate stands in the lake, and its glowing
   heart is at the bottom"; docs/regions/vault-great-gate.md). A row of the hall's own list (ironhaven-vault-parts.js), in two parts:
     the writing   the gates' own signs in water's colour, through the whole Vault: a line along the stair, few up by the roof, more at each
                   tier lower, thick on the floor, where every line goes to the last pool, and thickest on that pool's bed
     the heart     the gate itself, whole and alight, in the open side of the last pool (`T.heart`, ironhaven-vault-plan.js), up through the
                   hall's floor. The Vault was built over it
   Nothing here is touched (Session 3833): when the creature falls the gate wakes by itself, the foot of its spine parts, and one walks into it. That
   is all in ironhaven-greatgate-wake.js; here is the stone it is done with. The foot of the spine is two leaves (`leaves`), broad steps go up out of the pool to
   them, and behind them is the innermost ring, whole, where the water stands.
     ironhaven-greatgate-stone.js   the stone and the writing
     ironhaven-greatgate-build.js   the gate itself, by its numbers
     ironhaven-greatgate-lake.js    the other face of it, out in the lake */
import { G } from '../game/ctx.js';
import { after } from '../game/play.js';
import { T, ground, wayY, at as round } from './ironhaven-vault-plan.js';
import { VAULT_U } from './ironhaven-vault-stone.js';
import { DEEP_U } from './ironhaven-vault-basin.js';
import { boss } from './ironhaven-vault-hunter.js';
import { moving, level } from './ironhaven-vault-tide.js';
import { deepY } from './ironhaven-vault-deep.js';
import { Wake, RING, hang, door, dark, tickWake } from './ironhaven-greatgate-wake.js';
import { frame, Stone, Script, gateStone, BELL_U } from './ironhaven-greatgate-stone.js';
import { greatGate, band } from './ironhaven-greatgate-build.js';

const PI = Math.PI, TAU = PI * 2;
export const COST = {};   /* what each part came to: metres of writing, triangles */
const tell = (id, ...ms) => { COST[id] = { metres: ms.reduce((s, m) => s + ((m && m.userData.metres) || 0), 0), tris: ms.reduce((s, m) => s + ((m && m.userData.tris) || 0), 0), draws: ms.filter(Boolean).length }; };
/* how strong the writing is, room by room: it grows as one goes down */
const MUCH = { way: 0.5, top: 0.36, mid: 0.52, low: 0.85, floor: 0.95, giant: 0.42, bridge: 0.5, pillars: 0.8, gallery: 0.45, well: 0.95, deep: 1.1 };
/* a line on the hall's floor, broken wherever the floor is not */
const onFloor = (W, at, s0, s1, hw, size, str) => { const n = Math.ceil((s1 - s0) / 1.2); let from = null; const ok = (s) => { const P = at(s, 0); return ground(P[0], P[2]) === T.FLOOR && Math.hypot(P[0], P[2]) < 63.6 && Math.hypot(P[0], P[2] + 17) > 11.5 && !(P[0] > 38 && Math.abs(P[2] - T.heart.z) < 17.2); };
  for (let i = 0; i <= n + 1; i++) { const s = s0 + (s1 - s0) * i / n, good = i <= n && ok(s); if (good && from === null) from = s; if (!good && from !== null) { const e = s0 + (s1 - s0) * (i - 1) / n; if (e - from > 2) W.lane3(at, from, e, hw, size, str, { step: 1.6 }); from = null; } } };
function writeHall(k) {
  const A = MUCH, done = (id, W, own) => { const m = W.mesh('greatgate:' + id, 'hall', 1, own); if (m) { k.group.add(m); tell(id, m); } }, D = T.deep;
  /* the stair under the lake: a line along both walls, and one over it further down */
  if (A.way) { const W = new Script(); for (const e of [-1, 1]) { W.lane3((s, q) => [e * (T.way.hw - 0.07), wayY(-150 + s) + 3.1 + q * 0.3, -150 + s], 0, 88, 0.3, 0.3, A.way, { step: 2 }); W.strip((s, q) => [e * (T.way.hw - 0.07), wayY(-112 + s) + 1.0 + q * 0.04, -112 + s], 0, 50, 0.04, 0, A.way, { step: 2 }); } done('way', W); }
  /* the round wall: the standing courses between its tiers, and between the arches lines that come down from one to the next, more of them each tier lower */
  { const W = new Script(), band = (i, hw, size, str) => { const [y0, y1, out] = T.bands[i], r = T.R - out - 0.08; if (str) W.lane3((s, q) => { const [x, z] = round(s / r, r); return [x, (y0 + y1) / 2 + q * hw, z]; }, 0, TAU * r, hw, size, str, { step: 2.2, gap: 0.2 }); };
    band(0, 0.62, 0.62, A.low); band(1, 0.6, 0.6, A.mid); band(2, 0.4, 0.4, A.top); band(3, 0.42, 0.42, A.top * 0.8);
    T.tiers.forEach((t, j) => { const str = [A.low, A.mid, A.mid * 0.8, A.top * 0.8][j]; for (let i = 0; i < t.n; i++) { if (i % [1, 2, 2, 3][j]) continue; const a = (i + t.off + 0.5) * TAU / t.n, [x, z] = round(a, T.R - 0.1), tx = Math.cos(a), tz = Math.sin(a), hw = [0.55, 0.34, 0.26, 0.2][j]; W.lane3((s, q) => [x + tx * q * hw, t.y1 - s, z + tz * q * hw], 0.2, t.y1 - t.y0 - 0.1, hw, hw > 0.3 ? 0.5 : 0.4, str, { step: 6 }); } });
    done('wall', W); }
  /* the floor: every line on it goes to the last pool. Rounds about it, and spokes that come in from the wall with a jog in each */
  { const W = new Script(), y = T.FLOOR + 0.05, P = (a, r) => { const [x, z] = [D.x + r * Math.sin(a), D.z - r * Math.cos(a)]; return [x, y, z]; };
    for (const [r, hw] of [[25.4, 0.7], [34, 0.45], [47, 0.6]]) onFloor(W, (s, q) => P(s / r, r + q * hw), 0, TAU * r, hw, hw > 0.5 ? 0.6 : 0.45, A.floor);
    const n = 20; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, jog = 38 + (i * 7) % 9, b = a + (i % 2 ? 0.07 : -0.07); onFloor(W, (s, q) => { const r = 90 - s, c = r > jog ? a : b, p = P(c, r); return [p[0] + Math.cos(c) * q * 0.32, y, p[2] + Math.sin(c) * q * 0.32]; }, 0, 63.4, 0.32, 0.42, A.floor); onFloor(W, (s, q) => P(Math.min(a, b) + s / jog, jog + q * 0.32), 0, 0.07 * jog, 0.32, 0.42, A.floor); }
    done('floor', W); }
  /* the giant: round the robe at five heights and down it in lines, laid on it by how far out the marble comes there */
  if (A.giant) { const m = k.group.getObjectByName('vault:giant'); if (m) { const W = new Script(), p = m.geometry.attributes.position, NA = 48, NY = 56, out = new Float32Array(NA * NY), gx = T.giant.x, gz = T.giant.z;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + m.position.x - gx, y = p.getY(i) + m.position.y, z = p.getZ(i) + m.position.z - gz, r = Math.hypot(x, z), j = Math.floor(y - 4), a = Math.floor((Math.atan2(x, -z) / TAU + 1) % 1 * NA); if (j >= 0 && j < NY && r < 13) out[j * NA + a] = Math.max(out[j * NA + a], r); }
    const R = (a, y) => { const f = ((a / TAU) % 1 + 1) % 1 * NA, i = Math.floor(f), u = f - i, g = (j) => { const c = Math.max(0, Math.min(NY - 1, j)), v = out[c * NA + i % NA] || 8, q = out[c * NA + (i + 1) % NA] || v; return v + (q - v) * u; }, j = Math.floor(y - 4); let v = 0; for (let q = -4; q <= 4; q++) v += Math.max(g(j + q), g(j + q + 1), g(j + q - 1)) / 9; return v + 0.2; }, on = (a, y) => { const r = R(a, y); return [gx + Math.sin(a) * r, y, gz - Math.cos(a) * r]; };
    for (let i = 0; i < 10; i++) { const a = (i + 0.3) / 10 * TAU; W.lane3((s, q) => on(a + q * 0.035, 52 - s), 0, 46, 0.28, 0.42, A.giant, { step: 2 }); } done('giant', W); } }
  if (A.bridge) { const W = new Script(), B = T.bridge; for (const e of [-1, 1]) W.lane3((s, q) => [e * (B.hw + 0.32), B.y - 0.75 + q * 0.36, B.z0 + s], 0, B.z1 - B.z0, 0.36, 0.36, A.bridge, { step: 4 }); /* the quay's edge, and the coping under the first bell */ W.lane3((s, q) => [-10 + s, T.quay.y + 0.04, T.quay.z - 0.9 + q * 0.17], 0, 20, 0.17, 0.17, A.bridge, { step: 2 }); done('bridge', W); }
  /* the pillars: a collar round each, and a line up two sides */
  { const W = new Script(), Q = T.pillars, r = Q.r + 0.09; for (const x of Q.xs) for (const z of Q.zs) { W.lane3((s, q) => [x + Math.sin(s / r) * r, T.FLOOR + 2.6 + q * 0.32, z - Math.cos(s / r) * r], 0, TAU * r, 0.32, 0.32, A.pillars, { step: 0.4 }); for (const a of [0, PI]) W.lane3((s, q) => [x + Math.sin(a + q * 0.2) * r, T.FLOOR + 0.6 + s, z - Math.cos(a + q * 0.2) * r], 0, 6, 0.2, 0.3, A.pillars, { step: 3 }); }
    for (const [x, e] of [[T.pass.x0, 1], [T.pass.x1, -1]]) W.lane3((s, q) => [x + e * (0.62 + q * 0.2), T.FLOOR + 0.05, 66 + s], 0, 10, 0.2, 0.3, A.pillars) /* (on the floor: its walls have their fish) */; done('pillars', W); }
  /* the well: eight lines from its foot to the lake's round, and a course of the writing at every storey */
  { const W = new Script(), Q = T.well, r = Q.r - 0.13, P = (a, y) => [Q.x + r * Math.sin(a), y, Q.z - r * Math.cos(a)], holes = [[PI / 2, 0.62, 0, 13.6], [PI, 0.62, 29, 37], [0, 0.72, 55, 67.6]], free = (a, y) => !holes.some(([c, h, lo, hi]) => Math.abs(((a - c + PI) % TAU + TAU) % TAU - PI) < h && y > lo && y < hi);
    const cut = (at, ok, s0, s1, hw, size, str) => { let from = null; const d = 0.7, n = Math.ceil((s1 - s0) / d); for (let i = 0; i <= n + 1; i++) { const s = Math.min(s1, s0 + i * d), g = i <= n && ok(s); if (g && from === null) from = s; if (!g && from !== null) { const e = Math.min(s1, s0 + (i - 1) * d); if (e - from > 0.8) W.lane3(at, from, e, hw, size, str, { step: 0.7 }); from = null; } } };
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, hw = i % 2 ? 0.42 : 0.24; cut((s, q) => P(a + q * hw / r, s), (s) => free(a, s), Q.low + 0.5, Q.top - 0.4, hw, 0.3, A.well); }
    for (const y of [9.4, 17.6, 24.8, 33.4, 41, 47.8, 54.2, 61.4]) cut((s, q) => P(s / r, y + q * 0.46), (s) => free(s / r, y), 0, TAU * r, 0.4, 0.34, A.well * 1.1);
    done('well', W); }
  if (A.gallery) { const W = new Script(), Q = T.gallery; for (const [x, e] of [[Q.x0, 1], [Q.x1, -1]]) W.lane3((s, q) => [x + e * 0.12, Q.y + 2.3 + q * 0.3, 67 + s], 0, 24, 0.3, 0.3, A.gallery); done('gallery', W); }
  /* the lowest floor: rounds and spokes about its middle */
  { const W = new Script(), y = D.y + 0.05, P = (a, r) => [D.x + r * Math.sin(a), y, D.z - r * Math.cos(a)]; for (const [r, hw] of [[17.2, 0.55], [10.5, 0.4], [4, 0.4]]) W.lane3((s, q) => P(s / r, r + q * hw), 0, TAU * r, hw, 0.5, A.deep, { step: 1 }); for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; W.lane3((s, q) => { const r = 16.4 - s, p = P(a, r); return [p[0] + Math.cos(a) * q * 0.26, y, p[2] + Math.sin(a) * q * 0.26]; }, 0, i % 2 ? 5.2 : 11.4, 0.26, 0.4, A.deep, { step: 3 }); }
    done('deep', W, DEEP_U.uTide); }
}
/* the gate at the bottom */
function heart(k) {
  const D = T.deep, Q = T.heart, B = D.y, L = B + Q.step, FL = T.FLOOR, F = frame(Q.front, Q.z, -1, 0), Z = k.zone, cy = B + 6, plain = (x, y, z) => [x, y, z], arc = (a, r, y) => [D.x + r * Math.sin(a), y, D.z - r * Math.cos(a)]; plain.yaw = 0;
  const rings = [[5.6, 8.4, 1, 5.4, -PI / 2, PI * 1.5], [9.8, 13.2, 2.2, 5.6, -0.6, PI + 0.6], [14.8, 18.6, 3.6, 6, -0.4, PI + 0.4], [20.6, 25.4, 5.2, 6.4, -0.3, PI + 0.3]];
  const slabs = [[0.95, 4.6, 0, 8, B - 1, B + 63, 1], [0.95, 4.3, 0, 8, B - 1, B + 55, -1], [4.8, 7.2, 0.8, 7, B - 1, B + 38, 1], [4.6, 6.9, 0.8, 7, B - 1, B + 43, -1]];
  const { S, W, leaves } = greatGate(F, { cy, part: B + 15, glyph: 0.42, power: 1.35, z: 0.6, lit: 1.9, side: 1.5, fade: [1.3, 0.95, 0.6, 0.35], seed: 37125, wide: true, rings, slabs, slit: { hw: 0.95, y0: B, y1: B + 21, deep: 7, shaft: true }, sign: { y: B + 26, r: 3 } });
  /* the shelf it stands on: a wall as high as twice a man's middle round the pool's open side, with a coping, and the paving behind that */
  const n = 9, half = Math.asin(Q.door / D.r), reach = (a) => { const x = Math.sin(a), z = -Math.cos(a); return Math.min((Q.x1 - D.x) / x, z < -1e-6 ? (Q.z0 - D.z) / z : z > 1e-6 ? (Q.z1 - D.z) / z : 1e9); };
  for (const [from, to] of [[Q.a0, PI / 2 - half], [PI / 2 + half, Q.a1]]) for (let i = 0; i < n; i++) { const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n, r = D.r, u = (g) => g * r;
    S.ink(0x7d8781).quad(arc(a, r, B - 0.1), arc(b, r, B - 0.1), arc(b, r, L - 0.35), arc(a, r, L - 0.35), [u(a), B], [u(b), B], [u(b), L], [u(a), L], 0.9);
    S.ink(0xa2a89f); const c = r - 0.14; S.quad(arc(a, c, L - 0.35), arc(b, c, L - 0.35), arc(b, c, L), arc(a, c, L), [u(a), 0], [u(b), 0], [u(b), 0.35], [u(a), 0.35], 1); S.quad(arc(a, c, L - 0.35), arc(b, c, L - 0.35), arc(b, r, L - 0.35), arc(a, r, L - 0.35), [u(a), 0], [u(b), 0], [u(b), 0.14], [u(a), 0.14], 0.5);
    S.ink(0x8a9089); const p = (g, q) => { const v = arc(g, q, L); return [v[0], v[2]]; }; S.quad(arc(a, c, L), arc(b, c, L), arc(b, reach(b), L), arc(a, reach(a), L), p(a, c), p(b, c), p(b, reach(b)), p(a, reach(a)), 0.85); }
  /* the way in: five broad steps out of the pool, each with a line of the light along its edge, and the floor they come to, which goes in through the ring */
  { const w = Q.door, up = Q.rise / 4, x0 = 45, go = 0.9; for (let i = 0; i < 4; i++) { const x = x0 + go * i, y = B + up * (i + 1), x1 = i < 3 ? x + go : Q.front + 6.6, z0 = Q.z - w, z1 = Q.z + w; S.ink(i % 2 ? 0xb2af9f : 0xbab6a6).quad([x, y - up - 0.05, z0], [x, y - up - 0.05, z1], [x, y, z1], [x, y, z0], [z0, 0], [z1, 0], [z1, up], [z0, up], 0.7); S.quad([x, y, z0], [x, y, z1], [x1, y, z1], [x1, y, z0], [z0, x], [z1, x], [z1, x1], [z0, x1], 1);
      for (const e of [z0, z1]) S.quad([x, B - 0.1, e], [Q.front + 1.2, B - 0.1, e], [Q.front + 1.2, y, e], [x, y, e], [x, B], [50, B], [50, y], [x, y], 0.75); W.strip((q, h) => [x - 0.03, y - 0.09 + h * 0.035, z0 + 0.1 + q], 0, w * 2 - 0.2, 0.035, 0, 1.3, { step: 1 }); }
    for (const e of [-1, 1]) { const z = Q.z + e * w, x = D.x + Math.sqrt(D.r * D.r - w * w) - 0.14; S.ink(0x8a9089).quad([x, B, z], [Q.front + 1.4, B, z], [Q.front + 1.4, L, z], [x, L, z], [x, B], [50, B], [50, L], [x, L], 0.8); }
    W.lane3((q, h) => [30.6 + q, B + 0.05, Q.z + h * 0.95], 0, 14.2, 0.95, 0.5, 1.25, { step: 1 }); W.lane3((q, h) => [x0 + go * 3 + 0.3 + q, L - Q.step + Q.rise + 0.03, Q.z + h * 0.95], 0, 3.6, 0.95, 0.5, 1.5, { step: 1 });
    /* the dark behind the water */
    S.ink(0x141a1b, 2); for (let i = 0; i < 24; i++) { const P = (k) => F(Math.cos(k / 24 * TAU) * 5.9, cy + Math.sin(k / 24 * TAU) * 5.9, 6.2); S.tri(P(i), P(i + 1), F(0, cy, 6.2), [0, 0], [1, 0], [0, 1], 0.6); } }
  for (const [a0, a1] of [[Q.a0 + 0.02, PI / 2 - half - 0.03], [PI / 2 + half + 0.03, Q.a1 - 0.02]]) W.lane3((s, q) => arc(a0 + s / D.r, D.r - 0.06, B + 1.35 + q * 0.6), 0, (a1 - a0) * D.r, 0.6, 0.42, 1.1, { step: 1 });
  /* the cut's two cheeks and what is behind, from the shelf to the hall's floor, and a low wall along its two edges up there */
  const xs = [D.x + D.r * Math.sin(Q.a0), D.x + D.r * Math.sin(Q.a1)];
  [[Q.z0, xs[0], -1], [Q.z1, xs[1], 1]].forEach(([z, x0, e]) => {
    S.ink(0x6f7a75); for (let x = x0; x < Q.x1; x += 5) { const x2 = Math.min(Q.x1, x + 5); S.quad([x, B, z], [x2, B, z], [x2, FL + 0.02, z], [x, FL + 0.02, z], [x, B], [x2, B], [x2, FL], [x, FL], 0.85); }
    const long = Math.sqrt(T.R * T.R - z * z) - 0.1, end = Math.min(long, 62.6); S.ink(0x9aa198).block(plain, x0, end, FL - 0.8, FL + 0.95, z - (e < 0 ? 0.62 : 0.16), z + (e < 0 ? 0.16 : 0.62)); Z.box((x0 + end) / 2, z + e * 0.23, (end - x0) / 2, 0.39, 0, FL - 1, FL + 1);
    W.lane3((s, q) => [x0 + 2 + s, FL + 0.97, z + e * 0.23 + q * 0.2], 0, end - x0 - 2.2, 0.2, 0.3, 0.9);
    /* and a pier where each joins the pool's round wall */
    S.ink(0xb2af9f).block(plain, x0 - 1.7, x0 + 1.7, B - 0.5, FL + 2.2, z - 1.1, z + 1.1); S.ink(0xaba899).block(plain, x0 - 1.95, x0 + 1.95, FL + 2.2, FL + 2.6, z - 1.35, z + 1.35); Z.box(x0, z, 1.75, 1.15, 0, B - 2, FL + 2.7);
    for (const [at, w] of [[(s, q) => [x0 + q * 0.6, B + 0.6 + s, z - e * 1.14], 0.6], [(s, q) => [x0 - 1.74, B + 0.6 + s, z + q * 0.6], 0.6]]) W.lane3(at, 0, FL + 1.2 - B, w, 0.42, 1.1);
  });
  S.ink(0x394242, 2).quad([Q.x1, L, Q.z0], [Q.x1, L, Q.z1], [Q.x1, FL + 0.02, Q.z1], [Q.x1, FL + 0.02, Q.z0], [Q.z0, L], [Q.z1, L], [Q.z1, FL], [Q.z0, FL], 0.7);
  /* what closes the gate behind, a wall right across its rings: nobody gets in at its back */
  S.ink(0x6f7a75); for (const d of [10.4, 11.4]) for (let i = 0; i < 40; i++) { const P = (a) => F(Math.cos(a) * 21, cy + Math.sin(a) * 21, d), a = i / 40 * TAU, b = (i + 1) / 40 * TAU; S.tri(P(a), P(b), F(0, cy, d), [Math.cos(a) * 21, Math.sin(a) * 21], [Math.cos(b) * 21, Math.sin(b) * 21], [0, 0], 0.7); }
  /* solid as it is drawn: its rings in columns, its slabs in lengths, the stone over the slit, and the slit's end */
  const low = B - 1; rings.forEach(([r0, r1, d0, deep], i) => { band(Z, F, cy, low, r0, r1, d0, deep, null); const nx = rings[i + 1]; if (nx) band(Z, F, cy, low, r1 - 0.6, nx[0] + 0.6, Math.min(d0 + deep, nx[2] + nx[3]) - 0.6, 1, null, false); });
  band(Z, F, cy, low, 0, 21, 10.4, 1, null, false); band(Z, F, cy, low, 0, 6, 6.4, 1, null, false);
  const shut = [], open = [], part = B + 15, MOVE = 7.2;
  for (const [u0, u1, d0, deep, y0, y1, e] of slabs) { for (let i = 0; i < 3; i++) { const from = part, h = (y1 - from) / 3, w = (u1 - u0) * (1 - 0.1 * (from - y0 + (i + 0.5) * h) / (y1 - y0)), p = F(e * (u0 + w / 2), 0, d0 + deep / 2); Z.box(p[0], p[2], w / 2, deep / 2, F.yaw, from + h * i, from + h * (i + 1)); }
    for (const [list, m] of [[shut, 0], [open, MOVE]]) { const p = F(e * ((u0 + u1) / 2 + m), 0, d0 + deep / 2); list.push(Z.box(p[0], p[2], (u1 - u0) / 2, deep / 2, F.yaw, low - 1, part)); } }
  { const p = F(0, 0, 3); shut.push(Z.box(p[0], p[2], 1, 3, F.yaw, low - 1, part)); }
  { const p = F(0, 0, 4), q = F(0, 0, 7.5); Z.box(p[0], p[2], 1, 3.6, F.yaw, B + 21, B + 54); Z.box(q[0], q[2], 1.4, 0.5, F.yaw, low, B + 50); }
  const own = DEEP_U.uTide, stone = S.mesh('greatgate:heart', gateStone('hall', own)), light = W.mesh('greatgate:heart:script', 'hall', 1, own), water = door(); k.group.add(stone, light, water);
  const L2 = leaves.map((l, i) => [l.S.mesh('greatgate:leaf:' + i, gateStone('hall', own)), l.W.mesh('greatgate:leaf:script:' + i, 'hall', 1, own)]); for (const l of L2) k.group.add(...l); hang({ leaves: L2, shut, open, water }); tell('heart', stone, light, ...L2[0], ...L2[1], water);
}
/* while the water moves it draws one off the gate's stones: or whoever swam there would be set down on the head of a slab, or be lifted under a ring */
const over = { x: 0, z: 0 };
function drawnOff(Z) {
  const flow = Z.tide.flow, Q = T.heart; Z.tide.flow = (p) => { const a = flow(p), { x, z } = p.pos; if (!((p.wet > 0.8 || p.wet > 0.25 && x > Q.front + 0.5) && moving() && x > Q.front - 2.5 && Math.abs(z - Q.z) < 27 && level() < 56)) return a; over.x = (a ? a.x : 0) - 3.6 * (Math.abs(z - Q.z) < 22 ? 1 : (27 - Math.abs(z - Q.z)) / 5); over.z = a ? a.z : 0; return over; };
}
export const GREATGATE = {
  id: 'greatgate',
  build(k) { writeHall(k); heart(k); drawnOff(k.zone); return {}; },
  light: dark,
  strikes(bell) { const p = G.player.pos; BELL_U.uFrom.value.set(bell && bell.at ? bell.at.x : p.x, bell && bell.at ? bell.at.y : p.y, bell && bell.at ? bell.at.z : p.z); },
  ask(p, dt) { tickWake(p, dt, deepY() < T.deep.y + 0.25); DEEP_U.uHeart.value += (Wake.heart - DEEP_U.uHeart.value) * Math.min(1, dt * 3); },
  /* (the ids are Session 3712's, whose two drafts he chose between: they stand at the real thing) */
  jumps({ seasoned, leaper, S }) {
    const on = (into, dead, dry) => () => { seasoned(); leaper(200); S.c.glide = true; S.w.tide = { in: into, at: -1e9 }; if (dead || dry) S.w.flags.vault_deep = true; if (dead) S.w.dead['vault:ice'] = true; }, D = T.deep;
    const bell = (what) => ({ name: 'The Vault of the Tide: the first bell, and the writing', what, hour: 12, zone: 'iron-vault', say: 'Strike the bell, and watch the light go out from it.', at: [2.4, -58.6, -2.35], y: 60, setup: on(true) });
    return {
      'vault-gate-b': { name: 'Water’s great gate, waking', what: 'on the floor of the last pool, the water gone. The creature falls before you in the first moment, and then the great gate over it wakes by itself: stand still and watch. When it has opened, walk into the light. You have the great jump and the glide', hour: 12, zone: 'iron-vault', say: 'Stand and watch. Then walk into the light.', at: [D.x - 11, D.z - 1.2, -PI / 2 - 0.02], y: D.y, pitch: 0.12, setup: on(false, false, true),
        open() { let n = 0; const fell = () => { const f = boss(); if (G.zone !== 'iron-vault' || f && f.dead) return; if (f && !f.gone) { f.hp = 0; f.onDie(G.player, 0, 0); } else if (n++ < 200) after(0.05, fell); }; after(1.4, fell); } },
      'vault-gate-a-hall': bell('the first bell, over the full hall. The gate’s writing is cut all through the Vault now, few lines up here and more the further down. Strike the bell: the light runs out from it along every line as the water goes, and the head of the great gate comes up on the far side'),
      'vault-gate-b-hall': bell('the same bell, over the full hall, as the link of Session 3712 stood you by. Strike it: the light runs out along every line as the water goes, and the head of the great gate comes up on the far side'),
    };
  },
};
