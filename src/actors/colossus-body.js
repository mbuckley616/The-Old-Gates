/* global THREE */
// The body of the stone giant (actors/colossus.js; Session 3593): some eighty stones of a fallen gate, none of them
// touching another, held in the air in the shape of something that stands. This file cuts the stones and hangs them;
// how it fights is the other's.
//
// What is where: its feet are the bases of two columns and its shins dressed blocks; its thighs and its upper arms are
// drums of a fluted column; its pelvis is a lintel with the carving worn half away; its ribs are the voussoirs of an
// arch, stood up, with a light in the doorway of it and two leaves of stone that close over the light; its right hand is
// one great block and its left a lintel with long fingers; over the right shoulder the spring of a broken arch still
// climbs, going nowhere (its shape against the sky from sixty metres); its head is a keystone split down the middle.
//
// How it is hung: a stone is one bone, and is never bent. There are joints (hips, chest, shoulder, elbow...), worked out
// each frame from where its hands and its feet are wanted, and a stone keeps its place from its joint. A limb asked to
// reach further than it is long does not stop: the gaps between its stones open. Any stone can be sent out of the body
// altogether (`free`: the heap it wakes from, the lanes it flies out along, the ring that goes round it, the ruin it
// leaves) and comes back to its place by the same number going down. All in the world's own metres; one mesh, one draw.
import { lambert } from '../render/shared.js';
import { rng, clamp, sat, lerp, vnoise, TAU } from '../core/util.js';

const V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;
/* where each joint stands in the body at rest, which looks along -z with its right at +x */
export const J = { hips: [0, 3.8, 0], spine: [0, 4.3, 0], chest: [0, 5.0, 0], head: [0, 6.7, -0.3],
  rU: [1.9, 6.1, 0], rL: [1.9, 4.4, 0], rH: [1.9, 2.75, 0], lU: [-1.85, 6.1, 0], lL: [-1.85, 4.45, 0], lH: [-1.85, 2.55, 0],
  tR: [0.95, 3.65, 0], sR: [0.95, 2.15, 0], fR: [0.95, 0.62, 0], tL: [-0.95, 3.65, 0], sL: [-0.95, 2.15, 0], fL: [-0.95, 0.62, 0] };
const TONES = [0x8b877c, 0x7d7a72, 0x969083, 0x74726d, 0x857d6e, 0x8f8d88];
const _c = new THREE.Color(), _p = new V3(), _q = new Q(), _e = new THREE.Euler();

/* ---- cutting a stone. Every shape is a grid drawn over a solid, then worn: its corners broken off by planes, its faces
   roughened, and cut flat again. `cuts` is how many corners are gone */
class Cutter {
  constructor() { this.pos = []; this.col = []; this.info = []; this.si = []; this.stones = []; }
  begin(name, j, c, o = {}) {
    this.R = rng('giant:' + name); this.c = c; this.id = this.stones.length; this.tone = o.tone ?? TONES[Math.floor(this.R() * TONES.length)]; this.max = 0; this.hy = 0;
    this.rot = o.rot ? new Q().setFromEuler(_e.set(o.rot[0], o.rot[1], o.rot[2])) : null;
    this.stones.push({ name, j, c: new V3(...c), off: new V3(c[0] - J[j][0], c[1] - J[j][1], c[2] - J[j][2]), part: o.part || 'body', chip: !!o.chip, r: 0, hy: 0, seed: this.R() });
    return this;
  }
  planes(h, n, deep) {
    const R = this.R, out = [];
    for (let i = 0; i < n; i++) { const d = new V3((R() < 0.5 ? -1 : 1) * (0.5 + R()), (R() < 0.5 ? -1 : 1) * (0.5 + R()), (R() < 0.5 ? -1 : 1) * (0.2 + R())).normalize(); const reach = Math.abs(d.x) * h[0] + Math.abs(d.y) * h[1] + Math.abs(d.z) * h[2]; out.push([d, reach * (1 - deep * (0.5 + R()))]); }
    return out;
  }
  /* a worn point: cut by the planes, roughened by where it lies (so that two faces meet at an edge) */
  wear(v, cuts, rough) {
    for (const [d, k] of cuts) { const o = v.dot(d) - k; if (o > 0) v.addScaledVector(d, -o); }
    const x = v.x + this.c[0] * 3, y = v.y + this.c[1] * 3, z = v.z + this.c[2] * 3, l = v.length() || 1, n = (vnoise(x * 3.1 + z, y * 3.1, 7) + vnoise(z * 3.3, x * 2.9 + y, 11)) * rough;
    return v.multiplyScalar(1 + n / l);
  }
  put(pts, seam, carve, shade) {
    const I = this.id; _c.set(this.tone);
    for (let i = 0; i < 3; i++) {
      const v = pts[i]; this.pos.push(v.x + this.c[0], v.y + this.c[1], v.z + this.c[2]); this.col.push(_c.r * shade, _c.g * shade, _c.b * shade); this.info.push(seam[i], carve); this.si.push(I, 0, 0, 0);
      const l = Math.hypot(v.x, v.y, v.z); if (l > this.max) this.max = l; this.hy = Math.max(this.hy, Math.abs(v.y));
    }
    const s = this.stones[I]; s.r = this.max; s.hy = this.hy;
  }
  /* a dressed block: half its sides `h`. `seam`: which axes' faces look on a gap, and are lit from it (x 1, y 2, z 4);
     `gap`: only that one of the two (1 or -1), where the other looks out on the day; `carve`: which carry the worn carving; `map` bends the whole (a voussoir's taper, an arch's curve) */
  block(h, o = {}) {
    const n = o.n || 4, cuts = this.planes(h, o.cuts ?? 3, o.deep ?? 0.16), rough = o.rough ?? 0.035, at = o.at || [0, 0, 0], shade0 = 0.9 + this.R() * 0.2;
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
      const u = (ax + 1) % 3, w = (ax + 2) % 3, G = [], lit = [];
      for (let a = 0; a <= n; a++) for (let b = 0; b <= n; b++) {
        const q = [0, 0, 0]; q[ax] = sg; q[u] = a / n * 2 - 1; q[w] = b / n * 2 - 1;
        /* its edges are a little round */
        const k = Math.pow(Math.pow(Math.abs(q[0]), 14) + Math.pow(Math.abs(q[1]), 14) + Math.pow(Math.abs(q[2]), 14), -1 / 14);
        const v = new V3(q[0] * k * h[0], q[1] * k * h[1], q[2] * k * h[2]); this.wear(v, cuts, rough);
        if (o.map) o.map(v); v.x += at[0]; v.y += at[1]; v.z += at[2]; if (this.rot) v.applyQuaternion(this.rot);
        G.push(v); lit.push(((o.seam ?? 2) >> ax) & 1 && (!o.gap || o.gap === sg) ? 1 - 0.75 * Math.max(Math.abs(q[u]), Math.abs(q[w])) ** 3 : 0);
      }
      const car = ((o.carve || 0) >> ax) & 1 && (!o.side || o.side === sg) ? 1 : 0, m = n + 1;
      for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
        const A = a * m + b, B = A + m, C = B + 1, D = A + 1, sh = shade0 * (0.95 + this.R() * 0.1), T = sg > 0 ? [[A, B, C], [A, C, D]] : [[A, C, B], [A, D, C]];
        for (const t of T) this.put(t.map((i) => G[i]), t.map((i) => lit[i]), car, sh);
      }
    }
    return this;
  }
  /* a drum of a column: `prof` its half-heights and radii from the bottom up; `fl` flutes cut round it */
  drum(prof, o = {}) {
    const fl = o.fl ?? 12, seg = o.seg || (fl ? fl * 3 : 16), top = prof[prof.length - 1][0], bot = prof[0][0], rm = Math.max(...prof.map((q) => q[1]));
    const cuts = this.planes([rm, Math.max(top, -bot), rm], o.cuts ?? 2, o.deep ?? 0.2); if (o.broke) { const d = new V3(...o.broke[0]).normalize(); cuts.push([d, o.broke[1]]); }
    const at = o.at || [0, 0, 0], rough = o.rough ?? 0.022, shade0 = 0.9 + this.R() * 0.2, rows = [], fin = (v) => { this.wear(v, cuts, rough); v.x += at[0]; v.y += at[1]; v.z += at[2]; if (this.rot) v.applyQuaternion(this.rot); return v; };
    const ring = (y, r, flute) => { const G = []; for (let i = 0; i < seg; i++) { const a = i / seg * TAU, k = fl && flute ? 1 - 0.085 * Math.abs(Math.sin(a * fl / 2)) ** 0.7 : 0.955; G.push(fin(new V3(Math.cos(a) * r * k, y, Math.sin(a) * r * k))); } return G; };
    rows.push([ring(bot, prof[0][1] * 0.55, false), 1]);
    for (const q of prof) rows.push([ring(q[0], q[1], q[2] !== 0), 0]);
    rows.push([ring(top, prof[prof.length - 1][1] * 0.55, false), 1]);
    for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < seg; i++) {
      const i1 = (i + 1) % seg, A = rows[k][0][i], B = rows[k][0][i1], C = rows[k + 1][0][i1], D = rows[k + 1][0][i], a = rows[k][1], b = rows[k + 1][1], sh = shade0 * (0.96 + this.R() * 0.08), end = k === 0 || k === rows.length - 2, la = end ? (a ? 1 : 0.25) : 0, lb = end ? (b ? 1 : 0.25) : 0;
      this.put([A, C, B], [la, lb, la], 0, sh); this.put([A, D, C], [la, lb, lb], 0, sh);
    }
    for (const [row, up] of [[rows[0], false], [rows[rows.length - 1], true]]) { const mid = new V3(); for (const v of row[0]) mid.addScaledVector(v, 1 / seg); for (let i = 0; i < seg; i++) { const a = row[0][i], b = row[0][(i + 1) % seg]; this.put(up ? [mid, b, a] : [mid, a, b], [1, 1, 1], 0, shade0); } }
    return this;
  }
}

/* the voussoirs of an arch in the body's own plane: middle (x, y, z), its inner and outer radius, half its depth, from
   angle a0 to a1 (0 to its right, up at a quarter turn), in n stones with a gap between */
function* arch(C, name, j, m, r0, r1, dep, a0, a1, n, part, o = {}) {
  const rm = (r0 + r1) / 2, step = (a1 - a0) / n, gap = o.gap ?? 0.1;
  for (let i = 0; i < n; i++) { yield;
    const a = a0 + step * (i + 0.5), tilt = o.tilt || 0, x = m[0] + Math.cos(a) * rm, up = Math.sin(a) * rm, y = m[1] + up * Math.cos(tilt), z = m[2] + up * Math.sin(tilt), half = (step * rm - gap) / 2, ht = (r1 - r0) / 2;
    /* cut as a wedge lying along the curve, then stood at its angle: its own x runs round the arch, its y out from the middle */
    C.begin(name + i, j, [x, y, z], { part, rot: [tilt, 0, a - Math.PI / 2] });
    C.block([half, ht, dep], { seam: 1, carve: o.carve ? 4 : 0, cuts: 2, deep: 0.14, n: 4, map: (v) => { v.x *= 1 + v.y / rm; } });
    C.block([half * 0.96, ht * 0.14, dep * 1.16], { seam: 0, cuts: 1, deep: 0.1, n: 3, at: [0, ht * 0.86, 0], map: (v) => { v.x *= 1 + ht * 0.86 / rm; } });   /* its hood mould */
  }
}

function* cut() {
  const C = new Cutter();
  for (const [s, x, th, sh, ft] of [['R', 0.95, 'tR', 'sR', 'fR'], ['L', -0.95, 'tL', 'sL', 'fL']]) {
    const sg = x > 0 ? 1 : -1, P = 'leg' + s;
    /* a column's base for a foot: the square plinth and the two rolls over it; and what broke off its front, for toes */
    C.begin('foot' + s, ft, [x, 0.34, -0.12], { part: P }).block([0.66, 0.17, 0.72], { at: [0, -0.16, 0], seam: 0, n: 5 }).drum([[0.0, 0.6], [0.07, 0.64], [0.14, 0.6], [0.17, 0.5], [0.24, 0.52], [0.3, 0.46]], { fl: 0, seg: 22, cuts: 1 });
    C.begin('toeA' + s, ft, [x - 0.3 * sg, 0.18, -1.12], { part: P }).block([0.24, 0.17, 0.24], { seam: 4, gap: 1, n: 3, cuts: 4, deep: 0.25 });
    C.begin('toeB' + s, ft, [x + 0.3 * sg, 0.16, -1.05], { part: P, rot: [0, 0.2 * sg, 0] }).block([0.27, 0.15, 0.2], { seam: 4, gap: 1, n: 3, cuts: 4, deep: 0.25 });
    yield; C.begin('shinB' + s, sh, [x + 0.03 * sg, 1.0, 0.02], { part: P, rot: [0, 0.12 * sg, 0.02] }).block([0.43, 0.27, 0.44], { cuts: 3, n: 5 });
    C.begin('shinA' + s, sh, [x - 0.03 * sg, 1.62, 0.04], { part: P, rot: [0, -0.1 * sg, -0.03] }).block([0.5, 0.25, 0.48], { cuts: 3, n: 5, carve: s === 'R' ? 4 : 0 });
    yield; C.begin('knee' + s, sh, [x, 2.2, -0.52], { part: P, rot: [-0.12, 0, 0] }).block([0.33, 0.3, 0.13], { seam: 4, gap: 1, cuts: 4, deep: 0.3, n: 4 });
    C.begin('thighB' + s, th, [x, 2.68, 0], { part: P }).drum([[-0.33, 0.46], [-0.1, 0.48], [0.12, 0.48], [0.33, 0.47]], { cuts: 2 });
    C.begin('thighA' + s, th, [x + 0.05 * sg, 3.28, 0.02], { part: P, rot: [0, 0.3, 0.05 * sg] }).drum([[-0.19, 0.5], [0, 0.52], [0.19, 0.53]], { cuts: 2, broke: [[0.5 * sg, -0.8, 0.2], 0.36] });
  }
  /* the pelvis: a lintel, carved on both faces, and a corbel under it */
  C.begin('lintel', 'hips', [0, 3.95, 0], { rot: [0, 0, 0.035], tone: 0x8b877c }).block([1.42, 0.27, 0.46], { seam: 2, carve: 4, cuts: 3, deep: 0.1, n: 9 }).block([1.46, 0.07, 0.52], { at: [0, 0.27, 0], seam: 2, cuts: 2, deep: 0.08, n: 6 });
  C.begin('corbel', 'hips', [0.04, 3.42, 0.05]).block([0.4, 0.2, 0.36], { map: (v) => { v.x *= 0.8 + v.y; }, cuts: 2 });
  yield; C.begin('spineB', 'spine', [-0.06, 4.52, 0.12], { rot: [0, 0, 0.05] }).drum([[-0.15, 0.46], [0, 0.48], [0.15, 0.46]], { cuts: 1 });
  C.begin('spineA', 'spine', [0.08, 4.92, 0.14], { rot: [0, 0.4, -0.06] }).drum([[-0.14, 0.5], [0, 0.52], [0.14, 0.5]], { cuts: 2 });
  /* the ribs: an arch with the light in its doorway, and the two leaves that close on it */
  yield* arch(C, 'rib', 'chest', [0, 5.38, -0.18], 0.78, 1.36, 0.36, -0.42, Math.PI + 0.42, 9, 'chest', { carve: true });
  for (const sg of [1, -1]) {
    C.begin('leaf' + (sg > 0 ? 'R' : 'L'), 'chest', [0.35 * sg, 5.36, -0.42], { part: 'leaf', rot: [0, 0, 0.03 * sg] }).block([0.31, 0.62, 0.11], { seam: 1, gap: -sg, carve: 4, cuts: 3, deep: 0.2, n: 6 });
    C.begin('blade' + (sg > 0 ? 'R' : 'L'), 'chest', [0.68 * sg, 5.62, 0.58], { part: 'chest', rot: [0.1, 0, 0.12 * sg] }).block([0.56, 0.66, 0.2], { seam: 1, gap: -sg, cuts: 4, deep: 0.2, n: 6 });
  }
  C.begin('nape', 'chest', [0, 6.42, 0.52], { part: 'chest', rot: [0.2, 0, 0] }).block([0.42, 0.2, 0.28], { cuts: 3, n: 4 });
  /* the shoulders: a great corner block with a cornice, and a column's capital */
  yield; C.begin('shR', 'chest', [1.72, 6.42, 0.02], { part: 'chest', rot: [0, 0.1, -0.08] }).block([0.68, 0.4, 0.66], { cuts: 4, deep: 0.2, n: 6, seam: 2, gap: -1, carve: 1 }).block([0.78, 0.1, 0.76], { at: [0, 0.42, 0], cuts: 2, deep: 0.12, n: 5, seam: 0 });
  C.begin('shL', 'chest', [-1.68, 6.36, 0.02], { part: 'chest', rot: [0, 0, 0.12] }).drum([[-0.42, 0.42], [-0.3, 0.44], [-0.24, 0.54, 0], [-0.17, 0.5, 0], [0.12, 0.7, 0], [0.2, 0.74, 0]], { cuts: 2, deep: 0.16 }).block([0.74, 0.1, 0.72], { at: [0, 0.3, 0], cuts: 3, deep: 0.16, n: 5, seam: 0 });
  /* the spring of a broken arch over the right shoulder */
  yield* arch(C, 'arch', 'chest', [-0.5, 6.35, 0.75], 1.75, 2.35, 0.3, 0.1, 1.72, 6, 'arch', { tilt: 0.2, gap: 0.13 });
  /* the head: a keystone split in two, a brow, a jaw */
  for (const sg of [1, -1]) C.begin('key' + (sg > 0 ? 'R' : 'L'), 'head', [0.29 * sg, 7.16 + 0.03 * sg, -0.42], { part: 'head', rot: [0, 0, 0.05 * sg] }).block([0.25, 0.42, 0.42], { seam: 1, gap: -sg, cuts: 3, deep: 0.2, n: 5, map: (v) => { v.x *= 1 + v.y * 0.45; } });
  C.begin('brow', 'head', [0, 7.36, -0.94], { part: 'head', rot: [0.12, 0, -0.04] }).block([0.6, 0.12, 0.17], { seam: 4, gap: 1, cuts: 3, n: 4 });
  C.begin('jaw', 'head', [0.02, 6.66, -0.52], { part: 'head' }).block([0.34, 0.12, 0.32], { seam: 2, cuts: 3, n: 4 });
  /* the right arm, which ends in one great block with a course of knuckles */
  const A = 'armR', B = 'armL';
  C.begin('ruA', 'rU', [1.9, 5.56, 0], { part: A }).drum([[-0.27, 0.43], [0, 0.45], [0.27, 0.44]], { cuts: 2 });
  C.begin('ruB', 'rU', [1.93, 4.86, 0.02], { part: A, rot: [0, 0.3, 0.05] }).drum([[-0.26, 0.4], [0, 0.42], [0.26, 0.41]], { cuts: 2, broke: [[0.6, 0.7, 0.3], 0.34] });
  C.begin('rfA', 'rL', [1.88, 3.96, 0], { part: A, rot: [0, 0.1, 0] }).block([0.47, 0.28, 0.46], { cuts: 3, n: 5 });
  C.begin('rfB', 'rL', [1.94, 3.26, 0.02], { part: A, rot: [0, -0.12, 0.03] }).block([0.54, 0.27, 0.52], { cuts: 3, n: 5, carve: 4 });
  C.begin('fist', 'rH', [1.9, 2.0, 0], { part: A }).block([0.76, 0.58, 0.74], { cuts: 5, deep: 0.2, n: 7, seam: 2, carve: 1 });
  for (let i = 0; i < 3; i++) C.begin('knuck' + i, 'rH', [1.4 + i * 0.5, 1.72, -0.98], { part: A, rot: [0.1, 0, (i - 1) * 0.06] }).block([0.21, 0.26, 0.15], { seam: 4, gap: 1, cuts: 4, deep: 0.28, n: 3 });
  C.begin('thumb', 'rH', [0.96, 1.9, -0.3], { part: A, rot: [0, 0, 0.15] }).block([0.13, 0.32, 0.22], { seam: 1, gap: 1, cuts: 4, deep: 0.25, n: 3 });
  /* the left, longer: a carved lintel on end, and a hand of long broken fingers */
  C.begin('luA', 'lU', [-1.85, 5.58, 0], { part: B }).block([0.38, 0.27, 0.38], { cuts: 3, n: 5 });
  C.begin('luB', 'lU', [-1.82, 4.92, 0], { part: B }).drum([[-0.27, 0.36], [0, 0.38], [0.27, 0.37]], { cuts: 2 });
  C.begin('lfA', 'lL', [-1.86, 3.62, 0], { part: B, rot: [0, 0, 0.03] }).block([0.36, 0.66, 0.29], { cuts: 4, deep: 0.16, n: 7, carve: 5 });
  C.begin('lfB', 'lL', [-1.85, 2.78, 0], { part: B }).drum([[-0.1, 0.34], [0, 0.37], [0.1, 0.34]], { fl: 0, cuts: 1 });
  C.begin('palm', 'lH', [-1.85, 2.18, 0], { part: B }).block([0.46, 0.25, 0.32], { cuts: 4, n: 5, deep: 0.2 });
  for (let i = 0; i < 4; i++) { const x = -2.2 + i * 0.235, z = -0.06 - (i === 1 || i === 2 ? 0.05 : 0); C.begin('fa' + i, 'lH', [x, 1.68, z], { part: B }).block([0.095, 0.2, 0.12], { cuts: 3, deep: 0.24, n: 3 }); C.begin('fb' + i, 'lH', [x, 1.22, z - 0.05], { part: B, rot: [0.15, 0, 0] }).block([0.085, 0.19, 0.1], { cuts: 4, deep: 0.34, n: 3 }); }
  C.begin('lthumb', 'lH', [-1.3, 1.92, -0.12], { part: B, rot: [0, 0, 0.4] }).block([0.1, 0.24, 0.13], { cuts: 3, deep: 0.25, n: 3, seam: 1, gap: -1 });
  /* and crumbs of it, that have found no place */
  const R = rng('giant:crumbs'), at = [['chest', 1.1, 6.9, 0.3], ['chest', -0.9, 6.75, 0.35], ['chest', -1.25, 5.3, 0.4], ['rL', 2.5, 4.45, 0.1], ['rU', 2.4, 5.2, -0.3], ['lL', -2.35, 4.4, 0.1], ['sR', 1.55, 2.35, 0.2], ['sL', -1.5, 2.1, 0.3], ['hips', 0.9, 4.45, -0.35], ['hips', -0.8, 4.4, 0.4], ['rH', 2.75, 2.6, 0.2], ['head', 0.7, 7.5, -0.2]];
  at.forEach(([j, x, y, z], i) => C.begin('crumb' + i, j, [x, y, z], { chip: true, part: 'crumb', rot: [R() * 3, R() * 3, R() * 3] }).block([0.08 + R() * 0.07, 0.07 + R() * 0.05, 0.08 + R() * 0.07], { n: 2, cuts: 4, deep: 0.35 }));
  return C;
}

/* its stone: hewn, streaked, mossed on what faces up as it stands, and lit only on the faces that look on a gap. All of
   it is laid by where a point was in the body at rest, so nothing swims as it moves. `uHit`: where it was last struck,
   which alone flashes */
function stoneMaterial(hue) {
  const flash = { value: 0 }, tint = { value: new THREE.Color(1, 1, 1) }, glow = { value: new THREE.Color(0, 0, 0) }, seam = { value: 0.5 }, hit = { value: new V3() }, light = { value: hue ? new V3(hue[0] / 3, hue[1] / 3, hue[2] / 3) : new V3(0.07, 0.26, 0.72) };
  const m = lambert({ vertexColors: true }, {
    key: 'giant', uniforms: { uFlash: flash, uTint: tint, uGlow: glow, uSeam: seam, uHit: hit, uLightC: light },
    vpars: 'attribute vec2 aInfo; varying vec2 vInfo; varying vec3 vRest; varying vec3 vRN;',
    vnormal: 'vInfo = aInfo; vRest = position; vRN = normal;',
    fpars: 'uniform sampler2D noiseTex; varying vec2 vInfo; varying vec3 vRest; varying vec3 vRN; uniform float uFlash, uSeam; uniform vec3 uTint, uGlow, uHit, uLightC;',
    fcolor: /* glsl */`{
      /* a stone of it this near the eye is let through, grain by grain: it would be the whole of the picture (Session 3644) */
      float nearK = smoothstep(1.3, 3.0, distance(vWPos, cameraPosition)); if (nearK < 0.999 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > nearK) discard;
      vec3 n = normalize(vRN); vec2 uv = abs(n.y) > 0.6 ? vRest.xz : (abs(n.x) > abs(n.z) ? vRest.zy : vRest.xy);
      float n1 = texture2D(noiseTex, uv * 0.09 + 0.3).r, n2 = texture2D(noiseTex, uv * 0.45).g, n3 = texture2D(noiseTex, uv * 1.9).b, n4 = texture2D(noiseTex, uv * 5.0).r;
      vec3 c = diffuseColor.rgb * uTint * (0.72 + 0.3 * n1 + 0.22 * n3) * (0.88 + 0.24 * n4);
      float st = texture2D(noiseTex, vec2(uv.x * 0.8 + vRest.z * 0.3, uv.y * 0.05)).r; c *= 0.78 + 0.36 * st;
      c *= 1.0 - 0.5 * smoothstep(0.68, 0.8, texture2D(noiseTex, uv * 0.7 + 0.21).a) * smoothstep(0.4, 0.7, n3);   /* pits */
      if (vInfo.y > 0.5) {
        /* a carving worn half away: whorls turning in and out by turns, in a run between two fillets */
        vec2 q = uv * 1.9; vec2 g = floor(q), f = fract(q) - 0.5; float d = length(f), w = mod(g.x + g.y, 2.0) * 2.0 - 1.0, a = atan(f.y, f.x) / 6.28318;
        float line = abs(fract(d * 4.6 + a * w) - 0.5) * 2.0, cutIn = (1.0 - smoothstep(0.25, 0.5, line)) * (1.0 - smoothstep(0.43, 0.49, d));
        cutIn = max(cutIn, 1.0 - smoothstep(0.015, 0.04, abs(abs(f.y) - 0.485)));
        float worn = smoothstep(0.75, 0.35, n1 * 0.6 + n2 * 0.5);
        c *= 1.0 - 0.52 * cutIn * worn; c *= 1.0 + 0.14 * worn * smoothstep(0.55, 0.8, line) * (1.0 - smoothstep(0.43, 0.49, d));
      }
      float lich = smoothstep(0.7, 0.82, n2 + 0.2 * n3 - 0.06); c = mix(c, c * vec3(1.22, 1.24, 1.12) + 0.02, lich * 0.5);
      float moss = smoothstep(0.35, 0.8, n.y) * smoothstep(0.34, 0.6, n2 + 0.2 * n1 - 0.05); c = mix(c, vec3(0.085, 0.115, 0.04) * (0.7 + 0.7 * n3), moss * 0.85);
      diffuseColor.rgb = c;
    }`,
    flight: `{ float s = vInfo.x; float br = 0.75 + 0.5 * texture2D(noiseTex, vRest.xz * 0.3 + uTime * 0.05).r; outgoingLight += uLightC * s * s * uSeam * br;
      vec3 hd = vWPos - uHit; outgoingLight = mix(outgoingLight, vec3(1.5, 1.4, 1.25), uFlash * exp(-dot(hd, hd) * 3.0)) + uGlow; }`,
  });
  m.userData = { flash, tint, glow, seam, hit };
  return m;
}
const GLOW_V = 'attribute vec4 aCol; attribute float aSize; varying vec4 vCol; uniform float uScale; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(aSize * uScale / max(-mv.z, 0.1), 420.0); vCol = aCol; }';
const GLOW_F = 'varying vec4 vCol; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0, a = max(0.0, 1.0 - d); a *= a; gl_FragColor = vec4(vCol.rgb * a * vCol.a, 0.0); }';
/* the light each gap holds: where, by joint, and how big */
const GAPS = [['tR', 0, 0.02, 0, 0.9], ['tL', 0, 0.02, 0, 0.9], ['sR', 0, 0.1, -0.1, 1.0], ['sL', 0, 0.1, -0.1, 1.0], ['fR', 0, 0.08, 0, 0.7], ['fL', 0, 0.08, 0, 0.7], ['spine', 0, -0.02, 0.1, 0.9], ['spine', 0, 0.42, 0.12, 0.8], ['chest', 0, 1.42, 0.2, 0.9], ['rU', -0.05, 0, 0, 1.0], ['rL', 0, 0.05, 0, 0.9], ['rH', 0, 0, 0, 1.0], ['lU', 0.05, 0, 0, 0.9], ['lL', 0, 0.05, 0, 0.8], ['lH', 0, 0, 0, 0.7], ['head', 0, 0.45, -0.5, 0.75], ['head', 0, 0.75, -0.85, 0.5]];

let shape = null;   /* cut once a page, and shared: the stones are the same each time it is made */
/* what it is cut from, once, in steps (Session 3886) */
export function* giantAhead() { if (!shape) { const C = yield* cut(), n = C.pos.length / 3, sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) sw[i * 4] = 1; if (!shape) shape = { C, sw }; } }
export function buildGiant(hue) {
  for (const _ of giantAhead());
  const { C, sw } = shape, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(C.pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C.col, 3)); geo.setAttribute('aInfo', new THREE.Float32BufferAttribute(C.info, 2)); geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(C.si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); geo.computeVertexNormals();
  const stones = C.stones.map((s) => ({ ...s, pos: s.c.clone(), quat: new Q(), at: new V3(), aq: new Q(), fp: new V3(), fq: new Q(), v: new V3(), w: new V3(), k: 0 }));
  const list = stones.map((s) => { const b = new THREE.Bone(); b.name = s.name; b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false; return b; });
  const skeleton = new THREE.Skeleton(list, stones.map((s) => new M4().makeTranslation(-s.c.x, -s.c.y, -s.c.z)));
  const mesh = new THREE.SkinnedMesh(geo, stoneMaterial(hue)); mesh.bind(skeleton, new M4()); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  /* the gaps' light, and the light it is all held up by: a bead, with splinters of its own light round it */
  const gn = GAPS.length + 3, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(gn * 3), 3)); g.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(gn * 4), 4)); g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(gn), 1));
  const gm = new THREE.ShaderMaterial({ vertexShader: GLOW_V, fragmentShader: GLOW_F, uniforms: { uScale: { value: 600 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
  const gaps = new THREE.Points(g, gm); gaps.frustumCulled = false; gaps.renderOrder = 6;
  const bead = new THREE.Mesh(beadGeo(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); bead.frustumCulled = false; bead.renderOrder = 5;
  const root = new THREE.Group(); root.add(mesh, gaps, bead);
  return { hue, root, mesh, gaps, bead, bones: {}, list, stones, skeleton, by: Object.fromEntries(stones.map((s) => [s.name, s])) };
}
let beadG = null;
function beadGeo() {
  if (beadG) return beadG.clone(); const pos = [], col = [], R = rng('giant:bead'), ico = new THREE.IcosahedronGeometry(0.27, 2).toNonIndexed().attributes.position.array;
  for (let i = 0; i < ico.length; i += 3) { pos.push(ico[i], ico[i + 1], ico[i + 2]); col.push(1, 1, 1); }
  for (let i = 0; i < 26; i++) { const d = new V3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), u = new V3(R() - 0.5, R() - 0.5, R() - 0.5).cross(d).normalize(), a = 0.3 + R() * 0.1, b = 0.5 + R() * 0.28, w = 0.018 + R() * 0.02; for (const [k, s] of [[a, -w], [a, w], [b, 0]]) { pos.push(d.x * k + u.x * s, d.y * k + u.y * s, d.z * k + u.z * s); col.push(0.5, 0.6, 0.8); } for (const [k, s] of [[a, w], [a, -w], [b, 0]]) { pos.push(d.x * k + u.x * s, d.y * k + u.y * s, d.z * k + u.z * s); col.push(0.5, 0.6, 0.8); } }
  beadG = new THREE.BufferGeometry(); beadG.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); beadG.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return beadG.clone();
}

/* ---- hanging them. `Frame` holds the joints' matrices for one frame, worked out from a pose in the body's own space */
const X = new V3(), Y = new V3(), Zv = new V3(), _m = new M4(), _r = new M4(), _s = new V3(), ONE = new V3(1, 1, 1);
const _a = new V3(), _b = new V3(), _d = new V3(), _n = new V3();
export class Frame {
  constructor() { this.m = {}; for (const k in J) this.m[k] = new M4(); this.st = {}; for (const k in J) this.st[k] = 1; this.right = new V3(); }
  /* the trunk: hips at (x, y, z) in the world, turned `yaw`, then the pitches, turns and rolls of hips, spine, chest, head */
  trunk(x, y, z, yaw, P) {
    const { m } = this, set = (k, par, off, r) => { m[k].copy(par).multiply(_m.makeTranslation(off[0], off[1], off[2])).multiply(_r.makeRotationFromEuler(_e.set(r[0], r[1], r[2], 'YXZ'))); };
    _r.makeRotationY(yaw).setPosition(x, y, z); _b.set(1, 0, 0).transformDirection(_r); this.right.copy(_b); m.hips.copy(_r).multiply(_m.makeRotationFromEuler(_e.set(P.hip[0], P.hip[1], P.hip[2], 'YXZ')));
    set('spine', m.hips, [0, 0.5, 0], P.spine); set('chest', m.spine, [0, 0.7, 0], P.chest); set('head', m.chest, [0, 1.7, -0.3], P.head);
  }
  /* a limb of two parts from a joint fixed to `par` to the point `to`: where its middle joint falls (toward `pole`, or at
     `mid` when one is given), its gaps opened if it is asked to reach past its length */
  limb(par, U, L, H, to, pole, mid, k, level) {
    const { m, st } = this, l1 = J[U][1] - J[L][1], l2 = J[L][1] - J[H][1], p = J[par], u = J[U]; _a.set(u[0] - p[0], u[1] - p[1], u[2] - p[2]).applyMatrix4(m[par]);
    _d.copy(to).sub(_a); let D = _d.length() || 1e-3; _d.multiplyScalar(1 / D);
    if (D >= (l1 + l2) * 0.999) _b.copy(_a).addScaledVector(_d, D * l1 / (l1 + l2));
    else { const D1 = Math.max(D, Math.abs(l1 - l2) + 0.05), x = (l1 * l1 - l2 * l2 + D1 * D1) / (2 * D1), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); _n.copy(pole).addScaledVector(_d, -pole.dot(_d)); if (_n.lengthSq() < 1e-6) _n.set(0, 1, 0); _n.normalize(); _b.copy(_a).addScaledVector(_d, x).addScaledVector(_n, h); }
    if (mid && k > 0) _b.lerp(mid, k);
    this.seg(U, _a, _b, l1); this.seg(L, _b, to, l2);
    m[H].copy(m[L]); if (level > 0) { _q.setFromRotationMatrix(m[L]); _qq.setFromRotationMatrix(this.flat); _q.slerp(_qq, level); m[H].makeRotationFromQuaternion(_q); }
    m[H].setPosition(to); st[H] = 1;
  }
  seg(k, a, b, l) { Y.copy(a).sub(b); const D = Y.length() || 1e-3; Y.multiplyScalar(1 / D); X.copy(this.right).addScaledVector(Y, -this.right.dot(Y)); if (X.lengthSq() < 1e-5) X.set(0, 0, 1).addScaledVector(Y, -Y.z); X.normalize(); Zv.crossVectors(X, Y); this.m[k].makeBasis(X, Y, Zv).setPosition(a); this.st[k] = D / l; }
}
const _qq = new Q();
/* every stone put where its joint has it, or as far toward its own free place as its `k` says; `o.open`: the leaves
   drawn aside; `o.lift`: its arch raised off its back, clear of whoever has come up there; `o.spread`: every stone a little further from its joint; `o.shiver`: how hard they tremble */
export function hang(rig, F, o, t) {
  for (let i = 0; i < rig.stones.length; i++) {
    const s = rig.stones[i], m = F.m[s.j], sp = 1 + (o.spread || 0) * (s.chip ? 3 : 1), bob = s.chip ? 0.07 : 0.018, a = t * (0.7 + s.seed * 0.6) + s.seed * 40;
    if (s.k < 1) {
      _p.copy(s.off); _p.y *= F.st[s.j]; _p.multiplyScalar(sp);
      if (s.part === 'leaf') { const sg = Math.sign(s.c.x); _p.x += sg * o.open * 0.5; _p.z += o.open * -0.22; }
      if (s.part === 'chest' && s.c.x) _p.x += Math.sign(s.c.x) * o.open * 0.08;
      _p.x += Math.sin(a) * bob; _p.y += Math.sin(a * 1.31 + 1) * bob; _p.z += Math.sin(a * 0.83 + 2) * bob;
      s.at.copy(_p).applyMatrix4(m); s.aq.setFromRotationMatrix(m); if (o.lift && s.part === 'arch') s.at.y += o.lift * 1.15;
      if (o.shiver > 0) { const h = o.shiver * 0.05; s.at.x += Math.sin(t * 61 + i * 2.1) * h; s.at.y += Math.sin(t * 73 + i * 1.3) * h; s.at.z += Math.sin(t * 67 + i * 3.7) * h; }
      if (s.chip) s.aq.multiply(_q.setFromEuler(_e.set(a * 0.6, a * 0.5, 0))); else s.aq.multiply(_q.setFromEuler(_e.set(Math.sin(a * 0.9) * 0.018, Math.sin(a * 0.7 + 1) * 0.018, Math.sin(a * 1.1 + 2) * 0.018)));
    }
    if (s.k <= 0) { s.pos.copy(s.at); s.quat.copy(s.aq); } else if (s.k >= 1) { s.pos.copy(s.fp); s.quat.copy(s.fq); } else { s.pos.lerpVectors(s.at, s.fp, s.k); s.quat.slerpQuaternions(s.aq, s.fq, s.k); }
    rig.list[i].matrixWorld.compose(s.pos, s.quat, ONE);
  }
}
/* the light in the gaps (`k`, and more at a joint named in `hot`), and the light itself at `core`, `c` bright, `size` big */
export function shine(rig, F, k, hot, core, c, size, t, legs) {
  const P = rig.gaps.geometry.attributes, p = P.position.array, col = P.aCol.array, sz = P.aSize.array; let n = 0;
  const H = rig.hue, at = (r, g, b, w) => (H ? [H[0] * b / 2.2, H[1] * b / 2.2 + w, H[2] * b / 2.2 + w * 0.6] : [r, g, b]), c1 = at(0.16, 0.42, 1.1, 0);   /* its own blue, or the colour of the place it is in */
  const put = (x, y, z, s, r, g, b, a) => { p[n * 3] = x; p[n * 3 + 1] = y; p[n * 3 + 2] = z; sz[n] = s; col[n * 4] = r; col[n * 4 + 1] = g; col[n * 4 + 2] = b; col[n * 4 + 3] = a; n++; };
  for (const [j, x, y, z, s] of GAPS) { const h = (hot && hot[j]) || 0, off = (j[0] === 't' || j[0] === 's' && j !== 'spine' || j[0] === 'f') ? legs : 1; _p.set(x, y, z).applyMatrix4(F.m[j]); const fl = 0.85 + 0.15 * Math.sin(t * 3 + n * 1.7); put(_p.x, _p.y, _p.z, s * (1 + h * 1.2), ...c1, (k * 0.55 + h * 1.6) * fl * off); }
  const fl = 0.88 + 0.12 * Math.sin(t * 7.3) * Math.sin(t * 4.1);
  put(core.x, core.y, core.z, size * 3.4, ...at(0.14, 0.4, 1.1, 0), c * 0.75 * fl); put(core.x, core.y, core.z, size * 1.5, ...at(0.7, 1.1, 1.9, 0.35), c * fl); put(core.x, core.y, core.z, 0.01, 0, 0, 0, 0);
  P.position.needsUpdate = P.aCol.needsUpdate = P.aSize.needsUpdate = true;
  const B = rig.bead; B.visible = c > 0.02; B.position.copy(core); B.scale.setScalar(Math.max(0.01, size)); B.rotation.set(t * 0.7, t * 0.9, t * 0.4); const bc = at(1.1, 1.9, 3.0, 0.7); B.material.color.setRGB(bc[0] * c * fl, bc[1] * c * fl, bc[2] * c * fl);
}
/* a stone let go of: it falls, turns, and lies on ground `y(x, z)`. The look of it only */
export function fall(s, dt, y) {
  if (s.rest) return; s.v.y -= 15 * dt; s.fp.addScaledVector(s.v, dt); _q.setFromEuler(_e.set(s.w.x * dt, s.w.y * dt, s.w.z * dt)); s.fq.premultiply(_q);
  const g = y(s.fp.x, s.fp.z) + Math.min(s.r, s.hy * 1.05) * 0.8;
  if (s.fp.y <= g) { s.fp.y = g; if (Math.abs(s.v.y) > 2.2) { s.v.y *= -0.24; s.v.x *= 0.55; s.v.z *= 0.55; s.w.multiplyScalar(0.45); return true; } s.v.set(0, 0, 0); s.rest = true; return true; }
  return false;
}
export { GAPS, clamp, sat, lerp };
