/* The basins' houses (Session 3722): which rows the house kit lays along the quays and the streets, and the row that stands
   in the third canal with its feet in the water. The kit itself is coast-kit.js, and frozen */
import { rng } from '../core/util.js';
import { laySteps, house, raise } from './coast-kit.js';
import { shoreD, LANE, WATER, Q } from './coast-basins-plan.js';

const LANES = [540, 580, 624], P = WATER.pool;
export function* houses(g, zone) {
  const open = (x, z) => Object.keys(WATER).some((k) => { if (k === 'vault') return false; const w = WATER[k]; return x > w[0] - 6.5 && x < w[1] + 6.5 && z > w[2] - 6.5 && z < w[3] + 6.5; }) || shoreD(x, z) < 11 || LANES.some((l) => Math.abs(x - l) < LANE) || x < 524;
  const quay = (z, sides, o = {}) => ({ pts: [[525, z], [658, z]], wide: 7, sides, depth: [8.5, 9.1], ...o });
  const D = yield* laySteps(g, zone, {
    id: 'basins', look: 'basins', ground: () => Q, open, /* four rows to a block, so each no deeper than its share */
    ok: (x, z) => x > 524 && x < 653 && z > 10 && z < 262 && shoreD(x, z) > 7.4,
    keep: [...LANES.map((l) => [l - LANE, l + LANE, 6, 288]), [P[0] - 4.6, P[1] + 4.6, 141, P[3] + 5]],
    streets: [quay(50.4, 'left', { set: [0, 0.3] }), quay(73.6, 'right', { set: [0, 0.3] }), quay(124.4, 'left', { arcade: true }), quay(147.6, 'right', { set: [0, 0.3] }), quay(198.6, 'left', { wide: 6.4, depth: [8.4, 9] }),
      quay(25, 'both', { look: 'port', stores: 0.25 }), quay(99, 'both', { stores: 0.4, storeys: [2, 4], wash: 0.3 }), quay(173, 'both', { stores: 0.35, storeys: [2, 4], wash: 0.3 }), quay(247, 'left', { stores: 0.5, depth: [8, 10] })],
  });
  /* the row in the water: painted houses, each door on a sill over the canal */
  const R = rng('coast:basins:wet'), S = [], runs = [[525.4, 536.4], [543.6, 576.6], [583.4, 620.6], [627.4, 652]]; let n = 0;
  for (const [a, b] of runs) {
    const k = Math.max(1, Math.round((b - a) / 7)), w = (b - a) / k;
    for (let i = 0; i < k; i++) S.push(house({ look: R() < 0.24 ? 'store' : 'sailor', w, d: 9 + R() * 1.4, storeys: 2 + (R() < 0.55 ? 1 : 0) + (R() < 0.2 ? 1 : 0), roof: ['side', 'side', 'front', 'hip'][Math.floor(R() * 4)], chimney: 1, party: { left: i < k - 1, right: i > 0 }, dress: { B: true, L: i === k - 1, R: i === 0 }, seed: 3722 + n++ }, { x: b - 0 - (k - 1 - i + 0.5) * w, z: 218.2 + 4.7, yaw: Math.PI, floor: 0.95, low: -3.6, ground: () => 0.3 }));
  }
  const E = raise(g, zone, S, 'basins-wet');
  return { D, E, all: [...D.houses, ...E.houses], lit: [...D.lit, ...E.lit] };
}
