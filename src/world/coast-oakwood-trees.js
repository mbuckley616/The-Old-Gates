/* global THREE */
/* Piece 15's trees (Session 3728): old oaks, low and wide, each wider than it is tall, on a short thick trunk that parts
   into great crooked limbs a man could nearly reach; three shapes of them, each stood many times, near and far, as the
   region's own trees are (render/flora.js), whose leaf, bark and far materials these use. Under them bracken, turning.
   From far off the whole wood is the three far shapes: three draws. Every number is a first guess */
import { G } from '../game/ctx.js';
import * as Land from './land.js';
import { crownGeo, leafMaterial } from '../render/flora.js';
import { mergeGeos } from '../render/shared.js';
import { TAU, lerp, sat, smooth, rng, fbm, hash2 } from '../core/util.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0);
const BARK = new THREE.Color(0x5a4a38), PALE = new THREE.Color(0x7a6d58), MOSS = new THREE.Color(0x53602f);

/* a limb or a trunk: a skin round a bent line of points, each with its radius; `lobes` flutes it at the foot */
export function skin(line, seg, o = {}) {
  const pos = [], nor = [], col = [], idx = [], n = line.length, ph = o.ph || 0;
  let side = V3(1, 0, 0.3).normalize();
  line.forEach((p, i) => {
    const d = (i < n - 1 ? line[i + 1].p.clone().sub(p.p) : p.p.clone().sub(line[i - 1].p)).normalize(); side = side.clone().addScaledVector(d, -side.dot(d)).normalize(); const b = V3().crossVectors(d, side);
    for (let j = 0; j <= seg; j++) {
      const a = (j % seg) / seg * TAU, fl = o.lobes ? 1 + (o.flare || 0.4) * Math.exp(-Math.max(p.p.y, 0) / 0.8) * Math.cos(a * o.lobes / 2 + ph) ** 2 + 0.07 * Math.sin(a * 3 + ph + i) : 1 + 0.06 * Math.sin(a * 2 + i * 1.7);
      const q = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(b, Math.sin(a)); pos.push(p.p.x + q.x * p.r * fl, p.p.y + q.y * p.r * fl, p.p.z + q.z * p.r * fl); nor.push(q.x, q.y, q.z);
      const m = fbm(q.x * 1.6 + ph, p.p.y * 0.5 + q.z * 1.6, 2, 11) * 0.5 + 0.5, k = (j % 2 ? 0.74 : 1.06) * (0.62 + 0.38 * smooth(-0.6, 2.2, p.p.y)) * (0.85 + 0.3 * m), g = sat(Math.max((1.3 - p.p.y * 0.35) * (0.4 + m * 0.7) * 0.8, smooth(0.15, 0.8, q.y) * 0.8 * smooth(0.35, 0.6, m))) * (o.moss ?? 1), l = smooth(0.55, 0.8, 1 - m) * 0.6;
      for (const c of ['r', 'g', 'b']) col.push(lerp(lerp(BARK[c], PALE[c], l), MOSS[c], g) * k);
    }
    if (i) for (let j = 0; j < seg; j++) { const a = (i - 1) * (seg + 1) + j, c = i * (seg + 1) + j; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  });
  const g = new THREE.BufferGeometry(), f = (a) => new THREE.Float32BufferAttribute(a, 3);
  g.setAttribute('position', f(pos)); g.setAttribute('normal', f(nor)); g.setAttribute('color', f(col)); g.setIndex(idx); return g;
}

/* one oak, a metre a unit at its middle size: the trunk three metres to where it parts, the crown some twenty across */
function makeOak(r) {
  const R = 0.95 + r() * 0.25, H = 2.7 + r() * 0.8, ph = r() * TAU, lean = V3((r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9), head = V3(lean.x, H, lean.z);
  const timber = [skin([{ p: V3(0, -1.2, 0), r: R * 1.5 }, { p: V3(0, 0, 0), r: R * 1.3 }, { p: V3(lean.x * 0.1, 0.55, lean.z * 0.1), r: R * 1.08 }, { p: V3(lean.x * 0.4, H * 0.5, lean.z * 0.4), r: R * 0.94 }, { p: V3(lean.x * 0.85, H * 0.88, lean.z * 0.85), r: R * 1.04 }, { p: head.clone().add(V3(0, 0.55, 0)), r: R * 0.6 }], 14, { lobes: 6, flare: 0.5, ph })], puffs = [], lo = [];
  const n = 6 + Math.floor(r() * 2), a0 = r() * TAU, puff = (p, pr, k = 0.62) => puffs.push({ c: p, r: V3(pr, pr * k, pr), dense: 8.5 });
  for (let i = 0; i < n; i++) {
    const a = a0 + i / n * TAU + (r() - 0.5) * 0.5, len = 6.2 + r() * 2.8, up = 2.4 + r() * 2.2, out = V3(Math.cos(a), 0, Math.sin(a)), across = V3(-out.z, 0, out.x), w = (r() - 0.5) * 1.6;
    const at = (t, y, s) => head.clone().addScaledVector(out, len * t).addScaledVector(across, w * s).add(V3(0, y, 0)), r0 = R * (0.42 + r() * 0.12);
    const L = [{ p: head.clone().addScaledVector(out, R * 0.25).add(V3(0, -0.35, 0)), r: r0 * 1.15 }, { p: at(0.22, up * 0.42, 0.5), r: r0 * 0.9 }, { p: at(0.48, up * 0.5 - 0.2, 1), r: r0 * 0.66 }, { p: at(0.74, up * 0.86, 0.3), r: r0 * 0.44 }, { p: at(1, up, -0.3), r: r0 * 0.16 }];
    timber.push(skin(L, 7, { ph: ph + i, moss: 0.8 }));
    /* a branch up off its elbow, and one out off the far half */
    const e1 = L[2].p.clone().add(V3((r() - 0.5) * 1.6, 2.2 + r(), (r() - 0.5) * 1.6)), e2 = L[3].p.clone().addScaledVector(across, (r() < 0.5 ? -1 : 1) * (1.7 + r())).add(V3(0, 0.5, 0));
    timber.push(skin([{ p: L[2].p, r: r0 * 0.36 }, { p: e1, r: 0.05 }], 5, { moss: 0.4 }), skin([{ p: L[3].p, r: r0 * 0.28 }, { p: e2, r: 0.04 }], 5, { moss: 0.3 }));
    puff(L[4].p.clone().add(V3(0, 0.5, 0)), 2.3 + r() * 0.6); puff(e1.add(V3(0, 0.6, 0)), 2.3 + r() * 0.5); puff(e2, 1.6 + r() * 0.4);
    if (i === 0 || i === 3) { const c = at(0.72, up + 0.9, 0); lo.push({ c, r: V3(5, 2.6, 5) }); }
  }
  for (let i = 0; i < 3; i++) { const a = a0 + i * 2.1, e = head.clone().add(V3(Math.cos(a) * 1.9, 4.9 + r() * 1.1, Math.sin(a) * 1.9)); timber.push(skin([{ p: head, r: R * 0.36 }, { p: head.clone().lerp(e, 0.55).add(V3(r() - 0.5, 0, r() - 0.5)), r: R * 0.22 }, { p: e, r: 0.06 }], 6, { moss: 0.4 })); puff(e, 2.7 + r() * 0.4, 0.58); }
  lo.push({ c: head.clone().add(V3(0, 4.3, 0)), r: V3(7.4, 3.1, 7.4) });
  return { trunk: mergeGeos(timber), leaf: crownGeo(puffs, r, [[1, 1, 1], [0.86, 0.9, 0.8], [1.12, 1.06, 0.88]], 0.36), lo: mergeGeos([strip(skin([{ p: V3(0, -1, 0), r: R * 1.35 }, { p: V3(0, 0.6, 0), r: R }, { p: head.clone().add(V3(0, 1.4, 0)), r: R * 0.9 }], 6)), ...blobs(lo)]), rad: R * 1.02 };
}
/* the far trunk takes the leaf's colour as well as its own, so its own is set the other way */
const strip = (g) => { const c = g.attributes.color.array; for (let i = 0; i < c.length; i += 3) { const k = c[i] * 2.4; c[i] = k * 1.6; c[i + 1] = k; c[i + 2] = k * 2.6; } return g; };
/* the far crown: a few lumps, their light laid from the crown's heart outward, pale over and dark under */
function blobs(list) {
  const cen = V3(); let y0 = 1e9, y1 = -1e9; for (const p of list) { cen.add(p.c); y0 = Math.min(y0, p.c.y - p.r.y); y1 = Math.max(y1, p.c.y + p.r.y); } cen.divideScalar(list.length);
  return list.map((p) => {
    const g = new THREE.IcosahedronGeometry(1, 1); g.deleteAttribute('uv'); const P = g.attributes.position, N = g.attributes.normal, C = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { const v = V3(P.getX(i), P.getY(i), P.getZ(i)), n = fbm(v.x * 2.6 + p.c.x, v.y * 2.4 + v.z * 2.9 + p.c.z, 2, 5), j = 1.02 + 0.62 * n; v.multiplyScalar(j).multiply(p.r).add(p.c); P.setXYZ(i, v.x, v.y, v.z); const s = v.clone().sub(cen); s.y *= 1.5; s.normalize(); N.setXYZ(i, s.x, s.y, s.z); C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = (0.36 + 0.62 * sat((v.y - y0) / (y1 - y0))) * (0.92 + 0.85 * n) * 0.8; }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g;
  });
}

/* ---------------- the bracken ---------------- */
function frondTexture() {
  const w = 128, h = 256, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  for (let i = 0; i < 17; i++) { const t = i / 17, y = h - 14 - t * (h - 26), l = 58 * Math.pow(1 - t, 0.75) * (i ? 1 : 0.7) + 3, k = 190 + 40 * t; for (const s of [-1, 1]) { g.fillStyle = `rgb(${k},${k},${k})`; g.beginPath(); g.moveTo(64, y + 6); g.quadraticCurveTo(64 + s * l * 0.5, y + 1, 64 + s * l, y - l * 0.34); g.quadraticCurveTo(64 + s * l * 0.5, y - 9 - l * 0.12, 64, y - 6); g.fill(); } }
  g.fillStyle = 'rgb(150,140,120)'; g.fillRect(62, 8, 4, h - 8);
  const d = g.getImageData(0, 0, w, h).data, out = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, o = ((h - 1 - y) * w + x) * 4, a = d[i + 3]; for (let k = 0; k < 3; k++) out[o + k] = a < 10 ? 190 : d[i + k]; out[o + 3] = a; }
  const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
function fernGeo(r) {
  const pos = [], nor = [], col = [], uv = [], idx = [], N = 9;
  for (let f = 0; f < N; f++) {
    const a = f / N * TAU + r() * 0.5, l = 0.95 + r() * 0.4, w = 0.24 + r() * 0.08, rise = 0.75 + r() * 0.35, dx = Math.cos(a), dz = Math.sin(a);
    for (let i = 0; i <= 3; i++) { const t = i / 3, o = 0.06 + l * Math.sin(t * 1.25), y = rise * Math.sin(t * 2.1) * 0.95 + 0.02; for (const s of [-1, 1]) { pos.push(dx * o - dz * w * s, y, dz * o + dx * w * s); nor.push(dx * 0.35, 0.9, dz * 0.35); const k = 0.5 + 0.55 * t; col.push(k, k, k); uv.push(s > 0 ? 1 : 0, t); } if (i) { const b = f * 8 + (i - 1) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
  }
  const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.setIndex(idx); return g;
}

/* ---------------- many of a thing, near ones fine ---------------- */
class Stand {
  constructor(g, name, list, near, far, reach, cap) {
    this.list = list; this.reach = reach; this.m = []; const n = list.length, make = (geo, mat, c, shadow, tint, k) => { const m = new THREE.InstancedMesh(geo, mat, c); m.name = name + k; m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.count = 0; m.visible = false; m.matrixAutoUpdate = false; if (tint) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(c * 3), 3); g.add(m); return m; };
    this.cap = Math.min(n, cap); this.near = near.map((q, i) => make(q.geo, q.mat, this.cap, q.shadow, q.tint, ':near' + i)); this.far = far ? make(far.geo, far.mat, n, false, true, ':far') : null; if (this.far && n) { const b = new THREE.Box3(), v = new THREE.Vector3(); for (const t of list) b.expandByPoint(v.setFromMatrixPosition(t.m)); this.far.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); this.far.boundingSphere.radius += 16; this.far.frustumCulled = true; } /* the whole wood's round: it was drawn with one's back to it (Session 3758) */ this.x = 1e9; this.z = 1e9;
  }
  put(m, i, t) { t.m.toArray(m.instanceMatrix.array, i * 16); if (m.instanceColor) m.instanceColor.array.set(t.col, i * 3); }
  update(x, z, step) {
    if (Math.hypot(x - this.x, z - this.z) < step) return; this.x = x; this.z = z; let a = 0, b = 0; const R2 = this.reach * this.reach;
    for (const t of this.list) { const d = (t.x - x) ** 2 + (t.z - z) ** 2; if (d < R2 && a < this.cap) { for (const m of this.near) this.put(m, a, t); a++; } else if (this.far) { t.m.toArray(this.far.instanceMatrix.array, b * 16); this.far.instanceColor.array.set(t.off, b++ * 3); } }
    const done = (m, n) => { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
    for (const m of this.near) done(m, a); if (this.far) done(this.far, b);
  }
}
/* leaf colours, linear: an old wood in late summer, the light through it gold */
const GREENS = [[0.135, 0.19, 0.05], [0.115, 0.175, 0.048], [0.155, 0.2, 0.05], [0.125, 0.18, 0.055], [0.175, 0.2, 0.05], [0.36, 0.215, 0.045], [0.3, 0.13, 0.04]], FERN = [[0.13, 0.17, 0.045], [0.2, 0.17, 0.05], [0.27, 0.16, 0.05], [0.12, 0.16, 0.045]];
/* and from far off two greens, in drifts, and the few that have turned */
const FAR = [[0.12, 0.178, 0.048], [0.16, 0.2, 0.052], [0.35, 0.215, 0.047], [0.29, 0.13, 0.04]], STANDS = [];
export function* plantOaks(g, zone, list) {
  const made = G.flora.made, r = rng('coast:oakwood:shapes'), S = []; for (let i = 0; i < 3; i++) { S.push(makeOak(r)); yield; } const q = new THREE.Quaternion(), out = [[], [], []];
  for (const t of list) {
    const y = Land.heightAt(t.x, t.z), sy = t.big ? 0.92 + 0.16 * hash2(t.x, t.z, 9) : 1.25, c = GREENS[t.tint < 0.78 ? Math.floor(t.tint * 6.4) : t.tint < 0.93 ? 5 : 6], j = 0.85 + 0.3 * hash2(t.x, t.z, 8);
    q.setFromAxisAngle(UP, t.rot); out[t.v].push({ x: t.x, z: t.z, m: new THREE.Matrix4().compose(V3(t.x, y - 0.05, t.z), q, V3(t.s, t.s * sy, t.s)), col: [c[0] * j, c[1] * j, c[2] * j], off: FAR[t.tint >= 0.93 ? 3 : t.tint >= 0.78 ? 2 : fbm(t.x * 0.02, t.z * 0.02, 2, 381) > 0 ? 1 : 0] });
    zone.circle(t.x, t.z, S[t.v].rad * t.s, y - 2, y + 3.4 * t.s * sy);
  }
  STANDS.length = 0;
  S.forEach((s, v) => STANDS.push([new Stand(g, 'coast:oakwood:oak' + v, out[v], [{ geo: s.trunk, mat: made.trunkMat, shadow: true }, { geo: s.leaf, mat: made.leafMats.broad, shadow: true, tint: true }], { geo: s.lo, mat: made.loMat }, 105, 90), 8]));
}
export function* plantFerns(g, inWood, okay) {
  const list = [], q = new THREE.Quaternion(), r = rng('coast:oakwood:fern');
  let n = 0; for (let z = 562; z < 1010; z += 1.9) for (let x = (n++ % 12 || (yield), -430); x < 46; x += 1.9) {
    const X = x + r() * 1.7, Z = z + r() * 1.7, f = fbm(X * 0.045, Z * 0.045, 3, 378) + 0.25 * fbm(X * 0.3, Z * 0.3, 2, 379); if (f < 0.12 || !inWood(X, Z) || okay(X, Z) < 0.4) continue;
    const s = (0.75 + 0.5 * r()) * (0.8 + smooth(0.12, 0.35, f) * 0.35), c = FERN[Math.floor(r() * 4)], j = 0.85 + 0.3 * r(); q.setFromAxisAngle(UP, r() * TAU);
    list.push({ x: X, z: Z, m: new THREE.Matrix4().compose(V3(X, Land.heightAt(X, Z) - 0.04, Z), q, V3(s, s * (0.85 + 0.3 * r()), s)), col: [c[0] * j, c[1] * j, c[2] * j] });
  }
  yield; STANDS.push([new Stand(g, 'coast:oakwood:fern', list, [{ geo: fernGeo(r), mat: leafMaterial(frondTexture()), shadow: false, tint: true }], null, 62, 1500), 6]); return list.length;
}
export const treesTick = () => { const c = G.camera.position; if (c.x < -520 || c.x > 140 || c.z < 480) { for (const [s] of STANDS) s.update(-3000, 3000, 1); return; } for (const [s, step] of STANDS) s.update(c.x, c.z, step); };
