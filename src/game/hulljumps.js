// The jump-ins of the ship's own health (Session 3973; world/hull.js), as rows of the sea's (game/shipjumps.js); where she lies and who raises her, Session 4059. The words are drafts.
import { G } from './ctx.js';
import { S, give, setFlag } from './state.js';
import { Sail } from './sail.js';
import { SMALL } from '../world/seachart.js';
import { HALF } from './homejumps.js';
import { LF } from '../world/ship-below.js';
import { SHIP } from '../world/ship.js';
import { BERTHS } from '../world/gangway.js';
import { YARDS } from '../world/hullyard.js';
import { HOME, shoal } from '../world/shoals.js';

const made = ['redmouth', 'portclare', 'aurenne'], K = SMALL.stacks, Y = 0.3, RIBS = shoal('ribs');
const WRECK = () => { const o = [980, -2188]; return [HOME.x - o[0], HOME.z - o[1], HOME.berth[2]]; };
/* a hundred and forty metres off the sea stacks, half under way, her head on the tallest of them; the middle of the crossing; and tied up at Redmouth */
export const HULL_START = { hullrock: { zone: 'sea', x: K.x + 140 * Math.sin(Y), z: K.z + 140 * Math.cos(Y), yaw: Y, v: 12, set: 2 }, hullhole: { zone: 'sea', ...HALF, yaw: -0.3, v: 9, set: 2 }, hullmend: BERTHS.redmouth.ship, hullraise: WRECK(),
  /* going down, a minute's sail from the bank with the ribs; and lying on it */
  hullsink: { zone: 'sea', x: RIBS.x - 180, z: RIBS.z - 450, yaw: -0.3, v: 0, set: 0 }, hullwreck: WRECK(),
  /* a bank out at sea, with nothing on it of yours (world/shoals.js) */
  seabank: { zone: 'sea', x: RIBS.x, z: RIBS.z, on: [0, 120], yaw: 0, v: 0, set: 0 } };
const hurt = (hp, holes) => () => { S.w.hull = { hp, holes: holes.map(([s, z]) => ({ s, z, k: 0 })) }; };
const W = YARDS.redmouth, TRADE = [['wine', 4], ['glazed_tile', 3]];
/* with all three of the crew, and goods to trade */
const lost = (more) => () => { hurt(0, [[1, 3.8], [-1, -6.95], [1, -3]])(); setFlag('tag:launched'); setFlag('burned'); for (const id of ['gervase', 'sera', 'idir']) setFlag('crew:' + id); setFlag('crew:watch'); setFlag('crew:soup'); S.c.gold = 180; more(); };
const wrecked = () => lost(() => { S.w.wreck = { at: 'port', quay: 'portclare', home: true }; S.w.sunk = { port: TRADE.map((q) => [...q]) }; })();
/* and the errand of it, begun as the boat would have begun it */
const begun = () => { G.emit('ashore'); if (G.Diving) G.Diving.sync(); };
/* on her deck, at a place of her own space */
const deck = (x, y, z, turn) => () => { const p = G.player, d = Sail.ship.deck; d.world(x, y, z, p.pos); p.yaw = G.cam.yaw = d.yaw + turn; p.vel.set(0, 0, 0); p.deck = d; p.deckK = 1; p.grounded = true; G.cam.init = false; };
const spot = (kind, x, z, turn) => { const k = HULL_START[kind], q = Array.isArray(k) ? { on: k, yaw: k[2] } : k, [a, b] = q.on || [0, 0], c = Math.cos(q.yaw), s = Math.sin(q.yaw); return [a + x * c + z * s, b - x * s + z * c, q.yaw + turn]; };
export const hullRows = (row) => ({
  'ship-hull-rock': row('hullrock', made, { name: 'Your ship can be hurt: the rocks', hour: 14.2, kit: hurt(100, []), what: 'You are at the wheel under full sail, ten seconds from a group of sea rocks, and your ship now has a health bar, over the line that says her sails. Hit a rock, fast or slow, and see what it takes off her. A hard knock breaks a hole in her side. She then leans, slows and answers the wheel late until the hole is boarded up below. Or steer round them', say: 'Rocks ahead. Hit one, or steer round.' }),
  'ship-hull-hole': row('hullhole', made, { name: 'Your ship can be hurt: patch the hole', hour: 13, kit: hurt(44, [[1, 3.8], [-1, -6.95]]), ashore: true, pitch: 0.12, ...(() => { const { yaw, v } = HULL_START.hullhole, c = Math.cos(yaw), s = Math.sin(yaw), x = 0.4, z = 2.9 - v * 1.5; return { at: [x * c + z * s, -x * s + z * c, yaw - 2.1], y: LF + 0.02 }; })(),
    then() { const p = G.player, d = Sail.ship.deck; d.world(0.4, LF + 0.02, 2.9, p.pos); p.yaw = G.cam.yaw = d.yaw - 2.1; p.vel.set(0, 0, 0); p.deck = d; p.deckK = 1; p.grounded = true; G.cam.init = false; }, what: 'You are below in your own ship at sea, and water is coming in at two holes. One is beside you by the foot of the stair. The other is at the far end of the rooms, in the bow. Stand at one and use it: you nail three boards over it, about six seconds. Move away and what is nailed stays. With both shut, the pumps bring her back to half', say: 'Two holes. Nail boards over them.' }),
  'ship-hull-mend': row('hullmend', made, { name: 'Your ship can be hurt: the shipwright', hour: 9.5, kit: () => { hurt(38, [[-1, 2.2]])(); S.c.gold = 120; }, ashore: true, pitch: 0.08, at: [W.x + 2.4, W.z + 2.2, 1.15], y: 1.37, what: 'Your ship lies tied up at Redmouth, the fishing hamlet, badly hurt. The shipwright stands on the jetty in front of you. Use them to have her made whole for gold: the worse she is, the more it costs. With too little gold, they mend as much as you can pay for', say: 'The shipwright is before you.' }),
  'ship-hull-sink': row('hullsink', made, { name: 'Your ship sinks', hour: 15, ashore: true, pitch: 0.12, at: spot('hullsink', -0.6, 1.5, -1.2), y: SHIP.waist + 0.02, kit: lost(() => { S.w.hull.going = 60; for (const [id, n] of TRADE) give(id, n, true); }), then: deck(-0.6, SHIP.waist + 0.02, 1.5, -1.2),
    what: 'You are on the deck of your own ship in the middle of the sea, and she is going down. You have a minute. Your crew are in her boat on the right side, calling to you. Go to that side and use the boat to leave with them, jump into the sea, or stay on her and see where she goes. She never goes down in deep water: the sea carries her to the shallows off Portclare, the harbour town', say: 'She is sinking. The boat is on her right side.' }),
  'ship-hull-wreck': row('hullwreck', made, { name: 'Your ship lies wrecked', zone: 'coast', hour: 13, ashore: true, pitch: 0.12, at: spot('hullwreck', 1.5, 7.2, -0.4), y: SHIP.quarter - 2.6, kit: wrecked, then: () => { begun(); G.hull.sink.ferry = 'wreck'; deck(1.5, SHIP.quarter + 0.05, 7.2, -0.4)(); },
    what: 'Your ship has sunk and lies in the shallows off Portclare, the harbour town, with her stern out of the water, and you stand on it. The goods you were trading lie in casks on the sand off her right side. Swim out over them, dive with C, and use them to take them back. The boatman beside her rows you to the quay', say: 'Your goods lie on the sand off her right side.' }),
  'ship-hull-quay': row('hullraise', made, { name: 'Your ship lies wrecked: put ashore', zone: 'coast', hour: 16, ashore: true, pitch: 0.02, at: [599.4, 760.6, -1.7], y: 3.52, kit: wrecked, then: begun,
    what: 'Your ship has sunk, and her boat has just landed you at Portclare, the harbour town. You have a new quest to raise her. The boatman in front of you will row you out to get your goods off her, and the first trip is free. Or follow the quest’s mark along the quay to the harbour master. She comes into sight on the way, leaning over in the shallows outside the harbour mouth', say: 'Be rowed out to her, or go to the harbour master.' }),
  'ship-hull-raise': row('hullraise', made, { name: 'Your ship lies wrecked: have her raised', zone: 'coast', hour: 16, kit: wrecked, ashore: true, pitch: 0.04, at: [447.5, 776.6, -1.2], y: 2.75, then: begun,
    what: 'Your ship has sunk, and you are outside the harbour office in Portclare. She lies ahead of you, leaning over in the shallows outside the harbour mouth. Turn round: the door with the painted board is behind you. Go in and talk to Renaud, the harbour master. Have her raised now, and his divers keep a third of the goods that were in her. Or get the goods yourself first. In the morning she is tied up at the quay, whole', say: 'She lies out there. The harbour master is behind you.' }),
  'sea-bank': row('seabank', made, { name: 'A sandbank out at sea', hour: 13, ashore: true, pitch: 0.12, at: spot('seabank', 0, 1.5, 0), y: SHIP.waist + 0.02, kit: () => setFlag('banks'), then: deck(0, SHIP.waist + 0.02, 1.5, 0), what: 'A sandbank in the middle of the open sea, with the ribs of an old ship standing in it, seen from the deck of your own. There are seven of these, and they are in no ordinary game: your ship is no longer carried to one when she sinks. Swim over and walk on it', say: 'A sandbank ahead. Swim over to it.' }),
});
