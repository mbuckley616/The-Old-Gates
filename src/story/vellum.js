// An open book, drawn (Session 3922): what the two pages of one are made of, for story/register.js and story/written.js. All of it is measured in the
// picture's own points, `BOOK`: the cover's edge, the leaves under each page, and the two pages, a and b, with the fold between them.
export const BOOK = { w: 1640, h: 1064, top: 26, pw: 780, ph: 1000, a: 40, b: 820 };
export const PAGES = [BOOK.a, BOOK.b];
const { w: W, h: H, top: T, pw: PW, ph: PH } = BOOK;
export function canvas(k = 1, w = W, h = H) { const cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k); const c = cv.getContext('2d'); c.scale(k, k); return [cv, c]; }

/* the board it is bound in, showing round the leaves; and the leaves, `left` and `right` of them, as many as lie on that side (0 to 1) */
export function binding(c, R, left, right, board = [74, 44, 30]) {
  const [r, g, b] = board; c.fillStyle = `rgb(${r},${g},${b})`; c.beginPath(); c.roundRect(4, 4, W - 8, H - 8, 12); c.fill();
  const lit = c.createLinearGradient(0, 0, 0, H); lit.addColorStop(0, 'rgba(255,220,180,.16)'); lit.addColorStop(0.1, 'rgba(255,220,180,0)'); lit.addColorStop(1, 'rgba(0,0,0,.4)'); c.fillStyle = lit; c.beginPath(); c.roundRect(4, 4, W - 8, H - 8, 12); c.fill();
  for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${R() < 0.5 ? '20,10,4' : '190,140,100'},${R() * 0.14})`; c.fillRect(5 + R() * (W - 10), 5 + R() * (H - 10), 1 + R() * 5, 1 + R() * 1.6); }
  for (const [side, n] of [[-1, left], [1, right]]) { const e = side < 0 ? BOOK.a : BOOK.b + PW, m = Math.round(2 + n * 11); for (let i = m; i > 0; i--) { const x = e + side * i * 1.9, v = 196 + R() * 34 - i * 1.5; c.strokeStyle = `rgb(${v | 0},${v * 0.88 | 0},${v * 0.68 | 0})`; c.lineWidth = 1.7; c.beginPath(); c.moveTo(x, T + i * 0.5 + 2); c.lineTo(x + (R() - 0.5) * 1.2, T + PH + 4 + i * 0.4); c.stroke(); }
    for (let i = Math.round(m * 0.7); i > 0; i--) { const v = 190 + R() * 34; c.strokeStyle = `rgb(${v | 0},${v * 0.87 | 0},${v * 0.66 | 0})`; c.beginPath(); c.moveTo(side < 0 ? BOOK.a : BOOK.b, T + PH + i * 0.9); c.lineTo(side < 0 ? BOOK.b : BOOK.b + PW, T + PH + i * 0.9); c.stroke(); } }
}
/* a page: skin, or paper; `old` 0 to 1 is how long it has been handled; `side` -1 the left, 1 the right; `fill` a page of nothing (the inside of the board) */
export function page(c, x, side, R, old = 0.4, paper = false) {
  const g = c.createLinearGradient(x, T, x + PW, T + PH), t = (a, b) => a.map((v, i) => v + (b[i] - v) * old | 0).join(','); g.addColorStop(0, `rgb(${t([238, 227, 198], [221, 201, 156])})`); g.addColorStop(0.55, `rgb(${t([232, 219, 186], [212, 190, 143])})`); g.addColorStop(1, `rgb(${t([222, 206, 168], [194, 168, 120])})`);
  c.save(); c.beginPath(); c.rect(x, T, PW, PH); c.clip(); c.fillStyle = g; c.fillRect(x, T, PW, PH);
  /* clouds in it, and the stains of being used */
  for (let i = 0; i < 30; i++) { const sx = x + R() * PW, sy = T + R() * PH, r = 40 + R() * 170, d = R() < 0.55, s = c.createRadialGradient(sx, sy, 0, sx, sy, r); s.addColorStop(0, d ? `rgba(130,92,44,${0.02 + R() * 0.06 * (0.5 + old)})` : `rgba(255,248,226,${0.05 + R() * 0.08})`); s.addColorStop(1, d ? 'rgba(130,92,44,0)' : 'rgba(255,248,226,0)'); c.fillStyle = s; c.fillRect(sx - r, sy - r, r * 2, r * 2); }
  if (!paper) { /* where the hair grew: fine dots, in drifts */ for (let i = 0; i < 9; i++) { const sx = x + R() * PW, sy = T + R() * PH; for (let k = 0; k < 90; k++) { const a = R() * 6.3, r = R() * R() * 130; c.fillStyle = `rgba(110,78,44,${0.05 + R() * 0.12})`; c.fillRect(sx + Math.cos(a) * r, sy + Math.sin(a) * r * 0.6, 1.2, 1.2); } } }
  else for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(120,90,50,.035)'; c.fillRect(x, T + i * PH / 60, PW, 1.2); }
  for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(92,62,30,${(0.04 + R() * 0.13) * (0.4 + old)})`; const q = 1 + R() * 2.4; c.fillRect(x + R() * PW, T + R() * PH, q, q); }
  /* the corner that is turned by: dark with thumbs */
  { const sx = x + (side < 0 ? 26 : PW - 26), sy = T + PH - 60, s = c.createRadialGradient(sx, sy, 0, sx, sy, 170); s.addColorStop(0, `rgba(88,58,26,${0.1 + 0.26 * old})`); s.addColorStop(1, 'rgba(88,58,26,0)'); c.fillStyle = s; c.fillRect(x, sy - 180, PW, 300); }
  c.restore();
}
/* laid over a page when all that is on it is on it: the edges, darker, and the fall of the page into the fold */
export function over(c, x, side, old = 0.4) {
  const e = c.createLinearGradient(x, 0, x + PW, 0), out = `rgba(84,54,24,${0.12 + 0.2 * old})`, z = 'rgba(84,54,24,0)', stops = [[0, out], [0.05, z], [0.72, z], [0.9, 'rgba(60,38,16,.13)'], [0.975, 'rgba(48,28,12,.42)'], [1, 'rgba(26,14,6,.82)']];
  for (const [k, v] of stops) e.addColorStop(side < 0 ? k : 1 - k, v); c.fillStyle = e; c.fillRect(x, T, PW, PH);
  const s = c.createLinearGradient(x, 0, x + PW, 0); for (const [k, v] of [[0.6, 0], [0.8, 0.15], [0.9, 0]]) s.addColorStop(side < 0 ? k : 1 - k, `rgba(255,250,232,${v})`); c.fillStyle = s; c.fillRect(x, T, PW, PH);   /* the light on the swell of it */
  const t = c.createLinearGradient(0, T, 0, T + PH); t.addColorStop(0, out); t.addColorStop(0.03, z); t.addColorStop(0.96, z); t.addColorStop(1, `rgba(84,54,24,${0.2 + 0.2 * old})`); c.fillStyle = t; c.fillRect(x, T, PW, PH);
}
/* a rule, scored or drawn */
export function rule(c, x0, x1, y, R, a = 0.26, w = 1.3) { c.strokeStyle = `rgba(112,72,40,${a})`; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo((x0 + x1) / 2, y + (R() - 0.5) * 3, x1, y + (R() - 0.5) * 1.6); c.stroke(); }
