/* The Mark's ships that go about: their ways and their hours, as numbers alone (Session 4049). Each has a round of a day in seconds (`DAY` of them), and `pose(round, t)` is where she is at one: nothing here
   remembers anything. THE FRAME is the harbour's (world/mark-harbour-plan.js): x metres east of the great stair's middle, z out over the water; a heading is the way her bow looks, 0 to +z and a quarter turn to +x.
   A long ship comes in bow first and leaves by her stern, for there is no room to turn under an arch; she swings before the arches, and goes out north of the strait's middle and comes in south of it. Out at sea she
   goes down behind the sea's edge as a ship does, and there her hour is spent unseen. */
import { LONG } from './mark-harbour-plan.js';
import { off } from './mark-plan.js';
import { clamp, smooth } from '../core/util.js';

export const DAY = 2400, HOUR = DAY / 24, PI = Math.PI;
/* metres a second: under the arches, by oars in the strait, under sail; and how hard she gathers and loses way. Where the arches' face is, where she swings, the strait's mouth, and the last of the region's own land */
export const PACE = { arch: 1.9, oars: 4.6, sail: 7.6, gain: 0.22, swing: 18 }, FACE = -84, SWING = -40, MOUTH = 306, EDGE = 426;
/* once past the edge: metres she goes before she begins to go down behind the sea, and how fast she does */
const DIP = { from: 500, k: 53000 };

/* a line through its corners, rounded: a point to about every metre */
function line(P) {
  const out = [], n = P.length, at = (i) => P[clamp(i, 0, n - 1)];
  for (let i = 0; i < n - 1; i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], l = Math.hypot(c[0] - b[0], c[1] - b[1]), m = Math.max(2, Math.ceil(l / 1.2)), t1 = l / (Math.hypot(b[0] - a[0], b[1] - a[1]) + l || 1), t2 = l / (Math.hypot(d[0] - c[0], d[1] - c[1]) + l || 1);
    const ma = [(c[0] - a[0]) * t1, (c[1] - a[1]) * t1], mb = [(d[0] - b[0]) * t2, (d[1] - b[1]) * t2]; for (let j = 0; j < m; j++) { const t = j / m, u = t * t, v = u * t, h = (k) => (2 * v - 3 * u + 1) * b[k] + (v - 2 * u + t) * ma[k] + (3 * u - 2 * v) * c[k] + (v - u) * mb[k]; out.push([h(0), h(1)]); } }
  out.push(P[n - 1].slice(0, 2)); return out;
}
const pace = (x, z) => (x < 60 && z < FACE - 0.1 ? PACE.arch : z < SWING - 1 && x < 60 ? lerpc(PACE.arch, 2.8, (z - FACE) / 30) : x < MOUTH - 60 ? PACE.oars : PACE.oars + (PACE.sail - PACE.oars) * smooth(MOUTH - 60, MOUTH + 60, x));
const lerpc = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
/* a leg run through: her place, her heading and her pace, against the seconds since it began. `astern`: her bow looks the other way */
function leg(P, { from, to, astern = false, last = 0 }) {
  const L = line(P), n = L.length, v = L.map(([x, z]) => pace(x, z)), d = [0]; for (let i = 1; i < n; i++) d[i] = d[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]);
  if (from) v[0] = 0.12; if (to) v[n - 1] = 0.12; for (let i = 1; i < n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * PACE.gain * (d[i] - d[i - 1]))); for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * PACE.gain * (d[i + 1] - d[i])));
  const t = [last]; for (let i = 1; i < n; i++) t[i] = t[i - 1] + (d[i] - d[i - 1]) * 2 / (v[i] + v[i - 1]);
  return L.map((q, i) => { const a = L[Math.max(0, i - 3)], b = L[Math.min(n - 1, i + 3)]; return { t: t[i], x: q[0], z: q[1], h: Math.atan2(b[0] - a[0], b[1] - a[1]) + (astern ? PI : 0), v: astern ? -v[i] : v[i], d: d[i] }; });
}
const turn = (a, b, k) => { let q = (b - a) % (2 * PI); if (q > PI) q -= 2 * PI; if (q < -PI) q += 2 * PI; return a + q * k; };
function read(L, t, o) {
  let lo = 0, hi = L.length - 1; if (t <= L[0].t) hi = 0; else while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m].t <= t) lo = m; else hi = m; } const a = L[t <= L[0].t ? 0 : lo], b = L[hi], k = b.t > a.t ? clamp((t - a.t) / (b.t - a.t), 0, 1) : 0;
  o.x = a.x + (b.x - a.x) * k; o.z = a.z + (b.z - a.z) * k; o.h = turn(a.h, b.h, k); o.v = a.v + (b.v - a.v) * k; return o;
}
const past = (L) => { let i = L.findIndex((q) => q.x > EDGE); return i < 0 ? null : i; };

/* the three of the harbour. `out`: the hour she casts off; `home`: the hour she is at the strait's mouth again; `far`, `back`: her ways beyond the mouth */
const HOURS = {
  grey: { out: 6.9, home: 14, far: [[720, 60], [1180, 330], [1980, 860]], back: [[1980, 950], [1240, 420], [740, 120]] },
  red: { out: 8.2, home: 16.3, far: [[720, -110], [1180, -240], [1980, -430]], back: [[1980, -340], [1180, -150], [740, -50]] },
  great: { out: 5.5, home: 18.5, far: [[720, 10], [1180, 60], [1980, 150]], back: [[1980, 230], [1180, 140], [720, 50]] },
};
export const ROUNDS = LONG.filter((q) => q.goes).map((q) => {
  const H = HOURS[q.goes], X = q.x, Z = q.z, cast = leg([[X, Z], [X, (Z + SWING) / 2], [X, SWING]], { from: true, to: true, astern: true }), t0 = cast[cast.length - 1].t, t1 = t0 + PACE.swing;
  const out = leg([[X, SWING], [X + 40, SWING - 1], [170, -40], [MOUTH, -34], [EDGE + 10, -28], ...H.far], { from: true, last: t1 }), To = out[out.length - 1].t;
  const inn = leg([...H.back, [EDGE + 10, 2], [MOUTH, -4], [170, -10], [X + 70, -12], [X + 27, -13.5], [X + 8, -21.5], [X, -41], [X, -80], [X, Z]], { to: true }), mouth = inn.find((e) => e.x < MOUTH).t, Tb = (((H.home - H.out) * HOUR - mouth) % DAY + DAY) % DAY, Ti = Tb + inn[inn.length - 1].t;
  return { id: 'mark:ships:' + q.goes, kind: q.goes, q, out: H.out, X, Z, L: q.goes === 'great' ? 15.5 : 13, W: q.goes === 'great' ? 3.2 : 2.7, cast, t0, t1, way: out, To, inn, Tb, Ti, e0: past(out), e1: inn.findIndex((e) => e.x < EDGE) };
});
/* hers at `t` seconds of her round: x, z, h (her heading), v (her pace, under 0 astern), y, `sail` 0 to 1 in a fair wind, `oars` 0 (in) to 1, `where`: 'home', 'out', 'back' or 'away', when she is nowhere */
export function pose(R, t, o = {}) {
  o.y = 0; o.sail = 0; o.oars = 0;
  if (t <= 0 || t >= R.Ti) { o.where = 'home'; o.x = R.X; o.z = R.Z; o.h = PI; o.v = 0; return o; }
  if (t >= R.To && t <= R.Tb) { o.where = 'away'; o.x = 2700; o.z = 0; o.h = 0; o.v = 0; o.y = -60; return o; }
  let edge = 0; if (t < R.To) { o.where = 'out'; if (t < R.t0) read(R.cast, t, o); else if (t < R.t1) { read(R.way, R.t1, o); const k = (t - R.t0) / PACE.swing; o.h = PI + (o.h > PI ? o.h - 2 * PI - PI : o.h - PI) * k * k * (3 - 2 * k); o.v = 0; } else { read(R.way, t, o); edge = o.x - EDGE; } } else { o.where = 'back'; read(R.inn, t - R.Tb, o); edge = o.x - EDGE; }
  const d = Math.max(0, edge - DIP.from); o.y = -d * d / DIP.k;
  o.sail = smooth(150, 300, o.x) * (o.z > SWING - 30 ? 1 : 0); o.oars = smooth(FACE + 4, FACE + 16, o.z); return o;
}
/* the second of her round it is at an hour */
export const second = (R, hour) => ((hour - R.out) * HOUR % DAY + DAY) % DAY;

/* the fishing boats: each goes round a ground of her own between two hours, slowly and by fits, twice a round all but lying still with her sail down and her net over; at night she lies at anchor where the round
   begins. Middles in the region's metres */
const BOATS = [{ at: [800, 800], r: [66, 52], out: 6.5, home: 16.9, laps: 5, way: 1 }, { at: [500, 936], r: [64, 22], out: 7.3, home: 17.4, laps: 6, way: -1, from: 2.2 }, { at: [205, 986], r: [74, 18], out: 6.1, home: 15.8, laps: 5, way: 1, from: 1 }];
export const FISHERS = BOATS.map((b, i) => { const [s, w] = off(...b.at); return { ...b, id: 'mark:ships:fisher:' + i, kind: 'fisher', i, L: 4.7, W: 1, X: MOUTH - s, Z: w, Ti: (b.home - b.out) * HOUR }; });
export function row(R, t, o = {}) {
  const u = clamp(t / R.Ti, 0, 1), p = u * R.laps * 2 * PI, a = (R.from || 0) + R.way * (p - 0.47 * Math.sin(2 * p)), k = u > 0 && u < 1 ? 1 - 0.94 * Math.cos(2 * p) : 0, e = R.way;
  o.x = R.X + Math.cos(a) * R.r[0]; o.z = R.Z + Math.sin(a) * R.r[1]; const dx = -Math.sin(a) * R.r[0] * e, dz = Math.cos(a) * R.r[1] * e; o.h = Math.atan2(dx, dz); o.v = k * R.laps * 2 * PI / R.Ti * Math.hypot(dx, dz); o.y = 0; o.sail = smooth(0.35, 0.8, k); o.oars = 0; o.where = k ? 'out' : 'home'; return o;
}
