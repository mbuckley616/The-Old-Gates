/* The Mark's people: where they walk, what they stand at, and each one's day (Session 4044). Read by world/mark-folk-crowd.js, which is Ironhaven's crowd with this plan.
   It is told by the trade and not by the person. A terrace has its work (`crew`), the crew is at it from first light, walks to the nearest fire of the great stair when the sun is high, goes back,
   and in the evening is at a neighbour's door, the baths or the inn, and home. The fires have their own people besides, who are there from morning until dark: the old, with something in their
   hands, and the children round them. "At each terrace on its way the stair stops at a fire under a roof. That is where the city lives" (docs/regions/the-mark.md).
     A place is said as the city is measured, (terrace, s along it, u out from the wall behind it), or in the street's own frame about its fire; `y` is always given, because a terrace reaches
   out past the land under it. The ways were found by walking the built city (a line as far from everything solid as there is room for) and carry their height as a third number, which only the crowd
   here reads. A way called `quay` lies under the harbour's deck: ironhaven-folk-ways.js says what the name does. Every roll is by place and index, so a day is the same day for everybody */
import { front, level, on, QUAY } from './mark-plan.js';
import { at as street } from './mark-street-draw.js';
import { FX, FZ } from './mark-street-fires.js';
import { rng } from '../core/util.js';

export const WAYS = [
  ['e0', [[831.7,202.9,6.1],[774.4,185.1,6.1],[715.3,171.4,6.1],[696.7,172.4,6.1]], 4],
  ['e1', [[840.9,173.3,22.1],[830.8,172.3,22.1],[782.6,158.8,22.1],[724.7,139.7,22.1],[709.6,137.6,22.1],[701.6,129.9,22.1]], 4],
  ['e2', [[851.1,140.9,38.1],[793.8,123,38.1],[735.5,104.9,38.1],[678.3,87,38.1],[657.3,90.4,38.1],[642,82.5,38.9],[632.4,79.5,39.4],[624.8,77.1,38.1],[618.1,68.3,38.1]], 5],
  ['e3', [[861.2,108.4,54.1],[803.9,90.6,54.1],[745.7,72.4,54.1],[688.4,54.6,54.1],[667.4,58,54.1],[652.1,50,54.9],[642.5,47.1,55.4],[634.9,44.7,54.1],[628.2,35.8,54.1]], 5],
  ['e4', [[871.6,75,70.1],[814.3,57.1,70.1],[794.6,53.1,70.1],[736.7,34,70.1],[689,22.3,70.1],[681.3,26.7,70.1],[662.2,17.6,70.9],[652.6,14.6,71.4],[645,12.2,70.1],[638.4,3.3,70.1]], 5],
  ['e5', [[881.7,42.5,86.1],[824.4,24.7,86.1],[765.9,7.5,86.1],[712.4,-9.2,86.1],[684.3,-8,86.1],[672.3,-14.9,86.9],[662.8,-17.9,87.4],[655.1,-20.2,86.1],[648.5,-29.1,86.1]], 5],
  ['e6', [[883.5,6.4,102.1],[826,-10.5,102.1],[802.1,-14.7,102.1],[745.3,-34,102.1],[706.5,-37.2,102.1],[704.2,-34.8,102.1],[687.1,-42.2,102.1],[686.3,-43,102.1],[685.8,-43.1,102.1],[685.4,-43.3,102.1],[684.9,-43.4,102.1],[683.4,-47,102.5],[673.8,-50,103.6],[667.8,-50.8,102.1],[640.5,-64.1,102.1]], 5],
  ['w2', [[617.2,68,38.1],[567.7,52,38.1],[562,53.4,38.1],[538.3,45.5,38.1]], 5],
  ['w3', [[627.3,35.5,54.1],[614.3,36.7,54.1],[558.7,13.6,54.1],[543.9,9,54.1]], 5],
  ['w4', [[637.4,3,70.1],[579.5,-12.9,70.1],[558.5,-19.4,70.1]], 5],
  ['w5', [[647.5,-29.4,86.1],[612.3,-37.3,86.1],[564.1,-55.9,86.1]], 5],
  ['w6', [[639.6,-64.4,102.1],[583,-84.6,102.1],[575.2,-89.7,102.1]], 5],
  ['wb3', [[542.7,11.2,54.2],[505,-0.5,54.1],[501.6,-3.1,54.1]], 4],
  ['wb5', [[562.9,-53.7,86.2],[525.2,-65.4,86.1],[521.8,-68.1,86.1]], 4],
  ['wb1', [[522.8,76.8,22.2],[491.9,69.8,22.3],[482,61.4,22.1]], 3],
  ['w0', [[582.6,126.8,6.1],[571.4,129.1,6.1],[528.2,113,6.1],[513.4,106.8,6.1]], 4],
  ['w1', [[592.7,94.4,22.1],[579.5,96.5,22.1],[522.5,77.7,22.2],[522.1,77.1,22.2]], 4],
  ['x0', [[483.3,97.5,6.1],[434.8,88.6,6.1],[414.4,74.9,6.1]], 4],
  ['x1', [[481,61.1,22.1],[450.9,58.6,22.1],[447.2,55.3,22.1],[424.4,43,22.1]], 4],
  ['x2', [[493,29.3,38.1],[451.5,24.7,38.1],[435.1,10.2,38.1]], 4],
  ['x3', [[501.3,-3.8,54.1],[467.5,-6.4,54.1],[454.5,-18.4,54.1]], 4],
  ['x4', [[513.3,-35.6,70.1],[479.8,-39.3,70.1],[454.9,-54.9,70.1]], 4],
  ['x5', [[521.5,-68.7,86.1],[485.2,-71.6,86.1],[465,-87.4,86.1]], 4],
  ['x6', [[533.5,-100.6,102.1],[486.6,-114.7,102.1],[485.1,-116.7,102.1]], 4],
  ['side0_236', [[701.8,172.9,6.1],[703.3,168.1,6.9],[710.1,146.2,22.1]], 3],
  ['side0_378', [[566.2,130.6,6.1],[567.7,125.9,6.9],[574.5,103.9,22.1]], 3],
  ['side1_236', [[711.9,140.4,22.1],[713.4,135.7,22.9],[720.2,113.7,38.1]], 3],
  ['side1_378', [[576.3,98.2,22.1],[577.8,93.4,22.9],[584.7,71.4,38.1]], 3],
  ['side0_500', [[449.7,94.3,6.1],[451.2,89.6,6.9],[458.1,67.6,22.1]], 3],
  ['side1_500', [[459.8,61.9,22.1],[461.3,57.1,22.9],[468.2,35.1,38.1]], 3],
  ['side2_500', [[470,29.4,38.1],[471.5,24.6,38.9],[478.3,2.7,54.1]], 3],
  ['side3_500', [[480.1,-3,54.1],[481.6,-7.8,54.9],[488.4,-29.8,70.1]], 3],
  ['side4_500', [[490.2,-35.5,70.1],[491.7,-40.3,70.9],[498.5,-62.2,86.1]], 3],
  ['side5_500', [[500.3,-68,86.1],[501.8,-72.7,86.9],[508.6,-94.7,102.1]], 3],
  ['g2', [[654.4,89.5,38.1],[656.2,83.8,38.1],[663.4,60.9,54.1]], 12],
  ['g3', [[664.5,57.1,54.1],[666.3,51.3,54.1],[673.5,28.4,70.1]], 12],
  ['g4', [[674.7,24.6,70.1],[676.5,18.9,70.1],[683.6,-4,86.1]], 12],
  ['g5', [[684.8,-7.8,86.1],[686.6,-13.6,86.1],[693.7,-36.5,102.1]], 12],
  ['g6', [[694.2,-37.9,102.1],[695.2,-41.3,102.7],[708.7,-84.7,140.6],[709.3,-86.6,141.3]], 12],
  ['deck', [[654.4,89.5,38.1],[638.3,147.9,38.1]], 8],
  ['deck2', [[645.3,125.5,38.1],[656.5,153.5,38.1],[639,149.1,38.1]], 5],
  ['deck3', [[643.1,132.6,38.1],[629.3,128.3,38.3],[619.7,125.3,39.7],[611.1,122.6,38.1],[602.9,122.2,38.1]], 5],
  ['quay', [[605.9,90.6,2.6],[631.3,96.5,2.6],[640.9,101,2.6],[685.1,115.3,2.6]], 4, 'quay'],
  ['qstair', [[624.3,92.2,2.6],[629.1,88.4,3.8],[674,104,37.5],[675.7,107.1,38.1],[669,106.6,38.1],[651.57,99.77,38.1]], 3, 'quay'],
  ['jet-36', [[615.3,94.1,2.6],[606.5,122.3,2.6]], 1.6, 'quay'],
  ['jet-15.2', [[635.3,100.3,2.6],[625.4,132.3,2.6]], 1.6, 'quay'],
  ['jet28', [[676.4,113.1,2.6],[667.6,141.3,2.6]], 1.6, 'quay'],
  ['court', [[709.6,-87.6,141.3],[710.3,-101.5,142.5]], 8],
  ['courtw', [[708.1,-99.6,141.3],[703.7,-102,141.3],[694.1,-98.2,141.7],[688.8,-101.4,141.3],[687.6,-127.9,141.3],[690.6,-137.5,141.3]], 4],
  ['courte', [[712.8,-96,142],[725.1,-90.1,141.3],[746.8,-95.9,141.3]], 4],
  ['p1', [[482,642.8,19.5],[498.3,652.6,15.8],[514.2,694.2,8],[538.9,744.3,3.9],[539.9,750.9,3.2]], 4],
  ['p2', [[511.9,689.8,8.5],[532.3,676.3,8.8],[580.4,686.6,7.9],[590.3,715.3,5.9]], 3.6],
  ['p3', [[533,717.9,5.9],[468.6,732.9,6.6],[461.3,747.9,5.5]], 3],
  ['p4', [[533,717.9,5.9],[578.8,725.3,5.1],[587.1,750.9,3.1]], 3],
  ['p5', [[461,748.8,5.4],[487.9,748.3,4.7],[498.1,755.7,3.2]], 2.6],
  ['p6', [[499.9,759.9,3.4],[564,754.2,3.4],[575.1,752.4,3.4],[602,756.7,3.4]], 4],
  ['p7', [[540,752,3.4],[540,808,3.4]], 2.6],
  ['p8', [[586,752,3.4],[586,804,3.4]], 2.2],
];

/* ---------------- places ---------------- */
export const PLACES = {};
const deck = (k) => level(k) + 0.12, T = (k, s, u) => on(s, front(k) - 34 + u), rnd = rng('mark:folk:plan');
const add = (id, [x, z], y, to, o) => { if (PLACES[id]) throw new Error('two places called ' + id); PLACES[id] = { x, z, y, ...(typeof to === 'number' ? { yaw: to } : { to }), ...o }; return id; };
/* on a terrace; by a fire of the street, (x, z) from its middle; on the harbour's deck or its quay */
const P = (id, k, s, u, s2, u2, o) => add(id, T(k, s, u), deck(k), T(k, s2, u2), o);
const F = (id, k, x, z, x2, z2, { via, ...o } = {}) => add(id, street(FX + x, FZ(k) + z), deck(k) + (k === 6 ? 0.16 : 0.1), street(FX + x2, FZ(k) + z2), { ...o, ...(via ? { via: via.map(([a, b]) => street(FX + a, FZ(k) + b)) } : {}) });
const D = (id, x, z, x2, z2, o) => add(id, street(x, z), deck(2), street(x2, z2), o), Q = (id, x, z, x2, z2, o) => add(id, street(x, z), QUAY.y, street(x2, z2), { on: 'quay', ...o });
const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)), ring = (n, r, a0, fn) => many(n, (i) => { const a = a0 + i / n * Math.PI * 2; return fn(i, Math.cos(a) * r, Math.sin(a) * r); });
const SEAT = { seat: 0.5 };

/* a few more ways, laid by hand: from the two side stairs' heads in to the street, the top street past the ravine, and round the harbour's fish market */
{ const w = (n, y, wide, ...pts) => WAYS.push([n, pts.map(([x, z]) => [x, z, y]), wide]);
  w('head236', deck(2), 3, T(2, 236, 31), T(2, 236, 20)); w('head378', deck(2), 3, T(2, 378, 31), T(2, 378, 20)); w('head500', deck(6), 3, T(6, 500, 31), T(6, 500, 20)); w('deck4', deck(2), 5, street(2, -116.6), street(41, -116.6)); w('deck5', deck(2), 5, street(2, -133), street(41, -133)); w('deck6', deck(2), 4, street(41, -133), street(41, -100), street(3, -100)); }

/* the five fires: where one sits, where one stands, and who has something to sell there */
export const FIRES = { 2: { sit: [], stand: [] }, 3: { sit: [], stand: [] }, 4: { sit: [], stand: [] }, 5: { sit: [], stand: [] }, 6: { sit: [], stand: [] } };
for (const q of [-1, 1]) for (const z of [-1.45, -0.5, 0.5, 1.45]) FIRES[2].sit.push(F(`f2:b${q}:${z}`, 2, q * 3.38, z, 0, z * 0.3, { ...SEAT, via: [[q * 4.5, z], [q * 4.7, 6.4]] }));
for (const x of [-1.35, -0.45, 0.45, 1.35]) FIRES[2].sit.push(F(`f2:c${x}`, 2, x, 3.48, x * 0.4, 0, { ...SEAT, via: [[x, 4.6], [x, 6.6]] }));
for (const [i, x, z] of [[0, -1.5, -1.9], [1, 1.6, -1.8], [2, 0.1, -2.5]]) FIRES[2].stand.push(F('f2:s' + i, 2, x, z, 0, 0, { via: [[x < 0 ? -2.5 : 2.5, -3], [x < 0 ? -4.6 : 4.6, -2.9], [x < 0 ? -4.7 : 4.7, 6.4]] }));
for (const [i, x, z, a, b] of [[3, -5.2, 4.6, -4.3, 5.4], [4, -4.3, 5.4, -5.2, 4.6]]) FIRES[2].stand.push(F('f2:s' + i, 2, x, z + 2, a, b + 2));
for (const [f, c] of [[0, -3.4], [1, 3.6]]) ring(5, 2.05, 0.4 + f, (i, x, z) => FIRES[3].stand.push(F(`f3:r${f}${i}`, 3, c + x, z, c, 0, { via: [[c * 0.35 + x * 0.6, 2.6], [f ? 1.4 : -1.4, 6.6]] })));
/* the market's counters: who keeps each, and who is before it */
export const STALL3 = [[-6.2, -1, 'fish1'], [0, -1, 'tan2'], [6.2, -1, 'sell1'], [-6.2, 1, 'sell2'], [6.2, 1, 'sell4']].map(([x, d, who], i) => ({ who, keep: F('f3:k' + i, 3, x + 0.2, d * 5.1, x + 0.2, 0, { via: d < 0 ? [[x > 0 ? 3.75 : -3.75, -5.1], [x > 0 ? 3.75 : -3.75, -2.9], [0, -2.7], [0, 6.6]] : [[x, 6.6]] }), buy: [F(`f3:u${i}a`, 3, x - 0.6, d * 3.05, x - 0.5, d * 5, { via: [[0, 2.4], [0, 6.6]] }), F(`f3:u${i}b`, 3, x + 0.6, d * 3.0, x + 0.5, d * 5, { via: [[0, 2.4], [0, 6.6]] })] }));
for (const x of [-1.35, -0.45, 0.45, 1.35]) FIRES[4].sit.push(F(`f4:b${x}`, 4, x, 1.58, x * 0.4, -1.5, { ...SEAT, via: [[x, 2.7], [x, 6.6]] }));
for (const [i, x, z] of [[0, -2.2, -2.7], [1, 2.2, -2.7], [2, 0, -3.8]]) FIRES[4].stand.push(F('f4:s' + i, 4, x, z, 0, -1.5, { via: [[x < 0 ? -2.4 : 2.4, 0.6], [x < 0 ? -2.5 : 2.5, 3], [x < 0 ? -2.5 : 2.5, 6.6]] }));
export const WASH = [[-6.1], [-4.7], [4.2], [5.8]].map(([x], i) => F('f4:w' + i, 4, x, 1.62, x, -1.4, { via: [[x, 3], [x, 6.6]] })), LINE = [-3.4, 0.2, 3.4].map((x, i) => F('f4:h' + i, 4, x, 2.95, x, 3.7, { via: [[x + (x > 0 ? -0.8 : 0.8), 2.95], [x + 0.8, 6.6]] }));
{ const inner = [], outer = []; for (const [r, h, L, n] of [[3.48, 0.46, inner, 0], [4.84, 0.62, outer, 1]]) for (const i of [0, 1, 4, 5, 6, 7, 10, 11]) { const a = (i + 0.5) / 12 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); L.push(F(`f5:${n}${i}`, 5, c * r, s * r, 0, 0, { seat: h, via: n ? [[c * 6.4, s * 6.4], [c > 0 ? 6.4 : -6.4, 6.9]] : [[c * 2.5, s * 2.5], [0.4 * Math.sign(c), 3], [0.4, 6.9]] })); } FIRES[5].sit = inner.flatMap((a, i) => [a, outer[i]]); }
for (const [i, x, z] of [[0, -0.7, 2.4], [1, 0.8, 2.3], [2, 0, -2.4]]) FIRES[5].stand.push(F('f5:s' + i, 5, x, z, 0, 0, { via: [[x || 1.6, z > 0 ? 3.6 : 1.6], [0.4, 6.9]] }));
{ const L = [], R = []; for (let i = 0; i < 9; i++) { const z = -4 + i; for (const [q, A] of [[-1, L], [1, R]]) A.push(F(`f6:${q}:${i}`, 6, q * 4.18, z, 0, z, { ...SEAT, via: [[q * 5.3, z], [q * 5.6, 7.7]] })); } FIRES[6].sit = L.flatMap((a, i) => [a, R[(i * 2) % 9]]); }
for (const [i, x, z, a, b] of [[0, -0.6, 5.7, 0.6, 5.9], [1, 0.6, 5.9, -0.6, 5.7], [2, -1.7, 5.9, 0, 0]]) FIRES[6].stand.push(F('f6:s' + i, 6, x, z, a, b));
/* a second ring of people on their feet before each, on the open terrace */
for (let k = 2; k < 7; k++) for (let i = 0; i < 3; i++) { const x = [-7, 4.8, 8.2][i] + (k % 2) * 0.6, z = 9.4 + (i % 2) * 1.6; FIRES[k].stand.push(F(`f${k}:t${i}a`, k, x, z, x + 1.1, z + 0.2), F(`f${k}:t${i}b`, k, x + 1.1, z + 0.2, x, z)); }

/* ---------------- one's day ---------------- */
export const PEOPLE = [];
/* the houses people live in, by the terrace: the s of each one's middle. The nearest door to it is found when the city stands */
const HOMES = [[151, 165, 192, 223, 249], [110, 125, 144, 157, 173, 223], [142, 157, 192, 216, 235, 260, 264], [110, 122, 134, 185, 194, 206, 242, 202, 265], [136, 177, 236, 252, 260, 265], [112, 130, 141, 152, 168, 203, 217, 227, 265], [146, 176, 206, 215, 227, 235, 243, 259, 267]];
const WEST = [[389, 410, 430], [386, 417, 430], [380, 391, 431, 430], [346, 360, 378, 388, 401, 414, 431], [346, 366, 378, 394, 410, 431], [345, 358, 374, 387, 398, 408, 421, 431], [345, 358, 370, 419, 431]], FAR = [[490, 509, 526], [474, 490, 508, 520, 537], [478, 508, 522], [477, 508], [483, 510, 521, 536], [478, 490, 510, 521, 534, 545], [482, 494, 506, 519]];
const lived = {}, home = (k, s) => { const L = (s > 455 ? FAR : s > 320 ? WEST : HOMES)[k].slice().sort((a, b) => Math.abs(a - s) - Math.abs(b - s)), key = k + (s > 455 ? 'f' : s > 320 ? 'w' : 'e'), n = lived[key] = (lived[key] ?? -1) + 1; return k + ',' + L[n % Math.min(L.length, 5)]; };
const j = (h, by = 0.35) => +(h + (rnd() - 0.5) * 2 * by).toFixed(2), pick = (L) => L[Math.floor(rnd() * L.length)];
/* the seats of each fire at noon are dealt out once, so that nobody is sent to one that is taken */
const deal = {}; for (const k in FIRES) deal[k] = { sit: FIRES[k].sit.slice(), stand: FIRES[k].stand.slice(), n: 0 };
const noonAt = (k) => { const d = deal[k], q = d.n++ % 3 === 2 && d.stand.length ? d.stand : d.sit.length ? d.sit : d.stand; return q.shift() || null; };
/* the old have theirs first */
const OLDS = {}; for (let k = 2; k < 7; k++) OLDS[k] = many(k === 3 ? 2 : 4, () => noonAt(k));
const atFire = (id) => (/^f6:-?1/.test(id) ? pick(['supper', 'supper', 'boast']) : /^f[2-6]:(b|c|0|1)/.test(id) ? pick(['hearth', 'hearth', 'supper', 'chat']) : /t\d[ab]$/.test(id) ? pick(['chat', 'chat', 'ale']) : pick(['warm', 'ale', 'warm']));
const EVENING = {};   /* where one may be in the evening: filled below, by terrace */
/* one of a crew: at `spots[i]` doing `does`; `k`, whose fire they eat at (0: their own terrace's, at `eat`) */
const crew = (k, s, look, spot, does, o = {}) => {
  const day = [[j(o.from ?? 6.9, 0.45), spot, does]], eat = o.eat || (k >= 2 && noonAt(o.fire ?? k));
  if (o.mid) day.push([j(9.4), o.mid[0], o.mid[1]], [j(10.2, 0.2), spot, does]);
  if (eat) { day.push([j(o.noon ?? 11.75, 0.25), eat, o.at || atFire(eat)], [j(13.7, 0.3), o.then ? o.then[0] : spot, o.then ? o.then[1] : does]); }
  const eve = EVENING[k] && EVENING[k].shift(); if (eve) day.push([j(18.2, 0.4), eve[0], eve[1]]); day.push([j(o.to ?? (eve ? 20.9 : 18.7), 0.7), 'home']); PEOPLE.push([home(k, s), look, day, o.more || {}]);
};
/* one who goes to and fro all day between two ends with something on their back */
const carrier = (k, s, look, a, b, carry, o = {}) => { const day = [], n = o.trips || 4, t0 = o.from ?? 7.2, t1 = o.to ?? 17.6; for (let i = 0; i < n; i++) { const t = t0 + (t1 - t0) * i / n; day.push([j(t, 0.12), a, o.doA || 'lift'], [j(t + (t1 - t0) / n / 2, 0.12), b, o.doB || 'look']); } day.push([j(19.4, 0.5), 'home']); PEOPLE.push([home(k, s), look, day, { carry, dwell: 0.12, ...o.more }]); };

/* evening: doors, baths, the inn; `in:` is a door gone in at, found when the city stands */
export const INDOORS = { 'in:inn': [3, 226], 'in:baths': [3, 166], 'in:west': [2, 414], 'in:hall': [6, 398], 'in:dyers': [5, 188], 'in:over': [4, 431] };
const POOL = [[152, 26.4, 2.9], [161, 28.4, 2.2], [171, 26.2, 3.3], [180.4, 28.4, 2.1]], SOAK = [];
POOL.forEach(([s, u, R], p) => many(R > 2.5 ? 6 : 4, (i) => { const a = (i + 0.5) / (R > 2.5 ? 6 : 4) * Math.PI * 2 + p, c = Math.cos(a), n = Math.sin(a), out = R + 1.3; SOAK.push(P(`k3:pool${p}${i}`, 3, s + c * (R - 0.3), u + n * (R - 0.3), s, u, { seat: 0.1, how: 'pool', bath: true, via: [T(3, s + c * out, u + n * out), T(3, s + c * out, 20.6)] })); }));
const BENCH3 = [[147, 32], [166, 32], [185, 32], [218, 30], [226, 30], [234, 30]].flatMap(([s, u], i) => [-0.5, 0.5].map((d) => P(`k3:bench${i}${d}`, 3, s + d, u - 0.02, s + d, u - 5, { ...SEAT })));
const chatAt = (id, k, s, u) => [P(id + 'a', k, s, u, s + 1.1, u + 0.2), P(id + 'b', k, s + 1.1, u + 0.2, s, u)];
const door = (k, s, u) => { const [a, b] = chatAt(`k${k}:door${s}`, k, s, u); (EVENING[k] = EVENING[k] || []).push([a, 'chat'], [b, 'chat']); };
for (const [k, s, u] of [[2, 196, 17.6], [2, 238, 16], [2, 249, 21], [3, 214, 17], [3, 243, 18], [3, 188, 22], [4, 241, 19], [4, 180, 21.6], [5, 206, 20], [5, 229, 20.4], [5, 246, 22], [6, 217, 20], [6, 246, 22], [6, 268, 19]]) door(k, s, u);
for (const s of SOAK.slice(0, 5)) EVENING[2].push([s, 'soak']); for (const s of SOAK.slice(5, 13)) EVENING[3].push([s, 'soak']); for (const s of SOAK.slice(13)) EVENING[4] = [...(EVENING[4] || []), [s, 'soak']]; EVENING[2].push(['in:west', null]); EVENING[3].push(['in:inn', null], ['in:inn', null], ['in:baths', null], ['in:baths', null], ['in:inn', null]); EVENING[4].push(['in:inn', null], ['in:inn', null], ['in:baths', null]); EVENING[6].push(['in:hall', null], ['in:hall', null]);

/* ---------------- the trades ---------------- from the water up */
/* 0, FISH: split at the boards, hung on the frames, smoked behind; nets mended on a log. (The boards and the logs are world/mark-folk.js's own) */
export const BOARDS = [[133, 22.2], [142.6, 22.2], [184, 22.2], [195, 22.2]], LOGS = [[0, 165.4, 28.9, 3.4], [0, 217.6, 27.4, 2.6], [1, 214, 29.6, 2.8], [1, 224.6, 29.6, 2.8]];
const eat0 = [...ring(6, 1.75, 0.2, (i, x, z) => P('k0:fire' + i, 0, 167 + x, 18 + z, 167, 18)), ...ring(4, 1.6, 3.6, (i, x, z) => P('k0:fireb' + i, 0, 228 + x, 31.4 - Math.abs(z), 228, 31.8))];
BOARDS.forEach(([s, u], b) => many(3, (i) => crew(0, s, ['fish1', 'fish4', 'fish2', 'fish5', 'fish3', 'fish6', 'fish2', 'fish4', 'fish1', 'fish6', 'fish5', 'fish3'][b * 3 + i], i < 2 ? P(`k0:board${b}${i}`, 0, s - 0.65 + i * 1.3, u - 0.86, s - 0.65 + i * 1.3, u) : P(`k0:board${b}${i}`, 0, s + 0.1, u + 0.86, s + 0.1, u), 'split', { from: 6.3, eat: b * 3 + i < 8 ? eat0[b * 3 + i] : null, at: i % 2 ? 'warm' : 'ale' })));
[[130, 26.4], [150, 26.4], [182, 26.4], [202, 26.4]].forEach(([s, u], i) => crew(0, s, ['fish6', 'port3', 'fish5', 'haul3'][i], P('k0:peg' + i, 0, s, u, s, u + 3), 'peg', { eat: i < 2 ? eat0[8 + i] : null, at: 'warm' }));
[[127, 9.4], [140.2, 9.4]].forEach(([s, u], i) => crew(0, s, ['fish4', 'wife4'][i], P('k0:smoke' + i, 0, s, u, s, u - 3), i ? 'lift' : 'peg', {}));
many(3, (i) => crew(0, 170, ['old2', 'fish3', 'man3'][i], P('k0:net' + i, 0, 164.3 + i * 1.1, 28.9, 164.3 + i * 1.1, 32, SEAT), 'mend', { from: 7.6, more: i ? {} : { old: true } })); many(2, (i) => crew(0, 214, ['old4', 'rope4'][i], P('k0:boat' + i, 0, 217.1 + i, 27.4, 217.1 + i, 31, SEAT), i ? 'mend' : 'carve', { from: 8, more: i ? {} : { old: true } }));
const drop0 = P('k0:drop', 0, 160.5, 24, 160.5, 28), take0 = P('k0:take', 0, 232, 25, 232, 30), smoke0 = P('k0:smokedoor', 0, 133.6, 9.6, 133.6, 6);
carrier(0, 223, 'port4', take0, drop0, 'codpole'); carrier(0, 192, 'port1', drop0, smoke0, 'codpole', { from: 7.6 }); carrier(0, 165, 'port3', P('k0:take2', 0, 236, 30.6, 236, 34), P('k0:drop2', 0, 198.6, 23.4, 195, 22.2), 'basket', { from: 6.6 });
/* 1, SHIPS: the one on the stocks, the rope laid down the length of the walk, sails */
const eat1 = [...ring(5, 1.7, 0.5, (i, x, z) => P('k1:fire' + i, 1, 131.6 + x, 20 + z, 131.6, 20)), ...ring(5, 1.7, 0.2, (i, x, z) => P('k1:fireb' + i, 1, 212 + x, 20 + z, 212, 20))];
[[112.5, 22.9, 26], [119, 22.7, 26], [124.6, 23, 26], [115, 31.6, 28]].forEach(([s, u, v], i) => crew(1, s, ['haul4', 'handw3', 'fish5', 'rope3'][i], P('k1:hull' + i, 1, s, u, s, v), 'drive', { eat: i < 3 ? eat1[i] : null, at: 'ale', more: { tool: null } }));
many(7, (i) => crew(1, 140 + i * 9, ['rope1', 'rope2', 'rope3', 'rope4', 'haul3', 'rope1', 'rope2'][i], P('k1:rope' + i, 1, 141.6 + i * 9, 28.7, 141.6 + i * 9 + 4, 28.4), 'twist', { eat: i < 2 ? eat1[3 + i] : i < 6 ? eat1[3 + i] : null, at: i % 2 ? 'warm' : 'chat' }));
[[213.4, 29.6], [214.6, 29.6], [224, 29.6], [225.2, 29.6]].forEach(([s, u], i) => crew(1, s, ['sail1', 'sail2', 'oldw2', 'wife2'][i], P('k1:sail' + i, 1, s, u, s, u + 3, SEAT), 'mend', { from: 7.6, eat: i < 1 ? eat1[9] : null, at: 'warm', more: i === 2 ? { old: true } : {} }));
carrier(1, 157, 'port2', P('k1:logs', 1, 111, 23.4, 111, 20), P('k1:plank', 1, 127, 25, 122, 27), 'logs'); carrier(1, 173, 'rope4', P('k1:coils', 1, 133.2, 24.6, 134.4, 25), P('k1:boat', 1, 245.6, 24.6, 254, 31), 'coil', { trips: 3 }); carrier(1, 223, 'wife3', P('k1:water', 1, 243, 22, 246, 26), P('k1:watered', 1, 209.4, 21.6, 212, 20), 'yoke', { trips: 3 });
/* 2, GOODS: two cranes, six counters with their backs to the sea, the weigh house */
[[140, 'haul1', 'haul2', 'haul3'], [222, 'haul4', 'haul1', 'handw4']].forEach(([s, ...L], c) => L.forEach((look, i) => crew(2, s, look, P(`k2:crane${c}${i}`, 2, s + (i - 1) * 0.35, 25.4 - i * 1.05, s, 34), 'haul', { from: 7.2, more: { beat: c * 0.4 } })));
const S2 = many(6, (i) => 163 + i * 6.4 + (i > 2 ? 2 : 0)); S2.forEach((s, i) => { crew(2, s, ['sell2', 'sell3', 'sell5', 'sell4', 'sell1', 'fine3'][i], P('k2:keep' + i, 2, s, 30.5, s, 26, { via: [T(2, s + 3.1, 30.6), T(2, s + 3.1, 26)] }), 'sell', { from: 7.4 }); });
const BUY2 = S2.flatMap((s, i) => [P(`k2:buy${i}a`, 2, s - 0.5, 28.1, s - 0.4, 30), P(`k2:buy${i}b`, 2, s + 0.7, 28.0, s + 0.5, 30)]);
crew(2, 180, 'fine2', P('k2:weigh', 2, 183.4, 20.4, 182, 23), 'arms', { from: 7.8 }); crew(2, 180, 'man1', P('k2:tally', 2, 182.2, 21.9, 183.4, 20.4), 'chat', { from: 7.8 });
[['port1', 'k2:crane', 147, 27.6, 'sack'], ['port2', 'k2:crates', 229, 27.6, 'sack'], ['port3', 'k2:side', 212, 28.6, 'basket'], ['port4', 'k2:sledge', 243, 27.4, 'sack']].forEach(([look, id, s, u, carry], i) => carrier(2, s, look, P(id, 2, s, u, s, u + 4), P(id + 'to', 2, 176 + i * 3.2, 20.2 + (i % 2) * 1.2, 180, 12), carry, { from: 7 + i * 0.3 }));
/* 3, THE BATHS and the inn: who feeds the fires under them, washes for them, and lets rooms */
[[152, 21.6, 'wife4', 'sweep'], [171, 21.4, 'man3', 'dig'], [230, 19, 'wife1', 'sweep'], [208.6, 17.6, 'man1', 'dig']].forEach(([s, u, look, does], i) => crew(3, s, look, P('k3:keep' + i, 3, s, u, s + 3, u + 0.5), does, { mid: [P('k3:mid' + i, 3, s + 5, u + 0.6, s, u), 'arms'] }));
[['wife3', 'yoke'], ['port1', 'logs'], ['port4', 'logs']].forEach(([look, carry], i) => carrier(3, 170 + i * 30, look, P('k3:from' + i, 3, 246 - i * 2, 21 + i, 250, 26), P('k3:to' + i, 3, [163, 171, 222][i], [18.2, 17.8, 19.2][i], [163, 171, 226][i], 12), carry, { from: 6.8 + i * 0.4 }));
SOAK.slice(0, 7).forEach((s, i) => PEOPLE.push([home(3, 160), ['old1', 'hand2', 'oldw3', 'old3', 'handw3', 'wife2', 'hand4'][i], [[j(8.6 + i * 0.35), SOAK[(i * 3 + 1) % SOAK.length], 'soak'], [j(12.4 + i * 0.2), BENCH3[i], pick(['chat', 'bench', 'doze'])], [j(17), 'home']], i % 2 ? {} : { old: ['old1', 'oldw3', 'old3'].includes(['old1', 'hand2', 'oldw3', 'old3'][i]) }]));
/* 4, IRON: two at each anvil, and the furnaces fed. Where an anvil is, its smithy says */
export const ANVILS = { 'k4:anvil0': 'mark:east:s166', 'k4:anvil1': 'mark:east:s206', 'k1:anvil': 'mark:west:smithy', 'keep:anvil': 'mark:keep:smithy' }; for (const id in ANVILS) PLACES[id] = { x: 0, z: 0, y: 0, yaw: 0, anvil: ANVILS[id] };
crew(4, 166, 'smith1', 'k4:anvil0', 'hammer', { more: { tool: 'hammer' } }); crew(4, 206, 'smith2', 'k4:anvil1', 'hammer', { more: { tool: 'hammer' } });
[[150, 'smith3', 'smith4'], [190, 'smith2', 'smith1'], [222, 'smith4', 'smith3']].forEach(([s, a, b], i) => { crew(4, s, a, P('k4:feed' + i, 4, s - 0.6, 10.2, s, 6), 'dig', {}); crew(4, s, b, P('k4:tend' + i, 4, s + 1.5, 11.6, s, 7), i === 1 ? 'arms' : 'warm', {}); });
[[160, 'smith4'], [186, 'handw4'], [194, 'smith3']].forEach(([s, look], i) => crew(4, s, look, P('k4:iron' + i, 4, s, 29.4, s, 32), 'drive', {}));
carrier(4, 236, 'port2', P('k4:ore', 4, 240, 26.6, 242, 30), P('k4:oreto', 4, 218.4, 13.6, 222, 6), 'sack'); carrier(4, 178, 'smith4', P('k4:bars', 4, 206, 20, 206, 14), P('k4:barsto', 4, 173, 22, 175, 19), 'logs', { from: 7.8 });
/* 5, CLOTH: five vats, and what comes out of them hung in the wind */
[[156, 24], [160, 26.6], [164.4, 24.2], [212, 24], [216.4, 26.4]].forEach(([s, u], i) => crew(5, s, ['dye1', 'dye2', 'dye4', 'dye3', 'dye1'][i], P('k5:vat' + i, 5, s, u - 1.78, s, u), 'stir', { from: 7.1 }));
[[118.5, 'dye3'], [151, 'wife1'], [183, 'dye4'], [217, 'wife2'], [237, 'dye2']].forEach(([s, look], i) => crew(5, s, look, P('k5:hang' + i, 5, s, 30.9, s, 33), 'hang', { mid: [P('k5:next' + i, 5, s + 2.4, 30.9, s + 2.4, 33), 'hang'] }));
crew(5, 188, 'fine1', P('k5:buy', 5, 189.4, 20.2, 188, 21.2), 'chat', { from: 9 }); crew(5, 188, 'dye3', P('k5:sell', 5, 188.2, 21.3, 189.4, 20.2), 'chat', { from: 9 });
carrier(5, 152, 'wife3', P('k5:well', 5, 246, 24.6, 250, 26), P('k5:water', 5, 168.6, 22.4, 164, 24), 'yoke'); carrier(5, 217, 'dye2', P('k5:wool', 5, 193, 19.6, 188, 14), P('k5:wet', 5, 209, 22, 212, 24), 'hides', { from: 7.7 });
/* 6, THE TOP: the pens, the sledges for the road north, the horn, the gate's snow */
[[168, 23.5, 'shep1', 'rail'], [176, 23.6, 'shep2', 'arms'], [188, 23.5, 'shep3', 'rail'], [194, 23.6, 'shep2', 'rail']].forEach(([s, u, look, does], i) => crew(6, s, look, P('k6:pen' + i, 6, s, u, s, u + 5), does, { mid: [P('k6:hay' + i, 6, s - 3, u - 1.2, s, u + 3), 'dig'] }));
[[206, 'port2'], [210, 'hand6'], [214, 'haul4']].forEach(([s, look], i) => crew(6, s, look, P('k6:sledge' + i, 6, s, 28.8, s, 31), i === 1 ? 'arms' : 'lift', {})); [[121, 18.4], [132, 20.4]].forEach(([s, u], i) => crew(6, s, ['man2', 'port4'][i], P('k6:snow' + i, 6, s, u, s, u + 3), 'dig', { mid: [P('k6:snowb' + i, 6, s + 4, u + 1.2, s + 4, u + 4), 'dig'] }));
crew(6, 150, 'watchman', P('k6:horn', 6, 153.4, 28.6, 153, 34), 'look', { from: 7.5 }); carrier(6, 206, 'port1', P('k6:hides', 6, 226, 28.6, 226, 32), P('k6:hidesto', 6, 208.4, 27.6, 208, 30), 'hides'); carrier(6, 176, 'shep3', P('k6:fodder', 6, 158, 20, 158, 14), P('k6:feed', 6, 181, 23, 181, 27), 'sack', { trips: 3 });

/* WEST of the river, and past the ravine: the same trades with fewer hands, and more of the city's own doors */
[[352, 'tan1'], [366, 'tan2'], [378, 'tan1']].forEach(([s, look], i) => crew(4, s, look, P('w4:hide' + i, 4, s, 25.7, s, 28), 'scrape', { fire: 4 })); [[384, 'port3'], [414, 'man3']].forEach(([s, look], i) => carrier(4, s, look, P('w4:a' + i, 4, s, 24.4, s, 28), P('w4:b' + i, 4, 356 + i * 14, 23.6, 356 + i * 14, 28), 'hides', { from: 7.4 + i }));
const westFire = [[404, 0], [424, 1]].flatMap(([s, n]) => [...many(2, (i) => P(`w2:seat${n}${i}`, 2, s + 2.01 + i * 0.78, 20.36, s + 1.4 + i * 0.78, 21.8, SEAT)), ...many(3, (i) => P(`w2:by${n}${i}`, 2, s - 1.2 - (i % 2) * 0.5, 18.9 + i * 1.1, s, 20))]);
westFire.forEach((id, i) => PEOPLE.push([home(2, 400), ['old3', 'oldw1', 'hand1', 'handw2', 'hand3', 'old4', 'hand5', 'hand6', 'handw1', 'hand4'][i], [[j(i % 5 < 2 ? 8.6 : 10.4), id, i % 5 < 2 ? pick(['hearth', 'chat']) : pick(['ale', 'boast', 'warm'])], [j(14.6), i % 5 < 2 ? id : 'in:west', i % 5 < 2 ? 'hearth' : null], [j(17), id, i % 5 < 2 ? 'chat' : 'boast'], [j(21, 0.8), 'home']], [0, 1, 5].includes(i) ? { old: true } : {}]));
[[390, 27.5], [420, 27.5]].forEach(([s, u], i) => [0, 1].forEach((n) => crew(1, s, ['hand6', 'rope2', 'haul2', 'handw3'][i * 2 + n], P(`w1:boat${i}${n}`, 1, s + 2 * n - 1, u - 2.6, s, u), n ? 'drive' : 'scrape', { from: 7.4 }))); crew(1, 411, 'smith3', 'k1:anvil', 'hammer', { more: { tool: 'hammer' } });
[[378, 'fish2'], [398, 'fish6'], [420, 'fish4']].forEach(([s, look], i) => crew(0, s, look, P('w0:rack' + i, 0, s, 24.6, s, 28), 'peg', { from: 6.6 }));
const h6 = [...ring(4, 1.7, 0.6, (i, x, z) => P('w6:fire' + i, 6, 386 + x, 19 + z, 386, 19)), ...ring(4, 1.7, 0.2, (i, x, z) => P('w6:fireb' + i, 6, 410 + x, 19 + z, 410, 19))]; h6.forEach((id, i) => PEOPLE.push([home(6, 390), ['hand1', 'handw4', 'hand2', 'hand5', 'fine2', 'handw1', 'hand3', 'hand4'][i], [[j(9 + (i % 4) * 0.3), id, i % 2 ? 'boast' : 'ale'], [j(13.4), 'in:hall', null], [j(16.6), id, i % 2 ? 'ale' : 'boast'], [j(20.6), 'home']], {}]));
for (const [k, s] of [[3, 372], [3, 408], [5, 366], [5, 402]]) { const [a, b] = chatAt(`w${k}:${s}`, k, s, 22.5); for (const [i, id] of [a, b].entries()) PEOPLE.push([home(k, s), pick(i ? ['wife1', 'wife2', 'wife4', 'handw2'] : ['man1', 'man2', 'hand3', 'wife3']), [[j(9.4, 0.2), id, 'chat'], ...(i ? [[j(11.2), noonAt(k) || id, 'hearth']] : [[j(11.6), 'home']]), [j(15.2, 0.2), id, 'chat'], [j(18.6), 'home']], i ? {} : { carry: 'basket' }]); }
for (const [k, L] of [[1, [484, 514]], [3, [519, 524]], [4, [474, 516, 530]], [6, [500, 520]], [0, [486, 520]]]) L.forEach((s, i) => { const id = P(`x${k}:${s}`, k, s, 24.4, s, 28); PEOPLE.push([home(k, s), pick(['port1', 'hand6', 'tan2', 'wife4', 'fish6', 'man2', 'port4']), [[j(7.6), id, k === 4 ? 'scrape' : k === 0 ? 'mend' : pick(['drive', 'lift'])], [j(12), 'home'], [j(13.6), id, k === 4 ? 'scrape' : 'dig'], [j(17.8), 'home']], {}]); });
{ const b = [0, 1, 2].map((i) => P('x6:gate' + i, 6, 531 + i * 1.6, 13.2, 533, 11.4)); b.forEach((id, i) => PEOPLE.push([home(6, 520), ['hand2', 'handw3', 'old2'][i], [[j(8.4), id, ['ale', 'chat', 'warm'][i]], [j(12.6), 'home'], [j(14.4), id, 'warm'], [j(19.4), 'home']], i === 2 ? { old: true } : {}])); }

/* and for the evening alone: they come out of the door when the light goes, sit an hour or two in the hot water or with a neighbour, and go in again */
EVENING[2].splice(0).concat(EVENING[3].splice(0), EVENING[4].splice(0), EVENING[5].splice(0), EVENING[6].splice(0)).forEach(([id, does], i) => { if (!does) return; const k = +(/^k(\d)/.exec(id) || [0, 3])[1]; PEOPLE.push([home(k, PLACES[id].at || 200), ['hand4', 'wife1', 'smith1', 'fish2', 'handw1', 'man2', 'haul3', 'dye4', 'hand1', 'oldw2', 'wife3', 'haul2'][i % 12], [[j(18 + (i % 3) * 0.4), id, does], [j(21.1, 0.6), 'home']], i % 12 === 9 ? { old: true } : {}]); });

/* THE HARBOUR'S DECK: the fish market, and what the cranes bring up through the hatches */
const SM = [[16, -112, 'fish1', 1], [26, -112, 'fish5', 1], [36, -112, 'fine3', 0], [16, -127, 'sell3', 0], [26, -127, 'fish2', 1], [36, -127, 'sell2', 0]];
SM.forEach(([x, z, look, f], i) => { crew(2, 262, look, D('d:keep' + i, x + 0.6, z - 0.85, x + 0.6, z + 3, { via: [street(x + 4, z - 1.2), street(x + 4, z + 2.6)] }), f ? 'split' : 'sell', { from: 6.6 }); if (f) crew(2, 262, ['port3', 'fish6', 'wife4', 'sell5', 'fish4', 'wife1'][i], D('d:keepb' + i, x - 1, z - 0.85, x - 1, z + 3, { via: [street(x + 4, z - 1.2), street(x + 4, z + 2.6)] }), 'sell', { from: 7 }); });
const BUYD = SM.flatMap(([x, z], i) => [D(`d:buy${i}a`, x - 0.9, z + 1.5, x - 0.8, z), D(`d:buy${i}b`, x + 0.5, z + 1.55, x + 0.5, z)]);
[[38, 'haul2', 'haul3'], [-34, 'haul1', 'handw3']].forEach(([x, ...L], c) => L.forEach((look, i) => crew(2, 280, look, D(`d:crane${c}${i}`, x + 0.2 * i, -92.6 - i * 1.1, x, -80), 'haul', { from: 7, more: { beat: c * 0.3 } })));
const DF = [[21, -119.5, 5], [-9.6, -97, 4], [-36, -128, 4]].flatMap(([x, z, n], f) => ring(n, 1.75, f, (i, a, b) => D(`d:fire${f}${i}`, x + a, z + b, x, z)));
DF.forEach((id, i) => PEOPLE.push([home(2, 250 + (i % 2) * 130), ['hand4', 'handw1', 'hand1', 'fish3', 'hand3', 'old4', 'hand5', 'handw2', 'port4', 'hand2', 'hand6', 'man2', 'handw4'][i], [[j(8 + (i % 4) * 0.5), id, ['ale', 'warm', 'boast', 'chat'][i % 4]], [j(12.2), DF[(i + 5) % DF.length], ['boast', 'ale', 'warm'][i % 3]], [j(15.6), id, ['chat', 'boast', 'ale'][i % 3]], [j(19.8, 0.7), i % 3 ? 'home' : 'in:west', null], ...(i % 3 ? [] : [[j(22.4), 'home']])], i === 5 ? { old: true } : {}]));
[['port1', 'sack'], ['port2', 'logs'], ['fish6', 'codpole'], ['wife3', 'basket']].forEach(([look, carry], i) => carrier(2, 262, look, D('d:from' + i, [33, -30, 20, 28][i], [-94, -95, -107, -123][i], [36, -33, 20, 28][i], [-91, -90, -112, -127][i]), D('d:to' + i, [8, -20, 8, 7][i], [-136, -134, -131, -98][i], [8, -20, 8, 7][i], [-150, -150, -150, -90][i]), carry, { from: 6.7 + i * 0.4 }));
/* THE QUAY, under the deck at the water's edge, and the back stair between them */
[[17.6, 'haul3', 'fish4'], [-25, 'haul2', 'hand6']].forEach(([x, ...L], c) => L.forEach((look, i) => crew(2, 280, look, Q(`q:crane${c}${i}`, x + 0.2 * i, -141 - i * 1.05, x, -130), 'haul', { from: 7.6, eat: Q(`q:eat${c}${i}`, [12.2, -29][c] + (i ? 1.6 : -1.6), [-142.6, -141][c] + 0.6, [12.2, -29][c], [-142.6, -141][c]), at: 'warm', more: { beat: 0.2 + c * 0.3 } })));
[['port4', 'sack', 22, 30], ['port2', 'sack', -20, -27], ['port1', 'codpole', 6, 14]].forEach(([look, carry, x, x2], i) => carrier(2, 280, look, Q('q:from' + i, x, -140.6, x, -130), Q('q:to' + i, x2, -143.4, x2, -150), carry, { from: 7.6 + i * 0.3, to: 17 }));
[['port3', 'sack'], ['handw3', 'coil']].forEach(([look, carry], i) => carrier(2, 280, look, Q('q:up' + i, -8 + i * 14, -140.4, -8 + i * 14, -130), D('d:top' + i, 32 + i * 2, -141 + i * 2, 34, -148), carry, { trips: 2, from: 8 + i, to: 17 }));
[[-15.2, -110], [28, -112], [-36, -113]].forEach(([x, z], i) => crew(2, 280, ['fish3', 'hand3', 'rope3'][i], Q('q:jetty' + i, x + (i === 1 ? -0.7 : 0.7), z, x + (i === 1 ? -6 : 6), z), ['mend', 'arms', 'rail'][i], { from: 7.8, more: i === 2 ? { old: false } : {} }));

/* THE KEEP: few are let in who have no business there */
const K = (id, x, z, x2, z2, o) => add(id, street(x, z), 141.32, street(x2, z2), o);
[['hand1', -6, -346.6, -4.8, -346, 'boast'], ['handw4', -4.8, -346, -6, -346.6, 'boast'], ['fine2', 6, -347.4, 7.2, -347, 'chat'], ['fine1', 7.2, -347, 6, -347.4, 'chat'], ['man1', 24, -352, 28, -352, 'dig'], ['wife4', -22, -351.4, -26, -351, 'sweep']].forEach(([look, x, z, a, b, does], i) => PEOPLE.push(['keep:' + (i % 3 ? 'men' : 'guests'), look, [[j(8.4), K('keep:' + i, x, z, a, b), does], [j(12.2), 'home'], [j(13.8), 'keep:' + i, does], [j(18.4), 'home']], {}]));
PEOPLE.push(['keep:men', 'smith2', [[7.2, 'keep:anvil', 'hammer'], [12, 'home'], [13.4, 'keep:anvil', 'hammer'], [18, 'home']], { tool: 'hammer' }]);

/* ---------------- who has the fires ---------------- the old, there from morning until dark, with the children about them; and in the evening whoever comes */
const OLD = ['old1', 'oldw1', 'old2', 'oldw2', 'old3', 'oldw3', 'old4'], KEPT = ['knit', 'hearth', 'carve', 'knit', 'doze', 'chat', 'hearth'];
for (let k = 2; k < 7; k++) many(k === 3 ? 2 : 4, (i) => { const a = OLDS[k][i], n = (k * 3 + i) % 7, does = OLD[n].startsWith('oldw') ? ['knit', 'chat', 'hearth'][i % 3] : KEPT[(n + i) % 7] === 'knit' ? 'carve' : KEPT[(n + i) % 7], seated = !/^f3|:s|:t/.test(a); PEOPLE.push([home(k, i % 2 ? 262 : 345), OLD[n], [[j(8 + i * 0.4), a, seated ? does : 'warm'], [j(14.2 + i * 0.3), a, seated ? 'chat' : 'chat'], [j(18.6 + i * 0.5), 'home']], { old: true, ...(i === 3 ? { carry: 'stick' } : {}) }]); });
STALL3.forEach(({ who, keep, buy }, i) => { PEOPLE.push([home(3, 262), who, [[j(7.4, 0.2), keep, 'sell'], [j(18.8), 'home']], {}]); PEOPLE.push([home(3, 340 - (i % 2) * 90), ['wife1', 'hand6', 'fine3', 'man2', 'wife4'][i], [[j(9 + i * 0.3), buy[0], 'sell'], [j(11.2), buy[1], 'sell'], [j(12.4), FIRES[3].stand[i * 2 % 10], 'warm'], [j(14.2), STALL3[(i + 2) % 5].buy[0], 'sell'], [j(16.4), 'home']], { carry: i % 2 ? 'sack' : 'basket' }]); });
WASH.forEach((id, i) => PEOPLE.push([home(4, i % 2 ? 262 : 345), ['wife2', 'wife4', 'tan2', 'man3'][i], [[j(8), id, 'scrub'], [j(11.4), LINE[i % 3], 'hang'], [j(12.6), id, 'scrub'], [j(16.6), 'home']], {}]));
/* whoever has no trade of their own on the terrace comes out to the fire when the sun is high: every seat that is left */
for (let k = 2; k < 7; k++) for (let i = 0; i < 26; i++) { const a = noonAt(k); if (!a) break; const L = k === 6 ? ['hand1', 'fine1', 'handw1', 'hand2', 'fine2', 'handw4', 'hand4', 'hand3'] : ['hand6', 'wife1', 'man2', 'handw2', 'hand5', 'wife2', 'man3', 'wife4', 'hand3', 'handw3', 'wife3', 'man1']; PEOPLE.push([home(k, i % 2 ? 262 : 345), L[(i + k) % L.length], [[j(10.8 + (i % 4) * 0.25), a, atFire(a)], [j(14.6 + (i % 3) * 0.5), 'home']], {}]); }
/* who goes shopping: down the stair with an empty basket, and home up it with a full one */
many(14, (i) => { const k = 2 + (i % 5), a = i % 2 ? BUYD[(i * 5) % 12] : BUY2[(i * 5) % 12], b = i % 2 ? BUYD[(i * 5 + 3) % 12] : BUY2[(i * 5 + 3) % 12]; PEOPLE.push([home(k, i % 3 ? 262 : 345), ['wife1', 'man1', 'wife2', 'handw1', 'wife3', 'fine1', 'man3'][i % 7], [[j(8.4 + (i % 5) * 0.4), a, 'sell'], [j(10 + (i % 5) * 0.4), b, 'sell'], [j(12.4 + (i % 4) * 0.3), 'home'], ...(i % 2 ? [[j(16), a, 'sell'], [j(18.8), 'home']] : [])], { carry: i % 4 === 3 ? 'sack' : 'basket' }]); });
/* up and down the stair all day: snow off the treads, water, wood for the fires */
[[2, 'bucket'], [3, 'logs'], [4, 'yoke'], [5, 'logs']].forEach(([k, carry], i) => carrier(k, 262, ['port4', 'port1', 'wife3', 'haul4'][i], F(`up${k}a`, k, 3, 11.8, 6, 11), F(`up${k}b`, k + 1, -4, 8, -4, 3), carry, { from: 6.8 + i * 0.35, trips: 5, doA: 'look', doB: 'look' }));
/* children: round the fires, up a flight and down again */
{ const LK = ['boy1', 'girl2', 'boy3', 'girl1', 'boy2', 'girl3', 'boy4']; let n = 0; const G3 = (id, mk) => many(4, (i) => { const a = i / 4 * Math.PI * 2; return mk(`${id}:${i}`, Math.cos(a) * 1.5, Math.sin(a) * 1.5); });
  for (const [k, x, z] of [[2, 6, 13], [3, -9.8, 11], [5, 9, 12], [6, -9, 12], [4, 9, 10.5]]) { const s = G3(`c${k}`, (id, a, b) => F(id, k, x + a, z + b, x, z)); many(3, (i) => { const day = []; for (let t = 0; t < 12; t++) day.push([+(8.8 + i * 0.05 + t * 0.32).toFixed(2), s[(t + i) % 4], t % 3 === 2 ? 'play' : 'look']); day.push([13, 'home']); for (let t = 0; t < 8; t++) day.push([+(14.6 + i * 0.05 + t * 0.34).toFixed(2), s[(t * 3 + i) % 4], t % 2 ? 'play' : 'look']); day.push([j(18), 'home']); PEOPLE.push([home(k, i ? 262 : 345), LK[n++ % 7], day, { child: true, quick: 1.55, dwell: 0.02 }]); }); }
  const d = G3('cd', (id, a, b) => D(id, -2 + a * 1.4, -104 + b * 1.4, -2, -104)); many(4, (i) => { const day = []; for (let t = 0; t < 14; t++) day.push([+(9 + i * 0.05 + t * 0.4).toFixed(2), d[(t + i) % 4], t % 3 === 2 ? 'play' : 'look']); day.push([j(17), 'home']); PEOPLE.push([home(2, i % 2 ? 345 : 262), LK[n++ % 7], day, { child: true, quick: 1.5, dwell: 0.02 }]); });
}
/* the night: two with lanterns, one along the stair's terraces and one on the deck, and nobody else */
PEOPLE.push([home(3, 262), 'watchman', [[20.5, F('n:a', 3, -7, 12, 0, 6), 'arms'], [22, F('n:b', 2, 4, 11, 0, 4), 'warm'], [23.5, F('n:c', 4, 2, 10, 0, 2), 'look'], [1.5, 'n:a', 'arms'], [3.2, 'n:b', 'look'], [5.2, 'n:c', 'warm'], [7, 'home']].sort((a, b) => a[0] - b[0]), { lantern: true }]);
PEOPLE.push([home(2, 345), 'watchman', [[1, D('n:e', 4, -128, 10, -128), 'look'], [3, D('n:f', -14, -110, -14, -90), 'look'], [6.6, 'home'], [20.6, D('n:d', 6, -100, 10, -90), 'look'], [22.6, 'n:f', 'look']], { lantern: true }]);

/* PORT BLACKHAND: under the hulls. Places by the region's own numbers; the watch at its gate is world/mark-folk-watch.js */
const B = (id, x, z, y, x2, z2, o) => add('p:' + id, [x, z], y, [x2, z2], o), w = 3.4; let nb = 0;
const port = (look, day, more = {}) => { const L = ['h1', 'h4', 'h6', 'west', 'keel', 'h13', 'h2', 'h5', 'h17', 'h18', 'h0', 'h16']; PEOPLE.push(['port:' + L[nb++ % L.length], look, day.concat([[j(20.4, 0.8), 'home']]).sort((a, b) => a[0] - b[0]), more]); };
[[531, 690.4, 'hand2', 'boast'], [523.4, 693, 'handw1', 'warm'], [524, 690.2, 'hand4', 'ale'], [529.6, 693, 'hand3', 'boast'], [527, 694, 'handw4', 'ale'], [532, 687, 'old4', 'warm']].forEach(([x, z, look, does], i) => { const a = B('great' + i, x, z, 8.2, 527, 689); port(look, [[j(8.6), a, does], [j(12), i % 2 ? a : 'in:ale', i % 2 ? 'supper' : null], [j(14.4), a, does], [j(17.6), a, ['ale', 'boast'][i % 2]]], i === 5 ? { old: true } : {}); });
port('sell5', [[j(7.6), B('sell', 571, 755, w, 571, 760), 'sell'], [j(18), 'in:ale']]); port('hand5', [[j(9), B('buy', 565.5, 763, w, 566, 759), 'sell'], [j(13), B('buy2', 575, 763, w, 575, 759), 'sell'], [j(17), 'in:ale']]); port('fine2', [[j(8.6), B('sell2', 577.4, 755.4, w, 577, 760), 'sell']]);
[[533, 763.2, 'hand1', 'ale'], [530, 762, 'handw2', 'boast'], [506.4, 763.6, 'hand6', 'warm']].forEach(([x, z, look, does], i) => port(look, [[j(9), B('wharf' + i, x, z, w, i < 2 ? 531.5 : 508, i < 2 ? 760 : 762), does], [j(15), 'in:ale'], [j(17), 'p:wharf' + i, 'boast']]));
port('rope3', [[j(8), B('jetty', 540.4, 802, w, 540, 820), 'rail'], [j(14), 'home'], [j(16), 'p:jetty', 'rail']]); port('haul2', [[j(7.2), B('lass', 458, 757, 5.2, 452, 768), 'haul'], [j(12.4), 'in:ale'], [j(14), 'p:lass', 'haul']]); port('rope1', [[j(7.4), B('tar', 471, 758.5, 4.6, 474, 757), 'stir']]); port('smith4', [[j(7.4), B('wright', 465.4, 740.4, 6, 462, 735), 'drive']]);
port('fish5', [[j(6.8), B('fish', 519, 754.8, w, 519, 752), 'split']]); port('fish2', [[j(7), B('fishb', 527, 754.9, w, 527, 752), 'split']]); port('hand4', [[j(10), B('ale0', 509.4, 722.6, 5.6, 510.6, 722.9), 'boast'], [j(16), 'in:ale'], [j(19), 'p:ale0', 'boast']]); port('handw3', [[j(10), B('ale1', 510.6, 722.9, 5.6, 509.4, 722.6), 'boast'], [j(19), 'p:ale1', 'boast']]); port('old3', [[j(9), B('lee', 586.4, 725, 5, 580, 720), 'rail'], [j(15), 'home']], { old: true });
[['port1', 'sack', 548, 756.6, 554, 720], ['port2', 'sack', 594, 757, 570, 722.6], ['port4', 'codpole', 521, 757, 476, 727.5]].forEach(([look, carry, x, z, x2, z2], i) => { const a = B('from' + i, x, z, w, x, 752), b = B('to' + i, x2, z2, [5.2, 5.3, 6.3][i], x2, z2 + 5), day = []; for (let t = 0; t < 4; t++) day.push([j(7.4 + i * 0.3 + t * 2.6, 0.1), a, 'look'], [j(8.7 + i * 0.3 + t * 2.6, 0.1), b, 'look']); port(look, day, { carry, dwell: 0.12 }); });
['boy3', 'girl3', 'boy1'].forEach((look, i) => { const L = many(4, (q) => PLACES['p:c' + q] ? 'p:c' + q : B('c' + q, 546 + Math.cos(q * 1.571) * 1.6, 678.6 + Math.sin(q * 1.571) * 1.8, 8, 546, 678.6)), day = []; for (let t = 0; t < 12; t++) day.push([+(9.2 + i * 0.05 + t * 0.4).toFixed(2), L[(t + i) % 4], t % 3 === 2 ? 'play' : 'look']); PEOPLE.push(['port:' + ['h6', 'h1', 'h4'][i], look, day.concat([[15.4, 'home']]), { child: true, quick: 1.5, dwell: 0.02 }]); });
