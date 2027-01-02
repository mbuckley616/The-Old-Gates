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
//   - It begins as a carving of the building: a grotesque crouched on the shoulder of the court's north gate, over
//     the row of the gods and never one of them (Session 3424). Come within `GG.wake` metres of the middle of that
//     row, where it sat until then, or strike it, and it wakes: the stone cracks, the wings open, and it goes up.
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
import { G, say, groundMarks } from '../game/ctx.js';
import { Actor } from './actor.js';
import { Builder, makeSkeleton, bodyMaterial } from './rig.js';
import { strike, blast, targets } from '../game/combat.js';
import { sated } from './clearing.js';
import { Zones, CELL, insidePrism } from '../world/collide.js';
import { Mesher, SURF } from '../world/kit.js';
import { clamp, damp, dampAngle, angDelta, smooth, sat, rng, TAU } from '../core/util.js';
import { S, flag } from '../game/state.js';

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
  /* and what an ordinary one does not do (nought here; a court that wants it says so in its own `gg`; Session 4203). `wrench`: the share of its whole
     health it will lose in one opening before it tears itself free and throws you off. `bare`: the hide it keeps in an opening. `down`: how long a
     dive turned aside puts it down. `feed`: how it drinks a fire and breathes it out, where its court has one (`hearth`): first after `first` seconds,
     and again every `every`, or `every2` under half; it draws for `draw`, and `knock` of blows in that time (counted as the perch's) put it down */
  wrench: 0, bare: 0, down: 0, feed: null,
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
  /* the last two are only for one that has `GG.wrench` and `GG.feed`. The wrench: both wings thrown out, all round it; a shield holds it. The breath:
     `hit[0]` of drawing itself up, then fire down a cone of `arc` for as long as `hit` lasts, which turns after its mark by `turn` a second and no
     faster, so that one who keeps going round is ahead of it; what stands in it is burned every `tick`. A shield holds that too */
  wrench: { name: 'gg_wrench', pose: 'buffet', dur: 1.35, hit: [0.62, 0.76], noHit: true, reach: 4.6, arc: Math.PI, dmg: 0.8, post: 1.5, big: true, parry: false, stop: 0.06 },
  breath: { name: 'gg_breath', pose: 'breath', dur: 3.0, hit: [0.7, 2.6], noHit: true, reach: 7.2, arc: 0.34, turn: 0.45, tick: 0.5, dmg: 0.75, post: 0.7, parry: false, spell: true, stop: 0 },
  rise: { name: 'gg_rise', pose: 'rise', dur: 1.05, noHit: true, armor: true, up: 0.45 },
};

/* its row in KINDS (actors/foes.js): half the keeper's health. A plain blow does not move it (`poise`); its footing
   does break. `armor` is its hide between openings: spent or staggered it has none (`think`). Made only where the jump-in `gargoyle` sets its flag */
export const GARGOYLE = { hid: (f) => f.ai !== 'fight' /* not shown till then: game/ctx.js, `shown` */, hp: 240, power: 16, posture: 150, armor: 0.4, radius: 0.85, height: 2.3, mass: 3.2, poise: 1, walk: 1.4, run: 4, fight: 2.8, turn: 4.5, sight: 9, leash: 60, keep: 3, gap: [0.4, 0.8], moves: [], staggerDur: 2.6, parked: { within: 2.4, swung: 1.6, secs: 9, cools: 1, knock: 0.6, keeps: 0.7, earned: 1, missed: 1.4, steady: 5, trade: 2.1 }, idle: 'stand', voice: 'gg_wake', dies: 'gg_die', bloodless: true, metal: true, tellAt: 'hand', name: 'Gargoyle', unique: true, loot: [['ember', 1, 2]], gold: [0, 0], think: null };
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
const STONE = 0x6f6b61, DARK = 0x45423c, LIGHT = 0x8a8577, MOSS = 0x596046, HORN = 0x33312e, SKIN = 0x6c675c, EDGE = 0x4a4640, THIN = 0x857e6e, PALE = 0xa39d8c, PIT = 0x15120f;
const mid = (a, b, t, toward, k) => { const p = [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t); return toward ? p.map((v, i) => v + (toward[i] - v) * k) : p; };
/* a rod along any line, its rings square to it: [{p, r, r2, w, c}] */
function rod(B, pts, seg = 5) {
  const a = pts[0].p, b = pts[pts.length - 1].p, l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l];
  const ref = Math.abs(d[1]) < 0.8 ? [0, 1, 0] : [1, 0, 0];
  let u = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]]; const ul = Math.hypot(u[0], u[1], u[2]); u = u.map((v) => v / ul);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  B.tube(pts.map((q) => ({ p: q.p, ru: q.r, rv: q.r2 || q.r, w: q.w, c: q.c, capC: q.capC })), { u, v, seg });
}
/* a horn, a tooth, a spine: a cone from a to b. A claw: the same, hooked toward `hook` */
const spike = (B, a, b, r, w, c = HORN, c2 = c) => rod(B, [{ p: a, r, w, c }, { p: mid(a, b, 0.55), r: r * 0.6, w, c }, { p: b, r: 0.004, w, c: c2 }], 5);
const claw = (B, a, b, hook, r, w) => rod(B, [{ p: a, r, w, c: HORN }, { p: mid(a, b, 0.5, hook, -0.35), r: r * 0.7, w, c: HORN }, { p: b, r: 0.004, w, c: PALE }], 5);
/* the skin of a wing between two lines of points, a face for each side; `gone(i)` leaves a hole where it tore */
function web(B, A, C, gone) {
  for (const side of [-1, 1]) {
    const base = B.pos.length / 3, n = A.length;
    for (let i = 0; i < n; i++) for (const q of [A[i], C[i]]) B.vert(q.p[0], q.p[1], q.p[2] + side * 0.006, q.c, q.w);
    const tri = (i, j, k) => {
      const P = B.pos, ax = P[i * 3], ay = P[i * 3 + 1], nz = (P[j * 3] - ax) * (P[k * 3 + 1] - ay) - (P[j * 3 + 1] - ay) * (P[k * 3] - ax);
      if (Math.abs(nz) < 1e-9) return; if (nz * side > 0) B.ind.push(i, j, k); else B.ind.push(i, k, j);
    };
    for (let i = 0; i < n - 1; i++) { if (gone && gone(i)) continue; const a = base + i * 2; tri(a, a + 1, a + 2); tri(a + 1, a + 3, a + 2); }
  }
}
/* the trunk's rings, and where its skin lies at a height: the ribs and the spine are laid on it */
const TRUNK = [
  [0.86, 0.16, 0.2, 0.17, ['hips', 1], DARK], [0.98, 0.14, 0.29, 0.23, ['hips', 1], STONE], [1.12, 0.11, 0.2, 0.17, ['hips', 0.5, 'spine', 0.5], DARK],
  [1.28, 0.07, 0.18, 0.15, ['spine', 1], DARK], [1.4, 0.02, 0.29, 0.24, ['spine', 0.6, 'chest', 0.4], DARK], [1.56, -0.03, 0.36, 0.29, ['chest', 0.8, 'spine', 0.2], DARK],
  [1.74, -0.06, 0.42, 0.28, ['chest', 1], STONE], [1.88, -0.14, 0.24, 0.22, ['chest', 0.6, 'neck', 0.4], STONE],
];
function trunkAt(y) {
  let i = 0; while (i < TRUNK.length - 2 && y > TRUNK[i + 1][0]) i++;
  const a = TRUNK[i], b = TRUNK[i + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1), L = (k) => a[k] + (b[k] - a[k]) * t;
  return { cz: L(1), ru: L(2), rv: L(3), back: L(1) + L(3), front: L(1) - L(3) };
}
const boneAt = (y) => (y < 1.15 ? ['hips', 1] : y < 1.45 ? ['spine', 1] : ['chest', 1]);
/* stone that has stood in the rain: every corner's colour mottled and pitted, darker underneath, lichen on what faces up */
function weather(geo, seed = 0) {
  const P = geo.attributes.position, N = geo.attributes.normal, C = geo.attributes.color, li = new THREE.Color(0x7c8052), l2 = new THREE.Color(0x9b9566);
  const h = (x, y, z, k) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + k + seed) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ny = N.getY(i), r = C.getX(i), g = C.getY(i), b = C.getZ(i);
    if (r + g + b < 0.05) continue; /* a socket, a mouth: left black */
    const n1 = 0.5 + 0.5 * Math.sin(x * 6.3 + seed + 1.3) * Math.sin(y * 5.1 + 0.7) * Math.sin(z * 7.7 + 2.1), n2 = 0.5 + 0.5 * Math.sin(x * 2.9 + 4 + seed) * Math.sin(z * 3.3 + 1) * Math.sin(y * 2.3);
    let k = 0.8 + 0.24 * n1 + 0.16 * (h(x, y, z, 1) - 0.5); if (h(x, y, z, 2) > 0.9) k *= 0.7;
    k *= 0.78 + 0.22 * sat(ny * 1.4 + 0.75);
    let R = r * k, Gc = g * k, Bc = b * k;
    const up = sat((ny - 0.4) * 1.6) * sat((n2 - 0.45) * 4) * 0.75;
    if (up > 0) { const c = h(x, y, z, 3) > 0.7 ? l2 : li; R += (c.r * 0.8 - R) * up; Gc += (c.g * 0.8 - Gc) * up; Bc += (c.b * 0.8 - Bc) * up; }
    C.setXYZ(i, R, Gc, Bc);
  }
}
/* `burnt`: the one that comes to the widow's fire (Session 4203). Both its horns are whole, the spines stand long down its back, and light the colour of an
   ember runs out along every finger of its wings; its stone is scorched near black (`tone`, which `GargAnim` lays on), and it is a head taller */
const EMBER = [1.7, 0.3, 0.03];
export function buildGargoyle({ burnt = false } = {}) {
  const veins = [];
  const B = new Builder(BONES), X = [1, 0, 0], Y = [0, 1, 0], Zv = [0, 0, 1], H = ['head', 1], J = ['jaw', 1], CH = ['chest', 1];
  /* the trunk: gaunt. A cage of ribs over a waist a hand could close on, and the hips' bones standing out under it */
  B.tube(TRUNK.map(([y, z, ru, rv, w, c]) => ({ p: [0, y, z], ru, rv, w, c })), { u: X, v: Zv, seg: 12 });
  for (const sx of [1, -1]) {
    for (let i = 0; i < 6; i++) {
      /* a rib: from the spine round the flank and down to the breastbone; the lowest two float */
      const y0 = 1.39 + i * 0.066, w = i < 2 ? ['spine', 0.6, 'chest', 0.4] : CH, pts = [];
      for (const [th, dy] of i < 2 ? [[1.35, 0.05], [0.7, 0.0], [0, -0.05], [-0.6, -0.08]] : [[1.35, 0.05], [0.7, 0.0], [0, -0.05], [-0.7, -0.09], [-1.3, -0.06]]) {
        const y = y0 + dy, T = trunkAt(y), end = th > 1.3 || th < -1.25 || (i < 2 && th < -0.5);
        pts.push({ p: [sx * T.ru * Math.cos(th) * 1.03, y, T.cz + T.rv * Math.sin(th) * 1.03], r: end ? 0.014 : 0.027, w, c: end ? STONE : LIGHT });
      }
      rod(B, pts, 5);
    }
    /* the collarbone, the shoulder blade, the hip's crest, and what breast it has */
    rod(B, [{ p: [0.03 * sx, 1.8, trunkAt(1.8).front + 0.01], r: 0.03, w: CH, c: LIGHT }, { p: [0.24 * sx, 1.84, -0.24], r: 0.028, w: CH, c: LIGHT }, { p: [0.43 * sx, 1.83, -0.1], r: 0.035, w: CH, c: STONE }], 5);
    B.ellipsoid([0.2 * sx, 1.68, trunkAt(1.68).back - 0.03], [0.13, 0.17, 0.05], STONE, CH, { ws: 7, hs: 5 });
    B.ellipsoid([0.21 * sx, 1.05, 0.02], [0.1, 0.07, 0.13], LIGHT, ['hips', 1], { ws: 7, hs: 4 });
    B.ellipsoid([0.17 * sx, 1.67, trunkAt(1.67).front + 0.035], [0.17, 0.115, 0.06], STONE, CH, { ws: 7, hs: 5 });
    /* the cords of the neck */
    rod(B, [{ p: [0.1 * sx, 2.0, -0.3], r: 0.03, w: ['neck', 1], c: STONE }, { p: [0.12 * sx, 1.83, -0.2], r: 0.028, w: ['neck', 0.4, 'chest', 0.6], c: LIGHT }], 4);
  }
  { const T = (y) => trunkAt(y).front - 0.012; rod(B, [{ p: [0, 1.76, T(1.76)], r: 0.045, r2: 0.022, w: CH, c: LIGHT }, { p: [0, 1.6, T(1.6)], r: 0.04, r2: 0.02, w: CH, c: LIGHT }, { p: [0, 1.46, T(1.46) + 0.01], r: 0.022, r2: 0.016, w: CH, c: STONE }], 5); }
  /* the knobs of the spine, nape to tail, with a blunt spine standing on every other one */
  for (let i = 0; i < 10; i++) { const y = 0.98 + i * 0.092, z = trunkAt(y).back; B.ellipsoid([0, y, z], [0.045, 0.04, 0.05], i % 2 ? LIGHT : STONE, boneAt(y), { ws: 5, hs: 3 }); if (i % 2 === 0 || i > 6) spike(B, [0, y, z + 0.01], burnt ? [0, y + 0.26, z + 0.36 + i * 0.014] : [0, y + 0.07, z + 0.12 + (i > 5 ? 0.03 : 0)], burnt ? 0.05 : 0.04, boneAt(y), DARK, HORN); }
  spike(B, [0, 1.98, -0.16], [0, 2.03, -0.06], 0.045, ['neck', 1], DARK, HORN);
  /* the neck, carried forward; the skull long, with a heavy brow, a blunt snout and a jaw of its own that hangs open */
  B.tube([
    { p: [0, 1.8, -0.12], ru: 0.17, rv: 0.19, w: ['chest', 0.6, 'neck', 0.4], c: STONE },
    { p: [0, 1.93, -0.26], ru: 0.125, rv: 0.15, w: ['neck', 1], c: DARK },
    { p: [0, 2.04, -0.38], ru: 0.15, rv: 0.16, w: ['neck', 0.4, 'head', 0.6], c: STONE },
    { p: [0, 2.1, -0.5], ru: 0.195, rv: 0.175, w: H, c: LIGHT },
    { p: [0, 2.09, -0.62], ru: 0.185, rv: 0.145, w: H, c: STONE },
    { p: [0, 2.045, -0.73], ru: 0.125, rv: 0.085, w: H, c: STONE },
    { p: [0, 2.015, -0.85], ru: 0.085, rv: 0.06, w: H, c: DARK },
    { p: [0, 2.0, -0.915], ru: 0.055, rv: 0.04, w: H, c: DARK },
  ], { u: X, v: Y, seg: 10 });
  B.ellipsoid([0, 2.135, -0.7], [0.055, 0.035, 0.05], DARK, H, { ws: 6, hs: 4 }); /* the frown between the brows */
  B.ellipsoid([0, 1.975, -0.64], [0.09, 0.03, 0.2], PIT, H, { ws: 6, hs: 4 }); /* the dark of its mouth */
  B.tube([{ p: [0, 1.95, -0.44], ru: 0.155, rv: 0.05, w: J, c: DARK }, { p: [0, 1.915, -0.62], ru: 0.12, rv: 0.045, w: J, c: STONE }, { p: [0, 1.915, -0.8], ru: 0.075, rv: 0.04, w: J, c: STONE }, { p: [0, 1.93, -0.875], ru: 0.04, rv: 0.03, w: J, c: DARK }], { u: X, v: Y, seg: 8 });
  spike(B, [0, 1.895, -0.8], [0, 1.79, -0.85], 0.035, J, DARK, HORN); /* a spur of chin */
  for (const sx of [1, -1]) {
    /* a brow like a ledge over a pit of an eye; a cheekbone; a nostril; small horns at the temple and the cheek */
    B.ellipsoid([0.105 * sx, 2.168, -0.645], [0.105, 0.042, 0.08], LIGHT, H, { ws: 7, hs: 4 });
    B.ellipsoid([0.1 * sx, 2.098, -0.68], [0.052, 0.034, 0.034], PIT, H, { ws: 6, hs: 4 });
    B.ellipsoid([0.155 * sx, 2.03, -0.6], [0.05, 0.045, 0.1], STONE, H, { ws: 6, hs: 4 });
    B.box([0.028 * sx, 2.012, -0.918], [0.012, 0.012, 0.012], PIT, H);
    spike(B, [0.16 * sx, 2.2, -0.6], [0.2 * sx, 2.31, -0.54], 0.03, H, DARK, HORN); spike(B, [0.19 * sx, 2.0, -0.56], [0.28 * sx, 1.97, -0.46], 0.028, H, DARK, HORN);
    /* teeth: two long fangs above and two below, and a broken row behind them */
    spike(B, [0.062 * sx, 2.0, -0.84], [0.066 * sx, 1.86, -0.86], 0.022, H, PALE); spike(B, [0.05 * sx, 1.94, -0.8], [0.054 * sx, 2.05, -0.83], 0.018, J, PALE);
    [[-0.78, 0.085, 0.06], [-0.72, 0.1, 0.045], [-0.66, 0.112, 0.055], [-0.6, 0.122, 0.035]].forEach(([z, x, l]) => { spike(B, [x * sx, 2.0, z], [x * sx, 2.0 - l, z - 0.005], 0.013, H, PALE); spike(B, [(x - 0.012) * sx, 1.945, z + 0.03], [(x - 0.012) * sx, 1.945 + l * 0.8, z + 0.03], 0.012, J, PALE); });
    /* an ear like a bat's, back and out, with the dark of its hollow */
    B.tube([{ p: [0.17 * sx, 2.1, -0.44], ru: 0.065, rv: 0.022, w: H, c: DARK }, { p: [0.33 * sx, 2.23, -0.36], ru: 0.06, rv: 0.014, w: H, c: STONE }, { p: [0.47 * sx, 2.4, -0.26], ru: 0.004, rv: 0.004, w: H, c: DARK }], { u: Y, v: Zv, seg: 6 });
    B.ellipsoid([0.3 * sx, 2.2, -0.385], [0.07, 0.07, 0.012], PIT, H, { ws: 5, hs: 3 });
  }
  /* the horns, ringed: the left whole, swept up and back; the right snapped off a hand from its root */
  B.tube([{ p: [0.11, 2.2, -0.5], ru: 0.06, rv: 0.06, w: H, c: HORN }, { p: [0.15, 2.3, -0.47], ru: 0.048, rv: 0.048, w: H, c: DARK }, { p: [0.19, 2.4, -0.42], ru: 0.05, rv: 0.05, w: H, c: HORN }, { p: [0.225, 2.5, -0.34], ru: 0.036, rv: 0.036, w: H, c: DARK }, { p: [0.25, 2.58, -0.24], ru: 0.034, rv: 0.034, w: H, c: HORN }, { p: [0.26, 2.68, -0.02], ru: 0.004, rv: 0.004, w: H, c: PALE }], { u: X, v: Zv, seg: 7 });
  if (burnt) for (const sx of [1, -1]) { /* (a second pair, low and swept back, and the right horn whole) */ rod(B, [{ p: [0.17 * sx, 2.16, -0.5], r: 0.045, w: H, c: HORN }, { p: [0.33 * sx, 2.24, -0.34], r: 0.036, w: H, c: DARK }, { p: [0.42 * sx, 2.36, -0.06], r: 0.005, w: H, c: PALE }], 6); }
  if (burnt) B.tube([{ p: [-0.11, 2.2, -0.5], ru: 0.06, rv: 0.06, w: H, c: HORN }, { p: [-0.15, 2.3, -0.47], ru: 0.048, rv: 0.048, w: H, c: DARK }, { p: [-0.19, 2.4, -0.42], ru: 0.05, rv: 0.05, w: H, c: HORN }, { p: [-0.225, 2.5, -0.34], ru: 0.036, rv: 0.036, w: H, c: DARK }, { p: [-0.25, 2.58, -0.24], ru: 0.034, rv: 0.034, w: H, c: HORN }, { p: [-0.26, 2.68, -0.02], ru: 0.004, rv: 0.004, w: H, c: PALE }], { u: X, v: Zv, seg: 7 });
  else B.tube([{ p: [-0.11, 2.2, -0.5], ru: 0.06, rv: 0.06, w: H, c: HORN }, { p: [-0.145, 2.28, -0.47], ru: 0.048, rv: 0.048, w: H, c: DARK }, { p: [-0.17, 2.33, -0.45], ru: 0.05, rv: 0.05, w: H, c: HORN, capC: PALE }], { u: X, v: Zv, seg: 7 });
  /* the tail: as long as the body, ringed, ending in a blade of stone like an arrowhead */
  const tw = (i) => [['hips', 0.5, 't1', 0.5], ['t1', 1], ['t1', 0.5, 't2', 0.5], ['t2', 1], ['t2', 0.5, 't3', 0.5], ['t3', 1], ['t3', 0.5, 't4', 0.5], ['t4', 1], ['t4', 1], ['t4', 1]][i];
  B.tube([[0.98, 0.3, 0.15], [0.86, 0.58, 0.12], [0.76, 0.81, 0.1], [0.66, 1.04, 0.09], [0.585, 1.28, 0.075], [0.52, 1.52, 0.065], [0.48, 1.7, 0.052], [0.45, 1.86, 0.045], [0.43, 2.0, 0.04]].map((q, i) => ({ p: [0, q[0], q[1]], ru: q[2] * (i % 2 ? 0.9 : 1.06), rv: q[2] * (i % 2 ? 0.82 : 0.96), w: tw(i), c: i % 2 ? DARK : STONE })), { u: X, v: Y, seg: 7 });
  B.tube([{ p: [0, 0.43, 1.98], ru: 0.05, rv: 0.035, w: ['t4', 1], c: HORN }, { p: [0, 0.42, 2.12], ru: 0.2, rv: 0.03, w: ['t4', 1], c: HORN }, { p: [0, 0.4, 2.46], ru: 0.004, rv: 0.004, w: ['t4', 1], c: PALE }], { u: X, v: Y, seg: 6 });
  [[0.6, 0.72, 't1'], [0.82, 0.64, 't1'], [1.0, 0.56, 't2'], [1.22, 0.5, 't2'], [1.42, 0.44, 't3'], [1.64, 0.42, 't3']].forEach(([z, y, bn]) => spike(B, [0, y + 0.1, z], [0, y + 0.2, z + 0.12], 0.032, [bn, 1], DARK, HORN));
  for (const [s, x] of [['L', 1], ['R', -1]]) {
    const aU = 'a' + s + 'U', aL = 'a' + s + 'L', aH = 'a' + s + 'H', lU = 'l' + s + 'U', lL = 'l' + s + 'L', lF = 'l' + s + 'F';
    /* built wrong: the right arm is the heavier, and carries a spur at the elbow. Both are bone and cord, long in the forearm */
    const k = x < 0 ? 1.18 : 1;
    B.ellipsoid([0.46 * x, 1.77, -0.08], [0.15 * k, 0.13, 0.15], LIGHT, ['chest', 0.5, aU, 0.5], { ws: 7, hs: 5 });
    B.tube([
      { p: [0.45 * x, 1.74, -0.1], ru: 0.1 * k, rv: 0.11 * k, w: ['chest', 0.4, aU, 0.6], c: STONE },
      { p: [0.52 * x, 1.56, -0.11], ru: 0.095 * k, rv: 0.1 * k, w: [aU, 1], c: STONE },
      { p: [0.56 * x, 1.38, -0.13], ru: 0.062 * k, rv: 0.07 * k, w: [aU, 1], c: DARK },
      { p: [0.58 * x, 1.26, -0.14], ru: 0.07 * k, rv: 0.075 * k, w: [aU, 0.5, aL, 0.5], c: STONE },
      { p: [0.6 * x, 1.1, -0.22], ru: 0.08 * k, rv: 0.085 * k, w: [aL, 1], c: STONE },
      { p: [0.6 * x, 0.94, -0.3], ru: 0.055 * k, rv: 0.06 * k, w: [aL, 1], c: DARK },
      { p: [0.6 * x, 0.84, -0.35], ru: 0.05 * k, rv: 0.055 * k, w: [aL, 0.6, aH, 0.4], c: DARK },
      { p: [0.6 * x, 0.75, -0.4], ru: 0.09 * k, rv: 0.05 * k, w: [aH, 1], c: STONE },
      { p: [0.6 * x, 0.67, -0.45], ru: 0.085 * k, rv: 0.035 * k, w: [aH, 1], c: DARK },
    ], { seg: 8 });
    B.ellipsoid([0.585 * x, 1.26, -0.1], [0.075 * k, 0.07 * k, 0.085 * k], LIGHT, [aU, 0.5, aL, 0.5], { ws: 6, hs: 4 });
    if (x < 0) spike(B, [0.6 * x, 1.27, -0.08], [0.66 * x, 1.42, 0.14], 0.045, [aU, 0.5, aL, 0.5], DARK, HORN);
    /* a hand: four long fingers of two joints, each ending in a hooked claw, and a thumb */
    for (const fx of [-0.075, -0.025, 0.025, 0.075]) {
      const b0 = [(0.6 + fx) * x, 0.67, -0.46], k1 = [(0.6 + fx * 1.5) * x, 0.56, -0.57], e = [(0.6 + fx * 1.8) * x, 0.45, -0.6], tip = [(0.6 + fx * 1.9) * x, 0.31, -0.53];
      rod(B, [{ p: b0, r: 0.026 * k, w: [aH, 1], c: STONE }, { p: k1, r: 0.029 * k, w: [aH, 1], c: LIGHT }, { p: e, r: 0.022 * k, w: [aH, 1], c: DARK }], 5);
      claw(B, e, tip, [e[0], 0.4, -0.4], 0.024 * k, [aH, 1]);
    }
    { const b0 = [(0.6 - 0.08) * x, 0.74, -0.4], e = [(0.6 - 0.17) * x, 0.63, -0.5], tip = [(0.6 - 0.18) * x, 0.5, -0.47]; rod(B, [{ p: b0, r: 0.028 * k, w: [aH, 1], c: STONE }, { p: e, r: 0.022 * k, w: [aH, 1], c: DARK }], 5); claw(B, e, tip, [e[0], 0.58, -0.36], 0.022 * k, [aH, 1]); }
    /* the hind legs, bent the way a beast's are: a wasted thigh, a knee like a fist, a long hock, and a foot of three
       toes whose talons hook down over whatever it sits on */
    B.tube([
      { p: [0.26 * x, 1.02, 0.12], ru: 0.16, rv: 0.19, w: ['hips', 0.5, lU, 0.5], c: STONE },
      { p: [0.285 * x, 0.84, -0.02], ru: 0.13, rv: 0.165, w: [lU, 1], c: STONE },
      { p: [0.3 * x, 0.68, -0.15], ru: 0.09, rv: 0.115, w: [lU, 1], c: DARK },
      { p: [0.31 * x, 0.56, -0.24], ru: 0.085, rv: 0.1, w: [lU, 0.5, lL, 0.5], c: STONE },
      { p: [0.31 * x, 0.4, -0.1], ru: 0.075, rv: 0.095, w: [lL, 1], c: STONE },
      { p: [0.31 * x, 0.28, 0.02], ru: 0.05, rv: 0.06, w: [lL, 1], c: DARK },
      { p: [0.31 * x, 0.2, 0.1], ru: 0.055, rv: 0.065, w: [lL, 0.5, lF, 0.5], c: DARK },
      { p: [0.31 * x, 0.09, -0.04], ru: 0.075, rv: 0.055, w: [lF, 1], c: STONE },
      { p: [0.31 * x, 0.05, -0.18], ru: 0.115, rv: 0.04, w: [lF, 1], c: DARK },
    ], { seg: 8 });
    B.ellipsoid([0.31 * x, 0.57, -0.27], [0.095, 0.095, 0.09], LIGHT, [lU, 0.5, lL, 0.5], { ws: 6, hs: 4 });
    B.ellipsoid([0.31 * x, 0.2, 0.13], [0.06, 0.07, 0.06], LIGHT, [lL, 0.5, lF, 0.5], { ws: 6, hs: 4 });
    for (const fx of [-0.09, 0, 0.09]) {
      const b0 = [(0.31 + fx) * x, 0.055, -0.19], k1 = [(0.31 + fx * 1.5) * x, 0.085, -0.34], e = [(0.31 + fx * 1.8) * x, 0.05, -0.45], tip = [(0.31 + fx * 1.9) * x, -0.07, -0.5];
      rod(B, [{ p: b0, r: 0.036, w: [lF, 1], c: STONE }, { p: k1, r: 0.04, w: [lF, 1], c: LIGHT }, { p: e, r: 0.03, w: [lF, 1], c: DARK }], 5);
      claw(B, e, tip, [e[0], -0.02, -0.3], 0.032, [lF, 1]);
    }
    claw(B, [0.31 * x, 0.1, 0.12], [0.31 * x, -0.03, 0.3], [0.31 * x, 0.0, 0.1], 0.03, [lF, 1]);
    /* a wing: an arm of three bones with a knuckle at each joint, five fingers, and skin stretched between them down
       to the hip: thin between the fingers, dark at its edge, hanging in a curve from tip to tip, and torn */
    const wA = 'w' + s + 'A', wB = 'w' + s + 'B', wC = 'w' + s + 'C', f1 = 'w' + s + '1', f2 = 'w' + s + '2', f3 = 'w' + s + '3';
    const Sh = [0.22 * x, 1.82, 0.2], El = [1.0 * x, 2.3, 0.24], Wr = [2.1 * x, 2.55, 0.22], T1 = [3.2 * x, 1.9, 0.22], T2 = [2.6 * x, 0.92, 0.24], T3 = [1.62 * x, 0.55, 0.26], Hp = [0.2 * x, 0.98, 0.3];
    rod(B, [{ p: Sh, r: 0.095, w: ['chest', 0.4, wA, 0.6], c: STONE }, { p: mid(Sh, El, 0.3), r: 0.08, w: [wA, 1], c: STONE }, { p: mid(Sh, El, 0.7), r: 0.055, w: [wA, 1], c: DARK }, { p: El, r: 0.06, w: [wA, 0.5, wB, 0.5], c: STONE }], 6);
    rod(B, [{ p: El, r: 0.06, w: [wA, 0.5, wB, 0.5], c: STONE }, { p: mid(El, Wr, 0.25), r: 0.058, w: [wB, 1], c: STONE }, { p: mid(El, Wr, 0.7), r: 0.042, w: [wB, 1], c: DARK }, { p: Wr, r: 0.05, w: [wB, 0.5, wC, 0.5], c: STONE }], 6);
    B.ellipsoid(El, [0.085, 0.085, 0.07], LIGHT, [wA, 0.5, wB, 0.5], { ws: 6, hs: 4 }); B.ellipsoid(Wr, [0.075, 0.075, 0.06], LIGHT, [wB, 0.5, wC, 0.5], { ws: 6, hs: 4 });
    claw(B, Wr, [Wr[0] + 0.14 * x, Wr[1] + 0.3, Wr[2] - 0.12], [Wr[0], Wr[1] + 0.3, Wr[2] - 0.4], 0.04, [wC, 1]);
    spike(B, El, [El[0] - 0.05 * x, El[1] + 0.22, El[2] + 0.05], 0.04, [wB, 1], DARK, HORN);
    /* the five fingers, the second and fourth carried between the three that have bones; each bows a little */
    const out = (a, b) => { const m = mid(a, b, 0.5); return m.map((v, i) => v + (v - Wr[i]) * 0.07); };
    const FING = [[T1, [f1, 1]], [out(T1, T2), [f1, 0.5, f2, 0.5]], [T2, [f2, 1]], [out(T2, T3), [f2, 0.5, f3, 0.5]], [T3, [f3, 1]]];
    const TS = [0, 0.28, 0.55, 0.8, 1], bow = (T, t, j) => { const p = mid(Wr, T, t), s2 = Math.sin(t * Math.PI) * 0.05; return [p[0] - s2 * x * (j < 2 ? 0.2 : 1), p[1] + s2 * (j < 2 ? 1 : 0.3), p[2]]; };
    const line = (T, w, j, c0, c1, short = 1) => TS.map((t) => ({ p: bow(T, t * short, j), w: t === 0 ? [wC, 1] : w, c: t > 0.75 ? c1 : c0 }));
    FING.forEach(([T, w], j) => { rod(B, TS.map((t, i) => ({ p: bow(T, t, j), r: 0.04 - 0.028 * t + (i === 2 ? 0.006 : 0), w: t === 0 ? [wC, 1] : w, c: i % 2 ? STONE : DARK })), 5); spike(B, T, mid(Wr, T, 1.05), 0.014, w, HORN, PALE); });
    if (burnt) { for (const j of [0, 2, 4]) veins.push(TS.slice(0, 4).map((t) => ({ p: bow(FING[j][0], t, j), r: 0.046 - 0.03 * t, w: t === 0 ? [wC, 1] : FING[j][1] }))); veins.push([{ p: El, r: 0.03, w: [wB, 1] }, { p: Wr, r: 0.05, w: [wB, 0.5, wC, 0.5] }]); }
    for (let j = 0; j < 4; j++) {
      /* between two fingers the skin hangs back toward the wrist; where it tore, it hangs back further, or is gone */
      const [Ta, wa] = FING[j], [Tb, wb] = FING[j + 1], torn = (x > 0 ? [0.5, 0.2, 0.3, 0.2] : [0.2, 0.3, 0.55, 0.2])[j], Tm = mid(Ta, Tb, 0.5, Wr, torn);
      const wm = [wa[0], 0.5, wb[0], 0.5], A = line(Ta, wa, j, SKIN, EDGE), M = line(Tm, wm, j, THIN, EDGE), C = line(Tb, wb, j + 1, SKIN, EDGE);
      const hole = x > 0 ? j === 2 : j === 0;
      web(B, A, M, hole ? (i) => i === 2 : null); web(B, M, C, hole ? (i) => i === 2 : null);
    }
    /* behind the last finger: down the forearm and the upper arm to the flank, a hole in it near the body on one side */
    { const E3 = mid(T3, Hp, 0.5, El, 0.3), A = line(T3, [f3, 1], 4, SKIN, EDGE);
      const Bl = TS.map((t) => ({ p: mid(El, E3, t), w: t === 0 ? [wB, 1] : [wB, 1 - t, f3, 0.4 * t, 'hips', 0.6 * t], c: t > 0.75 ? EDGE : THIN }));
      const Cl = TS.map((t) => ({ p: mid(Sh, Hp, t), w: ['chest', 1 - t, 'hips', t], c: t > 0.75 ? EDGE : SKIN }));
      web(B, A, Bl, x < 0 ? (i) => i === 3 : null); web(B, Bl, Cl, x > 0 ? (i) => i === 2 : null); }
  }
  /* built wrong: a third wing behind the right shoulder that never finished, an arm and three fingers and a rag of skin */
  { const w = ['wX', 1], S0 = [-0.16, 1.9, 0.24], E0 = [-0.42, 2.5, 0.44], F1 = [-0.2, 3.02, 0.62], F2 = [-0.86, 2.86, 0.66], F3 = [-0.9, 2.24, 0.56];
    rod(B, [{ p: S0, r: 0.07, w: ['chest', 0.5, 'wX', 0.5], c: DARK }, { p: mid(S0, E0, 0.6), r: 0.045, w, c: STONE }, { p: E0, r: 0.055, w, c: LIGHT }], 5);
    for (const F of [F1, F2, F3]) rod(B, [{ p: E0, r: 0.034, w, c: DARK }, { p: mid(E0, F, 0.5), r: 0.024, w, c: STONE }, { p: F, r: 0.008, w, c: HORN }], 5);
    const ln = (T, c) => [0, 0.5, 1].map((t) => ({ p: mid(E0, T, t), w, c: t > 0.7 ? EDGE : c }));
    web(B, ln(F1, SKIN), ln(mid(F1, F2, 0.5, E0, 0.45), THIN)); web(B, ln(mid(F1, F2, 0.5, E0, 0.45), THIN), ln(F2, SKIN)); web(B, ln(F2, SKIN), ln(mid(F2, F3, 0.5, E0, 0.6), THIN), (i) => i === 1); }
  /* cracks that are only cracks: dark, where the stone has started to go */
  for (const [pts, w] of [[[[0.425, 0.95, 0.02], [0.44, 0.86, -0.04], [0.425, 0.8, 0.0], [0.42, 0.72, -0.07]], ['lLU', 1]], [[[-0.64, 1.62, -0.1], [-0.66, 1.54, -0.14], [-0.65, 1.46, -0.1]], ['aRU', 1]], [[[0.1, 1.02, 0.36], [0.06, 0.98, 0.385], [0.09, 0.93, 0.37]], ['hips', 1]]]) rod(B, pts.map((p) => ({ p, r: 0.009, w, c: PIT })), 4);
  /* lichen where the rain sits: the shoulders, the crown, the haunches */
  for (const [p, r, w] of [[[0.36, 1.89, -0.04], [0.15, 0.03, 0.12], CH], [[-0.4, 1.9, -0.04], [0.13, 0.03, 0.1], CH], [[0.02, 2.265, -0.48], [0.1, 0.022, 0.09], H], [[0.3, 1.16, 0.2], [0.1, 0.05, 0.12], ['hips', 1]]]) B.ellipsoid(p, r, MOSS, w, { ws: 6, hs: 3 });
  const geo = B.geometry(); weather(geo);
  const skel = makeSkeleton(BONES), mesh = new THREE.SkinnedMesh(geo, bodyMaterial());
  mesh.add(skel.root); mesh.bind(new THREE.Skeleton(skel.list)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  /* the seams: where the stone did not close. A second skin on the same bones, drawn as light: the eyes, the cracks in
     the breast, the gaps between the ribs of the right flank, the roots of the wings, a line down the heavy arm, the
     throat behind the teeth and the tail's blade */
  const L = new Builder(BONES), lw = (p, h, w, yaw = 0) => L.box(p, h, 0xffffff, w, yaw);
  for (const sx of [1, -1]) { lw([0.1 * sx, 2.098, -0.706], [0.026, 0.016, 0.012], H); lw([0.2 * sx, 1.86, 0.3], [0.05, 0.08, 0.012], CH, 0.3 * sx); }
  [[0.035, 1.71, 0.05], [-0.04, 1.62, 0.055], [0.03, 1.5, 0.045], [-0.01, 1.41, 0.04]].forEach(([x, y, hy]) => lw([x, y, Math.min(trunkAt(y).front - 0.012, y > 1.56 ? -0.378 : 9)], [0.012, hy, 0.01], CH, 0));
  for (let i = 0; i < 4; i++) { const y = 1.655 - i * 0.066, T = trunkAt(y); lw([-(T.ru + 0.004), y, T.cz], [0.012, 0.013, 0.1 - i * 0.012], i > 1 ? ['spine', 0.6, 'chest', 0.4] : CH); }
  lw([-0.16, 1.93, 0.31], [0.045, 0.06, 0.012], CH); lw([-0.705, 1.02, -0.26], [0.01, 0.09, 0.014], ['aRL', 1]); lw([0, 0.445, 2.2], [0.012, 0.012, 0.12], ['t4', 1]); lw([0, 1.945, -0.58], [0.035, 0.008, 0.1], J);
  if (burnt) { for (const v of veins) rod(L, v.map((q) => ({ ...q, r: q.r * 1.15, c: 0xffffff })), 4); for (let i = 0; i < 9; i++) { const y = 1.0 + i * 0.092; lw([0, y + 0.045, trunkAt(y + 0.045).back + 0.03], [0.02, 0.022, 0.014], boneAt(y)); } for (const sx of [1, -1]) lw([0.1 * sx, 2.098, -0.71], [0.036, 0.022, 0.014], H); }
  const lm = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const seams = new THREE.SkinnedMesh(L.geometry(), lm); seams.bind(mesh.skeleton, mesh.bindMatrix); seams.frustumCulled = false;
  const root = new THREE.Group(); root.add(mesh); root.add(seams); root.rotation.order = 'YXZ';
  if (burnt) root.scale.setScalar(1.12);
  return { root, mesh, seams, bones: skel.bones, list: skel.list, glow: burnt ? EMBER : SEAM, tone: burnt ? [0.13, 0.115, 0.12] : null };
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
  stagger: { hipY: -0.4, hipP: -0.8, spine: -0.2, neck: -0.2, head: -0.45, jaw: -0.35, armU: 1.15, armL: 0.1, armOut: 0.5, thigh: 0.9, shin: -1.6, foot: 0.7, tailP: 0.4, tailS: -0.5, open: 0.4, flap: -0.5, fwd: 0.35 },
  dead: { hipY: -0.64, hipP: -1.3, spine: -0.1, neck: -0.1, head: -0.2, jaw: -0.5, armU: 0.9, armL: 0.6, armOut: 0.9, thigh: 0.1, shin: -0.3, foot: -0.2, tailP: 1.25, tailS: 0.6, open: 0.62, flap: -0.12, fwd: 0.15 },
};
const KEYS = Object.keys(REST);
/* What it must not stand in (Session 3679; Michael, 26 Dec 2026: "the first one I fought was partially inside of a
   wall"). Until then only the middle of it was held off a wall, and it is two metres from that to its horns, two and a
   half to the end of its tail and more than four to a wing's. `walled`: whether a place is inside a wall as a body at
   `feet` meets one: rock or a solid that stands more than a metre over its feet (a stair's next tread, a drum and its own seat are none). */
function walled(Z, x, y, z, feet) {
  const g = Z.ground(x, z); if (g > y && g > feet + 1) return true;
  const a = Z.grid.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)); if (!a) return false;
  for (const it of a) {
    if (it.dead || it.cam || y < it.y0 || y > it.y1 || it.y1 < feet + 1) continue; const dx = x - it.x, dz = z - it.z;
    if (it.t === 2) { if (insidePrism(it, x, z)) return true; } else if (it.t === 0) { if (dx * dx + dz * dz < it.r * it.r) return true; }
    else if (Math.abs(dx * it.c - dz * it.s) < it.hx && Math.abs(dx * it.s + dz * it.c) < it.hz) return true;
  }
  return false;
}
/* how far one may go from a place along a line before that, `max` at the most */
function roomTo(Z, x, y, z, dx, dz, max, feet) { for (let t = 0.2; t < max; t += 0.2) if (walled(Z, x + dx * t, y, z + dz * t, feet)) return t - 0.2; return max; }
/* the parts of it that are held out of a wall, each a bone, a place off it and how thick it is there. Wings and tail
   are not among them: they are drawn in where there is no room (`GargAnim`), and may brush */
const HELD = [['head', 0, 0.05, -0.3, 0.26], ['chest', 0, 0.1, 0, 0.4], ['hips', 0, 0, 0, 0.3], ['aLH', 0, -0.16, -0.26, 0.26], ['aRH', 0, -0.16, -0.26, 0.26], ['aLL', 0, 0, 0, 0.16], ['aRL', 0, 0, 0, 0.16], ['lLF', 0, -0.1, -0.25, 0.16], ['lRF', 0, -0.1, -0.25, 0.16], ['lLL', 0, 0, 0, 0.18], ['lRL', 0, 0, 0, 0.18]];
/* it is stood off a wall by as much as any of those is in it, along the way the wall faces, so that it slides beside one and does not stick */
function standOff(f) {
  const Z = Zones[f.zone], p = f.pos, B = f.rig.bones, at = f.posed; if (!at) return; let ox = 0, oz = 0;
  for (let k = 0; k < 2; k++) for (const [n, bx, by, bz, r] of HELD) {
    _a.set(bx, by, bz).applyMatrix4(B[n].matrixWorld); const y = _a.y - at.y + p.y, x = _a.x - at.x, z = _a.z - at.z, l = Math.hypot(x, z) || 1e-4, dx = x / l, dz = z / l, need = l + r;
    let t = 0; while (t < need && !walled(Z, p.x + ox + dx * t, y, p.z + oz + dz * t, p.y)) t += 0.08; if (t >= need || t === 0) continue;
    const hx = p.x + ox + dx * t, hz = p.z + oz + dz * t; let nx = 0, nz = 0;
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, c = Math.cos(a), s = Math.sin(a); if (!walled(Z, hx + c * 0.3, y, hz + s * 0.3, p.y)) { nx += c; nz += s; } }
    const m = Math.hypot(nx, nz); if (m < 0.2) { nx = -dx; nz = -dz; } else { nx /= m; nz /= m; }
    const u = Math.max(0, -(dx * nx + dz * nz)) * (need - t) + 0.02; ox += nx * u; oz += nz * u;
  }
  if (ox || oz) { const l = Math.hypot(ox, oz), k = Math.min(1, 1.2 / l); if (!walled(Z, p.x + ox * k, p.y + 1.1, p.z + oz * k, p.y)) { p.x += ox * k; p.z += oz * k; } }
}

export class GargAnim {
  constructor(rig, f, r = Math.random) {
    this.rig = rig; this.b = rig.bones; this.root = rig.root; this.f = f; this.t = r() * 9; this.wing = r() * TAU; this.beat = 0;
    this.p = { ...REST, ...POSE.crouch }; this.q = { ...this.p }; this.fl = 0; this.flv = 0; this.bank = 0; this.lastYaw = null; this.stone = 1; this.lit = 0; this.tumble = 0; this.room = { L: 1, R: 1, tail: 0, side: 1, to: 1, set: false }; this.up = { L: 0, R: 0, head: 0 }; this.lean = 0; this.tilt = 0;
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
    else if (st === 'tofire') { P = POSE.fly; beat = 9; amp = 0.55; k = 6; over = { hipP: -0.8 }; }
    else if (st === 'drink') {
      /* its back to you, its hands on the basket's rim and its head down in the flames, the wings drawing in and out as it swallows */
      const u = smooth(0, 0.35, g.st), b2 = Math.sin(g.st * 9); k = 9; over = { hipY: -0.12, hipP: -0.42, spine: -0.1, chest: 0.1, neck: 0.55 - 0.1 * b2, head: 0.25, jaw: -0.75 * u, armU: 1.55, armL: 0.35, armOut: 0.35, thigh: 0.65, shin: -0.9, foot: 0.3, tailP: 0.1 + 0.15 * b2, open: 0.55 + 0.12 * b2, flap: 0.45 };
    } else if (st === 'breathe' && a) {
      const d = a.def, t = a.t, wind = smooth(0, d.hit[0] * 0.8, t), go = smooth(d.hit[0] - 0.1, d.hit[0] + 0.08, t), back = smooth(d.hit[1], d.dur, t);
      k = 13; over = { hipY: -0.2 - 0.15 * go * (1 - back), hipP: -0.34 + 0.4 * wind * (1 - go) - 0.35 * go * (1 - back), chest: 0.25 * wind * (1 - go) - 0.1 * go, neck: 0.25 + 0.35 * wind * (1 - go) + 0.1 * go * (1 - back), head: 0.12 + 0.35 * wind * (1 - go) + 0.1 * go * (1 - back), jaw: (-0.15 * wind - 0.75 * go) * (1 - back), armU: 0.3 + 0.7 * go * (1 - back), armOut: 0.5, open: 0.35 + 0.65 * wind * (1 - back), fwd: -0.5 * wind * (1 - back), flap: 0.5 };
    } else if (st === 'dive') {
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
    this.root.position.set(s.x, s.y + (this.tumble ? 0.9 * sat(this.tumble) : 0), s.z); this.lie(st, s, s.yaw + yawOff, dt);
    this.root.rotation.set(q.pitch + this.tumble + this.lean, s.yaw + yawOff, this.bank + this.tilt); const up = this.up;
    const breathe = Math.sin(T * 1.4) * 0.015 * (1 - this.stone);
    b.hips.position.y = this.hipY + q.hipY + breathe - this.fl * 0.05; b.hips.rotation.set(q.hipP - this.fl * 0.15, q.twist, 0);
    b.spine.rotation.set(q.spine, -q.twist * 0.4, 0); b.chest.rotation.set(q.chest - this.fl * 0.2, -q.twist * 0.4, 0);
    /* it watches its mark when it is not stone */
    let look = 0; if (s.look && this.stone < 0.5 && st !== 'dead') look = clamp(angDelta(s.yaw + yawOff, Math.atan2(-(s.look.x - s.x), -(s.look.z - s.z))), -0.8, 0.8);
    this.look = damp(this.look || 0, look, 6, dt);
    b.neck.rotation.set(q.neck + up.head, this.look * 0.5, 0); b.head.rotation.set(q.head, this.look * 0.5, 0); b.jaw.rotation.set(q.jaw - 0.2, 0, 0) /* it hangs open a little, always */;
    /* a wing and the tail are drawn in where a wall leaves no room for them: at once, and let out again slowly */
    const rm = this.room; this.makeRoom(rm, s, s.yaw + yawOff, q, dt);
    const sw = (1 - rm.tail) * q.tailS + rm.tail * rm.side * 2.6 + Math.sin(T * 1.1) * 0.12 * (1 - this.stone);
    b.t1.rotation.set(q.tailP, sw * 0.3, 0); b.t2.rotation.set(q.tailC, sw * 0.3, 0); b.t3.rotation.set(q.tailC, sw * 0.25, 0); b.t4.rotation.set(q.tailC, sw * 0.25, 0);
    for (const [n, x] of [['L', 1], ['R', -1]]) {
      const fold = 1 - Math.min(q.open, rm[n]);
      b['a' + n + 'U'].rotation.set(q.armU + up[n], 0, x * q.armOut); b['a' + n + 'L'].rotation.set(q.armL, 0, 0);
      b['l' + n + 'U'].rotation.set(q.thigh, 0, x * 0.12 * sat(q.thigh)); b['l' + n + 'L'].rotation.set(q.shin, 0, 0); b['l' + n + 'F'].rotation.set(q.foot, 0, 0);
      /* shut, the arm of the wing stands up behind the shoulder, the forearm hangs from it, and the fingers lie
         together and trail; open, it beats about the body's length */
      b['w' + n + 'A'].rotation.set(0, x * ((-flap + q.fwd) * (0.35 + 0.65 * rm[n]) - fold * 0.35), x * fold * 0.72);
      b['w' + n + 'B'].rotation.set(0, x * -flap * 0.45, -x * fold * 2.0);
      b['w' + n + 'C'].rotation.set(0, 0, -x * fold * 0.25);
      b['w' + n + '1'].rotation.set(-fold * 0.5, 0, x * (fold * 0.62 + q.fan)); b['w' + n + '2'].rotation.set(-fold * 0.6, 0, x * (fold * 1.3 + q.fan * 0.5)); b['w' + n + '3'].rotation.set(-fold * 0.7, 0, x * fold * 1.75);
    }
    /* the wing that never finished does not keep time with the others */
    const fold = 1 - q.open; b.wX.rotation.set(-fold * 0.3 + Math.sin(T * 9.3) * 0.05 * (1 - this.stone), Math.sin(T * 5.1) * 0.12 * (1 - this.stone) + flap * 0.3, -fold * 0.4 + Math.sin(T * 13) * 0.04 * (1 - this.stone));
    /* stone is grey and dead; awake, the body darkens a little and the seams are lit, and lit harder under half */
    const u = this.rig.mesh.material.userData, tn = 1 - 0.16 * (1 - this.stone) + 0.14 * this.stone, pulse = 0.85 + 0.15 * Math.sin(T * (g.phase2 ? 7 : 3));
    const tone = this.rig.tone; if (tone) u.tint.value.setRGB(tn * tone[0], tn * tone[1], tn * tone[2]); else u.tint.value.setRGB(tn * 0.97, tn, tn * 1.04);
    const lk = this.lit * pulse * (g.phase2 ? 1.9 : 1) * (f.mode === 'stagger' ? 0.4 : 1) * (1 + (this.fed = damp(this.fed || 0, (g.full || 0) + (a && a.def === MOVES.wrench ? 1 : 0), 5, dt)) * 1.2), SM = this.rig.glow; this.rig.seams.material.color.setRGB(SM[0] * lk, SM[1] * lk, SM[2] * lk); this.rig.seams.visible = lk > 0.02;
    this.root.updateMatrixWorld(true); if (f.rig) (f.posed || (f.posed = new V3())).copy(this.root.position);
  }
  /* On a stair it lies along it: wholly when it is down or its footing is gone, a little when it stands. And whatever its
     pose, a hand or a jaw that has gone through the floor is brought up onto it: fallen, its arms went a metre into it (Session 3679) */
  lie(st, s, yaw, dt) {
    const f = this.f, Z = f.zone && Zones[f.zone], up = this.up; let lean = 0, tilt = 0;
    if (Z && f.grounded && (st === 'ground' || st === 'dead')) {
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw), at = (x, z) => { const g = Z.groundAt(s.x + x, s.z + z, s.y + 0.9); return Math.abs(g - s.y) > 1 ? s.y : g; }, k = st === 'dead' || f.mode === 'stagger' || G.t < f.gg.spentT ? 1 : 0.4;
      lean = Math.atan((at(fx * 0.9, fz * 0.9) - at(-fx * 0.9, -fz * 0.9)) / 1.8) * k; tilt = Math.atan((at(-fz * 0.7, fx * 0.7) - at(fz * 0.7, -fx * 0.7)) / 1.4) * k;
      for (const [n, bone, y, z, m] of [['L', 'aLH', -0.2, -0.24, 1.6], ['R', 'aRH', -0.2, -0.24, 1.6], ['head', 'head', -0.12, -0.42, 0.9]]) {
        _a.set(0, y, z).applyMatrix4(this.b[bone].matrixWorld); const d = Z.groundAt(_a.x, _a.z, s.y + 0.9), in_ = (d > s.y + 1 ? s.y : d) - _a.y; up[n] = clamp(up[n] + clamp(in_, -0.12, 0.35) * 14 * dt, 0, m);
      }
    } else for (const n in up) up[n] = damp(up[n], 0, 8, dt);
    this.lean = damp(this.lean, lean, 10, dt); this.tilt = damp(this.tilt, tilt, 10, dt);
  }
  /* how open each wing may be, 0.1 to 1, and how far the tail is curled in, 0 to 1, and to which side (`f.room`: told, for a carving; world/gatekeepers.js) */
  makeRoom(rm, s, yaw, q, dt) {
    const f = this.f, Z = f.zone && Zones[f.zone]; let L = 1, R = 1, tail = f.room || 0;
    if (Z) {
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx, y = s.y + 1.9, sw = clamp(q.fwd - q.flap, -0.9, 0.9), c = Math.cos(sw), n = Math.sin(sw), far = 4.4;
      const wing = (sd) => { const ax = s.x + rx * sd * 0.2, az = s.z + rz * sd * 0.2; let m = far; for (const h of [0, 0.35, -0.35]) { const u = Math.cos(h) * c - Math.sin(h) * n, v = Math.sin(h) * c + Math.cos(h) * n; m = Math.min(m, roomTo(Z, ax, y, az, rx * sd * u + fx * v, rz * sd * u + fz * v, far, s.y)); } return clamp((m - 1.0) / 3.0, 0.1, 1); };
      L = wing(1); R = wing(-1);   /* (its left bones are on +x) */
      const back = Math.min(roomTo(Z, s.x, s.y + 0.6, s.z, -fx, -fz, 2.8, s.y), roomTo(Z, s.x, s.y + 1.6, s.z, -fx, -fz, 2.8, s.y)); tail = clamp((2.7 - back) / 1.0, 0, 1);
      if (tail > 0.05) { const to = roomTo(Z, s.x, s.y + 0.6, s.z, rx - fx * 0.6, rz - fz * 0.6, 2.4, s.y) - roomTo(Z, s.x, s.y + 0.6, s.z, -rx - fx * 0.6, -rz - fz * 0.6, 2.4, s.y); if (rm.tail < 0.05) rm.side = rm.to = to >= 0 ? 1 : -1; else if (Math.abs(to) > 0.5) rm.to = Math.sign(to); rm.side = damp(rm.side, rm.to, 14, dt); }
    }
    if (!rm.set) { rm.set = true; rm.L = L; rm.R = R; rm.tail = tail; return; }
    rm.L = damp(rm.L, L, L < rm.L ? 22 : 3, dt); rm.R = damp(rm.R, R, R < rm.R ? 22 : 3, dt); rm.tail = damp(rm.tail, tail, tail > rm.tail ? 16 : 3, dt);
  }
}

// ---- the court: a paved floor on the hilltop; the six gods on plinths in a bow at its north side, and a seventh plinth
// with them that is bare (docs/lore_canon.md, 4.1 and 4.2: six have a statue and an icon each, and the Guest has neither);
// behind them the court's north gate, an arch with one shoulder broken, and the gargoyle on the other shoulder of
// it, where a builder sets a grotesque: a carving of the building, and never one of the gods (Michael, 23 Dec
// 2026: "these statues I think are meant to represent the gods of this world ... the only vacant pedestal for the gods
// should be the watcher"; Session 3424). Two broken pillars to perch on with a fallen drum beside each, and a row of
// columns behind. Made for the jump-in, shown only while the gargoyle is
const GREYS = [0x8e887a, 0x979081, 0x857f71, 0x9d9686, 0x7f7a6d];
/* the seven places, west to east, and which god each is (`god`'s kinds): the Sea, the Sky, the Beasts; in the middle
   the place that was made for a statue and has none, a head higher than the rest; then the Weaver, whose loom stands
   on the side of the empty place, the Stone and the Hearth. The middle five stand where the court's five plinths stood
   in Session 3410 and the middle one is as tall as it was, so what there is to shelter behind, and to shoot over, is
   where it was (a Weaver two metres tall in the middle stopped an archer's arrows: the first try of this session).
   The two at the ends are turned less than the bow would have them, so that neither stares at a pillar */
const PLACES = [[-11.8, -1.4, 0.35, 0], [-8.4, -3.6, 0.5, 1], [-4.3, -5.6, 0.22, 2], [0, -6, 0, 6], [4.3, -5.6, -0.22, 3], [8.4, -3.6, -0.5, 4], [11.8, -1.4, -0.35, 5]];
const PILLARS = [[-9.2, 2.2], [9.2, 1.2]];
/* the shrine the court was (Session 3454; Michael, 23 Dec 2026: "more like a ruined shrine ... formerly covered with a
   roof, and greek columns spanning the perimeter? Some broken, some still somewhat intact?"). `STEP`: the stepped base
   on every side, each riser one a walk takes (a solid under 0.35 m over the feet is stepped over: world/collide.js; the
   court's old steps rose 0.42 and had to be jumped), as many as reach the hill on its steepest side. `COL`: the line the
   columns stand on, a column's height with its capital, and the top of the stone it carried */
const STEP = { rise: 0.27, tread: 0.46, n: 20 };
const COL = { at: 13.1, h: 4.3, top: 5.25 };
/* the colonnade, eight a side, round from the south-west corner: [x, z, how tall it stands]. `W` is whole; less is
   where it broke; under half a metre is a stump whose drums lie near (`FALLEN`). The two that would stand in the north
   gate's place were never there */
const W = COL.h, CA = [-13.1, -9.357, -5.614, -1.871, 1.871, 5.614, 9.357, 13.1];
const COLS = [
  [CA[0], 13.1, W], [CA[1], 13.1, W], [CA[2], 13.1, W], [CA[3], 13.1, 2.4], [CA[4], 13.1, 0.35], [CA[5], 13.1, 1.2], [CA[6], 13.1, W], [CA[7], 13.1, W],
  [13.1, CA[6], W], [13.1, CA[5], 0.3], [13.1, CA[4], 3.0], [13.1, CA[3], 0.24], [13.1, CA[2], W], [13.1, CA[1], 1.8],
  [CA[7], -13.1, W], [CA[6], -13.1, W], [CA[5], -13.1, W], [CA[2], -13.1, 3.4], [CA[1], -13.1, 0.3], [CA[0], -13.1, 2.0],
  [-13.1, CA[1], W], [-13.1, CA[2], 0.9], [-13.1, CA[3], 0.24], [-13.1, CA[4], 2.8], [-13.1, CA[5], W], [-13.1, CA[6], W],
];
/* the runs of stone still across them, each [from, to, its two ends]: an end is 1 where the run stops in the open or
   owns a corner, and -1 where it butts against the run that does */
const RUNS = [
  [[CA[0], 13.1], [CA[2], 13.1], 1, 1], [[-13.1, CA[5]], [-13.1, 13.1], 1, -1],
  [[CA[6], 13.1], [CA[7], 13.1], 1, 1], [[13.1, CA[6]], [13.1, 13.1], 1, -1],
  [[CA[5], -13.1], [CA[7], -13.1], 1, 1],
];
/* drums lying where their columns fell: [x, z, yaw], and whether on the steps outside */
const FALLEN = [
  [2.9, 14.75, 0.25, 1], [3.7, 16.5, -0.5, 1], [2.8, 18.3, 0.9, 1],
  [11.3, 5.9, 1.45, 0], [9.9, 6.5, 1.75, 0], [8.4, 5.8, 1.2, 0],
  [-9.5, -14.75, 0.4, 1], [-10.4, -16.0, -0.3, 1],
  [-11.2, -5.2, 1.3, 0],
];
/* roof stone on the floor: [x, z, half length, half height, half depth, yaw] */
const ROOF = [[6.3, 10.3, 1.25, 0.26, 0.42, 0.5], [-6.6, -9.9, 1.1, 0.25, 0.4, -0.3], [10.7, -9.8, 0.9, 0.24, 0.4, 1.1], [-10.6, 9.6, 0.8, 0.22, 0.5, 0.2], [5.4, -10.9, 0.7, 0.2, 0.36, -0.7]];
/* and what each place says to one who reads it (his template, 23 Dec 2026: "A statue of x, god of y", and of the bare
   one "there is no statue here, and the etching/plaque/whatever has been defaced"). The names and what each is god of
   are docs/lore_canon.md section 4.1's, word for word, by `god`'s kinds */
export const PLAQUES = {
  0: 'A statue of An Mhuir, the Sea, god of tides, ships and whales.',
  1: 'A statue of An Spéir, the Sky, god of weather, day and night.',
  2: 'A statue of Na Beithígh, the Beasts, god of creatures.',
  3: 'A statue of An Fíodóir, the Weaver, god of the binding.',
  4: 'A statue of An Chloch, the Stone, god of terrain, the old gates and the anchor.',
  5: 'A statue of An Teallach, the Hearth, god of towns, roads and names.',
  6: 'There is no statue here. The plaque has been defaced.',
};
/* the north gate: its line, the height its arch springs from, the arch's two radii and half the wall's thickness; and
   where the gargoyle sits on its west shoulder, from the middle plinth (its `home`, which is still the middle of the fight) */
const ARCH = { z: -12.2, spring: 2.76, ri: 1.5, ro: 1.95, hz: 0.55, top: 4.98 };
const SEAT = { x: -1.95, z: ARCH.z + 6, y: ARCH.top };
let court = null;
/* a block of any six flat faces, by its eight corners in a box's order; each face turned outward */
function hexa(M, v) {
  const c = [0, 1, 2].map((k) => v.reduce((s, p) => s + p[k], 0) / 8);
  for (const [a, b, d, e] of [[1, 0, 3, 2], [4, 5, 6, 7], [0, 4, 7, 3], [5, 1, 2, 6], [3, 7, 6, 2], [0, 1, 5, 4]]) {
    const A = v[a], Bq = v[b], D = v[e], ux = Bq[0] - A[0], uy = Bq[1] - A[1], uz = Bq[2] - A[2], wx = D[0] - A[0], wy = D[1] - A[1], wz = D[2] - A[2];
    const out = (uy * wz - uz * wy) * ((A[0] + v[d][0]) / 2 - c[0]) + (uz * wx - ux * wz) * ((A[1] + v[d][1]) / 2 - c[1]) + (ux * wy - uy * wx) * ((A[2] + v[d][2]) / 2 - c[2]);
    if (out >= 0) M.quad(v[a], v[b], v[d], v[e]); else M.quad(v[a], v[e], v[d], v[b]);
  }
}
/* a flat-faced piece of a statue (the dial's pointer): faces by their corners, each turned outward and shaded flat */
function facet(B, faces, col, w) {
  const all = faces.flat(), c = [0, 1, 2].map((k) => all.reduce((s, p) => s + p[k], 0) / all.length);
  for (const f of faces) {
    const m = [0, 1, 2].map((k) => f.reduce((s, p) => s + p[k], 0) / f.length), u = [0, 1, 2].map((k) => f[1][k] - f[0][k]), v = [0, 1, 2].map((k) => f[2][k] - f[0][k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], flip = n[0] * (m[0] - c[0]) + n[1] * (m[1] - c[1]) + n[2] * (m[2] - c[2]) < 0;
    const i = f.map((p) => B.vert(p[0], p[1], p[2], col, w));
    for (let k = 1; k < i.length - 1; k++) if (flip) B.ind.push(i[0], i[k + 1], i[k]); else B.ind.push(i[0], i[k], i[k + 1]);
  }
}
/* a squared block of a statue, its faces flat: by its centre, its half sizes and its turn */
function block(B, c, h, col, w, yaw = 0) {
  const cs = Math.cos(yaw), sn = Math.sin(yaw), v = []; for (let k = 0; k < 8; k++) { const x = (k & 1 ? 1 : -1) * h[0], y = (k & 2 ? 1 : -1) * h[1], z = (k & 4 ? 1 : -1) * h[2]; v.push([c[0] + x * cs + z * sn, c[1] + y, c[2] - x * sn + z * cs]); }
  facet(B, [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]].map((f) => f.map((i) => v[i])), col, w);
}
/* the court's gods, each a carving of its own, about two metres, and each told from the others by the one thing it
   holds or stands with: the Sea a hull in both arms; the Sky a sundial, and rays about the head; the Beasts
   a wolf under her hand; the Weaver a loom and its shuttle; the Stone a gate, which he holds up; the Hearth a lamp. The
   seventh is the plinth and no more: a socket cut in its top to take a statue's foot, and the boss that each of the
   others carries on its face hacked away. Nothing is written on any of them. `ph`, `pw`: the plinth's height and half
   its breadth, for the boss on its face */
function god(B, x, y, z, yaw, kind, ph, pw) {
  const c = Math.cos(yaw), s = Math.sin(yaw), w = ['b', 1], up = { u: [1, 0, 0], v: [0, 0, 1], seg: 10 };
  const R = (p, r, col, r2) => ({ p, r, r2, w, c: col });
  const xf = (px, py, pz) => [x + px * c + pz * s, y + py, z - px * s + pz * c]; B.xf = xf;
  const shift = (ox, oz, k = 1) => { B.xf = (px, py, pz) => xf(ox + px * k, py * k, oz + pz * k); };
  const E = (p, r, col, ws = 7, hs = 5) => B.ellipsoid(p, r, col, w, { ws, hs });
  /* a robe in folds from the plinth to the shoulders */
  const robe = (k = 1) => {
    B.tube([[0, 0.4, 0.34, DARK], [0.5, 0.32, 0.27, STONE], [1.05, 0.25, 0.2, STONE], [1.42, 0.31, 0.2, LIGHT], [1.6, 0.3, 0.19, STONE], [1.7, 0.14, 0.13, DARK]].map(([py, ru, rv, col], i) => ({ p: [0, py, i > 2 ? -0.02 : 0], ru: ru * k, rv: rv * k, w, c: col })), up);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.3, cx = Math.cos(a) * k, sz = Math.sin(a) * k; rod(B, [R([cx * 0.4, 0, sz * 0.34], 0.05, STONE), R([cx * 0.31, 0.55, sz * 0.26], 0.04, LIGHT), R([cx * 0.25, 1.05, sz * 0.2], 0.02, STONE)], 4); }
    B.tube([{ p: [0, 1.02, 0], ru: 0.27 * k, rv: 0.22 * k, w, c: LIGHT }, { p: [0, 1.09, 0], ru: 0.265 * k, rv: 0.215 * k, w, c: DARK }], up);
  };
  /* a head and a face: a brow, a nose, two pits of eyes, a mouth */
  const head = (hy = 1.89, hz = -0.05) => {
    rod(B, [R([0, 1.64, -0.03], 0.08, STONE), R([0, 1.8, hz + 0.01], 0.065, LIGHT)], 6);
    E([0, hy, hz], [0.125, 0.155, 0.14], LIGHT, 9, 7);
    B.box([0, hy + 0.04, hz - 0.122], [0.085, 0.015, 0.022], STONE, w); B.box([0, hy - 0.015, hz - 0.14], [0.02, 0.045, 0.024], LIGHT, w); B.box([0, hy - 0.085, hz - 0.122], [0.04, 0.007, 0.012], DARK, w);
    for (const sx of [1, -1]) E([0.05 * sx, hy + 0.012, hz - 0.122], [0.024, 0.014, 0.014], PIT, 5, 3);
  };
  const hair = (hy = 1.89, hz = -0.05, long = 0) => { E([0, hy + 0.035, hz + 0.04], [0.14, 0.15, 0.15], DARK, 9, 6); if (long) rod(B, [R([0, hy - 0.02, hz + 0.13], 0.11, DARK), R([0, hy - 0.2, hz + 0.16], 0.12, STONE), R([0, hy - 0.2 - long, hz + 0.14], 0.07, DARK)], 7); };
  /* a hood, cut back in front so that the face shows under it */
  const hood = () => B.tube([{ p: [0, 1.62, 0.0], ru: 0.23, rv: 0.2, rvF: 0.13, w, c: STONE }, { p: [0, 1.84, -0.03], ru: 0.19, rv: 0.2, rvF: 0.09, w, c: LIGHT }, { p: [0, 2.0, -0.04], ru: 0.165, rv: 0.19, rvF: 0.1, w, c: STONE }, { p: [0, 2.09, -0.04], ru: 0.05, rv: 0.07, w, c: STONE }], up);
  const arm = (pts, r0 = 0.095) => { rod(B, pts.map((p, i) => R(p, r0 - i * 0.014, i % 2 ? LIGHT : STONE)), 6); E(pts[pts.length - 1], [0.058, 0.062, 0.058], LIGHT, 6, 4); };
  if (kind === 0) {
    /* the Sea: bearded, the hem of the robe cut in waves, and a ship's hull held in both arms, stem and stern standing up */
    robe(); head(); hair(1.89, -0.05, 0.25); E([0, 1.75, -0.16], [0.085, 0.12, 0.06], STONE, 7, 5);
    for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; E([Math.cos(a) * 0.41, 0.1 + (i % 2) * 0.05, Math.sin(a) * 0.35], [0.1, 0.1, 0.06], i % 2 ? LIGHT : STONE, 6, 4); }
    const hy = 1.17, hz = -0.37;
    B.tube([[-0.68, 0.36, 0.02, 0.02], [-0.58, 0.17, 0.07, 0.05], [-0.34, 0.02, 0.15, 0.14], [0, -0.02, 0.17, 0.17], [0.34, 0.02, 0.15, 0.14], [0.58, 0.17, 0.07, 0.05], [0.68, 0.36, 0.02, 0.02]].map(([px, dy, ru, rv], i) => ({ p: [px, hy + dy, hz], ru, rv, w, c: i % 2 ? STONE : LIGHT })), { u: [0, 1, 0], v: [0, 0, 1], seg: 8 });
    E([0, hy + 0.15, hz], [0.44, 0.035, 0.12], PIT, 9, 4);
    for (const px of [-0.26, 0, 0.26]) B.box([px, hy + 0.165, hz], [0.025, 0.022, 0.135], LIGHT, w);
    rod(B, [R([-0.58, hy + 0.1, hz], 0.022, DARK), R([0, hy - 0.2, hz], 0.03, DARK), R([0.58, hy + 0.1, hz], 0.022, DARK)], 4);
    for (const sx of [1, -1]) {
      rod(B, [R([0.62 * sx, hy + 0.28, hz], 0.04, STONE), R([0.7 * sx, hy + 0.5, hz], 0.035, LIGHT), R([0.66 * sx, hy + 0.68, hz], 0.03, STONE)], 5); E([0.63 * sx, hy + 0.72, hz], [0.055, 0.05, 0.045], LIGHT, 6, 4);
      rod(B, [R([-0.5, hy + 0.06, hz - 0.15 * sx], 0.014, DARK), R([0, hy + 0.0, hz - 0.185 * sx], 0.016, DARK), R([0.5, hy + 0.06, hz - 0.15 * sx], 0.014, DARK)], 4); /* a strake */
      arm([[0.3 * sx, 1.56, -0.02], [0.4 * sx, 1.24, -0.14], [0.3 * sx, 1.0, -0.36]]);
    }
  } else if (kind === 1) {
    /* the Sky: rays stand round the head, and both hands hold the sundial up, tilted to the light */
    robe(); head(1.9, -0.03); hair(1.9, -0.03);
    for (let i = 0; i < 9; i++) { const a = (-0.04 + (i / 8) * 1.08) * Math.PI; spike(B, [Math.cos(a) * 0.12, 1.97 + Math.sin(a) * 0.1, 0.03], [Math.cos(a) * 0.36, 1.97 + Math.sin(a) * 0.36, 0.07], 0.03, w, STONE, LIGHT); }
    arm([[-0.3, 1.56, -0.02], [-0.42, 1.3, -0.14], [-0.3, 1.2, -0.36]]); arm([[0.3, 1.56, -0.02], [0.42, 1.3, -0.14], [0.3, 1.2, -0.36]]);
    const D = [0.02, 1.3, -0.4], t = 0.87, n = [0, Math.cos(t), -Math.sin(t)], v = [0, Math.sin(t), Math.cos(t)], at = (a, b, e) => [D[0] + a, D[1] + n[1] * e + v[1] * b, D[2] + n[2] * e + v[2] * b];
    B.tube([{ p: at(0, 0, -0.03), ru: 0.31, rv: 0.31, w, c: STONE }, { p: at(0, 0, 0.02), ru: 0.31, rv: 0.31, w, c: LIGHT, capC: PALE }], { u: [1, 0, 0], v, seg: 16 });
    B.tube([{ p: at(0, 0, 0.02), ru: 0.31, rv: 0.31, w, c: LIGHT }, { p: at(0, 0, 0.045), ru: 0.29, rv: 0.29, w, c: STONE }, { p: at(0, 0, 0.02), ru: 0.26, rv: 0.26, w, c: PALE }], { u: [1, 0, 0], v, seg: 16, cap: false }); /* a rim */
    for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 3.6; rod(B, [R(at(Math.sin(a) * 0.05, Math.cos(a) * 0.05, 0.026), 0.008, DARK), R(at(Math.sin(a) * 0.25, Math.cos(a) * 0.25, 0.026), 0.008, DARK)], 4); }
    { const hx = 0.016, P0 = at(0, -0.04, 0.02), P1 = at(0, 0.27, 0.02), P2 = at(0, 0.27, 0.27), L = (p) => [p[0] - hx, p[1], p[2]], Rr = (p) => [p[0] + hx, p[1], p[2]];
      facet(B, [[L(P0), L(P1), L(P2)], [Rr(P0), Rr(P1), Rr(P2)], [L(P0), Rr(P0), Rr(P2), L(P2)], [L(P1), Rr(P1), Rr(P2), L(P2)]], DARK, w); }
  } else if (kind === 2) {
    /* the Beasts: a woman, her hair in a braid over one shoulder, and a wolf sitting against her with her hand on its head */
    shift(0.21, 0.02, 0.97); robe(0.95); head(); hair();
    rod(B, [R([0.1, 1.86, 0.06], 0.06, DARK), R([0.2, 1.62, -0.08], 0.055, STONE), R([0.17, 1.36, -0.2], 0.05, DARK), R([0.15, 1.14, -0.21], 0.03, STONE)], 5);
    arm([[-0.28, 1.56, -0.02], [-0.46, 1.36, -0.14], [-0.64, 1.27, -0.36]]); arm([[0.28, 1.56, -0.02], [0.36, 1.2, -0.06], [0.33, 0.9, -0.1]]);
    shift(-0.42, -0.1, 0.7);
    B.ellipsoid([0, 0.36, 0.26], [0.36, 0.36, 0.4], STONE, w, { ws: 10, hs: 7 });
    for (const sx of [1, -1]) { B.ellipsoid([0.27 * sx, 0.3, 0.14], [0.16, 0.3, 0.3], LIGHT, w, { ws: 8, hs: 6 }); B.box([0.29 * sx, 0.06, -0.12], [0.085, 0.06, 0.17], STONE, w);
      rod(B, [R([0.16 * sx, 1.0, -0.2], 0.105, STONE), R([0.17 * sx, 0.55, -0.3], 0.075, LIGHT), R([0.17 * sx, 0.1, -0.33], 0.07, STONE)], 7); B.box([0.17 * sx, 0.05, -0.4], [0.08, 0.05, 0.12], LIGHT, w);
      B.tube([{ p: [0.1 * sx, 1.66, -0.33], ru: 0.075, rv: 0.035, w, c: STONE }, { p: [0.15 * sx, 1.84, -0.3], ru: 0.055, rv: 0.022, w, c: LIGHT }, { p: [0.18 * sx, 2.02, -0.27], ru: 0.004, rv: 0.004, w, c: DARK }], { u: [1, 0, 0], v: [0, 0, 1], seg: 5 });
      B.ellipsoid([0.085 * sx, 1.6, -0.56], [0.03, 0.022, 0.02], PIT, w, { ws: 5, hs: 3 }); }
    B.tube([{ p: [0, 0.45, 0.12], ru: 0.3, rv: 0.3, w, c: DARK }, { p: [0, 0.85, -0.08], ru: 0.3, rv: 0.29, w, c: STONE }, { p: [0, 1.15, -0.2], ru: 0.28, rv: 0.27, w, c: LIGHT }, { p: [0, 1.38, -0.28], ru: 0.2, rv: 0.21, w, c: STONE }, { p: [0, 1.56, -0.36], ru: 0.15, rv: 0.17, w, c: STONE }], up);
    for (let i = 0; i < 5; i++) spike(B, [0, 0.95 + i * 0.14, -0.02 - i * 0.045], [0, 1.04 + i * 0.14, 0.14 - i * 0.045], 0.07, w, DARK, STONE); /* a ruff cut in tufts */
    B.tube([{ p: [0, 1.58, -0.26], ru: 0.16, rv: 0.15, w, c: STONE }, { p: [0, 1.6, -0.42], ru: 0.17, rv: 0.14, w, c: LIGHT }, { p: [0, 1.55, -0.58], ru: 0.1, rv: 0.09, w, c: STONE }, { p: [0, 1.52, -0.82], ru: 0.07, rv: 0.065, w, c: STONE }, { p: [0, 1.51, -0.9], ru: 0.045, rv: 0.04, w, c: DARK }], { u: [1, 0, 0], v: [0, 1, 0], seg: 9 });
    B.box([0, 1.64, -0.53], [0.13, 0.025, 0.04], DARK, w); B.box([0, 1.455, -0.7], [0.06, 0.012, 0.15], PIT, w);
    rod(B, [R([0, 0.2, 0.62], 0.1, STONE), R([0.3, 0.12, 0.6], 0.11, LIGHT), R([0.46, 0.1, 0.3], 0.09, STONE), R([0.44, 0.08, 0.0], 0.03, DARK)], 6); /* a brush laid round a haunch */
  } else if (kind === 3) {
    /* the Weaver: veiled; an upright loom at one side with the cloth begun on it, and in the other hand the shuttle, its thread run to the cloth */
    shift(-0.26, 0, 1.0); robe(); head(); hood(); B.xf = xf;
    for (const px of [0.26, 0.72]) { rod(B, [R([px, 0, -0.1], 0.04, STONE), R([px, 1.62, -0.1], 0.035, LIGHT)], 5); E([px, 1.66, -0.1], [0.05, 0.05, 0.05], STONE, 6, 4); }
    rod(B, [R([0.18, 1.5, -0.1], 0.04, LIGHT), R([0.8, 1.5, -0.1], 0.04, LIGHT)], 6); rod(B, [R([0.2, 0.32, -0.1], 0.05, STONE), R([0.78, 0.32, -0.1], 0.05, STONE)], 6);
    for (let i = 0; i < 8; i++) { const px = 0.31 + i * 0.051; rod(B, [R([px, 0.34, -0.1], 0.009, PALE), R([px, 1.5, -0.1], 0.009, LIGHT)], 4); if (i < 7) E([px + 0.025, 0.2 + (i % 2) * 0.03, -0.1], [0.022, 0.04, 0.022], DARK, 5, 3); }
    block(B, [0.49, 0.6, -0.1], [0.2, 0.25, 0.014], PALE, w); for (let i = 0; i < 4; i++) B.box([0.49, 0.42 + i * 0.12, -0.1], [0.205, 0.012, 0.02], STONE, w);
    arm([[0.04, 1.56, -0.02], [0.26, 1.42, -0.14], [0.46, 1.26, -0.15]]); arm([[-0.56, 1.56, -0.02], [-0.66, 1.28, -0.14], [-0.5, 1.12, -0.36]]);
    B.tube([[-0.76, 0.005, 0.005], [-0.65, 0.05, 0.035], [-0.5, 0.065, 0.045], [-0.35, 0.05, 0.035], [-0.24, 0.005, 0.005]].map(([px, ru, rv], i) => ({ p: [px, 1.13, -0.41], ru, rv, w, c: i % 2 ? LIGHT : STONE })), { u: [0, 1, 0], v: [0, 0, 1], seg: 8 });
    B.box([-0.5, 1.13, -0.452], [0.09, 0.028, 0.008], PIT, w); E([-0.5, 1.13, -0.45], [0.06, 0.02, 0.012], PALE, 6, 3);
    rod(B, [R([-0.24, 1.13, -0.41], 0.008, PALE), R([0.06, 0.98, -0.3], 0.008, PALE), R([0.3, 0.86, -0.12], 0.008, PALE)], 4);
  } else if (kind === 4) {
    /* the Stone: bald and bearded, in a gate of two posts and a lintel, and bearing the lintel up on both hands */
    for (const sx of [1, -1]) { block(B, [0.6 * sx, 0.36, 0.05], [0.15, 0.355, 0.18], STONE, w); block(B, [0.6 * sx, 1.08, 0.05], [0.135, 0.355, 0.165], LIGHT, w, 0.06 * sx); block(B, [0.6 * sx, 1.8, 0.05], [0.145, 0.355, 0.175], STONE, w, -0.03 * sx); }
    block(B, [0, 2.31, 0.05], [0.84, 0.15, 0.21], LIGHT, w); block(B, [0.02, 2.52, 0.05], [0.5, 0.06, 0.16], STONE, w, 0.03);
    shift(0, -0.03, 0.98); robe(1.06); head(); E([0, 1.76, -0.15], [0.1, 0.13, 0.07], STONE, 7, 5); E([0, 1.93, 0.02], [0.128, 0.13, 0.14], STONE, 8, 5);
    for (const sx of [1, -1]) arm([[0.31 * sx, 1.56, -0.02], [0.48 * sx, 1.82, -0.02], [0.4 * sx, 2.14, 0.0]], 0.105);
  } else if (kind === 5) {
    /* the Hearth: hooded, a purse at the belt, and a lamp held out at arm's length with the other hand curved about it */
    robe(); head(); hood(); E([0.2, 0.96, -0.2], [0.07, 0.09, 0.06], LIGHT, 6, 4); rod(B, [R([0.2, 1.06, -0.2], 0.012, DARK), R([0.2, 1.0, -0.21], 0.03, DARK)], 4);
    arm([[-0.3, 1.56, -0.02], [-0.56, 1.42, -0.1], [-0.72, 1.62, -0.26]], 0.1); arm([[0.3, 1.56, -0.02], [0.38, 1.26, -0.12], [0.12, 1.3, -0.27]]);
    const lx = -0.72, lz = -0.26, ly = 0.94;
    rod(B, [R([lx, 1.6, lz], 0.022, DARK), R([lx, ly + 0.56, lz], 0.022, DARK)], 5); E([lx, ly + 0.57, lz], [0.045, 0.045, 0.045], STONE, 6, 4);
    B.tube([{ p: [lx, ly + 0.56, lz], ru: 0.04, rv: 0.04, w, c: STONE }, { p: [lx, ly + 0.4, lz], ru: 0.25, rv: 0.25, w, c: LIGHT }, { p: [lx, ly + 0.36, lz], ru: 0.25, rv: 0.25, w, c: DARK }], { u: [0.707, 0, 0.707], v: [-0.707, 0, 0.707], seg: 4 });
    block(B, [lx, ly + 0.18, lz], [0.15, 0.18, 0.15], STONE, w); block(B, [lx, ly - 0.03, lz], [0.185, 0.035, 0.185], LIGHT, w);
    /* a window in each face, and the flame standing in it */
    for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { block(B, [lx + ax * 0.146, ly + 0.18, lz + az * 0.146], [az ? 0.095 : 0.008, 0.13, ax ? 0.095 : 0.008], PIT, w); rod(B, [R([lx + ax * 0.155, ly + 0.07, lz + az * 0.155], 0.04, PALE), R([lx + ax * 0.155, ly + 0.17, lz + az * 0.155], 0.045, PALE), R([lx + ax * 0.155, ly + 0.29, lz + az * 0.155], 0.005, PALE)], 5); }
  } else {
    /* the seventh: the socket a statue's foot was to stand in, and nothing in it */
    B.box([0, 0.006, 0], [0.36, 0.01, 0.3], PIT, w); B.box([0, 0.012, 0], [0.3, 0.008, 0.24], DARK, w);
    for (const sx of [1, -1]) E([0.2 * sx, 0.02, 0.02], [0.035, 0.012, 0.035], PIT, 6, 3);
  }
  B.xf = xf;
  /* the boss on the plinth's face: whole under each of the six; under the seventh hacked back to a pit, the chisel's
     marks pale round it and the chips at its foot */
  const by = -ph * 0.5 + 0.02, bz = -pw;
  if (kind < 6) B.tube([{ p: [0, by, bz + 0.01], ru: 0.22, rv: 0.22, w, c: STONE }, { p: [0, by, bz - 0.045], ru: 0.22, rv: 0.22, w, c: LIGHT }, { p: [0, by, bz - 0.065], ru: 0.15, rv: 0.15, w, c: LIGHT }], { u: [1, 0, 0], v: [0, 1, 0], seg: 12 });
  else {
    E([0, by, bz - 0.004], [0.23, 0.22, 0.02], PIT, 9, 5); E([0.03, by - 0.02, bz - 0.008], [0.15, 0.13, 0.02], DARK, 7, 4);
    for (const [px, py, r, a] of [[-0.22, 0.12, 0.05, 0.5], [0.2, 0.17, 0.04, -0.7], [0.26, -0.08, 0.05, 0.3], [-0.16, -0.2, 0.045, -0.4], [0.06, -0.25, 0.035, 0.9], [-0.27, -0.04, 0.035, 0.2]]) B.box([px, by + py, bz - 0.006], [r, r * 0.35, 0.008], PALE, w, a * 0.2);
    for (const [px, pz, r] of [[-0.2, -0.16, 0.05], [0.12, -0.24, 0.035], [0.3, -0.12, 0.04], [-0.02, -0.3, 0.025]]) B.box([px, -ph + 0.02, bz + pz], [r, 0.02, r * 0.8], PALE, w, px * 5);
  }
  B.xf = null;
}
/* a fluted shaft: a drum of twice as many sides as it has flutes, every other corner drawn in */
function shaft(M, cx, y0, cz, r0, r1, h, n = 14) {
  const N = n * 2, P = (i, r, y) => { const a = (i / N) * TAU, k = i % 2 ? 0.9 : 1; return [cx + Math.cos(a) * r * k, y, cz + Math.sin(a) * r * k]; };
  for (let i = 0; i < N; i++) { M.quad(P(i + 1, r0, y0), P(i, r0, y0), P(i, r1, y0 + h), P(i + 1, r1, y0 + h), 0.9, 0.9, 1, 1); M.tri(P(i, r1, y0 + h), [cx, y0 + h, cz], P(i + 1, r1, y0 + h)); }
}
function buildCourt() {
  const Z = Zones.vale, cx = GARG_AT.x, cz = GARG_AT.z, HALF = 14, R = rng('court:gargoyle');
  const top = GARG_AT.y;
  const M = new Mesher(3410), col = () => R.pick(GREYS), solid = [], floors = [];
  const box = (lx, lz, hx, hz, y0, y1, yaw = 0) => solid.push(Z.box(cx + lx, cz + lz, hx, hz, yaw, y0, y1));
  const floor = (lx, lz, hx, hz, y) => floors.push({ x: cx + lx, z: cz + lz, hx, hz, c: 1, s: 0, y, r: Math.hypot(hx, hz), high: false });
  M.at(cx, 0, cz);
  /* the floor: great slabs, a few of them lifted or gone to grass at the edges */
  M.ink(0x7f7a6d, SURF.plaster, 0.1).box(0, top - 1.6, 0, HALF, 1.55, HALF);
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { if ((Math.abs(i) === 3 || Math.abs(j) === 3) && R.chance(0.22)) continue; const t = R.chance(0.12) ? R.range(0.02, 0.07) : 0; M.ink(col(), SURF.plaster, 0.16).box(i * 4, top - 0.04 + t, j * 4, 1.94, 0.05, 1.94, R.range(-0.012, 0.012)); }
  floor(0, 0, HALF, HALF, top); box(0, 0, HALF, HALF, -1e9, top - 0.02);
  /* the stepped base, on every side: each step a ring of long stones, a floor, and rock under it */
  const stepY = (d) => top - clamp(Math.ceil((d - HALF) / STEP.tread - 1e-6), 0, STEP.n) * STEP.rise;
  for (let k = 1; k <= STEP.n; k++) { const y = top - k * STEP.rise, h = HALF + k * STEP.tread, h0 = h - STEP.tread, w = STEP.tread / 2 + 0.06;
    for (const [len, put] of [[h, (c, hl, sg) => M.box(c, y - 0.5, sg * (h - w), hl, 0.5, w)], [h0, (c, hl, sg) => M.box(sg * (h - w), y - 0.5, c, w, 0.5, hl)]]) for (const sg of [-1, 1]) {
      let a = -len; while (a < len - 0.01) { let d = R.range(2.4, 4.4); if (len - a - d < 1.2) d = len - a; M.ink(col(), SURF.plaster, 0.14); put(a + d / 2, d / 2, sg); a += d; } }
    floor(0, 0, h, h, y); box(0, 0, h, h, -1e9, y - 0.02); }
  /* a plinth: a base, a die and a cap */
  const plinth = (lx, lz, h, yaw, w = 0.72) => { M.ink(col(), SURF.plaster, 0.18).box(lx, top + 0.12, lz, w + 0.14, 0.12, w + 0.14, yaw); M.ink(col(), SURF.plaster, 0.18).box(lx, top + h / 2 + 0.06, lz, w, h / 2 - 0.12, w, yaw); M.ink(col(), SURF.plaster, 0.18).box(lx, top + h - 0.1, lz, w + 0.1, 0.1, w + 0.1, yaw); };
  /* the seven places. What is solid of each is its plinth and the figure on it, as it was for the four statues of
     Session 3410; the bare one is solid to its top and no higher, as the gargoyle's plinth was */
  const SB = new Builder([['b', null, 0, 0, 0]]);
  PLACES.forEach(([lx, lz, yaw, kind], i) => { const mid = i === 3, h = mid ? 1.5 : 1.2, w = mid ? 0.85 : 0.72; plinth(lx, lz, h, yaw, w); box(lx, lz, w + 0.1, w + 0.1, top, top + (kind === 6 ? h : kind === 4 ? h + 2.6 : h + 2.1), yaw); god(SB, cx + lx, top + h, cz + lz, Math.PI + yaw, kind, h, w + 0.1); });
  /* the colonnade (`COLS`). A whole column is fluted drums, a spreading cap and a square slab; a broken one ends
     in a jagged stub. Each is solid as tall as it stands, and a stump low enough to be jumped onto is stood on */
  const lintelled = (x, z) => RUNS.some(([[ax, az], [bx, bz]]) => x >= Math.min(ax, bx) - 0.1 && x <= Math.max(ax, bx) + 0.1 && z >= Math.min(az, bz) - 0.1 && z <= Math.max(az, bz) + 0.1);
  COLS.forEach(([lx, lz, h]) => { const whole = h >= COL.h, sh = whole ? COL.h - 0.4 : h, c0 = col(); let y = top, r = 0.56;
    while (y < top + sh - 0.01) { let d = R.range(0.95, 1.25); if (top + sh - y - d < 0.3) d = top + sh - y; const r1 = r - d * 0.024; M.ink(R.chance(0.35) ? col() : c0, SURF.plaster, 0.16); shaft(M, lx + R.range(-0.02, 0.02), y, lz + R.range(-0.02, 0.02), r, r1, d); y += d; r = r1; }
    if (whole) { M.ink(c0, SURF.plaster, 0.16).drum(lx, y, lz, r, 0.7, 0.2, 16); M.ink(col(), SURF.plaster, 0.16).box(lx, y + 0.3, lz, 0.74, 0.1, 0.74); }
    else if (h > 0.5) M.ink(c0, SURF.plaster, 0.2).drum(lx + R.range(-0.12, 0.12), y, lz + R.range(-0.12, 0.12), r * 0.72, r * 0.35, R.range(0.14, 0.32), 7);
    solid.push(Z.circle(cx + lx, cz + lz, 0.6, top, top + (whole ? (lintelled(lx, lz) ? COL.top : COL.h) : h)));
    if (h <= 1.3) floor(lx, lz, 0.42, 0.42, top + h); });
  /* what they carried, where a run of it is still up: a beam, a band with its upright blocks, and the eave */
  { const course = (ax, az, bx, bz, ea, eb, y, hy, dp) => { const al = ax !== bx, len = Math.abs(al ? bx - ax : bz - az), a0 = -ea * dp, a1 = len + eb * dp, n = Math.max(1, Math.round((a1 - a0) / 3.6));
      for (let i = 0; i < n; i++) { const p0 = a0 + (a1 - a0) * i / n, p1 = a0 + (a1 - a0) * (i + 1) / n, c = (p0 + p1) / 2, hl = (p1 - p0) / 2 - 0.004; M.ink(col(), SURF.plaster, 0.14); if (al) M.box(Math.min(ax, bx) + c, top + y + hy, az, hl, hy, dp); else M.box(ax, top + y + hy, Math.min(az, bz) + c, dp, hy, hl); } };
    for (const [[ax, az], [bx, bz], e0, e1] of RUNS) { const al = ax !== bx, lo = al ? ax < bx : az < bz, ea = lo ? e0 : e1, eb = lo ? e1 : e0;
      course(ax, az, bx, bz, ea, eb, COL.h, 0.25, 0.5); course(ax, az, bx, bz, ea, eb, COL.h + 0.5, 0.16, 0.45); course(ax, az, bx, bz, ea, eb, COL.h + 0.82, 0.065, 0.74);
      const len = Math.abs(al ? bx - ax : bz - az), n = Math.round(len / 0.936);
      for (let i = 0; i <= n; i++) { const c = len * i / n; M.ink(0x7a7568, SURF.plaster, 0.12); if (al) M.box(Math.min(ax, bx) + c, top + COL.h + 0.66, az, 0.13, 0.15, 0.49); else M.box(ax, top + COL.h + 0.66, Math.min(az, bz) + c, 0.49, 0.15, 0.13); } }
    /* a corner of the gable, over the three columns at the south-west: its wall in three stones, each broken end
       lower than the slope would have it, and the raking eave over the first two */
    const pz = 13.1, x0 = -13.75, sl = 0.27, yb = top + COL.top, T = (x, z, up) => [x, yb + up, pz + z];
    for (const [xa, xb, cut] of [[x0, -10.9, 0], [-10.9, -8.1, 0], [-8.1, -5.35, 0.55]]) { const ha = Math.max(0.02, (xa - x0) * sl), hb = (xb - x0) * sl - cut; M.ink(col(), SURF.plaster, 0.16);
      hexa(M, [T(xa, -0.3, 0), T(xb, -0.3, 0), T(xb, -0.3, hb), T(xa, -0.3, ha), T(xa, 0.3, 0), T(xb, 0.3, 0), T(xb, 0.3, hb), T(xa, 0.3, ha)]); }
    for (const [xa, xb] of [[x0 - 0.35, -10.6], [-10.6, -7.3]]) { const ha = (xa - x0) * sl, hb = (xb - x0) * sl; M.ink(col(), SURF.plaster, 0.14);
      hexa(M, [T(xa, -0.74, ha), T(xb, -0.74, hb), T(xb, -0.74, hb + 0.16), T(xa, -0.74, ha + 0.16), T(xa, 0.74, ha), T(xb, 0.74, hb), T(xb, 0.74, hb + 0.16), T(xa, 0.74, ha + 0.16)]); } }
  /* the drums of the columns that fell, on the floor and down the steps: each solid, and stood on */
  FALLEN.forEach(([lx, lz, yaw, out]) => { const base = out ? stepY(Math.max(Math.abs(lx), Math.abs(lz)) - 0.3) - 0.06 : top; M.ink(col(), SURF.plaster, 0.2).log(lx, base + 0.5, lz, 0.5, 0.47, 12, yaw);
    box(lx, lz, 0.47, 0.5, base - 1, base + 0.98, yaw); floor(lx, lz, 0.36, 0.36, base + 1); });
  M.ink(col(), SURF.plaster, 0.16).box(4.3, stepY(19.6) + 0.2, 19.6, 0.7, 0.2, 0.7, 0.4); box(4.3, 19.6, 0.7, 0.7, stepY(19.6) - 1, stepY(19.6) + 0.38, 0.4); floor(4.3, 19.6, 0.6, 0.6, stepY(19.6) + 0.4);
  /* and of the roof: its stone lying where it came down, two charred beams, and tiles in drifts at the walls' feet */
  ROOF.forEach(([lx, lz, hl, hy, hd, yaw]) => { M.ink(col(), SURF.plaster, 0.18).box(lx, top + hy, lz, hl, hy, hd, yaw); box(lx, lz, hl, hd, top, top + hy * 2 - 0.02, yaw); const c = Math.cos(yaw), s = Math.sin(yaw); floors.push({ x: cx + lx, z: cz + lz, hx: hl, hz: hd, c, s, y: top + hy * 2, r: Math.hypot(hl, hd), high: false }); });
  M.ink(0x3d352c, SURF.wood, 0.25).log(-5.4, top + 0.17, 9.9, 0.17, 2.3, 7, 0.85); M.ink(0x40372d, SURF.wood, 0.25).log(7.6, top + 0.16, -10.3, 0.16, 1.7, 7, -0.35); M.ink(0x3a322a, SURF.wood, 0.25).log(-9.8, top + 0.15, -9.2, 0.15, 1.4, 7, 2.1);
  for (const [tx, tz, n] of [[-7.2, 10.8, 9], [8.6, 10.9, 7], [-10.9, 6.4, 6], [10.9, -6.6, 6], [-8.4, -11.0, 7], [6.4, -11.4, 6], [1.2, 11.6, 4]]) for (let i = 0; i < n; i++) M.ink(R.pick([0x8a6652, 0x7d5f4e, 0x93705a, 0x6f574a]), SURF.plaster, 0.2).box(tx + R.range(-1.3, 1.3), top + 0.03 + R.range(0, 0.05), tz + R.range(-0.8, 0.8), R.range(0.16, 0.3), 0.022, R.range(0.12, 0.2), R.range(0, 3.1));
  /* a plaque on the foot of each plinth, bronze gone green; the bare one's is hacked across. And each place is read */
  { const spots = [];
    PLACES.forEach(([lx, lz, yaw, kind], i) => { const mid = i === 3, h = mid ? 1.5 : 1.2, w = mid ? 0.85 : 0.72, fx = Math.sin(yaw), fz = Math.cos(yaw);
      M.ink(mid ? 0x4a4b42 : 0x4f6b5a, SURF.plain, 0.1).box(lx + fx * (w + 0.152), top + 0.125, lz + fz * (w + 0.152), 0.34, 0.085, 0.014, yaw);
      if (mid) for (const [dx, dy, a] of [[-0.08, 0.03, 0.5], [0.1, -0.02, -0.6], [0.0, 0.05, 0.2]]) { const c = Math.cos(yaw), s = Math.sin(yaw); M.ink(0x2a2823, SURF.plain, 0.05); const px = lx + fx * (w + 0.17) + c * dx, pz = lz + fz * (w + 0.17) - s * dx, py = top + 0.125 + dy * 0.6, ux = Math.cos(a) * 0.22, uy = Math.sin(a) * 0.09;
        M.quad([px - c * ux, py - uy - 0.016, pz + s * ux], [px + c * ux, py + uy - 0.016, pz - s * ux], [px + c * ux, py + uy + 0.016, pz - s * ux], [px - c * ux, py - uy + 0.016, pz + s * ux]); }
      spots.push({ id: 'shrine:' + i, x: cx + lx + fx * 0.9, z: cz + lz + fz * 0.9, y: top, r: 1.9, label: 'Read the plaque', when: () => group.visible, act: () => G.emit('note', PLAQUES[kind]) }); });
    G.emit('built', 'vale', { spots }); }
  /* the north gate, between the colonnade's two middle columns: two piers, a round arch and the wall over it to a
     coping, whole but for the east shoulder, where the top courses are down. The gargoyle's seat is the west shoulder */
  { const A = ARCH, az = A.z, y0 = top + A.spring, stone = () => M.ink(col(), SURF.plaster, 0.2);
    for (const sx of [-1, 1]) {
      stone().box(2.1 * sx, top + 0.14, az, 0.7, 0.14, 0.68);
      for (let y = 0.28; y < A.spring - 0.2; y += 0.46) stone().box(2.1 * sx + R.range(-0.02, 0.02), top + y + 0.23, az, 0.6, 0.23, A.hz + R.range(-0.015, 0.015));
      stone().box(2.08 * sx, y0 - 0.08, az, 0.7, 0.08, A.hz + 0.1);
    }
    const N = 13, dth = Math.PI / N, P = (r, th, sz) => [r * Math.cos(th), y0 + r * Math.sin(th), az + sz * (A.hz - 0.02)];
    for (let i = 0; i < N; i++) { const a = Math.PI - i * dth - 0.005, b = Math.PI - (i + 1) * dth + 0.005, key = i === 6, ro = A.ro + (key ? 0.1 : i % 2 ? 0.03 : 0), ri = A.ri - (key ? 0.05 : 0);
      stone(); hexa(M, [P(ri, a, -1), P(ro, a, -1), P(ro, b, -1), P(ri, b, -1), P(ri, a, 1), P(ro, a, 1), P(ro, b, 1), P(ri, b, 1)]); }
    /* the courses beside and over the arch; on the east side each stops shorter than the one under it */
    const EAST = [2.7, 2.7, 2.55, 2.0, 1.35];
    for (let k = 0; k < 5; k++) { const m = k * 0.4 + 0.2, y = top + A.spring + m, xe = Math.sqrt(Math.max(0, A.ro * A.ro - m * m));
      for (const [x0, x1] of [[-2.7, -xe], [xe, EAST[k]]]) { const hx = (x1 - x0) / 2; if (hx > 0.05) stone().box(x0 + hx + R.range(-0.015, 0.015), y, az, hx, 0.2, A.hz - 0.03); } }
    stone().box(-0.7, top + A.top - 0.11, az, 2.17, 0.11, 0.7); stone().box(-0.7, top + A.top - 0.27, az, 2.08, 0.05, 0.62);
    stone().box(2.5, top + 0.2, az + 1.0, 0.3, 0.2, 0.42, 0.5); stone().box(1.5, top + 0.16, az - 1.1, 0.34, 0.16, 0.26, -0.3); /* two of the stones that came down */
    box(-2.1, az, 0.7, 0.68, top, top + A.top); box(2.1, az, 0.7, 0.68, top, top + 4.2); box(0, az, 1.45, 0.62, top + 3.55, top + A.top);
    box(2.5, az + 1.0, 0.36, 0.36, top, top + 0.4, 0.5); box(1.5, az - 1.1, 0.34, 0.3, top, top + 0.32, -0.3); }
  const group = new THREE.Group(); group.add(M.mesh('gargoyle-court'));
  const sg = SB.geometry(); weather(sg, 7); const st = new THREE.Mesh(sg, bodyMaterial()); st.castShadow = true; st.receiveShadow = true; group.add(st);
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
/* (`low`: over a stair with a drop beside it, height is counted from the stair and not from the floor under the drop; world/gatekeepers.js, Session 3667) */
const ground = (f, x, z) => { if (court && court.low) { const y = court.low(f), g = Zones[f.zone].groundAt(x, z, y + 2.5); return g > y + 4 ? y : Math.max(g, y); } return Zones[f.zone].groundAt(x, z, 1e9); };
/* a point no further than r from the middle plinth */
function within(f, x, z, r, out) { if (court && court.keep) return court.keep(x, z, out, r < GG.arena) /* a court that is a stair: a place on it */; const dx = x - f.home.x, dz = z - f.home.z, l = Math.hypot(dx, dz), k = l > r ? r / l : 1; out.x = f.home.x + dx * k; out.z = f.home.z + dz * k; return out; }
/* on the wing toward a point: its pace, and its heading turned to the way it goes */
function wing(f, x, y, z, sp, dt, k = 3) {
  const p = f.pos, dx = x - p.x, dy = y - p.y, dz = z - p.z, l = Math.hypot(dx, dy, dz) || 1, v = Math.min(sp, l * 2.5);
  f.vel.x = damp(f.vel.x, dx / l * v, k, dt); f.vel.y = damp(f.vel.y, dy / l * v, k, dt); f.vel.z = damp(f.vel.z, dz / l * v, k, dt);
  if (Math.hypot(f.vel.x, f.vel.z) > 1.2) f.yaw = dampAngle(f.yaw, Math.atan2(-f.vel.x, -f.vel.z), 5, dt);
  return l;
}
/* where it sleeps: on the gate's shoulder (`SEAT`), off the middle of the fight, which is still its `home` */
const seat = (f, out) => (court && court.seat ? out.set(court.seat.x, court.seat.y, court.seat.z) : out.set(f.home.x + SEAT.x, (court ? court.top : GARG_AT.y) + SEAT.y, f.home.z + SEAT.z));
/* its footing gone while it is still on the gate: it comes down before the wall, never inside it */
const offSeat = (f) => { const q = seat(f, _b); if (Math.hypot(f.pos.x - q.x, f.pos.z - q.z) < 1.2 && f.pos.y > q.y - 1.5) { if (court && court.seat) { f.pos.x += court.seat.out[0]; f.pos.z += court.seat.out[1]; } else f.pos.z += 1.7; } };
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
  const g = f.gg; if (g.state === 'perch') { g.perchCd = G.t + GG.perch.cd; /* off the pillar's top to its north side, where nothing stands, so that it does not come down inside it */ f.pos.z -= 1.7; } else offSeat(f);
  g.state = 'ground'; f.act = null; f.grounded = false; f.airT = 0; f.vel.y = 0; g.spentT = 0; g.leaveT = G.t + 6; g.blows = 0; g.wasDrop = false; g.pair = false;
}
/* there is a fire in its court, and it has been long enough (`GG.feed`) */
const wantsFire = (f) => { const g = f.gg; if (!GG.feed || !court || !court.hearth || !court.hearth.lit()) return false; if (!g.feedT) g.feedT = G.t + GG.feed.first; return G.t >= g.feedT; };
const wantsPerch = (f) => { const g = f.gg; return f.hp < f.hpMax * GG.half && G.t >= g.perchCd && !!court && court.pillars.some((P) => !P.dead); };

function think(f, dt, tg, d) {
  const g = f.gg, Z = Zones[f.zone], p = f.pos; g.st += dt;
  /* its hide: stone asleep, stone mending, cracked open while it is spent or its footing is gone, and hard otherwise */
  f.armor = g.state === 'stone' ? GG.asleep : g.state === 'perch' && g.perchT >= GG.perch.turn ? 1 - GG.perch.take : g.state === 'ground' && (f.mode === 'stagger' || !f.grounded || (G.t < g.spentT && !sated(f))) ? GG.bare : f.act && f.act.def === MOVES.wrench ? 0.75 : GARGOYLE.armor;   /* one whose dive has landed on its mark comes down whole: spent, and its hide with no crack in it (Session 3596) */
  if (g.state === 'stone') {
    f.vel.set(0, 0, 0); f.yaw = f.home.yaw;
    /* it wakes to one who comes as near the middle plinth as woke it when it sat there, and no nearer the gate than that */
    /* (on the shrine's own jump-in it sleeps through a visit, and wakes only to a blow: Session 3454) */
    if (f.ai !== 'fight' && !flag('gods-quiet') && tg && (court && court.wakes ? court.wakes(f, tg) : Math.hypot(tg.pos.x - f.home.x, tg.pos.z - f.home.z) < GG.wake && Math.abs(tg.pos.y - (p.y - SEAT.y + 1.5)) < 4)) f.aggro();
    if (f.ai === 'fight') { g.state = 'wake'; g.st = 0; if (!G.boss) G.boss = f; G.fx?.dust(_a.set(p.x, p.y + 1, p.z), 18); }
    return true;
  }
  /* open, and it has lost as much as it will bear: it is up, screams, and throws both wings out (`GG.wrench`; Session 4203) */
  if (GG.wrench) {
    const open = g.state === 'ground' && f.ai === 'fight' && (f.mode === 'stagger' || f.mode === 'hurt' || !f.grounded || G.t < g.spentT); if (!open) g.openHp = -1; else if (g.openHp < 0) g.openHp = f.hp;
    if (open && f.grounded && f.hp <= g.openHp - f.hpMax * GG.wrench) { g.openHp = -1; f.mode = 'move'; f.mt = 0; f.post = 0; g.spentT = G.t; g.leaveT = G.t; g.wasDrop = false; begin(f, MOVES.wrench); say('gg_shriek', p, 1); G.fx?.burst(_a.set(p.x, p.y + 1.5, p.z), f.rig.glow, 26, 5, 0.09); }
  }
  if (g.state === 'ground' && (f.mode === 'hurt' || f.mode === 'stagger' || !f.grounded)) { if (!f.grounded && f.mode !== 'stagger') still(f, dt, 2); return f.mode === 'move'; /* the fight's own rule has a struck body */ }
  /* its mark is gone, or has left the hill: home, and stone again */
  if (g.state !== 'home' && (!tg || Math.hypot(tg.pos.x - f.home.x, tg.pos.z - f.home.z) > GG.leash || (court && court.lost && court.lost(f, tg)))) { g.state = 'home'; f.grounded = false; f.act = null; if (G.boss === f) G.boss = null; }
  if (g.state === 'home') { const q = seat(f, _a); const l = wing(f, q.x, Math.hypot(p.x - q.x, p.z - q.z) > 1.5 ? q.y + 3 : q.y, q.z, 10, dt); if (l < 0.3) f.reset(); return true; }
  if (!G.boss) G.boss = f;
  if (!g.phase2 && f.hp < f.hpMax * GG.half) { g.phase2 = true; say('gg_shriek', p, 1); G.cam?.shake(0.3); G.fx?.burst(f.anim.head(_a), f.rig.glow, 40, 6, 0.1); }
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
      if (wantsFire(f)) { const h = court.hearth, l = Math.hypot(p.x - h.x, p.z - h.z) || 1; g.state = 'tofire'; g.st = 0; g.sip = new V3(h.x + (p.x - h.x) / l * h.by, h.y, h.z + (p.z - h.z) / l * h.by); say('gg_wing', p, 0.9); }
      else if (wantsPerch(f)) { g.state = 'toperch'; g.perch = court.pillars.filter((P) => !P.dead).sort((u, v) => Math.hypot(u.x - p.x, u.z - p.z) - Math.hypot(v.x - p.x, v.z - p.z))[0]; }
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
    const df = a.def, SM = f.rig.glow; a.t += dt;
    if (a.t < df.track) { const m = within(f, tg.pos.x, tg.pos.z, GG.arena, _b); a.mx = m.x; a.mz = m.z; a.my = Z.groundAt(m.x, m.z, tg.pos.y + 0.5); wing(f, m.x, a.my + GG.alt + 1.5, m.z, 16, dt, 6); }
    else if (a.t < df.track + df.hang) { f.vel.x = (a.mx - p.x) * 8; f.vel.z = (a.mz - p.z) * 8; f.vel.y = damp(f.vel.y, 0, 12, dt); if (!a.top) a.top = p.y; }
    else if (!a.did) { const u = sat((a.t - df.track - df.hang) / df.fall), top = a.top || p.y; f.vel.set(0, 0, 0); p.x = a.mx; p.z = a.mz; p.y = top + (a.my - top) * u * u;
      if (u >= 1) { a.did = true; p.y = a.my; G.fx?.ring(p.x, p.y, p.z, df.r, 0x9fd8ff, 0.5); blast(f, p.x, p.z, df.r, df, a); land(f, GG.dropSpent, true); return true; } }
    /* where it will come down is drawn on the ground from the first, if warnings are asked for: a ring that closes */
    if (G.fx && a.mx !== undefined && groundMarks()) { const k = 1 - 0.35 * sat(a.t / (df.track + df.hang)); for (let i = 0; i < 5; i++) { const an = Math.random() * TAU; G.fx.glow.emit(a.mx + Math.cos(an) * df.r * k, a.my + 0.12, a.mz + Math.sin(an) * df.r * k, 0, 0.5, 0, 0.3, 0.1, SM[0], SM[1], SM[2], 1); } for (let i = 0; i < 2; i++) { const an = Math.random() * TAU; G.fx.glow.emit(a.mx + Math.cos(an) * df.r, a.my + 0.1, a.mz + Math.sin(an) * df.r, 0, 0.2, 0, 0.25, 0.07, SM[0], SM[1], SM[2], 1); } }
    return true;
  }
  if (g.state === 'tofire') {
    const q = g.sip, far = Math.hypot(p.x - q.x, p.z - q.z), l = wing(f, q.x, far > 1.4 ? q.y + 1.6 : q.y, q.z, 12, dt, 5);
    if ((far < 0.5 && l < 0.5) || g.st > 3) { g.state = 'drink'; g.st = 0; g.knock = 0; g.sucked = 0; p.set(q.x, q.y, q.z); f.vel.set(0, 0, 0); f.grounded = true; say('boss_step', p, 0.8); say('ember_gather', p, 1); G.fx?.dust(p, 8); }
    return true;
  }
  if (g.state === 'drink') {
    /* its back is to you, and a blow is felt: enough of them (`feed.knock`) and it goes down choking, and the fire goes back where it was */
    const h = court.hearth, F = GG.feed, u = sat(g.st / F.draw); f.vel.set(0, 0, 0); f.yaw = dampAngle(f.yaw, Math.atan2(-(h.x - p.x), -(h.z - p.z)), 12, dt); g.full = u; h.sink(u);
    if (G.fx) { f.anim.head(_a); const fx0 = h.x - _a.x, fy = h.y + h.up - _a.y, fz0 = h.z - _a.z; for (let i = 0; i < 3; i++) { const j = 0.5 + Math.random() * 0.8, w = (Math.random() - 0.5) * 0.8; G.fx.glow.emit(_a.x + fx0 * j + w, _a.y + fy * j + 0.3, _a.z + fz0 * j - w, -fx0 * j * 3 - w * 3, -fy * j * 3 - 0.9, -fz0 * j * 3 + w * 3, 0.32, 0.17, 2.6, 0.8, 0.14, 0.9); } }
    if (g.st > g.sucked + 0.75) { g.sucked = g.st; say('ember_gather', p, 0.7 + 0.3 * u); }
    if (g.knock >= F.knock) { g.feedT = G.t + F.every; f.onStagger(GG.down || f.staggerDur); G.fx?.burst(f.anim.head(_a), f.rig.glow, 50, 6, 0.1); say('ember_throw', p, 1); return true; }
    if (g.st >= F.draw) { g.state = 'breathe'; begin(f, MOVES.breath); g.tick = 0; say('gg_shriek', p, 1); }
    return true;
  }
  if (g.state === 'breathe') {
    const df = a.def, h = court.hearth; a.t += dt; f.vel.set(0, 0, 0); const on = a.t >= df.hit[0] && a.t < df.hit[1]; h.sink(1); g.full = on ? 1 - 0.7 * sat((a.t - df.hit[0]) / (df.hit[1] - df.hit[0])) : a.t < df.hit[0] ? 1 : 0;
    /* drawn up, it comes round quickly to face its mark, and stops a quarter of a second before the fire: once that is out of it, it turns only at its own pace */
    const to = f.yawTo(tg), dy = angDelta(f.yaw, to); f.yaw += Math.sign(dy) * Math.min(Math.abs(dy), (on ? df.turn : a.t < df.hit[0] - 0.25 ? 6 : 0) * dt);
    if (on) {
      const fx0 = -Math.sin(f.yaw), fz0 = -Math.cos(f.yaw); f.anim.head(_a);
      if (!a.did) { a.did = true; G.cam?.shake(0.25); say('ember_throw', p, 1); } if (a.t > (g.roarT || 0)) { g.roarT = a.t + 0.32; say('flame_lash', p, 0.8); }
      if (G.fx) for (let i = 0; i < 5; i++) { const an = f.yaw + (Math.random() - 0.5) * df.arc * 1.5, sp = 12 + Math.random() * 5, k = Math.random(), x = _a.x + fx0 * 0.5, z = _a.z + fz0 * 0.5; G.fx.glow.emit(x, _a.y - 0.05, z, -Math.sin(an) * sp, -2.4 - Math.random() * 1.6, -Math.cos(an) * sp, 0.5 + k * 0.2, 0.18 + k * 0.16, 2.6, 0.5 + k * 0.4, 0.06 + k * 0.08, 0.8, -1.5, 1.1, 0.9); if (i === 0) G.fx.soft.emit(x + fx0 * 3, _a.y - 0.6, z + fz0 * 3, -Math.sin(an) * 6, 1.2, -Math.cos(an) * 6, 0.9, 0.5, 0.12, 0.1, 0.09, 0.3, -0.6, 1, 1.2); }
      if (a.t >= g.tick) { g.tick = a.t + 0.1; for (const o of targets(f)) {
        if (o.dead || o.zone !== f.zone || G.t < ((a.burnt ||= new Map()).get(o) || 0)) continue; const dx = o.pos.x - p.x, dz = o.pos.z - p.z, l = Math.hypot(dx, dz) || 1;
        if (l > df.reach + o.radius || Math.abs(o.pos.y - p.y) > 2.2 || (l > 1.4 && Math.abs(angDelta(f.yaw, Math.atan2(-dx, -dz))) > df.arc + o.radius / l) || (dx * fx0 + dz * fz0) < 0) continue;
        a.n = ++f.swingN; if (strike(f, o, df, a, _b.set(o.pos.x, o.pos.y + 1.1, o.pos.z).clone()) !== 'dodge') a.burnt.set(o, G.t + df.tick);
      } }
    } else if (a.t < df.hit[0] && G.fx) { f.anim.head(_a); G.fx.glow.emit(_a.x + (Math.random() - 0.5) * 0.3, _a.y, _a.z + (Math.random() - 0.5) * 0.3, 0, 1.2, 0, 0.4, 0.12, 2.6, 0.8, 0.14, 0.9); }
    if (a.t >= df.dur) { g.full = 0; g.roarT = 0; g.feedT = G.t + (g.phase2 ? GG.feed.every2 : GG.feed.every); land(f, GG.feed.spent); }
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
        const cosA = Math.cos(df.arc) - 0.001; say('gg_wing', p, 1); G.cam?.shake(0.2);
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

/* A gargoyle in a court another module built (Session 3437: the lesser gate's, world/gate2.js). `COURTS[id]` is that
   court, for the gargoyle of that id: what `buildCourt` returns as far as a gargoyle asks it (`top`, the floor its `home`
   stands on, which must have stone where `SEAT` puts it to sleep; `pillars`, each `{ x, z, top, dead, cracks, whole, fallen, col }`; `show(on)`; `mend()`), and `wake`, how
   near its mark comes before it wakes, if not `GG.wake`. Nothing above this line knows of it: while such a gargoyle is
   made, thinks, is put back or is thrown away, its court stands in for the jump-in's, and then the jump-in's is back */
export const COURTS = {};
/* and the six gods as one mesh, for such a court: each of `places` is [x, y, z, yaw, kind (0 to 5, as `god`'s), the
   plinth's height, half its breadth] (Session 3437) */
export function godsMesh(places) { const SB = new Builder([['b', null, 0, 0, 0]]); for (const q of places) god(SB, ...q); const g = SB.geometry(); weather(g, 7); return new THREE.Mesh(g, bodyMaterial()); }
/* (`gg`: numbers of `GG` a court has its own of, put back after; `seat`, `keep`, `low`, `wakes`, `hold`: a court that is a stair in a wall, world/gatekeepers.js; Session 3667) */
function held(f, fn) { const c = COURTS[f.id]; if (!c) return fn(); const was = court, own = c.gg || (c.wake ? { wake: c.wake } : null), w = {}; court = c; if (own) for (const k in own) { w[k] = GG[k]; GG[k] = own[k]; } try { return fn(); } finally { court = was; for (const k in w) GG[k] = w[k]; } }
GARGOYLE.think = (f, dt, tg, d) => held(f, () => think(f, dt, tg, d));
const attachOne = attachGargoyle;
attachGargoyle = function (f, T) { held(f, () => attachOne(f, T)); if (COURTS[f.id]) { for (const k of ['reset', 'dispose']) { const fn = f[k]; f[k] = () => held(f, fn); }
  /* one with a seat of its own falls from that seat; and struck in its sleep by a heavy blow it falls off it, its footing gone */
  if (COURTS[f.id].seat) { for (const k of ['onStagger', 'onDie', 'onParried']) { const fn = f[k]; f[k] = (...a) => held(f, () => fn(...a)); } const hurt = f.onHurt; f.onHurt = (from, def, ...a) => { const slept = f.gg.state === 'stone'; hurt(from, def, ...a); if (slept && !f.dead && (def.heavy || def.big || def.drawn || def.burst)) { f.aggro(); f.onStagger(f.staggerDur); } }; } } };

/* its body and what it keeps, onto a foe just made (actors/foes.js calls this where bodies are picked) */
export function attachGargoyle(f, T) {
  if (!court) court = buildCourt(); court.show(true);
  f.gg = { state: 'stone', st: 0, n: 0, dir: T() < 0.5 ? 1 : -1, ang: 0, airT: 0, phase2: false, pair: false, perch: null, perchT: 0, perchCd: -9, knock: 0, seen: null, dropT: -9, spentT: -9, leaveT: 0, blows: 0, last: null, wasDrop: false, pullTo: null, openHp: -1, feedT: 0, full: 0, tick: 0, sip: null, sucked: 0, roarT: 0 };
  f.wide = () => G.t < f.gg.spentT && !sated(f);   /* spent, its hide is off and it is open (actors/clearing.js; Session 3596) */
  f.rig = buildGargoyle(court.look || {}); f.anim = new GargAnim(f.rig, f, T); f.heavies = false; f.armor = GG.asleep;
  seat(f, f.pos); f.yaw = f.home.yaw;
  /* a flyer keeps its own height: the land's rule is for a body on the ground, or one that is falling */
  const phys = Actor.prototype.physics.bind(f);
  f.physics = (dt) => {
    const g = f.gg, p = f.pos;
    if (f.dead || g.state === 'ground') { phys(dt); standOff(f); return; }
    if (g.state === 'stone' || g.state === 'perch' || g.state === 'wake' || g.state === 'drink' || g.state === 'breathe') { f.grounded = true; return; }
    p.x += f.vel.x * dt; p.y += f.vel.y * dt; p.z += f.vel.z * dt;
    /* never under the ground, and never out of the region */
    if (COURTS[f.id] && COURTS[f.id].hold) COURTS[f.id].hold(p, g.state === 'air' ? dt : 0);
    standOff(f);
    const y = Zones[f.zone].groundAt(p.x, p.z, p.y + 2); if (p.y < y) p.y = y;
    p.x = clamp(p.x, -1000, 1000); p.z = clamp(p.z, -1000, 1000); f.wet = 0;
  };
  /* a blow is felt and no more, in the air or on the ground: stone does not flinch, and nothing but its footing
     breaking stops what it is doing. What a blow counts toward knocking it off its perch is kept */
  const hurt = f.onHurt.bind(f); f.onHurt = (from, def, kx, kz) => {
    const g = f.gg; if (g.state === 'perch' || g.state === 'drink') g.knock += def.shot || def.spell || def.word ? (def.burst || def.heavy || def.drawn ? 2 : def.dart ? 0.75 : 1) : 1.5;
    const act = f.act, mode = f.mode, mt = f.mt, vx = f.vel.x, vz = f.vel.z; hurt(from, def, kx, kz); f.act = act; f.mode = mode; f.mt = mt; f.vel.x = vx; f.vel.z = vz;
  };
  /* its footing broken anywhere but on the ground, it falls */
  const stag = f.onStagger.bind(f); f.onStagger = (dur) => { const up = f.gg.state !== 'ground' || !f.grounded; const g = f.gg; if (g.state === 'drink' || g.state === 'breathe') { g.state = 'ground'; g.full = 0; g.roarT = 0; g.spentT = 0; g.leaveT = G.t + 6; g.blows = 0; g.wasDrop = false; g.feedT = G.t + (GG.feed ? GG.feed.every : 0); } else if (g.state !== 'ground') tumble(f); stag((dur || 2) + (up ? 0.6 : 0)); };
  const parried = f.onParried.bind(f); f.onParried = (by) => { const was = f.gg.state; parried(by); if (was === 'dive') f.onStagger(GG.down || f.staggerDur); };
  f.onLand = (sp) => { if (sp > 3) { G.fx?.dust(f.pos, 22); say('boss_step', f.pos, 1); const d = G.player ? f.dist(G.player) : 99; if (d < 22) G.cam?.shake(0.4 * (1 - d / 22)); } };
  const die = f.onDie.bind(f); f.onDie = (from, kx, kz) => { const up = f.gg.state !== 'ground'; f.gg.state = 'ground'; if (up) { offSeat(f); f.grounded = false; f.airT = 0; } f.armor = GARGOYLE.armor; die(from, kx, kz); if (up) { f.vel.x *= 0.3; f.vel.z *= 0.3; } };
  const reset = f.reset.bind(f); f.reset = () => { reset(); const g = f.gg; Object.assign(g, { state: 'stone', st: 0, phase2: false, pair: false, perch: null, perchCd: -9, knock: 0, dropT: -9, spentT: -9, blows: 0, last: null, wasDrop: false, openHp: -1, feedT: 0, full: 0, roarT: 0 }); seat(f, f.pos); f.vel.set(0, 0, 0); f.grounded = true; f.armor = GG.asleep; court.mend(); if (G.boss === f) G.boss = null; };
  const dispose = f.dispose.bind(f); f.dispose = () => { court.show(false); f.rig.seams.geometry.dispose(); f.rig.seams.material.dispose(); dispose(); };
}
