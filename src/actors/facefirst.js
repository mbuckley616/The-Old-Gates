/* global THREE */
// A weapon with a face meets what it is swung at with that face (his note, 29 Dec 2026: "this still is an issue for hammers and (maybe) maces held by the player for combat"; Session 4019).
// An axe's edge, a hammer's face and a mace's flange all stand out at −Y of the thing, before the knuckles of whoever holds it. In a blow the hand was laid as near along the forearm as the haft
// allowed, and where the two came into one line, which is where most blows land, it turned over: an axe came down back first. Here a blow is asked which way its head goes, from its own keys:
// the line it is swung about (`axis`, across the haft and across the way the head goes), which hardly changes in a blow, so that the face is before the head from the wind-up on and does not spin.
// It turns the hand about the haft and nothing else. Where the haft is, which is all that a blow is tried by (`blade`, actors/anim.js), does not change: the wrist goes round the haft with the hand.
import { sampleMove } from './anim.js';
import { clamp, smooth } from '../core/util.js';

const V3 = THREE.Vector3, _h = new V3(), _d = new V3(), _h2 = new V3(), _d2 = new V3(), _v = new V3(), O = {}, TRACKS = new WeakMap();
const N = 9, STEP = 0.012, HEAD = 0.67;
/* the kinds of thing that have a face; a blade that cuts both ways has none */
const FACED = /(axe|wedge|mace|hammer|castoff)$/;
export const faced = (it) => { const u = it.userData; if (u.faced === undefined) u.faced = !!u.across || FACED.test(u.kind || ''); return u.faced; };
/* the axis at `N` moments of a blow's window. A moment where the head hardly crosses its haft (a thrust) has little say beside its neighbours */
function track(keys, hit, lunge) {
  const by = TRACKS.get(keys); if (by && by.a === hit[0]) return by; const raw = [], out = { a: hit[0], ax: [], k: 0 };
  for (let i = 0; i < N; i++) {
    const t = hit[0] + (hit[1] - hit[0]) * i / (N - 1); sampleMove(keys, t - STEP, _h, _d, O); sampleMove(keys, t + STEP, _h2, _d2, O);
    _v.copy(_h2).addScaledVector(_d2, HEAD).sub(_h).addScaledVector(_d, -HEAD).multiplyScalar(0.5 / STEP); if (lunge && t >= lunge[0] && t < lunge[1]) _v.z -= lunge[2] / (lunge[1] - lunge[0]);
    raw.push(new V3().crossVectors(_d.add(_d2).normalize(), _v));
  }
  out.k = smooth(5, 9, raw.reduce((s, q) => s + q.length(), 0) / N);   /* (a thrust has no face to put first) */
  for (let i = 0; i < N; i++) { const a = new V3(); for (let j = 0; j < N; j++) a.addScaledVector(raw[j], Math.exp(-(((i - j) / 1.3) ** 2))); out.ax.push(a.normalize()); }
  TRACKS.set(keys, out); return out;
}
/* how much of the hand is the blow's own at `A.t`, 0 to 1, and in `axis` the line it is swung about, in the body's own frame */
export function swungAbout(A, axis) {
  const d = A.def, h = d && d.hit; if (!h || d.noHit || !A.keys) return 0;
  const T = track(A.keys, h, d.lunge), u = clamp((A.t - h[0]) / (h[1] - h[0]), 0, 1) * (N - 1), i = Math.min(N - 2, Math.floor(u)); axis.copy(T.ax[i]).lerp(T.ax[i + 1], u - i).normalize();
  return T.k * smooth(0, h[0] * 0.75, A.t) * (1 - smooth(h[1] + (d.dur - h[1]) * 0.25, d.dur - (d.dur - h[1]) * 0.12, A.t));
}
