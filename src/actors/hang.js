/* global THREE */
// What hangs at the hip and on the back moves (Session 3686): a blade or a wand at the belt, a bow, a staff or a two-hander
// across the back. It was fixed to its bone, so it stood out stiff from a body that ran, fell and flew.
//   The weapon's low end is pulled by what pulls anything hung: its weight, the air going by and the body's own starts and stops,
// and the stride shakes it. The pull is asked in the bone's own space and set against the pull of standing still, for which a
// weapon lies exactly as it always did; what is left swings it on a spring that is worked out whole, so a step of any
// length ends where many short ones would, and nothing is ever divided by a step (CLAUDE.md, Session 3420).
//   The look alone. Where the hand reaches for the hilt, how it is drawn and what a blow does are read from the weapon at
// rest (actors/anim.js, `_carry`), and the swing dies away as the hand comes for it.
import { G } from '../game/ctx.js';
import { clamp, smooth, sat, TAU } from '../core/util.js';

const V3 = THREE.Vector3, QT = THREE.Quaternion;
const _r = new V3(), _f = new V3(), _d = new V3(), _a = new V3(), _b = new V3(), _c = new V3(), _pt = new V3(), _q = new QT(), _i = new QT(), _m = new THREE.Matrix4();
/* `w` how quick the swing is and `z` how soon it settles (two thirds of a second); `air` the air's pull at a metre a second and `start` that of a
   change of pace, both beside a weight of 1; `hip` and `back` how far a pull of 1 moves each, and `most` how far each may go, as the
   slope of the thing; `stride` how a run shakes it; `far` where it is no longer worked out, metres from the player. `saddle`: which way a blade at the hip points
   on a horse, out over its flank and back; it had gone down through the horse. First guesses */
export const HANG = { w: 10, z: 0.55, air: 0.055, start: 0.045, hip: 0.5, back: 0.17, most: [0.62, 0.17], stride: 0.42, far: [10, 12.5], leg: 0.1, saddle: [-0.5, -0.34, 0.8] };
const RATE = 8;

export class Hang {
  constructor() { this.on = false; this.p = new V3(); this.v = new V3(); this.lv = new V3(); this.o = new V3(); this.ov = new V3(); this.sad = 0; }
  // it: the weapon, set where it rides on `bone`; cp, cq its place and lie there; k how free it is, 0 once a hand is on it
  step(an, dt, s, it, bone, cp, cq, k) {
    const P = G.player, near = P && P.anim !== an ? 1 - smooth(HANG.far[0], HANG.far[1], Math.hypot(s.x - P.pos.x, s.z - P.pos.z)) : 1;
    if (near <= 0 || !(dt >= 0)) { this.on = false; return; }
    const u = it.userData, hip = bone === an.b.hips, sd = u.side || -1 /* the left hip, or a quiver's right */, h = Math.min(dt, 0.1);
    _a.set(s.x, s.y, s.z);
    if (!this.on || this.p.distanceToSquared(_a) > 150) { this.on = true; this.p.copy(_a); this.v.set(0, 0, 0); this.lv.set(0, 0, 0); this.o.set(0, 0, 0); this.ov.set(0, 0, 0); }
    /* how fast the body goes, by how far a point that follows it is behind: the factor is RATE for a short step, and never more */
    const e = Math.exp(-RATE * h), back = h > 1e-5 ? (1 - e) / (h * e) : RATE; this.p.lerp(_a, 1 - e);
    if (h > 1e-5) this.v.copy(_a).sub(this.p).multiplyScalar(back).clampLength(0, 30);
    this.lv.lerp(this.v, 1 - e);
    /* the pull: weight, air, and what the body's starts and stops leave behind */
    const sc = an.scale || 1; _f.copy(this.v).sub(this.lv).multiplyScalar(-RATE * HANG.start).clampLength(0, 1.1).addScaledVector(this.v, -HANG.air / sc); _f.y -= 1;
    bone.matrixWorld.decompose(_b, _i, _c); _f.applyQuaternion(_i.invert()); _f.y += 1;
    const run = s.mode === 'move' || !s.mode ? sat(Math.hypot(this.v.x, this.v.z) / 6) : 0, ph = an.phase * TAU;
    _f.z += HANG.stride * run * Math.sin(ph); _f.x += (hip ? 0.5 * sd : 0.8) * HANG.stride * run * Math.cos(ph) * (hip ? Math.cos(ph) : 1);
    /* the way its low end points at rest, and only what pulls it across that */
    _r.set(0, u.bow ? -1 : 0, u.bow ? 0 : u.staff ? 1 : -1).applyQuaternion(cq);
    _f.addScaledVector(_r, -_f.dot(_r)).multiplyScalar(hip ? HANG.hip : HANG.back).clampLength(0, HANG.most[hip ? 0 : 1]);
    /* a damped spring toward it, whole */
    const w = HANG.w, z = HANG.z, wd = w * Math.sqrt(1 - z * z), E = Math.exp(-z * w * h), C = Math.cos(wd * h), S = Math.sin(wd * h) / wd;
    for (const n of ['x', 'y', 'z']) { const x = this.o[n] - _f[n], v = this.ov[n]; this.o[n] = _f[n] + E * (x * (C + z * w * S) + v * S); this.ov[n] = E * (v * (C - z * w * S) - x * w * w * S); }
    /* it goes out from the body and never in: at the hip not toward the thigh nor ahead of it, on the back not into the back */
    const stop = (n, lo) => { if (this.o[n] < lo) { this.o[n] = lo; if (this.ov[n] < 0) this.ov[n] = 0; } };
    if (hip) { if (this.o.x * sd < 0) { this.o.x = 0; if (this.ov.x * sd < 0) this.ov.x = 0; } stop('z', Math.min(0, 0.05 - _r.z)); } else stop('z', 0);
    this.sad += ((hip && P && P.anim === an && P.mode === 'ride' ? 1 : 0) - this.sad) * (1 - Math.exp(-6 * h));
    _d.copy(_r); if (this.sad > 0.001) _d.lerp(_a.set(-sd * HANG.saddle[0], HANG.saddle[1], HANG.saddle[2]).normalize(), this.sad);
    _d.addScaledVector(this.o, near * k).normalize();
    if (hip && this.sad < 0.5) this.clear(an, u.len || 0.8, cp, near, sd);
    it.quaternion.copy(_q.setFromUnitVectors(_r, _d)).multiply(cq);
    /* a thing across the back is held at the shoulder, not by its middle */
    if (!hip && !u.great) { _a.set(0, u.bow ? 0.45 : 0, u.bow ? 0 : -0.45).applyQuaternion(cq); _b.copy(cp).add(_a); _a.negate().applyQuaternion(_q); it.position.copy(_b).add(_a); }
  }
  /* the blade is kept off the leg beside it, wherever the leg is: out by as much as it would be in, at the worst place along it */
  clear(an, len, cp, near, sd) {
    const b = an.b, S = sd > 0 ? 'R' : 'L'; _m.copy(b.hips.matrixWorld).invert();
    _a.setFromMatrixPosition(b['thigh' + S].matrixWorld).applyMatrix4(_m); _b.setFromMatrixPosition(b['shin' + S].matrixWorld).applyMatrix4(_m); _c.setFromMatrixPosition(b['foot' + S].matrixWorld).applyMatrix4(_m);
    let out = 0;
    for (let i = 1; i <= 5; i++) {
      const t = len * i / 5; _pt.copy(cp).addScaledVector(_d, t);
      for (let j = 0; j < 2; j++) {
        const A = j ? _b : _a, B = j ? _c : _b, r = HANG.leg - 0.02 * j, dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, g = clamp(((_pt.x - A.x) * dx + (_pt.y - A.y) * dy + (_pt.z - A.z) * dz) / (dx * dx + dy * dy + dz * dz || 1), 0, 1);
        const x = _pt.x - A.x - dx * g, y = _pt.y - A.y - dy * g, zz = _pt.z - A.z - dz * g, side = y * y + zz * zz; if (side >= r * r) continue;
        const need = -sd * x + Math.sqrt(r * r - side); if (need > 0) out = Math.max(out, need / t);
      }
    }
    if (out > 0) { _d.x += sd * Math.min(out, 0.7) * near; _d.normalize(); }
  }
}
