// Where an errand points: THE ONE LIST (Session 3977; Michael, 28 Dec 2026: "quest markers visible in the world (over doors, objects,
// people, areas of where to find something, etc., with the option to toggle them off) would be a very very welcome addition"). The
// compass, the small map, the map's pages and the marks in the world all read this and nothing else, so that no two of them disagree.
//
//   marks()           what to go toward FROM WHERE YOU STAND, all of it in the zone you are in: the place itself if it is here, else the door it is behind,
//                     else the way out of here toward it, a step at a time. The one you follow first, then the newest first.
//   goals()           where each of them REALLY is, whatever zone you are in. For a map of somewhere else.
//   marksOn(region)   the goals that lie in a region's outdoors, or behind a door of it (then `x, z` is the door, and `room` the room's id):
//                     what that region's sheet draws. The place asked for and the old stones told of are in it too.
//   A ROW, in all three:
//     key       a name that stays the same from frame to frame: '<quest>' or 'asked', 'row', 'told:…', or an errand's own
//     quest     the quest's id, or null (the place you asked the way to, a stone told of, an errand that is no quest)
//     name      the quest's name, or the place's; `obj` what its tracker says, or ''
//     main      it is the one you follow. One at most
//     story     it is of the main quest (`story` on its row of QUESTS, and whom an act would have you see next): a colour and a shape of its own, `STORY`, wherever it is shown
//     on        'person' | 'door' | 'thing' | 'area' | 'way' (a road or a stair that leads on, never the end of the errand)
//     x, z      in the metres of `zone`. `y` the height of its foot where that is known, else undefined: the ground there
//     zone      the zone it is in; `region` that zone's region; `room` the room behind the door, where it is a door
//     r         an area's radius in metres, else 0. SOMETHING IS TO BE FOUND IN AN AREA: say so, and never where in it
//     words     what is there, in two or three words: 'Bram', 'The Herald’s Office', 'The burnt farm'
//     body      the person themselves while they are about, for what must keep over their head (asked for by name: it is not copied with the row)
//     step      marks() only: it is on the way there, and not yet the place
//
//   WHAT A MARK IS ON is a row of `WHAT` here, by the mark's name in `MARKS` (world/layout.js), or `on`, `words`, `r`, `who` on the entry of
// `MARKS` itself, which wins. One of the village's own people needs neither. `NONE` names the stages that give no mark on purpose; the `smoke`
// suite goes through every stage of every quest and fails one that is in neither. An errand that is no quest hands its rows over by
// `errand(fn)`: `fn()` gives [{ key, name, obj, on, words, x, z, y, zone, room }], or nothing.
//   offers()          who stands near with something to ask of you that you have not taken: a list of its own, for the world alone (Session 4144; below)
//   WHICH ONE IS FOLLOWED is `S.c.follow`, by `follow(id)`; with nobody chosen, or that one done, it is the newest, as it always was.
import { G } from './ctx.js';
import { S } from './state.js';
import { QUESTS, TALK, active, objective, stage } from './quests.js';
import { MARKS, FOLK } from '../world/layout.js';
import { REGIONS, regionOf } from '../world/regions.js';

const P = 'person', D = 'door', T = 'thing', A = 'area', W = 'way';
export const WHAT = {
  village: { on: A, r: 90, words: 'Ashenmoor' }, gate: { on: D, words: 'The North Door' }, sigil: { on: T, words: 'The ring of marks' }, north_road: { on: W, words: 'The road to Ironhaven' },
  den: { on: A, r: 45, words: 'The old wolf’s den' }, ruin: { on: A, r: 34, words: 'The old watchtower' }, meadows: { on: A, r: 160, words: 'The river meadows' },
  act_farm: { on: A, r: 34, words: 'The burnt farm' }, act_iron: { on: A, r: 30, words: 'The burnt farm' }, act_rath: { on: W, words: 'Under the ring fort' }, act_out: { on: W, words: 'Up to the daylight' },
  act_north: { on: D, words: 'The great gate', inside: { on: T, words: 'The ring of marks' } }, act_edna: { on: D, words: 'Edna' }, act_three: { on: T, words: 'What is left to see to' },
  act_aldwyn: { on: P, words: 'Thurstan' }, act_brynn: { on: P, words: 'Captain Brynn' }, act_caldric: { on: P, words: 'Lord Caldric' }, act_vault: { on: T, words: 'One of the dead' },
  act_embers: { on: T, words: 'The oldest stone' }, act_under: { on: T, words: 'The gate under the lake' },
  sitter_bartle: { on: P, words: 'Bartle', who: 'bartle' }, sitter_wen: { on: P, words: 'Wen', who: 'wen' }, sitter_orla: { on: P, words: 'Orla', who: 'orla' }, sitter_wat: { on: P, words: 'Wat', who: 'wat' },
  sitter_tower: { on: T, words: 'The drowned tower' }, sitter_vault: { on: D, words: 'The Vault of the Tide' }, hodge_fort: { on: A, r: 46, words: 'The ring fort' }, hodge_stone: { on: T, words: 'The old stone' }, hodge_hare: { on: T, words: 'Dorcas' }, hodge_him: { on: P, words: 'Hodge', who: 'hodge' },
  sitter_tag_office: { on: P, words: 'The harbour master', who: 'renaud' }, sitter_tag_gervase: { on: P, words: 'Gervase', who: 'gervase' }, sitter_tag_renaud: { on: P, words: 'Renaud', who: 'renaud' }, sitter_tag_yard: { on: P, words: 'Gervase', who: 'gervase' },
  sitter_tag_rudder: { on: A, r: 14, words: 'Under the warehouse' }, sitter_tag_mast: { on: A, r: 34, words: 'The wreck' }, sitter_tag_sails: { on: A, r: 24, words: 'The old fort’s tower' }, sitter_tag_post: { on: T, words: 'The last post' },
  /* the crew's errands at Portclare (game/crew.js; Session 3953) */
  sitter_crew_renaud: { on: P, words: 'Renaud', who: 'renaud' }, sitter_crew_gervase: { on: P, words: 'Gervase', who: 'gervase' }, sitter_crew_sera: { on: P, words: 'Sera', who: 'sera' }, sitter_crew_idir: { on: P, words: 'Idir', who: 'idir' },
  sitter_wickinn: { on: D, words: 'The inn' }, sitter_ninth: { on: A, r: 14, words: 'The tower at Greywatch' },   /* (game/tagnine.js) */
  sitter_crew_ship: { on: T, words: 'Your ship' }, sitter_crew_float: { on: T, words: 'The next float' }, sitter_crew_berth: { on: T, words: 'Her berth' },
};
for (const k in FOLK) WHAT[k] = { on: P, words: FOLK[k].name, who: k };
/* stages that point nowhere, and why. 100 is a quest done, and needs no row */
export const NONE = { 'the_rubbing:45': 'the great gate comes first: this one asks nothing until it is done' };

/* the main quest's sign: a lozenge within a lozenge, and lapis. Two shapes and not one, so that it is told from the rest by who cannot tell the colours (ui/hud.css, `.storysign`) */
export const STORY = '<svg class="storysign" viewBox="-9 -11 18 22" aria-hidden="true"><path class="p" d="M0 -10L7.5 0 0 10 -7.5 0Z"/><path class="a" d="M0 -10L7.5 0 0 10 -7.5 0Z"/><path class="b" d="M0 -5.2L3.9 0 0 5.2 -3.9 0Z"/></svg>';
export const isStory = (q) => !!(QUESTS[q] && QUESTS[q].story);

const others = []; export const errand = (fn) => { others.push(fn); };
const open = (z) => z === 'sea' /* (its file comes late) */ || !!(G.Zones && G.Zones[z] && G.Zones[z].open);

/* ---- which one is followed */
const stageOf = (q) => QUESTS[q].stages[stage(q)], keyOf = (q) => { const st = stageOf(q); return st && st.mark; };
/* what may be followed: whatever asks something of you */
export const followable = (q) => !!QUESTS[q] && stage(q) > 0 && stage(q) < 100 && !!objective(q);
export function followed() {
  const c = S.c && S.c.follow; if (c && followable(c)) return c;
  const a = active(); for (let i = a.length - 1; i >= 0; i--) if (keyOf(a[i]) && MARKS[keyOf(a[i])]) return a[i]; return null;
}
/* one is chosen, or with nothing (or with the one chosen already) none is, and the newest leads again */
export function follow(q) { const next = q && followable(q) && S.c.follow !== q ? q : null; if (next) S.c.follow = next; else delete S.c.follow; if (G.hud) G.hud.trackDirty = true; G.emit('follow', next); G.emit('save'); return next; }

/* ---- the way from one region to another: the edge its road leaves by, or null where no road goes */
const EDGE = 1010;
export function wayTo(from, to) {
  if (!REGIONS[from] || from === to) return null; const seen = new Set([from]), Q = (REGIONS[from].ways || []).map((w) => [w, w]);
  while (Q.length) {
    const [w, first] = Q.shift(); if (seen.has(w.to)) continue; seen.add(w.to);
    if (w.to === to) { const e = first.edge, to1 = first.to; return { to: to1, ...(e === 'w' ? { x: -EDGE, z: first.at } : e === 'e' ? { x: EDGE, z: first.at } : e === 'n' ? { x: first.at, z: -EDGE } : { x: first.at, z: EDGE }) }; }
    for (const n of (REGIONS[w.to] && REGIONS[w.to].ways) || []) Q.push([n, first]);
  }
  return null;
}
const nameOfRegion = (id) => ({ vale: 'The vale', deepwood: 'The Deepwood', ironhaven: 'Ironhaven', coast: 'The Gilded Coast' })[id] || 'The road on';
/* the way out of a closed place: a room's own door, else the spot one leaves it by, else its origin */
function wayOut(zone) {
  const R = G.rooms && G.rooms[zone]; if (R && R.door && R.stand) return { x: R.stand[0], z: R.stand[1], y: R.stand[3] || 0 };
  const s = G.at && G.at.spots.find((q) => q.zone === zone && (q.act === 'leave' || q.act === 'out')); return s ? { x: s.x, z: s.z, y: s.y } : { x: 0, z: 0 };
}
/* the door of a closed zone, in its region */
function doorTo(zone) {
  const R = G.rooms && G.rooms[zone]; if (R && R.door) return { x: R.door.x, z: R.door.z, y: R.door.y, words: R.name };
  if (zone === 'gate') { const s = G.at && G.at.spotOf('door'); return s ? { x: s.x, z: s.z, words: WHAT.gate.words } : { x: MARKS.gate.x, z: MARKS.gate.z, words: WHAT.gate.words }; }
  return null;
}

/* ---- someone, wherever they have got to; or their door, while they are in bed behind it */
function whoIs(who, zone) {
  for (const f of G.folk || []) if (f.id === who && f.zone === zone && !f.mute) { const bed = G.at && G.at.asleep(f); return bed ? { x: bed[0].x, z: bed[0].z, y: bed[0].y, on: D } : { x: f.pos.x, z: f.pos.z, y: f.pos.y, body: f }; }
  return null;
}
/* whoever stands at a point: the act's people have no name the table knows */
function whoAt(o, zone) { let b = null, d = 2.5; for (const f of G.folk || []) if (f.zone === zone && f.pos && !f.mute) { const k = Math.hypot(f.pos.x - o.x, f.pos.z - o.z); if (k < d) { d = k; b = f; } } return b; }

/* what a mark's name stands for, and the closed place it is behind, if it is behind one */
function entry(key) {
  const act = G.act && G.act.goal ? G.act.goal(key) : null, m = act || MARKS[key]; if (!m) return null; const w = WHAT[key] || { on: T, words: '' }, zone = m.zone || 'vale';
  const o = { x: m.x, z: m.z, y: m.y, zone, room: m.room || null, on: m.on || w.on, words: m.words || w.words, r: 0, who: m.who || w.who, inside: w.inside }; if (o.on === A) o.r = m.r || w.r || 30;
  if (key === 'gate') { const d = doorTo('gate'); o.x = d.x; o.z = d.z; }
  if (!open(zone)) { o.room = zone; const d = doorTo(zone); if (d) { o.x = d.x; o.z = d.z; o.y = d.y; o.door = d.words; } o.at = { x: m.x, z: m.z, y: m.y }; o.zone = regionOf(zone); }
  else if (o.room) { const d = doorTo(o.room); if (d) { o.x = d.x; o.z = d.z; o.y = d.y; o.door = d.words; } }
  return o;
}
const clean = (o, more) => { const r = { key: '', quest: null, name: '', obj: '', main: false, story: false, on: T, x: 0, z: 0, y: undefined, zone: G.zone, region: '', room: null, r: 0, words: '', step: false, ...o, ...more }, body = (more && more.body) || o.body || null; delete r.body; return Object.defineProperty(r, 'body', { value: body }); /* (not one of its keys: a row can be written out as text, and a body cannot) */ };

/* the next thing to go to for a mark, in the zone you stand in: null for nowhere from here */
function here(key) {
  const e = entry(key); if (!e) return null; const z = G.zone, out = (o) => ({ zone: z, region: regionOf(z), room: null, r: 0, ...o }), m = MARKS[key];
  /* what the first act and the four by the stones say for themselves: across regions, and which part of a deep place comes next */
  let to = G.act && G.act.toward(key, m); if (!to && to !== false && G.sitters) to = G.sitters.toward(key, m);
  if (e.room && z === e.room) {
    const at = to || (to !== false && e.at) || null, w = e.inside || e, who = (e.who && whoIs(e.who, z)) || null; if (who) return out({ on: P, words: w.words, ...who });
    if (!at || key === 'gate') return null;
    const f = w.on === P ? whoAt(at, z) : null; return out({ x: at.x, z: at.z, y: at.y, on: at.on || w.on, words: at.words || w.words, r: w.on === A ? e.r : 0, step: at.on === W, ...(f ? { x: f.pos.x, z: f.pos.z, y: f.pos.y, body: f } : null) });
  }
  if (key === 'gate' && z === 'gate') return null;   /* (those to be put down are all round you) */
  if (z === 'sea' && e.zone !== 'sea' && G.crossing && G.crossing.on) { const w = G.crossing.wayTo(e.zone); return w && out({ ...w, on: W, step: true }); }   /* (at sea: Session 4096) */
  if (to === false) return null;
  if (!open(z)) { const w = wayOut(z); return out({ ...w, on: D, words: 'The way out', step: true }); }
  const from = regionOf(z);
  if (from === e.zone || z === e.zone) {
    if (e.room) return out({ x: e.x, z: e.z, y: e.y, on: D, room: e.room, words: e.door || e.words, step: e.on !== D });
    const w = e.who && whoIs(e.who, z); if (w) return out({ on: P, words: e.words, ...w });
    return out({ x: e.x, z: e.z, y: e.y, on: e.on, words: e.words, r: e.r });
  }
  const w = wayTo(from, e.zone); return w && out({ x: w.x, z: w.z, on: W, words: nameOfRegion(w.to), step: true });
}
function really(key) { const e = entry(key); if (!e) return null; const w = !e.room && e.who && whoIs(e.who, e.zone); return { x: e.x, z: e.z, y: e.y, zone: e.zone, region: e.zone, room: e.room, on: e.room ? D : e.on, words: e.room && e.on !== P ? e.door || e.words : e.words, r: e.room ? 0 : e.r, ...(w || null) }; }

function all(place) {
  const out = [], lead = followed(), a = active(), row = G.act && G.act.row(), chosen = !!(S.c && S.c.follow && lead === S.c.follow);
  for (const q of [...(lead ? [lead] : []), ...a.filter((x) => x !== lead).reverse()]) {
    const key = keyOf(q); if (!key || !MARKS[key] || !objective(q)) continue; const at = place(key); if (at) out.push(clean(at, { key: q, quest: q, name: QUESTS[q].name, obj: objective(q), main: q === lead, story: isStory(q), words: at.words || QUESTS[q].name /* (a mark with no row in `WHAT` yet) */ }));
  }
  /* whom the first act would have you see before there is a quest (`row`, game/act-one.js) */
  if (row && MARKS[row.mark]) { const at = place(row.mark); if (at) { if (!chosen) for (const o of out) o.main = false; out.unshift(clean(at, { key: 'row', name: row.name, obj: row.obj, main: !chosen, story: true })); } }
  for (const fn of others) for (const o of fn() || []) { MARKS[o.key] = o; const at = place(o.key); if (at) out.push(clean(at, { key: o.key, name: o.name, obj: o.obj || '' })); }
  return out;
}
export function marks() {
  if (!S.c || !G.zone) return []; const out = all(here), way = G.askway && G.askway.askedHere();
  if (way) out.splice(out.length && out[0].main ? 1 : 0, 0, clean({ x: way.x, z: way.z, y: way.y }, { key: 'asked', name: way.name, words: open(G.zone) ? way.name : 'The way out', on: D, room: way.room || null, region: regionOf(G.zone), step: !open(G.zone) }));
  return out;
}
export const goals = () => all(really);
export function marksOn(region) {
  const out = goals().filter((o) => o.region === region), way = G.askway && G.askway.asked(region);
  if (way) out.push(clean({ x: way.x, z: way.z, y: way.y }, { key: 'asked', name: way.name, words: way.name, on: D, zone: region, region, room: way.room || null }));
  for (const o of G.sitters ? G.sitters.marks(region) : []) out.push(clean({ x: o.x, z: o.z }, { key: 'told:' + o.name, name: o.name, words: o.name, on: T, zone: region, region }));
  return out;
}

/* ---------------- who has work for you (Session 4144; Michael: "Quest markers for who can offer new quests should probably be added. It's also difficult to know if
   someone is an interactable NPC or if they're just a 'background' NPC") ----------------
   Nobody is on a list of people with work. Whoever is near is asked: the talk they would open with just now is walked, from where it would start, by the answers that
   would be offered, and a quest it can begin that you have not begun is what they have for you. So the mark is there while it can be taken, and gone with the taking or
   with whatever shuts it off; and the next quest needs nothing here, if its talk says `setStage('<its id>', …)` itself.
   Some begin theirs behind another name, which the talk's text does not show. Those are rows of `GIVES`: whose talk, and at which line of it. Whatever no person gives is
   in `ALONE`, and why. The `smoke` suite fails on a quest that is in neither and that no talk begins, and on a row whose line is gone or does not begin it. */
export const GIVES = {
  edna: [['lesser_gate', 'ring']], hodge: [['post_is_late', 'go']], bartle: [['everyones_out', 'carry']], wat: [['till_theyre_back', 'ask']], sorcha: [['tag_nine', 'nine']],
  orla: [['one_more_winter', 'first']], wen: [['one_more_winter', 'go', () => !(G.act && G.act.on) || !!S.w.flags.ship /* (only to one who can sail there: world/ironhaven-rooms-wen.js, `seaway`) */]], act_brynn: [['widows_fire', 'w_go']],
};
export const ALONE = {
  out_of_dark: 'begins as you wake', gate_under_lake: 'begins when Lord Caldric’s commission is done', one_tag: 'begins when the gate under the lake is done', caldric_order: 'begins by itself, and its errand stands over Captain Brynn',
  four_bunks: 'begins aboard', last_bunk: 'begins aboard', raise_ship: 'begins when she sinks', mend_ship: 'begins when she is holed',
  /* given in the same talk that ends the one before: that one's errand is over them already */
  strange_markings: 'Bram, as First Blood ends', merchant_knows: 'Edna, as Strange Markings ends', crypt_of_embers: 'Thurstan, as The Merchant Knows ends', the_rubbing: 'Thurstan, as The Crypt of Embers ends', wind_gate: 'Edna, in The Rubbing',
};
/* what a talk begins where its own text says so; a quest it ends is none */
const read = new WeakMap(), none = [];
function begins(fn) { if (!fn) return none; let L = read.get(fn); if (!L) { L = []; for (const m of String(fn).matchAll(/setStage\('(\w+)',\s*(\d*)/g)) if (m[2] !== '100') L.push(m[1]); read.set(fn, L); } return L; }
const free = (q) => !!QUESTS[q] && !stage(q) && !(G.act && G.act.over(q));
const talkOf = (f) => (G.act && G.act.talk(f.talkId, f)) || (G.sitters && G.sitters.talk(f.talkId)) || TALK[f.talkId] || null;
/* the quest someone would give you now, or null. Nothing of the talk happens: only what may be answered is asked, which changes nothing. (Two people greet you by turns, and
   the asking itself is what turns them: so both are asked twice, and it is still whose turn it was) */
export function offerOf(f) {
  const t = talkOf(f); talkOf(f); if (!t || !t.nodes || !t.root) return null;
  const mine = (GIVES[f.talkId] || none).filter((r) => t.nodes[r[1]] && free(r[0]) && (!r[2] || r[2]())), at = (fn) => begins(fn).find(free);
  if (!mine.length && !Object.values(t.nodes).some((n) => at(n[2]) || (n[1] || none).some((o) => at(o[3])))) return null;
  const from = t.root(); t.root(); const seen = new Set([from]), todo = [from];
  while (todo.length) {
    const id = todo.shift(), n = t.nodes[id]; if (!n) continue; const g = mine.find((r) => r[1] === id), own = g ? g[0] : at(n[2]); if (own) return own;
    for (const o of n[1] || none) { if (o[2] && !o[2]()) continue; const q = at(o[3]); if (q) return q; if (typeof o[1] === 'string' && !seen.has(o[1])) { seen.add(o[1]); todo.push(o[1]); } }
  }
  return null;
}
/* those within `REACH` metres, the nearest first, `MOST` at most, as rows like the others (`offer` in them, `words` whose it is). Who already has an errand's mark over
   them (`rows`) has no second. Each is asked again twice a second, one of them a frame, and the taking itself is seen at once. A goatherd on a cliff, and a notice board, are
   not of G.folk, and have none */
export const REACH = 29; const MOST = 3, asked = new Map(), near = []; let scan = -9, zoneWas = '';
export function offers(rows = none) {
  const p = G.player, out = []; if (!p || !S.c || !G.zone) return out;
  if (G.t - scan > 0.25 || G.t < scan || zoneWas !== G.zone) { scan = G.t; zoneWas = G.zone; near.length = 0; for (const f of G.folk || none) if (f.zone === zoneWas && !f.mute && f.pos && f.talkId && Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z) < REACH + 2 && Math.abs(f.pos.y - p.pos.y) < 9) near.push(f); }
  let due = null, was = G.t - 0.5; for (const f of near) { const a = asked.get(f); if (!a) { due = f; break; } if (a.t > G.t) a.t = -9; if (a.t < was) { was = a.t; due = f; } }
  if (due) { if (asked.size > 80) asked.clear(); asked.set(due, { t: G.t, q: G.at && G.at.asleep(due) ? null : offerOf(due) }); }
  for (const f of near) { const a = asked.get(f); if (!a || !a.q || !free(a.q) || f.zone !== G.zone || rows.some((r) => r.body === f || (r.on === P && Math.hypot(r.x - f.pos.x, r.z - f.pos.z) < 1.5))) continue; out.push(clean({ on: P, x: f.pos.x, z: f.pos.z, y: f.pos.y, zone: f.zone, region: regionOf(f.zone), body: f }, { key: 'offer:' + f.id, quest: a.q, name: f.name || '', words: f.name || '', story: isStory(a.q), offer: true, far: Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z) })); }
  out.sort((a, b) => a.far - b.far); if (out.length > MOST) out.length = MOST; return out;
}
G.questmarks = { marks, goals, marksOn, follow, followed, followable, wayTo, offers, offerOf, GIVES, ALONE, begins };
