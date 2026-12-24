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
import { addPoint } from '../game/rest.js';
import { THORN } from './thorngate.js';

/* half a bed's length: how far its head's end lies from its middle */
const HALF = 1.0;
export function lying(bed, head, top, side) {
  const n = Math.hypot(head[0], head[1]) || 1;
  return { bed: { x: bed[0], y: top, z: bed[1] }, head: { x: bed[0] + head[0] / n * HALF, y: top, z: bed[1] + head[1] / n * HALF }, side: { x: side[0], y: side[2], z: side[1] } };
}
export const BEDS = [
  /* the guardroom's one bed, its head to the west, got out of on its south side: nobody asks a price for it (a first guess) */
  { id: 'thorngate', region: 'deepwood', name: 'The Guardroom at Thorngate', cost: 0, room: () => lying(THORN.rest.bed, [-1, 0], THORN.level + 0.62, [THORN.rest.bed[0] + 0.2, THORN.rest.bed[1] + 1.1, THORN.level]) },
];
export const bedRoom = (id) => { const b = BEDS.find((q) => q.id === id); return b ? b.room() : null; };

/* every one of them given, once, as the world is made (world/wayshrines.js calls it with its own) */
let given = false;
export function giveBeds() {
  if (given) return; given = true;
  for (const b of BEDS) {
    const c = b.room(), s = c.side;
    addPoint(b.id, { region: b.region, zone: b.zone || b.region, kind: 'bed', name: b.name, travel: true, cost: b.cost || 0, at: () => c.bed, bed: () => c, wake: [s.x, s.z, Math.atan2(-(c.bed.x - s.x), -(c.bed.z - s.z))] });
  }
}
