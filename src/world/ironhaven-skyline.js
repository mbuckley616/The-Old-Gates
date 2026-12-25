/* Ironhaven, piece 10: the skyline, and the city joined up (docs/regions/ironhaven.md, "in what order"; Session 3555). */
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { IRONHAVEN } from './ironhaven.js';
import { YARD, onWalk } from './ironhaven-keep.js';

function build(g, zone) {
  const o = new THREE.Object3D(); o.name = 'ironhaven:skyline:watch';
  /* the city's light on the haze behind it: as dark as it is, and no more */
  o.updateMatrixWorld = () => { if (G.region === 'ironhaven') U.uAirGlow.value.w = IRONHAVEN.air.glow.night * U.uNight.value; };
  g.add(o);
  return {};
}
export const SKYLINE = {
  id: 'skyline', order: 10,
  build,
  jumps({ facing, leaper, S }) {
    const setup = () => { leaper(200); S.c.glide = true; }, east = onWalk(3), yawTo = (p, x, z) => facing(p[0], p[1], x, z)[2];
    return {
      'ironhaven-kit-far': { name: 'Ironhaven: the roofs from the Keep', what: 'A clear morning on the wall of the keep’s yard, sixty metres up, looking over the roofs of the old town’s east half. From here its houses are drawn the cheap way: plain walls and a roof each, with their windows painted on. Glide toward them and each group of houses changes to its full finish as you come within about seventy metres. Do you see it change?', hour: 9.5, zone: 'ironhaven',
        say: 'Glide down over the roofs. Do you see the houses change as you come near?',
        at: [east[0], east[1], yawTo(east, 130, -240)], y: YARD.walk, setup },
    };
  },
};
