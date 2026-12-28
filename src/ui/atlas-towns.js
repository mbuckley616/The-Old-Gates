// The towns that have a sheet of their own on the map (Session 3976), and how each is asked for: a square of its region, in the region's metres.
import * as Land from '../world/land.js';
import { REGIONS } from '../world/regions.js';
import { penRegion } from './mapink.js';

/* x, z: the middle of its square; `span`: metres from side to side; `say`: the line under its name */
export const TOWNS = {
  ashenmoor: { region: 'vale', name: 'Ashenmoor', x: -40, z: 150, span: 300, say: 'The village on the road, with its inn, its smith and its shop.' },
  redmouth: { region: 'vale', name: 'Redmouth', x: 290, z: 350, span: 190, say: 'The hamlet on the bay, and its boats.' },
  hearthwick: { region: 'deepwood', name: 'Hearthwick', x: 340, z: 385, span: 340, say: 'The road town at the ford, with its inn and its horses.' },
  ironhaven: { region: 'ironhaven', name: 'Ironhaven', x: 0, z: -250, span: 720, say: 'The walled city on the Tidewater, under its Keep.' },
  coeur: { region: 'coast', name: 'Coeur de Vie', x: 400, z: -420, span: 760, say: 'The capital, at the river’s mouth.' },
  portclare: { region: 'coast', name: 'Portclare', x: 430, z: 720, span: 380, say: 'The harbour town in the south of the Coast.' },
};
export const townAt = (region, x, z) => Object.keys(TOWNS).find((id) => { const t = TOWNS[id]; return t.region === region && Math.abs(x - t.x) < t.span / 2 && Math.abs(z - t.z) < t.span / 2; }) || null;
export const placesIn = () => [];
/* a piece of a town's sheet: `n` pixels for the whole of it, of which the square `x`, `y`, `w` is drawn */
export function* drawTown(cv, id, v, extra) {
  const t = TOWNS[id], n = v.n * Land.SIZE / t.span, k = Land.SIZE / n; yield* penRegion(cv, REGIONS[t.region], extra, { n, x: Math.round((t.x - t.span / 2 + Land.HALF) / k) + v.x, y: Math.round((t.z - t.span / 2 + Land.HALF) / k) + v.y, w: v.w, pen: v.pen });
}
