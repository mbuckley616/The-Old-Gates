// Which piece plays in Ironhaven's country (Session 3570; core/iron-scores.js is what they are, core/wood.js plays
// them, as it does the Deepwood's and Hearthwick's):
//
//   iron-seen    outside the wall: the heath, the Brow, the causeway, the shores. Barer by night (the conductor's own)
//   iron-day     inside the wall from 5.5 until 18.5
//   iron-night   inside the wall from 18.5 until 5.5
//
// The wall is the line the city's own plan keeps (`PLAN.wall`, world/ironhaven.js). It is not where the music changes: the city's is taken
// up `in` metres inside it and given back `out` metres outside, so that one who stands in a gate's passage, walks the
// top of the wall or fights across the threshold does not hear the two turn over. The change is the conductor's slow
// one, so the causeway's piece is still going down as the first street opens.
// A definition's `music` is asked by play.js twice a second; the region's own file is not changed for it.

import { G } from './ctx.js';

export const IRONMUSIC = { in: 8, out: 14, dawn: 5.5, dusk: 18.5 };
let inside = false, W = [];
/* metres from the wall's line, under 0 inside it */
export function fromWall(x, z) {
  let best = 1e9, within = false;
  for (let i = 0, j = W.length - 1; i < W.length; j = i++) {
    const [ax, az] = W[j], [bx, bz] = W[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) within = !within;
  }
  return within ? -best : best;
}
export function ironMood(x, z, hour) {
  const d = fromWall(x, z), M = IRONMUSIC, h = ((hour % 24) + 24) % 24;
  inside = inside ? d < M.out : d < -M.in;
  return !inside ? 'iron-seen' : h >= M.dawn && h < M.dusk ? 'iron-day' : 'iron-night';
}
/* given to the region by world/regions.js, which hands over its definition and its wall. Neither is imported here: this
   file reached ironhaven.js before the Deepwood it is joined to had been read, and the game did not start */
export function ironMusic(def, wall) { W = wall; def.music = (x, z) => ironMood(x, z, G.sky ? G.sky.hour : 12); }
