// What a thing is worth carrying for (Session 3937; Michael, 28 Dec 2026: "I like the variety, but what can you do with these items? Do they sell for a better price on land?").
//   A few goods, and no others, are wanted in some places: bought where they come from and carried there they fetch a half to three quarters over what they cost, and anywhere else a loss, as everything does. `WARES` is
// the whole of it: which goods, the shops that want each (by the shop's id), and the ships that do (by where they are bound: game/seatrader.js). Never gear, never anything drunk or brewed.
//   No money machine. A place wants `WANT.most` of a thing: each one sold there pays less than the last, and after those it pays what any shop does. It comes to want one more every `WANT.days` days.
// What each has had is the world's (`S.w.trade`, by the place and the thing; `soldWare`, state.js), and a country that sells a thing never wants it (the `jumps` suite asks).
//   How much it begins at is rolled from the world, the place, the thing and the week. First guesses, all of them
import { ITEMS, S, soldWare } from './state.js';
import { rng } from '../core/util.js';

export const WANT = { most: 4, days: 3, from: [2.05, 2.35], less: 0.18 };   /* times what a thing is worth; a shop asks 1.25 times it, and less of one who has Speech */
export const WARES = {
  sea_salt: { shops: ['wick-trader', 'barnaby'], sea: ['mark', 'gate'] }, blue_glass: { shops: ['iron-pots'], sea: ['gate'] }, indigo: { shops: ['iron-cloth'], sea: ['mark'] }, glazed_tile: { shops: ['iron-pots', 'wick-trader'], sea: ['gate'] },
  honey: { shops: ['coast-buns', 'coast-baker-shop'], sea: ['aurenne'] }, fleece: { shops: ['raft-cloth', 'coast-draper-shop'], sea: ['aurenne'] }, raw_amber: { shops: ['raft-pots'], sea: ['aurenne'] },
  spice: { shops: ['wick-trader', 'barnaby'], sea: ['mark', 'gate'] }, wine: { shops: ['iron-loaves', 'wick-trader'], sea: ['mark'] },
};
/* where each shop is, in the words of a line on the page; and the ships */
const TOWN = { 'wick-trader': 'Hearthwick', barnaby: 'Ashenmoor', 'iron-pots': 'Ironhaven', 'iron-cloth': 'Ironhaven', 'iron-loaves': 'Ironhaven', 'coast-buns': 'Coeur de Vie', 'coast-baker-shop': 'Coeur de Vie', 'raft-cloth': 'Coeur de Vie', 'coast-draper-shop': 'Coeur de Vie', 'raft-pots': 'Coeur de Vie' };
const SHIPS = { mark: 'the Mark', gate: 'the Gatelands', aurenne: 'Aurenne' };
/* a place is a shop's id, or `sea:` and where a ship is bound: every ship for one shore carries to the same buyers there */
export const wants = (place, id) => { const w = WARES[id]; return !!w && (place.startsWith('sea:') ? w.sea.includes(place.slice(4)) : w.shops.includes(place)); };
/* how many of a thing a place has had and not yet used */
export function had(place, id) { const q = (S.w.trade || {})[place + ':' + id]; return q ? Math.max(0, q[1] - Math.floor((S.w.day - q[0]) / WANT.days)) : 0; }
export const left = (place, id) => (wants(place, id) ? Math.max(0, WANT.most - had(place, id)) : 0);
/* what a place gives for one more: nothing here if it wants none, and then it is any shop's price */
export function fetches(place, id) {
  if (!left(place, id)) return 0; const [a, b] = WANT.from, r = rng(`want:${S.w.seed || 0}:${place}:${id}:${Math.floor(S.w.day / 7)}`)();
  return Math.floor(ITEMS[id].value * (a + (b - a) * r - WANT.less * had(place, id)));
}
/* one sold there. (The days that have gone by are counted off first, and what is left of a part of one is kept) */
export function sold(place, id) { if (!left(place, id)) return; const q = (S.w.trade || {})[place + ':' + id], n = had(place, id); soldWare(place + ':' + id, n ? q[0] + (q[1] - n) * WANT.days : S.w.day, n + 1); }
const list = (L) => (L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0]);
/* what a place pays more for now, in a trader's few words: the line at the head of their page (Session 3959) */
const SHORT = { sea_salt: 'salt', blue_glass: 'glass', indigo: 'indigo', glazed_tile: 'tiles', honey: 'honey', fleece: 'fleeces', raw_amber: 'amber', spice: 'spice', wine: 'wine', wolf_pelt: 'hides', deer_hide: 'hides', bear_pelt: 'hides', goat_hide: 'hides', bluecap: 'bluecap', yarrow: 'yarrow', candles: 'candles', cloth: 'cloth', orange: 'oranges', ebb_rose: 'ebb-roses', saltlamp: 'saltlamps' };
export const wantedAt = (place) => Object.keys(WARES).filter((k) => left(place, k));
export function paysLine(ids) { return ids.length ? `Pays more for ${list([...new Set(ids.map((k) => SHORT[k]))])}.` : ''; }
/* the one plain line on a thing's page */
export function wantedLine(id) { const w = WARES[id]; return w ? `Sells well in ${list([...new Set(w.shops.map((s) => TOWN[s]))])}, and to ships bound for ${list(w.sea.map((s) => SHIPS[s]))}.` : ''; }
