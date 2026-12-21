/* The regions, and loading one (backlog 4.1; Session 3331). The world is a handful of regions, each 2 km square with
   the origin at its own middle, and one is loaded at a time: its land baked into the land's grids (world/land.js,
   `use`), the ground, the grass, the trees and the rocks drawn from them again, and what is solid in it kept in a zone
   of its own, named as the region is. `G.region` is the one that is loaded; `G.zone` is where you are, a region's
   outdoors (its id) or one of its rooms. What a region holds besides its land (its buildings, people, enemies and
   wildlife) is the vale's alone so far: they are the vale's zone's, and are not drawn or stepped anywhere else. */
import { G } from '../game/ctx.js';
import * as Land from './land.js';
import { Zones, landZone } from './collide.js';
import { landTextures } from '../render/shared.js';
import { DEEPWOOD } from './deepwood.js';

export const REGIONS = { vale: Land.VALE, deepwood: DEEPWOOD };
/* the zones that are rooms, and the region each is entered from */
const ROOMS = { gate: 'vale', crypt: 'vale' };
for (const id in REGIONS) landZone(id);
export const regionOf = (zone) => (REGIONS[zone] ? zone : ROOMS[zone] || 'vale');

/* a trunk stops a body as high as a tall pine stands, and no higher: a glider passes over it. A region's trees and rocks
   grow the same each time it is loaded, so they are made solid in its zone once */
export function root(id) {
  const z = Zones[id]; if (z.rooted) return; z.rooted = true;
  for (const t of G.flora.trees) z.circle(t.x, t.z, t.r, -1e9, t.y + 18);
  for (const r of G.flora.rockList) z.circle(r.x, r.z, r.r * 0.85, r.y - 2, r.top);
}
/* Load a region in place of the one that is loaded: a second or two with nothing drawn, so behind a fade
   (game/play.js, `showZone`). Anyone with something of a region's own to put right listens for 'region' */
export function loadRegion(id) {
  const def = REGIONS[id]; if (!def || G.region === id) return 0;
  const t0 = performance.now();
  G.region = id; Land.use(def); landTextures(); G.terrain.rebuild(); G.flora.grow(); root(id);
  G.emit('region', id);
  return (G.regionMs = performance.now() - t0);
}
