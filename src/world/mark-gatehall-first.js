/* global THREE */
/* The hall of the gate of stone (Session 4033; told by itself since 4091): the first weight, and its lesson, LOAD IT. It hangs level with the walk one comes round by, and is a little too light for what is at the other end of its chain.
   Two pale blocks stand on worn tracks that run out on to its roof, each to a place of its own size. The one that is met first is half way out along its own, over the gap: a shove, and one sees where it goes. It drops into its place, a light runs
   from there to the marks on the stone in the middle, one of the two is lit, and the weight sinks a foot (no more: from half a metre one was wedged between the walk and the block) and his hand gives. The second, and it goes: thirty-three metres, with
   whoever is on it, and the foot of the mountain goes up a step. (Until 4091 it wanted you to stand on it as well. Whoever pushed the second does already; and what has to be told is cut)
   What a block is and how one goes: mark-gatehall-block.js. Neither can be got stuck, and one can be drawn back until it has dropped into its place.
   Kept: `mark:gatehall:w1`, set as it comes to rest. Until then whoever comes back in finds it as it was */
import { G } from '../game/ctx.js';
import { flag, setFlag } from '../game/state.js';
import { Deck } from './deck.js';
import { Hew, Runes, KINDS, hewn } from './mark-loch-stone.js';
import { HERE as AT } from './mark-gatehall-shell.js';
import { PUSH, Hands, Light, Tally, stone, lane, track, place, ribbon } from './mark-gatehall-block.js';
import { ID, UP, MID, WEIGHTS } from './mark-gatehall-plan.js';

export const FLAG = 'mark:gatehall:w1';
/* metres and seconds: where each block's middle is at first, by its lane, and the furthest back it goes; where its place is; what one of them settles the weight by; how long after the second it goes; how long it is going */
export const LOADS = { from: [87.4, 82.6], back: 88.4, to: 74.3, settles: 0.26, waits: 0.9, secs: 10.5 }, LANES = [64, 72];
const ROW = WEIGHTS[0], EDGE = ROW.x + 9.6, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const heard = (n, at, vol, pitch) => G.sound && G.sound.play(n, { at, vol, pitch, carry: [40, 260] });
export const ease = (k) => { const a = 0.32; return k < a ? k * k / (a * (2 - a)) : (2 * k - a) / (2 - a); };   /* it gathers way, and is stopped by the end of its chain and not by itself */

export class First {
  constructor(weight, load, bars, g) { Object.assign(this, { weight, load, bars, g, stage: 0, t: 0, on: 0, sag: 0, blocks: [] }); }
  build() {
    const S = new Hew(4133), T = new Hew(4134), W = this.weight.group, x1 = LOADS.to - ROW.x; S.in(AT); T.in(AT); for (const z of LANES) { lane(S, z, 90.4, 80.05, UP); lane(T, z - ROW.z, 9.55, x1 - 1.45); T.ink(0x2a2d35, KINDS.cut); T.block(x1 - 1.62, x1 - 1.34, -0.1, 0.34, z - ROW.z - 1.56, z - ROW.z + 1.56, 0.05); }
    this.g.add(S.mesh('mark:gatehall:rails', hewn(true))); W.add(T.mesh('mark:gatehall:rails', hewn(true))); this.tally = new Tally(W, 2);
    LANES.forEach((z, i) => {
      const h = PUSH.half, B = stone(4140 + i), e = Math.sign(z - ROW.z), q = z - ROW.z; this.g.add(B.group);
      const d = new Deck('mark-gatehall:block:' + i, ID, { out: (x, y) => Math.max(Math.abs(x), Math.abs(y)) - h, reach: 5, low: PUSH.high }); d.body.box(0, 0, h + PUSH.off, h, 0, 0, PUSH.high - 0.05); d.body.floor(0, 0, h, h, 0, PUSH.high, true); d.lay();
      /* from its place, in to the side of the middle stone, and up it to its mark */
      const R = new Runes(), long = ribbon(R, [[x1 - 1.5, 0.045, q], [0.51, 0.045, q], [0.51, 0.045, e * 1.33], [0.51, 0.64, e * 1.33]], 0.17, 0.34), b = Light.make({ i, z, x: LOADS.from[i], y: UP, vy: 0, ax: -1, az: 0, d, group: B.group, light: B.light, home: false, going: 0, v: 0 }, long); this.blocks.push(b);
      W.add(R.mesh('mark:gatehall:lit', b.vein)); W.add(track(q, 9.5, x1 + 1.35, 0, b.run)); W.add(place(x1, q, 0, b.spot)); this.g.add(track(z, 90.2, 80.1, UP, b.run));
    });
    this.reset();
  }
  reset() { const done = !!flag(FLAG); this.stage = done ? 3 : 0; this.t = this.on = this.sag = 0; this.weight.to(ROW.top[+done], true); this.bars.open(done, true); this.weight.open(); this.tally.set(done ? 2 : 0, true); for (const b of this.blocks) { b.x = done ? LOADS.to : LOADS.from[b.i]; b.y = done ? ROW.top[1] : UP; b.vy = b.going = b.v = 0; Light.reset(b, done); this.set(b, true); } }
  set(b, jump) { b.k = (LOADS.from[b.i] - b.x) / (LOADS.from[b.i] - LOADS.to); b.d.set(b.x, b.y, b.z, 0, 0, 0, jump); b.group.position.set(b.x, b.y, b.z); }
  /* a number that is another whenever something has been done; and what is to be done next, nearest its end */
  get done() { return this.blocks.reduce((a, b) => a + b.x, 0) + this.stage * 1000; }
  get next() { return this.blocks.filter((b) => !b.home).sort((a, b) => a.x - b.x)[0] || null; }
  step(dt, p) {
    const W = this.weight, aboard = p.grounded && !p.dead && p.deck === W.deck && p.pos.y > W.y - 1;
    for (const b of this.blocks) {
      const go = b.home || this.stage ? 0 : Hands.way(b, p, (w) => (w > 0 ? b.x > LOADS.to : b.x < LOADS.back - 1e-3), dt); b.v += clamp(go * PUSH.pace - b.v, -dt * 7, dt * 4.5);
      if (b.v && !b.home) { b.x = clamp(b.x - b.v * dt, LOADS.to, LOADS.back); if (b.x === LOADS.back) b.v = 0; slide(this, b, dt, b.v); } Hands.carry(b, p, b.v, dt);
      const over = b.x + PUSH.half < EDGE, floor = over ? W.y : UP; if (b.y > floor + 1e-3 && !b.home) { b.vy += 18 * dt; b.y = Math.max(floor, b.y - b.vy * dt); if (b.y === floor) { b.vy = 0; heard('giant_slam', b, 0.5, 1.4); G.cam.shake(0.15); } } else if (over) b.y = W.y;
      if (!b.home && b.x <= LOADS.to) { b.home = true; b.v = 0; landed(b); }
      if (Light.step(b, dt, this.stage < 3 && !this.stage)) { this.tally.set(this.blocks.filter((q) => q.told).length); heard('giant_lift', { x: ROW.x, y: UP, z: ROW.z }, 0.9, 0.7); heard('gate_clank', { x: ROW.x, y: UP + 9, z: ROW.z }, 1, 0.7); G.cam.shake(0.3); this.dust(26); }
    }
    /* it settles under each, and hangs there */
    const n = this.blocks.filter((b) => b.told).length;
    if (!this.stage) {
      const want = n * LOADS.settles; if (this.sag < want) { this.sag = Math.min(want, this.sag + dt * 0.62); W.to(ROW.top[0] - this.sag); } this.load.give(0.12 * n, dt);
      this.on = n === 2 && this.sag >= want ? this.on + dt : 0; if (this.on > LOADS.waits) { this.stage = 1; this.t = 0; this.from = W.y; heard('giant_slam', { x: ROW.x, y: UP, z: ROW.z }, 1.3, 0.8); G.cam.shake(0.6); this.dust(40); W.shut(true); }
    } else if (this.stage === 1) {
      this.t += dt; const k = ease(Math.min(1, this.t / LOADS.secs)); W.to(this.from + (ROW.top[1] - this.from) * k); this.load.lift(k); this.link = (this.link || 0) - dt; if (this.link <= 0) { this.link = 0.42; heard('gate_clank', { x: ROW.x, y: W.y + 6, z: ROW.z }, 0.9, 0.55); G.cam.shake(0.1); }
      if (this.t >= LOADS.secs) { this.stage = 2; this.t = 0; heard('giant_slam', { x: ROW.x, y: MID, z: ROW.z }, 1.8, 0.5); G.cam.shake(1); this.dust(60); if (!flag(FLAG)) setFlag(FLAG, true); this.bars.open(true); W.shut(false); this.load.done(); }
    } else if (this.stage === 2) this.stage = 3;
    this.tally.step(dt); for (const b of this.blocks) { if (b.home) b.y = W.y; this.set(b); } for (const b of this.blocks) b.d.step(dt); W.deck.step(dt); W.lip(dt, p); if (this.stage && aboard && Math.abs(p.pos.y - W.y) < 0.2) p.pos.y = W.y;   /* (feet on the stone as it stops) */
  }
  dust(n) { if (!G.fx || G.noDraw) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = 9 + Math.random(); G.fx.soft.emit(ROW.x + Math.cos(a) * r, this.weight.y - Math.random() * 3, ROW.z + Math.sin(a) * r, Math.cos(a) * 1.4, -1.5, Math.sin(a) * 1.4, 2.5, 0.9, 0.3, 0.3, 0.32, 0.16, 0.4, 1.2, 1); } }
}
/* a block as it goes: the stone heard, and the dust from under its foot; and as it drops into its place */
export function slide(o, b, dt, v) { o.grind = (o.grind || 0) - dt; if (o.grind <= 0) { o.grind = 0.62; heard('giant_drag', { x: b.x, y: b.y, z: b.z }, 0.5, 1.4); G.cam.shake(0.03); } const s = v > 0 ? 1 : -1; if (G.fx && !G.noDraw && Math.random() < dt * 34) G.fx.dust({ x: b.x + b.ax * s * 1.1 + (b.az ? (Math.random() - 0.5) * 2.2 : 0), y: b.y + 0.05, z: b.z + b.az * s * 1.1 + (b.ax ? (Math.random() - 0.5) * 2.2 : 0) }, 1); }
export function landed(b) { heard('giant_slam', { x: b.x, y: b.y, z: b.z }, 0.9, 1.1); G.cam.shake(0.35); if (G.fx && !G.noDraw) { G.fx.burst({ x: b.x, y: b.y + 0.2, z: b.z }, [1.0, 0.72, 0.36], 26, 3.2, 0.03); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; G.fx.dust({ x: b.x + Math.cos(a) * 1.5, y: b.y + 0.05, z: b.z + Math.sin(a) * 1.5 }, 1); } } }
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
