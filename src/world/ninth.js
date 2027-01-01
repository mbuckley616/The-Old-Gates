/* global THREE */
// The miller's child, who is number nine (Session 3962; docs/story/the-deepwood-lines.md, section 8, chosen by Michael on 28 Dec 2026, #3444). No name, and never said whether
// a son or a daughter: they are "the miller's child" on the screen. Every word is in game/wick-folk-words.js; where they are is `whereabouts()` of game/tagnine.js.
//   'tower'   on what is left of the roof of Greywatch, lying along the west wall under its top on a blanket, with half a loaf, at any hour. Nobody in the yard can see them,
//             and they are nobody's enemy: no blow is ever aimed at them
//   'mill'    on the bench by the mill's door, in a floury apron, sewing up a sack. They are spoken to through their mother
//   'gone'    a blanket, folded, and half a loaf on it
import { G } from '../game/ctx.js';
import { LINE_MOOD } from '../game/talkmood.js';
import { give, has, sat, sit, sitter } from '../game/sitters.js';
import { burnt, town } from '../game/wick.js';
import { NINTH } from '../game/wick-folk-words.js';
import { torn, whereabouts } from '../game/tagnine.js';
import { LOOKS, SCALE } from '../actors/folk.js';
import { GREY, greyAt } from './greywatch.js';
import { Mesher, SURF } from './kit.js';
import { box, drum, floorAt, inHand, resident, thing } from './wickprops.js';

const met = () => sit('ninth:met'), mended = () => town() === 'sell';
export const Ninth = sitter('ninth', { words: NINTH, when: {
  'The first time': () => true,
  'You come back': () => !!sat('ninth:met'),
  'You come back, and there has been a fire over the pass: once': () => !!sat('ninth:met') && burnt() && !sat('ninth:fire'),
  'you have asked Sorcha about it, and not said this': () => !!sat('sorcha:nine') && !sat('ninth:nine'),
  'you have not asked': () => true /* a question stays (Session 4165) */,
  'you have met Aoife, and not said this': () => !!sat('aoife:met') && !sat('ninth:mother'),
  'you know who they are': () => !!sat('ninth:mother') || !!sat('ninth:tag'),
  'you have not got their half of the tag': () => !sat('ninth:tag'),
  'the wheel is mended': mended, 'the wheel is not mended': () => !mended(),
}, does: {
  first: met, again: met, fire: () => sit('ninth:fire'), nine: () => sit('ninth:nine'), bread: () => sit('ninth:bread'), why: () => sit('ninth:why'), mother: () => sit('ninth:mother'),
  tag: () => { if (!sat('ninth:tag')) { sit('ninth:tag'); if (!has('half_tag_nine')) give('half_tag_nine'); torn(); } },
} });

/* the tower's roof, in the fort's frame (world/greywatch.js: the tower's middle is u 0, w −9, its roof 20 m over the yard) */
const ROOF = GREY.y + 20, LIE = greyAt(-2.86, -8.0), ALONG = Math.atan2(-Math.sin(GREY.rot), -Math.cos(GREY.rot)) /* the feet to the south, toward where you come up */;
const BENCH = { x: 302.35, z: 427.75, high: 0.44 };
/* on their back, the loaf in both hands on their chest; and a bite of it now and then */
const lies = (P, t, h) => { const u = (t / 8) % 1, k = u < 0.5 ? 0 : u < 0.6 ? (u - 0.5) / 0.1 : u < 0.72 ? 1 : u < 0.84 ? 1 - (u - 0.72) / 0.12 : 0; P.rw = P.lw = 1; P.rh.set(0.1 - 0.07 * k, h + 0.33 + 0.05 * Math.sin(k * Math.PI), 0.16 + 0.24 * k); P.rd.set(-0.9, 0.1, 0.3); P.lh.set(-0.08, h + 0.32, 0.12); P.head = -0.16; };
const still = (P, t, h) => lies(P, 0, h);
/* a needle drawn through the sack's mouth and out to the arm's length */
const sews = (P, t, c) => { const u = (t * 0.42) % 1, k = u < 0.45 ? 0 : Math.sin((u - 0.45) / 0.55 * Math.PI); P.rw = P.lw = 1; P.lh.set(-0.09, 1.2 + c.dy, -0.35); P.rh.set(0.05 + 0.2 * k, 1.23 + c.dy + 0.16 * k, -0.35 + 0.03 * k); P.rd.set(-0.7, 0.2, -0.6); P.lean = 0.1; P.head = -0.4; };
LINE_MOOD.ninth = { '*': 'calm', first: 'afraid', down: 'wry', nine: 'noticing', bread: 'amused', why: 'calm', road: 'sad', mother: 'noticing', going: 'noticing', stopped: 'sad', home: 'wary', tag: 'pleased', ought: 'wary', again: 'calm', fire: 'sad' };
LOOKS.ninth = { fair: 0.5, faceSeed: 12, skin: 0xcfa07e, hair: 0x7a4e2c, hairStyle: 'tail', tunic: 0x8a7a62, sleeve: 0xc4b698, apron: 0xd8d0be, trousers: 0x4a4034, boots: 0x3a2a1c, leather: 0x3a2a1a, trim: 0x6a5a46, skirt: 'tunic', bulk: 0.8, shoulders: 0.86 };
SCALE.ninth = 0.9;
let PL = null, was = null;
const settle = (T) => { if (!T.bed) return; const at = whereabouts(); T.bed.visible = at === 'tower'; T.fold.visible = at !== 'tower'; };
export const T = resident('ninth', {
  name: 'The miller’s child', start: LIE, sight: 110, shown: () => whereabouts() !== 'gone' && !(whereabouts() === 'mill' && !sewing()),
  make(T) {
    const M = new Mesher(3968); M.at(LIE[0], ROOF, LIE[1], ALONG).ink(0x6a6254, SURF.cloth, 0.1).box(0, 0.02, -0.1, 0.36, 0.02, 0.92).ink(0x5a5346, SURF.cloth, 0.08).box(0.02, 0.055, 0.68, 0.24, 0.05, 0.14); T.bed = T.add(M.mesh('greywatch:blanket'));
    const N = new Mesher(3969), [x, z] = LIE; N.at(x, ROOF, z, ALONG).ink(0x6a6254, SURF.cloth, 0.08).box(0, 0.035, 0, 0.25, 0.034, 0.19).box(0.006, 0.1, 0.004, 0.244, 0.03, 0.184).box(-0.004, 0.158, 0, 0.24, 0.028, 0.18); N.ink(0xb0793c, SURF.plain, 0.08).drum(0.02, 0.186, 0, 0.085, 0.1, 0.045, 9).drum(0.02, 0.231, 0, 0.1, 0.035, 0.06, 9); T.fold = T.add(N.mesh('greywatch:folded'));
    const y = floorAt(BENCH.x, BENCH.z), B = new Mesher(3970); B.at(BENCH.x, y, BENCH.z).ink(0x5a4632, SURF.wood, 0.1).box(0, BENCH.high - 0.03, 0, 0.19, 0.03, 0.62); for (const s of [-1, 1]) B.box(0, (BENCH.high - 0.06) / 2 - 0.05, s * 0.48, 0.15, (BENCH.high - 0.06) / 2 + 0.05, 0.03); T.add(B.mesh('hearthwick:millbench')); G.Zones.deepwood.box(BENCH.x, BENCH.z, 0.19, 0.62, 0, y - 1, y + BENCH.high - 0.02);
    T.loaf = T.add(thing([[drum(0.075, 0.085, 0.035, 0, 0.0, 0, 10), 0xa87036], [drum(0.085, 0.03, 0.05, 0, 0.042, 0, 10), 0xb87f42], [box(0.004, 0.06, 0.13, 0.055, 0.02, 0), 0xe6d2a2]])); 
    T.sack = T.add(thing([[box(0.3, 0.26, 0.17, 0, -0.14, 0.02), 0xc2b48e], [box(0.31, 0.035, 0.1, 0, 0.0, 0.01), 0xb5a680], [box(0.26, 0.008, 0.012, 0, 0.02, -0.045), 0x5a4632]]));
    T.needle = T.add(thing([[box(0.003, 0.003, 0.075), 0xc8ccd2]]));
    PL = { tower: { x: LIE[0], z: LIE[1], y: ROOF, yaw: ALONG, there: true, turns: false, lie: 0.045, busy: true, does: lies }, mill: { x: BENCH.x, z: BENCH.z, y, yaw: -Math.PI / 2, there: true, turns: false, seat: BENCH.high, rest: 'chair', does: sews, mute: true } };
    settle(T);
  },
  where: () => (whereabouts() === 'mill' ? PL.mill : PL.tower),
  during: () => still,
  after(T) { if (was !== whereabouts()) { was = whereabouts(); settle(T); } for (const k of ['loaf', 'sack', 'needle']) T[k].visible = false; if (!T.vis) return; const f = T.folk; if (T.at === PL.tower) inHand(f, T.loaf, 'handR', 0.03); else { inHand(f, T.sack, 'handL', -0.02); T.sack.position.x += Math.cos(f.yaw) * 0.09; T.sack.position.z -= Math.sin(f.yaw) * 0.09; inHand(f, T.needle, 'handR', 0, 1.2); } },
  away: settle,
});
function sewing() { const h = G.sky.hour; return h >= 6.5 && h < 19.5; }
G.on('ninth', () => { if (T.folk) { settle(T); T.folk.settle(); } });
export const roofSpots = (add) => add({ id: 'greywatch:blanket', zone: 'deepwood', x: LIE[0], z: LIE[1], y: ROOF, r: 1.8, label: 'Look at the blanket', when: () => whereabouts() !== 'tower', act: () => G.emit('note', 'A blanket, folded. There is half a loaf on it.') });
G.ninth = { T, PLACES: () => PL };
