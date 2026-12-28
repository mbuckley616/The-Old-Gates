/* The Gilded Coast, piece 11: the lip, the scarp road, its gatehouse and the falls.
   Session 3702. The road and the gatehouse are in coast-scarp-road.js, the water and the room in coast-scarp-falls.js. What a piece is and what its row may hold: the head of world/coast-parts.js,
   and docs/regions/gilded-coast-pieces.md.
   Its ground (x; z): -720 to -330; -640 to 20.
   The shoulder south of the gatehouse (`SHOULDER`, coast-plan.js) stays bare: it is where the country is first seen */
import * as P from './coast-plan.js';
import { buildRoad, buildGate } from './coast-scarp-road.js';
import { buildFalls, buildRoom, roomHoles } from './coast-scarp-falls.js';
import { iceHoles } from './coast-scarp-ice.js';
import { buildIce, tickIce, iceFoes, iceJumps } from './coast-scarp-ice-run.js';   /* the ice behind the falls, and what holds it (Session 3811) */

/* the turf where everyone who comes this way walks out to look: a track off the road, and the edge itself worn thin */
const EDGE = P.PLAN.lip;
function paint(T) {
  T.stroke(T.pts([[-714, -338], [-696, -342], [-672, -346], [EDGE.x - 2, EDGE.z]]), 3.4, '#b00000', 1.8);
  { const W = []; for (let z = P.LEDGE.from[1]; z <= P.LEDGE.to[1]; z += 8) W.push([P.ledgeAt(z)[0], z]); W.push([-572, -76], [-573, -50]); T.stroke(T.pts(W), 2.2, '#600000', 0.8); }   /* the path to the falls */
  for (const [x, z, r, c] of [[-3, 0, 7, '#820000'], [-2, 9, 5, '#5c0000'], [-3, -10, 5, '#5c0000'], [-1, 17, 3, '#600000']]) T.disc(EDGE.x + x, EDGE.z + z, r, c, 2.5);
}

const NOTE = { stone: 0xb3a684, cap: 0x9a8d6d };
export const SCARP = { id: 'scarp', order: 11, replaces: ['gatehouse', 'falls'], paint, holes: [...roomHoles(), ...iceHoles()], foes: iceFoes, tick: tickIce,
  *build(g, zone) { yield* buildRoad(g, zone); yield; const gate = buildGate(g, zone); yield; const smokes = buildFalls(g); yield; const room = buildRoom(g, zone); yield; yield* buildIce(g, zone); return { ...room, smokes, lamps: gate.lamps, lit: gate.lit }; },
  clear: [{ x: P.PLAN.gate.x, z: P.PLAN.gate.z, r: 16 }, { x: P.FALLS.x + 16, z: P.FALLS.z, r: 40 }],
  shrines: [{ id: 'coast:shrine:down', name: 'The Wayshrine on the High Down', x: -662, z: -412, to: [-1, 0.2], ...NOTE, lichen: 0.35, lean: [0.02, 0], turn: 0.2, ribbon: 0x3f6f8a, gift: 'candles' }],
  names: [[P.FALLS.bowl.x, P.FALLS.z, 34, 'The Falls Ledge']],
  views: [{ jump: 'coast-scarp-road', name: 'The scarp road' }],
  jumps: (kit) => ({
    'coast-scarp-road': { name: 'The Gilded Coast: the road down the cliff', what: 'at the gatehouse at the top of the cliff road, late in the afternoon. The road goes down the cliff in five legs, walled on the side you can fall from', hour: 16.3, zone: 'coast', say: 'Follow the road down the cliff.', at: kit.facing(-703, -396, -664, -456), setup() { kit.glider(200); } },
    'coast-falls': { name: 'The Gilded Coast: behind the falls', what: 'on the ledge half way down the great falls, by day. There is a room cut in the rock behind the water, with a chest in it', hour: 11, zone: 'coast', say: 'Go in behind the water.', at: kit.facing(-563, -90, -579, -74), setup() { kit.glider(200); } },
    ...iceJumps(kit),
  }) };
