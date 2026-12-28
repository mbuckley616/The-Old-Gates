// Hearthwick and what was said to its stablemaster (Session 3901; docs/story/the-deepwood-lines.md, Michael's A on #3444, 28 Dec 2026). THE RULES, and
// nothing that is drawn: who is there is world/wat.js and world/oda.js, what stands two ways is world/wicktown.js and world/wickstable.js.
//   the choice     `tellWat('sell' | 'keep')`: said once and never unsaid. Kept in the world's row, `S.w.wick` = { said, day, hour, north }.
//   the turn       the town is not another town the moment you have spoken. Wat says it himself: "There's a market on Guestday", and afterwards "All gone by
//                  noon". So told to sell, it turns at noon of the first Guestday after; told to keep, at noon of the next day, when he has found the grey a
//                  buyer; and either way at once when you have been to Ironhaven since ("True everywhere", section 13 of the page).
//   what is seen   `town()`: 'before', 'sell' or 'keep'. It changes only where nobody can see it change: with you out of sight of the yard and the mill, or
//                  behind a dark (a rest, a journey, a save taken up). Everything that stands two ways asks this, so all of it changes together.
// For what is built next (the page's step 2): `said()`, `saidOn()` (the day and the hour) and `week()`, which is the page's own rule for "a week after".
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
export function tellWat(answer) {
  if ((answer !== 'sell' && answer !== 'keep') || row()) return false;
  S.w.wick = { said: answer, day: S.w.day, hour: +hour().toFixed(2), north: false }; G.emit('wick', answer); G.emit('save'); return true;
}
G.on('region', (id) => { const w = id === 'ironhaven' && row(); if (w && !w.north) w.north = true; });

/* the day at whose noon it is done */
export function dueDay() { const w = row(); if (!w) return 0; let d = w.day + 1; if (w.said === 'sell') while (dateOf(d).wd !== GUESTDAY) d++; return d; }
function due() { const w = row(); if (!w) return 'before'; const d = dueDay(); return w.north || S.w.day > d || (S.w.day === d && hour() >= NOON) ? w.said : 'before'; }

let now = null, of = null, last = null;
const set = () => { const was = now; now = due(); of = S.w; if (was !== now) G.emit('wicktown', now); return now; };
export const town = () => (of !== S.w ? set() : now);
/* made so at once, for a link that opens on it */
export const turnNow = () => set();
function tick() {
  if (!S.w || !G.started) return;
  const h = S.w.day * 24 + hour(), leapt = last !== null && Math.abs(h - last) > 0.2; last = h; if (of !== S.w) { set(); return; }
  if (due() === now) return;
  const p = G.player && G.player.pos, away = G.zone !== 'deepwood' || !p || [YARD, MILL].every((q) => Math.hypot(p.x - q[0], p.z - q[1]) > SEEN);
  if (away || leapt) set();
}
/* asked once a frame, among the actors as game/askway.js is: nothing to fight or to draw */
G.actors.push({ id: 'wick:town', team: 'folk', act: null, dead: true, zone: 'none', pos: { x: 0, y: -999, z: 0 }, hitting: () => false, update: tick });

/* what the trader asks for bread (docs: "bread is dear", "bread is cheap"): a part of an item's own price. Only what is asked, never what is given: nothing bought here sells at a profit */
const BREAD = { before: 1.5, sell: 0.5, keep: 2.25 };
/* dear from the hour you say keep, as Oda tells you; cheap once the wheel turns */
export const breadAt = (id) => (id === 'bread' ? BREAD[said() === 'keep' ? 'keep' : town()] : 1);
