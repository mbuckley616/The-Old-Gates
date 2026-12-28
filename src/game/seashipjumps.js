// The jump-ins of the other ships on the open sea (Session 3862; world/seaships.js), handed to game/shipjumps.js as rows. The words are drafts.
import { G } from './ctx.js';

const made = ['redmouth', 'portclare', 'aurenne'], DOWN = Math.atan2(-0.8, -0.6);   /* (straight before the wind) */
/* open water with nothing in it for a kilometre and more: south of the way to Aurenne; and east of the vale's mist, on the Crown's round */
export const SHIPS_START = {
  trader: { zone: 'sea', x: 1750, z: -6200, yaw: 0.05, v: 14, set: 2, blow: 0.3 }, patrol: { zone: 'sea', x: 2640, z: -1500, yaw: 0.1, v: 14, set: 2, blow: 0.3 }, traderdark: { zone: 'sea', x: 1750, z: -6200, yaw: 0.05, v: 14, set: 2, blow: 0.3 },
  peoples: { zone: 'sea', x: 1750, z: -6200, yaw: 0.05, v: 0, set: 0, blow: 0.3 },
  /* she is behind and to the left, and the wind blows from the left bow to the right quarter: round to the left, toward it, she cannot follow */
  raider: { zone: 'sea', x: 3500, z: -2900, yaw: DOWN, v: 15, set: 2, blow: 0.3 },
};
/* from the left as one looks out to the right: how far ahead each lies */
const FIVE = [['raider', 'mark', 84], ['raider', 'gate', 42], ['patrol', 'crown', 0], ['trader', 'gate', -42], ['trader', 'aurenne', -82]];
export const shipRows = (row) => ({
  'sea-trader': row('trader', made, { name: 'Other ships: a trader comes by', hour: 10.6, then() { G.seaships.put('trader', -150, 560, { yaw: Math.PI, v: 8, way: 'south' }); }, what: 'Your ship under full sail on the open sea, and a merchant ship coming the other way: broad, with one great tawny sail. She passes on your left in about twenty seconds. Watch her rail as she goes by. Let go of the wheel to see her better: your ship holds her course', say: 'Hold her as she goes, and watch the ship on your left.' }),
  'sea-trader-night': row('traderdark', made, { name: 'Other ships: a trader by night', hour: 22.6, then() { G.seaships.put('trader', -150, 560, { yaw: Math.PI, v: 8, way: 'south' }); }, what: 'The same meeting in the dark. Her lamps are seen first, then her sail, then her people', say: 'Lamps ahead, on your left.' }),
  'sea-peoples': row('peoples', made, { name: 'Other ships: whose they are', hour: 10.6, look: -Math.PI / 2, pitch: 0.12, then() { FIVE.forEach(([kind, people, ahead], i) => G.seaships.put(kind, 105, ahead, { yaw: 0, v: 0, way: kind === 'patrol' ? 'beat' : 'south', state: 'show', people, with: i > 0 })); }, what: 'Five ships lie side by side off your right hand, all their sails set, so that you can see whose is whose. From the left: the Mark’s raider and the Gatelands’ raider, the Crown’s warship, and the Gatelands’ and Aurenne’s traders. Take the wheel and sail along them, or go close', say: 'Two raiders, a warship, two traders. Sail along them.' }),
  'sea-patrol': row('patrol', made, { name: 'Other ships: the Crown’s patrol', hour: 15.2, look: -1.1, pitch: 0.12, then() { G.seaships.put('patrol', 150, -40, { yaw: 0.25, v: 14, way: 'beat', state: 'come' }); }, what: 'Your ship under full sail, and a warship under red sails turning in on your right. She comes alongside, runs beside you for a minute while her people look you over, and goes. Turn or slow down and she keeps up with you', say: 'She is on your right. Sail on.' }),
  'sea-raider': row('raider', made, { name: 'Other ships: a raider behind you', hour: 16.4, look: Math.PI * 0.86, pitch: 0.14, then() { G.seaships.put('raider', -70, -210, { yaw: 0, v: 16, way: 'prowl0', state: 'hunt' }); }, what: 'A low black ship with one black sail is close behind you, with the wind at both your backs. Straight on she is a little faster than you, and will be alongside in a minute and a half. She is much slower with the wind on her side: turn, and hold it, and she gives up. Let her catch you once as well, to see what happens. Nothing is fought', say: 'She is behind you. Turn across the wind to lose her.' }),
});
