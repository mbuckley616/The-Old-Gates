/* The Vault of the Tide, V1: the stair under the lake (Session 3662). It goes down through the lake's own surface. One line of nacre runs dead
   level along both walls at the height the water stands outside (`LAKE`): at the stair's head it is under your feet, a few steps down it
   is at your waist, then over your head, and thirty steps down it closes across the roof. Over it the stone is pale and dry, with herons
   standing in bronze reeds; under it all is the dark marble of the rooms below, tiled blue overhead, and the salmon begin, one, then two,
   then a run of them, going down with you. Half way, a round eye in the roof has the lake standing in it, which is the only day in here.

   What is solid of the walls is the hall's (`ironhaven-vault-solid.js`); what is solid here is the half columns. No words and no names. */
import { T, wayY } from './ironhaven-vault-plan.js';
import { VAULT } from './ironhaven-outside-vault.js';
import { TIDE } from './ironhaven.js';
import { G } from '../game/ctx.js';
import { K, Carver, salmon } from './ironhaven-vault-nacre.js';
import { lights } from './ironhaven-vault-lamplight.js';

const PI = Math.PI, W = T.way, L = W.line, hw = W.hw, SIDE = W.high - hw, ROUND = hw * PI / 2, ALL = SIDE + ROUND, TOP = L[0][0], FOOT = -T.R + 0.2;
/* the lake's height outside, in the vault's own metres: the door's sill is `VAULT.sill` out there and the stair's head in here, and they are one stone.
   The lake rises and falls 2.4 m; this is its highest, which it reaches at noon and at midnight, and the line is drawn there and nowhere else */
export const LAKE = L[0][1] - (VAULT.sill - (TIDE.mean + TIDE.half));
const RIBS = [-150.6, -143.6, -136.8, -130, -123, -116.4, -109.6, -102.4, -95.2, -84, -76.6, -68.4], EYE = { z: -113, r: 1.7 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* a place on the inside of the way: `s` metres up its side from the floor, over the springing and on to the crown; `o` out from it */
const inside = (e, s, z, o = 0) => { const y = wayY(z); if (s <= SIDE) return [e * (hw - o), y + s, z]; const a = (s - SIDE) / hw; return [e * Math.cos(a) * (hw - o), y + SIDE + Math.sin(a) * (hw - o), z]; };
/* how far up the side the lake's line is at z: nothing where it is still under the floor, `ALL` where it is over the crown */
const mark = (z) => { const h = LAKE - wayY(z); return h <= 0 ? 0 : h <= SIDE ? h : h >= W.high ? ALL : SIDE + hw * Math.asin((h - SIDE) / hw); };
/* where the line comes out of the floor, where it goes over the springing, and where it closes at the crown */
const CROSS = [LAKE, LAKE - SIDE, LAKE - W.high].map((y) => L[1][0] + (L[1][1] - y) * (L[2][0] - L[1][0]) / (L[1][1] - L[2][1]));
/* a stroke in relief on a flat wall: along points [z, y], `wide(t)` to either side of them, rounded, standing `deep` out */
function stroke(C, e, pts, wide, deep, n = 10, band = -1) {
  const at = (t) => { const f = clamp(t, 0, 1) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), u = f - i, p = (j) => pts[clamp(j, 0, pts.length - 1)], c = (k) => { const a = p(i - 1)[k], b = p(i)[k], d = p(i + 1)[k], g = p(i + 2)[k]; return 0.5 * (2 * b + (d - a) * u + (2 * a - 5 * b + 4 * d - g) * u * u + (3 * b - a - 3 * d + g) * u * u * u); }; return [c(0), c(1)]; };
  return C.lay(n, 4, (t, v) => { const [z, y] = at(t), a = at(t - 0.02), b = at(t + 0.02), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = wide(t) * (v * 2 - 1); return [e * (hw - 0.006 - deep * Math.sqrt(Math.max(0, 1 - (v * 2 - 1) ** 2)) * Math.min(1, wide(t) / 0.03)), y + (b[0] - a[0]) / l * w, z - (b[1] - a[1]) / l * w]; }, (t, v) => [0.8 + 0.2 * Math.sin(PI * v), band, t * 1.3 + v * 0.4]);
}
/* a heron, standing at [z, y], `h` tall and looking `f` along the wall */
function heron(C, e, z, y, h, f, stoop = 0) {
  const P = (a, b) => [z + f * a * h, y + b * h], bed = (pts, w, n) => { C.of(K.DARK); stroke(C, e, pts, (t) => w(t) + 0.016 * h, 0.002, n); }, body = [P(-0.3, 0.4), P(-0.12, 0.5), P(0.06, 0.58), P(0.13, 0.63)], bw = (t) => h * 0.092 * Math.pow(Math.sin(PI * clamp(0.05 + t * 0.9, 0, 1)), 0.7), neck = [P(0.1, 0.61), P(0.19, 0.68), P(0.12, 0.78 - stoop * 0.3), P(0.14 + stoop * 0.5, 0.9 - stoop), P(0.21 + stoop * 0.6, 0.93 - stoop)], nw = (t) => h * (0.034 - 0.014 * t), bill = [P(0.17 + stoop * 0.6, 0.93 - stoop), P(0.26 + stoop * 0.62, 0.925 - stoop * 1.1), P(0.43 + stoop * 0.6, 0.9 - stoop * 1.4)], iw = (t) => h * 0.028 * (1 - t) + 0.002;
  bed(body, bw, 10); bed(neck, nw, 12); bed(bill, iw, 5);
  C.of(K.BRONZE); stroke(C, e, [P(0.0, 0.5), P(0.02, 0.27), P(-0.01, 0.0)], () => h * 0.011, 0.014, 5); stroke(C, e, [P(0.07, 0.52), P(0.12, 0.31), P(0.09, 0.0)], () => h * 0.011, 0.014, 5); stroke(C, e, bill, iw, 0.03, 5);
  C.of(K.NACRE); stroke(C, e, body, bw, 0.06, 12); stroke(C, e, [P(-0.36, 0.36), P(-0.14, 0.46), P(0.05, 0.54)], (t) => h * 0.045 * Math.sin(PI * clamp(0.08 + 0.85 * t, 0, 1)), 0.085, 9); stroke(C, e, neck, nw, 0.045, 14); stroke(C, e, [P(0.17 + stoop * 0.6, 0.945 - stoop), P(0.06 + stoop * 0.5, 0.95 - stoop), P(-0.02 + stoop * 0.5, 0.92 - stoop)], (t) => h * 0.012 * (1 - t) + 0.001, 0.03, 5);
}
function reeds(C, e, z, y, n, tall) { C.of(K.BRONZE); for (let i = 0; i < n; i++) { const a = z + (i - (n - 1) / 2) * 0.13 + 0.05 * Math.sin(i * 7.3), h = tall * (0.68 + 0.32 * Math.abs(Math.sin(i * 2.3 + z))), b = 0.13 * Math.sin(i * 3.1 + z * 2); stroke(C, e, [[a, y], [a + b * 0.3, y + h * 0.5], [a + b, y + h]], (t) => 0.02 * (1 - t) + 0.004, 0.018, 6); if (i % 3 === 1) stroke(C, e, [[a + b * 0.72, y + h * 0.78], [a + b, y + h]], (t) => 0.035 * Math.sin(PI * (0.15 + 0.7 * t)), 0.035, 4); } }

/* the four skins of a stretch of it, cut along the lake's line: slabs and tiles under it, pale stone over it */
function skin(C, z0, z1) {
  const cuts = [z0, ...CROSS.filter((z) => z > z0 && z < z1), z1]; if (cuts.length > 2) { for (let i = 1; i < cuts.length; i++) skin(C, cuts[i - 1], cuts[i]); return; }
  const cut = z1 > CROSS[0] && z0 < CROSS[2], n = Math.max(1, Math.round((z1 - z0) / (cut ? 0.5 : 1.4))), Z = (u) => z0 + (z1 - z0) * (z0 >= CROSS[1] && cut ? 1 - (1 - u) ** 2 : u);   /* (closer together as the line closes over the crown) */
  for (const e of [-1, 1]) for (const [kind, laid, a, b, over] of [[K.DARK, 1, 0, SIDE, 0], [K.TILE, 0, SIDE, ALL, 0], [K.PALE, 1, 0, SIDE, 1], [K.PALE, 0, SIDE, ALL, 1]]) {
    const lo = (z) => (over ? clamp(mark(z), a, b) : a - (a ? 0 : 0.5)), hi = (z) => (over ? b : clamp(mark(z), a, b)); let any = false; for (let i = 0; i <= n; i++) any ||= hi(Z(i / n)) - Math.max(a, lo(Z(i / n))) > 0.01; if (!any) continue;
    C.of(kind, laid).lay(n, a ? (cut ? 12 : 7) : 2, (u, v) => { const z = Z(u), p = lo(z); return inside(e, p + (hi(z) - p) * v, z); }, (u, v) => { const z = Z(u), p = lo(z); return [1, e * (p + (hi(z) - p) * v), z]; });
  }
}
function steps(C, z0, y0, z1, y1) {
  const n = Math.round((y0 - y1) / 0.36), d = (z1 - z0) / n, h = (y0 - y1) / n; C.of(K.PALE).quad([-hw, y0 - h / 2, z0], [hw, y0 - h / 2, z0], [hw, y0, z0], [-hw, y0, z0], 0.5, 0.5, 0.8, 0.8);   /* (the first drop: the steps are drawn a quarter down, about the slope that is walked) */
  for (let i = 0; i < n; i++) { const a = z0 + d * i, b = a + d, y = y0 - h * (i + 0.25), k = y > LAKE ? K.PALE : K.DARK; C.of(k).quad([-hw, y, a], [hw, y, a], [hw, y, b - 0.1], [-hw, y, b - 0.1], 0.62, 0.62, 1, 1); C.of(K.PALE).quad([-hw, y, b - 0.1], [hw, y, b - 0.1], [hw, y, b], [-hw, y, b], 0.9).quad([-hw, y - h, b], [hw, y - h, b], [hw, y, b], [-hw, y, b], 0.4, 0.4, 0.75, 0.75); }
}
function rib(C, Z, z) {
  const y = wayY(z), spr = y + SIDE, dry = y > LAKE - 2.4, X = (u, o) => [-Math.cos(u * PI) * (hw - o), spr + Math.sin(u * PI) * (hw - o)];
  C.of(K.PALE).lay(16, 1, (u, v) => [...X(u, 0.2), z - 0.26 + 0.52 * v]); for (const s of [-1, 1]) C.lay(16, 1, (u, v) => [...X(u, 0.2 * v), z + s * 0.26]); C.of(K.BRONZE).lay(16, 1, (u, v) => [...X(u, 0.22), z - 0.06 + 0.12 * v]);
  for (const x of [-hw, hw]) { C.of(K.PALE).turned(x, z, y - 0.9, [[0.42, 0, 0.7], [0.42, 1.1], [0.3, 1.2], [0.28, 1.34]], 12); C.of(dry ? K.PALE : K.TWIST).turned(x, z, y + 0.44, [[0.27, 0], [0.25, SIDE - 0.94]], 12, 5, 0.9); C.of(K.BRONZE).turned(x, z, spr - 0.5, [[0.26, 0], [0.32, 0.05], [0.29, 0.12], [0.42, 0.44], [0.42, 0.54], [0, 0.54]], 12); Z.circle(x, z, 0.4, y - 2, spr + 0.1); }
}
let far = [];
function build(k) {
  const Z = k.zone, HALF = EYE.z + 3; far = []; const add = (C, name, where) => { const m = C.mesh(name); k.group.add(m); far.push([m, where]); };
  { const C = new Carver(), y = L[0][1];
    for (let i = 1; i < 4; i++) skin(C, L[i - 1][0], L[i][0]); C.of(K.FLOOR).quad([-hw, y, TOP], [hw, y, TOP], [hw, y, L[1][0]], [-hw, y, L[1][0]]); steps(C, L[1][0], L[1][1], L[2][0], L[2][1]); C.of(K.FLOOR).quad([-hw, L[2][1], L[2][0]], [hw, L[2][1], L[2][0]], [hw, L[3][1], L[3][0]], [-hw, L[3][1], L[3][0]]);
    for (const z of RIBS) if (z < HALF + 1) rib(C, Z, z);
    /* the lake's line: it has a light of its own, and runs over the crown where the way goes under it */
    const [z0, , z1] = CROSS;
    /* `d` under the lake's height. It is laid by its height and not along the wall, so that it is level to the millimetre from end to end; the two under it are thin and faint */
    const OFF = 0.045, level = (e, u, d, w) => { const y = LAKE - d + w, rr = hw - OFF, q = L[1][0] + (L[1][1] - (LAKE - d - SIDE - rr)) * (z1 - z0) / W.high, a0 = L[1][0] + (L[1][1] - LAKE + d) * (z1 - z0) / W.high, z = a0 + (q - a0) * (1 - (1 - u) ** 2), h = clamp(y - wayY(z) - SIDE, -99, rr); return [e * (h <= 0 ? rr : Math.sqrt(Math.max(0, rr * rr - h * h))), Math.min(y, wayY(z) + SIDE + rr), z]; };
    for (const e of [-1, 1]) for (const [d, w] of [[0, 0.05], [0.3, 0.014], [0.55, 0.008]]) C.of(K.LAKE).lay(120, 1, (u, v) => level(e, u, d, (v * 2 - 1) * w), (u, v) => [1, -d, v]);
    /* over it, two herons and no more: one tall by the door, one lower down, stooping to the line with its feet in it */
    heron(C, 1, -154.2, y + 0.12, 2.9, 1, 0); reeds(C, 1, -155.9, y + 0.12, 5, 3.6); heron(C, -1, -147.4, LAKE, 2.5, 1, 0.3); reeds(C, -1, -149.3, LAKE, 5, 3.0);
    /* the shut end of it: a round of pale stone, two leaves of bronze with the waves across them */
    C.of(K.PALE, 1).lay(18, 2, (u, v) => { const g = u * PI, x = -Math.cos(g) * hw; return [x, y + (SIDE + Math.sin(g) * hw) * v, TOP]; }); C.of(K.PALE).lay(16, 1, (u, v) => { const g = u * PI, r = 1.7 + 0.42 * v; return [-Math.cos(g) * r, y + 3.6 + Math.sin(g) * r, TOP + 0.2]; }); C.lay(16, 1, (u, v) => { const g = u * PI; return [-Math.cos(g) * 1.7, y + 3.6 + Math.sin(g) * 1.7, TOP + 0.2 * v]; });
    for (const s of [-1, 1]) { C.of(K.PALE).box(s * 1.91, y + 1.8, TOP + 0.1, 0.21, 1.8, 0.1); C.of(K.BRONZE).lay(8, 1, (u, v) => { const x = s * (0.02 + 1.68 * u); return [x, y + v * (3.6 + Math.sqrt(Math.max(0, 1.7 ** 2 - x * x))), TOP + 0.09]; }); for (const h of [0.9, 2.6]) { C.of(K.WAVE).quad([s * 0.1, y + h, TOP + 0.11], [s * 1.66, y + h, TOP + 0.11], [s * 1.66, y + h + 0.42, TOP + 0.11], [s * 0.1, y + h + 0.42, TOP + 0.11], 1, 1, 1, 1, [0, 0, 4, 1]); } C.of(K.BRONZE).box(s * 0.22, y + 1.75, TOP + 0.16, 0.05, 0.24, 0.07); }
    /* the eye half way, the lake standing in it */
    { const yy = L[2][1] + SIDE + Math.sqrt(hw * hw - EYE.r * EYE.r) - 0.06; C.of(K.EYE).lay(24, 3, (u, v) => { const g = u * 2 * PI, r = EYE.r * (0.02 + 0.98 * v); return [Math.sin(g) * r, yy, EYE.z + Math.cos(g) * r]; }, null, true); C.of(K.BRONZE).turned(0, EYE.z, yy - 0.1, [[EYE.r - 0.03, 0.1], [EYE.r - 0.03, 0], [EYE.r + 0.12, 0]], 28); C.of(K.PALE).turned(0, EYE.z, yy - 0.1, [[EYE.r + 0.12, 0.02], [EYE.r + 0.5, 0.02], [EYE.r + 0.5, 0.4]], 28); lights.push({ x: 0, y: yy - 2.2, z: EYE.z, warm: false, power: 13, reach: 13 }); }
    run(C, L[1][0], HALF); add(C, 'way', (p) => p.z < -56); }
  { const C = new Carver(); skin(C, L[3][0], L[4][0]); skin(C, L[4][0], FOOT); steps(C, L[3][0], L[3][1], L[4][0], L[4][1]); C.of(K.FLOOR).quad([-hw, L[4][1], L[4][0]], [hw, L[4][1], L[4][0]], [hw, L[4][1], FOOT], [-hw, L[4][1], FOOT]); for (const z of RIBS) if (z >= HALF + 1) rib(C, Z, z);
    /* round the last arch, the gate's own writing: it frames the hall */
    { const z = FOOT - 1.5, y = L[4][1]; C.of(K.SCRIPT).lay(20, 1, (u, v) => { const g = u * PI, r = hw - 0.04 - 0.4 * v; return [-Math.cos(g) * r, y + SIDE + Math.sin(g) * r, z - 0.06]; }, (u, v) => [1, u * PI * hw, v]); for (const o of [0.02, 0.42]) C.of(K.BRONZE).lay(20, 1, (u, v) => { const g = u * PI, r = hw - o - 0.06 * v; return [-Math.cos(g) * r, y + SIDE + Math.sin(g) * r, z - 0.09]; }); C.of(K.PALE).lay(20, 1, (u, v) => { const g = u * PI, r = hw - 0.48; return [-Math.cos(g) * r, y + SIDE + Math.sin(g) * r, z - 0.09 + 0.3 * v]; }); Z.box(0, z, hw, 0.15, 0, y + SIDE + hw - 0.5, y + W.high + 1); }
    run(C, HALF, L[4][0]); add(C, 'way-foot', (p) => p.z < 40); }
  /* its roof is round, and the hall knows it as flat: the round of it either side is solid too, so that no great jump puts a head through the tiles */
  for (let z = TOP; z < FOOT - 0.1; z += 1.5) { const b = Math.min(FOOT, z + 1.5), y = wayY(b); for (const [x0, x1] of [[2.1, 2.8], [2.8, 3.4], [3.4, 4.3]]) for (const e of [-1, 1]) Z.box(e * (x0 + x1) / 2, (z + b) / 2, (x1 - x0) / 2, (b - z) / 2, 0, y + SIDE + Math.sqrt(hw * hw - x0 * x0) - 0.02, y + W.high + 2); }
  for (const [x, z] of [[-3.4, -152], [3.4, -113], [-3.4, -88], [3.2, -69]]) lights.push({ x, y: wayY(z) + 1.65, z, warm: true });
  return {};
}
/* the salmon: none over the line, one, then two, then a run of them, between the ribs and down with you */
function run(C, z0, z1) {
  const LONG = [1.18, 1.6, 1.34, 1.85, 1.1, 1.48, 1.72];
  for (let i = 1; i < RIBS.length; i++) { const a = RIBS[i - 1], b = RIBS[i], m = (a + b) / 2; if (m < z0 || m >= z1 || LAKE - wayY(m) < 2.6) continue; const n = i < 4 ? 1 : i < 6 ? 2 : 3, tilt = Math.atan2(wayY(b - 0.5) - wayY(a + 0.5), b - a - 1);
    for (const e of [-1, 1]) { if (i < 3 && e < 0) continue; const map = (u, v, o) => [e * (hw - o - 0.015), v, u];
      for (let j = 0; j < n; j++) { const z = m + (j - (n - 1) / 2) * (b - a) * 0.27 + e * 0.35, y = wayY(z) + 1.75 + [0.1, -0.45, 0.5][j] * (n > 1 ? 1 : 0) + e * 0.12; if (y > LAKE - 0.5) continue; salmon(C, map, z, y, LONG[(i * 3 + j * 2 + (e > 0 ? 4 : 0)) % 7], tilt, 0.05 + 0.012 * j, 1.7, true); }
      for (const d of [-0.95, 0.05, 1.0]) C.of(K.LINE).lay(10, 1, (u, v) => { const z = a + 0.6 + (b - a - 1.2) * u; return [e * (hw - 0.015), Math.min(wayY(z) + 1.8 + d + 0.1 * Math.sin(z * 1.4 + d * 5) + (v - 0.5) * 0.034, LAKE - 0.3), z]; }); } }
}
export const WAY = {
  id: 'way', replaces: ['way'], build,
  wet() { const c = G.camera.position; for (const [m, where] of far) m.visible = where(c); },
  jumps: (kit) => ({
    'ironhaven-vault-under': { name: 'The Vault of the Tide: the stair under the lake', what: 'just inside the great door on the rock. A line of light on the walls stands where the lake’s surface is outside: walk down the stair and you go under it. The hall is at the foot', hour: 11, zone: 'iron-vault', say: 'Walk down, under the lake.', at: [0, -153.6, PI], y: 106, setup() { kit.blooded(); } },
  }),
};
