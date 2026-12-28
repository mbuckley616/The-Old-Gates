/* The Mark on paper: what stands on its first region, as plain blocks for a picture (Session 3970). NOT THE GAME: nothing in
   src/ reads this. `the-mark-draw.mjs` puts it in the game's renderer. Along the one line of the-mark-land.mjs a thing's own
   x is metres in from the mouth and its own z is metres north of the line. */
/* global THREE */
import * as L from './the-mark-land.mjs';
import { ship } from './the-sea-blocks.mjs';
import { buildGiant, hang, Frame } from '../../src/actors/colossus-body.js';
import { fbm, lerp, smooth, rng } from '../../src/core/util.js';
const P = Math.PI, C = { log: 0x3a2a20, log2: 0x4a372a, shingle: 0x2b2c30, shingle2: 0x35343a, stone: 0x54565a, dark: 0x3b3d42, black: 0x25272b, snow: 0xdfe7f0, plank: 0x6d5a45, rope: 0x8a7a5e, iron: 0x2a2b2e, red: 0x7e2a20, bone: 0xd8d0bc, hide: 0x7a5c40, gate: 0x7c7f88, gate2: 0x9a9ea8, fire: 0xffa040 };
const local = (m, s, y, w, yaw = 0) => { const p = L.on(s, w); return m.at(p[0], y, p[1], L.YAW + yaw); };

/* a timber hall: a stone foot, tarred logs, a steep roof that sheds snow and keeps some, gable ends with crossed finials.
   Its own x is its length; the lit end looks along +z */
function hall(m, r, hl, hw, h, { snow = true, lit = 1, foot = 1.6 } = {}) {
  const t = r() < 0.5, rise = hw * 1.5; m.ink(C.stone, 15).box(0, foot / 2 - 1, 0, hl + 0.3, foot / 2 + 1, hw + 0.3);
  m.ink(t ? C.log : C.log2, 4, 0.06).box(0, foot + h / 2, 0, hl, h / 2, hw);
  m.ink(t ? C.shingle : C.shingle2, 0, 0.08).roof(0, foot + h, 0, hl + 0.9, hw + 1.1, rise, 0, t ? C.log : C.log2);
  if (snow) { m.ink(C.snow, 0, 0.03); for (const f of [-1, 1]) { const y0 = foot + h, a = 0.42, z0 = f * (hw + 1.1) * (1 - a), z1 = f * 0.02, y = (q) => y0 + rise * q + 0.32, A = [-hl - 0.9, y(a), z0], B = [hl + 0.9, y(a), z0], D = [hl + 0.9, y(1), z1], E = [-hl - 0.9, y(1), z1]; f > 0 ? m.quad(A, B, D, E) : m.quad(B, A, E, D); } }
  for (const e of [-1, 1]) for (const f of [-1, 1]) { m.ink(C.log2, 4); const x = e * (hl + 1), y0 = foot + h + rise; m.quad([x, y0 - 0.6, 0], [x, y0 - 0.2, 0.3 * f], [x, y0 + 2.4, 1.5 * f], [x, y0 + 2.1, 1.1 * f]); m.quad([x, y0 - 0.2, 0.3 * f], [x, y0 - 0.6, 0], [x, y0 + 2.1, 1.1 * f], [x, y0 + 2.4, 1.5 * f]); }
  if (lit) { const n = Math.max(2, Math.round(hl / 1.7)); for (const f of [-1, 1]) for (let i = 0; i < n; i++) if (r() < 0.72) { m.ink(C.fire, 5, 0.1).box(-hl + ((i + 0.5) * 2 * hl) / n, foot + h * 0.55, f * (hw + 0.07), 0.45, 0.62, 0.08); } }
  if (r() < 0.6) m.ink(C.stone, 15).box(hl * 0.4, foot + h + rise * 0.8, hw * 0.25, 0.7, rise * 0.5, 0.7);
}
/* a walk of planks along the wall, held up on struts from the rock; its own x along the wall, the rock at -side */
function gallery(m, x0, x1, y, z, side, wide = 3.2) {
  m.ink(C.plank, 4, 0.1).box((x0 + x1) / 2, y - 0.15, z, (x1 - x0) / 2, 0.15, wide / 2); for (let x = x0 + 1; x < x1; x += 3.6) { m.ink(C.log2, 4).box(x, y + 0.6, z + side * (wide / 2 - 0.1), 0.09, 0.6, 0.09); const a = [x, y - 0.2, z + side * wide * 0.45], b = [x, y - 4.4, z - side * wide * 0.7]; for (const q of [0.14, -0.14]) m.quad([a[0] + q, a[1], a[2]], [a[0] - q, a[1], a[2]], [b[0] - q, b[1], b[2]], [b[0] + q, b[1], b[2]]); }
  m.ink(C.rope, 4).box((x0 + x1) / 2, y + 1.15, z + side * (wide / 2 - 0.1), (x1 - x0) / 2, 0.05, 0.05);
}
/* a rope bridge over the water, wall to wall, sagging */
function hung(m, x, y, a, b, sag = 4, wide = 1.3) { const n = 22, pt = (i) => { const t = i / n; return [lerp(a, b, t), y - sag * Math.sin(t * P)]; }; for (let i = 0; i < n; i++) { const p = pt(i), q = pt(i + 1); m.ink(C.plank, 4, 0.14); m.quad([x - wide, p[1], p[0]], [x + wide, p[1], p[0]], [x + wide, q[1], q[0]], [x - wide, q[1], q[0]]); m.quad([x + wide, p[1] - 0.12, p[0]], [x - wide, p[1] - 0.12, p[0]], [x - wide, q[1] - 0.12, q[0]], [x + wide, q[1] - 0.12, q[0]]); m.ink(C.rope, 4); for (const s of [-1, 1]) { const u = 1.25, X = x + s * wide; m.box(X, (p[1] + q[1]) / 2 + u, (p[0] + q[0]) / 2, 0.06, 0.07, Math.abs(q[0] - p[0]) / 2 + 0.1); if (i % 2) m.box(X, p[1] + u / 2, p[0], 0.04, u / 2, 0.04); } } }
function fire(m, x, y, z, k = 1) { m.ink(C.iron, 0).drum(x, y, z, 0.5 * k, 1.1 * k, 1.1 * k, 8); m.ink(0xff8a2a, 9, 0.05).drum(x, y + 0.9 * k, z, 0.95 * k, 0, 2.2 * k, 7, false); }
/* a keep of the captains': squat, stone, no tower taller than it is wide */
function keep(m, r, x, y, z, hx, h, hz) { m.ink(C.dark, 15, 0.05).box(x, y + h / 2 - 3, z, hx, h / 2 + 3, hz); m.ink(C.stone, 15).box(x, y + h, z, hx + 0.8, 0.8, hz + 0.8); for (let i = -hx; i <= hx; i += 3) for (const f of [-1, 1]) m.box(x + i, y + h + 1.6, z + f * hz, 0.9, 1, 0.7); for (let i = -hz; i <= hz; i += 3) for (const f of [-1, 1]) m.box(x + f * hx, y + h + 1.6, z + i, 0.7, 1, 0.9); for (let i = -hx + 3; i < hx; i += 5) for (const f of [-1, 1]) if (r() < 0.8) { m.ink(C.fire, 5).box(x + i, y + h * 0.6, z + f * (hz + 0.06), 0.5, 1.2, 0.08); } }

/* ---------------- Caer Slige ---------------- */
export const LEVELS = [5, 27, 50, 73, 97], BRIDGES = [[150, 97, 4], [212, 50, 3], [262, 74, 4], [322, 28, 2.5], [372, 97, 5], [446, 73, 4], [496, 50, 3]];
function city(m) {
  const r = rng('slige'), { s0, s1, rim } = L.CLEFT; let halls = 0;
  for (const side of [-1, 1]) LEVELS.forEach((y, k) => {                                   // side 1 is north
    const back = (s) => side * (L.half(s) + 1.2 + 4 * (y / rim)); let s = s0 + 12 + r() * 14 + k * 4;
    while (s < s1 - 14) {
      const end = r() < 0.4, hl = end ? r.range(5.5, 7.5) : r.range(7, 13), hw = r.range(4, 5.4), h = r.range(3.4, k ? 6.5 : 8), run = end ? hw : hl;   // end on: its gable over the water
      const cx = s + run, z = back(cx) - side * ((end ? hl : hw) - 1.5), p = L.on(cx, -z); m.at(p[0], y, p[1], L.YAW + (end ? P / 2 : 0)); hall(m, r, hl, hw, h, { foot: 1.2 }); halls++;
      local(m, 0, 0, 0); for (let q = -run + 1; q <= run; q += 3.4) { m.ink(C.log2, 4).box(cx + q, y - 3, z - side * (end ? hl : hw) * 0.8, 0.22, 3.4, 0.22); const f = z - side * (end ? hl : hw) * 0.8, b = back(cx); m.quad([cx + q - 0.2, y - 6.2, f], [cx + q + 0.2, y - 6.2, f], [cx + q + 0.2, y - 11, b], [cx + q - 0.2, y - 11, b]); m.quad([cx + q + 0.2, y - 6.2, f], [cx + q - 0.2, y - 6.2, f], [cx + q - 0.2, y - 11, b], [cx + q + 0.2, y - 11, b]); }
      s += run * 2 + (r() < 0.16 ? r.range(8, 18) : r.range(1.2, 4));
    }
    local(m, 0, 0, 0); for (let q = s0 + 8; q < s1 - 8; q += 22) gallery(m, q, q + 22, y + 0.2, side * (L.half(q + 11) - 11.8), -side);
    /* the stairs from level to level */
    if (k) for (let j = 0; j < 3; j++) { const x = s0 + 60 + j * 140 + k * 17, y0 = LEVELS[k - 1], z = side * (L.half(x) - 13.4), n = 16; for (let i = 0; i < n; i++) m.ink(C.plank, 4).box(x + i * 1.5, lerp(y0, y, (i + 0.5) / n), z, 0.85, 0.14, 1.1); }
  });
  local(m, 0, 0, 0); for (const [x, y, sag] of BRIDGES) hung(m, x, y + 0.2, -(L.half(x) - 11), L.half(x) - 11, sag);
  /* the lifts: a cage up, a stone down, on one chain over a wheel at the rim */
  for (const [x, side, t] of [[186, 1, 0.35], [300, -1, 0.7], [410, 1, 0.55]]) { const z = side * (L.half(x) - 14.6); m.ink(C.log2, 4).box(x, rim + 4, z + side * 5, 0.6, 0.6, 12); m.drum(x - 0.6, rim - 1, z, 0.5, 0.5, 6, 6); m.ink(C.iron, 0).box(x - 2.6, lerp(rim * t, rim, 0.5), z, 0.12, rim * (1 - t) / 2, 0.12); m.box(x + 2.6, lerp(rim * (1 - t), rim, 0.5), z, 0.12, rim * t / 2, 0.12); m.ink(C.plank, 4).box(x - 2.6, rim * t, z, 1.9, 0.25, 1.9); for (const a of [-1.7, 1.7]) for (const b of [-1.7, 1.7]) m.box(x - 2.6 + a, rim * t + 1.7, z + b, 0.12, 1.7, 0.12); m.ink(C.stone, 15).box(x + 2.6, rim * (1 - t) - 1.6, z, 1.7, 1.7, 1.7); }
  /* the lips: two squat keeps with a fire on each, and the chain between them */
  for (const side of [-1, 1]) { const p = L.on(s0 + 22, -side * 62), y = L.raw(p[0], p[1]); m.at(p[0], y, p[1], L.YAW); keep(m, r, 0, 0, 0, 15, 17, 13); fire(m, 0, 19, 0, 4); for (const [dx, h] of [[-26, 6], [28, 5], [46, 6]]) { const q = L.on(s0 + 22 + dx + 6, -side * 70); m.at(q[0], L.raw(q[0], q[1]), q[1], L.YAW + 0.3); hall(m, r, 9, 5, h); } }
  /* the captains' hall: across the cleft on two great beams, over the water */
  local(m, 0, 0, 0); const X = 412, Y = rim - 2, H = L.half(X) + 8; for (const a of [-9, 9]) { m.ink(C.log2, 4).box(X + a, Y - 1.4, 0, 1.4, 1.4, H); for (const f of [-1, 1]) for (let i = 0; i < 9; i++) { const t = i / 8; m.box(X + a, lerp(Y - 34, Y - 2, t), f * lerp(L.half(X) + 1, 13, t), 1, 2.6, 2.6); } }
  { const p = L.on(X, 0); m.at(p[0], Y, p[1], L.YAW + P / 2); hall(m, r, 31, 11, 9, { foot: 1 }); for (const f of [-1, 1]) for (let i = -4; i <= 4; i++) m.ink(i % 2 ? C.black : C.red, 6).box(i * 6.4, 4, f * 11.4, 1.1, 3.4, 0.1); }
  /* halls on the rim, thinning out from the edge */
  for (const side of [-1, 1]) for (let i = 0; i < 26; i++) { const s = r.range(s0 + 90, s1 + 20), w = side * (L.half(s) + r.range(22, 100)); if (Math.abs(s - X) < 34 && Math.abs(w) < 66) continue; const p = L.on(s, w); if (L.roadD(p[0], p[1]) < 11) continue; m.at(p[0], L.raw(p[0], p[1]), p[1], L.YAW + r.range(-0.3, 0.3)); hall(m, r, r.range(6, 11), r.range(3.6, 5), r.range(3, 5)); halls++; }
  return halls;
}
/* ships of the Mark: long, low, one square sail in black and red */
function long(m, x, z, yaw, k = 1, sail = 1) {
  m.at(x, 0, z, yaw); const l = 14 * k, w = 2.7 * k, n = 14, hy = (t) => (1.5 + 3.4 * Math.abs(t) ** 3) * k, hb = (t) => w * (1 - Math.abs(t) ** 2.6) + 0.12; for (let i = 0; i < n; i++) { const a = -1 + (2 * i) / n, b = a + 2 / n; for (const s of [-1, 1]) { const A = [a * l, -0.4, s * hb(a) * 0.55], B = [b * l, -0.4, s * hb(b) * 0.55], D = [b * l, hy(b), s * hb(b)], E = [a * l, hy(a), s * hb(a)]; m.ink(C.log2, 4); s > 0 ? m.quad(A, B, D, E) : m.quad(B, A, E, D); m.quad(...(s > 0 ? [B, A, E, D] : [A, B, D, E])); if (Math.abs(a) < 0.72) m.ink(i % 2 ? C.red : C.black, 0).box((a + b) / 2 * l, hy(a) + 0.1, s * (hb(a) + 0.1), 0.62 * k, 0.62 * k, 0.09); } m.ink(C.plank, 4).quad([a * l, 0.8 * k, hb(a) * 0.8], [b * l, 0.8 * k, hb(b) * 0.8], [b * l, 0.8 * k, -hb(b) * 0.8], [a * l, 0.8 * k, -hb(a) * 0.8]); }
  m.ink(C.log2, 4).drum(0, 0.5, 0, 0.26 * k, 0.16 * k, 13 * k, 6); if (sail) for (let i = 0; i < 6; i++) { const z0 = lerp(-5.4, 5.4, i / 6) * k, z1 = lerp(-5.4, 5.4, (i + 1) / 6) * k, bx = (z, t) => -0.4 - 2 * k * Math.sin(t * P * 0.75) * (1 - (z / (7 * k)) ** 2); for (let j = 0; j < 4; j++) { const a = j / 4, b = (j + 1) / 4, y = (t) => lerp(12.4, 4, t) * k, A = [bx(z0, b), y(b), z0], B = [bx(z1, b), y(b), z1], D = [bx(z1, a), y(a), z1], E = [bx(z0, a), y(a), z0]; m.ink(i % 2 ? 0x8f3024 : 0x34312f, 6, 0.04); m.quad(A, B, D, E); m.quad(B, A, E, D, 0.8, 0.8, 0.8, 0.8); } }
}
/* ---------------- the gate, outside: OG-105's stone panel in the game's own grammar of stepped arches ---------------- */
/* an arch in a slab across z, its opening `span` wide and `rise` tall over y0; the slab hz wide, to y1; faces +x is inward, -x to the loch */
function arch(m, x, deep, span, rise, hz, y1, hex, seg = 18) {
  const R = span / 2, sp = rise - R * 1.25, pt = (k) => { const a = P * (k / seg); return [Math.cos(a) * R, sp + Math.sin(a) * R * 1.25]; }; m.ink(hex, 15, 0.05);
  for (const s of [-1, 1]) m.box(x + deep / 2, y1 / 2, s * (R + hz) / 2, deep / 2, y1 / 2, (hz - R) / 2, 0, 0.9);
  for (let k = 0; k < seg; k++) { const a = pt(k), b = pt(k + 1); m.quad([x, a[1], a[0]], [x, b[1], b[0]], [x, y1, b[0]], [x, y1, a[0]]); m.quad([x, a[1], a[0]], [x + deep, a[1], a[0]], [x + deep, b[1], b[0]], [x, b[1], b[0]], 0.7, 0.7, 0.7, 0.7); m.quad([x + deep, a[1], a[0]], [x, a[1], a[0]], [x, b[1], b[0]], [x + deep, b[1], b[0]], 0.7, 0.7, 0.7, 0.7); }
}
/* the game's own stone giant (src/actors/colossus-body.js), stood or kneeling, k times its size: 7.9 m as it is */
const V = (x, y, z) => new THREE.Vector3(x, y, z), STAND = { hy: 3.8, hip: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], head: [-0.2, 0, 0], rh: [1.0, 3.9, -1.3], lh: [-0.9, 4.1, -1.3], rf: [0.95, 0.62, 0], lf: [-0.95, 0.62, 0] },
  HOLD = { hy: 2.45, hip: [-0.12, 0, 0], spine: [-0.16, 0, 0], chest: [-0.14, 0, 0.03], head: [-0.02, 0.1, 0.1], rh: [2.5, 7.42, -0.35], lh: [-2.5, 7.3, -0.6], rf: [1.05, 0.62, -1.55], lf: [-1.05, 0.5, 2.1] };
export function giant(g, k, x, y, z, yaw, P = STAND) {
  const rig = buildGiant([1.6, 0.85, 0.32]), F = new Frame(); F.trunk(0, P.hy, 0, 0, P); F.flat = new THREE.Matrix4();
  for (const [U, l, H, to, s] of [['rU', 'rL', 'rH', P.rh, 1], ['lU', 'lL', 'lH', P.lh, -1]]) F.limb('chest', U, l, H, V(...to), V(s * 1.2, -0.2, 0.5), null, 0, P === HOLD ? 1 : 0);
  for (const [U, l, H, to] of [['tR', 'sR', 'fR', P.rf], ['tL', 'sL', 'fL', P.lf]]) F.limb('hips', U, l, H, V(...to), V(0, to[2] > 1 ? -1.4 : 0.1, -1), null, 0, 1);
  hang(rig, F, { open: 0, spread: 0 }, 3); const W = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(k, k, k)); for (const b of rig.list) b.matrixWorld.premultiply(W);
  rig.mesh.material.userData.seam.value = P === HOLD ? 0.9 : 0.25; if (P !== HOLD) rig.mesh.material.userData.tint.value.setRGB(0.72, 0.84, 1.08); rig.mesh.matrixAutoUpdate = false; g.add(rig.mesh); return rig.mesh;
}
function gate(m) {
  const g = L.GATE, base = (s, y = g.foot, w = 0) => local(m, s, y, w), W = g.wide, H = g.high;
  base(g.s); const N = 6; for (let i = 0; i < N; i++) arch(m, -i * 7 - 6, 7.2, W * (0.62 + i * 0.085), H * (0.76 + i * 0.052), 48 + i * 7.5, H * (1.02 + 0.05 * (N - i)) - (i > 3 ? (i - 3) * 16 : 0), i % 2 ? C.gate2 : C.gate);
  m.ink(0x0a0b0e, 0, 0).box(8, H * 0.42, 0, 1, H * 0.44, 40);                                     // the dark in it
  /* the leaves of the door: two slabs, one stood ajar, warm light in the gap */
  m.ink(C.dark, 0, 0.04).box(4, 48, 15.5, 2.4, 48, 13); m.box(2, 48, -17, 2.4, 48, 12.4, 0.1); m.ink(0xffb35a, 9, 0).box(5.6, 46, -0.8, 0.3, 45, 2.6);
  m.ink(0xffb35a, 9, 0); for (let i = 0; i < 24; i++) { const a = P * ((i + 0.5) / 24), R = W * 0.45; m.box(-20.4, H * 0.5 + Math.sin(a) * R * 1.25, Math.cos(a) * R, 0.2, 1.2, 0.7); }
  /* buttress towers either side, square and stepped, snow on every step */
  for (const s of [-1, 1]) for (const [z, hx, h] of [[76, 13, 168], [106, 11, 124], [130, 9, 86]]) { m.ink(C.gate, 15, 0.05).box(-6, h / 2 - 8, s * z, hx, h / 2 + 8, hx); m.ink(C.gate2, 15).box(-6, h, s * z, hx + 1.4, 1.6, hx + 1.4); m.box(-6, h + 7, s * z, hx * 0.7, 6, hx * 0.7); m.ink(C.snow, 0, 0.03).box(-6, h + 1.9, s * z, hx + 1.2, 0.35, hx + 1.2); m.box(-6, h + 13.4, s * z, hx * 0.72, 0.5, hx * 0.72); }
  for (const s of [-1, 1]) { base(g.s - 62, g.foot + 9, -s * 56); m.ink(C.gate2, 15).box(0, -8, 0, 13, 9, 13); }                                                // two who stand
  /* the stair from the water, in five flights, as wide as a street */
  base(0, 0); const n = 80, D = (g.s - 46 - L.LOCH.s1 + 12) / n; for (let i = 0; i < n; i++) { const t = i / n, f = Math.floor(i / 16), q = Math.min(1, (i % 16) / 11), y = lerp(1.5, g.foot + 1, Math.min(1, (f + q) / 5)); m.ink(i % 16 > 10 ? C.gate : i % 2 ? C.gate2 : 0x4c525c, 0, 0.03).box(lerp(L.LOCH.s1 - 12, g.s - 46, t), y / 2, 0, D / 2, y / 2 + 0.4, 28 - f * 2.4); if (i % 16 === 13) for (const w of [-1, 1]) { m.ink(C.gate, 0).box(lerp(L.LOCH.s1 - 12, g.s - 46, t), y / 2 + 2, w * (30 - f * 2.4), 2.2, y / 2 + 2, 2.2); fire(m, lerp(L.LOCH.s1 - 12, g.s - 46, t), y + 4, w * (30 - f * 2.4), 1.8); } }
}
/* ---------------- Port Blackhand: hulls drawn up on the black sand and turned over ---------------- */
function port(m) {
  const r = rng('blackhand'); let n = 0; const up = (x, z, yaw, l, w, h) => { const y = Math.max(0.6, L.raw(x, z)); m.at(x, y, z, yaw); m.ink(C.stone, 0).box(0, 0, 0, l * 0.62, 1.1, w * 0.8); const N = 14, K = 6, pt = (i, k, s) => { const t = -1 + (2 * i) / N, b = w * (1 - Math.abs(t) ** 2.1), a = (k / K) * P / 2; return [t * l, 0.8 + Math.sin(a) * h * (1.12 - 0.42 * Math.abs(t) ** 2.4) + 1.5 * Math.abs(t) ** 4 * (1 - k / K), s * Math.cos(a) * b]; }; for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) for (const s of [-1, 1]) { m.ink(k > 3 && r() < 0.8 ? C.snow : k % 2 ? 0x2c2622 : 0x3a302a, k > 3 ? 0 : 4, 0.06); const A = pt(i, k, s), B = pt(i + 1, k, s), D = pt(i + 1, k + 1, s), E = pt(i, k + 1, s); s > 0 ? m.quad(A, B, D, E) : m.quad(B, A, E, D); } m.ink(C.log2, 4).box(0, 2.3 + h, 0, l * 0.96, 0.35, 0.3); for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) m.ink(C.fire, 5).box(i * l * 0.28, 3.4, s * (w * (1 - Math.abs(i * 0.28) ** 2.8) + 0.02), 0.6, 0.7, 0.12); m.ink(C.stone, 15).box(l * 0.3, 2 + h, 0.6, 0.6, 1.7, 0.6); n++; };
  up(496, 676, 0.5, 27, 8.5, 11); for (let i = 0; i < 34; i++) { const a = r() * P * 2, q = 30 + 66 * Math.sqrt(r()), x = L.PORT.x - 20 + Math.cos(a) * q, z = L.PORT.z - 6 + Math.sin(a) * q * 0.72; if (L.inland(x, z) < 12 || Math.hypot(x - 496, z - 676) < 32) continue; up(x, z, r() * P, r.range(7, 12), r.range(2.9, 4), r.range(3.6, 5)); }
  m.at(0, 0, 0); for (const [x, z, l] of [[540, 772, 34], [486, 780, 30]]) { m.ink(C.plank, 4).box(x, 2, z, 2, 0.25, l); for (let i = -l; i <= l; i += 6) for (const f of [-2, 2]) m.ink(C.log2, 4).drum(x + f, -8, z + i, 0.3, 0.3, 12, 6); } return n;
}
/* ---------------- off the road ---------------- */
function rest(m) {
  const r = rng('rest'); /* the whale's hall: ribs in two rows, half of them roofed with hide */
  { const { x, z } = L.WHALE, y = L.raw(x, z); m.at(x, y, z, 0.08); for (let i = 0; i < 17; i++) { const X = (i - 8) * 3.4, k = 1 - ((i - 7) / 11) ** 2 * 0.72, N = 9; for (const s of [-1, 1]) for (let j = 0; j < N; j++) { const p = (q) => { const a = (q / N) * P * 0.56; return [X, -1 + Math.sin(a) * 13 * k, s * (1.4 + Math.cos(a) * 6.6 * k)]; }, a = p(j), b = p(j + 1), w = lerp(0.5, 0.2, j / N); m.ink(C.bone, 0, 0.05); for (const o of [-w, w]) { const A = [X + o, a[1], a[2]], B = [X + o, b[1], b[2]]; m.quad([X - w, a[1], a[2] + o], [X + w, a[1], a[2] + o], [X + w, b[1], b[2] + o], [X - w, b[1], b[2] + o]); m.quad([X + w, a[1], a[2] + o], [X - w, a[1], a[2] + o], [X - w, b[1], b[2] + o], [X + w, b[1], b[2] + o]); } if (i > 3 && i < 13 && j > 1) { const c = p(j), d = p(j + 1); m.ink(j > 6 ? C.snow : C.hide, 6, 0.08); m.quad([X - 1.7, c[1] + 0.3, c[2]], [X + 1.7, c[1] + 0.3, c[2]], [X + 1.7, d[1] + 0.3, d[2]], [X - 1.7, d[1] + 0.3, d[2]]); m.quad([X + 1.7, c[1] + 0.3, c[2]], [X - 1.7, c[1] + 0.3, c[2]], [X - 1.7, d[1] + 0.3, d[2]], [X + 1.7, d[1] + 0.3, d[2]]); } } } m.ink(C.bone, 0).box(38, 2.2, 0, 8, 2.8, 4.4); m.box(48, 1.2, 0, 5, 1.6, 2.2); }
  /* the steading on its ledge */
  { const [x, z] = L.STEAD.at; m.at(x, L.STEAD.y, z, L.YAW); hall(m, r, 9, 4.4, 3.6, { lit: 0 }); m.at(x + 17, L.STEAD.y, z + 2, L.YAW); hall(m, r, 4, 3, 2.6, { lit: 0 }); }
  /* the frozen fall, down the loch's north wall */
  { for (let i = 0; i < 26; i++) { const [x, z] = L.on(L.off(...L.FALL.at)[0] + r.range(-15, 15), -(L.half(900) + r.range(3, 9))); m.at(x, 0, z, 0); const h = r.range(60, 92); m.ink(i % 3 ? 0xa9cfe2 : 0xd4e8f2, 0, 0.05).drum(0, 92 - h, 0, 0.6, r.range(2, 4.6), h, 7); } }
  /* the mine: a head-frame, two halls, a black mouth */
  { const { x, z } = L.MINE; m.at(x, 58, z, 0.6); for (const a of [-4, 4]) for (const b of [-4, 4]) m.ink(C.log2, 4).box(a, 11, b, 0.5, 11, 0.5); m.box(0, 22, 0, 5.5, 0.6, 5.5); m.ink(C.iron, 0).drum(0, 23, 0, 3, 3, 0.8, 14); m.ink(C.black, 0).box(0, 0.1, 0, 3, 0.3, 3); m.at(x + 24, 58, z - 8, 0.4); hall(m, r, 11, 5, 5); m.at(x - 22, 58, z + 12, -0.3); hall(m, r, 8, 4.4, 4); }
  /* shieldmen's stones on the moor, and the boulder ground */
  for (let i = 0; i < 40; i++) { const a = r() * P * 2, q = 60 * Math.sqrt(r()), x = L.BOULDERS.x + Math.cos(a) * q, z = L.BOULDERS.z + Math.sin(a) * q, k = r.range(1.2, 4); m.at(x, L.raw(x, z), z, r() * 3); m.ink(C.stone, 15, 0.1).box(0, k * 0.5, 0, k, k * 0.8, k * 0.8); m.ink(C.snow, 0, 0.02).box(0, k * 1.32, 0, k * 0.96, 0.12, k * 0.76); }
}

/* ---------------- the gate inside, cut in half: built out in the air, far over the land, to be drawn from the side ---------------- */
export const HALL = { long: 176, wide: 118, tall: 150 };
export function inside(m, { with: held = true } = {}) {
  /* its own x runs in from the door; the near half is not built, so that z < 0 is all there is but for the giant */
  const { long: A, tall: H } = HALL, back = -59, rock = (x, y, z, a, b, c) => m.ink(0x2b2d33, 0, 0.05).box(x, y, z, a, b, c, 0, 1), Sl = (hex) => m.ink(hex, 2, 0.06);
  rock(A / 2, H / 2, back - 6, A / 2 + 150, H / 2 + 90, 6); rock(A / 2, -40, -27, A / 2 + 150, 40, 32); rock(A / 2, H + 60, -27, A / 2 + 150, 42, 32); rock(A + 77, H / 2, -27, 77, H / 2 + 20, 32);
  /* the wall over and under the passage in */
  rock(-77, 40, -27, 77, 40, 32); rock(-77, H / 2 + 60, -27, 77, H / 2 - 14, 32);
  /* pillars in the far wall, and arches between: the grammar of the two gates that stand */
  for (let i = 0; i <= 8; i++) { const x = i * 22; Sl(C.gate2).box(x, H / 2, back + 3, 3, H / 2, 4); } for (let i = 0; i < 8; i++) for (const [y, h] of [[12, 34], [56, 30], [96, 32]]) { const x = i * 22 + 11, R = 7.4, n = 10; m.ink(0x23252b, 15, 0.04).box(x, y + h / 2, back + 0.3, R, h / 2, 0.4); for (let k = 0; k < n; k++) { const a = P * k / n, b = P * (k + 1) / n; m.tri([x, y + h, back + 0.72], [x + Math.cos(a) * R, y + h + Math.sin(a) * R * 1.2, back + 0.72], [x + Math.cos(b) * R, y + h + Math.sin(b) * R * 1.2, back + 0.72]); } Sl(C.gate2).box(x, y - 1, back + 2.5, 11, 1, 2.8); }
  /* the way in: a ledge at the height of his face; the stair down the far wall in four flights */
  Sl(C.gate2).box(6, 80, -34, 13, 2, 22); const fl = [[18, 82, 150, 60], [150, 60, 30, 36], [30, 36, 140, 14], [140, 14, 100, 1]]; fl.forEach(([x0, y0, x1, y1], q) => { const n = 46; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; Sl(C.gate2).box(lerp(x0, x1, t), lerp(y0, y1, t) - 1.2, back + 9 + q * 1.2, Math.abs(x1 - x0) / n / 2 + 0.05, 1.4, 4); } Sl(C.gate).box(x1, y1 - 3, back + 10 + q, 5, 3, 6); });
  /* what he holds: the mountain's own block, hung low out of the roof */
  Sl(0x6c7078).box(92, 138, -26, 58, 13, 33); Sl(C.gate2).box(92, 123.4, -26, 50, 2.4, 29); for (let i = -4; i <= 4; i++) Sl(C.gate2).box(92 + i * 12, 138, 7.4, 2.2, 13, 0.7);
  /* three weights on three chains, over three wheels: each a house of stone with rooms in it */
  const link = (x, z, y0, y1) => { for (let y = y0, i = 0; y < y1; y += 3.3, i++) m.ink(0x33353b, 0, 0.05).box(x, y + 1.4, z, i % 2 ? 1.1 : 0.4, 1.9, i % 2 ? 0.4 : 1.1); };
  for (const [x, y, z, k] of [[38, 112, -36, 0.9], [160, 66, -14, 1.1], [16, 34, -8, 1]]) { const h = 11 * k; Sl(C.gate).box(x, y, z, h, h, h); Sl(C.gate2).box(x, y + h, z, h + 1, 1, h + 1); m.box(x, y - h, z, h + 1, 1, h + 1); link(x, z, y + h + 1, H + 14); m.ink(0x1d1f24, 0).box(x, y - 2, z + h + 0.1, 2.6, 4.4, 0.2); m.ink(0xffb35a, 9).box(x, y - 3, z + h + 0.25, 1.7, 3.2, 0.1); m.ink(C.plank, 0); }
  for (const [x, z] of [[38, -36], [160, -14], [16, -8]]) { const n = 18; for (let i = 0; i < n; i++) { const a = i / n * P * 2; m.ink(0x3a3632, 0, 0.06).box(x + Math.cos(a) * 7, H + 9 + Math.sin(a) * 7, z, 1.5, 1.5, 1.6); } }
  /* a pit under the floor where the weights go */
  m.ink(0x0c0d10, 0).box(16, 0.2, -8, 13, 0.3, 11);
  if (!held) { Sl(C.gate).box(92, 60, -26, 13, 60, 13); for (const y of [0, 40, 80, 118]) Sl(C.gate2).box(92, y + 1.5, -26, 16, 3, 16); }
  /* the seal, in the wall behind him */
  { const x = 172, n = 26; for (let i = 0; i < n; i++) { const a = i / n * P * 2; m.ink(0xffd090, 9, 0.02).box(x, 20 + Math.sin(a) * 11, -30 + Math.cos(a) * 11, 0.5, 1.1, 1.1); } }
  /* one who has just come in, for the size of it */
  m.ink(0xff4a38, 9, 0).box(1, 83.6, -11, 0.8, 1.5, 0.8);
}

export function buildMark(g, { Mesher }) {
  const add = (n, fn) => { const m = new Mesher(9); const r = fn(m); const o = m.mesh('mark:' + n); g.add(o); return [o, r]; };
  const halls = add('city', city)[1]; add('gate', gate); for (const w of [-56, 56]) { const p = L.on(L.GATE.s - 62, w); giant(g, 9.4, p[0], L.GATE.foot + 10, p[1], Math.atan2(L.DIR[0], L.DIR[1])); } const hulls = add('port', port)[1]; add('rest', rest);
  const own = add('own', (m) => { const p = L.on(-46, 5); ship(m, p[0], p[1], Math.atan2(-L.DIR[0], -L.DIR[1]), { bank: 0.25, sails: 0 }); })[0];
  add('ships', (m) => { const at = (s, w, y, k, q) => { const p = L.on(s, w); long(m, p[0], p[1], L.YAW + y, k, q); }; at(175, 14, 0.05, 1, 1); at(250, -13, P, 0.8, 0); at(345, 15, 0, 1.1, 0); at(470, -8, P + 0.1, 0.9, 1); at(760, 60, 0.5, 1, 1); at(900, -70, 0.2, 0.8, 1); at(-170, 74, -0.2, 1, 1); long(m, 556, 788, 1.6, 1, 0); long(m, 470, 796, 1.4, 0.9, 0); });
  const cut = [true, false].map((h, i) => { const o = add('inside' + i, (m) => { m.at(0, 900, i * 1500 - 3000); inside(m, { with: h }); })[0]; if (h) { const G1 = giant(o, 16.8, 92, 900, i * 1500 - 3000 - 27, P / 2 + 0.75, HOLD); G1.updateMatrixWorld = () => {}; } o.visible = false; o.castShadow = true; return o; });
  return { halls, hulls, own, cut };
}
