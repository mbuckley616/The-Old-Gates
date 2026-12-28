/* Hearthwick's table of places one may ask the way to (world/ways.js says what a row holds; Session 3787). Its road is the
   Deepwood's one road, which runs through it from east to west and over the ford */
import { G } from '../game/ctx.js';
import { addTown } from './ways.js';

addTown({
  id: 'hearthwick', region: 'deepwood', voice: 0, who: 'A soldier of the Crown', title: 'On patrol',
  holds: (x, z) => x > 205 && x < 415 && z > 330 && z < 455,
  get streets() { const R = G.Land && G.Land.region().roads.main; return R && G.region === 'deepwood' ? [{ name: 'the road', pts: R.map((p) => (Array.isArray(p) ? p : [p.x, p.z])).filter((p) => p[0] > 200 && p[0] < 430 && p[1] > 310 && p[1] < 460), wide: 8 }] : []; },
  places: [
    { id: 'inn', label: 'The Inn at Hearthwick', the: 'the inn', at: [339.55, 380.4], near: 'on the road' },
    { id: 'smithy', label: 'The smithy', the: 'the smithy', at: [365, 394.6], near: 'on the road' },
    { id: 'horses', label: 'The horses for sale', the: 'the yard with the horses', at: [357, 371], near: 'behind the inn' },
    { id: 'mill', label: 'The mill', the: 'the mill', at: [303.4, 424.6], near: 'on the brook' },
    { id: 'graves', label: 'The graveyard', the: 'the graveyard', at: [240.6, 401.6], near: 'south of the road, at the west end' },
  ],
  indoors: (x, z) => (Math.abs(x - 338) < 9.1 && Math.abs(z - 372) < 5.6 ? [339.55, 380.4] : null),
  inns: [{ place: 'inn', bed: 'hearthwick', let: 'wick-room', talk: 'oda', name: 'Oda', folk: () => (G.wick || []).find((w) => w.o.keeps) }],
});
