/* Thorngate's table of places one may ask the way to (world/ways.js says what a row holds; Session 3787). It is a post and no
   town: what is within it is few steps off, and what its four are asked for is the next town */
import { addTown } from './ways.js';
import { G } from '../game/ctx.js';

const X = -170.4, Z = -430;
let men = () => [];
export const thornMen = (fn) => { men = fn; };   /* (world/thorngate.js hands over its four) */
addTown({
  id: 'thorngate', region: 'deepwood', voice: 1, who: 'A soldier of the Crown', title: 'At his post', men: () => (G.region === 'deepwood' ? men() : []),
  holds: (x, z) => Math.hypot(x - X, z - Z) < 48,
  streets: [],
  places: [
    { id: 'bed', label: 'The Guardroom', the: 'the guardroom', at: [-182.3, -441.4], near: 'in the corner of the yard' },
    { id: 'gate', label: 'The north gate', the: 'the north gate', at: [-170.4, -447.6], near: 'across the yard' },
    { id: 'south', label: 'The south way', the: 'the south way', at: [-168.2, -412.6], near: 'across the yard' },
    { id: 'hearthwick', label: 'Hearthwick', the: 'Hearthwick', at: [345, 387], near: 'down the road and over the bridge' },
    { id: 'grise', label: 'La Porte Grise', the: 'La Porte Grise', at: [469.5, -888.8], near: 'on up the road' },
  ],
  inns: [],
});
