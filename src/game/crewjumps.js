// The jump-ins of the crew (Session 3953; game/crew.js), as rows of the sea's (game/shipjumps.js): the three errands at Portclare, each where it begins; coming in with Finn on the
// quay; and the three of them aboard, by day under sail, at supper and asleep.
import { G } from './ctx.js';
import { setFlag } from './state.js';
import { Sail } from './sail.js';
import { tagSet } from './one-tag.js';
import { sit } from './sitters.js';
import { BERTHS } from '../world/gangway.js';
import { LF } from '../world/ship-below.js';

const B = BERTHS.portclare.ship;
export const CREW_START = { crewquay: B, crewin: [B[0] + 25.6, B[1] - 57.7, B[2] + Math.PI] /* a little outside the towers, heading in */, crewsea: { zone: 'sea', x: 2376, z: -4700, yaw: 1.267, v: 14, set: 2 }, crewhold: { zone: 'sea', x: 2376, z: -3420, yaw: -0.3, v: 14, set: 2 } };
const MADE = ['redmouth', 'portclare', 'aurenne'];
/* her afloat and yours, the village burned, and whoever is of the crew already */
const kit = (crew = [], more) => () => { tagSet({ fit: ['rudder', 'mast', 'sails'], name: 'Patience' }); setFlag('tag:launched'); sit('gervase:launched'); setFlag('burned'); for (const id of crew) { setFlag('crew:' + id); if (id === 'sera') { setFlag('crew:watch'); sit('sera:dawn'); } if (id === 'idir') setFlag('crew:soup'); } if (more) more(); };
const quay = (row, crew, more, o) => row('crewquay', MADE, { zone: 'coast', ashore: true, pitch: 0.1, kit: kit(crew, more), ...o });
/* standing in her, at a place of her own space, `turn` from her bow */
const below = (row, x, z, turn, o) => { const { yaw, v } = CREW_START.crewhold, c = Math.cos(yaw), s = Math.sin(yaw), Z = z - v * 1.5; return row('crewhold', MADE, { ashore: true, at: [x * c + Z * s, -x * s + Z * c, yaw + turn], y: LF + 0.02, pitch: 0.16, kit: kit(['gervase', 'sera', 'idir']),
  then() { const p = G.player, d = Sail.ship.deck; d.world(x, LF + 0.02, z, p.pos); p.yaw = d.yaw + turn; p.vel.set(0, 0, 0); p.deck = d; p.deckK = 1; p.grounded = true; if (p.anim) p.anim.started = false; if (p.cape && p.cape.reset) p.cape.reset(); G.cam.yaw = p.yaw; G.cam.init = false; }, ...o }); };

export const crewRows = (row) => ({
  'crew-gervase': quay(row, [], null, { name: 'Your crew: ask the carpenter', hour: 10, at: [445.4, 781.6, 1.2], y: 4, what: 'Portclare, the morning after your ship went into the water. Gervase, the old man who mended her, is on his bench outside the harbour office with nothing to do. He has never once been aboard a ship coming home', say: 'Talk to Gervase, on the bench.' }),
  'crew-round': row('crewquay', MADE, { zone: 'coast', name: 'Your crew: the carpenter’s round', hour: 10.2, kit: kit([], () => setFlag('crew:round', 1)), what: 'You are at the wheel of your ship at the quay in Portclare, with Gervase beside you. Four floats with red flags lie in the harbour. Steer round them in turn without touching anything, then bring her home and tie her up. A scrape sends you back to the first', say: 'Forward for sail. Round the four floats, and home.' }),
  'crew-watch': quay(row, [], null, { name: 'Your crew: Sera’s watch', hour: 21.7, at: [597.6, 763.2, -1.95], y: 3.6, what: 'The end of the quay at Portclare at night. Sera, the guard from the first village, has not slept since it burned. Offer to stand her watch, and stay by her until dawn. Three small things happen', say: 'Talk to Sera, and offer to take her watch.' }),
  'crew-soups': quay(row, [], null, { name: 'Your crew: the three soups', hour: 12.5, at: [591.2, 774.0, 0.67 + Math.PI], y: 3.6, what: 'The harbour wall at Portclare at midday. Idir, a cook from an island across the sea, has made his mother’s soup three times, and one of them is wrong. Hear what it should taste of, taste each pot, and tell him which is bad', say: 'Talk to Idir, at the fire.' }),
  'crew-finn': row('crewin', MADE, { zone: 'coast', name: 'Coming home: Finn on the quay', hour: 15, kit: kit(['gervase', 'sera', 'idir']), what: 'You are at the wheel, coming in to Portclare with your crew aboard. Finn, the boy from the first village, is on the end of the quay. Set one sail, take it in as you come up to the second tower, and let her come in to the quay. When she is tied up he shouts your name', say: 'Forward once. Take the sail in before the far tower.' }),
  'ship-crew': row('crewsea', MADE, { name: 'Your crew at sea', hour: 11.6, kit: kit(['gervase', 'sera', 'idir']), what: 'Your ship under full sail in the open sea with three of your crew aboard. Sera is in the bow and calls out what is ahead before you can see it. Gervase goes round with his hammer. Idir is at the stove in your cabin. Let go of the wheel and go and talk to them', say: 'Hold her as she goes, and listen for Sera.' }),
  'ship-supper': below(row, 0.62, -1.9, 0, { name: 'Your crew: supper', hour: 19.1, what: 'Seven in the evening at sea. You are below, in the bow of your ship, where the crew have their bunks. The table is laid and they are at it. One chair is yours. Sit down, listen, and say something', say: 'Your chair is this end of the table. Sit down.' }),
  'ship-bunks': below(row, 0.62, -1.9, 0, { name: 'Your crew asleep', hour: 23.4, what: 'Late at night at sea, below in the bow of your ship. Three of the four bunks have somebody asleep in them, each with their own things on the shelf. The fourth is made up and empty', say: 'Walk about quietly.' }),
});
