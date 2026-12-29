/* global THREE */
// A rope that hangs and is climbed (Session 3955). Michael, 28 Dec 2026: "Ropes don't move at all, which feels odd. They should sway just slightly", and of its top,
// "They should swing to one side of the rope and treat it as a solid object they cannot just walk through."
//
//   const R = new Rope({ zone, foot: [x, y, z], top: [x, y, z], out: [x, z], mesh })     hung from `top`; `out` is the side it is climbed from, `mesh` what is drawn of it, in the world's own places
//   R.step(dt)                    once a frame while it is near: it sways, and `mesh` is bent to it
//   R.way                         what the hands and feet are on (`wayOf`, actors/climb.js): its line is the rope as it hangs this moment, so whoever holds it goes with it
//   R.shut(on)                    is it there to walk into: a thin post, which slides one round it
// One who climbs it at their own pace is the rope's to move:
//   R.take(p, over)               takes hold, from the ground, or from the floor at its top when `over` is that floor
//   R.ride(p, dt, by, run, over)  a step of it. `by` over 0 is up, under 0 is down; 'on' while they hold it, 'foot' when they are down, 'top' when they stand at its top
//                                 down with `run` is a slide (`slip`, actors/climb.js; Session 3986): `R.way.slip` is how fast, and 'foot' is then a landing with the knees bent (`landed`, there)
//   R.leave(p, x, y, z)           let go, thrown off at so much
// `over` is the floor stepped off to: { y, into: [x, z], at: [x, z] }: its height, which way is on to it, and its edge before the rope. The body goes round the rope to whichever side there is
// floor, drawing the rope in with it, and steps off there; where there is none on either side it stays on the rope.
//
// A rope of the game's own, with its prompts at both ends, is one call more (Session 4066): taken with the hands wherever one stands by it, and stepped off its top or let go of; nothing goes dark.
//   const c = new Climbed({ id, R, over, on, low: [x, y, z], away, soft, words: [up, down] })   and `c.update(dt)` once a frame, before `R.step` is wanted: it does that too. `on()`: is it there; `low`: where one takes it from under it, within `r`; `away`: the way one is sent who lets go (the way they face from, if not given); `soft`: all that lies under it is water, and a fall from it costs nothing
//
// It hangs as a weight on a line does, once for the part over the hands and once for what is under them. Slightly: nothing here moves it further than MOST from where it hangs.
import { G, say } from '../game/ctx.js';
import { addSpot } from '../game/play.js';
import { Input } from '../core/input.js';
import { Zones } from './collide.js';
import { landed, paceOf, room, slip, wayOf } from '../actors/climb.js';
import { clamp, lerp, smooth } from '../core/util.js';

/* metres, but `air` (radians, what the air does to it alone), `drag` (how soon it is still), `hand` and `hold` (metres a second: what a move of the hands and a taking hold give it), `round` (radians round the rope, off its top), `secs` */
export const HANG = { most: 0.3, air: 0.008, drag: 0.5, hand: 0.1, hold: 0.3, bend: 0.05, off: 0.3, grip: 1.25, draw: 0.62, round: 1.75, secs: 1.15, take: 0.35 };
const mv = [0, 0];
export class Rope {
  constructor({ zone, foot, top, out, mesh = null, r = 0.06, solid = true, thick = 0.026 }) {
    const N = Math.max(14, Math.ceil((top[1] - foot[1]) / 0.4));   /* (a hand is on the line between two of these: on a long rope they are as near each other as on a short one) */
    this.foot = foot; this.top = top; this.L = top[1] - foot[1]; this.a = [0, 0]; this.w = [0, 0]; this.q = [0, 0]; this.v = [0, 0]; this.g = foot[1] + this.L * 0.35; this.load = null; this.k = 0; this.seed = foot[0] * 1.7 + foot[2]; this.zone = zone;
    this.p = Array.from({ length: N + 1 }, (_, i) => [0, 1, 2].map((j) => lerp(foot[j], top[j], i / N))); const l = Math.hypot(...out) || 1; this.o0 = [out[0] / l, out[1] / l];
    this.way = wayOf({ kind: 'rope', p: this.p, hi: top[1], out, step: 0.12, r: thick /* how thick it is to a hand: half through, in metres */ }); this.way.rope = this; this.mesh = mesh; this.base = mesh ? mesh.geometry.attributes.position.array.slice() : null; if (mesh) mesh.frustumCulled = false; this.pt = [0, 0];
    this.post = solid ? Zones[zone].circle((foot[0] + top[0]) / 2, (foot[2] + top[2]) / 2, r + Math.hypot(top[0] - foot[0], top[2] - foot[2]) / 2, foot[1] - 0.6, top[1]) : null;
  }
  shut(on) { if (this.post) this.post.dead = !on; }
  /* how far it is from where it hangs, at a height */
  by(y, i) { return this.lip ? this.lipped(y, i) : this.free_(y, i); }
  /* over the edge of the floor at its top: drawn in with a body that steps off there, it lies against the edge and hangs from it, and does not go through the boards (`lip`: the floor stepped off to, for as long as it is; Session 4066) */
  lipped(y, i) {
    const v = this.lip, I = v.into, g = this.load ?? this.g, x = this.free_(y, 0), z = this.free_(y, 1), d = x * I[0] + z * I[1]; if (y >= g) return i ? z : x;
    const most = this.gap, k = clamp((y - v.y) / Math.max(0.05, g - v.y), 0, 1), h = this.free_(g, 0) * I[0] + this.free_(g, 1) * I[1], lim = lerp(Math.min(most, h), Math.max(h, 0), k), off = d > lim ? d - lim : 0; return (i ? z : x) - I[i] * off;
  }
  free_(y, i) { const T = this.top[1], g = this.g, u = Math.max(0, (g - y) / Math.max(0.5, g - this.foot[1])), b = (y - g) / 0.8; return this.a[i] * (T - Math.max(y, g)) + this.q[i] * u * u * (3 - u) / 2 - this.way.out[i] * HANG.bend * this.k * Math.exp(-b * b); }
  /* where it is, at a height */
  at(y) { const t = clamp((y - this.foot[1]) / this.L, 0, 1); this.pt[0] = lerp(this.foot[0], this.top[0], t) + this.by(y, 0); this.pt[1] = lerp(this.foot[2], this.top[2], t) + this.by(y, 1); return this.pt; }
  kick(x, z) { const l = this.top[1] - this.g; this.w[0] += x / l; this.w[1] += z / l; }
  step(dt) {
    const n = Math.max(1, Math.ceil(dt * 120)), h = Math.min(dt, 0.1) / n;
    for (let j = 0; j < n; j++) {
      /* the hands' height is where it bends; with nobody on it that is a third of the way up */
      this.g += ((this.load ?? this.foot[1] + this.L * 0.35) - this.g) * Math.min(1, h * (this.load === null ? 1.6 : 9)); this.k += ((this.load === null ? 0 : 1) - this.k) * Math.min(1, h * 6);
      const l = Math.max(0.6, this.top[1] - this.g), t = Math.max(0.4, this.g - this.foot[1]);
      for (let i = 0; i < 2; i++) {
        const air = HANG.air * (Math.sin(G.t * (0.62 + 0.13 * i) + this.seed + i * 2) + 0.6 * Math.sin(G.t * (1.07 - 0.1 * i) + i + this.seed * 2)), f = this.drawn ? 0 : -9.8 / l * (this.a[i] - air) - HANG.drag * this.w[i]; this.w[i] = this.drawn ? 0 : this.w[i] + f * h; this.a[i] += this.w[i] * h;
        this.v[i] += (-9.8 / t * this.q[i] - 1.1 * this.v[i] - 0.5 * f * l) * h; this.q[i] = clamp(this.q[i] + this.v[i] * h, -HANG.most, HANG.most);
      }
      const m = Math.hypot(this.a[0], this.a[1]) * l; if (!this.drawn && m > HANG.most) { const k = HANG.most / m; this.a[0] *= k; this.a[1] *= k; this.w[0] *= k; this.w[1] *= k; }
    }
    this.lay();
  }
  lay() {
    for (const q of this.p) { const c = this.at(q[1]); q[0] = c[0]; q[2] = c[1]; } if (!this.mesh || G.noDraw) return;
    const A = this.mesh.geometry.attributes.position, P = A.array, B = this.base; for (let i = 0; i < P.length; i += 3) { const y = B[i + 1]; P[i] = B[i] + this.by(y, 0); P[i + 2] = B[i + 2] + this.by(y, 1); } A.needsUpdate = true;
  }

  // ---- one who climbs it
  /* the side to step off on: 1 or −1, or 0 for none. The way they push, if there is floor there, and else the side they are given */
  side(over, want = 0) {
    const Z = Zones[this.zone], room = (s) => { const x = over.at[0] + over.into[0] * 0.62 - over.into[1] * s * 0.6, z = over.at[1] + over.into[1] * 0.62 + over.into[0] * s * 0.6; return Math.abs(Z.groundAt(x, z, over.y + 0.3) - over.y) < 0.25 && !Z.blocked(x, over.y + 0.4, z, 0.3); };
    const s = want < 0 ? -1 : 1; return room(s) ? s : room(-s) ? -s : 0;
  }
  take(p, over = null) {
    this.x0 = [p.pos.x, p.pos.y, p.pos.z]; this.t = 0; this.u = 0; this.back = false; this.hand = 0; this.s = Math.max(0, p.pos.y - this.foot[1]) + 0.05; this.drawn = false;
    if (over) { const dx = p.pos.x - over.at[0], dz = p.pos.z - over.at[1]; this.turn = this.side(over, -dx * over.into[1] + dz * over.into[0]) || 1; this.u = 1; this.back = true; this.s = over.y - this.foot[1] - 0.12; }
    Object.assign(p, { mode: 'ride', act: null, block: false, armed: false, target: null, sneak: false, gliding: false, leaping: false, charge: -1, hung: this.way }); p.vel.set(0, 0, 0); Input.clear('jump'); this.kick(-this.o0[0] * HANG.hold, -this.o0[1] * HANG.hold);
  }
  /* let go of, and nothing else: for whatever knocks or pulls one off it and says itself how they go. From the body it is `p.hung.rope` */
  free(p) { this.load = null; this.way.slip = 0; this.drawn = false; this.way.out[0] = this.o0[0]; this.way.out[1] = this.o0[1]; if (p.hung === this.way) p.hung = null; }
  leave(p, x = 0, y = 0, z = 0) { this.free(p); p.hung = null; if (p.mode === 'ride') p.mode = 'move'; p.vel.set(x, y, z); p.grounded = false; p.airT = 0.1; this.kick(-x * 0.3, -z * 0.3); }
  ride(p, dt, by, run, over) {
    if (over) { this.lip = over; this.gap = (over.at[0] - this.top[0]) * over.into[0] + (over.at[1] - this.top[2]) * over.into[1] - 0.07; } const top = over ? over.y - this.foot[1] - 0.12 : this.cap || this.L - 2.1, o = this.way.out; this.t = Math.min(1, this.t + dt / HANG.take);
    if (this.u > 0 || this.back) {
      /* round it, or back round it from the floor */
      this.u = clamp(this.u + (this.back ? -dt : dt) / HANG.secs * (this.back && this.t < 1 ? 0 : 1), 0, 1); if (this.back && this.u <= 0) this.back = false;
    } else if (this.t > 0.5) {
      const left = by < 0 || this.way.slip > 0 ? Math.min(room(p), this.s) : 1, fell = slip(this.way, dt, by < 0 && !!run, left), v = by && fell < 0 ? paceOf(this.way, by, by > 0 && run) : 0; this.s = Math.min(top, this.s + (fell > 0 ? -fell : v < 0 ? -Math.min(-v * dt, left) : v * dt)); const n = Math.floor(this.s / 0.36); if (n !== this.hand) { const e = n & 1 ? 1 : -1; this.kick(-o[1] * e * HANG.hand - o[0] * 0.04, o[0] * e * HANG.hand - o[1] * 0.04); this.hand = n; this.moved = true; }
      if ((this.s <= 0.002 || (left <= 0.002 && room.floor)) && (by < 0 || fell >= 0)) { this.fast = fell >= 0; if (this.fast) landed(p); this.leave(p, this.o0[0] * 0.8, 0, this.o0[1] * 0.8); return 'foot'; }
      if (over && this.s >= top && by > 0) { this.turn = this.side(over, Input.move(mv) ? mv[0] : 0); if (this.turn) this.u = 1e-3; }
    }
    const e = smooth(0, 1, this.u), an = HANG.round * e * (this.turn || 1), y = this.foot[1] + this.s + (over ? 0.17 * smooth(0, 0.6, this.u) : 0), c = Math.cos(an), s = Math.sin(an), I = over ? over.into : [0, 0];
    /* `turn` 1 is to the right of one who goes on to the floor. They face it from `o0`, which looks back at them, so that is this way round */
    o[0] = this.o0[0] * c + this.o0[1] * s; o[1] = this.o0[1] * c - this.o0[0] * s;
    this.load = y + HANG.grip; if (e > 0) { this.drawn = true; this.g += (this.load - this.g) * Math.min(1, dt * 40); const l = Math.max(0.6, this.top[1] - this.g); /* (by where it bends this moment: on a rope of 27 metres, taken from its top, the hands' own height had the whole of it out by four; Session 4066) */ for (let i = 0; i < 2; i++) this.a[i] = lerp(this.a[i], I[i] * HANG.draw * e / l, Math.min(1, dt * 14)); } else this.drawn = false;
    const g = this.at(this.load), x = g[0] + o[0] * (HANG.off + HANG.bend), z = g[1] + o[1] * (HANG.off + HANG.bend), k = smooth(0, 1, this.t); p.pos.set(lerp(this.x0[0], x, k), lerp(this.x0[1], y, k), lerp(this.x0[2], z, k)); p.vel.set(0, 0, 0); p.yaw = Math.atan2(o[0], o[1]); p.grounded = true; p.airT = 0;
    const Z = Zones[p.zone]; if (Z && (Z.open || Z.water)) p.wet = clamp(p.waterY - p.pos.y, 0, 1.25);   /* how deep one hangs in the water, if at all: it kept what it was when the rope was taken, and the drowned clawed one who had climbed fifteen metres off them (Session 4066) */
    if (this.u >= 1 && !this.back) { const S = this.turn; this.leave(p); p.grounded = true; p.airT = 0; p.pos.y = over.y + 0.02; p.vel.set(I[0] * 1.6 - I[1] * S * 0.5, 0, I[1] * 1.6 + I[0] * S * 0.5); return 'top'; }
    return 'on';
  }
}

export class Climbed {
  constructor({ id, R, over, on, low, away = null, soft = false, r = 1.7, words = ['Climb the rope', 'Climb down the rope'] }) {
    this.R = R; this.away = away || R.o0; this.soft = soft; this.kept = 0; this.over = over; this.on = on; this.held = false; const zone = R.zone, free = () => on() && !this.held && G.player.mode === 'move', I = over.into;
    addSpot({ id: id + ':up', zone, x: low[0], y: low[1], z: low[2], r, door: true /* (offered in a fight as well: it is a way out of one) */, label: words[0], when: free, act: () => this.take(null) });
    addSpot({ id: id + ':down', zone, x: over.at[0] + I[0] * 0.55, y: over.y, z: over.at[1] + I[1] * 0.55, r: 1.35, door: true, label: words[1], when: free, act: () => this.take(over) });
  }
  take(over) { this.held = true; say('town_rope', G.player.pos, 0.7); this.R.take(G.player, over); }
  update(dt) {
    const R = this.R, on = this.on(); R.shut(on); if (!on) { if (this.held) this.off(); return; } R.step(dt); if (this.kept) this.keep(); if (!this.held) return;
    const p = G.player; if (p.mode !== 'ride' || p.hung !== R.way || p.dead || p.down || G.zone !== R.zone) { this.off(); return; }
    const go = G.control && !G.paused && Input.move(mv) ? mv[1] : 0, by = go > 0.3 ? 1 : go < -0.3 ? -1 : 0;
    if (G.control && Input.buffered('jump', 0.13)) { this.held = false; const w = this.away; R.leave(p, w[0] * 2.4, 3.4, w[1] * 2.4); p.softFall = this.soft; say('jump', p.pos, 0.6); return; }
    const r = R.ride(p, dt, by, Input.down('sprint'), this.over), v = R.way.slip || 0; if (v > 0 && G.sound) G.sound.hold('slide_rope', smooth(0.5, 2.2, v), Math.min(1, v / 4)); if (R.moved) { R.moved = false; if (!v) say('fog_rope', p.pos, 0.22); }
    if (r === 'on') return; this.held = false; if (r === 'top') { this.kept = G.t + 0.3; this.keep(); } if (r !== 'foot') return; const wet = p.pos.y < p.waterY - 0.3; if (wet) { p.offIce = G.t + 1; p.vel.set(0, 0, 0); } /* (let down in to the water, one is left swimming in it and does not go under: game/diving.js, `plunge`) */ if (R.fast || wet) say(wet ? 'step_water' : 'land', p.pos, 0.4);
  }
  /* one comes off a rope with the push that climbed it still held, and it is a push over the edge again when the view looks out there: until it is let go they are kept on the floor they have come to (Session 4066) */
  keep() {
    const p = G.player, V = this.over, I = V.into, push = Input.move(mv), s = Math.sin(G.cam.yaw), c = Math.cos(G.cam.yaw), in_ = push ? (c * mv[0] - s * mv[1]) * I[0] - (s * mv[0] + c * mv[1]) * I[1] : 0;
    if (p.mode !== 'move' || p.dead || G.zone !== this.R.zone || Math.abs(p.pos.y - V.y) > 1.2 || (G.t > this.kept && (!push || in_ > 0.1))) { this.kept = 0; return; }
    if (push && in_ <= 0.1) p.kneesT = Math.max(p.kneesT || 0, G.t + 0.1);
  }
  off() { this.held = false; this.R.free(G.player); if (G.player.mode === 'ride') G.player.mode = 'move'; }
}
