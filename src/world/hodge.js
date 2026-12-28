/* global THREE */
// Hodge, who rides the post on a giant hare called Dorcas, at the ring fort in the vale (Session 3830; docs/story/the-sitters.md; every word he
// says is in game/sitters-words.js). The chase itself, the fort as a maze and the stone are world/harefort.js and game/harehunt.js, and are asked
// here for what they have done; nothing in them is changed.
//   when he is there   once the Wind gate is climbed (`here`), or where a link says so (the world's flag `sitters`). Until then the fort is what it was.
//   Dorcas             his, and nobody's mount: she is put out loose with him, is run down as the chase has it, and is had by the rein: "Take the rein",
//                      where she lies cornered. Run down once the stone has woken, she lets you up instead, and is ridden back to him (Session 3964).
//                      Whistled for, she does not come; and once he has her she is his.
//   the stone          may wake before she is had or after it. Had first, she stands by it and lets it alone, and it is still warm for the hand.
//                      One who had the wind's run already has nothing to be given: for them the rein is the end of it.
//   where he is        against the stone with one boot on; in the gap while she is chased; by her and the stone once you have the rein; and then at
//                      his camp, by the hour, with her at grass beside it.
//   the camp           on the ground world/harefort.js keeps for it (`TENT`): the house he has built (world/hodgehouse.js), her stall, his fire and the post.
// Every place, number and hour is a first guess.
import { G, say } from '../game/ctx.js';
import { S, flag, setFlag } from '../game/state.js';
import { Talk, stage, setStage } from '../game/quests.js';
import { LINE_MOOD } from '../game/talkmood.js';
import { give, take, has, sat, sit, sitter, sitterQuest, told } from '../game/sitters.js';
import { HODGE } from '../game/sitters-words.js';
import { after, fadeTo } from '../game/play.js';
import { Ride } from '../game/ride.js';
import { LOOKS } from '../actors/folk.js';
import { sitting } from '../actors/sitting.js';
import { Fort, GAP, GATES, NODES, STONE, TENT, middle } from './harefort.js';
import { MARKS } from './layout.js';
import { Zones } from './collide.js';
import { heightAt } from './land.js';
import { Moment } from '../fx/awaken.js';
import { buildHouse, hangDoor, HOUSE } from './hodgehouse.js';
import { dressPost } from './postmark.js';
import { onScreen } from '../game/horses.js';
import { Mesher, SURF } from './kit.js';
import { lambert, mergeGeos } from '../render/shared.js';

const Q = 'post_is_late', PI = Math.PI;
/* what the tracker says where his page has no line for it: drafts, every one (`CATCH`, `UP` and `HOME`: Session 3964) */
const BACK = 'Go back to Hodge', CATCH = 'Hold sprint and run her down', UP = 'Climb up on Dorcas', HOME = 'Ride her back to Hodge';
/* and what he calls across to you, with no talk open: drafts too */
const WONT = { pass: 'Dorcas will not leave the vale.', ship: 'Dorcas will not go out to the boats.' };
const CALLS = { lent: 'Take her out! Leave her where you like. She knows the way home!', fright: 'The wind’s frightened her! Go on, then! You’re quick enough now!', had: 'Ha! She’ll let you up! Bring her here!' }, TURNS_HOME = 'Dorcas turns back for the fort.';
export const here = () => !!G.started && !G.opening && (stage('wind_gate') >= 100 || !!flag('sitters'));

/* ---- the errand, in the page's own words */
sitterQuest(Q, { name: 'The Post Is Late', stages: {
  10: { get obj() { return had() ? BACK : ran() || (sat('hodge:woke') && T.hunt) ? lent() ? Ride.phase ? HOME : UP : CATCH : 'Shut the gates and drive the saddled hare into the ring fort'; }, get mark() { return had() ? 'hodge_stone' : lent() && Ride.phase ? 'hodge_him' : sat('hodge:woke') && T.hunt ? 'hodge_hare' : 'hodge_fort'; }, log: 'There is a hare loose west of Ashenmoor, as big as a horse, with a saddle on her and the post in the saddle. Her rider has one boot. He says not to run after her. I do not know what else one does.' },
  20: { get obj() { return woke() ? BACK : 'Touch the old stone in the ring fort'; }, mark: 'hodge_stone', log: 'She stood against the stone and let me take the rein as if it had been her idea. There are letters in the bag for Ashenmoor.' },
  100: { log: 'I put my hand on the stone to get my breath, and it was warm, and then I was at the far bank. Hodge tried it after me. He says it is cold. There is another out at sea, on top of a drowned church, and a woman who has sat with it for thirty years.' },
} });
MARKS.hodge_fort = { x: -888, z: -320 }; MARKS.hodge_stone = { x: STONE.x, z: STONE.z,
  /* gone back to him, it is on him wherever he is (game/questmarks.js; Session 3977) */
  get who() { return stage(Q) === 10 && had() || stage(Q) === 20 && woke() ? 'hodge' : null; }, get on() { return this.who ? 'person' : 'thing'; }, get words() { return this.who ? 'Hodge' : 'The old stone'; } };
MARKS.hodge_hare = { get x() { return T.hare ? T.hare.pos.x : STONE.x; }, get z() { return T.hare ? T.hare.pos.z : STONE.z; } }; MARKS.hodge_him = { get x() { return T.folk ? T.folk.pos.x : GAP.x; }, get z() { return T.folk ? T.folk.pos.z : GAP.z; } };

/* ---- how it goes. `had`: you have the rein. `woke`: the stone has given you what it has; or, the rein had, there was nothing it had to give */
const begun = () => stage(Q) > 0, done = () => stage(Q) >= 100, had = () => !!flag('dorcas'), knew = () => !!sat('hodge:knew'), woke = () => !!sat('hodge:woke') || (had() && knew());
const T = { get hare() { return G.hareHunt ? G.hareHunt.m : null; }, hunt: null, runs: 0, secs: 0, slipped: false, near: false, w: null, busy: false };
const hunt = () => G.hareHunt;
/* run down after the stone had woken, and yours to ride back: `ran` is remembered, so a game taken up again finds her had */
const ran = () => !!sat('hodge:ran') && !had(), lent = () => { const H = hunt(); return !!(H && H.m && H.lent()); };
const call = (t) => { if (!T.folk || G.player.dist(T.folk) > 170) return; G.emit('note', '“' + t + '”'); say('seaship_hail', T.folk.pos, 0.7); };
/* Orla has gone home, before he had said there was such a person: there is nobody at the tower to take a letter to, and he has no line for that yet, so he does not give it */
const home = () => flag('orla') === 'told' && !sat('hodge:letter');
/* which of the five things he says while she is loose: each by how it has gone since he said the last */
const AGAIN = 3, LONG = 420;
const slipped = () => T.slipped, long = () => T.secs > LONG;

export const Hodge = sitter('hodge', { words: HODGE, when: {
  'The first time': () => true,
  'You put him off, or have not caught her': () => sat('hodge:met') && !had(),
  'The stone woke for you before you caught her': () => sat('hodge:met') && !had() && !!sat('hodge:woke'),
  'You have caught her': () => had(),
  'You ran her down with what the stone gave you': () => had() && !!sat('hodge:ran') && !sat('hodge:thanked'),
  'He has said what he saw': () => woke() && !!sat('hodge:saw') && !!sat('hodge:thanked') && !done(),
  'The stone has woken': () => woke() && !!sat('hodge:thanked'),
  'Any time after': () => done(),
  'After, if you told Orla: once': () => done() && flag('orla') === 'told' && !sat('hodge:fireout'),
  'After, if you said nothing to Orla: once': () => done() && flag('orla') === 'soup' && !sat('hodge:chair'),
  'you have a loaf, and have not given him one': () => has('bread') && !sat('hodge:bread'),
  'you put him off before': () => !begun(),
  'you have begun': () => begun(),
  'you have only just begun, or put him off': () => true,
  'she has outrun you once': () => T.runs >= 1,
  'she has outrun you again': () => T.runs >= AGAIN,
  'you left a gate open': slipped,
  'you have been a long time at it': long,
  'you gave him bread': () => !!sat('hodge:bread'),
  'the stone has not woken yet': () => !woke(),
  'it has': () => woke(),
  'you have not woken the stone': () => !woke(),
  'you have woken the stone': () => woke(),
}, does: {
  first: () => sit('hodge:met'),
  bread: () => { if (take('bread')) sit('hodge:bread'); },
  go: () => { T.runs = T.secs = 0; T.slipped = false; setStage(Q, 10); },
  still: () => { T.runs = T.secs = 0; T.slipped = false; },
  seen: () => sit('hodge:saw'),
  caught: () => { sit('hodge:met'); sit('hodge:thanked'); if (!woke()) setStage(Q, 20); },
  mark: () => { told('tower'); if (home()) setStage(Q, 100); },
  post: () => { if (!sat('hodge:letter')) { sit('hodge:letter'); give('orla_letter'); } setStage(Q, 100); },
  fireout: () => sit('hodge:fireout'),
  chair: () => sit('hodge:chair'),
} });

for (const o of Hodge.nodes.mark[1]) if (o[1] === 'post') Object.defineProperty(o, 1, { get: () => (home() ? null : 'post') });

/* ---- Dorcas. The beast, the chase, her rein and the stone are game/harehunt.js's, which asks two things of `G.sitters`: whether there is a chase at all
   in this game (`hare`), and whether she is somebody's (`hers`): then she is not ridden, and her rein is there to be taken */
G.sitters.bolt = () => { T.bolt = true; T.hunt = null; };   /* (a link that opens as the stone is touched) */
const ours = () => here() && !flag('ride'); G.sitters.hers = ours;
G.sitters.hare = () => (!ours() ? null : done() ? 'done' : flag('sitters') === 'lying' && !had() ? 'stone' /* (a link that opens at the end of the chase) */ : 'chase');
/* where she stands: led back to the stone; and at grass by the camp */
const BY = { x: -902.9, z: -322.9, yaw: PI + 0.08 }, OUT_ = { x: -798.6, z: -314.8, yaw: 2.2 }, STALLED = { x: TENT.x - 3.5, z: TENT.z + 5.5, yaw: -PI / 2 };
/* by night and in the rain she is in her stall */
const wet = () => !!(G.weather && G.weather.now.rain > 0.15), abed = () => G.sky.hour >= 20.5 || G.sky.hour < 6 || wet(), GRASS = { get x() { return (abed() ? STALLED : OUT_).x; }, get z() { return (abed() ? STALLED : OUT_).z; }, get yaw() { return (abed() ? STALLED : OUT_).yaw; } };
G.sitters.bed = () => GRASS;
const step = Ride.sync; Ride.sync = function () { step.call(this); tickHodge(); };
const update = Ride.update; Ride.update = function (dt) { update.call(this, dt); watch(dt); };

/* what the chase has done since the last frame, and what a game taken up again must be told */
function watch(dt) {
  if (T.w !== S.w) { T.w = S.w; T.runs = T.secs = 0; T.slipped = T.near = false; T.hunt = null; if (T.folk) T.folk.settle(); }
  const H = hunt(), m = H && H.m, p = G.player; if (!m || !ours()) { T.hunt = null; return; }
  const near = Math.hypot(p.pos.x + 888, p.pos.z + 320) < 170;
  if (T.hunt !== m) {
    T.hunt = m; dressPost(m.rig);
    if (H.kind === 'stone' && !had()) { const [x, z] = NODES.b0; H.put(x, z, Math.atan2(x - STONE.x, z - STONE.z)); H.stage = 'lying'; H.at = 'b0'; H.path = []; H.lane = null; m.act = 'flat'; }
    if (had()) { if (H.stage !== 'kept') H.keep(); const q = done() ? GRASS : BY; H.put(q.x, q.z, q.yaw); if (woke() && !Fort.broken) Fort.ruin(); }
    /* the stone awake and her still out: the wind it woke has not been put back in it */
    else if (ran()) { Fort.ruin(); H.stage = 'had'; H.path = []; H.lane = null; H.put(...WAITS); m.act = 'stand'; }
    else if (sat('hodge:woke')) { Fort.ruin(); H.stage = 'free'; H.off_ = 0; H.path = []; H.lane = null; H.ran_ = 0; if (T.bolt) { const [x, z] = NODES.b0; H.put(x, z, Math.atan2(x - STONE.x, z - STONE.z)); H.start(); } } T.bolt = false;
  }
  /* she goes back to the camp when nobody is by to see it, or is walked there by him */
  if (done() && had() && !T.busy && !H.loan && !(H.want) && Math.hypot(m.pos.x - GRASS.x, m.pos.z - GRASS.z) > 2 && !near) H.put(GRASS.x, GRASS.z, GRASS.yaw);
  /* ridden to him, or stood by him with you beside: she is his again. Left out there by herself, she goes to him */
  if (H.lent() && !T.busy && T.folk) { const f = T.folk, on = Ride.phase === 'on', dh = Math.hypot(m.pos.x - f.pos.x, m.pos.z - f.pos.z); if ((on && dh < 7.5) || (!Ride.phase && dh < 10 && p.dist(m) < 7)) H.rein(); else if (!Ride.phase && m.dist(p) > 60 && dh > 10 && !onScreen(m.pos.x, m.pos.y, m.pos.z)) H.put(...WAITS); }
  T.near = near; if (!had() && begun() && m.dist(p) < 90) T.secs += dt;
}
G.on('hareFled', () => { if (begun() && !had()) T.runs++; });
G.on('hareSlipped', () => { if (begun() && !had()) T.slipped = true; });
G.on('hareCornered', () => { T.slipped = false; });
/* the wind awake: why she goes, and what to do about it, said across to you before she has gone. Then she is had, and lets you up */
G.on('hareFree', () => { if (ours() && !had()) call(CALLS.fright); });
G.on('hareHad', () => { if (ours() && lent()) { sit('hodge:ran'); call(CALLS.had); const f = T.folk; if (f && !onScreen(f.pos.x, f.pos.y, f.pos.z) && !onScreen(SPOT.horn.x, heightAt(SPOT.horn.x, SPOT.horn.z), SPOT.horn.z)) f.settle(); G.emit('save'); } });
G.on('hareLent', (m) => { const f = T.folk; if (!ours() || sat('hodge:lent')) return; sit('hodge:lent'); if (f && m.dist(f) < 40 && G.sky.hour < 22 && G.sky.hour > 5.5) call(CALLS.lent); });
G.on('hareWont', (k) => { if (ours()) G.emit('note', WONT[k]); });
G.on('hareHome', () => { if (ours()) G.emit('note', TURNS_HOME); });
/* what the stone has given it has given, whether she was had by then or not */
G.on('earned', (k) => { if (k === 'gaoth:sprint' && G.zone === 'vale' && Fort.on && ours()) { sit('hodge:woke'); G.emit('save'); } });
/* her rein taken: dark, and she is led back to the stone, and he is there */
G.on('hareRein', () => {
  if (T.busy || had() || !ours()) return; T.busy = true; setFlag('dorcas', 'had'); if (S.c.swift && !sat('hodge:woke')) sit('hodge:knew');
  if (stage(Q) < 20 && !woke() && begun()) setStage(Q, 20); G.control = false; fadeTo(1, 0.45);
  after(0.55, () => {
    const p = G.player, H = hunt(); for (const g in GATES) if (!Fort.broken) Fort.set(g, true);
    if (Ride.phase) Ride.off(); H.put(BY.x, BY.z, BY.yaw); const [x, z, yaw] = woke() ? BESIDE : YOU; p.pos.set(x, heightAt(x, z), z); p.vel.set(0, 0, 0); p.yaw = yaw; G.cam.yaw = yaw; G.cam.pitch = -0.12; T.folk.come = 0; T.folk.settle();
    T.near = true; G.control = true; fadeTo(0, 0.7); T.busy = false; G.emit('save');
  });
});

/* ---- himself: a post rider of sixty or so, thin, brown, in a moss coat gone at the elbows, and one boot */
LOOKS.hodge = { fair: 0.5, skin: 0xb07a55, hair: 0x9a948a, hairStyle: 'short', beard: 0xa39c90, tunic: 0x8f8468, armour: 0x5b5a3e, coat: 0x4a4630, sleeve: 0x5b5a3e, trousers: 0x5d4c38, boots: 0x3c281a, leather: 0x4a3220, trim: 0x8a7440, skirt: 'tunic', bulk: 0.93, shoulders: 0.95, oneBoot: 'L', sock: 0x9a8a68 };

/* the stone's own frame: `out` from its marked face, `along` it, to the right of one who looks at it. He sits against the foot of its left half, between the socket and a fallen piece; the face stands 0.33 out */
const face = (out, along) => { const c = Math.cos(STONE.yaw), s = Math.sin(STONE.yaw); return [STONE.x + out * s + along * c, STONE.z + out * c - along * s]; };
const OUT = STONE.yaw + PI, [sx, sz] = face(0.64, -0.42), [hx, hz] = face(1.35, -0.2);
/* on the ground, his back to it: one leg out before him with the sock on it, the other knee up */
const lean = (P, A, e, h, hy) => { const b = Math.sin(A.t * 1.05), y = h + 0.12; A.f0.set(0.13, h + 0.085, -0.52); A.f1.set(-0.12, h + 0.09, -0.9); P.lean = -0.13 * e + 0.012 * b; P.crouch = 0; P.curl = 0.1 * e; return hy + (y - hy) * e; };
/* a forearm on the knee that is up, the other hand on the grass */
const idle = (P, t, c) => { P.rw = 1; P.rh.set(0.16, 1.24 + c.dy, -0.42); P.rd.set(-0.5, -0.1, -0.8); P.lw = 1; P.lh.set(-0.3, 0.95 + c.dy, -0.02); P.head = -0.04 + 0.03 * Math.sin(t * 0.4); };
const YOU = [-902.5, -317.3, 0.08], BESIDE = [-904.2, -319.8, -0.28] /* the stone woken already: nearer to him than to it, which has no more to give */, WAITS = [-938.5, -329, -PI / 2];
/* the way he walks between the stone and the camp: by the wall gate, round the house, out at the gap, and out of the pen where the wind has laid the hurdles flat */
const IN_ = [NODES.g0, NODES.g1, NODES.g2, middle('wall')], WAYIN = [[-804.2, -302.2], [-812.5, -299.4], [-833, -294.5], [-853.7, -294.5], [-853.7, -300], NODES.p0, NODES.c0, ...IN_], WAYOUT = WAYIN.slice().reverse();
const SPOT = {
  stone: { x: sx, z: sz, yaw: OUT, seat: 0.02, rest: lean, does: idle, turns: false },
  up: { x: sx, z: sz, yaw: OUT, does: 'chew' },
  gap: { x: GAP.side[0], z: GAP.side[1], yaw: -PI / 2 + 0.25, does: 'stand', by: IN_.slice().reverse() },
  neck: { x: BY.x - 0.66, z: BY.z + 0.86, yaw: -PI / 2 - 0.12, does: 'nuzzle', turns: false },
  /* on the shoulder of the bank over the stone, where all of it is to be seen, and he from it */
  bank: { x: -901.1, z: -307.6, get yaw() { return Math.atan2(-(STONE.x + 901.1), -(STONE.z + 307.6)); }, does: 'hands', by: [NODES.c0, ...IN_.slice(0, 3), [-898, -309.6]] },
  /* out by the horn of the bank, in the open field, to have her brought to him */
  horn: { x: -934.5, z: -326.5, yaw: PI / 2, does: 'hands', by: [...IN_.slice(-1), NODES.b0, NODES.w, NODES.s4, NODES.o5, NODES.o6, NODES.o7, NODES.h1] },
  strap: { x: hx, z: hz, yaw: OUT + 0.5, does: 'strap' },
};
/* by the camp's own metres (`u` east, `w` south of TENT) */
const C = (u, w) => [TENT.x + u, TENT.z + w], spot = (u, w, yaw, o) => { const [x, z] = C(u, w); return { x, z, yaw, ...o }; };
const FIRE = [1.5, -0.5], STOOL = [2.55, 0.75], fromStool = Math.atan2(-(FIRE[0] - STOOL[0]), -(FIRE[1] - STOOL[1]));
/* in at the door: the threshold, and the floor inside it. By the hearth he has a stool */
const DOOR = [C(HOUSE.u1 + 0.9, 0.48), C(HOUSE.u1 - 1.1, 0.48)], HEARTH = spot(-3.0, -1.05, 0, { seat: 0.42, rest: 'chair', by: DOOR }); HEARTH.yaw = Math.atan2(-(-3.4 + 3.0), 1);
const DAY = [
  [5.5, spot(FIRE[0] + 0.2, FIRE[1] - 0.95, PI, { does: 'stir', by: DOOR.slice().reverse() })],
  [7, spot(...STOOL, fromStool, { seat: 0.42, rest: 'chair', does: 'eat', tall: 0.72 })],
  [8, spot(6.0, -2.5, 0, { groom: true })],
  [9.5, spot(...STOOL, fromStool, { seat: 0.42, rest: 'chair', does: 'mend' })],
  [12, { ...SPOT.stone, does: 'eat', tall: 0.5, by: WAYIN }],
  [14, spot(-0.3, -3.05, 0.1, { does: 'count', by: WAYOUT })],
  [16, spot(...STOOL, fromStool, { seat: 0.42, rest: 'chair', does: 'mend' })],
  [18, spot(FIRE[0] + 0.2, FIRE[1] - 0.95, PI, { does: 'stir' })],
  [19, spot(...STOOL, fromStool, { seat: 0.42, rest: 'chair', does: 'eat', tall: 0.72 })],
  [20.5, { ...HEARTH, does: 'warm' }],
  [22.5, { ...HEARTH, does: 'doze', away: true }],
];
/* the brush down her side, where she stands at grass */
{ const g = DAY.find((r) => r[1].groom)[1], fx = -Math.sin(OUT_.yaw), fz = -Math.cos(OUT_.yaw); g.x = OUT_.x - fz * 0.95; g.z = OUT_.z + fx * 0.95; g.yaw = Math.atan2(-(OUT_.x - g.x), -(OUT_.z - g.z)); g.does = (P, t) => { const k = Math.sin(t * 2.3); P.rw = 1; P.rh.set(0.12 + 0.16 * k, 1.28 - 0.1 * k * k, -0.52); P.rd.set(0, 0.2, -1); P.lw = 0.9; P.lh.set(-0.24, 1.3, -0.46); P.lean = 0.12; P.head = -0.14; }; }
const byHour = (h) => { let q = DAY[DAY.length - 1][1]; for (const [at, w] of DAY) if (h >= at) q = w; return q; };
/* while a stone's light is out (fx/awaken.js) he stops where he is, on his feet, turned to it, with an arm up before his eyes; and has nothing to say until it is over */
const STRUCK = { does: 'shield', yaw: 0 };
function struck(f) {
  const on = Moment.on && G.zone === 'vale' && Math.hypot(f.pos.x - STONE.x, f.pos.z - STONE.z) < 70; if (!on) { f.struck = null; return false; }
  STRUCK.yaw = Math.atan2(-(STONE.x - f.pos.x), -(STONE.z - f.pos.z)); f.struck = STRUCK; return true;
}
/* in the gap he watches her go by */
const HER = new THREE.Vector3(); Object.defineProperty(SPOT.gap, 'look', { get() { const m = T.hare; return m && Math.hypot(m.pos.x - GAP.x, m.pos.z - GAP.z) < 60 ? HER.set(m.pos.x, m.pos.y + 1.3, m.pos.z) : null; } });
G.on('hareCornered', () => { const f = T.folk; if (f && ours() && begun() && !onScreen(f.pos.x, f.pos.y, f.pos.z) && !onScreen(SPOT.bank.x, 48.5, SPOT.bank.z)) f.settle(); });
function where(f) {
  if (struck(f) && f.spot) return f.spot.seat === undefined ? f.spot : SPOT.up; return (f.spot = place(f));
}
const GLAD = ['seen', 'legs', 'caught', 'letters', 'fine'];
function place(f) {
  if (done() && !T.near) f.lately = false; if (done() && !f.lately) { const q = byHour(G.sky.hour), H = hunt(); return q.groom && H && H.loan ? byHour(9.5) : q; } /* (no brush for one who is out) */
  if (had()) { f.lately = true; return woke() && sat('hodge:thanked') && !(Talk.id === 'hodge' && GLAD.includes(Talk.nid)) /* the strap can wait */ ? SPOT.strap : SPOT.neck; }
  f.lately = false; const H = hunt(); if (H && H.m && ((H.stage === 'lying' && begun()) || H.stage === 'free')) return SPOT.bank; if (lent()) return SPOT.horn; if (begun()) return SPOT.gap;
  return sat('hodge:bread') && Talk.id === 'hodge' ? SPOT.up : SPOT.stone;
}
/* his face for each line (game/talkmood.js): he is a cheerful man */
LINE_MOOD.hodge = { '*': 'pleased', seen: 'noticing', legs: 'amused', caught: 'pleased', first: 'heed', bag: 'amused', wait: 'amused', does: 'calm', go: 'heed', still: 'amused', ahead: 'noticing', woke: 'noticing', ran: 'amused', hand: 'heed', ride: 'amused', fireout: 'sad', chair: 'amused' };
/* what is told in italics, done */
function during(n, c, f) {
  if (n !== 'hand') c.felt = null; f.face = null;
  if (n === 'seen' || n === 'legs') { f.face = f.yawTo(G.player); return 'marvel'; }
  /* his face against her first, the crust if he has one, and then he turns round to you with all of it on his face (Session 3964: "more grateful / happy") */
  if (n === 'caught') { c.told = (c.told || 0) + (G.dt || 0.016); if (c.told < 2.2) return 'nuzzle'; if (sat('hodge:bread') && c.told < 4) return 'offer'; f.face = f.yawTo(G.player); return 'joy'; } c.told = 0;
  if (n === 'letters') return 'count';
  if (n === 'woke' || n === 'ran') return 'strap';
  if (n === 'hand') { f.face = OUT + PI; return 'feel'; }
  if (n === 'bread') return 'chew';
  if (n === 'post') return 'offer';
  return null;
}

/* ---- the things in his hands: a loaf's end, a bridle strap, letters */
const thing = (parts) => { const m = new THREE.Mesh(mergeGeos(parts.map(([g, hex]) => { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, k = new THREE.Color(hex), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('uv'); return q; })), lambert({ vertexColors: true })); m.castShadow = true; return m; };
const box = (x, y, z, a = 0, b = 0, c = 0) => new THREE.BoxGeometry(x, y, z).translate(a, b, c);
const extra = {
  crust: () => thing([[new THREE.SphereGeometry(0.06, 9, 6).scale(1.2, 0.7, 0.9), 0xa8692f], [new THREE.SphereGeometry(0.05, 9, 6).scale(1.1, 0.6, 0.9).translate(0.02, 0.012, 0), 0xe4cf9c]]),
  strap: () => thing([[box(0.3, 0.035, 0.008, 0, 0, 0), 0x4a2c18], [box(0.035, 0.36, 0.008, 0.15, -0.17, 0), 0x4a2c18], [box(0.035, 0.22, 0.008, -0.14, -0.1, 0), 0x54341d], [new THREE.TorusGeometry(0.032, 0.007, 5, 12).translate(0.15, -0.37, 0), 0x8f8a7c]]),
  letters: () => thing([[box(0.15, 0.012, 0.1), 0xdccfa8], [box(0.145, 0.012, 0.1, 0.008, 0.013, 0.004).rotateY(0.1), 0xe8ddba], [box(0.15, 0.012, 0.095, -0.004, 0.026, 0).rotateY(-0.07), 0xcfc096]]),
  one: () => thing([[box(0.15, 0.01, 0.1), 0xe8ddba], [box(0.152, 0.012, 0.008), 0x9a7c4c], [box(0.008, 0.012, 0.102), 0x9a7c4c]]),
};
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
function lay(c) {
  const f = T.folk, n = Talk.id === 'hodge' ? Talk.nid : null, at = (k, bone, dx, dy, dz, tilt = 0) => { const m = c.extra[k]; m.visible = f.rig.root.visible; if (!m.visible) return; f.rig.bones[bone].getWorldPosition(_p); _q.setFromEuler(_e.set(tilt, f.yaw, 0)); m.position.set(dx, dy, dz).applyQuaternion(_q).add(_p); m.quaternion.copy(_q); };
  if (n === 'bread' || (c.doing === 'offer' && n === 'caught')) at('crust', 'handR', 0, 0.0, -0.09);
  if (c.doing === 'strap') at('strap', 'handL', 0.12, -0.02, -0.07);
  if (c.doing === 'count') at('letters', 'handL', 0.03, 0.03, -0.09, 0.4);
  if (c.doing === 'offer' && n === 'post') at('one', 'handR', 0, 0.02, -0.12);
}

/* ---- the camp */
function camp() {
  const g = new THREE.Group(), M = new Mesher(38301), Z = Zones.vale, solid = [], R = () => M.rnd(); g.name = 'hodge:camp';
  const put = (u, w, yaw = 0, dy = 0) => { const [x, z] = C(u, w), y = heightAt(x, z) + dy; M.at(x, y, z, yaw); return [x, y, z]; };
  const wall = (u, w, hx, hz, yaw, h, y0 = 0) => { const [x, z] = C(u, w), y = heightAt(x, z); solid.push(Z.box(x, z, hx, hz, yaw, y + y0 - (y0 ? 0 : 1), y + h)); }, post = (u, w, r, h) => { const [x, z] = C(u, w), y = heightAt(x, z); solid.push(Z.circle(x, z, r, y - 1, y + h)); };
  const WOOD = 0x6b5338, OLD = 0x54432f, GREY = 0x7d7262, SACK = 0xa8946a, CANVAS = 0x8d7f60;

  /* a cord from one place to another: two strips crossed */
  const cord = (a, b, r) => { const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * r, nz = dx / l * r; M.quad([a[0], a[1] - r, a[2]], [b[0], b[1] - r, b[2]], [b[0], b[1] + r, b[2]], [a[0], a[1] + r, a[2]]); M.quad([a[0] - nx, a[1], a[2] - nz], [b[0] - nx, b[1], b[2] - nz], [b[0] + nx, b[1], b[2] + nz], [a[0] + nx, a[1], a[2] + nz]); };
  /* a full sack lying down: fat in the middle, drawn in at the neck and tied, a stripe of the guild's blue round it. In the frame `put` has set */
  const sack = (x, y, z, r) => {
    const c = Math.cos(r), n = Math.sin(r), rows = [[-0.4, 0.05], [-0.36, 0.16], [-0.2, 0.225], [0.04, 0.235], [0.2, 0.2], [0.3, 0.11], [0.335, 0.05], [0.42, 0.1]], P = (k, i) => { const [l, q] = rows[k], a = i / 9 * 6.283, up = Math.max(-0.75, Math.sin(a)) * q * 0.82, w = Math.cos(a) * q * 1.15; return [x + l * c + w * n, y + 0.17 + up, z - l * n + w * c]; };
    for (let k = 0; k < rows.length - 1; k++) { M.ink(k === 3 ? 0x465877 : k === 6 ? 0x8f7d55 : SACK, SURF.cloth, 0.06); for (let i = 0; i < 9; i++) M.quad(P(k, i), P(k + 1, i), P(k + 1, i + 1), P(k, i + 1)); } M.ink(SACK, SURF.cloth); for (let i = 0; i < 9; i++) M.tri(P(0, i + 1), [x - 0.41 * c, y + 0.17, z + 0.41 * n], P(0, i));
  };
  const F = buildHouse(M, g, solid, fires, smokes, () => was), door = hangDoor(Mesher, g, solid, F, () => was);
  /* the fire: a ring that has been moved twice and never far, with nine years' ash thrown out behind it; a pot over it, a kettle by it */
  {
    const [fu, fw] = FIRE; put(fu - 0.75, fw - 1.15, 0.4); M.ink(0x8d887d, SURF.plaster, 0.14).drum(0, -0.12, 0, 0.95, 0.35, 0.24, 11, true, 0.8); put(fu - 1.3, fw - 0.6); M.ink(0x7b766c, SURF.plaster, 0.14).drum(0, -0.1, 0, 0.6, 0.2, 0.17, 9, true, 0.8);
    const [x, y, z] = put(fu, fw); M.ink(0x2b2622, SURF.plaster, 0.1).drum(0, -0.06, 0, 0.62, 0.55, 0.09, 12); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; M.ink(i % 3 ? 0x4c4842 : 0x6a655c, SURF.stone, 0.12).box(Math.cos(a) * 0.62, 0.07, Math.sin(a) * 0.62, 0.14 + 0.03 * (i % 2), 0.12, 0.11, a + 0.2 * R()); }
    M.ink(0x2a1a10, SURF.wood).log(0, 0.13, 0, 0.06, 0.42, 6, 0.5).log(0, 0.17, 0, 0.065, 0.42, 6, 2.1).log(0.03, 0.21, 0, 0.05, 0.36, 6, 3.6); M.ink(0xff8030, SURF.ember, 0).box(0, 0.09, 0, 0.26, 0.05, 0.26, 0.4, 1);
    M.ink(0x2c2a27, SURF.plain, 0.05); for (const s of [-1, 1]) { M.box(s * 0.72, 0.52, 0, 0.022, 0.56, 0.022); M.box(s * 0.72, 1.09, 0.03, 0.022, 0.02, 0.05); } M.log(0, 1.09, 0, 0.018, 0.8, 5); M.box(0.06, 0.95, 0, 0.008, 0.14, 0.008); M.drum(0.06, 0.55, 0, 0.17, 0.23, 0.26, 10, false).ink(0x5a4024, SURF.plain).drum(0.06, 0.74, 0, 0.2, 0.2, 0.01, 10);
    fires.push({ x, y: y + 0.24, z, r: 0.9, zone: 'vale' }); smokes.push({ x, y: y + 1.0, z, k: 0.8, zone: 'vale' }); post(fu, fw, 0.62, 0.5);
    /* the kettle, two crocks and a pan on a flat stone within a hand's reach of the stool */
    put(fu + 1.05, fw - 0.35, 0.3); M.ink(0x6f6a60, SURF.slab, 0.1).box(0, 0.06, 0, 0.34, 0.1, 0.24); M.ink(0x3a3632, SURF.plain).drum(-0.14, 0.16, 0.02, 0.1, 0.07, 0.15, 9).box(-0.14, 0.38, 0.02, 0.07, 0.008, 0.008).box(-0.03, 0.26, 0.02, 0.05, 0.012, 0.012, 0.0); M.ink(0x8a5c3c, SURF.plaster).drum(0.12, 0.16, -0.08, 0.055, 0.07, 0.1, 8, false).drum(0.18, 0.16, 0.1, 0.05, 0.06, 0.08, 8, false);
  }
  /* what he sits on: a round of elm with a dip worn in it, and a hide over that. And a box for a visitor, who has had to be told what it is for */
  { put(...STOOL); M.ink(0x5a452e, SURF.wood, 0.12).drum(0, -0.1, 0, 0.27, 0.25, 0.46, 11).ink(0x7a5c40, SURF.cloth, 0.08).drum(0.02, 0.36, 0, 0.29, 0.23, 0.05, 9); post(...STOOL, 0.2, 0.36); }
  { put(2.9, -1.5, 0.5); M.ink(WOOD, SURF.wood, 0.1).box(0, 0.2, 0, 0.36, 0.2, 0.24).ink(OLD, SURF.wood).box(0, 0.42, 0, 0.39, 0.025, 0.27); wall(2.9, -1.5, 0.36, 0.24, 0.5, 0.44); }
  /* wood, cut and stacked between four stakes to last till he is next this way; the block, the axe in it, and chips */
  {
    put(4.4, 4.0, 0.06); M.ink(OLD, SURF.wood, 0.1); for (const x of [-1.05, 1.05]) for (const z of [-0.16, 0.2]) M.box(x, 0.5, z, 0.03, 0.62, 0.03, 0.1);
    for (let r = 0; r < 6; r++) for (let i = 0; i < 9 - (r > 4 ? 4 : 0); i++) { const x = -0.92 + i * 0.225 + (r % 2) * 0.1 + (R() - 0.5) * 0.03; M.ink([0x7a5f40, 0x6a5138, 0x86704f, 0x5c4932][(i + r * 3) % 4], SURF.wood, 0.14).log(x, 0.1 + r * 0.165, 0.02 + (R() - 0.5) * 0.06, 0.085, 0.24, 6, PI / 2); }
    wall(4.4, 4.0, 1.08, 0.26, 0.06, 0.95); put(2.6, 4.7, 0.7); M.ink(0x67513a, SURF.wood, 0.12).drum(0, -0.1, 0, 0.25, 0.24, 0.5, 10).ink(0x8f939a, SURF.plain).box(0.02, 0.45, 0, 0.09, 0.05, 0.012).ink(0x7a5c3a, SURF.wood).box(-0.2, 0.62, 0, 0.26, 0.016, 0.018, 0); M.ink(0xb0915e, SURF.wood, 0.2); for (let i = 0; i < 14; i++) { const a = R() * 6.28, r = 0.35 + R() * 0.55; M.box(Math.cos(a) * r, 0.015, Math.sin(a) * r, 0.05, 0.012, 0.025, a * 3); } post(2.6, 4.7, 0.25, 0.42);
  }
  /* the post: a rack of six holes under a little roof, made here and mended here, with what nobody has claimed in it; a bag hung on its end */
  {
    put(-0.4, -3.75); M.ink(OLD, SURF.wood, 0.1); for (const x of [-0.62, 0.62]) M.box(x, 0.72, 0, 0.04, 0.82, 0.04);
    M.ink(WOOD, SURF.wood, 0.08); for (let r = 0; r < 3; r++) M.box(0, 0.72 + r * 0.29, 0.02, 0.6, 0.014, 0.15); for (const x of [-0.58, -0.2, 0.19, 0.58]) M.box(x, 1.01, 0.02, 0.013, 0.3, 0.15); M.ink(0x5e4a34, SURF.wood).box(0, 1.01, -0.13, 0.6, 0.31, 0.012); M.ink(0x7b7052, SURF.thatch, 0.1).roof(0, 1.36, 0, 0.78, 0.32, 0.24, 0, 0x54432f, 0.03);
    for (const [x, y, n] of [[-0.39, 0.745, 4], [0.0, 1.035, 2], [0.38, 0.745, 6], [0.39, 1.035, 1]]) for (let i = 0; i < n; i++) M.ink(i % 2 ? 0xd8caa2 : 0xe6dab6, SURF.plain, 0.08).box(x + (R() - 0.5) * 0.05, y + i * 0.018, 0.06, 0.1, 0.007, 0.075, (R() - 0.5) * 0.3);
    M.ink(0x6d4a2c, SURF.cloth, 0.06).box(0.82, 0.86, 0, 0.1, 0.24, 0.17).box(0.9, 1.0, 0, 0.02, 0.12, 0.18).ink(0x4a2f1c, SURF.plain).box(0.73, 1.25, 0, 0.012, 0.2, 0.02).ink(0x9c8b52, SURF.plain).box(0.925, 0.92, 0, 0.01, 0.025, 0.03); wall(-0.4, -3.75, 0.66, 0.16, 0, 1.5);
  }
  /* hers: oats in the guild's sacks on a pallet with a cloth over; a trough cut from a log; hay; and the post she rubs on, bare and shining to twice his height with
     brown hair in it */
  {
    put(-0.35, 2.55, 1.45); M.ink(OLD, SURF.wood).box(0, 0.05, 0, 0.72, 0.05, 0.42); for (const [x, y, z, r] of [[-0.36, 0.1, -0.1, 0.1], [0.32, 0.1, 0.05, -0.25], [-0.03, 0.4, -0.04, 0.4]]) sack(x, y, z, r); wall(-0.35, 2.55, 0.7, 0.36, 1.45, 0.7);
    put(5.5, -1.1, 1.2); M.ink(0x5c4a36, SURF.wood, 0.1).log(0, 0.16, 0, 0.26, 0.8, 9).ink(0x4c5f66, SURF.plain, 0.02).box(0, 0.385, 0, 0.66, 0.035, 0.13).ink(0x6e5940, SURF.wood).box(0, 0.4, 0.17, 0.74, 0.03, 0.03).box(0, 0.4, -0.17, 0.74, 0.03, 0.03); wall(5.5, -1.1, 0.8, 0.26, 1.2, 0.42);
    put(7.2, -4.6); M.ink(0x85784a, SURF.thatch, 0.16).drum(0, -0.1, 0, 0.75, 0.3, 0.55, 9).box(0.7, 0.05, 0.3, 0.35, 0.05, 0.25, 0.5).box(-0.5, 0.04, 0.7, 0.3, 0.04, 0.2, 1.3); post(7.2, -4.6, 0.55, 0.4);
    put(8.3, -2.7, 0.2); M.ink(0x6d5a44, SURF.wood, 0.08).drum(0, -0.3, 0, 0.13, 0.11, 2.5, 8).ink(0xa58a68, SURF.plain, 0.05).drum(0, 0.75, 0, 0.128, 0.122, 0.95, 8, false); M.ink(0x7a5432, SURF.cloth, 0.2); for (let i = 0; i < 9; i++) M.box(Math.cos(i * 2.4) * 0.13, 0.8 + i * 0.1, Math.sin(i * 2.4) * 0.13, 0.03, 0.035, 0.03, i); post(8.3, -2.7, 0.14, 2.2);
  }
  /* a line between the rack and a leaning pole, his other shirt, a stocking and a saddle cloth on it */
  {
    const a = put(-1.2, -3.7), b = put(-4.5, -4.5, 0); M.ink(OLD, SURF.wood).box(0, 0.8, 0, 0.035, 0.95, 0.035, 0.2); post(-4.5, -4.5, 0.06, 1.7); M.m.identity(); const P = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + 1.45 + (b[1] + 1.62 - a[1] - 1.45) * t - 0.16 * Math.sin(t * PI), a[2] + (b[2] - a[2]) * t];
    M.ink(0xb09c6c, SURF.plain, 0.04); for (let i = 0; i < 10; i++) cord(P(i / 10), P((i + 1) / 10), 0.007);
    for (const [t, w, h, hex] of [[0.24, 0.3, 0.55, 0xb5a785], [0.52, 0.07, 0.42, 0x9a8a68], [0.76, 0.38, 0.5, 0x7a3f30]]) { const e = w / 3.3, p = P(t - e), q = P(t + e); M.ink(hex, SURF.cloth, 0.05).cloth(p, q, [q[0], q[1] - h, q[2]], [p[0], p[1] - h, p[2]], 0.6); }
    put(-4.5, -4.5, 0);
  }
  /* six onions' worth of garden: a bed dug and edged with stones, half of it let go; and a row of flat stones from the door to the letter box */
  { put(-2.6, -6.5, 0.12); M.ink(0x4a3a28, SURF.plaster, 0.14).box(0, 0.03, 0, 1.05, 0.09, 0.6); for (let i = 0; i < 15; i++) { const s = i / 15 * 6.283, x = Math.cos(s) * 1.16, z = Math.sin(s) * 0.72; M.ink(0x77726a, SURF.stone, 0.14).box(x, 0.06, z, 0.13, 0.1, 0.1, s); } for (let i = 0; i < 12; i++) { const x = -0.85 + (i % 6) * 0.34, z = i < 6 ? -0.26 : 0.24, h = 0.16 + 0.12 * R(); if (i === 4 || i === 9) continue; M.ink(i % 2 ? 0x5f7a3c : 0x6f8a48, SURF.cloth, 0.15); for (let j = 0; j < 4; j++) M.tri([x - 0.02, 0.1, z], [x + 0.02, 0.1, z], [x + Math.cos(j * 1.6 + i) * 0.1, 0.12 + h, z + Math.sin(j * 1.6 + i) * 0.1]); } }
  for (const [u, w, r] of [[-0.35, 0.45, 0.2], [0.2, -0.75, 0.9], [0.65, -1.9, 0.4], [1.5, -2.9, 1.2], [2.3, -3.6, 0.1], [3.1, -4.1, 0.7]]) { put(u, w, r); M.ink(0x837d70, SURF.slab, 0.12).box(0, 0.0, 0, 0.36, 0.06, 0.26); }
  /* a bench by the stone, of two blocks and a plank, for whoever comes to keep it company */
  { const [x, z] = face(0.6, -2.05), y = heightAt(x, z); M.at(x, y, z, STONE.yaw).ink(0x6f6e66, SURF.block, 0.12).box(-0.55, 0.18, 0, 0.13, 0.22, 0.17).box(0.55, 0.18, 0, 0.13, 0.22, 0.17).ink(0x6b5338, SURF.wood, 0.1).box(0, 0.43, 0, 0.82, 0.035, 0.19); solid.push(Z.box(x, z, 0.82, 0.19, STONE.yaw, y - 1, y + 0.46)); }
  /* and at the stone: the ground worn hollow where he sits, a folded sack in it, a bowl, a spoon, a horn cup, the ends of old candles */
  {
    const at = (o, a, yaw = 0) => { const [x, z] = face(o, a); M.at(x, heightAt(x, z), z, STONE.yaw + yaw); };
    at(0.75, -0.42); M.ink(0x5a4a34, SURF.plaster, 0.12).drum(0, -0.1, 0, 0.62, 0.5, 0.12, 11); M.ink(SACK, SURF.cloth, 0.06).box(-0.02, 0.035, 0, 0.26, 0.03, 0.3, 0.1); at(1.2, -1.15, 0.4); M.ink(0x6f6a60, SURF.slab).box(0, 0.03, 0, 0.2, 0.05, 0.16).ink(0x8a5c3c, SURF.plaster).drum(-0.02, 0.08, 0, 0.055, 0.09, 0.06, 9, false).ink(0x9b7d50, SURF.wood).box(0.09, 0.1, 0.03, 0.09, 0.008, 0.012, 0.6); at(0.46, 0.0, 0); for (let i = 0; i < 4; i++) M.ink(0xd8cda6, SURF.plain, 0.06).drum(0.05 * i - 0.05, 0, 0.06 * (i % 2), 0.025, 0.022, 0.03 + 0.03 * (i % 3), 6);
  }
  const mesh = M.mesh('hodge:camp'); mesh.matrix.identity(); g.add(mesh); G.scene.add(g); return { g, solid, door, F };
}
const fires = [], smokes = []; let made = null, was = false;
G.hodge = { T, get camp() { return made; }, SPOT, BY, YOU, DAY };

/* there or not, asked once a frame (the hare's own step has asked `here` already) */
export function tickHodge() {
  const on = here() && G.region === 'vale'; if (on && !made && G.built) { made = camp(); was = false; }
  if (on && !T.folk) { T.folk = sitting('hodge', { x: SPOT.stone.x, z: SPOT.stone.z, name: 'Hodge', where, during, shown: here, extra, round: [[...C(...FIRE), 1.0]] }); T.folk.after = lay; }
  if (made && on) made.door.tick(G.dt || 0.016);
  if (made && on !== was) { was = on; made.g.visible = on; for (const s of made.solid) s.dead = !on; made.door.set(made.door.open); for (const [L, A] of [[G.fx.fires, fires], [G.fx.smokes, smokes]]) for (const f of A) { const i = L.indexOf(f); if (on && i < 0) L.push(f); else if (!on && i >= 0) L.splice(i, 1); } }
}
