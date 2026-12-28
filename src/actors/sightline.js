/* global THREE */
// What can be seen, and what the middle of the screen is on (Session 3896; Michael, 28 Dec 2026: "They should work similarly to the bow where it is
// reticle/aim based", and "being able to lock onto something that is behind a wall / obscured in any way feels wrong to me").
//
// `seen(p, f)`: is there a clear line from the head of `p`, or from the eye of the view where `p` is the player, to one of a few points of the body `f`.
// Ground, floors, walls, shut doors and a cave's roof all stop it. Whatever chooses a mark by nearness asks it, and asks it last: a line is a hundred small
// tests, so only of what is about to be chosen, nearest first, never of everything there is.
// `aimPoint(out)`: where the middle of the screen is; `aimFrom(p, from, out)`: the same for a shot that leaves `from`, which it may move back to the chest;
// and `markFrom(p, from, f, out)`: where a shot at the locked `f` goes.
import { G, shown } from '../game/ctx.js';
import { Zones } from '../world/collide.js';

const V3 = THREE.Vector3, _c = new V3(), _h = new V3(), _q = new V3(), _d = new V3(), _v = new V3();
/* `step`: metres between the tests of a line (a high floor is held for 0.28 m under its top, a door is 0.3 with the line's own width); `every`: seconds between two looks at
   what is locked; `keep`: how long its line may be broken before it is let go, and `far` the same for what flies off down a hall and comes back (`farLock`); `most`: how far the view's middle is followed */
export const SIGHT = { step: 0.25, every: 0.2, keep: 1.5, far: 4, most: 70 };

/* a clear line, all the way */
export function clear(Z, ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz); return l < 0.05 || Z.sight(ax, ay, az, bx, by, bz, SIGHT.step); }
/* to a point of a body, stopping short of it by `s`: a great one may be solid itself */
const to = (Z, ax, ay, az, q, s) => { const dx = q.x - ax, dy = q.y - ay, dz = q.z - az, l = Math.hypot(dx, dy, dz) || 1, k = Math.max(0, l - s) / l; return clear(Z, ax, ay, az, ax + dx * k, ay + dy * k, az + dz * k); };
export function seen(p, f) {
  const Z = Zones[p.zone]; if (!Z || f.zone !== p.zone) return false;
  if (p === G.player && G.waterfight && !G.waterfight.sees(p, f)) return false;   /* through water only (Session 3920) */
  const great = !!f.within || f.radius > 1, s = great ? f.radius + 0.3 : f.radius * 0.6, y = p.pos.y + 1.5 * (p.scale || 1), e = p === G.player && G.cam && G.cam.init && !G.cam.cut ? G.cam.pos : null;
  const from = (q) => to(Z, p.pos.x, y, p.pos.z, q, s) || (!!e && to(Z, e.x, e.y, e.z, q, s));
  if (from(f.centre(_c))) return true;
  /* (a body that is not being drawn may have a head where it last was) */
  if (f.headPos) { f.headPos(_h); if ((great || Math.hypot(_h.x - f.pos.x, _h.z - f.pos.z) < f.radius + 1.2) && from(_h)) return true; }
  if (f.parts) for (const q of f.parts) if (q.at(_q) === true && from(_q)) return true;
  return false;
}
/* the same, asked again and again of the same bodies (a companion's): an answer stands for a while */
const told = new WeakMap();
export function seenLately(p, f, secs = 0.4) { let t = told.get(f); if (!t || t.by !== p || G.t - t.at > secs || G.t < t.at) told.set(f, t = { by: p, at: G.t, ok: seen(p, f) }); return t.ok; }
/* What is locked is let go of when it has been out of sight for a while, and not at once: a pillar passed in a fight must not drop it */
export const Hold = {
  on: null, t: 0, out: 0,
  lost(p, dt) {
    const f = p.target; if (f !== this.on) { this.on = f; this.t = this.out = 0; } if (!f) return false;
    if ((this.t += dt) < SIGHT.every) return false; const dtt = this.t; this.t = 0;
    if (f.aloft || seen(p, f)) { /* (`aloft`: gone up in a leap, and coming down again: the Warden's; Session 3949) */ this.out = 0; return false; } this.out += dtt; return this.out > (f.farLock ? SIGHT.far : SIGHT.keep);
  },
};

/* The point the view is looking at: the first body or wall along its line, past the player, or seventy metres out; `Aim.on` is the body, if it is one.
   Of a body it is the middle of the way through it, so that a shot from the staff's head, which comes at it from beside the view, goes into it too */
export const Aim = { on: null };
const near = [];
export function aimPoint(out) {
  const c = G.cam.c, o = c.position, d = c.getWorldDirection(_d), Z = Zones[G.zone], p = G.player, step = 0.2; let at = SIGHT.most; Aim.on = null; near.length = 0;
  for (const f of G.foes) {
    if (f.dead || f.gone || f.zone !== G.zone) continue; if (f.within) { near.push(f); continue; }
    const x = f.pos.x - o.x, y = f.pos.y + f.height / 2 - o.y, z = f.pos.z - o.z, k = x * d.x + y * d.y + z * d.z, r = f.radius + f.height + 0.5; if (k > -r && k < SIGHT.most + r && x * x + y * y + z * z - k * k < r * r) near.push(f);
  }
  const inside = (f, t) => { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; return f.within ? f.within(x, y, z, 0.1) : (f.pos.x - x) ** 2 + (f.pos.z - z) ** 2 < (f.radius + 0.12) ** 2 && y > f.pos.y - 0.1 && y < f.pos.y + f.height + 0.12; };
  /* a head the line goes through: the point is in it, and not in the middle of the body behind it; and one that stands out before its body (a wolf's) counts (Session 3956) */
  const H = G.heads, heads = new Map(); if (H) for (const f of near) { const a = H.line(f, o, d, SIGHT.most); if (a >= 0) heads.set(f, [a, H.out]); }
  const wall = (t) => Z.blocked(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t, 0.04);
  for (let t = Math.hypot(o.x - p.pos.x, o.z - p.pos.z) + 0.7; t < SIGHT.most; t += step) {
    if (wall(t)) { let lo = t - step, hi = t; for (let i = 0; i < 5; i++) { const m = (lo + hi) / 2; if (wall(m)) hi = m; else lo = m; } at = hi; break; }
    const f = near.find((q) => inside(q, t) || (heads.has(q) && t >= heads.get(q)[0])); if (!f) continue; if (heads.has(f)) { const [a, b] = heads.get(f); at = (a + b) / 2; Aim.on = shown(f) ? f : null; break; }
    let e = t; if (f.within) e = t + 0.2; else while (e < t + 3 && inside(f, e + step)) e += step; at = (t + e) / 2; Aim.on = shown(f) ? f : null; break;
  }
  return out.set(o.x + d.x * at, o.y + d.y * at, o.z + d.z * at);
}
/* A long staff's head may be past what is right before you, or through a thin wall: the shot then leaves from the chest */
export function shotFrom(p, from, at) {
  const Z = Zones[p.zone], x = p.pos.x, y = p.pos.y + 1.35 * (p.scale || 1), z = p.pos.z; _v.set(at.x - x, at.y - y, at.z - z);
  const l = _v.length() || 1, k = ((at.x - from.x) * _v.x + (at.y - from.y) * _v.y + (at.z - from.z) * _v.z) / l;
  if (k < 0.5 || !clear(Z, x, y, z, from.x, from.y, from.z)) from.set(x, y, z); return from;
}
/* at what is locked: its middle, or its head where something low stands before the rest of it */
export function markFrom(p, from, f, out) {
  shotFrom(p, from, f.centre(out)); if (f.within || f.radius > 1 || !f.headPos) return out; const Z = Zones[p.zone], s = f.radius * 0.6; if (to(Z, from.x, from.y, from.z, out, s)) return out;
  f.headPos(_h); return Math.hypot(_h.x - f.pos.x, _h.z - f.pos.z) < f.radius + 1.2 && to(Z, from.x, from.y, from.z, _h, s) ? out.copy(_h) : out;
}
export function aimFrom(p, from, out) {
  aimPoint(out); shotFrom(p, from, out); const d = G.cam.c.getWorldDirection(_d);
  if ((out.x - from.x) * d.x + (out.y - from.y) * d.y + (out.z - from.z) * d.z < 0.15) out.copy(from).add(d);   /* nearer than the chest itself: straight on */
  return out;
}
