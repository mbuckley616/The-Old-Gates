/* Who is in Ironhaven's rooms, where, and when (Session 3579). Nobody here has a name or a word to say, and the seats of the people the
   canon names (the high seat, the Herald's own desk, the quartermaster's, the sergeant's corner) are left empty for them.

   A room is { door, places, people }.
   door    the way out to the street as those inside see it: the middle of the doorway, which way the room lies from it, its size
   places  id: [x, z, yaw, what is done there, more]. `yaw` is the way the body faces. more: `y` the floor, `h` the seat's height, `on` how
           it is sat on (`REST`, -poses.js; `chair` where there is an `h`), `T` the table's or the counter's height, `reach` how high a hand
           goes, `by` the side it is come at from where that is not the nearest floor, `gives`/`takes` a box is lifted or set down there
   people  [look, day, more]. A day is [from, to, place] or [from, to, [place, seconds, place, seconds, …]], a round they go over and over.
           In no stretch of it they are out. more: `tool`, `carry` (what is in their hands on a round), `guard`, `soldier`
   An hour of the game's day is a hundred seconds of play */
const N = 0, E = -Math.PI / 2, W = Math.PI / 2, S = Math.PI;
const rows = (id, xs, more) => Object.fromEntries(xs.map((p, i) => [id + i, [p[0], p[1], p[2], p[3], { ...more, ...p[4] }]]));

const INN = {
  door: { x: 3.2, z: 5.42, yaw: N, w: 1.8, h: 2.7 },
  places: {
    keeper: [10.6, -4.12, S, 'wipe', { T: 1.13 }], keeper2: [8.2, -4.12, S, 'wipe', { T: 1.13 }], casks: [12.9, -4.15, S, 'stand'],
    ...rows('a', [[7.6, -1.16, S, 'talk'], [8.5, -1.16, S, 'drink'], [12.2, -1.16, S, 'eat'], [7.9, 0.12, N, 'talk'], [11.6, 0.12, N, 'eat']], { h: 0.46 }),
    ...rows('b', [[8.3, 1.21, S, 'talk'], [9.3, 1.21, S, 'eat'], [12.6, 1.21, S, 'drink'], [8.7, 2.49, N, 'talk'], [12.9, 2.49, N, 'eat']], { h: 0.46 }),
    booth0: [6.45, 4.6, E, 'talk', { h: 0.48 }], booth1: [8.45, 4.6, W, 'talk', { h: 0.48, by: [7.45, 3.9] }],
    chess0: [-3.4, 4.05, N, 'game', { h: 0.46 }], chess1: [-3.4, 2.35, S, 'game', { h: 0.46 }],
    fire: [14, 0, E, 'doze', { h: 0.44, on: 'deep' }], settle: [15.95, -2.75, S, 'lap', { h: 0.46 }],
    stool: [11, -2.43, N, 'drink', { h: 0.72, on: 'stool', T: 1.13 }], rail: [4, 4.1, N, 'rail', { y: 4.8, T: 1.0 }],
    serveA: [10.3, -1.75, S, 'serve'], serveB: [6.72, 1.85, E, 'serve'], hatch: [6.6, -2.3, E, 'tray'],
    sweep0: [3.4, 1.2, E, 'sweep'], sweep1: [10.2, 0.66, E, 'sweep'], sweep2: [2.4, -0.6, S, 'sweep'],
  },
  people: [
    ['trader', [[6.2, 24, ['keeper', 34, 'keeper2', 19, 'casks', 9]]]],
    ['goodwife', [[11.5, 13.6, ['serveA', 7, 'hatch', 6, 'serveB', 7, 'hatch', 9]], [17, 23, ['serveA', 7, 'hatch', 6, 'serveB', 7, 'hatch', 9]]], { carry: 'tray' }],
    ['woman2', [[6.4, 10.4, ['sweep0', 14, 'sweep1', 16, 'sweep2', 12]]]],
    ['docker', [[17.3, 22.4, 'a0']]], ['porter2', [[17.5, 22.5, 'a3']]],
    ['founder', [[17.8, 21.6, 'a2']]], ['collier', [[18.4, 22.2, 'b0']]], ['docker3', [[18.3, 22.1, 'b3']]],
    ['townsman', [[12, 13.2, 'b1'], [18, 21, 'b1']]], ['messenger', [[7, 8.4, 'a4'], [12.2, 13, 'a4']]],
    ['gentleman', [[18.6, 22.8, 'booth0']]], ['lady', [[18.6, 22.8, 'booth1']]],
    ['oldman', [[9.2, 12, 'fire'], [15.5, 21.8, 'fire']]], ['oldman2', [[13.5, 21.2, 'chess0']]], ['man2', [[17.7, 21.3, 'chess1']]],
    ['trader3', [[19, 23.4, 'rail']]],
  ],
};

const SMITHY = {
  door: { x: 12.6, z: -6.95, yaw: N, w: 1.6, h: 2.5 },
  places: {
    great: [-0.33, -15.34, N, 'hammer', { T: 1.02, mark: [0.13, 1.0, -0.86], top: 1.0195 }], small: [2.71, -11.32, 0.12, 'hammer', { T: 0.9, mark: [0.1, 0.85, -0.86], top: 0.87 }], forge: [-0.9, -18.05, N, 'fire'], forge2: [1.7, -18.05, N, 'fire'],
    stone: [8.8, -12.3, W, 'grind'], quench: [4.1, -14.82, N, 'fire'], coal: [8.4, -17.6, N, 'heave', { gives: 1 }], heap: [3.4, -17.6, N, 'heave', { takes: 1 }], floor: [5.4, -14.2, E, 'sweep'],
  },
  people: [
    ['smith', [[6.8, 12, ['great', 46, 'forge', 12]], [13, 19, ['great', 46, 'forge', 12]]], { tool: 'hammer' }],
    ['smith3', [[7, 12.1, ['small', 38, 'forge2', 11, 'small', 30, 'quench', 7]], [13.1, 18.6, ['small', 38, 'forge2', 11, 'small', 30, 'quench', 7]]], { tool: 'hammer' }],
    ['founder2', [[7.6, 12, 'stone'], [13, 18, 'stone']]],
    ['collier2', [[7, 11.8, ['coal', 6, 'heap', 6, 'coal', 7, 'heap', 6, 'floor', 16]], [13, 18.4, ['coal', 6, 'heap', 6, 'coal', 7, 'heap', 6, 'floor', 16]]]],
  ],
};

/* the Furnace House (Session 3584): eight by day, three by night, for a furnace is never let out. The two sides of the run
   have their own men, and the gallery its own */
const FURNACE = {
  door: { x: -17.4, z: -2.5, yaw: S, w: 1.6, h: 2.6 },
  places: {
    mouth: [-1.75, -8.0, -2.5, 'tongs'], lip: [1.8, -8.3, 2.5, 'tongs'], basin: [-5.4, -12.5, S, 'stir'], runner: [-3.2, -11.9, S, 'stir'],
    pigs: [-3.95, -15.6, E, 'heave', { gives: 1 }], stack: [-8.4, -22.9, N, 'heave', { takes: 1 }], sand: [-12.6, -10.2, W, 'sweep'], moulds: [-13.6, -15.9, W, 'stand'],
    anvil: [9.55, -19.5, E, 'tongs'], hearth: [12.0, -24.1, N, 'tongs'], bars: [8.3, -22.0, W, 'stand'], blow: [11.4, -10.2, S, 'stand'], tub: [14.4, -24.7, N, 'heave', { gives: 1 }], coals: [12.6, -24.1, N, 'heave', { takes: 1 }],
    bin: [3.05, -23.9, E, 'heave', { y: 12, gives: 1 }], bin2: [3.05, -21.9, E, 'heave', { y: 12, gives: 1 }], throat: [1.2, -7.3, S, 'heave', { y: 12, takes: 1 }], over: [-1.15, -14.6, W, 'rail', { y: 12, T: 1.05 }], end: [-8.35, -7.4, W, 'rail', { y: 12, T: 1.05 }],
  },
  people: [
    ['founder', [[6.2, 19.6, ['mouth', 34, 'lip', 21, 'mouth', 26]]]], ['founder2', [[6.4, 19.4, ['basin', 31, 'runner', 17]]]],
    ['porter', [[6.5, 19.3, ['pigs', 5, 'stack', 5]]]], ['porter2', [[6.6, 19.2, ['sand', 23, 'moulds', 14]]]],
    ['smith2', [[6.6, 19.4, ['anvil', 41, 'hearth', 9]]]], ['smith', [[6.8, 19.1, ['bars', 13, 'tub', 5, 'coals', 5, 'blow', 17]]]],
    ['collier', [[6.1, 19.5, ['bin', 5, 'throat', 5, 'bin2', 5, 'throat', 5]]]], ['gentleman2', [[8.2, 17.8, ['over', 26, 'end', 21]]]],
    ['smith3', [[19.4, 6.4, ['lip', 29, 'mouth', 33, 'basin', 24]]]], ['collier2', [[19.4, 6.3, ['bin', 6, 'throat', 6, 'bin2', 6, 'throat', 14]]]], ['docker2', [[19.5, 6.5, ['hearth', 19, 'tub', 6, 'coals', 6, 'blow', 22]]]],
  ],
};

const HALL = {
  door: { x: 0, z: 15.66, yaw: N, w: 2.6, h: 3.6 },
  places: {
    post0: [-2.6, 15.0, N, 'post'], post1: [2.6, 15.0, N, 'post'], post2: [-3.4, -4.1, S, 'post'], post3: [3.4, -4.1, S, 'post'],
    ...rows('d', [[-5.2, 6.4, E, 'eat'], [-3.45, 7.1, W, 'talk'], [3.4, 6.7, E, 'talk'], [5.05, 6.2, W, 'eat'], [5.05, 8.1, W, 'drink']], { h: 0.455 }),
    lay0: [-2.85, 1.4, W, 'serve'], lay1: [2.85, 1.0, E, 'serve'], lay2: [2.85, 7.6, E, 'serve'], lay3: [-2.85, 8.3, W, 'serve'], wait: [-9.4, 4.6, E, 'tray'],
    sweep0: [0.4, 6, N, 'sweep'], sweep1: [-0.5, 0.5, N, 'sweep'], sweep2: [9.6, 3, W, 'sweep'],
    hearth: [-12.6, 0.2, W, 'warm'], guardroom: [-18.5, 7.3, 2.68, 'dice', { h: 0.45 }], guardroom2: [-19, 9.45, N, 'dice', { h: 0.45 }],
  },
  people: [
    ['guard', [[0, 24, 'post0']], { guard: 1 }], ['guard', [[0, 24, 'post1']], { guard: 1 }],
    ['guard', [[0, 24, 'post2']], { guard: 1 }], ['guard', [[0, 24, 'post3']], { guard: 1 }],
    ['goodwife3', [[7, 20.5, ['lay0', 9, 'wait', 7, 'lay3', 9, 'wait', 8]]], { carry: 'tray' }],
    ['groom', [[6.6, 11.6, ['sweep0', 17, 'sweep1', 17, 'sweep2', 15]], [13.6, 17.6, ['sweep0', 17, 'sweep1', 17, 'sweep2', 15]], [17.6, 20.4, ['lay1', 9, 'lay2', 9]]]],
    ['clerk', [[12, 13.2, 'd0'], [18, 19.6, 'd0']]], ['clerk2', [[12.1, 13.3, 'd1'], [18.2, 19.6, 'd1']]],
    ['gentleman', [[12.2, 13.4, 'd2'], [18.1, 19.8, 'd2']]], ['townsman2', [[12, 13.1, 'd3'], [18.2, 19.7, 'd3']]],
    ['soldier', [[8, 23, 'guardroom']], { soldier: 1 }], ['soldier', [[8, 23, 'guardroom2']], { soldier: 1 }],
    ['oldman2', [[14, 17, 'hearth']]],
  ],
};

const LIBRARY = {
  door: { x: 0, z: -0.82, yaw: N, w: 1.8, h: 2.8 },
  places: {
    ...rows('r', [[1.8, -14.0, E, 'read'], [3.82, -12.63, W, 'copy'], [-1.6, -12.57, W, 'read'], [-3.77, -11.07, E, 'read'], [3.72, -5.68, W, 'copy'], [1.8, -7.1, E, 'read']], { h: 0.45 }),
    ladder: [7.25, -10.6, E, 'rung', { y: 1.2, on: 'ladder', h: 0, by: [6.5, -10.6] }], ladder2: [7.25, -18.6, E, 'rung', { y: 0.9, on: 'ladder', h: 0, by: [6.5, -18.6] }],
    shelf0: [7.15, -13.6, E, 'shelve', { reach: 1.6 }], shelf1: [-7.15, -9.2, W, 'shelve', { reach: 1.35 }], shelf2: [-7.45, -16.6, W, 'shelve', { reach: 1.7 }], shelf3: [7.0, -6.4, E, 'shelve', { reach: 1.5 }],
    aloft: [7.1, -9, E, 'shelve', { y: 4.2, reach: 1.5 }], aloft2: [7.1, -14.4, E, 'shelve', { y: 4.2, reach: 1.4 }],
  },
  people: [
    ['scholar', [[8.5, 12.2, 'r0'], [13.4, 18.6, 'r0']]], ['clerk2', [[8, 12, 'r1'], [13, 17.6, 'r1']]], ['brother', [[9, 11.6, 'r2'], [14, 17, 'r2']]],
    ['oldwoman', [[10, 12.4, 'r3'], [14.4, 16.6, 'r3']]], ['clerk', [[8.2, 17.8, ['shelf0', 19, 'shelf1', 20, 'shelf3', 16, 'shelf2', 21]]], { carry: 'book' }],
    ['messenger', [[8.6, 12, ['ladder', 44, 'ladder2', 38]], [13, 17.4, ['ladder', 44, 'ladder2', 38]]]], ['scholar2', [[9.4, 21.2, ['aloft', 27, 'aloft2', 31]]], { carry: 'book' }],
    ['lady', [[15, 17.2, 'r5']]], ['townsman', [[17.4, 21, 'r4']]],
  ],
};

const CHAPEL = {
  door: { x: 0, z: -0.95, yaw: N, w: 2, h: 3 },
  places: {
    ...rows('p', [[-1.9, -13.84, N, 'pray'], [2.4, -12.56, N, 'lap'], [1.6, -15.12, N, 'pray'], [-2.7, -18.96, N, 'pray'], [2.8, -20.24, N, 'lap']], { h: 0.46 }),
    kneel: [0, -25.7, N, 'pray', { h: 0, on: 'kneel' }], shrine: [-7.35, -10, W, 'pray', { h: 0, on: 'kneel' }], shrine2: [-7.5, -19.1, W, 'pray'],
    candle0: [3.72, -22.05, N, 'taper', { reach: 1.5 }], candle1: [-3.72, -22.05, N, 'taper', { reach: 1.5 }], candle2: [-7.55, -16.5, W, 'taper', { reach: 1.15 }], candle3: [3.72, -8.35, N, 'taper', { reach: 1.5 }], aisle: [0.1, -10.6, N, 'sweep'],
  },
  people: [
    ['brother', [[6, 21.4, ['candle0', 21, 'candle1', 19, 'candle2', 24, 'candle3', 20]]], { carry: 'taper' }],
    ['widow', [[7, 11.4, 'shrine'], [14, 18.4, 'shrine']]], ['oldwoman2', [[6.6, 9.6, 'p0'], [16.5, 19.4, 'p0']]], ['oldman', [[9.4, 12.6, 'p1'], [17, 20, 'p1']]],
    ['goodwife2', [[8, 10.8, 'p2'], [18, 19.6, 'p2']]], ['docker4', [[18.2, 20.6, 'p3']]], ['man', [[10, 11.6, 'kneel'], [19, 20.8, 'kneel']]], ['townsman2', [[11.8, 14.6, 'p4']]],
  ],
};

const HERALD = {
  door: { x: -5.05, z: 0, yaw: W, w: 1.6, h: 2.6 },
  places: {
    clerk0: [-15.1, 5.7, E, 'tally', { T: 1.1 }], clerk1: [-15.1, -5.7, E, 'tally', { T: 1.1 }], file: [-20.6, -8, W, 'stand'],
    ...rows('desk', [[-19.65, -5.2, E, 'write'], [-19.65, 5.2, E, 'write'], [-19.65, 10.3, E, 'write']], { h: 0.45 }),
    ...rows('w', [[-11.6, 4.2, W, 'lap'], [-11.6, 5.7, W, 'doze'], [-8.3, -4.2, W, 'lap'], [-8.3, -5.6, W, 'lap']], { h: 0.46 }),
    ask: [-13.05, 5.7, W, 'chat', { T: 1.1 }], ask1: [-13.05, -5.7, W, 'stand'], next: [-12.6, 7.2, W, 'stand'],
    up0: [-9.7, 7.65, S, 'write', { h: 0.45, y: 6.86 }], up1: [-2.05, 10, E, 'write', { h: 0.45, y: 6.86 }],
  },
  people: [
    ['clerk', [[8, 12, 'clerk0'], [13, 17, 'clerk0']]], ['clerk2', [[8.2, 12.2, 'clerk1'], [13, 16.8, 'clerk1']]],
    ['scholar2', [[8, 12.4, 'desk0'], [13.2, 18, 'desk0']]], ['scholar', [[9, 12, 'desk1'], [13, 17.4, 'desk1']]],
    ['townsman', [[8.8, 11.6, 'ask'], [13.4, 15, 'ask']]], ['oldman2', [[9, 12, 'w1'], [13.6, 16.4, 'w1']]], ['woman', [[9.4, 11.8, 'w0'], [14, 16, 'w0']]],
    ['trader2', [[8.6, 10.4, 'ask1'], [15, 16.6, 'ask1']]], ['goodwife2', [[10, 12.2, 'w2'], [13.4, 15.4, 'w2']]],
    ['clerk', [[8.4, 18.4, 'up0']]], ['clerk2', [[9, 12, 'up1'], [13, 17.8, 'up1']]],
  ],
};

const SUPPLIES = {
  door: { x: 0.6, z: 0, yaw: E, w: 1.8, h: 2.6 },
  places: {
    count0: [12.6, 2.4, S, 'tally'], count1: [15.2, -8.6, E, 'tally'], count2: [9.4, -4.6, W, 'tally'],
    crate: [15.1, -5.6, E, 'heave', { gives: 1 }], cart: [10.7, -11.0, N, 'heave', { takes: 1 }], crate2: [15.1, -7.2, E, 'heave', { gives: 1 }], pile: [9.1, -5.9, W, 'heave', { takes: 1 }],
    bench: [16.5, 11.75, S, 'oil', { T: 0.86 }],
  },
  people: [
    ['groom2', [[7, 12, ['count0', 28, 'count1', 26, 'count2', 24]], [13, 18, ['count0', 28, 'count1', 26, 'count2', 24]]], { carry: 'ledger' }],
    ['porter', [[7.2, 12, ['crate', 6, 'cart', 6]], [13, 17.6, ['crate', 6, 'cart', 6]]]], ['docker2', [[7.5, 11.8, ['pile', 6, 'crate2', 7]], [13.2, 17.4, ['pile', 6, 'crate2', 7]]]],
    ['soldier', [[8, 12, 'bench'], [13.4, 18.5, 'bench']], { soldier: 1 }],
  ],
};

/* the barracks: twelve of the garrison off their posts, and the cook. Bunks 0 to 9 are lower ones, each a man's own */
const bunk = (x, row, side) => [x, row ? -5.23 : -12.15, row ? N : S, 'sleep', { h: 0.5, on: 'lie', by: [x + side * 0.95, row ? -5.4 : -12] }];   /* got into from the side its gap is on */
const BUNKS = [[-10.3, 0, -1], [-13.2, 1, 1], [-14.7, 0, -1], [-17.6, 1, 1], [-22, 0, 1], [-23.6, 1, -1], [-26.5, 0, 1], [-28.1, 1, -1], [-31, 0, 1], [-35.3, 1, 1]];
const MESS = [[-7.1, -4.2, E, 'eat'], [-5.6, -4.8, W, 'talk'], [-3.9, -1.3, E, 'eat'], [-2.4, -1.9, W, 'talk'], [2.38, -4.4, E, 'talk'], [3.92, -5.0, W, 'eat'], [2.38, -1.2, E, 'eat'], [3.92, -1.8, W, 'talk'], [5.58, -4.6, E, 'eat'], [7.12, -4.0, W, 'drink'], [5.58, -1.5, E, 'drink'], [7.12, -2.0, W, 'eat']];
const DRILL = [17, 18.9, 20.8, 22.7, 24.7];
const meal = (i, late) => [[7 + late, 8.1 + late, 'm' + i], [12 + late, 13.3 + late, 'm' + i], [18 + late, 19.9 + late, 'm' + i]];
const man = (i, more) => ['soldier', [...meal(i, (i * 7 % 12) / 60), ...more], { soldier: 1 }];
const BARRACKS = {
  door: { x: 0, z: 1.75, yaw: N, w: 1.8, h: 2.7 },
  places: {
    ...rows('m', MESS, { h: 0.46 }), ...Object.fromEntries(BUNKS.map((b, i) => ['bunk' + i, bunk(...b)])), ...rows('s', DRILL.map((x) => [x, -5.95, N, 'drill'])),
    pot: [0, -11.05, N, 'stir', { y: 0.07 }], serve: [-0.2, -7.6, S, 'stand'], dice0: [-3.9, -5.4, E, 'dice', { h: 0.46 }], fire0: [-42.4, -7, W, 'warm', { h: 0.46 }], fire1: [-42.3, -10.4, W, 'mend', { h: 0.46 }], aisle: [-20.5, -8.7, W, 'stand'], aisle2: [-9, -8.7, E, 'stand'], judge: [21.8, -4.95, N, 'back'],
  },
  people: [
    man(0, [[8.3, 11.6, 's0'], [14, 17, 's0'], [21.4, 5.6, 'bunk0']]), man(1, [[8.5, 11.7, 's1'], [21.6, 5.8, 'bunk1']]), man(2, [[8.4, 11.5, 's2'], [14, 17.2, 's2'], [21.3, 5.5, 'bunk2']]), man(3, [[8.6, 11.8, 's3'], [21.7, 5.7, 'bunk3']]),
    man(4, [[14, 17.6, 'dice0'], [20.2, 22.4, 'dice0'], [22.5, 6, 'bunk4']]), man(5, [[8.6, 11.8, 'fire0'], [20.1, 21.6, 'fire0'], [21.8, 5.9, 'bunk5']]), man(6, [[8.4, 11.4, 'judge'], [14, 17, 'judge'], [21.5, 5.8, 'bunk6']]), man(7, [[14, 17.4, 'fire1'], [20.2, 21.8, 'fire1'], [21.9, 6, 'bunk7']]),
    man(8, [[21.4, 5.6, 'bunk8']]), man(9, [[14.2, 17.2, 's3'], [21.2, 5.4, 'bunk9']]),
    ['soldier', [...meal(10, 0.05), [21, 5.9, ['aisle', 25, 'aisle2', 25]]], { soldier: 1 }], ['soldier', [...meal(11, 0.1), [22.6, 5, 'fire0']], { soldier: 1 }],
    ['trader2', [[6, 13.4, ['pot', 38, 'serve', 9]], [16.8, 20, ['pot', 38, 'serve', 9]]]],
  ],
};

const OLDHOUSE = {
  door: { x: 5.37, z: 2.7, yaw: W, w: 1.12, h: 2.3 },
  places: {
    frame: [-0.75, 0.41, N, 'dip'], vat: [-0.7, 1.7, S, 'stir'], bench: [-4.35, 0.4, W, 'mend', { h: 0.46 }], counter: [1.95, -0.4, W, 'stand'], shop: [0.5, -0.4, E, 'wipe', { T: 1.0 }],
    wheel: [-1.85, 1.35, 0.9, 'spin', { h: 0.45, y: 3.35 }], table0: [3.35, -0.1, E, 'eat', { h: 0.45, y: 3.35 }], table1: [4.05, 0.95, N, 'eat', { h: 0.45, y: 3.35 }], box: [1.57, 3.3, E, 'sleep', { h: 0.55, on: 'lie', y: 3.35, by: [1.6, 2.3] }], bed: [-3.67, 3.35, E, 'sleep', { h: 0.5, on: 'lie', y: 6.7, by: [-3.3, 1.2] }],
  },
  people: [
    ['trader2', [[6.4, 12, ['frame', 41, 'vat', 13]], [12.9, 18.6, ['frame', 41, 'vat', 13]], [12, 12.8, 'table0'], [18.7, 19.8, 'table0'], [21.4, 6, 'box']]],
    ['oldwoman', [[8, 12, 'wheel'], [13, 18.4, 'wheel'], [12, 12.9, 'table1'], [18.7, 20, 'table1'], [21, 6.6, 'bed']]],
    ['boy', [[8.6, 11.8, 'bench'], [13.4, 17, 'bench']]], ['goodwife2', [[9.6, 10.4, 'counter'], [15, 15.6, 'counter']]],
  ],
};

const FINEHOUSE = {
  door: { x: -4.85, z: 3.3, yaw: N, w: 1.1, h: 2.3 },
  places: {
    dine0: [-3.55, -1.85, E, 'eat', { h: 0.46 }], dine1: [0.55, -1.85, W, 'eat', { h: 0.46 }], dine2: [-1.5, -0.43, N, 'serve'],
    sofa0: [-1, -1.6, E, 'mend', { h: 0.44, y: 3.741 }], sofa1: [2.35, -2.1, W, 'lap', { h: 0.44, y: 3.741 }], harp: [-2.75, -3.45, 2.13, 'harp', { h: 0.46, y: 3.741 }], chess: [-4.2, -0.7, E, 'game', { h: 0.45, y: 3.741 }],
    bed0: [2.3, -0.75, N, 'sleep', { h: 0.62, on: 'lie', y: 7.367, by: [1.3, -0.9] }], bed1: [3.2, -0.75, N, 'sleep', { h: 0.62, on: 'lie', y: 7.367, by: [2.7, -2.2] }], sweep: [-1.8, 0.6, W, 'sweep'],
  },
  people: [
    ['gentleman', [[7.4, 8.6, 'dine0'], [12, 13, 'dine0'], [18.4, 19.8, 'dine0'], [13.2, 14.4, 'chess'], [19.9, 22, 'sofa1'], [22.4, 7, 'bed0']]],
    ['lady', [[7.5, 8.6, 'dine1'], [12, 13.1, 'dine1'], [18.4, 19.8, 'dine1'], [9, 11.7, 'sofa0'], [14, 17.6, 'harp'], [19.9, 22, 'sofa0'], [22.5, 7.2, 'bed1']]],
    ['goodwife', [[8.7, 11.4, 'sweep'], [12.1, 12.8, 'dine2'], [18.5, 19.6, 'dine2']]],
  ],
};

/* The Lake Gate's watch: seven, three of them by night (Session 3585). The two watches change at about half past six, morning and
   evening: whoever has done goes to the beds in the east tower or home by the guardroom's door. That tower's middle is x 13.5;
   the winding room's floor is at 20 and the lookouts' at 26.5 */
const gateBed = (b) => { const a = b * Math.PI / 180; return [13.5 + 4.08 * Math.sin(a), 4.08 * Math.cos(a), a, 'sleep', { h: 0.47, on: 'lie', y: 20, by: [13.5 + 3.55 * Math.sin(a - 0.29), 3.55 * Math.cos(a - 0.29)] }]; };
const LAKEGATE = {
  door: { x: -6, z: -10, yaw: W, w: 1.6, h: 2.75 },
  places: {
    dice0: [-7.07, -14.24, S, 'dice', { h: 0.46 }], dice1: [-7.07, -12.46, N, 'dice', { h: 0.46 }], fire: [-9.9, -10.2, 1.2, 'warm'],
    axle: [4.1, -3.7, S, 'oil', { y: 20, T: 1.2 }], bench: [0.2, -6.7, N, 'mend', { y: 20 }], bed0: gateBed(20), bed1: gateBed(58),
    slit: [15.05, 2.7, S - 0.52, 'back', { y: 26.5 }], log: [13.95, -3.0, N, 'write', { y: 26.5, T: 0.78 }],
  },
  people: [
    ['soldier', [[6.6, 18.5, 'dice0'], [21, 6.2, 'bed0']], { soldier: 1 }], ['soldier', [[6.7, 18.6, 'dice1']], { soldier: 1 }],
    ['soldier', [[7, 12.2, ['axle', 48, 'bench', 40]], [12.9, 18.4, ['axle', 48, 'bench', 40]], [12.2, 12.9, 'fire']], { soldier: 1 }],
    ['soldier', [[6.4, 18.4, ['slit', 80, 'log', 25]]], { soldier: 1 }],
    ['soldier', [[18.4, 6.4, ['slit', 80, 'log', 25]], [7.2, 15.2, 'bed1']], { soldier: 1 }], ['soldier', [[18.6, 6.5, 'dice0']], { soldier: 1 }], ['soldier', [[18.5, 6.6, 'dice1']], { soldier: 1 }],
  ],
};

export const CAST = { 'iron-inn': INN, 'iron-smithy': SMITHY, 'iron-keep': HALL, 'iron-library': LIBRARY, 'iron-chapel': CHAPEL, 'iron-herald': HERALD, 'iron-supplies': SUPPLIES, 'iron-barracks': BARRACKS, 'iron-oldhouse': OLDHOUSE, 'iron-finehouse': FINEHOUSE, 'iron-furnace': FURNACE, 'iron-lakegate': LAKEGATE };
