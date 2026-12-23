// The Deepwood's great trees, where they stand (Session 3426; backlog 4.4, "The wood itself. Its own trees"). His word on
// the hunters' lookout, 23 Dec 2026: "We should have more trees like these though in the deepwood. Taller, thicker trees
// that make it actually feel like a dense forest."
/* A great tree is thirty to forty-five metres tall and a metre and a half to three through (render/greattree.js draws
   one; render/flora.js scatters them and makes their trunks solid). This is the rule for where: how likely one is to
   stand at a place, 0 to 1, which the Deepwood's definition hands the flora as `giant` (world/deepwood.js, `giants`).
   They are the close wood's, north of An Dearg: none at the wood's edge, most of what there can be a quarter of a
   kilometre in, in drifts (a wood is never even). They thin toward the road, the river and the hills the vale's pass
   comes through, and none stands on the farmland or the upland south of the river. And they keep off what is there:
   the road and its verges, the camps, the hunters' lookout (whose own four are built), every pack's round, and the
   ride. Every number is a first guess. */
import { smooth, fbm } from '../core/util.js';
import { CAMPS } from './woodcamps.js';
import { LOOKOUT } from './lookout.js';

/* a ride: a straight lane through the deepest of the wood where nothing grows but grass, the great trunks down both
   sides of it. From (x, z) it runs `dir` (east, south) from `from` metres to `to`, `half` wide each side. Found by a
   script as the most level 140 m in the close wood (2 m of rise in its length) that is 150 m or more from the road,
   every pack's round, every jump-in, the den and the lookout. It ends near where the map puts the standing stones */
export const RIDE = { x: -530, z: -730, dir: [0.863, 0.505], from: -22, to: 124, half: 6 };
/* how far (x, z) is from the ride's middle line, or a great way if it is not near it */
function rideDist(x, z) {
  const dx = x - RIDE.x, dz = z - RIDE.z; if (Math.abs(dx) > 160 || Math.abs(dz) > 160) return 1e9;
  const s = Math.min(RIDE.to, Math.max(RIDE.from, dx * RIDE.dir[0] + dz * RIDE.dir[1]));
  return Math.hypot(dx - RIDE.dir[0] * s, dz - RIDE.dir[1] * s);
}
/* 0..1, where the wood's small trees do not grow: on the ride (world/deepwood.js, `forest`) */
export const rideBare = (x, z) => 1 - smooth(RIDE.half, RIDE.half + 2.5, rideDist(x, z));

/* Where the Deepwood's jump-ins stand (Session 3426, a second pull request: two jump-ins that landed beside the great
   trees each stood 6 m from one). game/jumps.js hands this file a way to list them, [x, z, yaw] each, read once when
   the wood is first grown: so a jump-in added to the Deepwood later is kept clear with no edit here or there. None
   stands within `KEEP.stand[0]` of where one stands or of the first `STAND.ahead` metres of what it looks at */
const STAND = { ahead: 24 };
let standsOf = null, stands = null;
export function standings(fn) { standsOf = fn; stands = null; }
function standDist(x, z) {
  if (!stands) stands = (standsOf ? standsOf() : []).map(([sx, sz, yaw = 0]) => [sx, sz, -Math.sin(yaw), -Math.cos(yaw)]);
  let m = 1e9;
  for (const s of stands) {
    const dx = x - s[0], dz = z - s[1]; if (Math.abs(dx) > 60 || Math.abs(dz) > 60) continue;
    const t = Math.min(STAND.ahead, Math.max(0, dx * s[2] + dz * s[3])); m = Math.min(m, Math.hypot(dx - s[2] * t, dz - s[3] * t));
  }
  return m;
}
/* every leg of every pack's round, once: [ax, az, bx, bz] and a box to throw most questions out by */
let legs = null;
function legsOf(packs) {
  const out = [];
  for (const p of packs) {
    const R = p.route, n = R.length;
    for (let i = 0; i < (n > 2 ? n : n - 1 || 1); i++) {
      const a = R[i], b = R[(i + 1) % n];
      out.push([a[0], a[1], b[0], b[1], Math.min(a[0], b[0]) - KEEP.pack[1], Math.max(a[0], b[0]) + KEEP.pack[1], Math.min(a[1], b[1]) - KEEP.pack[1], Math.max(a[1], b[1]) + KEEP.pack[1]]);
    }
  }
  return out;
}
/* metres kept: none nearer than the first, as many as anywhere from the second */
const KEEP = { road: [24, 75], water: [26, 90], edge: [0, 150], pack: [7, 13], camp: [26, 40], lookout: [38, 50], stand: [12, 18], foe: [9, 15], ride: [0.8, 3.5], wood: [15, 240] };
/* `most`: the chance of one in a cell of the flora's grid where they stand thickest. `thin`: the share of the small trees
   that give way there. `hide`: where the chance is over this the great crowns are a roof, and the small trees under it
   are not drawn from further off than `hideFar` metres (nothing sees that far through the trunks, or down through the roof) */
export const GREAT = { most: 0.94, thin: 0.6, hide: 0.5, hideFar: 220 };

/* How likely a great tree is at (x, z). The Deepwood's definition measures what only it can: `deep`, metres north of
   the close wood's edge; `road` and `water`, metres from the road and from An Dearg; `east`, metres west of where the
   vale's hills begin to come down into this ground (none stands in land that is the vale's too, so the strip the two
   regions share looks the same from both). `packs` are its packs, for their rounds, and `foes` its standing enemies */
export function giantAt(x, z, deep, road, water, east, packs, foes = []) {
  if (deep <= KEEP.wood[0] || east <= 0 || road <= KEEP.road[0] || water <= KEEP.water[0]) return 0;
  let g = smooth(KEEP.wood[0], KEEP.wood[1], deep);
  // drifts: thick stands and thinner ground between, the size of a few trees' crowns
  g *= 0.62 + 0.38 * smooth(-0.22, 0.2, fbm(x * 0.0085 + 31, z * 0.0085, 2, 251));
  g = (0.18 + 0.82 * g) * smooth(KEEP.wood[0], KEEP.wood[0] + 40, deep);
  g *= smooth(KEEP.road[0], KEEP.road[1], road) * smooth(KEEP.water[0], KEEP.water[1], water) * smooth(KEEP.edge[0], KEEP.edge[1], east);
  if (g <= 0) return 0;
  for (const k in CAMPS) { const c = CAMPS[k], d = Math.hypot(x - c.x, z - c.z); if (d < c.clear + KEEP.camp[1]) g *= smooth(c.clear + KEEP.camp[0], c.clear + KEEP.camp[1], d); }
  /* the lookout's own four stand in a glade of the great wood, and none stands where a jump-in does, the lookout's or any other's */
  g *= smooth(KEEP.stand[0], KEEP.stand[1], standDist(x, z));
  /* nor where an enemy of the region's own table is stood (its `foes`: whoever is added there later is kept clear too) */
  for (const f of foes) { const dx = x - f.x, dz = z - f.z; if (Math.abs(dx) < KEEP.foe[1] && Math.abs(dz) < KEEP.foe[1]) g *= smooth(KEEP.foe[0], KEEP.foe[1], Math.hypot(dx, dz)); }
  { const d = Math.hypot(x - LOOKOUT.x - 5, z - LOOKOUT.z + 6); if (d < KEEP.lookout[1]) g *= smooth(KEEP.lookout[0], KEEP.lookout[1], d); }
  g *= smooth(RIDE.half + KEEP.ride[0], RIDE.half + KEEP.ride[1], rideDist(x, z));
  if (g <= 0) return 0;
  legs = legs || legsOf(packs);
  for (const L of legs) {
    if (x < L[4] || x > L[5] || z < L[6] || z > L[7]) continue;
    const dx = L[2] - L[0], dz = L[3] - L[1], l2 = dx * dx + dz * dz, t = l2 > 0 ? Math.min(1, Math.max(0, ((x - L[0]) * dx + (z - L[1]) * dz) / l2)) : 0;
    g *= smooth(KEEP.pack[0], KEEP.pack[1], Math.hypot(x - L[0] - dx * t, z - L[1] - dz * t));
    if (g <= 0) return 0;
  }
  return g * GREAT.most;
}
