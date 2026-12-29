/* The towns as maps (Session 3975). Michael, 28 Dec 2026: "It's really hard to know what doors are actually portals to new spaces, vs which are just for show. [...] any door that can be
   entered is represented by an icon."
     TOWNS             a row a town: { id, region, name, line, box: [x0, x1, z0, z1] }, metres of its region. The villages the regions' own maps mark come in by themselves (`more`)
     townOf(region, x, z)   the row whose ground that is, or null
     townSheet(id, px)      its ground drawn from above, `px` wide, a canvas (ui/plan.js); null while its region has not been built this sitting: `raiseAhead(region)` and ask again
     placesIn(id)      what can be pointed at: { id, x, z, name, line, kind, open, been, back }. `x`, `z` metres of the region. `kind` is a key of `SIGNS`; `open` false is a door locked or shut
                       for now; `been`, that you have been inside; `back`, a second way into a place whose front door has its own sign (a roof hatch, a side door), to be drawn small
     signOf(place)     its sign, an <svg> as text; `drawSign(g, place, x, y, r)` the same on a canvas
   EVERY DOOR THAT OPENS HAS A SIGN, AND NO OTHER DOOR HAS. Nothing here lists a door. They are read each time from what the game itself opens: the spots with `door` (game/play.js,
   `allSpots`), every room there is (`G.rooms`) and the houses one simply walks into. A room built tomorrow is on its town's map with nothing written; what sign it has is read from its
   name and from what is sold in it, and its row may say `sign: '<kind>'` where that reads wrong */
import { G } from '../game/ctx.js';
import { S, ITEMS } from '../game/state.js';
import { allSpots } from '../game/play.js';
import { SELLERS } from '../game/sellers.js';
import { LET, paid } from '../game/lodging.js';
import { SHOPS } from '../game/quests.js';
import { FOLK, HOUSES, ORATORY, RAZED } from '../world/layout.js';
import { AT as WICK_AT } from '../world/hearthwick.js';
import { ZONE_OF } from '../world/beds.js';
import { BERTHS } from '../world/gangway.js';
import { mapOf } from '../world/mapmarks.js';
import { plan, drawable } from './plan.js';
import { gives, settle } from './settle.js';

export const TOWNS = [
  { id: 'ashenmoor', region: 'vale', name: 'Ashenmoor', line: 'The village in the vale', box: [-165, 135, 70, 285] },
  { id: 'redmouth', region: 'vale', name: 'Redmouth', line: 'The hamlet on the bay', box: [225, 375, 290, 415] },
  { id: 'hearthwick', region: 'deepwood', name: 'Hearthwick', line: 'The road town at the ford', box: [235, 415, 315, 460] },
  { id: 'ironhaven', region: 'ironhaven', name: 'Ironhaven', line: 'The Crown’s city on the hill', box: [-275, 285, -545, -45] },
  { id: 'coeur', region: 'coast', name: 'Coeur de Vie', line: 'The capital of the Gilded Coast', box: [100, 700, -690, 305] },
  { id: 'portclare', region: 'coast', name: 'Portclare', line: 'The harbour town', box: [265, 655, 590, 850] },
];
/* a village a region's own map marks and no row above holds */
function more() { for (const region of ['vale', 'deepwood', 'ironhaven', 'coast']) for (const m of mapOf(region).marks) if (m.kind === 'town' && !townOf(region, m.x, m.z)) TOWNS.push({ id: region + ':' + m.name.toLowerCase().replace(/[^a-z]+/g, '-'), region, name: m.name, line: 'A village', village: true, box: [m.x - 65, m.x + 65, m.z - 57, m.z + 43] }); }
export const townOf = (region, x, z) => TOWNS.find((t) => t.region === region && x >= t.box[0] && x <= t.box[1] && z >= t.box[2] && z <= t.box[3]) || null;
export const townBy = (id) => TOWNS.find((t) => t.id === id) || null;

/* kept as they were last drawn: a sheet does not change while the page is open */
const SHEETS = new Map();
export function townSheet(id, px) {
  const t = townBy(id); if (!t || !drawable(t.region)) return null; const w = Math.round(px), key = id + (t.region === 'vale' && G.burned && G.burned.on ? ':burned' : ''), had = SHEETS.get(key); if (had && had.width === w) return had;
  const [x0, x1, z0, z1] = t.box, c = plan({ region: t.region, x0, x1, z0, z1, w, pen: Math.max(1, w / 1000) }); if (c) { SHEETS.set(key, c); if (SHEETS.size > 3) SHEETS.delete(SHEETS.keys().next().value); } return c;
}

/* ---- the signs: few enough to learn ---- */
export const SIGNS = {
  inn: 'An inn', smith: 'A smith', shop: 'A shop', stall: 'Somebody selling, no door', great: 'A great house or hall', temple: 'A church or chapel', guild: 'A guild or mages’ house', home: 'A house', stable: 'A stable', down: 'A way down', gate: 'A great gate', quay: 'A quay', harbour: 'Where ships are mended', own: 'Your own room', bed: 'A bed', shrine: 'A wayshrine', person: 'Somebody with something for you',
};
/* read in this order: the first that answers */
const READ = [['own', /^your /i], ['down', /crypt|vault|tunnel|cellar|mine|workings|barrow|climb down the/i], ['inn', /\binn\b|hammer and sheaf/i], ['home', /^the house at/i], ['gate', /\bgate$|great gate|lesser gate/i], ['temple', /church|chapel|oratory|shrine/i], ['smith', /smith|armory|forge/i], ['stable', /stable/i], ['guild', /guild|library|mages|round hall|of stars|observatory/i], ['great', /hall|palace|gallery|kitchens|guardroom|fort\b|barracks|herald|keep|watch|chain tower|office|furnace/i], ['shop', /shop|baker|draper|apothecary|seller|supplies|warehouse|store|mender|loft|rope walk|chandler/i]];
const kindOf = (name, row, sells) => (row && row.sign) || (READ.find((r) => r[1].test(name) && r[0] !== 'shop') || (sells ? ['shop'] : READ.find((r) => r[1].test(name))) || ['home'])[0];
const LINE = { inn: 'A bed for the night, and a fire', smith: 'Arms and armour', great: '', temple: 'Open to anybody', guild: '', home: 'Somebody lives here', stable: 'Horses', down: 'A way down', gate: '', own: 'Yours: a bed, and a chest that keeps what you leave', shop: '' };

/* what is sold, in a few plain words */
const goods = (ids) => { const n = []; for (const id of ids) { const it = ITEMS[id]; if (it) n.push(it.name.toLowerCase()); } if (!n.length) return ''; const s = n.slice(0, 4).join(', '); return 'Sells ' + s + (n.length > 4 ? ' and more' : ''); };
const trades = () => { const by = {}; for (const id in SELLERS) { const r = SELLERS[id]; if (r.room) (by[r.room] || (by[r.room] = [])).push(...r.sells); } return by; };
/* the houses one walks into, whose doors are nobody's spot: whose each is */
const WALK = { forge: ['Bram’s Forge', 'smith', 'bram'], inn: ['The Hammer and Sheaf', 'inn'], edna: ['Edna’s Cottage', 'home', null, 'The healer’s house'], farm: ['Tom’s Farmhouse', 'home', null, 'The farmer’s house'], oratory: ['The Oratory', 'temple'] };
/* the room a letting is of, by its bed */
const zoneOfLet = (id) => ZONE_OF[id] || id;
const wentIn = (id) => !!(S.c && S.c.rooms && S.c.rooms.includes(id));
const front = (h, out = 1.2) => { const d = h.d / 2 + out; return [h.x - Math.sin(h.yaw) * d, h.z - Math.cos(h.yaw) * d]; };
const said = (s) => { try { return String((typeof s.label === 'function' ? s.label() : s.label) || ''); } catch (e) { return ''; } };
const LOCKED = /^(locked|pick the lock|knock|barred|shut)/i;

export function doorsOf(region) {
  const out = [], sold = trades(), rooms = G.rooms || {}, seen = new Set(), spots = allSpots().filter((s) => s.door && s.zone === region && !/^climb out/i.test(said(s)) /* (a way out, of a hollow one fell into) */), burned = region === 'vale' && G.burned && G.burned.on;
  const row = (o) => { if (seen.has(o.id)) return; seen.add(o.id); out.push(o); };
  /* the rooms, each at its own front door */
  for (const id in rooms) {
    const r = rooms[id]; if (r.region !== region) continue; const name = r.name, own = spots.find((s) => s.id === id + ':in'), kind = kindOf(name, r.row, sold[id]);
    if (!own && drawable(region)) continue;   /* (its door is in another room, or it has none) */
    const word = own ? said(own) : '', open = !(LOCKED.test(word) || (G.act && G.act.closed && G.act.closed(id)) || (own && own.when && !own.when()));
    row({ id, x: own ? own.x : r.door.x, y: r.door.y, z: own ? own.z : r.door.z, name, kind, open, been: wentIn(id), line: r.row.line || goods(sold[id] || []) || (kind === 'inn' ? (allSpots().some((s) => s.zone === id && s.act === 'rest') ? LINE.inn : Object.keys(LET).some((k) => { const q = rooms[zoneOfLet(k)]; return k === id + '-room' || (q && Math.hypot(q.door.x - r.door.x, q.door.z - r.door.z) < 1.5); }) ? 'A room to let by the week, and a fire' : 'A fire, and something to drink') : LINE[kind]) || '', shutLine: /pick/i.test(word) ? 'Locked. The lock could be picked' : /knock/i.test(word) ? 'Shut. You could knock' : 'Locked' });
  }
  /* every other door there is: a second way into one of those, or a way into something that is no room (a gate, a stair) */
  for (const s of spots) {
    if (/:in$/.test(s.id) && rooms[s.id.slice(0, -3)] && seen.has(s.id.slice(0, -3))) { const f = out.find((o) => o.id === s.id.slice(0, -3)); if (Math.hypot(f.x - s.x, f.z - s.z) > 3) out.push({ ...f, id: s.id + ':' + Math.round(s.x), x: s.x, y: s.y, z: s.z, back: true }); continue; }
    const word = said(s), of = Object.keys(rooms).filter((k) => s.id.startsWith(k + ':')).sort((a, b) => b.length - a.length)[0], base = of && out.find((o) => o.id === of), name = base ? base.name : word.replace(/^(go in|enter|climb down|climb in|open|go down)[^:]*?:? /i, '').replace(/^\w/, (c) => c.toUpperCase());
    row({ id: s.id, x: s.x, y: s.y, z: s.z, name, kind: base ? base.kind : kindOf(name), open: !LOCKED.test(word) && !(s.when && !s.when()), been: base ? base.been : wentIn(s.id), back: !!base, line: base ? word.replace(/:.*/, '') : LINE[kindOf(name)] || '', shutLine: 'Locked' });
  }
  if (region === 'vale') for (const h of [...HOUSES, ORATORY]) if (h.room && !RAZED.has(h.id)) { const bar = burned && G.built && G.built.doors.some((d) => d.id === h.id && d.barred); const w = WALK[h.id] || ['A Cottage', 'home'], [x, z] = front(h); row({ id: 'house:' + h.id, x, z, name: w[0], kind: w[1], open: !bar, shutLine: 'Barred', been: false, line: w[3] || (w[2] ? goods(SHOPS[w[2]] || []) : '') || LINE[w[1]] }); }
  if (region === 'deepwood' && WICK_AT.inn) row({ id: 'house:wick-inn', x: WICK_AT.inn.door[0], z: WICK_AT.inn.door[1], name: 'The Inn at Hearthwick', kind: 'inn', open: true, been: false, line: LINE.inn });
  if (region === 'deepwood' && WICK_AT.stable) row({ id: 'house:wick-stable', x: WICK_AT.stable.south[0], z: WICK_AT.stable.south[1], name: 'The Stable at Hearthwick', kind: 'stable', open: true, been: false, line: 'Horses, and a man who sells them' });
  /* and a room that is let to you: beside the street door of the house it is in */
  for (const id in LET) { if (!paid(id) || out.some((o) => o.id === id)) continue; const m = rooms[zoneOfLet(id)] || rooms[id.replace(/-room$/, '')], h = m ? (m.region === region ? m.door : null) : out.find((o) => o.id === { 'vale-room': 'house:inn', 'wick-room': 'house:wick-inn' }[id]); if (h) row({ id, x: h.x + 2.6, z: h.z + 1.4, y: h.y, name: 'Your room', kind: 'own', open: true, been: true, let: true, line: LINE.own }); }
  return out;
}

/* and what else is worth pointing at: shrines, beds found, quays, and who has something for you or for sale */
/* sellers who stand together, as a market does, are one sign: `TOGETHER` metres from one to the next, and what is sold said for all of them */
const TOGETHER = 14;
function stalls(L) {
  const rest = L.filter((p) => p.kind !== 'stall'), left = L.filter((p) => p.kind === 'stall');
  while (left.length) {
    const row = [left.shift()]; for (let i = 0; i < row.length; i++) for (let j = left.length - 1; j >= 0; j--) if (Math.hypot(left[j].x - row[i].x, left[j].z - row[i].z) < TOGETHER) row.push(left.splice(j, 1)[0]);
    if (row.length === 1) { rest.push(row[0]); continue; }
    const x = row.reduce((n, p) => n + p.x, 0) / row.length, z = row.reduce((n, p) => n + p.z, 0) / row.length, near = (p) => Math.hypot(p.x - x, p.z - z), at = row.reduce((a, b) => (near(b) < near(a) ? b : a));
    /* one thing from each, so that the line says what sort of market it is */
    const all = row.map((p) => p.ids || []), ids = []; for (let i = 0; all.some((q) => q.length > i); i++) for (const q of all) if (q[i] && !ids.includes(q[i])) ids.push(q[i]);
    rest.push({ ...at, id: 'stalls:' + row.map((p) => p.id.split(':')[1]).sort()[0] + ':' + Math.round(at.x) + ',' + Math.round(at.z), name: row.length + ' stalls', line: goods(ids), ids });
  }
  return rest;
}
function others(region, box) {
  const out = [], inside = (x, z) => x >= box[0] && x <= box[1] && z >= box[2] && z <= box[3];
  for (const s of allSpots()) if (s.act === 'rest' && s.zone === region && inside(s.x, s.z) && /shrine/i.test(said(s))) out.push({ id: s.id, x: s.x, z: s.z, name: 'Wayshrine', kind: 'shrine', open: true, been: /^rest/i.test(said(s)), line: 'A rest, and a place to travel to' });
  for (const id in BERTHS) { const b = BERTHS[id]; if (b.region === region && b.foot && inside(b.foot[0], b.foot[2])) out.push({ id: 'quay:' + id, x: b.foot[0], z: b.foot[2], name: 'The quay', kind: 'quay', open: true, been: true, line: 'Where a ship ties up' }); }
  if (G.region === region && G.sellers) for (const [id, p] of G.sellers.selling()) { const r = SELLERS[id]; if (!r.room && inside(p.x, p.z)) out.push({ id: 'stall:' + id + ':' + Math.round(p.x) + ',' + Math.round(p.z) /* (one kind of seller may stand at several stalls) */, x: p.x, z: p.z, name: r.name, kind: 'stall', open: true, been: true, back: false, line: goods(r.sells), ids: r.sells }); }
  if (region === 'vale' && !(G.burned && G.burned.on)) for (const id of ['mira', 'barnaby', 'corwin']) { const f = FOLK[id]; if (inside(f.x, f.z)) out.push({ id: 'seller:' + id, x: f.x, z: f.z, name: f.name + ', ' + f.title.toLowerCase(), kind: 'stall', open: true, been: true, back: false, line: goods(SHOPS[id] || []), ids: SHOPS[id] || [] }); }
  return stalls(out);
}
export function placesIn(id) {
  const t = townBy(id); if (!t) return []; const [x0, x1, z0, z1] = t.box;
  return [...doorsOf(t.region).filter((d) => d.x >= x0 && d.x <= x1 && d.z >= z0 && d.z <= z1).map((d) => (d.open ? d : { ...d, line: [d.shutLine || 'Locked', d.line === LINE.temple || d.line === LINE.home ? '' : d.line].filter(Boolean).join('. ') })), ...others(t.region, t.box)];
}

/* ---- drawn: a dark disc with its sign in paper on it; one shut is a ring, the sign in ink; a second way in is a dot ---- */
const P = {
  inn: 'M-6 3.5V-4M-6 1H6V3.5M6 1V-.6Q6-2-2.5-2', smith: 'M-5-3.5H5.5Q4.5-.5 1.5-.3V2H3.5V4H-3.5V2H-1.5V-.3Q-4.5-.6-5-3.5Z', shop: 'M-4.5-1.5H4.5L3.6 5H-3.6ZM-2.4-1.5V-2.6Q0-6 2.4-2.6V-1.5', great: 'M-5 5V-4H-3V-2.4H-1V-4H1V-2.4H3V-4H5V5Z', temple: 'M0-6V5.5M-3.4-2.4H3.4', guild: 'M0-3.4Q-2.6-5-5.6-4V3.4Q-2.6 2.6 0 4.2 2.6 2.6 5.6 3.4V-4Q2.6-5 0-3.4V4.2',
  home: 'M-5.4 0 0-5 5.4 0M-3.8-.8V4.6H3.8V-.8', stable: 'M-3.6 4.6Q-6.4-5 0-5 6.4-5 3.6 4.6M-1.7 4.2Q-3.4-2.4 0-2.4 3.4-2.4 1.7 4.2', down: 'M-5.4-3.8H-2V-.8H1.4V2.2H5V5', gate: 'M-4.6 5V-1Q-4.6-5.4 0-5.4 4.6-5.4 4.6-1V5M0-5V5', quay: 'M0-3.6V5M-2.8-1.2H2.8M-5 1Q-4.4 5 0 5 4.4 5 5 1M-1.2-4.6A1.2 1.2 0 1 0 1.2-4.6 1.2 1.2 0 1 0-1.2-4.6', harbour: 'M0-3.6V5M-2.8-1.2H2.8M-5 1Q-4.4 5 0 5 4.4 5 5 1M-1.2-4.6A1.2 1.2 0 1 0 1.2-4.6 1.2 1.2 0 1 0-1.2-4.6', own: 'M-4.6 0A2.1 2.1 0 1 0-.4 0 2.1 2.1 0 1 0-4.6 0M-.4 0H5.6V2.6M3 0V2',
  bed: 'M-6 3.5V-4M-6 1H6V3.5', shrine: 'M0-6 1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5Z', person: 'M0-5V1.6M0 4V5', stall: 'M-4.5-1.5H4.5L3.6 5H-3.6ZM-2.4-1.5V-2.6Q0-6 2.4-2.6V-1.5',
};
const INK = '#2e1c0c', PAPER = '#efe0b8', RED = '#7a2418';
const tone = (p) => (p.kind === 'stall' ? '#8a5a12' : p.kind === 'own' || p.kind === 'gate' ? RED : INK);
export const signOf = (p) => { const c = tone(p); return p.back ? `<svg viewBox='-10 -10 20 20' aria-hidden='true'><circle r='5' fill='${p.open ? c : PAPER}' stroke='${p.open ? PAPER : c}' stroke-width='1.6'/></svg>` : `<svg viewBox='${p.kind === 'stall' ? '-13 -13 26 26' : '-10 -10 20 20'}' aria-hidden='true'><circle r='9' fill='${p.open ? c : PAPER}' stroke='${p.open ? PAPER : c}' stroke-width='1.3'${p.open ? '' : " stroke-dasharray='2.4 1.6'"}/><path d='${P[p.kind] || P.home}' transform='scale(.86)' fill='none' stroke='${p.open ? PAPER : c}' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'/></svg>`; };
const PATHS = {};
export function drawSign(g, p, x, y, r) {
  const c = tone(p), k = r / (p.kind === 'stall' ? 11.5 : 9); g.save(); g.translate(x, y); g.scale(k, k); g.beginPath(); g.arc(0, 0, p.back ? 4.5 : 9, 0, Math.PI * 2); g.fillStyle = p.open ? c : PAPER; g.fill(); g.lineWidth = 1.4; g.strokeStyle = p.open ? PAPER : c; g.stroke();
  if (!p.back) { g.lineWidth = 1.5; g.lineCap = g.lineJoin = 'round'; g.scale(0.86, 0.86); g.stroke(PATHS[p.kind] || (PATHS[p.kind] = new Path2D(P[p.kind] || P.home))); } g.restore();
}
G.townMap = { TOWNS, townOf, townBy, townSheet, placesIn, doorsOf, signOf, drawSign, SIGNS, plan, drawable, gives, settle };
G.on('far', more); more();
