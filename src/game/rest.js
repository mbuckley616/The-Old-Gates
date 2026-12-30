/* global THREE */
// The rest as a place you are in (Session 3459; Michael's words of 23 Dec 2026, docs/decisions.md, "Levelling, and what
// replaces the other tonics" and "Levelling: inns, five attributes, and one flask").
//
// Using a rest point no longer fades and returns. You sit down at a wayshrine or a fire, knees up and a forearm across each (Session 3466), or lie down in a
// bed, in the world, and the view comes round so that you are on one half of the screen; a narrow leaf of parchment
// stands on the other (ui/restmenu.js). The rest itself is not a choice: on sitting or lying down you are whole again,
// the flask is full, the enemies are back, the game is saved and this is where you wake if you fall (`restNow`,
// game/play.js: what a rest has always done, but for the six hours). Time passes only if you choose *Pass time*.
//
// THE MENU IS ONE LIST THAT OTHER MODULES ADD TO: `G.restOptions`, an array of
//     { id, label, order, when(place), open(place) }
//   id     one word. Two rows with one id: the one added LAST is shown, so a module replaces a row by pushing its own.
//   label  what the row says: a string, or a function of `place` that returns one.
//   order  where it stands, low first. This file's: 10 Pass time, 20 the level (only until another module brings a row
//          `level` of its own: `UNTIL`), 40 Travel, 90 Leave.
//   when   optional: the row is there only while when(place) is true.
//   open   what choosing it does. A page of the book opened from it (`G.Panels.open`) hides this leaf while it lies
//          open and the leaf comes back when it shuts; anything else may hide and show it with `G.rest.hide()` and
//          `G.rest.show()` (the level's own leaf is stood aside for by the two things it emits).
//   note   optional: a few words set small beside the label, a string or a function of `place`.
//   rest   optional: called once as each rest begins, after the rest's own doing (a level owed is taken by the row
//          `level` this way, so that the module that replaces that row replaces that too).
//   `place` is { id, kind: 'shrine' | 'fire' | 'bed', name, bed: true for a bed }.
//
// A REST POINT (`POINTS`) is a wayshrine, a fire or a bed, by the id a rest has always had (`S.w.restAt`; `REST`,
// game/play.js, is where one wakes at each). It is *found* the first time you rest at it (`foundRest`, game/state.js;
// `S.c.found`): a wayshrine is dark until then, and lighting it is that first rest. TRAVEL is between the wayshrines
// and the inns you have found, in any region (Session 3518, below), and never from a fire to a fire: it fades, passes time by
// the distance and rests you where you arrive. A bed is the better rest (`RESTED`, game/state.js).
//
// Nothing here leans on the pause (the co-op rules): the world goes on round one who rests, an enemy that comes near
// brings you to your feet, and so does a blow. Every number is a first guess.
import { G, say } from './ctx.js';
import { Input } from '../core/input.js';
import { Zones, isOpen } from '../world/collide.js';
import { SITES } from '../world/layout.js';
import { REGIONS, regionOf, canRaise } from '../world/regions.js'; import { mapOf } from '../world/mapmarks.js';   /* travel between regions (Session 3518), on a line of its own */
import { S, coldPace, foundRest, setRested, rested, RESTED, clockHours, fed, warmed, WARMED, recalc, takeLevel, pay, dateLine } from './state.js';
import { Save } from './save.js';
import { paid } from './lodging.js';   /* the vale inn's bed is yours by the week (Session 3603), on a line of its own */
import { REST as WAKE, fadeTo, darkFar, restNow, spotOf, addSpot, showZone } from './play.js';
import { RestMenu } from '../ui/restmenu.js';
import { clamp, lerp, smooth } from '../core/util.js';

const V3 = THREE.Vector3, _m = new V3(), _c = new V3(), _a = new V3(), _mv = [0, 0];
/* `seat`: how far from its middle one sits, and `back`: with the back to it (a stone) and not the face (a fire).
   `travel`: one of the points travel is between. `cost`: what its bed costs, at the bed or arriving by travel.
   The names are plain drafts, his to change */
export const POINTS = {
  crypt: { region: 'vale', zone: 'vale', kind: 'shrine', name: 'The Wayshrine by the Crypt', travel: true, seat: 1.55, back: true, at: () => SITES.shrine },
  inn: { region: 'vale', zone: 'vale', kind: 'bed', name: 'The Hammer and Sheaf', travel: true, get cost() { return paid('vale-room') ? 0 : 5; } /* nothing while its week is paid (game/lodging.js; Session 3603) */, at: () => (G.built ? G.built.chamber.bed : { x: -58.02, z: 171.55 }) /* the bed by its numbers, where a start was made elsewhere and the vale is not yet built (Session 3669) */ },
  camp: { region: 'vale', zone: 'vale', kind: 'fire', name: 'The Crown’s Fire', travel: false, seat: 1.75, back: false, at: () => ({ x: SITES.camp.x + 6, z: SITES.camp.z + 2.2 }) },
};
/* A place gives a rest point from its own module (Session 3487; world/wayshrines.js is the first): `addPoint(id, row)`,
   called once as the world is made, never at a module's head. The row is one of `POINTS`' own, and besides:
   `wake` [x, z, yaw], where one wakes there or arrives by travel (it becomes the point's row of `REST`, game/play.js,
   with the row's zone after it); and `light(lit)`, optional, called whenever what is found may have changed, for the
   place to show itself lit or dark. A bed (`kind: 'bed'`) brings `bed()`, its room (`chamberOf`), and has its bedside
   prompt made for it; `cost` is its price in gold, or nothing. A bed that is yours only while you pay (world/beds.js;
   Session 3599) brings `lapsed()`: null while it is, and else where one who last rested there wakes, { zone, x, y, z, yaw };
   lapsed, it is no travel point and is not slept in. `rested`: which row of `RESTED` a rest here leaves, if not its kind's */
export function addPoint(id, row) { POINTS[id] = row; if (row.wake) WAKE[id] = [row.wake[0], row.wake[1], row.wake[2], row.zone]; if (ready) bedSpot(id); return row; }
/* The view: how far off it stands, how high over the body's middle, its angle, and how far to the side of the screen's
   middle the body is put (0 the middle, 1 the edge). `turns`: where it may stand, as turns from straight before the
   body, tried in this order; the first with `room` metres clear is taken, or else the clearest.
   Pass time: the sky turns at `rate` hours a second, or faster so that no wait is longer than `most` seconds.
   Travel: an hour a kilometre, a quarter hour at the least. `reach`: from further off than this one does not sit
   down where they stand but is put at the point (`afar`) */
export const RESTING = { dist: 3.5, up: 0.85, fov: 46, side: 0.44, ease: 1.25, room: 2.7, turns: [0.6, -0.6, 1.15, -1.15, 0.15, 1.9, -1.9, 2.7, -2.7],
  rate: 2.5, most: 4, perKm: 1, least: 0.25, near: 12, reach: 6, upBed: 0.5 };
/* the hours *Pass time* names (the sun is up from 6 to 18: render/sky.js) */
export const HOURS = [['dawn', 'Dawn', 6], ['midday', 'Midday', 12], ['dusk', 'Dusk', 18], ['midnight', 'Midnight', 0]];
export const hourName = (h) => { h = ((Math.round(h) % 24) + 24) % 24; return h === 0 ? 'midnight' : h === 12 ? 'midday' : h < 12 ? h + ' in the morning' : h < 18 ? (h - 12) + ' in the afternoon' : h < 22 ? (h - 12) + ' in the evening' : (h - 12) + ' at night'; };
const until = (to, from) => { const d = (((to - from) % 24) + 24) % 24; return d < 0.02 ? 24 : d; };
const span = (hrs) => { const m = Math.round(hrs * 60); return m < 60 ? m + ' minutes' : m % 60 === 0 ? (m / 60 === 1 ? 'an hour' : m / 60 + ' hours') : (m / 60).toFixed(1).replace('.0', '') + ' hours'; };
const far = (m) => (m < 950 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1) + ' km');

/* how far under the bed's marked top the body's own floor is put: the tick gives under a sleeper */
const BED_SINK = 0.05;
const st = { on: false, id: null, place: null, phase: '', t: 0, page: 'main', hidden: false, pass: null, last: null, stand: null, up: null, hour: 12, padT: 0, padHeld: false };
const placeOf = (id) => { const q = POINTS[id]; return { id, kind: q.kind, name: q.name, bed: q.kind === 'bed' }; };
const pointAt = (id) => { const q = POINTS[id].at(); return q; };
/* TRAVEL BETWEEN REGIONS (Session 3518). Travel is between every point you have found, in whatever region: the leaf
   lists them under their regions' names, the one you are in first, the nearest first under each. The way to a point in
   another region is by the road's own way out (a definition's `ways`, world/regions.js): to the mouth of the way, and
   from it to the point, measured in the world (a region's `origin`), and the time is that length at the same hour a
   kilometre. With more regions the way is the fewest crossings. A point whose place cannot be asked (not yet built
   since the page loaded, and with no numbers of its own) is left off the list */
export const whereOf = (id) => { try { const q = POINTS[id] && POINTS[id].at(); return q && Number.isFinite(q.x) && Number.isFinite(q.z) ? q : null; } catch (e) { return null; } };
export const regionName = (id) => mapOf(id).title || (REGIONS[id] && REGIONS[id].name) || id;
const inWorld = (region, x, z) => { const o = (REGIONS[region] && REGIONS[region].origin) || [0, 0]; return [o[0] + x, o[1] + z]; };
const mouthOf = (region, w) => { const H = 1024; return inWorld(region, w.edge === 'w' ? -H : w.edge === 'e' ? H : w.at, w.edge === 'n' ? -H : w.edge === 's' ? H : w.at); };
/* the mouths passed on the way from one region to another, in the world: none within one region, null where no way leads */
function crossings(a, b) {
  if (a === b) return []; const seen = { [a]: [] }, queue = [a];
  while (queue.length) { const r = queue.shift(); for (const w of (REGIONS[r] && REGIONS[r].ways) || []) { if (seen[w.to]) continue; seen[w.to] = [...seen[r], mouthOf(r, w)]; if (w.to === b) return seen[b]; queue.push(w.to); } }
  return null;
}
/* how long the road is from (x, z) of one region to a point, in metres; Infinity where there is none */
export function roadTo(id, region, x, z) {
  const q = POINTS[id], at = whereOf(id), via = q && at ? crossings(region, q.region) : null; if (!via) return Infinity;
  let [px, pz] = inWorld(region, x, z), d = 0; for (const m of [...via, inWorld(q.region, at.x, at.z)]) { d += Math.hypot(m[0] - px, m[1] - pz); px = m[0]; pz = m[1]; }
  return d;
}
const behind = () => (G.rooms && G.rooms[G.zone] && G.rooms[G.zone].door ? G.rooms[G.zone] : null);   /* in a room behind a door of a city (world/ironhaven-rooms.js; Session 3569): the road begins at its door */
const distTo = (id) => { const p = behind() ? behind().at : G.player.pos; return roadTo(id, G.region, p.x, p.z); };
/* the regions that hold a point to go to, the one you are in first, and each one's points, the nearest first */
export function travelRegions(from) {
  const by = {}; for (const id of Object.keys(POINTS)) { const q = POINTS[id]; if (id === from || !q.travel || !(S.c.found && S.c.found[id]) || (q.lapsed && q.lapsed()) /* (a rented room that is not paid for; Session 3599) */) continue; const d = distTo(id); if (Number.isFinite(d)) (by[q.region] || (by[q.region] = [])).push({ id, d }); }
  return Object.keys(by).sort((a, b) => (b === G.region) - (a === G.region) || Object.keys(REGIONS).indexOf(a) - Object.keys(REGIONS).indexOf(b)).map((region) => ({ region, name: regionName(region), points: by[region].sort((a, b) => a.d - b.d) }));
}
export const travelPoints = (from) => travelRegions(from).flatMap((r) => r.points.map((q) => q.id));
export const travelHours = (m) => Math.max(RESTING.least, m / 1000 * RESTING.perKm);

// ---- the list
G.restOptions = G.restOptions || [];
G.restOptions.push(
  { id: 'time', label: 'Pass time', order: 10, when: (pl) => POINTS[pl.id].region !== 'crypt' /* there is no hour under the crypt, and the hill's first morning is to be found as it was (Session 3785) */, open: () => page('time') },
  { id: 'travel', label: 'Travel', order: 40, when: (pl) => POINTS[pl.id].travel && (isOpen(G.zone) || !!behind()), open: () => page('travel') },
  { id: 'save', label: 'Save', order: 50, open: () => { if (G.Panels) G.Panels.open('register', 'save'); } },   /* the register of saves (ui/register.js; Session 3598) */
  { id: 'leave', label: 'Leave', order: 90, open: () => Rest.leave() },
);
/* Rows that stand only until another module brings its own of the same id, whichever of the two is loaded first (so
   they are not in the list itself, where one that looks before it adds would find them). The level: until it has a
   leaf of its own (Session 3457), a level that practice has earned is taken as the rest begins, as it always was, and
   the character sheet chooses what grows */
const UNTIL = [
  { id: 'level', label: 'Choose what grows', order: 20, note: () => ((S.c.points | 0) === 1 ? '1 point' : (S.c.points | 0) + ' points'), when: () => (S.c.points | 0) > 0, rest: () => takeLevel(), open: (place) => { if (G.levelUp) G.levelUp.open(place); } },
];
/* the rows as they stand now: the last of each id, those whose `when` holds, in their order */
const every = () => { const by = new Map(); for (const o of UNTIL) by.set(o.id, o); for (const o of G.restOptions) if (o && o.id) by.set(o.id, o); return [...by.values()]; };
export function options(place) {
  return every().filter((o) => { try { return !o.when || o.when(place); } catch (e) { return false; } }).sort((a, b) => (a.order ?? 50) - (b.order ?? 50));
}
const text = (v, place) => { try { return typeof v === 'function' ? v(place) : v || ''; } catch (e) { return ''; } };

// ---- what the leaf shows
function rows() {
  const pl = st.place, h = G.sky.hour;
  if (st.pass) return { title: 'The hours pass', sub: dateLine(S.w.day, h), lines: [hourName(h)], rows: [{ id: 'stop', label: 'Enough', act: () => stopPass() }] };
  if (st.page === 'time') {
    const R = HOURS.map(([id, label, to]) => ({ id, label, note: 'in ' + span(until(to, h)), act: () => passTo(to) }));
    R.push({ id: 'hour', label: 'Until ' + hourName(st.hour), note: 'in ' + span(until(st.hour, h)), turn: (d) => { st.hour = (st.hour + d + 24) % 24; draw(true); }, act: () => passTo(st.hour) });
    R.push({ id: 'back', label: 'Back', act: () => page('main') });
    R.push({ id: 'leave', label: 'Leave', act: () => Rest.leave() });   /* a way out by a click from every page (Session 3472) */
    return { title: 'Pass time', sub: 'It is ' + (h % 1 >= 0.5 ? 'nearly ' : '') + hourName(h) + '.', rows: R, hint: 'hour' };
  }
  if (st.page === 'travel') {
    /* each region's name over its own points (`head`: a line that is not a row); the two ways out stay under the list
       however long it is (`pin`), and the list scrolls between (ui/restmenu.js) */
    const R = [];
    for (const g of travelRegions(pl.id)) {
      R.push({ id: 'in:' + g.region, head: true, label: g.name });
      for (const { id, d } of g.points) { const q = POINTS[id], poor = q.cost && S.c.gold < q.cost; R.push({ id: 'to:' + id, label: q.name.replace(/^The /, ''), note: far(d) + ' · ' + span(travelHours(d)) + (q.cost ? ' · ' + q.cost + ' gold' : ''), off: poor, act: () => travelTo(id) }); }
    }
    const none = !R.length;
    if (!none && G.atlas) R.push({ id: 'map', label: 'Choose on the map', pin: true, act: () => { if (G.Panels) G.Panels.open('map'); } });   /* (its page lights these same places; ui/atlas.js, Session 3976) */
    R.push({ id: 'back', label: 'Back', pin: true, act: () => page('main') });
    R.push({ id: 'leave', label: 'Leave', pin: true, act: () => Rest.leave() });
    return { title: 'Travel', sub: none ? 'You have found no other wayshrine or inn.' : 'To a wayshrine or an inn you have found.', rows: R };
  }
  const r = rested(), left = r ? r.until - clockHours() : 0, w = warmed();
  return { title: pl.name, sub: dateLine(S.w.day, h), lines: r ? [RESTED[r.k].name + ': skills grow ' + Math.round(RESTED[r.k].gain * 100) + '% faster, for ' + span(Math.max(left, 1 / 60)) + ' after you rise.', ...(w ? [WARM(w)] : [])] : w ? [WARM(w)] : [],
    rows: options(pl).map((o) => ({ id: o.id, label: text(o.label, pl), note: text(o.note, pl), act: () => { st.last = o.id; o.open(pl); } })), at: st.last };   /* (come back to from one of its own pages, the light is on the row that led there; Session 3776) */
}
const WARM = (w) => 'Warmed through: the cold comes on ' + Math.round((1 - coldPace(WARMED.less) / coldPace()) * 100) + '% slower, for ' + span(Math.max(w.until - clockHours(), 1 / 60)) + '.';
function draw(keep) { if (st.on && st.phase === 'in' && !st.hidden) RestMenu.show(rows(), keep); }
function page(k) { st.page = k; if (k === 'time') st.hour = (Math.floor(G.sky.hour) + 1) % 24; say('ui_page'); draw(); }

// ---- the body and the view
/* where one sits at a point: on the line from it to where they stand (or to where one wakes there, come by travel) */
function seatOf(id, from) {
  const q = POINTS[id], c = q.at(), w = WAKE[id], zone = Zones[q.zone];
  let dx = (from ? from.x : w[0]) - c.x, dz = (from ? from.z : w[1]) - c.z; const d = Math.hypot(dx, dz);
  if (d < 0.3 || d > RESTING.near) { dx = w[0] - c.x; dz = w[1] - c.z; } const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n;
  const x = c.x + dx * q.seat, z = c.z + dz * q.seat, out = q.back ? 1 : -1;
  return { x, z, y: zone.groundAt(x, z, 1e9), yaw: Math.atan2(-dx * out, -dz * out), kind: 'sit' };
}
/* and where one lies in a bed: the hips a body's upper length from its head's end, the feet to its foot */
/* A BED'S ROOM (Session 3502): { bed, head, side }, each { x, y, z }: the middle of the bed's top, its head's end, and the
   floor where one who gets out of it stands. The vale inn's is `G.built.chamber`; a bed given by `addPoint` brings its
   own as the row's `bed()`, so a town's bed needs nothing here */
const chamberOf = (id) => { const q = POINTS[id]; if (!q || q.kind !== 'bed') return null; return q.bed ? q.bed() : (G.built && G.built.chamber) || null; };
/* the way into a bed, at its side: its price if it has one (the vale inn's is Nessa's) */
function bedSpot(id) {
  const q = POINTS[id], c = chamberOf(id); if (!c || spotOf(id + ':bed')) return;
  addSpot({ id: id + ':bed', zone: q.zone, x: c.side.x, z: c.side.z, y: c.side.y, r: 1.5, label: '', when() { this.label = q.cost ? 'Sleep (' + q.cost + ' gold)' : 'Sleep'; return !(q.lapsed && q.lapsed()); }, act: () => { if (!q.cost || pay(q.cost)) G.emit('rest', id); else { G.emit('note', 'The bed is ' + q.cost + ' gold.'); say('deny'); } } });
}
let ready = false;
function bedOf(id) {
  const c = chamberOf(id), dx = c.bed.x - c.head.x, dz = c.bed.z - c.head.z, n = Math.hypot(dx, dz) || 1, ux = dx / n, uz = dz / n;
  return { x: c.head.x + ux * 0.96, z: c.head.z + uz * 0.96, y: c.bed.y - BED_SINK, yaw: Math.atan2(-ux, -uz), kind: 'lie', stand: { x: c.side.x, y: c.side.y, z: c.side.z } };
}
function settle(q, at) {
  const p = G.player; p.zone = q.zone;
  p.mode = 'rest'; p.restUp = false; p.restKind = at.kind; p.restH = 0; p.act = null; p.target = null; p.armed = false; p.block = false; p.faceTo = null; p.sneak = false; p.vel.set(0, 0, 0);
  st.from = { x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw: p.yaw }; st.to = at; st.slide = at.kind === 'lie' ? 1 : 0;
  if (at.kind === 'lie') { p.pos.set(at.x, at.y, at.z); p.yaw = at.yaw; p.anim.started = false; }
  st.stand = at.stand || { x: at.x, y: at.y, z: at.z };
}
/* the view: from before the body and to one side of it, wherever there is room, with the body on the right half */
function frame(ease) {
  const p = G.player, at = st.to, zone = Zones[p.zone], lie = at.kind === 'lie', R = RESTING;
  /* the body's middle: a seated one's chest, a lying one's belly (it lies back from where it is, along +z of itself) */
  const fx = -Math.sin(at.yaw), fz = -Math.cos(at.yaw); _m.set(at.x - fx * (lie ? 0.25 : 0.1), at.y + (lie ? 0.3 : 0.5), at.z - fz * (lie ? 0.25 : 0.1));
  let best = null;
  for (const turn of R.turns) {
    const a = at.yaw + turn, dx = -Math.sin(a), dz = -Math.cos(a), el = R.up / R.dist, n = Math.hypot(1, el);
    const free = zone.ray(_m.x, _m.y + 0.35, _m.z, dx / n, el / n, dz / n, R.dist, 0.25);
    if (!best || free > best.free + 0.05) best = { free, dx, dz, el }; if (free >= R.room) { best = { free, dx, dz, el }; break; }
  }
  const d = Math.max(1.4, Math.min(best.free - 0.25, R.dist)); _c.set(_m.x + best.dx * d, _m.y + 0.35 + best.el * d, _m.z + best.dz * d);
  /* the body to the right of the middle: the view is aimed to its left by that much of the half-width at its distance */
  const cam = G.camera, half = Math.tan(R.fov * Math.PI / 360) * d * Math.min(cam.aspect || 1.6, 2.2), fwx = -best.dx, fwz = -best.dz, rx = -fwz, rz = fwx;
  _a.set(_m.x - rx * half * R.side, _m.y, _m.z - rz * half * R.side);
  G.cam.frame(_c, _a, R.fov, ease);
}

/* asked for from somewhere else (the one who sells the bed is down a stair from it; a captain's leave to sit is given a
   way from his fire): one is put there, already settled, and whoever asked does it behind a dark (`rest`, game/play.js) */
const afar = (id) => { const q = POINTS[id], p = G.player; if (q.kind === 'bed' || p.zone !== q.zone) return true; const c = q.at(); return Math.hypot(c.x - p.pos.x, c.z - p.pos.z) > RESTING.reach; };
function begin(id, opts = {}) {
  const q = POINTS[id], p = G.player; if (!q || !p || p.dead) return false;
  if (st.on) end(true);
  if (afar(id)) { opts = { ...opts, arrive: true, settled: true }; if (G.zone !== q.zone) showZone(q.zone); if (q.kind !== 'bed') { const w = WAKE[id]; p.pos.set(w[0], Zones[q.zone].groundAt(w[0], w[1], 1e9), w[1]); p.yaw = w[2]; p.anim.started = false; } }
  st.on = true; st.id = id; st.place = placeOf(id); st.page = 'main'; st.last = null; st.pass = null; st.hidden = false; st.t = 0; st.phase = 'down'; st.up = null;
  G.control = false; G.prompt = null; G.mouseFree = true; Input.release();
  settle(q, q.kind === 'bed' ? bedOf(id) : seatOf(id, opts.arrive ? null : p.pos));
  if (opts.settled) { p.restK = 1; slide(1); st.phase = 'in'; st.t = 9; }
  frame(opts.settled ? 0.01 : RESTING.ease);
  /* the rest itself, which is not a choice: what it has always done, the point found, and what this kind of rest leaves */
  const first = foundRest(id); restNow(id); setRested(q.rested || (q.kind === 'bed' ? 'bed' : 'seat'));
  for (const o of every()) if (o.rest) { try { o.rest(st.place); } catch (e) { console.error('rest option', o.id, e); } }
  if (first && q.kind === 'shrine') { G.emit('note', q.lit || 'The wayshrine is lit. It is yours to come back to.'); say('levelup', p.pos, 0.4); }   /* a plain draft of a line */
  Save.write(); G.emit('resting', id);
  if (st.phase === 'in') draw();
  return true;
}
/* a seated one is drawn from where they stood to their seat as they go down; one in a bed is there at once (the screen is dark) */
function slide(k) {
  const p = G.player, a = st.from, b = st.to; if (!b || st.slide) return;
  const e = smooth(0, 0.6, k); p.pos.set(lerp(a.x, b.x, e), lerp(a.y, b.y, e), lerp(a.z, b.z, e));
  let d = b.yaw - a.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); p.yaw = a.yaw + d * smooth(0, 0.5, k);
}
/* what a rest leaves you runs from when you rise, not from when you lay down: hours passed at rest do not spend it */
function again() { if (st.id && POINTS[st.id]) setRested(POINTS[st.id].rested || (POINTS[st.id].kind === 'bed' ? 'bed' : 'seat')); }
/* on your feet again. `now`: at once, with nothing eased (a blow, a death, a new telling) */
function end(now) {
  if (!st.on) return;
  const p = G.player, lie = st.to && st.to.kind === 'lie';
  again(); st.on = false; st.pass = null; RestMenu.hide(); G.mouseFree = false;
  if (now || !lie) {
    if (lie && st.stand) { p.pos.set(st.stand.x, st.stand.y, st.stand.z); p.anim.started = false; }
    if (p.mode === 'rest') p.mode = 'move'; p.restUp = false; if (now) p.restK = 0;
    G.cam.release(now ? 0 : 0.8); if (!p.dead) G.control = true; st.phase = '';
  } else { st.phase = 'up'; st.t = 0; p.restUp = true; st.up = { x: p.pos.x, y: p.pos.y, z: p.pos.z }; G.cam.release(0.9); }
  if (!G.panelOpen && G.started && !p.dead) Input.capture();
  G.emit('rested-up', st.id);
}

// ---- pass time, and travel
function passTo(to) {
  const hrs = until(to, G.sky.hour); st.pass = { left: hrs, rate: Math.max(RESTING.rate, hrs / RESTING.most) }; say('ui_page'); draw();
}
function stopPass() { if (!st.pass) return; st.pass = null; st.page = 'main'; again(); say('bell', null, 0.5); Save.write(); draw(); }
function travelTo(id) {
  const q = POINTS[id]; if (!q || !st.on || st.phase !== 'in' || !travelPoints(st.id).includes(id)) return false;
  if (G.enemyNear()) { G.emit('note', 'Not with enemies near.'); say('deny'); return false; }
  if (q.cost && !pay(q.cost)) { G.emit('note', 'A bed there is ' + q.cost + ' gold.'); say('deny'); return false; }
  const hrs = travelHours(distTo(id)); st.phase = 'away'; st.toward = regionOf(q.zone); RestMenu.hide();
  darkFar(0.6, () => {
    const p = G.player; if (!st.on || p.dead) { fadeTo(0, 0.6); return; }
    st.on = false; if (p.mode === 'rest') p.mode = 'move'; p.restK = 0;
    G.sky.hour = (G.sky.hour + hrs) % 24;   /* the day turns by itself when the hour passes midnight (Play.update) */
    const w = WAKE[id], abroad = regionOf(q.zone) !== G.region;
    if (G.zone !== q.zone) showZone(q.zone); if (abroad) { G.hud.lastPlace = ''; G.emit('banner', regionName(q.region), ''); }   /* another region: loaded behind the dark, and named as a crossing on foot names it (`travel`, game/play.js) */
    p.pos.set(w[0], Zones[q.zone].groundAt(w[0], w[1], 1e9), w[1]); p.yaw = w[2]; p.anim.started = false;
    begin(id, { arrive: true, settled: true }); G.emit('travelled', id);
    fadeTo(0, 0.9);
  }, q.zone);
  return true;
}

/* the region of the place the light is on is made while one chooses, and on through the fade once one has, so that the dark is short: it was two to three
   seconds (Session 3888). Nobody walks while the leaf is open, so it may have more of a frame than one who walks towards a way leaves it. With the light on
   a row of this region, or on none, the last other one goes on */
const MAKING = { ms: 10, away: 14 };   /* milliseconds of a frame: over the list, and as the dark falls */
function making(dt) {
  const lit = st.phase === 'in' && RestMenu.lit, q = lit && lit.startsWith('to:') && POINTS[lit.slice(3)], to = q && regionOf(q.zone); if (to && to !== G.region) st.toward = to;
  if (!st.toward || st.toward === G.region || !G.crossing || G.crossing.on || !canRaise(st.toward)) return;
  G.crossing.ahead(st.toward, 1e9, dt, st.phase === 'away' ? MAKING.away : MAKING.ms);
}

// ---- the lights of a point not yet found
function syncLights() {
  const L = G.built && G.built.restLights, lamps = G.fx && G.fx.lamps; if (!L) return;
  for (const id in L) {
    const lit = !!(S.c.found && S.c.found[id]); L[id].visible = lit;
    if (lamps) { if (!st.lamps) st.lamps = {}; if (!st.lamps[id]) st.lamps[id] = lamps.filter((l) => l.rest === id); for (const l of st.lamps[id]) { const i = lamps.indexOf(l); if (lit && i < 0) lamps.push(l); else if (!lit && i >= 0) lamps.splice(i, 1); } }
  }
  for (const id in POINTS) if (POINTS[id].light) POINTS[id].light(!!(S.c.found && S.c.found[id]));   /* a point of a place's own shows itself (`addPoint`) */
  const sp = spotOf('shrine'); if (sp) sp.label = S.c.found && S.c.found.crypt ? 'Rest at the wayshrine' : 'Light the wayshrine';
}

export const Rest = {
  get on() { return st.on; }, get id() { return st.id; }, get place() { return st.place; }, get phase() { return st.phase; }, get page() { return st.page; }, get passing() { return !!st.pass; },
  /* where one who is resting would stand: what a save keeps for them (game/save.js) */
  get stand() { return st.on || st.phase === 'up' ? st.stand : null; },
  /* where one who last rested at `id` wakes if that is not on the open ground: beside the bed, on its floor (game/play.js, `respawn`; Session 3497) */
  wake(id) { const q = POINTS[id], no = q && q.lapsed && q.lapsed(); if (no) return no; /* a rented bed whose rent has run out: where you wake instead (Session 3599) */ const c = chamberOf(id); if (!c) return null; const b = bedOf(id); return { zone: q.zone, x: c.side.x, y: c.side.y, z: c.side.z, yaw: b.yaw }; },
  /* for a region's map (ui/panels.js, ui/hud.js; Session 3518): its wayshrines and beds that are found, [{ id, kind, name, x, z }], and nothing of one that is not; and whether a place on it is a wayshrine's or a bed's, found or not (its id) */
  marks(region) { const out = []; for (const id in POINTS) { const q = POINTS[id]; if (q.region !== region || q.kind === 'fire' || !(S.c.found && S.c.found[id]) || (q.lapsed && q.lapsed())) continue; const at = whereOf(id); if (at) out.push({ id, kind: q.kind, name: q.name, x: at.x, z: at.z }); } return out; },
  pointAt(region, x, z) { for (const id in POINTS) { const q = POINTS[id]; if (q.region !== region) continue; const at = whereOf(id); if (at && Math.hypot(at.x - x, at.z - z) < 4) return id; } return null; },
  regions: () => travelRegions(st.id), roadTo,
  /* the same, with what each costs in hours and gold in words, for the map */
  ways: () => travelRegions(st.id).map((g) => ({ region: g.region, points: g.points.map(({ id, d }) => ({ id, note: far(d) + ' · ' + span(travelHours(d)) + (POINTS[id].cost ? ' · ' + POINTS[id].cost + ' gold' : '') })) })),
  /* a bed that goes somewhere (a ship's; world/ship-below-live.js, Session 3861): every place in the world this rest keeps, and the view on it, handed to whoever carries them */
  carry(at, turn) { if (!st.on && !st.phase) return; for (const q of new Set([st.from, st.to, st.stand, st.up])) if (q) { at(q); if (q.yaw !== undefined) q.yaw += turn; } const c = G.cam.cut; if (c) { at(c.pos); at(c.at); } },
  begin, far: afar, leave: () => end(false), stop: () => end(true), travelTo, passTo, stopPass, options: () => options(st.place), rows,
  hide() { st.hidden = true; RestMenu.hide(); }, show() { st.hidden = false; draw(); },
  /* a page of the leaf by its name: 'main', 'time', 'travel' */
  turnTo(k) { if (st.on && st.phase === 'in') page(k); },
  init(root) {
    RestMenu.init(root, { back: () => Rest.back() });
    /* the bed you rent has a way into it of its own, at the bed: the price Nessa asks */
    for (const id in POINTS) bedSpot(id); ready = true;   /* every bed's, the towns' too (Session 3502) */
    G.on('found', syncLights);
    G.on('built', (id, out) => { if (out === G.built) syncLights(); });   /* the vale, made after a start elsewhere (main.js; Session 3669) */
    G.on('panel', (name) => { if (!st.on) return; if (name) RestMenu.hide(); else { Input.release(); draw(); } });
    G.on('hit', (att, tgt) => { if (st.on && tgt === G.player) end(true); });
    G.on('skills', () => draw(true)); G.on('inv', () => draw(true));
    /* a leaf of another module's opened from a row and shut again (the level's says so by these two: ui/levelup.js):
       this one stands aside for it, and when it shuts the rest is as it was, the body still down and the view on it */
    G.on('levelOpen', () => { if (st.on) Rest.hide(); });
    G.on('levelShut', (why) => { if (st.on && why === 'hit') { end(true); return; } /* struck with that leaf open: on your feet, as a blow at this one does */ if (st.on && st.phase === 'in') { G.control = false; G.mouseFree = true; Input.release(); frame(0.8); Rest.show(); } });
  },
  /* a telling taken up or begun: nobody is resting, a point rested at before this was kept is found, and the lights are as found */
  sync() { if (st.on || st.phase) { st.on = false; st.phase = ''; st.pass = null; RestMenu.hide(); G.mouseFree = false; const p = G.player; if (p) { p.restK = 0; p.restUp = false; if (p.mode === 'rest') p.mode = 'move'; } }
    if (S.w.restAt && S.w.restAt !== 'crypt' && POINTS[S.w.restAt]) foundRest(S.w.restAt); syncLights(); RestMenu.badge(rested()); },
  /* Esc, or a pad's B: one step out */
  back() { if (!st.on || st.phase !== 'in' || st.hidden) return; if (st.pass) stopPass(); else if (st.page !== 'main') page('main'); else end(false); },
  update(dt, real) {
    const p = G.player; st.badgeT = (st.badgeT || 0) - real; if (st.badgeT <= 0) { st.badgeT = 0.5; RestMenu.badge(G.started ? rested() : null); const f = G.started ? fed() : null; const w = f ? f.meal || 'fish' : ''; RestMenu.fed(f ? { stew: 'Well fed: more health', fish: 'Well fed: more stamina', soup: 'Well fed: more magicka' }[w] || 'Well fed' : ''); { const w = G.started ? warmed() : null; RestMenu.warmed(w ? Math.max(1, Math.ceil(w.until - clockHours())) : 0); } if (st.fed !== w) { st.fed = w; if (p && G.started) recalc(); } }
    /* a body getting up that is moved gets up the faster */
    if (!st.on && st.phase !== 'up' && p && p.restK > 0 && Math.hypot(p.vel.x, p.vel.z) > 1) p.restK = Math.max(0, p.restK - dt * 5);
    if (st.phase === 'up') {
      /* out of a bed: to the floor beside it, in the time the body takes to stand; moving cuts it short */
      st.t += dt; const k = clamp(st.t / RESTING.upBed, 0, 1), e = smooth(0, 1, k), a = st.up, b = st.stand, cut = Input.move(_mv) && k > 0.15;
      p.pos.set(lerp(a.x, b.x, e), lerp(a.y, b.y, e), lerp(a.z, b.z, e));
      if (k >= 1 || cut || p.dead) { p.pos.set(b.x, b.y, b.z); p.mode = 'move'; p.restUp = false; if (!p.dead) G.control = true; st.phase = ''; }
      return;
    }
    if (!st.on) return;
    if (p.dead || p.mode !== 'rest') { end(true); return; }
    if (st.phase !== 'away' && G.enemyNear()) { G.emit('note', 'Enemies are near.'); end(false); return; }
    st.t += dt;
    if (st.phase === 'away' || (st.phase === 'in' && st.page === 'travel')) making(dt);
    if (st.phase === 'down') { slide(p.restK); if (p.restK >= 0.92) { st.phase = 'in'; draw(); } return; }
    if (st.phase !== 'in') return;
    /* whatever was opened over the rest and shut again, one who rests does not walk, and the mouse is the leaf's */
    if (!st.hidden && !G.panelOpen) { G.control = false; if (!G.mouseFree) { G.mouseFree = true; Input.release(); } }
    if (st.pass) {
      const s = Math.min(st.pass.left, st.pass.rate * dt); st.pass.left -= s; G.sky.hour = (G.sky.hour + s) % 24;
      if (st.pass.left <= 1e-4) stopPass(); else { st.passT = (st.passT || 0) - real; if (st.passT <= 0) { st.passT = 0.12; draw(true); } }
    }
    /* a pad: its cross or stick steps the light, A takes and B goes back; a held lean repeats */
    if (!st.hidden && !G.panelOpen) {
      const y = Input.navY, x = Input.navX, lean = y || x;
      if (!lean) { st.padHeld = false; st.padT = 0; } else { st.padT -= real; if (!st.padHeld || st.padT <= 0) { st.padT = st.padHeld ? 0.14 : 0.4; st.padHeld = true; if (y) RestMenu.step(y); else RestMenu.turn(x); } }
      if (RestMenu.says !== !!Input.pad) RestMenu.words();
      if (Input.navTake) RestMenu.take(); else if (Input.navBack) Rest.back();
    }
  },
};
G.rest = Rest;
