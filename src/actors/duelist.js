// The duelist (Session 3401; Michael, 23 Dec 2026: "More unique enemies, akin in difficulty and challenge to the Warden
// ... fights with interesting attack patterns and challenging combat, with varying degrees of difficulty and enemy
// health / toughness"). One of five fights made that night, each at its own weight. This is the lightest in health and
// the most skilled: a person who fights as you can. Under half the Warden's health, medium armour, a longsword.
//
// The outlaws swing and wait to be hit. This one does what a good player does:
//  - It holds a guard. A plain blow made into the guard from the front is turned aside for nothing, and answered with a
//    quick cut (`ANSWER`). So is an arrow or a dart. A blow with weight behind it (a held blow, a full draw's worth of
//    weight, an axe, a mace, a two-hander: `GUARD.weight`) beats the guard down and leaves it open.
//  - It chains two or three cuts, and the third is a chop held back for a second: the pause is where a greedy hand swings.
//  - It feints: the chop's wind-up, which stops, and then a different blow with its own whole wind-up.
//  - It slips back out of the reach of a blow it sees begun, and comes straight in again behind its point.
//  - A flask drunk within its lunge is answered with that lunge.
//  - It is not moved by a plain blow (`poise`), and its footing is shaken only by a blow that is turned (a parry) or
//    one with weight. Turned, it stands open for `TURNED` seconds, twice what anything else in the vale does.
//  - Under half its health it takes the sword in both hands: no guard at all, quicker, longer chains, and it stands
//    spent after each (`SPENT`), which is when to hit it.
// Every blow has its whole wind-up, the shortest 0.43 s (the turn's window is 0.2), and the gold or red on the edge in
// the last 0.15 s as every foe's has; a feint never shows that light. Its rolls come off streams keyed by its id and a
// count; it finds its mark with `targetOf`, which actors/foes.js hands it; nothing here reads the player's level.
//
// How it sits in the game: its row in KINDS (actors/foes.js) carries `mind`, and a Foe with a mind calls it once as it
// is made. Everything else is here: the mind keeps the body's own clock for choosing a blow stopped (`cool`), so the
// body walks, circles and turns as any foe does and never chooses; the mind begins every blow, through `Foe.begin`.
// It stands nowhere in the world but on its jump-in (`duelist`), behind the flag of the same name. Its name on screen
// is a draft. Every number is a first guess.
import { G, say } from '../game/ctx.js';
import { MOVES } from '../game/moves.js';
import { Cape } from './cape.js';
import { rng, angDelta } from '../core/util.js';

/* where it stands on its jump-in: open grass on the west meadow south of the west road, falling under two metres in
   forty, 140 m from the road and 160 m or more from any pack's round, site or house; it faces east, and the player
   stands `DUEL.off` metres east of it, the morning sun behind them */
export const DUEL = { x: -344, z: 276, yaw: -Math.PI / 2, off: 15 };

const slow = (keys, wind, extra, k = 1) => keys.map((q) => { const c = q.slice(); c[0] = (q[0] <= wind ? q[0] * (wind + extra) / wind : q[0] + extra) * k; return c; });
const at = (t, q) => [t, ...q.slice(1)];
const L1 = MOVES.light1.keys, L2 = MOVES.light2.keys, L3 = MOVES.light3.keys, TH = MOVES.thrust.keys, RP = MOVES.riposte.keys;
const NEVER = [9, 9];

/* One hand, behind the guard. `link`: when the next blow of a chain begins, cutting this one's rest short. `range`: how
   near its mark must be for the mind to begin it */
const CUT = { name: 'du_cut', keys: slow(L1, 0.12, 0.34), dur: 1.0, hit: [0.51, 0.65], link: 0.72, dmg: 1.0, post: 1.0, lunge: [0.42, 0.62, 1.5], sfx: 'swing_light', stop: 0.05, tell: 0.51, range: 3.0 };
const BACK = { name: 'du_back', keys: slow(L2, 0.11, 0.3), dur: 0.98, hit: [0.46, 0.59], link: 0.66, dmg: 1.0, post: 1.0, lunge: [0.38, 0.56, 1.4], sfx: 'swing_light', stop: 0.05, tell: 0.46, range: 3.0 };
/* the chop: heavy, so `Foe.begin` holds its wind-up to a second and its tell is red. Its rest is the longest */
const CHOP = { name: 'du_chop', keys: slow(L3, 0.17, 0.4), dur: 1.8, hit: [0.65, 0.77], dmg: 1.6, post: 2.0, lunge: [0.56, 0.74, 1.8], sfx: 'swing_heavy', stop: 0.09, tell: 0.65, range: 3.1, big: true, heavy: true };
const THRUST = { name: 'du_thrust', keys: slow(TH, 0.14, 0.38), dur: 1.5, hit: [0.56, 0.72], dmg: 1.3, post: 1.3, lunge: [0.5, 0.7, 4.4], sfx: 'swing_light', stop: 0.07, tell: 0.56, range: 6.2, minRange: 2.6 };
/* the same thrust thrown further, at one who drinks */
const PUNISH = { ...THRUST, name: 'du_punish', lunge: [0.5, 0.72, 5.6], range: 7 };
/* the answer to a blow turned aside by the guard: the quickest thing it has */
const ANSWER = { name: 'du_answer', keys: slow(RP, 0.2, 0.16), dur: 1.05, hit: [0.43, 0.58], link: 0.7, dmg: 1.1, post: 1.0, lunge: [0.34, 0.54, 1.3], sfx: 'swing_light', stop: 0.06, tell: 0.43, range: 3.4 };
/* the feint: the chop's wind-up, begun to fall and taken away to the left hip, where the back cut begins. No hit window,
   no sound of a swing and no light on the edge */
const FEINT = { name: 'du_feint', keys: [at(0, L3[0]), at(0.36, L3[1]), [0.47, 0.27, 1.78, -0.04, 0.04, 0.8, 0.2, -0.1, 0.0, 0.03], at(0.64, L2[0])], dur: 0.64, hit: NEVER, noHit: true, feint: true, range: 3.2 };
/* the slip: two and a half metres straight back, the point brought level at the hip, where the thrust begins */
const SLIP = { name: 'du_slip', keys: [[0, 0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, -0.08, 0.06], [0.2, 0.36, 1.12, 0.0, -0.04, 0.3, -1, -0.3, -0.14, 0.1], at(0.4, TH[0])], dur: 0.4, hit: NEVER, noHit: true, lunge: [0.02, 0.32, -2.6], slip: true };

/* Both hands, under half its health: the two-hander's motions with a longsword, the left hand on the pommel */
const TWO = { two: true, grip: -0.1 };
const MOW = { ...TWO, name: 'du_mow', keys: slow(MOVES.mow.keys, 0.26, 0.2), dur: 1.25, hit: [0.58, 0.76], link: 0.84, dmg: 1.15, post: 1.4, lunge: [0.48, 0.72, 1.7], sfx: 'swing_heavy', stop: 0.07, tell: 0.58, range: 3.3 };
const MOWBACK = { ...TWO, name: 'du_mowback', keys: slow(MOVES.mowback.keys, 0.22, 0.2), dur: 1.22, hit: [0.54, 0.72], link: 0.8, dmg: 1.15, post: 1.4, lunge: [0.44, 0.68, 1.5], sfx: 'swing_heavy', stop: 0.07, tell: 0.54, range: 3.3 };
const CROWN = { ...TWO, name: 'du_crown', keys: slow(MOVES.crown.keys, 0.3, 0.3), dur: 2.1, hit: [0.73, 0.87], dmg: 1.8, post: 2.4, lunge: [0.62, 0.84, 1.9], sfx: 'swing_heavy', stop: 0.11, tell: 0.73, range: 3.3, big: true, heavy: true };
const DRIVE = { ...TWO, name: 'du_drive', keys: slow(TH, 0.14, 0.36), dur: 1.45, hit: [0.54, 0.7], link: 0.84, dmg: 1.4, post: 1.5, lunge: [0.48, 0.68, 4.8], sfx: 'swing_light', stop: 0.08, tell: 0.54, range: 6.6, minRange: 2.6 };
const FEINT2 = { ...TWO, name: 'du_feint2', keys: [at(0, MOVES.mow.keys[0]), at(0.4, MOVES.mow.keys[1]), [0.52, 0.5, 1.32, 0.1, 0.7, 0.3, 0.3, -0.7, 0.0, 0.08], at(0.68, TH[0])], dur: 0.68, hit: NEVER, noHit: true, feint: true, range: 3.4 };
const SLIP2 = { ...SLIP, ...TWO, name: 'du_slip2' };
/* taking the second stance: three steps back, the sword raised in both hands over the head, and brought down before it */
const STANCE = { ...TWO, name: 'du_stance', keys: [[0, 0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0, 0], [0.4, 0.1, 1.78, 0.04, 0, 1, 0.12, 0, -0.1, 0], [0.8, 0.1, 1.78, 0.04, 0, 1, 0.12, 0, -0.1, 0], [1.1, 0.2, 1.0, -0.3, -0.22, 0.86, -0.46, 0, 0, 0.04]], dur: 1.1, hit: NEVER, noHit: true, lunge: [0.04, 0.44, -2.4], slip: true };

/* What it chooses from, close in, by its stance: each a run of blows and the chance of it. `far`: from beyond a cut */
const RUNS = {
  1: { near: [[[CUT, BACK], 3], [[CUT, BACK, CHOP], 3], [[FEINT, BACK], 2], [[FEINT, BACK, CUT], 1], [[CHOP], 1], [[BACK, CUT], 1]], far: [[[THRUST], 3], [[THRUST, BACK], 1]] },
  2: { near: [[[MOW, MOWBACK, CROWN], 3], [[MOW, MOWBACK, MOW, CROWN], 2], [[FEINT2, DRIVE, MOWBACK], 2], [[MOWBACK, MOW, DRIVE], 1], [[CROWN], 1]], far: [[[DRIVE, MOWBACK], 2], [[DRIVE, MOW, CROWN], 2]] },
};
/* `weight`: how many plain sword blows' worth of weight on the guard beats it down; `down`: for how long it then stands
   open, and `back`: how long before the guard is up again; `after`: the guard is down this long after a blow of its own */
export const GUARD = { weight: 1.08, down: 0.8, back: 1.2, after: 0.6, reach: 16, cone: 0.7 };
/* seconds it stands open when its blow is turned (a parry): every other foe's is actors/actor.js, OPEN, 0.8. And how
   much of its footing a turned blow takes: the body's rule is six tenths (two turned blows break anyone's footing);
   this one keeps its feet until the third */
export const TURNED = 1.4, SHAKEN = 0.4;
/* how soon it acts on what it sees you begin (never under the 150 ms of the co-op rules), how near a drinker must be,
   and the chance it slips a blow it sees begun: [a plain one, a held one], by stance */
const SEES = 0.16, DRINK = 6.4, SLIPS = { 1: [0.25, 0.3], 2: [0.45, 0.5] };
/* seconds between its own runs of blows, by stance, and how long it stands spent after a run in the second */
const WAIT = { 1: [1.3, 2.3], 2: [0.5, 1.0] }, SPENT = 1.15;
/* the second stance: at this share of its health, at this pace */
const WOKEN = 26;
const SECOND = { at: 0.5, rate: 1.14, fight: 3.4, keep: 1.0 };
const EDGE = [[0, 0.03, -0.12, 0, 0, -1.1, 0.075], [0, -0.03, -0.12, 0, 0, -1.1, 0.075]];

/* a long dark coat over mail, a steel helm with a bar down the nose over a mail hood, steel on the shoulders, arms and
   shins, and a cloak the colour of old blood: the tallest person in the vale but the Warden */
const LOOK = { skin: 0xb48c6c, hair: 0x1a1512, hairStyle: 'short', tunic: 0x23262b, armour: 0x565b62, surcoat: 0x1a1d24, sleeve: 0x1f232a, trousers: 0x1c1c20, boots: 0x15120f, leather: 0x15120f, trim: 0xb39a5c, pauldron: 0x8a8f97, bracer: 0x767b83, gauntlet: 0x767b83, greaves: 0x767b83, greavesTrim: 0x8a8f97, helm: 'nasal', helmC: 0x8a8f97, helmTrim: 0x34363c, hood: 0x2e3238, limb: 1.03 };
const CLOAK = { color: 0x6a1a17, trim: 0x2a0b0a, length: 1.2, width: 0.26 };

/* its row in KINDS. `sight`: it lets you look at it, and comes when you are within twelve metres or have struck it.
   `leash`: it has no post to keep, and a fight that drifts across the meadow is not one it walks away from to mend */
export const DUELIST = {
  hp: 220, power: 13, posture: 80, armor: 0.16, poise: 1, scale: 1.12, height: 2.0, radius: 0.38, mass: 1.2, walk: 1.5, run: 5.8, fight: 2.6, hurry: 5.8, turn: 9, sight: 12, leash: 300, keep: 1.3, gap: [1, 1],
  moves: [CUT, BACK, CHOP, THRUST, ANSWER, MOW, MOWBACK, CROWN, DRIVE], gold: [28, 40], loot: [['draught', 1]], idle: 'stand', name: 'The Duelist', mind,
};
/* the row that makes it (actors/foes.js, `table`) */
export const duelistRow = () => ({ id: 'duelist:0', kind: 'duelist', x: DUEL.x, z: DUEL.z, yaw: DUEL.yaw, look: LOOK, weapon: 'longsword' });

const weighted = (R, list) => { let n = 0; for (const q of list) n += q[1]; let u = R() * n; for (const q of list) { u -= q[1]; if (u < 0) return q[0]; } return list[0][0]; };
let heard = false;

/* called once by a Foe whose kind has a mind, as it is made: `targetOf` is the one way a foe finds its mark */
function mind(e, targetOf) {
  const m = e.dm = { phase: 1, wait: 1, seq: [], n: 0, busy: false, guardT: -9, spentT: -9, owe: 0, seen: -1, drank: -1, post0: 0, k0: e.k };
  e.k = { ...e.k }; e.edge = EDGE;
  const cape = e.cape = new Cape(e.rig, CLOAK); cape.mesh.visible = false; G.scene.add(cape.mesh);
  const R = (what) => rng('du:' + e.id + ':' + what + ':' + (m.n++));
  const start = (mv, tg) => {
    if (!e.token()) return false;
    const a = e.begin(mv, tg, e.dist(tg));
    if (mv.slip) a.lungeK = 1;
    return true;
  };
  const first = () => { e.sight = m.k0.sight; m.phase = 1; e.rate = 1; e.k.fight = m.k0.fight; e.keep = m.k0.keep * e.scale; if (e.anim.item) e.anim.item.userData.great = false; m.seq.length = 0; m.busy = false; m.wait = 1; m.owe = 0; m.guardT = m.spentT = -9; };
  const second = () => { m.phase = 2; e.rate = SECOND.rate; e.k.fight = SECOND.fight; e.keep = SECOND.keep * e.scale; if (e.anim.item) e.anim.item.userData.great = true; m.seq = [STANCE]; m.owe = 0; say('swing_heavy', e.pos, 0.8); };

  /* before the body's own turn: what it does next, if it is free to choose */
  const think = (dt) => {
    e.cool = 9; m.post0 = e.post; e.hpShown = -99; /* its health is shown across the foot of the screen, not over its head as well */
    if (e.dead) return;
    const tg = targetOf(e);
    if (e.ai !== 'fight' || !tg) { if ((m.phase === 2 || e.sight !== m.k0.sight) && e.ai === 'idle' && e.hp >= e.hpMax) first(); m.seq.length = 0; m.busy = false; return; }
    /* its name and its health across the foot of the screen, as the keeper's are, while it fights */
    if (!G.boss) G.boss = e;
    /* once roused it does not lose sight of its mark at the twelve metres it waited at */
    e.sight = WOKEN;
    m.wait -= dt;
    if (e.mode !== 'move') { m.seq.length = 0; m.busy = false; m.owe = 0; return; }
    const a = e.act, d = e.dist(tg);
    /* a run of blows: the next begins at this one's `link`, or when this one is over */
    if (a) {
      if (m.seq.length && a.def.link && a.t >= a.def.link) { const mv = m.seq.shift(); e.release(); if (!start(mv, tg)) m.seq.length = 0; }
      return;
    }
    if (m.seq.length) { const mv = m.seq.shift(); if (!start(mv, tg)) m.seq.length = 0; else m.busy = true; return; }
    if (m.busy) { m.busy = false; const w = WAIT[m.phase]; m.wait = R('wait').range(w[0], w[1]); m.guardT = G.t + GUARD.after; if (m.phase === 2) { m.spentT = G.t + SPENT; m.wait += SPENT; } }
    if (m.phase === 1 && e.hp < e.hpMax * SECOND.at) { second(); return; }
    if (Math.abs(angDelta(e.yaw, e.yawTo(tg))) > 0.6) return;
    const two = m.phase === 2, pa = tg.act, spent = G.t < m.spentT;
    /* a flask drunk within its lunge */
    if (pa && pa.def === MOVES.drink && pa.n !== m.drank && pa.t >= SEES && d < DRINK && !spent) { m.drank = pa.n; m.seq = [two ? { ...DRIVE, lunge: PUNISH.lunge } : PUNISH]; return; }
    /* the answer owed to a blow its guard turned aside */
    if (m.owe && G.t >= m.owe) { m.owe = 0; if (d < ANSWER.range + 0.6) { m.seq = R('answer').chance(0.35) ? [ANSWER, BACK] : [ANSWER]; return; } }
    /* a blow it sees you begin, close enough to reach it: it may slip back out of it and come in again */
    if (pa && !pa.def.noHit && pa.n !== m.seen && pa.t >= SEES && d < 3.6 && !spent && G.t > m.guardT) {
      m.seen = pa.n;
      if (R('slip').chance(SLIPS[m.phase][pa.def.hold ? 1 : 0])) { m.seq = two ? [SLIP2, DRIVE] : [SLIP, THRUST]; return; }
    }
    /* and its own turn */
    if (m.wait > 0) return;
    const runs = RUNS[m.phase], reach = d - tg.radius;
    if (reach <= CUT.range) m.seq = weighted(R('run'), runs.near).slice();
    else if (reach <= (two ? DRIVE : THRUST).range && d >= THRUST.minRange) m.seq = weighted(R('far'), runs.far).slice();
  };
  /* it stands with the sword out, waiting: nobody meets it with the blade at its hip */
  const draw = e.anim.update.bind(e.anim); e.anim.update = (dt, s) => { if (!e.dead) s.armed = true; draw(dt, s); };
  /* its blow turned: open for longer than anything else is, and its footing shaken by less. The body's own rule is
     run with the difference taken off first, so that what it adds and what it then asks come out at `SHAKEN` */
  const parried = e.onParried.bind(e), hurt = e.onHurt.bind(e);
  e.onParried = (by) => {
    e.post -= e.postMax * (0.6 - SHAKEN); parried(by); e.post = Math.max(0, e.post);
    m.seq.length = 0; m.busy = false; m.owe = 0; m.post0 = e.post; m.guardT = G.t + TURNED + 0.3; m.wait = Math.max(m.wait, TURNED + R('turned').range(0.5, 1.1));
    if (e.mode === 'hurt') { e.mt = TURNED; e.openT = e.reelT = G.t + TURNED; }
  };
  /* a blow that lands while it stands open or beaten down does not bring it back to itself any sooner */
  e.onHurt = (from, def, kx, kz) => { const left = e.mode === 'hurt' ? e.mt : 0; hurt(from, def, kx, kz); if (e.mode === 'hurt') e.mt = Math.max(e.mt, left); };
  const update = e.update.bind(e), pose = e.pose.bind(e), reset = e.reset.bind(e), dispose = e.dispose.bind(e);
  e.update = (dt) => { think(dt); update(dt); cape.mesh.visible = e.rig.root.visible; };
  /* after the body has moved and before it is drawn: the guard, which is what a blow this frame will meet */
  e.pose = (dt, tg) => {
    e.block = m.phase === 1 && !e.dead && e.ai === 'fight' && !e.act && e.mode === 'move' && G.t > m.guardT && !!tg && e.dist(tg) < GUARD.reach && Math.abs(angDelta(e.yaw, e.yawTo(tg))) < GUARD.cone;
    pose(dt, tg); cape.floor = e.pos.y - e.sink; if (cape.mesh.visible) cape.update(dt, G.t);
  };
  e.reset = () => { reset(); first(); };
  e.dispose = () => { dispose(); cape.mesh.parent?.remove(cape.mesh); cape.mesh.geometry.dispose(); };
  if (!heard) { heard = true; listen(); }
}

/* what the fight's own events do to one with this mind. Listened for once, for whichever of them there is */
function listen() {
  /* a blow its guard met. The body's rule has added the blow's weight to its footing (game/combat.js): a plain blow's
     is given back, and the blow is answered; a weighty one's stays, and beats the guard down */
  G.on('blocked', (tgt, att) => {
    const m = tgt.dm; if (!m || tgt.dead) return;
    if (tgt.mode === 'stagger') { m.post0 = 0; return; }
    if ((tgt.post - m.post0) / 13 < GUARD.weight) {
      tgt.post = m.post0; say('parry', tgt.pos, 0.5);
      if (att && att.act && !att.act.def.noHit && tgt.dist(att) < ANSWER.range + 1) m.owe = G.t + 0.06;
      return;
    }
    m.post0 = tgt.post; m.seq.length = 0; m.owe = 0; m.guardT = G.t + GUARD.back;
    tgt.mode = 'hurt'; tgt.mt = GUARD.down; tgt.reelT = G.t + GUARD.down; tgt.block = false; say('stagger', tgt.pos, 0.6);
  });
  /* a blow that landed on it: only one with weight shakes its footing */
  G.on('hit', (att, tgt, dmg, def) => {
    const m = tgt.dm; if (!m) return;
    if (def && (def.big || def.crit)) m.post0 = tgt.post; else if (tgt.mode !== 'stagger') tgt.post = Math.min(tgt.post, m.post0);
  });
}
