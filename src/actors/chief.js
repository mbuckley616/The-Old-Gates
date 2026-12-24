// The Outlaw Chief of Greywatch (Session 3511; "Outlaw Chief" is a plain draft of a name, and he says nothing).
// Michael, 23 Dec 2026: "Can we look to add other enemies / creatures that the player can encounter? More unique
// enemies, akin in difficulty and challenge to the Warden we have at the end of the first Gate ... fights with
// interesting attack patterns and challenging combat, with varying degrees of difficulty and enemy health / toughness."
// And: "Ideally each unique creature has a specific drop that it offers 100% of the time". The fort's chief was the
// vale's Toll-keeper's kind with another name. This is a fight of his own, the ninth of the unique ones, at a weight
// between the bear's (220) and the dungeon boss's (480).
//
// Who he is, from twenty metres: the biggest man in the fort by a head (a quarter taller than his own, broad in the
// chest and shoulders), bare-headed and bearded, a wolf's grey pelt over his shoulders and down his back, rust-red
// under black iron, and the only great axe in the Deepwood, held in both hands. (The art catalogue has no sheet of
// outlaws or of who leads them; OG-117 and OG-121 show them only as small figures. This is built from the outlaws
// the game has, made the one of them the others would follow.)
//
// What he does. Every blow is told for its whole wind-up, and the light on the axe's edge in the last of it is gold
// for a blow that can be turned and red for one that cannot be; the shortest wind-up is 0.58 s.
//   the hew        a level cut from his right, 0.68 s; turned by a parry, stopped by a guard
//   the back hew   the same back from his left, 0.58 s: it follows the hew at once, two times in three
//   the split      the axe over his head and straight down: a second and more of red light. It cannot be turned, and
//                  it breaks a guard. Step out to the side
//   the rush       from five to nine metres: he drops the haft across his body and comes shoulder first, seven
//                  metres of ground in a quarter second. Roll through it, or be off the line. It also answers a flask
//                  drunk within its reach
//   the sweep      his answer to one who stands on him and only swings (actors/clearing.js; Michael, 23 Dec 2026):
//                  the axe drawn back low for a full second under red light, then round him at full reach, three
//                  metres. Whoever it lands on is thrown and lies winded; a raised guard takes half and is broken.
//                  Back out of it, or roll as it comes. It is shown now and then unasked, so it is learned
//   the call       what no other fight has, and what makes him the man who runs the fort: once, at six tenths of his
//                  health, he steps back, lifts the axe over his head and bellows, and the fort's horn answers. Two of
//                  his band come to him at a run. If two blades of the fort still live they are the two (the fort
//                  is roused, and they were coming). If fewer do, the rest of the two are men who were out on the
//                  bank: they come in from outside the wall, from wherever the player cannot see, by the gate or the
//                  gap, on their own feet. He is open for the whole of the call (a second and a half, his guard and
//                  his footing gone): hitting him then is the reward for watching his health. After it his runs
//                  of blows are longer, and he is no quicker: the two who came are what has changed. And he
//                  lets them work: with one of his own on the player he waits twice as long between runs.
// A plain blow does not stop a blow of his (`poise`), so one who only swings trades with him and loses, and is then
// swept. What shakes him: a parry (his hews), a blow with weight, and the call.
//
// How he sits in the game: his row in KINDS (actors/foes.js) is `CHIEFTAIN`, which carries `think` (asked by the body
// before its own choice of a blow, as the newest fights are) and `mind` (called once as the body is made: his pelt, his
// axe's edge, and where his row says the call's men come from). The body walks, circles and finds its way as any foe
// does (he is of Greywatch's band, and comes out by the gate with the rest); `think` only chooses and begins blows.
// Co-op rules: his mark is the one `targetOf` hands the body; every roll is off a stream keyed by his id and a count;
// everything runs on the game's clock; no window is under 150 ms. First guesses, every number.
import { G, say } from '../game/ctx.js';
import { MOVES } from '../game/moves.js';
import { Cape } from './cape.js';
import { Zones } from '../world/collide.js';
import { rng, angDelta } from '../core/util.js';
import { parking, clearingDue, cleared, clearBlow } from './clearing.js';

const slow = (keys, wind, extra) => keys.map((q) => { const c = q.slice(); c[0] = q[0] <= wind ? q[0] * (wind + extra) / wind : q[0] + extra; return c; });
const NEVER = [9, 9], TWO = { two: true, grip: MOVES.mow.grip };
const K = { mow: MOVES.mow.keys, back: MOVES.mowback.keys, crown: MOVES.crown.keys, thrust: MOVES.thrust.keys };

const HEW = { ...TWO, name: 'ch_hew', keys: slow(K.mow, 0.26, 0.3), dur: 1.45, hit: [0.68, 0.86], link: 0.96, dmg: 1.15, post: 1.5, lunge: [0.58, 0.82, 1.9], sfx: 'swing_heavy', stop: 0.08, tell: 0.68, range: 3.3 };
const BACKHEW = { ...TWO, name: 'ch_backhew', keys: slow(K.back, 0.22, 0.24), dur: 1.4, hit: [0.58, 0.76], link: 0.9, dmg: 1.15, post: 1.5, lunge: [0.48, 0.72, 1.6], sfx: 'swing_heavy', stop: 0.08, tell: 0.58, range: 3.3 };
const SPLIT = { ...TWO, name: 'ch_split', keys: slow(K.crown, 0.3, 0.42), dur: 2.4, hit: [0.85, 0.99], dmg: 1.9, post: 2.6, lunge: [0.74, 0.96, 2.0], sfx: 'swing_heavy', stop: 0.12, tell: 0.85, range: 3.4, big: true, heavy: true, parry: false };
const RUSH = { ...TWO, name: 'ch_rush', keys: slow(K.thrust, 0.14, 0.5), dur: 1.9, hit: [0.68, 0.9], dmg: 1.25, post: 1.8, lunge: [0.62, 0.88, 7.0], sfx: 'swing_heavy', stop: 0.1, tell: 0.68, range: 9.5, minRange: 4.5, big: true, voice: 0.8 };
/* the sweep: the hew's own motion with a second of wind-up. `noHit`: the body's blade does nothing; the blow is laid
   about him once, at `hit[0]`, by `sweep` below. `armor`: nothing stops it once it is begun */
const SWEEP_HALF = { name: 'ch_sweep', dmg: 0.8, post: 0, big: true, unblockable: true, parry: false, stop: 0.1 };
const SWEEP = { ...TWO, name: 'ch_sweep', keys: slow(K.mow, 0.26, 0.74), dur: 2.5, noHit: true, hit: [1.12, 1.2], tell: 1.12, range: 3.6, r: 3.0, dmg: 1.6, post: 0, big: true, heavy: true, armor: true, unblockable: true, parry: false, stop: 0.14, guard: SWEEP_HALF, reel: 1.1, sfx: 'swing_heavy', voice: 1 };
export const THROWN = { fling: 8, up: 5, lie: 0.9, rise: 1.25 };
/* the call: three steps back, the axe over his head and held there, and brought down before him */
const CALL = { ...TWO, name: 'ch_call', keys: [[0, 0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0, 0], [0.45, 0.1, 1.84, 0.04, 0, 1, 0.12, 0, -0.1, 0], [1.5, 0.1, 1.84, 0.04, 0, 1, 0.12, 0, -0.1, 0], [1.85, 0.26, 1.02, -0.30, -0.10, 0.80, -0.60, 0, 0, 0.03]], dur: 1.85, hit: NEVER, noHit: true, lunge: [0.04, 0.44, -2.6], slip: true, at: 0.5, voice: 1 };

/* PARKED ON (actors/clearing.js): within 2.2 m of him with a blow by hand landed in the last 1.6 s, for 2 s */
export const PARKED = { within: 2.2, swung: 1.6, secs: 2.0, cools: 0.5, again: 5.5, rare: 16, chance: 0.12 };
/* `call`: the share of his health at which he calls, once. `men`: how many answer. `rate`: his pace after it.
   `wait`: seconds between his runs of blows, before and after. `drink`: a flask drunk this near is rushed */
export const CHIEF = { call: 0.6, men: 2, apart: 6, rate: 1, backed: 7, lets: 2, wait: [[1.0, 1.7], [1.0, 1.7]], drink: 9, sees: 0.16, woken: 30 };
const RUNS = [
  { near: [[[HEW, BACKHEW], 4], [[HEW], 2], [[SPLIT], 2], [[BACKHEW, HEW], 1]], far: [[[RUSH], 3], [[RUSH, BACKHEW], 1]] },
  { near: [[[HEW, BACKHEW, SPLIT], 3], [[HEW, BACKHEW], 2], [[BACKHEW, HEW, BACKHEW], 2], [[SPLIT], 2]], far: [[[RUSH, BACKHEW], 3], [[RUSH, HEW, BACKHEW], 2]] },
];
const weighted = (R, list) => { let n = 0; for (const q of list) n += q[1]; let u = R() * n; for (const q of list) { u -= q[1]; if (u < 0) return q[0]; } return list[0][0]; };

/* bare head, a full beard, rust-red under black iron, a wolf's pelt: the biggest man in the fort */
export const CHIEF_LOOK = { skin: 0xa87a58, hair: 0x2a1d14, hairStyle: 'short', beard: 0x2a1d14, beardFull: true, tunic: 0x6a2a1e, armour: 0x2e2c2c, sleeve: 0x5a241a, trousers: 0x2a2420, boots: 0x1c1410, bootTop: 0x3a2c20, leather: 0x1c1410, trim: 0x8a6a2a, pauldron: 0x3a3a3c, bracer: 0x2c2a2a, gauntlet: 0x2c2a2a, greaves: 0x2c2a2a, greavesTrim: 0x4a4a4c, bulk: 1.22, shoulders: 1.16, limb: 1.04 };
const PELT = { color: 0x77726a, trim: 0x4a4640, length: 0.95, width: 0.3 };
/* the lit edge of the axe: along the bit, either face */
const EDGE = [[0, -0.34, -1.25, 0, -0.34, -0.95, 0.06]];

/* his row in KINDS (actors/foes.js). `poise`: a plain blow does not stop one of his */
export const CHIEFTAIN = {
  hp: 340, power: 13, posture: 120, armor: 0.22, poise: 1, scale: 1.26, height: 2.25, radius: 0.46, mass: 1.7, walk: 1.5, run: 4.6, fight: 2.3, hurry: 4.6, turn: 6, sight: 18, leash: 46, keep: 1.4, gap: [1, 1],
  moves: [HEW, BACKHEW, SPLIT, RUSH], staggerDur: 2.2, gold: [40, 60], loot: [['draught', 1]], idle: 'stand', name: 'Outlaw Chief',
};

/* the two who answer the call, where fewer than two of his band's blades are left: made outside the player's sight at
   one of the places his row names (`muster`: [x, z] each), and sent in on their own feet */
function muster(f, m, tg) {
  const own = G.foes.filter((e) => e !== f && !e.dead && e.band && e.band === f.band && e.zone === f.zone && !e.k.ranged);
  let need = Math.max(0, Math.min(m.owed > 0 ? m.owed : CHIEF.men, CHIEF.men - own.length)); if (!need || !m.muster || !m.muster.length) return 0;
  const Z = Zones[f.zone], seen = (q) => !!tg && Z.sight(tg.pos.x, tg.pos.y + 1.5, tg.pos.z, q[0], Z.groundAt(q[0], q[1], 1e9) + 1.2, q[1]);
  const far = (q) => (tg ? Math.hypot(q[0] - tg.pos.x, q[1] - tg.pos.z) : 99);
  const at = m.muster.slice().sort((a, b) => (seen(a) - seen(b)) || (far(a) < 14) - (far(b) < 14) || far(a) - far(b));
  /* the first is made now and the second `apart` seconds on, so that they come one behind the other */
  const q = at[0], i = m.men++, id = f.id + ':man:' + i;
  const e = new f.constructor({ id, kind: 'bandit', zone: f.zone, band: f.band, x: q[0], z: q[1], yaw: Math.atan2(-(f.pos.x - q[0]), -(f.pos.z - q[1])), shield: !i, weapon: i ? 'axe' : 'sword' });
  G.foes.push(e); G.actors.push(e); e.aggro(true);
  m.owed = need - 1; m.oweAt = G.t + CHIEF.apart;
  return need;
}
/* the sweep, laid about him once */
function sweep(f, a) {
  a.hold = null; a.rate = f.rate;   /* no held moment added: it is told for `hit[0]` seconds, and that is the count a player learns */
  if (a.did || a.t < SWEEP.hit[0]) return; a.did = true;
  const y = Zones[f.zone].groundAt(f.pos.x, f.pos.z, f.pos.y + 1);
  G.fx?.ring(f.pos.x, y, f.pos.z, SWEEP.r, [0.55, 0.5, 0.42], 0.4);
  const far = G.player ? f.dist(G.player) : 99; if (far < 20) G.cam?.shake(0.4 * (1 - far / 20));
  a.waved = clearBlow(f, a, f.pos.x, f.pos.z, SWEEP.r, SWEEP, THROWN) > 0;
}

/* asked by the body each frame before its own choice (actors/foes.js): he chooses and begins his blows here, and the
   body does the rest (it answers false, always) */
function think(f, dt, tg, d) {
  const m = f.cm; if (!m) return false;
  f.cool = 9; f.hpShown = -99;   /* the body never chooses a blow; his health is shown across the foot of the screen */
  if (f.dead) return false;
  if (f.ai !== 'fight' || !tg) { m.seq.length = 0; m.busy = false; if (f.ai === 'idle' && f.hp >= f.hpMax) f.sight = m.sight; return false; }
  if (!G.boss) G.boss = f;
  f.sight = Math.max(f.sight, CHIEF.woken);
  parking(f, tg, d, dt, PARKED); m.wait -= dt;
  if (m.owed > 0 && G.t >= m.oweAt) { m.owed = 0; muster(f, m, tg); }
  const R = (what) => rng('chief:' + f.id + ':' + what + ':' + (m.n++));
  const start = (mv) => { if (!f.token()) return false; const a = f.begin(mv, tg, d); if (mv.slip) a.lungeK = 1; if (mv.voice) say('bellow', f.pos, mv.voice); return true; };
  const a = f.act;
  if (a) {
    if (a.def === SWEEP) sweep(f, a);
    else if (a.def === CALL) {
      /* open for the whole of it: his footing and his iron count for nothing */
      f.armor = 0; f.poise = 0;
      if (!a.did && a.t >= CALL.at) { a.did = true; say('horn', null, 1); m.men0 = muster(f, m, tg); G.emit('called', f, m.men0); }
    }
    if (m.seq.length && a.def.link && a.t >= a.def.link) { const mv = m.seq.shift(); f.release(); if (!start(mv)) m.seq.length = 0; }
    return false;
  }
  f.armor = m.armor; f.poise = m.poise;
  if (f.mode !== 'move') { m.seq.length = 0; m.busy = false; return false; }
  if (m.seq.length) { const mv = m.seq.shift(); if (!start(mv)) m.seq.length = 0; else m.busy = true; return false; }
  const ph = m.called ? 1 : 0;
  /* a man who commands lets his own work: with one of his blades on the player he waits `lets` times as long between runs */
  if (m.busy) { m.busy = false; const w = CHIEF.wait[ph], backed = G.foes.some((e) => e !== f && !e.dead && e.band && e.band === f.band && !e.k.ranged && e.ai === 'fight' && e.zone === f.zone && e.dist(tg) < CHIEF.backed); m.wait = R('wait').range(w[0], w[1]) * (backed ? CHIEF.lets : 1); }
  /* the call, once */
  if (!m.called && f.hp < f.hpMax * CHIEF.call) { m.called = true; f.rate = CHIEF.rate; m.seq = [CALL]; return false; }
  if (Math.abs(angDelta(f.yaw, f.yawTo(tg))) > 0.6 || tg.down) return false;   /* nothing is begun at one who is lying thrown */
  const reach = d - tg.radius, pa = tg.act;
  /* one who stands on him and only swings is swept off; and now and then it is shown unasked */
  if (reach <= SWEEP.range && f.last !== SWEEP && clearingDue(f, PARKED)) { cleared(f); m.seq = [SWEEP]; return false; }
  /* a flask drunk within his rush */
  if (pa && pa.def === MOVES.drink && pa.n !== m.drank && pa.t >= CHIEF.sees && d < CHIEF.drink && d >= 3) { m.drank = pa.n; m.seq = [RUSH]; return false; }
  if (m.wait > 0) return false;
  if (reach <= HEW.range) m.seq = weighted(R('run'), RUNS[ph].near).slice();
  else if (reach <= RUSH.range && d >= RUSH.minRange && !Zones[f.zone].via?.(f.pos, tg.pos, f)) m.seq = weighted(R('far'), RUNS[ph].far).slice();
  return false;
}
/* called once as the body is made (`o`: his row): what `think` keeps, his pelt and his axe's lit edge */
function mind(f, targetOf, o) {
  f.cm = { seq: [], busy: false, wait: 1, n: 0, called: false, men: 0, men0: 0, owed: 0, oweAt: 0, drank: -1, muster: (o && o.muster) || null, armor: f.armor, poise: f.poise, sight: f.sight };
  f.edge = EDGE;
  const cape = f.cape = new Cape(f.rig, PELT); cape.mesh.visible = false; G.scene.add(cape.mesh);
  const update = f.update.bind(f), pose = f.pose.bind(f), dispose = f.dispose.bind(f);
  f.update = (dt) => { update(dt); cape.mesh.visible = f.rig.root.visible; };
  f.pose = (dt, tg) => { pose(dt, tg); cape.floor = f.pos.y - f.sink; if (cape.mesh.visible) cape.update(dt, G.t); };
  f.dispose = () => { dispose(); cape.mesh.parent?.remove(cape.mesh); cape.mesh.geometry.dispose(); };
  /* he stands with the axe in both hands: nobody meets him with it on his back */
  const draw = f.anim.update.bind(f.anim); f.anim.update = (dt, s) => { if (!f.dead) s.armed = true; draw(dt, s); };
}
CHIEFTAIN.think = think; CHIEFTAIN.mind = mind;
export const CHIEF_MOVES = { HEW, BACKHEW, SPLIT, RUSH, SWEEP, CALL };
