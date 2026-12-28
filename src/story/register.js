// THE REGISTER, in the hall under the mages' tower (Session 3922; docs/story/the-sitters.md: "everyone who ever touched a stone, and one word after each").
// Michael, 28 Dec 2026: "The Register describes a name being struck out. Can't we just show that instead of describing it?" So it is a book, and one looks.
//
// Four openings of it are drawn. The last is the page the lines are on, and beside it a page ruled and never written on. Turn back and there is the opening
// before it, whose leaf the knife went through; then a great many leaves at once, and the one it comes to is much older; then the first there is, where the
// names have gone from under the thumbs and the word has not. NOBODY SAYS ANY OF THIS, and no line of the game may: it is seen by turning.
//   WHAT IT IS A BOOK OF is written across the top of every opening by its first keeper (`HEAD`; Session 3939), with a head over each column, as a register has: Michael had read
//   it and could not tell what the word was for. And the word is English on every page, for the same note ("why would we randomly use a different language?"): Cold, or Colde.
//   The names of the last page are the approved page's (docs/story/the-sitters-lines.md, 5). THE OTHER NAMES AND THE HEADING ARE DRAFTS, Michael's to
//   pass or change (docs/devlog/3922.md and 3939.md list them); each is one row here. What the first page's were is not known, and is not made up.
//   THE CUT is one cut through one leaf: `CUT`. On the page it was made from, the skin is scraped down to nothing round it and what shows in it is the page
//   beneath, truly, which is the left page of the opening before. On the back of that leaf, the right page of that opening, it is the same slit the other way about,
//   with the blank page behind it; and the page beneath has the scratch of the point.
// `opening(i, k, plain)` is a picture of one, `k` its size and `plain` in clear letters for whoever cannot make out a hand; `face(k)` the two pages alone, for the stand.
import { rng } from '../core/util.js';
import { BOOK, PAGES, binding, canvas, over, page, rule } from './vellum.js';
import { hand, long, write } from './hand.js';

const { top: T, pw: PW, ph: PH } = BOOK, ROWS = 7, FIRST = T + 224, STEP = 113, IN = 78;
/* who wrote: each hand with its own pen, ink and care */
const HANDS = {
  keeper: hand({ size: 21, nib: 4.6, turn: 0.72, slant: 0.03, wide: 0.86, gap: 0.15, join: false, shake: 0.14, ink: '#7a2614', dry: 0.22 }),   /* the heads, in red, all by one person before anybody else had written in it */
  mist: hand({ set: 'old', size: 35, nib: 8.5, turn: 0.3, slant: 0, wide: 1.06, join: false, shake: 0.4, ink: '#6b4522', dry: 0.5 }),
  monk: hand({ set: 'old', size: 36, nib: 9, turn: 0.35, slant: 0.02, join: false, shake: 0.35, ink: '#3c2512', dry: 0.35 }),
  reed: hand({ set: 'old', size: 31, nib: 6.5, turn: 0.5, slant: 0.05, wide: 1.1, join: false, shake: 0.7, ink: '#4e2f17', dry: 0.45 }),
  hall: hand({ size: 37, nib: 8, turn: 0.78, slant: 0.02, wide: 0.74, gap: 0.14, join: false, shake: 0.22, ink: '#2c1f18', dry: 0.25 }),
  clerk: hand({ size: 33, nib: 6.6, turn: 0.72, slant: 0.1, wide: 0.86, join: false, shake: 0.25, ink: '#46301a', dry: 0.35 }),
  farm: hand({ size: 34, nib: 5.4, turn: 0.2, slant: -0.05, wide: 1.12, gap: 0.2, join: false, shake: 1.25, ink: '#3a2818', dry: 0.5 }),
  quill: hand({ size: 28, nib: 4.2, turn: 0.75, slant: 0.34, wide: 0.98, tall: 1.2, shake: 0.35, ink: '#4a2c14', dry: 0.35 }),
  small: hand({ size: 23, nib: 3.6, turn: 0.6, slant: 0.12, wide: 1.16, gap: 0.16, shake: 0.5, ink: '#2e2620', dry: 0.25 }),
  bold: hand({ size: 38, nib: 5.2, turn: 0.95, slant: 0.42, wide: 1.12, tall: 1.12, shake: 0.55, ink: '#1f2536', dry: 0.45 }),
  post: hand({ size: 35, nib: 6.2, turn: 0.1, slant: -0.02, wide: 1.14, gap: 0.2, join: false, shake: 0.9, ink: '#231f22', dry: 0.35 }),
  firm: hand({ size: 34, nib: 7, turn: 0.55, slant: 0.16, wide: 0.92, join: false, shake: 0.3, ink: '#261a12', dry: 0.2 }),
};
/* the lines: [name, word, hand, how far down the rule it wanders]; null is the one that is not there */
const LINES = [
  [null, [0, 1, 2, 3, 4, 5, 6].map((i) => ['', ['Colde', 'Colde', 'Cold', 'Colde', 'Cold', 'Colde', 'Colde'][i], ['mist', 'mist', 'reed', 'mist', 'reed', 'mist', 'mist'][i], 0])],
  [[['Ailbhe', 'Colde', 'mist', 0], ['Conall', 'Cold', 'reed', 1], ['Osgyth', 'Colde', 'farm', 2], ['Fergal', 'Colde', 'monk', 0], ['Huon', 'Cold', 'hall', 0], ['Lassar', 'Cold', 'monk', 1], ['Aldith', 'Colde', 'clerk', 0]],
    [['Bébinn', 'Cold', 'monk', 0], ['Aubert', 'Colde', 'hall', 0], ['Eadgyth', 'Cold', 'farm', 3], ['Cormac', 'Cold', 'reed', 0], ['Isolde', 'Colde', 'clerk', 1], ['Tadhg', 'Cold', 'monk', 0], ['Wymond', 'Colde', 'firm', 0]]],
  [[['Bláthnat', 'Cold', 'monk', 0], ['Thibaut', 'Cold', 'hall', 0], ['Godwin', 'Cold', 'firm', 0], ['Maelis', 'Cold', 'clerk', 0], ['Sorley', 'Cold', 'reed', 1], ['Hawise', 'Cold', 'small', 2], ['Guiscard', 'Cold', 'hall', 0]],
    [['Amis', 'Cold', 'clerk', 0], ['Nuala', 'Cold', 'reed', 0], ['Edith', 'Colde', 'small', 1], ['Wilmot', 'Cold', 'farm', 2], ['Gráinne', 'Cold', 'monk', 0], ['Piers', 'Colde', 'quill', 0], ['Aveline', 'Cold', 'hall', 1]]],
  [[['Muirne', 'Cold', 'monk', 0], ['Gautier', 'Cold', 'hall', 0], null, ['Ranulf', 'Cold', 'quill', 0], ['Joan', 'Cold', 'small', 2], ['Orla', 'Cold', 'bold', -5], ['Hodge', 'Cold', 'post', 4]], []],
];
/* what it is a book of: said across the two pages, the first opening having only the one; and over the two columns */
const HEAD = { of: ['All who have touched an old stone,', 'and the one word each gave for how it felt.'], cols: ['Who', 'How it felt'] };
function headed(c, i, side, x, plain) {
  const H = HANDS.keeper, R = rng('register:head:' + i + ':' + side), rows = i ? [[HEAD.of[side], 66]] : [[HEAD.of[0], 50], [HEAD.of[1], 96]], y = T + (i ? 126 : 142), at = [x + IN + 14, x + 424];
  if (plain) { c.fillStyle = HANDS.keeper.ink; c.font = PLAIN.head; for (const [t, v] of rows) c.fillText(t, at[0] - 22, T + v); c.font = PLAIN.col; HEAD.cols.forEach((t, k) => c.fillText(t, at[k] + (k ? 22 : 0), y)); }
  else { const fit = Math.min(1, 640 / Math.max(...HEAD.of.map((t) => long(t, H)))); for (const [t, v] of rows) write(c, t, at[0] - 22, T + v, { ...H, size: H.size * fit }, R); HEAD.cols.forEach((t, k) => write(c, t, at[k], y, { ...H, size: 19 }, R)); }
  c.save(); c.globalAlpha = 0.7; rule(c, x + IN - 30, x + PW - 46, y + 13, R, 0.6, 1.6); c.restore();
}
export const OPENINGS = LINES.length, LAST = OPENINGS - 1;
const AGE = [1, 0.8, 0.5, 0.3], LEFT = [0, 0.4, 0.96, 1], RIGHT = [1, 0.62, 0.07, 0.05];
/* what is on a pair of pages, for one who is read to; nothing of the line that is not there but that it is a line */
export const said = (i) => HEAD.of.join(' ') + ' ' + (LINES[i][0] || []).concat(LINES[i][1]).map((l) => (l ? (l[0] ? l[0] + '. ' : '') + l[1] + '.' : '—')).join(' ');

/* and the last opening set out in rows, for a page that cannot draw it */
export const told = () => HEAD.of.join(' ') + '\n\n' + LINES[LAST][0].map((l) => (l ? l[0] + '. ' + l[1] + '.' : '—')).join('\n\n');

/* the cut, on the page's own left and top: from [x, y] by [w], opening by `h` at its widest, sagging by `sag` */
const CUT = { x: 176, y: FIRST - T + STEP * 2 - 23, w: 432, h: 27, sag: 9 };
function slit(c, x0, back, grow = 0) {
  const X = (u) => (back ? x0 + PW - u : x0 + u), P = (t, e) => { const w = Math.sin(Math.PI * Math.pow(t, 0.62)) ** 1.15 * CUT.h / 2 + grow * Math.min(1, t * 9, (1 - t) * 9), j = 0.5 * Math.sin(t * 9 + e) + 0.35 * Math.sin(t * 43 + e * 2); return [X(CUT.x + CUT.w * t), T + CUT.y + CUT.sag * Math.sin(t * 2.6) - t * 17 + e * w + j * Math.min(1, t * 8, (1 - t) * 8)]; };
  c.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = P(i / 40, -1); if (i) c.lineTo(x, y); else c.moveTo(x, y); } for (let i = 40; i >= 0; i--) c.lineTo(...P(i / 40, 1)); c.closePath();
  return P;
}
const PLAIN = { font: '58px "EB Garamond", Georgia, serif', head: '34px "EB Garamond", Georgia, serif', col: '31px "EB Garamond", Georgia, serif', ink: '#24170c' };
function line(c, l, x, y, R, plain) {
  if (plain) { c.font = PLAIN.font; c.fillStyle = PLAIN.ink; c.fillText((l[0] ? l[0] + '.' : ''), x + IN + 14, y); c.fillText(l[1] + '.', x + 446, y); return; }
  const H = HANDS[l[2]], lean = (R() - 0.5) * 0.012, a = x + IN + 18 + (R() - 0.5) * 16; c.save(); c.translate(a, y - 4 + l[3]); c.rotate(lean);
  /* whose name the thumbs have had: a stain where it was, and here and there the foot of a stroke */
  if (!l[0]) { const w = 130 + R() * 110; for (let i = 0; i < 12; i++) { const u = R() * w, r = 34 + R() * 34, v = -18 + (R() - 0.5) * 14, g = c.createRadialGradient(u, v, 0, u, v, r); g.addColorStop(0, 'rgba(112,74,36,.075)'); g.addColorStop(1, 'rgba(112,74,36,0)'); c.fillStyle = g; c.fillRect(u - r, v - r, r * 2, r * 2); } c.lineCap = 'round'; for (let u = 4; u < w; u += 13 + R() * 15) { c.lineWidth = 3 + R() * 3; c.strokeStyle = `rgba(107,69,34,${0.05 + R() * 0.17})`; const h = R() < 0.2 ? 50 : 14 + R() * 18, q = R() * h * 0.5; c.beginPath(); c.moveTo(u, -q); c.quadraticCurveTo(u + 3, -h * 0.6, u + (R() < 0.4 ? 11 : 1), -h); c.stroke(); } }
  const end = l[0] ? write(c, l[0] + '.', 0, 0, H, R) : 200; write(c, l[1] + '.', Math.max(end + 34, 330 + (R() - 0.5) * 50), (R() - 0.5) * 5, H, R); c.restore();
}
/* one page of an opening, or the inside of the board (null). `flat`: with nothing of the leaf over it, for what shows through the cut */
function leaf(c, i, side, plain, flat) {
  const x = PAGES[side], L = LINES[i][side], sg = side ? 1 : -1, R = rng('register:' + i + ':' + side), old = AGE[i];
  page(c, x, sg, R, L ? old : 1); c.save(); c.beginPath(); c.rect(x, T, PW, PH); c.clip();
  if (L) {
    /* ruled with a point by whoever sewed it: seven lines, two uprights, and the pricks they were ruled by */
    for (let r = 0; r < ROWS; r++) { if (!(i === LAST && !side && r === 2)) rule(c, x + IN - 30, x + PW - 46, FIRST + r * STEP + 6, R, 0.3); c.fillStyle = 'rgba(60,36,16,.5)'; c.fillRect(side ? x + PW - 15 : x + 12, FIRST + r * STEP + 4, 3, 3); } c.strokeStyle = 'rgba(112,72,40,.2)'; c.lineWidth = 1.2; for (const u of [IN, PW - 74]) { c.beginPath(); c.moveTo(x + u, T + (i ? 90 : 106)); c.lineTo(x + u + 1, T + PH - 40); c.stroke(); }
    /* what is on the back of it, coming through; and on the page nobody has written on, what has come off the one it is shut against */
    if (!plain) { const B = side ? (i + 1 < OPENINGS ? LINES[i + 1][0] : null) : i ? LINES[i - 1][1] : null, G = !L.length ? LINES[i][0] : B; if (G && !(i === 1 && !side)) { c.save(); c.translate(x + PW, 0); c.scale(-1, 1); const [g, q] = canvas(0.3); /* (drawn small and laid large: that is its blur, and a blur asked of the canvas took ten seconds) */ G.forEach((l, r) => { if (l && l[0]) line(q, l, 0, FIRST + r * STEP - 7, rng('ghost:' + r + i), false); }); c.globalAlpha = L.length ? 0.065 : 0.055; c.drawImage(g, 0, 0, BOOK.w, BOOK.h); c.restore(); } }
    headed(c, i, side, x, plain); L.forEach((l, r) => { if (l) line(c, l, x, FIRST + r * STEP, rng('line:' + i + ':' + side + ':' + r), plain); });
    /* a blot, where the carrier shook his pen */
    if (i === LAST && !side && !plain) { c.fillStyle = '#231f22'; for (const [u, v, r] of [[612, 6.32, 8], [628, 6.4, 3], [604, 6.45, 2.4], [640, 6.27, 1.8]]) { c.beginPath(); c.ellipse(x + u, FIRST + (v - 0.4) * STEP, r, r * 1.2, 0.4, 0, 7); c.fill(); } }
  } else for (let k = 0; k < 9; k++) { /* the worm has been in the board */ c.fillStyle = 'rgba(40,24,10,.75)'; c.beginPath(); c.arc(x + 80 + R() * (PW - 160), T + 60 + R() * (PH - 120), 1.6 + R() * 1.8, 0, 7); c.fill(); }
  if (!flat) { if (i === LAST && !side) scraped(c, x, plain); if (i === LAST - 1) { if (side) through(c, x); else nicked(c, x); } }
  c.restore(); if (!flat) over(c, x, sg, L ? old : 1);
}
/* the line that is not there: the skin taken down by the edge of a knife, back and forth, until there is no ink and hardly any page; and the cut */
function scraped(c, x, plain) {
  const R = rng('register:knife'), y = T + CUT.y - 4, x0 = x + IN - 6, w = 580; c.save();
  /* thinned: paler, uneven, and darker where the page beneath is all but seen */
  for (let i = 0; i < 46; i++) { const u = x0 + 30 + R() * (w - 60), v = y + (R() - 0.5) * 42, r = 26 + R() * 46, g = c.createRadialGradient(u, v, 0, u, v, r); g.addColorStop(0, `rgba(250,243,222,${0.24 + R() * 0.16})`); g.addColorStop(1, 'rgba(250,243,222,0)'); c.fillStyle = g; c.fillRect(u - r, v - r, r * 2, r * 2); }
  for (let i = 0; i < 9; i++) { const u = x0 + 90 + R() * (w - 180), v = y + (R() - 0.5) * 30, r = 26 + R() * 34, g = c.createRadialGradient(u, v, 0, u, v, r); g.addColorStop(0, 'rgba(120,84,40,.2)'); g.addColorStop(1, 'rgba(120,88,46,0)'); c.fillStyle = g; c.fillRect(u - r, v - r, r * 2, r * 2); }
  /* each stroke of the edge: a furrow, its near lip lit and its far one dark, a little on the slant and not quite straight */
  c.lineCap = 'round'; for (let i = 0; i < 420; i++) { const u = x0 + R() * w, l = 30 + R() * R() * 230, v = y + (R() + R() + R() - 1.5) * 50, a = Math.min(u + l, x0 + w + 24 * R()), s = -0.05 + (R() - 0.5) * 0.07, d = R() < 0.5; c.lineWidth = 0.7 + R() * 1.5; for (const [o, col] of [[0, d ? `rgba(104,70,34,${0.16 + R() * 0.32})` : `rgba(140,104,60,${0.1 + R() * 0.14})`], [1.4, `rgba(255,251,236,${0.2 + R() * 0.34})`]]) { c.strokeStyle = col; c.beginPath(); c.moveTo(u, v + o); c.quadraticCurveTo((u + a) / 2, v + o + (a - u) * s * 0.5 + 2, a, v + o + (a - u) * s); c.stroke(); } }
  /* and what little of the ink the edge did not reach: it says nothing */
  for (let i = 0; i < 34; i++) { const n = R() < 0.6, u = x0 + (n ? 26 + R() * 210 : 350 + R() * 160), v = y + (R() - 0.5) * 46; c.fillStyle = `rgba(52,32,16,${0.2 + R() * 0.4})`; c.save(); c.translate(u, v); c.rotate(-0.05); c.fillRect(0, 0, 1 + R() * 6, 0.8 + R() * 1.6); c.restore(); }
  /* what the edge raised and left: a nap, standing up along the ends of it, and crumbs */
  for (let i = 0; i < 210; i++) { const e = R(), u = e < 0.5 ? x0 + w - R() * R() * 90 : x0 + R() * w, v = y + (R() < 0.5 ? -1 : 1) * (24 + R() * 24); c.strokeStyle = `rgba(${R() < 0.6 ? '255,250,234' : '126,92,50'},${0.25 + R() * 0.4})`; c.lineWidth = 0.8; c.beginPath(); c.moveTo(u, v); c.lineTo(u + 3 + R() * 7, v - 2 - R() * 5); c.stroke(); }
  c.restore();
  /* the cut: under the page's lips, the page beneath */
  c.save(); slit(c, x, false); c.clip(); c.save(); c.translate(0, 9); leaf(c, LAST - 1, 0, plain, true); c.restore();
  c.fillStyle = 'rgba(58,34,14,.3)'; c.fillRect(x, T, PW, PH); c.restore();
  lips(c, x, false);
}
function lips(c, x, back) {
  c.save(); let P = slit(c, x, back); c.clip(); c.lineCap = 'round'; for (const [w, a] of [[26, 0.16], [16, 0.22], [8, 0.34]]) { c.strokeStyle = `rgba(24,12,4,${a})`; c.lineWidth = w; c.beginPath(); for (let i = 0; i <= 40; i++) { const [u, v] = P(i / 40, -1); if (i) c.lineTo(u, v); else c.moveTo(u, v); } c.stroke(); } c.restore();
  c.save(); c.lineCap = 'round'; for (const [e, o, w, col] of [[-1, -1.5, 3.2, 'rgba(255,250,232,.75)'], [-1, 0, 1.4, 'rgba(62,36,14,.85)'], [1, 2.4, 4.4, 'rgba(255,251,236,.95)'], [1, 5.6, 2, 'rgba(110,76,38,.42)'], [1, 0, 1.2, 'rgba(62,36,14,.6)']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 1; i <= 39; i++) { const [u, v] = P(i / 40, e); if (i > 1) c.lineTo(u, v + o); else c.moveTo(u, v + o); } c.stroke(); }
  /* where the point went in, and where it ran out of the page */
  c.strokeStyle = 'rgba(62,36,14,.6)'; c.lineWidth = 1.3; for (const t of [0, 1]) { const [u, v] = P(t, 0), d = (t ? 1 : -1) * (back ? -1 : 1); c.beginPath(); c.moveTo(u, v); c.quadraticCurveTo(u + d * 16, v - 3, u + d * 34, v - (t ? 7 : -4)); c.stroke(); } c.restore();
}
/* the back of that leaf: the same slit the other way about, and through it the page nobody has written on */
function through(c, x) { c.save(); slit(c, x, true); c.clip(); c.fillStyle = 'rgb(222,208,172)'; c.fillRect(x, T, PW, PH); c.fillStyle = 'rgba(58,34,14,.2)'; c.fillRect(x, T, PW, PH); c.restore(); lips(c, x, true); }
/* and what the point did to the page under it */
function nicked(c, x) { c.save(); c.lineCap = 'round'; const P = slit(c, x, false); for (const [o, w, col] of [[1.6, 2.2, 'rgba(255,250,232,.6)'], [0, 1.7, 'rgba(74,44,18,.62)']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 7; i <= 31; i++) { const [u, v] = P(i / 40, 0); if (i > 7) c.lineTo(u, v + o + 9); else c.moveTo(u, v + o + 9); } c.stroke(); } c.restore(); }

export function opening(i, k = 1, plain = false) { const [cv, c] = canvas(k); binding(c, rng('register:board'), LEFT[i], RIGHT[i]); leaf(c, i, 0, plain); leaf(c, i, 1, plain); return cv; }
/* the two pages it lies open at, without the boards */
export function face(k = 0.5) { const [cv, c] = canvas(k, PW * 2, PH); c.translate(-BOOK.a, -T); leaf(c, LAST, 0, false); leaf(c, LAST, 1, false); return cv; }
