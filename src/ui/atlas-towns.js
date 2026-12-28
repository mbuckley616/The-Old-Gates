// The towns on the map's pages (Session 3976): whose ground a town is, as a square of its region, and how a piece of it is drawn. The towns themselves, their sheets, their doors and the signs on them are
// ui/townmap.js's (Session 3975), reached as `G.townMap`; a town whose region is not built this sitting is drawn as its region's own ink, nearer, until it is.
import * as Land from '../world/land.js';
import { REGIONS } from '../world/regions.js';
import { G } from '../game/ctx.js';
import { penRegion } from './mapink.js';

/* { region, name, x, z, span, say, box }: the middle of its square in the region's metres, how many metres from side to side, and the line under its name */
export const TOWNS = {};
const row = (id, region, name, say, box) => { TOWNS[id] = { region, name, say, box, x: (box[0] + box[1]) / 2, z: (box[2] + box[3]) / 2, span: Math.max(box[1] - box[0], box[3] - box[2]) * 1.04 }; };
/* what stands here until that list has come */
row('ashenmoor', 'vale', 'Ashenmoor', 'The village in the vale', [-165, 135, 70, 285]); row('redmouth', 'vale', 'Redmouth', 'The hamlet on the bay', [225, 375, 290, 415]); row('hearthwick', 'deepwood', 'Hearthwick', 'The road town at the ford', [235, 415, 315, 460]);
row('ironhaven', 'ironhaven', 'Ironhaven', 'The Crown’s city on the hill', [-275, 285, -545, -45]); row('coeur', 'coast', 'Coeur de Vie', 'The capital of the Gilded Coast', [100, 700, -690, 305]); row('portclare', 'coast', 'Portclare', 'The harbour town', [265, 655, 590, 850]);
/* asked as the page opens: the villages come in with their region. True if there is a town that was not there before */
export function towns() { const n = Object.keys(TOWNS).length; if (G.townMap) for (const t of G.townMap.TOWNS) row(t.id, t.region, t.name, t.line, t.box); return Object.keys(TOWNS).length !== n; }
export const townAt = (region, x, z) => { let best = null; for (const id in TOWNS) { const t = TOWNS[id], b = t.box; if (t.region === region && x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3] && (!best || t.span < TOWNS[best].span)) best = id; } return best; };
export const placesIn = (id) => (G.townMap ? G.townMap.placesIn(id) : []);
/* whether its streets can be drawn, or only the land it stands on */
export const drawable = (id) => { const M = G.townMap, r = TOWNS[id].region; return !!M && (M.drawable ? M.drawable(r) : r === 'vale' ? !!G.built : !!G.builtOf[r]); };
/* a piece of a town's sheet: `n` pixels for the whole of it, of which the square `x`, `y`, `w` is drawn */
export function* drawTown(cv, id, v, extra) {
  const t = TOWNS[id], k = t.span / v.n, x0 = t.x - t.span / 2 + v.x * k, z0 = t.z - t.span / 2 + v.y * k, M = G.townMap;
  if (drawable(id)) {
    if (M.plan) { const o = { region: t.region, x0, x1: x0 + v.w * k, z0, z1: z0 + v.w * k, w: v.w, h: v.w, pen: Math.max(0.8, 1 / k / 3.4) }, c = M.planSteps ? yield* M.planSteps(o) : M.plan(o); if (c) { cv.getContext('2d').drawImage(c, 0, 0, v.w, v.w); return; } }
    else { const c = M.townSheet(id, 1600), b = t.box, g = cv.getContext('2d'); if (c) { g.fillStyle = '#ddcb9e'; g.fillRect(0, 0, v.w, v.w); g.drawImage(c, (b[0] - x0) / k, (b[2] - z0) / k, (b[1] - b[0]) / k, (b[3] - b[2]) / k); return; } }
  }
  const n = v.n * Land.SIZE / t.span, m = Land.SIZE / n; yield* penRegion(cv, REGIONS[t.region], extra, { n, x: Math.round((t.x - t.span / 2 + Land.HALF) / m) + v.x, y: Math.round((t.z - t.span / 2 + Land.HALF) / m) + v.y, w: v.w, pen: v.pen });
}
