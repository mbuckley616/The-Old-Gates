// The book that lies over the game. Pack, character, journal and map are one bound volume with ribbons along its head;
// the shop's ledger, a page being read, the pause, the settings, the title, the death and the ending are loose leaves.
// Every leaf is built once, on its first opening; after that only its words are changed.
import { G, say } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { ATTRS, ORDER, gives, harmOf, attrK } from '../game/attrs.js';
const HARM_OF = { might: 'swords, axes, maces', fin: 'bows, daggers', will: 'staff, wand' };
import { isOpen } from '../game/loot.js';
import { S, ITEMS, rarity, RARITY, CARVED, SKILLS, LAID, START, majorsFor, FIST, need, levelCost, levelDue, harmK, armourK, skill, count, give, take, earn, pay, equip, useItem, cannot, FLASK, MEND, price, flag, dateLine, gain, WORN, HEAVY, slotOf, dressed, dmgOf, blowsLeft, warmth, fedBy, setFoot } from '../game/state.js';
import { QUESTS, stage, active, objective, SPELLS, SHOPS } from '../game/quests.js';
import { MOVES, handOf } from '../game/moves.js';
import { SIZE, PLACES } from '../world/land.js';
import { REGIONS, regionOf } from '../world/regions.js';
import { mapOf, LETTERED } from '../world/mapmarks.js';
import { inkOf } from './mapink.js';   /* a region's map, drawn from its definition (Session 3492) */
import { HOUSES, SITES, FOLK, MARKS } from '../world/layout.js';
import { LATE } from '../game/late.js';
import { Save } from '../game/save.js';
import { makeFigure, makeThing, seenAs } from './figure.js';
import { Thumbs } from './thumbs.js';   /* the lists' small pictures (Session 3622), on a line of its own */
import { alike as harmAlike } from '../game/weakness.js';
import { lockLeaf } from './lock.js';
import { rentLeaf, chestLeaf } from './lodging.js';   /* a rented room's two pages: its rent and its chest (Session 3599), on a line of its own */
import { horseLeaf } from './horsepage.js';   /* the page at a stall where a horse is for sale (Session 3578), on a line of its own */
import { journalSpread } from './journal.js';   /* the journal's four chapters (Session 3594), on a line of its own */
import { potionsLeaf } from './potions.js';   /* the page "Modify potions" (Session 3458), on a line of its own */
import { dayShort } from '../game/calendar.js';
import { registerLeaf } from './register.js';   /* the register of saves (Session 3598), on a line of its own */
import { challengeLeaf } from './challenge.js';   /* the challenge's five steps (Session 3598), on a line of its own */
import { Picture } from '../game/picture.js';
import { held, chosen, nameOf, healK, BREWS } from '../game/brew.js';

const TABS = ['inventory', 'character', 'journal', 'map'];
const TAB = { inventory: ['Inventory', 'I', 'pack'], character: ['Character', 'K', 'person'], journal: ['Journal', 'J', 'quill'], map: ['Map', 'M', 'map'] };
const LEAVES = ['shop', 'book', 'pause', 'settings', 'title', 'make', 'death', 'ending', 'horse', 'jumps', 'lock', 'potions', 'rent', 'store', 'register', 'challenge'];
const HALF = SIZE / 2, GATE = PLACES.gate || { x: 60, z: -436 };
const DEF = { quality: 1, sens: 1, master: 0.8, music: 0.6, sfx: 0.9, invertY: false, battle: 'new', loading: true /* a page to read over a long wait (ui/loading.js; Session 3961) */, marks: false, quests: true, doors: true /* the marks in the world and the signs over doors (ui/worldmarks.js; Session 3977) */, voices: true, plain: false /* a written thing in plain letters (ui/openbook.js; Session 3922) */ };
const settings = { ...DEF };

/* what is held and hung down the left of the Worn list, what is worn down the right (his A of 11 Dec 2026: "The pack's
   Worn list gains three places, labelled Head, Hands and Legs") */
const WARDS = { hush: 'crouched, you are heard half as far', fall: 'a fall hurts half as much', well: 'a drink gives back a quarter of your magicka' };
const SLOTS = [['weapon', 'Weapon'], ['head', 'Head'], ['shield', 'Off hand'], ['body', 'Armour'], ['charm', 'Charm'], ['hands', 'Hands'], ['cloak', 'Cloak'], ['legs', 'Legs']];
const GROUPS = [['weapon', 'Weapons'], ['shield', 'Shields & Torches'], ['body', 'Armour'], ['charm', 'Charms'], ['potion', 'Potions & Food'], ['herb', 'Herbs'], ['book', 'Books'], ['quest', 'Quest'], ['misc', 'Other']];
const KIND = { ammo: 'Arrow', weapon: 'Weapon', shield: 'Shield', torch: 'Torch', body: 'Armour', head: 'Armour', hands: 'Armour', legs: 'Armour', charm: 'Charm', cloak: 'Cloak', potion: 'Draught', flask: 'Refills when you rest', food: 'Food', herb: 'Herb', book: 'Book', quest: 'Quest item', misc: 'Sundry' };
const CONTROLS = [
  ['W A S D', 'move'], ['Mouse', 'look'], ['Shift', 'sprint'], ['Ctrl', 'sneak'], ['Space', 'jump'], ['Q or Left Alt', 'roll (backstep when standing)'],
  ['Left click', 'strike (three in a chain)'], ['Hold left click', 'heavy blow (hold longer for more)'],
  ['Right click', 'guard; raise it just as a blow lands to turn it aside'], ['Tab or middle click', 'lock on to an enemy'], ['Flick the mouse', 'locked on: the next one that way (or the key above Tab)'], ['X', 'put your weapon away, or draw it'],
  ['E', 'speak, take, use'], ['Hold E', 'whistle for your horse, with nothing in reach'], ['R', 'drink from the flask'], ['F', 'cast your spell'], ['4 2', 'which spell is on F, by its number'], ['P', 'your powers and spells'], ['I K J M', 'pack, character, journal, map'], ['Esc', 'pause'],
];
/* The same list for a pad: shown from the press of a pad's button until a key or the mouse is pressed (Input.pad). One
   list that follows what was last used, and the rows are his (his A of 15 Dec 2026). The letters are an Xbox pad's */
const PAD_CONTROLS = [
  ['Left stick', 'move'], ['Right stick', 'look'], ['Press the left stick', 'sprint'], ['Up on the cross', 'sneak'], ['A', 'jump'], ['B', 'roll (backstep when standing)'],
  ['RB', 'strike (three in a chain)'], ['Hold RB, or RT', 'heavy blow (hold longer for more)'],
  ['LB', 'guard; raise it just as a blow lands to turn it aside'], ['Press the right stick', 'lock on to an enemy'], ['Flick the right stick', 'locked on: go to the next one on that side'], ['Down on the cross', 'put your weapon away, or draw it'],
  ['X', 'speak, take, use'], ['Hold X', 'whistle for your horse, with nothing in reach'], ['Y', 'drink from the flask'], ['LT', 'cast your spell'], ['Left on the cross', 'the next spell'], ['Right on the cross', 'your powers and spells'], ['View', 'pack; left and right turn to the character, the journal and the map'], ['Menu', 'pause'],
];
// name, x, z, how it sits by its point, and the turn of a name that follows a road or a river
const LABELS = [
  ['Ashenmoor', -40, 150, 'lb-town lb-nw'], ['The North Door', 60, -436, 'lb-n'], ['The Greywood', 240, -230, 'lb-wood'], ['The Old Watchtower', 540, -130, 'lb-s'],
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

let root = null, floor = null, cur = null, bookRet = null, setRet = null, regRet = null, dirty = false, autoAt = -1e9, deathAt = 0, leftAt = 0;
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
/* how rare a thing is, as the pages show it (Session 3909; the ladder is `rarity`, game/state.js, and each step's look ui/panels.css): the rarest
   first among things of a kind, the step's class on whatever names a thing, and its one word where a thing is shown large. The commonest has none of it */
const byRank = (a, b) => rarity(b) - rarity(a) || byName(a, b);
const ranked = (el, id) => { const r = id && ITEMS[id] ? rarity(id) : 0; for (let i = 1; i < RARITY.length; i++) el.classList.toggle('is-r' + i, i === r); return el; };
const rankWord = (id) => { const r = rarity(id); return r ? RARITY[r].word : ''; };
const paras = (t) => String(t || '').split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
const isEnter = (e) => e.code === 'Enter' || e.code === 'NumpadEnter';
const isTab = (n) => TABS.includes(n);
const worn = (id) => Object.values(S.c.equip || {}).includes(id);
const isSlot = (t) => t === 'weapon' || t === 'shield' || t === 'torch' || t === 'charm' || WORN.includes(t);
const groupOf = (it) => (it.type === 'food' ? 'potion' : it.type === 'ammo' ? 'weapon' : it.type === 'torch' ? 'shield' : WORN.includes(it.type) ? 'body' : GROUPS.some((q) => q[0] === it.type) ? it.type : 'misc');
const nameCell = (name, note, id) => { const s = h('span', 'pn-nm', name); if (id && rarity(id)) add(s, h('i', 'pn-rk')); if (note) add(s, h('i', 'pn-qty', note)); return s; };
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
const place = (el, x, z) => { el.style.left = ((x + HALF) / SIZE * 100).toFixed(2) + '%'; el.style.top = ((z + HALF) / SIZE * 100).toFixed(2) + '%'; el.classList.toggle('is-east', x > HALF * 0.35); /* a sign's name goes to its left there, or the sheet's edge cuts it */ };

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
    out.push(['In your hand', Math.round(dmg * harmK(lv) * attrK(S.c.attrs, it)) /* (and the attribute that feeds it, as the blow has it: `recalc`, state.js; Session 3776) */ + ' (' + SKILLS[sk].name + ' ' + lv + ')']);
    /* and how much of the charge is left, as a bar and as blows of the whole: "There is no way to tell how much charge is
       left, even in the inventory menu" (his note of 16 Dec 2026 on Session 3253's card; Session 3319) */
    if (it.charge) out.push([it.charge.row, blowsLeft(id) > 0 ? 'warm' : 'cold', 0, '', { left: blowsLeft(id), full: it.charge.full }]);
    if (it.word && CARVED[it.word]) out.push(['Cut with', CARVED[it.word].name + ', “' + CARVED[it.word].gloss + '”']);
    out.push(['Harms by', HARM[handOf(it).harm || 'edge']]);
    /* what it leaves the other hand free for: a thing of both hands leaves a shield slung */
    out.push(['Held in', handOf(it).two ? 'both hands' : 'one hand']);
    if (FAMILY[handOf(it).name]) out.push(['Handles as', FAMILY[handOf(it).name]]);
    /* what a better staff or wand does otherwise than the old, in place of more harm (state.js, `casts`; Session 3591) */
    if (it.casts) { const q = it.casts, off = (v) => Math.round(Math.abs(v - 1) * 100) + '%'; if (q.wide) out.push(['A held cast', 'bursts ' + off(q.wide) + ' wider']); if (q.far) out.push(['Its light flies', off(q.far) + ' faster and further']); if (q.cost) out.push(['A held cast', 'costs ' + off(q.cost) + ' less magicka']); if (q.gather) out.push(['A held cast', 'is ready ' + off(1 - (1 - q.gather) * 0.5 / (MOVES.bolt.hold + 0.5)) + ' sooner']); /* (of the whole of it: the hand's own wind-up, and then the half second it takes to fill) */ }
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
    /* where the cold is a rule, what it is worth against it (game/coldland.js; Session 3988) */
    if (G.cold && G.cold.rule()) { const k = G.cold.warmthOf(id), was = G.cold.warmthOf(S.c.equip[it.type]); out.push(['Warmth', k > 0 ? '+' + k : 'none', mine(it.type) ? 0 : k - was, '']); }
    /* a heavy piece says what it costs, as a shield says what it saves (a first guess at the words) */
    if (it.heavy) out.push(['Rolling costs', '+' + Math.round(HEAVY * 100) + '% stamina']);
    /* a cloak that holds a charge: what it does while warm, and how much is left (Session 3640) */
    if (it.charge) out.push(['While warm', WARDS[it.ward] || it.does || ''], [it.charge.row, blowsLeft(id) > 0 ? 'warm' : 'cold', 0, '', { left: blowsLeft(id), full: it.charge.full }]);
  } else if (it.type === 'charm') {
    const o = other('charm');
    for (const [k, label] of [['hp', 'Health'], ['stam', 'Stamina']]) { const a = it[k] || 0, b = o ? o[k] || 0 : 0; if (a || b) out.push([label, '+' + a, mine('charm') ? 0 : a - b]); }
  } else {
    if (it.into) out.push(['Goes into', it.into]);
    if (G.cold && G.cold.rule() && G.cold.eases(id)) out.push(['Warms you', G.cold.eases(id) > 30 ? 'a great deal' : 'a little']);   /* (Session 3988) */
    if (it.heal) out.push(['Mends', it.heal + ' health over ' + MEND.secs + ' seconds'], ['Stopped by', 'any blow you take']);
    if (it.warm) out.push(['Keeps you warm', 'for ' + Math.round(it.warm / 60) + ' minutes: swimming fast tires you half as much, and a breath lasts a third longer']);
    if (it.stam) out.push(['Restores', it.stam + ' stamina']);
  }
  /* a treasure says what it does, and how much is left in it (Session 3859; a cloak has said so already, and a weapon's bar is with its harm) */
  if (it.does && it.type !== 'cloak') { out.push([it.charge ? 'While warm' : 'Worn', it.does]); if (it.charge && it.type !== 'weapon') out.push([it.charge.row, blowsLeft(id) > 0 ? 'warm' : 'cold', 0, '', { left: blowsLeft(id), full: it.charge.full }]); }
  if (it.value) out.push(['Worth', it.value + ' gold']);
  return out;
}
function statRow([label, val, d, unit, m]) {
  const v = h('span', 'pn-num', String(val));
  if (m) { const fill = h('i'); fill.style.width = (100 * m.left / m.full).toFixed(1) + '%'; add(v, add(h('span', 'pn-meter' + (m.left > 0 ? '' : ' is-cold')), fill), h('span', 'pn-left', m.left + ' / ' + m.full)); }
  if (d) add(v, h('em', d > 0 ? 'pn-up' : 'pn-down', '(' + sgn(d, unit) + ')'));
  return dv(label, v);
}
/* on a card, which is small: a treasure leaves out what any other of its kind says as well, so that what it alone does is read whole (Session 3909) */
const statLine = (id) => stats(id).filter((s) => s[0] !== 'Worth' && !(ITEMS[id].does && (s[4] || s[0] === 'Harms by' || s[0] === 'Held in'))).map(([l, v, d, u]) => l + ' ' + v + (d ? ' (' + sgn(d, u) + ')' : '')).join(' · ');

// ---------------------------------------------------------------- the pack
const FADE = 0.25;
function invSpread() {
  const el = h('section', 'pn-spread'), L = h('div', 'pn-page pn-l'), R = h('div', 'pn-page pn-r'), list = h('div', 'pn-scroll pn-list');
  const dName = h('div', 'pn-h'), dType = h('div', 'pn-meta'), dDesc = h('p', 'pn-desc'), dStats = h('div', 'pn-stats'), dActs = h('div', 'pn-acts'), dTell = h('p', 'pn-tell');
  const foot = h('p', 'pn-foot'), wornEl = h('div', 'pn-worn'), slots = {}, gold = h('span', 'pn-num'), figure = makeFigure(), stand = makeThing(), withEl = h('div', 'pn-with');
  let alone = false, since = 9;   /* whether the thing by itself is on the stand, and how long since that changed */
  let order = [], sel = null, at = 0, acts = [];

  /* you, in what you wear and with the chosen thing on you or in your hand, though it is not yet worn (his C of
     14 Dec 2026; ui/figure.js). A thing that has no place on you to be seen (a draught, a letter, a charm at the throat,
     the flask) stands there by itself instead, turning (his word of 25 Dec 2026, "every item needs to be shown when
     it's selected"; Session 3622). A chosen weapon is out and in
     the hand; with anything else worn chosen yours rides where it rides. A thing for the off hand is shown there even when
     what you hold takes both hands, and the weapon is left out of the figure so that it can be */
  function dress() {
    const p = G.player, it = ITEMS[sel], slot = it ? slotOf(it) : null, q = { ...S.c.equip }; if (!p) return;
    const seen = slot && slot !== 'charm' ? null : seenAs(sel, p.base), was = alone; alone = !!seen; if (alone !== was) since = 0;
    withEl.classList.toggle('is-alone', alone); if (seen) { stand.show(seen); return; }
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
    else if (it.type === 'potion' || it.type === 'food') { if (it.heal || it.stam) out.push([it.type === 'potion' || it.drink ? 'Drink' : 'Eat', () => consume(id)]); }
    else if (it.type === 'book') out.push(['Read', () => { (S.c.read || (S.c.read = {}))[id] = true; openPanel('book', it); }]);
    /* an ember names what it would feed, and the button is dead while that thing is full; with nothing to feed there is none */
    else if (it.feeds) { const t = fedBy(); if (t) out.push([ITEMS[t].charge.feed, warmth(t) < 1 ? () => useItem(id) : null]); }
    if (id === 'strongbox' && flag('corwin_lied')) out.push(['Force the lock', force]);
    return out;
  }
  function detail() {
    const it = ITEMS[sel];
    clear(dStats); clear(dActs); acts = []; dress(); ranked(dName, sel); dTell.textContent = ''; dTell.classList.remove('is-why', 'is-go');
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
    dType.textContent = (KIND[it.type] || 'Sundry') + (rankWord(sel) ? ' · ' + rankWord(sel) : '') + (n > 1 ? ' · ' + n + ' carried' : '') + (worn(sel) ? ' · worn' : '') + (it.type === 'book' && !(S.c.read && S.c.read[sel]) ? ' · unread' : '');
    dDesc.textContent = [it.desc, G.sellers && G.sellers.wantedLine(sel)].filter(Boolean).join(' ');   /* and where it sells well, if it is carried to be sold (game/wares.js; Session 3937) */
    for (const s of stats(sel)) add(dStats, statRow(s));
    acts = actionsFor(sel);
    acts.forEach(([label, fn], i) => { const b = btn('pn-btn' + (i || !fn ? '' : ' pn-hot'), label, fn); b.disabled = !fn; add(dActs, b); });
    /* why it cannot be used, said before it is tried: food on one unhurt */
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
    if (G.player) { const p = G.player, r = h('div', 'pn-row pn-flask'); r.dataset.id = FLASK.id; add(list, h('div', 'pn-gh', 'Flask'), add(r, h('span', 'pn-mk', ''), Thumbs.pic(h, FLASK.id), nameCell(FLASK.name, p.flasks + ' / ' + p.flaskMax), h('span', 'pn-val', '—'))); order.push(FLASK.id); }
    for (const [type, label] of GROUPS) {
      const ids = S.c.inv.map((q) => q[0]).filter((id) => ITEMS[id] && groupOf(ITEMS[id]) === type).sort(byRank);
      if (!ids.length) continue;
      add(list, h('div', 'pn-gh', label));
      for (const id of ids) {
        const it = ITEMS[id], n = count(id), r = ranked(h('div', 'pn-row'), id); r.dataset.id = id;
        add(list, add(r, h('span', 'pn-mk', worn(id) ? '❦' : ''), Thumbs.pic(h, id, G.player && G.player.base), nameCell(it.name, n > 1 ? '×' + n : '', id), h('span', 'pn-val', it.value ? String(it.value) : '—')));
        order.push(id);
      }
    }
    if (!S.c.inv.length) add(list, h('p', 'pn-none', 'You carry nothing.'));
    if (!order.includes(sel)) sel = order.length ? order[Math.min(at, order.length - 1)] : null;
    at = Math.max(0, order.indexOf(sel));
    mark(list, sel); detail();
    for (const [slot] of SLOTS) { if (!slot) continue; const id = S.c.equip[slot], [row, v] = slots[slot], it = id && ITEMS[id]; row.classList.toggle('is-none', !it); v.textContent = it ? it.name : 'nothing'; ranked(row, id); }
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
  add(L, add(h('div', 'pn-head'), h('span', 'pn-h', 'The Pack'), h('span', 'pn-colh', 'worth')), rule(), list, foot);
  add(R, add(h('div', 'pn-detail'), dName, dType, rule(), dDesc, add(withEl, add(h('div', 'pn-what'), add(h('div', 'pn-scroll'), dStats), dTell), figure.el, stand.el, dActs)), h('div', 'pn-h2', 'Worn'), wornEl,
    add(h('div', 'pn-purse'), h('b', null, 'Purse'), add(h('span', 'pn-gold'), ico('coin'), gold)));
  add(el, L, R);
  return {
    el, draw, figure, stand, words: () => { foot.textContent = (Input.pad ? 'A' : 'Enter, or a second click,') + ' uses, wears or reads what is chosen.'; if (sel === FLASK.id) detail(); },
    /* the one that has gone is turned a moment longer, while it fades (ui/panels.css, .pn-with), and then is still */
    tick(dt) { since += dt; if (!alone || since < FADE) figure.tick(dt); if (alone || since < FADE) stand.tick(dt); else if (stand.state.on) stand.rest(); Thumbs.tick(); },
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
  const page = h('div', 'pn-scroll pn-list'), wkey = h('span'), grow = h('div', 'pn-grow'), more = h('small'), word = h('div', 'pn-word'), sk = {};
  /* the list is laid out as this character's book has it: the majors, the minors, and whatever is neither */
  const heads = [h('div', 'pn-gh', 'Major skills'), h('div', 'pn-gh', 'Minor skills'), h('div', 'pn-gh', 'Other skills')]; let laid = null;
  /* the five attributes and what each has given (game/attrs.js; Session 3457), and the way to the level's leaf while points are owed */
  const attrs = h('div', 'pn-attrs'), at = {}, place = btn('pn-btn pn-hot', 'Place your points', () => { if (G.player && S.c.points > 0 && G.levelUp) { closePanel(true); G.levelUp.open('sheet'); } else say('deny'); });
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
  add(L, add(page, name, sub, orn('❦'), vitals, dv('Damage', harm), dv('Armour', arm), grow, h('div', 'pn-h2', 'Attributes'), attrs, word));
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
    const ab = sp && sp.kind === 'gate' && G.gatecast ? G.gatecast.about(c.spell) : null;   /* a great gate's: what it does at this Arcana, and what the next step brings (game/gatecast.js; Session 3933) */
    if (ab) add(clear(word), h('div', 'pn-h2', 'Spell'), add(h('div', 'pn-wname'), h('b', null, sp.name), h('i', null, '“' + sp.gloss + '”'), wkey), h('p', 'pn-desc', [sp.desc, ab.now, ab.way, ...ab.got].join(' ')), ab.next ? h('p', 'pn-desc', 'At Arcana ' + ab.next.at + ': ' + ab.next.say) : null, dv('Cost', Math.round(p && p.spell ? p.spell.cost : sp.cost) + ' magicka'));
    else if (sp) add(clear(word), h('div', 'pn-h2', 'Word of Power'), add(h('div', 'pn-wname'), h('b', null, sp.name), h('i', null, '“' + sp.gloss + '”'), wkey), h('p', 'pn-desc', sp.desc), dv('Cost', sp.cost + ' magicka'));
    for (const id in sk) {
      const s = (c.skills && c.skills[id]) || [0, 0], o = sk[id], full = s[0] >= 100;
      o.lv.textContent = s[0]; o.bar.style.width = (full ? 100 : sat(s[1] / need(s[0])) * 100).toFixed(1) + '%';
      o.xp.textContent = full ? 'mastered' : '';
      for (const q of o.perks) { const got = s[0] >= q.lvl; q.row.classList.toggle('is-got', got); q.when.textContent = got ? '❦' : 'at ' + q.lvl; }
    }
  }
  /* the arrows roll both pages: the left one, which on a low screen holds more than is seen, goes with the right. And Enter
     (a pad's A) is the one button there is, while points are owed: nothing but the mouse could press it (Session 3776) */
  return { el, draw, words() { wkey.textContent = Input.pad ? '(LT)' : '(F)'; place.textContent = 'Place your points' + (Input.pad ? ' (A)' : ' (Enter)'); }, key(e) {
    if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { const d = e.code === 'ArrowDown' ? 56 : -56; skills.scrollTop += d; page.scrollTop += d; return true; }
    if (isEnter(e) && !e.repeat && S.c.points > 0) { place.click(); return true; }
    return false;
  } };
}

// ---------------------------------------------------------------- the map
/* The map is of the region you are in, drawn from that region's definition (ui/mapink.js; Session 3492), and the page
   turns between the regions you have set foot in (`S.c.been`), the one you are in first. What only the vale's sheet
   has is here: its houses and the signs of its sites, its names (`LABELS`), and how its page says where you stand.
   Another region's names and signs are its builders' marks (world/mapmarks.js) */
function valeInk(g, X, k) {
  const INK = 'rgba(46,28,12,.9)', PAPER = 'rgba(232,214,170,.9)';
  const site = (name, fn2) => { const p = SITES[name]; if (p) fn2(X(p.x), X(p.z)); };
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
}
function valeWhere(p) {
  let best = null, bd = 1e9;
  for (const [text, x, z, r] of NEAR) { const d = Math.hypot(p.pos.x - x, p.pos.z - z) / r; if (d < bd) { bd = d; best = text; } }
  if (bd <= 1) return 'You stand ' + best + '.';
  const a = Math.atan2(p.pos.z - 150, p.pos.x + 40);
  return 'You are abroad in the vale, ' + WINDS[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8] + ' of Ashenmoor.';
}
const EXTRA = { vale: { ink: valeInk, where: valeWhere, labels: LABELS } };
Object.assign(mapOf('vale'), { title: 'The Vale', sub: 'Ashenmoor, the Greywood and the North Door', abroad: 'in the vale', rooms: { '*': [GATE.x, GATE.z, 'Within the North Door'] } });
Object.assign(mapOf('sea'), { title: 'The Sea', sub: 'Three islands, and what has been found between them', abroad: 'at sea' });   /* its sheet is the chart (ui/seachart-ink.js; Session 3858) */
G.on('region', (id) => setFoot(id));
/* a region's sheet is inked when it is first turned to, wherever you are by then (`inkOf`). It was inked as you left, while
   its land was loaded, which cost each way out of a region a third of a second, map or no map (Session 3587) */
const SIDE = { n: 'lb-n', s: 'lb-s', e: 'lb-e', w: 'lb-w', nw: 'lb-nw' };

/* the signs of a found rest point, on the sheet and in its key: a standing stone with its light, and a bed (Session 3518) */
const REST_SIGN = { ship: "<svg viewBox='-10 -11 20 20' aria-hidden='true'><path class='st' d='M-8.5 3H8.5Q7 7.5 3.8 7.5H-5Q-7.6 7.5-8.5 3Z'/><path class='fl' d='M-.6 1.6V-10H.6V1.6ZM1.4-8.6Q6.6-5.4 5.8.6H1.4ZM-1.4-7.6Q-6.2-4.6-5.6.6H-1.4Z'/></svg>", wind: "<svg viewBox='-12 -30 24 60' aria-hidden='true'><path d='M0-28 5-17 1.2-18.4V18L5 24V29L0 23.6-5 29V24L-1.2 18V-18.4L-5-17Z'/></svg>" /* the chart's (Session 3858) */, horse: "<svg viewBox='-8 -10 16 18' aria-hidden='true'><path class='st' d='M-4.6 7.4C-4.8 2.6-3.6-2.6.2-5.6L.6-8.6 2.2-6.4C4-5.4 5.4-2.6 6.4.4 6.6 1.6 5 2.6 3.8 1.8L1.4.6C1 2.8 3 4.6 3.2 7.4Z'/></svg>" /* your horse (Session 3578) */, shrine: "<svg viewBox='-8 -10 16 18' aria-hidden='true'><path class='st' d='M-3.2 7V-1.5Q-3.2-5 0-5Q3.2-5 3.2-1.5V7Z'/><path class='fl' d='M0-9.6Q2.6-6.6 1.4-4.4Q.9-3.2 0-3.2Q-.9-3.2-1.4-4.4Q-2.6-6.6 0-9.6Z'/></svg>", bed: "<svg viewBox='-9 -8 18 14' aria-hidden='true'><path class='st' d='M-7.5 4.5V-5.5H-6V-.5H6.5Q7.5-.5 7.5.5V4.5H6V2.6H-6V4.5Z'/><path class='fl' d='M-5.2-.9V-2.6Q-5.2-3.6-4.2-3.6H-2.2Q-1.2-3.6-1.2-2.6V-.9Z'/></svg>" };
/* the map opened at one thing the journal points to: { x, z, zone, name } (Session 3594). It is pointed at until the map is left */
let aim = null;
function showOnMap(at) { aim = at; openPanel('map'); }
function mapSpread() {
  const el = h('section', 'pn-spread pn-mapsp'), map = h('div', 'pn-map'), marks = h('div', 'pn-marks');
  const you = h('div', 'pn-you'), inside = h('span', 'pn-lab lb-s lb-inside'), wait = h('p', 'pn-wait', 'The ink is drying…');
  const where = h('p', 'pn-where'), errands = h('div', 'pn-scroll pn-list pn-errands'), keyEl = h('div', 'pn-key'), title = h('div', 'pn-h'), sub = h('div', 'pn-meta'), turn = h('div', 'pn-regs');
  const sheets = {};
  const turnKey = h('span', 'pn-regkey');
  /* what is written on this sheet that Enter, or A, points to one after another: an errand's row and its star, then each sign with its name. The mouse has only to point (Session 3779) */
  let named = [], at = -1;
  function pointTo(i) { if (named[at]) for (const e of named[at]) e.classList.remove('is-hot'); offSpot(); at = i; if (!named[at]) return; if (named[at].spot) bySpot(named[at].spot, named[at][0]); for (const e of named[at]) e.classList.add('is-hot'); const r = named[at][0]; if (r.parentNode === errands) r.scrollIntoView({ block: 'nearest' }); }
  /* the slip beside a place (ui/mapslip.js, which comes with the files a game needs; Session 3907): `spot` is the id of the one it lies by */
  let slip = null, spot = null, under = null;
  const offSpot = () => { spot = under = null; if (slip) slip.hide(); };
  function bySpot(q, e) { slip = slip || (G.mapSlip && G.mapSlip.make(el)); if (!slip) return; spot = q.id; slip.show(q.slip(), e.getBoundingClientRect(), map.getBoundingClientRect()); }
  /* the place under the hand, whatever else is marked over it (an errand's star, your ship); a tap is a hand that comes and stays */
  function overSpot(e, tap) { const s = e.type === 'pointerleave' ? null : document.elementsFromPoint(e.clientX, e.clientY).find((o) => o.classList.contains('pn-spot')) || null, id = s ? s.dataset.spot : null; if (id === under && !tap) return; const i = at; pointTo(id === null ? -1 : named.findIndex((r) => r.spot && r.spot.id === id)); if (id === null) at = i; under = id; /* (Enter goes on from there) */ }
  /* after a finger's tap the browser still says where the mouse is, or that it has left: that is no hand, until the mouse itself has moved */
  let finger = false, mx = null, my = null;
  const mouse = (e) => { if (e.pointerType && e.pointerType !== 'mouse') return; const still = e.type === 'pointerleave' || (e.clientX === mx && e.clientY === my); if (e.type !== 'pointerleave') { mx = e.clientX; my = e.clientY; } if (finger && still) return; finger = false; overSpot(e); };
  map.addEventListener('pointermove', mouse); map.addEventListener('pointerleave', mouse); map.addEventListener('click', (e) => { finger = e.pointerType === 'touch'; overSpot(e, true); });
  let page = null, queued = false, lx = null, lz = null, lyaw = null, lroom = null;
  you.innerHTML = '<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M0-8.5 6 6.5 0 3.2-6 6.5Z"/></svg>';
  const arrow = you.firstChild;
  inside.hidden = true; turn.hidden = true;
  add(map, marks, inside, you, wait);
  add(el, map, add(h('div', 'pn-legend'), title, sub, turn, rule(), where, h('div', 'pn-h2', 'Errands'), errands, keyEl));

  const here = () => (REGIONS[G.region] ? G.region : 'vale');
  const nameOfMap = (id) => mapOf(id).title || REGIONS[id].name;
  /* a place on the sheet that shows: the chart of the sea has its own scale, and is asked in the world's numbers */
  const put = (el, x, z) => { if (page !== 'sea') { place(el, x, z); return; } const [u, v] = G.seachart.at(x, z); el.style.left = (u * 100).toFixed(2) + '%'; el.style.top = (v * 100).toFixed(2) + '%'; el.classList.toggle('is-east', u > 0.67); };
  /* the sheets you may turn to: the region you are in, then the others you have set foot in */
  const pages = () => [here(), ...Object.keys(REGIONS).filter((id) => id !== here() && (id === 'sea' ? !!(G.seachart && G.seachart.on) : (S.c.been || []).includes(id)))];
  const roomOf = (id, zone) => { const r = mapOf(id).rooms; return (r && (r[zone] || r['*'])) || null; };
  /* a region's names, written over its sheet: the vale's own list, or its builders' marks */
  function sheet(id) {
    if (sheets[id]) return sheets[id];
    const lay = h('div', 'pn-lay'), ex = EXTRA[id] || {};
    for (const [text, x, z, cls, lean] of ex.labels || []) { const s = h('span', 'pn-lab ' + cls, text); place(s, x, z); if (lean) s.style.setProperty('--r', lean + 'deg'); add(lay, s); }
    for (const m of mapOf(id).marks) {
      if (!m.name) continue;
      const let_ = LETTERED[m.kind], s = h('span', 'pn-lab ' + (let_ || ((m.kind === 'town' ? 'lb-town ' : '') + SIDE[m.side || 's'])) + (m.small ? ' lb-small' : ''), m.name);
      const mid = m.kind === 'bridge' && m.to ? [(m.x + m.to[0]) / 2, (m.z + m.to[1]) / 2] : [m.x, m.z];
      place(s, mid[0], mid[1]); if (m.turn) s.style.setProperty('--r', m.turn + 'deg'); add(lay, s);
    }
    map.insertBefore(lay, marks);
    return (sheets[id] = { lay, cv: null, tried: false });
  }
  function show(id) {
    offSpot(); page = id; const s = sheet(id), def = REGIONS[id], all = pages();
    for (const k in sheets) { const on = k === id; sheets[k].lay.style.display = on ? '' : 'none'; if (sheets[k].cv) sheets[k].cv.style.display = on ? '' : 'none'; }
    title.textContent = nameOfMap(id); sub.textContent = mapOf(id).sub || '';
    map.classList.toggle('is-inked', s.tried); wait.hidden = s.tried;
    clear(turn); turn.hidden = false;
    if (all.length > 1) { for (const k of all) add(turn, btn('pn-reg' + (k === id ? ' is-on' : ''), nameOfMap(k), () => { if (k !== page) { say('ui_tick'); show(k); draw(); } })); }
    add(turn, turnKey); words();
    clear(keyEl);
    for (const [c, text] of id === 'sea' ? [['you', 'You, and the way you head'], ['ship', (G.oneTag && G.oneTag.shipName() ? 'The ' + G.oneTag.shipName().replace(/^the /i, '') : 'Your ship') + ', where you left her'], ['wind', 'The way the wind blows'], ['road', 'A way under sail'], ['told', 'Somebody has spoken of something here'], ['done', 'Nothing left to do here']] : [['you', 'You'], ['mark', 'An errand'], ['road', 'A road'], ['wood', 'Woodland'], ['water', 'Water'], ...(def.fields && def.fields.length ? [['crop', 'Tilled ground']] : []), ...(def.close ? [['deep', 'Deep wood']] : []), ['shrine', 'A wayshrine you have lit'], ['bed', 'A bed you have slept in'], ...(S.c.horse ? [['horse', 'Your horse']] : [])]) { const i = h('i', 'pn-k-' + c, c === 'mark' ? '✦' : c === 'done' ? '✓' : ''); if (REST_SIGN[c]) i.innerHTML = REST_SIGN[c]; add(keyEl, i, h('span', null, text)); }
    lx = lz = lyaw = lroom = null;
  }
  /* the chart is another sheet each time something has been found */
  const chart = (s) => { const cv = G.seachart.sheet(); if (s.cv === cv) return; if (s.cv) s.cv.remove(); s.cv = cv; cv.style.display = ''; map.insertBefore(cv, map.firstChild); };
  const paint = () => {
    queued = false;
    const id = page, s = sheets[id]; if (!s || s.tried) return;
    s.tried = true;
    try { if (id === 'sea') chart(s); else { s.cv = inkOf(id, EXTRA); map.insertBefore(s.cv, map.firstChild); } } catch (err) { console.warn('[panels] the map would not draw', err); }
    if (page === id) { wait.hidden = true; map.classList.add('is-inked'); }
  };
  function whereabouts(p, room) {
    const at = here(), m = mapOf(at); if (page === 'sea') return G.seachart.where() || 'You are ' + (m.abroad || 'in ' + nameOfMap(at)) + '.';
    if (page !== at) return 'You are not on this sheet: you are ' + (m.abroad || 'in ' + nameOfMap(at)) + '.';
    if (room) return 'You are ' + room[2][0].toLowerCase() + room[2].slice(1) + '.';
    if (EXTRA[at] && EXTRA[at].where) return EXTRA[at].where(p);
    let best = null, bd = 1e9;
    for (const k of m.marks) { if (!k.at) continue; const d = Math.hypot(p.pos.x - k.x, p.pos.z - k.z) / (k.near || 60); if (d < bd) { bd = d; best = k.at; } }
    return bd <= 1 ? 'You stand ' + best + '.' : 'You are abroad ' + (m.abroad || 'in ' + nameOfMap(at)) + '.';
  }
  const roomNow = () => (G.zone && G.zone !== here() ? roomOf(here(), G.zone) : null);
  // the arrowhead follows the player; nothing is written to the page unless something has moved
  function tick() {
    const p = G.player, sea = page === 'sea', ok = !!(p && p.pos) && (sea || page === here());
    if (you.hidden === ok) you.hidden = !ok;
    if (!ok) { if (!inside.hidden) inside.hidden = true; lroom = null; return; }
    const room = roomNow(), out = !room, org = sea ? REGIONS[here()].origin : [0, 0], x = out ? sea ? p.pos.x + org[0] : Math.max(-HALF, Math.min(HALF, p.pos.x)) : room[0] + org[0], z = out ? sea ? p.pos.z + org[1] : Math.max(-HALF, Math.min(HALF, p.pos.z)) : room[1] + org[1], yaw = p.yaw || 0;
    if (x !== lx || z !== lz) { lx = x; lz = z; put(you, x, z); }
    if (yaw !== lyaw) { lyaw = yaw; arrow.style.transform = 'rotate(' + (-yaw).toFixed(3) + 'rad)'; }
    const rk = room ? room[2] : '';
    if (rk !== lroom) { lroom = rk; inside.hidden = out || sea; if (room) { inside.textContent = room[2]; place(inside, room[0], room[1]); } }
  }
  function draw() {
    if (!page || !pages().includes(page)) show(here());
    if (!sheets[page].tried && !queued) { queued = true; setTimeout(paint, 40); }
    const held = spot; offSpot(); clear(marks); clear(errands); named = []; at = -1; errands.scrollTop = 0;
    const seen = {}, act = active().filter((q) => objective(q));
    if (!act.length) add(errands, h('p', 'pn-none', 'No errand is marked.'));
    for (const q of act) {
      const st = QUESTS[q].stages[stage(q)], m = st && st.mark ? MARKS[st.mark] : null;
      /* an errand's star is on the sheet of the region it lies in, at its place or at the door of the room it is in */
      const mz = m ? m.zone || 'vale' : '', mr = m ? regionOf(mz) : '', room = m && mz !== mr ? roomOf(mr, mz) : null, on = !!m && mr === page && (mz === mr || !!room);
      const row = add(h('div', 'pn-errand' + (on ? '' : ' is-far')), h('span', 'pn-star', on ? '✦' : '·'), add(h('div'), h('b', null, QUESTS[q].name), h('span', null, objective(q))));
      add(errands, row);
      const both = [row]; named.push(both);
      if (!on) continue;
      const x = room ? room[0] : m.x, z = room ? room[1] : m.z, key = Math.round(x / 8) + ',' + Math.round(z / 8);
      let mk = seen[key];
      if (!mk) { mk = seen[key] = add(h('div', 'pn-mark'), h('b', null, '✦'), h('span')); place(mk, x, z); add(marks, mk); }
      both.push(mk); mk.lastChild.textContent += (mk.lastChild.textContent ? ' · ' : '') + QUESTS[q].name;
      row.addEventListener('mouseenter', () => mk.classList.add('is-hot')); row.addEventListener('mouseleave', () => mk.classList.remove('is-hot'));
    }
    /* the wayshrines and the beds of this sheet that you have found, each with its own small sign and its name when pointed at; one not found is not drawn (Session 3518). Nothing is chosen from here: travel is at a rest */
    if (page === 'sea') { if (sheets.sea.tried) chart(sheets.sea); const C = G.crossing, s = C.on ? C.sail : null, left = s ? G.player.deck === s.ship.deck ? null : C.at() : S.w.sea && S.w.sea.slice(2, 4); if (left) { const [X, Z] = left, mk = add(h('div', 'pn-mark pn-rest pn-rest-ship'), h('b'), h('span', null, (G.oneTag && G.oneTag.shipName()) || 'Your ship')); mk.firstChild.innerHTML = REST_SIGN.ship; put(mk, X, Z); add(marks, mk); named.push([mk]); }
      if (s) { const [wx, wz] = s.wind(), mk = add(h('div', 'pn-wind'), h('b')), r = G.seachart.CHART.rose; mk.innerHTML = REST_SIGN.wind; mk.style.left = r[0] * 100 + '%'; mk.style.top = r[1] * 100 + '%'; mk.firstChild.style.transform = 'rotate(' + Math.atan2(wx, -wz).toFixed(3) + 'rad)'; add(marks, mk); } }
    for (const r of G.rest && page !== 'sea' ? G.rest.marks(page) : []) { const mk = add(h('div', 'pn-mark pn-rest pn-rest-' + r.kind), h('b'), h('span', null, r.name)); mk.dataset.rest = r.id; mk.firstChild.innerHTML = REST_SIGN[r.kind] || ''; place(mk, r.x, r.z); add(marks, mk); named.push([mk]); }
    { const o = G.ride && G.ride.onMap(page); if (o) { const mk = add(h('div', 'pn-mark pn-rest pn-rest-horse'), h('b'), h('span', null, o.name)); mk.firstChild.innerHTML = REST_SIGN.horse; place(mk, o.x, o.z); add(marks, mk); named.push([mk]); } }   /* where your horse stands (game/ride.js; Session 3578) */
    { const o = G.askway && G.askway.asked(page); if (o) { const mk = add(h('div', 'pn-mark'), h('b', null, '✦'), h('span', null, o.name)); mk.dataset.asked = '1'; place(mk, o.x, o.z); add(marks, mk); named.push([mk]); } }   /* the place you asked the way to (game/askway.js; Session 3787) */
    for (const o of G.sitters ? G.sitters.marks(page) : []) { const mk = add(h('div', 'pn-mark'), h('b', null, '✦'), h('span', null, o.name)); mk.dataset.told = '1'; place(mk, o.x, o.z); add(marks, mk); named.push([mk]); }   /* an old stone somebody has told you of (game/sitters.js; Session 3830) */
    if (aim && regionOf(aim.zone) === page) { const rm = aim.zone === page ? null : roomOf(page, aim.zone), mk = add(h('div', 'pn-mark is-hot pn-jaim'), h('b', null, '✦'), h('span', null, aim.name)); place(mk, rm ? rm[0] : aim.x, rm ? rm[1] : aim.z); add(marks, mk); }
    /* what each place on the sheet is: at sea first of all that is pointed at, on land last */
    const spots = (G.mapSlip ? G.mapSlip.spots(page) : []).map((q) => { const e = h('div', 'pn-spot' + (q.small ? ' is-small' : '')), row = [e]; row.spot = q; e.dataset.spot = q.id; put(e, q.x, q.z); add(marks, e); return row; });
    named = page === 'sea' ? [...spots, ...named] : [...named, ...spots];
    if (held !== null) { const i = named.findIndex((r) => r.spot && r.spot.id === held); if (i >= 0) pointTo(i); }   /* (the page was drawn again under the hand) */
    tick();
    const p = G.player;
    where.textContent = p && p.pos ? whereabouts(p, roomNow()) : '';
  }
  /* the book opened at the map: the region you are in comes first, whatever sheet was left showing */
  function open() { offSpot(); setFoot(here()); show(aim ? regionOf(aim.zone) : G.chartAsked && G.seachart.on ? 'sea' : here()); G.chartAsked = false; }
  /* up and down turn the sheet (the pad's cross and stick are the arrows, as on every leaf) */
  function key(e) {
    if (isEnter(e)) { if (!e.repeat && named.length) { say('ui_tick'); pointTo((at + 1) % named.length); } return true; }
    if (e.code !== 'ArrowUp' && e.code !== 'ArrowDown') return false;
    const all = pages(); if (all.length < 2) return false;
    say('ui_tick'); show(all[(all.indexOf(page) + (e.code === 'ArrowDown' ? 1 : all.length - 1)) % all.length]); draw();
    return true;
  }
  function words() { turnKey.textContent = (pages().length < 2 ? '' : Input.pad ? 'up and down turn the map · ' : '↑ ↓ turn the map · ') + (Input.pad ? 'A' : 'Enter') + ' points to each thing marked'; }
  return { el, draw, tick, open, key, words, get page() { return page; } };
}

// ---------------------------------------------------------------- the book that holds those four
BUILD.book = () => {
  const el = h('div', 'pn-view pn-bookwrap'), tabs = h('nav', 'pn-tabs'), tabEl = {};
  const spreads = { inventory: invSpread(), character: charSpread(), journal: journalSpread({ h, add, clear, btn, rule, paras, showOnMap }), map: mapSpread() };
  for (const t of TABS) {
    const b = btn('pn-tab', null, () => openPanel(t));
    add(tabs, add(b, h('i', 'pn-tabpaper'), ico(TAB[t][2]), h('span', null, TAB[t][0]), h('kbd', null, TAB[t][1]))); tabEl[t] = b;
  }
  const seal = btn('pn-seal', '✕', closePanel); seal.title = 'Close';
  add(el, h('div', 'pn-cover'), tabs, h('div', 'pn-paper'), h('div', 'pn-gutter'));
  for (const t of TABS) { spreads[t].el.hidden = true; add(el, spreads[t].el); }
  const hint = h('p', 'pn-hint'); add(el, hint, seal);
  return {
    el,
    show(t) { for (const k of TABS) { spreads[k].el.hidden = k !== t; tabEl[k].classList.toggle('is-on', k === t); } el.dataset.tab = t; if (spreads[t].open) spreads[t].open(); spreads[t].draw(); },
    draw() { if (spreads[cur]) spreads[cur].draw(); },
    words() { hint.textContent = Input.pad ? 'Left and right turn the pages — B closes the book' : 'I · K · J · M turn the pages — Esc closes the book'; const s = spreads[cur]; if (s && s.words) s.words(); },
    tick(dt) { const s = spreads[cur]; if (s && s.tick) s.tick(dt); },
    /* the pack's figure, and letting its body go when the pack is not the open page */
    figure: spreads.inventory.figure, stand: spreads.inventory.stand,
    get mapPage() { return spreads.map.page; },
    get journal() { return spreads.journal; },
    key(e) {
      if (cur === 'journal' && spreads.journal.key(e)) return true;   /* its chapters are turned by the same two arrows, while the light is on them (ui/journal.js) */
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
  const foot = h('p', 'pn-foot'), pays = h('p', 'pn-pays');   /* `pays`: what this one gives a better price for, on a line of its own (Session 3959) */
  let id = null, side = 'buy', sel = null, at = 0, sure = null;   /* `sure`: the prized thing whose sale has been asked once */

  const gets = (k) => (G.sellers ? G.sellers.gives(id, k) : price(k, true)), wanted = (k) => gets(k) > price(k, true);   /* what this one gives: more for what is wanted there (game/wares.js, game/seatrader.js; Sessions 3910 and 3937) */
  const cost = (k) => { const p = price(k, false), by = G.sellers && G.sellers.SELLERS[id] && G.sellers.SELLERS[id].asks; if (by) return Math.max(price(k, true), Math.ceil(p * by(k))); /* (one town's price for one thing, and never under what it sells for: Session 3901) */ return id !== 'corwin' ? p : flag('corwin_lied') ? Math.ceil(p * 1.25) : flag('corwin_trust') ? Math.max(price(k, true), Math.ceil(p * 0.9)) /* (never under what the next shop gives for it: Session 3798) */ : p; };
  function deal() {
    if (!sel) return;
    if (side === 'buy') {
      if (pay(cost(sel))) { const o = ITEMS[sel].opens; if (o) give(o[0], o[1], true); else give(sel, 1, true); gain('speech', 0.6); const s = G.sellers && G.sellers.SELLERS[id]; if (s && s.bought) { s.bought(sel); draw(); } } else { say('deny'); again(purse, 'is-flash'); }
    } else {
      /* there is one of it, and no shop sells one back: it is sold at the second press (Session 3909) */
      if (rarity(sel) === 3 && sure !== sel) { sure = sel; say('ui_tick'); detail(); return; }
      const p = gets(sel);
      const k = sel; if (take(k, 1)) { if (G.sellers) G.sellers.sell(id, k); earn(p, true); say('coin'); gain('speech', 0.4); draw(); }
    }
  }
  function card() {
    const c = { el: h('div', 'pn-card'), name: h('b'), stat: h('span', 'pn-meta'), desc: h('p', 'pn-desc'), act: btn('pn-btn pn-hot', '', deal) };
    add(c.el, add(h('div', 'pn-cardhead'), c.name, c.stat), c.desc, c.act);
    return c;
  }
  /* the chosen thing by itself, turning (his C of 14 Dec 2026, the shop's half; ui/figure.js): one of them, on whichever
     card holds the chosen thing, above its button. What the hand holds is its own shape; what is worn is taken off a body
     of yours that wears it; anything else has a shape of its own (actors/things.js; Session 3622) */
  const det = { buy: card(), sell: card() }, thing = makeThing();
  function detail() {
    const shape = sel ? seenAs(sel, G.player && G.player.base) : null;
    if (!shape) thing.el.remove();
    thing.show(shape);
    for (const sd of ['buy', 'sell']) {
      const c = det[sd], it = sd === side ? ITEMS[sel] : null;
      c.el.classList.toggle('is-idle', !it); c.act.hidden = !it; c.el.classList.toggle('has-thing', !!(it && shape));
      if (it && shape) c.el.insertBefore(thing.el, c.act);
      if (!it) { c.name.textContent = ''; c.stat.textContent = ''; c.desc.textContent = sd === 'buy' ? 'Choose a thing to see what it is.' : 'Choose something of yours to see what it will fetch.'; continue; }
      const p = sd === 'buy' ? cost(sel) : gets(sel);
      ranked(c.name, sel).textContent = it.name; const good = sd === 'sell' && wanted(sel), n = good && G.sellers.more(id, sel); c.stat.textContent = [rankWord(sel), statLine(sel)].filter(Boolean).join(' · '); c.desc.textContent = (good ? (n ? `Wanted here: a good price for ${n} more, a little less for each. ` : 'Wanted here. ') : '') + (sd === 'buy' && G.sellers && G.sellers.wantedLine(sel) ? G.sellers.wantedLine(sel) + ' ' : '') + (it.desc || ''); /* (what pays is said first: the card is short, and cuts what is last) */ c.act.classList.toggle('is-good', !!good);
      c.act.textContent = (sd === 'buy' ? 'Buy' : sure === sel ? 'Sell it for good' : 'Sell') + ' — ' + p + ' gold';
      c.act.classList.toggle('is-off', sd === 'buy' && p > S.c.gold);
    }
  }
  const lit = () => { mark(box.buy, side === 'buy' ? sel : null); mark(box.sell, side === 'sell' ? sel : null); };
  function choose(sd, k, sound) {
    if (!k || (sd === side && k === sel)) return;
    side = sd; sel = k; at = lists[sd].indexOf(k); sure = null; lit(); detail();
    if (sound) say('ui_tick');
  }
  function fill(sd) {
    const b = clear(box[sd]), ids = lists[sd];
    if (!ids.length) add(b, h('p', 'pn-none', sd === 'buy' ? 'Nothing is for sale.' : SHOPS[id] && SHOPS[id].buys ? 'You carry nothing they would buy.' : 'You carry nothing to sell.'));
    for (const k of ids) {
      const it = ITEMS[k], n = count(k), p = sd === 'buy' ? cost(k) : gets(k), r = ranked(h('div', 'pn-row' + (sd === 'buy' && p > S.c.gold ? ' is-dear' : '') + (sd === 'sell' && wanted(k) ? ' is-good' : '')), k); r.dataset.id = k;
      add(b, add(r, h('span', 'pn-mk', sd === 'sell' && worn(k) ? '❦' : ''), Thumbs.pic(h, k, G.player && G.player.base), nameCell(it.name, sd === 'sell' ? [n > 1 ? '×' + n : '', wanted(k) ? 'wanted here' : ''].filter(Boolean).join(' · ') : n ? 'you have ' + n : '', k), h('span', 'pn-val', String(p))));
    }
  }
  function draw() {
    const f = FOLK[id] || (SHOPS[id] || {}).who;   /* a market stall has no keeper of a name (world/market.js; Session 3594) */
    who.textContent = f ? f.name : cap(id); trade.textContent = f && f.title ? ' — ' + f.title : ''; pays.textContent = G.sellers ? G.sellers.pays(id) : ''; pays.hidden = !pays.textContent;
    lists.buy = (SHOPS[id] || []).filter((k) => ITEMS[k] && isOpen(k) /* (nobody shows you steel before you could use it: Session 3950) */);
    lists.sell = S.c.inv.map((q) => q[0]).filter((k) => ITEMS[k] && ITEMS[k].type !== 'quest' && (!G.sellers || G.sellers.takes(id, ITEMS[k]))).sort((a, b) => rarity(a) - rarity(b) || byName(a, b));   /* the commonest first here: what one came to be rid of, and a treasure is under no hurried hand (Session 3909) */   /* (and what this one buys: game/sellers.js; Session 3798) */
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
  add(L, add(h('div', 'pn-head'), add(h('span', 'pn-who'), who, trade), h('span', 'pn-colh', 'price')), rule(), pays, h('div', 'pn-h2', 'For sale'), box.buy, det.buy.el, foot);
  add(R, add(h('div', 'pn-head'), h('span', 'pn-h', 'Your Pack'), h('span', 'pn-colh', 'offer')), rule(), h('div', 'pn-h2', 'What you carry'), box.sell, det.sell.el,
    add(h('div', 'pn-purse'), add(h('span', 'pn-pursel'), h('b', null, 'Purse'), purse), btn('pn-btn', 'Leave', closePanel)));
  add(el, h('div', 'pn-cover'), h('div', 'pn-paper'), h('div', 'pn-gutter'), add(h('section', 'pn-spread'), L, R), seal);
  return {
    el, draw, thing, words() { foot.textContent = Input.pad ? 'A buys or sells one · left and right change pages · B leaves' : 'Enter, or a second click, buys or sells one · ← → change pages'; },
    tick(dt) { thing.tick(dt); Thumbs.tick(); },
    show(arg) { id = arg; side = 'buy'; sel = sure = null; at = 0; draw(); box.buy.scrollTop = 0; box.sell.scrollTop = 0; },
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

/* and one that is drawn as the book it is, open (ui/openbook.js, which comes after the start; Session 3922) */
BUILD.written = () => G.writtenLeaf(h, { goBack, settings, keep: () => applySettings(true) });

// ---------------------------------------------------------------- the pause, and the controls behind it
BUILD.pause = () => {
  const el = sheet('pn-pause'), said = h('p', 'pn-said'), ctl = h('div', 'pn-ctl'), dl = h('dl', 'pn-controls');
  let inSub = false, quitting = false, lost = false, listed = null;
  /* the rows are written again only when what was last used has changed */
  const list = () => { if (listed === Input.pad) return; listed = Input.pad; el.classList.toggle('is-pad', listed); dl.textContent = ''; for (const [k, v] of listed ? PAD_CONTROLS : CONTROLS) add(dl, h('dt', null, k), h('dd', null, v)); };
  const sub = (on) => { inSub = on; if (on) list(); main.hidden = on; said.hidden = on; ctl.hidden = !on; el.classList.toggle('is-wide', on); };
  const items = menu(
    btn('pn-link', 'Resume', closePanel),
    btn('pn-link', 'Settings', () => openPanel('settings')),
    btn('pn-link', 'Challenge', () => openPanel('challenge')),
    btn('pn-link', 'Controls', () => { sub(true); say('ui_page'); }),
    btn('pn-link', 'Save', () => openPanel('register', 'save')),
    btn('pn-link', 'Load', () => openPanel('register', 'load')),
    /* it saves before it goes, and waits for the picture. A save that will not be written is said so, and a second press goes without it */
    btn('pn-link', 'Quit to title', () => { if (quitting) return; const no = Save.cannot(), ok = !no && Save.write(); if (!ok && !no && !lost) { lost = true; said.classList.remove('is-go'); said.classList.add('is-stay'); said.textContent = Save.trouble + ' Press again to quit without saving.'; say('deny'); return; } quitting = true; if (ok) { said.classList.remove('is-stay'); said.textContent = 'Saved.'; again(said, 'is-go'); } Promise.all([Picture.settled(), new Promise((r) => setTimeout(r, 250))]).then(() => location.reload()); }),
  );
  const main = add(h('div', 'pn-menu'), ...items);
  list();
  add(ctl, h('div', 'pn-h2 pn-c', 'Controls'), dl, add(h('div', 'pn-sheetfoot'), btn('pn-btn', 'Back', () => { sub(false); say('ui_tick'); })));
  add(el, h('div', 'pn-title1', 'The Old Gates'), orn('❦'), main, said, ctl, h('p', 'pn-build', buildTag()));
  return {
    el,
    /* (come back to from one of its own pages, the light is where it was) */
    show(from) { sub(false); lost = false; said.textContent = ''; said.classList.remove('is-go', 'is-stay'); light(items, items.find((b) => b.textContent === from) || items[0]); },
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
    if (typeof o.marks === 'boolean') settings.marks = o.marks;
    for (const k of ['quests', 'doors', 'voices' /* (it was kept and never read back) */]) if (typeof o[k] === 'boolean') settings[k] = o[k];
    if (typeof o.loading === 'boolean') settings.loading = o.loading;
    if (typeof o.plain === 'boolean') settings.plain = o.plain;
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
    r.addEventListener('change', () => say('ui_tick'));
    add(grid, row(label, (d) => { const x = Math.min(hi, Math.max(lo, Math.round((settings[key] + d * 0.05) * 100) / 100)); if (x === settings[key]) return; settings[key] = x; applySettings(true); say('ui_tick'); }), r, v);
    sync.push(() => { r.value = String(settings[key]); v.textContent = fmt(settings[key]); });
  };
  range('Mouse sensitivity', 'sens', 0.3, 2.5, (x) => x.toFixed(2) + '×');
  const iy = ['Off', 'On'].map((t, i) => btn(null, t, () => { settings.invertY = !!i; applySettings(true); say('ui_tick'); all(); })), iflip = () => { settings.invertY = !settings.invertY; applySettings(true); say('ui_tick'); };
  add(grid, row('Invert Y', iflip, iflip), add(h('div', 'pn-seg'), ...iy));
  sync.push(() => iy.forEach((b, i) => b.classList.toggle('is-on', settings.invertY === !!i)));
  /* an enemy's blow drawn on the ground before it lands: off unless asked for (his note, 26 Dec 2026; `groundMarks`, game/ctx.js) */
  const mk = ['Off', 'On'].map((t, i) => btn(null, t, () => { settings.marks = !!i; applySettings(true); say('ui_tick'); all(); })), mflip = () => { settings.marks = !settings.marks; applySettings(true); say('ui_tick'); };
  add(grid, row('Attack warnings', mflip, mflip), add(h('div', 'pn-seg'), ...mk));
  sync.push(() => mk.forEach((b, i) => b.classList.toggle('is-on', settings.marks === !!i)));
  /* what is marked in the world itself: the compass and the maps are the same either way (ui/worldmarks.js; Session 3977) */
  for (const [label, key] of [['Quest marks in the world', 'quests'], ['Signs over doors', 'doors']]) {
    const bs = ['Off', 'On'].map((t, i) => btn(null, t, () => { settings[key] = !!i; applySettings(true); say('ui_tick'); all(); })), flip = () => { settings[key] = !settings[key]; applySettings(true); say('ui_tick'); };
    add(grid, row(label, flip, flip), add(h('div', 'pn-seg'), ...bs)); sync.push(() => bs.forEach((b, i) => b.classList.toggle('is-on', settings[key] === !!i)));
  }
  /* something to read while the game loads; off, the dark is plain, as it was (ui/loading.js; Session 3961) */
  const lp = ['Off', 'On'].map((t, i) => btn(null, t, () => { settings.loading = !!i; applySettings(true); say('ui_tick'); all(); })), lflip = () => { settings.loading = !settings.loading; applySettings(true); say('ui_tick'); };
  add(grid, row('Tips while loading', lflip, lflip), add(h('div', 'pn-seg'), ...lp));
  sync.push(() => lp.forEach((b, i) => b.classList.toggle('is-on', settings.loading === !!i)));
  /* the battle music (Session 3450): the five written pieces, or the old music made as it goes, until he has chosen */
  const bm = ['New', 'Old'].map((t, i) => btn(null, t, () => { settings.battle = i ? 'old' : 'new'; applySettings(true); say('ui_tick'); all(); })), bflip = () => { settings.battle = settings.battle === 'old' ? 'new' : 'old'; applySettings(true); say('ui_tick'); };
  add(grid, row('Battle music', bflip, bflip), add(h('div', 'pn-seg'), ...bm));
  sync.push(() => bm.forEach((b, i) => b.classList.toggle('is-on', (settings.battle === 'old') === !!i)));
  /* people and creatures heard in recordings, or as the game made them before (core/voicelist.js; Session 3935) */
  const rv = ['Off', 'On'].map((t, i) => btn(null, t, () => { settings.voices = !!i; applySettings(true); say('ui_tick'); all(); })), rflip = () => { settings.voices = !settings.voices; applySettings(true); say('ui_tick'); };
  add(grid, row('Recorded voices', rflip, rflip), add(h('div', 'pn-seg'), ...rv));
  sync.push(() => rv.forEach((b, i) => b.classList.toggle('is-on', settings.voices === !!i)));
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
  // every character and every save (ui/register.js). A new game is a character of its own and touches no other
  const kept = btn('pn-link pn-kept', 'Load', () => openPanel('register', 'load'));
  /* a new game begins on the glass (game/opening.js; his A of 16 Dec 2026: "straight to the glass", the sheet retired).
     The sheet (BUILD.make, below) is no longer led to from here. It is still built with the title, so that its Begin is
     there for whatever begins a game on the hill without the glass (G.quick in dev.js, and the suites through it) */
  const fresh = btn('pn-link', 'New Game', () => { if (Save.room()) { leave('glass'); return; } lost.textContent = 'You have eight characters, which is as many as there is room for. Delete one from Load to begin another.'; lost.hidden = false; say('deny'); });
  view('make');
  const sets = btn('pn-link', 'Settings', () => openPanel('settings'));
  const creds = btn('pn-link', 'Credits', () => openPanel('book', CREDITS));
  const items = menu(cont, fresh, kept, sets, creds);
  add(el, add(h('div', 'pn-tbox'), h('h1', null, 'The Old Gates'), orn('✦'), add(h('nav', 'pn-tmenu'), cont, fresh, kept, sets, creds), lost),
    h('p', 'pn-tfoot', buildTag()));
  return {
    el,
    // a save that cannot be continued is never passed over in silence: the reason stands under the menu, and it is not lost
    show(why) {
      const k = Save.look(), said = why === 'lost' ? Save.why || 'That save could not be read.' : k.bad ? (k.bad.name ? k.bad.name + ': ' : '') + k.bad.why : '';
      lost.textContent = said + (said ? ' It has not been deleted: it is in Load.' : '');
      lost.hidden = !said; cont.hidden = why === 'lost' || !k.top; kept.hidden = !k.who;
      cont.dataset.who = k.top ? k.top.name + ', ' + dayShort(k.top.day) : '';   /* (drawn under the word by ui/register.css) */
      light(items, cont.hidden ? fresh : cont);
    },
    back() {},
    key: (e) => menuKey(e, items),
  };
};

// index.html?jumps: every jump-in as a link (game/jumps.js). Each opens the game at one moment, on a save of its own.
BUILD.jumps = () => {
  const el = h('div', 'pn-view pn-title pn-jumps'), list = h('nav', 'pn-jlist'), miss = h('p', 'pn-tlost'), here = location.pathname, JUMPS = LATE.all.JUMPS;
  const links = [];
  for (const id in JUMPS) { const a = h('a', 'pn-jump'); links.push(a); a.href = here + '?jump=' + id; add(list, add(a, h('span', 'pn-jname', JUMPS[id].name), h('span', 'pn-jwhat', JUMPS[id].what))); }
  const home = h('a', 'pn-link', 'To the title'); home.href = here;
  add(el, add(h('div', 'pn-tbox'), h('h1', null, 'Jump-ins'), orn('✦'), h('p', 'pn-epi', 'Each opens the game at one moment, on a save of its own. Yours is not touched.'), miss, list, home),
    h('p', 'pn-tfoot', buildTag()));
  return { el, show(bad) { miss.hidden = !bad; miss.textContent = bad ? 'There is no jump-in called “' + bad + '”. These are the ones there are.' : ''; },
    /* the arrows walk the list as it is laid, in columns, and Enter opens the one that is lit: a pad could do nothing here (Session 3776) */
    key(e) {
      const all = [...links, home], i = all.findIndex((a) => a.classList.contains('is-on')); if (isEnter(e) && !e.repeat) { if (i >= 0) all[i].click(); return i >= 0; }
      const cols = getComputedStyle(list).gridTemplateColumns.split(' ').length || 1, d = { ArrowDown: cols, ArrowUp: -cols, ArrowRight: 1, ArrowLeft: -1 }[e.code]; if (!d) return false;
      const to = i < 0 ? 0 : Math.max(0, Math.min(all.length - 1, i + d)); light(all, all[to]); all[to].scrollIntoView({ block: 'nearest' }); if (to !== i) say('ui_tick'); return true;
    } };
};

/* The character you make (backlog 1.1): the sheet between New Game and the waking. A name, what is laid on you, and
   which five of the skills are your majors. People, build and face have their place here and are not made yet.
   Every word on it is a first guess */
BUILD.make = () => {
  const el = h('div', 'pn-view pn-title pn-make'), field = h('input', 'pn-field'), ids = Object.keys(SKILLS);
  field.type = 'text'; field.maxLength = 18; field.value = 'Wanderer'; field.spellcheck = false; field.autocomplete = 'off'; field.setAttribute('aria-label', 'Your name');
  /* the majors follow what is laid on you until a skill is chosen by hand */
  let laid = 'sword', majors = majorsFor(laid), touched = false;
  /* the light the arrows move, as on the title's menu: over one of the three things, one of the skills, Begin or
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
  const el = sheet('pn-ending'), ledger = h('div', 'pn-ledger'), title = h('div', 'pn-h pn-c'), said = h('p'), more = h('p');
  add(el, title, orn('☙'), add(h('div', 'pn-text pn-c'), said, more),
    ledger, add(h('div', 'pn-sheetfoot'), btn('pn-btn pn-hot', 'Keep wandering', closePanel)));
  return {
    el,
    show() {
      const c = S.c, w = S.w, over = !!(G.act && G.act.done);   /* the first act walked to its end (game/act-one.js; Session 3799), asked each time: a save of the older road may be taken up in the same sitting (Session 3898). Its words are a stand-in */
      title.textContent = over ? 'The First Act' : 'The Road North';
      said.textContent = over ? 'Here the first act ends. The second begins at the gatehouse, with Captain Brynn and the Vault of the Tide.' : 'Here the telling pauses. The road to Ironhaven is not yet built.';
      more.textContent = over ? 'The vale, the Deepwood and Ironhaven are yours to keep walking, and the gate’s three stones with them.' : 'Ashenmoor, the vale and the North Door are yours to keep walking.';
      clear(ledger);
      for (const [k, v] of [['Days passed', w.day], ['Enemies killed', c.kills], ['Deaths', c.deaths], ['Level', c.level]]) add(ledger, dv(k, v == null ? 0 : v));
      add(ledger, h('p', 'pn-fate', w.sigil === 'seal' ? 'The ring was mended.' : w.sigil === 'tear' ? 'The ring was opened.' : 'The ring was left as it was.'));
    },
    key(e) { if (isEnter(e) && !e.repeat) { closePanel(); return true; } return false; },
  };
};

/* the lock's own game (ui/lock.js): opened with { id, tier, picks, snap(), done(opened, broke) } */
BUILD.lock = () => lockLeaf(h, closePanel);
BUILD.horse = () => horseLeaf(h, closePanel);
BUILD.rent = () => rentLeaf(h, closePanel);   /* opened with { id, paid() } (game/lodging.js; Session 3599) */
BUILD.store = () => chestLeaf(h, closePanel, { GROUPS, groupOf, statLine, worn, byRank, ranked, rankWord });
BUILD.potions = () => potionsLeaf(h, closePanel);
BUILD.challenge = () => challengeLeaf(h, goBack);
/* (the one being played has been deleted: the page is loaded again, which is the title) */
BUILD.register = () => registerLeaf(h, { back: goBack, load: (took) => leave('continue', took), title: () => setTimeout(() => location.reload(), 600) });

// ---------------------------------------------------------------- opening and closing
let asPages = false;   /* whether what is being read is drawn (Session 3922) */
const leafOf = (name) => (isTab(name) ? 'book' : name === 'book' ? (asPages ? 'written' : 'read') : name);
function view(k) { if (!V[k]) { V[k] = BUILD[k](); V[k].el.hidden = true; floor.appendChild(V[k].el); } return V[k]; }
function hideAll() { if (cur === 'register') V.register.left(); for (const k in V) V[k].el.hidden = true; root.className = 'pn'; root.removeAttribute('data-panel'); cur = null; }

function openPanel(name, arg) {
  if (!root || !(isTab(name) || LEAVES.includes(name))) return;
  if (name === 'book' && !(arg && arg.text)) return;
  if (cur === 'map' && name !== 'map') aim = null;
  if (name === 'book') asPages = !!(arg.pages && G.writtenLeaf);
  const prev = cur, k = leafOf(name);
  if (name === 'book') bookRet = isTab(prev) || prev === 'title' ? prev : prev === 'book' ? bookRet : null;
  if (name === 'settings' && prev !== 'settings') setRet = prev === 'pause' || prev === 'title' ? prev : null;
  if (name === 'register' && prev !== 'register') regRet = prev === 'pause' || prev === 'title' ? prev : null;
  if (name === 'death') deathAt = performance.now();
  const v = view(k);
  if (prev === 'lock' && name !== 'lock' && V.lock) V.lock.leave();
  if (prev === 'register' && name !== 'register') V.register.left();
  for (const o in V) V[o].el.hidden = o !== k;
  cur = name;
  root.className = 'pn is-open' + (name === 'title' || name === 'make' || name === 'jumps' || (name === 'settings' && setRet === 'title') || (name === 'register' && regRet === 'title') || (name === 'book' && bookRet === 'title') ? ' is-dark' : '') + (name === 'death' ? ' is-dead' : '');
  root.setAttribute('data-panel', name);
  v.show(isTab(name) ? name : arg); words();
  G.paused = true; Input.release();
  if (prev === null) say('ui_open'); else if (prev !== name) say('ui_page');
  if (prev !== name) G.emit('panel', name);
}
/* `into`: another leaf opens in its place and makes the one sound */
function closePanel(into) {
  if (!root || !cur || cur === 'title' || cur === 'make' || cur === 'death' || cur === 'jumps') return;
  if (cur === 'settings' && setRet === 'title' || cur === 'register' && regRet === 'title') { openPanel('title'); return; }
  if (cur === 'book' && bookRet === 'title') { openPanel('title'); return; }
  const was = cur; hideAll(); aim = null;
  G.paused = false; if (!G.mouseFree) Input.capture(); if (into !== true) say('ui_close'); G.emit('panel', null);
  if (was === 'lock' && V.lock) V.lock.leave();
}
// Esc, and every Back and Close: one step out of wherever this is
function goBack() {
  if (!cur || cur === 'death') return;
  if (cur === 'settings') { if (setRet) openPanel(setRet, 'Settings'); else closePanel(); return; }
  if (cur === 'register') { if (regRet) openPanel(regRet, regRet === 'pause' ? 'Save' : undefined); else closePanel(); return; }
  if (cur === 'challenge') { openPanel('pause', 'Challenge'); return; }
  if (cur === 'book') { if (bookRet) openPanel(bookRet); else closePanel(); return; }
  if (cur === 'title') { V.title.back(); return; }
  if (cur === 'make') { openPanel('title'); return; }
  if (cur === 'pause' && V.pause.back()) return;
  closePanel();
}

// what is carried, practised or written changed: redraw the open leaf once, after whatever changed it has finished
function refresh() { dirty = false; const v = cur && V[leafOf(cur)]; if (v && v.draw) v.draw(); }
/* what a page says of the keys follows what was last used, on the frame it changes and while the page lies open: a hand that
   picks up the pad is told the pad's buttons, and one that goes back to the keys the keys (his A of 15 Dec 2026, for the
   pause's list; every leaf with such a line since Session 3776). `words` of a leaf writes those lines and nothing else */
let saysPad = false;
function words() { saysPad = Input.pad; floor.classList.toggle('is-pad', saysPad); const v = cur && V[leafOf(cur)]; if (v && v.words) v.words(); }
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
  /* the pack's stand, and a rented chest's: the thing by itself there (Session 3622) */
  get stand() { return V.book ? V.book.stand.state : null; },
  get stored() { return V.store ? V.store.thing.state : null; },
  thumbs: Thumbs,
  /* a leaf made in a file of its own that comes after the start (ui/shipname.js; Session 3931): what `BUILD` would have held, and its name */
  leaf(name, make) { if (!BUILD[name]) { BUILD[name] = make; LEAVES.push(name); } },
  /* for a check: the pack's figure ('figure') or its stand ('stand'), the shop's thing ('thing') or the chest's ('stored') drawn once by itself, whatever G.noDraw
     says; a promise of whether it reached the page (ui/figure.js, picture; Session 3405) */
  picture(which) { const f = which === 'thing' ? V.shop && V.shop.thing : which === 'stored' ? V.store && V.store.thing : V.book && (which === 'stand' ? V.book.stand : V.book.figure); return f ? f.picture() : Promise.resolve(false); },
  get journal() { return V.book ? V.book.journal : null; },
  get lock() { return V.lock ? V.lock.state : null; },
  get register() { return V.register || null; },
  get written() { return V.written ? V.written.state : null; },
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
    /* `--z`, how much larger the pages and the HUD are drawn than their own size, for a window larger than 1920 by 1000: on
       a 4K screen they were a quarter of it in each direction and could not be read. One on any window up to that (Session 3776) */
    const size = () => document.documentElement.style.setProperty('--z', Math.max(1, Math.min(3, innerWidth / 1920, innerHeight / 1000)).toFixed(3));
    size(); addEventListener('resize', size);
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
    if (cur && Input.pad !== saysPad) words();
    if (cur) { padStep(dt); folds(root); } else padWait = padLean() !== '';
    if (cur) {
      if (esc || Input.navBack) goBack();
      else if (G.started && isTab(cur)) { for (const t of TABS) if (Input.pressed(t)) { if (t === cur) closePanel(); else openPanel(t); break; } }
      if (cur === 'map' || cur === 'inventory') V.book.tick(dt);
      if (cur === 'shop') V.shop.tick(dt);
      if (cur === 'store') V.store.tick(dt);   /* (it was never called: the chest's X on a pad did nothing until Session 3622) */
      if (cur === 'pause') V.pause.tick(dt);
      if (cur === 'lock') V.lock.tick(dt);
    } else if (mayOpen()) {
      if (esc && G.rest && G.rest.on) { /* Esc is one step out of a rest's leaf, which answers the key itself (game/rest.js) */ } else if (esc) openPanel('pause');
      else if (!G.opening) for (const t of TABS) if (Input.pressed(t)) { openPanel(t); break; }   /* no book on the glass: there is nothing in it yet */
    }
    if (cur !== 'inventory' && V.book) { V.book.figure.rest(); V.book.stand.rest(); }
    if (cur !== 'shop' && V.shop) V.shop.thing.rest();
    if (cur !== 'store' && V.store) V.store.thing.rest();
    if (cur !== 'inventory' && cur !== 'shop' && cur !== 'store') Thumbs.rest();
    if (open || cur) Input.eatPad();
  },
};
