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

/* asked twice a second of where the player stands, under the sky (game/play.js) */
export function lookAbout(region, x, z) {
  for (const p of placesOf(region)) if (!(p.key in S.c.seen.places) && Math.hypot(x - p.x, z - p.z) < p.r) mark('places', p.key, must().has(p.key) ? 0 : clockHours());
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
