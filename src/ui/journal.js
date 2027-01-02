// The journal's leaf of the bound book (backlog 3.7; Session 3594; Michael's C on *Journal and calendar* and his A on *The
// calendar's names*, docs/decisions.md). Four chapters on one spread: the diary by day, the quests, the people and places,
// and the calendar. What is in them is game/journal.js's and game/calendar.js's; this file only sets it on the page.
//
// The left page is always a list (or the month), the right what the lit row of it holds. The keys, which the pad's cross
// and A are too: up and down move the light; up from the first row goes to the chapters along the head, where left and
// right turn them; Enter goes over to the right page, where up and down turn it and Enter shows the thing on the map, and
// left comes back. 1 to 4 open a chapter from anywhere, / goes to the search. Anything not taken here is the book's:
// with the light in a list, left and right turn to the book's other leaves as they always have, and Esc closes it.
import { rentsDue } from '../game/lodging.js';
import { G, say } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { S } from '../game/state.js';
import { QUESTS, objective, stage } from '../game/quests.js';
import { MARKS } from '../world/layout.js';
import { index, finder, days, quests } from '../game/journal.js';
import { follow, followed, followable, isStory, STORY } from '../game/questmarks.js';   /* which errand is followed (Session 3977) */
/* a fifth, who sails with you, is ui/crewpage.js's (`G.crewpage`; Session 4055): it comes with what any game needs, and is in the book once there is a ship to sail */
import { DAYS, FEASTS, MARKETS, MONTHS, MONTH, WEEK, YEAR, SEASONS, START, dateOf, dayOf, dayLine, dateFull, yearLine, hourLine, ordinal, cap, untilMarket, untilFeast, marketOn } from '../game/calendar.js';

const CH = [['days', 'By day'], ['quests', 'By quest'], ['index', 'People & places'], ['calendar', 'Calendar'], ['crew', 'Your crew']];
const crewed = () => !!(G.crewpage && G.crewpage.has());
const inDays = (n) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + n + ' days');
const clock = (h) => (h % 12 === 0 ? 12 : h % 12) + (h < 12 ? ' in the morning' : ' in the evening');

export function journalSpread({ h, add, clear, btn, rule, paras, showOnMap }) {
  const el = h('section', 'pn-spread pn-journal'), L = h('div', 'pn-page pn-l'), R = h('div', 'pn-page pn-r');
  const strip = h('div', 'pn-jch'), find = h('input', 'pn-jfind'), list = h('div', 'pn-scroll pn-jlist2'), month = h('div', 'pn-jmonth'), foot = h('p', 'pn-foot pn-jfoot');
  const head = h('div', 'pn-jhead'), page = h('div', 'pn-scroll pn-diary');
  const tabs = CH.map(([k, t], i) => { const b = btn('pn-reg', t, () => turn(k, true)); b.title = String(i + 1); add(strip, b); return b; });
  find.type = 'text'; find.placeholder = 'Search the journal'; find.maxLength = 40; find.spellcheck = false;
  add(el, add(L, strip, rule(), find, list, month, foot), add(R, head, page));

  let ch = 'days', focus = 'list', rows = [], drawn = '', find_ = () => [], names = [], shown = null, looking = null, nav = 1, held = false;
  const sel = { days: null, quests: null, index: null, crew: null };
  let act = null;   /* what Enter does on the right page */
  let opts = null;   /* and what the page gives to choose among, if it does (ui/crewpage.js): { step, take, show, words } */

  // ---- a text with its names as links; the page that is open is no link on itself
  function words(tag, text) {
    const p = h(tag), self = ch === 'index' ? sel.index : ''; let at = 0;
    const plain = (s) => { const q = ch === 'index' && self === 'q:' && find.value.trim(); if (!q) { add(p, document.createTextNode(s)); return; }
      const lo = s.toLowerCase(), w = q.toLowerCase(); let i = 0, j; while ((j = lo.indexOf(w, i)) >= 0) { add(p, document.createTextNode(s.slice(i, j)), h('mark', 'pn-jhit', s.slice(j, j + q.length))); i = j + q.length; } add(p, document.createTextNode(s.slice(i))); };
    for (const [a, b, r] of find_(text)) { plain(text.slice(at, a)); if (r.id === self) add(p, document.createTextNode(text.slice(a, b))); else { const s = h('span', 'pn-jlink', text.slice(a, b)); s.dataset.id = r.id; add(p, s); } at = b; }
    plain(text.slice(at)); return p;
  }
  const entry = (e, date, quest) => {
    const a = h('article', 'pn-entry');
    add(a, add(h('header'), h('span', 'pn-date', date), quest && e.quest && QUESTS[e.quest] ? h('span', 'pn-margin', QUESTS[e.quest].name) : null));
    for (const t of paras(e.text)) add(a, words('p', t)); return a;
  };
  const dated = (e) => dayLine(e.day) + ' — ' + hourLine(e.hour);
  const row = (id, a, b, cls) => { const r = h('div', 'pn-jrow' + (cls ? ' ' + cls : '')); r.dataset.id = id; add(r, h('span', 'pn-nm', a), h('span', 'pn-jside', b || '')); rows.push(id); return r; };
  const mapBtn = (at) => { act = () => showOnMap(at); return btn('pn-btn pn-jmap', 'Show on the map', act); };

  /* the errand followed is the bright mark in the world and on the maps, and the first the tracker says. With none chosen it is the newest, and says so */
  const mine = (id) => S.c.follow === id && followed() === id;
  const followBtn = (id) => btn('pn-btn pn-jfollow' + (mine(id) ? ' is-on' : ''), mine(id) ? '✦ Following' : 'Follow this', () => { follow(id); say('ui_tick'); draw(true); });

  // ---- the diary by day
  function drawDays() {
    const ds = days(); let m = ''; clear(page);
    if (!ds.length) { add(list, h('p', 'pn-none', 'No day is written of yet.')); add(page, h('p', 'pn-none', 'Nothing is written yet.')); return; }
    const L_ = document.createDocumentFragment(), R_ = document.createDocumentFragment();
    for (const d of ds) {
      const q = dateOf(d.day), mm = q.monthName + ', ' + yearLine(q.year); if (mm !== m) { m = mm; add(L_, h('div', 'pn-gh', mm)); }
      const about = d.rows.find((r) => r.e && r.e.quest && QUESTS[r.e.quest]), one = d.rows.find((r) => !r.e);
      add(L_, row('d' + d.day, q.weekday + ' ' + q.date, about ? QUESTS[about.e.quest].name : one ? one.word + ' ' + one.name : ''));
      const s = h('section', 'pn-jday'); s.dataset.id = 'd' + d.day;
      add(s, h('h3', 'pn-jdate', dayLine(d.day) + (q.feast ? ' · ' + q.feast.name : '')));
      for (const r of d.rows) {
        if (r.e) { add(s, entry(r.e, hourLine(r.h), true)); continue; }
        const p = h('p', 'pn-jfirst', r.word + ' '), k = h('span', 'pn-jlink', r.name); k.dataset.id = r.id; add(s, add(p, k));
      }
      add(R_, s);
    }
    add(list, L_); add(page, R_);
  }
  const heading = (t) => add(clear(head), h('div', 'pn-h', t), rule());
  const section = (id) => page.querySelector('[data-id="' + id + '"]');
  function toDay(id) { const s = section(id); if (s) { held = true; page.scrollTop = s.offsetTop - page.offsetTop; requestAnimationFrame(() => { held = false; }); } }

  // ---- by quest
  function drawQuests() {
    const qs = quests(); let g = '';
    if (!qs.length) { add(list, h('p', 'pn-none', 'Nothing is asked of you.')); return; }
    for (const q of qs) { const t = q.other ? 'Besides' : q.done ? 'Finished' : 'Asked of you'; if (t !== g) { g = t; add(list, h('div', 'pn-gh', t)); } add(list, row('q' + q.id, q.name, q.done || q.other ? '' : q.id === followed() ? '✦' : '☙', (q.done ? 'is-done' : '') + (isStory(q.id) ? ' is-story' : ''))); if (isStory(q.id)) list.lastChild.firstChild.insertAdjacentHTML('afterbegin', STORY); }
  }
  function pageQuest(id) {
    const q = quests().find((r) => 'q' + r.id === id); clear(page); act = null; if (!q) return;
    heading(q.name); if (isStory(q.id)) { const n = head.querySelector('.pn-h'); n.classList.add('is-story'); n.insertAdjacentHTML('afterbegin', STORY); add(head, h('p', 'pn-meta pn-jstory', 'The main quest')); }
    if (!q.other && !q.done) {
      const st = QUESTS[q.id].stages[stage(q.id)], m = st && st.mark ? MARKS[st.mark] : null;
      add(head, add(h('div', 'pn-qobj pn-jobj'), h('span', 'pn-leaf', '☙'), h('span', null, objective(q.id) || '…')));
      const acts = h('div', 'pn-jacts'); if (m) add(acts, mapBtn({ x: m.x, z: m.z, zone: m.zone || 'vale', name: q.name })); if (followable(q.id)) add(acts, followBtn(q.id)); if (acts.firstChild) add(head, acts);
    } else if (q.done) add(head, h('p', 'pn-meta', 'Finished'));
    if (!q.rows.length) add(page, h('p', 'pn-none', 'Nothing is written of it.'));
    for (const e of q.rows) add(page, entry(e, dated(e), false));
  }

  // ---- the people met and the places found
  const has = (s, w) => s.toLowerCase().includes(w);
  const hits = (w) => (S.c.journal || []).filter((e) => has(e.text, w) || (e.quest && QUESTS[e.quest] && has(QUESTS[e.quest].name, w)));
  function drawIndex() {
    const w = find.value.trim().toLowerCase(), rs = w ? names.filter((r) => has(r.name + ' ' + r.sub, w)) : names; let g = '';
    if (w) { const n = hits(w).length; add(list, h('div', 'pn-gh', 'Entries')); add(list, row('q:', 'With “' + find.value.trim() + '” in them', String(n))); }
    if (!rs.length && !w) add(list, h('p', 'pn-none', 'Nobody met yet, and nowhere found.'));
    for (const r of rs) { const t = r.kind === 'person' ? 'People' : 'Places'; if (t !== g) { g = t; add(list, h('div', 'pn-gh', t)); } add(list, row(r.id, r.name, r.kind === 'person' ? r.sub : r.region === 'vale' ? '' : r.where.replace(/^In (the )?/, ''))); }
  }
  function pageIndex(id) {
    clear(page); act = null;
    if (id === 'q:') { const w = find.value.trim().toLowerCase(), es = hits(w); heading('“' + find.value.trim() + '”'); if (!es.length) add(page, h('p', 'pn-none', 'No entry has it.')); for (let i = es.length - 1; i >= 0; i--) add(page, entry(es[i], dated(es[i]), true)); return; }
    const r = names.find((q) => q.id === id); if (!r) { heading('People & places'); return; }
    heading(r.name);
    const p = r.kind === 'person', line = [r.sub, p ? r.where + ' by day' : r.where].filter(Boolean).join('. ') + '.';
    add(head, h('p', 'pn-meta', line)); if (r.at) add(head, h('p', 'pn-meta', (p ? 'First met on ' : 'Found on ') + dayLine(Math.floor(r.at / 24)) + '.'));
    add(head, add(h('div', 'pn-jacts'), mapBtn({ x: r.x, z: r.z, zone: r.region, name: r.name })));
    const es = (S.c.journal || []).filter((e) => find_(e.text).some((k) => k[2].id === id));
    add(page, h('div', 'pn-gh', es.length ? 'What you have written' : 'Nothing written yet'));
    for (let i = es.length - 1; i >= 0; i--) add(page, entry(es[i], dated(es[i]), true));
  }

  // ---- the calendar: `looking` is the first world's day of the month on the page
  const now = () => dateOf(S.w.day), firstOf = (q) => q.day - q.date + 1;
  const monthAt = (first) => { const n = first - 1 + START.month * MONTH, m = ((Math.floor(n / MONTH) % 12) + 12) % 12; return { month: m, year: START.year + Math.floor(n / YEAR) }; };
  const steps = h('div', 'pn-jsteps'), back = btn('pn-link', '', () => step(-1)), here = btn('pn-link', 'This month', () => step(0)), on = btn('pn-link', '', () => step(1));
  add(steps, back, here, on);
  function step(d) { looking = d ? looking + d * MONTH : firstOf(now()); say('ui_tick'); draw(true); }
  function drawCalendar() {
    const t = now(); if (looking === null) looking = firstOf(t);
    const { month: m, year } = monthAt(looking), grid = h('div', 'pn-jgrid'), wrote = new Set((S.c.journal || []).map((e) => e.day));
    clear(month); add(month, add(h('div', 'pn-jmname'), h('span', 'pn-h', MONTHS[m]), h('span', 'pn-meta', SEASONS[Math.floor(m / 3)] + ', ' + yearLine(year))));
    for (const d of DAYS) add(grid, h('div', 'pn-jwd', d.replace(/day$/, '')));
    for (let i = 0; i < MONTH; i++) {
      const day = looking + i, date = i + 1, c = h('div', 'pn-jcell' + (day === t.day ? ' is-today' : day < t.day ? ' is-past' : '')), f = FEASTS.find((q) => q.month === m && q.date === date), mk = MARKETS.filter((q) => i % WEEK === q.weekday);
      add(c, h('b', null, String(date)));
      if (f) { add(c, h('span', 'pn-jfeast', f.name.replace(/^the /, ''))); c.classList.add('is-feast'); }
      else if (mk.length) add(c, h('span', 'pn-jmarket', 'market'));
      if (wrote.has(day)) { c.classList.add('is-wrote'); c.dataset.day = day; c.title = 'Read this day'; }
      add(grid, c);
    }
    back.textContent = '‹ ' + MONTHS[(m + 11) % 12]; on.textContent = MONTHS[(m + 1) % 12] + ' ›';
    back.classList.toggle('is-on', focus === 'list' && nav === 0); here.classList.toggle('is-on', focus === 'list' && nav === 1); on.classList.toggle('is-on', focus === 'list' && nav === 2);
    add(month, grid, steps);
    // the page across from it
    clear(page); act = null; heading('Today');
    add(page, h('p', 'pn-jtoday', dateFull(t.day)), h('p', 'pn-meta', cap(hourLine(G.sky ? G.sky.hour : S.w.hour)) + (t.feast ? '. The day of ' + t.feast.name + '.' : '.')));
    if (rentsDue().length) add(page, h('div', 'pn-gh', 'Rent'));
    for (const r of rentsDue()) add(page, due(r.name, 'paid until ' + r.end, inDays(r.days)));   /* a room you rent (game/lodging.js; Session 3599) */
    add(page, h('div', 'pn-gh', 'Markets'));
    for (const q of MARKETS) { const u = untilMarket(q.id, t.day), hr = G.sky ? G.sky.hour : S.w.hour; add(page, due(q.name, 'every ' + DAYS[q.weekday] + ', ' + clock(q.from) + ' until dusk', marketOn(q.id, t.day, hr) ? 'now' : u === 0 && hr >= q.to ? inDays(WEEK) : inDays(u))); }
    add(page, h('div', 'pn-gh', 'Feasts'));
    for (const f of [...FEASTS].sort((a, b) => untilFeast(a, t.day) - untilFeast(b, t.day))) add(page, due(cap(f.name), 'the ' + ordinal(f.date) + ' of ' + MONTHS[f.month], inDays(untilFeast(f, t.day))));
    add(page, h('p', 'pn-foot', 'A dot is a day you have written of: click it to read it.'));
  }
  const due = (a, b, c) => add(h('div', 'pn-jdue'), add(h('div'), h('b', null, a), h('span', null, b)), h('i', null, c));

  // ---- the leaf as a whole
  function light(to) {
    if (to !== undefined) focus = to;
    tabs.forEach((b, i) => { if (CH[i][0] === 'crew') b.hidden = !crewed(); b.classList.toggle('is-on', CH[i][0] === ch); b.classList.toggle('is-lit', focus === 'strip' && CH[i][0] === ch); });
    for (const r of list.querySelectorAll('.pn-jrow')) r.classList.toggle('is-sel', r.dataset.id === sel[ch]);
    R.classList.toggle('is-in', focus === 'page'); const b = head.querySelector('.pn-jmap'); if (b) b.classList.toggle('pn-hot', focus === 'page'); if (ch === 'crew' && opts) opts.show(focus === 'page');
    [back, here, on].forEach((q, i) => q.classList.toggle('is-on', focus === 'list' && nav === i));
    const pad = Input.pad, ok = pad ? 'A' : 'Enter';
    foot.textContent = focus === 'strip' ? '← → turn the chapters · ↓ to the page' : focus === 'page' && ch === 'crew' && opts ? '↑ ↓ choose · ' + ok + ' ' + opts.words + ' · ← back' : focus === 'page' ? '↑ ↓ turn the page · ← back' + (act ? ' · ' + ok + ' shows it on the map' : '') + (ch === 'quests' && sel.quests && followable(sel.quests.slice(1)) ? ' · → ' + (mine(sel.quests.slice(1)) ? 'lets it go' : 'follows it') : '')
      : ch === 'calendar' ? '← → and ' + ok + ' turn the month · ↑ the chapters' : '↑ ↓ choose · ' + ok + ' to the page' + (ch === 'quests' && !pad ? ' · F follows it' : '') + (pad ? ' · up to the chapters' : ' · 1 2 3 4 ' + (crewed() ? '5 ' : '') + 'chapters · / search');
  }
  function pick(id, sound) {
    if (!rows.includes(id)) id = rows[0] || null;
    sel[ch] = id; if (ch === 'quests') pageQuest(id); else if (ch === 'index') pageIndex(id); else if (ch === 'crew') { clear(page); act = null; opts = G.crewpage.page(id, { h, add, page, heading, mapBtn, again: () => { const y = page.scrollTop; draw(true); page.scrollTop = y; } }) || null; }
    if (ch === 'days') toDay(id); else page.scrollTop = 0;
    light(); const r = [...list.querySelectorAll('.pn-jrow')].find((q) => q.dataset.id === id); if (r) r.scrollIntoView({ block: 'nearest' }); if (rows[0] === id) list.scrollTop = 0;
    if (sound) say('ui_tick');
  }
  function turn(k, sound) { ch = k; focus = 'list'; nav = 1; if (k === 'calendar') looking = null; if (sound) say('ui_page'); draw(true); }
  function goTo(id) { if (id !== sel.index || ch !== 'index') { find.value = ''; ch = 'index'; sel.index = id; focus = 'list'; say('ui_page'); draw(true); } }
  const stamp = () => { const j = S.c.journal || [], l = j[j.length - 1]; return [ch, S.c.name, j.length, l ? l.day + ':' + l.text.length : '', Object.keys(S.c.seen.people).length, Object.keys(S.c.seen.places).length, Object.keys(S.c.met || {}).length, Object.keys(S.c.found || {}).length, S.w.day, JSON.stringify(S.c.quests), S.c.follow, ch === 'crew' ? G.crewpage.stamp() : ''].join('|'); };
  function draw(force) {
    if (ch === 'crew' && !crewed()) ch = 'days';
    const s = stamp(); if (!force && s === drawn) return; const keep = page.scrollTop, same = !force && shown === ch; drawn = s; shown = ch;
    names = index(); find_ = finder(names); rows = []; act = null; clear(list); clear(head); clear(page);
    const cal = ch === 'calendar'; list.hidden = cal; month.hidden = !cal; find.hidden = ch !== 'index';
    if (ch === 'days') { heading('The Diary'); drawDays(); } else if (ch === 'quests') drawQuests(); else if (ch === 'index') drawIndex(); else if (ch === 'crew') G.crewpage.list(list, { h, add, row }); else { drawCalendar(); light(); return; }
    if (!rows.length) { if (ch === 'quests') heading('Quests'); else if (ch === 'index') heading('People & places'); light(); return; }
    pick(sel[ch]); if (same) page.scrollTop = keep;
  }
  list.addEventListener('click', (e) => { const r = e.target.closest('.pn-jrow'); if (r) { focus = 'list'; pick(r.dataset.id, true); } });
  el.addEventListener('click', (e) => { const k = e.target.closest('.pn-jlink'), c = e.target.closest('.pn-jcell[data-day]'); if (k) goTo(k.dataset.id); else if (c) { ch = 'days'; sel.days = 'd' + c.dataset.day; focus = 'list'; say('ui_page'); draw(true); } });
  /* the diary turned by the wheel: the list keeps up with it */
  page.addEventListener('scroll', () => { if (ch !== 'days' || held) return; const y = page.scrollTop + page.offsetTop + 8; let at = null; for (const s of page.children) { if (s.offsetTop > y) break; at = s.dataset.id; } if (at && at !== sel.days) { sel.days = at; for (const r of list.querySelectorAll('.pn-jrow')) { const o = r.dataset.id === at; r.classList.toggle('is-sel', o); if (o) r.scrollIntoView({ block: 'nearest' }); } } });
  find.addEventListener('input', () => { sel.index = find.value.trim() ? 'q:' : null; const v = [find.selectionStart, find.selectionEnd]; draw(true); find.setSelectionRange(...v); });
  /* the keys while typing are the field's own, but for the two that leave it (Esc is answered by the panels: it closes the book) */
  find.addEventListener('keydown', (e) => { if (e.code === 'ArrowDown' || e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Tab') { e.preventDefault(); find.blur(); light('list'); } });

  function key(e) {
    const c = e.code, enter = (c === 'Enter' || c === 'NumpadEnter') && !e.repeat, i = CH.findIndex((q) => q[0] === ch), cal = ch === 'calendar';
    const n = /^(?:Digit|Numpad)([1-5])$/.exec(c); if (n && CH[n[1] - 1][0] === 'crew' && !crewed()) return true; if (n) { turn(CH[n[1] - 1][0], true); return true; }
    if (c === 'Slash' && !e.shiftKey) { if (ch !== 'index') turn('index', true); find.focus(); find.select(); return true; }
    if (c === 'KeyF' && ch === 'quests' && sel.quests && !e.repeat) { const id = sel.quests.slice(1); if (followable(id)) { follow(id); say('ui_tick'); draw(true); } return true; }
    if (c === 'PageDown' || c === 'PageUp') { if (cal) step(c === 'PageDown' ? 1 : -1); else page.scrollTop += (c === 'PageDown' ? 0.85 : -0.85) * page.clientHeight; return true; }
    const up = c === 'ArrowUp', dn = c === 'ArrowDown', lf = c === 'ArrowLeft', rt = c === 'ArrowRight';
    if (focus === 'strip') {
      if (lf || rt) { const k = CH[i + (rt ? 1 : -1)]; if (!k || (k[0] === 'crew' && !crewed())) return false; turn(k[0], true); light('strip'); return true; }
      if (dn || enter) { say('ui_tick'); light('list'); return true; }
      return up;
    }
    if (focus === 'page') {
      if (ch === 'crew' && opts && (up || dn || enter)) { if (enter) opts.take(); else opts.step(dn ? 1 : -1); return true; }
      if (up || dn) { page.scrollTop += dn ? 56 : -56; return true; }
      if (lf) { say('ui_tick'); light('list'); return true; }
      if (enter) { if (act) act(); return true; }
      if (rt && ch === 'quests' && sel.quests && followable(sel.quests.slice(1))) { follow(sel.quests.slice(1)); say('ui_tick'); draw(true); light('page'); }   /* (which the pad has too) */
      return rt;
    }
    if (cal) {
      if (up) { say('ui_tick'); light('strip'); return true; } if (dn) return true;
      if (lf || rt) { nav = Math.max(0, Math.min(2, nav + (rt ? 1 : -1))); say('ui_tick'); light(); return true; }
      if (enter) { step(nav - 1); return true; }
      return false;
    }
    if (up || dn) { const at = rows.indexOf(sel[ch]); if (up && at <= 0) { say('ui_tick'); light('strip'); } else if (rows[at + (dn ? 1 : -1)]) pick(rows[at + (dn ? 1 : -1)], true); return true; }
    if (enter) { if (rows.length) { say('ui_tick'); light('page'); } return true; }
    return false;
  }
  return { el, key, draw, words() { light(); }, open() { focus = 'list'; nav = 1; looking = null; drawn = ''; },
    /* for a check, a jump-in, and whoever opens the book at a page: a chapter, and a row of it */
    turn(k, id) { if (id) sel[k] = id; turn(k); },
    get state() { return { ch, focus, sel: sel[ch], rows: rows.length, names: names.length }; } };
}
