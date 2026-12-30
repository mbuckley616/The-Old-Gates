/* global THREE */
/* The ring of shields (Session 4016; the Mark, piece 14). docs/regions/the-mark.md: "Captains who fight you one to one, inside a ring of shields that
   pushes you back in." The people are after OG-025's Markmen, in this game's own drawing: fur over the shoulder, wool and hide, braids, round shields.

   THE TERMS, which are shown and never told. Nine stand in a ring with a gap toward you and beat on their shields, slowly; a captain stands in the middle
   and looks at you. Nobody comes. Walk in at the gap and there are `LEAVE` seconds, quicker beats, in which you may walk out as you came. Then the gap shuts.
   Strike the captain, or stand up to them, and it shuts at once. Arrows from outside are taken on the captain's shield: this is not that kind of fight.
   THE RING does not hurt. Whoever is driven on to it is shoved off again, into the middle, a step off their balance; so ground is what is fought for.
   THE CAPTAIN. A cut and a cut back; a chop that comes down once and heavily, that no parry turns; a run with the shield from across the ring, which throws you on to the
   shields, which throw you back; and a guard: behind it for a moment, and whoever strikes the shield is answered at once, so wait, or break it with a
   heavy blow. With a third of him gone the shield is flung away and one of the ring throws him his great axe, over their heads; from there the fight is mark-wild-axe.js (Session 4081), and his mind mark-wild-fury.js: he hunts, in chains of three to five (Session 4107).
   And the ring is in it: it steps back to give the axe room and in again after, beats quicker while he is at you and not at all while the axe hangs over his head, and one of them
   goes down on a knee for him to leap from. Under a third of his health they roar him on without leaving off. When it is over the beating stops, the shields are grounded, and the ring opens.
   Go over their heads, and they stand as they stood. First guesses, every number
   SEVEN CAPTAINS (Session 4103; world/mark-captains.js says which of them stands today, and mark-ring-men.js is how the others fight). What is the ring's own is here, and what is one man's is his: this file still has
   Gunnar's, who takes the great axe. Of a man the ring asks only for `f.cp`, his mind: `half` (he fights in a second way now, and the ring closes in), `quick` (they beat quicker while he is at it), `man` (one of them kneels
   for him), and of a blow `two` (it wants room), `hush` and `stuck` (they stop, or go slowly). `fit(f)` gives any of them the terms.
   NOBODY DIES IN IT. A captain beaten goes down on a knee and gives his token (`won`); and you, beaten, are on yours, and are told to come back tomorrow (`spare`, asked by Player.onDie; it costs the day and nothing more).
   They stand there from nine to four, under their own flag, and at any other hour the ring is trodden snow */
import { G, say } from '../game/ctx.js';
import { MOVES } from '../game/moves.js';
import { HumanAnim } from '../actors/anim.js';
import { person } from '../actors/people.js';
import { heldItem } from '../actors/rig.js';
import { Builder, tuft, lay, shade, mix, norm, keptShape } from '../actors/builder.js';
import { lambert } from '../render/shared.js';
import { clearBlow, parking, pressed, answered, clearingDue, cleared } from '../actors/clearing.js';
import { AXE, acting, turned, edged } from './mark-wild-axe.js';
import { FURY, SPENT, costs, hunting, swinging, wield } from './mark-wild-fury.js';   /* his mind with the great axe (Session 4107) */
import * as Land from './land.js';
import * as C from './mark-captains.js';
import { Talk } from '../game/quests.js';
import { startTalk } from '../game/play.js';
import { S } from '../game/state.js';
import { SAY } from './mark-captains-talk.js';
import { angDelta, clamp, damp, dampAngle, rng, sat, TAU } from '../core/util.js';

export const RING = { r: 8.6, close: 7.1, men: 9, gap: 1.0, leave: 3.2, hear: 60, shove: 7.5, half: 0.66, room: 0.8, quick: 0.46, roar: 0.33, out: 4.5, beat: [2.6, 0.95, 1.5] };
export const slow = (keys, wind, extra) => keys.map((q) => { const c = q.slice(); c[0] = q[0] <= wind ? q[0] * (wind + extra) / wind : q[0] + extra; return c; });
const K = { chop: MOVES.chop.keys, hack: MOVES.hack.keys, fell: MOVES.fell.keys, thrust: MOVES.thrust.keys };
const base = { sfx: 'swing_light', stop: 0.06, range: 2.5 };
const CUT = { ...base, name: 'cp_cut', keys: slow(K.chop, 0.3, 0.28), dur: 1.3, hit: [0.58, 0.72], link: 0.86, dmg: 1, post: 1.1, lunge: [0.46, 0.66, 1.4], tell: 0.58 };
const BACK = { ...base, name: 'cp_back', keys: slow(K.hack, 0.27, 0.24), dur: 1.25, hit: [0.51, 0.66], link: 0.8, dmg: 1, post: 1.1, lunge: [0.4, 0.6, 1.3], tell: 0.51 };
const DROP = { ...base, name: 'cp_drop', keys: slow(K.fell, 0.36, 0.56), dur: 2.1, hit: [0.92, 1.06], dmg: 1.8, post: 2.4, lunge: [0.8, 1.02, 2.6], tell: 0.92, range: 3.8, minRange: 1.6, big: true, heavy: true, parry: false, sfx: 'swing_heavy', stop: 0.1 };
/* the run with the shield: `noHit`, laid before the captain from `hit[0]` to `hit[1]` by `bash` */
const RUSH_HIT = { name: 'cp_rush', dmg: 0.75, post: 1.5, big: true, unblockable: true, parry: false, stop: 0.1 };
const RUSH = { ...base, name: 'cp_rush', keys: slow(K.thrust, 0.18, 0.6), dur: 1.9, noHit: true, hit: [0.8, 1.12], left: [0.02, 1.3, -0.5], dmg: 0.75, post: 1.5, lunge: [0.78, 1.12, 6.4], tell: 0.8, range: 9, minRange: 3.6, big: true, unblockable: true, parry: false, voice: 0.7 };
const ANSWER = { ...CUT, name: 'cp_answer', keys: slow(K.hack, 0.27, 0.1), hit: [0.37, 0.52], dur: 1.05, link: undefined, lunge: [0.26, 0.46, 1.7], tell: 0.37, dmg: 1.1 };
const { WRENCH, VAULT, WHIRL, TAKES } = AXE;
export const CUTS = { CUT, BACK, DROP, RUSH, ANSWER, ...AXE };
const PARKED = { within: 2.4, swung: 1.6, secs: 6, cools: 1, again: 6 }, THROWN = { fling: 9, up: 3.6, lie: 0.35, rise: 1 };
/* `wait`: seconds between runs of blows, with the shield (with the axe: FURY, mark-wild-fury.js); `guard`: how long behind it, and how often; `chance` of answering a flask */
export const CAP = { wait: [0.5, 1.1], guard: [1.2, 1.9], often: 0.34, rate: 1.05, sees: 0.12 };
const RUNS = [[[CUT], 1], [[CUT, BACK], 3], [[DROP], 1.6]];
/* how long he runs for a shield before he thinks better of it, and how near it he leaps from */
const SPRING = { secs: 1.6, near: 0.9, far: 8.5 };
export const pickOf = (r, L) => { let t = 0; for (const [, w] of L) t += w; let q = r() * t; for (const [v, w] of L) if ((q -= w) <= 0) return v; return L[0][0]; };

/* ---------------- how they look ---------------- */
const LOOK = { eyes: 0x5d7690, armour: undefined, trousers: 0x3a342c, boots: 0x3b2e22, leather: 0x4a3423, trim: 0x8a6d44, bracer: 0x4a3423, limb: 1.04, brawn: 1, neck: 1.24, headScale: 1.23, mass: 0.68, span: 1.09, shoulders: 1.1 };
export const LOOKS = [
  { ...LOOK, skin: 0xd6a88c, hair: 0x9a5a2c, hairStyle: 'long', beard: 0x9a5a2c, beardFull: true, tunic: 0x4d5a66, sleeve: 0x414d58, bulk: 1.18, shoulders: 1.12 },
  { ...LOOK, skin: 0xdcb498, hair: 0xc7a468, hairStyle: 'tail', tunic: 0x6e3a2a, sleeve: 0x5d3226, bulk: 1.02, shoulders: 1.05 },
  { ...LOOK, skin: 0xb98a68, hair: 0x3c2a1e, hairStyle: 'short', beard: 0x3c2a1e, beardFull: true, tunic: 0x5e5340, sleeve: 0x4f4636, helm: 'nasal', helmC: 0x6a6e72, bulk: 1.2, shoulders: 1.14 },
  { ...LOOK, skin: 0xdab094, hair: 0xb3a386, hairStyle: 'bun', tunic: 0x3f4f4a, sleeve: 0x36443f, bulk: 1.04, shoulders: 1.06 },
  { ...LOOK, skin: 0xd4a688, hair: 0xb98a50, hairStyle: 'long', beard: 0xb98a50, beardFull: true, tunic: 0x71603f, sleeve: 0x625336, bulk: 1.14, shoulders: 1.1 },
];
export const LIKE = { ...LOOK, eyes: 0x7f93a3, skin: 0xcda084, hair: 0x5a2f1c, hairStyle: 'tail', beard: 0x6a3a22, beardFull: true, tunic: 0x7a2c22, sleeve: 0x4a2a22, armour: 0x4b3a2b, bracer: 0x3a2c20, gauntlet: 0x3a2c20, trousers: 0x2e2a26, bulk: 1.34, shoulders: 1.3, limb: 1.16, brawn: 1, mass: 1.1, neck: 1.28, headScale: 1.24 };
/* Gunnar himself: as wide in the shoulder as any of them, and hard rather than round (Session 4107) */
const GUNNAR = { ...LIKE, bulk: 1.16, shoulders: 1.36, mass: 0.8 };
/* a hide worn over the shoulders, hair out: for each a colour of its own. One made shape a colour, hung on the chest */
export const HIDES = [[0x6b5a48, 0x3c3128], [0x8b8478, 0x4e4a45], [0x4a3a2c, 0x2a211a], [0x9a958a, 0x3a3633]];
function* hide([fur, dark], big) {
  const B = new Builder([['root', null, 0, 0, 0]]), R = rng('mw:hide:' + fur), w = ['root', 1], W = big ? 0.32 : 0.25;
  /* a collar of it, and a fall down the back to the belt */
  for (let k = 0; k < (big ? 420 : 280); k++) {
    const a = R() * TAU, up = R(), x = Math.cos(a) * (0.1 + (W - 0.06) * up), z = Math.sin(a) * (0.1 + 0.08 * up) + 0.02, y = 0.27 - 0.13 * up * up - (z < -0.06 ? 0.04 : 0), n = norm([Math.cos(a), 0.7 - up * 0.3, Math.sin(a) * 1.1]), c = shade(mix(dark, fur, R()), 0.85 + R() * 0.3);
    tuft(B, [x, y, z], n, lay(n, [Math.cos(a) * 0.7, -1, Math.sin(a) * 0.5], 0.25), 0.09 + R() * 0.08, 0.022, shade(c, 0.62), c, w);
  }
  for (let k = 0; k < (big ? 330 : 200); k++) { const v = R(), u = (R() * 2 - 1) * (1 - v * 0.3), c = shade(mix(dark, fur, Math.abs(u) < 0.2 ? R() * 0.3 : R()), 0.85 + R() * 0.3), n = norm([u * 0.5, 0.1, 1]); tuft(B, [u * W * 0.85, 0.17 - v * (big ? 0.6 : 0.42), 0.17 + (big ? 0.03 : 0) - v * 0.02], n, lay(n, [u * 0.2, -1, 0.2], 0.12), 0.12 + R() * 0.08, 0.026, shade(c, 0.62), c, w); }
  yield; const g = B.geometry(), nor = g.attributes.normal; for (const [at, v] of B.lit) for (let i = 0; i < 3; i++) nor.setXYZ(at + i, v[0], v[1], v[2]); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); return g;
}
/* a round shield: planks with a painted field, a rim of hide, an iron boss and four bars. +x is its face, as every shield's is (actors/rig.js) */
const PAINT = [[0x7a2c22, 0xb9a88a], [0x3c4d5c, 0xa8a294], [0x6a5a38, 0x2f2a24], [0x3b4a40, 0xb59a5c]];
export function roundShield(i, big) {
  const g = new THREE.Mesh(keptShape('markshield' + i, function* () {
    const p = [], c = [], n = 24, A = new THREE.Color(), put = (v, hex, k) => { A.set(hex).multiplyScalar(k); for (const q of v) { p.push(...q); c.push(A.r, A.g, A.b); } }, rim = 0.4, at = (r, a, x) => [x, Math.sin(a) * r, Math.cos(a) * r], bulge = (r) => 0.055 * (1 - (r / rim) ** 2);
    const R = [0, 0.13, 0.25, 0.365, 0.4], [f0, f1] = PAINT[i];
    for (let j = 0; j < 4; j++) for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, r0 = R[j], r1 = R[j + 1], hex = j === 3 ? 0x4a3423 : (Math.floor(k / 3) % 2) === 0 ? f0 : f1, w = 0.86 + 0.24 * ((k * 7 + j * 3) % 5) / 5; const q = [at(r0, a, bulge(r0)), at(r0, b, bulge(r0)), at(r1, b, bulge(r1)), at(r1, a, bulge(r1))]; put([q[0], q[2], q[1], q[0], q[3], q[2]], hex, w); const u = q.map((v) => [v[0] - 0.022, v[1], v[2]]); put([u[0], u[1], u[2], u[0], u[2], u[3]], 0x6d5a45, w * 0.8); }
    for (let k = 0; k < n; k++) { const a = k / n * TAU, b = (k + 1) / n * TAU, q = [at(rim, a, 0.004), at(rim, b, 0.004), at(rim, b, -0.022), at(rim, a, -0.022)]; put([q[0], q[2], q[1], q[0], q[3], q[2]], 0x3a2819, 1); }
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, b = (k + 1) / 10 * TAU, q = (r, a, x) => at(r, a, x); for (const [r0, x0, r1, x1, s] of [[0.1, 0.045, 0.075, 0.09, 0.9], [0.075, 0.09, 0, 0.115, 1.15]]) put([q(r0, a, x0), q(r1, b, x1), q(r0, b, x0), q(r0, a, x0), q(r1, a, x1), q(r1, b, x1)], 0x7f858c, s); }
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4, t = 0.014, u = [Math.sin(a), Math.cos(a)], s = [u[1] * t, -u[0] * t], e = (r, m) => [bulge(r) + 0.007, u[0] * r + s[0] * m, u[1] * r + s[1] * m]; put([e(0.1, 1), e(0.38, 1), e(0.38, -1), e(0.1, 1), e(0.38, -1), e(0.1, -1)], 0x5a5f66, 1); }
    yield; const G2 = new THREE.BufferGeometry(); G2.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G2.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); G2.computeVertexNormals(); return G2;
  }), furMat()); g.castShadow = true; g.scale.setScalar(big ? 1.12 : 1); g.userData.kind = 'shield'; return g;
}
let FUR = null; export const furMat = () => FUR || (FUR = lambert({ vertexColors: true }, { key: 'markhide' }));
export function wear(rig, i, big) { const m = new THREE.Mesh(keptShape('markhide' + i + (big ? 'b' : ''), () => hide(HIDES[i], big)), furMat()); m.castShadow = true; rig.bones.chest.add(m); return m; }

/* whose day it is: their colours and their sign, on the pole beside the gap (the pole is mark-wild.js's). The signs are drawn on a cloth one wide and `H` deep, and nothing is written on it */
const CLOTH = 2.3, WIDE = 1.15; export const POLE = { turn: 0.62, r: 11.2, h: 4.5, looks: 0.65 /* (between the gap and the way most come to it) */ };
function cloth({ id, c, q, sign }) {
  const g = keptShape('markflag:' + id, () => {
    const p = [], k = [], A = new THREE.Color(), n = 7, bend = (y) => 0.05 * Math.sin(y * 2.6), poly = (L, hex, w, d) => { A.set(hex).multiplyScalar(w); for (let i = 1; i < L.length - 1; i++) for (const v of [L[0], L[i], L[i + 1]]) { p.push(v[0] * WIDE, v[1], d + bend(v[1])); k.push(A.r, A.g, A.b); } }, cut = (L, hex, w) => { for (const d of [-0.012, 0.012]) poly(L, hex, w, d); };
    /* the cloth, in strips so that it hangs in a bend, ending in two tails; and a hem */
    for (let i = 0; i < n; i++) { const a = -i / n * 1.9, b = -(i + 1) / n * 1.9; poly([[-0.5, a], [0.5, a], [0.5, b], [-0.5, b]], c, 1 - (i % 2) * 0.07, 0); for (const s of [-1, 1]) cut([[s * 0.5, a], [s * 0.44, a], [s * 0.44, b], [s * 0.5, b]], q, 0.9); }
    for (const s of [-1, 1]) poly([[0, -1.9], [s * 0.5, -1.9], [s * 0.36, -CLOTH]], c, 0.95, 0);
    const M = [0, -0.95], bar = (x0, y0, x1, y1, t) => { const dx = (x1 - x0) * WIDE, dy = y1 - y0, l = Math.hypot(dx, dy), m = 3; const nx = -dy / l * t / WIDE, ny = dx / l * t; for (let i = 0; i < m; i++) { const u = i / m, v = (i + 1) / m, X = (e) => x0 + (x1 - x0) * e, Y = (e) => y0 + (y1 - y0) * e; cut([[X(u) - nx, Y(u) - ny], [X(v) - nx, Y(v) - ny], [X(v) + nx, Y(v) + ny], [X(u) + nx, Y(u) + ny]], q, 1); } };
    if (sign === 'bars') for (const x of [-0.22, 0, 0.22]) bar(x, -0.55, x, -1.4, 0.055);
    else if (sign === 'wave') for (const y of [-0.62, -0.92, -1.22]) for (let i = 0; i < 6; i++) { const f = (j) => [-0.33 + 0.11 * j, y + 0.075 * Math.sin(j * 1.57)]; bar(...f(i), ...f(i + 1), 0.045); }
    else if (sign === 'ring') for (let i = 0; i < 18; i++) { const f = (j, e) => [Math.cos(j / 18 * TAU) * e / WIDE, M[1] + Math.sin(j / 18 * TAU) * e]; cut([f(i, 0.36), f(i + 1, 0.36), f(i + 1, 0.24), f(i, 0.24)], q, 1); }
    else if (sign === 'peak') { cut([[-0.38, -1.3], [0.06, -1.3], [-0.12, -0.6]], q, 1); cut([[0.0, -1.3], [0.38, -1.3], [0.2, -0.82]], q, 0.85); }
    else for (let i = 0; i < 8; i++) { const f = (j, e) => [Math.cos(j / 16 * TAU + 1.57) * e / WIDE, M[1] + Math.sin(j / 16 * TAU + 1.57) * e]; cut([f(i * 2 - 1, 0.13), f(i * 2, i % 2 ? 0.26 : 0.42), f(i * 2 + 1, 0.13)], q, 1); cut([M, f(i * 2 - 1, 0.13), f(i * 2 + 1, 0.13)], q, 1); }
    const G2 = new THREE.BufferGeometry(); G2.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G2.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); G2.computeVertexNormals(); return G2;
  }), m = new THREE.Mesh(g, furMat()); m.name = 'mark:wild:flag'; m.castShadow = true; return m;
}

/* ---------------- the ring ---------------- */
let live = null;
const ease = (P, w, k) => { P.lw = w; P.lh.set(-0.14 + 0.02 * k, 1.16 + 0.05 * k, -0.4 - 0.03 * k); };
export class Ring {
  constructor(at, seed, face) {
    this.x = at[0]; this.z = at[1]; this.face = face; this.st = 'wait'; this.t = 0; this.r = RING.r; this.near = false; this.beatT = 1; this.hitT = -9; this.shut = 0; this.men = []; this.pushT = -9; this.id = null; this.fall = null;
    const R = rng('mw:ring:' + seed), step = TAU / RING.men;
    for (let i = 0; i < RING.men; i++) {
      const o = { n: i, base: (i + 0.5) * step, look: LOOKS[i % LOOKS.length], sc: 1.09 + R() * 0.06, ph: R() * 6, hide: i % 3, x: 0, z: 0, yaw: 0, vx: 0, vz: 0 }; o.a = this.angle(o, 0); this.men.push(o);
    }
    this.place(0, true);
  }
  /* where in the ring: spread to leave a gap at `face`, and evened out as it shuts */
  angle(o, shut) { const k = (TAU - RING.gap * (1 - shut)) / TAU; return this.face + RING.gap * 0.5 * (1 - shut) + o.base * k; }
  raise() { for (const o of this.men) { if (o.rig) continue; o.rig = person({ ...o.look, scale: o.sc }, {}); wear(o.rig, o.hide, false); o.anim = new HumanAnim(o.rig, { scale: o.sc, r: rng('mw:man:' + o.n) }); o.anim.hold(heldItem(o.n % 3 ? 'axe' : 'sword'), roundShield(o.n % 4)); this.g.add(o.rig.root); o.rig.root.visible = false; } }
  hide() { for (const o of this.men) if (o.rig) o.rig.root.visible = false; }
  place(dt, now) {
    for (const o of this.men) {
      const a = this.angle(o, this.shut), gx = this.x + Math.cos(a) * this.r, gz = this.z + Math.sin(a) * this.r; if (now) { o.x = gx; o.z = gz; }
      const px = o.x, pz = o.z, k = now ? 1 : 1 - Math.exp(-5 * dt); o.x += (gx - o.x) * k; o.z += (gz - o.z) * k; if (dt > 0) { o.vx = (o.x - px) / dt; o.vz = (o.z - pz) / dt; }
      o.a = a; o.yaw = Math.atan2(-(this.x - o.x), -(this.z - o.z));
    }
  }
  to(s) { this.st = s; this.t = 0; }
  dist(p) { return Math.hypot(p.pos.x - this.x, p.pos.z - this.z); }
  get cap() { const f = this.foe; return f && !f.gone && G.foes.includes(f) ? f : (this.foe = G.foes.find((o) => o.id === this.id) || null); }
  /* whoever is to stand there now, by the day and the hour. They come and go while nobody is by to see it */
  muster(d) {
    const row = captainRow(), id = row ? row.id : null; if (id === this.id || this.st === 'shut' || Talk.id || d < 78) return;
    for (const f of G.foes.filter((o) => o.type === 'markcaptain')) { f.release(); f.dispose(); G.foes.splice(G.foes.indexOf(f), 1); const i = G.actors.indexOf(f); if (i >= 0) G.actors.splice(i, 1); if (G.player.target === f) G.player.target = null; }
    this.id = id; this.foe = null; this.to('wait'); if (row && G.muster) G.muster([row]);
  }
  /* he is beaten. His token is had from this moment, and he says so himself when you come near */
  won(f) { this.to('done'); say('mw_wall', f.pos, 0.6); say('stagger', f.pos); if (G.boss === f) G.boss = null; G.hitstop = Math.max(G.hitstop, 0.25); G.cam?.shake(0.4); f.eased = true; f.beatT = G.t; f.told = false; C.win(f.row.who); G.emit('captainDown', f); }
  /* the blow that would have killed you, in here: one knee instead */
  spare(p, from) {
    if (this.fall || this.st !== 'shut' || p !== G.player || !this.cap || this.cap.eased) return false; const f = this.cap;
    p.hp = 1; p.act = null; p.block = false; p.down = null; p.mode = 'move'; p.target = null; p.sneak = p.gliding = p.leaping = false; p.charge = -1; p.post = 0; p.vel.set(0, Math.min(0, p.vel.y), 0); p.rapt = true; YOURS.k = 0; p.knelt = YOURS; p.upT = G.t + 2; G.hitstop = Math.max(G.hitstop, 0.12); G.cam?.shake(0.5); say('stagger', p.pos);
    f.act = null; f.release(); f.eased = true; f.beatT = -9; f.told = true; f.lost = true; if (G.boss === f) G.boss = null; this.to('done'); this.fall = { t: 0, st: 'down' }; C.lose(); say('mw_wall', f.pos, 0.6); return true;
  }
  falling(dt, p) {
    const q = this.fall, f = this.cap; q.t += dt; p.upT = Math.max(p.upT, G.t + 0.5); p.hp = Math.max(1, p.hp); if (p.dead) { p.knelt = null; this.fall = null; return; }
    if (q.st === 'down') { YOURS.k = Math.min(1, YOURS.k + dt / 0.45); p.vel.x = p.vel.z = 0; if (q.t > 1.7) { p.rapt = false; q.st = 'talk'; q.t = 0; if (f) speak(f, 'lost'); } }
    else if (q.st === 'talk') { p.vel.x = p.vel.z = 0; if (!Talk.id) { q.st = 'up'; q.t = 0; p.rapt = true; p.hp = Math.max(p.hp, Math.round(p.hpMax / 3)); } }
    else { YOURS.k = Math.max(0, YOURS.k - dt / 0.7); if (YOURS.k <= 0) { p.knelt = null; p.rapt = false; this.fall = null; } }
  }
  /* the flag of whoever stands today, and none when nobody does */
  flies(d) {
    const row = this.id && C.captain(this.id.split(':')[3]), id = row ? row.id : null; if (id !== this.flown) { this.flown = id; if (this.flag) this.flag.parent?.remove(this.flag); this.flag = null; if (row) { const a = this.face + POLE.turn, x = this.x + Math.cos(a) * POLE.r, z = this.z + Math.sin(a) * POLE.r; this.flag = cloth(row); this.flag.position.set(x, Land.heightAt(x, z) + POLE.h - 0.12, z); this.flag.rotation.y = Math.atan2(Math.cos(this.face + POLE.looks), Math.sin(this.face + POLE.looks)); this.g.add(this.flag); } }
    if (this.flag && d < 60) this.flag.rotation.x = -(0.09 + 0.05 * Math.sin(G.t * 1.3) + 0.02 * Math.sin(G.t * 3.1)); /* (always out from the pole, or the pole stands before its sign) */
  }
  tick(dt, p) {
    if (!p) return; const d = this.dist(p); if (G.zone === 'mark') this.flies(d); if (G.zone === 'mark') this.muster(d); if (this.fall) this.falling(dt, p); if (!this.id) { this.hide(); return; } const f = this.cap, over = !!f && (f.dead || f.eased); if (d > 130 || G.zone !== 'mark') { if (this.tells) { this.tells = false; G.hud?.teach(''); } this.hide(); this.away = true; if (this.st !== 'wait' && d > 40) this.again(); return; }
    this.raise(); this.t += dt; if (over && this.st !== 'done') this.to('done');
    if (!f && this.st !== 'done') this.to('done');   /* beaten before: they stand easy */
    if (f && !over && this.st === 'done') this.again();
    const on = this.st === 'shut', half = on && f && f.cp && f.cp.half, at = on && f && f.cp && (half || f.cp.quick) && f.act ? f.act.def : null, room = half && at && at.two; this.r = damp(this.r, half ? RING.close + (room ? RING.room : 0) : RING.r, room ? 5 : 2.2, dt); this.shut = damp(this.shut, on ? 1 : 0, on ? 7 : 2, dt);
    this.place(dt);
    /* what it costs, on the screen, before the first of them you ever fight: and never again once you have won or lost */
    { const tell = !!f && !over && !on && d < 17 && !p.dead && !Talk.id && !this.fall && !C.beaten().length && !C.everLost(); if (tell !== !!this.tells) { this.tells = tell; G.hud?.teach(tell ? 'Step into the ring, and it closes behind you. If you lose, you only lose the day: come back tomorrow and try again.' : ''); } }
    if (f && !over) {
      const inside = d < this.r - 1.7 && Math.abs(p.pos.y - this.y) < 4;
      if (this.st === 'wait') { if (inside && !p.dead) { this.to('in'); say('mw_beat', p.pos, 1); } }
      else if (this.st === 'in') { if (!inside && d > this.r - 0.6) this.to('wait'); else if (this.t > RING.leave || f.dist(p) < 3.2) this.begin(f); }
      else if (on && (p.dead || d > this.r + RING.out || p.pos.y > this.y + 6)) { if (p.dead) { if (this.t > 0 && !this.lost) this.lost = G.t; if (G.t - this.lost > 3) this.again(); } else this.again(); }
    }
    this.hold(p, dt, on); if (f && !over && f.ai !== 'return') this.keep(f, this.r - 1.6);
    /* the beating: slow, quicker while you may still go, and with the fight */
    const hush = at && at.hush, run = at && !hush && !at.stuck, roar = half && !over && !f.dead && f.hp < f.hpMax * FURY.third; if (roar && !this.roar) { say('mw_wall', f.pos, 1); say('bellow', f.pos, 0.9); G.cam?.shake(0.15); } this.roar = roar;   /* under a third of him they roar him on, and do not leave off */
    if (hush) { this.quiet = true; this.beatT = 0.5; } else if (this.quiet) { this.quiet = false; this.beatT = 0; }   /* they hold their breath while it hangs there; and it comes down, and all of them at once */
    if (run || roar) this.beatT = Math.min(this.beatT, roar ? RING.roar : RING.quick);
    this.beatT -= dt; if (this.st !== 'done' && this.beatT <= 0 && d < RING.hear) { this.beatT = RING.beat[this.st === 'wait' ? 0 : this.st === 'in' ? 1 : 2] * (half ? roar ? RING.roar / RING.beat[2] : run ? RING.quick / RING.beat[2] : 0.7 : 1); this.hitT = G.t; say('mw_beat', _p.set(this.x, this.y + 1.2, this.z), this.st === 'wait' ? 0.75 : 0.9); }
    if (d < 75) this.draw(dt, p, f, on); else this.hide();
  }
  begin(f) { if (this.st === 'shut') return; this.to('shut'); this.lost = 0; this.beatT = 0; f.aggro(true); say('bellow', f.pos, 1); say('mw_wall', f.pos, 0.7); }
  again() { this.to('wait'); this.lost = 0; const f = this.cap; if (f && !f.dead && !f.eased) { f.reset(); f.release(); } }
  keep(f, r) { const x = f.pos.x - this.x, z = f.pos.z - this.z, l = Math.hypot(x, z); if (l > r) { f.pos.x -= x / l * (l - r); f.pos.z -= z / l * (l - r); } }
  /* you, and they: in the fight nobody goes through; before and after it each of them is only somebody to walk round */
  hold(p, dt, on) {
    if (p.dead || p.pos.y > this.y + 4) return; const x = p.pos.x - this.x, z = p.pos.z - this.z, l = Math.hypot(x, z) || 1, in0 = this.r - 0.75;
    if (on && l > in0 && l < this.r + 2.6) {
      const nx = x / l, nz = z / l; p.pos.x -= nx * (l - in0); p.pos.z -= nz * (l - in0); const v = p.vel.x * nx + p.vel.z * nz; if (v > 0) { p.vel.x -= nx * v; p.vel.z -= nz * v; }
      const q = p.down; if (q && q.phase === 'thrown') { q.vx = -nx * 4; q.vz = -nz * 4; }
      if (G.t - this.pushT > 0.8) { this.pushT = G.t; this.pushA = Math.atan2(nz, nx); say('mw_wall', p.pos, 1); G.cam?.shake(0.28); G.emit('ringed', p, this); if (!p.down) { p.anim.flinch(-nx, -nz, 1.2); if (p.mode === 'roll') { p.mode = 'move'; p.u = 0; p.iframe = false; } } }
    }
    if (G.t - this.pushT < 0.3 && !p.down) { const nx = x / l, nz = z / l, k = RING.shove * (1 - (G.t - this.pushT) / 0.3); p.vel.x = damp(p.vel.x, -nx * k, 14, dt); p.vel.z = damp(p.vel.z, -nz * k, 14, dt); }
    if (!on) for (const o of this.men) { const a = p.pos.x - o.x, b = p.pos.z - o.z, m = Math.hypot(a, b); if (m < 0.75 && m > 1e-3) { p.pos.x += a / m * (0.75 - m); p.pos.z += b / m * (0.75 - m); } }
  }
  draw(dt, p, f, on) {
    const easy = this.st === 'done', hb = sat(1 - (G.t - this.hitT) / 0.28), look = f && !f.dead ? f.pos : p.pos;
    for (const o of this.men) {
      const y = Land.heightAt(o.x, o.z), A = o.anim, s = o.s || (o.s = { vy: 0, mode: 'move', u: 0, action: null, look: new THREE.Vector3(), fall: 0 }); o.rig.root.visible = true;
      let da = on ? Math.abs(angDelta(this.pushA ?? 9, o.a)) : 9; const jolt = G.t - this.pushT < 0.4 && da < 0.6 ? 1 : 0;
      const kn = o.knee = damp(o.knee || 0, f && f.cp && f.cp.man === o && on ? 1 : 0, 9, dt), inn = 0.55 * kn / this.r; s.x = o.x - (o.x - this.x) * inn + (jolt ? (o.x - this.x) / this.r * -0.25 : 0); s.z = o.z - (o.z - this.z) * inn + (jolt ? (o.z - this.z) / this.r * -0.25 : 0); s.y = y; s.yaw = o.yaw; s.vx = o.vx; s.vz = o.vz; s.armed = !easy; s.block = on; s.alert = on;
      s.look.set(look.x, look.y + 1.5, look.z); if (this.st === 'wait' || this.st === 'in') s.look.set(p.pos.x, p.pos.y + 1.5, p.pos.z);
      const n = o.n, bk = hb * (0.8 + 0.2 * Math.sin(n * 9)); s.gesture = easy ? null : kn > 0.03 ? (P) => { P.crouch = 0.46 * kn; P.lean = 0.3 * kn; P.lw = 1; P.lh.set(-0.1, 0.92, -0.5); P.rw = 0.8; P.rh.set(0.3, 0.7, -0.2); P.rd.set(0.2, -0.5, -0.8); } : on ? (bk > 0.02 && !jolt ? (P) => { P.rw = 0.8 * bk; P.rh.set(0.06, 1.24, -0.56); P.rd.set(-0.6, 0.4, -0.6); } : null) : (P) => { ease(P, 0.85, bk); P.rw = 0.9; P.rh.set(0.25 - 0.06 * bk, 1.08 + 0.08 * bk, -0.44 - 0.06 * bk); P.rd.set(-0.3 - 0.5 * bk, 0.62 - 0.2 * bk, -0.72); };
      A.update(dt, s);
    }
  }
}
const _p = new THREE.Vector3(), _t = new THREE.Vector3();
export function makeRing(o) { live = new Ring(o.at, o.id, o.face); live.g = o.group; /* the piece's own, so that they go when the region does */ { const row = captainRow(); live.id = row ? row.id : null; } live.y = Land.heightAt(...o.at); return live; }
export const ring = () => live;
/* the table of enemies has been made again, and he with it */
G.on('foes', (add) => { if (!add && live && G.region === 'mark') { const f = G.foes.find((o) => o.type === 'markcaptain'); live.id = f ? f.id : null; live.foe = null; if (live.fall) { live.fall = null; if (G.player) { G.player.knelt = null; G.player.rapt = false; } } if (live.st !== 'wait') live.to('wait'); } });
G.ringOfShields = { spare: (p, from) => !!live && G.zone === 'mark' && live.spare(p, from) };

/* ---------------- one knee ---------------- */
const down = (give) => ({ kind: 'knee', k: 0, h: 0, give, pose(P, an, e, h, hy) {
  const br = Math.sin(an.t * 3.4), g = this.give; an.f0.set(0.12, 0.12, 0.34); an.f1.set(-0.16, 0.085, -0.3); P.rw = 1; P.lw = 1; P.lh.set(-0.24, g ? 0.98 : 0.66, g ? -0.36 : -0.4); P.rh.set(0.36, 0.72, -0.2); P.rd.set(0.05, -0.93, -0.36); P.twist = g ? 0.1 : 0; P.lean = 0.3 - 0.16 * g + br * 0.03 * e; P.head = g ? -0.1 : 0.3; return hy + (0.5 + br * 0.005 - hy) * e;
} });
const YOURS = down(0);
/* what every captain keeps, whoever he is */
export function fit(f) {
  f.eased = !!f.row.eased; f.told = true; f.lost = C.lost(); f.knee = down(1);
  /* until it has begun, nothing reaches them: a shaft from outside is taken on the shield */
  f.meets = () => { const g = ring(); return f.eased || (!!g && g.id === f.id && g.st !== 'shut'); };
  f.onDie = () => { const g = ring(); if (f.eased) { f.hp = Math.max(1, f.hp); return; } f.hp = 1; f.act = null; f.release(); f.mode = 'move'; f.block = false; f.vel.set(0, 0, 0); f.cp.seq.length = 0; f.cp.man = f.cp.next = null; if (f.cp.chain) f.cp.chain = null; if (g) g.won(f); };
  const up = f.anim.update.bind(f.anim); f.anim.update = (dt, s) => { s.rest = f.knee.k > 0.01 ? f.knee : null; if (s.rest) { s.armed = true; s.block = !!f.anim.shield; } up(dt, s); };
}
const speak = (f, how) => { SAY.f = f; SAY.how = how; startTalk('mark_captain', f); };
/* one who has been beaten, or has beaten you, or was before today was over: he stands there, and has a word for you. True: he has done his thinking */
export function eased(f, dt) {
  if (!f.eased) return false; const p = G.player, d = f.dist(p), t = G.t - (f.beatT ?? -9); f.ai = 'idle'; f.cool = 9; f.block = false; f.aloft = 0; if (f.act) { f.act = null; f.release(); }
  const low = !f.told && t < 20; f.knee.k += ((low ? 1 : 0) - f.knee.k) * (1 - Math.exp(-6 * dt)); if (!f.told && !low) f.told = true;
  if (!f.told && t > 1.7 && d < 5 && !Talk.id && !p.dead && p.grounded && G.control !== false && !G.paused) { f.told = true; speak(f, 'won'); }
  const l = f.distHome(); if (f.told && f.knee.k < 0.1 && l > 0.6 && !Talk.id) f.steer(f.home.x, f.home.z, f.k.walk, dt); else { f.vel.x = damp(f.vel.x, 0, 7, dt); f.vel.z = damp(f.vel.z, 0, 7, dt); if (d < 14) f.yaw = dampAngle(f.yaw, f.yawTo(p), 4, dt); } return true;
}
export const talkSpot = (x, z, y) => ({ id: 'mark:ring:captain', x, z, y, r: 2.6, label: 'Talk to the captain', when: () => { const f = live && live.cap; return !!f && f.eased && f.told && f.distHome() < 2 && !live.fall; }, act: () => { const f = live && live.cap; if (f) speak(f, f.lost ? 'tomorrow' : C.won(f.row.who) === C.today() ? 'after' : 'idle'); } });

/* ---------------- the captain ---------------- */
function bash(f, a) {
  a.hold = null; if (a.did || a.t < RUSH.hit[0] || a.t > RUSH.hit[1]) return;
  if (clearBlow(f, a, f.pos.x + f.fx * 0.9, f.pos.z + f.fz * 0.9, 0.95, RUSH_HIT, THROWN, f.pos.x - f.fx * 2, f.pos.z - f.fz * 2)) { a.did = true; say('mw_wall', f.pos, 1); f.cp.wait = 0.9; }
}
/* the shield goes, and the hand axe; and the other comes to him over the heads of the ring, from whoever is behind him */
function takes(f, a) {
  const d = TAKES, X = f.great; a.hold = null; if (!a.did && a.t >= d.at) { a.did = true; f.shielded = false; f.anim.shield = null; f.shieldM.parent?.remove(f.shieldM); f.anim.item = null; f.hand.parent?.remove(f.hand); say('mw_wall', f.pos, 0.9); G.emit('flung', f); }
  if (a.t >= d.from && a.t < d.caught) {
    if (!a.by) { const g = ring(); a.by = _t.set(f.pos.x - f.fx * 7, f.pos.y + 1.6, f.pos.z - f.fz * 7).clone(); if (g && g.men[0].rig) { let m = 9; for (const o of g.men) { const q = Math.abs(angDelta(Math.atan2(-f.fz, -f.fx), Math.atan2(o.z - f.pos.z, o.x - f.pos.x))); if (q < m) { m = q; a.by.set(o.x, f.pos.y + 1.7, o.z); } } } f.rig.root.parent.add(X); say('swing_heavy', a.by, 0.7); }
    const u = (a.t - d.from) / (d.caught - d.from); f.rig.bones.handR.getWorldPosition(_p); X.position.lerpVectors(a.by, _p, u); X.position.y += 3.2 * u * (1 - u); X.rotation.set(Math.PI / 2 - (1 - u) * TAU, f.yaw, 0, 'YXZ');
  } else if (a.t >= d.caught && !a.got) { a.got = true; arm(f, true); say('block', f.pos, 0.8); G.cam?.shake(0.12); }
}
/* what is in his hands: the axe and the shield, or the great axe */
function arm(f, great) { f.great.parent?.remove(f.great); f.hand.parent?.remove(f.hand); f.great.position.set(0, 0, 0); f.great.rotation.set(0, 0, 0); if (great) { f.shieldM.parent?.remove(f.shieldM); f.anim.shield = null; f.anim.hold(f.great, null); } else f.anim.hold(f.hand, f.shieldM); f.shielded = !great; }
/* the shield he will leap from: one away from you, and not far to run */
function springer(f, g, tg) { let best = null, m = -1e9; const l = f.dist(tg) || 1; for (const o of g.men) { const x = o.x - f.pos.x, z = o.z - f.pos.z, d = Math.hypot(x, z), away = -(x * (tg.pos.x - f.pos.x) + z * (tg.pos.z - f.pos.z)) / (l * (d || 1)), from = Math.hypot(o.x - tg.pos.x, o.z - tg.pos.z); if (d > SPRING.far || from < 6 || from > 13 || away < -0.2) continue; const s = away - d * 0.1; if (s > m) { m = s; best = o; } } return best; }
function think(f, dt, tg, d) {
  if (eased(f, dt)) return true; const m = f.cp, g = ring(); f.cool = 9; if (f.dead) return false;
  if (f.ai !== 'fight' || !tg) { m.seq.length = 0; m.busy = false; m.man = m.next = null; if (f.ai === 'return') return false; f.vel.x = damp(f.vel.x, 0, 7, dt); f.vel.z = damp(f.vel.z, 0, 7, dt); const p = G.player; if (p && f.dist(p) < 40) f.yaw = dampAngle(f.yaw, f.yawTo(p), 3, dt); return true; }
  if (g && g.id === f.id && g.st !== 'shut') g.begin(f);
  f.hpShown = -99; if (!G.boss) G.boss = f; parking(f, tg, d, dt, PARKED); m.wait -= dt; m.guard -= dt;
  const R = (w) => rng('cap:' + f.id + ':' + w + ':' + (m.n++)), start = (mv) => { if (!f.token()) return false; f.begin(mv, tg, d); if (mv.voice) say('bellow', f.pos, mv.voice); return true; }, a = f.act;
  if (a) {
    m.guard = 0; f.turn = KIND.turn; if (a.def === RUSH) bash(f, a); else if (a.def === TAKES) takes(f, a); else { acting(f, a, dt, tg, m); swinging(f, a, dt, tg, m, () => g && springer(f, g, tg), g); if (f.act !== a) return false; }
    if (m.man && a.def === VAULT && a.t > VAULT.up + 0.15) m.man = null;
    if (m.seq.length && a.def.link && a.t >= a.def.link) { const mv = m.seq.shift(); f.release(); if (!start(mv)) m.seq.length = 0; }
    return false;
  }
  f.turn = KIND.turn; f.aloft = 0; if (m.two && f.anim.item !== f.great) arm(f, true);
  if (f.mode !== 'move') { m.man = m.next = m.chain = null; m.seq.length = 0; m.busy = false; m.guard = 0; m.hit = false; return false; }
  if (m.next) { const mv = m.next; m.next = null; m.busy = true; if (f.token()) costs(f, f.begin(mv, tg, d), m); return false; }   /* the axe is in the ice, or you are on the end of it */
  if (m.man) {
    /* at the shields, with his back to you: this is as long a warning as he gives */
    m.runs += dt; const o = m.man, l = Math.hypot(g.x - o.x, g.z - o.z) || 1, x = o.x + (g.x - o.x) / l * 1.75, z = o.z + (g.z - o.z) / l * 1.75; f.gaze = null;
    if (m.runs > SPRING.secs || !g) { m.man = null; return false; }
    if (Math.hypot(x - f.pos.x, z - f.pos.z) > SPRING.near) { f.steer(x, z, FURY.run, dt); return true; } m.busy = true; if (!start(VAULT)) m.man = null; return false;
  }
  if (m.seq.length) { const mv = m.seq.shift(); if (!start(mv)) m.seq.length = 0; else m.busy = true; return false; }
  const reach = d - tg.radius; if (m.two && f.anim.item === f.great) { const pa = tg.act, drinks = !!(pa && pa.def === MOVES.drink && pa.n !== m.drank && pa.t >= CAP.sees); if (drinks) m.drank = pa.n; return hunting(f, m, dt, tg, d, { drinks, hurried: pressed(f, PARKED), whirl: () => { if (reach > WHIRL.range || f.last === WHIRL || !clearingDue(f, PARKED)) return false; cleared(f); m.seq = [WHIRL]; return true; } }); }
  if (m.busy) { m.busy = false; m.wait = R('wait').range(...CAP.wait); if (R('guard')() < CAP.often) { m.guard = R('long').range(...CAP.guard); m.hit = false; } }
  if (!m.two && f.hp < f.hpMax * RING.half) { m.two = m.half = true; f.rate = CAP.rate; m.seq = [TAKES]; return false; }
  if (Math.abs(angDelta(f.yaw, f.yawTo(tg))) > 0.6 || tg.down) return false;
  /* behind the shield: struck there, the answer comes at once */
  if (m.guard > 0) { f.block = true; if (m.hit) { m.hit = false; m.guard = 0; m.seq = [ANSWER]; return false; } if (d < 4) { f.vel.x = damp(f.vel.x, f.fx * 0.9 * (reach > 1.3 ? 1 : 0), 6, dt); f.vel.z = damp(f.vel.z, f.fz * 0.9 * (reach > 1.3 ? 1 : 0), 6, dt); f.yaw = dampAngle(f.yaw, f.yawTo(tg), 7, dt); return true; } return false; }
  if (reach <= 2.4 && f.last !== RUSH && clearingDue(f, PARKED)) { cleared(f); m.seq = [RUSH]; return false; }
  const pa = tg.act; if (pa && pa.def === MOVES.drink && pa.n !== m.drank && pa.t >= CAP.sees && d < 8 && d > 3) { m.drank = pa.n; m.seq = [RUSH]; return false; }
  if (m.wait > 0 && !pressed(f, PARKED)) return false; answered(f);
  if (reach <= CUT.range) m.seq = pickOf(R('run'), RUNS).slice(); else if (d >= RUSH.minRange && reach <= RUSH.range) m.seq = [R('far')() < 0.62 ? RUSH : reach <= DROP.range ? DROP : RUSH];
  return false;
}
G.on('blocked', (tgt) => { if (tgt && tgt.cp) tgt.cp.hit = true; });
function attach(f, T) {
  f.rig = person(GUNNAR, { who: f }); wear(f.rig, 3, true); f.anim = new HumanAnim(f.rig, { scale: f.scale, r: T }); f.shieldM = roundShield(0, true); f.hand = heldItem('axe'); f.great = heldItem('greataxe'); f.anim.hold(f.hand, f.shieldM); f.edge = null; f.shielded = true; f.heavies = false; f.through = 0.6; f.aloft = 0;
  /* a blow in which he goes round is drawn round, feet and all, and one in which he leaves the ground is drawn off it: where he stands and faces, for everybody else, does not change */
  const up = f.anim.update.bind(f.anim); f.anim.update = (dt, s) => { const w = f.cp ? turned(f, dt) : 0, h = f.aloft || 0; s.yaw += w; s.y += h; const A = s.action; s.action = edged(A); up(dt, s); s.action = A; s.yaw -= w; s.y -= h; };
  f.cp = { seq: [], wait: 1.2, guard: 0, n: 0, two: false, half: false, busy: false, hit: false, drank: -1, runs: 0, man: null, next: null, about: 0, chain: null }; wield(f);
  const rs = f.reset.bind(f); f.reset = (...q) => { rs(...q); Object.assign(f.cp, { wait: 1.2, guard: 0, two: false, half: false, busy: false, hit: false, man: null, next: null, about: 0, chain: null, cutT: undefined, rest: undefined, warned: undefined, first: null }); f.cp.seq.length = 0; f.rate = 1; f.aloft = 0; f.turn = KIND.turn; arm(f, false); };
  f.soft = () => (f.act && (f.act.def === WRENCH || f.act.def === SPENT) && f.act.t < f.act.def.free ? FURY.soft : 1);   /* his back is bent over it and both his hands are on it */
  fit(f);
}
export const KIND = { hp: 660, power: 26, posture: 170, armor: 0.2, poise: 1, scale: 1.22, height: 2.2, radius: 0.5, mass: 1.9, walk: 1.5, run: 4.8, fight: 2.5, hurry: 4.8, turn: 6.5, sight: 30, leash: 60, keep: 1.5, gap: [1, 1], moves: [CUT, BACK, DROP, RUSH], staggerDur: 2.1, gold: [30, 45], loot: [], idle: 'stand', name: 'Gunnar, Captain of the Ring', think, attach };
/* THE MAN OF THE DAY. `FIGHTS` is filled by whoever has a man (mark-ring-men.js; the great axe's is here) */
export const FIGHTS = { gunnar: KIND }, PLACE = { at: [740, -320], yaw: 0 };
export function captainRow() {
  if (!S.w || !S.c) return null; const h = G.sky ? G.sky.hour : S.w.hour ?? 12; if (!C.inHours(h)) return null; const day = C.today(), c = C.stands(day); if (!FIGHTS[c.id]) return null;
  return { kind: 'markcaptain', id: `mark:wild:captain:${c.id}:${day}`, who: c.id, x: PLACE.at[0], z: PLACE.at[1], yaw: PLACE.yaw, zone: 'mark', own: FIGHTS[c.id], alone: true, grade: 4, asIs: true, eased: C.won(c.id) === day || C.lost() };
}
