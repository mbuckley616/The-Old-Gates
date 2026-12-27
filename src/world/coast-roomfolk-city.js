/* Who is in the four houses on the canals, and when (Session 3749): the sailors' inn, full from five o'clock, and three warehouses that
   work the morning and the evening and shut their eyes between. How a row is written: ironhaven-roomfolk-cast.js and coast-roomfolk.js */
const N = 0, E = -Math.PI / 2, W = Math.PI / 2, S = Math.PI, T = 0.76, seat = { h: 0.46, T };

export const CITY = {
  'coast-inn': {
    tune: 1,
    talk: { half: 7, room: 0.5, laugh: 1.2, merry: 18.4, floors: 1, table: 1 },
    places: {
      keeper: [-1.4, 2.45, N, 'wipe', { T: 1.08 }], keeper2: [-2.3, 2.45, N, 'stand'], pot: [-2.45, 2.8, S, 'stir'], bar: [-0.3, 0.75, S, 'drink', { T: 1.08 }], bar2: [0.6, 1.1, W, 'talk', { T: 1.08 }],
      w0: [-2.3, -3.5, S, 'cards', seat], w1: [-1.5, -3.5, S, 'cards', seat], w2: [-1.9, -2.25, N, 'cards', seat], w3: [-1.35, -2.25, N, 'drink', seat],
      s0: [-3.12, -0.7, E, 'eat', seat], s1: [-3.12, -0.1, E, 'talk', seat], s2: [-1.62, -0.85, W, 'talk', { h: 0.48, T }], serve: [-0.9, -1.5, W, 'serve'], serve2: [-0.8, -0.3, W, 'serve'], hatch: [-0.2, 2.4, W, 'tray'], sweep: [0.8, -1.2, W, 'sweep'], sweep2: [0.4, -2.6, E, 'sweep'],
      tune: [-0.35, -3.45, S, 'squeeze'], s3: [-1.5, 0.05, W, 'eat', { h: 0.46, T }], near0: [1.75, -2.6, S, 'chat'], near1: [1.75, -1.6, N, 'chat'],
    },
    people: [
      ['stall1', [[6.4, 13.6, ['keeper', 36, 'keeper2', 15, 'pot', 14]], [16.4, 24, ['keeper', 36, 'keeper2', 15]]]],
      ['maid2', [[6.6, 9.6, ['sweep', 16, 'sweep2', 15]], [12, 13.6, ['serve', 7, 'hatch', 7, 'serve2', 7, 'hatch', 9]], [17, 23.4, ['serve', 7, 'hatch', 7, 'serve2', 7, 'hatch', 9]]], { carry: 'tray' }], ['cook2', [[10.8, 13.4, 'pot'], [16.8, 21, 'pot']]],
      ['sailor1', [[16.8, 23, 'w0']]], ['sailor3', [[17.1, 23.1, 'w1']]], ['boatman2', [[17, 23, 'w2']]], ['docker1', [[18.2, 22.4, 'w3']]],
      ['docker2', [[12.1, 13.3, 's0'], [18, 21.6, 's0']]], ['porter1', [[12, 13.4, 's1'], [18.1, 21.8, 's1']]], ['sailor4', [[18.6, 22.8, 's2']]],
      ['oldsailor1', [[10, 13.4, 'bar'], [16.6, 22, 'bar']]], ['sailor5', [[19, 23.2, 'bar2']]],
      /* the squeezebox: while he stands there the room's music is his (`tune` in coast-roomfolk.js) */
      ['oldsailor2', [[18.9, 23, 'tune']]], ['angler1', [[18.4, 22, 's3']]], ['fishwife1', [[19.2, 22.6, 'near0']]], ['walkm2', [[19.3, 22.7, 'near1']]],
    ],
  },
  'coast-cask': {
    talk: { half: 7, room: 0.3, hall: 0.15, floors: 1 },
    places: { keeper: [-1.45, -2.6, 3.7, 'tally'], tap: [1.5, -0.9, E, 'stand'], tap2: [1.5, 1.2, E, 'wipe', { T: 1.05 }], sweep: [0.4, 2.3, W, 'sweep'], lift: [0.5, -2.2, N, 'heave', { gives: 1 }], set: [0.2, 2.6, S, 'heave', { takes: 1 }] },
    people: [['merchant1', [[8, 13.4, ['keeper', 40, 'tap', 14]], [16.6, 19.6, ['keeper', 40, 'tap', 14]]]], ['docker1', [[7.4, 13, ['lift', 6, 'set', 6, 'tap2', 18]], [16.8, 17.8, ['lift', 6, 'set', 6, 'tap2', 18]]]], ['hand2', [[7.6, 13.2, ['sweep', 22, 'tap2', 12]], [17, 19, 'sweep']]]],
  },
  'coast-fish': {
    talk: { half: 7, room: 0.35, hall: 0.12, floors: 1 },
    places: { keeper: [2.75, 1.9, E, 'wipe', { T: 0.92 }], stall: [2.75, -0.2, E, 'wipe', { T: 0.92 }], gut: [-1.55, 1.55, N, 'gut', { T: 0.86 }], salter: [-0.85, -2.5, N, 'stir'], nets: [-2.28, 2.35, 0.4, 'mend', { h: 0.46 }], sweep: [0.9, 1.6, W, 'sweep'] },
    people: [['stall3', [[5.4, 13, ['keeper', 26, 'stall', 24]], [17, 19.4, ['keeper', 26, 'stall', 24]]]], ['washer2', [[5.6, 12.6, 'gut'], [17.2, 19, 'gut']]], ['hand4', [[6, 12.8, ['salter', 36, 'sweep', 14]]]], ['oldsailor2', [[7, 13.2, 'nets'], [16.6, 20, 'nets']]]],
  },
  'coast-rope': {
    talk: { half: 7, room: 0.25, hall: 0.05, floors: 1 },
    places: { keeper: [-0.95, -1.9, W, 'tally'], twist: [1.35, 2.35, S, 'tongs'], turn: [0.95, -2.6, E, 'crank'], store: [-0.5, -0.2, N, 'shelve', { y: 4.021, reach: 1.5 }], store2: [0.6, 0.4, S, 'stand', { y: 4.021 }], sew: [-0.22, -2.1, N, 'mend', { y: 7.058, h: 0.1, on: 'deep' }], sew2: [1.5, -0.6, 1.2 + S, 'mend', { y: 7.058, h: 0.1, on: 'deep' }] },
    people: [['clerk2', [[8, 13.4, 'keeper'], [16.6, 19.4, 'keeper']]], ['hand1', [[7, 13, 'turn'], [16.8, 19, 'turn']]], ['hand3', [[7, 13, 'twist'], [16.8, 19, 'twist']]], ['sailor2', [[8.4, 12.4, ['store', 26, 'store2', 14]]]], ['woman2', [[7.4, 13.2, 'sew'], [16.7, 19.2, 'sew']]], ['woman3', [[7.6, 13.3, 'sew2'], [16.8, 19.1, 'sew2']]]],
  },
};
