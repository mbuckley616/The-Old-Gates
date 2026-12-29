/* Ironhaven's townsfolk, the paper half (Session 3566): the ways they walk, the places they go and the day each has.
   Numbers and tables only: nothing here draws, and nothing is saved. `ironhaven-folk-crowd.js` makes bodies of it.
   Region coordinates, metres, north -z; hours are the game's (`G.sky.hour`, a hundred seconds of play each, so that a
   walker covers about 125 m in one). Unnamed, every one; every hour, place and trade is a first guess. */

/* ---------------- the ways ----------------
   Each [name, points, how wide a walker may use]. The numbers are the streets the city's pieces report (Sessions 3545 and 3552 to
   3555), narrowed to what is clear of lamps, steps and carts. Two that cross are joined where they cross; one that ends within
   `JOIN` of another is joined to it there. A walker keeps to the right of a way, some closer to its middle than others */
export const JOIN = 7.5;
export const WAYS = [
  // the King's Way, the lanes behind its houses, the square
  ['way', [[0, -58], [0, -78], [0, -99]], 5], ['way2', [[0, -99], [0, -300]], 8.4], ['gate', [[-30, -100.8], [30, -100.8]], 4.4],
  ['lane-w', [[-24.6, -101], [-24.6, -188.5], [-32.5, -192.6], [-32.5, -298]], 2.6], ['lane-e', [[24.6, -101], [24.6, -188.5], [32.5, -192.6], [32.5, -298]], 2.6],
  ['cross', [[-80, -300], [80, -300]], 6.4], ['square', [[0, -300], [0, -350]], 14], ['square-w', [[-41, -300], [-41, -380], [-62.5, -383]], 4], ['square-e', [[41, -300], [41, -380]], 4],
  ['stair-foot', [[-41, -375.5], [-11, -373.6], [11, -373.6], [41, -375.5]], 2.4], ['square-n', [[0, -343], [-8.6, -350], [-9, -373.6]], 2] /* clear of the statue's two guards */,
  // the quays, outside the Lake Gate
  ['quay-e', [[0, -66], [60, -69], [109.5, -70], [160, -76]], 5], ['quay-w', [[0, -66], [-60, -68], [-112, -62], [-160, -62]], 5], ['mole', [[109.5, -70], [110.6, -55], [111.6, -38], [112, -33]], 1.6], ['landing-w', [[-88, -64.6], [-90, -54]], 3],
  // Low Town
  ['under-w', [[-30, -92.6], [-112, -96.4], [-184, -100.3]], 3.4], ['under-e', [[30, -92.6], [78, -94.6], [184, -100.3]], 3.4], ['under-n', [[24.6, -100.8], [30, -94]], 3], ['under-nw', [[-24.6, -100.8], [-30, -94]], 3],
  ['main-w', [[-147, -98], [-146, -101], [-135, -130], [-121.5, -160], [-110, -190.2], [-109, -194.4]], 5.6], ['main-e', [[147, -98], [146, -101], [135, -130], [121.5, -160], [110, -190.2], [109, -194.4]], 5.6],
  ['north-w', [[-32.5, -192.6], [-45, -192.4], [-52, -194.4], [-185, -194.6]], 3.6], ['north-e', [[32.5, -192.6], [45, -192.4], [52, -194.4], [185, -194.6]], 3.6],
  ['mid-e', [[25, -131.6], [84, -131.6], [137, -134], [185, -131.6]], 3.4], ['mid-w', [[-135, -130], [-184, -129.6]], 2],
  ['back-w', [[-24.6, -164], [-122, -164], [-184, -164.8]], 2.4], ['back-e', [[24.6, -163], [90, -161.8], [128, -163.8], [184, -162.6]], 2.4],
  ['alley-1', [[-76.2, -194], [-76.2, -164]], 1], ['alley-2', [[85.8, -194], [85.8, -131.6]], 1], ['alley-3', [[109.8, -133], [109.8, -97]], 1], ['alley-5', [[-164.3, -164], [-164.3, -130]], 1],
  // the market place: along behind the stalls, up the two aisles between them, and round the cross
  ['mk-way', [[-133.5, -130], [-110, -130]], 2.8], ['mk-east', [[-42.4, -130], [-24.6, -130]], 2.8],
  ['mk-w', [[-110, -112.4], [-110, -144]], 1.4], ['mk-e', [[-42.4, -112.4], [-42.4, -144]], 1.4], ['mk-s', [[-113.5, -112.4], [-42.4, -112.4]], 1.2], ['mk-n', [[-110, -143.9], [-42.4, -143.9]], 1],
  ['mk-a', [[-110, -118.5], [-42.4, -118.5]], 1], ['mk-b', [[-110, -137.3], [-42.4, -137.3]], 1], ['mk-c', [[-110, -124.3], [-82, -124.3], [-76, -123.1], [-70, -124.3], [-42.4, -124.3]], 0.8], ['mk-d', [[-110, -131.8], [-82, -131.8], [-76, -132.9], [-70, -131.8], [-42.4, -131.8]], 0.8],
  ['mk-x', [[-76, -112.4], [-76, -118.5]], 4], ['mk-x2', [[-78, -118.5], [-78.4, -122.9]], 1], ['mk-x3', [[-78.4, -132.8], [-78, -143.9]], 3], ['mk-u', [[-82, -124.3], [-82, -131.8]], 1.6], ['mk-v', [[-70, -124.3], [-70, -131.8]], 1.6],
  ['mk-sw', [[-114.2, -112.4], [-114.2, -97]], 2.6], ['mk-se', [[-42.9, -112.4], [-42.6, -111.2], [-41.45, -110.5], [-40.3, -109.3], [-38.4, -106.4]], 0], ['mk-se2', [[-38.4, -106.4], [-36.4, -93.4]], 3], ['hall-e', [[-49, -143.9], [-51.7, -146], [-51.7, -164]], 0.6],
  // the Hammers
  ['smiths', [[-78, -300], [-228, -300]], 5], ['hammer-n', [[-118.4, -300], [-118.4, -410], [-133, -414]], 4], ['hammer-s', [[-118, -194.6], [-118, -300]], 4], ['chain', [[-118, -232.4], [-53, -232.4]], 3], ['cinder', [[-84.2, -194.6], [-84.2, -300]], 2.6], ['back-h', [[-56.4, -194.6], [-56.4, -300]], 2],
  ['yard-in', [[-159.5, -194.6], [-159.5, -212]], 2], ['yard-1', [[-159.5, -212], [-164, -222], [-164, -240]], 4], ['yard-2', [[-190, -228.4], [-172, -228.4], [-164, -230], [-146, -230]], 1.6],
  // the Garrison
  ['avenue', [[110, -194.6], [110, -300]], 5], ['g-lane', [[48.4, -194.6], [48.4, -300]], 3], ['row1', [[48.4, -224], [110, -224]], 3.4], ['row1b', [[110, -224], [122, -225], [126.5, -228.5], [129.5, -234], [214, -234.5]], 2.2], ['row2', [[48.4, -252], [228, -252]], 3.4], ['row3', [[48.4, -282], [230, -282]], 2.6],
  ['g-cross', [[78, -300], [236, -300]], 3.6], ['foot', [[99, -300], [99.6, -386], [101, -437], [104, -441], [186, -441]], 2], ['g-back', [[99.6, -388], [222, -388]], 4], ['stables', [[101, -413], [190, -413]], 6],
  // the Close
  ['close-1', [[-62.5, -383], [-70, -402], [-82, -425], [-133, -425]], 4], ['close-2', [[-133, -414], [-133, -425], [-135, -462], [-146, -484]], 4], ['porch', [[-133, -414], [-141, -411], [-178, -411], [-178, -450]], 3], ['court', [[-134.8, -462], [-94, -462.2], [-91.4, -462], [-91.2, -425]], 3],
  ['garden', [[-112, -425], [-111.9, -431.5], [-111.9, -438.3], [-109, -441.1], [-108.3, -443], [-109, -444.8], [-111.9, -447.6], [-111.9, -455.6], [-120.6, -455.7], [-121.8, -457], [-121.8, -462]], 0.4],
  // the greens under the wall
  ['green-e', [[184, -131.6], [193, -131.6], [203.6, -134.6]], 1.6], ['green-e2', [[184, -172.6], [200, -172.4], [213, -174]], 1.2], ['green-e3', [[185, -100.3], [190, -101.5], [207, -131.5], [221.5, -160], [231, -180]], 1.4], ['alley-6', [[184, -162.6], [187, -167], [187.5, -194.6]], 1],
  ['green-w', [[-184, -130], [-190, -129.9], [-194.4, -129.3], [-195.6, -129.2]], 0.8], ['green-w2', [[-184, -164.8], [-194, -165.6], [-200.6, -169.5], [-201.5, -177.5]], 1.4], ['alley-7', [[-186.5, -194.6], [-187, -164.9]], 1],
];

/* floors that stand well over the land under them, for one put down there and not walked to it: x from, to, z from, to, about how high */
export const DECKS = [[-165, 165, -72, -28, 219.2], [-127.2, -116.8, -466, -463.9, 249.6]];   /* the bridge; the double stair at the Guild's door */

/* ---------------- the stalls ----------------
   Where each of the market's twenty-four stands: the numbers and the roll of `ironhaven-lowtown-props.js` (`ROWS`, `AT`,
   `hash`), so a stall's keeper is behind its own counter. `look`: +1 its counter is to the south. `free`: the side with no cask on it */
const roll = (i, k) => { let h = Math.imul(i * 7919 + k * 104729 + 35466, 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
export const STALLS = [[-115.5, -1], [-121.5, 1], [-134.5, -1], [-140.2, 1]].flatMap(([z, look], r) => [-104, -97, -90, -62, -55, -48].map((x, k) => { const i = r * 6 + k; return { x: x + (roll(i, 5) - 0.5) * 1.3, z: z + (roll(i, 6) - 0.5) * 0.7, look, free: roll(i, 3) < 0.5 ? 1 : -1 }; }));

/* what the stall of a number has on it: 0 fruit, 1 loaves, 2 cloth, 3 pots, 4 sacks (world/ironhaven-sellers.js; Session 3798) */
export const stallKind = (i) => Math.floor(roll(i, 2) * 5);

/* ---------------- the places ----------------
   { x, z, to: [x, z] looked at there, or `yaw`; via: the points between it and the nearest way, from the place outward; hide: gone indoors; clear: so many metres of `via` from it are kept to as they are drawn, bent round nothing (a stair with a parapet) } */
const S = Math.PI, N = 0;   /* a body faces (-sin yaw, -cos yaw) */
export const PLACES = {
  // great doors: they go in and are gone
  inn: { x: 59.74, z: -101.8, y: 222.61, hide: true, via: [[59.74, -98.4], [60.2, -97.2]], leaf: { x: 59.74, z: -100.75, y: 222.61, yaw: 0, w: 0.92, h: 2.85, paint: [0.09, 0.045, 0.02] } },
  guild: { x: -122, z: -466.9, y: 249.48, hide: true, clear: 8.2, via: [[-122, -465], [-119.4, -464.95], [-116.2, -464.95], [-115.2, -462.6]], leaf: { x: -122, z: -465.8, y: 249.48, yaw: 0, w: 1.9, h: 2.6, paint: [0.09, 0.045, 0.02] } },   /* the great door, which opens on the library: up the east flight of its double stair (Session 3579) */
  // before the inn at dusk, on its flags
  'inn-a': { x: 66.4, z: -98.2, to: [68, -98.9] }, 'inn-b': { x: 67.9, z: -98.9, to: [66.4, -98.2] }, 'inn-c': { x: 67.6, z: -97.4, to: [67, -98.6] }, 'inn-d': { x: 54, z: -98.4, to: [55.3, -98] }, 'inn-e': { x: 55.3, z: -97.9, to: [54, -98.4] }, 'inn-f': { x: 72.4, z: -99.6, yaw: S, via: [[74.4, -99.4], [74.4, -97]] }, 'inn-h': { x: 51, z: -97.6, yaw: S - 0.2 }, 'inn-g': { x: 46.4, z: -99.2, yaw: S - 0.4 },
  'inn-i': { x: 62.8, z: -96.2, to: [63.9, -96.7] }, 'inn-j': { x: 63.9, z: -96.8, to: [62.8, -96.2] },
  // about the open middle of the market
  'mid-a': { x: -69.6, z: -116.4, to: [-68.5, -115.8] }, 'mid-b': { x: -68.5, z: -115.7, to: [-69.6, -116.4] }, 'mid-c': { x: -83.4, z: -121.2, to: [-82.4, -120.5] }, 'mid-d': { x: -82.4, z: -120.4, to: [-83.4, -121.2] },
  // the market cross, and its steps to sit on
  'cross-a': { x: -72.1, z: -130.2, to: [-71, -129.2] }, 'cross-b': { x: -71, z: -129.2, to: [-72.1, -130.2] }, 'cross-c': { x: -80.6, z: -126.6, to: [-81.2, -127.9] }, 'cross-d': { x: -81.2, z: -128, to: [-80.6, -126.6] },
  'steps-a': { x: -74.75, z: -125.2, yaw: S + 0.42, sit: true, via: [[-74.2, -123.6]] }, 'steps-b': { x: -77.25, z: -125.2, yaw: S - 0.42, sit: true, via: [[-77.8, -123.6]] },
  // the King's Way and the square
  'sq-a': { x: -14, z: -352, to: [0, -362] }, 'sq-b': { x: -12.4, z: -351.2, to: [0, -362] }, 'sq-c': { x: 15, z: -340, to: [16.3, -339.2] }, 'sq-d': { x: 16.3, z: -339.2, to: [15, -340] }, 'sq-e': { x: 35.2, z: -322, yaw: -S / 2, sit: true, via: [[38, -322]] }, 'sq-f': { x: -20, z: -318, yaw: -0.6 },
  'kw-a': { x: 5.6, z: -170, to: [9, -170.4] }, 'kw-b': { x: -5.6, z: -214, to: [-9, -214] }, 'kw-e': { x: -5.4, z: -246, to: [-9, -246] }, 'kw-f': { x: 5.6, z: -196.6, to: [9, -196.6] }, 'kw-g': { x: -5.6, z: -178, to: [-9, -178] }, 'kw-c': { x: 4.9, z: -262, to: [4.6, -263.4] }, 'kw-d': { x: 4.6, z: -263.4, to: [4.9, -262] }, 'gate-in': { x: -18, z: -99.4, to: [-10, -104] },
  // more shop windows up both sides of the King's Way, and two places to stand and talk on it
  'kw-h': { x: 5.6, z: -124.6, to: [9, -124.6] }, 'kw-i': { x: -5.6, z: -131, to: [-9, -131] }, 'kw-j': { x: 5.6, z: -144.4, to: [9, -144.4] }, 'kw-k': { x: -5.6, z: -153, to: [-9, -153] }, 'kw-l': { x: 5.6, z: -210, to: [9, -210] }, 'kw-m': { x: 5.6, z: -226, to: [9, -226] }, 'kw-n': { x: -5.6, z: -233, to: [-9, -233] }, 'kw-o': { x: 5.6, z: -242, to: [9, -242] }, 'kw-p': { x: -5.6, z: -274, to: [-9, -274] }, 'kw-q': { x: 5.6, z: -281, to: [9, -281] },
  'kw-r': { x: -5.0, z: -140.2, to: [-5.6, -141.4] }, 'kw-s': { x: -5.6, z: -141.5, to: [-5.0, -140.2] }, 'kw-t': { x: 4.8, z: -186.6, to: [5.5, -187.8] }, 'kw-u': { x: 5.5, z: -187.9, to: [4.8, -186.6] },
  // the quays: the timber and the casks by the west crane, the mole and its boats
  'q-stack': { x: -92, z: -52.8, to: [-90.5, -51], via: [[-90, -55]] }, 'q-casks': { x: -115.4, z: -50, to: [-116.6, -48.6], via: [[-113, -54], [-112, -60]] }, 'q-crane': { x: -101.4, z: -49.4, to: [-101.6, -44.9], via: [[-104, -56], [-104, -62]] }, 'q-mole': { x: 112.4, z: -34, to: [116, -30] }, 'q-mole2': { x: 109.8, z: -46, to: [107, -44], via: [[111.2, -46]] }, 'q-edge': { x: 42, z: -58.6, yaw: S, via: [[42, -64]] }, 'q-edge2': { x: -30, z: -57, yaw: S, via: [[-30, -64]] }, 'q-timber': { x: 86.4, z: -67.4, to: [86.4, -65], via: [[86.4, -69]] },
  'q-r': { x: 24, z: -58.6, yaw: S, via: [[24, -64]] }, 'q-s': { x: -52, z: -58.4, yaw: S, via: [[-52, -64]] }, 'q-t': { x: 54, z: -64.6, to: [55.2, -64.2] }, 'q-u': { x: 55.3, z: -64.2, to: [54, -64.6] }, 'q-v': { x: -43.4, z: -63.2, to: [-44.6, -62.8] }, 'q-w': { x: -44.7, z: -62.8, to: [-43.4, -63.2] }, 'q-x': { x: -136, z: -58.4, yaw: S, via: [[-136, -61]] }, 'q-y': { x: 128, z: -66.4, yaw: S, via: [[128, -70]] }, 'q-z': { x: 72, z: -60, yaw: S, via: [[72, -67]] },
  // the ironworks
  'arm-1': { x: -104.76, z: -312.57, yaw: S, via: [[-106.4, -312], [-106.4, -303]] }, 'arm-2': { x: -97.56, z: -312.57, yaw: S, via: [[-99.2, -312], [-99.2, -303]] }, 'arm-3': { x: -90.36, z: -312.57, yaw: S, via: [[-92, -312], [-92, -303]] },
  'y-ore': { x: -164.8, z: -214.8, to: [-171, -213.6] }, 'y-coal': { x: -151.1, z: -213.9, to: [-148, -213], via: [[-157, -213.9]] }, 'y-hammer': { x: -176, z: -227.4, to: [-181, -225] }, 'y-talk': { x: -175, z: -226.2, to: [-176, -227.4] }, 'y-rest': { x: -156.4, z: -225.6, yaw: 1.2 }, 'y-pigs': { x: -170.2, z: -236.6, to: [-172, -239] }, 'y-pile': { x: -149, z: -233.6, to: [-150.4, -231.6] },
  'smiths-a': { x: -128.6, z: -303.6, to: [-129.8, -303] }, 'smiths-b': { x: -129.9, z: -302.9, to: [-128.6, -303.6] }, 'anvil-a': { x: -98.6, z: -290.4, to: [-101, -287] },
  // the Close
  'gd-a': { x: -110.4, z: -434.6, to: [-107.4, -434.6] }, 'gd-b': { x: -118, z: -455.5, to: [-116, -452.6] }, 'close-a': { x: -128, z: -462.4, to: [-126.7, -463] }, 'close-b': { x: -126.7, z: -463.1, to: [-128, -462.4] }, 'graves2': { x: -149.6, z: -468.4, to: [-150.4, -470], via: [[-147, -466.8], [-140.4, -465]] }, 'graves': { x: -152, z: -466.6, to: [-153.6, -468.6], via: [[-147, -466.8], [-140.4, -465]] }, 'porch-a': { x: -150, z: -412.8, to: [-160, -416] },
  // the stables and the stores
  'st-a': { x: 128, z: -418.4, to: [128, -421] }, 'st-b': { x: 158, z: -407.6, to: [158, -404] }, 'store-b': { x: 158, z: -232.8, to: [156.4, -232] }, 'store-a': { x: 156.4, z: -232, to: [152, -229] },
  // the greens: the wash house's two tanks, the lines, the beds, the rope walk, the pigs
  'w-1': { x: 217.4, z: -173.5, yaw: N, via: [[216, -173.5], [215.45, -174.3], [214.8, -174.9], [213.6, -174.8]] }, 'w-2': { x: 219.6, z: -173.5, yaw: N, via: [[216, -173.5], [215.45, -174.3], [214.8, -174.9], [213.6, -174.8]] }, 'w-3': { x: 218.6, z: -173.45, yaw: S, via: [[216, -173.5], [215.45, -174.3], [214.8, -174.9], [213.6, -174.8]] }, 'lines-a': { x: 205, z: -177.4, yaw: N, via: [[205, -174.6]] }, 'lines-b': { x: 198.4, z: -181.4, yaw: N, via: [[198.6, -175]] },
  'bed-a': { x: 198.9, z: -156.6, to: [198.9, -154], via: [[193.9, -158.7], [190.4, -158.7], [190.2, -171.6]] }, 'bed-b': { x: 206.8, z: -160.8, to: [206.8, -164], via: [[193.9, -158.7], [190.4, -158.7], [190.2, -171.6]] },
  'rope-a': { x: -203.6, z: -140.4, to: [-207, -138.8], via: [[-201.6, -136.4], [-199.9, -132.8], [-198.4, -131], [-196.9, -130], [-195.6, -129.3]] }, 'rope-b': { x: -197.2, z: -128.2, to: [-199.4, -126.8] }, 'pigs-a': { x: -201.2, z: -181.2, to: [-196.5, -181], via: [[-201.4, -178]] },
};
STALLS.forEach((s, i) => {
  const y = s.look > 0 ? S : N, x = s.x + s.free * 0.35, side = s.x + s.free * 2.95;
  PLACES['keep' + i] = { x, z: s.z - s.look * 0.55 /* (between the counter and the shelf behind: at 0.74 the shelf went through their backs; Session 3797) */, yaw: y, via: [[side, s.z - s.look * 0.55], [side, s.z - s.look * 2.3]] };
  for (const [k, e] of [['a', -0.75], ['b', 0.75]]) PLACES['buy' + i + k] = { x: s.x + e, z: s.z + s.look * 1.82, yaw: y + S };   /* the customer's side of the counter */
});
/* the ways through the market pass behind the stalls: from a counter's front the nearest way is the aisle, and from its back the lane */

/* ---------------- who they are ----------------
   [home (a district's letter and its house's number, `D.houses`), the look's name (`LOOKS`, ironhaven-folk-body.js), the day, more].
   The day: [hour it leaves, for where, what it does there]. Between the last and the first it is at home, so the last leg is always home. `carry`: what it has in hand or
   on its back as it walks. `with`: walks beside another, on their legs a little behind them */
const T = (h, i, look, ...more) => [h, look, [[6.6 + (i % 5) * 0.14, 'keep' + i, 'arms'], [13.6 + (i % 7) * 0.13, 'home'], ...more]];
export const PEOPLE = [
  /* the market's keepers: at their stalls from seven, gone by the middle of the afternoon */
  T('l0', 1, 'trader', [17.1, 'inn'], [21.4, 'home']), T('l19', 2, 'goodwife'), T('l2', 3, 'trader2', [17.2, 'inn-a', 'talk'], [20.0, 'inn'], [22.6, 'home']), T('l4', 4, 'oldwoman'), T('l5', 7, 'goodwife2'), T('l28', 9, 'trader3', [17.7, 'inn'], [22.0, 'home']),
  T('l12', 13, 'baker'), T('l25', 15, 'goodwife3'), T('l47', 16, 'trader4', [17.3, 'inn-b', 'talk'], [20.2, 'inn'], [22.4, 'home']), T('l30', 20, 'trader5'), T('l29', 21, 'woman'), T('l8', 14, 'oldman'),
  /* who buys: they go from stall to stall, then home with it */
  ['l46', 'woman2', [[8.6, 'buy2a', 'look'], [9.3, 'buy7a', 'look'], [9.9, 'cross-a', 'talk'], [10.9, 'buy15b', 'look'], [11.6, 'home'], [16.2, 'kw-d', 'look'], [17.2, 'home']], { carry: 'basket' }],
  ['l49', 'goodwife2', [[8.9, 'buy3b', 'look'], [9.7, 'cross-b', 'talk'], [11.0, 'buy16a', 'look'], [11.9, 'home']], { carry: 'basket' }],
  ['l51', 'man', [[9.0, 'buy1b', 'look'], [9.6, 'buy13a', 'look'], [10.4, 'buy20a', 'look'], [11.4, 'home'], [17.1, 'inn-c', 'arms'], [19.6, 'inn'], [22.2, 'home']], { carry: 'sack' }],
  ['l53', 'oldman2', [[8.4, 'steps-a', 'sit'], [12.4, 'home'], [14.8, 'steps-a', 'sit'], [17.2, 'home']], { old: true, carry: 'stick' }],
  ['l39', 'goodwife3', [[8.7, 'buy21a', 'look'], [9.5, 'buy14b', 'look'], [10.2, 'buy9b', 'look'], [11.2, 'home'], [15.4, 'kw-c', 'talk'], [16.8, 'home']], { carry: 'basket' }],
  ['l45', 'woman3', [[9.1, 'buy4a', 'look'], [9.8, 'buy16b', 'look'], [10.7, 'buy2b', 'look'], [11.5, 'home']], { carry: 'basket' }],
  ['l36', 'man2', [[8.5, 'buy13b', 'look'], [9.2, 'cross-c', 'talk'], [11.3, 'home'], [17.0, 'inn-d', 'talk'], [19.4, 'inn'], [21.9, 'home']], {}],
  ['l35', 'townsman', [[8.3, 'buy15a', 'look'], [9.1, 'cross-d', 'talk'], [11.2, 'home'], [17.1, 'inn-e', 'talk'], [19.4, 'inn'], [22.1, 'home']], {}],
  ['l102', 'oldwoman2', [[8.8, 'steps-b', 'sit'], [11.1, 'buy21b', 'look'], [11.8, 'home']], { old: true }],
  ['l20', 'goodwife', [[8.2, 'buy20b', 'look'], [9.0, 'buy14a', 'look'], [10.0, 'buy4b', 'look'], [10.9, 'home']], { carry: 'basket' }],
  ['l41', 'porter', [[8.6, 'buy7b', 'look'], [12.0, 'q-casks', 'lift'], [17.0, 'home'], [19.0, 'inn'], [22.4, 'home']], { carry: 'sack' }],
  ['l32', 'porter2', [[8.0, 'buy3a', 'look'], [9.3, 'buy1a', 'look'], [10.4, 'buy9a', 'look'], [11.8, 'home'], [15.4, 'kw-a', 'look'], [17.4, 'home']], { carry: 'yoke' }],
  /* and more who come of a morning, so that the market is full by half past nine */
  T('l1', 8, 'trader2', [17.4, 'inn'], [21.8, 'home']), T('l3', 10, 'woman3'),
  ['l6', 'woman', [[8.2, 'mid-a', 'talk'], [10.6, 'buy8a', 'look'], [11.5, 'home']], { carry: 'basket' }],
  ['l7', 'goodwife', [[8.3, 'mid-b', 'talk'], [10.7, 'buy9b', 'look'], [11.6, 'home'], [16.4, 'kw-b', 'look'], [17.6, 'home']], { carry: 'basket' }],
  ['l9', 'townsman2', [[8.6, 'mid-c', 'talk'], [11.0, 'home'], [17.2, 'inn-i', 'talk'], [19.8, 'inn'], [22.3, 'home']], {}],
  ['l10', 'man2', [[8.7, 'mid-d', 'talk'], [11.2, 'home'], [17.3, 'inn-j', 'talk'], [20.0, 'inn'], [22.6, 'home']], { carry: 'sack' }],
  ['l11', 'woman2', [[8.4, 'buy8b', 'look'], [9.5, 'buy9a', 'look'], [10.5, 'buy20b', 'look'], [11.5, 'home']], { carry: 'basket' }],
  /* children: one with its mother, two who stand before the statue in the King's Square of a morning and at the market cross later (and a small boy with his father, last in the list) */
  ['l46', 'girl', [], { with: 'l46', child: true }], ['l101', 'boy', [[9.0, 'sq-a', 'look'], [10.6, 'sq-b', 'look'], [13.2, 'home'], [15.0, 'cross-c', 'arms'], [15.9, 'cross-a', 'talk'], [17.0, 'home']], { child: true }], ['l98', 'girl2', [[9.2, 'sq-b', 'talk'], [10.6, 'sq-a', 'talk'], [13.3, 'home'], [15.1, 'cross-d', 'arms'], [15.9, 'cross-b', 'talk'], [17.0, 'home']], { child: true }],
  /* dockers on the quays */
  ['l161', 'docker', [[6.2, 'q-crane', 'lift'], [9.2, 'q-casks', 'lift'], [12.0, 'q-edge2', 'arms'], [13.0, 'q-crane', 'lift'], [16.6, 'home'], [17.7, 'inn'], [22.8, 'home']], { carry: 'sack' }],
  ['l163', 'docker2', [[6.4, 'q-mole', 'lift'], [9.6, 'q-mole2', 'lift'], [12.2, 'q-edge', 'arms'], [13.2, 'q-mole', 'lift'], [17.3, 'inn-f', 'arms'], [19.8, 'inn'], [23.0, 'home']], { carry: 'sack' }],
  ['l164', 'docker3', [[6.6, 'q-timber', 'lift'], [10.0, 'q-mole', 'arms'], [13.4, 'q-timber', 'lift'], [16.4, 'home'], [18.1, 'inn'], [22.5, 'home']], {}],
  ['l165', 'docker4', [[6.3, 'q-stack', 'arms'], [7.6, 'q-edge2', 'arms'], [9.0, 'q-stack', 'lift'], [15.8, 'home']], {}],
  /* the ironworks */
  ['h16', 'smith', [[6.5, 'arm-1', 'hammer'], [12.0, 'smiths-a', 'talk'], [13.0, 'arm-1', 'hammer'], [17.6, 'home']], { tool: 'hammer' }],
  ['h12', 'smith2', [[6.7, 'arm-2', 'hammer'], [12.1, 'smiths-b', 'talk'], [13.1, 'arm-2', 'hammer'], [17.4, 'home']], { tool: 'hammer' }],
  ['h66', 'smith3', [[6.9, 'arm-3', 'hammer'], [12.3, 'anvil-a', 'arms'], [13.2, 'arm-3', 'hammer'], [17.8, 'home']], { tool: 'hammer' }],
  ['h5', 'collier', [[6.1, 'y-coal', 'hoe'], [11.9, 'y-rest', 'arms'], [12.8, 'y-coal', 'hoe'], [17.0, 'home']], { tool: 'hoe' }],
  ['h6', 'collier2', [[6.3, 'y-ore', 'hoe'], [11.9, 'y-hammer', 'talk'], [12.9, 'y-ore', 'hoe'], [17.1, 'home']], { tool: 'hoe' }],
  ['h4', 'founder', [[6.6, 'y-pigs', 'lift'], [12.0, 'y-talk', 'talk'], [12.9, 'y-pigs', 'lift'], [17.3, 'home']], {}], ['h86', 'founder2', [[6.8, 'y-pile', 'lift'], [17.2, 'home']], { carry: 'sack' }],
  ['k20', 'goodwife2', [[8.5, 'kw-e', 'look'], [9.5, 'kw-g', 'look'], [10.7, 'kw-b', 'look'], [12.0, 'home'], [15.0, 'kw-e', 'look'], [16.2, 'kw-f', 'look'], [17.3, 'home']], { carry: 'basket' }],
  /* the Close: scholars in their robes, clerks, the chapel's two, a gardener */
  ['c3', 'scholar', [[7.2, 'guild'], [11.0, 'close-a', 'talk'], [12.6, 'guild'], [17.2, 'gd-b', 'arms'], [18.8, 'home']], { carry: 'book' }],
  ['c1', 'scholar2', [[7.6, 'guild'], [11.1, 'close-b', 'talk'], [12.7, 'guild'], [18.0, 'home']], {}],
  ['c4', 'clerk', [[7.0, 'sq-c', 'talk'], [9.6, 'guild'], [15.0, 'sq-c', 'talk'], [18.0, 'home']], { carry: 'book' }],
  ['c0', 'clerk2', [[7.1, 'sq-d', 'talk'], [9.8, 'close-a', 'arms'], [10.7, 'home'], [14.9, 'sq-d', 'talk'], [18.1, 'home']], { carry: 'book' }],
  ['c6', 'brother', [[6.4, 'porch-a', 'arms'], [8.6, 'graves', 'pray'], [10.8, 'home'], [16.0, 'porch-a', 'arms'], [19.0, 'home']], {}],
  ['c5', 'widow', [[9.4, 'graves2', 'pray'], [11.2, 'porch-a', 'arms'], [12.8, 'home']], { old: true }],
  ['c2', 'gardener', [[6.4, 'gd-a', 'hoe'], [12.0, 'home'], [13.4, 'gd-a', 'hoe'], [16.8, 'home']], { tool: 'hoe' }],
  /* the greens: washing, the kitchen beds, the rope walk, the pigs */
  ['l117', 'washer', [[6.4, 'w-1', 'scrub'], [11.4, 'lines-a', 'hang'], [13.0, 'w-1', 'scrub'], [15.8, 'home']], { carry: 'basket' }],
  ['l119', 'washer2', [[6.6, 'w-2', 'scrub'], [15.6, 'home']], {}],
  ['l116', 'washer3', [[7.0, 'w-3', 'scrub'], [10.0, 'lines-b', 'hang'], [14.4, 'home']], { carry: 'basket' }],
  ['l148', 'gardener2', [[6.2, 'bed-a', 'hoe'], [12.2, 'home'], [13.6, 'bed-b', 'hoe'], [17.4, 'home']], { tool: 'hoe' }],
  ['l106', 'roper', [[6.5, 'rope-a', 'lift'], [12.1, 'home'], [13.2, 'rope-a', 'lift'], [17.0, 'home']], {}], ['k44', 'townsman', [[8.2, 'kw-b', 'look'], [9.85, 'kw-f', 'look'], [10.8, 'kw-e', 'look'], [12.0, 'home'], [14.6, 'kw-f', 'look'], [15.8, 'sq-b', 'look'], [17.0, 'home']], {}],
  ['l108', 'swineherd', [[6.0, 'pigs-a', 'look'], [9.0, 'home'], [15.6, 'pigs-a', 'look'], [17.6, 'home']], { carry: 'yoke' }],
  /* the King's Way: from shop to shop, and up and down it */
  ['k52', 'lady', [[9.35, 'kw-b', 'look'], [10.2, 'kw-d', 'talk'], [11.6, 'sq-c', 'arms'], [12.8, 'home'], [15.6, 'kw-d', 'talk'], [16.9, 'home']], {}],
  ['k30', 'gentleman', [[8.6, 'sq-f', 'look'], [10.0, 'kw-a', 'look'], [11.4, 'gate-in', 'look'], [12.8, 'home'], [15.4, 'kw-g', 'look'], [16.6, 'sq-f', 'look'], [18.6, 'home']], { carry: 'stick' }],
  ['k10', 'townsman2', [[8.0, 'gate-in', 'look'], [9.6, 'kw-e', 'look'], [11.0, 'sq-a', 'look'], [13.0, 'home'], [17.4, 'inn-g', 'look'], [20.2, 'inn'], [23.4, 'home']], { lantern: true }],
  ['k60', 'oldman', [[10.0, 'sq-e', 'sit'], [14.2, 'home']], { old: true, carry: 'stick' }],
  ['k15', 'messenger', [[7.4, 'sq-b', 'look'], [9.8, 'gate-in', 'arms'], [12.6, 'store-b', 'talk'], [15.4, 'sq-f', 'arms'], [18.2, 'home']], { carry: 'book' }],
  ['l74', 'woman2', [[8.4, 'kw-f', 'look'], [10.0, 'kw-c', 'talk'], [11.4, 'kw-a', 'look'], [12.8, 'home']], { carry: 'basket' }],
  /* and enough more of a morning that it is a great street: each goes from one window to the next, or up it and back, so that most are walking */
  ['k2', 'woman', [[8.3, 'kw-i', 'look'], [9.4, 'kw-n', 'look'], [10.6, 'kw-k', 'look'], [11.9, 'home'], [15.2, 'kw-i', 'look'], [16.4, 'home']], { carry: 'basket' }],
  ['k5', 'man', [[8.0, 'kw-p', 'look'], [9.7, 'kw-h', 'look'], [11.4, 'kw-m', 'look'], [12.6, 'home']], {}],
  ['k8', 'goodwife3', [[8.8, 'kw-r', 'talk'], [10.6, 'kw-p', 'look'], [12.0, 'home'], [15.6, 'kw-n', 'look'], [16.8, 'home']], { carry: 'basket' }],
  ['k13', 'townsman', [[8.9, 'kw-s', 'talk'], [10.7, 'sq-f', 'look'], [12.4, 'home']], {}],
  ['k24', 'clerk2', [[7.8, 'gate-in', 'look'], [9.3, 'kw-q', 'look'], [11.0, 'kw-j', 'look'], [12.4, 'home'], [15.0, 'kw-q', 'look'], [16.8, 'home']], { carry: 'book' }],
  ['k27', 'oldwoman', [[9.0, 'kw-n', 'look'], [10.4, 'kw-t', 'talk'], [12.2, 'home']], { old: true, carry: 'stick' }],
  ['k47', 'goodwife', [[8.6, 'kw-l', 'look'], [9.8, 'kw-j', 'look'], [10.9, 'kw-u', 'talk'], [12.3, 'home'], [15.3, 'kw-m', 'look'], [16.6, 'home']], { carry: 'basket' }],
  ['k50', 'porter', [[7.7, 'store-a', 'arms'], [10.2, 'kw-h', 'look'], [11.7, 'kw-o', 'look'], [13.0, 'home']], { carry: 'sack' }],
  ['k55', 'woman3', [[8.4, 'kw-o', 'look'], [9.6, 'kw-l', 'look'], [10.7, 'kw-h', 'look'], [11.9, 'home'], [15.1, 'kw-t', 'talk'], [16.5, 'home']], { carry: 'basket' }],
  ['k58', 'townsman2', [[9.1, 'kw-q', 'look'], [10.2, 'kw-m', 'look'], [11.5, 'kw-i', 'look'], [12.8, 'home'], [15.2, 'kw-u', 'talk'], [16.6, 'home']], {}],
  ['k69', 'porter2', [[8.2, 'kw-j', 'look'], [10.3, 'sq-c', 'look'], [12.2, 'kw-k', 'look'], [13.4, 'home']], { carry: 'yoke' }],
  ['k72', 'goodwife2', [[8.5, 'kw-m', 'look'], [9.5, 'kw-o', 'look'], [10.6, 'kw-q', 'look'], [11.6, 'home'], [15.6, 'kw-j', 'look'], [16.9, 'home']], { carry: 'basket' }],
  ['k96', 'man2', [[7.9, 'kw-k', 'look'], [9.9, 'sq-b', 'look'], [11.6, 'kw-l', 'look'], [12.8, 'home'], [17.3, 'inn-h', 'look'], [19.6, 'inn'], [22.4, 'home']], {}],
  ['k93', 'lady', [[9.2, 'kw-k', 'look'], [10.8, 'kw-n', 'look'], [12.0, 'home'], [15.4, 'kw-h', 'look'], [17.0, 'home']], {}],
  ['g7', 'woman2', [[8.7, 'kw-g', 'look'], [10.3, 'kw-l', 'look'], [11.8, 'home']], { carry: 'basket' }],
  ['g12', 'goodwife3', [[9.0, 'kw-m', 'look'], [10.4, 'kw-i', 'look'], [12.2, 'home']], { carry: 'basket' }],
  ['k97', 'oldman2', [[8.8, 'sq-e', 'sit'], [10.8, 'sq-d', 'arms'], [12.0, 'home']], { old: true, carry: 'stick' }],
  /* and on the quays: two who carry between the crane, the casks and the timber all day, two who fish with their eyes, wives who come down to look */
  ['l33', 'docker2', [[6.5, 'q-casks', 'arms'], [8.3, 'q-timber', 'arms'], [9.9, 'q-v', 'arms'], [11.2, 'q-timber', 'arms'], [13.4, 'q-casks', 'arms'], [15.4, 'q-timber', 'arms'], [16.8, 'home']], { carry: 'sack' }],
  ['l84', 'docker', [[6.6, 'q-y', 'arms'], [8.0, 'q-t', 'talk'], [9.3, 'q-v', 'talk'], [11.2, 'q-y', 'lift'], [13.8, 'q-t', 'talk'], [15.2, 'q-y', 'lift'], [16.7, 'home']], { carry: 'sack' }],
  ['l85', 'docker4', [[6.8, 'q-z', 'lift'], [8.1, 'q-u', 'talk'], [9.2, 'q-z', 'lift'], [12.2, 'home'], [13.7, 'q-u', 'talk'], [14.9, 'q-z', 'lift'], [16.9, 'home'], [18.0, 'inn'], [22.6, 'home']], {}],
  ['l34', 'docker3', [[6.5, 'q-x', 'lift'], [9.2, 'q-w', 'talk'], [10.6, 'q-x', 'lift'], [16.6, 'home']], { carry: 'sack' }],
  ['l162', 'oldman', [[7.4, 'q-s', 'arms'], [15.8, 'home']], { old: true, carry: 'stick' }],
  ['l86', 'oldman2', [[7.6, 'q-r', 'arms'], [11.8, 'home']], { old: true, carry: 'stick' }],
  ['l56', 'goodwife', [[8.6, 'q-t', 'look'], [9.8, 'q-edge', 'look'], [10.9, 'home']], { carry: 'basket' }],
  ['l166', 'woman', [[8.8, 'q-u', 'look'], [9.9, 'q-r', 'look'], [11.4, 'home'], [15.4, 'q-edge', 'look'], [16.6, 'home']], { carry: 'basket' }],
  ['l31', 'woman3', [[8.7, 'q-edge2', 'look'], [10.0, 'q-v', 'look'], [11.4, 'home']], { carry: 'basket' }],
  ['l17', 'man2', [[8.0, 'q-w', 'arms'], [9.0, 'q-edge2', 'arms'], [10.4, 'q-w', 'talk'], [12.4, 'q-edge2', 'arms'], [15.4, 'home']], {}],
  ['l167', 'messenger', [[8.2, 'gate-in', 'arms'], [9.8, 'q-t', 'talk'], [11.2, 'gate-in', 'arms'], [12.8, 'home']], { carry: 'book' }],
  /* the Garrison's stable hands and a storeman */
  ['g123', 'groom', [[6.0, 'st-a', 'scrub'], [12.0, 'home'], [13.2, 'st-a', 'scrub'], [18.0, 'home']], {}], ['g119', 'groom2', [[6.2, 'st-b', 'hoe'], [12.4, 'home'], [13.6, 'st-b', 'hoe'], [17.8, 'home']], { tool: 'hoe' }],
  ['g69', 'porter', [[6.6, 'store-a', 'lift'], [17.0, 'home']], { carry: 'sack' }],
  /* the last abroad: two with a lamp, late */
  ['l110', 'watcher', [[17.2, 'kw-b', 'arms'], [18.2, 'inn-h', 'arms'], [21.4, 'cross-c', 'arms'], [23.2, 'home']], { lantern: true }],
  /* (added at the foot: whoever is put in higher up changes the look of everybody after them) */
  ['k13', 'boy2', [], { with: 'k13', child: true }],
];
