/* Who is heard talking, where you are (Session 3621). It looks round seven times a second at whoever is about, and hands `Sound.chat` a
   row for each; core/chatter.js turns the rows into sound, and has the rule of how loud. Nothing here decides anything, and nothing is saved.

   WHO TALKS. Somebody awake, at something one talks over (`OVER`, by what they are doing and how much of a talker it makes them),
   with company within COMPANY metres. One alone says nothing, or hums at their work. In a company of k a little under half speak at a
   time, and take turns; two whose hands show whose turn it is are heard as they are seen. One who walks alone, or stands guard, is silent.
   WHERE. A room has its manner (`PLACE`). Somebody in another room is heard through its wall, from its door, and more as the door opens;
   somebody on another floor through the boards. A room of Ironhaven's that you are not in has nobody made in it, so its people are counted off the
   hour (`houseful`) and heard at its street door.
   THEY NOTICE (`hush`). A weapon drawn quiets those within DRAWN metres; a blow, or one struck dead, the whole place. Each is silent for a while and then
   takes up again, the furthest from it first. One you stand over drops their voice, and while somebody talks with you everybody's is lower */
import { G, say } from './ctx.js';
import { Talk } from './quests.js';
import { roomAt } from '../world/layout.js';
import { ROOFS, shelterAt } from '../world/shelter.js';
import { hash2, strSeed, smooth, clamp } from '../core/util.js';

const EVERY = 0.14, REACH = 48, COMPANY = 3.2, DRAWN = 8, OVERHEAR = 1.9;
/* how much of a talker each thing makes of whoever is doing it, 0 to 1. What is not here is done in silence */
const OVER = { talk: 1, chat: 1, argue: 1.25, watch: 0.6, clap: 0.4, sell: 0.9, dice: 0.9, drink: 0.75, eat: 0.7, meal: 0.7, look: 0.6, warm: 0.6, wipe: 0.55, serve: 0.55, arms: 0.55, game: 0.4, lap: 0.35, stand: 0.45, rail: 0.45, mend: 0.4, scrub: 0.45, lift: 0.35, oil: 0.35 };
/* and what one alone may hum over */
const HUMS = new Set(['wipe', 'sweep', 'scrub', 'hoe', 'mend', 'stir', 'spin', 'hang', 'dip']);
const TABLE = { eat: ['spoon_plate', 'spoon_plate', 'cup_down'], meal: ['spoon_plate'], drink: ['cup_down', 'cup_down', 'cups_meet'], talk: ['cup_down'], dice: ['dice_roll'] }, READS = new Set(['read', 'copy', 'shelve', 'rung', 'lap']);

/* A place's manner. half: metres at which a voice is half as loud. room, hall: how much its short echo and the long one answer. vol: how loud they
   are there. laugh: how readily they laugh. rough: from what hour it is loud, and called across the room, but not merry (the Mark's). merry: from what hour the talk is merry. only: a manner everyone there has, at what (`at`) and
   how loud. floors: what is above is heard through boards. table: things put down at table are heard */
const PLACE = {
  'iron-inn': { half: 12, room: 0.5, hall: 0.03, laugh: 1.3, merry: 18.6, table: 1 },
  'iron-barracks': { half: 11, room: 0.55, hall: 0.08, laugh: 0.8, merry: 18.2, table: 1 },
  'iron-keep': { half: 13, room: 0.25, hall: 0.5, vol: 0.72, laugh: 0.15, table: 1 },
  'iron-library': { half: 5, room: 0.1, hall: 0.12, vol: 0.55, only: 'whisper', at: READS, share: 0.3, near: 5.5, pages: 1 },
  'iron-chapel': { half: 9, room: 0.1, hall: 0.6, vol: 0.42, only: 'prayer', at: new Set(['pray', 'lap']), share: 0.5, near: 99 },
  'iron-smithy': { half: 10, room: 0.4, vol: 1.1, only: 'shout', at: new Set(['hammer', 'fire', 'tongs', 'heave', 'grind', 'sweep']), share: 0.6, near: 99 },
  'iron-furnace': { half: 17, room: 0.3, hall: 0.3, vol: 1.5, only: 'shout', at: new Set(['tongs', 'stir', 'heave', 'stand', 'sweep', 'rail']), share: 0.7, near: 99 },
  'iron-herald': { half: 8, room: 0.35, hall: 0.06, vol: 0.75, floors: 1 }, 'iron-supplies': { half: 9, room: 0.45 },
  'iron-lakegate': { half: 9, room: 0.5, hall: 0.15, laugh: 0.4, floors: 1 }, 'iron-oldhouse': { half: 6, room: 0.25, floors: 1, table: 1 }, 'iron-finehouse': { half: 6, room: 0.25, vol: 0.8, floors: 1, table: 1 },
  'iron-room': { half: 7 },
  inn: { half: 8, room: 0.4, laugh: 1, merry: 19.6, floors: 1, table: 1 }, 'wick-inn': { half: 8, room: 0.4, laugh: 0.9, merry: 19, floors: 1, table: 1 },
  /* the Mark's streets (Session 4044): a harbour town out of doors, loud at its work. Its talk is never the wide bright kind, it laughs seldom, and one alone there
     hums low and in the minor (his word on its music, 29 Dec 2026: a hard place full of hard people; Session 4087) */
  mark: { half: 6, room: 0, hall: 0.05, laugh: 0.3, vol: 1.05, hum: 'dirge' },
  street: { half: 7, room: 0, hall: 0.02, laugh: 0.3, vol: 0.95 }, house: { half: 7, room: 0.3, floors: 1, table: 1 },
};
const WOMAN = /^(goodwife|woman|lady|oldwoman|widow|girl)/, WOMEN = new Set(['edna', 'mira', 'nessa', 'sera']);

/* a voice of one's own: which throat, and a hair higher or lower */
const known = new Map();
function voice(id, she, child) {
  let v = known.get(id); if (!v) { const h = strSeed('voice:' + id); known.set(id, v = { h, v: (h % 4) * 2 + (she || child ? 1 : 0), rate: (0.94 + ((h >>> 8) % 100) / 100 * 0.12) * (child ? 1.26 : 1) }); } return v;
}
const rows = []; let people = [], here = null;   /* `here`: the room you are in, or null out of doors */
/* somebody: what they do (`does`), whose turn the hands say it is (`on`), the room they are in, and whether they are behind a wall */
function put(id, she, child, x, y, z, does, more) { people.push({ id, she, child, x, y, z, does, on: null, room: null, wall: 0, still: true, ...more }); }

/* ---------------- who is where ---------------- */
const fnName = (g) => (typeof g === 'function' ? 'sell' : g);
function vale(p, here) {
  const doorOf = (id) => { const o = G.built.doors.find((d) => d.id === id); return o ? clamp(o.open || 0, 0, 1) : 0; }, put_ = (f, she, child, does, walks) => {
    if (Math.abs(f.pos.x - p.pos.x) > REACH || Math.abs(f.pos.z - p.pos.z) > REACH) return; const r = roomAt(f.pos.x, f.pos.z), id = r ? r.id : null; let x = f.pos.x, z = f.pos.z, y = f.pos.y + 1.4, wall = 0;
    if (id !== here) { const own = id || here, F = G.built.fronts[own], open = doorOf(own); wall = 1 - 0.62 * open; if (F && id) { x = F.at[0]; z = F.at[1]; } }
    put(f.id, she, child, x, y, z, does, { room: id, wall, still: !walks, at: [f.pos.x, f.pos.z] });
  };
  for (const f of G.folk) { if (f.away || f.zone !== 'vale' || !f.day && !f.home) continue; const q = f.day && f.day.q; if (q && q.hide) continue; const walks = !!q && !q.there && !q.post; put_(f, WOMEN.has(f.id), f.id === 'finn', walks ? null : q && q.abed ? 'sleep' : q && q.leg.does ? q.leg.does : f.gesture === 'hammer' ? null : 'arms', walks); }
  for (const f of G.town || []) { const q = f.at; if (!q || q.hide) continue; put_(f, !!f.o.look.dress || f.o.look.hairStyle === 'tail', false, q.there ? fnName(q.gesture) : null, !q.there); }
}
function wood(p) {
  const mine = shelterAt('deepwood', p.pos.x, p.pos.y, p.pos.z), inn = !!mine && mine.id === 'wick-inn', door = ROOFS.find((r) => r.id === 'wick-inn-hood');
  for (const f of G.wick || []) {
    if (f.inside || Math.abs(f.pos.x - p.pos.x) > REACH || Math.abs(f.pos.z - p.pos.z) > REACH) continue; const q = f.place(G.sky.hour), s = shelterAt('deepwood', f.pos.x, f.pos.y, f.pos.z), in_ = !!s && s.id === 'wick-inn', wall = in_ === inn ? 0 : 0.6;
    put(f.id, !!f.o.look.dress || f.o.look.hairStyle === 'tail', false, wall && in_ && door ? door.x : f.pos.x, f.pos.y + 1.4, wall && in_ && door ? door.z : f.pos.z, q.there ? fnName(q.gesture) : null, { room: in_ ? 'wick-inn' : null, wall, still: q.there, at: [f.pos.x, f.pos.z] });
  }
  return inn ? 'wick-inn' : null;
}
/* two at the same talk show by their hands whose turn it is (`talk` and `chat`, world/ironhaven-roomfolk-poses.js) */
const turnOf = (c, k) => Math.sin(G.t * k + (c.pair || 0)) * (c.turn || 1) > -0.2;
function room(id) {
  const F = G.roomfolk; if (!F || F.in !== id) return;
  for (const c of F.people) { if (c.gone || c.o.guard) continue; const does = c.path || !c.at ? null : c.at.does; put(c.id, WOMAN.test(c.look), c.look === 'boy', c.pos.x, c.pos.y + (c.at && c.at.on && c.k > 0.5 ? 1.1 : 1.5), c.pos.z, does, { room: id, still: !c.path, on: (does === 'talk' || does === 'chat') && c.with ? turnOf(c, 0.37) : null, deep: c.at && c.at.on === 'lie' }); }
}
function city(p) {
  for (const T of [G.ironfolk, G.coastfolk, G.markfolk]) if (T && T.on && T.plan.where === G.zone) for (const c of T.people) {
    if (c.hide || c.pos.y === 0 || c.d > REACH || (c.feet && c.feet.away)) continue; const w = c.lead;
    put(c.id, WOMAN.test(c.name) || c.name.startsWith('mark:') && !!c.look.o.woman, !!c.o.child, c.pos.x, c.pos.y + 1.45, c.pos.z, c.there ? c.does : w || T.people.some((q) => q.lead === c && !q.hide) ? 'chat' : null, { still: c.there });
  }
  /* and what comes out of the houses: a houseful behind its street door */
  if (CASTS && G.rooms) for (const id in CASTS) { const R = G.rooms[id]; if (!R || Math.hypot(R.door.x - p.pos.x, R.door.z - p.pos.z) > 30) continue; const n = houseful(id, G.sky.hour); if (n > 0.2) rows.push({ id: 'house:' + id, x: R.door.x, y: R.door.y + 1.5, z: R.door.z, n, wall: 0.82, vol: PLACE[id].only ? 0.5 : 1, hush: struck(R.door.x, R.door.z) }); }
}
let CASTS = null, sent = false;
/* how many are talking in a room of Ironhaven's at an hour, by the days written for them */
const within = (h, a, b) => (a < b ? h >= a && h < b : h >= a || h < b);
export function houseful(id, h, casts = CASTS) {
  const row = casts && casts[id], P = PLACE[id]; if (!row || !P) return 0; let n = 0, all = 0;
  for (const [, day, o = {}] of row.people) { if (o.guard) continue; const leg = day.find(([a, b]) => within(h, a, b)); if (!leg) continue; const does = row.places[typeof leg[2] === 'string' ? leg[2] : leg[2][0]][3], k = P.only ? (P.at.has(does) ? P.share * 0.5 : 0) : OVER[does] || 0; if (k) { all++; n += k * k; } }
  return all > 1 ? n : 0;
}

/* ---------------- the hush ---------------- */
/* what has quieted people: { x, z, t (when), r (how far), hold (seconds the furthest are silent), more (and the nearest, so many longer) } */
let scares = [], armed = false;
export function hush(x, z, r, hold, more) { scares.push({ x, z, r, hold, more, t: G.t, zone: G.zone }); if (scares.length > 6) scares.shift(); }
/* how silent one at a place is because of it, 0 to 1: at once near it, as the word reaches them further off, and back over two seconds */
export function struck(x, z) {
  let k = 0; for (const s of scares) { if (s.zone !== G.zone) continue; const d = Math.hypot(x - s.x, z - s.z), t = G.t - s.t - d / 24; if (d > s.r || t < 0) continue; const back = s.hold + s.more * (1 - d / s.r); k = Math.max(k, smooth(0, 0.35, t) * (1 - smooth(back, back + 2.5, t))); } return k;
}
G.on('hit', (att, tgt, dmg) => { if (!tgt || !tgt.pos || tgt.zone !== G.zone || !G.player || Math.hypot(tgt.pos.x - G.player.pos.x, tgt.pos.z - G.player.pos.z) > 40) return; void dmg; const last = scares[scares.length - 1], dead = tgt.hp <= 0; if (!dead && last && last.r > 30 && G.t - last.t < 1) return; hush(tgt.pos.x, tgt.pos.z, 45, dead ? 11 : 6, dead ? 9 : 5); });

/* ---------------- the talk ---------------- */
/* the companies: who has whom within reach. Each is given a number, and how many are in it */
function companies(P, near) {
  const L = people, n = L.length; for (let i = 0; i < n; i++) { L[i].g = i; L[i].k = 1; } const root = (i) => { while (L[i].g !== i) i = L[i].g; return i; };
  for (let i = 0; i < n; i++) { const a = L[i]; if (!a.w) continue; for (let j = i + 1; j < n; j++) { const b = L[j]; if (!b.w || a.room !== b.room || Math.abs(a.y - b.y) > 1.6) continue; const ax = a.at ? a.at[0] : a.x, az = a.at ? a.at[1] : a.z, bx = b.at ? b.at[0] : b.x, bz = b.at ? b.at[1] : b.z; if (Math.hypot(ax - bx, az - bz) < near) L[root(j)].g = root(i); } }
  for (let i = 0; i < n; i++) { L[i].g = root(i); if (L[i].w && L[i].g !== i) L[L[i].g].k++; }
}
/* the rows of a place, as `Sound.chat` wants them */
function gather() {
  const p = G.player, zone = G.zone; rows.length = 0; people = []; here = null;
  if (zone === 'vale') { const r = roomAt(p.pos.x, p.pos.z); here = r ? r.id : null; vale(p, here); }
  else if (zone === 'deepwood') here = wood(p); else if (zone === 'ironhaven' || zone === 'mark') city(p); else if (PLACE[zone]) { here = zone; room(zone); }
  /* those met on the roads (world/roadside-person.js; Session 3900): `does` as anybody's, `turn` whether it is theirs to speak */
  for (const f of G.wayfarers || []) if (f.zone === zone && f.does && f.rig.root.visible && Math.abs(f.pos.x - p.pos.x) < REACH && Math.abs(f.pos.z - p.pos.z) < REACH) put(f.id, f.she, f.child, f.pos.x, f.pos.y + 1.4 * f.scale, f.pos.z, f.does, { on: f.turn });
  const h = G.sky.hour, P = PLACE[here] || (here ? PLACE.house : zone === 'mark' ? PLACE.mark : PLACE.street);
  /* the room to let is over the inn: what is under its boards */
  if (zone === 'iron-room' && CASTS) { const n = houseful('iron-inn', h); if (n > 0.2) rows.push({ id: 'house:below', x: p.pos.x, y: p.pos.y - 4, z: p.pos.z, n, wall: 0.86, vol: 1 }); }
  for (const c of people) c.w = P.only && c.room === here ? (P.at.has(c.does) ? 1 : 0) : OVER[c.does] || 0;
  companies(P, P.near || COMPANY); const five = Math.floor(G.t / 5);
  for (const c of people) {
    const V = voice(c.id, c.she, c.child), Q = c.room === here ? P : PLACE[c.room] || (c.room ? PLACE.house : zone === 'mark' ? PLACE.mark : PLACE.street), k = people[c.g].k; let manner = Q.merry && (h >= Q.merry || h < 3) ? 'merry' : 'talk', vol = c.w * (Q.vol || 1), on = c.on; const rough = Q.rough && (h >= Q.rough || h < 3); if (rough) vol *= 1.12;
    if (c.does === 'sleep' || c.does === 'doze') { manner = 'snore'; vol = V.h % 5 < 2 ? 0.3 : 0.16; on = true; }
    else if (c.w && k > 1) {
      if (Q.only) { manner = Q.only; on = hash2(V.h, Math.floor(G.t / 9 + (V.h % 9) / 9), 7) < Q.share; }
      else {
        if (on === null && k > 2) on = hash2(V.h, Math.floor(G.t / 5 + (c.g % 5) / 5), 3) < 0.45;
        else if (on === null) { const o = people.find((q) => q !== c && q.w && q.g === c.g), other = o ? voice(o.id, o.she, o.child).h : 0; on = (hash2(Math.min(V.h, other), Math.floor(G.t / 6), 5) < 0.5) === (V.h < other); }   /* of two, one at a time */
        /* now and then a call over the heads of the rest; a trader's is his trade */
        if (hash2(V.h, five, 11) < (c.does === 'sell' ? 0.4 : manner === 'merry' || rough ? 0.05 : 0.008)) { manner = 'shout'; vol *= c.does === 'sell' ? 0.7 : 0.9; on = true; }
      }
    } else if (HUMS.has(c.does) && V.h % 3 === 0 && !Q.only) { manner = Q.hum || (/^mark/.test(zone) ? 'dirge' : 'hum'); vol = 0.32; on = true; } else continue;
    const d = Math.hypot(c.x - p.pos.x, c.y - 1.4 - p.pos.y, c.z - p.pos.z); let wall = c.wall; if (Q.floors && c.room === here && Math.abs(c.y - 1.4 - p.pos.y) > 2.4) wall = Math.max(wall, 0.66);
    if (d < OVERHEAR && c.still && manner !== 'snore') vol *= 0.55;   /* you are standing over them */
    if (Talk.npc && Talk.id && Talk.npc.id === c.id) vol = 0;         /* and one who talks with you has your words, not these */
    rows.push({ id: c.id, x: c.x, y: c.y, z: c.z, v: V.v, rate: V.rate, manner, vol, on, wall, hush: manner === 'snore' ? 0 : struck(c.at ? c.at[0] : c.x, c.at ? c.at[1] : c.z) });
  }
  how.half = P.half; how.room = P.room || 0; how.hall = P.hall || 0; how.laugh = (P.laugh || 0) * (P.merry && h < P.merry && h > 3 ? 0.4 : 1); how.quiet = Talk.id ? 0.8 : G.Panels && G.Panels.current ? 0.45 : 0; return P;
}
const how = {};
/* the things of a table: a cup set down, a spoon on a plate, dice, a page */
function things(P, dt) {
  const one = (list, rate, vol) => { if (!list.length || Math.random() >= Math.min(1.6, rate * list.length) * dt) return; const c = list[Math.floor(Math.random() * list.length)]; const T = P.pages ? ['page_over'] : TABLE[c.does]; if (struck(c.x, c.z) > 0.3) return; say(T[Math.floor(Math.random() * T.length)], { x: c.x, y: c.y - 0.4, z: c.z }, vol * (0.6 + Math.random() * 0.5) * (1 - 0.7 * how.quiet)); };
  const L = people.filter((c) => c.still && !c.wall && c.room === here); if (P.pages) one(L.filter((c) => c.does === 'read' || c.does === 'copy' || c.does === 'lap'), 0.05, 0.5);
  if (P.table || P === PLACE['iron-lakegate']) { one(L.filter((c) => TABLE[c.does]), 0.1, 0.42); if (L.length > 4 && Math.random() < 0.035 * dt) { const c = L[Math.floor(Math.random() * L.length)]; if (struck(c.x, c.z) < 0.3) say('bench_scrape', { x: c.x, y: c.y - 1, z: c.z }, 0.3); } }
}

let t = 0;
export const Voices = {
  /* each frame, by the clock on the wall: a room talks on while a page of yours is open */
  update(dt) {
    const p = G.player; if (!p) return;
    if (p.armed && !armed && G.started) hush(p.pos.x, p.pos.z, DRAWN, 3, 3.5); armed = p.armed;
    if ((t -= dt) > 0 || !G.sound || !G.sound.ready) return; t = EVERY;
    if (!G.started || G.opening || p.dead && p.deadT > 2.5) { if (sent) { G.sound.chat([], {}); sent = false; } return; }
    if (!CASTS && !Voices.asked && (G.region === 'ironhaven' || G.zone.startsWith('iron-'))) { Voices.asked = true; import('../world/ironhaven-roomfolk-cast.js').then((m) => { CASTS = m.CAST; }).catch((e) => console.error('voices', e)); }
    const P = gather(); if (rows.length || sent) G.sound.chat(rows, how); sent = rows.length > 0; if (!G.paused) things(P, EVERY);
  },
  /* the rows as they stand now, for a check that has no ears */
  now() { gather(); return { rows: rows.map((r) => ({ ...r })), how: { ...how } }; },
  hush, struck, houseful, PLACE,
};
