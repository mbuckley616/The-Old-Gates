// The coat of the Mark's two big animals (Session 4016): a lock of hair that is wide at its root, bends as it goes and
// ends in a point, and a way of laying them over a body so that they lie on it wherever it swells.
// `coat` and `tuft` (actors/bear.js, actors/builder.js) are the brown bear's: a clump cut square at its end, laid straight down a
// tube whatever the tube does, so that on a haunch, which widens downward, it ran inside the body and the skin showed.
import { lay, shade, mix, norm } from '../actors/builder.js';
import { TAU } from '../core/util.js';

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const ICE = 0xcfe8f8;
/* two ways across a line `d`, in the order `Builder.tube` wants them: the other way about, a spike is drawn inside out and is dark */
export const across = (d) => { const u = norm(cross(d, Math.abs(d[2]) > 0.85 ? [1, 0.2, 0] : [0.1, 0.2, 1])); return { u, v: cross(u, d) }; };
/* one lock: `len` long and twice `wid` across at its root, ridged down its middle, bent back toward the body by `sag` of its length, and drawn aside by `side` */
export function lock(B, p, n, dir, len, wid, c0, c1, w, { sag = 0.3, side = 0, ice = 0 } = {}) {
  let s = cross(dir, n); if (Math.hypot(s[0], s[1], s[2]) < 0.05) s = cross(dir, [0.3, 0.9, 0.2]); s = norm(s);
  const at = (a, b, c) => [p[0] + n[0] * a + s[0] * b + dir[0] * c, p[1] + n[1] * a + s[1] * b + dir[1] * c, p[2] + n[2] * a + s[2] * b + dir[2] * c], h = len * 0.55;
  const q = [at(-0.03, wid, 0), at(wid * 0.45, 0, 0), at(-0.03, -wid, 0), at(-0.005, wid * 0.66 + side * 0.4, h), at(wid * 0.5 + len * 0.03, side * 0.4, h), at(-0.005, -wid * 0.66 + side * 0.4, h), at(-sag * len * 0.5, side, len)];
  const cm = mix(c0, c1, 0.5), col = [c0, shade(c0, 1.12), c0, cm, shade(cm, 1.08), cm, c1];
  for (const t of [[0, 1, 4], [0, 4, 3], [1, 2, 5], [1, 5, 4], [3, 4, 6], [4, 5, 6]]) {
    const [a, b, c] = t; let f = norm(cross([q[b][0] - q[a][0], q[b][1] - q[a][1], q[b][2] - q[a][2]], [q[c][0] - q[a][0], q[c][1] - q[a][1], q[c][2] - q[a][2]])); const out = f[0] * n[0] + f[1] * n[1] + f[2] * n[2] >= 0; if (!out) f = [-f[0], -f[1], -f[2]];
    const base = B.pos.length / 3; for (const i of out ? t : [a, c, b]) B.vert(q[i][0], q[i][1], q[i][2], col[i], w);
    B.ind.push(base, base + 1, base + 2); (B.lit = B.lit || []).push([base, norm([f[0] * 0.3 + n[0] * 0.7, f[1] * 0.3 + n[1] * 0.7, f[2] * 0.3 + n[2] * 0.7])]);
  }
  if (ice) { const e = q[6], g = q[4], d = norm([e[0] - g[0], e[1] - g[1] - 0.4 * len, e[2] - g[2]]), k = (t) => [e[0] + d[0] * ice * t, e[1] + d[1] * ice * t, e[2] + d[2] * ice * t]; B.tube([{ p: k(-0.35), ru: 0.006, rv: 0.006, w, c: ICE }, { p: k(0.05), ru: ice * 0.14, rv: ice * 0.14, w, c: ICE }, { p: k(1), ru: 0.002, rv: 0.002, w, c: 0xffffff }], { ...across(d), seg: 4 }); }
}
/* locks over a tube's rings. As `coat` is asked, and: `mat`, how many in a hundred are matted (three drawn to one end, darker), and `ice`, how many of those
   carry a bead of it. Three lengths, never one: an under-coat, the coat, and the long ones through it */
const LONG = [0.62, 1, 1, 1.42];
export function pelt(B, R, rings, o) {
  const u = o.u || [1, 0, 0], v = o.v || [0, 0, 1], th = o.th || [0, TAU], len = o.len, seg = []; let total = 0;
  for (let i = 0; i < rings.length - 1; i++) { const a = rings[i].p, b = rings[i + 1].p, l = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.abs(rings[i].rv - rings[i + 1].rv)) * (rings[i].ru + rings[i + 1].ru + rings[i].rv + rings[i + 1].rv); seg.push(l); total += l; }
  const point = (a, b, t, c, s) => { const ru = a.ru + (b.ru - a.ru) * t, vA = s < 0 && a.rvF !== undefined ? a.rvF : a.rv, vB = s < 0 && b.rvF !== undefined ? b.rvF : b.rv, rv = vA + (vB - vA) * t; return [[0, 1, 2].map((j) => a.p[j] + (b.p[j] - a.p[j]) * t + u[j] * c * ru + v[j] * s * rv), ru, rv]; };
  for (let k = 0; k < o.n; k++) {
    let x = R() * total, i = 0; while (i < seg.length - 1 && x > seg[i]) x -= seg[i++];
    const t = R(), a = rings[i], b = rings[i + 1], ang = th[0] + (th[1] - th[0]) * R(), c = Math.cos(ang), s = Math.sin(ang), [p, ru, rv] = point(a, b, t, c, s);
    /* which way the skin faces here, its slope along the tube taken in */
    const r = [0, 1, 2].map((j) => u[j] * c / ru + v[j] * s / rv), A = point(a, b, 0, c, s)[0], C = point(a, b, 1, c, s)[0], round = [0, 1, 2].map((j) => -u[j] * s * ru + v[j] * c * rv); let n = norm(cross(round, [C[0] - A[0], C[1] - A[1], C[2] - A[2]])); if (n[0] * r[0] + n[1] * r[1] + n[2] * r[2] < 0) n = [-n[0], -n[1], -n[2]];
    if (o.skip && o.skip(p)) continue;
    const f = o.flow, dr = o.droop || 0, L = (len[0] + (len[1] - len[0]) * R()) * LONG[Math.floor(R() * 4)], w = (t < 0.5 ? a : b).w, [c0, c1] = o.col(p[1], R), wd = o.wid * (0.7 + R() * 0.6), turn = (R() - 0.5) * 0.35, g = [f[0] + round[0] * turn, f[1] - dr + round[1] * turn, f[2] + round[2] * turn], lift = o.lift ?? 0.05;
    if (R() < (o.mat || 0)) { const cold = R() < (o.ice || 0) ? 0.05 + R() * 0.09 : 0; for (let m = -1; m <= 1; m++) lock(B, [0, 1, 2].map((j) => p[j] + round[j] * m * wd * 1.1 / Math.max(0.1, (ru + rv) / 2)), n, lay(n, g, lift + 0.03), L * (1.2 - Math.abs(m) * 0.12), wd, shade(c0, 0.86), mix(c0, c1, 0.72), w, { side: -m * wd * 1.3, ice: m ? 0 : cold }); }
    else lock(B, p, n, lay(n, g, lift), L, wd, c0, c1, w, { side: (R() - 0.5) * L * 0.25 });
  }
}
