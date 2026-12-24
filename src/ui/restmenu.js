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
let root = null, box = null, title = null, sub = null, lines = null, list = null, foot = null, badge = null, model = null, lit = 0, shown = false, cb = {};
const usable = () => (model ? model.rows.map((r, i) => (r.off ? -1 : i)).filter((i) => i >= 0) : []);
function light(i, quiet) { if (i === lit) return; lit = i; for (const b of list.children) b.classList.toggle('is-on', +b.dataset.i === lit); if (!quiet) say('ui_tick', null, 0.4); }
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
    title = el('div', 'rm-title', box); sub = el('div', 'rm-sub', box); el('div', 'rm-rule', box); lines = el('div', 'rm-lines', box); list = el('div', 'rm-list', box); foot = el('div', 'rm-foot', box);
    addEventListener('keydown', onKey, true);
    root.addEventListener('contextmenu', (e) => e.preventDefault());
  },
  /* `keep`: the same page drawn again (a number on it changed), so the light stays where it is */
  show(m, keep) {
    if (!root) return; const was = keep && model && model.rows[lit] ? model.rows[lit].id : null; model = m;
    title.textContent = m.title || ''; sub.textContent = m.sub || '';
    lines.textContent = ''; for (const t of m.lines || []) el('div', 'rm-line', lines, t);
    list.textContent = '';
    m.rows.forEach((r, i) => {
      const b = el('button', 'rm-row' + (r.off ? ' is-off' : '') + (r.turn ? ' turns' : ''), list); b.type = 'button'; b.dataset.i = i; b.dataset.id = r.id;
      if (r.turn) { const l = el('i', 'rm-arrow', b, '◂'); l.addEventListener('click', (e) => { e.stopPropagation(); light(i, true); RestMenu.turn(-1); }); }
      el('span', 'rm-label', b, r.label);
      if (r.turn) { const a = el('i', 'rm-arrow', b, '▸'); a.addEventListener('click', (e) => { e.stopPropagation(); light(i, true); RestMenu.turn(1); }); }
      if (r.note) el('small', 'rm-note', b, r.note);
      b.addEventListener('mouseenter', () => { if (!r.off) light(i); });
      b.addEventListener('click', () => { if (!r.off) { light(i, true); RestMenu.take(); } b.blur(); });
    });
    const ok = usable(), at = was ? m.rows.findIndex((r) => r.id === was && !r.off) : -1; lit = -1; light(at >= 0 ? at : ok.length ? ok[0] : -1, true);
    const pad = G.Input && G.Input.pad;
    foot.textContent = pad ? (m.hint === 'hour' ? '◂ ▸ the hour · ' : '') + 'A take · B back' : (m.hint === 'hour' ? '← → the hour · ' : '') + '↑ ↓ choose · Enter take · Esc back · or click';
    if (!shown) { shown = true; root.classList.add('on'); }
  },
  hide() { if (!root || !shown) return; shown = false; root.classList.remove('on'); },
  step(d) { const ok = usable(); if (!shown || !ok.length) return; const at = ok.indexOf(lit); light(ok[((at < 0 ? (d > 0 ? -1 : 0) : at) + d + ok.length) % ok.length]); },
  turn(d) { const r = shown && model && model.rows[lit]; if (r && r.turn) { say('ui_tick', null, 0.4); r.turn(d); } },
  take() { const r = shown && model && model.rows[lit]; if (r && !r.off && r.act) { say('ui_tick', null, 0.6); r.act(); } },
  /* what a rest left you, on the HUD: nothing, or `{ k }` of RESTED */
  badge(r) {
    const k = r && RESTED[r.k] ? r.k : '';
    if (!badge) { const v = G.hud && G.hud.root && G.hud.root.querySelector('.vitals'); if (!v) return; badge = el('div', 'rested', v); badge.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11.6 10.9A5.6 5.6 0 0 1 6.2 2.1 6.3 6.3 0 1 0 13.9 9.6a5.6 5.6 0 0 1-2.3 1.3z"/></svg><span></span>'; badge._k = null; }
    if (badge._k === k) return; badge._k = k; badge.className = 'rested' + (k ? ' on ' + k : ''); badge.lastChild.textContent = k ? RESTED[k].name : '';
  },
};
