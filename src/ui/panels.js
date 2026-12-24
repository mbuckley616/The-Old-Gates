// The book that lies over the game. Pack, character, journal and map are one bound volume with ribbons along its head;
// the shop's ledger, a page being read, the pause, the settings, the title, the death and the ending are loose leaves.
// Every leaf is built once, on its first opening; after that only its words are changed.
import { G, say } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { ATTRS, ORDER, gives, harmOf } from '../game/attrs.js';
const HARM_OF = { might: 'swords, axes, maces', fin: 'bows, daggers', will: 'staff, wand' };
import { S, ITEMS, CARVED, SKILLS, LAID, START, majorsFor, FIST, need, levelCost, levelDue, harmK, armourK, skill, count, give, take, earn, pay, equip, useItem, cannot, roomFor, FULL_OF, FLASK, MEND, price, flag, dateLine, gain, WORN, HEAVY, slotOf, dressed, shapeOf, pieceOf, dmgOf, blowsLeft, warmth, fedBy } from '../game/state.js';
import { QUESTS, stage, active, objective, SPELLS, SHOPS } from '../game/quests.js';
import { handOf } from '../game/moves.js';
import { SIZE, heightAt, forestAt, maskAt, RIVER, ROADS, PLACES } from '../world/land.js';
import { HOUSES, SITES, FOLK, MARKS } from '../world/layout.js';
import { JUMPS } from '../game/jumps.js';
import { Save } from '../game/save.js';
import { makeFigure, makeThing } from './figure.js';
import { TAKES } from '../game/combat.js';
import { lockLeaf } from './lock.js';
import { potionsLeaf } from './potions.js';   /* the page "Modify potions" (Session 3458), on a line of its own */
import { held, chosen, nameOf, healK, BREWS } from '../game/brew.js';

const TABS = ['inventory', 'character', 'journal', 'map'];
const TAB = { inventory: ['Inventory', 'I', 'pack'], character: ['Character', 'K', 'person'], journal: ['Journal', 'J', 'quill'], map: ['Map', 'M', 'map'] };
const LEAVES = ['shop', 'book', 'pause', 'settings', 'title', 'make', 'death', 'ending', 'jumps', 'lock', 'potions'];
const HALF = SIZE / 2, GATE = PLACES.gate || { x: 60, z: -436 }, MAPN = 640;
const DEF = { quality: 1, sens: 1, master: 0.8, music: 0.6, sfx: 0.9, invertY: false, battle: 'new' };
const settings = { ...DEF };

/* what is held and hung down the left of the Worn list, what is worn down the right (his A of 11 Dec 2026: "The pack's
   Worn list gains three places, labelled Head, Hands and Legs") */
const SLOTS = [['weapon', 'Weapon'], ['head', 'Head'], ['shield', 'Off hand'], ['body', 'Armour'], ['charm', 'Charm'], ['hands', 'Hands'], [null], ['legs', 'Legs']];
const GROUPS = [['weapon', 'Weapons'], ['shield', 'Shields & Torches'], ['body', 'Armour'], ['charm', 'Charms'], ['potion', 'Potions & Food'], ['herb', 'Herbs'], ['book', 'Books'], ['quest', 'Quest'], ['misc', 'Other']];
const KIND = { ammo: 'Arrow', weapon: 'Weapon', shield: 'Shield', torch: 'Torch', body: 'Armour', head: 'Armour', hands: 'Armour', legs: 'Armour', charm: 'Charm', potion: 'Draught', flask: 'Refills when you rest', food: 'Food', herb: 'Herb', book: 'Book', quest: 'Quest item', misc: 'Sundry' };
const CONTROLS = [
  ['W A S D', 'move'], ['Mouse', 'look'], ['Shift', 'sprint'], ['Ctrl', 'sneak'], ['Space', 'jump'], ['Q or Left Alt', 'roll (backstep when standing)'],
  ['Left click', 'strike (three in a chain)'], ['Hold left click', 'heavy blow (hold longer for more)'],
  ['Right click', 'guard; raise it just as a blow lands to turn it aside'], ['Tab or middle click', 'lock on to a foe'], ['X', 'put your weapon away, or draw it'],
  ['E', 'speak, take, use'], ['R', 'drink from the flask'], ['F', 'speak the word of power'], ['I K J M', 'pack, character, journal, map'], ['Esc', 'pause'],
];
/* The same list for a pad: shown from the press of a pad's button until a key or the mouse is pressed (Input.pad). One
   list that follows what was last used, and the rows are his (his A of 15 Dec 2026). The letters are an Xbox pad's */
const PAD_CONTROLS = [
  ['Left stick', 'move'], ['Right stick', 'look'], ['Press the left stick', 'sprint'], ['Up on the cross', 'sneak'], ['A', 'jump'], ['B', 'roll (backstep when standing)'],
  ['RB', 'strike (three in a chain)'], ['Hold RB, or RT', 'heavy blow (hold longer for more)'],
  ['LB', 'guard; raise it just as a blow lands to turn it aside'], ['Press the right stick', 'lock on to a foe'], ['Down on the cross', 'put your weapon away, or draw it'],
  ['X', 'speak, take, use'], ['Y', 'drink from the flask'], ['LT', 'speak the word of power'], ['View', 'pack; left and right turn to the character, the journal and the map'], ['Menu', 'pause'],
];
// name, x, z, how it sits by its point, and the turn of a name that follows a road or a river
const LABELS = [
  ['Ashenmoor', -40, 150, 'lb-town lb-nw'], ['The North Door', 60, -436, 'lb-n'], ['The Greywood', 240, -230, 'lb-wood'], ['The Old Watchtower', 540, -130, 'lb-e'],
  ['Crypt of First Light', 4, 566, 'lb-s'], ['An Dearg', 40, -110, 'lb-water', 55], ['Tom’s Farm', 110, 250, 'lb-s lb-small'], ['An Bealach Mór', 130, -250, 'lb-road', 72],
];
const NEAR = [['in Ashenmoor', -40, 150, 125], ['before the North Door', 60, -420, 80], ['in the Greywood', 240, -230, 170], ['by the Old Watchtower', 540, -130, 75],
  ['by the Crypt of First Light', 4, 560, 80], ['at Tom’s Farm', 110, 250, 70], ['on the bridge over An Dearg', 112, 30, 45]];
const WINDS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];

// static drawings only: the torn edge of the paper, and a handful of ink icons
const DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'
  + '<filter id="pn-deckle" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="4" seed="11" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="10" xChannelSelector="R" yChannelSelector="G"/></filter>'
  + '<filter id="pn-deckle-s" x="-6%" y="-12%" width="112%" height="124%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter>'
  + '</defs></svg>';
const ICON = {
  pack: '<path d="M7 8c0-3 2-5 5-5s5 2 5 5"/><path d="M5 8h14l-1 13H6z"/><path d="M9 12h6v4H9z"/>',
  person: '<circle cx="12" cy="7" r="3.5"/><path d="M5 21c0-5.5 3-8 7-8s7 2.5 7 8"/>',
  quill: '<path d="M20 3C12 4 7 10 5 19l-1 2"/><path d="M5 19c5-2 11-7 15-16M8 14.5h4.5M10 11h4"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
  coin: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="4.8"/><path d="M12 9.5v5"/>',
};

let root = null, floor = null, cur = null, bookRet = null, setRet = null, dirty = false, autoAt = -1e9, deathAt = 0, leftAt = 0;
const V = {}, BUILD = {};

// ---------------------------------------------------------------- small tools
const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const add = (p, ...kids) => { for (const k of kids) if (k) p.appendChild(k); return p; };
const clear = (e) => { e.textContent = ''; return e; };
const btn = (cls, text, fn) => { const b = h('button', cls, text); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; };
const ico = (name) => { const s = h('span', 'pn-ico'); s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[name] + '</svg>'; return s; };
const rule = () => h('div', 'pn-rule');
const orn = (glyph) => add(h('div', 'pn-orn'), h('span', null, glyph));
// the build's number: index.html holds it, and the stamp workflow raises it on main after each landing
const buildTag = () => { const b = document.getElementById('build'); return b ? b.textContent.trim() : ''; };
const dv = (label, value) => add(h('div', 'pn-dv'), h('span', null, label), typeof value === 'object' ? value : h('span', 'pn-num', String(value)));
const sheet = (cls) => add(h('div', 'pn-view pn-sheet ' + cls), h('div', 'pn-paper'));
const pct = (v) => Math.round(v * 100) + '%';
const sgn = (d, unit) => (d > 0 ? '+' : '−') + Math.abs(d) + (unit || '');
const sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const cap = (s) => String(s || '').replace(/^./, (c) => c.toUpperCase());
const byName = (a, b) => ITEMS[a].name.localeCompare(ITEMS[b].name);
const paras = (t) => String(t || '').split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
const isEnter = (e) => e.code === 'Enter' || e.code === 'NumpadEnter';
const isTab = (n) => TABS.includes(n);
const worn = (id) => Object.values(S.c.equip || {}).includes(id);
const isSlot = (t) => t === 'weapon' || t === 'shield' || t === 'torch' || t === 'charm' || WORN.includes(t);
const groupOf = (it) => (it.type === 'food' ? 'potion' : it.type === 'ammo' ? 'weapon' : it.type === 'torch' ? 'shield' : WORN.includes(it.type) ? 'body' : GROUPS.some((q) => q[0] === it.type) ? it.type : 'misc');
const nameCell = (name, note) => { const s = h('span', 'pn-nm', name); if (note) add(s, h('i', 'pn-qty', note)); return s; };
const again = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
const rowOf = (box, id) => { for (const r of box.children) if (r.dataset && r.dataset.id === id) return r; return null; };
const mark = (box, id) => { for (const r of box.children) if (r.dataset && r.dataset.id) r.classList.toggle('is-sel', r.dataset.id === id); };
/* A list that holds more than is seen carries a small mark at that edge, so that rows past the fold are known to be there: three
   of Bram's pieces lay below the foot of his list with nothing to say so (the critic, 15 Dec 2026). Asked each frame a
   leaf lies open, of every list of rows on it (the shop's two and the pack's), since a list changes with what is bought, sold, worn and scrolled */
function folds(root) {
  for (const el of root.querySelectorAll('.pn-list')) { const h = el.clientHeight; if (!h) continue; const top = el.scrollTop; el.classList.toggle('is-below', el.scrollHeight - top - h > 3); el.classList.toggle('is-above', top > 3); }
}
const intoView = (box, id) => { const r = rowOf(box, id); if (r && r.scrollIntoView) r.scrollIntoView({ block: 'nearest' }); };
const place = (el, x, z) => { el.style.left = ((x + HALF) / SIZE * 100).toFixed(2) + '%'; el.style.top = ((z + HALF) / SIZE * 100).toFixed(2) + '%'; };

// a list of inked links with one of them lit: the mouse lights what it is over, the arrows move the light, Enter takes it
const light = (items, b) => { for (const o of items) o.classList.toggle('is-on', o === b); };
function menu(...items) { for (const b of items) b.addEventListener('mouseenter', () => light(items, b)); return items; }
function menuKey(e, items) {
  const list = items.filter((b) => !b.hidden && !b.disabled), dn = e.code === 'ArrowDown', up = e.code === 'ArrowUp';
  if (!list.length) return false;
  let i = list.findIndex((b) => b.classList.contains('is-on'));
  if (up || dn) { i = i < 0 ? (dn ? 0 : list.length - 1) : (i + (dn ? 1 : -1) + list.length) % list.length; light(items, list[i]); say('ui_tick'); return true; }
  if (isEnter(e) && !e.repeat && i >= 0) { list[i].click(); return true; }
  return false;
}

// what a weapon's family is in the hand, in a line (game/moves.js, HANDS). The axe's line was written for both and is
// shown for a mace, and so for Bram's hammer (his A of 11 Dec 2026)
const FAMILY = { dagger: 'a dagger: quick, close, a poor guard', axe: 'an axe or a mace: slow, heavy, hard on a guard', great: 'a two-hander: slowest, longest, widest' };
FAMILY.mace = FAMILY.axe;
// the kind of harm a weapon does (game/combat.js, harmKind), as the pack names it: the kind alone, and not what any
// foe makes of it (his A of 11 Dec 2026, the words as he passed them)
const HARM = { edge: 'an edge', point: 'a point', weight: 'weight', word: 'the word' };
/* whether two kinds of harm come to the same against every kind of foe (combat.js, TAKES): an edge and a point do, as
   weight and the word do; an edge and weight do not, for the dead take half of the one and half as much again of the other */
const harmAlike = (a, b) => Object.values(TAKES).every((t) => (t[a] ?? 1) === (t[b] ?? 1));
// what a thing does, as rows of [label, value, change against what is worn, unit of the change]
function stats(id) {
  const it = ITEMS[id], out = [], q = S.c.equip || {};
  const other = (slot) => (q[slot] && q[slot] !== id ? ITEMS[q[slot]] : null), mine = (slot) => q[slot] === id;
  if (it.type === 'weapon') {
    /* It is measured against the weapon in your hand only where the two harm alike. A hammer's 9 beside a sword's 13 is
       less against the living and more against the dead, and "(−4)" in red said only the first, against the very thing
       Bram lends it for (seen and left in Session 3206). Where they do not harm alike the number stands by itself */
    const o = other('weapon'), sk = it.skill || 'blade', lv = skill(sk), alike = !o || harmAlike(handOf(it).harm || 'edge', handOf(o).harm || 'edge');
    /* a thing that holds a charge does less when it is cold (state.js, embers): its number is what it does as it is now */
    const dmg = dmgOf(id);
    out.push(['Damage', dmg, mine('weapon') || !alike ? 0 : dmg - (o ? dmgOf(q.weapon) : FIST)]);
    /* the weapon's number is what it does at skill 50: this is what it does at yours */
    out.push(['In your hand', Math.round(dmg * harmK(lv)) + ' (' + SKILLS[sk].name + ' ' + lv + ')']);
    /* and how much of the charge is left, as a bar and as blows of the whole: "There is no way to tell how much charge is
       left, even in the inventory menu" (his note of 16 Dec 2026 on Session 3253's card; Session 3319) */
    if (it.charge) out.push([it.charge.row, blowsLeft(id) > 0 ? 'warm' : 'cold', 0, '', { left: blowsLeft(id), full: it.charge.full }]);
    if (it.word && CARVED[it.word]) out.push(['Cut with', CARVED[it.word].name + ', “' + CARVED[it.word].gloss + '”']);
    out.push(['Harms by', HARM[handOf(it).harm || 'edge']]);
    /* what it leaves the other hand free for: a thing of both hands leaves a shield slung */
    out.push(['Held in', handOf(it).two ? 'both hands' : 'one hand']);
    if (FAMILY[handOf(it).name]) out.push(['Handles as', FAMILY[handOf(it).name]]);
    if (it.post) out.push(['Weight of blow', '+' + Math.round((it.post - 1) * 100) + '%']);
  } else if (it.type === 'shield') {
    out.push(['Stops', pct(it.block) + ' of a blocked blow'], ['Guarding costs', '−' + Math.round((1 - it.guard) * 100) + '% stamina'], ['Armour', '+3%']);
  } else if (it.type === 'torch') {
    out.push(['Gives', 'light, by night and under the ground'], ['Held in', 'the off hand, in place of a shield'], ['Guards', 'nothing']);
  } else if (WORN.includes(it.type)) {
    /* against what is worn in the same place: a helm against the helm on your head, and not against the mail */
    const o = other(it.type), lv = skill('armour'), one = (v) => +(v * 100).toFixed(1) + '%'; out.push(['Armour', one(it.armor), mine(it.type) ? 0 : Math.round((it.armor - (o ? o.armor : 0)) * 100), '%']);
    /* the piece's number is what it stops at Armour 50: this is what it stops on you */
    out.push(['On you', one(it.armor * armourK(lv)) + ' (' + SKILLS.armour.name + ' ' + lv + ')']);
    /* a heavy piece says what it costs, as a shield says what it saves (a first guess at the words) */
    if (it.heavy) out.push(['Rolling costs', '+' + Math.round(HEAVY * 100) + '% stamina']);
  } else if (it.type === 'charm') {
    const o = other('charm');
    for (const [k, label] of [['hp', 'Health'], ['stam', 'Stamina']]) { const a = it[k] || 0, b = o ? o[k] || 0 : 0; if (a || b) out.push([label, '+' + a, mine('charm') ? 0 : a - b]); }
  } else {
    if (it.pours) out.push(['Pours back', it.pours === 1 ? 'one drink of the flask' : it.pours + ' drinks of the flask'], ['Carried', count(id) + ' of ' + it.carry + ' at most']);
    if (it.into) out.push(['Goes into', it.into]);
    if (it.heal) out.push(['Mends', it.heal + ' health over ' + MEND.secs + ' seconds'], ['Stopped by', 'any blow you take']);
    if (it.stam) out.push(['Restores', it.stam + ' stamina']);
  }
  if (it.value) out.push(['Worth', it.value + ' gold']);
  return out;
}
function statRow([label, val, d, unit, m]) {
  const v = h('span', 'pn-num', String(val));
  if (m) { const fill = h('i'); fill.style.width = (100 * m.left / m.full).toFixed(1) + '%'; add(v, add(h('span', 'pn-meter' + (m.left > 0 ? '' : ' is-cold')), fill), h('span', 'pn-left', m.left + ' / ' + m.full)); }
  if (d) add(v, h('em', d > 0 ? 'pn-up' : 'pn-down', '(' + sgn(d, unit) + ')'));
  return dv(label, v);
}
const statLine = (id) => stats(id).filter((s) => s[0] !== 'Worth').map(([l, v, d, u]) => l + ' ' + v + (d ? ' (' + sgn(d, u) + ')' : '')).join(' · ');

// ---------------------------------------------------------------- the pack
function invSpread() {
  const el = h('section', 'pn-spread'), L = h('div', 'pn-page pn-l'), R = h('div', 'pn-page pn-r'), list = h('div', 'pn-scroll pn-list');
  const dName = h('div', 'pn-h'), dType = h('div', 'pn-meta'), dDesc = h('p', 'pn-desc'), dStats = h('div', 'pn-stats'), dActs = h('div', 'pn-acts'), dTell = h('p', 'pn-tell');
  const wornEl = h('div', 'pn-worn'), slots = {}, gold = h('span', 'pn-num'), figure = makeFigure();
  let order = [], sel = null, at = 0, acts = [];

  /* you, in what you wear and with the chosen thing on you or in your hand, though it is not yet worn (his C of
     14 Dec 2026; ui/figure.js). A thing with no shape of its own shows you as you are. A chosen weapon is out and in
     the hand; with anything else chosen yours rides where it rides. A thing for the off hand is shown there even when
     what you hold takes both hands, and the weapon is left out of the figure so that it can be */
  function dress() {
    const p = G.player, it = ITEMS[sel], slot = it ? slotOf(it) : null, q = { ...S.c.equip }; if (!p) return;
    if (slot && slot !== 'charm') { q[slot] = sel; if (slot === 'shield' && handOf(ITEMS[q.weapon]).two) q.weapon = null; }
    figure.show(dressed(q, p.base), slot === 'weapon');
  }

  const tell = (m) => { dTell.textContent = m; again(dTell, 'is-go'); };
  function consume(id) {
    const p = G.player, it = ITEMS[id];
    if (!p) { say('deny'); return; }
    const why = cannot(id); if (!useItem(id) && why) tell(why);
  }
  function force() {
    if (!take('strongbox')) return;
    earn(120); give('book_stones'); G.emit('note', 'The lock gives.');
    sel = 'book_stones'; tell('The lock gives.');
  }
  function actionsFor(id) {
    const it = ITEMS[id], out = [];
    /* whether it is on is asked of the place it is worn in, which for a torch is the shield's (state.js, SLOT): asked of its
       own kind, a torch in the hand was never on, and its button said Equip and put it away */
    if (isSlot(it.type)) { const on = S.c.equip[slotOf(it)] === id; out.push(on && it.type === 'weapon' ? ['In hand', null] : [on ? 'Unequip' : 'Equip', () => equip(id)]); }
    else if (it.type === 'potion' || it.type === 'food') { if (it.pours || it.heal || it.stam) out.push([it.pours ? 'Pour into the flask' : it.type === 'potion' ? 'Drink' : 'Eat', () => consume(id)]); }
    else if (it.type === 'book') out.push(['Read', () => { (S.c.read || (S.c.read = {}))[id] = true; openPanel('book', it); }]);
    /* an ember names what it would feed, and the button is dead while that thing is full; with nothing to feed there is none */
    else if (it.feeds) { const t = fedBy(); if (t) out.push([ITEMS[t].charge.feed, warmth(t) < 1 ? () => useItem(id) : null]); }
    if (id === 'strongbox' && flag('corwin_lied')) out.push(['Force the lock', force]);
    return out;
  }
  function detail() {
    const it = ITEMS[sel];
    clear(dStats); clear(dActs); acts = []; dress(); dTell.textContent = ''; dTell.classList.remove('is-why', 'is-go');
    /* the flask: its drinks, what one gives, and how it is filled; nothing to press, since a drink is taken in the world */
    if (sel === FLASK.id) {
      const p = G.player; dName.textContent = FLASK.name; dType.textContent = KIND.flask; dDesc.textContent = FLASK.desc;
      if (p) for (const s of [['Drinks', p.flasks + ' of ' + p.flaskMax], ['A drink restores', Math.round((p.drinkBase || p.hpMax) * FLASK.share * healK()) + ' health'], ['Its drinks are', nameOf(held())], ...held().map((id) => ['', BREWS[id].says]), ...(chosen().join() !== held().join() ? [['Set to', nameOf(chosen()) + ', once you have the ingredients at a rest']] : []), ['Drunk with', Input.pad ? 'Y' : 'R']]) add(dStats, statRow(s));
      /* what its drinks do besides heal is changed on a page of its own (ui/potions.js; Session 3458), at a rest with no
         enemy near: until the rest has a menu of its own, this is the way to it */
      const why = !G.restNear || !G.restNear() ? 'Its drinks are changed at a rest point.' : G.enemyNear && G.enemyNear() ? 'Not with enemies near.' : null;
      acts = [['Modify potions', why ? null : () => openPanel('potions')]];
      acts.forEach(([label, fn]) => { const b = btn('pn-btn' + (fn ? ' pn-hot' : ''), label, fn); b.disabled = !fn; add(dActs, b); });
      if (why) { dTell.textContent = why; dTell.classList.add('is-why'); }
      return;
    }
    if (!it) { dName.textContent = 'Nothing chosen'; dType.textContent = ''; dDesc.textContent = 'Your pack is empty.'; return; }
    const n = count(sel);
    dName.textContent = it.name;
    dType.textContent = (KIND[it.type] || 'Sundry') + (n > 1 ? ' · ' + n + ' carried' : '') + (worn(sel) ? ' · worn' : '') + (it.type === 'book' && !(S.c.read && S.c.read[sel]) ? ' · unread' : '');
    dDesc.textContent = it.desc || '';
    for (const s of stats(sel)) add(dStats, statRow(s));
    acts = actionsFor(sel);
    acts.forEach(([label, fn], i) => { const b = btn('pn-btn' + (i || !fn ? '' : ' pn-hot'), label, fn); b.disabled = !fn; add(dActs, b); });
    /* why it cannot be used, said before it is tried: a draught with the flask full or an enemy near, food on one unhurt */
    const why = cannot(sel); if (why) { dTell.textContent = why; dTell.classList.add('is-why'); const b = dActs.firstChild; if (b) b.classList.add('is-off'); }
  }
  function choose(id, sound) {
    if (id === sel || !order.includes(id)) return;
    sel = id; at = order.indexOf(id); mark(list, sel); detail();
    if (sound) say('ui_tick');
  }
  const primary = () => { const a = acts.find((q) => q[1]); if (a) a[1](); };
  function draw() {
    clear(list); order = [];
    /* the flask heads the pack: a row of its own that is no thing carried (state.js, FLASK) */
    if (G.player) { const p = G.player, r = h('div', 'pn-row pn-flask'); r.dataset.id = FLASK.id; add(list, h('div', 'pn-gh', 'Flask'), add(r, h('span', 'pn-mk', ''), nameCell(FLASK.name, p.flasks + ' / ' + p.flaskMax), h('span', 'pn-val', '—'))); order.push(FLASK.id); }
    for (const [type, label] of GROUPS) {
      const ids = S.c.inv.map((q) => q[0]).filter((id) => ITEMS[id] && groupOf(ITEMS[id]) === type).sort(byName);
      if (!ids.length) continue;
      add(list, h('div', 'pn-gh', label));
      for (const id of ids) {
        const it = ITEMS[id], n = count(id), r = h('div', 'pn-row'); r.dataset.id = id;
        add(list, add(r, h('span', 'pn-mk', worn(id) ? '❦' : ''), nameCell(it.name, n > 1 ? '×' + n : ''), h('span', 'pn-val', it.value ? String(it.value) : '—')));
        order.push(id);
      }
    }
    if (!S.c.inv.length) add(list, h('p', 'pn-none', 'You carry nothing.'));
    if (!order.includes(sel)) sel = order.length ? order[Math.min(at, order.length - 1)] : null;
    at = Math.max(0, order.indexOf(sel));
    mark(list, sel); detail();
    for (const [slot] of SLOTS) { if (!slot) continue; const id = S.c.equip[slot], [row, v] = slots[slot], it = id && ITEMS[id]; row.classList.toggle('is-none', !it); v.textContent = it ? it.name : 'nothing'; }
    gold.textContent = S.c.gold + ' gold';
  }

  list.addEventListener('click', (e) => { const r = e.target.closest('.pn-row'); if (r) choose(r.dataset.id, true); });
  list.addEventListener('dblclick', (e) => { const r = e.target.closest('.pn-row'); if (r) { choose(r.dataset.id); primary(); } });
  for (const [slot, label] of SLOTS) {
    if (!slot) { add(wornEl, h('div', 'pn-slot is-gap')); continue; }
    const row = h('div', 'pn-slot'), v = h('span');
    row.addEventListener('click', () => { const id = S.c.equip[slot]; if (id) { choose(id, true); intoView(list, id); } });
    add(wornEl, add(row, h('b', null, label), v)); slots[slot] = [row, v];
  }
  add(L, add(h('div', 'pn-head'), h('span', 'pn-h', 'The Pack'), h('span', 'pn-colh', 'worth')), rule(), list, h('p', 'pn-foot', 'Enter, or a second click, uses, wears or reads what is chosen.'));
  add(R, add(h('div', 'pn-detail'), dName, dType, rule(), dDesc, add(h('div', 'pn-with'), add(h('div', 'pn-what'), add(h('div', 'pn-scroll'), dStats), dTell), figure.el, dActs)), h('div', 'pn-h2', 'Worn'), wornEl,
    add(h('div', 'pn-purse'), h('b', null, 'Purse'), add(h('span', 'pn-gold'), ico('coin'), gold)));
  add(el, L, R);
  return {
    el, draw, figure,
    tick(dt) { figure.tick(dt); },
    key(e) {
      if (e.code === 'ArrowDown' || e.code === 'ArrowUp') {
        if (order.length) { choose(order[Math.min(order.length - 1, Math.max(0, order.indexOf(sel) + (e.code === 'ArrowDown' ? 1 : -1)))], true); intoView(list, sel); }
        return true;
      }
      if (isEnter(e) && !e.repeat) { primary(); return true; }
      return false;
    },
  };
}

// ---------------------------------------------------------------- the character
function charSpread() {
  const el = h('section', 'pn-spread'), L = h('div', 'pn-page pn-l'), R = h('div', 'pn-page pn-r'), skills = h('div', 'pn-scroll');
  const name = h('div', 'pn-name'), sub = h('div', 'pn-meta pn-c'), vitals = h('div', 'pn-vitals'), vit = {}, harm = h('span', 'pn-num'), arm = h('span', 'pn-num');
  const grow = h('div', 'pn-grow'), more = h('small'), word = h('div', 'pn-word'), sk = {};
  /* the list is laid out as this character's book has it: the majors, the minors, and whatever is neither */
  const heads = [h('div', 'pn-gh', 'Major skills'), h('div', 'pn-gh', 'Minor skills'), h('div', 'pn-gh', 'Other skills')]; let laid = null;
  /* the five attributes and what each has given (game/attrs.js; Session 3457), and the way to the level's leaf while points are owed */
  const attrs = h('div', 'pn-attrs'), at = {}, place = btn('pn-btn pn-hot', 'Place your points', () => { if (G.player && S.c.points > 0 && G.levelUp) { closePanel(); G.levelUp.open('sheet'); } else say('deny'); });
  for (const k of ORDER) { const num = h('span', 'pn-num'), gave = h('i'); add(attrs, add(h('div', 'pn-attr'), h('b', null, ATTRS[k].name), num, gave)); at[k] = [num, gave]; }

  for (const [k, label] of [['hp', 'Health'], ['st', 'Stamina'], ['mp', 'Magicka']]) {
    const fill = h('i'), num = h('span', 'pn-num');
    add(vitals, add(h('div', 'pn-vital pn-' + k), h('b', null, label), add(h('div', 'pn-bar'), fill), num)); vit[k] = [fill, num];
  }
  add(grow, h('p', null, 'You have grown.'), add(h('div'), place), more);
  for (const id in SKILLS) {
    const d = SKILLS[id], lv = h('span', 'pn-sklv pn-num'), bar = h('i'), xp = h('span', 'pn-skxp');
    const perks = d.perks.map(([lvl, nm, tx]) => { const row = h('div', 'pn-perk'), when = h('span', 'pn-when'); add(row, when, add(h('span'), h('b', null, nm), h('i', null, ' — ' + tx))); return { lvl, row, when }; });
    const row = add(h('div', 'pn-skill'), add(h('div', 'pn-skhead'), h('span', 'pn-skname', d.name), xp, lv), add(h('div', 'pn-skbar'), bar), h('p', 'pn-skdesc', d.desc), ...perks.map((p) => p.row));
    row.dataset.id = id; sk[id] = { row, lv, bar, xp, perks };
  }
  add(L, add(h('div', 'pn-scroll'), name, sub, orn('❦'), vitals, dv('Harm', harm), dv('Armour', arm), grow, h('div', 'pn-h2', 'Attributes'), attrs, word));
  add(R, add(h('div', 'pn-head'), h('span', 'pn-h', 'Skills'), h('span', 'pn-colh', 'raised by use')), rule(), skills);
  add(el, L, R);
  function lay(c) {
    const maj = (c.majors || []).filter((id) => sk[id]), min = (c.minors || []).filter((id) => sk[id] && !maj.includes(id)), rest = Object.keys(sk).filter((id) => !maj.includes(id) && !min.includes(id));
    const sig = maj.join() + '|' + min.join(); if (sig === laid) return; laid = sig;
    clear(skills); [maj, min, rest].forEach((ids, i) => { if (ids.length) add(skills, heads[i], ...ids.map((id) => sk[id].row)); });
  }

  function draw() {
    const c = S.c, p = G.player;
    const set = (k, a, b) => { vit[k][0].style.width = b > 0 ? (sat(a / b) * 100).toFixed(1) + '%' : '0%'; vit[k][1].textContent = b > 0 ? Math.max(0, Math.ceil(a)) + ' / ' + Math.round(b) : '—'; };
    name.textContent = c.name || 'Wanderer';
    sub.textContent = 'Level ' + c.level + ' · ' + (levelDue() ? 'the next is earned, and waits on a rest' : (c.marks || 0) + ' of ' + levelCost(c.level) + ' gains toward the next');
    lay(c);
    set('hp', p ? p.hp : 0, p ? p.hpMax : 0); set('st', p ? p.stam : 0, p ? p.stamMax : 0); set('mp', p ? p.mp : 0, p ? p.mpMax : 0);
    harm.textContent = p ? String(Math.round(p.power)) : '—'; arm.textContent = p ? pct(p.armor || 0) : '—';
    grow.hidden = !(c.points > 0); more.textContent = c.points > 0 ? (c.points === 1 ? 'One point is' : c.points + ' points are') + ' yours to place.' : '';
    const g = gives(c.attrs);
    for (const k of ORDER) { const n = (c.attrs && c.attrs[k]) | 0, A = ATTRS[k], bits = []; if (A.hp) bits.push('+' + n * A.hp + ' health'); if (A.stam) bits.push('+' + n * A.stam + ' stamina'); if (A.mp) bits.push('+' + n * A.mp + ' magicka'); if (A.harm) bits.push(HARM_OF[k] + ' +' + Math.round((harmOf(n) - 1) * 100) + '%'); if (A.regen && n) bits.push('magicka back ' + Math.round((g.regenK - 1) * 100) + '% faster'); if (A.heavy && n) bits.push('heavy armour ' + Math.round((1 - g.heavyK) * 100) + '% lighter on a roll'); at[k][0].textContent = n; at[k][1].textContent = bits.join(', '); }
    const sp = c.spell && SPELLS[c.spell];
    word.hidden = !sp;
    if (sp) add(clear(word), h('div', 'pn-h2', 'Word of Power'), add(h('div', 'pn-wname'), h('b', null, sp.name), h('i', null, '“' + sp.gloss + '”'), h('span', null, '(F)')), h('p', 'pn-desc', sp.desc), dv('Cost', sp.cost + ' magicka'));
    for (const id in sk) {
      const s = (c.skills && c.skills[id]) || [0, 0], o = sk[id], full = s[0] >= 100;
      o.lv.textContent = s[0]; o.bar.style.width = (full ? 100 : sat(s[1] / need(s[0])) * 100).toFixed(1) + '%';
      o.xp.textContent = full ? 'mastered' : '';
      for (const q of o.perks) { const got = s[0] >= q.lvl; q.row.classList.toggle('is-got', got); q.when.textContent = got ? '❦' : 'at ' + q.lvl; }
    }
  }
  return { el, draw, key(e) { if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { skills.scrollTop += e.code === 'ArrowDown' ? 56 : -56; return true; } return false; } };
}

// ---------------------------------------------------------------- the journal
function journalSpread() {
  const el = h('section', 'pn-spread'), L = h('div', 'pn-page pn-l'), R = h('div', 'pn-page pn-r'), quests = h('div', 'pn-scroll'), diary = h('div', 'pn-scroll pn-diary');
  let sig = null;
  add(L, h('div', 'pn-h', 'Quests'), rule(), quests);
  add(R, add(h('div', 'pn-head'), h('span', 'pn-h', 'The Diary'), h('span', 'pn-colh', 'newest first')), rule(), diary);
  add(el, L, R);
  function draw() {
    const qs = S.c.quests || {}, j = S.c.journal || [], act = active();
    clear(quests);
    if (!act.length) add(quests, h('p', 'pn-none', 'Nothing is asked of you.'));
    for (const q of act) add(quests, add(h('div', 'pn-quest'), h('div', 'pn-qname', QUESTS[q].name), add(h('div', 'pn-qobj'), h('span', 'pn-leaf', '☙'), h('span', null, objective(q) || '…'))));
    const done = Object.keys(qs).filter((q) => QUESTS[q] && qs[q].s >= 100);
    if (done.length) { add(quests, h('div', 'pn-gh', 'Completed')); for (const q of done) add(quests, h('div', 'pn-qdone', QUESTS[q].name)); }
    const last = j[j.length - 1], now = (S.c.name || '') + '|' + j.length + '|' + (last ? last.day + ':' + String(last.text).length : '');
    if (now === sig) return;
    sig = now; clear(diary);
    if (!j.length) add(diary, h('p', 'pn-none', 'Nothing is written yet.'));
    for (let i = j.length - 1; i >= 0; i--) {
      const e = j[i], art = h('article', 'pn-entry');
      add(art, add(h('header'), h('span', 'pn-date', dateLine(e.day, e.hour)), e.quest && QUESTS[e.quest] ? h('span', 'pn-margin', QUESTS[e.quest].name) : null));
      for (const t of paras(e.text)) add(art, h('p', null, t));
      add(diary, art);
    }
    diary.scrollTop = 0;
  }
  return { el, draw, key(e) { if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { diary.scrollTop += e.code === 'ArrowDown' ? 56 : -56; return true; } return false; } };
}

// ---------------------------------------------------------------- the map
const hsh = (i, j) => { let n = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const vnz = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = hsh(xi, yi), b = hsh(xi + 1, yi), c = hsh(xi, yi + 1), d = hsh(xi + 1, yi + 1);
  const s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  return a + (b - a) * s + (c - a) * t + (a - b - c + d) * s * t;
};

// The vale in ink and wash, drawn once: a wash for the ground laid pixel by pixel, then the pen over it.
function drawVale(cv) {
  const n = MAPN, k = SIZE / n, g = cv.getContext('2d');
  const H = new Float32Array(n * n);
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o++) H[o] = heightAt((i + 0.5) * k - HALF, (j + 0.5) * k - HALF);
  const fn = 160, fk = SIZE / fn, fc = n / fn, F = new Float32Array(fn * fn);
  for (let j = 0, o = 0; j < fn; j++) for (let i = 0; i < fn; i++, o++) F[o] = forestAt((i + 0.5) * fk - HALF, (j + 0.5) * fk - HALF);
  const fAt = (i, j) => {
    const fx = Math.min(fn - 1.001, Math.max(0, (i + 0.5) / fc - 0.5)), fy = Math.min(fn - 1.001, Math.max(0, (j + 0.5) / fc - 0.5));
    const a = Math.floor(fx), c = Math.floor(fy), u = fx - a, v = fy - c, q = c * fn + a;
    return (F[q] * (1 - u) + F[q + 1] * u) * (1 - v) + (F[q + fn] * (1 - u) + F[q + fn + 1] * u) * v;
  };

  // the wash
  const img = g.createImageData(n, n), px = img.data;
  let masks = true;
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o++) {
    const hh = H[o], hl = H[i ? o - 1 : o], hr = H[i < n - 1 ? o + 1 : o], hu = H[j ? o - n : o], hd = H[j < n - 1 ? o + n : o];
    let r, gr, b;
    if (hh < 0) {
      const dp = sat(-hh / 9);
      r = 168 - 48 * dp; gr = 182 - 38 * dp; b = 176 - 22 * dp;
      if (hl >= 0 || hr >= 0 || hu >= 0 || hd >= 0) { r += (58 - r) * 0.78; gr += (78 - gr) * 0.78; b += (90 - b) * 0.78; }
      else if (j % 6 === 0 && dp > 0.1 && dp < 0.8 && hsh(i >> 3, j) > 0.42) { r += (70 - r) * 0.2; gr += (92 - gr) * 0.2; b += (106 - b) * 0.2; }
    } else {
      const sx = (hr - hl) / (2 * k), sz = (hd - hu) / (2 * k), sl = Math.hypot(sx, sz), lit = (sx + sz) * 0.5, e = sat(hh / 150);
      let t = (1 - sat(hh / 40)) * 0.16;
      r = 224; gr = 204; b = 156;
      r += (198 - r) * t; gr += (190 - gr) * t; b += (132 - b) * t;
      t = e * 0.8; r += (243 - r) * t; gr += (231 - gr) * t; b += (200 - b) * t;
      const f = fAt(i, j);
      if (f > 0.25) { t = sat((f - 0.25) * 1.6) * 0.42; r += (146 - r) * t; gr += (146 - gr) * t; b += (92 - b) * t; }
      if (masks) {
        try {
          const x = (i + 0.5) * k - HALF, z = (j + 0.5) * k - HALF, crop = maskAt(x, z, 2), trod = maskAt(x, z, 1);
          if (crop > 0.05) { t = crop * 0.75; r += (236 - r) * t; gr += (206 - gr) * t; b += (112 - b) * t; }
          if (trod > 0.05) { t = trod * 0.3; r += (204 - r) * t; gr += (186 - gr) * t; b += (150 - b) * t; }
        } catch (err) { masks = false; }
      }
      // light falls from the north-west; steep ground is inked darker whichever way it faces
      t = Math.min(0.5, (lit < 0 ? Math.min(0.36, -lit * 0.9) : 0) + Math.min(0.26, sl * 0.14));
      r += (92 - r) * t; gr += (60 - gr) * t; b += (28 - b) * t;
      if (lit > 0) { t = Math.min(0.14, lit * 0.35); r += (250 - r) * t; gr += (240 - gr) * t; b += (214 - b) * t; }
    }
    const m = (0.93 + 0.1 * (vnz(i / 64, j / 64) * 0.6 + vnz(i / 19 + 40, j / 19) * 0.4)) * (0.975 + 0.05 * hsh(i, j)), q = o * 4;
    px[q] = r * m; px[q + 1] = gr * m; px[q + 2] = b * m; px[q + 3] = 255;
  }
  g.putImageData(img, 0, 0);

  const X = (x) => (x + HALF) / k, INK = 'rgba(46,28,12,.9)', PAPER = 'rgba(232,214,170,.9)';
  const trace = (pts) => { g.beginPath(); for (let i = 0; i < pts.length; i++) { if (i) g.lineTo(X(pts[i].x), X(pts[i].z)); else g.moveTo(X(pts[i].x), X(pts[i].z)); } };
  const site = (name, fn2) => { const p = SITES[name]; if (p) fn2(X(p.x), X(p.z)); };
  g.lineCap = 'round'; g.lineJoin = 'round';

  // hachures: short strokes running downhill, heavier where the ground is steeper
  const hach = [[], [], []];
  for (let j = 4; j < n - 4; j += 5) for (let i = 4; i < n - 4; i += 5) {
    const x = i + Math.round((hsh(i, j) - 0.5) * 4), y = j + Math.round((hsh(j, i + 7) - 0.5) * 4), o = y * n + x;
    if (H[o] < 0.3) continue;
    const sx = (H[o + 1] - H[o - 1]) / (2 * k), sz = (H[o + n] - H[o - n]) / (2 * k), sl = Math.hypot(sx, sz);
    if (sl < 0.22) continue;
    const len = Math.min(6.5, 1.5 + sl * 4);
    hach[sl > 0.9 ? 2 : sl > 0.45 ? 1 : 0].push(x, y, x - sx / sl * len, y - sz / sl * len);
  }
  hach.forEach((a, w) => {
    g.strokeStyle = 'rgba(64,40,16,' + [0.17, 0.3, 0.42][w] + ')'; g.lineWidth = [0.7, 0.8, 0.95][w];
    g.beginPath(); for (let q = 0; q < a.length; q += 4) { g.moveTo(a[q], a[q + 1]); g.lineTo(a[q + 2], a[q + 3]); } g.stroke();
  });

  // the woods: a stipple, and here and there the crown of a tree
  g.fillStyle = 'rgba(62,74,34,.5)';
  for (let j = 0; j < fn; j++) for (let i = 0; i < fn; i++) {
    const f = F[j * fn + i];
    if (f > 0.4 && hsh(i + 91, j + 17) < (f - 0.25) * 1.25) g.fillRect((i + hsh(i, j + 33)) * fc, (j + hsh(i + 5, j)) * fc, 1.3, 1.3);
  }
  g.strokeStyle = 'rgba(56,60,28,.6)'; g.lineWidth = 0.8; g.beginPath();
  for (let j = 1; j < fn; j += 3) for (let i = 1; i < fn; i += 3) {
    if (F[j * fn + i] < 0.55 || hsh(i, j + 3) < 0.25) continue;
    const x = (i + hsh(i + 2, j) * 2) * fc, y = (j + hsh(i, j + 9) * 2) * fc;
    g.moveTo(x - 2.3, y); g.arc(x, y, 2.3, Math.PI, 0); g.moveTo(x, y); g.lineTo(x, y + 2.2);
  }
  g.stroke();

  // the river, then the roads over it
  trace(RIVER); g.strokeStyle = 'rgba(126,150,158,.5)'; g.lineWidth = 3.2; g.stroke();
  g.strokeStyle = 'rgba(48,70,84,.6)'; g.lineWidth = 0.9; g.stroke();
  for (const name in ROADS) {
    const main = name === 'main';
    trace(ROADS[name]); g.setLineDash([]); g.strokeStyle = 'rgba(234,217,174,.6)'; g.lineWidth = main ? 3.4 : 2.8; g.stroke();
    g.setLineDash(main ? [6, 3] : [4, 3]); g.strokeStyle = 'rgba(58,34,12,.84)'; g.lineWidth = main ? 1.5 : 1.1; g.stroke();
  }
  g.setLineDash([]);

  // what stands on the land
  g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 1;
  for (const hs of HOUSES) {
    const w = Math.max(2.6, hs.w / k), d = Math.max(2.2, hs.d / k);
    g.save(); g.translate(X(hs.x), X(hs.z)); g.rotate(-(hs.yaw || 0)); g.fillRect(-w / 2, -d / 2, w, d); g.restore();
  }
  site('bridge', (x, y) => { g.save(); g.translate(x, y); g.rotate(-0.31); g.beginPath(); g.moveTo(-4.5, -2.2); g.lineTo(4.5, -2.2); g.moveTo(-4.5, 2.2); g.lineTo(4.5, 2.2); g.stroke(); g.restore(); });
  site('oratory', (x, y) => { g.fillRect(x - 1.6, y - 1.8, 3.2, 3.8); g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x, y - 1.8); g.moveTo(x - 1.6, y - 4.4); g.lineTo(x + 1.6, y - 4.4); g.stroke(); });
  site('crypt', (x, y) => { g.fillRect(x - 2.8, y - 1.2, 5.6, 3.2); g.beginPath(); g.moveTo(x, y - 7.5); g.lineTo(x, y - 1.2); g.moveTo(x - 2.2, y - 5.3); g.lineTo(x + 2.2, y - 5.3); g.stroke(); });
  site('ruin', (x, y) => { g.fillRect(x - 1.9, y - 5, 3.8, 7.4); g.fillRect(x - 3, y - 6.4, 6, 1.8); });
  site('camp', (x, y) => { g.beginPath(); g.moveTo(x - 3.2, y + 2); g.lineTo(x, y - 2.8); g.lineTo(x + 3.2, y + 2); g.closePath(); g.fill(); });
  site('gate', (x, y) => {
    g.beginPath(); g.moveTo(x - 4, y + 2.4); g.lineTo(x - 4, y - 2); g.arc(x, y - 2, 4, Math.PI, 0); g.lineTo(x + 4, y + 2.4); g.closePath(); g.fill();
    g.fillStyle = PAPER; g.beginPath(); g.moveTo(x - 1.7, y + 2.4); g.lineTo(x - 1.7, y - 1.6); g.arc(x, y - 1.6, 1.7, Math.PI, 0); g.lineTo(x + 1.7, y + 2.4); g.closePath(); g.fill(); g.fillStyle = INK;
  });

  // the burnt edge and the border
  const burn = g.createRadialGradient(n / 2, n / 2, n * 0.36, n / 2, n / 2, n * 0.74);
  burn.addColorStop(0, 'rgba(120,72,24,0)'); burn.addColorStop(1, 'rgba(120,72,24,.34)');
  g.fillStyle = burn; g.fillRect(0, 0, n, n);
  g.strokeStyle = 'rgba(46,28,12,.85)'; g.lineWidth = 1.4; g.strokeRect(6.5, 6.5, n - 13, n - 13); g.lineWidth = 0.6; g.strokeRect(10.5, 10.5, n - 21, n - 21);

  // the rose, set on the sea
  const cx = n - 72, cy = n - 86, R = 34;
  const point = (ang, len, wid, dark) => {
    g.save(); g.translate(cx, cy); g.rotate(ang);
    g.beginPath(); g.moveTo(0, -len); g.lineTo(wid, 0); g.lineTo(0, 0); g.closePath(); g.fillStyle = dark; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(0, -len); g.lineTo(-wid, 0); g.lineTo(0, 0); g.closePath(); g.fillStyle = PAPER; g.fill(); g.stroke();
    g.restore();
  };
  g.fillStyle = 'rgba(232,214,170,.42)'; g.beginPath(); g.arc(cx, cy, R * 0.86, 0, 6.2832); g.fill();
  g.strokeStyle = 'rgba(46,28,12,.75)'; g.lineWidth = 0.7;
  g.beginPath(); g.arc(cx, cy, R * 0.74, 0, 6.2832); g.stroke(); g.beginPath(); g.arc(cx, cy, R * 0.8, 0, 6.2832); g.stroke();
  for (let q = 0; q < 4; q++) point(Math.PI / 4 + q * Math.PI / 2, R * 0.54, R * 0.1, 'rgba(90,65,40,.85)');
  for (let q = 3; q >= 0; q--) point(q * Math.PI / 2, R * (q ? 0.84 : 1.04), R * 0.14, q ? INK : 'rgba(122,31,16,.95)');
  g.fillStyle = 'rgba(122,31,16,.95)'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = "15px 'IM Fell English SC', Georgia, serif"; g.fillText('N', cx, cy - R * 1.14);

  // the scale: 200 paces
  const bx = 26, by = n - 30, seg = 50 / k;
  g.fillStyle = 'rgba(232,214,170,.72)'; g.fillRect(bx - 8, by - 20, seg * 4 + 16, 32);
  g.strokeStyle = INK; g.lineWidth = 0.8; g.strokeRect(bx + 0.5, by + 0.5, seg * 4, 3.4);
  g.fillStyle = INK; g.fillRect(bx, by, seg, 3.4); g.fillRect(bx + seg * 2, by, seg, 3.4);
  g.font = "italic 12px 'IM Fell English', Georgia, serif"; g.fillText('200 paces', bx + seg * 2, by - 6);
}

function mapSpread() {
  const el = h('section', 'pn-spread pn-mapsp'), map = h('div', 'pn-map'), cv = h('canvas'), lay = h('div', 'pn-lay'), marks = h('div', 'pn-marks');
  const you = h('div', 'pn-you'), inside = h('span', 'pn-lab lb-s lb-inside', 'Within the North Door'), wait = h('p', 'pn-wait', 'The ink is drying…');
  const where = h('p', 'pn-where'), errands = h('div', 'pn-scroll pn-errands'), keyEl = h('div', 'pn-key');
  let inked = false, queued = false, lx = null, lz = null, lyaw = null, lvale = null;
  cv.width = cv.height = MAPN;
  you.innerHTML = '<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M0-8.5 6 6.5 0 3.2-6 6.5Z"/></svg>';
  const arrow = you.firstChild;
  for (const [text, x, z, cls, turn] of LABELS) { const s = h('span', 'pn-lab ' + cls, text); place(s, x, z); if (turn) s.style.setProperty('--r', turn + 'deg'); add(lay, s); }
  place(inside, GATE.x, GATE.z); inside.hidden = true;
  for (const [c, text] of [['you', 'You'], ['mark', 'An errand'], ['road', 'A road'], ['wood', 'Woodland'], ['water', 'Water'], ['crop', 'Tilled ground']]) add(keyEl, h('i', 'pn-k-' + c, c === 'mark' ? '✦' : ''), h('span', null, text));
  add(map, cv, lay, marks, inside, you, wait);
  add(el, map, add(h('div', 'pn-legend'), h('div', 'pn-h', 'The Vale'), h('div', 'pn-meta', 'Ashenmoor, the Greywood and the North Door'), rule(), where, h('div', 'pn-h2', 'Errands'), errands, keyEl));

  const paint = () => {
    /* the map is the vale's, and is drawn from the land that is loaded: not while another region is (Session 3331; a map
       for each region is owed) */
    if (inked) return;
    if (G.region !== 'vale') { queued = false; return; }
    inked = true;
    try { drawVale(cv); } catch (err) { console.warn('[panels] the map would not draw', err); }
    wait.hidden = true; map.classList.add('is-inked');
  };
  function whereabouts(p, vale) {
    if (G.region !== 'vale') return 'You are beyond the vale, on the Deepwood road.';
    if (!vale) return 'You are within the North Door.';
    let best = null, bd = 1e9;
    for (const [text, x, z, r] of NEAR) { const d = Math.hypot(p.pos.x - x, p.pos.z - z) / r; if (d < bd) { bd = d; best = text; } }
    if (bd <= 1) return 'You stand ' + best + '.';
    const a = Math.atan2(p.pos.z - 150, p.pos.x + 40);
    return 'You are abroad in the vale, ' + WINDS[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8] + ' of Ashenmoor.';
  }
  // the arrowhead follows the player; nothing is written to the page unless something has moved
  function tick() {
    const p = G.player, ok = !!(p && p.pos) && G.region === 'vale';
    if (you.hidden === ok) you.hidden = !ok;
    if (!ok) return;
    const vale = (G.zone || p.zone || 'vale') === 'vale', x = vale ? Math.max(-HALF, Math.min(HALF, p.pos.x)) : GATE.x, z = vale ? Math.max(-HALF, Math.min(HALF, p.pos.z)) : GATE.z, yaw = p.yaw || 0;
    if (x !== lx || z !== lz) { lx = x; lz = z; place(you, x, z); }
    if (yaw !== lyaw) { lyaw = yaw; arrow.style.transform = 'rotate(' + (-yaw).toFixed(3) + 'rad)'; }
    if (vale !== lvale) { lvale = vale; inside.hidden = vale; }
  }
  function draw() {
    if (!inked && !queued) { queued = true; setTimeout(paint, 40); }
    clear(marks); clear(errands);
    const seen = {}, act = active();
    if (!act.length) add(errands, h('p', 'pn-none', 'No errand is marked.'));
    for (const q of act) {
      const st = QUESTS[q].stages[stage(q)], m = st && st.mark ? MARKS[st.mark] : null;
      const row = add(h('div', 'pn-errand' + (m ? '' : ' is-far')), h('span', 'pn-star', m ? '✦' : '·'), add(h('div'), h('b', null, QUESTS[q].name), h('span', null, objective(q))));
      add(errands, row);
      if (!m) continue;
      const x = m.zone === 'gate' ? GATE.x : m.x, z = m.zone === 'gate' ? GATE.z : m.z, key = Math.round(x / 8) + ',' + Math.round(z / 8);
      let mk = seen[key];
      if (!mk) { mk = seen[key] = add(h('div', 'pn-mark'), h('b', null, '✦'), h('span')); place(mk, x, z); add(marks, mk); }
      mk.lastChild.textContent += (mk.lastChild.textContent ? ' · ' : '') + QUESTS[q].name;
      row.addEventListener('mouseenter', () => mk.classList.add('is-hot')); row.addEventListener('mouseleave', () => mk.classList.remove('is-hot'));
    }
    tick();
    const p = G.player;
    where.textContent = p && p.pos ? whereabouts(p, (G.zone || p.zone || 'vale') === 'vale') : '';
  }
  return { el, draw, tick };
}

// ---------------------------------------------------------------- the book that holds those four
BUILD.book = () => {
  const el = h('div', 'pn-view pn-bookwrap'), tabs = h('nav', 'pn-tabs'), tabEl = {};
  const spreads = { inventory: invSpread(), character: charSpread(), journal: journalSpread(), map: mapSpread() };
  for (const t of TABS) {
    const b = btn('pn-tab', null, () => openPanel(t));
    add(tabs, add(b, h('i', 'pn-tabpaper'), ico(TAB[t][2]), h('span', null, TAB[t][0]), h('kbd', null, TAB[t][1]))); tabEl[t] = b;
  }
  const seal = btn('pn-seal', '✕', closePanel); seal.title = 'Close';
  add(el, h('div', 'pn-cover'), tabs, h('div', 'pn-paper'), h('div', 'pn-gutter'));
  for (const t of TABS) { spreads[t].el.hidden = true; add(el, spreads[t].el); }
  add(el, h('p', 'pn-hint', 'I · K · J · M turn the pages — Esc closes the book'), seal);
  return {
    el,
    show(t) { for (const k of TABS) { spreads[k].el.hidden = k !== t; tabEl[k].classList.toggle('is-on', k === t); } el.dataset.tab = t; spreads[t].draw(); },
    draw() { if (spreads[cur]) spreads[cur].draw(); },
    tick(dt) { const s = spreads[cur]; if (s && s.tick) s.tick(dt); },
    /* the pack's figure, and letting its body go when the pack is not the open page */
    figure: spreads.inventory.figure,
    key(e) {
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { const t = TABS[TABS.indexOf(cur) + (e.code === 'ArrowRight' ? 1 : -1)]; if (t) openPanel(t); return true; }
      const s = spreads[cur]; return !!(s && s.key && s.key(e));
    },
  };
};

// ---------------------------------------------------------------- the shop's ledger
BUILD.shop = () => {
  const el = h('div', 'pn-view pn-bookwrap pn-shop'), L = h('div', 'pn-page pn-l'), R = h('div', 'pn-page pn-r');
  const who = h('span', 'pn-h'), trade = h('span', 'pn-meta'), gold = h('span', 'pn-num'), purse = add(h('span', 'pn-gold'), ico('coin'), gold);
  const lists = { buy: [], sell: [] }, box = { buy: h('div', 'pn-scroll pn-list'), sell: h('div', 'pn-scroll pn-list') };
  let id = null, side = 'buy', sel = null, at = 0;

  const cost = (k) => { const p = price(k, false); return id !== 'corwin' ? p : flag('corwin_lied') ? Math.ceil(p * 1.25) : flag('corwin_trust') ? Math.ceil(p * 0.9) : p; };
  function deal() {
    if (!sel) return;
    if (side === 'buy') {
      if (roomFor(sel) <= 0) { say('deny'); again(det.buy.act, 'is-flash'); }
      else if (pay(cost(sel))) { const o = ITEMS[sel].opens; if (o) give(o[0], o[1], true); else give(sel, 1, true); gain('speech', 0.6); } else { say('deny'); again(purse, 'is-flash'); }
    } else {
      const p = price(sel, true);
      if (take(sel, 1)) { earn(p, true); say('coin'); gain('speech', 0.4); }
    }
  }
  function card() {
    const c = { el: h('div', 'pn-card'), name: h('b'), stat: h('span', 'pn-meta'), desc: h('p', 'pn-desc'), act: btn('pn-btn pn-hot', '', deal) };
    add(c.el, add(h('div', 'pn-cardhead'), c.name, c.stat), c.desc, c.act);
    return c;
  }
  /* the chosen thing by itself, turning (his C of 14 Dec 2026, the shop's half; ui/figure.js): one of them, on whichever
     card holds the chosen thing, above its button. What the hand holds is its own shape; what is worn is taken off a body
     of yours that wears it. Anything else has no shape and its card is as it was */
  const det = { buy: card(), sell: card() }, thing = makeThing();
  function detail() {
    const shape = shapeOf(ITEMS[sel]) || pieceOf(ITEMS[sel], G.player && G.player.base);
    if (!shape) thing.el.remove();
    thing.show(shape);
    for (const sd of ['buy', 'sell']) {
      const c = det[sd], it = sd === side ? ITEMS[sel] : null;
      c.el.classList.toggle('is-idle', !it); c.act.hidden = !it; c.el.classList.toggle('has-thing', !!(it && shape));
      if (it && shape) c.el.insertBefore(thing.el, c.act);
      if (!it) { c.name.textContent = ''; c.stat.textContent = ''; c.desc.textContent = sd === 'buy' ? 'Choose a thing to see what it is.' : 'Choose something of yours to see what it will fetch.'; continue; }
      const p = sd === 'buy' ? cost(sel) : price(sel, true);
      c.name.textContent = it.name; c.stat.textContent = statLine(sel); c.desc.textContent = it.desc || '';
      c.act.textContent = (sd === 'buy' ? 'Buy' : 'Sell') + ' — ' + p + ' gold';
      c.act.classList.toggle('is-off', sd === 'buy' && (p > S.c.gold || roomFor(sel) <= 0));
      /* a thing the pack is full of is not sold: the button says so in place of its price */
      if (sd === 'buy' && roomFor(sel) <= 0) c.act.textContent = FULL_OF(sel);
    }
  }
  const lit = () => { mark(box.buy, side === 'buy' ? sel : null); mark(box.sell, side === 'sell' ? sel : null); };
  function choose(sd, k, sound) {
    if (!k || (sd === side && k === sel)) return;
    side = sd; sel = k; at = lists[sd].indexOf(k); lit(); detail();
    if (sound) say('ui_tick');
  }
  function fill(sd) {
    const b = clear(box[sd]), ids = lists[sd];
    if (!ids.length) add(b, h('p', 'pn-none', sd === 'buy' ? 'Nothing is for sale.' : 'You carry nothing to sell.'));
    for (const k of ids) {
      const it = ITEMS[k], n = count(k), p = sd === 'buy' ? cost(k) : price(k, true), r = h('div', 'pn-row' + (sd === 'buy' && p > S.c.gold ? ' is-dear' : '')); r.dataset.id = k;
      add(b, add(r, h('span', 'pn-mk', sd === 'sell' && worn(k) ? '❦' : ''), nameCell(it.name, sd === 'sell' ? (n > 1 ? '×' + n : '') : n ? 'you have ' + n : ''), h('span', 'pn-val', String(p))));
    }
  }
  function draw() {
    const f = FOLK[id];
    who.textContent = f ? f.name : cap(id); trade.textContent = f && f.title ? ' — ' + f.title : '';
    lists.buy = (SHOPS[id] || []).filter((k) => ITEMS[k]);
    lists.sell = S.c.inv.map((q) => q[0]).filter((k) => ITEMS[k] && ITEMS[k].type !== 'quest').sort(byName);
    fill('buy'); fill('sell');
    const here = lists[side];
    if (!here.includes(sel)) sel = here.length ? here[Math.min(at, here.length - 1)] : null;
    at = Math.max(0, here.indexOf(sel));
    lit(); detail(); gold.textContent = S.c.gold + ' gold';
  }
  for (const sd of ['buy', 'sell']) {
    box[sd].addEventListener('click', (e) => { const r = e.target.closest('.pn-row'); if (r) choose(sd, r.dataset.id, true); });
    box[sd].addEventListener('dblclick', (e) => { const r = e.target.closest('.pn-row'); if (r) { choose(sd, r.dataset.id); deal(); } });
  }
  const seal = btn('pn-seal', '✕', closePanel); seal.title = 'Leave';
  add(L, add(h('div', 'pn-head'), add(h('span', 'pn-who'), who, trade), h('span', 'pn-colh', 'price')), rule(), h('div', 'pn-h2', 'For sale'), box.buy, det.buy.el,
    h('p', 'pn-foot', 'Enter, or a second click, buys or sells one.'));
  add(R, add(h('div', 'pn-head'), h('span', 'pn-h', 'Your Pack'), h('span', 'pn-colh', 'offer')), rule(), h('div', 'pn-h2', 'What you carry'), box.sell, det.sell.el,
    add(h('div', 'pn-purse'), add(h('span', 'pn-pursel'), h('b', null, 'Purse'), purse), btn('pn-btn', 'Leave', closePanel)));
  add(el, h('div', 'pn-cover'), h('div', 'pn-paper'), h('div', 'pn-gutter'), add(h('section', 'pn-spread'), L, R), seal);
  return {
    el, draw, thing,
    tick(dt) { thing.tick(dt); },
    show(arg) { id = arg; side = 'buy'; sel = null; at = 0; draw(); box.buy.scrollTop = 0; box.sell.scrollTop = 0; },
    key(e) {
      const here = lists[side];
      if (e.code === 'ArrowDown' || e.code === 'ArrowUp') {
        if (here.length) { choose(side, here[Math.min(here.length - 1, Math.max(0, here.indexOf(sel) + (e.code === 'ArrowDown' ? 1 : -1)))], true); intoView(box[side], sel); }
        return true;
      }
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        const to = e.code === 'ArrowLeft' ? 'buy' : 'sell';
        if (to !== side && lists[to].length) { choose(to, lists[to][Math.min(at, lists[to].length - 1)], true); intoView(box[to], sel); }
        return true;
      }
      if (isEnter(e) && !e.repeat) { deal(); return true; }
      return false;
    },
  };
};

// ---------------------------------------------------------------- a page being read
BUILD.read = () => {
  const el = sheet('pn-read'), title = h('div', 'pn-h pn-c'), body = h('div', 'pn-scroll pn-text');
  add(el, title, orn('❦'), body, add(h('div', 'pn-sheetfoot'), btn('pn-btn', 'Close', goBack)));
  return {
    el,
    show(it) {
      if (!it) return;
      title.textContent = it.name || ''; clear(body);
      paras(it.text).forEach((t, i) => add(body, h('p', i ? null : 'pn-drop', t)));
      add(body, h('p', 'pn-fin', '☙')); body.scrollTop = 0;
    },
    key(e) {
      if (isEnter(e) && !e.repeat) { goBack(); return true; }
      if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { body.scrollTop += e.code === 'ArrowDown' ? 60 : -60; return true; }
      return false;
    },
  };
};

// ---------------------------------------------------------------- the pause, and the controls behind it
BUILD.pause = () => {
  const el = sheet('pn-pause'), said = h('p', 'pn-said'), ctl = h('div', 'pn-ctl'), dl = h('dl', 'pn-controls');
  let inSub = false, quitting = false, listed = null;
  /* the rows are written again only when what was last used has changed */
  const list = () => { if (listed === Input.pad) return; listed = Input.pad; el.classList.toggle('is-pad', listed); dl.textContent = ''; for (const [k, v] of listed ? PAD_CONTROLS : CONTROLS) add(dl, h('dt', null, k), h('dd', null, v)); };
  const sub = (on) => { inSub = on; if (on) list(); main.hidden = on; said.hidden = on; ctl.hidden = !on; el.classList.toggle('is-wide', on); };
  const items = menu(
    btn('pn-link', 'Resume', closePanel),
    btn('pn-link', 'Settings', () => openPanel('settings')),
    btn('pn-link', 'Controls', () => { sub(true); say('ui_page'); }),
    btn('pn-link', 'Save', () => { G.emit('save', true); said.textContent = 'Saved.'; again(said, 'is-go'); say('ui_tick'); }),
    btn('pn-link', 'Quit to title', () => { if (quitting) return; quitting = true; G.emit('save', true); said.textContent = 'Saved.'; again(said, 'is-go'); setTimeout(() => location.reload(), 250); }),
  );
  const main = add(h('div', 'pn-menu'), ...items);
  list();
  add(ctl, h('div', 'pn-h2 pn-c', 'Controls'), dl, add(h('div', 'pn-sheetfoot'), btn('pn-btn', 'Back', () => { sub(false); say('ui_tick'); })));
  add(el, h('div', 'pn-title1', 'The Old Gates'), orn('❦'), main, said, ctl, h('p', 'pn-build', buildTag()));
  return {
    el,
    show() { sub(false); said.textContent = ''; said.classList.remove('is-go'); light(items, items[0]); },
    back() { if (!inSub) return false; sub(false); say('ui_tick'); return true; },
    key(e) { if (!inSub) return menuKey(e, items); if (isEnter(e) && !e.repeat) { sub(false); say('ui_tick'); return true; } return false; },
    tick() { if (inSub) list(); },
  };
};

// ---------------------------------------------------------------- the settings
function loadSettings() {
  try {
    const o = JSON.parse(localStorage.getItem('og2.settings') || 'null');
    if (!o || typeof o !== 'object') return;
    if (o.quality === 0 || o.quality === 1 || o.quality === 2) settings.quality = o.quality;
    for (const [k, lo, hi] of [['sens', 0.3, 2.5], ['master', 0, 1], ['music', 0, 1], ['sfx', 0, 1]]) if (typeof o[k] === 'number' && isFinite(o[k])) settings[k] = Math.min(hi, Math.max(lo, o[k]));
    if (typeof o.invertY === 'boolean') settings.invertY = o.invertY;
    if (o.battle === 'old' || o.battle === 'new') settings.battle = o.battle;
  } catch (e) { /* a first visit, or the store is shut */ }
}
function applySettings(keep) {
  if (keep) { try { localStorage.setItem('og2.settings', JSON.stringify(settings)); } catch (e) { /* the store is shut */ } }
  Input.sens = settings.sens; G.emit('settings', settings);
}
BUILD.settings = () => {
  const el = sheet('pn-settings'), grid = h('div', 'pn-set'), sync = [], rows = [], out = btn('pn-btn', 'Back', goBack);
  /* the row the arrows or the pad have lit: Up and Down move it, Left and Right change what it holds, and past the last
     row is Back, where the light begins and where Enter has always gone. No light shows until one of them has moved it */
  let lit = 0, shown = false;
  const all = () => { for (const f of sync) f(); rows.forEach((r, i) => r.name.classList.toggle('is-on', shown && i === lit)); out.classList.toggle('pn-hot', shown && lit === rows.length); };
  const row = (label, step, take) => { const name = h('label', null, label); rows.push({ name, step, take }); return name; };
  const qb = ['Low', 'Medium', 'High'].map((t, i) => btn(null, t, () => { settings.quality = i; applySettings(true); say('ui_tick'); all(); }));
  add(grid, row('Quality', (d) => { const q = Math.min(2, Math.max(0, settings.quality + d)); if (q !== settings.quality) { settings.quality = q; applySettings(true); say('ui_tick'); } }), add(h('div', 'pn-seg'), ...qb));
  sync.push(() => qb.forEach((b, i) => b.classList.toggle('is-on', settings.quality === i)));
  const range = (label, key, lo, hi, fmt) => {
    const r = h('input', 'pn-range'), v = h('span', 'pn-setv');
    r.type = 'range'; r.min = String(lo); r.max = String(hi); r.step = '0.05';
    r.addEventListener('input', () => { const x = parseFloat(r.value); settings[key] = Math.min(hi, Math.max(lo, isFinite(x) ? x : DEF[key])); v.textContent = fmt(settings[key]); applySettings(true); });
    add(grid, row(label, (d) => { settings[key] = Math.min(hi, Math.max(lo, Math.round((settings[key] + d * 0.05) * 100) / 100)); applySettings(true); }), r, v);
    sync.push(() => { r.value = String(settings[key]); v.textContent = fmt(settings[key]); });
  };
  range('Mouse sensitivity', 'sens', 0.3, 2.5, (x) => x.toFixed(2) + '×');
  const ck = h('input', 'pn-check'), turn = () => { settings.invertY = !settings.invertY; applySettings(true); say('ui_tick'); }; ck.type = 'checkbox';
  ck.addEventListener('change', () => { settings.invertY = !!ck.checked; applySettings(true); say('ui_tick'); });
  add(grid, row('Invert Y', turn, turn), add(h('div', 'pn-seg'), ck));
  sync.push(() => { ck.checked = settings.invertY; });
  /* the battle music (Session 3450): the five written pieces, or the old music made as it goes, until he has chosen */
  const bm = ['New', 'Old'].map((t, i) => btn(null, t, () => { settings.battle = i ? 'old' : 'new'; applySettings(true); say('ui_tick'); all(); })), bflip = () => { settings.battle = settings.battle === 'old' ? 'new' : 'old'; applySettings(true); say('ui_tick'); };
  add(grid, row('Battle music', bflip, bflip), add(h('div', 'pn-seg'), ...bm));
  sync.push(() => bm.forEach((b, i) => b.classList.toggle('is-on', (settings.battle === 'old') === !!i)));
  range('Master volume', 'master', 0, 1, pct); range('Music', 'music', 0, 1, pct); range('Effects', 'sfx', 0, 1, pct);
  add(el, h('div', 'pn-h pn-c', 'Settings'), orn('✦'), grid, add(h('div', 'pn-sheetfoot'), out));
  return {
    el,
    show() { lit = rows.length; shown = false; all(); },
    key(e) {
      const r = rows[lit], up = e.code === 'ArrowUp', dn = e.code === 'ArrowDown';
      if (isEnter(e)) { if (!e.repeat) { if (r) { if (r.take) { r.take(); all(); } } else goBack(); } return true; }
      if (up || dn) { const to = Math.min(rows.length, Math.max(0, lit + (dn ? 1 : -1))); if (to !== lit || !shown) { lit = to; shown = true; say('ui_tick'); all(); } return true; }
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { if (r && shown) { r.step(e.code === 'ArrowRight' ? 1 : -1); all(); } return true; }
      return false;
    },
  };
};

// ---------------------------------------------------------------- the title, the death, the ending
// the game takes over from here: the leaf goes, and neither the pause nor the mouse is touched
function leave(ev, a) { hideAll(); G.emit('panel', null); leftAt = ev === 'respawn' ? 0 : performance.now(); G.emit(ev, a); }

/* What the game owes a name for (Michael, 21 Dec 2026: "Fine with A, especially if it's technically required"; it
   is: the piano's licence asks that its maker be named where the work is used). Read from the title; Session 3344.
   The typefaces’ own licence texts and copyright lines are beside the files (fonts/README.md; Session 3345) */
const CREDITS = { name: 'Credits', text: [
  'The piano heard on the glass is the Salamander Grand Piano, a Yamaha C5 recorded by Alexander Holm, used under the Creative Commons Attribution 3.0 Unported licence (creativecommons.org/licenses/by/3.0). Its notes are as he recorded them; a note between two of them is the nearer one played a little faster or slower.',
  'The piece is Erik Satie’s Gymnopédie No. 2 (1888), from the Mutopia Project’s edition, which is in the public domain. Every other sound in the game is made as it is played.',
  'The letters are EB Garamond, by the EB Garamond Project Authors (Georg Duffner and Octavio Pardo), and IM Fell English, the Fell types as cut again by Igino Marini, both under the SIL Open Font Licence, version 1.1.',
  'The world is drawn with three.js (the three.js authors, MIT licence).',
].join('\n\n') };

BUILD.title = () => {
  const el = h('div', 'pn-view pn-title'), lost = h('p', 'pn-tlost');
  const cont = btn('pn-link', 'Continue', () => leave('continue'));
  // a new game sets the telling before it aside (game/save.js): taking that one up puts the one in use in its place
  const kept = btn('pn-link pn-kept', '', () => { if (Save.swap()) leave('continue'); });
  /* a new game begins on the glass (game/opening.js; his A of 16 Dec 2026: "straight to the glass", the sheet retired).
     The sheet (BUILD.make, below) is no longer led to from here. It is still built with the title, so that its Begin is
     there for whatever begins a game on the hill without the glass (G.quick in dev.js, and the suites through it) */
  const fresh = btn('pn-link', 'New Game', () => leave('glass'));
  view('make');
  const sets = btn('pn-link', 'Settings', () => openPanel('settings'));
  const creds = btn('pn-link', 'Credits', () => openPanel('book', CREDITS));
  const items = menu(cont, kept, fresh, sets, creds);
  add(el, add(h('div', 'pn-tbox'), h('h1', null, 'The Old Gates'), orn('✦'), add(h('nav', 'pn-tmenu'), cont, kept, fresh, sets, creds), lost),
    h('p', 'pn-tfoot', buildTag()));
  return {
    el,
    // a save that cannot be continued is never passed over in silence: the reason stands under the menu, and it is not lost
    show(why) {
      const k = Save.look(), said = why === 'lost' ? Save.why || 'That telling could not be read.' : k.why;
      lost.textContent = said + (!said || k.state === 'none' ? '' : k.aside ? ' Begin a new game and it is set aside, in place of the one set aside before.' : ' Begin a new game and it is set aside, not destroyed.');
      lost.hidden = !said; cont.hidden = !!said || k.state !== 'ok';
      kept.hidden = !k.aside; kept.textContent = 'Take up the one set aside (' + k.aside + ')';
      light(items, cont.hidden ? fresh : cont);
    },
    back() {},
    key: (e) => menuKey(e, items),
  };
};

// index.html?jumps: every jump-in as a link (game/jumps.js). Each opens the game at one moment, on a save of its own.
BUILD.jumps = () => {
  const el = h('div', 'pn-view pn-title pn-jumps'), list = h('nav', 'pn-jlist'), miss = h('p', 'pn-tlost'), here = location.pathname;
  for (const id in JUMPS) { const a = h('a', 'pn-jump'); a.href = here + '?jump=' + id; add(list, add(a, h('span', 'pn-jname', JUMPS[id].name), h('span', 'pn-jwhat', JUMPS[id].what))); }
  const home = h('a', 'pn-link', 'To the title'); home.href = here;
  add(el, add(h('div', 'pn-tbox'), h('h1', null, 'Jump-ins'), orn('✦'), h('p', 'pn-epi', 'Each opens the game at one moment, on a save of its own. Yours is not touched.'), miss, list, home),
    h('p', 'pn-tfoot', buildTag()));
  return { el, show(bad) { miss.hidden = !bad; miss.textContent = bad ? 'There is no jump-in called “' + bad + '”. These are the ones there are.' : ''; }, key: () => false };
};

/* The character you make (backlog 1.1): the sheet between New Game and the waking. A name, what is laid on you, and
   which five of the ten skills are your majors. People, build and face have their place here and are not made yet.
   Every word on it is a first guess */
BUILD.make = () => {
  const el = h('div', 'pn-view pn-title pn-make'), field = h('input', 'pn-field'), ids = Object.keys(SKILLS);
  field.type = 'text'; field.maxLength = 18; field.value = 'Wanderer'; field.spellcheck = false; field.autocomplete = 'off'; field.setAttribute('aria-label', 'Your name');
  /* the majors follow what is laid on you until a skill is chosen by hand */
  let laid = 'sword', majors = majorsFor(laid), touched = false;
  /* the light the arrows move, as on the title's menu: over one of the three things, one of the ten skills, Begin or
     Back. Enter takes what is lit, and it begins on Begin, so Enter alone still begins. `from` is the column it came down from */
  const COLS = { laid: Object.keys(LAID).map((k) => 'laid:' + k), skill: ids.map((k) => 'skill:' + k), foot: ['begin', 'back'] };
  let lit = 'begin', from = 'skill';
  const things = h('div', 'pn-mlaid'), list = h('div', 'pn-mskills'), tally = h('p', 'pn-mtally');
  const short = () => { say('deny'); again(tally, 'is-short'); };
  const begin = () => { if (majors.length !== 5) { short(); return; } leave('newGame', { name: field.value.replace(/\s+/g, ' ').trim().slice(0, 18) || 'Wanderer', laid, majors: ids.filter((k) => majors.includes(k)) }); };
  const go = btn('pn-link pn-begin', 'Begin', begin), out = btn('pn-link', 'Back', () => openPanel('title'));
  const choose = (k) => { laid = k; if (!touched) majors = majorsFor(k); lit = 'laid:' + k; say('ui_tick'); draw(); };
  const toggle = (k) => { const on = majors.includes(k); lit = 'skill:' + k; if (!on && majors.length >= 5) { short(); draw(); return; } touched = true; majors = on ? majors.filter((q) => q !== k) : [...majors, k]; say('ui_tick'); draw(); };
  const pick = (id) => { if (id === 'begin') begin(); else if (id === 'back') out.click(); else if (id.startsWith('laid:')) choose(id.slice(5)); else toggle(id.slice(6)); };
  function draw() {
    clear(things); clear(list);
    for (const k in LAID) {
      const b = btn('pn-jump' + (k === laid ? ' is-sel' : '') + (lit === 'laid:' + k ? ' is-on' : ''), null, () => choose(k)); b.dataset.id = k;
      add(things, add(b, h('span', 'pn-jname', LAID[k].name), h('span', 'pn-jwhat', ITEMS[LAID[k].weapon].desc)));
    }
    for (const k of ids) {
      const on = majors.includes(k), used = LAID[laid].skill === k;
      const b = btn('pn-mskill' + (on ? ' is-major' : '') + (lit === 'skill:' + k ? ' is-on' : ''), null, () => toggle(k)); b.dataset.id = k;
      add(list, add(b, h('span', 'pn-mname', SKILLS[k].name + (used ? ' ❦' : '')), h('span', 'pn-mkind', on ? 'major' : 'minor'), h('span', 'pn-mnum', String(on ? START.major : START.minor))));
    }
    go.classList.toggle('is-on', lit === 'begin'); out.classList.toggle('is-on', lit === 'back');
    tally.textContent = majors.length === 5 ? 'Five chosen. ❦ is the skill of what is laid on you.' : majors.length + ' of five chosen. Choose ' + (5 - majors.length) + ' more.';
  }
  /* one step of the light. Down off the foot of a column is Begin; up off the head of one is the name */
  const move = (code) => {
    const col = lit.startsWith('laid:') ? 'laid' : lit.startsWith('skill:') ? 'skill' : 'foot', rows = COLS[col], i = rows.indexOf(lit), up = code === 'ArrowUp', dn = code === 'ArrowDown';
    if (col === 'foot') { if (up) lit = COLS[from][COLS[from].length - 1]; else if (!dn) lit = lit === 'begin' ? 'back' : 'begin'; }
    else if (dn) { if (i < rows.length - 1) lit = rows[i + 1]; else { from = col; lit = 'begin'; } }
    else if (up) { if (i > 0) lit = rows[i - 1]; else { field.focus(); field.select(); } }
    else if (col === 'laid' && code === 'ArrowRight') lit = COLS.skill[Math.min(i * 2, COLS.skill.length - 1)];
    else if (col === 'skill' && code === 'ArrowLeft') lit = COLS.laid[Math.min(i >> 1, COLS.laid.length - 1)];
    else return;
    say('ui_tick'); draw();
  };
  field.addEventListener('keydown', (e) => { if (isEnter(e)) { e.preventDefault(); begin(); } else if (e.code === 'ArrowDown') { e.preventDefault(); field.blur(); lit = COLS.laid[0]; say('ui_tick'); draw(); } });
  add(el, add(h('div', 'pn-tbox'), h('h1', null, 'Who Lies Here'), orn('✦'),
    add(h('div', 'pn-newname'), h('span', null, 'By what name?'), field),
    add(h('div', 'pn-mcols'),
      add(h('div', 'pn-mcol'), h('div', 'pn-gh', 'What is laid on you'), things,
        h('div', 'pn-gh', 'People, build and face'), h('p', 'pn-mhelp', 'Not made yet. Their place on this sheet is here.')),
      add(h('div', 'pn-mcol'), h('div', 'pn-gh', 'Your skills'),
        h('p', 'pn-mhelp', 'Five are your majors: they begin at ' + START.major + ' and are learned a quarter faster. The rest are your minors and begin at ' + START.minor + '. A rise in any of them counts toward your level.'), list, tally)),
    add(h('nav', 'pn-mfoot'), go, out)),
    h('p', 'pn-tfoot', buildTag()));
  draw();
  return {
    el,
    show() { lit = 'begin'; from = 'skill'; draw(); },
    key(e) { if (isEnter(e)) { if (!e.repeat) pick(lit); return true; } if (/^Arrow/.test(e.code)) { move(e.code); return true; } return false; },
  };
};

BUILD.death = () => {
  const el = h('div', 'pn-view pn-death');
  add(el, h('h1', null, 'You are dead'), btn('pn-link pn-late', 'Return to your last rest', () => leave('respawn')));
  return { el, show() {}, key(e) { if (isEnter(e) && !e.repeat && performance.now() - deathAt > 1300) { leave('respawn'); return true; } return false; } };
};

BUILD.ending = () => {
  const el = sheet('pn-ending'), ledger = h('div', 'pn-ledger');
  add(el, h('div', 'pn-h pn-c', 'The Road North'), orn('☙'),
    add(h('div', 'pn-text pn-c'), h('p', null, 'Here the telling pauses. The road to Ironhaven is not yet built.'), h('p', null, 'Ashenmoor, the vale and the North Door are yours to keep walking.')),
    ledger, add(h('div', 'pn-sheetfoot'), btn('pn-btn pn-hot', 'Keep wandering', closePanel)));
  return {
    el,
    show() {
      const c = S.c, w = S.w;
      clear(ledger);
      for (const [k, v] of [['Days passed', w.day], ['Foes felled', c.kills], ['Deaths', c.deaths], ['Level', c.level]]) add(ledger, dv(k, v == null ? 0 : v));
      add(ledger, h('p', 'pn-fate', w.sigil === 'seal' ? 'The ring was mended.' : w.sigil === 'tear' ? 'The ring was opened.' : 'The ring was left as it was.'));
    },
    key(e) { if (isEnter(e) && !e.repeat) { closePanel(); return true; } return false; },
  };
};

/* the lock's own game (ui/lock.js): opened with { id, tier, picks, snap(), done(opened, broke) } */
BUILD.lock = () => lockLeaf(h, closePanel);
BUILD.potions = () => potionsLeaf(h, closePanel);

// ---------------------------------------------------------------- opening and closing
const leafOf = (name) => (isTab(name) ? 'book' : name === 'book' ? 'read' : name);
function view(k) { if (!V[k]) { V[k] = BUILD[k](); V[k].el.hidden = true; floor.appendChild(V[k].el); } return V[k]; }
function hideAll() { for (const k in V) V[k].el.hidden = true; root.className = 'pn'; root.removeAttribute('data-panel'); cur = null; }

function openPanel(name, arg) {
  if (!root || !(isTab(name) || LEAVES.includes(name))) return;
  if (name === 'book' && !(arg && arg.text)) return;
  const prev = cur, k = leafOf(name);
  if (name === 'book') bookRet = isTab(prev) || prev === 'title' ? prev : prev === 'book' ? bookRet : null;
  if (name === 'settings' && prev !== 'settings') setRet = prev === 'pause' || prev === 'title' ? prev : null;
  if (name === 'death') deathAt = performance.now();
  const v = view(k);
  if (prev === 'lock' && name !== 'lock' && V.lock) V.lock.leave();
  for (const o in V) V[o].el.hidden = o !== k;
  cur = name;
  root.className = 'pn is-open' + (name === 'title' || name === 'make' || name === 'jumps' || (name === 'settings' && setRet === 'title') || (name === 'book' && bookRet === 'title') ? ' is-dark' : '') + (name === 'death' ? ' is-dead' : '');
  root.setAttribute('data-panel', name);
  v.show(isTab(name) ? name : arg);
  G.paused = true; Input.release();
  if (prev === null) say('ui_open'); else if (prev !== name) say('ui_page');
  if (prev !== name) G.emit('panel', name);
}
function closePanel() {
  if (!root || !cur || cur === 'title' || cur === 'make' || cur === 'death' || cur === 'jumps') return;
  if (cur === 'settings' && setRet === 'title') { openPanel('title'); return; }
  if (cur === 'book' && bookRet === 'title') { openPanel('title'); return; }
  const was = cur; hideAll();
  G.paused = false; if (!G.mouseFree) Input.capture(); say('ui_close'); G.emit('panel', null);
  if (was === 'lock' && V.lock) V.lock.leave();
}
// Esc, and every Back and Close: one step out of wherever this is
function goBack() {
  if (!cur || cur === 'death') return;
  if (cur === 'settings') { if (setRet) openPanel(setRet); else closePanel(); return; }
  if (cur === 'book') { if (bookRet) openPanel(bookRet); else closePanel(); return; }
  if (cur === 'title') { V.title.back(); return; }
  if (cur === 'make') { openPanel('title'); return; }
  if (cur === 'pause' && V.pause.back()) return;
  closePanel();
}

// what is carried, practised or written changed: redraw the open leaf once, after whatever changed it has finished
function refresh() { dirty = false; const v = cur && V[leafOf(cur)]; if (v && v.draw) v.draw(); }
function poke() { if (!cur || dirty) return; dirty = true; Promise.resolve().then(refresh); }

function onKey(e) {
  if (!cur) return;
  const tag = e.target && e.target.tagName;
  // the game's own key reader passes over anything typed into a field, so Esc from a field is answered here
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') { if (e.code === 'Escape') { e.target.blur(); goBack(); } return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const v = V[leafOf(cur)];
  if (v && v.key && v.key(e)) e.preventDefault();
}
/* The pad in a panel (his "as picked" of 10 Dec: "Every panel moved about by the stick or the pad and taken with a
   button, as the arrows and Enter do now"). Its cross or its left stick is the arrows, A is Enter and B is Esc, and each
   goes to the open leaf by the way a key does, so a leaf that answers the keys answers the pad and nothing is written
   twice. A lean that is held steps again after `first` and then every `next`, as a held key does (first guesses). A
   lean already held when a leaf opens waits to be let go, so the stick that was walking you does not move the light */
const PAD = { first: 0.4, next: 0.12 };
let padDir = '', padT = 0, padWait = false;
const padLean = () => (Input.navY > 0 ? 'ArrowDown' : Input.navY < 0 ? 'ArrowUp' : Input.navX > 0 ? 'ArrowRight' : Input.navX < 0 ? 'ArrowLeft' : '');
function padKey(code, repeat) {
  if (!cur) return;
  const a = document.activeElement, v = V[leafOf(cur)];
  /* the keys are in a field (the sheet's name): the step goes to the field, which knows how it is left. Any other thing
     that holds them (a slider the mouse took) lets them go */
  if (a && a.tagName === 'INPUT' && root.contains(a)) { if (a.type === 'text') { a.dispatchEvent(new KeyboardEvent('keydown', { code, cancelable: true })); return; } a.blur(); }
  if (v && v.key) v.key({ code, repeat, preventDefault() {} });
}
function padStep(dt) {
  const d = padLean();
  if (padWait) { padWait = d !== ''; padDir = ''; }
  else if (d !== padDir) { padDir = d; padT = PAD.first; if (d) padKey(d, false); }
  else if (d && (padT -= dt) <= 0) { padT = PAD.next; padKey(d, true); }
  if (Input.navTake) padKey('Enter', false);
}
// nothing opens by key before the game has begun, while someone is speaking, during the opening lines, or over a body
const mayOpen = () => G.started && !G.talking && !G.cinematic && !G.levelling /* the level's leaf is up (ui/levelup.js) */ && !(G.player && G.player.dead);
// the mouse was let go from outside: Esc under pointer lock never reaches the page as a key, and nor does a change of window
function onLock() {
  if (document.pointerLockElement || cur || G.paused || G.testing || G.mouseFree || !mayOpen()) return;
  autoAt = performance.now(); openPanel('pause');
}

export const Panels = {
  settings,
  get current() { return cur; },
  get figure() { return V.book ? V.book.figure.state : null; },
  get thing() { return V.shop ? V.shop.thing.state : null; },
  /* for a check: the pack's figure ('figure') or the shop's thing ('thing') drawn once by itself, whatever G.noDraw
     says; a promise of whether it reached the page (ui/figure.js, picture; Session 3405) */
  picture(which) { const f = which === 'thing' ? V.shop && V.shop.thing : V.book && V.book.figure; return f ? f.picture() : Promise.resolve(false); },
  get lock() { return V.lock ? V.lock.state : null; },
  init(el) {
    if (root) return;
    root = h('div', 'pn'); root.id = 'panels'; root.innerHTML = DEFS;
    floor = h('div', 'pn-stage');
    add(root, h('div', 'pn-dim'), floor);
    (el || document.body).appendChild(root);
    for (const ev of ['inv', 'skills', 'journal', 'quest']) G.on(ev, poke);
    addEventListener('keydown', onKey);
    document.addEventListener('pointerlockchange', onLock);
    // a clicked button keeps no focus: the keys belong to the leaf, not to whatever was last pressed
    root.addEventListener('click', () => { const a = document.activeElement; if (a && a.tagName === 'BUTTON') a.blur(); });
    root.addEventListener('contextmenu', (e) => { if (!e.target || e.target.tagName !== 'INPUT') e.preventDefault(); });
    loadSettings(); applySettings(false);
  },
  open: openPanel,
  close: closePanel,
  toggle(name) { if (cur === name) closePanel(); else openPanel(name); },
  update(dt) {
    if (!root) return;
    // Continue or Begin was chosen and no game began (a save that would not read): the title comes back
    if (leftAt) { if (G.started || cur) leftAt = 0; else if (performance.now() - leftAt > 1500) { leftAt = 0; openPanel('title', 'lost'); } }
    if (cur) {
      // a leaf lies open: the world waits and the mouse is free, whatever else was closed around it
      if (!G.paused && cur !== 'title' && cur !== 'make' && cur !== 'death') G.paused = true;
      if (Input.locked) Input.release();
    }
    const esc = Input.pressed('pause') && performance.now() - autoAt > 350, open = !!cur;
    if (cur) { padStep(dt); folds(root); } else padWait = padLean() !== '';
    if (cur) {
      if (esc || Input.navBack) goBack();
      else if (G.started && isTab(cur)) { for (const t of TABS) if (Input.pressed(t)) { if (t === cur) closePanel(); else openPanel(t); break; } }
      if (cur === 'map' || cur === 'inventory') V.book.tick(dt);
      if (cur === 'shop') V.shop.tick(dt);
      if (cur === 'pause') V.pause.tick(dt);
      if (cur === 'lock') V.lock.tick(dt);
    } else if (mayOpen()) {
      if (esc && G.rest && G.rest.on) { /* Esc is one step out of a rest's leaf, which answers the key itself (game/rest.js) */ } else if (esc) openPanel('pause');
      else if (!G.opening) for (const t of TABS) if (Input.pressed(t)) { openPanel(t); break; }   /* no book on the glass: there is nothing in it yet */
    }
    if (cur !== 'inventory' && V.book) V.book.figure.rest();
    if (cur !== 'shop' && V.shop) V.shop.thing.rest();
    if (open || cur) Input.eatPad();
  },
};
