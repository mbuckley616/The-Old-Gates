// What the journal knows besides its entries (backlog 3.7; Session 3594): the people you have met and the places you have
// found, when, and which entries name them. The book is drawn from this in ui/journal.js.
//
// The entries are `S.c.journal`, as they always were (`note`, game/state.js). Here is kept only the day and hour of a first
// meeting and a first finding, `S.c.seen` ({ people: { <id>: hours }, places: { '<region>/<name>': hours } }, in hours of
// the world's clock; 0 where it was before this was kept). A save from before has neither, and loses nothing: its people
// are read from `S.c.met`, and its places from what its quests, its rests and its maps say it must have found.
//
// A new place needs no line here: it is any named place of its region's map (world/mapmarks.js, one with `at`) or of its
// region's `names`. A person is anyone of FOLK with a name of their own, or a row of `MORE`.
import { G } from './ctx.js';
import { S, clockHours, seen as mark } from './state.js';
import { QUESTS, stage } from './quests.js';
import { FOLK } from '../world/layout.js';
import { REGIONS } from '../world/regions.js';
import { mapOf } from '../world/mapmarks.js';
import { REDMOUTH } from '../world/redmouth.js';

/* who is spoken to and is no row of FOLK */
const MORE = { goatherd: { name: 'Marren Hob', title: 'Goatherd', x: REDMOUTH.x, z: REDMOUTH.z } };
/* how a text names someone, where it is not the first word of their name (a title is no name: Brother, Captain) */
const CALLED = { oswin: 'Oswin', captain: 'Ronan', goatherd: 'Marren' };
/* and how it names a place, where it is not the whole name without its The */
const PLACE_CALLED = { 'vale/The North Door': 'north door|door in the north wall|Dungeon of Shadows', 'vale/The Old Watchtower': 'old watchtower', 'vale/The Crypt of First Light': 'crypt on a hill|by the crypt|crypt hill', 'vale/The Greywood': 'Greywood' };
/* what a save from before must have found: by a quest's stage, or a rest point */
const MUST = [['out_of_dark', 10, 'The Crypt of First Light'], ['out_of_dark', 100, 'Ashenmoor'], ['first_blood', 10, 'Ashenmoor'], ['first_blood', 20, 'The North Door'], ['strange_markings', 20, 'The North Door'], ['grey_wheat', 20, 'The Greywood'], ['strongbox', 20, 'The Old Watchtower']];
const MUST_REST = { crypt: 'The Crypt of First Light', inn: 'Ashenmoor', camp: 'The Crown’s Camp' };

const personRow = (id) => { const f = FOLK[id]; return f && !f.plain ? f : MORE[id] || null; };
/* a region's places as { key, name, x, z, r, region }, one a name */
const lists = {};
function placesOf(region) {
  if (lists[region]) return lists[region];
  const by = new Map(), def = REGIONS[region], put = (name, x, z, r) => { if (name && !by.has(name)) by.set(name, { key: region + '/' + name, name, x, z, r, region }); };
  for (const [x, z, r, name] of (region === 'vale' ? G.valeNames : def && def.names) || []) put(name, x, z, r);
  for (const m of mapOf(region).marks) if (m.at && m.kind !== 'way') put(m.name, m.x, m.z, m.near || 60);
  return (lists[region] = [...by.values()]);
}
const all = () => Object.keys(REGIONS).flatMap(placesOf);
const must = () => { const o = new Set(); for (const [q, s, n] of MUST) if (stage(q) >= s && !(n === 'The North Door' && G.act && G.act.on) /* (in the first act neither errand goes there: game/act-one.js; Session 3898) */) o.add('vale/' + n); for (const id in MUST_REST) if (S.c.found && S.c.found[id]) o.add('vale/' + MUST_REST[id]); return o; };

/* ---------------- what there is to find that no map had (Session 4144; Michael: "We need better map markers for a lot of the misc discoveries, like old buildings,
   jousting field, etc. Map looks very bare because those are not represented") ----------------
   [id, kind, x, z, how near is found, its chest's id where it has one]. By kind, and not by name: nobody has named them. `is` is the name of one that has a name already, and then
   it is found as that place is. Each is on its region's map once you have been there, and not before (ui/atlas.js, ui/minimap.js, which has the signs). A finding is kept with
   the others in `S.c.seen.places`, as '<region>/#<id>', and the journal says nothing of it; in a save from before, a place whose chest has been opened is found.
   `LEFT` are those with no mark on purpose. The `smoke` suite fails on a chest of the vale that is near none of these: a new place wants a row in one or the other */
export const KINDS = { ruin: 'A ruin', tower: 'A tower', field: 'A field', cave: 'A cave', camp: 'A camp', mill: 'A mill', landmark: 'A landmark' };
export const FINDS = {
  vale: [
    ['aqueduct', 'ruin', -640, -310, 45], ['shrine', 'ruin', 622, -408, 30], ['barrow', 'ruin', 540, 685, 30], ['hermit', 'ruin', 33, 861, 30], ['rath', 'ruin', -888, -320, 40], ['chapel', 'ruin', 581, 942, 30],
    ['columns', 'ruin', 252, 690, 30], ['theatre', 'ruin', -239, 405, 32], ['crannog', 'ruin', 775, 698, 30], ['barn', 'ruin', -605, 240, 30], ['huntlodge', 'ruin', -416, -188, 30], ['keepworks', 'ruin', -900, 205, 40], ['farmstead', 'ruin', -520, 350, 34, , 'The Burnt Farm'],
    ['tall', 'tower', 716, 130, 34, ''], ['roundtower', 'tower', -303, 847, 30], ['dovecote', 'tower', -445, -393, 28], ['cliffstair', 'tower', 831, -449, 30], ['tiltyard', 'field', -400, 200, 40],
    ['den', 'cave', 252, -283, 26], ['hollow', 'cave', 886, -78, 30], ['quarry', 'cave', 279, 890, 38], ['sinkhole', 'cave', -463, 877, 26], ['minehead', 'cave', 430, 861, 30],
    ['woodcut', 'camp', 121, 352, 30], ['caravan', 'camp', -773, 67, 30], ['mill', 'mill', -127, 310, 30],
    ['engine', 'landmark', -496, -97, 28], ['whale', 'landmark', 803, 863, 34], ['oldoak', 'landmark', -675, 863, 30], ['boulders', 'landmark', -773, 499, 34], ['wreck', 'landmark', 363, 282, 32], ['stack', 'landmark', 823, 546, 30], ['skerry', 'landmark', 411, 336, 14],
    ['stones', 'landmark', -29, -195, 30], ['falls', 'landmark', -140, -430, 40, , 'The Falls'],
    ['tor', 'landmark', -10, 603, 18], ['tor-knoll', 'landmark', 88, 104, 16], ['tor-rise', 'landmark', 8, -64, 16], ['tor-east', 'landmark', 344, 0, 16], ['tor-river', 'landmark', -128, -272, 16],
  ],
  deepwood: [
    ['kiln', 'ruin', 66, 214, 30, '', 'The Old Kiln'], ['dw-duelcourt', 'field', -220, -915, 28, , 'The Sword Court'], ['dw-lookout', 'tower', 300, -560, 28], ['dw-den', 'cave', -705, -745, 26], ['dw-lair', 'cave', -850, -600, 34],
    ['dw-mere-camp', 'camp', -282, -246, 26], ['lookout', 'camp', 159, -146, 24, ''], ['dw-mere-rock', 'landmark', -265, -176, 30], ['dw-crag', 'landmark', 498, -34, 24], ['dw-nest', 'landmark', -389, -458, 24], ['dw-road', 'landmark', 786, 377, 14], ['nest-mid', 'landmark', 211, -462, 24, ''], ['nest-east', 'landmark', 643, -769, 24, ''], ['nest-far', 'landmark', -721, -848, 24, ''],
  ],
  ironhaven: [
    ['ih-shieling-room', 'ruin', -700, 372, 28], ['ih-drift-pay', 'cave', -586, -566, 28], ['ih-boat', 'camp', -636, 152, 24], ['ih-hide', 'camp', -700, -40, 20, ''], ['ironhaven:farms:granary', 'ruin', 513, -297, 24], ['ironhaven:farms:cell', 'ruin', -677, 306, 20],
    ['ih-eyrie-head', 'landmark', 322, -658, 40], ['ih-cairn', 'landmark', 640, 470, 30, ''], ['ironhaven:farms:boat', 'landmark', 109, 362, 20],
  ],
  coast: [
    ['mills', 'mill', 40, -668, 60, 'coast:plain:mill', 'The windmills'], ['coast:danger:beacon', 'tower', 402, -912, 26], ['guard', 'tower', 666, -864, 24, ''], ['coast:danger:den', 'cave', -840, 400, 26], ['coast:oakwood:den', 'cave', -208, 957, 26],
    ['coast:danger:cart', 'camp', -905, -150, 26], ['coast:danger:picnic', 'camp', 262, 408, 24], ['coast:danger:poach', 'camp', -850, 722, 26], ['coast:danger:cove', 'camp', 636, 912, 30], ['coast:oakwood:burners', 'camp', -152, 818, 26],
    ['coast:danger:drowned', 'landmark', 422, 940, 26], ['coast:danger:stack', 'landmark', 800, -960, 26], ['coast:headland:needle', 'landmark', 846, -800, 24, , 'The Needle'], ['coast:danger:corn', 'field', -40, 96, 24], ['coast:plain:crow', 'field', -214, 151, 24], ['coast:plain:rick', 'field', 149, 297, 24],
  ],
};
export const LEFT = { climb: 'up the crypt’s own hill, and the crypt is on the map', ledge: 'the cave behind the falls: a secret, and only the falls are marked', wallow: 'a patch of mud', paddock: 'an empty pen', oldroad: 'it hangs in the sky, and is seen from half the vale', oldstones: 'on the map once somebody has told you of one (game/sitters.js)' };
const keyOf = (region, f) => region + '/' + (f[6] || '#' + f[0]);
/* those of a region that have been found: [{ id, kind, x, z, name }] */
export function finds(region) {
  const has = S.c.seen.places, taken = S.w.taken || {}; return (FINDS[region] || []).filter((f) => keyOf(region, f) in has || (f[5] !== '' && taken['chest:' + (f[5] || f[0])])).map((f) => ({ id: f[0], kind: f[1], x: f[2], z: f[3], name: f[6] || KINDS[f[1]] }));
}

/* asked twice a second of where the player stands, under the sky (game/play.js) */
export function lookAbout(region, x, z) {
  for (const p of placesOf(region)) if (!(p.key in S.c.seen.places) && Math.hypot(x - p.x, z - p.z) < p.r) mark('places', p.key, must().has(p.key) ? 0 : clockHours());
  for (const f of FINDS[region] || []) if (!f[6] && Math.hypot(x - f[2], z - f[3]) < f[4] && !(keyOf(region, f) in S.c.seen.places)) mark('places', keyOf(region, f), clockHours());
}
G.on('talkOpen', (t) => { if (t && t.npc && personRow(t.id) && !(t.id in S.c.seen.people)) mark('people', t.id, clockHours()); });

// ---- the index
const The = (s) => s.replace(/^The /, 'the ');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const whereIs = (region, x, z) => {
  let best = null, bd = 1e9; for (const p of placesOf(region)) { const d = Math.hypot(x - p.x, z - p.z), q = d / p.r; if (q < bd) { bd = q; best = p; } }
  return best ? (bd <= 1 ? (/^(Ashenmoor|Hearthwick|Ironhaven|Redmouth|The Greywood)$/.test(best.name) ? 'In ' : 'At ') : 'Near ') + The(best.name) : '';
};
/* everything with a page: { id: 'p:bram' | 'l:vale/Ashenmoor', kind, name, sub, x, z, region, at (hours, 0 unknown), re } */
export function index() {
  const c = S.c, ids = new Set([...Object.keys(c.met || {}), ...Object.keys(c.seen.people)]), found = new Set([...Object.keys(c.seen.places), ...must()]), o = [];
  for (const id of ids) { const f = personRow(id); if (f) o.push({ id: 'p:' + id, kind: 'person', name: f.name, sub: f.title || '', where: whereIs('vale', f.x, f.z), x: f.x, z: f.z, region: 'vale', at: c.seen.people[id] || 0, say: CALLED[id] || esc(f.name.split(' ')[0]), i: '' }); }
  for (const p of all()) if (found.has(p.key)) o.push({ id: 'l:' + p.key, kind: 'place', name: p.name, sub: '', where: 'In ' + The(mapOf(p.region).title || REGIONS[p.region].name || p.region), x: p.x, z: p.z, region: p.region, at: c.seen.places[p.key] || 0, say: PLACE_CALLED[p.key] || esc(p.name.replace(/^The /, '')), i: 'i' });
  const key = (n) => n.replace(/^(The|Brother|Captain) /, '');
  return o.sort((a, b) => (a.kind === b.kind ? key(a.name).localeCompare(key(b.name)) : a.kind === 'person' ? -1 : 1));
}
/* what is written already of a region's places, for the slip beside one on its map (ui/mapslip.js; Session 3907): each found, with the hours of the finding and the last entry that names it */
export function written(region) {
  const rows = index(), find = finder(rows), j = S.c.journal || [];
  return rows.filter((r) => r.kind === 'place' && r.region === region).map((r) => ({ ...r, last: j.findLast((e) => find(e.text).some((k) => k[2].id === r.id)) || null }));
}
/* one pattern for all of them: which name, and whose. Names are asked with no letter against them on either side */
export function finder(rows) {
  if (!rows.length) return () => [];
  const re = new RegExp('(?<![\\p{L}])(?:' + rows.map((r) => '(' + r.say + ')').join('|') + ')(?![\\p{L}])', 'giu');
  const memo = new Map();
  /* the names in a text, in order: [from, to, row]. People are asked by their capital: a tom is not Tom */
  return (text) => {
    let o = memo.get(text); if (o) return o; o = []; memo.set(text, o);
    for (const m of text.matchAll(re)) { const k = m.slice(1).findIndex((g) => g !== undefined), r = rows[k]; if (r.kind === 'person' && m[0][0] !== m[0][0].toUpperCase()) continue; o.push([m.index, m.index + m[0].length, r]); }
    return o;
  };
}

// ---- the diary by day: the entries, with each first meeting and finding in its place among them
export function days() {
  const by = new Map(), at = (d) => { let q = by.get(d); if (!q) by.set(d, q = { day: d, rows: [] }); return q.rows; };
  (S.c.journal || []).forEach((e, n) => at(e.day).push({ h: e.hour, n, e }));
  const first = (h, word, name, id) => { if (h > 0) at(Math.floor(h / 24)).push({ h: h % 24, n: -1, word, name, id }); };
  for (const r of index()) first(r.at, r.kind === 'person' ? 'Met' : 'Found', r.kind === 'person' ? r.name : The(r.name), r.id);
  const o = [...by.values()].sort((a, b) => b.day - a.day);
  /* newest first; two of one moment stand as they were written, the later first */
  for (const d of o) d.rows.sort((a, b) => b.h - a.h || b.n - a.n);
  return o;
}
/* the quests with a page: those asked of you first, then the finished, then the entries that belong to none */
export function quests() {
  const j = S.c.journal || [], by = {}; for (const e of j) (by[e.quest && QUESTS[e.quest] ? e.quest : ''] ||= []).push(e);
  const ids = [...new Set([...Object.keys(S.c.quests || {}).filter((q) => QUESTS[q] && S.c.quests[q].s > 0), ...Object.keys(by).filter(Boolean)])];
  const row = (q) => ({ id: q, name: QUESTS[q].name, done: stage(q) >= 100, rows: by[q] || [] }), rows = ids.map(row);
  return [...rows.filter((r) => !r.done), ...rows.filter((r) => r.done), ...(by[''] ? [{ id: '', name: 'Other entries', done: false, other: true, rows: by[''] }] : [])];
}
