/* The Mark, piece 16: Port Blackhand's alehouse, within (Session 4037). She was a fat trader of Aurenne, and is now keel up on a stone wall with a door in her side (`hull`, world/mark-kit-house.js, whose lines
   these are: `half` and `tall` say where her planks stand, and a check in the entry compares the two). One long low room, tarred, with a stove at either end made of an iron buoy; the bar is the side of her own
   boat. Everything that is worth anything in here came out of somebody else's house, and is used: see the head of mark-rooms-kit.js. Nobody is in it (piece 17): `keep` says who would be where.
   In the house's metres: x along her, z out of the door, the floor at 0 */
import { Berth, N, W, SURF, spot, back, keepOf, roll, DIM } from './mark-rooms-kit.js';

const YAW = 3.2463124, L = 11.5, HW = 4, T = 4.6, RIM = 0.948, DX = 3.346, END = 8.7, PI = Math.PI;
const half = (u) => HW * (1 - Math.abs(u) ** 2.3) + 0.12, tall = (u) => T * (1.1 - 0.4 * Math.abs(u) ** 2.4), rake = (u) => 0.9 * Math.abs(u) ** 4;
const pt = (u, v, e, out) => { const a = v * PI / 2; return [u * L, RIM + rake(u) * (1 - v) + Math.sin(a) * (tall(u) + out - 0.1), e * Math.cos(a) * (half(u) + out - 0.1)]; };
/* how high she is over a place of the floor */
const over = (x, z) => { const u = Math.min(0.97, Math.abs(x) / L), q = Math.min(1, Math.abs(z) / half(u)); return RIM + tall(u) * Math.sqrt(1 - q * q) - 0.22; };
const OUT = 4.52, PORCH = 2.95;

function shell(K) {
  const us = []; for (let i = 0; i <= 22; i++) us.push((-END - 0.2 + (2 * END + 0.4) * i / 22) / L); us.push((DX - 0.9) / L, (DX + 0.9) / L); us.sort((a, b) => a - b); const gone = (u, j, e) => e > 0 && j < 3 && Math.abs(u * L - DX) < 0.86;
  K.hullOf(pt, us, { strakes: 11, gone, frames: [-7.6, -6.0, -4.4, -2.8, -1.2, 0.4, 2.0, 4.7, 6.2, 7.6].map((x) => x / L), wales: [0.44] });
  /* the stone she stands on, seen from within */
  for (const e of [-1, 1]) for (let i = 0; i < 16; i++) { const a = -END - 0.2 + (2 * END + 0.4) * i / 16, b = a + (2 * END + 0.4) / 16; if (e > 0 && b > DX - 0.88 && a < DX + 0.88) { for (const [p, q] of [[a, DX - 0.88], [DX + 0.88, b]]) if (q > p) slab(K, p, q, e); } else slab(K, a, b, e); }
  /* her two ends, boarded across: what is behind is ballast and rats */
  for (const s of [-1, 1]) K.sub(s * END, 0, 0, -s * PI / 2, () => K.bulkhead(-half(END / L), half(END / L), (z) => over(END, z) + 0.34, { seed: s + 4, rail: [1.1, 2.5] }));
  K.decking(-END - 0.1, END + 0.1, -4.05, 4.05); K.decking(DX - 0.95, DX + 0.95, 4.05, OUT + 0.05, 0, 'x');
  /* the way in through her side */
  K.shellOf(() => { for (const s of [-1, 1]) { K.M.ink(N.tar[3], SURF.wood, 0); K.sheet([DX + s * 0.86, 0, 3.35], [0, 0, OUT - 3.35], [0, PORCH, 0], [-s, 0, 0], 0.7); } K.M.ink(N.tar[0], SURF.wood, 0); K.sheet([DX - 0.86, PORCH, 3.3], [1.72, 0, 0], [0, 0, OUT - 3.3], [0, -1, 0], 0.7); K.M.ink(N.tar[1], SURF.wood, 0); K.sheet([DX - 0.86, 0, OUT], [1.72, 0, 0], [0, PORCH, 0], [0, 0, -1], 0.8); });
  K.ink(W.oak, SURF.wood, 0.05); for (const s of [-1, 1]) K.b(DX + s * 0.93 - 0.1, DX + s * 0.93 + 0.1, 0, PORCH + 0.12, 3.24, 3.48); K.b(DX - 1.12, DX + 1.12, PORCH, PORCH + 0.22, 3.24, 3.48);
  K.sub(DX, 0, OUT, PI, () => { K.door(0, 0, 0, 0.55, 2.1, { ink: 0x5c2f27, frame: W.oak2 }); K.coil(0.72, 1.7, 0.02, 0.13, true); });
  for (const s of [-1, 1]) K.solid(DX + s * 0.86, DX + s * 1.6, -0.5, 4, 3.2, OUT + 0.6); K.solid(DX - 1.6, DX + 1.6, -0.5, 4, OUT, OUT + 0.8);
  K.flanks(-END, END, (x) => half(x / L) - 0.2, { gaps: [[DX - 0.86, DX + 0.86, 1]] });
  /* two lights beside the door, let in under her rim */
  for (const x of [DX - 3, DX + 3]) K.sub(x, 0, half(x / L) - 0.34, PI, () => { K.pane(0, 1.33, 0.72, 0.72, 0, { gain: 1.7, deep: 0.12 }); K.ink(W.oak2, SURF.wood, 0.05); K.b(-0.55, 0.55, 1.12, 1.2, -0.25, 0.22); });
}
function slab(K, a, b, e) { const z0 = e * (half(a / L) - 0.26), z1 = e * (half(b / L) - 0.26), hi = RIM + 0.16; K.shellOf(() => { K.M.ink(roll(Math.round(a * 7), e + 2) < 0.5 ? N.rock : N.rock2, SURF.stone, 0); K.sheet([a, 0, z0], [b - a, 0, z1 - z0], [0, hi, 0], [0, 0, -e], 0.9); }); K.ink(W.oak2, SURF.wood, 0.05); K.beam([a, hi + 0.02, z0 - e * 0.05], [b, hi + 0.02, z1 - e * 0.05], 0.2, 0.16); }

/* the bar: a ship's boat sawn down her keel, her good side to the room, a hatch board along the top */
function bar(K) {
  const x0 = -1.0, x1 = 4.4, z = -1.62, h = 1.04, n = 18, m = 5, mid = (x0 + x1) / 2, F = (i, j) => { const t = i / n * 2 - 1, v = j / m; return [mid + t * (x1 - x0) / 2, 0.06 + v * (h - 0.14), z + (0.1 + 0.36 * Math.sin((0.2 + 0.8 * v) * PI / 2)) * Math.pow(Math.max(0, 1 - Math.abs(t) ** 3.2), 0.7)]; };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { K.M.ink(j === 4 ? N.ochre : j === 3 ? 0x41616a : 0x55737a, SURF.wood, 0.05); const a = F(i, j), b = F(i + 1, j), c = F(i + 1, j + 1), d = F(i, j + 1); c[2] += 0.02; d[2] += 0.02; K.Q(a, b, c, d, [0, -0.2, 1], 0.7, 0.7); K.M.ink(W.dark, SURF.wood, 0); if (j < m - 1) K.Q(d, c, [c[0], c[1], c[2] - 0.02], [d[0], d[1], d[2] - 0.02], [0, 1, 0]); }
  K.ink(W.oak2, SURF.wood, 0.05); K.b(x0 - 0.05, x0 + 0.12, 0, h, z - 0.35, z + 0.2); K.b(x1 - 0.12, x1 + 0.05, 0, h, z - 0.35, z + 0.2); K.ink(W.oak3, SURF.wood, 0.08); K.b(x0, x1, 0.1, h - 0.08, z - 0.34, z - 0.3);
  for (let k = 0; k < 3; k++) { K.ink([N.deck[0], N.deck[2], N.deck[3]][k], SURF.wood, 0.05); K.b(x0 - 0.12, x1 + 0.12, h - 0.075, h, z - 0.4 + k * 0.32 + 0.004, z - 0.4 + (k + 1) * 0.32 - 0.004); } K.M.ink(W.brass, SURF.plain, 0.05); K.b(x0 - 0.13, x1 + 0.13, h - 0.06, h - 0.02, z + 0.56, z + 0.575);
  K.top(x0 - 0.12, x1 + 0.12, h, z - 0.4, z + 0.5);
  /* on it */
  K.tray(0.1, h, z + 0.1, 0.33); K.jug(-0.5, h, z + 0.2, 0x35566c); K.jug(2.7, h, z + 0.18); K.lemons(3.6, h, z + 0.05, 0.17, 7); for (let i = 0; i < 5; i++) K.mug(1.2 + i * 0.24, h, z + 0.22 - 0.1 * (i % 2)); K.candle(2.2, h, z - 0.08, 0.14); K.bottle(3.05, h, z); K.bottle(3.16, h, z - 0.14);
  /* behind it: three great casks on their sides, the shelf over them, the bell that calls the last cup */
  for (const x of [-0.35, 0.95, 2.25]) K.tun(x, -3.02, 0.42, 0.45, {}); K.sub(3.75, 0, -3.42, 0, () => { K.shelves(-0.62, 0.62, 0, 0.3, [0.55, 0.98, 1.41], 0.17, (x, y, z) => K.bottle(x, y, z)); });
  for (const [x, i] of [[-0.35, 0], [0.95, 1], [2.25, 2]]) { K.M.ink(W.brass, SURF.plain).drum(x, 0.36, -2.52, 0.02, 0.02, 0.09, 6); void i; }
  const top = over(0.95, -3.0); K.nameboard(0.95, 1.86, -3.36, 1.75, 0x2f5160); K.ink(N.rope, SURF.thatch, 0.05); for (const e of [-1, 1]) K.beam([0.95 + e * 1.3, 2.02, -3.33], [0.95 + e * 1.3, top + 0.2, -3.05], 0.025, 0.025);
  K.bell(4.05, 2.2, -1.95, 0.15, over(4.05, -1.95) + 0.1, undefined, 0.35);
}

/* a hatch cover on two trestles: a grating, which is a bad table for coins */
function hatch(K, x, z, yaw, hx, hz) { K.sub(x, 0, z, yaw, () => { const h = 0.76; K.ink(W.oak, SURF.wood, 0.06); for (const e of [-1, 1]) { K.b(e * hx * 0.66 - 0.05, e * hx * 0.66 + 0.05, h - 0.18, h - 0.08, -hz * 0.9, hz * 0.9); for (const q of [-1, 1]) K.beam([e * hx * 0.66, 0, q * hz * 0.85], [e * hx * 0.66, h - 0.1, q * hz * 0.4], 0.07, 0.07); } K.ink(N.deck[1], SURF.wood, 0.1); for (const e of [-1, 1]) { K.b(-hx, hx, h - 0.08, h, e * hz - 0.05, e * hz + 0.05); K.b(e * hx - 0.05, e * hx + 0.05, h - 0.08, h, -hz, hz); } const n = Math.round(hx * 2 / 0.16), m = Math.round(hz * 2 / 0.16); for (let i = 1; i < n; i++) { const u = -hx + 2 * hx * i / n; K.b(u - 0.035, u + 0.035, h - 0.06, h - 0.004, -hz, hz); } for (let i = 1; i < m; i++) { const u = -hz + 2 * hz * i / m; K.b(-hx, hx, h - 0.055, h - 0.002, u - 0.035, u + 0.035); } K.top(-hx - 0.05, hx + 0.05, h, -hz - 0.05, hz + 0.05); }); }
/* and a capstan: her own */
function capstan(K, x, z) { const { M } = K; M.ink(W.oak2, SURF.wood, 0.08).drum(x, 0, z, 0.42, 0.3, 0.14, 12, false).drum(x, 0.14, z, 0.24, 0.2, 0.5, 12, false); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; K.ink(W.oak3, SURF.wood, 0.06); K.beam([x + Math.cos(a) * 0.27, 0.12, z + Math.sin(a) * 0.27], [x + Math.cos(a) * 0.22, 0.64, z + Math.sin(a) * 0.22], 0.07, 0.09); } M.ink(W.oak3, SURF.wood, 0.06).drum(x, 0.62, z, 0.36, 0.52, 0.09, 16, false).drum(x, 0.71, z, 0.52, 0.52, 0.07, 16, true); M.ink(W.iron2, SURF.plain, 0.03).drum(x, 0.72, z, 0.53, 0.53, 0.04, 16, false); K.round(x, z, 0.52, 0, 0.78, true); }

function room(K) {
  K.stove(-6.5, 0, over(6.5, 0) + 0.3, PI / 2); K.stove(6.5, 0, over(6.5, 0) + 0.3, -PI / 2);
  /* the west stove: two sat close, and wet things hung over them */
  K.skin(-4.75, 0, 0.1, 0.5, 1.8, N.fur); K.settle(-5.2, -1.95, 0.0, 0.8, 1.35); K.tubseat(-4.75, 1.15, PI * 0.72, N.white); K.vertebra(-5.7, 1.75, 0.6, 0.95);
  K.wash([-7.9, 2.75, 1.0], [-4.4, 2.9, 1.35], [N.white, null, 0x59626a, N.ochre, null, N.grey], 0.62);
  /* two beds behind it, let to whoever cannot find the door */
  K.bunk(-END + 0.03, 0, PI / 2, { l: 2.0, d: 0.92, tiers: 2, y: 0.36, up: 1.06, cloth: [N.silk, N.wine], cover: [N.red, N.blue] });
  /* tables */
  hatch(K, -2.35, -1.55, 0.06, 0.95, 0.55); K.bench(-2.35, -2.45, 0.85); K.gilded(-1.95, -0.62, PI + 0.2); K.stool(-2.85, -0.7); K.place(-2.7, 0.76, -1.75, 0); K.place(-1.95, 0.76, -1.35, 1); K.mug(-2.4, 0.76, -1.4); K.candle(-2.3, 0.76, -1.6, 0.11);
  capstan(K, -1.6, 1.75); K.vertebra(-2.55, 1.35, 1.2); K.tubseat(-1.5, 2.72, PI, N.fur); K.stool(-0.62, 1.55, 0.48); K.mug(-1.75, 0.78, 1.6); K.mug(-1.4, 0.78, 1.95); K.plate(-1.65, 0.78, 1.98, 1); K.candle(-1.55, 0.78, 1.72, 0.08);
  for (const x of [0.4, 1.7, 3.0]) K.stool(x, -0.72, 0.62, 0.18);
  /* the east stove: a pew out of some church of the vale, and the good chair */
  pew(K, 6.3, 2.35, PI, 1.0); K.gilded(5.0, -0.95, PI * 0.3 + 0.2, 0x4f6a5a); K.skin(5.05, 0, 0.35, -0.5, 1.6, N.white, true); K.barrel(7.6, -1.4, 0.3, 0.72); K.mug(7.55, 0.72, -1.35); K.vertebra(6.75, -1.7, 2.1);
  for (let i = 0; i < 9; i++) { K.M.ink([W.oak3, W.board2, 0x5d4a37][i % 3], SURF.wood, 0.1); K.M.log(8.25 + (i % 3) * 0.13 - (i > 5 ? -0.06 : 0), 0.08 + Math.floor(i / 3) * 0.13, -0.05, 0.062, 0.32, 7, 0); } K.solid(8.1, 8.7, 0, 0.45, -0.4, 0.32);
  /* hung over the room */
  K.crystal(1.0, 2.75, 0.55, 0.62, over(1.0, 0.55) + 0.1, 10); K.lamp(1.0, 2.9, 0.55, 2.0, 9); K.lamp1(-2.2, 2.25, 0.2, over(-2.2, 0.2) + 0.05, 1.2, 7);
  K.boat(-3.7, 3.85, -0.2, 0.04, 4.0, over(-3.7, 0) + 0.1); K.net([3.0, 3.35, 2.35], [7.4, 3.0, 1.9], 0.7, { sag: 0.35, n: 12, m: 5 }); K.float(4.2, 2.72, 2.15, 0.11); K.float(6.1, 2.62, 1.95, 0.13, 0x35566c);
  for (let i = 0; i < 6; i++) K.fishOf(4.9 + i * 0.22, 3.0 + 0.03 * (i % 2), -1.6, 1.0); K.ink(N.rope, SURF.thatch); K.beam([4.7, 3.03, -1.6], [6.3, 3.03, -1.6], 0.02, 0.02); K.beam([4.7, 3.03, -1.6], [4.7, over(4.7, -1.6) + 0.1, -1.6], 0.02, 0.02); K.beam([6.3, 3.03, -1.6], [6.3, over(6.3, -1.6) + 0.1, -1.6], 0.02, 0.02);
  /* the lady by the door, who holds the coats; and somebody's grandmother, by the stove */
  K.lady(1.55, 2.95, PI + 0.45, { coat: N.blue }); K.sub(END, 0, 1.05, -PI / 2, () => K.portrait(0, 1.85, 0.05, 0.27, 0.36, 0));
  K.head('lady', END - 0.62, 2.35, -0.0, -PI / 2, 0.85, 0x7e2f26); K.oar([4.75, 0.02, 3.25], [4.95, 2.35, 3.0]); K.oar([4.98, 0.02, 3.2], [5.1, 2.3, 2.95]);
  K.barrel(-3.75, 2.95, 0.3, 0.8); K.crate(-3.1, 3.2, 0.3, 0.22, 0.42, { yaw: 0.2 }); K.sack(-4.35, 2.8, 0.26, 0.55);
}
function pew(K, x, z, yaw, hx) { K.sub(x, 0, z, yaw, () => { K.ink(W.oak2, SURF.wood, 0.05); for (const e of [-1, 1]) { K.b(e * hx - 0.05, e * hx + 0.05, 0, 0.98, -0.3, 0.26); K.M.ink(W.oak3, SURF.wood, 0.04).drum(e * hx, 0.98, -0.12, 0.06, 0.1, 0.1, 7, false).drum(e * hx, 1.08, -0.12, 0.1, 0.02, 0.16, 7, false); K.ink(W.oak2, SURF.wood, 0.05); } K.b(-hx, hx, 0.4, 0.46, -0.26, 0.2); K.ink(W.oak3, SURF.wood, 0.05); for (let i = 0; i < 5; i++) K.b(-hx + 2 * hx * i / 5 + 0.02, -hx + 2 * hx * (i + 1) / 5 - 0.02, 0.46, 0.9, -0.3, -0.26); K.ink(W.oak2, SURF.wood, 0.05); K.b(-hx, hx, 0.88, 0.95, -0.32, -0.23); K.top(-hx, hx, 0.46, -0.26, 0.2); K.solid(-hx, hx, 0.4, 0.95, -0.33, -0.24); }); }

const at = (x, z) => spot({ yaw: YAW }, x, z), SX = at(DX, 3.95), hs = [[-END, -HW], [END, -HW], [END, HW], [-END, HW]].map(([x, z]) => at(x, z)); let tick = null;
export const ALEHOUSE = {
  id: 'mark-port-alehouse', name: 'The Alehouse', within: 'Within the alehouse at Port Blackhand', door: { x: 511.036, z: 727.303, y: 5.463, yaw: 0.1047 }, stand: [SX[0], SX[1], YAW], leave: { x: SX[0], z: SX[1], r: 1.4 },
  roof: (X, Z) => { const [x, z] = back(YAW, X, Z); return Math.abs(x - DX) < 0.86 && z > 3.2 ? PORCH - 0.05 : Math.max(1.2, over(x, z)); }, light: DIM, air: 0.35, step: 'step_wood',
  plan: [[Math.min(...hs.map((p) => p[0])), Math.min(...hs.map((p) => p[1])), Math.max(...hs.map((p) => p[0])), Math.max(...hs.map((p) => p[1]))]],
  *build(g, zone) {
    const K = new Berth(zone, 40371, YAW); shell(K); yield; bar(K); yield; room(K); yield;
    const c = K.chestAt('alehouse', -7.35, 2.05, 0, PI * 0.75, { small: true, reach: 1 }), out = K.close(g, 'mark-port-alehouse'); tick = out.tick; return { ...out, chests: [c] };
  },
  tick: (p, dt) => tick && tick(p, dt),
  /* for piece 17: [who, x, z, the way they look, what they do] in the house's metres */
  keep: keepOf(YAW, [['host', 1.6, -2.35, PI, 'stand'], ['drinker-1', 0.4, -0.72, 0, 'sit'], ['drinker-2', 3.0, -0.72, 0, 'sit'], ['card-1', -2.35, -2.45, PI, 'sit'], ['card-2', -1.95, -0.62, 0.2, 'sit'], ['card-3', -2.85, -0.7, 0, 'sit'], ['capstan-1', -1.5, 2.72, 0, 'sit'], ['capstan-2', -2.55, 1.35, -PI / 2, 'sit'], ['stove-west', -4.75, 1.15, PI * 0.35, 'sit'], ['settle', -5.2, -1.95, PI, 'sit'], ['pew-1', 5.9, 2.3, 0, 'sit'], ['pew-2', 6.8, 2.3, 0, 'sit'], ['good-chair', 5.0, -0.95, PI * 1.5, 'sit'], ['asleep', -8.2, 0, PI / 2, 'lie', 0.52]]),
};
