/* Who is in the houses on the Avenue, and when (Session 3749): the great inn, the draper's, the armourer's, the baker's, the apothecary's and the
   Herald's house. Written in each house's own metres, as its room is (`HOUSES`, coast-rooms-houses.js), and turned into the zone's by
   `at`. How a row is written: ironhaven-roomfolk-cast.js and coast-roomfolk.js. The shops shut their eyes from half past one; the inn never does */
import { HOUSES, spot } from './coast-rooms-houses.js';
const N = 0, E = -Math.PI / 2, W = Math.PI / 2, S = Math.PI, seat = (T, o) => ({ h: 0.46, T, ...o });
const at = (h, P) => Object.fromEntries(Object.entries(P).map(([k, [x, z, yaw, does, e]]) => { const [a, b] = spot(h, x, z); return [k, [+a.toFixed(3), +b.toFixed(3), yaw + h.yaw, does, e]]; }));
const way = (h, x, z) => { const [a, b] = spot(h, x, z); return { x: a, z: b, yaw: h.yaw, w: 1.5, h: 2.9, y: 0 }; };
const { hotel, draper, baker, physic, herald, arms } = HOUSES, R1 = arms.sy[1], H1 = hotel.sy[1], H2 = hotel.sy[2], D1 = draper.sy[1], D2 = draper.sy[2], B1 = baker.sy[1], P1 = physic.sy[1], P2 = physic.sy[2], A1 = herald.sy[1], A2 = herald.sy[2];

export const AVENUE = {
  'coast-hotel': {
    door: way(hotel, -4.02, 2.6),   /* its trunks stand between the door and where one is set down */
    talk: { half: 8, room: 0.3, hall: 0.2, vol: 0.8, floors: 1, table: 1 },
    places: at(hotel, {
      desk: [-4.2, -3.72, S, 'tally', { T: 1.06 }], desk2: [-3.75, -3.72, S, 'wipe', { T: 1.06 }], porter: [-1.5, 1.35, S, 'stand'], bags: [-0.5, 1.45, S, 'heave', { gives: 1 }], up: [3.0, 0.9, E, 'heave', { takes: 1 }], fire: [0.35, -3.35, 2.52, 'doze', seat(0.6, { on: 'deep' })], fire2: [2.75, -3.45, 2.24, 'read', seat(0.6)],
      wait: [1.0, 2.03, N, 'lap', seat()], wait2: [1.85, 2.03, N, 'read', seat()], sweep: [-3.2, 0.3, E, 'sweep'], sweep2: [1.8, -1.2, W, 'sweep'],
      a0: [-4.13, 3.55, E, 'eat', seat(0.75, { y: H1 })], a1: [-2.57, 3.55, W, 'talk', seat(0.75, { y: H1 })], b0: [-4.13, 1.0, E, 'talk', seat(0.75, { y: H1 })], b1: [-2.57, 1.0, W, 'eat', seat(0.75, { y: H1 })], c0: [-1.73, 1.05, E, 'drink', seat(0.75, { y: H1 })], c1: [-0.17, 1.05, W, 'eat', seat(0.75, { y: H1 })],
      serve: [-3.35, 2.3, S, 'serve', { y: H1 }], serve2: [-0.95, 2.0, N, 'serve', { y: H1 }], side: [2.0, 4.3, E, 'tray', { y: H1 }], rail: [0.85, -3.0, W, 'back', { y: H1 }], maid: [2.7, -3.4, N, 'sweep', { y: H2 }], maid2: [2.7, 2.6, N, 'sweep', { y: H2 }],
    }),
    people: [
      ['clerk1', [[6.5, 15, ['desk', 40, 'desk2', 16]], [15, 23.8, ['desk', 46, 'desk2', 14]]]], ['porter2', [[7, 13.6, ['porter', 30, 'bags', 5, 'up', 6]], [16, 22.4, ['porter', 34, 'bags', 5, 'up', 6]]]], ['maid1', [[6.2, 9.4, ['sweep', 20, 'sweep2', 22]], [9.6, 13.2, ['maid', 28, 'maid2', 26]], [17, 19, ['maid', 28, 'maid2', 26]]]],
      ['footman1', [[7.6, 10.4, ['serve', 7, 'side', 8, 'serve2', 7, 'side', 9]], [12, 15, ['serve', 7, 'side', 8, 'serve2', 7, 'side', 9]], [18.8, 23, ['serve', 7, 'side', 8, 'serve2', 7, 'side', 9]]], { carry: 'tray' }],
      ['~gent1', [[8, 9.6, 'a0'], [12.6, 14.4, 'a0'], [14.6, 16.8, 'fire'], [19.4, 22, 'a0'], [22.1, 23.6, 'fire']]], ['~lady2', [[8.1, 9.5, 'a1'], [12.6, 14.3, 'a1'], [16, 18, 'wait2'], [19.4, 21.9, 'a1']]], ['~gent5', [[12.9, 14.6, 'b0'], [19.8, 22.3, 'b0']]], ['~lady6', [[12.9, 14.5, 'b1'], [19.8, 22.2, 'b1']]],
      ['~merchant1', [[8.4, 10, 'c0'], [10.1, 12.4, 'fire2'], [20.1, 22.6, 'c0']]], ['~gent3', [[13.1, 14.9, 'c1'], [20.2, 22.5, 'c1']]], ['~lady4', [[10.2, 12, 'wait'], [17.4, 19, 'rail']]],
    ],
  },
  'coast-draper': {
    door: way(draper, 4.93, 3.8),
    talk: { half: 9, room: 0.15, floors: 1 },
    places: at(draper, {
      keeper: [-0.4, -1.75, S, 'gut', { T: 0.92 }], keeper2: [0.9, -1.75, S, 'wipe', { T: 0.92 }], bolts: [-2.2, -5.45, N, 'shelve', { reach: 1.7 }], buyer: [0.6, 0.3, N, 'stand'], wait: [-4.4, 2.9, 1.9 + S, 'lap', seat()],
      sew: [-2.2, 4.75, S, 'mend', seat(0.76, { y: D1 })], sew2: [0.7, 4.75, S, 'mend', seat(0.76, { y: D1 })], fit: [3.4, -4.95, N, 'shelve', { y: D1, reach: 1.2 }], vat: [-2.1, 5.1, S, 'stir', { y: D2 }], vat2: [-3.3, 5.0, S, 'stir', { y: D2 }], line: [0.6, 4.15, S, 'shelve', { y: D2, reach: 1.9 }],
    }),
    people: [
      ['stall2', [[8, 13.4, ['keeper', 34, 'keeper2', 18, 'bolts', 14]], [16.6, 20, ['keeper', 34, 'keeper2', 18, 'bolts', 14]]]], ['~lady3', [[9.6, 12, 'buyer'], [17.2, 19, 'buyer']]], ['nurse1', [[9.6, 12, 'wait'], [17.2, 19, 'wait']]],
      ['~woman1', [[7.4, 13.3, 'sew'], [16.6, 20.2, 'sew']]], ['girl4', [[7.6, 13.2, 'sew2'], [16.7, 20, 'sew2']]], ['~mother1', [[8.6, 12.8, 'fit'], [17, 19.4, 'fit']]], ['washer3', [[7, 13, ['vat', 24, 'line', 16, 'vat2', 22, 'line', 14]], [16.8, 18.6, ['vat', 24, 'line', 16]]]],
    ],
  },
  /* two who sell, one a floor; the smiths through the wall at their two anvils, and those who have come to buy (Session 4057) */
  'coast-coeur-armourer': {
    door: way(arms, -4.46, 2.9),
    talk: { half: 9, room: 0.25, floors: 1 },
    places: at(arms, {
      keeper: [0.15, -4.12, S, 'wipe', { T: 1.02 }], ledger: [-1.5, -4.12, S, 'tally', { T: 1.02 }], buyer: [0.8, -2.62, N, 'stand'], isle: [-1.0, 0.25, N, 'stand'], bows: [-4.55, 0.35, W, 'stand'], window: [-2.0, 1.75, -2.2, 'back'],
      keeper2: [-4.36, -0.75, E, 'wipe', { y: R1, T: 1.02 }], shelf2: [-4.7, -2.75, W, 'stand', { y: R1 }], fitted: [3.4, 3.5, E, 'stand', { y: R1 + 0.16 }], fitter: [2.05, 3.05, E, 'stand', { y: R1 }], wait: [-1.6, 4.5, 0.54, 'lap', seat(0, { y: R1 })], look: [-0.4, 2.15, N, 'back', { y: R1 }],
      great: [-10.53, -3.24, N, 'hammer', { T: 1.02, mark: [0.13, 1.0, -0.86], top: 1.0195 }], small: [-11.33, 1.46, N, 'hammer', { T: 1.02, mark: [0.13, 1.0, -0.86], top: 1.0195 }], fire: [-12.95, -3.35, W, 'fire'], fire2: [-12.95, -2.45, W, 'fire'], quench: [-13.72, -0.3, W, 'fire'],
      stone: [-8.7, -0.12, S, 'grind'], coal: [-13.2, 2.15, W, 'heave', { gives: 1 }], heap: [-13.05, -1.75, W, 'heave', { takes: 1 }], sweep: [-9.6, 2.0, W, 'sweep'],
    }),
    people: [
      ['gent5', [[7.8, 13.4, ['keeper', 36, 'ledger', 20]], [16.6, 20, ['keeper', 36, 'ledger', 20]]]], ['woman3', [[7.9, 13.4, ['keeper2', 38, 'shelf2', 12]], [16.6, 19.9, ['keeper2', 38, 'shelf2', 12]]]],
      ['~docker1', [[7, 12, ['great', 46, 'fire', 12]], [13.2, 18.6, ['great', 46, 'fire', 12]]], { tool: 'hammer' }], ['~sailor4', [[7.2, 11.9, ['small', 38, 'fire2', 11, 'small', 30, 'quench', 7]], [13.3, 18.5, ['small', 38, 'fire2', 11, 'small', 30, 'quench', 7]]], { tool: 'hammer' }],
      ['~hand3', [[7.4, 12, 'stone'], [13.4, 18.4, 'stone']]], ['boy3', [[7.2, 11.8, ['coal', 6, 'heap', 6, 'coal', 7, 'heap', 6, 'sweep', 18]], [13.4, 18, ['coal', 6, 'heap', 6, 'sweep', 18]]]],
      ['~gent1', [[9.2, 11.6, 'buyer'], [17, 18.8, 'buyer']]], ['suitor', [[8.6, 10.4, 'isle'], [10.6, 12.6, 'bows'], [17.2, 19.2, 'isle']]], ['~gent3', [[9.4, 12.4, 'fitted'], [17.1, 19, 'fitted']]], ['footman2', [[9.4, 12.4, 'fitter'], [17.1, 19, 'fitter']]], ['~lady5', [[9.4, 12.4, 'wait'], [17.1, 19, 'wait']]], ['envoy', [[10.2, 13, 'look'], [18, 19.6, 'look']]],
    ],
  },
  /* the oven is lit before anybody else on the Avenue is up */
  'coast-baker': {
    talk: { half: 7, room: 0.35, floors: 1 },
    places: at(baker, {
      keeper: [-1.4, 1.08, S, 'wipe', { T: 0.97 }], keeper2: [-3.0, 1.08, S, 'stand'], oven: [-1.8, -2.25, W, 'tongs'], oven2: [-1.8, -4.05, W, 'tongs'], knead: [1.4, -3.9, N, 'wipe', { T: 0.84 }], knead2: [1.5, -1.6, N, 'wipe', { T: 0.84 }], buyer: [-0.9, 2.5, N, 'stand'], buyer2: [0.3, 2.9, 0.6, 'stand'],
      home: [-2.9, 3.74, N, 'eat', seat(0.76, { y: B1 })], home2: [-2.2, 3.74, N, 'eat', seat(0.76, { y: B1 })], head: [-3.95, 3.0, E, 'eat', seat(0.76, { y: B1 })], foot: [-1.25, 3.05, W - 0.3, 'eat', seat(0.76, { y: B1 })], settle: [1.6, 5.7, N, 'mend', seat(0.76, { y: B1 })], child: [1.6, 3.0, 0.8, 'stand', { y: B1 }],
    }),
    people: [
      ['baker1', [[3.4, 12.4, ['oven', 14, 'knead', 34, 'oven2', 13]], [12.6, 13.5, 'head'], [17, 19, ['knead', 34, 'oven', 14]], [20, 21, 'head']]], ['scullion', [[3.6, 11.8, ['knead2', 36, 'oven2', 12]], [17.1, 18.8, 'knead2']]], ['mother2', [[6, 12.4, ['keeper', 34, 'keeper2', 18]], [12.6, 13.5, 'foot'], [16.6, 19.6, ['keeper', 34, 'keeper2', 18]], [20, 21, 'foot'], [21, 22.4, 'settle']]],
      ['maid1', [[6.4, 8.2, 'buyer'], [17.2, 18, 'buyer']]], ['walkw3', [[8.6, 10.6, 'buyer'], [18.2, 19.4, 'buyer']]], ['old1', [[6.8, 9, 'buyer2'], [17.4, 19, 'buyer2']], { old: 1 }], ['girl2', [[7.6, 8.4, 'home'], [8.6, 12.2, 'child'], [12.7, 13.5, 'home'], [17, 19.6, 'child'], [20.1, 21, 'home']]], ['boy3', [[7.7, 8.5, 'home2'], [12.7, 13.4, 'home2'], [20.1, 20.9, 'home2']]],
    ],
  },
  'coast-physic': {
    talk: { half: 7, room: 0.12, hall: 0.08, vol: 0.7, floors: 1 },
    places: at(physic, {
      keeper: [0.7, -1.55, S, 'wipe', { T: 0.99 }], drawers: [1.6, -4.3, N, 'shelve', { reach: 1.4 }], drawers2: [-1.4, -4.3, N, 'shelve', { reach: 1.6 }], caller: [1.1, -0.08, N, 'stand'], wait: [0.6, 1.97, N, 'lap', seat()], wait2: [1.45, 1.97, N, 'doze', seat()], mortar: [3.2, 1.3, E, 'stir'],
      still: [0.2, -3.5, N, 'stir', { y: P1 }], still2: [2.0, -3.5, N, 'tongs', { y: P1 }], pour: [1.5, 2.72, N, 'wipe', { y: P1, T: 0.88 }], notes: [-2.55, 4.3, 2.3 + S, 'read', seat(0.76, { y: P1 })], study: [2.6, 3.05, N, 'copy', seat(0.77, { y: P2 })],
    }),
    people: [
      ['scholar1', [[8, 13.4, ['keeper', 34, 'drawers', 16, 'keeper', 28, 'drawers2', 15]], [16.6, 19.8, ['keeper', 34, 'drawers', 16]], [20.4, 23.4, 'study']]], ['student2', [[8.2, 13.2, 'mortar'], [16.8, 19.4, 'mortar']]], ['old3', [[9, 11.4, 'caller'], [17.4, 18.6, 'caller']], { old: 1 }], ['mother3', [[9.4, 12, 'wait'], [17.6, 19.2, 'wait']]], ['old2', [[9.8, 12.6, 'wait2']], { old: 1 }],
      ['student1', [[8.4, 13.4, ['still', 26, 'still2', 13, 'pour', 24]], [16.7, 20, ['still', 26, 'still2', 13, 'pour', 24]]]], ['student3', [[10, 13, 'notes'], [17.4, 22, 'notes']]],
    ],
  },
  /* the Herald receives in the morning, dines alone, and writes late */
  'coast-herald': {
    talk: { half: 7, room: 0.08, hall: 0.25, vol: 0.7, floors: 1 },
    places: at(herald, {
      stands: [-0.7, -2.45, S, 'back'], stands2: [0.9, -1.6, S, 'back'], clerk: [2.45, -0.4, E + 0.25, 'copy', seat(0.77)], bench: [0.4, 2.12, N, 'lap', seat()], bench2: [1.4, 2.12, N, 'read', seat()], door: [-1.6, 1.6, S, 'none'], charts: [0.3, -2.55, N, 'back', { y: A1 }], globe: [-1.3, -0.4, E, 'stand', { y: A1 }], desk: [1.65, 2.85, S, 'copy', seat(0.77, { y: A1 })],
      dine: [0.55, 3.2, E, 'eat', seat(0.75, { y: A2 })], rolls: [-0.6, -4.45, N, 'shelve', { y: A1, reach: 1.5 }], rolls2: [1.2, -4.8, S, 'read', seat(0.77, { y: A1, h: 0.48 })],
    }),
    people: [
      ['steward', [[9, 12.6, ['stands', 40, 'stands2', 30]], [13, 14, 'dine'], [16.6, 19, ['charts', 34, 'globe', 26]], [19.2, 20.2, 'dine'], [20.6, 24, 'desk']]], ['~clerk2', [[8, 13.4, 'clerk'], [16.4, 19.4, 'clerk']]], ['footman2', [[8, 13.4, 'door'], [16.4, 19.6, 'door']]], ['~gent6', [[9.6, 12.4, 'bench']]], ['~suitor', [[10, 12.2, 'bench2']]],
      ['student3', [[9, 13, 'desk'], [17, 19, 'desk']]], ['~gent4', [[8.6, 12.8, ['rolls', 28, 'rolls2', 44]]]],
    ],
  },
};
