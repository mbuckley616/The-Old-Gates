/* What is sold in Ironhaven (Session 3798; game/sellers.js says what a row holds). In the market a stall sells what is drawn on it, which goes
   by its own number (`stallKind`, ironhaven-folk-plan.js), to whoever's day has them behind it: the city's own six-to-two. In the rooms, the smith,
   the counter of War Supplies and the chandler. The inn's keeper lets the beds and the rooms, and is not a shop */
import { G } from '../game/ctx.js';
import { across, addSellers, atCounter, noKeeper, NOBODY, SCARED, TAKES } from '../game/sellers.js';
import { stallKind } from './ironhaven-folk-plan.js';

const title = 'Ironhaven market', KINDS = [
  { id: 'iron-fruit', name: 'Fruit and Roots', title, look: 'fruit and roots', sells: ['apple', 'turnips', 'onions'], buys: TAKES.food },
  { id: 'iron-loaves', name: 'Bread and Pies', title, look: 'bread and pies', sells: ['bread', 'pie'], buys: TAKES.food },
  { id: 'iron-cloth', name: 'Cloth', title, look: 'cloth', sells: ['cloth', 'striped_cloak', 'check_cloak'], buys: TAKES.cloth },
  { id: 'iron-pots', name: 'Pots and Odd Things', title, look: 'pots and odd things', sells: ['clay_pot', 'basket'] },   /* takes anything */
  { id: 'iron-sacks', name: 'Out of the Sack', title, look: 'roots by the sack', sells: ['turnips', 'onions'], buys: TAKES.food },
];
const ROOMS = [
  { id: 'iron-smith', name: 'Wulfric’s Armory', title: 'Ironhaven', room: 'iron-smithy', who: ['smith', 'smith3'], roams: true, at: ['great', 'forge', 'small', 'forge2', 'quench'], sells: ['steel_dagger', 'steel_axe', 'steel_mace', 'steel_sword', 'steel_greatsword', 'steel_greataxe', 'steel_maul', 'steel_shield', 'steel_plate', 'steel_helm', 'steel_gauntlets', 'steel_greaves', 'iron_dagger', 'iron_axe', 'iron_mace', 'iron_sword', 'iron_greatsword', 'iron_greataxe', 'iron_maul', 'iron_shield', 'iron_mail', 'kettle_hat', 'iron_gauntlets', 'iron_greaves'], buys: TAKES.arms },
  { id: 'iron-stores', name: 'War Supplies', title: 'Ironhaven', room: 'iron-supplies', who: ['groom2'], roams: true, at: ['count0', 'count1', 'count2'], sells: ['arrows', 'iron_sword', 'round_shield', 'iron_shield', 'kettle_hat', 'rope'], buys: TAKES.arms },
  { id: 'iron-candles', name: 'The Chandler', title: 'Ironhaven', room: 'iron-oldhouse', who: ['trader2'], at: ['shop', 'frame', 'vat'], sells: ['candles', 'lamp_oil', 'torch'], buys: ['candles', 'lamp_oil', 'torch'] },
];
let stalls = null, of = null;
addSellers('ironhaven', [...KINDS, ...ROOMS], (add) => {
  if (G.zone === 'ironhaven') {
    const F = G.ironfolk; if (!F || !F.on) return; if (of !== F) { of = F; stalls = F.people.filter((c) => c.day.some((d) => /^keep\d/.test(d[1]))); }
    for (const c of stalls) { if (c.hide || !c.there || !c.leg) continue; const m = /^keep(\d+)/.exec(c.leg.to); if (m) add(KINDS[stallKind(+m[1])].id, across(c), 2.9, c.scared > 0 ? SCARED : ''); }
  } else for (const r of ROOMS) { const s = atCounter(r); if (s) add(r.id, s, 3.3); else { const e = noKeeper(r); if (e) add(r.id, e, 2.4, NOBODY); } }
});
