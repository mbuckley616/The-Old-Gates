// How a body swims under water (Session 3614; game/diving.js, on the diving test's links alone). Bones only, by the
// animator's own places for hands and feet, so whatever body is on them swims (actors/anim.js calls it in mode 'under').
//
// Laid out as the breaststroke on the water is: as if stood upright with the arms overhead, then turned over with the
// body onto the line it swims along. The stroke is the long one a diver makes: the hands go out ahead, part, and are drawn down all
// the way to the thighs, and the body glides on that with its arms at its sides; then they come up close along the chest as the
// heels are drawn in, and shoot ahead with the kick. Hanging still, the body stands up in the water, the hands scull and the
// legs tread slowly. Thrown by the power it is a spear: arms ahead, hands together, legs straight.
import { clamp, lerp } from '../core/util.js';

const HIP = 0.98;
/* the right hand once round: when, out to the side, up, behind (the left is the same across) */
const ARM = [[0, 0.07, 1.93, -0.16], [0.13, 0.09, 1.92, -0.18], [0.27, 0.5, 1.72, -0.2], [0.38, 0.56, 1.32, -0.28], [0.5, 0.25, 0.86, -0.12], [0.58, 0.2, 0.82, -0.02], [0.74, 0.19, 0.82, -0.02], [0.86, 0.12, 1.28, -0.27], [0.94, 0.07, 1.62, -0.3], [1, 0.07, 1.93, -0.16]];
/* the right foot, from the hips: out, down the legs, behind */
const LEG = [[0, 0.07, -0.88, 0.02], [0.7, 0.08, -0.87, 0.04], [0.82, 0.2, -0.56, 0.16], [0.9, 0.36, -0.7, 0.06], [0.97, 0.12, -0.87, 0.0], [1, 0.07, -0.88, 0.02]];
const _a = [0, 0, 0], _l = [0, 0, 0];
function at(K, u, out) { let i = 0; while (i < K.length - 2 && K[i + 1][0] < u) i++; const a = K[i], b = K[i + 1]; let t = clamp((u - a[0]) / (b[0] - a[0]), 0, 1); t = t * t * (3 - 2 * t); for (let k = 0; k < 3; k++) out[k] = lerp(a[k + 1], b[k + 1], t); return out; }
/* a point turned about the line across the body at the hips' height */
const turn = (v, a) => { const y = v.y - HIP, z = v.z, c = Math.cos(a), s = Math.sin(a); v.y = HIP + y * c - z * s; v.z = y * s + z * c; };

export function underPose(A, s, P) {
  const q = s.under, T = A.t, h = q.hang, sp = q.spear, f = q.fast; at(ARM, q.ph, _a); at(LEG, q.ph, _l);
  /* the legs flutter between kicks, more with sprint; and tread when the body hangs or rises */
  const flut = Math.sin(T * (7 + 5 * f)) * (0.06 + 0.07 * f) * (1 - h) * (1 - sp), tr = T * (1.7 + 2.4 * Math.abs(q.up)), t0 = Math.sin(tr), t1 = Math.sin(tr + 2.6), amp = 0.12 + 0.05 * Math.abs(q.up);
  let lie = -Math.PI / 2 + q.pitch; lie = lerp(lie, -0.24 + 0.05 * Math.sin(T * 0.8) + q.up * 0.12 + clamp(q.pitch, -0.6, 0.3) * 0.35, h);
  A.udPitch = lie; A.udRoll = q.roll * (1 - h);
  /* the hands */
  const sc = Math.sin(T * 1.9), up = Math.max(0, q.up);
  let x = lerp(_a[0], 0.045, sp), y = lerp(_a[1], 1.97, sp), z = lerp(_a[2], -0.1, sp);
  const hx = 0.5 + 0.06 * sc - 0.12 * up, hy = 1.16 + 0.07 * Math.cos(T * 1.9) - 0.16 * up, hz = -0.27 + 0.05 * sc;
  P.rh.set(lerp(x, hx, h), lerp(y, hy, h), lerp(z, hz, h)); P.lh.set(-lerp(x, hx, h), lerp(y, hy + 0.02 * Math.sin(T * 1.3), h), lerp(z, -0.27 - 0.05 * sc, h));
  turn(P.rh, lie); turn(P.lh, lie); P.rw = P.lw = 1; P.rd.set(0, 1, -0.3);
  { const y0 = P.rd.y, z0 = P.rd.z, c = Math.cos(lie), n = Math.sin(lie); P.rd.y = y0 * c - z0 * n; P.rd.z = y0 * n + z0 * c; }
  /* the feet, from the hips */
  const lx = lerp(_l[0], 0.05, sp), ly = lerp(_l[1], -0.9, sp), lz = lerp(_l[2], 0.03, sp);
  A.f0.set(lerp(lx, 0.12, h), lerp(ly, -0.79 + 0.07 * t0, h), lerp(lz + flut, 0.05 + amp * t0, h)); A.f1.set(-lerp(lx, 0.12, h), lerp(ly, -0.77 + 0.07 * t1, h), lerp(lz - flut, 0.05 + amp * t1, h));
  A.fspace = 1; P.lean = 0; P.crouch = 0; P.bend = 0; P.curl = 0.05 * h; P.twist = 0.05 * Math.sin(T * 0.7) * h; P.spread = 0;
  P.head = lerp(0.62, 0.12 + 0.25 * up, h) * (1 - 0.45 * sp);
  return HIP + 0.02 * Math.sin(T * 1.1) * h;
}
