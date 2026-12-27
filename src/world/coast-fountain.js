/* The fountain that never ran (Session 3810; docs/story/the-sitters.md, row 3 of its table, his A of 27 Dec 2026): the place where water's
   jump is earned. A small square behind the Avenue's back row, under the mages' hill, with the best fountain in the city in
   it, which has always been dry. Its water stands in a cistern over the square and has to be let round by three gates on the roofs.
   Where things stand is `-plan`, what is built `-build`, the water `-water`, what is done there `-play`; what the stone gives is `earnStone`'s (game/earned.js) */
import { paveSteps } from './coast-paving.js';
import { mapMark } from './mapmarks.js';
import { smooth } from '../core/util.js';
import { F } from './coast-fountain-plan.js';
import { buildSquare } from './coast-fountain-build.js';
import { buildWater } from './coast-fountain-water.js';
import { Fountain } from './coast-fountain-play.js';

const BOX = [168, 240, -500, -470];
/* flat to three metres behind the terrace's face, and level on the terrace to the lane */
function ground(x, z, h) {
  const k = smooth(168, 175, x) * (1 - smooth(232, 240, x)); if (k <= 0) return h; const low = z > -484.6 ? 36 : z > -487.6 ? 36 + (-484.6 - z) / 3 * 3.95 : 39.95, u = z > -494 ? 1 : smooth(-500, -494, z), to = h + (low - h) * u; return h + (to - h) * k;
}
let play = null;
export const FOUNTAIN = {
  id: 'fountain', order: 28, replaces: [],
  land: [{ box: BOX, y: ground }],
  clear: [{ box: [172, 236, -496, -470] }],
  paint(T) { T.bare([{ box: [188, 230, -482, -470] }, { box: [176, 230, -497, -482] }, { box: [214, 231, -478, -470] }]); },
  names: [[F.x, F.z, 17, 'The Dry Fountain']], views: [{ jump: 'coast-fountain', name: 'The square of the dry fountain' }],
  *build(g, zone) {
    yield* paveSteps(g, zone, { id: 'fountain', kind: 'sett', within: [176, 231, -497, -470], ways: [{ box: [188, 231, -482, -470] }, { box: [176, 231, -495, -487.9], kind: 'gravel' }], cut: [{ x: F.x, z: F.z, r: F.r - 0.3 }] }); yield;
    const o = yield* buildSquare(g, zone); yield; play = G.fountain = new Fountain(g, zone, buildWater(g), o.line);
    return { lit: o.lit, lamps: o.lamps };
  },
  tick(dt, p, hour) { if (play) play.tick(dt, p, hour); },
  jumps(kit) {
    const at = kit.facing, set = (...k) => { for (const q of k) kit.S.w.flags['coast:fountain:' + q] = true; };
    return {
      'coast-fountain': { name: 'The Gilded Coast: the dry fountain', what: 'in a small square behind the main street, in the morning, before a great fountain that has never run. Its water is in the cistern above you: three wheels on the roofs let it round, and you can see from here how far it has come', hour: 9.2, zone: 'coast', say: 'Look where the water should come from. Three wheels hold it back.', at: at(200.6, -462.6, 201, -471), pitch: 0.1, setup() { kit.leaper(60); kit.S.c.leap = false; } },
      'coast-fountain-last': { name: 'The Gilded Coast: the stone in the dry fountain', what: 'at the fountain with all three wheels turned and the water under its stone, which lies face down. Lift it, press again to heave it over, and touch what was underneath', hour: 18.05, zone: 'coast', say: 'Lift the stone. One heave will not do it.', at: at(201.9, -469.35, 201, -471), pitch: -0.05, setup() { kit.leaper(60); kit.S.c.leap = false; set('a', 'b', 'c'); } },
    };
  },
};
mapMark('coast', 'The Dry Fountain', F.x, F.z, 'land', { small: true, at: 'at the dry fountain', near: 40 });
