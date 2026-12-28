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
import { HARBOURS, THINGS, WAYS } from '../world/seachart.js';
import { REGIONS } from '../world/regions.js';
import { SEA, Seas } from '../world/sea.js';
import { BOX, homeAt, setHome } from './seachart-home.js';
import { alsoInSpareTime } from '../core/idle.js';
import { PLACES, dangerAt, harbourSlip, isDone, placeSlip } from '../world/seaplaces.js';   /* what each place is, and what the chart says of it (Session 3907) */
export { PLACES };

/* the square of the world that is on it: its middle, and metres from side to side; and how finely it is drawn */
export const CHART = { x: 230, z: -4450, span: 12400, n: 1000, rose: [0.858, 0.792] };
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
const where = (id) => { const q = (S.w.chart || {})[id]; return Array.isArray(q) ? [q[1], q[2]] : id === 'ice' ? [-950, -8250] : [THINGS[id].x, THINGS[id].z]; };
export const chartKnows = known;

/* ---------------- the land and the sea, once ---------------- */
let land = null, sheet = null, was = '', ticked = '', bare = null, job = null;
function* inked() {
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), H = new Float32Array(N * N), D = new Uint8Array(N * N).fill(255), img = g.createImageData(N, N), px = img.data;
  yield* setHome();
  for (let j = 0, o = 0; j < N; j++) { for (let i = 0; i < N; i++, o++) { const x = X0 + (i + 0.5) * K, z = Z0 + (j + 0.5) * K, home = x > BOX[0] && z > BOX[1] && x < BOX[2] && z < BOX[3]; H[o] = home ? homeAt(x, z, Seas.rough) : Seas.rough(x, z); } yield; }
  /* water that does not come from the sea is a stream the net has caught here and there: it is land */
  { const seen = new Uint8Array(N * N), todo = [0]; seen[0] = 1; for (let n = 0; n < todo.length; n++) { const o = todo[n], i = o % N; for (const q of [i ? o - 1 : -1, i < N - 1 ? o + 1 : -1, o - N, o + N]) if (q >= 0 && q < N * N && !seen[q] && H[q] <= 0) { seen[q] = 1; todo.push(q); } if (n % 15000 === 14999) yield; } for (let o = 0; o < N * N; o++) if (H[o] <= 0 && !seen[o]) H[o] = 3; yield; }
  /* how far off the shore the sea is, in points, as far as its lines go */
  for (let o = 0; o < N * N; o++) if (H[o] > 0) D[o] = 0;
  for (const e of [1, -1]) { for (let j = e > 0 ? 1 : N - 2; j > 0 && j < N - 1; j += e) { if (j % 20 === 0) yield; for (let i = e > 0 ? 1 : N - 2; i > 0 && i < N - 1; i += e) { const o = j * N + i; D[o] = Math.min(D[o], D[o - e] + 1, D[o - e * N] + 1, D[o - e * N - e] + 1.4, D[o - e * N + e] + 1.4); } } yield; }
  const tint = { home: [226, 206, 156], mark: [226, 222, 208], aurenne: [228, 194, 128] };
  for (let j = 0, o = 0; j < N; j++) { for (let i = 0; i < N; i++, o++) {
    const h = H[o], l = H[i ? o - 1 : o], r_ = H[i < N - 1 ? o + 1 : o], u = H[j ? o - N : o], d = H[j < N - 1 ? o + N : o]; let r, a, b;
    if (h <= 0) { const q = D[o], t = Math.max(0, 1 - q / 26); r = 140 + 34 * t; a = 162 + 26 * t; b = 164 + 14 * t; if (q < 1.6) { r = 62; a = 66; b = 64; } else if ((Math.abs(q - 5) < 0.6 || Math.abs(q - 10) < 0.5 || Math.abs(q - 16) < 0.4) && hsh(i >> 2, j >> 2) > 0.12) { const s = q < 7 ? 0.4 : q < 12 ? 0.27 : 0.16; r += (52 - r) * s; a += (72 - a) * s; b += (84 - b) * s; } }
    else { const T = i > 630 && j < 500 ? tint.aurenne : i < 420 && j < 500 ? tint.mark : tint.home, sx = (r_ - l) / (2 * K), sz = (d - u) / (2 * K), lit = (sx + sz) * 0.5, sl = Math.hypot(sx, sz), e = Math.min(1, h / 420); [r, a, b] = T; r += (244 - r) * e * 0.6; a += (234 - a) * e * 0.6; b += (208 - b) * e * 0.6; const s = Math.min(0.5, Math.max(0, -lit) * 1.1 + sl * 0.12); r += (96 - r) * s; a += (66 - a) * s; b += (34 - b) * s; if (lit > 0) { const w = Math.min(0.2, lit * 0.5); r += (252 - r) * w; a += (242 - a) * w; b += (218 - b) * w; } }
    const m = (0.93 + 0.1 * (vnz(i / 90, j / 90) * 0.6 + vnz(i / 24 + 40, j / 24) * 0.4)) * (0.975 + 0.05 * hsh(i, j)), q = o * 4; px[q] = r * m; px[q + 1] = a * m; px[q + 2] = b * m; px[q + 3] = 255; } if (j & 1) yield; }
  yield; g.putImageData(img, 0, 0); yield; g.lineCap = g.lineJoin = 'round';
  /* hachures down the steep, as on the regions' sheets */
  g.strokeStyle = 'rgba(64,40,16,.36)'; g.lineWidth = 0.9; g.beginPath(); for (let j = 4; j < N - 4; j += 6) { if (j % 120 === 4) { g.stroke(); g.beginPath(); yield; } for (let i = 4; i < N - 4; i += 6) { const x = i + Math.round((hsh(i, j) - 0.5) * 5), y = j + Math.round((hsh(j, i + 7) - 0.5) * 5), o = y * N + x; if (!(H[o] > 4)) continue; const sx = (H[o + 1] - H[o - 1]) / (2 * K), sz = (H[o + N] - H[o - N]) / (2 * K), s = Math.hypot(sx, sz); if (s < 0.16) continue; const len = Math.min(8, 2 + s * 9); g.moveTo(x, y); g.lineTo(x - sx / s * len, y - sz / s * len); } } g.stroke(); yield;
  /* the winds' lines from the rose, over the water alone; and the rose */
  const rx = ROSE[0], ry = ROSE[1]; g.save(); g.strokeStyle = 'rgba(46,60,66,.17)'; g.lineWidth = 0.8; for (let q = 0; q < 16; q++) { const a = q / 16 * TAU, dx = Math.sin(a), dy = -Math.cos(a); let on = false; g.beginPath(); for (let t = 52; t < N * 1.3; t += 3) { const x = rx + dx * t, y = ry + dy * t; if (x < 14 || y < 14 || x > N - 14 || y > N - 14) break; const wet = H[(y | 0) * N + (x | 0)] <= 0; if (wet) { if (on) g.lineTo(x, y); else g.moveTo(x, y); } on = wet; } g.stroke(); } g.restore();
  const point = (a, len, w, dark) => { g.save(); g.translate(rx, ry); g.rotate(a); for (const [e, c] of [[1, dark], [-1, PAPER]]) { g.beginPath(); g.moveTo(0, -len); g.lineTo(e * w, 0); g.lineTo(0, 0); g.closePath(); g.fillStyle = c; g.fill(); g.stroke(); } g.restore(); };
  g.fillStyle = 'rgba(236,220,180,.5)'; g.beginPath(); g.arc(rx, ry, 38, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.9; for (const r of [33, 36]) { g.beginPath(); g.arc(rx, ry, r, 0, TAU); g.stroke(); } for (let q = 0; q < 4; q++) point(TAU / 8 + q * TAU / 4, 25, 5, 'rgba(90,65,40,.9)'); for (let q = 3; q >= 0; q--) point(q * TAU / 4, q ? 38 : 47, 6.4, q ? INK : RED);
  /* the ways under sail between the harbours */
  g.setLineDash([8, 6]); g.strokeStyle = 'rgba(122,31,16,.55)'; g.lineWidth = 1.7; for (const w of WAYS) { g.beginPath(); w.pts.forEach(([x, z], i) => { const X = PX(x), Z = PZ(z), [a, b] = i ? w.pts[i - 1] : [x, z], [c, d] = w.pts[i + 1] || [x, z]; if (!i) g.moveTo(X, Z); else if (i === w.pts.length - 1) g.lineTo(X, Z); else { g.lineTo(PX(x + (a - x) * 0.3), PZ(z + (b - z) * 0.3)); g.quadraticCurveTo(X, Z, PX(x + (c - x) * 0.3), PZ(z + (d - z) * 0.3)); } }); g.stroke(); } g.setLineDash([]);
  for (const id in HARBOURS) { const q = HARBOURS[id]; g.fillStyle = INK; g.strokeStyle = PAPER; g.lineWidth = 1.6; g.beginPath(); g.rect(PX(q.x) - 4.5, PZ(q.z) - 4.5, 9, 9); g.fill(); g.stroke(); }
  /* three minutes under sail, before the wind */
  const L = 14 * 180 / K / 3, bx = N - 62 - L * 3, by = N - 44; g.fillStyle = 'rgba(236,220,180,.72)'; g.fillRect(bx - 12, by - 30, L * 3 + 24, 46); g.strokeStyle = INK; g.lineWidth = 1; g.strokeRect(bx, by, L * 3, 5); g.fillStyle = INK; g.fillRect(bx, by, L, 5); g.fillRect(bx + L * 2, by, L, 5);
  /* the burnt edge and the border */
  const burn = g.createRadialGradient(N / 2, N / 2, N * 0.4, N / 2, N / 2, N * 0.76); burn.addColorStop(0, 'rgba(120,72,24,0)'); burn.addColorStop(1, 'rgba(120,72,24,.4)'); g.fillStyle = burn; g.fillRect(0, 0, N, N); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(9.5, 9.5, N - 19, N - 19); g.lineWidth = 0.9; g.strokeRect(15.5, 15.5, N - 31, N - 31);
  land = cv;
}
const ROSE = CHART.rose.map((v) => v * N);
/* begun as she is put to sea, a little at a time; and finished on the spot by whoever looks before it is done */
export function readyChart() { if (land || job) return; job = inked(); const j = job; alsoInSpareTime((function* () { while (!land && !j.next().done) yield; })()); }   /* (that job may be dropped, so a piece is done each step at sea too: `chartWatch`) */
const made = () => { if (land) return; Seas.build(); readyChart(); while (!job.next().done); };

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
function signs(g) {
  /* where your own ship lies, or lay, and what is there still (world/sinking.js; Session 3973): her masts, aslant out of the water */
  for (const q of wrecks()) { g.save(); g.translate(PX(q.x), PZ(q.z)); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = q.here || q.goods ? RED : FAINT; g.lineWidth = 2; g.rotate(0.22); g.beginPath(); g.moveTo(-6, 4); g.lineTo(-6, -11); g.moveTo(3, 4); g.lineTo(3, -15); g.moveTo(-11, -7); g.lineTo(-1, -7); g.moveTo(-3, -10); g.lineTo(9, -10); g.stroke(); g.rotate(-0.22); g.beginPath(); for (const x of [-14, -5, 4]) { g.moveTo(x, 6); g.quadraticCurveTo(x + 2.5, 3, x + 5, 6); g.quadraticCurveTo(x + 7.5, 9, x + 10, 6); } g.stroke(); g.restore(); }
  for (const id in PLACES) {
    const k = known(id), [x, z] = where(id); g.save(); g.translate(PX(x), PZ(z)); g.lineCap = g.lineJoin = 'round';
    if (!k) { g.strokeStyle = FAINT; g.lineWidth = 1.3; g.setLineDash([2.5, 3.5]); g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(-3.6, -3.6); g.lineTo(3.6, 3.6); g.moveTo(3.6, -3.6); g.lineTo(-3.6, 3.6); g.stroke(); }
    else { const q = g.createRadialGradient(0, -2, 6, 0, -2, 27); q.addColorStop(0, 'rgba(236,220,180,.62)'); q.addColorStop(1, 'rgba(236,220,180,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, -2, 27, 0, TAU); g.fill(); g.fillStyle = g.strokeStyle = INK; g.lineWidth = 1.3; g.scale(1.5, 1.5); SIGN[id](g); }
    g.restore();
  }
}
/* the sheet as it stands today. Without `lettered`, for the small map, whose names would be cut */
export function chartSheet(lettered = true) {
  made(); const key = JSON.stringify(S.w.chart || {}) + JSON.stringify([S.w.sunk, S.w.wreck]) + !!flag('lit:light') + (document.fonts ? document.fonts.status : ''); if (was !== key) { was = key; sheet = bare = null; }
  if (lettered) { const d = Object.keys(PLACES).filter(finished).join(); if (d !== ticked) { ticked = d; sheet = null; } }   /* (what is done there wears its mark on the lettered sheet alone: the small map in the corner is as it was) */
  if (lettered ? sheet : bare) return lettered ? sheet : bare;
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); g.drawImage(land, 0, 0); signs(g); if (!lettered) return (bare = cv);
  letter(g, 'THE GATELANDS', PX(-900), PZ(-880), 38, { space: 7, turn: -0.03 }); letter(g, 'THE MARK', PX(-3330), PZ(-8250), 36, { space: 7, turn: 0.42 }); letter(g, 'AURENNE', PX(4120), PZ(-7650), 36, { space: 8, turn: -0.2 });
  for (const id in HARBOURS) { const q = HARBOURS[id], w = id === 'aurenne' ? 1 : -1; if (id === 'aurenne') continue; letter(g, q.say, PX(q.x) + w * 13, PZ(q.z), 27, { align: w > 0 ? 'left' : 'right' }); }
  for (const id in PLACES) if (known(id) > 1) { const P = PLACES[id], [x, z] = where(id); letter(g, id === 'light' && flag('lit:light') ? P.lit : P.name, PX(x), PZ(z) + (P.side === 'n' ? -40 : 32), 25, { italic: true, color: '#3a2410' }); }
  for (const id in PLACES) if (finished(id)) { const [x, z] = where(id); tick(g, PX(x) + 27, PZ(z) + 13); }
  letter(g, 'N', ROSE[0], ROSE[1] - 62, 26, { color: RED }); letter(g, 'three minutes under sail', N - 62 - 14 * 90 / K, N - 60, 20, { italic: true });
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
G.seachart = { spots: chartSpots, danger: dangerAt, sheet: chartSheet, at: chartAt, where: chartWhere, CHART, knows: known, get ready() { return !!land; }, get on() { return !!(flag('ship') && flag('sea')); } };
G.openChart = () => { G.chartAsked = true; G.Panels.open('map'); };
