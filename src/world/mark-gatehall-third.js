/* global THREE */
/* The hall of the gate of stone (Session 4033): the third weight, and its lesson, LET GO OF IT. It is heavier than what is at the other end of its chain and always was; it is held back. Three chains hold it, each fast to an iron pin: two of
   the pins on its own roof, one on the walk beside it. Strike a pin and it gives; strike it again and it is out, and the chain goes with it. After the first and the second it drops a hand's breadth and hangs. After the
   third nothing holds it, and it falls. Strike the one on the walk last: whoever is on it goes down with it, and faster than anybody can stand up in.
   Kept: `mark:gatehall:w3`. (Two pins struck and the hall left, they are in again.) As it lies, the mountain goes up out of his hands: `Load.done` says so (`titan-free`), and piece 10 has him from there */
import { G } from '../game/ctx.js';
import { flag, setFlag } from '../game/state.js';
import { Hew, KINDS, hewn } from './mark-loch-stone.js';
import { HERE as AT, INK } from './mark-gatehall-shell.js';
import { Chain } from './mark-gatehall-weight.js';
import { heard } from './mark-gatehall-first.js';
import { clear } from './mark-gatehall-live.js';
import { Shots } from '../game/shots.js';
import { ID, NORTH, WEIGHTS, PINS, FLAG3 } from './mark-gatehall-plan.js';

export { FLAG3 };
/* how near a blow must be made; how many it takes; how far it drops as each of the first two goes; how hard it falls, and how long the mountain takes to come out of his hands */
export const PIN = { reach: 2.3, blows: 2, drops: 0.14 /* (one steps off it on to the walk again) */, falls: 13, rises: 5.5 };
const ROW = WEIGHTS[2], DOWN = new THREE.Vector3(0, -1, 0), UPW = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3(), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/* where the far end of each chain is: high in the north wall for the two on the roof; on one of the weight's own rods for the one on the walk */
const FAR = [[72, NORTH + 25, -99.2], [48, NORTH + 25, -99.2], null], STRAP = [3.4, 5.2, -3.4] /* half way up one of its rods */;

export class Third {
  constructor(weight, load, g, zone) { Object.assign(this, { weight, load, g, zone, stage: 0, t: 0, v: 0, y: 0, pins: [] }); }
  build() {
    PINS.forEach(([x, z], i) => {
      const S = new Hew(4333 + i), aboard = i < 2, group = new THREE.Group(), Y = NORTH; S.in(AT); S.ink(INK.pier, KINDS.cut); S.block(-0.62, 0.62, 0, 0.55, -0.62, 0.62, 0.1); S.ink(0x3a3632, KINDS.door); for (const e of [-1, 1]) S.block(e * 0.36 - 0.09, e * 0.36 + 0.09, 0.45, 1.5, -0.24, 0.24, 0.04); g_(group, S.mesh('mark:gatehall:cleat', hewn(true)));
      const P = new Hew(4340 + i), pin = new THREE.Group(); P.in(AT); P.ink(0x6e4028, KINDS.door); P.block(-0.85, 0.7, -0.1, 0.1, -0.1, 0.1, 0.03); P.block(-1.0, -0.78, -0.2, 0.2, -0.2, 0.2, 0.05); g_(pin, P.mesh('mark:gatehall:pin', hewn(true))); pin.position.y = 1.18; group.add(pin);
      const c = new Chain(FAR[i] ? 140 : 60, 'mark:gatehall:stay'), rope = new THREE.Group(); rope.add(c.mesh); c.mesh.scale.set(0.2, 0.3, 0.2); this.g.add(rope);
      if (aboard) { const l = this.weight.deck.local(_a.set(x, Y, z), _b); group.position.set(l.x, 0, l.z); group.rotation.y = -ROW.yaw; this.weight.group.add(group); this.weight.deck.body.box(l.x, l.z, 0.6, 0.6, 0, -0.1, 1.45); } else { group.position.set(x, Y, z); this.g.add(group); this.zone.box(x, z, 0.6, 0.6, 0, Y - 0.1, Y + 1.45); }
      this.pins.push({ i, x, z, aboard, pin, rope, c, hits: 0, out: 0, swing: 0, dir: new THREE.Vector3(), w: 0 });
    }); this.reset();
  }
  /* where a pin is, and where its chain's other end is */
  end(q, out) { return q.aboard ? out.set(q.x, this.weight.y + 1.18, q.z) : out.set(q.x, NORTH + 1.18, q.z); }
  far(q, out) { const f = FAR[q.i]; return f ? out.set(...f) : out.set(ROW.x + STRAP[0], this.weight.y + STRAP[1], ROW.z + STRAP[2]); }
  reset() { const done = !!flag(FLAG3); this.stage = done ? 3 : 0; this.t = this.v = 0; this.drop = 0; for (const q of this.pins) { q.hits = done ? PIN.blows : 0; q.out = q.swing = +done; this.show(q); } this.last = null; this.weight.to(ROW.top[+done], true); for (const q of this.pins) this.hang(q, 0); }
  show(q) { q.pin.visible = q.hits < PIN.blows; q.pin.position.x = q.hits * 0.28; q.pin.rotation.y = q.hits * 0.08; }
  /* its chain: taut between the two, or let go, swinging down from the end that is still fast */
  hang(q, dt) {
    const far = this.far(q, _a), near = this.end(q, _b), loose = q.hits >= PIN.blows, l = loose ? (FAR[q.i] ? 22 : 5) : far.distanceTo(near); if (!loose) { q.dir.subVectors(near, far).normalize(); q.w = 0; } else { q.w += dt; const k = 1 - Math.exp(-q.w * 1.9); _b.copy(q.dir).lerp(DOWN, clamp(k + 0.18 * Math.sin(q.w * 2.6) * Math.exp(-q.w * 0.5) * k, 0, 1.2)).normalize(); }
    /* held, it is laid from the pin, whose iron goes through its first link; let go, from where it is still fast */
    if (loose) q.rope.position.copy(far); else { q.rope.position.copy(near); _b.copy(q.dir).negate(); } q.rope.quaternion.setFromUnitVectors(UPW, _b); q.c.show(l / 0.3);
  }
  /* a blow of any kind that lands at one of them */
  struck(p) {
    const act = p.act; let at = null; if (act && act !== this.last && p.hitting && p.hitting() && !p.dead) for (const q of this.pins) { this.end(q, _a); const dx = q.x - p.pos.x, dz = q.z - p.pos.z, d = Math.hypot(dx, dz); if (q.hits < PIN.blows && d < PIN.reach && Math.abs(_a.y - 1.1 - p.pos.y) < 1.6 && (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / (d || 1) > 0.35) { at = q; this.last = act; break; } } if (at) return at;
    for (const s of Shots.flying) if (s.p && !s.pinned) for (const q of this.pins) if (q.hits < PIN.blows && this.end(q, _a).distanceTo(s.p) < 1.1) { s.pinned = true; return q; } return null;
  }
  hit(q) {
    q.hits++; const e = this.end(q, _a); heard(q.hits < PIN.blows ? 'gate_clank' : 'giant_slam', { x: e.x, y: e.y, z: e.z }, 0.9, q.hits < PIN.blows ? 1.3 : 1.2); G.cam.shake(q.hits < PIN.blows ? 0.12 : 0.45); if (G.fx) G.fx.burst(e, [1.0, 0.72, 0.36], 16, 3.4, 0.035); this.show(q); if (q.hits < PIN.blows) return; q.w = 0;
    const n = this.pins.filter((r) => r.hits >= PIN.blows).length; if (n < 3) { this.drop = n * PIN.drops; this.v = 0; heard('giant_lift', { x: ROW.x, y: this.weight.y, z: ROW.z }, 1, 0.7); } else { this.stage = 1; this.t = this.v = 0; heard('giant_lift', { x: ROW.x, y: this.weight.y, z: ROW.z }, 1.4, 0.5); }
  }
  step(dt, p) {
    const W = this.weight, aboard = p.grounded && !p.dead && p.deck === W.deck;
    if (!this.stage) {
      const q = this.struck(p); if (q) this.hit(q); const to = ROW.top[0] - this.drop; if (W.y > to) { this.v += 9 * dt; const y = Math.max(to, W.y - this.v * dt); if (y === to) { this.v = 0; G.cam.shake(0.35); heard('giant_slam', { x: ROW.x, y: W.y, z: ROW.z }, 1, 0.9); this.dust(16); } W.to(y); if (aboard) p.pos.y = Math.min(p.pos.y, y + 0.05); }
    } else if (this.stage === 1) {
      this.v += PIN.falls * dt; const y = Math.max(ROW.top[1], W.y - this.v * dt); W.to(y); this.load.lift(0.12 * clamp((ROW.top[0] - y) / (ROW.top[0] - ROW.top[1]), 0, 1));
      if (y === ROW.top[1]) { this.stage = 2; this.t = 0; heard('giant_slam', { x: ROW.x, y: 2, z: ROW.z }, 2.4, 0.4); G.cam.shake(1.6); this.dust(120, 1); if (!flag(FLAG3)) setFlag(FLAG3, true); this.under(); }
    } else if (this.stage === 2) { this.t += dt; const k = clamp(this.t / PIN.rises, 0, 1); this.load.lift(0.12 + 0.88 * k * k * (3 - 2 * k)); this.link = (this.link || 0) - dt; if (this.link <= 0) { this.link = 0.5; G.cam.shake(0.14); heard('giant_drag', { x: 0, y: 100, z: 0 }, 1.2, 0.6); } if (k >= 1) { this.stage = 3; this.load.done(); clear(); } }
    for (const q of this.pins) if (q.hits < PIN.blows || q.w < 12 || !FAR[q.i]) this.hang(q, dt); W.deck.step(dt);
  }
  /* what stood where it came down is not there any more */
  under() { for (const f of G.foes) if (f.zone === ID && !f.dead && f.pos.y < 4 && W_(f.pos, 0.9)) { f.hp = 0; f.onDie(G.player, 0, 0); } }
  dust(n, low) { if (!G.fx || G.noDraw) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = 7 + Math.random() * 3; G.fx.soft.emit(ROW.x + Math.cos(a) * r, low ? 0.4 : this.weight.y - Math.random() * 3, ROW.z + Math.sin(a) * r, Math.cos(a) * (low ? 9 : 1.4), low ? 1.5 : -1.5, Math.sin(a) * (low ? 9 : 1.4), 2.6, low ? 1.8 : 0.9, 0.3, 0.3, 0.32, 0.2, 1.4, 0.5, 1); } }
}
const g_ = (g, m) => { g.add(m); return m; }, W_ = (p, k) => Math.max(Math.abs(p.x - ROW.x), Math.abs(p.z - ROW.z)) < 9.6 * k;

