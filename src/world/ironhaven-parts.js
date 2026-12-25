/* The pieces of Ironhaven's city, listed once (25 Dec 2026). Each is a module of its own that hands over one row
   (`world/ironhaven.js`, `PARTS`); this file is the only one that names them all, and no piece edits it: the ten rows
   were laid here before any was built, because a list that every session appends to is where sessions collide.
   Loaded by `world/regions.js` (so the rows are registered before the region is first built) and by `game/jumps.js`
   (for the pieces' jump-ins) */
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

export const IRON_PARTS = [KIT, WALL, CAUSEWAY, KEEP, KINGSWAY, LOWTOWN, HAMMERS, GARRISON, OUTSIDE, SKYLINE];
IRON_PARTS.forEach(part);
/* every piece's jump-ins as one table; a piece names its own ids, each beginning `ironhaven-` */
export const ironJumps = (kit) => Object.assign({}, ...IRON_PARTS.map((p) => (p.jumps ? p.jumps(kit) : {})));
