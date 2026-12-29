// Hearthwick and what was said to its stablemaster (Session 3901; docs/story/the-deepwood-lines.md, Michael's A on #3444, 28 Dec 2026). THE RULES, and
// nothing that is drawn: who is there is world/wat.js and world/oda.js, what stands two ways is world/wicktown.js and world/wickstable.js.
//   the choice     `tellWat('sell' | 'keep')`: said once and never unsaid. Kept in the world's row, `S.w.wick` = { said, day, hour, north }.
//   the turn       the town is not another town the moment you have spoken. Wat says it himself: "There's a market on Guestday", and afterwards "All gone by
//                  noon". So told to sell, it turns at noon of the first Guestday after; told to keep, at noon of the next day, when he has found the grey a
//                  buyer; and either way at once when you have been to Ironhaven since ("True everywhere", section 13 of the page).
//   what is seen   `town()`: 'before', 'sell' or 'keep'. It changes only where nobody can see it change: with you out of sight of the yard and the mill, or
//                  behind a dark (a rest, a journey, a save taken up). Everything that stands two ways asks this, so all of it changes together.
//   after the fire once you have seen Ashenmoor burned, the town goes on by visits (Session 3929; docs/story/after-ashenmoor.md): `after()` is null, then 'ready' (Wat has
//                  put straw down, or roped eight horses in the yard), then 'come' (the four from Ashenmoor are here, or ride through), then, if the horses were kept,
//                  'gone'. It goes on by one step while you are out of sight of it or behind a dark, and only once you have been there to see the last (`seen`). Kept
//                  in the same row. One who answers Wat only after the fire waits the page's week first (`late`). Never answered: nothing, and nobody is met.
//   the rider      `rider()` (Session 3940; the page's section 9): null, then 'come' once it is a week since you answered and the town has turned, with you out of
//                  sight; and if you said sell, 'gone' after the visit on which he was there. Told to keep, he stays, with his mare. In the same row (`rider`,
//                  `met`). One who answers only after the fire meets him before Wat makes ready.
// For what else is built next (the page's step 2): `said()`, `saidOn()` (the day and the hour) and `week()`, which is the page's own rule for "a week after".
import { G } from './ctx.js';
import { S } from './state.js';
import { dateOf } from './calendar.js';

const GUESTDAY = 6, NOON = 12;
/* from where the stable and the mill are both out of sight, metres from each */
const YARD = [360, 362], MILL = [297, 424], SEEN = 130;
const row = () => (S.w && S.w.wick) || null, hour = () => (G.sky ? G.sky.hour : S.w.hour) || 0;

export const said = () => { const w = row(); return w ? w.said : null; };
export const saidOn = () => { const w = row(); return w ? { day: w.day, hour: w.hour } : null; };
/* seven of the world's days since, or been to Ironhaven since */
export const week = () => { const w = row(); return !!w && (!!w.north || S.w.day - w.day >= 7); };
/* seen Ashenmoor burned: the wolf-shape's stage of the act, or any after it (game/act-one.js) */
export const burnt = () => !!(S.w.flags && S.w.flags.burned) && ((S.c.quests && S.c.quests.the_rubbing) || { s: 0 }).s >= 20;
/* where the four are, told to keep: the middle of the rope of horses on the north road (world/wickafter.js) */
export const ROPE = [327, 384];
const HERE = 46;   /* metres from the yard, or from the rope, that are a visit to it */
export const after = () => { const w = row(); return (w && w.after) || null; };
/* what comes next, or null while it does not */
function next() {
  const w = row(); if (!w || now !== w.said) return null;
  if (!w.after) return burnt() && (!w.late || w.met) ? 'ready' : null;
  return !w.seen ? null : w.after === 'ready' ? 'come' : w.after === 'come' && w.said === 'keep' ? 'gone' : null;
}
/* the four, told to sell: as they came out of the fire, until two of the world's days are gone since they came; then washed, and in clothes the town has lent. Turned only
   while you are out of sight or behind a dark, and never turned back (Session 3983; world/wickafter.js). In the same row (`came`, `washed`); a row from before there was a `came` is long since washed */
export const washed = () => { const w = row(); return !!w && w.after === 'come' && (!!w.washed || w.came === undefined); };
const toWash = () => { const w = row(); return !!w && w.said === 'sell' && w.after === 'come' && !washed() && !!w.seen && S.w.day - w.came >= 2; };
function wash() { if (!toWash()) return false; row().washed = true; G.emit('save'); return true; }
export const rider = () => { const w = row(); return (w && w.rider) || null; };
function nextRider() { const w = row(); if (!w || now !== w.said) return null; return !w.rider ? (week() ? 'come' : null) : w.rider === 'come' && w.met && w.said === 'sell' ? 'gone' : null; }
/* one step on, by name: the only thing that writes them */
export function goOn() { const n = next(), r = nextRider(); if (!n && !r) return false; const w = row(); if (r) w.rider = r; if (n) { w.after = n; w.seen = false; if (n === 'come') w.came = S.w.day; } G.emit('wicktown', now); G.emit('save'); return true; }
export function tellWat(answer) {
  if ((answer !== 'sell' && answer !== 'keep') || row()) return false;
  S.w.wick = { said: answer, day: S.w.day, hour: +hour().toFixed(2), north: false }; if (burnt()) S.w.wick.late = true; G.emit('wick', answer); G.emit('save'); return true;
}
G.on('region', (id) => { const w = id === 'ironhaven' && row(); if (w && !w.north) w.north = true; });

/* the day at whose noon it is done */
export function dueDay() { const w = row(); if (!w) return 0; let d = w.day + 1; if (w.said === 'sell') while (dateOf(d).wd !== GUESTDAY) d++; return d; }
function due() { const w = row(); if (!w) return 'before'; const d = dueDay(); return w.north || S.w.day > d || (S.w.day === d && hour() >= NOON) ? w.said : 'before'; }

let now = null, of = null, last = null, took = null;
const set = () => { const was = now; now = due(); of = S.w; if (was !== now) G.emit('wicktown', now); return now; };
export const town = () => (of !== S.w ? set() : now);
/* made so at once, for a link that opens on it */
export const turnNow = () => set();
function tick() {
  if (!S.w || !G.started) return;
  const h = S.w.day * 24 + hour(), leapt = last !== null && Math.abs(h - last) > 0.2; last = h; if (took !== S.w) { took = S.w; set(); return; }   /* (a save taken up is not an hour gone by: it opens on the visit it was left on; Session 3940) */
  const w = row(); if (w && w.after && !w.seen && G.zone === 'deepwood' && G.player && [YARD, ROPE].some((q) => Math.hypot(G.player.pos.x - q[0], G.player.pos.z - q[1]) < HERE)) { w.seen = true; G.emit('wickseen'); }
  if (w && w.rider === 'come' && !w.met && G.zone === 'deepwood' && G.player && Math.hypot(G.player.pos.x - YARD[0], G.player.pos.z - YARD[1]) < HERE) w.met = true;
  if (due() === now && !next() && !nextRider() && !toWash()) return;
  const p = G.player && G.player.pos, away = G.zone !== 'deepwood' || !p || [YARD, MILL].every((q) => Math.hypot(p.x - q[0], p.z - q[1]) > SEEN);
  if (away || leapt) { set(); goOn(); if (wash()) G.emit('wicktown', now); }
}
/* asked once a frame, among the actors as game/askway.js is: nothing to fight or to draw */
G.actors.push({ id: 'wick:town', team: 'folk', act: null, dead: true, zone: 'none', pos: { x: 0, y: -999, z: 0 }, hitting: () => false, update: tick });

/* what the trader asks for bread (docs: "bread is dear", "bread is cheap"): a part of an item's own price. Only what is asked, never what is given: nothing bought here sells at a profit */
const BREAD = { before: 1.5, sell: 0.5, keep: 2.25 };
/* dear from the hour you say keep, as Oda tells you; cheap once the wheel turns */
export const breadAt = (id) => (id === 'bread' ? BREAD[said() === 'keep' ? 'keep' : town()] : 1);
