/* global THREE */
// The crab in the wreck (a plain draft name; Session 3715; Michael's A on DECISION #3206: "the crab lives in the wreck,
// and is climbed"; docs/regions/gilded-coast.md, item 13). A hulk on the sands gets up on ten legs. Its body is
// coast-wreck-body.js's, the beach and what is solid coast-wreck-sands.js's; this is how it holds itself and how it fights.
//
// The one thing no other enemy does: IT LIVES IN ITS ARMOUR, and its armour is a place. Planks and shell take nothing from
// it. There are two ways to have it over on its side, and both are its own weight:
//   the sand     where the beach is wet its legs go in to the shin, and a leg that is in is a leg that can be broken from
//                under it. Five blows on the legs of one side, none more than `ease` after the last, and it goes over on that
//                side: always, the second time as the first (Session 3796). It is seen to be coming: the shell of a leg that
//                is struck splits wider at each blow and runs sand, and the whole of it leans to that side and lurches; let
//                be, it hauls the leg out, straightens, and is whole again. It likes the wet, and sidles back to it
//   the mast     its great claw, once shut, does not open again quickly. Stand with a mast between you, and what it shuts
//                on (or sweeps into) is the mast: it hauls, the mast comes away, and it goes over backward
// On its side the ship's hatches face the beach and their gratings fall out as gangways. In the hold is its tail, soft, and
// everything that is ever done to it is done there. It heaves twice before it comes up again: be out, or be thrown out.
// What it does, each told by its body: the great claw drawn back along the sand and swept round; lifted over its head and
// brought down; opened and shot out in a line; its small claw, for one at its mouth (that one a shield takes); side-on, legs
// drawn in under it, and a rush; a gulp, and a jet of sand; and for one who is under it, its legs shake and it sits down.
// Hurt, it goes for the sea, and mends there. Stand in its way and it stops for you; strike it in the shallows, where the
// sand is softest, and it goes over; or shoot it as it lies there, and it gives up.
// At half its health the ship breaks. What is left of it is light: it goes twice as fast, sweeps both ways, and jumps, and
// where it comes down all its legs go in, on any sand.
// Its size is its own answer to a blade, an arrow, a body and the view (`swept`, `within`, `shove`, `eye`), as the stone
// giant's is. Every roll that decides anything is off a seeded stream; every time is the game's clock; every number is a
// first guess; nothing of it is saved but that it is dead.
import { G, say, groundMarks } from '../game/ctx.js';
import { strike, targets } from '../game/combat.js';
import { KIND as WEAK } from '../game/weakness.js';
import { Zones } from './collide.js';
import { heightAt } from './land.js';
import { inland } from './coast-plan.js';
import { throwDown } from '../actors/clearing.js';
import { yawTo } from '../actors/actor.js';
import { WAR } from '../game/war.js';
import { S } from '../game/state.js';
import { Body, shapeSteps, HULL, J, LEGS, LEG, CLAW, HIP, SHOULDER, SOFT, TAIL, half, keel, deckY, secX, lay, elbow } from './coast-wreck-body.js';
import { AT, Sands, soft, POOLS } from './coast-wreck-sands.js';
import { shipLump, backLump, bowLump } from './coast-wreck-deck.js';   /* what of it is stood on, and carries (Session 3796) */
import './coast-wreck-sounds.js';
import { lie, lash, struck, stopLash, fringe, skins } from './coast-wreck-soft.js';   /* the soft of it, and all that strikes while it is over (Session 4000) */
import { MORE, MORE_CD, pose, acts, begins, ends, going, clear as clearGoing, wave } from './coast-wreck-acts.js';   /* the moves of Session 3965, and what they leave going */
import { clamp, damp, dampAngle, angDelta, smooth, sat, lerp, rng, TAU } from '../core/util.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4, UP = new V3(0, 1, 0);
const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _m = new M4(), _n = new M4(), _e = new THREE.Euler(), _p = new V3();

/* the fight's numbers. `need`: how many blows' worth on the legs of a side put it over; each `bend` of them, the leg struck
   buckles; `dry`, what a blow counts for on a leg that is not sunk in the wet. `slow`: how it turns, which is by a groan and then
   leg by leg, never faster, and not at all while somebody is at its legs. `beat`: how long it rests after each of its answers
   to one who is (Session 3835; his note of 27 Dec: "By the time I get to one leg, the crab starts pivoting"). `ease`, how long a leg
   takes to be steady again. `wet`: how long it stands on dry sand before it goes back to a pool, how fast, for how long at
   most, and how much of that wait is already behind it when it has just got up. `open`: how long it lies on its side, the first time, the second, and after. `sea`: how much
   it must have lost since it last mended to go for the water; how far into it it goes; what it mends there, of the whole,
   each time it gets there; how near and how squarely one must stand to stop it */
export const CRAB = { hp: 1050, half: 0.5, leg: 6, claw: [16, 13], prop: 8, face: 0.055, dry: 0.7, shot: 1.2, slow: { groan: 0.55, rate: 0.5, half: 0.6, slack: 0.3, wind: 0.36 }, beat: [1.6, 2.3], press: 6, most: 0.26, wet: { dry: 6, pace: 4.4, most: 9, after: 3, again: 3, far: 20 }, open: [14, 12, 11], lash: { first: 2.7, gap: [2.9, 3.6] }, walk: 3.4, quick: 4.2, room: 26, stand: 2.3,
  sea: { lost: 0.2, deep: -13, mend: [0.12, 0.08, 0.05], rate: 0.022, pace: 3.7, near: 10, wide: 0.8, wait: 24 },
  gap: [0.55, 1.05], cd: { sweep: 5, slam: 4.2, snap: 6, nip: 2.6, rush: 9, jet: 10, squat: 7, leap: 10, ...MORE_CD } };
/* its row, as KINDS holds them (actors/foes.js), carried by the foe itself (`own`), since it is in no table there */
export const HULK = { hid: (f) => !(f.wk && f.wk.awake) /* not shown till then: game/ctx.js, `shown` */, hp: CRAB.hp, power: 21, posture: 1e9, armor: 0.8, poise: 1, radius: 3.2, height: 6, mass: 90, walk: 2, run: 3, fight: 2, turn: 1, sight: 1, leash: 1e9, keep: 4, gap: [1, 1], moves: [], staggerDur: 2, idle: 'stand', voice: null, dies: 'wk_end', bloodless: false, metal: false, name: 'The Wreck', unique: true, loot: [['ember', 1, 5]], gold: [120, 160], think: mind, attach };

const no = { unblockable: true, parry: false, big: true, heavy: true };
const SWEEP = { ...no, name: 'wk_sweep', dmg: 1.6, post: 2, stop: 0.1 }, SLAM = { ...no, name: 'wk_slam', dmg: 2.0, post: 3, stop: 0.14 }, SNAP = { ...no, name: 'wk_snap', dmg: 1.8, post: 3, stop: 0.12 }, NIP = { name: 'wk_nip', dmg: 1.05, post: 1.6, big: true, stop: 0.08 }, RUSH = { ...no, name: 'wk_rush', dmg: 1.6, post: 2.5, stop: 0.12 }, JET = { ...no, heavy: false, unblockable: false, name: 'wk_jet', dmg: 0.95, post: 1, stop: 0.05 }, SQUAT = { ...no, name: 'wk_squat', dmg: 2.0, post: 3, stop: 0.14 }, LEAP = { ...no, name: 'wk_leap', dmg: 1.9, post: 3, stop: 0.14 }, STAB = { ...no, name: 'wk_stab', dmg: 1.75, post: 2, stop: 0.12 }, WAVE = { ...no, name: 'wk_wave', dmg: 1.05, post: 1.5, stop: 0.08 }, RAKE = { ...no, name: 'wk_rake', dmg: 1.8, post: 2, stop: 0.1 }, HEAVE = { ...no, name: 'wk_heave', dmg: 0.6, post: 0, stop: 0.04 };
const KNOCK = { fling: 7.5, up: 5, lie: 0.7, rise: 0.9 }, LIGHT = { fling: 5, up: 3.6, lie: 0.4, rise: 0.8 };
/* the moves: `at`, when it lands; `lock`, how long before that it stops following you; `dur`, all of it */
export const MOVES = {
  wake: { dur: 4.6, at: 2.6 },
  sweep: { dur: 2.85, at: 1.3, end: 2.0, lock: 0.45, back: [2.5, 3.1], dur2: 3.9 },
  slam: { dur: 3.2, at: 1.45, lock: 0.4, near: 5.5, far: 12, r: 1.9 },
  snap: { dur: 2.7, at: 1.25, out: 0.2, lock: 0.42, far: 14.2 },
  nip: { dur: 1.5, at: 0.75, end: 0.95, lock: 0.25 },
  rush: { dur: 3.5, at: 1.3, run: 1.25, v: 13.5, lock: 0.35 },
  jet: { dur: 3.4, at: 1.15, end: 2.6, lock: 0.3, far: 16, wide: 0.17, swing: 0.34 },
  squat: { dur: 3.0, at: 1.15 },
  leap: { dur: 5.6, at: 0.95, air: 1.05, stay: 4.7, r: 5.2, far: 17 },
  /* its answers to one who is at its legs: another leg lifted high and driven down on them; the claw of that side drawn back
     under the ship, inside its legs; and the ship itself let down (`squat`). `buckle` is a leg of it giving */
  stab: { dur: 3.1, at: 1.35, lock: 0.42, r: 1.35, out: 2.7 },
  rake: { dur: 2.9, at: 1.2, end: 1.75 },
  buckle: { dur: 3.2 },
  stuck: { dur: 2.7 },
  tip: { dur: 1e9 /* it is `open` that ends it. At 99 seconds a crab with nothing left to rise on lay there with its soft body out, and no blow at it counted (Session 4067) */, at: 0.95, heave: 1.9 },
  right: { dur: 1.9, at: 0.5 },
  rend: { dur: 3.3, at: 1.35 },
  buck: { dur: 1.3, at: 0.55 },
  bar: { dur: 1.35 },
  mend: { dur: 99 },
  ...MORE,
};

// ---- its body, laid: from where its feet are and what its claws are wanted to do, every joint's place in the world
const AXIS = HULL.axis, FOOT = [[6.2, -6.4], [7.9, -2.9], [8.3, 1.2], [7.2, 5.0]], SCALE = 1.42;
/* how a claw is held: [x, y over the sand, z] of its tip before it, [turned in, tipped up] the way it points, how far open */
const HOLD = {
  rest: { R: [3.9, 1.7, -9.0], Rd: [0.3, -0.12], Rg: 0.14, L: [-3.6, 1.4, -7.6], Ld: [-0.35, -0.2], Lg: 0.15 },
  guard: { R: [-1.9, 2.7, -7.9], Rd: [1.0, 0.1], Rg: 0.04, L: [-2.6, 1.5, -6.9], Ld: [-0.6, -0.1], Lg: 0.1 },   /* the great claw laid across its face, for one who shoots */
  poundW: { R: [2.6, 9.6, -6.2], Rd: [0.12, 0.8], Rg: 0.2, L: [-2.8, 7.4, -5.4], Ld: [-0.1, 0.8], Lg: 0.3 },
  pinchW: { R: [4.6, 2.0, -8.2], Rd: [0.0, -0.1], Rg: 0.1, L: [-4.2, 3.6, -5.4], Ld: [-0.05, 0.05], Lg: 1.0 },
  scoop: { R: [5.6, 0.7, -6.9], Rd: [-0.7, -0.3], Rg: 0.5, L: [-3.2, 2.0, -6.4], Ld: [-0.5, -0.1], Lg: 0.2 },
  /* a claw that has gone hangs, its finger off it; one it props itself on is set in the sand at its side */
  gone: { R: [3.6, 1.0, -6.8], Rd: [0.15, -0.75], Rg: 0, L: [-3.0, 0.8, -5.6], Ld: [-0.2, -0.75], Lg: 0 },
  prop: { R: [7.4, 0.5, -5.4], Rd: [-0.55, -0.45], Rg: 0.05, L: [-6.0, 0.4, -4.4], Ld: [0.6, -0.5], Lg: 0.05 },
  sleep: { R: [-2.0, 0.75, 5.2], Rd: [1.57, -0.04], Rg: 0.02, L: [-1.5, 1.0, 7.6], Ld: [-0.9, 0], Lg: 0.05 },
  sweepW: { R: [10.6, 1.6, -4.6], Rd: [-1.15, -0.12], Rg: 0.35, L: [-3.0, 3.4, -6.4], Ld: [-0.6, 0.1], Lg: 0.3 },
  slamW: { R: [1.4, 10.9, -5.9], Rd: [0.1, 0.85], Rg: 0.3, L: [-3.4, 3.6, -6.2], Ld: [-0.5, 0.2], Lg: 0.4 },
  snapW: { R: [1.9, 4.4, -6.7], Rd: [0.0, -0.1], Rg: 0.95, L: [-3.2, 2.4, -6.0], Ld: [-0.7, -0.2], Lg: 0.2 },
  nipW: { R: [2.6, 3.4, -8.2], Rd: [0.1, -0.2], Rg: 0.1, L: [-3.3, 4.0, -4.9], Ld: [-0.1, -0.35], Lg: 0.9 },
  tuck: { R: [-1.6, 2.3, -7.0], Rd: [1.0, -0.15], Rg: 0.02, L: [-1.4, 1.9, -5.8], Ld: [-0.9, -0.2], Lg: 0.02 },
  wide: { R: [6.6, 7.0, -7.4], Rd: [-0.45, 0.35], Rg: 0.75, L: [-5.2, 5.4, -6.2], Ld: [0.5, 0.35], Lg: 0.8 },
  lame: { R: [3.4, 1.0, -9.6], Rd: [-0.3, -0.1], Rg: 0.4, L: [-3.6, 1.1, -7.0], Ld: [0.35, -0.1], Lg: 0.4 },
  /* over, its claws lie out along the sand before it, and neither stands between one who is at its mouth or its belly and the leg that is over them (Session 4000) */
  downL: { R: [0.9, 0.9, -12.3], Rd: [0.05, -0.06], Rg: 0.35, L: [-5.0, 1.1, -7.2], Ld: [0.5, -0.1], Lg: 0.4 },
  downR: { R: [5.2, 0.9, -9.6], Rd: [-0.5, -0.06], Rg: 0.35, L: [-1.2, 0.9, -9.6], Ld: [0.0, -0.1], Lg: 0.4 },
  low: { R: [1.5, 1.4, -8.6], Rd: [0.45, -0.1], Rg: 0.2, L: [-2.4, 1.2, -6.6], Ld: [-0.5, -0.1], Lg: 0.2 },
};
const VEC = ['R', 'Rd', 'L', 'Ld'], NUM = ['Rg', 'Lg'];
const copyHold = (h) => { const o = {}; for (const k of VEC) o[k] = h[k].slice(); for (const k of NUM) o[k] = h[k]; return o; };

class Stance {
  constructor(f) {
    this.f = f; this.body = f.wk.body; this.t = 0; this.see = [new V3(), new V3()]; this.T = copyHold(HOLD.sleep); this.P = copyHold(HOLD.sleep); this.pin = { p: new V3(), d: new V3(0, 0, -1), k: 0 }; this.lift = -2.2; this.inn = 1; this.bp = 0; this.br = 0; this.by = 0; this.bob = 0; this.fl = [0, 0, 0, 0]; this.sag = 0; this.sagS = 1; this.shake = 0; this.dip = 0; this.lunge = 0; this.bowV = null; this.sand = 1;
    this.feet = Array.from({ length: LEGS }, (_, i) => ({ i, s: i < 4 ? 1 : -1, k: i % 4, x: 0, y: 0, z: 0, fx: 0, fz: 0, tx: 0, tz: 0, t: 1, up: 0, out: 0, sunk: 0, hurt: 0, set: false, gone: false })); this.hinge = new V3(); this.hip = new V3(); this.wrist = [new V3(), new V3()]; this.tipAt = [new V3(), new V3()]; this.was = [new V3(), new V3(), new V3(), new V3()]; this.knee = Array.from({ length: LEGS }, () => new V3()); this.ankle = Array.from({ length: LEGS }, () => new V3()); this.kneeWas = Array.from({ length: LEGS }, () => new V3()); this.ankleWas = Array.from({ length: LEGS }, () => new V3()); this.soft = Array.from({ length: SOFT }, () => new V3()); this.flush = 0; this.face = new V3(); this.belly = new V3(); this.sm = null;
  }
  flinch(dx, dz, k = 1) { this.fl[2] += dz * 0.5 * k; this.fl[3] -= dx * 0.5 * k; }
  head(o) { return o.copy(this.face); }
  hand(s, o) { return o.copy(this.tipAt[s > 0 ? 0 : 1]); }
  blade() { return false; }
  dispose() { this.body.dispose(); }
  mix(name, k) { if (k <= 0) return; const A = HOLD[name], T = this.T; for (const q of VEC) for (let i = 0; i < A[q].length; i++) T[q][i] += (A[q][i] - T[q][i]) * k; for (const q of NUM) T[q] += (A[q] - T[q]) * k; }
  /* a place before it, in the world: x to its right, y over the sand, z behind it */
  world(x, y, z, o) { const f = this.f, c = Math.cos(f.yaw), n = Math.sin(f.yaw); return o.set(f.pos.x + x * c + z * n, f.pos.y + y, f.pos.z - x * n + z * c); }
  update(dt) {
    const f = this.f, e = f.wk, m = e.mv, k = m ? m.k : null, d = m ? MOVES[k] : null, t = m ? m.t : 0, T = this.T, P = this.P, A = this.body.at, up = (a, b) => smooth(a, b, t), dead = f.dead; this.t += dt; if (dead && f.deadT > 15) f.deadT = 15; /* it lies where it fell for good */ const awake = e.awake || k === 'wake';
    /* what it is made to look like now */
    { const h = awake ? HOLD.rest : HOLD.sleep; for (const q of VEC) for (let i = 0; i < h[q].length; i++) T[q][i] = h[q][i]; for (const q of NUM) T[q] = h[q]; }
    let lift = awake ? CRAB.stand : -2.2, inn = awake ? 0 : 1, bp = 0, br = 0, by = 0, snap = 4, body = 4, pin = 0, beat = 0, dip = awake && !dead && !e.tip ? e.dipW : 0, lunge = 0; if (awake && !dead && !m) this.mix('guard', e.guard); const fast = (a, b) => (t > a && t < b ? 26 : 5);
    if (awake) { T.R[1] += 0.12 * Math.sin(this.t * 1.1); T.L[1] += 0.16 * Math.sin(this.t * 1.4 + 1); T.Lg += 0.12 * Math.max(0, Math.sin(this.t * 2.3)); }
    if (k === 'wake') { const c = up(0.7, 1.5); for (const q of VEC) for (let i = 0; i < T[q].length; i++) T[q][i] = lerp(HOLD.sleep[q][i], T[q][i], c); this.mix('wide', up(2.4, 3.1) * (1 - up(3.9, 4.6))); inn = 1 - up(0.8, 1.9); lift = lerp(-2.2, CRAB.stand + 0.5 * up(2.4, 3) * (1 - up(3.8, 4.6)), up(1.5, 2.9)); body = 9; bp = 0.16 * up(2.4, 3.1) * (1 - up(3.8, 4.6)); this.shake = Math.max(this.shake, 0.5 * (1 - up(2.4, 3))); }
    else if (k === 'sweep') { const w = up(0, 0.85) * (1 - up(d.at, d.at + 0.1)); this.mix('sweepW', w); by = -0.28 * w; if (t > d.at) { const back = e.half && t > d.end + 0.1, u = back ? 1 - smooth(d.back[0], d.back[1], t) : smooth(d.at, d.end, t), a = lerp(-1.15, 1.3, u), out = back ? 1 - up(d.back[1] + 0.1, d.dur2) : 1 - up(d.end + 0.15, d.dur), r = 11.6; T.R[0] = lerp(T.R[0], -Math.sin(a) * r + 0.6, out); T.R[2] = lerp(T.R[2], -2.4 - Math.cos(a) * r * 0.86, out); T.R[1] = lerp(T.R[1], 1.35, out); T.Rd[0] = lerp(T.Rd[0], a, out); T.Rd[1] = lerp(T.Rd[1], -0.06, out); by = 0.3 * (u * 2 - 1) * out; snap = 34; } else snap = 6; }
    else if (k === 'slam' || k === 'snap') {
      const w = up(0, d.at * 0.62) * (1 - up(d.at - (k === 'slam' ? 0.2 : 0.02), d.at)); this.mix(k + 'W', w); if (k === 'slam') { bp = 0.2 * w - 0.12 * up(d.at - 0.1, d.at) * (1 - up(d.at + 0.7, d.dur)); lift += 0.35 * w; } else { bp = 0.04 * w; T.R[2] += 0.7 * up(d.at * 0.62, d.at - 0.05); if (t < d.at) T.Rg = 0.95 + 0.06 * Math.sin(t * 50) * up(d.at * 0.5, d.at); else T.Rg = t < d.at + d.out * 0.8 ? 0.95 : 0; }
      pin = k === 'slam' ? up(d.at - 0.2, d.at) * (1 - up(d.at + 0.85, d.at + 1.35)) : up(d.at, d.at + 0.05) * (1 - up(d.at + 0.55, d.at + 1.1)); if (k === 'slam' && t > d.at - 0.2) T.Rg = 0.1; snap = pin > 0.02 ? 30 : 6;
    }
    else if (k === 'stuck') { pin = 1; T.Rg = 0.16; snap = 30; const h = 0.5 + 0.5 * Math.sin(t * 5.2); bp = 0.05 + 0.1 * h; lift += 0.25 * h; this.mix('wide', 0); this.shake = Math.max(this.shake, 0.4); T.R = T.R.slice(); }
    else if (k === 'nip') { const w = up(0, d.at * 0.75) * (1 - up(d.at - 0.1, d.at)); this.mix('nipW', w); if (t > d.at - 0.12) { const o = up(d.at - 0.1, d.at + 0.06) * (1 - up(d.end + 0.15, d.dur)); T.L[0] = lerp(T.L[0], clamp(m.lx, -5, 3), o); T.L[2] = lerp(T.L[2], clamp(m.lz, -9.6, -6), o); T.L[1] = lerp(T.L[1], 1.0, o); T.Ld[1] = lerp(T.Ld[1], -0.35, o); T.Lg = t > d.at + 0.08 ? 0 : 0.9; by = 0.12 * o; snap = 26; } }
    else if (k === 'rush') { const w = up(0, 0.7) * (1 - up(d.at + d.run, d.dur)); this.mix('tuck', w); lift -= 0.7 * up(0.2, 0.9) * (1 - up(d.at, d.at + 0.2)); br = -0.08 * m.side * w; if (t > 0.5 && t < d.at) this.shake = Math.max(this.shake, 0.35); }
    else if (k === 'jet') { const w = up(0, d.at * 0.8) * (1 - up(d.end, d.dur)); this.mix('wide', w * 0.75); bp = (0.24 * (1 - up(d.at - 0.12, d.at + 0.08)) - 0.1 * up(d.at - 0.12, d.at + 0.08)) * w; lift += 0.3 * w * (1 - up(d.at - 0.1, d.at + 0.1)); body = 7; if (t > d.at && t < d.end) { this.shake = Math.max(this.shake, 0.25); by = m.at; } }
    else if (k === 'stab') { const w = up(0, 0.7) * (1 - up(d.at - 0.2, d.at)), o = up(d.at - 0.1, d.at) * (1 - up(d.out - 0.3, d.dur)), sd = m.i < 4 ? 1 : -1; br = (0.1 * w - 0.07 * o) * sd; lift += 0.3 * w - 0.25 * o; body = 9; if (w > 0.5) this.shake = Math.max(this.shake, 0.25); }
    else if (k === 'rake') { const sd = m.side, K = sd > 0 ? ['R', 'Rd', 'Rg'] : ['L', 'Ld', 'Lg'], w = up(0, 0.75), a = lerp(0.12, 2.75, smooth(d.at - 0.1, d.end, t)), out = 1 - up(d.end + 0.35, d.dur), r = m.r || 6.7, o = w * out; T[K[0]][0] = lerp(T[K[0]][0], sd * Math.sin(a) * r, o); T[K[0]][1] = lerp(T[K[0]][1], 1.15, o); T[K[0]][2] = lerp(T[K[0]][2], -1.2 - Math.cos(a) * r, o); T[K[1]][0] = lerp(T[K[1]][0], -sd * a, o); T[K[1]][1] = lerp(T[K[1]][1], -0.12, o); T[K[2]] = lerp(T[K[2]], t < d.at ? 0.8 : 0.3, o); br = 0.13 * sd * w * (1 - up(d.at, d.end)); lift += 0.35 * w * out; body = 8; snap = t > d.at - 0.05 && t < d.end + 0.1 ? 32 : 7; }
    else if (k === 'buckle') { const w = up(0, 0.28) * (1 - up(d.dur - 0.9, d.dur)); br = -m.side * 0.3 * w; lift -= 1.0 * w; bp = 0.05 * w; body = 11; this.mix('low', w * 0.55); this.shake = Math.max(this.shake, 0.3 * w); }
    else if (k === 'squat') { const w = up(0, 0.6) * (1 - up(d.at - 0.16, d.at)), o = up(d.at - 0.16, d.at) * (1 - up(d.at + 0.95, d.dur)); lift = lerp(lift + 0.75 * w, -0.75, o); this.mix('wide', w * 0.8); this.mix('low', o); body = t > d.at - 0.18 && t < d.at + 0.2 ? 30 : 6; if (w > 0.4) this.shake = Math.max(this.shake, 0.55); }
    else if (k === 'leap') { const c = up(0, d.at * 0.8) * (1 - up(d.at - 0.12, d.at + 0.1)), l = d.at + d.air, o = up(l - 0.05, l + 0.05) * (1 - up(d.stay, d.dur)); lift = lerp(lerp(lift, 0.7, c), 0.9, o); this.mix('tuck', Math.max(c, up(d.at, d.at + 0.2) * (1 - o))); this.mix('low', o); body = 16; if (c > 0.5) this.shake = Math.max(this.shake, 0.3); }
    else if (k === 'tip' || dead) { const o = up(0.1, 0.8); this.mix(dead ? 'lame' : e.side > 0 ? 'downR' : 'downL', dead ? 1 : o); T.R[0] += dead ? 0 : 0.7 * Math.sin(this.t * 2.1); T.Rg += dead ? 0.1 : 0.25 * Math.sin(this.t * 3.3); T.L[1] += dead ? 0 : 0.8 * Math.max(0, Math.sin(this.t * 3.7)); beat = dead ? 0 : this.flush; if (m && m.heave > 0) this.shake = Math.max(this.shake, m.heave); if (m && m.st && m.st.k === 'kick' && m.st.t > 0.1 && m.st.t < m.st.at) this.shake = Math.max(this.shake, 0.5); inn = dead ? 0.12 : 0.05; }
    else if (k === 'right') { this.mix('wide', 1 - up(0.8, 1.9)); body = 8; }
    else if (k === 'rend') { const w = up(0, d.at * 0.8) * (1 - up(d.at - 0.1, d.at + 0.15)); this.mix('tuck', w); this.mix('wide', up(d.at, d.at + 0.3) * (1 - up(2.6, d.dur))); lift += -1.1 * w + 1.0 * up(d.at, d.at + 0.25) * (1 - up(2.4, d.dur)); bp = -0.1 * w + 0.22 * up(d.at, d.at + 0.3) * (1 - up(2.5, d.dur)); body = 12; this.shake = Math.max(this.shake, w); }
    else if (k === 'buck') { lift += 0.8 * Math.sin(sat(t / d.dur) * Math.PI * 3) * (1 - up(1, d.dur)); br = 0.16 * Math.sin(t * 13); body = 20; }
    else if (k === 'bar') { this.mix('wide', up(0, 0.4) * (1 - up(0.9, d.dur))); bp = 0.18 * up(0, 0.4) * (1 - up(0.9, d.dur)); lift += 0.4 * up(0, 0.4) * (1 - up(0.9, d.dur)); }
    else if (k && MORE[k]) { const o = pose(this, k, m, t, { lift, inn, bp, br, by, snap, body, dip, lunge }); ({ lift, inn, bp, br, by, snap, body, dip, lunge } = o); }
    else if (k === 'mend') { this.mix('low', up(0, 0.8)); lift = lerp(lift, 0.4, up(0, 1)); bp = 0.03 * Math.sin(this.t * 1.7); }
    else if (e.sea) { this.mix('tuck', 0.5); }
    if (e.half && awake && !dead && k !== 'tip') lift += 0.35;
    /* its face is down where a sword is, unless what it is doing has it up (Session 3965); and what is broken stays so */
    if (k === 'wake' || k === 'squat' || k === 'leap' || k === 'buck' || k === 'bar' || k === 'rend' || k === 'right' || e.tip) dip = 0; else if (k === 'slam' && t < d.at || k === 'rush') dip = Math.min(dip, 0.2); this.dip = damp(this.dip, dip, k ? 6 : 2.6, dt); this.lunge = damp(this.lunge, lunge, 20, dt); bp -= 0.25 * this.dip; lift -= 0.35 * this.dip;
    if (awake && !dead) for (const [i, K] of [[0, ['R', 'Rd', 'Rg']], [1, ['L', 'Ld', 'Lg']]]) { const h = e.torn[i] ? 'gone' : e.prop === (i ? -1 : 1) && !e.tip ? 'prop' : null; if (h) for (const q of K) T[q] = Array.isArray(T[q]) ? HOLD[h][q].slice() : HOLD[h][q]; }
    if (e.prop && !e.tip) { lift -= 0.55; const v = Math.hypot(f.vel.x, f.vel.z); this.haul = (this.haul || 0) + dt * (0.6 + v * 2.2); br -= e.prop * (0.2 + 0.03 * Math.sin(this.haul)); lift += 0.12 * sat(v) * Math.sin(this.haul * 1.7); }
    /* how near it is to going over, and to which side: it leans that way, rocks there, and lurches at each blow */
    if (awake && !dead && !e.tip) { const g = give(f), s = Math.sign(g), n = Math.abs(g), u = (G.t - e.lurchT) / 0.8, l = u > 0 && u < 1 ? Math.sin(u * Math.PI) * (1 - u) * 1.6 : 0; br -= s * (0.22 * n + 0.03 * n * Math.sin(this.t * 2.7)) + e.lurch * l; if (l) body = Math.max(body, 14); }
    for (let i = 0; i < LEGS; i++) { const C = this.body.u.crack.value, w = e.gone[i] ? 0.5 : clamp(e.foot[i] / CRAB.leg, 0, 0.9); C[i] = damp(C[i], w, w > C[i] ? 14 : 1.4, dt); }
    for (let i = 0; i < 2; i++) { const C = this.body.u.crack.value, w = e.torn[i] ? 1 : clamp(e.claw[i] / CRAB.claw[i], 0, 0.9); C[LEGS + i] = damp(C[LEGS + i], w, 10, dt); }
    this.shake = Math.max(0, this.shake - dt * 2.5); const jit = (s) => this.shake * 0.05 * Math.sin(this.t * (37 + s * 9) + s * 2);
    if (this.sm === null) { this.sm = 1; for (const q of VEC) P[q] = T[q].slice(); }
    const kk = 1 - Math.exp(-snap * dt); for (const q of VEC) for (let i = 0; i < T[q].length; i++) P[q][i] += (T[q][i] - P[q][i]) * kk; const kg = 1 - Math.exp(-Math.max(snap, 9) * dt); for (const q of NUM) P[q] += (T[q] - P[q]) * kg;
    this.lift = damp(this.lift, lift, body, dt); this.inn = damp(this.inn, inn, 6, dt); this.bp = damp(this.bp, bp, body, dt); this.br = damp(this.br, br, body, dt); this.by = damp(this.by, by, Math.max(body, 8), dt);
    const F = this.fl; F[2] += (-F[0] * 60 - F[2] * 9) * dt; F[3] += (-F[1] * 60 - F[3] * 9) * dt; F[0] = clamp(F[0] + F[2] * dt, -0.1, 0.1); F[1] = clamp(F[1] + F[3] * dt, -0.1, 0.1);
    this.sand = damp(this.sand, awake || dead ? 0.1 : 1, 0.7, dt); this.body.u.sand.value = this.sand; this.body.u.sandY.value = f.pos.y; this.body.u.beat.value = damp(this.body.u.beat.value, beat, 8, dt); this.body.u.wet.value = 0.3; this.body.u.flash.value = f.flash * 0.8;
    /* the ship. Over on its side it lies on its planks: `e.tip` runs 0 to 1, `e.side` is the way it went */
    const tip = e.tip, roll = -e.side * tip * Math.PI / 2, bow = !e.half, tail = tip > 0 ? 1 - tip : 1, hingeY = lerp(this.lift + AXIS, HULL.half - 0.5, smooth(0, 1, tip)) + (e.air || 0) + 0.09 * Math.sin(this.t * 0.9) * (awake && !tip ? 1 : 0);
    const H = this.world(e.side * 1.6 * tip, hingeY, 0, this.hinge); H.y += jit(1); H.x += jit(2); H.z += jit(3); const drag = awake ? (bow ? Math.asin(clamp((this.lift + 0.45) / 15.5, -0.3, 0.4)) : 0.03 + (this.lift - 2.6) * 0.03) : 0.02;
    this.drag = damp(this.drag ?? drag, drag, 8, dt); const hy = e.hy;
    _m.makeRotationFromEuler(_e.set((this.drag + (e.air ? -0.12 : 0)) * tail, hy, roll + (awake ? 0 : 0.07) + this.br * 0.6 + jit(4) * 0.3, 'YXZ')).setPosition(H); A[J.hull].copy(_m).multiply(_n.makeTranslation(0, -AXIS, 0)); this.bow(dt, e, A);
    /* the crab in the tear of it, which leans with it, and turns further */
    _m.makeRotationFromEuler(_e.set(this.bp + F[0] + (tail - 1) * 0, f.yaw + this.by, roll + this.br + F[1], 'YXZ')).setPosition(H); const Bm = A[J.body].copy(_m).multiply(_n.makeTranslation(e.side * 1.7 * tip * tip, -0.3 - 1.85 * this.dip, this.inn * 10.6 - this.lunge)); this.belly.set(0, -0.85, -1.6).applyMatrix4(Bm); this.face.set(0, 0.35, -4.6).applyMatrix4(Bm); this.hip.set(0, -0.3, -1).applyMatrix4(Bm);
    this.eyes(dt, Bm, A, awake && !dead); this.legs(dt, Bm, A, awake, dead); this.claws(Bm, A, pin); this.tail(dt, A, tip, dead); this.hatches(A, tip);
    this.body.set(); this.body.root.visible = f.rig.root.visible;
  }
  /* the ship's fore part: fast to the rest of it until it breaks away, and then a thing that falls and lies */
  bow(dt, e, A) {
    const B = A[J.bow]; if (!e.half || !e.bowAt) { B.copy(A[J.hull]); return; } const q = e.bowAt; if (!q.m) { q.m = A[J.hull].clone(); q.t = 0; } q.t += dt; const u = sat(q.t / 0.9);
    /* it drops on its keel, and heels over */
    _a.set(0, AXIS, 18).applyMatrix4(q.m); const y = lerp(_a.y, q.y + 2.35, u * u); _m.makeRotationFromEuler(_e.set(lerp(q.p0, 0.1, u), q.yaw, 0.42 * q.s * smooth(0.3, 1, u), 'YXZ')).setPosition(_a.x, y, _a.z); B.copy(_m).multiply(_n.makeTranslation(0, -AXIS, -18));
  }
  /* each eye follows you on its own stalk, a little late, and one before the other: the right is quick, the left comes after */
  eyes(dt, Bm, A, look) {
    const p = G.player; for (const s of [1, -1]) {
      _a.set(s * 0.62, 0.72, -4.05).applyMatrix4(Bm); const w = this.see[s > 0 ? 0 : 1], k = s > 0 ? 5.5 : 2.4; if (look && p) _c.set(p.pos.x, p.pos.y + 1.2, p.pos.z).sub(_a).normalize(); else _c.set(0, 0, -1).transformDirection(Bm);
      if (!w.lengthSq()) w.copy(_c); w.x = damp(w.x, _c.x, k, dt); w.y = damp(w.y, _c.y, k, dt); w.z = damp(w.z, _c.z, k, dt);
      _b.set(s * 1.15, 1.75, -4.75 + 0.12 * Math.sin(this.t * 1.9 + s)).applyMatrix4(Bm); if (look && p) _b.addScaledVector(w, 0.95); else _b.lerp(_c.set(s * 0.7, 0.8, -5.3).applyMatrix4(Bm), 0.8); lay(A[s > 0 ? J.eyeR : J.eyeL], _a, _b, UP, 1.05); }
  }
  legs(dt, Bm, A, awake, dead) {
    const f = this.f, e = f.wk, k = e.mv ? e.mv.k : null, over = e.tip > 0.25 || dead, fly = !!e.air, sp = Math.hypot(f.vel.x, f.vel.z) + Math.abs(e.turnV || 0) * 6, T = clamp(0.56 - sp * 0.03, 0.17, 0.56), mv = e.mv; let air = 0; for (const q of this.feet) if (q.t < 1) air++;
    const kick = mv && k === 'tip' && mv.st && mv.st.k === 'kick' ? mv.st : null; for (const q of this.feet) {
      if (q.gone) { this.stump(q, dt, Bm, A, over); continue; }
      const { i, s, k: j } = q, R = FOOT[j], bone = (n) => A[J.leg(i, n)], wt = k === 'wake' ? smooth(1.0 + i * 0.13, 1.45 + i * 0.13, e.mv.t) : awake ? 1 : 0; q.out = damp(q.out, wt, 9, dt);
      if (k === 'wake' && wt > 0.9 && !q.thud) { q.thud = true; Sands.spray(q.x, q.z, 9, 1.4); say('wk_step', _a.set(q.x, f.pos.y, q.z), 1); G.cam?.shake(0.16); }
      if (!awake) q.thud = false;
      this.world(s * R[0], 0, R[1], _a); const lead = 0.32; _a.x += f.vel.x * lead; _a.z += f.vel.z * lead;
      if (!q.set) { q.x = _a.x; q.z = _a.z; q.set = true; q.t = 1; }
      if (over || fly || q.out < 0.05) {
        /* nothing under them: they beat at the air, or, once it is dead, draw in */
        if (over) { const w = this.t * (4.2 + j * 0.3) + i * 1.9, c = dead ? smooth(0.6, 3, f.deadT) : 0; _b.set(s * lerp(5.4 + Math.sin(w) * 1.2, 2.3, c), lerp(-3.6 + 1.6 * Math.cos(w), -2.6, c), lerp(-6.4 + j * 1.35 + Math.sin(w * 0.7) * 1.2, -4.4 + j * 0.9, c)); if (kick && kick.i !== i) _b.lerp(_c.set(s * 4.4, -1.6, -2.6 + j * 0.8), 0.8 * smooth(0, 0.4, kick.t) * (1 - smooth(kick.end - 0.5, kick.end, kick.t))); /* the others are drawn in: the one that is up is the one that comes */ } else if (fly) _b.set(s * 4.4, -4.2, R[1] * 0.7 - 0.8); else _b.set(s * 1.6, -0.6, 3.6 + j * 0.35);
        _b.applyMatrix4(Bm); const g = heightAt(_b.x, _b.z) + 0.05; if (over && _b.y < g) _b.y = g; let qk = 9; if (kick && kick.i === i) { if (kick.t < kick.at - 0.2) { qk = 11; kick.at0 = null; } /* held up between it and you, where one who looks at it sees it */ _a.set(s * 1.5, -0.6, -2).applyMatrix4(Bm); _c.set(lerp(kick.x, _a.x, 0.42), heightAt(kick.x, kick.z) + 4.3, lerp(kick.z, _a.z, 0.42)); const up = smooth(0, 0.45, kick.t) * (1 - smooth(kick.end - 0.5, kick.end, kick.t)); _b.lerp(_c, up); _b.y += 0.12 * Math.sin(kick.t * 38) * up; if (kick.t >= kick.at - 0.2) { if (!kick.at0) kick.at0 = [q.gx, q.gy, q.gz]; const v = sat((kick.t - kick.at + 0.2) / 0.2), o = 1 - smooth(kick.at + 0.55, kick.end, kick.t), w = v * v; _d.set(kick.x, heightAt(kick.x, kick.z) - 0.15, kick.z); if (kick.t < kick.at + 0.55) { q.gx = lerp(kick.at0[0], _d.x, w); q.gy = lerp(kick.at0[1], _d.y, w); q.gz = lerp(kick.at0[2], _d.z, w); _b.set(q.gx, q.gy, q.gz); } else _b.lerp(_d, o); } } q.gx = damp(q.gx ?? _b.x, _b.x, qk, dt); q.gy = damp(q.gy ?? _b.y, _b.y, qk, dt); q.gz = damp(q.gz ?? _b.z, _b.z, qk, dt); q.x = q.gx; q.z = q.gz; q.y = q.gy; q.t = 1; q.sunk = 0;
      } else {
        const g0 = heightAt(q.x, q.z);
        /* the leg it strikes with, up over its back and down; and the one that has given, slid out from under it */
        if (k === 'stab' && mv.i === i && mv.t < MOVES.stab.out) { const D = MOVES.stab, t = mv.t, h = smooth(0, 0.75, t) * (1 - smooth(D.at - 0.17, D.at, t)), c = smooth(0.2, D.at - 0.1, t); if (!mv.from) mv.from = [q.x, q.z]; q.t = 1; q.x = lerp(mv.from[0], mv.x, c); q.z = lerp(mv.from[1], mv.z, c); const g = heightAt(q.x, q.z), inn = t >= D.at; q.sunk = inn ? 1 : 0; q.y = Math.max(g, -1.4) + 5.2 * h - (inn ? 0.9 : 0); q.gx = q.x; q.gy = q.y; q.gz = q.z; } else
        if (k === 'buckle' && mv.i === i && mv.t < MOVES.buckle.dur - 0.5) { const w = smooth(0, 0.3, mv.t); if (!mv.from) { mv.from = [q.x, q.z]; const l = Math.hypot(q.x - f.pos.x, q.z - f.pos.z) || 1; mv.to = [(q.x - f.pos.x) / l, (q.z - f.pos.z) / l]; } q.t = 1; q.x = mv.from[0] + mv.to[0] * 1.5 * w; q.z = mv.from[1] + mv.to[1] * 1.5 * w; q.y = Math.max(heightAt(q.x, q.z), -1.4) - 0.3 - 0.6 * q.sunk; q.gx = q.x; q.gy = q.y; q.gz = q.z; } else {
        if (q.t < 1) { q.t = Math.min(1, q.t + dt / T); const u = q.t, m = smooth(0.05, 0.9, u); q.x = lerp(q.fx, q.tx, m); q.z = lerp(q.fz, q.tz, m); q.y = Math.max(heightAt(q.x, q.z), -1.2) + Math.sin(u * Math.PI) * 1.5; q.sunk = 0; if (q.t >= 1) this.down(q); }
        else {
          const wet = soft(q.x, q.z) || e.deep > G.t; q.sunk = damp(q.sunk, wet && k !== 'wake' ? 1 : 0, wet ? 2.6 : 5, dt); q.y = Math.max(g0, -1.4) - 0.12 - q.sunk * 1.15;
          const off = Math.hypot(q.x - _a.x, q.z - _a.z), held = q.hurt > 0 || (this.pin.k > 0.5 && k === 'stuck'), near = this.feet[s > 0 ? (i > 0 ? i - 1 : i + 1) : (i > 4 ? i - 1 : i + 1)]; q.hurt = Math.max(0, q.hurt - dt);
          if (off > (sp > 0.4 ? 1.35 : 0.8) && air < (sp > 4 ? 4 : 3) && near.t >= 1 && !held && k !== 'squat' && k !== 'stab' && k !== 'rake' && k !== 'buckle' && !(e.deep > G.t)) { q.t = 0; q.fx = q.x; q.fz = q.z; q.tx = _a.x + (Math.random() - 0.5) * 0.4; q.tz = _a.z + (Math.random() - 0.5) * 0.4; air++; if (q.sunk > 0.4) { Sands.spray(q.x, q.z, 5, 1.1, true); say('wk_suck', _a.set(q.x, g0, q.z), 0.7); } }
          if (off > 7) { q.x = _a.x; q.z = _a.z; }
        }
        }
        q.gx = q.x; q.gy = q.y; q.gz = q.z;
      }
      /* hip, thigh, shin */
      const L = LEG[j], h = HIP[j], ck = this.body.u.crack.value[i], trem = q.hurt > 0 ? 0.09 * Math.sin(this.t * 70 + i) : over ? 0 : 0.055 * ck * Math.sin(this.t * 46 + i * 2); _a.set(s * h[0], h[1], h[2]).applyMatrix4(Bm); _b.set(q.x + trem, q.y, q.z - trem); _c.subVectors(_b, _a); const fold = 1 - q.out, sc = Math.max(0.02, q.out); this.kneeWas[i].copy(this.knee[i]); this.ankleWas[i].copy(this.ankle[i]); _c.y = over ? _c.y * 0.4 : Math.max(_c.y, 0) + 0.35; _c.normalize(); _d.copy(_a).addScaledVector(_c, L[0] * 0.9 * sc); lay(bone(0), _a, _d, _u.set(0, 1, 0), 1);
      if (fold > 0.02) _b.lerp(_d, 0); _u.setFromMatrixColumn(Bm, 1); if (!over) _u.lerp(UP, 0.6); else if (kick && kick.i === i) _u.lerp(UP, 0.8); _u.addScaledVector(_c, 0.35); const kn = elbow(_d, _b, L[1], L[2], _u, this.knee[i]); lay(bone(1), _d, kn, _u, sc); lay(bone(2), kn, _b, _u, sc); if (sc < 0.06) for (let n = 0; n < 3; n++) bone(n).scale(_w.set(0.01, 0.01, 0.01)); this.ankle[i].copy(_b); if (ck > 0.12 && !dead) Sands.bleed(kn, _b, ck, dt);
    }
  }
  /* what is left of a leg that has gone (Session 3965): its thigh, hung and dragging; and the shin of it, lying in the sand where it broke */
  stump(q, dt, Bm, A, over) {
    const { i, s, k: j } = q, L = LEG[j], h = HIP[j], bone = (n) => A[J.leg(i, n)], w = 0.16 * Math.sin(this.t * 2.6 + i * 1.7) + (over ? 0.5 * Math.sin(this.t * 5 + i) : 0); q.out = 0; q.t = 1; q.sunk = 0; q.bt = (q.bt || 0) + dt;
    _a.set(s * h[0], h[1], h[2]).applyMatrix4(Bm); _d.set(s * (h[0] + 0.8), h[1] - 0.15, h[2] - 0.1).applyMatrix4(Bm); _b.set(s * (h[0] + 2.7 + w), h[1] - 3.2 + w, h[2] + 1.6 - j * 0.3).applyMatrix4(Bm); const g = heightAt(_b.x, _b.z) + 0.3; if (_b.y < g) _b.y = g; _u.setFromMatrixColumn(Bm, 1); lay(bone(0), _a, _d, _u, 1); lay(bone(1), _d, _b, _u, 1);
    const u = smooth(0, 0.7, q.bt); if (!q.ka) { q.ka = this.knee[i].clone(); q.kb = this.ankle[i].clone(); const dx = q.kb.x - this.f.pos.x, dz = q.kb.z - this.f.pos.z, l = Math.hypot(dx, dz) || 1; q.kc = new V3(q.kb.x + dx / l * L[2] * 0.9, 0, q.kb.z + dz / l * L[2] * 0.9); q.kc.y = heightAt(q.kc.x, q.kc.z) + 0.22; q.kb.y = heightAt(q.kb.x, q.kb.z) + 0.05; } _c.lerpVectors(q.ka, q.kc, u * u); lay(bone(2), _c, q.kb, UP, 1); this.knee[i].copy(_d); this.ankle[i].copy(_b);
  }
  down(q) { const p = G.player, w = soft(q.x, q.z), y = heightAt(q.x, q.z); say(w ? 'wk_plash' : 'wk_step', _a.set(q.x, y, q.z), 0.8); const d = p ? Math.hypot(p.pos.x - q.x, p.pos.z - q.z) : 99; if (d < 22) G.cam?.shake(0.09 * (1 - d / 22)); Sands.spray(q.x, q.z, w ? 5 : 3, w ? 1 : 0.6, w); }
  claws(Bm, A, pin) {
    const P = this.P, dir = (d, base, o) => { const a = base + d[0], c = Math.cos(d[1]); return o.set(-Math.sin(a) * c, Math.sin(d[1]), -Math.cos(a) * c); }, e = this.f.wk, asleep = 1 - Math.min(1, 1.4 * (1 - this.inn));
    for (const [i, key, dk, gk] of [[0, 'R', 'Rd', 'Rg'], [1, 'L', 'Ld', 'Lg']]) {
      const L = CLAW[i], s = i ? -1 : 1, tp = this.tipAt[i], wr = this.wrist[i]; this.was[i * 2].copy(wr); this.was[i * 2 + 1].copy(tp); this.world(P[key][0], P[key][1], P[key][2], tp); dir(P[dk], this.f.yaw, _d); this.pin.k = i ? this.pin.k : pin; if (!i && pin > 0) { tp.lerp(this.pin.p, pin); _d.lerp(this.pin.d, pin).normalize(); }
      wr.copy(tp).addScaledVector(_d, -L[2]); const gy = heightAt(wr.x, wr.z) + (i ? 0.45 : 0.9); if (!asleep && wr.y < gy) wr.y = gy; _a.set(s * Math.abs(SHOULDER[i][0]), SHOULDER[i][1], SHOULDER[i][2]).applyMatrix4(Bm); _u.set(s * lerp(0.9, 0.1, asleep), 0.75, 0.25).transformDirection(Bm); const el = elbow(_a, wr, L[0], L[1], _u, _b); lay(A[J.claw(i, 0)], _a, el, UP); lay(A[J.claw(i, 1)], el, wr, UP); _c.copy(wr).addScaledVector(_d, L[2]); tp.copy(_c); lay(A[J.claw(i, 2)], wr, _c, UP);
      const sc = i ? 0.66 : SCALE; A[J.claw(i, 3)].copy(A[J.claw(i, 2)]).multiply(_n.makeTranslation(0, 0.3 * sc, -L[2] * 0.5)).multiply(_m.makeRotationX(P[gk])); if (e.torn[i]) A[J.claw(i, 3)].scale(_w.set(0.01, 0.01, 0.01));
    }
  }
  /* the soft of it: down the middle of the hold, drawn up short while it stands; over, it lies in the open of the hold and is never still (coast-wreck-soft.js) */
  tail(dt, A, tip, dead) { lie(this, dt, A, tip, dead); }
  /* the gratings: over the hatches, until it is over; then hung out as ways up, with the sand run in behind them */
  hatches(A, tip) {
    const e = this.f ? this.f.wk : null, s = e ? e.side : 1, k = smooth(0.82, 1, tip); layHatches(A, A[J.hull], s, k, this.f ? this.f.pos.y : 0);
  }
}
const _d2 = new V3(), _q0 = new V3(), _q1 = new V3(), _u = new V3(), _w = new V3(), _x = new V3(), _y = new V3(), _z = new V3();
/* where a gangway starts (the hatch's lower edge) and ends, in the world, when the ship lies on side `s` */
export function gangway(M, s, i, gy, top, end) { const h = HULL.hatch[i], z = (h.z0 + h.z1) / 2; top.set(s * h.w, deckY(z) + 0.16, z).applyMatrix4(M); _w.set(0, 1, 0).transformDirection(M); _w.y = 0; _w.normalize(); const l = h.w * 2 - 0.12, y = heightAt(top.x + _w.x * 5, top.z + _w.z * 5) - 0.05, dy = clamp(top.y - y, 0.05, l * 0.9), run = Math.sqrt(l * l - dy * dy); end.set(top.x + _w.x * run, top.y - dy, top.z + _w.z * run); return run; void gy; }
export function layHatches(A, M, s, k, gy) {
  HULL.hatch.forEach((h, i) => {
    const G_ = A[J.grate(i)], z = (h.z0 + h.z1) / 2; gangway(M, s, i, gy, _a, _b);
    /* shut: from the edge that will be the lower, across to the other */
    _c.set(-s * h.w, deckY(z) + 0.16, z).applyMatrix4(M); _d.subVectors(_c, _a).normalize(); _x.subVectors(_b, _a).normalize(); _x.lerp(_d, 1 - k).normalize(); if (_x.lengthSq() < 0.1) _x.copy(_d); _z.setFromMatrixColumn(M, 2).normalize(); _y.crossVectors(_z, _x).normalize(); if (_y.y < 0 && k > 0.5) { _y.negate(); _z.negate(); } G_.makeBasis(_x, _y, _z).setPosition(_a);
    const Hm = A[J.heap(i)]; if (k < 0.5) { Hm.makeScale(0.001, 0.001, 0.001).setPosition(_a); return; } _x.set(_b.x - _a.x, 0, _b.z - _a.z).normalize(); _z.setFromMatrixColumn(M, 2); _z.y = 0; _z.normalize(); _y.set(0, 1, 0); const base = heightAt(_a.x - _x.x * 2, _a.z - _x.z * 2) - 0.25, hgt = Math.max(0.1, _a.y - base) * smooth(0.5, 1, k); if (_x.x * _z.z - _x.z * _z.x < 0) _z.negate(); Hm.makeBasis(_x, _y.clone().multiplyScalar(hgt), _z).setPosition(_a.x - _x.x * 0.05, base, _a.z - _x.z * 0.05);
  });
}

// ---- what it does to a body
function land(f, o, def, T, n, fx, fz, ax, az) { const how = strike(f, o, def, { n, charge: 1 }, o.centre(new V3()), fx, fz); if (how !== 'hit' || o.dead || o.dying || !T) return how; let kx = ax ?? o.pos.x - fx, kz = az ?? o.pos.z - fz; const l = Math.hypot(kx, kz) || 1; throwDown(o, f, kx / l, kz / l, T); return how; }
const foes = (f) => targets(f).filter((o) => !o.dead && o.zone === f.zone);
/* a claw as it is drawn, wrist to tip, and where it was a step ago: everyone it has passed through. A mast stops it */
function claw(f, i, def, T, m, r) {
  const an = f.anim, W = an.wrist[i], P = an.tipAt[i], W0 = an.was[i * 2], P0 = an.was[i * 2 + 1];
  for (const o of foes(f)) { if (m.hits.has(o) || (o.down && !o.down.done && m.hits.size)) continue; let got = false; for (let s = 1; s <= 4 && !got; s++) for (let q = 0; q <= 5; q++) { _a.lerpVectors(W0, W, s / 4); _b.lerpVectors(P0, P, s / 4); _a.lerp(_b, q / 5); if (Math.hypot(_a.x - o.pos.x, _a.z - o.pos.z) < r + o.radius * 0.6 && _a.y - r * 1.05 < o.pos.y + o.height && _a.y + r > o.pos.y + 0.1) { got = true; break; } }
    if (!got) continue; const kx = P.x - P0.x, kz = P.z - P0.z, how = land(f, o, def, T, m.n, _a.x - kx * 0.2, _a.z - kz * 0.2, kx + (o.pos.x - f.pos.x) * 0.05, kz + (o.pos.z - f.pos.z) * 0.05); if (how !== 'dodge') m.hits.add(o); }
}
/* a place in the ship's own frame on the plan: x across, z from the tear toward the bow */
const inHull = (f, x, z, o = _p) => { const e = f.wk, dx = x - f.pos.x, dz = z - f.pos.z, c = Math.cos(e.hy), s = Math.sin(e.hy); o.x = dx * c - dz * s; o.z = dx * s + dz * c; return o; };
const inFront = (f, x, z, o = _p) => { const dx = x - f.pos.x, dz = z - f.pos.z, c = Math.cos(f.yaw), s = Math.sin(f.yaw); o.x = dx * c - dz * s; o.z = dx * s + dz * c; return o; };
/* is one under it: between its legs, under its body or the lifted end of the ship */
const under = (f, o) => { if (f.wk.tip || o.pos.y > f.pos.y + 2) return false; const q = inFront(f, o.pos.x, o.pos.z); if (Math.abs(q.x) < 3.6 && q.z > -5.2 && q.z < 1.5) return true; const h = inHull(f, o.pos.x, o.pos.z); return Math.abs(h.x) < 4.3 && h.z > -1 && h.z < (f.wk.half ? 14 : 7); };
/* sand thrown up and a knock felt */
function boom(f, x, z, r, k) { say('wk_slam', _a.set(x, heightAt(x, z), z), 1); const p = G.player, d = p ? Math.hypot(p.pos.x - x, p.pos.z - z) : 99; G.cam?.shake(k * sat(1.25 - d / 30)); Sands.spray(x, z, Math.round(26 * k + 10), r, soft(x, z)); }

// ---- who stands on it while it goes about (coast-wreck-deck.js): its ship and its back go with it, and carry them
const onDeck = (f, o) => !!f.wk.hull && (f.wk.hull.aboard(o) || f.wk.back.aboard(o));
function decks(f, dt, jump = false) {
  const e = f.wk, A = f.anim.body.at, k = e.mv ? e.mv.k : null, up = e.awake || k === 'wake'; if (!e.hull) return; e.hull.free = !e.laid && (k === 'tip' || k === 'right' || f.dead);
  e.hull.solid = up && !e.laid; e.hull.quiet = e.laid && !!G.player && inside(f, G.player); e.back.solid = up && !e.laid; e.back.quiet = !up || e.laid; e.back.free = e.hull.free;
  e.hull.stand(A[J.hull], e.hy, dt, jump); e.back.stand(A[J.body], f.yaw + f.anim.by, dt, jump); if (e.fore && e.bowAt.t < 3) e.fore.stand(A[J.bow], e.bowAt.yaw, dt, false);
}

// ---- its mind
const fresh = () => ({ awake: false, mv: null, tip: 0, laid: false, lies: null, side: 1, half: false, bowAt: null, air: 0, deep: -9, cd: {}, last: null, cool: 0, n: 0, tips: 0, foot: new Array(LEGS).fill(0), footT: 0, gone: new Array(LEGS).fill(false), claw: [0, 0], torn: [false, false], prop: 0, dipW: 0.6, guard: 0, faceN: 0, work: 0, waves: [], shots: [], won: 0, broke: -1, lurch: 0, lurchT: -9, dry: 0, wet: null, at: false, brace: -9, tn: null, struck: -1, pick: -1, press: 0, fore: null, sea: null, seaT: -99, mends: 0, lowAt: 1, part: 'shell', partT: -9, hx: 0, hy_: 0, hz: 0, turnV: 0, deckT: 0, ring: null, lit: false });
/* its legs (Session 3965; Michael, 28 Dec 2026: "it's pretty mobile at first, but slows down as you take it's legs out. If you take all 4 out on one side, it
   falls over"). What is broken stays broken. `left` how many a side has; `lame` which side has lost all four; `mob` how well it goes, 1 whole and 0.3 at the
   worst; `give` which way it lists: over 0 to its right and under it to its left */
const left = (e, s) => { let n = 0; for (let i = s > 0 ? 0 : 4, z = i + 4; i < z; i++) if (!e.gone[i]) n++; return n; }, legs = (e) => left(e, 1) + left(e, -1);
const lame = (e) => (left(e, 1) ? (left(e, -1) ? 0 : -1) : 1);
const mob = (e) => (e.prop ? 0.3 : clamp(1 - (LEGS - legs(e)) * 0.115, 0.3, 1));
const sideSum = (e, s) => { let n = 0; for (let i = s > 0 ? 0 : 4, z = i + 4; i < z; i++) n += e.gone[i] ? 1 : 0.45 * Math.min(1, e.foot[i] / CRAB.leg); return n; };
const give = (f) => { const e = f.wk; return e.prop ? 0 : clamp((sideSum(e, 1) - sideSum(e, -1)) / 3, -1, 1); };
/* it lies and will not get up: that side has no legs and no claw to be propped on, or there is no leg left on it */
const spent = (e) => { const s = lame(e); return !!s && (e.torn[s > 0 ? 0 : 1] || !legs(e)); };
/* a leg goes */
function snapLeg(f, i) {
  const e = f.wk, q = f.anim.feet[i], s = i < 4 ? 1 : -1, busy = e.mv && ['tip', 'right', 'rend'].includes(e.mv.k); e.gone[i] = q.gone = true; q.bt = 0; q.ka = null; e.broke = i; if (f.anim.ankle[i]) _a.copy(f.anim.knee[i]); say('wk_snapleg', _a, 1); say('wk_groan', f.pos, 1); G.hitstop = Math.max(G.hitstop, 0.12); G.cam?.shake(0.5); Sands.splinter(_a, 16); Sands.spray(q.x, q.z, 18, 1.4, true); if (busy) return;
  if (!left(e, s)) { stopped(f); over(f, s); } else if (!e.air) { stopped(f); go(f, 'buckle', { i, side: s }); if (legs(e) > 4) { e.work = 99; e.cd.skitter = 0; } }
}
/* and a claw */
function snapClaw(f, c) {
  const e = f.wk; e.torn[c] = true; say('wk_snapleg', f.anim.tipAt[c], 1); say('wk_roar', f.anim.face, 1); G.hitstop = Math.max(G.hitstop, 0.12); G.cam?.shake(0.5); Sands.splinter(f.anim.tipAt[c], 26); if (e.tip || e.air || (e.mv && e.mv.k === 'rend')) return;
  stopped(f); if (e.prop === (c ? -1 : 1)) over(f, e.prop); else go(f, 'flinch', { claw: c });
}
/* what it was at is broken off: nothing left in its claw, no mark, no shadow */
function stopped(f) { const e = f.wk; ends(f, e.mv); if (e.mv && e.mv.k === 'stuck' && e.mv.mast) e.mv.mast.lean = 0; e.mv = null; mark(f, null); shadow(f, null); f.anim.pin.k = 0; }
/* it likes the wet: left on dry sand it sidles to the nearest pool, its face to you the whole way, till its legs are in it */
/* (its feet are eight metres out from its middle: over a pool it straddles it and all of them are dry, so what it brings
   there is the middle of one side's feet. `berth`: where it must stand for that, turned as it is) */
const berth = (f, P, s) => { const c = Math.cos(f.yaw), n = Math.sin(f.yaw), x = s * 7.2, z = -0.6; return [P[0] - x * c - z * n, P[1] + x * n - z * c]; };
function wetward(f, dt, tg) {
  const e = f.wk, Q = CRAB.wet; if (!e.wet) {
    if (e.dry < Q.dry || e.at) return false; let best = 1e9, at = null;
    for (const P of POOLS) for (const s of [1, -1]) { const [x, z] = berth(f, P, s); if (Math.hypot(x - AT.x, z - AT.z) > CRAB.room || inland(x, z) < 8 || Sands.masts.some((m) => !m.down && Math.hypot(m.x - x, m.z - z) < 7)) continue; const d = Math.hypot(x - f.pos.x, z - f.pos.z); if (d < best) { best = d; at = { P, s, t: 0 }; } }
    if (!at) return false; e.wet = at; say('wk_groan', f.pos, 0.6);
  }
  const w = e.wet, [x, z] = berth(f, w.P, w.s), dx = x - f.pos.x, dz = z - f.pos.z, l = Math.hypot(dx, dz); w.t += dt; if (e.at || G.t < e.brace) { e.wet = null; e.dry = 0; return false; } /* somebody has it by the legs: it stands */ if (e.sunk > Math.min(2, legs(e) / 3) || l < 0.7 || w.t > Q.most) { e.wet = null; e.dry = e.sunk > 1 ? 0 : Q.dry - Q.again;   /* not there yet: a blow or two, and on again */ e.cool = Math.min(e.cool, 0.3); return false; }
  turnTo(f, Math.atan2(f.pos.x - tg.pos.x, f.pos.z - tg.pos.z), 0.3, dt); const v = Q.pace * mob(e) * Math.min(1, 0.35 + l * 0.3) * (e.half ? 1.2 : 1); steer(f, dx / l * v, dz / l * v, dt, 3); return true;
}
function go(f, k, o) { const e = f.wk; ends(f, e.mv); e.mv = Object.assign({ k, t: 0, n: ++f.swingN, hits: new Set(), did: false }, o); e.last = k; e.cd[k] = G.t + (CRAB.cd[k] || 0) * (e.half ? 0.75 : 1) * (k === 'skitter' ? 2 - mob(e) : 1) + (MOVES[k].dur < 50 ? MOVES[k].dur : 0); return e.mv; }
function done(f) { const e = f.wk, m = e.mv, R = rng('gap:' + f.id + ':' + f.swingN + ':' + S.w.day); e.mv = null; const B = m && (m.k === 'stab' || m.k === 'rake' || m.k === 'squat' || m.k === 'skitter' || m.k === 'pound' || m.k === 'pinch' || m.k === 'bite') ? CRAB.beat : CRAB.gap; e.cool = R.range(B[0], B[1]) * (e.half ? 0.7 : 1); mark(f, null); }
/* the ground's warnings, for one who has asked for them (`groundMarks`): one ring, where it will come down */
let ringG = null;
function mark(f, x, z, r, k = 1) { const e = f.wk; if (x === null || !groundMarks()) { if (e.ring) { e.ring.parent?.remove(e.ring); e.ring.material.dispose(); e.ring = null; } return; } if (!ringG) { ringG = new THREE.RingGeometry(0.93, 1, 48); ringG.rotateX(-Math.PI / 2); } if (!e.ring) { e.ring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false })); G.scene.add(e.ring); } e.ring.position.set(x, heightAt(x, z) + 0.08, z); e.ring.scale.setScalar(r); e.ring.material.color.setRGB(1.4 * k, 0.7 * k, 0.2 * k); }

/* is one at its legs: under it, or within a stride and a blade of one that stands. Once there they are until they are well off */
function atLegs(f, o) { const e = f.wk, r = e.at ? 4.6 : 3.3; if (e.tip || e.air || o.pos.y > f.pos.y + 2.2) return false; return under(f, o) || f.anim.feet.some((q) => q.out > 0.5 && !q.gone && Math.hypot(q.x - o.pos.x, q.z - o.pos.z) < r); }
/* how a thing of that weight comes round: a groan, then leg by leg, slowly, till it faces them; and it stands where it is while
   somebody is at its legs or has just struck one */
function bear(f, want, dt) {
  const e = f.wk, Q = CRAB.slow, off = angDelta(f.yaw, want); e.turnV = 0; if (e.at || G.t < e.brace) { e.tn = null; return; }
  if (!e.tn) { if (Math.abs(off) < Q.slack) return; e.tn = { t: 0 }; say('wk_groan', f.pos, 0.55); }
  const n = e.tn; n.t += dt; if (n.t < Q.groan) { f.anim.shake = Math.max(f.anim.shake, 0.3); return; }
  turnTo(f, want, (e.half ? Q.half : Q.rate) * Math.max(0.55, mob(e)) * smooth(Q.groan, Q.groan + 0.4, n.t), dt); if (Math.abs(angDelta(f.yaw, want)) < 0.05) e.tn = null;
}
/* and as it draws a blow back it comes round a little, with the same weight */
const wind = (f, want, k, dt) => { const e = f.wk; if (!e.at && G.t >= e.brace) turnTo(f, want, k * CRAB.slow.wind, dt); };
function turnTo(f, want, k, dt) { const was = f.yaw; f.yaw += clamp(angDelta(f.yaw, want), -k * dt, k * dt); f.wk.turnV = angDelta(was, f.yaw) / Math.max(dt, 1e-3); }
/* the ship comes after it as a cart does: its tail stays where it was, and it is brought round by being drawn */
function trail(f, dt) { const e = f.wk; if (e.tip) return; const v = Math.hypot(f.vel.x, f.vel.z), L = e.half ? 8 : 15; if (v > 0.05) { const way = Math.atan2(-f.vel.x, -f.vel.z); e.hy += clamp(Math.sin(angDelta(e.hy, way)) * v / L, -1.6, 1.6) * dt; } const lim = e.half ? 0.5 : 0.85, off = angDelta(f.yaw, e.hy); if (Math.abs(off) > lim) e.hy = f.yaw + Math.sign(off) * lim; e.hy += angDelta(e.hy, f.yaw) * (1 - Math.exp(-(e.half ? 1.6 : 0.35) * dt)); }

export function mind(f, dt, tg, d) {
  const e = f.wk; f.mode = 'move'; f.act = null; f.block = false; if (e.awake) f.ai = 'fight';
  if (!e.awake) { if (G.player && G.player.target === f && !e.mv) G.player.target = null; /* until it stirs it is a wreck, and nothing marks it as more */ f.vel.set(0, 0, 0); if (e.mv && e.mv.k === 'wake') { wake(f, dt); return true; } f.ai = 'idle'; if (tg && !tg.dead && (e.lit || stirs(f, tg))) { f.aggro(true); f.ai = 'fight'; rouse(f); } return true; }
  going(f, dt, H);
  /* nobody left to fight. It ends what it was doing and stands over them, and is there until they wake elsewhere and everything is made again (`spawnFoes`): it
     was put back to sleep in its bed in the same instant, which from where one lay was a thing as big as a ship gone (Session 3965; "if you die fighting it, it disappears") */
  if (!tg) { if (e.mv) { act(f, dt, G.player); trail(f, dt); return true; } f.vel.x = damp(f.vel.x, 0, 5, dt); f.vel.z = damp(f.vel.z, 0, 5, dt); e.dipW = 1; e.guard = 0; if (!e.won) { e.won = G.t; go(f, 'bar'); say('wk_roar', f.anim.face, 0.9); } trail(f, dt); return true; } e.won = 0;
  /* one who has gone right away: it goes back where it lay and digs itself in, and is whole again when it is next met */
  if (Math.hypot(tg.pos.x - AT.x, tg.pos.z - AT.z) > 105) { if (e.mv) act(f, dt, tg); if (G.boss === f) G.boss = null; if (e.mv) { trail(f, dt); return true; } const dx = AT.x - f.pos.x, dz = AT.z - f.pos.z, l = Math.hypot(dx, dz); e.lostT ||= G.t; if (l < 1.5 || G.t - e.lostT > 25) go(f, 'dig'); else { const v = 5 * Math.max(0.5, mob(e)); f.vel.x = damp(f.vel.x, dx / l * v, 3, dt); f.vel.z = damp(f.vel.z, dz / l * v, 3, dt); } trail(f, dt); return true; } e.lostT = 0;
  if (!G.boss) G.boss = f; e.cool -= dt * (e.press > CRAB.press ? 3 : 1); if (G.t - e.footT > 2.2) e.press = 0; /* one who swings and swings has its answer the sooner; to step off is to begin again */ e.at = atLegs(f, tg); spot(f, tg); for (const o of targets(f)) if (o.down && !o.dead && f.dist0(o) < 20) f.shove(o);
  { let n = 0; for (const q of f.anim.feet) if (q.sunk > 0.45) n++; e.sunk = n; e.dry = n > 1 ? 0 : e.dry + dt * (Math.hypot(f.pos.x - AT.x, f.pos.z - AT.z) > CRAB.wet.far ? 2.5 : 1);   /* led off along the beach it soon turns back */ }
  e.work = e.at ? e.work + dt : Math.max(0, e.work - dt * 0.5);
  if (e.mv) { act(f, dt, tg); trail(f, dt); return true; }
  if (!e.half && f.hp <= f.hpMax * CRAB.half) { go(f, 'rend'); say('wk_groan', f.pos, 1); return true; }
  /* somebody is walking about on its back */
  const up = foes(f).some((o) => onDeck(f, o)); e.deckT = up ? e.deckT + dt : 0; if (e.deckT > 1.5) { e.deckT = 0; go(f, 'buck'); say('wk_groan', f.pos, 0.8); return true; }
  if (!e.prop && (seaward(f, dt, tg) || wetward(f, dt, tg))) { trail(f, dt); return true; }
  const q = inFront(f, tg.pos.x, tg.pos.z, _d), dx = q.x, dz = q.z + 3, r = Math.hypot(dx, dz), want = Math.atan2(f.pos.x - tg.pos.x, f.pos.z - tg.pos.z), off = Math.abs(angDelta(f.yaw, want)), can = (k) => G.t >= (e.cd[k] || -9), n = legs(e), R1 = !e.torn[0] && e.prop !== 1, L1 = !e.torn[1] && e.prop !== -1, clean = !e.waves.length && !e.shots.length;
  /* it leans down to look at one before it, and lays the great claw over its face against one who shoots from off */
  e.dipW = off < 1.1 && r < 17 ? 1 : 0.55; e.guard = damp(e.guard, R1 && shoots(tg) && r > 9 && off < 0.8 ? 1 : 0, 3, dt);
  if (e.cool <= 0 && !tg.floored) {
    const L = [], add = (k, w) => { if (w > 0 && can(k)) L.push([k, k === e.last ? w * 0.2 : w]); }, below = under(f, tg);
    /* nothing is begun while a ring of sand is still running, or something is in the air: one thing to get out of the way of at a time */
    if (!clean) void 0;
    else if (e.at) {
      const R0 = Math.hypot(dx, q.z + 1.2), rk = R0 > 3.5 && R0 < 11 && (dx > 0 ? R1 && q.z < 3.2 : L1 && q.z < -4.2); if (n > 2) add('stab', below ? 3 : 5); if (rk) add('rake', 4);   /* as far back as each arm goes: the small one's side is the safer */ if (!e.prop && (below || R0 < 10.6)) add('squat', below ? 6 : 3); if (e.prop && R0 < 8) add('drop', 5);
      if (off < 0.6 && r < 7.6) { add('bite', 3); if (L1) { add('nip', 2); add('pinch', 2); } }
      /* it will not stand to be worked at: after a while of it, it is off to one side */
      if (e.work > 7 && n > 4 && !e.prop) add('skitter', e.work > 13 ? 60 : 6);
    }
    else if (tg.pos.y - f.pos.y < 5) {
      if (off < 0.75) {
        if (r < 6.6) add('bite', 4); if (r < 7.6 && L1) { add('nip', 3); add('pinch', 3); } if (r > 4 && r < 11.6 && R1) { add('sweep', 4); add('slam', 3); } if (r > 5.5 && r < 13.5 && R1) add('snap', 3.2); if (r > 3 && r < 15 && !e.prop && (R1 || L1)) add('pound', 3.4); if (r > 6 && r < 17) add('jet', 1.6);
        if (r > 8 && n > 4 && !e.prop && clear(f, want, 21)) add('rush', 2.2); if (r > 6 && r < 20 && n > 5 && !e.prop) add('leap', e.half ? 4 : 2.2); if (r > 13) add(R1 ? 'hurl' : 'lob', r > 19 ? 8 : 3.5); if (r > 13 && R1) add('lob', 1.6);
      }
      else if (off < 1.5 && r < 11 && R1) add('sweep', dx > 0 ? 3 : 0.5); if (n > 5 && !e.prop && off > 1.2) add('leap', 1.5); if (e.prop && r < 13) add('drop', 3); if (n > 4 && !e.prop && r < 15) add('skitter', 1.2);
    }
    if (e.sunk > 1) for (const l of L) if (l[0] === 'rush' || l[0] === 'leap') l[1] *= 0.4;   /* with its legs in the wet it is loath to leave */
    /* a mast between them: it does not see it, and reaches (which is how it is had) */
    if (Sands.caught(f.pos, tg.pos.x, tg.pos.z, 1.2)) for (const l of L) l[1] *= l[0] === 'snap' || l[0] === 'slam' ? 3.5 : 0.4;
    let sum = 0; for (const l of L) sum += l[1]; const R = rng('ai:' + f.id + ':' + f.swingN + ':' + S.w.day); let x = R() * sum, mv = null; for (const l of L) { x -= l[1]; if (x <= 0) { mv = l[0]; break; } }
    if (mv) { begin(f, mv, tg, R); return true; }
  }
  /* between blows it comes on, drawing the ship after it, or backs from one at its mouth */
  const sp = (e.half ? CRAB.quick : CRAB.walk) * mob(e) * (n < 6 ? 0.65 + 0.55 * Math.max(0, Math.sin(G.t * 4.2)) : 1) /* lame, it goes by drags */, on = r > (e.sunk > 1 ? 13 : 9) ? 1 : r < 4.2 ? -0.7 : 0; bear(f, want, dt); if (e.at || G.t < e.brace) { f.vel.x = damp(f.vel.x, 0, 7, dt); f.vel.z = damp(f.vel.z, 0, 7, dt); trail(f, dt); return true; } let vx = -Math.sin(f.yaw) * sp * on, vz = -Math.cos(f.yaw) * sp * on; if (!on && e.cool > 0) { const s = Math.sin(G.t * 0.35) > 0 ? 1 : -1; vx = Math.cos(f.yaw) * s * sp * 0.75; vz = -Math.sin(f.yaw) * s * sp * 0.75; }
  if (off > 1.2) { vx *= 0.3; vz *= 0.3; } if (r < 13 && Sands.caught(f.pos, tg.pos.x, tg.pos.z, 1.2)) { f.vel.x = damp(f.vel.x, 0, 4, dt); f.vel.z = damp(f.vel.z, 0, 4, dt); } else steer(f, vx, vz, dt, 3); trail(f, dt); return true;
}
/* it keeps to its own stretch of the beach, and goes round what stands on it */
function steer(f, vx, vz, dt, k, free = false) {
  const e = f.wk; if (!free) { const hx = f.pos.x - AT.x, hz = f.pos.z - AT.z, h = Math.hypot(hx, hz); if (h > CRAB.room) { const o = (vx * hx + vz * hz) / h; if (o > 0) { vx -= hx / h * o; vz -= hz / h * o; } vx -= hx / h * 1.2; vz -= hz / h * 1.2; } if (inland(f.pos.x, f.pos.z) < 8) vx -= 2; }
  for (const m of Sands.masts) { if (m.down) continue; const dx = f.pos.x - m.x, dz = f.pos.z - m.z, l = Math.hypot(dx, dz); if (l < 7.5) { const w = (7.5 - l) * 0.9; vx += dx / l * w; vz += dz / l * w; } }
  if (soft(f.pos.x, f.pos.z)) { vx *= 0.75; vz *= 0.75; } f.vel.x = damp(f.vel.x, vx, k, dt); f.vel.z = damp(f.vel.z, vz, k, dt); void e;
}
/* no mast stands where a rush would take it: they are the player's to use, and it does not clear them away */
const clear = (f, yaw, d) => !Sands.caught(f.pos, f.pos.x - Math.sin(yaw) * d, f.pos.z - Math.cos(yaw) * d, 5.4);
/* does one who comes near wake it: before the claw that shuts the ship, a little further; along its side, near */
const stirs = (f, o) => { if (o.mode === 'dive') return false; const q = inHull(f, o.pos.x, o.pos.z); return q.z < 1 ? Math.hypot(q.x, q.z + 1) < 8.5 : q.z < 12 ? Math.abs(q.x) < 8 : Math.hypot(q.x, q.z - 12) < 7; };
function rouse(f) { go(f, 'wake'); G.boss = f; Sands.rise(); say('wk_wake', f.pos, 1); G.cam?.shake(0.3); }
function wake(f, dt) {
  const e = f.wk, m = e.mv, t0 = m.t; m.t += dt; const t = m.t, at = (x) => t0 < x && t >= x; f.ai = 'fight'; if (!G.boss) G.boss = f;
  if (!G.noDraw && G.fx) Sands.pour(f, dt, t < 3.2 ? 1 : 0.3); if (at(0.7)) { say('wk_drag', f.anim.tipAt[0], 1); G.cam?.shake(0.35); } if (at(1.6)) { say('wk_groan', f.pos, 1); G.cam?.shake(0.4); } if (at(MOVES.wake.at)) { say('wk_roar', f.anim.face, 1); G.cam?.shake(0.5); }
  /* whoever stands against it as it comes out is moved off, and not hurt by it */
  for (const o of foes(f)) if (t > 0.5) f.shove(o);
  if (t >= MOVES.wake.dur) { e.awake = true; done(f); e.cool = 0.3; e.lowAt = f.hp; e.cd.skitter = G.t + 6; }
}
/* the sea. Hurt enough, it goes for it */
function seaward(f, dt, tg) {
  const e = f.wk, Q = CRAB.sea; if (!e.sea) { if (e.at || e.mends >= Q.mend.length || !e.tips || G.t < e.seaT || e.lowAt - f.hp < f.hpMax * Q.lost || f.hp > f.hpMax * 0.86) return false; e.sea = { t: 0 }; say('wk_roar', f.anim.face, 0.8); mark(f, null); }
  /* struck in a leg on its way, it stands and turns on them */
  if (G.t < e.brace) { e.sea = null; e.seaT = G.t + Q.wait; e.lowAt = f.hp; return false; }
  const s = e.sea; s.t += dt; const g = 4, x = f.pos.x, z = f.pos.z; let nx = inland(x - g, z) - inland(x + g, z), nz = inland(x, z - g) - inland(x, z + g); const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; const want = Math.atan2(-nx, -nz), deep = inland(x, z);
  /* stood in its way, it stops for you */
  for (const o of foes(f)) { const dx = o.pos.x - x, dz = o.pos.z - z, r = Math.hypot(dx, dz); if (r < Q.near && s.t > 0.8 && Math.abs(angDelta(want, Math.atan2(-dx, -dz))) < Q.wide && o.pos.y < f.pos.y + 3) { e.sea = null; e.seaT = G.t + Q.wait; e.lowAt = f.hp; f.vel.multiplyScalar(0.2); go(f, 'bar'); say('wk_roar', f.anim.face, 1); return true; } }
  if (deep < Q.deep || s.t > 40) { e.sea = null; if (deep < Q.deep) { go(f, 'mend', { from: f.hp, most: f.hpMax * Q.mend[e.mends], hurt: 0 }); e.mends++; say('wk_plash', f.pos, 1); } else e.seaT = G.t + Q.wait; return true; }
  turnTo(f, want, e.at ? 0.15 : 0.6, dt); const slow = (Math.abs(angDelta(f.yaw, want)) > 0.9 ? 0.45 : 1) * (e.at ? 0.22 : 1) /* one at its legs has time to strike, and that stops it */, v = Q.pace * slow * Math.max(0.5, mob(e)) * (e.half ? 1.15 : 1); steer(f, nx * v, nz * v, dt, 2.5, true); return true;
}

/* what the moves of coast-wreck-acts.js are lent */
const H = { shadow, spray: (x, z, n, up) => Sands.spray(x, z, n, up), foes, land, boom, wind, under, inFront, turnTo, mob,
  /* is there beach for it that way: inside its own stretch, off the grass and out of the deep, and no mast in its road */
  room: (f, x, z, d = 4) => { const X = f.pos.x + x * d, Z = f.pos.z + z * d; return Math.hypot(X - AT.x, Z - AT.z) < CRAB.room + 5 && inland(X, Z) > 5 && !Sands.caught(f.pos, X, Z, 5); },
  /* which side it goes off to: whichever has room, and of two the one that brings it less far from them */
  way: (f, tg, R) => { const c = Math.cos(f.yaw), s = Math.sin(f.yaw), a = H.room(f, c, -s, 13), b = H.room(f, -c, s, 13); const p = inFront(f, tg.pos.x, tg.pos.z); /* off from whoever is at its legs, three times in four; and the fourth over them */ return a && b ? ((p.x > 0) === (R() < 0.25) ? 1 : -1) : a ? 1 : b ? -1 : Math.hypot(f.pos.x + c * 13 - AT.x, f.pos.z - s * 13 - AT.z) < Math.hypot(f.pos.x - c * 13 - AT.x, f.pos.z + s * 13 - AT.z) ? 1 : -1; } };
export function begin(f, k, tg, R) {
  const e = f.wk, m = go(f, k); f.vel.multiplyScalar(0.4); if (MORE[k]) { begins(f, k, m, tg, R, H); return; } if (k === 'rush') { m.side = inHull(f, tg.pos.x, tg.pos.z).x > 0 ? 1 : -1; m.side = R() < 0.5 ? 1 : -1; say('wk_clack', f.anim.face, 1); } else if (k === 'jet') { m.at = 0; m.dirS = R() < 0.5 ? 1 : -1; say('wk_gulp', f.anim.face, 1); } else if (k === 'slam') { say('wk_lift', f.anim.tipAt[0], 1); } else if (k === 'snap') say('wk_open', f.anim.tipAt[0], 1); else if (k === 'sweep') say('wk_drag', f.anim.tipAt[0], 1); else if (k === 'nip') say('wk_clack', f.anim.tipAt[1], 0.8); else if (k === 'squat' || k === 'leap') say('wk_groan', f.pos, 0.9); else if (k === 'rake') { const q = inFront(f, tg.pos.x, tg.pos.z); m.side = q.x >= 0 ? 1 : -1; m.r = clamp(Math.hypot(q.x, q.z + 1.2) - 0.4, 5, 10.6); say('wk_drag', f.anim.tipAt[m.side > 0 ? 0 : 1], 1); } else if (k === 'stab') { m.i = lifts(f, tg); reachTo(f, m, tg.pos.x, tg.pos.z); say('wk_suck', f.anim.ankle[m.i], 1); say('wk_lift', f.anim.knee[m.i], 1); } void e;
}
/* the leg it strikes with: the nearest that can come down there and is not the one being struck, nor giving */
function lifts(f, tg) { const e = f.wk, an = f.anim; let b = 1e9, k = e.gone.indexOf(false); for (let i = 0; i < LEGS; i++) { if (e.gone[i] || i === e.struck && G.t - e.footT < 4 && legs(e) > 1) continue; const h = HIP[i % 4]; an.world((i < 4 ? 1 : -1) * h[0], 0, h[2], _a); const r = Math.hypot(tg.pos.x - _a.x, tg.pos.z - _a.z), q = Math.hypot(an.feet[i].x - tg.pos.x, an.feet[i].z - tg.pos.z) + (r > 9 ? 9 : 0) + (e.foot[i] > 0 ? 2.5 : 0); if (q < b) { b = q; k = i; } } return k; }
/* where it comes down: on them, no further from its hip than it reaches */
function reachTo(f, m, x, z) { const h = HIP[m.i % 4]; f.anim.world((m.i < 4 ? 1 : -1) * h[0], 0, h[2], _a); const dx = x - _a.x, dz = z - _a.z, l = Math.hypot(dx, dz) || 1, r = clamp(l, 2.6, 9.4); m.x = _a.x + dx / l * r; m.z = _a.z + dz / l * r; }
/* over it goes, on one side */
export function over(f, side) { const e = f.wk; e.side = side || 1; e.tips++; e.sea = e.wet = null; e.air = 0; e.prop = 0; e.work = 0; f.vel.set(0, 0, 0); go(f, 'tip', { open: CRAB.open[Math.min(e.tips, CRAB.open.length) - 1], heave: 0, y0: angDelta(f.yaw, e.hy) }); e.lowAt = Math.max(e.lowAt, f.hp); say('wk_fall', f.pos, 1); mark(f, null); }

function act(f, dt, tg) {
  const e = f.wk, m = e.mv, k = m.k, df = MOVES[k], t0 = m.t; m.t += dt; const t = m.t, at = (x) => t0 < x && t >= x, an = f.anim, want = Math.atan2(f.pos.x - tg.pos.x, f.pos.z - tg.pos.z), still = () => { f.vel.x = damp(f.vel.x, 0, 7, dt); f.vel.z = damp(f.vel.z, 0, 7, dt); }; e.turnV = 0; let dur = df.dur;
  if (k !== 'rush' && k !== 'leap' && k !== 'skitter') still(); if (MORE[k]) { acts(f, m, k, t0, t, dt, tg, H); if (e.mv !== m) return; if (k === 'pinch' && m.got) dur = m.gotT + MORE.pinch.look + 1; if (k === 'dig' && t >= dur) { f.reset(); return; } }
  if (k === 'sweep') { if (t < df.at - df.lock) wind(f, want, 1.1, dt); if (e.half) dur = df.dur2; if (at(df.at)) { say('wk_sweep', an.tipAt[0], 1); m.hits.clear(); } if (e.half && at(df.back[0])) { say('wk_sweep', an.tipAt[0], 1); m.hits.clear(); m.n = ++f.swingN; } if ((t > df.at && t0 < df.end + 0.03) || (e.half && t > df.back[0] && t0 < df.back[1] + 0.03)) { claw(f, 0, SWEEP, KNOCK, m, 1.25); const p = an.tipAt[0]; Sands.spray(p.x, p.z, 3, 0.8, soft(p.x, p.z)); const M = Sands.met(an.wrist[0], p); if (M && t < df.end + 0.03) { stick(f, M); return; } } }
  else if (k === 'slam') {
    if (t < df.at - df.lock) { wind(f, want, 1.2, dt); aimAt(f, tg, m, df); } mark(f, m.x, m.z, df.r, sat(t / df.at)); { const h = smooth(0.15, df.at * 0.6, t), fall = smooth(df.at - 0.35, df.at, t); shadow(f, m.x, m.z, lerp(df.r * 1.55, df.r, fall), 0.5 * h + 0.35 * fall); } if (at(df.at - 0.42)) say('wk_down', an.tipAt[0], 1); if (t < df.at + 0.02) { an.pin.p.set(m.x, heightAt(m.x, m.z) + 0.75, m.z); _a.set(m.x - f.pos.x, 0, m.z - f.pos.z).normalize(); an.pin.d.set(_a.x, -0.42, _a.z).normalize(); }
    if (at(df.at)) { mark(f, null); shadow(f, null); const M = Sands.caught(f.pos, m.x, m.z, 1.5); if (M) { stick(f, M); return; } Sands.brush(m.x, m.z, 3.8); boom(f, m.x, m.z, df.r + 0.6, 0.8); for (const o of foes(f)) { if (Math.hypot(o.pos.x - m.x, o.pos.z - m.z) < df.r + o.radius * 0.5 && o.pos.y - f.pos.y < 2.2) { land(f, o, SLAM, KNOCK, m.n, m.x, m.z); m.hits.add(o); } } claw(f, 0, SLAM, KNOCK, m, 0.9); }
  }
  else if (k === 'snap') {
    if (t < df.at - df.lock) { wind(f, want, 1.3, dt); aimAt(f, tg, m, { near: 9, far: df.far }); } if (!m.said && t > df.at - df.lock) { m.said = true; say('wk_creak', an.tipAt[0], 1); }
    if (at(df.at)) { say('wk_shoot', an.tipAt[0], 1); const M = Sands.caught(f.pos, f.pos.x + (m.x - f.pos.x) / m.r * df.far, f.pos.z + (m.z - f.pos.z) / m.r * df.far, 1.55); m.mast = M; }
    if (t >= df.at) { const u = smooth(0, df.out, t - df.at), M = m.mast, far = M ? Math.min(df.far, Math.hypot(M.x - f.pos.x, M.z - f.pos.z) + 1.4) : df.far, r = lerp(8, far, u), x = M ? (M.x - f.pos.x) : (m.x - f.pos.x), z = M ? (M.z - f.pos.z) : (m.z - f.pos.z), l = Math.hypot(x, z); an.pin.p.set(f.pos.x + x / l * r, f.pos.y + 1.45, f.pos.z + z / l * r); an.pin.d.set(x / l, -0.06, z / l).normalize(); if (t0 < df.at + df.out + 0.05) claw(f, 0, SNAP, KNOCK, m, 1.05); if (at(df.at + df.out)) { say('wk_shut', an.tipAt[0], 1); G.cam?.shake(0.3); if (M) { stick(f, M); return; } _a.lerpVectors(f.pos, an.pin.p, 0.75); Sands.brush(an.pin.p.x, an.pin.p.z, 3.2) || Sands.brush(_a.x, _a.z, 3.2); } }
  }
  else if (k === 'stuck') { const M = m.mast, w = 0.5 + 0.5 * Math.sin(t * 5.2), a = Math.atan2(f.pos.x - M.x, f.pos.z - M.z); M.lean = 0.05 + 0.16 * w * sat(t / df.dur) + 0.1 * sat(t / df.dur); M.to = Math.atan2(f.pos.x - M.x, f.pos.z - M.z); an.pin.p.copy(m.p).addScaledVector(m.d, -0.6 * w * sat(t)); an.pin.d.copy(m.d); void a; if (Math.sin(t * 5.2) > 0.9 && G.t - (m.h || 0) > 0.7) { m.h = G.t; say('wk_haul', an.tipAt[0], 1); G.cam?.shake(0.2); for (const q of an.feet) if (Math.random() < 0.6) Sands.spray(q.x, q.z, 2, 0.6); } if (t >= df.dur) { Sands.fell(M, M.to); say('wk_mast', an.tipAt[0], 1); G.cam?.shake(0.6); const R = rng('tip:' + f.id + ':' + f.swingN + ':' + S.w.day), q = inFront(f, tg.pos.x, tg.pos.z); over(f, Math.abs(q.x) > 1 ? Math.sign(q.x) : R() < 0.5 ? 1 : -1); return; } }
  else if (k === 'nip') { if (t < df.at - df.lock) { wind(f, want, 1.6, dt); const q = inFront(f, tg.pos.x, tg.pos.z); m.lx = q.x; m.lz = q.z - 0.4; } if (at(df.at + 0.05)) say('wk_shut', an.tipAt[1], 0.7); if (t >= df.at - 0.02 && t0 < df.end) claw(f, 1, NIP, null, m, 0.75); }
  else if (k === 'rush') {
    if (t < df.at - df.lock) { wind(f, want + m.side * 0.95, 2.6, dt); m.go = want; } if (t > 0.45 && t < df.at && G.t - (m.c || 0) > 0.16) { m.c = G.t; say('wk_clack', f.pos, 0.6); }
    if (t < df.at) still(); else { const run = t < df.at + df.run, v = run ? df.v * smooth(0, 0.15, t - df.at) : 0; if (at(df.at)) { say('wk_rush', f.pos, 1); m.n = ++f.swingN; } f.vel.x = damp(f.vel.x, -Math.sin(m.go) * v, run ? 14 : 4, dt); f.vel.z = damp(f.vel.z, -Math.cos(m.go) * v, run ? 14 : 4, dt); if (run) { Sands.spray(f.pos.x + (Math.random() - 0.5) * 9, f.pos.z + (Math.random() - 0.5) * 9, 2, 0.9, soft(f.pos.x, f.pos.z)); Sands.ram(f); if (inland(f.pos.x, f.pos.z) < 6 || Math.hypot(f.pos.x - AT.x, f.pos.z - AT.z) > CRAB.room + 8) m.t = Math.max(m.t, df.at + df.run);
      for (const o of foes(f)) { if (m.hits.has(o) || o.pos.y - f.pos.y > 2.5) continue; const q = inFront(f, o.pos.x, o.pos.z), hit = Math.hypot(q.x / 5.4, (q.z + 1.6) / 4.6) < 1 || an.feet.some((w) => !w.gone && Math.hypot(w.x - o.pos.x, w.z - o.pos.z) < 0.9); if (!hit) continue; const sx = Math.cos(m.go), sz = -Math.sin(m.go), sd = (o.pos.x - f.pos.x) * sx + (o.pos.z - f.pos.z) * sz >= 0 ? 1 : -1; if (land(f, o, RUSH, KNOCK, m.n, f.pos.x, f.pos.z, sx * sd - Math.sin(m.go) * 0.5, sz * sd - Math.cos(m.go) * 0.5) !== 'dodge') m.hits.add(o); } } }
  }
  else if (k === 'jet') { if (t < df.at - df.lock) wind(f, want, 1.5, dt); if (at(df.at)) say('wk_jet', an.face, 1); const u = sat((t - df.at) / (df.end - df.at)); m.at = m.dirS * lerp(-df.swing, df.swing, u); if (t > df.at && t < df.end) jet(f, m, dt); if (t < df.at) Sands.gulp(f, dt); }
  else if (k === 'stab') {
    if (t < df.at - df.lock) reachTo(f, m, tg.pos.x, tg.pos.z); if (t < df.at) { mark(f, m.x, m.z, df.r, sat(t / df.at)); const fall = smooth(df.at - 0.35, df.at, t); shadow(f, m.x, m.z, lerp(2.5, 1.6, fall), 0.62 * smooth(0.05, 0.45, t) + 0.3 * fall); } if (at(df.at - 0.42)) say('wk_down', an.ankle[m.i], 1);
    if (at(df.at)) { mark(f, null); shadow(f, null); say('wk_slam', _a.set(m.x, heightAt(m.x, m.z), m.z), 0.7); G.cam?.shake(0.3); Sands.spray(m.x, m.z, 16, 1.5, soft(m.x, m.z)); for (const o of foes(f)) if (Math.hypot(o.pos.x - m.x, o.pos.z - m.z) < df.r + o.radius * 0.5 && o.pos.y - f.pos.y < 2.2) land(f, o, STAB, LIGHT, m.n, m.x, m.z); }
    if (at(df.out)) say('wk_suck', an.ankle[m.i], 0.8);
  }
  else if (k === 'rake') { const i = m.side > 0 ? 0 : 1, p = an.tipAt[i]; if (at(0.75)) say('wk_creak', p, 0.9); if (at(df.at)) say('wk_sweep', p, 1); if (t > df.at && t0 < df.end + 0.03) { claw(f, i, RAKE, LIGHT, m, i ? 0.8 : 1.05); Sands.spray(p.x, p.z, 3, 0.8, soft(p.x, p.z)); } }
  else if (k === 'buckle') { if (at(df.dur - 0.9)) { say('wk_heave', f.pos, 0.9); an.shake = 0.8; } }
  else if (k === 'squat') { if (t > df.at - 0.5 && t < df.at) Sands.pour(f, dt, 0.3); if (at(df.at)) { const h = _c.set(Math.sin(e.hy) * 3, 0, Math.cos(e.hy) * 3); boom(f, f.pos.x + h.x, f.pos.z + h.z, 6, 1); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; Sands.spray(f.pos.x + Math.cos(a) * 6, f.pos.z + Math.sin(a) * 6, 4, 1.4); } for (const o of foes(f)) if (under(f, o)) land(f, o, SQUAT, KNOCK, m.n, f.pos.x + h.x, f.pos.z + h.z); } if (t > df.at) for (const o of foes(f)) f.shove(o);
    /* and the sand it comes down on runs out in a low wave through its legs, and off a little way: a jump or a roll lets it by */
    if (at(df.at + 0.02)) wave(f, f.pos.x + Math.sin(e.hy) * 2, f.pos.z + Math.cos(e.hy) * 2, 5, 13); }
  else if (k === 'leap') {
    const l = df.at + df.air; if (t < df.at) { still(); wind(f, want, 1.4, dt); m.x0 = f.pos.x; m.z0 = f.pos.z; let dx = tg.pos.x + tg.vel.x * 0.5 - f.pos.x, dz = tg.pos.z + tg.vel.z * 0.5 - f.pos.z; const r = Math.hypot(dx, dz) || 1, q = Math.min(r, df.far) / r; m.x = f.pos.x + dx * q; m.z = f.pos.z + dz * q; const hx = m.x - AT.x, hz = m.z - AT.z, h = Math.hypot(hx, hz); if (h > CRAB.room + 6) { m.x = AT.x + hx / h * (CRAB.room + 6); m.z = AT.z + hz / h * (CRAB.room + 6); } for (const q of Sands.masts) if (!q.down) { const ex = m.x - q.x, ez = m.z - q.z, w = Math.hypot(ex, ez) || 1; if (w < 5) { m.x = q.x + ex / w * 5; m.z = q.z + ez / w * 5; } } /* a mast is felled by its claw and by nothing else: it does not come down on one */ }
    if (at(df.at)) { say('wk_leap', f.pos, 1); boom(f, f.pos.x, f.pos.z, 5, 0.4); m.n = ++f.swingN; } if (t >= df.at && t0 < l) { const u = sat((t - df.at) / df.air), px = lerp(m.x0, m.x, smooth(0, 1, u)), pz = lerp(m.z0, m.z, smooth(0, 1, u)); f.vel.x = (px - f.pos.x) / Math.max(dt, 1e-3); f.vel.z = (pz - f.pos.z) / Math.max(dt, 1e-3); e.air = 5.6 * 4 * u * (1 - u); mark(f, m.x, m.z, df.r, 0.4 + 0.6 * u); shadow(f, m.x, m.z, lerp(8.5, 6.2, u), 0.25 + 0.5 * u); }
    if (at(l)) { e.air = 0; mark(f, null); f.vel.set(0, 0, 0); for (const q of an.feet) { if (q.gone) continue; const R = FOOT[q.k]; an.world(q.s * R[0], 0, R[1], _a); q.x = _a.x; q.z = _a.z; q.t = 1; q.hurt = 0; } e.deep = G.t + df.stay - l; boom(f, f.pos.x, f.pos.z, 7, 1); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; Sands.spray(f.pos.x + Math.cos(a) * 5.5, f.pos.z + Math.sin(a) * 5.5, 5, 1.6); } for (const o of foes(f)) if (Math.hypot(o.pos.x - f.pos.x, o.pos.z - f.pos.z) < df.r + o.radius * 0.5 && o.pos.y - f.pos.y < 2.2) land(f, o, LEAP, KNOCK, m.n, f.pos.x, f.pos.z); Sands.ram(f, 3.6); m.n = ++f.swingN; wave(f, f.pos.x, f.pos.z, df.r + 0.6); /* and a ring of it runs out from under it */ }
    if (t > l) still();
  }
  else if (k === 'tip') tipped(f, m, t0, t, dt);
  else if (k === 'right') { if (t < 1.3) for (const o of foes(f)) if (!m.hits.has(o) && meets(f, o)) { m.hits.add(o); land(f, o, HEAVE, LIGHT, m.n, f.pos.x, f.pos.z); } /* its planks as they come up */ const u = smooth(0.15, 1.25, t); e.tip = 1 - u; if (t >= 1.25) e.tip = 0; if (at(1.2)) { e.prop = lame(e); e.broke = -1; e.dry = CRAB.wet.after; boom(f, f.pos.x, f.pos.z, 5, 0.5); say('wk_roar', an.face, 0.9); } }
  else if (k === 'rend') { if (at(0.4)) say('wk_creak', f.pos, 1); if (at(df.at)) sunder(f); }
  else if (k === 'buck') { if (at(df.at)) { say('wk_roar', f.pos, 0.8); const n = ++f.swingN; for (const o of foes(f)) if (onDeck(f, o)) { const q = inHull(f, o.pos.x, o.pos.z), s = q.x >= 0 ? 1 : -1; o.grounded = false; land(f, o, HEAVE, { fling: 8.5, up: 5.5, lie: 0.5, rise: 0.8 }, n, f.pos.x, f.pos.z, Math.cos(e.hy) * s, -Math.sin(e.hy) * s); } } }
  else if (k === 'mend') { f.hp = Math.min(f.hpMax, f.hp + f.hpMax * CRAB.sea.rate * dt * sat(t - 0.6)); m.got = (m.got || 0) + f.hpMax * CRAB.sea.rate * dt * sat(t - 0.6); Sands.wash(f, dt); if (at(1)) say('wk_mend', f.pos, 1); if (Math.floor(t / 1.6) !== Math.floor(t0 / 1.6)) say('wk_mend', f.pos, 0.8); if (m.got >= m.most || m.hurt > f.hpMax * 0.012 || (m.hurtN || 0) >= 4) { e.lowAt = f.hp; e.seaT = G.t + CRAB.sea.wait; go(f, 'bar'); say('wk_roar', an.face, 1); return; } }
  if (e.mv === m && m.t >= dur) done(f);
}
/* where a blow is aimed: at its mark, no nearer and no further than the claw goes */
function aimAt(f, tg, m, df) { const dx = tg.pos.x - f.pos.x, dz = tg.pos.z - f.pos.z, l = Math.hypot(dx, dz) || 1, r = clamp(l, df.near, df.far), a = f.yaw + clamp(angDelta(f.yaw, Math.atan2(-dx, -dz)), -0.45, 0.45); m.x = f.pos.x - Math.sin(a) * r; m.z = f.pos.z - Math.cos(a) * r; m.r = r; }
/* the claw has shut on a mast */
function stick(f, M) { const e = f.wk, an = f.anim, dx = M.x - f.pos.x, dz = M.z - f.pos.z, l = Math.hypot(dx, dz) || 1, d = new V3(dx / l, -0.05, dz / l).normalize(), y = f.pos.y + 1.9; go(f, 'stuck', { mast: M, d, p: new V3(M.x + d.x * 1.1, y, M.z + d.z * 1.1) }); an.pin.p.copy(e.mv.p); an.pin.d.copy(d); say('wk_bite', an.pin.p, 1); G.cam?.shake(0.45); G.hitstop = Math.max(G.hitstop, 0.08); }
/* wet sand out of its mouth, in a line that goes round slowly; whatever stands between stops it */
function jet(f, m, dt) {
  const df = MOVES.jet, yaw = f.yaw + m.at, p = f.anim.face, dx = -Math.sin(yaw), dz = -Math.cos(yaw), y1 = f.pos.y + 0.6; if (!G.noDraw && G.fx) for (let i = Math.floor(dt * 260 + Math.random()); i > 0; i--) { const s = 17 + Math.random() * 5, w = (Math.random() - 0.5) * 0.24, c = Math.cos(w), n = Math.sin(w), g = 0.5 + Math.random() * 0.5; G.fx.soft.emit(p.x, p.y - 0.7, p.z, (dx * c - dz * n) * s, -3.6 + Math.random() * 2, (dz * c + dx * n) * s, 0.75, 0.22 + Math.random() * 0.25, 0.42 * g + 0.1, 0.33 * g + 0.08, 0.2 * g + 0.06, 0.75, 3, 0.4, 1.3); }
  for (const o of foes(f)) { if (m.hits.has(o)) continue; const ox = o.pos.x - p.x, oz = o.pos.z - p.z, r = Math.hypot(ox, oz); if (r > df.far || r < 0.5 || o.pos.y > f.pos.y + 3.4) continue; if (Math.abs(angDelta(yaw, Math.atan2(-ox, -oz))) * r > df.wide * r * 0.6 + 0.85) continue; if (!Zones[f.zone].sight(p.x, y1 + 1.4, p.z, o.pos.x, o.pos.y + 1, o.pos.z)) continue; if (land(f, o, JET, LIGHT, m.n, p.x, p.z) !== 'dodge') m.hits.add(o); }
}
/* the dark under it as it comes down */
/* the shadow of what is about to come down, on the sand under it: small and dark as it nears, wide and faint while it is high.
   It is a thing of the world and no mark, so it is there whatever the settings say; it lies along the ground as it goes */
const RINGS = 5, ROUND = 28;
function shadow(f, x, z, r, k) {
  const e = f.wk; let M = e.shade; if (x === null) { if (M) M.visible = false; return; }
  if (!M) { const g = new THREE.BufferGeometry(), n = 1 + RINGS * ROUND, a = new Float32Array(n * 4), ix = []; for (let q = 0; q < n; q++) a[q * 4 + 3] = q ? 1 - smooth(0.55, 1, Math.ceil(q / ROUND) / RINGS) : 1; for (let q = 0; q < ROUND; q++) { const w = (q + 1) % ROUND; ix.push(0, 1 + w, 1 + q); for (let h = 0; h < RINGS - 1; h++) { const c = 1 + h * ROUND; ix.push(c + q, c + w, c + ROUND + q, c + w, c + ROUND + w, c + ROUND + q); } }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(a, 4)); g.setIndex(ix);
    M = e.shade = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x000000, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); M.frustumCulled = false; M.name = 'coast:wreck:shade'; f.rig.root.add(M); }
  const P = M.geometry.attributes.position; for (let q = 0; q < P.count; q++) { const h = q ? Math.ceil(q / ROUND) / RINGS * r : 0, a = q ? (q - 1) % ROUND / ROUND * TAU : 0, X = x + Math.cos(a) * h, Z = z + Math.sin(a) * h; P.setXYZ(q, X, heightAt(X, Z) + 0.05, Z); }
  P.needsUpdate = true; M.material.opacity = k; M.visible = true;
}
/* on its side */
/* `CRAB.most`: having lost that much of its health in one fall it begins to heave itself up, with all its warnings: a great blade had the
   better part of it in one (Session 3835) */
function tipped(f, m, t0, t, dt) {
  if (spent(f.wk)) m.open = 1e6; m.hp0 ??= f.hp; if (m.open < 20 && m.hp0 - f.hp > f.hpMax * CRAB.most && m.open - t > 3.7) m.open = t + 3.65;
  const e = f.wk, an = f.anim, at = (x) => t0 < x && t >= x, D = MOVES.tip, end = m.open, warn = [end - 3.6, end - 1.5];
  if (t < D.at) { e.tip = sat(t / D.at) ** 2; e.hy = f.yaw + m.y0 * (1 - smooth(0, D.at, t)); for (const o of foes(f)) if (t > 0.35) { const q = inHull(f, o.pos.x, o.pos.z), s = e.side, up = onDeck(f, o); /* one aboard slides as it leans, and is thrown clear once nobody could stand on it */ if ((up ? e.tip > 0.34 : q.x * s > 0 && q.z > -0.6 && meets(f, o)) /* the planks themselves, and no ground beside them (Session 4000) */ && !m.hits.has(o)) { m.hits.add(o); const c = Math.cos(e.hy), n = Math.sin(e.hy); land(f, o, HEAVE, { fling: up ? 11 : 9, up: 4.2, lie: 0.3, rise: 0.7 }, m.n, f.pos.x, f.pos.z, c * s, -n * s); } } return; }
  if (at(D.at)) { e.tip = 1; e.hy = f.yaw; const c = Math.cos(e.hy), n = Math.sin(e.hy); for (let z = 0; z < (e.half ? 15 : 22); z += 2.5) Sands.spray(f.pos.x + n * z + c * e.side * 4, f.pos.z + c * z - n * e.side * 4, 12, 1.8); say('wk_slam', f.pos, 1); say('wk_crash', f.pos, 1); G.cam?.shake(0.9); an.update(1e-4); Sands.lay(an.body.at[J.hull], e.side, e.hy, e.half); e.laid = true; e.lies = { x: f.pos.x, z: f.pos.z, yaw: e.hy }; for (const o of foes(f)) out(f, o, 0); }
  for (const w of warn) if (t > w && t < w + 0.75) { if (at(w) || t0 < w) { say('wk_heave', f.pos, 1); } m.heave = 1; G.cam?.shake(1.3 * dt); if (!G.noDraw && Math.random() < dt * 30) { _a.copy(an.soft[2]); _a.y += 5; G.fx?.dust(_a, 2); } } if (!(warn.some((w) => t > w && t < w + 0.75))) m.heave = 0;
  /* it does not lie still for it: what strikes, and when, is coast-wreck-soft.js's, and nothing else of it does any harm */
  m.lash = CRAB.lash; lash(f, m, t, dt, end, H);
  if (t >= end) { stopLash(f, m); const gone = throwOut(f); Sands.unlay(); e.laid = false; go(f, 'right'); for (const o of gone) e.mv.hits.add(o); say('wk_groan', f.pos, 1); say('wk_roar', an.face, 1); e.cd = { skitter: G.t + 8 }; }
}
/* one who is caught inside the planks as they are laid is put out on the hatches' side */
function out(f, o) { const q = inHull(f, o.pos.x, o.pos.z), e = f.wk, s = e.side, z1 = e.half ? HULL.len + 0.5 : 22; const l = (q.x - s * 1.6) * s; if (q.z < -0.5 || q.z > z1 || l < -3.6 || l > 4.0 || o.pos.y > f.pos.y + 7) return; const w = s * (1.6 + 4.6), c = Math.cos(e.hy), n = Math.sin(e.hy); o.pos.x = f.pos.x + w * c + q.z * n; o.pos.z = f.pos.z - w * n + q.z * c; o.pos.y = Math.max(o.pos.y, Zones[f.zone].groundAt(o.pos.x, o.pos.z, f.pos.y + 1.2)); }
/* it comes up: whoever is in the hold, or on its side, goes out by the hatch and down the beach */
/* do its planks, as they are drawn, touch a body */
const meets = (f, o) => { for (const h of [0.4, 1, 1.6]) if (touch(f, _d2.set(o.pos.x, o.pos.y + h, o.pos.z).clone(), 0.3) === 'shell') return true; return false; };
function throwOut(f) { const gone = []; const e = f.wk, n = ++f.swingN, s = e.side, c = Math.cos(e.hy), w = Math.sin(e.hy); for (const o of foes(f)) { const q = inHull(f, o.pos.x, o.pos.z), l = (q.x - s * 1.6) * s; if (e.hull && !inside(f, o) && e.hull.aboard(o)) { gone.push(o); o.grounded = false; land(f, o, HEAVE, { fling: 8, up: 5, lie: 0.5, rise: 0.8 }, n, f.pos.x, f.pos.z, -c * s, w * s); continue; } /* stood on its upper side: off the back of it as it comes up */ if (!inside(f, o) && !meets(f, o)) continue; gone.push(o); if (l < 4) { const z = clamp(q.z, 5, 12), k = s * (1.6 + 4.4); o.pos.x = f.pos.x + k * c + z * w; o.pos.z = f.pos.z - k * w + z * c; o.pos.y = heightAt(o.pos.x, o.pos.z) + 1.2; } o.grounded = false; land(f, o, HEAVE, { fling: 9.5, up: 5, lie: 0.5, rise: 0.8 }, n, f.pos.x, f.pos.z, c * s, -w * s); } return gone; }
/* at half its health it breaks the ship's fore part off, and leaves it lying */
function sunder(f) {
  const e = f.wk, M = f.anim.body.at[J.hull], c = _a.set(0, 1, 18).applyMatrix4(M); e.half = true; e.bowAt = { yaw: e.hy, p0: f.anim.drag || 0.1, s: Math.sin(e.hy * 7) > 0 ? 1 : -1, y: heightAt(c.x, c.z), m: null, t: 0 }; say('wk_crash', c, 1); say('wk_mast', c, 1); say('wk_roar', f.anim.face, 1); G.cam?.shake(1); G.hitstop = Math.max(G.hitstop, 0.12); Sands.splinter(c, 40); if (e.hull) { e.hull.shape.z1 = HULL.len; e.fore = Sands.fore = bowLump(f.zone); e.fore.lay(); e.fore.stand(M, e.hy, 0.01, true); }
  e.cd = {}; for (const o of foes(f)) { const q = inHull(f, o.pos.x, o.pos.z); if (Math.abs(q.x) < 5 && q.z > 13 && q.z < 25) land(f, o, HEAVE, { fling: 8, up: 4, lie: 0.4, rise: 0.8 }, ++f.swingN, c.x, c.z); }
}

// ---- what of it is where: for a blade, an arrow, a body and the eye
const segD = (p, a, b) => { _x.subVectors(b, a); _y.subVectors(p, a); const u = clamp(_x.dot(_y) / (_x.lengthSq() || 1), 0, 1); return _y.addScaledVector(_x, -u).length(); };
const open = (f) => !f.dead && f.wk.tip >= 1 && !!f.wk.mv && f.wk.mv.k === 'tip';
/* what a point touches: 'soft' (the tail, and its belly when it is over), 'leg<i>', 'claw<i>' (one that is not broken yet), 'face', 'limb', 'shell' (planks, its back, what is broken), or nothing */
function touch(f, p, pad, blade = false) {
  const an = f.anim, e = f.wk; if (Math.hypot(p.x - f.pos.x, p.z - f.pos.z) > 30) return null; const A = an.body.at;
  if (open(f)) { /* between its joints as well as at them: drawn out in a slap they are far apart (Session 4067) */ for (let i = 0; i < SOFT - 1; i++) { _x.subVectors(an.soft[i + 1], an.soft[i]); _y.subVectors(p, an.soft[i]); const u = clamp(_x.dot(_y) / (_x.lengthSq() || 1), 0, 1); if (_y.addScaledVector(_x, -u).length() < lerp(TAIL.r[i], TAIL.r[i + 1], u) + 0.16 + pad) return 'soft'; } if (fringe(an, p, pad * 0.7)) return 'soft'; }
  if (e.awake) {
    let limb = null; for (let i = 0; i < LEGS; i++) { const q = an.feet[i]; if (q.out < 0.5 || q.gone) continue; if (segD(p, an.knee[i], an.ankle[i]) < (blade && p.y < q.y + 4 ? 0.74 : 0.42) /* a blade is met a hand further out */ + pad) { if (!e.tip && !(e.mv && e.mv.k === 'stab' && e.mv.i === i && e.mv.t < MOVES.stab.at)) return 'leg' + i; limb = 'limb'; } else if (p.distanceTo(an.knee[i]) < 0.6 + pad) limb = 'limb'; } if (limb) return limb;
    if (p.distanceTo(an.face) < 1.3 + pad) return 'face'; for (let i = 0; i < 2; i++) if (segD(p, an.wrist[i], an.tipAt[i]) < (i ? 0.62 : 1.15) + pad) return e.torn[i] ? 'shell' : 'claw' + i; _c.set(0, 0.1, -1.5).applyMatrix4(A[J.body]); if (p.distanceTo(_c) < 2.4 + pad) return open(f) && _d2.copy(p).applyMatrix4(_m.copy(A[J.body]).invert()).y < 0.1 ? 'soft' : 'shell';
  } else for (let i = 0; i < 2; i++) if (segD(p, an.wrist[i], an.tipAt[i]) < (i ? 0.6 : 1.3) + pad) return 'shell';
  return plank(f, p, pad);
}
/* its ship: a plank of her here, or nothing */
function plank(f, p, pad) {
  const e = f.wk, A = f.anim.body.at;
  _c.copy(p).applyMatrix4(_m.copy(A[J.hull]).invert()); const z = _c.z, z1 = e.half ? HULL.len : HULL.bow; if (z < -0.6 || z > z1 || _c.y < keel(Math.max(z, 0)) - 0.3 - pad || _c.y > deckY(z) + 0.3 + pad) return null; const w = secX(clamp(_c.y, keel(Math.max(0, z)) + 0.05, deckY(z)), z), x = Math.abs(_c.x); if (x > w + 0.12 + pad) return null;
  /* on its side one may be within: only the planks themselves then */
  if (e.tip >= 1) { if (x > w - 0.35) return 'shell'; if (Math.abs(_c.y - deckY(z)) < 0.25 && !HULL.hatch.some((h) => z > h.z0 && z < h.z1 && x < h.w)) return 'shell'; return null; } return 'shell';
}
/* where one who has it marked is turned, and an arrow goes: a leg that is in the sand and near, or the soft of it, or its face */
const shoots = (q) => q.hand && (q.hand.harm === 'word' || q.hand.quick === 'snap');
/* for one who shoots (Session 3965): of the things it has to be hit in, the first in this order that is not behind its own planks or its broken claw from where they
   stand. A bow that is held on the soft of it from the wrong side put a hundred arrows into the ship. Asked four times a second */
function clearShot(f, tg) {
  const e = f.wk, an = f.anim, down = open(f), L = down ? [[an.soft[4], 'soft'], [an.face, 'face'], [an.belly, 'soft'], [an.soft[3], 'soft']] : [[an.face, 'face']]; if (e.shotT > G.t && e.shotAt !== undefined) return e.shotAt < 0 ? null : e.shotAt;
  if (!down) { for (let i = 0; i < LEGS; i++) if (!e.gone[i]) L.push([_d2.lerpVectors(an.ankle[i], an.knee[i], 0.3).clone(), 'leg']); } e.shotT = G.t + 0.25; e.shotAt = -1;
  for (let i = 0; i < L.length; i++) { const a = L[i][0], n = Math.ceil(Math.hypot(a.x - tg.pos.x, a.z - tg.pos.z) / 0.5); let ok = true; for (let q = Math.max(1, n - 34); q <= n; q++) { _d.set(tg.pos.x, tg.pos.y + 1.4, tg.pos.z).lerp(a, q / n); const k = touch(f, _d, 0.06); if (!k) continue; ok = k !== 'shell' && k !== 'limb'; break; } if (ok) { e.shotAt = i; e.shotV = (e.shotV || new V3()).copy(a); return i; } }
  return null;
}
/* where one with a blade in the hand is turned while it is down: the nearest of its skin to them, of the soft of it, its belly and its face, that no plank stands before;
   and with nothing locked, of what they look toward. It was the middle of a joint of it, or from outside its belly or its face wherever one looked: a third
   of the blows struck at the soft of it through the hatch were turned off it (Session 4067) */
/* does its hull stand between one who strikes and what their blade has got to, on its far side of a plank? The edge of a hatch that a blade clips is not that */
const walled = (f, att, v) => { if (!open(f)) return false; for (const h of [1.2, 1.75, 0.6]) { _q1.set(att.pos.x, att.pos.y + h, att.pos.z); let n = 0; for (let i = 1; i < 10; i++) if (plank(f, _q0.lerpVectors(_q1, v, i / 10), 0)) n++; if (n < 3) return false; } return true; };   /* (from the breast, the eyes and the belt alike: what shows over a hatch's lip can be struck over it) */
const PICK = Array.from({ length: SOFT + 1 }, () => ({ at: new V3(), cost: 0 }));
function skinOf(f, tg, o) {
  const an = f.anim, c = _d.set(tg.pos.x, tg.pos.y + 1.15, tg.pos.z), look = tg === G.player && !tg.target ? G.cam.yaw : null; let n = 0;
  const add = (q, d) => { const P = PICK[n++]; P.at.copy(q); P.cost = Math.max(0, d) + (look === null || d < 0.2 ? 0 : 2.4 * Math.max(0, Math.abs(angDelta(look, yawTo(c.x, c.z, q.x, q.z))) - 0.25)) + 0.6 * Math.max(0, Math.abs(q.y - c.y) - 0.7); };
  skins(an, c, add); _d2.subVectors(c, an.face); { const l = _d2.length() || 1; add(_b.copy(an.face).addScaledVector(_d2, Math.min(1, 1.15 / l)), l - 1.15); } add(an.belly, an.belly.distanceTo(c) - 0.3);
  const L = PICK.slice(0, n).sort((a, b) => a.cost - b.cost); for (const P of L) { if (P.cost > L[0].cost + 2.5) break; /* (never off to a far part of it for a plank's sake) */ let clear = true; for (let i = 1; i < 5 && clear; i++) { const k = touch(f, _q0.lerpVectors(c, P.at, i / 5), 0); if (k === 'soft' || k === 'face') break; if (k === 'shell') clear = false; } if (clear) return o.copy(P.at); } return o.copy(L[0].at);
}
function spot(f, tg) {
  const m = f.aimAt || (f.aimAt = new V3()), an = f.anim, e = f.wk, h = G.lock && G.lock.chosen(f, _a); if (h) { m.lerp(_a, 0.4); return; }
  if (shoots(tg) && !inside(f, tg) && Math.hypot(tg.pos.x - f.pos.x, tg.pos.z - f.pos.z) > 7) { if (clearShot(f, tg) !== null) { m.lerp(e.shotAt ? e.shotV : an.face.distanceTo(e.shotV) < 3 ? an.face : e.shotV, 0.4); return; } }
  if (open(f) && !shoots(tg)) { skinOf(f, tg, _a); m.lerp(_a, 0.55); return; }
  if (open(f)) {
    if (inside(f, tg)) { let b = 1e9, k = 3; for (let i = 1; i < 7; i++) { const q = Math.hypot(an.soft[i].x - tg.pos.x, an.soft[i].z - tg.pos.z); if (q < b) { b = q; k = i; } } _a.copy(an.soft[k]); }
    else { /* from outside: its face, its belly, or what the great hatch shows of the soft of it, whichever is nearest */ const D = (v) => Math.hypot(v.x - tg.pos.x, v.z - tg.pos.z), t = shoots(tg) ? D(an.soft[4]) : 1e9, q = D(an.belly), w = D(an.face); if (t < q && t < w) { _a.copy(an.soft[4]); if (t > 9) _a.y += TAIL.r[4] * 0.55; } else _a.copy(w < q ? an.face : an.belly); } m.lerp(_a, 0.3); return;
  }
  /* on its feet: the nearest thing to hand of its legs, its claws and its face. One who shoots has its face, or the claw that is laid over it */
  const far = shoots(tg), D = (v) => Math.hypot(v.x - tg.pos.x, v.z - tg.pos.z); if (far && D(an.face) > 9) { _a.copy(an.face); if (e.guard > 0.5) _a.lerpVectors(an.wrist[0], an.tipAt[0], 0.6); m.lerp(_a, 0.4); return; }
  let b = 11, k = -1; for (let i = 0; i < LEGS; i++) { if (e.gone[i] || e.mv && e.mv.k === 'stab' && e.mv.i === i && e.mv.t < MOVES.stab.at) continue; const q = D(an.ankle[i]) - (i === e.pick ? 0.9 : 0); if (q < b) { b = q; k = i; _a.lerpVectors(an.ankle[i], an.knee[i], 0.22); } }
  e.pick = k; { const q = D(an.face) - 1.6; if (q < b && an.face.y < f.pos.y + 3.4) { b = q; _a.copy(an.face); e.pick = -1; } } for (let c = 0; c < 2; c++) { _b.lerpVectors(an.wrist[c], an.tipAt[c], 0.55); const q = D(_b) + 1; if (!e.torn[c] && q < b && _b.y < f.pos.y + 3) { b = q; _a.copy(_b); e.pick = -1; } } if (b >= 11) _a.copy(an.face); m.lerp(_a, 0.4);
}

export function attach(f) {
  const o = f.row;
  const body = new Body(), e = f.wk = Object.assign(fresh(), { body, hy: AT.yaw }); f.rig = { root: body.root, mesh: body.mesh }; f.anim = new Stance(f); f.heavies = false; f.noPush = true; f.unique = true; f.aimAt = null; f.type = 'hulk'; f.name = HULK.name;
  body.u.tint.value.setRGB(1, 1, 1); if (!WAR.dread.includes('hulk')) WAR.dread.push('hulk');
  f.dist0 = (q) => Math.hypot(q.pos.x - f.pos.x, q.pos.z - f.pos.z); f.yawTo0 = (q) => yawTo(f.pos.x, f.pos.z, q.pos.x, q.pos.z);
  const home = () => { f.pos.set(AT.x, heightAt(AT.x, AT.z), AT.z); f.yaw = AT.yaw; e.hy = AT.yaw; };
  home(); Sands.still(false); Sands.asleep(); f.anim.update(1e-3); f.anim.update(2);
  /* for a look at it already down (the jump-in's flag `coast_wreck_tipped`): over as it is made, and it stays so longer */
  const down = () => { e.awake = true; for (let i = 4; i < 8; i++) { e.gone[i] = f.anim.feet[i].gone = true; f.anim.feet[i].bt = 9; } e.lowAt = f.hp; Sands.rise(); for (const q of f.anim.feet) { q.out = 1; q.set = false; } f.anim.lift = CRAB.stand; f.anim.inn = 0; f.anim.sand = 0.1; f.anim.drag = 0.03; over(f, -1); e.mv.t = MOVES.tip.at - 0.001; e.mv.y0 = 0; e.mv.open = 45; e.tip = 0.99; f.ai = 'fight'; };
  if (o && o.down) down();
  /* what is laid as solid does not move: wind, water or a light in its eyes (game/schools.js) turns and drags it only on its legs */
  const pin = () => { if (e.awake && !e.laid) return; const a = e.awake ? e.lies : AT; if (!a) return; f.pos.x = a.x; f.pos.z = a.z; f.yaw = e.hy = a.yaw; f.vel.set(0, 0, 0); };
  f.physics = (dt) => { pin(); f.pos.x += f.vel.x * dt; f.pos.z += f.vel.z * dt; f.pos.y = Math.max(heightAt(f.pos.x, f.pos.z), -1); f.grounded = true; };
  f.onStagger = () => { f.post = 0; }; f.onParried = () => {};
  const part = () => (e.partT === G.t ? e.part : open(f) ? 'soft' : 'shell');
  Object.defineProperty(f, 'armor', { get: () => { const k = part(); return k === 'soft' ? 0 : /^leg/.test(k) ? 0.72 /* a leg is struck to bring it down, not to kill it; and a claw */ : k[0] === 'c' ? 0.72 : k === 'face' ? (open(f) ? 0 : 0.55) : 0.8; }, set() {}, configurable: true });
  f.centre = (q) => q.copy(f.aimAt || (open(f) ? f.anim.soft[3] : f.anim.face)); f.headPos = (q) => q.copy(f.anim.face);
  const felt = (k, p) => { e.part = k; e.partT = G.t; e.hx = p.x; e.hy_ = p.y; e.hz = p.z; };
  f.within = (x, y, z, pad = 0) => { _d.set(x, y, z); const k = touch(f, _d, pad); if (k) felt(k, _d); return !!k; };
  const rank = (k) => (k === 'soft' ? 5 : k === 'face' ? 4 : k[0] === 'c' ? 2.5 : k === 'limb' ? 1 : k === 'shell' ? 0 : 3);
  f.swept = (att, b0, t0, b1, t1, q) => { let best = null; const v = new V3(), w = new V3(), down = open(f); let wood = false; for (let s = 1; s <= 3; s++, wood = false) for (let n = 0; n <= 7; n++) { v.lerpVectors(b0, b1, s / 3); w.lerpVectors(t0, t1, s / 3); v.lerp(w, n / 7 * 1.1); const k = touch(f, v, 0.14, true); if (k && (!best || rank(k) > rank(best)) && !(wood && rank(k) > 2 && walled(f, att, v))) { best = k; q.copy(v); if (rank(k) > 2) { felt(k, q); return true; } } if (k === 'shell') wood = true; }
    /* down, its planks do not use a blow up: they are knocked, once, and it goes on to what is behind them. A blow that brushed the hatch's edge was done with there (Session 4067) */
    if (best && down) { if (e.knock !== att.act) { e.knock = att.act; say('wk_knock', q, 0.7); Sands.splinter(q, 2); } return false; } if (best) felt(best, q); return !!best; };
  Object.defineProperty(f, 'onSkin', { get: () => open(f), configurable: true });
  f.shove = (p) => shove(f, p);
  /* each leg may be chosen while it is locked (actors/lockon.js; Session 3857): any within reach, wet or dry; with a bow or a staff, which wound only one that is sunk, those */
  const reach = (v, p) => shoots(p) || Math.hypot(v.x - p.pos.x, v.z - p.pos.z) < 9;
  f.parts = Array.from({ length: LEGS }, (_, i) => ({ id: 'leg' + i, what: 'a leg', leg: i, at: (o) => { const an = f.anim; if (e.gone[i]) return null; if (!e.awake || e.tip || !reach(an.ankle[i], G.player)) return false; o.lerpVectors(an.ankle[i], an.knee[i], 0.22); return true; } }));
  /* and its front (Session 3965): each claw until it is broken, its face, and its belly while it is over */
  for (let c = 0; c < 2; c++) f.parts.push({ id: 'claw' + c, what: 'a claw', at: (o) => { if (e.torn[c]) return null; if (!e.awake) return false; o.lerpVectors(f.anim.wrist[c], f.anim.tipAt[c], 0.55); return reach(o, G.player); } });
  f.parts.push({ id: 'face', what: 'its face', at: (o) => { if (!e.awake || f.dead) return false; o.copy(f.anim.face); return reach(o, G.player); } }, { id: 'belly', what: 'its belly', at: (o) => { if (!open(f)) return false; o.copy(f.anim.belly); return reach(o, G.player); } });
  f.eye = (cam, p, dt) => {
    const in_ = open(f) && inside(f, p), m = f.aimAt || f.pos; _a.copy(f.pos).lerp(m, in_ ? 1 : open(f) ? 0.7 : 0.55); const dx = _a.x - p.pos.x, dz = _a.z - p.pos.z, r = Math.hypot(dx, dz); if (r > 1) cam.yaw = dampAngle(cam.yaw, Math.atan2(-dx, -dz), 4 * sat((r - 1) / 3), dt);
    const high = e.mv && (e.mv.k === 'slam' || e.mv.k === 'stab') && e.mv.t < MOVES[e.mv.k].at || e.mv && e.mv.st && e.mv.st.k === 'kick' && e.mv.st.t < e.mv.st.at ? 1 : 0; /* the claw or the leg over its head is kept in the view */ const want = in_ ? 0.12 : clamp(0.17 - Math.atan2(7.2, r + 7) * 0.42, -0.14, 0.12) + (high && e.mv.k !== 'slam' ? 0.11 : -0.05 * high); /* and the ground at one's feet, where the shadow of the leg lies */ cam.pitch = damp(cam.pitch, want, 2.6, dt); cam.eyeFar = damp(cam.eyeFar || 0, in_ ? 0 : open(f) ? 2.2 : 4.2 + 1.4 * high, 2.5, dt);
  };
  /* struck. Planks and shell give nothing: what was taken is given back. A leg in the sand gives, a little at a time */
  const hurt = f.onHurt.bind(f); let last = f.hp; f.onHurt = (from, def, kx, kz) => {
    const k = part(), vx = f.vel.x, vz = f.vel.z, lost = Math.max(0, last - f.hp); hurt(from, def, kx, kz); f.act = null; f.mode = 'move'; f.vel.x = vx; f.vel.z = vz; f.post = 0; body.u.hit.value.set(e.hx, e.hy_, e.hz); _a.set(e.hx, e.hy_, e.hz);
    if (k === 'shell') { f.hp = Math.max(f.hp, last); f.flash = 0; say(e.awake ? 'wk_knock' : 'wk_plank', _a, 1); Sands.splinter(_a, 3); } else { last = f.hp; if (k === 'soft') { say(e.tip && !def.shot && !def.word && !def.spell ? 'wk_deep' : 'wk_soft', _a, 1); struck(f, _a, from, !!(def.big || def.heavy)); } else say(k === 'limb' ? 'wk_knock' : 'wk_crack', _a, 0.8);   /* a leg on dry sand rings: only one that is in is heard to split */ if (e.mv && e.mv.k === 'mend') { e.mv.hurt += lost; e.mv.hurtN = (e.mv.hurtN || 0) + 1; } }
    if (!e.awake) { if (!e.mv) e.lit = true; return; }
    const far = def.word || def.shot || def.spell, w = far ? CRAB.shot * (def.shot && !def.word && !def.spell ? 1 : 1.35) : def.big || def.heavy ? 1.8 : 1;
    if (/^leg/.test(k)) {
      const i = +k.slice(3), s = i < 4 ? 1 : -1; e.foot[i] += w * (f.anim.feet[i].sunk > 0.45 ? 1 : CRAB.dry); e.footT = G.t; e.struck = i; f.anim.feet[i].hurt = far ? 0.5 : 1.8; if (!far) { e.brace = G.t + 1.6; e.press++; }   /* struck, it braces: that leg stays where it is, and so does it */ Sands.spray(f.anim.ankle[i].x, f.anim.ankle[i].z, 4, 0.7, true); e.lurch = s * 0.11 * Math.min(1, e.foot[i] / CRAB.leg + 0.2); e.lurchT = G.t; if (e.foot[i] >= CRAB.leg * 0.55) say('wk_creak', _a, 0.9);
      if (e.foot[i] >= CRAB.leg) snapLeg(f, i);
    } else if (k[0] === 'c') {
      /* a claw: more is done to one that has just come down and is in the sand, or that it stands on */
      const c = +k.slice(4), pr = e.prop === (c ? -1 : 1), set = pr || e.mv && (e.mv.k === 'slam' || e.mv.k === 'snap' || e.mv.k === 'stuck') && !c && e.mv.t > (MOVES[e.mv.k].at || 0); e.claw[c] += w * (set ? 1.5 : 1); e.press++; say('wk_crack', _a, 0.9); if (pr && !e.propped) { e.propped = true; e.claw[c] = Math.max(e.claw[c], CRAB.claw[c] - CRAB.prop); } if (e.claw[c] >= CRAB.claw[c]) snapClaw(f, c);
    } else if (k === 'face' && !e.tip) { e.press++; e.faceN += lost; if (e.faceN > f.hpMax * CRAB.face && !e.air && (!e.mv || !['wake', 'right', 'rend', 'buckle', 'mend', 'rush', 'skitter', 'pinch', 'flinch'].includes(e.mv.k))) { e.faceN = 0; stopped(f); go(f, 'flinch', { claw: -1 }); say('wk_roar', f.anim.face, 0.9); } }
  };
  const tick = f.anim.update.bind(f.anim); f.anim.update = (dt, s) => { last = f.hp; body.u.within.value = open(f) && G.cam && touch(f, _d.copy(G.cam.pos), 0.5) === 'soft' ? 1 : 0; if (e.shade && !(e.mv && e.mv.st && e.mv.st.k === 'kick') && (!e.mv || (e.mv.k === 'slam' || e.mv.k === 'stab' ? e.mv.t >= MOVES[e.mv.k].at : e.mv.k !== 'leap' || !e.air))) shadow(f, null); if (f.sch && f.sch.burn && !open(f)) f.sch.burn = 0; /* wet planks and shell do not burn */ pin(); tick(dt, s); };
  const die = f.onDie.bind(f); f.onDie = (from, kx, kz) => { if (part() === 'shell' && last > 0) { f.hp = last; return; } mark(f, null); clearGoing(f); ends(f, e.mv); e.air = 0; e.mv = null; e.prop = 0; e.sea = e.wet = null; if (!e.laid) { e.side = e.side || 1; e.tip = Math.max(e.tip, 0.02); } e.dieT = 0; f.vel.set(0, 0, 0); if (G.boss === f) G.boss = null; die(from, kx, kz); G.cam?.shake(0.8); };
  /* its end, upright, is to go over first */
  const base = f.anim.update; f.anim.update = (dt, s) => { if (f.dead && e.tip < 1) { e.tip = Math.min(1, e.tip + dt / 0.9 * (0.4 + e.tip)); if (e.tip >= 1) { e.hy = f.yaw; base(dt, s); say('wk_crash', f.pos, 1); G.cam?.shake(0.8); Sands.lay(body.at[J.hull], e.side, e.hy, e.half); e.laid = true; e.lies = { x: f.pos.x, z: f.pos.z, yaw: e.hy }; for (const q of foes(f)) out(f, q); return; } } base(dt, s); };
  /* and, whatever it has just done, what is stood on goes with it. Laid down first where it sleeps, with nobody on it */
  { const move = f.anim.update; e.hull = shipLump(f.zone); e.back = backLump(f.zone); e.hull.lay(); e.back.lay(); decks(f, 0.01, true); f.anim.update = (dt, s) => { move(dt, s); decks(f, dt); }; }
  const reset = f.reset.bind(f); f.reset = () => { mark(f, null); if (G.boss === f) G.boss = null; Sands.restore(); clearGoing(f); ends(f, e.mv); const keep = { body, shade: e.shade, hull: e.hull, back: e.back }; e.hull.shape.z1 = 23; reset(); Object.assign(e, fresh(), keep); home(); const a = f.anim; Object.assign(a, { lift: -2.2, inn: 1, bp: 0, br: 0, by: 0, sag: 0, sand: 1, sm: null, drag: undefined }); a.T = copyHold(HOLD.sleep); for (const q of a.feet) { q.set = false; q.gone = false; q.ka = null; q.out = 0; q.sunk = 0; q.hurt = 0; q.thud = false; } a.dip = a.lunge = 0; Sands.asleep(); body.u.crack.value.fill(0); a.update(1e-3); a.update(2); decks(f, 0.01, true); last = f.hp; if (o && o.down) down(); };
  const dispose = f.dispose.bind(f); f.dispose = () => { mark(f, null); clearGoing(f); ends(f, e.mv); e.hull.lift(); e.back.lift(); if (G.boss === f) G.boss = null; const dead = f.dead && e.laid; if (dead) Sands.keep(body); else { Sands.restore(); Sands.asleep(); Sands.still(true); } dispose(); f.anim.dispose(); };
}
/* is one within the planks of it as it lies */
export const inside = (f, p) => { const e = f.wk; if (e.tip < 1) return false; const q = inHull(f, p.pos.x, p.pos.z), l = (q.x - e.side * 1.6) * e.side; return q.z > 0 && q.z < HULL.len && l > -3.2 && l < 3.4 && p.pos.y < f.pos.y + 7.5; };
/* a body is kept out of it as it stands, a little at a time: its shins, its claws where they are low, its own body and the ship */
function shove(f, p) {
  const e = f.wk, an = f.anim; if (p.team !== 'player' && p.noPush) return; let px = 0, pz = 0; const push = (x, z, r, most = 0.3) => { const dx = p.pos.x + px - x, dz = p.pos.z + pz - z, l = Math.hypot(dx, dz), w = r + p.radius - l; if (w <= 0) return; const m = Math.min(w, most); if (l > 1e-3) { px += dx / l * m; pz += dz / l * m; } else px += m; };
  const feet = p.pos.y, top = feet + p.height; if (onDeck(f, p)) return;
  if (e.tip >= 1) { if (inside(f, p)) for (let i = 0; i < SOFT; i++) { const q = an.soft[i], r = TAIL.r[i]; if (q.y + r > feet + 0.3 && q.y - r < top) push(q.x, q.z, r * 0.9); } }
  else if (e.awake && !e.air) for (let i = 0; i < LEGS; i++) { const a = an.ankle[i], b = an.knee[i], h = b.y - a.y; if (h < 0.5 || e.gone[i]) continue; const u = clamp((feet + 0.9 - a.y) / h, 0, 1); push(lerp(a.x, b.x, u), lerp(a.z, b.z, u), 0.34, 0.2); }
  if (e.awake && e.tip < 1 /* (down, a claw is no fence round its face) */ || !e.awake && e.mv && e.mv.t > 0.8) for (let i = 0; i < 2; i++) { const r = i ? 0.55 : 1.05; for (let n = 0; n <= 4; n++) { _a.lerpVectors(an.wrist[i], an.tipAt[i], n / 4); if (_a.y - r < top && _a.y + r > feet + 0.3) push(_a.x, _a.z, r * 0.85, 0.22); } }
  /* (the ship and its back stop a body as anything solid does: coast-wreck-deck.js; Session 3796) */
  if (e.awake && e.tip === 0 && !e.air) { if (an.lift < 1.4) { an.world(0, 0, -1.8, _a); push(_a.x, _a.z, 2.6 * sat((1.6 - an.lift) / 1.2), 0.3); } } else if (e.tip >= 1) { an.world(e.side * 1.6, 0, -1.6, _a); push(_a.x, _a.z, 1.6, 0.3); }
  const l = Math.hypot(px, pz); if (l > 0) { const k = Math.min(l, 0.34) / l; p.pos.x += px * k; p.pos.z += pz * k; }
}
/* what each part cares for a blow: planks and shell nothing, so that it is seen and heard to be nothing (game/combat.js) */
const cares = (f, far) => { const e = f.wk, k = e.partT === G.t ? e.part : open(f) ? 'soft' : 'shell'; return k === 'shell' ? 0.02 : k === 'limb' ? 0.3 : (k === 'soft' || k === 'face' && open(f)) && far ? 2.2 /* what is shot or cast goes in deep, and from outside there are fewer of them */ : 1; };
WEAK.hulk = (f) => { const e = f.wk, near = cares(f, false), far = cares(f, true); return { edge: near, hew: near * 1.25 /* an axe goes through shell (Session 4078) */, weight: near, point: far, word: !open(f) && ['face', 'claw'].some((k) => e.partT === G.t && e.part.startsWith(k)) ? far * 1.7 /* a dart is a small thing beside an arrow */ : far, as: 'beast' }; };   /* its own row of the table (game/weakness.js) */

/* the same body with nobody in it to fight: asleep as every ordinary day finds it, or as it was left when it was killed */
export function* stillBody(dead) {
  yield* shapeSteps(); const body = new Body(); yield; const wk = Object.assign(fresh(), { body, hy: AT.yaw, awake: dead, tip: dead ? 1 : 0, side: -1, half: false }), f = { wk, dead, deadT: 9, flash: 0, yaw: AT.yaw, pos: new V3(AT.x, heightAt(AT.x, AT.z), AT.z), vel: new V3(), rig: { root: body.root } }, a = new Stance(f); if (dead) { a.sag = 1; a.lift = CRAB.stand; a.inn = 0.1; a.sand = 0.1; for (const q of a.feet) q.out = 1; } a.t = 0; yield; a.update(1e-3); a.update(3); a.update(3); return body;
}
