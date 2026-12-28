// The jump-ins of the ship's own health (Session 3973; world/hull.js), as rows of the sea's (game/shipjumps.js): they alone set the world's flag `hull`. The words are drafts.
import { G } from './ctx.js';
import { S, setFlag } from './state.js';
import { Sail } from './sail.js';
import { SMALL } from '../world/seachart.js';
import { LF } from '../world/ship-below.js';
import { BERTHS } from '../world/gangway.js';
import { YARDS } from '../world/hullyard.js';

const made = ['redmouth', 'portclare', 'aurenne'], K = SMALL.stacks, Y = 0.3;
/* a hundred and forty metres off the sea stacks, half under way, her head on the tallest of them; the middle of the crossing; and tied up at Redmouth */
export const HULL_START = { hullrock: { zone: 'sea', x: K.x + 140 * Math.sin(Y), z: K.z + 140 * Math.cos(Y), yaw: Y, v: 12, set: 2 }, hullhole: { zone: 'sea', x: 2376, z: -3420, yaw: -0.3, v: 9, set: 2 }, hullmend: BERTHS.redmouth.ship };
const hurt = (hp, holes) => () => { setFlag('hull'); S.w.hull = { hp, holes: holes.map(([s, z]) => ({ s, z, k: 0 })) }; };
const W = YARDS.redmouth;
export const hullRows = (row) => ({
  'ship-hull-rock': row('hullrock', made, { name: 'Your ship can be hurt: the rocks', hour: 14.2, kit: hurt(100, []), what: 'You are at the wheel under full sail, ten seconds from a group of sea rocks, and your ship now has a health bar, over the line that says her sails. Hit a rock, fast or slow, and see what it takes off her. A hard knock breaks a hole in her side. She then leans, slows and answers the wheel late until the hole is boarded up below. Or steer round them', say: 'Rocks ahead. Hit one, or steer round.' }),
  'ship-hull-hole': row('hullhole', made, { name: 'Your ship can be hurt: patch the hole', hour: 13, kit: hurt(44, [[1, 3.8], [-1, -6.95]]), ashore: true, pitch: 0.12, ...(() => { const { yaw, v } = HULL_START.hullhole, c = Math.cos(yaw), s = Math.sin(yaw), x = 0.4, z = 2.9 - v * 1.5; return { at: [x * c + z * s, -x * s + z * c, yaw - 2.1], y: LF + 0.02 }; })(),
    then() { const p = G.player, d = Sail.ship.deck; d.world(0.4, LF + 0.02, 2.9, p.pos); p.yaw = G.cam.yaw = d.yaw - 2.1; p.vel.set(0, 0, 0); p.deck = d; p.deckK = 1; p.grounded = true; G.cam.init = false; }, what: 'You are below in your own ship at sea, and water is coming in at two holes. One is beside you by the foot of the stair. The other is at the far end of the rooms, in the bow. Stand at one and use it: you nail three boards over it, about six seconds. Move away and what is nailed stays. With both shut, the pumps bring her back to half', say: 'Two holes. Nail boards over them.' }),
  'ship-hull-mend': row('hullmend', made, { name: 'Your ship can be hurt: the shipwright', hour: 9.5, kit: () => { hurt(38, [[-1, 2.2]])(); S.c.gold = 120; }, ashore: true, pitch: 0.08, at: [W.x + 2.4, W.z + 2.2, 1.15], y: 1.37, what: 'Your ship lies tied up at Redmouth, the fishing hamlet, badly hurt. The shipwright stands on the jetty in front of you. Use them to have her made whole for gold: the worse she is, the more it costs. With too little gold, they mend as much as you can pay for', say: 'The shipwright is before you.' }),
});
