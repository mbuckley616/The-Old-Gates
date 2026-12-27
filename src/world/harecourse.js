/* global THREE */
// What stands by the vale's south field for the giant hare to be tried on (Session 3808; game/hares.js), on her test links and at
// no other time: a corner of an old sheepfold, a wall taller than a man, thirty metres west of the field's own wall, and beyond
// it a brook down the fold of the ground, three to four metres across and a hand deep, into a pool. The land itself is as it was.
// A test's furniture, as world/ridecourse.js is: put by when the link is left, and taken away freely.
import { G } from '../game/ctx.js';
import { heightAt } from './land.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { rng, lerp } from '../core/util.js';

/* the fold: its walls, end to end, and how tall. The brook: where it goes, each point drawn to the lowest ground within `find` of it, and
   how wide it is there, half its width */
export const FOLD = { walls: [[-221, 240, -223, 268], [-221, 240, -209, 239]], h: 2.35, t: 0.62 };
const BROOK = { by: [[-240, 268, 1.1], [-243, 257, 1.4], [-249, 244, 1.8], [-250, 235, 1.9], [-256, 225, 1.8], [-264, 214, 1.7], [-272, 206, 2.0], [-281, 201, 3.4], [-287, 199, 1.2]], find: 6, deep: 0.17 };
let made = null, line = null;

function build() {
  const g = new THREE.Group(), M = new Mesher(3808), R = rng('harecourse'), solid = [], zone = Zones.vale, TONE = [0x857f72, 0x77726a, 0x928b7c, 0x6c685f, 0x7f7a6d];
  for (const [ax, az, bx, bz] of FOLD.walls) {
    const L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax), n = Math.ceil(L / 2), at = (t) => [lerp(ax, bx, t), lerp(az, bz, t)];
    /* laid dry, course on course, each stone its own length, the top one broken; and what stops a body, two metres at a time */
    for (let c = 0, y = -0.3; y < FOLD.h; c++) {
      const h = 0.24 + R.range(-0.03, 0.05), w = FOLD.t / 2 * (1 - 0.18 * y / FOLD.h);
      for (let s = R.range(-0.4, 0); s < L; ) { const l = R.range(0.35, 0.85), a = Math.max(0, s), b = Math.min(L, s + l); s += l; if (b - a < 0.12 || (y > FOLD.h - 0.3 && R.chance(0.45))) continue; const [x, z] = at((a + b) / 2 / L);
        M.at(x, heightAt(x, z), z, yaw).ink(R.pick(TONE), SURF.ruin, 0.14).box(0, y + h / 2, 0, (b - a) / 2 - 0.006, h / 2 - 0.004, w * R.range(0.92, 1.06), R.range(-0.03, 0.03), 0.9); }
      y += h;
    }
    for (let i = 0; i < n; i++) { const [x, z] = at((i + 0.5) / n), y = heightAt(x, z); solid.push(zone.box(x, z, L / n / 2, FOLD.t / 2, yaw, y - 1, y + FOLD.h)); }
  }
  /* what fell from it lies at its foot */
  for (let i = 0; i < 16; i++) { const [ax, az, bx, bz] = FOLD.walls[i % 3 ? 0 : 1], t = R.next ? R.next() : R.range(0, 1), a = Math.atan2(bz - az, bx - ax), d = R.range(0.5, 1.3) * (R.chance(0.5) ? 1 : -1), x = lerp(ax, bx, t) - Math.sin(a) * d, z = lerp(az, bz, t) + Math.cos(a) * d, s = R.range(0.1, 0.22); M.at(x, heightAt(x, z), z, R.range(0, 3)).ink(R.pick(TONE), SURF.ruin, 0.14).box(0, s * 0.3, 0, s * 1.5, s * 0.6, s, 0, 0.8); }
  /* the brook: down the lowest of the ground, and never up */
  const pts = BROOK.by.map(([x, z, half], i, A) => { const a = A[Math.max(0, i - 1)], b = A[Math.min(A.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; let best = null; for (let d = -BROOK.find; d <= BROOK.find; d += 0.5) { const X = x + nx * d, Z = z + nz * d, y = heightAt(X, Z) + Math.abs(d) * 0.01; if (!best || y < best.y) best = { x: X, z: Z, y, half }; } return best; });
  line = []; let y = 1e9;
  for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < 8; k++) { const t = k / 8, cr = (q) => 0.5 * (2 * p1[q] + (p2[q] - p0[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t * t + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * t * t * t), x = cr('x'), z = cr('z'); y = Math.min(y - 0.004, heightAt(x, z) + BROOK.deep); line.push({ x, z, y, half: cr('half') * (i ? 1 : lerp(0.35, 1, t)) }); } }
  const mesh = G.water && G.water.flow({ id: 'harecourse', rivers: () => [{ line, half: 1.8, speed: 0.9, shallow: 0x4a4a34, deep: 0x1c2a28 }] }); if (mesh) { mesh.frustumCulled = false; g.add(mesh); }
  /* stones along both its banks, and some in it */
  for (let i = 1; i < line.length; i++) { const p = line[i], q = line[i - 1], l = Math.hypot(p.x - q.x, p.z - q.z) || 1, nx = -(p.z - q.z) / l, nz = (p.x - q.x) / l;
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const d = s * (R.chance(0.2) ? R.range(0.1, 0.8) * p.half : p.half + R.range(-0.45, 0.7)), t = R.range(0, 1), x = lerp(q.x, p.x, t) + nx * d, z = lerp(q.z, p.z, t) + nz * d, r = R.range(0.07, 0.15) + (R.chance(0.15) ? R.range(0.05, 0.16) : 0); M.at(x, heightAt(x, z), z, R.range(0, 3)).ink(R.pick(TONE), SURF.ruin, 0.16).box(0, r * 0.35, 0, r * R.range(0.9, 1.4), r * 0.7, r, 0, 0.7); } }
  g.add(M.mesh('vale:harecourse')); g.name = 'harecourse'; G.scene.add(g); return { g, solid };
}
/* whether a foot there is in the brook */
export function brookAt(x, z) { if (!made || !made.on || x < -295 || x > -230 || z < 190 || z > 280) return false; for (const p of line) if (Math.hypot(x - p.x, z - p.z) < p.half) return true; return false; }
/* there, or put by */
export function hareCourse(on) {
  if (!on && !made) return; if (on && !made) { if (G.region !== 'vale') return; made = build(); }
  if (made.on === on) return; made.on = on; made.g.visible = on; for (const s of made.solid) s.dead = !on;
}
