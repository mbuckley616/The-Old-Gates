// The towns on the map's pages (Session 3976): whose ground a town is, as a square of its region, and how a piece of it is drawn. The towns themselves, their sheets, their doors and the signs on them are
// ui/townmap.js's (Session 3975); a town whose region is not built this sitting is drawn as its region's own ink, nearer, until it is.
import * as Land from '../world/land.js';
import { REGIONS } from '../world/regions.js';
import { penRegion } from './mapink.js';
import { drawable as built, planSteps } from './plan.js';
import { TOWNS as ROWS, placesIn } from './townmap.js';

export { placesIn };

/* { region, name, x, z, span, say, box }: the middle of its square in the region's metres, how many metres from side to side, and the line under its name */
export const TOWNS = {};
const row = (id, region, name, say, box) => { TOWNS[id] = { region, name, say, box, x: (box[0] + box[1]) / 2, z: (box[2] + box[3]) / 2, span: Math.max(box[1] - box[0], box[3] - box[2]) * 1.04 }; };
/* asked as the page opens: the villages come in with their region. True if there is a town that was not there before */
export function towns() { const n = Object.keys(TOWNS).length; for (const t of ROWS) row(t.id, t.region, t.name, t.line, t.box); return Object.keys(TOWNS).length !== n; }
towns();
export const townAt = (region, x, z) => { let best = null; for (const id in TOWNS) { const t = TOWNS[id], b = t.box; if (t.region === region && x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3] && (!best || t.span < TOWNS[best].span)) best = id; } return best; };
/* whether its streets can be drawn, or only the land it stands on */
export const drawable = (id) => built(TOWNS[id].region);
/* a piece of a town's sheet: `n` pixels for the whole of it, of which the square `x`, `y`, `w` is drawn */
export function* drawTown(cv, id, v, extra) {
  const t = TOWNS[id], k = t.span / v.n, x0 = t.x - t.span / 2 + v.x * k, z0 = t.z - t.span / 2 + v.y * k;
  if (drawable(id)) { const c = yield* planSteps({ region: t.region, x0, x1: x0 + v.w * k, z0, z1: z0 + v.w * k, w: v.w, h: v.w, pen: Math.max(0.8, 1 / k / 3.4) }); if (c) { cv.getContext('2d').drawImage(c, 0, 0, v.w, v.w); return; } }
  const n = v.n * Land.SIZE / t.span, m = Land.SIZE / n; yield* penRegion(cv, REGIONS[t.region], extra, { n, x: Math.round((t.x - t.span / 2 + Land.HALF) / m) + v.x, y: Math.round((t.z - t.span / 2 + Land.HALF) / m) + v.y, w: v.w, pen: v.pen });
}
