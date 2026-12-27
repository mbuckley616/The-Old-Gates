/* The Gilded Coast, piece 7: the basins (Session 3722). The low town under the bluff, on the south bank by the sea: three
   canals for streets, quays, warehouses and sailors' houses, bridges, boats. What a piece is and what its row may hold: the
   head of world/coast-parts.js. Its ground (x; z): 480 to 700; -30 to 290. Every number of its land is in
   coast-basins-plan.js; the stone is coast-basins-walls.js, the houses -houses.js. Names are drafts */
import { S } from '../game/state.js';
import { mapMark } from './mapmarks.js';
import { Build } from './coast-basins-kit.js';
import { BOX, ground, WATER, shoreD } from './coast-basins-plan.js';
import { quays, bluff, bridges, vault } from './coast-basins-walls.js';
import { houses } from './coast-basins-houses.js';

mapMark('coast', 'The Basins', 580, 136, 'town', { side: 'e', small: true, at: 'in the Basins', near: 110 });

export const BASINS = {
  id: 'basins', order: 7, replaces: ['basin-houses', 'canals', 'canal-boats'],
  land: [{ box: BOX, y: ground }],
  clear: [{ box: [480, 700, -30, 290] }],
  names: [[580, 130, 112, 'The Basins']],
  build(g, zone) {
    const add = (M, name) => { const m = M.mesh('coast:basins:' + name); g.add(m); return m; };
    const M = new Build(3722, zone), D = new Build(3723, zone);
    quays(M, D); bluff(M, D); vault(M); add(M, 'stone'); add(D, 'stair');
    const B = new Build(3724, zone); bridges(B); add(B, 'bridges');
    const H = houses(g, zone);
    return { lit: H.lit };
  },
  views: [{ jump: 'coast-basins', name: 'The Basins, along a canal' }],
  jumps(kit) {
    const setup = () => { kit.leaper(200); S.c.glide = true; };
    return {
      'coast-basins': { name: 'The Gilded Coast: the canals', what: 'on a quay in the low part of the capital, by the sea, on a sunny morning. Its streets are water: swim them, walk the quays, leap to the roofs. The great jump and the glide are yours', hour: 10, zone: 'coast', say: 'The streets here are water. Swim, walk or take the roofs.', at: kit.facing(560, 52, 600, 64), y: 3.06, setup },
    };
  },
};
