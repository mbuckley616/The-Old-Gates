/* global THREE */
// A weapon with a face meets what it is swung at with that face (his note, 29 Dec 2026: "this still is an issue for hammers and (maybe) maces held by the player for combat"; Session 4019).
// An axe's edge, a hammer's face and a mace's flange all stand out at −Y of the thing, before the knuckles of whoever holds it. In a blow the hand was laid as near along the forearm as the haft
// allowed, and where the two came into one line, which is where most blows land, it turned over: an axe came down back first. Here a blow is asked which way its head goes, from its own keys:
// the line it is swung about (`axis`, across the haft and across the way the head goes), which hardly changes in a blow, so that the face is before the head from the wind-up on and does not spin.
// It turns the hand about the haft and nothing else. Where the haft is, which is all that a blow is tried by (`blade`, actors/anim.js), does not change: the wrist goes round the haft with the hand.
import { sampleMove } from './anim.js';
import { clamp, smooth } from '../core/util.js';

const V3 = THREE.Vector3, _h = new V3(), _d = new V3(), _h2 = new V3(), _d2 = new V3(), _v = new V3(), _p = new V3(), O = {}, TRACKS = new WeakMap();
const N = 9, STEP = 0.012, HEAD = 0.67;
/* the kinds of thing that have a face, 1, and those with an edge to each side, 2, of which either may go first (Session 4034) */
const ONE = /(axe|wedge|mace|hammer|castoff|falchion|knife|cleaver)$/, TWO = /(sword|crownlong|blade|dagger|great|rusty|maul)$/;
export const faced = (it) => { const u = it.userData; if (u.faced === undefined) u.faced = u.across || ONE.test(u.kind || '') ? 1 : TWO.test(u.kind || '') ? 2 : 0; return u.faced; };
/* how far round a blow has turned the body at `t`, in radians to the left, and nothing once it has come all the way (`spin`, game/moves.js; Session 4078) */
const spun = (S, t) => Math.PI * 2 * smooth(S[0], S[1], t);
export const turnOf = (A) => { const S = A && A.def && A.def.spin; return S && A.t > S[0] && A.t < S[1] ? spun(S, A.t) : 0; };
/* the axis at `N` moments of a blow's window. A moment where the head hardly crosses its haft (a thrust) has little say beside its neighbours */
function track(keys, hit, lunge, spin) {
  const by = TRACKS.get(keys); if (by && by.a === hit[0]) return by; const raw = [], out = { a: hit[0], ax: [], k: 0 };
  for (let i = 0; i < N; i++) {
    const t = hit[0] + (hit[1] - hit[0]) * i / (N - 1); sampleMove(keys, t - STEP, _h, _d, O); sampleMove(keys, t + STEP, _h2, _d2, O);
    _v.copy(_h2).addScaledVector(_d2, HEAD).sub(_h).addScaledVector(_d, -HEAD).multiplyScalar(0.5 / STEP); if (lunge && t >= lunge[0] && t < lunge[1]) _v.z -= lunge[2] / (lunge[1] - lunge[0]);
    if (spin) { const w = (spun(spin, t + STEP) - spun(spin, t - STEP)) / (2 * STEP); _p.copy(_h2).addScaledVector(_d2, HEAD); _v.x += w * _p.z; _v.z -= w * _p.x; }   /* and the body's own turn carries the head round */
    raw.push(new V3().crossVectors(_d.add(_d2).normalize(), _v));
  }
  out.k = smooth(5, 9, raw.reduce((s, q) => s + q.length(), 0) / N);   /* (a thrust has no face to put first) */
  for (let i = 0; i < N; i++) { const a = new V3(); for (let j = 0; j < N; j++) a.addScaledVector(raw[j], Math.exp(-(((i - j) / 1.3) ** 2))); out.ax.push(a.normalize()); }
  TRACKS.set(keys, out); return out;
}
/* how much of the hand is the blow's own at `A.t`, 0 to 1, and in `axis` the line it is swung about, in the body's own frame */
export function swungAbout(A, axis) {
  const d = A.def, h = d && d.hit; if (!h || d.noHit || !A.keys) return 0;
  const T = track(A.keys, h, d.lunge, d.spin), u = clamp((A.t - h[0]) / (h[1] - h[0]), 0, 1) * (N - 1), i = Math.min(N - 2, Math.floor(u)); axis.copy(T.ax[i]).lerp(T.ax[i + 1], u - i).normalize();
  return T.k * smooth(0, h[0] * 0.75, A.t) * (1 - smooth(h[1] + (d.dur - h[1]) * 0.25, d.dur - (d.dur - h[1]) * 0.12, A.t));
}
/* The roll of a weapon about its own length, kept from one frame to the next in the body's own space (Session 4034). `y`: the way its face looked, `b`: the way it pointed. Where a haft comes
   into line with the forearm the hand's lie turns over, and where one blow is linked to the next the turn began again from nothing: either was a half turn in one frame. So the roll is carried along
   with the weapon and goes to where it is wanted no faster than `QUICK` (radians a second), and the same for how it lies in the fist (`g`). It is at rest, and does nothing, once both are home */
const QUICK = 27, _a = new V3(), _w = new V3();
const angle = (p, q, n) => Math.atan2(_w.crossVectors(p, q).dot(n), p.dot(q)), wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2)), near = (a, m) => clamp(a, -m, m);
export const newRoll = () => ({ on: false, y: new V3(), g: 0, k: 0, side: 1, A: null, was: undefined });
/* `base`: where the face would look with the hand as the forearm lays it. Gives how far it is to be turned from there */
export function rolled(R, A, own, axis, base, bd, kind, dt) {
  if (!R.on) { if (!A) return 0; R.on = true; R.y.copy(base); R.g = 0; }
  if (R.A !== A) { R.A = A; R.was = undefined; R.side = 0; }
  let want = 0;
  if (own > 0.001) {
    _a.crossVectors(axis, bd);
    if (_a.lengthSq() > 1e-4) {
      _a.normalize(); want = angle(base, _a, bd); if (kind === 2) { if (!R.side) R.side = Math.abs(want) > Math.PI / 2 ? -1 : 1; if (R.side < 0) want = wrap(want + Math.PI); }
      const w = R.was; if (w !== undefined && Math.abs(want - w) > Math.PI) { const o = want + (want < w ? 1 : -1) * Math.PI * 2; if (Math.abs(o) < 3.8) want = o; } R.was = want; want *= own;
    }
  }
  R.y.addScaledVector(bd, -R.y.dot(bd)); if (R.y.lengthSq() < 1e-4) R.y.copy(base); R.y.normalize();
  const at = angle(base, R.y, bd), left = wrap(want - at), go = near(left, QUICK * dt); R.y.applyAxisAngle(bd, go); R.k = wrap(at + go); R.home = !A && Math.abs(left - go) < 1e-4; return R.k;
}
/* and how much of that is the hand's, asked to be `h`: the haft turns in the fist for the rest. It goes by way of the hand laid straight, never by way of the hand bent back, and quicker from where no wrist is */
export function gripped(R, h, dt) { const at = wrap(R.k - R.g), left = h - at, to = at + near(left, (Math.abs(at) > 1.6 ? 3 : 1) * QUICK * dt); R.g = wrap(R.k - to); if (R.home && Math.abs(R.g) < 1e-4) R.on = false; return R.g; }
