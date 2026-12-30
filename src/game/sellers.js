/* WHO SELLS (Session 3798). Michael, 27 Dec 2026, of a fruit seller on the Gilded Coast's great street: "They also could not be
   interacted with, half expected them to sell fruit." So whoever stands behind goods can be bought from, and what they sell is what is
   on their stall or their shelves.
   A seller is a row, { id, name, title, sells, buys, look }: `name` and `title` head the shop's page; `sells` is item ids; `buys` is what
   they will take off you, by kind or by item, and with none they take anything; `look` is the end of the prompt over a stall ("Look over the
   stall: fruit"), and without it the prompt is a shop's. A price is an item's own everywhere (`price`, game/state.js): nothing bought in one
   town sells at a profit in another, because no town has prices of its own, but for the few goods of game/wares.js, each wanted in a place or two and so many of it (Session 3937). Keep it so. (`asks(item)`, a part of the price, is for one thing dear or cheap in one
   place for a reason: Hearthwick's bread, Session 3901. The shop never asks less than another gives.
   `gives(item)` is what one pays for a thing where that is more than the rest do, and it too is held under the least any shop asks: a trader at sea, Session 3910; `bought(item)` is
   told of each thing sold to you, `sold(item)` of each thing you sell, and `wants(item)` is how many more of it are wanted at the better price.)
   Each town keeps its table beside its own files (`world/hearthwick-sellers.js`, `ironhaven-sellers.js`, `coast-sellers.js`) and hands it to
   `addSellers` with `here(add)`, which says who is at their goods this moment: `add(id, pos, reach)`, or with a fourth word, why they will not sell just now (game/trade.js shows it grey). A seller is known by id and found where
   their own day has them, so moving one moves their shop. One who is not there sells nothing, and nor does one who has been frightened.
   Nobody here has a line of talk: *Trade* is all their prompt says. One who talks as well (`talked` in the row) is a row of game/trade.js besides (Session 4090) */
import { G } from './ctx.js';
import { SHOPS } from './quests.js';
import { price } from './state.js';
import { fetches, left, paysLine, sold, wantedAt, wantedLine, wants } from './wares.js';

const STOREY = 2, TOWNS = [];
/* what a kind of trade will buy */
export const TAKES = { food: ['food', 'herb'], arms: ['weapon', 'shield', 'body', 'head', 'hands', 'legs', 'ammo', 'arrows'], cloth: ['cloak', 'cloth', 'wolf_pelt', 'goat_hide', 'deer_hide', 'bear_pelt'], physic: ['herb', 'potion', 'spice', 'venom_sac'] };
export const SELLERS = {};
export function addSellers(town, rows, here) {
  for (const r of rows) {
    if (SHOPS[r.id] && !SELLERS[r.id]) throw new Error('two shops called ' + r.id);
    SELLERS[r.id] = r; const l = r.sells.slice(); l.who = { name: r.name, title: r.title }; l.buys = r.buys || null; SHOPS[r.id] = l;
    r.spot = { act: () => G.Panels.open('shop', r.id), trade: { only: true }, label: r.look ? 'Trade: ' + r.look : 'Trade' };
  }
  const k = TOWNS.findIndex((t) => t.town === town); if (k >= 0) TOWNS.splice(k, 1); TOWNS.push({ town, here });
}
/* whether a shop will take a thing off you: every shop of the game takes anything but one that has said what it buys */
export const takes = (id, it) => { const b = (SHOPS[id] || {}).buys; return !b || b.includes(it.type) || b.includes(it.id) || wants(id, it.id) /* (what is wanted there is taken there: game/wares.js) */; };
/* what a shop gives for a thing, how many more of it are wanted at the better price, and one sold: by the row's own say, or by game/wares.js */
export const gives = (id, k) => { const s = SELLERS[id]; return s && s.gives ? s.gives(k) : Math.max(price(k, true), fetches(id, k)); };
const more = (id, k) => { const s = SELLERS[id]; return s && s.wants ? s.wants(k) : left(id, k); }, sell = (id, k) => { const s = SELLERS[id]; if (s && s.sold) s.sold(k); else sold(id, k); };
const pays = (id) => { const s = SELLERS[id]; return paysLine(s && s.pays ? s.pays() : wantedAt(id)); };
/* every seller at their goods now: [id, pos, reach] */
export function selling() { const out = []; for (const t of TOWNS) t.here((id, pos, reach, why) => { if (!why) out.push([id, pos, reach]); }); return out; }
G.sellers = {
  SELLERS, takes, selling, gives, more, sell, wantedLine, pays,
  /* what the interact scan asks (game/play.js) */
  near(p, test) { for (const t of TOWNS) t.here((id, pos, reach, why) => { if (!SELLERS[id].talked /* (one with a name is spoken to, and the shop is an answer: Session 3962) */ && Math.abs(p.pos.y - pos.y) < STOREY) test(pos.x, pos.z, reach, { type: 'spot', s: SELLERS[id].spot, label: SELLERS[id].spot.label, why }); }); },
};

/* one behind a stall is asked across it: the point is the middle of their counter, a stride before them (a body faces (-sin yaw, -cos yaw)) */
export function across(c) { const q = c.stallAt || (c.stallAt = { x: 0, y: 0, z: 0 }); q.x = c.pos.x - Math.sin(c.yaw) * 1.2; q.y = c.pos.y; q.z = c.pos.z - Math.cos(c.yaw) * 1.2; return q; }

/* one who keeps a counter in a room (`G.roomfolk`, world/ironhaven-roomfolk.js): the row's `room`, the look of whoever it is, and `at`, the
   places that are the counter, the first of them the middle of it (`roams`: there is no counter, and they are asked wherever they stand). It is open while their day has them there and they have come to it.
   Both cities' rooms ask this; every room not entered costs nothing */
const within = (h, a, b) => (a < b ? h >= a && h < b : h >= a || h < b);
const plain = (look) => look.replace(/^.*:/, '').replace('~', '');   /* (the Coast's rooms write a look 'woman:~woman2') */
export function atCounter(row) {
  const F = G.roomfolk; if (!F || !F.on || F.in !== row.room || G.zone !== row.room) return null;
  const s = F.spots[row.at[0]], p = G.player.pos, far = (q) => Math.hypot(p.x - q.x, p.z - q.z); let best = null;
  for (const c of F.people) {
    if (!row.who.includes(plain(c.look)) || c.gone || c.scared > 0 || !works(c, row.at, G.sky.hour) || Math.abs(c.pos.y - s.y) > STOREY || (!row.roams && Math.hypot(c.pos.x - s.x, c.pos.z - s.z) > 5)) continue;
    const q = !row.roams && far(s) < far(c.pos) ? s : c.pos; if (!best || far(q) < far(best)) best = q;
  }
  return best;
}
const works = (c, at, hour) => { for (const [a, b, to] of c.day) if (within(hour, a, b)) return typeof to === 'string' ? at.includes(to) : to.some((q) => at.includes(q)); return false; };

/* the same counter with nobody at it (Session 4090): where one would stand to buy, for a line that says so. null while there is somebody, or you are not in the room */
export function noKeeper(row) { const F = G.roomfolk; if (!F || !F.on || F.in !== row.room || G.zone !== row.room) return null; const s = F.spots[row.at[0]]; return s && Math.abs(s.y - G.player.pos.y) < STOREY ? s : null; }
export const NOBODY = 'nobody is here to sell it', SCARED = 'not now';
