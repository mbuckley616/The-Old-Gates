/* global THREE */
// The ring fort made a fold for the giant hare (Session 3808; docs/story/the-sitters.md, answer A: "Chase her on foot: shut gates,
// cut corners, corner her against the stone"). On its test links alone, as game/harehunt.js is, which is the chase itself: the
// fort (world/rath.js), its bank, its ditch and the land are as they were, and all of this is put by when the link is left.
//   the hurdles   woven, as tall as a man and higher than a loose hare leaps: round the crest of the bank, round the lip outside the
//                 ditch, and round a piece of open ground before the gap, the pen. So the ditch is a lane right round the fort with a
//                 mouth on each side of the causeway, and the only ways between pen, ditch and green are over the causeway.
//   the gates     five, each two leaves, open as you come: `pen`, over the causeway's outer end; `north` and `south`, across the ditch
//                 beside it; `green`, between the two standing stones; and `wall`, in the hurdles that run crookedly from the round
//                 house to the bank behind it. You open and shut them. Nothing shuts by itself.
//   the stone     old and upright at the bank's foot behind the round house: a lane four metres wide with a gate at one end.
//   the runs      where the hare goes: a net of places and the lanes between them (`NODES`, `LANES`), each clear of whatever stands there.
// Level ground for a tent, a fire and a pot, when somebody is to camp here: `TENT`, just outside the pen on the east.
// Every size and place is a first guess.
import { G } from '../game/ctx.js';
import { heightAt } from './land.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { RATH } from './rath.js';
import { glowMesh, glowMesher } from './glow.js';
import { damp, lerp, rng } from '../core/util.js';

const C = RATH, TAU = Math.PI * 2, TALL = 1.95, STEP = 2.3, SKIN = 0.1;
const pol = (r, a) => [C.x + r * Math.cos(a), C.z + r * Math.sin(a)];
const arc = (r, a0, a1) => { const n = Math.max(2, Math.round(Math.abs(a1 - a0) * r / STEP)); return Array.from({ length: n + 1 }, (_, i) => pol(r, lerp(a0, a1, i / n))); };
const IN = 18.5, OUT = 29.5, MOUTH = 0.42;
export const TENT = { x: -805, z: -311, r: 5 };
export const STONE = { x: -904.9, z: -319.0, yaw: 0.62, h: 2.3 };
/* each gate: its two posts; its leaves are hung on them and open to the side `open` points to (+1 or −1 of the line's normal) */
export const GATES = {
  pen: { a: [-860.9, -322.2], b: [-860.9, -317.8], open: 1 },
  north: { a: pol(22.8, -MOUTH), b: pol(27.2, -MOUTH), open: -1 },
  south: { a: pol(22.8, MOUTH), b: pol(27.2, MOUTH), open: 1 },
  green: { a: [-874.4, -322.2], b: [-874.4, -317.8], open: 1 },
  wall: { a: [-900.9, -315.2], b: [-903.5, -311.7], open: -1 },
};
const PEN = { n: [pol(OUT, -0.62), [-857.6, -340.2]], ng: [[-857.6, -340.2], [-850, -342.4]], n2: [[-850, -342.4], [-832, -343.5], [-815, -335], [-811, -319], [-815, -302.5], [-833, -298], [-850, -299]], sg: [[-850, -299], [-858.4, -301.1]], s: [[-858.4, -301.1], pol(OUT, 0.62)] };
const LINES = [
  arc(IN, 0.21, 2.2), arc(IN, 2.2, TAU - 0.21), arc(OUT, 0.15, TAU - 0.15),
  [pol(IN, 0.21), [-874.4, -316.4]], [pol(IN, -0.21), [-874.4, -323.6]], [[-874.4, -317.1], GATES.green.b], [[-874.4, -322.9], GATES.green.a],
  [pol(OUT, 0.15), GATES.pen.b], [pol(OUT, -0.15), GATES.pen.a],
  [pol(IN, MOUTH), GATES.south.a], [GATES.south.b, pol(OUT, MOUTH)], [pol(IN, -MOUTH), GATES.north.a], [GATES.north.b, pol(OUT, -MOUTH)],
  [[-899.3, -319.2], GATES.wall.a], [GATES.wall.b, pol(IN, 2.2)],
  PEN.n, PEN.n2, PEN.s,
];
/* two stretches of the pen that stand until the wind is woken, and lie flat after */
const WEAK = [PEN.ng, PEN.sg];

/* ---- the hare's runs. A lane: its two ends, what it goes by between them, the gate it goes through, and whether there is no
   room in it to go by somebody (`strait`). `far`: not until the pen is broken */
const d = 24.9;
export const NODES = {
  p0: [-854, -320], p1: [-846, -331], p2: [-830.5, -333], p3: [-818.5, -319], p4: [-828, -305], p5: [-848, -306.5], px: [-831.5, -319],
  c0: [-866.4, -320],
  n1: pol(d, -0.62), n2: pol(d, -1.2), n3: pol(d, -1.9), n4: pol(d, -2.55), w: pol(d, Math.PI), s4: pol(d, 2.55), s3: pol(d, 1.9), s2: pol(d, 1.2), s1: pol(d, 0.62),
  g0: [-878.3, -318.2], g1: [-884, -311.5], g2: [-895.5, -311], g3: [-894.6, -330.4], g4: [-885, -324.3], b0: [-902.7, -317.5], b1: [-900.9, -327.8],
  x1: [-855.5, -347], x2: pol(35, -0.95), x3: pol(35, -1.6), x4: pol(35, -2.3), m1: [-942, -339], m2: [-968, -336], m3: [-985, -318], m4: [-968, -303.5], m5: [-944, -306.5], m6: [-929.6, -309.6], y4: pol(35, 2.3), y3: pol(35, 1.6), y2: pol(34.6, 0.95), y1: [-854.5, -294.5],
};
export const LANES = [
  ['p0', 'p1'], ['p1', 'p2'], ['p2', 'p3'], ['p3', 'p4'], ['p4', 'p5'], ['p5', 'p0'], ['p2', 'px'], ['px', 'p4'],
  ['p0', 'c0', { gate: 'pen', strait: true }], ['c0', 'n1', { gate: 'north', strait: true, by: [pol(d, -0.3)] }], ['c0', 's1', { gate: 'south', strait: true, by: [pol(d, 0.3)] }], ['c0', 'g0', { gate: 'green', strait: true, by: [[-874.4, -320]] }],
  ['n1', 'n2'], ['n2', 'n3'], ['n3', 'n4'], ['n4', 'w'], ['w', 's4'], ['s4', 's3'], ['s3', 's2'], ['s2', 's1'],
  ['g0', 'g1'], ['g1', 'g2'], ['g0', 'g4', { by: [[-878.6, -322.8], [-880.8, -324.6]] }], ['g4', 'g3', { by: [[-890.3, -326.6]] }], ['g3', 'b1', { strait: true }], ['b1', 'b0', { strait: true, by: [[-902.4, -323]] }], ['b0', 'g2', { gate: 'wall', strait: true, by: [[-902.2, -313.4], [-900.2, -310.6]] }],
  ['p1', 'x1', { far: true, by: [[-853.4, -340.5]] }], ['x1', 'x2', { far: true }], ['x2', 'x3', { far: true }], ['x3', 'x4', { far: true }], ['x4', 'm1', { far: true }], ['m1', 'm2', { far: true }], ['m2', 'm3', { far: true }], ['m3', 'm4', { far: true }], ['m4', 'm5', { far: true }], ['m5', 'm6', { far: true }], ['m5', 'm1', { far: true, by: [[-942, -322]] }], ['m6', 'y4', { far: true }], ['y4', 'y3', { far: true }], ['y3', 'y2', { far: true }], ['y2', 'y1', { far: true }], ['y1', 'p5', { far: true, by: [[-853.6, -300.5]] }],
].map(([a, b, o]) => ({ a, b, gate: null, strait: false, far: false, by: [], ...o }));

let made = null;
export const Fort = {
  gates: {}, broken: false, get on() { return !!made && made.on; },
  open(id) { return this.gates[id].open; },
  /* a gate pushed to, or back. Not onto somebody: `who` is a list of places that must be clear of its line */
  push(id, who = []) {
    const g = this.gates[id], T = GATES[id], dx = T.b[0] - T.a[0], dz = T.b[1] - T.a[1], L = Math.hypot(dx, dz);
    if (g.open) for (const q of who) { const s = ((q.x - T.a[0]) * dx + (q.z - T.a[1]) * dz) / L, o = Math.abs((q.x - T.a[0]) * dz - (q.z - T.a[1]) * dx) / L; if (s > -0.5 && s < L + 0.5 && o < q.r) return false; }
    g.open = !g.open; this.bar(g); return true;
  },
  set(id, open) { const g = this.gates[id]; g.open = open; this.bar(g); g.k = open ? 1 : 0; this.pose(g); },
  /* what of a gate is in the way: its line when it is shut, its two leaves folded back when it is open */
  bar(g) { g.solid.dead = g.open; for (const b of g.back) b.dead = !g.open; },
  pose(g) { for (const [m, yaw, swing] of g.leaves) m.rotation.y = yaw + swing * g.k; },
  tick(dt) { for (const id in this.gates) { const g = this.gates[id], to = g.open ? 1 : 0; if (g.k === to) continue; g.k = damp(g.k, to, this.broken ? 16 : 8, dt); if (Math.abs(g.k - to) < 0.004) g.k = to; this.pose(g); } if (made) for (const w of made.weak) if (this.broken && w.k < 1) { w.k = Math.min(1, w.k + dt * 2.2); w.m.quaternion.setFromAxisAngle(w.axis, w.k * w.k * 1.5); } },
  /* the wind is woken: every gate stands open and two stretches of the pen are down */
  burst() { this.broken = true; for (const id in this.gates) { const g = this.gates[id]; g.open = true; this.bar(g); } for (const w of made.weak) for (const s of w.solid) s.dead = true; },
  /* there as the link has it, or put by */
  show(on, shut = []) {
    if (!on && !made) return; if (on && !made) { if (G.region !== 'vale') return; made = build(this); }
    if (made.on === on && !on) return; made.on = on; made.g.visible = on; this.broken = false; for (const s of made.solid) s.dead = !on;
    for (const w of made.weak) { w.k = 0; w.m.quaternion.identity(); for (const s of w.solid) s.dead = !on; }
    for (const id in GATES) { this.set(id, !shut.includes(id)); if (!on) for (const b of [this.gates[id].solid, ...this.gates[id].back]) b.dead = true; }
    made.lit.visible = false;
  },
  wake() { made.lit.visible = true; },
};

function build(F) {
  const root = new THREE.Group(), Z = Zones.vale, M = new Mesher(38081), R = rng('harefort'), solid = [], H = heightAt; root.name = 'harefort';
  const ROD = [0x6e5a40, 0x7d6849, 0x5c4a35, 0x876f4c], POST = 0x4b3b2b;
  /* a rod from one place to another, square, `r` its half thickness */
  const rod = (m, a, b, r, dx = 0, dz = 0) => { const L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / L * r, nz = (b[0] - a[0]) / L * r, A = (p, s, v) => [p[0] + dx + nx * s, p[1] + v * r, p[2] + dz + nz * s];
    m.quad(A(a, 1, -1), A(b, 1, -1), A(b, 1, 1), A(a, 1, 1)); m.quad(A(b, -1, -1), A(a, -1, -1), A(a, -1, 1), A(b, -1, 1)); m.quad(A(a, 1, 1), A(b, 1, 1), A(b, -1, 1), A(a, -1, 1)); };
  /* one hurdle between two uprights: rods woven in and out of three stakes, the ends of them standing proud. `ya`, `yb`: the ground at each end */
  const panel = (m, a, b, ya, yb, topA = ya + TALL, topB = yb + TALL) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L, at = (t, y) => [a[0] + dx * t, y, a[1] + dz * t], n = 11;
    for (const t of [0.03, 0.35, 0.67, 0.97]) { const lo = lerp(ya, yb, t) - 0.25, hi = lerp(topA, topB, t) + R.range(0.02, 0.16), [x, , z] = at(t, 0); m.ink(POST, SURF.wood, 0.12).box(x, (lo + hi) / 2, z, 0.035, (hi - lo) / 2, 0.035, R.range(0, 1), 0.85); }
    for (let i = 0; i < n; i++) { const v = (i + 0.6) / n, s = i % 2 ? 1 : -1; m.ink(R.pick(ROD), SURF.wood, 0.14); let p = null; for (const [t, o] of [[0, 0], [0.19, s], [0.51, -s], [0.83, s], [1, 0]]) { const q = at(t, lerp(lerp(ya, topA, v), lerp(yb, topB, v), t) + R.range(-0.012, 0.012)); q[0] += nx * o * 0.045; q[2] += nz * o * 0.045; if (p) rod(m, p, q, TALL / n * 0.36); p = q; } }
  };
  const run = (m, pts, list, ox = 0, oz = 0) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / STEP)), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
    for (let k = 0; k < n; k++) { const p = [lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)], q = [lerp(a[0], b[0], (k + 1) / n), lerp(a[1], b[1], (k + 1) / n)], ya = H(p[0], p[1]), yb = H(q[0], q[1]); panel(m, [p[0] - ox, p[1] - oz], [q[0] - ox, q[1] - oz], ya, yb); list.push(Z.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, L / n / 2 + 0.05, SKIN, yaw, Math.min(ya, yb) - 1, Math.max(ya, yb) + TALL)); } } };
  for (const l of LINES) run(M, l, solid);
  /* the two that will go over: each a mesh of its own, laid down about its foot, outward */
  const weak = WEAK.map((l) => { const m = new Mesher(38082), s = [], [a, b] = l, y = (H(...a) + H(...b)) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]); const inner = new THREE.Group(), g = new THREE.Group(), mm = new Mesher(38083); run(mm, l, s); const me = mm.mesh('harefort:weak'); me.position.set(-a[0], -y, -a[1]); inner.add(me); g.add(inner); g.position.set(a[0], y, a[1]); root.add(g);
    let axis = new THREE.Vector3((b[0] - a[0]) / L, 0, (b[1] - a[1]) / L); const out = (a[0] + axis.z - C.x) ** 2 + 0; void out; void m; if ((a[1] < C.z) === (axis.x > 0)) axis = axis.negate(); return { m: inner, axis, solid: s, k: 0 }; });
  /* the gates: stout posts, and a leaf on each */
  for (const id in GATES) {
    const T = GATES[id], dx = T.b[0] - T.a[0], dz = T.b[1] - T.a[1], L = Math.hypot(dx, dz), ya = H(...T.a), yb = H(...T.b), ym = H((T.a[0] + T.b[0]) / 2, (T.a[1] + T.b[1]) / 2), leaves = [], back = [], yaw = Math.atan2(-dz, dx);
    for (const [p, y] of [[T.a, ya], [T.b, yb]]) { M.ink(POST, SURF.wood, 0.1).box(p[0], y + TALL / 2, p[1], 0.11, TALL / 2 + 0.3, 0.11, yaw, 0.85); solid.push(Z.box(p[0], p[1], 0.11, 0.11, yaw, y - 1, y + TALL + 0.3)); }
    for (const s of [0, 1]) { const m = new Mesher(38084 + s), w = L / 2 - 0.12, y = s ? yb : ya, foot = Math.min(ym - y, 0.4) + 0.08; panel(m, [0, 0], [w, 0], 0.08, foot, TALL, TALL); m.ink(POST, SURF.wood, 0.1); rod(m, [0, 0.25, 0.07], [w, TALL - 0.2, 0.07], 0.045); const me = m.mesh('harefort:gate:' + id); const h = new THREE.Group(); h.add(me); h.position.set((s ? T.b : T.a)[0], y, (s ? T.b : T.a)[1]); root.add(h); const y0 = s ? yaw + Math.PI : yaw, sw = (s ? -1 : 1) * -T.open * 1.75, c = Math.cos(y0 + sw), q = -Math.sin(y0 + sw), P0 = s ? T.b : T.a; leaves.push([h, y0, sw]); back.push(Z.box(P0[0] + c * w / 2, P0[1] + q * w / 2, w / 2, SKIN, y0 + sw, y - 0.5, y + TALL)); }
    F.gates[id] = { leaves, back, open: true, k: 1, solid: Z.box((T.a[0] + T.b[0]) / 2, (T.a[1] + T.b[1]) / 2, L / 2, SKIN, yaw, Math.min(ya, yb, ym) - 1, Math.max(ya, yb) + TALL) };
  }
  /* the stone, leaning a little, its foot packed; and what is cut in it, dark until it is woken */
  const y = H(STONE.x, STONE.z) - 0.1, lit = glowMesher(38086), fr = (m) => { m.m.makeRotationY(STONE.yaw); m.m.multiply(new THREE.Matrix4().makeRotationZ(-0.07)); m.m.setPosition(STONE.x, y, STONE.z); return m; };
  fr(M).ink(0x7a7468, SURF.block, 0.1).box(0, STONE.h / 2, 0, 0.27, STONE.h / 2 + 0.2, 0.62, 0, 0.75).box(0, STONE.h + 0.16, 0.05, 0.2, 0.16, 0.42, 0, 0.7).ink(0x4c5a30, SURF.thatch, 0.12).box(-0.02, 0.5, -0.05, 0.285, 0.55, 0.6, 0, 0.85); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; M.at(STONE.x + Math.cos(a) * 0.55, y + 0.12, STONE.z + Math.sin(a) * 0.95, a).ink(0x5f5b52, SURF.ruin, 0.14).box(0, 0, 0, 0.2, 0.16, 0.24, 0, 0.8); }
  /* a line of light or of shadow along the stone's face, 6 mm off it: the spirals, and the long stroke of the wind under them */
  const cut = (m, pts, w, o) => { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nz = -(b[1] - a[1]) / L * w, ny = (b[0] - a[0]) / L * w, X = (v) => 0.27 * (1 - 0.1 * v / STONE.h) + o; m.quad([X(a[1]), a[1] - ny, a[0] - nz], [X(a[1]), a[1] + ny, a[0] + nz], [X(b[1]), b[1] + ny, b[0] + nz], [X(b[1]), b[1] - ny, b[0] - nz]); m.quad([X(b[1]), b[1] - ny, b[0] - nz], [X(b[1]), b[1] + ny, b[0] + nz], [X(a[1]), a[1] + ny, a[0] + nz], [X(a[1]), a[1] - ny, a[0] - nz]); } };
  const curl = (z, v, r, turns, way, a0) => Array.from({ length: turns * 14 + 1 }, (_, i) => { const k = i / (turns * 14), a = a0 + way * k * turns * TAU; return [z + Math.cos(a) * r * (0.12 + 0.88 * k), v + Math.sin(a) * r * (0.12 + 0.88 * k)]; });
  const signs = [curl(0.13, 1.72, 0.24, 3, 1, 0), curl(-0.2, 1.3, 0.2, 2.5, -1, 1), curl(0.16, 0.98, 0.17, 2, 1, 2), ...[0.62, 0.52].map((v) => Array.from({ length: 15 }, (_, i) => [-0.4 + i * 0.057, v + Math.sin(i * 0.9) * 0.035]))];
  fr(M).ink(0x2e2b26, SURF.plain, 0); fr(lit).glow(1.5); for (const g of signs) { cut(M, g, 0.02, 0.022); cut(lit, g, 0.017, 0.03); }
  solid.push(Z.box(STONE.x, STONE.z, 0.32, 0.66, STONE.yaw, y - 1, y + STONE.h));
  const L = glowMesh(lit, 'harefort:lit'); root.add(M.mesh('harefort:hurdles'), L); G.scene.add(root);
  return { g: root, solid, weak, lit: L };
}
