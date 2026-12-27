/* The Gilded Coast, piece 14: the quarry in the scarp and the barge tunnel (Session 3727). What a piece is and what its row may
   hold: the head of world/coast-parts.js. Its ground (x; z): -620 to -330; 20 to 490. The numbers are coast-quarry-plan.js, the
   cut stone coast-quarry-pit.js, the giant, the cranes and the pool coast-quarry-works.js. Names are drafts */
import { G } from '../game/ctx.js';
import { S } from '../game/state.js';
import { mapMark } from './mapmarks.js';
import { buildPit } from './coast-quarry-pit.js';
import { buildWorks, DECK } from './coast-quarry-works.js';
import { TUNNEL } from './coast-quarry-tunnel.js';
import { GARGS, TOP, sifting } from './coast-quarry-garg.js';
import { BOX, BANK, MOUTH, DOOR, land, bank, top } from './coast-quarry-plan.js';

mapMark('coast', 'The white quarry', -520, 392, 'cave', { side: 'e', small: true, at: 'in the white quarry', near: 80 });

export const QUARRY = {
  id: 'quarry', order: 14, replaces: [],
  land: [{ box: BOX, y: land }, { box: BANK, y: bank }],
  clear: [{ box: [-620, -440, 292, 490] }, { x: MOUTH.x, z: MOUTH.z, r: 16 }],
  names: [[-522, 392, 72, 'The White Quarry']],
  paint(T) { T.bare([{ box: [-620, -468, 296, 488] }, { pts: [[-470, 330], [-466, 352], [-474, 372], [-490, 379]], wide: 9 }, { poly: Array.from({ length: 14 }, (_, i) => [-464 + Math.cos(i * TAU / 14) * 22, 410 + Math.sin(i * TAU / 14) * 40]) }, { box: [MOUTH.x - 5, MOUTH.x + 5, 20, MOUTH.z + 2] }]); },
  build(g, zone) {
    buildPit(g, zone); buildWorks(g, zone);
    return { chests: [{ id: 'coast:quarry:shoulder', x: DECK.x - 5.6, z: 382.6, y: DECK.y, yaw: Math.PI, reach: 2 }, { id: 'coast:quarry:top', x: TOP.x, z: TOP.z, y: top(4), yaw: -Math.PI / 2, reach: 3 }] };
  },
  rooms: [TUNNEL],
  foes: () => GARGS,
  tick(dt, p) { if (G.zone === 'coast' && Math.hypot(p.pos.x + 530, p.pos.z - 392) < 130) sifting(dt); },
  views: [{ jump: 'coast-quarry', name: 'The white quarry' }],
  jumps({ facing, seasoned }) {
    const swift = () => { seasoned(); S.c.swift = true; S.c.bonus.mp = 20; };
    return {
      'coast-quarry': { name: 'The Gilded Coast: the white quarry', what: 'at the way into the great white quarry the city was cut from, in the morning: five ledges round a floor, a stone giant half out of its block, cranes and sledges left as they stood. There is a way up every ledge', hour: 10, zone: 'coast', say: 'Ramps of rubble go up from ledge to ledge.', at: facing(-470, 372, -527, 394), setup: seasoned },
      'coast-quarry-top': { name: 'The Gilded Coast: the quarry’s highest ledge', what: 'at the head of the last ramp, seventy metres over the quarry’s floor, with the whole country before you. There is a chest along the ledge, between two carved beasts', hour: 16.5, zone: 'coast', say: 'The chest is along the ledge.', at: facing(-601, 398, -601, 440), y: top(4), setup: seasoned },
      'coast-tunnel': { name: 'The Gilded Coast: the barge tunnel', what: 'at the foot of the stairs in an old tunnel that is full of water. The wheel beside you drains the first length for a few seconds, and then the water comes back. The magic sprint is yours: hold sprint as you run. There are three lengths, and a prize and a way out to the river at the end', hour: 11, zone: 'coast-tunnel', say: 'Turn the wheel, then run. Hold sprint for the wind.', at: [2.4, -13.5, 0], y: 0, setup: swift },
      'coast-tunnel-foot': { name: 'The Gilded Coast: the barge tunnel, without the magic sprint', what: 'before the tunnel’s door in the quarry’s lowest corner, without the magic sprint. Go in, turn the wheel and see why you cannot get through', hour: 11, zone: 'coast', say: 'Go in, and turn the wheel.', at: facing(DOOR.x, DOOR.z + 9, DOOR.x, DOOR.z), setup: seasoned },
    };
  },
};
const TAU = Math.PI * 2;
