// A room you rent, and what you put by in it (backlog 5.4; Session 3599). Two things the world remembers, each by the
// room's own id, which is its zone's and is never renamed:
//
//   S.w.rents['iron-room']  = { until }          the hour of the world's clock (`clockHours`) the rent is paid to
//   S.w.stores['iron-room'] = [['bread', 3], …]  what lies in the room's chest, in the order it was put there
//
// THE RENT is by the week, paid ahead, and always runs to a noon, so nobody is locked out in the middle of a night. It is
// read off the world's own day, so a night slept, an hour waited and a save loaded all agree. When it runs out the door
// is locked and NOTHING IN THE CHEST IS TOUCHED: one more week opens the door on the same things.
// THE CHEST has no limit. What you wear or hold stays on you, a quest's thing stays in your pack, and arrows stay with
// the bow in your hand. Every change is one of the acts below (the co-op rules): `payRent`, `stow`, `fetch`.
// A room let is one row of `LET`: its price, what is said of it, and what a night in its bed leaves (`rested`, a row of
// `RESTED`, game/state.js; none, and it is what any bed leaves). Two are not zones of their own (world/lodgings.js; Session
// 3603): `vale-room` in Ashenmoor's inn and `wick-room` in Hearthwick's. Each room has its own chest and none knows of
// another's (`elsewhere` says where else you have things). Prices are first guesses; every word is a plain draft.
import { G } from './ctx.js';
import { S, ITEMS, count, give, take, pay, clockHours } from './state.js';
import { dayShort } from './calendar.js';

/* `week` its price in gold; `most` how many weeks ahead may be paid for; `up` where it is, `has` what it is, `shut` what is
   locked when the rent runs out. THE PRICES: a week is about 70 to 85 in the hundred of seven nights bought one at a time in the same inn
   (12 a night in Ironhaven, 5 in the other two). In the vale a quest pays 40 to 90 and a poor chest about 11, so
   Ashenmoor's 25 is three wolf pelts and a little: one quest is two weeks or three. Hearthwick's has a door of its own and a fire, so 30 */
export const LET = {
  'iron-room': { name: 'Your Room at the Inn', where: 'the inn in Low Town, Ironhaven', short: 'Room at the inn, Ironhaven', week: 60, most: 12, rested: 'home', up: 'Upstairs.',
    has: 'A bed, a fire, and a chest that keeps whatever you put in it. You can travel here from any wayshrine or inn you have found.', shut: 'the door is locked, and your things stay in the chest' },
  'vale-room': { name: 'Your Room at the Hammer and Sheaf', where: 'the inn in Ashenmoor', short: 'Room at the inn, Ashenmoor', week: 25, most: 12, up: 'Up the stair, on the left.',
    has: 'The bed costs you nothing while the week is paid, and the chest at its foot keeps whatever you put in it. You can travel here once you have slept here.', shut: 'the chest is locked, and your things stay in it' },
  'wick-room': { name: 'Your Room at the Inn', where: 'the inn at Hearthwick', short: 'Room at the inn, Hearthwick', week: 30, most: 12, up: 'Beside the common room.',
    has: 'A door of your own, a bed, a fire, and a chest that keeps whatever you put in it. You can travel here once you have slept here.', shut: 'the door is locked, and your things stay in the chest' },
  'coast-inn-room': { name: 'Your Room on the Canals', where: 'the inn on the canals', short: 'Room at the inn on the canals', week: 60, most: 12, up: 'Up two stairs, at the front.',
    has: 'A door of your own, a bed, and a chest that keeps whatever you put in it. You can travel here once you have slept here.', shut: 'the door is locked, and your things stay in the chest' },   /* (world/coast-rooms-inn.js; Session 3734) */
  'coast-hotel-room': { name: 'Your Room on the Avenue', where: 'the inn on the Avenue', short: 'Room at the inn on the Avenue', week: 140, most: 12, up: 'Up two stairs, at the front.',
    has: 'A door of your own, a curtained bed over the Avenue, and a chest that keeps whatever you put in it. You can travel here once you have slept here.', shut: 'the door is locked, and your things stay in the chest' },   /* (world/coast-rooms-hotel.js; Session 3734) */
};
/* the chest aboard your own ship (Session 3861; world/ship-below-live.js), on her test links alone: nothing is paid for it (`own`), and every chest aboard her opens on the same things */
LET.ship = { own: true, name: 'Your ship', where: 'your ship', short: 'Your ship', up: 'Below deck.', note: 'Both chests aboard hold the same things. They go where she goes, and are here in every harbour.' };
/* the house Lord Caldric gives (Session 3930; world/ironhaven-rooms-sworn.js): yours for good, so nothing is paid and nothing runs out */
LET['iron-sworn'] = { own: true, name: 'Your House', where: 'your house in Low Town, Ironhaven', short: 'Your house, Ironhaven', rested: 'home', up: 'The burgundy door.' };
const WEEK = 7, NOON = 12, DAYLONG = 24;

// ---- the rent
const rents = () => S.w.rents || (S.w.rents = {});
export const paidTo = (id) => (rents()[id] && rents()[id].until) || 0;
export const paid = (id) => paidTo(id) > clockHours();
/* it has been yours, and is not now */
export const lapsed = (id) => paidTo(id) > 0 && !paid(id);
/* the day the rent ends on, and how many days off that is (0: at noon today) */
export const lastDay = (id) => Math.floor(paidTo(id) / DAYLONG);
export const daysLeft = (id) => (paid(id) ? lastDay(id) - S.w.day : 0);
export const daysLine = (id) => { const n = daysLeft(id); return !paid(id) ? 'not paid' : n <= 0 ? 'until noon today' : n === 1 ? 'until noon tomorrow' : n + ' days left'; };
export const endLine = (id) => { const n = daysLeft(id); return n <= 0 ? 'noon today' : n === 1 ? 'noon tomorrow' : 'noon on ' + dayShort(lastDay(id)); };
/* where a payment of so many weeks would take it: on from what is paid, or from today */
const wouldRun = (id, weeks) => ((paid(id) ? lastDay(id) : S.w.day) + weeks * WEEK) * DAYLONG + NOON;
/* the most weeks that can be paid for now */
export const weeksOpen = (id) => { const L = LET[id]; return L && !L.own ? Math.max(0, Math.floor((L.most * WEEK - (paid(id) ? daysLeft(id) : 0)) / WEEK)) : 0; };
export const rentCost = (id, weeks) => LET[id].week * weeks;
export function payRent(id, weeks = 1) {
  if (!LET[id] || LET[id].own || !(weeks >= 1) || weeks !== Math.floor(weeks) || weeks > weeksOpen(id)) return false;
  const until = wouldRun(id, weeks); if (!pay(rentCost(id, weeks))) return false;
  rents()[id] = { until }; G.emit('rent', id); G.emit('save'); return true;
}
export const wouldEnd = (id, weeks) => dayShort(Math.floor(wouldRun(id, weeks) / DAYLONG));
/* every room that is yours, for the journal's calendar: [{ id, name, days, end }] */
export const rentsDue = () => Object.keys(LET).filter(paid).map((id) => ({ id, name: LET[id].short, days: daysLeft(id), end: endLine(id) }));

// ---- the chest
const stores = () => S.w.stores || (S.w.stores = {});
const store = (id) => stores()[id] || (stores()[id] = []);
/* what is in it, as this build knows it: a row whose thing it does not know is left lying where it is and not shown */
export const kept = (id) => ((S.w.stores && S.w.stores[id]) || []).filter((q) => ITEMS[q[0]] && q[1] > 0);
export const keptOf = (id, item) => { const e = kept(id).find((q) => q[0] === item); return e ? e[1] : 0; };
/* the other rooms you have things in: a chest holds only what was put in that one, and its page says so once there is a second */
export const elsewhere = (id) => Object.keys(LET).filter((k) => k !== id && kept(k).length).map((k) => LET[k].where);
const onYou = (item) => Object.values(S.c.equip || {}).includes(item);
/* how many of a thing may be put away now, and why no more may (or '') */
export function spare(item) {
  const it = ITEMS[item], n = count(item); if (!it || !n || it.type === 'quest') return 0;
  if (it.type === 'ammo') { const w = ITEMS[S.c.equip.weapon]; if (w && w.hand === 'bow') return 0; }
  return onYou(item) ? n - 1 : n;
}
export function held(item) {
  const it = ITEMS[item]; if (!it || spare(item) > 0) return '';
  if (it.type === 'quest') return 'You need this for a quest.';
  if (it.type === 'ammo') return 'These go with the bow in your hand.';
  return ['weapon', 'shield', 'torch'].includes(it.type) ? 'This is in your hand.' : 'You are wearing this.';
}
/* put `n` of a thing in the chest (all that can be, if `n` is more); answers how many went */
export function stow(id, item, n = 1) {
  const k = Math.min(n, spare(item)); if (!LET[id] || !(k > 0) || !take(item, k)) return 0;
  const L = store(id), e = L.find((q) => q[0] === item); if (e) e[1] += k; else L.push([item, k]); G.emit('store', id); return k;
}
/* and take `n` back out */
export function fetch(id, item, n = 1) {
  const L = store(id), i = L.findIndex((q) => q[0] === item), k = i < 0 || !ITEMS[item] ? 0 : Math.min(n, L[i][1]); if (!(k > 0)) return 0;
  L[i][1] -= k; if (L[i][1] <= 0) L.splice(i, 1); give(item, k, true); G.emit('store', id); return k;
}
G.lodging = { LET, paid, lapsed, daysLeft, payRent, kept, stow, fetch, spare, held };
