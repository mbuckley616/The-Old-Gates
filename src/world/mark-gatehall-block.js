/* global THREE */
/* The hall of the gate of stone (Session 4091): what one can lay hands on in it, and how it is told from everything else. His note, 29 Dec 2026, of the hall as Session 4033 left it: "Not very clear. I think the blocks need to be
   more visually enticing so it's clear they need to be pushed." So one rule for the whole hall: WHAT IS PALE AND LIT IS WHAT THERE IS TO DO, and nothing else in it is either.
     Block    a stone that is pushed: pale and smooth, two hand-holds cut in each of the faces one goes at, the gate's writing round it, which wakes as one comes near or looks at it
     lane()   the track it goes on: floor worn pale by the dragging of it, writing down the middle that runs the way it is to go, and an outline of its own size, lit, where it belongs
     ribbon() a line of writing laid along a floor and up a face
     Tally    as many dark marks as there are things to do, and one lit for each that is done
     Hands    who is at what. `Hands.offer` says there is something to lay hold of here (the prompt, and the key); `Hands.push` moves blocks
   A block goes by being walked at, or with the key held at either face: *Push* from behind it, *Pull* from before it, and with the key held one can go the other way with it too. It is always on its track, and nothing holds it but its ends. */
import { G } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { Hew, Runes, KINDS, hewn, ownLight } from './mark-loch-stone.js';
import { HERE as AT, INK } from './mark-gatehall-shell.js';
import { Lean } from './mark-gatehall-push.js';

/* a block: half its side and its height (low enough to see over); how much further out it is solid at the faces one goes at, so that there is room for two arms; its pace; its hand-holds: how far out from the middle, half as wide, from and
   to, how deep */
export const PUSH = { half: 1.15, high: 1.55, off: 0.16, pace: 1.5, hold: 0.31, wide: 0.17, y0: 0.98, y1: 1.33, deep: 0.13, least: 0.55 /* one press of the key is a shove of so many seconds */ };
export const PALE = 0xe2d8c0, WORN = 0xb4ab98;
const mv = [0, 0], clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sat = (v) => clamp(v, 0, 1);

/* a line of writing through places, flat on a floor or up a wall. `s0`: how many metres of the same line came before it. Gives back how long it is by its end */
export function ribbon(R, pts, hw, size, s0 = 0) {
  let s = s0, side = [0, 0, 1]; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), h = Math.hypot(d[0], d[2]); if (l < 1e-3) continue; if (h > 0.01) side = [-d[2] / h, 0, d[0] / h]; const q = side, at0 = s; R.strip((u, w) => { const k = (u - at0) / l; return [a[0] + d[0] * k + q[0] * w * hw, a[1] + d[1] * k, a[2] + d[2] * k + q[2] * w * hw]; }, s, s + l, hw, size, 1, { level: true }); s += l; }
  return s;
}
/* the outline of a square on a floor: how big, how thick its line, at a place */
const square = (R, x, y, z, h, t) => { for (const e of [-1, 1]) { R.strip((u, w) => [x + u, y, z + e * h + w * t], -h - t, h + t, t, 0, 1, { level: true }); R.strip((u, w) => [x + e * h + w * t, y, z + u], -h - t, h + t, t, 0, 1, { level: true }); } };
/* a track along x at `z`, between x0 and x1, its floor at `y`. `S` the stone of it */
export function lane(S, z, x0, x1, y = 0) {
  const a = Math.min(x0, x1), b = Math.max(x0, x1); S.ink(INK.dark, KINDS.cut); for (const e of [-1, 1]) S.block(a, b, y - 0.1, y + 0.035, z + e * 1.4 - 0.09, z + e * 1.4 + 0.09, 0.015);
  S.ink(WORN, KINDS.door); for (const e of [-1, 1]) S.block(a, b, y - 0.1, y + 0.022, z + e * 0.82 - 0.42, z + e * 0.82 + 0.42, 0.01);
  /* scores, where a corner of it caught */
  S.ink(0xded6c4, KINDS.door); for (let i = 0; i < 7; i++) { const l = 1 + S.rnd() * (b - a) * 0.5, u = a + S.rnd() * Math.max(0, b - a - l), q = z + (S.rnd() < 0.5 ? -1 : 1) * (0.5 + S.rnd() * 0.64); S.block(u, Math.min(b, u + l), y, y + 0.028, q - 0.018, q + 0.018, 0.005); }
}
/* and what is lit of it, in two: the writing that runs from x0 to x1, and the place at x1 */
export function track(z, x0, x1, y, own) { const R = new Runes(); ribbon(R, [[x0, y + 0.04, z], [x1, y + 0.04, z]], 0.24, 0.48); return R.mesh('mark:gatehall:lit', own); }
export function place(x, z, y, own) { const R = new Runes(); square(R, x, y + 0.045, z, PUSH.half + 0.13, 0.075); square(R, x, y + 0.045, z, 0.42, 0.04); return R.mesh('mark:gatehall:lit', own); }

/* the stone itself, along its own x: the two faces at x = -h and h are those one goes at */
export function stone(seed) {
  const h = PUSH.half, t = PUSH.high, S = new Hew(seed), g = new THREE.Group(), { hold, wide, y0, y1, deep } = PUSH, c = h - deep, B = (...q) => S.block(...q), L = { light: ownLight(0.4) }; S.in(AT);
  S.ink(PALE, KINDS.door); B(-c, c, 0.02, 0.4, -h, h, 0.07); B(-c, c, 0.86, t, -h, h, 0.13); S.ink(0x5b5a58, KINDS.door); B(-c, c, 0.36, 0.9, -h + 0.05, h - 0.05, 0.02);
  for (const e of [-1, 1]) {
    const X = (d0, d1) => [Math.min(e * d0, e * d1), Math.max(e * d0, e * d1)], F = (za, zb, ya, yb, w = 0.05) => B(...X(c - 0.06, h), ya, yb, za, zb, w); S.ink(PALE, KINDS.door); F(-h, h, 0.02, 0.4, 0.06); F(-h, h, y1, t, 0.08); F(-h, h, 0.86, y0, 0.02); F(-h, -hold - wide, y0, y1); F(hold + wide, h, y0, y1); F(-hold + wide, hold - wide, y0, y1);
    S.ink(0x5b5a58, KINDS.door); F(-h + 0.05, h - 0.05, 0.38, 0.88, 0.02); S.ink(0x3b3835, KINDS.door); for (const q of [-1, 1]) B(...X(c - 0.04, c + 0.012), y0 - 0.02, y1 + 0.02, q * hold - wide - 0.02, q * hold + wide + 0.02, 0.005);
    /* the lip under each, gone smooth where hands have been */
    S.ink(0xf6eedb, KINDS.door); for (const q of [-1, 1]) B(...X(h - 0.02, h + 0.018), y0 - 0.05, y0 + 0.012, q * hold - wide - 0.05, q * hold + wide + 0.05, 0.015);
  } g.add(S.mesh('mark:gatehall:block', hewn(true)));
  const R = new Runes(), m = 0.63, d = h + 0.012; for (const f of [(u, w) => [d, m + w * 0.19, -u], (u, w) => [-d, m + w * 0.19, u], (u, w) => [u, m + w * 0.19, d - 0.025], (u, w) => [-u, m + w * 0.19, -d + 0.025]]) R.strip(f, -h + 0.14, h - 0.14, 0.19, 0.38, 1, { level: true });
  /* and a line round each hold, and round its top: what is seen of it from over the hall */
  for (const e of [-1, 1]) for (const q of [-1, 1]) { const a = q * hold - wide - 0.035, b = q * hold + wide + 0.035, x = e * (h + 0.014), y2 = y1 + 0.035; R.strip((u, w) => [x, y2 + w * 0.014, u], a, b, 0.014, 0, 1, { level: true }); for (const s of [a, b]) R.strip((u, w) => [x, u, s + w * 0.014], y0, y2, 0.014, 0, 1, { level: true }); }
  square(R, 0, t + 0.012, 0, h - 0.3, 0.035); g.add(R.mesh('mark:gatehall:lit', L.light)); L.group = g; return L;
}
/* how much one is at a thing: near it, or looking at it from further off */
export function minded(x, y, z) {
  const p = G.player, d = Math.hypot(p.pos.x - x, (p.pos.y - y) * 2, p.pos.z - z), near = sat((13 - d) / 9), c = G.camera; let look = 0; if (c && d < 46) { const vx = x - c.position.x, vy = y + 0.8 - c.position.y, vz = z - c.position.z, l = Math.hypot(vx, vy, vz) || 1, e = c.matrixWorld.elements; look = sat((-(vx * e[8] + vy * e[9] + vz * e[10]) / l - 0.965) / 0.03); }
  return Math.max(near, look * 0.8);
}
/* the marks: `n` of them on every side of the block in the middle of a weight's roof, whose half breadth is `h`, at a height */
export class Tally {
  constructor(g, n, y = 1.05, h = 1.3) {
    const S = new Hew(4391), w = n > 2 ? 0.27 : 0.33, gap = n > 2 ? 0.78 : 1.02; S.in(AT); S.ink(0x17181c, KINDS.door); const sides = [(u, v, d) => [h + d, v, -u], (u, v, d) => [-h - d, v, u], (u, v, d) => [u, v, h + d], (u, v, d) => [-u, v, -h - d]]; this.lit = [];
    for (let i = 0; i < n; i++) { const u0 = (i - (n - 1) / 2) * gap, R = new Runes(), L = ownLight(0); for (const f of sides) { S.in(f); S.block(u0 - w - 0.07, u0 + w + 0.07, y - w - 0.07, y + w + 0.07, -0.05, 0.03, 0.02); R.strip((u, q) => f(u0 + u, y + q * w, 0.045), -w, w, w, 0, 1, { level: true }); } g.add(R.mesh('mark:gatehall:lit', L)); this.lit.push({ L, k: 0, on: false }); } g.add(S.mesh('mark:gatehall:marks', hewn(true)));
  }
  set(n, now = false) { this.lit.forEach((q, i) => { q.on = i < n; if (now) q.k = +q.on; }); }
  step(dt) { for (const q of this.lit) { q.k += (+q.on - q.k) * Math.min(1, dt * 5); q.L.uK.value = q.k * 1.9; } }
}

/* ---- the hands. One thing at a time, the nearest; the hall has one spot for the key, and it is wherever that thing is (`SPOT_AT`) */
export const SPOT_AT = { id: 'mark-gatehall-hand', x: 0, y: 0, z: 0, r: 3, label: 'Push', when: () => !!Hands.now && !Hands.held, act: () => { const o = Hands.now; if (o) o.go(); } };
export const Hands = {
  now: null, next: null, held: null, face: null, work: 0, t: 0, walked: false,
  reset() { this.now = this.next = this.held = this.face = null; this.t = 0; },
  free: (p) => (p.grounded || p.airT < 0.5) && !p.dead && G.control && !G.paused && !p.rapt && p.mode === 'move' && !p.act,
  /* something is here: { d: how far, label, go(), face } */
  offer(o) { if (!this.next || o.d < this.next.d) this.next = o; },
  /* before the pieces are stepped, and after */
  begin() { if (this.held) this.held.kept = false; this.next = null; this.face = null; this.work = 0; },
  end(dt, p) {
    if (this.held && !this.held.kept) this.held = null; this.now = this.held ? null : this.next; const o = this.now, s = (G.at && G.at.spotOf && G.at.spotOf(SPOT_AT.id)) || null; if (s && o) { s.x = p.pos.x; s.z = p.pos.z; s.y = p.pos.y; s.label = o.label; }
    /* hands are laid on it before anything is pressed, by one who stands at it and looks at it */
    if (!this.face && o && o.face && o.rest && p.vel.x ** 2 + p.vel.z ** 2 < 0.2 && !G.foes.some((f) => !f.dead && f.ai === 'fight' && f.zone === G.zone && f.dist(p) < 25)) { const f = o.face; if (Math.sin(p.yaw) * f.nx + Math.cos(p.yaw) * f.nz > 0.75) this.face = f; }
    if (p.act || p.block) this.face = null; Lean.step(dt, p, this.face, this.work);
  },
  /* where one stands to a block: -1 behind it, 1 before it (as it goes to its place), 0 not at it. `b`: x, y, z, `ax`, `az` the way home */
  at(b, p, slack = 0) { const dx = p.pos.x - b.x, dz = p.pos.z - b.z, along = dx * b.ax + dz * b.az, off = Math.abs(dx * -b.az + dz * b.ax), gap = Math.abs(along) - PUSH.half; if (Math.abs(p.pos.y - b.y) > 1.2 || off > PUSH.half + 0.1 || gap < -0.05 || gap > p.radius + PUSH.off + 0.4 + slack) return 0; b.gap = gap; return along < 0 ? -1 : 1; },
  faceOf(b, side) { const nx = b.ax * side, nz = b.az * side; return { x: b.x + nx * PUSH.half, y: b.y, z: b.z + nz * PUSH.half, nx, nz, half: PUSH.half, top: b.y + PUSH.high, hold: PUSH.hold, deep: PUSH.deep }; },
  /* which way a block is being moved now: 1 home, -1 back from it, 0 not. `can(way)` says whether it may go that way */
  way(b, p, can, dt) {
    if (this.held && this.held.b === b) {
      const h = this.held; h.t += dt; h.kept = true; if (!this.free(p) || p.hp < h.hp - 0.5 || (h.t > PUSH.least && !Input.down('interact')) || !this.at(b, p, 0.7)) { this.held = null; return 0; }
      let w = h.way; if (Input.move(mv)) { const y = G.cam.yaw, k = (-Math.sin(y) * mv[1] + Math.cos(y) * mv[0]) * b.ax + (-Math.cos(y) * mv[1] - Math.sin(y) * mv[0]) * b.az; if (Math.abs(k) > 0.4) w = Math.sign(k); } this.face = this.faceOf(b, h.side); this.work = 1; G.held = { label: w === h.side ? 'Pull' : 'Push', k: b.k, t: G.t }; if (!can(w)) { if (w === h.way) this.held = null; return 0; } return w;
    }
    if (this.held || !this.free(p)) return 0; const side = this.at(b, p, 0.45); if (!side) return 0;
    if (b.gap < p.radius + PUSH.off + 0.4 && can(-side) && Input.move(mv)) { const y = G.cam.yaw, k = (-Math.sin(y) * mv[1] + Math.cos(y) * mv[0]) * b.ax + (-Math.cos(y) * mv[1] - Math.sin(y) * mv[0]) * b.az; if (k * -side > 0.55) { this.face = this.faceOf(b, side); this.work = 1; b.walked = -side; return -side; } }
    const way = can(1) ? 1 : can(-1) ? -1 : 0; if (way) this.offer({ d: b.gap, label: way === side ? 'Pull' : 'Push', face: this.faceOf(b, side), rest: b.gap < p.radius + PUSH.off + 0.2, go: () => { this.held = { b, side, way, t: 0, hp: p.hp }; this.now = null; p.armed = false; } }); return 0;
  },
  /* whoever has hold of a block goes with it: before its hand-holds, and square to it. `v`: how fast it goes home */
  carry(b, p, v, dt) {
    const h = this.held; if (!h || h.b !== b) { if (b.walked && this.face) { const u = p.vel.x * b.ax + p.vel.z * b.az, m = Math.abs(v), k = clamp(u, -m, m) - u; p.vel.x += k * b.ax; p.vel.z += k * b.az; } b.walked = 0; return; }
    const d = h.side * (PUSH.half + PUSH.off + p.radius + 0.03), x = b.x + b.ax * d, z = b.z + b.az * d, q = 1 - Math.exp(-dt * 11); p.pos.x += (x - p.pos.x) * q; p.pos.z += (z - p.pos.z) * q; p.vel.x = b.ax * v; p.vel.z = b.az * v; p.yaw = Math.atan2(b.ax * h.side, b.az * h.side);
  },
};

/* ---- a block and all that is lit for it: `b.run` its track's writing, `b.spot` its place, `b.vein` the line from its place to the marks. `Light.step` once a step; a block that has come to its place (`b.home`) sends a light up the vein, and
   `b.told` is true from when that arrives: only then does its weight answer, so that one sees the one come of the other */
export const Light = {
  t: 0, pulse: 0,   /* `pulse`: 0 to 1, how hard what is next is calling (mark-gatehall-guide.js) */
  make(b, vein) { b.run = ownLight(0.3, 2.4, 6); b.spot = ownLight(0.3); b.vein = ownLight(1.7); b.long = vein; b.lit = 0; b.told = false; b.k = 0; b.m = 0; return b; },
  reset(b, home) { b.home = b.told = home; b.lit = home ? 1 : 0; b.vein.uGo.value.x = home ? 1e4 : -1; },
  step(b, dt, on) {
    const m = on && !b.home ? minded(b.x, b.y, b.z) : 0, call = on && !b.home ? 1 + this.pulse * (0.9 + 0.9 * Math.sin(G.t * 4.2)) : 1, q = Math.min(1, dt * 5); b.m += (m - b.m) * q; const to = (o, v) => { o.uK.value += (v * call - o.uK.value) * q; };
    to(b.light, b.home ? 0.3 : on ? 0.8 + 1.2 * b.m : 0.25); to(b.run, b.home ? 0.2 : on ? 0.62 + 0.75 * b.m : 0.16); to(b.spot, b.home ? (on ? 1.9 : 0.5) : on ? 1.0 + 0.9 * b.m : 0.2);
    if (b.home && !b.told) { b.lit += dt / 0.8; b.vein.uGo.value.x = b.lit * b.long; if (b.lit >= 1) { b.told = true; b.vein.uGo.value.x = 1e4; return true; } } else if (!b.home && b.lit) { b.lit = 0; b.told = false; b.vein.uGo.value.x = -1; }
    return false;
  },
};
