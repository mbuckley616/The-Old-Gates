/* The Vault of the Tide: the tide itself (Session 3619). Whether the water is in or out is the world's row's, one thing:
     S.w.tide = { in: is it in, or coming in; at: the second of the world's clock its bell was struck }
   and nothing there means in, and still. It is changed by `ringTide` alone. The water's height is never added up by frames: it
   is read each time from how long ago the bell was struck, so a save, a reload, a death or a night's rest finds it where it
   should be. The clock is the sky's (a day is `dayLength` seconds of play), kept in the save as the day and the hour.
   Who floats, who sinks, what a fall into it does, and how nobody is held under a roof: the zone's own answers, below. */
import { G } from '../game/ctx.js';
import { S } from '../game/state.js';
import { T, RB, ground, roof, chamber, recess, curve, needs } from './ironhaven-vault-plan.js';
import { PIECES } from './ironhaven-vault-parts.js';
import { Zones } from './collide.js';
import { clamp } from '../core/util.js';

export const ID = 'iron-vault';
const DAY = () => (G.sky && G.sky.dayLength) || 2400, hour = () => (G.sky ? G.sky.hour : S.w.hour || 0);
const now = () => (S.w.day || 0) * DAY() + hour() / 24 * DAY();
/* seconds since the last bell. The hour turns over a step before the day does, so within a day of the bell the hour alone is asked */
export function since() {
  const t = S.w.tide; if (!t || !Number.isFinite(t.at)) return 1e9; const D = DAY(), d = now() - t.at; if (d > D * 1.01) return 1e9;
  const h = ((d % D) + D) % D; return d < -D * 1.01 ? 1e9 : d < 0 && h > D * 0.9 ? 0 : h;
}
export const isIn = () => !S.w.tide || !!S.w.tide.in;
export const moving = () => since() < T.SECS;
export const coming = () => moving() && isIn();
export const level = () => curve(since(), isIn());
/* the last pool's top: the tide's own when it is out, unless a later piece lets it go */
const low = () => { for (const p of PIECES) if (p.last) { const y = p.last(); if (Number.isFinite(y)) return y; } return T.OUT; };
/* a bell is struck: the water goes, or comes. While it moves it goes on to its end. True if it began to move */
export function ringTide() { if (moving()) return false; S.w.tide = { in: !isIn(), at: now() }; G.emit('tide', S.w.tide.in); G.emit('save'); return true; }

/* the water's top at a place, for nobody in particular */
export function topAt(x, z) {
  const L = level();
  if (L < 5) { for (const q of T.pools) if (Math.hypot(x - q.x, z - q.z) < q.r) return Math.max(L, q.top); if (L < T.OUT + 0.01 && Math.hypot(x - T.deep.x, z - T.deep.z) < T.deep.r) return low(); }
  return L;
}
/* …and for a body. One who sinks has none: the bottom is its ground, and it goes down slowly. In a low room the top is a little
   under the ceiling, however high the water stands outside, and one who comes out from under a roof goes up at `up` metres a second */
const RISE = 9, HEAD = 0.9;
export function waterFor(x, z, b, dt) {
  const L = topAt(x, z), c = L > 10 ? chamber(x, z) : null, h = b ? recess(x, z, b.pos.y) : null;   /* (in a recess of the round wall, under its own head) */
  let w = c ? Math.min(L, roof(x, z) - HEAD) : h !== null ? Math.min(L, h - HEAD) : L;
  if (b && b.sinks) { b.under = L - b.pos.y; if (b.under > 1 && !b.grounded && b.vel.y < -3) b.vel.y = -3; return -1e9; }
  if (b && dt) { const feet = w - 1.25; if (feet > b.pos.y + 1 && ground(x, z) < feet) w = Math.min(w, b.pos.y + 1.25 + RISE * dt); }
  return w;
}
/* no hurt in it: there is water enough under its top where the body met it */
const soft = (b, sp) => { const w = topAt(b.pos.x, b.pos.z); if (b.pos.y > w - 0.9) return false; return w - Zones[ID].groundAt(b.pos.x, b.pos.z, b.pos.y) >= needs(sp); };
/* what carries a swimmer: out of a low room before the water has it full (the passage back into the hall, the pillars and the niche into
   the well), and whatever else has hold of them (`push`: the pale thing's blow) */
export const push = { x: 0, z: 0, t: 0 };
const V = { x: 0, z: 0 };
export function flow(p) {
  V.x = V.z = 0; const L = level(), { x, z } = p.pos, c = p.wet > 0.8 ? chamber(x, z) : null, W = T.well, P = T.pillars;
  if (c && (coming() || L > roof(x, z) - 1)) {
    const room = roof(x, z) - L, k = clamp(9 - room * 0.75, 2.4, 9);
    if (c === 'pass') V.z = -k;
    else if (c === 'niche') { V.z = -k; V.x = clamp(W.x - x, -1, 1); }
    else if (c === 'neck') V.x = -k;
    else if (z < W.z - 1.6) { V.z = k; let near = 1e9, side = 0; for (const q of P.xs) if (Math.abs(x - q) < near) { near = Math.abs(x - q); side = x < q ? -1 : 1; } if (near < 1.7) V.x = side * 3; }
    else { V.x = -k; V.z = clamp(W.z - z, -1.5, 1.5); }
  }
  /* and off what stands out over a swimmer the water is lifting: out of a recess before it is full to the head, and from under a band of the wall */
  else if (p.wet > 0.8 && Math.hypot(x, z) > T.R - 1.4 && Math.hypot(x, z) <= RB + 0.1 && ground(x, z) < p.pos.y + 1) {
    const r = Math.hypot(x, z), y = p.pos.y, h = recess(x, z, y); let k = 0; if (h !== null) { if (L > h - 1.6) k = clamp(3 + (L - h), 1.6, 5); } else if (coming() || L > y + 2) for (const [y0, , o] of T.bands) if (y0 > y + 0.4 && y0 < y + 2.6 && r > T.R - o - 0.5) k = 1.8;
    if (k) { V.x = -x / r * k; V.z = -z / r * k; }
  }
  /* up the well it draws you slowly to the middle, clear of the walls and with room for the view behind you; let go near the top */
  else if (p.wet > 0.8 && coming() && L > 5.5 && L < 55) { const dx = W.x - x, dz = W.z - z, d = Math.hypot(dx, dz); if (d < W.r && d > 0.3) { const k = Math.min(1.1, d * 0.6) / d; V.x = dx * k; V.z = dz * k; } }
  if (push.t > 0) { V.x += push.x * push.t; V.z += push.z * push.t; }
  return V.x || V.z ? V : null;
}
/* an enemy on the bottom has lost one who floats well over it, and one on the bank cannot be seen from under water */
export const parted = (e, p) => !!e.sinks && ((p.wet > 1.2 && p.pos.y - e.pos.y > 2.6) || (e.under > 2.4 && p.pos.y > e.pos.y + e.under - 1.3));

/* the camera is never in the rock: from where it stands it is brought back toward your head until it is in the open */
export function clear(c, x, y, z) { for (let i = 0; i < 24; i++) { const g = ground(c.x, c.z); if (g < T.SOLID && c.y > g + 0.1 && c.y < roof(c.x, c.z) - 0.15) return; c.x += (x - c.x) * 0.12; c.y += (y - c.y) * 0.12; c.z += (z - c.z) * 0.12; } }
export function wireZone(Z) {
  Z.ground = ground; Z.solid = T.SOLID; Z.land = true; Z.roof = roof;
  Z.water = waterFor; Z.tide = { top: topAt, soft, flow, parted, clear };
}
