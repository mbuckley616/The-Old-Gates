/* The Gilded Coast, piece 9: Portclare: its walls, arms, quays and houses (Session 3723). What a piece is and what its row may
   hold: the head of world/coast-parts.js. Its ground (x; z): 270 to 620; 595 to 845.
   A harbour town that used to matter more: a wall one walks on, two long arms with a chain between their towers, quays for
   forty ships and five in, an empty fort. Its numbers are coast-portclare-plan.js; the wall, the harbour, the fort and the town
   have a file each; coast-portclare-stone.js is what they are built with. Names but Portclare's are drafts */
import { S } from '../game/state.js';
import { mapMark } from './mapmarks.js';
import { FORT, LAND, GATE, SHIP_AT, DRUMS, MAIN, EDGE, LOTS, off } from './coast-portclare-plan.js';
import { buildWalls } from './coast-portclare-walls.js';
import { buildFort } from './coast-portclare-fort.js';
import { buildHarbour, LAMPS } from './coast-portclare-harbour.js';
import { buildTown } from './coast-portclare-town.js';

mapMark('coast', 'The old fort', FORT.x, FORT.z, 'fort', { side: 'w', small: true, at: 'in the old fort at Portclare', near: 26 });
mapMark('coast', 'The harbour mouth', 602, 720, 'town', { side: 'e', small: true, at: 'at the harbour mouth', near: 40 });
/* what the last build made, for a check */
export const MADE = {};
export const PORTCLARE = {
  id: 'portclare', order: 9, replaces: ['port-houses', 'port'], land: LAND, clear: [{ box: [268, 560, 594, 846] }],
  names: [[FORT.x, FORT.z, 24, 'The Old Fort'], [602, 720, 42, 'The Harbour Mouth']],
  /* grass where nobody walks now: the fort's yard and green, and patches behind the quays */
  paint(T) {
    T.bare([{ pts: [[338, 584], [334, 588], [330, 592], [GATE.x, GATE.z]], wide: 10 }]); T.grass([[297, 640], [329, 640], [329, 672], [297, 672]]); T.grass([[291, 677], [310, 677], [310, 686], [291, 686]]); T.grass([[316, 677], [337, 677], [337, 686], [316, 686]]);
    for (const [a, b, c, d] of LOTS) T.grass([[a, c], [b, c], [b, d], [a, d]]);
    for (const [a, b, ...q] of [[[340, 843], [470, 837], [469, 826], [342, 832]], [[280, 800], [340, 843], [345, 832], [290, 794]], [[277, 692], [280, 800], [290, 797], [287, 692]]]) T.grass([a, b, ...q]);
    const P = off(EDGE, 9.6); for (const [i, t, r] of [[0, 0.2, 2.2], [0, 0.5, 2.8], [0, 0.8, 2], [1, 0.4, 2], [2, 0.86, 2.4], [3, 0.35, 2.6], [3, 0.7, 3]]) { const x = P[i][0] + (P[i + 1][0] - P[i][0]) * t, z = P[i][1] + (P[i + 1][1] - P[i][1]) * t; T.grass(Array.from({ length: 9 }, (_, k) => [x + Math.cos(k / 9 * 6.283) * r * (k % 2 ? 1.2 : 0.8), z + Math.sin(k / 9 * 6.283) * r * (k % 3 ? 1.1 : 0.7)])); }
  },
  life: () => ({ flocks: [{ x: 470, z: 700, y: 24, r: 34, n: 8, kind: 1 }, { x: 602, z: 720, y: 30, r: 22, n: 5, kind: 1 }] }),
  build(g, zone) {
    const w = buildWalls(g, zone), f = buildFort(g, zone), t = buildTown(g, zone); buildHarbour(g, zone); Object.assign(MADE, { breach: w.breach, y: w.y, doors: t.doors, houses: t.D.houses.length });
    /* fewer lamps than the capital's: one in four of the houses' own, and the quays' few */
    const lit = [...t.D.lit.filter((_, i) => i % 4 === 1), ...LAMPS.map(([x, y, z]) => [x, y, z, 1, 0.62, 0.28, 9]), ...t.lit, [DRUMS[1].x, 23, DRUMS[1].z, 1, 0.62, 0.28, 16]];
    return { lit, chests: [f.chest] };
  },
  views: [{ jump: 'coast-portclare', name: 'Portclare from its gate' }],
  jumps({ facing, leaper }) {
    const setup = () => { leaper(200); S.c.glide = true; };
    return {
      'coast-portclare': { name: 'The Gilded Coast: Portclare', what: 'outside the north gate of the old harbour town, in the morning. Go in: the street runs straight down to the water, and one ship lies at the end of it, which you can walk on. A stair just inside the gate goes up to the top of the wall', hour: 9.4, zone: 'coast', say: 'Go in by the gate and down to the ship.', at: facing(329.6, 591.2, GATE.x, GATE.z), setup },
      'coast-portclare-mouth': { name: 'The Gilded Coast: the harbour mouth', what: 'at the end of the long stone arm at Portclare, late in the afternoon, under one of the two towers that guard the way in. A stair winds up round the tower, and the great chain goes across to the other one', hour: 17.2, zone: 'coast', say: 'Up the stair to the chain. Cross it if you dare.', at: facing(594.2, 671.4, 598, 684), y: 3.5, setup },
      'coast-portclare-fort': { name: 'The Gilded Coast: the empty fort', what: 'in the yard of the old fort at Portclare in the evening. There is a chest at the top of its tower: up the broken stair to the wall, then up the long stones on the outside', hour: 18.2, zone: 'coast', say: 'Find the way up the tower.', at: facing(320, 670, 318, 651), y: FORT.y, setup },
    };
  },
};
void SHIP_AT; void MAIN;
