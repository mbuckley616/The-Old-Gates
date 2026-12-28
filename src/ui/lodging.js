// The two pages of a room you rent (Session 3599; game/lodging.js has the rules):
//   `rentLeaf`   the paper at the inn's board, at the room's own door and inside it: what the room costs, how long it is
//                yours, how many weeks to pay for, and Pay or Leave. A leaf at the right of the screen, as a horse's is.
//   `chestLeaf`  the room's chest, open: your pack on the left page and what lies in the chest on the right, each sorted by
//                kind under its headings. One press moves one of a thing or all of it: a row's own two buttons, or Enter
//                and Shift with Enter (A and X on a pad) for the row that is lit. Left and right cross to the other page.
// Neither leans on the game being paused. Every word is a plain draft.
import { G, say } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { S, ITEMS, count } from '../game/state.js';
import { makeThing, seenAs } from './figure.js';   /* the chosen thing on its card, and the rows' small pictures (Session 3622) */
import { Thumbs } from './thumbs.js';
import { LET, paid, daysLine, endLine, weeksOpen, rentCost, wouldEnd, payRent, kept, keptOf, stow, fetch, spare, held, elsewhere } from '../game/lodging.js';

const isEnter = (e) => e.code === 'Enter' || e.code === 'NumpadEnter';
const weeksOf = (n) => (n === 1 ? 'One week' : n + ' weeks');

export function rentLeaf(h, close) {
  const add = (p, ...kids) => { for (const k of kids) if (k) p.appendChild(k); return p; };
  const el = h('div', 'pn-view pn-horse pn-rent'), page = h('div', 'pn-page pn-horsepage'), title = h('div', 'pn-h'), where = h('div', 'pn-meta'), comes = h('p', 'pn-rentcomes'), now = h('p', 'pn-rentnow');
  const pick = h('div', 'pn-rentpick'), less = h('button', 'pn-btn', '‹'), more = h('button', 'pn-btn', '›'), n = h('b'), end = h('span', 'pn-rentend'), purse = h('p', 'pn-horsegold'), tell = h('p', 'pn-tell pn-horsetell'), foot = h('p', 'pn-foot');
  const acts = h('div', 'pn-potacts'), out = h('button', 'pn-btn'), go = h('button', 'pn-btn pn-horsebuy'); for (const b of [less, more, out, go]) b.type = 'button'; less.title = 'A week less'; more.title = 'A week more';
  add(el, add(page, title, where, h('div', 'pn-rule'), comes, now, h('div', 'pn-rule'), add(pick, less, add(h('div'), n, end), more), purse, tell, add(acts, out, go), foot));
  let id = null, weeks = 1, after = null;
  const can = () => weeksOpen(id) >= weeks && S.c.gold >= rentCost(id, weeks);
  function draw() {
    if (!LET[id]) return; const L = LET[id], open = weeksOpen(id), pad = Input.pad, yours = paid(id); weeks = Math.max(1, Math.min(weeks, open || 1));
    title.textContent = L.name.replace(/^Your Room/, yours ? 'Your Room' : 'A Room'); where.textContent = L.up + ' ' + L.week + ' gold a week, paid ahead';
    comes.textContent = L.has; foot.textContent = 'When the rent runs out ' + L.shut + ' until you pay again.';
    now.textContent = yours ? 'It is yours until ' + endLine(id) + '.' : 'Nobody has it now.'; now.classList.toggle('is-yours', yours);
    n.textContent = weeksOf(weeks); end.textContent = 'until noon on ' + wouldEnd(id, weeks); pick.classList.toggle('is-shut', !open);
    less.classList.toggle('is-off', weeks <= 1); more.classList.toggle('is-off', weeks >= open);
    purse.textContent = ''; add(purse, h('span', null, 'Price: ' + rentCost(id, weeks) + ' gold'), h('span', can() ? null : 'is-lack', 'You have ' + S.c.gold));
    const why = !open ? 'You have paid as far ahead as you can.' : S.c.gold < rentCost(id, weeks) ? 'You need ' + (rentCost(id, weeks) - S.c.gold) + ' more gold.' : ''; tell.textContent = why; tell.classList.toggle('is-why', !!why);
    go.textContent = 'Pay ' + rentCost(id, weeks) + ' gold' + (pad ? ' (A)' : ' (Enter)'); go.classList.toggle('is-off', !can()); go.classList.toggle('pn-hot', can());
    out.textContent = 'Leave' + (pad ? ' (B)' : ' (Esc)'); out.classList.toggle('pn-hot', !can());
  }
  const turn = (d) => { const w = Math.max(1, Math.min(weeksOpen(id) || 1, weeks + d)); if (w === weeks) return; weeks = w; say('ui_tick'); draw(); };
  function deal() { if (!can() || !payRent(id, weeks)) { say('deny'); draw(); return; } const f = after; close(); G.emit('note', 'The room is yours until ' + endLine(id) + '.'); if (f) f(); }
  less.addEventListener('click', () => turn(-1)); more.addEventListener('click', () => turn(1)); go.addEventListener('click', deal); out.addEventListener('click', () => close());
  return {
    el, draw, words: draw,
    show(arg) { id = (arg && arg.id) || id; after = (arg && arg.paid) || null; weeks = 1; draw(); },
    key(e) { if (e.code === 'ArrowLeft' || e.code === 'ArrowDown') { turn(-1); return true; } if (e.code === 'ArrowRight' || e.code === 'ArrowUp') { turn(1); return true; } if (isEnter(e) && !e.repeat) { deal(); return true; } return false; },
    get state() { return { id, weeks, can: can(), price: LET[id] ? rentCost(id, weeks) : 0, now: now.textContent, tell: tell.textContent, end: end.textContent }; },
  };
}

/* `T` is what the panels lend it: GROUPS and groupOf (the pack's own kinds and their order), statLine */
export function chestLeaf(h, close, T) {
  const add = (p, ...kids) => { for (const k of kids) if (k) p.appendChild(k); return p; };
  const el = h('div', 'pn-view pn-bookwrap pn-shop pn-store'), rentLine = h('span', 'pn-meta'), other = h('span', 'pn-meta'), box = {}, tot = {}, card = {}, lists = { pack: [], chest: [] };
  const thing = makeThing();
  let id = null, side = 'pack', sel = null, at = 0, said = '';
  const n = (sd, k) => (sd === 'pack' ? count(k) : keptOf(id, k)), can = (sd, k) => (sd === 'pack' ? spare(k) : keptOf(id, k)), why = (sd, k) => (sd === 'pack' ? held(k) : '');
  const btn = (cls, text, fn) => { const b = h('button', cls, text); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; };
  function move(sd, k, all) {
    const most = can(sd, k), got = most > 0 ? (sd === 'pack' ? stow : fetch)(id, k, all ? Infinity : 1) : 0; said = '';
    if (!got) { said = why(sd, k); say('deny'); draw(); return 0; }
    say('pickup'); draw(); return got;
  }
  function page(sd, name) {
    const p = h('div', 'pn-page ' + (sd === 'pack' ? 'pn-l' : 'pn-r')), b = box[sd] = h('div', 'pn-scroll pn-list'), c = card[sd] = { el: h('div', 'pn-card pn-storecard'), name: h('b'), stat: h('span', 'pn-meta'), desc: h('p', 'pn-desc'), one: null, all: null };
    tot[sd] = h('span', 'pn-colh'); c.one = btn('pn-btn pn-hot', '', () => move(side, sel, false)); c.all = btn('pn-btn', '', () => move(side, sel, true));
    add(c.el, add(h('div', 'pn-cardhead'), c.name, c.stat), c.desc, add(h('div', 'pn-storeacts'), c.all, c.one));
    add(p, add(h('div', 'pn-head'), add(h('span', 'pn-who'), h('span', 'pn-h', name), sd === 'chest' ? rentLine : null), tot[sd]), h('div', 'pn-rule'), b, c.el);
    b.addEventListener('click', (e) => { const r = e.target.closest('.pn-row'); if (!r) return; const m = e.target.closest('[data-go]'); side = sd; sel = r.dataset.id; at = lists[sd].indexOf(sel); if (m) move(sd, sel, m.dataset.go === 'all'); else { said = ''; say('ui_tick'); draw(); } });
    b.addEventListener('dblclick', (e) => { const r = e.target.closest('.pn-row'); if (r && !e.target.closest('[data-go]')) move(sd, r.dataset.id, e.shiftKey); });
    return p;
  }
  const L = page('pack', 'Your Pack'), R = page('chest', 'The Chest'), foot = h('p', 'pn-foot'), seal = btn('pn-seal', '✕', close); seal.title = 'Leave';
  add(L, foot); add(R, add(h('div', 'pn-purse'), other, btn('pn-btn', 'Leave', close)));
  add(el, h('div', 'pn-cover'), h('div', 'pn-paper'), h('div', 'pn-gutter'), add(h('section', 'pn-spread'), L, R), seal);

  const sorted = (ids) => ids.sort((a, b) => T.GROUPS.findIndex((g) => g[0] === T.groupOf(ITEMS[a])) - T.GROUPS.findIndex((g) => g[0] === T.groupOf(ITEMS[b])) || T.byRank(a, b));
  function fill(sd) {
    const b = box[sd], top = b.scrollTop, ids = lists[sd], out = document.createDocumentFragment(); let last = null, all = 0; b.textContent = '';
    if (!ids.length) out.appendChild(h('p', 'pn-none', sd === 'pack' ? 'You are carrying nothing.' : 'The chest is empty.'));
    for (const k of ids) {
      const it = ITEMS[k], g = T.groupOf(it), q = n(sd, k), c = can(sd, k), r = T.ranked(h('div', 'pn-row pn-storerow' + (c > 0 ? '' : ' is-dear')), k), go = h('span', 'pn-storego'); r.dataset.id = k; all += q;
      if (g !== last) { last = g; out.appendChild(h('div', 'pn-gh', T.GROUPS.find((e) => e[0] === g)[1])); }
      const nm = h('span', 'pn-nm', it.name); if (T.rankWord(k)) nm.appendChild(h('i', 'pn-rk')); if (q > 1) nm.appendChild(h('i', 'pn-qty', '×' + q));
      const word = sd === 'pack' ? 'Put away' : 'Take', one = h('button', 'pn-storeone', sd === 'pack' ? '›' : '‹'), lot = h('button', 'pn-storeone', 'all'); one.type = lot.type = 'button'; one.dataset.go = 'one'; lot.dataset.go = 'all'; one.title = word + (q > 1 ? ' one' : ''); lot.title = word + ' all ' + c;
      if (c > 0) add(go, c > 1 ? lot : null, one);
      out.appendChild(add(r, h('span', 'pn-mk', sd === 'pack' && T.worn(k) ? '❦' : ''), Thumbs.pic(h, k, G.player && G.player.base), nm, go));
    }
    b.appendChild(out); b.scrollTop = top; tot[sd].textContent = all ? all + (all === 1 ? ' thing' : ' things') : '';
  }
  function draw() {
    if (!LET[id]) return; const old = lists[side];
    lists.pack = sorted(S.c.inv.map((q) => q[0]).filter((k) => ITEMS[k])); lists.chest = sorted(kept(id).map((q) => q[0]));
    /* what was lit has all gone over: the light goes to what stood after it, and never to the other page: one more press of the same key would put it all back */
    if (!lists[side].includes(sel)) { const nextOnes = old.slice(old.indexOf(sel) + 1).concat(old.slice(0, Math.max(0, old.indexOf(sel))).reverse()); sel = nextOnes.find((k) => lists[side].includes(k) && can(side, k) > 0) /* (never onto what will not go while something will) */ || nextOnes.find((k) => lists[side].includes(k)) || lists[side][Math.min(at, lists[side].length - 1)] || null; }
    at = Math.max(0, lists[side].indexOf(sel)); fill('pack'); fill('chest'); { const w = elsewhere(id); other.textContent = LET[id].note ? LET[id].note : w.length ? 'What is here is only here. You also have things in ' + w.join(' and ') + '.' : ''; } rentLine.textContent = LET[id].own ? '' : ' — ' + (paid(id) ? daysLine(id) : 'the rent has run out'); lit();
  }
  function lit() {
    const pad = Input.pad, shape = sel ? seenAs(sel, G.player && G.player.base) : null; thing.show(shape); if (!shape) thing.el.remove(); else if (thing.el.parentNode !== card[side].el) card[side].el.insertBefore(thing.el, card[side].el.lastChild);
    for (const sd of ['pack', 'chest']) {
      for (const r of box[sd].querySelectorAll('.pn-row')) r.classList.toggle('is-sel', sd === side && r.dataset.id === sel);
      const c = card[sd], it = sd === side ? ITEMS[sel] : null; c.el.classList.toggle('is-idle', !it); c.el.classList.toggle('has-thing', !!(it && shape)); c.one.hidden = c.all.hidden = !it;
      if (!it) { c.name.textContent = c.stat.textContent = ''; c.desc.textContent = sd === 'pack' ? 'Choose a thing to put away.' : 'Choose a thing to take.'; continue; }
      const k = can(sd, sel), no = why(sd, sel); T.ranked(c.name, sel).textContent = it.name; c.stat.textContent = no || [T.rankWord(sel), T.statLine(sel)].filter(Boolean).join(' · '); c.stat.classList.toggle('is-why', !!no); c.desc.textContent = it.desc || '';
      c.one.textContent = sd === 'pack' ? 'Put away' : 'Take'; c.one.classList.toggle('is-off', !(k > 0)); c.all.hidden = !(k > 1); c.all.textContent = 'All ' + Math.min(k, 1e6);
    }
    foot.textContent = pad ? 'A moves one, X moves all · left and right change pages' : 'Enter moves one, Shift+Enter all of them · ← → change pages';
  }
  const see = () => { const r = box[side].querySelector('.pn-row.is-sel'); if (r) r.scrollIntoView({ block: 'nearest' }); if (at === 0) box[side].scrollTop = 0; };
  return {
    el, draw, words: draw, thing,
    show(arg) { id = (arg && arg.id) || id; side = 'pack'; sel = null; at = 0; said = ''; lists.pack = []; lists.chest = []; if (!S.c.inv.length) side = 'chest'; draw(); box.pack.scrollTop = box.chest.scrollTop = 0; },
    tick(dt) { thing.tick(dt); Thumbs.tick(); if (Input.navUse && sel) { move(side, sel, true); see(); } },
    key(e) {
      const l = lists[side];
      if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { if (l.length) { const i = Math.max(0, Math.min(l.length - 1, l.indexOf(sel) + (e.code === 'ArrowDown' ? 1 : -1))); if (l[i] !== sel) { sel = l[i]; at = i; said = ''; lit(); see(); say('ui_tick'); } } return true; }
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { const to = e.code === 'ArrowLeft' ? 'pack' : 'chest'; if (to !== side && lists[to].length) { side = to; at = Math.min(at, lists[to].length - 1); sel = lists[to][at]; said = ''; lit(); see(); say('ui_tick'); } return true; }
      if (isEnter(e)) { if (!e.repeat && sel) { move(side, sel, !!e.shiftKey); see(); } return true; }
      return false;
    },
    get state() { return { id, side, sel, pack: lists.pack.slice(), chest: lists.chest.slice(), said, rent: rentLine.textContent }; },
  };
}
