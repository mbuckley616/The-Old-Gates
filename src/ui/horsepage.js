// The page at a stall in Hearthwick's stable (Session 3578; world/wickstable.js): the horse you stopped at beside the
// other two for sale, five numbers each as a bar and a plain word, the price, your gold, and Buy or Leave. A leaf at the
// right of the screen as the flask's page is, so that the stall stays in view beside it. Left and right (or a click)
// turn to another of the three; Enter buys the one that is marked; Esc leaves. Nothing is spoken and nobody sells.
import { G, say } from '../game/ctx.js';
import { S } from '../game/state.js';
import { HORSES, PRICE, SALE } from '../game/horses.js';

const IDS = Object.keys(SALE);
/* what each number is called, and the word for each horse's: by its place among the three, or the number itself */
const RANK = (words) => (k, f) => words[IDS.map((i) => HORSES[i][f]).sort((a, b) => a - b).indexOf(HORSES[k][f])];
const ROWS = [
  ['speed', 'Top speed', RANK(['lowest', 'good', 'highest'])], ['accel', 'Getting to speed', RANK(['slow', 'steady', 'quick'])],
  ['stamina', 'Gallops for', (k) => HORSES[k].stamina + ' seconds'], ['agility', 'Turning', RANK(['wide', 'fair', 'tight'])], ['jump', 'Jumps', (k) => String(HORSES[k].jump).replace('.', '·') + ' m high'],
];
/* a bar's length: a share of the best of the three, so that the longest in a row is the best at it. Speeds that differ
   by a third would look alike from nothing: a bar begins at half the least */
const bar = (k, f) => { const v = IDS.map((i) => HORSES[i][f]), lo = Math.min(...v) / 2, hi = Math.max(...v); return Math.round((HORSES[k][f] - lo) / (hi - lo) * 100); };

export function horseLeaf(h, close) {
  const add = (p, ...kids) => { for (const k of kids) if (k) p.appendChild(k); return p; };
  const el = h('div', 'pn-view pn-horse'), page = h('div', 'pn-page pn-horsepage'), grid = h('div', 'pn-horsegrid'), purse = h('p', 'pn-horsegold'), tell = h('p', 'pn-tell pn-horsetell'), foot = h('p', 'pn-foot');
  const go = h('button', 'pn-btn pn-horsebuy'), out = h('button', 'pn-btn'), acts = h('div', 'pn-potacts');
  go.type = out.type = 'button'; let at = IDS[0], buy = null;
  add(el, add(page, h('div', 'pn-h', 'A horse of your own'), h('div', 'pn-meta', 'One of these three, saddled, and yours for good'), h('div', 'pn-rule'), grid, h('div', 'pn-rule'), purse, tell, add(acts, out, go), foot));
  const can = () => !S.c.horse && S.c.gold >= PRICE;
  function draw() {
    const pad = G.Input && G.Input.pad; grid.textContent = ''; add(grid, h('span'));
    for (const k of IDS) { const b = h('button', 'pn-horsename' + (k === at ? ' is-sel' : ''), HORSES[k].name); b.type = 'button'; b.dataset.horse = k; b.addEventListener('click', () => turn(k)); add(grid, b); }
    for (const [f, name, word] of ROWS) {
      add(grid, h('span', 'pn-horserow', name));
      for (const k of IDS) { const c = h('div', 'pn-horsecell' + (k === at ? ' is-sel' : '')), i = h('i'), u = h('u'); i.style.width = bar(k, f) + '%'; c.addEventListener('click', () => turn(k)); add(grid, add(c, add(u, i), h('span', null, word(k, f)))); }
    }
    purse.textContent = ''; add(purse, h('span', null, 'Price: ' + PRICE + ' gold, whichever you choose'), h('span', can() ? null : 'is-lack', 'You have ' + S.c.gold));
    if (S.c.horse) { tell.textContent = 'You have a horse already.'; tell.classList.add('is-why'); } else if (!can()) { tell.textContent = 'You need ' + (PRICE - S.c.gold) + ' more gold.'; tell.classList.add('is-why'); } else { tell.textContent = 'The other two are not for sale once you have bought one.'; tell.classList.remove('is-why'); }
    go.textContent = 'Buy the ' + HORSES[at].name + (pad ? ' (A)' : ' (Enter)'); go.classList.toggle('is-off', !can()); go.classList.toggle('pn-hot', can());
    out.textContent = 'Leave' + (pad ? ' (B)' : ' (Esc)'); out.classList.toggle('pn-hot', !can());
    foot.textContent = 'It waits where you leave it, and the map shows where. Hold ' + (pad ? 'X' : 'E') + ' with nothing in reach to whistle, and it comes to you.';
  }
  function turn(k) { if (k === at) return; at = k; say('ui_tick'); draw(); }
  function deal() { if (!can() || !buy) { say('deny'); draw(); return; } const k = at, f = buy; buy = null; close(); f(k); }
  go.addEventListener('click', deal); out.addEventListener('click', () => close());
  return {
    el, draw, words: draw,
    show(arg) { at = arg && HORSES[arg.key] ? arg.key : IDS[0]; buy = (arg && arg.buy) || null; draw(); },
    key(e) {
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { const i = IDS.indexOf(at) + (e.code === 'ArrowRight' ? 1 : -1); if (IDS[i]) turn(IDS[i]); return true; }
      if ((e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && !e.repeat) { deal(); return true; }
      return false;
    },
    get state() { return { at, can: can(), tell: tell.textContent, price: PRICE }; },
  };
}
