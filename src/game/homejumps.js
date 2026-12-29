// The jump-ins of what is under your ship's decks (Session 3861; world/ship-below.js), as rows of the sea's (game/shipjumps.js). Each opens with her under sail
// and you standing in her, so `at` is where she will have carried you in a second and a half, when the `links` suite looks.
import { G } from './ctx.js';
import { Sail } from './sail.js';
import { SHIP } from '../world/ship.js';
import { CF } from '../world/ship-below.js';
import { BERTHS } from '../world/gangway.js';
import { findDay } from '../render/weather.js';
import { onWay } from '../world/seachart.js';

/* in the middle of the crossing from Portclare to Aurenne, nearly five kilometres along it, with nothing near */
export const HALF = onWay('portclare', 'aurenne', 5000) /* (along the lane from here she has open water before her: a little earlier in it her bow is at the stacks) */;
/* there; by night the same, in a stiff wind */
export const HOME_START = {
  cabin: { zone: 'sea', ...HALF, v: 14, set: 2 }, cabinnight: { zone: 'sea', ...HALF, v: 14, set: 2, blow: 1 }, homewheel: { zone: 'sea', ...HALF, v: 14, set: 2 },
  quay: BERTHS.redmouth.ship, tie: [390, 445, 0.4],   /* (a hundred metres off the jetty, clear water before her) */
};
/* standing in her at a place of her own space, facing `turn` from her bow */
const stand = (kind, x, y, z, turn) => { const { yaw, v } = HOME_START[kind], c = Math.cos(yaw), s = Math.sin(yaw), Z = z - v * 1.5; return { ashore: true, at: [x * c + Z * s, -x * s + Z * c, yaw + turn], y: y + 0.02,
  then() { const p = G.player, d = Sail.ship.deck; d.world(x, y + 0.02, z, p.pos); p.yaw = d.yaw + turn; p.vel.set(0, 0, 0); p.deck = d; p.deckK = 1; p.grounded = true; if (p.anim) p.anim.started = false; if (p.cape && p.cape.reset) p.cape.reset(); G.cam.yaw = p.yaw; G.cam.init = false; } }; };
const Q = BERTHS.redmouth.wake;
export const homeRows = (row) => ({
  'ship-quay': row('quay', ['redmouth', 'portclare', 'aurenne'], { name: 'Your ship: waking at the quay', hour: 8.5, ashore: true, pitch: 0.1, at: [Q[0], Q[2], Q[3]], y: Q[1] + 0.02, what: 'You have crossed the sea by the chart and woken on the jetty at Redmouth, the fishing hamlet, with your ship tied up behind you. Walk up the plank to go aboard and down it to come back. To try another crossing, go in at the door under her wheel to your cabin, use the chart on the table, and pick Portclare', say: 'Your ship is behind you. Walk up the plank, and use the chart in the cabin.' }),
  'ship-tie': row('tie', ['redmouth', 'portclare', 'aurenne'], { name: 'Your ship: bring her in and tie her up', hour: 10.2, at: [390 + (SHIP.helm[2] + 0.74 - 10) * Math.sin(0.4), 445 + (SHIP.helm[2] + 0.74 - 10) * Math.cos(0.4), 0.4], then() { Sail.v = 7; Sail.set = 1; }, what: 'You are at the wheel under half sail, a hundred metres off the jetty at Redmouth, the fishing hamlet. Nobody steers but you. Bring her in beside the jetty, take in the sails with back, and let her slow. When she lies close along it, either side to, you are offered Tie up. She is drawn in a little and the plank goes out from where she lies. Forward casts off', say: 'Bring her in beside the jetty. Back takes in the sails.' }),
  'ship-cabin': row('cabin', ['redmouth', 'portclare', 'aurenne'], { name: 'Your ship: the captain’s cabin', hour: 15.4, ...stand('cabin', 0.75, CF, 12.75, -2.62), pitch: 0.08, what: 'Your ship is under full sail in the middle of the sea and you are below, in your own cabin, looking out of the stern windows at her wake. There is a bed to sleep in, and two chests that keep what you put in them wherever she goes. The chart on the table takes you to a harbour you have been to. The stair by the door goes on down', say: 'Your cabin. The door behind you goes up to the deck, the stair down.' }),
  'ship-cabin-night': row('cabinnight', ['redmouth', 'portclare', 'aurenne'], { name: 'Your ship: the cabin at night in a swell', hour: 22.6, day: () => findDay('clear', 22.6), ...stand('cabinnight', -1.15, CF, 12.2, 2.45), pitch: 0.1, what: 'The same cabin at night with a high sea running. The lamps swing, the stove is lit, and the waves go by behind the windows. Walk about, go down the stair, and sleep if you like', say: 'Night, and a high sea. Walk about her.' }),
  'ship-home': row('homewheel', ['redmouth', 'portclare', 'aurenne'], { name: 'Your ship: walk down into her', hour: 11, what: 'You are at the wheel of your ship under full sail. Let go of it, go down either stair to the deck, and in at the door under you. It opens by itself. Your cabin is straight ahead, and a stair inside goes down to the rooms below, with four bunks and a table in her bow', say: 'Let go of the wheel, go down to the deck, and in at the door.' }),
});
