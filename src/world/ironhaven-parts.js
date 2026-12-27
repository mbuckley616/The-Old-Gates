/* The pieces of Ironhaven's city, listed once (25 Dec 2026). Each is a module of its own that hands over one row
   (`world/ironhaven.js`, `PARTS`); this file is the only one that names them all, and no piece edits it: the rows
   are laid here before any is built, because a list that every session appends to is where sessions collide.
   Loaded by `world/regions.js` (so the rows are registered before the region is first built) and by `game/jumps.js`
   (for the pieces' jump-ins) */
import { G } from '../game/ctx.js';
import { part } from './ironhaven.js';
import { KIT } from './ironhaven-kit.js';
import { WALL } from './ironhaven-wall.js';
import { CAUSEWAY } from './ironhaven-causeway.js';
import { KEEP } from './ironhaven-keep.js';
import { KINGSWAY } from './ironhaven-kingsway.js';
import { LOWTOWN } from './ironhaven-lowtown.js';
import { HAMMERS } from './ironhaven-hammers.js';
import { GARRISON } from './ironhaven-garrison.js';
import { OUTSIDE } from './ironhaven-outside.js';
import { SKYLINE } from './ironhaven-skyline.js';
/* round seven's seven (Session 3580): who is there, what is lit, what moves and is heard, what is behind the doors */
import { GUARDS } from './ironhaven-guards.js';
import { FARMS } from './ironhaven-farms.js';
import { FOLK } from './ironhaven-folk.js';
import { LAMPS } from './ironhaven-lamps.js';
import { ALIVE } from './ironhaven-alive.js';
import { ROOMS } from './ironhaven-rooms.js';
import { HEATH } from './ironhaven-heath.js';
import { SPIRE_PART } from './ironhaven-spire.js';   /* the drowned spire in the lake (Session 3809) */

export const IRON_PARTS = [KIT, WALL, CAUSEWAY, KEEP, KINGSWAY, LOWTOWN, HAMMERS, GARRISON, OUTSIDE, SKYLINE,
  GUARDS, FARMS, FOLK, LAMPS, ALIVE, ROOMS, HEATH, SPIRE_PART];
IRON_PARTS.forEach(part);
/* every piece's jump-ins as one table; a piece names its own ids, each beginning `ironhaven-` */
export const ironJumps = (kit) => {
  const out = {}; for (const p of IRON_PARTS) { const J = p.jumps ? p.jumps(kit) : {}; for (const id in J) { if (out[id]) G.errs.push(`ironhaven: ${p.id}'s jump-in ${id} is taken`); out[id] = J[id]; } }   /* (the second of a name hid the first; Session 3773) */
  return out;
};
