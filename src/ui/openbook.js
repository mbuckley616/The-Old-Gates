// A written thing, open before you (Session 3922). `G.Panels.open('book', it)` lays out `it.text` in the reading leaf, as it always did; where `it` has `pages`
// it opens here instead, as the book it is:
//   it.pages = { count(plain), draw(i, k, plain), said(i, plain), at, seen }     how many openings; one drawn, k its size; its words for one who is read to; which it opens at; and, if
//                                                                    it is there, told each opening as its right page comes to be looked at
// The mouse turns a page by clicking on it, ← and → turn it, Enter (A on a pad) changes the hand for plain letters and back, and that choice is kept
// (`plain` in the settings). On a screen taller than it is wide one page is shown at a time. The file comes after the start (game/late-all.js): until it is here the words
// open in the reading leaf, which is why `text` is never left out.
import { G, say } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { ITEMS } from '../game/state.js';
import '../game/act-one-things.js';
import { BOOK } from '../story/vellum.js';
import { booked } from '../story/written.js';

const TURN = 420;
G.writtenLeaf = (h, { goBack, settings, keep }) => {
  const el = h('div', 'pn-view pn-written'), wrap = h('div', 'pn-wbook'), roll = h('div', 'pn-wroll'), over = h('div', 'pn-wleaf'), foot = h('div', 'pn-wfoot'), hint = h('span', 'pn-whint'), b = (cls, text, fn) => { const q = h('button', cls, text); q.type = 'button'; q.addEventListener('click', fn); return q; };
  const back = b('pn-wturn', '‹', () => turn(-1)), on = b('pn-wturn', '›', () => turn(1)), clear = b('pn-btn', '', () => letters()), shut = b('pn-btn', 'Close', goBack);
  back.setAttribute('aria-label', 'Turn back'); on.setAttribute('aria-label', 'Turn on'); wrap.setAttribute('role', 'img'); roll.append(over); wrap.append(roll); foot.append(back, clear, hint, shut, on); el.append(wrap, foot);
  let it = null, P = null, i = 0, half = 0, timer = 0, base = null, drawn = new Map();
  const solo = () => innerWidth < innerHeight * 0.95, size = () => { const w = (solo() ? 2 : 1) * wrap.clientWidth || 900; return Math.min(1.7, Math.max(0.6, Math.ceil(w * Math.min(2, devicePixelRatio || 1) / BOOK.w * 10) / 10)); };
  const get = (n) => { const k = size(), key = n + ':' + k + ':' + settings.plain; let c = drawn.get(key); if (!c) { if (drawn.size > 5) drawn.clear(); drawn.set(key, c = P.draw(n, k, settings.plain)); } return c; };
  const part = (cv, side) => { const q = h('canvas'); q.width = cv.width / 2; q.height = cv.height; const c = q.getContext('2d'), k = cv.width / BOOK.w; /* the page alone: the board does not turn with it */ c.beginPath(); c.rect((side ? 0 : BOOK.a) * k, BOOK.top * k, BOOK.pw * k, BOOK.ph * k); c.clip(); c.drawImage(cv, side ? -cv.width / 2 : 0, 0); return q; };
  const lay = (cv) => { if (base) base.remove(); base = h('canvas'); base.width = cv.width; base.height = cv.height; base.getContext('2d').drawImage(cv, 0, 0); roll.insertBefore(base, over); };
  const first = () => i === 0 && (!solo() || !half), last = () => i === P.count(settings.plain) - 1 && (!solo() || half);
  function rest() { clearTimeout(timer); timer = 0; over.textContent = ''; over.className = 'pn-wleaf'; lay(get(i)); }
  function told() { const one = solo(); roll.classList.toggle('is-right', one && !!half); el.classList.toggle('is-solo', one); back.disabled = first(); on.disabled = last(); wrap.setAttribute('aria-label', (it.name || '') + '. ' + P.said(i, settings.plain)); clear.textContent = settings.plain ? 'As it is written' : 'Plain letters'; words(); if (P.seen && (!one || half)) P.seen(i); }
  function words() { if (!P) return; const many = P.count(settings.plain) > 1 || solo(); hint.textContent = (many ? '← → ' + (Input.pad ? 'turns' : 'turn') + ' the page · ' : '') + (Input.pad ? 'A' : 'Enter') + (settings.plain ? ': as it is written' : ': plain letters') + ' · ' + (Input.pad ? 'B' : 'Esc') + ' closes'; }
  function turn(d) {
    if (!P || (d < 0 ? first() : last())) return; say('ui_page');
    if (solo() && (d < 0 ? half : !half)) { half = d < 0 ? 0 : 1; told(); return; }
    if (timer) rest(); const was = get(i); i += d; half = d < 0 ? 1 : 0; const now = get(i);
    if (solo()) { rest(); told(); return; }
    /* the leaf that goes over: what was on this side of it, what is on that, and under it on the one side what it was hiding, on the other what it is about to hide */
    const a = d > 0 ? [part(was, 1), part(now, 0)] : [part(now, 1), part(was, 0)]; over.textContent = ''; over.append(...a); over.className = 'pn-wleaf ' + (d > 0 ? 'is-on' : 'is-back');
    const m = h('canvas'); m.width = was.width; m.height = was.height; const c = m.getContext('2d'), w = m.width / 2; c.drawImage(d > 0 ? was : now, 0, 0, w, m.height, 0, 0, w, m.height); c.drawImage(d > 0 ? now : was, w, 0, w, m.height, w, 0, w, m.height); lay(m);
    timer = setTimeout(rest, TURN); told();
  }
  function letters() { settings.plain = !settings.plain; keep(); say('ui_tick'); i = Math.min(i, P.count(settings.plain) - 1); rest(); told(); face(); }
  /* the plain letters are a face, which may not have come when they are first asked for */
  function face() { if (settings.plain && document.fonts && !document.fonts.check('34px "EB Garamond"')) document.fonts.load('34px "EB Garamond"').then(() => { if (settings.plain && !el.hidden) { drawn.clear(); rest(); } }).catch(() => null); }
  wrap.addEventListener('click', (e) => { const r = wrap.getBoundingClientRect(); turn(e.clientX < r.left + r.width / 2 ? -1 : 1); });
  let sized = 0; addEventListener('resize', () => { clearTimeout(sized); sized = setTimeout(() => { if (P && !el.hidden) { rest(); told(); } }, 120); });
  return {
    el, words, get state() { return { i, half, plain: !!settings.plain, count: P ? P.count(settings.plain) : 0, name: it && it.name, turning: !!timer }; },
    show(q) { it = q; P = q.pages; drawn.clear(); i = Math.min(P.at || 0, P.count(settings.plain) - 1); half = 0; rest(); told(); face(); },
    key(e) { if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { if (!e.repeat) turn(e.code === 'ArrowLeft' ? -1 : 1); return true; } if (e.code === 'Enter' || e.code === 'NumpadEnter') { if (!e.repeat) letters(); return true; } return false; },
  };
};

/* the books a player may carry, each in the hand of who wrote it: the words are the thing's own */
for (const [id, kind] of [['book_stones', 'herd'], ['book_oswin', 'record'], ['of_binding_stones', 'draft']]) { let made = null; Object.defineProperty(ITEMS[id], 'pages', { configurable: true, get: () => made || (made = booked(ITEMS[id].text, kind, ITEMS[id].name)) }); }
