/* Ironhaven, piece 10: the greens under the wall (Session 3555; the skyline's row, `ironhaven-skyline.js`, builds them).
   Low Town is a square block of streets inside a wall that is not square, and left two triangles of grass, up to 45 m
   wide, between its last houses and the wall. The west one works: a rope walk 58 m long lies along the wall, with its
   hemp and its tar at the low end, and a yard for pigs above it. The east one feeds and washes: kitchen gardens in beds,
   an orchard, a wash house, and the drying green with its linen out. Nobody is at any of it.
   And one thing in a street: a conduit, where Low Town's west street ended on a blank gable.
   Plainly made, and one finish: the big things (`main`) are always drawn, the small ones (`small`) within `SEEN` of
   where the eye is, too little to be missed when they go. Every roll is `roll`, by place and index. What is solid is
   laid from the numbers it is drawn with; the linen and the ropes are not solid. First guesses, every number. */
import { heightAt as g } from './land.js';
import { Mesher } from './kit.js';
import { frame, C, SURF, roll } from './ironhaven-garrison-kit.js';
import { wall, tree, crownsMesh } from './ironhaven-garrison-ground.js';

const SEEN = 260;
/* the rope walk: where its middle line begins and ends (it runs 12.5 m in from the wall's own line), its bays, half its
   width, its eaves over the ground at a bay's middle */
const at = (t, d) => [-190 - 0.431 * t + 0.903 * d, -92 - 0.903 * t - 0.431 * d];   // t metres up the west wall from the corner tower, d metres in from it
export const ROPE = { a: at(37, 12.5), b: at(95, 12.5), bays: 6, half: 2.7, eaves: 3.0 };
export const PIGS = { x0: -209, x1: -193.5, z0: -194.5, z1: -175 };
export const BEDS = { x0: 193.5, x1: 213, z0: -170.5, z1: -147 };
export const LINES = { x0: 194, x1: 226, z0: -198, z1: -178, rows: 5 };
export const WASH = { x: 219.5, z: -173.5, hx: 4.2, hz: 3 };
const HEMP = 0x8a774e, TAR = 0x1d1a18, MUD = 0x33281d, EARTH = 0x3a2d20, STONE = 0x67625a, BOARD = [0x5f4a34, 0x6b553c, 0x554330];
const LINEN = [0xe4dfd0, 0xd8d6cf, 0xe8e2cc, 0xb9c3cb, 0xc9a98a, 0x8d5a4c, 0x7d8a94];

/* a path: earth laid on the ground, sunk edges and all */
const PATHS = [
  { pts: [[-187, -130], [-196.5, -131]], wide: 3 }, { pts: [[-187, -165], [-206, -166.5]], wide: 3 },
  { pts: [at(9, 8.5), at(60, 7.2), at(97, 7.2), [-222.5, -198.5]], wide: 3.2 },                          // the beaten way along the wall's foot
  { pts: [[-196.5, -131], ROPE.a], wide: 4 }, { pts: [[-206, -166.5], [-201.5, -174]], wide: 3 },
  { pts: [[187, -131], [204, -131]], wide: 3 }, { pts: [[187, -172.6], [214, -172.6]], wide: 2.6 },
  { pts: [[191.6, -103.5], [226, -166], [232, -180], [233, -206]], wide: 3.2 },
  { pts: [[-188.1, -101], [-188.1, -199]], wide: 1.5 }, { pts: [[188.1, -101], [188.1, -199]], wide: 1.5 },   // the verge where Low Town's paving stops
  { pts: [ROPE.a, ROPE.b], wide: ROPE.half * 2 + 2.6 }, { pts: [[BEDS.x0 - 0.4, -158.6], [BEDS.x1 - 0.2, -158.6]], wide: 24 },   // the rope walk's trodden floor, and the earth between the beds
];
export const bareGreens = () => [...PATHS.map((p) => ({ pts: p.pts, wide: p.wide - 0.7 })), { box: [PIGS.x0, PIGS.x1, PIGS.z0, PIGS.z1] }];
function beds() { const B = BEDS, out = [], n = 5, w = (B.x1 - B.x0 - 2.4) / n; for (let i = 0; i < n; i++) for (const [z0, z1] of [[B.z0 + 1.8, -160], [-157.2, B.z1 - 1.8]]) out.push([B.x0 + 1.4 + i * w, B.x0 + 1.4 + (i + 1) * w - 1.1, z0, z1, i * 2 + (z0 > -159 ? 1 : 0)]); return out; }

/* a line of posts and rails or a rope between two places, drawn as short round lengths that hang */
function rope(M, a, b, r, sag, n = 6) {
  const yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  for (let i = 0; i < n; i++) {
    const p = (t) => { const f = t / n; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - sag * 4 * f * (1 - f), a[2] + (b[2] - a[2]) * f]; }, u = p(i), v = p(i + 1), c = Math.cos(yaw), s = Math.sin(yaw);
    for (const [dx, dy, dz] of [[0, r, 0], [s * r, 0, c * r], [-s * r, 0, -c * r]]) { const w = dy ? [s * r, 0, c * r] : [0, r, 0]; M.quad([u[0] - w[0] + dx, u[1] - w[1] + dy, u[2] - w[2] + dz], [v[0] - w[0] + dx, v[1] - w[1] + dy, v[2] - w[2] + dz], [v[0] + w[0] + dx, v[1] + w[1] + dy, v[2] + w[2] + dz], [u[0] + w[0] + dx, u[1] + w[1] + dy, u[2] + w[2] + dz]); }
  }
}
function barrel(K, x, z, ink = 0x5c4630, k = 1) { const { M } = K, y = g(x, z); M.ink(ink, SURF.wood, 0.1); M.drum(x, y - 0.1, z, 0.3 * k, 0.37 * k, 0.55 * k, 9, false, 0.8).drum(x, y + 0.45 * k, z, 0.37 * k, 0.3 * k, 0.5 * k, 9, true, 1); M.ink(C.iron, SURF.plain, 0.03); for (const h of [0.16, 0.72]) M.drum(x, y + h * k, z, 0.365 * k, 0.375 * k, 0.07, 9, false, 1); K.circle(x, z, 0.36 * k, y - 0.1, y + 0.95 * k); K.floor(x - 0.3 * k, x + 0.3 * k, z - 0.3 * k, z + 0.3 * k, y + 0.95 * k); }

function ropewalk(K, S) {
  const { M, B } = K, R = ROPE, [ax, az] = R.a, [bx, bz] = R.b, L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax), w = L / R.bays, h = R.half, P = (u, v = 0) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [ax + u * c + v * s, az - u * s + v * c]; };
  for (let i = 0; i < R.bays; i++) {
    const u = (i + 0.5) * w, [x, z] = P(u), y = g(x, z), Y = R.eaves;
    K.at(x, y, z, yaw);
    /* four posts a side, braced, a plate on them, ties across, and a boarded roof stepped up with the ground */
    for (const e of [-1, 1]) {
      for (const q of i === 0 ? [-1, -0.33, 0.33, 1] : [-0.33, 0.33, 1]) { const px = q * (w / 2 - (q === 1 && i < R.bays - 1 ? 0 : 0.14)), [gx, gz] = K.w(px, e * h), lo = g(gx, gz) - y; M.ink(BOARD[0], SURF.wood, 0.12); B(px - 0.13, px + 0.13, lo - 0.6, Y, e * h - 0.13, e * h + 0.13, 0.75, 3); K.solid(px - 0.13, px + 0.13, lo - 0.6, Y, e * h - 0.13, e * h + 0.13); M.ink(STONE, SURF.stone, 0.08); B(px - 0.24, px + 0.24, lo - 0.6, lo + 0.12, e * h - 0.24, e * h + 0.24, 0.9, 2); }
      M.ink(BOARD[1], SURF.wood, 0.1); B(-w / 2, w / 2, Y - 0.22, Y, e * h - 0.11, e * h + 0.11, 1, 0);
    }
    M.ink(BOARD[2], SURF.wood, 0.1); for (const q of [-0.33, 0.33]) B(q * w - 0.09, q * w + 0.09, Y - 0.2, Y - 0.02, -h, h, 1, 0);
    M.ink([0x5d5a55, 0x66594a, 0x57585a][i % 3], SURF.wood, 0.14); K.gable(-w / 2, w / 2, -h, h, Y, 1.35, 'x', [0x55575c, 0x5e564c, 0x4d5158][Math.floor(roll(i, 3) * 3)], BOARD[1], 0.55);
    /* a bench of rakes to each bay, that the yarn is laid over */
    S.at(0, 0, 0, 0); const [hx, hz] = P(u), hy = g(hx, hz); S.in(hx, hy, hz, yaw, () => { S.M.ink(BOARD[1], SURF.wood, 0.12); for (const e of [-1, 1]) S.B(-0.06, 0.06, -0.3, 0.95, e * 1.3 - 0.06, e * 1.3 + 0.06, 0.8, 2); S.B(-0.08, 0.08, 0.9, 1.0, -1.5, 1.5, 1, 0); for (let k = 0; k < 9; k++) S.B(-0.03, 0.03, 1.0, 1.18, -1.4 + k * 0.35 - 0.025, -1.4 + k * 0.35 + 0.025, 1, 2); S.solid(-0.08, 0.08, -0.3, 1.1, -1.5, 1.5); });
  }
  /* the yarn down the whole length, over the rakes; the wheel at its head and the sledge at its foot */
  S.at(0, 0, 0, 0); S.M.ink(HEMP, SURF.cloth, 0.1);
  for (const v of [-1.05, -0.35, 0.35, 1.05]) for (let i = -1; i < R.bays; i++) { const u0 = i < 0 ? 1.4 : (i + 0.5) * w, u1 = i === R.bays - 1 ? L - 1.5 : (i + 1.5) * w, a = P(u0, v), b = P(u1, v); rope(S.M, [a[0], g(...a) + (i < 0 ? 0.8 : 1.05), a[1]], [b[0], g(...b) + (i === R.bays - 1 ? 1.35 : 1.05), b[1]], 0.035, 0.12, 5); }
  { const [x, z] = P(L - 1.1), y = g(x, z); K.at(x, y, z, yaw); M.ink(BOARD[0], SURF.wood, 0.1); for (const e of [-1, 1]) K.block(-0.14, 0.14, -0.5, 2.3, e * 1.5 - 0.14, e * 1.5 + 0.14); B(-0.12, 0.12, 2.1, 2.34, -1.75, 1.75, 1, 0); K.solid(-0.12, 0.12, 2.1, 2.34, -1.75, 1.75); B(-0.1, 0.1, 1.2, 1.5, -1.5, 1.5, 1, 0); K.solid(-0.1, 0.1, 1.1, 1.5, -1.5, 1.5); M.ink(C.iron, SURF.plain, 0.04); for (const v of [-1.05, -0.35, 0.35, 1.05]) B(-0.24, 0.02, 1.3, 1.4, v - 0.05, v + 0.05, 1, 0); }
  { const [x, z] = P(1.1), y = g(x, z); K.at(x, y, z, yaw); M.ink(BOARD[2], SURF.wood, 0.1); for (const e of [-1, 1]) B(-1.0, 1.0, 0, 0.18, e * 0.8 - 0.1, e * 0.8 + 0.1, 0.9, 2); K.block(-0.7, 0.35, 0.18, 0.4, -1.3, 1.3, { skip: 0 }); M.ink(STONE, SURF.stone, 0.1); for (let k = 0; k < 4; k++) B(-0.62, -0.12, 0.4, 0.7, -1.1 + k * 0.58, -0.62 + k * 0.58, 0.85, 2); K.solid(-0.7, 0.35, 0, 0.7, -1.3, 1.3); K.floor(-0.7, 0.35, -1.3, 1.3, 0.7); M.ink(BOARD[0], SURF.wood, 0.1); B(0.15, 0.3, 0.4, 0.9, -1.3, 1.3, 1, 2); }
  /* below its foot: hemp in bales under nothing but the sky, finished rope in coils, the tar's copper and its barrels */
  K.at(0, 0, 0, 0); S.at(0, 0, 0, 0);
  const bale = (x, z, q, up) => { const y = g(x, z) + up; K.at(x, y, z, q); M.ink(HEMP, SURF.thatch, 0.14); B(-0.62, 0.62, up ? 0 : -0.2, 0.62, -0.42, 0.42, 0.75, 0); K.solid(-0.62, 0.62, -0.2, 0.62, -0.42, 0.42); K.floor(-0.62, 0.62, -0.42, 0.42, 0.62); M.ink(0x6e5c38, SURF.plain, 0.05); for (const e of [-0.3, 0.3]) B(e - 0.03, e + 0.03, 0, 0.64, -0.44, 0.44, 1, 2); K.at(0, 0, 0, 0); };
  const [px, pz] = P(-7.5, 1.2); [[0, 0, 0], [1.35, 0.1, 0], [0.7, 1.0, 0], [0.65, 0.15, 0.62], [-1.3, 0.7, 0]].forEach(([dx, dz, up], i) => bale(px + dx, pz + dz, roll(i, 77) * 0.3 - 0.15, up));
  const coil = (x, z, r, hh) => { const y = g(x, z); S.M.ink(HEMP, SURF.cloth, 0.12); for (let k = 0; k < Math.round(hh / 0.13); k++) S.M.drum(x, y + k * 0.13 - 0.03, z, r - 0.03, r, 0.065, 12, false, 0.7).drum(x, y + k * 0.13 + 0.035, z, r, r - 0.03, 0.065, 12, true, 1); S.circle(x, z, r, y - 0.2, y + hh); S.floor(x - r * 0.8, x + r * 0.8, z - r * 0.8, z + r * 0.8, y + hh); };
  { const [x, z] = P(-4.4, -2.0); coil(x, z, 0.75, 0.52); coil(x + 1.7, z + 0.5, 0.6, 0.39); coil(x + 0.4, z + 1.7, 0.65, 0.65); }
  { const [x, z] = P(-10.5, -1.6), y = g(x, z); M.ink(STONE, SURF.stone, 0.08); M.drum(x, y - 0.4, z, 1.0, 0.92, 1.15, 10, false, 0.7); M.ink(TAR, SURF.plain, 0.05); M.drum(x, y + 0.6, z, 0.95, 0.95, 0.12, 10, true, 1); K.circle(x, z, 0.97, y - 0.4, y + 0.75); K.floor(x - 0.8, x + 0.8, z - 0.8, z + 0.8, y + 0.72); barrel(K, x + 1.7, z + 0.2, 0x3a3029); barrel(K, x + 1.5, z + 1.1, 0x3f342b); barrel(K, x + 2.4, z + 0.8, 0x352c26); }
}

function pigs(K, S) {
  const { M, B } = K, P = PIGS; K.at(0, 0, 0, 0);
  const lo = (a, b, c, d) => wall(K, a, b, c, d, 1.0, 0.45, STONE), gz = P.z1, gx = -201.5;
  lo(P.x0, P.z0, P.x0, P.z1); lo(P.x1, P.z0, P.x1, P.z1); lo(P.x0, gz, gx - 1.3, gz); lo(gx + 1.3, gz, P.x1, gz); lo(P.x0, P.z0, P.x1, P.z0); lo(P.x0, -185.6, gx - 1.3, -185.6); lo(gx + 1.3, -185.6, P.x1, -185.6);
  /* two gates of rails, left standing open against the wall */
  for (const z of [gz, -185.6]) { const y = g(gx - 1.4, z + 0.3); K.at(gx - 1.45, y, z + 0.42, 0); M.ink(BOARD[1], SURF.wood, 0.1); for (const h of [0.25, 0.55, 0.85]) B(-2.3, 0, h, h + 0.1, -0.03, 0.03, 1, 0); for (const x of [-2.3, -1.2, -0.1]) B(x, x + 0.1, 0.1, 1.1, -0.05, 0.05, 0.9, 2); K.solid(-2.3, 0, 0.1, 1.1, -0.05, 0.05); }
  /* the sties: a low stone range against the top wall, four doors, a slab roof that falls to the yard */
  const y = g((P.x0 + P.x1) / 2, -192), n = 4, w = 3.3, X0 = -208.2, X1 = X0 + n * w, z0 = -194.2, z1 = -190.6; K.at(0, y, 0, 0);
  M.ink(STONE, SURF.stone, 0.08); B(X0, X1, -1, 1.75, z0, z0 + 0.35, 0.8, 2); for (let i = 0; i <= n; i++) B(X0 + i * w - 0.17, X0 + i * w + 0.17, -1, 1.4, z0 + 0.35, z1, 0.8, 2);
  for (let i = 0; i < n; i++) { const a = X0 + i * w + 0.17, b = a + w - 0.34, d = a + 1.0; M.ink(STONE, SURF.stone, 0.08); B(d + 0.9, b, -1, 1.4, z1 - 0.35, z1, 0.8, 2); B(a, d, -1, 1.4, z1 - 0.35, z1, 0.8, 2); B(d, d + 0.9, 1.1, 1.4, z1 - 0.35, z1, 1, 0); M.ink(0x14110f, SURF.plain, 0); K.Q([d, -0.6, z1 - 0.3], [d + 0.9, -0.6, z1 - 0.3], [d + 0.9, 1.1, z1 - 0.3], [d, 1.1, z1 - 0.3], [0, 0, 1]); }
  K.solid(X0, X1, -1, 1.4, z0, z1); { const top = (lx, lz) => 1.5 + (z1 + 0.3 - lz) / (z1 - z0 + 0.5) * 0.5, a = X0 - 0.3, b = X1 + 0.3, u = z0 - 0.2, v = z1 + 0.3; M.ink(0x4c4f55, SURF.slab, 0.12); for (let i = 0; i < 8; i++) { const p = a + (b - a) * i / 8, q = a + (b - a) * (i + 1) / 8; K.Q([p, top(0, v), v], [q, top(0, v), v], [q, top(0, u), u], [p, top(0, u), u], [0, 1, 0]); K.Q([p, top(0, v) - 0.14, v], [q, top(0, v) - 0.14, v], [q, top(0, v), v], [p, top(0, v), v], [0, 0, 1]); } for (const [x, s] of [[a, -1], [b, 1]]) K.Q([x, top(0, v) - 0.14, v], [x, top(0, u) - 0.14, u], [x, top(0, u), u], [x, top(0, v), v], [s, 0, 0]); K.Q([a, top(0, v) - 0.14, v], [b, top(0, v) - 0.14, v], [b, top(0, u) - 0.14, u], [a, top(0, u) - 0.14, u], [0, -1, 0]); K.floor(a, b, u, v, top); K.solid(a, b, 1.36, 1.5, u, v); }
  /* mud, a trough at each half, straw at the doors, the heap in the corner */
  K.at(0, 0, 0, 0); S.at(0, 0, 0, 0);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 8; j++) { const W = (P.x1 - P.x0 - 0.6) / 7, D = (P.z1 - -190.3 - 0.4) / 8, x = P.x0 + 0.3 + i * W, z = -190.3 + j * D, q = (a, b) => [a, g(a, b) + 0.04, b]; M.ink(MUD, SURF.plaster, 0.1); K.Q(q(x, z), q(x + W, z), q(x + W, z + D), q(x, z + D), [0, 1, 0]); }
  for (const [x, z] of [[-196.5, -181], [-205.5, -187.6]]) K.in(x, g(x, z), z, roll(x | 0, 4) * 0.3, () => { M.ink(C.dark2, SURF.stone, 0.06); for (const e of [-1, 1]) { B(-1.3, 1.3, -0.2, 0.42, e * 0.36 - 0.07, e * 0.36 + 0.07, 0.8, 2); B(e * 1.24 - 0.07, e * 1.24 + 0.07, -0.2, 0.42, -0.36, 0.36, 0.8, 2); } M.ink(0x4a4232, SURF.plain, 0.05); B(-1.2, 1.2, 0, 0.26, -0.3, 0.3, 1, 2); K.solid(-1.3, 1.3, -0.2, 0.42, -0.43, 0.43); K.floor(-1.3, 1.3, -0.43, 0.43, 0.42); });
  { const x = P.x1 - 2.1, z = P.z1 - 2.2, yy = g(x, z); M.ink(0x43341f, SURF.thatch, 0.25); M.drum(x, yy - 0.3, z, 1.6, 1.05, 0.95, 9, false, 0.7).drum(x, yy + 0.65, z, 1.05, 0.3, 0.5, 9, true, 1); K.circle(x, z, 1.25, yy - 0.3, yy + 0.65); K.floor(x - 0.9, x + 0.9, z - 0.9, z + 0.9, yy + 0.8); }
  S.M.ink(C.straw, SURF.thatch, 0.25); for (let i = 0; i < 26; i++) { const x = X0 + roll(i, 1, 9) * (X1 - X0), z = z1 + 0.3 + roll(i, 2, 9) * 1.6, r = 0.2 + roll(i, 3, 9) * 0.35, a = roll(i, 4, 9) * 3, yy = g(x, z) + 0.07, c = Math.cos(a) * r, s = Math.sin(a) * r; S.Q([x - c, yy, z - s], [x + s * 0.5, yy, z - c * 0.5], [x + c, yy, z + s], [x - s * 0.5, yy, z + c * 0.5], [0, 1, 0]); }
}

function gardens(K, S, crowns) {
  const { M, B } = K, P = BEDS; K.at(0, 0, 0, 0); S.at(0, 0, 0, 0);
  const lo = (a, b, c, d) => wall(K, a, b, c, d, 0.75, 0.4, STONE), mz = -158.6;
  lo(P.x0, P.z1, P.x1, P.z1); lo(P.x1, P.z1, P.x1, P.z0); lo(P.x0, P.z0, P.x1, P.z0); lo(P.x0, P.z0, P.x0, mz - 1.3); lo(P.x0, mz + 1.3, P.x0, P.z1);
  const crop = [0x3f6129, 0x55732f, 0x2e4e27, 0x6a6f34, 0x486548, 0x603c45];
  for (const [x0, x1, z0, z1, id] of beds()) {
    const n = 6; M.ink(EARTH, SURF.plaster, 0.1); for (let j = 0; j < n; j++) { const a = z0 + (z1 - z0) * j / n, b = z0 + (z1 - z0) * (j + 1) / n, y = g((x0 + x1) / 2, (a + b) / 2); B(x0, x1, y - 0.5, y + 0.16, a, b, 0.8, 2); K.floor(x0, x1, a, b, y + 0.16); }
    /* rows of green stuff; the beds at the wall end are peas and beans up poles */
    const kind = Math.floor(roll(id, 8) * crop.length), rows = 3, poles = id % 5 === 3;
    for (let r = 0; r < rows; r++) for (let z = z0 + 0.4, q = 0; z < z1 - 0.3; z += poles ? 1.05 : 0.62, q++) { if (roll(id * 31 + r, q, 3) < 0.09) continue; const x = x0 + (r + 0.5) * (x1 - x0) / rows, y = g(x, z) + 0.12, s = 0.18 + roll(id * 31 + r, q, 4) * 0.12; S.M.ink(crop[kind], SURF.thatch, 0.28);
      if (poles) { S.M.drum(x, y, z, 0.24, 0.1, 1.7, 5, false, 0.7); S.M.ink(BOARD[1], SURF.wood, 0.1); S.B(x - 0.02, x + 0.02, y, y + 2.0, z - 0.02, z + 0.02, 1, 2); } else S.M.drum(x, y, z, s * 0.8, s * 1.15, s * 0.7, 6, false, 0.55).drum(x, y + s * 0.7, z, s * 1.15, s * 0.3, s * 0.6, 6, true, 1.05); }
  }
  /* the hut its tools are in, a barrel under its eaves, a well */
  { const x = 216.6, z = -152.5, y = g(x, z); K.at(x, y, z, 0.45); M.ink(BOARD[1], SURF.wood, 0.12); B(-1.4, 1.4, -0.8, 2.1, -1.2, 1.2, 0.8, 2); K.solid(-1.4, 1.4, -0.8, 2.1, -1.2, 1.2); M.ink(BOARD[2], SURF.wood, 0.1); B(-1.46, -1.38, -0.1, 1.8, -0.45, 0.45, 0.9, 0); K.gable(-1.4, 1.4, -1.2, 1.2, 2.1, 1.0, 'x', 0x5a5046, BOARD[1], 0.35); K.at(0, 0, 0, 0); barrel(K, x - 1.6, z - 2.3); }
  { const x = 204.5, z = -135.5, y = g(x, z); M.ink(STONE, SURF.stone, 0.08); M.drum(x, y - 0.5, z, 1.05, 1.0, 1.3, 10, false, 0.75); M.ink(C.trim2, SURF.plain, 0.05); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, b = (i + 1) / 10 * 6.2832, p = (r, t) => [x + r * Math.cos(t), y + 0.82, z + r * Math.sin(t)]; K.Q(p(0.72, a), p(1.08, a), p(1.08, b), p(0.72, b), [0, 1, 0]); } M.ink(0x101519, SURF.plain, 0); M.drum(x, y + 0.3, z, 0.8, 0.8, 0.05, 10, true, 1); K.circle(x, z, 1.04, y - 0.5, y + 0.82); K.floor(x - 0.9, x + 0.9, z - 0.9, z + 0.9, y + 0.82);
    M.ink(BOARD[0], SURF.wood, 0.1); for (const e of [-1, 1]) { B(x + e * 1.0 - 0.09, x + e * 1.0 + 0.09, y - 0.3, y + 2.3, z - 0.09, z + 0.09, 0.8, 2); K.solid(x + e * 1.0 - 0.09, x + e * 1.0 + 0.09, y - 0.3, y + 2.3, z - 0.09, z + 0.09); } M.log(x, y + 1.95, z, 0.12, 0.95, 7, 0); K.at(x, y, z, 0); K.gable(-1.25, 1.25, -0.75, 0.75, 2.3, 0.7, 'x', 0x54504a, BOARD[1], 0.2); K.at(0, 0, 0, 0); }
  /* the orchard, on the low corner: seven old trees in no very straight rows */
  [[195.5, -121, 0.92], [201.6, -123.5, 1.0], [196.2, -138.8, 1.05], [212.5, -141.6, 0.95], [196.4, -112.6, 0.8], [203.6, -143.2, 0.9], [209.2, -130.4, 0.88]].forEach(([x, z, k]) => tree(K, x, z, k * 0.86, crowns));
  for (const [x, z] of [[205.2, -125.8], [200.4, -116.8]]) { const y = g(x, z); K.at(x, y, z, 0.5); M.ink(BOARD[1], SURF.wood, 0.1); B(-1.2, 1.2, 0.35, 0.45, -0.3, 0.3, 1, 0); for (const e of [-1, 1]) B(e * 0.9 - 0.06, e * 0.9 + 0.06, -0.3, 0.35, -0.25, 0.25, 0.8, 2); K.solid(-1.2, 1.2, 0, 0.45, -0.3, 0.3); K.floor(-1.2, 1.2, -0.3, 0.3, 0.45); for (const [q, dz] of [[-0.8, 0], [0, 0.02], [0.8, -0.02]]) { S.at(0, 0, 0, 0); const [hx, hz] = K.w(q, dz); S.M.ink(0xa88a4c, SURF.thatch, 0.12); S.M.drum(hx, y + 0.45, hz, 0.27, 0.3, 0.3, 9, false, 0.8).drum(hx, y + 0.75, hz, 0.3, 0.07, 0.3, 9, true, 1); } K.solid(-1.1, 1.1, 0.45, 0.95, -0.26, 0.26); K.at(0, 0, 0, 0); }   /* straw hives, three to a bench */
}

function linen(K, S) {
  const { M, B } = K, W = WASH, P = LINES;
  /* the wash house: a slate roof on stone piers over two long tanks of water, its copper in a corner */
  { const y = Math.max(g(W.x - 4, W.z - 3), g(W.x + 4, W.z - 3)) + 0.12; K.at(W.x, y, W.z, 0); M.ink(C.flag[0], SURF.slab, 0.06); B(-W.hx - 0.4, W.hx + 0.4, -1.4, 0, -W.hz - 0.4, W.hz + 0.4, 0.8, 2); K.solid(-W.hx - 0.4, W.hx + 0.4, -1.4, 0, -W.hz - 0.4, W.hz + 0.4); K.floor(-W.hx - 0.4, W.hx + 0.4, -W.hz - 0.4, W.hz + 0.4, 0);
    M.ink(C.dark, SURF.ruin, 0.07); for (const x of [-W.hx, 0, W.hx]) for (const z of [-W.hz, W.hz]) K.block(x - 0.28, x + 0.28, 0, 2.7, z - 0.28, z + 0.28); K.block(W.hx - 0.2, W.hx + 0.2, 0, 2.7, -W.hz + 0.28, W.hz - 0.28); M.ink(BOARD[0], SURF.wood, 0.1); for (const z of [-W.hz, W.hz]) B(-W.hx - 0.28, W.hx + 0.28, 2.7, 2.95, z - 0.16, z + 0.16, 1, 0); for (const x of [-W.hx, 0, W.hx]) B(x - 0.12, x + 0.12, 2.72, 2.94, -W.hz, W.hz, 1, 0);
    K.gable(-W.hx - 0.3, W.hx + 0.3, -W.hz, W.hz, 2.95, 1.9, 'x', C.slate, C.dark, 0.6);
    for (const z of [-1.2, 1.2]) { M.ink(C.trim2, SURF.slab, 0.05); for (const e of [-1, 1]) { B(-3.2, 2.2, 0, 0.72, z + e * 0.62 - 0.1, z + e * 0.62 + 0.1, 0.8, 2); B((e < 0 ? -3.3 : 2.1), (e < 0 ? -3.1 : 2.3), 0, 0.72, z - 0.72, z + 0.72, 0.8, 2); } M.ink(0x3d5c66, SURF.plain, 0.03); K.Q([-3.1, 0.58, z - 0.55], [2.1, 0.58, z - 0.55], [2.1, 0.58, z + 0.55], [-3.1, 0.58, z + 0.55], [0, 1, 0]); K.solid(-3.3, 2.3, 0, 0.58, z - 0.72, z + 0.72); K.floor(-3.3, 2.3, z - 0.72, z + 0.72, 0.62); }
    M.ink(STONE, SURF.stone, 0.08); M.drum(3.2, 0, -2.0, 0.75, 0.7, 0.85, 9, true, 0.8); M.ink(C.copper, SURF.plain, 0.06); M.drum(3.2, 0.85, -2.0, 0.55, 0.62, 0.35, 10, false, 0.9); K.circle(3.2, -2.0, 0.72, 0, 1.1); }
  /* the lines: posts with a cross arm, a cord sagging along each side, and a town's wash on them */
  K.at(0, 0, 0, 0); S.at(0, 0, 0, 0); const n = 4, step = (P.x1 - P.x0) / n;
  for (let r = 0; r < P.rows; r++) { const z = P.z0 + (P.z1 - P.z0) * r / (P.rows - 1);
    for (let i = 0; i <= n; i++) { const x = P.x0 + i * step, y = g(x, z); M.ink(BOARD[r % 3], SURF.wood, 0.1); B(x - 0.08, x + 0.08, y - 0.4, y + 2.35, z - 0.08, z + 0.08, 0.8, 2); B(x - 0.05, x + 0.05, y + 2.18, y + 2.28, z - 0.6, z + 0.6, 1, 0); K.solid(x - 0.08, x + 0.08, y - 0.4, y + 2.35, z - 0.08, z + 0.08); }
    for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const x0 = P.x0 + i * step, x1 = x0 + step, zz = z + e * 0.52, ya = g(x0, z) + 2.28, yb = g(x1, z) + 2.28, sag = 0.28, Y = (x) => { const f = (x - x0) / step; return ya + (yb - ya) * f - sag * 4 * f * (1 - f); }; S.M.ink(0x8b7c5c, SURF.cloth, 0.05); rope(S.M, [x0, ya, zz], [x1, yb, zz], 0.018, sag, 8);
      if (roll(r, i, e + 5) < 0.22) continue;
      for (let x = x0 + 0.5, k = 0; k < 9; k++) { const q = (s) => roll(r * 40 + i * 9 + (e > 0 ? 4 : 0), k, s), w = 0.55 + q(1) * 1.55, len = w > 1.3 ? 1.35 + q(2) * 0.3 : 0.6 + q(2) * 0.65; if (x + w > x1 - 0.35) break; if (q(3) > 0.14) { M.ink(LINEN[Math.floor(q(4) * q(4) * LINEN.length)], SURF.cloth, 0.05); const m = Math.max(1, Math.round(w / 0.6)); for (let u = 0; u < m; u++) { const a = x + w * u / m, b = x + w * (u + 1) / m, za = zz + Math.sin(a * 2.1 + r) * 0.09, zb = zz + Math.sin(b * 2.1 + r) * 0.09; M.cloth([a, Y(a), zz], [b, Y(b), zz], [b, Y(b) - len, zb], [a, Y(a) - len, za], w / m); } } x += w + 0.1 + q(5) * 0.25; } }
  }
  for (const [x, z] of [[208, -176], [211.4, -186.5], [199.6, -190.5]]) { const y = g(x, z); S.M.ink(0x8a6d42, SURF.thatch, 0.12); S.M.drum(x, y - 0.05, z, 0.32, 0.45, 0.42, 10, false, 0.7); S.M.ink(0xe0dccf, SURF.cloth, 0.05); S.M.drum(x, y + 0.3, z, 0.42, 0.12, 0.24, 8, true, 1); S.circle(x, z, 0.42, y - 0.1, y + 0.5); }
}

/* the conduit at the head of Low Town's west street, which ran up to a blank gable: a niche of pale stone, a spout, a trough */
function conduit(K) {
  const { M, B } = K, x = -108.8, z = -198.85; K.at(x, g(x, z + 1), z, 0);
  M.ink(C.dark, SURF.ruin, 0.06); B(-2.1, 2.1, -0.6, 3.6, 0, 0.45, 0.85, 2); M.ink(C.trim, SURF.slab, 0.05); for (const e of [-1, 1]) B(e * 1.65 - 0.46, e * 1.65 + 0.46, -0.6, 3.1, 0.45, 0.8, 0.85, 2); B(-2.3, 2.3, 3.1, 3.5, 0, 0.95, 1, 0); B(-1.6, 1.6, 3.5, 4.1, 0, 0.7, 1, 0); B(-0.8, 0.8, 4.1, 4.6, 0, 0.6, 1, 0); K.arch(0, 1.2, 1.75, 3.12, 0.7, 1, 8, 0.25);
  K.solid(-2.3, 2.3, -0.6, 3.5, 0, 0.8); K.solid(-1.6, 1.6, 3.5, 4.1, 0, 0.7); K.solid(-0.8, 0.8, 4.1, 4.6, 0, 0.6); K.floor(-2.3, 2.3, 0, 0.95, 3.5); K.floor(-1.6, 1.6, 0, 0.7, 4.1); K.floor(-0.8, 0.8, 0, 0.6, 4.6);
  M.ink(C.copper, SURF.plain, 0.06); M.drum(0, 1.55, 0.45, 0.3, 0.3, 0.1, 10, true, 1); B(-0.06, 0.06, 1.45, 1.55, 0.45, 1.05, 1, 0); M.ink(0x9fc0c8, SURF.plain, 0.02); B(-0.03, 0.03, 0.55, 1.46, 1.0, 1.05, 1, 3);
  M.ink(C.trim2, SURF.slab, 0.05); B(-1.6, 1.6, -0.6, 0.72, 1.5, 1.72, 0.8, 2); for (const e of [-1, 1]) B(e * 1.5 - 0.11, e * 1.5 + 0.11, -0.6, 0.72, 0.8, 1.5, 0.8, 2); M.ink(0x3d5c66, SURF.plain, 0.03); K.Q([-1.4, 0.56, 0.45], [1.4, 0.56, 0.45], [1.4, 0.56, 1.5], [-1.4, 0.56, 1.5], [0, 1, 0]); K.solid(-1.61, 1.61, -0.6, 0.56, 0.45, 1.72); K.floor(-1.61, 1.61, 0.45, 1.72, 0.62);
}

export function greens(root, zone) {
  const main = new Mesher(35551), small = new Mesher(35552), K = frame(main, zone, true), S = frame(small, zone, true), crowns = [];
  /* the paths, laid a hand over the ground */
  K.at(0, 0, 0, 0); for (const p of PATHS) for (let i = 0; i < p.pts.length - 1; i++) { const [ax, az] = p.pts[i], [bx, bz] = p.pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2.5)), tx = (bx - ax) / L * p.wide / 2, tz = (bz - az) / L * p.wide / 2; for (let j = 0; j < n; j++) { const q = (t, s) => { const k = s * ((p.wide > 6 ? 0.97 : 0.9) + roll(i * 50 + j + (t > j / n ? 1 : 0), Math.round(ax), s + 3) * (p.wide > 6 ? 0.05 : 0.16)), x = ax + (bx - ax) * t - tz * k, z = az + (bz - az) * t + tx * k; return [x, g(x, z) + 0.05, z]; }; main.ink([0x6f6553, 0x776c58][j % 2], SURF.plaster, 0.07); const m = p.wide > 6 ? 4 : 1; for (let c = 0; c < m; c++) { const e = (h) => -1 + 2 * h / m; K.Q(q(j / n, e(c)), q(j / n, e(c + 1)), q((j + 1) / n, e(c + 1)), q((j + 1) / n, e(c)), [0, 1, 0]); } } }
  ropewalk(K, S); pigs(K, S); gardens(K, S, crowns); linen(K, S); conduit(K);
  const a = main.mesh('ironhaven:greens'), b = small.mesh('ironhaven:greens:small'); a.castShadow = true; b.castShadow = false; root.add(a, b);
  const leaves = crownsMesh(crowns, 226, 'greens', 204, -130); if (leaves) root.add(leaves);
  return { main: a, small: b, leaves, see(p) { b.visible = Math.min(Math.hypot(p.x + 205, p.z + 155), Math.hypot(p.x - 207, p.z + 155)) + Math.max(0, p.y - 260) < SEEN; } };
}
