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
import { rng } from '../core/util.js';
import { T, ground, wayY, at as round } from './ironhaven-vault-plan.js';
import { frame, Stone, Script, gateStone, LAKE_U, BELL_U } from './ironhaven-greatgate-stone.js';
import { greatGate, without } from './ironhaven-greatgate-build.js';

const PI = Math.PI, TAU = PI * 2;
export const draft = () => (flag('vault_gate_a') ? 'a' : flag('vault_gate_b') ? 'b' : null);
export const COST = {};   /* what each part came to, for the page: metres of writing, triangles */
const tell = (id, ...ms) => { COST[id] = { metres: ms.reduce((s, m) => s + ((m && m.userData.metres) || 0), 0), tris: ms.reduce((s, m) => s + ((m && m.userData.tris) || 0), 0), draws: ms.filter(Boolean).length }; };

/* ------------------------------------------------------------------ out in the lake */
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
    const D = T.deep, wake = null; void wake;
    return {
      'vault-gate-a-hall': { name: 'Draft A: the hall', what: 'the first bell, in draft A. Strike it: the light runs out from it along every line of the writing as the water goes', hour: 12, zone: 'iron-vault', say: 'Strike the bell.', at: [2.4, -58.6, -2.35], y: 60, setup: on('a', true) },
      'vault-gate-b': { name: 'Draft B: the gate is at the bottom', what: 'a draft of two, to choose between: at the bottom of the last pool, the water gone. A great gate stands in the rock before you, up through the floor over your head, and the last carving is at its foot. The Vault was built over it', hour: 12, zone: 'iron-vault', say: 'Walk up to it, and look up.', at: [D.x - 14, D.z, -PI / 2], y: D.y, setup: out('b', false) },
      'vault-gate-b-hall': { name: 'Draft B: the hall', what: 'the first bell, in draft B. Strike it: as the water goes, the head of something stands up out of it', hour: 12, zone: 'iron-vault', say: 'Strike the bell, and watch the far side.', at: [2.4, -58.6, -2.35], y: 60, setup: on('b', true) },
    };
  },
};
