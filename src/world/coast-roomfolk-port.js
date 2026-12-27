/* Who is in Portclare's rooms, and when (Session 3749). The old harbour is nearly empty, and those who are left are old: one or two
   to a house, a siesta from half past one to half past four, and early to bed. The Shut House stays as it is, with nobody in it.
   How a row is written: the head of ironhaven-roomfolk-cast.js; what the Coast adds: coast-roomfolk.js. In the zones' own metres */
const N = 0, E = -Math.PI / 2, W = Math.PI / 2, S = Math.PI;
const QUIET = { half: 5, room: 0.12, vol: 0.7, floors: 1, table: 1 };

export const PORT = {
  /* two at draughts, one asleep at the fire, and a landlady with nobody to pour for */
  'coast-port-inn': {
    talk: { half: 6, room: 0.25, vol: 0.8, floors: 1, table: 1 },
    places: {
      bar: [3.1, -0.6, W, 'wipe', { T: 1.05 }], bar2: [3.1, -1.5, W, 'stand'], sweep: [0.6, 0.9, W, 'sweep'], sweep2: [-2.6, 0.3, E, 'sweep'],
      a0: [-3.5, -1.05, E, 'game', { h: 0.46, T: 0.76 }], a1: [-2.2, -1.95, W, 'game', { h: 0.46, T: 0.76 }], b0: [-1.25, 0.75, E, 'drink', { h: 0.46, T: 0.76 }], fire: [0.92, -1.52, 4.24, 'doze', { h: 0.46, on: 'deep' }],
    },
    people: [
      ['gammer2', [[7, 9.5, ['sweep', 15, 'sweep2', 13, 'bar', 20]], [9.5, 13.5, ['bar', 38, 'bar2', 21]], [16.5, 23.5, ['bar', 38, 'bar2', 21]]]],
      ['gaffer1', [[10, 13, 'a0'], [17.2, 22, 'a0']]], ['gaffer2', [[10.2, 13.1, 'a1'], [17, 21.9, 'a1']]], ['gaffer3', [[9, 13.3, 'fire'], [15, 22.8, 'fire']]], ['oldsailor2', [[18.4, 21.5, 'b0']]],
    ],
  },
  /* the rope walk: a hundred paces of it, and three to work it */
  'coast-rope-walk': {
    talk: { half: 14, room: 0.15, hall: 0.1, vol: 0.8 },
    places: { wheel: [-25.7, -0.45, W, 'crank'], near: [-20, 0.95, N, 'tally'], mid: [-8, 0.95, N, 'tally'], far: [3, 0.95, N, 'tally'], tar: [6.2, 0.7, S, 'stir'], hemp: [9.5, 0.9, E, 'sweep'], rest: [-22.5, 1.4, N, 'stand'] },
    people: [
      ['gaffer1', [[7, 13.4, ['wheel', 52, 'rest', 12]], [16.6, 19, ['wheel', 52, 'rest', 12]]], { old: 1 }], ['gammer1', [[7.2, 13.2, ['near', 14, 'mid', 14, 'far', 14, 'mid', 9]], [16.8, 18.8, ['near', 14, 'mid', 14, 'far', 14, 'mid', 9]]], { old: 1 }], ['scullion', [[7.4, 13, ['tar', 34, 'hemp', 15]], [16.9, 18.6, ['tar', 34, 'hemp', 15]]]],
    ],
  },
  /* the chain has not been raised in forty years, and he oils it */
  'coast-chain-tower': {
    talk: QUIET,
    places: { bars: [2.4, -1.25, S, 'wipe', { T: 1.0 }], drum: [0, -1.35, S, 'wipe', { T: 1.0 }], sweep: [-2.8, 2.6, E, 'sweep'], door: [0.9, -4.2, S, 'stand'] },
    people: [['gaffer3', [[6.5, 13.4, ['bars', 26, 'drum', 31, 'sweep', 17]], [16.5, 20, ['bars', 26, 'drum', 31, 'door', 24]], [20, 6.5, 'door']], { old: 1 }]],
  },
  'coast-sail-loft': {
    talk: QUIET,
    places: { cut: [-0.55, -2.2, N, 'wipe', { T: 0.84 }], cut2: [-0.1, -2.2, N, 'tally'], sew: [1.75, 0.5, W, 'mend', { y: 4.05, h: 0.42 }], pile: [0.6, 2.4, S, 'stand', { y: 4.05 }] },
    people: [['gammer3', [[7.5, 13.3, ['sew', 90, 'pile', 11]], [16.6, 19.4, ['sew', 90, 'pile', 11]]], { old: 1 }], ['woman4', [[8, 12.8, ['cut', 28, 'cut2', 17]], [17, 19, ['cut', 28, 'cut2', 17]]]]],
  },
  /* the last of the garrison: his chair, his candle, one bed made up of ten */
  'coast-fort': {
    talk: { half: 7, room: 0.05, hall: 0.2, vol: 0.6 },
    places: { chair: [-0.3, -1.75, S, 'drink', { h: 0.5, T: 0.8 }], night: [-0.3, -1.75, S, 'doze', { h: 0.5 }], door: [1.4, 4.2, 0.4, 'stand'], fire: [2.0, -4.2, N, 'warm'], sweep: [2.6, 1.2, W, 'sweep'], bed: [-4.3, 2.0, E, 'sleep', { y: 5.3, h: 0.5, on: 'lie', by: [-2.6, 1.2] }] },
    people: [['keeper', [[5.6, 7, 'fire'], [7, 9, ['sweep', 34, 'door', 20]], [9, 13.4, ['door', 44, 'chair', 60]], [13.4, 16.4, 'night'], [16.4, 19, 'door'], [19, 22.4, 'chair'], [22.4, 0.5, 'night'], [0.5, 5.6, 'bed']], { old: 1 }]],
  },
  'coast-warehouse': {
    talk: QUIET,
    places: { scales: [0.75, 0.2, E, 'write', { T: 0.86 }], crate: [-2.2, -1.5, N, 'heave', { gives: 1 }], haul: [3.2, -0.9, E, 'heave', { takes: 1 }], lean: [-3.2, 0.9, S, 'stand'] },
    people: [['clerk2', [[8, 13.4, 'scales'], [16.6, 19.2, 'scales']]], ['porter2', [[8.3, 11.8, ['crate', 6, 'haul', 6, 'crate', 6, 'haul', 6, 'lean', 28]], [17, 19, ['crate', 6, 'haul', 6, 'lean', 40]]]]],
  },
  'coast-harbour-chapel': {
    talk: { half: 7, room: 0.05, hall: 0.35, vol: 0.4, only: 'prayer', at: new Set(['pray', 'lap']), share: 0.5, near: 99 },
    places: { lamp: [-6.3, -1.5, 2.17, 'taper', { y: 0.2, reach: 1.5 }], sweep: [5.2, -1.4, W, 'sweep'], sweep2: [0.8, -0.2, E, 'sweep'], b0: [-2.4, 1.6, W, 'pray', { h: 0.46 }], b1: [-4.2, 2.2, W, 'pray', { h: 0.46 }], b2: [-0.65, -2.0, W, 'lap', { h: 0.46 }] },
    people: [
      ['gammer1', [[5.8, 7.4, 'lamp'], [7.4, 9.4, ['sweep', 20, 'sweep2', 22]], [9.4, 13, 'b2'], [17.4, 18.4, 'lamp'], [18.4, 20.6, 'b2']], { old: 1 }],
      ['fishwife1', [[6.4, 7.8, 'b0'], [19, 20.3, 'b0']]], ['gaffer2', [[18.6, 20.2, 'b1']], { old: 1 }],
    ],
  },
  /* the harbour master, for a harbour with four boats in it. At two he is asleep */
  'coast-harbour-office': {
    talk: QUIET,
    places: { counter: [2.45, 1.6, W, 'write', { T: 1.02 }], records: [3.0, -1.4, E, 'shelve', { reach: 1.5 }], chair: [3.35, 1.6, W, 'doze', { h: 0.5, on: 'deep' }], bench: [-3.8, 3.2, E, 'lap', { h: 0.46 }], ask: [0.7, 1.9, E, 'stand'] },
    people: [['clerk1', [[8, 13, ['counter', 48, 'records', 18]], [13, 16.6, 'chair'], [16.6, 19, ['counter', 48, 'chair', 60]]]], ['oldsailor1', [[10, 10.8, 'ask'], [10.8, 18, 'bench']], { old: 1 }]],
  },
  'coast-chandler': {
    talk: QUIET,
    places: { counter: [-1.75, 0, E, 'wipe', { T: 1.02 }], shelf: [-3.2, -0.9, W, 'shelve', { reach: 1.6 }], lamps: [0.8, -1.6, N, 'taper', { reach: 1.75 }], lamps2: [1.4, 1.5, S, 'taper', { reach: 1.75 }] },
    people: [['gammer3', [[8, 13.4, ['counter', 40, 'shelf', 22]], [16.5, 18, ['counter', 40, 'shelf', 22]], [18, 21, ['lamps', 16, 'lamps2', 16, 'counter', 44]]], { old: 1 }]],
  },
  'coast-fishshop': {
    talk: QUIET,
    places: { slab: [1.95, 1.1, W, 'gut', { T: 0.92 }], slab2: [1.95, 0.2, W, 'gut', { T: 0.92 }], wash: [2.6, -1.8, E, 'sweep'], front: [-1.2, 0.9, E, 'stand'] },
    people: [['fishwife1', [[5.6, 12.6, ['slab', 42, 'slab2', 38]], [12.6, 13.6, 'wash']]], ['gammer2', [[8.4, 9.2, 'front'], [11, 11.5, 'front']], { old: 1 }]],
  },
  /* six places laid, and three to sit at them */
  'coast-starhouse': {
    talk: { half: 5, room: 0.25, vol: 0.9, floors: 1, table: 1 },
    places: { hearth: [-2.55, -1.3, W, 'stir'], b0: [1.75, -0.3, W, 'eat', { h: 0.46, T: 0.76 }], b1: [1.75, -0.95, W, 'talk', { h: 0.46, T: 0.76 }], s0: [0.25, 0.1, E, 'eat', { h: 0.46, T: 0.76 }], mend: [1.75, -0.3, W, 'mend', { h: 0.46 }], sweep: [-0.6, 1.8, E, 'sweep'], look: [-0.8, 0.6, S, 'stand'] },
    people: [
      ['gammer1', [[6.6, 8, 'hearth'], [8, 11.6, 'mend'], [11.6, 12.9, 'hearth'], [12.9, 13.8, 'b0'], [16.8, 19, 'mend'], [19, 20, 'hearth'], [20, 21.4, 'b0']], { old: 1 }],
      ['gaffer2', [[6.8, 8.4, 'b1'], [12.9, 13.8, 'b1'], [19.4, 21.8, 'b1']], { old: 1 }], ['girl2', [[8, 9.4, ['sweep', 26, 'look', 9]], [12.9, 13.8, 's0'], [18, 20, ['look', 14, 'sweep', 12]], [20, 21, 's0']]],
    ],
  },
  /* she feeds them, and they come in */
  'coast-gullhouse': {
    talk: QUIET,
    places: { chair: [-1.2, -0.75, -0.63, 'lap', { h: 0.5, on: 'deep' }], nap: [-1.2, -0.75, -0.63, 'doze', { h: 0.5, on: 'deep' }], table: [-0.7, -2.1, N, 'stand'], sweep: [0.4, 1.6, W, 'sweep'] },
    people: [['gammer2', [[6.4, 8, 'table'], [8, 9.2, 'sweep'], [9.2, 13.4, 'chair'], [13.4, 16.4, 'nap'], [16.4, 18, 'table'], [18, 22, 'chair'], [22, 6.4, 'nap']], { old: 1 }]],
  },
};
void N;
