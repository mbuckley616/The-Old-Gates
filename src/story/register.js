// INQUIRIES INTO THE OLD STONES, the great book in the hall under the mages' tower (Session 3951; it was a register of names and one word, Sessions 3922 and 3939).
// Michael, 28 Dec 2026: "I would rather the book have a title like 'Inquiries into the old stones' or something like that. Each page is a brief passage from each person (maybe
// including a date), and them all ultimately describing the same thing - it told them 'cold', but that was all they could glean. One page is ripped out or completely scratched out."
//
//   `LEAVES` is the book: a page a person, in their own hand, in the order they came. EVERY PASSAGE IS A DRAFT, his to change (docs/devlog/3951.md, and docs/story/the-sitters-lines.md, 5,
//   which says the same words: change both). The rules of them: 25 to 70 words, a reason for going that is nobody else's, and it *told* them cold: the word is the stone's, and not how it felt
//   to the hand. NOBODY IN THE BOOK REMARKS THAT OTHERS WERE TOLD THE SAME, nobody guesses at what it means, and no line of the game may.
//   THE DATES are the calendar's months (game/calendar.js). Years are counted only since the Peace, so those before it are called by what happened in them, as people do.
//   THE PAGE THAT IS GONE is a row of its own, `TORN`: a stub in the fold with the first letters of a few lines. Whose it was is not known here either, and the letters say nothing.
// `opening(i, k, plain)` is a picture of the two pages one sees, `k` its size and `plain` in clear letters for whoever cannot make out a hand; `face(k)` the last two alone, for the stand.
import { rng } from '../core/util.js';
import { BOOK, PAGES, binding, canvas, over, page } from './vellum.js';
import { hand, long, write } from './hand.js';

const { top: T, pw: PW, ph: PH, b: FOLD } = BOOK, IN = 92, OUT = 74;
export const TITLE = ['Inquiries', 'into the Old Stones'], UNDER = 'Set down after, by those who went';
/* who wrote: each hand with its own pen, ink and care */
const HANDS = {
  title: hand({ size: 62, nib: 11, turn: 0.72, slant: 0.02, wide: 0.86, gap: 0.14, join: false, shake: 0.14, ink: '#7a2614', dry: 0.22 }),
  monk: hand({ set: 'old', size: 30, nib: 7, turn: 0.35, slant: 0.02, join: false, shake: 0.35, ink: '#4a2e17', dry: 0.35 }),
  farm: hand({ size: 28, nib: 4.6, turn: 0.2, slant: -0.05, wide: 1.06, gap: 0.2, join: false, shake: 1.1, ink: '#3a2818', dry: 0.5 }),
  clerk: hand({ size: 29, nib: 5.4, turn: 0.72, slant: 0.1, wide: 0.88, join: false, shake: 0.25, ink: '#46301a', dry: 0.35 }),
  hall: hand({ size: 30, nib: 6.4, turn: 0.78, slant: 0.02, wide: 0.76, gap: 0.14, join: false, shake: 0.22, ink: '#2c1f18', dry: 0.25 }),
  firm: hand({ size: 29, nib: 5.6, turn: 0.55, slant: 0.16, wide: 0.92, join: false, shake: 0.3, ink: '#261a12', dry: 0.2 }),
  quill: hand({ size: 27, nib: 3.8, turn: 0.75, slant: 0.32, wide: 0.98, tall: 1.12, shake: 0.35, ink: '#4a2c14', dry: 0.35 }),
  round: hand({ size: 29, nib: 4.4, turn: 0.5, slant: 0.04, wide: 1.08, gap: 0.16, shake: 0.45, ink: '#33261c', dry: 0.3 }),
  boy: hand({ size: 31, nib: 4.2, turn: 0.15, slant: -0.08, wide: 1.1, gap: 0.24, join: false, shake: 1.5, ink: '#2a2230', dry: 0.55 }),
  small: hand({ size: 24, nib: 3.6, turn: 0.6, slant: 0.12, wide: 1.12, gap: 0.16, shake: 0.5, ink: '#2e2620', dry: 0.25 }),
  bold: hand({ size: 31, nib: 4.6, turn: 0.95, slant: 0.36, wide: 1.04, tall: 1.08, shake: 0.5, ink: '#1f2536', dry: 0.4 }),
  post: hand({ size: 30, nib: 5.2, turn: 0.1, slant: -0.02, wide: 1.08, gap: 0.2, join: false, shake: 0.85, ink: '#231f22', dry: 0.35 }),
  child: hand({ size: 54, nib: 5, turn: 0.2, slant: -0.05, wide: 0.94, gap: 0.46, join: false, shake: 2, ink: '#4a3420', dry: 0.5 }),
};
const TORN = 'torn';
const LEAVES = [
  { who: 'Ailbhe', when: 'the 2nd of Thaw, the year after the long snow', hand: 'monk', text: 'Two brothers were at law over a field, and the old stone was the only witness to where the ditch had run. I was sent to ask it, having no land and no brothers. I asked three times, with the pair of them standing by. It told me cold, and no more than that. They have agreed to share the ditch.' },
  { who: 'Osgyth', when: 'the 26th of Longnight, the year both bridges went', hand: 'farm', text: 'My husband walked up to the stone on our hill every evening and would never say what for. He died at Leaffall. I went up at his hour, and stood where the grass is worn, and put my hand where his would go. It told me cold. I waited until dark. I have kept the path cut.' },
  { who: 'Muirne', when: 'the 11th of Lambing, the year of the white calf', hand: 'clerk', text: 'Muirne is six. Her grandmother says a child hears better, so I took her to the ring fort and held her hand to the stone there. I heard nothing. She listened a good while, and said it had told her cold. I asked was there any more. She said no, and could she get down. The name below is her own work.', own: 'MUIRNE' },
  { who: 'Aldith', when: 'the 15th of Haysel, the dry summer', hand: 'firm', text: 'The guild paid me by the day to sit with the stone on the tall tower and write down whatever it did. For nine days it did nothing. On the tenth it rained, and I put out a hand to steady myself, and it told me cold. I stayed two days more in case it went on. I have charged for twelve.' },
  { who: 'Gautier, mason', when: 'the 4th of Shearing, the year of the new quay', hand: 'hall', text: 'We had the stone on rollers for the fountain, and my men would not lift it until somebody had asked its leave. So I asked. It told me cold. I gave the men this answer, and they talked it over, and took hold. It is laid face down, as the drawing shows. They let the water in on Seaday.' },
  TORN,
  { who: 'Ranulf', when: 'the 17th of Highsun, the year of the bad harvest', hand: 'quill', text: 'Stones do not speak. I have written two books that say so, and I went out to the milestone on the old road to begin a third. I was there an afternoon, sober, in good light, with a witness. It told me cold. The witness heard nothing and has signed to that. I have not begun the third book.' },
  { who: 'Wymond', when: 'the 8th of Sowing, the year of the great gale', hand: 'round', text: 'I rang the bells for forty years and have been deaf for nine. My daughter had read about the stones, and took me out to one in the cart. I put my hand on it to please her. It told me cold. Nobody had told me anything in nine years but by writing it on a slate. We went back the next day. It was only a stone.' },
  { who: 'Piers', when: 'the 21st of Haysel, the year the mill was built', hand: 'boy', text: 'We drew straws and I got the short one. The others stood back by the trees. I had to ask it who broke the mill window, which I knew, because it was me. It told me cold. I told them it would not say. My uncle keeps this book, and he says I have to put down what really happened, so I have.' },
  { who: 'Joan', when: 'the 12th of Wolfmonth, the winter before the war', hand: 'small', text: 'I never went to ask it anything. The snow caught me on the hill with thirty ewes, and I got us in behind the stone and put my back to it until morning. Some time in the night it told me cold. I said I knew that. I listened after, there being nothing else to do, but it had finished. I lost two.' },
  { who: 'Orla', when: 'the 20th of Thaw, with the war on', hand: 'bold', text: 'It is where I said, on top of the church, and the sea has had the rest. I swam over and sat an hour. It told me cold. I asked it to go on, and it was thinking about it when the tide turned. There is a flat rock across from it that wants only a tent. I am home for the good kettle, and I shan’t be long.' },
  { who: 'Hodge', when: 'the 3rd of Highsun, the 18th year of the Peace', hand: 'post', text: 'I brought the post to this door and was asked had I ever touched an old stone. I had. I had been leaning on one all that morning, at the ring fort, with my bread on top of it. It told me cold. I said, pardon? But that was all of it. I was told to wipe my feet before I wrote this, and I have.' },
];
/* what is on each side of each opening: null is the inside of the board, 'title' the title, '' a page nobody has written on. A page that is gone takes no side */
const PAIRS = [[null, 'title']], GONE = {}; {
  let side = 0; for (const l of LEAVES) { if (l === TORN) { if (!side) throw new Error('the torn page lies between two that face each other'); GONE[PAIRS.length - 1] = true; continue; } if (!side) PAIRS.push([l, '']); else PAIRS[PAIRS.length - 1][1] = l; side = 1 - side; }
}
export const OPENINGS = PAIRS.length, LAST = OPENINGS - 1;
/* the opening at which one sees that a page is gone */
export const TORN_AT = +Object.keys(GONE)[0];

const inWords = (l) => (l === null || l === '' ? '' : l === 'title' ? TITLE.join(' ') + '. ' + UNDER + '.' : `${l.who}, ${l.when}. ${l.text}`);
/* what is on a pair of pages, for one who is read to */
export const said = (i) => [inWords(PAIRS[i][0]), GONE[i] ? '(A page has been torn out.)' : '', inWords(PAIRS[i][1])].filter(Boolean).join(' ');
/* and the whole of it as text, for a page that cannot draw it */
export const told = () => LEAVES.map((l) => (l === TORN ? '—' : `${l.who}, ${l.when}\n${l.text}`)).join('\n\n');

const FACE = '"EB Garamond", Georgia, serif', PLAIN = { font: `36px ${FACE}`, who: `46px ${FACE}`, when: `italic 29px ${FACE}`, title: `78px ${FACE}`, under: `italic 34px ${FACE}`, ink: '#24170c' };
function wrap(text, wide, measure) { const out = []; let l = ''; for (const w of text.split(' ')) { const t = l ? l + ' ' + w : w; if (l && measure(t) > wide) { out.push(l); l = w; } else l = t; } out.push(l); return out; }

/* a person's page: their name, when, and what they put. `x` is the page's left, `at` how far in the writing begins */
function passage(c, l, x, at, R, plain) {
  const wide = PW - at - OUT;
  if (plain) {
    c.fillStyle = PLAIN.ink; c.font = PLAIN.who; c.fillText(l.who, x + at, T + 128); c.font = PLAIN.when; wrap(cap(l.when), wide, (t) => c.measureText(t).width).forEach((t, i) => c.fillText(t, x + at, T + 176 + i * 34));
    c.font = PLAIN.font; const rows = wrap(l.text, wide, (t) => c.measureText(t).width); rows.forEach((t, i) => c.fillText(t, x + at, T + 262 + i * 54)); if (l.own) write(c, l.own, x + at + 120, T + 262 + rows.length * 54 + 110, HANDS.child, R); return;
  }
  /* whoever writes runs out of page like anybody else: a passage too long for its hand is written a little smaller */
  let H = HANDS[l.hand], rows, lead; const N = { ...H, size: H.size * 1.3, nib: H.nib * 1.15 }, W = { ...H, size: H.size * 0.68, nib: H.nib * 0.72 }, dates = wrap(cap(l.when), wide, (t) => long(t, W)), top = 250 + dates.length * 36, room = PH - top - (l.own ? 220 : 90); H = { ...H, size: H.size * 0.86, nib: H.nib * 0.88 };
  for (;;) { rows = wrap(l.text, wide * 0.98, (t) => long(t, H)); lead = Math.min(60, H.size * 2.35); if (rows.length * lead <= room || H.size < 18) break; H = { ...H, size: H.size - 1 }; }
  const lean = (R() - 0.5) * 0.014; c.save(); c.translate(x + at, T); c.rotate(lean);
  write(c, l.who, 0, 122, N, R); dates.forEach((t, i) => write(c, t, 2, 184 + i * 44, W, R));
  rows.forEach((t, i) => write(c, t, (R() - 0.5) * 7 * H.shake, top + i * lead + (R() - 0.5) * 5 * H.shake, H, R));
  if (l.own) write(c, l.own, 96, top + rows.length * lead + 84, HANDS.child, R);
  c.restore();
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);
function title(c, x, R, plain) {
  const mid = x + PW / 2 + 10;
  if (plain) { c.save(); c.textAlign = 'center'; c.fillStyle = HANDS.title.ink; c.font = PLAIN.title; TITLE.forEach((t, i) => c.fillText(t, mid, T + 380 + i * 92)); c.fillStyle = PLAIN.ink; c.font = PLAIN.under; c.fillText(UNDER, mid, T + 610); c.restore(); return; }
  const H = HANDS.title, fit = Math.min(1, 590 / long(TITLE[1], H)); TITLE.forEach((t, i) => { const q = { ...H, size: H.size * (i ? fit : 1.3), nib: H.nib * (i ? fit : 1.2) }; write(c, t, mid - long(t, q) / 2, T + 350 + i * 142, q, R); });
  const U = { ...HANDS.hall, size: 25, nib: 5 }; write(c, UNDER, mid - long(UNDER, U) / 2, T + 610, U, R);
}

/* one page, or the inside of the board */
function leaf(c, i, side, plain) {
  const x = PAGES[side], l = PAIRS[i][side], sg = side ? 1 : -1, R = rng('inquiries:' + i + ':' + side), old = l === null ? 1 : Math.max(0.05, 1 - i / LAST * 0.72 - (l === '' ? 0.2 : 0));
  page(c, x, sg, R, old); c.save(); c.beginPath(); c.rect(x, T, PW, PH); c.clip();
  if (l === null) for (let k = 0; k < 9; k++) { /* the worm has been in the board */ c.fillStyle = 'rgba(40,24,10,.75)'; c.beginPath(); c.arc(x + 80 + R() * (PW - 160), T + 60 + R() * (PH - 120), 1.6 + R() * 1.8, 0, 7); c.fill(); }
  else {
    /* what is on the back of it, coming through */
    const back = side ? (i < LAST && !GONE[i] ? PAIRS[i + 1][0] : null) : PAIRS[i - 1][1];
    if (!plain && back && back.who) { const [g, q] = canvas(0.3); /* (drawn small and laid large: that is its blur) */ passage(q, back, 0, IN, rng('ghost:' + back.who), false); c.save(); c.translate(x + PW, 0); c.scale(-1, 1); c.globalAlpha = 0.06; c.drawImage(g, 0, 0, BOOK.w, BOOK.h); c.restore(); }
    const ink = rng('page:' + i + ':' + side); if (l === 'title') title(c, x, ink, plain); else if (l) passage(c, l, x, side && GONE[i] ? 146 : side ? IN + 12 : IN - 18, ink, plain);
  }
  c.restore(); over(c, x, sg, old); if (side && GONE[i]) stub(c);
}
/* THE PAGE THAT IS GONE: what is left of it stands in the fold, over the page after it. It was taken hold of low down and pulled up and away; the pen of whoever wrote it began its lines close in */
function stub(c) {
  const R = rng('inquiries:torn'), N = 150, edge = []; let j = 0; for (let i = 0; i <= N; i++) { const t = i / N; j = j * 0.72 + (R() - 0.5) * 9; edge.push([FOLD + 108 - 26 * Math.sin(t * 2.7) + 13 * Math.sin(t * 11 + 1) + 7 * Math.sin(t * 27) + j + (t > 0.9 ? (t - 0.9) * 190 : 0), T + 5 + t * (PH - 9)]); }
  const path = (d = 0) => { c.beginPath(); c.moveTo(FOLD, T + 5); edge.forEach(([x, y]) => c.lineTo(x + d, y)); c.lineTo(FOLD, T + PH - 4); c.closePath(); };
  /* the dark it throws on the page behind */
  c.save(); c.beginPath(); c.rect(FOLD, T, PW, PH); c.clip(); for (const [d, a] of [[17, 0.07], [12, 0.09], [8, 0.13], [4, 0.2]]) { path(d); c.fillStyle = `rgba(40,22,8,${a})`; c.fill(); } c.restore();
  c.save(); path(); c.clip(); const g = c.createLinearGradient(FOLD, 0, FOLD + 125, 0); for (const [k, v] of [[0, 'rgb(98,74,46)'], [0.22, 'rgb(170,144,102)'], [0.5, 'rgb(226,210,170)'], [0.8, 'rgb(236,222,188)'], [1, 'rgb(214,195,152)']]) g.addColorStop(k, v); c.fillStyle = g; c.fillRect(FOLD, T, 170, PH);
  for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(92,62,30,${0.05 + R() * 0.14})`; c.fillRect(FOLD + R() * 130, T + R() * PH, 1 + R() * 2, 1 + R() * 2); }
  /* the first of each line, as far as the tear */
  const H = hand({ size: 30, nib: 5, turn: 0.62, slant: 0.08, wide: 0.95, join: false, shake: 0.4, ink: '#3b2412', dry: 0.3 }); ['wh', 'and', 'th', 'as', 'of', 'the', 'w', 'an', 'to', 'I h'].forEach((t, i) => write(c, t, FOLD + 50 + (R() - 0.5) * 5, T + 268 + i * 62, H, R)); c.restore();
  /* the torn edge: skin parts in two, and the inside of it is white and has a nap */
  c.save(); c.lineJoin = c.lineCap = 'round'; for (const [d, w, col] of [[-2.5, 6, 'rgba(255,250,234,.8)'], [0, 1.3, 'rgba(96,64,32,.7)']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); edge.forEach(([x, y], i) => (i ? c.lineTo(x + d, y) : c.moveTo(x + d, y))); c.stroke(); }
  for (let i = 0; i < 260; i++) { const [x, y] = edge[(R() * N) | 0]; c.strokeStyle = `rgba(${R() < 0.7 ? '255,251,236' : '130,96,54'},${0.3 + R() * 0.4})`; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x - 3, y + R() * 6); c.lineTo(x + 2 + R() * 6, y + (R() - 0.5) * 8); c.stroke(); } c.restore();
}

export function opening(i, k = 1, plain = false) { const [cv, c] = canvas(k), u = i / LAST; binding(c, rng('register:board'), u * 0.42, 1 - u * 0.4); leaf(c, i, 0, plain); leaf(c, i, 1, plain); return cv; }
/* the two pages it lies open at, without the boards */
export function face(k = 0.5) { const [cv, c] = canvas(k, PW * 2, PH); c.translate(-BOOK.a, -T); leaf(c, LAST, 0, false); leaf(c, LAST, 1, false); return cv; }
