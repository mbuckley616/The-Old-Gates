// A face laid on the ground where the ground bends under it (Session 3885).
/* The land is a grid of 2 m triangles; a slab of paving is one flat face from corner to corner, each corner set a hand over the
   land. Where the land is bent between them it stands through the slab: a patch of earth in a street, a tongue of sand on a road.
   `drape(M, a, b, c, d, land, up)` lays the face as `M.quad` would where nothing comes through it, to the bit, and else lays it
   again in small faces that follow the land `up` over it, in the one shade the whole face would have had: nothing about it changes
   but that the ground stays under it. `land(x, z)` is the height of the ground */
export function drape(M, a, b, c, d, land, up) {
  const N = 6, at = (u, v) => [0, 1, 2].map((k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v); let worst = -1, long = 0;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const p = at(i / N, j / N); worst = Math.max(worst, land(p[0], p[2]) - p[1]); }
  if (worst < -0.02) return M.quad(a, b, c, d);
  for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) long = Math.max(long, Math.hypot(p[0] - q[0], p[2] - q[2]));
  const n = Math.min(8, Math.max(2, Math.ceil(long / 0.5))), jit = M.jit, k = 1 - jit * M.rnd(), seed = M.seed, P = (i, j) => { const p = at(i / n, j / n); p[1] = Math.max(p[1], land(p[0], p[2]) + up); return p; };
  M.jit = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) M.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), k, k, k, k);
  M.jit = jit; M.seed = seed; return M;
}
