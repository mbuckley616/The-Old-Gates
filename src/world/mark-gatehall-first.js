/* global THREE */
/* The hall of the gate of stone (Session 4033): the first weight, and its lesson, LOAD IT. It hangs level with the walk one comes round by, and is a little too light for what is at the other end of its chain.
   Two blocks stand on the walk in grooves that run out on to its roof. Push one out and it settles, a foot, with a groan (no more: from half a metre one was wedged between the walk and the block); push the other and it settles again, and stays. The last thing it wants is
   you: stand on it, and it goes, thirty-three metres, and takes you with it, and the foot of the mountain goes up a step.
   Pushing is walking at a block from behind: no key. A block goes one way only, and neither can be got stuck.
   Kept: `mark:gatehall:w1`, set as it comes to rest. Until then whoever comes back in finds it as it was */
import { G } from '../game/ctx.js';
import { flag, setFlag } from '../game/state.js';
import { Input } from '../core/input.js';
import { Deck } from './deck.js';
import { Hew, Runes, KINDS, hewn } from './mark-loch-stone.js';
import { HERE as AT, INK } from './mark-gatehall-shell.js';
import { Lean } from './mark-gatehall-push.js';
import { ID, UP, MID, WEIGHTS } from './mark-gatehall-plan.js';

export const FLAG = 'mark:gatehall:w1';
/* metres and seconds: half a block's side; how far it is pushed, from and to; its pace; what one of them settles the weight by; how long you stand on it before it goes; how long it is going */
export const PUSH = { half: 1.15, high: 1.55 /* (low enough to see over) */, from: 88.4, to: 74.3, off: 0.16 /* it is solid so much out of its back, so that there is room between you and it for two arms */, pace: 1.35, settles: 0.35, waits: 1.1, secs: 10.5 }, LANES = [64, 72];
const ROW = WEIGHTS[0], EDGE = ROW.x + 9.6, mv = [0, 0], clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const heard = (n, at, vol, pitch) => G.sound && G.sound.play(n, { at, vol, pitch, carry: [40, 260] });
export const ease = (k) => { const a = 0.32; return k < a ? k * k / (a * (2 - a)) : (2 * k - a) / (2 - a); };   /* it gathers way, and is stopped by the end of its chain and not by itself */

export class First {
  constructor(weight, load, bars, g) { Object.assign(this, { weight, load, bars, g, stage: 0, t: 0, on: 0, sag: 0, blocks: [] }); }
  build() {
    const S = new Hew(4133); S.in(AT);
    /* the grooves: two low rails to a lane, over the walk, and on the weight's roof as far as the hollow each block comes to lie in */
    S.ink(INK.dark, KINDS.cut); for (const z of LANES) for (const e of [-1, 1]) S.block(80.1, 90.2, UP - 0.1, UP + 0.13, z + e * 1.42 - 0.14, z + e * 1.42 + 0.14, 0.04); this.g.add(S.mesh('mark:gatehall:rails', hewn(true)));
    const T = new Hew(4134); T.in(AT); T.ink(INK.dark, KINDS.cut); for (const q of LANES) { const z = q - ROW.z, x = PUSH.to - ROW.x; for (const e of [-1, 1]) T.block(x - 1.5, 9.5, -0.1, 0.13, z + e * 1.42 - 0.14, z + e * 1.42 + 0.14, 0.04); T.block(x - 1.62, x - 1.34, -0.1, 0.34, z - 1.56, z + 1.56, 0.05); } this.weight.group.add(T.mesh('mark:gatehall:rails', hewn(true)));
    LANES.forEach((z, i) => {
      const h = PUSH.half, t = PUSH.high, B = new Hew(4140 + i), R = new Runes(), group = new THREE.Group(); B.in(AT).ink(INK.band, KINDS.cut).block(-h, h, 0.02, t, -h, h, 0.16); group.add(B.mesh('mark:gatehall:block', hewn(true)));
      for (const f of [(u, w) => [h + 0.02, 0.52 + w * 0.5, u], (u, w) => [-h - 0.02, 0.52 + w * 0.5, u], (u, w) => [u, 0.52 + w * 0.5, h + 0.02], (u, w) => [u, 0.52 + w * 0.5, -h - 0.02]]) R.strip(f, -h + 0.25, h - 0.25, 0.5, 0.9, 1, { level: true }); group.add(R.mesh('mark:gatehall:block:runes')); this.g.add(group);
      const d = new Deck('mark-gatehall:block:' + i, ID, { out: (x, y) => Math.max(Math.abs(x), Math.abs(y)) - h, reach: 5, low: t }); d.body.box(PUSH.off / 2, 0, h + PUSH.off / 2, h, 0, 0, t - 0.05); d.body.floor(0, 0, h, h, 0, t, true); d.lay(); this.blocks.push({ i, z, x: PUSH.from, y: UP, vy: 0, d, group, home: false, going: 0 });
    });
    this.reset();
  }
  reset() { const done = !!flag(FLAG); this.stage = done ? 3 : 0; this.t = this.on = this.sag = 0; this.weight.to(ROW.top[+done], true); this.bars.open(done, true); for (const b of this.blocks) { b.x = done ? PUSH.to : PUSH.from; b.y = done ? ROW.top[1] : UP; b.home = done; b.vy = b.going = 0; this.set(b, true); } }
  set(b, jump) { b.d.set(b.x, b.y, b.z, 0, 0, 0, jump); b.group.position.set(b.x, b.y, b.z); }
  /* is somebody behind it and going at it? */
  pushed(b, p) {
    if (b.home || this.stage || !(p.grounded || p.airT < 0.5) /* (one steps down after the second, still pushing) */ || p.dead || !G.control || G.paused || p.mode !== 'move' || Math.abs(p.pos.y - b.y) > 0.9) return false; const dx = p.pos.x - b.x - PUSH.half; if (dx < 0 || dx > p.radius + PUSH.off + 0.4 || Math.abs(p.pos.z - b.z) > PUSH.half + 0.1) return false;
    if (!Input.move(mv)) return false; const y = G.cam.yaw; return -Math.sin(y) * mv[1] + Math.cos(y) * mv[0] < -0.55;
  }
  step(dt, p) {
    let at = null; const W = this.weight, aboard = p.grounded && !p.dead && p.deck === W.deck && p.pos.y > W.y - 1;
    for (const b of this.blocks) {
      const go = this.pushed(b, p); if (go) at = b; b.going = clamp(b.going + (go ? dt * 3 : -dt * 5), 0, 1); if (b.going > 0 && !b.home) { b.x = Math.max(PUSH.to, b.x - PUSH.pace * b.going * dt); this.grind = (this.grind || 0) - dt; if (this.grind <= 0) { this.grind = 0.62; heard('giant_drag', { x: b.x, y: b.y, z: b.z }, 0.34, 1.5); } if (G.fx && !G.noDraw && Math.random() < dt * 20) G.fx.dust({ x: b.x + 1, y: b.y + 0.05, z: b.z + (Math.random() - 0.5) * 2 }, 1); }
      const over = b.x + PUSH.half < EDGE, floor = over ? W.y : UP; if (b.y > floor + 1e-3 && !b.home) { b.vy += 18 * dt; b.y = Math.max(floor, b.y - b.vy * dt); if (b.y === floor) { b.vy = 0; heard('giant_slam', { x: b.x, y: b.y, z: b.z }, 0.5, 1.4); G.cam.shake(0.15); } } else if (over) b.y = W.y;
      if (!b.home && b.x <= PUSH.to) { b.home = true; heard('giant_slam', { x: b.x, y: b.y, z: b.z }, 0.8, 1.1); G.cam.shake(0.3); }
    }
    this.leans = !!at; if (at) Lean.step(dt, p, { x: at.x + PUSH.half, y: at.y, z: at.z, nx: 1, nz: 0, half: PUSH.half, top: at.y + PUSH.high }); if (at) p.vel.x = Math.max(p.vel.x, -PUSH.pace);
    /* it settles under each, and hangs there */
    const n = this.blocks.filter((b) => b.home).length;
    if (!this.stage) {
      const want = n * PUSH.settles; if (this.sag < want) { if (this.sag === (n - 1) * PUSH.settles) { heard('giant_lift', { x: ROW.x, y: UP, z: ROW.z }, 0.9, 0.7); this.dust(12); } this.sag = Math.min(want, this.sag + dt * 0.62); W.to(ROW.top[0] - this.sag); }
      this.on = n === 2 && this.sag >= want && aboard ? this.on + dt : 0; if (this.on > PUSH.waits) { this.stage = 1; this.t = 0; this.from = W.y; heard('giant_slam', { x: ROW.x, y: UP, z: ROW.z }, 1.3, 0.8); G.cam.shake(0.6); this.dust(40); }
    } else if (this.stage === 1) {
      this.t += dt; const k = ease(Math.min(1, this.t / PUSH.secs)); W.to(this.from + (ROW.top[1] - this.from) * k); this.load.lift(k); this.link = (this.link || 0) - dt; if (this.link <= 0) { this.link = 0.42; heard('gate_clank', { x: ROW.x, y: W.y + 6, z: ROW.z }, 0.9, 0.55); G.cam.shake(0.1); }
      if (this.t >= PUSH.secs) { this.stage = 2; this.t = 0; heard('giant_slam', { x: ROW.x, y: MID, z: ROW.z }, 1.8, 0.5); G.cam.shake(1); this.dust(60); if (!flag(FLAG)) setFlag(FLAG, true); this.bars.open(true); this.load.done(); }
    } else if (this.stage === 2) this.stage = 3;
    for (const b of this.blocks) { if (b.home) b.y = W.y; this.set(b); } for (const b of this.blocks) b.d.step(dt); W.deck.step(dt); if (this.stage && aboard && Math.abs(p.pos.y - W.y) < 0.2) p.pos.y = W.y;   /* (feet on the stone as it stops) */
  }
  dust(n) { if (!G.fx || G.noDraw) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = 9 + Math.random(); G.fx.soft.emit(ROW.x + Math.cos(a) * r, this.weight.y - Math.random() * 3, ROW.z + Math.sin(a) * r, Math.cos(a) * 1.4, -1.5, Math.sin(a) * 1.4, 2.5, 0.9, 0.3, 0.3, 0.32, 0.16, 0.4, 1.2, 1); } }
}
/* the bars at both ends of a stair in the wall, which a weight hauls up as it goes: a grid of iron in a slot, solid until it is up. They were made to keep people from going down: to one who comes to the foot of the stair from
   the hall they open (whoever has glided to the floor before a weight was down could not have got back to the weights at all) */
export class Bars {
  constructor(T, g, zone) {
    this.T = T; this.k = 0; this.to = 0; this.grids = [[T.a, T.y0], [T.b, T.y1]].map(([z, y]) => { const S = new Hew(4150); S.in(AT); S.ink(0x3a3632, KINDS.door); for (let i = 0; i < 6; i++) S.block(-0.11, 0.11, 0, 4.5, -1.75 + i * 0.7 - 0.11, -1.75 + i * 0.7 + 0.11, 0.05); for (let k = 0; k < 4; k++) S.block(-0.08, 0.08, 0.35 + k * 1.2, 0.6 + k * 1.2, -1.9, 1.9, 0.04); const m = S.mesh('mark:gatehall:bars', hewn(true)), q = new THREE.Group(); q.add(m); q.position.set(T.e * 97.1, y, z); g.add(q); return { q, y, it: zone.box(T.e * 97.1, z, 0.14, 1.9, 0, y - 0.5, y + 4.6) }; });
  }
  open(on, now) { this.to = +on; if (now) { this.k = this.to; this.put(); } }
  put() { for (const b of this.grids) { b.q.position.y = b.y + this.k * 4.35; b.it.y0 = b.y - 0.5 + this.k * 4.35; b.it.dead = this.k > 0.9; } }
  step(dt, p) {
    if (!this.to && p.grounded && Math.abs(p.pos.y - this.T.y0) < 1.2 && Math.hypot(p.pos.x - this.T.e * 95, p.pos.z - this.T.a) < 5) { this.open(true); heard('gate_clank', { x: this.T.e * 97, y: this.T.y0 + 2, z: this.T.a }, 0.9, 0.7); }
    if (this.k === this.to) return; this.k = clamp(this.k + Math.sign(this.to - this.k) * dt / 2.6, 0, 1); this.put(); }
}
