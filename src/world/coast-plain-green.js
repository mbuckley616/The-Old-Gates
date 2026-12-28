/* global THREE */
/* The Gilded Coast, piece 12, the plain: its hedges, walls, vines and trees (Session 3724). Far off a hedge is a low dark
   ridge of leaves, one mesh for all of them, and a tree one of the wood's own far shapes; near by the wood's own leaves are
   set along them. Everything here is solid as it is drawn: a wall is jumped, a hedge walked round or gone through at its gate */
import * as Land from './land.js';
import { G } from '../game/ctx.js';
import { lambert, mergeGeos } from '../render/shared.js';
import { rng, lerp } from '../core/util.js';
import { Mesher, SURF } from './kit.js';
import { polyD, seg, ZIG } from './coast-plan.js';
import { region } from './land.js';
import { JUMPS } from '../game/jumps.js';
import { BOUNDS, TREES, VINES, kept, roadD } from './coast-plain-plan.js';

/* ---------------- a ridge of leaves, laid along a line ----------------
   `half` wide at its foot, `tall` at its top; each point its own by the roll, so no two metres are cut alike */
class Ridge {
  constructor(seed) { this.p = []; this.n = []; this.c = []; this.i = []; this.R = rng(seed); }
  along(pts, half, tall, cols, foot = 0.25) {
    const n = pts.length, R = this.R, rings = []; let col = cols[Math.floor(R() * cols.length)];
    for (let i = 0; i < n; i++) {
      const [x, z] = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, y = Land.heightAt(x, z), end = i === 0 || i === n - 1 ? 0.62 : 1, h = tall * R.range(0.8, 1.22) * end, w = half * R.range(0.82, 1.25) * end, ring = [];
      if (R() < 0.3) col = cols[Math.floor(R() * cols.length)];
      for (const [s, up, k] of [[-0.85, -foot, 0.45], [-1, 0.52, 0.85], [-0.52, 0.96, 1.12], [0.52, 0.93 + R() * 0.12, 1.12], [1, 0.52, 0.85], [0.85, -foot, 0.45]]) { const q = k * R.range(0.86, 1.14); ring.push(this.p.length / 3); this.p.push(x + nx * w * s, y + (up < 0 ? up : up * h), z + nz * w * s); const L = Math.hypot(s, up + 0.25); this.n.push(nx * s / L, (up + 0.25) / L, nz * s / L); this.c.push(col[0] * q, col[1] * q, col[2] * q); }
      rings.push(ring);
    }
    for (let i = 0; i + 1 < n; i++) for (let j = 0; j < 5; j++) { const a = rings[i][j], b = rings[i][j + 1], c = rings[i + 1][j + 1], d = rings[i + 1][j]; this.i.push(a, b, c, a, c, d); }
    for (const [r, f] of [[rings[0], 1], [rings[n - 1], 0]]) for (let j = 1; j < 5; j++) if (f) this.i.push(r[0], r[j + 1], r[j]); else this.i.push(r[0], r[j], r[j + 1]);
  }
  mesh(name) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeBoundingSphere(); const m = new THREE.Mesh(g, ridgeMaterial()); m.name = name; m.receiveShadow = true; m.matrixAutoUpdate = false; return m; }
}
let RM = null; const ridgeMaterial = () => RM || (RM = lambert({ vertexColors: true, side: THREE.DoubleSide }, { key: 'plain-ridge', fpars: 'uniform sampler2D noiseTex;',
  fcolor: '{ float a = texture2D(noiseTex, (vWPos.xz + vWPos.y * 0.7) * 0.21).g, b = texture2D(noiseTex, (vWPos.xz * 1.3 - vWPos.y) * 0.9).b; diffuseColor.rgb *= 0.55 + 0.6 * a + 0.35 * b; }', fnormal: '#ifdef DOUBLE_SIDED\n normal *= faceDirection;\n#endif' }));

const LEAF = [[0.075, 0.15, 0.032], [0.095, 0.175, 0.036], [0.06, 0.125, 0.03], [0.12, 0.18, 0.04]], VINE = [[0.085, 0.15, 0.03], [0.11, 0.17, 0.035], [0.15, 0.17, 0.04]];
const CLUMPS = [];   /* [x, z, size, 0 hedge or 1 vine]: where leaves are set near by */

/* ---------------- the hedges and the dry-stone walls ---------------- */
export function* fence(g, zone) {
  const H = new Ridge('coast:plain:ridge'), M = new Mesher(3724), R = rng('coast:plain:walls'), STONE = [0xb8ab90, 0xa99c82, 0xc4b79c, 0x9d9279, 0xb3a78f];
  let n_ = 0; for (const b of BOUNDS) {
    if (++n_ % 6 === 0) yield; const P = b.pts;
    if (b.kind === 'hedge') {
      H.along(P, 0.85, 1.75, LEAF);
      for (let i = 0; i + 1 < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], l = Math.hypot(bx - ax, bz - az), y = Math.min(Land.heightAt(ax, az), Land.heightAt(bx, bz)), y1 = Math.max(Land.heightAt(ax, az), Land.heightAt(bx, bz)); zone.wall(ax, az, bx, bz, 1.2, y - 1, y1 + 1.6); const n = Math.round(l / 1.05); for (let k = 0; k < n; k++) CLUMPS.push([lerp(ax, bx, (k + 0.5) / n) + R.range(-0.3, 0.3), lerp(az, bz, (k + 0.5) / n) + R.range(-0.3, 0.3), R.range(1.05, 1.4), 0]); }
      continue;
    }
    /* a wall: two faces leaning in to a row of upright copestones, 0.95 m, which a jump clears */
    const S = P.map((p, i) => { const a = P[Math.max(0, i - 1)], c = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return { p, nx: (c[1] - a[1]) / l, nz: -(c[0] - a[0]) / l, y: Land.heightAt(p[0], p[1]), t: R.range(0.86, 1.02) }; });
    const V = (s, w, up) => [s.p[0] + s.nx * w, s.y + up, s.p[1] + s.nz * w]; M.at(0, 0, 0, 0);
    for (let i = 0; i + 1 < S.length; i++) {
      const A = S[i], B = S[i + 1]; M.ink(R.pick(STONE), SURF.stone, 0.1); M.quad(V(B, 0.33, -0.4), V(A, 0.33, -0.4), V(A, 0.2, A.t), V(B, 0.2, B.t), 0.68, 0.68, 1, 1); M.quad(V(A, -0.33, -0.4), V(B, -0.33, -0.4), V(B, -0.2, B.t), V(A, -0.2, A.t), 0.68, 0.68, 1, 1); M.ink(R.pick(STONE), SURF.block, 0.12); M.quad(V(B, 0.2, B.t), V(A, 0.2, A.t), V(A, -0.2, A.t), V(B, -0.2, B.t));
      for (const [E, e] of [[A, i === 0], [B, i + 2 === S.length]]) if (e) M.box(E.p[0], E.y + 0.36, E.p[1], 0.3, 0.76, 0.3, Math.atan2(-(B.p[1] - A.p[1]), B.p[0] - A.p[0]), 0.7, 2);
      const l = Math.hypot(B.p[0] - A.p[0], B.p[1] - A.p[1]) / 2, yaw = Math.atan2(-(B.p[1] - A.p[1]), B.p[0] - A.p[0]), top = (u) => lerp(A.y + A.t, B.y + B.t, 0.5 + u / l / 2); zone.wall(A.p[0], A.p[1], B.p[0], B.p[1], 0.56, Math.min(A.y, B.y) - 0.6, Math.min(A.y + A.t, B.y + B.t) - 0.04); zone.floor((A.p[0] + B.p[0]) / 2, (A.p[1] + B.p[1]) / 2, l, 0.24, yaw, (u) => top(u));
    }
  }
  g.add(H.mesh('coast:plain:hedges')); const w = M.mesh('coast:plain:walls'); w.castShadow = false; g.add(w);
}

/* ---------------- the vines ----------------
   rows 2.6 m apart with stakes at their ends, room to walk between; a row is solid, and broken every thirty metres to pass */
export function* vineyards(g, zone) {
  const V = new Ridge('coast:plain:vines'), M = new Mesher(37241), R = rng('coast:plain:vinerows');
  for (const v of VINES) {
    yield;
    const Q = v.poly, cx = Q.reduce((s, p) => s + p[0], 0) / Q.length, cz = Q.reduce((s, p) => s + p[1], 0) / Q.length, c = Math.cos(v.yaw), s = Math.sin(v.yaw);
    for (let a = -80; a <= 80; a += 2.6) {
      let run = []; const end = () => { if (run.length > 2) { V.along(run, 0.27, 1.2, VINE, 0.05); for (let i = 0; i + 1 < run.length; i++) { const [ax, az] = run[i], [bx, bz] = run[i + 1], y = Land.heightAt((ax + bx) / 2, (az + bz) / 2); zone.wall(ax, az, bx, bz, 0.45, y - 1, y + 1.2); for (let k = 0; k < 5; k++) CLUMPS.push([lerp(ax, bx, (k + 0.5) / 5), lerp(az, bz, (k + 0.5) / 5), R.range(0.56, 0.74), 1]); } for (const p of [run[0], run[run.length - 1]]) { M.at(p[0], Land.heightAt(p[0], p[1]), p[1], v.yaw).ink(0x6b5539, SURF.wood, 0.1).box(0, 0.75, 0, 0.06, 0.95, 0.06, 0, 0.8, 2); } } run = []; };
      for (let b = -100; b <= 100; b += 4) { const x = cx + a * c + b * s, z = cz - a * s + b * c; if (polyD(x, z, Q) < -1.5 && !kept(x, z, 1) && !(Land.forestAt(x, z) > 0.4)) { run.push([x, z]); if ((b + 100) % 36 === 16) { end(); run.push([x + s * 1.7, z + c * 1.7]); } } else end(); } end();
    }
  }
  g.add(V.mesh('coast:plain:vines')); const m = M.mesh('coast:plain:stakes'); m.castShadow = false; g.add(m);
}

/* ---------------- the trees ----------------
   the wood's own shapes and leaves (render/flora.js), near and far; a poplar is a birch drawn tall and narrow, and far off a spindle */
function spindle() { const R = rng('coast:plain:poplar'), p = [], c = [], idx = [], n = 7, rows = [[0, 0.16, 0.5], [1.4, 0.2, 0.5], [1.5, 0.85, 0.6], [4.6, 1.4, 0.85], [8.6, 1.2, 1.05], [12, 0.6, 1.2], [13.8, 0.02, 1.3]]; rows.forEach(([y, r, k], j) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + j * 0.4, q = r * (j > 1 ? R.range(0.8, 1.25) : 1), b = j < 2 ? [0.12, 0.09, 0.06] : [0.075, 0.15, 0.035]; p.push(Math.cos(a) * q, y, Math.sin(a) * q); c.push(b[0] * k, b[1] * k, b[2] * k); } }); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
/* a poplar near by: a bush's leaves, sixteen of them one over another from the grass to its tip, bent a little from the sea,
   about a dark heart of leaves that lets no sky through; three cut differently, and each tree turned, drawn and leant its own way */
const BEND = (y) => -0.0042 * y * y;
function plume(B, seed) { const R = rng('coast:plain:plume' + seed), all = [], n = 16; for (let i = 0; i < n; i++) { const t = i / (n - 1), y = 0.75 + t * 12.6, r = 1.95 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.8)), 0.72) * R.range(0.86, 1.16) + 0.16, q = B[(i + seed) % 2].leaf.clone(); q.computeBoundingBox(); const b = q.boundingBox, w = r * 2 / (b.max.x - b.min.x), h = lerp(2.7, 2.0, t) / (b.max.y - b.min.y); q.translate(0, -(b.max.y + b.min.y) / 2, 0); q.scale(w, h, w); q.rotateY(i * 2.4 + seed); q.translate(R.range(-0.2, 0.2) + BEND(y), y, R.range(-0.2, 0.2)); all.push(q); } return mergeGeos(all); }
function pole() { const p = [], c = [], idx = [], rows = [[-0.3, 0.34, 0], [0.7, 0.24, 0], [0.75, 0.34, 1], [2.2, 0.5, 1], [5.5, 0.56, 1], [9, 0.46, 1], [12, 0.22, 1], [13.2, 0.02, 1]], n = 7; rows.forEach(([y, r, leaf], j) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + j * 0.5, q = r * (leaf && i % 2 ? 0.78 : 1); p.push(Math.cos(a) * q + BEND(y), y, Math.sin(a) * q); c.push(...(leaf ? [0.02, 0.04, 0.01] : [0.12, 0.095, 0.065])); } }); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
const COLS = { oak: [[0.1, 0.19, 0.042], [0.085, 0.17, 0.04], [0.13, 0.21, 0.045]], ash: [[0.17, 0.26, 0.055], [0.21, 0.29, 0.06]], apple: [[0.12, 0.2, 0.05], [0.15, 0.23, 0.05], [0.1, 0.18, 0.045]], poplar: [[0.15, 0.25, 0.05], [0.12, 0.22, 0.045], [0.18, 0.26, 0.05], [0.14, 0.23, 0.05], [0.36, 0.31, 0.05]], bush: [[0.12, 0.18, 0.045], [0.16, 0.2, 0.05], [0.1, 0.16, 0.04], [0.3, 0.26, 0.05]] };
let SETS = [], last = [1e9, 1e9], leaves = null;
const GOLD = [[0.5, 0.3, 0.035], [0.52, 0.2, 0.03], [0.42, 0.33, 0.05]];
export function* plant(g, zone, more = []) {
  const F = G.flora.made, of = { oak: 'oak', ash: 'birch', apple: 'oak', poplar: 'birch', p1: 'birch', p2: 'birch', bush: 'bush' }, R = rng('coast:plain:planted'), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), ax = new THREE.Vector3(1, 0, 0), q2 = new THREE.Quaternion(), pop = spindle(); SETS = [];
  const inst = (geo, mat, n, col, shadow) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.count = 0; m.matrixAutoUpdate = false; m.name = 'coast:plain:trees'; if (col) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.add(m); return m; };
  /* the woods (`t.length` over five) keep off whoever lives here, wherever a jump-in stands and whatever another piece has cleared, by asking: nothing needs a line here (Session 3758) */
  { const D = region(), off = [...(D.foes || []).map((f) => [f.x, f.z, 6]), ...Object.values(JUMPS).filter((j) => j.zone === 'coast' && j.at).map((j) => [j.at[0], j.at[1], 7])], ways = (D.packs || []).flatMap((p) => p.route.map((a, i) => [a, p.route[(i + 1) % p.route.length]]));
    for (let i = TREES.length; i--;) { const t = TREES[i]; if (t.length > 5 && (off.some(([x, z, r]) => Math.hypot(t[0] - x, t[1] - z) < r) || ways.some((w) => seg(t[0], t[1], w) < 5) || Land.heightAt(t[0], t[1]) < 1.5 || D.flora.swept(t[0], t[1]))) TREES.splice(i, 1); } }
  /* and whoever plants a tree or a bush on the plain, none stands on a road: asked here, where they all come through (four stood on the cliff road's paving until Session 3795; a hedge's own trees keep off its tracks already) */
  const offWay = (t) => seg(t[0], t[1], ZIG) > 5.2 && roadD(t[0], t[1]) > 0.6;
  const ALL = [...TREES, ...more].filter(offWay); let pi = 0; for (const t of ALL) t[5] = t[2] === 'poplar' ? ['poplar', 'p1', 'p2'][pi++ % 3] : t[2];
  for (const kind of ['oak', 'ash', 'apple', 'poplar', 'p1', 'p2', 'bush']) {
    yield;
    const pl = kind === 'poplar' || kind[0] === 'p', bush = kind === 'bush', list = ALL.filter((t) => t[5] === kind), shapes = F.shapes[of[kind]], sh = shapes[kind === 'apple' ? 1 : 0], k = { list, wide: !pl && !bush, n: list.length, m: new Float32Array(list.length * 16), c: new Float32Array(list.length * 3) };
    list.forEach(([x, z, , s, turn, , gold], i) => { const y = Land.heightAt(x, z) - 0.12, tall = pl; q.setFromAxisAngle(up, tall ? turn * 0.16 - 0.5 : turn); if (tall) q.premultiply(q2.setFromAxisAngle(ax, R.range(-0.035, 0.035))); m4.compose(new THREE.Vector3(x, y, z), q, tall ? new THREE.Vector3(s * R.range(0.84, 1.2), s * R.range(0.9, 1.18), s * R.range(0.84, 1.2)) : new THREE.Vector3(s, s * R.range(0.92, 1.08), s)); m4.toArray(k.m, i * 16); k.c.set(gold ? GOLD[i % 3] : R.pick(COLS[pl ? 'poplar' : kind]), i * 3); if (!bush) zone.circle(x, z, tall ? 0.42 : Math.max(0.2, sh.rad * s), y - 1, y + 9); });
    let leaf = sh.leaf, trunk = sh.trunk, lo = sh.lo; if (pl) { leaf = plume(F.shapes.bush, kind === 'poplar' ? 0 : +kind[1]); trunk = pole(); lo = pop; } if (bush) trunk = null;
    k.leaf = inst(leaf, F.leafMats[pl ? 'small' : sh.tex], Math.min(520, k.n), true, true); k.trunk = trunk ? inst(trunk, F.trunkMat, Math.min(520, k.n), false, true) : null; k.lo = inst(lo, F.loMat, k.n, true, false); SETS.push(k);
  }
  const b = F.shapes.bush[0]; leaves = inst(b.leaf, F.leafMats[b.tex], 1500, true, false); b.leaf.computeBoundingBox(); leaves.userData.r = (b.leaf.boundingBox.max.x - b.leaf.boundingBox.min.x) / 2; last = [1e9, 1e9];
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _u = new THREE.Vector3(0, 1, 0), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _f = new THREE.Vector3(); let look = 0;
/* which are near: asked again once the eye has gone nine metres */
export function greening() {
  if (!SETS.length) return; const c = G.camera.position; G.camera.getWorldDirection(_f); const fl = Math.hypot(_f.x, _f.z), way = fl < 0.8 ? 9 : Math.atan2(_f.z, _f.x), turned = Math.abs(((way - look + 9.42478) % 6.28319) - 3.14159) > 0.2 || (way === 9) !== (look === 9);
  if (Math.abs(c.x - last[0]) + Math.abs(c.z - last[1]) < 9 && !turned) return; const moved = Math.abs(c.x - last[0]) + Math.abs(c.z - last[1]) >= 9; if (moved) last = [c.x, c.z]; look = way;
  /* a far tree well outside the view is left out, unless one looks steeply down: asked again at a turn of eleven degrees, and kept to 25 past the picture's edge */
  const wideCos = way === 9 ? -2 : Math.cos(Math.min(3.1, Math.atan(Math.tan(G.camera.fov * 0.00872665) * G.camera.aspect) + 0.44)), fx = _f.x / (fl || 1), fz = _f.z / (fl || 1), cx = c.x, cz = c.z; const reach = G.quality === 0 ? 60 : 105, wide = G.quality === 0 ? 60 : G.quality === 1 ? 140 : 210;   /* a broad tree's own leaves are few, and reach further than a poplar's: past them it is a smooth lump (Session 3758) */
  for (const k of SETS) { let nh = 0, nl = 0; const cap = k.leaf.instanceMatrix.count, a = k.leaf.instanceMatrix.array, far = k.wide ? wide : reach, t = k.trunk && k.trunk.instanceMatrix.array, o = k.lo.instanceMatrix.array, ac = k.leaf.instanceColor.array, oc = k.lo.instanceColor.array;
    for (let i = 0; i < k.n; i++) { const L = k.list[i], near = Math.hypot(L[0] - c.x, L[1] - c.z) < (k.wide ? far * Math.min(1.6, Math.max(1, L[3])) : far) && nh < cap, dx = L[0] - cx, dz = L[1] - cz, d = near ? nh : nl; if (!near && dx * fx + dz * fz < wideCos * Math.hypot(dx, dz)) continue; (near ? a : o).set(k.m.subarray(i * 16, i * 16 + 16), d * 16); (near ? ac : oc).set(k.c.subarray(i * 3, i * 3 + 3), d * 3); if (near) { if (t) t.set(k.m.subarray(i * 16, i * 16 + 16), d * 16); nh++; } else nl++; }
    k.leaf.count = nh; k.lo.count = nl; k.leaf.visible = nh > 0; k.lo.visible = nl > 0; if (k.trunk) { k.trunk.count = nh; k.trunk.visible = nh > 0; } for (const m of [k.leaf, k.trunk, k.lo]) if (m) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
  if (!moved) return; let n = 0; const R = reach * 0.52, r0 = leaves.userData.r; for (let i = 0; i < CLUMPS.length && n < 1500; i++) { const [x, z, s, v] = CLUMPS[i]; if (Math.abs(x - c.x) > R || Math.abs(z - c.z) > R || Math.hypot(x - c.x, z - c.z) > R) continue; const k = s / r0; _p.set(x, Land.heightAt(x, z) + (v ? 0.55 : 0.4), z); _q.setFromAxisAngle(_u, i * 2.4); _s.set(k, k * (v ? 1.15 : 1.25), k); _m.compose(_p, _q, _s); _m.toArray(leaves.instanceMatrix.array, n * 16); const q = (v ? VINE : LEAF)[i % 3]; leaves.instanceColor.array.set([q[0] * 1.25, q[1] * 1.25, q[2] * 1.25], n * 3); n++; }
  leaves.count = n; leaves.visible = n > 0; leaves.instanceMatrix.needsUpdate = true; leaves.instanceColor.needsUpdate = true;
}
