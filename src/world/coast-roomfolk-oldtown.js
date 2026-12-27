/* Who is in the old town's four rooms, and when (Session 3749): the small inn before the church, the bird seller's, the clock mender's and
   the poor house at the blind alley. In each house's own metres, as coast-roomfolk-avenue.js has the Avenue's. At any hour one of the four
   at least stands empty: the inn is shut till ten in the morning, the clock mender is out winding the town's great clocks from ten to noon
   and again before supper, and the bird seller shuts at noon and spends her evenings at the inn */
import { HOUSES, spot } from './coast-rooms-houses.js';
const N = 0, E = -Math.PI / 2, W = Math.PI / 2, S = Math.PI, seat = (T, o) => ({ h: 0.46, T, ...o });
const at = (h, P) => Object.fromEntries(Object.entries(P).map(([k, [x, z, yaw, does, e]]) => { const o = { ...e }; if (o.by) o.by = spot(h, ...o.by); const [a, b] = spot(h, x, z); return [k, [+a.toFixed(3), +b.toFixed(3), yaw + h.yaw, does, o]]; }));
const { shells, birds, clocks, poor } = HOUSES, L1 = shells.sy[1], F1 = birds.sy[1], C1 = clocks.sy[1], C2 = clocks.sy[2], U = poor.sy[1];
const bunk = (z, top) => [1.72, z, S, 'sleep', { y: U, h: top ? 1.42 : 0.36, on: 'lie', by: [0.95, z] }];

export const OLDTOWN = {
  'coast-shells': {
    talk: { half: 6, room: 0.3, vol: 0.9, floors: 1, table: 1 },
    places: at(shells, {
      keeper: [0.72, -2.3, S, 'wipe', { T: 1.04 }], tap: [-0.1, -2.28, N, 'shelve', { reach: 1.0 }], bring: [-0.75, 1.5, E, 'serve'], fire: [-1.72, -0.62, W, 'doze', seat()], window: [0.05, 2.86, N, 'drink', seat(0.76, { h: 0.48 })], window2: [1.0, 2.86, N, 'talk', seat(0.76, { h: 0.48 })],
      stool: [0.6, 1.4, S, 'eat', seat(0.76, { h: 0.5 })], stool2: [-0.1, 1.42, S, 'drink', seat(0.76, { h: 0.5 })], bar: [1.2, -0.95, N, 'stand'], loft: [0.5, 0.6, 0.8, 'sweep', { y: L1 }], loft2: [-1.2, -1.6, W, 'sweep', { y: L1 }],
    }),
    people: [
      ['woman4', [[10, 13.4, ['keeper', 34, 'tap', 9, 'bring', 8]], [13.4, 16.4, ['keeper', 60, 'tap', 9]], [16.4, 23.4, ['keeper', 34, 'tap', 9, 'bring', 8]]]], ['maid2', [[10.2, 12.4, ['loft', 26, 'loft2', 24]]]],
      ['~old1', [[10.6, 13, 'window'], [13.1, 16.2, 'fire'], [19, 21.6, 'window']], { old: 1 }], ['~sailor1', [[12.2, 13.6, 'stool'], [20.4, 23.1, 'stool2']]], ['~man2', [[12.3, 13.5, 'stool2'], [18.8, 20.2, 'stool2']]], ['~woman2', [[12.2, 13.8, 'window2'], [19.2, 23.3, 'window2']]],
      ['~boatman1', [[17.2, 18.6, 'bar'], [20, 22.4, 'stool']]], ['~gent2', [[21.8, 23, 'window']]],
    ],
  },
  'coast-birds': {
    talk: { half: 6, room: 0.1, floors: 1 },
    places: at(birds, {
      keeper: [0.85, -1.42, S, 'wipe', { T: 0.97 }], seed: [-0.4, -1.45, S, 'gut', { T: 0.97 }], buyer: [1.0, 0.4, N, 'stand'], child: [0.2, 1.5, S, 'back'], feeding: [-1.6, 1.9, 2.4, 'shelve', { reach: 1.3 }], feeding2: [0.9, 2.1, S, 'shelve', { reach: 1.4 }], aviary: [-0.6, 0.7, 0.6, 'shelve', { y: F1, reach: 1.2 }], aviary2: [0.9, 1.4, N, 'sweep', { y: F1 }],
      bed: [2.45, 2.2, S, 'sleep', { y: F1, h: 0.46, on: 'lie', by: [1.6, 1.9] }],
    }),
    people: [
      ['~woman2', [[23.5, 6.4, 'bed'], [6.5, 8, ['aviary', 26, 'aviary2', 22]], [8, 11.9, ['keeper', 34, 'feeding', 16, 'seed', 24, 'feeding2', 16]], [16.6, 19, ['keeper', 34, 'feeding', 16, 'seed', 24]]]], ['girl3', [[8.4, 11.8, ['aviary', 26, 'aviary2', 22, 'feeding2', 18]]]],
      ['~lady5', [[9.4, 11.2, 'buyer'], [17.2, 18.4, 'buyer']]], ['boy2', [[9.4, 11.2, 'child'], [17.2, 18.4, 'child']]],
    ],
  },
  /* he sleeps little. The light on the middle floor is his */
  'coast-clocks': {
    talk: { half: 6, room: 0.05, vol: 0.6, floors: 1 },
    places: at(clocks, {
      keeper: [-2.55, -1.7, E, 'tally', { T: 0.97 }], buyer: [-1.0, -0.9, W, 'stand'], window: [0.6, 1.6, 2.8, 'back'], chair: [-0.05, 1.35, 2.6 + S, 'doze', seat()], bench: [0.55, 1.88, S, 'mend', seat(0.86, { y: C1, h: 0.55 })], sweep: [1.0, -0.2, W, 'sweep'], works: [1.3, -1.3, N, 'back', { y: C2 }], works2: [-0.9, -1.35, N, 'shelve', { y: C2, reach: 1.2 }],
      bed: [-1.98, -2.6, E, 'sleep', { y: C1, h: 0.46, on: 'lie', by: [-1.5, -1.6] }],
    }),
    people: [
      ['~old4', [[1.2, 5.8, 'bed'], [6, 8.4, 'bench'], [8.4, 9.9, ['keeper', 40, 'window', 18]], [12.1, 13.5, ['keeper', 40, 'window', 18]], [13.5, 16.4, 'chair'], [20, 22, 'works'], [22, 1.2, 'bench']], { old: 1 }], ['boy1', [[7.6, 9.8, ['sweep', 22, 'works2', 30]], [12.1, 13.4, ['works2', 34, 'sweep', 20]]]], ['~gent2', [[8.8, 9.7, 'buyer'], [12.3, 13.2, 'buyer']]],
    ],
  },
  /* eight live here. Seven walk; the eighth is in the cradle. The bowl under the plate is the eldest boy's: he is in at half past ten */
  'coast-poor': {
    talk: { half: 6, room: 0.25, floors: 1, table: 1 },
    places: at(poor, {
      pot: [1.15, -1.85, S * 0.8 + S, 'stir'], pot2: [0.7, -2.1, N, 'stir'], tub: [1.35, 2.0, S, 'wipe', { T: 0.6 }], step: [0.1, 1.7, 2.2, 'stand'], play: [-0.4, 0.9, E, 'game'], play2: [0.6, 0.9, W, 'game'], mend: [-0.95, -1.5, E, 'mend', seat(0.74, { h: 0.42 })],
      a: [-0.95, -2.1, E, 'eat', seat(0.74, { h: 0.42 })], b: [-0.95, -1.5, E, 'eat', seat(0.74, { h: 0.42 })], late: [-0.95, -0.85, E, 'eat', seat(0.74, { h: 0.42 })], c: [0.25, -2.15, W, 'eat', seat(0.74, { h: 0.42 })], d: [0.25, -1.65, W, 'eat', seat(0.74, { h: 0.42 })], e: [0.25, -1.15, W, 'eat', seat(0.74, { h: 0.42 })], wait: [0.25, -1.4, W, 'lap', seat(0.74, { h: 0.42 })],
      cradle: [0.35, -0.4, E, 'mend', seat(0.7, { y: U, h: 0.4 })], bed0: [-1.6, 1.95, S, 'sleep', { y: U, h: 0.44, on: 'lie', by: [-0.6, 0.7] }], bed1: [-1.0, 1.95, S, 'sleep', { y: U, h: 0.44, on: 'lie', by: [-0.6, 0.7] }],
      b0: bunk(-2.0), b1: bunk(-2.0, 1), b2: bunk(0.35), b3: bunk(0.35, 1), pallet: [-0.35, -2.55, E, 'sleep', { y: U, h: 0.2, on: 'lie', by: [-0.4, -1.8] }],
    }),
    people: [
      ['~docker1', [[21.2, 4.6, 'bed0'], [4.7, 5.3, 'a'], [13.1, 14, 'a'], [14.1, 16.2, 'bed0'], [19.4, 20.3, 'a'], [20.4, 21.1, 'step']]], ['~woman3', [[23.2, 4.3, 'bed1'], [4.4, 5.4, 'pot'], [5.4, 9, ['pot', 30, 'pot2', 14]], [9, 12.4, 'tub'], [12.4, 13.1, 'pot'], [13.1, 14, 'b'], [14.1, 16.4, 'cradle'], [16.5, 18.4, 'tub'], [18.4, 19.4, 'pot'], [19.4, 20.3, 'b'], [20.4, 22.3, 'cradle'], [22.4, 23.1, 'wait']]],
      ['~gammer2', [[20.6, 5.6, 'b0'], [5.8, 9, 'mend'], [9, 12.8, 'cradle'], [13.1, 14, 'late'], [14.1, 16.3, 'b0'], [16.6, 19.2, 'cradle'], [19.4, 20.3, 'late']], { old: 1 }], ['~porter1', [[22.5, 23.2, 'late'], [23.4, 6, 'pallet']]],
      ['~girl1', [[20.7, 6.4, 'b1'], [6.6, 7.2, 'c'], [7.4, 12.6, ['play', 60, 'step', 24]], [13.1, 14, 'c'], [14.2, 16.2, 'b1'], [19.4, 20.4, 'c']]], ['~boy4', [[20.8, 6.5, 'b2'], [6.7, 7.3, 'd'], [7.5, 12.7, 'play2'], [13.1, 14, 'd'], [14.2, 16.3, 'b2'], [19.4, 20.4, 'd']]], ['~boy1', [[20.9, 6.3, 'b3'], [6.5, 7.1, 'e'], [13.2, 14, 'e'], [16.6, 19.2, 'play2'], [19.4, 20.5, 'e']]],
    ],
  },
};
