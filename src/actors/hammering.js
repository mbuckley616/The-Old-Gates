/* global THREE */
// A hammer swung at a thing: a nail in a ship's side, a seam in a deck, hot iron on an anvil (his note, 28 Dec 2026: "Hammer is held sideways"; Session 3973).
// The blow is worked out backward from what is struck. The face is square on it as it lands, the hand comes straight along the line of the blow, the haft is across that line, out of the
// thumb's side of the fist, and the fist is turned so that the face goes before the knuckles (`P.face`, `P.fk`; actors/anim.js). Every length is in the body's own metres, forward −z.
const V3 = THREE.Vector3, _r = new V3(), _n = new V3(), _g = new V3();
const ease = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/* A hammer: how far the middle of its head is from the fist, along the haft; how far its face stands before that */
export const FORGE = { long: 0.52, face: 0.106 }, OLD = { long: 0.35, face: 0.091 }, SMALL = { long: 0.24, face: 0.06 };
/* how far through a beat the arm is up, and how far through it the face lands: whoever makes the sound asks for this */
export const UP = 0.6, LANDS = 0.72;
export const lifted = (k) => (k < UP ? ease(0, UP, k) : 1 - Math.pow(Math.min(1, (k - UP) / (LANDS - UP)), 1.7));
/* `at`: what is struck. `n`: the way the blow goes. `r`: the way the haft points as it lands, across `n`. `up`: 0 landed, 1 raised. `lift`: how far the hand is drawn back; `cock`: how far the haft goes back with it (radians) */
export function swing(P, tool, at, n, r, up, lift = 0.3, cock = 1.1) {
  _n.set(n[0], n[1], n[2]).normalize(); _r.set(r[0], r[1], r[2]); _r.addScaledVector(_n, -_r.dot(_n)).normalize();
  _g.set(at[0], at[1], at[2]).addScaledVector(_r, -tool.long).addScaledVector(_n, -tool.face - lift * up);
  const c = Math.cos(cock * up), s = Math.sin(cock * up);
  P.rd.copy(_r).multiplyScalar(c).addScaledVector(_n, -s); P.face.copy(_n).multiplyScalar(c).addScaledVector(_r, s);
  P.rh.copy(_g).addScaledVector(P.face, -0.075).addScaledVector(P.rd, -0.005); P.rw = 1; P.fk = 1;
}
/* a smith's own: down on the anvil before them. `mark` is where, or an anvil of the common height a pace ahead */
export const ANVIL = [0.16, 0.88, -0.87], DOWN = [0, -1, 0], AHEAD = [0.05, 0, -1], _at = [0, 0, 0];
/* `on`: how thick what lies on it is, so much higher the face lands (a smith's iron: actors/hotiron.js) */
export function forging(P, k, mark, on = 0) {
  const up = lifted(k); const A = mark || ANVIL; _at[0] = A[0]; _at[1] = A[1] + on; _at[2] = A[2]; swing(P, FORGE, _at, DOWN, AHEAD, up, 0.36, 0.95);
  P.lean = 0.28 - up * 0.14; P.lw = 0.9; if (on) P.lh.set(A[0] - 0.315, A[1] + 0.16, A[2] + 0.44); else P.lh.set(-0.16, 0.98, -0.42); P.head = -0.25;
}
