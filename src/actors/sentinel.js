/* global THREE */
// The Clearing Light (a draft name): what Light's gate makes to keep itself (Session 3399; Michael, 23 Dec 2026: "More
// unique enemies, akin in difficulty and challenge to the Warden ... interesting attack patterns"). A Solas gate is
// where the dead are burned out of the world (docs/lore_canon.md, 9a), and the dead that walk its nave are the ones it
// did not clear. This is the thing that does the clearing: not a person and not a beast, a lamp the gate has put
// together out of what it had, which is light and the bones of those it burned. After OG-073's Solas row (the halo of
// rays behind the catastrophic form) and OG-088's gate-born (the Hollow's ring).
//
// The body: a seed of white-gold light in a cage of six ribs, hung two metres up; about it three rings that turn each
// on its own axis: a halo a metre across made of a spine bent into a circle, its processes standing out as rays; a band
// of old bronze; and a small ring of bone whose teeth all point in at the light. Under it hangs a tail of vertebrae
// that ends in a needle. It has no face, and the rings are how it speaks: each blow has a shape of them.
//
// The fight is about where you stand and when (the session's brief). It keeps eleven to fifteen metres off and
//   - throws a slow bright BOLT: the rings close into one eye turned on you for a second. Step aside, or guard it.
//   - writes a BRAND on the floor under you, a ring or a line: the halo lies flat and the needle points down. The
//     mark fills for a second and then burns whoever stands in it. No guard stops it: move, or roll through.
//   - BLINKS when you close: the rings fold in on the light for half a second, a thread of light runs to where it
//     will stand, and it is there, spent for a second with its rings slack. Run it down.
//   - answers one who has closed while the blink is spent with a FLARE: the rings stack level and spin up, a ring
//     fills on the floor round it, and it burns. Step out and come back: it is slack for longer after.
//   - answers one who stands still with a BEAM: the rings draw out into a barrel, a thread shows where the sweep
//     begins, and it comes across you. Guard it, roll through it, or be elsewhere. It is the longest opening after.
// Under half its health the bolt is three and it blinks twice.
// Every number a first guess. It is made only where the jump-in `sentinel` sets its flag (actors/foes.js).
import { G, say } from '../game/ctx.js';
import { Builder, makeSkeleton, bodyMaterial } from './rig.js';
import { strike, targets } from '../game/combat.js';
import { Shots } from '../game/shots.js';
import { Zones } from '../world/collide.js';
import { steepAt } from './actor.js';
import { waterAt } from '../world/land.js';
import { clamp, damp, dampAngle, angDelta, smooth, sat, rng, TAU } from '../core/util.js';
import { S } from '../game/state.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, E3 = THREE.Euler;
const _a = new V3(), _b = new V3(), _c = new V3(), _q = new Q4(), _q2 = new Q4(), _e = new E3(0, 0, 0, 'YXZ');
const CORE = 1.85, SIZE = 1.25, HANG = CORE * SIZE; /* how high the light hangs in the body as it is built; how much larger it is drawn; and so how high over the floor */
const LIGHT = [2.9, 2.3, 1.05], PALE = [3.2, 3.0, 2.3];

/* its row in KINDS (actors/foes.js). Two thirds of the keeper's health and none of its mail; it is hard to come at
   instead. `sight` is short of the jump-in's twenty metres, so that it is looked at before it wakes */
export const KIND = { hp: 320, power: 14, posture: 140, armor: 0, radius: 0.7, height: 3.6, mass: 3, walk: 1.2, run: 3.2, fight: 2.6, turn: 5, sight: 17, leash: 44, keep: 12, gap: [0.6, 1.1], moves: [], staggerDur: 2.4, idle: 'stand', voice: 'sn_wake', dies: 'sn_die', bloodless: true, metal: true, name: 'The Clearing Light', unique: true, loot: [['ember', 1, 2]], gold: [0, 0], think: null };

/* where it stands and when it does what. `ring` to `far`: where it likes its mark; inside `shy` it gives ground.
   `arena`: how far from its post it will go by any means. `close`: a mark this near is blinked away from; `press`:
   or one that has struck it this many times by hand since it last blinked, an arrow or a dart counting `pressFar` of a blow. `still`: a mark that has kept within
   `stillR` metres of one place this long is swept (`stillK` of it under half health). The four clocks are how long
   each thing is spent after it is used; `slack` is how long it hangs open after each */
export const SEN = {
  ring: 11, far: 15.5, shy: 8.5, back: 2.8, side: 1.1, arena: 16, close: 4.6, press: 2, pressFar: 0.34, still: 2.4, stillR: 3, stillK: 0.8,
  blinkCd: 4.8, novaCd: 4.5, beamCd: 8, brandCd: 4.2,
  slack: { blink: 0.9, nova: 1.3, beam: 1.5 }, hop: [9, 13], hopLeast: 6.5, again: 0.35, half: 0.5, quick: 0.75,
};
/* the blows. A bolt is a shot (game/shots.js): it flies straight at `speed`, aimed `lead` of the way to where a mark
   that keeps its pace will be, and a guard, a turn or a roll answers it. Under half health three leave together,
   `spread` apart. What the floor does is not guarded (`unblockable`), only left or rolled through. The beam is
   guarded at a heavy blow's price and turned like an arrow: the one who turns it gains nothing but the miss */
const BOLT = { dmg: 1.0, post: 1.0, speed: 14, lead: 0.45, spread: 0.27, dart: true, heavy: true, shot: true, fall: 0, color: LIGHT, stop: 0.05 };
const BURN = { dmg: 1.3, post: 1.6, big: true, unblockable: true, parry: false, stop: 0.08 };
const SEAR = { dmg: 1.2, post: 1.6, big: true, unblockable: true, parry: false, stop: 0.08 };
const RAY = { dmg: 1.5, post: 2.0, big: true, shot: true, stop: 0.1 };
/* the moves: none has a blade (`noHit`), each does its one thing at `at`. The blink and the two big ones are not
   stopped by an ordinary blow (`armor`); a bolt or a brand is, which is what reaching it is worth. `fuse`: how long
   a mark on the floor fills before it burns. The beam is told for `at` seconds and crosses `arc` radians either side
   of where the mark stood, in the time from `at` to `end` */
export const MOVES = {
  bolt: { name: 'sn_bolt', pose: 'bolt', dur: 1.35, at: 0.9, noHit: true },
  brand: { name: 'sn_brand', pose: 'brand', dur: 1.15, at: 0.55, noHit: true, fuse: 1.15, r: 3.2, half: 1.15, past: 7 },
  blink: { name: 'sn_blink', pose: 'blink', dur: 0.62, at: 0.55, noHit: true, armor: true },
  nova: { name: 'sn_nova', pose: 'nova', dur: 1.75, at: 1.1, noHit: true, armor: true, r: 4.8 },
  beam: { name: 'sn_beam', pose: 'beam', dur: 2.85, at: 1.0, end: 2.5, noHit: true, armor: true, arc: 0.9, len: 26 },
};

// ---- the body
const BONES = [['core', null, 0, CORE, 0], ['halo', 'core', 0, CORE, 0], ['mid', 'core', 0, CORE, 0], ['inner', 'core', 0, CORE, 0], ['cage', 'core', 0, CORE, 0],
  ['tail', 'core', 0, CORE - 0.5, 0], ['tail2', 'tail', 0, CORE - 0.83, 0], ['tail3', 'tail2', 0, CORE - 1.16, 0]];
/* a ring in the plane across z, about the light: R its radius, r its section's, `deep` how much deeper than thick */
function loop(B, R, r, n, m, col, w, deep = 1) {
  const base = B.pos.length / 3;
  for (let i = 0; i < n; i++) { const a = i / n * TAU, ca = Math.cos(a), sa = Math.sin(a); for (let k = 0; k < m; k++) { const b = k / m * TAU, rr = R + Math.cos(b) * r; B.vert(ca * rr, CORE + sa * rr, Math.sin(b) * r * deep, typeof col === 'function' ? col(i) : col, w); } }
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const i1 = (i + 1) % n, k1 = (k + 1) % m, A = base + i * m + k, Bq = base + i1 * m + k, C = base + i * m + k1, D = base + i1 * m + k1; B.ind.push(A, Bq, C, Bq, D, C); }
}
/* what is built next is built lying out along +x from the light, and turned by `a` about z */
const turned = (a) => { const c = Math.cos(a), s = Math.sin(a); return (x, y, z) => [x * c - y * s, CORE + x * s + y * c, z]; };
export function buildSentinel() {
  const B = new Builder(BONES), bone = 0xd2c8ac, joint = 0x8d8266, pale = 0xece5cf, bronze = 0x6f5a2c, dark = 0x2e2613, gold = 0xc39b47;
  const U = [0, 1, 0], V = [0, 0, 1];
  /* the halo: a spine bent into a ring, a knuckle of bone every fifteen degrees, and a ray out of every second one,
     long and short by turns, each tipped in gold */
  loop(B, 1.02, 0.036, 48, 6, bone, ['halo', 1]);
  for (let i = 0; i < 24; i++) {
    B.xf = turned(i / 24 * TAU);
    B.ellipsoid([1.02, 0, 0], [0.062, 0.078, 0.066], i % 2 ? joint : bone, ['halo', 1], { ws: 6, hs: 4 });
    if (i % 2 === 0) { const L = i % 4 ? 0.22 : 0.52; B.tube([{ p: [1.06, 0, 0], ru: 0.036, rv: 0.03, w: ['halo', 1], c: bone }, { p: [1.06 + L * 0.5, 0, 0], ru: 0.02, rv: 0.017, w: ['halo', 1], c: pale }, { p: [1.06 + L, 0, 0], ru: 0.003, rv: 0.003, w: ['halo', 1], c: gold }], { u: U, v: V, seg: 5 }); }
    else B.box([0.955, 0, 0], [0.03, 0.02, 0.014], pale, ['halo', 1]);
  }
  /* the band: old bronze, deeper than it is thick, with a mark cut in it every so often */
  B.xf = null; loop(B, 0.78, 0.022, 40, 6, (i) => (i % 5 === 0 ? dark : bronze), ['mid', 1], 3.2);
  for (let i = 0; i < 16; i++) { B.xf = turned((i + 0.5) / 16 * TAU); B.box([0.805, 0, 0], [0.012, 0.022, 0.078], gold, ['mid', 1]); }
  /* the small ring, and its teeth: eighteen, long and short, all pointing in at the light */
  B.xf = null; loop(B, 0.54, 0.03, 32, 6, bone, ['inner', 1]);
  for (let i = 0; i < 18; i++) { B.xf = turned(i / 18 * TAU); const L = i % 3 ? 0.1 : 0.17; B.tube([{ p: [0.53, 0, 0], ru: 0.026, rv: 0.022, w: ['inner', 1], c: joint }, { p: [0.53 - L * 0.5, 0, 0], ru: 0.017, rv: 0.014, w: ['inner', 1], c: pale }, { p: [0.53 - L, 0, 0], ru: 0.002, rv: 0.002, w: ['inner', 1], c: pale }], { u: U, v: V, seg: 5 }); }
  B.xf = null;
  /* the cage: six ribs from a boss over the light to a boss under it, and a finial */
  for (let k = 0; k < 6; k++) {
    const ph = k / 6 * TAU, c = Math.cos(ph), s = Math.sin(ph), rib = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8, rad = 0.03 + 0.29 * Math.sin(Math.PI * t) ** 0.75; rib.push({ p: [c * rad, CORE + 0.43 * Math.cos(Math.PI * t), s * rad], ru: 0.019 + 0.008 * Math.sin(Math.PI * t), rv: 0.019 + 0.008 * Math.sin(Math.PI * t), w: ['cage', 1], c: i % 2 ? bone : joint }); }
    B.tube(rib, { u: [1, 0, 0], v: [0, 0, 1], seg: 5 });
  }
  B.ellipsoid([0, CORE + 0.44, 0], [0.085, 0.06, 0.085], joint, ['cage', 1], { ws: 8, hs: 4 }); B.ellipsoid([0, CORE - 0.44, 0], [0.095, 0.075, 0.095], joint, ['cage', 1], { ws: 8, hs: 4 });
  B.tube([{ p: [0, CORE + 0.46, 0], ru: 0.035, rv: 0.035, w: ['cage', 1], c: bone }, { p: [0, CORE + 0.62, 0], ru: 0.018, rv: 0.018, w: ['cage', 1], c: pale }, { p: [0, CORE + 0.8, 0], ru: 0.002, rv: 0.002, w: ['cage', 1], c: gold }], { u: [1, 0, 0], v: [0, 0, 1], seg: 5 });
  /* the tail: nine vertebrae on a cord, smaller as they go down, and a gold needle the length of a forearm */
  const tw = (y) => (y > CORE - 0.72 ? ['tail', 1] : y > CORE - 1.05 ? ['tail2', 1] : ['tail3', 1]);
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
   turned (about x, then y), and its size. At rest they tumble, each on its own axis (`free`) */
const RINGS = ['halo', 'mid', 'inner'];
const POSE = {
  bolt: [[0, 0, -0.1, 0, 0, 1], [0, 0, -0.14, 0, 0, 1], [0, 0, -0.18, 0, 0, 1]],
  brand: [[0, 0.5, 0, 1.5708, 0, 1.05], [0, 0.18, 0, 1.5708, 0, 0.9], [0, -0.34, 0, 1.5708, 0, 0.8]],
  blink: [[0, 0, 0, 0, 0, 0.3], [0, 0, 0, 1.5708, 0, 0.34], [0, 0, 0, 0, 1.5708, 0.4]],
  nova: [[0, -0.95, 0, 1.5708, 0, 1.12], [0, -0.3, 0, 1.5708, 0, 1.1], [0, 0.4, 0, 1.5708, 0, 1.15]],
  beam: [[0, 0, -0.3, 0, 0, 0.92], [0, 0, -0.95, 0, 0, 0.96], [0, 0, -1.55, 0, 0, 1.02]],
  stagger: [[0.12, -0.5, 0.1, 1.1, 0.4, 1], [-0.1, -0.2, 0, 0.5, 1.2, 1], [0.05, -0.1, 0.12, 1.3, -0.5, 1]],
  slack: [[0, -0.16, 0, 0.5, 0.25, 1], [0, -0.08, 0, 1.0, 0.9, 1], [0, 0, 0, 1.25, -0.4, 1]],
};
const LIE = [[-0.55, 0.3, 0.35], [0.5, -0.35, -0.2], [0.1, 0.55, 0.9]]; /* where each ring comes to lie when it has fallen, and how turned */

export class SentinelAnim {
  constructor(rig, f, r = Math.random) {
    shapes();
    this.rig = rig; this.b = rig.bones; this.root = rig.root; this.f = f; this.t = r() * 9; this.bob = r() * TAU;
    this.spin = [r() * TAU, r() * TAU, r() * TAU]; this.rate = 1; this.k = 1; this.kv = 0; this.lean = { x: 0, z: 0 }; this.fl = { x: 0, z: 0, vx: 0, vz: 0, w: 0 }; this.dip = 0; this.rise = 0; this.size = 1; this.fell = [0, 0, 0];
    this.q = RINGS.map(() => new Q4()); this.p = RINGS.map(() => new V3()); this.s = [1, 1, 1];
    /* the light itself: a seed, and a soft round of it that faces whoever looks */
    this.seed = new THREE.Mesh(seedGeo, lit(PALE, 1.4)); this.seed.scale.set(0.13, 0.19, 0.13); this.b.core.add(this.seed);
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.glow.material.color.setRGB(LIGHT[0], LIGHT[1], LIGHT[2]); this.glow.scale.setScalar(1.5); this.b.core.add(this.glow);
    /* the beam: a rod of light and a wider, fainter one about it; and the thread that tells it */
    this.beam = new THREE.Group(); this.rod = new THREE.Mesh(rodGeo, lit(PALE, 2)); this.sheath = new THREE.Mesh(rodGeo, lit(LIGHT, 0.16)); this.beam.add(this.rod, this.sheath); this.beam.visible = false; this.beam.rotation.order = 'YXZ'; G.scene.add(this.beam);
    rig.mesh.material.userData.glow.value.setRGB(0.05, 0.036, 0.014);
    /* and it lights the floor it hangs over, as a fire does (game/play.js reads `G.fx.fires`) */
    this.lamp = { x: f.pos.x, y: f.pos.y + HANG, z: f.pos.z, r: 0.75, ring: true, color: [1.0, 0.86, 0.58], zone: f.zone };
  }
  flinch(dx, dz, k = 1) { this.fl.vx += dx * 3.2 * k; this.fl.vz += dz * 3.2 * k; this.fl.w = Math.min(1.5, this.fl.w + 0.5 * k); }
  head(out) { return out.setFromMatrixPosition(this.b.core.matrixWorld); }
  hand(side, out) { return this.head(out); }
  /* shown or not: the light, and the lamp it is to the floor */
  show(on) { const F = G.fx && G.fx.fires; if (!F) return; const i = F.indexOf(this.lamp); if (on && i < 0) F.push(this.lamp); else if (!on && i >= 0) F.splice(i, 1); }
  dispose() { this.show(false); this.beam.parent?.remove(this.beam); this.rod.material.dispose(); this.sheath.material.dispose(); this.seed.material.dispose(); this.glow.material.dispose(); }
  update(dt, s) {
    const b = this.b, f = this.f, sn = f.sn, A = s.action, pose = A ? A.def.pose : null; this.t += dt;
    const dead = s.mode === 'dead', stag = s.mode === 'stagger', slack = !dead && !stag && !A && G.t < sn.slackT, half = sn.phase2;
    /* how fast the rings turn, how bright the light is, how high it hangs */
    let rate = s.alert ? (half ? 3.4 : 2.2) : 1, bright = s.alert ? 1 : 0.7, hover = 0, size = 1, key = null, u = 0;
    if (dead) { rate = 0; bright = 0; key = 'slack'; u = 1; }
    else if (stag) { rate = 0.25; bright = 0.22 + 0.08 * Math.sin(this.t * 23); hover = -0.75; key = 'stagger'; u = 1; }
    else if (pose === 'bolt') { const d = A.def, w = smooth(0, d.at * 0.75, A.t), rec = smooth(d.at, d.at + 0.06, A.t) * (1 - smooth(d.at + 0.1, d.dur, A.t)); key = 'bolt'; u = w * (1 - smooth(d.at + 0.15, d.dur, A.t)); rate = 0.3; bright = 1 + 1.6 * w * w * (1 - smooth(d.at, d.at + 0.12, A.t)); this.rec = rec; }
    else if (pose === 'brand') { const d = A.def, w = smooth(0, d.at * 0.8, A.t); key = 'brand'; u = w * (1 - smooth(d.at + 0.3, d.dur, A.t)); rate = 0.5; hover = -0.42 * u; bright = 1 + 0.5 * w; }
    else if (pose === 'blink') { const d = A.def; key = 'blink'; u = smooth(0, d.at * 0.8, A.t); rate = 2 + 14 * u; bright = 1 + 2.2 * u; size = 1 - 0.25 * u; }
    else if (pose === 'nova') { const d = A.def, w = smooth(0, 0.4, A.t), out = smooth(d.at + 0.1, d.dur, A.t); key = 'nova'; u = w * (1 - out); rate = 1 + 9 * sat(A.t / d.at) * (1 - out); hover = 0.42 * u; bright = 1 + 1.7 * sat(A.t / d.at) ** 2 * (1 - smooth(d.at, d.at + 0.25, A.t)); }
    else if (pose === 'beam') { const d = A.def, w = smooth(0, 0.5, A.t), out = smooth(d.end, d.dur, A.t); key = 'beam'; u = w * (1 - out); rate = 0.4 + 5 * smooth(d.at - 0.2, d.at, A.t) * (1 - out); bright = 1 + 1.4 * sat(A.t / d.at) * (1 - out); }
    else if (slack) { key = 'slack'; u = smooth(0, 0.3, sn.slackT - G.t); rate = 0.3; bright = 0.45; hover = -0.22 * u; }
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
    const bob = dead ? 0 : Math.sin(this.t * 1.3 + this.bob) * 0.07 * (stag ? 0.3 : 1);
    this.root.position.set(s.x + fl.x * 0.12, s.y, s.z + fl.z * 0.12); this.root.rotation.set(0, s.yaw, 0);
    /* dead: the light goes out, and what it held up comes down, the cage first and each ring after it */
    let coreY = CORE + this.dip + bob;
    if (dead) { const tt = Math.max(0, s.u - 0.35); coreY = Math.max(0.36, CORE + this.dip - 6 * tt * tt); this.kv = Math.max(0, 1.6 * (1 - s.u / 0.5)) * (0.6 + 0.4 * Math.sin(s.u * 60)); }
    b.core.position.set(0, coreY, 0); b.core.rotation.set(this.lean.x + (dead ? 0.5 * sat(s.u - 0.6) : 0), 0, this.lean.z);
    b.cage.rotation.y = this.spin[1] * 0.2;
    /* the rings: from their tumble toward the shape of what it is doing */
    const P = key ? POSE[key] : null, wob = fl.w * 0.25;
    for (let i = 0; i < 3; i++) {
      const bn = b[RINGS[i]], sp = this.spin[i];
      /* free: the halo upright and turning like a clock's face, the band on a tilted axis, the small ring end over end */
      if (i === 0) _e.set(Math.sin(this.t * 0.6) * 0.1, Math.sin(this.t * 0.43) * 0.14, sp); else if (i === 1) _e.set(1.05, sp, 0); else _e.set(sp, 0.5, sp * 0.3);
      _q.setFromEuler(_e);
      let px = 0, py = 0, pz = 0, sc = 1;
      if (P) { const o = P[i]; _e.set(o[3], o[4], sp * (key === 'stagger' || key === 'slack' ? 0.15 : 1)); _q2.setFromEuler(_e); _q.slerp(_q2, u); px = o[0] * u; py = o[1] * u; pz = o[2] * u; sc = 1 + (o[5] - 1) * u; }
      if (wob) { _e.set(Math.sin(this.t * 31 + i * 2) * wob, Math.cos(this.t * 27 + i) * wob, 0); _q2.setFromEuler(_e); _q.multiply(_q2); }
      if (pose === 'bolt') pz += (this.rec || 0) * 0.22;
      if (dead) {
        /* each falls from where it hung to the floor, and lies there flat */
        const L = LIE[i], tt = Math.max(0, s.u - 0.25 - i * 0.18), drop = Math.min(1, 3.2 * tt * tt), low = 0.05 + i * 0.045 - coreY;
        if (drop >= 1 && !this.fell[i]) { this.fell[i] = 1; say('block', _a.set(s.x, s.y, s.z), 0.35); }
        _e.set(1.5708 + (1 - drop) * 0.4, L[2], 0); _q2.setFromEuler(_e); _q.slerp(_q2, sat(drop * 1.3)); px = L[0] * drop; pz = L[1] * drop; py = low * drop; sc = 1;
      } else this.fell[i] = 0;
      this.q[i].slerp(_q, 1 - Math.exp(-(dead ? 30 : 11) * dt)); this.p[i].lerp(_a.set(px, py, pz), 1 - Math.exp(-(dead ? 30 : 9) * dt)); this.s[i] = damp(this.s[i], sc * this.size, 12, dt);
      bn.quaternion.copy(this.q[i]); bn.position.copy(this.p[i]); bn.scale.setScalar(this.s[i]);
    }
    /* the tail: it hangs, trails behind a move, points at the floor for a brand, and goes limp */
    const tx = clamp(lz * 0.09, -0.5, 0.5) + (stag ? 0.25 : 0) + (dead ? 1.2 * sat(s.u * 1.5) : 0), tz = clamp(-lx * 0.09, -0.5, 0.5), sway = Math.sin(this.t * 1.1) * 0.05;
    b.tail.rotation.set(damp(b.tail.rotation.x, tx + sway - this.lean.x, 5, dt), 0, damp(b.tail.rotation.z, tz - this.lean.z, 5, dt));
    b.tail2.rotation.set(b.tail.rotation.x * 0.7 + (pose === 'beam' ? 0.5 * u : 0), 0, b.tail.rotation.z * 0.7); b.tail3.rotation.set(b.tail2.rotation.x * 0.8, 0, b.tail2.rotation.z * 0.8);
    /* the light */
    const k = this.kv, col = half ? PALE : LIGHT;
    this.seed.material.color.setRGB(PALE[0] * 1.2 * k, PALE[1] * 1.2 * k, PALE[2] * 1.2 * k); this.seed.scale.set(0.13, 0.19, 0.13).multiplyScalar(0.8 + 0.25 * Math.min(k, 2));
    this.glow.material.color.setRGB(col[0] * 0.3 * k, col[1] * 0.3 * k, col[2] * 0.3 * k); this.glow.scale.setScalar(1.1 + 0.45 * Math.min(k, 2.6));
    this.rig.mesh.material.userData.glow.value.setRGB(0.05 * k, 0.036 * k, 0.014 * k);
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
  G.scene.add(g); f.sn.marks.push(m); say('sn_brand', g.position, 0.8);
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
    const m = M[i]; m.t += dt; m.g.visible = f.zone === G.zone;
    if (!m.done) {
      /* filling: the inside grows out to the edge, and the whole of it brightens and quickens */
      const u = sat(m.t / m.fuse), fl = 0.75 + 0.25 * Math.sin(m.t * (10 + 26 * u));
      if (m.line) m.fill.scale.set(m.half * 2 * u, 1, m.len); else m.fill.scale.setScalar(Math.max(0.001, m.r * u));
      m.fillM.color.setRGB(PALE[0] * (0.015 + 0.06 * u) * fl, PALE[1] * (0.015 + 0.06 * u) * fl, PALE[2] * (0.015 + 0.06 * u) * fl);
      m.edge.color.setRGB(LIGHT[0] * (0.45 + 0.8 * u), LIGHT[1] * (0.45 + 0.8 * u), LIGHT[2] * (0.45 + 0.8 * u));
      if (m.t >= m.fuse) {
        m.done = true; m.t = 0; if (m.line) m.fill.scale.set(m.half * 2, 1, m.len); else m.fill.scale.setScalar(m.r);
        say('sn_flare', m.g.position, m.nova ? 1 : 0.85); const near = G.player ? Math.hypot(G.player.pos.x - m.x, G.player.pos.z - m.z) : 99; if (near < 14) G.cam?.shake(0.3 * (1 - near / 14));
        /* the flare of one whose footing went while it gathered comes to nothing */
        if (!f.dead && !(m.nova && f.mode === 'stagger')) for (const o of targets(f)) { if (o.dead || o.zone !== f.zone || !inMark(m, o)) continue; strike(f, o, m.nova ? SEAR : BURN, { n: m.n, charge: 1 }, _a.set(o.pos.x, o.pos.y + 1, o.pos.z).clone(), m.line ? o.pos.x + Math.sin(m.yaw) : m.x, m.line ? o.pos.z + Math.cos(m.yaw) : m.z); }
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
      else if (mv === 'nova') { s.novaT = G.t + SEN.novaCd; layMark(f, { x: f.pos.x, z: f.pos.z, r: MOVES.nova.r, fuse: MOVES.nova.at, nova: true }); say('sn_gather', f.pos, 1); }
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
      if (a.line) { const yaw = f.yawTo(tg), len = d + df.past; layMark(f, { line: true, x: f.pos.x - Math.sin(yaw) * 1.2, z: f.pos.z - Math.cos(yaw) * 1.2, yaw, len: len - 1.2, half: df.half, fuse: df.fuse }); }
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
    } else if (pose === 'nova') { s.slackT = G.t + SEN.slack.nova; f.cool = SEN.slack.nova; }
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
     darts a minute held it helpless otherwise). Reaching it is what is paid for */
  const hurt = f.onHurt.bind(f); f.onHurt = (from, def, kx, kz) => { const far = !!(def.shot || def.spell || def.word); f.sn.pressed += far && !def.big ? SEN.pressFar : 1; f.poise = far ? 1 : 0; hurt(from, def, kx, kz); f.poise = 0; };
  const die = f.onDie.bind(f); f.onDie = (from, kx, kz) => { clearMarks(f); die(from, kx, kz); };
  const reset = f.reset.bind(f); f.reset = () => { calm(f); reset(); };
  const dispose = f.dispose.bind(f); f.dispose = () => { clearMarks(f); f.anim.dispose(); dispose(); };
}
