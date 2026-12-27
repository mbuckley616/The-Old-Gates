/* global THREE */
/* Hair in clumps, and the small sums on colours and directions it is laid with (the bear's, Session 3387; a file of its own since
   Session 3778, so that the thread that cuts the farms' animals reads this and not the bear's fight, which hands it on) */
import { sat } from '../core/util.js';

const _c0 = new THREE.Color(), _c1 = new THREE.Color();
export const mix = (a, b, t) => _c0.set(a).lerp(_c1.set(b), sat(t)).getHex();
export const shade = (c, k) => _c0.set(c).multiplyScalar(k).getHex();
export const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/* one clump of hair: a lock with its root sunk in the hull, lying along `dir`, ridged down its middle and blunt at its
   end. Each face has corners of its own and is lit as it lies, a little toward the hull's own light: corners shared
   between the faces catch the sky's rim on every edge, and a lock reads as a quill */
export function tuft(B, p, n, dir, len, wid, c0, c1, w) {
  let s = cross(dir, n); if (Math.hypot(s[0], s[1], s[2]) < 0.05) s = cross(dir, [0.3, 0.9, 0.2]); s = norm(s);
  const at = (a, b, c) => [p[0] + n[0] * a + s[0] * b + dir[0] * c, p[1] + n[1] * a + s[1] * b + dir[1] * c, p[2] + n[2] * a + s[2] * b + dir[2] * c];
  const q = [at(-0.05, wid, 0), at(-0.05, -wid, 0), at(wid * 0.2, 0, len * 0.45), at(-0.012, wid * 0.62, len * 0.94), at(-0.012, -wid * 0.5, len)], cm = mix(c0, c1, 0.45), col = [c0, c0, cm, c1, c1];
  const mid = [0, 1, 2].map((k) => (q[0][k] + q[1][k] + q[2][k] + q[3][k] + q[4][k]) / 5);
  for (const [a, b, c] of [[0, 2, 3], [2, 4, 3], [2, 1, 4], [1, 0, 4], [0, 3, 4], [0, 1, 2]]) {
    let fn = cross([q[b][0] - q[a][0], q[b][1] - q[a][1], q[b][2] - q[a][2]], [q[c][0] - q[a][0], q[c][1] - q[a][1], q[c][2] - q[a][2]]);
    const out = fn[0] * ((q[a][0] + q[b][0] + q[c][0]) / 3 - mid[0]) + fn[1] * ((q[a][1] + q[b][1] + q[c][1]) / 3 - mid[1]) + fn[2] * ((q[a][2] + q[b][2] + q[c][2]) / 3 - mid[2]);
    const tri = out >= 0 ? [a, b, c] : [a, c, b]; fn = norm(out >= 0 ? fn : [-fn[0], -fn[1], -fn[2]]);
    const base = B.pos.length / 3, lit = norm([fn[0] * 0.12 + n[0] * 0.88, fn[1] * 0.12 + n[1] * 0.88, fn[2] * 0.12 + n[2] * 0.88]);
    for (const i of tri) B.vert(q[i][0], q[i][1], q[i][2], col[i], w);
    B.ind.push(base, base + 1, base + 2); (B.lit = B.lit || []).push([base, lit]);
  }
}
/* `d` laid down on a hull whose normal is `n`: along it, the tip `lift` of its length off the hull */
export const lay = (n, d, lift = 0.04) => { const k = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; return norm([d[0] - n[0] * (k - lift), d[1] - n[1] * (k - lift), d[2] - n[2] * (k - lift)]); };
