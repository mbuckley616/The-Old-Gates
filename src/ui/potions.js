// The page "Modify potions" (Session 3458; game/brew.js): what your flask's drinks do besides heal. A narrow leaf of
// parchment at the right of the screen, so that you stand in view beside it. Five rows: plain and the four effects, each
// with what a drink does and what one refill uses, beside how many of each the pack holds. Up and down move, Enter (A on
// a pad) or a click chooses, Esc (B) puts it down. Choosing changes only the choice: the flask is filled that way at
// the next rest, or at once when the page was opened from a rest that is under way (`resting`).
import { G, say } from '../game/ctx.js';
import { S, ITEMS, count } from '../game/state.js';
import { BREWS, lacks, setBrew, fillFlask, held } from '../game/brew.js';

export function potionsLeaf(h, close) {
  const add = (p, ...kids) => { for (const k of kids) if (k) p.appendChild(k); return p; };
  const el = h('div', 'pn-view pn-potions'), page = h('div', 'pn-page pn-potpage'), list = h('div', 'pn-potlist'), holds = h('p', 'pn-potholds'), foot = h('p', 'pn-foot');
  const ids = Object.keys(BREWS); let at = 0, resting = false;
  add(el, add(page, h('div', 'pn-h', 'Modify potions'), h('div', 'pn-meta', 'What every drink of your flask does besides heal'), h('div', 'pn-rule'), list, h('div', 'pn-rule'), holds, foot));
  function pick(i) {
    at = i; const id = ids[i];
    if (setBrew(id) && resting) fillFlask();
    else if (S.c.brew === id) say('ui_tick');
    draw();
  }
  function draw() {
    list.textContent = '';
    ids.forEach((id, i) => {
      const b = BREWS[id], on = S.c.brew === id, short = lacks(id), r = h('div', 'pn-potrow' + (i === at ? ' is-sel' : '') + (on ? ' is-on' : '') + (short.length ? ' is-short' : '')); r.dataset.id = id;
      const needs = h('div', 'pn-potneeds');
      if (!b.needs.length) needs.textContent = 'Needs nothing.';
      else { add(needs, h('span', null, 'A refill uses ')); b.needs.forEach(([k, n], j) => add(needs, h('span', count(k) < n ? 'is-lack' : null, (j ? ', ' : '') + n + ' ' + ITEMS[k].name + ' (you have ' + count(k) + ')'))); }
      add(list, add(r, add(h('div', 'pn-potname'), h('span', 'pn-mk', on ? '❦' : ''), h('b', null, b.name), on ? h('em', null, 'chosen') : null), h('div', 'pn-potdoes', b.does), needs));
      r.addEventListener('click', () => pick(i));
    });
    const p = G.player, hb = held(), cb = BREWS[S.c.brew] || BREWS.plain;
    holds.textContent = 'In the flask now: ' + (p ? p.flasks + ' of ' + p.flaskMax + ' drinks, ' : '') + hb.name + '.';
    foot.textContent = cb.id === hb.id ? 'Every rest fills it this way. Without what it needs, its drinks are plain.' : resting ? 'You lack what it needs: the drinks are plain until you carry it and rest.' : 'Rest, and the flask is filled this way. Without what it needs, its drinks are plain.';
  }
  return {
    el, draw,
    show(arg) { resting = !!(arg && arg.resting); at = Math.max(0, ids.indexOf(S.c.brew)); draw(); },
    key(e) {
      if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { at = Math.min(ids.length - 1, Math.max(0, at + (e.code === 'ArrowDown' ? 1 : -1))); say('ui_tick'); draw(); return true; }
      if ((e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && !e.repeat) { pick(at); return true; }
      return false;
    },
    get state() { return { at: ids[at], chosen: S.c.brew, held: S.c.brewed, resting }; },
  };
}
