// The page "Modify potions" (Sessions 3458, 3461 and 3470; game/brew.js): what your flask's drinks do besides heal. A
// narrow leaf of parchment at the right of the screen, so that you stand in view beside it. A row for each effect, with
// what it does and what brewing it uses beside how many the pack holds; over them how many effects your flask takes and
// when it takes another; under them what a drink would do with what is ticked, what confirming would use, and Confirm.
//
// Choosing has a plain end (his note of 24 Dec 2026: "There's no clear way to lock in your choices"). Enter or a click
// ticks an effect or unticks it, up to what the flask takes, and uses nothing. Confirm (its button, C, or Enter on it:
// it is the last row, so a pad reaches it) brews what is ticked: the drinks you carry change there and then, the
// ingredients are used once, and the page says what the flask now gives. Esc (B) leaves the flask as it was.
import { G, say } from '../game/ctx.js';
import { ITEMS, count, skill, S } from '../game/state.js';
import { BREWS, ORDER, brewNow, cannotBrew, costLine, held, slots, nextSlot, healK, HEAL, drinkLine } from '../game/brew.js';

export function potionsLeaf(h, close) {
  const add = (p, ...kids) => { for (const k of kids) if (k) p.appendChild(k); return p; };
  const el = h('div', 'pn-view pn-potions'), page = h('div', 'pn-page pn-potpage'), list = h('div', 'pn-potlist'), room = h('p', 'pn-potroom'), holds = h('p', 'pn-potholds'), uses = h('p', 'pn-potuses'), tell = h('p', 'pn-tell pn-pottell'), foot = h('p', 'pn-foot');
  const go = h('button', 'pn-btn pn-potgo', 'Confirm (C)'), out = h('button', 'pn-btn pn-potout', 'Back (Esc)'), acts = h('div', 'pn-potacts');
  go.type = out.type = 'button';
  const ids = ORDER, CONFIRM = ids.length; let at = 0, ticks = [], done = '';
  add(el, add(page, h('div', 'pn-h', 'Modify potions'), h('div', 'pn-meta', 'What every drink of your flask does besides heal'), h('div', 'pn-rule'), room, list, h('div', 'pn-rule'), holds, uses, add(acts, out, go), tell, foot));
  const same = () => ticks.join() === held().join();
  const why = () => (same() ? 'Nothing to change: this is what your flask holds.' : cannotBrew(ticks));
  const refuse = (w) => { tell.textContent = w; tell.classList.add('is-why'); say('deny'); };
  function tick(i) {
    at = i; const id = ids[i]; done = ''; tell.textContent = ''; tell.classList.remove('is-why');
    if (ticks.includes(id)) ticks = ticks.filter((q) => q !== id);
    else if (ticks.length >= slots()) { const nx = nextSlot(); refuse(slots() === 1 ? 'Your flask takes one effect: untick the other first. A second at Alchemy 50.' : 'Your flask takes ' + slots() + ' effects.' + (nx ? ' Another at Alchemy ' + nx[0] + '.' : '')); }
    else ticks = ids.filter((q) => q === id || ticks.includes(q));
    say('ui_tick'); draw();
  }
  function confirm() {
    const w = why() || brewNow(ticks);   /* (the cursor stays where it was: C leaves it on the row, Enter on Confirm leaves it there) */
    if (w) { done = ''; refuse(w); draw(); return false; }
    ticks = held().slice(); tell.textContent = ''; tell.classList.remove('is-why');
    done = 'Done. Your flask now gives: ' + drinkLine(held(), G.player) + '.'; say('levelup'); draw(); return true;
  }
  go.addEventListener('click', confirm);
  /* the way out by a click (his note of 24 Dec 2026: "There's no way to click on screen once you've confirmed to exit";
     Session 3472): Back while something is ticked and not brewed, which it drops; Done otherwise. Both are Esc */
  out.addEventListener('click', () => { if (close) close(); });
  function draw() {
    const has = held(), n = slots(), nx = nextSlot(), lv = S.c.skills.alchemy ? skill('alchemy') : 0, p = G.player, w = why(), cost = costLine(ticks);
    room.textContent = 'Your flask takes ' + (n === 1 ? 'one effect' : n + ' effects') + '.' + (nx ? ' ' + ['', 'A second', 'A third', 'A fourth'][nx[1] - 1] + ' at Alchemy ' + nx[0] + '; yours is ' + lv + '.' : '');
    list.textContent = '';
    ids.forEach((id, i) => {
      const b = BREWS[id], on = ticks.includes(id), inIt = has.includes(id), r = h('div', 'pn-potrow' + (i === at ? ' is-sel' : '') + (on ? ' is-on' : '')); r.dataset.id = id;
      const needs = h('div', 'pn-potneeds'); add(needs, h('span', null, 'Uses ')); b.needs.forEach(([k, q], j) => add(needs, h('span', on && !inIt && count(k) < q ? 'is-lack' : null, (j ? ', ' : '') + q + ' ' + ITEMS[k].name + ' (have ' + count(k) + ')')));
      add(list, add(r, add(h('div', 'pn-potname'), h('span', 'pn-box', on ? '☑' : '☐'), h('b', null, b.name), inIt ? h('em', null, 'in the flask now') : null), h('div', 'pn-potdoes', b.does), needs));
      r.addEventListener('click', () => tick(i));
    });
    holds.textContent = (same() ? 'A drink now: ' + drinkLine(has, p) : 'A drink would then: ' + drinkLine(ticks, p)) + '.' + (p ? ' ' + p.flasks + ' of ' + p.flaskMax + ' drinks.' : '');
    if (done) holds.textContent = done + (p ? ' ' + p.flasks + ' of ' + p.flaskMax + ' drinks.' : '');
    holds.classList.toggle('is-done', !!done);
    uses.textContent = same() ? '' : cost ? 'Confirming uses ' + cost + '.' : 'Confirming uses nothing.';
    go.classList.toggle('is-off', !!w); go.classList.toggle('pn-hot', !w); go.classList.toggle('is-sel', at === CONFIRM); go.title = w || '';
    const pad = !!(G.Input && G.Input.pad); go.textContent = pad ? 'Confirm' : 'Confirm (C)';
    out.textContent = (same() ? 'Done' : 'Back') + ' (' + (G.Input && G.Input.pad ? 'B' : 'Esc') + ')'; out.classList.toggle('pn-hot', same()); out.title = same() ? 'Close this page' : 'Close this page and leave the flask as it was';
    if (w && !tell.textContent && !done && !same()) { tell.textContent = w; tell.classList.add('is-why'); }
    foot.textContent = (pad ? 'A ticks, or confirms on Confirm · B closes' : 'Enter or a click ticks · C confirms · Esc closes') + '; unconfirmed ticks are dropped. Each later rest refills it the same way and uses the same again. Alchemy ' + lv + ' (rises as you brew, drink and pick herbs): a drink heals ' + Math.round((healK() - 1) * 100) + '% more, ' + Math.round(HEAL * 100) + '% at 100.';
  }
  return {
    el, draw, words: draw,
    show() { ticks = held().slice(); done = ''; at = Math.max(0, ids.findIndex((id) => ticks.includes(id))); tell.textContent = ''; tell.classList.remove('is-why'); draw(); },
    key(e) {
      if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { at = Math.min(CONFIRM, Math.max(0, at + (e.code === 'ArrowDown' ? 1 : -1))); say('ui_tick'); draw(); return true; }
      if (e.code === 'KeyC' && !e.repeat) { confirm(); return true; }
      if ((e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && !e.repeat) { if (at === CONFIRM) confirm(); else tick(at); return true; }
      return false;
    },
    get state() { return { out: out.textContent, at: at === CONFIRM ? 'confirm' : ids[at], ticks: ticks.slice(), held: held(), slots: slots(), tell: tell.textContent, done, can: !why() }; },
  };
}
