/* global THREE */
// The Water-Horse (a plain draft name; Session 3592; Michael, 23 Dec 2026: "More unique enemies, akin in difficulty and
// challenge to the Warden ... fights with interesting attack patterns and challenging combat"). A creature of the Water
// gates (the canon's Uisce; docs/art/ OG-018's figure all of ice spikes, and OG-073): what a strained gate of water puts
// out to defend itself, a familiar shape built slightly wrong and lit only at the seams. Its shape is out of what the
// folk of a cold shore already tell each other, the thing in the water that is a horse until it is a man.
//
// All of the fight is here: its blows and its mind (`mind`, the kind's `think`), the pieces it breaks into, the ice it
// leaves on the floor, and the stone floor its jump-ins stand it on (`iceRow`). The body and its movement are
// actors/ice-body.js, what it sounds like actors/ice-sounds.js. actors/foes.js holds only its row and three lines.
//
// The one thing no other enemy does: IT BREAKS, AND WHAT BREAKS OFF IS THE FIGHT. Three pieces of it can be struck off,
// each by blows that land near it, and each is a blow it then no longer has:
//   the horse   its crest (five spines thrown), its third foreleg (a quick rake), its tail (a lash at one behind it)
//   the man     the slab on its left arm (a slow fall), the lance on its right (a long thrust), its tail (a low spin)
// With each piece gone it is quicker. The piece lies where it fell, in shards; and after a time it stands and sings, and
// the shards get up and come back to it, through whoever is between. A heap can be ground to nothing before that, with
// a blow or an arrow: then the piece is gone for good, and what it would have been in the second shape is gone too.
// At half its health it comes apart altogether: a light runs over the floor to somewhere else, all of the ice goes after
// it, and it gets up as the man.
// Its other blows cannot be broken off it. The horse charges, and leaves the floor it ran on ice, where feet slide; it
// rears and stamps. The man stamps, and drives his arm into the floor so that spikes come up under you, four times.
// Stood on by one who only swings, both draw themselves in and burst (actors/clearing.js).
// Nothing here reads your level; every roll that decides anything is off a seeded stream; nothing of it is saved; every
// number is a first guess.
import { G, say, groundMarks } from '../game/ctx.js';
import { buildIce, IceAnim, iceMaterial, iceUniforms, shardGeo, COLD } from './ice-body.js';
import './ice-sounds.js';
import { comesApart } from '../fx/unmake.js';
import { parking, clearingDue, cleared, pressed, answered, clearBlow } from './clearing.js';
import { strike, targets } from '../game/combat.js';
import { Shots } from '../game/shots.js';
import { Zones } from '../world/collide.js';
import { lambert } from '../render/shared.js';
import { heightAt } from '../world/land.js';
import { S } from '../game/state.js';
import { clamp, damp, dampAngle, angDelta, smooth, lerp, rng, TAU } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new V3(), _m = new THREE.Matrix4(), UP = new V3(0, 1, 0), _col = new THREE.Color();

/* its row in KINDS (actors/foes.js). Harder than the bear, shorter than the keeper */
export const ICE = { hp: 320, power: 14, posture: 150, armor: 0.22, poise: 1, radius: 0.85, height: 2.6, mass: 4, walk: 2.2, run: 4.6, fight: 2.6, turn: 2.7, sight: 17, leash: 60, keep: 3, gap: [0.7, 1.25], moves: [], staggerDur: 2.5, idle: 'stand', voice: 'ic_wake', dies: 'ic_die', bloodless: true, metal: true, tellAt: 'hand', name: 'Water-Horse', unique: true, loot: [['ember', 1, 3]], gold: [0, 0], think: null };

/* the fight's numbers. `arena`: how far from the middle of its floor it goes. `piece`: a piece's health, of the same
   blows its body is hurt by; `near`: how close to a piece a blow must land to wear it. `heap`: how many blows grind a
   heap (a heavy one counts two). `quick`: what each missing piece takes off its gaps. `callAt`: the soonest a heap is
   called, after it fell; `callCd`: between calls; `back`: how much of a piece comes home. `slick`: what ice leaves of
   your grip (the pace your pace changes at); `iceFor`: how long it lies; `most`: how many patches at once */
export const IC = { arena: 15.6, piece: 36, near: 1.25, heap: 2, heapR: 0.95, quick: 0.1, callAt: 4.5, callCd: 9, back: 0.6, half: 0.5, slick: 0.14, iceFor: 9, most: 9, gather: 3.7, chargeCd: 6.5, volleyCd: 4.5, spinesCd: 8, thrustCd: 3, farR: 6, far: 0.6 };
export const PARKED = { within: 2.2, swung: 1.6, secs: 1.4, cools: 0.5, again: 5, rare: 14, chance: 0.12, knocks: 2, knock: 1.3, keeps: 0.4, earned: 2, missed: 2.2, steady: 5, trade: 1.4 };
const FLING = { fling: 6, up: 4.2, lie: 0.9, rise: 1.25 };

/* what each blow does where it lands */
const CHARGE = { name: 'ic_charge', dmg: 1.45, post: 2.4, big: true, heavy: true, parry: false, stop: 0.12 };
const STAMP = { name: 'ic_stamp', dmg: 1.55, post: 2.4, big: true, heavy: true, parry: false, stop: 0.12 };
const SPINE = { name: 'ic_spine', dmg: 0.6, post: 0.7, parry: false, stop: 0.04 };
const RAKE = { name: 'ic_rake', dmg: 0.95, post: 1.1, stop: 0.07 };
const LASH = { name: 'ic_lash', dmg: 0.8, post: 1.0, stop: 0.06 };
const THRUST = { name: 'ic_thrust', dmg: 1.3, post: 1.6, big: true, stop: 0.1 };
const FALL = { name: 'ic_fall', dmg: 1.75, post: 2.8, big: true, heavy: true, parry: false, stop: 0.14 };
const SPIN = { name: 'ic_spin', dmg: 0.95, post: 1.2, parry: false, stop: 0.07 };
const HOOF = { name: 'ic_hoof', dmg: 1.1, post: 1.6, big: true, parry: false, stop: 0.08 };
const SPIKE = { name: 'ic_spike', dmg: 0.85, post: 1.2, big: true, unblockable: true, parry: false, stop: 0.08 };
const HOME = { name: 'ic_home', dmg: 0.8, post: 1.0, parry: false, stop: 0.06 };
const BURST = { name: 'ic_burst', dmg: 1.15, post: 2.0, big: true, unblockable: true, parry: false, stop: 0.1 };
/* the moves: none has a blade (`noHit`), each does its thing at `at`, and `hit` tells one who measures when that is.
   `at_`: the piece it is told at and needs. `slip`: getting nobody with it does not leave it open */
const M = (o) => ({ noHit: true, armor: true, hit: [o.at, o.at + 0.1], ...o });
export const MOVES = {
  charge: M({ name: 'charge', pose: 'charge', dur: 3.1, at: 0.95, hit: [0.95, 1.2], land: 1.95, lunge: [0.95, 1.95, 15], heavy: true, past: 4.5, wide: 0.45, min: 5, max: 26 }),
  wheel: M({ name: 'wheel', pose: 'wheel', dur: 1.7, at: 0.1, hit: null, slip: true, pace: 8.5, clear: 9.5 }),
  stamp: M({ name: 'stamp', pose: 'stamp', dur: 2.3, at: 1.0, heavy: true, ahead: 1.25, r: 1.75, ice: 2.7, reach: 2.1 }),
  volley: M({ name: 'volley', pose: 'volley', dur: 1.8, at: 0.9, at_: 0, slip: true, speed: 17, n: 5, fan: 0.13, min: 4, max: 24 }),
  rake: M({ name: 'rake', pose: 'rake', dur: 1.45, at: 0.62, at_: 1, r: 2.5, arc: 1.15 }),
  lash: M({ name: 'lash', pose: 'lash', dur: 1.45, at: 0.62, at_: 2, r: 2.5, arc: 1.25, low: 0.35 }),
  thrust: M({ name: 'thrust', pose: 'thrust', dur: 2.0, at: 0.85, at_: 1, lunge: [0.76, 0.92, 2.4], len: 2.7, wide: 0.34, max: 4.6 }),
  fall: M({ name: 'fall', pose: 'fall', dur: 2.9, at: 1.15, at_: 0, heavy: true, stuck: 2.2, ahead: 1.9, r: 1.5, ice: 2.6, reach: 2.4 }),
  spin: M({ name: 'spin', pose: 'spin', dur: 1.75, at: 0.75, at_: 2, r: 2.3, low: 0.35 }),
  mstamp: M({ name: 'mstamp', pose: 'mstamp', dur: 1.65, at: 0.8, ahead: 0.8, r: 1.5, ice: 1.7, reach: 1.7 }),
  spines: M({ name: 'spines', pose: 'spines', dur: 3.0, at: 0.5, slip: true, n: 4, first: 0.5, every: 0.42, rise: 0.75, r: 1.0, max: 24 }),
  burst: M({ name: 'burst', pose: 'burst', dur: 2.2, at: 1.0, land: 1.0, slip: true, heavy: true, r: 3.0 }),
  call: M({ name: 'call', pose: 'call', dur: 2.9, at: 1.35, hit: [1.4, 1.5], slip: true, speed: 13 }),
  scatter: M({ name: 'scatter', pose: 'scatter', dur: 3.7, at: 0.55, hit: [2.0, 2.1], slip: true, heart: [0.7, 1.7], home: 2.05, grow: [2.4, 3.3] }),
};
const HAS = { horse: { volley: 0, rake: 1, lash: 2 }, man: { fall: 0, thrust: 1, spin: 2 } };

// ---- the floor its jump-ins stand it on: a round of dark slate, level, a metre over the grass with a sloped apron all
// round, so that it is walked onto from any side. Built when its row is asked for and taken away with it; where the
// thing will live is Michael's call. Open grass on the vale's west side, with nothing nearer than a hundred metres
export const ICE_AT = { x: -600, z: 500, r: 17, apron: 9, post: -7, from: 12 };
/* one that stands on a floor of some other place's making: that floor's middle and how far it may go, by the foe's id */
export const YARD = {};
let arena = null, slate = null;
function buildArena() {
  if (arena) return arena;
  const A = ICE_AT, out = A.r + A.apron; let hi = -1e9, lo = 1e9;
  for (let x = -out; x <= out; x += 2) for (let z = -out; z <= out; z += 2) { const h = heightAt(A.x + x, A.z + z), d = Math.hypot(x, z); if (d <= out) lo = Math.min(lo, h); if (d <= A.r) hi = Math.max(hi, h); }
  const top = +(hi + 0.8).toFixed(2), slope = (top - lo + 0.8) / A.apron, yAt = (x, z) => top - Math.max(0, Math.hypot(x, z) - A.r) * slope;
  const floor = Zones.vale.floor(A.x, A.z, out, out, 0, (x, z) => (Math.hypot(x, z) > out ? -1e9 : yAt(x, z)));
  /* flags laid in rings, each its own grey and most of them wet; a pale kerb where the level ends */
  const pos = [], col = [], c = new THREE.Color(), R = rng('ice:floor'), P = (r, a) => [Math.cos(a) * r, yAt(Math.cos(a) * r, Math.sin(a) * r), Math.sin(a) * r];
  const rows = []; for (let r = 0; r < A.r - 0.01; r += A.r / 13) rows.push([r, Math.min(A.r, r + A.r / 13)]); for (let r = A.r; r < out - 0.01; r += 1.5) rows.push([r, Math.min(out, r + 1.5)]);
  for (const [r0, r1] of rows) {
    const kerb = Math.abs(r1 - A.r) < 0.01, ap = r0 >= A.r - 0.01, n = Math.max(6, Math.round(TAU * (r0 + r1) / 2 / (kerb ? 1.1 : 1.9))), o = R() * TAU;
    for (let i = 0; i < n; i++) {
      const a0 = o + i / n * TAU, a1 = o + (i + 1) / n * TAU, k = 0.78 + R() * 0.4, g = 0.03; c.set(kerb ? 0x8c9698 : ap ? 0x434a4c : R() < 0.25 ? 0x3b464b : 0x4c5558);
      /* its curved sides are cut fine, so that one ring's lie against the next's, with a finger's breadth of joint between */
      const j0 = 0.012, ra = r0 + j0, rb = r1 - j0, m = Math.max(1, Math.ceil((a1 - a0) / 0.07)), A = (r, u) => a0 + (a1 - a0) * u + (0.5 - u) * 2 * Math.min(0.2, j0 / Math.max(r, 0.05));
      for (let w = 0; w < m; w++) { const u = w / m, v = (w + 1) / m, q = [P(ra, A(ra, u)), P(rb, A(rb, u)), P(rb, A(rb, v)), P(ra, A(ra, v))]; for (const t of [[0, 2, 1], [0, 3, 2]]) for (const j of t) { pos.push(...q[j]); col.push(c.r * k, c.g * k, c.b * k * (1 + g)); } }
    }
  }
  /* a dark bed under the flags, which is all that shows between two of them */
  for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, b = (i + 1) / 48 * TAU, y = (p) => [p[0], p[1] - 0.015, p[2]], Q = [[P(0, 0), P(A.r, b), P(A.r, a)], [P(A.r, a), P(A.r, b), P(out, a)], [P(A.r, b), P(out, b), P(out, a)]]; for (const t of Q) for (const p of t) { pos.push(...y(p)); col.push(0.02, 0.026, 0.028); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  if (!slate) slate = lambert({ vertexColors: true });
  const mesh = new THREE.Mesh(g, slate); mesh.position.set(A.x, 0, A.z); mesh.receiveShadow = true; mesh.frustumCulled = false; G.scene.add(mesh);
  return (arena = { floor, mesh, top });
}
function dropArena() {
  if (!arena) return; const F = Zones.vale.floors, i = F.indexOf(arena.floor); if (i >= 0) F.splice(i, 1);
  arena.mesh.parent?.remove(arena.mesh); arena.mesh.geometry.dispose(); arena = null;
}
/* its row in the table of who stands where (asked only where the jump-in's flag is set): the floor is laid first */
export function iceRow() { const A = ICE_AT, a = buildArena(); return { id: 'ice:0', kind: 'ice', x: A.x, z: A.z + A.post, y: a.top, yaw: Math.PI }; }

// ---- what is drawn beside the body: every loose shard (heaps, spines, spikes, what a break throws about), the ice on
// the floor, and the lines and rings of light that say where a thing will come. Four draws in all, and one light
const SHARDS = 220, FLATS = 16, LANES = 14, RINGS = 12;
let slabG = null;
function flat() { /* one patch of ice, a metre across its half, ragged */
  if (slabG) return slabG; const R = rng('ice:flat'), n = 18, pos = [], nor = [], col = [], edge = [], part = [], rr = Array.from({ length: n }, () => 0.86 + R() * 0.2);
  for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, q = rr[(i + 1) % n]; for (const [x, z, e] of [[0, 0, 9], [Math.cos(b) * q, Math.sin(b) * q, 0], [Math.cos(a) * rr[i], Math.sin(a) * rr[i], 0]]) { pos.push(x, 0, z); nor.push(0, 1, 0); col.push(0.62, 0.78, 0.84); edge.push(e === 9 ? 0.4 : 0, 9, 9); part.push(-1); } }
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['aEdge', edge, 3], ['aPart', part, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); return (slabG = g);
}
function fittings() {
  const g = new THREE.Group(), u = iceUniforms(); u.uGlow.value.setRGB(0.012, 0.045, 0.06);
  const add = (vertexColors) => new THREE.MeshBasicMaterial({ vertexColors: !!vertexColors, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
  /* a line of light has no hard side: bright along its middle, and gone at its edges and its far end */
  const lane = new THREE.PlaneGeometry(1, 1, 4, 6), lp = lane.attributes.position, lc = []; for (let i = 0; i < lp.count; i++) { const k = (1 - (Math.abs(lp.getX(i)) * 2) ** 1.5) * smooth(0.5, 0.33, Math.abs(lp.getY(i))) * 1.7; lc.push(k, k, k); } lane.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3)); lane.rotateX(-Math.PI / 2); lane.translate(0, 0, -0.5); const ringG = new THREE.RingGeometry(0.9, 1, 28); ringG.rotateX(-Math.PI / 2);
  const I = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; m.setColorAt(0, _col.setRGB(0, 0, 0)); g.add(m); return m; };
  const F = { g, u, shards: I(shardGeo(), iceMaterial(u, 'shell', 0.55), SHARDS), flats: I(flat(), iceMaterial(u, 'shell', 0.42), FLATS), lanes: I(lane, add(true), LANES), rings: I(ringG, add(), RINGS) };
  F.shards.castShadow = true; F.shards.setColorAt(0, _col.setRGB(1, 1, 1)); F.flats.renderOrder = 1; F.flats.material.depthWrite = false; F.lanes.renderOrder = F.rings.renderOrder = 4;
  F.heart = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), add()); F.heart.visible = false; g.add(F.heart); G.scene.add(g); return F;
}
const put = (I, x, y, z, q, sx, sy, sz, r = 1, gg = 1, b = 1) => { if (I.count >= I.instanceMatrix.count) return; _m.compose(_a.set(x, y, z), q, _s.set(sx, sy, sz)); I.setMatrixAt(I.count, _m); I.setColorAt(I.count, _col.setRGB(r, gg, b)); I.count++; };
const upTo = (dx, dy, dz) => _q.setFromUnitVectors(UP, _b.set(dx, dy, dz).normalize());
function draw(f) {
  const e = f.ic, F = e.F, t = G.t; F.g.visible = f.zone === G.zone; for (const I of [F.shards, F.flats, F.lanes, F.rings]) I.count = 0;
  for (const h of e.heaps) for (const s of h.bits) {
    const k = h.hp / IC.heap; if (h.fly) { const u = clamp((h.fly.u - s.lag) / (1 - s.lag), 0, 1); put(F.shards, lerp(h.x + s.x, h.fly.x, u), lerp(h.y + 0.9 + s.y * 0.5, h.fly.y, u) + Math.sin(u * Math.PI) * 0.25, lerp(h.z + s.z, h.fly.z, u), upTo(h.fly.x - h.x, 0.1, h.fly.z - h.z), s.w, s.l, s.w); }
    else { const L = h.lift; _q.setFromEuler(new THREE.Euler(s.rx * (1 - L * 0.5) + L * t * 1.5, s.ry, s.rz)); put(F.shards, h.x + s.x * (1 - 0.3 * L), h.y + s.y + L * (0.7 + s.y) + L * 0.05 * Math.sin(t * 9 + s.ry * 5), h.z + s.z * (1 - 0.3 * L), _q, s.w * (0.5 + 0.5 * k), s.l * (0.5 + 0.5 * k), s.w); }
  }
  for (const s of e.spines) put(F.shards, s.p.x, s.p.y, s.p.z, upTo(s.v.x, s.v.y, s.v.z), 0.5, 0.95, 0.5);
  const warn = groundMarks();
  for (const m of e.marks) { if (m.t < 0) { if (!warn) continue; const k = 1 + m.t / m.rise; put(F.rings, m.x, m.y + 0.04, m.z, _q.identity(), m.r, 1, m.r, COLD[0] * k * 0.9, COLD[1] * k * 0.6, COLD[2] * k * 0.6); put(F.rings, m.x, m.y + 0.05, m.z, _q, m.r * k, 1, m.r * k, COLD[0] * 0.5, COLD[1] * 0.4, COLD[2] * 0.4); } else { const k = Math.min(1, m.t / 0.07) * (1 - smooth(0.75, 1.1, m.t)); for (const s of m.bits) put(F.shards, m.x + s.x, m.y + s.l * 0.5 * k - 0.15, m.z + s.z, upTo(s.x * 0.5, 1, s.z * 0.5), s.w, s.l * k, s.w); } }
  for (const d of e.debris) { _q.setFromAxisAngle(_b.set(d.ax, d.ay, d.az), d.r); const k = Math.min(1, (d.life - d.t) * 1.5); put(F.shards, d.x, d.y, d.z, _q, d.w * k, d.l * k, d.w * k); }
  for (const q of e.comers) { const u = clamp(q.u, 0, 1); if (q.u < 0) { const L = q.lift; _q.setFromAxisAngle(_b.set(0.5, 0.7, 0.5), t * 2 + q.s); put(F.shards, q.x, q.y + 0.1 + L * 0.9, q.z, _q, 0.7, 0.8, 0.7); } else if (u < 1) for (let i = 0; i < 3; i++) { const v = clamp(u - i * 0.05, 0, 1); put(F.shards, lerp(q.x, q.tx, v), q.y + 1.0 + 0.2 * i, lerp(q.z, q.tz, v), upTo(q.tx - q.x, 0.05, q.tz - q.z), 0.6, 0.9, 0.6); } }
  for (const q of e.rings) { const u = q.t / q.secs, k = 1 - u * u, R = q.r * smooth(-0.4, 0.8, u); put(F.rings, q.x, q.y + 0.03, q.z, _q.identity(), R, 1, R, COLD[0] * k, COLD[1] * k * 0.8, COLD[2] * k * 0.7); }
  if (warn) for (const l of e.lanes) { const dx = l.x1 - l.x0, dz = l.z1 - l.z0, L = Math.hypot(dx, dz), k = l.k; _q.setFromAxisAngle(UP, Math.atan2(-dx, -dz)); put(F.lanes, l.x0, l.y + 0.05, l.z0, _q, l.w, 1, L, COLD[0] * k * 0.28, COLD[1] * k * 0.22, COLD[2] * k * 0.22); }
  for (const p of e.ice) { const k = smooth(0, 0.35, p.t) * (1 - smooth(p.life - 1.2, p.life, p.t)); _q.setFromAxisAngle(UP, p.a); put(F.flats, p.x, p.y + 0.03 + p.i * 0.0015, p.z, _q, p.r * k, 1, p.r * k); }
  for (const I of [F.shards, F.flats, F.lanes, F.rings]) { I.instanceMatrix.needsUpdate = true; if (I.instanceColor) I.instanceColor.needsUpdate = true; }
}

// ---- what lies and what flies, stepped by the clock
const ground = (f, x, z) => Zones[f.zone].groundAt(x, z, f.pos.y + 1.5);
const yard = (f) => YARD[f.id] || ICE_AT;
/* a place, held on its floor */
function hold(f, x, z, r = IC.arena) { const A = yard(f), dx = x - A.x, dz = z - A.z, d = Math.hypot(dx, dz), m = Math.min(r, A.go || r); return d > m ? [A.x + dx / d * m, A.z + dz / d * m] : [x, z]; }
/* the floor there goes over to ice */
function freeze(f, x, z, r, quiet) {
  const e = f.ic; if (e.ice.length >= IC.most) e.ice.shift(); const n = e.n++; e.ice.push({ id: f.id + ':ice:' + n, i: n % 8, x, z, y: ground(f, x, z), r, a: rng(f.id + ':ice:' + n)() * TAU, t: 0, life: IC.iceFor }); if (!quiet) say('ic_freeze', _c.set(x, f.pos.y, z), 0.8);
}
/* a breath of cold off a place that has been struck */
function frost(x, y, z, n, v) { if (G.fx) for (let i = 0; i < n; i++) { const a = Math.random() * TAU, k = v * (0.3 + Math.random() * 0.7); G.fx.soft.emit(x + Math.cos(a) * 0.3, y + 0.1, z + Math.sin(a) * 0.3, Math.cos(a) * k, 0.2 + Math.random() * v * 0.25, Math.sin(a) * k, 0.6 + Math.random() * 0.6, 0.12, 0.78, 0.9, 0.96, 0.13, 0.6, 2.2, 0.9); } }
/* loose ice thrown about: only to be seen */
function debris(f, x, y, z, n, v, big = 1) {
  const D = f.ic.debris; for (let i = 0; i < n && D.length < 90; i++) { const a = Math.random() * TAU, k = v * (0.35 + Math.random()), w = (0.25 + Math.random() * 0.5) * big; D.push({ x, y: y + (Math.random() - 0.5) * 0.6, z, vx: Math.cos(a) * k, vy: 1 + Math.random() * v * 0.8, vz: Math.sin(a) * k, ax: 0.6, ay: 0.5, az: 0.62, r: Math.random() * 6, w0: (Math.random() - 0.5) * 16, w, l: w * (0.8 + Math.random() * 0.6), t: 0, life: 2.2 + Math.random() * 1.8 }); }
  frost(x, y, z, Math.round(n * 0.8), v);
}
/* a ring that runs out over the floor to where a blow has reached, and no further */
const ringOut = (f, x, y, z, r, secs) => f.ic.rings.push({ x, y, z, r, secs, t: 0 });
const alive = (f) => targets(f).filter((o) => !o.dead && o.zone === f.zone);
/* how far (px, pz) lies from the line a to b, and how far along it */
function off(px, pz, x0, z0, x1, z1) { const dx = x1 - x0, dz = z1 - z0, l = dx * dx + dz * dz || 1, u = clamp(((px - x0) * dx + (pz - z0) * dz) / l, 0, 1); return [Math.hypot(px - x0 - dx * u, pz - z0 - dz * u), u]; }

function tick(f, dt, dead) {
  const e = f.ic, here = f.zone === G.zone;
  /* thrown spines: each falls a little, and is spent in a body, a guard or the floor */
  for (let i = e.spines.length - 1; i >= 0; i--) {
    const s = e.spines[i]; s.t += dt; s.v.y -= 2.2 * dt; s.p.addScaledVector(s.v, dt); let done = s.t > 2.6 || s.p.y < ground(f, s.p.x, s.p.z) + 0.05 || Zones[f.zone].blocked(s.p.x, s.p.y, s.p.z, 0.05);
    if (!done && !dead) for (const o of alive(f)) { if (s.hit.has(o) || Math.hypot(o.pos.x - s.p.x, o.pos.z - s.p.z) > o.radius + 0.16 || s.p.y < o.pos.y - 0.1 || s.p.y > o.pos.y + o.height + 0.1) continue; s.hit.add(o); if (strike(f, o, SPINE, { n: s.n, charge: 1 }, s.p.clone(), s.x, s.z) !== 'dodge') done = true; }
    if (done) { e.spines.splice(i, 1); if (here) { debris(f, s.p.x, s.p.y + 0.1, s.p.z, 2, 2, 0.6); say('ic_crack', s.p, 0.35); } }
  }
  /* the marks on the floor, and what comes up out of them */
  for (let i = e.marks.length - 1; i >= 0; i--) {
    const m = e.marks[i], was = m.t; m.t += dt;
    if (was < 0 && m.t >= 0) { if (dead) { e.marks.splice(i, 1); continue; } say('ic_spike', _c.set(m.x, m.y, m.z), 0.9); if (here) frost(m.x, m.y, m.z, 5, 1.6); for (const o of alive(f)) if (Math.hypot(o.pos.x - m.x, o.pos.z - m.z) <= m.r + o.radius * 0.4 && o.pos.y - m.y < 1.1) strike(f, o, SPIKE, { n: m.n, charge: 1 }, o.centre(new V3()), m.x, m.z); }
    if (m.t > 1.15) { e.marks.splice(i, 1); if (here) debris(f, m.x, m.y + 0.3, m.z, 3, 2, 0.8); }
  }
  /* shards on their way home: at whoever stands in the line of them */
  const fly = (o0, x0, z0, x1, z1, u0, u1) => { for (const o of alive(f)) { if (o0.hit.has(o)) continue; const [d, u] = off(o.pos.x, o.pos.z, x0, z0, x1, z1); if (d > o.radius + 0.42 || u < u0 - 0.03 || u > u1 || o.pos.y - f.pos.y > 1.5) continue; o0.hit.add(o); strike(f, o, HOME, { n: ++f.swingN, charge: 1 }, o.centre(new V3()), x0, z0); } };
  for (let i = e.heaps.length - 1; i >= 0; i--) {
    const h = e.heaps[i]; h.t += dt;
    if (dead) { h.lift = damp(h.lift, 0, 6, dt); h.fly = null; if (h.t > 0 && f.deadT > 5) e.heaps.splice(i, 1); continue; }
    if (h.fly) { const u = h.fly.u; h.fly.u += dt * h.fly.v; if (!dead) fly(h.fly, h.x, h.z, h.fly.x, h.fly.z, u, h.fly.u); if (h.fly.u >= 1) { e.heaps.splice(i, 1); f.anim.piece(h.part, 1); e.pc[h.part] = IC.piece * IC.back; say('ic_crack', f.pos, 0.9); if (here) debris(f, h.fly.x, h.fly.y, h.fly.z, 4, 2.5, 0.7); } continue; }
    h.lift = damp(h.lift, h.up ? 1 : 0, 5, dt); h.up = false;
  }
  for (let i = e.comers.length - 1; i >= 0; i--) { const q = e.comers[i], u = q.u; q.wait -= dt; q.lift = damp(q.lift, 1, 4, dt); if (q.wait <= 0) q.u = Math.max(0, q.u) + dt * q.v; if (!dead && q.u > 0) fly(q, q.x, q.z, q.tx, q.tz, Math.max(0, u), q.u); if (q.u >= 1.12 || dead) e.comers.splice(i, 1); }
  for (let i = e.debris.length - 1; i >= 0; i--) { const d = e.debris[i]; d.t += dt; if (d.t > d.life) { e.debris.splice(i, 1); continue; } if (d.rest) continue; d.vy -= 14 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.r += d.w0 * dt; const g = ground(f, d.x, d.z) + 0.06; if (d.y < g && d.vy < 0) { d.y = g; if (d.vy > -2.2) d.rest = true; d.vy *= -0.35; d.vx *= 0.55; d.vz *= 0.55; d.w0 *= 0.5; } }
  for (let i = e.rings.length - 1; i >= 0; i--) if ((e.rings[i].t += dt) > e.rings[i].secs) e.rings.splice(i, 1);
  /* the ice on the floor: whoever stands on it has little under their feet */
  for (let i = e.ice.length - 1; i >= 0; i--) { const p = e.ice[i]; p.t += dt * (dead ? 4 : 1); if (p.t > p.life) e.ice.splice(i, 1); }
  for (const o of targets(f)) { const on = !dead && here && o.zone === f.zone && o.grounded && e.ice.some((p) => p.t > 0.3 && p.t < p.life - 0.6 && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) < p.r * 0.92 && Math.abs(o.pos.y - p.y) < 0.4); if (on) { o.slick = IC.slick; e.slid.add(o); } else if (e.slid.has(o)) { o.slick = 0; e.slid.delete(o); } }
  if (!dead) grind(f);
  if (e.heart > 0) { const k = 0.9 + 0.2 * Math.sin(G.t * 20); e.F.heart.visible = true; e.F.heart.position.set(e.hx, f.pos.y + 0.35, e.hz); e.F.heart.scale.setScalar(k * (1 + 0.6 * e.heart)); e.F.heart.material.color.setRGB(COLD[0] * 1.3, COLD[1] * 1.3, COLD[2] * 1.3); if (here && G.fx) for (let i = 0; i < 2; i++) G.fx.glow.emit(e.hx + (Math.random() - 0.5) * 0.3, f.pos.y + 0.2 + Math.random() * 0.4, e.hz + (Math.random() - 0.5) * 0.3, 0, 0.5, 0, 0.6, 0.16, COLD[0], COLD[1], COLD[2], 1, 0, 1); } else e.F.heart.visible = false;
  draw(f);
}
/* a heap struck where it lies: by a blade that comes down over it, or an arrow or a dart that meets it */
function grind(f) {
  const e = f.ic; if (!e.heaps.length) return;
  const hurt = (h, n) => { h.hp -= n; say('ic_crack', _c.set(h.x, h.y, h.z), 1); debris(f, h.x, h.y + 0.3, h.z, 4, 3, 0.6); if (h.hp > 0) return; e.heaps.splice(e.heaps.indexOf(h), 1); e.lost[e.form][h.part] = true; say('ic_break', _c, 0.8); debris(f, h.x, h.y + 0.3, h.z, 10, 4, 0.7); f.post = Math.min(f.postMax - 1, f.post + 24); f.postT = G.t; f.anim.flinch(0, 0.5, 1); G.emit('ground', f, h.part); };
  for (const o of alive(f)) {
    const a = o.act; if (!a || !o.hitting || !o.hitting() || !o.anim) continue; const got = e.swung.get(o); let G_ = got && got.a === a ? got : { a, s: new Set() }; e.swung.set(o, G_);
    const has = o.anim.blade && !a.def.reach && o.anim.blade(_b, _c); const x0 = has ? _b.x : o.pos.x, z0 = has ? _b.z : o.pos.z, x1 = has ? _c.x : o.pos.x + o.fx * 1.4, z1 = has ? _c.z : o.pos.z + o.fz * 1.4;
    for (const h of e.heaps.slice()) if (!h.fly && !G_.s.has(h) && off(h.x, h.z, x0, z0, x1, z1)[0] < IC.heapR && Math.abs(o.pos.y - h.y) < 1.2) { G_.s.add(h); hurt(h, a.def.big ? 2 : 1); }
  }
  for (const s of Shots.flying) if (s.att && s.att.team !== f.team && s.zone === f.zone) for (const h of e.heaps.slice()) if (!h.fly && !(s.ground_ || (s.ground_ = new Set())).has(h) && Math.hypot(s.p.x - h.x, s.p.z - h.z) < IC.heapR && s.p.y - h.y < 1.1) { s.ground_.add(h); hurt(h, s.def.dart && !s.def.heavy ? 1 : 2); }
}
function sweepUp(f) { const e = f.ic; for (const k of ['spines', 'marks', 'heaps', 'comers', 'debris', 'ice', 'lanes', 'rings']) e[k].length = 0; for (const o of e.slid) o.slick = 0; e.slid.clear(); e.heart = 0; }

// ---- pieces
/* a blow has landed: the piece nearest to where it did is worn by it, and breaks */
function wear(f, att, dmg, def) {
  const e = f.ic; if (e.gathering) return; let near = null, seg = false;
  if (def.shot || def.spell || def.word) { let best = 9; for (const s of Shots.flying) if (s.att === att) { const d = s.p.distanceTo(mid(f, _a)); if (d < best) { best = d; near = _b.copy(s.p); } } if (!near) near = _b.set(f.pos.x + (att.pos.x - f.pos.x) * 0.3, f.pos.y + 1.7, f.pos.z + (att.pos.z - f.pos.z) * 0.3); }
  else if (att.anim && att.anim.blade && att.anim.blade(_b, _c)) { near = _b; seg = true; } else near = _b.copy(att.centre(_a));
  let w = -1, bd = IC.near; const p = new V3(), q = new V3(), h = f.aimAt && G.lock && G.lock.chosen(f), aim = h ? +h.id.slice(5) : -1;   /* the piece the hand has chosen is the one a blow meant for it wears, if it came as near as that */
  for (let i = 0; i < 3; i++) if (e.pc[i] > 0) for (let j = 0; j < 3; j++) { f.anim.probe(i, j, p); if (seg) { const d = q.subVectors(_c, _b), u = clamp(_a.subVectors(p, _b).dot(d) / (d.lengthSq() || 1), 0, 1); q.multiplyScalar(u).add(_b); } else q.copy(near); const y = (q.y - p.y) * 0.6, d0 = Math.hypot(q.x - p.x, y, q.z - p.z), d = i === aim && d0 < IC.near ? d0 * 0.4 : d0; if (d < bd) { bd = d; w = i; } }
  if (w < 0) return; e.pc[w] -= dmg; say('ic_crack', f.pos, 0.5 + 0.4 * (1 - Math.max(0, e.pc[w]) / IC.piece)); if (e.pc[w] <= 0) shear(f, w, att);
}
function shear(f, i, by) {
  const e = f.ic; f.anim.probe(i, 1, _a); const x = _a.x, y = _a.y, z = _a.z, n = e.n++, R = rng(f.id + ':heap:' + n); e.pc[i] = 0; f.anim.piece(i, 0); say('ic_break', f.pos, 1); debris(f, x, y, z, 16, 4.5); if (G.fx) { G.fx.burst(_a, COLD, 14, 5, 0.06); } G.cam?.shake(0.16);
  /* it falls away to the side it was struck from, a step or two off */
  const a = Math.atan2(x - f.pos.x, z - f.pos.z) + R.range(-0.5, 0.5), d = R.range(2.3, 3.4), [hx, hz] = hold(f, f.pos.x + Math.sin(a) * d, f.pos.z + Math.cos(a) * d, IC.arena + 0.6);
  e.heaps.push({ id: f.id + ':heap:' + n, part: i, x: hx, z: hz, y: ground(f, hx, hz), hp: IC.heap, t: 0, lift: 0, fly: null, bits: Array.from({ length: 9 }, () => { const b = R() * TAU, r = Math.sqrt(R()) * 0.55; return { x: Math.cos(b) * r, z: Math.sin(b) * r, y: 0.08 + R() * 0.28 * (1 - r), rx: 1.1 + R() * 0.9, ry: R() * TAU, rz: R() * 0.8, w: 0.6 + R() * 0.5, l: 0.5 + R() * 0.6, lag: R() * 0.25 }; }) });
  e.callT = Math.max(e.callT, G.t + IC.callAt); const need = HAS[e.form]; if (f.act && f.act.def.at_ === i && f.act.t < f.act.def.at) { f.act = null; f.mode = 'hurt'; f.mt = 0.8; } else if (!f.act) { f.mode = 'hurt'; f.mt = 0.45; } void need; void by;
  G.emit('broken', f, i);
}
const gone = (f) => f.ic.pc.filter((q) => q <= 0).length;

// ---- its mind
const say_ = (n, f, v = 1) => say(n, f.pos, v);
function begin(f, mv) { const a = f.startMove(mv); a.did = 0; a.rate = 1 + 0.05 * gone(f); f.vel.x *= 0.3; f.vel.z *= 0.3; return a; }
/* the fight is over without its death: nothing is left lying, and it is the horse again, and whole */
function calm(f) {
  const e = f.ic; sweepUp(f); e.form = 'horse'; e.phase2 = e.woke = e.gathering = false; e.force = null; e.pc = [IC.piece, IC.piece, IC.piece]; e.lost = { horse: [], man: [] }; e.callT = e.chargeT = e.volleyT = e.spinesT = e.thrustT = -9; f.iframe = false; f.radius = ICE.radius; f.height = ICE.height;
  f.anim.grow = 1; f.anim.wet = null; for (const k of ['horse', 'man']) for (let i = 0; i < 3; i++) f.anim.piece(i, 1, k); f.anim.show('horse'); f.act = null; if (G.boss === f) G.boss = null;
}
export function mind(f, dt, tg, d) {
  const e = f.ic; e.lanes.length = 0;
  if (f.ai !== 'fight') { if (e.woke) calm(f); tick(f, dt, false); return false; }
  if (!tg || f.distHome() > f.leash || d > f.sight * 2.8) { calm(f); f.ai = 'return'; f.off = true; tick(f, dt, false); return true; }
  if (!e.woke) { e.woke = true; e.volleyT = G.t + 1; e.chargeT = G.t + 1.5; } if (!G.boss) G.boss = f;
  /* half its health gone: whatever it was doing, it comes apart */
  if (!e.phase2 && f.hp <= f.hpMax * IC.half) { scatter(f, tg); tick(f, dt, false); return true; }
  for (let i = 0; i < 3; i++) f.rig.u.uHurt.value[i] = e.pc[i] > 0 ? clamp(1 - e.pc[i] / IC.piece, 0, 1) * 0.85 : 0;
  parking(f, tg, d, dt, PARKED);
  if (f.mode === 'hurt' || f.mode === 'stagger') { tick(f, dt, false); return false; } /* the fight's own rule has it (actors/foes.js) */
  if (f.act) { act(f, dt, tg, d); tick(f, dt, false); return true; }
  const near = d - tg.radius - f.radius, want = f.yawTo(tg), off_ = Math.abs(angDelta(f.yaw, want)), man = e.form === 'man', miss = gone(f), k = (1 - IC.quick * miss) * (near > IC.farR ? IC.far : 1); /* it comes oftener at one who stands off */
  f.yaw = dampAngle(f.yaw, want, f.turn * (man ? 1.35 : 1) * (1 + 0.1 * miss), dt);
  if (pressed(f, PARKED) && f.cool > 0) f.cool = 0;
  if (f.cool <= 0 && f.aiT > 0.3 && !tg.down) {
    const mv = pick(f, near, off_, man);
    if (mv) {
      begin(f, MOVES[mv]); answered(f); f.last = mv;
      if (mv === 'burst') { cleared(f); say_('ic_gather', f); say_('ic_creak', f); } else if (mv === 'call') { e.callT = G.t + IC.callCd; say_('ic_sing', f); }
      else { say_('ic_gather', f, 0.8); if (mv === 'wheel') say_('ic_creak', f); if (mv === 'charge') { e.chargeT = G.t + IC.chargeCd * k; } else if (mv === 'volley') e.volleyT = G.t + IC.volleyCd * k; else if (mv === 'spines') e.spinesT = G.t + IC.spinesCd * k; else if (mv === 'thrust') e.thrustT = G.t + IC.thrustCd * k; }
      tick(f, dt, false); return true;
    }
  }
  /* between blows it comes on, at a trot from far off, and stands off a little while it waits */
  let vx = 0, vz = 0; const ring = f.cool > 0.25 ? 1.9 : 0.9, sp = (near > 6 ? f.k.run : f.k.fight) * (man ? 0.8 : 1) * (1 + 0.08 * miss) * (off_ > 1.2 ? 0.35 : 1);
  if (near > ring) { vx = f.fx * sp; vz = f.fz * sp; } else if (f.cool > 0.25 && near < ring - 0.5) { vx = -f.fx * sp * 0.6; vz = -f.fz * sp * 0.6; }
  if (near < ring + 2 && f.cool > 0.2) { const s = f.strafe * sp * 0.4; vx += f.fz * s; vz -= f.fx * s; }
  walk(f, vx, vz, 5, dt); tick(f, dt, false); return true;
}
/* it never leaves its floor */
function walk(f, vx, vz, q, dt) {
  const A = yard(f), R = Math.min(IC.arena, A.go || 99), hx = f.pos.x - A.x, hz = f.pos.z - A.z, h = Math.hypot(hx, hz);
  if (h > R - 0.8) { const ox = hx / h, oz = hz / h, o = vx * ox + vz * oz; if (o > 0) { vx -= ox * o; vz -= oz * o; } if (h > R) { vx -= ox * 1.6; vz -= oz * 1.6; } }
  f.vel.x = damp(f.vel.x, vx, q, dt); f.vel.z = damp(f.vel.z, vz, q, dt);
}
function pick(f, near, off_, man) {
  const e = f.ic, t = G.t, R = rng('ai:' + f.id + ':' + f.swingN + ':' + S.w.day), has = (i) => e.pc[i] > 0, C = [];
  if (e.force) { const q = e.force; if (off_ > 0.45 && t < e.forceT) return null; e.force = null; if (near > MOVES[q].min * 0.7) return q; }
  const heaps = e.heaps.some((h) => !h.fly && h.t > 2.5);
  if (near < MOVES.burst.r - 0.7 && clearingDue(f, PARKED)) return 'burst';
  if (heaps && t >= e.callT && (near > 2.5 || R.chance(0.35))) return 'call';
  if (near < 2.4 && off_ > 1.75 && has(2)) return man ? 'spin' : 'lash';
  if (man) {
    if (near < 2.3 && off_ < 0.9) { if (has(1) && t >= e.thrustT) C.push('thrust'); if (has(0)) C.push('fall', 'fall'); if (has(2)) C.push('spin'); C.push('mstamp'); if (t >= e.spinesT) C.push('spines', 'spines'); }
    else if (off_ < 0.7) { if (has(1) && near < MOVES.thrust.max && t >= e.thrustT) C.push('thrust', 'thrust'); if (near < MOVES.spines.max && t >= e.spinesT) C.push('spines'); }
  } else {
    if (near < 2.1 && off_ < 0.9) { if (has(1)) C.push('rake', 'rake'); C.push('stamp'); if (t >= e.chargeT) C.push('wheel', 'wheel'); }
    else if (off_ < 0.5) { if (near > MOVES.charge.min && near < MOVES.charge.max && t >= e.chargeT) C.push('charge', 'charge'); if (has(0) && near > MOVES.volley.min && near < MOVES.volley.max && t >= e.volleyT) C.push('volley'); }
  }
  const D = C.filter((q) => q !== f.last); return D.length ? R.pick(D) : C.length ? C[0] : null;
}
/* everyone within `r` of a place; `ok` says more */
function area(f, x, z, r, def, ok) { let n = 0; const a = { n: ++f.swingN, charge: 1 }; for (const o of alive(f)) { if (Math.hypot(o.pos.x - x, o.pos.z - z) > r + o.radius || Math.abs(o.pos.y - f.pos.y) > 2.3 || (ok && !ok(o))) continue; strike(f, o, def, a, o.centre(new V3()), f.pos.x, f.pos.z); n++; f.act?.hit.add(o); } return n; }
const facing = (f, o, arc, back) => { const dx = o.pos.x - f.pos.x, dz = o.pos.z - f.pos.z, l = Math.hypot(dx, dz) || 1; return ((dx * f.fx + dz * f.fz) / l) * (back ? -1 : 1) > Math.cos(arc); };
const low = (f, o, h) => o.grounded || o.pos.y - ground(f, o.pos.x, o.pos.z) < h;
/* the move in hand */
function act(f, dt, tg, d) {
  const e = f.ic, a = f.act, df = a.def, p = df.pose, t0 = a.t; a.shown = true;
  if (a.t < df.at - 0.28 && p !== 'lash' && p !== 'scatter' && p !== 'call') f.yaw = dampAngle(f.yaw, f.yawTo(tg), f.turn * (p === 'charge' ? 1.6 : 1.3), dt);
  if (p === 'charge' && a.t < df.lunge[0]) { const L = clamp(d + df.past, 8, 15); e.lanes.push({ x0: f.pos.x, z0: f.pos.z, x1: f.pos.x + f.fx * L, z1: f.pos.z + f.fz * L, y: f.pos.y, w: 1.9, k: smooth(0.1, 0.6, a.t) }); }
  if (p === 'charge' && a.t >= df.lunge[0] && a.t < df.lunge[1]) {
    a.ran = (a.ran || 0) + Math.hypot(f.vel.x, f.vel.z) * dt; if (a.gone === undefined && (tg.pos.x - f.pos.x) * f.fx + (tg.pos.z - f.pos.z) * f.fz < 0) a.gone = a.ran;
    const A = yard(f), out = Math.hypot(f.pos.x + f.fx * 1.2 - A.x, f.pos.z + f.fz * 1.2 - A.z) > Math.min(IC.arena, A.go || 99) && (f.pos.x - A.x) * f.fx + (f.pos.z - A.z) * f.fz > 0;
    if ((a.gone !== undefined && a.ran - a.gone > df.past) || out) a.t = df.lunge[1];
    for (const o of alive(f)) { if (a.hit.has(o)) continue; const dx = o.pos.x - f.pos.x, dz = o.pos.z - f.pos.z, al = dx * f.fx + dz * f.fz, ac = Math.abs(dx * f.fz - dz * f.fx); if (al < -0.6 || al > f.radius + o.radius + 0.55 || ac > df.wide + o.radius + 0.12 || Math.abs(o.pos.y - f.pos.y) > 2) continue; a.hit.add(o); strike(f, o, CHARGE, a, o.centre(new V3()), f.pos.x, f.pos.z); }
    if (a.ran - (a.laid || -9) > 2.3 && a.ran > 0.6) { a.laid = a.ran; freeze(f, f.pos.x, f.pos.z, 1.45, a.ran > 1.5); }
  }
  /* it breaks away from one who is close, for room to come round and charge */
  if (p === 'wheel') {
    if (!a.to) { let b = -1; const A = yard(f); for (let i = 0; i < 12; i++) { const q = i / 12 * TAU, R = Math.min(IC.arena, A.go || 99) - 2.5, x = A.x + Math.sin(q) * R, z = A.z + Math.cos(q) * R, ux = x - f.pos.x, uz = z - f.pos.z, l = Math.hypot(ux, uz) || 1, tw = ((tg.pos.x - f.pos.x) * ux + (tg.pos.z - f.pos.z) * uz) / l / (d || 1), v = Math.hypot(x - tg.pos.x, z - tg.pos.z) * (tw > 0.2 ? 0.2 : 1) * Math.min(1, l / 7); if (v > b) { b = v; a.to = [x, z]; } } }
    const w = Math.atan2(f.pos.x - a.to[0], f.pos.z - a.to[1]); f.yaw = dampAngle(f.yaw, w, 7, dt); if (d > df.clear || Math.hypot(a.to[0] - f.pos.x, a.to[1] - f.pos.z) < 1.2) a.t = df.dur;
  }
  const more = f.runMove(dt), at = (t) => t0 < t && a.t >= t;
  if (a.t > df.at + 0.1 && df.lunge && a.t >= df.lunge[1]) { /* it slides to a stand */ }
  if (at(df.at)) {
    if (p === 'charge') { say_('ic_throw', f); frost(f.pos.x, f.pos.y, f.pos.z, 9, 2.5); }
    else if (p === 'stamp' || p === 'mstamp' || p === 'fall') { const x = f.pos.x + f.fx * df.ahead, z = f.pos.z + f.fz * df.ahead; area(f, x, z, df.r, p === 'stamp' ? STAMP : p === 'fall' ? FALL : HOOF); freeze(f, x, z, df.ice, true); say_('ic_slam', f); say_('ic_freeze', f, 0.7); debris(f, x, f.pos.y + 0.1, z, p === 'mstamp' ? 5 : 10, 4, 0.7); if (G.fx) { ringOut(f, x, f.pos.y + 0.05, z, df.r, 0.35); frost(x, f.pos.y, z, 14, 3.5); } G.cam?.shake(0.34 * (1 - Math.min(1, d / 16))); }
    else if (p === 'volley') loose(f, tg, df);
    else if (p === 'rake') { area(f, f.pos.x, f.pos.z, df.r, RAKE, (o) => facing(f, o, df.arc)); say_('ic_throw', f, 0.8); trail(f, 1); }
    else if (p === 'lash') { area(f, f.pos.x, f.pos.z, df.r, LASH, (o) => facing(f, o, df.arc, true) && low(f, o, df.low)); say_('ic_throw', f, 0.8); trail(f, 2); }
    else if (p === 'spin') { area(f, f.pos.x, f.pos.z, df.r, SPIN, (o) => low(f, o, df.low)); say_('ic_throw', f); if (G.fx) ringOut(f, f.pos.x, f.pos.y + 0.35, f.pos.z, df.r + 0.3, 0.35); }
    else if (p === 'thrust') { const x1 = f.pos.x + f.fx * (df.len + 0.4), z1 = f.pos.z + f.fz * (df.len + 0.4), n = { n: a.n, charge: 1 }; for (const o of alive(f)) if (off(o.pos.x, o.pos.z, f.pos.x, f.pos.z, x1, z1)[0] < df.wide + o.radius && Math.abs(o.pos.y - f.pos.y) < 2) { a.hit.add(o); strike(f, o, THRUST, n, o.centre(new V3()), f.pos.x, f.pos.z); } say_('ic_throw', f); trail(f, 1); }
    else if (p === 'spines') { say_('ic_slam', f, 0.7); G.cam?.shake(0.12); }
    else if (p === 'burst') { clearBlow(f, a, f.pos.x, f.pos.z, df.r, BURST, FLING); say_('ic_burst', f); debris(f, f.pos.x, f.pos.y + 1.4, f.pos.z, 26, 8, 0.7); if (G.fx) { ringOut(f, f.pos.x, f.pos.y + 0.1, f.pos.z, df.r, 0.45); G.fx.burst(mid(f, _c), COLD, 40, 9, 0.12); } G.cam?.shake(0.35 * (1 - Math.min(1, d / 14))); }
    else if (p === 'scatter') apart(f);
  }
  if (p === 'burst' && a.t < df.at && G.fx && groundMarks()) { /* the reach of it, drawn in frost on the floor */ const k = a.t / df.at; if (Math.random() < 0.8) { const an = Math.random() * TAU; G.fx.soft.emit(f.pos.x + Math.sin(an) * df.r, f.pos.y + 0.15, f.pos.z + Math.cos(an) * df.r, -Math.sin(an) * 3 * k, 0.2, -Math.cos(an) * 3 * k, 0.6, 0.12, 0.8, 0.93, 1, 0.3, 0, 0.5, 0.2); } }
  if (p === 'spines') for (let i = 0; i < df.n; i++) if (at(df.first + i * df.every)) { const v = 0.35, [x, z] = hold(f, tg.pos.x + tg.vel.x * v, tg.pos.z + tg.vel.z * v, IC.arena + 2), n = ++f.swingN, R = rng(f.id + ':spike:' + n); e.marks.push({ x, z, y: ground(f, x, z), r: df.r, rise: df.rise, t: -df.rise, n, bits: Array.from({ length: 7 }, (_, j) => { const b = j / 6 * TAU + R(), r = j ? 0.5 + R() * 0.35 : 0; return { x: Math.cos(b) * r, z: Math.sin(b) * r, w: 0.9 + R() * 0.7, l: j ? 1.0 + R() * 0.7 : 2.2 }; }) }); say('ic_creak', _c.set(x, f.pos.y, z), 0.7); }
  if (p === 'call') call(f, a, df, t0, at);
  if (p === 'scatter') gather(f, a, df, tg, at);
  if (p === 'wheel') { const v = df.pace * smooth(0, 0.35, a.t) * (Math.abs(angDelta(f.yaw, Math.atan2(f.pos.x - a.to[0], f.pos.z - a.to[1]))) > 1 ? 0.45 : 1); f.vel.x = f.fx * v; f.vel.z = f.fz * v; if (!more) { f.cool = 0.1; f.mode = 'move'; e.force = 'charge'; e.forceT = G.t + 1.6; return; } }
  if (!more) { const R = rng('gap:' + f.id + ':' + f.swingN), g = f.k.gap; f.cool = R.range(g[0], g[1]) * (1 - IC.quick * gone(f)) * (p === 'call' ? 0.6 : 1); f.mode = 'move'; if (R.chance(0.5)) f.strafe = -f.strafe; }
}
function trail(f, i) { if (!G.fx) return; for (let j = 0; j < 3; j++) { f.anim.probe(i, j, _c); for (let q = 0; q < 5; q++) G.fx.glow.emit(_c.x + (Math.random() - 0.5) * 0.3, _c.y + (Math.random() - 0.5) * 0.3, _c.z + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 2, Math.random(), (Math.random() - 0.5) * 2, 0.35, 0.06, COLD[0], COLD[1], COLD[2], 1, 3, 1); } }
/* five spines off the crest, fanned flat about where its mark is going */
function loose(f, tg, df) {
  const e = f.ic, from = f.anim.probe(0, 0, new V3()), dist = f.dist(tg), T = dist / df.speed, tx = tg.pos.x + tg.vel.x * T * 0.45, tz = tg.pos.z + tg.vel.z * T * 0.45, yaw = Math.atan2(tx - from.x, tz - from.z), flatD = Math.max(1, Math.hypot(tx - from.x, tz - from.z)), t = flatD / df.speed, vy = (tg.pos.y + 1.05 - from.y + 1.1 * t * t) / t;
  for (let i = 0; i < df.n; i++) { const a = yaw + (i - (df.n - 1) / 2) * df.fan; e.spines.push({ p: from.clone(), v: new V3(Math.sin(a) * df.speed, vy, Math.cos(a) * df.speed), t: 0, x: f.pos.x, z: f.pos.z, n: ++f.swingN, hit: new Set() }); } say_('ic_throw', f);
}
/* it sings, and its lost pieces get up: the line each will take is shown for as long as they hang, then they come */
function call(f, a, df, t0, at) {
  const e = f.ic, c = mid(f, new V3());
  for (const h of e.heaps) { if (h.fly) continue; if (a.t < df.at) { h.up = true; e.lanes.push({ x0: h.x, z0: h.z, x1: f.pos.x, z1: f.pos.z, y: f.pos.y, w: 0.85, k: 1.6 * smooth(0.15, 0.6, a.t) }); } }
  if (at(df.at)) { say_('ic_throw', f); for (const h of e.heaps) { const L = Math.max(1.5, Math.hypot(h.x - f.pos.x, h.z - f.pos.z)); h.fly = { x: f.pos.x, y: c.y + 0.4, z: f.pos.z, u: 0, v: df.speed / L, hit: new Set() }; } }
}
/* half gone: it draws in, and there is nothing standing there. Where it will get up is across the floor from its mark */
function scatter(f, tg) {
  const e = f.ic; e.phase2 = e.gathering = true; e.force = null; e.lanes.length = e.marks.length = 0; f.mode = 'move'; f.post = 0; begin(f, MOVES.scatter).rate = 1; f.iframe = true; say_('ic_gather', f); say_('ic_creak', f);
  const R = rng(f.id + ':gather:' + S.w.day), A = yard(f), back = Math.atan2(A.x - tg.pos.x, A.z - tg.pos.z) + R.range(-0.6, 0.6), r = R.range(6, 9.5); e.to = hold(f, A.x + Math.sin(back) * r, A.z + Math.cos(back) * r); e.hx = f.pos.x; e.hz = f.pos.z; e.fx = f.pos.x; e.fz = f.pos.z;
}
function apart(f) {
  const e = f.ic, c = mid(f, new V3()); f.anim.grow = 0; f.anim.root.visible = false; e.heart = 1; f.radius = 0.05; say_('ic_shatter', f); debris(f, c.x, c.y, c.z, 50, 7, 1.1); if (G.fx) { G.fx.burst(c, COLD, 60, 9, 0.12); ringOut(f, c.x, f.pos.y + 0.1, c.z, 4, 0.5); } G.cam?.shake(0.4);
}
function gather(f, a, df, tg, at) {
  const e = f.ic, u = smooth(df.heart[0], df.heart[1], a.t), P = f.pos; if (a.t < df.at) return;
  e.hx = lerp(e.fx, e.to[0], u); e.hz = lerp(e.fz, e.to[1], u); if (a.t < df.grow[0]) { P.x = e.hx; P.z = e.hz; f.vel.x = f.vel.z = 0; f.yaw = f.yawTo(tg); }
  /* what is left of the horse gets up off the floor, seven pieces of it, and any heap still lying: and the lines they will take */
  if (at(1.0)) { const R = rng(f.id + ':comers:' + S.w.day); for (let i = 0; i < 7; i++) { const b = i / 7 * TAU + R.range(-0.3, 0.3), r = R.range(1.2, 4.5), [x, z] = hold(f, e.fx + Math.sin(b) * r, e.fz + Math.cos(b) * r, IC.arena + 0.6); e.comers.push({ x, z, y: ground(f, x, z), tx: e.to[0], tz: e.to[1], u: -1, s: i, lift: 0, wait: df.home - 1.0 + (i % 3) * 0.16, v: 14 / Math.max(3, Math.hypot(x - e.to[0], z - e.to[1])), hit: new Set() }); } say('ic_sing', _c.set(e.to[0], P.y, e.to[1]), 0.9); }
  if (a.t > 1.0 && a.t < df.home + 0.4) { for (const q of e.comers) if (q.u < 0) e.lanes.push({ x0: q.x, z0: q.z, x1: q.tx, z1: q.tz, y: P.y, w: 0.75, k: 1.4 * smooth(1.05, 1.5, a.t) }); }
  if (at(df.home)) { say('ic_throw', P, 1); e.heaps.length = 0; e.form = 'man'; f.anim.show('man'); f.height = 3.0; e.pc = [0, 1, 2].map((i) => { const lost = e.lost.horse[i]; f.anim.piece(i, lost ? 0 : 1, 'man'); return lost ? 0 : IC.piece; }); }
  if (a.t >= df.grow[0]) { const g = smooth(df.grow[0], df.grow[1], a.t), v = clamp((a.t - df.grow[0]) / (df.grow[1] - df.grow[0]), 0, 1); f.anim.grow = 1; /* up out of a pool of its own melt, and frozen from the feet as it comes: as the horse does from its own (ice-body.js, `RISE_V`; Session 3967) */ f.anim.wet = { floor: P.y, sink: 3.1 * (1 - smooth(0, 0.72, v)), front: lerp(-0.4, 3.6, smooth(0.4, 1, v)) }; e.heart = Math.max(0, 1 - g * 1.4); f.radius = lerp(0.05, 0.66, g); if (at(df.grow[0] + 0.05)) say_('ic_break', f, 0.9); if (G.fx && Math.random() < 0.7) G.fx.soft.emit(P.x + (Math.random() - 0.5), P.y + Math.random() * 2, P.z + (Math.random() - 0.5), 0, 0.6, 0, 0.8, 0.2, 0.85, 0.95, 1, 0.14, 0, 1, 0.8); }
  if (at(df.grow[1])) { f.anim.grow = 1; f.anim.wet = null; f.radius = 0.66; f.iframe = false; e.gathering = false; e.heart = 0; e.spinesT = G.t + 1.2; e.thrustT = G.t; say_('ic_wake', f); if (G.fx) ringOut(f, P.x, P.y + 0.1, P.z, 3, 0.5); }
}

let heard = false;
function onHit(att, tgt, dmg, def) { if (tgt && tgt.type === 'ice' && tgt.ic && !tgt.dead && att && def) wear(tgt, att, dmg, def); }
/* what a Foe of this kind is given beside what every foe has (actors/foes.js, the constructor) */
const mid = (f, o) => o.set(f.pos.x, f.pos.y + f.height * 0.6, f.pos.z);   /* its middle, whatever is locked on */
export function attachIce(f, T) {
  if (!heard) { heard = true; G.on('hit', onHit); }
  f.ic = { form: 'horse', phase2: false, gathering: false, woke: false, pc: [IC.piece, IC.piece, IC.piece], lost: { horse: [], man: [] }, spines: [], marks: [], heaps: [], comers: [], debris: [], ice: [], lanes: [], rings: [], slid: new Set(), swung: new Map(), n: 0, heart: 0, hx: 0, hz: 0, callT: -9, chargeT: -9, volleyT: -9, spinesT: -9, thrustT: -9, force: null, forceT: -9, F: fittings() };
  f.rig = buildIce(); f.anim = new IceAnim(f.rig, f, T); f.heavies = false;
  f.anim.onStep = (k) => { say('ic_hoof', f.pos, k); if (Math.random() < 0.18) say('ic_creak', f.pos, 0.4); };
  /* down: it kneels, and then there is only ice on the floor, and in a little while not that */
  const die = f.onDie.bind(f); f.onDie = (from, kx, kz) => { const e = f.ic; e.spines.length = e.marks.length = e.lanes.length = e.comers.length = 0; for (const o of e.slid) o.slick = 0; e.slid.clear(); f.anim.wet = null; if (e.gathering) { e.gathering = false; e.heart = 0; f.anim.grow = 0; } die(from, kx, kz); f.vel.x *= 0.3; f.vel.z *= 0.3; };
  const upd = f.anim.update.bind(f.anim); f.anim.update = (dt, s) => {
    if (s.mode === 'dead') { if (s.u < 1.05) upd(dt, { ...s, mode: 'stagger' }); f.rig.u.uWhite.value = smooth(0, 1, s.u); if (s.u >= 1.05 && f.ending.done && f.anim.grow > 0) { f.anim.grow = 0; f.anim.show(f.anim.form); say('ic_shatter', f.pos, 1); const c = mid(f, new V3()); debris(f, c.x, f.pos.y + 1.2, c.z, 60, 5, 1.1); if (G.fx) G.fx.burst(c, COLD, 50, 6, 0.11); } tick(f, dt, true); return; }
    f.rig.u.uWhite.value = 0; upd(dt, s);
  };
  /* what can be struck off it can be chosen while it is locked, and its body again (actors/lockon.js; Session 3857). Nothing chosen, it is marked as it always was: `aimAt` is there only for a piece */
  const at = new V3(); f.whole = (o) => mid(f, o); f.centre = (o) => (f.aimAt ? o.copy(f.aimAt) : mid(f, o));
  f.parts = [0, 1, 2].map((i) => ({ id: 'piece' + i, what: 'a piece', at: (o) => { if (f.ic.gathering || f.ai !== 'fight') return false; if (!(f.ic.pc[i] > 0)) return null; f.anim.probe(i, 1, o); return true; } }));
  /* a shot and a blade are met by its body as they always were; and, sent at a piece that was chosen, by that piece, which may stand out beyond it */
  f.within = (x, y, z, pad = 0) => (Math.hypot(f.pos.x - x, f.pos.z - z) <= f.radius + pad && y >= f.pos.y - 0.1 && y <= f.pos.y + f.height + 0.12) || f.also(x, y, z, pad);
  f.also = (x, y, z, pad = 0) => { const h = f.aimAt && G.lock && G.lock.chosen(f); if (!h) return false; for (let j = 0; j < 3; j++) { f.anim.probe(+h.id.slice(5), j, _c); if (Math.hypot(_c.x - x, _c.y - y, _c.z - z) < 0.3 + pad) return true; } return false; };
  const posed = f.anim.update; f.anim.update = (dt, s) => { posed(dt, s); if (!(G.lock && G.lock.chosen(f, at))) f.aimAt = null; else if (f.aimAt) f.aimAt.lerp(at, 1 - Math.exp(-14 * dt)); else f.aimAt = at.clone(); };
  /* it goes white, and then to water from the head down, and the last of it bursts (fx/unmake.js; Session 3968) */
  comesApart(f, { school: 'water', world: true, along: [0, -1, 0], wait: 1.05, secs: 1.75, stays: true });
  const reset = f.reset.bind(f); f.reset = () => { calm(f); f.aimAt = null; reset(); };
  const dispose = f.dispose.bind(f); f.dispose = () => { sweepUp(f); const F = f.ic.F; F.g.parent?.remove(F.g); F.shards.geometry.dispose(); F.lanes.geometry.dispose(); F.rings.geometry.dispose(); F.heart.geometry.dispose(); F.heart.material.dispose(); for (const I of [F.shards, F.flats, F.lanes, F.rings]) { I.material.dispose(); I.dispose(); } f.anim.dispose(); dispose(); if (G.boss === f) G.boss = null; dropArena(); };
}
ICE.think = mind;
