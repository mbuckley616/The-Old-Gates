/* The Gilded Coast, piece 1: the house kit's coast look (docs/regions/gilded-coast-pieces.md). Laid by piece 0.
   Every house of this region is laid through `lay`, so that when piece 1 gives them their shutters, cornices, balconies and
   arcades it is done here and in new files named `coast-kit-*.js`, once, for every quarter, and nobody lays a street again.
   Until then it is Ironhaven's kit in its pale look (world/ironhaven-kit.js, whose head says what a `def` holds). FROZEN
   once piece 1 has landed: a quarter calls it and never changes it */
import { layDistrict, watch } from './ironhaven-kit.js';
import * as Land from './land.js';

/* a quarter laid, put in the world, and drawn near where the player is and far elsewhere. It returns the District */
export function lay(g, zone, def) {
  const D = layDistrict({ look: 'pale', ground: (x, z) => Land.heightAt(x, z), ...def, id: 'coast-' + def.id });
  D.add(g, zone); watch(g, [D], 'coast'); return D;
}
export const KIT = { id: 'kit', order: 1 };
