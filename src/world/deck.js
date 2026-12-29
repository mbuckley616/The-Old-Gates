/* global THREE */
// A floor that goes somewhere (Session 3698): a ship's deck, and whatever else is stood on while it moves. One answer for
// all of them, so that nothing that walks, fights, falls or lies aboard has to know it is aboard.
//   A `Deck` is a set of floors and walls of its own (`body`, a `Zone` like any other: world/collide.js), built once in its own
// space, x across, y up, z along, its front to -z. Nothing in it ever moves. What moves is where that space stands in the
// world: `set(x, y, z, yaw, pitch, roll)`. The zone it is in asks it, as it asks its own floors, what is underfoot at a point,
// what is in a body's way and what is overhead, and it answers in the world's terms.
//   And what is aboard goes with it. Once a step, before anybody moves, `step` takes everything aboard through exactly the turn
// and shift the deck itself has just made: each body, and with it every place in the world that body remembers (its planted
// feet, the points of its cloak, where its blade was, the edge it is climbing, what it was walking to), the things lying on
// the planks, the arrows in the air over them, and the view. So a body's own speed is always its speed over the planks, every
// rule of moving is untouched, and there is nothing left to slide, at any number of steps a second.
//   Who is aboard. One whose feet are on it. One who has left it by a jump, a leap or a fall is still carried while they are
// over it or near it, and is let go little by little with distance (`HOLD`), so that a jump comes down on the plank it left and
// a glider who flies away flies in still air a ship's length off. One who comes down to it from outside is taken up over
// `take` seconds. Wet, or standing on anything else, is let go of at once: the sea does not carry, and nor does a quay
import { G } from '../game/ctx.js';
import { Zone, Zones } from './collide.js';
import { ceilAt } from '../actors/actor.js';
import { smooth } from '../core/util.js';
import { Shots } from '../game/shots.js';
import { Drops } from '../game/drops.js';
import { Ways } from './deckway.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4;
/* metres outside the outline: carried whole to the first, not at all past the second; `under`, how far under its deck one in
   the air may still be; `take`, the seconds over which one who comes to it in the air is taken up. First guesses */
export const HOLD = { near: 3, far: 15, under: 2.5, take: 0.4 };
const _v = new V3(), _l = new V3(), _q = new V3(), _e = new THREE.Euler(0, 0, 0, 'YXZ');

const someone = (o) => [G.actors, G.foes].some((l) => (l || []).some((a) => a && a.pos === o));
export class Deck {
  /* `out(x, z)`: how far a point of its own space is outside its outline, under 0 within; `reach`: the radius about its middle
     past which it is never asked; `low`: the lowest floor that holds one aboard */
  /* `floor`: the lowest floor of all, where there are rooms under the deck (a ship's hold); `inside(x, y, z)`: whether a point of its own space is in one of them,
     where the sea does not come. `along`: whoever else keeps places of the world aboard and is told of each move ((take) => …) */
  constructor(id, zone, { out, reach, low = 0, floor = low, inside = null }) {
    this.id = id; this.zone = zone; this.out = out; this.reach = reach; this.low = low; this.floor = floor; this.inside = inside; this.along = []; this.body = new Zone(id, () => -1e9);
    this.m = new M4(); this.inv = new M4(); this.was = new M4(); this.d = new M4(); this.turn = 0; this.dq = new THREE.Quaternion(); this.pos = new V3(); this.yaw = 0; this.on = false;
  }
  /* put into its zone, and taken out of it: whoever was aboard is let go */
  lay() { const z = Zones[this.zone]; if (!this.on) { (z.decks || (z.decks = [])).push(this); this.on = true; } }
  lift() { const z = Zones[this.zone]; if (this.on) { z.decks.splice(z.decks.indexOf(this), 1); if (!z.decks.length) z.decks = null; this.on = false; } for (const a of everybody()) if (a.deck === this) { a.deck = null; a.deckK = 0; } }
  /* out of one zone and into another with all who are aboard, nobody let go (game/crossing.js; Session 3789) */
  move(zone) {
    const a = Zones[this.zone], b = Zones[zone]; if (a === b) return; if (this.on) { a.decks.splice(a.decks.indexOf(this), 1); if (!a.decks.length) a.decks = null; (b.decks || (b.decks = [])).push(this); }
    for (const q of everybody()) if (q.deck === this) q.zone = zone; for (const e of Drops.live) if (e.deck === this) e.d.zone = zone; this.zone = zone;
  }
  /* the whole of its zone's numbers moved by a distance, the deck and everybody and everything in it alike: nothing has gone anywhere */
  shift(x, z) {
    this.d.makeTranslation(x, 0, z); this.turn = 0; this.dq.identity(); for (const a of everybody()) if (a.zone === this.zone) { this.take(a, 1); if (a.homeDeck === this && a.home) { a.home.x += x; a.home.z += z; } }
    const c = G.cam; if (c) { for (const v of [c.piv, c.pos, c.at]) { v.x += x; v.z += z; } if (c.out) for (const v of [c.out.pos, c.out.at]) { v.x += x; v.z += z; } if (G.player && G.player.deck === this) for (const f of this.along) f(this); c.c.position.x += x; c.c.position.z += z; }
    for (const e of Drops.live) if (e.d.zone === this.zone) { this.at2(e.d, 1); this.at2(e, 1); if (e.from) this.at2(e.from, 1); e.g.position.set(e.d.x, e.d.y, e.d.z); }
    for (const s of Shots.flying) { this.at3(s.p, 1); s.x += x; s.z += z; } for (const s of Shots.stuck) if (s.deck === this) this.at3(s.p, 1);
    if (G.fx) for (const cloud of [G.fx.glow, G.fx.soft]) { const P = cloud.pos; for (let i = 0; i < cloud.life.length; i++) if (cloud.life[i] > 0) { P[i * 3] += x; P[i * 3 + 2] += z; } }
    this.pos.x += x; this.pos.z += z; this.m.setPosition(this.pos); this.inv.copy(this.m).invert(); this.was.copy(this.inv);
  }
  /* where it stands. `jump`: put there, with nobody carried */
  set(x, y, z, yaw, pitch = 0, roll = 0, jump = false) {
    this.was.copy(this.inv); this.turn = jump ? 0 : yaw - this.yaw; this.yaw = yaw; this.pos.set(x, y, z);
    this.m.makeRotationFromEuler(_e.set(pitch, yaw, roll)).setPosition(x, y, z); this.inv.copy(this.m).invert();
    if (jump) this.d.identity(); else this.d.multiplyMatrices(this.m, this.was);
    this.dq.setFromRotationMatrix(this.d);
  }
  local(p, out = _l) { return out.copy(p).applyMatrix4(this.inv); }
  world(x, y, z, out = _q) { return out.set(x, y, z).applyMatrix4(this.m); }
  far(x, z) { const dx = x - this.pos.x, dz = z - this.pos.z; return dx * dx + dz * dz > this.reach * this.reach; }

  // ---- what its zone asks of it (world/collide.js, actors/actor.js), in the world's terms
  /* the ground at a point for feet at that height, or `g`. The planks may lean: which plank is under the point depends a
     little on how high the plank is, so it is asked twice */
  ground(x, z, feet, g, drop = 0) {
    if (this.far(x, z)) return g;
    const top = feet > 1e5, e = this.m.elements; let y = top ? this.pos.y + this.low : feet, best = -1e9;
    for (let i = 0; i < 3; i++) {
      const l = _l.set(x, y, z).applyMatrix4(this.inv), f = this.body.groundAt(l.x, l.z, top ? 1e9 : l.y + (feet - y), drop); if (f < -1e8) return g;
      /* straight up or down from the point to the plank's own plane */
      const up = f - l.y; y += up / e[5]; best = y; if (Math.abs(up) < 0.1) break;
    }
    return best > g && best <= feet + 0.65 ? best : g;
  }
  /* what stands no higher than a knee on her and has a top to stand on (a bench, a hatch) stops nobody: it is stepped up on to and down from at whatever pace one goes, you and
     they alike (Session 3938). `soft`, below, is how the body is raised over it, a little before its edge and a little after, for one who goes toward it or away */
  know() {
    const b = this.body; if (this.known === b.n + ':' + b.floors.length) return; this.known = b.n + ':' + b.floors.length; this.knees = []; this.ways = null; const met = new Set();
    for (const a of b.grid.values()) for (const it of a) { if (it.t === 0 || met.has(it) || it.dead) continue; met.add(it);
      if (it.t === 2) { it.knee = Math.abs(b.groundAt(it.x, it.z, it.y1 + 0.1) - it.y1) < 0.09; continue; }   /* a raised deck's body */
      const by = (x, z) => Math.abs(b.groundAt(it.x + x * it.c + z * it.s, it.z - x * it.s + z * it.c, it.y1 + 0.1) - it.y1) < 0.09, X = it.hx + 0.35, Z = it.hz + 0.35; /* the edge of a higher deck, and a bench */
      it.knee = by(X, 0) || by(-X, 0) || by(0, Z) || by(0, -Z) || it.y1 - it.y0 < 0.9 && it.y1 - it.y0 > 0.3 && b.floors.some((f) => !f.high && typeof f.y !== 'function' && Math.abs(f.y - it.y1) < 0.09 && Math.hypot(f.x - it.x, f.z - it.z) < 0.05 && f.r > Math.hypot(it.hx, it.hz) * 0.8); }
    for (const f of b.floors) { if (f.high || f.in || f.gone || typeof f.y === 'function') continue; const under = b.groundAt(f.x, f.z, f.y - 0.7); if (f.y - under > 0.2 && f.y - under < 0.62) this.knees.push({ x: f.x, z: f.z, hx: f.hx, hz: f.hz, c: f.c, s: f.s, y1: f.y }); }
  }
  soft(a, g) {
    this.know(); if (!this.knees.length) return g; const l = _l.copy(a.pos).applyMatrix4(this.inv), e = this.inv.elements, vx = e[0] * a.vel.x + e[8] * a.vel.z, vz = e[2] * a.vel.x + e[10] * a.vel.z, y0 = l.y + g - a.pos.y; let h = y0;
    for (const it of this.knees) {
      const dx = l.x - it.x, dz = l.z - it.z, lx = dx * it.c - dz * it.s, lz = dx * it.s + dz * it.c, ex = Math.max(0, Math.abs(lx) - it.hx) * Math.sign(lx), ez = Math.max(0, Math.abs(lz) - it.hz) * Math.sign(lz), d = Math.hypot(ex, ez); if (d > 0.6 || d < 1e-4 || it.y1 < y0 + 0.2 || it.y1 > y0 + 0.62) continue;
      const wx = vx * it.c - vz * it.s, wz = vx * it.s + vz * it.c, v = Math.abs((wx * ex + wz * ez) / d); h = Math.max(h, y0 + Math.max(0, it.y1 - y0 - d * 0.85) * smooth(0.4, 1.4, v));
    }
    return g + h - y0;
  }
  get way() { this.know(); return this.ways || (this.ways = new Ways(this)); }
  push(p, r, feet, height) {
    if (this.far(p.x, p.z)) return false; this.know();
    const l = _l.set(p.x, feet, p.z).applyMatrix4(this.inv), x = l.x, z = l.z; if (!this.body.resolve(l, r, l.y, height)) return false;
    const dx = l.x - x, dz = l.z - z, e = this.m.elements; p.x += e[0] * dx + e[8] * dz; p.z += e[2] * dx + e[10] * dz; return true;
  }
  dry(x, y, z) { if (!this.inside || this.far(x, z)) return false; const l = _l.set(x, y, z).applyMatrix4(this.inv); return this.inside(l.x, l.y, l.z); }
  blocked(x, y, z, r) { if (this.far(x, z)) return false; const l = _l.set(x, y, z).applyMatrix4(this.inv); return this.body.blocked(l.x, l.y, l.z, r); }
  ceil(x, z, lo, hi) { if (this.far(x, z)) return Infinity; const l = _l.set(x, lo, z).applyMatrix4(this.inv), y = l.y; return ceilAt(this.body, l.x, l.z, y, y + hi - lo) - y + lo; }

  // ---- who is aboard, and the taking of them along
  /* how much of the deck's own way a body has, 0 to 1 */
  hold(a, dt) {
    if (a.zone !== this.zone || this.far(a.pos.x, a.pos.z)) return 0;
    if (a.mode === 'mantle') return a.boarding === this || a.deck === this ? 1 : 0;   /* climbing: up her side out of the water, or onto a yard */
    if (a.wet > 0.05 || a.awash /* (one of the fog's crews in the water at her side: she went off with him; Session 4075) */) return 0;
    if (a.mode === 'rest' && a.deck === this) return 1;   /* seated or abed aboard */
    const l = _l.copy(a.pos).applyMatrix4(this.was);   /* as it stood when the body last moved */
    if (a.grounded || a.mode === 'ride') { const y = this.body.groundAt(l.x, l.z, l.y); return l.y - y > (this.knees && this.knees.length ? -0.7 : -0.35) && l.y - y < (this.knees && this.knees.length ? 0.62 /* (raised over a bench, `soft`) */ : 0.35) ? 1 : 0; }
    if (l.y < this.floor - HOLD.under) return 0;
    const k = 1 - smooth(HOLD.near, HOLD.far, this.out(l.x, l.z)), had = a.deck === this ? a.deckK : 0;
    return Math.min(k, Math.max(had, 0) + dt / HOLD.take);
  }
  /* everything aboard goes the way the deck has just gone (`set`), before anybody takes a step of their own */
  step(dt) {
    for (const a of everybody()) {
      if (this.pair && a.deck === this.pair && !a.grounded && a.deckK > 0.5 && this.pair.hold(a, dt) > 0.5) continue;   /* two lashed together: one in the air between them goes with the one they left, not with both (world/searaid.js; Session 3911) */
      const k = this.hold(a, dt);
      if (k > 0) { a.deck = this; a.deckK = k; this.take(a, k); } else if (a.deck === this) { a.deck = null; a.deckK = 0; }
      if (a.homeDeck === this && a.home) { this.at2(a.home, 1); a.home.yaw = (a.home.yaw || 0) + this.turn; if (a.homeY !== undefined) a.homeY = this.pos.y + this.low + 0.4; }
    }
    const p = G.player, c = G.cam;
    if (p && p.deck === this) { c.yaw += this.turn * p.deckK; if (c.init) this.at3(c.piv, p.deckK); if (c.out) { this.at3(c.out.pos, p.deckK); this.at3(c.out.at, p.deckK); } if (G.talking && c.cut) this.view(c, p.deckK); for (const f of this.along) f(this); }
    this.things();
  }
  /* the view held in a talk is held aboard: with somebody who sails with you it stood where the talk had begun, and she sailed out from under it (Session 3953) */
  view(c, k) { const T = G.talkView && G.talkView.V, q = [c.cut.pos, c.cut.at, c.pos, c.at]; if (T && T.on) q.push(T.pos, T.head, T.at); for (const v of new Set(q)) if (v) this.at3(v, k); }
  at3(v, k) { _v.copy(v).applyMatrix4(this.d); if (k >= 1) v.copy(_v); else v.lerp(_v, k); return v; }
  /* a place kept as x and z alone */
  at2(o, k) { if (!o || !Number.isFinite(o.x) || !Number.isFinite(o.z)) return; _v.set(o.x, o.y === undefined ? this.pos.y + this.low : o.y, o.z).applyMatrix4(this.d); o.x += (_v.x - o.x) * k; o.z += (_v.z - o.z) * k; if (o.y !== undefined) o.y += (_v.y - o.y) * k; }
  /* a flat list of points, as cloth keeps them */
  list(A, k) {
    if (!A) return; const e = this.d.elements;
    for (let i = 0; i + 2 < A.length; i += 3) { const x = A[i], y = A[i + 1], z = A[i + 2]; A[i] = x + (e[0] * x + e[4] * y + e[8] * z + e[12] - x) * k; A[i + 1] = y + (e[1] * x + e[5] * y + e[9] * z + e[13] - y) * k; A[i + 2] = z + (e[2] * x + e[6] * y + e[10] * z + e[14] - z) * k; }
  }
  take(a, k) {
    const w = this.turn * k, c = Math.cos(w), s = Math.sin(w), an = a.anim, act = a.act;
    this.at3(a.pos, k); a.yaw += w;
    { const x = a.vel.x, z = a.vel.z; a.vel.x = x * c + z * s; a.vel.z = -x * s + z * c; }
    if (a.rollYaw !== undefined) a.rollYaw += w;
    if (a.man) { const m = a.man; _q.set(m.x0, m.y0, m.z0); this.at3(_q, k); m.x0 = _q.x; m.y0 = _q.y; m.z0 = _q.z; this.at2(m, k); }
    /* (one you talk to is faced by their own place, the very one that has them where they are, and they are carried for themselves: carried for you as well, everybody spoken to aboard crept
       forward along the deck for as long as the talk lasted, and the raiders' captain with his axe held out went back to his mark over and over; Session 4001) */
    for (const n of ['goal', 'lost', 'heardAt', 'firm', 'clearAt', 'faceTo', 'lookAt']) { const o = a[n]; if (o && typeof o === 'object' && !o.pos && !o.isActor && !(n === 'faceTo' && someone(o))) this.at2(o, k); }
    if (act) { if (act.aimYaw === +act.aimYaw) act.aimYaw += w; if (act.pb) this.at3(act.pb, k); if (act.pt) this.at3(act.pt, k); }
    if (a.airPin && a.airPin.pin) this.at2(a.airPin.pin, k);
    if (a.down) { if (a.down.pin) this.at2(a.down.pin, k); if (a.down.at) this.at2(a.down.at, k); }
    if (an) {
      if (an.feet) for (const f of an.feet) { if (f.pos) this.at3(f.pos, k); if (f.from) this.at3(f.from, k); if (f.yaw !== undefined) f.yaw += w; if (f.fromYaw !== undefined) f.fromYaw += w; }
      if (an.edge) this.at2(an.edge, k);
      if (an.rag) this.limp(an.rag, k);
      if (an.hang && an.hang.on) this.at3(an.hang.p, k); if (an.hangC && an.hangC.on) this.at3(an.hangC.p, k);
    }
    const cl = a.cape; if (cl) { for (const n of ['p', 'q', 'pc', 'pp']) this.list(cl[n], k); if (cl.was && cl.was.isVector3) this.at3(cl.was, k); }
  }
  /* a limp body is points, and where each was a moment ago: both */
  limp(r, k) { for (const n of ['p', 'o']) for (const v of r[n]) this.at3(v, k); if (r.pin) { this.at3(r.pin.from, k); this.at3(r.pin.to, k); } }
  over(x, y, z, pad) { if (this.far(x, z)) return false; const l = _l.set(x, y, z).applyMatrix4(this.was); return this.out(l.x, l.z) < (l.y > this.low - 0.6 ? pad : l.y > this.floor - 0.6 ? 0 : -1e9); }
  /* what lies on the planks, what is in the air over them, and the sparks and dust of a fight there */
  things() {
    for (const e of Drops.live) {
      const d = e.d; if (d.zone !== this.zone || !(e.deck === this || this.over(d.x, d.y, d.z, 0.5))) continue;
      e.deck = this; this.at2(d, 1); this.at2(e, 1); if (e.from) this.at2(e.from, 1); e.g.position.set(d.x, d.y, d.z);
    }
    for (const s of Shots.flying) if (s.zone === this.zone && this.over(s.p.x, s.p.y, s.p.z, HOLD.far)) { _l.copy(s.p).applyMatrix4(this.was); const k = 1 - smooth(HOLD.near, HOLD.far, this.out(_l.x, _l.z)); this.at3(s.p, k); const c = Math.cos(this.turn * k), n = Math.sin(this.turn * k), x = s.v.x, z = s.v.z; s.v.x = x * c + z * n; s.v.z = -x * n + z * c; _q.set(s.x, s.p.y, s.z); this.at3(_q, k); s.x = _q.x; s.z = _q.z; }
    for (const s of Shots.stuck) if (s.zone === this.zone && (s.deck === this || this.over(s.p.x, s.p.y, s.p.z, 0.6))) { s.deck = this; this.at3(s.p, 1); s.m.quaternion.premultiply(this.dq); }
    if (G.fx && !G.noDraw) for (const cloud of [G.fx.glow, G.fx.soft]) {
      const P = cloud.pos, L = cloud.life; for (let i = 0; i < L.length; i++) { if (L[i] <= 0 || !this.over(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], 0.4)) continue; _v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(this.d); P[i * 3] = _v.x; P[i * 3 + 1] = _v.y; P[i * 3 + 2] = _v.z; }
    }
  }
}
/* the player, whoever stands beside them, and every enemy and named body of the zone (`G.actors` holds them all, but for the ones
   a list of its own steps) */
const met = new Set();
function everybody() { met.clear(); if (G.player) met.add(G.player); for (const l of [G.actors, G.foes]) for (const a of l || []) if (a && a.pos && a.vel) met.add(a); if (G.ally) met.add(G.ally); return met; }
