/* global THREE */
// How loose a glider's body is (Session 3677). Michael, 26 Dec 2026, of floating in place: "maybe a bit of arm movement,
// akin to wading water, would help sell it", and of drifting: "the top half should lean back and lead the movement, and
// the legs should be trailing the movement. Same idea with left or right side strafe. Basically, make gliding a bit less
// stiff." So a glide is not one pose turned about but four things on springs, each following the one before it: the chest
// goes first, the hips after it, the legs last and past where they were going, and the arms by themselves.
//   A lean is two angles, [to the right, forward], in the body's own space: `chest` is the whole of the chest's, `hips`
// the hips' share of it, `legs` how far the legs' line is off hanging, the glide's own lie with it (so one who pulls up out
// of a flight has the feet still behind and then swinging through). actors/anim.js calls `step` once a frame and then
// each part where that bone is set. Nothing here is a rule of play.
import { clamp, lerp, smooth, angDelta } from '../core/util.js';

const V3 = THREE.Vector3, QT = THREE.Quaternion;
const _q = new QT(), _ax = new V3(), _m = new THREE.Matrix4(), _E = new THREE.Euler();
/* `lean` the chest's lean at a full drift, in radians (39 degrees), `still` the part of it one leans who is not moving yet or is
   held by a wall, `deep` how much more of it there is at a drift's sprint, and `far` how much farther the legs are left then; `hips` and `legs` the parts of it those take; `trail` how far ahead of the body's turning the legs are
   left, in seconds of it; `stroke` one sweep of the arms out and back, in seconds; `rise` how far the body goes up and down
   with it, in metres either way. First guesses, by eye */
export const LOOSE = { lean: 0.68, still: 0.42, deep: 0.42, far: 0.3, hips: 0.66, legs: 1, trail: 5, stroke: 3.1, rise: 0.05 };

// a spring: s is [where, how fast]; w how quick, z how soon it settles (under 1 it swings past)
function spring(s, to, w, z, h) { s[1] += ((to - s[0]) * w * w - 2 * z * w * s[1]) * h; s[0] += s[1] * h; return s[0]; }
// a lean to the right by r and forward by f, as a turn
function tilt(r, f) { const a = Math.hypot(r, f); return a < 1e-6 ? _q.identity() : _q.setFromAxisAngle(_ax.set(-f / a, 0, -r / a), a); }

export class Air {
  constructor(an) {
    this.chest = [[0, 0], [0, 0]]; this.hips = [[0, 0], [0, 0]]; this.legs = [[0, 0], [0, 0]]; this.rolls = [0, 0]; this.roll = 0;
    this.yaw = null; this.lag = 0; this.ph = Math.random() * 6.283; this.off = 0.7; this.rise = 0; this.g = [new V3(), new V3()];
    /* the feet start from where they were */
    const b = an.b; _m.copy(b.hips.matrixWorld).invert(); this.g[0].setFromMatrixPosition(b.footR.matrixWorld).applyMatrix4(_m); this.g[1].setFromMatrixPosition(b.footL.matrixWorld).applyMatrix4(_m);
  }
  // lie: how far forward the glide has the whole body laid, in radians
  step(an, dt, s, on, lie) {
    const h = clamp(dt || 0, 0, 0.05), V = s.hover || 0, loose = s.missile ? 0 : 1, fast = clamp(((s.gone || 0) - 5.7) / 3, 0, 1) * smooth(0.5, 0.95, V), go = on ? LOOSE.lean * lerp(LOOSE.still, 1, clamp((s.gone || 0) / 5, 0, 1)) * (1 + LOOSE.deep * fast) * smooth(0, 0.6, V) * loose : 0;
    const to = [(s.driftR || 0) * go, (s.driftF || 0) * go];
    for (let i = 0; i < 2; i++) {
      spring(this.chest[i], to[i], 6.5, 0.8, h); spring(this.hips[i], this.chest[i][0] * LOOSE.hips, 7, 0.75, h);
      spring(this.legs[i], this.chest[i][0] * LOOSE.legs * (1 + LOOSE.far * fast) + (i ? lie : 0), 5.2, 0.5, h);
    }
    /* the bank follows the turning, and the legs the bank */
    this.roll = clamp(spring(this.rolls, clamp(-an.yawRate * 0.5, -0.75, 0.75), 7, 0.7, h), -0.9, 0.9);
    if (this.yaw === null) this.yaw = s.yaw;
    this.yaw += angDelta(this.yaw, s.yaw) * (1 - Math.exp(-LOOSE.trail * h)); this.lag = clamp(angDelta(this.yaw, s.yaw), -0.6, 0.6) * loose;
    /* the stroke: never quite the same twice, and the left arm a little behind the right, by more and less */
    const T = an.t; this.ph += h * 6.283 / LOOSE.stroke * (1 + 0.12 * Math.sin(T * 0.37)); this.off = 0.65 + 0.3 * Math.sin(T * 0.23);
    this.quick = clamp(((s.gone || 0) - 11.5) / 6, 0, 1) * (1 - V); this.t = T; this.own = !s.missile;   /* how much of a flight's sprint it is */
    this.rise = (Math.sin(this.ph - 1.1) + 0.2 * Math.sin(this.ph * 2 + 0.4)) * LOOSE.rise;
    this.lies = clamp(lie / 1.36, 0, 1); if (!on) return;
    /* the feet, asked for in the hips' own space: turned off the hips' line to the legs' own, and left behind in a turn */
    const r = clamp(this.legs[0][0] - this.hips[0][0], -0.9, 0.9) * loose, f = clamp(this.legs[1][0] - this.hips[1][0] - lie, -0.95, 0.95) * loose;
    const d = Math.min(1, Math.hypot(this.chest[0][0], this.chest[1][0]) / LOOSE.lean) * V, sw = -this.lag * 0.7 * (1 - V), k = 1 - Math.exp(-11 * h);
    for (let i = 0; i < 2; i++) {
      const t = i ? an.f1 : an.f0, x = t.x, y = t.y;
      if (sw) { t.x = x * Math.cos(sw) - y * Math.sin(sw); t.y = x * Math.sin(sw) + y * Math.cos(sw); }
      t.y -= (i ? 0.09 : 0.03) * d;   /* under way the legs draw out long */
      t.applyQuaternion(tilt(r, f)); t.copy(this.g[i].lerp(t, k));
    }
  }
  /* the hips turn late and lean by their own share; the spine and the chest take up the rest of both */
  trunk(an, gl) {
    const b = an.b, H = this.hips, C = this.chest, tw = -this.lag * 0.45 * gl;
    b.hips.quaternion.premultiply(tilt(H[0][0] * gl, H[1][0] * gl)).premultiply(_q.setFromAxisAngle(_ax.set(0, 1, 0), tw));
    const r = (C[0][0] - H[0][0]) * gl * 0.5, f = (C[1][0] - H[1][0]) * gl * 0.5, up = 1 - this.lies, t = -tw * 0.5;
    for (const bn of [b.spine, b.chest]) bn.quaternion.premultiply(tilt(r, f)).multiply(_q.setFromEuler(_E.set(0, t * up, t * (1 - up))));
  }
  /* and the head gives all of the lean back, so the face is level whichever way the chest has gone */
  head(an, gl) {
    const r = -this.chest[0][0] * gl * 0.5, f = -this.chest[1][0] * gl * 0.5;
    an.b.neck.quaternion.premultiply(tilt(r, f)); an.b.head.quaternion.premultiply(tilt(r, f));
  }
  /* the toes hang, and dip and lift as the legs swing */
  foot(foot, i, gl) { foot.quaternion.multiply(_q.setFromAxisAngle(_ax.set(1, 0, 0), (-0.55 + clamp(this.legs[1][1] * 0.12, -0.3, 0.3) + 0.12 * Math.sin(this.ph * 0.8 + i * 2)) * gl)); }
  /* Sculling, as one treading water does: the arm out from the side and a little down, swept slowly forward and back, flat;
     the elbow bends a beat after it and the wrist a beat after that, and the palm turns over at each end to press on the
     air it is going into. In a drift the sweep is less and the arms are for balance: the one on the far side opens wide
     and up, the near one is kept out from under the body, and both are left a little behind the way it goes */
  arm(arm, fore, hand, i, gl, V) {
    /* in flight: open, and steering. Out from the shoulders and drawn a little back, the elbows soft, the palms on the air; into a
       turn the inside arm drops and draws in and the outside one reaches; at the sprint both are swept back along the way.
       (They had been held straight out to carry the cloak's hem, which nobody holds now: his note of 27 Dec 2026) */
    if (this.own && gl * (1 - V) > 0.002) {
      const s = i ? -1 : 1, T = this.t || 0, q = this.quick || 0, in_ = clamp(this.roll * s / 0.6, 0, 1), o = clamp(-this.roll * s / 0.6, 0, 1), d = Math.sin(T * (i ? 1.1 : 1.3) + i * 2.4) * 0.06, g = gl * (1 - V);
      arm.quaternion.slerp(_q.setFromEuler(_E.set(-0.1 - 0.1 * q + d + 0.16 * o - 0.12 * in_, 0, s * (1.12 - 0.5 * q + 0.16 * o - 0.3 * in_ + d * 0.6), 'XYZ')), g);
      fore.quaternion.slerp(_q.setFromEuler(_E.set(0.42 - 0.2 * q - 0.16 * o + 0.3 * in_ + d, -s * 0.35, 0, 'XYZ')), g);
      hand.quaternion.slerp(_q.setFromEuler(_E.set(-0.22 - 0.1 * d, -s * 0.3, 0, 'XYZ')), g);
    }
    const k = gl * V; if (k < 0.002) return;
    const sd = i ? -1 : 1, p = this.ph - (i ? this.off : 0), r = this.chest[0][0] / LOOSE.lean, f = this.chest[1][0] / LOOSE.lean, d = Math.min(1, Math.hypot(r, f)), amp = 1 - 0.5 * d;
    const far = clamp(-r * sd, 0, 1), near = clamp(r * sd, 0, 1);
    const out = 1.12 + 0.1 * Math.sin(2 * p + 0.6) * amp + 0.12 * far + 0.12 * near - 0.12 * Math.max(0, -f);
    const sweep = 0.14 - 0.22 * Math.max(0, -f) + 0.46 * Math.sin(p) * amp - f * 0.12 - clamp(this.legs[0][1] * sd * 0.06, -0.2, 0.2);
    const bend = 0.62 + 0.36 * Math.sin(p - 0.9) * amp - 0.12 * far, wrist = 0.1 - 0.35 * far + 0.42 * Math.sin(p - 1.75) * amp, palm = 0.6 * Math.cos(p - 0.45) * amp;
    arm.quaternion.slerp(_q.setFromEuler(_E.set(0, sweep * sd, out * sd, 'YZX')), k);
    fore.quaternion.slerp(_q.setFromEuler(_E.set(bend, -sd * palm * 0.5, 0, 'XYZ')), k);
    hand.quaternion.slerp(_q.setFromEuler(_E.set(wrist, -sd * palm * 0.6, 0, 'XYZ')), k);
  }
}
