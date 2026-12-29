/* global THREE */
/* ASKING THE WAY (Session 3787). Michael, 27 Dec 2026: "I expected the front desk worker of the inn to be interactable so i
   could ask about the rooms / maybe ask for directions" and "Guards in all cities should be able to provide directions."

   A soldier or a guard in a town, standing or walking, in the street or in a room, is spoken to as anybody is, and opens on a list of the places people
   ask for there, the nearest first. The one chosen is told in a sentence worked out from where the two stand (`tell`), an
   arm or the head turns to it, and it is marked: on the compass, the small map and its region's map in the book, one at a
   time, until you come to it or ask for another. The keeper of an inn sells what the inn already sells (a bed by the night,
   a room by the week) and tells the way by the same list. Sera and Nessa, who have talk of their own, have it as one more
   answer.

   WHAT A TOWN KNOWS is its table (world/ways.js), beside the town's files; nothing about one is written here.
   WHO IS OFFERED: `talkers`, asked by the interact scan (game/play.js), which asks nobody in a fight, in the opening or
   while another talk is open. Whoever fights is away from his post (`away`), and the guard in the middle of its drill does
   not look round for anybody (`near`), so neither is offered.
   WHAT IS KEPT: `S.c.asked`, { town, place }, changed only by `askFor` and `asked`.
   Every line is a draft of the session's, Michael's to change on the Dialog tab */
import { G } from './ctx.js';
import { S, pay } from './state.js';
import { TALK, Talk, PATROL_WHEN } from './quests.js';
import { POINTS } from './rest.js';
import { LET, paid, daysLine } from './lodging.js';
import { hail } from './welcome.js';
import { TOWNS, placeIn } from '../world/ways.js';
import { Patrol, speaks } from '../world/patrol.js';
import '../world/ashenmoor-ways.js';
import { angDelta, clamp, smooth } from '../core/util.js';

/* `most` places on the list; `just`: nearer than this it is pointed at and not described; `reach`: come this near and it is
   found; `pace` m/s, as one goes who is in no hurry; `arm` seconds the arm is out */
export const ASK = { most: 8, just: 16, reach: 6, pace: 4.4, arm: 3.2, guard: 3, desk: 3.3, far: 7 };
const WINDS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
export const windTo = (ax, az, bx, bz) => WINDS[Math.round(((Math.atan2(bx - ax, -(bz - az)) / (Math.PI * 2)) + 1) * 8) % 8];
const NUMBER = ['', 'a', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

// ---- where one is, and where a place is
export const townAt = (x, z, region = G.region) => { for (const id in TOWNS) { const t = TOWNS[id]; if (t.region === region && t.holds(x, z)) return t; } return null; };
/* the place itself, on the land of its region: before its street door, or where the table says */
export function doorOf(p) {
  if (!p.room) return { x: p.at[0], z: p.at[1] };
  const r = G.rooms && G.rooms[p.room]; return r && r.at ? { x: r.at.x, z: r.at.z, y: r.door && r.door.y } : null;
}
/* where the asking is done from: where you stand, or the street door of the house you are in */
export function standing() {
  const p = G.player, r = !(G.Zones[G.zone] && G.Zones[G.zone].open) && G.rooms && G.rooms[G.zone];
  if (r) return r.at ? { x: r.at.x, z: r.at.z, y: r.door && r.door.y, within: true } : null;
  const t = townAt(p.pos.x, p.pos.z), d = t && t.indoors && t.indoors(p.pos.x, p.pos.z);
  return d ? { x: d[0], z: d[1], within: true } : { x: p.pos.x, z: p.pos.z, y: p.pos.y, within: false };
}
export function townHere() { const a = standing(); return a && !(G.burned && G.region === 'vale') /* a burned village sends nobody anywhere */ ? townAt(a.x, a.z) : null; }
/* the list: what is there now, the nearest first */
export function placesFrom(t, a) {
  return t.places.filter((p) => (!p.when || p.when()) && !(p.is && onto(t.streets.find((s) => s.name === p.is).pts, a.x, a.z).d < 7)).map((p) => ({ p, d: doorOf(p) })).filter((q) => q.d).map((q) => ({ ...q, m: Math.hypot(q.d.x - a.x, q.d.z - a.z) })).filter((q) => q.m > 7).sort((q, w) => q.m - w.m).slice(0, ASK.most);
}

// ---- the way, from the streets
/* the nearest of a street to a place: how far off, how far along it, and at which piece */
function onto(P, x, z) {
  let best = null, s = 0;
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az, l = Math.hypot(dx, dz); if (l < 1e-6) continue;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (l * l), 0, 1), qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(x - qx, z - qz);
    if (!best || d < best.d) best = { d, s: s + l * t, x: qx, z: qz }; s += l;
  }
  return best && { ...best, len: s };
}
function along(P, s) { for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (s <= l || i === P.length - 1) { const t = l ? s / l : 0; return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; } s -= l; } return P[0]; }
/* where two streets meet, as metres along each, or null */
function meet(A, B) {
  let best = null; const R = (A.wide + B.wide) / 2, tryAt = (x, z) => { const a = onto(A.pts, x, z), b = onto(B.pts, x, z), d = Math.hypot(a.x - b.x, a.z - b.z); if (d < R && (!best || d < best.d - 0.01)) best = { d, a: a.s, b: b.s }; };
  for (const [P, Q] of [[A, B], [B, A]]) { const n = onto(P.pts, 0, 0).len; for (let s = 0; s <= n + 1; s += 2) { const q = along(P.pts, Math.min(s, n)); if (onto(Q.pts, q[0], q[1]).d < R) tryAt(q[0], q[1]); } }
  return best;
}
/* one goes from s0 to s1 along a street: which way it lies as one sets out, as one comes in, and whether it keeps its line */
function leg(P, s0, s1) {
  const k = Math.sign(s1 - s0) || 1, m = Math.abs(s1 - s0), h = Math.min(12, m), a = along(P, s0), b = along(P, s1), a1 = along(P, s0 + k * h), b1 = along(P, s1 - k * h);
  const dir = (p, q) => Math.atan2(q[0] - p[0], -(q[1] - p[1]));
  let bends = 0; for (let i = 0; i <= 8 && m > 1; i++) { const q = along(P, s0 + (s1 - s0) * i / 8), w = along(P, clamp(s0 + (s1 - s0) * i / 8 + k * 4, 0, 1e9)); if (Math.hypot(w[0] - q[0], w[1] - q[1]) > 1) bends = Math.max(bends, Math.abs(angDelta(dir(a, b), dir(q, w)))); }
  return { m, a, b, out: dir(a, a1), in: dir(b1, b), wind: windTo(a[0], a[1], b[0], b[1]), bends };
}
/* on which side of one going `yaw` (from north, clockwise) along a street a place lies */
const sideOf = (yaw, from, to) => ((to.x - from[0]) * Math.cos(yaw) + (to.z - from[1]) * Math.sin(yaw) > 0 ? 'right' : 'left');
/* a place that stands in the street itself: whether it is where the street ends, for one who comes from `s0` */
const last = (A, s0, e) => ((e.s > s0 ? e.len - e.s : e.s) < 10 ? 'end' : 'on');
/* Everything a sentence says, worked out: { kind: 'just' | 'street' | 'turn' | 'off', ... }. A way by the streets is told only
   where it is a true one: one on a named street, to a door that stands on one, with no more than one turn, and no longer
   than half as far again as a bird goes. Anywhere else what is told is which way the place lies, and how far */
export function wayTo(t, p, a = standing()) {
  const d = doorOf(p), m = Math.hypot(d.x - a.x, d.z - a.z), wind = windTo(a.x, a.z, d.x, d.z), level = (q) => (q.y === undefined ? G.Land.heightAt(q.x, q.z) : q.y);
  /* up or down a cliff the way there is longer than anybody could say from the plan: the time is left out */
  const base = { town: t, place: p, x: d.x, z: d.z, m, wind, within: a.within, mins: m < 400 && Math.abs(level(d) - level(a)) > m * 0.15 + 5 ? 0 : minutes(a, d, m) };
  if (m < ASK.just) return { ...base, kind: 'just' };
  let best = null; const streets = t.streets;
  for (const A of streets) {
    const s = onto(A.pts, a.x, a.z); if (s.d > A.wide / 2 + 5) continue;
    for (const B of streets) {
      const e = onto(B.pts, d.x, d.z); if (e.d > B.wide / 2 + 11) continue;
      if (A === B) {
        const one = leg(A.pts, s.s, e.s); if (one.m < 9 || one.bends > 1.0) continue;
        const w = { ...base, kind: 'street', street: A.name, wind: one.wind, side: e.d > 1 ? sideOf(one.in, one.b, d) : last(A, s.s, e), go: s.d + one.m + e.d }; if (!best || w.go < best.go) best = w; continue;
      }
      const x = meet(A, B); if (!x) continue; const one = leg(A.pts, s.s, x.a), two = leg(B.pts, x.b, e.s); if (one.m < 7 || two.m < 7 || one.bends > 1.0 || two.bends > 1.0) continue;
      const by = angDelta(one.in, two.out), w = { ...base, kind: 'turn', street: A.name, wind: one.wind, then: B.name, turn: Math.abs(by) < 0.45 ? 'straight on' : by > 0 ? 'right' : 'left', side: e.d > 1 ? sideOf(two.in, two.b, d) : last(B, x.b, e), go: s.d + one.m + two.m + e.d + 15 };
      if (Math.abs(by) < 2.6 && (!best || w.go < best.go)) best = w;
    }
  }
  return best && best.go < m * 1.5 + 25 ? best : { ...base, kind: 'off' };
}
/* how long it is to walk: by the region's own road where it is a long way, else a little over the straight line */
function minutes(a, d, m) {
  let go = m * 1.25; const R = m > 260 && G.Land && G.Land.region().roads, r = R && R.main && R.main.map((q) => (Array.isArray(q) ? q : [q.x, q.z]));
  if (r) { const s = onto(r, a.x, a.z), e = onto(r, d.x, d.z); if (s.d < 90 && e.d < 90) go = Math.max(go, s.d + Math.abs(e.s - s.s) + e.d); }
  return go / ASK.pace / 60;
}

// ---- the words
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const long = (q) => (!q ? '' : q < 0.75 ? ', not a minute’s walk' : q < 1.5 ? ', a minute’s walk' : `, ${NUMBER[Math.min(12, Math.round(q))]} minutes’ walk`);
let N = null, saw = null, met = ''; /* (met: what is said to one of your people the first time; game/welcome.js) */   /* the way being told; and what an innkeeper is keeping */
/* what the talk's lines ask, so that each line below is whole and can be read as it stands */
const w = { get voice() { const t = N ? N.town : townHere(); return t ? t.voice : 0; }, get kind() { return N ? N.kind : 'off'; } };
const it = () => (N.place.are ? 'they’re' : 'it’s');
const lies = () => (N.side === 'on' ? `you’ll come to ${N.place.are ? 'them' : 'it'}` : N.side === 'end' ? `${it()} at the end of it` : `${it()} on your ${N.side}`);
const out = (s) => (N.within ? 'Out of the door, then ' + s : cap(s));
const turn = () => (N.turn === 'straight on' ? `straight on along ${N.then}` : `${N.turn} into ${N.then}`);
const told = () => (!N ? '' : w.kind === 'just'
  ? (w.voice === 1 ? out(`${N.wind} a few steps, and there’s ${N.place.the}.`) : w.voice === 2 ? out(`just to the ${N.wind}: that is ${N.place.the}.`) : out(`${N.wind} a few steps, and you’re at ${N.place.the}.`))
  : w.kind === 'street'
    ? (w.voice === 1 ? out(`${N.wind} along ${N.street}, and ${lies()}.`) : w.voice === 2 ? out(`go ${N.wind} on ${N.street}, and ${lies()}.`) : out(`follow ${N.street} ${N.wind}, and ${lies()}.`))
    : w.kind === 'turn'
      ? (w.voice === 1 ? out(`${N.wind} along ${N.street}, then ${turn()}, and ${lies()}.`) : w.voice === 2 ? out(`go ${N.wind} on ${N.street}, then ${turn()}, and ${lies()}.`) : out(`follow ${N.street} ${N.wind}, then ${turn()}, and ${lies()}.`))
      : (w.voice === 1 ? cap(`${N.wind} from here, ${N.place.near}${long(N.mins)}.`) : w.voice === 2 ? cap(`${N.place.are ? 'they lie' : 'it lies'} ${N.wind} of here, ${N.place.near}${long(N.mins)}.`) : cap(`${N.wind} of here, ${N.place.near}${long(N.mins)}.`)));
export const sentence = (t, p, a) => { const was = N; N = wayTo(t, p, a); const s = told(); N = was; return s; };

/* the list as answers: what is chosen is marked and told */
function listed(back) {
  const a = G.player && standing(), t = a && townHere(); if (!t) return [];
  return placesFrom(t, a).map(({ p }) => [p.label, back, null, () => { N = wayTo(t, p, a); askFor(t.id, p.id); point(Talk.npc, N); }]);
}
const ask = () => (w.voice === 1 ? 'Where do you want?' : w.voice === 2 ? 'Where do you want to go?' : 'Where are you going?');
/* the answer that asks for the list, the same wherever it is given (his word, 27 Dec 2026: he looked for it before the long list; Session 3806) */
const LOOKING = 'I’m looking for a place.';
const greet = () => (w.voice === 1 ? 'What is it?' : w.voice === 2 ? 'Can I help you?' : 'Do you need something?');
/* one node that lists the places and one that tells the way. `leave`: what is left to say when no place is wanted */
const ways = (list, leave) => ({
  get [list]() { return [ask, [...listed('told'), leave]]; },
  told: [told, [['Where else?', list], ['Thank you.', null]]],
});
/* a soldier with a line of his own that is true of where he stands greets you with it, as he does on the road */
const own = () => { const n = Talk.npc; return n && n.talkId === 'patrol' && speaks(n) && (!n.says || n.says.some((k) => PATROL_WHEN[k] && PATROL_WHEN[k](n))) ? TALK.patrol.nodes.hub[0]() : ''; };
{ const H = TALK.patrol.nodes.hub, say = H[0]; H[0] = () => met || (typeof say === 'function' ? say() : say); }   /* and on the road, where nobody is asked the way */
TALK.way = { name: 'A guard', title: 'On watch', root: () => 'hub', nodes: {
  hub: [() => met || own() || greet(), [[LOOKING, 'list'], ['Nothing.', null]]],
  told: [told, [['Where else?', 'list'], ['Thank you.', null]]],
  get list() { return [ask, [...listed('told'), ['Nothing.', null]]]; },
} };

// ---- the inns
const inn = () => { const t = townHere(); return saw && t ? { ...saw, t } : null; };
const night = () => { const i = inn(), q = i && i.bed && POINTS[i.bed]; return q && !(i.let && paid(i.let)) ? q.cost : 0; };
const week = () => { const i = inn(); return i && i.let && LET[i.let]; };
/* the answers about the rooms: only what the inn already sells, at its own price */
const rooms = () => {
  const c = night(), L = week(), o = [];
  let sold = false; if (c) o.push([`A bed for the night. (${c} gold)`, () => (sold ? null : 'poor'), null, () => { sold = S.c.gold >= c && pay(c) !== false; if (sold) G.emit('rest', inn().bed); }]);
  if (L) o.push([paid(inn().let) ? `My room. (${daysLine(inn().let)})` : `A room by the week. (${L.week} gold)`, null, null, () => rentPage(inn().let)]);
  return o;
};
const rentPage = (id) => Promise.resolve().then(() => { Talk.close(); if (G.Panels) G.Panels.open('rent', { id }); });   /* as a shop's page is opened (game/play.js): once the talk has closed */
TALK.innkeeper = { name: 'The innkeeper', title: 'At the desk', root: () => 'hub', nodes: {
  get hub() { return [() => (w.voice === 1 ? 'Evening or morning, there’s a bed here. What do you need?' : w.voice === 2 ? 'Welcome. What can I do for you?' : 'Come in out of the road. What do you need?'), [...rooms(), [LOOKING, 'list'], ['Nothing.', null]]]; },
  poor: [() => `It’s ${night()} gold for the night. Come back when you have it.`, [[LOOKING, 'list'], ['Nothing.', null]]],
  get list() { return [ask, [...listed('told'), ['Something else.', 'hub']]]; },
  told: [told, [['Where else?', 'list'], ['Thank you.', null]]],
} };

/* those who have talk of their own: one more answer before they are bidden farewell, and what is under it */
function lend(id, hub, more = []) {
  const T = TALK[id], o = T.nodes[hub][1]; o.splice(o.length - 1, 0, ...more, [LOOKING, 'list', () => !!townHere()]);
  Object.defineProperties(T.nodes, Object.getOwnPropertyDescriptors(ways('list', ['Something else.', hub])));
}
lend('sera', 'hub');
lend('nessa', 'hub', [[`A room by the week. (${LET['vale-room'].week} gold)`, null, () => !paid('vale-room'), () => rentPage('vale-room')]]);

// ---- the mark: one at a time, the character's
export function askFor(town, place) { S.c.asked = town && placeIn(town, place) ? { town, place } : null; G.emit('asked', S.c.asked); return S.c.asked; }
/* the place asked for, if it is in a region (by default the one you are in): { x, z, name }. Within a room, the way out of it */
export function asked(region = G.region) {
  const k = S.c && S.c.asked, t = k && TOWNS[k.town], p = t && t.region === region && placeIn(k.town, k.place), d = p && doorOf(p);
  return d ? { x: d.x, z: d.z, y: d.y, name: p.label, room: p.room } : null;
}
export function askedHere() {
  const m = asked(); if (!m) return null; if (G.Zones[G.zone] && G.Zones[G.zone].open) return m;
  const r = G.rooms && G.rooms[G.zone]; return r && r.stand ? { x: r.stand[0], z: r.stand[1], name: m.name } : null;
}

// ---- who may be asked
const _t = [];
/* what the talk and its view ask of one who is spoken to; a man of a post has what he has already */
function dress(m, name, title, talk, scale) {
  if (!m.pos) { m.pos = new THREE.Vector3(); m.put = true; } if (m.put) m.pos.set(m.st.x, m.st.y, m.st.z);
  m.name = name; if (!m.title) m.title = title; if (!m.scale) m.scale = scale || 1; m.askId = talk; return m;
}
const shown = (m) => m.rig && m.rig.root.visible && m.on !== false && !m.away && m.near;
/* everyone near who tells the way, as the interact scan wants them: { npc, x, z, r, label } */
export function talkers(p) {
  _t.length = 0; const t = townHere(); if (!t || G.opening) return _t;
  const add = (m, r, label) => { if (Math.abs(p.pos.y - m.pos.y) < 1.7 && Math.hypot(p.pos.x - m.pos.x, p.pos.z - m.pos.z) < r) _t.push({ npc: m, x: m.pos.x, z: m.pos.z, r, label }); };
  if (G.Zones[G.zone].open) {
    const men = [...(t.men ? t.men() : [])]; for (const o of Patrol.posts) if (o.zone === G.zone && o.men) men.push(...o.men);
    for (const k in Patrol.pairs) for (const m of Patrol.pairs[k]) if (m.near && m.rig.root.visible) men.push(m);
    for (const m of men) if (shown(m)) add(dress(m, t.who, t.title, 'way', m.o && m.o.scale), ASK.guard, t.ask || (t.voice === 2 ? 'Talk to the guard' : 'Talk to the soldier'));
  }
  /* and a soldier or a guard in a room, where he stands or sits, awake and on his way nowhere (Session 3815) */
  else if (G.roomfolk && G.roomfolk.in === G.zone) for (const c of G.roomfolk.people) if ((c.o.guard || c.o.soldier) && here(c)) add(dress(c, t.who, t.title, 'way', c.sc), ASK.guard, t.ask || (t.voice === 2 ? 'Talk to the guard' : 'Talk to the soldier'));
  for (const i of t.inns) { const m = keeper(i); if (m) add(dress(m, i.name || 'The innkeeper', placeIn(t.id, i.place).label, 'innkeeper', m.sc), ASK.desk, 'Talk to ' + (i.name || 'the innkeeper')); }
  return _t;
}
/* the one at the desk, on their feet and not on their way anywhere */
function keeper(i) {
  if (i.folk) { const m = i.folk(); return m && m.rig.root.visible ? m : null; }
  const F = G.roomfolk; if (G.zone !== i.room || !F || F.in !== i.room) return null; const c = F.people[0]; return c && here(c) ? c : null;
}
/* one of a room's people, at a place of theirs, awake, and not in the middle of a drill */
const here = (c) => !c.gone && !c.path && !!c.at && !!c.rig && c.at.does !== 'drill' && !G.roomfolk.asleep(c);
/* which talk is opened with one who is spoken to (game/play.js) */
export function talkOf(npc) {
  met = ''; if (!npc.askId) { if (npc.talkId === 'patrol') met = hail(G.region); return npc.talkId; } const t = townHere(); saw = null; N = null;
  if (npc.askId === 'innkeeper') { saw = t && t.inns.find((i) => keeper(i) === npc); return saw ? saw.talk || 'innkeeper' /* one with a name has talk of their own, which leads to this page (world/oda.js; Session 3901) */ : npc.talkId; }
  met = t || npc.talkId === 'patrol' ? hail(G.region) : '';
  return t ? 'way' : npc.talkId;   /* the same soldier out on the road says what he always has */
}

// ---- the arm, held out
const arm = { npc: null, t: 0, yaw: 0, was: null };
function point(npc, n) {
  drop(); if (!npc || !npc.pos || !npc.anim) return;
  let to = Math.atan2(-(n.x - npc.pos.x), -(n.z - npc.pos.z));
  if (n.within) { const r = G.rooms && G.rooms[G.zone], o = r && !G.Zones[G.zone].open ? r.stand : [standing().x, standing().z]; to = Math.atan2(-(o[0] - npc.pos.x), -(o[1] - npc.pos.z)); }   /* indoors, at the door */
  arm.npc = npc; arm.t = G.t; arm.yaw = to; arm.was = {};
  /* the pose a body is given each frame is one of these three functions of its own, by who made it: each is worn over */
  npc.pointing = (P) => reach(npc, P);   /* (and one whose pose is a word: asked for by name in their own file) */
  for (const k of ['bear', 'gesture', 'hands']) if (typeof npc[k] === 'function') { const base = npc[k]; arm.was[k] = base; npc[k] = (P, t) => { base(P, t); reach(npc, P); }; }
}
function drop() { const n = arm.npc; if (n) { n.pointing = null; for (const k in arm.was) n[k] = arm.was[k]; } arm.npc = null; arm.was = null; }
function reach(npc, P) {
  const t = G.t - arm.t, k = smooth(0, 0.45, t) * (1 - smooth(ASK.arm - 0.6, ASK.arm, t)); if (k <= 0) return;
  const a = clamp(angDelta(npc.yaw, arm.yaw), -2.1, 2.1), A = npc.anim, full = A.shield, leftFree = !full;   /* to the left is over nought */
  const rightFree = !A.item, right = rightFree && (a < 0 || !leftFree);
  P.twist = (P.twist || 0) + clamp(a, -0.5, 0.5) * 0.7 * k;
  if (!right && !leftFree) { P.twist += clamp(a, -0.6, 0.6) * 0.5 * k; return; }   /* both hands full: he turns to it */
  const q = right ? clamp(a, -2.1, 0.5) : clamp(a, -0.5, 2.1), h = right ? P.rh : P.lh, s = right ? 0.2 : -0.2, x = s - Math.sin(q) * 0.56, z = -Math.cos(q) * 0.56, was = right ? P.rw : P.lw;
  if (was < 0.05) h.set(s * 1.4, 0.95, -0.12); h.x += (x - h.x) * k; h.y += (1.4 - h.y) * k; h.z += (z - h.z) * k;
  if (right) { P.rw = Math.max(was, k); P.rd.set(-Math.sin(q), 0.05, -Math.cos(q)); } else P.lw = Math.max(was, k);
}

// ---- once a frame
let held = null;
function tick() {
  const n = G.talking && Talk.id && Talk.npc && Talk.npc.askId ? Talk.npc : null;
  if (held && held !== n) held.spoken = false; held = n; if (n) n.spoken = true;   /* one of a room's people stays where they are while spoken to (world/ironhaven-roomfolk.js) */
  if (arm.npc && (G.t - arm.t > ASK.arm || G.t < arm.t || arm.npc.away)) drop();
  if (n && (n.away || Math.hypot(n.pos.x - G.player.pos.x, n.pos.z - G.player.pos.z) > ASK.far)) Talk.close();   /* called away, or marched off */
  if (!S.c || !S.c.asked) return;
  const m = asked(), p = G.player; if (!m) return;
  if (G.zone === m.room || (G.Zones[G.zone] && G.Zones[G.zone].open && Math.hypot(p.pos.x - m.x, p.pos.z - m.z) < ASK.reach && (m.y === undefined || Math.abs(p.pos.y - m.y) < 6))) askFor(null);
}
/* one among `G.actors`, as the rooms' people are: nothing to fight, to lock on to or to draw */
G.actors.push({ id: 'askway', team: 'folk', act: null, dead: true, zone: 'none', pos: new THREE.Vector3(0, -999, 0), hitting: () => false, update: tick });
G.askway = { talkers, talkOf, asked, askedHere, askFor, wayTo, sentence, standing, townHere, placesFrom, doorOf, TOWNS, ASK };
