// The climb to the shelf behind the scarp falls (Session 3393; backlog 4.2, the map's place 4: "a ledge only a good
// climb, the glide or the jump reaches". The glide and the great jump were in; this is the climb).
/* Up the east wall of the bowl the brook's fall has cut (world/deepwood.js, `FALL`), from the gravel beside the pool to
   the shelf thirty metres over it, for one with no power at all: ledges of rock standing out of the wall, in three
   passes that double back over one another.
   - the first pass goes north from the beach: hops and pulls (a jump, and the edge taken: actors/player.js, MANTLE);
   - the second comes back south over it: one pull, then a traverse, a strip of rock a stride wide and broken twice;
   - the third goes north again: a long ledge to run along, a gap to be jumped at a sprint (the one committing move),
     four more pulls, then round the corner onto the back wall and along it, over the pool, to the shelf's east end.
   The land is a heightfield and its walls are as sheer as its grid allows, so nothing of this is cut into it: each
   ledge is a slab found against the wall where the wall stands at its height, a floor on top and solid under. Round
   the bowl a place is named by its bearing from the bowl's middle, in degrees from south going east about. Every
   number is a first guess. A fall from the first pass is nothing, and from higher the pass below often catches it; past
   those, from the third pass and the back wall, it is the gravel or the pool's shallows thirty metres down, and that
   kills: the pool is two metres deep, which breaks a fall, only under the fall itself (owed: a deeper pool) */
import { rng } from '../core/util.js';
import { heightAt } from './land.js';
import { SURF } from './kit.js';

/* [from, to, how high over the pool, how far it stands out of the wall] */
export const LEDGES = [
  // the first pass, north; its last two are steps up, walked
  [44, 51, 1.4, 1.3], [51, 58, 3.4, 1.3], [58, 65, 5.4, 1.3], [65, 72, 6.5, 1.3], [72, 79, 8.5, 1.3], [79, 86, 10.5, 1.3], [86, 93, 10.8, 1.3], [93, 103, 11.1, 1.5],
  // the second, south: a pull, the traverse (broken at 79 and at 70.5), a pull, and a step up to the turn
  [86.5, 93, 13.1, 1.2], [79.8, 86.5, 13.1, 0.62], [73, 79, 13.1, 0.62], [62, 70.5, 13.1, 0.62], [55, 62, 15.1, 1.2], [45, 55, 15.4, 1.5],
  // the third, north: the run, the gap (68 to 83.7: 4.7 m, a sprint’s jump and no less), the landing, seven pulls up to the corner
  [55, 68, 17.6, 1.3], [83.7, 93, 17.1, 1.4],
  [93, 97.5, 18.96, 1.3], [97.5, 102, 20.81, 1.3], [102, 106.5, 22.67, 1.3], [106.5, 111, 24.53, 1.3], [111, 115.5, 26.39, 1.3], [115.5, 120, 28.24, 1.3], [120, 124.5, 30.1, 1.3],
  // along the back wall to the shelf
  [124.5, 131, 30.1, 0.75], [131, 137.5, 30.1, 0.75], [137.5, 143.2, 30.1, 0.75],
];
/* the doorstep: a slab before the shelf's east end, past the cairn, that the back wall's ledges come onto:
   from x, to x (east of the fall's middle), how far it stands out south of the shelf's edge, how high over the shelf */
export const STEP = { x0: 3.0, x1: 8.4, out: 2.0, up: 0.25 };
/* how far a slab goes into the rock, and how deep it is solid under its top. Where one pass lies over another, a pull
   below asks for clear air to 1.6 m over the ledge it takes, and a floor counts as ground from 0.65 m under its top: so
   a ledge taken by a pull under another pass is at least 2.3 m under that pass, and each turn's own ledge is walked onto */
const IN = 0.4, THICK = 0.45;

/* where the foot of the climb is, and which way its first ledge lies (for the jump-in) */
export function climbFoot(F) {
  const c = centre(F), a = 40 * Math.PI / 180, r = 12.6, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r;
  const t = wallAt(c, 47.5, F.pool + LEDGES[0][2]);
  return { x, z, yaw: Math.atan2(-(t[0] - x), -(t[1] - z)) };
}
const centre = (F) => ({ x: F.x, z: F.lip + F.bowlC });
/* the wall at a bearing and a height: out from the bowl's middle to where the land first stands that high */
function wallAt(c, deg, y) {
  const a = deg * Math.PI / 180, sx = Math.sin(a), cz = Math.cos(a);
  let r = 8; while (r < 40 && heightAt(c.x + sx * r, c.z + cz * r) < y) r += 0.05;
  return [c.x + sx * r, c.z + cz * r];
}

export function buildClimb(M, zone, F) {
  const c = centre(F), R = rng('dw-climb');
  M.at(0, 0, 0, 0);
  for (const [d0, d1, up, out] of LEDGES) {
    const y = F.pool + up, a = wallAt(c, d0, y), b = wallAt(c, d1, y);
    slab(M, zone, R, a, b, y, out, c);
  }
  /* the doorstep, square to the back wall */
  { const y = F.shelf + STEP.up, z0 = F.lip + 6.1, a = [F.x + STEP.x1, z0], b = [F.x + STEP.x0, z0];
    slab(M, zone, R, a, b, y, STEP.out, c, 0.3); }
}

/* one ledge: from a to b along the wall, its top at y, standing `out` from that line toward the bowl's middle `c` and
   `IN` into the rock behind it. A wedge of rock, deep at the wall and thin at its lip, its outline knocked about;
   grey as the wall it stands out of, moss on its top toward the wall */
function slab(M, zone, R, a, b, y, out, c, chamfer = 1) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / len, tz = (b[1] - a[1]) / len, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
  let nx = -tz, nz = tx; if ((c.x - mx) * nx + (c.z - mz) * nz < 0) { nx = -nx; nz = -nz; }
  const hl = len / 2, P = (u, v, dy) => [mx + tx * u + nx * v, y + dy, mz + tz * u + nz * v];
  // its outline, from the wall round its lip and back to the wall
  const j = () => R.range(-0.07, 0.07), ch = Math.min(0.32, hl * 0.3) * chamfer, top = [
    [-hl, -IN], [-hl + j() * 0.5, out * 0.55 + j()], [-hl + ch + j(), out * 0.93 + j()], [-hl * 0.3 + j(), out + j() * 0.6],
    [hl * 0.35 + j(), out + j() * 0.6], [hl - ch + j(), out * 0.93 + j()], [hl + j() * 0.5, out * 0.55 + j()], [hl, -IN]];
  /* what holds a body: a floor over it, and the rock of it under the floor, both to the outline that is drawn (Session
     3469). They were the box round it, and the box's two outer corners stood out past the drawn lip where it is cut back
     at each end, to half its depth at the wall: a body stood there on air, 0.4 to 0.6 m over the slab's side (the probe
     of tools/solid.mjs: 93 of 2,615 drops). The floor is the box still, and holds only inside the outline */
  const fx = mx + nx * (out - IN) / 2, fz = mz + nz * (out - IN) / 2, yaw = Math.atan2(-tz, tx), sg = Math.sign(nx * -tz + nz * tx) || 1;
  const inside = (u, v) => { let o = false; for (let i = 0, k = top.length - 1; i < top.length; k = i++) { const [ui, vi] = top[i], [uk, vk] = top[k]; if ((vi > v) !== (vk > v) && u < (uk - ui) * (v - vi) / (vk - vi) + ui) o = !o; } return o; };
  zone.floor(fx, fz, hl, (out + IN) / 2, yaw, y).in = (lx, lz) => inside(lx, (out - IN) / 2 + sg * lz);
  zone.prism(top.map(([u, v]) => { const p = P(u, v, 0); return [p[0], p[2]]; }), y - THICK, y - 0.04);
  const under = top.map(([u, v]) => { const k = Math.max(0, v) / out; return [u * (1 - 0.14 * k), v * 0.62, -(1.15 - 0.72 * k) + j()]; });
  /* its sides and belly are painted paler than its top: they see only the sky's light, and were black shapes from below */
  const grey = R.pick([0x636569, 0x6b6d71, 0x5d5f63]), side = R.pick([0x8c8e92, 0x96989c, 0x86888c]), n = top.length, mid = P(0, out * 0.35, -0.5);
  /* a face, turned to look away from the slab's middle whichever way its corners were given */
  const face = (pts, hex, k = 1) => {
    const [p, q, r] = pts, ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], wx = r[0] - p[0], wy = r[1] - p[1], wz = r[2] - p[2];
    const fx2 = uy * wz - uz * wy, fy2 = uz * wx - ux * wz, fz2 = ux * wy - uy * wx;
    const away = fx2 * (p[0] - mid[0]) + fy2 * (p[1] - mid[1]) + fz2 * (p[2] - mid[2]) >= 0, o = away ? pts : [...pts].reverse();
    M.ink(hex, SURF.plain, 0.1); if (o.length === 3) M.tri(o[0], o[1], o[2], k, k, k); else M.quad(o[0], o[1], o[2], o[3], k, k, k, k);
  };
  // the top: a strip of moss along the wall, and bare rock from there to the lip
  const sv = out * 0.3;
  face([P(-hl, -IN, 0), P(hl, -IN, 0), P(hl, sv, 0), P(-hl, sv, 0)], 0x46522d, 0.9);
  { const hub = P(0, sv, 0), rim = [[-hl, sv], ...top.slice(1, n - 1), [hl, sv]]; for (let i = 0; i < rim.length - 1; i++) face([hub, P(rim[i][0], Math.max(rim[i][1], sv), 0), P(rim[i + 1][0], Math.max(rim[i + 1][1], sv), 0)], grey, 0.92 + 0.06 * (i % 2)); }
  // its sides, down to the under-edge, and its belly
  for (let i = 0; i < n - 1; i++) { const p = top[i], q = top[i + 1], pu = under[i], qu = under[i + 1]; face([P(p[0], p[1], 0), P(q[0], q[1], 0), P(qu[0], qu[1], qu[2]), P(pu[0], pu[1], pu[2])], i % 2 ? side : 0x7e8084, 1); }
  const belly = P(0, 0, -1.2);
  for (let i = 0; i < n - 1; i++) { const pu = under[i], qu = under[i + 1]; face([belly, P(pu[0], pu[1], pu[2]), P(qu[0], qu[1], qu[2])], 0xa2a4a8, 1); }
}
