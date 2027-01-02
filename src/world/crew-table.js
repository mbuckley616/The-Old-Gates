// Who is speaking at the ship's table (Session 4054; Michael, 29 Dec 2026: "It should be more clear visually who is talking during the dinner dialog ... Anyone not speaking for that
// turn of dialog should probably not be pantomiming or gesturing"). While a supper's talk is on:
//   the one who speaks   their hand, face, mouth and body act the line for as long as it takes to say (`HOW`), and then are still
//   everybody else       looks at the speaker, both hands down at their bowl; between lines one of them may take a spoonful, never two at once
//   the view             turns and draws in a little toward the speaker, slowly, and is given back when the last line has been said and it is yours to answer. It is the hand's: a hand that
//                        turns it has it for the rest of that supper (`T.hand`). The pointer is free for the answers, so it is turned by dragging on the picture, or by the pad's stick
// It draws and never decides: no line, no answer and nothing saved is in it. crew-aboard.js calls `turn` as each line is come to and `tick` every frame.
import { G } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { MOODS } from '../actors/mood.js';
import { bare } from '../actors/emptyhand.js';
import { POSES, NEEDS } from './ironhaven-roomfolk-poses.js';
import { angDelta, clamp, damp, smooth } from '../core/util.js';

/* `turn`: of the way round to the speaker, and never over `most` (radians); `narrow`: degrees the view draws in, and more for each metre they are off; `pace`: the most it turns in a second */
export const VIEW = { turn: 0.62, most: 0.42, narrow: [11, 5.5], rate: 2.7, pace: 0.5 };
export const saying = (text) => clamp((text || '').length / 15, 1.2, 4.2);   /* the seconds a line takes to say aloud; the page writes it out far faster */

/* how each line is acted: [the hand, the face]. A row's lines in their order, then what is said to each of your answers. With no row here a line has an open hand and the face its words are read to have */
const HOW = {
  chair: [['point', 'calm'], ['open', 'sad'], ['still', 'firm'], ['up', 'pleased'], ['tap', 'wry']],
  good: [['still', 'calm'], ['spoon', 'noticing'], ['still', 'firm'], ['point', 'wry'], ['spoon', 'amused'], ['tap', 'dour']],
  far: [['open', 'calm'], ['tap', 'calm'], ['still', 'calm'], ['spoon', 'pleased'], ['open', 'wry'], ['still', 'firm']],
  hammer: [['still', 'dour'], ['open', 'calm'], ['still', 'firm'], ['tap', 'heed'], ['still', 'wry'], ['tap', 'pleased']],
  limes: [['point', 'wary'], ['still', 'firm'], ['open', 'wary'], ['spoon', 'firm'], ['open', 'dour'], ['spoon', 'pleased']],
  window: [['point', 'heed'], ['still', 'calm'], ['open', 'calm'], ['still', 'firm'], ['still', 'wry'], ['spoon', 'pleased']],
  six: [['spoon', 'pleased'], ['up', 'pleased'], ['point', 'amused'], ['tap', 'dour'], ['still', 'firm'], ['open', 'wry']],
  'm-song': [['tap', 'dour'], ['up', 'amused'], ['still', 'dour'], ['up', 'amused'], ['open', 'wry']],
};

/* ---- the hands. One pose for everybody at the table, so that nothing is taken up or put down as the word goes round: the spoon stays in the right hand and the left does the talking */
const L = (P, c, x, y, z, k) => { P.lh.x += (x - P.lh.x) * k; P.lh.y += (y + c.dy - P.lh.y) * k; P.lh.z += (z - P.lh.z) * k; };
const ACT = {
  still() {},
  open(P, c, k, w) { L(P, c, -0.28 - 0.08 * w, 1.2 + 0.09 * w, -0.4, k); },
  up(P, c, k, w) { L(P, c, -0.31 - 0.06 * w, 1.38 + 0.11 * w, -0.33, k); },
  point(P, c, k, w) { L(P, c, -0.14, 1.2 + 0.03 * w, -0.52 - 0.03 * w, k); },
  tap(P, c, k, w) { P.lh.x += 0.04 * k; P.lh.z -= 0.07 * k; P.lh.y += (0.01 + 0.055 * Math.max(0, w)) * k; },
  spoon(P, c, k, w) { P.rh.x += (0.26 + 0.06 * w - P.rh.x) * k; P.rh.y += (1.3 + 0.1 * w + c.dy - P.rh.y) * k; P.rh.z += (-0.4 - P.rh.z) * k; },
};
POSES.supper = (P, t, c) => {
  const k = c.act || 0, b = c.bite || 0, w = Math.sin((c.actT || 0) * 4.6);
  P.rw = P.lw = 1; P.rh.set(0.12, c.T + 0.09, -0.37); P.lh.set(-0.19, c.T + 0.03, -0.34); P.rd.set(-1, 0.2, -0.1);
  P.rh.x += (0.075 - P.rh.x) * b; P.rh.y += (1.515 + c.dy - P.rh.y) * b; P.rh.z += (-0.235 - P.rh.z) * b;
  P.lean = 0.1 + 0.05 * k + 0.03 * b; P.head = -0.08 * b + k * 0.045 * Math.sin((c.actT || 0) * 5.3); c.spoon = 1; if (k > 0) ACT[c.how || 'open'](P, c, k, w); { const o = c.how === 'up' || c.how === 'open' || !c.how ? k : 0; bare(P, null, [0.72 * o, 1.5 * o - 1, -0.4 * o], 0.28); }   /* (on the table, palm down, till it has something to say) */
};
POSES.dine = POSES.eat; NEEDS.dine = NEEDS.supper = ['spoon'];   /* (their bowl is the one on the table, with what the cook made in it: world/crew-berths.js, drawLaid; Session 4105) */

const T = { row: null, folk: {}, who: null, was: null, to: null, t: 0, secs: 0, mood: null, free: false, hand: false, off: 0, v: 0, pit: 0, nar: 0, arm: 0, bite: { f: null, t: 0, next: 4, i: 0 }, eye: new THREE.Vector3(), on: false };
/* the talk begins: `folk` are those at the table */
export function begin(row, folk) { T.on = true; T.row = row; T.folk = folk; T.who = T.was = T.to = null; T.hand = false; T.bite.f = null; T.bite.t = 0; T.bite.next = 4; }
/* a line is come to: `i` of the row's own, or `answer`, what is said to yours; `free`: after it, it is yours to answer */
export function turn(f, text, i, free, answer = -1) {
  const how = (HOW[T.row && T.row.id] || [])[answer < 0 ? i : T.row.say.length + answer] || []; T.was = T.who; T.who = f; T.t = 0; T.secs = saying(text); T.free = free; T.answer = answer >= 0;
  T.how = how[0] || 'open'; T.mood = MOODS[how[1]] ? how[1] : null; const next = answer < 0 && T.row && T.row.say[i + 1];
  /* they speak to whoever spoke last, the first to whoever will answer; and to you when the word is yours, or what they say is said to you */
  const to = answer >= 0 ? null : T.was && T.was !== f ? T.was : next && T.folk[next[0]], a = f.place(), b = to && to.place();
  T.to = !to || !a || !b || a.x === b.x /* (one who sits beside them: turned to that one, they would have their back to you) */ ? G.player : to;
}
function end() { for (const k in T.folk) { const f = T.folk[k]; if (!f) continue; f.hands = f.heeds = null; f.mood = null; f.rig.talking = false; f.c.act = f.c.bite = 0; } T.on = false; T.who = null; T.folk = {}; T.row = null; if (G.player) G.player.lookAt = null; }

/* one of those who listen takes a spoonful: one at a time, and only between two lines: a hand going up while somebody speaks is taken for a hand that speaks */
function bites(dt) {
  const B = T.bite; if (B.f) { B.t += dt; if (B.f === T.who || T.t < 0.1) B.t = Math.max(B.t, 1.5); B.f.c.bite = smooth(0, 0.7, B.t) * (1 - smooth(1.5, 2.2, B.t)); if (B.t > 2.2) { B.f.c.bite = 0; B.f = null; B.next = 3.5; } return; }
  if ((B.next -= dt) > 0 || T.t < T.secs + 0.3) return; const L = Object.values(T.folk).filter((f) => f && f !== T.who && f !== T.was); B.next = 2; if (L.length) { B.f = L[B.i++ % L.length]; B.t = 0; }
}
/* what the view has been turned by is kept apart from what it is, so that the hand's turning and the ship's are both left whole */
function view(dt) {
  const c = G.cam, p = G.player, I = Input; if (!c || !p) return; const show = T.on && T.who && !T.hand && !(T.free && T.t > T.secs + 0.4);
  if (T.on && (I.lookX || I.lookY || I.padLook[0] || I.padLook[1])) T.hand = true;
  let to = 0, up = 0, nar = 0; if (show) { const h = T.who.headPos(T.eye), base = c.yaw - T.off, e = angDelta(base, Math.atan2(-(h.x - p.pos.x), -(h.z - p.pos.z))); if (Math.abs(e) < 1.7) { to = clamp(e * VIEW.turn, -VIEW.most, VIEW.most); nar = Math.min(24, VIEW.narrow[0] + VIEW.narrow[1] * Math.hypot(h.x - p.pos.x, h.z - p.pos.z)); up = 0.05; } }
  if (T.hand) { T.off = T.v = T.pit = 0; } else {
    /* a spring that never swings past, and never goes faster than `pace` */
    const w = VIEW.rate * 2, a = (to - T.off) * w * w / 4 - T.v * w; T.v = clamp(T.v + a * dt, -VIEW.pace, VIEW.pace); let d = T.v * dt; if (!show && Math.abs(T.off) < 5e-4) { d = -T.off; T.v = 0; } T.off += d; c.yaw += d;
    let q = damp(T.pit, up, 2, dt); if (!show && Math.abs(q) < 5e-4) q = 0; c.pitch += q - T.pit; T.pit = q;
  }
  /* the arm is no longer than it was as the talk began: it grew where the room let it as the view went round, and was cut short in one frame as it came back */
  if (!T.arm) T.arm = Math.max(1.2, c.arm - 0.08); c.most = T.hand ? 0 : T.arm;
  const n = damp(T.nar, nar, 2, dt), was = T.nar; T.nar = !nar && n < 0.02 ? 0 : n; if (T.nar || was) c.narrow = T.nar; if (!T.on && !T.nar && !T.off && !T.pit) give();
}
const give = () => { T.arm = 0; if (G.cam) G.cam.most = 0; };
/* `on`: a supper's talk is up */
export function tick(dt, on) {
  if (T.on && !on) end(); if (T.on || T.off || T.pit || T.nar) view(dt); if (!T.on) return; T.t += dt; const p = G.player, says = T.t < T.secs;
  for (const k in T.folk) {
    const f = T.folk[k]; if (!f) continue; const me = f === T.who, c = f.c; f.hands = 'supper'; f.rig.talking = me && says && T.t > 0.12; if (me) { c.how = T.how; c.actT = T.t; if (T.mood) f.mood = T.mood; }
    c.act = damp(c.act || 0, me && says && T.t > 0.1 ? 1 : 0, me ? 7 : 11, dt); if (c.act < 0.004) c.act = 0; if (!me) f.mood = 'heed'; f.heeds = me ? (T.free && !says ? p : T.to) : T.who;
  }
  if (T.who) p.lookAt = T.who.headPos(p._table || (p._table = new THREE.Vector3())); bites(dt);
}
export function drop() { if (T.on) end(); if (T.nar && G.cam) G.cam.narrow = 0; give(); T.off = T.v = T.pit = T.nar = 0; }
/* the pointer is free while the answers are up: pressed on the picture and drawn along, it turns the view as it does in play */
addEventListener('mousemove', (e) => { if (T.on && e.buttons && !Input.locked && G.renderer && e.target === G.renderer.domElement) { Input.lookX += e.movementX; Input.lookY += e.movementY; } });
export const Table = T;
