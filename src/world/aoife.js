/* global THREE */
// Aoife, the miller (Session 3962; docs/story/the-deepwood-lines.md, section 4, chosen by Michael on 28 Dec 2026, #3444). Every word is in game/wick-folk-words.js.
//   her day      on the mill's forecourt from six until eight. With the wheel broken she grinds by hand, on a quern on a block beside the door; with it mended she sweeps
//                her step, and stands in the doorway with her eyes shut as you come up. In the evening she goes in at her own door
//   her eldest   once she has been told, and if they came home: on the bench by the wall, sewing up a sack (their body is world/ninth.js; she does the talking)
// The mill is not a place one goes into, so the hand mill the page has inside it stands at its door.
import { G } from '../game/ctx.js';
import { LINE_MOOD } from '../game/talkmood.js';
import { MOODS } from '../actors/mood.js';
import { sat, sit, sitter } from '../game/sitters.js';
import { town } from '../game/wick.js';
import { AOIFE } from '../game/wick-folk-words.js';
import { saw, toldAoife, whereabouts } from '../game/tagnine.js';
import { LOOKS, SCALE } from '../actors/folk.js';
import { Mesher, SURF } from './kit.js';
import { drum, floorAt, resident, thing } from './wickprops.js';

const met = () => sit('aoife:met');
export const Aoife = sitter('aoife', { words: AOIFE, when: {
  'The first time': () => true,
  'You told Wat to sell: the wheel is mended': () => town() === 'sell',
  'You told Wat to keep them': () => town() === 'keep',
  'You told her about the tower, the wheel is mended, and you come back: from then on': () => whereabouts() === 'mill',
  'You told her about the tower, the wheel is not mended, and you come back: from then on': () => whereabouts() === 'gone',
  'Wat has told you what the money would do': () => !!sat('wat:ifsell'), 'they asked you not to': () => !!sat('ninth:tag'),
  'you have met the miller’s child, and have not told her': () => !!sat('ninth:met') && sat('aoife:told') === undefined,
}, does: { first: met, mended: met, stopped: met, going: () => { met(); toldAoife(); }, home: () => { met(); saw(); }, gone: () => { met(); saw(); } } });

/* the mill faces east: its door is at (301.4, 425.6) (world/hearthwick.js, `MILLH`) */
const EAST = -Math.PI / 2, STAND = [302.17, 422.7], QUERN = [302.72, 422.7], DOOR = [302.0, 425.6], TOP = 0.8, R = 0.17;
const W = { a: 0 }, _h = new THREE.Vector3();
/* one hand on the peg and round with it, the other feeding the eye of the stone */
const grind = (P, t) => { W.a = t * 1.9 + 0.25 * Math.sin(t * 1.9); const s = Math.sin(W.a), c = Math.cos(W.a), f = Math.max(0, Math.sin(t * 0.7)) ** 6; P.rw = P.lw = 1; P.rh.set(s * R, TOP + 0.14, -0.55 + c * R); P.rd.set(-0.2, -0.75, -0.6); P.lh.set(-0.27 + 0.22 * f, TOP + 0.03 + 0.26 * Math.sin(f * Math.PI / 2), -0.42 - 0.1 * f); P.lean = 0.28; P.twist = 0.06 * s; P.head = -0.34; };
const rests = (P) => { P.rw = P.lw = 1; const s = Math.sin(W.a), c = Math.cos(W.a); P.rh.set(s * R, TOP + 0.17, -0.55 + c * R); P.rd.set(-0.2, -0.75, -0.6); P.lh.set(-0.27, TOP + 0.03, -0.42); P.lean = 0.2; P.head = 0.04; };
const listens = (P, t) => { P.rw = P.lw = 1; P.rh.set(0.05, 1.02, -0.24); P.lh.set(-0.05, 1.0, -0.23); P.rd.set(-0.9, 0.1, -0.2); P.lean = -0.02; P.head = 0.1 + 0.015 * Math.sin(t * 0.8); };
/* "She has her apron off already": both hands behind her at its strings */
const unties = (P) => { P.rw = P.lw = 1; P.rh.set(0.08, 1.02, 0.2); P.lh.set(-0.08, 1.02, 0.2); P.rd.set(-0.8, 0.2, 0.3); P.lean = 0.06; P.head = 0; };
MOODS.hearkening = { cu: 0.006, co: 0.002, lid: -1.05, un: 0.12, bu: 0.004, hp: 0.12, hr: 0.1, ease: 0.4 };   /* the eyes shut, to hear better */
LINE_MOOD.aoife = { '*': 'calm', first: 'strain', wheel: 'wary', who: 'angry', alone: 'wary', when: 'sad', mended: 'hearkening', deaf: 'pleased', stopped: 'tired', tell: 'afraid', roof: 'afraid', going: 'noticing', asked: 'wry', home: 'pleased', child: 'noticing', gone: 'sad', sorry: 'sad' };
LOOKS.aoife = { woman: true, dress: true, fair: 0.45, faceSeed: 9, skin: 0xcb9674, hair: 0x5a3a24, hairStyle: 'bun', tunic: 0x6c5f52, sleeve: 0xe0d8c4, apron: 0xe6dfcd, trim: 0x54483c, boots: 0x3a2c20, leather: 0x3a2a1a, skirt: 'long', bulk: 1.12, shoulders: 1.08 };
SCALE.aoife = 0.99;
let PL = null;
function places() {
  const y = floorAt(...STAND), step = floorAt(...DOOR), by = [[304.6, 424.6]];
  return (PL = { quern: { x: STAND[0], z: STAND[1], y, yaw: EAST, does: grind, turns: false, by }, door: { x: DOOR[0] + 0.1, z: DOOR[1], y: step, yaw: EAST, does: listens, by }, sweep: { x: 303.6, z: 427.2, yaw: Math.PI, does: 'sweep', by }, bench: { x: 303.5, z: 423.9, yaw: 0, does: 'arms', by }, in: { x: DOOR[0], z: DOOR[1], y: step, yaw: Math.PI / 2, in: true, by } });
}
export const T = resident('aoife', {
  name: 'Aoife', title: 'Miller', start: STAND,
  make(T) {
    places(); const [x, z] = QUERN, y = PL.quern.y, M = new Mesher(3964); M.at(x, y, z);
    /* a block of elm, the lower stone let into its top, meal round it, and a sack of barley and a full one by */
    M.ink(0x5a4632, SURF.wood, 0.12).drum(0, -0.3, 0, 0.3, 0.27, TOP + 0.2, 11, true); M.ink(0x8e8a80, SURF.block, 0.06).drum(0, TOP - 0.1, 0, 0.245, 0.245, 0.1, 16, true); M.ink(0xe4dcc6, SURF.plain, 0.05).drum(0, TOP - 0.1, 0, 0.275, 0.25, 0.03, 14, true);
    for (const [dx, dz, h, r, hex] of [[-0.1, -0.72, 0.62, 0.23, 0xc2b48e], [0.28, -1.02, 0.4, 0.22, 0xb5a680]]) { M.ink(hex, SURF.cloth, 0.1).drum(dx, 0, dz, r, r * 0.86, h, 9, true).drum(dx, h, dz, r * 0.86, r * 0.4, 0.09, 9, true); G.Zones.deepwood.circle(x + dx, z + dz, r, y - 1, y + h + 0.05); }
    T.add(M.mesh('hearthwick:quern')); G.Zones.deepwood.circle(x, z, 0.28, y - 1, y + TOP + 0.08);
    T.stone = T.add(thing([[drum(0.225, 0.215, 0.085, 0, 0.045, 0, 18), 0x9a968a], [drum(0.05, 0.05, 0.006, 0, 0.089, 0, 10), 0x3a3630], [drum(0.013, 0.015, 0.21, 0, 0.175, R, 7), 0x5c4630]])); T.stone.position.set(x, y + TOP, z);
  },
  where(T) { if (!PL) places(); const h = G.sky.hour; if (!T.talks() && (h < 6 || h >= 20)) return PL.in; if (town() !== 'sell') return PL.quern; return T.talks() || T.near < 14 ? PL.door : PL.sweep; },
  during: (n) => (n === 'mended' ? listens : n === 'going' ? unties : n === 'stopped' ? grind : PL && T.at === PL.quern ? rests : null),
  after(T) {
    if (!T.stone) return; const f = T.folk, at = T.vis && T.at === PL.quern && !f.busy(); if (at && (T.line === null || T.line === 'stopped' || f.st.gesture)) { f.rig.bones.handR.getWorldPosition(_h); T.stone.rotation.y = Math.atan2(_h.x - QUERN[0], _h.z - QUERN[1]); }   /* the peg is where her hand has got to */
  },
});
G.aoife = { T, PLACES: () => PL };
