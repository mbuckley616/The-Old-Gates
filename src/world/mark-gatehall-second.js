/* global THREE */
/* The hall of the gate of stone (Session 4033): the second weight, and its lesson, BALANCE IT. It is heavy enough, and does not go: a stone of the roof has come down on its north end, the two blocks that were to answer it have
   slid the same way, and it hangs leaning, jammed in its own iron. Push the blocks back toward the high end and it comes level under you. It leans by all that is on it, and you are on it: too far, and a step to the other
   end is enough to mend it. Level and still for a moment, it goes: down to the landing seventeen metres under, and the stair in the wall behind it is opened.
   A block goes either way in its lane, and there is room to stand behind it at both ends, so nothing can be got stuck.
   Kept: `mark:gatehall:w2` */
import { G } from '../game/ctx.js';
import { flag, setFlag } from '../game/state.js';
import { Input } from '../core/input.js';
import { Deck } from './deck.js';
import { Hew, Runes, KINDS, hewn } from './mark-loch-stone.js';
import { HERE as AT, INK } from './mark-gatehall-shell.js';
import { Lean } from './mark-gatehall-push.js';
import { heard, ease, PUSH } from './mark-gatehall-first.js';
import { ID, LOW, WEIGHTS } from './mark-gatehall-plan.js';

export const FLAG2 = 'mark:gatehall:w2', DEG = Math.PI / 180;
/* two lanes, by how far east of its middle they are, along which a block goes north and south, and how far; the fallen stone; what each weighs, and one of you; how far it leans for that; level is within `flat` of it, and this
   still, for so long; how long it is going */
export const EVEN = { lanes: [-4.4, 2.9], most: 5.2, stone: [-0.9, -6.8], heavy: 1.7, block: 1.5, you: 0.4, lean: 0.28 * DEG, flat: 0.95 * DEG, still: 0.9 * DEG, waits: 1.3, secs: 7.5, pace: 1.2 };
const ROW = WEIGHTS[1], mv = [0, 0], clamp = (v, a, b) => Math.min(b, Math.max(a, v)), _v = new THREE.Vector3();
/* a place on its roof, east and south of its middle, as its own space has it (it hangs a quarter turn round) */
const own = (e, s) => [s, -e];

export class Second {
  constructor(weight, load, bars, g) { Object.assign(this, { weight, load, bars, g, stage: 0, t: 0, still: 0, tilt: 0, v: 0, blocks: [] }); }
  build() {
    const S = new Hew(4233), R0 = this.weight.deck.body, box = (e0, e1, s0, s1, y0, y1) => { const [a, b] = own(e0, s0), [c, d] = own(e1, s1); S.block(Math.min(a, c), Math.max(a, c), y0, y1, Math.min(b, d), Math.max(b, d), 0.04); }; S.in(AT); S.ink(INK.dark, KINDS.cut);
    for (const e of EVEN.lanes) { for (const q of [-1, 1]) box(e + q * 1.42 - 0.14, e + q * 1.42 + 0.14, -EVEN.most - 1.3, EVEN.most + 1.3, -0.1, 0.13); for (const q of [-1, 1]) box(e - 1.56, e + 1.56, q * (EVEN.most + 1.32) - 0.14, q * (EVEN.most + 1.32) + 0.14, -0.1, 0.2); }
    /* what came down on it */
    { const [e, s] = EVEN.stone, [x, z] = own(e, s); S.in((a, b, c) => [x + a * 0.96 - c * 0.26, b + a * 0.1 + c * 0.06, z + a * 0.26 + c * 0.96]); S.ink(INK.pier, KINDS.rock); S.block(-1.15, 1.15, -0.25, 2.1, -1.5, 1.5, 0.34); S.ink(INK.band, KINDS.rock); S.lump(0.9, 0.35, 1.7, 0.6, 0.45, 0.5, 0.2, 9); S.in(AT); R0.box(x, z, 1.25, 1.6, -0.26, -0.1, 2.05); } this.weight.group.add(S.mesh('mark:gatehall:rails', hewn(true)));
    EVEN.lanes.forEach((e, i) => {
      const h = PUSH.half, t = PUSH.high, B = new Hew(4240 + i), R = new Runes(), group = new THREE.Group(); B.in(AT).ink(INK.band, KINDS.cut).block(-h, h, 0.02, t, -h, h, 0.16); group.add(B.mesh('mark:gatehall:block', hewn(true)));
      for (const f of [(u, w) => [h + 0.02, 0.52 + w * 0.5, u], (u, w) => [-h - 0.02, 0.52 + w * 0.5, u], (u, w) => [u, 0.52 + w * 0.5, h + 0.02], (u, w) => [u, 0.52 + w * 0.5, -h - 0.02]]) R.strip(f, -h + 0.25, h - 0.25, 0.5, 0.9, 1, { level: true }); group.add(R.mesh('mark:gatehall:block:runes')); this.g.add(group); group.rotation.order = 'YXZ';
      const d = new Deck('mark-gatehall:even:' + i, ID, { out: (x, y) => Math.max(Math.abs(x), Math.abs(y)) - h, reach: 5, low: t }); d.body.box(0, 0, h + PUSH.off, h, 0, 0, t - 0.05); d.body.floor(0, 0, h, h, 0, t, true); d.lay(); this.blocks.push({ i, e, s: 0, d, group, going: 0 });
    }); this.reset();
  }
  /* what is on it, north against south */
  heft(p) { const on = p && !p.dead && p.grounded && p.deck === this.weight.deck; return -EVEN.heavy * -EVEN.stone[1] + this.blocks.reduce((a, b) => a + b.s * EVEN.block, 0) + (on ? EVEN.you * clamp(p.pos.z - ROW.z, -9, 9) : 0); }
  put(y, jump) { this.weight.tip[1] = -this.tilt; this.weight.to(y, jump); for (const b of this.blocks) this.set(b, jump); }
  set(b, jump) { const [x, z] = own(b.e, b.s), q = this.weight.deck.world(x, 0, z, _v), r = this.weight.tip; b.x = q.x; b.y = q.y; b.z = q.z; b.d.set(q.x, q.y, q.z, ROW.yaw, r[0], r[1], jump); b.group.position.copy(q); b.group.rotation.set(r[0], ROW.yaw, r[1], 'YXZ'); }
  reset() { const done = !!flag(FLAG2); this.stage = done ? 3 : 0; this.t = this.still = this.v = 0; this.blocks.forEach((b, i) => { b.going = 0; b.s = done ? (i ? 2.5 : EVEN.most) : -EVEN.most; }); this.tilt = done ? 0 : this.heft() * EVEN.lean; this.bars.open(done, true); this.put(ROW.top[+done], true); }
  /* who is behind a block and going at it: -1 to the north, 1 to the south, or not */
  pushed(b, p) {
    if (this.stage || !(p.grounded || p.airT < 0.3) || p.dead || !G.control || G.paused || p.mode !== 'move' || Math.abs(p.pos.y - b.y) > 1.2) return 0; const dz = p.pos.z - b.z, a = Math.abs(dz) - PUSH.half; if (a < 0 || a > p.radius + PUSH.off + 0.4 || Math.abs(p.pos.x - b.x) > PUSH.half + 0.1) return 0;
    const way = dz > 0 ? -1 : 1; if (b.s * way >= EVEN.most || !Input.move(mv)) return 0; const y = G.cam.yaw; return (-Math.cos(y) * mv[1] - Math.sin(y) * mv[0]) * way > 0.55 ? way : 0;
  }
  step(dt, p) {
    let at = null, way = 0; const W = this.weight, aboard = p.grounded && !p.dead && (p.deck === W.deck || this.blocks.some((b) => b.d === p.deck)) && p.pos.y > W.y - 2;
    for (const b of this.blocks) {
      const go = this.pushed(b, p); if (go) { at = b; way = go; b.way = go; } b.going = clamp(b.going + (go ? dt * 3 : -dt * 5), 0, 1);
      if (b.going > 0 && b.way) { const was = b.s; b.s = clamp(b.s + b.way * EVEN.pace * b.going * dt, -EVEN.most, EVEN.most); this.grind = (this.grind || 0) - dt; if (this.grind <= 0) { this.grind = 0.62; heard('giant_drag', { x: b.x, y: b.y, z: b.z }, 0.34, 1.5); } if (Math.abs(b.s) === EVEN.most && was !== b.s) { heard('giant_slam', { x: b.x, y: b.y, z: b.z }, 0.6, 1.3); G.cam.shake(0.18); } if (G.fx && !G.noDraw && Math.random() < dt * 20) G.fx.dust({ x: b.x + (Math.random() - 0.5) * 2, y: b.y + 0.05, z: b.z - b.way }, 1); }
    }
    if (!this.stage) {
      /* it swings to its lean as a thing on a chain does, a little past and back */
      const want = clamp(this.heft(p) * EVEN.lean, -0.16, 0.16); this.v += ((want - this.tilt) * 2.6 - this.v * 2.1) * dt; this.tilt += this.v * dt; const level = Math.abs(this.tilt) < EVEN.flat && Math.abs(want) < EVEN.flat && Math.abs(this.v) < EVEN.still; this.still = level && aboard ? this.still + dt : 0;
      this.creak = (this.creak || 0) - dt; if (Math.abs(this.v) > 0.35 * DEG && this.creak <= 0) { this.creak = 1.7; heard('giant_lift', { x: ROW.x, y: W.y + 8, z: ROW.z }, 0.55, 0.9); }
      this.put(ROW.top[0]); if (this.still > EVEN.waits) { this.stage = 1; this.t = 0; heard('giant_slam', { x: ROW.x, y: W.y, z: ROW.z }, 1.3, 0.8); G.cam.shake(0.6); this.dust(40); }
    } else if (this.stage === 1) {
      this.t += dt; this.tilt *= Math.exp(-dt * 2.4); const k = ease(Math.min(1, this.t / EVEN.secs)); this.put(ROW.top[0] + (ROW.top[1] - ROW.top[0]) * k); this.load.lift(k); this.link = (this.link || 0) - dt; if (this.link <= 0) { this.link = 0.42; heard('gate_clank', { x: ROW.x, y: W.y + 6, z: ROW.z }, 0.9, 0.55); G.cam.shake(0.1); }
      if (this.t >= EVEN.secs) { this.stage = 2; this.tilt = 0; this.put(ROW.top[1]); heard('giant_slam', { x: ROW.x, y: LOW, z: ROW.z }, 1.8, 0.5); G.cam.shake(1); this.dust(60); if (!flag(FLAG2)) setFlag(FLAG2, true); this.bars.open(true); this.load.done(); }
    } else { if (this.stage === 2) this.stage = 3; this.put(ROW.top[1]); }
    if (at) { Lean.step(dt, p, { x: at.x, y: at.y, z: at.z - way * PUSH.half, nx: 0, nz: -way, half: PUSH.half, top: at.y + PUSH.high }); p.vel.z = way > 0 ? Math.min(p.vel.z, EVEN.pace) : Math.max(p.vel.z, -EVEN.pace); } this.leans = !!at;
    for (const b of this.blocks) b.d.step(dt); W.deck.step(dt); if (this.stage && aboard && p.deck === W.deck && Math.abs(p.pos.y - W.y) < 0.2) p.pos.y = W.y;
  }
  dust(n) { if (!G.fx || G.noDraw) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = 9 + Math.random(); G.fx.soft.emit(ROW.x + Math.cos(a) * r, this.weight.y - Math.random() * 3, ROW.z + Math.sin(a) * r, Math.cos(a) * 1.4, -1.5, Math.sin(a) * 1.4, 2.5, 0.9, 0.3, 0.3, 0.32, 0.16, 0.4, 1.2, 1); } }
}
