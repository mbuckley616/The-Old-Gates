// A hand, written (Session 3922). A letter here is not a face's but a pen's way: a few points it goes through, and every hand that writes it is
// the same way gone by somebody else, at their own slope, width and weight, with their own nib held at their own angle, and never twice alike. It is
// what story/register.js (the book in the mages' hall) and story/written.js (letters, day-books) are written with, on the page and in the world.
//   A HAND is a row: { size, nib, hair, turn, slant, wide, gap, tall, shake, join, ink, dry, set }
//     size   how high an x stands, in the picture's points      nib, hair  the pen's broad way and its narrow one      turn  how it is held, in radians
//     slant  how far a letter leans      wide  of a letter      gap   between two      tall  how far what stands up stands up
//     shake  how unsure it is            join  whether a letter runs into the next     ink   its colour      dry   how far a dip of ink goes pale before the next
//     set    'old' for the letters of the oldest hands (a, d, f, g, i and t have another way there; the r and s of such a hand are left out, since the one reads now as a p and the other as an r)
// `write(c, text, x, y, hand, R)` puts it down with its foot at y and answers with where it ends; `long(text, hand)` is how far that will be.
const TAU = Math.PI * 2;

/* The ways. x to the right, y up, an x-height 1, the foot at 0. Points of a stroke are joined by a curve; '!' after a point is a corner; '|' lifts the pen.
   The number first is how wide the letter is */
const WAYS = {
  a: '.82 .62,.86 .36,1 .08,.62 .12,.12 .38,.04 .62,.5 .64,.98!|.64,.98 .63,.28 .72,.02 .88,.16',
  b: '.74 .1,1.95 .1,.9 .12,.1! .4,.0 .66,.4 .56,.92 .3,.94 .1,.62',
  c: '.66 .58,.84 .36,1 .08,.6 .14,.1 .4,.02 .66,.2',
  d: '.82 .62,.84 .34,1 .07,.58 .14,.08 .4,.04 .62,.44!|.66,1.95 .63,.9 .64,.2 .74,.02 .88,.15',
  e: '.68 .1,.5! .56,.62 .5,.95 .28,1 .07,.6 .14,.1 .4,.02 .68,.2',
  f: '.5 .62,1.8 .42,1.98 .24,1.7 .23,.8 .22,.0|.02,.98! .5,1.02',
  g: '.78 .62,.86 .34,1 .07,.62 .14,.16 .4,.12 .62,.52!|.64,.98 .62,.0 .5,-.72 .2,-.78 .06,-.5',
  h: '.82 .1,1.95 .1,.9 .1,.0!|.1,.6 .36,1 .58,.84 .6,.24 .68,.02 .86,.16',
  i: '.36 .12,.98! .12,.24 .2,.02 .36,.16|.13,1.42! .16,1.47',
  j: '.36 .2,.98! .2,-.2 .08,-.74 -.12,-.6|.21,1.42! .24,1.47',
  k: '.72 .1,1.95 .1,.9 .1,.0!|.58,.98! .12,.46! .36,.3 .52,.04 .74,.12',
  l: '.38 .12,1.95 .11,.9 .13,.16 .24,.0 .4,.16',
  m: '1.22 .1,.98! .1,.0!|.1,.6 .32,1 .52,.84 .53,.0!|.53,.6 .76,1 .96,.84 .98,.24 1.06,.02 1.24,.16',
  n: '.82 .1,.98! .1,.0!|.1,.6 .36,1 .58,.84 .6,.24 .68,.02 .86,.16',
  o: '.74 .38,1 .08,.66 .12,.14 .38,.02 .66,.38 .6,.86 .36,1',
  p: '.76 .1,1.02! .11,.2 .09,-.88!|.11,.66 .38,1 .66,.66 .56,.12 .3,.02 .12,.2',
  q: '.76 .62,.86 .34,1 .07,.62 .14,.12 .4,.06 .62,.5!|.64,.98 .63,.0 .64,-.88! .76,-.7',
  r: '.56 .1,.98! .1,.0!|.1,.56 .26,.92 .44,1 .56,.88',
  s: '.58 .52,.84 .32,1 .1,.8 .26,.54 .5,.34 .4,.04 .18,.0 .04,.18',
  t: '.5 .22,1.5! .2,.6 .22,.12 .36,.0 .54,.18|.02,1! .48,1.02',
  u: '.84 .1,.98! .1,.34 .24,.02 .48,.18 .62,.6!|.62,.98! .62,.24 .72,.02 .88,.16',
  v: '.68 .06,.98! .16,.62 .32,.02! .5,.5 .62,.98',
  w: '1.04 .06,.98! .14,.5 .28,.02! .44,.5 .52,.9! .6,.4 .72,.02! .9,.5 .98,.98',
  x: '.7 .06,.98! .3,.56 .64,.02|.62,.98 .32,.5 .04,.0',
  y: '.76 .1,.98! .12,.4 .28,.14 .5,.24 .62,.6!|.64,.98 .6,.0 .42,-.7 .14,-.76 .02,-.5',
  z: '.66 .08,.94! .58,.98! .06,.04! .36,.08 .66,.06',
  A: '1.24 .04,.0! .34,.8 .62,1.86! .84,1 1.1,.0!|.22,.62! .96,.66',
  B: '1.0 .14,1.86! .14,.9 .14,.0!|.02,1.76 .42,1.9 .74,1.62 .62,1.1 .18,.98!|.18,.98 .66,.98 .88,.5 .66,.04 .1,.02',
  C: '1.06 .96,1.56 .68,1.88 .3,1.66 .08,.9 .28,.16 .66,.0 1.0,.28',
  D: '1.12 .16,1.84! .15,.9 .15,.02!|.0,1.8 .52,1.86 .98,1.4 1.0,.6 .62,.04 .12,.02',
  E: '.94 .8,1.72 .46,1.88 .16,1.54 .3,1.06 .56,.98!|.56,.98 .2,.86 .08,.4 .32,.02 .64,.04 .88,.3',
  F: '.9 .2,1.8! .2,.9 .16,.0!|.02,1.7 .4,1.84 .86,1.8!|.2,.98! .64,1.02',
  G: '1.14 .96,1.6 .66,1.88 .28,1.62 .08,.9 .28,.14 .64,.0 .92,.24 .94,.8!|.62,.84! 1.08,.84',
  H: '1.2 .16,1.86! .15,.9 .14,.0!|1.0,1.86! .98,.9 1.0,.16 1.14,.04|.15,.94! .98,1.0',
  I: '.5 .24,1.86! .23,.9 .24,.0!|.04,1.84! .44,1.88|.04,.0! .46,.02',
  J: '.72 .5,1.86! .5,.6 .4,.04 .16,-.06 .02,.22|.24,1.84! .72,1.88',
  K: '1.1 .16,1.86! .15,.9 .14,.0!|.94,1.84! .5,1.24 .18,.96! .56,.66 .82,.1 1.08,.06',
  L: '.94 .22,1.86! .2,.9 .16,.06! .5,.04 .92,.16',
  M: '1.46 .08,.0! .2,.9 .28,1.86! .5,1 .7,.3! .92,1 1.12,1.86! 1.2,.9 1.3,.04 1.44,.12',
  N: '1.2 .14,.0! .16,.9 .16,1.84! .5,1 .98,.02! 1.0,.9 1.0,1.88!',
  O: '1.18 .6,1.88 .18,1.56 .08,.8 .3,.12 .66,.0 1.02,.46 1.06,1.24 .82,1.76 .56,1.88',
  P: '.96 .18,1.82! .17,.9 .16,.0!|.0,1.72 .48,1.9 .84,1.56 .74,1.06 .18,.84',
  Q: '1.2 .6,1.88 .18,1.56 .08,.8 .3,.12 .66,.0 1.02,.46 1.06,1.24 .82,1.76 .56,1.88|.66,.4! .9,.0 1.24,-.16',
  R: '1.08 .18,1.82! .17,.9 .16,.0!|.0,1.72 .48,1.9 .8,1.58 .66,1.08 .2,.92! .56,.72 .8,.1 1.08,.08',
  S: '.88 .8,1.6 .54,1.88 .2,1.64 .28,1.16 .62,.84 .76,.4 .5,.02 .2,.04 .04,.34',
  T: '1.04 .54,1.8! .52,.9 .5,.14 .62,.0|.02,1.66 .3,1.84 1.02,1.86',
  U: '1.16 .12,1.86! .12,.6 .34,.02 .68,.1 .92,.6!|.94,1.86! .94,.3 1.02,.04 1.18,.14',
  V: '1.08 .04,1.86! .26,1.1 .52,.02! .76,1 1.02,1.88',
  W: '1.5 .04,1.86! .18,1 .38,.02! .58,.8 .76,1.6! .86,.9 1.04,.02! 1.26,1 1.46,1.88',
  X: '1.06 .06,1.86! .5,1 1.02,.02|1.0,1.86 .5,.94 .04,.0', Y: '1.02 .04,1.86! .3,1.2 .5,.94! .74,1.3 .98,1.88|.5,.94! .48,.4 .46,.0!', Z: '1.0 .08,1.76! .9,1.84! .06,.04! .5,.1 .98,.06',
  0: '.8 .4,1.5 .1,1.1 .12,.3 .38,.0 .68,.4 .66,1.16 .4,1.5', 1: '.44 .08,1.2! .26,1.5! .25,.7 .25,.0!', 2: '.78 .1,1.16 .36,1.5 .64,1.2 .46,.64 .06,.04! .72,.06', 3: '.74 .1,1.36 .38,1.5 .6,1.18 .26,.84! .64,.62 .56,.1 .28,-.02 .04,.2',
  4: '.8 .5,1.5! .06,.5! .74,.52!|.54,.9! .52,-.1!', 5: '.74 .64,1.48! .2,1.46! .14,.84! .48,.92 .66,.5 .44,.04 .06,.1', 6: '.76 .6,1.4 .3,1.3 .08,.6 .3,.0 .62,.3 .5,.76 .14,.56', 7: '.7 .06,1.42! .64,1.48! .34,.8 .24,.0!', 8: '.76 .56,1.3 .34,1.5 .14,1.2 .4,.82 .64,.4 .38,.0 .1,.3 .32,.76 .56,1.3', 9: '.76 .62,1.1 .38,1.48 .1,1.12 .3,.76 .6,1.04!|.64,1.36 .6,.6 .4,.0!',
  '.': '.36 .13,.05! .18,.1', ',': '.36 .16,.12! .17,-.04 .05,-.26', ';': '.38 .16,.12! .17,-.04 .05,-.26|.15,.8! .19,.84', ':': '.36 .14,.06! .18,.1|.15,.8! .19,.84',
  '’': '.3 .17,1.86! .18,1.7 .08,1.5', '‘': '.3 .18,1.86! .08,1.68 .14,1.52', '“': '.5 .18,1.86! .08,1.68 .14,1.52|.4,1.86! .3,1.68 .36,1.52', '”': '.5 .15,1.86! .16,1.7 .06,1.5|.37,1.86! .38,1.7 .28,1.5',
  '—': '1.3 .1,.56! .6,.62 1.2,.56', '–': '.8 .08,.56! .7,.58', '-': '.6 .1,.56! .48,.6', '?': '.7 .1,1.5 .36,1.86 .62,1.5 .36,.96 .34,.5!|.34,.08! .38,.12', '!': '.36 .18,1.86! .16,.5!|.15,.08! .19,.12', '(': '.44 .36,1.9 .12,1.2 .14,.3 .36,-.2', ')': '.44 .06,1.9 .3,1.2 .28,.3 .06,-.2',
};
/* the oldest hands' own */
const OLD = {
  a: '.84 .6,.98 .3,.94 .07,.5 .2,.06 .46,.12 .64,.6 .66,1!|.66,1 .64,.3 .74,.02 .9,.12', d: '.8 .2,1.5! .5,1.24 .68,.62 .5,.06 .2,.04 .07,.5 .28,.94 .58,.86', f: '.66 .14,.94! .16,.1 .1,-.8!|.14,.66 .34,1.02 .64,.94|.04,.34! .56,.38', g: '.8 .04,.98! .74,1!|.4,.98 .24,.66 .54,.4 .62,-.2 .36,-.74 .08,-.52',
  t: '.66 .04,.98! .64,1!|.3,.98 .12,.5 .22,.06 .48,.02 .66,.22', i: '.36 .02,.86! .14,.98! .13,.24 .22,.02 .38,.14',
};
/* a mark over a letter: the long one of the oldest names */
const OVER = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', Á: 'A', É: 'E', Í: 'I', Ó: 'O', Ú: 'U' };

const read = new Map();
/* a letter's strokes as runs of points close together, once */
function way(ch, old) {
  const key = (old ? '~' : '') + ch; let w = read.get(key); if (w) return w;
  const base = OVER[ch] || ch, src = (old && OLD[base]) || WAYS[base] || WAYS['-'], sp = src.indexOf(' '), wide = +src.slice(0, sp), strokes = [];
  for (const run of src.slice(sp + 1).split('|')) {
    const P = run.trim().split(' ').map((q) => { const hard = q.endsWith('!'), [x, y] = (hard ? q.slice(0, -1) : q).split(',').map(Number); return { x, y, hard }; }), out = [[P[0].x, P[0].y]];
    for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], p = i && !a.hard ? P[i - 1] : a, q = i + 2 < P.length && !b.hard ? P[i + 2] : b, n = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 9));
      for (let k = 1; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = (u, v, s, r) => 0.5 * (2 * v + (s - u) * t + (2 * u - 5 * v + 4 * s - r) * t2 + (3 * v - u - 3 * s + r) * t3); out.push([f(p.x, a.x, b.x, q.x), f(p.y, a.y, b.y, q.y)]); } }
    strokes.push(out);
  }
  if (OVER[ch]) { const cap = /[ÁÉÍÓÚ]/.test(ch), x = wide * 0.42, y = cap ? 2.1 : 1.32; strokes.push([[x - 0.02, y], [x + 0.14, y + 0.17], [x + 0.32, y + 0.36]]); }
  read.set(key, w = { wide, strokes }); return w;
}
const D = { size: 26, nib: 5, hair: 1.5, turn: 0.7, slant: 0.1, wide: 1, gap: 0.12, tall: 1, shake: 0.35, join: true, ink: '#33210f', dry: 0.3, set: '' };
export const hand = (o) => ({ ...D, ...o });
const SPACE = 0.52;
export function long(text, H) { let x = 0; for (const ch of text) x += (ch === ' ' ? SPACE : way(ch, H.set === 'old').wide * H.wide + H.gap) * H.size; return x; }

/* `R` is the page's own stream, so that a page is the same whenever it is drawn */
export function write(c, text, x, y, H, R) {
  const s = H.size, old = H.set === 'old', nx = Math.cos(H.turn) * H.nib / 2, ny = -Math.sin(H.turn) * H.nib / 2, sh = H.shake * 0.05; let last = null, wet = R(), lift = 0;
  c.save(); c.fillStyle = c.strokeStyle = H.ink; c.lineWidth = H.hair; c.lineCap = c.lineJoin = 'round';
  for (const ch of text) {
    if (ch === ' ') { x += SPACE * s * (1 + (R() - 0.5) * H.shake * 0.4); last = null; continue; }
    const W = way(ch, old), w = H.wide * (1 + (R() - 0.5) * H.shake * 0.12), k = 1 + (R() - 0.5) * H.shake * 0.14, tilt = H.slant + (R() - 0.5) * H.shake * 0.12, bend = (R() - 0.5) * sh * 3, ph = R() * TAU; lift += (R() - 0.5) * sh * s * 0.8; lift *= 0.86;
    const at = ([px, py]) => { let v = py > 1 ? 1 + (py - 1) * H.tall : py; v = v * k + Math.sin(px * 5 + ph) * sh; return [x + (px * w + v * tilt + bend * Math.sin(v * 2.4 + ph)) * s, y + lift - v * s]; };
    wet -= 0.05 + R() * 0.05; if (wet < 0) wet = 1; c.globalAlpha = 0.95 - H.dry * (1 - wet);
    const fill = new Path2D(), hair = new Path2D(), runs = W.strokes.map((r) => r.map(at));
    /* one that joins goes from where it left the last letter to where it begins this one */
    if (H.join && last && /[a-záéíóú]/.test(ch) && runs[0][0][0] - last[0] < s * 0.7) { hair.moveTo(last[0], last[1]); hair.quadraticCurveTo((last[0] + runs[0][0][0]) / 2, Math.max(last[1], runs[0][0][1]) - s * 0.05, runs[0][0][0], runs[0][0][1]); }
    for (const P of runs) {
      hair.moveTo(P[0][0], P[0][1]); if (P.length < 4) { const b = P[P.length - 1], r = Math.max(H.nib * 0.55, s * 0.09); fill.moveTo(b[0] + r, b[1]); fill.arc(b[0], b[1], r, 0, TAU); }   /* a stop, or the dot on an i */
      for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i]; hair.lineTo(bx, by);
        /* the nib's broad way, swept along: always wound the same way, or two that cross would leave a hole */
        const e = (bx - ax) * ny - (by - ay) * nx > 0 ? 1 : -1, p = 0.88 + 0.24 * Math.abs(Math.sin(i * 0.4 + ph)), ux = nx * e * p, uy = ny * e * p; fill.moveTo(ax - ux, ay - uy); fill.lineTo(bx - ux, by - uy); fill.lineTo(bx + ux, by + uy); fill.lineTo(ax + ux, ay + uy); fill.closePath(); }
    }
    c.fill(fill); c.stroke(hair);
    const E = runs[W.strokes.length > 1 && (ch === 'i' || ch === 'j' || ch === 't' || ch === 'f' || OVER[ch]) ? 0 : runs.length - 1], tail = E[E.length - 1]; last = /[a-záéíóú]/.test(ch) && y + lift - tail[1] < s * 0.45 && tail[1] < y + s * 0.2 ? tail : null;
    x += (W.wide * w + H.gap * (1 + (R() - 0.5) * H.shake)) * s;
  }
  c.restore(); return x;
}
