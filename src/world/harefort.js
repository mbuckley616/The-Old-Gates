/* global THREE */
// The ring fort made a maze for the giant hare (Session 3808; docs/story/the-sitters.md, answer A: "Chase her on foot: shut gates, cut corners,
// corner her against the stone"; and Session 3827, Michael, 27 Dec 2026: "Mechanically, the challenge works well. If anything, it could be a more elaborate maze").
// On its test links alone, as game/harehunt.js is, which is the chase itself: the fort (world/rath.js), its bank, its ditch and the land are as they were,
// and all of this is put by when the link is left. Two hands made it.
//   the farmers'   woven hurdles, as tall as a man: round the bank, round the lip outside the ditch, and round open ground before the gap, the pen. Their gates are
//                  two leaves each, opened and shut by hand (`GATES`): `pen` over the causeway's outer end; `north` and `south` across the ditch's two mouths; `green`
//                  between the standing stones; `wall` and `foot` either side of the ground behind the round house; `outer` across one mouth of the outer lane;
//                  `horn` at the neck of the horn.
//   the old        what whoever set the stone set round it: a lane outside the fort, right round it from the pen to the pen again, and off it the horn, a neck and
//                  a ring of stones that go nowhere. Its walls are low and thick, of the gates' own stone, with uprights in them. You can climb one and stand on it;
//                  she could, and with the post on her back she will not. Half walls stand out into the lane from either side, which she must go round and you need not.
//                  Their signs are lit as she goes by (fx/harelight.js).
//   the turning    two pairs of standing slabs, `A` and `B` (`TURNS`): as one of a pair goes down into the ground the other comes up out of it. `A` shuts the outer lane
//   stones         and opens a way out of it into the ditch; `B` shuts the ditch and opens a way out of it, over the bank, to the ground behind the round house.
//   to see from    the bank's top north and south of the gap, inside the hurdles; and any of the old walls.
//   the stone      at the bank's foot behind the round house. Three ways in: `wall`, `foot`, and over the bank by `B`.
//   the runs       where the hare goes: a net of places and the lanes between them (`NODES`, `LANES`), each clear of whatever stands there.
// Level ground for a tent, a fire and a pot, when somebody is to camp here: `TENT`, just outside the pen on the east.
// Every size and place is a first guess.
import { G } from '../game/ctx.js';
import { heightAt } from './land.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { RATH } from './rath.js';
import { glowMesh, glowMesher } from './glow.js';
import { answering, AWAKE } from '../fx/harelight.js';
import { clamp, damp, lerp, rng } from '../core/util.js';

const C = RATH, TAU = Math.PI * 2, TALL = 1.95, STEP = 2.3, SKIN = 0.1;
const pol = (r, a) => [C.x + r * Math.cos(a), C.z + r * Math.sin(a)];
const arc = (r, a0, a1) => { const n = Math.max(2, Math.round(Math.abs(a1 - a0) * r / STEP)); return Array.from({ length: n + 1 }, (_, i) => pol(r, lerp(a0, a1, i / n))); };
const IN = 18.5, LOW = 20.2, OUT = 29.5, FAR = 36.4, MOUTH = 0.42, WAY = 0.72, HORN = 3.449;
export const TENT = { x: -805, z: -311, r: 5 };
export const STONE = { x: -905.4, z: -317.6, yaw: 0.35, h: 2.3 };
/* each gate: its two posts; its leaves are hung on them and open to the side `open` points to (+1 or −1 of the line's normal) */
export const GATES = {
  pen: { a: [-860.9, -322.2], b: [-860.9, -317.8], open: 1 },
  north: { a: pol(22.8, -MOUTH), b: pol(27.2, -MOUTH), open: -1 },
  south: { a: pol(22.8, MOUTH), b: pol(27.2, MOUTH), open: 1 },
  green: { a: [-874.4, -322.2], b: [-874.4, -317.8], open: 1 },
  wall: { a: [-900.9, -315.2], b: [-903.5, -311.7], open: -1 },
  foot: { a: [-900.3, -326.3], b: [-904.4, -327.2], open: 1 },
  outer: { a: pol(31.0, -WAY), b: pol(35.2, -WAY), open: -1 },
  horn: { a: pol(FAR, HORN - 0.058), b: pol(FAR, HORN + 0.058), open: -1 },
};
/* the pairs of turning stones: the first of each stands down as you come and the second up. Each: its two ends, and whether it is up */
export const TURNS = {
  A1: { pair: 'A', a: pol(30.0, 2.05), b: pol(35.9, 2.05), up: false }, A2: { pair: 'A', a: pol(OUT, 2.68), b: pol(OUT, 2.83), up: true },
  B1: { pair: 'B', a: pol(22.4, 3.46), b: pol(27.6, 3.46), up: false }, B2: { pair: 'B', a: pol(IN, 3.1), b: pol(IN, 3.33), up: true },
};
const PEN = { n: [pol(FAR, -WAY), [-857.5, -345]], ng: [[-857.5, -345], [-850, -344.3]], n2: [[-850, -344.3], [-832, -343.5], [-815, -335], [-811, -319], [-815, -302.5], [-833, -298], [-850, -297]], sg: [[-850, -297], [-857.5, -296]], s: [[-857.5, -296], pol(FAR, WAY)] };
const LINES = [
  arc(IN, 0.21, 0.32), [pol(IN, 0.32), pol(LOW, 0.32)], arc(LOW, 0.32, 1.85), [pol(LOW, 1.85), pol(IN, 1.85)], arc(IN, 1.85, 3.1), arc(IN, 3.33, 4.5), [pol(IN, 4.5), pol(LOW, 4.5)], arc(LOW, 4.5, TAU - 0.32), [pol(LOW, -0.32), pol(IN, -0.32)], arc(IN, -0.32, -0.21),
  arc(OUT, 0.15, 2.68), arc(OUT, 2.83, TAU - 0.15),
  [pol(IN, 0.21), [-874.4, -316.4]], [pol(IN, -0.21), [-874.4, -323.6]], [[-874.4, -317.1], GATES.green.b], [[-874.4, -322.9], GATES.green.a],
  [pol(OUT, 0.15), GATES.pen.b], [pol(OUT, -0.15), GATES.pen.a],
  [pol(LOW, MOUTH), GATES.south.a], [GATES.south.b, pol(OUT, MOUTH)], [pol(LOW, -MOUTH), GATES.north.a], [GATES.north.b, pol(OUT, -MOUTH)],
  [[-899.3, -319.2], GATES.wall.a], [GATES.wall.b, pol(IN, 2.2)], [[-899.1, -326.0], GATES.foot.a], [GATES.foot.b, pol(IN, 3.56)],
  [pol(OUT, -WAY), GATES.outer.a], [GATES.outer.b, pol(FAR, -WAY)],
  PEN.n, PEN.n2, PEN.s,
];
/* two stretches of the pen that stand until the wind is woken, and lie flat after */
const WEAK = [PEN.ng, PEN.sg];
/* the old walls, each a line of low thick blocks; and the uprights, [x, z, how tall]. The half walls stand out from one side of the lane and stop short of the other */
const HRN = { x: -949, z: -331, r: 6.6, w: 3.1 };
const ring = (a) => [HRN.x + HRN.r * Math.cos(a), HRN.z + HRN.r * Math.sin(a)], neck = Math.asin(HRN.w / HRN.r), jut = (r0, r1, a) => [pol(r0, a), pol(r1, a)];
const HALF = [[30.1, 33.0, 1.05], [36.0, 32.9, 1.48], [30.1, 33.1, 2.42], [36.0, 32.9, 4.02], [30.1, 33.1, 4.42], [36.0, 32.9, 4.86], [30.1, 33.0, 5.26]];
const OLD = [arc(FAR, WAY, HORN - 0.075), arc(FAR, HORN + 0.075, TAU - WAY), [pol(FAR, HORN + 0.085), [HRN.x + HRN.r * Math.cos(neck), HRN.z - HRN.w]], [pol(FAR, HORN - 0.085), [HRN.x + HRN.r * Math.cos(neck), HRN.z + HRN.w]],
  ...[[neck, 2.7], [TAU - 2.7, TAU - neck]].map(([a, b]) => Array.from({ length: 6 }, (_, i) => ring(lerp(a, b, i / 5)))), ...HALF.map((q) => jut(...q))];
const UPRIGHTS = [...HALF.map(([, r, a]) => [...pol(r, a), 2.7]), ...[0.76, 1.27, 1.8, 2.24, 2.9, 3.33, 3.57, 3.95, 4.5, 5.0, 5.5].map((a, i) => [...pol(FAR, a), 2.5 + (i % 3) * 0.45]), ...[0.62, 1.25, 1.95, 2.62, 3.66, 4.33, 5.03, 5.66].map((a, i) => [...ring(a), 3.0 + (i % 2) * 0.5])];
const WALL = 1.1, THICK = 0.46;

/* ---- the hare's runs. A lane: its two ends, what it goes by between them, the gate or the turning stones it goes through, and whether there is no
   room in it to go by somebody (`strait`). `far`: not until the wind is woken */
const d = 24.9, o = 33;
export const NODES = {
  p0: [-854, -320], p1: [-847, -333], p2: [-830.5, -333], p3: [-818.5, -319], p4: [-828, -305], p5: [-848, -306.5], px: [-831.5, -319],
  c0: [-866.4, -320],
  n1: pol(d, -0.62), n2: pol(d, -1.2), n3: pol(d, -1.9), n4: pol(d, -2.5), w: pol(d, 3.16), s4: pol(d, 2.755), s3: pol(d, 1.95), s2: pol(d, 1.2), s1: pol(d, 0.62),
  g0: [-878.3, -318.2], g1: [-884, -311.5], g2: [-895.5, -311], g3: [-894.6, -330.4], g4: [-885, -324.3], b0: [-902.7, -319.4], b1: [-901.8, -329.6],
  o1: pol(o, 0.8), o2: pol(o, 1.25), o3: pol(o, 1.78), o4: pol(o, 2.24), o5: pol(o, 2.755), o6: pol(o, 3.12), o7: pol(o, HORN), o8: pol(o, 3.8), o9: pol(o, 4.22), oa: pol(o, 4.64), ob: pol(o, 5.06), oc: pol(o, 5.45),
  h1: [-932, -331], h2: [-949, -331],
  m1: [-961, -332], m2: [-973, -326], m3: [-982, -315], m4: [-970, -305], m5: [-959, -308],
};
export const LANES = [
  ['p0', 'p1'], ['p1', 'p2'], ['p2', 'p3'], ['p3', 'p4'], ['p4', 'p5'], ['p5', 'p0'], ['p2', 'px'], ['px', 'p4'],
  ['p0', 'c0', { gate: 'pen', strait: true }], ['c0', 'n1', { gate: 'north', strait: true, by: [pol(d, -0.3)] }], ['c0', 's1', { gate: 'south', strait: true, by: [pol(d, 0.3)] }], ['c0', 'g0', { gate: 'green', strait: true, by: [[-874.4, -320]] }],
  ['n1', 'n2'], ['n2', 'n3'], ['n3', 'n4'], ['n4', 'w', { gate: 'B1', by: [pol(d, 3.46)] }], ['w', 's4'], ['s4', 's3', { by: [pol(d, 2.35)] }], ['s3', 's2', { by: [pol(d, 1.57)] }], ['s2', 's1'],
  ['g0', 'g1'], ['g1', 'g2'], ['g0', 'g4', { by: [[-878.6, -322.8], [-880.8, -324.6]] }], ['g4', 'g3', { by: [[-890.3, -326.6]] }], ['g3', 'b1'], ['b1', 'b0', { gate: 'foot', strait: true, by: [[-902.3, -326.8], [-903, -323]] }], ['b0', 'g2', { gate: 'wall', strait: true, by: [[-902.2, -313.4], [-900.2, -310.6]] }],
  ['w', 'b0', { gate: 'B2', strait: true, by: [pol(20.5, 3.2), pol(16.5, 3.22), [-904.6, -321.8]] }],
  ['p5', 'o1', { by: [[-858.5, -302.5]] }], ['p1', 'oc', { gate: 'outer', strait: true, by: [[-859.5, -338.5], pol(33.1, -WAY)] }],
  ['o1', 'o2', { strait: true, by: [pol(34.7, 1.05)] }], ['o2', 'o3', { strait: true, by: [pol(31.2, 1.48)] }], ['o3', 'o4', { gate: 'A1', by: [pol(o, 2.05)] }], ['o4', 'o5', { strait: true, by: [pol(34.8, 2.42)] }], ['o5', 'o6'], ['o6', 'o7'], ['o7', 'o8'],
  ['o8', 'o9', { strait: true, by: [pol(31.2, 4.02)] }], ['o9', 'oa', { strait: true, by: [pol(34.8, 4.42)] }], ['oa', 'ob', { strait: true, by: [pol(31.2, 4.86)] }], ['ob', 'oc', { strait: true, by: [pol(34.7, 5.26)] }],
  ['o5', 's4', { gate: 'A2', strait: true, by: [pol(OUT, 2.755)] }],
  ['o7', 'h1', { gate: 'horn', strait: true, by: [pol(FAR, HORN)] }], ['h1', 'h2', { strait: true }],
  ['h2', 'm1', { far: true, strait: true }], ['m1', 'm2', { far: true }], ['m2', 'm3', { far: true }], ['m3', 'm4', { far: true }], ['m4', 'm5', { far: true }], ['m5', 'm1', { far: true, by: [[-961.5, -319]] }],
].map(([a, b, q]) => ({ a, b, gate: null, strait: false, far: false, by: [], ...q }));
/* the middle of whatever a lane goes through */
export const middle = (id) => { const T = GATES[id] || TURNS[id]; return [(T.a[0] + T.b[0]) / 2, (T.a[1] + T.b[1]) / 2]; };

let made = null;
export const Fort = {
  gates: {}, broken: false, get on() { return !!made && made.on; },
  open(id) { return TURNS[id] ? !this.turns[id].up : this.gates[id].open; }, turns: {},
  /* a pair turned: what stood goes down and what lay comes up. Not under somebody */
  turn(pair, who = []) {
    const L = Object.keys(TURNS).filter((k) => TURNS[k].pair === pair); for (const k of L) if (!this.turns[k].up && who.some((q) => this.over(TURNS[k], q))) return false;
    for (const k of L) this.lay(k, !this.turns[k].up); return true;
  },
  over(T, q, m = 0.5) { const dx = T.b[0] - T.a[0], dz = T.b[1] - T.a[1], L = Math.hypot(dx, dz), s = ((q.x - T.a[0]) * dx + (q.z - T.a[1]) * dz) / L, w = Math.abs((q.x - T.a[0]) * dz - (q.z - T.a[1]) * dx) / L; return s > -m && s < L + m && w < q.r; },
  lay(k, up, now) { const t = this.turns[k]; t.up = up; for (const b of t.solid) b.dead = !up; if (now) { t.k = up ? 1 : 0; this.stand(t); } },
  stand(t) { t.g.position.y = -(1 - t.k) * t.deep; t.g.visible = t.k > 0.01; },
  /* a gate pushed to, or back. Not onto somebody: `who` is a list of places that must be clear of its line */
  push(id, who = []) {
    const g = this.gates[id]; if (g.open && who.some((q) => this.over(GATES[id], q))) return false;
    g.open = !g.open; this.bar(g); return true;
  },
  set(id, open) { const g = this.gates[id]; g.open = open; this.bar(g); g.k = open ? 1 : 0; this.pose(g); },
  /* what of a gate is in the way: its line when it is shut, its two leaves folded back when it is open */
  bar(g) { g.solid.dead = g.open; for (const b of g.back) b.dead = !g.open; },
  pose(g) { for (const [m, yaw, swing] of g.leaves) m.rotation.y = yaw + swing * g.k; },
  tick(dt) { for (const id in this.gates) { const g = this.gates[id], to = g.open ? 1 : 0; if (g.k === to) continue; g.k = damp(g.k, to, this.broken ? 16 : 8, dt); if (Math.abs(g.k - to) < 0.004) g.k = to; this.pose(g); } for (const k in this.turns) { const t = this.turns[k], to = t.up ? 1 : 0; if (t.k !== to) { t.k = Math.abs(t.k - to) < 0.004 ? to : damp(t.k, to, 5, dt); this.stand(t); } } if (made) for (const w of made.weak) if (this.broken && w.k < 1) { w.k = Math.min(1, w.k + dt * 2.2); w.m.quaternion.setFromAxisAngle(w.axis, w.k * w.k * 1.5); } if (made && this.broken) for (const q of made.sunk) q.g.position.y = damp(q.g.position.y, -1.7, 3, dt); },
  /* the wind is woken: every gate stands open and two stretches of the pen are down */
  burst() { this.broken = true; for (const id in this.gates) { const g = this.gates[id]; g.open = true; this.bar(g); } for (const k in this.turns) this.lay(k, false); for (const s of made.sunk) s.solid.forEach((b) => { b.dead = true; }); for (const w of made.weak) for (const s of w.solid) s.dead = true; },
  /* there as the link has it, or put by */
  show(on, shut = [], turned = []) {
    if (!on && !made) return; if (on && !made) { if (G.region !== 'vale') return; made = build(this); }
    if (made.on === on && !on) return; made.on = on; made.g.visible = on; this.broken = false; for (const s of made.solid) s.dead = !on;
    for (const w of made.weak) { w.k = 0; w.m.quaternion.identity(); for (const s of w.solid) s.dead = !on; }
    for (const k in TURNS) { this.lay(k, turned.includes(TURNS[k].pair) ? !TURNS[k].up : TURNS[k].up, true); if (!on) for (const b of this.turns[k].solid) b.dead = true; } for (const s of made.sunk) { s.g.position.y = 0; for (const b of s.solid) b.dead = !on; }
    for (const id in GATES) { this.set(id, !shut.includes(id)); if (!on) for (const b of [this.gates[id].solid, ...this.gates[id].back]) b.dead = true; }
  },
  wake(on) { if (made) made.lit.visible = on; AWAKE.value = on ? 1 : 0; },
};

function build(F) {
  const root = new THREE.Group(), Z = Zones.vale, M = new Mesher(38081), R = rng('harefort'), solid = [], H = heightAt, E = new Mesher(38271); root.name = 'harefort';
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
  const weak = WEAK.map((l) => { const s = [], [a, b] = l, y = (H(...a) + H(...b)) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]); const inner = new THREE.Group(), g = new THREE.Group(), mm = new Mesher(38083); run(mm, l, s); const me = mm.mesh('harefort:weak'); me.position.set(-a[0], -y, -a[1]); inner.add(me); g.add(inner); g.position.set(a[0], y, a[1]); root.add(g);
    let axis = new THREE.Vector3((b[0] - a[0]) / L, 0, (b[1] - a[1]) / L); if ((a[1] < C.z) === (axis.x > 0)) axis = axis.negate(); return { m: inner, axis, solid: s, k: 0 }; });
  /* the old walls: long blocks in a course and a half, thick enough to stand on, worn at the edges; and the signs along them */
  const GREY = [0x7d7a70, 0x6f6e66, 0x86827a, 0x66655f, 0x74775f], tilt = new THREE.Matrix4();
  const block = (m, x, z, y, L, h, th, yaw, t = 0.9) => m.at(x, y, z, yaw).ink(R.pick(GREY), SURF.block, 0.16).box(0, h / 2, 0, L / 2, h / 2, th, 0, t);
  const marks = (m, x, z, y, L, th, yaw, v0, v1) => { m.at(x, y, z, yaw).ink(0xffffff, SURF.plain, 0); for (const s of [-1, 1]) m.quad([-L / 2 * s, v0, th * s], [L / 2 * s, v0, th * s], [L / 2 * s, v1, th * s], [-L / 2 * s, v1, th * s]); };
  for (const l of OLD) for (let i = 0; i < l.length - 1; i++) { const a = l[i], b = l[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2.4)), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
    for (let k = 0; k < n; k++) { const x = lerp(a[0], b[0], (k + 0.5) / n), z = lerp(a[1], b[1], (k + 0.5) / n), w = L / n, dx = Math.cos(yaw) * w / 2, dz = -Math.sin(yaw) * w / 2, ya = H(x - dx, z - dz), yb = H(x + dx, z + dz), y = Math.min(ya, yb, H(x, z)), top = Math.max(ya, yb, H(x, z)) + WALL, h = top - y + 0.4;
      const low = h - 0.7, cut = R.range(0.3, 0.7), t1 = R.range(-0.05, 0.05), t2 = R.range(-0.05, 0.05), c = Math.cos(yaw), s = -Math.sin(yaw), u = (cut - 1) / 2 * w, v = cut / 2 * w;
      block(M, x, z, y - 0.4, w + 0.05, low, THICK + R.range(0.05, 0.12), yaw, 0.95); block(M, x + c * u, z + s * u, y - 0.4 + low - 0.02, cut * w - 0.03, 0.72 + t1, THICK, yaw, 0.985); block(M, x + c * v, z + s * v, y - 0.4 + low - 0.02, (1 - cut) * w - 0.03, 0.72 + t2, THICK, yaw, 0.985);
      marks(E, x, z, 0, w - 0.12, THICK + 0.018, yaw, top - 0.62, top - 0.3); solid.push(Z.box(x, z, w / 2 + 0.05, THICK, yaw, y - 1, top)); } }
  for (const [x, z, h] of UPRIGHTS) { const y = H(x, z), yaw = Math.atan2(-(z - C.z), x - C.x) + R.range(-0.12, 0.12); const a = R.range(-0.06, 0.06), b = R.range(-0.05, 0.05), lean = (m) => { m.m.multiply(tilt.makeRotationZ(a)).multiply(tilt.makeRotationX(b)); return m; };
    lean(M.at(x, y, z, yaw)).ink(R.pick(GREY), SURF.block, 0.16).box(0, h * 0.42 - 0.3, 0, 0.46, h * 0.42 + 0.3, 0.44, 0, 0.84).box(R.range(-0.06, 0.06), h * 0.92, 0, 0.37, h * 0.09, 0.35, R.range(-0.08, 0.08), 0.7);
    /* the signs run up the middle of all four faces, on a band let into the stone */
    lean(E.at(x, y, z, yaw)).ink(0xffffff, SURF.plain, 0); { const k = (v) => lerp(1, 0.84, clamp((v + 0.6) / (h * 0.84 + 0.6), 0, 1)), v0 = 0.45, v1 = h * 0.76, w = 0.15; for (const s of [1, -1]) { const p = 0.445, q = 0.465, y0 = p * k(v0) + 0.012, y1 = p * k(v1) + 0.012, z0 = q * k(v0) + 0.012, z1 = q * k(v1) + 0.012; E.quad([-w * s, v0, y0 * s], [w * s, v0, y0 * s], [w * s, v1, y1 * s], [-w * s, v1, y1 * s]); E.quad([z0 * s, v0, w * s], [z0 * s, v0, -w * s], [z1 * s, v1, -w * s], [z1 * s, v1, w * s]); } } solid.push(Z.box(x, z, 0.46, 0.45, yaw, y - 1, y + h)); }
  /* the turning stones: slabs shoulder to shoulder, that go down until their heads are in the grass. A flat stone lies at each end to say where they are */
  for (const k in TURNS) { const T = TURNS[k], L = Math.hypot(T.b[0] - T.a[0], T.b[1] - T.a[1]), n = Math.max(3, Math.round(L / 1.05)), yaw = Math.atan2(-(T.b[1] - T.a[1]), T.b[0] - T.a[0]), g = new THREE.Group(), m = new Mesher(38272), e = new Mesher(38273), sol = [];
    for (let i = 0; i < n; i++) { const x = lerp(T.a[0], T.b[0], (i + 0.5) / n), z = lerp(T.a[1], T.b[1], (i + 0.5) / n), y = H(x, z), h = 2.05 + (i % 2) * 0.22 + R.range(0, 0.12), w = L / n; block(m, x, z, y - 0.3, w - 0.03, h + 0.3, 0.27, yaw, 0.93); marks(e, x, z, y, w * 0.6, 0.285, yaw, 0.6, h * 0.8); sol.push(Z.box(x, z, w / 2 + 0.02, 0.27, yaw, y - 1, y + h));
      M.at(x, y - 0.05, z, yaw).ink(0x6d6b64, SURF.slab, 0.08).box(0, 0.04, 0, w / 2 - 0.02, 0.06, 0.42, 0, 0.96); }
    for (const p of [T.a, T.b]) { const x = p[0], z = p[1], y = H(x, z); block(M, x, z, y - 0.4, 0.6, 1.55, 0.42, yaw, 0.8); marks(E, x, z, y, 0.34, 0.435, yaw, 0.35, 0.95); solid.push(Z.box(x, z, 0.3, 0.42, yaw, y - 1, y + 1.15)); }
    const E1 = e.mesh('harefort:turn:lit'); E1.material = answering(); E1.castShadow = false; g.add(m.mesh('harefort:turn:' + k), E1); root.add(g); F.turns[k] = { up: T.up, k: T.up ? 1 : 0, deep: 2.75, g, solid: sol }; }
  /* the three low blocks at the horn's back, which go down when the wind is woken */
  const sunk = []; { const g = new THREE.Group(), m = new Mesher(38274), sol = []; for (let i = 0; i < 3; i++) { const a = 2.7 + (TAU - 5.4) * (i + 0.5) / 3, [x, z] = ring(a), y = H(x, z), w = HRN.r * (TAU - 5.4) / 3, yaw = Math.PI / 2 - a; block(m, x, z, y - 0.4, w + 0.1, WALL + 0.4, THICK, yaw, 0.97); sol.push(Z.box(x, z, w / 2 + 0.05, THICK, yaw, y - 1, y + WALL)); } g.add(m.mesh('harefort:sunk')); root.add(g); sunk.push({ g, solid: sol }); }
  /* the gates: stout posts, and a leaf on each */
  for (const id in GATES) {
    const T = GATES[id], dx = T.b[0] - T.a[0], dz = T.b[1] - T.a[1], L = Math.hypot(dx, dz), ya = H(...T.a), yb = H(...T.b), ym = H((T.a[0] + T.b[0]) / 2, (T.a[1] + T.b[1]) / 2), leaves = [], back = [], yaw = Math.atan2(-dz, dx);
    for (const [p, y] of [[T.a, ya], [T.b, yb]]) { M.ink(POST, SURF.wood, 0.1).box(p[0], y + TALL / 2, p[1], 0.11, TALL / 2 + 0.3, 0.11, yaw, 0.85); solid.push(Z.box(p[0], p[1], 0.11, 0.11, yaw, y - 1, y + TALL + 0.3)); }
    for (const s of [0, 1]) { const m = new Mesher(38084 + s), w = L / 2 - 0.12, y = s ? yb : ya, foot = Math.min(ym - y, 0.4) + 0.08; panel(m, [0, 0], [w, 0], 0.08, foot, TALL, TALL); m.ink(POST, SURF.wood, 0.1); rod(m, [0, 0.25, 0.07], [w, TALL - 0.2, 0.07], 0.045); const me = m.mesh('harefort:gate:' + id); const h = new THREE.Group(); h.add(me); h.position.set((s ? T.b : T.a)[0], y, (s ? T.b : T.a)[1]); root.add(h); const y0 = s ? yaw + Math.PI : yaw, sw = (s ? -1 : 1) * -T.open * 1.75, c = Math.cos(y0 + sw), q = -Math.sin(y0 + sw), P0 = s ? T.b : T.a; leaves.push([h, y0, sw]); back.push(Z.box(P0[0] + c * w / 2, P0[1] + q * w / 2, w / 2, SKIN, y0 + sw, y - 0.5, y + TALL)); }
    F.gates[id] = { leaves, back, open: true, k: 1, solid: Z.box((T.a[0] + T.b[0]) / 2, (T.a[1] + T.b[1]) / 2, L / 2, SKIN, yaw, Math.min(ya, yb, ym) - 1, Math.max(ya, yb) + TALL) };
  }
  /* the stone, leaning a little, its foot packed; and what is cut in it, dark until she is cornered (game/harehunt.js) */
  const y = H(STONE.x, STONE.z) - 0.1, lit = glowMesher(38086), fr = (m) => { m.m.makeRotationY(STONE.yaw); m.m.multiply(new THREE.Matrix4().makeRotationZ(-0.07)); m.m.setPosition(STONE.x, y, STONE.z); return m; };
  fr(M).ink(0x7a7468, SURF.block, 0.1).box(0, STONE.h / 2, 0, 0.27, STONE.h / 2 + 0.2, 0.62, 0, 0.75).box(0, STONE.h + 0.16, 0.05, 0.2, 0.16, 0.42, 0, 0.7).ink(0x4c5a30, SURF.thatch, 0.12).box(-0.02, 0.5, -0.05, 0.285, 0.55, 0.6, 0, 0.85); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; M.at(STONE.x + Math.cos(a) * 0.55, y + 0.12, STONE.z + Math.sin(a) * 0.95, a).ink(0x5f5b52, SURF.ruin, 0.14).box(0, 0, 0, 0.2, 0.16, 0.24, 0, 0.8); }
  /* a line of light or of shadow along the stone's face, 6 mm off it: the spirals, and the long stroke of the wind under them */
  const cut = (m, pts, w, o) => { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nz = -(b[1] - a[1]) / L * w, ny = (b[0] - a[0]) / L * w, X = (v) => 0.27 * (1 - 0.1 * v / STONE.h) + o; m.quad([X(a[1]), a[1] - ny, a[0] - nz], [X(a[1]), a[1] + ny, a[0] + nz], [X(b[1]), b[1] + ny, b[0] + nz], [X(b[1]), b[1] - ny, b[0] - nz]); m.quad([X(b[1]), b[1] - ny, b[0] - nz], [X(b[1]), b[1] + ny, b[0] + nz], [X(a[1]), a[1] + ny, a[0] + nz], [X(a[1]), a[1] - ny, a[0] - nz]); } };
  const curl = (z, v, r, turns, way, a0) => Array.from({ length: turns * 14 + 1 }, (_, i) => { const k = i / (turns * 14), a = a0 + way * k * turns * TAU; return [z + Math.cos(a) * r * (0.12 + 0.88 * k), v + Math.sin(a) * r * (0.12 + 0.88 * k)]; });
  const signs = [curl(0.13, 1.72, 0.24, 3, 1, 0), curl(-0.2, 1.3, 0.2, 2.5, -1, 1), curl(0.16, 0.98, 0.17, 2, 1, 2), ...[0.62, 0.52].map((v) => Array.from({ length: 15 }, (_, i) => [-0.4 + i * 0.057, v + Math.sin(i * 0.9) * 0.035]))];
  fr(M).ink(0x2e2b26, SURF.plain, 0); fr(lit).glow(1.5); for (const g of signs) { cut(M, g, 0.02, 0.022); cut(lit, g, 0.017, 0.03); }
  solid.push(Z.box(STONE.x, STONE.z, 0.32, 0.66, STONE.yaw, y - 1, y + STONE.h));
  const A = E.mesh('harefort:signs'); A.material = answering(); A.castShadow = A.receiveShadow = false; root.add(A);
  const L = glowMesh(lit, 'harefort:lit'); root.add(M.mesh('harefort:hurdles'), L); G.scene.add(root);
  return { g: root, solid, weak, sunk, lit: L };
}
