/* Ironhaven, piece 6: Low Town's paving (Session 3546): setts in the streets between two bands of flags, setts in the
   lanes, flags in the alleys and the market place. One mesh, laid a hand over the land (the city's ground is an even
   slope, so a strip of paving lies on it exactly); it casts no shadow. Where two ways cross, the one of the higher
   class lies a few millimetres over the other, so no two are in one plane. The Market Hall's floor and the inn's
   yard are their own modules' */
import { Mesher, SURF } from './kit.js';
import { cityY } from './ironhaven.js';
import { PAVED, MARKET, wallZ } from './ironhaven-lowtown-plan.js';
import { C, faces } from './ironhaven-lowtown-draw.js';

/* how far over the land each lies: alleys lowest, then the lanes, the east-west streets, the two main streets, the market place */
export const LIFT = { alley: 0.06, 'under-wall-w': 0.07, 'under-wall-e': 0.07, lane: 0.078, street: 0.086, 'main-w': 0.094, 'main-e': 0.094, 'market-way': 0.1, 'market-east': 0.1, market: 0.104 };
const liftOf = (p) => LIFT[p.id] || LIFT[p.kind];

export function* paving() {
  const M = new Mesher(35461), { Q } = faces(M), up = [0, 1, 0]; M.at(0, 0, 0, 0);
  /* under all of it, cobbles from wall to wall: the yards and courts between the rows, so no block has a field in it */
  /* (the strip nearest the King's Way stops at z -188.4: its lane turns out to |x| = 35.5 there, on its own paving) */
  const col = (i) => (i ? 35.5 + 151.95 * (i - 1) / 19 : 29.95);
  for (const s of [-1, 1]) for (let i = 0; i < 20; i++) for (let j = 0; j < 14; j++) { if (!j && !(i & 3)) yield; const xa = s * col(i), xb = s * col(i + 1), end = i ? -198 : -188.4, Z = (x, k) => { const a = wallZ(x) - 2.7; return a + (end - a) * k / 14; }, V = (x, k) => { const z = Z(x, k); return [x, cityY(x, z) + 0.042, z]; };
    M.ink(C.yard[(i * 5 + j * 3 + (i * j) % 4) % 3], SURF.stone, 0.12); Q(V(xa, j), V(xb, j), V(xb, j + 1), V(xa, j + 1), up); }
  for (const p of PAVED) { yield;
    const P = p.pts, hw = p.wide / 2, lift = liftOf(p), N = P.length;
    /* at each point of the line, the way across it: mitred where the line bends */
    const dir = (i) => { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const across = P.map((q, i) => { const d0 = dir(Math.max(0, i - 1)), d1 = dir(Math.min(N - 2, i)), nx = -(d0[1] + d1[1]), nz = d0[0] + d1[0], l = Math.hypot(nx, nz) || 1, k = 1 / Math.max(0.5, (nx / l) * -d1[1] + (nz / l) * d1[0]); return [nx / l * k, nz / l * k]; });
    /* the bands across it, from the left edge to the right, as shares of the half width: [from, to, colour, surface] */
    const f = Math.min(0.42, 1.15 / hw), g = 0.32 / hw;
    const bands = p.kind === 'street' ? [[-1, -1 + f, 'flag'], [-1 + f, -g, 'sett'], [-g, g, 'gutter'], [g, 1 - f, 'sett'], [1 - f, 1, 'flag']]
      : p.kind === 'lane' ? [[-1, -g, 'sett'], [-g, g, 'gutter'], [g, 1, 'sett']] : p.wide > 4 ? [[-1, 0, 'flag'], [0, 1, 'flag']] : [[-1, 1, 'flag']];
    let row = 0;
    for (let i = 0; i < N - 1; i++) {
      const a = P[i], b = P[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(len / 4.5));
      const at = (t, o) => { const x = a[0] + (b[0] - a[0]) * t + (across[i][0] + (across[i + 1][0] - across[i][0]) * t) * o * hw, z = a[1] + (b[1] - a[1]) * t + (across[i][1] + (across[i + 1][1] - across[i][1]) * t) * o * hw; return [x, cityY(x, z) + lift, z]; };
      for (let k = 0; k < n; k++, row++) for (const [o0, o1, what] of bands) {
        if (what === 'gutter') M.ink(C.gutter, SURF.stone, 0.05); else if (what === 'sett') M.ink(C.sett[row % 3], SURF.stone, 0.07); else M.ink(C.flag[(row + (o0 < 0 ? 0 : 1)) % 3], SURF.slab, 0.06);
        Q(at(k / n, o0), at(k / n, o1), at((k + 1) / n, o1), at((k + 1) / n, o0), up);
      }
    }
  }
  /* the market place: flags in a chequer of two greys, a border of setts, and a cross of darker flags through its middle */
  { const { x0, x1, z0, z1 } = MARKET, L = LIFT.market, nx = Math.round((x1 - x0) / 4), nz = Math.round((z1 - z0) / 4), dx = (x1 - x0) / nx, dz = (z1 - z0) / nz;
    const V = (x, z) => [x, cityY(x, z) + L, z];
    yield; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const edge = i === 0 || j === 0 || i === nx - 1 || j === nz - 1, cross = i === Math.floor(nx / 2) || j === Math.floor(nz / 2);
      if (edge) M.ink(C.sett[(i + j) % 3], SURF.stone, 0.07); else M.ink(cross ? C.flag[1] : C.flag[(i + j) % 2 ? 0 : 2], SURF.slab, cross ? 0.03 : 0.08);
      Q(V(x0 + i * dx, z0 + j * dz), V(x0 + (i + 1) * dx, z0 + j * dz), V(x0 + (i + 1) * dx, z0 + (j + 1) * dz), V(x0 + i * dx, z0 + (j + 1) * dz), up, 1, 1, 1, 1);
    }
  }
  yield; const m = yield* M.meshSteps('ironhaven:lowtown:paving'); m.castShadow = false; return m;
}
