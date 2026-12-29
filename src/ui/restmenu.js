// The leaf that stands beside one who rests (game/rest.js; Session 3459): a narrow piece of parchment on the left of
// the screen, never over the body, which the view puts on the right. It shows what it is handed and knows nothing of
// what a row does: { title, sub, lines: [..], rows: [{ id, label, note, off, act, turn }], hint }.
// The arrows (or W and S) move the light, Enter (or E, or Space) takes the lit row, left and right turn a row that
// turns (an hour), and Esc goes one step back; the mouse does the same by pointing; a pad's cross, A and B are read
// by game/rest.js, which calls `step`, `turn`, `take`. The game goes on under it: nothing here pauses anything.
// And the mark on the HUD of what a rest left you (`badge`): a small moon and its name, under the bars.
import { G, say } from '../game/ctx.js';
import { RESTED } from '../game/state.js';

const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; };
let root = null, box = null, title = null, sub = null, lines = null, list = null, pins = null, foot = null, badge = null, bowl = null, steam = null, model = null, lit = 0, shown = false, says = false, cb = {};
const usable = () => (model ? model.rows.map((r, i) => (r.off || r.head ? -1 : i)).filter((i) => i >= 0) : []);
/* every row's button, of the list and of what is pinned under it */
const buttons = () => [...list.children, ...pins.children];
function light(i, quiet) { if (i === lit) return; lit = i; for (const b of buttons()) { const on = +b.dataset.i === lit; b.classList.toggle('is-on', on); if (on && b.parentNode === list && list.scrollHeight > list.clientHeight + 1) { const t = b.offsetTop - list.offsetTop, hd = b.previousElementSibling && b.previousElementSibling.classList.contains('rm-head') ? b.previousElementSibling.offsetHeight : 0; if (t - hd < list.scrollTop) list.scrollTop = t - hd; else if (t + b.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = t + b.offsetHeight - list.clientHeight; } } if (!quiet) say('ui_tick', null, 0.4); }
/* a list with more below or above than is seen carries the mark the book's lists do (`folds`, ui/panels.js) */
function fold() { const top = list.scrollTop, on = list.classList.contains('long'); list.classList.toggle('is-below', on && list.scrollHeight - top - list.clientHeight > 3); list.classList.toggle('is-above', on && top > 3); }
function onKey(e) {
  if (!shown || G.panelOpen || G.paused || e.ctrlKey || e.metaKey || e.altKey) return;
  const c = e.code; let used = true;
  if (c === 'ArrowDown' || c === 'KeyS') RestMenu.step(1); else if (c === 'ArrowUp' || c === 'KeyW') RestMenu.step(-1);
  else if (c === 'ArrowLeft' || c === 'KeyA') RestMenu.turn(-1); else if (c === 'ArrowRight' || c === 'KeyD') RestMenu.turn(1);
  else if ((c === 'Enter' || c === 'NumpadEnter' || c === 'KeyE' || c === 'Space') && !e.repeat) RestMenu.take();
  else if ((c === 'Escape' || c === 'Backspace') && !e.repeat) { if (cb.back) cb.back(); }
  else used = false;
  if (used) { e.preventDefault(); e.stopPropagation(); }
}
export const RestMenu = {
  get shown() { return shown; }, get model() { return model; }, get lit() { return model && model.rows[lit] ? model.rows[lit].id : null; },
  init(parent, calls) {
    if (root) return; cb = calls || {};
    root = el('div', 'rm', parent || document.body); box = el('div', 'rm-leaf', root);
    title = el('div', 'rm-title', box); sub = el('div', 'rm-sub', box); el('div', 'rm-rule', box); lines = el('div', 'rm-lines', box); list = el('div', 'rm-list pn-list', box); list.addEventListener('scroll', fold); pins = el('div', 'rm-pins', box); foot = el('div', 'rm-foot', box);
    addEventListener('keydown', onKey, true);
    root.addEventListener('contextmenu', (e) => e.preventDefault());
  },
  /* `keep`: the same page drawn again (a number on it changed), so the light stays where it is */
  show(m, keep) {
    if (!root) return; const was = keep && model && model.rows[lit] ? model.rows[lit].id : null; model = m;
    title.textContent = m.title || ''; sub.textContent = m.sub || '';
    lines.textContent = ''; for (const t of m.lines || []) el('div', 'rm-line', lines, t);
    const top = keep ? list.scrollTop : 0; list.textContent = ''; pins.textContent = '';
    /* a `head` is a line over the rows after it and is never lit; a `pin` stays under the list, which scrolls when it is long (Session 3518) */
    m.rows.forEach((r, i) => {
      if (r.head) { el('div', 'rm-head', list, r.label); return; }
      const b = el('button', 'rm-row' + (r.off ? ' is-off' : '') + (r.turn ? ' turns' : ''), r.pin ? pins : list); b.type = 'button'; b.dataset.i = i; b.dataset.id = r.id;
      if (r.turn) { const l = el('i', 'rm-arrow', b, '◂'); l.addEventListener('click', (e) => { e.stopPropagation(); light(i, true); RestMenu.turn(-1); }); }
      el('span', 'rm-label', b, r.label);
      if (r.turn) { const a = el('i', 'rm-arrow', b, '▸'); a.addEventListener('click', (e) => { e.stopPropagation(); light(i, true); RestMenu.turn(1); }); }
      if (r.note) el('small', 'rm-note', b, r.note);
      b.addEventListener('mouseenter', () => { if (!r.off) light(i); });
      b.addEventListener('click', () => { if (!r.off) { light(i, true); RestMenu.take(); } b.blur(); });
    });
    list.classList.toggle('long', m.rows.length > 9); list.scrollTop = top;
    const ok = usable(), to = was || m.at, at = to ? m.rows.findIndex((r) => r.id === to && !r.off) : -1; lit = -1; light(at >= 0 ? at : ok.length ? ok[0] : -1, true);
    RestMenu.words();
    if (!shown) { shown = true; root.classList.add('on'); }
    fold();
  },
  /* the foot names the keys or a pad's buttons, whichever was used last: written again when that changes (game/rest.js asks) */
  words() {
    const m = model, pad = !!(G.Input && G.Input.pad); if (!m) return; says = pad;
    foot.textContent = pad ? (m.hint === 'hour' ? '◂ ▸ the hour · ' : '') + 'A take · B back' : (m.hint === 'hour' ? '← → the hour · ' : '') + '↑ ↓ choose · Enter take · Esc back · or click';
  },
  get says() { return says; },
  hide() { if (!root || !shown) return; shown = false; root.classList.remove('on'); },
  step(d) { const ok = usable(); if (!shown || !ok.length) return; const at = ok.indexOf(lit); light(ok[((at < 0 ? (d > 0 ? -1 : 0) : at) + d + ok.length) % ok.length]); },
  turn(d) { const r = shown && model && model.rows[lit]; if (r && r.turn) { say('ui_tick', null, 0.4); r.turn(d); } },
  take() { const r = shown && model && model.rows[lit]; if (r && !r.off && r.act) { say('ui_tick', null, 0.6); r.act(); } },
  /* what a rest left you, on the HUD: nothing, or `{ k }` of RESTED */
  /* and what a supper aboard leaves: a bowl, and the words, under it */
  fed(on) {
    if (!bowl) { const v = on && G.hud && G.hud.root && G.hud.root.querySelector('.vitals'); if (!v) return; bowl = el('div', 'rested fed', v); bowl.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 7.5h13a6.5 5.6 0 0 1-4 5.2V14h-5v-1.3a6.5 5.6 0 0 1-4-5.2zM5.2 6c-1-1.2.8-1.9 0-3.4M8.3 6c-1-1.2.8-1.9 0-3.4M11.4 6c-1-1.2.8-1.9 0-3.4" stroke="#f0dfa0" stroke-width=".9"/></svg><span>Well fed</span>'; }
    if (bowl._on !== on) { bowl._on = on; bowl.classList.toggle('on', !!on); if (on) bowl.lastChild.textContent = on; }
  },
  /* and a hot bath (Session 4089): a tub with its steam, and the hours of it that are left */
  warmed(h) {
    if (!steam) { const v = h && G.hud && G.hud.root && G.hud.root.querySelector('.vitals'); if (!v) return; steam = el('div', 'rested warmed', v); steam.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.2 8h13.6v1.2h-.9l-.7 4H12v1.3h-1.3v-1.3H5.3v1.3H4v-1.3H2.8l-.7-4h-.9z"/><path d="M5 6.4c-1.1-1.5.9-2.3 0-4.4M8 6.4c-1.1-1.5.9-2.3 0-4.4M11 6.4c-1.1-1.5.9-2.3 0-4.4" fill="none" stroke="#f0dfa0" stroke-width="1"/></svg><span></span>'; }
    if (steam._h !== h) { steam._h = h; steam.classList.toggle('on', h > 0); if (h > 0) steam.lastChild.textContent = 'Warmed through, ' + h + (h > 1 ? ' hours' : ' hour'); }
  },
  badge(r) {
    const k = r && RESTED[r.k] ? r.k : '';
    if (!badge) { const v = G.hud && G.hud.root && G.hud.root.querySelector('.vitals'); if (!v) return; badge = el('div', 'rested', v); badge.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11.6 10.9A5.6 5.6 0 0 1 6.2 2.1 6.3 6.3 0 1 0 13.9 9.6a5.6 5.6 0 0 1-2.3 1.3z"/></svg><span></span>'; badge._k = null; }
    if (badge._k === k) return; badge._k = k; badge.className = 'rested' + (k ? ' on ' + k : ''); badge.lastChild.textContent = k ? RESTED[k].name : '';
  },
};
