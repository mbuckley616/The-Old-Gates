/* The far shore but for its tower (Session 4017; world/mark-landing.js): the landing in its cove with its jetty, its boats and the ship that is being broken; the stair of timber hung on the cliff's face; the walk
   along the edge under the heads of old ships; and what marks the road. Places are said by the line, `[s, w]` */
import { rng, lerp } from '../core/util.js';
import * as Land from './land.js';
import * as P from './mark-plan.js';
import { greyMesh } from './mark-grey.js';
import { C, S, Build } from './mark-landing-kit.js';
import { head, hulk, boat, planks, KINDS } from './mark-landing-prows.js';

export const JETTY = { s: 424, w0: 94, w1: 64, half: 1.7, y: 2.35 }, FIRE = [414, 106.5], HULK = { s: 438, w: 98, y: 5.2 };
/* the walk along the cliff's edge, from the stair's head to the tower's door; and the way from it to the road, so that one who comes by land need not go down to the water */
export const WALK = [[336, 95], [322, 99], [300, 101], [276, 103], [252, 101], [228, 103], [204, 102], [180, 101], [160, 103], [146, 102.4], [134, 102]], UPPER = [[332, 97], [344, 106], [358, 122], [368, 142], [384, 164], [400, 178], [411, 184]];
const g = (s, w) => { const p = P.on(s, w); return Land.heightAt(p[0], p[1]); };
/* where the cliff's face stands at a height: the first w at which the land is over y */
const faceAt = (s, y) => { for (let w = 78; w < 100; w += 0.25) if (g(s, w) > y) return w; return 100; };
const HW = 1.2, REST = 3.2, FLIGHTS = 4;
/* the stair's line: its foot by the jetty, then a flight and a landing in turn, each as near the rock as it clears it: [s, w, y] */
export function stairLine() {
  const a = [404, 85.6], y0 = g(...a) + 0.1, end = 337, y1 = g(end - 2, 95.5) + 0.06, run = (a[0] - end - REST * (FLIGHTS - 1)) / FLIGHTS, L = [[a[0], a[1], y0]]; let s = a[0], y = y0;
  for (let i = 0; i < FLIGHTS; i++) { s -= run; y += (y1 - y0) / FLIGHTS; const at = (q) => Math.min(...[-1.6, 0, 1.6].map((d) => faceAt(q + d, y - 0.55))) - HW - 0.45; if (i < FLIGHTS - 1) { const w = Math.min(at(s), at(s - REST)); L.push([s, w, y], [s - REST, w, y]); s -= REST; } else L.push([s, at(s), y]); }
  /* a flight that would cut the rock at its middle stands off from it */
  for (let i = 0; i + 1 < L.length; i += 2) for (let k = 0; k < 6; k++) { let over = 0; for (let t = 0.1; t < 1; t += 0.1) { const q = [0, 1, 2].map((j) => lerp(L[i][j], L[i + 1][j], t)); over = Math.max(over, q[1] + HW + 0.3 - faceAt(q[0], q[2] - 0.5)); } if (over <= 0) break; const n = i + 1 < L.length - 1 ? [i + 1, i + 2] : [i + 1]; for (const j of n) L[j][1] -= over; if (i) for (const j of [i, i - 1]) L[j][1] -= over * 0.5; }
  return L;
}
function rail(M, p, q, off) {   /* posts and two rails beside a length, `off` to its side, and solid */
  const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / 2)); for (let i = 0; i <= n; i++) { const x = lerp(p[0], q[0], i / n), y = lerp(p[1], q[1], i / n); M.ink(C.log2, S.wood).box(x, y + 0.45, off, 0.07, 0.65, 0.07); if (i < n) M.hard((x + lerp(p[0], q[0], (i + 1) / n)) / 2, y + (q[1] - p[1]) / n / 2 + 0.4, off, Math.abs(q[0] - p[0]) / n / 2 + 0.02, Math.abs(q[1] - p[1]) / n / 2 + 0.6, 0.06); }
  for (const k of [0.55, 1.05]) M.ink(k > 1 ? C.log2 : C.grey, S.wood).beam([p[0], p[1] + k, off], [q[0], q[1] + k, off], 0.09);
}
export function cliffStair(M, T) {
  const R = rng('mark:cliffstair'), L = stairLine();
  for (let i = 0; i + 1 < L.length; i++) {
    const a = L[i], b = L[i + 1], pa = P.on(a[0], a[1]), pb = P.on(b[0], b[1]), dx = pb[0] - pa[0], dz = pb[1] - pa[1], len = Math.hypot(dx, dz), yaw = Math.atan2(-dz, dx), flat = i % 2, sd = -1;   /* own x is the way up; the rock is on own -z */
    for (const B of [M, T]) B.at((pa[0] + pb[0]) / 2, 0, (pa[1] + pb[1]) / 2, yaw); const h = len / 2;
    if (flat) { M.stand(0, a[2], 0, h + 0.3, HW + 0.05); for (let x = -h; x < h - 0.1; x += 0.3) T.ink(R.pick([C.plank, C.grey, C.plank2]), S.wood, 0.12).box(x + 0.15, a[2] - 0.06, 0, 0.14, 0.06, HW); }
    else { const n = Math.round((b[2] - a[2]) / 0.24); M.climb(0, 0, h, HW, a[2], b[2]); for (let k = 0; k < n; k++) { const x = lerp(-h, h, (k + 0.5) / n), y = lerp(a[2], b[2], (k + 1) / n); T.ink(R.pick([C.plank, C.grey, C.plank2]), S.wood, 0.12).box(x, y - 0.05, 0, len / n / 2 + 0.02, 0.05, HW); if (R() < 0.7) M.ink(C.snow, 0, 0.03).box(x, y + 0.012, sd * (HW - 0.3 - R() * 0.2), len / n / 2, 0.02, 0.28 + R() * 0.15); } for (const z of [-HW + 0.1, HW - 0.1]) M.ink(C.log2, S.wood).beam([-h, a[2] - 0.24, z], [h, b[2] - 0.24, z], 0.14, 0.34); }
    rail(M, [-h, a[2], 0], [h, b[2], 0], HW + 0.02); if (i !== L.length - 2) rail(M, [-h + (i ? 0 : 1), i ? a[2] : lerp(a[2], b[2], 1 / len), 0], [h, b[2], 0], -HW - 0.02);
    /* held up: a beam into the rock every few metres and a strut down to it; near the water, posts */
    for (let x = -h + 0.6; x < h; x += 3.1) { const y = lerp(a[2], b[2], (x + h) / len) - 0.42, q = M.world(x, 0, 0), low = Land.heightAt(q[0], q[2]); M.ink(C.log, S.wood).beam([x, y, HW + 0.25], [x, y, -HW - 2.2], 0.2, 0.26); if (y - low < 9) for (const z of [-HW + 0.1, HW - 0.1]) { const e = M.world(x, 0, z); M.beam([x, Math.min(y, Land.heightAt(e[0], e[2])) - 1, z], [x, y, z], 0.22); } else M.beam([x, y - 0.1, HW], [x, y - 3.4, -HW - 1.7], 0.17); }
  }
  /* its head: a tongue of boards in to the top of the cliff */
  const e = L[L.length - 1], w1 = 96.5, y = e[2]; for (const B of [M, T]) B.mid(e[0] - 1.2, (e[1] - HW + w1) / 2, 0); const hz = (w1 - e[1] + HW) / 2; M.stand(0, y, 0, 1.5, hz); for (let z = -hz; z < hz; z += 0.3) T.ink(R.pick([C.plank, C.grey, C.plank2]), S.wood, 0.12).box(0, y - 0.06, z + 0.15, 1.45, 0.06, 0.14); for (const x of [-1.2, 1.2]) M.ink(C.log, S.wood).beam([x, y - 0.24, hz], [x, y - 0.24, -hz - 1], 0.2, 0.24); for (const x of [-1.3, 1.3]) M.beam([x, y - 0.3, hz - 0.2], [x, y - 3.6, -0.4], 0.16);
  M.ink(C.log2, S.wood); rail2(M, -1.42, y, -hz + 1.8, hz); rail2(M, 1.42, y, -hz + 1.8, hz - 2 * HW - 0.35); rail(M, [-1.45, y, 0], [1.75, y, 0], hz - 0.02); return L;   /* own +x is the way one comes up from */
}
/* a rail along own z */
function rail2(M, x, y, z0, z1) { const n = Math.max(1, Math.round((z1 - z0) / 1.8)); for (let i = 0; i <= n; i++) M.box(x, y + 0.45, lerp(z0, z1, i / n), 0.07, 0.65, 0.07); for (const k of [0.55, 1.05]) M.beam([x, y + k, z0], [x, y + k, z1], 0.09); M.hard(x, y + 0.5, (z0 + z1) / 2, 0.06, 0.6, (z1 - z0) / 2); }

/* a rack of stockfish: split fish by pairs over poles */
function rack(M, R, l = 3.6) {
  M.ink(C.log2, S.wood); for (const x of [-l, 0, l]) { for (const z of [-1, 1]) M.beam([x, -0.4, z * 1.15], [x, 2.75, z * -0.12], 0.11); M.post(x, 0, 0.16, -0.3, 2.5); } for (const [z, y] of [[0, 2.5], [-0.42, 1.75], [0.42, 1.75]]) { M.ink(C.log2, S.wood).beam([-l - 0.3, y, z], [l + 0.3, y, z], 0.08); for (let x = -l + 0.2; x < l; x += 0.24 + R() * 0.12) { if (R() < 0.18) continue; M.ink(R.pick([C.fish, 0xa8977a, 0xc6b795]), S.cloth, 0.12); const h = 0.24 + R() * 0.12; for (const s of [-1, 1]) M.face([[x - 0.06, y, z + s * 0.05], [x + 0.06, y, z + s * 0.05], [x + 0.09, y - h * 2, z + s * 0.09], [x - 0.09, y - h * 2, z + s * 0.09]], [0, 0, s]); } M.ink(C.snow, 0, 0.03).box(0, y + 0.05, z, l + 0.28, 0.02, 0.05); } }
/* a pole that says where the way is when the snow is deep: a rag of red on it */
function marker(M, R, h = 2.6) { const lean = R.range(-0.12, 0.12); M.ink(C.log2, S.wood).beam([0, -0.5, 0], [lean, h, lean * 0.6], 0.1); M.post(0, 0, 0.1, -0.3, h); M.cloth([lean, h - 0.1, 0], [lean + 0.62, h - 0.16, 0.05], [lean + 0.55, h - 0.55, 0.05], [lean, h - 0.5, 0], 0.5); M.ink(C.snow, 0, 0.02).box(lean, h + 0.03, 0, 0.07, 0.04, 0.07); }

/* along a way: `each(s, w, ds, dw)` every `gap` metres */
function along(L, gap, each) { let d = gap / 2, n = 0; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; d < l; d += gap) { const t = d / l; each(lerp(a[0], b[0], t), lerp(a[1], b[1], t), (b[0] - a[0]) / l, (b[1] - a[1]) / l, n++); } d -= l; } }
/* where each head stands: a few metres before the walk, on the edge, looking over the water: [s, w, kind, times its size, turned] */
export const HEADS = [[318, 93.8, 'dragon', 1.3, 0.1], [296, 94.4, 'horse', 1.15, -0.12], [274, 94.6, 'coil', 1.3, 0.08], [250, 94.2, 'bird', 1.2, 0.2], [229, 95.6, 'bear', 1.1, -0.1], [207, 95.4, 'dragon', 1.05, 0.22], [186, 94.4, 'ram', 1.25, 0.05], [165, 94.8, 'coil', 1.05, 0.3], [147, 95.2, 'horse', 1.3, 0.35]];
export function buildWalk(zone) {
  const M = new Build(40171, zone), R = rng('mark:walk');
  for (const [s, w, kind, k, t] of HEADS) { M.mid(s, w, g(s, w) - 0.05, Math.PI / 2 + t); M.post(0, 0, 0.62 * k, -1, 4.2 * k); head(M, R, kind, k); }
  along(WALK, 15, (s, w, ds, dw, n) => { const q = n % 2 ? 2.6 : 3, a = [s + dw * q * -1, w + 3]; M.mid(a[0], a[1], g(...a), R() * 0.6 - 0.3); marker(M, R); });
  along(UPPER, 14, (s, w, ds, dw, n) => { const e = n % 2 ? 1 : -1, a = [s - dw * 2.4 * e, w + ds * 2.4 * e]; M.mid(a[0], a[1], g(...a), R() * 0.6); marker(M, R); });
  { const L = P.LINES.south.map((p) => P.off(p.x, p.z)).filter(([, w]) => w > 100 && w < 198); along(L, 16, (s, w, ds, dw, n) => { const e = n % 2 ? 1 : -1, a = [s - dw * 4 * e, w + ds * 4 * e]; M.mid(a[0], a[1], g(...a), R() * 0.6); marker(M, R, 2.9); }); }
  return M;
}

export function buildLanding(zone, T) {
  const M = new Build(40172, zone), R = rng('mark:shore'), J = JETTY, put = (s, w, a = 0, up = 0) => M.mid(s, w, g(s, w) + up, a);
  /* the jetty, and a head across its end */
  { const hz = (J.w0 - J.w1) / 2, m = (J.w0 + J.w1) / 2; for (const B of [M, T]) B.mid(J.s, m, J.y); M.stand(0, 0, 0, J.half, hz); M.stand(0, 0, hz + 1.4, 7, 1.7); for (let z = -hz; z < hz - 0.2; z += 0.31) T.ink(R.pick([C.plank, C.grey, C.plank2]), S.wood, 0.14).box(R.range(-0.05, 0.05), -0.07, z + 0.155, J.half, 0.07, 0.145); for (let x = -7; x < 6.8; x += 0.31) T.ink(R.pick([C.plank, C.grey, C.plank2]), S.wood, 0.14).box(x + 0.155, -0.07, hz + 1.4, 0.145, 0.07, 1.7);
    M.ink(C.log2, S.wood); for (const x of [-1.4, 1.4]) M.beam([x, -0.3, -hz], [x, -0.3, hz], 0.22, 0.3); for (const z of [-0.1, 2.9]) M.beam([-7, -0.3, hz + z], [7, -0.3, hz + z], 0.22, 0.3);
    for (let z = -hz + 5; z <= hz; z += 4) for (const x of [-J.half - 0.05, J.half + 0.05]) { const tall = (z + hz) % 8 < 4 ? 1.1 : 0.35; M.ink(C.log2, S.wood).drum(x, -14, z, 0.2, 0.17, 14 + tall, 7); M.post(x, z, 0.2, -14, tall); M.ink(C.snow, 0, 0.02).drum(x, tall, z, 0.18, 0.1, 0.09, 7); if (tall > 1) M.ink(C.rope, 0).drum(x, 0.3, z, 0.24, 0.24, 0.22, 7); } for (const x of [-6.8, -3.4, 3.4, 6.8]) { M.ink(C.log2, S.wood).drum(x, -16, hz + 3.05, 0.2, 0.17, 16.9, 7); M.post(x, hz + 3.05, 0.2, -16, 0.9); M.ink(C.snow, 0, 0.02).drum(x, 0.9, hz + 3.05, 0.18, 0.1, 0.09, 7); }
    M.ink(C.snow, 0, 0.03).box(-4.6, 0.015, hz + 0.5, 1.7, 0.02, 0.6).box(-1.2, 0.015, 3, 0.4, 0.02, 4); M.ink(C.plank2, S.wood).wall(-5.6, 0.35, hz + 1.1, 0.4, 0.35, 0.4, 0.3); M.ink(C.log, S.wood).drum(-4.6, 0, hz + 0.9, 0.34, 0.3, 0.8, 9); M.post(-4.6, hz + 0.9, 0.34, 0, 0.8); }
  /* the fire where one comes ashore: a ring of stones, an old anchor's worth of iron over it, and somewhere to sit */
  put(...FIRE); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; M.ink(R.pick([C.stone, C.dark]), S.loose).box(Math.cos(a) * 1.05, 0.12, Math.sin(a) * 1.05, 0.3, 0.22, 0.24, -a); } M.ink(0xff8a2a, S.ember, 0.2).drum(0, -0.05, 0, 0.8, 0.55, 0.26, 9); for (let i = 0; i < 6; i++) { const a = i * 1.05; M.ink(C.char, S.wood).beam([Math.cos(a) * 0.95, 0.1, Math.sin(a) * 0.95], [Math.cos(a + 0.5) * -0.1, 0.85, Math.sin(a + 0.5) * -0.1], 0.13); } M.post(0, 0, 0.95, -0.3, 0.5);
  M.ink(C.iron, 0); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; M.beam([Math.cos(a) * 1.2, 0, Math.sin(a) * 1.2], [0, 2, 0], 0.06); } M.beam([0, 2, 0], [0, 1.3, 0], 0.03); M.drum(0, 0.98, 0, 0.2, 0.27, 0.32, 9);
  for (const a of [0.6, 2.6, 4.4]) M.ink(C.log2, S.wood).box(Math.cos(a) * 2.7, 0.2, Math.sin(a) * 2.7, 0.9, 0.2, 0.2, Math.PI / 2 - a).hard(Math.cos(a) * 2.7, 0.2, Math.sin(a) * 2.7, 0.9, 0.2, 0.2, Math.PI / 2 - a);
  /* the ship on the shore, and her planks in heaps */
  M.mid(HULK.s, HULK.w, HULK.y - 0.05, 0.12); hulk(M, R, 7.4, 2.3, 1.05); M.mid(HULK.s - 1, HULK.w + 6.2, HULK.y, 0.05); planks(M, R, 2.6, 0.9, 5); M.mid(HULK.s + 7.6, HULK.w + 5.6, HULK.y, 1.3); planks(M, R, 1.9, 0.7, 3);
  M.mid(HULK.s - 8.4, HULK.w + 3.4, g(HULK.s - 8.4, HULK.w + 3.4), 0.4); M.ink(C.log2, S.wood).drum(0, 0, 0, 0.42, 0.38, 0.55, 10); M.post(0, 0, 0.42, -0.2, 0.55); M.ink(C.iron, 0).beam([0.1, 0.55, 0], [0.14, 0.78, 0], 0.05, 0.22); M.ink(C.plank, S.wood).beam([0.14, 0.75, 0], [-0.55, 1.15, 0.1], 0.05);
  /* the winch that hauls them out, and its rope */
  put(429, 108, 0.2); M.ink(C.log2, S.wood); for (const x of [-1.1, 1.1]) for (const z of [-0.5, 0.5]) M.beam([x, -0.3, z], [x, 1.15, 0], 0.16); M.log(0, 1.05, 0, 0.24, 1.35, 10); for (const e of [-1, 1]) for (const a of [0, 1.57]) M.beam([e * 1.45, 1.05 - Math.cos(a) * 0.7, -Math.sin(a) * 0.7], [e * 1.45, 1.05 + Math.cos(a) * 0.7, Math.sin(a) * 0.7], 0.08); M.ink(C.rope, 0).log(0, 1.05, 0, 0.32, 0.5, 10); M.hard(0, 0.6, 0, 1.4, 0.7, 0.5);
  /* boats, racks, a sledge half loaded for the tower */
  for (const [s, w, a] of [[418, 97.4, 1.42], [432.4, 90, 1.7], [411.8, 97, 1.5]]) { put(s, w, a, 0.06); M.m.multiply(new THREE.Matrix4().makeRotationZ(-0.13)); boat(M, R); }
  for (const [s, w, a] of [[405, 110, 0.25], [406.5, 115.5, 0.2]]) { put(s, w, a); rack(M, R); }
  put(433, 113.5, 1.4); M.ink(C.plank, S.wood); for (const z of [-0.5, 0.5]) { M.beam([-1.6, 0.06, z], [1.5, 0.06, z], 0.09, 0.12); M.beam([1.5, 0.06, z], [2.1, 0.5, z], 0.09, 0.1); } for (const x of [-1.1, 0, 1.1]) M.box(x, 0.22, 0, 0.07, 0.1, 0.62); M.at(M.m.elements[12], M.m.elements[13] + 0.32, M.m.elements[14], P.YAW + 1.4); planks(M, R, 1.7, 0.5, 2);
  return M;
}

/* the four halls, in grey, until the house kit says its calls are firm (piece 1): the stand-in's own, with what else was in it left out, and solid */
export function greyHalls(zone) {
  const q = greyMesh('landing'), G = q.geometry, p = G.attributes.position, keep = [], start = []; let was = null;
  for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, [s, w] = P.off(x, z); if (s < 380 || w < 110) continue; const id = [[398, 128], [448, 122], [446, 142], [396, 148]].findIndex((h) => Math.hypot(h[0] - s, h[1] - w) < 9.9); if (id < 0) continue; if (id !== was && !start[id]) start[id] = i; was = id; keep.push(i, i + 1, i + 2); }
  for (const i of start) { const a = new THREE.Vector3().fromBufferAttribute(p, i), b = new THREE.Vector3().fromBufferAttribute(p, i + 1), d = new THREE.Vector3().fromBufferAttribute(p, i + 2), yaw = Math.atan2(-(a.z - b.z), a.x - b.x), hx = Math.hypot(a.x - b.x, a.z - b.z) / 2, c = Math.cos(yaw), s = Math.sin(yaw), hz = 4.5; void d; const mx = (a.x + b.x) / 2 + s * hz, mz = (a.z + b.z) / 2 + c * hz; zone.box(mx, mz, hx, hz, yaw, a.y, a.y + 8.5); }
  const o = new THREE.BufferGeometry(); for (const k in G.attributes) { const A = G.attributes[k], n = A.itemSize, F = new Float32Array(keep.length * n); keep.forEach((v, i) => { for (let j = 0; j < n; j++) F[i * n + j] = A.array[v * n + j]; }); o.setAttribute(k, new THREE.BufferAttribute(F, n)); } o.computeBoundingSphere(); q.geometry = o; q.name = 'mark:landing:grey'; return q;
}
