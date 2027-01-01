/* global THREE */
// Wat, the stablemaster at Hearthwick (Session 3901; docs/story/the-deepwood-lines.md, chosen by Michael on 28 Dec 2026, #3444). Every word he says is in
// game/wick-words.js; what is done with your answer, and when, is game/wick.js; the horses are world/wickstable.js.
//   his day       down the stalls of the horses that were left, with a bucket and his book under his arm; over the paddock's gate at midday; a broom; his old
//                 grey at the rail; and in the evening a stool in the aisle and the oats added up. He has not slept since lambing: until they are sold he sits
//                 there half the night. His bed is a pallet in the hay loft, up the ladder at the aisle's north end.
//   told to sell  he sweeps stalls that are clean, and is in bed early. Told to keep them, he does what he did, and stands a while by an empty collar.
//   the choice    is put to you once he has asked it (`ask`). One who left before that is asked from the beginning, so that nobody is offered an answer
//                 that cannot be taken back without having heard what it is about.
//   between       your answer and the day it is done he has nothing to say, and works: "You said sell" opens on "All gone by noon", which is not true yet.
//   not yet       what the page has him say of the hay, the horse that gets out and Halfpay: `LATER`, one line each, false until the
//                 job that needs it is built (the page's section 13). The words are here already.
// Every place, hour and number is a first guess.
import { G } from '../game/ctx.js';
import { S } from '../game/state.js';
import { Talk, stage, setStage } from '../game/quests.js';
import { LINE_MOOD } from '../game/talkmood.js';
import { sat, sit, sitter, sitterQuest } from '../game/sitters.js';
import { after, rider, said, tellWat, town } from '../game/wick.js';
import { WAT } from '../game/wick-words.js';
import { Ride } from '../game/ride.js';
import { LOOKS, SCALE } from '../actors/folk.js';
import { sitting } from '../actors/sitting.js';
import { STALLS } from './hearthwick.js';
import { GREY, NAIL } from './wicktown.js';
import { MARKS } from './layout.js';

import { Mesher, SURF } from './kit.js';
import { FOR, buy } from './wickstable.js';
import { trades } from '../game/trade.js';
import { fadeTo, after as later } from '../game/play.js';
import { lambert, mergeGeos } from '../render/shared.js';

const Q = 'till_theyre_back', PI = Math.PI, no = () => false;
export const LATER = { hay: no /* step 5: Too Green */, falls: no /* step 6: Back By Supper */, trunk: no /* Halfpay, and the captain's bay */ };
/* riding home for the smoke: the first act, on its links, once you have been told of it and before you have seen it */
export const homeward = () => !!(G.act && G.act.on) && stage('the_rubbing') === 10;

/* ---- the errand, in the page's own words (its section 10) */
sitterQuest(Q, { name: 'Till They’re Back', stages: {
  10: { obj: 'Tell Wat to sell the horses or to keep them, at Hearthwick’s stable', mark: 'sitter_wat', log: 'There are nine horses in Hearthwick whose riders went north and said when they would be back. The first of them said it at lambing. The stableman asked me what to do, because I will be gone in the morning.' },
  100: { get log() { return said() === 'keep' ? 'I told him to keep them. He went to find a buyer for his own horse.' : 'I told him to sell them. He asked me to say it was me, so I did.'; } },
} });
MARKS.sitter_wat = { x: 365.6, z: 365, zone: 'deepwood' };

/* told to keep, the rider's coming is his news for the day you first hear it; "He says so every night" is for a day after that */
const today = () => sat('wat:rider') === undefined || sat('wat:rider') === S.w.day;
const tell = (answer) => () => { if (tellWat(answer)) setStage(Q, 100); };
export const Wat = sitter('wat', { words: WAT, when: {
  'The first time': () => true,
  'You have not told him yet': () => !!sat('wat:asked') && !said(),
  'You said sell': () => said() === 'sell',
  'You said keep': () => said() === 'keep',
  'You said sell, and the quiet rider has come: once': () => said() === 'sell' && rider() === 'come' /* for as long as he stands there: it is not told as over while Wat is still counting */,
  'You said keep, and the quiet rider has come: once': () => said() === 'keep' && !!rider() && today(),
  'You said sell: any time after that': () => said() === 'sell' && rider() === 'gone',
  'You said keep: any time after that': () => said() === 'keep' && !!rider() && !today(),
  'The small gate’s ring is mended, and he has shown you the horses: once': LATER.hay,
  'You took from the small gate’s ring, and he has shown you the horses: once': LATER.hay,
  'You are riding home because of the smoke: once': () => homeward() && !sat('wat:smoke'),
  'You said sell, and you have seen Ashenmoor burned: from then on': () => said() === 'sell' && !!after() && rider() !== 'come' /* (what is said once goes first: the page's section 13) */,
  'You said keep, and you have seen Ashenmoor burned: once': () => said() === 'keep' && after() === 'ready' && !sat('wat:lent'),
  'You said keep, and the horses have gone over the pass': () => said() === 'keep' && (after() === 'come' || after() === 'gone') && !(rider() && today()),
  'you have no horse': () => !S.c.horse,
  'the small gate’s ring has not been touched, and you have not asked': LATER.hay,
  'the horses are still here, and you have not asked': LATER.falls,
  'you said sell, and have not asked': LATER.falls,
  'you have the torn tag from behind the falls': LATER.falls,
  /* one condition of the page's, of three different answers: which, by where it leads (`south` and `gate` are the rider's) */
  'you have not asked': (to) => (to === 'trunk' ? LATER.trunk() : true) /* a question stays (Session 4165) */,
  'the horses are still here': () => town() !== 'sell',
  'you said sell': () => said() === 'sell',
}, does: {
  ask: () => { sit('wat:asked'); if (stage(Q) < 10) setStage(Q, 10); },
  ifsell: () => sit('wat:ifsell'),
  sell: tell('sell'),
  keep: tell('keep'),
  smoke: () => sit('wat:smoke'),
  lent: () => sit('wat:lent'),
  riderkept: () => { if (sat('wat:rider') === undefined) sit('wat:rider', S.w.day); },
  south: () => sit('wat:south'),
  gate: () => sit('wat:gate'),
} });

/* ---- where he is. The stable's floor and its stalls are the town's (`STALLS`), known once it is built */
/* (`MARE`: the ninth horse, which he does not lend; `TAKEN`: the stalls that Mira and Tom are in: Session 3929) */
export const MARE = 8, TAKEN = [4, 5];
const HELD = [2, 3, 4, 5, 6, 8] /* the stalls of the six */, AISLE = 366.15, EAST = -PI / 2, T = { folk: null, made: null };
/* the ladder: its foot, how high the loft's boards are over the floor, the seconds he takes on it; and his bed beside its head */
const LADDER = { x: 366.8, z: 351.46, up: 2.89, secs: 3.2 }, BED = { x: 368.95, z: 351.3, top: 0.2 }, STOOL = { x: 365.45, z: 353.35, high: 0.45 };
const rung = (P, t) => { const k = Math.sin(t * 5.4); P.rw = P.lw = 1; P.rh.set(0.18, 1.5 + 0.14 * k, -0.34); P.lh.set(-0.18, 1.5 - 0.14 * k, -0.34); P.rd.set(-0.5, 0.4, -0.7); P.lean = 0.06; P.head = 0.1; };
/* what his hands do. The bucket hangs in his right; his book is under his left arm */
const tuck = (P) => { P.lw = 1; P.lh.set(-0.2, 1.1, -0.2); };
const pail = (P, t) => { const u = (t / 11) % 1, k = u < 0.12 ? u / 0.12 : u < 0.6 ? 1 : u < 0.72 ? 1 - (u - 0.6) / 0.12 : 0, e = k * k * (3 - 2 * k); P.rw = 1; P.rh.set(0.3 - 0.16 * e, 0.8 + 0.3 * e, -0.06 - 0.32 * e); P.rd.set(0, -1, 0); tuck(P); P.lean = 0.02 + 0.1 * e; P.head = -0.02 - 0.16 * e; };
const carry = (P) => { P.rw = 1; P.rh.set(0.3, 0.79, -0.05); P.rd.set(0, -1, 0); tuck(P); };
/* "He points along the stalls with the bucket" */
const along = (P, t) => { P.rw = 1; P.rh.set(0.52, 1.2 + 0.012 * Math.sin(t * 3), -0.34); P.rd.set(0.5, -0.8, -0.2); tuck(P); P.twist = -0.3; P.head = 0.02; };
/* "holds it out"; and "He shuts the book. It takes him two goes" */
const show = (P, t) => { P.rw = P.lw = 1; P.rh.set(0.16, 1.14 + 0.006 * Math.sin(t * 1.4), -0.46); P.lh.set(-0.16, 1.14 + 0.006 * Math.sin(t * 1.4), -0.46); P.rd.set(-0.4, 0.3, -0.8); P.lean = 0.07; P.head = -0.1; };
const closing = (e) => (e < 0.7 ? 0 : e < 1.1 ? (e - 0.7) / 0.4 * 0.7 : e < 1.7 ? 0.7 - (e - 1.1) / 0.6 * 0.7 : e < 2.3 ? 0 : Math.min(1, (e - 2.3) / 0.35));
const shutting = (P, t) => { const k = closing(G.t - T.since); P.rw = P.lw = 1; P.rh.set(0.16 - 0.1 * k, 1.12 + 0.1 * k, -0.42 + 0.08 * k); P.lh.set(-0.16 + 0.06 * k, 1.12, -0.42 + 0.08 * k); P.rd.set(-0.6, 0.4, -0.6); P.lean = 0.05; P.head = -0.34; };
/* a hand on the grey's shoulder, and the other in his mane */
const lean = (P, t) => { P.rw = P.lw = 1; P.rh.set(0.22, 1.36 + 0.03 * Math.sin(t * 0.9), -0.38); P.lh.set(-0.16, 1.22, -0.36); P.rd.set(0, 0.5, -0.8); P.lean = 0.08; P.head = -0.12 + 0.03 * Math.sin(t * 0.5); };

/* a hand on the collar that hangs with no horse under it */
const touch = (P, t) => { P.rw = 1; P.rh.set(0.06, 1.44 + 0.02 * Math.sin(t * 0.7), -0.44); P.rd.set(-0.1, 0.5, -0.8); P.lean = 0.05; P.head = -0.1; };

/* the end of a rope held loosely */
const rope = (P) => { P.rw = 1; P.rh.set(0.27, 1.12, -0.3); P.rd.set(0.2, 0.3, -0.9); P.head = -0.04; };

/* coins, one at a time, out of his left hand into the other man's */
const counting = (P, t) => { const u = (t / 1.7) % 1, k = u < 0.4 ? u / 0.4 : u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45, e = k * k * (3 - 2 * k); P.rw = P.lw = 1; P.lh.set(-0.12, 1.1, -0.27); P.rh.set(-0.05 + 0.11 * e, 1.16 + 0.05 * Math.sin(e * PI), -0.3 - 0.27 * e); P.rd.set(-0.3, -0.3, -0.9); P.lean = 0.06 + 0.05 * e; P.head = -0.3; };

function places() {
  const F = STALLS[2].y, inn = (z) => { const f = T.folk; return f && f.pos.x > 367.4 ? [[AISLE, f.pos.z], [AISLE, z]] : f && f.pos.x < 364.4 ? [[362.6, 357.6], [365.2, 357.6], [AISLE, z]] : [[AISLE, z]]; };   /* out of a stall by its own door, and in from the yard between two posts */
  const P = { stalls: {}, clean: {} };
  for (const i of HELD) { const s = STALLS[i]; P.stalls[i] = { x: AISLE, z: s.z + 0.25, y: F, yaw: EAST, does: pail, pail: true, get by() { return inn(s.z).slice(0, -1); } }; P.clean[i] = { x: 369.1, z: s.z, y: F, yaw: EAST + 0.3, does: 'sweep', get by() { return inn(s.z); } }; }
  P.aisle = { x: AISLE - 0.4, z: 359.6, y: F, yaw: PI / 2, does: 'sweep', get by() { return inn(359.6).slice(0, -1); } };
  P.gate = { x: 344.9, z: 350.55, yaw: 0, does: 'rail', tall: 1.14, by: [[365.2, 357.6], [362.6, 357.6], [355.2, 357.3], [355, 353.2], [349, 351.2]] };
  P.grey = { x: GREY.x - 0.35, z: GREY.z + 0.92, yaw: 0, does: lean, by: [[365.2, 357.6], [362.6, 357.6], [353, 360.6]] };
  /* after the fire (Session 3929): in the aisle before a stall that has new straw in it, or at the head of the horses he is lending, with their rope in his hand */
  P.tidy = {}; for (const i of HELD) { const s = STALLS[i]; P.tidy[i] = { x: AISLE - 0.3, z: s.z, y: F, yaw: EAST, does: 'sweep', get by() { return inn(s.z).slice(0, -1); } }; }
  P.lead = { x: 357.0, z: 379.1, yaw: PI / 2 + 0.35, does: rope, rope: true, by: [[365.2, 357.6], [362.6, 357.6], [359.9, 362], [359.9, 380.2], [357.6, 380.4]] };
  P.nail = { x: NAIL.x + 0.72, z: NAIL.z + 0.05, yaw: PI / 2, does: touch, by: P.grey.by };
  /* the rider come back for a mare that is sold (Session 3940; world/wickrider.js): beside him, counting it out */
  P.coins = { x: 366.05, z: 354.05, y: F, yaw: Math.atan2(-0.75, 1.05), does: counting, turns: false, get by() { return inn(354.05); } };
  P.stool = { x: STOOL.x, z: STOOL.z, y: F, yaw: EAST - 0.9, seat: STOOL.high, rest: 'stool', does: 'tally', get by() { return inn(STOOL.z); } };
  P.awake = { ...P.stool, does: 'lap' }; Object.defineProperty(P.awake, 'by', { get: () => inn(STOOL.z) });
  P.foot = { x: LADDER.x, z: LADDER.z, y: F, yaw: EAST, does: null, get by() { return inn(LADDER.z); } };
  const on = (from, dir) => ({ x: LADDER.x, z: LADDER.z, yaw: EAST, there: true, turns: false, does: rung, mute: true, get y() { const e = Math.min(1, Math.max(0, (G.sky.hour - from()) * 100 / LADDER.secs)); return F + LADDER.up * (dir > 0 ? e : 1 - e); } });
  P.climb = on(() => T.bed, 1); P.down = on(() => T.rise, -1);
  P.bed = { x: BED.x, z: BED.z, y: F + LADDER.up, yaw: PI / 2, there: true, turns: false, away: true, lie: BED.top, does: 'sleep', mute: true };
  return (T.P = P);
}
/* his hours. [from, which]: a name, or null for the round of the stalls. Until they are sold he goes to bed at one and is up before five */
const HOURS = {
  before: { rise: 4.8, bed: 1.0, day: [[4.8, null], [11.2, 'gate'], [12.3, null], [16.6, 'aisle'], [17.4, 'grey'], [18.6, 'stool'], [22.6, 'awake'], [24, 'awake']] },
  sell: { rise: 6.6, bed: 20.6, day: [[6.6, null], [11.6, 'aisle'], [12.6, null], [17.4, 'grey'], [18.6, 'stool']] },
  keep: { rise: 4.8, bed: 1.0, day: [[4.8, null], [11.2, 'gate'], [12.3, null], [16.6, 'nail'], [18.6, 'stool'], [22.6, 'awake'], [24, 'awake']] },
};
const STALL = 0.42;   /* hours at one horse */
function byHour(h) {
  const P = T.P || places(), t = town(), H = HOURS[t], span = LADDER.secs / 100, k = (h - H.bed + 24) % 24, r = (H.rise - H.bed + 24) % 24; T.bed = H.bed; T.rise = H.rise;
  if (k < span) return P.climb; if (k < r) return P.bed; if (k < r + span) return P.down; if (k > 24 - 0.12) return P.foot;
  let to = 'awake'; for (const [a, w] of H.day) if (h >= a) to = w; if (h < H.rise) to = 'awake'; if (t === 'sell' && rider() === 'come' && h >= H.rise && h < 18.6) return P.coins; if (to) return P[to];
  const A = after(), i = HELD[Math.floor(h / STALL) % HELD.length]; if (A === 'ready' && t === 'keep') return P.lead;
  if (A && t === 'sell') return P.tidy[TAKEN.includes(i) ? 8 : i]; if (A) return (i === MARE ? P.stalls : P.clean)[i];
  return (t === 'sell' ? P.clean : P.stalls)[i];
}
/* with you beside him he does not walk off: he stays where he is until you have gone, or for an hour of the world's */
function where(f) {
  const q = byHour(G.sky.hour), p = G.player, w = f.spot; let to = q;
  if (w && w.q !== q && !w.q.there && !q.there && w.of === S.w && w.town === town() && Math.abs(G.sky.hour - w.h) < 1 && (Talk.id === 'wat' || Math.hypot(p.pos.x - f.pos.x, p.pos.z - f.pos.z) < 4.5)) return w.q;
  if (!w || w.q !== to || w.town !== town() || w.of !== S.w) f.spot = { q: to, h: G.sky.hour, town: town(), of: S.w }; else w.h = G.sky.hour;
  return to;
}
const shown = () => !!G.started && !G.opening && G.zone === 'deepwood' && STALLS.length > 8;

/* ---- his face for each line, and what his hands do at it (what the page tells in italics, seen) */
LINE_MOOD.wat = { '*': 'calm', first: 'pleased', whose: 'pleased', back: 'pleased', long: 'sad', mine: 'sad', ask: 'wary', ifsell: 'wary', ifkeep: 'amused', sell: 'sad', right: 'sad', keep: 'pleased', grey: 'amused', sold: 'tired', kept: 'pleased', smoke: 'wary', straw: 'calm', lent: 'firm', late: 'wry', ninth: 'calm', empty: 'wry', ridersold: 'strain', blame: 'sad', riderkept: 'pleased', been: 'wary', yours: 'calm', coins: 'sad', south: 'sad', morning: 'calm', gate: 'noticing' };
const AT_LINE = { first: carry, need: carry, whose: carry, back: along, long: carry, mine: carry, ask: show, ifsell: show, ifkeep: show, sell: shutting, right: tuck, keep: carry, grey: carry, still: carry, sold: 'sweep', kept: carry, smoke: tuck, straw: 'sweep', lent: rope, late: rope, ninth: rope, empty: carry, ridersold: counting, blame: counting, riderkept: carry, been: carry, yours: carry, coins: 'sweep', south: 'sweep', morning: carry, gate: carry };
function during(n) { if (T.line !== n) { T.line = n; T.since = G.t; } return AT_LINE[n] || null; }

/* ---- what he holds: a bucket, and the book ("Every page is oats") */
const thing = (parts) => { const m = new THREE.Mesh(mergeGeos(parts.map(([g, hex]) => { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, k = new THREE.Color(hex), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('uv'); return q; })), lambert({ vertexColors: true })); m.castShadow = true; return m; };
const box = (x, y, z, a = 0, b = 0, c = 0) => new THREE.BoxGeometry(x, y, z).translate(a, b, c), drum = (r0, r1, h, y, n = 11, o = true) => new THREE.CylinderGeometry(r0, r1, h, n, 1, o).translate(0, y, 0);
/* a page of figures in columns: rows of short strokes, thin enough to be read as writing and not as words */
const lines = (x0, y) => { const o = []; for (let r = 0; r < 8; r++) { o.push([box(0.045 + 0.02 * ((r * 7) % 3) / 2, 0.002, 0.004, x0 - 0.03, y, -0.085 + r * 0.024), 0x4a3c30]); o.push([box(0.018 + 0.008 * ((r * 5) % 3), 0.002, 0.004, x0 + 0.045, y, -0.085 + r * 0.024), 0x4a3c30]); } return o; };
const extra = {
  pail: () => thing([[drum(0.15, 0.118, 0.25, -0.33), 0x7a5a38], [drum(0.144, 0.112, 0.25, -0.33), 0x5a4228], [new THREE.CylinderGeometry(0.118, 0.118, 0.012, 11).translate(0, -0.45, 0), 0x5a4228], [new THREE.CylinderGeometry(0.138, 0.138, 0.01, 11).translate(0, -0.25, 0), 0xb99a58], [drum(0.153, 0.149, 0.022, -0.235), 0x3a3a3e], [drum(0.132, 0.127, 0.022, -0.41), 0x3a3a3e], [new THREE.TorusGeometry(0.148, 0.006, 5, 14, PI).scale(1, 1.4, 1).translate(0, -0.205, 0), 0x3a3a3e], [new THREE.CylinderGeometry(0.014, 0.014, 0.1, 7).rotateZ(PI / 2), 0x8a6a42]]),
  book: () => thing([[box(0.045, 0.27, 0.19), 0x4a3222], [box(0.034, 0.255, 0.18, 0, 0.0, -0.008), 0xd8cba6], [box(0.05, 0.02, 0.012, 0, 0.06, -0.098), 0x8a6a34]]),
  left: () => thing([[box(0.17, 0.008, 0.25, -0.086, 0, 0), 0x4a3222], [box(0.16, 0.018, 0.235, -0.082, 0.012, 0), 0xe2d6b4], ...lines(-0.085, 0.022)]),
  right: () => thing([[box(0.17, 0.008, 0.25, 0.086, 0, 0), 0x4a3222], [box(0.16, 0.014, 0.235, 0.082, 0.01, 0), 0xe2d6b4], ...lines(0.085, 0.018)]),
};
const _p = new THREE.Vector3(), _r = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
function lay(c, dt) {
  const f = T.folk, n = Talk.id === 'wat' ? Talk.nid : null, q = f.spot && f.spot.q, vis = f.rig.root.visible; if (!n) T.line = null;
  const put = (m, bone, x, y, z, a = 0, b = 0, d = 0) => { m.visible = vis; if (bone) f.rig.bones[bone].getWorldPosition(_p); _q.setFromEuler(_e.set(0, f.yaw, 0)); m.position.set(x, y, z).applyQuaternion(_q).add(_p); m.quaternion.copy(_q).multiply(_q2.setFromEuler(_e.set(a, b, d))); };
  const X = c.extra, held = n ? AT_LINE[n] : null, busy = held ? held === carry || held === along : !!(q && q.pail) || (f.busy() && !!q && q.pail), open = held === show || held === shutting;
  if (busy) put(X.pail, 'handR', 0, -0.06, -0.01);
  if (open) {
    /* before him, on his two hands: open, and at the last shut */
    const k = held === shutting ? closing(G.t - T.since) : 0; f.rig.bones.handR.getWorldPosition(_p); f.rig.bones.handL.getWorldPosition(_r); _p.add(_r).multiplyScalar(0.5);
    put(X.left, null, 0, 0.012, -0.075, 0.32, 0, -0.05); put(X.right, null, 0, 0.012 + 0.02 * k, -0.075, 0.32, 0, 0.05 + 3.0 * k);
  } else if (busy || held === tuck) put(X.book, 'handL', 0.0, 0.07, 0.06, 0.1, 0, 0.12);
  /* asleep, on the ladder, or with your answer and nothing done about it yet: nothing to say */
  if ((q && q.mute) || (said() && town() === 'before' && !homeward() && Talk.id !== 'wat')) f.mute = true;
}
const _q2 = new THREE.Quaternion();

/* ---- his stool, the sack beside it, and his bed in the hay: things of his, put in as he is */
function belongings() {
  const F = STALLS[2].y, M = new Mesher(39011), Z = G.Zones.deepwood; M.at(STOOL.x, F, STOOL.z);
  M.ink(0x5a3f28, SURF.wood, 0.1).drum(0, STOOL.high - 0.06, 0, 0.19, 0.19, 0.06, 10); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; M.box(Math.cos(a) * 0.12, (STOOL.high - 0.06) / 2, Math.sin(a) * 0.12, 0.022, (STOOL.high - 0.06) / 2, 0.022); } Z.circle(STOOL.x, STOOL.z, 0.2, F - 1, F + STOOL.high);
  /* oats, and less of them than there were: one sack standing, one empty and folded */
  M.at(STOOL.x - 0.45, F, STOOL.z - 0.85, 0.3); M.ink(0xa8946a, SURF.cloth, 0.08).drum(0, 0, 0, 0.24, 0.27, 0.3, 9, false).drum(0, 0.3, 0, 0.27, 0.15, 0.26, 9, false).drum(0, 0.56, 0, 0.15, 0.19, 0.08, 9); M.ink(0x7a5f3a, SURF.plain).drum(0, 0.53, 0, 0.16, 0.16, 0.03, 9, false); Z.circle(STOOL.x - 0.45, STOOL.z - 0.85, 0.27, F - 1, F + 0.6);
  M.at(STOOL.x + 0.62, F, STOOL.z - 1.35, -0.2); M.ink(0x9c885e, SURF.cloth, 0.08).box(0, 0.03, 0, 0.3, 0.03, 0.22).box(0.02, 0.08, 0.01, 0.27, 0.02, 0.2, 0.1);
  /* the pallet: straw under a sheet, a bolster, on the boards beside the ladder's head */
  M.at(BED.x, F + LADDER.up, BED.z); M.ink(0x8c7644, SURF.thatch, 0.16).box(-0.05, BED.top / 2 - 0.01, 0, 0.98, BED.top / 2, 0.36); M.ink(0xc8bc9c, SURF.cloth, 0.05).box(-0.05, BED.top - 0.012, 0, 0.94, 0.02, 0.34); M.ink(0x9a8a68, SURF.cloth, 0.05).box(0.76, BED.top + 0.04, 0, 0.14, 0.05, 0.28);
  const m = M.mesh('hearthwick:wat'); m.matrix.identity(); (G.builtOf.deepwood ? G.builtOf.deepwood.group || G.scene : G.scene).add(m); return m;
}

/* a cheerful round-faced man (OG-065) who has slept badly since lambing */
LOOKS.wat = { fair: 0.4, faceSeed: 3, skin: 0xcf9a76, hair: 0xa07a48, hairStyle: 'short', tunic: 0x6e5a34, sleeve: 0xc4b48c, trousers: 0x4a3c2a, boots: 0x33241a, leather: 0x3a2a1a, apron: 0x5a3c24, trim: 0x54452a, bulk: 1.2, shoulders: 1.02, headScale: 1.05, skirt: 'tunic' };
SCALE.wat = 0.97;
export function tickWat() {
  if (!shown() || !G.builtOf || !G.builtOf.deepwood) return;
  if (!T.folk) { places(); T.made = belongings(); T.folk = sitting('wat', { x: AISLE, z: 365, zone: 'deepwood', name: 'Wat', title: 'Stablemaster', where, during, shown, extra }); T.folk.after = lay; }
  if (T.w !== S.w) { T.w = S.w; T.folk.spot = null; T.folk.settle(); }
}
const step = Ride.sync; Ride.sync = function () { step.call(this); tickWat(); };
G.on('wicktown', () => { if (T.folk) { T.folk.spot = null; T.folk.settle(); } });
/* the horses in the stalls are bought of him as well as at them, by the key for trade (Session 4090): the same page, the first of the three marked */
trades('wat', { word: 'Trade', why: () => (S.c.horse ? 'you have a horse already' : ''), open: () => G.Panels.open('horse', { key: FOR[0], buy: (k) => { Talk.close(); buy(k, { fadeTo, after: later }); } }) });
G.wat = { T, get folk() { return T.folk; }, HELD, LATER, BED, STOOL, LADDER, HOURS };
