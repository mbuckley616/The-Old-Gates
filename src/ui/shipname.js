// The page a ship is named on (Session 3931; docs/story/the-ship.md): one line to write on, as the name of who lies here is written, up to twenty letters.
// What is kept is `cleanName`'s (game/one-tag.js): letters, spaces, a hyphen, an apostrophe. Whatever else is typed is gone from the line as it is typed, and
// nothing of it is ever read as markup. Opened with { done(name) }; shut with Esc nothing is changed.
import { say } from '../game/ctx.js';
import { Panels } from './panels.js';
import { cleanName, shipName, MOST } from '../game/one-tag.js';

const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }, enter = (e) => e.code === 'Enter' || e.code === 'NumpadEnter';
Panels.leaf('shipname', () => {
  const el = h('div', 'pn-view pn-title pn-make'), box = h('div', 'pn-tbox'), row = h('div', 'pn-newname'), field = h('input', 'pn-field'), foot = h('nav', 'pn-mfoot'), tell = h('p', 'pn-mhelp', 'Letters, spaces, a hyphen or an apostrophe. Twenty at the most.');
  const go = h('button', 'pn-link pn-begin', 'Paint it'), out = h('button', 'pn-link', 'Not yet'); go.type = out.type = 'button';
  field.type = 'text'; field.maxLength = MOST; field.spellcheck = false; field.autocomplete = 'off'; field.setAttribute('aria-label', 'Her name'); field.style.width = '14em';
  let done = null, lit = 0;
  const light = () => { go.classList.toggle('is-on', lit === 0); out.classList.toggle('is-on', lit === 1); }, name = () => cleanName(field.value);
  const take = () => { const n = name(), f = done; if (!n) { say('deny'); field.focus(); return; } done = null; Panels.close(); if (f) f(n); }, leave = () => { done = null; Panels.close(); };
  /* the line keeps what may be kept, with the mark where it was: a space at the end is let stand while the next word is on its way */
  field.addEventListener('input', () => { const v = field.value, at = field.selectionStart, end = / $/.test(v) && cleanName(v) ? ' ' : '', k = (cleanName(v) + end).slice(0, MOST); if (k !== v && !/[-'’]$/.test(v)) { field.value = k; const p = Math.max(0, Math.min(k.length, at - (v.length - k.length))); field.setSelectionRange(p, p); } });
  field.addEventListener('keydown', (e) => { if (enter(e)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) take(); } else if (e.code === 'ArrowDown') { e.preventDefault(); field.blur(); lit = 0; light(); say('ui_tick'); } });
  go.addEventListener('click', take); out.addEventListener('click', leave);
  row.append(h('span', null, 'What is she called?'), field); foot.append(go, out); box.append(h('h1', null, 'Her Name'), row, tell, foot); el.append(box);
  return { el, show(a) { done = (a && a.done) || null; field.value = shipName(); lit = 0; light(); setTimeout(() => { field.focus(); field.select(); }, 30); },
    key(e) { if (enter(e)) { if (!e.repeat) (lit ? leave : take)(); return true; } if (/^Arrow/.test(e.code)) { if (e.code === 'ArrowUp') field.focus(); else { lit = e.code === 'ArrowLeft' ? 0 : e.code === 'ArrowRight' ? 1 : lit; light(); } return true; } return false; },
    get state() { return { value: field.value, name: name() }; }, type(t) { field.value = t; field.dispatchEvent(new Event('input')); }, take };
});
