/* global THREE */
// The Mimic (a plain draft of a name; Session 3411. Michael, 23 Dec 2026: "More unique enemies, akin in difficulty and
// challenge to the Warden ... interesting attack patterns and challenging combat, with varying degrees of difficulty").
// A gate monster (docs/lore_canon.md, 9a: what a strained gate makes of what it has, a familiar shape built slightly
// wrong), after OG-003's "iron-banded chest with tongue" and OG-018's rows: a bound chest whose rim is gum and bone.
//
// The one thing no other enemy does: IT IS A CHEST UNTIL YOU OPEN IT. Asleep it is drawn as the game's own bound chest
// (world/chests.js, the same two meshes), it is not among the things a blow or a lock-on finds (its zone is ASLEEP: no
// bar, no name, nothing to give it away), and it is offered as "Open the chest". What gives it away is small: its lid
// lifts a finger's width as it breathes, the lid's straps sit a finger off the body's, three pale points show in the
// seam, it stands a hand's width out of the row and a few degrees off square, and now and then it creaks. And an arrow,
// a dart or a blade that comes at it wakes it where it stands, with you out of its reach.
//
// Opened, it BITES AND HOLDS: a third of a second after the lid stirs it has you (a roll in that third is out of it,
// and a raised guard stops it). Held, you are chewed four times in two seconds and thrown down; a roll is
// out of the hold at once and leaves it reeling; swinging at it is out only after nine presses, and earns nothing. Then it fights, five blows and each with its own answer:
//   - the TONGUE: the lid goes right back, the box rears, the tongue coils; it comes straight, four and a half metres.
//     Guard it or turn it; a step to the side is out of it too.
//   - the SLAM: the lid thrown all the way open, a shriek, red at the teeth; it throws itself five metres and its lid
//     comes down. No guard stops it: roll. Its teeth are in the floor for a second after, the long opening.
//   - the CRUSH: it gathers and goes up; a ring on the floor says where it comes down, if warnings are on (`groundMarks`). Step out of the ring (or be in
//     the air when it lands). It sits squashed where it fell.
//   - the SPIT: it rears and swells, and throws up what it has swallowed, three lumps in a fan. Step aside or guard.
//   - the SNAP, close in: a quick bite a stride long. Step back out of it, guard it or turn it.
//     Its other bite close in takes hold, as the one that woke it does: told a little longer, and answered the same.
//   - the BURST, for one who stands on it and only swings (Session 3491): it snaps shut, swells and shakes, and
//     bursts open in a ring. Back off when it clamps shut; caught, you are thrown down and bitten once as you lie.
// SHUT, its iron turns most of a blade, and two blows on the shut box have it bite back at once. A blow of its that is
// rolled, stepped out of or guarded leaves its mouth hanging open: that is when to hit it (`GAPE`, below; Session 3563).
// Under half its health four long arms come out of its sides, it stands up on them, and it is fast: it runs where it
// hopped, it waits half as long between blows, the slam comes twice and the tongue is followed by the snap.
// Dead, it gives up what it had swallowed as a chest does, and better than an honest one (game/loot.js's rule, at a
// high grade, off a stream of its own id). Every number here is a first guess.
//
// It stands on its jump-in alone (`mimic`), in a cellar built for that jump and for nothing else: three chests under
// a vault, two honest, and which is which rolled again each time the jump begins. The cellar is put up when the
// mimic is made and taken down with it; it lies in the gate's zone, off to one side of the nave, and is reached no
// other way.
// And since Session 3435 one may be met in the world (Michael, 23 Dec 2026, on "a rare chest in caves and dungeons":
// "Agree with proposed locations"): game/mimics.js says where and in which worlds, and its row carries `wild`. Such a
// one has no cellar. It is its own chest where it stands (`f.lair`, below), of the kind its hoard would make an honest
// one, and when nobody is left to fight it is a chest again.
import { G, say, groundMarks } from '../game/ctx.js';
import { Builder, makeSkeleton, bodyMaterial } from './rig.js';
import { strike, blast, targets } from '../game/combat.js';
import { Shots } from '../game/shots.js';
import { Zones } from '../world/collide.js';
import { Mesher, SURF } from '../world/kit.js';
import { buildChest } from '../world/chests.js';
import { LOOT, gradeOf, chestKind, foundLoot } from '../game/loot.js';
import { lairSolid } from '../game/mimics.js';   /* the one solid a place in the world has for the chest that may sit there (Session 3435) */
import { Input } from '../core/input.js';
import { S, flag, setFlag } from '../game/state.js';
import { clamp, damp, dampAngle, smooth, sat, rng } from '../core/util.js';
import { hurt as takenHurt } from './taken.js';
import { parking, clearingDue, cleared, clearBlow } from './clearing.js';

/* PARKED ON (Session 3491; actors/clearing.js has the rule and Michael's words): a player is parked on the mimic while
   they stand within `within` metres of its box and have landed a blow on it by hand in the last `swung` seconds.
   `secs` of that, counted on the game's clock and run off at `cools` a second when it stops, and its next choice of a
   blow is the one that clears them off it (`BURST`, below), not again within `again` seconds. And so that it is
   learned before it is needed, it comes unasked on a seeded roll of `chance` when it chooses a blow close in, no
   sooner than `rare` seconds after the last. First guesses.
   Of PRESSED (Session 3596) it has only what a held blow may do: what a quick one does to its footing is its own
   rule already (`MM.keeps`), and a price on trading blows (`trade` over 1) cost careful players more than clicking ones */
export const PARKED = { within: 2.0, swung: 1.6, secs: 1.5, cools: 0.5, again: 5.5, rare: 14, chance: 0.12, knock: 0.6, keeps: 1, earned: 1, missed: 1.4, steady: 5, trade: 1 };

const V3 = THREE.Vector3, _a = new V3(), _b = new V3();
const ASLEEP = 'gate:asleep';   /* the zone of one that is still a chest: no zone at all, so nothing finds it */
const SIZE = 1.3, SEG = 0.6, TONGUE = 6;   /* how much larger it stands awake; a joint of the tongue, and how many */

/* its row in KINDS (actors/foes.js). A third of the keeper's health. It sees nothing until it is woken (`sight`) */
export const MIMIC = { hid: (f) => f.ai !== 'fight' /* not shown till then: game/ctx.js, `shown` */, hp: 280, power: 17, posture: 100, armor: 0.5, poise: 1, radius: 0.62, height: 1.3, mass: 2.2, walk: 1.2, run: 2.2, fight: 2.2, turn: 5, sight: 0, leash: 40, keep: 2.4, gap: [0.55, 1.0], moves: [], staggerDur: 2.0, idle: 'stand', voice: 'mimic_shriek', dies: 'mimic_shriek', name: 'Mimic', loot: [], gold: [0, 0], think: null };

/* how it fights. `hop`: a hop's length in seconds, the part of it spent moving, and its pace; `scuttle`: its pace on
   its arms. `stop`: how near it comes. `half`: the share of its health under which the arms come. `quick`: how much
   of each wait is left then, and `rate` how much faster each blow is thrown. `stuck`: how long the slam leaves its
   teeth in the floor, before and after the arms. `reel`: how long a broken hold leaves it open. `chew`: when it bites
   one it holds, `spat` when it throws them down, `blows` how many presses of a blow break the hold. `spitCd`,
   `crushCd`: how long each is spent. `wake`: how near a blade or a shot must come to wake it. `shut`: the share of a blow its iron turns while the lid is
   down; with its mouth open (the tongue out, spitting, its teeth stuck in the floor, reeling, staggered) it turns none */
export const MM = { hop: [0.62, 0.4, 3.6], scuttle: 5.2, stop: 1.9, half: 0.5, quick: 0.55, rate: 1.15, stuck: [1.0, 0.45], reel: 1.2,
  chew: [0.4, 0.85, 1.3, 1.75], spat: 2.2, blows: 9, spitCd: 3.2, crushCd: 5, wake: 1.6, sees: 16, shut: 0.75,
  knocks: 2, within: 1.3, keeps: 0.3, fed: 0.7 };
/* THE RULE OF THE FIGHT (Session 3563; Michael, 25 Dec 2026: "I still can just swing at it and beat it without really
   trying other than spam clicking"). Shut, its iron turns most of a blade (`MM.shut`) and most of a blow's weight (it
   keeps `keeps` of what the blow would have added to its posture), and `knocks` blows by hand on the shut box, each
   within `within` seconds of the last, and it bites back then and there, whatever it was waiting for (`backbite`). A
   blow of its own that gets nobody, or a raised guard, leaves its mouth hanging open for this many seconds, before and
   after the arms, with nothing turned; one that bites home leaves nothing, and the next comes after `fed` of the usual
   wait. So the way in is to make it miss. First guesses, every number */
const GAPE = { mm_grab: [1.0, 0.8], mm_clamp: [1.1, 0.9], mm_snap: [1.0, 0.8], mm_lash: [0.35, 0.3], mm_crush: [0.9, 0.75], mm_spit: [0.3, 0.2] };
/* the blows. The first four are swept as a bite is (game/combat.js: an arc of `arc` either side, `reach` long) */
const GRAB = { name: 'mm_grab', pose: 'grab', dur: 0.95, hit: [0.34, 0.5], lunge: [0.26, 0.46, 0.9], dmg: 1.0, post: 1.0, reach: 1.9, arc: 1.2, big: true, armor: true, stop: 0.08, tell: 0.34, sfx: 'mimic_snap' };
const SNAP = { name: 'mm_snap', pose: 'snap', dur: 1.05, hit: [0.46, 0.6], lunge: [0.38, 0.58, 1.2], dmg: 0.9, post: 1.0, reach: 1.5, arc: 1.0, stop: 0.05, tell: 0.46, sfx: 'mimic_snap' };
/* the bite that takes hold, thrown in the fight: the same bite as wakes it, told for longer than the snap */
const CLAMP = { ...GRAB, name: 'mm_clamp', dur: 1.15, hit: [0.54, 0.68], lunge: [0.46, 0.66, 1.0], tell: 0.54 };
const LASH = { name: 'mm_lash', soft: true, pose: 'lash', dur: 1.8, hit: [0.82, 0.94], dmg: 1.0, post: 1.3, reach: 4.3, arc: 0.2, stop: 0.06, tell: 0.82, sfx: 'mimic_lash' };
const SLAM = { name: 'mm_slam', pose: 'slam', dur: 1.75, hit: [1.0, 1.14], lunge: [0.74, 1.12, 5.0], dmg: 1.5, post: 1.8, reach: 1.6, arc: 0.95, big: true, heavy: true, armor: true, unblockable: true, parry: false, stop: 0.1, tell: 0.74, sfx: 'mimic_snap' };
/* and three that are not: each does its one thing at its own time. The crush leaves the floor at `up` and comes
   down at `land`, on where its mark stood as it left, no further than `far`; its ring is `r` across and is not felt
   by one in the air. The spit throws at `at` */
const CRUSH = { name: 'mm_crush', pose: 'crush', dur: 2.1, up: 0.6, land: 1.4, noHit: true, armor: true, r: 2.2, far: 7.5, high: 2.0 };
const SPIT = { name: 'mm_spit', soft: true, pose: 'spit', dur: 1.45, at: 0.78, noHit: true };
const SPROUT = { name: 'mm_sprout', pose: 'sprout', dur: 1.4, noHit: true, armor: true };
const ROUSE = { name: 'mm_rouse', pose: 'rouse', dur: 0.9, noHit: true, armor: true };
const HOLD = { name: 'mm_hold', pose: 'hold', dur: 2.75, noHit: true };
const CHEW = { dmg: 0.42, post: 0, unblockable: true, parry: false, stop: 0.03 };
const QUAKE = { dmg: 1.4, post: 1.6, big: true, ground: true, unblockable: true, parry: false, stop: 0.1 };
const LUMP = { dmg: 0.7, post: 0.8, shot: true, stop: 0.04, speed: 12, fall: 10, lead: 0.4, fan: 0.22 };
/* The blow that clears one off it (Session 3491; `PARKED`, at the head of this file). It snaps shut on itself: the lid
   down hard, the tongue in, the box swelling and shaking with a creak, and a ring on the floor that says how far it
   will reach, for `hit[0]` seconds. Then it bursts open, the lid flung right back and everything loose in it thrown
   outward in a ring: everyone within `r` metres is struck (`dmg`) and thrown down (`FLUNG`). One it has thrown down
   it goes after, and bites once as they lie (`BITTEN`). The answer is to back off when it clamps shut: shut, it turns
   blows as it does whenever its lid is down, and burst open on nobody it gapes for `gape` seconds with nothing
   turned, the opening. A roll through the moment is out of it too; a raised guard takes half (`guard`) and is broken,
   its bearer staggered for `reel` seconds. It cannot be turned. First guesses, every number */
const BURST_HALF = { name: 'mm_burst', dmg: 0.75, post: 0, big: true, unblockable: true, parry: false, stop: 0.1 };
const BURST = { name: 'mm_burst', pose: 'burst', noHit: true, dur: 2.6, hit: [1.0, 1.05], tell: 1.0, r: 2.7, dmg: 1.8, post: 0, big: true, heavy: true, armor: true, unblockable: true, parry: false, stop: 0.12, guard: BURST_HALF, reel: 1.0, gape: 1.6, chase: 9, bite: 1.5 };
const BITTEN = { name: 'mm_bite', dmg: 1.0, post: 0, big: true, unblockable: true, parry: false, stop: 0.08 };
/* thrown down by it: longer on the ground and slower up than the dungeon boss's throw leaves you (0.2 s and 0.9 s) */
export const FLUNG = { fling: 4.6, up: 4.4, lie: 1.15, rise: 1.2 };
function burst(f, a, df, tg, dt) {
  const m = f.mm; f.vel.x = damp(f.vel.x, 0, 14, dt); f.vel.z = damp(f.vel.z, 0, 14, dt); a.chasing = false;
  if (!a.shut) { a.shut = true; say('mimic_snap', f.pos, 1); say('mimic_creak', f.pos, 1); if (groundMarks()) G.fx?.ring(f.pos.x, f.pos.y, f.pos.z, df.r, 0xff5030, df.hit[0] / a.rate + 0.1); }
  if (a.t < df.hit[0]) { if (tg) f.yaw = dampAngle(f.yaw, f.yawTo(tg), f.turn, dt); return; }
  if (!a.did) {
    a.did = true; say('mimic_shriek', f.pos, 1); say('boss_slam', f.pos, 0.7); G.cam?.shake(0.55); G.fx?.ring(f.pos.x, f.pos.y, f.pos.z, df.r, 0xffa050, 0.45);
    for (let i = 0; i < 10; i++) { const th = i / 10 * Math.PI * 2; G.fx?.spark(_a.set(f.pos.x + Math.cos(th) * 1.1, f.pos.y + 0.7, f.pos.z + Math.sin(th) * 1.1), 'dust', 5, Math.cos(th), Math.sin(th)); }
    clearBlow(f, a, f.pos.x, f.pos.z, df.r, df, FLUNG); a.who = a.caught[0] || null;
    /* burst open on nobody: it gapes, and the move is over */
    if (!a.who) { m.reelT = G.t + df.gape; a.t = Math.max(a.t, df.dur - 0.05); }
    return;
  }
  /* after one it threw down: to them, and one bite as they lie */
  const o = a.who, dn = o && o.down;
  if (!o || a.bit || !dn || dn.by !== f || o.dead || o.dying || dn.phase === 'rising') { if (a.t < df.dur - 0.35) a.t = df.dur - 0.35; return; }
  const dx = o.pos.x - f.pos.x, dz = o.pos.z - f.pos.z, far = Math.hypot(dx, dz) || 1;
  f.yaw = dampAngle(f.yaw, Math.atan2(-dx, -dz), 14, dt);
  if (far > df.bite) { const sp = Math.min(df.chase, (far - df.bite * 0.6) / 0.12); f.vel.x = dx / far * sp; f.vel.z = dz / far * sp; a.chasing = true; }
  else if (dn.phase === 'lying' && G.t - dn.t0 >= 0.2) { a.bit = true; say('mimic_snap', o.pos, 1); takenHurt(o, f, BITTEN); o.anim?.flinch?.(dx / far, dz / far, 1.5); G.cam?.shake(0.4); a.t = Math.max(a.t, df.dur - 0.5); }
  if (a.t > df.dur - 0.4 && !a.bit) a.t = df.dur - 0.4;   /* it has them down: the move waits on the bite, or on their getting up */
}
export const MOVES = { GRAB, CLAMP, SNAP, LASH, SLAM, CRUSH, SPIT, SPROUT, ROUSE, HOLD, BURST, PARKED, FLUNG };

// ---- the cellar, for the jump-in alone
/* where it lies in the gate's zone (the nave is x -13 to 13): half its width and its length, where the vault springs
   and its crown; where you stand; where the three chests stand; and how the mimic sits out of its place: a hand's
   width forward and a little aside, and a few degrees off square */
export const CELLAR = { x: 64, z: -80, w: 5.5, l: 7, spring: 2.5, crown: 4.5, start: [0, 4.6], slots: [[-3, -6.1], [0, -6.3], [3, -6.1]], off: [0.05, 0.1, 0.1] };
export const MIMIC_AT = [CELLAR.x + CELLAR.start[0], CELLAR.z + CELLAR.start[1], 0];
/* what the two honest chests hold, written by hand as a set piece's is: a bound chest's worth, no more */
const HONEST = [{ gold: 44, loot: [['bluecap', 2], ['bread', 1]] }, { gold: 41, loot: [['yarrow', 1], ['lockpick', 1]] }];
/* what the mimic had swallowed: the chest rule's own tables (game/loot.js) at the tier and the reach of a chest behind
   a fight in the hardest country, rolled here off its own id, so nothing is added to what the world's chests share */
const HOARD = { tier: 3, reach: 2 };
const weighed = (R, list) => { let w = 0; for (const q of list) w += q[1]; let v = R() * w; for (const q of list) { v -= q[1]; if (v < 0) return q[0]; } return list[list.length - 1][0]; };
export function hoard(id) {
  const R = rng('mimic:hoard:' + id), t = HOARD.tier, g = gradeOf(t, HOARD.reach), loot = [];
  const gold = R.int(LOOT.lo[0] + LOOT.lo[1] * g, LOOT.hi[0] + LOOT.hi[1] * g);
  const pool = LOOT.pools && LOOT.pools[t], sup = LOOT.supplies && LOOT.supplies[t];
  if (pool && pool.length) loot.push([weighed(R, pool), 1]);
  const n = 1 + (g >> 1) + (R.chance(0.5) ? 1 : 0);
  if (sup && sup.length) for (let i = 0; i < n; i++) { const s = weighed(R, sup), q = loot.find((v) => v[0] === s); if (q) q[1]++; else loot.push([s, 1]); }
  return { loot, gold };
}

let cellar = null, tries = 0, spotsOut = false;
const SPOTS = [null, null, null];   /* the three "Open the chest" offers as game/play.js keeps them, each had the first time it is shown */
/* its row in the table of who lairs where (actors/foes.js, behind the jump's flag): which of the three it is, rolled
   afresh each time the table is made, among those not yet opened. That is for the jump, so that a second try is not
   the first over again; one placed in the world is the chest its place says */
export function mimicRow() {
  const free = [0, 1, 2].filter((i) => !flag('open:cellar:' + i)), i = free.length ? rng('mimic:slot:' + tries++).pick(free) : 1, q = CELLAR.slots[i], o = CELLAR.off;
  return { id: 'mimic:0', kind: 'mimic', zone: 'gate', x: CELLAR.x + q[0] + o[0], z: CELLAR.z + q[1] + o[1], y: 0, yaw: Math.PI + o[2], chest: i };
}
/* the mimic as a chest: the bound chest itself, its lid a finger aside, and three points of bone in the seam */
function disguise(kind = 'bound') {
  const g = new THREE.Group(), [body, lid] = buildChest(kind); lid.position.x += 0.022; g.add(body, lid);
  const M = new Mesher(11); M.at(0, 0, 0).ink(0xd8ccb0, SURF.plain, 0.03);
  for (const x of [-0.215, 0.07, 0.262]) M.box(x, 0.402, -0.314, 0.006, 0.009, 0.004);
  g.add(M.mesh('seam'));
  return { g, lid };
}
function buildCellar(slot) {
  const Z = Zones.gate, C = CELLAR, W = C.w, L = C.l, M = new Mesher(3411), g = new THREE.Group(), solids = [], fires = [];
  M.at(C.x, 0, C.z);
  const _n = new V3(), _p = new V3(), _q = new V3();
  /* a face whose lit side looks toward p, whatever order its corners came in (as world/hall.js does) */
  const Q = (a, b, c, d, p) => { _n.subVectors(_p.fromArray(b), _q.fromArray(a)).cross(_p.fromArray(d).sub(_q)); if (_n.dot(_p.fromArray(p).sub(_q)) < 0) M.quad(a, d, c, b); else M.quad(a, b, c, d); };
  /* flags, darker in their joints */
  M.ink(0x1c1b1a, SURF.plain, 0.02).box(0, -0.12, 0, W, 0.06, L, 0, 1, 2);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 10; j++) M.ink((i + j) % 2 ? 0x4a4743 : 0x545049, SURF.slab, 0.12).box(-W + (i + 0.5) * W / 4, -0.06, -L + (j + 0.5) * L / 5, W / 8 - 0.014, 0.06, L / 10 - 0.014, 0, 1, 2);
  /* rubble walls: the ends to over the vault, the sides to where it springs; and three piers a side to carry its ribs */
  M.ink(0x6a655c, SURF.stone, 0.12).box(0, 2.4, -L - 0.3, W + 0.6, 2.4, 0.3).box(0, 2.4, L + 0.3, W + 0.6, 2.4, 0.3);
  for (const sx of [-1, 1]) { M.ink(0x6a655c, SURF.stone, 0.12).box(sx * (W + 0.3), C.spring / 2 + 0.2, 0, 0.3, C.spring / 2 + 0.2, L); for (const z of [-3.5, 0, 3.5]) M.ink(0x57534c, SURF.stone, 0.1).box(sx * (W - 0.17), C.spring / 2, z, 0.17, C.spring / 2, 0.3).box(sx * (W - 0.2), C.spring + 0.06, z, 0.24, 0.07, 0.36); }
  /* the vault, a barrel along the room, and a rib under it over each pair of piers */
  const N = 12, arc = (i, k = 1) => { const a = i / N * Math.PI; return [W * Math.cos(a) * k, C.spring + (C.crown - C.spring) * Math.sin(a) * k]; };
  for (let i = 0; i < N; i++) {
    const p = arc(i), q = arc(i + 1);
    for (let j = 0; j < 4; j++) { const z0 = -L + j * L / 2, z1 = z0 + L / 2; M.ink(j % 2 ? 0x625d55 : 0x5a564f, SURF.stone, 0.12); Q([p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1], [0, 1.5, (z0 + z1) / 2]); }
    const p2 = arc(i, 0.94), q2 = arc(i + 1, 0.94); p2[0] = p[0] * 0.955; q2[0] = q[0] * 0.955;
    for (const z of [-3.5, 0, 3.5]) {
      M.ink(0x4b4741, SURF.stone, 0.08); Q([p2[0], p2[1], z - 0.26], [q2[0], q2[1], z - 0.26], [q2[0], q2[1], z + 0.26], [p2[0], p2[1], z + 0.26], [0, 1.5, z]);
      for (const sz of [-1, 1]) Q([p[0], p[1], z + sz * 0.26], [q[0], q[1], z + sz * 0.26], [q2[0], q2[1], z + sz * 0.26], [p2[0], p2[1], z + sz * 0.26], [0, 3, z + sz * 2]);
    }
  }
  /* a doorway in the south wall, walled up long ago */
  M.ink(0x3a3632, SURF.stone, 0.06).box(-0.98, 1.2, L - 0.08, 0.16, 1.2, 0.1).box(0.98, 1.2, L - 0.08, 0.16, 1.2, 0.1).box(0, 2.52, L - 0.08, 1.16, 0.14, 0.11);
  M.ink(0x7a6d5c, SURF.block, 0.14).box(0, 1.19, L - 0.03, 0.82, 1.19, 0.05);
  /* what a cellar keeps: two casks and a crate by the door, a fallen stave */
  const cask = (x, z) => { M.ink(0x5c432a, SURF.wood, 0.1).drum(x, 0, z, 0.33, 0.39, 0.45, 10, false).drum(x, 0.45, z, 0.39, 0.33, 0.45, 10, true); M.ink(0x2c2c30, SURF.plain, 0.04).drum(x, 0.1, z, 0.36, 0.37, 0.04, 10, false).drum(x, 0.76, z, 0.37, 0.36, 0.04, 10, false); solids.push(Z.circle(C.x + x, C.z + z, 0.4, -1, 0.9)); };
  cask(-4.6, 6.1); cask(-3.75, 6.3);
  M.ink(0x6a5236, SURF.wood, 0.1).box(4.5, 0.32, 6.0, 0.38, 0.32, 0.38, 0.3); M.ink(0x2c2c30, SURF.plain, 0.04).box(4.5, 0.64, 6.0, 0.4, 0.012, 0.05, 0.3); solids.push(Z.box(C.x + 4.5, C.z + 6.0, 0.4, 0.4, 0.3, -1, 0.66));
  /* two torches in iron on the piers nearest the chests */
  for (const sx of [-1, 1]) {
    const x = sx * (W - 0.5);
    M.ink(0x26262a, SURF.plain, 0.04).box(sx * (W - 0.42), 1.9, -3.5, 0.1, 0.02, 0.02).drum(x, 1.86, -3.5, 0.05, 0.085, 0.16, 6, true);
    const f = { x: C.x + x, y: 2.08, z: C.z - 3.5, r: 0.42, zone: 'gate' }; fires.push(f);
  }
  const mesh = M.mesh('cellar'); mesh.castShadow = false; g.add(mesh);
  /* what holds a body and the camera's arm: four walls, the crown, and the vault's haunches low along each side */
  solids.push(Z.box(C.x, C.z - L - 0.3, W + 0.6, 0.3, 0, -1, 6), Z.box(C.x, C.z + L + 0.3, W + 0.6, 0.3, 0, -1, 6), Z.box(C.x - W - 0.3, C.z, 0.3, L, 0, -1, 6), Z.box(C.x + W + 0.3, C.z, 0.3, L, 0, -1, 6));
  solids.push(Z.box(C.x, C.z, W + 0.6, L + 0.6, 0, C.crown - 0.1, 6));
  for (const sx of [-1, 1]) solids.push(Z.box(C.x + sx * (W - 0.55), C.z, 0.55, L, 0, 2.95, 6), Z.box(C.x + sx * (W - 1.55), C.z, 0.45, L, 0, 3.7, 6));
  /* the three chests, fronts to the room */
  const chests = []; let h = 0;
  for (let i = 0; i < 3; i++) {
    const q = C.slots[i], is = i === slot, o = is ? C.off : [0, 0, 0], x = C.x + q[0] + o[0], z = C.z + q[1] + o[1], yaw = Math.PI + o[2];
    let cg, lid;
    if (is) { const d = disguise(); cg = d.g; lid = d.lid; } else { cg = new THREE.Group(); const [body, l] = buildChest('bound'); cg.add(body, l); lid = l; }
    cg.position.set(x, 0, z); cg.rotation.y = yaw; g.add(cg);
    const open = !is && !!flag('open:cellar:' + i);
    chests.push({ i, x, z, yaw, g: cg, lid, mimic: is, open, k: open ? 1 : 0, fill: is ? null : HONEST[h++], solid: Z.box(x, z, 0.55, 0.36, yaw, -1, 0.6) });
    if (open) lid.rotation.x = 1.9;
  }
  G.scene.add(g); for (const f of fires) G.fx?.fires.push(f);
  for (let i = 0; i < 3; i++) if (SPOTS[i]) SPOTS[i].r = chests[i].open ? 0 : 2.1;
  return { group: g, mesh, solids, fires, chests, slot, creakT: 4 };
}
function dropCellar() {
  const c = cellar; if (!c) return; cellar = null;
  for (const s of c.solids) Zones.gate.remove(s); for (const q of c.chests) Zones.gate.remove(q.solid);
  if (G.fx) for (const f of c.fires) { const i = G.fx.fires.indexOf(f); if (i >= 0) G.fx.fires.splice(i, 1); }
  c.group.parent?.remove(c.group); c.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  for (const s of SPOTS) if (s) s.r = 0;
}

// ---- the body
/* the chest is the game's own, its body on the bone `box` and its lid on `lid`, whose origin is the hinge. What is
   alive in it is one skinned shape: the gums and the teeth of both rims, the roof and the floor of the mouth, strings
   from one to the other, a tongue of six joints, and four arms that lie straight out along x until they are wanted */
const TY = 0.34;   /* how high in the box the tongue is rooted: just under the rim, so that it comes out over the teeth */
const BONES = [['box', null, 0, 0, 0], ['lid', 'box', 0, 0.4, 0.3], ['t0', 'box', 0, TY, 0.08]];
for (let i = 1; i <= TONGUE; i++) BONES.push(['t' + i, 't' + (i - 1), 0, TY, 0.08 - SEG * i]);
const LIMBS = [['aL', 1, -0.2], ['aR', -1, -0.2], ['lL', 1, 0.2], ['lR', -1, 0.2]], UPPER = 0.58, FORE = 0.9, SHY = 0.14;
for (const [n, sx, z] of LIMBS) BONES.push([n, 'box', sx * 0.48, SHY, z], [n + '2', n, sx * (0.48 + UPPER), SHY, z], [n + '3', n + '2', sx * (0.48 + UPPER + FORE), SHY, z]);
export function buildMimic(kind = 'bound') {
  const B = new Builder(BONES), gum = 0x9a4650, gumD = 0x6e2a34, maw = 0x4a1218, bone = 0xe4d8ba, boneD = 0xb39c72, tongue = 0x8f2c3e, tip = 0xb65468, skin = 0xa3948f, skinD = 0x6b575a, nail = 0x1f1818;
  const X = [1, 0, 0], Y = [0, 1, 0], Zx = [0, 0, 1], bx = ['box', 1], ld = ['lid', 1], R = rng('mimic:teeth');
  /* the floor of the mouth, and its roof under the lid */
  B.ellipsoid([0, 0.2, 0], [0.45, 0.16, 0.25], (x, y) => (y > 0.26 ? gumD : maw), bx, { ws: 12, hs: 6 });
  B.ellipsoid([0, 0.455, 0], [0.45, 0.045, 0.26], gumD, ld, { ws: 12, hs: 4 });
  /* gums round both rims */
  const rim = (y, w, c) => { B.tube([{ p: [-0.45, y, -0.245], ru: 0.034, rv: 0.03, w, c }, { p: [0.45, y, -0.245], ru: 0.034, rv: 0.03, w, c }], { u: Y, v: Zx, seg: 6 }); for (const sx of [-1, 1]) B.tube([{ p: [sx * 0.445, y, -0.25], ru: 0.03, rv: 0.03, w, c }, { p: [sx * 0.445, y, 0.24], ru: 0.03, rv: 0.03, w, c }], { u: X, v: Y, seg: 6 }); };
  rim(0.385, bx, gum); rim(0.425, ld, gum);
  /* teeth: long and uneven, the lower leaning out over the front, the upper hanging inside them */
  const tooth = (x, y, z, dx, dy, dz, len, w, r = 0.03) => B.tube([{ p: [x, y, z], ru: r, rv: r * 0.8, w, c: boneD }, { p: [x + dx * len * 0.5, y + dy * len * 0.5, z + dz * len * 0.5], ru: r * 0.62, rv: r * 0.5, w, c: bone }, { p: [x + dx * len, y + dy * len, z + dz * len], ru: 0.003, rv: 0.003, w, c: bone }], { u: X, v: dy ? Zx : Y, seg: 5 });
  for (let i = 0; i < 9; i++) { const x = -0.4 + i * 0.1 + R.range(-0.012, 0.012), len = (i % 2 ? 0.2 : 0.12) + R.range(0, 0.06); tooth(x, 0.39, -0.25, R.range(-0.08, 0.08), 0.95, -0.3, len, bx, 0.03 + len * 0.03); }
  for (let i = 0; i < 8; i++) { const x = -0.35 + i * 0.1 + R.range(-0.012, 0.012), len = (i % 2 ? 0.13 : 0.22) + R.range(0, 0.06); tooth(x, 0.42, -0.215, R.range(-0.08, 0.08), -0.97, 0.16, len, ld, 0.03 + len * 0.03); }
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { const z = -0.14 + i * 0.14; tooth(sx * 0.445, 0.39, z, sx * 0.3, 0.95, 0, 0.09 + R.range(0, 0.05), bx, 0.024); tooth(sx * 0.42, 0.42, z + 0.07, sx * 0.1, -0.97, 0, 0.1 + R.range(0, 0.05), ld, 0.024); }
  /* strings of it from rim to rim, drawn out as the lid lifts */
  for (const sx of [-1, 1]) for (const z of [-0.19, -0.04, 0.1]) B.tube([{ p: [sx * 0.42, 0.37, z], ru: 0.014, rv: 0.014, w: bx, c: gumD }, { p: [sx * 0.42, 0.405, z], ru: 0.007, rv: 0.007, w: ['box', 0.5, 'lid', 0.5], c: gum }, { p: [sx * 0.42, 0.44, z], ru: 0.014, rv: 0.014, w: ld, c: gumD }], { u: X, v: Zx, seg: 4 });
  /* the tongue: broad and flat at the root, a point at the end, a ring at every joint */
  const tr = [];
  for (let i = 0; i <= TONGUE; i++) { const u = i / TONGUE; tr.push({ p: [0, TY, 0.08 - SEG * i], ru: 0.17 - 0.115 * u, rv: 0.062 - 0.03 * u, w: ['t' + i, 1], c: i % 2 ? tongue : tip }); }
  tr.push({ p: [0, TY, 0.08 - SEG * TONGUE - 0.12], ru: 0.012, rv: 0.01, w: ['t' + TONGUE, 1], c: tip });
  B.tube(tr, { u: X, v: Y, seg: 8 });
  /* the arms: a thin upper arm, a knot of an elbow, a long forearm, and a hand of four fingers with dark nails */
  for (const [n, sx, z] of LIMBS) {
    const s0 = 0.48, e = s0 + UPPER, wr = e + FORE, P = (x, y = SHY, dz = 0) => [sx * x, y, z + dz], a = [n, 1], f = [n + '2', 1], hd = [n + '3', 1];
    B.tube([{ p: P(s0 - 0.06), ru: 0.085, rv: 0.085, w: ['box', 0.5, n, 0.5], c: skinD }, { p: P(s0 + 0.12), ru: 0.07, rv: 0.066, w: a, c: skin }, { p: P(s0 + 0.36), ru: 0.05, rv: 0.046, w: a, c: skin }, { p: P(e - 0.05), ru: 0.062, rv: 0.058, w: a, c: skinD },
      { p: P(e + 0.03), ru: 0.066, rv: 0.06, w: [n, 0.5, n + '2', 0.5], c: skinD }, { p: P(e + 0.2), ru: 0.05, rv: 0.046, w: f, c: skin }, { p: P(wr - 0.25), ru: 0.036, rv: 0.034, w: f, c: skin }, { p: P(wr - 0.03), ru: 0.042, rv: 0.04, w: [n + '2', 0.5, n + '3', 0.5], c: skinD }, { p: P(wr + 0.1), ru: 0.028, rv: 0.075, w: hd, c: skin }], { u: Y, v: Zx, seg: 7 });
    B.ellipsoid(P(e), [0.075, 0.08, 0.075], skinD, [n, 0.5, n + '2', 0.5], { ws: 7, hs: 4 });
    for (const dz of [-0.07, -0.024, 0.024, 0.07]) B.tube([{ p: P(wr + 0.08, SHY, dz), ru: 0.02, rv: 0.02, w: hd, c: skin }, { p: P(wr + 0.24, SHY - 0.01, dz * 1.9), ru: 0.015, rv: 0.015, w: hd, c: skinD }, { p: P(wr + 0.38, SHY - 0.07, dz * 2.5), ru: 0.004, rv: 0.004, w: hd, c: nail }], { u: Y, v: Zx, seg: 5 });
  }
  const skel = makeSkeleton(BONES), mesh = new THREE.SkinnedMesh(B.geometry(), bodyMaterial());
  mesh.add(skel.root); mesh.bind(new THREE.Skeleton(skel.list)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const [body, lid] = buildChest(kind); lid.position.set(0, 0, 0); body.frustumCulled = false; lid.frustumCulled = false; skel.bones.box.add(body); skel.bones.lid.add(lid);
  for (const [n] of LIMBS) skel.bones[n].scale.setScalar(0.001);
  const root = new THREE.Group(); root.add(mesh); root.rotation.order = 'YXZ';
  return { root, mesh, bones: skel.bones, list: skel.list, wood: [body, lid] };
}

export class MimicAnim {
  constructor(rig, f, r = Math.random) {
    this.rig = rig; this.b = rig.bones; this.root = rig.root; this.f = f; this.t = r() * 9;
    this.lid = 0; this.tilt = 0; this.roll = 0; this.sq = 1; this.y = 0; this.tk = 0.06; this.tc = 0; this.ty = 0; this.size = 1; this.grow = 0; this.stand = 0; this.ph = 0; this.fl = 0; this.flv = 0; this.wag = 0;
    rig.mesh.material.userData.glow.value.setRGB(0.006, 0.002, 0.007);
  }
  flinch(dx, dz, k = 1) { this.flv += 4 * k; }
  head(out) { return out.set(0, 0.46, -0.3).applyMatrix4(this.b.box.matrixWorld); }
  hand(side, out) { return this.head(out); }
  mouth(out) { return out.set(0, 0.36, -0.2).applyMatrix4(this.b.box.matrixWorld); }
  update(dt, s) {
    const b = this.b, f = this.f, m = f.mm, A = s.action, d = A ? A.def : null, pose = d ? d.pose : null, t = A ? A.t : 0; this.t += dt;
    const dead = s.mode === 'dead', stag = s.mode === 'stagger', sp = Math.hypot(s.vx, s.vz), pant = Math.sin(this.t * 2.6);
    /* between blows the lid is down but for the teeth, and only what may be struck hangs open with its tongue out (Session 3563; it panted half open, and turned the blade) */
    let lid = 0.42 + 0.04 * pant, tilt = 0, roll = 0, sq = 1 + 0.02 * pant, y = 0, tk = 0.06, tc = -0.3, ty = Math.sin(this.t * 1.3) * 0.25, k = 11, lidK = 12, tkK = 9, wag = 0, shake = 0, lift = 1;
    if (dead) { lid = 1.9; roll = 0.1; sq = 0.94; tk = 0.42; tc = -0.1; ty = 0.45; k = 6; lidK = 5; lift = 0; }
    else if (stag) { lid = 1.5; roll = 0.22; sq = 0.9; tk = 0.48; tc = -0.08; ty = 0.5; lift = 0; shake = 0.25; k = 7; }
    else if (pose === 'grab') { const w = smooth(0, d.hit[0] * 0.75, t), sn = smooth(d.hit[0] - 0.04, d.hit[0] + 0.02, t); lid = 0.12 + 1.4 * w * (1 - sn) + 0.2 * sn; tilt = 0.2 * w * (1 - sn) - 0.1 * sn; tk = 0.06; lidK = 45; k = 20; }
    else if (pose === 'hold') { lid = 0.4 + 0.13 * Math.sin(this.t * 17); wag = Math.sin(this.t * 12) * 0.2; tilt = 0.14; tk = 0.06; lidK = 40; k = 20; }
    else if (pose === 'rouse') { const u = t / d.dur; lid = 1.75 * smooth(0, 0.12, t) - 0.9 * smooth(0.6, 1, u); tilt = 0.3 * Math.sin(Math.PI * u); shake = 1 - u; tk = 0.2 + 0.4 * smooth(0.1, 0.3, t) * (1 - smooth(0.7, 1, u)); tc = 0.14; lidK = 30; }
    else if (pose === 'snap') { const w = smooth(0, d.hit[0] * 0.7, t), sn = smooth(d.hit[0] - 0.06, d.hit[0], t), rec = smooth(d.hit[1] + 0.1, d.dur, t); lid = 0.72 + 0.63 * w - 1.22 * sn + 0.59 * rec; tilt = 0.22 * w * (1 - sn) - 0.12 * sn * (1 - rec); tk = 0.07; lidK = 45; k = 18; }
    else if (pose === 'lash') {
      const w = smooth(0, d.hit[0] - 0.14, t), out = smooth(d.hit[0] - 0.07, d.hit[0], t), back = smooth(d.hit[1] + 0.25, d.dur - 0.1, t);
      lid = 0.72 + 0.85 * w - 0.85 * back; tilt = 0.3 * w * (1 - back); tk = 0.2 - 0.13 * w * (1 - out) + 0.8 * out * (1 - back); tc = 0.5 * w * (1 - out) - 0.035 * out * (1 - back) - 0.3 * back; ty = 0; tkK = out > 0 && back < 0.05 ? 60 : 7; sq = 1 + 0.08 * w * (1 - out);
    } else if (pose === 'slam') {
      const l0 = d.lunge[0], l1 = d.lunge[1], w = smooth(0, l0 * 0.8, t), go = smooth(l0 - 0.03, l0 + 0.05, t), shut = smooth(d.hit[0] - 0.03, d.hit[0] + 0.03, t), u = sat((t - l0) / (l1 - l0));
      lid = 0.72 + 1.2 * w - 1.84 * shut; sq = 1 - 0.22 * w * (1 - go) + 0.1 * go * (1 - shut); tilt = 0.32 * w * (1 - go) - 0.28 * go * (1 - shut) - 0.1 * shut; y = 0.8 * Math.sin(Math.PI * u); tk = 0.06; lidK = 50; k = 18; shake = 0.5 * w * (1 - go) + 0.3 * shut;
    } else if (pose === 'crush') {
      const w = smooth(0, d.up * 0.85, t), air = t >= d.up && t < d.land, u = sat((t - d.up) / (d.land - d.up)), dn = smooth(d.land, d.land + 0.07, t), rec = smooth(d.land + 0.3, d.dur, t);
      sq = 1 - 0.3 * w * (t < d.up ? 1 : 0) + (air ? 0.16 : 0) - 0.4 * dn * (1 - rec); y = air ? d.high / SIZE * 4 * u * (1 - u) : 0; lid = air ? 1.0 + 0.3 * Math.sin(this.t * 22) : 0.45 + 0.3 * rec; tilt = air ? 0.3 - 0.6 * u : 0; tk = 0.08; k = 22; lidK = 30;
    } else if (pose === 'spit') { const w = smooth(0, d.at - 0.1, t), go = smooth(d.at - 0.05, d.at + 0.03, t), rec = smooth(d.at + 0.2, d.dur, t); lid = 0.72 - 0.52 * w * (1 - go) + 0.5 * go * (1 - rec); tilt = 0.38 * w * (1 - go) - 0.16 * go * (1 - rec); sq = 1 + 0.15 * w * (1 - go) - 0.08 * go * (1 - rec); tk = 0.05; lidK = 35; k = 16; }
    else if (pose === 'burst') {
      /* shut hard and swelling, shaking; then the lid flung right back and the tongue thrown out; then after one it threw down, in bounds */
      const h0 = d.hit[0], w = smooth(0, 0.1, t), sw = smooth(0.12, h0, t), go = smooth(h0 - 0.03, h0 + 0.05, t), rec = smooth(h0 + 0.5, h0 + 0.9, t);
      lid = 0.04 * (1 - go) + 2.0 * go * (1 - rec) + (A.bit ? 0.1 : 0.9) * rec; sq = 1 - 0.12 * w * (1 - sw) + 0.24 * sw * (1 - go) - 0.12 * go * (1 - rec); shake = (0.6 + 1.6 * sw) * w * (1 - go); tilt = -0.06 * w * (1 - go) + 0.25 * go * (1 - rec);
      tk = 0.05 + 0.85 * go * (1 - rec); tc = 0.3 * go * (1 - rec); ty = 0; y = A.chasing ? 0.4 * Math.abs(Math.sin(this.t * 10)) : 0; lidK = 55; k = 24; tkK = go > 0 ? 40 : 9;
    }
    else if (pose === 'sprout') { const u = t / d.dur; shake = 1 - u; lid = 1.25 + 0.4 * Math.sin(this.t * 24) * (1 - u); sq = 1 + 0.07 * Math.sin(this.t * 31) * (1 - u); tk = 0.2 + 0.5 * Math.sin(Math.PI * u); tc = 0.1; }
    else if (G.t < m.stuckT) { lid = 0.34 + 0.06 * Math.sin(this.t * 31); tilt = -0.2; tk = 0.05; shake = 0.35; lidK = 40; }
    else if (G.t < m.reelT) { lid = 1.4; tilt = 0.22; roll = 0.12 * Math.sin(this.t * 7); tk = 0.4; tc = -0.12; ty = 0.6 * Math.sin(this.t * 5); }
    else if (!m.p2 && m.hopU >= 0) { const u = m.hopU; y = 0.27 * Math.sin(Math.PI * u); tilt = 0.2 * Math.cos(Math.PI * u); lid = 0.36 + 0.3 * Math.sin(Math.PI * u); lidK = 30; k = 24; }
    else if (m.p2) { roll = Math.sin(this.ph) * 0.07 * sat(sp); lid = 0.44 + 0.06 * pant; }
    /* struck, it is rocked back; its size and its arms come as they are wanted */
    this.flv += (-this.fl * 150 - this.flv * 14) * dt; this.fl += this.flv * dt;
    this.lid = damp(this.lid, lid, lidK, dt); this.tilt = damp(this.tilt, tilt, k, dt); this.roll = damp(this.roll, roll, 8, dt); this.sq = damp(this.sq, sq, k, dt); this.y = damp(this.y, y, 30, dt);
    this.tk = damp(this.tk, tk, tkK, dt); this.tc = damp(this.tc, tc, tkK > 20 ? 40 : 8, dt); this.ty = damp(this.ty, ty, 6, dt); this.wag = damp(this.wag, wag, 25, dt);
    this.size = damp(this.size, SIZE, 5, dt); this.grow = damp(this.grow, m.p2 ? 1 : 0, 3.2, dt); this.stand = damp(this.stand, m.p2 ? 0.5 * lift * this.grow : 0, dead ? 3 : 7, dt);
    if (sp > 0.3) this.ph += dt * (4 + sp * 1.6);
    const sh = shake ? shake * 0.02 : 0, sx = 1 / Math.sqrt(this.sq), tl = this.tilt + this.fl * 0.12;
    this.root.position.set(s.x, s.y, s.z); this.root.rotation.set(0, s.yaw + this.wag, 0); this.root.scale.setScalar(this.size);
    const by = this.y + this.stand + 0.3 * Math.abs(Math.sin(tl)) + 0.5 * Math.abs(Math.sin(this.roll));
    b.box.position.set(sh * Math.sin(this.t * 61), by + sh * Math.sin(this.t * 53), sh * Math.sin(this.t * 47)); b.box.rotation.set(tl, 0, this.roll); b.box.scale.set(sx, this.sq, sx);
    b.lid.rotation.x = Math.max(0.04, this.lid);
    /* the tongue: its joints drawn in or let out, curled up or let fall, swung side to side */
    /* it leaves the mouth rising a little, over the lower teeth, and bends only once it is past them */
    b.t0.rotation.set(0.2, this.ty * 0.4, 0);
    for (let i = 1; i <= TONGUE; i++) { const q = b['t' + i], w = sat((i * SEG * this.tk - 0.34) / 0.12); q.position.z = -SEG * this.tk; q.rotation.set((this.tc - (i === 1 ? 0.12 : 0)) * w - (i === 1 ? 0.08 : 0), this.ty * 0.35 * Math.sin(this.t * 2.1 + i) * w, 0); }
    /* the arms: each hand is set on the floor out to the side, and the elbow stands as high as that leaves it */
    const gk = Math.max(0.001, this.grow), walk = sat(sp / 2);
    for (let i = 0; i < 4; i++) {
      const [n, side, z] = LIMBS[i], fore = z < 0, off = (i === 0 || i === 3 ? 0 : Math.PI), a = this.ph + off, up = Math.max(0, Math.cos(a)) * 0.24 * walk;
      let th, ph;
      if (dead) { th = 1.3; ph = 2.55; }
      else {
        const dx = 0.8, dy = by + SHY * this.sq - 0.1 - up, L = clamp(Math.hypot(dx, dy), FORE - UPPER + 0.03, UPPER + FORE - 0.03);
        th = Math.atan2(-dy, dx) + Math.acos(clamp((UPPER * UPPER + L * L - FORE * FORE) / (2 * UPPER * L), -1, 1));
        ph = Math.PI - Math.acos(clamp((UPPER * UPPER + FORE * FORE - L * L) / (2 * UPPER * FORE), -1, 1));
      }
      const sw = ((fore ? 0.4 : -0.4) + Math.sin(a) * 0.42 * walk) * (dead ? 0.4 : 1);
      b[n].scale.setScalar(gk); b[n].rotation.set(0, sw * side, th * side); b[n + '2'].rotation.set(0, 0, -ph * side); b[n + '3'].rotation.set(0, 0, -(th - ph) * side);
    }
    this.root.updateMatrixWorld(true);
  }
}

// ---- what it throws up
function lump(i) {
  const M = new Mesher(40 + i); M.at(0, 0, 0);
  if (i % 2) { M.ink(0xd9cfb4, SURF.plain, 0.06).box(0, 0, 0, 0.15, 0.02, 0.02).box(-0.16, 0, 0, 0.035, 0.035, 0.03).box(0.16, 0, 0, 0.035, 0.035, 0.03); }
  else for (const q of [[0, 0, 0, 0], [0.07, 0.03, 0.02, 1], [-0.05, 0.02, -0.05, 2]]) { M.at(q[0], q[1], q[2], q[3]); M.ink(0xd9a534, SURF.gilt, 0.04).drum(0, -0.012, 0, 0.07, 0.07, 0.024, 9, true); }
  const m = M.mesh('lump'); m.matrixAutoUpdate = true; m.castShadow = false; return m;
}
function spitOut(f, tg) {
  const m = f.mm, from = f.anim.mouth(new V3()), to = tg.centre(new V3()), t = from.distanceTo(to) / LUMP.speed * LUMP.lead; to.x += tg.vel.x * t; to.z += tg.vel.z * t;
  const v = Shots.aim(from, to, LUMP.speed, new V3(), LUMP.fall), fan = m.p2 ? [0, -LUMP.fan, LUMP.fan, -2 * LUMP.fan, 2 * LUMP.fan] : [0, -LUMP.fan, LUMP.fan];
  fan.forEach((off, i) => { const c = Math.cos(off), s = Math.sin(off), mesh = lump(i); mesh.position.copy(from); G.scene.add(mesh); m.spits.push({ p: from.clone(), v: new V3(v.x * c - v.z * s, v.y, v.x * s + v.z * c), mesh, n: ++f.swingN, x: f.pos.x, z: f.pos.z, t: 0 }); });
  say('mimic_spit', f.pos, 1); G.fx?.dust(from, 5);
}
function dropSpit(s) { s.mesh.parent?.remove(s.mesh); s.mesh.geometry.dispose(); }
function tickSpits(f, dt) {
  const L = f.mm.spits; if (!L.length) return; const zn = f.mm.zone, Z = Zones[zn];
  for (let i = L.length - 1; i >= 0; i--) {
    const s = L[i]; let done = false; s.t += dt;
    for (let k = 0; k < 2 && !done; k++) {
      s.v.y -= LUMP.fall * dt / 2; s.p.addScaledVector(s.v, dt / 2);
      for (const o of targets(f)) {
        if (o.dead || o.zone !== zn) continue; const dx = o.pos.x - s.p.x, dz = o.pos.z - s.p.z;
        if (dx * dx + dz * dz > (o.radius + 0.16) ** 2 || s.p.y < o.pos.y - 0.1 || s.p.y > o.pos.y + o.height + 0.1) continue;
        if (strike(f, o, LUMP, { n: s.n, charge: 1 }, s.p.clone(), s.x, s.z) !== 'dodge') { done = true; break; }
      }
      if (!done && (s.t > 4 || s.p.y < Z.groundAt(s.p.x, s.p.z, s.p.y + 0.6) + 0.05 || Z.blocked(s.p.x, s.p.y, s.p.z, 0.05))) { done = true; say('arrow_stick', s.p, 0.5); G.fx?.dust(s.p, 2); }
    }
    if (done) { dropSpit(s); L.splice(i, 1); } else { s.mesh.position.copy(s.p); s.mesh.rotation.x += dt * 9; s.mesh.rotation.z += dt * 6; }
  }
}

// ---- asleep, and waking
function wake(f, opened) {
  const m = f.mm, c = boxOf(f); if (!m.asleep) return;
  m.asleep = false; f.zone = m.zone; f.sight = MM.sees;
  if (c) { c.g.visible = false; c.shut = false; Zones[m.zone].remove(c.solid); if (SPOTS[c.i]) SPOTS[c.i].r = 0; }
  f.rig.root.visible = true; f.anim.size = 1; f.anim.lid = 0.02;
  f.aggro(true); f.cool = 0.5; G.boss = f; G.emit('boss', f);
  const tg = m.targetOf ? m.targetOf(f) : G.player;
  if (opened && tg) { f.yaw = f.yawTo(tg); f.begin(GRAB, tg, f.dist(tg)); } else { const a = f.startMove(ROUSE); a.rate = 1; }
  G.cam?.shake(0.3); G.fx?.dust(f.pos, 8);
}
function sleep(f) {
  const m = f.mm; for (const s of m.spits) dropSpit(s); m.spits.length = 0;
  Object.assign(m, { asleep: true, p2: false, hold: null, reelT: -9, stuckT: -9, hopT: 0, hopU: -1, spitT: -9, crushT: -9, chain: 0, twice: false, last: null, knocks: 0, knockT: -9, landed: 0, postWas: 0 });
  f.zone = ASLEEP; f.sight = 0; f.rate = 1; f.height = MIMIC.height; if (G.boss === f) G.boss = null;
  const c = boxOf(f); if (c) { c.g.visible = true; c.shut = true; if (c.solid.dead) { if (m.wild) c.solid.dead = false; else c.solid = Zones.gate.box(c.x, c.z, 0.55, 0.36, c.yaw, -1, 0.6); } if (SPOTS[c.i]) SPOTS[c.i].r = 2.1; }
  const a = f.anim; a.size = 1; a.grow = 0; a.stand = 0; a.lid = 0; for (const [n] of LIMBS) f.rig.bones[n].scale.setScalar(0.001);
}
function letGo(f, broke) {
  const m = f.mm, h = m.hold; if (!h) return; m.hold = null; if (f.act && f.act.def === HOLD) f.act = null;
  if (broke === 'torn') { f.cool = 0.5; say('mimic_snap', f.pos, 0.6); if (!h.o.dead) { h.o.vel.x += f.fx * 5; h.o.vel.z += f.fz * 5; } }
  else if (broke) { m.reelT = G.t + MM.reel; f.cool = MM.reel; say('mimic_shriek', f.pos, 0.6); }
  else { f.cool = 0.9; if (!h.o.dead) { h.o.vel.x += f.fx * 7; h.o.vel.z += f.fz * 7; } }
}
/* an honest chest opened: its lid lifts and what it holds is thrown out, as any chest's (game/play.js, `openChest`) */
function openHonest(c) {
  c.open = true; setFlag('open:cellar:' + c.i); say('chest', G.player.pos); if (SPOTS[c.i]) SPOTS[c.i].r = 0;
  G.emit('spill', 'chest:cellar:' + c.i, { x: c.x, y: 0, z: c.z, zone: 'gate', loot: c.fill.loot, gold: c.fill.gold, yaw: c.yaw, up: 0.5, wait: 0.3 }); G.emit('save');
}
/* every frame, whatever it is: the cellar shown or not, its lids, the offer of a chest taken up, the sleeper's breath
   and what wakes it, and what it has thrown still flying */
function tick(f, dt) {
  const m = f.mm, C = cellar; if (!C) return;
  C.group.visible = G.zone === 'gate'; if (G.zone !== 'gate') return;
  if (!spotsOut && G.started) { spotsOut = true; G.emit('built', 'gate', { spots: CELLAR.slots.map((q, i) => ({ x: CELLAR.x + q[0], z: CELLAR.z + q[1], r: 2.1, label: 'Open the chest', act: 'cellar', arg: i })) }); }
  for (const c of C.chests) if (c.open && c.k < 1) { c.k = Math.min(1, c.k + dt * 2.2); c.lid.rotation.x = (1 - (1 - c.k) ** 3) * 1.9; }
  const pr = G.prompt, p = G.player;
  if (pr && pr.type === 'spot' && pr.s.act === 'cellar') {
    const c = C.chests[pr.s.arg]; SPOTS[c.i] = pr.s;
    if (c.open || (c.mimic && !m.asleep)) pr.s.r = 0;
    else if (Input.pressed('interact') && G.control && !G.paused && p && !p.dead && p.mode === 'move') { if (c.mimic) wake(f, true); else openHonest(c); }
  }
  tickSpits(f, dt);
  if (!m.asleep || f.dead) return;
  doze(f, C.chests[m.slot], C, dt);
}
/* asleep: the breath in its lid, a creak now and then for one who stands near, and what wakes it. `c` is the chest it
   is (where, and its lid); `st` keeps the time to its next creak */
function doze(f, c, st, dt) {
  const p = G.player, y = c.y || 0, br = Math.max(0, Math.sin(G.t * 1.85)); c.lid.rotation.x = 0.02 * br * br;
  st.creakT -= dt; if (st.creakT <= 0) { st.creakT = 7 + Math.random() * 6; if (p && Math.hypot(p.pos.x - c.x, p.pos.z - c.z) < 7) say('mimic_creak', _a.set(c.x, y + 0.3, c.z), 0.5); }
  /* a blade swung at it, or a shot come near it, wakes it where it stands */
  if (p && !p.dead && p.act && p.hitting() && Math.hypot(p.pos.x - c.x, p.pos.z - c.z) < 2.3 && Math.abs(p.pos.y - y) < 1.6 && (c.x - p.pos.x) * p.fx + (c.z - p.pos.z) * p.fz > 0.6) return wake(f, false);
  for (const s of Shots.flying) if (s.att && s.att.team !== 'foe' && s.zone === f.mm.zone && Math.hypot(s.p.x - c.x, s.p.z - c.z) < MM.wake && s.p.y < y + 1.6 && s.p.y > y - 1) return wake(f, false);
}
/* One placed in the world (game/mimics.js; Session 3435): the chest it is, where it stands. It is the kind of chest
   that what it has swallowed would make an honest one (game/loot.js, `chestKind`), drawn with the same small wrongs
   as the cellar's, a few degrees off the square of its place; it is solid as a chest is, and offered as one
   (game/play.js reads `f.lair`: where, and whether it is still shut). Nothing of the cellar is touched by it */
const kindOf = (id) => { try { return chestKind(hoard(id)); } catch (e) { return 'bound'; } };
/* `lose`, `after`: with its mark this far off (or dead, or gone) for this long, it gives the fight up */
const WILD = { lose: 45, after: 4 };
function lairUp(f, o) {
  const Z = Zones[o.zone], y = Z.groundAt(o.x, o.z, 1e9), d = disguise(f.mm.kind), yaw = o.yaw, solid = lairSolid(o.wild); solid.dead = false;
  d.g.position.set(o.x, y, o.z); d.g.rotation.y = yaw; d.g.visible = false; G.scene.add(d.g);
  f.lair = { x: o.x, y, z: o.z, yaw, zone: o.zone, lostT: 0, g: d.g, lid: d.lid, shut: true, creakT: 4, solid, open() { if (f.mm.asleep && !f.dead) wake(f, true); } };
}
function lairDown(f) {
  const c = f.lair; if (!c) return; f.lair = null;
  Zones[c.zone].remove(c.solid); c.g.parent?.remove(c.g); c.g.traverse((q) => { if (q.geometry) q.geometry.dispose(); });
}
/* every frame, for one in the world: its chest shown where it is a chest and you are in its zone; what it has thrown;
   asleep, its breath and what wakes it; and, gone home with nobody left to fight, a chest again, whole */
function tickWild(f, dt) {
  const m = f.mm, c = f.lair; if (!c) return;
  const here = G.zone === c.zone; c.g.visible = here && m.asleep && !f.dead; if (!here) return;
  tickSpits(f, dt);
  if (f.dead) return;
  if (m.asleep) { c.lostT = 0; return doze(f, c, c, dt); }
  /* its own mind keeps the fight (`think`), so the leash every other enemy is on never draws it off: it is done here.
     It does not walk home. It is simply a chest in its place again, shut and whole, as one who comes back will find it */
  const tg = m.targetOf ? m.targetOf(f) : G.player;
  if (!tg || tg.dead || tg.zone !== c.zone || f.dist(tg) > WILD.lose) { c.lostT += dt; if (c.lostT > WILD.after) f.reset(); } else c.lostT = 0;
}
const boxOf = (f) => (f.mm.wild ? f.lair : cellar && cellar.chests[f.mm.slot]);

// ---- its mind (the row's `think`: asked each frame before the fight's own; true when it has seen to itself)
const start = (f, mv) => { const a = f.startMove(mv); a.rate = f.rate; a.did = false; f.vel.x *= 0.3; f.vel.z *= 0.3; return a; };
function mind(f, dt, tg, d) {
  const m = f.mm; if (m.asleep) return true;
  if (f.mode === 'hurt' || f.mode === 'stagger') { if (m.hold) letGo(f, true); m.hopU = -1; m.chain = 0; m.twice = false; return false; }
  if (f.ai !== 'fight' || !tg) { if (m.hold) letGo(f, false); m.hopU = -1; return false; }
  if (!G.boss) G.boss = f;
  /* one it holds: kept at its teeth, chewed, and thrown down. A roll is out of it at once and leaves it reeling; torn
     at with the weapon hand it lets go only after `blows` presses, and leaves nothing open (Session 3563: two clicks
     broke it, and paid the one who clicked 1.2 s of free blows) */
  const h = m.hold;
  if (h) {
    const o = h.o, was = h.t; h.t += dt;
    if (o.dead || o.zone !== f.zone) { letGo(f, false); return true; }
    const mine = o === G.player; if (mine && (Input.pressed('attack') || Input.pressed('heavy'))) h.presses++;
    if (o.mode === 'roll' || o.iframe || (mine && Input.pressed('dodge'))) { letGo(f, true); return true; }
    if (h.presses >= MM.blows) { letGo(f, 'torn'); return true; }
    if (mine && (o.mode === 'move' || o.mode === 'attack' || o.mode === 'hurt')) { o.act = null; o.block = false; o.mode = 'hurt'; o.mt = Math.max(o.mt, 0.1); }   /* in its teeth there is no swinging: under 0.12 s a roll still answers (actors/player.js) */
    const hx = f.pos.x + f.fx * 1.05, hz = f.pos.z + f.fz * 1.05; o.pos.x = damp(o.pos.x, hx, 20, dt); o.pos.z = damp(o.pos.z, hz, 20, dt); o.vel.x = 0; o.vel.z = 0; f.vel.x = damp(f.vel.x, 0, 9, dt); f.vel.z = damp(f.vel.z, 0, 9, dt);
    for (const at of MM.chew) if (was < at && h.t >= at) { strike(f, o, CHEW, { n: ++f.swingN, charge: 1 }, o.centre(new V3())); say('mimic_snap', f.pos, 0.6); }
    if (f.act) f.runMove(dt);
    if (h.t >= MM.spat || !f.act) letGo(f, false);
    return true;
  }
  /* under half: the arms, once, when nothing else is in hand */
  if (!m.p2 && f.hp < f.hpMax * MM.half && !f.act) { m.p2 = true; f.rate = MM.rate; f.height = 1.9; start(f, SPROUT); say('mimic_shriek', f.pos, 1); G.cam?.shake(0.4); return true; }
  parking(f, tg, d, dt, PARKED);
  if (f.act) { acting(f, dt, tg, d); return true; }
  const want = f.yawTo(tg), near = d - tg.radius, open = G.t < m.reelT || G.t < m.stuckT;
  if (open) { f.vel.x = damp(f.vel.x, 0, 9, dt); f.vel.z = damp(f.vel.z, 0, 9, dt); m.hopU = -1; return true; }
  f.yaw = dampAngle(f.yaw, want, f.turn * (m.p2 ? 1.5 : 1), dt);
  /* struck twice on the shut box: it bites back before a third swing is over, or, stood on long enough, clears them off */
  if (m.knocks >= MM.knocks && G.t - m.knockT < MM.within && near < 2.3 && !tg.down) {
    m.knocks = 0; m.hopU = -1; m.chain = 0;
    if (clearingDue(f, PARKED)) { cleared(f); start(f, BURST); return true; }
    const a = f.begin(rng('back:' + f.id + ':' + f.swingN + ':' + S.w.day).chance(0.5) ? CLAMP : SNAP, tg, d); a.did = false; return true;
  }
  if (f.cool <= 0 && f.aiT > 0.3 && !tg.down) {   /* one it has thrown down is not struck at again until they are up */
    /* one who has stood on it and kept swinging is cleared off it; and now and then it is shown unasked (PARKED) */
    if (!m.chain && near < 2.6 && m.last !== BURST && clearingDue(f, PARKED)) { cleared(f); m.hopU = -1; start(f, BURST); return true; }
    const R = rng('ai:' + f.id + ':' + f.swingN + ':' + S.w.day), can = [];
    if (m.chain) can.push(m.chain);
    else if (near < 2.3) { can.push(SNAP, CLAMP); if (G.t >= m.crushT) can.push(CRUSH); if (m.last === SNAP) can.push(SLAM); }
    else if (near < 4.4) { can.push(LASH, SLAM); if (G.t >= m.crushT) can.push(CRUSH); }
    else { if (near < 6.6) can.push(SLAM); if (near < CRUSH.far && G.t >= m.crushT) can.push(CRUSH); if (near < 18 && G.t >= m.spitT) can.push(SPIT, SPIT); }
    const pick = can.filter((q) => q !== m.last || m.chain === q), mv = pick.length ? R.pick(pick) : can.length ? can[0] : null;
    if (mv) {
      m.hopU = -1; const a = mv.hit ? f.begin(mv, tg, d) : start(f, mv); a.did = false;
      if (mv === SLAM) say('mimic_shriek', f.pos, 0.8); else if (mv === SPIT) m.spitT = G.t + MM.spitCd * (m.p2 ? MM.quick : 1); else if (mv === CRUSH) m.crushT = G.t + MM.crushCd * (m.p2 ? MM.quick : 1); else if (mv === LASH) say('mimic_creak', f.pos, 0.9);
      m.twice = !m.chain && m.p2 && mv === SLAM; m.chain = 0;
      return true;
    }
  }
  /* between blows: asleep it could not walk, and awake it hops; on its arms it runs, and goes round one it waits on */
  let vx = 0, vz = 0; const fx = -Math.sin(want), fz = -Math.cos(want);
  if (m.p2) {
    const wait = f.cool > 0.25, ring = wait ? 3.4 : MM.stop, go = near > ring + 0.4 ? 1 : near < ring - 0.6 ? -0.6 : 0; m.hopU = -1;
    m.strafeT -= dt; if (m.strafeT <= 0) { m.strafeT = 1.2 + f.turns() * 1.6; m.strafe = -m.strafe; }
    const sd = wait ? m.strafe * 0.7 : 0; vx = (fx * go + fz * -sd) * MM.scuttle; vz = (fz * go + fx * sd) * MM.scuttle;
  } else if (near > MM.stop) {
    m.hopT += dt; const u = (m.hopT % MM.hop[0]) / MM.hop[1];
    if (u < 1) { vx = fx * MM.hop[2]; vz = fz * MM.hop[2]; m.hopU = u; } else { if (m.hopU >= 0) { say('block', f.pos, 0.22); G.fx?.dust(f.pos, 3); } m.hopU = -1; }
  } else { m.hopU = -1; m.hopT = 0; }
  f.vel.x = damp(f.vel.x, vx, 14, dt); f.vel.z = damp(f.vel.z, vz, 14, dt);
  return true;
}
function acting(f, dt, tg, d) {
  const m = f.mm, a = f.act, df = a.def, pose = df.pose, want = f.yawTo(tg);
  if (pose === 'burst') burst(f, a, df, tg, dt);
  else if (df.hit) {
    /* as any foe's blow is aimed (actors/foes.js): it follows its mark until just before, and a heavy one creeps */
    const t0 = df.lunge ? Math.min(df.lunge[0], df.hit[0]) : df.hit[0];
    if (a.t < t0 - 0.1) f.yaw = dampAngle(f.yaw, want, f.turn * (a.t < t0 - 0.32 ? 1.6 : 0.5), dt);
    if (a.hold) a.rate = f.rate * (a.t >= a.hold[0] && a.t < a.hold[1] ? a.hold[2] : 1);
  } else if (pose === 'crush') {
    if (a.t < df.up) { f.yaw = dampAngle(f.yaw, want, f.turn * 1.5, dt); f.vel.x = damp(f.vel.x, 0, 12, dt); f.vel.z = damp(f.vel.z, 0, 12, dt); }
    else if (a.t < df.land) {
      if (!a.to) {
        /* where it comes down is settled as it leaves, and shown: a ring on the floor for as long as it is in the air */
        let tx = tg.pos.x + tg.vel.x * 0.2 - f.pos.x, tz = tg.pos.z + tg.vel.z * 0.2 - f.pos.z; const l = Math.hypot(tx, tz) || 1, k = Math.min(1, df.far / l); tx *= k; tz *= k;
        a.to = { x: f.pos.x + tx, z: f.pos.z + tz }; if (groundMarks()) G.fx?.ring(a.to.x, f.pos.y, a.to.z, df.r, 0xff5030, (df.land - df.up) / a.rate + 0.1); say('mimic_spit', f.pos, 0.6);
      }
      const left = Math.max(0.02, (df.land - a.t) / a.rate); f.vel.x = (a.to.x - f.pos.x) / left; f.vel.z = (a.to.z - f.pos.z) / left; const sp = Math.hypot(f.vel.x, f.vel.z); if (sp > 16) { f.vel.x *= 16 / sp; f.vel.z *= 16 / sp; }
    } else {
      f.vel.x = damp(f.vel.x, 0, 20, dt); f.vel.z = damp(f.vel.z, 0, 20, dt);
      if (!a.did) { a.did = true; G.fx?.ring(f.pos.x, f.pos.y, f.pos.z, df.r, 0xffa050, 0.5); say('boss_slam', f.pos, 0.8); G.cam?.shake(0.5); blast(f, f.pos.x, f.pos.z, df.r, QUAKE, a); }
    }
  } else if (pose === 'spit') { if (a.t < df.at - 0.1) f.yaw = dampAngle(f.yaw, want, f.turn * 1.5, dt); f.vel.x = damp(f.vel.x, 0, 12, dt); f.vel.z = damp(f.vel.z, 0, 12, dt); if (!a.did && a.t >= df.at) { a.did = true; spitOut(f, tg); } }
  else { f.vel.x = damp(f.vel.x, 0, 12, dt); f.vel.z = damp(f.vel.z, 0, 12, dt); }
  const moved = df.noHit && ((pose === 'crush' && a.t >= df.up && a.t < df.land) || !!a.chasing), vx = f.vel.x, vz = f.vel.z;
  const alive = f.runMove(dt); if (moved) { f.vel.x = vx; f.vel.z = vz; }
  if (!alive) {
    const R = rng('gap:' + f.id + ':' + f.swingN + ':' + S.w.day), q = m.p2 ? MM.quick : 1;
    const fed = m.landed === a.n, gape = fed ? 0 : (GAPE[df.name] || [0, 0])[m.p2 ? 1 : 0]; m.knocks = 0;
    f.cool = R.range(f.k.gap[0], f.k.gap[1]) * q * (fed ? MM.fed : 1); f.mode = 'move'; m.last = df;
    if (gape && !(df === LASH && m.p2 && d - tg.radius < 2.6)) { m.reelT = G.t + gape; f.cool = gape + 0.1; return; }
    if (df === SLAM) { const st = fed ? 0.25 : MM.stuck[m.p2 ? 1 : 0]; m.stuckT = G.t + st; f.cool = st + 0.15; if (m.twice) { m.twice = false; m.chain = SLAM; f.cool = st; } }
    else if (df === LASH && m.p2 && d - tg.radius < 2.6) { m.chain = SNAP; f.cool = 0.12; }
    else if (df === ROUSE || df === SPROUT) f.cool = 0.25;
    else if (df === GRAB) f.cool = 0.6;
    else if (df === BURST) f.cool = a.bit ? 0.9 : 0.35;
  }
}
MIMIC.think = mind;
/* the bite that began it has landed: it has them */
G.on('hit', (att, tgt, dmg, def) => { if (att.mm && att.act && !def.shot) att.mm.landed = att.act.n; if ((def === GRAB || def === CLAMP) && att.mm && !att.dead && !tgt.dead) { att.mm.hold = { o: tgt, t: 0, presses: 0 }; const a = att.startMove(HOLD); a.rate = 1; } });

/* its body and what it keeps, onto a foe just made (actors/foes.js, where bodies are picked), and the cellar put up
   round it. `o` is its row: which of the three chests it is */
const soft = (f) => f.mode === 'stagger' || G.t < f.openT || G.t < f.mm.reelT || G.t < f.mm.stuckT || !!(f.act && f.act.def.soft);
export function attachMimic(f, T, o, targetOf) {
  const wild = !!o.wild;
  f.mm = { slot: o.chest ?? 1, wild, zone: wild ? o.zone : 'gate', kind: wild ? kindOf(o.id) : 'bound', asleep: true, p2: false, hold: null, reelT: -9, stuckT: -9, hopT: 0, hopU: -1, spitT: -9, crushT: -9, chain: 0, twice: false, last: null, knocks: 0, knockT: -9, landed: 0, postWas: 0, spits: [], strafe: T() < 0.5 ? 1 : -1, strafeT: 0, targetOf };
  f.rig = buildMimic(f.mm.kind); f.anim = new MimicAnim(f.rig, f, T); f.heavies = false; f.wide = () => soft(f);   /* open to a blow: PRESSED, actors/clearing.js (Session 3596) */
  if (wild) lairUp(f, o); else { dropCellar(); cellar = buildCellar(f.mm.slot); } f.zone = ASLEEP;
  const update = f.update.bind(f); f.update = (dt) => { if (wild) tickWild(f, dt); else tick(f, dt); f.armor = soft(f) ? 0 : MM.shut; f.mm.postWas = f.post; update(dt); };
  /* a blow that lands on it while it holds someone breaks the hold */
  const hurt = f.onHurt.bind(f); f.onHurt = (from, def, kx, kz) => {
    const m = f.mm;
    if (m.hold) letGo(f, true);
    else if (f.armor > 0) {
      /* on the shut box: it rings, most of the weight is turned too, and the blows by hand are counted */
      say('block', f.pos, 0.6); G.fx?.spark(_a.set(f.pos.x - kx * f.radius, f.pos.y + 0.7, f.pos.z - kz * f.radius), 'block', 8);
      if (f.post < f.postMax && f.post > m.postWas) f.post = m.postWas + (f.post - m.postWas) * MM.keeps; m.postWas = f.post;
      if (!(def.shot || def.spell || def.word)) { m.knocks = G.t - m.knockT < MM.within ? m.knocks + 1 : 1; m.knockT = G.t; }
    }
    hurt(from, def, kx, kz);
  };
  const die = f.onDie.bind(f); f.onDie = (from, kx, kz) => {
    letGo(f, false); die(from, kx, kz); f.mm.stuckT = f.mm.reelT = -9;
    const hd = hoard(f.id); G.emit('spill', 'chest:' + f.id + ':' + S.w.day, { x: f.pos.x, y: f.pos.y, z: f.pos.z, zone: f.zone, loot: foundLoot(hd.loot, f.id, 2.5) /* (Session 3950) */, gold: hd.gold, yaw: f.yaw, up: 0.5, wait: 0.6 });
  };
  const reset = f.reset.bind(f); f.reset = () => { f.zone = f.mm.zone; reset(); sleep(f); };
  const dispose = f.dispose.bind(f); f.dispose = () => { for (const s of f.mm.spits) dropSpit(s); f.mm.spits.length = 0; for (const w of f.rig.wood) w.geometry.dispose(); if (wild) lairDown(f); else dropCellar(); dispose(); };
}
