// The register: every character and every save of theirs (backlog 3.8; Session 3598; Michael's B on DECISION #199: "your
// characters down the left, the chosen one's saves on the right, newest first, each dated in the calendar's words, its
// place, level and gold, with a small picture of where you stood, shown on its row and large beside the list").
//
// One page for loading and for saving. In play, the one you are playing has a first row, *Make a new save*, and a save of
// theirs can be saved over. The arrows walk three columns (characters, saves, what can be done), Enter takes what is lit,
// Delete asks to delete it; the mouse does the same by pointing. What cannot be taken back is asked twice: the first press
// arms it and says what will happen, and anything else disarms it. It reads the rows through game/save.js and changes them
// through it alone; the pictures come when they come (game/picture.js), and a save without one is shown without.
import { G, say } from '../game/ctx.js';
import { Save, WHO, MADE } from '../game/save.js';
import { Picture } from '../game/picture.js';
import { dayLine, dayShort, hourLine, yearLine, dateOf } from '../game/calendar.js';
import { whereIs } from '../game/journal.js';
import { REGIONS, regionOf } from '../world/regions.js';
import { mapOf } from '../world/mapmarks.js';

/* what a save is, in a word or two */
const KIND = { auto: 'saved by itself', back: 'where you last left off', made: 'your save' };
/* where a save would stand you, in words: a room by its name, or the nearest place of its region that has one */
export function placeOf(e) {
  const region = regionOf(e.zone); if (e.zone === 'crypt') return 'In the Crypt of First Light';
  if (!REGIONS[e.zone]) { const r = mapOf(region).rooms; return (r && r[e.zone] && r[e.zone][2]) || (e.zone === 'gate' ? 'Within the North Door' : 'Under a roof'); }
  return whereIs(region, e.x, e.z) || (REGIONS[region].name || '');
}
/* how long ago, by the player's own clock */
export function ago(at, now = Date.now()) {
  if (!at) return 'before today'; const m = Math.floor((now - at) / 60000); if (m < 1) return 'just now'; if (m < 60) return m + ' min ago';
  const hr = Math.floor(m / 60); if (hr < 24) return hr + (hr === 1 ? ' hour ago' : ' hours ago'); const d = Math.floor(hr / 24); return d === 1 ? 'yesterday' : d + ' days ago';
}
/* two presses this close together are one careless one, in milliseconds */
const TWICE = 350;

/* `calls`: { back(), load(took), title() } */
export function registerLeaf(h, calls) {
  const add = (p, ...kids) => { for (const k of kids) if (k) p.appendChild(k); return p; };
  const el = add(h('div', 'pn-view pn-sheet pn-register'), h('div', 'pn-paper'));
  const sub = h('span', 'pn-rgsub'), left = h('div', 'pn-list pn-scroll pn-rgwho'), mid = h('div', 'pn-list pn-scroll pn-rgsaves'), midh = h('div', 'pn-h2'), lefth = h('div', 'pn-h2', 'Characters');
  const pic = h('div', 'pn-rgpic'), when = h('div', 'pn-rgwhen'), facts = h('div', 'pn-rgfacts'), acts = h('div', 'pn-rgacts'), tell = h('p', 'pn-rgtell'), foot = h('p', 'pn-foot pn-rgfoot'), out = h('button', 'pn-btn', 'Back');
  out.type = 'button'; out.addEventListener('click', () => calls.back());
  add(el, add(h('div', 'pn-head'), add(h('span'), h('span', 'pn-h', 'Your Saves'), sub), out), h('div', 'pn-rule'),
    add(h('div', 'pn-rgcols'), add(h('div', 'pn-rgcol'), lefth, left), add(h('div', 'pn-rgcol'), midh, mid), add(h('div', 'pn-rgcol'), pic, when, facts, acts, tell)), foot);

  /* the register as it was last read; the character and the row chosen (0 is the new save, where there is one); the column
     and the button lit; and what is armed: { id, t } */
  let book = [], who = null, row = 0, col = 1, act = 0, armed = null, said = '', buttons = [], mode = 'load', turnN = 0;
  const playing = () => G.started && !Save.cannot(), person = () => book.find((q) => q.who === who) || null;
  const canMake = () => { const p = person(); return !!p && p.live && playing(); };
  const rowsOf = () => { const p = person(); return p ? [...(canMake() ? [null] : []), ...p.saves] : []; };
  const chosen = () => rowsOf()[row] || null;
  const quiet = () => { armed = null; said = ''; };
  function read() { book = Save.register(); /* one just begun has nothing saved yet, and is here all the same */ if (playing() && !book.some((q) => q.live)) { if (Save.write()) book = Save.register(); } }

  function thumb(box, e, big) {
    box.textContent = ''; box.classList.toggle('is-none', !e); if (!e) return; const n = turnN;
    add(box, h('span', 'pn-rgnopic', e.state === 'ok' ? (big ? 'No picture of this one' : '') : '✕'));
    Picture.of(e.key, e).then((src) => { if (!src || (big && n !== turnN) || !box.isConnected) return; const i = h('img'); i.alt = ''; i.draggable = false; i.src = src; i.onerror = () => i.remove(); add(box, i); });
  }
  /* what can be done with the row that is chosen */
  function doable() {
    const e = chosen(), p = person(), o = []; if (!p) return o;
    if (!e && canMake()) o.push({ id: 'make', label: 'Save here', go: make });
    if (e && e.state === 'ok') o.push({ id: 'load', label: 'Load', go: load, warn: G.started ? 'Load this one? Where you are now is kept too. Press again.' : '' });
    if (e && canMake() && e.kind === 'made') o.push({ id: 'over', label: 'Save over it', go: () => make(e.ref.slot), warn: 'Save over this one? It will be gone. Press again.' });
    if (e && !(p.live && G.started && e.kind === 'auto')) o.push({ id: 'drop', label: 'Delete this save', go: () => drop(e), warn: 'Delete this save for good? Press again.' });
    o.push({ id: 'dropWho', label: 'Delete ' + p.name, go: dropWho, warn: 'Delete ' + p.name + ' and ' + (p.saves.length === 1 ? 'their one save' : 'all ' + p.saves.length + ' of their saves') + ' for good?' + (p.live && G.started ? ' You are playing them: the game goes back to the title.' : '') + ' Press again.' });
    return o;
  }
  function press(id) {
    const a = doable().find((q) => q.id === id); if (!a) return; const now = performance.now();
    if (a.warn && !(armed && armed.id === id)) { armed = { id, t: now }; said = a.warn; act = buttons.indexOf(id); col = 2; say('ui_tick'); draw(); return; }
    if (a.warn && now - armed.t < TWICE) return;
    const anyway = !!(armed && armed.full); quiet(); a.go(anyway);
  }
  function make(slot) {
    const to = Save.make(typeof slot === 'string' ? slot : ''); if (!to) { said = Save.trouble; say('deny'); draw(); return; }
    read(); row = Math.max(0, rowsOf().findIndex((e) => e && e.ref.slot === to.slot)); col = 1; said = 'Saved.'; say('pen'); draw();
  }
  function load(anyway) {
    const e = chosen(), took = Save.keep(e.ref, anyway === true);
    if (!took) { said = Save.trouble; armed = { id: 'load', t: performance.now(), full: true }; say('deny'); draw(); return; }
    calls.load(took);
  }
  function drop(e) { if (!Save.drop(e.ref)) { said = 'It could not be deleted.'; say('deny'); draw(); return; } say('ui_close'); read(); if (!person()) who = book.length ? book[0].who : null; row = Math.min(row, Math.max(0, rowsOf().length - 1)); col = rowsOf().length ? 1 : 0; said = 'Deleted.'; draw(); }
  function dropWho() {
    const p = person(), mine = p.live && G.started; Save.dropWho(p.who); say('ui_close'); if (mine) { said = 'Deleted.'; draw(); calls.title(); return; }
    read(); who = book.length ? book[0].who : null; row = 0; col = 0; said = p.name + ' is deleted.'; draw(); if (!book.length && !G.started) calls.back();
  }
  function pick(w, r) { const same = w === who && r === row; who = w; row = r; act = 0; if (!same) quiet(); }

  function draw() {
    turnN++; const p = person(), rows = rowsOf(), e = chosen(), D = doable(), keep = [left.scrollTop, mid.scrollTop]; buttons = D.map((q) => q.id); act = Math.min(act, Math.max(0, D.length - 1));
    sub.textContent = playing() ? 'Save where you are, or go back to another day.' : 'Choose a day to go back to.';
    left.textContent = ''; mid.textContent = ''; acts.textContent = ''; facts.textContent = ''; when.textContent = '';
    lefth.textContent = 'Characters' + (book.length ? ' · ' + book.length + ' of ' + WHO : '');
    if (!book.length) add(left, h('p', 'pn-none', 'Nobody yet.'));
    for (const q of book) {
      const b = h('div', 'pn-rgman' + (q.who === who ? ' is-sel' : '') + (col === 0 && q.who === who ? ' is-lit' : '')), n = q.saves.length; b.dataset.id = 'w' + q.who;
      add(b, add(h('div', 'pn-rgname'), h('b', null, q.name), q.live && G.started ? h('em', null, 'playing') : null), h('div', 'pn-rgline', 'Level ' + q.level + (q.top.state === 'ok' ? ' · ' + dayShort(q.top.day) : '')), h('div', 'pn-rgfaint', n + (n === 1 ? ' save · ' : ' saves · ') + ago(q.at)));
      b.addEventListener('click', () => { pick(q.who, 0); if (canMake() && mode === 'load' && rowsOf().length > 1) row = 1; col = 0; say('ui_tick'); draw(); }); add(left, b);
    }
    const made = p ? p.saves.filter((q) => q.kind === 'made').length : 0; midh.textContent = p ? p.name + '’s saves' + (made ? ' · ' + made + ' of ' + MADE + ' yours' : '') : 'Saves';
    rows.forEach((q, i) => {
      const b = h('div', 'pn-rgrow' + (i === row ? ' is-sel' : '') + (col === 1 && i === row ? ' is-lit' : '') + (q && q.state !== 'ok' ? ' is-bad' : '') + (q ? '' : ' is-new')); b.dataset.id = 's' + i;
      if (!q) add(b, h('span', 'pn-rgplus', '✒'), add(h('div', 'pn-rgtext'), h('div', 'pn-rgday', 'Make a new save'), h('div', 'pn-rgline', 'where you stand now')));
      else {
        const t = h('div', 'pn-rgthumb'); thumb(t, q); const bad = q.state !== 'ok';
        add(b, t, add(h('div', 'pn-rgtext'), h('div', 'pn-rgday', bad ? 'Cannot be read' : dayLine(q.day)), h('div', 'pn-rgline', bad ? q.why : placeOf(q) + ', ' + hourLine(q.hour)), bad ? null : h('div', 'pn-rgfaint', 'Level ' + q.level + ' · ' + q.gold + ' gold · ' + KIND[q.kind])), h('span', 'pn-rgago', ago(q.at)));
      }
      b.addEventListener('click', () => { pick(who, i); col = 1; say('ui_tick'); draw(); });
      b.addEventListener('dblclick', () => { pick(who, i); press(chosen() ? 'load' : 'make'); }); add(mid, b);
    });
    if (e) {
      thumb(pic, e, true); const bad = e.state !== 'ok';
      add(when, h('div', 'pn-rgbig', bad ? 'This save cannot be read' : dayLine(e.day)), h('div', 'pn-rgline', bad ? e.why + ' It is kept until you delete it.' : 'in ' + yearLine(dateOf(e.day).year)));
      if (!bad) for (const [k, v] of [['Place', placeOf(e)], ['Hour', hourLine(e.hour)], ['Level', e.level], ['Gold', e.gold], ...(e.ship ? [['Ship', e.ship]] : []), ['Kept as', KIND[e.kind]]]) add(facts, add(h('div', 'pn-dv'), h('span', null, k), h('span', 'pn-num', String(v))));
    } else { thumb(pic, null, true); if (rows.length) { add(when, h('div', 'pn-rgbig', 'A new save'), h('div', 'pn-rgline', 'You may keep ' + MADE + ' of your own for each character. The game keeps its own beside them.')); } else add(when, h('div', 'pn-rgline', 'No saves here yet. New Game on the title begins one.')); }
    D.forEach((a, i) => { const b = h('button', 'pn-btn' + (i === 0 && (a.id === 'load' || a.id === 'make') ? ' pn-hot' : '') + (a.id.startsWith('drop') ? ' pn-rgdrop' : '') + (col === 2 && i === act ? ' is-lit' : '') + (armed && armed.id === a.id ? ' is-armed' : ''), armed && armed.id === a.id ? 'Press again' : a.label); b.type = 'button'; b.dataset.act = a.id; b.addEventListener('click', () => press(a.id)); add(acts, b); });
    tell.textContent = said; tell.classList.toggle('is-armed', !!armed);
    foot.textContent = G.Input && G.Input.pad ? 'The cross moves · A chooses · B goes back' : '↑ ↓ choose · ← → change column · Enter ' + (e || !rows.length ? 'loads' : 'saves') + ' · Delete deletes · Esc goes back';
    left.scrollTop = keep[0]; mid.scrollTop = keep[1]; for (const box of [left, mid]) { const s = box.querySelector('.is-sel'); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'nearest' }); }
  }
  /* a picture has come in: it is put where it belongs, with the page as it is */
  G.on('picture', () => { if (el.isConnected && !el.hidden) { read(); draw(); } });

  const step = (d) => {
    quiet(); if (col === 0) { const i = book.findIndex((q) => q.who === who), to = Math.min(book.length - 1, Math.max(0, i + d)); if (book[to]) { pick(book[to].who, 0); if (canMake() && rowsOf().length > 1 && mode === 'load') row = 1; } }
    else if (col === 1) { row = Math.min(Math.max(0, rowsOf().length - 1), Math.max(0, row + d)); act = 0; } else act = Math.min(buttons.length - 1, Math.max(0, act + d));
    say('ui_tick'); draw();
  };
  return {
    el, draw() { read(); draw(); }, words() { draw(); },
    /* `as`: 'save' opens with the new save lit, 'load' with the newest */
    show(as) {
      mode = as === 'save' ? 'save' : 'load'; quiet(); if (G.started) Picture.hold(); read();
      const mine = book.find((q) => q.live && G.started), top = Save.newest(); who = mine ? mine.who : top ? top.ref.who : book.length ? book[0].who : null; col = 1; act = 0;
      row = mode === 'load' && canMake() && rowsOf().length > 1 ? 1 : 0; draw(); left.scrollTop = mid.scrollTop = 0;
    },
    left() { Picture.release(); quiet(); },
    key(e) {
      if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { step(e.code === 'ArrowDown' ? 1 : -1); return true; }
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { const to = Math.min(2, Math.max(0, col + (e.code === 'ArrowRight' ? 1 : -1))); if (to !== col) { quiet(); col = to; say('ui_tick'); draw(); } return true; }
      if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !e.repeat) { if (!book.length) return true; if (col === 0) { col = 1; quiet(); say('ui_tick'); draw(); } else if (col === 1) { const first = buttons[0]; if (first === 'load' || first === 'make') press(first); else { col = 2; draw(); } } else press(buttons[act]); return true; }
      if ((e.code === 'Delete' || e.code === 'Backspace') && !e.repeat) { press(col === 0 ? 'dropWho' : buttons.includes('drop') ? 'drop' : ''); return true; }
      return false;
    },
    /* for a check */
    get state() { const p = person(), e = chosen(); return { who, name: p && p.name, row, rows: rowsOf().map((q) => (q ? q.kind + ':' + q.state : 'new')), col, armed: armed && armed.id, said, can: buttons.slice(), at: e && placeOf(e), pics: el.querySelectorAll('.pn-rgsaves img').length, big: !!pic.querySelector('img') }; },
    press,
  };
}
