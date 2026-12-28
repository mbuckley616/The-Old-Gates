/* global THREE */
// The Fire Elemental (a plain draft name; Session 3412; Michael, 23 Dec 2026: "More unique enemies, akin in difficulty
// and challenge to the Warden ... fights with interesting attack patterns and challenging combat"). A gate monster of
// the fire school, in OG-073's failing form: "grows a stone skeleton inside its flame". What a strained Tine gate makes
// (docs/lore_canon.md: the antibodies, familiar shapes built slightly wrong, glowing only at the seams): a man's
// skeleton of black stone, three metres tall, with nothing joining stone to stone but fire. It is wrong where the gate
// ran out of pattern: one arm a boulder on two forearm bones that hangs to the knee, the other side two thin arms out
// of one shoulder, a skull that rides a hand's width clear of the spine, one horn, one shin split in two.
//
// All of it is here: the body (`buildEmber`), how it moves (`EmberAnim`), the fire it leaves on the ground (pools,
// lines, the ring), its blows and its mind (`mind`, the kind's `think`: actors/foes.js asks it before the fight's own),
// and the stone floor its jump-in stands it on (`emberRow`). actors/foes.js holds only its row and three lines.
//
// The one thing no other enemy does: IT FIGHTS WITH THE GROUND. Fire it puts on the floor stays and burns whoever
// stands in it, so the floor shrinks as the fight goes on, and where you stand is the fight.
//   the gout    a thin arm draws back with fire kindling in the hand, and lobs it. It bursts where it lands and
//               leaves a burning pool. Be somewhere else: no guard stops the burst.
//   the furrow  the great fist goes up and comes down on the floor, and a line of fire runs out along the ground at
//               where you stood, and stays. Step off the line, or jump the head of it as it comes.
//   the ring    arms spread, a knee lifted, a stamp: a ring of fire runs out from it along the floor. Jump it, or
//               roll through it as it reaches you.
//   the flare   for one who crowds it too long: it curls in on itself and whitens, then bursts. Step away.
//   the slam    slow, both arms overhead and down. Guard it or roll it, and strike while the fist is in the floor.
// It is slow on its feet and worst from far off: close with it, strike, and leave before it flares. Under half its
// health the flame gutters and the stone shows: it walks faster, throws from both thin arms, sends two rings, its
// fires last longer, the flare and the slam leave fire where they fell, and a blow by hand while it stands in its
// own fire is answered with a lick of that fire. Nothing here reads your level; every roll that decides anything is
// off a seeded stream; nothing of the fire is saved; every number is a first guess.
import { G, say } from '../game/ctx.js';
import { Builder, makeSkeleton, bodyMaterial } from './rig.js';
import { strike, targets } from '../game/combat.js';
import { Zones } from '../world/collide.js';
import { lambert } from '../render/shared.js';
import { heightAt } from '../world/land.js';
import { clamp, damp, dampAngle, angDelta, smooth, sat, lerp, rng, TAU } from '../core/util.js';
import { S } from '../game/state.js';

const V3 = THREE.Vector3;
const _a = new V3(), _b = new V3(), _c = new V3();
const FIRE = [2.8, 1.05, 0.22], HOT = [3.0, 2.1, 0.8];

/* its row in KINDS (actors/foes.js). Three quarters of the keeper's health and its harm; only a heavy blow stops it
   between its own (`poise`), as with the keeper. It walks, and never runs. `sight` is short of the jump-in's twenty
   metres, so that it is looked at before it wakes. It leaves embers, as the gate's dead do */
export const EMBER = { hp: 360, power: 15, posture: 150, armor: 0.15, poise: 1, radius: 0.7, height: 3.0, mass: 4, walk: 1.5, run: 1.5, fight: 1.5, turn: 2.6, sight: 17, leash: 60, keep: 3, gap: [0.7, 1.3], moves: [], staggerDur: 2.6, idle: 'stand', voice: 'fe_wake', dies: 'fe_die', bloodless: true, metal: true, tellAt: 'hand', name: 'Fire Elemental', unique: true, loot: [['ember', 1, 3]], gold: [0, 0], think: null };

/* the fight's numbers. `arena`: how far from the middle of its floor it will walk. `crowdR`, `crowd`: a mark that has
   stood this near for this many seconds in all is flared at (the count runs down at `ease` a second when the mark
   is away). The clocks are how long each thing is spent after it is used. `quick`: what every clock and gap is
   multiplied by under half health; `fast`, `turn2`: its pace and its turn then; `longer`: what its fires' lives are
   multiplied by. `feet`: fire burns a body whose feet are within this of the floor it burns on, so a jump clears
   it and a landing does not. `first`, `every`: how soon fire burns one who steps into it, and how often after.
   `most`: how many fires may burn at once (the oldest is put out) */
export const EMB = {
  arena: 16.5, crowdR: 3.4, crowd: 3.2, crowd2: 2.4, ease: 2, half: 0.5, quick: 0.8, fast: 2.5, turn2: 3.3, longer: 1.7,
  goutCd: 3.4, lineCd: 4.6, ringCd: 6.5, flareCd: 4.5, slack: { flare: 1.4, slam: 0 },
  farR: 9, far: 0.55, eats: 0.45 /* (0.3 until Session 3884: one who stood and only clicked with a bow won 9 of 12) */, eatsWord: 0.45, feet: 0.5, first: 0.2, every: 0.6, lit: 0.3, out: 1.0, most: 14,
};
/* the blows. Nothing the floor does is guarded or turned (`unblockable`): it is left, jumped or rolled through. The
   slam is guarded at a heavy blow's price and not turned. `ground`: only one with feet on the floor is struck */
const BURST = { name: 'fe_burst', dmg: 1.0, post: 1.4, big: true, unblockable: true, parry: false, stop: 0.08 };
const LINE = { name: 'fe_line', dmg: 1.05, post: 1.4, big: true, unblockable: true, parry: false, stop: 0.08 };
const WAVE = { name: 'fe_wave', dmg: 0.95, post: 1.2, big: true, unblockable: true, parry: false, stop: 0.08 };
const FLARE = { name: 'fe_flare', dmg: 1.35, post: 2.0, big: true, unblockable: true, parry: false, stop: 0.1 };
const SLAM = { name: 'fe_slam', dmg: 1.55, post: 2.6, big: true, heavy: true, parry: false, stop: 0.14 };
const BURN = { name: 'fe_burn', dmg: 0.4, post: 0, unblockable: true, parry: false, stop: 0.02 };
const LASH = { name: 'fe_lash', dmg: 0.6, post: 0.6, unblockable: true, parry: false, stop: 0.05 };
/* the moves: none has a blade (`noHit`); each does its one thing at `at` (and `hit` says when to one who measures:
   the tell at the hand, a stock fighter's roll). None is stopped by an ordinary blow (`armor`). A fire's numbers
   ride on the move that makes it: `r` or `half` and `len`, and `life` in seconds */
export const MOVES = {
  gout: { name: 'fe_gout', pose: 'gout', dur: 1.9, at: 1.05, at2: 1.55, dur2: 2.4, noHit: true, armor: true, r: 2.4, life: 6, burst: 2.2, speed: 13, fall: 14, lead: 0.5, min: 6.5, max: 30 },
  line: { name: 'fe_line', pose: 'line', dur: 2.3, at: 0.95, hit: [0.95, 1.05], noHit: true, armor: true, half: 1.05, len: 17, v: 15, life: 4.5, min: 3.5, max: 21 },
  ring: { name: 'fe_ring', pose: 'ring', dur: 2.3, at: 1.15, at2: 1.9, dur2: 3.0, hit: [1.15, 1.25], noHit: true, armor: true, v: 9, max: 13, band: 0.75, range: 11 },
  flare: { name: 'fe_flare', pose: 'flare', dur: 2.3, at: 1.0, hit: [1.0, 1.1], noHit: true, armor: true, heavy: true, r: 3.9, pool: 3.0, life: 4.5 },
  slam: { name: 'fe_slam', pose: 'slam', dur: 3.1, at: 1.2, hit: [1.2, 1.32], lunge: [0.98, 1.2, 1.3], noHit: true, armor: true, heavy: true, rad: 1.9, range: 3.3, stuck: 2.35, pool: 1.3, life: 3.2 },
  gutter: { name: 'fe_gutter', pose: 'gutter', dur: 2.0, at: 1.05, noHit: true, armor: true },
};

// ---- the floor its jump-in stands it on: bare flagstones, level, raised a metre over the grass with a sloped apron
// of the same stone all round, so that it is walked onto from any side. Built when its row is asked for and taken
// away with it; it stands nowhere else (where the thing will live is Michael's call). Open grass 360 m west of the
// village, the levellest forty metres of that side with nothing nearer than a hundred
export const EMBER_AT = { x: -400, z: 220, half: 18, apron: 10, post: -8, from: 12 };
/* one that stands on a floor of some other place's making: that floor's middle and half its width, by the foe's id
   (the lesser gate's, world/gate2.js; Session 3437) */
export const YARD = {};
let arena = null, slabMat = null;
function buildArena() {
  if (arena) return arena;
  const A = EMBER_AT, Z = Zones.vale, out = A.half + A.apron; let hi = -1e9, lo = 1e9;
  for (let x = -out; x <= out; x += 2) for (let z = -out; z <= out; z += 2) { const h = heightAt(A.x + x, A.z + z); lo = Math.min(lo, h); if (Math.abs(x) <= A.half && Math.abs(z) <= A.half) hi = Math.max(hi, h); }
  const top = +(hi + 1.0).toFixed(2), slope = (top - lo + 0.8) / A.apron;
  const yAt = (lx, lz) => top - Math.max(0, Math.max(Math.abs(lx), Math.abs(lz)) - A.half) * slope;
  const floor = Z.floor(A.x, A.z, out, out, 0, yAt);
  /* the stones: slabs two metres by one, laid like bricks, each its own grey; a darker course where its walk ends,
     and the apron a shade under the floor. A slab that lies across the floor's edge is cut there, so that what is
     drawn is what is stood on */
  const pos = [], col = [], c = new THREE.Color(), R = rng('ember:floor'), cuts = (a, b) => [a, ...[-A.half, A.half].filter((q) => q > a + 0.01 && q < b - 0.01), b];
  for (let j = 0, z0 = -out; z0 < out - 0.01; j++, z0 += 1) for (let x0 = -out - (j & 1 ? 1 : 0); x0 < out - 0.01; x0 += 2) {
    const xa = Math.max(-out, x0), xb = Math.min(out, x0 + 2), z1 = z0 + 1, mx = (xa + xb) / 2, mz = z0 + 0.5, k = 0.8 + R() * 0.34;
    c.set(Math.max(Math.abs(mx), Math.abs(mz)) > A.half ? 0x56524c : Math.abs(Math.hypot(mx, mz) - EMB.arena - 0.7) < 0.55 ? 0x4c4945 : 0x6d6962);
    const X = cuts(xa, xb), Zs = cuts(z0, z1);
    for (let i = 0; i < X.length - 1; i++) for (let q = 0; q < Zs.length - 1; q++) for (const [x, z] of [[X[i], Zs[q]], [X[i], Zs[q + 1]], [X[i + 1], Zs[q]], [X[i + 1], Zs[q]], [X[i], Zs[q + 1]], [X[i + 1], Zs[q + 1]]]) { pos.push(x, yAt(x, z), z); col.push(c.r * k, c.g * k, c.b * k); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  if (!slabMat) slabMat = lambert({ vertexColors: true });
  const mesh = new THREE.Mesh(g, slabMat); mesh.position.set(A.x, 0, A.z); mesh.receiveShadow = true; mesh.frustumCulled = false; G.scene.add(mesh);
  return (arena = { floor, mesh, top });
}
function dropArena() {
  if (!arena) return; const F = Zones.vale.floors, i = F.indexOf(arena.floor); if (i >= 0) F.splice(i, 1);
  arena.mesh.parent?.remove(arena.mesh); arena.mesh.geometry.dispose(); arena = null;
}
/* its row in the table of who stands where (actors/foes.js asks only where the jump-in `ember` has set its flag): the
   floor is laid first, so that it and whoever faces it are stood on the stone */
export function emberRow() { const A = EMBER_AT, a = buildArena(); return { id: 'ember:0', kind: 'ember', x: A.x, z: A.z + A.post, y: a.top, yaw: Math.PI }; }

// ---- the body. It looks along -z; its right is +x. Every stone belongs to one bone whole, so nothing bends: the
// gaps between stones are where it moves, and where the fire shows
const BONES = [
  ['hips', null, 0, 1.42, 0], ['spine', 'hips', 0, 1.72, 0.02], ['chest', 'spine', 0, 2.05, 0], ['head', 'chest', 0, 2.62, -0.06], ['jaw', 'head', 0, 2.63, -0.02],
  ['rU', 'chest', 0.62, 2.38, 0], ['rL', 'rU', 0.78, 1.66, 0], ['rH', 'rL', 0.84, 1.0, -0.02],
  ['lU', 'chest', -0.58, 2.4, 0], ['lL', 'lU', -0.72, 1.78, 0], ['lH', 'lL', -0.78, 1.2, 0],
  ['mU', 'chest', -0.47, 2.04, 0.08], ['mL', 'mU', -0.63, 1.52, 0.05], ['mH', 'mL', -0.67, 1.02, 0.02],
  ['tR', 'hips', 0.27, 1.36, 0], ['sR', 'tR', 0.29, 0.72, 0], ['fR', 'sR', 0.29, 0.1, 0],
  ['tL', 'hips', -0.27, 1.36, 0], ['sL', 'tL', -0.3, 0.72, 0], ['fL', 'sL', -0.3, 0.1, 0],
];
const THIGH = 0.64, SHIN = 0.62, LEG = THIGH + SHIN;
const BASALT = [0x2f2e33, 0x28272b, 0x38363a, 0x232226], SEAM = 0x64200a, CHAR = 0x151416, PALE = 0x6a6259;
/* one stone from a to b: six-sided, thickest in its middle, pinched and heat-stained at each end, every ring a
   little off true so that no two are alike */
function rock(B, R, a, b, ra, rb, bone, o = {}) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]) || 1, ax = d.map((q) => q / L);
  const ref = Math.abs(ax[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let u = [ax[1] * ref[2] - ax[2] * ref[1], ax[2] * ref[0] - ax[0] * ref[2], ax[0] * ref[1] - ax[1] * ref[0]]; const ul = Math.hypot(u[0], u[1], u[2]); u = u.map((q) => q / ul);
  const v = [ax[1] * u[2] - ax[2] * u[1], ax[2] * u[0] - ax[0] * u[2], ax[0] * u[1] - ax[1] * u[0]];
  const tone = o.c || BASALT[Math.floor(R() * BASALT.length)], hot = o.hot === false ? tone : SEAM, w = [bone, 1], j = (k) => (R() - 0.5) * k;
  const at = (t, r, c) => ({ p: [a[0] + d[0] * t + j(0.02), a[1] + d[1] * t + j(0.02), a[2] + d[2] * t + j(0.02)], ru: r * (0.88 + R() * 0.26), rv: r * (0.88 + R() * 0.26) * (o.flat || 1), w, c });
  const rm = Math.max(ra, rb) * (o.swell || 1.1);
  B.tube([at(0, ra * 0.5, o.hotA === false ? tone : hot), at(0.14, ra, tone), at(0.5, rm, o.mid || tone), at(0.86, rb, tone), at(1, rb * 0.5, o.hotB === false ? tone : hot)], { u, v, seg: o.seg || 6 });
}
/* a shard: a stone that comes to a point */
function shard(B, R, a, b, r, bone, c = CHAR) { rock(B, R, a, b, r, r * 0.12, bone, { c, hotB: false, swell: 1 }); }

export function buildEmber() {
  const B = new Builder(BONES), R = rng('ember:body');
  /* the pelvis: two wings of stone that do not quite meet, and a wedge between them at the back */
  rock(B, R, [0.05, 1.4, 0.06], [0.4, 1.6, 0.0], 0.15, 0.13, 'hips', { flat: 0.7, swell: 1.25 }); rock(B, R, [-0.05, 1.4, 0.06], [-0.4, 1.6, 0.0], 0.15, 0.13, 'hips', { flat: 0.7, swell: 1.25 });
  rock(B, R, [0, 1.28, 0.1], [0, 1.56, 0.14], 0.1, 0.13, 'hips', { hot: false });
  /* the spine: five stones up the back, and not in a line */
  [[0.03, 1.62, 0.13, 'spine'], [-0.03, 1.78, 0.15, 'spine'], [0.05, 1.94, 0.16, 'chest'], [-0.01, 2.1, 0.15, 'chest'], [0.03, 2.26, 0.13, 'chest']].forEach(([x, y, z, bn]) => rock(B, R, [x, y - 0.062, z], [x, y + 0.062, z], 0.1, 0.1, bn, { swell: 1.2 }));
  /* the ribs: four on the left and three on the right, the lowest right one broken off short. Each from the spine
     out and round to the front, where nothing joins them: the fire in the chest is seen between them */
  const rib = (sx, y, cut, k = 1) => {
    const P = [[0.06 * sx, y, 0.16], [0.36 * sx * k, y - 0.02, 0.14], [0.54 * sx * k, y - 0.06, -0.08], [0.45 * sx * k, y - 0.12, -0.32], [0.2 * sx, y - 0.16, -0.43]];
    for (let i = 0; i < (cut || 4); i++) rock(B, R, P[i], P[i + 1], 0.066 - i * 0.005, 0.06 - i * 0.005, 'chest', { hotA: i === 0, hotB: i === (cut || 4) - 1, swell: 1.05, seg: 5 });
  };
  [[2.32, 0.92], [2.15, 1], [1.98, 1], [1.82, 0.9]].forEach(([y, k]) => rib(-1, y, 4, k)); [[2.32, 0.92], [2.14, 1], [1.97, 1]].forEach(([y, k]) => rib(1, y, 4, k)); rib(1, 1.81, 2, 0.9);
  /* the shoulder blades: two slabs on its back, and shards standing up off them and off the spine */
  rock(B, R, [0.14, 2.42, 0.22], [0.5, 1.98, 0.27], 0.2, 0.15, 'chest', { flat: 0.42, swell: 1.2, hot: false }); rock(B, R, [-0.14, 2.42, 0.22], [-0.46, 2.02, 0.26], 0.18, 0.13, 'chest', { flat: 0.42, swell: 1.2, hot: false });
  shard(B, R, [0.3, 2.36, 0.26], [0.5, 2.92, 0.6], 0.09, 'chest'); shard(B, R, [-0.28, 2.36, 0.26], [-0.4, 2.76, 0.56], 0.075, 'chest'); shard(B, R, [0.03, 2.3, 0.2], [0.06, 2.82, 0.62], 0.085, 'chest', BASALT[3]);
  shard(B, R, [0, 2.0, 0.22], [0.0, 2.3, 0.6], 0.07, 'chest'); shard(B, R, [0, 1.7, 0.2], [-0.03, 1.86, 0.5], 0.06, 'spine');
  /* the breastbone, in two pieces that do not meet */
  rock(B, R, [-0.02, 2.24, -0.43], [0, 2.04, -0.47], 0.075, 0.06, 'chest', { flat: 0.6 }); rock(B, R, [0.04, 1.97, -0.46], [0.02, 1.8, -0.42], 0.055, 0.035, 'chest', { flat: 0.6 });
  /* the shoulders: a bar of stone either side, a boulder for the great arm's and a small knuckle for the other */
  rock(B, R, [0.08, 2.42, 0.06], [0.5, 2.44, 0.02], 0.085, 0.1, 'chest'); rock(B, R, [-0.08, 2.42, 0.06], [-0.48, 2.45, 0.02], 0.075, 0.07, 'chest');
  rock(B, R, [0.5, 2.36, 0.02], [0.78, 2.5, 0.02], 0.2, 0.17, 'chest', { swell: 1.2, hot: false });
  shard(B, R, [0.66, 2.56, 0.05], [0.86, 2.86, 0.12], 0.07, 'chest'); shard(B, R, [0.56, 2.58, 0.1], [0.6, 2.8, 0.2], 0.05, 'chest');
  /* the skull, which rides clear of the spine: a long cranium, a heavy brow, hollow sockets, a row of pale teeth,
     and a jaw too long for it that hangs open. One horn, and the stump of the other */
  const H = 'head', skull = 0x4b4846;
  B.ellipsoid([0, 2.86, -0.02], [0.25, 0.24, 0.31], (x, y, z) => (y < 2.72 ? SEAM : z > 0.16 ? CHAR : skull), [H, 1], { ws: 7, hs: 5 });
  rock(B, R, [-0.25, 2.89, -0.25], [0.25, 2.89, -0.25], 0.07, 0.07, H, { hot: false, flat: 1.3, c: CHAR });
  for (const sx of [1, -1]) {
    B.box([0.105 * sx, 2.805, -0.29], [0.062, 0.05, 0.035], 0x050404, [H, 1]);                       /* a socket */
    rock(B, R, [0.21 * sx, 2.79, -0.14], [0.16 * sx, 2.66, -0.28], 0.062, 0.05, H, { hot: false });  /* a cheek */
  }
  rock(B, R, [0, 2.79, -0.31], [0, 2.7, -0.36], 0.036, 0.026, H, { hot: false, c: CHAR });
  for (let i = -3; i <= 3; i++) B.box([i * 0.045, 2.652, -0.325 + Math.abs(i) * 0.015], [0.016, 0.036, 0.014], PALE, [H, 1]);
  shard(B, R, [0.19, 2.98, 0.0], [0.5, 3.36, 0.14], 0.08, H, BASALT[3]); rock(B, R, [-0.19, 2.98, 0.0], [-0.28, 3.1, 0.04], 0.07, 0.055, H, { hotA: false });
  const J = 'jaw';
  rock(B, R, [-0.19, 2.62, -0.02], [-0.14, 2.47, -0.33], 0.05, 0.045, J, { hotB: false }); rock(B, R, [0.19, 2.62, -0.02], [0.14, 2.47, -0.33], 0.05, 0.045, J, { hotB: false });
  rock(B, R, [-0.15, 2.46, -0.33], [0.15, 2.46, -0.33], 0.05, 0.05, J, { hot: false });
  for (let i = -2; i <= 2; i++) B.box([i * 0.052, 2.515, -0.35], [0.016, 0.034, 0.014], PALE, [J, 1]);
  /* the great arm: one stone to the elbow, two side by side below it, and a boulder of a fist with three knuckles */
  rock(B, R, [0.64, 2.3, 0], [0.76, 1.76, 0], 0.15, 0.13, 'rU', { swell: 1.18 });
  rock(B, R, [0.72, 1.6, -0.06], [0.79, 1.1, -0.06], 0.09, 0.08, 'rL'); rock(B, R, [0.85, 1.6, 0.06], [0.9, 1.12, 0.05], 0.085, 0.075, 'rL');
  rock(B, R, [0.84, 1.03, -0.01], [0.88, 0.66, -0.02], 0.2, 0.19, 'rH', { swell: 1.3, hotB: false });
  for (const q of [-0.13, 0, 0.13]) rock(B, R, [0.86 + q * 0.4, 0.74, -0.16 + Math.abs(q) * 0.3], [0.87 + q * 0.5, 0.6, -0.2 + Math.abs(q) * 0.3], 0.075, 0.06, 'rH', { hot: false, c: CHAR });
  /* the two thin arms of the other side, each ending in three shards for a hand */
  const thin = (U, Lo, Hn, s, e, h, k) => {
    rock(B, R, [s[0], s[1] - 0.05, s[2]], [e[0], e[1] + 0.07, e[2]], 0.062 * k, 0.052 * k, U); rock(B, R, [e[0], e[1] - 0.07, e[2]], [h[0], h[1] + 0.06, h[2]], 0.05 * k, 0.04 * k, Lo);
    rock(B, R, [h[0], h[1] - 0.03, h[2]], [h[0] - 0.01, h[1] - 0.13, h[2]], 0.05 * k, 0.045 * k, Hn, { hotB: false });
    for (const q of [-1, 0, 1]) shard(B, R, [h[0] - 0.01 + q * 0.03, h[1] - 0.12, h[2] + q * 0.03], [h[0] - 0.02 + q * 0.07, h[1] - 0.4, h[2] - 0.05 + q * 0.05], 0.022 * k, Hn);
  };
  thin('lU', 'lL', 'lH', [-0.58, 2.4, 0], [-0.72, 1.78, 0], [-0.78, 1.2, 0], 1); thin('mU', 'mL', 'mH', [-0.47, 2.04, 0.08], [-0.63, 1.52, 0.05], [-0.67, 1.02, 0.02], 0.85);
  /* the legs: the right as a leg should be; the left shin two thin bones where one should be */
  rock(B, R, [0.27, 1.3, 0], [0.29, 0.82, 0], 0.15, 0.12, 'tR', { swell: 1.15 }); rock(B, R, [-0.27, 1.3, 0], [-0.3, 0.82, 0], 0.145, 0.115, 'tL', { swell: 1.15 });
  rock(B, R, [0.29, 0.79, -0.08], [0.29, 0.66, -0.11], 0.1, 0.09, 'sR', { hot: false, c: CHAR }); rock(B, R, [-0.3, 0.79, -0.08], [-0.3, 0.66, -0.11], 0.095, 0.085, 'sL', { hot: false, c: CHAR });
  rock(B, R, [0.29, 0.62, 0], [0.29, 0.2, 0], 0.125, 0.1, 'sR');
  rock(B, R, [-0.24, 0.62, -0.04], [-0.25, 0.2, -0.02], 0.07, 0.06, 'sL'); rock(B, R, [-0.37, 0.62, 0.05], [-0.36, 0.2, 0.04], 0.065, 0.055, 'sL');
  for (const [bn, x] of [['fR', 0.29], ['fL', -0.3]]) { rock(B, R, [x, 0.08, 0.14], [x, 0.07, -0.3], 0.11, 0.13, bn, { flat: 0.6, hotB: false, swell: 1.15 }); for (const q of [-0.09, 0, 0.09]) shard(B, R, [x + q, 0.06, -0.26], [x + q * 1.5, 0.03, -0.5], 0.045, bn); }
  /* cut into flat faces: it is rock, not flesh */
  const geo = B.geometry().toNonIndexed(); geo.computeVertexNormals();
  const skel = makeSkeleton(BONES), mesh = new THREE.SkinnedMesh(geo, bodyMaterial()), skeleton = new THREE.Skeleton(skel.list);
  mesh.add(skel.root); mesh.bind(skeleton); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  /* the seams: a coal where each joint should be, the fire in its chest, in its throat and far back in its sockets.
     One mesh on the same bones, drawn as light (brighter than white, so the bloom takes it: render/post.js) */
  const C = new Builder(BONES), core = (p, r, bone, c = 0xffffff) => C.ellipsoid(p, [r, r, r], c, [bone, 1], { ws: 6, hs: 4 });
  core([0, 2.08, -0.1], 0.24, 'chest'); core([0, 1.84, -0.06], 0.16, 'chest', 0xffb070); core([0, 2.5, -0.02], 0.1, 'chest'); core([0, 1.58, 0.06], 0.1, 'spine', 0xffb070);
  core([0.63, 2.36, 0], 0.085, 'rU'); core([0.77, 1.68, 0], 0.08, 'rL'); core([0.84, 1.06, -0.02], 0.075, 'rH');
  core([-0.58, 2.4, 0], 0.05, 'lU'); core([-0.72, 1.78, 0], 0.045, 'lL'); core([-0.78, 1.2, 0], 0.04, 'lH'); core([-0.47, 2.04, 0.08], 0.045, 'mU'); core([-0.63, 1.52, 0.05], 0.04, 'mL'); core([-0.67, 1.02, 0.02], 0.036, 'mH');
  core([0.27, 1.36, 0], 0.08, 'tR'); core([-0.27, 1.36, 0], 0.08, 'tL'); core([0.29, 0.73, 0], 0.062, 'sR'); core([-0.3, 0.73, 0], 0.06, 'sL'); core([0.29, 0.14, 0.02], 0.045, 'fR'); core([-0.3, 0.14, 0.02], 0.045, 'fL');
  for (const sx of [1, -1]) core([0.105 * sx, 2.805, -0.325], 0.04, 'head', 0xfff0c0);
  core([0, 2.58, -0.16], 0.09, 'head', 0xffc080);
  const coreMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const cores = new THREE.SkinnedMesh(C.geometry(), coreMat); cores.bind(skeleton, mesh.bindMatrix); cores.frustumCulled = false;
  /* and the flame it is wrapped in: cards of fire standing up off its stones, each turned to whoever looks. One mesh
     on the same bones again; most stand behind the stone they rise from, so the stone is read against them */
  const flames = new THREE.SkinnedMesh(cardGeo(WRAP, BONES), flameMat(1, 1)); flames.bind(skeleton, mesh.bindMatrix); flames.frustumCulled = false; flames.renderOrder = 4;
  const root = new THREE.Group(); root.add(mesh, cores, flames); root.rotation.order = 'YXZ';
  return { root, mesh, cores, flames, bones: skel.bones, list: skel.list };
}

// ---- fire, drawn. A card is a flat tongue of flame that stands up from a point and turns about its own height to
// face the camera; its shape is worked out where it is drawn, from noise that climbs. One program draws the fire
// the body wears (on its bones) and every fire on the ground. It goes out to the picture brighter than white, and
// hides a little of what is behind it, so that it is seen against a morning sky as well as against stone
const FLAME_V = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
attribute vec2 aCorner; attribute vec2 aSize; attribute float aSeed;
uniform float uTime; uniform float uSize;
varying vec2 vUv; varying float vSeed;
void main() {
  #include <skinbase_vertex>
  vec3 transformed = position;
  #include <skinning_vertex>
  vec4 wa = modelMatrix * vec4(transformed, 1.0);
  vec2 toCam = cameraPosition.xz - wa.xz; vec2 r = normalize(vec2(toCam.y, -toCam.x) + vec2(1e-5, 0.0));
  float fl = 0.86 + 0.2 * sin(uTime * (4.0 + aSeed * 5.0) + aSeed * 40.0);
  vec3 wp = wa.xyz + vec3(r.x, 0.0, r.y) * aCorner.x * aSize.x * (0.6 + 0.4 * uSize) + vec3(0.0, aCorner.y * aSize.y * uSize * fl, 0.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  vUv = aCorner; vSeed = aSeed;
}`;
const FLAME_F = /* glsl */`
uniform float uTime; uniform float uK; uniform float uHot;
varying vec2 vUv; varying float vSeed;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p) { return vn(p) * 0.55 + vn(p * 2.13 + 3.1) * 0.3 + vn(p * 4.37 + 7.7) * 0.15; }
void main() {
  float t = uTime * 2.1 + vSeed * 19.0;
  vec2 q = vec2(vUv.x * 1.5 + vSeed * 6.0, vUv.y * 2.3 - t);
  float n1 = fbm(q), n2 = fbm(q * 1.9 + 5.0);
  float up = vUv.y, prof = 1.0 - up;
  float x = vUv.x + (n1 - 0.5) * 0.85 * up;
  float w = prof * 0.72 + 0.1;
  float shape = 1.0 - smoothstep(w * 0.15, w, abs(x));
  float lick = smoothstep(0.0, 0.42, prof + (n2 - 0.6) * 1.1);
  float f = shape * lick * smoothstep(0.0, 0.07, up) * uK;
  float heat = clamp(f * (0.3 + 0.8 * prof * prof), 0.0, 1.0);
  vec3 col = mix(vec3(0.95, 0.08, 0.006), vec3(1.8, 0.36, 0.025), smoothstep(0.05, 0.45, heat));
  col = mix(col, vec3(2.5, 1.0, 0.16), smoothstep(0.5, 0.95, heat));
  col = mix(col, vec3(2.9, 2.4, 1.5), uHot * 0.45 * smoothstep(0.2, 0.9, heat));
  gl_FragColor = vec4(col * f, f * 0.7);
}`;
const TIME = { value: 0 };
function flameMat(k, size) {
  return new THREE.ShaderMaterial({ vertexShader: FLAME_V, fragmentShader: FLAME_F, uniforms: { uTime: TIME, uK: { value: k }, uSize: { value: size }, uHot: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation });
}
/* cards: [x, y, z, width, height, bone?] each. With bones, every card rides the bone named */
function cardGeo(list, bones) {
  const pos = [], corner = [], size = [], seed = [], ind = [], si = [], sw = [], idx = {}; if (bones) bones.forEach((d, i) => (idx[d[0]] = i));
  list.forEach((q, n) => {
    const s = ((n * 0.6180339) % 1);
    for (const [cx, cy] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { pos.push(q[0], q[1], q[2]); corner.push(cx, cy); size.push(q[3] / 2, q[4]); seed.push(s); if (bones) { si.push(idx[q[5]], 0, 0, 0); sw.push(1, 0, 0, 0); } }
    ind.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 1, n * 4 + 3, n * 4 + 2);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aCorner', new THREE.Float32BufferAttribute(corner, 2)); g.setAttribute('aSize', new THREE.Float32BufferAttribute(size, 2)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1));
  if (bones) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); }
  g.setIndex(ind); return g;
}
/* the flame the body wears: a crown and a mane off the skull, a sheet up the back, the shoulders, the arms and the
   fist, the hips and the knees */
const WRAP = [
  [0, 2.95, 0.1, 0.95, 1.7, 'head'], [0.16, 2.8, 0.26, 1.0, 1.4, 'head'], [-0.18, 2.66, 0.22, 0.8, 1.2, 'head'],
  [0, 2.42, 0.12, 0.9, 1.1, 'chest'], [0.62, 2.46, 0.16, 1.0, 1.6, 'chest'], [-0.54, 2.46, 0.14, 0.8, 1.3, 'chest'],
  [0.1, 2.0, 0.34, 1.6, 2.3, 'chest'], [-0.28, 1.8, 0.32, 1.2, 1.7, 'chest'], [0.34, 1.7, 0.3, 1.1, 1.6, 'chest'], [0, 1.82, -0.08, 0.6, 0.75, 'chest'],
  [0, 1.5, 0.28, 1.2, 1.5, 'spine'], [0, 1.25, 0.2, 1.1, 1.1, 'hips'],
  [0.72, 2.0, 0.12, 0.7, 1.15, 'rU'], [0.84, 1.3, 0.1, 0.66, 1.05, 'rL'], [0.87, 0.74, 0.12, 0.9, 1.2, 'rH'],
  [-0.66, 2.05, 0.08, 0.45, 0.85, 'lU'], [-0.76, 1.45, 0.06, 0.42, 0.8, 'lL'], [-0.79, 0.98, 0.04, 0.5, 0.85, 'lH'],
  [-0.56, 1.75, 0.14, 0.4, 0.7, 'mU'], [-0.67, 0.86, 0.06, 0.45, 0.8, 'mH'],
  [0.29, 0.9, 0.14, 0.6, 1.0, 'tR'], [-0.3, 0.9, 0.14, 0.56, 0.95, 'tL'], [0.29, 0.22, 0.14, 0.5, 0.75, 'sR'], [-0.3, 0.22, 0.14, 0.48, 0.75, 'sL'],
];
let poolGeo = null, lineGeo = null, hoopCards = null, discGeo = null, flatGeo = null, hoopGeo = null, ballGeo = null, softTex = null, stripTex = null;
function shapes() {
  if (poolGeo) return;
  const R = rng('ember:cards'), P = [], Ln = [], Hp = [];
  /* a pool's cards: scattered over a round of one metre, thicker and taller toward its middle (the round is drawn to its size) */
  for (let i = 0; i < 26; i++) { const r = Math.sqrt((i + 0.5) / 26) * 0.92, a = i * 2.39996 + R() * 0.5; P.push([Math.cos(a) * r, 0, Math.sin(a) * r, 1.0 + R() * 0.5, (1.5 - r * 0.7) * (0.8 + R() * 0.5)]); }
  /* a line's: along one metre of -z, to either side of it */
  for (let i = 0; i < 34; i++) Ln.push([(R() * 2 - 1) * 0.75, 0, -(i + R()) / 34, 0.95 + R() * 0.4, 0.9 + R() * 0.7]);
  /* the ring's: round a circle of one metre */
  for (let i = 0; i < 60; i++) { const a = (i + R() * 0.6) / 60 * TAU; Hp.push([Math.cos(a), 0, Math.sin(a), 1.0 + R() * 0.3, 1.0 + R() * 0.6]); }
  poolGeo = cardGeo(P); lineGeo = cardGeo(Ln); hoopCards = cardGeo(Hp);
  discGeo = new THREE.CircleGeometry(1, 40); discGeo.rotateX(-Math.PI / 2);
  flatGeo = new THREE.PlaneGeometry(1, 1); flatGeo.rotateX(-Math.PI / 2); flatGeo.translate(0, 0, -0.5); /* along -z from its origin */
  hoopGeo = new THREE.RingGeometry(0.9, 1.04, 72); hoopGeo.rotateX(-Math.PI / 2);
  ballGeo = new THREE.IcosahedronGeometry(1, 1);
  const tex = (draw) => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; draw(cv.getContext('2d')); return new THREE.CanvasTexture(cv); };
  softTex = tex((c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,0.75)'); g.addColorStop(0.85, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  stripTex = tex((c) => { const g = c.createLinearGradient(0, 0, 128, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.22, 'rgba(255,255,255,0.7)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(0.78, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
}
const lit = (map) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
const soot = (map) => new THREE.MeshBasicMaterial({ map, color: 0x050403, transparent: true, depthWrite: false, opacity: 0 });

// ---- fire on the ground. A fire is a round (`r`) or a line (`yaw`, `half`, and `len` that grows as its head runs
// out at `v`); it kindles for `EMB.lit` seconds, burns for its `life`, and dies down over `EMB.out`. Each has an id
// of its owner and a count (`ember:0:fire:7`). They are the foe's own (`f.em.fires`): nothing of them is saved,
// and they go when the fight does. Everything about them that decides anything is here; what is drawn follows it
function layFire(f, o) {
  shapes();
  const e = f.em, Z = Zones[f.zone], y = Z.groundAt(o.x, o.z, (o.y ?? f.pos.y) + 1) + 0.04, g = new THREE.Group(); g.position.set(o.x, y, o.z);
  const m = { ...o, id: f.id + ':fire:' + (++e.n), y, t: 0, g, life: o.life * (e.phase2 ? EMB.longer : 1), gone: false };
  const line = !!o.line; if (line) g.rotation.y = o.yaw;
  m.scorch = new THREE.Mesh(line ? flatGeo : discGeo, soot(line ? stripTex : softTex)); m.glow = new THREE.Mesh(line ? flatGeo : discGeo, lit(line ? stripTex : softTex)); m.glow.position.y = 0.02;
  m.cards = new THREE.Mesh(line ? lineGeo : poolGeo, flameMat(0, 1)); m.cards.frustumCulled = false; m.cards.renderOrder = 4; m.cards.position.y = 0.02;
  g.add(m.scorch, m.glow, m.cards); G.scene.add(g); e.fires.push(m); sizeFire(m);
  while (e.fires.filter((q) => !q.gone).length > EMB.most) { const old = e.fires.find((q) => !q.gone); old.gone = true; old.t = Math.max(old.t, old.life); }
  say('fe_whoosh', g.position, o.quiet ? 0.5 : 0.9);
  return m;
}
function sizeFire(m) {
  if (m.line) { const L = Math.max(0.05, m.len); m.scorch.scale.set(m.half * 2.5, 1, L + 0.6); m.glow.scale.set(m.half * 2.4, 1, L + 0.4); m.cards.scale.set(m.half, 1, L); }
  else { m.scorch.scale.set(m.r * 1.12, 1, m.r * 1.12); m.glow.scale.set(m.r * 1.05, 1, m.r * 1.05); m.cards.scale.set(m.r, 1, m.r); }
}
function dropFire(m) { m.g.parent?.remove(m.g); m.scorch.material.dispose(); m.glow.material.dispose(); m.cards.material.dispose(); }
/* is a point of the floor in this fire, give or take `pad` */
function inFire(m, x, z, pad = 0) {
  const dx = x - m.x, dz = z - m.z;
  if (!m.line) return dx * dx + dz * dz <= (m.r + pad) ** 2;
  const fx = -Math.sin(m.yaw), fz = -Math.cos(m.yaw), al = dx * fx + dz * fz, ac = Math.abs(dx * fz - dz * fx);
  return al >= -pad && al <= m.len + pad && ac <= m.half + pad;
}
/* how hot a fire is now, 0 to 1: nothing while it kindles, and nothing once it has died down */
const heat = (m) => sat(m.t / EMB.lit) * (1 - sat((m.t - m.life) / EMB.out));
const burning = (m) => m.t >= EMB.lit && m.t < m.life + EMB.out * 0.4;
/* the fire under a body, if it stands in one that burns */
function fireUnder(f, o, pad) { for (const m of f.em.fires) if (burning(m) && Math.abs(o.pos.y - m.y) < EMB.feet + 0.1 && inFire(m, o.pos.x, o.pos.z, pad)) return m; return null; }
function clearFires(f) {
  const e = f.em; for (const m of e.fires) dropFire(m); e.fires.length = 0;
  for (const s of e.shots) s.m.parent?.remove(s.m); e.shots.length = 0;
  for (const w of e.waves) dropWave(w); e.waves.length = 0; e.burn.clear();
}
function dropWave(w) { w.g.parent?.remove(w.g); w.hoop.material.dispose(); w.cards.material.dispose(); }
/* everything it has put on the floor or in the air, one step on: fires kindle, burn and die; a gout flies and lands;
   a ring runs out; a line's head runs along it; and whoever stands in fire is burned. `dead`: its owner is down, and
   nothing of this hurts any more; it only dies away */
function tick(f, dt, dead) {
  const e = f.em, here = f.zone === G.zone, hot = e.phase2 ? 1 : 0; TIME.value = G.t;
  /* gouts in the air */
  for (let i = e.shots.length - 1; i >= 0; i--) {
    const s = e.shots[i], Z = Zones[f.zone]; s.t += dt; s.v.y -= s.fall * dt; s.p.addScaledVector(s.v, dt); s.m.position.copy(s.p); s.m.visible = here; s.m.scale.setScalar(0.24 + 0.05 * Math.sin(s.t * 40));
    if (here && G.fx) G.fx.wake(s.p, FIRE, 1.5);
    let land = s.p.y <= Z.groundAt(s.p.x, s.p.z, s.p.y + 1) + 0.12 || s.t > 4 || Z.blocked(s.p.x, s.p.y, s.p.z, 0.1);
    if (!land && !dead) for (const o of targets(f)) if (!o.dead && o.zone === f.zone && !o.iframe && Math.hypot(o.pos.x - s.p.x, o.pos.z - s.p.z) < o.radius + 0.3 && s.p.y > o.pos.y && s.p.y < o.pos.y + o.height) land = true;
    if (!land) continue;
    s.m.parent?.remove(s.m); e.shots.splice(i, 1);
    if (dead) continue;
    const df = MOVES.gout, n = ++f.swingN;
    for (const o of targets(f)) { if (o.dead || o.zone !== f.zone || Math.hypot(o.pos.x - s.p.x, o.pos.z - s.p.z) > df.burst + o.radius * 0.5 || Math.abs(o.pos.y - s.p.y) > 2.4) continue; strike(f, o, BURST, { n, charge: 1 }, o.centre(new V3()), s.p.x, s.p.z); }
    if (G.fx) { G.fx.burst(s.p, FIRE, 40, 7, 0.14); G.fx.ring(s.p.x, s.p.y, s.p.z, df.burst, 0xff8a30, 0.4); }
    const near = G.player ? Math.hypot(G.player.pos.x - s.p.x, G.player.pos.z - s.p.z) : 99; if (near < 14) G.cam?.shake(0.3 * (1 - near / 14));
    layFire(f, { x: s.p.x, z: s.p.z, y: s.p.y, r: df.r, life: df.life });
  }
  /* rings on their way out: one with feet on the floor as the ring reaches them is struck; a jump or a roll is not */
  for (let i = e.waves.length - 1; i >= 0; i--) {
    const w = e.waves[i], df = MOVES.ring, was = w.r, max = w.max || df.max; w.r += (w.v || df.v) * dt; const k = 1 - sat((w.r - max + 3) / 3);
    w.g.visible = here; w.hoop.scale.set(w.r, 1, w.r); w.cards.scale.set(w.r, 1, w.r); w.cards.material.uniforms.uK.value = k; w.cards.material.uniforms.uHot.value = hot; w.hoop.material.color.setRGB(FIRE[0] * 0.5 * k, FIRE[1] * 0.5 * k, FIRE[2] * 0.5 * k);
    if (!dead) for (const o of targets(f)) {
      if (o.dead || o.zone !== f.zone || w.hit.has(o)) continue;
      const od = Math.hypot(o.pos.x - w.x, o.pos.z - w.z); if (od + o.radius * 0.5 < was - df.band || od - o.radius * 0.5 > w.r) continue;
      if (!o.grounded && o.pos.y - w.y > 0.35) continue; /* over it */
      const how = strike(f, o, WAVE, { n: w.n, charge: 1 }, o.centre(new V3()), w.x, w.z); if (how !== 'dodge') w.hit.add(o);
    }
    if (w.r >= max) { dropWave(w); e.waves.splice(i, 1); }
  }
  /* fires */
  for (let i = e.fires.length - 1; i >= 0; i--) {
    const m = e.fires[i]; m.t += dt * (dead ? 4 : 1); m.g.visible = here;
    if (m.line && m.len < m.full) {
      /* its head runs out along the floor, and is a blow to one standing where it passes */
      const was = m.len; m.len = Math.min(m.full, m.len + m.v * dt); sizeFire(m);
      const fx = -Math.sin(m.yaw), fz = -Math.cos(m.yaw), hx = m.x + fx * m.len, hz = m.z + fz * m.len;
      if (here && G.fx) for (let k = 0; k < 3; k++) G.fx.glow.emit(hx + (Math.random() - 0.5) * m.half * 2, m.y + 0.1, hz + (Math.random() - 0.5) * m.half * 2, fx * 4, 2 + Math.random() * 3, fz * 4, 0.35, 0.16, HOT[0], HOT[1], HOT[2], 1, 4, 1.5);
      if (!dead) for (const o of targets(f)) {
        if (o.dead || o.zone !== f.zone || m.hit.has(o)) continue;
        const dx = o.pos.x - m.x, dz = o.pos.z - m.z, al = dx * fx + dz * fz, ac = Math.abs(dx * fz - dz * fx);
        if (al < was - 0.5 || al > m.len + o.radius * 0.5 || ac > m.half + o.radius * 0.5) continue;
        if (!o.grounded && o.pos.y - m.y > 0.35) continue;
        const how = strike(f, o, LINE, { n: m.n, charge: 1 }, o.centre(new V3()), o.pos.x - fx, o.pos.z - fz); if (how !== 'dodge') m.hit.add(o);
      }
    }
    const h = heat(m), fl = 0.8 + 0.2 * Math.sin(G.t * 13 + i * 1.7) * Math.sin(G.t * 7.3 + i);
    m.cards.material.uniforms.uK.value = h; m.cards.material.uniforms.uSize.value = 0.35 + 0.65 * h; m.cards.material.uniforms.uHot.value = hot;
    m.glow.material.color.setRGB(FIRE[0] * 0.42 * h * fl, FIRE[1] * 0.42 * h * fl, FIRE[2] * 0.42 * h * fl); m.scorch.material.opacity = 0.6 * sat(m.t / 0.6) * (1 - sat((m.t - m.life - EMB.out * 0.5) / (EMB.out * 0.5)));
    /* sparks off it, a few */
    if (here && G.fx && h > 0.3 && Math.random() < dt * 9) { let x, z; if (m.line) { const al = Math.random() * m.len, ac = (Math.random() * 2 - 1) * m.half; x = m.x - Math.sin(m.yaw) * al - Math.cos(m.yaw) * ac; z = m.z - Math.cos(m.yaw) * al + Math.sin(m.yaw) * ac; } else { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * m.r; x = m.x + Math.cos(a) * r; z = m.z + Math.sin(a) * r; } G.fx.glow.emit(x, m.y + 0.3, z, (Math.random() - 0.5) * 0.8, 1.6 + Math.random() * 2.2, (Math.random() - 0.5) * 0.8, 0.7 + Math.random() * 0.6, 0.05, FIRE[0], FIRE[1] * 0.8, FIRE[2], 1, -0.3, 0.5); }
    if (m.t >= m.life + EMB.out) { dropFire(m); e.fires.splice(i, 1); }
  }
  if (dead) return;
  /* and whoever stands in one burns: soon after stepping in, and again every so often while they stay. A body in
     the middle of a roll is not touched; one in the air over it is not; it shoves them the short way out */
  for (const o of targets(f)) {
    if (o.dead || o.zone !== f.zone) { e.burn.delete(o); continue; }
    const m = fireUnder(f, o, o.radius * 0.3);
    if (!m) { e.burn.delete(o); continue; }
    if (!e.burn.has(o)) { e.burn.set(o, G.t + EMB.first); continue; }
    if (G.t < e.burn.get(o) || o.iframe) continue;
    let fx = m.x, fz = m.z; if (m.line) { const ax = -Math.sin(m.yaw), az = -Math.cos(m.yaw), al = clamp((o.pos.x - m.x) * ax + (o.pos.z - m.z) * az, 0, m.len); fx = m.x + ax * al; fz = m.z + az * al; }
    strike(f, o, BURN, { n: ++f.swingN, charge: 1 }, _a.set(o.pos.x, o.pos.y + 0.5, o.pos.z).clone(), fx, fz); e.burn.set(o, G.t + EMB.every);
    if (G.fx) G.fx.burst(_a.set(o.pos.x, o.pos.y + 0.4, o.pos.z), FIRE, 10, 3, 0.09);
  }
}

// ---- how it moves. Every bone is turned toward where the thing it is doing wants it; nothing is keyed. Angles are
// about x (a hanging limb swung forward), y and z (a limb swung out to its right)
const REST = {
  spine: [0.26, 0, 0], chest: [0.2, 0, 0], head: [-0.5, 0, 0], jaw: [0.36, 0, 0],
  rU: [0.12, 0, 0.2], rL: [0.4, 0, 0], rH: [0, 0, 0], lU: [0.25, 0, -0.3], lL: [0.9, 0, 0], lH: [0.2, 0, 0], mU: [0.45, 0, -0.2], mL: [1.2, 0, 0], mH: [0.3, 0, 0],
  tR: [0.3, 0, 0.1], sR: [-0.55, 0, 0], fR: [0.25, 0, 0], tL: [0.3, 0, -0.1], sL: [-0.55, 0, 0], fL: [0.25, 0, 0],
};
const POSES = {
  easy: { spine: [0.3, 0, 0], chest: [0.24, 0, 0], head: [0.2, 0, 0], jaw: [0.1, 0, 0], lU: [0.1, 0, -0.14], lL: [0.3, 0, 0], mU: [0.15, 0, -0.12], mL: [0.45, 0, 0] },
  goutW: { spine: [-0.12, 0.25, 0], chest: [-0.05, 0.5, 0], lU: [-1.25, 0, -0.75], lL: [1.7, 0, 0], lH: [0.5, 0, 0], head: [-0.15, -0.4, 0] },
  goutT: { spine: [0.3, -0.15, 0], chest: [0.2, -0.45, 0], lU: [1.95, 0, -0.25], lL: [0.12, 0, 0], lH: [-0.3, 0, 0], head: [-0.3, 0.2, 0] },
  gout2W: { spine: [-0.1, 0.2, 0], chest: [-0.05, 0.45, 0], mU: [-1.1, 0, -0.8], mL: [1.8, 0, 0], lU: [0.9, 0, -0.5], lL: [0.4, 0, 0] },
  gout2T: { spine: [0.32, -0.15, 0], chest: [0.22, -0.4, 0], mU: [2.0, 0, -0.3], mL: [0.12, 0, 0], lU: [0.5, 0, -0.5], lL: [0.5, 0, 0] },
  lineW: { spine: [-0.25, -0.2, 0], chest: [-0.15, -0.3, 0], head: [-0.2, 0, 0], rU: [2.95, 0, 0.25], rL: [0.55, 0, 0], lU: [0.5, 0, -0.6], mU: [0.6, 0, -0.5], tR: [0.3, 0, 0.05], sR: [-0.6, 0, 0], tL: [0.3, 0, -0.05], sL: [-0.6, 0, 0] },
  lineT: { spine: [0.8, 0.1, 0], chest: [0.42, 0.2, 0], head: [-0.75, 0, 0], jaw: [0.5, 0, 0], rU: [1.0, 0, -0.08], rL: [0.05, 0, 0], rH: [0.3, 0, 0], lU: [-0.4, 0, -0.7], lL: [0.6, 0, 0], mU: [-0.3, 0, -0.6], tR: [1.0, 0, 0.1], sR: [-1.6, 0, 0], tL: [1.0, 0, -0.1], sL: [-1.6, 0, 0] },
  slamW: { spine: [-0.38, 0, 0], chest: [-0.2, 0, 0], head: [-0.1, 0, 0], jaw: [0.6, 0, 0], rU: [3.0, 0, 0.12], rL: [0.5, 0, 0], lU: [2.85, 0, -0.1], lL: [0.4, 0, 0], mU: [2.5, 0, -0.2], mL: [0.6, 0, 0], tR: [0.25, 0, 0.06], sR: [-0.5, 0, 0], tL: [0.25, 0, -0.06], sL: [-0.5, 0, 0] },
  slamT: { spine: [0.85, 0, 0], chest: [0.42, 0, 0], head: [-0.7, 0, 0], jaw: [0.5, 0, 0], rU: [1.02, 0, -0.1], rL: [0.05, 0, 0], rH: [0.3, 0, 0], lU: [1.15, 0, 0.1], lL: [0.1, 0, 0], mU: [1.0, 0, 0.1], mL: [0.2, 0, 0], tR: [1.0, 0, 0.1], sR: [-1.6, 0, 0], tL: [1.0, 0, -0.1], sL: [-1.6, 0, 0] },
  ringW: { spine: [-0.2, 0, 0], chest: [-0.3, 0, 0], head: [-0.35, 0, 0], jaw: [0.7, 0, 0], rU: [0.25, 0, 1.4], rL: [0.25, 0, 0], lU: [0.2, 0, -1.45], lL: [0.2, 0, 0], mU: [0.2, 0, -1.05], mL: [0.3, 0, 0] },
  ringK: { tR: [1.3, 0, 0.1], sR: [-1.55, 0, 0], fR: [0.5, 0, 0] },
  ringT: { spine: [0.45, 0, 0], chest: [0.25, 0, 0], head: [-0.4, 0, 0], rU: [0.55, 0, 0.5], rL: [0.2, 0, 0], lU: [0.6, 0, -0.5], lL: [0.3, 0, 0], mU: [0.5, 0, -0.4], tR: [0.55, 0, 0.1], sR: [-0.9, 0, 0], tL: [0.5, 0, -0.1], sL: [-0.9, 0, 0] },
  flareW: { spine: [0.6, 0, 0], chest: [0.5, 0, 0], head: [0.45, 0, 0], jaw: [0, 0, 0], rU: [1.1, 0, -0.75], rL: [1.9, 0, 0], lU: [1.0, 0, 0.6], lL: [1.8, 0, 0], mU: [0.9, 0, 0.5], mL: [1.7, 0, 0], tR: [0.75, 0, 0.05], sR: [-1.25, 0, 0], tL: [0.75, 0, -0.05], sL: [-1.25, 0, 0] },
  flareT: { spine: [-0.3, 0, 0], chest: [-0.32, 0, 0], head: [-0.5, 0, 0], jaw: [0.9, 0, 0], rU: [0.3, 0, 1.6], rL: [0.2, 0, 0], lU: [0.3, 0, -1.6], lL: [0.2, 0, 0], mU: [0.25, 0, -1.2], mL: [0.2, 0, 0], tR: [0.12, 0, 0.12], sR: [-0.2, 0, 0], tL: [0.12, 0, -0.12], sL: [-0.2, 0, 0] },
  kneel: { spine: [0.62, 0, 0.06], chest: [0.3, 0, 0], head: [0.5, 0, 0.1], jaw: [0.4, 0, 0], rU: [0.75, 0, 0.1], rL: [0.1, 0, 0], lU: [0.2, 0, -0.1], lL: [0.25, 0, 0], mU: [0.2, 0, -0.1], mL: [0.3, 0, 0], tR: [1.45, 0, 0.1], sR: [-1.55, 0, 0], fR: [0.1, 0, 0], tL: [0.15, 0, -0.05], sL: [-1.5, 0, 0], fL: [1.0, 0, 0] },
  roar: { spine: [-0.4, 0, 0], chest: [-0.32, 0, 0], head: [-0.6, 0, 0], jaw: [1.0, 0, 0], rU: [-0.5, 0, 0.7], rL: [0.5, 0, 0], lU: [-0.5, 0, -0.75], lL: [0.6, 0, 0], mU: [-0.4, 0, -0.55], mL: [0.7, 0, 0], tR: [0.1, 0, 0.14], sR: [-0.2, 0, 0], tL: [0.1, 0, -0.14], sL: [-0.2, 0, 0] },
  heap: { spine: [1.15, 0, 0.2], chest: [0.55, 0.2, 0], head: [0.9, 0.3, 0.3], jaw: [0.9, 0, 0], rU: [0.5, 0, 0.5], rL: [0.3, 0, 0], lU: [0.4, 0, -0.5], lL: [0.4, 0, 0], mU: [0.3, 0, -0.4], mL: [0.4, 0, 0], tR: [1.55, 0, 0.35], sR: [-2.5, 0, 0], fR: [0.9, 0, 0], tL: [1.5, 0, -0.4], sL: [-2.45, 0, 0], fL: [0.9, 0, 0] },
};
const NAMES = Object.keys(REST);

export class EmberAnim {
  constructor(rig, f, r = Math.random) {
    this.rig = rig; this.b = rig.bones; this.root = rig.root; this.f = f; this.t = r() * 9; this.phase = r(); this.stepAt = 0;
    this.T = {}; this.cur = {}; for (const n of NAMES) { this.T[n] = [0, 0, 0]; this.cur[n] = REST[n].slice(); }
    this.hipY = this.b.hips.position.y; this.drop = 0; this.fl = { x: 0, z: 0, vx: 0, vz: 0 }; this.k = 1; this.size = 1; this.hot = 0; this.core = 1;
    rig.mesh.material.userData.glow.value.setRGB(0.02, 0.007, 0.0015);
    /* it is one of the world's fires: it lights the floor it stands on after dark and is heard to burn (game/play.js reads `G.fx.fires`) */
    this.lamp = { x: f.pos.x, y: f.pos.y + 1.8, z: f.pos.z, r: 1.1, ring: true, color: [1.0, 0.55, 0.22], zone: f.zone };
  }
  flinch(dx, dz, k = 1) { this.fl.vx += dx * 2.2 * k; this.fl.vz += dz * 2.2 * k; }
  head(out) { return out.setFromMatrixPosition(this.b.head.matrixWorld); }
  /* the great fist (1), or the hand of the upper thin arm (-1), or of the lower (-2) */
  hand(side, out) { return out.setFromMatrixPosition((side > 0 ? this.b.rH : side === -2 ? this.b.mH : this.b.lH).matrixWorld); }
  show(on) { const F = G.fx && G.fx.fires; if (!F) return; const i = F.indexOf(this.lamp); if (on && i < 0) F.push(this.lamp); else if (!on && i >= 0) F.splice(i, 1); }
  dispose() { this.show(false); this.rig.cores.geometry.dispose(); this.rig.cores.material.dispose(); this.rig.flames.geometry.dispose(); this.rig.flames.material.dispose(); }
  mix(name, k) { if (k <= 0) return; const P = POSES[name]; for (const n in P) { const t = this.T[n], p = P[n]; t[0] += (p[0] - t[0]) * k; t[1] += (p[1] - t[1]) * k; t[2] += (p[2] - t[2]) * k; } }
  update(dt, s) {
    const b = this.b, f = this.f, e = f.em, A = s.action, pose = A ? A.def.pose : null, T = this.T; this.t += dt; TIME.value = G.t;
    const dead = s.mode === 'dead', stag = s.mode === 'stagger', half = e.phase2;
    if (dead) tick(f, dt, true); /* its fires die down after it (its mind, which sees to them while it lives, is not asked once it is down) */
    for (const n of NAMES) { const r = REST[n], t = T[n]; t[0] = r[0]; t[1] = r[1]; t[2] = r[2]; }
    /* how bright its flame, how tall, how white; how bright its seams; how quick its bones come to where they are sent */
    let flame = half ? 0.62 : 1, size = half ? 0.72 : 1, hot = half ? 0.5 : 0, core = half ? 1.7 : 1, snap = 9, drop = null;
    const v = Math.hypot(s.vx, s.vz), walk = sat(v / 0.5);
    if (dead) { const q = smooth(0, 1.3, s.u); this.mix('kneel', smooth(0, 0.5, s.u)); this.mix('heap', smooth(0.35, 1.3, s.u)); drop = 0.55 * smooth(0, 0.5, s.u) + 0.42 * smooth(0.4, 1.3, s.u); flame = 1 - q; size = 1 - 0.6 * q; core = Math.max(0, 1 - s.u / 1.6) * (0.7 + 0.3 * Math.sin(s.u * 40)); hot = 0; snap = 6; }
    else if (stag) { this.mix('kneel', 1); drop = 0.58; flame *= 0.35; size *= 0.55; core *= 0.5 + 0.2 * Math.sin(this.t * 21); snap = 7; }
    else if (pose === 'gout') {
      const d = A.def, t = A.t, w = smooth(0, d.at * 0.7, t) * (1 - smooth(d.at - 0.12, d.at + 0.04, t)), th = smooth(d.at - 0.12, d.at + 0.05, t) * (1 - smooth(d.at + 0.22, d.at + 0.6, t));
      this.mix('goutW', w); this.mix('goutT', th);
      if (A.two) { const w2 = smooth(d.at - 0.1, d.at2 - 0.2, t) * (1 - smooth(d.at2 - 0.12, d.at2 + 0.04, t)), t2 = smooth(d.at2 - 0.12, d.at2 + 0.05, t) * (1 - smooth(d.at2 + 0.22, d.at2 + 0.6, t)); this.mix('gout2W', w2); this.mix('gout2T', t2); }
      snap = th > 0.05 ? 22 : 9;
    } else if (pose === 'line' || pose === 'slam') {
      const d = A.def, t = A.t, P = pose === 'line' ? 'line' : 'slam', w = smooth(0, d.at * 0.6, t) * (1 - smooth(d.at - 0.16, d.at - 0.02, t)), k = smooth(d.at - 0.16, d.at, t) * (1 - smooth((d.stuck || d.dur - 0.75), d.dur - 0.1, t));
      this.mix(P + 'W', w); this.mix(P + 'T', k); snap = k > 0.02 && t < d.at + 0.1 ? 30 : 9; if (t > d.at + 0.1) snap = 5;
      if (pose === 'slam') core *= 1 + 0.8 * w;
    } else if (pose === 'ring') {
      const d = A.def, t = A.t, again = A.two && t > d.at + 0.35, at = again ? d.at2 : d.at, t0 = again ? d.at + 0.35 : 0, w = smooth(t0, t0 + 0.4, t) * (1 - smooth(at - 0.12, at, t));
      const kn = smooth(at - 0.55, at - 0.25, t) * (1 - smooth(at - 0.1, at, t)), st = smooth(at - 0.1, at, t) * (1 - smooth(at + 0.25, at + 0.7, t));
      this.mix('ringW', sat(w)); this.mix('ringK', kn); this.mix('ringT', st); snap = st > 0.02 ? 26 : 10; flame *= 1 + 0.5 * sat(w); size *= 1 + 0.25 * sat(w);
    } else if (pose === 'flare') {
      const d = A.def, t = A.t, w = smooth(0, d.at * 0.55, t) * (1 - smooth(d.at - 0.1, d.at, t)), k = smooth(d.at - 0.1, d.at + 0.02, t) * (1 - smooth(d.at + 0.3, d.at + 0.75, t)), sl = smooth(d.at + 0.4, d.at + 0.8, t) * (1 - smooth(d.dur - 0.3, d.dur, t));
      this.mix('flareW', w); this.mix('flareT', k); this.mix('easy', sl); snap = k > 0.02 ? 28 : 9;
      /* the tell: its flame is drawn in close, and it whitens from the chest out */
      flame = lerp(flame, 0.5, w) * (1 - 0.6 * sl) + 1.6 * k; size = lerp(size, 0.4, w) + 1.1 * k; hot = Math.max(hot, w, k); core *= 1 + 2.2 * w * w + 1.5 * k - 0.5 * sl;
    } else if (pose === 'gutter') {
      const d = A.def, t = A.t, kn = smooth(0, 0.4, t) * (1 - smooth(d.at - 0.25, d.at, t)), ro = smooth(d.at - 0.2, d.at + 0.05, t) * (1 - smooth(d.dur - 0.45, d.dur, t));
      this.mix('kneel', kn); this.mix('roar', ro); drop = 0.58 * kn; flame = lerp(1, 0.15, kn) * (1 - ro) + 0.62 * ro + 1.2 * ro * (1 - smooth(d.at, d.at + 0.5, t)); size = lerp(1, 0.5, kn) * (1 - ro) + 0.72 * ro; core = 1 + 0.7 * ro + 1.5 * ro * (1 - smooth(d.at, d.at + 0.6, t)); hot = 0.5 * ro; snap = ro > 0.02 ? 16 : 7;
    } else if (!s.alert) { this.mix('easy', 1); flame *= 0.8; size *= 0.85; snap = 4; }
    else if (G.t < e.slackT) { this.mix('easy', 0.8); flame *= 0.55; size *= 0.7; core *= 0.6; }
    /* standing in its own fire under half, it burns up white from the feet: what tells a blow by hand it will be answered */
    if (e.kindled && !dead && !stag) { flame = Math.max(flame, 1.15); size = Math.max(size, 1.1); hot = Math.max(hot, 0.9); core *= 1.3; }
    /* its walk: heavy, the great arm swinging late, the thin ones kept up before it */
    if (walk > 0.02 && !dead && !stag) {
      this.phase = (this.phase + dt * v / 1.9) % 1; const ph = this.phase * TAU, am = walk * (pose ? 0.5 : 1);
      for (const [th, sh, ft, off] of [['tR', 'sR', 'fR', 0], ['tL', 'sL', 'fL', Math.PI]]) { const a = Math.sin(ph + off), c = Math.cos(ph + off); T[th][0] += 0.36 * a * am; T[sh][0] -= 0.55 * Math.max(0, c) * am; T[ft][0] = -(T[th][0] + T[sh][0]) * 0.8; }
      T.rU[0] -= 0.16 * Math.sin(ph - 0.5) * am; T.lU[0] += 0.1 * Math.sin(ph) * am; T.chest[1] += 0.09 * Math.sin(ph) * am; T.spine[2] += 0.035 * Math.sin(ph) * am;
      const st = Math.floor(this.phase * 2); if (st !== this.stepAt) { this.stepAt = st; if (!pose && f.ai === 'fight') { say('boss_step', f.pos, 0.55); const d = G.player ? f.dist(G.player) : 99; if (d < 12) G.cam?.shake(0.06 * (1 - d / 12)); G.fx?.dust(_a.setFromMatrixPosition((st ? b.fR : b.fL).matrixWorld), 3); } }
    }
    /* it breathes, and its head follows its mark */
    if (!dead) { const br = Math.sin(this.t * 1.4); T.chest[0] += 0.03 * br; T.rU[2] += 0.02 * br; T.lU[2] -= 0.03 * br; T.mL[0] += 0.08 * Math.sin(this.t * 2.3); T.lH[0] += 0.15 * Math.sin(this.t * 3.1); T.jaw[0] += 0.05 * Math.sin(this.t * 1.9); }
    if (s.look && !dead && !stag && !pose) { const ly = clamp(angDelta(s.yaw, Math.atan2(-(s.look.x - s.x), -(s.look.z - s.z))), -0.8, 0.8); T.head[1] += ly * 0.7; T.chest[1] += ly * 0.2; }
    /* struck, it rocks on its spine */
    const fl = this.fl; fl.vx += (-fl.x * 70 - fl.vx * 9) * dt; fl.vz += (-fl.z * 70 - fl.vz * 9) * dt; fl.x += fl.vx * dt; fl.z += fl.vz * dt;
    const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), lx = fl.x * cy - fl.z * sy, lz = fl.x * sy + fl.z * cy; T.spine[0] += clamp(-lz * 0.5, -0.4, 0.4); T.spine[2] += clamp(-lx * 0.5, -0.4, 0.4);
    const kq = 1 - Math.exp(-snap * dt);
    for (const n of NAMES) { const c = this.cur[n], t = T[n]; c[0] += (t[0] - c[0]) * kq; c[1] += (t[1] - c[1]) * kq; c[2] += (t[2] - c[2]) * kq; b[n].rotation.set(c[0], c[1], c[2]); }
    /* its hips ride as low as its longer leg lets them, or where a kneel puts them */
    const ext = (th, sh) => THIGH * Math.cos(this.cur[th][0]) + SHIN * Math.cos(this.cur[th][0] + this.cur[sh][0]);
    const want = drop !== null ? drop : clamp(LEG - Math.max(ext('tR', 'sR'), ext('tL', 'sL')), 0, 0.9);
    this.drop = damp(this.drop, want, drop !== null ? 7 : 18, dt);
    b.hips.position.y = this.hipY - this.drop + (walk > 0.02 && !dead ? Math.abs(Math.sin(this.phase * TAU)) * 0.03 : 0);
    b.hips.rotation.set(dead ? 0.25 * smooth(0.4, 1.3, s.u) : 0, 0, 0);
    this.root.position.set(s.x, s.y, s.z); this.root.rotation.set(0, s.yaw, 0);
    this.root.updateMatrixWorld(true);
    /* the fire it wears */
    this.k = damp(this.k, flame, 8, dt); this.size = damp(this.size, size, 8, dt); this.hot = damp(this.hot, hot, 6, dt); this.core = damp(this.core, core, 10, dt);
    const U = this.rig.flames.material.uniforms; U.uK.value = this.k; U.uSize.value = this.size; U.uHot.value = this.hot;
    const ck = this.core * (0.85 + 0.15 * Math.sin(this.t * 9) * Math.sin(this.t * 5.3)), w = this.hot;
    this.rig.cores.material.color.setRGB(lerp(2.0, 3.0, w) * ck, lerp(0.42, 2.0, w) * ck, lerp(0.05, 0.85, w) * ck);
    this.rig.mesh.material.userData.glow.value.setRGB(0.02 * this.core, 0.007 * this.core, 0.0015 * this.core);
    this.rig.flames.visible = this.k > 0.01;
    /* sparks off it, and smoke off the heap of it */
    if (G.fx && this.root.visible && !dead && Math.random() < dt * 14 * this.k) { const bn = [b.head, b.chest, b.rH, b.rU, b.lH, b.spine][Math.floor(Math.random() * 6)]; _a.setFromMatrixPosition(bn.matrixWorld); G.fx.glow.emit(_a.x + (Math.random() - 0.5) * 0.4, _a.y + 0.2, _a.z + (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.6, 1.4 + Math.random() * 2, (Math.random() - 0.5) * 0.6, 0.8 + Math.random() * 0.7, 0.045, FIRE[0], FIRE[1] * 0.8, FIRE[2], 1, -0.3, 0.5); }
    if (G.fx && dead && s.u < 6 && Math.random() < dt * 8) G.fx.soft.emit(s.x + (Math.random() - 0.5) * 0.9, s.y + 0.5, s.z + (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.3, 0.7 + Math.random() * 0.6, (Math.random() - 0.5) * 0.3, 2 + Math.random() * 1.5, 0.4, 0.2, 0.19, 0.18, 0.3, -0.05, 0.4, 0.5);
    this.lamp.x = s.x; this.lamp.z = s.z; this.lamp.y = s.y + 1.9 - this.drop; this.lamp.r = 0.5 + 0.6 * Math.min(this.k, 1.5); this.lamp.zone = s.zone;
    this.show(this.root.visible && !dead);
  }
}

// ---- its mind
function begin(f, mv) { const a = f.startMove(mv); a.rate = 1; a.did = false; a.did2 = false; f.vel.x *= 0.3; f.vel.z *= 0.3; return a; }
/* the fight is over without its death: nothing is left burning, and it is as it was before it woke */
function calm(f) { const e = f.em; clearFires(f); e.phase2 = false; e.kindled = false; e.crowd = 0; e.slackT = -9; e.goutT = e.lineT = e.ringT = e.flareT = -9; e.n = 0; e.woke = false; if (G.boss === f) G.boss = null; }
/* where a gout is thrown from a hand so as to come down at a place: a lob, slow enough to be walked out from under */
function lob(f, side, to) {
  shapes();
  const e = f.em, df = MOVES.gout, from = f.anim.hand(side, new V3()), dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz), T = clamp(d / df.speed, 0.75, 1.7);
  const v = new V3(dx / T, (to.y - from.y + 0.5 * df.fall * T * T) / T, dz / T), m = new THREE.Mesh(ballGeo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.material.color.setRGB(HOT[0], HOT[1], HOT[2]); m.position.copy(from); G.scene.add(m);
  e.shots.push({ p: from, v, m, t: 0, fall: df.fall }); say('ember_throw', f.pos, 1); G.fx?.burst(from, FIRE, 12, 3, 0.09);
}
/* where a mark that keeps its pace will be when a gout thrown now comes down, `lead` of the way; the floor there */
function aimAt(f, tg, lead) {
  const d = f.dist(tg), T = clamp(d / MOVES.gout.speed, 0.75, 1.7) * lead, x = tg.pos.x + tg.vel.x * T, z = tg.pos.z + tg.vel.z * T;
  return _c.set(x, Zones[f.zone].groundAt(x, z, tg.pos.y + 1), z).clone();
}
/* the floor under the great fist */
function fistAt(f) { const h = f.anim.hand(1, new V3()); h.y = Zones[f.zone].groundAt(h.x, h.z, f.pos.y + 1); return h; }

export function mind(f, dt, tg, d) {
  const e = f.em; tick(f, dt, false);
  /* under half, standing in its own fire: a blow by hand will be answered (see `attachEmber`) */
  e.kindled = e.phase2 && !!fireUnder(f, f, 0);
  if (f.mode === 'hurt' || f.mode === 'stagger') return false; /* the fight's own rule has it (actors/foes.js) */
  if (f.ai !== 'fight') { if (e.woke) calm(f); return false; }
  if (!tg || f.distHome() > f.leash || d > f.sight * 2.8) { f.act = null; calm(f); f.ai = 'return'; f.off = true; /* home, and whole before it stirs again */ return true; }
  e.woke = true; if (!G.boss) G.boss = f;
  const near = d - tg.radius - f.radius, k = (e.phase2 ? EMB.quick : 1) * (near > EMB.farR ? EMB.far : 1); /* it throws oftener at one who stands off */
  /* how long its mark has crowded it */
  if (near < EMB.crowdR) e.crowd += dt; else e.crowd = Math.max(0, e.crowd - dt * EMB.ease);
  if (f.act) { act(f, dt, tg, d); return true; }
  /* under half: the flame gutters, once, and from then on it is the other fight */
  if (!e.phase2 && f.hp < f.hpMax * EMB.half) { begin(f, MOVES.gutter); say('fe_gutter', f.pos, 1); return true; }
  const want = f.yawTo(tg), off = Math.abs(angDelta(f.yaw, want)), open = G.t < e.slackT, turn = e.phase2 ? EMB.turn2 : f.turn;
  f.yaw = dampAngle(f.yaw, want, open ? turn * 0.4 : turn, dt);
  if (!open && f.cool <= 0 && f.aiT > 0.3) {
    const R = rng('ai:' + f.id + ':' + f.swingN + ':' + S.w.day), G_ = MOVES;
    let mv = null;
    if (e.crowd >= (e.phase2 ? EMB.crowd2 : EMB.crowd) && near < G_.flare.r - 0.6 && G.t >= e.flareT) mv = 'flare';
    else if (near < G_.slam.range && off < 0.7) mv = G.t >= e.ringT && R.chance(0.22) ? 'ring' : 'slam';
    else if (near < G_.slam.range) mv = null; /* it turns to face one who has got round it */
    else if (near < G_.ring.range && G.t >= e.ringT && R.chance(0.5)) mv = 'ring';
    else if (near >= G_.line.min && near < G_.line.max && G.t >= e.lineT && off < 0.5 && (G.t < e.goutT || near < G_.gout.min || R.chance(0.45))) mv = 'line';
    else if (near >= G_.gout.min && near < G_.gout.max && G.t >= e.goutT && off < 0.9) mv = 'gout';
    if (mv) {
      const a = begin(f, MOVES[mv]); a.two = e.phase2 && (mv === 'gout' || mv === 'ring'); if (a.two) a.def = { ...a.def, dur: a.def.dur2 };
      if (mv === 'gout') { e.goutT = G.t + EMB.goutCd * k; say('ember_gather', f.pos, 1); }
      else if (mv === 'line') { e.lineT = G.t + EMB.lineCd * k; say('ember_gather', f.pos, 0.8); }
      else if (mv === 'ring') { e.ringT = G.t + EMB.ringCd * k; say('ember_gather', f.pos, 1); }
      else if (mv === 'flare') { e.flareT = G.t + EMB.flareCd * k; say('ember_gather', f.pos, 1); }
      else say('ember_gather', f.pos, 0.7);
      return true;
    }
  }
  /* between blows it walks at its mark, and stops where the slam reaches; never off its floor */
  let vx = 0, vz = 0;
  if (!open && near > MOVES.slam.range * 0.72) { const sp = e.phase2 ? EMB.fast : f.k.walk, slow = off > 1.2 ? 0.3 : 1; vx = -Math.sin(f.yaw) * sp * slow; vz = -Math.cos(f.yaw) * sp * slow; }
  const A = YARD[f.id] || EMBER_AT, hx = f.pos.x - A.x, hz = f.pos.z - A.z, hd = Math.hypot(hx, hz);
  if (hd > EMB.arena - 1) { const ox = hx / hd, oz = hz / hd, out = vx * ox + vz * oz; if (out > 0) { vx -= ox * out; vz -= oz * out; } if (hd > EMB.arena) { vx -= ox * 1.5; vz -= oz * 1.5; } }
  f.vel.x = damp(f.vel.x, vx, 5, dt); f.vel.z = damp(f.vel.z, vz, 5, dt);
  return true;
}
/* the move in hand */
function act(f, dt, tg, d) {
  const e = f.em, a = f.act, df = a.def, pose = df.pose, want = f.yawTo(tg), turn = e.phase2 ? EMB.turn2 : f.turn;
  /* it turns with its mark until a quarter second before the thing is done, and not after */
  if (a.t < df.at - 0.25 || (pose === 'gout' && a.two && a.t > df.at && a.t < df.at2 - 0.2)) f.yaw = dampAngle(f.yaw, want, turn * (pose === 'slam' ? 0.8 : 1.3), dt);
  /* fire is seen to kindle in the hand that will throw it, and to run down the great arm before a furrow */
  if (G.fx && pose === 'gout') { if (a.t < df.at) G.fx.mote(f.anim.hand(-1, _a), FIRE, 0.2 + 0.7 * sat(a.t / df.at)); else if (a.two && a.t < df.at2) G.fx.mote(f.anim.hand(-2, _a), FIRE, 0.2 + 0.7 * sat((a.t - df.at) / (df.at2 - df.at))); }
  if (G.fx && (pose === 'line' || pose === 'slam') && a.t < df.at) G.fx.mote(f.anim.hand(1, _a), pose === 'slam' ? HOT : FIRE, 0.3 + 0.8 * sat(a.t / df.at));
  if (G.fx && pose === 'ring' && a.t < df.at) { const an = Math.random() * TAU, r = 2.5 + Math.random() * 1.5; G.fx.glow.emit(f.pos.x + Math.cos(an) * r, f.pos.y + 0.1, f.pos.z + Math.sin(an) * r, -Math.cos(an) * 4, 0.6, -Math.sin(an) * 4, 0.5, 0.1, FIRE[0], FIRE[1], FIRE[2], 1); }
  const alive = f.runMove(dt), t = a.t;
  if (!a.did && t >= df.at) {
    a.did = true;
    if (pose === 'gout') lob(f, -1, aimAt(f, tg, df.lead));
    else if (pose === 'line') {
      const h = fistAt(f), yaw = f.yaw, A = YARD[f.id] || EMBER_AT;
      /* it runs out along the floor from the fist, as far as the floor goes */
      let len = df.len; const fx = -Math.sin(yaw), fz = -Math.cos(yaw), top = arena ? arena.top : h.y;
      if ((arena || YARD[f.id]) && Math.abs(h.y - top) < 0.3) for (let s = 1; s <= df.len; s += 0.5) if (Math.max(Math.abs(h.x + fx * s - A.x), Math.abs(h.z + fz * s - A.z)) > A.half - 0.3) { len = s; break; }
      const m = layFire(f, { line: true, x: h.x, z: h.z, yaw, half: df.half, len: 0.2, full: Math.max(3, len), v: df.v, life: df.life }); m.hit = new Set(); m.n = ++f.swingN;
      say('boss_slam', h, 0.7); G.cam?.shake(0.3); G.fx?.ring(h.x, h.y, h.z, 1.6, 0xff8a30, 0.4);
    } else if (pose === 'ring') wave(f);
    else if (pose === 'flare') {
      const n = ++f.swingN; say('fe_burst', f.pos, 1); G.cam?.shake(0.5);
      for (const o of targets(f)) { if (o.dead || o.zone !== f.zone || f.dist(o) > df.r + o.radius * 0.5 || Math.abs(o.pos.y - f.pos.y) > 2.6) continue; strike(f, o, FLARE, { n, charge: 1 }, o.centre(new V3()), f.pos.x, f.pos.z); }
      if (G.fx) { G.fx.burst(_a.set(f.pos.x, f.pos.y + 1.6, f.pos.z), HOT, 70, 11, 0.16); G.fx.ring(f.pos.x, f.pos.y, f.pos.z, df.r, 0xffb060, 0.45); }
      if (e.phase2) layFire(f, { x: f.pos.x, z: f.pos.z, r: df.pool, life: df.life, quiet: true });
      e.crowd = 0;
    } else if (pose === 'slam') {
      const h = fistAt(f), n = ++f.swingN; say('boss_slam', h, 1); G.cam?.shake(0.6);
      for (const o of targets(f)) { if (o.dead || o.zone !== f.zone || Math.hypot(o.pos.x - h.x, o.pos.z - h.z) > df.rad + o.radius * 0.5 || Math.abs(o.pos.y - h.y) > 2.2) continue; strike(f, o, SLAM, { n, charge: 1 }, o.centre(new V3()), f.pos.x, f.pos.z); }
      if (G.fx) { G.fx.ring(h.x, h.y, h.z, df.rad, 0xff9a40, 0.5); G.fx.burst(_a.set(h.x, h.y + 0.3, h.z), FIRE, 30, 6, 0.12); for (let i = 0; i < 8; i++) G.fx.dust(_b.set(h.x + (Math.random() - 0.5) * 2.4, h.y, h.z + (Math.random() - 0.5) * 2.4), 3); }
      if (e.phase2) layFire(f, { x: h.x, z: h.z, r: df.pool, life: df.life, quiet: true });
    } else if (pose === 'gutter') {
      e.phase2 = true; G.cam?.shake(0.5); G.fx?.burst(f.anim.head(_a), HOT, 60, 9, 0.14);
      for (const m of e.fires) if (!m.gone) m.life *= EMB.longer; /* what already burns, burns on */
    }
  }
  if (a.two && !a.did2 && t >= df.at2) { a.did2 = true; if (pose === 'gout') lob(f, -2, aimAt(f, tg, 1)); else if (pose === 'ring') wave(f); }
  if (!alive) {
    const R = rng('gap:' + f.id + ':' + f.swingN + ':' + S.w.day);
    f.cool = R.range(f.k.gap[0], f.k.gap[1]) * (e.phase2 ? EMB.quick : 1); f.mode = 'move';
    if (pose === 'flare') { e.slackT = G.t + EMB.slack.flare; f.cool = Math.max(f.cool, EMB.slack.flare); }
    else if (pose === 'gutter') f.cool = 0.3;
  }
}
/* a ring of fire leaves its feet */
function wave(f) {
  shapes();
  const e = f.em, y = Zones[f.zone].groundAt(f.pos.x, f.pos.z, f.pos.y + 1) + 0.05, g = new THREE.Group(); g.position.set(f.pos.x, y, f.pos.z);
  const hoop = new THREE.Mesh(hoopGeo, lit(null)), cards = new THREE.Mesh(hoopCards, flameMat(1, 1)); cards.frustumCulled = false; cards.renderOrder = 4; g.add(hoop, cards); G.scene.add(g);
  e.waves.push({ x: f.pos.x, z: f.pos.z, y, r: 0.7, g, hoop, cards, hit: new Set(), n: ++f.swingN });
  say('fe_burst', f.pos, 0.8); G.cam?.shake(0.4); G.fx?.ring(f.pos.x, y, f.pos.z, 2.2, 0xff8a30, 0.4);
}
EMBER.think = mind;
export { layFire, wave, tick, clearFires };   /* the fire a small one leaves is this one's (actors/gate-wisps.js; Session 3680) */

/* its body and what it keeps, onto a foe just made (actors/foes.js calls this where bodies are picked) */
/* what is thrown at it goes through its fire first. While the flame burns whole, as much of an arrow's harm as of a
   staff's dart is burnt up before it reaches the stone: given back as the blow lands (the bus's 'hit' comes before the
   count of who is down). Under half, with the flame guttered, a shot does all it does anywhere. The table of what each
   kind takes (game/weakness.js) is not used for this: the pack measures weapons against each other by it */
let eats = false;
function eat(att, tgt, dmg, def) {
  if (!tgt || tgt.type !== 'ember' || !tgt.em || tgt.em.phase2 || tgt.dead || !def || !def.shot) return;
  tgt.hp = Math.min(tgt.hpMax, tgt.hp + dmg * (def.word ? EMB.eatsWord : EMB.eats));
  if (G.fx) { const c = tgt.centre(_a); for (let i = 0; i < 6; i++) G.fx.glow.emit(c.x, c.y, c.z, (Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3, 0.35, 0.12, FIRE[0], FIRE[1], FIRE[2], 1); }
}
export function attachEmber(f, T) {
  if (!eats) { eats = true; G.on('hit', eat); }
  f.em = { fires: [], shots: [], waves: [], burn: new Map(), n: 0, phase2: false, kindled: false, crowd: 0, slackT: -9, goutT: -9, lineT: -9, ringT: -9, flareT: -9, woke: false };
  f.rig = buildEmber(); f.anim = new EmberAnim(f.rig, f, T); f.heavies = false;
  /* under half, a blow by hand that lands while it stands in its own fire is answered: the fire licks out at the one
     who struck. An arrow, a dart or the word is not answered, and nor is a blow at it anywhere else */
  const hurt = f.onHurt.bind(f); f.onHurt = (from, def, kx, kz) => {
    hurt(from, def, kx, kz);
    if (f.em.kindled && from && !from.dead && from.team !== f.team && !(def.shot || def.spell || def.word)) {
      strike(f, from, LASH, { n: ++f.swingN, charge: 1 }, from.centre(new V3()), f.pos.x, f.pos.z); say('fe_whoosh', f.pos, 0.8);
      if (G.fx) { const c = from.centre(_a); for (let i = 0; i < 16; i++) { const u = Math.random(); G.fx.glow.emit(lerp(f.pos.x, c.x, u), f.pos.y + 0.3 + u * (c.y - f.pos.y), lerp(f.pos.z, c.z, u), (Math.random() - 0.5) * 2, 1 + Math.random() * 3, (Math.random() - 0.5) * 2, 0.4, 0.14, HOT[0], HOT[1], HOT[2], 1, 0, 1.5); } }
    }
  };
  /* down: nothing of its fire hurts any more, and it dies away after it (EmberAnim sees to that); gone, or put back
     at its post: nothing is left at all */
  const die = f.onDie.bind(f); f.onDie = (from, kx, kz) => { for (const s of f.em.shots) s.m.parent?.remove(s.m); f.em.shots.length = 0; f.em.burn.clear(); f.em.kindled = false; die(from, kx, kz); };
  const reset = f.reset.bind(f); f.reset = () => { calm(f); reset(); };
  const dispose = f.dispose.bind(f); f.dispose = () => { clearFires(f); f.anim.dispose(); dispose(); dropArena(); };
}
