/* global THREE */
// The cave troll (Session 3400; Michael, 23 Dec 2026: "More unique enemies, akin in difficulty and challenge to the Warden
// ... fights with interesting attack patterns and challenging combat"). After OG-041's cave troll, in this game's own
// drawing: four metres to the top of its hump, a small head sunk forward between its shoulders, arms that hang to its
// shins, hide like wet rock with stone shards down its back and moss on everything that faces the sky. Shown and fought
// on its jump-in alone (`troll`) until he has seen it. The canon's own word for the thing is "cave troll" (Part II);
// the name on its bar is that, a plain draft.
//
// All of it is here: its body (`buildTroll`), how it moves (`TrollAnim`: the arms are placed by where each hand should
// be, so a fist lands where the blow is counted and stays in the ground it struck), its blows and its mind (`TrollMind`).
// actors/foes.js holds only its row and the few lines that hand a troll to these.
//
// The fight: slow, and every blow told from a long way off. Each is counted here, not by the blade's sweep, so that
// each can have a rule of its own:
//   the sweep   one arm drawn far back, then across at knee height from one side to the other. Jump it, roll through
//               it, be behind it or out of its reach. A guard holds it for nearly all your stamina; a turn turns it.
//   the smash   both fists overhead, then down where you stood. A fist stays in the ground it struck: the long opening.
//   the stamp   a knee lifted high, then a ring that runs out along the ground. Jump it, or roll through it.
//   the boulder torn up and thrown at one who stands off. It goes half way to where you are heading: turn aside.
//   the grab    for one who stays inside its arms: both spread wide, then shut. Caught, you are lifted over its head,
//               driven into the ground, picked up again and thrown (Session 3420; actors/taken.js): limp through all
//               of it, and you get up where you land.
// Below half it tears a slab of stone out of the ground, and its sweeps reach half again as far and may come back the
// other way. Nothing here reads your level; every roll that decides anything is off a seeded stream; every number is a
// first guess.
import { G, say } from '../game/ctx.js';
import { Builder, makeSkeleton, bodyMaterial } from './rig.js';
import { keptAhead, keptShape } from './builder.js';
import { strike, targets } from '../game/combat.js';
import { canTake, seize, hold, hurt, fling } from './taken.js';
import { Zones } from '../world/collide.js';
import { lambert } from '../render/shared.js';
import { Post } from '../render/post.js';
import { clamp, damp, dampAngle, angDelta, sat, smooth, rng, vnoise } from '../core/util.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion;

// ---- keyed values: [[t, v, linear?], ...], eased between keys; v a number or a list of them
const mixv = (a, b, u) => (typeof a === 'number' ? a + (b - a) * u : a.map((x, i) => x + (b[i] - x) * u));
function K(t, ks) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const a = ks[i - 1], b = ks[i]; return mixv(a[1], b[1], b[2] ? sat((t - a[0]) / (b[0] - a[0])) : smooth(a[0], b[0], t)); }
  return ks[ks.length - 1][1];
}

// ---- its blows. `hit` is when each lands (the tell, and what a measuring hand reads); `noHit` keeps the blade's sweep
// out of it; `armor` means a blow does not stop it. `guardK`: how much more a guard pays for it than for its harm.
const SWEEP_PHI = (t) => K(t, [[0, 0.9], [0.95, 2.3], [1.15, 2.25], [1.45, -1.4, 1], [2.0, -1.55], [2.9, 0.7]]);
const BACK_PHI = (t) => K(t, [[0, -1.45], [0.6, -1.8], [0.8, -1.75], [1.08, 2.0, 1], [1.6, 2.15], [2.6, 0.9]]);
const base = { noHit: true, armor: true, big: true, stop: 0.12 };
export const T = {
  sweep: { ...base, name: 't_sweep', troll: 'sweep', dur: 2.9, hit: [1.15, 1.45], tell: 1.15, dmg: 1.2, post: 2.4, lunge: [0.95, 1.3, 1.1], range: 3.9, reach: 3.5, low: 0.8, phi: SWEEP_PHI, guardK: 2.4 },
  sweep2: { ...base, name: 't_sweep2', troll: 'sweep', dur: 2.9, hit: [1.15, 1.45], tell: 1.15, dmg: 1.25, post: 2.6, lunge: [0.95, 1.3, 1.1], range: 5.6, reach: 5.25, low: 0.8, phi: SWEEP_PHI, guardK: 2.4, cut: 1.8 },
  back: { ...base, name: 't_back', troll: 'sweep', pose: 'back', dur: 2.6, hit: [0.8, 1.08], tell: 0.8, dmg: 1.1, post: 2.4, range: 5.6, reach: 5.25, low: 0.8, phi: BACK_PHI, guardK: 2.4 },
  smash: { ...base, name: 't_smash', troll: 'smash', dur: 4.3, hit: [1.45, 1.6], tell: 1.5, dmg: 1.5, post: 3.4, lunge: [1.2, 1.42, 2.2], range: 5.2, reach: 2.75, imp: 2.7, rad: 1.7, free: 3.75, heavy: true, parry: false, guardK: 2.2, stop: 0.16 },
  smash2: { ...base, name: 't_smash2', troll: 'smash', dur: 4.3, hit: [1.45, 1.6], tell: 1.5, dmg: 1.6, post: 3.6, lunge: [1.2, 1.42, 2.2], range: 6.6, reach: 6.3, imp: 4.3, rad: 1.9, free: 3.75, heavy: true, parry: false, guardK: 2.2, stop: 0.16 },
  stamp: { ...base, name: 't_stamp', troll: 'stamp', dur: 2.7, hit: [1.0, 1.1], tell: 1.5, dmg: 1.0, post: 2, range: 9.5, rad: 1.8, heavy: true, parry: false, unblockable: true, ground: true },
  throw: { ...base, name: 't_throw', troll: 'throw', dur: 3.9, dig: 0.95, throwAt: 2.2, dmg: 1.1, post: 2.2, speed: 22, lead: 0.5, rock: 0.55, range: 40, parry: false, guardK: 1.6, shot: false, gapK: 0.5 },
  grab: { ...base, name: 't_grab', troll: 'grab', dur: 3.1, hit: [0.95, 1.12], tell: 1.5, dmg: 0.9, post: 1, range: 3.2, reach: 3.0, arc: 1.25, lift: 1.8, fling: 10, up: 10, heavy: true, parry: false, unblockable: true },
  uproot: { ...base, name: 't_uproot', troll: 'uproot', dur: 3.4 },
};
/* What follows a grab that has closed on you (Session 3420; Michael, 23 Dec 2026: "if the cave troll grabs you, it
   should ragdoll slam you, doing a bit more damage, and then throw you in a ragdoll pose, and have the player recover
   after they land"). Counted from the catch: you are over its head by `high`, driven into the ground at `hit`, lifted
   again and thrown at `throwAt`, forward at `fling` m/s and up at `up`: about ten metres. The grab was 0.9 of its power
   of 30, 25 health off a new character; now the catch is 0.3 (`seize`) and the ground 0.8 (`GROUND`): 8 and 22, 30 in
   all. The throw, the landing and a wall met on the way cost nothing. One who fights beside you is lifted and thrown
   as before */
T.seize = { ...T.grab, dmg: 0.3 };
T.slam = { ...base, name: 't_slam', troll: 'slam', dur: 3.9, hit: [1.15, 1.2], tell: 1.15, high: 0.7, up2: 1.6, throwAt: 2.45, fling: 10, up: 8, post: 0 };
const GROUND = { name: 't_ground', dmg: 0.8, post: 0, big: true, unblockable: true, parry: false, stop: 0.16 };
/* the ring a stamp sends out: it leaves the foot at `v` metres a second and dies `max` metres off. One with both feet
   on the ground as it passes is struck; no guard stops it and nothing turns it */
const RING = { name: 't_ring', dmg: 0.75, post: 1.2, big: true, unblockable: true, parry: false, stop: 0.08, v: 10, max: 12, band: 0.7 };
const FAR = 9, HALF = 0.5, SMASH_SET = 0.6, GRAB = { within: 2.7, after: 2.8, every: 20 }, ROCK_FALL = 14;
export const TROLL = {
  hp: 700, power: 30, posture: 560, armor: 0.3, radius: 1.05, height: 3.9, mass: 14, walk: 1.3, run: 3.6, fight: 1.9, turn: 2.4, sight: 22, leash: 60, keep: 4.2, gap: [1.1, 1.8],
  moves: [T.sweep, T.smash, T.stamp, T.throw, T.grab], poise: 1, staggerDur: 3, idle: 'stand', voice: 'boss_roar', tellAt: 'hand', bloodless: false, name: 'Cave Troll', unique: true, boss: true, troll: true,
  loot: [['draught', 1, 2]], gold: [70, 95],
};

// ---- the body
const BONES = [
  ['hips', null, 0, 1.5, 0.12], ['spine', 'hips', 0, 1.95, 0.08], ['chest', 'spine', 0, 2.5, -0.1], ['neck', 'chest', 0, 2.95, -0.72], ['head', 'neck', 0, 3.0, -1.0], ['jaw', 'head', 0, 2.92, -1.02],
  ['aL', 'chest', 1.0, 3.0, -0.3], ['eL', 'aL', 1.22, 1.9, -0.38], ['wL', 'eL', 1.26, 0.86, -0.62],
  ['aR', 'chest', -1.0, 3.0, -0.3], ['eR', 'aR', -1.22, 1.9, -0.38], ['wR', 'eR', -1.26, 0.86, -0.62],
  ['tL', 'hips', 0.52, 1.42, 0.12], ['kL', 'tL', 0.62, 0.78, 0.0], ['fL', 'kL', 0.64, 0.16, 0.1],
  ['tR', 'hips', -0.52, 1.42, 0.12], ['kR', 'tR', -0.62, 0.78, 0.0], ['fR', 'kR', -0.64, 0.16, 0.1],
];
const HIDE = 0x8a8670, HIDE_D = 0x4a473a, BELLY = 0xa8a288, HAND = 0x5a5648, NAIL = 0x1c1a16, TUSK = 0xdcd2ab, EYE = 0xffb030, MOUTH = 0x2a1513, MOSS = 0x34501c, MOSS_B = 0x64852a, LICHEN = 0xa9a67c, STONE = 0x77736a, STONE_D = 0x55534a, RAG = 0x3b2d21, STRAND = 0x2a3016, STRAND_B = 0x4a5228, EARTH = 0x2e241a;
const hex = (h) => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];

/* the hide's plates (Session 3400, second pass): space is cut into cells about a scatter of points, and each cell is a
   slab of hide. `f2 - f1` is nought on the seam between two slabs; `id` is the slab's own number */
const h3 = (i, j, k, s) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7 + s * 19.19) * 43758.5453; return v - Math.floor(v); };
function plates(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let f1 = 9, f2 = 9, id = 0;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
    const i = ix + a, j = iy + b, k = iz + c, dx = i + h3(i, j, k, 1) - x, dy = j + h3(i, j, k, 2) - y, dz = k + h3(i, j, k, 3) - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < f1) { f2 = f1; f1 = d; id = h3(i, j, k, 4); } else if (d < f2) f2 = d;
  }
  return [f2 - f1, id];
}
/* every face that is all of one tag is cut into four, the new corners sharing what the old ones were bound to */
function refine(B, tag) {
  const I = B.ind, m = I.length, P = B.pos, mids = new Map();
  const mid = (a, b) => {
    const key = a < b ? a * 1e6 + b : b * 1e6 + a; let v = mids.get(key); if (v !== undefined) return v; v = P.length / 3;
    for (let c = 0; c < 3; c++) { P.push((P[a * 3 + c] + P[b * 3 + c]) / 2); B.col.push((B.col[a * 3 + c] + B.col[b * 3 + c]) / 2); }
    const w = new Map(); for (const q of [a, b]) for (let j = 0; j < 4; j++) { const wt = B.sw[q * 4 + j]; if (wt > 0) w.set(B.si[q * 4 + j], (w.get(B.si[q * 4 + j]) || 0) + wt / 2); }
    const e = [...w].sort((p, q) => q[1] - p[1]).slice(0, 4), tot = e.reduce((t, x) => t + x[1], 0) || 1;
    for (let j = 0; j < 4; j++) { B.si.push(e[j] ? e[j][0] : 0); B.sw.push(e[j] ? e[j][1] / tot : 0); }
    B.tags.push(tag); mids.set(key, v); return v;
  };
  for (let i = 0; i < m; i += 3) {
    const a = I[i], b = I[i + 1], c = I[i + 2]; if (B.tags[a] !== tag || B.tags[b] !== tag || B.tags[c] !== tag) continue;
    const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); I[i + 1] = ab; I[i + 2] = ca; I.push(ab, b, bc, ca, bc, c, ab, bc, ca);
  }
}

/* worked out in pieces, so that it can be made while one walks towards it (`beastsAhead`, actors/foes.js; Session 3880) */
function* trollShape() {
  const B = new Builder(BONES), X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  /* a block set at any angle: `rot` is turned about x, then y, then z, about its own middle */
  const slab = (c, h, rot, col, w) => {
    const e = new THREE.Euler(rot[0], rot[1], rot[2]), v = new V3();
    B.xf = (x, y, z) => { v.set(x - c[0], y - c[1], z - c[2]).applyEuler(e); return [v.x + c[0], v.y + c[1], v.z + c[2]]; };
    B.box(c, h, col, w); B.xf = null;
  };
  /* a shard of stone, or a strand of moss: a point on a root */
  const spike = (p, d, len, r, col, w, tip = col, seg = 5) => { const q = (k) => [p[0] + d[0] * len * k, p[1] + d[1] * len * k, p[2] + d[2] * len * k]; const u = Math.abs(d[1]) > 0.8 ? X : Y, vv = Math.abs(d[1]) > 0.8 ? Z : (Math.abs(d[0]) > 0.7 ? Z : X); B.tube([{ p: q(0), ru: r, rv: r * 0.8, w, c: col }, { p: q(0.5), ru: r * 0.62, rv: r * 0.5, w, c: col }, { p: q(1), ru: r * 0.06, rv: r * 0.06, w, c: tip }], { u, v: vv, seg }); };
  B.tag = 'hide';
  /* the trunk: a pelvis, a paunch, a barrel of a chest pitched forward, and the hump of the shoulders over all of it */
  B.tube([
    { p: [0, 1.12, 0.14], ru: 0.5, rv: 0.44, w: ['hips', 1], c: HIDE_D },
    { p: [0, 1.4, 0.14], ru: 0.74, rv: 0.62, rvF: 0.68, w: ['hips', 1], c: HIDE },
    { p: [0, 1.8, 0.1], ru: 0.88, rv: 0.72, rvF: 0.92, w: ['hips', 0.5, 'spine', 0.5], c: HIDE },
    { p: [0, 2.2, 0.04], ru: 0.98, rv: 0.82, rvF: 0.9, w: ['spine', 1], c: HIDE },
    { p: [0, 2.65, -0.1], ru: 1.12, rv: 0.96, rvF: 0.8, w: ['chest', 1], c: HIDE },
    { p: [0, 3.05, -0.24], ru: 1.16, rv: 1.0, rvF: 0.66, w: ['chest', 1], c: HIDE },
    { p: [0, 3.42, -0.2], ru: 0.98, rv: 0.9, rvF: 0.5, w: ['chest', 1], c: HIDE },
    { p: [0, 3.74, -0.06], ru: 0.66, rv: 0.62, rvF: 0.36, w: ['chest', 1], c: HIDE_D },
    { p: [0, 3.93, 0.04], ru: 0.22, rv: 0.22, w: ['chest', 1], c: HIDE_D },
  ], { u: X, v: Z, seg: 18 });
  B.ellipsoid([0, 3.36, 0.3], [0.98, 0.6, 0.7], HIDE, ['chest', 1], { ws: 14, hs: 8 });
  /* the neck comes forward out of the chest, not up, and the head hangs on the end of it below the shoulders' line */
  B.tube([{ p: [0, 2.86, -0.5], ru: 0.5, rv: 0.46, w: ['chest', 0.7, 'neck', 0.3], c: HIDE }, { p: [0, 2.95, -0.8], ru: 0.4, rv: 0.38, w: ['neck', 1], c: HIDE }, { p: [0, 3.0, -1.02], ru: 0.33, rv: 0.33, w: ['neck', 0.4, 'head', 0.6], c: HIDE }], { u: X, v: Y, seg: 12 });
  const H = ['head', 1], J = ['jaw', 1];
  B.tag = 'skin';
  B.ellipsoid([0, 3.1, -1.1], [0.4, 0.33, 0.42], HIDE, H, { ws: 12, hs: 8 });
  /* a brow like a lintel, the eyes far back under it; an upper jaw that juts, and a nose flattened onto it */
  B.ellipsoid([0, 3.25, -1.4], [0.43, 0.13, 0.21], HIDE_D, H, { ws: 10, hs: 5 });
  B.ellipsoid([0, 3.0, -1.5], [0.28, 0.13, 0.21], HIDE, H, { ws: 10, hs: 6 });
  B.ellipsoid([0, 3.1, -1.63], [0.11, 0.1, 0.09], HIDE_D, H, { ws: 8, hs: 5 });
  for (const sx of [1, -1]) {
    B.ellipsoid([0.21 * sx, 3.29, -1.47], [0.18, 0.1, 0.13], HIDE, H, { ws: 8, hs: 5 });
    B.ellipsoid([0.31 * sx, 3.04, -1.3], [0.14, 0.15, 0.19], HIDE, H, { ws: 8, hs: 5 });
    B.ellipsoid([0.4 * sx, 3.14, -1.0], [0.05, 0.17, 0.11], HIDE_D, H, { ws: 6, hs: 5 }); /* a ragged ear */
  }
  /* the lower jaw: wider than the skull, hung open, thrust out past the upper */
  B.tube([{ p: [0, 2.84, -1.0], ru: 0.4, rv: 0.15, w: J, c: HIDE_D }, { p: [0, 2.73, -1.32], ru: 0.41, rv: 0.16, w: J, c: HIDE }, { p: [0, 2.72, -1.6], ru: 0.35, rv: 0.14, w: J, c: HIDE }, { p: [0, 2.77, -1.75], ru: 0.17, rv: 0.08, w: J, c: HIDE_D }], { u: X, v: Y, seg: 10 });
  B.tag = null; yield;
  B.ellipsoid([0, 2.88, -1.4], [0.27, 0.09, 0.27], MOUTH, H, { ws: 8, hs: 4 }); /* the dark of the mouth between them */
  for (const sx of [1, -1]) {
    B.ellipsoid([0.17 * sx, 3.15, -1.5], [0.09, 0.06, 0.07], 0x100d0a, H, { ws: 6, hs: 4 }); B.ellipsoid([0.17 * sx, 3.145, -1.55], [0.04, 0.028, 0.025], EYE, H, { ws: 6, hs: 4 });
    /* tusks that rise from the corners of the lower jaw, outside the upper lip; pegs between them, and teeth above */
    B.tube([{ p: [0.27 * sx, 2.8, -1.6], ru: 0.075, rv: 0.075, w: J, c: TUSK }, { p: [0.32 * sx, 3.02, -1.71], ru: 0.055, rv: 0.055, w: J, c: TUSK }, { p: [0.3 * sx, 3.27, -1.67], ru: 0.004, rv: 0.004, w: J, c: TUSK }], { u: X, v: Z, seg: 6 });
    for (let k = 0; k < 3; k++) B.box([(0.04 + 0.075 * k) * sx, 2.86, -1.72 + 0.02 * k], [0.026, 0.05, 0.022], TUSK, J);
    for (let k = 0; k < 4; k++) B.box([(0.035 + 0.062 * k) * sx, 2.9, -1.67 + 0.015 * k], [0.022, 0.04, 0.02], TUSK, H);
  }
  for (const sx of [1, -1]) {
    const a = sx > 0 ? 'aL' : 'aR', e = sx > 0 ? 'eL' : 'eR', w = sx > 0 ? 'wL' : 'wR', t = sx > 0 ? 'tL' : 'tR', k = sx > 0 ? 'kL' : 'kR', f = sx > 0 ? 'fL' : 'fR';
    B.tag = 'hide';
    /* the shoulder, and an arm that is thickest below the elbow */
    B.ellipsoid([1.0 * sx, 3.08, -0.28], [0.56, 0.52, 0.58], HIDE, ['chest', 0.5, a, 0.5], { ws: 12, hs: 8 });
    B.tube([
      { p: [1.02 * sx, 2.92, -0.3], ru: 0.38, rv: 0.42, w: ['chest', 0.35, a, 0.65], c: HIDE },
      { p: [1.1 * sx, 2.45, -0.33], ru: 0.4, rv: 0.43, w: [a, 1], c: HIDE },
      { p: [1.2 * sx, 1.98, -0.37], ru: 0.31, rv: 0.33, w: [a, 0.5, e, 0.5], c: HIDE_D },
      { p: [1.24 * sx, 1.6, -0.45], ru: 0.42, rv: 0.44, w: [e, 1], c: HIDE },
      { p: [1.26 * sx, 1.2, -0.54], ru: 0.38, rv: 0.4, w: [e, 1], c: HIDE },
      { p: [1.26 * sx, 0.9, -0.61], ru: 0.27, rv: 0.28, w: [e, 0.5, w, 0.5], c: HIDE_D },
      { p: [1.26 * sx, 0.7, -0.65], ru: 0.31, rv: 0.25, w: [w, 1], c: HAND },
      { p: [1.26 * sx, 0.5, -0.69], ru: 0.29, rv: 0.2, w: [w, 1], c: HAND },
    ], { u: X, v: Z, seg: 12 });
    B.tag = 'skin';
    for (let i = 0; i < 4; i++) { const fx = (1.26 + (i - 1.5) * 0.145) * sx; B.ellipsoid([fx, 0.55, -0.74], [0.085, 0.075, 0.085], HIDE, [w, 1], { ws: 5, hs: 3 }); B.tube([{ p: [fx, 0.52, -0.7], ru: 0.075, rv: 0.08, w: [w, 1], c: HAND }, { p: [fx, 0.31, -0.77], ru: 0.07, rv: 0.072, w: [w, 1], c: HAND }, { p: [fx, 0.16, -0.72], ru: 0.056, rv: 0.058, w: [w, 1], c: HAND }, { p: [fx, 0.09, -0.65], ru: 0.022, rv: 0.024, w: [w, 1], c: NAIL }], { u: X, v: Z, seg: 6 }); }
    B.tube([{ p: [0.98 * sx, 0.7, -0.7], ru: 0.085, rv: 0.085, w: [w, 1], c: HAND }, { p: [0.86 * sx, 0.5, -0.8], ru: 0.07, rv: 0.07, w: [w, 1], c: HAND }, { p: [0.84 * sx, 0.36, -0.82], ru: 0.022, rv: 0.022, w: [w, 1], c: NAIL }], { u: X, v: Z, seg: 6 });
    /* joints that read as joints: the point of the elbow, the bones of the wrist, the cap of the knee */
    B.tag = 'hide';
    B.ellipsoid([1.22 * sx, 1.98, -0.12], [0.25, 0.24, 0.26], HIDE, [a, 0.5, e, 0.5], { ws: 8, hs: 5 });
    B.ellipsoid([1.44 * sx, 0.88, -0.6], [0.13, 0.12, 0.14], HIDE, [e, 0.5, w, 0.5], { ws: 6, hs: 4 });
    B.ellipsoid([0.63 * sx, 0.82, -0.24], [0.27, 0.25, 0.19], HIDE, [t, 0.5, k, 0.5], { ws: 8, hs: 5 });
    B.ellipsoid([0.64 * sx, 0.2, 0.3], [0.16, 0.14, 0.14], HIDE_D, [k, 0.5, f, 0.5], { ws: 6, hs: 4 });
    /* a leg: short, bowed and as thick as a man, the foot flat and three-toed */
    B.tube([
      { p: [0.5 * sx, 1.5, 0.12], ru: 0.42, rv: 0.47, w: ['hips', 0.6, t, 0.4], c: HIDE },
      { p: [0.57 * sx, 1.12, 0.07], ru: 0.41, rv: 0.44, w: [t, 1], c: HIDE },
      { p: [0.62 * sx, 0.78, 0.0], ru: 0.3, rv: 0.33, w: [t, 0.5, k, 0.5], c: HIDE_D },
      { p: [0.63 * sx, 0.5, 0.07], ru: 0.33, rv: 0.35, w: [k, 1], c: HIDE },
      { p: [0.64 * sx, 0.2, 0.1], ru: 0.25, rv: 0.27, w: [k, 0.5, f, 0.5], c: HIDE_D },
      { p: [0.64 * sx, 0.0, 0.1], ru: 0.26, rv: 0.28, w: [f, 1], c: HAND },
    ], { u: X, v: Z, seg: 12 });
    B.tag = 'skin';
    B.tube([{ p: [0.64 * sx, 0.12, 0.34], ru: 0.2, rv: 0.12, w: [f, 1], c: HAND }, { p: [0.65 * sx, 0.14, 0.0], ru: 0.29, rv: 0.15, w: [f, 1], c: HAND }, { p: [0.66 * sx, 0.1, -0.36], ru: 0.33, rv: 0.11, w: [f, 1], c: HAND }], { u: X, v: Y, seg: 10 });
    for (let i = 0; i < 3; i++) { const tx = (0.66 + (i - 1) * 0.2) * sx; B.ellipsoid([tx, 0.08, -0.47], [0.1, 0.08, 0.13], HAND, [f, 1], { ws: 6, hs: 4 }); B.box([tx, 0.07, -0.6], [0.045, 0.03, 0.04], NAIL, [f, 1]); }
    /* stone grown on it: slabs lapped over the shoulder, a spur at the elbow, scabs on the forearm and the knuckles */
    B.tag = 'stone';
    { const R = rng('troll:shoulder:' + sx);
      for (let i = 0; i < 7; i++) { const an = R.range(-0.9, 2.0), up = R.range(0.25, 1.1), r = R.range(0.2, 0.36); B.ellipsoid([(1.02 + Math.cos(an) * Math.cos(up) * 0.5) * sx, 3.1 + Math.sin(up) * 0.5, -0.26 + Math.sin(an) * Math.cos(up) * 0.5], [r * R.range(0.9, 1.4), r * R.range(0.55, 0.9), r * R.range(0.9, 1.4)], R.chance(0.6) ? STONE : STONE_D, ['chest', 0.5, a, 0.5], { ws: 6, hs: 4 }); } }
    slab([1.28 * sx, 3.5, -0.26], [0.36, 0.11, 0.34], [0.12, 0.3 * sx, -0.55 * sx], STONE, ['chest', 0.5, a, 0.5]);
    slab([0.8 * sx, 3.74, 0.06], [0.3, 0.1, 0.32], [0.3, 0.5 * sx, -0.22 * sx], STONE_D, ['chest', 1]);
    slab([1.5 * sx, 1.5, -0.48], [0.1, 0.3, 0.2], [0.1, 0, 0.08 * sx], STONE_D, [e, 1]);
    spike([1.22 * sx, 2.0, -0.16], [0.25 * sx, 0.1, 0.96], 0.36, 0.15, STONE_D, [a, 0.5, e, 0.5]);
    /* moss hung from the shoulder, the elbow and the wrist */
    B.tag = null;
    const R = rng('troll:moss:' + sx);
    for (let i = 0; i < 22; i++) { const an = R.range(-0.8, 3.0), y0 = R.range(2.7, 3.25), l = R.range(0.35, 1.15); spike([(1.02 + Math.cos(an) * 0.52) * sx, y0, -0.28 + Math.sin(an) * 0.5], [0.05 * sx, -1, 0.04], l, R.range(0.04, 0.07), STRAND, ['chest', 1], STRAND_B, 4); }
    for (let i = 0; i < 5; i++) spike([(1.22 + R.range(-0.2, 0.3)) * sx, R.range(1.75, 1.95), -0.3 + R.range(-0.1, 0.25)], [0, -1, 0.1], R.range(0.25, 0.5), 0.045, STRAND, [e, 1], STRAND_B, 4);
    for (let i = 0; i < 8; i++) { const an = R.range(-0.4, 3.5), y0 = R.range(1.0, 1.7); spike([(1.25 + Math.cos(an) * 0.4) * sx, y0, -0.5 + Math.sin(an) * 0.4], [0.03 * sx, -1, 0.06], R.range(0.2, 0.42), R.range(0.035, 0.055), STRAND, [e, 1], STRAND_B, 4); }
  }
  yield; /* the back: a ridge of shards from the nape to the loins, the troll's mark at any distance, and more slabs beside it */
  B.tag = 'stone';
  [[3.86, 0.02, 0.62, 0.2], [3.72, 0.4, 0.74, 0.24], [3.36, 0.72, 0.66, 0.22], [2.92, 0.84, 0.5, 0.19], [2.48, 0.78, 0.4, 0.16], [2.05, 0.7, 0.28, 0.13]].forEach(([y, z, l, r], i) => spike([i % 2 ? 0.06 : -0.05, y, z], [i % 2 ? 0.1 : -0.12, i < 2 ? 0.85 : 0.45, i < 2 ? 0.5 : 0.89], l, r, STONE, [i > 3 ? 'spine' : 'chest', 1], STONE_D, 5));
  slab([0.5, 3.3, 0.62], [0.3, 0.26, 0.09], [0.5, 0.35, 0.2], STONE_D, ['chest', 1]); slab([-0.52, 3.12, 0.68], [0.28, 0.3, 0.09], [0.35, -0.4, -0.15], STONE, ['chest', 1]); slab([0.3, 2.6, 0.72], [0.24, 0.2, 0.08], [0.1, 0.3, 0.3], STONE_D, ['spine', 0.5, 'chest', 0.5]);
  { const R = rng('troll:slates');
    for (let i = 0; i < 14; i++) { const y = 2.25 + (i >> 1) * 0.22 + R.range(-0.05, 0.05), sx = i % 2 ? 1 : -1, x = sx * R.range(0.22, 0.78), u = (y - 2.2) / 1.6, z = 0.62 + 0.34 * Math.sin(Math.min(1, u) * 3.1) - Math.abs(x) * 0.22 - (u > 0.85 ? (u - 0.85) * 1.6 : 0);
      slab([x, y, z], [R.range(0.2, 0.34), R.range(0.16, 0.26), 0.07], [R.range(0.15, 0.5) - (u > 0.8 ? 0.7 : 0), sx * R.range(0.2, 0.55), sx * R.range(-0.35, 0.35)], i % 4 ? STONE : STONE_D, [y < 2.6 ? 'spine' : 'chest', 1]); }
    /* and the growth that hangs from under them, and from the hump */
    B.tag = null;
    for (let i = 0; i < 26; i++) { const an = R.range(0.15, 2.99), y = R.range(2.6, 3.7), k = y > 3.3 ? 0.8 : 1; spike([Math.cos(an) * 1.1 * k, y, -0.1 + Math.sin(an) * 0.98 * k], [0, -1, 0.05], R.range(0.35, 1.0), R.range(0.035, 0.06), STRAND, ['chest', 1], STRAND_B, 4); }
    for (let i = 0; i < 10; i++) { const x = R.range(-0.95, 0.95); spike([x, R.range(3.0, 3.3), -0.62 - R.range(0, 0.25) + Math.abs(x) * 0.25], [0, -1, -0.05], R.range(0.3, 0.8), R.range(0.035, 0.055), STRAND, ['chest', 1], STRAND_B, 4); }
  }
  yield; /* scabs of stone on the arms, the flanks and the thighs: small, and each a little different */
  B.tag = 'stone';
  { const R = rng('troll:scab');
    const on = (n, w, at) => { for (let i = 0; i < n; i++) { const [c, r] = at(R); B.ellipsoid(c, [r * R.range(0.8, 1.3), r * R.range(0.5, 0.9), r * R.range(0.8, 1.3)], R.chance(0.5) ? STONE : STONE_D, w, { ws: 5, hs: 3 }); } };
    for (const sx of [1, -1]) {
      const a = sx > 0 ? 'aL' : 'aR', e = sx > 0 ? 'eL' : 'eR', t = sx > 0 ? 'tL' : 'tR';
      on(7, [a, 1], (R) => { const y = R.range(2.2, 2.9), an = R.range(-0.5, 2.6); return [[(1.1 + Math.cos(an) * 0.4) * sx, y, -0.32 + Math.sin(an) * 0.4], R.range(0.1, 0.17)]; });
      on(8, [e, 1], (R) => { const y = R.range(1.05, 1.75), an = R.range(-0.6, 2.8); return [[(1.25 + Math.cos(an) * 0.4) * sx, y, -0.5 + Math.sin(an) * 0.4], R.range(0.09, 0.16)]; });
      on(5, [t, 1], (R) => { const y = R.range(0.95, 1.45), an = R.range(-0.4, 2.4); return [[(0.56 + Math.cos(an) * 0.4) * sx, y, 0.08 + Math.sin(an) * 0.42], R.range(0.09, 0.15)]; });
    }
    on(16, ['chest', 1], (R) => { const y = R.range(2.5, 3.7), an = R.range(0.2, 2.94), k = y > 3.3 ? 0.8 : 1; return [[Math.cos(an) * 1.08 * k, y, -0.1 + Math.sin(an) * 0.95 * k], R.range(0.12, 0.22)]; });
    on(8, ['spine', 1], (R) => { const y = R.range(1.7, 2.4), an = R.range(0.1, 3.04); return [[Math.cos(an) * 0.92, y, 0.06 + Math.sin(an) * 0.8], R.range(0.1, 0.18)]; });
  }
  /* a beard of moss under the jaw, and a hide tied about the loins */
  B.tag = null;
  { const R = rng('troll:beard'); for (let i = 0; i < 7; i++) spike([R.range(-0.22, 0.22), 2.8, R.range(-1.5, -1.15)], [0, -1, 0.05], R.range(0.25, 0.6), 0.05, STRAND, J, STRAND_B, 4); }
  /* torn strips of it, no two the same length */
  [[-0.3, 0.3, 0.13, 0.06], [-0.08, 0.46, 0.12, -0.03], [0.14, 0.36, 0.11, 0.05], [0.34, 0.24, 0.1, -0.07]].forEach(([x, h, w, r], i) => { slab([x, 1.4 - h, -0.56 + Math.abs(x) * 0.25], [w, h, 0.035], [0.14, 0, r], i % 2 ? RAG : 0x2c2119, ['hips', 1]); slab([-x * 1.1, 1.4 - h * 0.9, 0.74 - Math.abs(x) * 0.2], [w * 1.1, h * 0.9, 0.035], [-0.14, 0, -r], i % 2 ? 0x2c2119 : RAG, ['hips', 1]); });
  B.tube([{ p: [0, 1.42, 0.13], ru: 0.75, rv: 0.6, rvF: 0.64, w: ['hips', 1], c: RAG }, { p: [0, 1.3, 0.13], ru: 0.72, rv: 0.57, rvF: 0.6, w: ['hips', 1], c: 0x2a1f17 }], { u: X, v: Z, seg: 18, cap: false });

  /* the hide is not smooth. Its faces are cut finer; its corners are pushed about by a slow lump and a fine grain; and
     then it is broken into slabs like old rock, each standing a little proud or a little sunk, with a seam cut
     between each and the next */
  yield; refine(B, 'hide'); yield; refine(B, 'hide'); refine(B, 'skin'); yield;
  const P = B.pos, n = P.length / 3;
  for (let i = 0; i < n; i++) {
    if (i % 1500 === 1499) yield; const tg = B.tags[i], k = tg === 'hide' ? 1 : tg === 'stone' ? 1.5 : tg === 'skin' ? 0.35 : 0, g = tg === 'stone' ? 0.035 : 0.01; if (!k) continue;
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    for (let c = 0; c < 3; c++) P[i * 3 + c] += ((vnoise(x * 2.3 + y * 0.9, z * 2.3 - y * 1.3, 11 + c) - 0.5) * 0.13 + (vnoise(x * 9 + y * 5, z * 9 - y * 4, 21 + c) - 0.5) * g) * k;
  }
  const seam = new Array(n).fill(0), tone = new Array(n).fill(0.5);
  { /* which way each corner faces: corners that lie on one another share it, so no slab opens a hole */
    const I = B.ind, N = new Map(), key = (v) => Math.round(P[v * 3] * 500) + ':' + Math.round(P[v * 3 + 1] * 500) + ':' + Math.round(P[v * 3 + 2] * 500), e1 = new V3(), e2 = new V3(), pa = new V3();
    for (let i = 0; i < I.length; i += 3) {
      if (i % 6000 === 5997) yield; const t0 = B.tags[I[i]]; if (t0 !== 'hide' && t0 !== 'skin') continue;
      pa.set(P[I[i] * 3], P[I[i] * 3 + 1], P[I[i] * 3 + 2]); e1.set(P[I[i + 1] * 3], P[I[i + 1] * 3 + 1], P[I[i + 1] * 3 + 2]).sub(pa); e2.set(P[I[i + 2] * 3], P[I[i + 2] * 3 + 1], P[I[i + 2] * 3 + 2]).sub(pa); e1.cross(e2);
      for (let j = 0; j < 3; j++) { const k = key(I[i + j]); let q = N.get(k); if (!q) N.set(k, q = new V3()); q.add(e1); }
    }
    for (let i = 0; i < n; i++) {
      if (i % 600 === 599) yield; const tg = B.tags[i]; if (tg !== 'hide' && tg !== 'skin') continue; const q = N.get(key(i)); if (!q) continue;
      const fine = tg === 'skin', cell = fine ? 0.2 : 0.5, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], l = q.length() || 1;
      const [edge, id] = plates(x / cell, y / (cell * 0.8), z / cell), sm = 1 - smooth(0.0, fine ? 0.14 : 0.11, edge), d = ((id - 0.5) * 0.08 * (1 - sm) - sm * 0.085) * (fine ? 0.3 : 1);
      seam[i] = sm; tone[i] = id; P[i * 3] += q.x / l * d; P[i * 3 + 1] += q.y / l * d; P[i * 3 + 2] += q.z / l * d;
    }
  }
  /* stone is broken, not grown, and so is this hide: each face is given corners of its own, so it is lit flat */
  { const I = B.ind, m = I.length, flat = (t) => t === 'stone';
    for (let i = 0; i < m; i += 3) { const t0 = B.tags[I[i]]; if (!flat(t0) || B.tags[I[i + 1]] !== t0 || B.tags[I[i + 2]] !== t0) continue; for (let j = 0; j < 3; j++) { const v = I[i + j], nv = B.pos.length / 3; B.pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); B.col.push(B.col[v * 3], B.col[v * 3 + 1], B.col[v * 3 + 2]); B.si.push(B.si[v * 4], B.si[v * 4 + 1], B.si[v * 4 + 2], B.si[v * 4 + 3]); B.sw.push(B.sw[v * 4], B.sw[v * 4 + 1], B.sw[v * 4 + 2], B.sw[v * 4 + 3]); B.tags.push(t0); seam.push(seam[v]); tone.push(tone[v]); I[i + j] = nv; } } }
  yield; const geo = B.geometry(); yield; const col = geo.attributes.color, nor = geo.attributes.normal, pos = geo.attributes.position;
  /* and its colour: mottled dark in the hollows, paler down the belly, and moss wherever it faces the sky */
  const belly = hex(BELLY), m0 = hex(MOSS), m1 = hex(MOSS_B), li = hex(LICHEN), SEAM = [0.07, 0.065, 0.05];
  for (let i = 0; i < pos.count; i++) {
    if (i % 800 === 799) yield; const tg0 = B.tags[i]; if (tg0 !== 'hide' && tg0 !== 'stone' && tg0 !== 'skin') continue; const tg = tg0 === 'skin' ? 'hide' : tg0;
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), ny = nor.getY(i), nz = nor.getZ(i);
    let c = [col.getX(i), col.getY(i), col.getZ(i)];
    const a = vnoise(x * 1.7 + z * 0.9, y * 1.7 - z * 0.6, 3), b = vnoise(x * 6 + z * 4, y * 6 + z * 3, 5), sh = (0.7 + 0.55 * a) * (0.86 + 0.28 * b);
    if (tg === 'hide') { const k = sat(-nz - 0.25) * 0.7 * smooth(1.2, 1.7, y) * (1 - smooth(2.7, 3.1, y)) * sat(1.5 - Math.abs(x) * 1.6); c = mixv(c, belly, k); }
    c = c.map((v) => v * sh);
    /* each slab a shade of its own, the seams between them dark, and growth in the seams that face the sky or hang in shadow */
    if (tg === 'hide') { const sm = seam[i], tn = 0.86 + 0.28 * tone[i]; c = c.map((v) => v * tn); c = mixv(c, SEAM, sat(sm * 1.25) * 0.92); if (sm > 0.5 && ny > -0.2 && vnoise(x * 1.9 + y, z * 1.9 - y * 0.7, 17) > 0.58) c = mixv(c, m0, (sm - 0.5) * 1.6 * smooth(0.9, 1.6, y)); }
    if (tg === 'stone' && vnoise(x * 5 + y, z * 5 - y, 13) > 0.66) c = mixv(c, li, 0.55);
    const moss = sat(ny * 1.5 + Math.max(0, nz) * 0.7 * smooth(1.8, 2.8, y) - 0.3) * smooth(0.3, 0.6, vnoise(x * 2.6 + z, z * 2.6 + y * 0.8, 9)) * smooth(0.5, 1.8, y);
    c = mixv(c, mixv(m0, m1, b * a * 1.6), sat(moss * 1.3) * (1 - smooth(-1.18, -1.32, z) * smooth(3.3, 3.2, y)));
    col.setXYZ(i, c[0], c[1], c[2]);
  }
  return geo;
}
export const trollAhead = () => keptAhead('troll', trollShape);
export function buildTroll() {
  rockReady();
  const skel = makeSkeleton(BONES), mesh = new THREE.SkinnedMesh(keptShape('troll', trollShape), bodyMaterial());
  mesh.add(skel.root); mesh.bind(new THREE.Skeleton(skel.list)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const root = new THREE.Group(); root.add(mesh); root.rotation.order = 'YXZ';
  return { root, mesh, bones: skel.bones, list: skel.list, rest: skel.rest };
}

// ---- stone that is not part of it: the boulder it throws, the slab it tears up, and what a boulder breaks into
let stoneMat = null;
/* the rock's own look, held in the scene from the troll's making, so the first stone it throws has nothing to wait for (`later`, render/post.js) */
function rockReady() { if (!stoneMat) Post.keep(G.scene, stoneMat = lambert({ vertexColors: true })); }
function stone(geo, tint, o) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, c = new Float32Array(p.count * 3), base = hex(STONE), dk = hex(STONE_D), m0 = hex(MOSS), ea = hex(EARTH), li = hex(LICHEN);
  tint(p);
  g.computeVertexNormals(); const nr = g.attributes.normal;
  for (let i = 0; i < p.count; i += 3) {
    /* one colour a face, so every face is a break in the rock */
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, a = vnoise(x * 3 + y, z * 3 - y, 31), b = vnoise(x * 7 + z, y * 7 + z, 33);
    let k = mixv(base, dk, a * 0.8); if (b > 0.68) k = mixv(k, li, 0.5);
    k = mixv(k, mixv(ea, m0, sat(nr.getY(i) * 0.5 + 0.3) * o.mossy), o.earth(x, y, z));
    for (let j = 0; j < 3; j++) { c[(i + j) * 3] = k[0]; c[(i + j) * 3 + 1] = k[1]; c[(i + j) * 3 + 2] = k[2]; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const m = new THREE.Mesh(g, stoneMat); m.castShadow = true; m.frustumCulled = false; return m;
}
const lumpy = (amp, f, seed) => (p) => { for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (vnoise(x * f + y * f * 0.7, z * f - y * f * 0.5, seed) - 0.5) * amp; p.setXYZ(i, x * k, y * k, z * k); } };
function boulder(r, seed) { return stone(new THREE.IcosahedronGeometry(r, 1), lumpy(0.5, 2.2 / r, seed), { earth: (x, y) => sat(0.15 - y / r) * 0.8, mossy: 0.9 }); }
/* the slab: 2.6 m of standing stone, held by its upper end, earth still on the end that was in the ground */
const CLUB = 2.6;
function slabOf() {
  const g = new THREE.BoxGeometry(0.62, CLUB + 0.3, 0.38, 2, 7, 2); g.translate(0, -(CLUB + 0.3) / 2 + 0.3, 0);
  return stone(g, (p) => { for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 0.72 + 0.4 * sat(-y / CLUB) - 0.5 * smooth(-CLUB * 0.86, -CLUB, y), a = vnoise(x * 3 + y * 1.7, z * 3 - y * 1.1, 41) - 0.5, b = vnoise(z * 3 + y * 1.3, x * 3 + y * 0.7, 43) - 0.5; p.setXYZ(i, x * w + a * 0.16, y + (vnoise(x * 4, z * 4, 45) - 0.5) * 0.14, z * w + b * 0.14); } }, { earth: (x, y) => smooth(-CLUB * 0.55, -CLUB, y) * 0.9, mossy: 0.25 });
}

// ---- how it moves. Everything is worked out in its own space (x to its left hand, y up, forward along -z) and the
// arms are solved to where each wrist should be: two bones, the elbow thrown toward a hint.
const LT = 0.66, LS = 0.63, FIST = 0.36;
const _m = new THREE.Matrix4(), _x = new V3(), _y = new V3(), _z = new V3(), _n = new V3(), _pp = new V3(), _e = new V3(), _u = new V3(), _f = new V3(), _t = new V3(), _q = new Q4(), _qi = new Q4(), _d = new V3();
/* the turn that carries a bone's rest frame (its length along `rest`, its hinge along x) onto the frame (dir, hinge) */
function frameQ(out, dir, hinge) { _y.copy(dir).negate(); _x.copy(hinge).addScaledVector(_y, -hinge.dot(_y)); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0).addScaledVector(_y, -_y.x); _x.normalize(); _z.crossVectors(_x, _y); _m.makeBasis(_x, _y, _z); return out.setFromRotationMatrix(_m); }
const IDLE_L = [1.3, 0.98, -0.62], ALERT_L = [1.38, 1.28, -1.0], CLUB_W = [-1.38, 1.3, -0.5], CLUB_DIR = [-0.14, -0.4, 0.9];
const side = (v, s) => [v[0] * s, v[1], v[2]];
export class TrollAnim {
  constructor(rig, r = Math.random) {
    this.rig = rig; this.b = rig.bones; this.root = rig.root; this.t = r() * 9; this.phase = 0; this.gw = 0; this.club = false; this.fl = 0; this.flv = 0; this.flx = 0; this.flz = 0; this.fell = false; this.started = false;
    const R = rig.rest, off = (a, b) => R[a].clone().sub(R[b]);
    this.off = { spine: off('spine', 'hips'), chest: off('chest', 'spine'), aL: off('aL', 'chest'), aR: off('aR', 'chest') };
    this.arm = {};
    for (const s of ['L', 'R']) {
      const r1 = off('e' + s, 'a' + s), r2 = off('w' + s, 'e' + s), q = { L1: r1.length(), L2: r2.length(), q1: new Q4(), q2: new Q4(), wrist: new V3(), fist: new V3(), wristW: new V3(), fistW: new V3(), dir: new V3(0, -1, 0), Qf: new Q4() };
      frameQ(q.q1, r1.clone().normalize(), _t.set(1, 0, 0)).invert(); frameQ(q.q2, r2.clone().normalize(), _t.set(1, 0, 0)).invert(); q.r2 = r2.clone().normalize();
      this.arm[s] = q;
    }
    this.hipY = R.hips.y; this.hipZ = R.hips.z;
    this.c = null; this.strikeW = new V3(); this.tipW = new V3(); this.footW = { L: new V3(), R: new V3() };
  }
  flinch(dx, dz, k = 1) { this.flv += 2.2 * k; this.flx = dx; this.flz = dz; }
  head(out) { return out.setFromMatrixPosition(this.b.head.matrixWorld); }
  /* where the blow in hand will come from: what the game lights in the last moment before it (foes.js, `tell`) */
  hand(s, out) { return out.copy(this.strikeW); }
  fist(s) { return this.arm[s > 0 ? 'L' : 'R'].fistW; }
  foot(s) { return this.footW[s > 0 ? 'L' : 'R']; }
  /* what it would like to be doing this instant */
  want(s, v) {
    const A = s.action, t = this.t, br = Math.sin(t * 1.25), al = s.alert ? 1 : 0, ph = this.phase * Math.PI * 2, w = this.gw;
    const hl = mixv(IDLE_L, ALERT_L, al);
    const D = { lean: 0.3 + 0.08 * al + br * 0.018, twist: Math.sin(t * 0.37) * 0.04 * (1 - al), tilt: Math.sin(ph) * 0.07 * w, headP: 0, headY: 0, jaw: 0.08 + 0.14 * al + br * 0.03 * al, crouch: 0.05 + 0.08 * al, shift: Math.sin(ph) * 0.14 * w, bob: Math.abs(Math.cos(ph)) * 0.05 * w,
      L: [hl[0], hl[1] + br * 0.025, hl[2] + Math.sin(ph) * 0.42 * w], R: [-hl[0], hl[1] + br * 0.025, hl[2] - Math.sin(ph) * 0.42 * w], pL: [0.7, 0.2, 0.7], pR: [-0.7, 0.2, 0.7], dir: CLUB_DIR.slice(),
      tL: Math.sin(ph) * 0.5 * w, kL: Math.max(0, Math.cos(ph)) * 0.95 * w, tR: -Math.sin(ph) * 0.5 * w, kR: Math.max(0, -Math.cos(ph)) * 0.95 * w, direct: false, strike: 'R' };
    if (this.club) { D.R = [CLUB_W[0], CLUB_W[1] + br * 0.02, CLUB_W[2] - Math.sin(ph) * 0.15 * w]; }
    if (s.look) { const dx = s.look.x - s.x, dz = s.look.z - s.z; D.headY = clamp(angDelta(s.yaw, Math.atan2(-dx, -dz)), -0.8, 0.8); }
    if (s.mode === 'stagger') {
      /* down on one knee, its fists on the ground, its head hung */
      const sw = Math.sin(t * 2.1) * 0.03;
      Object.assign(D, { lean: 0.78 + sw, twist: sw, headP: -0.55, jaw: 0.5, crouch: 0, tL: 1.2, kL: 2.1, tR: -0.25, kR: 1.3, L: [0.95, 0.15, -1.35], R: [-0.95, 0.15, -1.35], headY: 0 });
      if (this.club) D.dir = [-0.5, -0.1, -0.85];
    } else if (A && A.def.troll) (POSE[A.def.pose || A.def.troll])(A.t, A, D, this);
    return D;
  }
  update(dt, s) {
    this.t += dt;
    if (s.mode === 'dead') return this.fall(dt, s);
    this.fell = false; this.dying = null;
    const v = Math.hypot(s.vx, s.vz), A = s.action, moving = v > 0.15 && !A && s.mode !== 'stagger';
    this.gw = damp(this.gw, moving ? sat(v / 1.1) : 0, 6, dt);
    if (moving) {
      const was = this.phase; this.phase = (this.phase + dt * v / 2.9) % 1;
      /* a foot comes down twice a stride: heard and felt by whoever is near (TrollMind) */
      if (this.onStep) { if (was < 0.5 && this.phase >= 0.5) this.onStep(1, this.footW.L); else if (this.phase < was) this.onStep(-1, this.footW.R); }
    }
    const D = this.want(s, v);
    if (!this.c || !this.started) { this.c = D; this.started = true; }
    else {
      const c = this.c, k = D.direct ? 1 : 1 - Math.exp(-(A ? 20 : 8) * dt);
      for (const key in D) { const a = c[key], b = D[key]; if (typeof b === 'number') c[key] = a + (b - a) * k; else if (Array.isArray(b)) for (let i = 0; i < b.length; i++) a[i] += (b[i] - a[i]) * k; else c[key] = b; }
    }
    this.flv += (-this.fl * 120 - this.flv * 13) * dt; this.fl += this.flv * dt;
    this.root.position.set(s.x, s.y, s.z); this.root.rotation.set(0, s.yaw, 0);
    this.apply(this.c, s);
  }
  apply(c, s, noArms) {
    const b = this.b, len = (a, k) => LT * Math.cos(a) + LS * Math.cos(a - k);
    const tL = c.tL + c.crouch, kL = c.kL + c.crouch * 2, tR = c.tR + c.crouch, kR = c.kR + c.crouch * 2;
    const drop = LT + LS - Math.max(len(tL, kL), len(tR, kR));
    b.hips.position.set(c.shift, this.hipY - drop - c.bob, this.hipZ);
    const lean = c.lean - this.fl * 0.12;
    b.hips.rotation.set(0, c.twist * 0.25, c.tilt * 0.5); b.spine.rotation.set(-lean * 0.45, c.twist * 0.35, c.tilt * 0.3); b.chest.rotation.set(-lean * 0.55, c.twist * 0.4, c.tilt * 0.2);
    b.neck.rotation.set(lean * 0.45 + c.headP * 0.5 - this.fl * 0.2, c.headY * 0.5, 0); b.head.rotation.set(lean * 0.3 + c.headP * 0.5, c.headY * 0.5, 0); b.jaw.rotation.x = -c.jaw * 0.55;
    b.tL.rotation.set(tL, 0, 0); b.kL.rotation.x = -kL; b.fL.rotation.x = kL - tL; b.tR.rotation.set(tR, 0, 0); b.kR.rotation.x = -kR; b.fR.rotation.x = kR - tR;
    if (!noArms) {
      /* down the spine to each shoulder, in its own space, then each arm to its wrist */
      const qH = b.hips.quaternion, qS = _q.copy(qH).multiply(b.spine.quaternion), pS = _t.copy(this.off.spine).applyQuaternion(qH).add(b.hips.position);
      const pC = _d.copy(this.off.chest).applyQuaternion(qS).add(pS).clone(), qC = qS.clone().multiply(b.chest.quaternion);
      this.solve('L', pC, qC, c.L, c.pL, null); this.solve('R', pC, qC, c.R, c.pR, this.club ? c.dir : null);
    }
    this.root.updateMatrixWorld(true);
    const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), W = (m, o) => o.set(s.x + m.x * cy + m.z * sy, s.y + m.y, s.z - m.x * sy + m.z * cy);
    for (const k of ['L', 'R']) { const a = this.arm[k]; W(a.wrist, a.wristW); W(a.fist, a.fistW); this.footW[k].setFromMatrixPosition(b['f' + k].matrixWorld); this.footW[k].y -= 0.16; }
    const R = this.arm.R; if (this.club) W(_t.copy(R.wrist).addScaledVector(R.dir, CLUB * 0.8), this.tipW);
    const st = c.strike; if (st === 'foot') this.strikeW.copy(this.footW[c.foot]); else if (st === 'both') this.strikeW.copy(this.arm.L.fistW).lerp(this.arm.R.fistW, 0.5); else if (st === 'club') this.strikeW.copy(this.tipW); else this.strikeW.copy(this.arm[st].fistW);
  }
  solve(k, pC, qC, T, pole, dir) {
    const b = this.b, a = this.arm[k], S = _e.copy(this.off['a' + k]).applyQuaternion(qC).add(pC).clone();
    _n.set(T[0], T[1], T[2]).sub(S); const d = clamp(_n.length(), Math.abs(a.L1 - a.L2) + 0.08, a.L1 + a.L2 - 0.02); _n.normalize();
    const al = (a.L1 * a.L1 - a.L2 * a.L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a.L1 * a.L1 - al * al));
    _pp.set(pole[0], pole[1], pole[2]); _pp.addScaledVector(_n, -_pp.dot(_n)); if (_pp.lengthSq() < 1e-5) _pp.set(0, 0, 1).addScaledVector(_n, -_n.z); _pp.normalize();
    const E = _e.copy(S).addScaledVector(_n, al).addScaledVector(_pp, h), hinge = _t.crossVectors(_pp, _n).normalize().clone();
    _u.copy(E).sub(S).normalize(); a.wrist.copy(S).addScaledVector(_n, d); _f.copy(a.wrist).sub(E).normalize();
    const Qu = frameQ(new Q4(), _u, hinge).multiply(a.q1), Qf = frameQ(a.Qf, _f, hinge).multiply(a.q2);
    b['a' + k].quaternion.copy(_qi.copy(qC).invert()).multiply(Qu); b['e' + k].quaternion.copy(_qi.copy(Qu).invert()).multiply(Qf);
    /* the hand goes on along the forearm, or along the slab it holds */
    if (dir) { a.dir.set(dir[0], dir[1], dir[2]).normalize(); const Qw = frameQ(new Q4(), a.dir, hinge).multiply(a.q2); b['w' + k].quaternion.copy(_qi.copy(Qf).invert()).multiply(Qw); } else { a.dir.copy(_f); b['w' + k].quaternion.identity(); }
    a.fist.copy(a.wrist).addScaledVector(a.dir, FIST);
  }
  /* dead, it goes down as a tree does: it sags and sways where it stands, then it goes over on its face all of a piece,
     slowly and then not, and the ground takes it */
  fall(dt, s) {
    if (!this.dying) { this.dying = { ...(this.c || this.want(s, 0)) }; for (const k in this.dying) if (Array.isArray(this.dying[k])) this.dying[k] = this.dying[k].slice(); this.c = this.dying; }
    const u = s.u, c = this.c, sag = smooth(0, 0.9, u), go = sat((u - 0.85) / 1.25), over = go * go * (3 - 2 * go) * go, k = 1 - Math.exp(-6 * dt), to = (key, v) => { c[key] += (v - c[key]) * k; };
    const sway = Math.sin(u * 4.2) * (1 - go) * sag;
    to('lean', 0.3 * sag - 0.24 * over + sway * 0.05); to('twist', sway * 0.1); to('tilt', sway * 0.05); to('headP', -0.6 * sag); to('jaw', 0.7); to('crouch', 0.22 * sag * (1 - over)); to('tL', 0); to('kL', 0); to('tR', 0); to('kR', 0); to('shift', 0); to('bob', 0); to('headY', 0);
    const hang = [1.25, 0.75, -0.5], flung = [1.35, 3.3, -0.55], h = mixv(hang, flung, smooth(0.35, 0.95, go));
    for (let i = 0; i < 3; i++) { c.L[i] += (h[i] - c.L[i]) * k; c.R[i] += (h[i] * (i ? 1 : -1) - c.R[i]) * k; }
    c.pL = [1, 0.1, 0.4]; c.pR = [-1, 0.1, 0.4]; c.dir = mixv(c.dir, [-0.3, 0.9, -0.3], k);
    const bounce = u > 2.1 ? Math.exp(-(u - 2.1) * 7) * Math.sin((u - 2.1) * 16) * 0.035 : 0;
    this.root.position.set(s.x, s.y + 0.78 * over, s.z); this.root.rotation.set(-(Math.PI / 2 - 0.05) * over + bounce, s.yaw, 0);
    this.apply(c, s);
    if (!this.fell && u >= 2.08) { this.fell = true; if (this.onFall) this.onFall(); }
  }
}
/* each blow's shape, as a function of its own clock. `D.direct` holds the body to the keys through the blow itself, so
   the fist is where the rule counts it */
const POSE = {
  sweep(t, A, D, an) {
    const df = A.def, s = A.side || 1, h0 = df.hit[0], h1 = df.hit[1], end = df.dur, ph = df.phi(t), club = an.club && s < 0, me = s > 0 ? 'L' : 'R', ot = s > 0 ? 'R' : 'L';
    const r = K(t, [[0, 1.6], [h0 - 0.2, 2.3], [h0, 2.75], [h1, 2.75], [end, 1.6]]), y = K(t, [[0, 1.25], [h0 * 0.72, 2.1], [h0, 0.74], [h1, 0.62], [h1 + 0.7, 0.55], [end, 1.25]]);
    D[me] = [s * Math.sin(ph) * r, y, -Math.cos(ph) * r]; D['p' + me] = [s * 0.5, 1, 0.3];
    const rest = side(ALERT_L, -s); D[ot] = K(t, [[0, rest], [h0 * 0.6, [-s * 0.85, 0.24, -1.25]], [h1 + 0.6, [-s * 0.8, 0.24, -1.2]], [end, rest]]);
    D.twist = s * K(t, [[0, 0], [h0 - 0.15, -0.6], [h0, -0.5], [h1, 0.7], [h1 + 0.5, 0.8], [end, 0]]);
    D.lean = K(t, [[0, 0.28], [h0 - 0.15, 0.6], [h0, 0.8], [h1, 0.9], [h1 + 0.7, 0.85], [end, 0.3]]); D.crouch = K(t, [[0, 0.13], [h0, 0.38], [h1 + 0.6, 0.42], [end, 0.13]]);
    D.jaw = K(t, [[0, 0.2], [h0 - 0.2, 0.8], [h1, 1], [end, 0.2]]); D.headP = 0.1;
    if (club) { D.dir = [s * Math.sin(ph), K(t, [[0, -0.4], [h0 * 0.72, 0.25], [h0, -0.05], [h1 + 0.6, -0.12], [end, -0.4]]), -Math.cos(ph)]; D.strike = 'club'; } else D.strike = me;
    D.direct = t > h0 - 0.06 && t < h1 + 0.06;
  },
  back(t, A, D, an) {
    const df = A.def, s = A.side || 1, h0 = df.hit[0], h1 = df.hit[1], end = df.dur, ph = df.phi(t), me = s > 0 ? 'L' : 'R', ot = s > 0 ? 'R' : 'L';
    const r = K(t, [[0, 2.6], [h0, 2.75], [h1, 2.75], [end, 1.6]]), y = K(t, [[0, 0.6], [0.55, 1.3], [h0, 0.8], [h1, 0.72], [end, 1.25]]);
    D[me] = [s * Math.sin(ph) * r, y, -Math.cos(ph) * r]; D['p' + me] = [s * 0.5, 1, 0.3];
    const rest = side(ALERT_L, -s); D[ot] = K(t, [[0, [-s * 0.8, 0.24, -1.2]], [h1 + 0.4, [-s * 0.9, 0.4, -1.0]], [end, rest]]);
    D.twist = s * K(t, [[0, 0.78], [0.6, 0.98], [h0, 0.9], [h1, -0.45], [h1 + 0.5, -0.55], [end, 0]]);
    D.lean = K(t, [[0, 0.85], [0.6, 0.7], [h0, 0.8], [h1, 0.8], [end, 0.3]]); D.crouch = K(t, [[0, 0.42], [h1 + 0.5, 0.4], [end, 0.13]]); D.jaw = 0.9; D.headP = 0.1;
    if (an.club && s < 0) { D.dir = [s * Math.sin(ph), -0.06, -Math.cos(ph)]; D.strike = 'club'; } else D.strike = me;
    D.direct = t > h0 - 0.06 && t < h1 + 0.06;
  },
  smash(t, A, D, an) {
    const df = A.def, s = A.side || 1, h0 = df.hit[0], fr = df.free, end = df.dur, club = an.club, me = s > 0 ? 'L' : 'R', ot = s > 0 ? 'R' : 'L';
    const tug = t > h0 + 0.3 && t < fr ? Math.sin((t - h0) * 6) * sat((t - h0 - 0.3) / 0.3) : 0, top = h0 * 0.62;
    D.lean = K(t, [[0, 0.28], [top, -0.24], [h0 - 0.13, -0.32], [h0 + 0.03, 1.02], [fr, 0.96], [fr + 0.25, 0.45], [end, 0.28]]) - tug * 0.07;
    D.crouch = K(t, [[0, 0.13], [top, 0], [h0 - 0.13, 0.02], [h0 + 0.03, 0.45], [fr, 0.4], [end, 0.13]]) - tug * 0.04;
    D.jaw = K(t, [[0, 0.2], [top * 0.8, 1], [h0, 1], [h0 + 0.3, 0.4], [fr - 0.3, 0.8], [fr + 0.2, 1], [end, 0.2]]); D.headP = K(t, [[0, 0], [top, 0.35], [h0, 0.2], [h0 + 0.1, -0.1], [end, 0]]); D.twist = tug * 0.1 * s;
    if (club) {
      /* the slab in both hands, straight up and then down along the line to the mark; it stays in the ground */
      const wr = K(t, [[0, CLUB_W], [top, [-0.4, 4.2, 0.2]], [h0 - 0.13, [-0.4, 4.3, 0.45]], [h0 + 0.02, [-0.35, 1.2, -(df.imp - 2.35)]], [fr, [-0.35, 1.25, -(df.imp - 2.4)]], [fr + 0.3, [-0.9, 2.2, -1.2]], [end, CLUB_W]]);
      D.R = wr; D.L = [wr[0] + 0.55, wr[1] - 0.3, wr[2] + 0.05]; D.pR = [-1, 0.2, 0.5]; D.pL = [1, 0.2, 0.5];
      D.dir = K(t, [[0, CLUB_DIR], [top, [0, 1, 0.25]], [h0 - 0.13, [0, 0.9, 0.5]], [h0 + 0.02, [0.03, -0.45, -0.89]], [fr, [0.03, -0.45, -0.89]], [fr + 0.3, [-0.2, 0.3, -0.9]], [end, CLUB_DIR]]); D.strike = 'club';
    } else {
      const idle = ALERT_L, up = [0.55, 4.5, -0.1], up2 = [0.5, 4.55, 0.3], dn = [0.42, 0.3, -(df.imp - 0.3)];
      D[me] = side(K(t, [[0, idle], [top, up], [h0 - 0.13, up2], [h0 + 0.02, dn], [fr, dn], [fr + 0.22, [0.6, 1.7, -1.4]], [end, idle]]), s);
      D[ot] = side(K(t, [[0, idle], [top, up], [h0 - 0.13, up2], [h0 + 0.02, dn], [h0 + 0.45, dn], [h0 + 0.9, [1.0, 0.26, -1.3]], [fr, [1.05, 0.26, -1.25]], [end, idle]]), -s);
      D.pL = [1, 0.3, 0.5]; D.pR = [-1, 0.3, 0.5]; D.strike = 'both';
    }
    D.direct = t > h0 - 0.14 && t < h0 + 0.05;
  },
  stamp(t, A, D, an) {
    const df = A.def, s = A.side || 1, h0 = df.hit[0], end = df.dur, up = K(t, [[0, 0], [h0 * 0.7, 1], [h0 - 0.07, 1], [h0, 0, 1], [end, 0]]);
    const th = 1.25 * up, kn = 1.75 * up; if (s > 0) { D.tL = th; D.kL = kn; } else { D.tR = th; D.kR = kn; }
    D.crouch = K(t, [[0, 0.13], [h0 * 0.7, 0], [h0, 0.02], [h0 + 0.08, 0.3], [end, 0.13]]) * (1 - up);
    D.lean = K(t, [[0, 0.28], [h0 * 0.7, -0.12], [h0 - 0.07, -0.16], [h0 + 0.06, 0.55], [h0 + 0.6, 0.5], [end, 0.28]]); D.tilt = s * 0.17 * up; D.shift = -s * 0.22 * up;
    const out = [2.05, 2.75, -0.1], dn = [1.5, 0.95, -1.0], h = K(t, [[0, ALERT_L], [h0 * 0.7, out], [h0 - 0.07, [2.1, 2.9, 0]], [h0 + 0.06, dn], [h0 + 0.6, dn], [end, ALERT_L]]);
    D.L = h; if (!an.club) D.R = side(h, -1); D.pL = [1, 0.4, 0.3]; D.pR = [-1, 0.4, 0.3];
    D.jaw = K(t, [[0, 0.2], [h0 * 0.6, 0.9], [h0 + 0.3, 0.9], [end, 0.2]]); D.strike = 'foot'; D.foot = s > 0 ? 'L' : 'R'; D.direct = t > h0 - 0.08 && t < h0 + 0.04;
  },
  throw(t, A, D, an) {
    const df = A.def, dg = df.dig, rel = df.throwAt, end = df.dur, up = 1.55, bk = 2.0, one = an.club;
    const h = K(t, [[0, ALERT_L], [0.7, [0.5, 0.22, -1.75]], [dg, [0.48, 0.1, -1.7]], [up, [0.5, 1.5, -1.45]], [bk, [0.55, 4.3, 0.55]], [rel, [0.5, 4.0, -1.3], 1], [rel + 0.3, [0.6, 1.7, -2.1]], [end, ALERT_L]]);
    D.L = h; if (!one) D.R = side(h, -1); D.pL = [1, 0.3, 0.5]; D.pR = [-1, 0.3, 0.5];
    D.lean = K(t, [[0, 0.28], [0.7, 1.1], [dg, 1.15], [up, 0.6], [bk, -0.32], [rel, 0.3], [rel + 0.3, 0.85], [end, 0.28]]);
    D.crouch = K(t, [[0, 0.13], [0.7, 0.5], [dg, 0.55], [up, 0.25], [bk, 0], [rel + 0.3, 0.3], [end, 0.13]]);
    D.jaw = K(t, [[0, 0.2], [dg, 0.5], [bk, 1], [rel + 0.3, 1], [end, 0.2]]); D.headP = K(t, [[0, 0], [dg, -0.2], [bk, 0.3], [end, 0]]); D.strike = 'L';
    D.direct = t > bk && t < rel + 0.1;
  },
  grab(t, A, D, an) {
    const df = A.def, s = A.side || 1, h0 = df.hit[0], h1 = df.hit[1], lf = df.lift, end = df.dur, me = s > 0 ? 'L' : 'R', ot = s > 0 ? 'R' : 'L';
    const open = [2.15, 2.3, -0.6], open2 = [2.2, 2.2, -0.95], shut = [0.36, 1.4, -1.95];
    let a, b;
    if (A.caught) {
      a = K(t, [[h1, shut], [lf - 0.2, [0.45, 3.5, -1.5]], [lf, [0.45, 3.6, -1.3]], [lf + 0.14, [0.3, 2.6, -2.5], 1], [end, ALERT_L]]); b = K(t, [[h1, shut], [lf, [1.2, 1.4, -1.0]], [end, ALERT_L]]);
      D.lean = K(t, [[h1, 0.62], [lf - 0.2, 0.05], [lf, -0.05], [lf + 0.14, 0.55], [end, 0.28]]); D.jaw = 1; D.headP = 0.2;
    } else {
      a = b = K(t, [[0, ALERT_L], [h0 * 0.7, open], [h0 - 0.05, open2], [h1, shut, 1], [h1 + 0.55, [0.4, 1.1, -2.1]], [end, ALERT_L]]);
      D.lean = K(t, [[0, 0.28], [h0 * 0.7, 0.1], [h0 - 0.05, 0.14], [h1, 0.62], [h1 + 0.55, 0.8], [end, 0.28]]); D.jaw = K(t, [[0, 0.2], [h0 * 0.6, 1], [h1, 0.3], [end, 0.2]]);
    }
    D[me] = side(a, s); if (!(an.club && ot === 'R')) D[ot] = side(b, -s); D.pL = [1, 0.5, 0.2]; D.pR = [-1, 0.5, 0.2]; D.crouch = 0.16; D.strike = me;
    D.direct = (t > h0 - 0.06 && t < h1 + 0.04) || (A.caught && t < lf + 0.2);
  },
  slam(t, A, D, an) {
    const df = A.def, s = A.side || 1, h = df.hit[0], th = df.throwAt, end = df.dur, me = s > 0 ? 'L' : 'R', ot = s > 0 ? 'R' : 'L';
    const shut = [0.36, 1.4, -1.95], dn = [0.35, 0.3, -2.4];
    const a = K(t, [[0, shut], [df.high - 0.1, [0.45, 4.4, -0.5]], [h - 0.2, [0.45, 4.5, -0.15]], [h, dn, 1], [df.up2, dn], [th - 0.3, [0.9, 3.4, 0.4]], [th - 0.15, [0.9, 3.5, 0.5]], [th, [0.3, 2.9, -2.4], 1], [th + 0.3, [0.3, 1.6, -2.3]], [end, ALERT_L]]);
    const b = K(t, [[0, shut], [df.high, [1.2, 1.4, -1.0]], [h, [1.1, 0.5, -1.4]], [df.up2, [1.1, 0.5, -1.4]], [th, [1.3, 1.6, -0.6]], [end, ALERT_L]]);
    D.lean = K(t, [[0, 0.62], [df.high - 0.1, -0.1], [h - 0.2, -0.25], [h, 1.0, 1], [df.up2, 0.95], [th - 0.2, -0.1], [th, 0.6, 1], [th + 0.45, 0.7], [end, 0.28]]);
    D.crouch = K(t, [[0, 0.16], [h - 0.2, 0], [h, 0.45], [df.up2, 0.4], [th - 0.2, 0.05], [th, 0.25], [end, 0.13]]); D.jaw = K(t, [[0, 1], [th + 0.4, 1], [end, 0.2]]); D.headP = K(t, [[0, 0.2], [h - 0.2, 0.35], [h, -0.1], [th, 0.1], [end, 0]]);
    D[me] = side(a, s); if (!(an.club && ot === 'R')) D[ot] = side(b, -s); D.pL = [1, 0.5, 0.2]; D.pR = [-1, 0.5, 0.2]; D.strike = me;
    D.direct = t < th + 0.2;
  },
  uproot(t, A, D) {
    D.R = K(t, [[0, side(ALERT_L, -1)], [0.45, [-1.2, 1.9, -0.6]], [1.25, [-0.85, -0.1, -1.65]], [1.42, [-0.85, -0.1, -1.65]], [2.3, [-0.95, 2.7, -1.0]], [2.75, [-0.8, 4.4, -0.2]], [3.4, CLUB_W]]);
    D.L = K(t, [[0, ALERT_L], [1.2, [0.9, 0.24, -1.2]], [2.2, [0.9, 0.24, -1.2]], [2.8, [1.6, 2.3, -0.4]], [3.4, ALERT_L]]);
    D.dir = K(t, [[1.3, [0, -1, 0]], [2.3, [0, -1, 0.05]], [2.75, [0.1, 1, 0.2]], [3.4, CLUB_DIR]]);
    D.lean = K(t, [[0, 0.28], [0.45, -0.1], [1.25, 1.15], [1.5, 1.1], [2.3, 0.35], [2.75, -0.2], [3.4, 0.28]]); D.crouch = K(t, [[0, 0.13], [1.25, 0.55], [2.3, 0.15], [3.4, 0.13]]);
    D.jaw = K(t, [[0, 0.2], [0.4, 1], [0.9, 0.5], [2.4, 0.5], [2.75, 1], [3.2, 0.4]]); D.pR = [-1, 0.3, 0.5]; D.strike = 'R';
  },
};

// ---- its mind: when each blow is begun, and what each does as it goes. One a troll, made with its body (foes.js).
const _a = new V3(), _b = new V3();
export class TrollMind {
  constructor(e) {
    this.e = e; this.an = e.anim; this.club = false; this.clubM = null; this.rock = null; this.shot = null; this.shards = []; this.rings = []; this.held = null; this.flung = null; this.near = 0; this.farT = 0; this.grabT = 0; this.chain = false; this.fromX = null; this.fromZ = 0;
    /* a guard pays more for its blows than their harm: nearly all of a new character's stamina for a sweep */
    e.dmgMod = (tgt, def) => { if (!def.guardK || !tgt.block) return 1; let kx = tgt.pos.x - (this.fromX ?? e.pos.x), kz = tgt.pos.z - (this.fromX === null ? e.pos.z : this.fromZ); const l = Math.hypot(kx, kz) || 1; return (tgt.fx * -kx + tgt.fz * -kz) / l > 0.15 ? def.guardK : 1; };
    this.an.onStep = (s, p) => { if (e.ai === 'idle') return; say('boss_step', p, 0.9); this.shake(0.12, 18); G.fx?.dust(p, 4); };
    this.an.onFall = () => { _a.copy(e.pos).addScaledVector(_b.set(e.fx, 0, e.fz), 2.2); say('boss_slam', _a); this.shake(0.9, 40); if (G.fx) { for (let i = 0; i < 14; i++) G.fx.dust(_b.set(e.pos.x + e.fx * (0.4 + i * 0.28) + (Math.random() - 0.5) * 2.4, e.pos.y, e.pos.z + e.fz * (0.4 + i * 0.28) + (Math.random() - 0.5) * 2.4), 4); G.fx.ring(_a.x, e.pos.y, _a.z, 4.5, 0x8a7a5a, 0.7); } };
  }
  shake(k, far) { const p = G.player; if (!p || !G.cam) return; const d = this.e.dist(p); if (d < far) G.cam.shake(k * (1 - d / far)); }
  ground(x, z, y) { return Zones[this.e.zone].groundAt(x, z, y + 1); }
  takeClub() { if (!this.clubM) { const m = this.clubM = slabOf(), a = this.an.arm.R; m.quaternion.setFromUnitVectors(_a.set(0, -1, 0), a.r2); m.position.copy(a.r2).multiplyScalar(FIST * 0.7); this.an.b.wR.add(m); } this.clubM.visible = true; this.club = this.an.club = true; this.e.moves = [T.sweep2, T.smash2, T.stamp, T.throw, T.grab]; }
  dropClub() { if (this.clubM) this.clubM.visible = false; this.club = this.an.club = false; this.e.moves = TROLL.moves.slice(); }
  /* what it does next, asked when it is turned to its mark and ready (foes.js, `pickMove`). Off a stream keyed by the
     troll and the count of its blows, and by the second and a half when nothing is begun, so that one fight goes one way */
  pick(d, tg) {
    const e = this.e, reach = d - tg.radius, R = rng('troll:' + e.id + ':' + e.swingN + ':' + Math.floor(G.t / 1.5));
    if (d >= FAR) return (this.farT >= 0.9 || tg.drawing) && Zones[e.zone].sight(e.pos.x, e.pos.y + 3, e.pos.z, tg.pos.x, tg.pos.y + 1.2, tg.pos.z) ? T.throw : null;
    const sw = this.club ? T.sweep2 : T.sweep, sm = this.club ? T.smash2 : T.smash, c = [];
    if (reach <= sw.reach - 0.3) c.push(sw, sw);
    if (reach <= sm.range) c.push(sm, sm);
    if (d >= 3 && (d <= 5.5 || R.chance(0.5))) c.push(T.stamp);
    const o = c.filter((m) => m !== e.last); return o.length ? R.pick(o) : c.length ? c[0] : null;
  }
  update(dt, tg) {
    const e = this.e, a = e.act, df = a && a.def;
    /* fists on their way down no longer follow anyone: a step to the side, begun as they rise, is out from under them */
    e.turn = a && (df.troll === 'slam' || (df.troll === 'smash' && a.t > df.hit[0] - SMASH_SET)) ? 0 : e.k.turn;
    this.carry(dt);
    if (e.dead) { this.letGo(); this.fly(dt); this.wave(dt); return; }
    const d = tg ? e.dist(tg) : 1e9, fight = e.ai === 'fight' && !!tg;
    if (fight) {
      this.farT = d >= FAR ? this.farT + dt : 0; this.grabT -= dt;
      /* how long its mark has stood inside its arms while it was free to do something about it */
      if (d - tg.radius < GRAB.within) { if (e.mode === 'move' && (!a || (df.hit && a.t < df.hit[0]))) this.near += dt; } else this.near = Math.max(0, this.near - dt);
    } else { this.farT = 0; this.near = 0; }
    if (a && df.troll) { if (a.side === undefined) this.begin(a, df); this[df.troll](a, df, tg, dt); } else if (this.held) this.letGo();
    if (!e.act && e.mode === 'move' && fight) {
      const off = Math.abs(angDelta(e.yaw, e.yawTo(tg)));
      if (!this.club && e.hp < e.hpMax * HALF) { e.release(); e.startMove(T.uproot); }
      else if (this.chain) { this.chain = false; if (d - tg.radius < T.back.reach + 0.5 && e.token()) e.begin(T.back, tg, d); }
      else if (this.near >= GRAB.after && this.grabT <= 0 && off < 1.1 && e.token()) { e.begin(T.grab, tg, d); this.near = 0; this.grabT = GRAB.every; }
      /* one who has got behind it is not turned to: the ground is struck instead */
      else if (e.cool <= 0 && off > 1.7 && d < 6.5 && e.token()) e.begin(T.stamp, tg, d);
    }
    this.fly(dt); this.wave(dt);
  }
  /* one it has thrown goes the way it was thrown until the ground has them (a body that reels loses its own pace) */
  carry(dt) { const q = this.flung; if (!q) return; q.t += dt; if (q.o.dead || q.o.grounded || q.t > 3) { this.flung = null; return; } q.o.vel.x = q.x; q.o.vel.z = q.z; }
  begin(a, df) {
    const e = this.e, R = rng('troll:side:' + e.id + ':' + a.n);
    a.side = this.club ? (df.troll === 'grab' || df.troll === 'throw' ? 1 : df.troll === 'stamp' ? R.pick([1, -1]) : -1) : df === T.back ? this.lastSide : R.pick([1, -1]);
    this.lastSide = a.side;
  }
  blow(o, df, a, fx = null, fz = 0) { this.fromX = fx; this.fromZ = fz; const pt = _a.set(o.pos.x, o.pos.y + o.height * 0.55, o.pos.z).clone(), how = fx === null ? strike(this.e, o, df, a, pt) : strike(this.e, o, df, a, pt, fx, fz); this.fromX = null; if (how !== 'dodge') a.hit.add(o); return how; }
  tell(p, red, k = 1) { if (!G.fx) return; const c = red ? [2.9, 0.13, 0.06] : [2.6, 1.75, 0.45]; for (let i = 0; i < 3; i++) G.fx.glow.emit(p.x + (Math.random() - 0.5) * 0.5 * k, p.y + (Math.random() - 0.5) * 0.5 * k, p.z + (Math.random() - 0.5) * 0.5 * k, 0, 0.4, 0, 0.14, 0.26 * k, c[0], c[1], c[2], 1); }
  sweep(a, df) {
    const e = this.e, t = a.t, h0 = df.hit[0], h1 = df.hit[1], was = a.at === undefined ? 0 : a.at; a.at = t;
    if (!a.whoosh && t >= h0 - 0.1) { a.whoosh = true; say('swing_heavy', e.pos, 1); }
    if (t > h0 - 0.3 && t < h0) this.tell(this.an.strikeW, false);
    if (t > h0 && t < h1 + 0.1 && G.fx) G.fx.dust(_a.copy(this.an.strikeW).setY(e.pos.y), 2);
    if (t > h0 && was < h1) {
      const p0 = df.phi(Math.max(was, h0)), p1 = df.phi(Math.min(t, h1)), lo = Math.min(p0, p1), hi = Math.max(p0, p1), cy = Math.cos(e.yaw), sy = Math.sin(e.yaw);
      for (const o of targets(e)) {
        if (o.dead || o.zone !== e.zone || a.hit.has(o)) continue;
        const dx = o.pos.x - e.pos.x, dz = o.pos.z - e.pos.z, dist = Math.hypot(dx, dz); if (dist > df.reach + o.radius) continue;
        /* over it: both feet higher than the arm goes */
        if (o.pos.y - this.ground(o.pos.x, o.pos.z, o.pos.y) > df.low) continue;
        const be = Math.atan2(a.side * (dx * cy - dz * sy), dx * e.fx + dz * e.fz), pad = Math.asin(Math.min(1, o.radius / Math.max(dist, 0.5))) + 0.06;
        if (be < lo - pad || be > hi + pad) continue;
        this.blow(o, df, a); if (!e.act) return;
      }
    }
    /* with the slab, a sweep may come back the other way: it is cut short where its arm lies across, and the next begins there */
    if (df.cut && a.back === undefined && t > h1) a.back = rng('troll:back:' + e.id + ':' + a.n).chance(0.45);
    if (a.back && t >= df.cut) { a.t = df.dur; this.chain = true; }
  }
  smash(a, df) {
    const e = this.e, t = a.t, h0 = df.hit[0];
    if (t > h0 - 0.35 && t < h0) this.tell(this.an.strikeW, true, 1.4);
    if (!a.done && t >= h0) {
      a.done = true; const ix = e.pos.x + e.fx * df.imp, iz = e.pos.z + e.fz * df.imp, iy = this.ground(ix, iz, e.pos.y);
      for (const o of targets(e)) {
        if (o.dead || o.zone !== e.zone || Math.hypot(o.pos.x - ix, o.pos.z - iz) > df.rad + o.radius || Math.abs(o.pos.y - iy) > 3) continue;
        /* one who stands nearer than the fists land is struck from the troll's side, so a guard turned to it still counts */
        if (e.dist(o) < df.imp) this.blow(o, df, a); else this.blow(o, df, a, ix, iz);
      }
      say('boss_slam', _a.set(ix, iy, iz)); this.shake(0.7, 26);
      if (G.fx) { G.fx.ring(ix, iy, iz, df.rad + 0.4, 0xa89474, 0.45); for (let i = 0; i < 10; i++) G.fx.dust(_b.set(ix + (Math.random() - 0.5) * 2.6, iy, iz + (Math.random() - 0.5) * 2.6), 4); }
    }
    if (!a.freed && t >= df.free) { a.freed = true; say('land', e.pos, 0.9); if (G.fx) G.fx.dust(_a.copy(this.an.strikeW).setY(e.pos.y), 8); }
  }
  stamp(a, df) {
    const e = this.e, t = a.t, h0 = df.hit[0];
    if (t > h0 - 0.35 && t < h0) this.tell(this.an.strikeW, true, 1.2);
    if (a.done || t < h0) return;
    a.done = true; const f = this.an.foot(a.side), y = this.ground(f.x, f.z, e.pos.y);
    for (const o of targets(e)) { if (o.dead || o.zone !== e.zone || !o.grounded || Math.hypot(o.pos.x - f.x, o.pos.z - f.z) > df.rad + o.radius) continue; this.blow(o, df, a, f.x, f.z); }
    say('boss_slam', f, 0.9); this.shake(0.55, 30); if (G.fx) for (let i = 0; i < 8; i++) G.fx.dust(_b.set(f.x + (Math.random() - 0.5) * 2, y, f.z + (Math.random() - 0.5) * 2), 4);
    const m = new THREE.Mesh(ringGeo(), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.1, 0.62), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    m.position.set(f.x, y + 0.1, f.z); m.scale.setScalar(0.1); G.scene.add(m);
    this.rings.push({ m, x: f.x, y, z: f.z, r: df.rad, hit: new Set([...a.hit]), n: a.n, zone: e.zone });
  }
  wave(dt) {
    const e = this.e;
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const w = this.rings[i]; w.r += RING.v * dt; w.m.scale.setScalar(w.r); w.m.material.opacity = sat((RING.max - w.r) / 3);
      if (G.fx) for (let k = 0; k < 2; k++) { const an = Math.random() * 6.283; G.fx.dust(_b.set(w.x + Math.cos(an) * w.r, w.y, w.z + Math.sin(an) * w.r), 1); }
      if (!e.dead && w.zone === G.zone) for (const o of targets(e)) {
        if (o.dead || o.zone !== w.zone || w.hit.has(o)) continue; const dd = Math.hypot(o.pos.x - w.x, o.pos.z - w.z);
        if (dd - o.radius > w.r || dd + o.radius < w.r - RING.band || !o.grounded) continue;
        this.fromX = w.x; this.fromZ = w.z; const how = strike(e, o, RING, { n: w.n, charge: 1 }, _a.set(o.pos.x, o.pos.y + 0.5, o.pos.z).clone(), w.x, w.z); this.fromX = null; if (how !== 'dodge') w.hit.add(o);
      }
      if (w.r >= RING.max || w.zone !== G.zone) { w.m.parent?.remove(w.m); w.m.material.dispose(); this.rings.splice(i, 1); }
    }
  }
  throw(a, df, tg, dt) {
    const e = this.e, t = a.t, an = this.an;
    if (tg && t < df.throwAt - 0.12) e.yaw = dampAngle(e.yaw, e.yawTo(tg), e.turn * 1.6, dt);
    if (!a.dug && t >= df.dig) {
      a.dug = true; if (!this.rock) { this.rock = boulder(df.rock, 51); G.scene.add(this.rock); for (let i = 0; i < 9; i++) { const m = boulder(df.rock * (0.18 + 0.05 * (i % 3)), 60 + i); m.visible = false; G.scene.add(m); this.shards.push({ m, v: new V3(), t: 9 }); } }
      this.rock.visible = true; this.shot = null; say('land', e.pos, 1); this.shake(0.25, 20); if (G.fx) G.fx.dust(_a.copy(an.fist(1)).setY(e.pos.y), 10);
    }
    if (a.dug && !a.thrown) {
      const L = an.fist(1), p = this.rock.position; if (this.club) p.copy(L); else p.copy(L).lerp(an.fist(-1), 0.5); p.y += 0.3; this.rock.rotation.set(t * 0.4, t * 0.3, 0);
      if (t >= df.throwAt) {
        a.thrown = true; const to = tg ? tg.centre(_b) : _b.copy(e.pos).addScaledVector(_a.set(e.fx, 0, e.fz), 16), tt0 = p.distanceTo(to) / df.speed;
        if (tg) { to.x += tg.vel.x * tt0 * df.lead; to.z += tg.vel.z * tt0 * df.lead; }
        const v = to.clone().sub(p), tt = Math.max(v.length() / df.speed, 0.05); v.multiplyScalar(1 / tt); v.y += ROCK_FALL * tt * 0.5;
        this.shot = { p, v, n: ++e.swingN, x: e.pos.x, z: e.pos.z, t: 0, zone: e.zone, def: df }; say('swing_heavy', e.pos, 1);
      }
    }
  }
  fly(dt) {
    const s = this.shot;
    if (s) {
      const zone = Zones[s.zone], n = Math.max(1, Math.ceil(s.v.length() * dt / 0.3)), h = dt / n; let done = s.zone !== G.zone; s.t += dt;
      for (let k = 0; k < n && !done; k++) {
        s.v.y -= ROCK_FALL * h; s.p.addScaledVector(s.v, h);
        if (!this.e.dead) for (const o of targets(this.e)) {
          if (o.dead || o.zone !== s.zone || Math.hypot(o.pos.x - s.p.x, o.pos.z - s.p.z) > o.radius + s.def.rock || s.p.y < o.pos.y - 0.4 || s.p.y > o.pos.y + o.height + 0.5) continue;
          this.fromX = s.x; this.fromZ = s.z; const how = strike(this.e, o, s.def, { n: s.n, charge: 1, hit: new Set() }, s.p.clone(), s.x, s.z); this.fromX = null;
          if (how !== 'dodge') { done = true; break; }
        }
        if (!done && (s.p.y - s.def.rock * 0.8 <= zone.groundAt(s.p.x, s.p.z, s.p.y + 2) || zone.blocked(s.p.x, s.p.y, s.p.z, 0.3) || s.t > 6)) done = true;
      }
      this.rock.rotation.x += dt * 5; this.rock.rotation.z += dt * 3;
      if (done) { this.shatter(s.p); this.shot = null; this.rock.visible = false; }
    }
    for (const q of this.shards) { if (q.t > 1.1) { q.m.visible = false; continue; } q.t += dt; q.v.y -= 20 * dt; q.m.position.addScaledVector(q.v, dt); q.m.rotation.x += dt * 9; q.m.rotation.y += dt * 7; q.m.scale.setScalar(sat(1.6 - q.t * 1.45)); const g = this.ground(q.m.position.x, q.m.position.z, q.m.position.y + 1); if (q.m.position.y < g + 0.1) { q.m.position.y = g + 0.1; q.v.y = Math.abs(q.v.y) * 0.3; q.v.x *= 0.6; q.v.z *= 0.6; } }
  }
  /* it breaks where it lands: seen and heard, and no more harm than the stone itself did */
  shatter(p) {
    say('boss_slam', p, 0.75); const pl = G.player; if (pl && G.cam) { const d = Math.hypot(pl.pos.x - p.x, pl.pos.z - p.z); if (d < 14) G.cam.shake(0.4 * (1 - d / 14)); }
    if (G.fx) { for (let i = 0; i < 8; i++) G.fx.dust(_b.set(p.x + (Math.random() - 0.5) * 1.6, p.y - 0.3, p.z + (Math.random() - 0.5) * 1.6), 4); G.fx.ring(p.x, p.y - 0.4, p.z, 2, 0x8a7a5a, 0.4); }
    this.shards.forEach((q, i) => { const an = i / this.shards.length * 6.283 + Math.random() * 0.5, sp = 2.5 + Math.random() * 4; q.m.visible = true; q.m.position.copy(p); q.m.scale.setScalar(1); q.v.set(Math.cos(an) * sp, 3 + Math.random() * 4.5, Math.sin(an) * sp); q.t = 0; });
  }
  grab(a, df) {
    const e = this.e, t = a.t, h0 = df.hit[0], an = this.an;
    if (t > h0 - 0.35 && t < h0) { this.tell(an.fist(1), true); this.tell(an.fist(-1), true); }
    if (!a.done && t >= h0) {
      a.done = true; say('swing_heavy', e.pos, 0.9);
      for (const o of targets(e)) {
        if (o.dead || o.zone !== e.zone || e.dist(o) > df.reach + o.radius || Math.abs(o.pos.y - e.pos.y) > 2.5 || Math.abs(angDelta(e.yaw, e.yawTo(o))) > df.arc) continue;
        /* you: taken (actors/taken.js), and the rest is `slam`'s */
        if (canTake(o)) { if (seize(o, e, () => this.blow(o, T.seize, a), 'held')) { const b = e.startMove(T.slam); b.side = a.side; b.who = o; b.hit.add(o); const h = an.fist(a.side); hold(o, e, h.x, h.y, h.z); say('boss_roar', e.pos, 0.6); return; } continue; }
        if (this.blow(o, df, a) === 'hit' && !o.dead) { this.held = o; a.caught = true; o.onStagger(df.lift - t + 0.8); say('boss_roar', e.pos, 0.6); break; }
      }
    }
    const o = this.held; if (!o) return;
    if (o.dead) { this.held = null; return; }
    if (t < df.lift) { const h = an.fist(a.side); o.pos.set(h.x, h.y - o.height * 0.5, h.z); o.vel.set(0, 0, 0); o.grounded = false; o.airT = 0; }
    else { o.vel.set(e.fx * df.fling, df.up, e.fz * df.fling); o.grounded = false; o.airT = 0; this.held = null; this.flung = { o, x: o.vel.x, z: o.vel.z, t: 0 }; say('swing_heavy', e.pos, 1); }
  }
  /* the one in its fist: over its head, into the ground, up again and away (T.slam). It says each frame that it has
     them; if it is stopped they are let fall, and get up */
  slam(a, df) {
    const e = this.e, t = a.t, o = a.who; if (!o || !o.down || o.down.by !== e || o.down.phase !== 'held') return;
    const h = this.an.fist(a.side);
    if (t < df.throwAt) {
      hold(o, e, h.x, h.y - 0.1, h.z);
      if (t > df.hit[0] - 0.3 && t < df.hit[0]) this.tell(h, true, 1.4);
      if (!a.done && t >= df.hit[0]) {
        a.done = true; hurt(o, e, GROUND); say('body_slam', o.pos, 1); this.shake(0.8, 30);
        if (G.fx) { for (let i = 0; i < 10; i++) G.fx.dust(_b.set(o.pos.x + (Math.random() - 0.5) * 2, o.pos.y, o.pos.z + (Math.random() - 0.5) * 2), 4); G.fx.ring(o.pos.x, o.pos.y, o.pos.z, 2.6, 0x8a7a5a, 0.5); }
      }
    } else { fling(o, e, e.fx * df.fling, df.up, e.fz * df.fling); say('swing_heavy', e.pos, 1); say('boss_roar', e.pos, 0.5); }
  }
  letGo() { const o = this.held; if (!o) return; this.held = null; o.grounded = false; o.airT = 0; }
  uproot(a) {
    const e = this.e, t = a.t;
    if (!a.roared) { a.roared = true; say('boss_roar', e.pos); this.shake(0.4, 30); }
    if (!a.dug && t >= 1.3) { a.dug = true; this.takeClub(); say('boss_slam', e.pos, 0.8); this.shake(0.5, 26); }
    if (a.dug && t < 2.3 && G.fx) G.fx.dust(_a.copy(this.an.arm.R.wristW).setY(e.pos.y), 2);
    if (!a.up && t >= 2.6) { a.up = true; say('boss_roar', e.pos); this.shake(0.5, 30); }
  }
  /* back at its post, whole: empty-handed again, nothing in the air */
  reset() { this.letGo(); this.dropClub(); this.near = 0; this.farT = 0; this.grabT = 0; this.chain = false; if (this.rock) this.rock.visible = false; this.shot = null; for (const w of this.rings) { w.m.parent?.remove(w.m); w.m.material.dispose(); } this.rings.length = 0; }
  dispose() { this.reset(); for (const m of [this.rock, this.clubM, ...this.shards.map((q) => q.m)]) if (m) { m.parent?.remove(m); m.geometry.dispose(); } }
}
let _ring = null;
const ringGeo = () => { if (!_ring) { _ring = new THREE.RingGeometry(0.955, 1, 72); _ring.rotateX(-Math.PI / 2); } return _ring; };
