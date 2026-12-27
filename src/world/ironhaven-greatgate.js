/* global THREE */
/* WHERE IS WATER'S GREAT GATE? Two drafts of the Vault of the Tide for Michael to pick from (Session 3712;
   docs/regions/vault-great-gate.md). DRAWN ON TWO SORTS OF TEST LINK AND NOWHERE ELSE: the world's flag `vault_gate_a` or
   `vault_gate_b`, which only the jump-ins below set. With neither, nothing here is made, drawn or solid, and the Vault is as it was.
     A   the rock in the lake is the gate, and the whole Vault is what is behind it
     B   the gate stands at the bottom of the hall, and the Vault was built over it; its outside is mended old stonework
   `lakeSide` puts by the rock's mesh and its solids and stands a draft in their place; `GREATGATE` is a row of the hall's own
   list (ironhaven-vault-parts.js) and does the same within. Both are undone the moment the flag is not there.
     ironhaven-greatgate-stone.js   the stone and the writing
     ironhaven-greatgate-build.js   the gate itself, by its numbers */
import { G } from '../game/ctx.js';
import { flag } from '../game/state.js';
import { Mesher, SURF } from './kit.js';
import { tideAt } from './ironhaven.js';
import { VAULT } from './ironhaven-outside-vault.js';
import { portal, mass, ring as outline } from './ironhaven-outside-kit.js';
import { rng, clamp } from '../core/util.js';
import { T, ground, wayY, at as round } from './ironhaven-vault-plan.js';
import { frame, Stone, Script, gateStone, LAKE_U, BELL_U } from './ironhaven-greatgate-stone.js';
import { greatGate, hill, without } from './ironhaven-greatgate-build.js';

const PI = Math.PI, TAU = PI * 2;
export const draft = () => (flag('vault_gate_a') ? 'a' : flag('vault_gate_b') ? 'b' : null);
export const COST = {};   /* what each part came to, for the page: metres of writing, triangles */
const tell = (id, ...ms) => { COST[id] = { metres: ms.reduce((s, m) => s + ((m && m.userData.metres) || 0), 0), tris: ms.reduce((s, m) => s + ((m && m.userData.tris) || 0), 0), draws: ms.filter(Boolean).length }; };

/* ------------------------------------------------------------------ out in the lake */
export const LAKE = { x: 474, z: 80, n: [-0.75, -0.66], water: 215, sill: VAULT.sill, foot: 204, door: 5.2 };
const lake = { g: null, zone: null, old: null, on: null, a: null, b: null, items: null, floors: null, in: null, way: null };
export function lakeSide(g, zone, make) {
  const n0 = zone.n, f0 = zone.floors.length, made = make(); Object.assign(lake, { g, zone, old: made.lod, floors: [...zone.floors].slice(f0).map((f) => [f, f.in]), items: [] });
  const seen = new Set(); for (const a of zone.grid.values()) for (const it of a) if (it.id >= n0 && !seen.has(it)) { seen.add(it); lake.items.push(it); }
  wear(); return made;
}
/* what of the old place is the way out, which both drafts keep */
const isWay = (o) => o.z < 68 || (o.z < 69.5 && o.hx < 3);
function solidity(which) {
  const mine = which && lake[which]; for (const it of lake.items) it.dead = which === 'a' && !isWay(it);
  for (const [f, was] of lake.floors) f.in = which === 'a' && !isWay(f) ? () => false : was;
  for (const w of ['a', 'b']) if (lake[w]) { for (const it of lake[w].solid) it.dead = lake[w] !== mine; for (const f of lake[w].floors) f.in = lake[w] === mine ? f.was : () => false; }
}
export function wear() {
  if (!lake.g) return; const w = draft(); if (w === lake.on && (!w || lake[w])) return;
  if (w && !lake[w]) { const n0 = lake.zone.n, f0 = lake.zone.floors.length; const group = new THREE.Group(); group.name = 'greatgate:' + w; group.matrixAutoUpdate = false; lake.g.add(group); (w === 'a' ? gateInLake : mended)(group, lake.zone); group.updateMatrixWorld(true);
    const solid = [], seen = new Set(); for (const a of lake.zone.grid.values()) for (const it of a) if (it.id >= n0 && !seen.has(it)) { seen.add(it); solid.push(it); } const floors = [...lake.zone.floors].slice(f0); for (const f of floors) f.was = f.in; lake[w] = { group, solid, floors }; }
  for (const k of ['a', 'b']) if (lake[k]) lake[k].group.visible = k === w; lake.old.visible = !w; lake.on = w; solidity(w); door(w);
}
/* the way in: the same door, where each draft has it */
let spot = null, home = null;
function door(w) {
  if (!spot) { spot = (G.builtOf.ironhaven && G.builtOf.ironhaven.out && G.builtOf.ironhaven.out.spots || []).concat(G.spots || []).find((s) => s.id === 'iron-vault:in') || null; if (spot) home = [spot.x, spot.z]; }
  if (!spot) return; const F = frame(LAKE.x, LAKE.z, ...LAKE.n), p = F(0, 0, LAKE.door); [spot.x, spot.z] = w === 'a' ? [p[0], p[2]] : home;
}
G.on('built', (id, o) => { if (id === 'ironhaven' && o && o.spots) { const s = o.spots.find((q) => q.id === 'iron-vault:in'); if (s) { spot = s; home = [s.x, s.z]; door(lake.on); } } });
G.on('foes', wear);
const breathe = (m) => { m.onBeforeRender = () => { LAKE_U.uTide.value = tideAt(G.sky && isFinite(G.sky.hour) ? G.sky.hour : 9); }; return m; };
/* the bank, its slabs and its marker stones as they are: cut out of the mesh that holds them all */
const wayOnly = (level, name) => without(level, (x, y, z) => z < 68.9 && x < 474 && y < 219, name);

/* A. The rings go down into the lake at both ends, a hill of the country's red rock behind them */
function gateInLake(group, zone) {
  const F = frame(LAKE.x, LAKE.z, ...LAKE.n), W0 = LAKE.water, foot = LAKE.foot;
  const o = { cy: W0 + 9, glyph: 0.62, power: 1.15, seed: 37121, fade: [1.25, 0.9, 0.55, 0.03, 0.26],
    rings: [[13, 18.4, 3, 9, -0.75, PI + 0.75], [21.4, 28, 6.5, 10, -0.6, PI + 0.6], [31.4, 39, 11, 12, -0.42, PI + 0.42, [[2.33, 2.6]]], [43, 51.6, 17, 14, -0.34, PI + 0.34], [56, 66, 25, 18, -0.27, PI + 0.27, [[0.92, 1.14], [2.05, 2.11]]]],
    slabs: [[1.7, 8.2, 0, 15, foot, W0 + 101, 1], [1.7, 7.6, 0, 15, foot, W0 + 87, -1], [8.6, 12.6, 1.6, 14, foot, W0 + 60, 1], [8.0, 12.2, 1.6, 14, foot, W0 + 69, -1]],
    slit: { hw: 1.7, y0: LAKE.sill, y1: W0 + 29, deep: 14, shaft: true }, sign: { y: W0 + 37, r: 4.6 } };
  const { S, W, solid } = greatGate(F, o);
  /* a hill the gate was cut out of: over it, and round both its ends with a shoulder that comes forward to the water */
  S.ink(0x9c8877, 1); const top = (u) => (Math.abs(u) < 64 ? o.cy + Math.sqrt(66 * 66 - Math.min(u * u, 4200)) : foot), ease = (v) => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t); };
  hill(S, F, { hu: 104, d0: 4, d1: 100, top: W0 + 82, foot: foot - 6, brow: (u, d) => (Math.abs(u) > 60 ? 0.12 + 0.88 * ease((d - 4) / 46) : 1), roof: (u, d) => (Math.abs(u) > 67 ? 1e9 : d < 26 ? foot - 6 : d < 46 ? top(u) - 4 - Math.max(0, 40 - d) * 0.5 : 1e9) });
  /* the court before the slit: half rounds of steps, five of them down to the old way, and more that go on down under the water */
  const steps = [[7.4, 216.6]]; for (let i = 0; i < 4; i++) steps.push([8.5 + i * 1.1, 216.16 - i * 0.44]); steps.push([15.5, VAULT.way]); for (let i = 0; i < 5; i++) steps.push([17 + i * 1.6, 213.75 - i * 0.7]);
  const D = (a, r, y) => F(Math.cos(a) * r, y, -Math.sin(a) * r + 2); S.ink(0x8f9287);
  steps.forEach(([r, y], i) => { const r0 = i ? steps[i - 1][0] : 0, below = i + 1 < steps.length ? steps[i + 1][1] : y - 4, n = 30; for (let k = 0; k < n; k++) { const a = PI * k / n, b = PI * (k + 1) / n; S.quad(D(a, r0, y), D(b, r0, y), D(b, r, y), D(a, r, y), [a * r, r0], [b * r, r0], [b * r, r], [a * r, r], 1); S.quad(D(a, r, y), D(b, r, y), D(b, r, below), D(a, r, below), [a * r, 0], [b * r, 0], [b * r, 0.5], [a * r, 0.5], 0.8); }
    /* a line of the writing along each step's edge: which of them are dry is what the hour is */
    if (i) W.strip((s, w) => D(PI - s / r, r - 0.34 + w * 0.15, y + 0.03), 0, PI * r, 0.15, 0.3, 1.25, { step: 1.2 }); });
  /* the ring the tide covers: broken, lying round the court, its crest a hand under middle water */
  { const at = (s, r, d) => { const a = PI - s / 27; return F(Math.cos(a) * (27 + r), 215.05 - d, 2 - Math.sin(a) * (27 + r)); }; S.ink(0x8a8d82);
    S.sweep(at, 0.1 * 27, 3.04 * 27, 3.4, [[-1.6, 7, 0.5], [-1.6, 0.3, 0.7], [-1.3, 0], [1.3, 0], [1.6, 0.3], [1.6, 7, 0.8]], { jit: 0.3, fine: 2, skip: (s) => { const a = s / 27; return (a > 0.98 && a < 1.32) || (a > 2.2 && a < 2.36); }, each(i, a, b, jr, jd) { W.lane = 80; W.strip((s, w) => at(s, w * 0.72 + jr, jd - 0.04), a, b, 0.72, 0.5, 1.5, { step: 1.5 }); } }); }
  /* boulders at the rings' feet */
  const R = rng('greatgate:lake'), M = new Mesher(3712); for (const [u, d, r, h] of [[-50, 8, 4, 2.4], [54, 9, 5, 3], [-33, 4, 3, 1.4], [38, 1, 3.4, 1.6]]) { const p = F(u, 0, d); M.ink(0x9c8877, SURF.plaster, 0.2); mass(M, R, outline(R, p[0], p[2], r, r * 0.86, 9, 0.12), foot - 1, W0 + h, { bands: 3, wet: 216.4, foot: 1, rough: 0.5, cap: 0x59602f }); zone.circle(p[0], p[2], r, -1e9, W0 + h - 0.4); zone.floor(p[0], p[2], r * 0.7, r * 0.7, 0, W0 + h); }
  const stone = S.mesh('greatgate:a', gateStone('lake')), light = breathe(W.mesh('greatgate:a:script', 'lake', 1)); group.add(stone, light, M.mesh('greatgate:a:rock'), wayOnly(lake.old.levels[0].object, 'greatgate:a:way')); tell('a:outside', stone, light);
  /* what of it is solid: every slab, and every block of the rings, as an upright box of its own height; the hill in rounds */
  for (const [u, y, d, hu, hy, hd] of solid) { const p = F(u, 0, d); zone.box(p[0], p[2], hu, hd, F.yaw, y - hy, y + hy); }
  for (const [u, d, r, y] of [[0, 52, 24, 270], [-34, 50, 20, 250], [34, 50, 20, 250], [0, 74, 18, 245], [-52, 46, 14, 230], [52, 46, 14, 230], [-84, 46, 18, 250], [84, 46, 18, 250], [-80, 22, 12, 226], [80, 22, 12, 226]]) { const p = F(u, 0, d); zone.circle(p[0], p[2], r, -1e9, y); }
  { const c = F(0, 0, 2 - 12), f = zone.floor(c[0], c[2], 26, 13, F.yaw, (x, z) => { const r = Math.hypot(x, z + 12), s = steps.find((q) => r <= q[0]); return s ? s[1] : -50; }); void f; const p = F(0, 0, 9); zone.floor(p[0], p[2], 1.8, 8, F.yaw, LAKE.sill); }
}
/* B. Its outside mended: the block the door is in is old pale stonework, and some of its stones are another place's: long curved
   blocks with a sunk channel, still faintly lit, built in by whoever found them handy */
function mended(group, zone) {
  const V = VAULT, zf = V.face, half = 9.5, old = lake.old.levels[0].object, inBlock = (x, y, z) => x > 459.8 && x < 480.2 && z > 70.6 && z < 94 && y > 214.6 && y < 236;
  const keep = without(old, (x, y, z, s) => !inBlock(x, y, z) || z < 69 || (z > 84 && Math.floor(s) === SURF.plaster), 'greatgate:b:rock'); group.add(keep);
  const M = new Mesher(37122), S = new Stone(37123), W = new Script(), F = frame(470, zf, 0, -1), n = 4, da = 0.65, dd = 0.6, a0 = 5.4, spring = 6.6, sill = V.sill, y0 = 203.5, stone = [0xb9b5a4, 0xaeaa99, 0xc0bcab];
  const box = (u, y, d, hu, hy, hd, ink = 0, surf = SURF.ruin) => { const p = F(u, y, d); M.ink(stone[ink], surf, 0.12).box(p[0], p[1], p[2], hu, hy, hd, 0, 0.8); };
  M.surfAt = (v, s) => (s >= 14 && s < 16 ? s + 0.88 * clamp((219 - v.y) / 4, 0, 1) * (s < 15 ? 1 : 0.5) : s);
  /* its courses no longer meet: each lift of the wall was built by other hands, and stands a little in or out of the one under it */
  const lifts = [[y0, 220.4, 0.5, 1], [220.4, 226.2, 0.1, 0], [226.2, 231.4, -0.25, 2], [231.4, 233.4, -0.5, 1]];
  const headY = sill + spring + a0;
  for (const [a, b, out, ink] of lifts) for (const s of [-1, 1]) { const w = half + out, in0 = b <= headY + 0.5 || a < headY ? a0 + 1.5 : 0; box(s * (w + in0) / 2, (a + b) / 2, 7, (w - in0) / 2, (b - a) / 2, 8.6, ink); }
  box(0, (headY + 234.4) / 2 + 0.7, 8, a0 + 1.6, (234.4 - headY) / 2 - 0.7, 7.9, 0);
  /* the stone between the arch and the wall's own courses */
  for (let i = 0; i < 12; i++) { const t0 = PI * i / 12, t1 = PI * (i + 1) / 12, e = (t) => F(Math.cos(t) * a0, sill + spring + Math.sin(t) * a0, 0), v = (t) => F(Math.cos(t) * (a0 + 1.7), Math.min(235, sill + spring + Math.max(Math.sin(t) * 20, 0)), 0); M.ink(stone[0], SURF.ruin, 0.06); M.quad(v(t1), v(t0), e(t0), e(t1)); M.quad(v(t0), v(t1), e(t1), e(t0)); }
  for (const s of [-1, 1]) box(s * (a0 + 0.8), (y0 + sill + spring) / 2, 1.3, 0.8, (sill + spring - y0) / 2, 1.3, 0); box(0, (headY + 234) / 2 + 0.1, 5, a0 + 1.7, (234 - headY) / 2 - 0.1, 4.95, 0);
  /* the head of the wall, broken: some of its top course stands and some is gone */
  const R = rng('greatgate:mended'); for (let i = 0; i < 9; i++) { const u = -8 + i * 2, h = [1.6, 0.9, 0.3, 0, 0, 0.7, 1.9, 2.6, 1.4][i]; if (h) box(u, 233.6 + h / 2, 3 + R() * 1.5, 0.98, h / 2 + 0.3, 3, i % 3, SURF.block); }
  /* four orders of arches and the bronze leaves, as they were, in the pale stone */
  portal(M, null, { at: [470, sill, zf], yaw: 0, a0, spring, n, da, dd, half: a0 + 1.6, top: 234, stone, surf: SURF.ruin, leaf: 0x3f7a69, leafSurf: SURF.plain, band: 0x16201f, bands: [0.12, 0.42, 0.72, 1.0], bandH: 0.28, ringY: 3.2, ringR: 0.55 });
  for (let i = 0; i < 5; i++) { const y = V.way + (sill - V.way) * (i + 1) / 5; box(0, (V.way + y) / 2 - 0.5, -4.5 + i * 0.9 + 3, 7.2 - i * 0.15, (y - V.way) / 2 + 0.5, 3, i % 3, SURF.block); }
  { const p = F(0, 0, 1.2); M.ink(stone[1], SURF.block, 0.1).box(p[0], sill - 0.2, p[2], a0, 0.2, 1.3, 0, 0.9); }
  /* the gate's own stones: `c`: where the middle of the ring they were cut for would be, and how far round it they come from */
  const piece = (u, y, turn, len, d0, str, R0 = 27) => { const w = 2.2, c = Math.cos(turn), s = Math.sin(turn), at = (q, r, d) => { const a = (q - len / 2) / R0, x = Math.sin(a) * (R0 + r), v = Math.cos(a) * (R0 + r) - R0; return F(u + x * c - v * s, y + x * s + v * c, d0 + d); };
    S.ink(0xd0ccba); S.sweep(at, 0, len, 3.4, [[-w / 2, 3, 0.6], [-w / 2, 0.15, 0.7], [-w / 2 + 0.2, 0], [-0.62, 0], [-0.55, 0.28, 0.6], [0.55, 0.28, 0.7], [0.62, 0, 0.7], [w / 2 - 0.2, 0], [w / 2, 0.15], [w / 2, 3, 0.9]], { jit: 0.12, fine: 2 });
    W.strip((q, k) => at(q, k * 0.5, 0.24), 0, len, 0.5, 0.42, str, { step: 1 }); for (const e of [-0.84, 0.84]) W.strip((q, k) => at(q, e + k * 0.035, -0.03), 0, len, 0.035, 0, str * 0.8, { step: 1 }); };
  /* one over the door for a lintel, cut for a far greater round than the door's; a jamb; a corner; one laid on its side low in the wall; one upside down */
  piece(-0.6, 230.6, 0.05, 15.5, -0.75, 0.8, 34); piece(-8.4, 221.2, PI / 2 + 0.06, 9.4, -0.95, 0.6); piece(8.3, 224.6, -PI / 2 + 0.03, 7, -0.7, 0.45); piece(8.2, 217.4, 0.02, 4.4, -0.9, 0.7); piece(-7.8, 228.4, PI + 0.1, 5, -0.55, 0.35);
  /* and one that was never lifted: it lies in the shallows by the way, half of it dry when the lake is low */
  { const Q = frame(459, 66, 0.35, -1), at = (q, r, d) => { const a = (q - 5) / 20, x = Math.sin(a) * (20 + r), v = Math.cos(a) * (20 + r) - 20; return Q(x, 215.5 - d + x * 0.17, -v); }; S.ink(0xc6c2b0); S.sweep(at, 0, 11, 3.6, [[-1.3, 6, 0.5], [-1.3, 0.2, 0.7], [-1.1, 0], [1.1, 0], [1.3, 0.2], [1.3, 6, 0.8]], { jit: 0.2, fine: 2 }); W.strip((q, k) => at(q, k * 0.62, -0.05), 0, 11, 0.62, 0.45, 0.9, { step: 1 }); }
  const st = S.mesh('greatgate:b:stones', gateStone('lake')), li = breathe(W.mesh('greatgate:b:script', 'lake', 1)); group.add(M.mesh('greatgate:b:wall'), st, li); tell('b:outside', st, li);
}

/* ------------------------------------------------------------------ within */
const hall = { k: null, a: null, b: null, on: null };
/* a ring of each gate has gone dead, and the light is strongest at the slit: nobody has opened it for an age */
/* how strong the writing is and how thick it lies, room by room: A has it everywhere, thicker further down; in B it is found */
const MUCH = {
  a: { way: 0.7, top: 0.55, mid: 0.7, low: 0.85, floor: 0.85, giant: 0.7, bridge: 0.7, pillars: 0.8, gallery: 0.7, well: 1.0, deep: 1.05 },
  b: { way: 0, top: 0, mid: 0.16, low: 0.38, floor: 0.9, giant: 0, bridge: 0, pillars: 0.6, gallery: 0.2, well: 0.85, deep: 1.1 },
};
const inPit = (x, z) => x > PIT.x0 && x < PIT.x1 && Math.abs(z - PIT.z) < PIT.hz;
const PIT = { x0: 38, x1: 64, z: 25, hz: 17.5 };
/* a line on the hall's floor, broken wherever the floor is not */
const onFloor = (W, at, s0, s1, hw, size, str) => { const n = Math.ceil((s1 - s0) / 1.2); let from = null; const ok = (s) => { const P = at(s, 0); return ground(P[0], P[2]) === T.FLOOR && Math.hypot(P[0], P[2]) < 63.6 && Math.hypot(P[0], P[2] + 17) > 11.5 && !(hall.making === 'b' && inPit(P[0], P[2])); };
  for (let i = 0; i <= n + 1; i++) { const s = s0 + (s1 - s0) * i / n, good = i <= n && ok(s); if (good && from === null) from = s; if (!good && from !== null) { const e = s0 + (s1 - s0) * (i - 1) / n; if (e - from > 2) W.lane3(at, from, e, hw, size, str, { step: 1.6 }); from = null; } } };
function writeHall(k, w) {
  const A = MUCH[w], parts = {}, done = (id, W) => { const m = W.mesh('greatgate:' + w + ':' + id, 'hall', 1); if (m) { k.group.add(m); (parts[id] = m); tell(w + ':' + id, m); } }, D = T.deep, dense = w === 'a';
  /* the stair under the lake: a line along both walls, and one over it further down */
  if (A.way) { const W = new Script(); for (const e of [-1, 1]) { W.lane3((s, q) => [e * (T.way.hw - 0.07), wayY(-150 + s) + 3.1 + q * 0.3, -150 + s], 0, 88, 0.3, 0.3, A.way, { step: 2 }); W.strip((s, q) => [e * (T.way.hw - 0.07), wayY(-112 + s) + 1.0 + q * 0.04, -112 + s], 0, 50, 0.04, 0, A.way, { step: 2 }); } done('way', W); }
  /* the round wall: the standing courses between its tiers, and between the arches lines that come down from one to the next, more of them each tier lower */
  { const W = new Script(), band = (i, hw, size, str) => { const [y0, y1, out] = T.bands[i], r = T.R - out - 0.08; if (str) W.lane3((s, q) => { const [x, z] = round(s / r, r); return [x, (y0 + y1) / 2 + q * hw, z]; }, 0, TAU * r, hw, size, str, { step: 2.2, gap: 0.2 }); };
    band(0, 0.62, 0.62, A.low); band(1, 0.6, 0.6, A.mid); band(2, 0.4, 0.4, A.top); band(3, 0.42, 0.42, A.top * 0.8);
    T.tiers.forEach((t, j) => { const str = [A.low, A.mid, A.mid * 0.8, A.top * 0.8][j]; if (!str || (w === 'b' && j > 1)) return; for (let i = 0; i < t.n; i++) { if (j === 1 && !dense && i % 2) continue; if (j > 1 && i % 2) continue; const a = (i + t.off + 0.5) * TAU / t.n, [x, z] = round(a, T.R - 0.1), tx = Math.cos(a), tz = Math.sin(a), hw = [0.55, 0.34, 0.26, 0.2][j]; W.lane3((s, q) => [x + tx * q * hw, t.y1 - s, z + tz * q * hw], 0.2, t.y1 - t.y0 - 0.1, hw, hw > 0.3 ? 0.5 : 0.4, str, { step: 6 }); } });
    done('wall', W); }
  /* the floor: every line on it goes to the last pool. Rounds about it, and spokes that come in from the wall with a jog in each */
  { const W = new Script(), y = T.FLOOR + 0.05, P = (a, r) => { const [x, z] = [D.x + r * Math.sin(a), D.z - r * Math.cos(a)]; return [x, y, z]; };
    for (const [r, hw] of [[25.4, 0.7], [34, 0.45], [47, 0.6]]) onFloor(W, (s, q) => P(s / r, r + q * hw), 0, TAU * r, hw, hw > 0.5 ? 0.6 : 0.45, A.floor);
    const n = dense ? 14 : 20; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, jog = 38 + (i * 7) % 9, b = a + (i % 2 ? 0.07 : -0.07); onFloor(W, (s, q) => { const r = 90 - s, c = r > jog ? a : b, p = P(c, r); return [p[0] + Math.cos(c) * q * 0.32, y, p[2] + Math.sin(c) * q * 0.32]; }, 0, 63.4, 0.32, 0.42, A.floor); onFloor(W, (s, q) => P(Math.min(a, b) + s / jog, jog + q * 0.32), 0, 0.07 * jog, 0.32, 0.42, A.floor); }
    done('floor', W); }
  /* the giant: round the robe at five heights and down it in lines, laid on it by how far out the marble comes there */
  if (A.giant) { const m = k.group.getObjectByName('vault:giant'); if (m) { const W = new Script(), p = m.geometry.attributes.position, NA = 48, NY = 56, out = new Float32Array(NA * NY), gx = T.giant.x, gz = T.giant.z;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + m.position.x - gx, y = p.getY(i) + m.position.y, z = p.getZ(i) + m.position.z - gz, r = Math.hypot(x, z), j = Math.floor(y - 4), a = Math.floor((Math.atan2(x, -z) / TAU + 1) % 1 * NA); if (j >= 0 && j < NY && r < 13) out[j * NA + a] = Math.max(out[j * NA + a], r); }
    const R = (a, y) => { const f = ((a / TAU) % 1 + 1) % 1 * NA, i = Math.floor(f), u = f - i, g = (j) => { const c = Math.max(0, Math.min(NY - 1, j)), v = out[c * NA + i % NA] || 8, q = out[c * NA + (i + 1) % NA] || v; return v + (q - v) * u; }, j = Math.floor(y - 4); let v = 0; for (let q = -4; q <= 4; q++) v += Math.max(g(j + q), g(j + q + 1), g(j + q - 1)) / 9; return v + 0.2; }, on = (a, y) => { const r = R(a, y); return [gx + Math.sin(a) * r, y, gz - Math.cos(a) * r]; };
    for (let i = 0; i < 10; i++) { const a = (i + 0.3) / 10 * TAU; W.lane3((s, q) => on(a + q * 0.035, 52 - s), 0, 46, 0.28, 0.42, A.giant, { step: 2 }); } done('giant', W); } }
  if (A.bridge) { const W = new Script(), B = T.bridge; for (const e of [-1, 1]) W.lane3((s, q) => [e * (B.hw + 0.32), B.y - 0.75 + q * 0.36, B.z0 + s], 0, B.z1 - B.z0, 0.36, 0.36, A.bridge, { step: 4 }); /* the quay's edge, and the coping under the first bell */ W.lane3((s, q) => [-10 + s, T.quay.y + 0.04, T.quay.z - 0.9 + q * 0.17], 0, 20, 0.17, 0.17, A.bridge, { step: 2 }); done('bridge', W); }
  /* the pillars: a collar round each, and a line up two sides */
  { const W = new Script(), Q = T.pillars, r = Q.r + 0.09; for (const x of Q.xs) for (const z of Q.zs) { W.lane3((s, q) => [x + Math.sin(s / r) * r, T.FLOOR + 2.6 + q * 0.32, z - Math.cos(s / r) * r], 0, TAU * r, 0.32, 0.32, A.pillars, { step: 0.4 }); for (const a of dense ? [0, PI] : [PI]) W.lane3((s, q) => [x + Math.sin(a + q * 0.2) * r, T.FLOOR + 0.6 + s, z - Math.cos(a + q * 0.2) * r], 0, 6, 0.2, 0.3, A.pillars, { step: 3 }); }
    for (const [x, e] of [[T.pass.x0, 1], [T.pass.x1, -1]]) W.lane3((s, q) => [x + e * 0.12, T.FLOOR + 1.7 + q * 0.3, 66 + s], 0, 10, 0.3, 0.3, A.pillars); done('pillars', W); }
  /* the well: eight lines from its foot to the lake's round, and a course of the writing at every storey */
  { const W = new Script(), Q = T.well, r = Q.r - 0.13, P = (a, y) => [Q.x + r * Math.sin(a), y, Q.z - r * Math.cos(a)], holes = [[PI / 2, 0.62, 0, 13.6], [PI, 0.62, 29, 37], [0, 0.72, 55, 67.6]], free = (a, y) => !holes.some(([c, h, lo, hi]) => Math.abs(((a - c + PI) % TAU + TAU) % TAU - PI) < h && y > lo && y < hi);
    const cut = (at, ok, s0, s1, hw, size, str) => { let from = null; const d = 0.7, n = Math.ceil((s1 - s0) / d); for (let i = 0; i <= n + 1; i++) { const s = Math.min(s1, s0 + i * d), g = i <= n && ok(s); if (g && from === null) from = s; if (!g && from !== null) { const e = Math.min(s1, s0 + (i - 1) * d); if (e - from > 0.8) W.lane3(at, from, e, hw, size, str, { step: 0.7 }); from = null; } } };
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, hw = i % 2 ? 0.42 : 0.24; cut((s, q) => P(a + q * hw / r, s), (s) => free(a, s), Q.low + 0.5, Q.top - 0.4, hw, 0.3, A.well); }
    for (const y of [9.4, 17.6, 24.8, 33.4, 41, 47.8, 54.2, 61.4]) cut((s, q) => P(s / r, y + q * 0.46), (s) => free(s / r, y), 0, TAU * r, 0.4, 0.34, A.well * 1.1);
    done('well', W); }
  if (A.gallery) { const W = new Script(), Q = T.gallery; for (const [x, e] of [[Q.x0, 1], [Q.x1, -1]]) W.lane3((s, q) => [x + e * 0.12, Q.y + 2.3 + q * 0.3, 67 + s], 0, 24, 0.3, 0.3, A.gallery); done('gallery', W); }
  /* the lowest floor: rounds and spokes about its middle; in A, rings on the wall about the last carving */
  { const W = new Script(), y = D.y + 0.05, P = (a, r) => [D.x + r * Math.sin(a), y, D.z - r * Math.cos(a)]; for (const [r, hw] of [[17.2, 0.55], [10.5, 0.4], [4, 0.4]]) W.lane3((s, q) => P(s / r, r + q * hw), 0, TAU * r, hw, 0.5, A.deep, { step: 1 }); for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; W.lane3((s, q) => { const r = 16.4 - s, p = P(a, r); return [p[0] + Math.cos(a) * q * 0.26, y, p[2] + Math.sin(a) * q * 0.26]; }, 0, i % 2 ? 5.2 : 11.4, 0.26, 0.4, A.deep, { step: 3 }); }
    if (w === 'a') { const c = PI / 2, r = D.r - 0.28, on = (u, v) => [D.x + r * Math.sin(c + u / r), v, D.z - r * Math.cos(c + u / r)]; for (const [R, hw] of [[7.2, 0.5], [9.6, 0.7], [12.6, 0.9]]) W.lane3((s, q) => { const a = PI - s / R; return on(Math.cos(a) * (R + q * hw), D.y + 5.4 + Math.sin(a) * (R + q * hw)); }, -0.35 * R, (PI + 0.35) * R, hw, 0.5, A.deep, { step: 1 }); }
    done('deep', W); }
  return parts;
}
/* B's gate: before the east wall of the last pool, standing up out of it through the hall's floor. The pool is opened that way, by a
   pit as deep as it is, and the carving is at the gate's foot, where its slit would be */
function gateBelow(k) {
  const D = T.deep, F = frame(45.6, D.y >= 0 ? 0 : PIT.z, -1, 0), B = D.y, group = k.group, Z = k.zone, was = {}, extra = [];
  const o = { cy: B + 6, glyph: 0.42, power: 1.25, z: 0.6, lit: 1.9, side: 1.5, fade: [1.2, 0.8, 0.45, 0.04], seed: 37125, wide: true,
    rings: [[5.6, 8.4, 1.4, 5, -0.75, PI + 0.75], [9.8, 13.2, 3, 6, -0.6, PI + 0.6], [14.8, 18.6, 5, 7, -0.4, PI + 0.4], [20.6, 25.4, 7.4, 8, -0.3, PI + 0.3, [[2.2, 2.34]]]],
    slabs: [[0.95, 4.6, 0, 9, B - 1, B + 63, 1], [0.95, 4.3, 0, 9, B - 1, B + 55, -1], [4.8, 7.2, 1, 8, B - 1, B + 38, 1], [4.6, 6.9, 1, 8, B - 1, B + 43, -1]],
    slit: { hw: 0.95, y0: B, y1: B + 21, deep: 8, shaft: true }, sign: { y: B + 26, r: 3 } };
  const { S, W, solid } = greatGate(F, o), hz = PIT.hz, z0 = PIT.z - hz, z1 = PIT.z + hz, xE = PIT.x1;
  const plain = (x, y, z) => [x, y, z]; plain.yaw = 0;
  /* the pit's floor and its two cheeks, and the wall behind; and a kerb round its top */
  S.ink(0x8a9089); const flat = (x0, x1, za, zb, y) => S.quad([x0, y, za], [x1, y, za], [x1, y, zb], [x0, y, zb], [x0, za], [x1, za], [x1, zb], [x0, zb], 0.8); flat(39, xE, z0, z1, B - 0.02);
  S.ink(0x6f7a75); for (const z of [z0, z1]) { for (let x = 39; x < xE; x += 5) S.quad([x, B, z], [Math.min(xE, x + 5), B, z], [Math.min(xE, x + 5), T.FLOOR, z], [x, T.FLOOR, z], [x, B], [x + 5, B], [x + 5, T.FLOOR], [x, T.FLOOR], 0.85); }
  S.ink(0x394242, 2); S.quad([xE, B, z0], [xE, B, z1], [xE, T.FLOOR, z1], [xE, T.FLOOR, z0], [z0, B], [z1, B], [z1, 4], [z0, 4], 0.7);
  S.ink(0x9aa198); for (const [z, s] of [[z0, -1], [z1, 1]]) S.block(plain, 38.6, 62, T.FLOOR - 0.6, T.FLOOR + 0.85, z - s * 0.2, z + s * 1.4);
  for (const z of [z0, z1]) { const e = z < PIT.z ? -1 : 1; S.ink(0xb2af9f).block(plain, 37.6, 41.4, B, T.FLOOR + 1.6, z - 1.1, z + 1.1); W.lane3((q, r) => [39.5 + r * 0.5, B + 0.6 + q, z - e * 1.14], 0, T.FLOOR - B, 0.5, 0.42, 1.0); W.lane3((q, r) => [37.56, B + 0.6 + q, z + r * 0.5], 0, T.FLOOR - B, 0.5, 0.42, 1.0); }
  const stone = S.mesh('greatgate:b:gate', gateStone('hall')), light = W.mesh('greatgate:b:gate-script', 'hall', 1); group.add(stone, light); extra.push(stone, light); tell('b:gate', stone, light);
  /* what stood where it stands: the pool's east wall and the hall's floor over the pit */
  const cut = (name, keep) => { const m = group.getObjectByName(name); if (!m) return; const n = without(m, keep, name + ':b'); n.onBeforeRender = m.onBeforeRender; group.add(n); extra.push(n); was[name] = m; };
  cut('vault:deep', (x, y, z) => !(x > 38.5 && Math.abs(z - PIT.z) < hz + 0.2 && y > B + 0.3 && Math.hypot(x - D.x, z - D.z) > D.r - 0.5)); cut('vault:floor', (x, y, z) => !(inPit(x, z) && Math.hypot(x - D.x, z - D.z) > D.r - 0.2 && y < T.FLOOR + 1));
  /* the hall's water is not over the pit while the pool is lower than it */
  const sheet = group.getObjectByName('vault:water'); if (sheet && sheet.material.fragmentShader.includes('uHole > 0.5 &&')) { sheet.material.uniforms.uPit = { value: 0 }; sheet.material.fragmentShader = 'uniform float uPit;\n' + sheet.material.fragmentShader.replace('if (uHole > 0.5 &&', () => `if (uPit > 0.5 && uHole > 0.5 && vOwn <= 0.0 && xz.x > 39.0 && abs(xz.y - ${PIT.z.toFixed(1)}) < ${hz.toFixed(1)}) discard;\n  if (uHole > 0.5 &&`); sheet.material.needsUpdate = true; }
  /* one may walk up to it */
  const g0 = Z.ground, items0 = Z.n; Z.ground = (x, z, ...r) => (hall.on === 'b' && inPit(x, z) && x < 46 ? B : g0(x, z, ...r));
  for (const [u, y, d, hu, hy, hd] of solid) { const p = F(u, 0, d); Z.box(p[0], p[2], hd, hu, 0, y - hy, y + hy); } for (const [z, s] of [[z0, -1], [z1, 1]]) Z.box(49, z + s * 0.35, 11, 0.4, 0, T.FLOOR - 1, T.FLOOR + 0.9);
  const mine = [], seen = new Set(); for (const a of Z.grid.values()) for (const it of a) if (it.id >= items0 && !seen.has(it)) { seen.add(it); mine.push(it); }
  return { show(on) { for (const m of extra) m.visible = on; for (const n in was) was[n].visible = !on; for (const it of mine) it.dead = !on; if (sheet && sheet.material.uniforms.uPit) sheet.material.uniforms.uPit.value = on ? 1 : 0; } };
}
function wearHall() {
  const w = draft(); if (w === hall.on || !hall.k) return; hall.making = w;
  if (w && !hall[w]) hall[w] = { parts: writeHall(hall.k, w), gate: w === 'b' ? gateBelow(hall.k) : null };
  hall.on = w; for (const q of ['a', 'b']) if (hall[q]) { for (const id in hall[q].parts) hall[q].parts[id].visible = q === w; if (hall[q].gate) hall[q].gate.show(q === w); }
}
export const GREATGATE = {
  id: 'greatgate',
  build(k) { hall.k = k; wearHall(); },
  strikes(bell) { const p = G.player.pos; BELL_U.uFrom.value.set(bell && bell.at ? bell.at.x : p.x, bell && bell.at ? bell.at.y : p.y, bell && bell.at ? bell.at.z : p.z); },
  ask() { wearHall(); },
  jumps({ seasoned, leaper, facing, S }) {
    const on = (w, into) => () => { seasoned(); leaper(200); S.c.glide = true; S.w.flags['vault_gate_' + w] = true; if (into !== undefined) S.w.tide = { in: into, at: -1e9 }; }, out = (w, into) => () => { on(w, into)(); S.w.flags.vault_deep = true; S.w.dead['vault:ice'] = true; };
    const D = T.deep, wake = { open: wear };
    return {
      'vault-gate-a': { name: 'Draft A: the gate is in the lake', what: 'a draft of two, to choose between: the rock in Ironhaven’s lake is water’s great gate, rings of carved stone going down into the water with its writing alight on them. You stand on the old paved way at low water. Walk to the slit and go in (E): the writing runs all through the Vault', hour: 17, zone: 'ironhaven', say: 'Walk up to it, and go in.', at: facing(457, 14, LAKE.x, LAKE.z), setup: on('a'), ...wake },
      'vault-gate-a-night': { name: 'Draft A: from the city’s bridge, by night', what: 'the same gate from the causeway into Ironhaven, half a kilometre off over the water, after dark', hour: 22.5, zone: 'ironhaven', say: 'Look east, over the water.', at: facing(3.6, 100, LAKE.x, LAKE.z), y: 218.7, setup: on('a'), ...wake },
      'vault-gate-a-hall': { name: 'Draft A: the hall', what: 'the first bell, in draft A. Strike it: the light runs out from it along every line of the writing as the water goes', hour: 12, zone: 'iron-vault', say: 'Strike the bell.', at: [2.4, -58.6, -2.35], y: 60, setup: on('a', true) },
      'vault-gate-b': { name: 'Draft B: the gate is at the bottom', what: 'a draft of two, to choose between: at the bottom of the last pool, the water gone. A great gate stands in the rock before you, up through the floor over your head, and the last carving is at its foot. The Vault was built over it', hour: 12, zone: 'iron-vault', say: 'Walk up to it, and look up.', at: [D.x - 14, D.z, -PI / 2], y: D.y, setup: out('b', false) },
      'vault-gate-b-outside': { name: 'Draft B: the outside', what: 'the Vault’s outside in draft B: old mended stonework, with a few stones of some greater thing built into it, still faintly lit', hour: 17, zone: 'ironhaven', say: 'Look at the stones round the door.', at: facing(465, 44, 470, 76), setup: on('b'), ...wake },
      'vault-gate-b-hall': { name: 'Draft B: the hall', what: 'the first bell, in draft B. Strike it: as the water goes, the head of something stands up out of it', hour: 12, zone: 'iron-vault', say: 'Strike the bell, and watch the far side.', at: [2.4, -58.6, -2.35], y: 60, setup: on('b', true) },
    };
  },
};
