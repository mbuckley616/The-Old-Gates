// Who mends ships and who raises them (Session 3973; world/hull.js). At Portclare it is the harbour office, one door under a painted board (world/harbour-boards.js), and the harbour master at his desk in it
// (game/raise-ship.js; Session 4059). At Redmouth, which has no such house, a shipwright on the jetty beside a board, there while your ship lies tied up; they mend, and do not raise. For gold she is made whole;
// one who has not the whole of it is mended for as much as they have. No talk at Redmouth: what is done is on the prompt. Where they stand, what they ask and how long it takes are first guesses.
import { G, say } from '../game/ctx.js';
import { S, pay } from '../game/state.js';
import { addSpot, after, fadeTo } from '../game/play.js';
import { LOOKS } from '../actors/folk.js';
import { sitting } from '../actors/sitting.js';
import { Gangway } from './gangway.js';
import { FULL, Hull } from './hull.js';
import { SINK, Sinking } from './sinking.js';

/* gold for each hundredth of her */
export const PRICE = 0.8;
const man = (o) => ({ fair: 0.35, hairStyle: 'short', trousers: 0x5c5342, boots: 0x33261b, leather: 0x4a3524, skirt: 'tunic', trim: 0x54503f, ...o });
Object.assign(LOOKS, {
  'wright:redmouth': man({ skin: 0xc08a62, hair: 0x5a3a22, beard: 0x5a3a22, tunic: 0x5c6470, sleeve: 0xb7a98a, apron: 0x7a5c3c, faceSeed: 61, bulk: 1.14, shoulders: 1.08 }),
});
export const YARDS = { redmouth: { zone: 'vale', region: 'vale', x: 341.6, y: 1.35, z: 348.4, yaw: -2.2 } };
const lost = () => Hull.has && !!S.w.wreck && !!S.w.wreck.home;
const made = {}, there = (id) => Hull.has && !lost() && !!G.sail && G.sail.on && !!Gangway.tied && Gangway.tied.q.id === id;
/* what it costs to have all of her back; and how much of her what you carry buys */
export const cost = () => Math.max(1, Math.ceil((FULL - Hull.hp) * PRICE));
let busy = false;
export function mend() {
  if (busy) return; const all = cost(), gold = Math.min(all, S.c.gold); if (gold < 1) { G.emit('note', 'She will be ' + all + ' gold to mend. You have none.'); return; }
  busy = true; const w = S.w; fadeTo(1, 0.7); for (let i = 0; i < 6; i++) after(0.8 + i * 0.32 + (i > 2 ? 0.25 : 0), () => say('hull_nail', G.player.pos, 0.6));
  after(3.2, () => { busy = false; fadeTo(0, 1); if (S.w !== w || !pay(gold)) return; if (gold >= all) { Hull.whole(); G.emit('note', 'Your ship is mended.'); } else { const h = Hull.row, hp = Math.min(FULL, h.hp + gold / PRICE); h.holes = []; h.shut = []; h.hp = hp; Hull.draw(); G.emit('note', 'They have mended what ' + gold + ' gold will mend. Her holes are shut.'); } G.emit('save'); });
}
/* raised, and brought in: a night. One with too little gives what they have, and it is three */
export const raising = () => { const all = Sinking.price(), poor = S.c.gold < all; return { gold: poor ? S.c.gold : all, nights: poor ? SINK.nights : 1 }; };
export function raise(id) {
  if (busy || !lost()) return; const { gold, nights } = raising(), w = S.w; busy = true; G.control = false; fadeTo(1, 1); for (let i = 0; i < 6; i++) after(1.2 + i * 0.32 + (i > 2 ? 0.3 : 0), () => say('hull_nail', G.player.pos, 0.6));
  after(3.8, () => { busy = false; if (S.w !== w) return; if (gold) pay(gold); const h = G.sky.hour, had = Sinking.goods(), back = Sinking.divers(); S.w.day += nights - (h > 20 ? 1 : 0); G.sky.hour = 8; Sinking.raised(id); G.emit('banner', 'Your ship is raised', nights > 1 ? nights + ' nights later' : 'The next morning'); if (had) after(5, () => G.emit('note', 'The divers brought up your goods: ' + back + ' for you, ' + (had - back) + ' for them.')); G.emit('save'); fadeTo(0, 1.4, () => { G.control = true; }); });
}
function tick() {
  if (!G.started || !S.w || !Hull.has) return; for (const id of ['redmouth']) { const q = YARDS[id]; if (made[id] || G.region !== q.region || !there(id)) continue;
    const f = made[id] = sitting('wright:' + id, { x: q.x, z: q.z, yaw: q.yaw, zone: q.zone, name: '', where: () => ({ ...q, does: 'wipe', there: true }), shown: () => there(id) && G.region === q.region }), was = f.sits; f.sits = (dt, d) => { was(dt, d); f.mute = true; }; f.mute = true;
    addSpot({ id: 'ship:wright:' + id, zone: q.zone, x: q.x, z: q.z, r: 2.1, get label() { return 'Have your ship mended (' + cost() + ' gold)'; }, when: () => there(id) && !busy && Hull.hp < FULL - 0.5, act: mend }); }
}
G.actors.push({ id: 'ship:yards', team: 'folk', act: null, dead: true, zone: 'none', pos: { x: 0, y: -999, z: 0 }, hitting: () => false, update: tick });
