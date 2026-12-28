// What a trader at sea has in her hold (Session 3910; world/seaships-trade.js is how she comes to be lying beside you). A different hold for every ship: rolled off the ship's own name, which is
// her day and her way (world/seaships-course.js), and off the people she belongs to. Things of her own country that no shop at home sells, some of what every ship carries, and now and
// then one rare thing: sold once and then it is gone (`S.w.flags`, `sea:sold:<the ship>`).
//   What she gives. For most things what any shop does. The goods of game/wares.js sell to her at a real profit where they are wanted, so many of each and no more (Session 3937). For the rest
// of what is scarce where she is bound, a good deal more than a shop gives, but held under the least that any shop ever asks for it: it pays for what you found, caught, picked or took, and never for
// what you bought.
//   Her master talks first (game/seamasters.js), and this is the page that *Barter* opens.
//   Every name, line and number is a draft. Nothing here is better than what is earned: the rare ones are what a good chest may hold already, and a cloak for its look
import { G } from './ctx.js';
import { ITEMS, S, price, setFlag } from './state.js';
import { SHOPS } from './quests.js';
import { addSellers } from './sellers.js';
import { fetches, left, sold as soldThere, WARES, wants } from './wares.js';
import { rng } from '../core/util.js';

/* where a way takes her (world/seaships-course.js, `PTS`), and what is wanted there */
const BOUND = { north: 'aurenne', over: 'aurenne', west: 'mark', back: 'mark', south: 'gate', east: 'gate', coastwise: 'gate', homeward: 'gate' };
export const TO = { aurenne: 'Aurenne', mark: 'the Mark', gate: 'the Gatelands' };
export const SCARCE = {
  aurenne: { ids: ['wolf_pelt', 'deer_hide', 'bear_pelt', 'goat_hide', 'bluecap'], says: 'hides, amber, fleeces and honey' },
  mark: { ids: ['orange', 'cloth', 'yarrow', 'candles'], says: 'wine, salt, indigo and spice' },
  gate: { ids: ['orange', 'ebb_rose', 'saltlamp'], says: 'salt, spice, glass and glazed tiles' },
};
/* a people's own, what else they carry, and the rare: [item, how likely]. `own` are had by no shop ashore */
const HOLD = {
  aurenne: { own: ['sea_salt', 'blue_glass', 'indigo', 'glazed_tile'], some: ['spice', 'wine', 'orange', 'cloth', 'clock', 'lamp_oil', 'caged_bird', 'striped_cloak', 'fish', 'candles'], n: 6, rare: [['sea_cloak', 3], ['silver_charm', 2], ['steel_dagger', 1], ['steel_wand', 1], ['saltlamp', 2]] },
  gate: { own: ['honey', 'fleece', 'raw_amber'], some: ['rope', 'arrows', 'bread', 'apple', 'candles', 'lamp_oil', 'basket', 'check_cloak', 'torch', 'lockpick', 'onions', 'ember'], n: 7, rare: [['fur_cloak', 3], ['amber_charm', 2], ['deerhide_boots', 1], ['deerhide_gloves', 1], ['blue_glass', 2]] },
};
const RARE = 0.55, PAYS = 0.85;
export const sold = (id) => !!S.w.flags['sea:sold:' + id];
/* the least a shop ever asks for a thing, its price to one who talks best */
const floor = (v) => Math.ceil(v * 1.05);
export function holdOf(run, people, way, seed = 0) {
  const H = HOLD[people], r = rng(`sea:hold:${seed}:${run}`), some = H.some.filter((k) => ITEMS[k]).map((k) => [r(), k]).sort((a, b) => a[0] - b[0]).slice(0, H.n).map((q) => q[1]), own = H.own.filter((k) => ITEMS[k]), miss = own.length > 3 ? Math.floor(r() * own.length) : -1, to = BOUND[way] || 'gate'; let rare = null;
  if (r() < RARE) { const L = H.rare.filter(([k]) => ITEMS[k]), all = L.reduce((s, q) => s + q[1], 0); let u = r() * all; for (const [k, w] of L) { u -= w; if (u < 0) { rare = k; break; } } }
  return { to, rare, sells: [...(rare ? [rare] : []), ...own.filter((k, i) => i !== miss), ...some] };
}
const ID = { aurenne: 'sea-aurenne', gate: 'sea-gate' };
export const Trader = {
  at: null, q: null, hold: null,   /* the hull whose master is at his hatch now; whose hold is in hand, and what is in it */
  stock(q) {
    if (this.q === q.id && this.hold && this.gone === sold(q.id)) return this.hold; const h = this.hold = q.hold || (q.hold = holdOf(q.id, q.people, q.way, S.w.seed || 0)); this.q = q.id; this.gone = sold(q.id); if (this.gone) h.sells = h.sells.filter((k) => k !== h.rare);
    const l = SHOPS[ID[q.people]]; l.length = 0; l.push(...h.sells); l.who = { name: q.people === 'aurenne' ? 'Compact Trader' : 'Gatelands Trader', title: `bound for ${TO[h.to]}` /* (what is wanted there is marked thing by thing, and her master says it) */ }; return h;
  },
  /* what she gives for a thing */
  /* what she has aboard to sell she does not want more of */
  wants(id) { const h = this.hold; return !!h && !h.sells.includes(id) && wants('sea:' + h.to, id) ? left('sea:' + h.to, id) : 0; },
  gives(id) { const p = price(id, true), h = this.hold; if (this.wants(id)) return Math.max(p, fetches('sea:' + h.to, id)); if (!h || !SCARCE[h.to].ids.includes(id)) return p; const v = ITEMS[id].value; return Math.max(p, Math.min(floor(v) - 1, Math.round(v * PAYS))); },
  /* all that she gives a better price for */
  pays() { const h = this.hold; return h ? [...Object.keys(WARES).filter((k) => this.wants(k)), ...SCARCE[h.to].ids.filter((k) => !h.sells.includes(k))] : []; },
  bought(id) { const h = this.hold; if (h && id === h.rare) { setFlag('sea:sold:' + this.q); this.gone = true; h.sells = h.sells.filter((k) => k !== id); const l = SHOPS[ID[this.at ? this.at.people : 'aurenne']]; l.splice(l.indexOf(id), 1); } },
};
const row = (id, people) => ({ id, name: 'Trader', title: '', sells: HOLD[people].own.slice() /* (until a ship's own hold is laid in it: no shop is ever empty) */, gives: (k) => Trader.gives(k), bought: (k) => Trader.bought(k), wants: (k) => Trader.wants(k), pays: () => Trader.pays(), sold: (k) => { if (Trader.wants(k)) soldThere('sea:' + Trader.hold.to, k); } }), _p = { x: 0, y: 0, z: 0 };
addSellers('sea', [row('sea-aurenne', 'aurenne'), row('sea-gate', 'gate')], (add) => {
  const b = Trader.at; if (!b || G.zone !== 'sea' || G.player.deck !== b.deck || !b.master) return; Trader.stock(b.q); const m = b.master; _p.x = m.wx; _p.y = m.wy; _p.z = m.wz; add(ID[b.people], _p, 3.4);
});
