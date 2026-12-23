/* global THREE */
// A great tree's trunk, for what climbs one and what is strung between two (Session 3449: the giant spiders of
// actors/spider.js and their nests, world/nests.js). render/flora.js stands the Deepwood's great trees and keeps each
// one's place and shape (`G.flora.greats`: `t`, how it is stood; `sh`, which of the four shapes); a great tree leans,
// wanders and is tilted where it stands, so its trunk at eight metres is not over its foot. `trunkAt` says where it is.
import { G } from '../game/ctx.js';

const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _v = new THREE.Vector3();
/* the middle of tree `g`'s trunk at the world height y, and its radius there: { x, z, r } */
export function trunkAt(g, y, out = {}) {
  const t = g.t, sh = g.sh;
  if (!t || !sh || !sh.ctr) { out.x = g.x; out.z = g.z; out.r = g.r * 0.55; return out; }
  const hl = Math.max(0, (y - t.y) / (t.s * t.sy)), c = sh.ctr(hl);
  _v.set(c.x * t.s, hl * t.s * t.sy, c.z * t.s).applyQuaternion(_q.setFromEuler(_e.set(t.tx, t.rot, t.tz)));
  out.x = t.x + _v.x; out.z = t.z + _v.z; out.r = sh.radAt(hl) * t.s;
  return out;
}
/* the ground at its foot */
export const footOf = (g) => (g.t ? g.t.y : 0);
/* how high its trunk is bare: to its first living limb */
export const bareOf = (g) => (g.t && g.sh && g.sh.base ? g.sh.base * g.t.s * g.t.sy : 12);
/* the great trees within `far` of (x, z), nearest first */
export function greatsNear(x, z, far) {
  const out = [], L = (G.flora && G.flora.greats) || [];
  for (const g of L) { const dx = g.x - x, dz = g.z - z; if (Math.abs(dx) < far && Math.abs(dz) < far) { const d = Math.hypot(dx, dz); if (d < far) out.push([d, g]); } }
  return out.sort((a, b) => a[0] - b[0]).map((q) => q[1]);
}
export const nearestGreat = (x, z, far) => greatsNear(x, z, far)[0] || null;
/* a point on its bark: at the world height y, on the side `ang` (the angle of x toward z), `off` metres out from it */
export function barkAt(g, y, ang, off, out) {
  const c = trunkAt(g, y, _c); return out.set(c.x + Math.cos(ang) * (c.r + off), y, c.z + Math.sin(ang) * (c.r + off));
}
const _c = {};
/* the nearest point of its bark to p (into `out`): what a foot on the trunk stands on */
export function ontoBark(g, p, out) {
  const y = p.y, c = trunkAt(g, y, _c), dx = p.x - c.x, dz = p.z - c.z, l = Math.hypot(dx, dz) || 1;
  return out.set(c.x + dx / l * c.r, y, c.z + dz / l * c.r);
}
