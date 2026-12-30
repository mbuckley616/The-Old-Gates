/* What is sold on the Gilded Coast (Session 3798; game/sellers.js says what a row holds). Out of doors a seller is one of the crowd whose row
   says `sells` (coast-folk-plan.js; `'raft'` is whatever their raft carries): move the row and the shop goes with it. The floating market's rafts each sell what is drawn on them
   (`raftKind`, coast-river-market.js). In the rooms, whoever keeps the counter. The inns' keepers let beds and rooms, and are not shops */
import { G } from '../game/ctx.js';
import { across, addSellers, atCounter, noKeeper, NOBODY, SCARED, TAKES } from '../game/sellers.js';
import { raftKind } from './coast-river-market.js';
import { LINES } from '../game/metals.js';

/* the armourer's (Session 4057): every line in iron and in steel. Mithril and orichalcum are in the house to be looked at and are
   sold nowhere (docs/design/metals.md; the ladder of rarity, Session 3909); and the page itself leaves out what is over one's level
   (`isOpen`, game/loot.js). It asks a sixth more than Ironhaven, for the address; it pays what everybody pays */
const dear = () => 1.15, set = (...lines) => lines.flatMap((l) => LINES[l].slice(1, 3)), light = (...lines) => lines.flatMap((l) => LINES[l].slice(1));
const avenue = 'The Avenue', market = 'The floating market', south = 'The south court', town = 'Coeur de Vie', port = 'Portclare';
const STALLS = [
  { id: 'coast-flowers', name: 'Flowers', title: avenue, look: 'flowers', sells: ['flowers', 'clay_pot'], buys: ['flowers', 'clay_pot', 'herb'] },
  { id: 'coast-fruit', name: 'Fruit', title: avenue, look: 'fruit', sells: ['orange', 'apple'], buys: TAKES.food },
  { id: 'court-fruit', name: 'Fruit', title: 'The Great Court', look: 'fruit', sells: ['orange', 'apple'], buys: TAKES.food },   /* (it was the Avenue's page, and said so; Session 3815) */
  { id: 'coast-lengths', name: 'Cloth by the Length', title: avenue, look: 'cloth', sells: ['cloth', 'striped_cloak'], buys: TAKES.cloth },
  { id: 'coast-buns', name: 'Bread and Pies', title: avenue, look: 'bread and pies', sells: ['bread', 'pie'], buys: TAKES.food },
  { id: 'raft-fish', name: 'Fish', title: market, look: 'fish', sells: ['fish'], buys: TAKES.food },
  { id: 'raft-cloth', name: 'Cloth', title: market, look: 'cloth', sells: ['cloth', 'sack_cape', 'striped_cloak', 'check_cloak'], buys: TAKES.cloth },
  { id: 'raft-pots', name: 'Pots and Odd Things', title: market, look: 'pots and odd things', sells: ['clay_pot'] },   /* takes anything */
  { id: 'raft-fruit', name: 'Fruit', title: market, look: 'fruit', sells: ['orange', 'apple', 'basket'], buys: TAKES.food },
  { id: 'raft-spice', name: 'Spices', title: market, look: 'spices', sells: ['spice', 'yarrow'], buys: ['spice', 'herb'] },
  { id: 'raft-cook', name: 'Hot Food', title: market, look: 'hot food', sells: ['pie', 'fish'], buys: TAKES.food },
  { id: 'raft-rope', name: 'Rope and Arrows', title: market, look: 'rope and arrows', sells: ['arrows', 'rope'], buys: ['ammo', 'arrows', 'rope'] },
  { id: 'coast-garden', name: 'Garden Produce', title: 'Before the Great Church', look: 'fruit and roots', sells: ['apple', 'orange', 'turnips'], buys: TAKES.food },
  { id: 'south-pots', name: 'Pots', title: south, look: 'pots', sells: ['clay_pot'], buys: ['clay_pot'] },
  { id: 'south-roots', name: 'Roots and Greens', title: south, look: 'roots and greens', sells: ['turnips', 'apple'], buys: TAKES.food },
  { id: 'south-clothes', name: 'Old Clothes', title: south, look: 'old clothes', sells: ['sack_cape', 'striped_cloak', 'hide_cloak', 'leather_cap', 'leather_jerkin', 'leather_greaves', 'hide_gauntlets'] },   /* takes anything */
  { id: 'south-pan', name: 'Hot Food', title: south, look: 'hot food', sells: ['pie', 'bread', 'fish'], buys: TAKES.food },
  { id: 'south-baskets', name: 'Baskets', title: south, look: 'baskets', sells: ['basket'], buys: ['basket'] },
];
const ROOMS = [
  { id: 'coast-draper-shop', name: 'The Draper', title: avenue, room: 'coast-draper', who: ['stall2'], at: ['keeper', 'keeper2', 'bolts'], sells: ['cloth', 'striped_cloak', 'check_cloak', 'fur_cloak', 'crimson_cloak'], buys: TAKES.cloth },
  { id: 'coast-arms-shop', name: 'The Armourer: Arms', title: avenue, room: 'coast-coeur-armourer', who: ['gent5'], at: ['keeper', 'ledger'], sells: [...set('sword', 'dagger', 'axe', 'mace', 'great', 'greataxe', 'maul', 'bow'), 'arrows', ...set('staff', 'wand')], buys: TAKES.arms, asks: dear },
  { id: 'coast-armour-shop', name: 'The Armourer: Armour', title: avenue, room: 'coast-coeur-armourer', who: ['woman3'], at: ['keeper2', 'shelf2'], sells: [...set('shield', 'body', 'head', 'hands', 'legs'), ...light('lightbody', 'lighthead', 'lighthands', 'lightlegs')], buys: TAKES.arms, asks: dear },
  { id: 'coast-baker-shop', name: 'The Baker', title: avenue, room: 'coast-baker', who: ['mother2'], at: ['keeper', 'keeper2'], sells: ['bread', 'pie'], buys: TAKES.food },
  { id: 'coast-physic-shop', name: 'The Apothecary', title: avenue, room: 'coast-physic', who: ['scholar1'], at: ['keeper', 'drawers', 'drawers2'], sells: ['yarrow', 'bluecap', 'spice'], buys: TAKES.physic },
  { id: 'coast-cask-shop', name: 'The Wine Merchant', title: town, room: 'coast-cask', who: ['merchant1'], at: ['keeper', 'tap'], sells: ['wine'], buys: ['wine'] },
  { id: 'coast-fish-shop', name: 'The Fish Store', title: town, room: 'coast-fish', who: ['stall3'], at: ['keeper', 'stall'], sells: ['fish'], buys: ['fish'] },
  { id: 'coast-rope-shop', name: 'The Rope Store', title: town, room: 'coast-rope', who: ['clerk2'], at: ['keeper'], sells: ['rope', 'lamp_oil', 'torch'], buys: ['rope', 'lamp_oil', 'torch'] },
  { id: 'coast-bird-shop', name: 'The Bird Seller', title: town, room: 'coast-birds', who: ['woman2'], at: ['keeper', 'seed', 'feeding', 'feeding2'], sells: ['caged_bird'], buys: ['caged_bird'] },
  { id: 'coast-clock-shop', name: 'The Clock Mender', title: town, room: 'coast-clocks', who: ['old4'], at: ['keeper', 'window'], sells: ['clock'], buys: ['clock'] },
  { id: 'port-lamps', name: 'The Lamp Shop', title: port, room: 'coast-chandler', who: ['gammer3'], at: ['counter', 'shelf', 'lamps', 'lamps2'], sells: ['lamp_oil', 'candles', 'torch', 'rope', 'arrows'] },   /* takes anything */
  { id: 'port-fish', name: 'The Fish Shop', title: port, room: 'coast-fishshop', who: ['fishwife1'], at: ['slab', 'slab2'], sells: ['fish'], buys: TAKES.food },
  { id: 'port-rope', name: 'The Rope Walk', title: port, room: 'coast-rope-walk', who: ['gammer1'], roams: true, at: ['near', 'mid', 'far'], sells: ['rope'], buys: ['rope'] },
];
let stands = null, of = null;
addSellers('coast', [...STALLS, ...ROOMS], (add) => {
  if (G.zone === 'coast') {
    const F = G.coastfolk; if (!F || !F.on) return; if (of !== F) { of = F; stands = F.people.filter((c) => c.o.sells); }
    for (const c of stands) if (!c.hide && (c.stay || c.there)) add(c.o.sells === 'raft' ? 'raft-' + raftKind(+c.stay.raft.slice(5)) : c.o.sells, across(c), 2.9, c.scared > 0 ? SCARED : '');
  } else for (const r of ROOMS) { const s = atCounter(r); if (s) add(r.id, s, 3.3); else { const e = noKeeper(r); if (e) add(r.id, e, 2.4, NOBODY); } }
});
