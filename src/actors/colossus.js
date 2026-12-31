/* global THREE */
// The stone giant (a plain draft name; Session 3593; Michael, 23 Dec 2026: "More unique enemies, akin in difficulty and
// challenge to the Warden ... fights with interesting attack patterns and challenging combat"). A creature of the stone
// gates (OG-088's shattered colossus; docs/lore_canon.md: familiar shapes built slightly wrong, glowing only at the
// seams): the masonry of a fallen gate, held up in the air as a body nearly eight metres tall. Until somebody comes it
// is a heap of dressed stone on a floor. actors/colossus-body.js cuts and hangs the stones; the sounds are its own file.
//
// The one thing no other enemy does: ITS SIZE IS THE FIGHT. A blade does next to nothing to its stone, and the light
// that holds it together is over your head. Every way to that light is one its own blows open:
//   the fist    goes up overhead and comes down where you were. It stays in the ground four seconds and more, and the
//               arm is a slope: run up it, and the light stands up out of the nape of its neck. It hums and trembles
//               for a second before it throws off whoever is still there. A bow or a staff has the light from below.
//   the stamp   for one who stands at its feet: a foot comes up, and down on them, and the floor ripples out from it
//               (jump it). A foot that met nobody is stuck, and its knee stands open: strike that knee often enough
//               and it goes down on both, with the light in reach from the ground.
//   the sweep   the long arm laid along the floor and swung round. Jump it, be in between its legs, or have a slab
//               between you.
//   the throw   at one far off: a slab, down where you stood. It stays, stuck in the floor: cover from the sweep, and
//               a step up. Three at most stand at once, and anything heavy breaks them.
//   the scatter its arms and shoulders fly out along six lanes (lit on the floor first, if warnings are on: `groundMarks`), hang there, and come
//               back the way they went. Between two lanes nothing touches you, and the light is bare at its middle.
// At half its health its legs burst. What is left goes on, on its hands, the stones of its legs going round it: it
// strikes and sweeps with either arm, and it HAULS itself at you along the floor (step aside), and lies there a moment
// with the light before it.
// Its own size is its answer to `apart` (main.js), to a blade and an arrow (`swept`, `within`), and to the view of one
// who has it marked (`eye`): each is a function on the foe that the shared file asks for by name, and no other enemy has
// one. Every roll that decides anything is off a seeded stream; every time is told by the game's clock; nothing of it is
// saved; every number is a first guess.
import { G, say, groundMarks } from '../game/ctx.js';
import { strike, targets } from '../game/combat.js';
import { Zones } from '../world/collide.js';
import { heightAt } from '../world/land.js';
import { lambert } from '../render/shared.js';
import { Mesher, SURF } from '../world/kit.js';
import { throwDown } from './clearing.js';
import { yawTo } from './actor.js';
import { buildGiant, Frame, hang, shine, fall } from './colossus-body.js';
import './colossus-sounds.js';
import { clamp, damp, dampAngle, angDelta, smooth, sat, lerp, rng, TAU } from '../core/util.js';
import { S } from '../game/state.js';

const V3 = THREE.Vector3, Q = THREE.Quaternion;
const _a = new V3(), _b = new V3(), _c = new V3(), _e = new THREE.Euler();
const BLUE = [0.35, 0.9, 2.2];

/* its row in KINDS (actors/foes.js). `sight` is short of the jump-in's distance, so the heap is looked at before it
   stirs; `posture` is out of reach, because it does not stagger: it kneels, which is its own */
export const COLOSSUS = { hid: (f) => f.ai !== 'fight' && !(f.co && f.co.awake) /* not shown till then: game/ctx.js, `shown` */, hp: 640, power: 17, posture: 1e9, armor: 0.8, poise: 1, radius: 1.0, height: 7.6, mass: 60, walk: 1.5, run: 1.5, fight: 1.5, turn: 1.25, sight: 15, leash: 80, keep: 4, gap: [0.6, 1.1], moves: [], staggerDur: 2, idle: 'stand', voice: null, dies: 'giant_fall', bloodless: true, metal: true, tellAt: 'hand', name: 'Stone Giant', unique: true, loot: [['ember', 1, 4]], gold: [0, 0], think: null };

/* the fight's numbers. `stone`, `knee`: the armour of what it is made of, and of a knee standing open (its light has
   none). `need`: how many blows at an open knee bring it down, and `more` after each time. `ways`: how long a slab
   stands and how many. `walk`: how far from the middle of its floor it goes, and `keepIn`: how far out one it throws may
   land. The clocks (`cd`) are how long each blow is spent after it is used; `quick`: what they are multiplied by once
   its legs are gone */
export const GIANT = { half: 0.5, stone: 0.8, knee: 0.55, need: 4, more: 1, slabs: 3, slabLife: 45, walk: 17, keepIn: 23, quick: 0.8, orb: 0.5,
  cd: { fist: 6.5, stamp: 3.2, sweep: 5, throw: 3, scatter: 17, haul: 7 }, nearR: 3.3, farR: 9 };
/* its blows. None is guarded or turned: each is told, and is left, jumped, or run up */
const no = { unblockable: true, parry: false, big: true };
const FIST = { ...no, name: 'sg_fist', dmg: 2.1, post: 3, heavy: true, stop: 0.14 }, STAMP = { ...no, name: 'sg_stamp', dmg: 1.9, post: 3, heavy: true, stop: 0.12 }, RIPPLE = { ...no, name: 'sg_ripple', dmg: 0.9, post: 1, stop: 0.06 }, SWEEP = { ...no, name: 'sg_sweep', dmg: 1.6, post: 2, stop: 0.1 }, SLAB = { ...no, name: 'sg_slab', dmg: 1.5, post: 2, stop: 0.1 }, STONES = { ...no, name: 'sg_stones', dmg: 1.35, post: 1.5, stop: 0.08 }, HAUL = { ...no, name: 'sg_haul', dmg: 2.0, post: 2.5, heavy: true, stop: 0.12 }, SHAKE = { ...no, name: 'sg_shake', dmg: 0.7, post: 0, stop: 0.04 };
/* thrown: how hard, and how long down (actors/clearing.js) */
const KNOCK = { fling: 7, up: 5, lie: 0.7, rise: 0.9 }, LIGHT = { fling: 5, up: 4, lie: 0.45, rise: 0.8 };
/* the moves. `at`: when it lands. The fist: `lock`, how long before that it stops following; `hold`, how long it stays
   in the ground, the last `warn` of it trembling. The scatter: out at `at`, back at `back` */
export const MOVES = {
  rise: { name: 'sg_rise', pose: 'rise', dur: 3.2, at: 2.5 },
  fist: { name: 'sg_fist', pose: 'fist', dur: 7.9, at: 1.55, hit: [1.55, 1.7], lock: 0.5, hold: 5.3, warn: 1.15, r: 1.75, near: 4.3, far: 7.2 },
  stamp: { name: 'sg_stamp', pose: 'stamp', dur: 4.2, at: 1.15, hit: [1.15, 1.3], lock: 0.4, r: 1.25, reach: 2.7, stuck: 3.7, v: 9, max: 7.5 },
  sweep: { name: 'sg_sweep', pose: 'sweep', dur: 2.9, at: 1.35, end: 1.9, hit: [1.45, 1.6], from: -2.0, to: 1.55, r0: 3.0, r1: 7.0, over: 0.5 },
  throw: { name: 'sg_throw', pose: 'throw', dur: 2.6, at: 1.45, fly: 1.15, r: 2.1 },
  scatter: { name: 'sg_scatter', pose: 'scatter', dur: 6.0, at: 1.35, hit: [1.35, 1.6], out: 0.42, back: 4.3, home: 4.75, r: 11, half: 0.95, n: 6 },
  kneel: { name: 'sg_kneel', pose: 'kneel', dur: 7.6, at: 0.7, open: 0.8, shut: 6.4 },
  burst: { name: 'sg_burst', pose: 'burst', dur: 3.4, at: 0.9 },
  haul: { name: 'sg_haul', pose: 'haul', dur: 5.4, at: 1.2, hit: [1.2, 1.5], run: 0.4, r: 2.0, open: 1.6, shut: 4.5 },
};
for (const k in MOVES) Object.assign(MOVES[k], { noHit: true, armor: true, heavy: true });

// ---- the floor its jump-ins stand it on: great flagstones, level, over the grass, with a sloped apron all round. Built
// when its row is asked for and taken away with it. The widest level grass in the vale's north-west with nothing near it
export const COLOSSUS_AT = { x: -480, z: 480, half: 26, apron: 12, post: -4, from: 18 };
/* where it fights: its middle, how far out things may land (`half`, square, or round if `round`), how far it walks and how
   far out one it throws may land. A row may bring its own (`arena`; the ring of stones, world/embers-ring.js; Session 3644),
   and with it what that place does to it:
     lit()          whether its light can be seen and struck now; without it, always
     black          it is so dark there that its shadow is not seen, and is not drawn
     slab           the colour of the stones it throws, if they are the place's own
     rest           the least seconds between two of its throws (none, in the open)
     hue            the colour of its light, [r, g, b] to the brightest, for the blue it has
     hit(x, z, r)   something heavy of its came down there
     fires()        what it would put out: [{ x, z }], the ones that have burned long enough for it to mind. It goes to them when nobody is near it */
const OPEN = { x: COLOSSUS_AT.x, z: COLOSSUS_AT.z, half: COLOSSUS_AT.half - 2, walk: GIANT.walk, keepIn: GIANT.keepIn, round: false };
/* how it goes for a fire: how far off one must be to be let alone, how near it leaves it for you, how near the fire it stands to
   stamp, how fast it goes, and how long it leaves the others be after one, or after it was drawn off */
export const HUNT = { let: 5.2, off: 3.6, at: 3.7, pace: 2.5, wait: 15, drawn: 6, most: 14, first: 9 };
let arena = null, slabMat = null;
function buildArena() {
  if (arena) return arena;
  const A = COLOSSUS_AT, Z = Zones.vale, out = A.half + A.apron; let hi = -1e9, lo = 1e9;
  for (let x = -out; x <= out; x += 2) for (let z = -out; z <= out; z += 2) { const h = heightAt(A.x + x, A.z + z); lo = Math.min(lo, h); if (Math.abs(x) <= A.half && Math.abs(z) <= A.half) hi = Math.max(hi, h); }
  const top = +(hi + 1.0).toFixed(2), slope = (top - lo + 0.8) / A.apron, yAt = (lx, lz) => top - Math.max(0, Math.max(Math.abs(lx), Math.abs(lz)) - A.half) * slope;
  const floor = Z.floor(A.x, A.z, out, out, 0, yAt), pos = [], col = [], c = new THREE.Color(), R = rng('giant:floor'), cuts = (a, b) => [a, ...[-A.half, A.half].filter((q) => q > a + 0.01 && q < b - 0.01), b];
  const W = 3, D = 1.5, g0 = 0.05;
  const face = (x0, x1, z0, z1, k) => { for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z0], [x0, z1], [x1, z1]]) { pos.push(x, yAt(x, z), z); col.push(c.r * k, c.g * k, c.b * k); } };
  for (let j = 0, z0 = -out; z0 < out - 0.01; j++, z0 += D) for (let x0 = -out - (j & 1 ? W / 2 : 0); x0 < out - 0.01; x0 += W) {
    const xa = Math.max(-out, x0), xb = Math.min(out, x0 + W), z1 = Math.min(out, z0 + D), mx = (xa + xb) / 2, mz = (z0 + z1) / 2, k = 0.78 + R() * 0.36, d = Math.max(Math.abs(mx), Math.abs(mz));
    const hex = d > A.half ? 0x5b574f : R() < 0.07 ? 0x565a4a : Math.abs(Math.hypot(mx, mz) - A.half + 2.2) < 0.8 ? 0x55524c : 0x716d64;
    const X = cuts(xa, xb), Zs = cuts(z0, z1);
    for (let i = 0; i < X.length - 1; i++) for (let q = 0; q < Zs.length - 1; q++) {
      const a = X[i], b = X[i + 1], e = Zs[q], f = Zs[q + 1]; c.set(hex); face(a + g0, b, e + g0, f, k); c.set(0x2f2d28); face(a, a + g0, e, f, 0.9); face(a + g0, b, e, e + g0, 0.9);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  if (!slabMat) slabMat = lambert({ vertexColors: true });
  const mesh = new THREE.Mesh(g, slabMat); mesh.position.set(A.x, 0, A.z); mesh.receiveShadow = true; mesh.frustumCulled = false; G.scene.add(mesh);
  return (arena = { floor, mesh, top });
}
function dropArena() { if (!arena) return; const F = Zones.vale.floors, i = F.indexOf(arena.floor); if (i >= 0) F.splice(i, 1); arena.mesh.parent?.remove(arena.mesh); arena.mesh.geometry.dispose(); arena = null; }
/* its row in the table of who stands where (actors/foes.js asks only where a jump-in has set its flag) */
export function colossusRow(late) { const A = COLOSSUS_AT, a = buildArena(); return { id: 'colossus:0', kind: 'colossus', x: A.x, z: A.z + A.post, y: a.top, yaw: Math.PI, late: !!late }; }

// ---- how it holds itself. Every pose is where its hips are and how each part of its trunk is turned (pitch, turn,
// roll: forward is under nought), and where its hands are, in its own space from the ground between its feet. A pose
// says only what it changes
const REST = { hx: 0, hy: 3.6, hz: 0.1, hip: [-0.05, 0, 0], spine: [-0.06, 0, 0], chest: [-0.08, 0, 0], head: [0.05, 0, 0], rh: [2.25, 2.7, -0.45], lh: [-2.2, 2.45, -0.55] };
const HANDS = { hx: 0, hy: 1.75, hz: 0.55, hip: [-0.3, 0, 0], spine: [-0.12, 0, 0], chest: [-0.1, 0, 0], head: [0.3, 0, 0], rh: [2.35, 1.4, -1.5], lh: [-2.3, 1.55, -1.6] };
const POSES = {
  up: { hy: 3.75, hz: 0.35, hip: [0.08, 0, 0], spine: [0.1, -0.12, 0], chest: [0.16, -0.32, 0], head: [-0.25, 0.25, 0], rh: [2.3, 9.0, 0.5], lh: [-2.6, 3.3, -1.3] },
  down: { hy: 2.35, hz: -0.1, hip: [-0.36, 0, 0], spine: [-0.3, 0.1, 0], chest: [-0.32, 0.22, 0], head: [-0.12, 0, 0], lh: [-2.6, 1.6, -1.9] },
  stampW: { hy: 3.8, hip: [0.02, 0, 0], spine: [0.06, 0, 0], chest: [0.05, 0, 0], head: [-0.35, 0, 0], rh: [3.1, 4.1, -0.2], lh: [-3.1, 4.0, -0.3] },
  stampT: { hy: 3.15, hip: [-0.1, 0, 0], spine: [-0.18, 0, 0], chest: [-0.2, 0, 0], head: [-0.3, 0, 0], rh: [2.7, 2.3, -0.9], lh: [-2.7, 2.1, -1.0] },
  sweepW: { hy: 2.7, hz: 0.1, hip: [-0.2, 0.25, 0], spine: [-0.2, 0.3, 0], chest: [-0.12, 0.4, 0.12], head: [0.1, -0.7, 0], rh: [2.6, 1.6, -1.9] },
  sweepT: { hy: 2.4, hz: 0, hip: [-0.25, -0.2, 0], spine: [-0.22, -0.3, 0], chest: [-0.16, -0.4, 0.1], head: [0, 0.2, 0], rh: [2.9, 2.6, 0.2] },
  reach: { hy: 2.5, hip: [-0.35, -0.2, 0], spine: [-0.3, -0.1, 0], chest: [-0.25, 0, 0], rh: [1.6, 1.4, -2.5], lh: [-0.6, 1.6, -2.6] },
  heave: { hy: 3.7, hz: 0.4, hip: [0.1, 0, 0], spine: [0.12, 0, 0], chest: [0.18, 0, 0], head: [-0.1, 0, 0], rh: [1.4, 8.3, 0.6], lh: [-1.2, 8.1, 0.6] },
  cast: { hy: 3.2, hz: -0.4, hip: [-0.2, 0, 0], spine: [-0.25, 0, 0], chest: [-0.3, 0, 0], rh: [1.3, 4.8, -3.3], lh: [-1.2, 4.7, -3.2] },
  curl: { hy: 3.1, hip: [-0.2, 0, 0], spine: [-0.3, 0, 0], chest: [-0.35, 0, 0], head: [-0.4, 0, 0], rh: [0.7, 4.0, -1.5], lh: [-0.7, 3.8, -1.5] },
  bare: { hy: 2.45, hz: 0.25, hip: [0.12, 0, 0], spine: [0.1, 0, 0], chest: [0.12, 0, 0], head: [0.1, 0, 0], rh: [3.2, 3.2, -0.2], lh: [-3.2, 3.2, -0.2] },
  kneel: { hy: 1.75, hz: 0.7, hip: [-0.42, 0, 0], spine: [-0.26, 0, 0], chest: [-0.2, 0, 0], head: [-0.2, 0, 0.08], rh: [2.3, 1.38, -2.2], lh: [-2.3, 1.55, -2.3] },
  haulW: { hy: 2.1, hz: 1.4, hip: [0.05, 0, 0], spine: [0.1, 0, 0], chest: [0.12, 0, 0], head: [-0.2, 0, 0], rh: [2.0, 3.6, -3.2], lh: [-2.0, 3.6, -3.2] },
  haulT: { hy: 0.95, hz: 0.9, hip: [-0.95, 0, 0], spine: [-0.2, 0, 0], chest: [-0.05, 0, 0], head: [0.35, 0, 0.1], rh: [2.7, 1.3, -1.6], lh: [-2.7, 1.45, -1.7] },
};
const KEYS = ['hip', 'spine', 'chest', 'head', 'rh', 'lh'], NUM = ['hx', 'hy', 'hz'];
const clone = (P) => { const o = {}; for (const k of NUM) o[k] = P[k]; for (const k of KEYS) o[k] = P[k].slice(); return o; };

export class GiantAnim {
  constructor(rig, f, r) {
    this.rig = rig; this.root = rig.root; this.f = f; this.F = new Frame(); this.t = r() * 9; this.T = clone(REST); this.P = clone(REST); this.open = 0; this.spread = 0; this.shiver = 0; this.wake = 0; this.legs = 1; this.core = new V3(); this.coreK = 0; this.dim = 0.25; this.started = false;
    /* `pin`: a hand or a foot held to a place in the world, and how much */
    this.pin = { R: { p: new V3(), k: 0 }, L: { p: new V3(), k: 0 } }; this.midL = { p: new V3(), k: 0 }; this.midR = { p: new V3(), k: 0 };
    this.feet = [0, 1].map((i) => ({ x: 0, z: 0, y: 0, t: 1, fx: 0, fz: 0, tx: 0, tz: 0, side: i ? -0.98 : 0.98, held: 0 })); this.fl = { x: 0, z: 0, vx: 0, vz: 0 }; this.sway = 0; this.spin = 0; this.crackT = 0;
    const R = rng('giant:heap'); this.heap = rig.stones.map((s) => { const a = R() * TAU, d = 0.5 + Math.sqrt(R()) * 3.0, big = s.r > 0.7; return { x: Math.cos(a) * d * (big ? 0.7 : 1.15), z: Math.sin(a) * d * (big ? 0.7 : 1), y: Math.min(s.r, s.hy) * 0.8 + (d < 1.5 && !big ? 0.7 * R() : 0), q: new Q().setFromEuler(_e.set((R() - 0.5) * 0.7 + (R() < 0.4 ? 1.5 : 0), R() * TAU, (R() - 0.5) * 0.7)), wait: R() * 0.35 + s.c.y * 0.09 }; });
  }
  flinch(dx, dz, k = 1) { this.fl.vx += dx * 0.5 * k; this.fl.vz += dz * 0.5 * k; }
  head(out) { return out.copy(this.rig.by.keyR.pos); }
  hand(side, out) { return out.setFromMatrixPosition(this.F.m[side > 0 ? 'rH' : 'lH']); }
  dispose() { const g = this.rig; g.gaps.geometry.dispose(); g.gaps.material.dispose(); g.bead.geometry.dispose(); g.bead.material.dispose(); g.skeleton.dispose(); }
  mix(name, k) { if (k <= 0) return; const A = POSES[name], T = this.T; for (const q of NUM) if (A[q] !== undefined) T[q] += (A[q] - T[q]) * k; for (const q of KEYS) if (A[q]) for (let i = 0; i < 3; i++) T[q][i] += (A[q][i] - T[q][i]) * k; }
  /* the same, its left and right changed over */
  flip() { const T = this.T, a = T.rh; T.rh = [-T.lh[0], T.lh[1], T.lh[2]]; T.lh = [-a[0], a[1], a[2]]; for (const q of ['hip', 'spine', 'chest', 'head']) { T[q][1] *= -1; T[q][2] *= -1; } T.hx *= -1; }
  world(s, x, y, z, out) { const c = Math.cos(s.yaw), n = Math.sin(s.yaw); return out.set(s.x + x * c + z * n, s.y + y, s.z - x * n + z * c); }
  update(dt, s) {
    const f = this.f, e = f.co, A = s.action, a = A, d = A ? A.def : null, pose = d ? d.pose : null, dead = s.mode === 'dead', T = this.T, P = this.P, t = a ? a.t : 0, side = a && a.side < 0 ? -1 : 1; this.t += dt;
    if (dead) { this.ruin(dt, s); return; }
    /* what it is made to look like now */
    const base = e.phase2 ? HANDS : REST; for (const q of NUM) T[q] = base[q]; for (const q of KEYS) for (let i = 0; i < 3; i++) T[q][i] = base[q][i];
    let snap = 6, open = 0, shiver = 0, wake = e.awake ? 1 : 0, dim = 0.55, hold = false, pinR = 0, pinL = 0, mid = 0, legs = e.phase2 ? 0 : 1, how = 'in', out = 3.4, bare = 0; const S1 = (x, y) => smooth(x, y, t);
    if (pose === 'rise') { wake = S1(0.3, 2.6); dim = lerp(0.2, 1.3, S1(0, 1.2)) * (1 - S1(2.4, 3.2)) + 0.55 * S1(2.4, 3.2); this.mix('bare', 1 - S1(1.6, 2.8)); }
    else if (pose === 'fist') {
      const lift = d.at + d.hold, w = S1(0, d.at * 0.62) * (1 - S1(d.at - 0.24, d.at)), k = S1(d.at - 0.24, d.at) * (1 - S1(lift, lift + 0.9)); this.mix('up', w); this.mix('down', k); snap = k > 0.02 && t < d.at + 0.1 ? 26 : 7;
      if (e.phase2) { T.hy = lerp(T.hy, 1.95, k); T.lh = [-2.5, 1.55, -1.9]; if (w > 0) { T.hy = lerp(1.75, 2.3, w); T.rh[1] = lerp(1.4, 7.0, w); } }
      pinR = S1(d.at - 0.2, d.at) * (1 - S1(lift, lift + 0.5)); hold = t > d.at - 0.3 && t < lift + 0.3; open = S1(d.at + 0.15, d.at + 0.7) * (1 - S1(lift - 0.25, lift)); how = 'up'; shiver = S1(lift - d.warn, lift - d.warn + 0.3) * (1 - S1(lift, lift + 0.2)); dim = 0.55 + 0.9 * shiver + 0.35 * w;
    } else if (pose === 'stamp') {
      const w = S1(0, d.at * 0.55) * (1 - S1(d.at - 0.16, d.at)), k = S1(d.at - 0.16, d.at) * (1 - S1(d.stuck - 0.2, d.dur)); this.mix('stampW', w); this.mix('stampT', k * (a.missed ? 1 : 1 - S1(d.at + 0.5, d.at + 1.2))); T.hx = -side * 0.5 * w; T.hip[2] += side * 0.07 * w; snap = k > 0.02 && t < d.at + 0.1 ? 24 : 6; bare = a.missed ? S1(d.at + 0.1, d.at + 0.35) * (1 - S1(d.stuck - 0.2, d.stuck)) : 0;
    } else if (pose === 'sweep') {
      const w = S1(0, d.at * 0.7) * (1 - S1(d.at, d.end)), k = S1(d.at, d.end) * (1 - S1(d.end + 0.25, d.dur)); this.mix('sweepW', w); this.mix('sweepT', k); snap = t > d.at && t < d.end + 0.1 ? 18 : 6; mid = S1(d.at * 0.45, d.at - 0.1) * (1 - S1(d.end + 0.15, d.end + 0.6)); pinL = mid; if (e.phase2) { T.hy = Math.min(T.hy, 2.0); T.rh = [2.2, 1.4, -1.9]; } dim = 0.55 + 0.5 * w;
    } else if (pose === 'throw') {
      const w1 = S1(0, 0.45) * (1 - S1(0.6, 1.0)), w2 = S1(0.6, 1.05) * (1 - S1(d.at - 0.16, d.at)), k = S1(d.at - 0.16, d.at + 0.04) * (1 - S1(d.at + 0.35, d.dur)); this.mix('reach', w1); this.mix('heave', w2); this.mix('cast', k); snap = k > 0.02 && t < d.at + 0.1 ? 22 : 8; if (e.phase2) { T.hy = Math.min(T.hy, 2.3); T.rh[1] = Math.min(T.rh[1], 6.2); T.lh[1] = Math.min(T.lh[1], 6.0); }
    } else if (pose === 'scatter') {
      const w = S1(0, d.at * 0.7) * (1 - S1(d.at - 0.1, d.at + 0.1)), k = S1(d.at - 0.1, d.at + 0.2) * (1 - S1(d.home, d.dur)); this.mix('curl', w); this.mix('bare', k); snap = 9; shiver = w; dim = 0.55 + 1.2 * w + 0.4 * k; open = S1(d.at, d.at + 0.35) * (1 - S1(d.back - 0.4, d.back)); how = 'out'; out = 2.0; if (e.phase2) T.hy = Math.min(T.hy, 1.9);
    } else if (pose === 'kneel') { const k = S1(0, d.at) * (1 - S1(d.shut, d.dur)); this.mix('kneel', k); snap = t < d.at ? 11 : 6; open = S1(d.open, d.open + 0.4) * (1 - S1(d.shut - 0.4, d.shut)); how = 'out'; out = 3.3; pinR = pinL = 0; }
    else if (pose === 'burst') { const k = S1(0, 0.6) * (1 - S1(1.6, 2.8)); legs = 1 - S1(d.at - 0.35, d.at + 0.1); shiver = S1(0, 0.5) * (1 - S1(d.at, d.at + 0.4)); this.mix(t < d.at ? 'curl' : 'haulT', k); snap = t < d.at ? 8 : 12; dim = 0.6 + 1.2 * shiver; }
    else if (pose === 'haul') { const w = S1(0, d.at * 0.65) * (1 - S1(d.at - 0.12, d.at)), k = S1(d.at - 0.12, d.at + 0.02) * (1 - S1(d.shut, d.dur)); this.mix('haulW', w); this.mix('haulT', k); snap = k > 0.02 && t < d.at + 0.3 ? 20 : 6; open = S1(d.open, d.open + 0.35) * (1 - S1(d.shut - 0.4, d.shut)); how = 'out'; out = 3.1; dim = 0.55 + 0.6 * w; }
    if (side < 0) this.flip();
    this.shiver = damp(this.shiver, shiver, 14, dt); this.dim = damp(this.dim, dim, 7, dt); this.legs = legs; this.wake = wake; this.open = open;
    /* its walk: which foot is on the ground; the weight goes over to it, and the arms swing late */
    const lifted = this.walk(dt, s, e, pose, a, side); this.sway = damp(this.sway, lifted, 4, dt);
    if (!pose) { T.hx += this.sway * 0.28; T.hy -= Math.abs(this.sway) * 0.1; T.chest[1] += this.sway * 0.12; T.chest[2] -= this.sway * 0.05; T.rh[2] += this.sway * 0.5; T.lh[2] -= this.sway * 0.5; }
    const br = Math.sin(this.t * 0.9); T.chest[0] += 0.02 * br; T.hy += 0.04 * br;
    if (s.look && !pose && e.awake) T.head[1] += clamp(angDelta(s.yaw, Math.atan2(-(s.look.x - s.x), -(s.look.z - s.z))), -0.7, 0.7);
    const fl = this.fl; fl.vx += (-fl.x * 60 - fl.vx * 9) * dt; fl.vz += (-fl.z * 60 - fl.vz * 9) * dt; fl.x = clamp(fl.x + fl.vx * dt, -0.2, 0.2); fl.z = clamp(fl.z + fl.vz * dt, -0.2, 0.2);
    if (!this.started) { for (const q of NUM) P[q] = T[q]; for (const q of KEYS) for (let i = 0; i < 3; i++) P[q][i] = T[q][i]; this.started = true; }
    const k = 1 - Math.exp(-snap * dt); for (const q of NUM) P[q] += (T[q] - P[q]) * k; for (const q of KEYS) for (let i = 0; i < 3; i++) P[q][i] += (T[q][i] - P[q][i]) * k;
    const F = this.F; this.world(s, P.hx, P.hy, P.hz, _a); F.trunk(_a.x + fl.x, _a.y, _a.z + fl.z, s.yaw, P); F.flat = F.flat || new THREE.Matrix4(); F.flat.makeRotationY(s.yaw);
    /* hands: where the pose has them, or where they are held to */
    const R = side < 0 ? this.pin.L : this.pin.R; R.k = pinR; const O = side < 0 ? this.pin.R : this.pin.L; if (O !== R) O.k = pinL;
    const back = this.world({ ...s, x: 0, y: 0, z: 0 }, 0, -0.35, 1, new V3());
    for (const [U, L, H, key, pn, md, sg] of [['rU', 'rL', 'rH', 'rh', this.pin.R, this.midR, 1], ['lU', 'lL', 'lH', 'lh', this.pin.L, this.midL, -1]]) {
      this.world(s, P[key][0], P[key][1], P[key][2], _b); if (e.phase2 && !e.hands[sg > 0 ? 0 : 1].off) { const h = e.hands[sg > 0 ? 0 : 1]; _b.set(h.x, s.y + P[key][1] + h.y, h.z); }
      if (pn.k > 0) _b.lerp(pn.p, pn.k); md.k = sg === -side ? mid : 0; _c.copy(back).addScaledVector(F.right, sg * 0.8);
      const level = pose === 'fist' && sg === side ? pn.k : e.phase2 || pose === 'kneel' ? 0.8 * (1 - pn.k) : 0;
      F.limb('chest', U, L, H, _b.clone(), _c, md.p, md.k, level);
    }
    const fwd = this.world({ ...s, x: 0, y: 0, z: 0 }, 0, 0.1, -1, new V3());
    for (const [i, U, L, H] of [[0, 'tR', 'sR', 'fR'], [1, 'tL', 'sL', 'fL']]) {
      const q = this.feet[i], kn = pose === 'kneel' ? S1(0, d.at) * (1 - S1(d.shut, d.dur - 0.3)) : 0; _b.set(q.x, s.y + 0.62 + q.y, q.z);
      if (kn > 0) { this.world(s, q.side, 0.42, 2.2, _c); _b.lerp(_c, kn); } _c.copy(fwd).addScaledVector(F.right, q.side * 0.25); if (kn > 0) _c.y -= kn * 0.8;
      F.limb('hips', U, L, H, _b.clone(), _c, null, 0, 1);
    }
    /* where each stone out of its place is */
    this.loose(dt, s, e, pose, a, d);
    hang(this.rig, F, { open, lift: how === 'up' ? open : 0, spread: 0.06 * this.shiver + (e.awake ? 0 : 0.05), shiver: this.shiver }, this.t);
    /* the light: in the arch of its ribs, or stood up out of its nape, or let down before it */
    this.how = how; const M = F.m.chest; if (open > 0.02 && how === 'up') { _a.set(0, 1.75, 0.45).applyMatrix4(M); _a.y += 0.95 * open; } else if (open > 0.02) { _b.set(0, 0.36, -0.15).applyMatrix4(M); this.world(s, 0, 1.42, -out, _a); _a.lerpVectors(_b, _a, open); } else _a.set(0, 0.36, -0.15).applyMatrix4(M);
    if (this.coreK === 0) this.core.copy(_a); this.core.x = damp(this.core.x, _a.x, 16, dt); this.core.y = damp(this.core.y, _a.y, 16, dt); this.core.z = damp(this.core.z, _a.z, 16, dt); this.coreK = wake;
    this.crackT = Math.max(0, this.crackT - dt * 3); const hot = {}; if (bare > 0) hot[side > 0 ? 'sR' : 'sL'] = bare * (0.9 + 0.25 * Math.sin(this.t * 9)) + this.crackT;
    this.bare = bare; const lit = (0.35 + 0.65 * open) * sat(wake * 1.4 - 0.3) * (1 + 0.5 * this.crackT);
    /* from far off its seams are what tells it from the rock behind it, so they are a little brighter there */
    const far = G.camera ? 1 + 1.6 * smooth(20, 60, Math.hypot(G.camera.position.x - s.x, G.camera.position.z - s.z)) : 1;
    const ar = f.ar; this.show = damp(this.show ?? 1, !ar.lit || ar.lit() ? 1 : 0, 3, dt); const sh = this.show;   /* what shows it: a fire in the room, where the place asks for one */
    shine(this.rig, F, this.dim * sat(wake) * far * (0.12 + 0.88 * sh), hot, this.core, lit * sh, lerp(0.75, 1.35, open), this.t, legs); this.scale();
    if (e.way) layWay(this.f);   /* the way up goes with the stones, whoever is moving them */
    this.rig.mesh.material.userData.seam.value = this.dim * (0.35 + 0.65 * wake) * far * (0.12 + 0.88 * sh);
  }
  scale() { const h = G.renderer ? G.renderer.domElement.height : 600; this.rig.gaps.material.uniforms.uScale.value = h / (2 * Math.tan((G.camera ? G.camera.fov : 58) * Math.PI / 360)); }
  /* its feet, or with those gone its hands: each stays where it was put until the body has gone on, and then is lifted
     over and comes down, one at a time. What it answers is how far to one side the weight is */
  walk(dt, s, e, pose, a, side) {
    const two = e.phase2, W = two ? e.hands : this.feet, stamp = pose === 'stamp' ? a : null, T = 0.62, can = !pose && e.awake; let up = 0;
    for (let i = 0; i < 2; i++) {
      const q = W[i], h = two ? HANDS[i ? 'lh' : 'rh'] : null; this.world(s, two ? h[0] : q.side, 0, two ? h[2] : 0.05, _a); if (two) q.off = !!pose && pose !== 'haul' && pose !== 'burst' && !(pose === 'fist' && (i ? 1 : -1) === side) || pose === 'haul' || pose === 'burst';
      if (!q.set) { q.x = _a.x; q.z = _a.z; q.set = true; }
      if (two && q.off) { const b = this.F.m[i ? 'lH' : 'rH'].elements; q.x = b[12]; q.z = b[14]; q.y = 0; q.t = 1; continue; }
      if (stamp && i === (side > 0 ? 0 : 1)) { this.stampFoot(q, s, stamp); continue; }
      if (q.t < 1) { q.t = Math.min(1, q.t + dt / T); const u = q.t, m = smooth(0.1, 0.85, u); q.x = lerp(q.fx, q.tx, m); q.z = lerp(q.fz, q.tz, m); q.y = Math.sin(Math.min(1, u * 1.04) * Math.PI) * 0.62 * (1 - 0.35 * u); up = (i ? 1 : -1) * Math.sin(u * Math.PI); if (q.t >= 1) { q.y = 0; this.down(q, s); } }
    }
    if (!this.root.visible && !can) return up;
    const o = W.map((q, i) => { const h = two ? HANDS[i ? 'lh' : 'rh'] : null; this.world(s, two ? h[0] : q.side, 0, two ? h[2] : 0.05, _a); return [Math.hypot(q.x - _a.x, q.z - _a.z), _a.x, _a.z]; });
    if (can && W[0].t >= 1 && W[1].t >= 1) { const i = o[0][0] >= o[1][0] ? 0 : 1, go = Math.hypot(s.vx, s.vz) > 0.25 ? 0.62 : 0.4; if (o[i][0] > go) { const q = W[i]; q.t = 0; q.fx = q.x; q.fz = q.z; q.tx = o[i][1] + s.vx * 0.75; q.tz = o[i][2] + s.vz * 0.75; } }
    return up;
  }
  stampFoot(q, s, a) {
    const d = a.def, t = a.t; if (a.fx === undefined) { a.fx = q.x; a.fz = q.z; q.t = 1; } const k = smooth(0.25, d.at - 0.15, t), dn = smooth(d.at - 0.17, d.at, t);
    q.x = lerp(a.fx, a.tx, k); q.z = lerp(a.fz, a.tz, k); q.y = 1.75 * smooth(0, 0.55, t) * (1 - dn * dn); 
  }
  down(q, s) { say('giant_step', _a.set(q.x, s.y, q.z), 0.9); const p = G.player, d = p ? Math.hypot(p.pos.x - q.x, p.pos.z - q.z) : 99; if (d < 26) G.cam?.shake(0.2 * (1 - d / 26)); if (G.fx) for (let i = 0; i < 5; i++) G.fx.dust(_a.set(q.x + (Math.random() - 0.5) * 1.2, s.y, q.z + (Math.random() - 0.5) * 1.2), 2); }
  /* the stones that are not where the body would have them: in the heap, out along the lanes, going round it */
  loose(dt, s, e, pose, a, d) {
    const st = this.rig.stones, w = this.wake; this.spin += dt * (e.phase2 ? 0.7 : 0.3);
    let ln = 0, leg = 0;
    for (let i = 0; i < st.length; i++) {
      const q = st[i]; q.k = 0; q.rest = false;
      if (w < 1) { const h = this.heap[i], u = 1 - smooth(h.wait * 0.7, h.wait * 0.7 + 0.42, w); if (u > 0) { this.world(s, h.x, h.y + Math.sin(sat(1 - u) * Math.PI) * 0.8, h.z, q.fp); q.fq.setFromEuler(_e.set(0, s.yaw, 0)).multiply(h.q); q.k = u; continue; } }
      if (pose === 'scatter' && (q.part === 'armR' || q.part === 'armL' || q.part === 'arch' || q.name === 'shR' || q.name === 'shL')) {
        /* which lane, and how far along it */
        const n = ln++, lane = n % d.n, row = Math.floor(n / d.n), t = a.t, k = smooth(d.at - 0.05 + row * 0.03, d.at + d.out + row * 0.03, t) * (1 - smooth(d.back, d.home, t)); if (k <= 0) continue;
        const an = laneYaw(a, lane), r = 3.0 + row * 1.75 + (q.seed - 0.5) * 0.6; q.fp.set(s.x - Math.sin(an) * r + Math.cos(an) * (q.seed - 0.5) * 0.7, s.y + 0.75 + q.seed * 0.5 + 0.08 * Math.sin(this.t * 2 + i), s.z - Math.cos(an) * r - Math.sin(an) * (q.seed - 0.5) * 0.7); q.fq.setFromEuler(_e.set(this.t * 0.4 + i, an, i)); q.k = k; continue;
      }
      if (q.part === 'legR' || q.part === 'legL' || q.name === 'corbel') {
        const n = leg++; if (this.legs >= 1) continue; const an = this.spin + n / 21 * TAU, big = q.r > 0.5, r = (big ? 2.75 : 2.3) + (q.seed - 0.5) * 0.5, y = this.P.hy + 1.15 + Math.sin(an * 2 + this.t * 0.6) * 0.3 + (n % 3 - 1) * 0.42, go = sat(this.legs <= 0 ? 1 : 1 - this.legs);
        this.world(s, Math.cos(an) * r, y, 0.7 + Math.sin(an) * r * 0.85, q.fp); q.fq.setFromEuler(_e.set(this.t * 0.3 * (n % 2 ? 1 : -1) + n, an, n * 2)); q.k = go;
      }
    }
  }
  /* down for good: the light goes out of it and every stone falls from where it hung */
  ruin(dt, s) {
    const st = this.rig.stones, u = s.u;
    if (!this.dying) { this.dying = true; const R = Math.random; for (const q of st) { q.fp.copy(q.pos); q.fq.copy(q.quat); q.k = 1; q.rest = false; q.go = 0.15 + R() * 0.5 + Math.max(0, 5 - q.pos.y + s.y) * 0.06; const dx = q.pos.x - s.x, dz = q.pos.z - s.z, l = Math.hypot(dx, dz) || 1; q.v.set(dx / l * R() * 1.6, R() * 1.5, dz / l * R() * 1.6); q.w.set((R() - 0.5) * 4, (R() - 0.5) * 3, (R() - 0.5) * 4); } }
    const Z = Zones[s.zone], fy = s.y; let n = 0;
    for (const q of st) { if (u < q.go) { q.fp.x += Math.sin(this.t * 60 + q.seed * 90) * 0.012; q.fp.y += Math.sin(this.t * 71 + q.seed * 60) * 0.01; continue; } if (fall(q, dt, () => fy) && q.r > 0.4 && n++ < 3) { G.fx?.dust(q.fp, 3); const p = G.player; if (p && !q.thud) { q.thud = true; const dd = Math.hypot(p.pos.x - q.fp.x, p.pos.z - q.fp.z); if (dd < 24) G.cam?.shake(0.1 * (1 - dd / 24)); } } }
    if (Z && f0(this.f) > 0) for (const q of st) if (q.rest) q.fp.y = Math.max(q.fp.y - dt * 0.22, fy - 3);
    hang(this.rig, this.F, { open: 0 }, this.t); const k = 1 - smooth(0, 1.2, u); shine(this.rig, this.F, k * (0.6 + 0.4 * Math.sin(u * 40)), null, this.core, k * 1.4, 1.3 + u, this.t, 0); this.scale(); this.rig.mesh.material.userData.seam.value = 0.9 * k;
  }
}
const f0 = (f) => f.sink || 0;
const laneYaw = (a, i) => a.yaw0 + (i + 0.5) / MOVES.scatter.n * TAU;

// ---- the floor it is climbed by. While its fist is in the ground the arm is one floor, from the knuckles up to the
// shoulder, and its back another; both are read off the stones as they are drawn, each step, so what carries you is what
// you see. `on(f, o)`: whether a body stands on it (or hangs just over it)
function layWay(f) {
  const e = f.co, Z = Zones[f.zone]; if (!e.way) { const arm = Z.floor(f.pos.x, f.pos.z, 1, 1, 0, 0), back = Z.floor(f.pos.x, f.pos.z, 1, 1, 0, 0); e.way = { arm, back, pts: null }; arm.y = (lx, lz) => armY(e.way, lx); }
  const w = e.way, F = f.anim.F, sg = f.act && f.act.side < 0 ? 'l' : 'r', W = _a.setFromMatrixPosition(F.m[sg + 'H']), E = _b.setFromMatrixPosition(F.m[sg + 'L']), S0 = _c.setFromMatrixPosition(F.m[sg + 'U']);
  const hx = S0.x - W.x, hz = S0.z - W.z, L = Math.hypot(hx, hz) || 1, ux = hx / L, uz = hz / L, lE = clamp((E.x - W.x) * ux + (E.z - W.z) * uz, 0.8, L - 0.5), nose = 1.15, len = L + nose + 0.5;
  const top = _v.set(0, 1.0, 0.85).applyMatrix4(F.m.chest).y, sy = Math.max(top, S0.y + 0.62);
  /* the floor's own x runs up the arm from the knuckles */
  w.L = L; w.half = len / 2; w.nose = nose; w.y0 = f.pos.y + 0.56; w.lE = lE; w.yE = E.y + 0.5; w.yS = sy;
  const cx = W.x + ux * (len / 2 - nose), cz = W.z + uz * (len / 2 - nose), yaw = Math.atan2(-uz, ux); set(w.arm, cx, cz, len / 2, 0.85, yaw);
  const c = _v.set(0, 1.2, 0.5).applyMatrix4(F.m.chest); set(w.back, c.x, c.z, 1.75, 1.05, f.yaw); w.back.y = top; w.top = top;
}
const _v = new V3();
function armY(w, lx) { const l = lx + w.half - w.nose; if (l < 0.05) return w.y0; if (l < w.lE) return lerp(w.y0, w.yE, (l - 0.05) / (w.lE - 0.05)); return lerp(w.yE, w.yS, sat((l - w.lE) / (w.L - w.lE))); }
function set(F, x, z, hx, hz, yaw) { F.x = x; F.z = z; F.hx = hx; F.hz = hz; F.r = Math.hypot(hx, hz); F.c = Math.cos(yaw); F.s = Math.sin(yaw); }
function dropWay(f) { const e = f.co; if (!e.way) return; const L = Zones[f.zone].floors; for (const q of [e.way.arm, e.way.back]) { const i = L.indexOf(q); if (i >= 0) L.splice(i, 1); } e.way = null; }
const over = (q, x, z, pad) => { const dx = x - q.x, dz = z - q.z, lx = dx * q.c - dz * q.s, lz = dx * q.s + dz * q.c; return Math.abs(lx) <= q.hx + pad && Math.abs(lz) <= q.hz + pad ? (typeof q.y === 'function' ? q.y(clamp(lx, -q.hx, q.hx), lz) : q.y) : null; };
export function on(f, o, pad = 0) { const w = f.co.way; if (!w) return false; for (const q of [w.arm, w.back]) { const y = over(q, o.pos.x, o.pos.z, pad); if (y !== null && o.pos.y > y - 0.65 && o.pos.y < y + 2.2 && y > f.pos.y + 0.2) return true; } return false; }

// ---- slabs: thrown, they stand where they came down. One is a tall stone with its broken foot beside it: the foot is a
// step, and from the tall one's top a jump is a jump from two metres up. Solid as anything built is
const STEP = { h: 0.95, w: 0.62 }, TALL = { h: 2.05, w: 1.15 };
function slabMesh(n, ink) {
  const M = new Mesher(700 + n * 13); M.at(0, 0, 0); M.ink(ink || [0x8b877c, 0x7d7a72, 0x969083][n % 3], 15, 0.12); M.box(0, TALL.h / 2 - 0.4, 0, TALL.w, TALL.h / 2 + 0.4, 0.36, 0.0); M.box(0.1, TALL.h - 0.16, 0, TALL.w + 0.08, 0.1, 0.44); M.box(-TALL.w - STEP.w + 0.06, STEP.h / 2 - 0.3, 0.1, STEP.w, STEP.h / 2 + 0.3, 0.42, 0.12); M.box(-TALL.w - 0.7, STEP.h + 0.02, 0.05, 0.3, 0.05, 0.3, 0.5);
  const R = rng('giant:slab' + n); for (let i = 0; i < 7; i++) M.box((R() - 0.5) * 4.2, 0.04, (R() < 0.5 ? -1 : 1) * (0.6 + R() * 0.7), 0.1 + R() * 0.16, 0.08 + R() * 0.08, 0.1 + R() * 0.14, R() * 3); void SURF;
  const m = M.mesh('giant-slab'); m.matrixAutoUpdate = true; return m;
}
function throwSlab(f, to) {
  const e = f.co; e.thrownT = G.t; const from = f.anim.hand(1, new V3()).lerp(f.anim.hand(-1, _a), 0.5), T = MOVES.throw.fly, n = e.slabN++, m = slabMesh(n, f.ar.slab); G.scene.add(m);
  e.flying.push({ from, to: to.clone(), t: 0, T, m, yaw: Math.atan2(-(to.x - f.pos.x), -(to.z - f.pos.z)), n: ++f.swingN, id: f.id + ':slab:' + n, mark: mark(f, to, MOVES.throw.r) }); say('giant_drag', f.pos, 1);
}
function standSlab(f, q) {
  const e = f.co, Z = Zones[f.zone], y = f.pos.y, c = Math.cos(q.yaw), s = Math.sin(q.yaw), at = (lx, lz) => [q.to.x + lx * c + lz * s, q.to.z - lx * s + lz * c], a = at(0, 0), b = at(-TALL.w - STEP.w + 0.06, 0.1);
  q.items = [Z.box(a[0], a[1], TALL.w, 0.36, q.yaw, y - 1, y + TALL.h), Z.box(b[0], b[1], STEP.w, 0.42, q.yaw, y - 1, y + STEP.h)]; q.floors = [Z.floor(a[0], a[1], TALL.w, 0.44, q.yaw, y + TALL.h), Z.floor(b[0], b[1], STEP.w, 0.42, q.yaw, y + STEP.h)];
  q.at = G.t; q.x = q.to.x; q.z = q.to.z; q.m.position.set(q.x, y, q.z); q.m.rotation.set(0, q.yaw, 0); e.slabs.push(q); while (e.slabs.length > GIANT.slabs) breakSlab(f, e.slabs[0]);
}
function breakSlab(f, q, quiet) {
  const e = f.co, i = e.slabs.indexOf(q); if (i >= 0) e.slabs.splice(i, 1); const Z = Zones[f.zone]; for (const it of q.items) Z.remove(it); for (const F of q.floors) { const k = Z.floors.indexOf(F); if (k >= 0) Z.floors.splice(k, 1); }
  q.m.parent?.remove(q.m); q.m.geometry.dispose(); if (quiet) return; say('giant_crack', q.m.position, 1); if (G.fx) for (let k = 0; k < 14; k++) G.fx.dust(_a.set(q.x + (Math.random() - 0.5) * 2, f.pos.y + Math.random() * 1.8, q.z + (Math.random() - 0.5) * 2), 2);
}
const smash = (f, x, z, r) => { if (f.ar.hit) f.ar.hit(x, z, r, f); for (const q of f.co.slabs.slice()) if (Math.hypot(q.x - x, q.z - z) < r) breakSlab(f, q); };
/* whether a slab stands on the line from one point to another */
function behind(f, x0, z0, x1, z1) { for (const q of f.co.slabs) { const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1, k = clamp(((q.x - x0) * dx + (q.z - z0) * dz) / l2, 0, 1); if (k > 0.05 && k < 0.98 && Math.hypot(x0 + dx * k - q.x, z0 + dz * k - q.z) < 1.0) return q; } return null; }

// ---- what is drawn on the floor before a thing comes down on it: a shadow with a lit rim, and the scatter's lanes
let discG = null, rimG = null, hoopG = null, laneG = null, softT = null;
function shapes() {
  if (discG) return; discG = new THREE.CircleGeometry(1, 36); discG.rotateX(-Math.PI / 2); rimG = new THREE.RingGeometry(0.93, 1, 48); rimG.rotateX(-Math.PI / 2); hoopG = new THREE.CylinderGeometry(1, 1.02, 1, 56, 1, true); hoopG.translate(0, 0.5, 0); laneG = new THREE.PlaneGeometry(1, 1); laneG.rotateX(-Math.PI / 2); laneG.translate(0, 0, -0.5);
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 8; const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, '#fff'); g.addColorStop(0.1, '#777'); g.addColorStop(0.25, '#1c1c1c'); g.addColorStop(0.75, '#1c1c1c'); g.addColorStop(0.9, '#777'); g.addColorStop(1, '#fff'); c.fillStyle = g; c.fillRect(0, 0, 64, 8); softT = new THREE.CanvasTexture(cv);
}
const lightMat = (map) => new THREE.MeshBasicMaterial({ map: map || null, color: 0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
function mark(f, at, r) { shapes(); const g = new THREE.Group(), d = new THREE.Mesh(discG, new THREE.MeshBasicMaterial({ color: 0x07090d, transparent: true, opacity: 0, depthWrite: false })), w = new THREE.Mesh(rimG, lightMat()); d.position.y = 0.03; w.position.y = 0.04; g.add(d, w); g.position.set(at.x, f.pos.y, at.z); g.scale.setScalar(r); g.visible = groundMarks(); G.scene.add(g); return { g, d, w }; }
const markAt = (m, k, x, z) => { m.g.visible = groundMarks(); m.d.material.opacity = 0.5 * k; m.w.material.color.setRGB(0.3 * k, 0.8 * k, 1.9 * k); if (x !== undefined) { m.g.position.x = x; m.g.position.z = z; } };
const dropMark = (m) => { m.g.parent?.remove(m.g); m.d.material.dispose(); m.w.material.dispose(); };
function ripple(f, x, z) { shapes(); const m = new THREE.Mesh(hoopG, lightMat()); m.position.set(x, f.pos.y, z); G.scene.add(m); f.co.waves.push({ x, z, r: 0.8, m, hit: new Set(), n: ++f.swingN }); }

// ---- its blows on a body. One who is thrown is never thrown off its floor: a way that would end outside is turned in
function send(f, o, kx, kz, T) {
  const A = f.ar, far = T.fling * (T.up / 12 + 0.25), ex = o.pos.x + kx * far - A.x, ez = o.pos.z + kz * far - A.z; if ((A.round ? Math.hypot(ex, ez) : Math.max(Math.abs(ex), Math.abs(ez))) > A.keepIn) { const l = Math.hypot(o.pos.x - A.x, o.pos.z - A.z) || 1; kx = -(o.pos.x - A.x) / l; kz = -(o.pos.z - A.z) / l; }
  return throwDown(o, f, kx, kz, T);
}
function land(f, o, def, T, n, fx, fz, ax, az) {
  const how = strike(f, o, def, { n, charge: 1 }, o.centre(new V3()), fx, fz); if (how !== 'hit' || o.dead || o.dying || !T) return how; let kx = ax ?? o.pos.x - fx, kz = az ?? o.pos.z - fz; const l = Math.hypot(kx, kz) || 1; send(f, o, kx / l, kz / l, T); return how;
}
/* a thing that comes down at a point: everyone of the other side within `r` of it, whose feet are not over `high` */
function crush(f, x, z, r, def, T, high = 1.6) { const n = ++f.swingN; let c = 0; for (const o of targets(f)) { if (o.dead || o.zone !== f.zone || Math.hypot(o.pos.x - x, o.pos.z - z) > r + o.radius * 0.5 || o.pos.y - f.pos.y > high) continue; if (land(f, o, def, T, n, x, z) === 'hit') c++; } return c; }
const boom = (f, x, z, r, k) => { say('giant_slam', _a.set(x, f.pos.y, z), 1); const p = G.player, d = p ? Math.hypot(p.pos.x - x, p.pos.z - z) : 99; G.cam?.shake(k * sat(1.2 - d / 26)); if (G.fx) { G.fx.ring(x, f.pos.y + 0.05, z, r, 0x9fc4ff, 0.45); for (let i = 0; i < 16; i++) { const a = Math.random() * TAU, q = Math.random() * r; G.fx.dust(_a.set(x + Math.cos(a) * q, f.pos.y, z + Math.sin(a) * q), 3); } } };

/* everything of its that is out on the floor or in the air, one step on */
function tick(f, dt, dead) {
  const e = f.co, here = f.zone === G.zone;
  for (let i = e.flying.length - 1; i >= 0; i--) {
    const q = e.flying[i]; q.t += dt; const u = q.t / q.T; q.m.position.lerpVectors(q.from, q.to, sat(u)); q.m.position.y = lerp(q.from.y, f.pos.y, u) + 4 * 3.4 * u * (1 - u); q.m.rotation.set((1 - u) * 5.5, q.yaw, (1 - u) * 1.2); q.m.visible = here && G.camera.position.distanceToSquared(q.m.position) > 7.3; /* it may pass over the view, and never fill it */ markAt(q.mark, sat(u * 1.6 + 0.25));
    if (u < 1) continue; e.flying.splice(i, 1); dropMark(q.mark); if (dead) { q.m.parent?.remove(q.m); q.m.geometry.dispose(); continue; }
    boom(f, q.to.x, q.to.z, MOVES.throw.r, 0.5); smash(f, q.to.x, q.to.z, 2.4); crush(f, q.to.x, q.to.z, MOVES.throw.r, SLAB, LIGHT); standSlab(f, q);
  }
  for (const q of e.slabs.slice()) if (G.t - q.at > GIANT.slabLife || (!dead && e.awake && Math.hypot(q.x - f.pos.x, q.z - f.pos.z) < 2.6)) breakSlab(f, q);
  for (let i = e.waves.length - 1; i >= 0; i--) {
    const w = e.waves[i], d = MOVES.stamp, was = w.r; w.r += d.v * dt; const k = 1 - sat((w.r - d.max + 2.5) / 2.5); w.m.scale.set(w.r, 0.42 * (0.4 + 0.6 * k), w.r); w.m.material.color.setRGB(0.12 * k, 0.32 * k, 0.8 * k); w.m.visible = here;
    if (here && G.fx) for (let j = 0; j < 5; j++) { const a = Math.random() * TAU; G.fx.soft.emit(w.x + Math.cos(a) * w.r, f.pos.y + 0.1, w.z + Math.sin(a) * w.r, Math.cos(a) * 3, 1 + Math.random(), Math.sin(a) * 3, 0.5, 0.28, 0.6, 0.57, 0.5, 0.5 * k, 3, 1, 0.8); }
    if (!dead) for (const o of targets(f)) { if (o.dead || o.zone !== f.zone || w.hit.has(o)) continue; const od = Math.hypot(o.pos.x - w.x, o.pos.z - w.z); if (od + o.radius * 0.5 < was - 0.6 || od - o.radius * 0.5 > w.r || o.pos.y - f.pos.y > 0.35) continue; if (land(f, o, RIPPLE, null, w.n, w.x, w.z) !== 'dodge') w.hit.add(o); }
    if (w.r >= d.max) { w.m.parent?.remove(w.m); w.m.material.dispose(); e.waves.splice(i, 1); }
  }
}
function unmark(f) { const e = f.co; if (e.mark) { dropMark(e.mark); e.mark = null; } if (e.lanes) { e.lanes.g.parent?.remove(e.lanes.g); e.lanes.mat.dispose(); e.lanes = null; } if (e.held) { e.held.parent?.remove(e.held); e.held.geometry.dispose(); e.held = null; } }
function clearAll(f) { const e = f.co; unmark(f); dropWay(f); for (const q of e.slabs.slice()) breakSlab(f, q, true); for (const q of e.flying) { q.m.parent?.remove(q.m); q.m.geometry.dispose(); dropMark(q.mark); } e.flying.length = 0; for (const w of e.waves) { w.m.parent?.remove(w.m); w.m.material.dispose(); } e.waves.length = 0; }

// ---- its mind
const fresh = () => ({ awake: false, phase2: false, slabs: [], flying: [], waves: [], way: null, mark: null, lanes: null, held: null, slabN: 0, cd: {}, last: null, knee: [0, 0], need: GIANT.need, part: 'stone', partT: -9, cur: null, hands: [{ x: 0, z: 0, y: 0, t: 1 }, { x: 0, z: 0, y: 0, t: 1 }] });
function calm(f) { clearAll(f); Object.assign(f.co, fresh()); f.act = null; const a = f.anim; a.dying = false; a.started = false; a.coreK = 0; for (const q of a.feet) q.set = false; if (G.boss === f) G.boss = null; }
function begin(f, k, o) { const a = f.startMove(MOVES[k]); Object.assign(a, { rate: 1, side: 1, did: false, hits: new Set() }, o); f.vel.x *= 0.3; f.vel.z *= 0.3; f.co.cd[k] = G.t + (GIANT.cd[k] || 0) * (f.co.phase2 ? GIANT.quick : 1) + MOVES[k].dur; f.co.last = k; f.co.cur = a; return a; }
/* a point before it, no nearer and no further than the arm comes down */
function aimFist(f, tg, side) { const d = MOVES.fist, dx = tg.pos.x - f.pos.x, dz = tg.pos.z - f.pos.z, l = Math.hypot(dx, dz) || 1, r = clamp(l, d.near, d.far), y = Math.atan2(-dx, -dz), off = clamp(angDelta(f.yaw, y), -0.5, 0.5), an = f.yaw + off; void side; return _c.set(f.pos.x - Math.sin(an) * r, f.pos.y + 0.73, f.pos.z - Math.cos(an) * r).clone(); }

export function mind(f, dt, tg, d) {
  const e = f.co; tick(f, dt, false); if (f.mode !== 'move') f.mode = 'move';
  if (f.ai !== 'fight') { if (e.awake || f.act) { f.act = null; calm(f); } return false; }
  if (!tg || f.distHome() > f.leash || d > 48) { f.act = null; calm(f); f.ai = 'return'; if (tg) f.off = true; /* with nobody to be seen (shadow's dark) it has lost you, not drawn off, and may notice you again */ return true; }
  if (!G.boss) G.boss = f; spot(f, tg);
  /* `apart` leaves one who has been thrown down alone; its stones do not lie on them all the same */
  for (const o of targets(f)) if (o.down && !o.dead && o.zone === f.zone && f.dist0(o) < 9) f.shove(o);
  if (f.act) { act(f, dt, tg, d); return true; }
  if (!e.awake) { begin(f, 'rise'); say('giant_wake', f.pos, 1); return true; }
  if (!e.phase2 && f.hp <= f.hpMax * GIANT.half) { begin(f, 'burst'); say('giant_hum', f.pos, 1); return true; }
  if (f.ar.fires && hunt(f, dt, tg, d)) return true;
  const want = f.yawTo0(tg), off = Math.abs(angDelta(f.yaw, want)), can = (k) => G.t >= (e.cd[k] || -9), may = !f.ar.rest || G.t - (e.thrownT ?? -99) > f.ar.rest;
  f.yaw = dampAngle(f.yaw, want, e.phase2 ? 1.9 : f.turn, dt);
  if (f.cool <= 0) {
    const R = rng('ai:' + f.id + ':' + f.swingN + ':' + S.w.day); let mv = null; const L = [], add = (k, w) => { if (can(k) && w > 0) L.push([k, k === e.last ? w * 0.25 : w]); };
    if (!e.phase2) {
      if (d < GIANT.nearR) { add('stamp', 5); if (!L.length) add('scatter', 1); }
      else if (off < 0.55) { if (d < 4.6) add('stamp', 2); if (d < GIANT.farR) { add('fist', 4); add('sweep', d < 7.6 ? 2.6 : 0); add('scatter', 1.6); } else { if (may) add('throw', 3); if (d < 12) add('scatter', 0.8); } }
    } else if (d < GIANT.nearR) { add('haul', 4); add('scatter', 2); }
    else if (off < 0.55) { if (d < GIANT.farR) { add('fist', 4); add('sweep', d < 7.6 ? 2.6 : 0); add('haul', 2.2); add('scatter', 1.4); } else { add('haul', d < 12 ? 2 : 0); if (may) add('throw', 2); add('scatter', 0.6); } }
    let sum = 0; for (const q of L) sum += q[1]; let r = R() * sum; for (const q of L) { r -= q[1]; if (r <= 0) { mv = q[0]; break; } }
    if (mv) {
      const rel = angDelta(f.yaw, want), side = mv === 'stamp' ? (rel > 0 ? -1 : 1) : e.phase2 && (mv === 'fist' || mv === 'sweep') ? (rel > 0 ? -1 : 1) * (mv === 'sweep' ? -1 : 1) : 1, a = begin(f, mv, { side });
      if (mv === 'stamp') { const q = f.anim.feet[side > 0 ? 0 : 1]; a.tx = q.x; a.tz = q.z; } if (mv === 'scatter') { a.yaw0 = f.yaw; } if (mv === 'fist') { e.mark = mark(f, tg.pos, MOVES.fist.r); a.to = aimFist(f, tg, side); }
      say(mv === 'scatter' ? 'giant_hum' : 'giant_lift', f.pos, 1); return true;
    }
  }
  /* between blows it walks: at its mark while it stands off, and back a little from one at its feet it cannot yet stamp at */
  const sp = f.k.walk * (e.phase2 ? 1.25 : 1), go = d > 6 ? 1 : d < 3 && !can('stamp') && !e.phase2 ? -0.6 : 0, slow = off > 1 ? 0.25 : 1; let vx = -Math.sin(f.yaw) * sp * go * slow, vz = -Math.cos(f.yaw) * sp * go * slow;
  const A = f.ar, hx = f.pos.x - A.x, hz = f.pos.z - A.z, hd = Math.hypot(hx, hz); if (hd > A.walk - 1) { const ox = hx / hd, oz = hz / hd, o = vx * ox + vz * oz; if (o > 0) { vx -= ox * o; vz -= oz * o; } if (hd > A.walk) { vx -= ox; vz -= oz; } }
  f.vel.x = damp(f.vel.x, vx, 3, dt); f.vel.z = damp(f.vel.z, vz, 3, dt); return true;
}
/* a fire is what shows its light. It turns from you and goes to put one out, unless you are close enough to matter more;
   and what it puts it out with is a blow of its own, that leaves it as open as that blow always does */
function hunt(f, dt, tg, d) {
  const e = f.co, L = f.ar.fires(); if (e.huntT === undefined) e.huntT = G.t + HUNT.first; if (!L.length) { e.hunt = null; return false; }
  if (!e.hunt) { if (G.t < e.huntT || d < HUNT.let || f.cool > 0) return false; const q = L.sort((a, b) => Math.hypot(a.x - f.pos.x, a.z - f.pos.z) - Math.hypot(b.x - f.pos.x, b.z - f.pos.z))[0]; e.hunt = { pos: new V3(q.x, f.pos.y, q.z), t: 0 }; say('giant_hum', f.pos, 1); }
  const h = e.hunt; h.t += dt; if (d < HUNT.off || h.t > HUNT.most || !L.some((q) => q.x === h.pos.x && q.z === h.pos.z)) { e.hunt = null; e.huntT = G.t + HUNT.drawn; return false; }
  const l = f.dist0(h), want = f.yawTo0(h), off = Math.abs(angDelta(f.yaw, want)); f.yaw = dampAngle(f.yaw, want, 1.9, dt);
  const near = e.phase2 ? 6.4 : HUNT.at; if (l < near && off < 0.35) { const k = e.phase2 ? 'fist' : 'stamp', side = angDelta(f.yaw, want) > 0 ? -1 : 1, a = begin(f, k, { side, at: h }); if (k === 'stamp') { const q = f.anim.feet[side > 0 ? 0 : 1]; a.tx = q.x; a.tz = q.z; } else { e.mark = mark(f, h.pos, MOVES.fist.r); a.to = aimFist(f, h, side); } say('giant_lift', f.pos, 1); e.hunt = null; e.huntT = G.t + HUNT.wait; return true; }
  const v = l > near - 0.4 ? HUNT.pace * (off > 1 ? 0.2 : 1) : 0; f.vel.x = damp(f.vel.x, -Math.sin(f.yaw) * v, 3, dt); f.vel.z = damp(f.vel.z, -Math.cos(f.yaw) * v, 3, dt); return true;
}
/* what one who has it marked is turned at: its light when it can be come at, an open knee, the nearest stone of it */
function spot(f, tg) {
  const e = f.co, an = f.anim, m = f.aimAt || (f.aimAt = new V3()), lit = bared(f), c = an.core; e.lit = lit;
  if (lit && (c.y - tg.pos.y < 2.4 || on(f, tg, 0.3))) { m.copy(c); return; }
  if (an.bare > 0.4) { m.copy(f.rig.by['knee' + (f.act && f.act.side < 0 ? 'L' : 'R')].pos); return; }
  if (e.way) { m.setFromMatrixPosition(an.F.m[f.act && f.act.side < 0 ? 'lH' : 'rH']); return; }
  let b = 1e9; for (const s of f.rig.stones) { if (s.chip || s.pos.y > tg.pos.y + 2.2) continue; const q = Math.hypot(s.pos.x - tg.pos.x, s.pos.z - tg.pos.z) - s.r; if (q < b) { b = q; m.copy(s.pos); } } if (b === 1e9) m.copy(f.pos);
}
const bared = (f) => !f.dead && f.anim.open > 0.45 && f.co.awake && (!f.ar.lit || f.ar.lit());

/* the move in hand */
function act(f, dt, tg, d) {
  const e = f.co, a = f.act, df = a.def, pose = df.pose, an = f.anim, aim = a.at || tg /* a fire it means to put out, or you */, want = f.yawTo0(aim), t0 = a.t; const alive = f.runMove(dt), t = a.t, first = !a.did && t >= df.at; if (first) a.did = true; const at = (k) => t0 < k && t >= k;
  f.vel.x = damp(f.vel.x, 0, 8, dt); f.vel.z = damp(f.vel.z, 0, 8, dt);
  const turn = (k) => { f.yaw = dampAngle(f.yaw, want, k, dt); };
  if (pose === 'rise') { if (first) { e.awake = true; boom(f, f.pos.x, f.pos.z, 3, 0.4); } }
  else if (pose === 'fist') {
    if (t < df.at - df.lock) { turn(e.phase2 ? 2.4 : 1.9); a.to = aimFist(f, aim, a.side); }
    const pn = an.pin[a.side < 0 ? 'L' : 'R']; if (t < df.at + 0.2) pn.p.copy(a.to); if (e.mark) { markAt(e.mark, sat(t / (df.at - 0.2)), a.to.x, a.to.z); }
    if (first) { unmark(f); boom(f, a.to.x, a.to.z, df.r + 0.4, 0.75); smash(f, a.to.x, a.to.z, 2.6); crush(f, a.to.x, a.to.z, df.r, FIST, KNOCK); }
    const lift = df.at + df.hold; if (at(df.at + 0.35)) say('giant_open', an.core, 1); if (at(lift - df.warn)) say('giant_hum', an.core, 1);
    if (t >= df.at + 0.12 && t < lift) layWay(f);
    if (t > lift - df.warn && t < lift) { if (G.player && on(f, G.player)) G.cam?.shake(1.6 * dt); if (G.fx && Math.random() < dt * 30) { an.hand(a.side, _a); an.head(_b); _a.lerp(_b, Math.random()); G.fx.dust(_a, 1); } }
    if (at(lift)) { shake(f); dropWay(f); say('giant_drag', f.pos, 1); }
  } else if (pose === 'stamp') {
    const q = an.feet[a.side > 0 ? 0 : 1];
    if (t < df.at - df.lock) { turn(0.8); /* the foot goes where its mark stands, as far as the leg goes */ an.world({ x: f.pos.x, y: 0, z: f.pos.z, yaw: f.yaw }, a.side * 0.98, 0, 0, _a); const dx = aim.pos.x - _a.x, dz = aim.pos.z - _a.z, l = Math.hypot(dx, dz) || 1, k = Math.min(l, df.reach) / l; a.tx = _a.x + dx * k; a.tz = _a.z + dz * k; }
    if (!e.mark && !a.did) e.mark = mark(f, q, df.r); if (e.mark) markAt(e.mark, sat(t / (df.at - 0.2)), a.tx, a.tz);
    if (first) { unmark(f); boom(f, a.tx, a.tz, df.r + 0.5, 0.65); smash(f, a.tx, a.tz, 2.4); const n = crush(f, a.tx, a.tz, df.r, STAMP, KNOCK); a.missed = n === 0; ripple(f, a.tx, a.tz); if (a.missed) say('giant_open', q.p || f.pos, 0.8); else a.t = Math.max(a.t, 0); }
    if (a.did && !a.missed && t > df.at + 1.2) { over1(f, a); return; }
  } else if (pose === 'sweep') {
    if (t < df.at - 0.45) turn(1.9); sweepArm(f, a, t0, t);
  } else if (pose === 'throw') {
    if (t < df.at - 0.1) turn(2.2);
    if (at(0.5)) { e.held = slabMesh(e.slabN); G.scene.add(e.held); say('giant_drag', f.pos, 1); G.cam?.shake(0.2); }
    if (e.held) { an.hand(1, _a); an.hand(-1, _b); e.held.position.lerpVectors(_a, _b, 0.5); const u = smooth(0.55, 1.05, t); e.held.position.x -= Math.sin(f.yaw) * 0.5 * (1 - u); e.held.position.z -= Math.cos(f.yaw) * 0.5 * (1 - u); e.held.position.y += lerp(-0.6, 0.55, u); e.held.rotation.set(lerp(0.2, 1.5, u), f.yaw, 0.12 * u, 'YXZ');   /* flat over its head, on both hands */ }
    if (first) { unmark(f); const lead = df.fly * 0.55; _c.set(tg.pos.x + tg.vel.x * lead, f.pos.y, tg.pos.z + tg.vel.z * lead); const A = f.ar; if (A.round) { const ox = _c.x - A.x, oz = _c.z - A.z, k = Math.min(1, A.half / (Math.hypot(ox, oz) || 1)); _c.x = A.x + ox * k; _c.z = A.z + oz * k; } else { _c.x = clamp(_c.x, A.x - A.half, A.x + A.half); _c.z = clamp(_c.z, A.z - A.half, A.z + A.half); } throwSlab(f, _c); }
  } else if (pose === 'scatter') scatter(f, a, t0, t);
  else if (pose === 'kneel') { if (first) { boom(f, f.pos.x - Math.sin(f.yaw) * 1.5, f.pos.z - Math.cos(f.yaw) * 1.5, 3, 0.6); } if (at(df.open)) say('giant_open', f.pos, 1); if (at(df.shut - 0.6)) say('giant_hum', f.pos, 0.8); }
  else if (pose === 'burst') { if (first) { e.phase2 = true; e.cd = { scatter: G.t + 8, throw: G.t + 5 }; for (const q of e.hands) q.set = false; say('giant_burst', f.pos, 1); boom(f, f.pos.x, f.pos.z, 4, 0.8); if (G.fx) G.fx.burst(_a.set(f.pos.x, f.pos.y + 2, f.pos.z), f.ar.hue || BLUE, 60, 9, 0.16); } }
  else if (pose === 'haul') {
    if (t < df.at - 0.4) { turn(2.6); a.go = clamp(d - 1.2, 0, 7.5); a.yaw0 = f.yaw; lane1(f, a, sat(t / (df.at - 0.5)), a.go + 2.4, df.r); } else if (!a.did && e.lanes) lane1(f, a, 1, a.go + 2.4, df.r);
    if (first) { unmark(f); a.nn = ++f.swingN; say('giant_drag', f.pos, 1); say('giant_slam', f.pos, 0.9); G.cam?.shake(0.6); }
    if (a.did && t < df.at + df.run + 0.05) {
      const v = a.go / df.run; f.vel.x = -Math.sin(f.yaw) * v; f.vel.z = -Math.cos(f.yaw) * v; if (t >= df.at + df.run) { f.vel.x = f.vel.z = 0; }
      const x = f.pos.x - Math.sin(f.yaw) * 1.4, z = f.pos.z - Math.cos(f.yaw) * 1.4; smash(f, x, z, 2.8);
      for (const o of targets(f)) { if (o.dead || o.zone !== f.zone || a.hits.has(o) || o.pos.y - f.pos.y > 1.7) continue; if (Math.hypot(o.pos.x - x, o.pos.z - z) > df.r + 0.35 + o.radius * 0.5) continue; const sx = Math.cos(f.yaw), sz = -Math.sin(f.yaw), sd = (o.pos.x - x) * sx + (o.pos.z - z) * sz >= 0 ? 1 : -1; if (land(f, o, HAUL, KNOCK, a.nn, x, z, sx * sd - Math.sin(f.yaw) * 0.5, sz * sd - Math.cos(f.yaw) * 0.5) !== 'dodge') a.hits.add(o); }
      if (G.fx) for (let i = 0; i < 3; i++) G.fx.dust(_a.set(x + (Math.random() - 0.5) * 4, f.pos.y, z + (Math.random() - 0.5) * 4), 3);
    }
    if (at(df.open)) say('giant_open', f.pos, 1); if (at(df.shut - 0.6)) say('giant_hum', f.pos, 0.8);
  }
  if (!alive) over1(f, a);
}
function over1(f, a) { unmark(f); dropWay(f); f.co.cur = null; f.act = null; f.mode = 'move'; const R = rng('gap:' + f.id + ':' + f.swingN + ':' + S.w.day); f.cool = R.range(f.k.gap[0], f.k.gap[1]) * (f.co.phase2 ? GIANT.quick : 1); if (a.def.pose === 'burst' || a.def.pose === 'rise') f.cool = 0.5; }
/* the fist comes out of the ground: whoever is on its arm or its back is thrown clear of it, to the side they stand on */
function shake(f) {
  const n = ++f.swingN;
  for (const o of targets(f)) { if (o.dead || o.zone !== f.zone || !(on(f, o, 0.4) || (o.pos.y - f.pos.y > 1.2 && f.dist0(o) < 4.5))) continue; const rx = Math.cos(f.yaw), rz = -Math.sin(f.yaw), sd = (o.pos.x - f.pos.x) * rx + (o.pos.z - f.pos.z) * rz >= 0 ? 1 : -1; land(f, o, SHAKE, { fling: 6.5, up: 4.5, lie: 0.5, rise: 0.8 }, n, f.pos.x, f.pos.z, rx * sd + Math.sin(f.yaw) * 0.35, rz * sd + Math.cos(f.yaw) * 0.35); }
}
/* the long arm goes round: where it lies now, and whom it has just passed over */
const sweepAt = (df, t) => lerp(df.from, df.to, smooth(df.at, df.end, t));
function sweepArm(f, a, t0, t) {
  const df = a.def, e = f.co, an = f.anim, sg = a.side, pn = an.pin[sg < 0 ? 'R' : 'L'], md = sg < 0 ? an.midR : an.midL, th = sweepAt(df, t), place = (r, y, out) => { const y0 = f.yaw - th * sg; return out.set(f.pos.x - Math.sin(y0) * r, f.pos.y + y, f.pos.z - Math.cos(y0) * r); };
  place(6.0, 0.62, pn.p); place(3.3, 0.95, md.p);
  if (t0 < df.at && t >= df.at) { say('giant_drag', f.pos, 1); a.nn = ++f.swingN; }
  if (t < df.at || t0 > df.end) return; const t1 = sweepAt(df, Math.max(t0, df.at));
  if (G.fx) for (let i = 0; i < 4; i++) { place(3.2 + Math.random() * 3.6, 0.1, _a); G.fx.dust(_a, 2); }
  for (const q of e.slabs.slice()) { const r = Math.hypot(q.x - f.pos.x, q.z - f.pos.z), y = -sg * angDelta(f.yaw, Math.atan2(-(q.x - f.pos.x), -(q.z - f.pos.z))); if (r < df.r1 + 0.8 && y > t1 - 0.1 && y <= th + 0.1) { a.stopped = a.stopped || []; a.stopped.push([r, y]); breakSlab(f, q); } }
  for (const o of targets(f)) {
    if (o.dead || o.zone !== f.zone || a.hits.has(o)) continue; const r = f.dist0(o), y = -sg * angDelta(f.yaw, f.yawTo0(o)), w = 0.45 / Math.max(r, 1);
    if (r < df.r0 || r > df.r1 + 0.2 || y < t1 - w || y > th + w || o.pos.y - f.pos.y > df.over) continue;
    /* one close behind a slab is not reached: the slab takes it, and is gone */
    if ((a.stopped || []).some(([, sy]) => { const g = y - sy; return g > -0.12 && g < 0.55; })) { a.hits.add(o); G.emit('dodged', o, f, SWEEP); continue; }
    const y0 = f.yaw - th * sg, kx = -Math.cos(y0) * -sg, kz = Math.sin(y0) * -sg; if (land(f, o, SWEEP, KNOCK, a.nn, f.pos.x, f.pos.z, kx - Math.sin(y0) * 0.4, kz - Math.cos(y0) * 0.4) !== 'dodge') a.hits.add(o);
  }
}
/* its lanes on the floor: lit first, then run */
function lanes(f, list, k) { shapes(); const e = f.co; if (!e.lanes) { const g = new THREE.Group(), mat = lightMat(softT); for (const [y, w, l, r0] of list) { const m = new THREE.Mesh(laneG, mat); m.rotation.y = y; m.scale.set(w * 2, 1, l); m.position.set(-Math.sin(y) * r0, 0.05, -Math.cos(y) * r0); g.add(m); } G.scene.add(g); e.lanes = { g, mat }; } e.lanes.g.visible = groundMarks(); e.lanes.g.position.set(f.pos.x, f.pos.y, f.pos.z); e.lanes.mat.color.setRGB(0.28 * k, 0.75 * k, 1.8 * k); }
function lane1(f, a, k, len, half) { lanes(f, [[0, half, 1, 0]], k * (0.8 + 0.2 * Math.sin(G.t * 18))); const m = f.co.lanes.g.children[0]; m.rotation.y = f.yaw; m.scale.set(half * 2, 1, len); }
function scatter(f, a, t0, t) {
  const e = f.co, df = a.def; if (t < df.back + 0.4) lanes(f, Array.from({ length: df.n }, (_, i) => [laneYaw(a, i), df.half, df.r - 1.2, 1.2]), t < df.at ? sat((t - 0.1) / 0.8) * (0.75 + 0.25 * Math.sin(G.t * 16)) : t < df.back - 0.9 ? 0.25 : 0.9 * (0.7 + 0.3 * Math.sin(G.t * 22))); else unmark(f);
  if (t0 < df.at && t >= df.at) { say('giant_burst', f.pos, 1); G.cam?.shake(0.45); a.n1 = ++f.swingN; a.n2 = ++f.swingN; a.h1 = new Set(); a.h2 = new Set(); }
  if (t0 < df.back - 0.9 && t >= df.back - 0.9) say('giant_gather', f.pos, 1);
  const run = (u0, u1, hit, n, out) => { for (const o of targets(f)) {
    if (o.dead || o.zone !== f.zone || hit.has(o) || o.pos.y - f.pos.y > 1.7) continue; const r = f.dist0(o), y = Math.atan2(-(o.pos.x - f.pos.x), -(o.pos.z - f.pos.z)), lo = Math.min(u0, u1) * df.r - 0.4, hi = Math.max(u0, u1) * df.r + 0.4; if (r < 1.5 || r > df.r + 0.6 || r < lo || r > hi) continue;
    let near = 9; for (let i = 0; i < df.n; i++) { const g = angDelta(laneYaw(a, i), y); if (Math.abs(g) < 1.5) near = Math.min(near, Math.abs(Math.sin(g)) * r); } if (near > df.half + o.radius * 0.4) continue;
    if (land(f, o, STONES, LIGHT, n, out ? f.pos.x : o.pos.x * 2 - f.pos.x, out ? f.pos.z : o.pos.z * 2 - f.pos.z) !== 'dodge') hit.add(o);
  } };
  if (t >= df.at && t0 < df.at + df.out) run(sat((t0 - df.at) / df.out), sat((t - df.at) / df.out), a.h1, a.n1, true);
  if (t >= df.back && t0 < df.home) run(1 - sat((t0 - df.back) / (df.home - df.back)), 1 - sat((t - df.back) / (df.home - df.back)), a.h2, a.n2, false);
}
COLOSSUS.think = mind;

// ---- what the shared files ask of a thing this big. Each is a function on the foe, and is asked for only where it is there
/* its light, if a point is in it (`pad` wide); else an open knee; else its stone. What was touched is what its armour is */
function touch(f, x, y, z, pad) {
  const e = f.co, an = f.anim;
  if (bared(f)) { const c = an.core; if ((c.x - x) ** 2 + (c.y - y) ** 2 * 0.6 + (c.z - z) ** 2 < (GIANT.orb + pad) ** 2) return 'light'; }
  for (const s of f.rig.stones) { if (s.chip) continue; const r = Math.min(s.r * 0.82, 0.8) + pad, dy = Math.abs(s.pos.y - y); if (dy > r) continue; const dx = s.pos.x - x, dz = s.pos.z - z; if (dx * dx + dz * dz + dy * dy < r * r) { e.at = s; return an.bare > 0.3 && s.part === (f.act && f.act.side < 0 ? 'legL' : 'legR') && s.pos.y > f.pos.y + 0.7 ? 'knee' : 'stone'; } }
  return null;
}
export function attachColossus(f, T, o) {
  f.co = fresh(); f.ar = (o && o.arena) || OPEN; f.rig = buildGiant(f.ar.hue); if (f.ar.black) f.rig.mesh.castShadow = false; f.anim = new GiantAnim(f.rig, f, T); f.heavies = false; f.aimAt = null; f.noPush = true; if (o && o.late) { f.hp = Math.round(f.hpMax * GIANT.half); f.co.late = true; }
  /* nothing done to it takes from it a blow it has begun (a flash that blinds, a step out of its sight: game/schools.js):
     it may be held where it is, and then it goes through with it. Only its own mind, or its end, lets a blow go */
  let now = f.act || null; Object.defineProperty(f, 'act', { get: () => now, set(a) { if (a || !f.co.cur || f.dead) now = a; }, configurable: true });
  f.onStagger = () => { f.post = 0; };   /* it is brought down by its knees, and by nothing else */
  /* its own middle, whatever it is marked by */
  f.dist0 = (q) => Math.hypot(q.pos.x - f.pos.x, q.pos.z - f.pos.z); f.yawTo0 = (q) => yawTo(f.pos.x, f.pos.z, q.pos.x, q.pos.z);
  Object.defineProperty(f, 'armor', { get: () => { /* what was touched counts for the blow that touched it, that instant. One that asked for no part (a blast, ground that heaves) finds the light only where it hangs low before it */ const c = f.co, q = c.partT === G.t ? c.part : bared(f) && f.anim.how === 'out' ? 'light' : 'stone'; c.part = q; return q === 'light' ? 0 : q === 'knee' ? GIANT.knee : GIANT.stone; }, set() {}, configurable: true });
  f.centre = (out) => (bared(f) ? out.copy(f.anim.core) : f.anim.bare > 0.4 ? out.copy(f.rig.by['knee' + (f.act && f.act.side < 0 ? 'L' : 'R')].pos) : out.setFromMatrixPosition(f.anim.F.m.chest));
  /* a point, and a blade: whether they touch it, and what (game/shots.js, fx/fx.js, game/play.js; game/combat.js). A blade
     swung with the light in its reach goes for the light, whatever stone it goes by on the way */
  f.grazed = (p) => { f.co.part = 'stone'; f.co.partT = G.t; f.co.hx = p.x; f.co.hy = p.y; f.co.hz = p.z; };
  f.within = (x, y, z, pad = 0) => { const p = touch(f, x, y, z, pad); if (p) { f.co.part = p; f.co.partT = G.t; f.co.hx = x; f.co.hy = y; f.co.hz = z; } return !!p; };
  f.swept = (att, b0, t0, b1, t1, out) => {
    let best = null; const c = f.anim.core, lit = bared(f) && Math.hypot(c.x - att.pos.x, c.z - att.pos.z) < 2.6 && Math.abs(c.y - att.pos.y - 1.1) < 1.7;
    for (let s = 1; s <= 3; s++) for (let k = 0; k <= 6; k++) { const u = s / 3, w = k / 6; _a.lerpVectors(b0, b1, u); _b.lerpVectors(t0, t1, u); _a.lerp(_b, w); const p = touch(f, _a.x, _a.y, _a.z, lit ? 0.32 : 0.14); if (!p || (lit && p !== 'light')) continue; if (!best || p === 'light' || (p === 'knee' && best === 'stone')) { best = p; out.copy(_a); } if (p === 'light') { s = 9; break; } }
    if (best) { f.co.part = best; f.co.partT = G.t; f.co.hx = out.x; f.co.hy = out.y; f.co.hz = out.z; } return !!best;
  };
  /* a body is kept out of its stones as they stand, a little at a time, and not at all while it is on the arm */
  f.shove = (p) => {
    if (!f.co.awake && f.act === null && f.ai !== 'fight') { const dx = p.pos.x - f.pos.x, dz = p.pos.z - f.pos.z, l = Math.hypot(dx, dz) || 1; if (l < 2.4) { p.pos.x += dx / l * Math.min(0.2, 2.4 - l); p.pos.z += dz / l * Math.min(0.2, 2.4 - l); } return; }
    if (on(f, p, 0.35)) return; let px = 0, pz = 0;
    for (const s of f.rig.stones) { if (s.chip || s.part === 'crumb') continue; const r = Math.min(s.r * 0.75, 0.72), hy = Math.min(s.hy, r * 1.2); if (s.pos.y + hy * 0.8 < p.pos.y + 0.25 || s.pos.y - hy > p.pos.y + p.height) continue; const dx = p.pos.x + px - s.pos.x, dz = p.pos.z + pz - s.pos.z, l = Math.hypot(dx, dz), w = r + p.radius - l; if (w <= 0) continue; const m = Math.min(w, 0.3); if (l > 1e-3) { px += dx / l * m; pz += dz / l * m; } else px += m; }
    const l = Math.hypot(px, pz); if (l > 0) { const k = Math.min(l, 0.3) / l; p.pos.x += px * k; p.pos.z += pz * k; }
  };
  /* the view of one who has it marked: drawn back and tipped up until it is all in the picture; over the shoulder and
     looking down once they are up on it; and turned by its middle, so that it does not swing as they pass under */
  f.eye = (cam, p, dt) => {
    const up = p.pos.y - f.pos.y > 1.3 || on(f, p), lit = bared(f), at = lit && (up || f.anim.how === 'out') ? f.anim.core : f.pos, dx = at.x - p.pos.x, dz = at.z - p.pos.z, d = Math.hypot(dx, dz);
    if (d > 1) cam.yaw = dampAngle(cam.yaw, Math.atan2(-dx, -dz), (up ? 3.5 : 4.5) * sat((d - 1) / 2.5), dt);
    const low = lit && f.anim.how === 'out', tall = f.co.phase2 ? 5.4 : 7.8, want = up ? 0.42 : low ? 0.1 : clamp(0.16 - Math.atan2(tall - 1.5, d + 6) * 0.42, -0.14, 0.12); cam.pitch = damp(cam.pitch, want, 2.6, dt); cam.eyeFar = damp(cam.eyeFar || 0, up ? 1.6 : low ? 1.4 : 3.2, 2.5, dt);
  };
  /* struck: stone does not flinch, and never leaves off what it is doing. Its light does, and an open knee gives */
  const hurt = f.onHurt.bind(f); f.onHurt = (from, def, kx, kz) => {
    const a = f.act, m = f.mode, vx = f.vel.x, vz = f.vel.z, e = f.co; hurt(from, def, kx, kz); f.act = a; f.mode = m === 'dead' ? m : 'move'; f.vel.x = vx; f.vel.z = vz; f.post = 0; f.rig.mesh.material.userData.hit.value.set(e.hx, e.hy, e.hz);
    if (e.part === 'light') { say('giant_light', f.anim.core, 1); f.anim.crackT = 1; G.fx?.burst(f.anim.core, f.ar.hue || BLUE, 16, 4, 0.1); }
    else if (e.part === 'knee' && a) { const i = a.side < 0 ? 1 : 0; e.knee[i] += def.big ? 1.6 : 1; f.anim.crackT = 1; say('giant_crack', f.rig.by.kneeR.pos, 1); G.fx?.burst(_a.set(e.hx, e.hy, e.hz), f.ar.hue || BLUE, 12, 4, 0.1);
      if (e.knee[i] >= e.need) { e.knee[0] = e.knee[1] = 0; e.need += GIANT.more; unmark(f); begin(f, 'kneel'); say('giant_drag', f.pos, 1); } }
  };
  const die = f.onDie.bind(f); f.onDie = (from, kx, kz) => { clearAll(f); die(from, kx, kz); G.cam?.shake(0.8); };
  const reset = f.reset.bind(f); f.reset = () => { calm(f); reset(); if (o && o.late) f.hp = Math.round(f.hpMax * GIANT.half); };
  const dispose = f.dispose.bind(f); f.dispose = () => { clearAll(f); f.anim.dispose(); dispose(); if (f.ar === OPEN) dropArena(); };
}
