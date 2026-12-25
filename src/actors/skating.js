// How a body skates (Session 3596; the schools' ice, on its test links alone: game/schools.js). Michael, 25 Dec 2026:
// "Legs look really strange while doing this though, we should make it more like an actual ice skating motion." They were
// a walker's, held still. A stride is a glide on one bent leg, straight under the body, while the other pushes out to the
// side and behind till it is long, comes off the ice, and is drawn in again under the hips to take the weight in its turn.
// The body is carried low and forward over the leg that glides, and the arms go against the legs. When you are not driving on,
// both feet are on the ice, one before the other, with the knees bent. `s.skate`: `ph` how far round the stride is,
// `k` how much of it there is (0, only sliding), `low` how fast you go, 0 to 1.
import { clamp, lerp } from '../core/util.js';

/* a leg through one stride: when, how far out from the middle, up and back, the foot's turn outward, and its heel up (minus) */
const LEG = [[0, 0.07, 0, -0.17, 0.05, 0], [0.2, 0.03, 0, -0.06, 0.03, 0], [0.42, 0.08, 0, 0.05, 0.14, 0], [0.56, 0.24, 0, 0.2, 0.42, -0.06], [0.68, 0.37, 0.015, 0.36, 0.58, -0.3], [0.78, 0.33, 0.13, 0.4, 0.5, -0.62], [0.9, 0.15, 0.12, 0.1, 0.18, -0.25], [1, 0.07, 0, -0.17, 0.05, 0]];
const _r = [0, 0, 0, 0, 0], _l = [0, 0, 0, 0, 0];
function leg(p, out) { p = ((p % 1) + 1) % 1; let i = 0; while (i < LEG.length - 2 && LEG[i + 1][0] < p) i++; const a = LEG[i], b = LEG[i + 1], u = clamp((p - a[0]) / (b[0] - a[0]), 0, 1), e = u * u * (3 - 2 * u), w = lerp(u, e, 0.55); for (let k = 0; k < 5; k++) out[k] = lerp(a[k + 1], b[k + 1], w); }
/* both feet down, sliding: the right ahead, and in a turn the inside foot leads */
const REST = [[0.125, 0, -0.19, 0.04, 0], [0.13, 0, 0.17, 0.12, 0]];

export function skatePose(A, s, P, ground) {
  const q = s.skate, k = q.k, low = q.low; leg(q.ph, _r); leg(q.ph + 0.5, _l);
  for (let i = 0; i < 5; i++) { _r[i] = lerp(REST[0][i], _r[i], k); _l[i] = lerp(REST[1][i], _l[i], k); }
  const sc = A.scale, sy = Math.sin(s.yaw), cy = Math.cos(s.yaw), big = 0.72 + 0.4 * low;
  const put = (f, v, side) => { const x = v[0] * side * (k > 0.05 ? lerp(1, big, k) : 1), z = v[2] * lerp(1, big, k), wx = s.x + (cy * x + sy * z) * sc, wz = s.z + (-sy * x + cy * z) * sc, g = clamp((ground(wx, wz, s.y + 0.5) - s.y) / sc, -0.25, 0.3); f.set(x, v[1] * lerp(1, big, k) + g, z); };
  put(A.f0, _r, 1); put(A.f1, _l, -1); A.fspace = 0; A.feet[0].pitch = _r[4]; A.feet[1].pitch = _l[4]; const t = A.toes || (A.toes = [0, 0]); t[0] = -_r[3]; t[1] = _l[3];
  /* the weight goes over the foot that glides: over the right in the first half of the stride */
  const over = Math.cos((q.ph - 0.18) * 6.283) * k, push = Math.max(0, Math.sin((q.ph * 2 - 0.75) * 6.283)) * k;
  P.crouch = 0.09 + 0.09 * low + 0.05 * push + (1 - k) * 0.05; P.spread = 0;
  if (s.action) { P.crouch += 0.02; return 15; }
  P.lean = lerp(0.16 + 0.2 * low, 0.22 + 0.42 * low, k); P.bend += -0.1 * over; P.twist += 0.22 * over * (0.5 + 0.5 * low); P.head += 0.3 * low * k;
  const sw = Math.sin((q.ph - 0.36) * 6.283) * k * (0.45 + 0.55 * low); P.ab = 0.24 + 0.16 * (1 - k); P.aR = 0.9 * sw - 0.12 * (1 - k); P.aL = -0.9 * sw - 0.12 * (1 - k); P.eR = 0.45 + 0.5 * Math.max(0, sw); P.eL = 0.45 + 0.5 * Math.max(0, -sw);
  if (P.rw > 0.5) { P.rh.x += 0.1; P.rh.z += 0.12 - 0.24 * sw; P.rh.y -= 0.08; }
  return 15;
}
