/* global THREE */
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
// A plain blow does not stop a blow of his (`poise`), and a heavy one stops him only once in five seconds, so one who
// only swings trades with him and loses, and is then swept. What shakes him: a parry (his hews), any blow landed after
// he has missed, and the call.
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
import { lambert, mergeGeos } from '../render/shared.js';
import { Zones } from '../world/collide.js';
import { rng, angDelta } from '../core/util.js';
import { parking, clearingDue, cleared, clearBlow, pressed, answered } from './clearing.js';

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
const CALL = { ...TWO, name: 'ch_call', keys: [[0, 0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0, 0], [0.45, 0.1, 1.84, 0.04, 0, 1, 0.12, 0, -0.1, 0], [1.5, 0.1, 1.84, 0.04, 0, 1, 0.12, 0, -0.1, 0], [1.66, 0.16, 1.56, -0.26, -0.03, 0.98, -0.1, 0, -0.06, 0.01] /* (lowered out before him, and not down his own collar; Session 4094) */, [1.85, 0.26, 1.02, -0.30, -0.10, 0.80, -0.60, 0, 0, 0.03]], dur: 1.85, hit: NEVER, noHit: true, lunge: [0.04, 0.44, -2.6], slip: true, at: 0.5, voice: 1 };

/* PARKED ON (actors/clearing.js): within 2.2 m of him with a blow by hand landed in the last 1.6 s, for 1.5 s (it was 2).
   PRESSED (Session 3576, there): on the third quick swing (a greatsword's second: Session 3596) he waits
   no longer for his next run of blows. Two considered
   ones do not hurry him */
export const PARKED = { within: 2.2, swung: 1.6, secs: 1.5, cools: 0.5, again: 5.5, rare: 16, chance: 0.12, knocks: 3, knock: 0.6, keeps: 0.4, earned: 2.5, missed: 2.4, steady: 5, trade: 1.7 };
/* `call`: the share of his health at which he calls, once. `men`: how many answer. `rate`: his pace after it.
   `wait`: seconds between his runs of blows, before and after. `drink`: a flask drunk this near is rushed */
export const CHIEF = { call: 0.6, men: 2, apart: 6, quit: 30, rate: 1, backed: 7, lets: 2, wait: [[1.0, 1.7], [1.0, 1.7]], drink: 9, sees: 0.16, woken: 30 };
const RUNS = [
  { near: [[[HEW, BACKHEW], 4], [[HEW], 2], [[SPLIT], 2], [[BACKHEW, HEW], 1]], far: [[[RUSH], 3], [[RUSH, BACKHEW], 1]] },
  { near: [[[HEW, BACKHEW, SPLIT], 3], [[HEW, BACKHEW], 2], [[BACKHEW, HEW, BACKHEW], 2], [[SPLIT], 2]], far: [[[RUSH, BACKHEW], 3], [[RUSH, HEW, BACKHEW], 2]] },
];
const weighted = (R, list) => { let n = 0; for (const q of list) n += q[1]; let u = R() * n; for (const q of list) { u -= q[1]; if (u < 0) return q[0]; } return list[0][0]; };

/* bare head, a full beard, rust-red under black iron, a wolf's pelt: the biggest man in the fort */
export const CHIEF_LOOK = { skin: 0xa87a58, hair: 0x2a1d14, hairStyle: 'short', beard: 0x2a1d14, beardFull: true, tunic: 0x6a2a1e, armour: 0x2e2c2c, sleeve: 0x5a241a, trousers: 0x2a2420, boots: 0x1c1410, leather: 0x1c1410, trim: 0x8a6a2a, pauldron: 0x3a3a3c, bracer: 0x2c2a2a, gauntlet: 0x2c2a2a, greaves: 0x2c2a2a, greavesTrim: 0x4a4a4c, bulk: 1.36, shoulders: 1.3, limb: 1.2, span: 1.25 };
const PELT = { color: 0x6e6a62, trim: 0x3c3934, length: 0.92, width: 0.36 };
const FUR = [0x8a867d, 0x736f67, 0x9c978c, 0x5c5850], SPINE = 0x2f2c29, BRASS = 0xc09a3c, IRON = 0x8d9299;
/* What he wears that the rig does not build (Session 3511, the parent's note on the first pictures: "an outlaw of
   ordinary size in a dark coat with a flat grey sheet on his back"). Three rigid pieces, each on a bone: a wolf's head
   worn as a hood, ears up and the upper jaw over his brow, and a beard in one braid ringed with iron (head); the
   pelt's shoulders as a thick shag of tufts, dark down the spine, its forepaws crossed on his chest (chest); and a
   belt hung with the buckles of men he has taken things from (hips). The cloth below the shoulders is the game's
   cloak, coloured as fur and its hem cut to a broken edge. */
function dress(f, cape) {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tint = (g, hex, k = 1) => { const c = new THREE.Color(hex).multiplyScalar(k), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
  const box = (w, h, d, x, y, z, hex, rx = 0, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); return tint(g, hex); };
  const ball = (rx, ry, rz, x, y, z, hex) => { const g = new THREE.SphereGeometry(1, 9, 6); g.scale(rx, ry, rz); g.translate(x, y, z); return tint(g, hex); };
  /* a tuft: a four-sided spike of fur, its point laid `out` (a unit vector) and down */
  const tuft = (x, y, z, ox, oy, oz, len, wide, hex) => { const g = new THREE.ConeGeometry(wide, len, 4, 1); g.translate(0, len / 2, 0); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(ox, oy, oz).normalize()); g.applyQuaternion(q); g.translate(x, y, z); return tint(g, hex, 0.85 + rnd() * 0.3); };
  const fur = () => FUR[Math.floor(rnd() * FUR.length)];
  const put = (bone, parts) => { const m = new THREE.Mesh(mergeGeos(parts), lambert({ vertexColors: true }, { key: 'chiefdress' })); m.castShadow = true; f.rig.bones[bone].add(m); return m; };
  const k = CHIEF_LOOK.bulk, sh = CHIEF_LOOK.shoulders * CHIEF_LOOK.span, made = [];
  /* the head: bone at 1.58 */
  const head = [ball(0.118, 0.11, 0.132, 0, 0.165, 0.022, FUR[3]), box(0.082, 0.05, 0.13, 0, 0.215, -0.15, FUR[0], 0.2), box(0.06, 0.02, 0.1, 0, 0.183, -0.155, 0xd8d2c0, 0.2), box(0.036, 0.03, 0.03, 0, 0.2, -0.218, 0x15120f, 0.2), box(0.02, 0.016, 0.012, 0.042, 0.238, -0.1, 0x15120f), box(0.02, 0.016, 0.012, -0.042, 0.238, -0.1, 0x15120f)];
  for (const sx of [1, -1]) { head.push(tuft(0.068 * sx, 0.24, 0.03, 0.25 * sx, 1, 0.1, 0.1, 0.034, FUR[0]), tuft(0.068 * sx, 0.25, 0.024, 0.25 * sx, 1, 0.1, 0.06, 0.018, 0x2a2624)); for (const y of [0.215, 0.19]) head.push(tuft(0.03 * sx, y - 0.012, -0.2, 0, -1, -0.15, 0.03, 0.007, 0xe8e2d0)); }
  for (let i = 0; i < 26; i++) { const a = (rnd() - 0.5) * 3.4, y = 0.06 + rnd() * 0.17; head.push(tuft(Math.sin(a) * 0.112, y, 0.022 + Math.cos(a) * 0.126, Math.sin(a) * 0.7, -1, Math.cos(a) * 0.7, 0.07 + rnd() * 0.04, 0.026, Math.abs(a) < 0.5 ? SPINE : fur())); }
  /* the braid: four knots down from the chin, an iron ring between each */
  for (let i = 0; i < 4; i++) { const y = -0.045 - i * 0.05; head.push(box(0.05 - i * 0.007, 0.046, 0.042 - i * 0.005, 0, y, -0.098 - i * 0.004, CHIEF_LOOK.beard)); if (i) head.push(box(0.05 - i * 0.006, 0.012, 0.044 - i * 0.005, 0, y + 0.026, -0.098 - i * 0.004, IRON)); }
  made.push(put('head', head));
  /* the shoulders and the back: bone at 1.27. The shag lies on a dark hide, thicker over the right shoulder */
  const ax = 0.2 * sh, back = 0.17 * k, chest = [ball(ax + 0.11, 0.085, back + 0.03, 0, 0.205, 0.035, FUR[1]), ball(ax + 0.02, 0.2, 0.07, 0, 0.02, back + 0.005, FUR[1])];
  for (let i = 0; i < 150; i++) {
    const u = rnd() * 2 - 1, v = rnd(), x = u * (ax + 0.1) * (1 - v * 0.25), top = v < 0.42;
    const y = top ? 0.2 + 0.07 * (1 - u * u) - v * 0.1 : 0.2 - (v - 0.3) * 0.58, z = top ? 0.02 + (v / 0.42) * (back + 0.02) - 0.1 * (1 - Math.abs(u)) * (v < 0.15 ? 1 : 0) : back + 0.035 - (v - 0.42) * 0.03;
    chest.push(tuft(x, y, z, u * 0.5, top ? -0.35 : -1, top ? 0.5 : 0.55, 0.08 + rnd() * 0.05, 0.046 + rnd() * 0.016, Math.abs(u) < 0.13 ? SPINE : fur()));
  }
  for (const sx of [1, -1]) {
    for (let i = 0; i < 14; i++) { const a = rnd() * Math.PI * 2; chest.push(tuft(sx * (ax + 0.06) + Math.cos(a) * 0.06, 0.23 + rnd() * 0.03, Math.sin(a) * 0.09, sx * 0.9 + Math.cos(a) * 0.3, -0.5, Math.sin(a) * 0.6, 0.11 + rnd() * 0.06, 0.04, fur())); }
    /* a forepaw down from each shoulder to cross on the breastbone, three pale claws on each */
    for (let i = 0; i < 5; i++) { const t = i / 4; chest.push(box(0.072, 0.07, 0.04, sx * (ax - 0.02) * (1 - t) - sx * 0.03 * t, 0.21 - t * 0.17, -(0.1 + t * (0.16 * k - 0.1)) - 0.02, i === 4 ? FUR[3] : FUR[i % 2], 0, sx * 0.75)); }
    for (let c = -1; c <= 1; c++) chest.push(tuft(-sx * 0.045 + c * 0.018, 0.015, -0.16 * k - 0.03, -sx * 0.3, -1, -0.2, 0.035, 0.008, 0xe8e2d0));
  }
  made.push(put('chest', chest));
  /* the belt: bone at 0.98. Seven buckles round the front, no two alike */
  const hips = [], metals = [BRASS, IRON, 0x9a6a3a, BRASS, 0xb8bcc2, 0x9a6a3a, IRON];
  for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.36, x = Math.sin(a) * 0.19 * k, z = -Math.cos(a) * 0.135 * k - 0.012, w = 0.04 + (i % 3) * 0.008; const g = new THREE.BoxGeometry(w, 0.05 - (i % 2) * 0.01, 0.014); g.rotateY(-a); g.translate(x, 0.075 - (i % 2) * 0.012, z); hips.push(tint(g, metals[i])); const hgt = new THREE.BoxGeometry(0.012, 0.06, 0.008); hgt.rotateY(-a); hgt.translate(x, 0.115, z + 0.004); hips.push(tint(hgt, CHIEF_LOOK.leather)); }
  made.push(put('hips', hips));
  /* the cloth of it: darker down the spine, mottled, and every other square of the hem cut away */
  const g = cape.mesh.geometry, col = g.attributes.color, W = 6, H = 8, idx = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const c = new THREE.Color(i === 2 || i === 3 ? SPINE : fur()).multiplyScalar(0.8 + rnd() * 0.35 - (j === H - 1 ? 0.2 : 0)); col.setXYZ(j * W + i, c.r, c.g, c.b); if (j < H - 1 && i < W - 1 && !(j === H - 2 && i % 2 === 0)) { const q = j * W + i; idx.push(q, q + W, q + 1, q + 1, q + W, q + W + 1); } else if (j === H - 2 && i < W - 1) { const q = j * W + i; idx.push(q, q + W + (i % 4 ? 1 : 0), q + 1); } }
  g.setIndex(idx); col.needsUpdate = true;
  /* hung from further back than a cloak is: his back is half as deep again */
  cape.pin = (i, out) => { const u = (i / (W - 1)) * 2 - 1; return out.set(u * cape.wide, 0.16 - 0.03 * u * u, back + 0.03 - 0.05 * u * u).applyMatrix4(f.rig.bones.chest.matrixWorld); };
  return made;
}
/* the lit edge of the axe: along the bit, either face */
const EDGE = [[0, -0.34, -1.25, 0, -0.34, -0.95, 0.06]];

/* his row in KINDS (actors/foes.js). `poise`: a plain blow does not stop one of his */
export const CHIEFTAIN = {
  hp: 370, power: 13, posture: 120, armor: 0.22, poise: 1, scale: 1.36, height: 2.4, radius: 0.5, mass: 1.7, walk: 1.5, run: 4.6, fight: 2.3, hurry: 4.6, turn: 6, sight: 18, leash: 46, keep: 1.4, gap: [1, 1],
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
  /* they came for him: when he falls they break off and go back the way they came, and are gone once they are out of
     the fort (or after `quit` seconds, wherever they have got to). One struck as he goes turns and fights. */
  const step = e.update.bind(e); let left = 0;
  e.update = (dt) => {
    if (f.dead && !e.dead && !left) { left = G.t; e.band = 'left'; e.sight = 0; e.leash = 0; e.release?.(); if (e.ai === 'fight') { e.ai = 'return'; e.act = null; } }
    step(dt);
    if (left && !e.dead && e.ai !== 'fight' && (e.distHome() < 3 || G.t - left > CHIEF.quit)) { e.dead = true; e.rig.root.visible = false; const i = G.foes.indexOf(e), j = G.actors.indexOf(e); if (i >= 0) G.foes.splice(i, 1); if (j >= 0) G.actors.splice(j, 1); e.dispose?.(); }
  };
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
  if (m.wait > 0 && !pressed(f, PARKED)) return false;
  answered(f);
  if (reach <= HEW.range) m.seq = weighted(R('run'), RUNS[ph].near).slice();
  else if (reach <= RUSH.range && d >= RUSH.minRange && !Zones[f.zone].via?.(f.pos, tg.pos, f)) m.seq = weighted(R('far'), RUNS[ph].far).slice();
  return false;
}
/* His arms, kept out of his own body (Session 3537). Michael, 24 Dec 2026: "his left arm tends to phase into his core /
   body quite often, which looks odd. Can we make sure his arms are well accounted for on his attack animations?" Every
   pose in the game is written for a plain man: a hand a hand's breadth before a chest 13 cm deep. His is 17, with a
   pelt's paws and a belt of buckles on it, and his arms are half as thick again, so the off hand on the haft lay in
   his belly and its elbow, carried down and back as a plain man's is, behind his ribs.
   `BODY` is his own volume, in the lengths of his rig before it is scaled: the torso an ellipse about the chest
   bone's axis, the head and hood a ball, each thigh and shin a rod. `clearArms` is asked by the animator for each arm
   as it is solved (`anim.clear`, one line there), and answers with where the hand goes and where the elbow is
   carried:
     the hand is left where the pose asks when the arm is clear with the elbow somewhere a man carries one (down and
       back, out to the side, out and forward, high);
     an off hand on the haft slides along it first, toward the other hand and then past it to the head's side, where
       the haft is further from him;
     and only then is a hand moved, straight out from his middle, a few centimetres at a time. The axe goes with the
       right hand, so its hand is moved only for an arm or a haft that is inside him.
   What it finds is eased toward (`BODY.ease` a second), so nothing snaps. It changes no blow: when one lands, how far
   it reaches from his feet and what it does are the move's, and the blade is carried at most `BODY.most` further out. */
export const BODY = { deep: 0.125, wide: 0.186, belly: 0.156, front: 0.05, back: 0.03, top: 0.21, foot: -0.42, head: [0, 0.12, 0, 0.135], thigh: 0.085, shin: 0.06, arm: 0.07, hand: 0.06, haft: 0.03, upper: 0.5, most: 0.2, lead: 0.25, mid: 0.02, across: 0.22, ease: 14, ARM: 0.28, FORE: 0.26 /* the animator's own two lengths (actors/anim.js) */ };
const V3 = THREE.Vector3, _i = new THREE.Matrix4(), _q = new V3(), _a = new V3(), _b = new V3(), _d = new V3(), _e = new V3(), _u = new V3(), _w = new V3(), _el = new V3(), _tc = new V3(), _rd = new V3(), _pl = new V3(), _tc2 = new V3(), _qt = new THREE.Quaternion();
/* how far outside his body a point of the world is, in his rig's metres (negative: inside); `pad` is the thickness of what is there */
const _ic = new THREE.Matrix4(), _ih = new THREE.Matrix4();
export function outside(rig, w, pad, legs) { _ic.copy(rig.bones.chest.matrixWorld).invert(); _ih.copy(rig.bones.head.matrixWorld).invert(); return out1(rig, w, pad, legs); }
/* the same, with the chest's and the head's frames already read into `_ic` and `_ih` */
function out1(rig, w, pad, legs) {
  const b = rig.bones, k = CHIEF_LOOK.bulk, sh = CHIEF_LOOK.shoulders, sc = rig.root.scale.x; let out = 9;
  _q.copy(w).applyMatrix4(_ic);
  if (_q.y <= BODY.top && _q.y >= BODY.foot) { const a = k * (_q.y < -0.05 ? BODY.belly : BODY.wide * sh) + pad, c = k * BODY.deep + pad + (_q.z < 0 ? BODY.front : BODY.back); out = (Math.sqrt((_q.x / a) ** 2 + (_q.z / c) ** 2) - 1) * Math.min(a, c); }
  _q.copy(w).applyMatrix4(_ih); _q.x -= BODY.head[0]; _q.y -= BODY.head[1]; _q.z -= BODY.head[2]; out = Math.min(out, _q.length() - BODY.head[3] - pad);
  if (legs) for (const [A, B, rr] of [[b.thighR, b.shinR, BODY.thigh * k], [b.thighL, b.shinL, BODY.thigh * k], [b.shinR, b.footR, BODY.shin], [b.shinL, b.footL, BODY.shin]]) {
    _a.setFromMatrixPosition(A.matrixWorld); _b.setFromMatrixPosition(B.matrixWorld).sub(_a); const t = Math.max(0, Math.min(1, _q.copy(w).sub(_a).dot(_b) / _b.lengthSq())); out = Math.min(out, _q.copy(w).sub(_a.addScaledVector(_b, t)).length() / sc - rr - pad);
  }
  return out;
}
/* where the elbow is, as the animator's solver puts it: two bones from the shoulder to the hand, bent toward `pole` */
function elbow(S, T, a, b, pole, out) {
  _d.subVectors(T, S); let d = _d.length(); if (d < 1e-5) { _d.set(0, -1, 0); d = 1e-5; } else _d.multiplyScalar(1 / d);
  d = Math.max(Math.abs(a - b) + 0.02 * a, Math.min((a + b) * 0.998, d));
  const cosA = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))), sinA = Math.sqrt(1 - cosA * cosA);
  _e.copy(pole).addScaledVector(_d, -pole.dot(_d)); if (_e.lengthSq() < 1e-8) _e.set(_d.y, _d.z, _d.x).cross(_d); _e.normalize();
  _u.copy(_d).multiplyScalar(cosA).addScaledVector(_e, sinA); out.copy(S).addScaledVector(_u, a);
  return _w.copy(S).addScaledVector(_d, d);   /* where the hand ends, which is short of a target out of reach */
}
/* the least clearance of an arm from shoulder S by elbow E to hand H; and, with `rd`, of the axe held in that hand */
function armClear(rig, S, E, H, rd, sc) {
  let m = 9;
  for (let t = BODY.upper; t <= 1.001; t += 0.125) m = Math.min(m, out1(rig, _tc.copy(S).lerp(E, t), BODY.arm, false));
  for (let t = 0.125; t <= 1.3; t += 0.125) m = Math.min(m, out1(rig, _tc.copy(E).lerp(H, t), t > 1 ? BODY.hand * 0.8 : BODY.hand, true));
  if (rd) for (let z = -0.25; z <= 1.2; z += 0.145) m = Math.min(m, out1(rig, _tc.copy(H).addScaledVector(rd, z * sc), BODY.haft, true) + 0.02);
  return m;
}
const POLES = [[0.45, -0.62, 0.62], [0.9, -0.42, 0.25], [1, -0.15, -0.1], [0.85, 0.3, -0.3], [0.6, 0.75, 0.15], [0.3, -0.5, -0.8]], PUSH = [0, 0.04, 0.08, 0.12, 0.16, 0.2, 0.26, 0.32], LIFT = [0.08, 0.16], FREE = [[-0.3, -0.12, -0.36], [-0.44, -0.1, -0.2], [-0.5, -0.2, 0]] /* where the off hand goes when it must let the haft go: before his left breast, out at his left, down at his side; in the chest's own frame */, SLIDE = [0.5, 0.14, 0.22];
function clearArms(an, R, S, T, pole, C, qr, dt) {
  const rig = an.rig, sc = rig.root.scale.x, a = BODY.ARM * sc, b = BODY.FORE * sc, sd = R ? 1 : -1, st = an.kept = an.kept || [{ off: new V3(), pole: new V3(), on: false }, { off: new V3(), pole: new V3(), on: false }], me = st[R ? 0 : 1];
  _ic.copy(rig.bones.chest.matrixWorld).invert(); _ih.copy(rig.bones.head.matrixWorld).invert();
  rig.root.matrixWorld.decompose(_a, _qt, _b); _rd.copy(C.rd).normalize().applyQuaternion(_qt);
  const axe = R && an.item && an.inHand ? _rd : null;
  /* both hands on the haft: the axe is carried across his middle, not out at his right as a plain man carries it, or the off hand cannot come to it across a chest this wide. The right hand is asked `BODY.mid` of the way in from where the two hands' middle lay, `BODY.across` at most */
  const asked = _el.copy(T);
  /* while a blow of his can land, and for `BODY.lead` seconds before, the axe is where the move puts it: nothing here moves a blade that is being tested against a body (game/combat.js), so what his blows do is what it was */
  const act = an.owner && an.owner.act, hw = act && act.def.hit && !act.def.noHit ? act.def.hit : null, rate = (act && act.rate) || 1;
  /* 1 away from a blow, 0 from the frame before it can land to the frame after it no longer can, and between over `lead` seconds either side */
  const h0 = hw ? hw[0] - 0.05 * rate : 0, h1 = hw ? hw[1] + 0.05 * rate : 0 /* a move's clock runs at its own rate (actors/actor.js) */, u = !hw ? 1 : act.t < h0 ? Math.min(1, (h0 - act.t) / (BODY.lead * rate)) : act.t > h1 ? Math.min(1, (act.t - h1) / (BODY.lead * rate)) : 0, wR = R ? u * u * (3 - 2 * u) : 1;
  if (R && C.lw > 0.5) { _q.copy(C.lh).sub(C.rh); const g = _q.dot(_a.copy(C.rd).normalize()); if (_q.addScaledVector(_a, -g).length() < 0.06) { _i.copy(rig.bones.chest.matrixWorld).invert(); const mx = _q.copy(T).addScaledVector(_rd, g * sc * 0.5).applyMatrix4(_i).x, sh = Math.min(BODY.across, Math.max(0, mx - BODY.mid)); _b.set(1, 0, 0).transformDirection(rig.bones.chest.matrixWorld); T.addScaledVector(_b, -sh * sc); } }
  const T0 = asked.clone();
  /* the hands this one may be given: where it is asked; for an off hand on the haft, along the haft; then out from his middle */
  const cands = [T.clone()];
  if (!R && an.rT) { _q.copy(T).sub(an.rT0); const g = _q.dot(_rd); if (_q.addScaledVector(_rd, -g).length() < 0.06 * sc && Math.abs(g) < 0.4 * sc) { cands[0].copy(an.rT).addScaledVector(_rd, g); for (const sl of SLIDE) cands.push(an.rT.clone().addScaledVector(_rd, sl < 0.5 || g > 0 ? sl * sc : g * sl)); } }
  const base = cands[0].clone(); _i.copy(rig.bones.chest.matrixWorld).invert(); _q.copy(base).applyMatrix4(_i); _q.y = 0; if (_q.lengthSq() < 1e-6) _q.set(0, 0, -1); _q.normalize().transformDirection(rig.bones.chest.matrixWorld);
  const outward = _q.clone(), high = _q.copy(base).applyMatrix4(_ic).y > 0.15; for (const d of PUSH) if (d) cands.push(base.clone().addScaledVector(outward, d * sc));
  /* a hand over his head goes higher, clear of the hood; and an off hand that cannot come to the haft at all (the axe wound back over the far shoulder, across a chest this wide) lets it go, and takes it again as the blow comes through */
  if (high) { _b.set(0, 1, 0).transformDirection(rig.bones.chest.matrixWorld); for (const d of LIFT) cands.push(base.clone().addScaledVector(_b, d * sc).addScaledVector(outward, 0.06 * sc)); }
  if (!R && !high) for (const q of FREE) cands.push(new V3(q[0], q[1], q[2]).applyMatrix4(rig.bones.chest.matrixWorld));
  let best = null, bestM = -9, bestP = null;
  search: for (const c of cands) for (const q of POLES) {
    _pl.set(q[0] * sd, q[1], q[2]).applyQuaternion(qr); const H = elbow(S, wR < 1 ? _tc2.copy(T0).lerp(c, wR) : c, a, b, _pl, _el), m = armClear(rig, S, _el, H, axe, sc);
    if (m > bestM) { bestM = m; best = c; bestP = q; }
    if (m >= 0) break search;
  }
  /* eased: what it keeps is the hand's shift from where it was asked, and the elbow's pole, both in his own turn */
  const k = me.on && dt < 0.2 ? 1 - Math.exp(-BODY.ease * dt) : 1; me.on = true;
  _a.copy(best).sub(T0); me.off.lerp(_a, k); T.copy(T0); _pl.set(bestP[0] * sd, bestP[1], bestP[2]); me.pole.lerp(_pl, k);
  if (R) { an.rT0 = (an.rT0 || new V3()).copy(T0); }
  T.addScaledVector(me.off, wR); pole.copy(me.pole).normalize().applyQuaternion(qr);   /* the elbow is his to carry where he likes even then: it moves no blade */
  if (R) an.rT = (an.rT || new V3()).copy(T);
}
/* called once as the body is made (`o`: his row): what `think` keeps, his pelt and his axe's lit edge */
function mind(f, targetOf, o) {
  f.cm = { seq: [], busy: false, wait: 1, n: 0, called: false, men: 0, men0: 0, owed: 0, oweAt: 0, drank: -1, muster: (o && o.muster) || null, armor: f.armor, poise: f.poise, sight: f.sight };
  f.edge = EDGE;
  const cape = f.cape = new Cape(f.rig, PELT); cape.mesh.visible = false; G.scene.add(cape.mesh);
  const worn = dress(f, cape);
  f.anim.clear = clearArms; f.anim.owner = f;
  const update = f.update.bind(f), pose = f.pose.bind(f), dispose = f.dispose.bind(f);
  f.update = (dt) => { update(dt); cape.mesh.visible = f.rig.root.visible; };
  f.pose = (dt, tg) => { pose(dt, tg); cape.floor = f.pos.y - f.sink; if (cape.mesh.visible) cape.update(dt, G.t); };
  f.dispose = () => { dispose(); cape.mesh.parent?.remove(cape.mesh); cape.mesh.geometry.dispose(); for (const m of worn) { m.parent?.remove(m); m.geometry.dispose(); } };
  /* he stands with the axe in both hands: nobody meets him with it on his back */
  const draw = f.anim.update.bind(f.anim); f.anim.update = (dt, s) => { if (!f.dead) s.armed = true; draw(dt, s); };
}
CHIEFTAIN.think = think; CHIEFTAIN.mind = mind;
export const CHIEF_MOVES = { HEW, BACKHEW, SPLIT, RUSH, SWEEP, CALL };
