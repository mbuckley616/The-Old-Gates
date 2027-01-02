/* global THREE */
// The men of a raider who has come for you (Session 3911; world/searaid.js says when each of them does what), on her test links and nowhere else. Until she is near they are
// the drawn crew of world/seaships-crew.js; then these ten and their captain stand in their places, and are enemies like any other: each is a body with a mind that is
// asked before the ordinary one (`think`).
//   A man is given one thing to do (`job`): `post`, where he stands on his own planks, with `hands` for what he is at there; a shot, told him by the raid (`shoot`); and once
// the two ships are side by side, he crosses, as anybody on a deck may (world/boarding.js; Session 3938). While he has no hand free, any blow that lands on him sends him into the
// water between the hulls. On the same planks as whoever he is after, he fights as an outlaw does, and finds his way as anyone on a deck does (world/deckway.js).
import { G, say } from '../game/ctx.js';
import { KINDS } from '../actors/foes.js';
import { MOVES } from '../game/moves.js';
import { Shots } from '../game/shots.js';
import { HumanAnim } from '../actors/anim.js';
import { heldItem } from '../actors/rig.js';
import { enemyBow } from '../actors/arms.js';
import { dressed, LOOKS } from './ironhaven-folk-body.js';
import { person } from '../actors/people.js';
import { carry, caught, crossing, crossOver, landed, posed, toRail } from './boarding.js';
import { YIELD } from '../game/raidyield.js';
import { CAPTAINS } from './raidcaptains.js';
import { damp, dampAngle, smooth } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3();
/* a raider's shot: an archer's, a quarter slower to loose and with twice the reach. The last of its wind-up has a light on the arrow's head */
const LONG = 1.25;
export const SHOT = { ...MOVES.f_shoot, name: 'raid_shot', keys: MOVES.f_shoot.keys.map((q) => [q[0] * LONG, ...q.slice(1)]), dur: 1.75 * LONG, loose: 1.05 * LONG, tell: 0.95, speed: 30, fall: 9, range: 110, minRange: 0, dmg: 0.8 };
if (Array.isArray(MOVES.f_shoot.left) && Array.isArray(MOVES.f_shoot.left[0])) SHOT.left = MOVES.f_shoot.left.map((q) => [q[0] * LONG, ...q.slice(1)]);
const AXE = [[0, -0.23, -0.59, 0, -0.23, -0.77, 0.085], [0, -0.1, -0.6, 0, -0.1, -0.76, 0.075]];
/* (where the light runs on a great axe before its blow) */
const GREAT = [[0, -0.30, -0.98, 0, -0.30, -1.22, 0.1], [0, -0.14, -0.96, 0, -0.14, -1.2, 0.08]];
LOOKS.reavercaptain = { ...LOOKS.reaver4, tunic: 0x4a1613, bald: false, hairStyle: 'long', wear: { shawl: 0x8b8a88, sash: 0x8b8a88 }, bulk: 1.28, shoulders: 1.2 };

export const HANDS = {
  haul(P, t) { const a = Math.sin(t * 2.9) * 0.5 + 0.5; P.rw = P.lw = 1; P.rh.set(0.08, 1.02 + 0.12 * a, -0.62 + 0.34 * a); P.lh.set(-0.08, 1.08 - 0.1 * a, -0.28 - 0.34 * a); P.rd.set(-0.2, 0.2, -1); P.lean = 0.02 - 0.24 * a; P.crouch = 0.16; P.twist = 0.16 * (a - 0.5); P.head = 0.16; },
  oar(P, t) { const k = Math.sin(t * 0.5) * 0.06; P.rw = 1; P.rh.set(0.32 + k, 1.06, -0.2); P.rd.set(0, 0.2, -1); P.lw = 0.8; P.lh.set(0.12 + k, 1.08, -0.28); P.lean = 0.08; P.head = 0.05; },
  fist(P, t) { const k = Math.max(0, Math.sin(t * 6)); P.rw = 1; P.rh.set(0.26, 1.66 + 0.28 * k, -0.2); P.rd.set(0, 1, -0.2); P.lean = 0.08 + 0.05 * k; P.head = 0.1; },
  /* the iron swung back over the shoulder, and sent: `u` 0 to 1, gone from the hand at 0.7 */
  iron(P, t, u) { const back = smooth(0, 0.45, u) * (1 - smooth(0.6, 0.72, u)), out = smooth(0.62, 0.74, u) * (1 - smooth(0.85, 1, u)); P.rw = 1; P.rh.set(0.3, 1.45 + 0.2 * back, 0.34 * back - 0.62 * out - 0.1); P.rd.set(0, 0.25 - 0.3 * out, -1); P.lw = 0.9; P.lh.set(-0.24, 1.35, -0.5 + 0.4 * out); P.twist = -0.6 * back + 0.4 * out; P.lean = -0.1 * back + 0.26 * out; },
  /* knelt, with the hands behind the head */
  beaten(P) { P.rw = P.lw = 1; P.rh.set(0.16, 1.56, 0.08); P.lh.set(-0.16, 1.56, 0.08); P.rd.set(-1, 0.2, 0.2); P.head = -0.35; P.lean = 0.12; P.crouch = 0.5; },
};

const REAVER = {
  ...KINDS.bandit, hp: 60, power: 12, posture: 45, armor: 0.08, walk: 1.6, run: 4.4, fight: 2.3, sight: 600, leash: 1e9, gap: [0.9, 1.9], gold: [6, 16], loot: [['bread', 0.3], ['draught', 0.22], ['arrow', 0.5, 4]], idle: 'stand', name: 'Raider',
  attach(f, T) {
    /* his own weapon in his hand: a captain's is their own (world/raidcaptains.js) */ f.arm = () => { const L = f.cap; f.anim.hold(enemyBow(heldItem(f.bow ? 'roguebow' : L ? L.grip : f.row.great ? 'irongreataxe' : 'rogueaxe')), null); f.edge = f.bow ? null : L ? L.edge : f.row.great ? GREAT : AXE; };
    const o = f.row; f.rig = o.cap && CAPTAINS[o.cap].dress ? person(LOOKS[o.look]) /* (one who is met again is the same to a hair) */ : dressed(f.id, o.look).rig; f.anim = new HumanAnim(f.rig, { scale: f.scale, r: T }); f.bow = !!o.bow; f.job = 'post'; f.doing = null; f.farLock = 90; f.cap = o.cap ? CAPTAINS[o.cap] : null; f.arm(); if (f.cap) { f.voice = f.cap.voice; if (f.cap.dress) f.cap.dress(f.rig, LOOKS[o.look]); }   /* (what a captain has that nobody else does: Mildred's coat, Session 4061) */
    /* what his hands are at is put in as his pose is handed over; and in a crossing the body is where the crossing has it, whatever a step would do */
    const up = f.anim.update.bind(f.anim); f.anim.update = (dt, s) => { s.rest = f.knee || null; if (!f.dead && !posed(f, s) && f.doing && !f.act && f.mode === 'move') { s.gesture = f.doing; s.armed = f.job === 'ring' || f.job === 'back' || !!f.doing.armed; } return up(dt, s); };
    const step = f.physics.bind(f); f.physics = (dt) => { if (f.dead || !crossing(f) || !carry(f, dt)) { step(dt); if (!f.dead) landed(f); } }; Object.defineProperty(f, 'adrift', { get: () => crossing(f) });
    /* his arrow goes up and comes down on you, over the rail between: `mark` is where on you it is meant for (searaid.js, `volleys`) */
    const loose = f.shoot.bind(f); f.shoot = (tg, df) => { if (df !== SHOT || !tg) return loose(tg, df); const h = f.anim.hand(-1, new V3()), m = f.mark || [0, 1.1, 0]; Shots.loose(f, h, Shots.aim(h, new V3(tg.pos.x + m[0], tg.pos.y + m[1], tg.pos.z + m[2]), df.speed, new V3(), df.fall), df, 1); say('bow_loose', f.pos, 0.8); };
    /* a blow while he hangs there, and he is in the water */
    /* and a blow of yours on one who has given up is told to the raid, whatever comes of him (Session 4001) */ const die = f.onDie.bind(f); f.onDie = (from, kx, kz, ...r) => { if (f.cap && f.cap.lives) { spared(f); return; } die(from, kx, kz, ...r); f.raid.struck(f, from); };
    const hurt = f.onHurt.bind(f); f.onHurt = (from, def, kx, kz) => { f.raid.struck(f, from); hurt(from, def, kx, kz); if (caught(f) && !f.dead && !(f.cap && f.cap.lives) /* (she holds on) */) { f.hp = 0; f.onDie(from, kx, kz); } /* their captain, once you have refused him, asks for his own life in time (game/raidyield.js; Session 3972) */ else if (f.captain && (f.raid.refused || f.cap && f.cap.lives && !crossing(f)) && !f.raid.broken && f.raid.phase === 'lashed' && !f.dead && f.hp > 0 && f.hp < f.hpMax * YIELD.ask) f.raid.give(); };
  },
  think(f, dt, tg) {
    const R = f.raid; if (!R) return true; if (crossing(f)) { f.mode = 'move'; f.act = null; return true; }
    if (f.act) { if (f.act.def === SHOT && !f.act.fired && f.act.t > SHOT.loose - 0.45 && G.fx && !G.noDraw) G.fx.mote(f.anim.hand(-1, _a), [1.4, 0.9, 0.35], 0.2 + 0.4 * smooth(SHOT.loose - 0.45, SHOT.loose, f.act.t)); return false; }
    if (f.mode === 'hurt' || f.mode === 'stagger') return false; f.doing = null; f.unbalk();
    if (f.quit) { f.ai = 'idle'; f.iframe = R.phase !== 'yield'; if (f.on === R.hers && !f.cross) f.job = 'beaten'; if (f.on === R.mine && !f.cross && R.phase !== 'yield') R.yield.home(f); }
    if (f.job === 'beaten') { still(f, dt); if (f.knee) { f.doing = null; f.yaw = dampAngle(f.yaw, f.yawTo(G.player), 5, dt); f.gaze = G.player.headPos(f.eyes || (f.eyes = new V3())); return true; } f.doing = HANDS.beaten; return true; }
    if (f.cross) return toRail(f, dt);
    if (f.job === 'ring' || f.job === 'back') return stands(f, dt, G.player);
    /* their captain, told no, lets his men go first: he keeps his distance until some of them are down, and fights only one who comes up to him */ if (f.captain && R.refused && !R.broken && R.phase === 'lashed' && f.on !== R.hers && R.downs - R.yield.downs < YIELD.first && R.alive().some((o) => o !== f && !o.quit) && !f.act && f.dist(G.player) > 2.7) { f.behind = true; const r = stands(f, dt, G.player); return r; } f.behind = false; if (f.doing === AWAY) f.doing = null;
    /* one who has heard "no" from somebody on their knees is slower to begin */ if (R.refused && f.cool > 0) f.cool += dt * YIELD.slow;
    /* the two on one ship: an ordinary fight */
    const S = f.on; if (R.side && tg && !tg.dead && S.has(tg.pos) && !f.bow) return false;
    if (f.job === 'post') { const w = S.deck.world(f.spot[0], S.deck.local(f.pos, _a).y, f.spot[1], new V3()), d = Math.hypot(w.x - f.pos.x, w.z - f.pos.z); if (d > 0.4) { const v = S.deck.way.to(f, f.spot[0], S.deck.local(f.pos, _a).y, f.spot[1], _b); f.steer(v ? v.x : w.x, v ? v.z : w.z, 1.7, dt); return true; } still(f, dt); const y = f.face === undefined && tg ? f.yawTo(tg) : S.deck.yaw + (f.face || 0); f.yaw = dampAngle(f.yaw, y, 5, dt); f.doing = f.hailT && f.cap && f.cap.sign && G.t - f.hailT < 2.6 ? f.sign || (f.sign = (P, t) => f.cap.sign(P, t, f)) : f.hands || null; return true; }
    /* over here with nobody to fight: he turns to where you are, and waits by the rail */
    still(f, dt); if (tg) f.yaw = dampAngle(f.yaw, f.yawTo(tg), 5, dt); return true;
  },
};
/* one in the crew swings an axe in both hands: slower than the rest, wide enough for two of you, and worth a step back (Session 4078) */
const BIG = { ...REAVER, hp: 78, power: 13, posture: 60, run: 4.0, fight: 2.0, gap: [1.2, 2.2], scale: 1.08, moves: ['f_reave', 'f_reave', 'f_sunder'], name: 'Raider with a great axe' };
const CAPTAIN = { ...REAVER, hp: 170, power: 16, posture: 80, armor: 0.14, fight: 2.4, gap: [0.8, 1.6], scale: 1.1, gold: [60, 90], loot: [['draught', 1]], name: 'Raider Captain' };
/* round one who is down: he goes to his place there, and stands with his axe in his hand, the one who speaks in a way of their own (world/raidcaptains.js; the mate as the first of them); or gives ground */
const EASY = (P, t) => { P.rw = 1; P.rh.set(0.32, 0.92 + 0.01 * Math.sin(t * 1.6), -0.2); P.rd.set(-0.1, -0.35, -0.9); P.head = -0.25; }, AWAY = (P, t) => { P.rw = P.lw = 1; P.rh.set(0.3, 1.2, -0.3); P.rd.set(0, 0.9, -0.4); P.lh.set(-0.24, 1.3 + 0.02 * Math.sin(t * 9), -0.5); P.lean = -0.16; P.crouch = 0.1; };
function stands(f, dt, p) {
  const D = f.on.deck, l = D.local(f.pos, _a).clone(); f.gaze = p.headPos(f.eyes || (f.eyes = new V3()));
  if (f.job === 'back' || f.behind) { const d = f.dist(p) || 1, v = d < (f.behind ? 5.5 : 3.6) ? 1.5 : 0; f.vel.x = damp(f.vel.x, (f.pos.x - p.pos.x) / d * v, 7, dt); f.vel.z = damp(f.vel.z, (f.pos.z - p.pos.z) / d * v, 7, dt); f.yaw = dampAngle(f.yaw, f.yawTo(p), 8, dt); f.doing = AWAY; return true; }
  const at = f.at && D.world(f.at[0], l.y, f.at[1], _b).toArray().filter((_, i) => i !== 1), d = at ? Math.hypot(at[0] - f.pos.x, at[1] - f.pos.z) : 0; f.doing = f.raid.yield.who === f ? (f.cap || CAPTAINS.trade).stand : EASY;
  /* once he has come to his place he is there until something has moved him well off it, and gives a little ground with the pose kept: asked at one distance alone, a man leaning on that
     distance came and went from it several times a second, and the axe he held out went with it (Session 4001) */ f.placed = !!at && d < (f.placed ? 0.8 : 0.3);
  if (at && !f.placed) { const w = D.local(_b.set(at[0], f.pos.y, at[1]), _b), v = D.way.to(f, w.x, l.y, w.z, _b); f.doing = null; f.steer(v ? v.x : at[0], v ? v.z : at[1], Math.min(f.hurry ? 3.6 : 2.2, 0.6 + d * 1.6), dt, d > 0.9); if (d < 0.9) f.yaw = dampAngle(f.yaw, f.yawTo(p), 6, dt); return true; }
  still(f, dt); f.yaw = dampAngle(f.yaw, f.yawTo(p), 6, dt); return true;
}
const still = (f, dt) => { f.vel.x = damp(f.vel.x, 0, 8, dt); f.vel.z = damp(f.vel.z, 0, 8, dt); };

/* `to`: the planks he goes to; `z`: where along her, in her own measure; `s`: on which of her sides the other lies */
export function crossTo(f, to, s, z) { crossOver(f, f.on, to, s, z, over); f.job = 'over'; }
function over(f) { f.on = f.raid.mine.deck === f.homeDeck ? f.raid.mine : f.raid.hers; f.job = f.raid.phase === 'yield' ? 'beaten' : 'over'; f.cool = 0.45; f.raid.came(f); }

/* ---------------- who they are ---------------- */
/* `rail`: on whichever side you are, this far along her; `at`: a place of their own */
export const CREW = [
  { look: 'reaver1', bow: true, rail: 6.3 }, { look: 'reaver2', bow: true, rail: 3.8 }, { look: 'reaver5', bow: true, rail: -3.5 }, { look: 'reaver3', bow: true, rail: -6.1 }, { look: 'reaver1', bow: true, rail: -8.8 },
  { look: 'reaver3', at: [0.45, 1.0], hands: 'haul', face: -Math.PI / 2 }, { look: 'reaver5', rail: 1.2, iron: true, hands: 'fist' }, { look: 'reaver2', at: [-0.55, -10.2], hands: 'fist', great: true }, { look: 'reaver4', at: [0.05, 10.95], face: 0, hands: 'oar' }, { look: 'reaver5', at: [0.6, 8.9], hands: 'fist' },
  { look: 'reavercaptain', at: [-0.7, 9.0], captain: true },
];
/* and how many more she carries where some of your crew fight: two for each (world/crewfight.js; Session 4068). After the captain, so that nobody's number moves */
export const MORE = [
  { look: 'reaver2', at: [0.5, 5.2], hands: 'fist' }, { look: 'reaver4', at: [0.5, -5.0], hands: 'fist' }, { look: 'reaver3', at: [-0.5, 2.6], hands: 'fist' }, { look: 'reaver1', at: [0.45, -7.9], hands: 'fist' },
];
/* how hard a crew is where some of yours fight beside you, by who leads them (`kind`, world/raidcaptains.js), with one of yours and with both: their health, the weight of their blows, and the time
   between two blows, each times so much. Harder, so that the fight stays yours (Michael, 29 Dec 2026: "Probably help too much. Either that or the raiders need to be tougher"; Session 4123, whose
   entry has what was measured). With nobody beside you, at the quay, and for Mildred when she comes back, they are as they were */
export const STRENGTH = {
  weak: [[0.8, 0.8, 1.1], [0.8, 0.85, 1.1]],
  fair: [[0.95, 1.05, 1], [1, 1.15, 1]],
  deadly: [[1.15, 1.35, 0.95], [1.25, 1.45, 0.9]],
};
export const strengthOf = (cap, more = 0) => (more && cap && STRENGTH[cap.kind] ? STRENGTH[cap.kind][Math.min(more, 2) - 1] : null);
const harder = (row, k) => (k ? { ...row, hp: Math.round(row.hp * k[0]), power: row.power * k[1], gap: row.gap.map((g) => g * k[2]) } : row);
/* one whom no blow kills: she has had enough, and is on her own planks again if she was in the sea */
function spared(f) { const R = f.raid; f.dead = false; f.hp = 1; if (crossing(f) || f.wet > 0.6) { const D = R.hers.deck, y = D.body.groundAt(f.spot[0], f.spot[1], R.hers.floor(f.spot[1]) + 0.3); f.cross = null; f.mode = 'move'; D.world(f.spot[0], y, f.spot[1], f.pos); f.vel.set(0, 0, 0); f.wet = 0; f.deck = D; f.deckK = 1; f.on = R.hers; f.grounded = true; } if (R.phase === 'lashed') R.give(); }
export function enlist(R, i, side) {
  const C = R.cap, q = (R.crew || CREW)[i] /* (another boat's: world/quayraid.js; Session 3999) */, o = q.captain ? { ...q, look: C.look } : q, b = R.q.b, H = b.H, e = -side, z = o.at ? o.at[1] : o.rail, x = o.at ? o.at[0] : e * (H.half(z / H.L) - 0.66), y = b.deck.body.groundAt(x, z, H.deckAt(z / H.L) + 0.3), v = b.deck.world(x, y, z, new V3());
  const [f] = G.muster([{ id: 'raid:' + i, kind: 'bandit', own: harder(o.captain ? { ...CAPTAIN, ...C.fight, name: C.name } : o.great ? BIG : REAVER, R.strong), great: !!o.great, cap: o.captain ? C.id : null, look: o.look, bow: o.bow, ...(R.grade ? { grade: R.grade } : {}), zone: b.deck.zone, x: v.x, y: v.y, z: v.z, yaw: b.deck.yaw + (o.face || 0) }]); if (!f) return null;
  Object.assign(f, { raid: R, on: R.hers, spot: [x, z], face: o.face, hands: HANDS[o.hands] || (o.captain && C.hands) || null, captain: !!o.captain, iron: !!o.iron, homeDeck: b.deck, deck: b.deck, deckK: 1, ai: 'fight', woke: true, aiT: 1 }); return f;
}
/* the bow is dropped and an axe is in the hand */
export function toAxe(f) { if (!f.bow || f.dead) return; if (f.act && f.act.def === SHOT) f.act = null; f.release(); f.bow = false; f.arm(); say('equip_iron', f.pos, 0.6); }
export const shoot = (f, tg) => { f.doing = null; f.begin(SHOT, tg, f.dist(tg)); };
export function vanish(f) { f.gone = true; if (f.release) f.release(); G.foes = G.foes.filter((q) => q !== f); G.actors = G.actors.filter((q) => q !== f); if (G.player.target === f) G.player.target = null; f.dispose(); }
