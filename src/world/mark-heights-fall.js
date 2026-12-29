/* The frozen fall (Session 4013; docs/regions/the-mark.md, section 5). A river came over the north cliff of the loch and froze as it fell. Its ice stands in eight pillars, each a shelf nearly ten
   metres over the last: out of reach of a climb, well inside a great leap. At the fourth the water had cut a cave, and the way to it is round behind the ice. Beside it the old overflow is a chute of
   ice too steep to stand on, which comes down harmlessly; and a path goes up from the foot, cut in the cliff, so that nobody who comes down is kept there.
   The place's numbers are mark-heights-plan.js's */
import { fbm, lerp, rng, smooth } from '../core/util.js';
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { under } from './under.js';
import { shelter } from './shelter.js';
import { gloomVolume } from '../render/gloom.js';
import { F, FALL, pathD, shelfAt, shelfY } from './mark-heights-plan.js';
import { ICE, ROCK, SNOW, WOOD, campfire, logSeat, pillar, pole, sheet, spike, windbreak } from './mark-heights-kit.js';

const Y = shelfY(F.cave), R0 = F.room, at = (X, D) => FALL.at(X, D), PI = Math.PI;
/* the hole in the cliff's face that the cave's mouth is: only under the lintel, and behind the ice */
export const holes = () => { const [x, z] = at(0, 15.2); return [{ x, z, hx: 2.6, hz: 4.6, yaw: FALL.yaw, top: Y + 4.1 }]; };
/* half its width and its height, so far in */
const wideAt = (D) => 1.75 + (R0.half - 1.75) * smooth(17, 19.4, D) - 1.4 * smooth(22, 24.6, D), highAt = (D) => 3.3 + (R0.high - 3.3) * smooth(17, 19.6, D) - 1.7 * smooth(21.5, 24.6, D);
const X0 = -4.4, D0 = 4.6;   /* the place behind the ice, before the cave: its west side and its front */

under({ id: 'mark-fall-cave', zone: 'mark', kind: 'cave', size: 14, box: (() => { const [x, z] = at(0, 19); return [x - 9, x + 9, z - 9, z + 9]; })(), at(x, y, z) { const [X, D] = FALL.of(x, z); return Math.abs(X) < 5.2 && D > 6 && D < 25 && y > Y - 1 && y < Y + 6 ? { k: smooth(8, 17, D) } : null; } });

export function* build(g, zone, out) {
  const H = (x, z) => Land.heightAt(x, z), R = rng('mark:fall:built'), yaw = FALL.yaw, box = (X, D, hx, hd, y0, y1) => { const [x, z] = at(X, D); return zone.box(x, z, hx, hd, yaw, y0, y1); }, floor = (X, D, hx, hd, y) => { const [x, z] = at(X, D); return zone.floor(x, z, hx, hd, yaw, y); };
  const M = new Mesher(4013);
  /* the pillars, and the shelves they are */
  for (let i = 1; i <= F.shelves; i++) { const [X, D] = shelfAt(i), [x, z] = at(X, D); pillar(M, zone, x, z, F.r, F.foot - 1.5, shelfY(i), i, { seg: 24 }); /* thinner ones grown on to its flanks */ for (let k = 0; k < 4; k++) { const a = R.range(0, PI * 2), q = F.r * 0.93; pillar(M, zone, x + Math.cos(a) * q, z + Math.sin(a) * q, R.range(0.5, 0.95), F.foot - 1.5, shelfY(i) - R.range(1.8, 5), i * 10 + k, { cap: false, solid: false, seg: 9 }); } }
  yield;
  /* the middle: a great foot of ice up to the cave's floor, the place behind the ice at that height, and the roof over it, which is a shelf itself */
  { const [x, z] = at(0, 8.4); pillar(M, zone, x, z, 4.5, F.foot - 1.5, Y - 0.35, 91, { cap: false, seg: 26 }); }
  const roof = shelfY(F.cave + 1);
  M.at(...((p) => [p[0], 0, p[1]])(at(0, 0)), yaw);
  { const x1 = 4.75; M.ink(ICE[2], SURF.plain, 0.04).box((X0 + x1) / 2, Y - 0.45, 9.6, (x1 - X0) / 2, 0.45, 5.2); floor((X0 + x1) / 2, 9.8, (x1 - X0) / 2, 5.4, Y); box((X0 + x1) / 2, 9.6, (x1 - X0) / 2, 5.2, Y - 1.2, Y - 0.36);
    /* the roof: ice over rock, lumped */
    M.ink(ICE[3], SURF.plain, 0.05).box(0, roof - 0.62, 9.4, 4.7, 0.62, 5.6); M.ink(SNOW, SURF.plain, 0.02).box(0, roof + 0.02, 9.4, 4.6, 0.05, 5.5); floor(0, 9.6, 4.7, 5.8, roof + 0.07); box(0, 9.4, 4.7, 5.6, roof - 1.2, roof - 0.3);
    for (let i = 0; i < 70; i++) spike(M, R.range(X0, 4.4), roof - 1.2, R.range(4.2, 13), R.range(0.25, 1.1), R.range(0.05, 0.11), R.pick(ICE)); }
  yield;
  /* the ice it is all behind: a row of thin pillars from its roof to its floor, open at the east end, where the fourth shelf is; and closed on the west */
  for (let i = 0; i < 9; i++) { const [x, z] = at(X0 + 0.3 + i * 0.74, D0 + 0.35 * Math.sin(i * 1.7)); pillar(M, zone, x, z, 0.52, Y - 0.5, roof - 0.9, 200 + i, { cap: false, seg: 10, tone: 1.12, flare: 0.25 }); }
  for (let i = 0; i < 8; i++) { const [x, z] = at(X0 - 0.1 + 0.2 * Math.sin(i * 2.3), D0 + 0.9 + i * 1.05); pillar(M, zone, x, z, 0.62, Y - 0.5, roof - 0.9, 220 + i, { cap: false, seg: 10, flare: 0.25 }); }
  for (let i = 0; i < 6; i++) { const [x, z] = at(4.9 + 0.15 * Math.sin(i * 2.1), 9.4 + i * 0.95); pillar(M, zone, x, z, 0.6, Y - 0.5, roof - 0.9, 240 + i, { cap: false, seg: 10, flare: 0.25 }); }
  yield;
  /* over the roof it goes on up the cliff to the top, in pillars laid against the rock; and either side, thinner, all the height */
  for (let i = 0; i < 9; i++) { const [x, z] = at(-3.9 + i * 0.97, 13.2 + 0.5 * Math.cos(i * 1.9)); pillar(M, zone, x, z, R.range(0.75, 1.15), roof - 0.6, F.top + R.range(-0.5, 0.1), 300 + i, { cap: false, seg: 10, flare: 0.8 }); }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const X = s * (5.6 + i * 1.35), top = F.top - i * i * 1.3 - R.range(0, 5), [x, z] = at(X, 14.1 + 0.4 * Math.sin(i * 2.4)); pillar(M, zone, x, z, R.range(0.6, 1.05), F.foot - 1.5, top, 320 + i + s * 20, { cap: false, seg: 9 }); }
  yield;
  /* the lip, and the river back from it, frozen as it lay */
  { const line = (t) => [Math.sin(t * 5) * 3 * t, 13.4 + t * 38]; sheet(M, (x, z) => Math.max(H(x, z), F.top - 0.6) /* (it begins over the edge, where the land has fallen away already: laid on the land it hung down the whole cliff, and stood as a wall of ice in the cave's mouth; Session 4076) */, 44, 12, (a, b) => { const [X, D] = line(a), w = lerp(4.6, 2.2, a) * (1 + 0.2 * Math.sin(a * 17)), e = Math.abs(b * 2 - 1), p = at(X + (b * 2 - 1) * w, D); return [...p, 0.24 - 0.5 * e ** 4]; }, (m, a, b) => m.ink(Math.abs(b - 0.5) > 0.38 || fbm(a * 9, b * 4, 2, 831) > 0.55 ? SNOW : ICE[(fbm(a * 6, b * 3, 2, 835) * 4.9) | 0], SURF.plain, 0.03)); }
  /* the chute: ice laid down it from the top to the foot, in long ribs */
  { const c = F.chute; sheet(M, H, 100, 14, (a, b) => { const e = b * 2 - 1, p = at(c.x + e * (c.half + 0.9) + Math.sin(a * 9) * 0.15, lerp(c.d1 + 2.5, c.d0 - 1.5, a)); return [...p, 0.12 + 0.16 * smooth(0.2, 0.06, a) - 0.3 * Math.max(0, Math.abs(e) - 0.7) * 3 + 0.03 * Math.sin(b * 31)]; }, (m, a, b) => m.ink(Math.abs(b - 0.5) > 0.42 ? SNOW : ICE[(fbm(b * 9, a * 3, 2, 837) * 4.9) | 0], SURF.plain, 0.04)); }
  /* old snow over the shingle at the foot, up to the ice and thin toward the water: walked on as it is drawn */
  { const K = new Mesher(4017); sheet(K, (x, z) => Math.min(F.foot, H(x, z)), 42, 30, (a, b) => { const X = lerp(-25.5, 16.4, a), D = lerp(-15, 13, b), e = (b * 28 - 1.5 * fbm(X * 0.3, 1, 2, 838) * 2) * 0.6; return [...at(X, D), -0.25 + 0.5 * smooth(0, 1.4, e) * (0.8 + 0.4 * fbm(X * 0.2, D * 0.2, 2, 839)) + 0.5 * smooth(9.5, 13, D)]; }, (m) => m.ink(SNOW, SURF.plain, 0.02)); g.add(K.mesh('mark:heights:paving')); }
  yield;
  /* the cave: rock, wet once and now white with frost toward the ice */
  { const ring = (D) => { const n = 14, o = []; for (let j = 0; j <= n; j++) { const th = j / n * PI, c = Math.cos(th), w = wideAt(D), h = highAt(D), lump = 1 + 0.12 * smooth(17, 18.5, D) * (fbm(j * 0.6, D * 0.5, 2, 833) - 0.5) * 2; o.push([w * Math.sign(c) * Math.abs(c) ** 0.55 * lump, j === 0 || j === n ? Y - 0.3 : Y + h * Math.sin(th) ** 0.8 * lump, D]); } return o; };
    const Ds = [13.4, 14.4, 15.4, 16.2, 17, 17.8, 18.7, 19.6, 20.6, 21.6, 22.5, 23.4, 24.2], G = Ds.map(ring), n = 14; M.at(...((p) => [p[0], 0, p[1]])(at(0, 0)), yaw);
    const f = (a, b, c, d) => M.quad(a, b, c, d), hue = (D, j) => { const k = 1.15 - (D - 13) * 0.13 + (fbm(j * 0.35, D * 0.4, 2, 843) - 0.5) * 0.9; return k > 0.75 ? 0xd3dfe8 : k > 0.5 ? 0xa9bcca : k > 0.25 ? 0x76838f : 0x4d5560; };
    for (let i = 0; i < Ds.length - 1; i++) for (let j = 0; j < n; j++) { M.ink(hue(Ds[i], j), SURF.plaster, 0.03); f(G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]); }
    { const L = G[G.length - 1], b = [0, Y + 1.1, 25.2]; for (let j = 0; j < n; j++) { M.ink(0x474e59, SURF.plaster, 0.05).tri(L[j], L[j + 1], b); M.tri(L[n], L[0], b); } }
    /* its floor, and the rock round its mouth out to the cliff's own face */
    for (let i = 0; i < Ds.length; i++) { const a = Ds[i], b = Ds[i + 1] ?? 25.4, w = Math.max(wideAt(a), wideAt(Math.min(b, 24.6))) + 0.5; M.ink(a < 18 ? SNOW : a < 19.4 ? 0xb9cbd6 : a < 21 ? 0x8b99a5 : 0x5b636e, SURF.plain, 0.05).quad([-w, Y + 0.005, a], [w, Y + 0.005, a], [w, Y + 0.005, b], [-w, Y + 0.005, b]); }
    { const a = G[0], o = a.map((p) => [p[0] * 3.1, Math.min(Y + (p[1] - Y) * 1.9, roof - 0.9), 13.42]); for (let j = 0; j < n; j++) M.ink([0x5f6a76, 0x6d7985, 0x586270][j % 3], SURF.plaster, 0.05).quad(a[j], a[j + 1], o[j + 1], o[j]); }
    for (let i = 0; i < 16; i++) { const D = R.range(16.5, 23), X = R.range(-0.7, 0.7) * wideAt(D); spike(M, X, Y + highAt(D) * (1 - (X / wideAt(D)) ** 2) ** 0.4 + 0.1, D, R.range(0.3, 1), R.range(0.05, 0.12), R.pick(ICE)); }
    /* ice at its lip: long at the sides, short over the middle, so that the way in stands open */
    for (let i = 0; i < 26; i++) { const e = (i + 0.5) / 26 * 2 - 1, X = e * 1.7; spike(M, X + R.range(-0.04, 0.04), Y + highAt(13.4) * Math.sin(Math.acos(Math.max(-1, Math.min(1, Math.sign(e) * Math.abs(X / 1.75) ** (1 / 0.55))))) ** 0.8 + 0.12, 13.36 + R.range(-0.1, 0.25), 0.18 + 1.35 * Math.abs(e) ** 3 + R.range(0, 0.22), R.range(0.05, 0.1), R.pick(ICE)); }
    /* what somebody left there: a pallet of poles, a dead fire, a sled drawn up to the wall */
    M.ink(WOOD[0], SURF.wood, 0.12); for (let i = 0; i < 6; i++) M.log(-2.55 + i * 0.02, Y + 0.09, 18.6 + i * 0.27, 0.07, 0.95, 6); M.ink(0x5d4c3a, SURF.cloth, 0.1).box(-2.5, Y + 0.2, 19.3, 0.86, 0.05, 0.75);
    M.ink(0x2b2a2a, SURF.stone, 0.1); for (let i = 0; i < 7; i++) M.box(-0.5 + Math.cos(i * 0.9) * 0.42, Y + 0.07, 19.3 + Math.sin(i * 0.9) * 0.42, 0.11, 0.09, 0.09, i); }
  /* what holds a body there */
  { const [x, z] = at(0, (12.4 + 25.4) / 2); zone.pit(x, z, 5.6, 6.5, yaw, Y - 1).top = Y + 5.6; floor(0, 19.6, 4.9, 5.9, Y);
    for (let i = 0; i < 10; i++) { const a = 13.4 + i * 1.1, w = Math.min(wideAt(a), wideAt(a + 1.1)) * 0.93; for (const s of [-1, 1]) box(s * (w + 6) / 2, a + 0.55, (6 - w) / 2, 0.57, Y - 1, Y + 5.6); }
    box(0, 25.4, 6, 1.1, Y - 1, Y + 5.6); box(0, 19.5, 6, 6.2, Y + R0.high - 0.15, Y + 5.6); box(-2.5, 19.3, 0.9, 0.75, Y - 1, Y + 0.16); }
  { const [x, z] = at(0, 19.6); gloomVolume({ zone: 'mark', x, z, hx: 6.4, hz: 6.4, top: Y + 5.4, round: true, dark: 0.42, mouth: at(0, 13.5), ramp: [0.5, 7] }); }
  { const [x, z] = at(0, 14.8); shelter({ id: 'mark-fall-cave', zone: 'mark', kind: 'stone', x, z, yaw, hx: 4.6, hz: 10.3, top: roof - 0.8, floor: Y - 1 }); }
  { const [x, z] = at(1.5, 22.3); out.chests.push({ id: 'mark:heights:fall', x, z, y: Y, yaw: yaw + PI, reach: 3 }); }
  yield;
  /* the fire at the foot, for whoever comes out of the loch or down the chute, and one at the top by the road */
  { const [x, z] = at(-14, -4); campfire(M, zone, out, x, H(x, z), z); const [a, b] = at(-14.4, -1.4); logSeat(M, zone, a, H(a, b), b, yaw + 0.1); const [c, d] = at(-18.5, 0); windbreak(M, zone, c, H(c, d), d, yaw + PI * 0.75); }
  { const [x, z] = at(-12, 40); campfire(M, zone, out, x, H(x, z), z); const [a, b] = at(-9.6, 41); logSeat(M, zone, a, H(a, b), b, yaw + PI / 2 - 0.3); const [c, d] = at(-15.5, 43.5); windbreak(M, zone, c, H(c, d), d, yaw + PI * 0.7); }
  /* the path is marked at each turn */
  for (const [X, D] of [[-22, -15.2], [-46, -9.4], [-72, -4.9], [-97, -0.6], [-105.8, 8], [-78, 17.6], [-56, 23.4], [-33, 43.2]]) { const [x, z] = at(X, D); pole(M, x, H(x, z), z, { rag: 0x2f5a78 }); }
  g.add(M.mesh('mark:heights:fall')); yield;
}
export const jumps = (kit) => {
  const leap = () => { kit.seasoned(); kit.S.c.leap = true; kit.S.c.bonus.mp = 60; }, spot = (X, D, X2, D2) => [...at(X, D), FALL.face(X, D, X2, D2)];
  return {
    'mark-fall': { name: 'The Mark: the frozen fall', what: 'at the foot of a frozen waterfall ninety metres high, by a fire, with the great jump yours. Its ice stands in shelves, each a jump above the last. Halfway up there is a cave behind it. All of it is new', hour: 10.2, zone: 'mark', say: 'Hold jump, then let go, to reach the first shelf. The cave is behind the fourth.', at: spot(-9, -8, 0, 8), y: F.foot + 0.1, pitch: -0.34, setup: leap },
    'mark-fall-cave': { name: 'The Mark: behind the ice', what: 'on the fourth shelf of the same waterfall, beside the gap that leads round behind the ice to a small cave', hour: 10.2, zone: 'mark', say: 'Go round behind the ice.', at: spot(9.2, 5.2, 0, 13.4), y: Y + 0.02, setup: leap },
    'mark-fall-top': { name: 'The Mark: the top of the frozen fall', what: 'at the top of the same waterfall, with no powers at all, before a chute of ice that runs down beside it to the bottom. A path cut in the cliff comes back up', hour: 10.2, zone: 'mark', say: 'Slide down the ice beside the fall. The path at the bottom comes back up.', at: spot(25, 52, 25, 30), y: 95, setup: kit.seasoned },
  };
};
export { pathD };
