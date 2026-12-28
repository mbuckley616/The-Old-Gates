/* The Gilded Coast, piece 2: the palace that is the bridge, outside, with the public road through it (Session 3704). What a
   piece is and what its row may hold: the head of world/coast-parts.js, and docs/regions/gilded-coast-pieces.md.
   Its ground (x; z): 400 to 460; -355 to 30. 380 m on nine arches over the river's mouth.

   ITS FILES. coast-palace-draw.js: what it is drawn with. -bridge.js: arches, piers, ledges, the door at the water.
   -wings.js: the vaulted street and what is over it. -heart.js: the court, its towers, the way up, the lantern.
   -ends.js: the two gates.
   ITS HEIGHTS. The road is at 36, and rises to 44 over the last 48 m on each side of the middle, so that a ship 40 m to
   the masthead passes under the great arch (41.5 clear); the court is at 44. The roof walks are at 64, the lantern's floor
   at 110, its point at 132.
   THE WAY THROUGH, from the Great Court: the gate, a small yard, the vaulted street with the river on one hand and the sea
   on the other, the pavilion's crossing with a balcony each way, the street climbing, the open court; and down again.
   THE DOORS TO ROOMS (piece 18), every one of them shut now, in the region's own x and z, with the way each faces:
     the public gallery   (437, -178) y 44, the court's north-east corner, looks west into the court
     the great hall       (437, -152) y 44.9, up five steps at the court's south-east corner, looks west into the court
     a guardroom          (422 and 438, -334.5) y 36, the north gate's yard, one each side of it; either will do
     the kitchens         (437, -61.7) y 36, the south pavilion's crossing, looks west over the road
     the private wing     (437, -268.3) and (423, -80.3) y 36, one in each pavilion's crossing, and (411, -149.5) y 44,
                          under the court's west arches: shells, shut for good
     the door at the water (430, -145) y 1.1, in the south centre pier, looks north under the great arch: a hiding place
     the south gate's yard has two more, for whoever wants them: (422 and 438, 4.5) */
import { Pal, OX, OZ } from './coast-palace-draw.js';
import { great, run, turrets, buttress, pier2 } from './coast-palace-bridge.js';
import { gallery, outer, pavilion } from './coast-palace-wings.js';
import { plant } from './coast-trees.js';
import { heart, LANTERN } from './coast-palace-heart.js';
import { gate } from './coast-palace-ends.js';
import { nearFar } from './ironhaven-outside-kit.js';
import { shelter } from './shelter.js';

/* the lengths it is made in: each a near shape and a far one of its own. [id, the middle of it, how near is near, draw] */
const PARTS = [
  ['heart', [0, 50, 0], 150, function* (B) { great(B); yield; yield* heart(B); }],
  ...[-1, 1].flatMap((s) => { const k = s < 0 ? 'n' : 's'; return [
    ['gallery-' + k, [0, 45, s * 54], 130, function* (B) { run(B, s, 27.5, 94, 0, 2, [1]); yield; gallery(B, s); yield; buttress(B, s, 60); turrets(B, s, 63.17, 2.2, 54, 69, { only: [-1], corbel: 6, cone: s < 0 ? 9 : 11, rings: [63.4], wins: [[56, 4, 1], [65.6, 2, 0.9]] }); }],
    ['pavilion-' + k, [0, 45, s * 94], 125, function* (B) { pier2(B, s); yield; pavilion(B, s); }],
    ['outer-' + k, [0, 45, s * 129], 125, function* (B) { run(B, s, 94, 152, 2, 4, [3]); yield; outer(B, s); yield; turrets(B, s, 125, 1.9, 13, s < 0 ? 54 : 66, s < 0 ? { rings: [53.4] } : { rings: [63.4], cone: 9 }); }],
    ['gate-' + k, [0, 45, s * 171], 130, (B) => gate(B, s)],
  ]; }),
];

function* build(g, zone) {
  const lit = [];
  for (const [id, c, dist, draw] of PARTS) {
    const near = new Pal(true, zone), far = new Pal(false, null); yield; for (const B of [near, far]) { const w = draw(B); if (w && w.next) yield* w; yield; } lit.push(...near.lit);
    const fine = near.mesh('coast:palace:' + id + ':near'); yield; nearFar(g, 'coast:palace:' + id, [OX + c[0], c[1], OZ + c[2]], fine, far.mesh('coast:palace:' + id + ':far'), dist);
  }
  yield; plant(g, 'palace'); yield;
  /* where the rain does not fall */
  const roof = (id, x0, x1, z0, z1, top, floor, open = true) => shelter({ id: 'coast:palace:' + id, zone: 'coast', kind: 'stone', x: OX + (x0 + x1) / 2, z: OZ + (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, top, floor, open });
  for (const s of [-1, 1]) { const k = s < 0 ? 'n' : 's', z = (a, b) => (s < 0 ? [-b, -a] : [a, b]); roof('street-' + k, -17, 17, ...z(17, 163), 53, 34); roof('gate-' + k, -8, 8, ...z(176, 190), 47, 34); }
  roof('porch', -24, -14, -15.5, 15.5, 58, 42); roof('foot', 7, 24, -9, 9, 58, 42); roof('stair', -24, -14, -27.5, -15.5, 70, 42, false); roof('lantern', 7, 24, -9, 9, 118, 63.5);
  return { lit, chests: [{ id: 'coast:palace:lantern', x: OX + LANTERN.x + 5.9, z: OZ + 5.9, y: LANTERN.y, yaw: Math.PI / 4, reach: 3 }] };
}

export const PALACE = {
  id: 'palace', order: 2, replaces: ['palace'], build,
  clear: [{ box: [398, 462, -358, 30] }],
  views: [{ jump: 'coast-palace-street', name: 'In the palace’s vaulted street' }, { jump: 'coast-palace-court', name: 'In the palace’s open court' }],
  jumps: (kit) => ({
    'coast-palace-street': { name: 'The Gilded Coast: the palace’s street', what: 'inside the palace that is also the city’s bridge, on the public road that runs through it, late in the afternoon. The river is on one side and the sea on the other. Walk on to the open court in the middle, and out at the far end', hour: 16.4, zone: 'coast', say: 'Follow the road through the palace.', at: kit.facing(430, -309, 430, -250), y: 36, setup() { kit.glider(200); } },
    'coast-palace-court': { name: 'The Gilded Coast: the palace’s court', what: 'in the open court in the middle of the palace, under the tower with the gold dome. There is a way up to the roofs and to the top of the tower on foot, for whoever finds it', hour: 15.6, zone: 'coast', say: 'Find the way up to the gold dome.', at: kit.facing(423, -180, 444, -163), y: 44, pitch: -0.2, setup() { kit.glider(200); } },
    'coast-palace-roof': { name: 'The Gilded Coast: the palace’s roof', what: 'on the roofs of the palace over the river, with the whole city round you. Run the length of them, or jump off and glide', hour: 16.8, zone: 'coast', say: 'Run along the roofs, or glide off them.', at: kit.facing(443.6, -314, 443.6, -200), y: 64, setup() { kit.glider(400); } },
    'coast-palace-water': { name: 'The Gilded Coast: under the palace', what: 'on the stone ledge at the foot of the bridge’s middle, at the end of the day, with the great arch over you. Swim under the arches, and look for a door at the water', hour: 17.7, zone: 'coast', say: 'Look up. Then swim under the arches.', at: kit.facing(434, -148.2, 410, -170), y: 1.1, pitch: -0.3, setup() { kit.glider(200); } },
  }),
};
