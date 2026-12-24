// The page "Modify potions" (Sessions 3458 and 3461; game/brew.js): what your flask's drinks do besides heal. A narrow
// leaf of parchment at the right of the screen, so that you stand in view beside it. A row for each effect, with what
// it does and what brewing it uses beside how many the pack holds; over them how many effects your flask takes and
// when it takes another; under them what a drink now does, whole, in numbers. Up and down move, Enter (A on a pad) or
// a click puts the effect on the drinks you carry or takes it off, there and then; Esc (B) puts the page down.
import { G, say } from '../game/ctx.js';
import { ITEMS, count, skill, S } from '../game/state.js';
import { BREWS, ORDER, lacks, toggle, held, slots, nextSlot, healK, HEAL, drinkLine } from '../game/brew.js';

export function potionsLeaf(h) {
  const add = (p, ...kids) => { for (const k of kids) if (k) p.appendChild(k); return p; };
  const el = h('div', 'pn-view pn-potions'), page = h('div', 'pn-page pn-potpage'), list = h('div', 'pn-potlist'), room = h('p', 'pn-potroom'), holds = h('p', 'pn-potholds'), tell = h('p', 'pn-tell pn-pottell'), foot = h('p', 'pn-foot');
  const ids = ORDER; let at = 0;
  add(el, add(page, h('div', 'pn-h', 'Modify potions'), h('div', 'pn-meta', 'What every drink of your flask does besides heal'), h('div', 'pn-rule'), room, list, h('div', 'pn-rule'), holds, tell, foot));
  function pick(i) {
    at = i; const why = toggle(ids[i]);
    tell.textContent = why || ''; tell.classList.toggle('is-why', !!why); if (why) say('deny');
    draw();
  }
  function draw() {
    const has = held(), n = slots(), nx = nextSlot(), lv = S.c.skills.alchemy ? skill('alchemy') : 0, p = G.player;
    room.textContent = 'Your flask takes ' + (n === 1 ? 'one effect' : n + ' effects') + ' (' + has.length + ' in it).' + (nx ? ' ' + ['', 'A second', 'A third', 'A fourth'][nx[1] - 1] + ' at Alchemy ' + nx[0] + '; yours is ' + lv + '.' : '');
    list.textContent = '';
    ids.forEach((id, i) => {
      const b = BREWS[id], on = has.includes(id), short = on ? [] : lacks(id), r = h('div', 'pn-potrow' + (i === at ? ' is-sel' : '') + (on ? ' is-on' : '') + (short.length ? ' is-short' : '')); r.dataset.id = id;
      const needs = h('div', 'pn-potneeds'); add(needs, h('span', null, 'Uses ')); b.needs.forEach(([k, q], j) => add(needs, h('span', !on && count(k) < q ? 'is-lack' : null, (j ? ', ' : '') + q + ' ' + ITEMS[k].name + ' (have ' + count(k) + ')')));
      add(list, add(r, add(h('div', 'pn-potname'), h('span', 'pn-mk', on ? '❦' : ''), h('b', null, b.name), on ? h('em', null, 'in the flask') : null), h('div', 'pn-potdoes', b.does), needs));
      r.addEventListener('click', () => pick(i));
    });
    holds.textContent = 'A drink now: ' + drinkLine(has, p) + '.' + (p ? ' ' + p.flasks + ' of ' + p.flaskMax + ' drinks.' : '');
    foot.textContent = 'A change is made to the drinks you carry at once. Every rest fills the flask this way, and uses the same again. Alchemy ' + lv + ': a drink heals ' + Math.round((healK() - 1) * 100) + '% more (' + Math.round(HEAL * 100) + '% at 100). It rises as you brew, drink what you brewed, and pick herbs.';
  }
  return {
    el, draw,
    show() { at = Math.max(0, ids.findIndex((id) => held().includes(id))); tell.textContent = ''; tell.classList.remove('is-why'); draw(); },
    key(e) {
      if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { at = Math.min(ids.length - 1, Math.max(0, at + (e.code === 'ArrowDown' ? 1 : -1))); say('ui_tick'); draw(); return true; }
      if ((e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && !e.repeat) { pick(at); return true; }
      return false;
    },
    get state() { return { at: ids[at], held: held(), slots: slots(), tell: tell.textContent }; },
  };
}
