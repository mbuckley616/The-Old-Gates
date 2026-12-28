/* global THREE */
// How a body swims, on the water and under it (Session 3648; first drawn in Sessions 3250 and 3614, and named for the second). Michael, 26 Dec 2026: "I think
// the swimming animations could be a bit smoother / more fluid (same feedback for above water as below water)."
//
// Three things made it jerk, and this file is the three answers.
//   THE STROKE was drawn from place to place, and stopped at each. Here a stroke is a closed curve through its places
//   (`loop`), so a hand slows and quickens and never stops, and the end of one stroke is the beginning of the next.
//   THE ARM was turned to face away from its own elbow, which has no answer where the arm is straight: at the reach of every
//   stroke it spun half round in one frame. Here an arm or a leg is turned by the hinge it bends on (`limb`), which has one.
//   ONE THING AFTER ANOTHER (still, a stroke, the crawl, a dive, a leap) was changed from outright. `Flow` is the last word on every
//   joint while there is water about the body: a joint goes where the pose asks, and no joint's speed changes faster than its `lim`
//   allows, whatever is asked of it. The hips are the heaviest and turn in the world, not on the body, so in a turn
//   the shoulders lead, the hips come round after them and the legs trail.
//
// Everything is laid out as if stood upright with the arms overhead: x out to the right, y toward the head, z out behind (which is
// up, for one lying on the water); then the whole is turned over with the body. Bones only, so whatever body is on them swims.
import { clamp, lerp, damp, angDelta, TAU } from '../core/util.js';

const V3 = THREE.Vector3, QT = THREE.Quaternion, HIP = 0.98, ARM = 0.28, FORE = 0.26, THIGH = 0.43, SHIN = 0.425;

/* a closed curve through places, each with its time in the round: [when, …]. Smooth through every one of them */
function loop(rows) {
  const n = rows.length, w = rows[0].length - 1, m = rows.map((r, i) => {
    const a = rows[(i + n - 1) % n], b = rows[(i + 1) % n], h0 = r[0] - a[0] + (i ? 0 : 1), h1 = b[0] - r[0] + (i < n - 1 ? 0 : 1);
    return Array.from({ length: w }, (_, k) => ((r[k + 1] - a[k + 1]) / h0 * h1 + (b[k + 1] - r[k + 1]) / h1 * h0) / (h0 + h1));
  });
  return (t, out) => {
    t -= Math.floor(t); let i = n - 1; for (let j = 0; j < n; j++) if (rows[j][0] <= t) i = j;
    const a = rows[i], b = rows[(i + 1) % n], h = b[0] - a[0] + (i < n - 1 ? 0 : 1), u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u;
    const p = 2 * u3 - 3 * u2 + 1, q = u3 - 2 * u2 + u, r = 3 * u2 - 2 * u3, s = u3 - u2; for (let k = 0; k < w; k++) out[k] = p * a[k + 1] + q * h * m[i][k] + r * b[k + 1] + s * h * m[(i + 1) % n][k];
    return out;
  };
}
/* the right hand once round, and the way its elbow lies from the arm; the left is the same across.
   On the water, the breaststroke: out ahead, parting and sweeping back, in under the chin, and ahead again */
const BREAST = loop([[0, 0.08, 1.9, -0.15, 0.8, 0, 0.6], [0.16, 0.3, 1.86, -0.17, 0.6, -0.1, 0.8], [0.3, 0.5, 1.62, -0.24, 0.5, -0.2, 0.9], [0.42, 0.36, 1.36, -0.36, 0.9, -0.4, 0.4], [0.53, 0.12, 1.42, -0.35, 1, -0.5, 0.1], [0.67, 0.08, 1.7, -0.25, 1, -0.3, 0.2], [0.82, 0.07, 1.87, -0.16, 0.9, 0, 0.4]]);
/* the crawl: in ahead, down and back under the chest to the hip, out there, and over the water with the elbow high */
const CRAWL = loop([[0, 0.15, 1.9, -0.1, 0.8, 0, 0.5], [0.15, 0.17, 1.8, -0.3, 0.9, 0, 0.4], [0.32, 0.14, 1.42, -0.42, 1, -0.2, 0.1], [0.48, 0.21, 1.04, -0.2, 0.8, 0, 0.6], [0.6, 0.3, 1.06, 0.04, 0.4, 0, 0.9], [0.75, 0.42, 1.42, 0.08, 0.2, -0.1, 1], [0.89, 0.28, 1.76, 0.05, 0.5, -0.1, 0.8]]);
/* under it, the long pull a diver makes: ahead, parted, and drawn down all the way to the thighs; a glide; then up close along the
   chest and out ahead with the kick */
const PULL = loop([[0, 0.07, 1.91, -0.14, 0.8, 0, 0.6], [0.11, 0.12, 1.9, -0.16, 0.7, -0.1, 0.7], [0.26, 0.47, 1.68, -0.2, 0.4, -0.2, 0.9], [0.38, 0.53, 1.31, -0.25, 0.4, -0.1, 0.9], [0.5, 0.29, 0.92, -0.12, 0.8, 0, 0.6], [0.6, 0.2, 0.84, -0.03, 0.8, 0, 0.6], [0.7, 0.18, 0.89, -0.07, 0.9, -0.1, 0.4], [0.81, 0.15, 1.2, -0.25, 1, -0.4, 0.1], [0.91, 0.09, 1.62, -0.27, 1, -0.3, 0.2]]);
/* the right foot, from the hips, and how far its toes are pointed */
const KICK = loop([[0, 0.08, -0.875, 0.05, 0.9], [0.34, 0.08, -0.87, 0.06, 0.9], [0.51, 0.18, -0.64, 0.12, 0.2], [0.63, 0.32, -0.7, 0.06, 0], [0.74, 0.2, -0.84, 0.01, 0.5], [0.85, 0.07, -0.88, 0.02, 0.9]]);
const DRIVE = loop([[0, 0.06, -0.88, 0.0, 0.9], [0.3, 0.07, -0.875, 0.05, 0.9], [0.6, 0.08, -0.865, 0.06, 0.9], [0.76, 0.18, -0.62, 0.14, 0.3], [0.86, 0.32, -0.69, 0.06, 0], [0.94, 0.17, -0.85, -0.01, 0.6]]);

const _a = [], _b = [], _k = [], _K = [], _o = [0, 0, 0];
const _d = new V3(), _e = new V3(), _h = new V3(), _u = new V3(), _l = new V3(), _m = new V3(), _f = new V3(), _x = new V3(), _y = new V3(), _z = new V3(), _r = new V3(), _t = new V3(), _s = new V3();
const _q = new QT(), _qa = new QT(), _qb = new QT(), _qp = new QT(), _qh = new QT(), _M = new THREE.Matrix4(), _E = new THREE.Euler();
const mix = (o, a, b, t) => { for (let k = 0; k < a.length; k++) o[k] = lerp(a[k], b[k], t); return o; };
/* a turn whose −y lies along `u` and whose −z is `f`, square to it */
const face = (q, u, f) => { _y.copy(u).negate(); _z.copy(f).negate(); _x.crossVectors(_y, _z); return q.setFromRotationMatrix(_M.makeBasis(_x, _y, _z)); };
/* two bones to a place, bent toward `pole`, both turned by the hinge between them; never quite straight, and drawn into that softly */
function limb(root, to, a, b, pole, back) {
  const L = a + b, R = 0.9 * L, S = 0.092 * L; _d.subVectors(to, root); let d = _d.length() || 1e-5; _d.multiplyScalar(1 / d); if (d > R) d = R + S * (1 - Math.exp((R - d) / S)); d = Math.max(d, Math.abs(a - b) + 0.12 * a);
  _e.copy(pole).addScaledVector(_d, -pole.dot(_d)).normalize(); _h.crossVectors(_d, _e);
  const c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1); _u.copy(_d).multiplyScalar(c).addScaledVector(_e, Math.sqrt(1 - c * c)); _m.copy(root).addScaledVector(_u, a); _l.copy(root).addScaledVector(_d, d).sub(_m).normalize();
  face(_qa, _u, _f.crossVectors(_u, _h).multiplyScalar(back)); face(_qb, _l, _f.crossVectors(_l, _h).multiplyScalar(back));
}

/* The pose, onto the bones: `s.mode` 'swim' (on the water; `s.tread` when it goes nowhere) or 'under' (`s.under` is game/diving.js's `look`) */
export function swimBody(A, dt, s) {
  const b = A.b, sc = A.scale, under = s.mode === 'under', q = s.under, T = A.t, v = Math.hypot(s.vx || 0, s.vz || 0);
  let W = A.wat; if (!W || !A.flow.begun) W = A.wat = { yaw: s.yaw, pitch: 0, t0: 0, turn: 0, p0: 0, tilt: 0, cr: A.crawl ? 1 : 0, hang: under || s.tread ? 1 : 0, fl: 0, tr: 0, wv: 0 };
  /* how it is turning, across and up and down, eased twice so that a turn is taken up and let go of softly */
  const i = dt > 0 ? 1 / dt : 0, lying = under ? q.pitch : 0;
  W.t0 = damp(W.t0, clamp(angDelta(W.yaw, s.yaw) * i, -3, 3), 8, dt); W.turn = damp(W.turn, W.t0, 8, dt); W.yaw = s.yaw;
  W.p0 = damp(W.p0, clamp((lying - W.pitch) * i, -3, 3), 8, dt); W.tilt = damp(W.tilt, W.p0, 8, dt); W.pitch = lying;
  const cr = W.cr = under ? 0 : damp(W.cr, A.crawl ? 1 : 0, 4, dt), h = W.hang = under ? q.hang : damp(W.hang, s.tread ? 1 : 0, 3, dt), sp = under ? q.spear : 0, f = under ? q.fast : 0, up = under ? q.up : 0, arch = under ? q.arch || 0 : 0, on = 1 - h;
  W.fl += dt * (7 + 5 * f); W.tr += dt * (1.9 + 2 * Math.abs(up)); W.wv += dt * 8.5;

  /* ---- the stroke */
  let lie, y, roll = 0, bow = 0, head, toe, ph; const lh = _b, rh = _a;
  if (under) {
    ph = q.ph; PULL(ph, rh); mix(lh, rh, rh, 0); DRIVE(ph, _k); mix(_K, _k, _k, 0);
    const w = on * (1 - sp), fl = Math.sin(W.fl) * (0.045 + 0.075 * f) * w; _k[2] += fl; _K[2] -= fl;
    /* a slow wave goes down it with each stroke: the chest lifts as the arms sweep, and it rounds into the kick */
    bow = 0.1 * Math.sin(TAU * (ph - 0.08)) * w; lie = -Math.PI / 2 + q.pitch + 0.05 * Math.sin(TAU * (ph - 0.16)) * w; const kz = -0.05 * Math.sin(TAU * (ph - 0.24)) * w; _k[2] += kz; _K[2] += kz;
    /* thrown: a spear, the arms ahead, the legs together, and a quick small wave through it; in the air over the water (`arch`) it is bent along its way like a bow */
    const pow = sp * (1 - Math.min(1, arch * 2)); bow += pow * 0.045 * Math.sin(W.wv) - 0.17 * arch;
    mix(rh, rh, [0.045, 1.93, -0.1 - 0.12 * arch, 0.8, 0, 0.6], sp); mix(lh, lh, [0.045, 1.93, -0.1 - 0.12 * arch, 0.8, 0, 0.6], sp); const F = [0.05, -0.885, 0.02 + 0.075 * pow * Math.sin(W.wv - 1.5) - 0.3 * arch, 1]; mix(_k, _k, F, sp); mix(_K, _K, F, sp);
    y = HIP; head = lerp(0.6, 0.3 - 0.3 * arch, sp);
  } else {
    ph = A.sph; const lift = Math.sin(Math.PI * clamp((ph - 0.08) / 0.56, 0, 1)) ** 2 * (1 - cr); A.swLift = lift * on;
    BREAST(ph, rh); mix(lh, rh, rh, 0); KICK(ph, _k); mix(_K, _k, _k, 0);
    if (cr > 0.001) {
      mix(rh, rh, CRAWL(ph, []), cr); mix(lh, lh, CRAWL(ph + 0.5, []), cr); const k = Math.sin(TAU * 3 * ph), z = 0.11 * k; mix(_k, _k, [0.08, -0.885, 0.08 + z, 0.9 - 0.25 * k], cr); mix(_K, _K, [0.08, -0.885, 0.08 - z, 0.9 + 0.25 * k], cr);
      roll = 0.46 * Math.sin(TAU * (ph + 0.1)) * cr;
    }
    bow = (0.07 * lift - 0.05 * Math.sin(TAU * (ph - 0.4)) * (1 - cr)); lie = lerp(-(1.25 - 0.23 * lift), -1.38, cr); y = lerp(1.1 + 0.07 * lift, 1.15, cr); head = lerp(0.76 + 0.24 * lift, 0.66, cr);
  }
  toe = _k[3]; let toeL = _K[3];
  /* ---- going nowhere: upright, the hands sculling before the chest and the legs treading slowly under it */
  if (h > 0.001) {
    const c = Math.sin(T * 1.7), g = Math.cos(T * 1.7), U = Math.max(0, up), t0 = Math.sin(W.tr), t1 = Math.sin(W.tr + 2.7), n = 0.13 + 0.05 * Math.abs(up);
    mix(rh, rh, [0.47 + 0.07 * c - 0.1 * U, 1.17 + 0.05 * g - 0.14 * U, -0.27 + 0.05 * g, 0.7, -0.5, 0.5], h); mix(lh, lh, [0.47 + 0.07 * c - 0.1 * U, 1.17 + 0.05 * g - 0.14 * U, -0.27 + 0.05 * g, 0.7, -0.5, 0.5], h);
    mix(_k, _k, [0.12, -0.79 + 0.06 * Math.cos(W.tr), 0.03 + n * t0, 0.6], h); mix(_K, _K, [0.12, -0.79 + 0.06 * Math.cos(W.tr + 2.7), 0.03 + n * t1, 0.6], h);
    toe = _k[3]; toeL = _K[3]; lie = lerp(lie, -0.2 + 0.04 * Math.sin(T * 0.8) + up * 0.12 + clamp(lying, -0.6, 0.3) * 0.35, h); y = lerp(y, HIP + 0.02 * Math.sin(T * 1.1), h); bow *= on; roll *= on; head = lerp(head, 0.12 + 0.2 * U, h);
  }

  const w = s.strike || null /* a blow made in the water: actors/waterblow-pose.js, brought by game/waterfight.js (Session 3920) */, o = w ? w.trunk(w, _o) : null; if (o) { if (under) lie = lerp(lie, -Math.PI / 2 + q.pitch, o[0] * (w.kind === 'long' ? 0.8 : 0.4)); else lie = lerp(lie, -0.25, o[0]) + o[1]; }
  A.flow.quick = w ? w.k : 0;
  /* ---- the trunk: a turn is leaned into, and the whole body bends along the way it goes, feet and all */
  const tn = W.turn * on, tl = W.tilt * on * (1 - 0.7 * Math.min(1, arch * 2)); roll += clamp(-tn * 0.26, -0.55, 0.55);
  b.hips.position.set(0, y, 0); b.hips.quaternion.setFromEuler(_E.set(lie, 0, 0, 'YXZ')).multiply(_q.setFromAxisAngle(_y.set(0, 1, 0), roll));
  const sx = bow + clamp(tl * 0.075, -0.16, 0.16), sz = clamp(tn * 0.075, -0.16, 0.16);
  b.spine.quaternion.setFromEuler(_E.set(sx, 0, sz, 'YXZ')); b.chest.quaternion.setFromEuler(_E.set(sx, o ? -o[2] : 0, sz, 'YXZ'));
  /* the head goes first, and does not roll with the shoulders */
  const ny = -roll * 0.35 + (A.hyaw || 0) * (0.25 + 0.25 * h), nx = head * 0.5 - sx * 0.4 + (A.hpitch || 0) * 0.4;
  b.neck.quaternion.setFromEuler(_E.set(nx, ny, sz, 'YXZ')); b.head.quaternion.setFromEuler(_E.set(nx, ny, sz, 'YXZ'));
  A.root.updateMatrixWorld(true); b.hips.matrixWorld.decompose(_r, _qh, _s);

  /* ---- arms and legs, all asked for on the hips' own axes */
  for (const sd of [1, -1]) {
    const R = sd > 0, K = R ? rh : lh, arm = R ? b.armR : b.armL, fore = R ? b.foreR : b.foreL, hand = R ? b.handR : b.handL;
    _r.setFromMatrixPosition(arm.matrixWorld); _t.set(K[0] * sd, K[1] - HIP, K[2]).applyMatrix4(b.hips.matrixWorld);
    if (w) w.place(w, R, _r, _t, _qh, sc);
    limb(_r, _t, ARM * sc, FORE * sc, _s.set(K[3] * sd, K[4], K[5]).applyQuaternion(_qh), 1);
    b.chest.getWorldQuaternion(_qp); arm.quaternion.copy(_qp).invert().multiply(_qa); fore.quaternion.copy(_qa).invert().multiply(_qb);
    /* the hand lies along the forearm; and a weapon still held in it along the arm, its point ahead */
    hand.quaternion.setFromAxisAngle(_y.set(1, 0, 0), R && A.item && A.inHand ? -lerp(1.2, 1.5, w ? w.k : 0) * A.draw : 0);
    const F = R ? _k : _K, thigh = R ? b.thighR : b.thighL, shin = R ? b.shinR : b.shinL, foot = R ? b.footR : b.footL;
    _r.setFromMatrixPosition(thigh.matrixWorld); _t.set(F[0] * sd - clamp(tn * 0.11, -0.22, 0.22), F[1], F[2] + clamp(tl * 0.12, -0.2, 0.2)).applyMatrix4(b.hips.matrixWorld);
    limb(_r, _t, THIGH * sc, SHIN * sc, _s.set((0.12 + 2 * Math.max(0, F[0] - 0.12)) * sd, 0.2, -1).applyQuaternion(_qh), -1);
    thigh.quaternion.copy(_qh).invert().multiply(_qa); shin.quaternion.copy(_qa).invert().multiply(_qb); foot.quaternion.setFromAxisAngle(_y.set(1, 0, 0), -0.95 * (R ? toe : toeL));
  }
}

/* ---- Flow: how every joint gets to where it is asked to be. [bone, how closely it follows (radians a second), the most its
   speed may change (radians a second, in a second)] */
const JOINTS = [['hips', 10, 48], ['spine', 13, 60], ['chest', 14, 60], ['neck', 13, 60], ['head', 13, 60], ['armR', 18, 125], ['armL', 18, 125], ['foreR', 18, 125], ['foreL', 18, 125], ['handR', 14, 90], ['handL', 14, 90],
  ['thighR', 13, 80], ['thighL', 13, 80], ['shinR', 14, 100], ['shinL', 14, 100], ['footR', 12, 80], ['footL', 12, 80]];
/* the turn from one to another as an axis times an angle, the short way */
const rot = (o, a, b) => { _q.copy(a).invert().premultiply(b); if (_q.w < 0) _q.set(-_q.x, -_q.y, -_q.z, -_q.w); const n = Math.hypot(_q.x, _q.y, _q.z); return n < 1e-7 ? o.set(0, 0, 0) : o.set(_q.x, _q.y, _q.z).multiplyScalar(2 * Math.atan2(n, _q.w) / n); };
const _w = new V3(), _g = new V3(), _P = new V3(), _R = new QT(), _I = new QT();
export class Flow {
  /* made before the frame's pose is laid on the bones, so what it finds there is the body as last drawn */
  constructor(A) {
    this.begun = false; this.out = 0; this.j = JOINTS.map(([n, k, lim]) => { const o = A.b[n], q = o.quaternion.clone(); if (n === 'hips') q.premultiply(A.root.quaternion); return { o, k, lim, hip: n === 'hips', S: q, T: q.clone(), w: new V3(), v: new V3() }; });
    this.at = A.b.hips.position.clone(); this.to = this.at.clone(); this.atv = new V3();
  }
  /* `wet`: the body is swimming. When it no longer is, the joints are let go of over half a second, at once if they are wanted for a blow. True when it is done with */
  step(A, dt, wet, haste, aloft) {
    this.begun = true; this.out = wet ? 0 : this.out + dt * (haste ? 5 : 1); if (aloft) this.out = Math.min(this.out, 0.2);   /* thrown into the air out of it, not until the feet are down */ if (!(dt > 0)) dt = 1e-4; const u = this.out, end = u > 0.6, n = Math.max(1, Math.ceil(dt * 75)), t = dt / n, ks = 1 + 5 * u, ls = 1 + 40 * u * u; _R.copy(A.root.quaternion); _I.copy(_R).invert();
    for (const J of this.j) {
      if (J.hip) _qp.copy(_R).multiply(J.o.quaternion); else _qp.copy(J.o.quaternion);
      if (end) continue;
      /* how fast what is asked for moves; the slower of two frames, so a pose changed outright is not taken for a speed */
      rot(_w, J.T, _qp).multiplyScalar(1 / dt); _g.copy(J.w).lengthSq() < _w.lengthSq() ? _g.copy(J.w) : _g.copy(_w); J.w.copy(_w); const hs = 1 + 1.1 * (this.quick || 0), k = J.k * ks * hs, lim = J.lim * ls * hs * hs * (1 + 0.4 * (this.quick || 0));
      for (let i = 1; i <= n; i++) {
        _qa.copy(J.T).slerp(_qp, i / n); rot(_d, J.S, _qa); _e.copy(_d).multiplyScalar(k * k).addScaledVector(_l.subVectors(_g, J.v), 2 * k); const l = _e.length(); if (l > lim) _e.multiplyScalar(lim / l);
        J.v.addScaledVector(_e, t); const a = J.v.length() * t; if (a > 1e-9) J.S.premultiply(_qb.setFromAxisAngle(_y.copy(J.v).normalize(), a)).normalize();
      }
      J.T.copy(_qp); if (J.hip) J.o.quaternion.copy(_I).multiply(J.S); else J.o.quaternion.copy(J.S);
    }
    if (!end) { const p = A.b.hips.position, k = 11 * ks; _P.copy(p); for (let i = 0; i < n; i++) { _e.subVectors(_P, this.at).multiplyScalar(k * k).addScaledVector(this.atv, -2 * k); const l = _e.length(); if (l > 14 * ls) _e.multiplyScalar(14 * ls / l); this.atv.addScaledVector(_e, t); this.at.addScaledVector(this.atv, t); } p.copy(this.at); }
    A.root.updateMatrixWorld(true); return end;
  }
}
