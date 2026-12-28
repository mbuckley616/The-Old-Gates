/* global THREE */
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
// Since Session 3650 (Michael, 26 Dec 2026: "They should do a deep bow a second or two after detecting you. If you hit them
// during this bow, it should be an automatic parry and retaliation from them ... They should also be able to dodge or
// block some attacks from the player."):
//  - THE BOW. Every fight begins with one, once: it sees you, stops and squares up, and bows (`BOW`). It is finished
//    whether you stay or walk off, and it does nothing to you before the end of it. Whatever strikes it from the moment
//    it has seen you to the end of the bow is turned aside, from any side and by any hand (`e.meets`, asked by `strike`):
//    a swing is thrown back as a parry of yours throws an enemy's, and it answers (`TURN`, then `RETORT`, which comes to
//    you wherever you stood). One it had not seen still lands its first blow. The slow part of the duel's music is held
//    until the bow is over (`e.bowing`; game/war.js).
//  - IT READS YOU (`READ`). It counts the same button pressed again: from the second quick blow running the blade comes
//    up for the next, out of the beginning of a blow of its own if need be, and in either stance; from the second held
//    blow running it is likely to give ground. Change the button and the count is gone. A held blow always beats a guard
//    down. While it is open (its own blow has just missed, it is spent, it has been turned) it does neither.
//
// How it sits in the game: its row in KINDS (actors/foes.js) carries `mind`, and a Foe with a mind calls it once as it
// is made. Everything else is here: the mind keeps the body's own clock for choosing a blow stopped (`cool`), so the
// body walks, circles and turns as any foe does and never chooses; the mind begins every blow, through `Foe.begin`.
// It stood nowhere in the world but on its jump-in (`duelist`), behind the flag of the same name, until Session 3423.
// His words on its card (23 Dec 2026): "Fight is fair, the duelist should not be it's name though. It could be 'Duelist'
// and be repeated in different areas as a semi rare encounter. It shouldn't be a one and done enemy." So a Duelist is a
// kind, met now and then: `DUELS` are the places one may wait at, `waits` the day's roll for a place, `duelRows` the rows
// the table makes them from, `vary` what makes each place's a swordsman of its own, and `Duels` what lets the day's in
// and yesterday's go when midnight passes with the game running. Every number is a first guess.
import { G, say } from '../game/ctx.js';
import { MOVES } from '../game/moves.js';
import { Cape } from './cape.js';
import { pressed, answered, sated, isOpen } from './clearing.js';
import { rng, angDelta, damp, dampAngle, sat } from '../core/util.js';
import { S } from '../game/state.js';
import { LOOT, foundAs } from '../game/loot.js';
import { tierAt } from '../world/layout.js';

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

/* The bow (seconds): how long it looks at you first, the going down, the staying there, the coming up, and the eyes, which
   come up to you over the last `eyes` of that and not before */
export const BOW = { see: [1.0, 1.6], down: 0.75, hold: 0.6, up: 0.85, eyes: 0.4 };
const BOWED = BOW.down + BOW.hold + BOW.up;
/* struck in it: the blade swept up from the side across whatever came, and then the answer. One whose swing was turned
   has their feet again 0.83 to 0.95 s after it (`onParried`, actors/actor.js); the answer lands 1.3 s after it, told all
   the way from the shoulder, so it can be rolled, guarded or turned */
const TURN = { name: 'du_turn', keys: [[0, 0.5, 0.86, -0.02, 0.6, -0.5, 0.3, -0.3, 0.3, 0.06], [0.1, 0.2, 1.3, -0.5, -0.5, 0.75, -0.4, 0.25, 0.06, 0.04], [0.26, -0.1, 1.5, -0.42, -0.85, 0.5, -0.1, 0.5, -0.04, 0.03], [0.46, 0.2, 1.3, -0.3, -0.2, 0.9, -0.2, 0.1, 0, 0.04]], dur: 0.46, hit: NEVER, noHit: true, turn: true };
const RETORT = { name: 'du_retort', keys: slow(L1, 0.12, 0.56), dur: 1.35, hit: [0.75, 0.9], link: 0.96, dmg: 1.5, post: 1.6, lunge: [0.4, 0.74, 4.6], sfx: 'swing_light', stop: 0.09, tell: 0.75, range: 6.2, from: 4.4, own: true };
/* what it reads (seconds): the same button again within `keep` of the last is one more of it; `up`: how long the blade
   stays up for the next; `late`: a blow of its own nearer to landing than this is not broken off; `held`: the chance it
   gives ground before a held blow that follows a held blow; `off`: how long a swing it was ready for leaves its owner
   without a hand to use: its answer lands 0.49 s after, so there are two tenths and more to roll or guard in */
export const READ = { keep: 2, from: 2, up: 0.7, late: 0.22, held: 0.8, off: 0.3 };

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
  /* against one who only clicks (PRESSED, actors/clearing.js; Session 3596): it had none of this, and every heavy blow stopped it */
  parked: { within: 2.4, swung: 1.6, secs: 9, cools: 1, knocks: 3, knock: 0.6, keeps: 0.4, earned: 1, missed: 0.8, steady: 5, trade: 2 },
  moves: [CUT, BACK, CHOP, THRUST, ANSWER, MOW, MOWBACK, CROWN, DRIVE], gold: [28, 40], loot: [['draught', 1]], idle: 'stand', name: 'Duelist', mind,
};
/* the row that makes the one on the jump-in `duelist` (actors/foes.js, `table`): the first of them, as it was */
export const duelistRow = () => ({ id: 'duelist:0', kind: 'duelist', x: DUEL.x, z: DUEL.z, yaw: DUEL.yaw, look: LOOK, weapon: 'longsword' });

/* ---- Duelists in the world (Session 3423).
   Where one may wait, by region: nine places, each but the last of the vale's open level ground beside a way people take or on a shore, 20 to
   40 m off a road so that a traveller may pass it by (it comes at twelve metres), none on a road the measured fighter
   walks (the crypt road, the north road, the east road), none within 90 m of a pack's round, 60 m of a jump-in that was
   there before, or anything built, and no two within 400 m of each other, so that two are never in sight. Each faces
   the way one would come at it (`yaw`). A place's id is what the world remembers it by, never where it is.
     the vale (tier 1)     wayside     south of the west road, on the meadow before the western hills
                           farmroad    open ground south of the farm road, between the farm and the hamlet
                           northshore  the bay's north shore, west of the tall ruin
                           southshore  the bay's south shore, north of the barrow
                           tiltyard    in the old lists, the last of the bouts held there (world/fieldkeep.js; Session 3925; his note, 28 Dec 2026)
     the Deepwood (2, 3)   fields      beside the road where it climbs from the farmland to the scarp
                           passfoot    beside the road in from the pass
                           brook       on the brook's bank in the southern fields
                           upland      a clearing in the close wood west of the broad water: the one place of tier 3 */
/* what a place adds to the row of the one who waits there, by the place's id: the place's own file lays it here */
export const SEATS = {};
export const DUELS = {
  vale: [
    { id: 'wayside', x: -340, z: 164, yaw: 0 },
    { id: 'farmroad', x: 176, z: 320, yaw: 0 },
    { id: 'northshore', x: 658, z: 178, yaw: 0 },
    { id: 'southshore', x: 584, z: 572, yaw: Math.PI },
    { id: 'tiltyard', x: -414.4, z: 219.5, yaw: 0 },   /* 82 m from the wayside's, so never both on a day (`apart`) */
  ],
  deepwood: [
    { id: 'fields', x: 104, z: 128, yaw: -0.8 },
    { id: 'passfoot', x: 596, z: 380, yaw: Math.PI },
    { id: 'brook', x: 332, z: 740, yaw: -Math.PI / 2 },
    { id: 'upland', x: -532, z: -268, yaw: Math.PI },
  ],
  /* the Gilded Coast (3, 4; Session 3755): by the King's road on the High Down, at the scarp's foot where the road comes
     down, and by the road to Portclare */
  coast: [
    { id: 'highdown', x: -930, z: -258, yaw: 0 },
    { id: 'scarpfoot', x: -372, z: -578, yaw: Math.PI },
    { id: 'portroad', x: 398, z: 452, yaw: Math.PI / 2 },
  ],
};
/* `odds`: the chance that one waits at a place on a day. With nine places that is two or three in the whole world on
   a day, one in the region you are in, and for one who wanders past a place or two a day a meeting every few days.
   Nobody waits on the first day: a new character's first morning, and the day every jump-in opens on, are as they were.
   `far`: how far off the player must be for one to arrive or leave unseen when the day turns.
   `tier`: what the tier of its place does to its health and its blows (the vale's is the fight Michael called fair).
   `purse`: its gold at tier 1, and what each tier over that adds.
   `apart`: two places nearer than this never both hold one on a day (the bay's two shores face each other over open
   water): the one listed later gives way */
export const DUELING = { odds: 0.3, far: 150, apart: 420, tier: { 1: [1, 1], 2: [1.3, 1.2], 3: [1.6, 1.4] }, purse: [28, 40], more: 22 };
/* whether one waits at a place on a day: one roll, keyed by the place and the day, the same for everyone who asks */
const WHERE = {}; for (const r in DUELS) DUELS[r].forEach((q, i) => { WHERE[q.id] = { r, q, i }; });
const rolled = (place, day) => day > 1 && rng('duel:' + place + ':' + day).chance(DUELING.odds);
export function waits(place, day) {
  if (!rolled(place, day)) return false;
  const w = WHERE[place]; if (!w) return true;
  for (const b of DUELS[w.r]) { if (b === w.q) break; if (Math.hypot(b.x - w.q.x, b.z - w.q.z) < DUELING.apart && waits(b.id, day)) return false; }
  return true;
}
/* the first day from `from` on which one waits at a place, and `ok(day)` holds (a jump-in asks for a clear morning) */
export function duelDay(place, ok = () => true, from = 2) { for (let d = from; d < from + 400; d++) if (waits(place, d) && ok(d)) return d; return from; }

/* What makes the Duelist of a place its own, off a stream keyed by the place: the same one waits at the same place
   whatever the day. Build (height and breadth), coat, cloak and helm, the side it opens from and circles toward
   (`lead`: the people's rig holds a sword in the right hand only, so a left-hander is one who cuts backhand first), and
   one or two habits, each a heavier weight on blows it already has:
     feints   the false chop comes more than twice as often        chops    the held blow under the red light does
     chains   it prefers its longer runs                           slips    it steps out of a blow and thrusts more often
     answers  a second cut follows its answer two times in three, not one
   No habit changes a wind-up, a reach or the rest between runs: every blow is read as the first one's is */
const COATS = [
  { tunic: 0x23262b, surcoat: 0x1a1d24, sleeve: 0x1f232a, hood: 0x2e3238, cloak: 0x6a1a17, trim: 0x2a0b0a },   /* the first: dark coat, cloak of old blood */
  { tunic: 0x3a3022, surcoat: 0x5a4628, sleeve: 0x3a3022, hood: 0x4a4030, cloak: 0x24502c, trim: 0x10200f },   /* brown coat, forest green */
  { tunic: 0x1c2638, surcoat: 0x2a3c66, sleeve: 0x1c2638, hood: 0x2a3448, cloak: 0xa09886, trim: 0x5a5244 },   /* blue coat, undyed wool */
  { tunic: 0x30181c, surcoat: 0x5c1c28, sleeve: 0x30181c, hood: 0x3a2428, cloak: 0x1c1c22, trim: 0x8a6c2e },   /* wine coat, black cloak hemmed in brass */
  { tunic: 0x3c3d36, surcoat: 0x6a6a5c, sleeve: 0x3c3d36, hood: 0x4a4a40, cloak: 0x9a6e1e, trim: 0x3a2a0c },   /* grey coat, ochre */
  { tunic: 0x20201e, surcoat: 0x18181a, sleeve: 0x20201e, hood: 0x26262a, cloak: 0x2c4a7a, trim: 0x0f1826 },   /* black coat, river blue */
];
const HEADS = [{ helm: 'nasal' }, { helm: 'kettle' }, { helm: 'nasal', hood: 0 }, { helm: null }, { helm: 'kettle', hood: 0 }];
const SKINS = [0xb48c6c, 0xc9a07a, 0x8f6a4c, 0xd2ae8c], HAIRS = [0x1a1512, 0x4a3420, 0x7a7468, 0x6a3a1c];
const HABITS = ['feints', 'chops', 'chains', 'slips', 'answers'];
export function vary(place) {
  /* the coats are dealt round the places in their order, so that no two of a region wear the same; the rest is rolled */
  const R = rng('duelist:' + place), w = WHERE[place], rolledCoat = R.pick(COATS), coat = w ? COATS[(w.i + (w.r === 'vale' ? 0 : 2)) % COATS.length] : rolledCoat, head = R.pick(HEADS), habits = [R.pick(HABITS)];
  const second = R.pick(HABITS); if (R.chance(0.6) && second !== habits[0]) habits.push(second);
  const look = { ...LOOK, tunic: coat.tunic, surcoat: coat.surcoat, sleeve: coat.sleeve, hood: coat.hood, ...head, skin: R.pick(SKINS), hair: R.pick(HAIRS), beard: R.chance(0.4), bulk: +R.range(0.94, 1.12).toFixed(2), shoulders: +R.range(0.97, 1.08).toFixed(2) };
  if (!look.hood) delete look.hood; if (!look.helm) delete look.helm;
  return { place, look, cloak: { ...CLOAK, color: coat.cloak, trim: coat.trim, length: +R.range(1.0, 1.25).toFixed(2) }, scale: +(DUELIST.scale * R.range(0.95, 1.05)).toFixed(3), lead: R.chance(0.4) ? -1 : 1, habits };
}
/* the rows of those who wait in a region on a day (actors/foes.js, `table`). An id is the place and the day
   (`duel:<place>:<day>`), and each is `unique`: one that falls is written into the world's row by that id as every
   unique foe is (`S.w.dead`), so it is gone for that day and whoever a later day's roll brings is another */
export function duelRows(region, day) {
  const T = [];
  for (const q of DUELS[region] || []) {
    if (!waits(q.id, day)) continue;
    const v = vary(q.id), k = DUELING.tier[Math.min(3, tierAt(region, q.x, q.z))];
    T.push({ id: 'duel:' + q.id + ':' + day, kind: 'duelist', zone: region, x: q.x, z: q.z, yaw: q.yaw, look: v.look, weapon: 'longsword', unique: true, scale: v.scale, hp: Math.round(DUELIST.hp * k[0]), power: +(DUELIST.power * k[1]).toFixed(1), vary: v, ...(SEATS[q.id] || {}) });
  }
  return T;
}
/* what one carries: a purse by the tier of where it stands, a draught, and one piece of gear from the list a chest of
   that tier draws on (game/loot.js, `LOOT.pools`), chosen off a stream keyed by its id: existing things, and nothing
   that reads the character. The piece is sure: it is the hardest fight of its tier that is not a boss */
function carries(e) {
  const t = Math.min(3, Math.max(1, e.tier || 1)), R = rng('duel-loot:' + e.id), pool = LOOT.pools[t];
  let w = 0; for (const q of pool) w += q[1]; let u = R() * w, piece = pool[0][0]; for (const q of pool) { u -= q[1]; if (u < 0) { piece = q[0]; break; } }
  const add = DUELING.more * (t - 1);
  return { gold: [DUELING.purse[0] + add, DUELING.purse[1] + add], loot: [['draught', 1], [foundAs(piece, e.id, 2.5) /* (Session 3950) */, 1]] };
}
/* When midnight passes with the game running, the table is not made again by itself. Yesterday's go and today's come,
   each only while the player is `DUELING.far` off and the one going is not in a fight: nobody is seen to arrive or to
   vanish, and a duel begun before midnight is fought out. `spawn` is `spawnFoes`, handed in by the frame (main.js), as
   the shrine's night is. A rest, a death or a crossing makes the table again and needs none of this */
export const Duels = {
  day: null, region: null, stale: false, t: 0,
  update(dt, spawn) {
    const p = G.player;
    if (!G.started || !p || !DUELS[G.region]) { this.day = null; return; }
    if (this.day === null || this.region !== G.region) { this.day = S.w.day; this.region = G.region; this.stale = false; return; }
    if (S.w.day !== this.day) { this.day = S.w.day; this.stale = true; this.t = 0; }
    if (!this.stale) return;
    this.t -= dt; if (this.t > 0) return; this.t = 1;
    const far = (x, z, zone) => zone !== G.zone || Math.hypot(p.pos.x - x, p.pos.z - z) > DUELING.far, end = ':' + this.day;
    let left = false;
    for (let i = G.foes.length - 1; i >= 0; i--) {
      const f = G.foes[i]; if (!String(f.id).startsWith('duel:') || String(f.id).endsWith(end)) continue;
      if (!(f.dead || f.ai === 'idle') || !far(f.pos.x, f.pos.z, f.zone)) { left = true; continue; }
      if (p.target === f) p.target = null;
      if (G.boss === f) G.boss = null;
      f.release(); f.dispose(); G.foes.splice(i, 1); const k = G.actors.indexOf(f); if (k >= 0) G.actors.splice(k, 1);
    }
    const want = duelRows(G.region, this.day).filter((o) => !S.w.dead[o.id] && !G.foes.some((f) => f.id === o.id));
    if (want.length) { if (want.every((o) => far(o.x, o.z, o.zone))) spawn(true); else left = true; }
    this.stale = left;
  },
};

const weighted = (R, list) => { let n = 0; for (const q of list) n += q[1]; let u = R() * n; for (const q of list) { u -= q[1]; if (u < 0) return q[0]; } return list[0][0]; };
let heard = false;
const _at = new THREE.Vector3();

/* a place's habits laid over the runs it chooses from */
const HAS = (run, ...mv) => run.some((q) => mv.includes(q));
function runsOf(v) {
  const hb = v ? v.habits : [], swap = new Map([[CUT, BACK], [BACK, CUT], [MOW, MOWBACK], [MOWBACK, MOW]]);
  const weigh = ([run, w]) => {
    if (hb.includes('feints') && HAS(run, FEINT, FEINT2)) w *= 2.4;
    if (hb.includes('chops') && HAS(run, CHOP, CROWN)) w *= 2.2;
    if (hb.includes('chains') && run.length >= 3) w *= 2;
    return [v && v.lead < 0 ? run.map((q) => swap.get(q) || q) : run, w];
  };
  const o = {}; for (const ph in RUNS) o[ph] = { near: RUNS[ph].near.map(weigh), far: RUNS[ph].far.map(weigh) };
  return o;
}
/* called once by a Foe whose kind has a mind, as it is made: `targetOf` is the one way a foe finds its mark, and `o` the
   row it is made from, whose `vary` is what its place makes of it (none: the first one, on its jump-in) */
function mind(e, targetOf, o) {
  const v = (o && o.vary) || null, RUN = runsOf(v), slipK = v && v.habits.includes('slips') ? 1.6 : 1, twice = v && v.habits.includes('answers') ? 0.66 : 0.35;
  const m = e.dm = { phase: 1, wait: 1, seq: [], n: 0, busy: false, bow: null, bowed: false, still: -9, retort: 0, kind: '', run: 0, runT: -9, upT: -9, read: -1, guardT: -9, spentT: -9, owe: 0, seen: -1, drank: -1, post0: 0, k0: e.k };
  e.k = { ...e.k, ...carries(e) }; e.edge = EDGE; if (v) e.strafe = v.lead; e.vary = v;
  const cape = e.cape = new Cape(e.rig, v ? v.cloak : CLOAK); cape.mesh.visible = false; G.scene.add(cape.mesh);
  const R = (what) => rng('du:' + e.id + ':' + what + ':' + (m.n++));
  const start = (mv, tg) => {
    if (!e.token()) return false;
    const a = e.begin(mv, tg, e.dist(tg));
    if (mv.slip) a.lungeK = 1;
    return true;
  };
  const first = () => { e.sight = m.k0.sight; m.phase = 1; e.rate = 1; e.k.fight = m.k0.fight; e.keep = m.k0.keep * e.scale; if (e.anim.item) e.anim.item.userData.great = false; m.seq.length = 0; m.busy = false; m.wait = 1; m.owe = 0; m.guardT = m.spentT = m.upT = -9; m.run = 0; m.retort = 0; };
  const second = () => { m.phase = 2; e.rate = SECOND.rate; e.k.fight = SECOND.fight; e.keep = SECOND.keep * e.scale; if (e.anim.item) e.anim.item.userData.great = true; m.seq = [STANCE]; m.owe = 0; say('swing_heavy', e.pos, 0.8); };

  /* before the body's own turn: what it does next, if it is free to choose */
  const think = (dt) => {
    e.cool = 9; m.post0 = e.post; e.hpShown = -99; /* its health is shown across the foot of the screen, not over its head as well */
    if (e.dead) return;
    const tg = targetOf(e);
    if (e.ai === 'idle' && !m.bow) m.bowed = false;   /* the fight is over: the next begins with a bow again */
    if (e.ai !== 'fight' || !tg) { if ((m.phase === 2 || e.sight !== m.k0.sight) && e.ai === 'idle' && e.hp >= e.hpMax) first(); m.seq.length = 0; m.busy = false; m.retort = 0; return; }
    /* its name and its health across the foot of the screen, as the keeper's are, while it fights */
    if (!G.boss) G.boss = e;
    /* once roused it does not lose sight of its mark at the twelve metres it waited at */
    e.sight = WOKEN;
    if (!m.bowed) { m.bowed = true; m.bow = { t: 0, see: R('bow').range(BOW.see[0], BOW.see[1]) }; e.release(); }
    if (m.bow) return;
    m.wait -= dt; reads(tg);
    if (e.mode !== 'move') { m.seq.length = 0; m.busy = false; m.owe = 0; return; }
    const a = e.act, d = e.dist(tg);
    /* a run of blows: the next begins at this one's `link`, or when this one is over */
    if (a) {
      if (m.seq.length && a.def.link && a.t >= a.def.link) { const mv = m.seq.shift(); e.release(); if (!start(mv, tg)) m.seq.length = 0; }
      return;
    }
    /* the answer to being struck as it bowed: it comes to you for it, and it is not put off by anything but its own fall */
    if (m.retort) { m.seq.length = 0; e.hurryT = G.t; if (G.t - m.retort > 9) m.retort = 0; else if (d <= RETORT.from && Math.abs(angDelta(e.yaw, e.yawTo(tg))) < 0.5 && start(RETORT, tg)) { m.retort = 0; m.busy = true; } return; }
    if (m.seq.length) { const mv = m.seq.shift(); if (!start(mv, tg)) m.seq.length = 0; else m.busy = true; return; }
    if (m.busy) { m.busy = false; const w = WAIT[m.phase]; m.wait = R('wait').range(w[0], w[1]); m.guardT = G.t + GUARD.after; if (m.phase === 2) { m.spentT = G.t + SPENT; m.wait += SPENT; } }
    if (m.phase === 1 && e.hp < e.hpMax * SECOND.at) { second(); return; }
    if (Math.abs(angDelta(e.yaw, e.yawTo(tg))) > 0.6) return;
    const two = m.phase === 2, pa = tg.act, spent = G.t < m.spentT;
    /* a flask drunk within its lunge */
    if (pa && pa.def === MOVES.drink && pa.n !== m.drank && pa.t >= SEES && d < DRINK && !spent) { m.drank = pa.n; m.seq = [two ? { ...DRIVE, lunge: PUNISH.lunge } : PUNISH]; return; }
    /* the answer owed to a blow its guard turned aside */
    if (m.owe && G.t >= m.owe) { m.owe = 0; if (d < ANSWER.range + 0.6) { m.seq = R('answer').chance(twice) ? [ANSWER, BACK] : [ANSWER]; return; } }
    /* a blow it sees you begin, close enough to reach it: it may slip back out of it and come in again */
    if (pa && !pa.def.noHit && pa.n !== m.seen && pa.t >= SEES && d < 3.6 && !spent && !isOpen(e) && (G.t > m.guardT || (pa.def.hold && m.run >= READ.from))) {
      m.seen = pa.n;
      if (R('slip').chance(pa.def.hold && m.run >= READ.from ? READ.held : Math.min(0.8, SLIPS[m.phase][pa.def.hold ? 1 : 0] * slipK))) { m.seq = two ? [SLIP2, DRIVE] : [SLIP, THRUST]; return; }
    }
    if (G.t < m.upT && m.run >= READ.from) return;   /* its blade is up for the blow it expects, and it waits for it */
    /* and its own turn */
    if (m.wait > 0 && !(pressed(e, e.k.parked) && !spent)) return;   /* struck again and again, it waits no longer (PRESSED, actors/clearing.js; Session 3596) */
    answered(e); const runs = RUN[m.phase], reach = d - tg.radius;
    if (reach <= CUT.range) m.seq = weighted(R('run'), runs.near).slice();
    else if (reach <= (two ? DRIVE : THRUST).range && d >= THRUST.minRange) m.seq = weighted(R('far'), runs.far).slice();
  };
  /* what it makes of the blows it sees you begin, whatever it is doing itself: the same button again, and it is ready for
     the next. Not a guess: the blade is up before that one is thrown, for whoever looks */
  const reads = (tg) => {
    const pa = tg.act; if (!pa || pa.def.noHit || !pa.def.hit || pa.n === m.read || pa.t < SEES || e.dist(tg) > 4) return;
    m.read = pa.n; const kind = pa.def.hold ? 'held' : 'quick';
    m.run = kind === m.kind && G.t - m.runT < READ.keep ? m.run + 1 : 1; m.kind = kind; m.runT = G.t;
    if (isOpen(e) || G.t < m.spentT || e.mode !== 'move') { m.run = 0; return; }   /* what you do to it while it is open is yours, and teaches it nothing */
    if (kind !== 'quick' || m.run < READ.from) return;
    const a = e.act; if (a && (a.def.own || a.def.slip || a.def.turn || a.def === ANSWER || a.t > a.def.hit[0] - READ.late)) return;
    if (a) { e.act = null; e.release(); m.seq.length = 0; m.busy = false; m.wait = Math.max(m.wait, 0.5); }
    m.upT = G.t + READ.up; m.guardT = Math.min(m.guardT, G.t);
  };
  /* the bow. While it lasts the body's own turn is not taken (`think` in its row; actors/foes.js), so nothing it would
     do in a fight, coming, circling or turning for home, cuts it short; only being thrown off its feet does */
  Object.defineProperty(e, 'bowing', { get: () => !!m.bow && !e.dead });
  e.k.think = (_, dt, tg) => {
    const b = m.bow; if (!b || e.mode !== 'move') return false;
    e.vel.x = damp(e.vel.x, 0, 7, dt); e.vel.z = damp(e.vel.z, 0, 7, dt); b.t += dt;
    if (b.t < b.see) { if (tg) e.yaw = dampAngle(e.yaw, e.yawTo(tg), 6, dt); return true; }
    if (b.t >= b.see + BOWED) { m.bow = null; m.wait = 0.5; G.emit('bowed', e); }
    return true;
  };
  /* a blow of any kind that would land on it (`strike`, game/combat.js): true, and it is turned aside. `still`: what
     comes in the same breath as the one that was turned, the second blade of a volley, meets the same sweep */
  e.meets = (att) => {
    if (e.dead || e.mode !== 'move' || !(m.bow || G.t < m.still)) return false;
    if (m.bow) {
      m.bow = null; m.still = G.t + 0.4; m.retort = G.t; m.seq.length = 0; m.run = 0; e.yaw = e.yawTo(att);
      e.startMove(TURN); e.release(); e.vel.x = e.vel.z = 0; G.emit('bowed', e, att);
    }
    return true;
  };
  /* bent from the hips, the free hand to the breast, the blade carried out to the side and behind, its point down */
  const bend = () => { const b = m.bow, t = b ? b.t - b.see : -1; if (t <= 0) return 0; const u = t < BOW.down ? t / BOW.down : t < BOW.down + BOW.hold ? 1 : 1 - (t - BOW.down - BOW.hold) / BOW.up, c = sat(u); return c * c * (3 - 2 * c); };
  let bent = 0;
  const bowed = (P) => {
    const k = bent; P.lean += 1.55 * k; P.crouch += 0.05 * k; P.head -= 0.3 * k; P.twist += 0.08 * k;
    P.rw = 1; P.rh.lerp(_at.set(0.68, 0.84, -0.2), k); P.rd.lerp(_at.set(0.86, -0.36, 0.36), k);
    P.lw = k; P.lh.set(0.04, 1.2 - 0.3 * k, -0.2 - 0.2 * k);
  };
  /* it stands with the sword out, waiting: nobody meets it with the blade at its hip */
  const draw = e.anim.update.bind(e.anim); e.anim.update = (dt, s) => {
    if (!e.dead) s.armed = true;
    bent = bend(); if (bent > 0 && s.mode === 'move' && !s.action) { s.gesture = bowed; if (m.bow.t < m.bow.see + BOWED - BOW.eyes) s.look = null; }
    draw(dt, s);
  };
  /* its blow turned: open for longer than anything else is, and its footing shaken by less. The body's own rule is
     run with the difference taken off first, so that what it adds and what it then asks come out at `SHAKEN` */
  const parried = e.onParried.bind(e), hurt = e.onHurt.bind(e);
  e.onParried = (by) => {
    e.post -= e.postMax * (0.6 - SHAKEN); parried(by); e.post = Math.max(0, e.post);
    m.seq.length = 0; m.busy = false; m.owe = 0; m.post0 = e.post; m.guardT = G.t + TURNED + 0.3; m.wait = Math.max(m.wait, TURNED + R('turned').range(0.5, 1.1));
    if (e.mode === 'hurt') { e.mt = TURNED; e.openT = e.reelT = G.t + TURNED; }
  };
  /* a blow that lands while it stands open or beaten down does not bring it back to itself any sooner */
  e.wide = () => G.t < m.spentT && !sated(e);   /* spent after a run, it is open to a blow (actors/clearing.js) */
  e.onHurt = (from, def, kx, kz) => { const left = e.mode === 'hurt' ? e.mt : 0; hurt(from, def, kx, kz); if (e.mode === 'hurt') e.mt = Math.max(e.mt, left); };
  const update = e.update.bind(e), pose = e.pose.bind(e), reset = e.reset.bind(e), dispose = e.dispose.bind(e);
  e.update = (dt) => { think(dt); update(dt); cape.mesh.visible = e.rig.root.visible; };
  /* after the body has moved and before it is drawn: the guard, which is what a blow this frame will meet */
  e.pose = (dt, tg) => {
    e.block = (m.phase === 1 || G.t < m.upT) && !m.bow && G.t >= m.spentT && !isOpen(e) && !e.dead && e.ai === 'fight' && !e.act && e.mode === 'move' && G.t > m.guardT && !!tg && e.dist(tg) < GUARD.reach && Math.abs(angDelta(e.yaw, e.yawTo(tg))) < GUARD.cone;
    pose(dt, tg); cape.floor = e.pos.y - e.sink; cape.bent = damp(cape.bent, bent, bent > cape.bent ? 30 : 4, dt); if (cape.mesh.visible) cape.update(dt, G.t);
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
    if ((tgt.post - m.post0) / 13 < GUARD.weight && !(att && att.act && att.act.def.hold)) {
      /* met by a blade that was up for it (`reads`), the swing is knocked off its line, and the run of them with it */
      if (G.t < m.upT && att && att.act && !att.act.def.noHit && !att.act.def.shot) { const kx = att.pos.x - tgt.pos.x, kz = att.pos.z - tgt.pos.z, l = Math.hypot(kx, kz) || 1; att.act = null; att.mode = 'hurt'; att.mt = READ.off; att.vel.x = kx / l * 2.6; att.vel.z = kz / l * 2.6; if (att.anim.flinch) att.anim.flinch(kx / l, kz / l, 0.8); m.owe = G.t + 0.06; }
      tgt.post = m.post0; m.run = 0; m.upT = -9; say('parry', tgt.pos, 0.5);   /* and it begins to count again */
      if (att && att.act && !att.act.def.noHit && tgt.dist(att) < ANSWER.range + 1) m.owe = G.t + 0.06;
      return;
    }
    m.post0 = tgt.post; m.seq.length = 0; m.owe = 0; m.upT = -9; m.guardT = G.t + GUARD.back;
    tgt.mode = 'hurt'; tgt.mt = GUARD.down; tgt.reelT = G.t + GUARD.down; tgt.block = false; say('stagger', tgt.pos, 0.6);
  });
  /* a blow that landed on it: only one with weight shakes its footing */
  G.on('hit', (att, tgt, dmg, def) => {
    const m = tgt.dm; if (!m) return;
    if (def && (def.big || def.crit)) m.post0 = tgt.post; else if (tgt.mode !== 'stagger') tgt.post = Math.min(tgt.post, m.post0);
  });
}
