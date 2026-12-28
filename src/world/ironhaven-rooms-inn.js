/* Ironhaven: the inn in Low Town, inside (Session 3569). The row is `ironhaven-rooms.js`'s; the house is
   `ironhaven-lowtown-inn.js`'s, and this keeps to it: the frame is that range's own (its middle at the origin, x east,
   z south, the ground floor at 0), and every window, both bays, the chimneys and the three storeys are where its outside has them.

     the hall      east of the carriage arch, x -4.4 to 18.5: 23 m by 11, open from its floor to its ridge at 18; a
                   gallery at 4.8 on its two long sides and across its west end. The great hearth fills the east end and
                   nothing crosses it, so the whole height of its breast is seen from the stair
     the stair     one broad flight along the north side of the open floor, up to the west gallery
     the chamber   over the carriage arch, off the west gallery: the room to rent, with the west bay for its window.
                   Its bed is the rest point `ironhaven` (world/beds.js)

   Nobody is in it, nothing is sold and nothing is said. Every number is a first guess but the house's own */
import { SURF } from './kit.js';
import { cityY } from './ironhaven.js';
import { BED } from './ironhaven-rooms-bed.js';   /* the bed in the chamber, its head to the west wall */
import { Kit, W } from './ironhaven-rooms-kit.js';

export const HALL = { x0: -4.4, x1: 18.5, z: 5.5, up: 4.8, eaves: 11.8, ridge: 18, well: [-1.4, 3.6], stair: { x0: 5.8, x1: -1.4, z0: -3.5, z1: -1.3, n: 20 } };
export const ROOM = { x0: -12, x1: -4.6, z0: -3.4, z1: 5.5, ceil: 8.3, door: [1.5, 2.5] };
const Y = () => cityY(57, -113) + 0.12;   /* the house's own floor (`ironhaven-lowtown-inn.js`) */

const stairY = (x) => HALL.up * Math.min(1, Math.max(0, (HALL.stair.x0 - x) / (HALL.stair.x0 - HALL.stair.x1)));
const span = (c, hw, y0, y1) => [c - hw, c + hw, y0, y1];
/* the windows, as the outside has them */
const SOUTH0 = [7.6, 14.4, 17].map((x) => span(x, 0.75, 1.2, 3.7)).concat([span(11, 1.1, 1.2, 3.7)]), UP = [-3.3, 0, 3.3, 6.6, 16.5];
const SOUTH1 = UP.map((x) => span(x, 0.62, 5.75, 7.65)), SOUTH2 = UP.map((x) => span(x, 0.62, 9.25, 11)), BAY2 = span(11, 2.3, 9.15, 11.1);
const NORTH0 = [-2.9, 0.5, 3.9].map((x) => span(x, 0.6, 1.3, 3.5)), NORTH2 = [-2.9, 0.5, 3.9, 7.3].map((x) => span(x, 0.6, 9.25, 11));
const EAST = [-3, 3].flatMap((z) => [span(z, 0.62, 1.2, 3.6), span(z, 0.62, 5.75, 7.65), span(z, 0.62, 9.25, 11)]);
const STAINED = [0xb03a24, 0xc8902c, 0x3a5a9a];

function* build(g, zone) {
  const K = new Kit(zone, 3569), { M } = K, H = HALL, R = ROOM, G = H.up, S = H.stair; yield;
  K.lit([{ x: 16, y: 1.6, z: 0, r: 5.2 }, { x: 3, y: 7, z: 0.9, r: 4.6 }, { x: 10.6, y: 7, z: 0.3, r: 4.6 }, { x: -3.2, y: 1.2, z: -1.6, r: 2.8 }, { x: 9.2, y: 3, z: -4.2, r: 2.4 }, { x: 13, y: 3, z: -4.2, r: 2.4 }, { x: 9.3, y: 2.8, z: 4.6, r: 1.9 }, { x: 12.7, y: 2.8, z: 4.6, r: 1.9 }, { x: 3.2, y: 3, z: 4.6, r: 2.2 }, { x: 1.5, y: 2.6, z: -4.6, r: 2 },
    { x: 11, y: 7, z: 5.4, r: 2 }, { x: -3, y: 7, z: 3, r: 2.4 }, { x: 4, y: 7, z: -5, r: 2 }, { x: 13, y: 7, z: -5, r: 2 }, { x: -5.6, y: 5.8, z: -1.6, r: 3.2 }, { x: -11, y: 6.6, z: 2.4, r: 2.4 }, { x: -7, y: 6.6, z: 4.6, r: 2.2 }], 0.4);
  shell(K); yield; floors(K); timbers(K); yield; stair(K); rails(K); hearths(K); bar(K); tables(K); walls(K); chamber(K); solids(K, zone);
  const out = K.done(g, 'iron-inn'); return out;
}

/* ---- what the house is: its walls with their windows, its roof. A mesh of its own, for the sun ---- */
function shell(K0) {
  const H = HALL, R = ROOM, G = H.up;
  K0.shellOf((K) => {
    const lime = () => K.ink(W.lime, SURF.plaster, 0), gable = (up) => { const n = 5; for (let i = 0; i < n; i++) { const y0 = H.eaves + (H.ridge - H.eaves) * i / n, y1 = H.eaves + (H.ridge - H.eaves) * (i + 1) / n, a = H.z * (1 - i / n), b = H.z * (1 - (i + 1) / n), c = Math.max(1, Math.ceil(2 * a / 1.4)); for (let k = 0; k < c; k++) { const L = (h, t) => -h + 2 * h * t / c; K.Q([L(a, k), y0, 0], [L(a, k + 1), y0, 0], [L(b, k + 1), y1, 0], [L(b, k), y1, 0], [0, 0, 1]); } } };
    lime();
    K.wall(H.x0, H.x1, 0, G, H.z, -1, SOUTH0); K.wall(H.x0, H.x1, G, H.eaves, H.z, -1, [...SOUTH1, ...SOUTH2, BAY2, [8, 14, G, 8.1, true]]);
    K.wall(H.x0, H.x1, 0, H.eaves, -H.z, 1, [...NORTH0, ...NORTH2]);
    /* the bay over the street */
    K.wall(8, 14, G, 8.1, 6.55, -1, [span(11, 2.3, 5.6, 7.75)], 0.35); for (const [x, d] of [[8, 1], [14, -1]]) K.sheet([x, G, 5.5], [0, 0, 1.05], [0, 3.3, 0], [d, 0, 0]); K.ink(W.board2, SURF.wood, 0).sheet([8, 8.1, 5.0], [6, 0, 0], [0, 0, 1.55], [0, -1, 0]);
    lime(); K.at(H.x1, 0, 0, -Math.PI / 2); K.wall(-H.z, H.z, 0, H.eaves, 0, 1, [...EAST, [-1.6, 1.6, 0, 2.3, true]]); gable();
    K.at(H.x0, 0, 0, Math.PI / 2); K.wall(-H.z, H.z, 0, H.eaves, 0, 1, [[-R.door[1], -R.door[0], G, 6.95, true], [0.75, 2.45, 0, 1.35, true]], 0.2); gable(); K.at(0, 0, 0);
    /* the roof's boards, seen from under */
    K.ink(W.board2, SURF.wood, 0); for (const e of [-1, 1]) K.sheet([H.x0, H.eaves, e * H.z], [H.x1 - H.x0, 0, 0], [0, H.ridge - H.eaves, -e * H.z], [0, -1, -e], 1.4);
    /* the chamber over the arch: its three walls, its own bay, its ceiling */
    lime(); K.wall(R.x0, R.x1, G, R.ceil, R.z1, -1, [[-10, R.x1, G, 8.1, true]]); K.wall(-10, R.x1, G, 8.1, 6.55, -1, [[-9.3, -4.75, 5.6, 7.75]], 0.35); for (const [x, d] of [[-10, 1], [R.x1, -1]]) K.sheet([x, G, 5.5], [0, 0, 1.05], [0, 3.3, 0], [d, 0, 0]);
    K.wall(R.x0, R.x1, G, R.ceil, R.z0, 1); K.at(R.x0, 0, 0, Math.PI / 2); K.wall(-R.z1, -R.z0, G, R.ceil, 0, 1); K.at(R.x1, 0, 0, -Math.PI / 2); K.wall(R.z0, R.z1, G, R.ceil, 0, 1, [[R.door[0], R.door[1], G, 6.95, true], [-2.22, -0.98, G, G + 1.05, true]], 0.02); K.at(0, 0, 0);
    K.sheet([R.x0, R.ceil, R.z0], [R.x1 - R.x0, 0, 0], [0, 0, R.z1 - R.z0], [0, -1, 0]); K.sheet([-10, 8.1, 5.5], [5.4, 0, 0], [0, 0, 1.05], [0, -1, 0]);
  });
  /* the glass in them */
  const K = K0; for (const w of SOUTH0) K.window(w, H.z, -1, { lights: w[1] - w[0] > 2 ? 3 : 2, badge: STAINED }); for (const w of [...SOUTH1, ...SOUTH2]) K.window(w, H.z, -1, { badge: w[2] > 9 ? STAINED : null }); K.window(BAY2, H.z, -1, { lights: 5, badge: STAINED }); K.window(span(11, 2.3, 5.6, 7.75), 6.55, -1, { lights: 5, th: 0.35, badge: STAINED });
  for (const w of [...NORTH0, ...NORTH2]) K.window(w, -H.z, 1); K.at(H.x1, 0, 0, -Math.PI / 2); for (const w of EAST) K.window(w, 0, 1, { badge: w[2] > 5 ? STAINED : null }); K.at(0, 0, 0);
  K.window([-9.3, -4.75, 5.6, 7.75], 6.55, -1, { lights: 5, th: 0.35, badge: STAINED });
}

function floors(K) {
  const H = HALL, R = ROOM, G = H.up, { M } = K, [wx, wz] = H.well;
  K.boards(H.x0, 14.9, -H.z, H.z, 0, 0.3);
  /* flags before the hearth, and a mat of them inside the door */
  M.ink(W.stone, SURF.slab, 0); K.sheet([14.9, 0.004, -H.z], [H.x1 - 14.9, 0, 0], [0, 0, 2 * H.z], [0, 1, 0], 0.9); K.sheet([1.7, 0.006, 3.6], [3, 0, 0], [0, 0, 1.9], [0, 1, 0], 0.9);
  K.ink(W.crimson, SURF.cloth, 0.05); K.sheet([2.4, 0.02, 3.9], [1.6, 0, 0], [0, 0, 1.0], [0, 1, 0], 0.6);
  /* the gallery: boards over, joists and boards under, a moulded beam along its edge */
  for (const [x0, x1, z0, z1] of [[wx, H.x1, -H.z, -wz], [wx, H.x1, wz, H.z], [H.x0, wx, -H.z, H.z], [8, 14, H.z, 6.5]]) { K.boards(x0, x1, z0, z1, G, 0.24, 'x', [W.board, W.oak3, W.board2]); K.boards(x0, x1, z0, z1, G - 0.1, 0.3, 'x', [W.board2, W.oak3], -1); }
  K.ink(W.oak, SURF.wood, 0.06); for (let x = wx + 0.5; x < H.x1; x += 0.92) for (const e of [-1, 1]) K.beam([x, G - 0.19, e * H.z], [x, G - 0.19, e * wz], 0.12, 0.18); for (let z = -H.z + 0.4; z < H.z; z += 0.92) if (z < -3 || z > -0.2) K.beam([H.x0, G - 0.19, z], [wx, G - 0.19, z], 0.12, 0.18);
  for (const e of [-1, 1]) { K.ink(W.oak, SURF.wood, 0.04).beam([wx, G - 0.2, e * wz], [H.x1, G - 0.2, e * wz], 0.24, 0.42); K.ink(W.oak3, SURF.wood, 0.04).beam([wx, G - 0.06, e * (wz - 0.13)], [H.x1, G - 0.06, e * (wz - 0.13)], 0.05, 0.1).beam([wx, G - 0.38, e * (wz - 0.13)], [H.x1, G - 0.38, e * (wz - 0.13)], 0.04, 0.07); for (let x = wx + 0.6; x < H.x1 - 0.2; x += 0.75) K.spokesAt(x, G - 0.21, e * (wz - 0.125), 0.11, -e); }
  K.ink(W.oak, SURF.wood, 0.04).beam([wx, G - 0.2, -wz], [wx, G - 0.2, wz], 0.24, 0.42); K.ink(W.oak3, SURF.wood, 0.04).beam([wx + 0.13, G - 0.06, -1.3], [wx + 0.13, G - 0.06, wz], 0.05, 0.1);
  K.boards(R.x0, R.x1, R.z0, R.z1, G, 0.26, 'z', [W.board, W.board3, W.oak3]); K.boards(-10, R.x1, R.z1, 6.5, G, 0.26, 'x', [W.board, W.oak3]); K.boards(R.x1, H.x0, R.door[0], R.door[1], G + 0.004, 0.25, 'z', [W.oak]);
}

/* the posts under the gallery, the timbering of the walls, and the roof's great trusses */
const POSTS_S = [1.55, 5.3, 9.3, 12.7, 16.1], POSTS_N = [6.3, 9.05, 11.8, 14.6], TRUSS = [-1.4, 2.5, 6.6, 10.7, 14.8];
function timbers(K) {
  const H = HALL, G = H.up, { M } = K, [wx, wz] = H.well, oak = (h = W.oak) => K.ink(h, SURF.wood, 0.05);
  const post = (x, z, inn) => { oak(); K.b(x - 0.13, x + 0.13, 0.5, G - 0.4, z - 0.13, z + 0.13); oak(W.oak3); K.b(x - 0.19, x + 0.19, 0, 0.42, z - 0.19, z + 0.19); K.b(x - 0.16, x + 0.16, 0.42, 0.52, z - 0.16, z + 0.16); K.b(x - 0.18, x + 0.18, 3.05, 3.17, z - 0.18, z + 0.18); K.b(x - 0.2, x + 0.2, G - 0.52, G - 0.4, z - 0.2, z + 0.2); oak(); for (const d of [-1, 1]) K.bend([[x + d * 0.12, 3.3, z], [x + d * 0.3, 3.85, z], [x + d * 0.85, G - 0.42, z]], 0.12, 0.14); if (inn) K.bend([[x, 3.3, z + inn * 0.12], [x, 3.85, z + inn * 0.3], [x, G - 0.3, z + inn * 0.8]], 0.12, 0.14); K.solid(x - 0.17, x + 0.17, 0, G - 0.1, z - 0.17, z + 0.17); };
  for (const x of POSTS_S) post(x, wz, 1); for (const x of POSTS_N) post(x, -wz, -1); post(wx, wz, 1); post(wx, -wz - 0.1, -1); post(wx, 0.3, 0);
  /* wall posts from the gallery's floor, a rail at its ceiling's height and a plate under the roof */
  for (const e of [-1, 1]) { const z = e * (H.z - 0.07); oak(); for (const y of [8.45, H.eaves - 0.12]) K.beam([H.x0, y, z], [H.x1, y, z], 0.16, y > 9 ? 0.3 : 0.2); for (const x of TRUSS) K.b(x - 0.13, x + 0.13, G, H.eaves - 0.2, z - 0.1, z + 0.1); }
  for (const x of TRUSS) {
    const y = H.eaves - 0.15, sl = (H.ridge - H.eaves) / H.z, at = (z) => H.eaves + (H.z - Math.abs(z)) * sl - 0.22;
    for (const e of [-1, 1]) {
      oak(); K.beam([x, y - 0.02, e * H.z], [x, y - 0.02, e * 3.3], 0.26, 0.3);                                                  /* the hammer beam, */
      K.bend([[x, 8.6, e * (H.z - 0.16)], [x, 9.6, e * (H.z - 0.45)], [x, 10.6, e * (H.z - 1.1)], [x, y - 0.12, e * 3.55]], 0.2, 0.24);   /* the brace under it, */
      K.beam([x, y + 0.1, e * 3.42], [x, at(3.42), e * 3.42], 0.22, 0.22);                                                       /* its post, */
      K.bend([[x, y + 0.5, e * 3.3], [x, 13.2, e * 3.0], [x, 14.5, e * 2.2], [x, 15.35, e * 1.0], [x, 15.55, 0]], 0.2, 0.26);         /* and the arch over */
      K.beam([x, H.eaves - 0.05, e * H.z], [x, H.ridge - 0.2, 0], 0.24, 0.32); K.beam([x, 13.1, e * 3.42], [x, 13.7, e * 3.05], 0.14, 0.14);
      oak(W.oak3); K.b(x - 0.17, x + 0.17, y - 0.5, y - 0.17, e * 3.3 - 0.17, e * 3.3 + 0.17); M.ink(W.gold, SURF.plain, 0.03).box(x, y - 0.58, e * 3.3, 0.09, 0.08, 0.09, 0.785);   /* a pendant at its end, its foot gilt */
    }
    oak(); K.beam([x, 15.65, -1.95], [x, 15.65, 1.95], 0.2, 0.26); K.beam([x, 15.65, 0], [x, H.ridge - 0.2, 0], 0.2, 0.2); for (const e of [-1, 1]) K.beam([x, 15.9, e * 0.1], [x, at(1.05), e * 1.05], 0.12, 0.12);
  }
  oak(W.oak2); for (const e of [-1, 1]) for (const k of [0.27, 0.52, 0.77]) K.beam([H.x0, H.eaves + (H.ridge - H.eaves) * k - 0.1, e * H.z * (1 - k)], [H.x1, H.eaves + (H.ridge - H.eaves) * k - 0.1, e * H.z * (1 - k)], 0.16, 0.16); K.beam([H.x0, H.ridge - 0.12, 0], [H.x1, H.ridge - 0.12, 0], 0.2, 0.24);
  for (let x = H.x0 + 0.3; x < H.x1; x += 0.68) for (const e of [-1, 1]) K.beam([x, H.eaves - 0.03, e * H.z], [x, H.ridge - 0.03, 0], 0.09, 0.09);
}

function stair(K) {
  const S = HALL.stair, G = HALL.up, n = S.n, go = (S.x0 - S.x1) / n, ri = G / n, { M } = K;
  for (let i = 0; i < n; i++) { const xa = S.x0 - go * i, xb = xa - go, y = ri * (i + 1); K.ink(i % 2 ? W.board3 : W.board, SURF.wood, 0.06); K.b(xb - 0.02, xa + 0.03, y - 0.05, y, S.z0 + 0.06, S.z1 - 0.06); K.ink(W.oak3, SURF.wood, 0.06); K.b(xb, xa, y - ri, y - 0.05, S.z0 + 0.06, S.z1 - 0.06, 0.7, 3);
    /* a runner up its middle, held by a brass rod at each step */
    K.ink(W.crimson, SURF.cloth, 0.03); K.b(xb, xa + 0.036, y, y + 0.012, -2.9, -1.9, 1); K.b(xa + 0.0, xa + 0.012, y - ri + 0.01, y, -2.9, -1.9, 0.8, 3); M.ink(W.brass, SURF.plain, 0.02).box(xa + 0.02, y - ri + 0.02, -2.4, 0.012, 0.012, 0.54); }
  for (const [z, d] of [[S.z1, 1], [S.z0, -1]]) {   /* its two sides: a string, panels under it, a turned balustrade over */
    K.ink(W.oak, SURF.wood, 0.05).beam([S.x0 + 0.1, 0.02, z - d * 0.03], [S.x1, G - 0.02, z - d * 0.03], 0.09, 0.42);
    const p = 6; for (let i = 0; i < p; i++) { const xa = S.x0 - 0.4 - (S.x0 - S.x1 - 0.4) * i / p, xb = S.x0 - 0.4 - (S.x0 - S.x1 - 0.4) * (i + 1) / p, ya = Math.max(0.05, stairY(xa) - 0.2), yb = stairY(xb) - 0.2; K.ink(W.oak2, SURF.wood, 0); const m = 4; for (let k = 0; k < m; k++) { const u = xa + (xb - xa) * k / m, v = xa + (xb - xa) * (k + 1) / m, yu = ya + (yb - ya) * k / m, yv = ya + (yb - ya) * (k + 1) / m; K.Q([u, 0, z - d * 0.05], [v, 0, z - d * 0.05], [v, yv, z - d * 0.05], [u, yu, z - d * 0.05], [0, 0, d]); }
      K.ink(W.oak, SURF.wood, 0.05); K.b(xb - 0.05, xb + 0.05, 0, yb, z - 0.07, z + 0.01); K.b(xb, xa, 0, 0.16, z - 0.06, z + 0.015); if (ya > 1.6) K.b(xb, xa, 1.3, 1.4, z - 0.06, z + 0.01); }
    for (let i = 0; i < n * 2; i++) { const x = S.x0 - go * (i + 0.5) / 2, y = stairY(x) + 0.12; baluster(K, x, y, z - d * 0.03, 0.8); }
    K.ink(W.oak3, SURF.wood, 0.03).beam([S.x0 + 0.05, 1.02, z - d * 0.03], [S.x1, G + 0.98, z - d * 0.03], 0.1, 0.08); newel(K, S.x0 + 0.1, 0, z - d * 0.03, 1.3, true); newel(K, S.x1, G, z - d * 0.03, 1.2, false);
  }
}
export function baluster(K, x, y, z, h) { const { M } = K; M.ink(W.oak3, SURF.wood, 0.05).box(x, y + h * 0.08, z, 0.024, h * 0.08, 0.024).box(x, y + h * 0.93, z, 0.024, h * 0.07, 0.024); M.drum(x, y + h * 0.16, z, 0.018, 0.034, h * 0.2, 5, false).drum(x, y + h * 0.36, z, 0.034, 0.015, h * 0.5, 5, false); }
export function newel(K, x, y, z, h, lamp) { K.ink(W.oak, SURF.wood, 0.04); K.b(x - 0.085, x + 0.085, y, y + h, z - 0.085, z + 0.085); K.ink(W.oak3, SURF.wood, 0.03); K.b(x - 0.12, x + 0.12, y + h, y + h + 0.05, z - 0.12, z + 0.12); K.b(x - 0.11, x + 0.11, y, y + 0.16, z - 0.11, z + 0.11); K.M.ink(lamp ? W.brass : W.oak3, SURF.plain, 0.03).drum(x, y + h + 0.05, z, 0.05, 0.1, 0.08, 8, false).drum(x, y + h + 0.13, z, 0.1, 0.02, 0.1, 8); }

/* the gallery's rail, all round the open floor but where the stair comes up */
function rails(K) {
  const H = HALL, G = H.up, [wx, wz] = H.well;
  const run = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 0.17), P = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], m = Math.max(1, Math.round(l / 2));
    for (let i = 0; i < n; i++) { const p = P((i + 0.5) / n); baluster(K, p[0], G + 0.1, p[1], 0.86); } K.ink(W.oak3, SURF.wood, 0.03); K.beam([a[0], G + 1.0, a[1]], [b[0], G + 1.0, b[1]], 0.13, 0.08).beam([a[0], G + 0.07, a[1]], [b[0], G + 0.07, b[1]], 0.1, 0.08); for (let i = 0; i <= m; i++) { const p = P(i / m); newel(K, p[0], G, p[1], 1.08, false); }
    const hx = Math.abs(b[0] - a[0]) / 2 + 0.07, hz = Math.abs(b[1] - a[1]) / 2 + 0.07, cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2; K.solid(cx - hx, cx + hx, G - 0.1, G + 1.04, cz - hz, cz + hz); };
  run([wx, -wz], [H.x1 - 0.1, -wz]); run([wx, wz], [H.x1 - 0.1, wz]); run([wx, -1.27], [wx, wz]);
}

/* a chimney's breast against a wall, its fire in it. In a frame whose +z is out into the room: `hw` its half width, `d` how far
   out it stands, the opening `ow` by `oh` */
export function breast(K, hw, d, top, ow, oh, r, y = 0, into = 0.35) {   /* `into`: how far the fire's place goes back into the wall itself */
  const { M } = K, deep = d + into;
  M.ink(W.stone, SURF.stone, 0); for (const e of [-1, 1]) { K.sheet([e * ow, y, d], [e * (hw - ow), 0, 0], [0, oh, 0], [0, 0, 1]); K.sheet([e * hw, y, 0], [0, 0, d], [0, top - y, 0], [e, 0, 0]); M.ink(W.brick, SURF.stone, 0); K.sheet([e * ow, y, d], [0, 0, -deep], [0, oh, 0], [-e, 0, 0], 0.7); M.ink(W.stone, SURF.stone, 0); }
  /* over the opening the stone draws in, up to the roof */
  const y1 = y + oh, m = Math.min(top, y1 + 2.6), hx = hw * 0.78; K.sheet([-hw, y1, d], [2 * hw, 0, 0], [0, 0.9, 0], [0, 0, 1]); { const n = 5; for (let i = 0; i < n; i++) { const L = (t, w) => -w + 2 * w * t / n; if (m > y1 + 0.91) K.Q([L(i, hw), y1 + 0.9, d], [L(i + 1, hw), y1 + 0.9, d], [L(i + 1, hx), m, d - 0.25], [L(i, hx), m, d - 0.25], [0, 0, 1]); } } if (top > m) K.sheet([-hx, m, d - 0.25], [2 * hx, 0, 0], [0, top - m, 0], [0, 0, 1]);
  if (m > y1 + 0.91) for (const e of [-1, 1]) { K.Q([e * hw, y1 + 0.9, d], [e * hw, y1 + 0.9, 0], [e * hx, m, 0], [e * hx, m, d - 0.25], [e, 0.4, 0]); K.sheet([e * hx, m, 0], [0, 0, d - 0.25], [0, top - m, 0], [e, 0, 0]); }
  M.ink(0x2a1c16, SURF.stone, 0); K.sheet([-ow, y, d - deep], [2 * ow, 0, 0], [0, oh, 0], [0, 0, 1], 0.7); K.sheet([-ow, y + oh, d], [2 * ow, 0, 0], [0, 0, -deep], [0, -1, 0]);
  M.ink(W.brick, SURF.stone, 0); K.sheet([-ow, y + 0.03, d], [2 * ow, 0, 0], [0, 0, -deep], [0, 1, 0], 0.6);
  /* the hearthstone, the jambs and the lintel, and the shelf over it */
  M.ink(W.dress, SURF.slab, 0.03); K.b(-hw - 0.1, hw + 0.1, y, y + 0.08, d, d + 0.95); for (const e of [-1, 1]) { K.b(e * (ow + 0.02), e * (ow + 0.34), y, y1, d, d + 0.14); K.b(e * (ow - 0.03), e * (ow + 0.4), y1 - 0.2, y1, d, d + 0.2); K.b(e * (ow - 0.02), e * (ow + 0.39), y, y + 0.26, d, d + 0.19); } K.b(-ow - 0.45, ow + 0.45, y1, y1 + 0.42, d, d + 0.18); K.b(-0.2, 0.2, y1 - 0.06, y1 + 0.46, d, d + 0.25);
  K.ink(W.oak, SURF.wood, 0.05); K.b(-ow - 0.6, ow + 0.6, y1 + 0.42, y1 + 0.58, d - 0.02, d + 0.36);
  K.logs(0, y + 0.03, d - deep * 0.5, r, Math.min(1.1, ow * 0.62));
  const s = (a, b, c, e, f, h) => K.solid(a, b, c, e, f, h); for (const e of [-1, 1]) s(Math.min(e * ow, e * hw), Math.max(e * ow, e * hw), y, y1, 0, d + 0.1); s(-hw, hw, y1, top, 0, d); s(-ow, ow, y, y1, 0, Math.max(0.1, d - 0.15)); K.top(-hw - 0.1, hw + 0.1, y + 0.08, d + 0.1, d + 0.95, y - 0.05);
}
function hearths(K) {
  const H = HALL, { M } = K;
  /* the great hearth, at the east end: one could stand in it */
  K.at(H.x1, 0, 0, -Math.PI / 2); breast(K, 2.3, 1.5, 17.2, 1.6, 2.3, 1.7);
  K.spokes(0, 6.6, 1.27, 1.25, W.gold, SURF.plain, 0.12); M.ink(W.oak2, SURF.wood, 0.03); { const n = 28, P = (i, r) => [Math.cos(i / n * 6.2832) * r, 6.6 + Math.sin(i / n * 6.2832) * r, 1.262]; M.ink(W.blue, SURF.plain, 0.02); for (let i = 0; i < n; i++) K.T(P(i, 1.5), P(i + 1, 1.5), [0, 6.6, 1.262], [0, 0, 1]); }
  { const y = 2.88; K.jug(-1.5, y, 1.68, W.copper); K.plate(-0.95, y, 1.7); for (const x of [-1.85, 1.85, -0.5, 0.55]) K.candle(x, y, 1.7, 0.22); K.jug(1.15, y, 1.7, W.pewter); K.mug(0.9, y, 1.66); K.bottle(1.45, y, 1.64); }
  /* a crane over the fire with its pot, the irons, a basket of logs and a stack of them */
  M.ink(W.iron, SURF.plain, 0.02); K.beam([-1.45, 0.1, 1.0], [-1.45, 1.75, 1.0], 0.05, 0.05).beam([-1.45, 1.7, 1.0], [0.25, 1.7, 0.75], 0.04, 0.05).beam([-1.45, 1.1, 1.0], [-0.7, 1.68, 0.9], 0.03, 0.03).beam([0.2, 1.7, 0.76], [0.2, 1.28, 0.76], 0.02, 0.02); M.drum(0.2, 0.84, 0.76, 0.17, 0.25, 0.2, 10, true).drum(0.2, 1.04, 0.76, 0.25, 0.2, 0.1, 10, false).drum(0.2, 1.14, 0.76, 0.22, 0.22, 0.03, 10); K.beam([0, 1.13, 0.76], [0.2, 1.3, 0.76], 0.015, 0.015).beam([0.4, 1.13, 0.76], [0.2, 1.3, 0.76], 0.015, 0.015);
  for (let i = 0; i < 3; i++) K.beam([2.0 + i * 0.12, 0.1, 1.78], [2.03 + i * 0.12, 1.25, 1.62], 0.02, 0.02); for (let r = 0; r < 4; r++) for (let i = 0; i < 5 - r; i++) { M.ink([0x4a3626, 0x3e2d20, 0x55402c][(i + r) % 3], SURF.wood, 0.1); const q = [-2.95 + i * 0.0, 0.1 + r * 0.17, 1.25 - i * 0.2 - r * 0.1]; M.log(q[0], q[1], q[2], 0.095, 0.42, 7); } K.solid(-3.38, -2.52, 0, 0.72, 0.35, 1.36);
  /* the west end's, small, in a corner to be quiet in; its stack goes up through the gallery */
  K.at(H.x0, 0, -1.6, Math.PI / 2); breast(K, 1.3, 1.2, HALL.up - 0.1, 0.85, 1.35, 0.8); { const y = 1.93; for (const x of [-1.1, 1.1]) K.candle(x, y, 1.38, 0.18); K.jug(0.5, y, 1.36, W.blue); K.plate(-0.4, y, 1.4); K.picture(0, 3.2, 1.16, 0.6, 0.45, [0x2c3a2c, 0x4a5a48, 0x8a8a78, 0xa89a80]); }
  M.ink(W.stone, SURF.stone, 0); K.sheet([-1.0, HALL.up, 1.2], [2, 0, 0], [0, 11, 0], [0, 0, 1]); for (const e of [-1, 1]) K.sheet([e, HALL.up, 0], [0, 0, 1.2], [0, 11, 0], [e, 0, 0]); M.ink(W.dress, SURF.slab, 0.03); K.b(-1.08, 1.08, HALL.up, HALL.up + 0.2, 0, 1.28); K.solid(-1.02, 1.02, HALL.up - 0.2, 17, 0, 1.22); K.banner(0, 8.3, 1.24, 0.55, 2.0, W.blue);
  K.at(0, 0, 0);
}

/* the bar, under the north gallery: a counter with a board along its foot, casks behind it in their stillage, shelves over them */
function bar(K) {
  const { M } = K, x0 = 7.4, x1 = 13.6, z = -2.95;
  K.ink(W.oak, SURF.wood, 0.05); const n = 7; for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n; K.ink(W.oak2, SURF.wood, 0); K.sheet([a, 0, z], [b - a, 0, 0], [0, 1.06, 0], [0, 0, 1], 0.5); K.sheet([a, 0, z - 0.62], [b - a, 0, 0], [0, 1.06, 0], [0, 0, -1], 0.5); K.ink(W.oak, SURF.wood, 0.05); K.b(a - 0.05, a + 0.05, 0, 1.06, z, z + 0.05); K.b(a, b, 0, 0.16, z, z + 0.045); K.b(a, b, 0.92, 1.06, z, z + 0.045); K.ink(W.oak3, SURF.wood, 0.04); K.b(a + 0.2, b - 0.2, 0.32, 0.78, z, z + 0.022); K.spokes((a + b) / 2, 0.55, z + 0.026, 0.17, W.oak, SURF.wood); }
  K.ink(W.oak); K.b(x1 - 0.05, x1 + 0.05, 0, 1.06, z, z + 0.05); for (const [x, d] of [[x0, -1], [x1, 1]]) { K.ink(W.oak2, SURF.wood, 0); K.sheet([x, 0, z], [0, 0, -0.62], [0, 1.06, 0], [d, 0, 0], 0.5); }
  for (let i = 0; i < 6; i++) { K.ink([W.board3, W.board][i % 2], SURF.wood, 0.06); K.b(x0 - 0.12 + (x1 - x0 + 0.24) * i / 6, x0 - 0.12 + (x1 - x0 + 0.24) * (i + 1) / 6, 1.06, 1.13, z - 0.7, z + 0.16, 0.9); } M.ink(W.brass, SURF.plain, 0.02); K.beam([x0, 0.2, z + 0.2], [x1, 0.2, z + 0.2], 0.035, 0.035); for (let i = 0; i <= 5; i++) K.b(x0 + 0.1 + (x1 - x0 - 0.2) * i / 5 - 0.015, x0 + 0.1 + (x1 - x0 - 0.2) * i / 5 + 0.015, 0.185, 0.215, z, z + 0.2);
  K.top(x0 - 0.1, x1 + 0.1, 1.13, z - 0.68, z + 0.14); for (let i = 0; i < 6; i++) K.stool(x0 + 0.6 + i * 1.0, z + 0.52, 0.72);
  { const y = 1.13; K.candle(7.8, y, -3.1, 0.2); K.candle(11.2, y, -3.4, 0.24); K.candle(13.3, y, -3.3, 0.18); for (const [x, q] of [[8.3, -2.95], [8.5, -3.1], [9.9, -2.9], [12.1, -2.95], [12.3, -3.05], [12.65, -2.88]]) K.mug(x, y, q); K.jug(9.0, y, -3.3); K.jug(12.8, y, -3.35, W.copper); K.plate(10.5, y, -3.0, 1); K.plate(11.6, y, -3.05, 2); K.bottle(10.1, y, -3.4); K.bottle(10.22, y, -3.32); M.ink(W.board3, SURF.wood, 0.04).drum(13.0, y, -3.0, 0.16, 0.16, 0.025, 12); M.ink(W.cheese, SURF.plain, 0.04).drum(13.0, y + 0.025, -3.0, 0.13, 0.13, 0.09, 12); }
  /* the stillage: four great casks on their sides, and four lesser over them */
  K.ink(W.oak2, SURF.wood, 0.06); for (const y of [0.3, 1.52]) for (const q of [-5.25, -4.75]) K.beam([8.4, y, q], [14.4, y, q], 0.12, 0.14); for (let i = 0; i <= 4; i++) { const x = 8.4 + i * 1.5; K.b(x - 0.06, x + 0.06, 0, 2.7, -5.42, -5.3); K.b(x - 0.06, x + 0.06, 0, 1.6, -4.78, -4.66); }
  for (let i = 0; i < 4; i++) { K.cask(9.15 + i * 1.5, 0.93, -5.0, 0.56, 0.42); for (const d of [-0.36, 0.36]) K.cask(9.15 + i * 1.5 + d, 1.9, -5.05, 0.32, 0.34); } K.solid(8.3, 14.5, 0, 2.3, -5.5, -4.55);
  K.shelves(8.4, 14.4, -5.45, -5.18, [2.72, 3.22], 0.17, (x, y, q, i) => { const t = (M.rnd() * 6) | 0; if (t < 3) K.bottle(x, y, q); else if (t < 4) K.jug(x, y, q, [W.clay, W.cream, W.blue][i % 3]); else if (t < 5) K.mug(x, y, q + 0.03, 1.1); });
  for (let i = 0; i < 13; i++) { const x = 7.7 + i * 0.52; M.ink(W.iron, SURF.plain, 0).box(x, 4.27, -3.6, 0.008, 0.07, 0.008); K.mug(x, 4.1, -3.6, 0.95); }   /* mugs on hooks under the gallery's edge */
  K.barrel(15.4, -4.95, 0.36, 1.0); K.barrel(16.2, -5.0, 0.32, 0.9); K.barrel(7.5, -5.0, 0.34, 0.95); K.mug(7.5, 0.95, -4.9); K.lantern(9.2, 2.95, -4.1, 1.2); K.lantern(13, 2.95, -4.1, 1.2); K.glows.push({ x: 11, y: 3, z: -4, r: 0.55, reach: 9 });
}

/* two long tables in the open floor, booths in the south windows, settles by the fire, a snug at the west end */
function tables(K) {
  const { M } = K, lay = (x0, x1, z, y, r = 0.42) => { for (let x = x0; x <= x1; x += r * (1.2 + 0.6 * M.rnd())) { for (const e of [-1, 1]) { const t = M.rnd(); if (t < 0.5) K.plate(x, y, z + e * 0.27, (M.rnd() * 4) | 0); if (M.rnd() < 0.55) K.mug(x + 0.2, y, z + e * 0.2); } if (M.rnd() < 0.24) K.jug(x + 0.05, y, z, [W.clay, W.pewter, W.copper][(M.rnd() * 3) | 0]); } };
  const stick = (x, y, z) => { M.ink(W.brass, SURF.plain, 0.02).drum(x, y, z, 0.075, 0.03, 0.03, 9).drum(x, y + 0.03, z, 0.015, 0.015, 0.14, 6).drum(x, y + 0.17, z, 0.03, 0.045, 0.03, 8); K.candle(x, y + 0.2, z, 0.14); };
  /* (a little closer together than they were, and their benches drawn in: past the south one's end at a post there were 40 cm, and nobody could get to the two booths beyond; Session 3668) */
  for (const [z, d] of [[-0.52, 0], [1.85, 0.4]]) { K.table(10 + d, z, 3.4, 0.46, 0.8); for (const e of [-1, 1]) for (const q of [-1, 1]) K.bench(10 + d + q * 1.72, z + e * 0.64, 1.55); lay(6.9 + d, 13.1 + d, z, 0.8); for (const x of [7.8, 10, 12.2]) stick(x + d, 0.8, z); }
  /* the booths: a settle each side of a small table, under a window, a lantern over */
  for (const [x, w, a = w + 0.52] of [[7.45, 0.5], [11, 0.42, 1.4] /* the wide one, that one walks into */, [14.45, 0.5]]) { K.table(x, 4.75, w, 0.56, 0.76, { trestle: false }); K.settle(x - a, 4.78, Math.PI / 2, 0.62, 1.7); K.settle(x + a, 4.78, -Math.PI / 2, 0.62, 1.7); stick(x, 0.76, 5.0); K.mug(x - 0.25, 0.76, 4.6); K.mug(x + 0.22, 0.76, 4.7); K.plate(x + 0.1, 0.76, 4.4, 1); K.lantern(x, 2.75, 4.5, 1.4, 0.9); }
  for (const x of [7.6, 14.4, 17]) { K.jug(x + 0.4, 1.212, 5.75, W.blue); plant(K, x - 0.35, 1.212, 5.74); } plant(K, 11, 1.212, 5.74); K.glows.push({ x: 11, y: 2.9, z: 4.4, r: 0.45, reach: 7 });
  /* by the great hearth: two settles and two deep chairs drawn up, a low table between, a rug */
  K.rug(14.75, 0, 0.85, 1.7, W.crimson); K.settle(15.95, -2.75, 0.1, 0.72); K.settle(15.95, 2.75, Math.PI - 0.1, 0.72); K.chair(14.0, -0.0, Math.PI / 2 - 0.0, { arms: true }); K.table(14.95, 1.05, 0.28, 0.28, 0.5, { trestle: false }); K.mug(14.9, 0.5, 1.0); K.bottle(15.08, 0.5, 1.14);
  /* the snug: a round-backed chair either side of the small fire, a table with a game left on it */
  K.rug(-2.05, 1.3, 0.62, 0.95, W.green); K.chair(-3.55, 1.0, Math.PI - 0.5, { arms: true, ink: W.green }); K.table(-3.4, 3.2, 0.55, 0.42, 0.74, { trestle: false }); K.chair(-3.4, 4.05, Math.PI); K.chair(-3.4, 2.35, 0); K.chair(-2.4, 3.2, -Math.PI / 2 - 0.2);
  M.ink(W.board3, SURF.wood, 0.02); K.b(-3.62, -3.18, 0.74, 0.765, 2.98, 3.42); for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) if ((i + k) % 2) { M.ink(W.oak2, SURF.wood, 0); K.Q([-3.6 + i * 0.05, 0.767, 3.0 + k * 0.05], [-3.55 + i * 0.05, 0.767, 3.0 + k * 0.05], [-3.55 + i * 0.05, 0.767, 3.05 + k * 0.05], [-3.6 + i * 0.05, 0.767, 3.05 + k * 0.05], [0, 1, 0]); } for (let i = 0; i < 9; i++) { M.ink(i % 2 ? W.cream : W.crimson, SURF.plain, 0.02).drum(-3.575 + ((i * 5) % 8) * 0.05, 0.767, 3.025 + ((i * 3) % 8) * 0.05, 0.016, 0.01, 0.05, 6); } stick(-3.0, 0.74, 3.5); K.mug(-3.8, 0.74, 3.45);
  /* the passage behind the stair: stores for the day, and the kitchen's door */
  for (const [x, r] of [[-0.1, 0.32], [2.1, 0.33], [2.85, 0.3]]) K.barrel(x, -5.05, r, 0.92); K.bench(1.1, -5.15, 0.6); M.ink(W.straw, SURF.cloth, 0.1); for (const [x, z] of [[4.6, -5.1], [5.15, -4.95], [4.85, -4.62]]) { M.drum(x, 0, z, 0.22, 0.26, 0.34, 8, false).drum(x, 0.34, z, 0.26, 0.08, 0.18, 8); const q = K.w(x, z); K.zone.circle(q[0], q[1], 0.24, 0, 0.5); } K.lantern(1.5, 2.7, -4.6, 1.5, 0.9);
  /* the wheels of candles over it all */
  K.wheel(3, 6.9, 0.95, 1.25, 15.4); K.wheel(10.6, 6.9, 0.3, 1.45, 15.4, 14); for (const [x, z] of [[3, 0.95], [10.6, 0.3]]) K.glows.push({ x, y: 6.6, z, r: 0.85, reach: 18 });
  K.lantern(3.2, 2.9, 4.4, 1.3, 1.1); K.lantern(-2.9, 3.0, 2.4, 1.2, 0.9);
}
function plant(K, x, y, z) { const { M } = K; M.ink(W.clay, SURF.plain, 0.05).drum(x, y, z, 0.06, 0.09, 0.14, 8); M.ink(W.leaf, SURF.cloth, 0.25); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.08 + 0.05 * (i % 3), h = 0.12 + 0.05 * (i % 4), c = Math.cos(a), s = Math.sin(a); for (const f of [1, -1]) K.Q([x - s * 0.02, y + 0.13, z + c * 0.02], [x + s * 0.02, y + 0.13, z - c * 0.02], [x + c * r + s * 0.035, y + 0.13 + h, z + s * r - c * 0.035], [x + c * r - s * 0.035, y + 0.13 + h, z + s * r + c * 0.035], [c * f, 0.2 * f, s * f]); } }

/* a shut door on a wall that looks along +z of the frame, `hw` half its width */
function door(K, x, y, z, hw, h) {
  const { M } = K, n = Math.round(hw * 2 / 0.2); for (let i = 0; i < n; i++) { K.ink(i % 2 ? W.oak3 : W.board2, SURF.wood, 0.1); K.b(x - hw + 2 * hw * i / n + 0.003, x - hw + 2 * hw * (i + 1) / n - 0.003, y, y + h, z, z + 0.05); }
  K.ink(W.oak, SURF.wood, 0.04); for (const e of [-1, 1]) K.b(x + e * (hw + 0.09) - 0.09, x + e * (hw + 0.09) + 0.09, y, y + h + 0.1, z, z + 0.12); K.b(x - hw - 0.26, x + hw + 0.26, y + h, y + h + 0.2, z, z + 0.15); M.ink(W.iron, SURF.plain, 0.02); for (const q of [0.2, 0.8]) { K.b(x - hw + 0.02, x + hw * 0.6, y + h * q - 0.035, y + h * q + 0.035, z + 0.05, z + 0.066); K.b(x + hw * 0.6, x + hw * 0.72, y + h * q - 0.07, y + h * q + 0.07, z + 0.05, z + 0.066); } M.box(x + hw * 0.72, y + h * 0.46, z + 0.08, 0.03, 0.09, 0.03); K.solid(x - hw - 0.18, x + hw + 0.18, y, y + h, z - 0.05, z + 0.12);
}
/* what is on the walls: panels to the shoulder, posts between the windows, cloths, pictures, the doors, a rack of keys */
function walls(K) {
  const H = HALL, G = H.up, { M } = K;
  const dado = (x0, x1, z, h = 1.12) => { const n = Math.max(1, Math.round((x1 - x0) / 0.62)); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n; K.ink(W.oak2, SURF.wood, 0); K.sheet([a, 0, z + 0.02], [b - a, 0, 0], [0, h, 0], [0, 0, 1], 0.7); K.ink(W.oak, SURF.wood, 0.06); K.b(a - 0.04, a + 0.04, 0, h, z, z + 0.05); K.b(a, b, 0, 0.17, z, z + 0.055); K.b(a, b, h - 0.12, h, z, z + 0.055); } K.ink(W.oak3, SURF.wood, 0.03); K.b(x0, x1, h, h + 0.05, z, z + 0.09); };
  const post = (x, y0, y1, z) => { K.ink(W.oak, SURF.wood, 0.05); K.b(x - 0.09, x + 0.09, y0, y1, z, z + 0.08); };
  /* south, seen from the room: the frame is turned, so x runs west */
  K.at(0, 0, H.z, Math.PI); dado(-H.x1, -4.45, 0); dado(-1.95, -H.x0, 0); for (const x of [15.75, 12.75, 9.1, 5.6, 1.1, -1.4]) post(-x, 1.17, G - 0.3, 0); door(K, -3.2, 0, 0, 0.9, 2.8); { M.ink(W.iron, SURF.plain, 0.02); K.b(-3.95, -2.45, 1.25, 1.36, 0.08, 0.14); }
  K.picture(1.4, 2.2, 0, 0.5, 0.62, [0x3a2a1c, 0x5a4a34, 0x9a7a4a]); K.picture(-0.1, 2.3, 0, 0.7, 0.45, [0x26343c, 0x4a6470, 0xa8a488, 0xc8b890]); K.ink(W.oak3); K.b(2.6, 3.9, 1.65, 1.72, 0, 0.16); for (let i = 0; i < 5; i++) { M.ink(W.iron, SURF.plain, 0).box(2.75 + i * 0.25, 1.6, 0.1, 0.012, 0.04, 0.05); } M.ink(0x3a4436, SURF.cloth, 0.06); K.b(2.68, 2.98, 0.72, 1.6, 0.05, 0.15); M.ink(W.leather, SURF.cloth, 0.06); K.b(3.16, 3.5, 0.6, 1.6, 0.05, 0.16);
  for (const x of [14.5, 7.45, 4.95, 1.65, -1.65]) if (x < 8 || x > 14) post(-x, G, 8.4, 0); for (const x of [15.1, 1.65, -1.65]) K.banner(-x, 7.9, 0.1, 0.42, 1.5, x > 10 ? W.blue : W.crimson);
  K.at(8, 0, 6.02, Math.PI / 2); K.at(0, 0, 0);
  /* the bay: a seat round it with cushions, a small table */
  K.ink(W.oak, SURF.wood, 0.06); K.b(8.05, 13.95, G, G + 0.4, 6.08, 6.55); K.ink(W.crimson, SURF.cloth, 0.05); for (let i = 0; i < 4; i++) K.b(8.12 + i * 1.46, 9.5 + i * 1.46, G + 0.4, G + 0.5, 6.1, 6.5); K.top(8.05, 13.95, G + 0.5, 6.08, 6.55, G); K.at(0, G, 0); K.table(11, 5.3, 0.42, 0.42, 0.74, { trestle: false }); K.chair(10.0, 5.2, Math.PI / 2 + 0.2); K.chair(12.05, 5.25, -Math.PI / 2); K.mug(11.1, 0.74, 5.2); K.plate(10.85, 0.74, 5.4, 2); K.candle(11.15, 0.74, 5.45, 0.2); K.at(0, 0, 0); K.lantern(11, 7.1, 5.4, 0.95, 0.9);
  /* north: under the gallery the kitchen's door, over it two chamber doors, a long cloth and pictures */
  K.at(0, 0, -H.z, 0); dado(H.x0, -3.65, 0); dado(-2.15, -0.25, 0); dado(1.25, 3.15, 0); dado(4.65, 8.2, 0); dado(14.6, H.x1, 0); door(K, 6.6, 0, 0, 0.55, 2.1); for (const x of [-1.2, 2.2, 5.5]) post(x, 1.17, G - 0.3, 0);
  door(K, 9.4, G, 0, 0.55, 2.15); door(K, 15.6, G, 0, 0.55, 2.15); for (const x of [-2.9, 0.55, 4.55, 7.8, 11.1, 13.9, 17.2]) post(x, G, 8.4, 0); K.picture(2.5, 6.6, 0, 1.3, 0.7, [0x2a3a4a, 0x55626a, 0x8a8a7a, 0x6a5a40, 0x3a3222]); K.picture(6.2, 6.6, 0, 0.55, 0.7, [0x3a1c18, 0x6a3428, 0xb08050]); K.picture(-1.2, 6.5, 0, 0.8, 0.6, [0x24302a, 0x4a5c48, 0x98a08a, 0xc0b89a]);
  { M.ink(W.green, SURF.cloth, 0.03); K.banner(12.5, 8.2, 0.1, 0.9, 1.9, W.green); } K.at(0, G, 0); K.bench(4.6, -5.1, 0.9); K.bench(17.2, -5.1, 0.7); K.table(-0.4, -5.1, 0.6, 0.25, 0.8, { trestle: false }); K.jug(-0.6, 0.8, -5.1, W.blue); K.candle(-0.15, 0.8, -5.1, 0.24); K.at(0, 0, 0); for (const x of [4.6, 12.5]) sconce(K, x, 6.75, -H.z, 1);
  K.lantern(-2.9, 6.9, 3.4, 1.6, 0.9);
  /* east, either side of the hearth: antlers and shields would be the Crown's; here are cloths and pewter */
  K.at(H.x1, 0, 0, -Math.PI / 2); for (const e of [-1, 1]) { K.banner(e * 4.55, 8.2, 0.08, 0.5, 2.4, e > 0 ? W.crimson : W.blue); post(e * 3.95, G, 8.4, 0); } dado(2.45, H.z, 0); dado(-H.z, -3.5, 0); K.picture(4.6, 2.3, 0.02, 0.42, 0.55, [0x2c2420, 0x5a4636, 0x8a7258]);
  /* west: the rack where the chambers' keys hang, over a small high desk with the house's book */
  K.at(H.x0, 0, 0, Math.PI / 2); dado(-H.z, -0.35, 0); dado(3.3, H.z, 0); K.ink(W.oak3, SURF.wood, 0.03); K.b(3.7, 4.9, 1.55, 2.3, 0, 0.05); for (let i = 0; i < 8; i++) { const x = 3.88 + (i % 4) * 0.28, y = 2.1 - ((i / 4) | 0) * 0.34; M.ink(W.iron, SURF.plain, 0).box(x, y, 0.08, 0.01, 0.01, 0.04); if (i !== 5) { M.ink(W.brass, SURF.plain, 0.03).box(x, y - 0.09, 0.1, 0.008, 0.08, 0.008).box(x, y - 0.02, 0.1, 0.026, 0.026, 0.006).box(x + 0.02, y - 0.16, 0.1, 0.02, 0.012, 0.006); } }
  /* by the keys a board with one paper on it, and up on the gallery the door it is about: the room to rent under the roof (ironhaven-rooms-loft.js; Session 3599) */
  K.ink(W.oak3, SURF.wood, 0.04); K.b(4.93, 5.45, 1.4, 2.12, 0, 0.04); K.ink(W.oak, SURF.wood, 0.04); for (const y of [1.36, 2.12]) K.b(4.89, 5.49, y, y + 0.05, 0, 0.06); M.ink(W.cream, SURF.plain, 0.01); K.b(5.02, 5.36, 1.52, 2.0, 0.04, 0.046); M.ink(0x5a4c3a, SURF.plain, 0); K.b(5.07, 5.31, 1.9, 1.93, 0.046, 0.048); for (let i = 0; i < 5; i++) K.b(5.07, 5.27 + (i % 3) * 0.02, 1.8 - i * 0.045, 1.808 - i * 0.045, 0.046, 0.048); M.ink(W.crimson, SURF.plain, 0).box(5.3, 1.57, 0.05, 0.018, 0.018, 0.004); M.ink(W.brass, SURF.plain, 0).box(5.19, 1.98, 0.052, 0.01, 0.01, 0.008);
  door(K, 4.2, G, 0, 0.5, 2.1); M.ink(W.brass, SURF.plain, 0.02); K.spokes(4.2, G + 1.62, 0.056, 0.12, W.brass);
  K.at(H.x0 + 0.42, 0, -4.3, Math.PI / 2); K.ink(W.oak, SURF.wood, 0.05); K.b(-0.4, 0.4, 0, 1.0, -0.26, 0.22); K.Q([-0.45, 1.18, -0.28], [0.45, 1.18, -0.28], [0.45, 1.02, 0.28], [-0.45, 1.02, 0.28], [0, 1, 0]); M.ink(W.cream, SURF.plain, 0.02); for (const e of [0, 1]) K.Q([-0.28 + e * 0.28, 1.17, -0.18], [e * 0.28, 1.19, -0.18], [e * 0.28, 1.09, 0.16], [-0.28 + e * 0.28, 1.075, 0.16], [0, 1, 0]); K.top(-0.45, 0.45, 1.05, -0.28, 0.28); K.at(0, 0, 0);
}
function sconce(K, x, y, z, s) { const { M } = K; M.ink(W.brass, SURF.plain, 0.03).drum(x, y - 0.12, z + s * 0.02, 0.07, 0.07, 0.24, 8).box(x, y - 0.06, z + s * 0.12, 0.012, 0.012, 0.1).drum(x, y - 0.05, z + s * 0.2, 0.03, 0.055, 0.03, 8); K.candle(x, y - 0.02, z + s * 0.2, 0.15); }

/* the chamber to rent: the bed, a fire, the bay with its seat, somewhere to write and to wash */
function chamber(K) {
  const R = ROOM, G = HALL.up, { M } = K, B = BED;
  K.ink(W.oak, SURF.wood, 0.05); for (let x = -11.2; x < R.x1; x += 1.3) K.beam([x, R.ceil - 0.11, R.z0], [x, R.ceil - 0.11, R.z1], 0.16, 0.2); K.beam([R.x0, R.ceil - 0.28, 1], [R.x1, R.ceil - 0.28, 1], 0.26, 0.3); K.beam([-10, 8.0, 5.45], [R.x1, 8.0, 5.45], 0.22, 0.26);
  for (const [x, z, yaw, us] of [[R.x0, 0, Math.PI / 2, [-5.3, -2.4, 1.6, 3.2]], [0, R.z0, 0, [-11.85, -9.05, -6.95, -4.75]], [R.x1, 0, -Math.PI / 2, [-3.2, 0.1, 5.3]]]) { K.at(x, G, z, yaw); K.ink(W.oak, SURF.wood, 0.05); for (const u of us) K.b(u - 0.09, u + 0.09, 0, R.ceil - G, 0, 0.06); const [a, b] = yaw > 0 ? [-R.z1, -R.z0] : yaw < 0 ? [R.z0, R.z1] : [R.x0, R.x1]; for (const [p, q] of yaw < 0 ? [[a, -2.76], [-0.44, 1.4], [2.6, b]] : [[a, b]]) { K.b(p, q, 0, 0.16, 0, 0.05); K.b(p, q, 0.94, 1.04, 0, 0.07); K.ink(W.oak2, SURF.wood, 0); K.sheet([p, 0.16, 0.02], [q - p, 0, 0], [0, 0.78, 0], [0, 0, 1], 0.6); K.ink(W.oak, SURF.wood, 0.05); for (let u = p + 0.5; u < q; u += 0.55) K.b(u - 0.03, u + 0.03, 0.16, 0.94, 0.02, 0.05); } K.at(0, 0, 0); }
  /* the door, standing open into the room, and its frame */
  for (const x of [HALL.x0, R.x1 - 0.02]) { K.ink(W.oak, SURF.wood, 0.04); for (const z of [R.door[0] - 0.06, R.door[1] + 0.06]) K.b(x - 0.05, x + 0.05, G, 7.05, z - 0.08, z + 0.08); K.b(x - 0.06, x + 0.06, 6.95, 7.13, R.door[0] - 0.2, R.door[1] + 0.2); }
  K.at(-5.15, 0, R.door[1] + 0.12, 0.12); for (let i = 0; i < 5; i++) { K.ink(i % 2 ? W.oak3 : W.board2, SURF.wood, 0.1); K.b(-0.5 + i * 0.2 + 0.003, -0.3 + i * 0.2 - 0.003, G + 0.02, G + 2.12, -0.025, 0.025); } M.ink(W.iron, SURF.plain, 0.02); for (const y of [G + 0.4, G + 1.7]) for (const d of [-0.032, 0.032]) K.b(-0.4, 0.5, y - 0.03, y + 0.03, d - 0.006, d + 0.006); K.solid(-0.5, 0.5, G, G + 2.12, -0.04, 0.04); K.at(0, 0, 0);
  /* its hearth, on the back of the west stack */
  K.at(R.x1, 0, -1.6, -Math.PI / 2); breast(K, 1.15, 0.75, R.ceil, 0.62, 1.05, 0.4, G, -0.03); { const y = G + 1.63; for (const x of [-0.95, 0.95]) K.candle(x, y, 0.92, 0.2); K.jug(0.5, y, 0.9, W.blue); K.plate(-0.45, y, 0.92); K.picture(0, G + 2.45, 0.7, 0.55, 0.42, [0x28343a, 0x4c6068, 0x9aa090, 0xc4a878]); }
  K.at(0, G, 0);
  /* the bed: four posts, a panelled head, a half tester with its curtains, a coverlet turned down over the sheet, two pillows */
  { const x0 = B.x - B.hx, x1 = B.x + B.hx, z0 = B.z - B.hz, z1 = B.z + B.hz; K.ink(W.oak, SURF.wood, 0.05); for (const z of [z0, z1]) { K.b(x0 - 0.02, x0 + 0.1, 0, 2.5, z - 0.05, z + 0.05); K.b(x1 - 0.08, x1 + 0.04, 0, 1.15, z - 0.05, z + 0.05); M.ink(W.oak3, SURF.wood, 0.03).drum(x1 - 0.02, 1.15, z, 0.045, 0.09, 0.07, 8, false).drum(x1 - 0.02, 1.22, z, 0.09, 0.02, 0.1, 8); K.ink(W.oak, SURF.wood, 0.05); K.b(x0, x1, 0.26, 0.46, z - 0.035, z + 0.035); }
    K.b(x1 - 0.05, x1 + 0.01, 0.2, 0.86, z0, z1); K.b(x0, x0 + 0.05, 0.2, 1.6, z0, z1); for (let i = 0; i < 3; i++) { K.ink(W.oak3, SURF.wood, 0.04); K.b(x0 + 0.05, x0 + 0.07, 0.85, 1.5, z0 + 0.12 + i * 0.5, z0 + 0.52 + i * 0.5); } K.spokes(0, 0, 0, 0.001);
    K.ink(W.cream, SURF.cloth, 0.02); K.b(x0 + 0.06, x1 - 0.06, 0.42, 0.66, z0 + 0.04, z1 - 0.04); K.ink(W.crimson, SURF.cloth, 0.03); K.b(x0 + 0.72, x1 - 0.05, 0.5, B.top, z0 - 0.045, z1 + 0.045); K.ink(W.cream, SURF.cloth, 0.02); K.b(x0 + 0.58, x0 + 0.76, 0.52, B.top + 0.015, z0 - 0.05, z1 + 0.05); K.ink(W.gold, SURF.cloth, 0.02); K.b(x1 - 0.55, x1 - 0.42, 0.52, B.top + 0.006, z0 - 0.05, z1 + 0.05); K.ink(0xd8d0bc, SURF.cloth, 0.02); for (const e of [-1, 1]) { K.b(x0 + 0.12, x0 + 0.52, 0.64, 0.78, B.z + e * 0.38 - 0.32, B.z + e * 0.38 + 0.32); }
    K.ink(W.oak, SURF.wood, 0.04); K.b(x0 - 0.02, x0 + 0.72, 2.46, 2.56, z0 - 0.06, z1 + 0.06); K.ink(W.crimson, SURF.cloth, 0.03); K.b(x0 + 0.7, x0 + 0.73, 2.2, 2.46, z0 - 0.06, z1 + 0.06); for (const z of [z0 - 0.05, z1 + 0.05]) { K.b(x0, x0 + 0.72, 2.2, 2.46, z - 0.015, z + 0.015); for (let i = 0; i < 5; i++) { K.ink(i % 2 ? W.crimson : 0x6a1816, SURF.cloth, 0.02); K.b(x0 + 0.1 + i * 0.06, x0 + 0.155 + i * 0.06, 0.12, 2.3, z - 0.03 - (i % 2) * 0.012, z + 0.03 + (i % 2) * 0.012); } }
    K.top(x0, x1, B.top, z0, z1); K.solid(x0 - 0.05, x0 + 0.06, 0, 2.5, z0, z1); K.solid(x1 - 0.05, x1 + 0.03, 0, 1.15, z0, z1); }
  K.ink(W.oak3, SURF.wood, 0.05); K.b(-9.4, -9.0, 0, 0.42, -0.2, 1.2); K.ink(W.green, SURF.cloth, 0.03); K.b(-9.42, -8.98, 0.42, 0.52, -0.22, 1.22); K.top(-9.42, -8.98, 0.52, -0.22, 1.22);
  K.rug(-7.6, 0.6, 1.1, 1.5, W.blue, W.gold); K.chair(-6.3, -0.4, Math.PI / 2 + Math.PI - 0.9, { arms: true });   /* a deep chair turned to the fire */
  K.table(-11.65, 1.95, 0.24, 0.24, 0.66, { trestle: false }); K.candle(-11.65, 0.66, 1.95, 0.2); K.mug(-11.55, 0.66, 1.84);
  /* a press for clothes on the north wall, the washstand with its basin and glass */
  { const z = R.z0; K.ink(W.oak, SURF.wood, 0.05); K.b(-10.9, -9.3, 0, 2.3, z, z + 0.55); K.ink(W.oak3, SURF.wood, 0.04); K.b(-11, -9.2, 2.3, 2.42, z, z + 0.62); K.b(-11, -9.2, 0, 0.14, z, z + 0.62); for (const x of [-10.5, -9.7]) { K.b(x - 0.33, x + 0.33, 0.3, 1.15, z + 0.55, z + 0.575); K.b(x - 0.33, x + 0.33, 1.3, 2.15, z + 0.55, z + 0.575); } M.ink(W.brass, SURF.plain, 0.02).box(-10.16, 1.2, z + 0.59, 0.02, 0.05, 0.02).box(-10.04, 1.2, z + 0.59, 0.02, 0.05, 0.02); K.solid(-11, -9.2, 0, 2.42, z, z + 0.6);
    K.table(-7.9, z + 0.3, 0.5, 0.27, 0.82, { trestle: false }); M.ink(W.cream, SURF.plain, 0.02).drum(-7.95, 0.82, z + 0.3, 0.1, 0.21, 0.1, 14, false).drum(-7.95, 0.84, z + 0.3, 0.17, 0.17, 0.02, 14); K.jug(-7.55, 0.82, z + 0.28, W.cream); K.at(0, G, z, 0); K.picture(-7.9, 1.65, 0, 0.26, 0.36, [0x5a666c, 0x7a868a, 0x98a2a4]); K.ink(W.cream, SURF.cloth); K.b(-7.2, -6.9, 0.7, 1.35, 0.02, 0.06); K.ink(W.oak3); K.b(-7.26, -6.84, 1.35, 1.39, 0, 0.09); K.at(0, G, 0); }
  /* the bay: a seat with cushions along the glass, a desk with a letter begun and not a name on it */
  K.ink(W.oak, SURF.wood, 0.06); K.b(-9.95, -4.65, 0, 0.4, 6.08, 6.55); K.ink(W.blue, SURF.cloth, 0.05); for (let i = 0; i < 4; i++) K.b(-9.9 + i * 1.32, -8.66 + i * 1.32, 0.4, 0.5, 6.1, 6.5); K.top(-9.95, -4.65, 0.5, 6.08, 6.55); K.table(-7.0, 4.5, 0.7, 0.38, 0.76, { trestle: false }); K.chair(-7.0, 3.75, 0); M.ink(W.cream, SURF.plain, 0.01).box(-7.05, 0.765, 4.5, 0.13, 0.004, 0.17, 0.15); M.ink(W.dark, SURF.plain, 0).drum(-6.7, 0.76, 4.62, 0.03, 0.022, 0.05, 7); K.candle(-7.5, 0.76, 4.6, 0.22); for (let i = 0; i < 3; i++) { K.ink([W.crimson, W.green, W.leather][i], SURF.plain, 0.03); K.b(-6.62 + i * 0.01, -6.4, 0.76 + i * 0.045, 0.8 + i * 0.045, 4.25, 4.5); }
  /* curtains to the bay */
  for (const [x, d] of [[-10.05, 1], [-4.72, -1]]) for (let i = 0; i < 6; i++) { K.ink(i % 2 ? W.crimson : 0x6a1816, SURF.cloth, 0.02); K.b(Math.min(x, x + d * 0.075) + d * i * 0.075, Math.max(x, x + d * 0.075) + d * i * 0.075, 0.05, 3.2, 5.36 - (i % 2) * 0.04, 5.43 + (i % 2) * 0.03); }
  K.at(R.x0, G, 0, Math.PI / 2); K.picture(-3.6, 1.7, 0, 0.75, 0.5, [0x2a3440, 0x4a5a68, 0x8a9098, 0xb0a890]); K.at(0, 0, 0); K.lantern(-8, 7.15, 1.0, 0.7, 0.9); K.glows.push({ x: -8, y: 7.1, z: 1.2, r: 0.5, reach: 9 });
  K.shelves(-6.8, -5.2, R.z0, R.z0 + 0.24, [G + 1.5, G + 1.95], 0.075, (x, y, z, i) => { if (M.rnd() < 0.86) { const h = 0.2 + 0.09 * M.rnd(); K.ink([W.crimson, W.green, W.leather, W.blue, W.gold, W.oak3][(M.rnd() * 6) | 0], SURF.plain, 0.05); K.b(x - 0.03, x + 0.03, y, y + h, z - 0.08, z + 0.07); } });
}

/* what holds a body: the walls, the decks, the stair. The furniture made itself solid as it was drawn */
function solids(K, zone) {
  const H = HALL, R = ROOM, G = H.up, S = H.stair, [wx, wz] = H.well, s = (...a) => K.solid(...a);
  s(H.x0 - 1, H.x1 + 1, -1, H.eaves, -H.z - 0.6, -H.z); s(H.x1, H.x1 + 0.6, -1, 18, -H.z - 1, H.z + 1); s(H.x0 - 1, H.x1 + 1, -1, G - 0.1, H.z, H.z + 0.6);
  s(H.x0 - 0.2, 8, G - 0.1, H.eaves, H.z, H.z + 0.6); s(14, H.x1 + 1, G - 0.1, H.eaves, H.z, H.z + 0.6); s(8, 14, 8.1, H.eaves, H.z, H.z + 0.6); s(7.4, 8, G - 0.1, 8.1, H.z, 7); s(14, 14.6, G - 0.1, 8.1, H.z, 7); s(8, 14, G - 0.1, 8.1, 6.52, 7);
  s(R.x1, H.x0, -1, G - 0.1, -H.z - 1, H.z + 1); s(R.x1, H.x0, G - 0.1, 18, -H.z - 1, R.door[0]); s(R.x1, H.x0, G - 0.1, 18, R.door[1], H.z); s(R.x1, H.x0, 6.95, 18, R.door[0], R.door[1]);
  s(R.x0 - 0.6, R.x0, G - 0.2, R.ceil, R.z0 - 1, 7); s(R.x0, R.x1, G - 0.2, R.ceil, R.z0 - 0.6, R.z0); s(R.x0, -10, G - 0.2, R.ceil, R.z1, 7); s(-10, R.x1 + 0.4, G - 0.2, R.ceil, 6.52, 7); s(R.x1, H.x0 + 0.01, G - 0.2, R.ceil, H.z, 7);
  const deck = (x0, x1, z0, z1) => { zone.floor((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, G, true); s(x0, x1, G - 0.28, G - 0.06, z0, z1); };
  deck(wx, H.x1, -H.z, -wz); deck(wx, H.x1, wz, H.z); deck(H.x0, wx, -H.z, H.z); deck(8, 14, H.z, 6.55); deck(R.x0, R.x1, R.z0, R.z1); deck(-10, R.x1, R.z1, 6.55); deck(R.x1, H.x0, R.door[0], R.door[1]);
  const f = zone.floor((S.x0 + S.x1) / 2, (S.z0 + S.z1) / 2, (S.x0 - S.x1) / 2, (S.z1 - S.z0) / 2, 0, (lx) => stairY((S.x0 + S.x1) / 2 + lx)); f.stair = true;
  const n = 14; for (let i = 0; i < n; i++) { const xa = S.x0 - (S.x0 - S.x1) * i / n, xb = S.x0 - (S.x0 - S.x1) * (i + 1) / n, y = stairY(xa); if (y > 0.3) s(xb, xa, 0, y - 0.25, S.z0, S.z1); for (const z of [S.z0, S.z1]) s(xb, xa, 0, stairY(xb) + 1.0, z - 0.06, z + 0.04); }
}

export const INN = {
  id: 'iron-inn', name: 'The Inn in Low Town', within: 'Within the inn in Low Town',
  get door() { return { x: 60.2, z: -100.55, y: Y(), yaw: Math.PI }; },
  stand: [3.2, 4.55, 0], sun: true, air: 0.45,
  step: (x, z, y) => (y < 0.3 && (x > 14.9 || (x > 1.7 && x < 4.7 && z > 3.6)) ? 'step_stone' : 'step_wood'),
  roof: (x, z) => (x < ROOM.x1 ? ROOM.ceil : HALL.eaves + (HALL.ridge - HALL.eaves) * Math.max(0, 1 - Math.abs(z) / HALL.z)),
  plan: [[HALL.x0, -HALL.z, HALL.x1, HALL.z], [ROOM.x0, ROOM.z0, ROOM.x1 + 0.2, ROOM.z1]],
  light: { day: { ambI: 2.0, sunI: 6 }, night: { ambI: 0.85 } },
  build,
  jumps: () => ({
    'ironhaven-inn': { name: 'Ironhaven: the inn', what: 'inside the great inn in Low Town, at dusk; its room to rent is up the stair', hour: 18.2, zone: 'iron-inn', say: 'The inn in Low Town.', at: [1.0, 1.2, -Math.PI / 2], y: 0, setup() {} },
    'ironhaven-inn-door': { name: 'Ironhaven: the inn’s door', what: 'on the street before the inn’s door, to go in and come out', hour: 18, zone: 'ironhaven', say: 'The door is up the steps.', at: [60.2, -96, 0], setup() {} },
  }),
};
