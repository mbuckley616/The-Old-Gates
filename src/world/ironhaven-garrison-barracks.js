/* Ironhaven, piece 8: Sergeant Mord's Barracks round the drill ground, and what stands on it (Session 3553).
   THE BARRACKS is one great building of three long ranges about three sides of a level court: dark stone, an arcade
   walked through along the whole of its foot, two rows of windows over it in step, slate, a stepped gable at every
   end. In the middle of the north range a gatehouse stands forward under a stepped gable with the garrison's sign in
   it (a helm over two halberds: a sign is a picture), and a square tower with the flag goes up behind it. A square
   tower at each of the four ends. A SHELL: doors shut, windows lit after dark, nothing inside.
   THE DRILL GROUND is gravel, flagged round its edge, with lines let into it, a flagstaff on a stepped foot,
   pells to strike at, butts to shoot at, racks, a trough and a well; an iron railing and a gate shut it off from the
   street. STORES: six storehouses in a row, gable to the street. STABLES: two long ranges face to face over a yard. */
import { C, SURF, roll } from './ironhaven-garrison-kit.js';

/* the court's middle; half its width, from its north side (the range's front) to the railing on the street */
export const DRILL = { x: 161, z: -335, y: 243.05, hx: 45, n: -29, s: 29.5, D: 14, end: 12.5 };
const LV = { F: 0.35, sp: 2.9, r: 1.55, T1: 5.4, T2: 9.4, eave: 12.8, rise: 6.6, in: 3.4 };

/* one long range: its front on z = 0 from a0 to a1, D deep behind */
function range(K, a0, a1, D, id) {
  const { M, B, Q, fine } = K, L = LV, len = a1 - a0, n = Math.round(len / 4.5), b = len / n, X = (i) => a0 + b * (i + 0.5), stone = (h) => M.ink(h, SURF.ruin, 0.06);
  /* the arcade: piers, round arches, the walk's floor and back wall */
  M.ink(C.flag[0], SURF.slab, 0.05); B(a0, a1, -0.6, L.F, -L.in, 0.35, 0.9, 2); K.floor(a0, a1, -L.in, 0.35, L.F);
  for (let i = 0; i <= n; i++) { const x = a0 + b * i, h = b / 2 - L.r, x0 = Math.max(a0, x - h), x1 = Math.min(a1, x + h); stone(i % 2 ? C.dark : C.dark2); B(x0, x1, L.F, L.T1, -0.8, 0, 0.85, 3); K.solid(x0, x1, 0, L.T1, -0.8, 0);
    if (fine) { M.ink(C.trim2, SURF.plain, 0.05); B(x0 - 0.08, x1 + 0.08, L.sp - 0.26, L.sp, -0.88, 0.1, 1, 0); B(x0 - 0.06, x1 + 0.06, L.F, L.F + 0.35, -0.86, 0.08, 1, 2);
      if (i > 0 && i < n && i % 2 === 0) { stone(C.dark); B(x - 0.42, x + 0.42, L.T1, L.eave - 0.7, 0, 0.32, 1, 2); K.solid(x - 0.42, x + 0.42, L.T1, L.eave - 0.7, 0, 0.32); } } }
  for (let i = 0; i < n; i++) {
    const x = X(i); stone(C.dark); K.arch(x, L.r, L.sp, L.T1, 0, 1, fine ? 8 : 4, 0.8); if (fine) { K.arch(x, L.r, L.sp, L.T1, -0.8, -1, 8, 0, 0.8); M.ink(C.trim, SURF.plain, 0.05); K.ring(x, L.sp, L.r, L.r + 0.3, 0.05, 1, 8); }
    K.solid(x - L.r, x + L.r, L.sp + L.r - 0.1, L.T1, -0.8, 0); for (const e of [-1, 1]) K.solid(Math.min(x + e * L.r, x + e * L.r * 0.75), Math.max(x + e * L.r, x + e * L.r * 0.75), L.sp + L.r * 0.62, L.T1, -0.8, 0);
    K.in(0, 0, -L.in, 0, () => { stone(C.dark2); Q([X(i) - b / 2, L.F, 0], [X(i) + b / 2, L.F, 0], [X(i) + b / 2, L.T1, 0], [X(i) - b / 2, L.T1, 0], [0, 0, 1], 0.55, 0.55, 0.5, 0.5); if (i % 4 === 1) K.door(x, L.F, 1.5, 2.7); else K.win(x, L.F + 1.1, 1.0, 1.7, { sill: false, lit: roll(id, i) < 0.4 }); });
    if (fine && i % 4 === 3) { M.ink(C.iron, SURF.plain, 0.02); B(x - 0.02, x + 0.02, L.T1 - 1.1, L.T1 - 0.2, -2.02, -1.98); K.lantern(x, L.T1 - 1.65, -2, 0.9); }
  }
  M.ink(C.deep, SURF.plain, 0.05); Q([a0, L.T1 - 0.2, -L.in], [a1, L.T1 - 0.2, -L.in], [a1, L.T1 - 0.2, -0.8], [a0, L.T1 - 0.2, -0.8], [0, -1, 0]);
  K.solid(a0, a1, -1, L.eave, -D, -L.in); K.solid(a0, a1, L.T1 - 0.2, L.eave, -L.in, 0);
  /* the wall over it, two rows of windows in step; a course at each floor, a corbelled eave */
  stone(C.dark); for (let i = 0; i < n; i++) { stone(i % 2 ? C.dark : C.dark2); Q([X(i) - b / 2, L.T1, 0], [X(i) + b / 2, L.T1, 0], [X(i) + b / 2, L.eave, 0], [X(i) - b / 2, L.eave, 0], [0, 0, 1], 0.92, 0.92, 1, 1); }
  for (let i = 0; i < n; i++) { K.win(X(i), L.T1 + 1.15, 1.15, 2.1, { lit: roll(id, i, 1) < 0.45 }); K.win(X(i), L.T2 + 0.95, 1.0, 1.5, { lit: roll(id, i, 2) < 0.35 }); }
  M.ink(C.trim2, SURF.plain, 0.05); B(a0, a1, L.T1 - 0.02, L.T1 + 0.24, 0, 0.16, 1, 0); if (fine) { B(a0, a1, L.T2 + 0.1, L.T2 + 0.28, 0, 0.12, 1, 0); B(a0, a1, L.eave - 0.32, L.eave, -0.1, 0.4, 1, 0); stone(C.dark2); for (let i = 0; i < n * 2; i++) { const x = a0 + (i + 0.5) * b / 2; B(x - 0.16, x + 0.16, L.eave - 0.75, L.eave - 0.32, 0, 0.32, 0.8, 1); } }
  /* the back: three plain rows */
  K.in(0, 0, -D, Math.PI, () => { stone(C.dark2); Q([-a1, -2, 0], [-a0, -2, 0], [-a0, L.eave, 0], [-a1, L.eave, 0], [0, 0, 1], 0.75, 0.75, 1, 1); for (let i = 0; i < n; i++) for (const [y, w, h, k] of [[1.6, 0.8, 1.2, 4], [L.T1 + 1.15, 1.0, 1.9, 5], [L.T2 + 0.95, 0.9, 1.4, 6]]) if (fine || i % 2) K.win(-X(i), y, w, h, { lit: roll(id, i, k) < 0.35, bars: 1, sill: false }); });
  /* slate, dormers over every third bay, stacks on the ridge */
  K.gable(a0, a1, -D, 0, L.eave, L.rise, 'x', C.slate);
  const H = D / 2 + 0.45; if (fine) for (let i = 1; i < n - 1; i += 3) { const x = X(i), z = -1.3, y = L.eave + L.rise * 1.75 / H; dormer(K, x, y - 0.7, z, H / L.rise); }
  for (let i = 2; i < n - 1; i += fine ? 4 : 8) K.stack(a0 + b * i, -D / 2, L.eave + L.rise - 1.3, L.eave + L.rise + 1.9, 0.95, 0.5);
}
/* a dormer: a gabled window standing out of a slope that runs `back` metres for each metre up */
export function dormer(K, x, y, z, back) {
  const { M, B, T, Q } = K, w = 0.85, h = 1.7, top = h + 0.95, d = (u) => u * back;
  M.ink(C.dark2, SURF.ruin, 0.06); B(x - w, x + w, y, y + h, z - d(h), z, 1, 3); K.in(0, 0, z, 0, () => { K.win(x, y + 0.45, 0.95, 1.1, { sill: false }); M.ink(C.dark2, SURF.ruin, 0.06); T([x - w, y + h, 0], [x + w, y + h, 0], [x, y + top, 0], [0, 0, 1]); });
  M.ink(C.slate2, SURF.slab, 0.1); for (const e of [-1, 1]) Q([x + e * (w + 0.18), y + h - 0.12, z + 0.16], [x, y + top, z + 0.16], [x, y + top, z - d(top)], [x + e * (w + 0.18), y + h - 0.12, z - d(h)], [e, 1, 0]);
  K.solid(x - w, x + w, y, y + h, z - d(h), z); K.floor(x - w - 0.18, x + w + 0.18, z - d(h), z + 0.16, (lx) => y + top - (top - h + 0.12) * Math.abs(lx - x) / (w + 0.18));
}
/* a square tower at a range's end: pale quoins, a corbelled head, a pyramid of slate with a gold ball */
function endTower(K, x0, x1, z0, z1, top, id) {
  const { M, B, fine } = K, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  M.ink(C.dark, SURF.ruin, 0.06); B(x0, x1, -2.5, top, z0, z1, 0.8, 3); K.solid(x0, x1, -2.5, top, z0, z1);
  M.ink(C.trim2, SURF.plain, 0.05); for (const y of [5.4, 9.5]) B(x0 - 0.14, x1 + 0.14, y, y + 0.26, z0 - 0.14, z1 + 0.14, 1, 0); B(x0 - 0.4, x1 + 0.4, top - 0.45, top, z0 - 0.4, z1 + 0.4, 1, 0);
  if (fine) for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) for (let y = 0, k = 0; y < top - 0.8; y += 0.62, k++) { const a = k % 2 ? 0.5 : 0.85, b = k % 2 ? 0.85 : 0.5, sx = x === x0 ? 1 : -1, sz = z === z0 ? 1 : -1; if (k % 2 && y > 1) continue; M.ink(k % 4 ? C.trim2 : C.trim, SURF.plain, 0.08); B(Math.min(x - sx * 0.06, x + sx * a), Math.max(x - sx * 0.06, x + sx * a), y, y + 0.56, Math.min(z - sz * 0.06, z + sz * b), Math.max(z - sz * 0.06, z + sz * b), 1, 0); }
  const face = (x, z, a, W) => K.in(x, 0, z, a, () => { const m = Math.max(2, Math.round(W / 4.2)); for (let i = 0; i < m; i++) { const u = (i + 0.5) * W / m - W / 2; K.win(u, 1.9, 0.75, 1.6, { lit: roll(id, i, 1 + a) < 0.4 }); K.win(u, 6.5, 1.15, 2.1, { lit: roll(id, i, 7 + a) < 0.5 }); K.win(u, 10.4, 1.15, 2.1, { lit: roll(id, i, 11 + a) < 0.5 }); if (top > 15) K.win(u, top - 2.7, 0.9, 1.5, { head: 'point', lit: false }); } });
  face(cx, z1, 0, w); face(cx, z0, Math.PI, w); face(x1, cz, Math.PI / 2, d); face(x0, cz, -Math.PI / 2, d);
  const r = 8.5; K.hip(x0, x1, z0, z1, top, r, C.slate, 0.7); M.ink(C.iron, SURF.plain, 0.03); M.drum(cx, top + r - 0.3, cz, 0.14, 0.05, 1.8, 6, false); M.ink(C.gold, SURF.plain, 0.03); M.drum(cx, top + r + 0.5, cz, 0.05, 0.28, 0.25, 6, false, 1); M.drum(cx, top + r + 0.75, cz, 0.28, 0.05, 0.25, 6, false, 1);
}
/* the garrison's sign, gold on a crimson round: a helm over two halberds crossed */
function sign(K, x, y, z, R) {
  const { M, Q, T, fan, ring } = K; M.ink(C.crimson, SURF.plain, 0.03); fan(x, y, R, z, 1, 20, false); M.ink(C.gold, SURF.plain, 0.03); ring(x, y, R, R * 1.12, z + 0.02, 1, 20, false); const zz = z + 0.05, N = [0, 0, 1];
  for (const a of [Math.PI / 2 - 0.62, Math.PI / 2 + 0.62]) { const P = (u, v) => [x + (u * Math.cos(a) - v * Math.sin(a)) * R, y + (u * Math.sin(a) + v * Math.cos(a)) * R, zz], e = a > Math.PI / 2 ? 1 : -1; Q(P(-0.88, -0.035), P(0.7, -0.035), P(0.7, 0.035), P(-0.88, 0.035), N); T(P(0.66, -0.07), P(0.92, 0), P(0.66, 0.07), N); Q(P(0.36, 0), P(0.64, 0), P(0.7, e * 0.26), P(0.3, e * 0.26), N); T(P(0.44, 0), P(0.56, 0), P(0.5, -e * 0.2), N); }
  M.ink(C.white, SURF.plain, 0.03); const h = (u, v) => [x + u * R, y + v * R, zz + 0.05]; Q(h(-0.3, -0.32), h(0.3, -0.32), h(0.32, 0.08), h(-0.32, 0.08), N); for (let i = 0; i < 6; i++) { const a = Math.PI * i / 6, b = Math.PI * (i + 1) / 6; T(h(0, 0.08), h(0.32 * Math.cos(a), 0.08 + 0.34 * Math.sin(a)), h(0.32 * Math.cos(b), 0.08 + 0.34 * Math.sin(b)), N); }
  M.ink(C.deep, SURF.plain, 0.02); const k = (u, v) => [x + u * R, y + v * R, zz + 0.09]; Q(k(-0.24, 0.0), k(0.24, 0.0), k(0.24, 0.08), k(-0.24, 0.08), N); Q(k(-0.035, -0.32), k(0.035, -0.32), k(0.035, 0), k(-0.035, 0), N);
}
/* the middle of the north range: a gatehouse standing forward, and the flag tower behind it */
function gatehouse(K) {
  const { M, B, Q, fine } = K, hw = 9.5, pr = 2.6, top = 15.6, D = DRILL.D;
  M.ink(C.dark, SURF.ruin, 0.06); B(-hw, hw, -1, top, -D, pr, 0.8, 3); K.solid(-hw, hw, -1, top, -D, pr);
  for (const e of [-1, 1]) { M.ink(C.trim2, SURF.slab, 0.06); B(e * hw - 0.75, e * hw + 0.75, -0.5, top + 0.6, pr - 0.8, pr + 0.55, 0.85, 2); K.solid(e * hw - 0.75, e * hw + 0.75, -0.5, top + 0.6, pr - 0.8, pr + 0.55); M.ink(C.trim, SURF.plain, 0.05); K.pyr(e * hw, top + 0.6, pr - 0.12, 0.72, 2.6); }
  M.ink(C.trim2, SURF.plain, 0.05); B(-hw, hw, 7.9, 8.2, pr, pr + 0.3, 1, 0); B(-hw, hw, top - 0.35, top, pr, pr + 0.35, 1, 0);
  K.in(0, 0, pr, 0, () => {
    /* the great door up two steps, under a pointed head; a window either side of it; the long hall's three windows over it */
    for (let k = 0; k < 2; k++) { M.ink(k ? C.flag[0] : C.trim2, SURF.slab, 0.05); B(-4 - (1 - k) * 0.5, 4 + (1 - k) * 0.5, -0.4, 0.18 * (k + 1), 0, 1.6 + (1 - k) * 0.5, 1, 2); K.floor(-4 - (1 - k) * 0.5, 4 + (1 - k) * 0.5, 0, 1.6 + (1 - k) * 0.5, 0.18 * (k + 1)); }
    M.ink(C.trim, SURF.slab, 0.05); K.lancet(0, 0.36, 6.6, 7.2, 0.04, 8); K.door(0, 0.36, 4.4, 5.9, { head: 'point' });
    for (const e of [-1, 1]) { K.win(e * 6.2, 2.4, 1.2, 2.8, { head: 'point', lit: true }); if (fine) { M.ink(C.iron, SURF.plain, 0.02); B(e * 3.9 - 0.05, e * 3.9 + 0.05, 4.2, 4.3, 0, 0.8); K.lantern(e * 3.9, 3.5, 0.7, 1.3); } }
    for (const x of [-4.8, 0, 4.8]) K.win(x, 9.2, 2.3, 4.7, { head: 'point', bars: 2, lit: true });
    if (fine) for (const x of [-2.4, 2.4]) { M.ink(C.gold, SURF.plain, 0.03); B(x - 0.75, x + 0.75, 14.2, 14.28, 0.1, 0.5); M.ink(C.crimson, SURF.cloth, 0.05).cloth([x - 0.65, 14.2, 0.36], [x + 0.65, 14.2, 0.36], [x + 0.65, 9.0, 0.36], [x - 0.65, 9.0, 0.36], 0.4); M.ink(C.gold, SURF.cloth, 0.05).cloth([x - 0.65, 9.35, 0.37], [x + 0.65, 9.35, 0.37], [x + 0.65, 9.0, 0.37], [x - 0.65, 9.0, 0.37], 0.4); }
  });
  K.gable(-hw, hw, -D, pr, top, 8, 'z', C.slate, C.dark, 0.2); K.crow(0, hw, top, 8, pr - 0.25, 0.6, 7); K.crow(0, hw, top, 8, -D + 0.25, 0.6, 7);
  sign(K, 0, top + 3.2, pr + 0.1, 2.15);
  /* the flag tower */
  const tx = 4.6, z0 = -11.6, z1 = -2.4, h = 33; M.ink(C.dark2, SURF.ruin, 0.06); B(-tx, tx, top, h, z0, z1, 0.95, 3); K.solid(-tx, tx, top, h - 0.4, z0, z1);
  for (const e of [-1, 1]) for (const z of [z0, z1]) { M.ink(C.dark, SURF.ruin, 0.06); B(e * tx - 0.6, e * tx + 0.6, top, h - 2.4, z - 0.6, z + 0.6, 1, 2); K.solid(e * tx - 0.6, e * tx + 0.6, top, h - 2.4, z - 0.6, z + 0.6); }
  const face = (x, z, a) => K.in(x, 0, z, a, () => { for (const u of [-1.7, 1.7]) K.win(u, 26, 1.5, 4, { head: 'point', lit: false, bars: 1 }); if (fine) { M.ink(C.trim2, SURF.plain, 0.05); B(-tx + 0.6, tx - 0.6, 24.6, 24.9, 0, 0.2, 1, 0); M.ink(C.dark, SURF.ruin, 0.06); for (let i = 0; i < 7; i++) { const u = -3.9 + i * 1.3; B(u - 0.25, u + 0.25, h - 1.1, h - 0.4, 0, 0.5, 0.7, 1); } } });
  face(0, z1, 0); face(0, z0, Math.PI); face(tx, (z0 + z1) / 2, Math.PI / 2); face(-tx, (z0 + z1) / 2, -Math.PI / 2);
  M.ink(C.dark, SURF.ruin, 0.06); B(-tx - 0.6, tx + 0.6, h - 0.45, h, z0 - 0.6, z1 + 0.6, 0.7, 0); K.solid(-tx - 0.6, tx + 0.6, h - 0.45, h - 0.05, z0 - 0.6, z1 + 0.6); K.crenel(-tx - 0.6, tx + 0.6, z0 - 0.6, z1 + 0.6, h); K.flag(0, h, (z0 + z1) / 2, 9, 5.4, 3.1); void Q;
}

export function barracks(M, zone, fine, make) {
  const K = make(M, zone, fine), P = DRILL, x = P.hx, D = P.D, e = P.end;
  K.at(P.x, P.y, P.z, 0);
  K.in(0, 0, P.n, 0, () => { range(K, -x, -9.5, D, 11); range(K, 9.5, x, D, 12); gatehouse(K); });
  K.in(-x, 0, 0, Math.PI / 2, () => range(K, -18, -P.n, e, 13)); K.in(x, 0, 0, -Math.PI / 2, () => range(K, P.n, 18, e, 14));
  for (const s of [-1, 1]) { const a = s < 0 ? -x - e - 0.3 : x, b = s < 0 ? -x : x + e + 0.3; endTower(K, a, b, P.n - D - 0.3, P.n, 17, 20 + s); endTower(K, a, b, 18, P.s, 17, 24 + s); }
}

/* ---------------- the drill ground and what stands on it ---------------- */
export function drill(K, lamps) {
  const { M, B, Q } = K, P = DRILL; K.at(P.x, P.y, P.z, 0); const y = 0.02, up = (x0, x1, z0, z1, dy = 0) => Q([x0, y + dy, z1], [x1, y + dy, z1], [x1, y + dy, z0], [x0, y + dy, z0], [0, 1, 0]);
  const x = P.hx - 0.3, z0 = P.n + 0.3, z1 = P.s - 0.4, m = 3.2;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { M.ink(C.gravel[(i + j) % 2], SURF.plaster, 0.05); const w = 2 * (x - m) / 8, d = (z1 - z0 - 2 * m) / 5; up(-x + m + i * w, -x + m + (i + 1) * w, z0 + m + j * d, z0 + m + (j + 1) * d); }
  for (const [a, b, c, d] of [[-x, x, z0, z0 + m], [-x, x, z1 - m, z1], [-x, -x + m, z0 + m, z1 - m], [x - m, x, z0 + m, z1 - m]]) { M.ink(C.flag[0], SURF.slab, 0.05); up(a, b, c, d); }
  /* the lines let into it: a border, the way from the gate to the great door, four ranks either side */
  M.ink(C.trim, SURF.plain, 0.05); for (const e of [-1, 1]) { up(e * 5 - 0.14, e * 5 + 0.14, z0 + m, z1 - m, 0.015); for (let k = 0; k < 4; k++) { const z = -14 + k * 9; up(e < 0 ? -37 : 9, e < 0 ? -9 : 37, z - 0.12, z + 0.12, 0.015); } up(e * (x - m) - 0.18, e * (x - m) + 0.18, z0 + m, z1 - m, 0.015); }
  up(-x + m, x - m, z0 + m - 0.18, z0 + m + 0.18, 0.018); up(-x + m, x - m, z1 - m - 0.18, z1 - m + 0.18, 0.018);
  /* the flagstaff */
  for (let k = 0; k < 3; k++) { const r = 3 - k * 0.7, h = 0.3 * (k + 1); M.ink(k % 2 ? C.dark : C.trim2, SURF.slab, 0.05); M.drum(0, 0, -6, r, r, h, 12, true, 0.8); if (K.zone) { const f = K.floor(-r, r, -6 - r, -6 + r, h, false, (a, b) => a * a + (b + 6) * (b + 6) < r * r); void f; } }
  M.ink(C.dark, SURF.slab, 0.05); B(-0.7, 0.7, 0.9, 2.5, -6.7, -5.3, 0.85, 2); M.ink(C.trim, SURF.plain, 0.05); B(-0.85, 0.85, 2.5, 2.75, -6.85, -5.15, 1, 0); K.solid(-0.85, 0.85, 0, 2.75, -6.85, -5.15); K.floor(-0.85, 0.85, -6.85, -5.15, 2.75); K.flag(0, 2.75, -6, 17, 6.6, 3.9);
  /* pells: two ranks of posts bound with straw, each with an arm and a shield nailed to it */
  for (let i = 0; i < 6; i++) for (const z of [8.5, 13]) { const px = -35 + i * 4.6; M.ink(i % 2 ? C.wood : C.wood2, SURF.wood, 0.1); M.drum(px, 0, z, 0.17, 0.15, 2.1, 6, true); M.ink(C.straw, SURF.thatch, 0.1); M.drum(px, 0.75, z, 0.27, 0.25, 0.85, 7, true); M.ink(C.iron, SURF.plain, 0.03); M.drum(px, 1.05, z, 0.285, 0.285, 0.07, 7, false); M.ink(C.wood2, SURF.wood, 0.1); B(px - 0.62, px + 0.62, 1.72, 1.82, z - 0.05, z + 0.05); K.circle(px, z, 0.26, 0, 2.1); if ((i + (z > 10 ? 1 : 0)) % 3 === 0) { M.ink(C.crimson, SURF.wood, 0.05); K.fan(px + 0.42, 1.55, 0.34, z + 0.09, 1, 10, false); M.ink(C.iron, SURF.plain, 0.03); K.ring(px + 0.42, 1.55, 0.3, 0.37, z + 0.11, 1, 10, false); K.fan(px + 0.42, 1.55, 0.09, z + 0.12, 1, 6, false); } }
  /* the butts: four straw rounds on trestles before a bank of timber and turf */
  M.ink(C.wood2, SURF.wood, 0.12); for (let k = 0; k < 9; k++) B(39.2, 39.6, k * 0.32, k * 0.32 + 0.3, -13, 7, 1, 0); for (let k = 0; k < 6; k++) { B(39.6, 39.9, 0, 3.1, -13 + k * 4 - 0.15, -13 + k * 4 + 0.15); } K.solid(39.2, 39.9, 0, 2.9, -13.1, 7.1); K.floor(39.1, 39.9, -13.1, 7.1, 2.88);
  for (let k = 0; k < 4; k++) K.in(38.2, 0, -10.5 + k * 5, -Math.PI / 2, () => { M.ink(C.wood, SURF.wood, 0.1); for (const e of [-1, 1]) { B(e * 0.65 - 0.06, e * 0.65 + 0.06, 0, 2.3, -0.16, -0.04); } B(-0.75, 0.75, 0.55, 0.67, -0.16, -0.04); M.ink(C.straw, SURF.thatch, 0.1); K.fan(0, 1.4, 0.82, 0.2, 1, 16, false); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, b = (i + 1) / 16 * 6.2832; Q([Math.cos(a) * 0.82, 1.4 + Math.sin(a) * 0.82, -0.05], [Math.cos(b) * 0.82, 1.4 + Math.sin(b) * 0.82, -0.05], [Math.cos(b) * 0.82, 1.4 + Math.sin(b) * 0.82, 0.2], [Math.cos(a) * 0.82, 1.4 + Math.sin(a) * 0.82, 0.2], [Math.cos(a), Math.sin(a), 0]); } M.ink(C.white, SURF.plain, 0.04); K.ring(0, 1.4, 0.42, 0.58, 0.215, 1, 16, false); M.ink(C.crimson, SURF.plain, 0.04); K.fan(0, 1.4, 0.2, 0.22, 1, 10, false); K.solid(-0.82, 0.82, 0, 2.2, -0.16, 0.2); });
  /* weapon racks along the arcade: spears and shields */
  for (const [rx, rz, a] of [[-22, P.n + 4.2, 0], [22, P.n + 4.2, 0], [-32, P.n + 4.2, 0], [32, P.n + 4.2, 0]]) K.in(rx, 0, rz, a, () => { M.ink(C.wood2, SURF.wood, 0.1); for (const e of [-1, 1]) { B(e * 2 - 0.08, e * 2 + 0.08, 0, 1.7, -0.08, 0.08); B(e * 2 - 0.07, e * 2 + 0.07, 0, 0.12, -0.5, 0.5); } for (const h of [0.5, 1.45]) B(-2, 2, h, h + 0.1, -0.05, 0.05); for (let i = 0; i < 8; i++) { const u = -1.65 + i * 0.47; M.ink(C.wood, SURF.wood, 0.1); B(u - 0.025, u + 0.025, 0.02, 2.35, 0.07, 0.12); M.ink(0x9aa0a6, SURF.plain, 0.05); M.drum(u, 2.35, 0.095, 0.07, 0, 0.38, 4, false); } for (let i = 0; i < 3; i++) { M.ink(i % 2 ? C.gold : C.crimson, SURF.wood, 0.05); K.fan(-1.2 + i * 1.2, 0.95, 0.38, 0.16, 1, 10, false); M.ink(C.iron, SURF.plain, 0.03); K.ring(-1.2 + i * 1.2, 0.95, 0.34, 0.41, 0.17, 1, 10, false); } K.solid(-2.1, 2.1, 0, 2.3, -0.2, 0.2); });
  /* the ring they spar in: rails on eight posts, open to the north, sand inside; bales, casks and a handcart by it */
  { const cx = 21, cz = 8, R = 6.2, n = 12, at = (r, t) => [cx + r * Math.sin(t), cz + r * Math.cos(t)]; M.ink(0xb39c6c, SURF.plaster, 0.05); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, p = at(R, a), q = at(R, b); K.T([cx, 0.045, cz], [p[0], 0.045, p[1]], [q[0], 0.045, q[1]], [0, 1, 0]); }
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + 0.26, b = a + 6.2832 / n, p = at(R, a), q = at(R, b); M.ink(C.wood2, SURF.wood, 0.1); B(p[0] - 0.11, p[0] + 0.11, -0.2, 1.35, p[1] - 0.11, p[1] + 0.11, 0.85); K.circle(p[0], p[1], 0.14, 0, 1.35); if (i === 5) continue; M.ink(C.wood, SURF.wood, 0.1); for (const h of [0.6, 1.15]) K.tube([p[0], h, p[1]], [q[0], h, q[1]], 0.065, 0.065, 5); if (K.zone) { const [ax, az] = K.w(...p), [bx, bz] = K.w(...q); K.zone.wall(ax, az, bx, bz, 0.16, P.y, P.y + 1.22); } }
    const bale = (x, y, z, a) => K.in(x, y, z, a, () => { M.ink(C.straw, SURF.thatch, 0.14); B(-0.62, 0.62, 0, 0.5, -0.36, 0.36, 0.8, 2); M.ink(C.wood2, SURF.plain, 0.05); for (const u of [-0.3, 0.3]) B(u - 0.02, u + 0.02, 0, 0.51, -0.37, 0.37); K.solid(-0.62, 0.62, 0, 0.5, -0.36, 0.36); K.floor(-0.62, 0.62, -0.36, 0.36, 0.5); }); for (const [x, y, z, a] of [[30.2, 0, 7.2, 0.1], [30.3, 0, 8.2, 0], [30.2, 0.5, 7.7, 0.2], [31.6, 0, 7.6, 1.4], [-37.6, 0, -8, 1.5], [-37.5, 0, -6.4, 1.62], [-37.5, 0.5, -7.2, 1.5]]) bale(x, y, z, a);
    for (const [x, z] of [[31.2, 11.2], [32.1, 11.7], [31.5, 12.3]]) { M.ink(C.wood, SURF.wood, 0.1); M.drum(x, 0, z, 0.32, 0.4, 0.45, 9, false).drum(x, 0.45, z, 0.4, 0.32, 0.45, 9, true, 1); M.ink(C.iron, SURF.plain, 0.03); for (const h of [0.14, 0.68]) M.drum(x, h, z, 0.385, 0.385, 0.06, 9, false, 1); K.circle(x, z, 0.4, 0, 0.9); K.floor(x - 0.32, x + 0.32, z - 0.32, z + 0.32, 0.9); }
    K.in(-27, 0, -13, 0.5, () => { M.ink(C.wood, SURF.wood, 0.1); B(-1.3, 1.3, 0.72, 0.82, -0.7, 0.7); for (const s of [-1, 1]) { B(-1.3, 1.3, 0.82, 1.25, s * 0.7 - 0.04, s * 0.7 + 0.04); K.tube([1.3, 0.78, s * 0.55], [2.9, 0.62, s * 0.4], 0.05, 0.045, 5); for (const d of [-1, 1]) { K.ring(-0.2, 0.62, 0.5, 0.62, s * 0.86 + d * 0.04, d, 14, false); } M.ink(C.wood2, SURF.wood, 0.1); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; K.tube([-0.2 - Math.cos(a) * 0.55, 0.62 - Math.sin(a) * 0.55, s * 0.86], [-0.2 + Math.cos(a) * 0.55, 0.62 + Math.sin(a) * 0.55, s * 0.86], 0.03, 0.03, 4); } M.ink(C.wood, SURF.wood, 0.1); } B(-1.3, -1.22, 0.82, 1.25, -0.7, 0.7); B(1.0, 1.1, 0, 0.72, -0.05, 0.05); M.ink(C.dark2, SURF.wood, 0.1); B(-0.9, 0.2, 0.82, 1.35, -0.5, 0.45); K.solid(-1.3, 1.3, 0, 1.15, -0.9, 0.9); K.solid(-0.9, 0.2, 0.82, 1.35, -0.5, 0.45); K.floor(-1.3, 1.3, -0.74, 0.74, (a, b) => (a > -0.9 && a < 0.2 && b > -0.5 && b < 0.45 ? 1.35 : 0.82)); }); }
  /* a well under an iron arch, a trough */
  { const wx = 33, wz = 18; M.ink(C.dark, SURF.ruin, 0.07); M.drum(wx, 0, wz, 1.25, 1.2, 0.95, 12, false); M.ink(C.trim2, SURF.plain, 0.05); K.in(wx, 0.95, wz, 0, () => { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, b = (i + 1) / 12 * 6.2832, p = (r, t, h) => [r * Math.cos(t), h, r * Math.sin(t)]; Q(p(0.85, a, 0.12), p(1.35, a, 0.12), p(1.35, b, 0.12), p(0.85, b, 0.12), [0, 1, 0]); Q(p(1.35, a, 0), p(1.35, b, 0), p(1.35, b, 0.12), p(1.35, a, 0.12), [Math.cos(a), 0, Math.sin(a)]); } }); M.ink(0x0c0f12, SURF.plain, 0); M.drum(wx, 0.78, wz, 1.0, 1.0, 0.02, 12, true); K.circle(wx, wz, 1.35, 0, 1.07); K.floor(wx - 1.3, wx + 1.3, wz - 1.3, wz + 1.3, (a, b) => ((a - wx) ** 2 + (b - wz) ** 2 < 0.72 ? 0.8 : 1.07), false, (a, b) => (a - wx) ** 2 + (b - wz) ** 2 < 1.8);
    M.ink(C.iron, SURF.plain, 0.03); for (const e of [-1, 1]) B(wx + e * 1.1 - 0.06, wx + e * 1.1 + 0.06, 1, 2.9, wz - 0.06, wz + 0.06); B(wx - 1.2, wx + 1.2, 2.85, 2.97, wz - 0.06, wz + 0.06); M.ink(C.wood2, SURF.wood, 0.1); M.log(wx, 2.4, wz, 0.14, 0.95, 7); B(wx - 0.2, wx + 0.2, 1.3, 1.7, wz - 0.2, wz + 0.2);
    M.ink(C.dark2, SURF.ruin, 0.06); B(20, 26, 0, 0.75, 21.4, 22.6, 0.85, 2); K.solid(20, 26, 0, 0.75, 21.4, 22.6); K.floor(20, 26, 21.4, 22.6, 0.75); M.ink(0x2c3f48, SURF.plain, 0.03); Q([20.2, 0.76, 22.4], [25.8, 0.76, 22.4], [25.8, 0.76, 21.6], [20.2, 0.76, 21.6], [0, 1, 0]); }
  /* the railing on the street, and its gate: two great piers with lamps, the leaves standing open */
  const z = P.s - 0.3, posts = []; for (const e of [-1, 1]) {
    M.ink(C.dark, SURF.ruin, 0.06); const a = Math.min(e * 5.2, e * x), b = Math.max(e * 5.2, e * x); B(a, b, -0.4, 0.8, z - 0.3, z + 0.3, 0.85, 2); M.ink(C.trim2, SURF.plain, 0.05); B(a, b, 0.8, 0.95, z - 0.38, z + 0.38, 1, 0); K.solid(a, b, -0.4, 2.7, z - 0.3, z + 0.3); K.floor(a, b, z - 0.35, z + 0.35, 2.7);
    M.ink(C.iron, SURF.plain, 0.03); B(a, b, 2.45, 2.53, z - 0.04, z + 0.04); B(a, b, 1.15, 1.22, z - 0.04, z + 0.04); for (let u = 5.8; u < x - 0.4; u += 0.5) M.drum(e * u, 0.95, z, 0.035, 0.012, 1.85, 4, false);
    for (let u = 12; u < x - 2; u += 7) posts.push(e * u);
    M.ink(C.trim2, SURF.slab, 0.05); B(e * 5.9 - 1, e * 5.9 + 1, -0.4, 5.2, z - 1, z + 1, 0.8, 2); M.ink(C.trim, SURF.plain, 0.05); B(e * 5.9 - 1.25, e * 5.9 + 1.25, 5.2, 5.6, z - 1.25, z + 1.25, 1, 0); B(e * 5.9 - 1.12, e * 5.9 + 1.12, 0, 0.7, z - 1.12, z + 1.12, 1, 0); K.solid(e * 5.9 - 1.1, e * 5.9 + 1.1, -0.4, 5.6, z - 1.1, z + 1.1); K.floor(e * 5.9 - 1.25, e * 5.9 + 1.25, z - 1.25, z + 1.25, 5.6);
    K.lantern(e * 5.9, 6.0, z, 2.2); M.ink(C.iron, SURF.plain, 0.03); M.drum(e * 5.9, 5.6, z, 0.4, 0.2, 0.4, 6, false); { const [lx, lz] = K.w(e * 5.9, z); lamps.push({ x: lx, y: P.y + 6.6, z: lz, big: true }); }
    K.in(e * 4.85, 0, z - 0.2, e * 1.25, () => { const s = -e; M.ink(C.iron, SURF.plain, 0.03); const g = (u, v, h0, h1) => B(Math.min(s * u, s * v), Math.max(s * u, s * v), h0, h1, -0.05, 0.05); g(0, 4.4, 0.15, 0.28); g(0, 4.4, 1.5, 1.6); g(0, 4.4, 3.2, 3.3); for (let u = 0.05; u < 4.45; u += 0.4) g(u - 0.03, u + 0.03, 0.15, 3.3 + 0.7 * (1 - u / 4.4)); g(0, 4.4, 0.28, 0.9); M.ink(C.gold, SURF.plain, 0.03); K.fan(s * 2.2, 2.4, 0.42, 0.07, 1, 10, false); K.fan(s * 2.2, 2.4, 0.42, -0.07, -1, 10, false); K.solid(Math.min(0, s * 4.4), Math.max(0, s * 4.4), 0, 3.4, -0.1, 0.1); });
  }
  for (const u of posts) { M.ink(C.dark2, SURF.ruin, 0.06); B(u - 0.45, u + 0.45, -0.3, 3, z - 0.45, z + 0.45, 0.85, 2); M.ink(C.trim2, SURF.plain, 0.05); K.pyr(u, 3, z, 0.56, 0.6); K.solid(u - 0.45, u + 0.45, -0.3, 3.2, z - 0.45, z + 0.45); K.floor(u - 0.5, u + 0.5, z - 0.5, z + 0.5, 3.25); }
}

/* ---------------- stores and stables ---------------- */
export const STORES = { n: 6, x0: 133, pitch: 15, z: -229, w: 11.6, d: 18 };   /* gable to the street at z = -228 + 1; the ground falls 2 m under each */
export const STABLES = { x0: 112, x1: 188, rows: [{ z: -405, face: -1 }, { z: -421, face: 1 }], D: 9 };
/* a storehouse: a tall gabled shed of dark stone, one cart door, a hoist in the gable */
export function store(K, w, d, id) {
  const { M, B, fine } = K, h = w / 2, e = 7.4, r = 6.2;
  M.ink(id % 2 ? C.dark : C.dark2, SURF.ruin, 0.06); B(-h, h, -4, e, -d, 0, 0.8, 3); K.solid(-h, h, -4, e, -d, 0); K.gable(-h, h, -d, 0, e, r, 'z', C.slate, C.dark, 0.35); K.crow(0, h, e, r, -0.3, 0.6, 5); K.crow(0, h, e, r, -d + 0.3, 0.6, 5);
  M.ink(C.trim2, SURF.plain, 0.05); B(-h, h, e - 0.2, e + 0.05, 0, 0.16, 1, 0);
  K.door(0, 0.05, 3.6, 4.3, { head: 'point', hex: id % 3 ? C.oak : C.oak2 }); for (const s of [-1, 1]) K.win(s * 4, 2.2, 0.8, 1.3, { lit: false }); for (const s of [-1, 1]) K.win(s * 3, 5.2, 0.9, 1.4, { lit: roll(id, s + 2) < 0.3 }); K.door(0, 7.6, 1.6, 2.3); K.win(0, 11.0, 0.7, 1.0, { lit: false, sill: false });
  if (fine) { M.ink(C.wood2, SURF.wood, 0.08); B(-0.13, 0.13, 10.4, 10.7, -0.2, 1.7); K.solid(-0.13, 0.13, 10.4, 10.7, -0.2, 1.7); M.ink(C.iron, SURF.plain, 0.03); B(-0.025, 0.025, 7.4, 10.4, 1.45, 1.5); B(-0.2, 0.2, 7.2, 7.4, 1.38, 1.58); }
  for (const [x, a] of [[h, Math.PI / 2], [-h, -Math.PI / 2]]) K.in(x, 0, -d / 2, a, () => { for (const u of [-6, 0, 6]) { K.win(u, 3.6, 0.8, 1.6, { lit: false }); } if (fine) for (const u of [-9 + 0.6, -3, 3, 9 - 0.6]) { M.ink(C.dark, SURF.ruin, 0.06); B(u - 0.5, u + 0.5, -4, 5.6, 0, 0.7, 0.8, 2); K.solid(u - 0.5, u + 0.5, -4, 5.6, 0, 0.7); } });
}
/* a stable: a long low range, a stall door in every bay under a hayloft, a louvred turret in the middle of its ridge */
export function stable(K, len, D, id) {
  const { M, B, fine } = K, n = Math.round(len / 3.8), b = len / n, e = 4.9, r = 4.6;
  M.ink(C.dark2, SURF.ruin, 0.06); B(-len / 2, len / 2, -4, e, -D, 0, 0.8, 3); K.solid(-len / 2, len / 2, -4, e, -D, 0); K.gable(-len / 2, len / 2, -D, 0, e, r, 'x', C.slate, C.dark, 0.8);
  for (const s of [-1, 1]) K.in(s * len / 2, 0, -D / 2, s * Math.PI / 2, () => { K.crow(0, D / 2, e, r, -0.3, 0.6, 5); K.win(0, e + 0.8, 1.1, 1.8, { head: 'point', lit: false }); });
  for (let i = 0; i < n; i++) { const x = (i + 0.5) * b - len / 2; if (i % 6 === 3) K.door(x, 0.02, 2.5, 3.4, { head: 'point' }); else { K.door(x, 0.02, 1.35, 2.5, { hex: roll(id, i) < 0.5 ? C.oak : C.wood2 }); if (fine) { M.ink(C.deep, SURF.plain, 0.02); K.Q([x - 0.62, 1.35, 0.16], [x + 0.62, 1.35, 0.16], [x + 0.62, 2.42, 0.16], [x - 0.62, 2.42, 0.16], [0, 0, 1]); } }
    if (fine) { M.ink(C.wood2, SURF.wood, 0.1); B(x + b / 2 - 0.12, x + b / 2 + 0.12, 2.9, 4.6, 0, 0.5, 0.8); if (i % 4 === 1) K.win(x, 3.35, 1.0, 0.95, { lit: roll(id, i, 2) < 0.3, sill: false }); if (i % 6 === 0) K.lantern(x + b / 2, 2.3, 0.35, 0.9); } }
  K.in(0, 0, -D, Math.PI, () => { for (let i = 0; i < n; i += 2) K.win((i + 0.5) * b - len / 2, 2.4, 0.8, 0.9, { lit: false, sill: false }); });
  { const y = e + r - 0.9; M.ink(C.wood2, SURF.wood, 0.08); B(-1.3, 1.3, y, y + 2.6, -D / 2 - 1.3, -D / 2 + 1.3, 0.9, 3); K.solid(-1.3, 1.3, y, y + 2.6, -D / 2 - 1.3, -D / 2 + 1.3); K.hip(-1.3, 1.3, -D / 2 - 1.3, -D / 2 + 1.3, y + 2.6, 2.2, C.slate2, 0.35); if (fine) { M.ink(C.deep, SURF.plain, 0.03); for (const z of [-D / 2 - 1.32, -D / 2 + 1.32]) for (let k = 0; k < 5; k++) B(-0.9, 0.9, y + 0.9 + k * 0.3, y + 1.05 + k * 0.3, z - 0.03, z + 0.03); M.ink(C.iron, SURF.plain, 0.03); B(-0.03, 0.03, y + 4.7, y + 6, -D / 2 - 0.03, -D / 2 + 0.03); B(-0.6, 0.6, y + 5.5, y + 5.58, -D / 2 - 0.03, -D / 2 + 0.03); } }
}
export function sheds(M, zone, fine, make, groundAt) {
  const K = make(M, zone, fine), S = STORES;
  for (let i = 0; i < S.n; i++) { const x = S.x0 + 6 + i * S.pitch; K.at(x, groundAt(x, S.z) + 0.1, S.z, Math.PI); store(K, S.w, S.d, i); }
  STABLES.rows.forEach((r, i) => { const x = (STABLES.x0 + STABLES.x1) / 2; K.at(x, groundAt(x, r.z) + 0.08, r.z, r.face > 0 ? 0 : Math.PI); stable(K, STABLES.x1 - STABLES.x0, STABLES.D, 40 + i); });
}
