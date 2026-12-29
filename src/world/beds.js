// The towns' beds as rest and travel points (Session 3502; Michael's word of 23 Dec 2026: "Yes to inns as travel
// points"). A town builds its bed where it likes and exports where it stands; this file turns that into a rest point
// (`addPoint`, game/rest.js) with ONE ROW in `BEDS`. The vale inn's own bed is still game/rest.js's (`POINTS.inn`).
//
// A row: `id` (the rest point's, which a save keeps: never renamed), `region`, `name` on screen (a plain draft, his to
// change), `cost` in gold or nothing, and `room()`, read when asked for and never as this file loads (the towns'
// modules and this one load each other): the bed's room as the rest wants it, which `lying` makes from four things:
//   bed    [x, z], the middle of the bed's top          head  [dx, dz], which way its head lies from its middle
//   top    the height of the bed's top                   side  [x, z, floor], where one who gets out of it stands
// Every bed is found the first time it is slept in, as a wayshrine is, and is a travel point of its region after.
import { G } from '../game/ctx.js';
import { addPoint } from '../game/rest.js';
import { THORN } from './thorngate.js';
import { BED as IRON_BED } from './ironhaven-rooms-bed.js';
import { BED as LOFT_BED } from './ironhaven-rooms-loft-bed.js';   /* the bed of the room to rent, over the inn's (Session 3599) */
import { BED as SWORN_BED } from './ironhaven-rooms-sworn-bed.js';   /* the bed of the house Lord Caldric gives (Session 3930) */
import { paid, LET } from '../game/lodging.js';
import { BEDS as WICK_BEDS } from './hearthwick.js';   /* the one in its inn's common room and the one in the snug, filled as the town is built */

/* half a bed's length: how far its head's end lies from its middle */
const HALF = 1.0;
export function lying(bed, head, top, side) {
  const n = Math.hypot(head[0], head[1]) || 1;
  return { bed: { x: bed[0], y: top, z: bed[1] }, head: { x: bed[0] + head[0] / n * HALF, y: top, z: bed[1] + head[1] / n * HALF }, side: { x: side[0], y: side[2], z: side[1] } };
}
export const BEDS = [
  /* the guardroom's one bed, its head to the west, got out of on its south side: nobody asks a price for it (a first guess) */
  { id: 'thorngate', region: 'deepwood', name: 'The Guardroom at Thorngate', cost: 0, room: () => lying(THORN.rest.bed, [-1, 0], THORN.level + 0.62, [THORN.rest.bed[0] + 0.2, THORN.rest.bed[1] + 1.1, THORN.level]) },
  /* the bed for one night at Hearthwick's inn: under the front window of its common room since the snug is let by the week
     (Session 3603), its head to the west: the price the vale's inn asks.
     The town lists its beds as it is built; until the Deepwood has been built since the page loaded, the same place by
     its numbers (a death in the vale must know where it wakes) */
  { id: 'hearthwick', region: 'deepwood', name: 'The Inn at Hearthwick', cost: 5, room: () => { const b = WICK_BEDS[0]; return b ? lying([b.x, b.z], [-1, 0], b.top, [b.stand[0], b.stand[1], b.y]) : lying([336.35, 376.5], [-1, 0], 44.09, [336.45, 375.5, 43.46]); } },
  /* and the snug, by the week (world/lodgings.js; Session 3603). Not paid, one who last slept there wakes by the other bed */
  { id: 'wick-room', region: 'deepwood', name: 'Your Room at Hearthwick', cost: 0, lapsed: () => { if (paid('wick-room')) return null; const s = bedRoom('hearthwick').side; return { zone: 'deepwood', x: s.x, y: s.y, z: s.z, yaw: 0 }; }, room: () => { const b = WICK_BEDS[1]; return b ? lying([b.x, b.z], [-1, 0], b.top, [b.stand[0], b.stand[1], b.y]) : lying([330.6, 367.6], [-1, 0], 44.09, [330.7, 368.6, 43.46]); } },
  /* the chamber over the carriage arch of the inn in Ironhaven's Low Town (Session 3569): a room behind a door, so its zone is
     the room's and the road to it is measured from the door (world/ironhaven-rooms.js). The capital's price, a first guess */
  { id: 'ironhaven', region: 'ironhaven', zone: 'iron-inn', door: true, name: 'The Inn in Low Town', cost: 12, room: () => lying([IRON_BED.x, IRON_BED.z], [-1, 0], IRON_BED.floor + IRON_BED.top, [IRON_BED.x + 0.35, IRON_BED.z + 1.35, IRON_BED.floor]) },
  /* the room you rent by the week, up under the inn's roof (world/ironhaven-rooms-loft.js; Session 3599): yours to sleep in and
     to travel to while you have paid, its price being the rent. Not paid, one who last slept there wakes in the inn's hall */
  { id: 'iron-room', region: 'ironhaven', zone: 'iron-room', door: true, name: 'Your Room at the Inn', cost: 0, rested: LET['iron-room'].rested, lapsed: () => (paid('iron-room') ? null : { zone: 'iron-inn', x: 3.2, y: 0, z: 4.2, yaw: 0 }), room: () => lying([LOFT_BED.x, LOFT_BED.z], [0, -1], LOFT_BED.floor + LOFT_BED.top, [LOFT_BED.x + 1.35, LOFT_BED.z + 0.3, LOFT_BED.floor]) },
  /* the house with the burgundy door (world/ironhaven-rooms-sworn.js; Session 3930): found as it is given, so that it is on the map from then */
  { id: 'iron-sworn', region: 'ironhaven', zone: 'iron-sworn', door: true, name: 'Your House', cost: 0, rested: LET['iron-sworn'].rested, room: () => lying([SWORN_BED.x, SWORN_BED.z], [0, -1], SWORN_BED.floor + SWORN_BED.top, [SWORN_BED.x + 1.3, SWORN_BED.z + 0.5, SWORN_BED.floor]) },
];
export const bedRoom = (id) => { const b = BEDS.find((q) => q.id === id); return b ? b.room() : null; };

/* every one of them given, once, as the world is made (world/wayshrines.js calls it with its own) */
let given = false;
export function giveBeds() {
  if (given) return; given = true;
  BEDS.forEach(giveBed);
}
/* one bed made a rest point: a place whose files come later gives its own as they do (world/coast-parts.js, `beds`) */
export const ZONE_OF = {};   /* the room each stands in, by its id (ui/townmap.js; Session 3975) */
export function giveBed(b) {
    ZONE_OF[b.id] = b.zone || b.region;
    const c = b.room(), s = c.side;
    addPoint(b.id, { region: b.region, zone: b.zone || b.region, kind: 'bed', name: b.name, travel: true, cost: b.cost || 0, rested: b.rested, lapsed: b.lapsed, at: () => (b.door ? G.rooms[b.zone].at : b.room().bed) /* a bed in a room behind a door is where that door is */, bed: () => b.room(), wake: [s.x, s.z, Math.atan2(-(c.bed.x - s.x), -(c.bed.z - s.z))] });
}
