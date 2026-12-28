/* global THREE */
/* A blow made in the water, onto the bones (Session 3920; game/waterfight.js tells `w`, the body it is laid on is actors/underwater-pose.js's). `w.k`: how much of it there
   is; `w.back`: the hand drawn back; `w.u`: how far the point is out along `w.dir`. The arm that has the weapon goes out along the line of it. With one hand on it the other
   sweeps back to the hip and turns the shoulders after the point; with two it goes with the first */
const V3 = THREE.Vector3, _up = new V3(), _s = new V3(), _g = new V3(), _r = new V3();
const mix = (o, k) => (o.x += (_g.x - o.x) * k, o.y += (_g.y - o.y) * k, o.z += (_g.z - o.z) * k, o);
/* the trunk: [how much of the lying straight is kept, the lean forward on the water, the turn of the shoulders] */
export function blowTrunk(w, o) { const s = w.kind === 'drink' || w.kind === 'word' || w.kind === 'limp' ? 0.25 : 1; o[0] = w.kind === 'drink' ? 0 : w.k; o[1] = w.k * s * (0.1 * w.back - 0.26 * w.u); o[2] = w.k * s * (w.two ? 0.4 : 1) * (w.kind === 'second' ? -0.5 + 0.95 * (w.cut || 0) : 0.42 * w.back - 0.5 * w.u); return o; }   /* (a cut back goes with the shoulders, from the left round to the right) */
/* where a hand is asked to be. `root`: its shoulder in the world, `to`: where the swimming would have it, `qh`: the hips' turn */
export function blowHand(w, right, root, to, qh, sc) {
  const D = w.dir, k = w.k; _up.set(0, 1, 0).applyQuaternion(qh); _s.set(right ? 1 : -1, 0, 0).applyQuaternion(qh);
  if (w.kind === 'drink') { if (right) return to; _g.copy(root).addScaledVector(_up, 0.2 * sc).addScaledVector(_s, -0.12 * sc).add(_r.set(0, 0, -0.16 * sc).applyQuaternion(qh)); return mix(to, k); }
  if (w.kind === 'word') { if (right) return to; _g.copy(root).addScaledVector(D, 0.5 * sc); return mix(to, k); }
  if (w.kind === 'limp') {
    /* the bow held out, and the string drawn back to the chin */
    if (!right) _g.copy(root).addScaledVector(D, 0.52 * sc); else _g.copy(root).addScaledVector(D, (0.42 - 0.32 * w.u) * sc).addScaledVector(_s, -0.05 * sc).addScaledVector(_up, 0.05 * sc); return mix(to, w.fired && right ? k * 0.4 : k);
  }
  if (right || w.two) {
    const out = 0.12 + 0.41 * w.u - 0.1 * w.back; _g.copy(root).addScaledVector(D, (right ? out : Math.max(0.1, out - 0.1)) * sc).addScaledVector(_up, -0.17 * (1 - w.u) * sc);
    if (!right) _g.addScaledVector(_s, -0.26 * sc); else if (w.two) _g.addScaledVector(_s, -0.05 * sc); return mix(to, k);
  }
  _g.copy(root).addScaledVector(_up, -0.46 * sc).addScaledVector(_s, 0.13 * sc).addScaledVector(D, 0.12 * w.back * sc); return mix(to, k * w.u * (w.under ? 1 : 0.7));
}
