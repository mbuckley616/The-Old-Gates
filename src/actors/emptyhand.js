/* global THREE */
// A hand with nothing in it (Session 4204; his "Hands still look awkward/phase into clothing").
//
// Three things were wrong, and each was one thing for everybody:
//   - an empty right hand was laid as a hand that holds a blade is (`rd`, anim.js), so its wrist was bent square to the forearm wherever a pose
//     had no blade to point. A pose that has nothing in a hand says so now (`bare`), and says only which way the palm looks: the hand lies on
//     from the forearm, and the wrist gives so far and no further. A hand that holds something is laid as it was;
//   - a hand hung, or was laid on a thigh, as far from the body as a bare body asks, whatever was worn. What is worn is measured (`cutOf`,
//     `lapOf`), once for each shape, off the near body: nobody far away is measured, and nothing is measured twice;
//   - every hand was the same hand: each person's two arms hang a little differently now, and from the next person's (`ownOf`).
// The fingers themselves are figure.js's.
import { clamp, lerp } from '../core/util.js';

const V3 = THREE.Vector3, QT = THREE.Quaternion;
/* rest: how far shut an easy hand is. roll, drop: how far a hanging hand is turned in and bent at the wrist (radians). bend: how far a wrist gives (the cosine). off: a palm's distance from the cloth it is beside. open: the widest an arm stands off for a skirt */
export const HAND = { rest: 0.36, roll: 0.34, drop: 0.1, bend: 0.66, off: 0.053, open: 0.36 };
const TOP = 1.34, LOW = 0.66, STEP = 0.02, N = Math.round((TOP - LOW) / STEP) + 1;

/* ---- what a pose says ---- */
/* which way each palm looks, in the body's own space (x to the right hand, y up, −z before it); null for a hand that holds something. `c`: how far shut, 0 to 1 */
export function bare(P, R, L, c = HAND.rest) { if (R) { P.er = 1; P.pr.set(R[0], R[1], R[2]); P.cr = c; } if (L) { P.el = 1; P.pl.set(L[0], L[1], L[2]); P.cl = c; } }
/* a pose with a thing put in one of its hands after: the hand that goes to it is not empty */
const _wr = new V3(), _wl = new V3();
export function filled(P, k) { _wr.copy(P.rh); _wl.copy(P.lh); k.hand(P); if (!_wr.equals(P.rh)) P.er = P.kr = P.join = 0; if (!_wl.equals(P.lh)) P.el = P.kl = P.join = 0; }
/* laid on the thigh under it, as one who sits with nothing to do lays both (`_onThigh`, anim.js) */
export function onKnees(P, r = 1, l = 1) { if (r) { P.kr = r; P.rw = 0; } if (l) { P.kl = l; P.lw = 0; } }
/* one hand laid in the other: before the belly (1), behind the back (2), or in the lap of one who sits (3) */
export function joined(P, where) { P.join = where; P.rw = P.lw = 1; }

/* ---- one person's hands and not another's: off where their breath begins, so nothing is rolled for it ---- */
export function ownOf(seed) { const h = (k) => { const s = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; }; return { ab: [0.022 + 0.022 * h(1), 0.022 + 0.022 * h(2)], sw: [0.06 * h(3), 0.06 * h(4)], el: [0.11 * h(5), 0.11 * h(6)], roll: [0.2 * h(7), 0.2 * h(8)], drop: [0.09 * h(9), 0.09 * h(10)], curl: [0.08 * h(11), 0.08 * h(12)], t: 3 * h(13) }; }

/* ---- how a bare hand lies: `f0` the way the forearm points, `n` where the palm should look, both in the world. Leaves the hand's turn in `qf`, and takes the forearm's (`qb`) half of the way round with it ---- */
const _f = new V3(), _n = new V3(), _X = new V3(), _Y = new V3(), _Z = new V3(), _q = new QT(), _m = new THREE.Matrix4();
function frame(out, f, n, R) { _Y.copy(f).negate(); _X.copy(n).addScaledVector(f, -n.dot(f)).normalize(); if (R) _X.negate(); _Z.crossVectors(_X, _Y); return out.setFromRotationMatrix(_m.makeBasis(_X, _Y, _Z)); }
export function layBare(R, f0, n, qb, qf, to = f0) {
  _n.copy(n).normalize(); _f.copy(to).addScaledVector(_n, -to.dot(_n)); const s = _f.length(); if (s < 0.35) { _f.y += 0.35 - s; _f.addScaledVector(_n, -_f.dot(_n)); } _f.normalize();   /* (a palm that looks straight along its forearm has its fingers up) */
  const c = _f.dot(f0); if (c < HAND.bend) { /* as far over as the wrist goes */ const a = Math.acos(clamp(c, -1, 1)), b = Math.acos(HAND.bend); _f.multiplyScalar(Math.sin(b)).addScaledVector(f0, Math.sin(a - b)).normalize(); }
  frame(_q, f0, _n, R); qb.slerp(_q, 0.5); frame(qf, _f, _n, R);
}

/* ---- what is worn, as it stands: at each height how far it comes out to either side (beside a hand that hangs, and anywhere), before and behind. Off the near body as it was made, once for each shape ---- */
/* the near body and whatever else is put on over it (Mildred's mail); what was measured is kept by the last of them */
const _on = [], worn = (rig) => { const e = rig.person, m = e && e.near; _on.length = 0; if (!m || !m.isSkinnedMesh) return null; _on.push(m); for (const o of rig.root.children) if (o.isSkinnedMesh && o !== m && o !== e.mid && o !== rig.mesh && !(e.fig && o === e.fig.far) && o.visible && o.geometry.index && o.geometry.attributes.skinIndex) _on.push(o); return _on; };
/* a measure takes a few thousandths of a second, so there is one to a frame at the most, however many come near you at once: the next waits its turn, its arms as a bare body's till then */
let last = -1e9; const wait = () => { const t = performance.now(); if (t - last < 14) return true; last = t; return false; };
const CUT = new WeakMap(), SKIP = /^(arm|fore|hand|fin|thumb|cap|head|neck|jaw|lid|brow|lip|corn|under)/;
function mainBones(m) { const g = m.geometry; let d = g.userData.main; if (d) return d; const I = g.attributes.skinIndex, W = g.attributes.skinWeight; d = new Uint8Array(I.count); for (let i = 0; i < I.count; i++) { let b = 0; for (let q = 1; q < 4; q++) if (W.getComponent(i, q) > W.getComponent(i, b)) b = q; d[i] = I.getComponent(i, b); } return (g.userData.main = d); }
export function cutOf(rig) {
  const all = worn(rig); if (!all) return null; const key = all[all.length - 1].geometry; let o = CUT.get(key); if (o) return o; if (wait()) return null; const F32 = () => new Float32Array(N);
  o = { side: [F32(), F32()], wide: [F32(), F32()], front: F32(), back: F32(), hang: [0, 0], swing: [0, 0] };
  for (const m of all) { const g = m.geometry, B = m.skeleton.bones, D = mainBones(m), skip = B.map((b) => SKIP.test(b.name)), P = g.attributes.position, X = g.index.array; for (let t = 0; t < X.length; t += 3) {
    if (skip[D[X[t]]] || skip[D[X[t + 1]]] || skip[D[X[t + 2]]]) continue;
    for (let e = 0; e < 3; e++) {
      const a = X[t + e], b = X[t + (e + 1) % 3], ya = P.getY(a), yb = P.getY(b), lo = Math.min(ya, yb), hi = Math.max(ya, yb); if (hi < LOW || lo > TOP || hi - lo < 1e-6) continue;
      for (let k = Math.max(0, Math.ceil((lo - LOW) / STEP)); k < N && LOW + k * STEP <= hi; k++) {
        const u = (LOW + k * STEP - ya) / (yb - ya), x = P.getX(a) + (P.getX(b) - P.getX(a)) * u, z = P.getZ(a) + (P.getZ(b) - P.getZ(a)) * u, i = x > 0 ? 0 : 1, w = Math.abs(x);
        if (w > o.wide[i][k]) o.wide[i][k] = w; if (z < -0.01 && z > -0.2 && w > o.side[i][k]) o.side[i][k] = w; if (w < 0.11) { if (-z > o.front[k]) o.front[k] = -z; if (z > o.back[k]) o.back[k] = z; }
      }
    }
  } }
  /* how wide of the shoulder's line an arm hangs for its hand to be clear of it: standing, and swinging past the widest of it */
  const m = all[0], at = m.skeleton.bones.findIndex((b) => b.name === 'armR'), y0 = _m.copy(m.skeleton.boneInverses[at]).invert().elements[13];
  for (let i = 0; i < 2; i++) { const xs = Math.abs(rig.bones[i ? 'armL' : 'armR'].position.x); for (const [to, w] of [[o.hang, o.side], [o.swing, o.wide]]) for (let s = 0.57; s < 0.71; s += 0.02) { const y = y0 - 0.28 - (s - 0.28) * 0.95, q = w[i][clamp(Math.round((y - LOW) / STEP), 0, N - 1)]; to[i] = Math.max(to[i], (q + HAND.off + (to === o.swing ? 0.016 : 0) - xs) / s); } to01(o.hang, i); to01(o.swing, i); }
  CUT.set(key, o); return o;
}
function to01(a, i) { a[i] = Math.asin(clamp(a[i], 0, Math.sin(HAND.open))); }
const read = (a, y) => { const u = clamp((y - LOW) / STEP, 0, N - 1.001), k = Math.floor(u); return lerp(a[k], a[k + 1], u - k); };
/* how far what is worn stands before the breast where two forearms would lie, a cape or a fur over it and all */
export const before = (cut, a = 1.06, b = 1.2) => { let d = 0; for (let y = a; y <= b; y += STEP) d = Math.max(d, read(cut.front, y)); return d; };
/* a hand asked for inside what is worn by one who stands is moved straight out of it */
export function outOf(cut, v, off = HAND.off) { if (v.y < LOW || v.y > TOP) return; const W = read(cut.wide[v.x > 0 ? 0 : 1], v.y) + off, D = read(v.z < 0 ? cut.front : cut.back, v.y) + off, r = Math.hypot(v.x / W, v.z / D); if (r < 1 && r > 0.05) { v.x /= r; v.z /= r; } }

/* one hand in the other: where each wrist is, which way each palm looks and its fingers point, all in the body's space */
const JOIN = { n: [new V3(), new V3()], f: [new V3(), new V3()], at: [new V3(), new V3()] };
export function joinAt(where, cut, lap, y) {
  const J = JOIN, R = 0, L = 1, PALM = 0.072;
  if (where < 1.5) { const d = Math.max(read(cut.front, y), read(cut.front, y - 0.06)) + 0.03; J.n[R].set(0, 0, 1); J.n[L].set(0, 0, 1); J.f[R].set(-0.82, -0.57, 0); J.f[L].set(0.82, -0.57, 0); J.at[L].set(-0.005, y, -d); J.at[R].set(0.012, y + 0.012, -d - 0.032); }
  else if (where < 2.5) { const d = Math.max(read(cut.back, y), read(cut.back, y - 0.06)) + 0.026; J.n[R].set(0, 0, 1); J.n[L].set(0, 0, 1); J.f[R].set(-0.82, -0.57, 0); J.f[L].set(0.82, -0.57, 0); J.at[R].set(0.005, y, d); J.at[L].set(-0.01, y + 0.01, d + 0.034); }
  else { const [h, z] = lap; J.n[R].set(0, -1, -0.1); J.n[L].set(0, -1, -0.1); J.f[R].set(-0.8, 0, -0.6); J.f[L].set(0.8, 0, -0.6); J.at[L].set(-0.005, h + 0.03, z); J.at[R].set(0.012, h + 0.062, z + 0.01); }
  for (let i = 0; i < 2; i++) { J.f[i].normalize(); J.at[i].addScaledVector(J.f[i], -PALM); } return J;
}

/* ---- and as it lies over the legs of one who sits: how far up off each thigh's bone the cloth is under the wrist and under the fingers, and how high and how far forward the lap is between them. Asked of the
   body once it has sat, once for each shape and each way of sitting (a thigh's slope, to a tenth) ---- */
const LAPS = new WeakMap(), _p = new V3(), _r = new V3(), _M = [];
export function lapOf(rig, legs, sc) {
  const on = worn(rig); if (!on) return null; const key = on[on.length - 1].geometry, slope = Math.round((legs[0].ky - legs[0].hy) / sc / 0.05); let all = LAPS.get(key); if (!all) LAPS.set(key, all = new Map()); let o = all.get(slope); if (o) return o; if (wait()) return null;
  const root = rig.root; root.updateWorldMatrix(true, true); _m.copy(root.matrixWorld).invert();
  /* the top of the cloth over a point of the floor, in the body's own space */
  const tops = [], ask = (x, z) => tops.push({ x, z, y: -1 }) - 1, leg = legs.map((l, i) => { const h = new V3(l.hx, l.hy, l.hz).applyMatrix4(_m), k = new V3(l.kx, l.ky, l.kz).applyMatrix4(_m), a = k.clone().sub(h); return { h, a, q: [0.5, 0.6, 0.7, 0.8, 0.9].map((u) => [-0.03, 0.03].map((e) => ask(h.x + a.x * u + e, h.z + a.z * u))), i }; }), mid = [-0.06, 0, 0.06].map((x) => [-0.2, -0.26, -0.32].map((z) => ask(x, z)));
  for (const m of on) { const g = m.geometry, B = m.skeleton.bones, D = mainBones(m), skip = B.map((b) => SKIP.test(b.name) || /^(shin|foot|toe|chest|spine)/.test(b.name)), P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, X = g.index.array;
  B.forEach((b, i) => (_M[i] || (_M[i] = new THREE.Matrix4())).multiplyMatrices(b.matrixWorld, m.skeleton.boneInverses[i]).premultiply(_m).multiply(m.bindMatrix));
  const pos = new Float32Array(P.count * 3), done = new Uint8Array(P.count), skin = (i) => { if (done[i]) return; done[i] = 1; _r.set(0, 0, 0); for (let q = 0; q < 4; q++) { const w = W.getComponent(i, q); if (w) _r.addScaledVector(_p.fromBufferAttribute(P, i).applyMatrix4(_M[I.getComponent(i, q)]), w); } pos[i * 3] = _r.x; pos[i * 3 + 1] = _r.y; pos[i * 3 + 2] = _r.z; };
  for (let t = 0; t < X.length; t += 3) {
    const a = X[t], b = X[t + 1], c = X[t + 2]; if (skip[D[a]] || skip[D[b]] || skip[D[c]]) continue; skin(a); skin(b); skin(c);
    const ax = pos[a * 3], az = pos[a * 3 + 2], bx = pos[b * 3], bz = pos[b * 3 + 2], cx = pos[c * 3], cz = pos[c * 3 + 2], det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(det) < 1e-9) continue;
    for (const s of tops) { const u = ((bz - cz) * (s.x - cx) + (cx - bx) * (s.z - cz)) / det, v = ((cz - az) * (s.x - cx) + (ax - cx) * (s.z - cz)) / det; if (u < 0 || v < 0 || u + v > 1) continue; const y = u * pos[a * 3 + 1] + v * pos[b * 3 + 1] + (1 - u - v) * pos[c * 3 + 1]; if (y > s.y && y < 1.1) s.y = y; }
  } }
  const top = (q) => Math.max(...q.map((k) => tops[k].y)); o = { up: [], lap: null };
  for (const l of leg) { const n = l.a.length(), flat = Math.hypot(l.a.x, l.a.z) / n, at = (j, u) => (top(l.q[j]) - (l.h.y + l.a.y * u)) * flat; o.up.push([Math.max(at(0, 0.5), at(1, 0.6)), Math.max(at(3, 0.8), at(4, 0.9), at(2, 0.7))]); }
  o.lap = [Math.max(...mid.map(top)), -0.26]; all.set(slope, o); return o;
}
/* how far shut an easy hand is, now: never quite still */
export const easyCurl = (own, i, t) => HAND.rest + own.curl[i] + 0.045 * Math.sin(t * 0.37 + own.t + i * 2.1) * Math.sin(t * 0.13 + own.t);
