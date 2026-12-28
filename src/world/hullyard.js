// The shipwright on the quay (Session 3973; world/hull.js): one at Redmouth's jetty and one at Portclare's, there by day and by night while a ship that can be hurt lies tied up. For gold they make her whole;
// one who has not the whole of it is mended for as much as they have. No talk: what they do is on the prompt. On links alone, by the world's flag `hull`. Where they stand, what they ask and how long it takes are first guesses.
import { G, say } from '../game/ctx.js';
import { S, flag, pay } from '../game/state.js';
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
  'wright:portclare': man({ woman: true, hairStyle: 'tail', skin: 0x9a6a46, hair: 0x2a1d14, tunic: 0x6d5a3e, sleeve: 0xc4b99e, apron: 0x6a4a30, faceSeed: 62, shoulders: 1.0 }),
});
export const YARDS = { redmouth: { zone: 'vale', region: 'vale', x: 341.6, y: 1.35, z: 348.4, yaw: -2.2 }, portclare: { zone: 'coast', region: 'coast', x: 599.3, y: 3.5, z: 759.2, yaw: -0.9 } };
/* she lies on a bank, and you are ashore without her: either of them can raise her */
const lost = () => !!flag('hull') && !!S.w.wreck && !!S.w.wreck.home;
const made = {}, there = (id) => lost() || !!flag('hull') && !!G.sail && G.sail.on && !!Gangway.tied && Gangway.tied.q.id === id;
/* what it costs to have all of her back; and how much of her what you carry buys */
export const cost = () => Math.max(1, Math.ceil((FULL - Hull.hp) * PRICE));
let busy = false;
export function mend() {
  if (busy) return; const all = cost(), gold = Math.min(all, S.c.gold); if (gold < 1) { G.emit('note', 'She will be ' + all + ' gold to mend. You have none.'); return; }
  busy = true; const w = S.w; fadeTo(1, 0.7); for (let i = 0; i < 6; i++) after(0.8 + i * 0.32 + (i > 2 ? 0.25 : 0), () => say('hull_nail', G.player.pos, 0.6));
  after(3.2, () => { busy = false; fadeTo(0, 1); if (S.w !== w || !pay(gold)) return; if (gold >= all) { Hull.whole(); G.emit('note', 'Your ship is mended.'); } else { const h = Hull.row, hp = Math.min(FULL, h.hp + gold / PRICE); h.holes = []; h.shut = []; h.hp = hp; Hull.draw(); G.emit('note', 'They have mended what ' + gold + ' gold will mend. Her holes are shut.'); } G.emit('save'); });
}
/* raised, and brought in: a night. One with too little gives what they have, and it is three */
const raising = (id) => { const all = Sinking.price(id), poor = S.c.gold < all; return { gold: poor ? S.c.gold : all, nights: poor ? SINK.nights : 1 }; };
export function raise(id) {
  if (busy || !lost()) return; const { gold, nights } = raising(id), w = S.w; busy = true; G.control = false; fadeTo(1, 1); for (let i = 0; i < 6; i++) after(1.2 + i * 0.32 + (i > 2 ? 0.3 : 0), () => say('hull_nail', G.player.pos, 0.6));
  after(3.8, () => { busy = false; if (S.w !== w) return; if (gold) pay(gold); const h = G.sky.hour, at = S.w.wreck.at; S.w.day += nights - (h > 20 ? 1 : 0); G.sky.hour = 8; Sinking.raised(id); G.emit('banner', 'Your ship is raised', nights > 1 ? nights + ' nights later' : 'The next morning'); if (((S.w.sunk || {})[at] || []).length) after(5, () => G.emit('note', 'What you were trading is where she lay.')); G.emit('save'); fadeTo(0, 1.4, () => { G.control = true; }); });
}
function tick() {
  if (!G.started || !S.w || !flag('hull')) return; for (const id in YARDS) { const q = YARDS[id]; if (made[id] || G.region !== q.region || !there(id)) continue;
    const f = made[id] = sitting('wright:' + id, { x: q.x, z: q.z, yaw: q.yaw, zone: q.zone, name: '', where: () => ({ ...q, does: 'wipe', there: true }), shown: () => there(id) && G.region === q.region }), was = f.sits; f.sits = (dt, d) => { was(dt, d); f.mute = true; }; f.mute = true;
    addSpot({ id: 'ship:wright:' + id, zone: q.zone, x: q.x, z: q.z, r: 2.1, get label() { if (lost()) { const r = raising(id); return r.nights > 1 ? 'Have your ship raised (' + (r.gold ? 'all your gold' : 'for nothing') + ', ' + r.nights + ' nights)' : 'Have your ship raised (' + r.gold + ' gold)'; } return 'Have your ship mended (' + cost() + ' gold)'; }, when: () => there(id) && !busy && (lost() || Hull.hp < FULL - 0.5), act: () => (lost() ? raise(id) : mend()) }); }
}
G.actors.push({ id: 'ship:yards', team: 'folk', act: null, dead: true, zone: 'none', pos: { x: 0, y: -999, z: 0 }, hitting: () => false, update: tick });
