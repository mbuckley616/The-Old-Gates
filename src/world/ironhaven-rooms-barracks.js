/* global THREE */
/* Ironhaven: Sergeant Mord's Barracks, inside (Session 3575). The row is `ironhaven-rooms.js`'s; the building is
   `ironhaven-garrison-barracks.js`'s, and this keeps to it. The frame is its north range's own: x east from the middle of
   the great door, z south from the range's front (the gatehouse stands 2.6 m forward of it), the floor at 0, which is the top
   of the door's two steps. The bays, the windows on both sides, the three great lights over the door and the walls' height
   are where the outside has them.

     the mess      the gatehouse, 17 m by 15 and open to its beams at 13.6: the great hearth with the pot over it, eight
                   trestles in two rows with a bowl, a mug and a spoon at every place, and dice left on one of them
     the bunks     the west range: a groined vault on a row of pillars, eight bays; thirty-one double bunks, each with two
                   chests and two helms at its foot, and not everything in its row
     the armoury   five bays of the east range: arms on racks and walls, and six straw men in a line down the middle, for the sword
     the guard     the last three bays: a table with the keys on it, and two cells with barred doors, one of them open

   Nobody is in it and nothing said. Nothing on a rack, a table or a bed can be taken, and there is no chest that opens.
   Every number is a first guess but the building's own */
import { DRILL } from './ironhaven-garrison-barracks.js';
import { Joiner, W, SURF, roll } from './ironhaven-rooms-joinery.js';

const FLOOR = 0.36, B = (45 - 9.5) / 8, MESS = { x: 8.7, z0: -13.2, z1: 1.8, top: 13.6, door: [-10.1, -7.3] }, WING = { in: 9.9, out: 44.2, z0: -13.2, z1: -4.2, mid: -8.7, ys: 2.5, rise: 2.2 }, GUARD = 9.5 + 5 * B;
const bay = (i) => 9.5 + B * (i + 0.5);   /* the middle of the i-th bay from the gatehouse, either way */
const shutS = (e, i) => (e > 0 ? i % 4 === 1 : (7 - i) % 4 === 1);   /* the bays whose south side has a door to the arcade and no window */
const RED = 0x5e2a24, CLOTH = 0x4a2a26, WOOL = 0x5a5a56, LIME = 0x8c887e, STRAW = 0x5e533a, TAPE = 0x9a8450;

function build(g, zone) {
  const K = new Joiner(zone, 3575);
  const lamps = (e) => { const L = []; for (let i = 0; i < 8; i++) L.push({ x: e * (bay(i) + (i % 2 ? 0.6 : -0.6)), y: 2.9, z: i % 2 ? -6.3 : -11, r: 3 }); return L; };
  const messL = [{ x: 0, y: 1.4, z: -10.6, r: 5.5 }, { x: 0, y: 5.6, z: -2.4, r: 4.6 }, { x: 0, y: 5.6, z: -8.2, r: 4.6 }, ...[-1, 1].flatMap((e) => [{ x: e * 8.2, y: 3, z: -6, r: 2.4 }, { x: e * 8.2, y: 3, z: -11.2, r: 2.4 }, { x: e * 8.2, y: 3, z: 0.3, r: 2.4 }]), { x: 0, y: 11, z: 2, r: 4 }];
  const westL = [{ x: -42.6, y: 1.2, z: WING.mid, r: 4.2 }, ...lamps(-1)], eastL = [{ x: 24, y: 2.8, z: -8, r: 2 }, ...lamps(1)];
  K.lit(messL, 0.34); messShell(K); K.lit(westL, 0.4); wingShell(K, -1); K.lit(eastL, 0.4); wingShell(K, 1);
  K.lit(messL, 0.34); mess(K); K.lit(westL, 0.4); bunks(K); K.lit(eastL, 0.4); armoury(K); guard(K);
  const out = K.done(g, 'iron-barracks'); out.spots = []; return out;
}

/* ---------------- the building ---------------- */
function messShell(K0) {
  const m = MESS, side = [2.04, 4.84], great = [8.84, 13.45];
  K0.shellOf((K) => {
    const { M } = K, stone = () => M.ink(W.stone, SURF.stone, 0);
    stone(); K.wall(-m.x, m.x, 0, 7.6, m.z1, -1, [-6.2, 6.2].map((x) => [x - 0.6, x + 0.6, ...side]), 0.8); K.wall(-m.x, m.x, 7.6, m.top + 0.3, m.z1, -1, [-4.8, 0, 4.8].map((x) => [x - 1.15, x + 1.15, ...great]), 0.8);
    for (const x of [-6.2, 6.2]) K.head(x, 0.6, side[1] - 1.2, side[1], m.z1, -1, 0.8, { point: true }); stone(); for (const x of [-4.8, 0, 4.8]) K.head(x, 1.15, great[1] - 2.3, great[1], m.z1, -1, 0.8, { point: true, n: 12 });
    stone(); K.wall(-m.x, m.x, 0, m.top + 0.3, m.z0, 1, [], 0.8);
    for (const e of [-1, 1]) { const d = m.door, h = e < 0 ? [-d[1], -d[0]] : d, c = (h[0] + h[1]) / 2, a = e < 0 ? [-m.z1, -m.z0] : [m.z0, m.z1]; K.at(e * m.x, 0, 0, -e * Math.PI / 2); stone(); K.wall(a[0], a[1], 0, m.top + 0.3, 0, 1, [[h[0], h[1], 0, 3.5, true]], 1.19); K.head(c, 1.4, 2.1, 3.5, 0, 1, 1.19, { ring: 0.3 }); K.at(0, 0, 0); }
    /* the ceiling's boards, and the roof over them that keeps the sun out */
    K.ink(W.board2, SURF.wood, 0); K.sheet([-m.x, m.top, m.z0], [2 * m.x, 0, 0], [0, 0, m.z1 - m.z0], [0, -1, 0], 1.5); K.sheet([-m.x - 1.2, m.top + 0.35, m.z0 - 0.8], [2 * m.x + 2.4, 0, 0], [0, 0, m.z1 - m.z0 + 1.6], [0, 1, 0], 9);
  });
  const K = K0; for (const x of [-6.2, 6.2]) K.window([x - 0.6, x + 0.6, ...side], m.z1, -1, { th: 0.8, lights: 2 }); for (const x of [-4.8, 0, 4.8]) K.window([x - 1.15, x + 1.15, ...great], m.z1, -1, { th: 0.8, lights: 3, badge: [0x9a2c20, 0xc8902c, 0x9a2c20] });
  /* what is solid of it: its walls, and over the two ways out of it */
  const s = 0.1;   /* a hand inside the plaster, so that the lens, which stops at it, is never in the wall */
  K.solid(-10.5, 10.5, -1, 15, m.z1 - s, m.z1 + 1); K.solid(-10.5, 10.5, -1, 15, m.z0 - 1, m.z0 + s); for (const e of [-1, 1]) { K.solid(e * (m.x - s), e * (m.x + 1.2 + s), -1, 15, m.z0, m.door[0]); K.solid(e * (m.x - s), e * (m.x + 1.2 + s), -1, 15, m.door[1], m.z1 + 0.2); K.solid(e * m.x, e * (m.x + 1.2), 3.3, 15, m.door[0], m.door[1]); }
}
function wingShell(K0, e) {
  const w = WING, holesS = [], holesN = [];
  for (let i = 0; i < 8; i++) { const x = e * bay(i); if (!shutS(e, i)) holesS.push([x - 0.5, x + 0.5, 1.09, 2.79]); holesN.push([x - 0.4, x + 0.4, 1.24, 2.44]); }
  const a = Math.min(e * w.in, e * w.out), b = Math.max(e * w.in, e * w.out);
  K0.shellOf((K) => {
    const { M } = K, stone = () => M.ink(W.stone, SURF.stone, 0);
    stone(); K.wall(a, b, 0, 5, w.z1, -1, holesS, 0.8); K.wall(a, b, 0, 5, w.z0, 1, holesN, 0.8);
    K.at(e * w.out, 0, 0, -e * Math.PI / 2); stone(); if (e < 0) K.wall(-w.z1, -w.z0, 0, 5, 0, 1, [], 0.8); else K.wall(w.z0, w.z1, 0, 5, 0, 1, [], 0.8);
    /* the wing's own face of the wall between it and the mess */
    K.at(e * w.in, 0, 0, e * Math.PI / 2); stone(); { const d = MESS.door, h = e < 0 ? d : [-d[1], -d[0]]; K.wall(e < 0 ? w.z0 : -w.z1, e < 0 ? w.z1 : -w.z0, 0, 5, 0, 1, [[h[0], h[1], 0, 3.5, true]], 0.005); K.head((h[0] + h[1]) / 2, 1.4, 2.1, 3.5, 0, 1, 0.005, { ring: 0.3 }); } K.at(0, 0, 0);
    /* the vault */
    for (let i = 0; i < 8; i++) for (const [z0, z1] of [[w.z0, w.mid], [w.mid, w.z1]]) K.groin(e * bay(i) - B / 2, e * bay(i) + B / 2, z0, z1, w.ys, w.rise, LIME, W.dress);
    M.ink(W.dress, SURF.slab, 0.05); for (let i = 0; i <= 8; i++) { const x = e * (9.5 + B * i); if (i) for (const [z0, z1] of [[w.z0, w.mid], [w.mid, w.z1]]) K.arcRib([x, z0], [x, z1], w.ys, w.rise); if (i < 8) K.arcRib([x, w.mid], [x + e * B, w.mid], w.ys, w.rise); }
    /* over the vault, and over the arcade's walk outside: what keeps the sun out */
    M.ink(W.dark, SURF.plain, 0); K.sheet([a - 1, 5.05, -14], [b - a + 2, 0, 0], [0, 0, 14], [0, 1, 0], 20); K.sheet([a - 1, 5.0, -3.4], [b - a + 2, 0, 0], [0, 0, 3.4], [0, -1, 0], 20);
  });
  const K = K0; for (const h of holesS) K.window(h, w.z1, -1, { th: 0.8, lights: 2 }); for (const h of holesN) K.window(h, w.z0, 1, { th: 0.8, lights: 1 });
  for (let i = 1; i < 8; i++) if (!(e > 0 && i === 5)) { K.pillar(e * (9.5 + B * i), w.mid, 0.25, w.ys); K.round(e * (9.5 + B * i), w.mid, 0.72, 2.95, 5); }
  K.M.ink(W.dress, SURF.slab, 0.04); for (let i = 0; i <= 8; i++) for (const [z, s] of [[w.z0, 1], [w.z1, -1]]) { const x = Math.max(w.in + 0.05, Math.min(w.out - 0.05, 9.5 + B * i)) * e; for (const [r, y0, y1] of [[0.24, w.ys - 0.12, w.ys + 0.02], [0.18, w.ys - 0.28, w.ys - 0.12], [0.1, w.ys - 0.42, w.ys - 0.28]]) K.b(x - r, x + r, y0, y1, z, z + s * r); }
  K.solid(a - 1, b + 1, -1, 5, w.z1 - 0.1, w.z1 + 0.8); K.solid(a - 1, b + 1, -1, 5, w.z0 - 0.8, w.z0 + 0.1); K.solid(e * (w.out - 0.1), e * (w.out + 0.8), -1, 5, w.z0 - 1, w.z1 + 1);
  /* the shut doors to the arcade */
  K.at(0, 0, w.z1, Math.PI); for (let i = 0; i < 8; i++) if (shutS(e, i)) { K.door(-e * bay(i), 0, 0, 0.75, 2.34, { stone: true }); K.ink(W.oak3, SURF.wood, 0.05).b(-e * bay(i) - 0.98, -e * bay(i) + 0.98, 1.2, 1.34, 0.09, 0.17); } K.at(0, 0, 0);
  /* the floor, of worn flags */
  K.M.ink(0x57534c, SURF.slab, 0); K.sheet([e > 0 ? w.in - 1.2 : -w.out, 0, w.z0], [w.out - w.in + 1.2, 0, 0], [0, 0, w.z1 - w.z0], [0, 1, 0]);
}

/* ---------------- the mess ---------------- */
function mess(K) {
  const m = MESS, { M } = K;
  M.ink(0x5c5850, SURF.slab, 0); K.sheet([-m.x, 0, m.z0], [2 * m.x, 0, 0], [0, 0, m.z1 - m.z0], [0, 1, 0]);
  /* the great door, shut behind you: planks up into its pointed head, and a bar */
  { const hw = 2.2, ys = 1.28, yt = 5.9, n = 20, at = (x) => ys + (yt - ys) * Math.pow(Math.max(0, 1 - (x / hw) * (x / hw)), 1 / 1.75), z = m.z1;
    for (let i = 0; i < n; i++) { const a = -hw + 2 * hw * i / n, b = a + 2 * hw / n; K.ink(i % 2 ? W.oak3 : W.board2, SURF.wood, 0.1); const ya = at(a), yb = at(b); K.Q([a + 0.004, 0, z - 0.1], [b - 0.004, 0, z - 0.1], [b - 0.004, yb, z - 0.1], [a + 0.004, ya, z - 0.1], [0, 0, -1], 0.75, 0.75, 1, 1); }
    M.ink(W.dress, SURF.slab, 0.04); const P = []; for (let i = 0; i <= 16; i++) { const k = i / 16 * 2 - 1, u = 1 - Math.abs(k); P.push([Math.sign(k) * (hw + 0.17) * Math.sqrt(Math.max(0, 1 - Math.pow(u, 1.75))), ys + (yt + 0.15 - ys) * u, z - 0.08]); } K.bend([[-hw - 0.17, 0, z - 0.08], ...P, [hw + 0.17, 0, z - 0.08]], 0.36, 0.34);
    M.ink(W.iron, SURF.plain, 0.02); for (const y of [0.55, 2.0, 3.4]) for (const e of [-1, 1]) { const x1 = Math.min(hw, hw * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (y - ys) / (yt - ys)), 1.75)))) - 0.03; K.b(e * 0.25, e * x1, y - 0.05, y + 0.05, z - 0.125, z - 0.1); } M.ink(W.dark, SURF.plain, 0); K.b(-0.012, 0.012, 0, yt - 0.1, z - 0.108, z - 0.1);
    M.ink(W.iron, SURF.plain, 0.02); for (const e of [-1, 1]) K.b(e * 0.16 - 0.04, e * 0.16 + 0.04, 1.0, 1.25, z - 0.17, z - 0.1); K.solid(-2.6, 2.6, 0, 6, z - 0.14, z + 0.1); K.ink(W.board, SURF.wood, 0.1); K.beam([2.75, 0.02, z - 0.35], [2.55, 2.6, z - 0.14], 0.14, 0.1); }   /* its bar stands beside it: it is day, and the garrison is out */
  /* the great hearth */
  K.at(0, 0, m.z0); const shelf = K.chimney(0, 3.1, 1.6, m.top, 2.2, 2.5, 1.9, { taper: 0.66, shelf: 0.34 });
  for (const x of [-2.4, -1.9, 1.75, 2.35]) K.candle(x, shelf, 1.75, 0.2); K.jug(-1.2, shelf, 1.75, W.pewter); K.jug(1.1, shelf, 1.76, W.copper); K.helm(0, shelf, 1.74, 0, 1.1); K.plate(-0.6, shelf, 1.72); K.mug(0.55, shelf, 1.74);
  /* the pot: iron, a metre and a half across, on a chain from a beam in the flue */
  { const y = 0.78, z = 0.92; M.ink(W.iron, SURF.plain, 0.04).drum(0, y, z, 0.3, 0.66, 0.26, 16, false, 0.6).drum(0, y + 0.26, z, 0.66, 0.74, 0.34, 16, false, 0.9).drum(0, y + 0.6, z, 0.74, 0.62, 0.2, 16, false, 1).drum(0, y + 0.8, z, 0.62, 0.7, 0.06, 16, false, 1); M.ink(0x7a4a22, SURF.plain, 0.06).drum(0, y + 0.72, z, 0.64, 0.64, 0.02, 16); for (let i = 0; i < 9; i++) M.ink(i % 2 ? 0xa86a2c : 0x6a7a3a, SURF.plain, 0.1).drum(Math.cos(i * 2.4) * 0.09 * (i % 5 + 1), y + 0.735, z + Math.sin(i * 2.4) * 0.09 * (i % 5 + 1), 0.05, 0.03, 0.025, 5);
    M.ink(W.iron2, SURF.plain, 0.02); K.bend([[-0.7, y + 0.82, z], [-0.5, y + 1.25, z], [0, y + 1.42, z], [0.5, y + 1.25, z], [0.7, y + 0.82, z]], 0.04, 0.04); K.beam([0, y + 1.42, z], [0, 2.5, z], 0.05, 0.05); K.beam([0.35, y + 0.74, z + 0.2], [0.72, y + 1.42, z + 0.62], 0.035, 0.035); }
  /* the garrison's sign over the shelf: two halberds crossed behind a round shield, and a helm on it */
  K.sub(0, 0, 1.42, 0, () => { for (const e of [-1, 1]) { K.ink(W.board3, SURF.wood, 0.05); K.beam([e * 1.35, 3.6, 0], [-e * 1.25, 6.3, -0.02], 0.07, 0.05); M.ink(W.steel, SURF.plain, 0.05); const p = (u, v) => { const d = [-2.6 * e, 2.7], l = Math.hypot(...d), f = [d[0] / l, d[1] / l]; return [e * 1.35 + f[0] * u - f[1] * v * e, 3.6 + f[1] * u + f[0] * v * e, 0.05]; }; K.T(p(3.6, -0.09), p(3.6, 0.09), p(4.15, 0), [0, 0, 1]); K.Q(p(3.0, 0), p(3.45, 0), p(3.6, -0.5), p(2.85, -0.5), [0, 0, 1]); K.T(p(3.1, 0), p(3.35, 0), p(3.22, 0.36), [0, 0, 1]); } K.shield(0, 5.0, 0.08, 0.92, RED, 1); K.helm(0, 4.72, 0.3, 0, 2.6); });
  for (const e of [-1, 1]) { K.banner(e * 5.7, 7.15, 0.1, 0.72, 3.1, e < 0 ? W.blue : RED); }
  /* the roster by the door: a board of pegs, and a brass tag for every man who is in */
  K.at(0, 0, m.z1, Math.PI); K.ink(W.oak3, SURF.wood, 0.05); K.b(-3.95 - 0.6, -2.95, 2.0, 2.9, 0, 0.05); K.ink(W.oak); K.b(-4.62, -2.88, 2.9, 2.97, 0, 0.08); K.b(-4.62, -2.88, 1.95, 2.0, 0, 0.08); for (let i = 0; i < 44; i++) { const x = -4.42 + (i % 11) * 0.132, y = 2.78 - ((i / 11) | 0) * 0.21; M.ink(W.iron, SURF.plain, 0).box(x, y, 0.065, 0.006, 0.006, 0.02); if (roll(i, 77) > 0.62) M.ink(W.brass, SURF.plain, 0.05).box(x, y - 0.045, 0.07, 0.028, 0.038, 0.004); } K.at(0, 0, 0);
  /* the cook's side: a block and a board under it, loaves in ranks, the roots for tomorrow, casks, wood for the fire */
  K.at(0, 0, 0); K.table(6.6, -12.55, 1.6, 0.42, 0.86); for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) M.ink(W.bread, SURF.plain, 0.14).drum(5.35 + i * 0.27, 0.86, -12.72 + k * 0.3, 0.12, 0.07, 0.1, 8); M.ink(W.steel, SURF.plain, 0.04).box(7.35, 0.87, -12.3, 0.15, 0.004, 0.022, 0.3); K.ink(W.board3).b(7.1, 7.75, 0.86, 0.885, -12.75, -12.35); for (let i = 0; i < 7; i++) M.ink([0xb0602a, 0x9a8a5a, 0x6a7a3a][i % 3], SURF.plain, 0.1).drum(7.2 + (i % 4) * 0.13, 0.885, -12.66 + (i % 3) * 0.1, 0.045, 0.02, 0.06, 6); K.bucket(5.2, 0, -11.75, 0.2, 0.34, true); K.basket(8.1, 0, -11.75, 0.3, 0.3, 0x8a6a3a);
  K.shelves(5.0, 8.4, m.z0, m.z0 + 0.26, [1.65, 2.1], 0.27, (x, y, z, i) => { M.ink(W.board3, SURF.wood, 0.05); for (let k = 0; k < 4; k++) M.drum(x + 0.06, y + k * 0.032, z + 0.02, 0.07, 0.1, 0.045, 9, false); void i; }); M.ink(W.iron2, SURF.plain, 0.04); for (let i = 0; i < 5; i++) { const x = 5.2 + i * 0.36; K.beam([x, 1.55, m.z0 + 0.16], [x, 1.18, m.z0 + 0.16], 0.014, 0.014); M.drum(x, 1.08, m.z0 + 0.16, 0.02 + i * 0.012, 0.05 + i * 0.012, 0.1, 8, false); }
  for (let i = 0; i < 4; i++) K.barrel(-8.2 + i * 0.86, -12.75, 0.38, 1.05); K.mug(-7.32, 1.05, -12.7); K.jug(-8.15, 1.05, -12.72); for (let i = 0; i < 3; i++) K.sack(-8.25 + i * 0.62, -11.85, 0.27, 0.62); for (let r = 0; r < 5; r++) for (let i = 0; i < 6 - r; i++) { M.ink([0x4a3626, 0x3e2d20, 0x55402c][(i + r) % 3], SURF.wood, 0.1); M.log(-3.9, 0.1 + r * 0.17, -12.95 + i * 0.2 + r * 0.1, 0.095, 0.46, 7); } K.top(-4.36, -3.44, 0.9, -13.05, -11.85);
  /* the trestles, in two rows of four, a bench each side, eight places at each; the last by the west door is where the dice were */
  const T = []; for (const x of [-6.35, -3.15, 3.15, 6.35]) for (const z of [-4.95, -1.35]) T.push([x, z]);
  T.forEach(([x, z], t) => K.sub(x, 0, z, Math.PI / 2, () => {
    const dice = t === 2, h = 0.78; K.table(0, 0, 1.55, 0.44, h); for (const e of [-1, 1]) if (!(dice && e > 0)) K.bench(0, e * 0.76, 1.5);
    if (!dice) for (let i = 0; i < 4; i++) for (const e of [-1, 1]) { const u = -1.14 + i * 0.76; M.ink(W.board3, SURF.wood, 0.06).drum(u, h, e * 0.26, 0.07, 0.115, 0.06, 10, false).drum(u, h + 0.03, e * 0.26, 0.09, 0.09, 0.004, 10); K.ink(W.oak3).b(u + 0.14, u + 0.155, h, h + 0.01, e * 0.26 - 0.09, e * 0.26 + 0.07); K.mug(u - 0.2, h, e * 0.2); }
    if (!dice) for (const u of [-0.76, 0.76]) { K.plate(u, h, 0, 1); K.candle(u + 0.3, h, 0, 0.18); }
    else { /* a game broken off: the cups, the dice, what was staked, a stool gone over, and a cloak left on the bench */
      K.sub(0.3, 0, 0.78, 0.2, () => { K.ink(W.oak3, SURF.wood, 0.1); K.b(-1.5, 1.5, 0.41, 0.46, -0.16, 0.16); K.ink(W.oak); for (const q of [-1.2, 1.2]) K.b(q - 0.035, q + 0.035, 0, 0.41, -0.13, 0.13); K.top(-1.5, 1.5, 0.46, -0.16, 0.16); K.heap(0.8, 0.46, 0, 0.36, 0.17, 0.09, WOOL, 3); K.hung([0.52, 0.49, 0.175], [1.08, 0.49, 0.175], 0.4, WOOL, 3); });
      const die = (x, z, a) => { M.ink(0xe6dcc0, SURF.plain, 0.02).box(x, h + 0.028, z, 0.028, 0.028, 0.028, a, 1); M.ink(W.dark, SURF.plain, 0); for (const [u, v] of [[-0.012, -0.012], [0.012, 0.012], [0, 0]]) M.box(x + u, h + 0.0565, z + v, 0.005, 0.001, 0.005, a, 1); }; die(0.05, 0.02, 0.4); die(0.17, -0.07, 1.1); die(-0.06, -0.1, 0.1);
      M.ink(W.leather, SURF.plain, 0.05).drum(0.34, h, 0.08, 0.055, 0.045, 0.11, 9); M.log(-0.36, h + 0.05, 0.12, 0.05, 0.055, 9, 0.5); for (let i = 0; i < 12; i++) M.ink(i % 4 ? 0xa07840 : 0xa8a8a0, SURF.plain, 0.08).drum(-0.02 + 0.28 * Math.cos(i * 2.1) * (0.4 + i % 3 * 0.3), h, 0.0 + 0.2 * Math.sin(i * 1.7), 0.02, 0.02, 0.008 + (i % 3) * 0.008, 8);
      K.mug(0.62, h, 0.2); K.mug(-0.66, h, -0.18); K.mug(0.5, h, -0.26); K.jug(-0.2, h, -0.28); M.ink(0x3a2418, SURF.plain, 0).drum(-0.72, h + 0.001, 0.12, 0.13, 0.12, 0.002, 11); M.ink(W.pewter, SURF.plain, 0.03).log(-0.85, h + 0.045, 0.14, 0.047, 0.06, 8, 0.7); K.candle(0.0, h, 0.32, 0.07); K.plate(1.1, h, 0.1, 2); K.plate(-1.2, h, -0.1, 0);
      M.ink(W.oak3, SURF.wood, 0.1).log(-1.95, 0.17, 0.75, 0.17, 0.025, 9, 0.5); K.ink(W.oak); for (let i = 0; i < 3; i++) { const a = i * 2.09; K.beam([-1.95 + 0.03, 0.17 + 0.1 * Math.sin(a), 0.75 + 0.1 * Math.cos(a)], [-1.55, 0.17 + 0.16 * Math.sin(a), 0.55 + 0.17 * Math.cos(a)], 0.035, 0.035); } K.solid(-2.1, -1.5, 0, 0.34, 0.45, 0.95); }
  }));
  /* the walls: a band of dressed stone, wall posts up to the beams, long banners between them, shields in a row under them, torches */
  M.ink(W.dress, SURF.slab, 0.04); for (const e of [-1, 1]) K.b(e * m.x, e * (m.x - 0.12), 7.4, 7.68, m.z0, m.z1); K.b(-m.x, m.x, 7.4, 7.68, m.z1 - 0.12, m.z1); K.b(-m.x, -2.1, 7.4, 7.68, m.z0, m.z0 + 0.12); K.b(2.1, m.x, 7.4, 7.68, m.z0, m.z0 + 0.12);
  for (const z of [-11.2, -6.3, -3.1, 0.2]) { K.ink(W.oak, SURF.wood, 0.05); K.beam([-m.x, m.top - 0.3, z], [m.x, m.top - 0.3, z], 0.42, 0.56); for (const e of [-1, 1]) { K.b(e * m.x, e * (m.x - 0.3), 8.2, m.top - 0.5, z - 0.16, z + 0.16); K.bend([[e * (m.x - 0.2), 9.4, z], [e * (m.x - 0.55), 10.8, z], [e * (m.x - 1.3), 12.0, z], [e * (m.x - 2.7), 13.0, z]], 0.24, 0.3); M.ink(W.dress, SURF.slab, 0.04); K.b(e * m.x, e * (m.x - 0.42), 7.95, 8.2, z - 0.25, z + 0.25); K.solid(e * m.x, e * (m.x - 0.42), 7.68, 8.2, z - 0.25, z + 0.25); K.solid(e * m.x, e * (m.x - 0.3), 8.2, m.top - 0.5, z - 0.16, z + 0.16); K.b(e * m.x, e * (m.x - 0.28), 7.68, 7.95, z - 0.17, z + 0.17); K.ink(W.oak, SURF.wood, 0.05); } }
  K.ink(W.oak2, SURF.wood, 0.06); for (let x = -m.x + 0.6; x < m.x; x += 1.03) K.beam([x, m.top - 0.1, m.z0], [x, m.top - 0.1, m.z1], 0.14, 0.18);
  for (const e of [-1, 1]) { K.at(e * m.x, 0, 0, -e * Math.PI / 2); const Z = (z) => (e < 0 ? -z : z); for (const z of [-4.7, -1.45]) K.banner(Z(z), 7.2, 0.1, 0.55, 2.7, z < -4 ? RED : W.blue); for (const z of [-6.05, -3.1, 0.35, -11.3]) { K.sconce(Z(z), 2.9, 0, W.iron); } for (let i = 0; i < 5; i++) K.shield(Z(-5.6 + i * 0.95 + (i > 2 ? 0.6 : 0)), 3.55 + (i === 9 ? 0 : 0), 0.05, 0.36, i % 2 ? W.blue : RED, i % 2); K.at(0, 0, 0); }
  K.at(0, 0, m.z1, Math.PI); for (const e of [-1, 1]) { K.kist(e * 7.6, 0.3, 0.5, 0.26, 0.48, W.oak); K.ink(W.oak3).b(e * 4.0 - 0.75, e * 4.0 + 0.75, 1.72, 1.82, 0, 0.07); for (let i = 0; i < 5; i++) { const x = e * 4.0 - 0.6 + i * 0.3; M.ink(W.iron, SURF.plain, 0).box(x, 1.72, 0.1, 0.012, 0.03, 0.05); if ((i + (e > 0 ? 1 : 0)) % 5 < 3) { K.ink(i % 2 ? RED : CLOTH, SURF.cloth, 0.05); K.b(x - 0.13, x + 0.13, 0.62, 1.68, 0.04, 0.15, 0.7); K.b(x - 0.08, x + 0.08, 1.62, 1.74, 0.04, 0.13); } } K.banner(e * 7.65, 6.9, 0.06, 0.42, 1.6, RED); } K.at(0, 0, 0);
  K.wheel(0, 5.6, -2.3, 1.6, m.top - 0.55, 16); K.wheel(0, 5.6, -8.0, 1.6, m.top - 0.55, 16); K.glows.push({ x: 0, y: 5.2, z: -2.3, r: 0.95, reach: 20 }, { x: 0, y: 5.2, z: -8.0, r: 0.95, reach: 20 });
}

/* ---------------- the bunks ---------------- */
/* a double bunk: its head to the wall at z 0 of its frame, its foot at 2.02; two chests with a helm on each beyond it */
function bunk(K, i) {
  const { M } = K, w = 0.47, L = 2.02, odd = (n) => i === n; K.ink(W.oak, SURF.wood, 0.08);
  for (const e of [-1, 1]) for (const z of [0.05, L - 0.05]) K.b(e * w - 0.04, e * w + 0.04, 0, 1.92, z - 0.04, z + 0.04);
  for (const y of [0.36, 1.3]) { K.ink(W.oak3, SURF.wood, 0.1); for (const e of [-1, 1]) K.b(e * w - 0.025, e * w + 0.025, y - 0.08, y + 0.06, 0.05, L - 0.05); for (const z of [0.05, L - 0.05]) K.b(-w, w, y - 0.08, y + 0.14, z - 0.025, z + 0.025);
    const low = y < 1, bare = odd(9) && low, mess = odd(17) && low; if (bare) { K.ink(W.board2, SURF.wood, 0.1); for (let k = 0; k < 6; k++) K.b(-w + 0.03, w - 0.03, y, y + 0.03, 0.15 + k * 0.3, 0.38 + k * 0.3); M.ink(0xb0a27e, SURF.cloth, 0.05).log(0, y + 0.19, 0.3, 0.16, w - 0.05, 10); M.ink(W.leather, SURF.plain, 0).log(0, y + 0.19, 0.3, 0.166, 0.02, 10); K.sub(0, y + 0.05, 1.25, 0, () => { M.ink(W.steel, SURF.plain, 0.04).box(0, 0, 0.06, 0.024, 0.006, 0.42); M.ink(W.iron2, SURF.plain, 0.03).box(0, 0, -0.38, 0.1, 0.016, 0.018); M.ink(W.leather, SURF.plain, 0.03).box(0, 0, -0.47, 0.016, 0.016, 0.08); M.ink(W.brass, SURF.plain, 0).box(0, 0, -0.565, 0.026, 0.02, 0.022); }); continue; }   /* a bed nobody has now: stripped, and the sword laid on it */
    M.ink(0xb0a27e, SURF.cloth, 0.06); K.b(-w + 0.03, w - 0.03, y, y + 0.12, 0.08, L - 0.08); M.ink(0xc8bfa6, SURF.cloth, 0.03); K.b(-w + 0.09, w - 0.09, y + 0.12, y + 0.21, 0.12, 0.44);
    if (mess) { K.heap(-0.05, y + 0.12, 1.4, 0.4, 0.42, 0.14, RED, 5); K.hung([w + 0.04, y + 0.16, 1.05], [w + 0.04, y + 0.16, 1.7], 0.42, RED, 3); K.heap(w + 0.26, 0, 1.35, 0.3, 0.42, 0.13, RED, 9); }
    else { K.ink(RED, SURF.cloth, 0.05); K.b(-w + 0.01, w - 0.01, y + 0.03, y + 0.15, 0.62, L - 0.09); K.ink(WOOL, SURF.cloth, 0.03); K.b(-w + 0.005, w - 0.005, y + 0.03, y + 0.156, 0.62, 0.78); K.ink(TAPE, SURF.cloth, 0.03); K.b(-w + 0.004, w - 0.004, y + 0.03, y + 0.153, 1.72, 1.77); } }
  K.ink(W.oak3, SURF.wood, 0.06); for (const y of [0.6, 0.9, 1.2]) K.b(-w + 0.06, -w + 0.4, y - 0.02, y + 0.02, L - 0.03, L + 0.02); K.b(-w + 0.38, -w + 0.42, 0.44, 1.36, L - 0.02, L + 0.02);
  K.top(-w - 0.03, w + 0.03, 1.45, 0, L); for (const e of [-1, 1]) K.solid(e * w - 0.04, e * w + 0.04, 0, 1.92, L - 0.09, L);
  for (const e of [-1, 1]) { K.kist(e * 0.245, L + 0.25, 0.215, 0.17, 0.38, (i + e) % 3 ? W.oak3 : W.board2); if (!(odd(9) && e < 0) && !(odd(17) && e > 0)) K.helm(e * 0.245, 0.38, L + 0.25); }
  /* something of its owner's, no two alike down one side */
  const y = 1.45, k = i % 12, o = (a) => a; void o;
  if (k === 0) K.book(0.18, y, 1.0, 0.3, W.blue); else if (k === 1) K.sub(0.1, y + 0.02, 1.15, 0.4, () => { M.ink(0x8a5a2c, SURF.wood, 0.05).drum(0, 0, 0, 0.13, 0.13, 0.07, 12).drum(0, 0, -0.17, 0.095, 0.095, 0.07, 12); K.ink(W.oak2); K.b(-0.022, 0.022, 0.03, 0.065, -0.62, -0.2); K.b(-0.035, 0.035, 0.02, 0.06, -0.74, -0.6); M.ink(W.dark, SURF.plain, 0).drum(0, 0.071, -0.05, 0.035, 0.035, 0.002, 9); });   /* a fiddle */
  else if (k === 2) K.boots(0.2, 0, 2.62, 0.2); else if (k === 3) K.hung([-w, 1.9, 0.6], [-w, 1.9, 1.5], 0.42, 0xb8ae94, 3); else if (k === 4) K.sub(0.2, y, 0.95, 0.5, () => { K.ink(W.board3, SURF.wood, 0.05); K.b(-0.025, 0.025, 0.07, 0.13, -0.09, 0.08); K.b(-0.02, 0.02, 0.1, 0.22, 0.05, 0.09); K.b(-0.018, 0.018, 0.19, 0.23, 0.07, 0.15); for (const a of [-0.07, 0.05]) for (const e of [-1, 1]) K.b(e * 0.018 - 0.007, e * 0.018 + 0.007, 0, 0.08, a, a + 0.014); });   /* a horse cut for a child */
  else if (k === 5) { M.ink(W.leaf, SURF.cloth, 0.2); K.beam([w, 1.88, 1.96], [w, 1.55, 2.0], 0.09, 0.09); M.ink(0xb06a8a, SURF.cloth, 0.2); for (let j = 0; j < 5; j++) M.box(w + 0.05 * Math.cos(j * 1.3), 1.56 + 0.03 * (j % 3), 2.0 + 0.05 * Math.sin(j * 1.3), 0.02, 0.02, 0.02, j); } else if (k === 6) K.sub(0, y, 1.1, 0.2, () => { M.ink(W.board3, SURF.wood, 0.02); K.b(-0.17, 0.17, 0, 0.025, -0.17, 0.17); for (let a = 0; a < 6; a++) for (let c = 0; c < 6; c++) if ((a + c) % 2) { M.ink(W.oak2, SURF.wood, 0).box(-0.14 + a * 0.056, 0.026, -0.14 + c * 0.056, 0.027, 0.001, 0.027); } for (let a = 0; a < 7; a++) M.ink(a % 2 ? W.cream : RED, SURF.plain, 0).drum(-0.14 + (a * 5 % 6) * 0.056, 0.027, -0.14 + (a * 3 % 6) * 0.056, 0.017, 0.012, 0.03, 7); });
  else if (k === 7) { K.ink(W.board3, SURF.wood, 0.04); K.beam([-w - 0.06, 0.02, 1.7], [-w - 0.03, 2.5, 0.25], 0.022, 0.022); M.ink(W.cream, SURF.plain, 0); K.beam([-w - 0.03, 2.5, 0.25], [-w - 0.07, 0.9, 1.25], 0.004, 0.004); } else if (k === 8) { K.basket(0.12, y, 1.1, 0.16, 0.15, 0x9a3a2a); } else if (k === 9) K.sub(0.1, y, 1.0, 0, () => { K.ink(0x4a6a5a, SURF.cloth, 0.06); K.b(-0.16, 0.16, 0, 0.07, -0.13, 0.13); K.ink(0x6a8a72, SURF.cloth, 0.06); K.b(-0.15, 0.15, 0.07, 0.12, -0.12, 0.12); for (const e of [-1, 1]) { K.ink(W.board3); K.beam([e * 0.03, 0.12, -0.1], [e * 0.1, 0.17, 0.16], 0.009, 0.009); } });   /* knitting */
  else if (k === 10) { K.bottle(0.3, y, 0.3); K.mug(0.15, y, 0.62); } else { K.shield(0, 1.62, 2.03, 0.3, W.blue, 1); }
}
function bunks(K) {
  const w = WING, { M } = K; let n = 0;
  for (let i = 0; i < 8; i++) for (const [z, a] of [[w.z0, 0], [w.z1, Math.PI]]) for (const e of [-1, 1]) { const x = -bay(i) + e * 1.42; if (i === 0 && z === w.z1 && e > 0) continue; K.sub(x, 0, z + (a ? -0.03 : 0.03), a, () => bunk(K, n)); n++; }
  /* where the thirty-second should be: a tub to wash in, towels, a glass nailed up */
  { const x = -bay(0) + 1.42; M.ink(W.board, SURF.wood, 0.12).drum(x, 0, -5.0, 0.44, 0.5, 0.55, 14, false); M.ink(W.iron2, SURF.plain, 0.02); for (const y of [0.08, 0.4]) M.drum(x, y, -5.0, 0.47 + y * 0.09, 0.475 + y * 0.09, 0.045, 14, false, 1); M.ink(0x3a545c, SURF.plain, 0).drum(x, 0.44, -5.0, 0.48, 0.48, 0.01, 14); K.solid(x - 0.5, x + 0.5, 0, 0.55, -5.5, w.z1); K.bucket(x + 0.1, 0, -5.9); K.at(0, 0, w.z1, Math.PI); K.hung([-x - 0.6, 1.75, 0.08], [-x - 0.15, 1.75, 0.08], 0.6, 0xc8bfa6, 2); K.picture(-x + 0.3, 1.65, 0, 0.13, 0.18, [0x6a767c, 0x8a989c]); K.at(0, 0, 0); }
  /* the fire at the far end, two forms before it, a line with shirts drying, boots set to warm: not in a row */
  K.at(-w.out, 0, w.mid, Math.PI / 2); const s = K.chimney(0, 1.35, 0.7, 4.6, 0.8, 1.25, 1.0, { taper: 0.8 }); for (const x of [-1.0, 0.95]) K.candle(x, s, 0.85, 0.17); K.jug(0.4, s, 0.85, W.copper); K.mug(-0.4, s, 0.85); K.sword(0, 2.55, 0.62, 1.1); K.shield(0, 2.9, 0.6, 0.42, RED, 1);
  K.bench(-1.75, 1.75, 0.85); K.sub(1.75, 0, 1.9, 0.5, () => K.bench(0, 0, 0.8)); K.boots(0.62, 0.07, 1.05, 2.7); K.boots(-0.5, 0.07, 1.1, 3.3); K.boots(0.15, 0.07, 1.16, 3.0); for (let r = 0; r < 4; r++) for (let i = 0; i < 5 - r; i++) { M.ink([0x4a3626, 0x3e2d20, 0x55402c][(i + r) % 3], SURF.wood, 0.1); M.log(2.0, 0.1 + r * 0.17, 0.2 + i * 0.19 + r * 0.095, 0.095, 0.4, 7); } K.top(1.6, 2.4, 0.72, 0.1, 1.05); K.at(0, 0, 0);
  M.ink(0x9c8658, SURF.thatch, 0); { const x = -(9.5 + 7 * B), y = 2.3; K.beam([x, y, w.mid - 0.25], [x + 0.2, y - 0.08, w.z0 + 2.3], 0.012, 0.012); K.hung([x + 0.03, y - 0.02, w.mid - 0.6], [x + 0.08, y - 0.05, w.mid - 1.15], 0.72, 0xb8ae94, 2); K.hung([x + 0.09, y - 0.05, w.mid - 1.3], [x + 0.14, y - 0.07, w.mid - 1.6], 0.5, 0x7a766a, 2); K.hung([x + 0.15, y - 0.07, w.mid - 1.75], [x + 0.18, y - 0.08, w.mid - 2.05], 0.66, 0xa89e84, 2); }
  /* a lantern on every pillar's crown, by turns; a stool with a draughts game half played; a broom; somebody's cat's dish */
  for (let i = 0; i < 8; i++) K.lantern(-bay(i) - (i % 2 ? 0.6 : -0.6), 2.85, i % 2 ? -6.3 : -11, 1.05, 1); for (const i of [1, 4, 7]) K.glows.push({ x: -bay(i), y: 2.8, z: w.mid, r: 0.62, reach: 12 });
  K.stool(-26.6, -9.4, 0.5); K.stool(-26.1, -8.1, 0.46); K.barrel(-26.0, -8.75 - 0.62 + 0.0, 0.27, 0.62); K.sub(-24.2, 0, -8.32, 0, () => { K.ink(W.board3); K.beam([0, 0.2, 0.12], [0.05, 1.5, 0], 0.028, 0.028); M.ink(STRAW, SURF.thatch, 0.1).drum(-0.01, 0, 0.14, 0.12, 0.04, 0.3, 7); }); M.ink(W.cream, SURF.plain, 0.02).drum(-36.6, 0, -8.35, 0.08, 0.11, 0.035, 10, false).drum(-36.6, 0.015, -8.35, 0.09, 0.09, 0.003, 10);
  /* a banner over the way in, seen as one goes out */
  K.at(-w.in, 0, 0, -Math.PI / 2); for (const z of [-11.6, -5.8]) K.banner(z, 3.9, 0.04, 0.4, 1.35, RED); K.at(0, 0, 0);
}

/* ---------------- the armoury ---------------- */
/* a man of straw on a post, in a frame whose +z he faces: `t` which of them he is */
function strawman(K, t) {
  const { M } = K, lean = t === 4 ? 0.16 : 0; K.ink(W.oak3, SURF.wood, 0.1); K.b(-0.35, 0.35, 0, 0.08, -0.06, 0.06); K.b(-0.06, 0.06, 0, 0.08, -0.35, 0.35); K.beam([0, 0, 0], [lean, 1.75, 0], 0.08, 0.08); K.beam([lean * 0.8 - 0.62, 1.4 + lean * 0.4, 0], [lean * 0.8 + 0.62, 1.4 - lean * 0.4, 0], 0.06, 0.06);
  M.ink(STRAW, SURF.thatch, 0.12).drum(lean * 0.5, 0.72, 0, 0.17, 0.23, 0.36, 9, true, 0.8).drum(lean * 0.7, 1.08, 0, 0.23, 0.2, 0.42, 9, true, 1).drum(lean, 1.56, 0, 0.1, 0.13, 0.14, 8, false).drum(lean, 1.7, 0, 0.13, 0.05, 0.12, 8, true, 1); for (const e of [-1, 1]) { M.drum(lean * 0.8 + e * 0.6, 1.3 - e * lean * 0.4, 0, 0.09, 0.05, 0.17, 6, true); for (let i = 0; i < 4; i++) M.box(lean * 0.8 + e * (0.66 + 0.02 * i), 1.36 - e * lean * 0.4 + 0.03 * (i - 1.5), 0.03 * (i % 3 - 1), 0.07, 0.006, 0.006, e * 0.2 * (i - 1.5)); }
  M.ink(W.leather, SURF.plain, 0.03).drum(lean * 0.58, 1.02, 0, 0.245, 0.245, 0.06, 10, false).drum(lean, 1.55, 0, 0.115, 0.115, 0.04, 8, false);
  if (t !== 2) { K.ink([RED, W.blue, 0, RED, 0x6a624e, W.blue][t] || WOOL, SURF.cloth, 0.06); const c = lean * 0.6; for (const s of [1, -1]) K.Q([c - 0.2, 0.78, s * 0.26], [c + 0.2, 0.78, s * 0.26], [c + 0.17, 1.44, s * 0.235], [c - 0.17, 1.44, s * 0.235], [0, 0, s]); }
  if (t === 1 || t === 5) K.helm(lean, 1.68, 0); if (t === 2) { M.ink(W.dark, SURF.plain, 0); for (const e of [-1, 1]) M.box(e * 0.045, 1.68, 0.125, 0.014, 0.014, 0.006); for (let i = 0; i < 5; i++) M.box(-0.05 + i * 0.025, 1.615 + Math.abs(i - 2) * 0.008, 0.112, 0.01, 0.006, 0.006); }   /* somebody has given one a face */
  /* where the swords have been at them: cuts across the coat, dark in the middle, with the straw coming out */
  for (let i = 0; i < (t === 3 || t === 4 ? 5 : 3); i++) { const q = (k) => roll(t, i, k), x = lean * 0.6 + (q(1) - 0.5) * 0.14, y = 0.9 + (i + q(2) * 0.6) * (t === 3 || t === 4 ? 0.1 : 0.16), a = (q(3) < 0.5 ? -1 : 1) * (0.35 + q(4) * 0.6), l = 0.05 + q(5) * 0.05, dx = Math.cos(a) * l, dy = Math.sin(a) * l; K.ink(0x1c1612, SURF.plain, 0); K.beam([x - dx, y - dy, 0.258], [x + dx, y + dy, 0.258], 0.012, 0.01); M.ink(0x9a865a, SURF.thatch, 0.2); for (let k = 0; k < 5; k++) { const u = (k / 4 - 0.5) * 1.4, v = roll(t, i, k + 9) - 0.5; K.beam([x + dx * u, y + dy * u, 0.255], [x + dx * u + v * 0.08, y + dy * u - 0.02 - 0.05 * Math.abs(v), 0.285 + 0.03 * v], 0.006, 0.006); } }
  K.round(lean * 0.5, 0, 0.27, 0, 1.8);
}
/* a rack along x: `n` hafts leant in it */
function rack(K, x, z, n, kind) { const h = n * 0.2 / 2; K.ink(W.oak, SURF.wood, 0.08); for (const e of [-1, 1]) K.b(x + e * (h + 0.1) - 0.05, x + e * (h + 0.1) + 0.05, 0, 1.5, z, z + 0.12); K.b(x - h - 0.15, x + h + 0.15, 1.38, 1.48, z + 0.02, z + 0.1); K.b(x - h - 0.15, x + h + 0.15, 0, 0.12, z + 0.2, z + 0.52); for (let i = 0; i < n; i++) K.spear(x - h + 0.1 + i * 0.2, z + 0.36, z + 0.09, 2.3 + (kind ? 0.06 : 0), kind); K.solid(x - h - 0.15, x + h + 0.15, 0, 1.5, z, z + 0.5); }
function armoury(K) {
  const w = WING, { M } = K, x0 = w.in, x1 = GUARD - 0.25;
  /* the wall between it and the guard's end, with its way through */
  { const zd = [-7.15, -5.75]; for (const [x, s] of [[x1, -1], [x1 + 0.5, 1]]) { K.at(x, 0, 0, s * Math.PI / 2); M.ink(W.stone, SURF.stone, 0); const h = s > 0 ? [-zd[1], -zd[0]] : zd, a = s > 0 ? [-w.z1, -w.z0] : [w.z0, w.z1]; K.wall(a[0], a[1], 0, 5, 0, 1, [[h[0], h[1], 0, 2.5, true]], s > 0 ? 0.01 : 0.5); K.head((h[0] + h[1]) / 2, 0.7, 1.8, 2.5, 0, 1, s > 0 ? 0.01 : 0.5, { ring: 0.22, n: 8 }); } K.at(0, 0, 0); K.solid(x1, x1 + 0.5, 0, 5, w.z0, zd[0]); K.solid(x1, x1 + 0.5, 0, 5, zd[1], w.z1); K.solid(x1, x1 + 0.5, 2.35, 5, zd[0], zd[1]); }
  /* six men of straw down the middle, on a strip of sand, facing whoever comes to hit them */
  M.ink(0x5e584c, SURF.plaster, 0); K.sheet([x0 + 6.2, 0.012, -7.75], [11.6, 0, 0], [0, 0, 1.5], [0, 1, 0], 0.8); K.ink(W.oak, SURF.wood, 0.06); for (const z of [-7.82, -6.18]) K.b(x0 + 6.1, x0 + 17.9, 0, 0.07, z - 0.05, z + 0.05);
  for (let t = 0; t < 6; t++) K.sub(x0 + 7.2 + t * 1.9, 0, -7.1 + (t === 4 ? 0.12 : 0), 0, () => strawman(K, t));
  for (let i = 0; i < 26; i++) { M.ink(STRAW, SURF.thatch, 0.15).box(x0 + 6.6 + roll(i, 1) * 10.6, 0.02, -7.7 + roll(i, 2) * 1.4, 0.1, 0.004, 0.008, roll(i, 3) * 3); }
  /* the north side: racks in the bays, and on the wall between the windows swords in ranks, shields over them */
  for (let i = 0; i < 5; i++) { const x = bay(i); K.sub(0, 0, w.z0, 0, () => { rack(K, x - 1.0, 0.02, 7, i % 2); rack(K, x + 1.0, 0.02, 7, i % 2); if (i < 4) { const c = x + B / 2; void c; } }); }
  /* the south side: swords on pegged boards, helms on shelves, bows; mail on its stands */
  K.at(0, 0, w.z1, Math.PI); for (const i of [0, 2, 3, 4]) { const x = -bay(i); for (const e of [-1, 1]) { const c = x + e * 1.42; if (i === 0 || i === 3) { K.ink(W.oak, SURF.wood, 0.08); K.b(c - 0.72, c + 0.72, 1.62, 1.74, 0, 0.09); K.b(c - 0.72, c + 0.72, 0.62, 0.7, 0, 0.09); for (let k = 0; k < 7; k++) K.sword(c - 0.57 + k * 0.19, 1.62, 0.13, 1.05); K.solid(c - 0.72, c + 0.72, 0.5, 1.85, 0, 0.16); K.kist(c, 0.3, 0.6, 0.25, 0.44, W.oak); }
    else { K.shelves(c - 0.72, c + 0.72, 0.02, 0.42, [0.5, 1.02, 1.54, 2.0], 0.29, null); for (const y of [0.5, 1.02, 1.54]) for (let k = 0; k < 4; k++) if (!(i === 2 && e > 0 && y === 1.02 && k === 2)) K.helm(c - 0.51 + k * 0.34, y, 0.23); K.solid(c - 0.76, c + 0.76, 0, 2.2, 0, 0.44); } } }
  for (const e of [-1, 1]) { const c = -bay(1) + e * 1.5; for (let k = 0; k < 4; k++) K.shield(c - 0.0 + (k % 2 ? 0.27 : -0.27), 1.0 + ((k / 2) | 0) * 0.72, 0.05, 0.31, (k + (e > 0)) % 2 ? W.blue : RED, k % 2); }
  K.at(0, 0, 0);
  /* mail and tabards on stands, three and three, between the pillars; the bows in their barrel; the grindstone; a helm being mended */
  for (let i = 0; i < 6; i++) K.sub(12.1 + (i % 3) * 0.0 + (i > 2 ? 17.6 : 0), 0, -10.7 + (i % 3) * 1.35 - (i > 2 ? 0.0 : 0), i > 2 ? -Math.PI / 2 : Math.PI / 2, () => { K.ink(W.oak3); K.b(-0.3, 0.3, 0, 0.06, -0.05, 0.05); K.b(-0.05, 0.05, 0, 0.06, -0.3, 0.3); K.b(-0.03, 0.03, 0, 1.6, -0.03, 0.03); K.b(-0.26, 0.26, 1.4, 1.46, -0.03, 0.03); M.ink(0x5c6268, SURF.thatch, 0.08).drum(0, 0.68, 0, 0.27, 0.22, 0.42, 10, false).drum(0, 1.1, 0, 0.22, 0.24, 0.22, 10, false).drum(0, 1.32, 0, 0.24, 0.09, 0.16, 10, false); for (const e of [-1, 1]) M.drum(e * 0.27, 1.05, 0, 0.09, 0.08, 0.32, 7, true); K.ink(i % 2 ? W.blue : RED, SURF.cloth, 0.05); for (const s of [1, -1]) K.Q([-0.15, 0.56, s * 0.285], [0.15, 0.56, s * 0.285], [0.13, 1.4, s * 0.225], [-0.13, 1.4, s * 0.225], [0, 0, s]); M.ink(W.leather, SURF.plain, 0).drum(0, 0.96, 0, 0.3, 0.3, 0.05, 10, false); K.helm(0, 1.55, 0); K.round(0, 0, 0.3, 0, 1.75); });
  K.barrel(29.9, -5.0, 0.3, 0.75); for (let i = 0; i < 9; i++) { const a = i * 2.3, c = 29.9 + Math.cos(a) * 0.16, d = -5.0 + Math.sin(a) * 0.16; K.ink(W.board3, SURF.wood, 0.06); K.beam([c, 0.7, d], [c + Math.cos(a) * 0.08, 1.35, d + Math.sin(a) * 0.08], 0.012, 0.012); M.ink(i % 3 ? W.cream : RED, SURF.plain, 0.03).box(c + Math.cos(a) * 0.07, 1.29, d + Math.sin(a) * 0.07, 0.022, 0.06, 0.004, a); }
  K.sub(23.4, 0, -10.4, 0.3, () => { K.ink(W.oak, SURF.wood, 0.08); for (const e of [-1, 1]) { K.beam([-0.4, 0, e * 0.16], [-0.1, 0.72, e * 0.16], 0.07, 0.07); K.beam([0.4, 0, e * 0.16], [0.1, 0.72, e * 0.16], 0.07, 0.07); K.b(-0.55, 0.55, 0.36, 0.43, e * 0.16 - 0.03, e * 0.16 + 0.03); } M.ink(0x8a867a, SURF.stone, 0.05); K.sub(0, 0.72, 0, Math.PI / 2, () => M.log(0, 0, 0, 0.36, 0.07, 18)); M.ink(W.iron, SURF.plain, 0); K.beam([0, 0.72, 0.1], [0, 0.72, 0.32], 0.03, 0.03); K.beam([0, 0.72, 0.32], [0.14, 0.58, 0.32], 0.03, 0.03); K.solid(-0.5, 0.5, 0, 1.05, -0.2, 0.2); K.bucket(0.85, 0, 0.1, 0.17, 0.26, true); });
  K.table(18.6, -10.35, 0.95, 0.4, 0.84); { const y = 0.84; K.helm(18.4, y, -10.3, 0.7); M.ink(W.iron2, SURF.plain, 0.04).box(18.85, y + 0.03, -10.2, 0.05, 0.03, 0.03, 0.4); K.ink(W.board3).b(18.9, 19.15, y + 0.015, y + 0.04, -10.32, -10.29); for (let i = 0; i < 9; i++) M.ink(W.brass, SURF.plain, 0.05).drum(18.0 + (i * 3 % 7) * 0.05, y, -10.45 + (i % 4) * 0.05, 0.009, 0.004, 0.012, 5); K.candle(17.95, y, -10.15, 0.12); K.coil(19.25, y, -10.5, 0.1, false, W.leather); K.mug(17.85, y, -10.55); K.stool(18.5, -9.55, 0.5); }
  for (let i = 0; i < 5; i++) K.lantern(bay(i) + (i % 2 ? 0.6 : -0.6), 2.85, i % 2 ? -6.3 : -11, 1.05, 1); K.glows.push({ x: bay(1), y: 2.8, z: w.mid, r: 0.62, reach: 12 }, { x: bay(3) + 0.8, y: 2.8, z: w.mid, r: 0.62, reach: 12 });
  K.at(w.in, 0, 0, Math.PI / 2); for (const z of [11.6, 5.8]) K.banner(z, 3.9, 0.04, 0.4, 1.35, W.blue); K.at(0, 0, 0);
}

/* ---------------- the guard's end, and the two cells ---------------- */
function guard(K) {
  const w = WING, { M } = K, x0 = GUARD + 0.25, xc = [GUARD + B, GUARD + 2 * B, w.out], z = w.mid;
  /* bars from one stone jamb to the next along x, and the wall over them */
  const bars = (a, b, at) => { const n = Math.round((b - a) / 0.135); M.ink(W.iron, SURF.plain, 0.05); for (let i = 0; i <= n; i++) M.drum(a + (b - a) * i / n, 0.02, at, 0.017, 0.017, 2.38, 6, false); for (const y of [0.1, 1.15, 2.28]) K.b(a, b, y - 0.03, y + 0.03, at - 0.015, at + 0.015); };
  const door = 1.0; for (let c = 0; c < 2; c++) { const a = xc[c] + 0.15, b = xc[c + 1] - (c ? 0 : 0.15), d = a + 1.55;
    M.ink(W.stone, SURF.stone, 0); K.at(0, 0, z + 0.15); K.wall(a - 0.3, b + 0.15, 2.4, 5, 0, 1, [], 0.3); K.at(0, 0, 0); M.ink(W.dress, SURF.slab, 0.04); K.b(a - 0.3, b + 0.15, 2.38, 2.52, z - 0.2, z + 0.2); K.solid(a - 0.3, b + 0.15, 2.35, 5, z - 0.16, z + 0.16);
    bars(a, d, z); bars(d + door, b, z); K.solid(a - 0.1, d, 0, 2.4, z - 0.05, z + 0.05); K.solid(d + door, b + 0.1, 0, 2.4, z - 0.05, z + 0.05); M.ink(W.iron, SURF.plain, 0.03); for (const x of [d, d + door]) K.b(x - 0.035, x + 0.035, 0, 2.4, z - 0.035, z + 0.035);
    K.sub(d, 0, z, c ? 0 : -1.9, () => { bars(0.06, door - 0.06, 0); M.ink(W.iron2, SURF.plain, 0.03); K.b(door - 0.2, door - 0.03, 1.02, 1.28, -0.05, 0.05); K.solid(0.03, door - 0.03, 0, 2.4, -0.04, 0.04); });
    /* the wall between them, and inside: a board on chains, a blanket, straw, a bucket, and the days cut in the stone */
    if (!c) { for (const s of [-1, 1]) { K.at(xc[1] + s * 0.15, 0, 0, s * Math.PI / 2); M.ink(W.stone2, SURF.stone, 0); K.wall(s > 0 ? -z : w.z0, s > 0 ? -w.z0 : z, 0, 5, 0, 1, [], 0.01); } K.at(0, 0, 0); K.solid(xc[1] - 0.15, xc[1] + 0.15, 0, 5, w.z0, z); }
    const y = 0.48; K.ink(W.board2, SURF.wood, 0.12); K.b(b - 0.85, b, y - 0.06, y, w.z0 + 0.35, w.z0 + 2.3); M.ink(W.iron2, SURF.plain, 0); for (const q of [w.z0 + 0.5, w.z0 + 2.15]) K.beam([b - 0.8, y, q], [b, 1.35, q], 0.02, 0.02); K.top(b - 0.85, b, y, w.z0 + 0.35, w.z0 + 2.3); K.ink(WOOL, SURF.cloth, 0.08); if (c) K.heap(b - 0.42, y, w.z0 + 1.6, 0.38, 0.66, 0.12, WOOL, 12); else K.b(b - 0.8, b - 0.3, y, y + 0.12, w.z0 + 0.5, w.z0 + 0.9);
    K.bucket(a + 0.35, 0, w.z0 + 0.4, 0.17, 0.3); M.ink(STRAW, SURF.thatch, 0.15); for (let i = 0; i < 46; i++) M.box(a + 0.4 + roll(i, c, 5) * (b - a - 1.6), 0.012 + roll(i, c, 8) * 0.03, w.z0 + 0.5 + roll(i, c, 6) * 2.6, 0.14, 0.006, 0.01, roll(i, c, 7) * 3.1);
    M.ink(0x3a3732, SURF.plain, 0); K.at(a - (c ? 0 : 0.3) + 0.0, 0, 0, Math.PI / 2); if (c) for (let i = 0; i < 23; i++) { const u = -z + 1.0 + (i % 12) * 0.075 + ((i % 12) / 5 | 0) * 0.05, v = 1.45 - ((i / 12) | 0) * 0.26; K.b(u - 0.006, u + 0.006, v - 0.08, v + 0.08, 0.0, 0.004, 1); } K.at(0, 0, 0);
    K.M.ink(W.iron, SURF.plain, 0); const wx = c ? GUARD + 2.5 * B : GUARD + 1.5 * B; for (let i = 0; i < 4; i++) M.box(wx - 0.27 + i * 0.18, 1.84, w.z0 - 0.12, 0.014, 0.6, 0.014); }
  /* its west end wall is the bay's own: the jamb of the first cell */
  for (const s of [-1, 1]) { K.at(xc[0] + s * 0.15, 0, 0, s * Math.PI / 2); M.ink(W.stone2, SURF.stone, 0); K.wall(s > 0 ? -z : w.z0, s > 0 ? -w.z0 : z, 0, 5, 0, 1, [], 0.01); } K.at(0, 0, 0); K.solid(xc[0] - 0.15, xc[0] + 0.15, 0, 5, w.z0, z); M.ink(W.dress, SURF.slab, 0.04); for (const x of xc.slice(0, 2)) K.b(x - 0.2, x + 0.2, 0, 2.5, z - 0.2, z + 0.2); K.solid(xc[0] - 0.2, xc[0] + 0.2, 0, 2.5, z - 0.2, z + 0.2); K.solid(xc[1] - 0.2, xc[1] + 0.2, 0, 2.5, z - 0.2, z + 0.2);
  /* the sergeant's corner, in the bay beside the cells: a bed made square, a chest, one shelf, a sword; and a small painted ship */
  K.sub(x0 + 0.55, 0, w.z0 + 0.1, 0, () => { K.ink(W.oak, SURF.wood, 0.06); for (const e of [-1, 1]) for (const q of [0.04, 2.0]) K.b(e * 0.46 - 0.04, e * 0.46 + 0.04, 0, q < 1 ? 1.05 : 0.7, q - 0.04, q + 0.04); K.b(-0.46, 0.46, 0.25, 0.42, 0, 2.04); K.b(-0.46, 0.46, 0.42, 0.95, 0, 0.05); K.ink(W.cream, SURF.cloth, 0.03); K.b(-0.42, 0.42, 0.42, 0.54, 0.06, 1.98); K.b(-0.33, 0.33, 0.54, 0.64, 0.1, 0.45); K.ink(W.blue, SURF.cloth, 0.04); K.b(-0.47, 0.47, 0.36, 0.57, 0.7, 1.96); K.top(-0.48, 0.48, 0.57, 0, 2.04); K.solid(-0.48, 0.48, 0, 1.0, 0, 0.08); K.kist(0, 2.4, 0.42, 0.24, 0.46, W.oak); K.helm(0, 0.46, 2.4, 0, 1.05); });
  K.at(0, 0, w.z0, 0); K.shelves(x0 + 2.75, x0 + 3.75, 0, 0.24, [1.5], 0.4, null); K.book(x0 + 2.95, 1.5, 0.12, 0.1, W.green); K.book(x0 + 2.97, 1.545, 0.12, 0.3, RED); { const x = x0 + 3.42; K.ink(W.board3, SURF.wood, 0.03); K.b(x - 0.17, x + 0.17, 1.52, 1.58, 0.08, 0.17); M.ink(RED, SURF.plain, 0).box(x, 1.535, 0.125, 0.16, 0.012, 0.05); K.ink(W.oak); K.beam([x, 1.58, 0.125], [x, 1.88, 0.125], 0.012, 0.012); M.ink(W.cream, SURF.cloth, 0.02); for (const s of [1, -1]) K.Q([x - 0.12, 1.62, 0.125 + s * 0.004], [x + 0.12, 1.62, 0.125 + s * 0.004], [x + 0.09, 1.82, 0.125 + s * 0.004], [x - 0.09, 1.82, 0.125 + s * 0.004], [0, 0, s]); } K.at(0, 0, 0);
  /* the guard's table: the book, the keys, a supper; a brazier to sit by, cloaks and swords on the wall */
  const tx = GUARD + 1.55 * B, tz = -5.75; K.table(tx, tz, 0.85, 0.42, 0.78, { trestle: false }); K.open(tx - 0.3, 0.78, tz, 0.1); M.ink(W.dark, SURF.plain, 0).drum(tx - 0.62, 0.78, tz - 0.2, 0.03, 0.022, 0.05, 7); K.plate(tx + 0.5, 0.78, tz + 0.1, 3); K.mug(tx + 0.3, 0.78, tz + 0.25); K.candle(tx + 0.08, 0.78, tz - 0.28, 0.2); { const kx = tx + 0.32, kz = tz - 0.16, n = 12; M.ink(W.iron, SURF.plain, 0.03); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; K.beam([kx + Math.cos(a) * 0.07, 0.79, kz + Math.sin(a) * 0.07], [kx + Math.cos(b) * 0.07, 0.79, kz + Math.sin(b) * 0.07], 0.01, 0.01); } for (let i = 0; i < 4; i++) { const a = 0.4 + i * 0.5; K.beam([kx + Math.cos(a) * 0.07, 0.79, kz + Math.sin(a) * 0.07], [kx + Math.cos(a) * 0.2, 0.788, kz + Math.sin(a) * 0.2], 0.014, 0.01); M.box(kx + Math.cos(a) * 0.19 - Math.sin(a) * 0.015, 0.788, kz + Math.sin(a) * 0.19 + Math.cos(a) * 0.015, 0.016, 0.005, 0.016, -a); } }
  K.chair(tx, tz - 0.75, 0); K.sub(tx + 1.5, 0, tz + 0.3, 0.6, () => K.stool(0, 0, 0.5));
  { const bx = 42.6, bz = -7.2; M.ink(W.iron, SURF.plain, 0.03); for (let i = 0; i < 3; i++) { const a = i * 2.094; K.beam([bx + Math.cos(a) * 0.34, 0, bz + Math.sin(a) * 0.34], [bx + Math.cos(a) * 0.27, 0.72, bz + Math.sin(a) * 0.27], 0.035, 0.035); } M.drum(bx, 0.56, bz, 0.2, 0.33, 0.22, 12, false).drum(bx, 0.6, bz, 0.26, 0.26, 0.01, 12); for (let i = 0; i < 14; i++) M.ink(i % 3 ? 0xff7a20 : W.coal, i % 3 ? SURF.ember : SURF.plain, 0.1).box(bx + (roll(i, 40) - 0.5) * 0.36, 0.7 + roll(i, 41) * 0.05, bz + (roll(i, 42) - 0.5) * 0.36, 0.05, 0.04, 0.05, i); K.round(bx, bz, 0.36, 0, 0.82); K.fires.push({ x: bx, y: 0.86, z: bz, r: 0.6 }); }
  K.at(0, 0, w.z1, Math.PI); { const x = -(GUARD + 2.5 * B); K.ink(W.oak3).b(x - 0.95 - 0.7 + 0.6, x - 0.45 + 0.7, 1.74, 1.84, 0, 0.07); for (let i = 0; i < 4; i++) { const u = x - 0.95 + i * 0.36; M.ink(W.iron, SURF.plain, 0).box(u, 1.74, 0.1, 0.012, 0.03, 0.05); if (i !== 2) { K.ink([RED, CLOTH, 0, WOOL][i] || RED, SURF.cloth, 0.05); K.b(u - 0.14, u + 0.14, 0.55, 1.7, 0.04, 0.16, 0.7); } else K.coil(u, 1.52, 0.02, 0.16, true, W.iron2); } } K.at(0, 0, 0);
  K.at(w.out, 0, 0, -Math.PI / 2); K.bench(-6.4, 0.24, 0.9); K.banner(-6.4, 3.8, 0.05, 0.5, 1.6, RED); K.at(0, 0, 0);
  for (let i = 5; i < 8; i++) K.lantern(bay(i) + (i % 2 ? 0.6 : -0.6), 2.85, i === 6 ? -7.6 : -6.3, 1.05, 1); K.glows.push({ x: bay(6), y: 2.8, z: -7.2, r: 0.5, reach: 10 });
}

const vault = (x, z) => { const w = WING, a = Math.abs(x), u = ((a - 9.5) % B + B) % B / B * 2 - 1, v = ((z - w.z0) % 4.5 + 4.5) % 4.5 / 4.5 * 2 - 1, t = Math.min(Math.abs(u), Math.abs(v)); return w.ys + w.rise * Math.sqrt(Math.max(0, 1 - t * t)); };
export const BARRACKS = {
  id: 'iron-barracks', name: 'Sergeant Mord’s Barracks', within: 'Within Sergeant Mord’s Barracks',
  door: { x: DRILL.x, z: DRILL.z + DRILL.n + 3.4, y: DRILL.y + FLOOR, yaw: Math.PI },
  stand: [0, 0.2, 0], sun: true, air: 0.35, step: 'step_stone', street: 'The barracks yard',
  roof: (x, z) => (Math.abs(x) < WING.in ? MESS.top - 0.1 : vault(x, z)),
  plan: [[-MESS.x, MESS.z0, MESS.x, MESS.z1], [-WING.out, WING.z0, -MESS.x, WING.z1], [MESS.x, WING.z0, WING.out, WING.z1]],
  light: { day: { amb: [0.6, 0.64, 0.7], ambI: 1.2 }, night: { ambI: 0.8 } },
  build,
  jumps: () => ({
    'ironhaven-barracks': { name: 'Ironhaven: the barracks', what: 'inside Sergeant Mord’s Barracks: the mess, with the bunks through the arch on the left and the armoury and the cells on the right', hour: 9.5, zone: 'iron-barracks', say: 'The mess. The bunks are on the left, the armoury on the right.', at: [0, 0, 0], y: 0, setup() {} },
  }),
};
