// What the flask's drinks do besides heal (healing's second step, docs/design/healing.md, "Steeps, with alchemy", cut
// to what Michael asked for on 23 Dec 2026: "I am fine with keeping one flask, but we should be able to restore magic /
// increase magic regen, as well as stamina / stamina regen as part of the potion buffs that we're exploring with
// alchemy"; and of the page's name, "'Steep the Flask' should be something more obvious, like 'modify potion(s)'";
// Session 3458). And his verdict on that page (24 Dec 2026; Session 3461): "Change should apply immediately, once
// configured at the rest ... alchemy level thresholds should allow you to combine more and more effects based on the
// ingredients you add. 50, add a second effect; 75, a third, 100, 4 effects."
//
// One flask, one button. A drink always heals. The page "Modify potions" (ui/potions.js) adds chosen effects to every
// drink: one below Alchemy 50, two from 50, three from 75, four at 100 (`SLOTS`), each with its own ingredients.
//   `S.c.brew`    the effects you have chosen, an array of ids (none: plain).
//   `S.c.brewed`  the effects the drinks in the flask hold at this moment.
// On the page effects are ticked, which uses nothing, and Confirm brews them (`brewNow`; Session 3470, his "There's no
// clear way to lock in your choices"): the drinks you carry change there and then, and an effect added uses its ingredients
// once; one taken off gives nothing back. A rest fills the flask for nothing, plain, and with each chosen effect whose
// ingredients the pack holds, which it uses as you sit down (`fillFlask`); what it lacks is left out and said once.
// No ingredient is used twice for one rest: an effect paid for on the page is not paid for again by the rest it was
// chosen at, whether you sat down before choosing or after (`fresh`), and one that is in this fill (`paid`) is put
// back for nothing. Both are saved with the character (`S.c.brewPaid`, `S.c.brewFresh`; Session 3467), so a reload
// between the page and the rest costs nothing more.
// Dying costs nothing: you rise with the flask full of what it held.
//
// Alchemy is a skill of the book (`SKILLS.alchemy`, game/state.js), raised by use as every skill is: by each effect
// brewed (`LEARN.brew`) and by each changed drink taken (`LEARN.drink`). It opens the slots, and it is what makes a
// drink heal more: `healK`, nothing at a new character's 10 and a fifth more at 100. Every number here is a first guess, and every name a plain draft.
import { G, say } from './ctx.js';
import { S, ITEMS, START, count, take, gain, skill, WARD, spendWard } from './state.js';

/* The table. `needs`: what brewing it once uses, [id, how many]. `now`: given at once by a drink, [what, how much].
   `faster`: what refills faster after a drink, [what, how many times as fast, for how many seconds]: a second drink
   begins the time again and does not add to it. `says`: the effect as a clause of what a drink does, and `short` the same in a few words (the rest's menu). The
   words are plain on purpose (his note of 24 Dec 2026: "'stamina comes back half again as fast for 30 seconds' makes no
   sense"): "restores" for what is given at once and "refills" for what is faster, with the number. */
export const BREWS = {
  stam_now: { name: 'Second Wind', does: 'Each drink also restores 60 stamina.', says: 'restores 60 stamina', short: 'restores 60 stamina', needs: [['yarrow', 1]], now: ['stam', 60], tint: 'st' },
  stam_fast: { name: 'Long Wind', does: 'Stamina refills 50% faster for 30 seconds after each drink.', says: 'stamina refills 50% faster for 30 seconds', short: 'stamina refills 50% faster', needs: [['yarrow', 1], ['moonwort', 2]], faster: ['stam', 1.5, 30], tint: 'st', tag: 'Stamina refills 50% faster' },
  mp_now: { name: 'Clear Head', does: 'Each drink also restores 25 magicka.', says: 'restores 25 magicka', short: 'restores 25 magicka', needs: [['bluecap', 2]], now: ['mp', 25], tint: 'mp' },
  mp_fast: { name: 'Deep Well', does: 'Magicka refills twice as fast for 30 seconds after each drink.', says: 'magicka refills twice as fast for 30 seconds', short: 'magicka refills twice as fast', needs: [['bluecap', 1], ['moonwort', 2]], faster: ['mp', 2, 30], tint: 'mp', tag: 'Magicka refills twice as fast' },
};
for (const k in BREWS) BREWS[k].id = k;
export const ORDER = Object.keys(BREWS);
/* how many effects a flask takes, by Alchemy: [from this level, this many] */
export const SLOTS = [[0, 1], [50, 2], [75, 3], [100, 4]];
/* what practice it is: an effect brewed, a changed drink taken, a herb picked. And what Alchemy adds to a drink's
   healing at 100. The pace is a guess for Michael to judge (Session 3467): one who brews at most rests and drinks in
   most fights should have a second effect at about the time one who fights with a blade all the while has Blade at
   50. The curve's fighter earns about 370 of Blade's practice in the vale's 25 minutes, over some six rests and
   twenty drinks; Alchemy, a minor from 10, wants a third more than Blade from 15, so about 500 a vale: 6 × 40 and
   20 × 12. A herb picked is a little beside those */
export const LEARN = { brew: 40, drink: 12, pick: 3 };
export const HEAL = 0.2;
const lvl = () => (S.c.skills && S.c.skills.alchemy ? skill('alchemy') : 0);
export const slots = (lv = lvl()) => SLOTS.reduce((n, [at, k]) => (lv >= at ? k : n), 1);
export const nextSlot = (lv = lvl()) => SLOTS.find(([at]) => at > lv) || null;
/* nothing at a minor's beginning (so a new character's drink is what it was), a fifth more at 100 */
export const healK = (lv = lvl()) => 1 + HEAL * Math.min(Math.max((lv - START.minor) / (100 - START.minor), 0), 1);
const list = (a) => (Array.isArray(a) ? ORDER.filter((id) => a.includes(id)) : []);
export const chosen = () => list(S.c.brew);
export const held = () => list(S.c.brewed);
/* the drinks in a few plain words, for the rest's menu */
export const shortLine = (ids = held()) => { const t = ids.map((id) => BREWS[id].short).join(', '); return t ? 'Heals, ' + t : 'Heals only'; };
export const nameOf = (ids) => (ids.length ? ids.map((id) => BREWS[id].name).join(' and ') : 'Plain');
/* the colour the flask's marks are tipped with: stamina's, magic's, both or neither */
export const tintOf = (ids = held()) => { const t = new Set(ids.map((id) => BREWS[id].tint)); return t.size > 1 ? 'both' : [...t][0] || ''; };
/* what brewing it still wants that the pack has not got: [[id, short by], …], empty when it can be made. `spoken`
   is what other effects brewed in the same breath have already claimed */
export const lacks = (id, spoken = {}) => BREWS[id].needs.filter(([k, n]) => count(k) - (spoken[k] || 0) < n).map(([k, n]) => [k, n - Math.max(0, count(k) - (spoken[k] || 0))]);
const lackLine = (short) => short.map(([k, n]) => n + ' ' + ITEMS[k].name).join(' and ');
/* what a drink does, whole, in numbers: for the page and the pack */
export const drinkLine = (ids = held(), p = G.player) => ['heals ' + (p ? Math.round((p.drinkBase || p.hpMax) * 0.5 * healK()) : 'half your') + ' health', ...ids.map((id) => BREWS[id].says)].join(', ');

/* `paid`: the effects whose ingredients are in this fill of the flask, put back for nothing if taken off and on
   again. `fresh`: those paid for on the page since the last rest filled it, which the next rest does not charge */
const row = (k) => (Array.isArray(S.c[k]) ? S.c[k] : (S.c[k] = []));
const sets = (k) => ({ has: (id) => row(k).includes(id), add: (id) => { if (!row(k).includes(id)) row(k).push(id); }, clear: () => { S.c[k] = []; } });
const paid = sets('brewPaid'), fresh = sets('brewFresh');
const use = (id) => { for (const [k, n] of BREWS[id].needs) take(k, n); paid.add(id); gain('alchemy', LEARN.brew); };
/* what brewing these effects now would use, [[id, how many], …] summed: nothing for one that is in this fill already */
export const costOf = (ids) => { const m = new Map(); for (const id of list(ids)) if (!paid.has(id)) for (const [k, n] of BREWS[id].needs) m.set(k, (m.get(k) || 0) + n); return [...m]; };
export const costLine = (ids) => { const c = costOf(ids); return c.length ? c.map(([k, n]) => n + ' ' + ITEMS[k].name).join(', ') : ''; };
/* why these cannot be brewed now, in words, or null: more than the flask takes, or the pack cannot pay */
export function cannotBrew(ids) {
  ids = list(ids);
  if (ids.length > slots()) { const nx = nextSlot(); return slots() === 1 ? 'Your flask takes one effect. A second at Alchemy 50.' : 'Your flask takes ' + slots() + ' effects.' + (nx ? ' Another at Alchemy ' + nx[0] + '.' : ''); }
  const short = costOf(ids).filter(([k, n]) => count(k) < n).map(([k, n]) => [k, n - count(k)]);
  return short.length ? 'You lack ' + lackLine(short) + '.' : null;
}
/* The named change: the flask brewed to hold exactly these effects, from the page's Confirm. The drinks you carry
   change there and then; each effect added uses its ingredients once; one taken out gives nothing back. Returns null
   when done, or the words for why not (and then nothing has changed) */
export function brewNow(ids) {
  ids = list(ids); const why = cannotBrew(ids); if (why) return why;
  for (const id of ids) if (!paid.has(id)) { use(id); fresh.add(id); }
  S.c.brew = ids; S.c.brewed = ids.slice(); say('equip'); G.emit('inv'); G.emit('save'); return null;
}
/* the flask filled as a rest fills it: every chosen effect the pack can pay for, paid for; the rest left out, and said */
export function fillFlask(quiet) {
  const want = chosen().slice(0, slots()), got = [], short = [];
  for (const id of want) { if (fresh.has(id)) { got.push(id); continue; } const s = lacks(id); if (s.length) short.push(...s); else { use(id); got.push(id); } }
  paid.clear(); fresh.clear(); for (const id of got) paid.add(id);
  S.c.brewed = got;
  if (!quiet && got.length) G.emit('note', 'The flask is filled: ' + nameOf(got) + '.', 'gain');
  if (!quiet && short.length) G.emit('note', 'You lack ' + lackLine(short) + ': ' + (got.length ? 'that is left out of the flask.' : 'the flask’s drinks are plain.'));
  G.emit('inv'); return got;
}
/* a drink taken (actors/player.js says so on the bus): Alchemy's share of its healing, and what the flask holds */
/* a warm Ember-hemmed Cloak: a drink gives back some magicka too (game/state.js, `wardOn`; Session 3640) */
G.on('drank', (p) => { if (p === G.player && p.mp < p.mpMax && spendWard('well')) p.mp = Math.min(p.mpMax, p.mp + p.mpMax * WARD.well); });
G.on('drank', (p) => {
  if (!p) return;
  p.flaskHeal *= healK();
  const ids = held(); if (!ids.length) return;
  for (const id of ids) {
    const b = BREWS[id];
    if (b.now) { if (b.now[0] === 'stam') p.stam = Math.min(p.stamMax, p.stam + b.now[1]); else p.mp = Math.min(p.mpMax, p.mp + b.now[1]); }
    if (b.faster) (p.boosts || (p.boosts = {}))[b.faster[0]] = { what: b.faster[0], k: b.faster[1], left: b.faster[2], full: b.faster[2], tag: b.tag };
  }
  gain('alchemy', LEARN.drink);
});
/* gathering is the skill's other half: a herb picked (game/play.js says so on the bus) */
G.on('picked', () => gain('alchemy', LEARN.pick));
/* where the page opens: an entry in the rest's own menu (game/rest.js, Session 3459: its header is the contract; `rest`
   is run once as each rest begins, and is where the flask is filled), and the flask's row of the pack at a rest with
   no enemy near (ui/panels.js) */
G.restOptions = G.restOptions || [];
G.restOptions.push({ id: 'potions', label: 'Modify potions', order: 30, when: () => true, note: () => shortLine(held()), rest: () => { fillFlask(); },
  open: () => G.Panels && G.Panels.open('potions', { resting: true }) });
