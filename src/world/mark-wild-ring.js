/* global THREE */
/* The ring of shields (Session 4016; the Mark, piece 14). docs/regions/the-mark.md: "Captains who fight you one to one, inside a ring of shields that
   pushes you back in." The people are after OG-025's Markmen, in this game's own drawing: fur over the shoulder, wool and hide, braids, round shields.

   THE TERMS, which are shown and never told. Nine stand in a ring with a gap toward you and beat on their shields, slowly; a captain stands in the middle
   and looks at you. Nobody comes. Walk in at the gap and there are `LEAVE` seconds, quicker beats, in which you may walk out as you came. Then the gap shuts.
   Strike the captain, or stand up to them, and it shuts at once. Arrows from outside are taken on the captain's shield: this is not that kind of fight.
   THE RING does not hurt. Whoever is driven on to it is shoved off again, into the middle, a step off their balance; so ground is what is fought for.
   THE CAPTAIN. A cut and a cut back; a chop that comes down once and heavily, that no parry turns; a run with the shield from across the ring, which throws you on to the
   shields, which throw you back; and a guard: behind it for a moment, and whoever strikes the shield is answered at once, so wait, or break it with a
   heavy blow. At half the shield is flung away, there is an axe for each hand, and the ring takes a step in: the cuts come in threes, and a whirl clears
   whoever stands close. When it is over the beating stops, the shields are grounded, and the ring opens.
   Lose, or go over their heads, and they stand as they stood. First guesses, every number */
import { G, say } from '../game/ctx.js';
import { MOVES } from '../game/moves.js';
import { HumanAnim } from '../actors/anim.js';
import { person } from '../actors/people.js';
import { heldItem } from '../actors/rig.js';
import { Builder, tuft, lay, shade, mix, norm, keptShape } from '../actors/builder.js';
import { lambert } from '../render/shared.js';
import { clearBlow, parking, pressed, answered, clearingDue, cleared } from '../actors/clearing.js';
import * as Land from './land.js';
import { angDelta, clamp, damp, dampAngle, rng, sat, TAU } from '../core/util.js';

export const RING = { r: 8.6, close: 7.1, men: 9, gap: 1.0, leave: 3.2, hear: 60, shove: 7.5, half: 0.5, out: 4.5, beat: [2.6, 0.95, 1.5] };
const slow = (keys, wind, extra) => keys.map((q) => { const c = q.slice(); c[0] = q[0] <= wind ? q[0] * (wind + extra) / wind : q[0] + extra; return c; });
const K = { chop: MOVES.chop.keys, hack: MOVES.hack.keys, fell: MOVES.fell.keys, thrust: MOVES.thrust.keys, cleave: MOVES.cleave.keys };
const base = { sfx: 'swing_light', stop: 0.06, range: 2.5 }, OFF = [-0.3, 1.2, -0.42];
const CUT = { ...base, name: 'cp_cut', keys: slow(K.chop, 0.3, 0.28), dur: 1.3, hit: [0.58, 0.72], link: 0.86, dmg: 1, post: 1.1, lunge: [0.46, 0.66, 1.4], tell: 0.58 };
const BACK = { ...base, name: 'cp_back', keys: slow(K.hack, 0.27, 0.24), dur: 1.25, hit: [0.51, 0.66], link: 0.8, dmg: 1, post: 1.1, lunge: [0.4, 0.6, 1.3], tell: 0.51 };
const DROP = { ...base, name: 'cp_drop', keys: slow(K.fell, 0.36, 0.56), dur: 2.1, hit: [0.92, 1.06], dmg: 1.8, post: 2.4, lunge: [0.8, 1.02, 2.6], tell: 0.92, range: 3.8, minRange: 1.6, big: true, heavy: true, parry: false, sfx: 'swing_heavy', stop: 0.1 };
/* the run with the shield: `noHit`, laid before the captain from `hit[0]` to `hit[1]` by `bash` */
const RUSH_HIT = { name: 'cp_rush', dmg: 0.75, post: 1.5, big: true, unblockable: true, parry: false, stop: 0.1 };
const RUSH = { ...base, name: 'cp_rush', keys: slow(K.thrust, 0.18, 0.6), dur: 1.9, noHit: true, hit: [0.8, 1.12], left: [0.02, 1.3, -0.5], dmg: 0.75, post: 1.5, lunge: [0.78, 1.12, 6.4], tell: 0.8, range: 9, minRange: 3.6, big: true, unblockable: true, parry: false, voice: 0.7 };
const ANSWER = { ...CUT, name: 'cp_answer', keys: slow(K.hack, 0.27, 0.1), hit: [0.37, 0.52], dur: 1.05, link: undefined, lunge: [0.26, 0.46, 1.7], tell: 0.37, dmg: 1.1 };
const WHIRL = { ...base, name: 'cp_whirl', keys: slow(K.cleave, 0.44, 0.56), dur: 2.2, noHit: true, hit: [1.0, 1.1], left: OFF, dmg: 1.35, post: 0, tell: 1, range: 3, r: 2.9, big: true, heavy: true, armor: true, unblockable: true, parry: false, sfx: 'swing_heavy', stop: 0.14, voice: 0.9, guard: { name: 'cp_whirl', dmg: 0.7, post: 0, big: true, unblockable: true, parry: false, stop: 0.1 }, reel: 1 };
const FLING = { ...base, name: 'cp_fling', keys: slow(K.chop, 0.3, 0.6), dur: 1.7, noHit: true, armor: true, hit: [9, 9], at: 0.85, voice: 1 };
export const CUTS = { CUT, BACK, DROP, RUSH, ANSWER, WHIRL, FLING };
const PARKED = { within: 2.4, swung: 1.6, secs: 6, cools: 1, again: 6 }, THROWN = { fling: 9, up: 3.6, lie: 0.35, rise: 1 }, OFFED = { fling: 7, up: 4.5, lie: 0.7, rise: 1.1 };
/* `wait`: seconds between runs of blows, with the shield and without; `guard`: how long behind it, and how often; `chance` of answering a flask */
export const CAP = { wait: [[0.5, 1.1], [0.35, 0.8]], guard: [1.2, 1.9], often: 0.34, rate: 1.08, sees: 0.12 };
const RUNS = [[[[CUT], 1], [[CUT, BACK], 3], [[DROP], 1.6]], [[[CUT, BACK, CUT], 2.4], [[CUT, BACK, DROP], 2], [[BACK, CUT], 1.6], [[WHIRL], 0.8]]];
const pickOf = (r, L) => { let t = 0; for (const [, w] of L) t += w; let q = r() * t; for (const [v, w] of L) if ((q -= w) <= 0) return v; return L[0][0]; };

/* ---------------- how they look ---------------- */
const LOOK = { eyes: 0x5d7690, armour: undefined, trousers: 0x3a342c, boots: 0x3b2e22, leather: 0x4a3423, trim: 0x8a6d44, bracer: 0x4a3423, limb: 1.04, brawn: 1, neck: 1.24, headScale: 1.23, mass: 0.68, span: 1.09, shoulders: 1.1 };
export const LOOKS = [
  { ...LOOK, skin: 0xd6a88c, hair: 0x9a5a2c, hairStyle: 'long', beard: 0x9a5a2c, beardFull: true, tunic: 0x4d5a66, sleeve: 0x414d58, bulk: 1.18, shoulders: 1.12 },
  { ...LOOK, skin: 0xdcb498, hair: 0xc7a468, hairStyle: 'tail', tunic: 0x6e3a2a, sleeve: 0x5d3226, bulk: 1.02, shoulders: 1.05 },
  { ...LOOK, skin: 0xb98a68, hair: 0x3c2a1e, hairStyle: 'short', beard: 0x3c2a1e, beardFull: true, tunic: 0x5e5340, sleeve: 0x4f4636, helm: 'nasal', helmC: 0x6a6e72, bulk: 1.2, shoulders: 1.14 },
  { ...LOOK, skin: 0xdab094, hair: 0xb3a386, hairStyle: 'bun', tunic: 0x3f4f4a, sleeve: 0x36443f, bulk: 1.04, shoulders: 1.06 },
  { ...LOOK, skin: 0xd4a688, hair: 0xb98a50, hairStyle: 'long', beard: 0xb98a50, beardFull: true, tunic: 0x71603f, sleeve: 0x625336, bulk: 1.14, shoulders: 1.1 },
];
const CAPTAIN = { ...LOOK, skin: 0xb98464, hair: 0x5a2f1c, hairStyle: 'tail', beard: 0x6a3a22, beardFull: true, tunic: 0x7a2c22, sleeve: 0x4a2a22, armour: 0x4b3a2b, bracer: 0x3a2c20, gauntlet: 0x3a2c20, trousers: 0x2e2a26, bulk: 1.28, shoulders: 1.22, limb: 1.12 };
/* a hide worn over the shoulders, hair out: for each a colour of its own. One made shape a colour, hung on the chest */
const HIDES = [[0x6b5a48, 0x3c3128], [0x8b8478, 0x4e4a45], [0x4a3a2c, 0x2a211a], [0x9a958a, 0x3a3633]];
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
function roundShield(i, big) {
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
let FUR = null; const furMat = () => FUR || (FUR = lambert({ vertexColors: true }, { key: 'markhide' }));
function wear(rig, i, big) { const m = new THREE.Mesh(keptShape('markhide' + i + (big ? 'b' : ''), () => hide(HIDES[i], big)), furMat()); m.castShadow = true; rig.bones.chest.add(m); return m; }

/* ---------------- the ring ---------------- */
let live = null;
const ease = (P, w, k) => { P.lw = w; P.lh.set(-0.14 + 0.02 * k, 1.16 + 0.05 * k, -0.4 - 0.03 * k); };
export class Ring {
  constructor(at, seed, face) {
    this.x = at[0]; this.z = at[1]; this.face = face; this.st = 'wait'; this.t = 0; this.r = RING.r; this.near = false; this.beatT = 1; this.hitT = -9; this.shut = 0; this.men = []; this.pushT = -9;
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
  tick(dt, p) {
    if (!p) return; const d = this.dist(p), f = this.cap; if (d > 130 || G.zone !== 'mark') { this.hide(); this.away = true; if (this.st !== 'wait' && d > 40) this.again(); return; }
    this.raise(); this.t += dt; if (f && f.dead && this.st !== 'done') { this.to('done'); say('mw_wall', f.pos, 0.6); }
    if (!f && this.st !== 'done') this.to('done');   /* beaten before: they stand easy */
    if (f && !f.dead && this.st === 'done') this.again();
    const on = this.st === 'shut', half = on && f && f.cp && f.cp.two; this.r = damp(this.r, half ? RING.close : RING.r, 2.2, dt); this.shut = damp(this.shut, on ? 1 : 0, on ? 7 : 2, dt);
    this.place(dt);
    if (f && !f.dead) {
      const inside = d < this.r - 1.7 && Math.abs(p.pos.y - this.y) < 4;
      if (this.st === 'wait') { if (inside && !p.dead) { this.to('in'); say('mw_beat', p.pos, 1); } }
      else if (this.st === 'in') { if (!inside && d > this.r - 0.6) this.to('wait'); else if (this.t > RING.leave || f.dist(p) < 3.2) this.begin(f); }
      else if (on && (p.dead || d > this.r + RING.out || p.pos.y > this.y + 6)) { if (p.dead) { if (this.t > 0 && !this.lost) this.lost = G.t; if (G.t - this.lost > 3) this.again(); } else this.again(); }
    }
    this.hold(p, dt, on); if (f && !f.dead && f.ai !== 'return') this.keep(f, this.r - 1.6);
    /* the beating: slow, quicker while you may still go, and with the fight */
    this.beatT -= dt; if (this.st !== 'done' && this.beatT <= 0 && d < RING.hear) { this.beatT = RING.beat[this.st === 'wait' ? 0 : this.st === 'in' ? 1 : 2] * (half ? 0.7 : 1); this.hitT = G.t; say('mw_beat', _p.set(this.x, this.y + 1.2, this.z), this.st === 'wait' ? 0.75 : 0.9); }
    if (d < 75) this.draw(dt, p, f, on); else this.hide();
  }
  begin(f) { if (this.st === 'shut') return; this.to('shut'); this.lost = 0; this.beatT = 0; f.aggro(true); say('bellow', f.pos, 1); say('mw_wall', f.pos, 0.7); }
  again() { this.to('wait'); this.lost = 0; const f = this.cap; if (f && !f.dead) { f.reset(); f.release(); } }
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
      s.x = o.x + (jolt ? (o.x - this.x) / this.r * -0.25 : 0); s.z = o.z + (jolt ? (o.z - this.z) / this.r * -0.25 : 0); s.y = y; s.yaw = o.yaw; s.vx = o.vx; s.vz = o.vz; s.armed = !easy; s.block = on; s.alert = on;
      s.look.set(look.x, look.y + 1.5, look.z); if (this.st === 'wait' || this.st === 'in') s.look.set(p.pos.x, p.pos.y + 1.5, p.pos.z);
      const n = o.n, bk = hb * (0.8 + 0.2 * Math.sin(n * 9)); s.gesture = easy ? null : on ? (bk > 0.02 && !jolt ? (P) => { P.rw = 0.8 * bk; P.rh.set(0.06, 1.24, -0.56); P.rd.set(-0.6, 0.4, -0.6); } : null) : (P) => { ease(P, 0.85, bk); P.rw = 0.9; P.rh.set(0.25 - 0.06 * bk, 1.08 + 0.08 * bk, -0.44 - 0.06 * bk); P.rd.set(-0.3 - 0.5 * bk, 0.62 - 0.2 * bk, -0.72); };
      A.update(dt, s);
    }
  }
}
const _p = new THREE.Vector3(), _d = new THREE.Vector3(), _z = new THREE.Vector3(), _q = new THREE.Quaternion(), _h = new THREE.Quaternion();
export function makeRing(o) { live = new Ring(o.at, o.id, o.face); live.g = o.group; /* the piece's own, so that they go when the region does */ live.id = o.id; live.y = Land.heightAt(...o.at); return live; }
export const ring = () => live;

/* ---------------- the captain ---------------- */
function bash(f, a) {
  a.hold = null; if (a.did || a.t < RUSH.hit[0] || a.t > RUSH.hit[1]) return;
  if (clearBlow(f, a, f.pos.x + f.fx * 0.9, f.pos.z + f.fz * 0.9, 0.95, RUSH_HIT, THROWN, f.pos.x - f.fx * 2, f.pos.z - f.fz * 2)) { a.did = true; say('mw_wall', f.pos, 1); f.cp.wait = 0.9; }
}
function whirl(f, a) { a.hold = null; if (a.did || a.t < WHIRL.hit[0]) return; a.did = true; G.fx?.ring(f.pos.x, f.pos.y, f.pos.z, WHIRL.r, 0xdfe6ee, 0.35); clearBlow(f, a, f.pos.x, f.pos.z, WHIRL.r, WHIRL, OFFED); }
function fling(f, a) { if (a.did || a.t < FLING.at) return; a.did = true; f.shielded = false; f.anim.shield = null; f.shieldM.parent?.remove(f.shieldM); f.axeL.visible = true; say('mw_wall', f.pos, 0.9); G.cam?.shake(0.15); G.emit('flung', f); }
function think(f, dt, tg, d) {
  const m = f.cp, g = ring(); f.cool = 9; if (f.dead) return false;
  if (f.ai !== 'fight' || !tg) { m.seq.length = 0; m.busy = false; if (f.ai === 'return') return false; f.vel.x = damp(f.vel.x, 0, 7, dt); f.vel.z = damp(f.vel.z, 0, 7, dt); const p = G.player; if (p && f.dist(p) < 40) f.yaw = dampAngle(f.yaw, f.yawTo(p), 3, dt); return true; }
  if (g && g.id === f.id && g.st !== 'shut') g.begin(f);
  f.hpShown = -99; if (!G.boss) G.boss = f; parking(f, tg, d, dt, PARKED); m.wait -= dt; m.guard -= dt;
  const R = (w) => rng('cap:' + f.id + ':' + w + ':' + (m.n++)), start = (mv) => { if (!f.token()) return false; f.begin(mv, tg, d); if (mv.voice) say('bellow', f.pos, mv.voice); return true; }, a = f.act;
  if (a) {
    m.guard = 0; if (a.def === RUSH) bash(f, a); else if (a.def === WHIRL) whirl(f, a); else if (a.def === FLING) fling(f, a);
    if (m.seq.length && a.def.link && a.t >= a.def.link) { const mv = m.seq.shift(); f.release(); if (!start(mv)) m.seq.length = 0; }
    return false;
  }
  if (f.mode !== 'move') { m.seq.length = 0; m.busy = false; m.guard = 0; m.hit = false; return false; }
  if (m.seq.length) { const mv = m.seq.shift(); if (!start(mv)) m.seq.length = 0; else m.busy = true; return false; }
  const ph = m.two ? 1 : 0, reach = d - tg.radius;
  if (m.busy) { m.busy = false; const w = CAP.wait[ph]; m.wait = R('wait').range(w[0], w[1]); if (!ph && R('guard')() < CAP.often) { m.guard = R('long').range(...CAP.guard); m.hit = false; } }
  if (!m.two && f.hp < f.hpMax * RING.half) { m.two = true; f.rate = CAP.rate; m.seq = [FLING]; return false; }
  if (Math.abs(angDelta(f.yaw, f.yawTo(tg))) > 0.6 || tg.down) return false;
  /* behind the shield: struck there, the answer comes at once */
  if (m.guard > 0) { f.block = true; if (m.hit) { m.hit = false; m.guard = 0; m.seq = [ANSWER]; return false; } if (d < 4) { f.vel.x = damp(f.vel.x, f.fx * 0.9 * (reach > 1.3 ? 1 : 0), 6, dt); f.vel.z = damp(f.vel.z, f.fz * 0.9 * (reach > 1.3 ? 1 : 0), 6, dt); f.yaw = dampAngle(f.yaw, f.yawTo(tg), 7, dt); return true; } return false; }
  if (ph && reach <= WHIRL.range && f.last !== WHIRL && clearingDue(f, PARKED)) { cleared(f); m.seq = [WHIRL]; return false; }
  if (!ph && reach <= 2.4 && f.last !== RUSH && clearingDue(f, PARKED)) { cleared(f); m.seq = [RUSH]; return false; }
  const pa = tg.act; if (pa && pa.def === MOVES.drink && pa.n !== m.drank && pa.t >= CAP.sees && d < 8 && d > 3) { m.drank = pa.n; m.seq = [ph ? DROP : RUSH]; return false; }
  if (m.wait > 0 && !pressed(f, PARKED)) return false; answered(f);
  if (reach <= CUT.range) m.seq = pickOf(R('run'), RUNS[ph]).slice(); else if (d >= RUSH.minRange && reach <= RUSH.range && !ph) m.seq = [R('far')() < 0.62 ? RUSH : reach <= DROP.range ? DROP : RUSH]; else if (ph && reach <= DROP.range) m.seq = [DROP];
  return false;
}
G.on('blocked', (tgt) => { if (tgt && tgt.cp) tgt.cp.hit = true; });
function attach(f, T) {
  f.rig = person(CAPTAIN, { who: f }); wear(f.rig, 3, true); f.anim = new HumanAnim(f.rig, { scale: f.scale, r: T }); f.shieldM = roundShield(0, true); f.anim.hold(heldItem('axe'), f.shieldM); f.edge = null; f.shielded = true; f.heavies = false; f.through = 0.6;
  /* the second axe is in the shield's place from the first, and seen once that has gone */
  f.axeL = heldItem('axe'); f.axeL.visible = false; f.rig.bones.handL.add(f.axeL); const up = f.anim.update.bind(f.anim);
  /* it lies as the right hand's does, seen in a glass: the same line, turned over the middle of the body */
  f.anim.update = (dt, s) => { up(dt, s); const it = f.anim.item; if (!f.axeL.visible || !it) return; it.getWorldQuaternion(_q); _d.set(0, 0, -1).applyQuaternion(_q); const c = -f.fz, n = f.fx, x = _d.x * c + _d.z * n; _d.x -= 2 * x * c; _d.z -= 2 * x * n; _q.setFromUnitVectors(_z.set(0, 0, -1), _d); f.rig.bones.handL.getWorldQuaternion(_h).invert(); f.axeL.quaternion.copy(_h.multiply(_q)); };
  f.cp = { seq: [], wait: 1.2, guard: 0, n: 0, two: false, busy: false, hit: false, drank: -1 };
  /* until it has begun, nothing reaches them: a shaft from outside is taken on the shield */
  f.meets = () => { const g = ring(); return !!g && g.id === f.id && g.st !== 'shut'; };
  const rs = f.reset.bind(f); f.reset = (...q) => { rs(...q); Object.assign(f.cp, { wait: 1.2, guard: 0, two: false, busy: false, hit: false }); f.cp.seq.length = 0; f.rate = 1; f.shielded = true; f.axeL.visible = false; if (!f.anim.shield) f.anim.hold(f.anim.item, f.shieldM); };
}
const KIND = { hp: 560, power: 26, posture: 170, armor: 0.2, poise: 1, scale: 1.16, height: 2.1, radius: 0.46, mass: 1.7, walk: 1.5, run: 4.8, fight: 2.5, hurry: 4.8, turn: 6.5, sight: 30, leash: 60, keep: 1.5, gap: [1, 1], moves: [CUT, BACK, DROP, RUSH], staggerDur: 2.1, gold: [30, 45], loot: [], idle: 'stand', name: 'Captain of the Ring', think, attach };
export const captain = (id, [x, z], yaw) => ({ kind: 'markcaptain', id, x, z, yaw, zone: 'mark', own: KIND, alone: true, unique: true, grade: 4, asIs: true });
