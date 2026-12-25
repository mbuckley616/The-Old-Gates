/* Ironhaven, piece 10: the skyline, and the city joined up (docs/regions/ironhaven.md, "in what order"; Session 3555). */
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { IRONHAVEN } from './ironhaven.js';
import { mapMark } from './mapmarks.js';
import { MERLON, onMerlon } from './ironhaven-keep.js';
import { greens, paintGreens } from './ironhaven-greens.js';

function build(g, zone) {
  const green = greens(g, zone), o = new THREE.Object3D(); o.name = 'ironhaven:skyline:watch';
  /* the city's light on the haze behind it: as dark as it is, and no more */
  o.updateMatrixWorld = () => { if (G.region !== 'ironhaven') return; U.uAirGlow.value.w = IRONHAVEN.air.glow.night * U.uNight.value; if (G.camera) green.see(G.camera.position); };
  g.add(o);
  return { greens: green };
}
/* what the city's own ground is marked with, on the region's map: few, since the whole of it is 500 m across there, and
   its four gates by their signs with the two that matter named (`side` keeps a name off its neighbour's) */
const mark = (name, x, z, kind, side, o) => mapMark('ironhaven', name, x, z, kind, { side, small: true, near: 60, ...o });
mark('The Keep', 0, -458, 'fort', 'n', { at: 'at the Keep', near: 85 });
mark('The King’s Square', 0, -340, 'post', 'w', { at: 'in the King’s Square', near: 120 });
mark('The Market Hall', -76, -140, 'post', 'w', { at: 'by the Market Hall' });
mark('The Hammers', -165, -262, 'post', 'w', { at: 'in the Hammers', near: 100 });
mark('The Barracks', 160, -340, 'post', 'e', { at: 'by the Barracks', near: 75 });
mark('The Close', -130, -450, 'shrine', 'w', { at: 'in the Close', near: 55 });
mark('The Lake Gate', 0, -84, 'gate', 'e', { at: 'at the Lake Gate', near: 45 });

export const SKYLINE = {
  id: 'skyline', order: 10,
  paint(bare, stroke) { paintGreens(bare, stroke); },
  build,
  jumps({ facing, leaper, S }) {
    const setup = () => { leaper(200); S.c.glide = true; }, east = onMerlon(3), yawTo = (p, x, z) => facing(p[0], p[1], x, z)[2];
    return {
      'ironhaven-greens': { name: 'Ironhaven: the greens under the wall', what: 'A clear morning on the grass between the old town’s last houses and the city wall, on its east side: a few fruit trees, kitchen gardens behind a low wall, a wash house, and the town’s washing out on its lines. On the other side of the town is a rope maker’s long shed and a yard for pigs. Nobody is there yet.', hour: 10, zone: 'ironhaven',
        say: 'Walk through the gardens to the washing. Does it look like a place where people live?',
        at: facing(191.6, -131.5, 210, -172), setup },
      'ironhaven-ropewalk': { name: 'Ironhaven: the rope walk', what: 'A clear morning at the foot of the rope maker’s shed, 58 m long, lying along the inside of the city wall on the west side of the old town: yarn stretched the whole length of it, finished rope in coils, bales of hemp, and a yard for pigs beyond. Nobody is there yet.', hour: 10, zone: 'ironhaven',
        say: 'The rope maker’s shed. Walk up it; the pigs’ yard is past its far end, on the right.',
        at: facing(-193.4, -123.5, -206, -152), setup },
      'ironhaven-kit-far': { name: 'Ironhaven: the roofs from the Keep', what: 'A clear morning on the battlements of the keep’s yard, sixty metres up, looking over the roofs of the old town’s east half. From here its houses are drawn the cheap way: plain walls and a roof each, with their windows painted on. Glide toward them and each group of houses changes to its full finish as you come within about seventy metres. Do you see it change?', hour: 9.5, zone: 'ironhaven',
        say: 'Glide down over the roofs. Do you see the houses change as you come near?',
        at: [east[0], east[1], yawTo(east, 130, -240)], y: MERLON, setup },
    };
  },
};
