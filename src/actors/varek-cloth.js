/* global THREE */
/* How Varek's cloth moves (Session 3995): chains of joints down his skirts and round his sleeves' mouths (varek-robe.js,
   `chains`), kept in the world, so what he does the cloth does after him. The air near him is slower than anybody's: hardly
   any weight in it, a great deal of drag, and a long swell that goes round him with nothing blowing. Each joint is drawn
   by a bone of its own, so the graphics card bends the cloth and this moves a hundred points.

   A joint is asked back, gently, to where the body would carry it (`home`): over the thighs and down the shins when he
   sits. It is kept its length from the joint above and near its neighbours, out of the arms and legs, and off the floor. */
import { clamp01, sm } from './varek-mesh.js';
import { TOPY, STEP, JN } from './varek-robe.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _x = new V3(), _y = new V3(), _z = new V3(), _m = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _s = new THREE.Matrix4(), now = (p) => p.at;
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export class Cloth {
  constructor(rig, L) {
    this.rig = rig; this.L = L; this.t = 0; this.fresh = true; this.sets = {}; this.seat = null; this.sit = 0;
    for (const c of L) {
      (this.sets[c.set] ||= [])[c.c] = c; c.sleeve = c.sx !== undefined; c.back = !c.sleeve && Math.cos(c.a) < 0.3; c.behind = c.back && Math.cos(c.a) < -0.5;
      c.q = c.p.map((p, j) => ({ rest: new V3(...p), at: new V3(), was: new V3(), home: new V3(), len: j ? dist3(p, c.p[j - 1]) : 0, bone: rig.mesh.skeleton.getBoneByName(c.id + '_' + j), inv: new THREE.Matrix4(), w: this.weights(c, p, j) }));
      for (const q of c.q) { q.bone.matrixAutoUpdate = false; rig.mesh.add(q.bone); }
    }
    for (const k in this.sets) { const S = this.sets[k]; for (const c of S) { const n = c.wrap ? S[(c.c + 1) % c.n] : S[c.c + 1]; c.next = n || null; c.prev = (c.wrap ? S[(c.c + c.n - 1) % c.n] : S[c.c - 1]) || null; c.gap = n ? c.q.map((q, j) => q.rest.distanceTo(n.q[j].rest)) : null; } }
    /* where every bone of the body stood when the cloth was cut, so a joint can be carried by it */
    this.bodyInv = {}; for (const k in rig.rest) { const r = rig.rest[k]; this.bodyInv[k] = new THREE.Matrix4().makeTranslation(-r.x, -r.y, -r.z); }
    for (const c of L) c.q.forEach((q, j) => { this.frame(c, j, (p) => p.rest, _m); q.inv.copy(_m).invert(); });
  }
  weights(c, p, j) {
    if (c.sleeve) return [['fore' + (c.sx > 0 ? 'R' : 'L'), 1]];
    if (!j) return [['hips', 1]];
    /* the front goes over the thighs and down the shins; the sides half; the back hardly */
    const f = clamp01(0.55 + 0.75 * Math.cos(c.a)), r = clamp01(0.5 + p[0] / 0.16), leg = f * sm(0.93, 0.7, p[1]), sh = sm(0.62, 0.4, p[1]);
    return [['hips', 1 - leg], ['thighR', leg * r * (1 - sh)], ['thighL', leg * (1 - r) * (1 - sh)], ['shinR', leg * r * sh], ['shinL', leg * (1 - r) * sh]].filter((w) => w[1] > 0.001);
  }
  /* the lie of a joint: down along its chain, across toward its neighbour, and out */
  frame(c, j, of, m) {
    const q = c.q, n = q.length, A = of(q[j]), up = j ? of(q[j - 1]) : A, dn = j < n - 1 ? of(q[j + 1]) : A, l = c.prev || c, r = c.next || c;
    _y.subVectors(up, dn).normalize(); _x.subVectors(of(r.q[j]), of(l.q[j])); _x.addScaledVector(_y, -_x.dot(_y)); if (_x.lengthSq() < 1e-9) _x.set(1, 0, 0); _x.normalize(); _z.crossVectors(_x, _y);
    return m.makeBasis(_x, _y, _z).setPosition(A);
  }
  /* to be called with the body's matrices brought up to date */
  update(dt, floor, sit = 0) {
    const rig = this.rig, B = rig.bones, root = rig.root, sc = root.matrixWorld.getMaxScaleOnAxis() || 1, e = root.matrixWorld.elements, cx = e[12], cz = e[14]; this.t += dt; const t = this.t; this.sit = sit;
    for (const c of this.L) for (const q of c.q) { q.home.set(0, 0, 0); for (const [k, w] of q.w) q.home.addScaledVector(_a.copy(q.rest).applyMatrix4(_m.multiplyMatrices(B[k].matrixWorld, this.bodyInv[k])), w); }
    this.shape(B, sc, sit, floor);
    const q0 = this.L[0].q[0]; if (this.fresh || q0.at.distanceToSquared(q0.home) > 1) { this.fresh = false; for (const c of this.L) for (const q of c.q) { q.at.copy(q.home); q.was.copy(q.home); } this.settle = 30; }
    if (dt > 0) { let left = Math.min(dt, 0.1); const n = Math.min(4, Math.ceil(left / 0.022)), h = left / n; for (let i = 0; i < n; i++) this.step(h, t, sc, floor, cx, cz, B); }
    /* and each bone is given the lie its joint has come to, in the body's own space, so that whatever is done to the body's
       root afterwards (made smaller, hidden) is done to the cloth too */
    if (Math.abs(rig.mesh.matrixWorld.determinant()) < 1e-9) return; _inv.copy(rig.mesh.matrixWorld).invert(); _s.makeScale(sc, sc, sc);
    for (const c of this.L) c.q.forEach((q, j) => { this.frame(c, j, now, _m); { const a = c.q[Math.max(0, j - 1)], b = c.q[Math.min(c.q.length - 1, j + 1)], r = Math.min(1.08, Math.max(0.12, a.at.distanceTo(b.at) / (a.rest.distanceTo(b.rest) * sc))), E = _m.elements; E[4] *= r; E[5] *= r; E[6] *= r; } /* (gathered, the cloth between the joints is gathered too) */ q.bone.matrix.multiplyMatrices(_inv, _m).multiply(_s).multiply(q.inv); q.bone.matrixWorldNeedsUpdate = true; });
    rig.mesh.updateMatrixWorld(true);
  }
  /* two things the bones cannot say. A sleeve on a raised arm: what is on the arm's upper side lies along it, and what is
     under it hangs, so the mouth falls open. And the skirts of one who sits: they lie on the seat behind him, gathered in */
  shape(B, sc, sit, floor) {
    const seat = this.seat;
    for (const c of this.L) {
      const P = c.q[0].home;
      if (c.sleeve) {
        _y.setFromMatrixColumn(B['fore' + (c.sx > 0 ? 'R' : 'L')].matrixWorld, 1).normalize(); _x.setFromMatrixPosition(B['fore' + (c.sx > 0 ? 'R' : 'L')].matrixWorld); _z.subVectors(P, _x); _z.addScaledVector(_y, -_z.dot(_y)).normalize();   /* (_z: which side of the arm this one is on) */
        const flat = 1 - Math.abs(_y.y), up = sm(0.15, 0.7, -_y.y), k = Math.max(0.92 * flat * sm(0.5, -0.7, _z.y), 0.97 * up); if (k < 0.002) continue; const wide = _z.multiplyScalar(0.45 * up);
        for (let j = 1; j < c.q.length; j++) { const q = c.q[j]; _a.subVectors(q.home, P); const l = _a.length() || 1; _a.multiplyScalar(1 / l); _b.set(_a.x * 0.3 * (1 - up) + wide.x, -1, _a.z * 0.3 * (1 - up) + wide.z).normalize(); _a.lerp(_b, k).normalize(); q.home.copy(P).addScaledVector(_a, l); }
      } else if (sit > 0.01 && seat !== null) {
        const back = sm(0.35, -0.1, Math.cos(c.a)) * sit; if (back < 0.01) continue; for (let j = 1; j < c.q.length; j++) { const q = c.q[j]; _a.subVectors(q.home, P); _a.y = 0; const l = _a.length() || 1; _b.copy(P).addScaledVector(_a, (0.05 + 0.03 * j) * sc / l); _b.y = seat + 0.03 * sc;
          if (c.behind) { const o = [0, 0.1, 0.17, 0.18, 0.24][j] * sc / l; _b.x = P.x + _a.x * o; _b.z = P.z + _a.z * o; _b.y = seat + [0, 0.04, -0.13, -0.34, -0.5][j] * sc; if (floor !== null) _b.y = Math.max(_b.y, floor + 0.02); }   /* (straight behind him they go over the bench's edge and down) */
          q.home.lerp(_b, back); }
      }
    }
  }
  step(h, t, sc, floor, cx, cz, B) {
    const drag = Math.exp(-2.6 * h), g = (1.5 + 1.5 * this.sit) * h * h, gs = 1.8 * h * h, k60 = h * 60;
    for (const c of this.L) c.q.forEach((q, j) => {
      if (!j) { q.was.copy(q.at); q.at.copy(q.home); return; }
      const f = j / (c.q.length - 1); _a.subVectors(q.at, q.was).multiplyScalar(drag); q.was.copy(q.at); q.at.add(_a);
      if (c.sleeve) { q.at.y -= gs; const kp = 1 - Math.pow(1 - (j === 1 ? 0.12 : 0.045 - 0.008 * j), k60); q.at.lerp(q.home, kp); q.at.x += Math.sin(t * 0.8 + c.c + j) * 0.00006 * k60; return; }
      q.at.y -= g; q.at.lerp(q.home, 1 - Math.pow(1 - (c.back ? 0.05 : 0.05 - 0.032 * f) * (c.back || j < 3 ? 1 : 1 - 0.85 * this.sit), k60));
      /* the swell: slow, never the same all the way round, larger the lower it is */
      const w = f * f * 0.00042 * sc * k60, s = Math.sin(t * 0.62 + c.a * 2 - j * 0.7) + 0.6 * Math.sin(t * 0.37 - c.a * 3 + 1.3 - j * 0.4); const dx = q.home.x - cx, dz = q.home.z - cz, l = Math.hypot(dx, dz) || 1; q.at.x += ((dx / l) * s + (-dz / l) * 0.7 * Math.sin(t * 0.44 + c.a + j)) * w; q.at.z += ((dz / l) * s + (dx / l) * 0.7 * Math.sin(t * 0.44 + c.a + j)) * w; q.at.y += 0.5 * s * w;
    });
    for (let it = 0; it < 3; it++) {
      for (const c of this.L) {
        for (let j = 1; j < c.q.length; j++) { const p = c.q[j - 1], q = c.q[j]; _a.subVectors(q.at, p.at); const l = _a.length() || 1e-6, d = (l - q.len * sc * (c.back && !c.behind ? 1 - 0.75 * this.sit : 1)) / l; if (j === 1) q.at.addScaledVector(_a, -d); else { q.at.addScaledVector(_a, -d * 0.7); p.at.addScaledVector(_a, d * 0.3); } }
        if (c.next) for (let j = 1; j < c.q.length; j++) { const p = c.q[j], q = c.next.q[j]; _a.subVectors(q.at, p.at); const l = _a.length() || 1e-6, r = c.gap[j] * sc, lo = r * (c.sleeve ? 0.72 : 0.62), hi = r * 1.3, d = l > hi ? (l - hi) / l : l < lo ? (l - lo) / l : 0; if (d) { p.at.addScaledVector(_a, d * 0.4); q.at.addScaledVector(_a, -d * 0.4); } }
      }
      this.keepOut(sc, floor, B);
    }
  }
  keepOut(sc, floor, B) {
    const P = this.caps ||= {}; for (const S of ['R', 'L']) { const pt = (k) => (P[k + S] ||= new V3()).setFromMatrixPosition(B[k + S].matrixWorld); pt('thigh'); pt('shin'); pt('foot'); pt('fore'); pt('hand'); P['tip' + S] = (P['tip' + S] ||= new V3()).copy(P['hand' + S]).addScaledVector(_a.subVectors(P['hand' + S], P['fore' + S]).normalize(), 0.1 * sc); }
    const cap = (p, a, b, r) => { _a.subVectors(b, a); const u = clamp01(_b.subVectors(p, a).dot(_a) / (_a.lengthSq() || 1)); _b.copy(a).addScaledVector(_a, u); _x.subVectors(p, _b); const l = _x.length(); if (l < r && l > 1e-6) p.addScaledVector(_x, (r - l) / l); };
    for (const c of this.L) for (let j = 1; j < c.q.length; j++) { const p = c.q[j].at;
      if (c.sleeve) { const S = c.sx > 0 ? 'R' : 'L'; cap(p, P['fore' + S], P['tip' + S], 0.05 * sc); }
      else { const r = (c.set === 'vo' ? 0.105 : 0.085) * sc; for (const S of ['R', 'L']) { cap(p, P['thigh' + S], P['shin' + S], r); cap(p, P['shin' + S], P['foot' + S], r * 0.85); } }
      const low = c.back && !c.behind && this.sit > 0.5 && this.seat !== null ? this.seat : floor; if (low !== null && p.y < low + 0.02) p.y = low + 0.02; }
  }
}
