/* Ironhaven, piece 10: the skyline, and the city joined up (docs/regions/ironhaven.md, "in what order"; Session 3555). */
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { IRONHAVEN } from './ironhaven.js';

function build(g, zone) {
  const o = new THREE.Object3D(); o.name = 'ironhaven:skyline:watch';
  /* the city's light on the haze behind it: as dark as it is, and no more */
  o.updateMatrixWorld = () => { if (G.region === 'ironhaven') U.uAirGlow.value.w = IRONHAVEN.air.glow.night * U.uNight.value; };
  g.add(o);
  return {};
}
export const SKYLINE = {
  id: 'skyline', order: 10, replaces: [],
  build,
  jumps(kit) { return {}; },
};
