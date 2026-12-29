// The wall of ice that stands at The Spring's edge (Session 4065; game/gatecast.js). Michael, 29 Dec 2026: "a solid ice wall at the edges (head-height) to keep
// other enemies from entering would be a good addition."
// It is a rule for enemies and for nobody else, and so it is not one of a zone's solids: you, whoever is with you, your arrows and the view never meet it. While one stands,
// `zone.rime` is it, and four places ask it:
//   hold(f, ox, oz, dt)   a body that has moved (actors/actor.js). An enemy outside stays out, one inside stays in; one pressed against it goes along it, and never stands walking at it
//   way(f, tg)            where one makes for whose mark is beyond it (actors/foes.js): round to a gap if there is one, and to and fro before it if there is none
//   stops(att, tgt, def)  a blow struck across it (game/combat.js): it lands on the ice
//   met(s, dt)            a shot in flight (`holds`, game/gatecast.js): where it comes to the ice, or null. What comes in over the top is not stopped
// It stands only where the pool comes to its own full width: not along a wall of a house, nor at a ledge, where nobody comes in. Where the pool is cut short on open ground it is a gap.
// What is strong (`isBig`: a boss, a bear, a troll) breaks a gap in it, after leaning on it for `BREAK` seconds or with a blow. What climbs goes over. What flies, or is taller than a house, never asks.
import { G, say } from './ctx.js';
import { isBig } from './cold.js';
import { Zones } from '../world/collide.js';
import { angDelta, clamp } from '../core/util.js';
import { Ice } from '../fx/rimefx.js';

export const SEGS = 96, WALL = { half: 0.16, up: 0.9 /* the second of the spring at which it stops a body */, press: 0.9, gap: 1.5 /* metres each way of where it breaks */, slide: 1.7, off: 1.9, climb: 0.35 };
const TAU = Math.PI * 2, CLIMBS = new Set(['spider', 'broodmother', 'weaver']), _w = { x: 0, z: 0, run: false };
const climbs = (f) => CLIMBS.has(f.type) || !!f.k?.climbs || /spider/.test(f.type || '');

export class Rime {
  constructor(L) { this.L = L; this.born = L.t; this.y = new Float32Array(SEGS); this.on = new Uint8Array(SEGS); /* 0 none, 1 ice, 2 an open way */ this.broken = new Uint8Array(SEGS); this.turn = -1; this.lean = new Map(); this.stuck = []; this.zone = Zones[L.zone]; this.high = L.wall; this.read(); this.zone.rime = this; Ice.raise(this); }
  get up() { return this.high > 1 && this.L.t - this.born > WALL.up; }
  /* where the pool comes to its edge, from the water itself; again when it has been laid afresh */
  read() {
    const L = this.L, s = L.pool; if (s.turn === this.turn) { if (L.deck) { const d = L.y - this.at; this.at = L.y; for (let i = 0; i < SEGS; i++) this.y[i] += d; } return; } this.turn = s.turn; this.at = L.y;   /* on a ship it rides her deck between two readings */
    for (let i = 0; i < SEGS; i++) {
      const a = (i + 0.5) / SEGS * TAU, c = Math.cos(a), n = Math.sin(a), y = s.at(s.x + c * (L.r - 0.3), s.z + n * (L.r - 0.3)); this.y[i] = y === null ? L.y : y; this.on[i] = this.broken[i] ? 2 : y !== null ? 1 : 0; if (y !== null) continue;
      /* no water there: open ground one may come in over, or a wall or a drop */
      let g = null, ok = true; for (const d of [1, 0, -1]) { const x = s.x + c * (L.r + d), z = s.z + n * (L.r + d), h = this.zone.groundAt(x, z, (g ?? L.y) + 1); if ((g !== null && Math.abs(h - g) > 0.8) || Math.abs(h - L.y) > 4 || this.zone.blocked(x, h + 0.7, z, 0.3)) { ok = false; break; } g = h; } if (ok) { this.on[i] = 2; this.y[i] = g; }
    }
  }
  seg(x, z) { return Math.floor(((Math.atan2(z - this.L.z, x - this.L.x) / TAU) % 1 + 1) % 1 * SEGS) % SEGS; }
  /* the first piece of ice on the straight way from a to b, or -1. `ya`, `yb`: the heights the line goes at; one that passes over the top is let by */
  cross(ax, az, bx, bz, ya, yb) {
    const L = this.L, x = ax - L.x, z = az - L.z, dx = bx - ax, dz = bz - az, A = dx * dx + dz * dz; if (A < 1e-9) return -1; const B = x * dx + z * dz, C = x * x + z * z - L.r * L.r, D = B * B - A * C; if (D < 0) return -1; const q = Math.sqrt(D);
    for (const u of [(-B - q) / A, (-B + q) / A]) { if (u < 0 || u > 1) continue; const i = this.seg(ax + dx * u, az + dz * u); if (this.on[i] !== 1) continue; if (ya !== undefined) { const y = ya + (yb - ya) * u; if (y > this.y[i] + this.high || y < this.y[i] - 1) continue; } this.u = u; return i; } return -1;
  }
  hold(f, ox, oz, dt) {
    if (!this.up || f.dead || f.height > 5) return; const L = this.L, p = f.pos, dx = p.x - L.x, dz = p.z - L.z, d = Math.hypot(dx, dz), od = Math.hypot(ox - L.x, oz - L.z), out = od >= L.r, room = WALL.half + f.radius;
    if (d < 0.01 || (out ? d >= L.r + room : d <= L.r - room)) { if (this.lean.size && Math.abs(d - L.r) > room + 0.6) this.lean.delete(f); return; }
    const i = this.seg(p.x, p.z); if (this.on[i] !== 1 || p.y > this.y[i] + this.high - 0.25 || p.y < this.y[i] - 2) return;
    const to = out ? Math.max(d, Math.min(L.r + room, od + 4 * dt)) : Math.min(d, Math.max(L.r - room, od - 4 * dt)); let a = Math.atan2(dz, dx); const vr = (f.vel.x * dx + f.vel.z * dz) / d, into = out ? vr < -0.2 : vr > 0.2;
    if (into) {
      f.vel.x -= vr * dx / d; f.vel.z -= vr * dz / d; const t = (this.lean.get(f) || 0) + dt; this.lean.set(f, t);
      if (isBig(f)) { if (t > WALL.press || (f.act && f.hitting && f.hitting())) this.break(i, f); else if (Math.floor(t * 5) !== Math.floor((t - dt) * 5)) { say('ice_crack', p, 0.8); Ice.crack(this, i); } }
      else if (climbs(f)) { if (t > WALL.climb && f.grounded) { f.grounded = false; f.airT = 0; f.vel.y = Math.sqrt(48 * (this.high + 0.6)); this.lean.delete(f); } }
      else if (!f.act) a += (f.strafe || 1) * WALL.slide * dt / L.r;
    }
    p.x = L.x + Math.cos(a) * to; p.z = L.z + Math.sin(a) * to;
  }
  way(f, tg) {
    if (!this.up || isBig(f) || climbs(f) || f.k?.ranged || f.height > 5) return null; const L = this.L, p = f.pos; if (Math.abs(p.y - this.y[this.seg(p.x, p.z)]) > 3 || this.cross(p.x, p.z, tg.pos.x, tg.pos.z) < 0) return null;
    const d = Math.hypot(p.x - L.x, p.z - L.z), out = d >= L.r, a = Math.atan2(p.z - L.z, p.x - L.x), sg = out ? 1 : -1; let best = null, k = 9;
    for (let i = 0; i < SEGS; i++) if (this.on[i] === 2 && this.on[(i + 1) % SEGS] === 2 && this.on[(i + SEGS - 1) % SEGS] === 2) { const q = angDelta(a, (i + 0.5) / SEGS * TAU); if (Math.abs(q) < Math.abs(k)) { k = q; best = i; } }
    let to, r = L.r + sg * (WALL.off + f.radius); if (best !== null && Math.abs(k) < 0.14) { to = a + k; r = L.r - sg * 1.6; } else to = a + (best !== null ? clamp(k, -0.3, 0.3) : (f.strafe || 1) * 0.28);
    _w.x = L.x + Math.cos(to) * r; _w.z = L.z + Math.sin(to) * r; _w.run = best !== null || d > L.r + 6; return _w;
  }
  stops(att, tgt, def, pt) {
    if (!this.up || att.team !== 'foe' || def.shot || tgt.team === 'foe' || att.height > 5) return false; const i = this.cross(att.pos.x, att.pos.z, tgt.pos.x, tgt.pos.z, att.pos.y + 0.9, tgt.pos.y + 0.9); if (i < 0) return false; if (Math.hypot(att.pos.x - tgt.pos.x, att.pos.z - tgt.pos.z) > att.radius + 8) return false;   /* what is thrown from far off comes over the top (a troll's boulder) */
    if (isBig(att)) { this.break(i, att); return true; }
    say('ice_crack', pt, 0.8); Ice.crack(this, i); return true;
  }
  met(s, dt) { if (!this.up || s.att.team !== 'foe') return null; const e = dt + 0.012; if (this.cross(s.p.x, s.p.z, s.p.x + s.v.x * e, s.p.z + s.v.z * e, s.p.y, s.p.y + s.v.y * e) < 0) return null; return this.u * e; }
  /* a gap, about where `i` is */
  break(i, by) {
    const n = Math.max(2, Math.round(WALL.gap / (TAU * this.L.r / SEGS))); for (let k = -n; k <= n; k++) { const j = (i + k + SEGS) % SEGS; if (this.on[j] === 1) { this.on[j] = 2; this.broken[j] = 1; Ice.burst(this, j); } } this.lean.delete(by); Ice.touch();
    const a = (i + 0.5) / SEGS * TAU, q = by.pos.clone().set(this.L.x + Math.cos(a) * this.L.r, this.y[i] + 1, this.L.z + Math.sin(a) * this.L.r); say('ice_break', q, 1.4); G.cam?.shake(0.3);
  }
  tick(dt) { this.read(); Ice.step(this, dt); }
  /* it comes down with the spring: what had stuck in it falls */
  fall(quiet) { if (this.zone.rime === this) this.zone.rime = null; this.lean.clear(); for (const s of this.stuck) if (s.m.parent) { s.p.y = this.zone.groundAt(s.p.x, s.p.z, s.p.y) + 0.05; s.m.rotation.x = -Math.PI / 2; } this.stuck.length = 0; Ice.fall(this, quiet); }
}
