/* global THREE */
/* The hall of the gate of stone (Session 4033; told by itself since 4091): the second weight, and its lesson, BALANCE IT. It is heavy enough, and does not go: a stone of the roof has come down on its north end, the two blocks that were to answer it
   have slid the same way, and it hangs leaning, jammed in its own iron. Their tracks run up to the high end, to a place for each. With each that is brought there it comes half way level under you, and with both it is, and goes: down to the landing
   seventeen metres under, and the stair in the wall behind it is opened. How far there is to go is on the stone in the middle: two marks, and a ball in a trough, which lies at the low end of it and has a ring to lie in when the roof is level.
   It leans by all that is on it, and you are on it, a little. A block goes either way until it has dropped into its place, and there is room to stand at both its ends, so nothing can be got stuck.
   Kept: `mark:gatehall:w2` */
import { G } from '../game/ctx.js';
import { flag, setFlag } from '../game/state.js';
import { Deck } from './deck.js';
import { Hew, Runes, KINDS, hewn, ownLight } from './mark-loch-stone.js';
import { lambert } from '../render/shared.js';
import { HERE as AT, INK } from './mark-gatehall-shell.js';
import { PUSH, Hands, Light, Tally, stone, lane, track, place, ribbon } from './mark-gatehall-block.js';
import { heard, ease, slide, landed } from './mark-gatehall-first.js';
import { ID, LOW, WEIGHTS } from './mark-gatehall-plan.js';

export const FLAG2 = 'mark:gatehall:w2', DEG = Math.PI / 180;
/* two lanes, by how far east of its middle they are, along which a block goes north and south, and from where (`low`) to where (`most`: with both there it is level); the fallen stone; what each weighs, and one of you; how far it leans for that; level is within `flat` of it, and this
   still, for so long; how long it is going */
export const EVEN = { lanes: [-4.4, 2.9], low: -5.2, most: 3.85, settles: 0.12, stone: [-0.9, -6.8], heavy: 1.7, block: 1.5, you: 0.4, lean: 0.28 * DEG, flat: 0.95 * DEG, still: 0.9 * DEG, waits: 1.1, secs: 7.5 };
const ROW = WEIGHTS[1], clamp = (v, a, b) => Math.min(b, Math.max(a, v)), _v = new THREE.Vector3();
/* a place on its roof, east and south of its middle, as its own space has it (it hangs a quarter turn round) */
const own = (e, s) => [s, -e], bowl = (u) => 1.0 + 0.07 * u * u;

export class Second {
  constructor(weight, load, bars, g) { Object.assign(this, { weight, load, bars, g, stage: 0, t: 0, still: 0, tilt: 0, v: 0, blocks: [] }); }
  build() {
    const S = new Hew(4233), R0 = this.weight.deck.body, W = this.weight.group; S.in(AT); this.sag = 0;
    for (const e of EVEN.lanes) { lane(S, -e, EVEN.low - 1.3, EVEN.most + 1.3); S.ink(INK.dark, KINDS.cut); for (const x of [EVEN.low - 1.32, EVEN.most + 1.32]) S.block(x - 0.14, x + 0.14, -0.1, 0.24, -e - 1.56, -e + 1.56, 0.04); }
    /* the trough, on the side of the middle stone that one comes to it by, bowed so that a ball lies in the middle of it when all is level, and the ring there; `BALL` is what lies in it */
    S.ink(INK.band, KINDS.cut); for (let i = 0; i < 12; i++) { const u = -1.8 + i * 0.3, y = bowl(u + 0.15); S.block(u, u + 0.3, 0.55, y, 1.36, 1.98, 0.01); S.block(u, u + 0.3, 0.55, y + 0.2, 1.92, 2.06, 0.02); } S.block(-1.98, -1.78, 0.4, 1.36, 1.34, 2.06, 0.04); S.block(1.78, 1.98, 0.4, 1.36, 1.34, 2.06, 0.04); R0.box(0, 1.7, 1.98, 0.36, 0, 0.3, 1.3);
    { const R = new Runes(); for (const u of [-0.31, 0.31]) R.strip((q, w) => [u + w * 0.03, bowl(u) + 0.012, q], 1.4, 1.9, 0.03, 0, 1, { level: true }); for (const u of [-0.31, 0.31]) R.strip((q, w) => [u + w * 0.03, q, 2.066], 0.6, bowl(u) + 0.2, 0.03, 0, 1, { level: true }); this.ring = ownLight(1); W.add(R.mesh('mark:gatehall:lit', this.ring)); }
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14), lambert({ color: 0xe9dcc0, emissive: new THREE.Color(0.9, 0.56, 0.24) }, { key: 'gatehall-ball' })); this.ball.name = 'mark:gatehall:ball'; W.add(this.ball); this.roll = 0; this.tally = new Tally(W, 2, 1.62, 1.3);
    /* what came down on it */
    { const [e, s] = EVEN.stone, [x, z] = own(e, s); S.in((a, b, c) => [x + a * 0.96 - c * 0.26, b + a * 0.1 + c * 0.06, z + a * 0.26 + c * 0.96]); S.ink(INK.pier, KINDS.rock); S.block(-1.15, 1.15, -0.25, 2.1, -1.5, 1.5, 0.34); S.ink(INK.band, KINDS.rock); S.lump(0.9, 0.35, 1.7, 0.6, 0.45, 0.5, 0.2, 9); S.in(AT); R0.box(x, z, 1.25, 1.6, -0.26, -0.1, 2.05); } this.weight.group.add(S.mesh('mark:gatehall:rails', hewn(true)));
    EVEN.lanes.forEach((e, i) => {
      const h = PUSH.half, B = stone(4240 + i), z = -e, q = Math.sign(z); this.g.add(B.group); B.group.rotation.order = 'YXZ';
      const d = new Deck('mark-gatehall:even:' + i, ID, { out: (x, y) => Math.max(Math.abs(x), Math.abs(y)) - h, reach: 5, low: PUSH.high }); d.body.box(0, 0, h + PUSH.off, h, 0, 0, PUSH.high - 0.05); d.body.floor(0, 0, h, h, 0, PUSH.high, true); d.lay();
      const R = new Runes(), side = q > 0 ? 2.09 : 1.33, long = ribbon(R, [[EVEN.most - 1.4, 0.045, z - q * 0.9], [0.51, 0.045, z - q * 0.9], [0.51, 0.045, q * side], [0.51, q > 0 ? 0.52 : 1.2, q * side]], 0.15, 0.3), b = Light.make({ i, e, s: EVEN.low, ax: 0, az: 1, d, group: B.group, light: B.light, home: false, v: 0, x: 0, y: 0, z: 0 }, long); this.blocks.push(b);
      W.add(R.mesh('mark:gatehall:lit', b.vein)); W.add(track(z, EVEN.low - 1.1, EVEN.most - 1.4, 0, b.run)); W.add(place(EVEN.most, z, 0, b.spot));
    }); this.reset();
  }
  get done() { return this.blocks.reduce((a, b) => a + b.s, 0) + this.stage * 1000; }
  get next() { return this.blocks.filter((b) => !b.home).sort((a, b) => b.s - a.s)[0] || null; }
  /* what is on it, north against south */
  heft(p) { const on = p && !p.dead && p.grounded && p.deck === this.weight.deck; return -EVEN.heavy * -EVEN.stone[1] + this.blocks.reduce((a, b) => a + b.s * EVEN.block, 0) + (on ? EVEN.you * clamp(p.pos.z - ROW.z, -9, 9) : 0); }
  put(y, jump) { this.weight.tip[1] = -this.tilt; this.weight.to(y, jump); for (const b of this.blocks) this.set(b, jump); }
  set(b, jump) { b.k = (b.s - EVEN.low) / (EVEN.most - EVEN.low); const [x, z] = own(b.e, b.s), q = this.weight.deck.world(x, 0, z, _v), r = this.weight.tip; b.x = q.x; b.y = q.y; b.z = q.z; b.d.set(q.x, q.y, q.z, ROW.yaw, r[0], r[1], jump); b.group.position.copy(q); b.group.rotation.set(r[0], ROW.yaw, r[1], 'YXZ'); }
  reset() { const done = !!flag(FLAG2); this.stage = done ? 3 : 0; this.t = this.still = this.v = this.sag = 0; this.tally.set(done ? 2 : 0, true); this.blocks.forEach((b) => { b.v = 0; b.s = done ? EVEN.most : EVEN.low; Light.reset(b, done); }); this.tilt = done ? 0 : this.heft() * EVEN.lean; this.bars.open(done, true); this.weight.open(); this.put(ROW.top[+done], true); }
  step(dt, p) {
    const W = this.weight, aboard = p.grounded && !p.dead && (p.deck === W.deck || this.blocks.some((b) => b.d === p.deck)) && p.pos.y > W.y - 2;
    for (const b of this.blocks) {
      const go = b.home || this.stage ? 0 : Hands.way(b, p, (w) => (w > 0 ? b.s < EVEN.most : b.s > EVEN.low), dt); b.v += clamp(go * PUSH.pace - b.v, -dt * 7, dt * 4.5);
      if (b.v) { const was = b.s; b.s = clamp(b.s + b.v * dt, EVEN.low, EVEN.most); slide(this, b, dt, b.v); if (b.s === EVEN.low && was !== b.s) { b.v = 0; heard('giant_slam', { x: b.x, y: b.y, z: b.z }, 0.6, 1.3); G.cam.shake(0.18); } } Hands.carry(b, p, b.v, dt);
      if (!b.home && b.s >= EVEN.most) { b.home = true; b.v = 0; landed(b); }
      if (Light.step(b, dt, !this.stage)) { this.tally.set(this.blocks.filter((q) => q.told).length); heard('gate_clank', { x: ROW.x, y: W.y + 9, z: ROW.z }, 1, 0.7); G.cam.shake(0.25); this.dust(26); }
    }
    { /* the ball goes to the low end */ const to = clamp(this.tilt / DEG * 0.42, -1.5, 1.5); this.roll += (to - this.roll) * Math.min(1, dt * 4); this.ball.position.set(this.roll, bowl(this.roll) + 0.24, 1.65); this.ball.rotation.z = -this.roll / 0.24; this.ring.uK.value = Math.abs(this.roll) < 0.3 ? 2.2 : 0.8; }
    if (!this.stage) {
      /* it swings to its lean as a thing on a chain does, a little past and back */
      const want = clamp(this.heft(p) * EVEN.lean, -0.16, 0.16); this.v += ((want - this.tilt) * 2.6 - this.v * 2.1) * dt; this.tilt += this.v * dt; const level = Math.abs(this.tilt) < EVEN.flat && Math.abs(want) < EVEN.flat && Math.abs(this.v) < EVEN.still; this.still = level ? this.still + dt : 0;
      this.creak = (this.creak || 0) - dt; if (Math.abs(this.v) > 0.35 * DEG && this.creak <= 0) { this.creak = 1.7; heard('giant_lift', { x: ROW.x, y: W.y + 8, z: ROW.z }, 0.55, 0.9); }
      { const n = this.blocks.filter((b) => b.told).length; this.sag += clamp(n * EVEN.settles - this.sag, -dt * 0.4, dt * 0.4); this.load.give(0.12 * n, dt); this.all = n === 2; } this.put(ROW.top[0] - this.sag); if (this.all && this.still > EVEN.waits) { this.stage = 1; this.t = 0; this.from = W.y; heard('giant_slam', { x: ROW.x, y: W.y, z: ROW.z }, 1.3, 0.8); G.cam.shake(0.6); this.dust(40); W.shut(true); }
    } else if (this.stage === 1) {
      this.t += dt; this.tilt *= Math.exp(-dt * 2.4); const k = ease(Math.min(1, this.t / EVEN.secs)); this.put(this.from + (ROW.top[1] - this.from) * k); this.load.lift(k); this.link = (this.link || 0) - dt; if (this.link <= 0) { this.link = 0.42; heard('gate_clank', { x: ROW.x, y: W.y + 6, z: ROW.z }, 0.9, 0.55); G.cam.shake(0.1); }
      if (this.t >= EVEN.secs) { this.stage = 2; this.tilt = 0; this.put(ROW.top[1]); heard('giant_slam', { x: ROW.x, y: LOW, z: ROW.z }, 1.8, 0.5); G.cam.shake(1); this.dust(60); if (!flag(FLAG2)) setFlag(FLAG2, true); this.bars.open(true); W.shut(false); this.load.done(); }
    } else { if (this.stage === 2) this.stage = 3; this.put(ROW.top[1]); }
    this.tally.step(dt);
    for (const b of this.blocks) b.d.step(dt); W.deck.step(dt); W.lip(dt, p); if (this.stage && aboard && p.deck === W.deck && Math.abs(p.pos.y - W.y) < 0.2) p.pos.y = W.y;
  }
  dust(n) { if (!G.fx || G.noDraw) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = 9 + Math.random(); G.fx.soft.emit(ROW.x + Math.cos(a) * r, this.weight.y - Math.random() * 3, ROW.z + Math.sin(a) * r, Math.cos(a) * 1.4, -1.5, Math.sin(a) * 1.4, 2.5, 0.9, 0.3, 0.3, 0.32, 0.16, 0.4, 1.2, 1); } }
}
