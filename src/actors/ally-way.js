/* global THREE */
// How one who walks beside you finds the way (Session 3769; actors/ally.js). Three things, none of them his to decide:
//   can that be walked   `walk`: a body taken in half-metre steps from one point to another, over the ground as it is stood on
//   where you have been  `Trail`: a crumb every metre and a bit of your own way, so that round a corner, through a door or
//                        up a stair he goes where you went, and is not stood against the wall between you
//   out of your sight    `unseen`, `find`: where he is set down when he cannot come on foot. Where you walked a moment ago
//                        first, for that is always ground to stand on; then about you, behind the view before beside it;
//                        and never in a wall, a body, the water, on an edge, or before your eyes. Nowhere fit: none, and
//                        whoever asked asks again in a moment
import { G } from '../game/ctx.js';
import { steepAt } from './actor.js';
import { waterAt } from '../world/land.js';
import { TAU } from '../core/util.js';

const V3 = THREE.Vector3, _v = new V3(), _c = new V3(), _d = new V3();
/* metres: a step up, a drop he will take, how far a line is asked; a crumb's spacing and how many are kept */
export const WAYS = { step: 0.66, drop: 3, far: 15, gap: 1.2, keep: 48 };
/* the top of the water at a place, or far under it where there is none */
export const wetAt = (Z, x, z, y) => (Z.open ? waterAt(x, z, y) : Z.tide ? Z.tide.top(x, z) : -1e9);

/* from a, feet at its y, to b: true where a body walks it and comes out at about b's height */
export function walk(Z, a, bx, by, bz, r = 0.3) {
  const dx = bx - a.x, dz = bz - a.z, l = Math.hypot(dx, dz); if (l > WAYS.far) return false;
  const n = Math.max(1, Math.ceil(l / 0.5)); let y = a.y;
  for (let i = 1; i <= n; i++) {
    const x = a.x + dx * i / n, z = a.z + dz * i / n; if (Z.solid !== undefined && Z.ground(x, z) >= Z.solid) return false;
    const g = Math.max(Z.groundAt(x, z, y), wetAt(Z, x, z, y) - 1.25); if (g > y + WAYS.step || g < y - WAYS.drop) return false;
    y = g; if (Z.resolve(_v.set(x, y, z), r, y, 1.7)) return false;
  }
  return Math.abs(y - by) < 1.1;
}

export class Trail {
  constructor() { this.at = []; this.zone = null; }
  clear() { this.at.length = 0; }
  note(p, feet) {
    if (this.zone !== p.zone) { this.clear(); this.zone = p.zone; }
    if (!feet || p.wet > 1.2 || p.deck) { if (p.deck) this.clear(); return; }   /* (a deck goes from under its own crumbs) */
    const A = this.at, q = A[A.length - 1], d = q ? Math.hypot(p.pos.x - q.x, p.pos.z - q.z, p.pos.y - q.y) : 9; if (d < WAYS.gap) return;
    if (q && d > 12) this.clear();
    A.push({ x: p.pos.x, y: p.pos.y, z: p.pos.z }); if (A.length > WAYS.keep) A.shift();
  }
  /* the latest crumb that can be walked to from here, or null */
  next(Z, a) { for (let i = this.at.length - 1; i >= 0; i--) { const q = this.at[i], d = Math.hypot(q.x - a.x, q.z - a.z); if (d < WAYS.far && d > 0.5 && walk(Z, a, q.x, q.y, q.z)) return q; } return null; }
}

/* is a body stood there out of the view: outside the picture's edges, or behind something */
export function unseen(Z, x, y, z) {
  const c = G.camera; if (!c) return true; c.getWorldPosition(_c); c.getWorldDirection(_d);
  const vx = x - _c.x, vy = y + 1 - _c.y, vz = z - _c.z, l = Math.hypot(vx, vy, vz) || 1, h = Math.tan(c.fov * Math.PI / 360);
  if ((vx * _d.x + vy * _d.y + vz * _d.z) / l < Math.cos(Math.atan(h * Math.hypot(1, c.aspect)) + 0.14)) return true;
  return !Z.sight(_c.x, _c.y, _c.z, x, y + 1.6, z) && !Z.sight(_c.x, _c.y, _c.z, x, y + 0.8, z);
}

/* everybody about: the named and the town's (`people`: a crowd is one of `G.actors` that holds many) */
export function bodies(zone, x, z, y, r, fn, not) {
  const near = (p) => Math.abs(p.x - x) < r && Math.abs(p.z - z) < r && Math.abs(p.y - y) < 1.8;
  for (const o of G.actors) {
    if (o === not || o === G.player || !o.pos) continue;
    if (Array.isArray(o.people)) { if (o.root ? o.root.visible : o.zone === zone) for (const c of o.people) if (c && c.pos && !c.hide && near(c.pos)) fn(c.pos); continue; }
    if (o.dead || o.gone || o.away || o.inside || o.zone !== zone || (o.rig && !o.rig.root.visible)) continue; if (near(o.pos)) fn(o.pos, o.radius);
  }
}

const RINGS = [8, 9.5, 6.5, 11, 5, 3.6, 2.4], TURNS = [0.35, -0.35, 0, 0.75, -0.75, 1.2, -1.2, 1.57, -1.57, 2.3, -2.3, 3.14], CLOSE = [2.4, 1.7, 3.4, 1.2, 5];
/* could he stand there: dry, level, clear of everything and everybody, and with a way to you */
function fits(Z, x, z, p, r, me) {
  const e = Z.wide || 1000; if (Math.abs(x) > e || Math.abs(z) > e || (Z.solid !== undefined && Z.ground(x, z) >= Z.solid)) return null;
  const g = Z.groundAt(x, z, p.pos.y + 0.9); if (Math.abs(g - p.pos.y) > 1.8 || g < wetAt(Z, x, z, g) - 0.25) return null;
  if (Z.land && Z.solid === undefined && steepAt(Z, x, z, g)) return null;
  if (Z.resolve(_v.set(x, g, z), r + 0.06, g, 1.8)) return null;
  for (let i = 0; i < 4; i++) if (Z.groundAt(x + Math.cos(i * TAU / 4) * 0.55, z + Math.sin(i * TAU / 4) * 0.55, g) < g - 0.8) return null;
  let shut = false; bodies(p.zone, x, z, g, 1.4, (q, w = 0.36) => { if (Math.hypot(q.x - x, q.z - z) < r + w + 0.25) shut = true; }, me); if (shut) return null;
  return g;
}
/* a place for him by you, { x, y, z }, or null. `dark`: the screen is, so he may be put anywhere near and need not walk up */
export function find(Z, p, trail, dark, r, me) {
  const A = trail.at, ok = (x, z) => { const g = fits(Z, x, z, p, r, me); return g !== null && (dark || unseen(Z, x, g, z)) ? { x, y: g, z } : null; };
  if (!dark) for (let i = A.length - 1; i >= 0; i--) { const d = Math.hypot(A[i].x - p.pos.x, A[i].z - p.pos.z); if (d < 3 || d > 14 || Math.abs(A[i].y - p.pos.y) > 1.8) continue; const q = ok(A[i].x, A[i].z); if (q) return q; }
  const yaw = G.cam ? G.cam.yaw : p.yaw;
  for (const d of dark ? CLOSE : RINGS) for (const t of dark ? [1.57, -1.57, 0.9, -0.9, 0.3, -0.3, 2.4, -2.4] : TURNS) { const q = ok(p.pos.x + Math.sin(yaw + t) * d, p.pos.z + Math.cos(yaw + t) * d); if (q && walk(Z, q, p.pos.x, p.pos.y, p.pos.z, 0.25)) return q; }
  return null;
}
