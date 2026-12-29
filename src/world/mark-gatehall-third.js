/* global THREE */
/* The hall of the gate of stone (Session 4033; told by itself since 4091): the third weight, and its lesson, LET GO OF IT. It is heavier than what is at the other end of its chain and always was; it is held back. Three chains hold it, each fast to an iron
   pin: two of the pins on its own roof, one on the walk beside it. Each pin stands in a pale stone with the gate's light round it, and its chain trembles. Pull one (the key, held a moment) or strike it, and it gives; again, and it is out, and its chain
   goes with it: its light goes along the roof to the marks on the middle stone, and the weight drops a hand's breadth. After the third nothing holds it, and it falls; whoever is on it goes down with it.
   The same thing small stands by the wall where one comes on to the walk (`Toy`): one pin, one chain, one stone hung over the way. Pull it, and down it comes.
   Kept: `mark:gatehall:w3`. (Two pins out and the hall left, they are in again.) As it lies, the mountain goes up out of his hands: `Load.done` says so (`titan-free`), and piece 10 has him from there */
import { G } from '../game/ctx.js';
import { flag, setFlag } from '../game/state.js';
import { Hew, Runes, KINDS, hewn, ownLight } from './mark-loch-stone.js';
import { HERE as AT } from './mark-gatehall-shell.js';
import { Chain } from './mark-gatehall-weight.js';
import { heard } from './mark-gatehall-first.js';
import { PALE, Hands, Light, Tally, ribbon, minded } from './mark-gatehall-block.js';
import { clear } from './mark-gatehall-live.js';
import { Input } from '../core/input.js';
import { Shots } from '../game/shots.js';
import { ID, NORTH, WEIGHTS, PINS, FLAG3 } from './mark-gatehall-plan.js';

export { FLAG3 };
/* how near a blow must be made; how many it takes; how far it drops as each of the first two goes; how hard it falls, and how long the mountain takes to come out of his hands */
export const PIN = { reach: 2.3, blows: 2, drops: 0.14 /* (one steps off it on to the walk again) */, falls: 13, rises: 5.5, hand: 1.75 /* how near one stands to pull it */, pull: 0.62 /* one pull of the two it takes */ };
const ROW = WEIGHTS[2], DOWN = new THREE.Vector3(0, -1, 0), UPW = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/* where the far end of each chain is: high in the north wall for the two on the roof; on one of the weight's own rods for the one on the walk */
const FAR = [[72, NORTH + 25, -99.2], [48, NORTH + 25, -99.2], null], STRAP = [3.4, 5.2, -3.4] /* half way up one of its rods */;

/* a pin in its stone: pale, its iron standing out of two iron cheeks with a ring to pull it by, and the light round it. `L`: its light */
function cleat(seed) {
  const S = new Hew(seed), P = new Hew(seed + 7), R = new Runes(), L = ownLight(0.4), group = new THREE.Group(), pin = new THREE.Group(); S.in(AT); S.ink(PALE, KINDS.door); S.block(-0.66, 0.66, 0, 0.2, -0.66, 0.66, 0.05); S.block(-0.56, 0.56, 0.18, 0.62, -0.56, 0.56, 0.08); S.ink(0x3a3632, KINDS.door); for (const e of [-1, 1]) S.block(e * 0.36 - 0.09, e * 0.36 + 0.09, 0.45, 1.5, -0.24, 0.24, 0.04); group.add(S.mesh('mark:gatehall:cleat', hewn(true)));
  P.in(AT); P.ink(0x9a5b34, KINDS.door); P.block(-0.85, 0.7, -0.1, 0.1, -0.1, 0.1, 0.03); P.block(-0.98, -0.8, -0.2, 0.2, -0.2, 0.2, 0.05); for (const e of [-1, 1]) { P.block(-1.2, -0.94, e * 0.17 - 0.035, e * 0.17 + 0.035, -0.035, 0.035, 0.012); } P.block(-1.24, -1.16, -0.2, 0.2, -0.04, 0.04, 0.012); pin.add(P.mesh('mark:gatehall:pin', hewn(true))); pin.position.y = 1.18; group.add(pin);
  for (const f of [(u, w) => [0.575, 0.4 + w * 0.14, -u], (u, w) => [-0.575, 0.4 + w * 0.14, u], (u, w) => [u, 0.4 + w * 0.14, 0.575], (u, w) => [-u, 0.4 + w * 0.14, -0.575]]) R.strip(f, -0.48, 0.48, 0.14, 0.28, 1, { level: true }); for (const e of [-1, 1]) { R.strip((u, w) => [u, 0.05, e * 0.82 + w * 0.06], -0.88, 0.88, 0.06, 0, 1, { level: true }); R.strip((u, w) => [e * 0.82 + w * 0.06, 0.05, u], -0.88, 0.88, 0.06, 0, 1, { level: true }); }
  /* (and the ring itself, so that what is to be taken hold of is the brightest thing of it) */
  const Q = new Runes(); for (const e of [-1, 1]) Q.strip((u, w) => [-1.17 + w * 0.02, u, e * 0.05], -0.17, 0.17, 0.02, 0, 1, { level: true }); pin.add(Q.mesh('mark:gatehall:lit', L)); group.add(R.mesh('mark:gatehall:lit', L)); return { group, pin, L };
}
/* one goes at a pin with the key held: two pulls. True as one of them takes. `at`: where it is */
function pull(q, p, at, dt) {
  const dx = p.pos.x - at.x, dz = p.pos.z - at.z, d = Math.hypot(dx, dz) || 1, near = Hands.free(p) && q.hits < PIN.blows && d < PIN.hand && Math.abs(at.y - 1.1 - p.pos.y) < 1.3; if (Hands.held && Hands.held.b === q) {
    const h = Hands.held; h.t += dt; h.kept = true; const k = Math.min(1, h.t / PIN.pull); if (!near || p.hp < h.hp - 0.5) { Hands.held = null; return false; } p.yaw = Math.atan2(dx, dz); p.vel.x = p.vel.z = 0; Hands.face = face(at, dx / d, dz / d); Hands.work = Math.sin(k * Math.PI) ** 0.5; G.held = { label: 'Pull out the pin', k: (q.hits + k) / PIN.blows, t: G.t };
    if (k >= 1) { if (q.hits + 1 < PIN.blows && Input.down('interact')) h.t = 0; else Hands.held = null; return true; } return false;
  }
  if (near && !Hands.held) Hands.offer({ d: d - 0.6, label: 'Pull out the pin', face: face(at, dx / d, dz / d), rest: d < 1.25, go: () => { Hands.held = { b: q, t: 0, hp: p.hp }; Hands.now = null; p.armed = false; } }); return false;
}
const face = (at, nx, nz) => ({ x: at.x + nx * 0.34, y: at.y - 1.18, z: at.z + nz * 0.34, nx, nz, half: 0.36, top: at.y + 0.3 });

export class Third {
  constructor(weight, load, g, zone) { Object.assign(this, { weight, load, g, zone, stage: 0, t: 0, v: 0, y: 0, pins: [] }); }
  build() {
    const W = this.weight; this.tally = new Tally(W.group, 3);
    PINS.forEach(([x, z], i) => {
      const aboard = i < 2, { group, pin, L } = cleat(4333 + i), Y = NORTH, c = new Chain(FAR[i] ? 140 : 60, 'mark:gatehall:stay'), rope = new THREE.Group(), v = ownLight(1.7), R = new Runes(); rope.add(c.mesh); c.mesh.scale.set(0.2, 0.3, 0.2); this.g.add(rope); let long = 0;
      if (aboard) { const l = W.deck.local(_a.set(x, Y, z), _b), n = Math.sign(l.x) || 1; group.position.set(l.x, 0, l.z); group.rotation.y = -ROW.yaw; W.group.add(group); W.deck.body.box(l.x, l.z, 0.6, 0.6, 0, -0.1, 1.45); long = ribbon(R, [[l.x - n * 0.9, 0.045, l.z], [l.x - n * 0.9, 0.045, 0.78 * (i ? 1 : -1)], [n * 1.33, 0.045, 0.78 * (i ? 1 : -1)], [n * 1.33, 0.7, 0.78 * (i ? 1 : -1)]], 0.15, 0.3); } else { group.position.set(x, Y, z); this.g.add(group); this.zone.box(x, z, 0.6, 0.6, 0, Y - 0.1, Y + 1.45); }
      if (aboard) W.group.add(R.mesh('mark:gatehall:lit', v)); this.pins.push({ i, x, z, aboard, pin, rope, c, L, v, long, lit: 0, told: false, m: 0, hits: 0, dir: new THREE.Vector3(), w: 0 });
    }); this.toy = new Toy(this.g, this.zone); this.reset();
  }
  /* where a pin is, and where its chain's other end is */
  end(q, out) { return q.aboard ? out.set(q.x, this.weight.y + 1.18, q.z) : out.set(q.x, NORTH + 1.18, q.z); }
  far(q, out) { const f = FAR[q.i]; return f ? out.set(...f) : out.set(ROW.x + STRAP[0], this.weight.y + STRAP[1], ROW.z + STRAP[2]); }
  reset() { const done = !!flag(FLAG3); this.stage = done ? 3 : 0; this.t = this.v = 0; this.drop = 0; this.tally.set(done ? 3 : 0, true); this.toy.reset(done); for (const q of this.pins) { q.hits = done ? PIN.blows : 0; q.told = done; q.lit = +done; q.v.uGo.value.x = done ? 1e4 : -1; this.show(q); } this.last = null; this.weight.to(ROW.top[+done], true); for (const q of this.pins) this.hang(q, 0); }
  get done() { return this.pins.reduce((a, q) => a + q.hits, 0) + this.toy.q.hits * 0.1 + this.stage * 1000; }
  /* the two on its roof before the one on the walk */
  get next() { const q = this.pins.find((r) => r.hits < PIN.blows); return q ? this.end(q, _c) : null; }
  show(q) { q.pin.visible = q.hits < PIN.blows; q.pin.position.x = q.hits * 0.28; q.pin.rotation.y = q.hits * 0.08; }
  /* its chain: taut between the two, or let go, swinging down from the end that is still fast */
  hang(q, dt) {
    const far = this.far(q, _a), near = this.end(q, _b), loose = q.hits >= PIN.blows, l = loose ? (FAR[q.i] ? 22 : 5) : far.distanceTo(near); if (!loose) { q.dir.subVectors(near, far).normalize(); q.w = 0; } else { q.w += dt; const k = 1 - Math.exp(-q.w * 1.9); _b.copy(q.dir).lerp(DOWN, clamp(k + 0.18 * Math.sin(q.w * 2.6) * Math.exp(-q.w * 0.5) * k, 0, 1.2)).normalize(); }
    /* held, it is laid from the pin, whose iron goes through its first link; let go, from where it is still fast */
    if (loose) q.rope.position.copy(far); else { q.rope.position.copy(near); _b.copy(q.dir).negate(); if (!G.noDraw) { const t = 0.0016 * (1 + (q.hits ? 2.5 : 0)) * (0.4 + 0.6 * Math.max(0, Math.sin(G.t * 0.9 + q.i * 2))); _b.x += Math.sin(G.t * 41 + q.i) * t; _b.y += Math.sin(G.t * 37) * t; } } q.rope.quaternion.setFromUnitVectors(UPW, _b); q.c.show(l / 0.3);
  }
  /* a blow of any kind that lands at one of them */
  struck(p) {
    const act = p.act; let at = null; if (act && act !== this.last && p.hitting && p.hitting() && !p.dead) for (const q of this.pins) { this.end(q, _a); const dx = q.x - p.pos.x, dz = q.z - p.pos.z, d = Math.hypot(dx, dz); if (q.hits < PIN.blows && d < PIN.reach && Math.abs(_a.y - 1.1 - p.pos.y) < 1.6 && (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / (d || 1) > 0.35) { at = q; this.last = act; break; } } if (at) return at;
    for (const s of Shots.flying) if (s.p && !s.pinned) for (const q of this.pins) if (q.hits < PIN.blows && this.end(q, _a).distanceTo(s.p) < 1.1) { s.pinned = true; return q; } return null;
  }
  hit(q) {
    q.hits++; const e = this.end(q, _a); heard(q.hits < PIN.blows ? 'gate_clank' : 'giant_slam', { x: e.x, y: e.y, z: e.z }, 0.9, q.hits < PIN.blows ? 1.3 : 1.2); G.cam.shake(q.hits < PIN.blows ? 0.12 : 0.45); if (G.fx) G.fx.burst(e, [1.0, 0.72, 0.36], 16, 3.4, 0.035); this.show(q); if (q.hits < PIN.blows) return; q.w = 0;
    const n = this.pins.filter((r) => r.hits >= PIN.blows).length; if (n < 3) { this.drop = n * PIN.drops; this.v = 0; heard('giant_lift', { x: ROW.x, y: this.weight.y, z: ROW.z }, 1, 0.7); } else { this.stage = 1; this.t = this.v = 0; this.tally.set(3); heard('giant_lift', { x: ROW.x, y: this.weight.y, z: ROW.z }, 1.4, 0.5); }
  }
  step(dt, p) {
    const W = this.weight, aboard = p.grounded && !p.dead && p.deck === W.deck;
    if (!this.stage) {
      let q = this.struck(p); if (!q) for (const r of this.pins) if (pull(r, p, this.end(r, _c), dt)) { q = r; break; } if (q) this.hit(q); this.toy.step(dt, p); this.load.give(0.03 * this.pins.filter((r) => r.hits >= PIN.blows).length, dt); const to = ROW.top[0] - this.drop; if (W.y > to) { this.v += 9 * dt; const y = Math.max(to, W.y - this.v * dt); if (y === to) { this.v = 0; G.cam.shake(0.35); heard('giant_slam', { x: ROW.x, y: W.y, z: ROW.z }, 1, 0.9); this.dust(16); } W.to(y); if (aboard) p.pos.y = Math.min(p.pos.y, y + 0.05); }
    } else if (this.stage === 1) {
      this.v += PIN.falls * dt; const y = Math.max(ROW.top[1], W.y - this.v * dt); W.to(y); this.load.lift(0.12 * clamp((ROW.top[0] - y) / (ROW.top[0] - ROW.top[1]), 0, 1));
      if (y === ROW.top[1]) { this.stage = 2; this.t = 0; heard('giant_slam', { x: ROW.x, y: 2, z: ROW.z }, 2.4, 0.4); G.cam.shake(1.6); this.dust(120, 1); if (!flag(FLAG3)) setFlag(FLAG3, true); this.under(); }
    } else if (this.stage === 2) { this.t += dt; const k = clamp(this.t / PIN.rises, 0, 1); this.load.lift(0.12 + 0.88 * k * k * (3 - 2 * k)); this.link = (this.link || 0) - dt; if (this.link <= 0) { this.link = 0.5; G.cam.shake(0.14); heard('giant_drag', { x: 0, y: 100, z: 0 }, 1.2, 0.6); } if (k >= 1) { this.stage = 3; this.load.done(); clear(); } }
    for (const q of this.pins) {
      const out = q.hits >= PIN.blows, at = this.end(q, _c), on = !this.stage && !out && this.on; q.m += ((on ? minded(at.x, at.y - 1, at.z) : 0) - q.m) * Math.min(1, dt * 5); q.L.uK.value += ((out ? 0.06 : on ? (0.9 + 1.2 * q.m) * (1 + Light.pulse * (0.9 + 0.9 * Math.sin(G.t * 4.2))) : 0.3) - q.L.uK.value) * Math.min(1, dt * 6);
      if (out && !q.told) { q.lit += dt / 0.7; q.v.uGo.value.x = q.lit * q.long; if (q.lit >= 1) { q.told = true; q.v.uGo.value.x = 1e4; if (!this.stage) this.tally.set(this.pins.filter((r) => r.told).length); } }
    } this.tally.step(dt);
    for (const q of this.pins) if (q.hits < PIN.blows || q.w < 12 || !FAR[q.i]) this.hang(q, dt); W.deck.step(dt);
  }
  /* what stood where it came down is not there any more */
  under() { for (const f of G.foes) if (f.zone === ID && !f.dead && f.pos.y < 4 && W_(f.pos, 0.9)) { f.hp = 0; f.onDie(G.player, 0, 0); } }
  dust(n, low) { if (!G.fx || G.noDraw) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = 7 + Math.random() * 3; G.fx.soft.emit(ROW.x + Math.cos(a) * r, low ? 0.4 : this.weight.y - Math.random() * 3, ROW.z + Math.sin(a) * r, Math.cos(a) * (low ? 9 : 1.4), low ? 1.5 : -1.5, Math.sin(a) * (low ? 9 : 1.4), 2.6, low ? 1.8 : 0.9, 0.3, 0.3, 0.32, 0.2, 1.4, 0.5, 1); } }
}
const W_ = (p, k) => Math.max(Math.abs(p.x - ROW.x), Math.abs(p.z - ROW.z)) < 9.6 * k;


/* the same thing small: a pin in its stone by the wall, a chain up over a bracket, and a stone as big as a person can put their arms round hung from it over the edge of the way. It comes down with a crack, and lies there */
const TOY = { x: 44.2, z: -97.4, hx: 48.6, hz: -98.6, up: 3.1, arm: 6.2, side: 0.5 };
class Toy {
  constructor(g, zone) {
    const C = this.C = cleat(4350), s = TOY.side; C.group.position.set(TOY.x, NORTH, TOY.z); C.group.rotation.y = Math.PI; g.add(C.group); zone.box(TOY.x, TOY.z, 0.6, 0.6, 0, NORTH - 0.1, NORTH + 1.45); this.q = { pin: C.pin, hits: 0 };
    const S = new Hew(4351), B = new Hew(4352); S.in(AT); S.ink(0x3a3632, KINDS.door); S.block(TOY.hx - 0.12, TOY.hx + 0.12, NORTH + TOY.arm, NORTH + TOY.arm + 0.24, -100.2, TOY.hz + 0.35, 0.04); S.block(TOY.hx - 0.1, TOY.hx + 0.1, NORTH + TOY.arm - 1.2, NORTH + TOY.arm, -100.2, -99.85, 0.04); g.add(S.mesh('mark:gatehall:bracket', hewn(true)));
    B.in(AT); B.ink(PALE, KINDS.door); B.block(-s, s, 0, s * 2, -s, s, 0.12); this.stone = new THREE.Group(); this.stone.add(B.mesh('mark:gatehall:toy', hewn(true))); g.add(this.stone); this.box = zone.box(TOY.hx, TOY.hz, s, s, 0, 0, 1);
    this.a = new Chain(40, 'mark:gatehall:stay'); this.b = new Chain(40, 'mark:gatehall:stay'); this.ra = new THREE.Group(); this.rb = new THREE.Group(); for (const [r, c] of [[this.ra, this.a], [this.rb, this.b]]) { c.mesh.scale.set(0.12, 0.18, 0.12); r.add(c.mesh); g.add(r); }
    _a.set(TOY.hx - TOY.x, TOY.arm - 1.18, TOY.hz - TOY.z); this.len = _a.length(); this.ra.position.set(TOY.x, NORTH + 1.18, TOY.z); this.ra.quaternion.setFromUnitVectors(UPW, _a.normalize()); this.a.show(this.len / 0.18); this.reset(false);
  }
  reset(done) { this.q.hits = done ? PIN.blows : 0; this.y = done ? 0 : TOY.up; this.v = 0; this.k = 0; this.put(); }
  put() { const loose = this.q.hits >= PIN.blows, h = NORTH + this.y; this.q.pin.visible = !loose; this.q.pin.position.x = this.q.hits * 0.28; this.stone.position.set(TOY.hx, h, TOY.hz); this.box.y0 = h; this.box.y1 = h + TOY.side * 2; this.box.dead = this.y > 0; this.ra.visible = !loose; this.rb.position.set(TOY.hx, h + 1, TOY.hz); this.b.show((TOY.arm - this.y - 1) / 0.18); this.rb.visible = !loose; }
  step(dt, p) {
    const q = this.q; _c.set(TOY.x, NORTH + 1.18, TOY.z); const on = q.hits < PIN.blows, m = on ? minded(TOY.x, NORTH, TOY.z) : 0; this.C.L.uK.value += ((on ? 0.8 + 1.2 * m : 0.06) - this.C.L.uK.value) * Math.min(1, dt * 5);
    if (this.box.dead && !this.y && Math.max(Math.abs(p.pos.x - TOY.hx), Math.abs(p.pos.z - TOY.hz)) > TOY.side + p.radius) this.box.dead = false; /* (solid as it lies, once nobody is under it) */
    if (on && (pull(q, p, _c, dt) || this.struck(p))) { q.hits++; heard(q.hits < PIN.blows ? 'gate_clank' : 'giant_slam', { x: TOY.x, y: NORTH + 1, z: TOY.z }, 0.6, 1.7); if (G.fx) G.fx.burst(_c, [1.0, 0.72, 0.36], 12, 2.6, 0.03); this.put(); }
    if (q.hits >= PIN.blows && this.y > 0) { this.v += 14 * dt; this.y = Math.max(0, this.y - this.v * dt); if (!this.y) { heard('giant_slam', { x: TOY.hx, y: NORTH, z: TOY.hz }, 0.9, 1.2); G.cam.shake(0.3); if (G.fx && !G.noDraw) for (let i = 0; i < 12; i++) G.fx.dust({ x: TOY.hx + Math.cos(i) * 0.8, y: NORTH + 0.05, z: TOY.hz + Math.sin(i) * 0.8 }, 1); } this.put(); this.box.dead = true; }
  }
  struck(p) { const a = p.act; if (!a || a === this.last || !p.hitting || !p.hitting()) return false; const dx = TOY.x - p.pos.x, dz = TOY.z - p.pos.z, d = Math.hypot(dx, dz); if (d > PIN.reach || Math.abs(NORTH - p.pos.y) > 1.6 || (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / (d || 1) < 0.35) return false; this.last = a; return true; }
}
