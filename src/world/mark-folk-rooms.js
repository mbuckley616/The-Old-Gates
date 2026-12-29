/* Who is in the Mark's rooms, by the hour (Session 4044): the captains' hall and the alehouse at Port Blackhand, and the Hall of the Seven. They are kept by Ironhaven's own controller
   (ironhaven-roomfolk.js, whose head says what it does) and written as its cast is, except that where each one is, is not said here: a room's own row has it (`keep`, Session 4037's:
   { id, x, z, y, yaw, does }), and this says who has each place, when, and what they do there. A seat's height and the wall the door is in are measured the first time the room is entered.
   Nobody has a line, nobody sells, nothing is saved */
import { G } from '../game/ctx.js';
import { Zones } from './collide.js';
import { Voices } from '../game/voices.js';
import { LOOKS } from './ironhaven-folk-body.js';
import { CAST } from './ironhaven-roomfolk-cast.js';
import './ironhaven-roomfolk.js';
import { CAPTAINS } from './mark-rooms-captains.js';
import { ALEHOUSE } from './mark-rooms-alehouse.js';
import { KEEP_HALL } from './mark-rooms-keep.js';
import { BATHS } from './mark-rooms-baths.js';
import { INN } from './mark-rooms-inn.js';
import { COUSINS } from './mark-rooms-cousins.js';
import { lookName } from './mark-folk-body.js';

/* the voices tell a woman by the first word of her look's name */
const named = (k, sat, bath) => { const id = lookName(k, { sat, bath }), o = LOOKS[id], n = (o.woman ? (o.child ? 'girl' : 'woman') : o.child ? 'boy' : 'man') + ':' + id; LOOKS[n] = o; return n; };
const _q = { x: 0, z: 0 };
function doorOf(id) { const [x, z, yaw, y = 0] = G.rooms[id].row.stand, Z = Zones[id], bx = Math.sin(yaw), bz = Math.cos(yaw); let d = 0; for (; d < 4; d += 0.05) { _q.x = x + bx * d; _q.z = z + bz * d; if (Z.resolve(_q, 0.15, y, 1.6)) break; } return { x: x + bx * (d + 0.12), z: z + bz * (d + 0.12), yaw, w: 1.6, h: 2.6, y }; }
/* how high what they sit or lie on is: the floor laid on it */
const seatOf = (id, q) => { const h = Zones[id].groundAt(q.x, q.z, q.y + 0.75) - q.y; return h > 0.25 && h < 0.8 ? h : 0.46; };
const room = (row, does, people, talk) => {
  const id = row.id, by = {}; for (const q of row.keep) by[q.id] = q; for (const k in does) if (!by[k]) throw new Error(`mark rooms: ${id} has no place ${k}`); let places = null, door = null; const sits = (q) => q.does === 'sit' || does[q.id] === 'mend';   /* (who mends has a stool or a bench to do it on: the weavers stood in theirs; Session 4063) */ Voices.PLACE[id] = talk;
  CAST[id] = { talk, get door() { return door || (door = doorOf(id)); },
    get places() { if (places) return places; places = {}; for (const k in does) { const q = by[k], sit = sits(q), lie = q.does === 'lie', wet = sit && q.y < 0, y = lie ? Math.max(0, q.y - 0.55) : wet ? q.y - 0.3 : q.y;   /* (a seat in the water is given by its own top) */ places[k] = [q.x, q.z, q.yaw, does[k], { ...(y ? { y } : {}), ...(sit ? { h: wet ? 0.3 : seatOf(id, q), on: 'chair' } : lie ? { h: q.y - y, on: 'lie' } : {}) }]; } return places; },
    people: people.map(([look, day, o]) => [named(look, day.some((d) => d.slice(2).flat().some((q) => by[q] && sits(by[q]))), !!(o && o.bath)), day, o || {}]) };
};
const CREW = ['hand1', 'handw1', 'hand2', 'hand3', 'handw4', 'hand4', 'hand5', 'handw2', 'hand6', 'handw3', 'fine2', 'haul1', 'fine1', 'haul3', 'rope1', 'smith4'];
const long = (ids, a, b, n = 0) => ids.map((id, i) => [CREW[(i * 3 + n) % CREW.length], [[a + (i % 4) * 0.25, b - (i % 3) * 0.3, id]]]);

/* the captains' hall: ten at the long table when it is dark, a few at it at noon, and somebody at the spit all day */
{ const cap = Array.from({ length: 10 }, (_, i) => 'captain-' + (i + 1)); room(CAPTAINS, { ...Object.fromEntries(cap.map((k, i) => [k, i % 3 === 0 ? 'talk' : i % 3 === 1 ? 'eat' : 'drink'])), cook: 'stir', spit: 'stand', 'crew-1': 'dice', 'crew-2': 'drink', 'crew-3': 'dice', 'fire-west-1': 'lap', 'fire-west-2': 'doze', 'door-1': 'stand', 'door-2': 'back', 'fire-east-1': 'warm', 'fire-east-2': 'talk', 'fire-east-3': 'drink', 'waiting-1': 'lap', 'waiting-2': 'lap', 'asleep-west': 'sleep', 'chart-2': 'stand' },
  [...long(cap, 17.6, 23.6), ['fish2', [[7, 21, ['cook', 40, 'spit', 14]]]], ['hand6', [[9, 16.5, 'crew-1'], [19, 24, 'crew-1']]], ['handw3', [[9.4, 16.5, 'crew-3'], [19.2, 24, 'crew-3']]], ['port2', [[12, 14, 'crew-2'], [18, 23, 'crew-2']]], ['old1', [[8, 22, 'fire-west-1']], { old: 1 }], ['old3', [[9, 21.4, 'fire-west-2']], { old: 1 }], ['hand2', [[10, 17, 'fire-east-1']]], ['fine1', [[10.5, 17, 'fire-east-2']]], ['hand5', [[10.8, 16.8, 'fire-east-3']]], ['haul2', [[7, 22, 'door-1']]], ['handw4', [[7, 22, 'door-2']]], ['port3', [[10, 15, 'waiting-1']]], ['man1', [[10.4, 14.6, 'waiting-2']]], ['haul4', [[23.5, 11, 'asleep-west']]], ['hand3', [[11, 16, 'chart-2']]]],
  { half: 16, room: 0.35, hall: 0.3, vol: 0.95, table: 1, rough: 19 }); }
/* the alehouse: never empty, and one asleep in it at any hour */
room(ALEHOUSE, { host: 'wipe', 'drinker-1': 'drink', 'drinker-2': 'talk', 'card-1': 'dice', 'card-2': 'drink', 'card-3': 'dice', 'capstan-1': 'talk', 'capstan-2': 'talk', 'stove-west': 'warm', settle: 'doze', 'pew-1': 'drink', 'pew-2': 'lap', 'good-chair': 'lap', asleep: 'sleep' },
  [['sell5', [[8, 2, 'host']]], ['hand4', [[11, 15, 'drinker-1'], [17, 1, 'drinker-1']]], ['handw2', [[17.5, 1, 'drinker-2']]], ['rope3', [[13, 17.5, 'card-1'], [18, 1.5, 'card-1']]], ['fish5', [[18.4, 1, 'card-2']]], ['hand6', [[13.2, 17.5, 'card-3'], [18, 1.5, 'card-3']]], ['haul3', [[18, 24, 'capstan-1']]], ['port1', [[18.2, 24, 'capstan-2']]], ['old2', [[9, 23, 'stove-west']], { old: 1 }], ['old4', [[10, 22, 'settle']], { old: 1 }], ['hand1', [[19, 0.5, 'pew-1']]], ['handw1', [[19.3, 0.5, 'pew-2']]], ['fine2', [[16, 23, 'good-chair']]], ['haul1', [[2, 14, 'asleep']]]],
  { half: 9, room: 0.3, vol: 1, table: 1, rough: 18, floors: 1 });
/* the great hall: seven in the seven chairs from two in the afternoon until four, and one before them who has something to answer for; the benches full at supper */
{ const B = [0, 1, 2].flatMap((i) => ['w', 'e'].flatMap((s) => ['in', 'out'].map((e) => `bench-${i}${s}-${e}`))), cap = Array.from({ length: 7 }, (_, i) => 'captain-' + (i + 1)), WHO = ['hand2', 'handw4', 'fine2', 'hand5', 'handw3', 'hand4', 'hand1'];
  room(KEEP_HALL, { ...Object.fromEntries(cap.map((k, i) => [k, i % 3 === 1 ? 'talk' : 'lap'])), speaker: 'chat', clerk: 'tally', 'door-1': 'stand', 'door-2': 'back', cook: 'stir', 'cook-boy': 'sweep', ...Object.fromEntries(B.map((k, i) => [k, ['talk', 'eat', 'drink', 'talk'][i % 4]])), armourer: 'oil', leech: 'stand', asleep: 'sleep', loft: 'back' },
    [...cap.map((k, i) => [WHO[i], [[13.4 + i * 0.06, 16.4, k], ...(i % 2 ? [[18.4, 22, B[i]]] : [])]]), ['hand3', [[13.8, 16.2, 'speaker']]], ['man1', [[9, 12, 'clerk'], [13.5, 17, 'clerk']]], ['haul2', [[6, 23, 'door-1']]], ['handw1', [[6.4, 23, 'door-2']]], ['wife4', [[7, 21, 'cook']]], ['port4', [[7.4, 20, 'cook-boy']]], ...long(B.filter((_, i) => i % 2 === 0 || i > 6), 11.4, 13.3, 2), ...long(B.filter((_, i) => !(i < 7 && i % 2)), 18, 22.6, 5), ['smith2', [[8, 17, 'armourer']]], ['oldw1', [[8, 18, 'leech']], { old: 1 }], ['handw2', [[14, 16.4, 'loft']]], ['haul4', [[22.8, 10.5, 'asleep']]]],
    { half: 20, room: 0.4, hall: 0.55, vol: 0.9, table: 1, rough: 19.5 }); }
/* the hot baths: four in the pool in their linen from morning till late, those who have come out by the stove, and whoever keeps it */
room(BATHS, { 'bather-1': 'lap', 'bather-2': 'lap', 'bather-3': 'doze', 'bench-1': 'talk', 'bench-2': 'talk', talker: 'lap', keeper: 'stand', stove: 'doze' },
  [['haul1', [[7.5, 14, 'bather-1']], { bath: 1 }], ['handw4', [[15, 22.6, 'bather-1']], { bath: 1 }], ['wife1', [[9, 21, 'bather-2']], { bath: 1 }], ['old2', [[8, 22, 'bather-3']], { bath: 1, old: 1 }], ['handw2', [[16, 22, 'bench-1']]], ['rope2', [[16.2, 22, 'bench-2']]], ['man2', [[10, 20, 'talker']]], ['wife4', [[6.4, 23, 'keeper']]], ['old3', [[9, 21, 'stove']], { old: 1 }]],
  { half: 12, room: 0.4, hall: 0.5, vol: 0.85, rough: 19 });
/* the inn: the host, whoever has the settle and the hearth, and the long table at noon and from dusk */
room(INN, { host: 'wipe', settle: 'doze', hearth: 'warm', 'table-1': 'eat', 'table-2': 'talk', 'table-3': 'drink', 'table-4': 'talk', alone: 'drink', chart: 'lap', asleep: 'sleep', gallery: 'rail' },
  [['sell3', [[6.5, 1, 'host']]], ['old4', [[9, 21.5, 'settle']], { old: 1 }], ['oldw3', [[10, 21, 'hearth']], { old: 1 }], ...[['hand2', 1], ['handw1', 2], ['haul3', 3], ['port1', 4]].map(([k, i]) => [k, [[11.6 + i * 0.1, 13.6 + i * 0.1, 'table-' + i], [17.4 + i * 0.2, 23.4, 'table-' + i]]]), ['fine2', [[17, 23, 'alone']]], ['man1', [[14, 19, 'chart']]], ['hand5', [[23.2, 9, 'asleep']]], ['handw3', [[18, 22, 'gallery']]]],
  { half: 9, room: 0.35, vol: 0.95, table: 1, rough: 18.6, floors: 1 });
/* the cousins' hall: three houses' worth of women at the loom and the sail, the oldest in her chair, and the children in and out */
room(COUSINS, { oldest: 'doze', 'weaver-1': 'mend', 'weaver-2': 'mend', 'girl-at-loom': 'mend', sailmaker: 'mend', cook: 'stir', mother: 'lap', 'child-table-1': 'eat', 'child-table-2': 'eat', 'child-boat': 'stand', uncle: 'drink' },
  [['oldw1', [[8, 21, 'oldest']], { old: 1 }], ['wife2', [[7.4, 17.5, 'weaver-1']]], ['handw2', [[8, 18, 'weaver-2']]], ['girl3', [[9, 16, 'girl-at-loom']]], ['sail1', [[7.6, 18, 'sailmaker']]], ['wife3', [[6.6, 20.4, 'cook']]], ['fine3', [[9, 21, 'mother']]], ['boy3', [[7.2, 9, 'child-table-1'], [12, 13.2, 'child-table-1'], [18, 19.4, 'child-table-1']]], ['girl1', [[7.4, 9, 'child-table-2'], [12.1, 13.3, 'child-table-2'], [18, 19.5, 'child-table-2']]], ['boy2', [[10, 11.8, 'child-boat'], [14, 17, 'child-boat']]], ['hand4', [[17, 22.6, 'uncle']]]],
  { half: 9, room: 0.35, vol: 0.9, table: 1, rough: 19, floors: 1 });
