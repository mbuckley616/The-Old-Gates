/* The Gilded Coast, piece 16: the headland, its arch, the needle and the rising air (Session 3714). What a piece is and what
   its row may hold: the head of world/coast-parts.js. Its ground (x; z): 560 to 930; -1016 to -690. The arch is
   coast-headland-arch.js, of the stone in coast-headland-stone.js; the needle is a rock as the vale's sea stack is
   (`rock`, world/updraft.js), narrow at the waist and wide at the head, so that nothing climbs it and no leap from a boat gains it.
   The rising air (`AIR`) stands on the cliff's face between the two and serves both ways: up from the arch and over to the needle, and from
   the needle, lower than the cliff, back into it and up again. The sentinel that is to live here stands on a test link only
   until Michael says where: its place is before the arch on the land side, and is empty. Names are drafts */
import { G } from '../game/ctx.js';
import { S } from '../game/state.js';
import { NEEDLE, RUIN } from './coast-plan.js';
import { Mesher, SURF } from './kit.js';
import { rng } from '../core/util.js';
import { rock } from './updraft.js';
import { mapMark } from './mapmarks.js';
import { buildArch, hill, HILL, LIT, litAt } from './coast-headland-arch.js';

const N = { id: 'coast:headland:needle', x: NEEDLE.x, z: NEEDLE.z, top: 48, foot: 12.5, waist: 8.2, head: 14.5, crown: 14, sides: 12, long: 1.08, seed: 3714 }, GREYS = [0x9a958a, 0x9d988c, 0x969186, 0xa09b8f, 0x989388];
export const AIR = { id: 'coast-headland', zone: 'coast', region: 'coast', x: 753, z: -852, r: 18, tall: 100, floor: 0 };
mapMark('coast', 'The old arch', RUIN.x, RUIN.z, 'stones', { side: 'w', small: true, at: 'at the old arch', near: 60 });

/* the land's own pillar is let down under the sea: the rock drawn there is the needle */
const PIT = [806, 886, -840, -760];
function sunk(x, z, h) { return h > -13 && Math.hypot(x - N.x, z - N.z) < 38 ? -13 : h; }

function needle(g, zone) {
  const M = new Mesher(3714), R = rng('coast:headland:needle');
  /* one stone, not a quilt: at this size the tint a rock's faces differ by reads as squares, so they differ by their light alone */
  M.ink = (hex, surf) => Mesher.prototype.ink.call(M, hex, surf, 0.035); const c = rock(M, zone, N, -13.5, GREYS, 1.6); delete M.ink;
  /* its faces turned most of the way to the round of it, and the stone laid in level beds: flat faces in rows lit as a chessboard */
  for (let i = 0; i < M.p.length; i += 3) {
    if (M.n[i + 1] > 0.7) continue; const y = M.p[i + 1], dx = M.p[i] - c.x, dz = M.p[i + 2] - c.z, d = Math.hypot(dx, dz) || 1, q = [M.n[i] * 0.14 + dx / d * 0.86, M.n[i + 1] * 0.5, M.n[i + 2] * 0.14 + dz / d * 0.86], l = Math.hypot(...q) || 1;
    M.n[i] = q[0] / l; M.n[i + 1] = q[1] / l; M.n[i + 2] = q[2] / l; const bed = 0.62 + 0.1 * Math.sin(y * 0.55 + Math.sin(y * 0.21) * 2 + dx * 0.05); for (let k = 0; k < 3; k++) M.c[i + k] *= bed;
  }
  /* thrift and long grass on its head, and blocks awash at its foot */
  for (let i = 0; i < 90; i++) { const a = R() * 6.283, r = c.r * Math.sqrt(R()) * 0.93, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; M.at(x, c.top, z, R() * 3).ink(i % 3 ? [0x7d8a4a, 0x6c7d40, 0x8a9152][i % 3] : 0xcf90a6, SURF.cloth, 0.2); const h = i % 3 ? R.range(0.25, 0.6) : R.range(0.16, 0.26), w = i % 3 ? 0.1 : 0.16; for (const t of [0, 1.57]) { const dx = Math.cos(t) * w, dz = Math.sin(t) * w; M.tri([-dx, 0, -dz], [dx, 0, dz], [0.08, h, 0], 0.6, 0.6, 1.1).tri([dx, 0, dz], [-dx, 0, -dz], [0.08, h, 0], 0.6, 0.6, 1.1); } }
  for (let i = 0; i < 8; i++) { const a = i * 0.8 + R.range(-0.2, 0.2), r = N.foot + R.range(5.5, 9), s = R.range(1.1, 2.4), x = N.x + Math.cos(a) * r, z = N.z + Math.sin(a) * r, yaw = R.range(0, 3), t = R.range(0.2, 1.3), hx = s * R.range(1, 1.4); M.at(x, 0, z, yaw).ink(GREYS[i % 5], SURF.plaster, 0.2).box(0, t - 4, 0, hx, 4, s, 0, 0.5); zone.box(x, z, hx, s, yaw, -8, t - 0.02); zone.floor(x, z, hx, s, yaw, t); }
  g.add(M.mesh('coast:headland:needle')); return { id: 'coast:headland:needle', x: c.x + 3.2, z: c.z + 2.4, yaw: 1.05, reach: 3 };
}
export const HEADLAND = {
  id: 'headland', order: 16, replaces: ['headland'],
  land: [{ box: HILL, y: hill }, { box: PIT, y: sunk }],
  clear: [{ x: RUIN.x, z: RUIN.z, r: 66 }],
  paint(T) { T.grass([[640, -966], [716, -966], [738, -900], [722, -862], [676, -862], [634, -900]]); },
  lifts: [AIR],
  names: [[RUIN.x, RUIN.z, 60, 'The Old Arch'], [N.x, N.z, 20, 'The Needle']],
  life: () => ({ flocks: [{ x: N.x, z: N.z, y: 60, r: 26, n: 9, kind: 1 }, { x: 738, z: -870, y: 74, r: 34, n: 6, kind: 1 }] }),
  build(g, zone) { buildArch(g, zone); return { chests: [needle(g, zone)] }; },
  tick(dt, p, hour) { LIT.value = 1.1 * litAt(hour); },
  views: [{ jump: 'coast-headland', name: 'The arch on the headland' }],
  jumps({ facing, glider }) {
    const setup = () => { glider(200); S.c.glide = true; };
    return {
      'coast-headland': { name: 'The Gilded Coast: the arch on the headland', what: 'on the grass before a broken arch fifty metres tall, on a cliff over the sea, as the sun goes down. There is a way up it, over the hill on its left. A few of its old signs are lit at this hour', hour: 18.2, zone: 'coast', say: 'There is a way up it, on the left.', at: facing(634, -862, 690, -884), pitch: -0.12, setup },
      'coast-needle': { name: 'The Gilded Coast: the cliff before the needle', what: 'on the cliff’s edge below the arch, by a column of rising air, on a clear afternoon. A rock stands out in the sea with a chest on its head, and only a glide reaches it. The glide is yours', hour: 15.5, zone: 'coast', say: 'Jump, hold jump to glide, and let the air lift you.', at: facing(732, -868, 846, -822), setup },
    };
  },
};
void G;
