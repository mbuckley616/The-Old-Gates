/* global THREE */
// The Clearing Light (a draft name): what Light's gate makes to keep itself (Session 3399; Michael, 23 Dec 2026: "More
// unique enemies, akin in difficulty and challenge to the Warden ... interesting attack patterns"). A Solas gate is
// where the dead are burned out of the world (docs/lore_canon.md, 9a), and the dead that walk its nave are the ones it
// did not clear. This is the thing that does the clearing: what the gate has put together out of what it had, which is
// light and the bones of those it burned. After OG-088's gate-born (the Hollow: a thin figure under a halo-ring) and
// OG-073's Solas row (the skeleton with a halo of rays behind it).
//
// The body (drawn again in Session 3422; Michael, 23 Dec 2026: "the concept art had it with a wraith-like or skeletal
// figure ... for a boss, I think I'd want it to have that humanoid"): a gaunt figure of bone over three metres tall,
// hung in the air. A long skull with no mouth, a pit for each eye; arms too long by a third and hands of long
// fingers; a ribcage split down the front, and in it the light, seen through the cleft and between the ribs (the
// canon's rule for what a gate makes: a known shape built a little wrong, its glow at the seams). It has no legs:
// under a bronze girdle its spine runs on down through a torn shroud to a gold needle. The three rings of the first
// body are still its own and still how it speaks: the halo of a spine bent into a circle stands behind its skull, the
// toothed ring turns about its chest and the bronze band about its waist. Each blow is now a thing the figure does,
// and a shape of the rings with it.
//
// The fight is about where you stand and when (the session's brief). It keeps eleven to fifteen metres off and
//   - throws a bright BOLT (quicker since Session 3453, and aimed where one who keeps walking will be): its hands cup the light out of its chest and two rings close before it into an eye
//     turned on you, for a second. Step aside, or guard it.
//   - writes a BRAND on the floor under you, a ring or a line: one arm goes straight up, the halo lies flat over its skull, and the hand comes down. The
//     mark fills for a second and then burns whoever stands in it. No guard stops it: move, or roll through.
//     A line is written through where you are going, runs out along the floor and burns sooner (0.85 s; 3453).
//   - BLINKS when you close: it crosses its arms and bows, the rings fold in on the light for half a second, a thread of light runs to where it
//     will stand, and it is there, spent for a second with its rings slack. Run it down.
//   - answers one who has closed while the blink is spent with a FLARE: its arms go out and rise, the rings stack level and spin up, a ring
//     fills on the floor round it, and it burns. Step out and come back: it is slack for longer after. But whoever it burned has
//     FED it (Session 3821): it is not spent, its arms do not come down, and it burns again from where it hangs, sooner and
//     harder; and a third time, if they are still there. Arms down is over; arms up is not. (One who only clicked stood in the
//     flare, took the one light burn and had the opening after it all the same, and won four fights in ten.)
//   - answers one who stands still with a BEAM: both arms thrust out, the rings draw out along them into a barrel, a thread shows where the sweep
//     begins, and it comes across you. Guard it, roll through it, or be elsewhere. It is the longest opening after.
// The mark is seen only by one who has asked for warnings on the ground (`groundMarks`, game/ctx.js; Session 3633): without
// it the arm, the halo and the sound are the warning, and the floor is seen to burn.
// Under half its health the bolt is three and it blinks twice.
// Every number a first guess. It is made only where the jump-in `sentinel` sets its flag (actors/foes.js).
import { G, say, groundMarks } from '../game/ctx.js';
import { Builder, makeSkeleton, bodyMaterial } from './rig.js';
import { strike, targets } from '../game/combat.js';
import { Shots } from '../game/shots.js';
import { Zones } from '../world/collide.js';
import { steepAt } from './actor.js';
import { waterAt } from '../world/land.js';
import { clamp, damp, dampAngle, angDelta, smooth, sat, rng, TAU } from '../core/util.js';
import { S, flag } from '../game/state.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, E3 = THREE.Euler;
const _a = new V3(), _b = new V3(), _c = new V3(), _q = new Q4(), _q2 = new Q4(), _e = new E3(0, 0, 0, 'YXZ');
const CORE = 1.85, SIZE = 1.25, HANG = CORE * SIZE; /* how high the light hangs in the body as it is built; how much larger it is drawn; and so how high over the floor */
const LIGHT = [2.9, 2.3, 1.05], PALE = [3.2, 3.0, 2.3];

/* its row in KINDS (actors/foes.js). Two thirds of the keeper's health and none of its mail; it is hard to come at
   instead. `sight` is short of the jump-in's twenty metres, so that it is looked at before it wakes */
export const KIND = { hp: 320, power: 14, posture: 140, armor: 0, radius: 0.7, height: 3.6, mass: 3, walk: 1.2, run: 3.2, fight: 2.6, turn: 5, sight: 17, leash: 44, keep: 12, gap: [0.6, 1.1], moves: [], staggerDur: 2.4, parked: { within: 2.4, swung: 1.6, secs: 9, cools: 1, knock: 0.6, keeps: 0.5, earned: 1, missed: 0.8, steady: 0, trade: 1.8, far: false } /* `keeps` was 1 and the trade asked of shooters only: one who walked up and then clicked won every time (Session 3791) */, idle: 'stand', voice: 'sn_wake', dies: 'sn_die', bloodless: true, metal: true, name: 'The Clearing Light', unique: true, loot: [['ember', 1, 2]], gold: [0, 0], think: null };

/* where it stands and when it does what. `ring` to `far`: where it likes its mark; inside `shy` it gives ground.
   `arena`: how far from its post it will go by any means. `close`: a mark this near is blinked away from; `press`:
   or one that has struck it this many times by hand since it last blinked, an arrow or a dart counting `pressFar` of a blow. `still`: a mark that has kept within
   `stillR` metres of one place this long is swept (`stillK` of it under half health). The four clocks are how long
   each thing is spent after it is used; `fed` is what the flare burns at, and each that follows from one that burned somebody; `held` is how many blows by hand stop it before it has its footing; `slack` is how long it hangs open after each */
export const SEN = {
  ring: 11, far: 15.5, shy: 8.5, back: 2.8, side: 1.1, arena: 16, close: 4.6, press: 2, pressFar: 0.34, still: 2.4, stillR: 3, stillK: 0.8, held: 2,
  blinkCd: 4.8, novaCd: 4.5, beamCd: 8, brandCd: 4.2,
  slack: { blink: 0.9, nova: 1.3, beam: 1.5 }, fed: [1, 1.2, 2], hop: [9, 13], hopLeast: 6.5, again: 0.35, half: 0.5, quick: 0.75,
};
/* Michael, 23 Dec 2026, having fought it: "I think it's straight-line attack and magical orb shots should be a bit
   faster, they're pretty easy to avoid." So (Session 3453): the bolt flies at 20 where it flew at 14 and is aimed
   nearly all the way (0.95, from 0.45) to where its mark will be; the line burns 0.85 s after it is written, not
   1.15, is a little wider (1.3 from 1.15 each side) and is laid through where its mark will be in 0.7 s. One who
   keeps walking the same way is hit by both; one who turns back, stops or rolls when it throws is not. The tells
   before them are as they were */
/* the blows. A bolt is a shot (game/shots.js): it flies straight at `speed`, aimed `lead` of the way to where a mark
   that keeps its pace will be, and a guard, a turn or a roll answers it. Under half health three leave together,
   `spread` apart. What the floor does is not guarded (`unblockable`), only left or rolled through. The beam is
   guarded at a heavy blow's price and turned like an arrow: the one who turns it gains nothing but the miss */
const BOLT = { dmg: 1.0, post: 1.0, speed: 20, lead: 0.95, spread: 0.27, dart: true, heavy: true, shot: true, fall: 0, color: LIGHT, stop: 0.05 };
const BURN = { dmg: 1.3, post: 1.6, big: true, unblockable: true, parry: false, stop: 0.08 };
const SEAR = { dmg: 1.2, post: 1.6, big: true, unblockable: true, parry: false, stop: 0.08 };
const RAY = { dmg: 1.5, post: 2.0, big: true, shot: true, stop: 0.1 };
/* the moves: none has a blade (`noHit`), each does its one thing at `at`. The blink and the two big ones are not
   stopped by an ordinary blow (`armor`); a bolt or a brand is, which is what reaching it is worth. `fuse`: how long
   a mark on the floor fills before it burns. The beam is told for `at` seconds and crosses `arc` radians either side
   of where the mark stood, in the time from `at` to `end` */
export const MOVES = {
  bolt: { name: 'sn_bolt', pose: 'bolt', dur: 1.35, at: 0.9, noHit: true },
  brand: { name: 'sn_brand', pose: 'brand', dur: 1.15, at: 0.55, noHit: true, fuse: 1.15, r: 3.2, half: 1.3, past: 7, lineFuse: 0.85, lineLead: 0.7 },
  blink: { name: 'sn_blink', pose: 'blink', dur: 0.62, at: 0.55, noHit: true, armor: true },
  nova: { name: 'sn_nova', pose: 'nova', dur: 1.75, at: 1.1, noHit: true, armor: true, r: 4.8 },
  echo: { name: 'sn_echo', pose: 'echo', dur: 1.65, at: 1.0, noHit: true, armor: true, r: 4.8 },   /* the flare again, off what it burned */
  beam: { name: 'sn_beam', pose: 'beam', dur: 2.85, at: 1.0, end: 2.5, noHit: true, armor: true, arc: 0.9, len: 26 },
};

// ---- the body
/* A figure, since Session 3422: the chest is the root and holds the light, and everything hangs from it. The arms are
   built hanging straight down and the figure faces -z, its right hand at +x (actors/rig.js) */
const SH = 0.27, ARM = 0.55, FORE = 0.53;
const BONES = [['core', null, 0, CORE, 0], ['halo', 'core', 0, CORE, 0], ['mid', 'core', 0, CORE, 0], ['inner', 'core', 0, CORE, 0], ['cage', 'core', 0, CORE, 0],
  ['neck', 'core', 0, CORE + 0.4, 0.07], ['head', 'neck', 0, CORE + 0.54, 0.04],
  ['armR', 'core', SH, CORE + 0.33, 0.03], ['foreR', 'armR', SH, CORE + 0.33 - ARM, 0.03], ['handR', 'foreR', SH, CORE + 0.33 - ARM - FORE, 0.03],
  ['armL', 'core', -SH, CORE + 0.33, 0.03], ['foreL', 'armL', -SH, CORE + 0.33 - ARM, 0.03], ['handL', 'foreL', -SH, CORE + 0.33 - ARM - FORE, 0.03],
  ['tail', 'core', 0, CORE - 0.5, 0], ['tail2', 'tail', 0, CORE - 0.83, 0], ['tail3', 'tail2', 0, CORE - 1.16, 0]];
/* a ring in the plane across z, about the light: R its radius, r its section's, `deep` how much deeper than thick */
function loop(B, R, r, n, m, col, w, deep = 1) {
  const base = B.pos.length / 3;
  for (let i = 0; i < n; i++) { const a = i / n * TAU, ca = Math.cos(a), sa = Math.sin(a); for (let k = 0; k < m; k++) { const b = k / m * TAU, rr = R + Math.cos(b) * r; B.vert(ca * rr, CORE + sa * rr, Math.sin(b) * r * deep, typeof col === 'function' ? col(i) : col, w); } }
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const i1 = (i + 1) % n, k1 = (k + 1) % m, A = base + i * m + k, Bq = base + i1 * m + k, C = base + i * m + k1, D = base + i1 * m + k1; B.ind.push(A, Bq, C, Bq, D, C); }
}
/* a limb, a rib or a strip of cloth along a bent line: each point {p, r, r2, c, w}, its section turned to follow the
   line. `up` is what the section's wide axis (r) lies across; r2, if given, is how thick it is the other way */
function sweep(B, pts, o = {}) {
  const seg = o.seg || 5, up = o.up || [0, 1, 0], base = B.pos.length / 3, n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)].p, b = pts[Math.min(n - 1, i + 1)].p, q = pts[i];
    let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    let ax = ty * up[2] - tz * up[1], ay = tz * up[0] - tx * up[2], az = tx * up[1] - ty * up[0], al = Math.hypot(ax, ay, az);
    if (al < 0.05) { ax = 0; ay = tz; az = -ty; al = Math.hypot(ax, ay, az) || 1; }
    ax /= al; ay /= al; az /= al;
    const bx = ay * tz - az * ty, by = az * tx - ax * tz, bz = ax * ty - ay * tx, r1 = q.r, r2 = q.r2 === undefined ? q.r : q.r2;
    for (let k = 0; k < seg; k++) { const th = k / seg * TAU, c = Math.cos(th) * r1, s = Math.sin(th) * r2; B.vert(q.p[0] + ax * c + bx * s, q.p[1] + ay * c + by * s, q.p[2] + az * c + bz * s, q.c, q.w); }
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) { const k1 = (k + 1) % seg, A = base + i * seg + k, Bq = base + (i + 1) * seg + k, C = base + i * seg + k1, D = base + (i + 1) * seg + k1; B.ind.push(A, Bq, C, Bq, D, C); }
}
/* what is built next is built lying out along +x from the light, and turned by `a` about z */
const turned = (a) => { const c = Math.cos(a), s = Math.sin(a); return (x, y, z) => [x * c - y * s, CORE + x * s + y * c, z]; };
export function buildSentinel() {
  const B = new Builder(BONES), bone = 0xd2c8ac, joint = 0x8d8266, pale = 0xece5cf, bronze = 0x6f5a2c, dark = 0x2e2613, gold = 0xc39b47;
  const pit = 0x0d0a07, cloth = 0x4c4539, fold = 0x2f2a22, hem = 0x7d6a45;
  const U = [0, 1, 0], V = [0, 0, 1], C = ['core', 1], K = ['cage', 1], N = ['neck', 1], H = ['head', 1];
  /* the halo: a spine bent into a ring, a knuckle of bone every fifteen degrees, and a ray out of every second one,
     long and short by turns, each tipped in gold. It stands behind the skull */
  loop(B, 1.02, 0.036, 48, 6, bone, ['halo', 1]);
  for (let i = 0; i < 24; i++) {
    B.xf = turned(i / 24 * TAU);
    B.ellipsoid([1.02, 0, 0], [0.062, 0.078, 0.066], i % 2 ? joint : bone, ['halo', 1], { ws: 6, hs: 4 });
    if (i % 2 === 0) { const L = i % 4 ? 0.22 : 0.52; B.tube([{ p: [1.06, 0, 0], ru: 0.036, rv: 0.03, w: ['halo', 1], c: bone }, { p: [1.06 + L * 0.5, 0, 0], ru: 0.02, rv: 0.017, w: ['halo', 1], c: pale }, { p: [1.06 + L, 0, 0], ru: 0.003, rv: 0.003, w: ['halo', 1], c: gold }], { u: U, v: V, seg: 5 }); }
    else B.box([0.955, 0, 0], [0.03, 0.02, 0.014], pale, ['halo', 1]);
  }
  /* the band: old bronze, deeper than it is thick, with a mark cut in it every so often. It turns about the waist */
  B.xf = null; loop(B, 0.78, 0.022, 40, 6, (i) => (i % 5 === 0 ? dark : bronze), ['mid', 1], 3.2);
  for (let i = 0; i < 16; i++) { B.xf = turned((i + 0.5) / 16 * TAU); B.box([0.805, 0, 0], [0.012, 0.022, 0.078], gold, ['mid', 1]); }
  /* the small ring, and its teeth: eighteen, long and short, all pointing in at the light. It turns about the chest */
  B.xf = null; loop(B, 0.54, 0.03, 32, 6, bone, ['inner', 1]);
  for (let i = 0; i < 18; i++) { B.xf = turned(i / 18 * TAU); const L = i % 3 ? 0.1 : 0.17; B.tube([{ p: [0.53, 0, 0], ru: 0.026, rv: 0.022, w: ['inner', 1], c: joint }, { p: [0.53 - L * 0.5, 0, 0], ru: 0.017, rv: 0.014, w: ['inner', 1], c: pale }, { p: [0.53 - L, 0, 0], ru: 0.002, rv: 0.002, w: ['inner', 1], c: pale }], { u: U, v: V, seg: 5 }); }
  B.xf = null;
  /* the spine, from the nape to where the tail takes it up: it bows back behind the light */
  const sz = (y) => { const t = sat((y - (CORE - 0.5)) / 0.9); return 0.19 * Math.sin(Math.PI * t) ** 0.8 * (1 - 0.35 * t) + 0.07 * t; };
  for (let i = 0; i < 11; i++) { const y = CORE - 0.44 + i * 0.082, z = sz(y), w = y > CORE + 0.36 ? N : C; B.ellipsoid([0, y, z], [0.05, 0.034, 0.046], i % 2 ? joint : bone, w, { ws: 7, hs: 4 }); B.box([0, y, z + 0.055], [0.011, 0.024, 0.03], pale, w); }
  /* the ribs: eight pairs. The upper three meet in a short breastbone; the rest stop short of one another, wider
     apart as they go down, and it is through that cleft and between them that the light is seen */
  const RX = [0.15, 0.2, 0.232, 0.25, 0.252, 0.24, 0.215, 0.18], RZ = [0.13, 0.155, 0.17, 0.176, 0.176, 0.17, 0.16, 0.14], END = [0.97, 0.955, 0.94, 0.88, 0.83, 0.76, 0.66, 0.54];
  for (let i = 0; i < 8; i++) for (const sg of [1, -1]) {
    const y0 = CORE + 0.3 - i * 0.082, pts = [], n = 9, e = END[i] * Math.PI;
    for (let j = 0; j <= n; j++) { const ph = 0.14 + (e - 0.14) * j / n, t = j / n; pts.push({ p: [sg * RX[i] * Math.sin(ph), y0 - 0.075 * (1 - Math.cos(ph)) / 2 + 0.03 * t * t * (i > 4 ? 1 : 0), 0.035 + RZ[i] * Math.cos(ph)], r: j === n ? 0.004 : 0.021 - 0.007 * t, r2: j === n ? 0.004 : 0.014 - 0.004 * t, c: j % 2 ? bone : j > 6 ? pale : joint, w: K }); }
    sweep(B, pts, { seg: 5 });
  }
  sweep(B, [{ p: [0, CORE + 0.34, -0.085], r: 0.045, r2: 0.014, c: bone, w: K }, { p: [0, CORE + 0.22, -0.125], r: 0.034, r2: 0.014, c: joint, w: K }, { p: [0, CORE + 0.1, -0.14], r: 0.02, r2: 0.01, c: bone, w: K }, { p: [0, CORE + 0.03, -0.14], r: 0.003, r2: 0.003, c: pale, w: K }], { up: [0, 0, 1] });
  /* a girdle of old bronze where the ribs end, for there is nothing under it to hold the cloth */
  B.ellipsoid([0, CORE - 0.42, 0.02], [0.17, 0.04, 0.14], bronze, C, { ws: 10, hs: 4 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; B.box([Math.cos(a) * 0.17, CORE - 0.42, 0.02 + Math.sin(a) * 0.14], [0.014, 0.03, 0.014], gold, C, -a); }
  /* the shoulders and the arms: too long by a third, the forearm two thin bones, the hand five fingers each the
     length of a hand */
  for (const sg of [1, -1]) {
    const A = [sg > 0 ? 'armR' : 'armL', 1], F = [sg > 0 ? 'foreR' : 'foreL', 1], Hd = [sg > 0 ? 'handR' : 'handL', 1], x = sg * SH, z = 0.03, ys = CORE + 0.33, ye = ys - ARM, yw = ye - FORE;
    sweep(B, [{ p: [sg * 0.025, CORE + 0.32, -0.1], r: 0.022, c: joint, w: C }, { p: [sg * 0.15, CORE + 0.36, -0.06], r: 0.018, c: bone, w: C }, { p: [x, ys + 0.02, z], r: 0.026, c: bone, w: C }], { seg: 5 });
    B.ellipsoid([sg * 0.16, CORE + 0.2, 0.2], [0.085, 0.12, 0.018], bone, C, { ws: 6, hs: 4 }); /* the shoulder blade */
    B.ellipsoid([x, ys, z], [0.058, 0.058, 0.058], joint, C, { ws: 7, hs: 5 });
    B.tube([{ p: [x, ys - 0.02, z], ru: 0.036, rv: 0.034, w: A, c: bone }, { p: [x, ys - 0.2, z], ru: 0.022, rv: 0.022, w: A, c: pale }, { p: [x, ye + 0.08, z], ru: 0.023, rv: 0.023, w: A, c: bone }, { p: [x, ye, z], ru: 0.036, rv: 0.032, w: A, c: joint }], { seg: 6 });
    B.ellipsoid([x, ye, z], [0.042, 0.04, 0.042], joint, F, { ws: 6, hs: 4 });
    for (const o of [-1, 1]) B.tube([{ p: [x + o * 0.017, ye - 0.02, z], ru: 0.017, rv: 0.017, w: F, c: bone }, { p: [x + o * 0.022, ye - 0.26, z], ru: 0.012, rv: 0.012, w: F, c: pale }, { p: [x + o * 0.014, yw, z], ru: 0.016, rv: 0.016, w: F, c: joint }], { seg: 5 });
    B.ellipsoid([x, yw, z], [0.036, 0.026, 0.026], joint, Hd, { ws: 6, hs: 4 });
    B.box([x, yw - 0.055, z], [0.04, 0.045, 0.012], bone, Hd);
    for (let j = 0; j < 4; j++) { const o = j - 1.5, L = [0.27, 0.32, 0.3, 0.23][j], sp = o * 0.11 * sg, fx = x + o * 0.022 * sg, y1 = yw - 0.1; sweep(B, [{ p: [fx, y1, z], r: 0.013, c: joint, w: Hd }, { p: [fx + sp * L * 0.4, y1 - L * 0.4, z - 0.012], r: 0.01, c: bone, w: Hd }, { p: [fx + sp * L * 0.75, y1 - L * 0.74, z - 0.045], r: 0.008, c: pale, w: Hd }, { p: [fx + sp * L, y1 - L, z - 0.1], r: 0.0015, c: pale, w: Hd }], { seg: 4, up: [0, 0, 1] }); }
    sweep(B, [{ p: [x - sg * 0.035, yw - 0.03, z - 0.01], r: 0.014, c: joint, w: Hd }, { p: [x - sg * 0.085, yw - 0.1, z - 0.04], r: 0.01, c: bone, w: Hd }, { p: [x - sg * 0.1, yw - 0.19, z - 0.085], r: 0.0015, c: pale, w: Hd }], { seg: 4, up: [0, 0, 1] });
  }
  /* the neck and the skull: long, narrow, a face with no mouth to it: two pits, a slit, and a chin drawn down to a point */
  for (let i = 0; i < 3; i++) { const y = CORE + 0.43 + i * 0.05; B.ellipsoid([0, y, 0.065 - i * 0.012], [0.036, 0.026, 0.036], i % 2 ? bone : joint, N, { ws: 6, hs: 4 }); }
  const HY = CORE + 0.7, big = 1.28, py0 = CORE + 0.5; B.xf = (x, y, z) => [x * big, py0 + (y - py0) * big, 0.03 + (z - 0.03) * big]; /* the skull a quarter larger than it was drawn: it is read from twenty metres */
  B.ellipsoid([0, HY, 0.035], [0.1, 0.13, 0.125], pale, H, { ws: 10, hs: 7 });
  B.tube([{ p: [0, HY + 0.01, -0.035], ru: 0.088, rv: 0.07, w: H, c: bone }, { p: [0, HY - 0.08, -0.05], ru: 0.074, rv: 0.062, w: H, c: bone }, { p: [0, HY - 0.17, -0.055], ru: 0.05, rv: 0.046, w: H, c: joint }, { p: [0, HY - 0.26, -0.06], ru: 0.026, rv: 0.026, w: H, c: bone }, { p: [0, HY - 0.3, -0.062], ru: 0.004, rv: 0.004, w: H, c: pale }], { seg: 8 });
  B.box([0, HY - 0.005, -0.098], [0.082, 0.013, 0.016], pale, H);
  for (const sg of [1, -1]) { B.ellipsoid([sg * 0.04, HY - 0.045, -0.092], [0.028, 0.034, 0.022], pit, H, { ws: 7, hs: 5 }); B.box([sg * 0.078, HY - 0.085, -0.07], [0.012, 0.03, 0.03], joint, H); }
  B.box([0, HY - 0.115, -0.106], [0.009, 0.028, 0.008], pit, H); B.xf = null;
  /* the shroud: a short collar; three long strips down the back; and from the girdle a skirt of them about the tail,
     which is all it has for legs: nine vertebrae on a cord, and the gold needle the length of a forearm */
  const tw = (y) => (y > CORE - 0.72 ? ['tail', 1] : y > CORE - 1.05 ? ['tail2', 1] : ['tail3', 1]), tw2 = (y) => (y > CORE - 0.46 ? C : tw(y));
  B.tube([{ p: [0, CORE + 0.44, 0.06], ru: 0.07, rv: 0.07, w: N, c: fold }, { p: [0, CORE + 0.4, 0.05], ru: 0.13, rv: 0.12, w: C, c: cloth }, { p: [0, CORE + 0.355, 0.04], ru: 0.2, rv: 0.15, w: C, c: cloth }, { p: [0, CORE + 0.31, 0.04], ru: 0.215, rv: 0.16, w: C, c: hem }], { seg: 10, cap: false });
  for (let k = 0; k < 3; k++) { const x = (k - 1) * 0.105, L = [0.95, 1.3, 0.8][k], pts = []; for (let j = 0; j <= 6; j++) { const t = j / 6, y = CORE + 0.34 - L * t; pts.push({ p: [x * (1 + 0.3 * t), y, 0.19 + 0.09 * Math.sin(Math.PI * Math.min(1, t * 1.6)) + (y < CORE - 0.4 ? 0.05 : 0)], r: j === 6 ? 0.004 : 0.05 - 0.012 * t, r2: 0.006, c: j === 6 ? hem : j % 2 ? cloth : fold, w: tw2(y) }); } sweep(B, pts, { seg: 4, up: [0, 0, 1] }); }
  B.tube([{ p: [0, CORE - 0.4, 0.02], ru: 0.13, rv: 0.11, w: C, c: fold }, { p: [0, CORE - 0.62, 0.01], ru: 0.165, rv: 0.14, w: ['tail', 1], c: cloth }, { p: [0, CORE - 0.95, 0], ru: 0.125, rv: 0.105, w: ['tail2', 1], c: fold }, { p: [0, CORE - 1.25, 0], ru: 0.07, rv: 0.06, w: ['tail3', 1], c: cloth }, { p: [0, CORE - 1.4, 0], ru: 0.03, rv: 0.028, w: ['tail3', 1], c: fold }], { seg: 9, cap: false });
  for (let k = 0; k < 9; k++) {
    const a = k / 9 * TAU + 0.2, ca = Math.cos(a), sa = Math.sin(a), L = [0.95, 0.6, 1.1, 0.75, 1.0, 0.55, 1.15, 0.7, 0.9][k], pts = [];
    for (let j = 0; j <= 6; j++) { const t = j / 6, y = CORE - 0.4 - L * t, r = 0.165 + 0.07 * Math.sin(Math.PI * Math.min(1, t * 1.4)) - 0.13 * t; pts.push({ p: [ca * r * 1.1, y, 0.02 + sa * r * 0.92], r: j === 6 ? 0.004 : 0.062 - 0.03 * t, r2: 0.006, c: j === 6 ? hem : (j + k) % 2 ? cloth : fold, w: tw2(y) }); }
    sweep(B, pts, { seg: 4, up: [ca, 0, sa] });
  }
  B.tube([CORE - 0.46, CORE - 0.75, CORE - 1.05, CORE - 1.42].map((y) => ({ p: [0, y, 0], ru: 0.016, rv: 0.016, w: tw(y), c: dark })), { u: [1, 0, 0], v: [0, 0, 1], seg: 4 });
  for (let i = 0; i < 9; i++) { const y = CORE - 0.56 - i * 0.105, r = 0.078 - i * 0.005; B.ellipsoid([0, y, 0], [r, 0.04, r * 0.85], i % 2 ? joint : bone, tw(y), { ws: 7, hs: 4 }); B.box([0, y, r * 0.9], [0.012, 0.03, 0.03], pale, tw(y)); }
  B.tube([{ p: [0, CORE - 1.43, 0], ru: 0.03, rv: 0.03, w: ['tail3', 1], c: bronze }, { p: [0, CORE - 1.5, 0], ru: 0.022, rv: 0.022, w: ['tail3', 1], c: gold }, { p: [0, CORE - 1.76, 0], ru: 0.002, rv: 0.002, w: ['tail3', 1], c: gold }], { u: [1, 0, 0], v: [0, 0, 1], seg: 5 });
  const skel = makeSkeleton(BONES), mesh = new THREE.SkinnedMesh(B.geometry(), bodyMaterial());
  mesh.add(skel.root); mesh.bind(new THREE.Skeleton(skel.list)); mesh.castShadow = true; mesh.receiveShadow = false; mesh.frustumCulled = false;
  const root = new THREE.Group(); root.add(mesh); root.rotation.order = 'YXZ'; root.scale.setScalar(SIZE);
  return { root, mesh, bones: skel.bones, list: skel.list };
}

/* light drawn as light: added to what is behind it and brighter than white, so that the bloom takes it (render/post.js) */
const lit = (c, k = 1) => { const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }); m.color.setRGB(c[0] * k, c[1] * k, c[2] * k); return m; };
let seedGeo = null, discGeo = null, hoopGeo = null, flatGeo = null, rodGeo = null, haloTex = null;
function shapes() {
  if (seedGeo) return;
  seedGeo = new THREE.IcosahedronGeometry(1, 2);
  discGeo = new THREE.CircleGeometry(1, 48); discGeo.rotateX(-Math.PI / 2);
  hoopGeo = new THREE.RingGeometry(0.955, 1, 64); hoopGeo.rotateX(-Math.PI / 2);
  flatGeo = new THREE.PlaneGeometry(1, 1); flatGeo.rotateX(-Math.PI / 2);
  rodGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true); rodGeo.rotateX(-Math.PI / 2); rodGeo.translate(0, 0, -0.5); /* along -z from its origin */
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.15, 'rgba(255,255,255,0.45)'); g.addColorStop(0.4, 'rgba(255,255,255,0.1)'); g.addColorStop(0.75, 'rgba(255,255,255,0.016)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128); haloTex = new THREE.CanvasTexture(cv);
}

/* how the rings lie for each thing it does: for each of the three, where it is from the light (x, y, z), how it is
   turned (about x, then y), and its size. `FREE` is where each turns when it does nothing: the halo upright behind
   the skull, the band about the waist, the toothed ring about the chest, the last two each on a tilted axis */
const RINGS = ['halo', 'mid', 'inner'];
const FREE = [[0, 0.66, 0.2, 0.5], [0, -0.5, 0, 0.62], [0, -0.02, 0.02, 0.84]];
const POSE = {
  bolt: [[0, 0.66, 0.2, -0.1, 0, 0.58], [0, 0, -0.44, 0, 0, 0.4], [0, 0, -0.5, 0, 0, 0.48]],
  brand: [[0, 1.0, 0, 1.5708, 0, 0.72], [0, -0.5, 0, 1.5708, 0, 0.66], [0, -1.42, 0, 1.5708, 0, 0.62]],
  blink: [[0, 0, 0, 0, 0, 0.3], [0, 0, 0, 1.5708, 0, 0.34], [0, 0, 0, 0, 1.5708, 0.4]],
  nova: [[0, -1.05, 0, 1.5708, 0, 1.12], [0, -0.45, 0, 1.5708, 0, 1.1], [0, 1.12, 0, 1.5708, 0, 0.95]],
  beam: [[0, 0, -0.85, 0, 0, 0.44], [0, 0, -1.25, 0, 0, 0.5], [0, 0, -1.65, 0, 0, 0.6]],
  stagger: [[0.14, 0.3, 0.3, 0.9, 0.4, 0.5], [-0.1, -0.75, 0, 1.2, 1.2, 0.62], [0.05, -0.35, 0.1, 1.2, -0.5, 0.84]],
  slack: [[0, 0.42, 0.3, 0.45, 0.2, 0.5], [0, -0.72, 0, 1.3, 0.9, 0.62], [0, -0.3, 0.02, 1.4, -0.4, 0.84]],
};
const LIE = [[-0.75, 0.3, 0.35], [0.7, -0.35, -0.2], [0.1, -0.75, 0.9]]; /* where each ring comes to lie when it has fallen, and how turned */
/* what the arms do for each thing: [the upper arm forward, turned in, out from the side; the elbow; the wrist], the
   right arm's, and the left the same in a mirror. A blow's tell is first of all a shape of these, read from twenty
   metres: hands cupped before the chest (the bolt), one arm straight up (the brand), arms crossed (the blink), arms
   out and rising (the flare), both arms thrust at you (the beam) */
const ARMS = {
  sleep: [0.06, 0, 0.07, 0.12, 0.1], wake: [0.14, 0.12, 0.2, 0.42, 0.2],
  cup: [0.62, 0.6, 0.36, 1.62, 0.3], loose: [1.25, 0.1, 0.5, 0.25, -0.7],
  up: [3.0, 0, 0.1, 0.12, 0.1], down: [0.95, 0.1, 0.06, 0.1, 0.5], held: [0.45, 0.9, 0.05, 1.95, 0.2],
  cross: [0.6, 1.05, -0.05, 2.25, 0.3], out: [0, 0, 1.45, 0.12, 0], high: [0, 0, 2.45, 0.2, -0.3], drop: [0.35, 0, 0.55, 0.5, 0.3],
  thrust: [1.42, 0.16, 0.12, 0.22, -1.1], limp: [0.04, 0, 0.04, 0.08, 0.2], reel: [-0.25, 0, 0.5, 0.7, 0.4], dead: [0.1, 0, 0.75, 0.3, 0.2],
};
const mixA = (out, a, b, t) => { for (let i = 0; i < 5; i++) out[i] = a[i] + (b[i] - a[i]) * t; return out; };
const _R = [0, 0, 0, 0, 0], _L = [0, 0, 0, 0, 0], _qc = new Q4(), _p = new V3();

export class SentinelAnim {
  constructor(rig, f, r = Math.random) {
    shapes();
    this.rig = rig; this.b = rig.bones; this.root = rig.root; this.f = f; this.t = r() * 9; this.bob = r() * TAU;
    this.spin = [r() * TAU, r() * TAU, r() * TAU]; this.rate = 1; this.k = 1; this.kv = 0; this.lean = { x: 0, z: 0 }; this.fl = { x: 0, z: 0, vx: 0, vz: 0, w: 0 }; this.dip = 0; this.rise = 0; this.size = 1; this.fell = [0, 0, 0];
    this.q = RINGS.map(() => new Q4()); this.p = RINGS.map((n, i) => new V3(FREE[i][0], FREE[i][1], FREE[i][2])); this.s = FREE.map((o) => o[3]);
    this.aR = ARMS.sleep.slice(); this.aL = ARMS.sleep.slice(); this.hd = { x: -0.3, y: 0 }; this.pitch = 0; this.draw = 0; this.open = 1;
    /* the light itself: a seed, and a soft round of it that faces whoever looks. It lies in the chest, behind the ribs */
    this.seed = new THREE.Mesh(seedGeo, lit(PALE, 1.4)); this.seed.scale.set(0.1, 0.16, 0.1); this.b.core.add(this.seed);
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.glow.material.color.setRGB(LIGHT[0], LIGHT[1], LIGHT[2]); this.glow.scale.setScalar(1.5); this.b.core.add(this.glow);
    /* and a point of it far back in each pit of the face: small, so that the bloom makes a spark of each and no more */
    this.eyeM = lit(LIGHT, 0.3); this.eyes = [1, -1].map((sg) => { const m = new THREE.Mesh(seedGeo, this.eyeM); m.scale.setScalar(0.009); m.position.set(sg * 0.051, 0.158, -0.198); this.b.head.add(m); return m; });
    /* the beam: a rod of light and a wider, fainter one about it; and the thread that tells it */
    this.beam = new THREE.Group(); this.rod = new THREE.Mesh(rodGeo, lit(PALE, 2)); this.sheath = new THREE.Mesh(rodGeo, lit(LIGHT, 0.16)); this.beam.add(this.rod, this.sheath); this.beam.visible = false; this.beam.rotation.order = 'YXZ'; G.scene.add(this.beam);
    rig.mesh.material.userData.glow.value.setRGB(0.012, 0.009, 0.004);
    /* and it lights the floor it hangs over, as a fire does (game/play.js reads `G.fx.fires`) */
    this.lamp = { x: f.pos.x, y: f.pos.y + HANG, z: f.pos.z, r: 0.75, ring: true, color: [1.0, 0.86, 0.58], zone: f.zone };
  }
  flinch(dx, dz, k = 1) { this.fl.vx += dx * 3.2 * k; this.fl.vz += dz * 3.2 * k; this.fl.w = Math.min(1.5, this.fl.w + 0.5 * k); }
  /* where the light is: the chest. Its blows leave from here, whatever the arms do (the bolt is drawn out of the ribs
     to the hands, half a metre before it, which is where the shot is made) */
  head(out) { return out.setFromMatrixPosition(this.b.core.matrixWorld); }
  hand(side, out) { return out.setFromMatrixPosition((side < 0 ? this.b.handL : this.b.handR).matrixWorld); }
  /* shown or not: the light, and the lamp it is to the floor */
  show(on) { const F = G.fx && G.fx.fires; if (!F) return; const i = F.indexOf(this.lamp); if (on && i < 0) F.push(this.lamp); else if (!on && i >= 0) F.splice(i, 1); }
  dispose() { this.show(false); this.beam.parent?.remove(this.beam); this.rod.material.dispose(); this.sheath.material.dispose(); this.seed.material.dispose(); this.glow.material.dispose(); this.eyeM.dispose(); }
  update(dt, s) {
    const b = this.b, f = this.f, sn = f.sn, A = s.action, pose = A ? A.def.pose : null; this.t += dt;
    const dead = s.mode === 'dead', stag = s.mode === 'stagger', slack = !dead && !stag && !A && G.t < sn.slackT, half = sn.phase2;
    /* how fast the rings turn, how bright the light is, how high it hangs; and what the figure does: its arms (R, L),
       how its head is bowed (hx; up is more) and whether it looks at its mark, how its chest is pitched, how far the
       light is drawn out before it (draw), how far the ribs stand open */
    let rate = s.alert ? (half ? 3.4 : 2.2) : 1, bright = s.alert ? 1 : 0.7, hover = 0, size = 1, key = null, u = 0;
    let R = s.alert ? ARMS.wake : ARMS.sleep, L = R, hx = s.alert ? 0 : -0.32, look = s.alert ? 1 : 0, pitch = 0, draw = 0, open = 1, quick = 9;
    if (dead) { rate = 0; bright = 0; key = 'slack'; u = 1; R = L = ARMS.dead; hx = 0.25; look = 0; quick = 5; }
    else if (stag) { rate = 0.25; bright = 0.22 + 0.08 * Math.sin(this.t * 23); hover = -0.75; key = 'stagger'; u = 1; R = L = ARMS.reel; hx = -0.75; look = 0; pitch = -0.5; quick = 7; }
    else if (pose === 'bolt') {
      /* the hands come up and cup the light out of the chest; the rings close before it into one eye; it is thrown */
      const d = A.def, w = smooth(0, d.at * 0.75, A.t), gone = smooth(d.at, d.at + 0.08, A.t), rec = gone * (1 - smooth(d.at + 0.1, d.dur, A.t));
      key = 'bolt'; u = w * (1 - smooth(d.at + 0.15, d.dur, A.t)); rate = 0.3; bright = 1 + 1.6 * w * w * (1 - smooth(d.at, d.at + 0.12, A.t)); this.rec = rec;
      R = L = mixA(_R, mixA(_R, ARMS.wake, ARMS.cup, smooth(0, d.at * 0.6, A.t)), ARMS.loose, gone); hx = -0.14; pitch = -0.1 + 0.22 * rec; draw = w * (1 - gone); quick = 14;
    } else if (pose === 'brand') {
      /* one arm goes straight up, the halo lies flat over the skull, and the hand comes down to point at the floor */
      const d = A.def, w = smooth(0, d.at * 0.8, A.t), fall = smooth(d.at - 0.14, d.at + 0.04, A.t);
      key = 'brand'; u = w * (1 - smooth(d.at + 0.3, d.dur, A.t)); rate = 0.5; hover = -0.42 * u; bright = 1 + 0.5 * w;
      R = mixA(_R, ARMS.up, ARMS.down, fall); L = ARMS.held; hx = 0.3 - 0.75 * fall; pitch = 0.08 - 0.25 * fall; quick = 14;
    } else if (pose === 'blink') {
      /* it folds: arms crossed on the ribs, skull down, the rings in on the light */
      const d = A.def; key = 'blink'; u = smooth(0, d.at * 0.8, A.t); rate = 2 + 14 * u; bright = 1 + 2.2 * u; size = 1 - 0.25 * u;
      R = L = ARMS.cross; hx = -0.7; look = 0; pitch = -0.32; open = 0.9; quick = 16;
    } else if (pose === 'nova') {
      /* the arms go out to either side and rise as the rings spin up, the skull back; and come down as it burns */
      const d = A.def, w = smooth(0, 0.4, A.t), out = smooth(d.at + 0.1, d.dur, A.t), up = sat(A.t / d.at), burnt = smooth(d.at - 0.05, d.at + 0.1, A.t);
      key = 'nova'; u = w * (1 - out); rate = 1 + 9 * up * (1 - out); hover = 0.42 * u; bright = 1 + 1.7 * up ** 2 * (1 - smooth(d.at, d.at + 0.25, A.t));
      R = L = mixA(_R, mixA(_R, ARMS.out, ARMS.high, smooth(0.25, 1, up)), ARMS.drop, burnt); hx = 0.55 * w * (1 - burnt) - 0.3 * burnt; look = 0; pitch = 0.2 * w * (1 - burnt) - 0.2 * burnt; open = 1 + 0.16 * up * (1 - burnt); quick = 12;
    } else if (pose === 'echo') {
      /* fed: its arms are still up, and shake; the rings never slowed; it draws itself higher, and burns. Only then do they come down */
      const d = A.def, out = smooth(d.at + 0.1, d.dur, A.t), up = sat(A.t / d.at), burnt = smooth(d.at - 0.05, d.at + 0.1, A.t);
      key = 'nova'; u = 1 - out; rate = 8 + 8 * up * (1 - out); hover = (0.42 + 0.3 * up) * u; bright = 1.5 + 1.6 * up ** 2 * (1 - smooth(d.at, d.at + 0.25, A.t));
      R = L = mixA(_R, ARMS.high, ARMS.drop, burnt); hx = 0.6 * (1 - burnt) - 0.3 * burnt; look = 0; pitch = 0.24 * (1 - burnt) - 0.2 * burnt; open = 1.1 + 0.16 * up * (1 - burnt); quick = 14; if (!burnt) this.fl.w = Math.max(this.fl.w, 0.35 * up);
    } else if (pose === 'beam') {
      /* both arms thrust out at where the sweep will begin, and the rings draw out along them into a barrel */
      const d = A.def, w = smooth(0, 0.5, A.t), out = smooth(d.end, d.dur, A.t);
      key = 'beam'; u = w * (1 - out); rate = 0.4 + 5 * smooth(d.at - 0.2, d.at, A.t) * (1 - out); bright = 1 + 1.4 * sat(A.t / d.at) * (1 - out);
      R = L = mixA(_R, ARMS.thrust, ARMS.limp, out); hx = -0.06 - 0.4 * out; look = 0; pitch = -0.13 * u; open = 1 + 0.08 * u; quick = 12;
    } else if (slack) { key = 'slack'; u = smooth(0, 0.3, sn.slackT - G.t); rate = 0.3; bright = 0.45; hover = -0.22 * u; R = L = ARMS.limp; hx = -0.62; look = 0; pitch = -0.24; quick = 8; }
    /* just arrived out of a blink: the rings open out past their size and settle */
    const since = G.t - sn.cameT; if (!dead && since >= 0 && since < 0.5) size *= 0.3 + 0.7 * smooth(0, 0.28, since) + 0.18 * Math.sin(Math.PI * sat(since / 0.5));
    this.rate = damp(this.rate, rate, 6, dt); this.kv = damp(this.kv, bright, 12, dt); this.size = damp(this.size, size, 16, dt);
    this.dip = damp(this.dip, hover, stag ? 5 : 7, dt);
    for (let i = 0; i < 3; i++) this.spin[i] += dt * this.rate * [0.5, 0.85, -1.25][i];
    /* struck, it is knocked off its place and swings back; its rings shiver */
    const fl = this.fl; fl.vx += (-fl.x * 90 - fl.vx * 9) * dt; fl.vz += (-fl.z * 90 - fl.vz * 9) * dt; fl.x += fl.vx * dt; fl.z += fl.vz * dt; fl.w = Math.max(0, fl.w - dt * 2.2);
    /* it leans the way it goes, and its tail trails */
    const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), lx = s.vx * cy - s.vz * sy, lz = s.vx * sy + s.vz * cy;
    this.lean.x = damp(this.lean.x, clamp(lz * 0.06, -0.3, 0.3), 4, dt); this.lean.z = damp(this.lean.z, clamp(-lx * 0.06, -0.3, 0.3), 4, dt);
    this.pitch = damp(this.pitch, pitch, quick * 0.7, dt); this.draw = damp(this.draw, draw, 12, dt); this.open = damp(this.open, open, 8, dt);
    const bob = dead ? 0 : Math.sin(this.t * 1.3 + this.bob) * 0.07 * (stag ? 0.3 : 1);
    this.root.position.set(s.x + fl.x * 0.12, s.y, s.z + fl.z * 0.12); this.root.rotation.set(0, s.yaw, 0);
    /* dead: the light goes out, and what it held up comes down: the figure goes over backward about the needle's
       point, like a thing unhooked, and lies face up; each ring drops where it hung */
    let coreY = CORE + this.dip + bob, coreZ = 0, over = 0;
    if (dead) {
      const tt = Math.max(0, s.u - 0.35), top = CORE + this.dip - 0.09; over = Math.min(1.5, 5.5 * tt * tt); if (over >= 1.5) over = 1.5 - 0.05 * Math.exp(-(tt - 0.522) * 9) * Math.abs(Math.sin((tt - 0.522) * 16));
      coreY = Math.max(0.2, 0.09 + top * Math.cos(over)); coreZ = top * Math.sin(over) * sat(over * 3);
      this.kv = Math.max(0, 1.6 * (1 - s.u / 0.5)) * (0.6 + 0.4 * Math.sin(s.u * 60));
    }
    b.core.position.set(0, coreY, coreZ); b.core.rotation.set(this.lean.x + this.pitch + over + fl.z * 0.25, 0, this.lean.z - fl.x * 0.25);
    b.cage.scale.set(this.open * (1 + 0.012 * Math.sin(this.t * 1.3 + this.bob)), 1, this.open);
    /* the skull: bowed or raised by what it does, and turned on its mark when it has one to look at */
    let hy = 0; if (look && s.look) { _p.copy(s.look); hy = clamp(angDelta(s.yaw, Math.atan2(-(_p.x - s.x), -(_p.z - s.z))), -0.9, 0.9); hx += clamp(Math.atan2(_p.y - (s.y + (coreY + 0.7) * SIZE), Math.max(2, Math.hypot(_p.x - s.x, _p.z - s.z))), -0.6, 0.3) * 0.8; }
    const hdr = 1 - Math.exp(-quick * 0.8 * dt), wobH = fl.w * 0.3; this.hd.x += (hx - this.pitch * 0.5 - this.hd.x) * hdr; this.hd.y += (hy - this.hd.y) * hdr;
    b.neck.rotation.set(this.hd.x * 0.4, this.hd.y * 0.4, 0); b.head.rotation.set(this.hd.x * 0.6 + Math.sin(this.t * 29) * wobH, this.hd.y * 0.6, (stag ? 0.25 : 0) + Math.sin(this.t * 0.5) * 0.03);
    /* the arms, toward what they are doing; at rest the long hands turn a little, as if feeling the air */
    const ar = 1 - Math.exp(-quick * dt), idle = !A && !dead && !stag ? 1 : 0.25, sw = Math.sin(this.t * 0.9) * 0.05 * idle, sw2 = Math.cos(this.t * 0.7) * 0.05 * idle, sh = fl.w * 0.35;
    for (let i = 0; i < 5; i++) { this.aR[i] += (R[i] - this.aR[i]) * ar; this.aL[i] += (L[i] - this.aL[i]) * ar; }
    const aR = this.aR, aL = this.aL, trail = clamp(lz * 0.05, -0.25, 0.25);
    b.armR.rotation.set(aR[0] + sw - trail + Math.sin(this.t * 33) * sh, aR[1], aR[2] + sw2 * 0.6); b.foreR.rotation.set(aR[3] + sw2, 0, 0); b.handR.rotation.set(aR[4] + sw, 0, 0);
    b.armL.rotation.set(aL[0] - sw - trail + Math.cos(this.t * 31) * sh, -aL[1], -aL[2] + sw2 * 0.6); b.foreL.rotation.set(aL[3] - sw2, 0, 0); b.handL.rotation.set(aL[4] - sw, 0, 0);
    /* the rings: from where each turns toward the shape of what it is doing */
    const P = key ? POSE[key] : null, wob = fl.w * 0.25;
    if (dead) _qc.setFromEuler(b.core.rotation).invert();
    for (let i = 0; i < 3; i++) {
      const bn = b[RINGS[i]], sp = this.spin[i], F = FREE[i];
      /* free: the halo upright behind the skull, turning like a clock's face; the band and the toothed ring each level
         but for a tilt that goes round, the one about the waist and the other about the chest */
      if (i === 0) _e.set(-0.1 + Math.sin(this.t * 0.6) * 0.05, Math.sin(this.t * 0.43) * 0.08, sp); else if (i === 1) _e.set(1.5708 - 0.3, sp, 0); else _e.set(1.5708 + 0.24, -sp * 0.8, 0);
      _q.setFromEuler(_e);
      let px = F[0], py = F[1], pz = F[2], sc = F[3];
      if (P) { const o = P[i]; _e.set(o[3], o[4], sp * (key === 'stagger' || key === 'slack' ? 0.15 : 1)); _q2.setFromEuler(_e); _q.slerp(_q2, u); px += (o[0] - px) * u; py += (o[1] - py) * u; pz += (o[2] - pz) * u; sc += (o[5] - sc) * u; }
      if (wob) { _e.set(Math.sin(this.t * 31 + i * 2) * wob, Math.cos(this.t * 27 + i) * wob, 0); _q2.setFromEuler(_e); _q.multiply(_q2); }
      if (pose === 'bolt') pz += (this.rec || 0) * 0.22;
      if (dead) {
        /* each falls from where it hung to the floor, and lies there flat, whatever the body does as it goes over */
        const Lr = LIE[i], tt = Math.max(0, s.u - 0.25 - i * 0.18), drop = Math.min(1, 3.2 * tt * tt), h0 = CORE + this.dip + F[1];
        if (drop >= 1 && !this.fell[i]) { this.fell[i] = 1; say('block', _a.set(s.x, s.y, s.z), 0.35); }
        _e.set(1.5708, Lr[2], 0); _q.setFromEuler(_e).premultiply(_qc);
        _a.set(Lr[0] * drop, h0 + (0.05 + i * 0.045 - h0) * drop - coreY, Lr[1] * drop + F[2] * (1 - drop) - coreZ).applyQuaternion(_qc); px = _a.x; py = _a.y; pz = _a.z;
      } else this.fell[i] = 0;
      this.q[i].slerp(_q, 1 - Math.exp(-(dead ? 30 : 11) * dt)); this.p[i].lerp(_a.set(px, py, pz), 1 - Math.exp(-(dead ? 30 : 9) * dt)); this.s[i] = damp(this.s[i], sc * this.size, 12, dt);
      bn.quaternion.copy(this.q[i]); bn.position.copy(this.p[i]); bn.scale.setScalar(this.s[i]);
    }
    /* the tail and the cloth on it: it hangs, trails behind a move, and goes limp */
    const tx = clamp(lz * 0.09, -0.5, 0.5) + (stag ? 0.3 : 0), tz = clamp(-lx * 0.09, -0.5, 0.5), sway = Math.sin(this.t * 1.1) * 0.05;
    b.tail.rotation.set(damp(b.tail.rotation.x, dead ? 0 : tx + sway - (this.lean.x + this.pitch) * 0.8, 5, dt), 0, damp(b.tail.rotation.z, dead ? 0 : tz - this.lean.z, 5, dt));
    b.tail2.rotation.set(b.tail.rotation.x * 0.7 + (pose === 'beam' ? 0.5 * u : 0) + (stag ? 0.2 : 0), 0, b.tail.rotation.z * 0.7); b.tail3.rotation.set(b.tail2.rotation.x * 0.8, 0, b.tail2.rotation.z * 0.8);
    /* the light: in the chest, or drawn out of it between the hands. Glow goes into the bloom as it is (CLAUDE.md):
       the body takes almost none of it, and is lit as anything is by the lamp it carries, so that the figure stays a
       figure with a light in it and never a bright shape */
    const k = this.kv, col = half ? PALE : LIGHT, dz = -0.4 * this.draw;
    this.seed.position.set(0, 0, dz); this.glow.position.set(0, 0, dz);
    this.seed.material.color.setRGB(PALE[0] * 1.2 * k, PALE[1] * 1.2 * k, PALE[2] * 1.2 * k); this.seed.scale.set(0.1, 0.16, 0.1).multiplyScalar((0.8 + 0.25 * Math.min(k, 2)) * (1 - 0.3 * this.draw));
    this.glow.material.color.setRGB(col[0] * 0.15 * k, col[1] * 0.15 * k, col[2] * 0.15 * k); this.glow.scale.setScalar(0.9 + 0.3 * Math.min(k, 2.6));
    { const ek = 0.32 * Math.min(k, 2); this.eyeM.color.setRGB(LIGHT[0] * ek, LIGHT[1] * ek, LIGHT[2] * ek); }
    this.rig.mesh.material.userData.glow.value.setRGB(0.012 * k, 0.009 * k, 0.004 * k);
    this.root.updateMatrixWorld(true);
    this.lamp.x = s.x; this.lamp.z = s.z; this.lamp.y = s.y + coreY * SIZE - 0.4; this.lamp.r = 0.2 + 0.55 * Math.min(k, 1.6); this.lamp.zone = s.zone;
    this.show(this.root.visible && !dead);
    /* the beam, from the light along where it points */
    const bm = sn.beam;
    if (bm && this.root.visible && !dead) {
      this.head(_a); this.beam.visible = true; this.beam.position.copy(_a); this.beam.rotation.set(bm.pitch, bm.yaw, 0);
      const w = bm.on ? 0.055 + 0.012 * Math.sin(this.t * 60) : 0.012;
      this.rod.scale.set(w, w, bm.len); this.sheath.scale.set(w * 3.4, w * 3.4, bm.len); this.sheath.visible = bm.on;
      const kk = bm.on ? 2.2 : 0.5 + 0.5 * bm.k; this.rod.material.color.setRGB(PALE[0] * kk, PALE[1] * kk, PALE[2] * kk);
    } else this.beam.visible = false;
  }
}

// ---- what it lays on the floor. A mark fills for its fuse, burns once, and is gone
export function layMark(f, o) {
  const y = Zones[f.zone].groundAt(o.x, o.z, f.pos.y + 1) + 0.045, g = new THREE.Group(); g.position.set(o.x, y, o.z);
  const m = { ...o, y, t: 0, g, n: ++f.swingN, done: false, edge: lit(LIGHT, 0.9), fillM: lit(LIGHT, 0.16) };
  if (o.line) {
    g.rotation.y = o.yaw; /* its length lies along where its owner looked: -z of the group */
    m.fill = new THREE.Mesh(flatGeo, m.fillM); m.fill.position.z = -o.len / 2; g.add(m.fill);
    for (const sx of [-1, 1]) { const e = new THREE.Mesh(flatGeo, m.edge); e.scale.set(0.07, 1, o.len); e.position.set(sx * o.half, 0.004, -o.len / 2); g.add(e); }
    for (const z of [0, -o.len]) { const e = new THREE.Mesh(flatGeo, m.edge); e.scale.set(o.half * 2, 1, 0.07); e.position.set(0, 0.004, z); g.add(e); }
  } else {
    m.fill = new THREE.Mesh(discGeo, m.fillM); g.add(m.fill);
    const e = new THREE.Mesh(hoopGeo, m.edge); e.scale.setScalar(o.r); e.position.y = 0.004; g.add(e);
  }
  g.visible = groundMarks(); G.scene.add(g); f.sn.marks.push(m); say('sn_brand', g.position, 0.8);
  return m;
}
const inMark = (m, o) => {
  const dx = o.pos.x - m.x, dz = o.pos.z - m.z;
  if (Math.abs(o.pos.y + 0.05 - m.y) > 2.2) return false;
  if (!m.line) return dx * dx + dz * dz <= (m.r + o.radius * 0.5) ** 2;
  const fx = -Math.sin(m.yaw), fz = -Math.cos(m.yaw), al = dx * fx + dz * fz, ac = Math.abs(dx * fz - dz * fx);
  return al >= -o.radius * 0.5 && al <= m.len + o.radius * 0.5 && ac <= m.half + o.radius * 0.5;
};
function dropMark(m) { m.g.parent?.remove(m.g); m.edge.dispose(); m.fillM.dispose(); }
function tickMarks(f, dt) {
  const M = f.sn.marks; if (!M.length) return;
  for (let i = M.length - 1; i >= 0; i--) {
    const m = M[i]; m.t += dt; m.g.visible = f.zone === G.zone && (m.done || groundMarks()); /* unseen until it burns, unless warnings are asked for */
    if (!m.done) {
      /* filling: the inside grows out to the edge, and the whole of it brightens and quickens */
      const u = sat(m.t / m.fuse), fl = 0.75 + 0.25 * Math.sin(m.t * (10 + 26 * u));
      if (m.line) { /* a line runs out from the Light along its length, quickly, and then thickens */ const v = Math.max(0.001, smooth(0, 0.45, u)); m.fill.scale.set(m.half * 2 * (0.3 + 0.7 * u), 1, m.len * v); m.fill.position.z = -m.len * v / 2; } else m.fill.scale.setScalar(Math.max(0.001, m.r * u));
      m.fillM.color.setRGB(PALE[0] * (0.015 + 0.06 * u) * fl, PALE[1] * (0.015 + 0.06 * u) * fl, PALE[2] * (0.015 + 0.06 * u) * fl);
      m.edge.color.setRGB(LIGHT[0] * (0.45 + 0.8 * u), LIGHT[1] * (0.45 + 0.8 * u), LIGHT[2] * (0.45 + 0.8 * u));
      if (m.t >= m.fuse) {
        m.done = true; m.t = 0; m.g.visible = f.zone === G.zone; if (m.line) { m.fill.scale.set(m.half * 2, 1, m.len); m.fill.position.z = -m.len / 2; } else m.fill.scale.setScalar(m.r);
        say('sn_flare', m.g.position, m.nova ? 1 : 0.85); const near = G.player ? Math.hypot(G.player.pos.x - m.x, G.player.pos.z - m.z) : 99; if (near < 14) G.cam?.shake(0.3 * (1 - near / 14));
        /* the flare of one whose footing went while it gathered comes to nothing */
        if (!f.dead && !(m.nova && f.mode === 'stagger')) for (const o of targets(f)) { if (o.dead || o.zone !== f.zone || !inMark(m, o)) continue; const how = strike(f, o, m.nova ? SEAR : BURN, { n: m.n, charge: m.k || 1 }, _a.set(o.pos.x, o.pos.y + 1, o.pos.z).clone(), m.line ? o.pos.x + Math.sin(m.yaw) : m.x, m.line ? o.pos.z + Math.cos(m.yaw) : m.z); if (m.nova && how === 'hit') f.sn.fed = m.n; }
        /* and it is seen to burn: light going up off the whole of it */
        if (G.fx) { const gl = G.fx.glow, n = m.line ? 70 : 90; for (let k = 0; k < n; k++) { let x, z; if (m.line) { const al = Math.random() * m.len, ac = (Math.random() * 2 - 1) * m.half; x = m.x - Math.sin(m.yaw) * al - Math.cos(m.yaw) * ac; z = m.z - Math.cos(m.yaw) * al + Math.sin(m.yaw) * ac; } else { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * m.r; x = m.x + Math.cos(a) * r; z = m.z + Math.sin(a) * r; } gl.emit(x, m.y + 0.05, z, 0, 2.5 + Math.random() * 6, 0, 0.3 + Math.random() * 0.35, 0.1 + Math.random() * 0.08, PALE[0], PALE[1], PALE[2], 1, 0, 1.2); } }
      }
    } else {
      const u = sat(m.t / 0.3), k = (1 - u) * (1 - u) * 5;
      m.fillM.color.setRGB(PALE[0] * k, PALE[1] * k, PALE[2] * k); m.edge.color.setRGB(PALE[0] * k, PALE[1] * k, PALE[2] * k);
      if (u >= 1) { dropMark(m); M.splice(i, 1); }
    }
  }
}
function clearMarks(f) { for (const m of f.sn.marks) dropMark(m); f.sn.marks.length = 0; f.sn.beam = null; }

// ---- its mind
/* a place it may blink to: level floor it can stand on, inside its ground, with nothing between it and its mark */
function standable(f, x, z, tg) {
  const Z = Zones[f.zone], y = Z.groundAt(x, z, f.pos.y + 1);
  if (Math.hypot(x - f.home.x, z - f.home.z) > SEN.arena || Math.abs(y - f.pos.y) > 1.2) return false;
  if (Z.resolve(_c.set(x, y, z), f.radius + 0.6, y, f.height)) return false;
  if (Z.land && (steepAt(Z, x, z, y) || (Z.open && waterAt(x, z) > y - 0.1))) return false;
  return !tg || Z.sight(x, y + HANG, z, tg.pos.x, tg.pos.y + 1.2, tg.pos.z);
}
function hopTo(f, tg, R) {
  const a0 = R() * TAU, ok = [];
  for (let i = 0; i < 14; i++) {
    const a = a0 + i / 14 * TAU, r = R.range(SEN.hop[0], SEN.hop[1]), x = tg.pos.x + Math.cos(a) * r, z = tg.pos.z + Math.sin(a) * r;
    if (Math.hypot(x - f.pos.x, z - f.pos.z) >= SEN.hopLeast && standable(f, x, z, tg)) ok.push([x, z]);
  }
  return ok.length ? ok[Math.floor(R() * ok.length) % ok.length] : null;
}
/* the flare gathering round it: answers the mark's number, which `fed` is set to if it burns somebody */
function flare(f, mv, k) { const m = layMark(f, { x: f.pos.x, z: f.pos.z, r: mv.r, fuse: mv.at, nova: true, k }); say('sn_gather', f.pos, 1); return m.n; }
function begin(f, mv) {
  const a = f.startMove(mv); a.rate = 1; a.did = false; f.vel.x *= 0.3; f.vel.z *= 0.3; return a;
}
function calm(f) { const s = f.sn; clearMarks(f); s.phase2 = false; s.pressed = 0; s.stillT = 0; s.slackT = -9; s.blinkT = s.novaT = s.beamT = s.brandT = -9; s.chain = 0; s.bolts = 0; s.woke = false; if (G.boss === f) G.boss = null; }

export function mind(f, dt, tg, d) {
  const s = f.sn; tickMarks(f, dt);
  /* struck off what it was doing, or its footing gone: the beam is cut; the fight's own rule (actors/foes.js) has it */
  if (f.mode === 'hurt' || f.mode === 'stagger') { s.beam = null; return false; }
  if (f.ai !== 'fight') { if (s.woke) calm(f); return false; }
  if (!tg || f.distHome() > f.leash || d > f.sight * 2.8) { f.act = null; calm(f); f.ai = 'return'; f.off = true; /* home, and whole before it stirs again (the fight's own rule for one that has drawn off) */ return true; }
  s.woke = true; if (!G.boss) G.boss = f;
  /* under half: it says so once, and from then the bolt is three and the blink is two */
  if (!s.phase2 && f.hp < f.hpMax * SEN.half) { s.phase2 = true; say('sn_wake', f.pos, 1); G.cam?.shake(0.35); G.fx?.burst(f.anim.head(_a), PALE, 50, 7, 0.12); }
  /* how long its mark has kept to one place */
  const st = s.stood;
  if (!st || Math.hypot(tg.pos.x - st.x, tg.pos.z - st.z) > SEN.stillR) { s.stood = { x: tg.pos.x, z: tg.pos.z }; s.stillT = 0; } else s.stillT += dt;
  const Z = Zones[f.zone];
  f.seeT -= dt; if (f.seeT <= 0) { f.seeT = 0.25; f.clear = Z.sight(f.pos.x, f.pos.y + HANG, f.pos.z, tg.pos.x, tg.pos.y + 1.2, tg.pos.z); }
  if (f.act) { act(f, dt, tg, d); return true; }
  s.beam = null;
  const want = f.yawTo(tg), near = d - tg.radius, open = G.t < s.slackT;
  f.yaw = dampAngle(f.yaw, want, open ? 1.5 : f.turn, dt);
  if (!open && f.cool <= 0 && f.aiT > 0.3) {
    const R = rng('ai:' + f.id + ':' + f.swingN + ':' + S.w.day), k = s.phase2 ? SEN.quick : 1;
    let mv = null;
    if (s.chain) mv = 'blink'; /* the second of two */
    else if ((near < SEN.close || s.pressed >= SEN.press) && G.t >= s.blinkT) mv = 'blink';
    else if (near < MOVES.nova.r * 0.85 && G.t >= s.novaT) mv = 'nova';
    else if (s.stillT >= SEN.still * (s.phase2 ? SEN.stillK : 1) && G.t >= s.beamT && near > 5 && near < MOVES.beam.len - 4 && f.clear) mv = 'beam';
    else if (near < 26) {
      const brand = G.t >= s.brandT && (!f.clear || s.bolts >= 2 || R.chance(0.3));
      mv = brand ? 'brand' : f.clear ? 'bolt' : null;
    }
    if (mv === 'blink') { const to = hopTo(f, tg, R); if (to) s.dest = to; else { mv = null; s.chain = 0; s.blinkT = G.t + 1.5; if (near < MOVES.nova.r * 0.85 && G.t >= s.novaT) mv = 'nova'; } }
    if (mv) {
      const a = begin(f, MOVES[mv]); a.k = k;
      if (mv === 'bolt') { s.bolts++; say('sn_gather', f.pos, 0.8); }
      else if (mv === 'brand') { s.bolts = 0; s.brandT = G.t + SEN.brandCd * k; a.line = R.chance(0.45); }
      else if (mv === 'blink') say('sn_blink', f.pos, 0.9);
      else if (mv === 'nova') { s.novaT = G.t + SEN.novaCd; a.lit = flare(f, MOVES.nova, SEN.fed[0]); }
      else if (mv === 'beam') { s.beamT = G.t + SEN.beamCd; a.side = R.chance(0.5) ? 1 : -1; a.base = want; a.from = f.yaw; say('sn_gather', f.pos, 1); }
      return true;
    }
  }
  /* between blows it drifts: off to its ring, round its mark, never out of its ground; slack, it only hangs there */
  let vx = 0, vz = 0;
  if (!open) {
    s.strafeT -= dt; if (s.strafeT <= 0) { s.strafeT = 2 + f.turns() * 3; s.strafe = -s.strafe; }
    const fx = -Math.sin(want), fz = -Math.cos(want), go = !f.clear || d > SEN.far ? 1 : d < SEN.shy ? -1 : 0, sp = go > 0 ? (d > SEN.far + 6 ? f.k.run : f.k.fight) : SEN.back;
    vx = fx * go * sp + fz * -s.strafe * SEN.side; vz = fz * go * sp + fx * s.strafe * SEN.side;
    /* at the edge of its ground it goes along the edge, not over it */
    const hx = f.pos.x - f.home.x, hz = f.pos.z - f.home.z, hd = Math.hypot(hx, hz);
    if (hd > SEN.arena - 1.5) { const ox = hx / hd, oz = hz / hd, out = vx * ox + vz * oz; if (out > 0) { vx -= ox * out; vz -= oz * out; } if (hd > SEN.arena) { vx -= ox * 2; vz -= oz * 2; } }
  }
  f.vel.x = damp(f.vel.x, vx, 5, dt); f.vel.z = damp(f.vel.z, vz, 5, dt);
  return true;
}
/* the move in hand */
function act(f, dt, tg, d) {
  const s = f.sn, a = f.act, df = a.def, pose = df.pose, want = f.yawTo(tg);
  if (pose === 'bolt' || pose === 'brand') { if (a.t < df.at - 0.12) f.yaw = dampAngle(f.yaw, want, f.turn, dt); }
  else if (pose === 'beam') {
    /* told: it turns to where the sweep will begin, and a thread of light lies along that line. Then it comes across */
    const a0 = a.base - a.side * df.arc, a1 = a.base + a.side * df.arc, on = a.t >= df.at && a.t < df.end;
    const yaw = a.t < df.at ? a.from + angDelta(a.from, a0) * smooth(0, df.at * 0.7, a.t) : a0 + (a1 - a0) * sat((a.t - df.at) / (df.end - df.at));
    const prev = f.yaw; f.yaw = yaw;
    if (a.t < df.end) {
      const Z = Zones[f.zone], hy = f.pos.y + HANG, fx = -Math.sin(yaw), fz = -Math.cos(yaw), drop = (HANG - 1.1) / Math.max(d, 3);
      const len = Z.ray(f.pos.x, hy, f.pos.z, fx, -drop, fz, df.len, 0.5);
      s.beam = { yaw, pitch: -Math.atan(drop), len, on, k: sat(a.t / df.at) };
      if (on) {
        if (!a.hum) { a.hum = true; say('sn_beam', f.pos, 1); }
        for (const o of targets(f)) {
          if (o.dead || o.zone !== f.zone || a.hit.has(o)) continue;
          const od = f.dist(o); if (od < 0.4 || od > len + o.radius) continue;
          /* across the mark this step: its bearing lies between where the beam was and where it is, give or take its width */
          const w = Math.asin(Math.min(1, (o.radius + 0.28) / od)), to = f.yawTo(o), lo = angDelta(prev, to) * a.side, hi = angDelta(yaw, to) * a.side;
          if (lo < -w || hi > w) continue;
          if (!Z.sight(f.pos.x, hy, f.pos.z, o.pos.x, o.pos.y + 1.1, o.pos.z)) continue;
          const how = strike(f, o, RAY, a, _a.set(o.pos.x, o.pos.y + 1.1, o.pos.z).clone());
          if (how !== 'dodge') a.hit.add(o);
        }
        if (G.fx && len < df.len - 0.5) G.fx.glow.emit(f.pos.x + fx * len, hy - drop * len, f.pos.z + fz * len, (Math.random() - 0.5) * 3, Math.random() * 3, (Math.random() - 0.5) * 3, 0.3, 0.09, PALE[0], PALE[1], PALE[2], 1, 6, 1);
      }
    } else s.beam = null;
  }
  /* a blink is told where it will come out: light gathers there, and a thread runs to it along the floor */
  if (pose === 'blink' && !a.did && G.fx) {
    const to = s.dest, y = f.pos.y, gl = G.fx.glow;
    for (let i = 0; i < 3; i++) { const u = Math.random(); gl.emit(f.pos.x + (to[0] - f.pos.x) * u, y + 0.08, f.pos.z + (to[1] - f.pos.z) * u, 0, 0.3, 0, 0.25, 0.06, LIGHT[0], LIGHT[1], LIGHT[2], 1); }
    for (let i = 0; i < 2; i++) { const an = Math.random() * TAU, r = 0.7; gl.emit(to[0] + Math.cos(an) * r, y + Math.random() * 2.4, to[1] + Math.sin(an) * r, -Math.cos(an) * 2, 0.6, -Math.sin(an) * 2, 0.35, 0.07, PALE[0], PALE[1], PALE[2], 1); }
  }
  /* the flare burned somebody: again, and harder, where it hangs. What it burned has its hands back well before */
  if ((pose === 'nova' || pose === 'echo') && a.lit && s.fed === a.lit && a.t >= df.at + 0.06 && (a.nth || 0) + 1 < SEN.fed.length && !flag('act')) {   /* (the first act's road goes through a room of one, in the lesser gate: there it fights as it did) */
    const nth = (a.nth || 0) + 1, b = begin(f, MOVES.echo); b.nth = nth; b.lit = flare(f, MOVES.echo, SEN.fed[nth]); return;
  }
  const alive = f.runMove(dt);
  if (!a.did && a.t >= df.at) {
    a.did = true;
    if (pose === 'bolt') {
      /* out of the eye the rings make, at where its mark will be if it keeps its pace */
      const from = f.anim.head(new V3()); from.x += f.fx * 0.5; from.z += f.fz * 0.5; const to = tg.centre(new V3()), t = from.distanceTo(to) / BOLT.speed * BOLT.lead; to.x += tg.vel.x * t; to.z += tg.vel.z * t;
      const v = Shots.aim(from, to, BOLT.speed, new V3(), 0);
      for (const off of s.phase2 ? [0, -BOLT.spread, BOLT.spread] : [0]) { const c = Math.cos(off), sn = Math.sin(off); Shots.loose(f, from, _b.set(v.x * c - v.z * sn, v.y, v.x * sn + v.z * c), BOLT, 1); }
      say('ember_throw', f.pos, 0.9);
    } else if (pose === 'brand') {
      /* a ring where its mark is going, or a line through where it stands and on past it */
      if (a.line) { const yaw = Math.atan2(-(tg.pos.x + tg.vel.x * df.lineLead - f.pos.x), -(tg.pos.z + tg.vel.z * df.lineLead - f.pos.z)), len = d + df.past; /* through where its mark is going, as the ring is */ layMark(f, { line: true, x: f.pos.x - Math.sin(yaw) * 1.2, z: f.pos.z - Math.cos(yaw) * 1.2, yaw, len: len - 1.2, half: df.half, fuse: df.lineFuse }); }
      else layMark(f, { x: tg.pos.x + tg.vel.x * 0.3, z: tg.pos.z + tg.vel.z * 0.3, r: df.r, fuse: df.fuse });
    } else if (pose === 'blink') {
      const to = s.dest, Z = Zones[f.zone];
      G.fx?.burst(f.anim.head(_a), PALE, 36, 6, 0.1);
      f.pos.set(to[0], Z.groundAt(to[0], to[1], f.pos.y + 1), to[1]); f.vel.set(0, 0, 0); f.yaw = f.yawTo(tg);
      G.fx?.burst(_a.set(f.pos.x, f.pos.y + HANG, f.pos.z), PALE, 36, 6, 0.1); say('sn_flare', f.pos, 0.5);
      s.cameT = G.t; s.pressed = 0; s.stood = null; s.stillT = 0;
    }
  }
  if (!alive) {
    const R = rng('gap:' + f.id + ':' + f.swingN + ':' + S.w.day), k = s.phase2 ? SEN.quick : 1;
    f.cool = R.range(f.k.gap[0], f.k.gap[1]) * k; f.mode = 'move'; s.beam = null;
    if (pose === 'blink') {
      /* under half it goes twice, the second on the heels of the first; and then it is spent, and hangs open */
      if (s.phase2 && !s.chain) { s.chain = 1; f.cool = SEN.again; } else { s.chain = 0; s.blinkT = G.t + SEN.blinkCd; s.slackT = G.t + SEN.slack.blink; f.cool = SEN.slack.blink; }
    } else if (pose === 'nova' || pose === 'echo') { s.slackT = G.t + SEN.slack.nova; f.cool = SEN.slack.nova; }
    else if (pose === 'beam') { s.slackT = G.t + SEN.slack.beam; f.cool = SEN.slack.beam; s.stood = null; s.stillT = 0; }
  }
}
KIND.think = mind;

/* its body, its look and what it keeps, onto a foe just made (actors/foes.js calls this where bodies are picked) */
export function attachSentinel(f, T) {
  f.sn = { marks: [], beam: null, phase2: false, pressed: 0, stood: null, stillT: 0, slackT: -9, cameT: -9, blinkT: -9, novaT: -9, beamT: -9, brandT: -9, chain: 0, bolts: 0, dest: null, strafe: T() < 0.5 ? 1 : -1, strafeT: 0, woke: false };
  f.rig = buildSentinel(); f.anim = new SentinelAnim(f.rig, f, T); f.heavies = false;
  /* a blow by hand is counted: two since its last blink and it is gone again, if the blink is not spent. And only a
     blow by hand stops what it is doing: an arrow or a dart is felt and no more, unless it is a heavy one (twenty
     darts a minute held it helpless otherwise). Reaching it is what is paid for: the first `held` blows since its last
     blink stop it, and after those only while it hangs open. Without that end to it, quick blows clicked one after another
     stunned it afresh each time from its blink's spending to its death, and it never answered (Session 3791) */
  const hurt = f.onHurt.bind(f); f.onHurt = (from, def, kx, kz) => { const far = !!(def.shot || def.spell || def.word); f.sn.pressed += far && !def.big ? SEN.pressFar : 1; f.poise = far || (f.sn.pressed > SEN.held && G.t >= f.sn.slackT) ? 1 : 0; hurt(from, def, kx, kz); f.poise = 0; };
  const die = f.onDie.bind(f); f.onDie = (from, kx, kz) => { clearMarks(f); die(from, kx, kz); };
  const reset = f.reset.bind(f); f.reset = () => { calm(f); reset(); };
  const dispose = f.dispose.bind(f); f.dispose = () => { clearMarks(f); f.anim.dispose(); dispose(); };
}
