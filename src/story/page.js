// A page of Varek's list, drawn (Session 3445). Michael, 23 Dec 2026, of the first talk with him: "when he 'turns the
// book to you', that should actually happen, and the player should be able to see what is written / what the page
// looks like."
//
// What his list is, is the canon's (docs/lore_canon.md) and the writers' drafts': thousands of names in one long narrow
// book, in his own hand, "neat and careful" at the top of a page and "barely legible" by its foot; the dead written in
// and, of everyone, only you struck out again. So a page here is ruled, inked by hand and worn, and what is on it is
// of two kinds. What is real: your own name (as often as you have died, each one struck through), and a number
// where a draft numbers a death. Everything else is a mark that reads as handwriting and is no word at all: nobody
// has written those names, and none is made up here. It is a draft, and whoever shows one says so.
//
// Two pictures, each a canvas: `spread` is the two open pages he turns to you (draft B), and `leaf` the one page he
// tears out and leaves (draft A), with the number of a death and the draft's own line under it. Drawn once for what
// they are asked to show; the same picture goes on the book in his hands (actors/varek.js, `book.face`) and before
// the player to be read.
import { rng } from '../core/util.js';

const PW = 592, PH = 1520;   /* a page, in the picture's own points: the book's 74 mm by 190 mm */
const INK = '#2b2018', FAINT = 'rgba(70,48,26,0.55)', RULE = 'rgba(90,62,34,0.3)';
export const HAND = '"IM Fell English", Georgia, serif';
/* the face a name is written in, asked for before the first page is drawn: a page drawn before it has come is drawn
   again when it has */
export const inked = () => (document.fonts && document.fonts.load ? Promise.all([document.fonts.load('italic 40px ' + HAND), document.fonts.load('40px ' + HAND)]).catch(() => null) : Promise.resolve());

/* old paper: a pale ground, darker to its edges, foxed, with the grain of a few long stains */
function paper(c, x, y, w, h, R, gutter) {
  const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#e2d5b0'); g.addColorStop(0.5, '#d9caa2'); g.addColorStop(1, '#cdbb8e');
  c.fillStyle = g; c.fillRect(x, y, w, h);
  for (let i = 0; i < 26; i++) { const sx = x + R() * w, sy = y + R() * h, r = 20 + R() * 110, s = c.createRadialGradient(sx, sy, 0, sx, sy, r); s.addColorStop(0, `rgba(${120 + R() * 40 | 0},${88 + R() * 30 | 0},48,${0.03 + R() * 0.06})`); s.addColorStop(1, 'rgba(120,88,48,0)'); c.fillStyle = s; c.fillRect(sx - r, sy - r, r * 2, r * 2); }
  for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(96,66,34,${0.05 + R() * 0.12})`; c.fillRect(x + R() * w, y + R() * h, 1 + R() * 2.2, 1 + R() * 2.2); }
  /* the edges, handled for years; and the fold it is sewn into */
  const e = c.createLinearGradient(x, 0, x + w, 0); e.addColorStop(0, `rgba(70,46,22,${gutter < 0 ? 0.42 : 0.2})`); e.addColorStop(0.09, 'rgba(70,46,22,0)'); e.addColorStop(0.91, 'rgba(70,46,22,0)'); e.addColorStop(1, `rgba(70,46,22,${gutter > 0 ? 0.42 : 0.2})`);
  c.fillStyle = e; c.fillRect(x, y, w, h);
  const t = c.createLinearGradient(0, y, 0, y + h); t.addColorStop(0, 'rgba(70,46,22,0.22)'); t.addColorStop(0.05, 'rgba(70,46,22,0)'); t.addColorStop(0.95, 'rgba(70,46,22,0)'); t.addColorStop(1, 'rgba(70,46,22,0.26)');
  c.fillStyle = t; c.fillRect(x, y, w, h);
}
/* a word that is no word: a run of joined strokes with the heights of handwriting, worse as `bad` grows. Answers with
   where it ended */
function scrawl(c, x, y, len, size, R, bad = 0) {
  c.beginPath(); c.moveTo(x, y);
  let px = x; const n = Math.max(2, Math.round(len / (size * 0.42)));
  for (let i = 0; i < n; i++) {
    const k = R(), up = k < 0.16 ? -size * 1.05 : k < 0.26 ? size * 0.5 : -size * (0.34 + R() * 0.2), w = size * (0.3 + R() * 0.26) * (1 + bad * 0.5);
    const jx = (R() - 0.5) * size * 0.25 * bad, jy = (R() - 0.5) * size * 0.5 * bad;
    c.quadraticCurveTo(px + w * 0.3 + jx, y + up + jy, px + w * 0.55, y + up * 0.45 + jy); c.quadraticCurveTo(px + w * 0.8, y + size * 0.1, px + w, y + (R() - 0.5) * size * 0.12 * (1 + bad * 3));
    px += w;
  }
  c.lineWidth = 1.5 + R() * 1.1 + bad * 0.6; c.strokeStyle = INK; c.globalAlpha = 0.62 + R() * 0.3; c.stroke(); c.globalAlpha = 1;
  return px;
}
/* a line struck through from a to b, by a hand that did not lift */
function struck(c, x0, x1, y, R) {
  c.beginPath(); c.moveTo(x0, y + (R() - 0.5) * 5);
  const n = 5; for (let i = 1; i <= n; i++) c.lineTo(x0 + (x1 - x0) * i / n, y + (R() - 0.5) * 5 - i * 0.8);
  c.lineWidth = 3.1; c.strokeStyle = INK; c.globalAlpha = 0.9; c.stroke(); c.globalAlpha = 1;
}
function ruled(c, x, y0, dy, rows, w) { c.strokeStyle = RULE; c.lineWidth = 1.2; for (let i = 0; i < rows; i++) { c.beginPath(); c.moveTo(x + 34, y0 + i * dy + 9); c.lineTo(x + w - 30, y0 + i * dy + 9); c.stroke(); } }

/* The two open pages, turned to you: the dead, row on row, and among them your name once for every time you have
   died, each struck out, a small figure in the margin by each (his count). Never died: your name is not there.
   `deaths` past what two pages hold shows the last of them, numbered as they are */
export function spread(name, deaths) {
  const cv = document.createElement('canvas'); cv.width = PW * 2; cv.height = PH; const c = cv.getContext('2d'), R = rng('varek:page:' + name + ':' + deaths);
  const rows = 19, y0 = 150, dy = (PH - 250) / (rows - 1), all = rows * 2;
  /* which rows are yours: spread through the two pages in the order he wrote them, none on the first two rows */
  const show = Math.min(deaths, 14), mine = new Map();
  for (let i = 0; i < show; i++) { let r = 2 + Math.floor((i + 0.5) / show * (all - 5) + (R() - 0.5) * 1.5); while (mine.has(r)) r++; mine.set(Math.min(r, all - 2), deaths - show + i + 1); }
  for (const side of [0, 1]) {
    const x = side * PW; paper(c, x, 0, PW, PH, R, side ? -1 : 1); ruled(c, x, y0, dy, rows, PW);
    for (let i = 0; i < rows; i++) {
      const row = side * rows + i, y = y0 + i * dy, bad = side ? i / (rows - 1) : i / (rows - 1) * 0.25, left = x + 58 + (R() - 0.5) * 10 * (1 + bad * 3), n = mine.get(row);
      if (n !== undefined) {
        const size = 46 - bad * 4; c.save(); c.translate(left + 4, y + (R() - 0.5) * 6 * bad); c.rotate((R() - 0.5) * 0.03 - 0.012);
        c.font = 'italic ' + size + 'px ' + HAND; c.fillStyle = INK; c.globalAlpha = 0.9; c.textBaseline = 'alphabetic';
        const w = c.measureText(name).width; const fit = Math.min(1, (PW - 150) / Math.max(w, 1)); if (fit < 1) { c.scale(fit, 1); }
        c.fillText(name, 0, 0); c.globalAlpha = 1; struck(c, -10, w + 14, -size * 0.27, R); c.restore();
        /* his count, small, in the margin */
        c.font = '25px ' + HAND; c.fillStyle = FAINT; c.textAlign = 'right'; c.fillText(String(n), x + 50, y + 2); c.textAlign = 'left';
      } else if (!(side && i > rows - 5)) {
        /* a name, and after it a shorter mark or two (who they were to him, or the day): none of it words */
        let px = scrawl(c, left, y, 90 + R() * 150, 30 - bad * 3, R, bad); if (R() < 0.8) px = scrawl(c, px + 24 + R() * 16, y, 60 + R() * 130, 30 - bad * 3, R, bad);
        if (R() < 0.3 && px < x + PW - 130) scrawl(c, px + 30, y, 40 + R() * 40, 22, R, bad);
      }
      /* ("He left space below it": the foot of the last page is empty) */
    }
  }
  /* the gutter */
  const g = c.createLinearGradient(PW - 46, 0, PW + 46, 0); g.addColorStop(0, 'rgba(40,24,10,0)'); g.addColorStop(0.5, 'rgba(40,24,10,0.5)'); g.addColorStop(1, 'rgba(40,24,10,0)'); c.fillStyle = g; c.fillRect(PW - 46, 0, 92, PH);
  return cv;
}

/* The page he tears out and leaves: the number of the death, and under it the line the draft gives for what you told
   him, in his hand (or the number alone where the draft has no line). Its head is the torn edge */
export function leaf(n, line) {
  const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const c = cv.getContext('2d'), R = rng('varek:leaf:' + n + ':' + line);
  /* torn across the head: the paper begins at an uneven edge, and nothing is drawn over it */
  c.save(); c.beginPath(); c.moveTo(0, PH); c.lineTo(0, 46 + R() * 20);
  for (let x = 0; x <= PW; x += 14) c.lineTo(x, 34 + R() * 30 + Math.sin(x * 0.021) * 12);
  c.lineTo(PW, PH); c.closePath(); c.clip();
  paper(c, 0, 0, PW, PH, R, 0);
  const rows = 19, y0 = 150, dy = (PH - 250) / (rows - 1); ruled(c, 0, y0, dy, rows, PW);
  /* the number, large, and its stop */
  c.fillStyle = INK; c.textBaseline = 'alphabetic'; c.save(); c.translate(64, y0 + dy * 2); c.rotate(-0.02); c.font = '124px ' + HAND; c.globalAlpha = 0.92; c.fillText(n + '.', 0, 0); c.restore();
  /* the line, a few words to a row as the narrow page takes them, each row sitting on a rule */
  const words = String(line || '').replace(/^\s*\d+\.\s*/, '').split(/\s+/).filter(Boolean); let row = 4, at = '';
  c.font = 'italic 66px ' + HAND; c.globalAlpha = 0.9;
  const put = () => { if (!at) return; c.save(); c.translate(66 + (R() - 0.5) * 8, y0 + dy * row + (R() - 0.5) * 4); c.rotate((R() - 0.5) * 0.02 - 0.012); c.fillText(at, 0, 0); c.restore(); row += 1.5; at = ''; };
  for (const w of words) { const next = at ? at + ' ' + w : w; if (c.measureText(next).width > PW - 120 && at) { put(); at = w; } else at = next; }
  put(); c.globalAlpha = 1; c.restore();
  return cv;
}
