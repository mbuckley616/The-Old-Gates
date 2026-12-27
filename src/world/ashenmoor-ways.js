/* Ashenmoor's table of places one may ask the way to (world/ways.js says what a row holds; Session 3787) */
import { addTown } from './ways.js';
import { ROADS } from './land.js';
import { roomAt } from './layout.js';
import { marketOn } from '../game/calendar.js';
import { S } from '../game/state.js';

addTown({
  id: 'ashenmoor', region: 'vale', voice: 0, who: 'A soldier of the Crown', title: 'On patrol',
  holds: (x, z) => Math.hypot(x + 40, z - 150) < 125,
  streets: [{ name: 'the main road', pts: ROADS.main.filter((p) => p.z > 40 && p.z < 290).map((p) => [p.x, p.z]), wide: 7 }, { name: 'the west road', pts: ROADS.west.filter((p) => p.x > -170).map((p) => [p.x, p.z]), wide: 6 }, { name: 'the farm road', pts: ROADS.farm.filter((p) => p.x < 125).map((p) => [p.x, p.z]), wide: 6 }],
  places: [
    { id: 'inn', label: 'The Hammer and Sheaf', the: 'the Hammer and Sheaf', at: [-55.4, 177], near: 'on the west side of the green' },
    { id: 'smith', label: 'The forge', the: 'the forge', at: [-20.6, 125.6], near: 'at the top of the village' },
    { id: 'healer', label: 'Edna’s house', the: 'Edna’s house', at: [-80, 145.6], near: 'on the west road' },
    { id: 'apothecary', label: 'Mira’s shop', the: 'Mira’s shop', at: [-35.6, 187], near: 'at the low end of the village' },
    { id: 'goods', label: 'Barnaby’s stall', the: 'Barnaby’s stall', at: [-55, 141.4], near: 'by the notice board' },
    { id: 'market', label: 'The market', the: 'the market', at: [-31.6, 144.4], near: 'on the green', when: () => marketOn('ashenmoor', S.w.day || 1, S.w.hour) },
    { id: 'oratory', label: 'The oratory', the: 'the oratory', at: [-104, 176.4], near: 'behind the inn' },
    { id: 'door', label: 'The North Door', the: 'the North Door', at: [60, -430], near: 'over the bridge and up the road' },
  ],
  indoors: (x, z) => { const h = roomAt(x, z); return h && { inn: [-55.4, 177], forge: [-20.6, 125.6], edna: [-80, 145.6], oratory: [-104, 176.4] }[h.id] || null; },
  inns: [],   /* Nessa has talk of her own, and the way is one more answer there (`lend`, game/askway.js) */
});
