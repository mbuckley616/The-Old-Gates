/* global THREE */
// What of the wreck a body stands on, as it goes (Session 3796; Michael, 27 Dec 2026: "I jumped on top as it was rising, and I
// fell straight through the deck"). It had floors asleep and floors awake and none between, for the five seconds of its
// waking and whenever it went over or came up again. Now its ship, the crab's back and the fore part it breaks off are each a
// `Deck` (world/deck.js, what a ship under way is), so whoever is aboard is carried by the same rule as on a ship: only the
// shape differs. A ship's planks lie nearly level; these go right over. So a `Lump` is no set of floors but a solid, cut
// across at each `z` into a round outline (`shape.w`, half its width by height), and is asked for the top of that outline
// straight over a place, whichever way up it lies: there is no lean at which it has no top.
//   One who stands on it is carried. Steeper than `SLIP.from` it lets their feet go, and they slide down it as it leans
// (`slide`); its rail holds them until it leans past `RAIL.lean`. One in the air over it is carried less the higher they
// are. And whatever a step brings, one who was over it before the step is over it after (`stand`): that is the promise,
// and it does not hang on how long a step is.
import { G } from '../game/ctx.js';
import { Deck, HOLD } from './deck.js';
import { HULL, BACK, half, keel, deckY, secX } from './coast-wreck-body.js';
import { clamp, lerp, smooth } from '../core/util.js';

const V3 = THREE.Vector3, _l = new V3(), _o = new V3(), _w = new V3(), HIT = [0, 0], N = 12;
/* the steepness its planks hold a foot to (a metre in a metre), how it speeds a slide, the fastest; the rail's height, and the
   lean (the cosine of it) past which it holds nobody; the most a body is moved out of it in one step */
export const SLIP = { from: 0.5, keep: 0.34, acc: 17, max: 9 }, RAIL = { h: 0.85, lean: 0.82 }, OUT = 0.45;

/* the outlines: `w(y, z)` is half the width at a height, between `lo(z)` and `hi(z)` */
export const hullShape = (z0, z1) => ({ z0, z1, lo: keel, hi: deckY, w: (y, z) => secX(y, z), rail: true });
const tab = (T, u) => { for (let i = 1; i < T.length; i++) if (u <= T[i][0]) return lerp(T[i - 1][1], T[i][1], smooth(T[i - 1][0], T[i][0], u)); return T[T.length - 1][1]; };
export const backShape = () => { const u = (z) => clamp((2.2 - z) / 7, 0, 1), hi = (z) => tab(BACK.top, u(z)), lo = (z) => -(1.15 - 0.55 * u(z)); return { z0: -4.6, z1: 2.1, lo, hi, w: (y, z) => tab(BACK.wide, u(z)) * Math.sqrt(Math.max(0, 1 - (y / (y > 0 ? hi(z) : lo(z))) ** 2)), rail: false }; };

const everyone = () => { const L = []; for (const l of [[G.player, G.ally], G.actors, G.foes]) for (const a of l || []) if (a && a.pos && a.vel && a.type !== 'hulk' && !L.includes(a)) L.push(a); return L; };

export class Lump extends Deck {
  constructor(id, zone, shape, mid) {
    super(id, zone, { out: (x, z) => this.outside(x, z), reach: Math.hypot(Math.max(shape.z1 - mid, mid - shape.z0), 9) + 3, low: Math.min(shape.hi(mid), shape.hi(shape.z0 + 0.1)) });
    this.shape = shape; this.mid = mid; this.solid = true; this.quiet = false; this.free = false; this.O = null; this.set0 = false;
  }
  /* the outline at a `z`, as points: worked out once for every quarter metre */
  ring(z) {
    const s = this.shape, O = this.O || (this.O = new Map()), k = Math.round(clamp(z, s.z0, s.z1) * 4); let r = O.get(k); if (r) return r;
    const q = clamp(k / 4, s.z0, s.z1), lo = s.lo(Math.max(0, q) === q || !s.rail ? q : 0), hi = s.hi(q), R = []; for (let i = 0; i <= N; i++) { const u = i / N, y = lerp(lo, hi, u * u * (3 - 2 * u)); R.push([Math.max(0.02, s.w(clamp(y, lo + 0.03, hi - 0.03), q)), y]); }
    r = []; for (const [x, y] of R) r.push([x, y]); for (let i = N; i >= 0; i--) r.push([-R[i][0], R[i][1]]); O.set(k, r); return r;
  }
  /* where a line in the plane of the outline goes in and comes out, along (dx, dy) from (x, y); false if it misses */
  line(x, y, dx, dy, z) {
    const r = this.ring(z), n = r.length; let a = 1e9, b = -1e9;
    for (let i = 0; i < n; i++) { const p = r[i], q = r[(i + 1) % n], sp = (p[0] - x) * dy - (p[1] - y) * dx, sq = (q[0] - x) * dy - (q[1] - y) * dx; if ((sp > 0) === (sq > 0)) continue; const u = sp / (sp - sq), t = (lerp(p[0], q[0], u) - x) * dx + (lerp(p[1], q[1], u) - y) * dy; if (t < a) a = t; if (t > b) b = t; }
    HIT[0] = a; HIT[1] = b; return b > a;
  }
  /* its top (or its underside, `end` 0) straight over a place in the world, or -1e9 where it is not. `inv`: as it stood then */
  top(x, z, inv = this.inv, end = 1) {
    const e = inv.elements, s = this.shape, dx = e[4], dy = e[5], dz = e[6], m = Math.hypot(dx, dy); if (m < 0.2) return -1e9;
    const ox = e[0] * x + e[8] * z + e[12], oy = e[1] * x + e[9] * z + e[13], oz = e[2] * x + e[10] * z + e[14]; let y = this.pos.y + 5, lz = 0;
    for (let i = 0; i < 4; i++) { lz = oz + y * dz; if (!this.line(ox + y * dx, oy + y * dy, dx / m, dy / m, clamp(lz, s.z0, s.z1))) return -1e9; y += HIT[end] / m; }
    lz = oz + y * dz; return lz < s.z0 - 0.02 || lz > s.z1 + 0.02 ? -1e9 : y;
  }
  outside(x, z) { const s = this.shape, q = clamp(z, s.z0, s.z1), w = this.wide(q), a = Math.abs(x) - w, b = Math.max(s.z0 - z, z - s.z1); return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b); }
  wide(z) { const s = this.shape; return s.rail ? half(z) * 0.93 : tab(BACK.wide, clamp((2.2 - z) / 7, 0, 1)); }
  up() { return this.m.elements[5]; }

  // ---- what its zone asks of it
  ground(x, z, feet, g) {
    if (this.quiet || feet > 1e5 || this.far(x, z)) return g; if (this.up() > 0.6 && this.body.floors.length) g = super.ground(x, z, feet, g);
    const y = this.top(x, z); return y > g && y <= feet + 0.65 ? y : g;
  }
  ceil(x, z, lo, hi) { if (!this.solid || this.quiet || this.far(x, z)) return Infinity; const y = this.top(x, z, this.inv, 0); return y > -1e8 && y >= lo && y <= hi ? y : Infinity; }
  /* the camera's arm, and what is seen past it: its planks are asked for one who stands on them, and nobody else (from the sand
     the view goes through it, as it always has: coast-wreck-body.js lets what is near the eye be seen past) */
  blocked(x, y, z) { const p = G.player; if (this.quiet || !p || p.deck !== this || this.far(x, z)) return false; const t = this.top(x, z); return t > -1e8 && y < t - 0.02 && y > this.top(x, z, this.inv, 0); }
  push(p, r, feet, height) {
    if (!this.solid || this.far(p.x, p.z)) return false; const e = this.m.elements, s = this.shape; let hit = false;
    /* along its own breadth, level: at each of three heights of the body, how far it is in, and out by the nearer side or end */
    const L = Math.hypot(e[8], e[10]) || 1, ax = e[10] / L, az = -e[8] / L, dx = ax * e[0] + az * e[2], dy = ax * e[4] + az * e[6], m = Math.hypot(dx, dy) || 1; let mx = 0, mz = 0, most = 0;
    const lean = this.up() > RAIL.lean;
    if (m > 0.2) for (const h of [0.45, height * 0.55, height - 0.1]) {
      const l = _l.set(p.x, feet + h, p.z).applyMatrix4(this.inv); if (l.z < s.z0 - r || l.z > s.z1 + r || !this.line(l.x, l.y, dx / m, dy / m, clamp(l.z, s.z0, s.z1))) continue;
      const a = HIT[0] / m - r, b = HIT[1] / m + r; if (a >= 0 || b <= 0) continue; const c = s.z0 - r - l.z, d = s.z1 + r - l.z, side = b < -a ? b : a, end = d < -c ? d : c, k = Math.min(Math.abs(side), Math.abs(end)); if (k <= most) continue;
      most = k; const q = Math.min(k, OUT); if (Math.abs(side) <= Math.abs(end)) { mx = ax * Math.sign(side) * q; mz = az * Math.sign(side) * q; } else { mx = e[8] / L * Math.sign(end) * q; mz = e[10] / L * Math.sign(end) * q; }
    }
    if (most > 0) { p.x += mx; p.z += mz; hit = true; }
    if (s.rail && lean) {
      const l = _l.set(p.x, feet, p.z).applyMatrix4(this.inv), x = l.x, z = l.z, h = l.y - deckY(clamp(z, 0, 23));
      if (h > -0.3 && h < RAIL.h - 0.35 && z > s.z0 && z < s.z1 + r) { const w = this.wide(clamp(z, s.z0, s.z1)), a = Math.abs(x), k = Math.sign(x) || 1; if (a < w && a > w - r) l.x = k * Math.max(0, w - r); else if (a >= w && a < w + r) l.x = k * (w + r); if (s.z1 > 20 && z > 22.2 && z < 22.7) l.z = 22.2; /* where its two rails meet */ }
      if (h > -0.4) this.body.resolve(l, r, l.y, height);
      if (l.x !== x || l.z !== z) { const u = l.x - x, v = l.z - z; p.x += e[0] * u + e[8] * v; p.z += e[2] * u + e[10] * v; hit = true; }
    }
    return hit;
  }

  // ---- who is aboard
  /* how far one's feet are over it as it stood (`inv`), or -1e9 where it is not under them */
  over_(a, inv = this.inv) { const t = this.top(a.pos.x, a.pos.z, inv); return t < -1e8 ? -1e9 : a.pos.y - t; }
  planks(a, inv) { if (!this.body.floors.length) return false; const l = _o.copy(a.pos).applyMatrix4(inv), y = this.body.groundAt(l.x, l.z, l.y); return Math.abs(y - l.y) < 0.35; }
  aboard(a) { if (!this.on || a.zone !== this.zone || this.far(a.pos.x, a.pos.z)) return false; const h = this.over_(a); return (h > -0.9 && h < 1.6) || (a.grounded && a.deck === this && this.planks(a, this.inv)); }
  hold(a, dt) {
    if (a.type === 'hulk' || a.zone !== this.zone || this.quiet || this.far(a.pos.x, a.pos.z)) return 0; const h = this.over_(a, this.was);
    if (a.mode === 'mantle') { const m = a.man; return a.deck === this || (m && Math.abs(m.y - this.top(m.x, m.z, this.was)) < 0.4) ? 1 : 0; }
    if (a.grounded) return (h > -0.9 && h < 0.4) || this.planks(a, this.was) ? 1 : 0;
    if (this.free || (a.deck && a.deck !== this && a.deckK > 0)) return 0; const l = _l.copy(a.pos).applyMatrix4(this.was), d = this.outside(l.x, l.z), up = l.y - this.shape.hi(clamp(l.z, this.shape.z0, this.shape.z1)); if (up < -0.5 || d > 2) return 0;
    return Math.min((1 - smooth(0, 2, d)) * (1 - smooth(3, 7, up)), Math.max(a.deck === this ? a.deckK : 0, 0) + dt / HOLD.take);
  }
  /* arrows in the air go their own way over it; what is stuck in it, and what lies on it, goes with it (`things` asks `out`, far off for those) */
  over(x, y, z, pad) { return pad < 2 && super.over(x, y, z, pad); }
  slide(a, dt) {
    const p = a.pos, d = 0.3, y = this.top(p.x, p.z); if (y < -1e8 || Math.abs(p.y - y) > 0.4) { a.skid = 0; return; }
    const at = (x, z) => { const t = this.top(x, z); return t < -1e8 ? y : t; }, gx = (at(p.x + d, p.z) - at(p.x - d, p.z)) / (2 * d), gz = (at(p.x, p.z + d) - at(p.x, p.z - d)) / (2 * d), m = Math.hypot(gx, gz);
    if (m < (a.skid > 0 ? SLIP.keep : SLIP.from)) { a.skid = 0; return; }
    a.skid = Math.min(SLIP.max, (a.skid || 0) + SLIP.acc * m / Math.hypot(1, m) * dt); const k = a.skid * dt / Math.hypot(1, m); _w.set(p.x - gx / m * k, 0, p.z - gz / m * k); this.push(_w, a.radius, y, a.height); p.x = _w.x; p.z = _w.z; const t = this.top(p.x, p.z);
    if (t > y - 1.2) p.y = t; else { a.grounded = false; a.airT = 0; a.vel.x = -gx / m * a.skid; a.vel.z = -gz / m * a.skid; a.skid = 0; }
  }
  /* it is put where it is drawn (`M`), and those on it with it. `jump`: put there, with nobody carried */
  stand(M, yaw, dt, jump) {
    const near = jump || !this.set0 || !this.on ? [] : everyone().filter((a) => a.zone === this.zone && !this.far(a.pos.x, a.pos.z)), high = near.filter((a) => this.over_(a) > -0.1);
    this.was.copy(this.inv); this.turn = near.length ? yaw - this.yaw : 0; if (this.turn > Math.PI) this.turn -= Math.PI * 2; else if (this.turn < -Math.PI) this.turn += Math.PI * 2; this.yaw = yaw; this.m.copy(M); this.inv.copy(M).invert(); this.pos.set(0, 0, this.mid).applyMatrix4(M); this.set0 = true;
    if (jump || !this.on) { this.d.identity(); this.dq.identity(); return; } this.d.multiplyMatrices(this.m, this.was); this.dq.setFromRotationMatrix(this.d); if (this.quiet) { for (const a of near) if (a.deck === this) { a.deck = null; a.deckK = 0; } return; }
    const from = near.map((a) => [a.pos.x, a.pos.y, a.pos.z, a.yaw]); this.step(dt);
    for (const a of near) { if (a.deck === this && a.grounded && !a.dead) this.slide(a, dt); else a.skid = 0; }
    for (const a of high) if (a.mode !== 'mantle') { const h = this.over_(a); if (h > -1e8 && h < 0) a.pos.y -= h; }
    /* and is drawn where it now is: its own step, which laid its bones, came before this one's */
    near.forEach((a, i) => { const f = from[i], r = a.rig && a.rig.root; if (r && a.anim && !a.dead) { r.position.x += a.pos.x - f[0]; r.position.y += a.pos.y - f[1]; r.position.z += a.pos.z - f[2]; r.rotation.y += a.yaw - f[3]; if (!G.noDraw) r.updateMatrixWorld(true); } });
  }
}
/* the standing ship: its hull, and on it the hatches, what is left of its masts, and the yard */
export function shipLump(zone) {
  const L = new Lump('coast:wreck:hull', zone, hullShape(0, 23), 11), B = L.body;
  for (const h of HULL.hatch) { const z = (h.z0 + h.z1) / 2; B.floor(0, z, h.w + 0.22, (h.z1 - h.z0) / 2 + 0.22, 0, deckY(z) + 0.3); }
  for (const m of HULL.mast) { const y = deckY(m.z) + m.h; B.circle(0, m.z, m.r + 0.04, deckY(m.z) - 3, y - 0.05); B.floor(0, m.z, m.r * 0.9, m.r * 0.9, 0, y); }
  { const m = HULL.mast[1], y = deckY(m.z) + 6.2; B.floor(-0.5, m.z - 0.5, 3.1, 0.24, 0, (x) => y + 0.29 * x + 0.16); }
  return L;
}
export const backLump = (zone) => new Lump('coast:wreck:back', zone, backShape(), -1);
export const bowLump = (zone) => new Lump('coast:wreck:bow', zone, hullShape(HULL.len, 23.4), 18);
