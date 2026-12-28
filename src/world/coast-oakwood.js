/* The Gilded Coast, piece 15: the oak wood and the hollow tower (Session 3728). What a piece is and what its row may hold:
   the head of world/coast-parts.js, and docs/regions/gilded-coast-pieces.md. Its ground (x; z): -440 to 60; 490 to 1016.
   Its numbers are in coast-oakwood-plan.js, its trees and bracken in -trees.js, the tower in -tower.js, and the stream, the
   fallen trunks, the burners' clearings and the bear's bed in -works.js */
import * as Land from './land.js';
import { polyD } from './coast-plan.js';
import { mapMark } from './mapmarks.js';
import { G } from '../game/ctx.js';
import { smooth } from '../core/util.js';
import { TOWER, LAND, WOOD, WAYS, WALLOWS, BURN, OLDBURN, POOL, DEN, COURSE, PACKS, free, oaks } from './coast-oakwood-plan.js';
import { plantOaks, plantFerns, treesTick } from './coast-oakwood-trees.js';
import { wear, buildFloor, floorTick } from './coast-oakwood-floor.js';
import { buildTower } from './coast-oakwood-tower.js';
import { buildWorks, smokeTick } from './coast-oakwood-works.js';

const inWood = (x, z) => polyD(x, z, WOOD) < -2;
function* paint(T) {
  const all = yield* oaks(inWood, () => true); yield; wear(T, all);
  T.stroke(T.pts(COURSE.map((c) => [c.x, c.z])), 3.6, '#700000', 1);
  for (const w of WAYS) T.stroke(T.pts(w), 1.7, '#560000', 1);
  T.disc(TOWER.x, TOWER.z, 11, '#480000', 2.5); T.disc(BURN.x, BURN.z, 13, '#a00000', 3); T.disc(OLDBURN.x, OLDBURN.z, 7, '#a00000', 2); T.disc(DEN.x - 8, DEN.z + 9, 5, '#700000', 2); T.disc(POOL.x, POOL.z, POOL.r, '#700000', 1.5);
  for (const w of WALLOWS) T.disc(w.x, w.z, w.r, '#c80000', 1);
}
function* build(g, zone) {
  const out = { chests: [], spots: [], smokes: [], fires: [] };
  const list = yield* oaks(inWood, (x, z) => Land.slopeAt(x, z) < 0.6); yield; yield* plantOaks(g, zone, list); yield; yield* buildFloor(g, list); yield; yield* plantFerns(g, inWood, free); yield;
  yield* buildWorks(g, zone, out); yield; yield* buildTower(g, zone, out);
  /* a chest is stood on the topmost floor over its place (game/play.js, `addChest`), which in the tower is the roof: its `up` is from there, down */
  for (const c of out.chests) if (c.base !== undefined) { c.up += c.base - zone.groundAt(c.x, c.z, 1e9); delete c.base; }
  return out;
}
mapMark('coast', 'The oak wood', -170, 760, 'wood', { at: 'in the oak wood', near: 230 }); mapMark('coast', 'The hollow tower', TOWER.x, TOWER.z, 'fort', { small: true, at: 'at the hollow tower', near: 50 });

export const OAKWOOD = { id: 'oakwood', order: 15, replaces: ['tower'], land: LAND, clear: [{ poly: WOOD }, { x: TOWER.x, z: TOWER.z, r: 24 }], paint, build, packs: PACKS,
  names: [[TOWER.x, TOWER.z, 40, 'The Hollow Tower'], [-170, 780, 200, 'The Oak Wood']],
  /* the stream where it runs, and the sea a long way under the south edge, heard before it is seen: the falls' broad rush held low, rising and drawing back as waves do (there is no bed of the sea's own yet) */
  mix(m) { const p = G.player.pos; if (p.x < -460 || p.x > 90 || p.z < 480) return m; let d = 1e9; for (let i = 0; i < COURSE.length; i += 2) d = Math.min(d, Math.hypot(COURSE[i].x - p.x, COURSE[i].z - p.z)); m.river = Math.max(m.river || 0, 0.8 * smooth(34, 3, d));
    const k = smooth(850, 1000, p.z); if (k > 0) m.falls = Math.max(m.falls || 0, k * (0.2 + 0.13 * Math.sin(G.t * 0.62) + 0.05 * Math.sin(G.t * 1.7))); return m; },
  tick(dt, p) { treesTick(); floorTick(); smokeTick(dt); },
  views: [{ jump: 'coast-oakwood', name: 'The oak wood' }],
  jumps: (kit) => ({
    'coast-oakwood': { name: 'The Gilded Coast: the oak wood', what: 'at the edge of the old oaks in the south, late in the afternoon. Smoke from the charcoal burners’ clearing, a stream, wild boar, and somewhere south a bear', hour: 16, zone: 'coast', say: 'Follow the path into the wood.', at: kit.facing(-236, 630, -232, 726), setup() { kit.leaper(200); } },
    'coast-tower': { name: 'The Gilded Coast: the hollow tower', what: 'before the door of a tall round tower whose stairs have fallen. Go in and look up: each floor has a hole in it, and only the great jump gets you from one to the next. Or leap the whole way up outside, onto the beam near the roof, and walk in', hour: 9, zone: 'coast', say: 'Look up: the beam near the roof is a way in. Hold jump to leap.', at: kit.facing(-374, 704, -400, 712), setup() { kit.leaper(140); } },
  }) };
