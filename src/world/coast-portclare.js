/* The Gilded Coast, piece 9: Portclare: its walls, arms, quays and houses (Session 3723). What a piece is and what its row may
   hold: the head of world/coast-parts.js. Its ground (x; z): 270 to 620; 595 to 845.
   A harbour town that used to matter more: a wall one walks on, two long arms with a chain between their towers, quays for
   forty ships and five in, an empty fort. Its numbers are coast-portclare-plan.js; the wall, the harbour, the fort and the town
   have a file each; coast-portclare-stone.js is what they are built with. Names but Portclare's are drafts */
import { S, equip, give, setFlag } from '../game/state.js';
import { setStage } from '../game/quests.js';
import { giveTag, tagSet } from '../game/one-tag.js';
import { mapMark } from './mapmarks.js';
import { paveSteps } from './coast-paving.js';
import { FORT, LAND, GATE, DRUMS, EDGE, TOWN, WAYS, APRON, gateAt, off } from './coast-portclare-plan.js';
import { buildWalls } from './coast-portclare-walls.js';
import { buildFort } from './coast-portclare-fort.js';
import { buildHarbour, LAMPS } from './coast-portclare-harbour.js';
import { buildTown } from './coast-portclare-town.js';
import { yard } from './coast-portclare-yard.js';
import { launch } from './coast-launch.js';

mapMark('coast', 'The old fort', FORT.x, FORT.z, 'fort', { side: 'w', small: true, at: 'in the old fort at Portclare', near: 26 });
mapMark('coast', 'The harbour mouth', 602, 720, 'town', { side: 'e', small: true, at: 'at the harbour mouth', near: 40 });
/* what is paved besides the streets: the way in through the gate, and before the doors that stand back from one */
const ROAD = { pts: [[338, 584], [334, 588], [330, 592], gateAt(-6, 0), gateAt(10, 0)], wide: 5.2 }, YARDS = [{ box: [308, 318, 675, 692] }, { box: [439, 446, 770, 785] }, { box: [386, 397, 709.5, 716.5] }];
/* what the last build made, for a check */
export const MADE = {};
export const PORTCLARE = {
  id: 'portclare', order: 9, replaces: ['port-houses', 'port', 'ship'], land: LAND, clear: [{ box: [268, 560, 594, 846] }],
  names: [[FORT.x, FORT.z, 24, 'The Old Fort'], [602, 720, 42, 'The Harbour Mouth']],
  /* grass where nobody walks now: the fort's yard and green, and patches behind the quays */
  paint(T) {
    T.grass([[334, 586], [350, 586], [350, 602], [338, 598]]); T.grass(TOWN); T.bare([ROAD, ...WAYS, { pts: APRON, wide: 9.5 }, ...YARDS]);
    const P = off(EDGE, 9.6); for (const [i, t, r] of [[0, 0.2, 2.2], [0, 0.5, 2.8], [0, 0.8, 2], [1, 0.4, 2], [2, 0.86, 2.4], [3, 0.35, 2.6], [3, 0.7, 3]]) { const x = P[i][0] + (P[i + 1][0] - P[i][0]) * t, z = P[i][1] + (P[i + 1][1] - P[i][1]) * t; T.grass(Array.from({ length: 9 }, (_, k) => [x + Math.cos(k / 9 * 6.283) * r * (k % 2 ? 1.2 : 0.8), z + Math.sin(k / 9 * 6.283) * r * (k % 3 ? 1.1 : 0.7)])); }
  },
  life: () => ({ flocks: [{ x: 470, z: 700, y: 24, r: 34, n: 8, kind: 1 }, { x: 602, z: 720, y: 30, r: 22, n: 5, kind: 1 }] }),
  *build(g, zone) {
    const w = yield* buildWalls(g, zone); yield; const f = buildFort(g, zone); yield; const t = yield* buildTown(g, zone); yield; yield* buildHarbour(g, zone); yield; yield* paveSteps(g, zone, { id: 'portclare', kind: 'sett', within: [270, 620, 584, 845], ways: [ROAD, ...WAYS, { pts: off(EDGE, 9.4), wide: 8, kind: 'quay' }, ...YARDS] }); yield; Object.assign(MADE, { breach: w.breach, y: w.y, doors: t.doors, houses: t.D.houses.length, worn: t.worn });
    /* fewer lamps than the capital's: one in four of the houses' own, and the quays' few */
    const lit = [...t.D.lit.filter((_, i) => i % 4 === 1), ...LAMPS.map(([x, y, z]) => [x, y, z, 1, 0.62, 0.28, 9]), ...t.lit, [DRUMS[1].x, 23, DRUMS[1].z, 1, 0.62, 0.28, 16]];
    return { lit, chests: [f.chest] };
  },
  tick(dt) { yard(); launch(dt); },   /* the boatyard and the broken ship (Sessions 3902 and 3931), and the evening she goes in */
  views: [{ jump: 'coast-portclare', name: 'Portclare from its gate' }],
  jumps({ facing, leaper }) {
    const setup = () => { leaper(200); S.c.glide = true; };
    return {
      'coast-one-tag-yard': { name: 'The One Tag: the broken ship', what: 'on the sand behind Portclare in the afternoon, before the broken ship, with nothing found for her yet. Her carpenter is at his bench under the shed', hour: 15.5, zone: 'coast', say: 'Talk to Gervase, under the shed.', at: facing(546.6, 832.4, 551, 826), setup() { setup(); give('mage_commission'); give('forge_hammer'); tagSet({ at: 10 }); giveTag(); } },
      'coast-one-tag-parts': { name: 'The One Tag: three parts to put in', what: 'the same yard with all three parts brought in by the tide. Talk to her carpenter and he puts one in; do it three times, and see her colour come back', hour: 15.5, zone: 'coast', say: 'Talk to Gervase. Then talk to him again.', at: facing(546.6, 832.4, 551, 826), setup() { setup(); give('mage_commission'); tagSet({ at: 20, off: ['rudder', 'mast', 'sails'] }); } },
      'coast-sails': { name: 'The One Tag: the sails', what: 'on top of the tower of the old fort at Portclare. The one soldier left there has a sail for a roof. Talk to him', hour: 16.5, zone: 'coast', say: 'Ask Thibault for his roof.', at: facing(312.6, 651.2, 309.2, 648.4), y: 36.4, setup() { setup(); tagSet({ at: 20 }); } },
      'coast-sails-climb': { name: 'The One Tag: up to the sails', what: 'on the wall of the old fort at Portclare, at the foot of the long stones that go up the outside of its tower. No power is needed', hour: 16, zone: 'coast', say: 'Up the long stones to the top.', at: facing(304.9, 637, 305.3, 641), y: 21.4, setup() { tagSet({ at: 20 }); } },
      'coast-ship-name': { name: 'The One Tag: her name', what: 'by the ship’s stern with all three parts in her. Her carpenter has the paint: call her Patience, or write a name of your own', hour: 16.5, zone: 'coast', say: 'Talk to Gervase, and name her.', at: facing(589.7, 838.2, 587.9, 835.4), setup() { setup(); give('mage_commission'); tagSet({ at: 20, fit: ['rudder', 'mast', 'sails'] }); setStage('one_tag', 30); } },
      'coast-launch': { quest: true, name: 'The One Tag: the launch', what: 'on the sand behind Portclare at seven in the evening. You found the ship’s mast, sails and rudder, and Gervase put them in. You named her the Patience. Now talk to Renaud, the harbour master, who is in front of you', hour: 18.7, zone: 'coast', say: 'You found the ship’s mast, sails and rudder, and Gervase put them in. You named her the Patience.', at: facing(571.6, 847.2, 577.9, 844.3), setup() { setup(); setFlag('burned'); /* (as it is by then in the game, and Sera is here only because of it; Session 4096) */ give('mage_commission'); for (const k of ['steel_sword', 'steel_shield']) { give(k, 1, true); equip(k); } tagSet({ at: 20, fit: ['rudder', 'mast', 'sails'], name: 'Patience' }); setStage('one_tag', 30); } },
      'coast-portclare': { name: 'The Gilded Coast: Portclare', what: 'outside the north gate of the old harbour town, in the morning. Go in: the street runs straight down to the water. A stair just inside the gate goes up to the top of the wall', hour: 9.4, zone: 'coast', say: 'Go in by the gate and down to the water.', at: facing(329.6, 591.2, GATE.x, GATE.z), setup },
      'coast-portclare-mouth': { name: 'The Gilded Coast: the harbour mouth', what: 'at the end of the long stone arm at Portclare, late in the afternoon, under one of the two towers that guard the way in. A stair winds up round the tower, and the great chain goes across to the other one', hour: 17.2, zone: 'coast', say: 'Up the stair to the chain. Cross it if you dare.', at: facing(594.2, 671.4, 598, 684), y: 3.5, setup },
      'coast-portclare-fort': { name: 'The Gilded Coast: the empty fort', what: 'in the yard of the old fort at Portclare in the evening. There is a chest at the top of its tower: up the broken stair to the wall, then up the long stones on the outside', hour: 18.2, zone: 'coast', say: 'Find the way up the tower.', at: facing(320, 670, 318, 651), y: FORT.y, setup },
    };
  },
};
