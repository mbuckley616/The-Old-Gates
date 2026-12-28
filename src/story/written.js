// The day-books, the herd-book and whatever else somebody wrote (Session 3922), as pages in the hand that wrote them: the words are each thing's own
// `text`, not a letter of them changed, and what is here is only the pen, the page and where a line breaks.
// Over the first page is the book's own name (`name`), as the old reading leaf had it, or nobody is told what they have opened (Session 3939); a KIND with `title` has it in its text.
// `booked(text, kind, name)` answers what ui/openbook.js opens: { count(plain), draw(i, k, plain), said(i, plain) }. A KIND is a row of `KINDS`: the hand, whether
// it is paper or skin, how old, whether it is ruled, and how its first paragraph and its first letter are written.
import { rng } from '../core/util.js';
import { BOOK, PAGES, binding, canvas, over, page, rule } from './vellum.js';
import { hand, long, write } from './hand.js';

const { top: T, pw: PW, ph: PH } = BOOK, IN = 74, OUT = 62, ROOM = PW - IN - OUT, FOOT = 74;
export const KINDS = {
  /* a shepherd's: a heavy fist that does not write often, on what paper there was */
  herd: { hand: hand({ size: 19, nib: 3.3, turn: 0.25, slant: -0.03, wide: 1.0, gap: 0.16, join: false, shake: 1.0, ink: '#38281a', dry: 0.5 }), step: 53, paper: true, old: 0.75, first: 1.18, board: [92, 70, 46] },
  /* a clerk's of eleven years: small, formal, and every line on its rule */
  record: { hand: hand({ size: 17, nib: 3.5, turn: 0.72, slant: 0.05, wide: 0.92, gap: 0.14, join: false, shake: 0.16, ink: '#2c1d14', dry: 0.25 }), step: 52, old: 0.35, ruled: true, capital: '#7a1f10', board: [48, 38, 34] },
  /* a scholar's own copy: fast, leaning, and not meant for anybody else's eyes */
  draft: { hand: hand({ size: 17.5, nib: 2.9, turn: 0.8, slant: 0.32, wide: 0.92, tall: 1.12, shake: 0.4, ink: '#2a2430', dry: 0.35 }), step: 50, paper: true, old: 0.2, title: true, board: [38, 44, 52] },
};
const CLEAR = { size: 27, font: '34px "EB Garamond", Georgia, serif', head: '40px "EB Garamond", Georgia, serif', ink: '#24170c', step: 45 };
let ruler = null; const wideOf = (s, font) => { ruler = ruler || document.createElement('canvas').getContext('2d'); ruler.font = font; return ruler.measureText(s).width; };

/* the lines, page by page: [text, x, y, the paragraph's number, whether it is the paragraph's first] */
function laid(text, K, plain, name) {
  const paras = String(text).split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean), step = plain ? CLEAR.step : K.step, pages = [[]]; let y = 104, cap = 0;
  const size = (p) => (p < 0 ? 1.3 : K.title && !p ? 1.3 : K.first && !p ? K.first : 1), w = (s, p) => (plain ? wideOf(s, p < 0 || K.title && !p ? CLEAR.head : CLEAR.font) : long(s, { ...K.hand, size: K.hand.size * size(p) }));
  const next = (n) => { y += n; if (y > PH - FOOT) { pages.push([]); y = 104; } };
  if (name && !K.title) { pages[0].push([name, Math.max(0, (ROOM - w(name, -1)) / 2), y - 8, -1, true]); y += step * 1.5; }
  paras.forEach((para, p) => {
    const mid = K.title && !p, sign = /^—/.test(para); let at = '', first = true; cap = K.capital && !p && !plain ? 96 : 0; let under = cap ? 2 : 0;
    const put = (last) => { if (!at) return; const full = w(at, p), lead = under > 0 ? cap : first && p && !sign ? 34 : 0; pages[pages.length - 1].push([at, mid ? (ROOM - full) / 2 : sign ? ROOM - full - 10 : lead, y, p, first, last]); first = false; under--; at = ''; next(step * (size(p) > 1.2 && !mid && !plain ? 1.16 : 1)); };
    for (const word of para.split(/\s+/)) { const t = at ? at + ' ' + word : word, lead = under > 0 ? cap : first && p && !sign ? 34 : 0; if (at && w(t, p) > ROOM - lead - 8) { put(false); at = word; } else at = t; }
    put(true); if (p < paras.length - 1 && y > 104) next(step * (mid ? 0.7 : 0.42));
  });
  if (!pages[pages.length - 1].length) pages.pop(); return pages;
}
export function booked(text, kind, name = '') {
  const K = KINDS[kind], kept = {}, pages = (plain) => kept[plain ? 1 : 0] || (kept[plain ? 1 : 0] = laid(text, K, plain, name)), count = (plain) => Math.max(1, Math.ceil(pages(plain).length / 2));
  const seed = 'written:' + kind;
  return {
    count, said: (i, plain) => pages(plain).slice(i * 2, i * 2 + 2).flat().map((l) => l[0]).join(' '),
    draw(i, k = 1, plain = false) {
      const [cv, c] = canvas(k), P = pages(plain), n = count(plain); binding(c, rng(seed), n > 1 ? 0.3 + 0.4 * i / (n - 1) : 0.5, n > 1 ? 0.7 - 0.4 * i / (n - 1) : 0.4, K.board);
      for (const side of [0, 1]) {
        const x = PAGES[side], L = P[i * 2 + side] || [], R = rng(seed + ':' + i + ':' + side), x0 = x + (side ? IN : OUT); page(c, x, side ? 1 : -1, R, K.old, K.paper);
        c.save(); c.beginPath(); c.rect(x, T, PW, PH); c.clip();
        if (K.ruled && !plain) for (let y = 104; y < PH - FOOT + 4; y += K.step) rule(c, x0 - 12, x0 + ROOM + 12, T + y + 5, R, 0.17, 1);
        for (const [s, u, y, p, first] of L) {
          if (plain) { c.font = p < 0 || K.title && !p ? CLEAR.head : CLEAR.font; c.fillStyle = CLEAR.ink; c.fillText(s, x0 + u, T + y); continue; }
          const r = rng(seed + ':' + p + ':' + y + ':' + s), big = p < 0 || K.title && !p ? 1.3 : K.first && !p ? K.first : 1, H = { ...K.hand, size: K.hand.size * big, ...(p < 0 && K.capital ? { ink: K.capital } : null) }; let t = s, dx = 0;
          if (K.capital && !p && first) { write(c, s[0], x0 + 4, T + y + K.step - 2, { ...K.hand, size: 50, nib: 9, ink: K.capital, dry: 0.1 }, r); t = s.slice(1); dx = -8; }
          c.save(); c.translate(x0 + u + dx, T + y); c.rotate((r() - 0.5) * 0.004 * K.hand.shake * 3); write(c, t, 0, 0, H, r); c.restore();
        }
        c.restore(); over(c, x, side ? 1 : -1, K.old);
      }
      return cv;
    },
  };
}
