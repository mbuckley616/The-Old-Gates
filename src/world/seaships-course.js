// Who is out on the open sea, when, and by what way (Session 3862): numbers and nothing else, so that a script can ask them without the game.
//   A `RUN` is one ship on one way on one day. Which there are is worked out from the day, the hour and the world's own seed (`S.w.seed`) and nothing else:
// two who sail the same sea at the same hour meet the same ships. Nothing here is saved.
//   A way is a line of points in the world (x east, z south), bent off everything that stands in the sea (`KEEP`) and drawn smooth. Its ends lie in the mist of
// a coast or further out than anybody sees, so nobody is seen to come from nowhere.
import { GATES, HARBOURS, ICE, SMALL, THINGS } from './seachart.js';
import { clamp, lerp, rng, smooth } from '../core/util.js';

/* the wind blows this way when nobody says otherwise (render/shared.js, `uWind`) */
export const WIND = [0.8, 0.6];
/* metres a second at full sail, the wind behind her, beside her and against her; `turn`: radians a second at that pace; `long`, `wide`: the half of her as she is
   kept off from others (metres). Yours has 16, 14 and 10 (game/sail.js, `PACE`): the raider's one great sail is a little better than yours before the wind, and worse
   any other way. `rough`: what a high sea takes from her */
export const PACES = {
  trader: { behind: 9.5, beside: 8.5, against: 6, turn: 0.075, cruise: 1, rough: 0.05, long: 15.5, wide: 5.2 },
  patrol: { behind: 17.5, beside: 16.5, against: 13, turn: 0.17, cruise: 0.55, rough: 0.05, long: 20, wide: 3.7 },
  raider: { behind: 18.4, beside: 11.6, against: 7.4, turn: 0.16, cruise: 0.6, rough: 0.3, long: 17.5, wide: 3.2 },
};
/* whose ship she is, the likeliest first, and how many in ten of each (Session 3910; his words, 28 Dec 2026: raiders "predominantly" the Mark's, traders Aurenne's, the Gatelands' of both,
   and warships from the Crown). Rolled off a stream of its own by the run's own id, so that who sails, when and where is what it was */
export const PEOPLE = { trader: ['aurenne', 'gate'], patrol: ['crown'], raider: ['mark', 'gate'] };
const FEW = { trader: 0.3, raider: 0.2 };
export const peopleOf = (kind, id, seed = 0) => PEOPLE[kind][FEW[kind] && rng(`sea:people:${seed}:${id}`)() < FEW[kind] ? 1 : 0];
export const paceOf = (kind, yaw, wx = WIND[0], wz = WIND[1], rough = 0) => { const P = PACES[kind], c = -Math.sin(yaw) * wx - Math.cos(yaw) * wz; return (c > 0 ? lerp(P.beside, P.behind, c) : lerp(P.beside, P.against, -c)) * (1 - P.rough * rough); };

/* what no ship of these comes nearer to than `r` metres: the seven places, that keep their quiet; what else stands in the sea; the two grey harbours. (The ice
   goes round a circle of 210 by 130: all of it is kept clear of) */
const at = (q, r, id) => ({ id, x: q.x, z: q.z, r });
export const KEEP = [
  at(THINGS.light, 330, 'light'), at(THINGS.perch, 330, 'perch'), at(THINGS.town, 430, 'town'), at(THINGS.rings, 470, 'rings'), at(THINGS.fog, 640, 'fog'), at(THINGS.back, 390, 'back'), { id: 'ice', x: ICE[0], z: ICE[1], r: 580 },
  at(SMALL.arch, 120, 'arch'), { id: 'whales', x: SMALL.whales.x + 19, z: SMALL.whales.z - 27, r: 110 }, at(SMALL.stacks, 130, 'stacks'), { id: 'aurenne', x: HARBOURS.aurenne.x + 60, z: HARBOURS.aurenne.z + 60, r: 270 }, { id: 'slige', x: HARBOURS.slige.x - 80, z: HARBOURS.slige.z + 60, r: 270 },
];
/* the squares of the coasts that are countries of their own, to where their mist lies */
export const SQUARES = [{ id: 'vale', x: 0, z: 0, r: GATES.vale }, { id: 'coast', x: 980, z: -2188, r: GATES.coast }];
export const outOf = (x, z) => { let d = 1e9; for (const q of SQUARES) d = Math.min(d, Math.max(Math.abs(x - q.x), Math.abs(z - q.z)) - q.r); return d; };

/* the ways. The traders go out by one side of the way you sail and home by the other, so that they pass you and do not meet you */
const PTS = {
  north: [[2236, -2050], [2500, -2500], [2670, -3700], [3230, -5900], [3860, -7250], [3700, -8800], [3000, -10600], [2350, -12600], [1900, -17200]],
  south: [[1500, -17200], [1900, -12600], [2500, -10400], [3150, -8700], [3250, -7300], [2880, -5900], [2330, -3700], [2250, -2900], [2234, -2350]],
  west: [[2010, -3432], [1980, -4000], [1450, -5200], [750, -6750], [-100, -8300], [-1250, -9500], [-2350, -10500], [-3900, -11200], [-6000, -11500], [-9500, -11600]],
  east: [[-9500, -11000], [-6000, -10900], [-3900, -10500], [-2600, -9800], [-2050, -8900], [-2000, -7900], [-1250, -7200], [-200, -6900], [600, -6350], [1250, -5450], [1800, -4300], [2110, -3432]],
  over: [[-150, -17500], [-400, -14800], [-200, -13100], [900, -12500], [2400, -11800], [3650, -11150], [4000, -9900], [4900, -9150], [6200, -9200], [8000, -9300], [11500, -9500]],
  back: [[11500, -8000], [8000, -8100], [6200, -8300], [5000, -8500], [4150, -8950], [3850, -9800], [3300, -10900], [2200, -11600], [800, -12200], [-600, -12650], [-900, -13600], [-700, -14900], [-600, -17500]],
  coastwise: [[1306, 470], [1750, 420], [2150, -20], [2310, -650], [2360, -1400], [2236, -1800]],
  homeward: [[2236, -1500], [2480, -1300], [2470, -400], [2230, 200], [1780, 620], [1306, 640]],
};
/* the Crown's round, over its own water: a line that closes. Its outward half lies far out (Session 3874): she was in sight of the ways four hours in ten */
const BEAT = [[2360, -2000], [2440, -2900], [2620, -4100], [3300, -5500], [4400, -5500], [5300, -4200], [5600, -2500], [5350, -900], [4200, 100], [2700, 500], [1850, 720], [1470, 640], [1480, 250], [1960, -110], [2290, -900]];
/* the raider's: in from beyond, across the ways, and out again */
const PROWL = [
  [[-9500, -11300], [-6000, -11200], [-3600, -10800], [-1700, -9950], [200, -9850], [1700, -9300], [2750, -8200], [3450, -6700], [3950, -5500], [5000, -4300], [7500, -3600], [11500, -3500]],
  [[900, -17500], [1100, -13800], [1000, -11500], [1700, -9600], [2750, -8200], [3300, -6500], [3950, -5600], [4300, -4200], [3700, -2600], [3500, -1500], [4600, -800], [8500, -600]],
  [[8500, -2000], [4600, -2200], [3100, -2700], [2650, -3700], [2500, -4900], [1900, -6300], [500, -7700], [-300, -8950], [-1400, -9500], [-2600, -10350], [-4200, -10950], [-9500, -11150]],
];

/* a line drawn smooth through its points, bent off what must be kept clear of, and laid out by the metre */
export class Way {
  constructor(pts, { closed = false, step = 30 } = {}) {
    const n = pts.length, cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), g = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]); let P = [];
    for (let i = 0; i < (closed ? n : n - 1); i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), k = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step)); for (let j = 0; j < k; j++) P.push([cr(a[0], b[0], c[0], d[0], j / k), cr(a[1], b[1], c[1], d[1], j / k)]); }
    if (!closed) P.push(pts[n - 1].slice()); const m = P.length, end = closed ? -1 : 3;
    for (let r = 0; r < 40; r++) {
      for (let i = 0; i < m; i++) { if (!closed && (i < end || i > m - 1 - end)) continue; const p = P[i]; for (const q of KEEP) { const dx = p[0] - q.x, dz = p[1] - q.z, l = Math.hypot(dx, dz) || 1, R = q.r + 30; if (l < R) { p[0] = q.x + dx / l * R; p[1] = q.z + dz / l * R; } } for (const q of SQUARES) { const dx = p[0] - q.x, dz = p[1] - q.z, R = q.r + 45; if (Math.abs(dx) < R && Math.abs(dz) < R) { if (R - Math.abs(dx) < R - Math.abs(dz)) p[0] = q.x + Math.sign(dx) * R; else p[1] = q.z + Math.sign(dz) * R; } } }
      P = P.map((p, i) => { if (!closed && (i < 1 || i > m - 2)) return p; const a = P[(i - 1 + m) % m], b = P[(i + 1) % m]; return [p[0] * 0.5 + (a[0] + b[0]) * 0.25, p[1] * 0.5 + (a[1] + b[1]) * 0.25]; });
    }
    if (closed) P.push(P[0].slice()); this.closed = closed; this.P = P; this.D = [0]; for (let i = 1; i < P.length; i++) this.D.push(this.D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); this.len = this.D[this.D.length - 1];
  }
  seg(s) { const D = this.D; let a = 0, b = D.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (D[m] <= s) a = m; else b = m; } return a; }
  wrap(s) { return this.closed ? ((s % this.len) + this.len) % this.len : s; }
  /* where the line is at `s` metres, and which way it goes there; past its end it goes straight on */
  at(s, out = {}) {
    s = this.wrap(s); const i = this.seg(clamp(s, 0, this.len - 0.01)), a = this.P[i], b = this.P[i + 1], l = this.D[i + 1] - this.D[i] || 1, t = (s - this.D[i]) / l; out.x = a[0] + (b[0] - a[0]) * t; out.z = a[1] + (b[1] - a[1]) * t; out.yaw = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])); return out;
  }
  /* the nearest of it to a place, looked for from `s` a little back and further on; `far`: over all of it */
  near(x, z, s, far) { let best = s, d = 1e18; const go = (a, b, h) => { for (let q = a; q <= b; q += h) { if (!this.closed && (q < 0 || q > this.len)) continue; const p = this.at(q, _n), e = (p.x - x) ** 2 + (p.z - z) ** 2; if (e < d) { d = e; best = q; } } }; if (far) go(0, this.len, 40); else go(s - 40, s + 160, 20); const c = best; go(c - 20, c + 20, 4); return best; }
  /* the hours it takes a kind of ship to be `s` metres along it, and the other way about */
  clock(kind, day) { const key = kind + day; const C = this.C || (this.C = {}); if (C[key]) return C[key]; const T = [0], c = PACES[kind].cruise; for (let i = 1; i < this.P.length; i++) { const p = this.at((this.D[i] + this.D[i - 1]) / 2, _n); T.push(T[i - 1] + (this.D[i] - this.D[i - 1]) / (paceOf(kind, p.yaw) * c) * 24 / day); } return (C[key] = T); }
  when(kind, day, h) { const T = this.clock(kind, day), n = T.length - 1; if (this.closed) h = ((h % T[n]) + T[n]) % T[n]; if (h >= T[n]) return this.len; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= h) a = m; else b = m; } return lerp(this.D[a], this.D[b], (h - T[a]) / (T[b] - T[a] || 1)); }
}
const _n = {}, made = {};
export const way = (id) => made[id] || (made[id] = id === 'beat' ? new Way(BEAT, { closed: true }) : id.startsWith('prowl') ? new Way(PROWL[+id.slice(5)]) : new Way(PTS[id]));
export const WAYS_ALL = [...Object.keys(PTS), 'beat', ...PROWL.map((_, i) => 'prowl' + i)];

/* which leave on a day, each with the hour. `often`: how many of a way's in a day (a part of one is a chance of one) */
export const OFTEN = { north: 0.9, south: 0.8, west: 0.6, east: 0.6, over: 0.45, back: 0.45, coastwise: 0.7, homeward: 0.7 };
function wants(day, seed) {
  const out = []; for (const id in OFTEN) { const r = rng(`sea:run:${seed}:${day}:${id}`), n = Math.floor(OFTEN[id] + r()), off = r(); for (let i = 0; i < n; i++) out.push({ id: `trader:${day}:${id}:${i}`, kind: 'trader', way: id, day, hour: ((i + 0.2 + 0.6 * r() + off) % n) * 24 / n }); }
  { const r = rng(`sea:raider:${seed}:${day}`), hour = 24 * r(), k = Math.floor(r() * PROWL.length); out.push({ id: `raider:${day}`, kind: 'raider', way: 'prowl' + k, day, hour }); }
  return out;
}
/* An empty sea is the rule (Session 3874). Of all who would sail, one keeps in harbour that day whose way would bring it within `APART` metres of another of the traders while both
   are out, so that two of them are never in sight of you at once: whichever of the two drew the lower number gives way. Who meant to sail is asked, and not who did, so a day is
   worked out from itself and the days either side of it, and is the same from whichever day one looks */
const APART = 4400, days = new Map();
export function leaving(day, seed = 0, dayLength = 2400) {
  const key = day + ':' + seed + ':' + dayLength, had = days.get(key); if (had) return had; if (days.size > 12) days.clear();
  const T = (d) => wants(d, seed).filter((q) => q.kind === 'trader').map((q) => { const W = way(q.way), C = W.clock(q.kind, dayLength), a = q.day * 24 + q.hour; return { q, W, a, b: a + C[C.length - 1], luck: rng(`sea:room:${seed}:${q.id}`)() }; }), all = [day - 1, day, day + 1].flatMap(T), A = {}, B = {};
  const meet = (p, o) => { for (let h = Math.max(p.a, o.a); h < Math.min(p.b, o.b); h += 0.5) { p.W.at(p.W.when('trader', dayLength, h - p.a), A); o.W.at(o.W.when('trader', dayLength, h - o.a), B); if (Math.hypot(A.x - B.x, A.z - B.z) < APART) return true; } return false; };
  const out = wants(day, seed).filter((q) => { const p = all.find((o) => o.q.id === q.id); return !p || !all.some((o) => o !== p && o.luck > p.luck && meet(p, o)); }).map((q) => ({ ...q, people: peopleOf(q.kind, q.id, seed) })); days.set(key, out); return out;
}
/* who is out at an hour, and how far along: the Crown's always, the rest while their way lasts. `dayLength`: seconds to a day */
export function outAt(day, hour, seed = 0, dayLength = 2400) {
  const out = [], now = day * 24 + hour; { const W = way('beat'), T = W.clock('patrol', dayLength), off = rng(`sea:patrol:${seed}`)(); out.push({ id: 'patrol', kind: 'patrol', people: 'crown', way: 'beat', day: 0, hour: 0, s: W.when('patrol', dayLength, now + off * T[T.length - 1]) }); }
  for (let d = day - 1; d <= day; d++) for (const q of leaving(d, seed, dayLength)) { const h = now - (q.day * 24 + q.hour); if (h < 0) continue; const W = way(q.way), T = W.clock(q.kind, dayLength); if (h > T[T.length - 1]) continue; out.push({ ...q, s: W.when(q.kind, dayLength, h) }); }
  return out;
}
void smooth;
