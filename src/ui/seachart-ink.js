/* The chart of the sea (Session 3858; docs/regions/the-sea.md, "The chart, with where you are on it"). The book's own hand (ui/mapink.js) at the scale of three islands: their land, the
   harbours, the ways between them, a rose and a scale. It is made once, from the sea's numbers (world/seachart.js) and the islands' rough heights (world/sea.js), and lies in three sheets:
   `land` (the wash and the pen), over it the signs of what has been found, and over those the lettering. What is out there is not told beforehand: each of the places is a row of `S.w.chart`,
     nothing   never seen: a small mark in faint ink, as somebody who heard of something there would make
     1         seen from near enough to know what it is: its sign
     2         stood on: its sign and its name
   and the island that lies somewhere else each day is on no chart, ever (`UNTOLD`). The blue ice wanders, so its row has where it was last seen beside it ([1, x, z]).
   One chart, drawn here and nowhere else: `chartSheet()` is the finished sheet as a canvas (the book, and the table in the ship's cabin), `chartAt(x, z)` a place in the world on it, 0 to 1 each
   way, `G.openChart()` the book opened at it. */
import { G, say } from '../game/ctx.js';
import { S, chartMark, flag } from '../game/state.js';
import { HARBOURS, ICE, ISLES, SQUARE, THINGS, WAYS } from '../world/seachart.js';
import { REGIONS } from '../world/regions.js';
import { SEA, Seas, roughLand } from '../world/sea.js';
import { BOX, homeAt, setHome } from './seachart-home.js';
import { alsoInSpareTime } from '../core/idle.js';
import { PLACES, dangerAt, harbourSlip, isDone, placeSlip } from '../world/seaplaces.js';   /* what each place is, and what the chart says of it (Session 3907) */
export { PLACES };

/* the square of the world that is on it: its middle, and metres from side to side; and how finely it is drawn */
export const CHART = { ...SQUARE, n: 1000, rose: [0.858, 0.792] };
/* whose land a place on it is, by the box each island lies in; and where the two others' names are written: the middle of each */
export const isleAt = (x, z) => { const s = ISLES.find((q) => x >= q.x0 && z >= q.z0 && x <= q.x0 + (q.nx - 1) * q.cell && z <= q.z0 + (q.nz - 1) * q.cell); return s ? s.id : null; };
export const NAMED = { home: [-900, -880], mark: [ISLES[1].by[0] - 3230, ISLES[1].by[1] - 8450], aurenne: [ISLES[2].by[0] + 4150, ISLES[2].by[1] - 7700] };
const N = CHART.n, K = CHART.span / N, X0 = CHART.x - CHART.span / 2, Z0 = CHART.z - CHART.span / 2, PX = (x) => (x - X0) / K, PZ = (z) => (z - Z0) / K;
export const chartAt = (x, z) => [(x - X0) / CHART.span, (z - Z0) / CHART.span];
const INK = 'rgba(46,28,12,.92)', FAINT = 'rgba(46,28,12,.5)', PAPER = 'rgba(236,220,180,.95)', RED = 'rgba(122,31,16,.95)', TAU = Math.PI * 2;
const hsh = (i, j) => { let n = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const vnz = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), p = hsh(a, b), q = hsh(a + 1, b), r = hsh(a, b + 1), w = hsh(a + 1, b + 1); return p + (q - p) * s + (r - p) * t + (p - q - r + w) * s * t; };

/* ---------------- the places ---------------- */
/* a place's row is world/seaplaces.js's (Session 3907): from how far it is known for what it is, how near one stands who has set foot on it, its name, what is said of it, and when it is done */
export const UNTOLD = ['back'];
const SIGN = {
  light(g) { g.beginPath(); g.moveTo(-5, 9); g.lineTo(-3.2, -9); g.lineTo(3.2, -9); g.lineTo(5, 9); g.closePath(); g.fillStyle = PAPER; g.fill(); g.stroke(); g.fillStyle = flag('lit:light') ? RED : INK; g.fillRect(-3.6, -14, 7.2, 4.4); g.beginPath(); g.moveTo(-4.6, -14); g.lineTo(0, -19); g.lineTo(4.6, -14); g.closePath(); g.fill(); g.beginPath(); g.ellipse(0, 9.5, 11, 3, 0, 0, TAU); g.stroke();
    if (flag('lit:light')) { g.strokeStyle = RED; g.beginPath(); for (const e of [-1, 1]) for (const a of [-0.35, 0, 0.35]) { g.moveTo(e * 7 * Math.cos(a), -12 + 7 * Math.sin(a)); g.lineTo(e * 15 * Math.cos(a), -12 + 15 * Math.sin(a)); } g.stroke(); } },
  perch(g) { g.fillStyle = PAPER; g.beginPath(); g.moveTo(-4, 12); g.lineTo(-3, -2); g.lineTo(3, -2); g.lineTo(4.4, 12); g.closePath(); g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.moveTo(-12, -6); g.lineTo(12, -6); g.quadraticCurveTo(9, -1.4, 5, -1.4); g.lineTo(-7, -1.4); g.closePath(); g.fill(); g.beginPath(); g.moveTo(-3, -6); g.lineTo(-3, -19); g.moveTo(4, -6); g.lineTo(4, -17); g.stroke(); g.fillStyle = PAPER; for (const [x, y] of [[-7, -17], [0.6, -15]]) { g.fillRect(x, y, 7, 6.6); g.strokeRect(x, y, 7, 6.6); } },
  town(g) { g.fillStyle = PAPER; g.save(); g.rotate(0.1); g.beginPath(); g.moveTo(-4, 6); g.lineTo(-4, -9); g.lineTo(0, -19); g.lineTo(4, -9); g.lineTo(4, 6); g.closePath(); g.fill(); g.stroke(); g.fillStyle = INK; g.fillRect(-1.2, -8, 2.4, 5); g.restore(); g.beginPath(); for (const [x, y] of [[-18, 6], [-9, 8], [2, 6.5], [10, 8]]) { g.moveTo(x, y); g.quadraticCurveTo(x + 2.4, y - 3.4, x + 4.8, y); g.quadraticCurveTo(x + 6.6, y + 2, x + 8, y); } g.stroke(); g.beginPath(); for (const [x, y] of [[-15, 3], [9, 3.6]]) { g.moveTo(x, y); g.lineTo(x + 3, y - 3.6); g.lineTo(x + 6, y); } g.stroke(); },
  rings(g) { for (let i = -2; i <= 2; i++) { g.lineWidth = 1.7; g.beginPath(); g.arc(i * 9, -4, 3.6, -0.3, TAU - 0.9); g.stroke(); g.fillStyle = INK; g.beginPath(); g.moveTo(i * 9 - 2.8, 7); g.lineTo(i * 9 - 1.7, 0.6); g.lineTo(i * 9 + 1.7, 0.6); g.lineTo(i * 9 + 2.8, 7); g.closePath(); g.fill(); } },
  fog(g) { const q = g.createRadialGradient(0, 0, 4, 0, 0, 27); q.addColorStop(0, 'rgba(246,238,216,.95)'); q.addColorStop(0.6, 'rgba(246,238,216,.75)'); q.addColorStop(1, 'rgba(246,238,216,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 27, 0, TAU); g.fill(); g.strokeStyle = 'rgba(46,28,12,.62)'; for (let i = -2; i <= 2; i++) { const x = i * 7, h = 9 + 3 * hsh(i + 7, 3); g.beginPath(); g.moveTo(x - 3, 5); g.lineTo(x + 3, 5); g.moveTo(x, 5); g.lineTo(x, 5 - h); g.moveTo(x - 2.6, 5 - h * 0.7); g.lineTo(x + 2.6, 5 - h * 0.7); g.stroke(); } },
  ice(g) { g.fillStyle = 'rgba(222,234,232,.95)'; g.beginPath(); g.moveTo(-15, 7); g.lineTo(-9, -6); g.lineTo(-5, -1); g.lineTo(1, -16); g.lineTo(6, -5); g.lineTo(9, -9); g.lineTo(15, 7); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 0.8; g.beginPath(); g.moveTo(1, -16); g.lineTo(-1, 0); g.lineTo(2, 7); g.moveTo(-9, -6); g.lineTo(-8, 7); g.moveTo(9, -9); g.lineTo(8, 7); g.stroke(); },
};
const wrecks = () => (G.hull ? G.hull.sink.marks() : []);
const known = (id) => { const q = (S.w.chart || {})[id]; return Array.isArray(q) ? q[0] : q || 0; };
const where = (id) => { const q = (S.w.chart || {})[id]; return Array.isArray(q) ? [q[1], q[2]] : id === 'ice' ? ICE : [THINGS[id].x, THINGS[id].z]; };
export const chartKnows = known;

/* ---------------- the land and the sea, once ---------------- */
const FINE = 1600;   /* (the heights are taken twelve metres apart, as they always were, on a sheet that shows 1.7 times as much; Session 4097) */
let land = null, sheet = null, was = '', ticked = '', bare = null, job = null, low = null, high = null;
/* the heights it is inked from, `m` to a side: a hundredth part of them is made first, for a sheet to show until the rest is (Session 3976) */
function* heights(m) {
  const H = new Float32Array(m * m), d = CHART.span / m;
  for (let j = 0, o = 0; j < m; j++) { for (let i = 0; i < m; i++, o++) { const x = X0 + (i + 0.5) * d, z = Z0 + (j + 0.5) * d, home = x > BOX[0] && z > BOX[1] && x < BOX[2] && z < BOX[3]; H[o] = home ? homeAt(x, z, Seas.rough) : Math.hypot(x - THINGS.light.x, z - THINGS.light.z) < 200 ? -20 /* (the lighthouse's rock is its sign's to show) */ : Seas.rough(x, z); } yield; }
  /* water that does not come from the sea is a stream the net has caught here and there: it is land */
  { const seen = new Uint8Array(m * m), todo = new Int32Array(m * m); let end = 1; seen[0] = 1; for (let n = 0; n < end; n++) { const o = todo[n], i = o % m; for (const q of [i ? o - 1 : -1, i < m - 1 ? o + 1 : -1, o - m, o + m]) if (q >= 0 && q < m * m && !seen[q] && H[q] <= 0) { seen[q] = 1; todo[end++] = q; } if (n % 15000 === 14999) yield; } for (let o = 0; o < m * m; o++) if (H[o] <= 0 && !seen[o]) H[o] = 3; yield; }
  return { H, m };
}
/* what the heights say of a place between their points */
const between = ({ H, m }, x, z) => { const d = CHART.span / m, u = Math.max(0, Math.min(m - 1.001, (x - X0) / d - 0.5)), v = Math.max(0, Math.min(m - 1.001, (z - Z0) / d - 0.5)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * m + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + m] * (1 - a) + H[k + m + 1] * a) * b; };
/* The sheet, or a piece of it at any fineness, as `penRegion` draws a region's (ui/mapink.js; Session 3976): `n` pixels for the whole of it, of which the square `x`, `y`, `w` is
   drawn, by a pen `pen` pixels wide where the sheet of `N` has one. `ways`: the harbours, and the ways under sail between them, for one who has a ship */
export function* penChart(cv, view, at = high || low) {
  const n = view.n, w = view.w, x0 = view.x || 0, y0 = view.y || 0, p = view.pen || 1, k = CHART.span / n, q0 = n / N, g = cv.getContext('2d'), H = new Float32Array(w * w), D = new Uint8Array(w * w).fill(255), img = g.createImageData(w, w), px = img.data, whole = at.m === n && w === n, e = Math.max(1, Math.round(CHART.span / at.m / k * 0.75)), PX = (x) => (x - X0) / k - x0, PZ = (z) => (z - Z0) / k - y0;
  for (let j = 0, o = 0; j < w; j++) { for (let i = 0; i < w; i++, o++) H[o] = whole ? at.H[o] : between(at, X0 + (x0 + i + 0.5) * k, Z0 + (y0 + j + 0.5) * k); if (j % 24 === 23) yield; }
  /* how far off the shore the sea is, in points, as far as its lines go */
  for (let o = 0; o < w * w; o++) if (H[o] > 0) D[o] = 0;
  for (const s of [1, -1]) { for (let j = s > 0 ? 1 : w - 2; j > 0 && j < w - 1; j += s) { if (j % 20 === 0) yield; for (let i = s > 0 ? 1 : w - 2; i > 0 && i < w - 1; i += s) { const o = j * w + i; D[o] = Math.min(D[o], D[o - s] + 1, D[o - s * w] + 1, D[o - s * w - s] + 1.4, D[o - s * w + s] + 1.4); } } yield; }
  const tint = { home: [226, 206, 156], mark: [226, 222, 208], aurenne: [228, 194, 128] };
  for (let j = 0, o = 0; j < w; j++) { const row = Z0 + (y0 + j + 0.5) * k, V = Math.floor((y0 + j) / p); for (let i = 0; i < w; i++, o++) {
    const h = H[o], li = Math.max(0, i - e), ri = Math.min(w - 1, i + e), l = H[j * w + li], r_ = H[j * w + ri], u = H[Math.max(0, j - e) * w + i], d = H[Math.min(w - 1, j + e) * w + i], U = Math.floor((x0 + i) / p); let r, a, b;
    if (h <= 0) { const q = D[o] / p, t = Math.max(0, 1 - q / 26); r = 140 + 34 * t; a = 162 + 26 * t; b = 164 + 14 * t; if (q < 1.6) { r = 62; a = 66; b = 64; } else if ((Math.abs(q - 5) < 0.6 || Math.abs(q - 10) < 0.5 || Math.abs(q - 16) < 0.4) && hsh(U >> 2, V >> 2) > 0.12) { const s = q < 7 ? 0.4 : q < 12 ? 0.27 : 0.16; r += (52 - r) * s; a += (72 - a) * s; b += (84 - b) * s; } }
    else { const T = tint[isleAt(X0 + (x0 + i + 0.5) * k, row)] || tint.home, sx = (r_ - l) / (2 * e * k), sz = (d - u) / (2 * e * k), lit = (sx + sz) * 0.5, sl = Math.hypot(sx, sz), c = Math.min(1, h / 420); [r, a, b] = T; r += (244 - r) * c * 0.6; a += (234 - a) * c * 0.6; b += (208 - b) * c * 0.6; const s = Math.min(0.5, Math.max(0, -lit) * 1.1 + sl * 0.12); r += (96 - r) * s; a += (66 - a) * s; b += (34 - b) * s; if (lit > 0) { const f = Math.min(0.2, lit * 0.5); r += (252 - r) * f; a += (242 - a) * f; b += (218 - b) * f; } }
    const s = (x0 + i) / p, t = (y0 + j) / p, m = (0.93 + 0.1 * (vnz(s / 90, t / 90) * 0.6 + vnz(s / 24 + 40, t / 24) * 0.4)) * (0.975 + 0.05 * hsh(x0 + i, y0 + j)), q = o * 4; px[q] = r * m; px[q + 1] = a * m; px[q + 2] = b * m; px[q + 3] = 255; } if (j & 1) yield; }
  yield; g.putImageData(img, 0, 0); yield; g.lineCap = g.lineJoin = 'round';
  /* hachures down the steep, as on the regions' sheets */
  g.strokeStyle = 'rgba(64,40,16,.36)'; g.lineWidth = 0.9 * p; g.beginPath(); const M = Math.floor((n / p - 8) / 6 + 0.999), I0 = Math.max(0, Math.floor((x0 / p - 10) / 6)), J0 = Math.max(0, Math.floor((y0 / p - 10) / 6)), I1 = Math.min(M, Math.ceil(((x0 + w) / p + 6) / 6)), J1 = Math.min(M, Math.ceil(((y0 + w) / p + 6) / 6));
  for (let b = J0; b < J1; b++) { if (b % 20 === 0) { g.stroke(); g.beginPath(); yield; } const j = 4 + 6 * b; for (let a = I0; a < I1; a++) { const i = 4 + 6 * a, x = Math.round((i + Math.round((hsh(i, j) - 0.5) * 5)) * p) - x0, y = Math.round((j + Math.round((hsh(j, i + 7) - 0.5) * 5)) * p) - y0, o = y * w + x; if (x < e || y < e || x >= w - e || y >= w - e || !(H[o] > 4)) continue; const sx = (H[o + e] - H[o - e]) / (2 * e * k), sz = (H[o + e * w] - H[o - e * w]) / (2 * e * k), s = Math.hypot(sx, sz); if (s < 0.16) continue; const len = Math.min(8, 2 + s * 9) * p; g.moveTo(x, y); g.lineTo(x - sx / s * len, y - sz / s * len); } } g.stroke(); yield;
  /* the winds' lines from the rose, over the water alone; and the rose, which is the paper's and as large as it is */
  const rx = ROSE[0] * q0 - x0, ry = ROSE[1] * q0 - y0, rim = 14 * q0; g.save(); g.strokeStyle = 'rgba(46,60,66,.17)'; g.lineWidth = 0.8 * p; for (let q = 0; q < 16; q++) { const a = q / 16 * TAU, dx = Math.sin(a), dy = -Math.cos(a); let on = false; g.beginPath(); for (let t = 52 * q0; t < n * 1.3; t += 3 * q0) { const x = rx + dx * t, y = ry + dy * t; if (x + x0 < rim || y + y0 < rim || x + x0 > n - rim || y + y0 > n - rim) break; const i = x | 0, j = y | 0, wet = i >= 0 && j >= 0 && i < w && j < w && H[j * w + i] <= 0; if (wet) { if (on) g.lineTo(x, y); else g.moveTo(x, y); } on = wet; } g.stroke(); } g.restore();
  g.save(); g.translate(rx, ry); g.scale(q0, q0);
  const point = (a, len, wd, dark) => { g.save(); g.rotate(a); for (const [s, c] of [[1, dark], [-1, PAPER]]) { g.beginPath(); g.moveTo(0, -len); g.lineTo(s * wd, 0); g.lineTo(0, 0); g.closePath(); g.fillStyle = c; g.fill(); g.stroke(); } g.restore(); };
  g.fillStyle = 'rgba(236,220,180,.5)'; g.beginPath(); g.arc(0, 0, 38, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.9; for (const r of [33, 36]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); } for (let q = 0; q < 4; q++) point(TAU / 8 + q * TAU / 4, 25, 5, 'rgba(90,65,40,.9)'); for (let q = 3; q >= 0; q--) point(q * TAU / 4, q ? 38 : 47, 6.4, q ? INK : RED);
  g.restore();
  if (view.ways !== false) {
    /* the ways under sail between the harbours */
    g.setLineDash([8 * p, 6 * p]); g.strokeStyle = 'rgba(122,31,16,.55)'; g.lineWidth = 1.7 * p; for (const o of WAYS) { g.beginPath(); o.pts.forEach(([x, z], i) => { const X = PX(x), Z = PZ(z), [a, b] = i ? o.pts[i - 1] : [x, z], [c, d] = o.pts[i + 1] || [x, z]; if (!i) g.moveTo(X, Z); else if (i === o.pts.length - 1) g.lineTo(X, Z); else { g.lineTo(PX(x + (a - x) * 0.3), PZ(z + (b - z) * 0.3)); g.quadraticCurveTo(X, Z, PX(x + (c - x) * 0.3), PZ(z + (d - z) * 0.3)); } }); g.stroke(); } g.setLineDash([]);
    for (const id in HARBOURS) { const q = HARBOURS[id]; g.fillStyle = INK; g.strokeStyle = PAPER; g.lineWidth = 1.6 * p; g.beginPath(); g.rect(PX(q.x) - 4.5 * p, PZ(q.z) - 4.5 * p, 9 * p, 9 * p); g.fill(); g.stroke(); }
  }
  g.save(); g.translate(-x0, -y0); g.scale(q0, q0);
  /* six minutes under sail, in an ordinary wind (it was three; Session 4097) */
  if (view.ways !== false) { const L = LEG, bx = N - 62 - L * 3, by = N - 44; g.fillStyle = 'rgba(236,220,180,.72)'; g.fillRect(bx - 12, by - 30, L * 3 + 24, 46); g.strokeStyle = INK; g.lineWidth = 1; g.strokeRect(bx, by, L * 3, 5); g.fillStyle = INK; g.fillRect(bx, by, L, 5); g.fillRect(bx + L * 2, by, L, 5); }
  /* the burnt edge and the border */
  const burn = g.createRadialGradient(N / 2, N / 2, N * 0.4, N / 2, N / 2, N * 0.76); burn.addColorStop(0, 'rgba(120,72,24,0)'); burn.addColorStop(1, 'rgba(120,72,24,.4)'); g.fillStyle = burn; g.fillRect(0, 0, N, N); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(9.5, 9.5, N - 19, N - 19); g.lineWidth = 0.9; g.strokeRect(15.5, 15.5, N - 31, N - 31);
  g.restore();
}
/* the sheet's own heights: the islands' rough ones first, which the sea is built from too. Nothing of the sea is built for a chart */
let sum = null; function* sums() { yield* roughLand(); yield* setHome(); low = yield* heights(200); high = yield* heights(FINE); }
function* measured() { sum = sum || sums(); while (!high && !sum.next().done) yield; }   /* (one sum, whoever asks) */
function* inked() { yield* measured(); const cv = document.createElement('canvas'); cv.width = cv.height = N; yield* penChart(cv, { n: N, w: N }, high); land = cv; }
const LEG = 14 * 360 / K / 3;
const ROSE = CHART.rose.map((v) => v * N);
/* begun as she is put to sea, a little at a time; and finished on the spot by whoever looks before it is done */
export function readyChart() { if (land || job) return; job = inked(); const j = job; alsoInSpareTime((function* () { while (!land && !j.next().done) yield; })()); }   /* (that job may be dropped, so a piece is done each step at sea too: `chartWatch`) */
const made = () => { if (land) return; readyChart(); while (!job.next().done); };

/* ---------------- what has been found, and the lettering ---------------- */
function letter(g, text, x, y, size, o = {}) {
  g.save(); g.translate(x, y); if (o.turn) g.rotate(o.turn); g.font = (o.italic ? 'italic ' : '') + size + "px '" + (o.italic ? 'IM Fell English' : 'IM Fell English SC') + "', Georgia, serif"; if ('letterSpacing' in g) g.letterSpacing = (o.space || 0) + 'px'; g.textAlign = o.align || 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = Math.max(3, size * 0.2); g.strokeStyle = o.halo || 'rgba(236,220,180,.72)'; g.strokeText(text, 0, 0); g.fillStyle = o.color || INK; g.fillText(text, 0, 0); g.restore();
}
/* nothing is left to do there: a tick in the red ink, by its sign */
const finished = (id) => known(id) > 1 && isDone(id);
function tick(g, x, y) {
  g.save(); g.translate(x, y); g.lineCap = g.lineJoin = 'round'; g.fillStyle = PAPER; g.strokeStyle = RED; g.lineWidth = 1.8; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.fill(); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(-6, 0.5); g.lineTo(-1.6, 5.6); g.lineTo(6.4, -5.6); g.stroke(); g.restore();
}
const SHEET = { PX, PZ, p: 1 };
function signs(g, V = SHEET) {
  const { PX, PZ, p } = V;
  /* where your own ship lies, or lay, and what is there still (world/sinking.js; Session 3973): her masts, aslant out of the water */
  for (const q of wrecks()) { g.save(); g.translate(PX(q.x), PZ(q.z)); g.scale(p, p); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = q.here || q.goods ? RED : FAINT; g.lineWidth = 2; g.rotate(0.22); g.beginPath(); g.moveTo(-6, 4); g.lineTo(-6, -11); g.moveTo(3, 4); g.lineTo(3, -15); g.moveTo(-11, -7); g.lineTo(-1, -7); g.moveTo(-3, -10); g.lineTo(9, -10); g.stroke(); g.rotate(-0.22); g.beginPath(); for (const x of [-14, -5, 4]) { g.moveTo(x, 6); g.quadraticCurveTo(x + 2.5, 3, x + 5, 6); g.quadraticCurveTo(x + 7.5, 9, x + 10, 6); } g.stroke(); g.restore(); }
  for (const id in PLACES) {
    const k = known(id), [x, z] = where(id); g.save(); g.translate(PX(x), PZ(z)); g.scale(p, p); g.lineCap = g.lineJoin = 'round';
    if (!k) { g.strokeStyle = FAINT; g.lineWidth = 1.3; g.setLineDash([2.5, 3.5]); g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(-3.6, -3.6); g.lineTo(3.6, 3.6); g.moveTo(3.6, -3.6); g.lineTo(-3.6, 3.6); g.stroke(); }
    else { const q = g.createRadialGradient(0, -2, 6, 0, -2, 27); q.addColorStop(0, 'rgba(236,220,180,.62)'); q.addColorStop(1, 'rgba(236,220,180,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, -2, 27, 0, TAU); g.fill(); g.fillStyle = g.strokeStyle = INK; g.lineWidth = 1.3; g.scale(1.5, 1.5); SIGN[id](g); }
    g.restore();
  }
}
/* what is written on it: the islands' names, the harbours', and those of the places that have been stood on; and a tick by what is done */
function names(g, V = SHEET) {
  const { PX, PZ, p } = V, put = (text, x, z, dx, dy, size, o) => { g.save(); g.translate(PX(x), PZ(z)); g.scale(p, p); letter(g, text, dx, dy, size, o); g.restore(); };
  if (V === SHEET) { put('THE GATELANDS', ...NAMED.home, 0, 0, 27, { space: 4, turn: -0.03 }); put('THE MARK', ...NAMED.mark, 0, 0, 24, { space: 3, turn: 0.75 }); put('AURENNE', ...NAMED.aurenne, 0, 0, 25, { space: 3, turn: -0.2 }); }   /* (on the page they are written over the sheet: ui/atlas.js) */
  if (V.ways === false) return;
  for (const id in HARBOURS) { const q = HARBOURS[id]; if (id !== 'aurenne') put(q.say, q.x, q.z, -13, 0, 27, { align: 'right' }); }
  for (const id in PLACES) if (known(id) > 1) { const P = PLACES[id], [x, z] = where(id); put(id === 'light' && flag('lit:light') ? P.lit : P.name, x, z, 0, P.side === 'n' ? -40 : 32, 25, { italic: true, color: '#3a2410' }); }
  for (const id in PLACES) if (finished(id)) { const [x, z] = where(id); g.save(); g.translate(PX(x), PZ(z)); g.scale(p, p); tick(g, 27, 13); g.restore(); }
}
/* what the page of the map asks (ui/atlas.js; Session 3976): the heights made, a little at a time; how good they are so far; a piece of the sheet as it stands today, with its words on it;
   and a name for how it stands, by which a piece already drawn is known to be old */
const paper = { *make() { yield* measured(); }, get grade() { return high ? 2 : low ? 1 : 0; }, height: (x, z) => (high || low ? between(high || low, x, z) : -1),
  key: () => JSON.stringify([S.w.chart || {}, S.w.sunk, S.w.wreck]) + !!flag('lit:light') + Object.keys(PLACES).filter(finished) + G.seachart.on + (document.fonts ? document.fonts.status : ''),
  *draw(cv, view) {
    const n = view.n, k = CHART.span / n, ways = G.seachart.on, p = view.pen || 1, V = { PX: (x) => (x - X0) / k - view.x, PZ: (z) => (z - Z0) / k - view.y, p, ways }, g = cv.getContext('2d'); yield* penChart(cv, { ...view, ways });
    if (ways) signs(g, V); names(g, V); const q = n / N; g.save(); g.translate(ROSE[0] * q - view.x, ROSE[1] * q - view.y); g.scale(q, q); letter(g, 'N', 0, -62, 26, { color: RED }); g.restore();
    if (ways) { g.save(); g.translate(-view.x, -view.y); g.scale(q, q); letter(g, 'six minutes under sail', N - 62 - 14 * 180 / K, N - 60, 20, { italic: true }); g.restore(); }
  } };
/* the sheet as it stands today. Without `lettered`, for the small map, whose names would be cut */
export function chartSheet(lettered = true) {
  made(); const key = JSON.stringify(S.w.chart || {}) + JSON.stringify([S.w.sunk, S.w.wreck]) + !!flag('lit:light') + (document.fonts ? document.fonts.status : ''); if (was !== key) { was = key; sheet = bare = null; }
  if (lettered) { const d = Object.keys(PLACES).filter(finished).join(); if (d !== ticked) { ticked = d; sheet = null; } }   /* (what is done there wears its mark on the lettered sheet alone: the small map in the corner is as it was) */
  if (lettered ? sheet : bare) return lettered ? sheet : bare;
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); g.drawImage(land, 0, 0); signs(g); if (!lettered) return (bare = cv);
  names(g);
  letter(g, 'N', ROSE[0], ROSE[1] - 62, 26, { color: RED }); letter(g, 'six minutes under sail', N - 62 - 14 * 180 / K, N - 60, 20, { italic: true });
  return (sheet = cv);
}

/* ---------------- what is seen, and stood on ---------------- */
let next = 0, stood = '', since = 0;
/* asked by the crossing each step, while you are on the open sea (game/crossing.js) */
export function chartWatch(aboard) {
  /* two milliseconds of it a step, whatever a piece is worth on this machine: three pieces were fifteen to twenty, for as long as the sheet took (Session 3873) */
  if (!land && job) { const till = performance.now() + 2; do job.next(); while (!land && performance.now() < till); }
  if (G.t < next && G.t > next - 1) return; next = G.t + 0.25; const p = G.player; if (G.zone !== 'sea' || p.dead) return; const o = SEA.origin, X = p.pos.x + o[0], Z = p.pos.z + o[1]; let on = '';
  /* by night, in rain and in mist a thing must be nearer; in the fog nothing is seen but the fog */
  const w = (G.weather && G.weather.now) || {}, h = G.sky.hour, dark = h < 5.4 || h > 19.6, air = (dark ? 0.55 : 1) * (1 - 0.35 * Math.min(1, (w.rain || 0) + (w.mist || 0)));
  for (const id in PLACES) {
    const q = THINGS[id], P = PLACES[id], d = Math.hypot(q.x - X, q.z - Z), k = known(id); if (d > P.see) continue; if (id !== 'fog' && G.fogK > 0.5) continue;
    if (d < P.foot && !aboard && p.grounded && !p.icy && !(p.wet > 0.1) && p.mode !== 'dive') on = id;
    if (!k && d < Math.max(P.foot, P.see * (id === 'light' && flag('lit:light') ? 1 : air))) { chartMark(id, 1, q.x, q.z); G.emit('note', 'Drawn on your chart.'); say('ui_tick'); } else if (k && id === 'ice') { const [x, z] = where(id); if (Math.hypot(x - q.x, z - q.z) > 60) chartMark(id, k, q.x, q.z); }
  }
  if (on !== stood) { stood = on; since = G.t; } else if (on && G.t - since > 0.6 && known(on) < 2) { chartMark(on, 2, THINGS[on].x, THINGS[on].z); const P = PLACES[on]; G.emit('note', (on === 'light' && flag('lit:light') ? P.lit : P.name) + ' is named on your chart.'); }
}
/* where you are, as the page puts it */
const WINDS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
export function chartWhere() {
  const p = G.player, r = REGIONS[G.region]; if (!r) return ''; const X = p.pos.x + r.origin[0], Z = p.pos.z + r.origin[1]; if (G.zone !== 'sea') return ''; let best = null, d = 1e9;
  for (const [n, x, z] of [...Object.values(HARBOURS).map((q) => [q.say, q.x, q.z]), ...Object.keys(PLACES).filter((id) => known(id) > 1).map((id) => [PLACES[id].name.replace(/^The/, 'the'), ...where(id)])]) { const e = Math.hypot(x - X, z - Z); if (e < d) { d = e; best = [n, X - x, Z - z]; } }
  if (d < 260) return 'You are at ' + best[0] + '.'; return 'You are at sea, ' + WINDS[(Math.round(Math.atan2(best[1], -best[2]) / (Math.PI / 4)) + 8) % 8] + ' of ' + best[0] + '.';
}
/* what can be pointed at on it, and what the slip beside each says (ui/mapslip.js; Session 3907): the places, west to east, then the harbours. One that is on no chart is not here either */
export function chartSpots() {
  const by = (a, b) => a.x - b.x, places = Object.keys(PLACES).map((id) => { const [x, z] = where(id); return { id, x, z, slip: () => placeSlip(id, known(id)) }; }).sort(by);
  return [...places, ...wrecks(), ...Object.keys(HARBOURS).map((id) => ({ id, x: HARBOURS[id].x, z: HARBOURS[id].z, small: true, slip: () => harbourSlip(id) })).sort(by)];
}
G.seachart = { paper, spots: chartSpots, danger: dangerAt, sheet: chartSheet, at: chartAt, where: chartWhere, CHART, knows: known, get ready() { return !!land; }, get on() { return !!(flag('ship') && flag('sea')); } };
G.openChart = () => { G.chartAsked = true; G.Panels.open('map'); };
