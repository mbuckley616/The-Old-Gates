/* global THREE */
/* Ashenmoor burned (backlog 5.8; Session 3687): the vale's village on the morning after, as a place. Who lives, who dies and
   what stands are Michael's (docs/lore_canon.md, "Act I climax — the burn"; docs/quest_writing.md, Q7): Edna's cottage and the oratory
   are damaged and stand, the forge is ash, Brother Oswin is alive in the oratory. Which of the other houses is how, and every small
   thing that lies about, is a draft.

   ONE FLAG. `flag('burned')`, a flag of the world, set by the jump-ins and by nothing else. Each step `Burned.update` asks it: when it
   is set, and the vale is shown, the village's own mesh, solids, floors, fires, lamps, smokes, people and spots are put by and the
   burned ones stand in their place; when it is not, all of them are put back as they were. Nothing of the ordinary village is changed
   or thrown away, and the burned one is not made until it is first asked for.

   THE HOUSES ARE THE SAME HOUSES. Nothing is modelled again: each is cut out of the village's own mesh (`out.parts`, build.js), its
   faces cut small, those over a ragged line taken away (`TOPS`, how high each wall still stands), the rest charred. So a door, a
   window and a timber are where they were for whoever has lived there. */
import { G, say } from '../game/ctx.js';
import { S, flag } from '../game/state.js';
import { Zones } from './collide.js';
import { heightAt as H } from './land.js';
import { Mesher, SURF, kitMaterial } from './kit.js';
import { HOUSES, SITES, ORATORY, RAZED } from './layout.js';
import { PITCHES } from './market.js';
import { roofOver } from './shelter.js';
import { topSteps } from './tops.js';
import { sootWalls } from './ashenmoor-walls.js';
import { sootGreen } from './ashenmoor-green.js';
import { U } from '../render/shared.js';
import { Air } from '../fx/burnedair.js';
import { INK, noise, beam, ednaRoof, ednaRule, ednaRoom, ednaGone, Edna } from './burned-edna.js';
import { Oratory, Ashes } from './burned-doors.js';
import { clamp, rng, smooth } from '../core/util.js';

const Z = Zones.vale, PI = Math.PI, BASE = 0.42;
/* the round of it: the scorch's middle and half sides, the smoke's, and the clear ground in the square, kept free of everything */
export const BURN = { x: -58, z: 160, rx: 112, rz: 88 }, SQUARE = { x: -41, z: 152, r: 13.7 };
const MORNING = 7.4;
export const inVillage = (x, z) => Math.hypot((x + 62) / 100, (z - 160) / 82) < 1;

/* ------- a noise that is the same for ever */
/* ash as the wind lays it: a low heap drawn out along the wind, its rim uneven and run down into the ground, steeper on its lee side.
   It was a drum's lid, and read as a plate from close by (Session 3770) */
function drift(M, x, z, r, h, R) {
  const N = 16, wind = 0.7, c = Math.cos(wind), s = Math.sin(wind), q = R.range(0, 6.28), hue = R.pick([INK.ash, INK.ashD, INK.ashD]), RING = [[1, -0.03, 0.55], [0.8, 0.2, 0.7], [0.55, 0.62, 0.9], [0.26, 0.93, 1.02]]; M.at(0, 0, 0).ink(hue, SURF.plain, 0.05);
  const at = (i, k, up) => { const a = -i / N * 2 * PI, w = r * k * (1 + (0.1 * Math.sin(a * 2 + q) + 0.07 * Math.sin(a * 3 - q * 2) + 0.05 * Math.sin(a * 7 + q)) * k), u = Math.cos(a) * w * 1.4 - r * 0.22 * (1 - k), v = Math.sin(a) * w * 0.78, X = x + u * c - v * s, W = z + u * s + v * c; return [X, H(X, W) + h * up * (1 + 0.1 * Math.sin(a * 3 + q)), W]; };
  for (let k = 0; k < 3; k++) { const [r0, y0, k0] = RING[k], [r1, y1, k1] = RING[k + 1]; for (let i = 0; i < N; i++) M.quad(at(i, r0, y0), at(i + 1, r0, y0), at(i + 1, r1, y1), at(i, r1, y1), k0, k0, k1, k1); }
  const [r3, y3, k3] = RING[3], top = at(0, 0, 1); for (let i = 0; i < N; i++) M.tri(at(i, r3, y3), at(i + 1, r3, y3), top, k3, k3, 1.05);
  /* and what has blown off it, lying about its lee end */
  for (let i = 0; i < 5; i++) { const a = R.range(0, 6.28), d = r * R.range(1.15, 1.7), e = R.range(0.03, 0.09), X = x + Math.cos(a) * d, W = z + Math.sin(a) * d; M.at(X, H(X, W) - 0.01, W, a).drum(0, 0, 0, e, e * 0.4, e * 0.5, 5, true, 0.8); }
}
const rag = (x, z, s = 0) => (noise(x * 0.9 + s, z * 0.9 + s) - 0.5) * 1.3 + (noise(x * 3.1 + s, z * 3.1) - 0.5) * 0.6;

/* ------- how high each still stands: metres over its plinth's top at a place of its own frame (door to −z), w and d its half sides.
   `stands`: its walls and solids are whole, and only its roof is broken, where `roof(x, z)` says so */
const wall = (x, z, w, d) => (z < -d + 0.35 ? 'F' : z > d - 0.35 ? 'B' : x < 0 ? 'L' : 'R');
const by = (o) => (x, z, w, d) => o[wall(x, z, w, d)](x, z, w, d);
const STATE = {
  forge: { seed: 3, chim: 4.4, flat: 0.28, top: by({ F: (x) => 0.35 + (x > 2.4 ? 0.9 : 0), B: (x) => (x > 2.1 ? 1.35 : x > -1.4 ? 0.8 : 0.3), L: () => 0.3, R: (x, z) => (z > 0.6 ? 1.5 : 0.85) }), fallen: 9, embers: 1.6 },
  inn: { seed: 11, chim: 9, top: by({ F: (x, z, w) => 1.5 + 3.4 * smooth(1.0, -3.4, x) + (x > w - 1.4 ? 2.6 : 0), B: (x) => 3.3 + 1.6 * smooth(-1, 4, x), L: (x, z) => 4.6 - 0.35 * Math.abs(z), R: () => 9.5 }), rafters: [0.1, 1], fallen: 12, embers: 1.3 },
  mira: { seed: 23, chim: 1.2, top: by({ F: () => 0.35, B: (x, z, w) => 0.5 + (x < -w + 1.2 ? 1.6 : 0), L: () => 9, R: () => 0.25 }), fallen: 7, embers: 0.7 },
  c1: { seed: 31, stands: true, roof: (x, z) => x > -0.6 + 1.6 * noise(z, 3) && z > -1.9 + noise(x * 2, 7), embers: 0.35 },
  c2: { seed: 41, chim: 9, top: () => 9, rafters: [-1, 1], fallen: 4, embers: 0.9 },
  c3: { seed: 53, chim: 9, top: () => 0.1, fallen: 6, embers: 0.8 },
  c4: { seed: 61, chim: 9, top: by({ F: (x) => 0.8 + 0.5 * noise(x, 1), B: (x) => 1.9 + 0.4 * smooth(-2, 2, x), L: () => 0.5, R: () => 9 }), rafters: [0.5, 1], fallen: 6, embers: 0.8 },
  c5: { seed: 71, chim: 0.4, door: true, top: (x, z, w, d, dx) => (z < -d + 0.35 && Math.abs(x - dx) < 1.15 ? 2.5 - 1.1 * Math.max(0, Math.abs(x - dx) - 0.75) : 0.12), fallen: 6, embers: 0.6 },
  c6: { seed: 83, stands: true, roof: () => false, mild: 0.35, embers: 0 },
  edna: { seed: 97, stands: true, room: true, rule: ednaRule, roof: ednaRoof, embers: 0.8 },
};

/* ------- cutting a house out of the village's mesh */
class Cut {
  constructor() { this.p = []; this.n = []; this.c = []; this.s = []; }
  tri(a, b, c, n, col, s) { for (const q of [a, b, c]) { this.p.push(q[0], q[1], q[2]); this.n.push(n[0], n[1], n[2]); this.c.push(q[3], q[4], q[5]); this.s.push(s, 0); } }
  mesh(name) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aSurf', new THREE.Float32BufferAttribute(this.s, 2));
    g.computeBoundingSphere(); const m = new THREE.Mesh(g, kitMaterial()); m.name = name; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.p = this.n = this.c = this.s = null; return m;
  }
}
const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2, half = (a, b) => a.map((v, i) => (v + b[i]) / 2);
function split(a, b, c, out, MAX = 0.5) {
  const ab = dist2(a, b), bc = dist2(b, c), ca = dist2(c, a), m = Math.max(ab, bc, ca); if (m <= MAX * MAX) { out.push([a, b, c]); return; }
  if (m === ab) { const q = half(a, b); split(a, q, c, out, MAX); split(q, b, c, out, MAX); } else if (m === bc) { const q = half(b, c); split(a, b, q, out, MAX); split(a, q, c, out, MAX); } else { const q = half(c, a); split(a, b, q, out, MAX); split(q, b, c, out, MAX); }
}
/* `each(mid, surf, inner, n)`: null to take it away, or [how black 0 to 1, its new surface, how thick a back it is given] */
function carve(C, src, v0, v1, each, stays = null, whole = false) {   /* `whole`: it stands, so its rooms and its small parts are left as they are and its walls cut only as fine as soot needs */
  const P = src.position.array, N = src.normal.array, K = src.color.array, S = src.aSurf.array, bits = [], edges = new Map();
  const key = (a, b) => { const f = (q) => Math.round(q[0] * 200) + ',' + Math.round(q[1] * 200) + ',' + Math.round(q[2] * 200), x = f(a), y = f(b); return x < y ? x + '|' + y : y + '|' + x; };
  for (let i = v0; i < v1; i += 3) {
    const V = (k) => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2], K[k * 3], K[k * 3 + 1], K[k * 3 + 2]], n = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], s0 = S[i * 2], inner = s0 > 15.5, s = Math.round(inner ? s0 - 16 : s0);
    bits.length = 0; if (whole && ((inner && whole !== 'in') || (!inner && s !== SURF.plaster && s !== SURF.stone && s !== SURF.thatch))) bits.push([V(i), V(i + 1), V(i + 2)]); else split(V(i), V(i + 1), V(i + 2), bits, whole ? (inner ? 0.36 : whole === 'in' ? 0.36 : 0.95) : s === SURF.plaster ? 0.55 : 0.75);
    /* `stays(q, surf)`: whether a point is under the ragged line: a face it crosses is cut finer, or a break is a row of saw's teeth */
    if (stays && !inner && bits.length) for (let j = bits.length - 1; j >= 0; j--) { const [a, b, c] = bits[j], k = stays(a, s) + stays(b, s) + stays(c, s); if (k > 0 && k < 3) { bits.splice(j, 1); split(a, b, c, bits, 0.17); } }
    for (const [a, b, c] of bits) {
      const m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3], r = each(m, s, inner, n, a, b, c); if (!r) continue;
      const [soot, surf, thick] = r, gain = r[4] || 1, tone = (p) => { const q = gain === 1 ? p : [p[0], p[1], p[2], p[3] * gain, p[4] * gain, p[5] * gain]; const k = clamp(typeof soot === 'function' ? soot(q) : soot, 0, 1), g = (q[3] + q[4] + q[5]) / 3; return [q[0], q[1], q[2], (q[3] * (1 - k * 0.6) + g * k * 0.6) * (1 - 0.93 * k) + 0.004, (q[4] * (1 - k * 0.6) + g * k * 0.6) * (1 - 0.94 * k) + 0.0035, (q[5] * (1 - k * 0.6) + g * k * 0.6) * (1 - 0.945 * k) + 0.003]; };
      C.tri(tone(a), tone(b), tone(c), n, null, inner && r[3] ? surf + 16 : surf);
      if (thick) { const d = (q) => [q[0] - n[0] * thick, q[1] - n[1] * thick, q[2] - n[2] * thick, 0.012, 0.0105, 0.009]; C.tri(d(a), d(c), d(b), n.map((v) => -v), null, SURF.wood);
        for (const [x, y] of [[a, b], [b, c], [c, a]]) { const e = key(x, y); if (edges.has(e)) edges.set(e, null); else edges.set(e, [x, y, n, d]); } }
    }
  }
  /* a wall's broken edge is as thick as the wall */
  for (const e of edges.values()) if (e) { const [x, y, n, d] = e, X = d(x), Y = d(y), k = (q) => [q[0], q[1], q[2], 0.02, 0.017, 0.014], u = [y[0] - x[0], y[1] - x[1], y[2] - x[2]], w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], l = -Math.hypot(...w) || 1, nn = w.map((v) => v / l); C.tri(k(y), k(x), X, nn, null, SURF.wood); C.tri(k(y), X, Y, nn, null, SURF.wood); }
}

const frameOf = (h) => { const c = Math.cos(h.yaw), s = Math.sin(h.yaw); return { to: (x, z) => { const dx = x - h.x, dz = z - h.z; return [dx * c - dz * s, dx * s + dz * c]; }, out: (x, z) => [h.x + x * c + z * s, h.z - x * s + z * c] }; };
const doorX = (h) => { const f = G.builtOf.vale.fronts[h.id].at; return frameOf(h).to(f[0], f[1])[0]; };

function house(C, M, E, h, src, R) {
  const st = STATE[h.id], part = G.builtOf.vale.parts[h.id], F = frameOf(h), gy = H(h.x, h.z), w = h.w / 2, d = h.d / 2, dx = doorX(h), tall = h.kind === 'inn' ? 5.1 : 2.5, fl = gy + BASE, eaves = fl + tall, L = [0, 0];
  const top = (x, z) => fl + Math.max(0, st.top(x, z, w, d, dx) + rag(x, z, st.seed) * (st.flat || 1)), foot = (x, z) => Math.abs(x) < w + 0.2 && Math.abs(z) < d + 0.2, chim = (x, z) => x > w - 1.15 && Math.abs(z - d * 0.15) < 0.75;
  const stain = (q) => { const [x, z] = F.to(q[0], q[2]), y = q[1] - fl; return { x, z, y, n: noise(q[0] * 0.8 + q[1] * 0.5, q[2] * 0.8 - q[1] * 0.7) }; };
  M.at(h.x, fl - 0.05, h.z, h.yaw).ink(st.stands ? INK.stone : INK.ashD, SURF.stone).box(0, 0, 0, w + 0.095, 0.036, d + 0.095);   /* the plinth's ledge, which the village's own mesh leaves open */
  if (st.stands) {   /* smoke has been at it: black over its doors and windows and under its eaves, its thatch gone at one end */
    const mild = st.mild || 1, sootAt = (q) => { const s = stain(q), up = smooth(0.7, tall + 0.4, s.y), near = Math.max(0, 1 - Math.abs(s.x - dx) / 1.3) * smooth(1.2, 2.3, s.y) * (s.z < 0 ? 1 : 0.3); return mild * clamp(0.14 + up * (0.25 + 0.75 * s.n) + near * 0.7, 0, 0.94); };
    carve(C, src, part[0][0], part[1][0], (m, s, inner, n) => {
      const [x, z] = F.to(m[0], m[2]); if (s === SURF.cloth && !inner) return null; if (s === SURF.ember && !inner) return null; if (st.rule) { const r = st.rule(x, m[1] - fl, z, s, inner, n, () => stain(m).n); if (r !== undefined) return r; }
      const over = m[1] > eaves - 0.35, gone = (x2, z2) => over && st.roof(x2, z2);
      if (s === SURF.thatch && Math.abs(x) < w + 0.8 && Math.abs(z) < d + 0.9 && over) { if (gone(x, z)) return null; let e = 0; for (const [a, b] of [[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7], [1.3, 0], [-1.3, 0]]) if (gone(x + a, z + b)) e += 0.3; return [mild * clamp(0.25 + 0.4 * noise(m[0], m[2]) + e, 0, 0.98), s, inner || (!e && m[1] > eaves + 0.5) ? 0 : 0.16]; }
      if (!inner && !st.mild && s !== SURF.thatch && (Math.abs(x) > w + 0.7 || Math.abs(z) > d + 1.2)) return [0.66 + 0.3 * noise(m[0], m[2]), s];   /* its garden, scorched: the rows were green (Session 3790) */
      if (s === SURF.window) return [0.9, SURF.plain];
      return inner ? [0, s, 0, true] : [sootAt, s];
    }, (q, s) => { if (s !== SURF.thatch) return 1; const [x, z] = F.to(q[0], q[2]); return q[1] > eaves - 0.35 && st.roof(x, z) ? 0 : 1; }, st.room ? 'in' : true);
    if (h.id !== 'edna') { M.at(h.x, eaves - 0.05, h.z, h.yaw).ink(INK.coal, SURF.wood, 0.2).box(0, 0, 0, w - 0.05, 0.03, d - 0.05); }
    if (h.id !== 'c6') rafters(M, E, h, gy, w, d, eaves, [-1, 1], st, R, (x, z) => st.roof(x, z));
    return;
  }
  const pale = (q) => { const s = stain(q), t = top(s.x, s.z); return clamp(0.35 + 0.5 * smooth(0.2, 2.2, s.y) * (0.5 + s.n) + 0.6 * smooth(0.9, 0.1, t - q[1]) + 0.25 * (s.n - 0.5), 0.2, 1); };
  carve(C, src, part[0][0], part[1][0], (m, s, inner, n) => {
    const [x, z] = F.to(m[0], m[2]), y = m[1] - fl, own = foot(x, z), out = !own && Math.abs(z) > d + 0.2 && (z < -d - 0.95 || Math.abs(x) > w + 0.2 || z > d + 0.95);
    if (s === SURF.cloth || s === SURF.ember || s === SURF.pane) return null;
    if (inner) { if (n[1] > 0.9 && y > -0.05 && y < 0.09 && own) return [0.72 + 0.2 * noise(m[0], m[2]), s]; if (s === SURF.stone && chim(x, z) && y < Math.min(3, st.chim)) return [0.72, s]; return null; }
    if (s === SURF.thatch) return null;
    if (own || !out) {
      if (y < 0.03 && s === SURF.stone) return [n[1] > 0.9 ? 0.8 : 0.3 + 0.3 * noise(m[0], m[1] * 2), s];
      if (s === SURF.stone && chim(x, z)) return m[1] < fl + st.chim ? [clamp(0.35 + 0.3 * noise(m[0] * 2, m[1]), 0, 1), s] : null;
      if (s === SURF.thatch) return null;
      if (st.door && z < -d + 0.12 && Math.abs(x - dx) < 0.54 && y < 2.0 && y > 0) return null;
      if (s === SURF.window || m[1] > top(clamp(x, -w, w), clamp(z, -d, d)) + (s === SURF.wood ? 0.35 * noise(x * 5, z * 5) : 0)) return null;
      return s === SURF.plaster ? [pale, s, 0.2] : s === SURF.wood ? [0.93, s] : [0.7, s];
    }
    /* what stood about it: its fence, its bench, its barrels; the forge's lean-to */
    if (h.id === 'forge') { const k = Math.hypot(m[0] - SITES.anvil.x, m[2] - SITES.anvil.z); if (k < 0.9) return y < 0.42 ? [0.55, s] : [0, s, 0, false, 2.4];   /* Bram's anvil, the one clean thing there */ if (y > 1.3 && s !== SURF.stone && !(x < 0 && y < 1.75)) return null; return [s === SURF.stone ? 0.45 : 0.9, s]; }
    if (h.id === 'inn' && y > 1.6) return x > dx - 1.75 && y < 2.8 ? null : [0.85, s];
    if (y > -0.3 + 1.1 * noise(m[0] * 0.7, m[2] * 0.7) + 0.35) return null; return [0.86, s];
  }, (q, s) => { if (s === SURF.stone) { const [x, z] = F.to(q[0], q[2]); return chim(x, z) && q[1] > fl + st.chim ? 0 : 1; } if (s !== SURF.plaster && s !== SURF.wood) return 1; const [x, z] = F.to(q[0], q[2]); if (st.door && z < -d + 0.12 && foot(x, z) && Math.abs(x - dx) < 0.54 && q[1] < fl + 2) return 0; return !foot(x, z) || q[1] < top(clamp(x, -w, w), clamp(z, -d, d)) ? 1 : 0; });
  /* its solids: the walls as high as they stand, its chimney, and its floor to walk on */
  Z.floor(h.x, h.z, w + 0.1, d + 0.1, h.yaw, fl);
  const run = (n, at, hx, hz) => { for (let i = 0; i < n; i++) { const [x, z] = at((i + 0.5) / n), t = top(x, z), open = z < -d + 0.35 && Math.abs(x - dx) < 0.62; if (t - fl > 0.45 && !open) { const q = F.out(x, z); Z.box(q[0], q[1], hx(n), hz(n), h.yaw, gy - 1, Math.min(t, eaves + 3)); } } };
  const nx = Math.round(h.w / 0.6), nz = Math.round(h.d / 0.6);
  for (const s of [-1, 1]) { run(nx, (u) => [-w + u * h.w, s * (d - 0.1)], (n) => h.w / n / 2, () => 0.14); run(nz, (u) => [s * (w - 0.1), -d + u * h.d], () => 0.14, (n) => h.d / n / 2); }
  { const q = F.out(w - 0.55, d * 0.15); Z.box(q[0], q[1], 0.45, 0.45, h.yaw, gy - 1, fl + Math.min(st.chim, tall + 3)); }
  if (st.chim > 2) { const t = Math.min(st.chim, tall + 0.9); M.at(h.x, fl, h.z, h.yaw).ink(INK.stone, SURF.stone, 0.15).box(w - 0.55, t / 2, d * 0.15, 0.41, t / 2, 0.41); }   /* the chimney's shaft, which was behind the wall */
  if (st.rafters) rafters(M, E, h, gy, w, d, eaves, st.rafters, st, R, null);
  /* the floor under what came down on it: ash in drifts, and beams across one another */
  for (let i = 0; i < 26; i++) { const r = R.range(0.35, 0.95), x = R.range(-w + 0.3 + r, w - 0.3 - r), z = R.range(-d + 0.3 + r, d - 0.3 - r), q = F.out(x, z); M.at(q[0], fl - 0.05, q[1], R.range(0, 6)).ink(R.pick([INK.ashD, INK.char, INK.ash, INK.coal]), SURF.plain, 0.25).drum(0, 0, 0, r, r * 0.35, R.range(0.12, 0.3), 7, true, 0.6); }
  for (let i = 0; i < st.fallen; i++) {
    const x = R.range(-w + 1, w - 1), z = R.range(-d + 0.9, d - 0.9), l = R.range(1.0, Math.min(2.3, d - 0.4)), up = R.range(0.1, 0.42), q = F.out(x, z), yaw = R.range(0, PI);
    const a = [-l, 0.14, 0], b = [l, 0.14 + (i % 3 ? 0 : up * 2.4), 0]; M.at(q[0], fl, q[1], yaw); beam(M, a, b, 0.085, INK.char); E.on(M.m, a, b, 0.09, R, st.embers);
  }
  if (h.id === 'forge') for (const [k, l] of [[-3.2, 0.5], [0.4, 0.35], [3.1, 0.7]]) { const q = F.out(k, -d - 2 - l); M.at(q[0], gy, q[1], h.yaw + k); beam(M, [-1.9, 0.12, 0], [1.6, 0.16 + l * 0.6, 0.2], 0.08, INK.char); E.on(M.m, [-1.9, 0.12, 0], [1.6, 0.16 + l * 0.6, 0.2], 0.085, R, 1); }
  if (st.door) { /* a door, open on nothing */
    const q = F.out(dx - 0.5, -d + 0.02); M.at(q[0], fl, q[1], h.yaw + 1.15).ink(0x4b3420, SURF.wood, 0.1); for (let i = 0; i < 4; i++) M.box(0.13 + i * 0.25, 1.0, 0, 0.12, 0.97, 0.03, 0, 0.35); M.ink(INK.iron).box(0.5, 0.4, -0.04, 0.46, 0.05, 0.012).box(0.5, 1.6, -0.04, 0.46, 0.05, 0.012).box(0.88, 1.02, -0.05, 0.03, 0.03, 0.02);
    const e = F.out(dx - 0.5 + 0.5 * Math.cos(1.15), -d - 0.5 * Math.sin(1.15)); Z.box(e[0], e[1], 0.5, 0.05, h.yaw + 1.15, gy - 1, fl + 2); }
}
/* what is left of a roof's frame, between two shares of its length: pairs of rafters, some short, some gone, and a piece of the ridge */
function rafters(M, E, h, gy, w, d, eaves, [a, b], st, R, only) {
  const rise = d * 1.1 + 0.25, n = Math.round(h.w * (b - a) / 2 / 0.95), y0 = eaves - gy - 0.08; let from = null, to = null;
  M.at(h.x, gy, h.z, h.yaw);
  for (let i = 0; i <= n; i++) { const x = (a + (b - a) * i / n) * (w - 0.12); for (const s of [-1, 1]) {
    if (only && !only(x, s * d * 0.5)) continue; const k = R.next ? R.next() : R.range(0, 1); if (k < 0.16) continue; const u = k < 0.42 ? R.range(0.3, 0.75) : 1, p = [x, y0, s * (d + 0.25)], q = [x + R.range(-0.05, 0.05), y0 + (rise + 0.1) * u, s * (d + 0.25) * (1 - u)];
    beam(M, p, q, 0.065, INK.char); E.on(M.m, p, q, 0.07, R, st.embers); if (u === 1) { from = from === null ? x : from; to = x; } } }
  if (from !== null && to > from + 0.5) { const p = [from - 0.15, y0 + rise + 0.05, 0], q = [to + 0.2, y0 + rise - 0.05, 0]; beam(M, p, q, 0.09, INK.char); E.on(M.m, p, q, 0.095, R, st.embers); }
}

/* ------- what still breathes in the beams: small faces laid on them, glowing and dying by turns */
class Embers {
  constructor() { this.p = []; this.a = []; this.v = new THREE.Vector3(); }
  on(m, a, b, r, R, k) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.round(l * 2.2 * k); for (let i = 0; i < n; i++) { const u = R.range(0.04, 0.96), s = R.range(0.05, 0.17), c = [0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * u), t = [0, 1, 2].map((q) => (b[q] - a[q]) / l), side = R.range(0, 1) < 0.5 ? 1 : -1, f = Math.hypot(t[0], t[2]) || 1, nx = -t[2] / f * side, nz = t[0] / f * side;
      this.face(m, [c[0] + nx * (r + 0.006), c[1], c[2] + nz * (r + 0.006)], t, s, r * R.range(0.4, 0.95), [nx, 0, nz], R.range(0, 100)); } }
  face(m, c, t, s, hh, n, ph) { const u = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]], C = (i, j) => { this.v.set(c[0] + t[0] * s * i + u[0] * hh * j, c[1] + t[1] * s * i + u[1] * hh * j, c[2] + t[2] * s * i + u[2] * hh * j).applyMatrix4(m); this.p.push(this.v.x, this.v.y, this.v.z); this.a.push(i, j, ph); }; C(-1, -1); C(1, -1); C(1, 1); C(-1, -1); C(1, 1); C(-1, 1); }
  /* a bed of them on the ground */
  bed(x, y, z, r, n, R) { const m = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const a = R.range(0, 6.28), q = r * Math.sqrt(R.range(0, 1)), k = R.range(0, 6.28); this.face(m, [x + Math.cos(a) * q, y + R.range(0.01, 0.06), z + Math.sin(a) * q], [Math.cos(k), 0, Math.sin(k)], R.range(0.05, 0.16), R.range(0.03, 0.08), [0, 1, 0], R.range(0, 100)); } }
}

/* ------- the small things. None of them is explained */
function bucket(M, x, z, tipped, yaw) { const y = H(x, z); M.at(x, y, z, yaw).ink(INK.raw, SURF.wood, 0.1); if (tipped) { M.log(0, 0.16, 0, 0.16, 0.16, 9); M.ink(INK.iron).log(-0.09, 0.16, 0, 0.166, 0.012, 9).log(0.09, 0.16, 0, 0.166, 0.012, 9); M.ink(0x2a2622, SURF.plain).drum(0.42, 0.004, 0, 0.34, 0.3, 0.008, 9); } else { M.drum(0, 0, 0, 0.13, 0.17, 0.32, 9, false); M.ink(0x1b2226).drum(0, 0.2, 0, 0.14, 0.14, 0.01, 9); M.ink(INK.iron).drum(0, 0.06, 0, 0.142, 0.146, 0.025, 9, false).drum(0, 0.24, 0, 0.163, 0.167, 0.025, 9, false).box(0, 0.36, 0, 0.165, 0.008, 0.008); } }
function doll(M, x, y, z, yaw) { M.at(x, y, z, yaw).ink(0x5e2a24, SURF.cloth, 0.05).box(0, 0.045, 0, 0.05, 0.035, 0.075); M.ink(0x8d7f66, SURF.cloth, 0.05).box(0, 0.05, -0.115, 0.036, 0.036, 0.036).box(-0.075, 0.035, -0.045, 0.035, 0.014, 0.014, 0.5).box(0.08, 0.03, -0.02, 0.036, 0.014, 0.014, -0.7).box(-0.025, 0.03, 0.11, 0.015, 0.014, 0.04).box(0.028, 0.03, 0.105, 0.015, 0.014, 0.04, 0.3); M.ink(0x5a3a1e, SURF.thatch).box(0, 0.075, -0.125, 0.04, 0.018, 0.04); }

/* the third stall, on its side: its counter's top to the square, two posts along the ground, and its cloth half burned beside it */
function spilt(M, E, R, p) {
  const y = H(p.x, p.z); M.at(p.x, y, p.z, p.yaw); M.ink(0x4d3a28, SURF.wood, 0.2); for (let i = 0; i < 4; i++) M.box(0, 0.16 + i * 0.29, -0.35, 1.5, 0.135, 0.035); M.ink(INK.char, SURF.wood, 0.2).box(-1.3, 0.55, 0.05, 0.05, 0.55, 0.4).box(1.3, 0.4, 0.05, 0.05, 0.4, 0.4);
  for (const x of [-1.35, 1.2]) { const a = [x, 0.09, 0.2], b = [x + 0.25, 0.1, 2.3]; beam(M, a, b, 0.055, INK.char); E.on(M.m, a, b, 0.057, R, 0.8); }
  /* the cloth: striped, laid over the ground from the posts, its far edge burned away */
  const n = 14, m = 7, at = (i, j) => { const u = i / n, v = j / m, lx = -2.3 + 4.4 * u + 0.3 * noise(v * 4, 3), lz = -0.75 - 2.0 * v * (0.7 + 0.5 * noise(u * 5, 9)); return [lx, 0.05 + 0.16 * noise(u * 7, v * 5) * (1 - v * 0.6) + (v < 0.2 ? 0.34 * (1 - v / 0.2) : 0), lz]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const k = j / m + 0.55 * noise(i * 0.6, j * 0.6 + 4) - 0.25; if (k > 0.86) continue; M.ink(k > 0.66 ? INK.coal : k > 0.5 ? 0x4a3524 : i % 2 ? 0xb9aa8a : 0x3f6488, SURF.cloth, 0.06); const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); M.quad(a, b, c, d); }
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw); Z.box(p.x - 0.35 * s, p.z - 0.35 * c, 1.5, 0.2, p.yaw, y - 1, y + 1.2);
}
/* the bench from beside the well, on its back */
const benchOver = (M) => { const x = -28.6, z = 160.6; M.at(x, H(x, z), z, 1.05).ink(0x5b452f, SURF.wood, 0.1).box(0, 0.21, 0, 0.95, 0.2, 0.035).box(-0.72, 0.2, 0.24, 0.05, 0.17, 0.22).box(0.72, 0.2, 0.24, 0.05, 0.17, 0.22); };
/* the market as the fire left it (it was not raised that morning in the ordinary week: a draft): counters burned through, posts
   short, one trestle still laid. They stand where the traders' pitches are, at the square's east rim, and are cover there */
function stalls(M, E, R) {
  PITCHES.forEach((p, i) => { if (i === 2) { spilt(M, E, R, p); return; } const y = H(p.x, p.z), hs = [[1.9, 0.7, 2.1, 1.2], [0.5, 2.0, 0.9, 1.7], [2.1, 1.6, 0.4, 0.8]][i]; M.at(p.x, y, p.z, p.yaw);
    [[-1.5, -0.8], [1.5, -0.8], [1.5, 0.9], [-1.5, 0.9]].forEach(([a, b], k) => { const q0 = [a, -0.1, b], q1 = [a + 0.05, hs[k], b]; beam(M, q0, q1, 0.05, INK.char); E.on(M.m, q0, q1, 0.052, R, 0.5); });
    if (i === 1) { beam(M, [-1.5, 0.08, 0.9], [1.4, 1.62, 0.95], 0.045, INK.char); M.ink(INK.char, SURF.wood, 0.3).box(-0.5, 0.42, -0.75, 1.0, 0.035, 0.32).box(-1.3, 0.2, -0.75, 0.05, 0.22, 0.28).box(0.35, 0.2, -0.75, 0.05, 0.22, 0.28); }
    else { M.ink(INK.char, SURF.wood, 0.3).box(0, 0.84, -0.85, 1.5, 0.035, 0.32).box(0, 0.45, -1.1, 1.45, 0.38, 0.03).box(-1.35, 0.42, -0.85, 0.05, 0.42, 0.3).box(1.35, 0.42, -0.85, 0.05, 0.42, 0.3); M.ink([0x9a6a2c, 0, 0x3c5870][i], SURF.cloth, 0.1).quad([-1.5, 0.05, 1.5], [0.2, 0.04, 1.9], [0.7, 0.05, 0.9], [-1.2, 0.09, 0.7], 0.35, 0.2, 0.6, 0.3); }
    for (let k = 0; k < 7; k++) M.ink(R.pick([INK.ashD, INK.coal, INK.char]), SURF.plain, 0.3).drum(R.range(-1.3, 1.3), 0, R.range(-0.6, 1.2), R.range(0.2, 0.5), 0.1, R.range(0.06, 0.16), 6, true, 0.6);
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw); Z.box(p.x - 0.85 * s, p.z - 0.85 * c, 1.55, 0.36, p.yaw, y - 1, y + (i === 1 ? 0.5 : 0.9)); });
}
/* a gable come down whole into the way from the south, plaster up: something to stand behind */
export const GABLE = { x: -44.6, z: 169.2, yaw: 0.35 };
function gable(M, E, R) {
  const g = GABLE, y = H(g.x, g.z), w = 3.1, hgt = 3.0, th = 0.13, T = 0.52, up = (v) => 0.28 + v * T;   /* it lies propped on its own rubble, its foot on the ground and its point in the air */
  M.at(g.x, y, g.z, g.yaw); const A = (x, v, k = 0) => [x, up(v) * hgt * 0.62 + k * th, (v - 0.4) * hgt * 0.9];
  M.ink(INK.plaster, SURF.plaster, 0.1).tri(A(w, 0, 1), A(-w, 0, 1), A(0, 1, 1), 0.5, 0.75, 0.2); M.ink(INK.coal, SURF.wood).tri(A(-w, 0, -1), A(w, 0, -1), A(0, 1, -1));
  for (const [p, q] of [[A(-w, 0), A(w, 0)], [A(-w, 0), A(0, 1)], [A(w, 0), A(0, 1)], [A(0, 0), A(0, 1)], [A(-w * 0.5, 0.0), A(-w * 0.5, 0.5)], [A(w * 0.5, 0), A(w * 0.5, 0.5)]]) { beam(M, p, q, 0.15, INK.char); E.on(M.m, p, q, 0.152, R, 0.35); }
  for (let i = 0; i < 22; i++) { const x = R.range(-w, w), z = R.range(-1.2, 1.5), s = R.range(0.12, 0.34); M.ink(R.pick([INK.stone, INK.ashD, INK.char, INK.plaster]), SURF.stone, 0.2).box(x, s * 0.5, z, s, s * 0.7, s * 0.8, R.range(0, 3)); }
  Z.box(g.x, g.z, w * 0.82, 1.25, g.yaw, y - 1, y + 1.45);
}
function about(C, M, E, src, R) {
  const part = G.builtOf.vale.parts.about, near = (m, s, r) => Math.hypot(m[0] - s.x, m[2] - s.z) < r, stall = SITES.stall, well = SITES.well;
  carve(C, src, part[0][0], part[1][0], (m, s, inner, n) => {
    const y = m[1] - H(m[0], m[2]); if (s === SURF.ember) return null;
    if (near(m, well, 1.9)) { if (s === SURF.thatch || (y > 2.45 && s === SURF.wood)) return null; return [s === SURF.stone ? 0.22 : s === SURF.wood ? 0.75 : 0.2, s]; }   /* the well stands; its little roof does not */
    if (s === SURF.cloth) return null;
    if (near(m, stall, 3.6)) return y > (m[0] < stall.x ? 1.7 : 0.95) + 0.3 * noise(m[0] * 4, m[2] * 4) ? null : [0.92, s];
    if (near(m, { x: -47.5, z: 163 }, 1.4) || near(m, { x: -48, z: 172.8 }, 1.9) || near(m, { x: -36.5, z: 162.5 }, 1.2)) return null;   /* a post, a crate and a bench out of the clear ground */
    if (near(m, { x: -41, z: 172.2 }, 3.2)) return s === SURF.thatch ? null : [0.9 - 0.25 * noise(m[0], m[2]), s];   /* the cart */
    if (near(m, SITES.board, 1.4)) return s === SURF.plain ? null : [0.3 * smooth(1, 2.2, y) + 0.62, s];
    return y > 1.5 + 2.2 * noise(m[0] * 0.13, m[2] * 0.13) ? null : [0.72, s];
  });
  stalls(M, E, R); gable(M, E, R); benchOver(M);
  /* what the wind and the night have strewn: ash in drifts, bits of thatch and lath; almost nothing in the clear ground */
  for (let i = 0; i < 420; i++) {
    const a = R.range(0, 6.283), q = 6 + 58 * Math.sqrt(R.range(0, 1)), x = -44 + Math.cos(a) * q, z = 160 + Math.sin(a) * q * 0.85, in0 = Math.hypot(x - SQUARE.x, z - SQUARE.z) < SQUARE.r; if (HOUSES.some((h) => { const [u, v] = frameOf(h).to(x, z); return Math.abs(u) < h.w / 2 + 0.5 && Math.abs(v) < h.d / 2 + 0.5; })) continue;
    const y = H(x, z), y2 = H(x + 0.6, z), y3 = H(x, z + 0.6); M.at(x, y, z, R.range(0, 6.28));
    if (!in0 && i % 3 === 0) { const r = R.range(0.4, 1.2); if (Math.abs(y2 - y) + Math.abs(y3 - y) < 0.12) drift(M, x, z, r, R.range(0.16, 0.26) * (0.5 + 0.6 * r), R); }
    else { const l = R.range(0.08, in0 ? 0.16 : 0.42), t = R.range(0.012, 0.03); M.ink(R.pick([INK.coal, INK.char, INK.char, INK.wood]), SURF.wood, 0.2).box(0, t, 0, l, t, t * 1.6, 0); if (!in0 && i % 11 === 0) E.on(M.m, [-l, t, 0], [l, t, 0], t * 1.7, R, 3); }
  }
  /* a line of buckets from the well to the inn's door, as they were put down */
  const a = [-35.2, 167.4], b = [-55.2, 174.6]; for (let i = 0; i < 9; i++) { const u = i / 8, x = a[0] + (b[0] - a[0]) * u + R.range(-0.25, 0.25), z = a[1] + (b[1] - a[1]) * u - 1.6 * Math.sin(u * PI) + R.range(-0.25, 0.25); if (Math.hypot(x - GABLE.x, z - GABLE.z) < 3.1 || Math.hypot(x + 41, z - 172.2) < 1.8) continue; bucket(M, x, z, i === 3 || i > 5, R.range(0, 6)); }
  /* on the oratory's step */
  { const F = frameOf(ORATORY), q = F.out(1.15, -ORATORY.d / 2 - 1.05); doll(M, q[0], H(ORATORY.x, ORATORY.z) + 0.205, q[1], 2.2);   /* on the lower of its two steps: it lay on the land, inside the stone, and nobody could see it (Session 3790) */ }
  /* washing still pegged by the house with the shutters to, and grey */
  { const x0 = -133.5, z0 = 168.5, x1 = -129.5, z1 = 171.5, y0 = H(x0, z0), y1 = H(x1, z1); M.at(0, 0, 0); beam(M, [x0, y0, z0], [x0, y0 + 1.9, z0], 0.05, INK.wood); beam(M, [x1, y1, z1], [x1, y1 + 1.9, z1], 0.05, INK.wood); const L = (u, k) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + 1.85 - 0.3 * Math.sin(u * PI) - k, z0 + (z1 - z0) * u]; for (let i = 0; i < 8; i++) beam(M, L(i / 8, 0), L((i + 1) / 8, 0), 0.008, INK.ash);
    for (const [u, v, k, c] of [[0.14, 0.34, 0.8, 0x9a968e], [0.42, 0.52, 0.42, 0x8c7f72], [0.6, 0.84, 0.95, 0x8f8f92]]) M.ink(c, SURF.cloth, 0.05).cloth(L(u, 0.02), L(v, 0.02), L(v, k), L(u, k), 0.8); }
  /* the shutters of the house hardly touched, closed */
  { const h = HOUSES.find((q) => q.id === 'c6'), y = H(h.x, h.z) + BASE, w = h.w / 2, d = h.d / 2, dx = doorX(h); M.at(h.x, y, h.z, h.yaw).ink(0x4a4a34, SURF.wood, 0.12); const pair = (x, z) => { for (const s of [-1, 1]) M.box(x + s * 0.19, 1.4, z, 0.18, 0.42, 0.03); }; for (const s of [-1, 1]) { const x = s * w * 0.62; if (Math.abs(x - dx) > 0.52 + 0.7) pair(x, -d - 0.1); pair(s * w * 0.5, d + 0.1); } }
  /* the fires that are left */
  FIRES.forEach((f) => { const y = f.up !== undefined ? H(f.of[0], f.of[1]) + f.up : H(f.x, f.z); f.y = y + 0.25; E.bed(f.x, y, f.z, f.r * 1.1, 40, R); });
}
/* fire still in three places: the inn's fallen floor, the forge, the shop. And where smoke goes up from */
export const FIRES = [{ x: -62.4, z: 181.0, up: 0.62, of: [-61, 177], r: 1.0, zone: '' }, { x: -13.2, z: 128.2, up: 0.6, of: [-15, 126], r: 0.75, zone: '' }, { x: -27.6, z: 189.2, up: 0.6, of: [-29, 187], r: 0.6, zone: '' }];
/* where a beam may be heard to settle */
const SMOKES = [[-61, 178, 1.6], [-14.5, 127, 1.4], [-28, 187.5, 1], [-106, 141.5, 0.8], [-63, 215, 0.7], [-27, 223, 0.6], [1, 165.5, 0.6]].map(([x, z, k]) => ({ x, z, k, y: 0, zone: '' }));

/* the oratory stands: smoke has been up its walls, and some of its slates are on the grass */
function oratory(C, M, R) {
  const h = ORATORY, F = frameOf(h), gy = H(h.x, h.z), src = G.builtOf.vale.group.children.find((m) => m.name === 'oratory').geometry.attributes, d = h.d / 2, w = h.w / 2;
  carve(C, src, 0, src.position.count, (m, s, inner, n) => {
    if (inner) return [0, s, 0, true]; if (s === SURF.ember || s === SURF.window || s === SURF.pane) return [0, s];
    const [x, z] = F.to(m[0], m[2]), y = m[1] - gy; if (Math.abs(x) > w + 1 || Math.abs(z) > d + 1) return [0.25 * noise(m[0], m[2]), s];
    return [(q) => { const [a, b] = F.to(q[0], q[2]), t = q[1] - gy, nn = noise(q[0] * 0.7 + t * 0.4, q[2] * 0.7), door = b < -d + 0.6 ? Math.max(0, 1 - Math.abs(a) / 1.5) * smooth(1.6, 3.0, t) : 0, side = Math.abs(a) > w - 0.6 ? smooth(1.4, 3.6, t) * smooth(0.35, 0.75, nn) : 0, roof = t > 3.6 ? 0.2 + 0.5 * nn : 0; return clamp(0.12 + door * 0.85 + side * 0.8 + roof, 0, 0.92); }, s];
  }, null, true);
  for (let i = 0; i < 46; i++) { const s = R.range(0, 1) < 0.5 ? -1 : 1, q = F.out(s * (h.w / 2 + R.range(0.7, 1.9)), R.range(-h.d / 2, h.d / 2)), y = H(q[0], q[1]); M.at(q[0], y, q[1], R.range(0, 6)).ink(R.pick([0x4c4e55, 0x3a3b41, 0x2a2a2e]), SURF.plain, 0.15).box(0, 0.02, 0, R.range(0.09, 0.17), 0.012, R.range(0.08, 0.13)); }
}

/* ------- putting one village by and standing the other in its place */
let made = null, on = false, settleT = 9;
const kept = { fires: [], folk: [] };
const STANDS = (id) => id === 'oratory' || (STATE[id] && STATE[id].stands);
function make() {
  const V = G.builtOf.vale, src = V.group.children.find((m) => m.name === 'village').geometry.attributes, R = rng('ashenmoor:burned'), n0 = Z.n, f0 = Z.floors.length, g = new THREE.Group(), C = new Cut(), M = new Mesher(3687), E = new Embers(); g.name = 'burned';
  for (const h of HOUSES) if (STATE[h.id]) house(C, M, E, h, src, R);
  about(C, M, E, src, R); oratory(C, M, R);
  /* the two that are let into: Edna's house, with what came down in it and the door that hangs in it (burned-edna.js), and the oratory's door, barred from within (burned-doors.js; Session 3790) */
  const eh = HOUSES.find((q) => q.id === 'edna'), ek = { M, E, R: rng('burned:edna'), Z, h: eh, gy: H(eh.x, eh.z), out: frameOf(eh).out, group: g }; ednaRoom(ek); Edna.build(ek);
  Oratory.build({ M, Z, h: ORATORY, gy: H(ORATORY.x, ORATORY.z), out: frameOf(ORATORY).out, door: V.doors.find((o) => o.id === 'oratory') });
  g.add(C.mesh('burned:houses'), M.mesh('burned:about')); made = { g, floors: Z.floors.slice(f0), solids: [], old: [], oldFloors: [], air: new Air(E) }; g.add(made.air.group); made.all = new THREE.Group(); made.all.add(g); G.scene.add(made.all);
  for (const s of SMOKES) s.y = H(s.x, s.z) + 1.2;
  /* whose each solid is, by its number: the new ones, and the old ones that are put by */
  const gone = []; for (const id in V.parts) if (!STANDS(id)) gone.push([V.parts[id][0], V.parts[id][1], id]);
  const table = ednaGone(eh, ek.out), seen = new Set(); for (const a of Z.grid.values()) for (const it of a) { if (seen.has(it)) continue; seen.add(it); if (it.id >= n0) made.solids.push(it); else if (table(it)) made.old.push(it); else if (gone.some(([p, q]) => it.id >= p[1] && it.id < q[1])) { if (Math.hypot(it.x - SITES.well.x, it.z - SITES.well.z) < 0.2 || (Math.hypot(it.x - SITES.anvil.x, it.z - SITES.anvil.z) < 0.2) || (Math.hypot(it.x + 41, it.z - 172.2) < 0.2) || Math.hypot(it.x - SITES.stall.x, it.z - SITES.stall.z) < 0.2) continue; made.old.push(it); } }
  for (const [p, q] of gone) made.oldFloors.push(...Z.floors.slice(p[2], q[2])); for (const f of made.oldFloors) f.in0 = f.in;
}
const never = () => false;
function set(want) {
  on = want; if (want && !made) make(); const V = G.builtOf.vale;
  for (const m of V.group.children) if (m.name === 'village' || m.name === 'vale-room' || m.name === 'oratory') m.visible = !want;
  for (const o of V.doors) { const id = o.id.split(':')[0]; if (STATE[id] && (!STANDS(id) || id === 'edna')) o.mesh.visible = !want; o.barred = want && id === 'edna'; }
  for (const h of HOUSES) if (STATE[h.id] && !STANDS(h.id)) { if (want) RAZED.add(h.id); else RAZED.delete(h.id); }
  if (made) { made.g.visible = want; for (const it of made.solids) it.dead = !want; for (const it of made.old) { if (want) it.was = it.dead; it.dead = want || it.was; } for (const f of made.floors) { f.gone = !want; f.in = want ? undefined : never; } for (const f of made.oldFloors) { f.gone = want; f.in = want ? never : f.in0; } }
  if (want && !made.held) { made.held = true; for (const _ of topSteps(made.all, Z)); }   /* what is left standing holds a foot as it is drawn (tops.js; Session 4085): asked once the village's own is put by, and hidden with it */
  sootWalls(want, (id) => STATE[id] && !STATE[id].mild);   /* the garden walls stand as they did, black where a house burned by them (Session 4193) */
  sootGreen(want, (id) => STATE[id] && !STATE[id].mild);   /* and so does what stands in the gardens; the leaves are burned off by their own shader (Session 4194) */
  Edna.free = false; if (made) { if (want) Edna.stand(); Oratory.set(want); }
  if (want) {
    for (const k of ['fires', 'lamps', 'smokes']) for (const f of G.fx[k]) if (f.zone === 'vale' && inVillage(f.x, f.z)) { if (Math.hypot(f.x - ORATORY.x, f.z - ORATORY.z) < 8 || (Math.hypot(f.x + 80, f.z - 141) < 5 && k !== 'lamps')) continue; f.zone = ''; kept.fires.push(f); }
    for (const [k, L] of [['fires', FIRES]]) for (const f of L) { f.zone = 'vale'; if (!G.fx[k].includes(f)) G.fx[k].push(f); }
    /* its people: gone, or not to be seen, but for one, whom the canon puts at the oratory's altar */
    for (const f of [...G.folk, ...G.town]) { if (f.apart || /^(captain|guard)/.test(f.id)) continue; const o = { f, zone: f.zone, day: f.day, x: f.pos.x, y: f.pos.y, z: f.pos.z, yaw: f.yaw, mute: f.mute }; kept.folk.push(o); if (f.id === 'oswin') { const q = frameOf(ORATORY).out(0.2, 1.6); f.day = null; f.mute = true; f.pos.set(q[0], H(ORATORY.x, ORATORY.z) + 0.5, q[1]); f.pos.y = Z.groundAt(q[0], q[1], f.pos.y + 0.3); f.yaw = ORATORY.yaw + PI; } else { f.zone = ''; f.rig.root.visible = false; } }
    kept.patrol = G.patrolOff; G.patrolOff = true; G.burned = Burned;
  } else {
    for (const f of kept.fires) f.zone = 'vale'; for (const f of FIRES) f.zone = '';
    for (const o of kept.folk) { const f = o.f; f.zone = o.zone; f.day = o.day; f.mute = o.mute; f.pos.set(o.x, o.y, o.z); f.yaw = o.yaw; }
    kept.fires.length = kept.folk.length = 0; G.patrolOff = kept.patrol; G.burned = null;
  }
  U.uBurn.value.set(BURN.x, BURN.z, 1 / BURN.rx, 1 / BURN.rz); U.uBurnK.value = want ? 1 : 0; U.uSmoke.value.set(-48, 162, 88, want ? 0.02 : 0); U.uSmokeB.value.set(8.0, -0.022, -0.01, 1.35);
  if (G.flora) G.flora.lastX = 1e9;
}
/* and after: with the Faolchú down (actors/faolchu-square.js; Session 3690) the smoke thins, the sun comes through it and one bird is
   heard. It is read off the world (who is dead), so it holds over a save */
const ended = () => !!(flag('faolchu') && S.w.dead['faolchu:0']);
export const Burned = {
  over: 0, birdT: 9,   /* how far the morning has cleared, and when the bird is next heard */
  k: 0,   /* how near the village the eye is, 0 to 1 */
  get on() { return on; },
  /* Edna's door, for those who may go in to her (world/act-one-people.js; Session 3700) */
letIn(k) { Edna.free = !!k; if (made) Edna.stand(); }, Edna,
  /* a spot of the village's that is not there to use: all of them, but the oratory's own */
  off: (s) => inVillage(s.x, s.z) && Math.hypot(s.x - ORATORY.x, s.z - ORATORY.z) > 8,
  update(dt, camera) {
    const want = G.zone === 'vale' && !!flag('burned'); if (want !== on) { set(want); this.over = want && ended() ? 1 : 0; this.birdT = 9; } if (!on) return;
    if (ended()) { this.over = Math.min(1, this.over + dt / 24); if ((this.birdT -= dt) <= 0) { this.birdT = 15 + 14 * noise(G.t, 21); say('burned_bird', { x: ORATORY.x + 9, y: H(ORATORY.x, ORATORY.z) + 9, z: ORATORY.z - 14 }, 1); } } else this.over = 0;
    U.uSmoke.value.w = 0.02 * (1 - 0.72 * smooth(0, 1, this.over));
    if (G.sky.hour > MORNING && G.sky.hour < 17) G.sky.hour = MORNING;   /* it is always that morning: black ground has nothing to show under a high sun */
    const c = camera.position, k = smooth(190, 70, Math.hypot((c.x - BURN.x) * 0.85, c.z - BURN.z));
    made.air.update(dt, camera, roofOver('vale', c.x, c.y, c.z) ? 0 : k); this.light(k); this.k = k;
    Edna.tick(dt); Oratory.tick(dt); Ashes.tick(made.g);
    /* a beam settles, now and again */
    settleT -= dt; if (settleT <= 0 && k > 0.5) { settleT = 11 + 17 * noise(G.t, 4); const f = SMOKES[Math.floor(noise(G.t, 9) * 5) % 5]; say('burned_settle', { x: f.x, y: f.y, z: f.z }, 0.9); }
  },
  /* the light in it: a brown sun, and less sky. It is by where you look from, so the rest of the vale keeps its own morning */
  light(k0) {
    if (k0 <= 0) return; const clear = smooth(0, 1, this.over), k = k0 * (1 - 0.3 * clear), s = G.sky, m = s.mat.uniforms, day = 1 - (s.night || 0), q = k * day, mix = (c, r, g, b, a) => { c.r += (r - c.r) * a; c.g += (g - c.g) * a; c.b += (b - c.b) * a; };
    const L = (c) => c.r * 0.3 + c.g * 0.55 + c.b * 0.15; let l;
    l = L(m.uZenith.value); mix(m.uZenith.value, l * 1.18, l * 0.98, l * 0.78, 0.78 * k); l = L(m.uHorizon.value); mix(m.uHorizon.value, l * 1.0, l * 0.79, l * 0.56, 0.8 * k); mix(m.uGlow.value, 0.95, 0.4, 0.13, 0.55 * q);
    l = L(m.uCloudLit.value); mix(m.uCloudLit.value, l * 0.95, l * 0.75, l * 0.54, 0.7 * k); l = L(m.uCloudDark.value); mix(m.uCloudDark.value, l * 0.75, l * 0.62, l * 0.5, 0.7 * k); m.uSunDisc.value *= 1 - 0.72 * q;
    s.sun.color.multiply(TMP.setRGB(1, 1 - 0.3 * q, 1 - 0.56 * q)); s.sun.intensity *= 1 - 0.34 * q * (1 - clear) + 0.12 * clear * day; s.hemi.intensity *= 1 - 0.2 * q; l = L(s.hemi.color); mix(s.hemi.color, l * 1.05, l * 0.97, l * 0.85, 0.7 * k);
    l = L(U.uFogColor.value); mix(U.uFogColor.value, l * 0.98, l * 0.76, l * 0.54, 0.9 * k); mix(U.uFogSun.value, 0.8, 0.42, 0.17, 0.5 * q); U.uFogDensity.value *= 1 + 4.2 * k * (1 - 0.6 * clear); U.uSunColor.value.copy(s.sun.color).multiplyScalar(s.sun.intensity);
  },
};
const TMP = new THREE.Color();
