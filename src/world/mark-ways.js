/* The Mark's two tables of places one may ask the way to (world/ways.js says what a row holds; Session 4102): the city on its terraces and Port Blackhand. Neither has a street with a name, so what is told is which way
   a place lies. Those who are asked are the watch (mark-folk-watch.js), who are Markmen and no soldiers */
import { addTown } from './ways.js';
import { CITY, PORT, off } from './mark-plan.js';

const row = { region: 'mark', voice: 1, who: 'One of the watch', title: 'On watch', ask: 'Talk to the watch', streets: [] };
addTown({ ...row, id: 'mark-city',
  holds: (x, z) => { const [s, w] = off(x, z); return s > CITY.s0 - 20 && s < CITY.s1 + 20 && w < -CITY.shore + 10 && w > -450; },
  places: [
    { id: 'inn', label: 'The Dry Berth', the: 'the Dry Berth', room: 'mark-east-inn', near: 'on the third terrace' },
    { id: 'baths', label: 'The Hot Baths', the: 'the hot baths', are: true, room: 'mark-east-baths', near: 'against the mountain' },
    { id: 'keep', label: 'The Hall of the Seven', the: 'the Hall of the Seven', room: 'mark-keep-hall', near: 'at the very top' },
    { id: 'cousins', label: 'The Cousins’ Hall', the: 'the Cousins’ Hall', room: 'mark-west-cousins', near: 'over the ravine' },
  ], inns: [{ place: 'inn', bed: 'mark-inn', room: 'mark-east-inn' }] });
addTown({ ...row, id: 'mark-port',
  holds: (x, z) => Math.hypot(x - PORT.x, z - PORT.z) < PORT.r + 30,
  places: [
    { id: 'ale', label: 'The Alehouse', the: 'the alehouse', room: 'mark-port-alehouse', near: 'by the water' },
    { id: 'hall', label: 'The Captains’ Hall', the: 'the captains’ hall', room: 'mark-port-hall', near: 'by the water' },
  ], inns: [] });
