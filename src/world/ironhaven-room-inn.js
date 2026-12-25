/* global THREE */
import { Mesher, SURF } from './kit.js';
import { cityY } from './ironhaven.js';
const Y = () => cityY(57, -113) + 0.12;
export const INN = {
  id: 'iron-inn', name: 'The Inn in Low Town', within: 'Within the inn in Low Town',
  get door() { return { x: 60.2, z: -100.55, y: Y(), yaw: Math.PI }; },
  stand: [3.2, 4.5, 0], sun: true, step: 'step_wood', plan: [[-4.4, -5.5, 18.5, 5.5]],
  build(g, zone) {
    const M = new Mesher(3569); M.ink(0x5a4632, SURF.wood).box(7, -0.1, 0, 11.5, 0.1, 5.5);
    M.ink(0x8d8a80, SURF.plaster).box(7, 3, -5.6, 11.5, 3, 0.1).box(7, 3, 5.6, 11.5, 3, 0.1).box(-4.5, 3, 0, 0.1, 3, 5.6).box(18.6, 3, 0, 0.1, 3, 5.6);
    zone.box(7, -5.8, 12, 0.3); zone.box(7, 5.8, 12, 0.3); zone.box(-4.7, 0, 0.3, 6); zone.box(18.8, 0, 0.3, 6);
    const shell = M.mesh('iron-inn:shell'); g.add(shell); return { shell };
  },
  jumps: () => ({
    'ironhaven-inn': { name: 'Ironhaven: the inn', what: 'inside the great inn in Low Town, at dusk', hour: 18.4, zone: 'iron-inn', say: 'The inn in Low Town.', at: [3.2, 4.3, -0.5], y: 0, setup() {} },
    'ironhaven-inn-door': { name: 'Ironhaven: the inn’s door', what: 'on the street before the inn’s door, to go in and come out', hour: 17.5, zone: 'ironhaven', say: 'Go in.', at: [60.2, -96, 0], setup() {} },
  }),
};
