// The jump-ins of what is under your ship's decks (Session 3861; world/ship-below.js), as rows of the sea's (game/shipjumps.js). Each opens with her under sail
// and you standing in her, so `at` is where she will have carried you in a second and a half, when the `links` suite looks.
import { G } from './ctx.js';
import { Sail } from './sail.js';
import { SHIP } from '../world/ship.js';
import { CF } from '../world/ship-below.js';
import { findDay } from '../render/weather.js';

/* in the middle of the crossing; by night the same, in a stiff wind */
export const HOME_START = {
  cabin: { zone: 'sea', x: 2376, z: -3420, yaw: -0.3, v: 14, set: 2 }, cabinnight: { zone: 'sea', x: 2374, z: -3300, yaw: -0.3, v: 14, set: 2, blow: 1 }, homewheel: { zone: 'sea', x: 2376, z: -3420, yaw: -0.02, v: 14, set: 2 },
};
/* standing in her at a place of her own space, facing `turn` from her bow */
const stand = (kind, x, y, z, turn) => { const { yaw, v } = HOME_START[kind], c = Math.cos(yaw), s = Math.sin(yaw), Z = z - v * 1.5; return { ashore: true, at: [x * c + Z * s, -x * s + Z * c, yaw + turn], y: y + 0.02,
  then() { const p = G.player, d = Sail.ship.deck; d.world(x, y + 0.02, z, p.pos); p.yaw = d.yaw + turn; p.vel.set(0, 0, 0); p.deck = d; p.deckK = 1; p.grounded = true; if (p.anim) p.anim.started = false; if (p.cape && p.cape.reset) p.cape.reset(); G.cam.yaw = p.yaw; G.cam.init = false; } }; };
export const homeRows = (row) => ({
  'ship-cabin': row('cabin', ['redmouth', 'portclare', 'aurenne'], { name: 'Your ship: the captain’s cabin', hour: 15.4, ...stand('cabin', 0.15, CF, 9.55, Math.PI), pitch: 0.12, what: 'Your ship is under full sail in the middle of the sea and you are below, in your own cabin, looking out of the stern windows at her wake. There is a bed to sleep in, and two chests that keep what you put in them wherever she goes. The chart on the table takes you to a harbour you have been to. The stair by the door goes on down', say: 'Your cabin. The door behind you goes up to the deck, the stair down.' }),
  'ship-cabin-night': row('cabinnight', ['redmouth', 'portclare', 'aurenne'], { name: 'Your ship: the cabin at night in a swell', hour: 22.6, day: () => findDay('clear', 22.6), ...stand('cabinnight', 0.15, CF, 9.55, Math.PI), pitch: 0.12, what: 'The same cabin at night with a high sea running. The lamps swing, the stove is lit, and the waves go by behind the windows. Walk about, go down the stair, and sleep if you like', say: 'Night, and a high sea. Walk about her.' }),
  'ship-home': row('homewheel', ['redmouth', 'portclare', 'aurenne'], { name: 'Your ship: walk down into her', hour: 11, what: 'You are at the wheel of your ship under full sail. Let go of it, go down either stair to the deck, and in at the door under you. It opens by itself. Your cabin is straight ahead, and a stair inside goes down to the rooms below and the empty hold in her bow', say: 'Let go of the wheel, go down to the deck, and in at the door.' }),
});
