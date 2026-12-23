/* global THREE */
// The gargoyle (Session 3410; Michael, 23 Dec 2026: "More unique enemies, akin in difficulty and challenge to the
// Warden ... fights with interesting attack patterns and challenging combat, with varying degrees of difficulty and
// enemy health / toughness"). One of six fights made that night, each in a file of its own. This one is the game's
// first flyer, and it sleeps as stone.
//
// What it is: a gate monster of the stone and wind schools (docs/lore_canon.md, "antibodies"; OG-018's Cloch and Gaoth
// rows, "winged and crouched"; OG-003, "still bound to their charge"; OG-073's failing column for how it is built
// wrong). A familiar shape, slightly off: one horn snapped, a third wing that never finished growing out of its right
// shoulder, ribs on one flank that the stone did not close over, and a pale light in those seams and nowhere else.
//
// The fight:
//   - It begins as a statue on a plinth among four plain statues. Come within `GG.wake` metres or strike it and it
//     wakes: the stone cracks, the wings open, and it goes up.
//   - In the air it CIRCLES at `GG.alt` metres, out of a sword's reach. An arrow or a dart finds it there, and enough
//     of them break its footing in the air and bring it down in a heap.
//   - The DIVE: it hangs, shrieks, and comes down a straight line set as it starts. Roll through it, run out from
//     under it, guard it at a heavy blow's price, or turn it: turned, it is thrown to the ground. One who stands
//     behind a statue or a column when it comes is not reached: it breaks itself on the stone. It lands spent.
//   - On the ground: a wing BUFFET that throws back whoever does not guard it; a TAIL sweep all the way round, low,
//     which is jumped or stood clear of and is not guarded; and a POUNCE from further off, turned or stepped round.
//     Then it goes up again.
//   - Under half its health it flies to a broken pillar, turns to stone there and MENDS. Knock it off (shoot it,
//     climb the fallen drum beside the pillar and strike it, or break the pillar under it with a few blows) or it
//     takes back a third of its health. Under half it also dives twice running, and it DROPS: it turns to stone in
//     the air over you and falls, a ring on the ground showing where. Step out of the ring.
// Every outcome's roll is off a stream keyed by its id and a count; it finds its mark with the one function a foe
// uses (`targetOf`, through `think`'s `tg`); no window is under 150 ms. Every number is a first guess.
//
// How it sits in the game: its row (`GARGOYLE`) carries `think`, the hook the Clearing Light added (actors/sentinel.js):
// the foe's own update asks it first each frame, and it sees to everything but a struck or staggered body on the
// ground. `attachGargoyle` gives a foe just made its body and wraps what a flyer must take its own way. The court it
// stands in is made here too, for its jump-in only, and is no part of the vale. Its name on screen is a plain draft.
import { G, say } from '../game/ctx.js';
import { Actor } from './actor.js';
import { Builder, makeSkeleton, bodyMaterial } from './rig.js';
import { strike, blast, targets } from '../game/combat.js';
import { Zones } from '../world/collide.js';
import { Mesher, SURF } from '../world/kit.js';
import { clamp, damp, dampAngle, angDelta, smooth, sat, rng, TAU } from '../core/util.js';
import { S } from '../game/state.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3();
/* the light in its seams: wind's pale blue, brighter than white so the bloom takes it (render/post.js) */
const SEAM = [0.5, 1.45, 2.3];

/* where the court stands, on its jump-in: a bare hilltop in the far east of the vale, 310 m past the old watchtower,
   over a hundred metres from any road, pack's round, site or house; and where the player is put, `from` metres south
   of the plinth, looking north at it. `y`: the court's floor, half a metre over the hill's crown (21.21), so that
   the grass does not stand up through it */
export const GARG_AT = { x: 852, z: -148, y: 21.75, from: 14 };

/* `wake`: how near it is come before it wakes. `alt`, `ring`, `speed`: how it circles. `arena`: how far from its
   plinth anything of the fight goes; `leash`: a mark further than this is given up. `circle`: seconds in the air
   between dives, and under half health. `spent`: how long it is open after a dive, and after a drop. `stay`, `blows`:
   how long it keeps the ground, and how many blows it makes there, and under half. `perch`: `secs` it sits, `mend`
   health a second up to `cap` of its whole, taking `take` of a blow's harm, knocked off by `knock` (a blow by hand
   1.5, an arrow 1, a full draw or a burst 2, a dart 0.75), not again for `cd`; the pillar gives after `crack` blows */
export const GG = {
  wake: 7, alt: 6.5, ring: 10, speed: 8.5, arena: 19, leash: 50, half: 0.5,
  circle: [2.4, 4.0], circle2: [1.3, 2.4], spent: 1.3, spent2: 1.05, dropSpent: 2.3, stay: 7, stay2: 5, blows: 2, blows2: 2,
  perch: { secs: 7, mend: 14, cap: 0.9, take: 0.4, knock: 3, cd: 26, crack: 5, top: 2.7, turn: 0.9 },
  push: 15, asleep: 0.75,
};
/* the blows. The dive: told for `tell` seconds, then `fly` seconds down a line that does not change. The drop: it
   follows its mark for `track`, hangs as stone for `hang`, falls for `fall`, and what stands within `r` is struck.
   None of the four made here has a blade (`noHit`): each strikes its own way, once. The pounce is an ordinary blow */
const dive = (tell, fly, name) => ({ name, pose: 'dive', tell, fly, dur: tell + fly + 0.1, hit: [tell + fly - 0.14, tell + fly + 0.02], noHit: true, dmg: 1.7, post: 1.8, big: true, heavy: true, stop: 0.09, reach: 1.7 });
export const MOVES = {
  dive: dive(0.95, 0.6, 'gg_dive'), dive2: dive(0.72, 0.55, 'gg_dive2'), again: dive(0.5, 0.5, 'gg_again'),
  drop: { name: 'gg_drop', pose: 'drop', track: 1.15, hang: 0.5, fall: 0.35, dur: 2.05, hit: [1.95, 2.05], noHit: true, r: 3.3, dmg: 1.9, post: 2.2, big: true, heavy: true, unblockable: true, parry: false, stop: 0.1 },
  buffet: { name: 'gg_buffet', pose: 'buffet', dur: 1.75, hit: [0.85, 1.0], noHit: true, reach: 5.4, arc: 0.9, dmg: 0.5, post: 1.6, big: true, parry: false, stop: 0.05 },
  tail: { name: 'gg_tail', pose: 'tail', dur: 1.6, hit: [0.82, 0.98], noHit: true, r: 3.9, dmg: 1.2, post: 1.4, big: true, ground: true, unblockable: true, parry: false, stop: 0.08 },
  pounce: { name: 'gg_pounce', pose: 'pounce', dur: 1.75, hit: [0.76, 0.92], lunge: [0.6, 0.9, 5.2], reach: 2.0, arc: 0.95, dmg: 1.4, post: 1.5, big: true, sfx: 'swing_heavy', stop: 0.08, tell: 0.76, range: 7.8, minRange: 3.3 },
  rise: { name: 'gg_rise', pose: 'rise', dur: 1.05, noHit: true, armor: true, up: 0.45 },
};

/* its row in KINDS (actors/foes.js): half the keeper's health. A plain blow does not move it (`poise`); its footing
   does break. `armor` is its hide between openings: spent or staggered it has none (`think`). Made only where the jump-in `gargoyle` sets its flag */
export const GARGOYLE = { hp: 240, power: 16, posture: 150, armor: 0.4, radius: 0.85, height: 2.3, mass: 3.2, poise: 1, walk: 1.4, run: 4, fight: 2.8, turn: 4.5, sight: 9, leash: 60, keep: 3, gap: [0.4, 0.8], moves: [], staggerDur: 2.6, idle: 'stand', voice: 'gg_wake', dies: 'gg_die', bloodless: true, metal: true, tellAt: 'hand', name: 'Gargoyle', unique: true, loot: [['ember', 1, 2]], gold: [0, 0], think: null };
export const gargoyleRow = () => ({ id: 'gargoyle:0', kind: 'gargoyle', x: GARG_AT.x, z: GARG_AT.z - 6, yaw: Math.PI });

// ---- the body. Built standing, wings spread in the plane of its back; a metre is a metre
const sideBones = (s, x) => [
  ['a' + s + 'U', 'chest', 0.44 * x, 1.72, -0.1], ['a' + s + 'L', 'a' + s + 'U', 0.58 * x, 1.26, -0.14], ['a' + s + 'H', 'a' + s + 'L', 0.6 * x, 0.82, -0.36],
  ['l' + s + 'U', 'hips', 0.27 * x, 0.98, 0.1], ['l' + s + 'L', 'l' + s + 'U', 0.31 * x, 0.56, -0.24], ['l' + s + 'F', 'l' + s + 'L', 0.31 * x, 0.2, 0.1],
  ['w' + s + 'A', 'chest', 0.22 * x, 1.82, 0.2], ['w' + s + 'B', 'w' + s + 'A', 1.0 * x, 2.3, 0.24], ['w' + s + 'C', 'w' + s + 'B', 2.1 * x, 2.55, 0.22],
  ['w' + s + '1', 'w' + s + 'C', 2.1 * x, 2.55, 0.22], ['w' + s + '2', 'w' + s + 'C', 2.1 * x, 2.55, 0.22], ['w' + s + '3', 'w' + s + 'C', 2.1 * x, 2.55, 0.22],
];
const BONES = [
  ['hips', null, 0, 1.0, 0.14], ['spine', 'hips', 0, 1.28, 0.06], ['chest', 'spine', 0, 1.58, -0.04], ['neck', 'chest', 0, 1.88, -0.2], ['head', 'neck', 0, 2.04, -0.4], ['jaw', 'head', 0, 1.96, -0.46],
  ['t1', 'hips', 0, 0.95, 0.36], ['t2', 't1', 0, 0.74, 0.82], ['t3', 't2', 0, 0.56, 1.3], ['t4', 't3', 0, 0.46, 1.78],
  ...sideBones('L', 1), ...sideBones('R', -1),
  ['wX', 'chest', -0.16, 1.9, 0.24],
];
const STONE = 0x6f6b61, DARK = 0x4a4741, LIGHT = 0x878275, MOSS = 0x596046, HORN = 0x33312e, SKIN = 0x6a6860, PALE = 0xa39d8c;
/* a polygon of the wing's skin, as a fan from its first corner, with a face for each side */
function skin(B, pts, col) {
  for (const flip of [0, 1]) {
    const base = B.pos.length / 3;
    for (const q of pts) B.vert(q.p[0], q.p[1], q.p[2] + (flip ? 0.006 : -0.006), q.c || col, q.w);
    for (let i = 1; i < pts.length - 1; i++) { if (flip) B.ind.push(base, base + i + 1, base + i); else B.ind.push(base, base + i, base + i + 1); }
  }
}
const mid = (a, b, t, toward, k) => { const p = [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); return toward ? p.map((v, i) => v + (toward[i] - v) * k) : p; };
/* a horn, a claw, a spine: a cone from a to b */
const spike = (B, a, b, r, w, c = HORN, c2 = c) => B.tube([{ p: a, ru: r, rv: r, w, c }, { p: mid(a, b, 0.55), ru: r * 0.6, rv: r * 0.6, w, c }, { p: b, ru: 0.004, rv: 0.004, w, c: c2 }], { seg: 5 });
export function buildGargoyle() {
  const B = new Builder(BONES), X = [1, 0, 0], Y = [0, 1, 0], Zv = [0, 0, 1], H = ['head', 1];
  /* the trunk, hips to the root of the neck: a deep chest over a narrow waist, hunched */
  B.tube([
    { p: [0, 0.86, 0.16], ru: 0.2, rv: 0.17, w: ['hips', 1], c: DARK },
    { p: [0, 0.98, 0.14], ru: 0.31, rv: 0.25, w: ['hips', 1], c: STONE },
    { p: [0, 1.26, 0.07], ru: 0.25, rv: 0.2, w: ['spine', 1], c: DARK },
    { p: [0, 1.52, -0.02], ru: 0.38, rv: 0.3, w: ['chest', 0.7, 'spine', 0.3], c: STONE },
    { p: [0, 1.74, -0.06], ru: 0.45, rv: 0.3, w: ['chest', 1], c: LIGHT },
    { p: [0, 1.88, -0.14], ru: 0.24, rv: 0.22, w: ['chest', 0.6, 'neck', 0.4], c: STONE },
  ], { u: X, v: Zv, seg: 9 });
  /* the breast and the belly's plates, and a hump of shoulder to either side */
  B.ellipsoid([0.17, 1.6, -0.25], [0.19, 0.17, 0.12], LIGHT, ['chest', 1], { ws: 7, hs: 5 }); B.ellipsoid([-0.17, 1.6, -0.25], [0.19, 0.17, 0.12], LIGHT, ['chest', 1], { ws: 7, hs: 5 });
  for (let i = 0; i < 3; i++) B.box([0, 1.38 - i * 0.12, -0.13 + i * 0.03], [0.15 - i * 0.02, 0.045, 0.05], i % 2 ? STONE : LIGHT, ['spine', 1]);
  /* the neck, thick, carried forward; the skull long with a heavy brow, a beaked snout and a jaw of its own */
  B.tube([
    { p: [0, 1.8, -0.12], ru: 0.2, rv: 0.21, w: ['chest', 0.6, 'neck', 0.4], c: STONE },
    { p: [0, 1.93, -0.26], ru: 0.16, rv: 0.17, w: ['neck', 1], c: DARK },
    { p: [0, 2.04, -0.38], ru: 0.165, rv: 0.17, w: ['neck', 0.4, 'head', 0.6], c: STONE },
    { p: [0, 2.09, -0.5], ru: 0.185, rv: 0.165, w: H, c: LIGHT },
    { p: [0, 2.08, -0.63], ru: 0.165, rv: 0.13, w: H, c: STONE },
    { p: [0, 2.04, -0.76], ru: 0.11, rv: 0.09, w: H, c: STONE },
    { p: [0, 2.0, -0.87], ru: 0.07, rv: 0.06, w: H, c: DARK },
    { p: [0, 1.95, -0.93], ru: 0.02, rv: 0.025, w: H, c: HORN },
  ], { u: X, v: Y, seg: 9 });
  B.box([0, 2.17, -0.6], [0.18, 0.035, 0.07], DARK, H); /* the brow */
  B.tube([{ p: [0, 1.95, -0.44], ru: 0.14, rv: 0.05, w: ['jaw', 1], c: DARK }, { p: [0, 1.92, -0.66], ru: 0.1, rv: 0.04, w: ['jaw', 1], c: STONE }, { p: [0, 1.93, -0.84], ru: 0.05, rv: 0.03, w: ['jaw', 1], c: DARK }], { u: X, v: Y, seg: 7 });
  for (const sx of [1, -1]) {
    spike(B, [0.07 * sx, 2.0, -0.8], [0.075 * sx, 1.87, -0.82], 0.022, H, PALE); spike(B, [0.06 * sx, 1.95, -0.78], [0.065 * sx, 2.06, -0.8], 0.018, ['jaw', 1], PALE);
    spike(B, [0.11 * sx, 2.0, -0.66], [0.115 * sx, 1.91, -0.67], 0.016, H, PALE);
    B.box([0.1 * sx, 2.1, -0.66], [0.04, 0.03, 0.025], 0x0e0d0c, H); /* a socket */
    /* an ear like a bat's, back and out */
    B.tube([{ p: [0.17 * sx, 2.1, -0.44], ru: 0.05, rv: 0.02, w: H, c: DARK }, { p: [0.3 * sx, 2.2, -0.36], ru: 0.04, rv: 0.012, w: H, c: STONE }, { p: [0.4 * sx, 2.33, -0.28], ru: 0.004, rv: 0.004, w: H, c: DARK }], { u: Y, v: Zv, seg: 5 });
  }
  /* the horns: the left whole, swept up and back; the right snapped off a hand from its root */
  B.tube([{ p: [0.11, 2.2, -0.5], ru: 0.055, rv: 0.055, w: H, c: HORN }, { p: [0.19, 2.4, -0.42], ru: 0.045, rv: 0.045, w: H, c: HORN }, { p: [0.25, 2.58, -0.24], ru: 0.03, rv: 0.03, w: H, c: DARK }, { p: [0.26, 2.68, -0.02], ru: 0.004, rv: 0.004, w: H, c: PALE }], { u: X, v: Zv, seg: 6 });
  B.tube([{ p: [-0.11, 2.2, -0.5], ru: 0.055, rv: 0.055, w: H, c: HORN }, { p: [-0.17, 2.33, -0.45], ru: 0.047, rv: 0.047, w: H, c: HORN, capC: PALE }], { u: X, v: Zv, seg: 6 });
  /* a ridge of blunt spines from the nape down the back and along the tail */
  [[1.98, -0.16, 'neck', 0.1], [1.9, 0.1, 'chest', 0.13], [1.72, 0.2, 'chest', 0.15], [1.5, 0.25, 'spine', 0.13], [1.28, 0.26, 'spine', 0.11], [1.08, 0.36, 'hips', 0.1]].forEach(([y, z, bn, h]) => spike(B, [0, y, z], [0, y + h * 0.5, z + h], 0.045, [bn, 1], DARK, HORN));
  /* the tail: as long as the body, ending in a blade of stone like an arrowhead */
  const tw = (i) => [['hips', 0.5, 't1', 0.5], ['t1', 1], ['t2', 1], ['t3', 1], ['t4', 1], ['t4', 1]][i];
  B.tube([[0, 0.98, 0.3, 0.15], [0, 0.86, 0.58, 0.12], [0, 0.66, 1.04, 0.09], [0, 0.52, 1.52, 0.065], [0, 0.45, 1.86, 0.045], [0, 0.43, 2.0, 0.04]].map((q, i) => ({ p: [q[0], q[1], q[2]], ru: q[3], rv: q[3] * 0.9, w: tw(i), c: i % 2 ? DARK : STONE })), { u: X, v: Y, seg: 7 });
  B.tube([{ p: [0, 0.43, 1.98], ru: 0.05, rv: 0.035, w: ['t4', 1], c: HORN }, { p: [0, 0.42, 2.12], ru: 0.2, rv: 0.03, w: ['t4', 1], c: HORN }, { p: [0, 0.4, 2.46], ru: 0.004, rv: 0.004, w: ['t4', 1], c: PALE }], { u: X, v: Y, seg: 6 });
  [[0.6, 0.72, 't1'], [1.0, 0.56, 't2'], [1.42, 0.44, 't3']].forEach(([z, y, bn]) => spike(B, [0, y + 0.1, z], [0, y + 0.2, z + 0.12], 0.035, [bn, 1], DARK, HORN));
  for (const [s, x] of [['L', 1], ['R', -1]]) {
    const aU = 'a' + s + 'U', aL = 'a' + s + 'L', aH = 'a' + s + 'H', lU = 'l' + s + 'U', lL = 'l' + s + 'L', lF = 'l' + s + 'F';
    /* built wrong: the right arm is the heavier, and carries a spur at the elbow */
    const k = x < 0 ? 1.18 : 1;
    B.ellipsoid([0.46 * x, 1.76, -0.08], [0.17 * k, 0.15, 0.17], LIGHT, ['chest', 0.5, aU, 0.5], { ws: 7, hs: 5 });
    B.tube([
      { p: [0.45 * x, 1.74, -0.1], ru: 0.11 * k, rv: 0.12 * k, w: ['chest', 0.4, aU, 0.6], c: STONE },
      { p: [0.53 * x, 1.5, -0.12], ru: 0.1 * k, rv: 0.11 * k, w: [aU, 1], c: STONE },
      { p: [0.58 * x, 1.26, -0.14], ru: 0.075 * k, rv: 0.08 * k, w: [aU, 0.5, aL, 0.5], c: DARK },
      { p: [0.6 * x, 1.06, -0.24], ru: 0.085 * k, rv: 0.09 * k, w: [aL, 1], c: STONE },
      { p: [0.6 * x, 0.84, -0.35], ru: 0.06 * k, rv: 0.065 * k, w: [aL, 0.6, aH, 0.4], c: DARK },
      { p: [0.6 * x, 0.74, -0.4], ru: 0.08 * k, rv: 0.06 * k, w: [aH, 1], c: STONE },
      { p: [0.6 * x, 0.66, -0.45], ru: 0.07 * k, rv: 0.04 * k, w: [aH, 1], c: DARK },
    ], { seg: 7 });
    if (x < 0) spike(B, [0.6 * x, 1.27, -0.08], [0.66 * x, 1.42, 0.14], 0.045, [aU, 0.5, aL, 0.5], DARK, HORN);
    for (const fx of [-0.06, 0, 0.06]) spike(B, [(0.6 + fx) * x, 0.68, -0.46], [(0.6 + fx * 1.5) * x, 0.5, -0.6], 0.026 * k, [aH, 1], HORN, PALE);
    /* the hind legs, bent the way a beast's are: a great thigh, a shin, a long hock, and a foot of three talons and a spur */
    B.tube([
      { p: [0.26 * x, 1.02, 0.12], ru: 0.17, rv: 0.2, w: ['hips', 0.5, lU, 0.5], c: STONE },
      { p: [0.29 * x, 0.8, -0.04], ru: 0.14, rv: 0.17, w: [lU, 1], c: STONE },
      { p: [0.31 * x, 0.56, -0.24], ru: 0.095, rv: 0.11, w: [lU, 0.5, lL, 0.5], c: DARK },
      { p: [0.31 * x, 0.38, -0.08], ru: 0.08, rv: 0.1, w: [lL, 1], c: STONE },
      { p: [0.31 * x, 0.2, 0.1], ru: 0.06, rv: 0.07, w: [lL, 0.5, lF, 0.5], c: DARK },
      { p: [0.31 * x, 0.08, -0.04], ru: 0.07, rv: 0.06, w: [lF, 1], c: STONE },
      { p: [0.31 * x, 0.04, -0.18], ru: 0.1, rv: 0.04, w: [lF, 1], c: DARK },
    ], { seg: 7 });
    for (const fx of [-0.08, 0, 0.08]) spike(B, [(0.31 + fx) * x, 0.05, -0.2], [(0.31 + fx * 1.6) * x, 0.0, -0.44], 0.032, [lF, 1], HORN, PALE);
    spike(B, [0.31 * x, 0.1, 0.12], [0.31 * x, 0.02, 0.28], 0.03, [lF, 1], HORN, PALE);
    /* a wing: an arm of three bones and three fingers, and skin between them down to the hip */
    const wA = 'w' + s + 'A', wB = 'w' + s + 'B', wC = 'w' + s + 'C', f1 = 'w' + s + '1', f2 = 'w' + s + '2', f3 = 'w' + s + '3';
    const Sh = [0.22 * x, 1.82, 0.2], El = [1.0 * x, 2.3, 0.24], Wr = [2.1 * x, 2.55, 0.22], T1 = [3.2 * x, 1.9, 0.22], T2 = [2.6 * x, 0.92, 0.24], T3 = [1.62 * x, 0.55, 0.26], Hp = [0.2 * x, 0.98, 0.3];
    B.tube([{ p: Sh, ru: 0.1, rv: 0.1, w: ['chest', 0.4, wA, 0.6], c: STONE }, { p: mid(Sh, El, 0.5), ru: 0.075, rv: 0.075, w: [wA, 1], c: STONE }, { p: El, ru: 0.08, rv: 0.08, w: [wA, 0.5, wB, 0.5], c: DARK }, { p: mid(El, Wr, 0.5), ru: 0.058, rv: 0.058, w: [wB, 1], c: STONE }, { p: Wr, ru: 0.065, rv: 0.065, w: [wB, 0.5, wC, 0.5], c: DARK }], { seg: 6 });
    spike(B, Wr, [Wr[0] + 0.1 * x, Wr[1] + 0.3, Wr[2] - 0.1], 0.04, [wC, 1], HORN, PALE);
    spike(B, El, [El[0] - 0.05 * x, El[1] + 0.22, El[2] + 0.05], 0.04, [wB, 1], DARK, HORN);
    for (const [T, bn] of [[T1, f1], [T2, f2], [T3, f3]]) B.tube([{ p: Wr, ru: 0.045, rv: 0.045, w: [wC, 1], c: DARK }, { p: mid(Wr, T, 0.5), ru: 0.032, rv: 0.032, w: [bn, 1], c: STONE }, { p: T, ru: 0.012, rv: 0.012, w: [bn, 1], c: HORN }], { seg: 5 });
    const P = (p, w, c) => ({ p, w, c }), M12 = mid(T1, T2, 0.5, Wr, 0.2), M23 = mid(T2, T3, 0.5, Wr, 0.2), M3H = mid(T3, Hp, 0.5, El, 0.22);
    skin(B, [P(Wr, [wC, 1]), P(T1, [f1, 1], DARK), P(M12, [f1, 0.5, f2, 0.5], DARK), P(T2, [f2, 1], DARK)], SKIN);
    skin(B, [P(Wr, [wC, 1]), P(T2, [f2, 1], DARK), P(M23, [f2, 0.5, f3, 0.5], DARK), P(T3, [f3, 1], DARK)], SKIN);
    skin(B, [P(El, [wB, 1]), P(Wr, [wC, 1]), P(T3, [f3, 1], DARK)], SKIN);
    skin(B, [P(El, [wB, 1]), P(T3, [f3, 1], DARK), P(M3H, [f3, 0.4, 'hips', 0.6], DARK), P(Hp, ['hips', 1], DARK)], SKIN);
    skin(B, [P(Sh, ['chest', 1]), P(El, [wB, 1]), P(Hp, ['hips', 1], DARK)], SKIN);
  }
  /* built wrong: a third wing behind the right shoulder that never finished, an arm and two fingers and a rag of skin */
  { const w = ['wX', 1], S0 = [-0.16, 1.9, 0.24], E0 = [-0.42, 2.5, 0.44], F1 = [-0.2, 3.02, 0.62], F2 = [-0.86, 2.86, 0.66], F3 = [-0.9, 2.24, 0.56];
    B.tube([{ p: S0, ru: 0.07, rv: 0.07, w: ['chest', 0.5, 'wX', 0.5], c: DARK }, { p: E0, ru: 0.05, rv: 0.05, w, c: STONE }], { seg: 5 });
    for (const F of [F1, F2, F3]) B.tube([{ p: E0, ru: 0.035, rv: 0.035, w, c: DARK }, { p: F, ru: 0.008, rv: 0.008, w, c: HORN }], { seg: 5 });
    skin(B, [{ p: E0, w }, { p: F1, w, c: DARK }, { p: mid(F1, F2, 0.5, E0, 0.3), w, c: DARK }, { p: F2, w, c: DARK }, { p: mid(F2, F3, 0.5, E0, 0.35), w, c: DARK }, { p: F3, w, c: DARK }], SKIN); }
  /* lichen where the rain sits: the shoulders, the crown, the haunches */
  for (const [p, r, w] of [[[0.3, 1.9, 0.02], [0.16, 0.03, 0.12], ['chest', 1]], [[-0.34, 1.9, 0.0], [0.13, 0.03, 0.1], ['chest', 1]], [[0.02, 2.24, -0.46], [0.1, 0.025, 0.09], H], [[0.3, 1.14, 0.2], [0.1, 0.05, 0.12], ['hips', 1]]]) B.ellipsoid(p, r, MOSS, w, { ws: 6, hs: 3 });
  const skel = makeSkeleton(BONES), mesh = new THREE.SkinnedMesh(B.geometry(), bodyMaterial());
  mesh.add(skel.root); mesh.bind(new THREE.Skeleton(skel.list)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  /* the seams: where the stone did not close. A second skin on the same bones, drawn as light: the eyes, the cracks in
     the breast, the open ribs of the right flank, the roots of the wings, a line down the heavy arm and in the tail's blade */
  const L = new Builder(BONES), lw = (p, h, w, yaw = 0) => L.box(p, h, 0xffffff, w, yaw);
  for (const sx of [1, -1]) { lw([0.1 * sx, 2.1, -0.672], [0.028, 0.018, 0.012], H); lw([0.2 * sx, 1.84, 0.27], [0.05, 0.09, 0.012], ['chest', 1], 0.3 * sx); }
  [[0.02, 1.7, 0.05], [-0.03, 1.6, 0.06], [0.03, 1.5, 0.045], [-0.01, 1.41, 0.04]].forEach(([x, y, hy], i) => lw([x, y, -0.375 + i * 0.012], [0.014, hy, 0.01], ['chest', 1], 0));
  for (let i = 0; i < 4; i++) lw([-0.345 + i * 0.012, 1.62 - i * 0.09, -0.06], [0.012, 0.016, 0.12 - i * 0.012], ['chest', 0.6, 'spine', 0.4]);
  lw([-0.16, 1.93, 0.29], [0.045, 0.06, 0.012], ['chest', 1]); lw([-0.69, 1.1, -0.2], [0.01, 0.11, 0.014], ['aRL', 1]); lw([0, 0.445, 2.2], [0.012, 0.012, 0.12], ['t4', 1]); lw([0, 1.93, -0.66], [0.07, 0.008, 0.1], ['jaw', 1]);
  const lm = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const seams = new THREE.SkinnedMesh(L.geometry(), lm); seams.bind(mesh.skeleton, mesh.bindMatrix); seams.frustumCulled = false;
  const root = new THREE.Group(); root.add(mesh); root.add(seams); root.rotation.order = 'YXZ';
  return { root, mesh, seams, bones: skel.bones, list: skel.list };
}

// ---- how it moves. Every part's turn is one number of a pose; a pose is damped toward, never set
const REST = { hipY: 0, hipP: 0, spine: 0, chest: 0, neck: 0, head: 0, jaw: 0, armU: 0, armL: 0, armOut: 0, thigh: 0, shin: 0, foot: 0, tailP: 0, tailC: 0, tailS: 0, open: 1, flap: 0, fwd: 0, fan: 0, pitch: 0, twist: 0 };
const POSE = {
  /* asleep, or mending: down on its haunches, hands on the stone before it, the wings shut and hung like a cloak */
  crouch: { hipY: -0.5, hipP: -0.12, spine: -0.16, chest: -0.1, neck: 0.12, head: 0.1, armU: 0.1, armL: 0.25, armOut: 0.05, thigh: 1.15, shin: -1.9, foot: 0.8, tailP: 0.3, tailC: -0.3, tailS: 0.9, open: 0.12 },
  stand: { hipY: -0.2, hipP: -0.34, spine: -0.1, neck: 0.25, head: 0.12, armU: 0.3, armL: 0.35, armOut: 0.22, thigh: 0.5, shin: -0.95, foot: 0.45, tailP: -0.05, open: 0.3, flap: 0.25 },
  fly: { hipY: 0.15, hipP: -1.2, spine: -0.08, neck: 0.5, head: 0.55, armU: -0.3, armL: 1.1, thigh: -0.25, shin: 0.5, foot: -0.6, tailP: 1.1, tailC: 0.04, open: 1 },
  /* hanging before the dive: reared back, talons out, the jaw open */
  hang: { hipY: 0.2, hipP: -0.35, neck: 0.1, head: -0.25, jaw: -0.6, armU: 0.9, armL: 0.5, armOut: 0.4, thigh: 0.9, shin: -0.7, foot: 0.5, tailP: 0.5, open: 1, fwd: -0.25 },
  stoop: { hipY: 0.15, hipP: -0.75, neck: 0.2, head: 0.1, jaw: -0.5, armU: 1.5, armL: 0.3, armOut: 0.25, thigh: 1.35, shin: -0.5, foot: 0.7, tailP: 0.9, open: 0.55, fwd: -0.7, flap: 0.5 },
  /* spent: on its hands, talons in the ground, wings half down */
  spent: { hipY: -0.5, hipP: -0.8, spine: -0.15, neck: 0.1, head: -0.2, jaw: -0.3, armU: 1.0, armL: 0.2, armOut: 0.3, thigh: 0.8, shin: -1.5, foot: 0.7, tailP: 0.3, open: 0.5, flap: 0.5, fwd: 0.2 },
  stagger: { hipY: -0.55, hipP: -0.95, spine: -0.2, neck: -0.2, head: -0.45, jaw: -0.35, armU: 1.15, armL: 0.1, armOut: 0.5, thigh: 0.9, shin: -1.6, foot: 0.7, tailP: 0.4, tailS: -0.5, open: 0.4, flap: -0.5, fwd: 0.35 },
  dead: { hipY: -0.74, hipP: -1.32, spine: -0.1, neck: -0.1, head: -0.2, jaw: -0.5, armU: 0.9, armL: 0.6, armOut: 0.9, thigh: 0.4, shin: -0.6, foot: 0.2, tailP: 1.25, tailS: 0.6, open: 0.62, flap: -0.12, fwd: 0.15 },
};
const KEYS = Object.keys(REST);
export class GargAnim {
  constructor(rig, f, r = Math.random) {
    this.rig = rig; this.b = rig.bones; this.root = rig.root; this.f = f; this.t = r() * 9; this.wing = r() * TAU; this.beat = 0;
    this.p = { ...REST, ...POSE.crouch }; this.q = { ...this.p }; this.fl = 0; this.flv = 0; this.bank = 0; this.lastYaw = null; this.stone = 1; this.lit = 0; this.tumble = 0;
    this.hipY = this.b.hips.position.y;
  }
  flinch(dx, dz, k = 1) { this.flv += 2.4 * k; }
  head(out) { return out.setFromMatrixPosition(this.b.head.matrixWorld); }
  /* where a blow is told: between its talons */
  hand(side, out) { out.setFromMatrixPosition(this.b.lLF.matrixWorld); _c.setFromMatrixPosition(this.b.lRF.matrixWorld); return out.add(_c).multiplyScalar(0.5); }
  claws(out) { out.setFromMatrixPosition(this.b.aLH.matrixWorld); _c.setFromMatrixPosition(this.b.aRH.matrixWorld); return out.add(_c).multiplyScalar(0.5); }
  update(dt, s) {
    const f = this.f, g = f.gg, b = this.b, q = this.q, a = f.act, T = (this.t += dt);
    const st = f.dead ? 'dead' : g.state; let P = POSE.stand, k = 9, beat = 0, amp = 0, yawOff = 0, stone = 0, lit = 1, over = null;
    if (st === 'dead') { P = POSE.dead; k = 5; stone = 1; lit = 0; }
    else if (st === 'stone') { P = POSE.crouch; stone = 1; lit = 0; }
    else if (st === 'perch') { P = POSE.crouch; stone = sat(g.perchT / GG.perch.turn); lit = 1 - stone * 0.75; k = 5; }
    else if (st === 'wake') {
      /* the stone cracks, the head comes up, the wings come open and it cries out */
      const u = g.st; P = u < 0.5 ? POSE.crouch : POSE.stand; k = 6; stone = 1 - smooth(0, 0.5, u); lit = smooth(0.1, 0.7, u);
      over = { open: smooth(0.45, 1.0, u), jaw: -0.7 * smooth(0.6, 0.9, u) * (1 - smooth(1.2, 1.5, u)), head: 0.5 * smooth(0.5, 0.9, u), fwd: -0.3 * smooth(0.6, 1.1, u), hipY: -0.42 + 0.3 * smooth(0.5, 1.1, u) - 0.25 * smooth(1.15, 1.4, u), flap: 0.5 * smooth(0.7, 1.1, u) };
    } else if (st === 'air' || st === 'toperch' || st === 'home' || st === 'pull') { P = POSE.fly; beat = st === 'pull' ? 11 : 7.5; amp = 0.55; k = 6; }
    else if (st === 'dive') {
      const d = a ? a.def : MOVES.dive, t = a ? a.t : 9;
      if (t < d.tell) { P = POSE.hang; beat = 12; amp = 0.5; k = 8; } else { P = POSE.stoop; k = 14; }
    } else if (st === 'drop') {
      const d = MOVES.drop, t = a ? a.t : 9;
      if (t < d.track) { P = POSE.fly; beat = 10; amp = 0.5; over = { hipP: -0.8 }; } else { P = POSE.crouch; stone = smooth(d.track, d.track + d.hang * 0.8, t); lit = 1 - stone * 0.6; k = 12; }
    } else if (st === 'rise') {
      const t = a ? a.t : 9, up = MOVES.rise.up; P = t < up ? POSE.stand : POSE.fly; k = 10; beat = 12; amp = t < up ? 0.25 : 0.7;
      if (t < up) over = { hipY: -0.5 * smooth(0, up * 0.8, t), open: 1, flap: 0.8, thigh: 0.9, shin: -1.6, foot: 0.75 };
    } else if (f.mode === 'stagger') { P = POSE.stagger; k = 7; if (!f.grounded) { over = { open: 0.7, flap: 0.7 }; } }
    else if (st === 'ground' && !f.grounded) { P = POSE.stagger; over = { open: 0.8, flap: 0.6 }; }
    else if (a && a.def.pose === 'buffet') {
      /* the wings go wide and back, the chest comes up; then both are thrown forward together */
      const d = a.def, t = a.t, wind = smooth(0, d.hit[0] * 0.7, t), go = smooth(d.hit[0] - 0.12, d.hit[0] + 0.04, t), back = smooth(d.hit[1] + 0.1, d.dur, t);
      k = 16; over = { open: 1, fwd: (-0.75 * wind + 1.75 * go) * (1 - back), flap: 0.35 * wind * (1 - go), hipY: -0.2 + 0.2 * wind - 0.25 * go * (1 - back), hipP: -0.34 + 0.3 * wind - 0.4 * go * (1 - back), chest: 0.15 * wind, jaw: -0.5 * go * (1 - back), armOut: 0.5 * wind };
    } else if (a && a.def.pose === 'tail') {
      /* it drops low and looks back over a shoulder, the tail drawn round to one side; then the whole body goes round */
      const d = a.def, t = a.t, wind = smooth(0, d.hit[0] * 0.75, t), go = smooth(d.hit[0] - 0.08, d.hit[1] + 0.2, t), back = smooth(d.hit[1] + 0.25, d.dur, t);
      yawOff = -0.7 * wind * (1 - go) + TAU * go; k = 16;
      over = { hipY: -0.2 - 0.3 * wind * (1 - back), hipP: -0.34 - 0.3 * wind * (1 - back), tailS: (-1.3 * wind + 1.3 * go) * (1 - back) * 0, tailP: 0.25 * wind * (1 - back), tailC: 0.12 * wind, twist: -0.5 * wind * (1 - go), open: 0.3 + 0.3 * go * (1 - back), head: 0.12 - 0.3 * wind * (1 - go) };
      over.tailS = -1.1 * wind * (1 - go);
    } else if (a && a.def.pose === 'pounce') {
      const d = a.def, t = a.t, wind = smooth(0, d.lunge[0] * 0.8, t), go = smooth(d.lunge[0] - 0.05, d.lunge[0] + 0.1, t), back = smooth(d.hit[1] + 0.15, d.dur, t);
      k = 16; over = { hipY: -0.2 - 0.32 * wind * (1 - go) + 0.1 * go * (1 - back), hipP: -0.34 - 0.2 * wind - 0.4 * go * (1 - back), armU: 0.3 - 1.0 * wind * (1 - go) + 1.2 * go * (1 - back), armL: 0.35 + 0.6 * wind * (1 - go), armOut: 0.22 + 0.4 * go * (1 - back), jaw: -0.65 * go * (1 - back), open: 0.3 + 0.6 * wind, flap: 0.25 + 0.5 * wind * (1 - go) - 0.6 * go * (1 - back), thigh: 0.5 + 0.5 * wind * (1 - go), shin: -0.95 - 0.7 * wind * (1 - go) };
    } else if (st === 'ground' && G.t < g.spentT) { P = POSE.spent; k = 12; if (g.wasDrop) { stone = sat((g.spentT - G.t) / 0.6); lit = 1 - stone * 0.6; if (stone > 0.5) P = POSE.crouch; } }
    for (const key of KEYS) { const want = over && over[key] !== undefined ? over[key] : P[key] !== undefined ? P[key] : REST[key]; q[key] = damp(q[key], want, k, dt); }
    this.stone = damp(this.stone, stone, 6, dt); this.lit = damp(this.lit, lit, 5, dt);
    /* the wings' beat, and the sound of the stroke as it comes down */
    let flap = q.flap;
    if (beat) { this.wing += dt * beat; flap += Math.sin(this.wing) * amp; if (Math.sin(this.wing) > 0.6 && T - this.beat > 0.35) { this.beat = T; say('gg_wing', f.pos, 0.35); } }
    this.flv += (-this.fl * 150 - this.flv * 15) * dt; this.fl += this.flv * dt;
    /* in a turn it banks; struck out of the air it comes down end over end */
    const dy = this.lastYaw === null ? 0 : angDelta(this.lastYaw, s.yaw) / Math.max(dt, 1e-4); this.lastYaw = s.yaw;
    const flying = st === 'air' || st === 'toperch' || st === 'home' || st === 'pull';
    this.bank = damp(this.bank, flying ? clamp(dy * 0.5, -0.6, 0.6) : 0, 4, dt);
    this.tumble = st === 'ground' && !f.grounded && !f.dead ? this.tumble + dt * 7 : damp(this.tumble, 0, 12, dt);
    let pitch = 0; if (st === 'dive' && a && a.t >= a.def.tell) pitch = clamp(Math.atan2(f.vel.y, Math.hypot(f.vel.x, f.vel.z) || 1) * 0.45, -0.6, 0.3);
    q.pitch = damp(q.pitch, pitch, 10, dt);
    this.root.position.set(s.x, s.y + (this.tumble ? 0.9 * sat(this.tumble) : 0), s.z); this.root.rotation.set(q.pitch + this.tumble, s.yaw + yawOff, this.bank);
    const breathe = Math.sin(T * 1.4) * 0.015 * (1 - this.stone);
    b.hips.position.y = this.hipY + q.hipY + breathe - this.fl * 0.05; b.hips.rotation.set(q.hipP - this.fl * 0.15, q.twist, 0);
    b.spine.rotation.set(q.spine, -q.twist * 0.4, 0); b.chest.rotation.set(q.chest - this.fl * 0.2, -q.twist * 0.4, 0);
    /* it watches its mark when it is not stone */
    let look = 0; if (s.look && this.stone < 0.5 && st !== 'dead') look = clamp(angDelta(s.yaw + yawOff, Math.atan2(-(s.look.x - s.x), -(s.look.z - s.z))), -0.8, 0.8);
    this.look = damp(this.look || 0, look, 6, dt);
    b.neck.rotation.set(q.neck, this.look * 0.5, 0); b.head.rotation.set(q.head, this.look * 0.5, 0); b.jaw.rotation.set(q.jaw, 0, 0);
    const sw = q.tailS + Math.sin(T * 1.1) * 0.12 * (1 - this.stone);
    b.t1.rotation.set(q.tailP, sw * 0.3, 0); b.t2.rotation.set(q.tailC, sw * 0.3, 0); b.t3.rotation.set(q.tailC, sw * 0.25, 0); b.t4.rotation.set(q.tailC, sw * 0.25, 0);
    const fold = 1 - q.open;
    for (const [n, x] of [['L', 1], ['R', -1]]) {
      b['a' + n + 'U'].rotation.set(q.armU, 0, x * q.armOut); b['a' + n + 'L'].rotation.set(q.armL, 0, 0);
      b['l' + n + 'U'].rotation.set(q.thigh, 0, x * 0.12 * sat(q.thigh)); b['l' + n + 'L'].rotation.set(q.shin, 0, 0); b['l' + n + 'F'].rotation.set(q.foot, 0, 0);
      /* shut, the arm of the wing stands up behind the shoulder, the forearm hangs from it, and the fingers lie
         together and trail; open, it beats about the body's length */
      b['w' + n + 'A'].rotation.set(0, x * (-flap + q.fwd - fold * 0.35), x * fold * 0.72);
      b['w' + n + 'B'].rotation.set(0, x * -flap * 0.45, -x * fold * 2.0);
      b['w' + n + 'C'].rotation.set(0, 0, -x * fold * 0.25);
      b['w' + n + '1'].rotation.set(-fold * 0.5, 0, x * (fold * 0.62 + q.fan)); b['w' + n + '2'].rotation.set(-fold * 0.6, 0, x * (fold * 1.3 + q.fan * 0.5)); b['w' + n + '3'].rotation.set(-fold * 0.7, 0, x * fold * 1.75);
    }
    /* the wing that never finished does not keep time with the others */
    b.wX.rotation.set(-fold * 0.3 + Math.sin(T * 9.3) * 0.05 * (1 - this.stone), Math.sin(T * 5.1) * 0.12 * (1 - this.stone) + flap * 0.3, -fold * 0.4 + Math.sin(T * 13) * 0.04 * (1 - this.stone));
    /* stone is grey and dead; awake, the body darkens a little and the seams are lit, and lit harder under half */
    const u = this.rig.mesh.material.userData, tn = 1 - 0.16 * (1 - this.stone), pulse = 0.85 + 0.15 * Math.sin(T * (g.phase2 ? 7 : 3));
    u.tint.value.setRGB(tn * 0.97, tn, tn * 1.04);
    const lk = this.lit * pulse * (g.phase2 ? 1.9 : 1) * (f.mode === 'stagger' ? 0.4 : 1); this.rig.seams.material.color.setRGB(SEAM[0] * lk, SEAM[1] * lk, SEAM[2] * lk); this.rig.seams.visible = lk > 0.02;
    this.root.updateMatrixWorld(true);
  }
}

// ---- the court: a paved floor on the hilltop, five plinths in a bow at its north side, two broken pillars to perch
// on with a fallen drum beside each, and a row of columns behind. Made for the jump-in, shown only while the gargoyle is
const GREYS = [0x8e887a, 0x979081, 0x857f71, 0x9d9686, 0x7f7a6d];
const STATUES = [[-8.4, -3.6, 0.5], [-4.3, -5.6, 0.22], [4.3, -5.6, -0.22], [8.4, -3.6, -0.5]];
const PILLARS = [[-9.2, 2.2], [9.2, 1.2]];
const COLUMNS = [[-9, -11.6, 4.6], [-3.2, -12.2, 2.3], [3.2, -12.2, 4.6], [9, -11.6, 3.4]];
let court = null;
/* a plain statue: a robed and hooded figure with its hands together, two metres of it; `kind` 1 has lost its head,
   2 holds a bowl, 3 is broken off at the knee */
function statue(B, x, y, z, yaw, kind) {
  const c = Math.cos(yaw), s = Math.sin(yaw), w = ['b', 1];
  B.xf = (px, py, pz) => [x + px * c + pz * s, y + py, z - px * s + pz * c];
  if (kind === 3) { B.tube([{ p: [0, 0, 0], ru: 0.36, rv: 0.3, w, c: DARK }, { p: [0, 0.4, 0], ru: 0.31, rv: 0.26, w, c: STONE }, { p: [0.05, 0.62, 0.02], ru: 0.27, rv: 0.2, w, c: LIGHT, capC: PALE }], { u: [1, 0, 0], v: [0, 0, 1], seg: 8 }); B.xf = null; return; }
  B.tube([{ p: [0, 0, 0], ru: 0.36, rv: 0.3, w, c: DARK }, { p: [0, 0.5, 0], ru: 0.3, rv: 0.25, w, c: STONE }, { p: [0, 1.05, 0], ru: 0.25, rv: 0.2, w, c: STONE }, { p: [0, 1.42, -0.02], ru: 0.3, rv: 0.2, w, c: LIGHT }, { p: [0, 1.6, -0.02], ru: 0.3, rv: 0.19, w, c: STONE }, { p: [0, 1.7, -0.02], ru: 0.14, rv: 0.13, w, c: DARK, capC: kind === 1 ? PALE : DARK }], { u: [1, 0, 0], v: [0, 0, 1], seg: 9 });
  for (const sx of [1, -1]) B.tube([{ p: [0.3 * sx, 1.56, -0.02], ru: 0.09, rv: 0.1, w, c: STONE }, { p: [0.32 * sx, 1.22, -0.08], ru: 0.085, rv: 0.09, w, c: STONE }, { p: [0.14 * sx, 1.14, -0.24], ru: 0.07, rv: 0.07, w, c: DARK }, { p: [0.02 * sx, 1.18, -0.27], ru: 0.05, rv: 0.05, w, c: LIGHT }], { seg: 6 });
  if (kind === 2) B.tube([{ p: [0, 1.2, -0.3], ru: 0.06, rv: 0.06, w, c: DARK }, { p: [0, 1.3, -0.3], ru: 0.16, rv: 0.16, w, c: LIGHT, capC: DARK }], { u: [1, 0, 0], v: [0, 0, 1], seg: 8 });
  if (kind !== 1) { B.ellipsoid([0, 1.86, -0.03], [0.17, 0.2, 0.18], STONE, w, { ws: 8, hs: 6 }); B.ellipsoid([0, 1.83, -0.13], [0.1, 0.13, 0.08], DARK, w, { ws: 7, hs: 5 }); B.tube([{ p: [0, 1.7, 0.02], ru: 0.2, rv: 0.19, w, c: STONE }, { p: [0, 1.98, 0.03], ru: 0.19, rv: 0.2, w, c: LIGHT }, { p: [0, 2.1, 0.05], ru: 0.05, rv: 0.06, w, c: STONE }], { u: [1, 0, 0], v: [0, 0, 1], seg: 8 }); }
  B.xf = null;
}
function buildCourt() {
  const Z = Zones.vale, cx = GARG_AT.x, cz = GARG_AT.z, HALF = 14, R = rng('court:gargoyle');
  const top = GARG_AT.y;
  const M = new Mesher(3410), col = () => R.pick(GREYS), solid = [], floors = [];
  const box = (lx, lz, hx, hz, y0, y1, yaw = 0) => solid.push(Z.box(cx + lx, cz + lz, hx, hz, yaw, y0, y1));
  const floor = (lx, lz, hx, hz, y) => floors.push({ x: cx + lx, z: cz + lz, hx, hz, c: 1, s: 0, y, r: Math.hypot(hx, hz), high: false });
  M.at(cx, 0, cz);
  /* the floor: great slabs, a few of them lifted or gone to grass at the edges; four steps down on the south side */
  M.ink(0x7f7a6d, SURF.plaster, 0.1).box(0, top - 1.6, 0, HALF, 1.55, HALF);
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { if ((Math.abs(i) === 3 || Math.abs(j) === 3) && R.chance(0.22)) continue; const t = R.chance(0.12) ? R.range(0.02, 0.07) : 0; M.ink(col(), SURF.plaster, 0.16).box(i * 4, top - 0.04 + t, j * 4, 1.94, 0.05, 1.94, R.range(-0.012, 0.012)); }
  floor(0, 0, HALF, HALF, top); box(0, 0, HALF, HALF, -1e9, top - 0.02);
  for (let k = 1; k <= 4; k++) { const y = top - k * 0.42, lz = HALF + k * 1.1 - 0.55; M.ink(col(), SURF.plaster, 0.16).box(0, y - 0.6, lz, 4.5, 0.6, 0.55); floor(0, lz, 4.5, 0.55, y); box(0, lz, 4.5, 0.55, -1e9, y - 0.02); }
  /* a plinth: a base, a die and a cap */
  const plinth = (lx, lz, h, yaw, w = 0.72) => { M.ink(col(), SURF.plaster, 0.18).box(lx, top + 0.12, lz, w + 0.14, 0.12, w + 0.14, yaw); M.ink(col(), SURF.plaster, 0.18).box(lx, top + h / 2 + 0.06, lz, w, h / 2 - 0.12, w, yaw); M.ink(col(), SURF.plaster, 0.18).box(lx, top + h - 0.1, lz, w + 0.1, 0.1, w + 0.1, yaw); };
  plinth(0, -6, 1.5, 0, 0.85); box(0, -6, 0.95, 0.95, top, top + 1.5);
  const SB = new Builder([['b', null, 0, 0, 0]]);
  STATUES.forEach(([lx, lz, yaw], i) => { plinth(lx, lz, 1.2, yaw); box(lx, lz, 0.82, 0.82, top, top + (i === 3 ? 1.9 : 3.3), yaw); statue(SB, cx + lx, top + 1.2, cz + lz, Math.PI + yaw, i); });
  /* what is left of the fourth lies behind its plinth */
  { const [lx, lz] = STATUES[3]; M.ink(col(), SURF.plaster, 0.2).log(lx + 1.5, top + 0.27, lz - 1.2, 0.27, 0.7, 8, 0.6); solid.push(Z.circle(cx + lx + 1.5, cz + lz - 1.2, 0.6, top, top + 0.55)); }
  /* the colonnade behind: drums, a capital on the two that still stand whole, and a fallen drum or two */
  COLUMNS.forEach(([lx, lz, h]) => { let y = top; M.ink(col(), SURF.plaster, 0.18).box(lx, y + 0.12, lz, 0.75, 0.12, 0.75); y += 0.24; while (y < top + h - 0.01) { const d = Math.min(0.9, top + h - y); M.ink(col(), SURF.plaster, 0.2).drum(lx + R.range(-0.03, 0.03), y, lz + R.range(-0.03, 0.03), 0.52, 0.5, d, 12); y += d; } if (h > 4) M.ink(col(), SURF.plaster, 0.18).box(lx, y + 0.14, lz, 0.72, 0.14, 0.72); solid.push(Z.circle(cx + lx, cz + lz, 0.6, top, top + h + (h > 4 ? 0.28 : 0))); });
  M.ink(col(), SURF.plaster, 0.2).log(-5.6, top + 0.5, -10.2, 0.5, 0.45, 12, 0.4); solid.push(Z.circle(cx - 5.6, cz - 10.2, 0.7, top, top + 1));
  const group = new THREE.Group(); group.add(M.mesh('gargoyle-court'));
  const st = new THREE.Mesh(SB.geometry(), bodyMaterial()); st.castShadow = true; st.receiveShadow = true; group.add(st);
  /* the two pillars it mends on. Each is a mesh of its own, whole and fallen, and its own solid things: a pillar that
     has been broken under it is rubble for the rest of the fight */
  const pillars = PILLARS.map(([lx, lz], i) => {
    const W = new Mesher(3411 + i), Fm = new Mesher(3421 + i), H = GG.perch.top, toC = Math.sign(-lx), P = { x: cx + lx, z: cz + lz, top: top + H, dead: false, cracks: 0, solid: [], floors: [] };
    W.at(cx, 0, cz); Fm.at(cx, 0, cz);
    W.ink(col(), SURF.plaster, 0.18).box(lx, top + 0.14, lz, 0.82, 0.14, 0.82); let y = top + 0.28;
    while (y < top + H - 0.01) { const d = Math.min(0.8, top + H - y); W.ink(col(), SURF.plaster, 0.2).drum(lx + R.range(-0.03, 0.03), y, lz + R.range(-0.03, 0.03), 0.6, 0.58, d, 12); y += d; }
    Fm.ink(col(), SURF.plaster, 0.18).box(lx, top + 0.14, lz, 0.82, 0.14, 0.82); Fm.ink(col(), SURF.plaster, 0.2).drum(lx, top + 0.28, lz, 0.6, 0.55, 0.5, 12);
    for (let n = 0; n < 3; n++) { const a = R.range(0, TAU), r = 1.3 + n * 0.5; Fm.ink(col(), SURF.plaster, 0.2).log(lx + Math.cos(a) * r, top + 0.42, lz + Math.sin(a) * r, 0.42, 0.38, 10, R.range(0, 3)); }
    P.whole = W.mesh('gargoyle-pillar'); P.fallen = Fm.mesh('gargoyle-rubble'); P.fallen.visible = false; group.add(P.whole); group.add(P.fallen);
    P.col = Z.circle(P.x, P.z, 0.68, top, top + H); solid.push(P.col);
    /* the drum that fell from it, on its side toward the court's middle: a step up, from which a blade reaches the top */
    const bx = lx + toC * 1.75, bz = lz + 0.5; M2(group, cx, cz, bx, top, bz, col());
    floor(bx, bz, 0.62, 0.62, top + 1.1); box(bx, bz, 0.62, 0.62, top, top + 1.08);
    return P;
  });
  for (const f of floors) Z.floors.push(f);
  const home = (G.builtOf && G.builtOf.vale && G.builtOf.vale.group) || G.scene; home.add(group);
  return { group, top, solid, floors, pillars, on: true,
    show(on) {
      if (this.on === on) return; this.on = on; group.visible = on;
      for (const it of solid) it.dead = !on;
      for (const f of floors) { const i = Z.floors.indexOf(f); if (on && i < 0) Z.floors.push(f); else if (!on && i >= 0) Z.floors.splice(i, 1); }
      if (on) this.mend();
    },
    /* every pillar stands again */
    mend() { for (const P of pillars) { P.dead = false; P.cracks = 0; P.whole.visible = true; P.fallen.visible = false; P.col.dead = !this.on; } },
  };
}
/* a drum on end: the step beside a pillar */
function M2(group, cx, cz, lx, y, lz, c) { const m = new Mesher(77); m.at(cx, 0, cz); m.ink(c, SURF.plaster, 0.2).drum(lx, y, lz, 0.66, 0.64, 1.1, 12); group.add(m.mesh('gargoyle-drum')); }
function breakPillar(P) { P.dead = true; P.whole.visible = false; P.fallen.visible = true; P.col.dead = true; _a.set(P.x, P.top - 1.2, P.z); G.fx?.dust(_a, 26); G.fx?.spark(_a, 'dust', 30); say('boss_slam', _a, 0.9); G.cam?.shake(0.4); }

// ---- its mind
const ground = (f, x, z) => Zones[f.zone].groundAt(x, z, 1e9);
/* a point no further than r from its plinth */
function within(f, x, z, r, out) { const dx = x - f.home.x, dz = z - f.home.z, l = Math.hypot(dx, dz), k = l > r ? r / l : 1; out.x = f.home.x + dx * k; out.z = f.home.z + dz * k; return out; }
/* on the wing toward a point: its pace, and its heading turned to the way it goes */
function wing(f, x, y, z, sp, dt, k = 3) {
  const p = f.pos, dx = x - p.x, dy = y - p.y, dz = z - p.z, l = Math.hypot(dx, dy, dz) || 1, v = Math.min(sp, l * 2.5);
  f.vel.x = damp(f.vel.x, dx / l * v, k, dt); f.vel.y = damp(f.vel.y, dy / l * v, k, dt); f.vel.z = damp(f.vel.z, dz / l * v, k, dt);
  if (Math.hypot(f.vel.x, f.vel.z) > 1.2) f.yaw = dampAngle(f.yaw, Math.atan2(-f.vel.x, -f.vel.z), 5, dt);
  return l;
}
const roll = (f) => rng('gg:' + f.id + ':' + (++f.gg.n) + ':' + S.w.day);
const still = (f, dt, k = 9) => { f.vel.x = damp(f.vel.x, 0, k, dt); f.vel.y = damp(f.vel.y, 0, k, dt); f.vel.z = damp(f.vel.z, 0, k, dt); };
const begin = (f, mv) => { const a = f.startMove(mv); a.rate = 1; a.did = false; return a; };
function toAir(f) { const g = f.gg, R = roll(f), r = g.phase2 ? GG.circle2 : GG.circle; g.state = 'air'; f.act = null; f.grounded = false; g.airT = R.range(r[0], r[1]); const c = within(f, f.pos.x, f.pos.z, GG.arena - GG.ring, _b); g.ang = Math.atan2(f.pos.z - c.z, f.pos.x - c.x); }
/* it has come down: on its feet and spent, or (struck out of the air) falling */
function land(f, spent, drop) {
  const g = f.gg; g.state = 'ground'; f.act = null; f.grounded = true; f.pos.y = Zones[f.zone].groundAt(f.pos.x, f.pos.z, f.pos.y + 0.5); f.vel.set(0, 0, 0);
  g.spentT = G.t + spent; g.leaveT = G.t + spent + (g.phase2 ? GG.stay2 : GG.stay); g.blows = 0; g.wasDrop = !!drop; f.cool = 0.2; f.mode = 'move';
  G.fx?.dust(f.pos, drop ? 30 : 14); say(drop ? 'boss_slam' : 'boss_step', f.pos, 1); const d = G.player ? f.dist(G.player) : 99; if (d < 22) G.cam?.shake((drop ? 0.6 : 0.35) * (1 - d / 22));
}
function tumble(f) {
  const g = f.gg; if (g.state === 'perch') { g.perchCd = G.t + GG.perch.cd; /* off the pillar's top to its north side, where nothing stands, so that it does not come down inside it */ f.pos.z -= 1.7; }
  g.state = 'ground'; f.act = null; f.grounded = false; f.airT = 0; f.vel.y = 0; g.spentT = 0; g.leaveT = G.t + 6; g.blows = 0; g.wasDrop = false; g.pair = false;
}
const wantsPerch = (f) => { const g = f.gg; return f.hp < f.hpMax * GG.half && G.t >= g.perchCd && !!court && court.pillars.some((P) => !P.dead); };

function think(f, dt, tg, d) {
  const g = f.gg, Z = Zones[f.zone], p = f.pos; g.st += dt;
  /* its hide: stone asleep, stone mending, cracked open while it is spent or its footing is gone, and hard otherwise */
  f.armor = g.state === 'stone' ? GG.asleep : g.state === 'perch' && g.perchT >= GG.perch.turn ? 1 - GG.perch.take : g.state === 'ground' && (f.mode === 'stagger' || !f.grounded || G.t < g.spentT) ? 0 : GARGOYLE.armor;
  if (g.state === 'stone') {
    f.vel.set(0, 0, 0); f.yaw = f.home.yaw;
    if (f.ai !== 'fight' && tg && d < GG.wake && Math.abs(tg.pos.y - p.y) < 4) f.aggro();
    if (f.ai === 'fight') { g.state = 'wake'; g.st = 0; if (!G.boss) G.boss = f; G.fx?.dust(_a.set(p.x, p.y + 1, p.z), 18); }
    return true;
  }
  if (g.state === 'ground' && (f.mode === 'hurt' || f.mode === 'stagger' || !f.grounded)) { if (!f.grounded && f.mode !== 'stagger') still(f, dt, 2); return f.mode === 'move'; /* the fight's own rule has a struck body */ }
  /* its mark is gone, or has left the hill: home, and stone again */
  if (g.state !== 'home' && (!tg || Math.hypot(tg.pos.x - f.home.x, tg.pos.z - f.home.z) > GG.leash)) { g.state = 'home'; f.grounded = false; f.act = null; if (G.boss === f) G.boss = null; }
  if (g.state === 'home') { const y = court ? court.top + 1.5 : ground(f, f.home.x, f.home.z); const l = wing(f, f.home.x, Math.hypot(p.x - f.home.x, p.z - f.home.z) > 1.5 ? y + 3 : y, f.home.z, 10, dt); if (l < 0.3) f.reset(); return true; }
  if (!G.boss) G.boss = f;
  if (!g.phase2 && f.hp < f.hpMax * GG.half) { g.phase2 = true; say('gg_shriek', p, 1); G.cam?.shake(0.3); G.fx?.burst(f.anim.head(_a), SEAM, 40, 6, 0.1); }
  const a = f.act;
  if (g.state === 'wake') {
    still(f, dt); if (tg) f.yaw = dampAngle(f.yaw, f.yawTo(tg), 2, dt);
    if (g.st > 1.5) { g.state = 'rise'; begin(f, MOVES.rise).t = MOVES.rise.up; f.grounded = false; }
    return true;
  }
  if (g.state === 'rise') {
    const df = MOVES.rise; a.t += dt; still(f, dt);
    if (a.t >= df.up) { if (f.grounded) { f.grounded = false; G.fx?.dust(p, 12); } f.vel.y = GG.alt * 0.8 / (df.dur - df.up); }
    if (a.t >= df.dur) toAir(f);
    return true;
  }
  if (g.state === 'air') {
    /* round its mark, high; then down at it, one way or another */
    const c = within(f, tg.pos.x, tg.pos.z, GG.arena - GG.ring, _b); g.ang += g.dir * GG.speed / GG.ring * dt;
    const qx = c.x + Math.cos(g.ang) * GG.ring, qz = c.z + Math.sin(g.ang) * GG.ring, qy = ground(f, qx, qz) + GG.alt + Math.sin(g.st * 1.3) * 0.4;
    const off = wing(f, qx, qy, qz, GG.speed * 1.5, dt); g.airT -= dt;
    if (g.airT <= 0 && off < 4.5) {
      const R = roll(f);
      if (wantsPerch(f)) { g.state = 'toperch'; g.perch = court.pillars.filter((P) => !P.dead).sort((u, v) => Math.hypot(u.x - p.x, u.z - p.z) - Math.hypot(v.x - p.x, v.z - p.z))[0]; }
      else if (g.phase2 && G.t >= g.dropT && R.chance(0.45)) { g.state = 'drop'; begin(f, MOVES.drop); g.dropT = G.t + 9; say('gg_stone', p, 0.9); }
      else { g.state = 'dive'; begin(f, g.phase2 ? MOVES.dive2 : MOVES.dive); g.pair = g.phase2 && R.chance(0.6); say('gg_shriek', p, 1); }
      g.dir = R.chance(0.5) ? 1 : -1;
    }
    return true;
  }
  if (g.state === 'dive') {
    const df = a.def; a.t += dt;
    if (a.t < df.tell) { still(f, dt, 5); f.vel.y = damp(f.vel.y, 1.2, 5, dt); f.yaw = dampAngle(f.yaw, f.yawTo(tg), 7, dt); return true; }
    if (!a.did) {
      /* the line is set here, at where its mark will be in a tenth of a second, and is not changed */
      a.did = true; const m = within(f, tg.pos.x + tg.vel.x * 0.12, tg.pos.z + tg.vel.z * 0.12, GG.arena, _b), my = Z.groundAt(m.x, m.z, tg.pos.y + 0.5) + (g.pair ? 0.5 : 0);
      a.to = new V3(m.x, my, m.z); const left = df.tell + df.fly - a.t; f.vel.set((m.x - p.x) / left, (my - p.y) / left, (m.z - p.z) / left); f.yaw = Math.atan2(-f.vel.x, -f.vel.z);
    }
    /* something solid in its way: it breaks itself on that, and comes down in a heap */
    if (a.t < df.hit[0] + 0.05 && Z.blocked(p.x + f.vel.x * 0.05, p.y + 0.9, p.z + f.vel.z * 0.05, 0.45)) { G.fx?.dust(_a.set(p.x, p.y + 0.9, p.z), 24); say('boss_slam', p, 0.8); G.cam?.shake(0.4); f.vel.x *= -0.15; f.vel.z *= -0.15; f.hp = Math.max(1, f.hp - f.hpMax * 0.04); f.hpShown = G.t; f.onStagger(f.staggerDur); return true; }
    if (a.t >= df.hit[0]) for (const o of targets(f)) {
      if (o.dead || o.zone !== f.zone || a.hit.has(o)) continue;
      if (Math.hypot(o.pos.x - p.x, o.pos.z - p.z) > df.reach + o.radius || Math.abs(o.pos.y - p.y) > 2.2) continue;
      a.hit.add(o); strike(f, o, df, a, _a.set(o.pos.x, o.pos.y + o.height * 0.6, o.pos.z).clone(), p.x - f.vel.x * 0.1, p.z - f.vel.z * 0.1);
      if (g.state !== 'dive') return true; /* turned aside: it is already falling */
    }
    if (a.t >= df.tell + df.fly) {
      if (g.pair) { /* the first of two: it does not land, and is round again at once */ g.pair = false; g.state = 'pull'; g.st = 0; const vx = f.vel.x, vz = f.vel.z, l = Math.hypot(vx, vz) || 1; const q = within(f, p.x + vx / l * 9, p.z + vz / l * 9, GG.arena, _b); g.pullTo = new V3(q.x, ground(f, q.x, q.z) + GG.alt * 0.8, q.z); f.act = null; }
      else { p.x = a.to.x; p.z = a.to.z; land(f, g.phase2 ? GG.spent2 : GG.spent); }
    }
    return true;
  }
  if (g.state === 'pull') {
    const q = g.pullTo, l = wing(f, q.x, q.y, q.z, 13, dt, 5);
    if (l < 2.5 || g.st > 1.3) { g.state = 'dive'; begin(f, MOVES.again); say('gg_shriek', p, 0.8); }
    return true;
  }
  if (g.state === 'drop') {
    const df = a.def; a.t += dt;
    if (a.t < df.track) { const m = within(f, tg.pos.x, tg.pos.z, GG.arena, _b); a.mx = m.x; a.mz = m.z; a.my = Z.groundAt(m.x, m.z, tg.pos.y + 0.5); wing(f, m.x, a.my + GG.alt + 1.5, m.z, 16, dt, 6); }
    else if (a.t < df.track + df.hang) { f.vel.x = (a.mx - p.x) * 8; f.vel.z = (a.mz - p.z) * 8; f.vel.y = damp(f.vel.y, 0, 12, dt); if (!a.top) a.top = p.y; }
    else if (!a.did) { const u = sat((a.t - df.track - df.hang) / df.fall), top = a.top || p.y; f.vel.set(0, 0, 0); p.x = a.mx; p.z = a.mz; p.y = top + (a.my - top) * u * u;
      if (u >= 1) { a.did = true; p.y = a.my; G.fx?.ring(p.x, p.y, p.z, df.r, 0x9fd8ff, 0.5); blast(f, p.x, p.z, df.r, df, a); land(f, GG.dropSpent, true); return true; } }
    /* where it will come down is drawn on the ground from the first: a ring that closes */
    if (G.fx && a.mx !== undefined) { const k = 1 - 0.35 * sat(a.t / (df.track + df.hang)); for (let i = 0; i < 5; i++) { const an = Math.random() * TAU; G.fx.glow.emit(a.mx + Math.cos(an) * df.r * k, a.my + 0.12, a.mz + Math.sin(an) * df.r * k, 0, 0.5, 0, 0.3, 0.1, SEAM[0], SEAM[1], SEAM[2], 1); } for (let i = 0; i < 2; i++) { const an = Math.random() * TAU; G.fx.glow.emit(a.mx + Math.cos(an) * df.r, a.my + 0.1, a.mz + Math.sin(an) * df.r, 0, 0.2, 0, 0.25, 0.07, SEAM[0], SEAM[1], SEAM[2], 1); } }
    return true;
  }
  if (g.state === 'toperch') {
    const P = g.perch; if (!P || P.dead) { toAir(f); return true; }
    const far = Math.hypot(p.x - P.x, p.z - P.z), l = wing(f, P.x, far > 1.2 ? P.top + 2.6 : P.top, P.z, 11, dt, 5);
    if (far < 1.2 && l < 0.25) { g.state = 'perch'; g.perchT = 0; g.knock = 0; g.seen = null; p.set(P.x, P.top, P.z); f.vel.set(0, 0, 0); f.grounded = true; say('gg_stone', p, 1); G.fx?.dust(p, 8); }
    return true;
  }
  if (g.state === 'perch') {
    const P = g.perch, K = GG.perch; g.perchT += dt; f.vel.set(0, 0, 0); p.set(P.x, P.top, P.z);
    if (g.perchT < K.turn) f.yaw = dampAngle(f.yaw, f.yawTo(tg), 3, dt);
    else {
      if (f.hp < f.hpMax * K.cap) { f.hp = Math.min(f.hpMax * K.cap, f.hp + K.mend * dt); f.hpShown = G.t; if (G.fx && Math.random() < dt * 14) { const an = Math.random() * TAU; G.fx.glow.emit(p.x + Math.cos(an) * 0.9, p.y + Math.random() * 0.4, p.z + Math.sin(an) * 0.9, 0, 1.6, 0, 0.9, 0.08, SEAM[0], SEAM[1], SEAM[2], 1); } }
    }
    /* a blow made at the pillar's foot is a blow to the pillar: each swing counts once, a heavy one twice */
    if (tg.team === 'player' && tg.act && tg.act !== g.seen && tg.hitting && tg.hitting() && !tg.act.def.shot && Math.abs(tg.pos.y - (P.top - K.top)) < 1 && Math.hypot(tg.pos.x - P.x, tg.pos.z - P.z) < 2.5 && (P.x - tg.pos.x) * tg.fx + (P.z - tg.pos.z) * tg.fz > 0.4) {
      g.seen = tg.act; P.cracks += tg.act.def.big || tg.act.def.heavy || (tg.act.charge || 1) > 1.3 ? 2 : 1; _a.set(P.x - tg.fx * 0.6, tg.pos.y + 1.1, P.z - tg.fz * 0.6); G.fx?.spark(_a, 'dust', 14); G.fx?.dust(_a, 6); say('hit_metal', _a, 0.8); G.cam?.shake(0.12);
      if (P.cracks >= K.crack) { breakPillar(P); f.onStagger(f.staggerDur - 0.4); return true; }
    }
    if (g.knock >= K.knock) { G.fx?.dust(_a.set(p.x, p.y + 1, p.z), 16); f.onStagger(f.staggerDur); return true; }
    if (g.perchT > K.secs + K.turn) { g.perchCd = G.t + K.cd; G.fx?.dust(_a.set(p.x, p.y + 1, p.z), 14); say('gg_wake', p, 0.6); toAir(f); f.vel.y = 5; }
    return true;
  }
  /* on the ground */
  const want = f.yawTo(tg), near = d - tg.radius;
  if (a) {
    const df = a.def;
    if (a.t < df.hit[0] - 0.3) f.yaw = dampAngle(f.yaw, want, f.turn, dt);
    const alive = f.runMove(dt);
    if (!a.did && a.t >= df.hit[0] && df.noHit) {
      a.did = true;
      if (df.pose === 'buffet') {
        /* a gust down a cone before it: a guard holds it; anyone else is thrown back, and one in the air further */
        const cosA = Math.cos(df.arc); say('gg_wing', p, 1); G.cam?.shake(0.2);
        if (G.fx) for (let i = 0; i < 30; i++) { const an = f.yaw + (Math.random() - 0.5) * df.arc * 1.6, sp = 9 + Math.random() * 9; G.fx.soft.emit(p.x - Math.sin(an) * 1.2, p.y + 0.3 + Math.random() * 1.8, p.z - Math.cos(an) * 1.2, -Math.sin(an) * sp, 0.4, -Math.cos(an) * sp, 0.5, 0.3, 0.75, 0.74, 0.7, 0.35, 0.2, 2.5, 1.2); }
        for (const o of targets(f)) {
          if (o.dead || o.zone !== f.zone) continue; const dx = o.pos.x - p.x, dz = o.pos.z - p.z, l = Math.hypot(dx, dz) || 1;
          if (l > df.reach + o.radius || Math.abs(o.pos.y - p.y) > 3 || (dx * f.fx + dz * f.fz) / l < cosA) continue;
          const how = strike(f, o, df, a, _a.set(o.pos.x, o.pos.y + 1.1, o.pos.z).clone());
          if (how === 'hit') { const k = GG.push * (o.grounded ? 1 : 1.3); o.vel.x = dx / l * k; o.vel.z = dz / l * k; }
        }
      } else if (df.pose === 'tail') { say('gg_wing', p, 0.7); G.fx?.ring(p.x, p.y, p.z, df.r, 0xb8b2a4, 0.35); blast(f, p.x, p.z, df.r, df, a); }
    }
    if (!alive) { const R = rng('gap:' + f.id + ':' + f.swingN + ':' + S.w.day); f.cool = R.range(f.k.gap[0], f.k.gap[1]); g.blows++; f.mode = 'move'; g.last = df; f.swung(a, tg); }
    return true;
  }
  if (G.t < g.spentT) { still(f, dt); f.yaw = dampAngle(f.yaw, want, 0.8, dt); return true; }
  g.wasDrop = false;
  if (g.blows >= (g.phase2 ? GG.blows2 : GG.blows) || G.t > g.leaveT || near > 13 || (wantsPerch(f) && f.cool <= 0)) { g.state = 'rise'; begin(f, MOVES.rise); still(f, dt); say('gg_wing', p, 0.8); return true; }
  f.yaw = dampAngle(f.yaw, want, f.turn, dt);
  if (f.cool <= 0 && Math.abs(angDelta(f.yaw, want)) < 0.5) {
    const R = roll(f); let mv = null;
    if (near < 3.4) mv = g.last === MOVES.tail ? MOVES.buffet : g.last === MOVES.buffet ? MOVES.tail : R.chance(0.5) ? MOVES.tail : MOVES.buffet;
    else if (near < MOVES.pounce.range) mv = MOVES.pounce;
    if (mv) { const b = begin(f, mv); f.vel.x *= 0.3; f.vel.z *= 0.3; if (mv.lunge) b.lungeK = clamp((near - f.radius - 0.9) / mv.lunge[2], 0.15, 1); if (mv === MOVES.buffet) say('gg_wing', p, 1); return true; }
  }
  const sp = near > 2.6 ? f.k.fight : 0; f.vel.x = damp(f.vel.x, f.fx * sp, 7, dt); f.vel.z = damp(f.vel.z, f.fz * sp, 7, dt);
  return true;
}
GARGOYLE.think = think;

/* its body and what it keeps, onto a foe just made (actors/foes.js calls this where bodies are picked) */
export function attachGargoyle(f, T) {
  if (!court) court = buildCourt(); court.show(true);
  f.gg = { state: 'stone', st: 0, n: 0, dir: T() < 0.5 ? 1 : -1, ang: 0, airT: 0, phase2: false, pair: false, perch: null, perchT: 0, perchCd: -9, knock: 0, seen: null, dropT: -9, spentT: -9, leaveT: 0, blows: 0, last: null, wasDrop: false, pullTo: null };
  f.rig = buildGargoyle(); f.anim = new GargAnim(f.rig, f, T); f.heavies = false; f.armor = GG.asleep;
  const top = court.top + 1.5; f.pos.y = top; f.yaw = f.home.yaw;
  /* a flyer keeps its own height: the land's rule is for a body on the ground, or one that is falling */
  const phys = Actor.prototype.physics.bind(f);
  f.physics = (dt) => {
    const g = f.gg, p = f.pos;
    if (f.dead || g.state === 'ground') return phys(dt);
    if (g.state === 'stone' || g.state === 'perch' || g.state === 'wake') { f.grounded = true; return; }
    p.x += f.vel.x * dt; p.y += f.vel.y * dt; p.z += f.vel.z * dt;
    /* never under the ground, and never out of the region */
    const y = Zones[f.zone].groundAt(p.x, p.z, p.y + 2); if (p.y < y) p.y = y;
    p.x = clamp(p.x, -1000, 1000); p.z = clamp(p.z, -1000, 1000); f.wet = 0;
  };
  /* a blow is felt and no more, in the air or on the ground: stone does not flinch, and nothing but its footing
     breaking stops what it is doing. What a blow counts toward knocking it off its perch is kept */
  const hurt = f.onHurt.bind(f); f.onHurt = (from, def, kx, kz) => {
    const g = f.gg; if (g.state === 'perch') g.knock += def.shot || def.spell || def.word ? (def.burst || def.heavy || def.drawn ? 2 : def.dart ? 0.75 : 1) : 1.5;
    const act = f.act, mode = f.mode, mt = f.mt, vx = f.vel.x, vz = f.vel.z; hurt(from, def, kx, kz); f.act = act; f.mode = mode; f.mt = mt; f.vel.x = vx; f.vel.z = vz;
  };
  /* its footing broken anywhere but on the ground, it falls */
  const stag = f.onStagger.bind(f); f.onStagger = (dur) => { const up = f.gg.state !== 'ground' || !f.grounded; if (f.gg.state !== 'ground') tumble(f); stag((dur || 2) + (up ? 0.6 : 0)); };
  const parried = f.onParried.bind(f); f.onParried = (by) => { const was = f.gg.state; parried(by); if (was === 'dive') f.onStagger(f.staggerDur); };
  f.onLand = (sp) => { if (sp > 3) { G.fx?.dust(f.pos, 22); say('boss_step', f.pos, 1); const d = G.player ? f.dist(G.player) : 99; if (d < 22) G.cam?.shake(0.4 * (1 - d / 22)); } };
  const die = f.onDie.bind(f); f.onDie = (from, kx, kz) => { const up = f.gg.state !== 'ground'; f.gg.state = 'ground'; if (up) { f.grounded = false; f.airT = 0; } f.armor = GARGOYLE.armor; die(from, kx, kz); if (up) { f.vel.x *= 0.3; f.vel.z *= 0.3; } };
  const reset = f.reset.bind(f); f.reset = () => { reset(); const g = f.gg; Object.assign(g, { state: 'stone', st: 0, phase2: false, pair: false, perch: null, perchCd: -9, knock: 0, dropT: -9, spentT: -9, blows: 0, last: null, wasDrop: false }); f.pos.y = court.top + 1.5; f.grounded = true; f.armor = GG.asleep; court.mend(); if (G.boss === f) G.boss = null; };
  const dispose = f.dispose.bind(f); f.dispose = () => { court.show(false); f.rig.seams.geometry.dispose(); f.rig.seams.material.dispose(); dispose(); };
}
