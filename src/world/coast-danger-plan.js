/* The Gilded Coast, its dangers: where everything is (Session 3755). Numbers only, metres, [x, z], north -z: nothing here
   asks the land its height as it loads. Every number is a first guess.

   Who is where, all of kinds that exist. Tier 3 on the road and the plain, tier 4 off it (`tier`, world/coast.js):
     the carters' camp   on the High Down, south of the King's road and in sight of it: four with a wagon that is not theirs
     the picnic          under the city's south wall, between the city and Portclare: four at somebody else's cold supper
     the poachers        in the one wood on the High Down, far south of the falls: three, and the deer they came for
     the cove            smugglers, at the foot of a cleft in the south cliffs: two by day, four once the lantern is lit
     the drowned         a graveyard of sailors on the cliff south of Portclare: four who did not stay in it
     the den             a heap of rocks on the High Down, a grey leader and two
     packs               wolves on the downs and the High Down, boars in the corners nobody ploughs, outlaws who walk the north downs
     one alone           the Clearing Light before the old arch; the quilled stalker under the falls by night (world/wild.js);
                         a Duelist at one of three places on a day (actors/duelist.js) */
import { smooth, sat, lerp } from '../core/util.js';

export const NIGHT = [20.5, 5];
export const isDark = (h) => h >= NIGHT[0] || h < NIGHT[1];

export const CART = { x: -905, z: -150, yaw: 0.35 }, PICNIC = { x: 262, z: 408, yaw: -0.5 }, POACH = { x: -850, z: 722, yaw: 0.2 };
export const DEN = { x: -840, z: 400, yaw: 0 }, GRAVES = { x: 422, z: 940, yaw: 0.25 }, BEACON = { x: 402, z: -912, r: 3.5, tall: 9.6 };
export const CORN = { x: -40, z: 96, yaw: 0.7 }, STACK = { x: 800, z: -960, y: 30 }, GUARD = { x: 666, z: -864 };

/* ---------------- the cove ----------------
   a cleft in the chalk, as the cliffs of such a coast have: a stream's old way down, dry now, just wide enough for two men
   and a keg, that opens on a beach nobody sees but from the sea */
export const COVE = { x: 640, z: 912, top: 548, foot: 628, lip: 651, half: 15, y: 0.9, box: [538, 684, 872, 952] };
export const cleft = (x) => 912 + 6.5 * Math.sin((x - 548) / 21) * smooth(548, 560, x) * smooth(634, 612, x);
export const cleftY = (x) => (x < COVE.foot ? lerp(19.5, COVE.y, sat((x - COVE.top) / (COVE.foot - COVE.top))) : x < COVE.lip ? lerp(COVE.y, 0.35, (x - COVE.foot) / (COVE.lip - COVE.foot)) : 0.35 - (x - COVE.lip) * 0.3);
const wide = (x) => 1.9 + (COVE.half - 1.9) * smooth(606, 634, x);
export function cove(x, z, h) {
  if (x < COVE.top - 6) return h;
  const f = cleftY(x), d = Math.abs(z - cleft(x)) - wide(x), y = f + Math.max(0, d) * 2.7;
  if (x > COVE.lip - 2 && h < f) return d < 0 ? f : Math.max(h, f - d * 0.5);   /* the beach goes on under the water a little way */
  return Math.min(h, y);
}

/* ---------------- the stack ----------------
   the land's own pillar off the headland (STACKS, world/coast-plan.js) was as round as a drum. The sea has been at this one:
   two bays bitten out of it, a head that tilts to the land, and a shelf where a corner has gone */
const lean = (dx, dz) => 30 - 0.09 * dx + 0.05 * dz;
export const stackR = (a) => 11.4 + 1.9 * Math.sin(2 * a + 0.7) + 1.7 * Math.sin(3 * a + 2.1) + 1.1 * Math.sin(5 * a + 0.4);
export const STACK_BOX = [772, 828, -988, -932];
export function stackLand(x, z, h) {
  const dx = x - STACK.x, dz = z - STACK.z, q = Math.hypot(dx, dz); if (q > 25) return h;
  const a = Math.atan2(dz, dx), r = stackR(a), shelf = smooth(0.72, 0.8, Math.cos(a - 2.5)) * smooth(6.8, 7.6, q);
  return q < r ? lean(dx, dz) - 9.5 * shelf - 1.1 * smooth(r - 3, r, q) : lerp(3.5 + 2 * Math.sin(3 * a), -9.2, smooth(r + 0.5, r + 9, q));
}

/* ---------------- who roams ---------------- */
export const PACKS = [
  { id: 'cd-westdowns', who: ['alpha', 'wolf', 'wolf'], route: [[-380, -905], [-318, -862], [-400, -845]] },
  { id: 'cd-middowns', kind: 'wolf', n: 3, route: [[20, -885], [84, -925], [112, -862]] },
  { id: 'cd-northboars', kind: 'boar', n: 3, route: [[492, -905], [548, -928], [520, -890]] },
  { id: 'cd-highdown', kind: 'wolf', n: 3, route: [[-868, 104], [-800, 168], [-900, 186]] },
  { id: 'cd-footpads', who: ['bandit', 'archer', 'bandit'], route: [[212, -900], [282, -936], [298, -872]] },
  { id: 'cd-southboars', kind: 'boar', n: 3, route: [[128, 868], [186, 905], [116, 935]] },
];
