// What the flask's drinks do besides heal (healing's second step, docs/design/healing.md, "Steeps, with alchemy", cut
// to what Michael asked for on 23 Dec 2026: "I am fine with keeping one flask, but we should be able to restore magic /
// increase magic regen, as well as stamina / stamina regen as part of the potion buffs that we're exploring with
// alchemy"; and of the page's name, "'Steep the Flask' should be something more obvious, like 'modify potion(s)'";
// Session 3458).
//
// One flask, one button. A drink always heals. The page "Modify potions" (ui/potions.js) adds ONE chosen effect to
// every drink until it is changed. The choice is the character's (`S.c.brew`); what the drinks in the flask hold at this
// moment is `S.c.brewed`. A rest fills the flask for nothing, plain; with the choice's ingredients in the pack it uses
// them as you sit down and fills it with the effect. Without them the drinks are plain, and the screen says so once.
// Dying costs nothing: you rise with the flask full of what it held.
//
// Every number here is a first guess, and every name and line a plain draft.
import { G, say } from './ctx.js';
import { S, ITEMS, count, take } from './state.js';

/* The table. `needs`: what one refill uses, [id, how many]. `now`: given at once by a drink, [what, how much].
   `faster`: what comes back faster after a drink, [what, how many times as fast, for how many seconds]: a second drink
   begins the time again and does not add to it. */
export const BREWS = {
  plain: { name: 'Plain', does: 'Heals, and nothing more.', needs: [] },
  stam_now: { name: 'Second Wind', does: 'Each drink also gives back 60 stamina at once.', needs: [['tonic', 1]], now: ['stam', 60], tint: 'st' },
  stam_fast: { name: 'Long Wind', does: 'After each drink, stamina comes back half again as fast for 30 seconds.', needs: [['tonic', 1], ['moonwort', 2]], faster: ['stam', 1.5, 30], tint: 'st', tag: 'Stamina returns faster' },
  mp_now: { name: 'Clear Head', does: 'Each drink also gives back 25 magic at once.', needs: [['bluecap', 2]], now: ['mp', 25], tint: 'mp' },
  mp_fast: { name: 'Deep Well', does: 'After each drink, magic comes back twice as fast for 30 seconds.', needs: [['bluecap', 1], ['moonwort', 2]], faster: ['mp', 2, 30], tint: 'mp', tag: 'Magic returns faster' },
};
for (const k in BREWS) BREWS[k].id = k;
export const brewOf = (id) => BREWS[id] || BREWS.plain;
export const chosen = () => brewOf(S.c.brew);
export const held = () => brewOf(S.c.brewed);
/* what a refill of it still wants that the pack has not got: [[id, short by], …], empty when it can be made */
export const lacks = (id) => brewOf(id).needs.filter(([k, n]) => count(k) < n).map(([k, n]) => [k, n - count(k)]);
export const needsLine = (id) => brewOf(id).needs.map(([k, n]) => n + ' ' + ITEMS[k].name).join(', ') || 'nothing';

/* the named changes. The choice; and the flask filled as a rest fills it: with the choice if the pack holds what it
   needs, which is used, and plain if not. Neither touches how many drinks there are: a rest does that */
export function setBrew(id) { if (!BREWS[id] || S.c.brew === id) return false; S.c.brew = id; say('equip'); G.emit('inv'); G.emit('save'); return true; }
export function fillFlask(quiet) {
  const b = chosen(), short = lacks(b.id);
  if (b.id !== 'plain' && !short.length) { for (const [k, n] of b.needs) take(k, n); S.c.brewed = b.id; if (!quiet) G.emit('note', 'The flask is filled: ' + b.name + '.', 'gain'); }
  else { if (b.id !== 'plain' && !quiet) G.emit('note', 'You lack ' + short.map(([k, n]) => n + ' ' + ITEMS[k].name).join(' and ') + ': the flask’s drinks are plain.'); S.c.brewed = 'plain'; }
  G.emit('inv'); return S.c.brewed;
}
/* a drink taken (actors/player.js says so on the bus): what the flask holds is given with it */
G.on('drank', (p) => {
  const b = held(); if (!p || b.id === 'plain') return;
  if (b.now) { if (b.now[0] === 'stam') p.stam = Math.min(p.stamMax, p.stam + b.now[1]); else p.mp = Math.min(p.mpMax, p.mp + b.now[1]); }
  if (b.faster) p.boost = { what: b.faster[0], k: b.faster[1], left: b.faster[2], full: b.faster[2], tag: b.tag };
});
/* where the page opens: an entry in the rest's own menu (game/rest.js, Session 3459: its header is the contract; `rest`
   is run once as each rest begins, and is where the flask is filled), and until that lands the flask's row
   of the pack, at a rest with no enemy near (ui/panels.js) */
G.restOptions = G.restOptions || [];
G.restOptions.push({ id: 'potions', label: 'Modify potions', order: 30, when: () => true, note: () => held().name, rest: () => { fillFlask(); },
  open: () => G.Panels && G.Panels.open('potions', { resting: true }) });
