/* global THREE */
/* MARKET DAY IN ASHENMOOR (Session 3594; backlog 3.7). Once a week (`MARKETS`, game/calendar.js: the day and its hours)
   three stalls stand along the east side of the square from eight until dusk, and on every other day the ground there is
   bare. Everything here is read off the day and the hour, so a rest, a reload or a jump-in finds it as it would be; nothing
   is saved, and nothing comes or goes without a reason to be seen:

     about 7    each trader comes out of the house they lodge in, wheeling a barrow, and stands it behind their pitch
     from 7.55  the stall goes up a piece at a time as they work at it: poles, board, cloth, goods (`up`)
     8 to 18.5  it is open: `spots` offers it, and it opens the shop's page at once, with no talk
     from 18.52 it comes down in the same order backwards, and they wheel the barrow home

   The traders are townsfolk (actors/folk.js), rows of `TRADERS`; on another day theirs is spent indoors. Those who come to
   look are the village's own: `FAIR` gives some of the six a market day in place of their usual one, and two of the ten
   (actors/folk-day.js) an hour at the stalls. Both days of a person must end in the same bed.

   WHAT IS SOLD: `stock(i, day)`, some things always there and some drawn from the place and the day, half of them things no
   shop in the village carries. Never a thing a quest asks one to gather (moonwort), nor a trophy. The prices are the shops'.
   Three pitches, their goods, their hours and who comes are first guesses */
import { G } from '../game/ctx.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { WORK } from './layout.js';
import { heightAt } from './land.js';
import { shelter, ROOFS } from './shelter.js';
import { S } from '../game/state.js'; import { bare } from '../actors/emptyhand.js';
import { SHOPS } from '../game/quests.js';
import { market, marketOn } from '../game/calendar.js';
import { clamp, rng, smooth } from '../core/util.js';

const PI = Math.PI, ID = 'ashenmoor', UP = 7.55, SET = 0.4, DOWN = 0.44, END = market(ID).to;
/* a pitch: where, which way its counter faces (as a body faces), its cloth's two colours, who keeps it and what they sell */
export const PITCHES = [
  { x: -29.5, z: 137.5, yaw: 1.95, cloth: [0x9a6a2c, 0xd2c39c], home: 'c1', out: 7.02, side: 1, name: 'Meat and Hides', goods: 'meat', look: { tunic: 0x7a3a2c, apron: 0xb8aa88, hairStyle: 'short', beard: true, bulk: 1.16 },
    always: ['venison', 'boar_meat'], some: ['goat_meat', 'deer_hide', 'goat_hide', 'wolf_pelt', 'boar_tusk', 'hide_gauntlets', 'leather_cap', 'leather_greaves', 'bread'], n: 4 },
  { x: -27, z: 144.2, yaw: 1.6, cloth: [0x55683c, 0xd2c39c], home: 'c2', out: 6.6, side: 1, name: 'Herbs and Cures', goods: 'herbs', look: { woman: true, tunic: 0x54643e, dress: true, apron: 0xc8bea4, skirt: 'long', hairStyle: 'bun', bulk: 0.94 },
    always: ['yarrow', 'bluecap'], some: ['ash_charm', 'wolf_charm', 'apple', 'ember', 'old_wand', 'bread'], n: 4 },
  { x: -26.4, z: 151, yaw: 1.28, cloth: [0x3c5870, 0xd2c39c], home: 'c5', out: 6.95, side: -1, name: 'Odds and Ends', goods: 'odds', look: { tunic: 0x35506a, hairStyle: 'long', beard: false, bulk: 0.98 },
    always: ['lockpick', 'book_stones'], some: ['old_staff', 'old_wand', 'smith_hammer', 'worn_bow', 'arrows', 'wolf_charm', 'ember', 'torch', 'iron_dagger', 'boar_tusk'], n: 5 },
];
const at = (p, x, z) => { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); return { x: p.x + x * c + z * s, z: p.z - x * s + z * c }; };
/* the places at each: `mk0` behind the counter, `mk0p` behind the barrow, `mk0a` and `mk0b` before the counter's two ends,
   the middle left for you */
const PARK = 2.0, HAND = 0.98;      /* the barrow's place behind the stall, and how far before its handler its middle is */
PITCHES.forEach((p, i) => {
  const e = p.side; WORK['mk' + i] = { ...at(p, 0, -0.2), yaw: p.yaw, via: [] };
  WORK['mk' + i + 'p'] = { ...at(p, e * HAND, PARK), yaw: p.yaw + e * PI / 2, via: [at(p, e * 3.1, 0.2), at(p, e * 2.9, PARK)] };
  WORK['mk' + i + 'a'] = { ...at(p, -1.0, -1.95), yaw: p.yaw + PI + 0.15 }; WORK['mk' + i + 'b'] = { ...at(p, 1.0, -1.95), yaw: p.yaw + PI - 0.15 };
});

// ---- the hands of those who sell, set up, wheel and look
const up2 = (u, a, b) => smooth(a, a + 0.12, u) * (1 - smooth(b - 0.12, b, u));
const SETUP = (P, t) => { const k = up2((t * 0.24) % 1, 0.1, 0.75); P.rw = P.lw = 1; P.rh.set(0.18, 0.86 + 0.5 * k, -0.4 - 0.05 * k); P.lh.set(-0.18, 0.86 + 0.5 * k, -0.4 - 0.05 * k); P.rd.set(0, 0.2, -1); P.lean = 0.2 * (1 - k); P.head = -0.25 + 0.3 * k; };
SETUP.keep = true;
const SELL = (P, t) => { const u = (t * 0.11) % 1, k = up2(u, 0.35, 0.62); P.rw = P.lw = 1; P.lh.set(-0.24, 0.98, -0.42); P.rh.set(0.24 + 0.1 * k, 0.98 + 0.2 * k, -0.42 - 0.1 * k); P.rd.set(0.1 * k, 0.1, -1); bare(P, [-0.5 * k, 1.5 * k - 1, -0.4 * k], [0, -1, 0], 0.3); P.lean = 0.12 * (1 - 0.6 * k); P.twist = -0.12 * k; };
const WHEEL = (P) => { P.rw = P.lw = 1; P.rh.set(0.25, 0.86, -0.34); P.lh.set(-0.25, 0.86, -0.34); P.rd.set(0, -0.1, -1); P.lean = 0.16; };
const LOOK = (P, t) => { const u = (t * 0.085) % 1, k = up2(u, 0.5, 0.72); P.rw = 1; P.rh.set(0.04 + 0.16 * k, 1.36 - 0.28 * k, -0.2 - 0.3 * k); P.rd.set(0, 0.6 - 0.6 * k, -0.8); P.lw = 1; P.lh.set(0.02, 1.12, -0.22); bare(P, [-0.3 * k, -k, 1 - k], [0, 0, 1], 0.34); P.head = -0.2; };

export const TRADERS = PITCHES.map((p, i) => ({ home: p.home, look: p.look, wheel: WHEEL, pitch: i, day: [[0, p.home]],
  fair: [[p.out, `mk${i}p`], [UP - 0.07, 'mk' + i, SETUP], [UP + SET + 0.03, 'mk' + i, SELL], [END, 'mk' + i, SETUP], [END + 0.5, `mk${i}p`], [END + 0.56, p.home]] }));
/* the village's own, on market day: of the six by their place in `TOWN`, of the ten by name. As their own rows are written */
export const FAIR = {
  town: {
    0: [[5.6, 'south', 'hoe'], [9.0, 'mk2a', LOOK], [11.4, 'mk0b', LOOK], [13.0, 'south', 'hoe'], [17.6, 'bar', 'talk'], [21.6, 'c5']],
    2: [[6.8, 'well', 'scrub'], [9.0, 'mk0a', LOOK], [10.9, 'mk1b', LOOK], [11.8, 'c3'], [13.2, 'mk2b', LOOK], [15.0, 'well', 'scrub'], [16.8, 'c3'], [19.2, 'nook2', 'talk'], [22.0, 'c3']],
    4: [[8.0, 'pew', 'pray'], [10.0, 'mk1a', 'arms'], [12.2, 'c1'], [15.0, 'mk0b', 'arms'], [18.2, 'hearth2', 'warm'], [21.0, 'c1']],
    5: [[5.8, 'southb', 'hoe'], [13.0, 'mk1a', LOOK], [15.4, 'mk2a', LOOK], [17.8, 'nook3', 'talk'], [22.4, 'c2']],
  },
  ten: {
    oswin: [[6.5, 'post'], [9.6, 'mk2b', 'arms'], [11.7, 'post'], [12.6, 'post', 'meal'], [13.0, 'post'], [18.9, 'small1', 'eat'], [21.3, 'c2']],
    edna: [[6.8, 'post'], [12.6, 'post', 'meal'], [13.0, 'post'], [14.2, 'mk1b', 'arms'], [16.4, 'post'], [19.3, 'ednaTable', 'mend'], [22.0, 'ednaBed', 'sleep']],
  },
};
export const fair = () => marketOn(ID, S.w.day);

// ---- what is on the boards
export function stock(i, day) {
  const p = PITCHES[i], R = rng(`market:${ID}:${i}:${day}`), pool = p.some.slice(), out = p.always.slice();
  for (let k = 0; k < p.n && pool.length; k++) out.push(pool.splice(Math.floor(R() * pool.length), 1)[0]);
  return out;
}
function open(i) { const id = `market:${ID}:${i}`; SHOPS[id] = stock(i, S.w.day); SHOPS[id].who = { name: PITCHES[i].name, title: 'Ashenmoor market' }; G.Panels.open('shop', id); }
export const isOpenNow = () => marketOn(ID, S.w.day, G.sky.hour);

/* how far up it is, 0 to 1: the three go up a little after one another */
export function up(i, day = S.w.day, hour = G.sky.hour) {
  if (!marketOn(ID, day)) return 0; const m = market(ID);
  return hour < 13 ? clamp((hour - UP - 0.015 * i) / SET, 0, 1) : 1 - clamp((hour - m.to - 0.02 - 0.015 * i) / DOWN, 0, 1);
}

// ---- the stall, piece by piece, in its own frame: the counter's front looks to −z
const POLE = 0x5a4028, BOARD = 0x7a5836, ROPE = 0x6a5838, TOP = 0.92, C0 = -1.28, C1 = -0.58, HX = 1.62;
const FRONT = 2.18, BACK = 2.5, ZF = -2.12, ZB = 0.62;     /* the cloth's two edges: over one who stands before the counter too */
const poles = (M) => { M.ink(POLE, SURF.wood); for (const s of [-1, 1]) { M.box(s * 1.72, BACK / 2, 0.5, 0.036, BACK / 2, 0.036).box(s * 1.72, FRONT / 2 + 0.03, -1.75, 0.036, FRONT / 2 + 0.03, 0.036); } M.box(0, BACK - 0.03, 0.5, 1.8, 0.03, 0.03).box(0, FRONT + 0.03, -1.75, 1.8, 0.03, 0.03); };
const board = (p) => (M) => {
  M.ink(BOARD, SURF.wood); for (let k = 0; k < 3; k++) M.box(0, TOP - 0.03, C0 + 0.12 + k * 0.235, HX, 0.03, 0.112);
  M.ink(POLE, SURF.wood); for (const s of [-1, 1]) for (const z of [C0 + 0.1, C1 - 0.08]) { M.box(s * 1.2, (TOP - 0.06) / 2, z, 0.035, (TOP - 0.06) / 2, 0.035); } for (const s of [-1, 1]) M.box(s * 1.2, 0.4, (C0 + C1) / 2, 0.025, 0.03, 0.3);
  /* a cloth over its front, hung in folds */
  const n = 9, w = 2 * HX / n; for (let k = 0; k < n; k++) { M.ink(k % 2 ? p.cloth[1] : p.cloth[0], SURF.cloth, 0.05); const x = -HX + k * w, a = C0 - 0.02 - 0.03 * (k % 2), b = C0 - 0.02 - 0.03 * ((k + 1) % 2); M.quad([x + w, 0.2, b], [x, 0.2, a], [x, TOP + 0.005, C0 - 0.01], [x + w, TOP + 0.005, C0 - 0.01], 0.74, 0.74, 1, 1); M.quad([x, 0.2, a], [x + w, 0.2, b], [x + w, TOP, C0 - 0.01], [x, TOP, C0 - 0.01], 0.5, 0.5, 0.6, 0.6); }
};
const awning = (p) => (M) => {
  const n = 9, X = (k) => -1.86 + 3.72 * k / n, zs = [ZB, -0.35, -1.3, ZF], Y = (z) => FRONT + (BACK - FRONT) * (z - ZF) / (ZB - ZF) + 0.06, sag = [0, 0.07, 0.07, 0];
  for (let k = 0; k < n; k++) {
    M.ink(k % 2 ? p.cloth[1] : p.cloth[0], SURF.cloth, 0.04);
    for (let j = 0; j < 3; j++) { const a = [X(k), Y(zs[j]) - sag[j], zs[j]], b = [X(k + 1), Y(zs[j]) - sag[j], zs[j]], c = [X(k + 1), Y(zs[j + 1]) - sag[j + 1], zs[j + 1]], d = [X(k), Y(zs[j + 1]) - sag[j + 1], zs[j + 1]]; M.quad(a, b, c, d); M.quad(b, a, d, c, 0.6, 0.6, 0.6, 0.6); }
    /* the front's hanging edge, cut in points */
    const y = Y(ZF), m = (X(k) + X(k + 1)) / 2; for (const f of [0, 1]) { const q = [[X(k + 1), y, ZF], [X(k), y, ZF], [X(k), y - 0.16, ZF - 0.01], [X(k + 1), y - 0.16, ZF - 0.01]], o = [m, y - 0.29, ZF - 0.01]; if (f) { M.quad(q[3], q[2], q[1], q[0], 0.95, 0.95, 1, 1).tri(o, q[2], q[3]); } else { M.quad(q[0], q[1], q[2], q[3], 0.7, 0.7, 0.6, 0.6).tri(q[2], o, q[3], 0.6, 0.6, 0.6); } }
  }
};
const basket = (M, x, z, r, hex, heap, R) => { M.ink(0x8a6a3c, SURF.thatch, 0.1).drum(x, TOP, z, r * 0.78, r, 0.17, 9, false).drum(x, TOP + 0.15, z, r * 1.05, r * 1.05, 0.035, 9, true); for (let k = 0; k < heap; k++) { const a = k * 2.4, d = r * 0.6 * Math.sqrt(k / heap); M.ink(hex[k % hex.length], 0, 0.12).drum(x + Math.cos(a) * d, TOP + 0.17, z + Math.sin(a) * d, 0.055, 0.045, 0.05 + 0.03 * R(), 6); } };
const jar = (M, x, z, r, h, hex, lid) => { M.ink(hex, 0, 0.08).drum(x, TOP, z, r * 0.8, r, h * 0.55, 8, false).drum(x, TOP + h * 0.55, z, r, r * 0.6, h * 0.3, 8, false).drum(x, TOP + h * 0.85, z, r * 0.6, r * 0.65, h * 0.15, 8); M.ink(lid, SURF.cloth).drum(x, TOP + h, z, r * 0.72, r * 0.6, 0.03, 8); };
/* a thing hung from the front rail, by its cord: `hung(M, x, len, draw)` */
const hung = (M, x, len, z = -1.75) => { M.ink(ROPE, 0).box(x, FRONT - len / 2, z, 0.008, len / 2, 0.008); return FRONT - len; };
const ZC = (C0 + C1) / 2;
/* the goods of each trade, in the four or five handfuls they are set out in */
const GOODS = {
  meat: [
    (M) => { for (const [x, r] of [[-1.25, 0.13], [-0.88, 0.11]]) { M.ink(0x8a4a34, 0, 0.12).log(x, TOP + 0.12, ZC, r, 0.16, 9, 1.2); M.ink(0xd8c8a4).log(x + 0.02, TOP + 0.12, ZC - 0.17, 0.035, 0.07, 6, PI / 2); } },
    (M) => { M.ink(0x9a7a50, SURF.wood).box(-0.2, TOP + 0.025, ZC, 0.34, 0.025, 0.24); for (let k = 0; k < 4; k++) M.ink(k % 2 ? 0xa04a3c : 0x8a3a30, 0, 0.1).box(-0.42 + k * 0.14, TOP + 0.08, ZC + 0.03 * (k % 2), 0.05, 0.035, 0.15, 0.2); M.ink(0x9aa0a6).box(0.06, TOP + 0.06, ZC - 0.02, 0.012, 0.004, 0.13, 0.4); M.ink(POLE, SURF.wood).box(0.115, TOP + 0.06, ZC + 0.14, 0.014, 0.012, 0.05, 0.4); },
    (M) => { for (let k = 0; k < 4; k++) M.ink([0x7a5a3c, 0x9a8a72, 0x5a4632, 0x8a6c48][k], SURF.thatch, 0.14).box(0.95, TOP + 0.035 + k * 0.055, ZC + 0.02 * (k % 2), 0.36 - 0.02 * k, 0.03, 0.27, 0.06 * (k % 3 - 1)); },
    (M) => { for (const [x, h] of [[-1.35, 0.3], [-1.12, 0.36], [1.15, 0.32]]) { const y = hung(M, x, 0.3); M.ink(0x6a4030, 0, 0.12).drum(x, y - h, -1.75, 0.045, 0.085, h * 0.55, 7).drum(x, y - h * 0.45, -1.75, 0.085, 0.03, h * 0.45, 7); } },
    (M) => { const x = 1.42, y = FRONT; M.ink(0x6e553c, SURF.thatch, 0.1).cloth([x - 0.02, y, -1.4], [x + 0.02, y, -0.7], [x + 0.02, y - 0.95, -0.6], [x - 0.02, y - 0.95, -1.5], 0.04); },
  ],
  herbs: [
    (M, R) => { basket(M, -1.25, ZC, 0.24, [0x6a8a4a, 0x7a9a58, 0x567a3c], 14, R); },
    (M, R) => { basket(M, -0.68, ZC, 0.22, [0x4a5c9a, 0x5a6cb0, 0x3c4a80], 12, R); },
    (M) => { [[-0.2, 0.08, 0.26, 0x7a4a34], [0.02, 0.07, 0.2, 0x5c6a58], [0.22, 0.085, 0.3, 0x8a6a48], [0.02, 0.06, 0.16, 0x9a8a68]].forEach((q, k) => jar(M, q[0], ZC + (k === 3 ? -0.2 : 0.12 * (k % 2)), q[1], q[2], q[3], 0xd2c39c)); },
    (M, R) => { basket(M, 0.75, ZC, 0.22, [0xc8a03c, 0xd8b858, 0xe0d0a0], 13, R); M.ink(0xa8b8a0, 0, 0.05); for (let k = 0; k < 4; k++) M.drum(1.12 + 0.12 * (k % 2) + 0.04 * k, TOP, ZC - 0.14 + 0.11 * k, 0.035, 0.035, 0.12, 7).drum(1.12 + 0.12 * (k % 2) + 0.04 * k, TOP + 0.12, ZC - 0.14 + 0.11 * k, 0.014, 0.016, 0.06, 6); },
    (M) => { for (const [x, h, c] of [[-1.4, 0.34, 0x6a7a44], [-1.15, 0.28, 0x8a8a4c], [-0.88, 0.36, 0x5c7040], [0.9, 0.3, 0x8c7a9a], [1.18, 0.36, 0x6a7a44], [1.44, 0.28, 0xa89a58]]) { const y = hung(M, x, 0.24); M.ink(c, SURF.thatch, 0.16).drum(x, y - h, -1.75, 0.11, 0.025, h, 7); } },
  ],
  odds: [
    (M) => { M.ink(0x4a3428, SURF.wood).box(-1.2, TOP + 0.1, ZC, 0.26, 0.1, 0.17, 0.1); M.ink(0x8a7a4a).box(-1.2, TOP + 0.1, ZC - 0.175, 0.27, 0.015, 0.008, 0.1).box(-1.22, TOP + 0.13, ZC - 0.18, 0.03, 0.035, 0.012, 0.1); },
    (M) => { for (let k = 0; k < 4; k++) M.ink([0x6a2e24, 0x2e4038, 0x5a4a30, 0x34405a][k], 0, 0.05).box(-0.62 + 0.012 * (k % 2), TOP + 0.03 + k * 0.05, ZC, 0.13, 0.023, 0.17, 0.12 * (k % 3 - 1)); jar(M, -0.3, ZC + 0.1, 0.09, 0.24, 0x7a8a8c, 0x5a4a30); },
    (M) => { M.ink(0x3c2a24, SURF.cloth).box(0.28, TOP + 0.008, ZC, 0.36, 0.008, 0.25); M.ink(0xa8acb0); for (let k = 0; k < 3; k++) M.box(0.08 + k * 0.17, TOP + 0.024, ZC - 0.03, 0.013, 0.006, 0.13, 0.25); M.ink(0x4a3020, SURF.wood); for (let k = 0; k < 3; k++) M.box(0.117 + k * 0.17, TOP + 0.026, ZC + 0.13, 0.014, 0.012, 0.045, 0.25); M.ink(0xb8923c).drum(0.5, TOP + 0.016, ZC - 0.14, 0.05, 0.05, 0.012, 9).drum(0.12, TOP + 0.016, ZC - 0.2, 0.03, 0.03, 0.03, 7); },
    (M) => { M.ink(0x8a6a3c, SURF.thatch, 0.1).drum(1.12, TOP, ZC, 0.17, 0.2, 0.26, 9, false); for (let k = 0; k < 6; k++) { const a = k * 1.05; M.ink([0x6a5030, 0x8a6a42, 0x54402a][k % 3], SURF.wood).box(1.12 + Math.cos(a) * 0.09, TOP + 0.34, ZC + Math.sin(a) * 0.09, 0.014, 0.3 + 0.04 * (k % 3), 0.014); } },
    (M) => { for (const [x, c] of [[-1.38, 0xb8923c], [-1.05, 0x9aa0a6], [0.98, 0xb0653a], [1.3, 0xb8923c]]) { const y = hung(M, x, 0.3); M.ink(c, 0, 0.05).drum(x, y - 0.17, -1.75, 0.095, 0.06, 0.13, 8).drum(x, y - 0.04, -1.75, 0.06, 0.02, 0.04, 8); } const y = hung(M, 0.62, 0.2); M.ink(0x7a2e34, SURF.cloth).cloth([0.5, y, -1.75], [0.74, y, -1.75], [0.74, y - 0.42, -1.75], [0.5, y - 0.42, -1.75], 0.1); },
  ],
};
/* a part: when it goes up (a share of the whole), the height it grows from, and its drawing. The cloth is drawn out from the back */
const partsOf = (p) => [{ a: 0, b: 0.16, f: 0, d: poles }, { a: 0.16, b: 0.3, f: 0, d: board(p) }, { a: 0.3, b: 0.48, f: null, d: awning(p) }, ...GOODS[p.goods].map((d, k) => ({ a: 0.52 + k * 0.095, b: 0.58 + k * 0.095, f: k === GOODS[p.goods].length - 1 || (p.goods === 'meat' && k === 3) ? FRONT : TOP, d }))];

function barrow() {
  const M = new Mesher(61); M.ink(BOARD, SURF.wood).box(0, 0.5, -0.08, 0.3, 0.025, 0.42); for (const s of [-1, 1]) { M.box(s * 0.31, 0.62, -0.08, 0.02, 0.14, 0.44); M.ink(POLE, SURF.wood).box(s * 0.25, 0.5, 0.26, 0.025, 0.025, 0.62).box(s * 0.25, 0.24, 0.3, 0.025, 0.24, 0.025).box(s * 0.09, 0.4, -0.6, 0.02, 0.025, 0.2); M.ink(BOARD, SURF.wood); }
  M.box(0, 0.62, -0.51, 0.31, 0.14, 0.02).box(0, 0.6, 0.35, 0.31, 0.1, 0.02); M.ink(POLE, SURF.wood).log(0, 0.25, -0.68, 0.25, 0.035, 12); M.ink(0x3a3a3c).log(0, 0.25, -0.68, 0.06, 0.06, 8); return M;
}
/* its load under a sheet, while the goods are not on the board */
const LOAD = (p) => { const M = new Mesher(67); M.ink(p.cloth[1], SURF.cloth, 0.06).roof(0, 0.72, -0.08, 0.33, 0.45, 0.2, 0, p.cloth[1], 0.04); M.ink(p.cloth[0], SURF.cloth, 0.06).log(0, 0.93, -0.08, 0.07, 0.3, 7, PI / 2); return M; };

const MADE = [];
/* what is solid is there from the vale's first frame, and holds nobody but while its stall is up: so that the vale has the
   same solids on every day (the `saves` suite counts them). What is drawn is made on the first market day there is */
function ground(p, i) {
  const o = { p, y: heightAt(p.x, p.z), parts: [], solids: [], whole: null, def: partsOf(p) }, Z = Zones.vale, c = at(p, 0, ZC), b = at(p, 0, PARK), r = at(p, 0, (ZF + ZB) / 2);
  o.solids.push([0.2, Z.box(c.x, c.z, HX, 0.37, p.yaw, o.y - 1, o.y + TOP)]);
  for (const s of [-1, 1]) for (const z of [0.5, -1.75]) { const q = at(p, s * 1.72, z); o.solids.push([0.08, Z.circle(q.x, q.z, 0.08, o.y - 1, o.y + 2.2)]); }
  o.stood = Z.box(b.x, b.z, 0.62, 0.36, p.yaw, o.y - 1, o.y + 0.8);
  /* its cloth keeps the rain off while it is up (world/shelter.js) */
  o.roof = { id: 'market:' + i, zone: 'vale', kind: 'canvas', x: r.x, z: r.z, yaw: p.yaw, hx: 1.86, hz: (ZB - ZF) / 2, top: o.y + FRONT, open: true }; o.dry = false; return o;
}
function draw(o, i) {
  const p = o.p, place = (m) => { m.position.set(p.x, o.y, p.z); m.rotation.y = p.yaw; m.updateMatrix(); m.visible = false; G.scene.add(m); return m; }, put = (m) => { m.visible = false; G.scene.add(m); return m; };
  const all = new Mesher(71 + i); for (const q of o.def) q.d(all, rng('market:goods:' + i)); o.whole = place(all.mesh('market:' + i));
  /* the pieces by themselves are made the first time one is seen going up */
  o.split = () => { if (!o.parts.length) for (const q of o.def) { const M = new Mesher(71 + i); q.d(M, rng('market:goods:' + i)); o.parts.push(place(M.mesh('market:' + i + ':part'))); } };
  o.cart = put(barrow().mesh('market:barrow')); o.load = put(LOAD(p).mesh('market:load'));
}
const _p = { x: 0, z: 0 };
/* every frame in the vale (game/play.js) */
export const Market = {
  tick() {
    const on = G.zone === 'vale' && !G.burned, live = on && fair(); if (on && !MADE.length) PITCHES.forEach((p, i) => MADE.push(ground(p, i)));
    const pl = G.player.pos;
    MADE.forEach((o, i) => {
      const u = live ? up(i) : 0; for (const [a, s] of o.solids) s.dead = u < a;
      if ((u >= 0.48) !== o.dry) { o.dry = !o.dry; if (o.dry) shelter(o.roof); else ROOFS.splice(ROOFS.findIndex((q) => q.id === o.roof.id), 1); }
      if (!o.whole) { if (!live) { o.stood.dead = true; return; } draw(o, i); }
      const near = on && Math.hypot(o.p.x - pl.x, o.p.z - pl.z) < 170; o.whole.visible = near && u >= 1;
      if (near && u > 0 && u < 1) o.split();
      o.parts.forEach((m, k) => {
        const q = o.def[k], e = smooth(q.a, q.b, u); m.visible = near && u > 0 && u < 1 && e > 0.01; if (!m.visible) return;
        if (q.f === null) { m.scale.set(1, 1, Math.max(0.03, e)); const b = at(o.p, 0, ZB * (1 - m.scale.z)); m.position.set(b.x, o.y - (1 - e) * 0.02, b.z); } else { m.scale.set(1, Math.max(0.03, e), 1); m.position.y = o.y + q.f * (1 - m.scale.y); }
        m.updateMatrix();
      });
      /* the barrow: before its handler while they wheel it, and stood behind the stall while they sell */
      const t = trader(i), q = t && t.at, leg = q && q.leg.to; let cart = null;
      if (live && q && !q.hide) { if (leg === 'mk' + i) { const b = at(o.p, 0, PARK); _p.x = b.x; _p.z = b.z; cart = o.p.yaw + o.p.side * PI / 2; } else { _p.x = t.pos.x - Math.sin(t.yaw) * HAND; _p.z = t.pos.z - Math.cos(t.yaw) * HAND; cart = t.yaw; } }
      o.stood.dead = !(live && leg === 'mk' + i); o.cart.visible = near && cart !== null; o.load.visible = o.cart.visible && u < 0.55;
      if (o.cart.visible) for (const m of [o.cart, o.load]) { m.position.set(_p.x, heightAt(_p.x, _p.z), _p.z); m.rotation.y = cart; m.updateMatrix(); }
    });
  },
  /* what one can do at the stalls: handed to play.js with the vale's other spots */
  spots: PITCHES.map((p, i) => ({ id: 'market:' + i, zone: 'vale', ...at(p, 0, -1.7), r: 1.9, label: 'Trade: ' + p.name.toLowerCase(), trade: { only: true }, when: () => isOpenNow() && up(i) >= 1, act: () => open(i) })),
};
const trader = (i) => G.town.find((t) => t.o.pitch === i);
