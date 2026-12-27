/* Who is in the palace's four rooms, the mages' three and the great church, and when (Session 3749). How a row is written:
   ironhaven-roomfolk-cast.js and coast-roomfolk.js. A room that is not in the game yet has its people waiting for it here, and they do nothing */
const N = 0, E = -Math.PI / 2, W = Math.PI / 2, S = Math.PI, look = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
const Y = 10.6, K = -6.4, bench = { y: Y, h: 0.46, T: 0.78 };
/* the great hall's second table: a bench each side, facing in */
const L = (z, does) => [-4.18, z, E, does, bench], R = (z, does) => [-2.4, z, W, does, bench], L2 = (z, does) => [2.4, z, E, does, bench], R2 = (z, does) => [4.18, z, W, does, bench];

export const HILL = {
  /* the household dines at one and at eight; between, it is laid and swept for the next */
  'coast-great-hall': {
    talk: { half: 16, room: 0.35, hall: 0.4, laugh: 0.5, table: 1 },
    places: {
      steward: [2.4, 68.2, N, 'back', { y: Y }], foot: [0.6, 42.2, S, 'back', { y: Y }], lay0: [5.4, 45.4, W, 'wipe', { y: Y, T: 0.78 }], lay1: [5.4, 39, W, 'wipe', { y: Y, T: 0.78 }], sweep: [0.2, 49, S, 'sweep', { y: Y }], sweep2: [-0.4, 36, N, 'sweep', { y: Y }], serve: [-1.6, 38.2, W, 'serve', { y: Y }], serve2: [1.6, 39.4, E, 'serve', { y: Y }], hatch: [0, 34.6, S, 'tray', { y: Y }],
      gw: [-2.9, 28.7, S, 'none', { y: Y }], ge: [2.9, 28.7, S, 'none', { y: Y }],
      a0: L(36.6, 'eat'), a1: L(37.5, 'talk'), a2: L(38.6, 'eat'), a3: R(37.1, 'talk'), a4: R(38.2, 'eat'), a5: R(40.2, 'drink'), b0: L2(36.8, 'talk'), b1: L2(37.9, 'eat'), b2: L2(40.4, 'eat'), b3: R2(37.3, 'talk'), b4: R2(38.4, 'drink'), b5: R2(39.8, 'eat'),
    },
    people: [
      ['steward', [[7, 22.6, ['steward', 60, 'foot', 40]]]], ['palace', [[0, 24, 'gw']], { guard: 'palace' }], ['palace', [[0, 24, 'ge']], { guard: 'palace' }],
      ['footman1', [[9, 12.8, ['lay0', 22, 'lay1', 24]], [12.8, 14.2, ['serve', 8, 'hatch', 8]], [17, 19.8, ['lay0', 22, 'lay1', 24]], [19.8, 21.6, ['serve', 8, 'hatch', 8]]], { carry: 'tray' }], ['footman2', [[12.8, 14.2, ['serve2', 8, 'hatch', 9]], [19.8, 21.6, ['serve2', 8, 'hatch', 9]]], { carry: 'tray' }], ['maid1', [[7.4, 9, ['sweep', 25, 'sweep2', 23]], [14.4, 15.4, ['sweep', 25, 'sweep2', 23]], [21.8, 22.8, ['sweep', 25, 'sweep2', 23]]]],
      ...[['~gent1', 'a0'], ['~lady2', 'a1'], ['~clerk1', 'a2'], ['~gent5', 'a3'], ['~lady5', 'a4'], ['~gent2', 'a5'], ['~lady6', 'b0'], ['~gent3', 'b1'], ['~student1', 'b2'], ['~gent6', 'b3'], ['~scholar1', 'b4'], ['~lady8', 'b5']].map(([who, at], i) => [who, [[12.9 + i * 0.012, 14 + i * 0.02, at], [19.9 + i * 0.012, 21.4 + i * 0.02, at]]]),
    ],
  },
  /* never quite still: the ovens from three in the morning, the spit until ten at night */
  'coast-kitchens': {
    talk: { half: 12, room: 0.45, hall: 0.12, vol: 1.1, floors: 1, table: 1 },
    places: {
      spit: [10.35, 88.6, N, 'crank', { y: K }], oven: [-2.3, 91.9, W, 'tongs', { y: K }], oven2: [-2.3, 94.4, W, 'tongs', { y: K }], cut: [6.2, 94.0, N, 'gut', { y: K, T: 0.92 }], cut2: [7.8, 91.5, S, 'gut', { y: K, T: 0.92 }], knead: [4.6, 94.0, N, 'wipe', { y: K, T: 0.92 }], pot: [14.6, 88.25, N, 'stir', { y: K }],
      up: [16.6, 97.8, E, 'heave', { y: K, gives: 1 }], down: [11.6, 95.4, S, 'heave', { y: K, takes: 1 }], sweep: [0.8, 98.6, E, 'sweep', { y: K }], sink: [1.6, 100.1, S, 'wipe', { y: K, T: 0.95 }], sit0: [7.47, 98.4, N, 'eat', { y: K, h: 0.46, T: 0.76 }], sit1: [9.62, 98.5, N, 'talk', { y: K, h: 0.46, T: 0.76 }],
      dish: [9.6, 93.5, W, 'tray', { y: K }], out: [18.8, 100.4, S, 'tray', { y: K }], dish2: [5.4, 91.4, S, 'tray', { y: K }], range: [13.4, 88.5, N, 'tray', { y: K }],
    },
    people: [
      ['cook', [[5, 13.8, ['spit', 44, 'pot', 16]], [16, 22, ['spit', 44, 'pot', 16]]]], ['baker1', [[3, 14, ['oven', 18, 'knead', 30, 'oven2', 14]]]], ['cook2', [[6, 14, ['cut', 40, 'pot', 14]], [16.4, 21, ['cut', 40, 'pot', 14]]]], ['maid2', [[7, 13.6, 'cut2'], [16.8, 20.6, 'cut2']]],
      ['porter1', [[6, 12.6, ['up', 6, 'down', 6]], [16.6, 19, ['up', 6, 'down', 6]]]], ['scullion', [[6.6, 14.8, ['sink', 34, 'sweep', 18]], [17, 22.8, ['sink', 34, 'sweep', 18]]]], ['footman1', [[11, 11.9, 'sit1'], [22, 23.2, 'sit1']]], ['nurse1', [[11, 11.8, 'sit0'], [21.8, 23, 'sit0']]],
      /* and somebody always crossing with a dish */
      ['footman2', [[6.8, 14.4, ['dish', 5, 'out', 5]], [16.8, 22.2, ['dish', 5, 'out', 5]]], { carry: 'tray' }], ['washer1', [[7.4, 14, ['range', 6, 'dish2', 6]], [17, 21.8, ['range', 6, 'dish2', 6]]], { carry: 'tray' }], ['scullion', [[6.2, 13, ['out', 6, 'range', 7]], [18, 21.4, ['out', 6, 'range', 7]]], { carry: 'tray' }],
    ],
  },
  'coast-guardroom': {
    talk: { half: 6, room: 0.45, laugh: 0.6, table: 1 },
    places: { arms: [11.2, -2.6, E, 'none'], c0: [13.48, 1.6, N, 'cards', { h: 0.46, T: 0.78 }], c1: [15.0, 1.75, N, 'cards', { h: 0.46, T: 0.78 }], c2: [14.28, -0.55, S, 'cards', { h: 0.46, T: 0.78 }], c3: [16.33, 0.7, W, 'drink', { h: 0.46, T: 0.78 }], rail: [12.0, 3.4, E, 'stand'] },
    people: [['palace', [[0, 24, 'arms']], { guard: 'palace' }], ['footman2', [[12, 15.5, 'c0'], [18, 2, 'c0']]], ['man2', [[12.2, 15.4, 'c1'], [18.2, 1.8, 'c1']]], ['watchman', [[12.4, 15.6, 'c2'], [18.1, 21.6, 'c2']]], ['footman1', [[21.8, 5, 'c3']]]],
  },
  'coast-gallery': {
    talk: { half: 14, room: 0.1, hall: 0.35, vol: 0.55, only: 'whisper', at: new Set(['chat', 'back', 'lap']), share: 0.35, near: 6 },
    places: { warder: [6.4, -29.2, S, 'none', { y: Y }], guide: [11.4, -36.2, W, 'back', { y: Y }], look0: [9.0, -45.4, W, 'back', { y: Y }], look1: [9.9, -47.2, E, 'back', { y: Y }], look2: [8.6, -53.4, W, 'back', { y: Y }], two0: [10.0, -40.6, E, 'chat', { y: Y }], two1: [11.2, -40.6, W, 'chat', { y: Y }], sit0: [10.75, -43.3, W, 'lap', { y: Y, h: 0.46 }], sit1: [10.4, -51, W, 'read', { y: Y, h: 0.46, T: 0.62 }], sweep: [8.6, -32, N, 'sweep', { y: Y }] },
    people: [
      ['palace', [[0, 24, 'warder']], { guard: 'palace' }], ['clerk1', [[8, 18, ['guide', 50, 'look1', 22]]]], ['gent2', [[10, 13.2, ['look0', 31, 'look2', 34]]]], ['lady3', [[10.4, 12.6, 'two0'], [16, 17.6, 'two0']]], ['lady7', [[10.4, 12.6, 'two1'], [16, 17.6, 'two1']]], ['lady1', [[11, 15, 'sit0']]], ['student3', [[9, 16, 'sit1']]], ['walkm0', [[14.4, 17.4, ['look2', 27, 'look0', 29]]]], ['maid1', [[6, 7.8, 'sweep'], [18.2, 20, 'sweep']]],
    ],
  },
  /* the map in the floor, and those who walk round it */
  'coast-mages-hall': {
    talk: { half: 7, room: 0.12, hall: 0.45, vol: 0.7 },
    places: { north: [0, -5.6, S, 'back'], charts: [-5.24, 3.02, look(-5.24, 3.02, -6.06, 3.5), 'shelve', { reach: 1.1 }], rim0: [4.9, 0.4, W, 'chat', { y: -0.28 }], rim1: [4.7, 1.6, look(4.7, 1.6, 4.9, 0.4), 'chat', { y: -0.28 }], rim2: [-4.6, -2.6, look(-4.6, -2.6, 0, 0), 'tally', { y: -0.28 }], sweep: [-2.6, 5.1, E, 'sweep'], sweep2: [3.4, -4.4, W, 'sweep'] },
    people: [['mage1', [[8, 13.2, ['north', 46, 'rim2', 30]], [16.6, 22, ['north', 46, 'rim2', 30]]]], ['mage4', [[9, 13, 'charts'], [17, 20, 'charts']]], ['student1', [[9.4, 12.6, 'rim0'], [17.4, 19.6, 'rim0']]], ['student2', [[9.4, 12.6, 'rim1'], [17.4, 19.6, 'rim1']]], ['novice2', [[6.4, 7.8, ['sweep', 22, 'sweep2', 22]], [22, 23, ['sweep', 22, 'sweep2', 22]]]]],
  },
  'coast-mages-library': {
    talk: { half: 7, room: 0.05, hall: 0.2, vol: 0.55, only: 'whisper', at: new Set(['read', 'lap', 'copy']), share: 0.25, near: 6, pages: 1 },
    places: { table: [-4.0, 0.1, W, 'copy', { T: 0.86 }], s0: [2.3, -2.3, look(2.3, -2.3, 0, 0), 'lap', { h: 0.49 }], s1: [-2.3, -2.3, look(-2.3, -2.3, 0, 0), 'lap', { h: 0.49 }], s2: [-2.3, 2.3, look(-2.3, 2.3, 0, 0), 'lap', { h: 0.49 }], s3: [2.3, 2.3, look(2.3, 2.3, 0, 0), 'doze', { h: 0.49 }], shelf: [4.93, -3.43, look(4.6, -3.2, 7, -4.9), 'shelve', { reach: 1.7 }], shelf2: [0.6, 5.85, S, 'shelve', { reach: 1.6 }], shelf3: [-4.14, -4.23, look(-3.8, -3.9, -6, -6), 'shelve', { reach: 1.7 }] },
    people: [['mage2', [[8, 13.4, 'table'], [16.6, 23, 'table']]], ['mage3', [[8.6, 13.4, ['shelf', 24, 'shelf2', 26, 'shelf3', 24]], [17, 20.6, ['shelf', 24, 'shelf2', 26]]]], ['student3', [[9, 13, 's0'], [17.4, 24, 's0']]], ['student2', [[9.6, 12.8, 's1'], [20, 23.6, 's1']]], ['scholar1', [[10, 13, 's2'], [17, 21, 's2']]], ['mage1', [[13.4, 16.4, 's3']]]],
  },
  'coast-mages-tower': {
    talk: { half: 7, room: 0.05, hall: 0.4, vol: 0.6 },
    places: { bench: [0, 5.55, S, 'oil', { T: 0.92 }], bench2: [-1.1, 5.55, S, 'tally'], sweep: [-3.6, -1.6, N, 'sweep'], stand: [3.2, 2.6, look(3.2, 2.6, 0, 0), 'back'] },
    people: [['mage3', [[8, 13.2, ['bench', 50, 'stand', 20]], [17, 24, ['bench', 50, 'stand', 20]], [0, 3, ['stand', 34, 'bench', 40]]]], ['novice', [[7, 8.6, 'sweep'], [18, 20, 'bench2']]]],
  },
  /* Prayers are at seven and at six (the morning and the evening office); the rest of the day it belongs to whoever comes in */
  'coast-church': {
    talk: { half: 20, room: 0.05, hall: 0.7, vol: 0.45, only: 'prayer', at: new Set(['pew', 'lap', 'office']), share: 0.45, near: 99 },
    places: {
      altar: [28.36, 0, E, 'office', { y: 0.67 }], steps: [18.2, 1.8, W, 'back'], lamps: [19.85, -5.9, E, 'taper', { y: 0.51, reach: 1.6 }], broom: [-20, 0.6, E, 'sweep'], broom2: [-2, -0.6, E, 'sweep'], broom3: [10, 0.4, W, 'sweep'], porch: [-29, 2.8, W, 'stand'],
      ...Object.fromEntries([[-9.5, 2.8], [-9.5, 3.7], [-9.5, 5], [-9.5, -3], [-9.5, -4.6], [-14.7, 3], [-14.7, -3.4], [-14.7, -4.6]].map(([x, z], i) => ['p' + i, [x, z, E, i === 4 || i === 7 ? 'lap' : 'pew', { h: 0.45 }]])),
    },
    people: [
      ['father', [[6.6, 8.2, 'altar'], [8.2, 13, ['steps', 52, 'lamps', 18]], [16.6, 17.6, 'steps'], [17.6, 19.2, 'altar'], [19.2, 21, 'steps']]], ['novice', [[5.6, 6.6, 'lamps'], [8.4, 13.2, ['broom', 26, 'broom2', 26, 'broom3', 24]], [15.6, 17.4, ['broom', 26, 'broom2', 26]], [19.4, 21.6, 'lamps']]], ['old1', [[7, 20, 'porch']], { old: 1 }],
      ...[['~old2', 0], ['~mother2', 1], ['~gent4', 2], ['~woman4', 3], ['~lady4', 4], ['~walkm6', 5], ['~maid1', 6], ['~old3', 7]].map(([who, i]) => [who, i === 4 || i === 7 ? [[6.8, 8.1, 'p' + i], [10, 12.4, 'p' + i], [17.7, 19.1, 'p' + i]] : [[6.8 + i * 0.02, 8.1, 'p' + i], [17.7 + i * 0.02, 19.1, 'p' + i]]]),
    ],
  },
};
void N;
