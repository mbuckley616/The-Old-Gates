/* The Mark, piece 12: the shore (Session 4014). What a piece is and what its row may hold: the head of world/mark-parts.js. Its ground: x 850 to 1016, z -430 to -230; and x -160 to 390, z 700 to 1016.
     mark-shore-plan.js    every number of it
     mark-shore-whirl.js   the whirl off the east cliff: its water, its rule, what turns in it
     mark-shore-rock.js    the rock in its middle and the way up it; the landing under the cliff and the path from that to the moor
     mark-shore-hall.js    the whale's hall
     mark-shore-sands.js   what lies on the black sands; and the four people of all of it */
import { G } from '../game/ctx.js';
import { S, setFlag } from '../game/state.js';
import { START } from '../game/sail.js';
import { SHIP } from './ship.js';
import { mapMark } from './mapmarks.js';
import { buildWhirl, spray, tickWhirl } from './mark-shore-whirl.js';
import { buildLanding, buildRock } from './mark-shore-rock.js';
import { buildHall, hallBed } from './mark-shore-hall.js';
import { buildSands, people, PILLARS, RINGS, WRECK } from './mark-shore-sands.js';
import { inland } from './mark-plan.js';
import { BOX, cut, HALL, PATH, ROCK, SHELF, WHIRL } from './mark-shore-plan.js';

mapMark('mark', 'The whale’s hall', HALL.x, HALL.z, 'house', { side: 'n', at: 'at the whale’s hall', near: 40 });
mapMark('mark', 'The whirl', WHIRL.x, WHIRL.z, 'water', { side: 'e', small: true, at: 'by the whirl', near: 120 });
/* your ship, east of the whirl's far side and making for it from the south, for the link */
START.markwhirl = { zone: 'mark', on: [966, -140], yaw: 0.05, set: 1, v: 7 };
const aboard = (lx, lz) => { const { on: [X, Z], yaw } = START.markwhirl, c = Math.cos(yaw), s = Math.sin(yaw); return [X + lx * c + lz * s, Z - lx * s + lz * c, yaw]; };
const skater = () => { const c = S.c; if (!c.moves.includes('uisce:sprint')) c.moves.push('uisce:sprint'); c.moveOn = { ...(c.moveOn || {}), sprint: 'uisce' }; };

export const SHORE = {
  id: 'shore', order: 12, replaces: ['whale'],
  land: [{ box: BOX, y: cut }],
  clear: [{ x: SHELF.x, z: SHELF.z, r: 18 }, ...PATH.map(([x, z]) => ({ x, z, r: 9 })), { x: HALL.x, z: HALL.z, r: 30 }, ...RINGS.map((q) => ({ x: q.x, z: q.z, r: q.l + 3 })), { x: WRECK.x, z: WRECK.z, r: 17 }, { x: PILLARS.x, z: PILLARS.z, r: 13 }],
  beds: [{ id: 'mark-whale', region: 'mark', name: 'The Whale’s Hall', cost: 0, room: hallBed }],
  paint(T) {
    /* the black sand: from the water's edge up past the hall and the ships in stone, its upper edge let wander, and tongues of snow left in it */
    { const Q = []; for (let i = 0; i <= 58; i++) { const x = -170 + i * 10; let z = 780; while (z < 930 && inland(x, z) > 72) z += 2; Q.push([x, z + 9 * Math.sin(i * 0.47) + 6 * Math.sin(i * 1.13 + 2)]); } Q.push([410, 940], [-170, 940]); T.fill(Q, '#a80000', 4); }
    T.fill(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2, r = SHELF.r + 3 + 1.5 * Math.sin(i * 1.9); return [SHELF.x + Math.cos(a) * r, SHELF.z + Math.sin(a) * r]; }), '#b00000', 2); T.stroke(PATH.map(([x, z]) => ({ x, z })), 6, '#b00000', 0.8); },
  names: [[WHIRL.x, WHIRL.z, 75, 'The Whirl'], [SHELF.x, SHELF.z, 16, 'The Picker’s Landing'], [HALL.x, HALL.z, 32, 'The Whale’s Hall'], [120, 830, 60, 'The Ships in Stone'], [120, 850, 260, 'The Black Sands']],
  life: () => ({ flocks: [{ x: ROCK.x, z: ROCK.z, y: 44, r: 40, n: 12, kind: 1 }, { x: 40, z: 880, y: 16, r: 60, n: 9, kind: 1 }] }),
  lifts: [{ id: 'mark-shore-whirl', zone: 'mark', region: 'mark', x: 905, z: -330, r: 14, tall: 110, floor: 0 }],
  *build(g, zone) {
    buildWhirl(g, zone); yield; const a = yield* buildRock(g, zone); yield; const b = yield* buildLanding(g, zone);
    yield; const c = yield* buildHall(g, zone); yield; const d = yield* buildSands(g, zone); yield; people(b);
    return { chests: [...a.chests, ...c.chests, ...d.chests], fires: [...b.fires, ...c.fires], lamps: c.lamps, spots: c.spots, smokes: [...b.smokes, ...c.smokes, ...spray()] };
  },
  tick(dt, p) { tickWhirl(dt, p); },
  views: [{ jump: 'mark-whirl', name: 'The Mark: the whirl from the cliff path' }, { jump: 'mark-whale', name: 'The Mark: the whale’s hall' }],
  jumps: (kit) => ({
    'mark-whirl': { name: 'The Mark: the whirl', what: 'on a path cut in the face of a sea cliff, over a place where the sea goes down round a rock like water down a drain. The path leads down to a landing with a fire. Swim out to it if you like: it takes you round and it takes you in, and the way out is to go round with it. The sea there also kills by cold in half a minute', hour: 10.4, zone: 'mark', say: 'The path goes down to the water on your left.', at: kit.facing(876.4, -344, 930, -330), y: 32.4, pitch: 0.32, setup() { kit.seasoned(); } },
    'mark-whirl-ship': { name: 'The Mark: the whirl, by ship', what: 'at the wheel of your ship, under half sail, with the whirl ahead. Six casks and a broken ship are turning in it. Go round in it the way the water goes and steer outward to leave. If she meets the rock she is holed and thrown out again', hour: 10.8, zone: 'mark', say: 'Go in on its right-hand side and turn with it.', at: aboard(0, SHIP.helm[2] + 0.74 - 9), y: SHIP.quarter + 0.02, setup() { kit.seasoned(); setFlag('hull'); setFlag('ship', 'markwhirl'); }, open() { G.sail.sync(); G.sail.take(); G.cam.yaw = G.player.yaw; G.cam.pitch = 0.12; } },
    'mark-whirl-rock': { name: 'The Mark: the rock in the whirl', what: 'on the landing below the cliff, with the skates that water gives. Skate out into the whirl and down to the foot of the rock, where a landing is bare that no sea ever leaves bare. A way goes up the rock from it. Rising air stands between the rock and the cliff, for the way home', hour: 11, zone: 'mark', say: 'Hold sprint and skate. Go round with the water and let it take you in.', at: kit.facing(861, -406, 905, -370), setup() { kit.glider(200); skater(); S.c.glide = true; } },
    'mark-whale': { name: 'The Mark: the whale’s hall', what: 'on a black beach under snow, before a feasting hall made of the ribs of a whale. Its door is her jaws. Go in: there is a long fire, a bed, and seven carved boards on the right-hand wall that tell how she came there', hour: 15.6, zone: 'mark', say: 'Go in between the jaws. The bed is at the far end.', at: kit.facing(9, 846, -12, 844.5), setup() { kit.seasoned(); } },
    'mark-sands': { name: 'The Mark: the black sands', what: 'on the same beach, among rings of standing stones in the shape of ships, one for each that never came home. East along the water a long ship lies half in the sand with her strongbox aboard. West, past the hall, black columns can be climbed', hour: 9.6, zone: 'mark', say: 'The ship in the sand is to the east, along the water.', at: kit.facing(136, 824, 118, 850), setup() { kit.seasoned(); } },
  }),
};
