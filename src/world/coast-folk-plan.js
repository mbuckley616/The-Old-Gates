/* The Gilded Coast's people, who they are and where they go (Session 3736): the same kind of table as Ironhaven's
   (ironhaven-folk-plan.js), which says what a row holds. Two kinds of person are here:
     WALKERS  have a house and a day, and go from one place to the next of it along `WAYS`
     STAYERS  are at one spot for some hours of the day: behind a stall, in a boat, in a field. They come and go only while
              nobody is near enough to see it (`stays`, coast-folk-crowd.js)
   A house is named by a place near its door, 'x,z', and is whichever house of the kit's has its door nearest to that: the
   houses may be laid again and nobody loses a home. Nobody here has a name or a line; none is a real person's likeness */
import { rng } from '../core/util.js';
import { LANES } from './coast-oldtown-plan.js';
import { Y as COURT, PLANES, STALLS, TROUGH, BENCHES, STAND, LINE, BRAZIER, RING, CHASE, strip, PIGEONS } from './coast-southcourt-plan.js';

const PI = Math.PI, N = 0, S = PI, E = -PI / 2, W = PI / 2;   /* which way one faces */

/* ---------------- the streets: [name, its line, its width] ---------------- */
const mirror = (pts) => pts.map(([x, z]) => [x, -804 - z]);   /* the gardens are the same on both sides of their water, but for the maze */
const TOP = [[500, -429.5], [500, -411.5], [502.6, -410.6], [503.6, -415], [504, -423.4], [521, -423], [525.4, -418], [526, -406.8], [533, -410], [543, -414.6], [549, -415.6], [550, -428.4]];
export const WAYS = [
  /* the Avenue, the walk before the houses on each side, and the ways between the trees */
  ['avenue', [[114, -410], [416, -410]], 11], ['north walk', [[122, -421.8], [380, -421.8]], 1.7], ['south walk', [[122, -398.2], [380, -398.2]], 1.7],
  ...[162.25, 225.25, 279.25, 342.25, 378].flatMap((x) => [['over ' + x, [[x, -422.2], [x, -397.8]], 1.6]]),
  /* behind the houses on both sides, the street behind that, and the walk up to the villas and round by the mages' stair */
  ['back north', [[118, -412], [116, -416], [114, -423.5], [112, -425.5], [111.7, -434], [117.5, -437], [134, -438], [376, -438], [392.5, -437], [400.5, -430], [414.4, -421.4]], 0.9], ['back south', [[118, -408], [116, -404], [114, -396.5], [112, -394.5], [111.5, -384], [117.5, -379.6], [134, -378.5], [374, -378.5], [389.5, -380.5], [401.5, -391.5], [414.4, -398.6]], 0.9],
  ['third street', [[371, -378.5], [370.5, -363], [358, -359.5], [347.5, -359], [330.5, -343], [274, -342], [241, -339.5], [223.5, -337.5], [140.5, -337.5], [111.2, -344.5]], 1], ['villas', [[376, -438], [371, -444], [370.5, -452.5], [340.5, -483.5], [285, -484.5], [280.5, -486.5], [240, -488], [222.5, -504.5], [192, -507], [191.5, -523], [190, -526], [193.5, -530.5], [194, -540.5], [200.5, -542.5], [208, -548], [228, -548]], 0.8],
  ['mages', [[416, -420.4], [409.5, -434], [409.5, -468], [408, -471], [474, -471], [478.5, -474.5], [488.5, -475], [489.5, -486.5], [494, -493], [493.5, -554], [492, -557.5], [491.5, -574], [472.5, -616.5], [471, -631.5], [409, -631]], 1],
  /* the Great Court, round its fountain, and on to the palace and the gardens */
  ['court', Array.from({ length: 13 }, (_, i) => [430 + Math.cos(i / 6 * PI) * 15.6, -410 + Math.sin(i / 6 * PI) * 15.6]), 2.6], /* (two ways, either side of where the guard stands and changes: x 424 to 436, z -391 to -353 is theirs, world/coast-guards.js) */
  ['to the palace', [[437.5, -398], [437.2, -391], [437, -356], [434, -353], [430.6, -342.5], [430, -340]], 0.3], ['to the palace, west', [[422.5, -398], [422.6, -391], [423, -356], [426, -353], [429.4, -342.5], [430, -340]], 0.3], ['to the gardens', [[445.6, -410], [462, -411], [476.5, -421.5], [485, -429], [500, -429.5]], 2.4],
  /* and wide round it (Session 3797), a loop left open where the guard changes, with two ways in from the ring */
  ['court, wide', [[442.5, -372], [452, -370], [460, -384], [464, -400], [463, -424], [453, -440], [430, -445], [407, -440], [398, -424], [397, -400], [401, -384], [408, -370], [417.5, -372]], 2.6], ['court, north-east', [[441, -421], [453, -440]], 1.4], ['court, north-west', [[419, -421], [407, -440]], 1.4], ['court, south-east', [[441, -399], [460, -384]], 1.4], ['court, south-west', [[419, -399], [401, -384]], 1.4],
  ['to the ride', [[446, -411], [490, -453], [520, -456], [606, -454.5], [632, -452.5], [634, -440], [639, -430]], 2.4],
  /* the palace's road, from one end to the other, and its four balconies over the river */
  ['palace', [[430, -340], [430, 18]], 9], ...[[-259, 1], [-259, -1], [-71, 1], [-71, -1]].map(([z, s]) => ['balcony' + z + s, [[430, z], [430 + s * 20, z]], 3]),
  /* down through the gardens, north of the water and south of it, by the maze's gate */
  ['terraces n', TOP, 0.7], ['terraces s', mirror(TOP), 0.7], ['terraces', [[500, -411.5], [500, -392.5]], 1.4],
  ['maze n', [[550, -428.4], [553.5, -430.5], [556.4, -432], [557, -435.5], [560.5, -438.3], [561.6, -434.5]], 0.3], ['maze s', [[550, -375.5], [553.5, -373.5], [556.5, -374.5], [557, -377.8], [561, -376]], 0.3],
  ['past the maze', [[561, -376], [567, -378.4], [574.4, -379], [575.4, -384], [576, -392.4], [592, -393], [594.4, -394], [595.4, -389], [596, -380.6], [611, -381], [618, -384], [622.5, -387.4], [634.5, -387], [638, -392]], 0.7],
  ['garden sea walk', [[640.5, -440], [640.5, -375]], 3.4],
  /* the north quay under the bluff, and the two ways out to the market */
  ['quay', [[128, -291.5], [163, -290.5], [181, -291], [200, -299.4], [232, -299.4], [262, -299.6], [272, -309], [330, -309], [338, -311.4], [368, -311.6], [374, -316], [414, -316]], 0.8], ['down to the quay', [[111.5, -384], [111, -330], [98, -315.5], [97, -310.5], [85.5, -300], [78.5, -299], [72.5, -296], [76, -294], [128, -291.5]], 1.2],
  /* the south end of the palace's road, and the stair to the basins */
  ['south court', [[430, 18], [430, 28], [459, 49], [464.5, 55.5], [465, 63], [467, 66.5], [467.2, 126], [467.4, 131], [467.5, 233]], 0.7],
  ['to the basins', [[467.2, 126], [471, 126], [487, 124], [488.5, 121.6], [492.5, 119.4], [494, 112], [494.6, 103], [500.5, 102.4], [505, 99.5], [524, 99.5]], 0.8],
  /* the basins: four streets, three lanes over the canals, the sea walk */
  ['basin street 1', [[526, 25.2], [644, 25.2]], 2.4], ['basin street 2', [[524, 99.5], [644, 99.5]], 2.4], ['basin street 3', [[526, 173.2], [600, 173.2]], 1.6], ['basin street 3, east', [[600, 173.2], [607, 172.2], [614, 172.2], [618, 173.2], [644, 173.2]], 0.5], ['basin street 4', [[530, 239], [541, 226], [544, 229], [557, 229.6], [566.5, 233], [576, 233.5], [583, 228.8], [600.5, 230], [607, 232.4], [617, 233], [621.5, 239], [646, 240]], 0.8],
  ['lane a', [[540.2, 25.2], [540.2, 173.2]], 0.7], ['lane b', [[577, 25.2], [577.4, 48], [580, 52], [580, 73], [577.4, 78], [577.4, 120], [580, 125], [580, 173.2], [580, 221], [582, 228], [582, 240]], 0.7], ['lane c', [[624, 99.5], [624, 173.2], [622.6, 204], [623.5, 209], [623.2, 233], [622, 240]], 0.7],
  /* Portclare: its one straight street and the quay it comes to */
  ['port street', [[341, 603], [446, 708.6]], 3], ['port quay', [[443.6, 704], [443.6, 768]], 1.6], ['port square', [[372, 740], [371.4, 721], [368.4, 717], [368, 702.6], [352, 686], [350.4, 633], [343.4, 624.6], [343.4, 610.5], [341, 603]], 1.2],
];

/* ---------------- the places ---------------- */
export const PLACES = {};
const put = (id, x, z, yaw, more) => { PLACES[id] = { x, z, yaw, ...more }; };
const Y = 36.07, SEAT = 0.49;
/* the old town (Session 3721) walks its own lanes, and comes down to the palace's road by the foot of the grand stair */
/* (three of them run through the middle of the well or of the fig tree: round it) */
const BEND = { '306,62': [303.2, 65.8], '446,200': [442.6, 203.6] };
/* (the lane `blind` is nobody's way through: two flights of steps meet across the middle of it) */
WAYS.push(...LANES.filter((L) => L.id !== 'blind').map((L) => ['old ' + L.id, L.pts.flatMap((q) => (q.join() === '306,62' && L.id === 'west' ? [[298, 59.4], BEND[q]] : q.join() === '306,62' ? [BEND[q], [309, 66.2], [314, 63.6]] : [BEND[q] || q])), L.wide * 0.22]), ['old parvis', [[312, 112], [314.6, 119], [314.6, 151], [312, 156]], 1.2], ['old foot', [[430, 28], [408, 55], [405.5, 61.5]], 0.8]);
/* the seats under the limes, two to a bench, looking out on the Avenue; and where one stops to talk between the trees */
for (const s of [-1, 1]) for (let i = 1; i < 26; i += 2) { const x = 128.5 + i * 9, z = -410 + s * 7.3, k = s < 0 ? 'n' : 's'; if ((s < 0 && i === 5) || (s > 0 && i === 25)) continue; for (const [e, q] of [['a', -0.42], ['b', 0.42]]) put(k + i + e, x + q, z, s < 0 ? S : N, { y: Y, seat: SEAT, via: [[x + q, z - s * 0.9], [x + q, z - s * 1.8]] }); }
for (const [i, x] of [146.5, 191, 218, 254, 300, 327, 362].entries()) { put('t' + i + 'a', x, -412.4 + (i % 3) * 2.4, E, {}); put('t' + i + 'b', x + 1.25, -412.2 + (i % 3) * 2.4, W, {}); }
/* the two ends of the Avenue, so that a good part of them are walking the length of it under the sky */
const ENDS = 14;
for (let i = 0; i < ENDS; i++) { put('west' + i, 118 + (i * 5) % 19, -414.6 + (i % 7) * 1.5, W, {}); put('east' + i, 384 + (i * 5) % 17, -414.4 + (i % 7) * 1.45, E, {}); }
/* the kiosks' counters */
for (const [k, x, s] of [['flowers', 173.5, -1], ['ices', 236.5, 1], ['pies', 290.5, -1], ['papers', 353.5, 1]]) put(k, x, -410 + s * 6.75, s < 0 ? N : S, { via: [[x, -410 + s * 5.4]] });
/* shop doors along the walks; the fountain; the palace's gate */
for (const [i, x] of [139, 183, 231, 263, 319, 365].entries()) { put('wn' + i, x, -422.7, N, {}); put('ws' + i, x + 4, -397.3, S, {}); }
for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI + 0.26, r = 10.9; put('f' + i, 430 + Math.cos(a) * r, -410 + Math.sin(a) * r, 0, { to: [430, -410] }); }
/* the Great Court (Session 3797; he found it empty beside the Avenue): the fountain's rim to sit on, the feet on its step; the eight benches; ten spots
   where two stop to talk, wide of the water; and three dozen from which one looks at it, spread from the ring outward. Nothing of it is on the guard's ground */
export const COURT_N = { rim: 12, pairs: 10, views: 36 }; const REST = [...Array.from({ length: 8 }, (_, i) => 'cb' + i + 'a'), ...Array.from({ length: 12 }, (_, i) => 'rim' + i)];
for (let i = 0; i < COURT_N.rim; i++) { const a = i / 12 * 2 * PI, c = Math.cos(a), s = Math.sin(a); put('rim' + i, 430 + c * 9.0, -410 + s * 9.0, Math.atan2(-c, -s), { y: 36.27, seat: 0.51, via: [[430 + c * 10.4, -410 + s * 10.4]] }); }
{ let n = 0; for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const [x, z, dx, dz] of [[430 + sx * 13, -410 + sz * 15, 0, sz], [430 + sx * 19.6, -410 + sz * 9.5, sx, 0]]) { for (const [e, q] of [['a', -0.42], ['b', 0.42]]) { const X = x + (dz ? q : 0), Z = z + (dx ? q : 0); put('cb' + n + e, X, Z, Math.atan2(-dx, -dz), { y: Y, seat: SEAT, via: [[X + dx * 0.9, Z + dz * 0.9], [X + dx * 1.8, Z + dz * 1.8]] }); } n++; } }
for (const [i, [x, z]] of [[405, -432], [456, -431], [421, -441], [441, -442], [404, -392], [457, -391], [461, -416], [400, -414], [411, -376], [450, -376]].entries()) { put('k' + i + 'a', x, z, E, {}); put('k' + i + 'b', x + 1.3, z, W, {}); }
{ let n = 0; for (let i = 0; n < COURT_N.views; i++) { const a = i * 2.4, r = 14 + i * 0.6, x = 430 + Math.cos(a) * r, z = -410 + Math.sin(a) * r; if (z > -395 && Math.abs(x - 430) < 9 || z > -368) continue; put('view' + n++, x, z, 0, { to: [430, -410] }); } }
put('sweets a', 412.35, -431.4, W, { via: [[415, -431.6]] }); put('sweets b', 411.4, -429.3, 0.45, { via: [[412.8, -426.4]] }); put('sweets c', 409.2, -429.2, -0.5, { via: [[407.6, -426.4]] });
put('gate a', 421.6, -357, S, {}); put('gate b', 438.4, -358, S, {}); put('gate c', 418.4, -372, E, {}); put('gate d', 419.7, -372, W, {});
/* the palace's road: its balconies' rails, and where people stop */
for (const [k, z] of [['e', -259], ['g', -71]]) for (const s of [-1, 1]) for (const [q, o] of [['a', -1.3], ['b', 1.3], ['c', 3.2]]) put('rail ' + k + (s > 0 ? 'e' : 'w') + q, 430 + s * 22.1, z + o, s > 0 ? E : W, { via: [[430 + s * 20, z + o * 0.8]] });
put('road a', 425.4, -300, E, {}); put('road b', 426.7, -300, W, {}); put('road c', 434.6, -40, W, {}); put('road d', 433.2, -40, E, {});
/* the gardens: the hedge garden, the hearts of the mazes, the sea walk's edge */
put('terrace a', 499.6, -420, E, {}); put('terrace b', 499.6, -383, E, {}); put('terrace c', 499.6, -388.6, E, {}); put('long pool a', 536, -412.6, S, {}); put('long pool b', 537.4, -391, N, {});
put('heart na', 561, -432.6, E, {}); put('heart nb', 562.2, -432.6, W, {}); put('heart sa', 560.3, -372, E, {}); put('heart sb', 561.5, -372, W, {});
for (const [i, z] of [-434, -424, -409, -396, -383].entries()) put('sea ' + 'abcde'[i], 645.2, z, E, {});
/* the north quay: rods over its edge, the net, the casks, the gangways */
put('rod a', 330, -303.75, S, { y: 3.24, edge: true, via: [[330, -305]] }); put('rod b', 336.5, -304.4, S, { y: 3.24, edge: true, via: [[336.5, -305.6]] }); put('rod c', 232, -281.35, S, { y: 3.24, edge: true, via: [[232, -283]] });
put('quay a', 325, -306, E, {}); put('quay b', 326.3, -306, W, {}); put('quay c', 396, -314.2, S, {}); put('quay d', 411, -314.2, S, {}); put('quay e', 262, -297.4, N, {}); put('quay f', 311, -302.8, N, {}); put('quay g', 404, -317, W, {}); put('quay h', 402.7, -317, E, {});
/* the south end of the palace's road */
put('south a', 440, 27, E, {}); put('south b', 441.3, 27, W, {});
/* the basins: the broad steps where the washing is done, the bridges' rails, the streets, the net loft's wall */
for (const [i, x] of [598.6, 600.2, 603.4, 605].entries()) put('wash ' + 'abcd'[i], x, 162.4, N, { y: 0.6, kneel: true, via: [[x, 163.2], [x, 167.6]] });
put('span a', 541.05, 61, E, {}); put('span b', 541.05, 63, E, {}); put('span c', 581.2, 136, E, { y: 5.01, via: [[580, 136]] }); put('span d', 625, 135, E, {}); put('basin a', 556, 98.6, E, {}); put('basin b', 557.3, 98.6, W, {}); put('basin c', 610, 174.4, E, {}); put('basin d', 611.3, 174.4, W, {}); put('basin e', 596, 26.4, E, {}); put('basin f', 597.3, 26.4, W, {}); put('basin g', 566, 231.4, N, {}); put('basin h', 634, 100.6, N, {}); put('basin i', 598, 229.4, E, {}); put('basin j', 599.3, 229.4, W, {});
/* Portclare */
put('port a', 445.4, 727, E, {}); put('port b', 438.6, 706.4, S, {}); put('port gate', 344.6, 611, W, {}); put('port c', 373, 737, E, {});

/* the reapers: `at(across, ahead)`, metres along their line and before it */
export const REAP = { yaw: -1.47, at: (u, v) => [-87.4 + 0.1 * u + 0.995 * v, 206 + 0.995 * u - 0.1 * v] };

/* ---------------- who ---------------- */
export const PEOPLE = [];
/* who has which place from when to when, so that a stranger is not sat down on one who is there: a bench is one party's, a pair's halt the two who meet at it */
const HELD = new Map(), spotOf = (p) => (/^([ns]|cb)\d+[ab]$/.test(p) ? p.slice(0, -1) : p), hold = (p, a, b) => { const k = spotOf(p); if (!HELD.has(k)) HELD.set(k, []); HELD.get(k).push([a, b]); }, isFree = (p, a, b) => !(HELD.get(spotOf(p)) || []).some(([c, d]) => a < d + 0.15 && b > c - 0.15);
/* a day of stops, each as long after the last as the hours allow: [place, what they do there], from one hour to another, and home */
const go = (home, look, from, to, stops, more) => { const n = stops.length; stops.forEach(([p], i) => hold(p, from + (to - from) * i / n, from + (to - from) * (i + 1) / n)); PEOPLE.push([home, look, [...stops.map(([p, d], i) => [from + (to - from) * i / n, p, d || null]), [to, 'home']], more || {}]); };
const son = (home, look, lead, more) => PEOPLE.push([home, look, [], { with: lead, ...(more || {}) }]);

/* the Avenue and the Court: the well-to-do taking the air, and those who work for them */
go('158,-422', 'lady1', 8.6, 21, [['f2', 'look'], ['n9a', 'bench'], ['t2a', 'chat'], ['terrace a', 'look'], ['s7a', 'bench']], { carry: 'parasol' });
go('198,-422', 'gent1', 8.6, 21, [['t0a', 'chat'], ['n9b', 'bench'], ['t2b', 'chat'], ['gate a', 'look'], ['s7b', 'bench']]);
go('239,-422', 'lady2', 9.2, 20.4, [['wn2', 'look'], ['cb0a', 'bench'], ['t4a', 'chat'], ['s15a', 'bench'], ['ws1', 'look']], { carry: 'parasol2' });
go('283,-422', 'gent2', 9.4, 22.6, [['t4b', 'chat'], ['papers', 'talk'], ['n21a', 'read'], ['t5a', 'chat'], ['cb7a', 'read']]);
go('326,-422', 'lady3', 7.9, 20.8, [['flowers', 'talk'], ['n15a', 'bench'], ['rim1', 'bench'], ['sea b', 'look'], ['t5b', 'chat']], { carry: 'parasol3' });
go('367,-422', 'nurse1', 8.4, 18.5, [['rim3', 'bench'], ['s23a', 'bench'], ['ices', 'talk'], ['cb3a', 'bench'], ['n19a', 'bench'], ['f10', 'look']]);
son('367,-422', 'girl1', '367,-422');
go('141,-397', 'mother1', 8.2, 19.2, [['pies', 'talk'], ['rim9', 'bench'], ['s11a', 'bench'], ['t1a', 'chat'], ['flowers', 'talk']], { carry: 'basket' });
son('141,-397', 'boy1', '141,-397');
go('185,-397', 'gent3', 7.6, 23.2, [['n3a', 'read'], ['t1b', 'chat'], ['gate c', 'chat'], ['rail ewa', 'rail'], ['t3a', 'chat']]);
go('228,-397', 'maid1', 6.3, 19.5, [['flowers', 'talk'], ['ws2', 'sweep'], ['pies', 'talk'], ['wn3', 'look'], ['t6a', 'talk'], ['ws2', 'sweep']], { carry: 'basket', broom: true });
go('272,-397', 'maid2', 6.5, 19.7, [['quay c', 'look'], ['ws4', 'sweep'], ['t6b', 'talk'], ['ices', 'talk'], ['ws4', 'sweep']], { carry: 'basket', broom: true });
go('314,-397', 'footman1', 6.8, 22, [['gate b', 'arms'], ['t3b', 'talk'], ['wn4', 'arms'], ['gate d', 'chat'], ['wn1', 'arms']]);
go('354,-397', 'lady4', 9, 20.2, [['terrace b', 'look'], ['long pool a', 'look'], ['f11', 'look'], ['s19a', 'bench'], ['ws5', 'look']], { carry: 'parasol2' });
go('148,-375', 'porter1', 5.9, 18.4, [['ws0', 'lift'], ['quay e', 'lift'], ['ws3', 'lift'], ['wn0', 'lift'], ['t5a', 'talk']], { carry: 'sack' });
go('199,-375', 'porter2', 6.1, 18.8, [['wn5', 'lift'], ['ws1', 'lift'], ['quay f', 'lift'], ['wn2', 'lift']], { carry: 'sack' });
go('243,-375', 'watergirl', 5.8, 18.1, [['f0', 'fill'], ['wn1', 'talk'], ['f4', 'fill'], ['ws2', 'talk'], ['f7', 'fill'], ['wn3', 'talk'], ['f2', 'fill']], { carry: 'jar' });
go('284,-375', 'watergirl2', 6.4, 18.6, [['f7', 'fill'], ['ws4', 'talk'], ['f5', 'fill'], ['wn4', 'talk'], ['f9', 'fill'], ['ws3', 'talk']], { carry: 'jar' });
go('330,-375', 'old1', 8.8, 18.2, [['n23a', 'bench'], ['cb5a', 'bench'], ['n23b', 'bench'], ['s21b', 'doze']], { old: true, carry: 'stick' });
go('365,-375', 'old2', 9, 18, [['n23b', 'bench'], ['s21a', 'bench'], ['cb2a', 'doze'], ['n21b', 'bench']], { old: true, carry: 'stick' });
go('408,-475', 'gent4', 8, 22.4, [['cb6a', 'read'], ['rail eea', 'rail'], ['n17a', 'read'], ['t3b', 'chat'], ['terrace c', 'look']]);
go('474,-475', 'lady5', 9.1, 20.6, [['long pool b', 'look'], ['heart sa', 'chat'], ['f3', 'look'], ['n17b', 'bench'], ['t6a', 'chat']], { carry: 'parasol' });
go('153,-440', 'suitor', 9.1, 21.6, [['terrace c', 'look'], ['heart sb', 'chat'], ['s13a', 'bench'], ['t6b', 'chat'], ['rim10', 'bench']]);
go('197,-440', 'baker1', 5.4, 17, [['pies', 'talk'], ['ws5', 'talk'], ['wn0', 'talk'], ['flowers', 'talk'], ['ws1', 'talk'], ['s9b', 'bench']], { carry: 'basket' });
go('243,-440', 'sweeper', 5.2, 17.4, [['t0b', 'sweep'], ['t1a', 'sweep'], ['t2b', 'sweep'], ['t4a', 'sweep'], ['t5b', 'sweep'], ['f1', 'sweep'], ['gate a', 'sweep']], { broom: true });
go('281,-440', 'gardener1', 6, 18, [['terrace a', 'hoe'], ['long pool a', 'hoe'], ['terrace b', 'hoe'], ['long pool b', 'hoe'], ['n5a', 'bench']].filter(([p]) => PLACES[p]), { tool: 'hoe' });
go('328,-440', 'student1', 7.8, 23, [['church i', 'chat'], ['s5a', 'read'], ['t0a', 'chat'], ['rim5', 'read']], { carry: 'book' });
go('149,-341', 'woman1', 6.6, 19, [['quay d', 'look'], ['wn3', 'talk'], ['t2a', 'talk'], ['ices', 'talk'], ['s3a', 'bench']], { carry: 'basket' });
go('188,-339', 'woman2', 7, 19.4, [['quay g', 'talk'], ['flowers', 'talk'], ['n13a', 'bench'], ['ws0', 'talk'], ['t4b', 'talk']], { carry: 'basket' });
go('226,-338', 'man1', 6.7, 21.8, [['t3a', 'talk'], ['quay h', 'talk'], ['pies', 'talk'], ['n11a', 'bench'], ['wn5', 'talk']]);
go('268,-344', 'man2', 7.1, 22.2, [['wn2', 'talk'], ['rim8', 'bench'], ['t1b', 'talk'], ['quay c', 'look'], ['s17a', 'bench']]);
go('137,-334', 'mother2', 8.5, 18.8, [['rim0', 'bench'], ['ices', 'talk'], ['n7a', 'bench'], ['f11', 'look'], ['pies', 'talk']]); son('137,-334', 'girl2', '137,-334');
go('171,-333', 'priest', 7.4, 20, [['t2b', 'talk'], ['gate d', 'talk'], ['s25b', 'bench'], ['lane d', 'look'], ['wn4', 'talk']].filter(([p]) => PLACES[p]));
/* and the rest of the Avenue's day: two by two, and one by one. Who stops where is rolled once, from a stream of its own */
{
  const R = rng('coast:folk:avenue'), H = [[118, -422], [128, -422], [148, -422], [168, -422], [188, -422], [208, -422], [218, -422], [228, -422], [250, -422], [262, -422], [295, -422], [306, -422], [316, -422], [336, -422], [346, -422], [356, -422], [131, -397], [151, -397], [161, -397], [175, -397], [195, -397], [207, -397], [218, -397], [238, -397], [250, -397], [261, -397], [283, -397], [293, -397], [304, -397], [325, -397], [335, -397], [345, -397], [364, -397], [160, -375], [210, -375], [255, -375], [296, -375], [346, -375]];
  const seats = Object.keys(PLACES).filter((k) => /^[ns]\d+a$/.test(k)), halts = [0, 1, 2, 3, 4, 5, 6].map((i) => 't' + i).concat(Array.from({ length: COURT_N.pairs }, (_, i) => 'k' + i)), rest = REST, doors = [0, 1, 2, 3, 4, 5].flatMap((i) => ['wn' + i, 'ws' + i]), pick = (a) => a[Math.floor(R() * a.length)];
  H.forEach(([x, z], i) => {
    const home = x + ',' + z, two = i % 5 < 3, she = R() < 0.55, from = 7.8 + R() * 1.6, to = 18.4 + R() * 4, stops = []; let was = '';
    for (let k = 0; k < 6; k++) {
      const a = from + (to - from) * k / 6, b = from + (to - from) * (k + 1) / 6; let p, d;
      for (let tries = 0; tries < 24; tries++) {
        if (i % 3 && k % 2 === i % 2) { p = (k + (i >> 1)) % 4 < 1 ? 'west' + (i + tries) % ENDS : 'view' + (i + tries * 5) % COURT_N.views; d = 'look'; }
        else { const q = R(); if (q < 0.34) { p = pick(R() < 0.55 ? rest : seats); d = 'bench'; } else if (q < 0.62) { p = pick(halts) + (two ? 'a' : pick(['a', 'b'])); d = two ? 'chat' : 'look'; } else if (q < 0.8) { p = pick(doors); d = 'look'; } else if (q < 0.9) { p = pick(['flowers', 'ices', 'pies', 'papers', 'sweets a', 'sweets b', 'sweets c']); d = 'sell'; } else { p = 'f' + Math.floor(R() * 12); d = 'look'; } }
        if (p !== was && isFree(p, a, b) && !(two && /^[tk]/.test(p) && !isFree(p.slice(0, -1) + 'b', a, b))) break;
      }
      was = p; stops.push([p, d]); if (two && /^[tk]/.test(p)) hold(p.slice(0, -1) + 'b', a, b);
    }
    go(home, (she ? 'walkw' : 'walkm') + (i % 8), from, to, stops, she && i % 3 === 0 ? { carry: pick(['parasol', 'parasol2', 'parasol3']) } : !she && i % 7 === 2 ? { carry: 'stick' } : {});
    if (two) son(home, (R() < 0.5 ? 'walkw' : 'walkm') + ((i * 3 + 5) % 8), home, i % 10 === 1 ? { carry: 'basket' } : {});
  });
}
/* children by themselves: round and round the fountain */
for (const [i, look] of ['boy2', 'girl3', 'boy3', 'girl4'].entries()) go(['243,-375', '330,-375', '268,-344', '408,-475'][i], look, 8.7 + i * 0.1, 18.6, Array.from({ length: 22 }, (_, k) => ['f' + ((k * (i % 2 ? 7 : 5) + i * 3) % 12), k % 3 ? 'play' : 'splash']), { child: true, quick: 1.75 });
/* the palace's road: clerks, footmen, those come to look, and a few at the balconies' rails when a ship goes under */
go('377,-475', 'clerk1', 7.2, 18.6, [['gate c', 'talk'], ['road a', 'talk'], ['south a', 'talk'], ['rail gwa', 'rail']], { carry: 'book' });
go('377,-475', 'clerk2', 7.4, 18.9, [['gate d', 'talk'], ['road b', 'talk'], ['south b', 'talk'], ['rail gwb', 'rail']], { carry: 'book' });
go('474,-475', 'envoy', 8.4, 20.5, [['road d', 'chat'], ['rail eeb', 'rail'], ['gate b', 'arms'], ['rail gea', 'rail']]);
go('408,-475', 'lady6', 8.6, 20.3, [['road c', 'chat'], ['rail eec', 'rail'], ['rim4', 'bench'], ['rail geb', 'rail']], { carry: 'parasol3' });
go('377,-475', 'footman2', 6.6, 21.3, [['road b', 'talk'], ['south b', 'arms'], ['gate a', 'arms'], ['road d', 'talk']]);
go('340,-488', 'gent5', 8.2, 21.7, [['rail ewb', 'rail'], ['road c', 'chat'], ['t5a', 'chat'], ['rail ewc', 'rail']]);
go('340,-488', 'lady7', 8.3, 21.4, [['rail ewa', 'rail'], ['road d', 'chat'], ['t5b', 'chat'], ['rail eea', 'rail']], { carry: 'parasol2' });
go('354,-397', 'merchant1', 7.3, 20.1, [['road a', 'talk'], ['quay g', 'talk'], ['rail gec', 'rail'], ['gate b', 'arms']]);
go('408,104', 'student2', 7.9, 22.8, [['church j', 'chat'], ['rail gwc', 'rail'], ['south a', 'chat'], ['terrace old', 'look']], { carry: 'book' });
go('430,115', 'scholar1', 8, 21.5, [['terrace old', 'look'], ['south b', 'chat'], ['church j', 'chat'], ['road c', 'talk']], { carry: 'book' });
go('433,143', 'student3', 8.3, 23.4, [['south a', 'chat'], ['church i', 'chat'], ['rail geb', 'rail'], ['lane d', 'look']]);
/* the gardens, and down to the sea */
go('440,-475', 'lady8', 9, 19.8, [['sea a', 'look'], ['terrace a', 'look'], ['heart na', 'chat'], ['sea d', 'look']], { carry: 'parasol' });
go('440,-475', 'gent6', 8.9, 20, [['sea c', 'look'], ['long pool b', 'look'], ['heart nb', 'chat'], ['sea e', 'look']]);
go('473,-475', 'gardener2', 6.2, 18.3, [['long pool b', 'hoe'], ['terrace c', 'hoe'], ['long pool a', 'hoe'], ['terrace a', 'hoe']], { tool: 'hoe' });
/* the north quay */
go('272,-397', 'sailor1', 5.6, 22.5, [['quay a', 'talk'], ['quay e', 'lift'], ['quay g', 'talk'], ['quay b', 'talk'], ['quay d', 'look']]);
go('314,-397', 'sailor2', 5.7, 22.7, [['quay b', 'talk'], ['quay f', 'lift'], ['quay h', 'talk'], ['quay a', 'talk']]);
/* the basins: sailors, washerwomen, carriers, two on a bridge's rail, children */
go('530,48', 'washer1', 6.2, 18, [['wash a', 'wash'], ['basin a', 'talk'], ['wash b', 'wash'], ['basin h', 'hang']], { carry: 'basket' });
go('585,48', 'washer2', 6.3, 18.1, [['wash b', 'wash'], ['basin b', 'talk'], ['wash c', 'wash'], ['basin h', 'hang']], { carry: 'basket' });
go('558,76', 'washer3', 6.8, 17.6, [['wash d', 'wash'], ['basin g', 'hang'], ['wash a', 'wash']], { carry: 'basket' });
go('596,76', 'sailor3', 6.6, 23.4, [['span a', 'rail'], ['basin e', 'talk'], ['span c', 'rail'], ['basin c', 'talk']]);
go('637,150', 'sailor4', 6.9, 23.6, [['span b', 'rail'], ['basin f', 'talk'], ['basin i', 'talk'], ['basin d', 'talk']]);
go('556,122', 'docker1', 5.7, 18.2, [['basin g', 'lift'], ['basin a', 'talk'], ['basin c', 'talk'], ['basin h', 'lift']], { carry: 'sack' });
go('597,122', 'docker2', 5.8, 18.4, [['basin h', 'lift'], ['basin b', 'talk'], ['basin g', 'lift'], ['basin d', 'talk']], { carry: 'sack' });
go('641,122', 'fishwife1', 5.5, 17.8, [['basin c', 'talk'], ['basin e', 'talk'], ['basin i', 'talk'], ['basin a', 'talk']], { carry: 'basket' });
go('560,150', 'woman3', 6.9, 19.3, [['basin d', 'talk'], ['span d', 'rail'], ['basin f', 'talk'], ['basin j', 'talk']], { carry: 'jar' });
go('637,150', 'oldsailor1', 8, 19, [['span d', 'rail'], ['basin j', 'talk'], ['span c', 'rail']], { old: true, carry: 'stick' });
go('558,196', 'mother3', 7.8, 18.7, [['basin i', 'talk'], ['wash c', 'wash'], ['basin b', 'talk']]); son('558,196', 'boy4', '558,196');
go('596,196', 'sailor5', 7, 23.8, [['basin f', 'talk'], ['basin j', 'talk'], ['span a', 'rail'], ['basin e', 'talk']]);
/* the old town: water from the well and the spout, stalls and pilgrims before the church, talk at the corners, a seat under the fig tree */
put('well a', 309.4, 62, W, {}); put('well b', 306, 65.4, N, {}); put('well c', 300.9, 58.4, E, {}); put('well d', 302.2, 58.4, W, {}); put('low a', 375.4, 244.3, N, {}); put('low b', 369, 250, E, {}); put('low c', 370.3, 250, W, {}); put('fig a', 441, 195.4, E, {}); put('fig b', 442.3, 195.4, W, {});
put('church a', 320.4, 133.1, E, {}); put('church b', 320.4, 135, E, {}); put('church c', 315.6, 140, E, {}); put('church d', 316.9, 140, W, {}); for (const [i, x, z] of [[0, 310.6, 126], [1, 311, 144], [2, 317.6, 129], [3, 317.4, 150]]) put('church ' + 'efgh'[i], x, z, i % 2 ? W : E, {});
put('church i', 391, 176.2, E, {}); put('church j', 392.3, 176.2, W, {}); put('terrace old', 352, 103.4, N, {}); put('lane a', 256.6, 85, E, {}); put('lane b', 257.9, 85, W, {}); put('lane c', 345.4, 189.6, S, {}); put('lane d', 431, 137, N, {}); put('lane e', 466.4, 160, S, {}); put('lane f', 328, 236.4, E, {}); put('brow a', 372, 58.6, N, {}); put('stair a', 399, 80, N, {});
go('313,73', 'watergirl', 6.2, 19, [['well a', 'fill'], ['low b', 'talk'], ['well b', 'fill'], ['lane a', 'talk'], ['well a', 'fill']], { carry: 'jar' });
go('411,244', 'watergirl2', 6.4, 19.2, [['low a', 'fill'], ['fig a', 'talk'], ['low a', 'fill'], ['lane f', 'look'], ['low a', 'fill']], { carry: 'jar' });
go('290,52', 'woman2', 7.1, 19.4, [['well c', 'talk'], ['church a', 'pray'], ['fig b', 'talk'], ['well c', 'talk']], { carry: 'basket' }); go('268,105', 'woman4', 7.1, 19.6, [['well d', 'talk'], ['church e', 'look'], ['low c', 'talk'], ['well d', 'talk']], { carry: 'basket' });
go('369,102', 'priest', 5.6, 20.4, [['church c', 'talk'], ['stair a', 'look'], ['church d', 'talk'], ['brow a', 'look'], ['church c', 'talk']]);
go('279,148', 'old1', 7.6, 18.6, [['church b', 'pray'], ['church d', 'talk'], ['lane b', 'talk']], { old: true, carry: 'stick' }); go('288,138', 'old4', 7.9, 18.2, [['church d', 'talk'], ['church b', 'pray'], ['church f', 'look']], { old: true, carry: 'stick' });
go('440,247', 'porter1', 6, 18.6, [['low b', 'lift'], ['church f', 'lift'], ['lane d', 'look'], ['low b', 'lift'], ['well c', 'lift']], { carry: 'sack' }); go('464,107', 'baker1', 5.6, 18, [['lane d', 'talk'], ['church g', 'talk'], ['low c', 'talk'], ['lane e', 'look']], { carry: 'basket' });
go('345,182', 'sweeper', 5.9, 18.8, [['lane c', 'sweep'], ['church h', 'sweep'], ['lane c', 'sweep'], ['lane f', 'sweep']], { broom: true }); go('461,183', 'maid1', 6.5, 18.6, [['lane e', 'sweep'], ['fig a', 'talk'], ['lane e', 'sweep']], { broom: true });
go('380,190', 'mother3', 8.2, 18.6, [['fig b', 'talk'], ['church e', 'look'], ['low a', 'fill'], ['fig b', 'talk']]); son('380,190', 'girl2', '380,190'); go('330,62', 'man1', 7, 21.6, [['brow a', 'look'], ['lane b', 'talk'], ['church g', 'look'], ['well d', 'talk'], ['f3', 'look']]);
go('432,126', 'student2', 8, 21.8, [['lane d', 'read'], ['stair a', 'chat'], ['church h', 'read'], ['church j', 'chat']], { carry: 'book' }); go('264,151', 'man2', 6.8, 21.4, [['lane a', 'talk'], ['church h', 'look'], ['well a', 'fill'], ['lane a', 'talk']], { carry: 'basket' });
for (const [i, look] of ['boy1', 'girl4', 'boy3'].entries()) go(['359,240', '346,173', '320,172'][i] || '317,161', look, 8.6 + i * 0.1, 18.4, Array.from({ length: 18 }, (_, k) => ['church ' + 'efgh'[(k * (i % 2 ? 1 : 3) + i) % 4], 'play']), { child: true, quick: 1.7 });
/* Portclare, nearly empty: a woman with a jar, a fisherman, one who looks at the sea */
go('434,711', 'woman4', 7.2, 18.4, [['port c', 'fill'], ['port b', 'talk'], ['port c', 'fill']], { carry: 'jar' });
go('434,747', 'oldsailor2', 7.6, 19.4, [['port b', 'talk'], ['port a', 'look'], ['port gate', 'look']], { old: true, carry: 'stick' });
/* after midnight: a watchman with his lantern, and one who has had enough */
PEOPLE.push(['306,-422', 'watchman', [[1.6, 't4b', 'arms'], [2.9, 'f8', 'arms'], [4, 't1a', 'arms'], [5.8, 'home'], [21.4, 't4b', 'arms'], [23.2, 'f8', 'arms']], { lantern: true }]);
PEOPLE.push(['183,-397', 'drunk', [[2.4, 't2a', 'sway'], [3.6, 's7b', 'doze'], [8.2, 'home'], [21.2, 'n15b', 'doze'], [23.4, 't4a', 'sway']], { sway: true, old: true }]);

/* (whoever goes down into the gardens has a day's walking already, and keeps their own hours) */
const far = (d) => d.some(([, p]) => /^(terrace [abc]|long pool|heart|sea)/.test(p));
/* the evening walk: at seven everybody is out, from one end of the Avenue to the other and back. Those of the Avenue who are about already, and
   four dozen more who come out for nothing else */
{
  const R = rng('coast:folk:evening'), end = (w) => (w && R() < 0.66 ? 'west' + Math.floor(R() * ENDS) : 'view' + Math.floor(R() * COURT_N.views)), rich = /^(walk|lady|gent|suitor|mother|nurse|student|maid|man|woman)/;
  /* (every other one who comes to the Court sits down there, on the rim or a bench, where there is room) */
  const stop = (w, a, b) => { if (!w && R() < 0.6) for (let k = 0; k < 12; k++) { const p = REST[Math.floor(R() * REST.length)]; if (isFree(p, a, b)) { hold(p, a, b); return [p, 'bench']; } } return [end(w), 'look']; };
  const walk = (d, w) => { const t = 17.5 + R() * 1.3; d.push([t, ...stop(w, t, t + 2)], [t + 2, ...stop(!w, t + 2, t + 3)], [t + 2.4 + R() * 0.6, 'home']); };
  const out = []; for (const q of PEOPLE) { const [x, z] = q[0].split(',').map(Number); if (!q[2].length || !rich.test(q[1]) || !(z < -330 && x < 372) || far(q[2])) continue; const d = q[2].filter(([t, p]) => p !== 'home' && t < 16.2 && (t < 14 || PLACES[p].x < 470)); q[2] = d; out.push(d); }
  for (const p of REST) HELD.set(spotOf(p), []); for (const [, , d] of PEOPLE) d.forEach(([t, p], i) => { if (REST.includes(p)) hold(p, t, d[i + 1] ? d[i + 1][0] : 17.4); });   /* (whose the Court's seats still are) */
  for (const d of out) walk(d, R() < 0.5);
  for (let i = 0; i < 28; i++) { const home = [128, 168, 208, 250, 306, 346, 188, 228, 262, 295, 316, 336, 148, 218][i % 14] + (i < 14 ? ',-423' : ',-396'), d = []; walk(d, i % 2 === 0); PEOPLE.push([home, 'walkw' + (i % 8), d, i % 3 === 0 ? { carry: 'basket' } : {}]); son(home, 'walkm' + ((i * 3 + 1) % 8), home); }
}
/* and a dozen couples who take the air there before noon and come out again after the siesta, up and down */
{
  const R = rng('coast:folk:promenade'), end = (w) => (w && R() < 0.66 ? 'west' + Math.floor(R() * ENDS) : 'view' + Math.floor(R() * COURT_N.views));
  for (let i = 0; i < 13; i++) { const home = [139, 178, 221, 257, 289, 321, 352][i % 7] + (i % 2 ? ',-423' : ',-396'), w = i % 2 === 0, t = 9.6 + (i % 6) * 0.33; PEOPLE.push([home, 'walkw' + ((i * 5 + 2) % 8), [[t, end(w), 'look'], [t + 2, end(!w), 'look'], [17.2 + (i % 4) * 0.3, end(w), 'look'], [19.4 + (i % 5) * 0.25, 'home']], i % 2 ? { carry: 'parasol' + ['', 2, 3][i % 3] } : {}]); son(home, 'walkm' + ((i * 3 + 6) % 8), home); }
}
/* the siesta, from one to three: whoever is about on this side of the river or in the old town goes in at the nearest door and comes out of it
   again. Left out are the watch, the sailors, and those of the basins, who load when a ship is in */
const NAP = [13, 15];
export const DOORS = [...new Set(PEOPLE.map((q) => q[0]))];
{
  const R = rng('coast:folk:siesta'), P2 = DOORS.map((k) => [k, ...k.split(',').map(Number)]).filter((o) => o[2] > -450);   /* (not the villas: they are a long climb) */
  for (const q of PEOPLE) {
    const d = q[2], [x, z] = q[0].split(',').map(Number); if (!d.length || /^(sailor|docker|watchman|drunk|footman)/.test(q[1]) || z > 500 || x > 500 || far(d)) continue;
    const at = d.filter(([t]) => t <= NAP[0] - 0.4).pop(), gone = d.filter(([t]) => t > NAP[0] - 0.4 && t < NAP[1] + 0.2), next = gone[gone.length - 1] || at; if (!at || at[1] === 'home' || next[1] === 'home') continue;
    const a = PLACES[at[1]]; let b = P2[0], bd = 1e9; for (const o of P2) { const l = Math.hypot(o[1] - a.x, o[2] - a.z); if (l < bd) { bd = l; b = o; } } const c = PLACES[next[1]]; if (bd > 130 || Math.hypot(c.x - b[1], c.z - b[2]) > 310) continue;
    /* a seat may be somebody else's by the time they are out again: they stand about instead */
    const seat = PLACES[next[1]].seat !== undefined, back = [NAP[1] + 0.1 + R() * 0.7, seat ? (c.x > 395 ? 'view' + Math.floor(R() * COURT_N.views) : 'west' + Math.floor(R() * ENDS)) : next[1], seat ? 'look' : next[2]];
    q[2] = [...d.filter((o) => !gone.includes(o)), [NAP[0] + R() * 0.15, 'in:' + b[0], null], back].sort((o, u) => o[0] - u[0]);
  }
}

/* ---------------- those who keep to one spot ----------------
   `stay`: { x, z, yaw } in the region or, with `raft`, on one of the market's rafts in its own frame; `seat` how high they sit;
   `at` the hours, [from, to]; `nap`: away for the siesta. `more.sells`: the shop they keep (coast-sellers.js; Session 3798), which goes where they go */
/* where one sits with their back to a house wall under each arcade */
const WALL = [-422.95, -397.05], stay = (look, does, at, spot, more) => PEOPLE.push(['-', look, [], { stay: { at, does, ...spot }, ...(more || {}) }]);
export const KEEPERS = ['stall1', 'stall2', 'stall3', 'stall4', 'stall5', 'stall6'], BUYERS = ['maid2', 'man1', 'woman1', 'merchant1', 'woman2', 'sailor2', 'fishwife1', 'lady2', 'woman3', 'man2'];
/* the market, the most crowded spot on the coast: at every stall two at the counter and a third behind them, waiting or on the way past, and at
   every third one more who only looks on */
for (let n = 0; n < 23; n++) {
  if (n === 10) continue; const r = Math.floor(n / 7), i = n % 7, way = n > 20 ? -1 : r === 1 ? 1 : r === 2 ? -1 : i % 2 ? 1 : -1, hz = n > 20 ? 5.4 : r ? 4 : 3.5, z = -way * hz * 0.36, to = way > 0 ? S : N, fro = way > 0 ? N : S, x = (n % 3 - 1) * 0.7, raft = 'raft-' + n, B = (k) => BUYERS[(n * 3 + k) % 10], half = way > 0 ? 1 : -1;
  stay(KEEPERS[(n * 5) % 6], n % 4 === 3 ? 'arms' : 'sell', [6.4 + (n % 5) * 0.2, 18.6 + (n % 4) * 0.3], n % 9 === 3 ? { raft, x: n === 3 ? 0.25 : -0.35, z: z - way * 0.86, yaw: to } /* (a cask stands behind these three) */ : { raft, x, z: z - way * 0.98, yaw: to }, { sells: 'raft' });
  stay(B(0), 'sell', [7.4 + (n % 3) * 0.5, 17.4 + (n % 5) * 0.3], { nap: true, raft, x: x + 0.3, z: z + way * 0.95, yaw: fro }, n % 2 ? { carry: 'basket' } : {});
  stay(B(4), n % 2 ? 'look' : 'sell', [8 + (n % 4) * 0.3, 16.8 + (n % 3) * 0.3], { nap: true, raft, x: x - 0.62, z: z + way * 1.02, yaw: fro - 0.25 * half }, n % 3 ? {} : { carry: 'basket' });
  if (n % 3 !== 2) stay(B(7), 'look', [8.4 + (n % 5) * 0.2, 16.4], { nap: true, raft, x: x + (n % 2 ? 1.15 : -0.1), z: z + way * 1.85, yaw: fro + 0.3 * half }, n % 2 ? { carry: 'jar' } : { carry: 'basket' });
  else { stay(B(1), 'talk', [8, 17.2], { nap: true, raft, x: x + 0.55, z: z + way * 1.95, yaw: W }); stay(B(5), 'talk', [8, 17.2], { nap: true, raft, x: x - 0.7, z: z + way * 1.95, yaw: E }, { carry: 'basket' }); }
  if (n % 5 === 3 || n % 5 === 0) stay(BUYERS[(n * 7 + 2) % 10], 'sell', [9, 16.2], { nap: true, raft, x: x + 1.35, z: z + way * 1.0, yaw: fro }, { carry: 'basket' });
}
/* the Avenue: threes who have stopped to talk, in the shade of the arcades and by the fountain; and at the siesta, those who sleep where they sat down */
const three = (x, z, at, looks, turn) => looks.forEach((l, i) => { const a = turn + i * 2.094; stay(l, 'talk', at, { nap: true, x: x + Math.cos(a) * 0.72, z: z + Math.sin(a) * 0.72, yaw: Math.atan2(Math.cos(a), Math.sin(a)) }, i === 0 && /^(lady|walkw)/.test(l) ? { carry: ['parasol', 'parasol2', 'parasol3'][Math.abs(Math.round(x)) % 3] } : {}); });
/* (five of the threes stood in the Avenue until Session 3797, and stand about the Great Court) */
[[153, -400.2, 9.2, 19.4, 'lady2 gent5 walkw3'], [434, -434, 8.8, 20.2, 'walkm1 walkw6 gent2'], [248.4, -400.5, 9.5, 20.6, 'lady6 lady4 suitor'], [309, -400.2, 8.6, 19.8, 'gent1 walkm4 walkw2'], [405.5, -423, 9.1, 20.4, 'walkw5 lady8 gent4'], [181, -419.8, 9, 18.8, 'walkw1 walkm6 walkm3'], [263, -419.8, 9.4, 20, 'lady3 walkw7 gent6'], [327, -419.8, 8.9, 19.6, 'maid1 woman2 man1'],
  [455, -406, 9.3, 20.2, 'walkm7 gent3 walkw5'], [224, -419.8, 8.7, 19.7, 'lady7 walkw0 walkm2'], [445, -380, 9.4, 20.5, 'walkw3 nurse1 walkw1'], [302, -419.6, 9.1, 20.1, 'suitor lady5 gent5'], [345, -419.8, 9.7, 19.9, 'walkm0 walkm4 lady2'], [414, -384, 8.9, 20.6, 'gent6 walkw4 walkm6'],
  [414.5, -398, 9.3, 20.8, 'lady7 gent3 walkw4'], [446.5, -422.5, 9, 20.4, 'lady1 lady5 gent1'], [447, -398.5, 9.6, 19.8, 'walkm2 student1 student3'], [413.5, -422.5, 8.7, 20.2, 'gent2 merchant1 walkm5']].forEach(([x, z, a, b, l], i) => three(x, z, [a, b], l.split(' '), i * 0.7));
for (const [i, [x, s]] of [[166, 1], [199, 1], [213, -1], [257, 1], [290, 1], [301, -1], [332, 1], [371, 1]].entries()) stay(['porter1', 'man2', 'gardener1', 'old3', 'porter2', 'hand3', 'baker1', 'sweeper'][i], 'doze', NAP, { x, z: WALL[s > 0 ? 1 : 0], yaw: s > 0 ? N : S, seat: 0.1 });
/* the open raft's tables, and three in boats */
for (const [i, [x, z, yaw, look]] of [[-3.45, -0.6, E, 'sailor1'], [-1.55, -0.5, W, 'man2'], [-3.45, 0.5, E, 'docker1'], [1.55, 0.2, E, 'merchant1'], [3.45, 0.3, W, 'woman2'], [3.45, -0.7, W, 'sailor3']].entries()) stay(look, 'meal', i < 3 ? [7, 21] : [11, 22], { raft: 'raft-10', x, z, yaw, seat: 0.48 });
stay('boatman1', 'bench', [6, 19], { raft: 'boat-0', x: 0, z: 1.2, yaw: N, seat: 0.34 }); stay('boatman2', 'doze', [10, 17], { raft: 'boat-3', x: 0, z: 1.2, yaw: N, seat: 0.34 }); stay('docker2', 'lift', [6.5, 16.5], { raft: 'barge-0', x: 0, z: 3.9, yaw: E });
/* the kiosks' keepers, inside their counters */
for (const [i, [x, s]] of [[173.5, -1], [236.5, 1], [290.5, -1], [353.5, 1]].entries()) stay(KEEPERS[(i * 2 + 1) % 6], 'sell', [7, 20.5], { x, z: -410 + s * 8.45, yaw: s < 0 ? S : N, y: Y }, { sells: ['coast-flowers', 'coast-fruit', 'coast-lengths', 'coast-buns'][i] });
/* the stalls before the church, and three on the seat round the fig tree */
for (const [i, [x, z, a]] of [[304.6, 122, 1.45], [304.4, 128.4, 1.6], [305.6, 147, 1.62], [308, 153.6, 2.1]].entries()) { const nx = Math.sin(a), nz = Math.cos(a); stay(KEEPERS[(i * 3 + 2) % 6], i % 2 ? 'arms' : 'sell', [6.8 + i * 0.2, 18.2], { x: x - nx * 1.05, z: z - nz * 1.05, yaw: a + PI }, { sells: 'coast-garden' }); if (i !== 1) stay(BUYERS[(i * 3 + 2) % 10], 'sell', [8, 17 - i * 0.4], { x: x + nx * 1.15, z: z + nz * 1.15, yaw: a }, { carry: 'basket' }); }
for (const [i, a] of [2.2, 2.75, 4.4].entries()) stay(['old3', 'old2', 'woman4'][i], ['bench', 'doze', 'bench'][i], [7.8 + i * 0.4, 20 - i * 0.5], { x: 446 + Math.cos(a) * 1.8, z: 200 + Math.sin(a) * 1.8, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), y: 38.47, seat: 0.44 }, i < 2 ? { old: true } : {});
/* the mages' hill (Session 3720): students sitting on the great stair, more in the round court, two scholars on the top street, a sweeper, and
   an old mage who feeds the doves (`DOVES`: where the crumbs fall; coast-folk-crowd.js has the birds) */
export const DOVES = { x: 352.6, z: -603.2 };
stay('mage1', 'feed', [6.6, 19.2], { x: 351, z: -601.6, yaw: Math.atan2(-1.6, 1.6) }, { old: true });
for (const [l, does, x, z, a, b] of [['student1', 'read', 426.9, -482.2, 8, 20], ['student2', 'chat', 427.8, -482.2, 8, 20], ['student3', 'read', 433.6, -496, 9, 21], ['walkm3', 'bench', 432.7, -510.4, 9.4, 20.6], ['student2', 'read', 433.6, -510.4, 9.4, 20.6]]) stay(l, does, [a, b], { x, z, yaw: S, edge: 0.03 });
three(355.5, -613.5, [8.6, 20.4], ['student3', 'student2', 'scholar1'], 0.4); stay('sweeper', 'sweep', [6, 12.6], { x: 341, z: -593.5, yaw: 0.8 }, { broom: true });
stay('scholar1', 'talk', [9, 19], { x: 440, z: -634.4, yaw: E }); stay('envoy', 'talk', [9, 19], { x: 441.3, z: -634.4, yaw: W });
/* rods over the quay's edge */
stay('angler1', 'fish', [5.6, 11.8], { x: 330, z: -303.75, yaw: S, y: 3.24, edge: 0.02 }); stay('angler2', 'fish', [6.4, 19.2], { x: 336.6, z: -304.45, yaw: S, y: 3.24, edge: 0.02 }); stay('boyfish', 'fish', [8, 18], { x: 337.7, z: -304.5, yaw: S, y: 3.24, edge: 0.02 }, { child: true });
stay('angler1', 'fish', [5.4, 19], { x: 646.0, z: -416, yaw: E, y: 3.07, edge: 0.02 });
/* in the fields: at the hoe and the reaping, at the threshing floor, the press and the well; one at each mill; a shepherd */
/* (five who reap side by side, each a little behind the last, all of one swing) */
const FIELD = [6, 18.6], hand = (look, x, z, yaw) => stay(look, 'hoe', FIELD, { x, z, yaw }, { tool: 'hoe' });
for (let i = 0; i < 5; i++) { const q = REAP.at(i * 4.2, i * -0.35); stay('hand' + [1, 3, 4, 6, 1][i], 'reap', FIELD, { nap: true, x: q[0], z: q[1], yaw: REAP.yaw }); }
hand('hand4', -128, -484, 0.6); hand('hand2', -205, 158, 2.4); hand('hand5', -207, 154, 2.3); hand('hand1', -274, 322, 0.2); hand('hand4', -271, 325, 0.3); hand('hand3', -226, -254, 1.9); hand('hand5', -229, -250, 2);
stay('hand6', 'talk', FIELD, { x: -181.5, z: 275.6, yaw: 0.6 }); stay('hand5', 'talk', FIELD, { x: -182.2, z: 274.5, yaw: 0.6 + PI }); stay('woman1', 'talk', [6, 12], { x: 112.4, z: 437.6, yaw: 0.8 }, { carry: 'jar' }); stay('woman3', 'talk', [6, 12], { x: 111.6, z: 438.6, yaw: 0.8 + PI });
for (const [i, [x, z]] of [[-60, -650], [40, -690], [140, -730], [170, 470], [-230, 430]].entries()) stay(['miller1', 'miller2'][i % 2], i % 2 ? 'arms' : 'lift', [6, 18.4], { x: x + 6.2, z: z + 4.2, yaw: 2.3 });
stay('shepherd', 'arms', [5.6, 19.6], { x: -446, z: -368, yaw: 1.2 + PI }, { carry: 'crook' });
/* the old men of Portclare, on their bench by the water */
export const BENCH = { x: 440.6, z: 722, yaw: E, y: 2.75 };
for (const [i, o] of [-0.62, 0.04, 0.7].entries()) stay(['old3', 'oldsailor1', 'old4'][i], i === 1 ? 'doze' : 'bench', [7.6 + i * 0.3, 20 - i * 0.6], { x: BENCH.x, z: BENCH.z + o, yaw: E, y: BENCH.y, seat: 0.47 }, { old: true });
/* the south court (Session 3763): its four stalls and who is at them, the bowls, the seats round the planes, the carter and his horse, a woman
   filling her jar. Those who cross it are the old town's own, on their way between the gate and the stair */
{
  const ring = (n, a, more) => { const [x, z] = PLANES[n]; return { x: x + Math.cos(a) * 1.72, z: z + Math.sin(a) * 1.72, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), y: COURT, seat: 0.46, ...more }; };
  const slab = (n, o, more) => { const [x, z, t] = BENCHES[n], k = n === 2 || n === 3 ? E : n === 4 ? E : t + PI; return { x: x + o * Math.cos(t), z: z - o * Math.sin(t), yaw: k, y: COURT, seat: 0.49, ...more }; };
  const at = (n, u, v, turn = 0) => { const [x, z, t] = STALLS[n]; return { x: x + u * Math.cos(t) + v * Math.sin(t), z: z - u * Math.sin(t) + v * Math.cos(t), yaw: v > 0 ? t + turn : t + PI + turn }; };
  /* behind the stalls, and before them */
  for (const [n, look, does, u] of [[0, 'old4', 'arms', 0.9], [1, 'hand5', 'sell', 0.1], [2, 'woman4', 'sell', -0.3], [3, 'hand3', 'arms', -0.5]]) stay(look, does, [6.7 + n * 0.2, 18.2 + n * 0.2], at(n, u, -0.95 - (n === 0 ? 0.3 : 0)), { sells: ['south-pots', 'south-roots', 'south-clothes', 'south-baskets'][n] });
  stay('maid2', 'look', [8.6, 12.4], at(0, -0.4, 1.7), { carry: 'basket' }); stay('woman3', 'sell', [8.1, 17.6], { nap: true, ...at(1, 0.25, 1.5) }, { carry: 'basket' }); stay('hand2', 'look', [9.2, 16.8], { nap: true, ...at(1, -0.75, 1.55, 0.3) });
  stay('mother2', 'sell', [8.8, 17.2], { nap: true, ...at(2, 0.1, 1.75) }); stay('girl2', 'look', [8.8, 17.2], { nap: true, ...at(2, 0.85, 1.8, -0.3) }, { child: true }); stay('washer3', 'look', [15.4, 18], at(3, 0.2, 1.7), { carry: 'basket' });
  /* bowls: one looks where his lies, two wait with their arms folded, one has an opinion */
  const bowl = (u, v, yaw) => { const t = -0.63; return { x: 443.6 + u * Math.cos(t) + v * Math.sin(t), z: 52.9 - u * Math.sin(t) + v * Math.cos(t), yaw }; };
  for (const [look, does, u, v, yaw, a, b] of [['oldsailor2', 'bowl', -3.6, 0.1, -0.63 - PI / 2, 9.2, 20.4], ['old1', 'watch', -2.2, 1.9, -0.63 - PI / 2 + 0.6, 9.2, 20.4], ['hand6', 'watch', 1.9, 1.95, -0.63 + 0.2, 9.6, 20.4], ['old2', 'watch', 3.1, 1.95, -0.63 + 0.5, 9.6, 20.4]]) stay(look, does, [a, b], { nap: true, ...bowl(u, v, yaw) });
  /* in the shade; at the siesta those who sleep where they sat down */
  stay('old3', 'bench', [7.4, 20.4], ring(0, 2.3), { old: true }); stay('old2', 'doze', [8, 9.1], ring(0, 1.75), { old: true }); stay('woman2', 'bench', [9.4, 18.8], { nap: true, ...ring(0, 3.3) }, { carry: 'basket' }); stay('porter2', 'doze', NAP, ring(3, 2.6)); stay('washer1', 'bench', [16, 20.6], ring(3, 0.9)); stay('washer2', 'bench', [16, 20.6], ring(3, 0.35));
  stay('student3', 'read', [8.6, 12.7], ring(9, 0.4)); stay('lady8', 'bench', [17.4, 20.8], slab(2, -0.4)); stay('gent6', 'bench', [17.4, 20.8], slab(2, 0.4)); stay('sailor4', 'bench', [7.8, 19.6], { nap: true, ...slab(3, 0.2) }); stay('mother1', 'bench', [9, 18.4], { nap: true, ...slab(4, 0.45) });
  /* at the trough */
  stay('hand1', 'arms', [6.4, 18.8], { x: TROUGH.x + 2.1, z: TROUGH.z - 1.9, yaw: W }); stay('watergirl2', 'fill', [7, 11.6], { x: TROUGH.x - 1.7, z: TROUGH.z + 1.05, yaw: N }, { carry: 'jar' }); stay('woman1', 'talk', [7.2, 11.4], { x: TROUGH.x - 0.7, z: TROUGH.z + 1.25, yaw: W });
  /* and what makes a day of it (Session 3786). These have homes, and are seen to come and go: a day is [hour, place, what they do there]. A place with
     `roam` is one whose holder moves about it (coast-court-life.js) */
  const F = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z)), spot = (id, x, z, yaw, more) => put('court ' + id, x, z, yaw, { y: COURT, ...more }), day = (home, look, legs, more) => PEOPLE.push([home, look, legs.map(([h, p, d]) => [h, p === 'home' ? p : 'court ' + p, d || null]), { stays: true, ...(more || {}) }]);
  spot('cook', STAND.x - 0.2, STAND.z + 0.78, N); for (const [i, u] of [-0.55, 0.4].entries()) spot('buy ' + i, STAND.x + u, STAND.z - 0.82, S); spot('buy 2', STAND.x - 1.05, STAND.z - 1.75, F(-1.05, -1.75, 0, 0));
  for (const [i, a] of [4.0, 4.65, 5.3].entries()) { const q = ring(0, a); put('court eat ' + i, q.x, q.z, q.yaw, { y: COURT, seat: q.seat }); } for (const [i, [n, a]] of [[3, 3.5], [3, 4.4], [6, 3.4]].entries()) { const q = ring(n, a); put('court nap ' + i, q.x, q.z, q.yaw, { y: COURT, seat: q.seat }); }
  for (let i = 0; i < 3; i++) spot('chase ' + i, CHASE.x + CHASE.r, CHASE.z + 0.1 * i, S, { roam: 'chase', n: i });
  spot('quarrel 0', 412.6, 42.3, F(412.6, 42.3, 413.7, 41.4)); spot('quarrel 1', 413.7, 41.4, F(413.7, 41.4, 412.6, 42.3), { roam: 'huff' }); spot('unload', 412.9, 45.3, W);
  spot('line', LINE.a[0] + 0.5, LINE.a[1] - 0.75, S, { roam: 'line' }); spot('crumbs', PIGEONS[0][0] - 1.5, PIGEONS[0][1] - 1.1, F(-1.5, -1.1, 0, 0)); spot('sweep', 427.6, 38.6, E, { roam: 'sweep' });
  for (const [i, [x, z, tx, tz]] of [[437.2, 33.4, 430, 36], [441.8, 45.9, 444, 44], [427.6, 41.4, 431, 43], [436.4, 51.3, 434.4, 49.8], [417, 45.4, 412, 42], [446.9, 49.4, 444, 53]].entries()) spot('flowers ' + i, x, z, F(x, z, tx, tz));
  spot('piper', RING.piper[0], RING.piper[1], N); for (let i = 0; i < 8; i++) { const a = Math.PI * (1.02 + 0.96 * i / 7) + (i % 3) * 0.03, r = RING.r - (i % 2) * 0.35, x = RING.x + Math.cos(a) * r, z = RING.z + 0.4 + Math.sin(a) * r; spot('ring ' + i, x, z, F(x, z, RING.x, RING.z + 1.4)); }
  for (let i = 0; i < 4; i++) spot('dance ' + i, RING.x + (i < 2 ? -0.9 : 0.9), RING.z + (i % 2 ? 0.5 : -0.5), i % 2 ? N : S, { roam: 'dance', n: i });
  for (const [i, [u, v]] of [[-0.6, 2.1], [0.6, 2.2], [-0.4, -2.0]].entries()) { const [x, z] = strip(u, v); spot('bowls ' + i, x, z, F(x, z, ...strip(u + 0.8, 0))); }
  for (const [i, a] of [0.5, 2.5].entries()) { const x = BRAZIER.x + Math.cos(a) * 0.85, z = BRAZIER.z - Math.sin(a) * 0.85; spot('fire ' + i, x, z, F(x, z, BRAZIER.x, BRAZIER.z)); }
  const H = ['300,60', '312,80', '340,72', '352,92', '372,86', '330,100', '296,96', '380,104'], h = (i) => H[i % H.length];
  day(h(0), 'baker1', [[8.2, 'cook', 'ladle'], [20.8, 'home']], { sells: 'south-pan' }); day(h(1), 'sweeper', [[5.7, 'sweep', 'sweep'], [7.6, 'home']]); day(h(2), 'old1', [[6.8, 'crumbs', 'feed'], [12.9, 'home']], { old: true });
  day(h(3), 'washer2', [[7.6, 'line', 'hang'], [10.3, 'home'], [16.8, 'line', 'hang'], [17.9, 'home']]); day(h(4), 'porter1', [[7, 'unload', 'lift'], [12.8, 'home'], [15.3, 'unload', 'lift'], [17.8, 'home']]);
  day(h(5), 'woman1', [[8.8, 'flowers 0', 'sell'], [9.5, 'flowers 1', 'sell'], [10.2, 'flowers 2', 'sell'], [10.9, 'flowers 3', 'look'], [11.6, 'flowers 4', 'sell'], [12.3, 'flowers 5', 'look'], [13, 'home'], [15.6, 'flowers 1', 'sell'], [16.3, 'flowers 5', 'look'], [17, 'flowers 3', 'look'], [17.7, 'flowers 0', 'sell'], [18.6, 'flowers 2', 'sell'], [19.6, 'home']], { carry: 'basket' });
  /* the quarrel, those who buy and eat, and what they do with their evening */
  day(h(6), 'porter2', [[9, 'quarrel 0', 'argue'], [12.9, 'home'], [17.8, 'ring 0', 'clap'], [21.5, 'home']]); day(h(7), 'fishwife1', [[9, 'quarrel 1', 'argue'], [12.9, 'home'], [18, 'ring 1', 'clap'], [21.4, 'home']]);
  day(h(1), 'man1', [[10.6, 'buy 0', 'sell'], [11.4, 'eat 0', 'meal'], [13, 'nap 0', 'doze'], [15, 'home'], [17.6, 'ring 2', 'clap'], [21.5, 'home']]); day(h(2), 'docker1', [[11.3, 'buy 0', 'sell'], [12.4, 'eat 1', 'meal'], [13.2, 'nap 1', 'doze'], [14.9, 'home'], [17.9, 'ring 3', 'clap'], [21.6, 'home']]);
  day(h(3), 'woman3', [[10.9, 'buy 1', 'look'], [12.2, 'eat 2', 'meal'], [13.1, 'home'], [18.1, 'dance 0', 'dance'], [21.3, 'home']]); day(h(4), 'hand3', [[12, 'buy 1', 'sell'], [12.9, 'nap 2', 'doze'], [14.8, 'home'], [18.1, 'dance 1', 'dance'], [21.3, 'home']]);
  day(h(5), 'hand1', [[11, 'buy 2', 'arms'], [12.5, 'buy 0', 'sell'], [13.2, 'home'], [17.7, 'buy 0', 'sell'], [18.7, 'bowls 0', 'watch'], [20.6, 'home']]); day(h(6), 'maid1', [[17.4, 'buy 1', 'look'], [18.4, 'ring 4', 'clap'], [21.4, 'home']], { carry: null });
  for (const [i, k] of ['boy2', 'girl3', 'boy4'].entries()) day(h(i * 2), k, [[9.3 + i * 0.05, 'chase ' + i, 'run'], [13, 'home'], [15.4 + i * 0.05, 'chase ' + i, 'run'], ...(i < 2 ? [[18.2, 'dance ' + (i + 2), 'dance'], [20.6, 'home']] : [[18.2, 'home']])], { child: true });
  day(h(7), 'old4', [[17.4, 'piper', 'pipe'], [21.6, 'home']], { carry: 'tabor' }); for (const [i, k] of ['woman4', 'man2', 'mother3'].entries()) day(h(i + 1), k, [[17.6 + i * 0.2, 'ring ' + (5 + i), 'clap'], [21.3 + i * 0.1, 'home']]);
  day(h(4), 'sailor1', [[16, 'bowls 1', 'watch'], [20.4, 'home']]); day(h(5), 'oldsailor1', [[15.8, 'bowls 2', 'watch'], [20.4, 'home']], { old: true });
  day(h(0), 'angler1', [[21.4, 'fire 0', 'warm'], [23.7, 'home']]); day(h(3), 'boatman1', [[21.5, 'fire 1', 'warm'], [23.7, 'home']]);
  /* deep in the night one is still there, asleep where he sat down */
  stay('drunk', 'doze', [23.6, 5.2], slab(0, 0.1));
}
/* the Great Court's own fruit seller, inside the counter (Session 3797). The last of the table, so that nobody else's number moves */
stay('stall3', 'sell', [7, 21.4], { x: 410.5, z: -430.85, yaw: S, y: Y }, { sells: 'court-fruit' });
