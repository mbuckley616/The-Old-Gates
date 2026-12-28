/* global THREE */
// The quiet rider (Session 3940; docs/story/the-deepwood-lines.md, section 9, chosen by Michael on 28 Dec 2026, #3444). He went north in the spring and has come back on
// foot, the only one who ever has. Every word he says is in game/wick-smith-words.js; when he is here is `rider()` of game/wick.js.
//   told to sell  he stands at the stall his mare was in, a hand held out, and Wat counts coins into it (`coins`, world/wat.js): on one visit, and then he has gone
//   told to keep  he is in the stall with her, his hand flat on her side, every day and whatever the hour. He says he will be off in the morning
// The mare is the ninth horse, the one Wat does not lend after the fire (`MARE`, world/wat.js). Every place and number is a first guess.
import { G } from '../game/ctx.js';
import { S, note } from '../game/state.js';
import { LINE_MOOD } from '../game/talkmood.js';
import { sat, sit, sitter } from '../game/sitters.js';
import { rider, said } from '../game/wick.js';
import { RIDER } from '../game/wick-smith-words.js';
import { Ride } from '../game/ride.js';
import { LOOKS, SCALE } from '../actors/folk.js';
import { sitting } from '../actors/sitting.js';
import { STALLS } from './hearthwick.js';
import { MARE } from './wat.js';

const EAST = -Math.PI / 2, T = { folk: null, w: undefined, P: null };
/* the journal's page of it, once (the page's section 10: its words) */
const PAGE = { sell: 'One of them came back. He walked in while I was there, and asked if she had been eating.', keep: 'One of them came back. He says he will be off in the morning.' };
const write = (k) => { if (!S.c.journal.some((e) => e.text === PAGE[k])) note(PAGE[k], 'till_theyre_back'); };
/* he is spoken to "on another day" when it is one */
const before = () => sat('rider:met') !== undefined && sat('rider:met') !== S.w.day;
export const Rider = sitter('wickrider', { words: RIDER, when: {
  'You said sell: he is at an empty stall': () => said() === 'sell',
  'You said keep: he is in the stall with his mare': () => said() === 'keep',
  'You said keep: any later time': () => said() === 'keep' && before(),
}, does: {
  stallsold: () => write('sell'),
  stallkept: () => { if (sat('rider:met') === undefined) sit('rider:met', S.w.day); },
  again: () => write('keep'),
} });

const palm = (P, t) => { P.rw = 1; P.rh.set(0.44, 1.08 + 0.004 * Math.sin(t * 1.2), -0.2); P.rd.set(0.7, 0.2, -0.6); P.lean = 0.03; P.head = -0.24; };
/* "as if to feel whether she is breathing" */
const side = (P, t) => { P.rw = 1; P.rh.set(0.05, 1.27 + 0.005 * Math.sin(t * 1.5), -0.5); P.rd.set(-0.1, 0.8, -0.6); P.lean = 0.07; P.head = -0.14; };
function places() { const s = STALLS[MARE]; return (T.P = { sell: { x: 366.8, z: 353.0, y: s.y, yaw: EAST, does: palm, turns: false, look: new THREE.Vector3(369.6, s.y + 0.1, s.z) }, keep: { x: 369.45, z: s.z + 0.84, y: s.y, yaw: 0, does: side, turns: false, look: new THREE.Vector3(369.7, s.y + 1.25, s.z) } }); }
const shown = () => !!G.started && !G.opening && G.zone === 'deepwood' && STALLS.length > 8 && rider() === 'come' && T.w === S.w;

/* a thin man the road has been over: a grey coat that was a better one, and boots that are done */
LOOKS.wickrider = { fair: 0.4, faceSeed: 11, skin: 0xb88a6a, hair: 0x6a6056, hairStyle: 'long', beard: 0x6a6056, tunic: 0x565a5c, sleeve: 0x7a766a, trousers: 0x3a3630, boots: 0x3a2c20, leather: 0x32261c, trim: 0x44484a, mantle: 0x43474a, bulk: 0.88, shoulders: 0.96, skirt: 'tunic' };
SCALE.wickrider = 1.0;
LINE_MOOD.wickrider = { '*': 'tired', stallsold: 'calm', me: 'calm', north: 'calm', stallkept: 'noticing', other: 'tired', again: 'calm' };
function tick() {
  if (!G.builtOf || !G.builtOf.deepwood || STALLS.length < 9 || (rider() !== 'come' && !T.folk)) return;
  const f = T.folk, fresh = T.w !== S.w; T.w = S.w; if (!f && G.zone !== 'deepwood') return;
  if (!f) { places(); const q = T.P[said()]; T.folk = sitting('wickrider', { x: q.x, z: q.z, zone: 'deepwood', name: 'The quiet rider', where: () => T.P[said()] || T.P.keep, during: () => (said() === 'sell' ? palm : side), shown }); T.folk.settle(); } else if (fresh) f.settle();
}
const step = Ride.sync; Ride.sync = function () { step.call(this); tick(); };
G.on('wicktown', () => { if (T.folk) T.folk.settle(); });
G.wickrider = { T, get folk() { return T.folk; } };
