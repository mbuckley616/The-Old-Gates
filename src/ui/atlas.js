// The map, and its levels (Session 3976; Michael, 28 Dec 2026: "the world map should be something you can drill down to finer detail on, or zoom out ... you can see the
// continents, and click on them, then the regions/zones within that continent. If there is a place with a minimap (like a village or town), you can drill into those").
//
//   THE LEVELS   `world`, the chart of the sea; `isle`, the home island on the same sheet, nearer; `region`, one of its regions; `town`, a town of one. Where one is, is `at`.
//   THE EYE      everything lies where it is in the world, in metres, and the page looks at a square of it (`cam`: its middle, and metres from side to side). To go in or
//                out is that square growing or shrinking, never one picture put in another's place: a region's sheet lies on the chart at the region's own square, a town's
//                on the region's, and each comes up out of the one under it as it comes to fill the page (`seen`). So there is no blank between them; and where a sheet
//                is not inked yet, the one under it stays, drawn large, until it is.
//   SHARP        a sheet is drawn at the screen's own pixels. Looked at nearer, the piece in view is drawn again as fine as that is, over the coarser one, which stands
//                until then (`plan`). It is done in pieces of a few milliseconds (`penRegion`, ui/mapink.js; `penChart`, ui/seachart-ink.js; `townSheet`, ui/townmap.js).
//   LIT          what is under the hand: an island, a region by its outline (`SHAPES`), a town. A click or the wheel goes in at it; a right click, the wheel back or
//                a name in the line at the top goes out. On the keys and the pad: up and down go from thing to thing, Enter or A goes in, Backspace or X goes out,
//                + and - or the triggers look nearer and further, the right stick moves the sheet.
//
// ui/panels.js has the page and hands it over (`G.atlas.make`): this file comes with what any game needs (game/late-all.js), never in a start.
import { G, say } from '../game/ctx.js';
import { S, flag } from '../game/state.js';
import { QUESTS, active, objective } from '../game/quests.js';
import { written } from '../game/journal.js';
import * as Land from '../world/land.js';
import { REGIONS, regionOf, canRaise } from '../world/regions.js';
import { FAR } from '../world/far.js';
import { HOUSES, SITES } from '../world/layout.js';
import { LETTERED, mapOf } from '../world/mapmarks.js';
import { fbm } from '../core/util.js';
import { Input } from '../core/input.js';
import { MAPN, penRegion } from './mapink.js';
import { CHART, NAMED, isleAt } from './seachart-ink.js';
import { TOWNS, towns, townAt, drawTown, drawable, placesIn } from './atlas-towns.js';
import { finds, KINDS } from '../game/journal.js'; import { FOUND } from './minimap.js';   /* what you have found, and its signs (Session 4144) */
import { STORY } from '../game/questmarks.js';
import { SIGNS as TOWN_SIGNS, signOf as townSign } from './townmap.js';
import { gives } from './settle.js';

const SIZE = Land.SIZE, HALF = SIZE / 2, GATE = Land.PLACES.gate, NS = 'http://www.w3.org/2000/svg';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* how far in each level may be looked at, from its whole sheet; how long the way from one to the next takes, in seconds; and how much of a frame the ink may have, in milliseconds */
const NEARER = { world: 5, isle: 2.6, region: 5, town: 3 }, GOING = 0.62, SLICE = 9;
const HOME = { x: -1000, z: -1490, span: 6100 };
/* the islands' names, on the chart: where, and how each leans. The home island's gives way to its regions' as one comes nearer */
const ISLES = [['The Gatelands', ...NAMED.home, -2, true], ['The Mark', ...NAMED.mark, 40], ['Aurenne', ...NAMED.aurenne, -11]];

/* ---------------- the vale's own: what is on no other region's sheet ---------------- */
function valeInk(g, at, k) {
  const INK = 'rgba(46,28,12,.9)', PAPER = 'rgba(232,214,170,.9)', site = (name, fn) => { const p = SITES[name]; if (p) at(p.x, p.z, fn); };
  for (const hs of HOUSES) at(hs.x, hs.z, () => { const w = Math.max(2.6, hs.w * k), d = Math.max(2.2, hs.d * k); g.rotate(-(hs.yaw || 0)); g.fillRect(-w / 2, -d / 2, w, d); });
  site('bridge', () => { g.rotate(-0.31); g.beginPath(); g.moveTo(-4.5, -2.2); g.lineTo(4.5, -2.2); g.moveTo(-4.5, 2.2); g.lineTo(4.5, 2.2); g.stroke(); });
  site('oratory', () => { g.fillRect(-1.6, -1.8, 3.2, 3.8); g.beginPath(); g.moveTo(0, -6); g.lineTo(0, -1.8); g.moveTo(-1.6, -4.4); g.lineTo(1.6, -4.4); g.stroke(); });
  site('crypt', () => { g.fillRect(-2.8, -1.2, 5.6, 3.2); g.beginPath(); g.moveTo(0, -7.5); g.lineTo(0, -1.2); g.moveTo(-2.2, -5.3); g.lineTo(2.2, -5.3); g.stroke(); });
  site('ruin', () => { g.fillRect(-1.9, -5, 3.8, 7.4); g.fillRect(-3, -6.4, 6, 1.8); });
  site('camp', () => { g.beginPath(); g.moveTo(-3.2, 2); g.lineTo(0, -2.8); g.lineTo(3.2, 2); g.closePath(); g.fill(); });
  site('gate', () => { g.beginPath(); g.moveTo(-4, 2.4); g.lineTo(-4, -2); g.arc(0, -2, 4, Math.PI, 0); g.lineTo(4, 2.4); g.closePath(); g.fill(); g.fillStyle = PAPER; g.beginPath(); g.moveTo(-1.7, 2.4); g.lineTo(-1.7, -1.6); g.arc(0, -1.6, 1.7, Math.PI, 0); g.lineTo(1.7, 2.4); g.closePath(); g.fill(); g.fillStyle = INK; });
}
/* name, x, z, how it sits by its point, and the turn of a name that follows a road or a river */
const LABELS = [
  ['Ashenmoor', -40, 150, 'lb-town lb-nw'], ['The North Door', 60, -436, 'lb-n'], ['The Greywood', 240, -230, 'lb-wood'], ['The Old Watchtower', 540, -130, 'lb-s'],
  ['Crypt of First Light', 4, 566, 'lb-s'], ['An Dearg', 40, -110, 'lb-water', 55], ['Tom’s Farm', 110, 250, 'lb-s lb-small'], ['Redmouth', 285, 405, 'lb-town lb-s lb-small'], ['An Bealach Mór', 130, -250, 'lb-road', 72],
];
const NEAR = [['in Ashenmoor', -40, 150, 125], ['before the North Door', 60, -420, 80], ['in the Greywood', 240, -230, 170], ['by the Old Watchtower', 540, -130, 75],
  ['by the Crypt of First Light', 4, 560, 80], ['at Tom’s Farm', 110, 250, 70], ['on the bridge over An Dearg', 112, 30, 45]];
const WINDS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
function valeWhere(p) {
  let best = null, bd = 1e9; for (const [text, x, z, r] of NEAR) { const d = Math.hypot(p.pos.x - x, p.pos.z - z) / r; if (d < bd) { bd = d; best = text; } }
  if (bd <= 1) return 'You stand ' + best + '.';
  return 'You are abroad in the vale, ' + WINDS[((Math.round(Math.atan2(p.pos.z - 150, p.pos.x + 40) / (Math.PI / 4)) % 8) + 8) % 8] + ' of Ashenmoor.';
}
export const EXTRA = { vale: { ink: valeInk, where: valeWhere, labels: LABELS } };
Object.assign(mapOf('vale'), { title: 'The Vale', sub: 'Ashenmoor, the Greywood and the North Door', abroad: 'in the vale', rooms: { '*': [GATE.x, GATE.z, 'Within the North Door'] } });
Object.assign(mapOf('sea'), { title: 'The Sea', sub: 'Three islands, and what has been found between them', abroad: 'at sea' });
const SIDE = { n: 'lb-n', s: 'lb-s', e: 'lb-e', w: 'lb-w', nw: 'lb-nw' };

const foundSvg = (k) => "<svg viewBox='-9 -9 18 18' aria-hidden='true'><path class='h' d='" + FOUND[k].i + FOUND[k].l + "'/><path class='i' d='" + FOUND[k].i + "'/><path class='l' d='" + FOUND[k].l + "'/></svg>";
/* the signs of what the page itself puts on a sheet, and of its key: a ship, the wind, your horse, a wayshrine with its light, a bed */
const SIGN = { ship: "<svg viewBox='-10 -11 20 20' aria-hidden='true'><path class='st' d='M-8.5 3H8.5Q7 7.5 3.8 7.5H-5Q-7.6 7.5-8.5 3Z'/><path class='fl' d='M-.6 1.6V-10H.6V1.6ZM1.4-8.6Q6.6-5.4 5.8.6H1.4ZM-1.4-7.6Q-6.2-4.6-5.6.6H-1.4Z'/></svg>",
  wind: "<svg viewBox='-12 -30 24 60' aria-hidden='true'><path d='M0-28 5-17 1.2-18.4V18L5 24V29L0 23.6-5 29V24L-1.2 18V-18.4L-5-17Z'/></svg>",
  horse: "<svg viewBox='-8 -10 16 18' aria-hidden='true'><path class='st' d='M-4.6 7.4C-4.8 2.6-3.6-2.6.2-5.6L.6-8.6 2.2-6.4C4-5.4 5.4-2.6 6.4.4 6.6 1.6 5 2.6 3.8 1.8L1.4.6C1 2.8 3 4.6 3.2 7.4Z'/></svg>",
  shrine: "<svg viewBox='-8 -10 16 18' aria-hidden='true'><path class='st' d='M-3.2 7V-1.5Q-3.2-5 0-5Q3.2-5 3.2-1.5V7Z'/><path class='fl' d='M0-9.6Q2.6-6.6 1.4-4.4Q.9-3.2 0-3.2Q-.9-3.2-1.4-4.4Q-2.6-6.6 0-9.6Z'/></svg>",
  bed: "<svg viewBox='-9 -8 18 14' aria-hidden='true'><path class='st' d='M-7.5 4.5V-5.5H-6V-.5H6.5Q7.5-.5 7.5.5V4.5H6V2.6H-6V4.5Z'/><path class='fl' d='M-5.2-.9V-2.6Q-5.2-3.6-4.2-3.6H-2.2Q-1.2-3.6-1.2-2.6V-.9Z'/></svg>" };

/* ---------------- the outlines: the three islands, and the home island's regions ---------------- */
/* An island is its shore. A region is the part of the home island that lies nearer its square than any other's, so that together they are the whole island, as a country is; the
   line between two wavers as a line on a map does. `SHAPES.of(x, z)`: whose a place is. Made once, from the chart's own heights */
const LANDS = ['home', 'mark', 'aurenne'], OWN = ['vale', 'deepwood', 'ironhaven', 'coast'];
const SHAPES = { ready: false, isle: {}, region: {}, mid: {}, mean: {}, M: 0, of: () => null };
function* shape() {
  const M = 800, d = CHART.span / M, X0 = CHART.x - CHART.span / 2, Z0 = CHART.z - CHART.span / 2, isle = new Uint8Array(M * M), own = new Uint8Array(M * M), h = G.seachart.paper.height;
  for (let j = 0, o = 0; j < M; j++) { for (let i = 0; i < M; i++, o++) {
    const x = X0 + (i + 0.5) * d, z = Z0 + (j + 0.5) * d; if (!(h(x, z) > 0)) continue; isle[o] = LANDS.indexOf(isleAt(x, z)) + 1;
    if (isle[o] === 1) { let best = 1e9; OWN.forEach((id, n) => { const [ox, oz] = REGIONS[id].origin, e = Math.max(Math.abs(x - ox), Math.abs(z - oz)) - HALF + fbm(x * 0.0016 + n * 13, z * 0.0016, 3, 7 + n) * 190; if (e < best) { best = e; own[o] = n + 1; } }); }
  } if (j % 4 === 3) yield; }
  for (let n = 0; n < 3; n++) { SHAPES.isle[LANDS[n]] = outline(isle, M, n + 1, X0, Z0, d); yield; } for (let n = 0; n < 4; n++) { SHAPES.region[OWN[n]] = outline(own, M, n + 1, X0, Z0, d); yield; }
  /* the middle of each: its mean, where its name is written; and where it is pointed at, the place nearest the mean of it that is well inside it (the mean of the Coast lies in the water of its inlet) */
  for (const [F, ids, to] of [[isle, LANDS, 'isle:'], [own, OWN, 'region:']]) ids.forEach((id, n) => { let x = 0, z = 0, c = 0; for (let o = 0; o < M * M; o++) if (F[o] === n + 1) { x += o % M; z += (o / M) | 0; c++; } x /= c; z /= c; SHAPES.mean[to + id] = [X0 + (x + 0.5) * d, Z0 + (z + 0.5) * d];
    const In = new Uint16Array(M * M); let most = 0; for (let o = M + 1; o < M * M - M; o++) if (F[o] === n + 1) In[o] = Math.min(In[o - 1], In[o - M], In[o - M - 1], In[o - M + 1]) + 1; for (let o = M * M - M - 2; o > M; o--) if (In[o]) most = Math.max(most, In[o] = Math.min(In[o], Math.min(In[o + 1], In[o + M], In[o + M + 1], In[o + M - 1]) + 1));
    let best = 1e9, X = x, Z = z; for (let o = 0; o < M * M; o++) if (In[o] > most * 0.4) { const e = Math.hypot(o % M - x, ((o / M) | 0) - z); if (e < best) { best = e; X = o % M; Z = (o / M) | 0; } } SHAPES.mid[to + id] = [X0 + (X + 0.5) * d, Z0 + (Z + 0.5) * d]; });
  SHAPES.of = (x, z) => { const i = Math.floor((x - X0) / d), j = Math.floor((z - Z0) / d), o = j * M + i; return i < 0 || j < 0 || i >= M || j >= M || !isle[o] ? null : { isle: LANDS[isle[o] - 1], region: own[o] ? OWN[own[o] - 1] : null }; };
  SHAPES.ready = true;
}
/* the edge of everything in `F` that is `n`, as the path of an SVG in the world's metres: each loop walked along the points' sides, and its corners rubbed off */
function outline(F, M, n, X0, Z0, d) {
  const on = (i, j) => i >= 0 && j >= 0 && i < M && j < M && F[j * M + i] === n, next = new Map(), add = (a, b) => { const l = next.get(a); if (l) l.push(b); else next.set(a, [b]); }, W = M + 1; let out = '';
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) if (on(i, j)) { if (!on(i, j - 1)) add(j * W + i, j * W + i + 1); if (!on(i + 1, j)) add(j * W + i + 1, (j + 1) * W + i + 1); if (!on(i, j + 1)) add((j + 1) * W + i + 1, (j + 1) * W + i); if (!on(i - 1, j)) add((j + 1) * W + i, j * W + i); }
  while (next.size) {
    const from = next.keys().next().value; let p = from, L = []; do { L.push([p % W, (p / W) | 0]); const l = next.get(p), q = l.pop(); if (!l.length) next.delete(p); p = q; } while (p !== from && next.has(p));
    if (L.length < 24) continue;   /* (a rock) */
    for (let r = 0; r < 4; r++) L = L.map((c, i) => { const a = L[(i + L.length - 1) % L.length], b = L[(i + 1) % L.length]; return [(a[0] + 2 * c[0] + b[0]) / 4, (a[1] + 2 * c[1] + b[1]) / 4]; });
    out += 'M' + L.filter((_, i) => i % 2 === 0).map(([x, z]) => (X0 + x * d).toFixed(0) + ' ' + (Z0 + z * d).toFixed(0)).join('L') + 'Z';
  }
  return out;
}

/* ---------------- the page ---------------- */
function make(el, { h, add, clear, btn, rule, isEnter }) {
  const map = h('div', 'pn-map at-map'), lays = h('div', 'at-lays'), tops = h('div', 'at-lays at-tops'), svg = document.createElementNS(NS, 'svg'), marks = h('div', 'pn-marks'), you = h('div', 'pn-you'), inside = h('span', 'pn-lab lb-s lb-inside'), wait = h('p', 'pn-wait', 'The ink is drying…');
  const line = h('nav', 'at-line'), title = h('div', 'pn-h'), sub = h('div', 'pn-meta'), where = h('p', 'pn-where'), errands = h('div', 'pn-scroll pn-list pn-errands'), keyEl = h('div', 'pn-key'), how = h('p', 'pn-regkey at-how');
  svg.setAttribute('class', 'at-shapes'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('preserveAspectRatio', 'none');
  you.innerHTML = '<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M0-8.5 6 6.5 0 3.2-6 6.5Z"/></svg>'; const arrow = you.firstChild;
  add(map, lays, svg, tops, marks, inside, you, wait); add(el, map, add(h('div', 'pn-legend'), line, title, sub, rule(), where, h('div', 'pn-h2', 'Errands'), errands, keyEl, how));
  const slip = G.mapSlip.make(el);

  /* a level is { k, id }: its square of the world, its name and its line, and the one it lies in */
  const same = (a, b) => !!a && !!b && a.k === b.k && a.id === b.id, W = { k: 'world', id: 'world' }, I = { k: 'isle', id: 'home' }, R = (id) => ({ k: 'region', id }), T = (id) => ({ k: 'town', id });
  const square = (l) => { if (l.k === 'world') return CHART; if (l.k === 'isle') return HOME; if (l.k === 'region') { const [x, z] = REGIONS[l.id].origin; return { x, z, span: SIZE }; } const t = TOWNS[l.id], [x, z] = REGIONS[t.region].origin; return { x: x + t.x, z: z + t.z, span: t.span }; };
  const over = (l) => (l.k === 'town' ? R(TOWNS[l.id].region) : l.k === 'region' ? I : l.k === 'isle' ? W : null), path = (l) => (l ? [...path(over(l)), l] : []);
  const asked = () => { const id = G.townAsked; G.townAsked = null; return id && TOWNS[id] ? T(id) : null; };
  const nameOf = (l) => (l.k === 'world' ? 'The World' : l.k === 'isle' ? 'The Gatelands' : l.k === 'region' ? mapOf(l.id).title || REGIONS[l.id].name : TOWNS[l.id].name);
  const been = (id) => id === here() || (S.c.been || []).includes(id), here = () => (REGIONS[G.region] ? G.region : 'vale'), atSea = () => here() === 'sea';
  const roomOf = (id, zone) => { const r = mapOf(id).rooms; return (r && (r[zone] || r['*'])) || null; }, roomNow = () => (G.zone && G.zone !== here() ? roomOf(here(), G.zone) : null);
  /* where you are, in the world's metres: in a room, at its door */
  const spot = () => { const p = G.player; if (!p || !p.pos) return null; const [ox, oz] = REGIONS[here()].origin, r = roomNow(), e = (v) => (atSea() ? v : clamp(v, -HALF, HALF)); return r ? [r[0] + ox, r[1] + oz] : [e(p.pos.x) + ox, e(p.pos.z) + oz]; };
  const within = (l, x, z) => { const q = square(l); return Math.abs(x - q.x) <= q.span / 2 && Math.abs(z - q.z) <= q.span / 2; };
  const townHere = () => { const s = spot(); if (!s || atSea()) return null; const [ox, oz] = REGIONS[here()].origin; return townAt(here(), s[0] - ox, s[1] - oz); };

  let at = I, cam = { ...HOME }, trip = null, side = 0, dpr = 1, aimed = null, shut = true, still = 0;

  /* ---- the sheets: { l, el, names, cvs: [{ cv, f, x, y, w, key }], seen } , each laid over the one under it */
  const sheets = new Map(), keyOf = (l) => (l.k === 'isle' ? 'world:world' : l.k + ':' + l.id);
  function sheetOf(l) {
    const key = keyOf(l); let s = sheets.get(key); if (s) return s; if (l.k === 'isle') l = W; const box = h('div', 'at-sheet is-' + l.k), names = h('div', 'at-names is-' + l.k), q = square(l);
    s = { l, q, el: box, names, cvs: [], pins: [], up: 0, came: 0 }; box.hidden = names.hidden = true /* (until lay() has put it where it is: a sheet drawn ahead showed its names in the corner) */; add(tops, names); lays.insertBefore(box, [...lays.children].find((e) => +e.dataset.n > ['world', 'region', 'town'].indexOf(l.k)) || null); box.dataset.n = ['world', 'region', 'town'].indexOf(l.k); sheets.set(key, s);
    if (l.k === 'region') letter(s, l.id); if (l.k === 'town') letter(s, TOWNS[l.id].region, l.id); if (l.k === 'world') for (const [text, x, z, lean, near] of ISLES) { const e = h('span', 'pn-lab at-isle-name', text); e.style.setProperty('--r', lean + 'deg'); add(names, e); s.pins.push([e, x, z, near]); } return s;
  }
  /* a region's names, written over its sheet: the vale's own list, or its builders' marks */
  function letter(s, id, town) {
    const [ox, oz] = REGIONS[id].origin, put = (text, cls, x, z, turn) => { const e = h('span', 'pn-lab ' + cls, text); if (turn) e.style.setProperty('--r', turn + 'deg'); add(s.names, e); s.pins.push([e, x + ox, z + oz]); };
    if (!town) for (const [text, x, z, cls, lean] of (EXTRA[id] && EXTRA[id].labels) || []) put(text, cls, x, z, lean);
    for (const m of mapOf(id).marks) { if (!m.name) continue; const t = townAt(id, m.x, m.z), own = t && TOWNS[t].name === m.name; if (town ? t !== town || own : t && !own) continue;   /* (what lies in a town is written on the town's sheet) */ const mid = m.kind === 'bridge' && m.to ? [(m.x + m.to[0]) / 2, (m.z + m.to[1]) / 2] : [m.x, m.z]; put(m.name, (LETTERED[m.kind] || (m.kind === 'town' ? 'lb-town ' : '') + SIDE[m.side || 's']) + (m.small ? ' lb-small' : ''), mid[0], mid[1], m.turn); }
  }
  /* how much of a sheet shows: nothing until its square is a good part of the page, all of it as it comes to fill it, and only on the way one is on */
  const on = (l) => { const key = keyOf(l); return [at, trip && trip.from].some((a) => a && path(a).some((q) => keyOf(q) === key)); };
  const seen = (s) => (s.l.k === 'world' ? 1 : !on(s.l) || !s.cvs.length ? 0 : ramp(0.38, 0.86, s.q.span / cam.span));

  /* ---- the ink. What is wanted next, by how much it is missed; and it is worked at until the frame's share is spent */
  const jobs = new Map(); let doing = null;
  const isLand = (id) => id === G.region || ((!REGIONS[id].late && id !== 'ironhaven') || FAR.here);   /* (a region whose pieces have not come has no streets to draw yet) */
  /* another region's land is worked out a step at a time before its sheet, and lies in place only while a step of the sheet is drawn */
  function* asLand(id, work) { const def = REGIONS[id]; if (id !== G.region) { for (const _ of Land.ahead(def)) yield; for (const _ of Land.masksAhead(def)) yield; } for (;;) { const r = id === G.region ? work.next() : Land.look(def, () => work.next()); if (r.done) return; yield; } }
  /* a piece of a sheet: `f`, how many pixels the whole sheet is from side to side; `x`, `y`, `w` the square of them that is drawn */
  function* inked(s, v) {
    const cv = document.createElement('canvas'); cv.width = cv.height = v.w; const l = s.l;
    if (l.k === 'world') yield* G.seachart.paper.draw(cv, { n: v.f, x: v.x, y: v.y, w: v.w, pen: v.pen * MAPN / CHART.n * 1.12 });
    else if (l.k === 'region') yield* asLand(l.id, penRegion(cv, REGIONS[l.id], EXTRA[l.id], { n: v.f, x: v.x, y: v.y, w: v.w, pen: v.pen }));
    else yield* (drawable(l.id) ? (_, w) => w : asLand)(TOWNS[l.id].region, drawTown(cv, l.id, { n: v.f, x: v.x, y: v.y, w: v.w, pen: v.pen }, EXTRA[TOWNS[l.id].region]));
    const c = { ...v, cv }, old = s.cvs; if (v.whole) s.cvs = [c, ...old.filter((o) => !o.whole)]; else s.cvs = [...old.filter((o) => o.whole || o.tag !== v.tag), c].sort((a, b) => a.f - b.f); if (!s.came) s.came = performance.now();
    s.el.appendChild(cv); for (const o of s.cvs) if (o !== c && (v.whole ? !o.whole : o.f > v.f)) s.el.appendChild(o.cv);   /* (the finer over the coarser) */
    void cv.offsetWidth; cv.classList.add('is-in'); const gone = old.filter((o) => !s.cvs.includes(o)); setTimeout(() => { for (const o of gone) o.cv.remove(); }, 420); lay();
  }
  /* the whole of a sheet at the page's own pixels; a poor one first, in a twentieth of the time; and the piece in view, where it is looked at nearer than that */
  const dev = () => Math.max(200, Math.round(side * dpr)), pen = () => dev() / MAPN;
  const wholeOf = (s, n, key) => ({ f: n, x: 0, y: 0, w: n, pen: n / MAPN, whole: true, key }), stamp = (s) => (s.l.k === 'world' ? G.seachart.paper.grade + G.seachart.paper.key() : s.l.k === 'town' ? (drawable(s.l.id) ? 'streets' : 'land') : '');
  const regionFor = (l) => (l.k === 'town' ? TOWNS[l.id].region : l.k === 'region' ? l.id : null);
  function pieceOf(s, key, cam, tag) {
    const f = Math.round(s.q.span / cam.span * dev()), k = s.q.span / f, w = Math.min(f, dev() + 2), x = clamp(Math.floor((cam.x - cam.span / 2 - s.q.x + s.q.span / 2) / k), 0, f - w), y = clamp(Math.floor((cam.z - cam.span / 2 - s.q.z + s.q.span / 2) / k), 0, f - w);
    return { f, x, y, w, pen: pen(), key, tag };
  }
  const has = (s, v) => s.cvs.some((o) => o.key === v.key && Math.abs(o.f - v.f) <= 2 && o.x === v.x && o.y === v.y && o.w === v.w) || (!v.whole && s.cvs.some((o) => o.whole && o.key === v.key && o.f >= v.f * 0.97));
  function* wanted() {
    const paper = G.seachart.paper, top = sheetOf(at), up = path(at).reverse().slice(1).map(sheetOf).filter((s) => s !== top), chart = sheetOf(W), late = [top, ...up].filter((s) => s.l.k === 'world' || isLand(regionFor(s.l)));
    for (const s of late) if (s.l.k !== 'world' && !s.cvs.length) yield [s, wholeOf(s, 240, 'poor')];
    if (paper.grade < 1) yield 'paper'; else if (!chart.cvs.length) yield [chart, wholeOf(chart, 300, 'poor')];
    if (paper.grade && !SHAPES.ready && paper.grade > 1) yield 'shape';
    for (const s of late) if (s.l.k !== 'world' || paper.grade > 1) { yield [s, wholeOf(s, dev(), stamp(s))]; if (s === top && !trip && still > 0.12 && s.q.span / cam.span > 1.04) yield [s, pieceOf(s, stamp(s), cam, 'eye')]; }
    if (paper.grade < 2) yield 'paper';
    /* the home island's part of the chart, as fine as it is looked at: it lies under a region that one comes out of */
    yield [chart, pieceOf(chart, stamp(chart), HOME, 'home')];
    /* what is pointed at, before it is gone into; and then the rest one has been to */
    if (lit && lit.l && regionFor(lit.l) && lit.go && isLand(regionFor(lit.l))) { const s = sheetOf(lit.l); if (!s.cvs.length) yield [s, wholeOf(s, 240, 'poor')]; yield [s, wholeOf(s, dev(), stamp(s))]; }
    for (const id of OWN) if (been(id) && isLand(id)) { const s = sheetOf(R(id)); if (!s.cvs.length) yield [s, wholeOf(s, 240, 'poor')]; }
  }
  function next() {
    for (const q of wanted()) {
      if (q === 'paper' || q === 'shape') { if (broken.has(q)) continue; if (!jobs.has(q)) jobs.set(q, q === 'paper' ? G.seachart.paper.make() : shape()); return [q, jobs.get(q)]; }
      const [s, v] = q; if (has(s, v) || (v.key === 'poor' && s.cvs.length)) continue; const key = keyOf(s.l) + '|' + [v.f, v.x, v.y, v.key].join(); if (broken.has(key)) continue; if (!jobs.has(key)) { if (!v.whole) for (const k of jobs.keys()) if (k.startsWith(keyOf(s.l) + '|') && !jobs.get(k).whole && jobs.get(k).tag === v.tag) jobs.delete(k); const j = inked(s, v); j.whole = v.whole; j.tag = v.tag; jobs.set(key, j); } return [key, jobs.get(key)];
    }
    return null;
  }
  function work() {
    const end = performance.now() + SLICE; let n = 0;
    while (performance.now() < end) {
      if (!doing || n++ % 8 === 0 || !jobs.has(doing[0])) doing = next(); if (!doing) return;
      let r; try { r = doing[1].next(); } catch (err) { console.warn('[atlas] a sheet would not draw', doing[0], err); r = { done: true }; broken.add(doing[0]); }
      if (r.done) { jobs.delete(doing[0]); if (doing[0] === 'shape') shapes(); if (broken.has(doing[0])) { doing = null; return; } doing = null; }
    }
  }
  const broken = new Set();

  /* ---- the outlines, drawn over the chart; and a town's square, over its region's sheet */
  const paths = new Map(), rings = document.createElementNS(NS, 'g'); rings.setAttribute('class', 'at-rings');
  function shapes() {
    svg.textContent = ''; paths.clear(); const put = (key, d) => { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); e.setAttribute('class', 'at-' + key.split(':')[0]); svg.appendChild(e); paths.set(key, e); };
    if (SHAPES.ready) { for (const id of LANDS) put('isle:' + id, SHAPES.isle[id]); for (const id of OWN) put('region:' + id, SHAPES.region[id]); }
    for (const id in TOWNS) { const q = square(T(id)), a = q.span / 2, r = q.span * 0.05; put('town:' + id, `M${q.x - a + r} ${q.z - a}h${q.span - 2 * r}l${r} ${r}v${q.span - 2 * r}l${-r} ${r}h${-(q.span - 2 * r)}l${-r} ${-r}v${-(q.span - 2 * r)}Z`); }
    svg.appendChild(rings); glow(); lay();
  }
  const shown = (key) => { const k = key.split(':')[0], id = key.slice(k.length + 1) /* (a village's own id has a colon in it) */, l = trip ? trip.to : at; return k === 'isle' ? l.k === 'world' : k === 'region' ? l.k === 'isle' : l.k === 'region' && TOWNS[id].region === l.id; };
  function glow() { for (const [key, e] of paths) { const o = !!lit && lit.key === key, sh = shown(key); e.classList.toggle('is-lit', o && sh); e.classList.toggle('is-on', sh); e.classList.toggle('is-far', key.startsWith('region:') && !been(key.slice(7))); } }

  /* ---- everything put where it is for the eye as it stands */
  const pins = []; let isleNames = [];
  function lay() {
    if (!side) return; const x0 = cam.x - cam.span / 2, z0 = cam.z - cam.span / 2, k = side / cam.span;
    let covered = false; const list = [...sheets.values()].sort((a, b) => b.el.dataset.n - a.el.dataset.n);
    for (const s of list) {
      const fresh = s.came ? clamp((performance.now() - s.came) / 300, 0, 1) : 0, a = (s.l.k === 'world' ? (s.cvs.length ? 1 : 0) : seen(s) * fresh); s.up = a;
      const show = a > 0.004 && !covered; if (s.el.hidden === show) s.el.hidden = s.names.hidden = !show; if (!show) continue; if (a > 0.996 && s.l.k !== 'world') covered = !trip;
      s.el.style.opacity = s.names.style.opacity = a.toFixed(3);
      for (const c of s.cvs) { if (c.tag === 'home') c.cv.style.opacity = at.k === 'world' && !trip ? 0 : ramp(CHART.span * 0.8, HOME.span * 1.1, cam.span).toFixed(2);   /* (its signs are smaller than the whole chart's: only one of the two is to be seen) */
        const m = s.q.span / c.f, X = (s.q.x - s.q.span / 2 + c.x * m - x0) * k, Y = (s.q.z - s.q.span / 2 + c.y * m - z0) * k, e = c.w * m * k; c.cv.style.width = c.cv.style.height = e.toFixed(2) + 'px'; c.cv.style.transform = `translate(${X.toFixed(2)}px,${Y.toFixed(2)}px)`; }
      for (const [e, x, z, near] of s.pins) { set(e, x, z); if (near) e.style.opacity = ramp(HOME.span * 1.15, CHART.span * 0.8, cam.span).toFixed(2); }
    }
    { const t = at.k === 'town' && sheets.get(keyOf(at)), q = t ? (t.cvs.length ? ramp(0.5, 0.95, t.q.span / cam.span) : 1) : 1; if (marks.style.getPropertyValue('--in') !== '' + q) marks.style.setProperty('--in', '' + q); map.classList.toggle('is-town', !!t); }   /* (a town's signs come up as its streets do) */
    svg.setAttribute('viewBox', `${x0} ${z0} ${cam.span} ${cam.span}`); for (const [e, x, z] of pins) set(e, x, z); for (const [e, x, z] of isleNames) set(e, x, z);
    const s = spot(), ok = !!s && (at.k === 'world' || at.k === 'isle' || (!atSea() && (at.k === 'region' ? at.id === here() : TOWNS[at.id].region === here() && within(at, ...s)))), room = ok && at.k !== 'world' && at.k !== 'isle' ? roomNow() : null;
    if (you.hidden === ok) you.hidden = !ok; if (inside.hidden !== !room) inside.hidden = !room; if (ok) { set(you, ...s); arrow.style.transform = 'rotate(' + (-(G.player.yaw || 0)).toFixed(3) + 'rad)'; } if (room) { if (inside.textContent !== room[2]) inside.textContent = room[2]; set(inside, ...s); }
    const top = sheets.get(keyOf(at)), dry = !!top && top.cvs.length > 0; const bare = dry && at.k === 'town' && !trip && !drawable(at.id), say_ = bare ? 'Its streets are being drawn…' : 'The ink is drying…'; if (wait.hidden !== (dry && !bare)) wait.hidden = dry && !bare; if (wait.textContent !== say_) wait.textContent = say_; map.classList.toggle('is-bare', bare); map.classList.toggle('is-inked', dry);
    /* in a town, a place's name gives way to the signs it would lie under, and on a region's sheet to the other names; one written along a river or a road stays where it is (ui/settle.js; Session 3975) */
    if ((at.k === 'town' || at.k === 'region') && !trip && top) { const turned = (e) => !!e.style.getPropertyValue('--r'), L = () => top.pins.map((q) => q[0]);
      gives(map, [at.k, at.id, side, cam.span.toFixed(1), pins.length, Math.round(pins.reduce((n, q) => n + q[1] + q[2], 0))].join(), () => L().filter((e) => !turned(e)), () => [...marks.querySelectorAll('.at-sign, .pn-mark b'), ...L().filter(turned), you]); }
    function set(e, x, z) { const u = (x - x0) * k, v = (z - z0) * k; e.style.left = u.toFixed(1) + 'px'; e.style.top = v.toFixed(1) + 'px'; e.classList.toggle('is-east', u > side * 0.67); }
  }

  /* ---- what is pointed at. A thing is { key, l, go, x, z, slip, el, row }: a place to go into has `go`; one that only tells has none */
  let lit = null, things = [], hand = null;
  const deep = (l) => l && (l.k === 'region' ? been(l.id) : l.k === 'isle' ? l.id === 'home' : true);
  function slipOf(l) {
    const you = l.k !== 'isle' || l.id === 'home' ? path(level()).some((q) => same(q, l)) : false, notes = you ? ['You are here.'] : [];
    if (l.k === 'isle') { if (l.id === 'home') { const n = OWN.filter(been).length; return { title: 'The Gatelands', text: 'The island you woke on.', notes: [n === 4 ? 'You have walked in all of its regions.' : 'You have walked in ' + ['none', 'one', 'two', 'three'][n] + ' of its four regions.', ...notes] }; }
      const id = l.id === 'mark' ? 'slige' : 'aurenne', name = l.id === 'mark' ? 'The Mark' : 'Aurenne'; return { title: name, text: 'An outline, and no more. Its shore is drawn as a sailor sees it, and nobody has filled in what lies behind.', notes: [flag('sailed:' + id) ? 'You have been into its harbour.' : 'You have not been there.'] }; }
    if (l.k === 'region') { if (!been(l.id)) return { title: 'Country you have not walked', text: 'Its sheet is drawn when you set foot in it.' }; const n = written(l.id).length; return { title: nameOf(l), text: mapOf(l.id).sub + '.', notes: [n ? 'You have found ' + (n === 1 ? 'one place' : n + ' places') + ' there.' : '', ...notes].filter(Boolean) }; }
    const t = TOWNS[l.id], w = written(t.region).find((r) => r.name === t.name); return { title: t.name, text: t.say.replace(/([^.!?])$/, '$1.'), notes: notes.length ? notes : w ? [] : ['You have not been there yet.'] };
  }
  /* where you are, as a level */
  const level = () => { if (atSea()) return W; const t = townHere(); return t ? T(t) : R(here()); };
  function point(t, box) {
    if (lit !== t) { for (const e of lit ? [lit.el, lit.row] : []) if (e) e.classList.remove('is-hot'); lit = t; for (const e of t ? [t.el, t.row] : []) if (e) e.classList.add('is-hot'); glow(); map.classList.toggle('is-in', !!(t && (t.go || t.take))); }
    if (!t || !t.slip) { slip.hide(); return; }
    const m = map.getBoundingClientRect(); if (!box) { const k = side / cam.span, x = m.left + clamp((t.x - cam.x) * k + side / 2, 12, side - 12), y = m.top + clamp((t.z - cam.z) * k + side / 2, 12, side - 12), r = t.el ? 14 : 20; box = t.l ? { left: m.right - 2, right: m.right, top: y - 8, bottom: y + 8, far: true } : { left: x - r, right: x + r, top: y - r, bottom: y + r }; } slip.show(t.slip(), box, box.far ? { left: m.right, right: m.right + 2 * m.width } : m);   /* (what is told of a country lies beside the sheet, never over the country) */
  }
  /* what is under the hand: a place that tells first where it is small, else the town, the region or the island it lies on */
  function under(e) {
    const m = map.getBoundingClientRect(), x = cam.x + ((e.clientX - m.left) / side - 0.5) * cam.span, z = cam.z + ((e.clientY - m.top) / side - 0.5) * cam.span, small = document.elementsFromPoint(e.clientX, e.clientY), box = null;
    const place = things.find((t) => t.go && covers(t.l, x, z)), told = things.find((t) => t.el && t.slip && small.includes(t.el)); let t = told && (told.take || !(place && place.l.k === 'town')) ? told : place || null;
    if (!t) { t = things.find((q) => q.l && !q.go && covers(q.l, x, z)) || null; } return [t, t && t.l ? { left: m.right - 2, right: m.right, top: e.clientY - 8, bottom: e.clientY + 8, far: true } : told === t && t ? null : box];
  }
  const covers = (l, x, z) => { if (l.k === 'town') return within(l, x, z); const o = SHAPES.of(x, z); return !!o && (l.k === 'isle' ? o.isle === l.id : l.k === 'region' && o.region === l.id); };

  /* ---- going from one level to another */
  function go(l, o = {}) {
    if (!deep(l)) { say('deny', null, 0.5); return false; } const q = square(l); point(null); trip = { from: at, to: l, a: { ...cam }, b: { x: q.x, z: q.z, span: q.span }, t: 0, ease: true }; at = l; still = 0; if (!o.quiet) say('ui_open', null, 0.35); fill(); if (o.now) { cam = { ...trip.b }; trip = null; glow(); lay(); } return true;
  }
  const out = () => { const l = over(at); if (l) go(l); else { const q = square(at); if (cam.span < q.span * 0.99) glide({ ...q }); } };
  const glide = (b) => { trip = { from: at, to: at, a: { ...cam }, b: { x: b.x, z: b.z, span: b.span }, t: 0 }; still = 0; };
  function step(dt) {
    if (!trip) { still += dt; return; } trip.t = Math.min(1, trip.t + dt / (trip.ease ? GOING * (1 + 0.25 * Math.max(0, Math.abs(path(trip.from).length - path(trip.to).length) - 1)) : 0.28));
    /* the span goes by equal parts of itself, and the middle with it, so that the place gone into stays where the eye is and only grows */
    const { a, b } = trip, e = trip.t * trip.t * (3 - 2 * trip.t), s = Math.exp(Math.log(a.span) + (Math.log(b.span) - Math.log(a.span)) * e), f = Math.abs(a.span - b.span) < 1 ? e : (a.span - s) / (a.span - b.span); cam = { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, span: s };
    if (trip.t >= 1) { cam = { ...b }; trip = null; glow(); if (hand) { const [t, box] = under(hand); if (t) point(t, box); } }
  }
  const hold = (c) => { const q = square(at), s = clamp(c.span, q.span / NEARER[at.k], q.span), m = (q.span - s) / 2; return { span: s, x: clamp(c.x, q.x - m, q.x + m), z: clamp(c.z, q.z - m, q.z + m) }; };
  /* nearer or further by `f`, with the place at (u, v) of the page, 0 to 1, staying where it is */
  function nearer(f, u = 0.5, v = 0.5) { const x = cam.x + (u - 0.5) * cam.span, z = cam.z + (v - 0.5) * cam.span, q = square(at), s = clamp(cam.span / f, q.span / NEARER[at.k], q.span); if (Math.abs(s - cam.span) < 0.5) return false; cam = hold({ span: s, x: x - (u - 0.5) * s, z: z - (v - 0.5) * s }); still = 0; lay(); return true; }

  /* ---- the hand */
  let drag = null, wheelAt = 0, touches = new Map(), pinch = 0, squeeze = 1, finger = false;   /* `finger`: the last press was one; `squeeze`: how far two have closed or opened where the sheet itself has nothing more to give */
  const local = (e) => { const m = map.getBoundingClientRect(); return [(e.clientX - m.left) / side, (e.clientY - m.top) / side]; };
  map.addEventListener('pointerdown', (e) => { const f = e.pointerType === 'touch'; if (f !== finger) { finger = f; words(); } if (f) { touches.set(e.pointerId, e); pinch = 0; squeeze = 1; } if (e.button === 0 && !trip) { drag = { x: e.clientX, y: e.clientY, cam: { ...cam }, far: false }; try { map.setPointerCapture(e.pointerId); } catch (err) { /* (a press made by a script has no pointer to keep) */ } } });
  map.addEventListener('pointermove', (e) => {
    if (touches.has(e.pointerId)) { touches.set(e.pointerId, e); if (touches.size === 2) { const [a, b] = [...touches.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (drag) drag.far = true; if (trip || squeeze === 0) return;
      /* two fingers do as the wheel does: apart they go in at a place that lies between them, or else nearer; together, further, and out where there is no further */
      if (pinch) { const q = { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }, f = d / pinch, [t] = under(q), into = f > 1 && t && t.go; if (into || !nearer(f, ...local(q))) { squeeze *= f; if (squeeze > 1.25 && into) { squeeze = 0; go(t.l); } else if (squeeze < 0.8) { squeeze = 0; out(); } } else squeeze = 1; } pinch = d; return; } }
    if (drag && !trip && (drag.far || Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5)) { drag.far = true; point(null); const k = drag.cam.span / side; cam = hold({ span: drag.cam.span, x: drag.cam.x - (e.clientX - drag.x) * k, z: drag.cam.z - (e.clientY - drag.y) * k }); map.classList.add('is-drag'); still = 0; lay(); return; }
    if (e.pointerType === 'touch') return; if (hand && hand.clientX === e.clientX && hand.clientY === e.clientY) return; hand = { clientX: e.clientX, clientY: e.clientY }; if (!trip) point(...under(e));
  });
  const up = (e) => { touches.delete(e.pointerId); if (touches.size === 1 && e.type === 'pointerup') { const [q] = touches.values(); drag = { x: q.clientX, y: q.clientY, cam: { ...cam }, far: true }; return; } /* (one of two lifted: the other goes on from where it is) */ const d = drag; drag = null; map.classList.remove('is-drag'); if (e.type !== 'pointerup' || !d || d.far || e.button !== 0) return; const [t, box] = under(e); if (e.pointerType === 'touch' && t && lit !== t) { point(t, box); return; } /* (a finger's first tap says what it is, and its second goes in) */ if (t && t.take) t.take(); else if (t && t.go) go(t.l); else point(t, box); };
  map.addEventListener('pointerup', up); map.addEventListener('pointercancel', up); map.addEventListener('pointerleave', (e) => { if (e.pointerType === 'touch') return; /* (a finger that lifts has left, and what it lit stays lit for its second tap) */ hand = null; if (!drag && !trip && lit && !lit.held) point(null); });
  map.addEventListener('contextmenu', (e) => { e.preventDefault(); if (!trip && !finger /* (a finger held still asks for this too) */) out(); });
  /* A turn of the wheel goes in at what is lit, and else looks nearer; and back again. While the page is on its way nothing is taken, nor from a wheel that has not stopped since */
  map.addEventListener('wheel', (e) => {
    e.preventDefault(); const now = performance.now(), run = now - wheelAt < 160; wheelAt = now; if (trip) { wheelHeld = true; return; } if (wheelHeld && run) return; wheelHeld = false; const near = e.deltaY < 0, [t] = under(e), f = Math.exp(clamp(Math.abs(e.deltaY) * (e.deltaMode ? 30 : 1), 8, 120) / 120 * 0.3);
    if (near) { if (t && t.go) go(t.l); else nearer(f, ...local(e)); } else if (!nearer(1 / f, ...local(e))) out();
  }, { passive: false }); let wheelHeld = false;

  /* ---- what is on the sheet of this level, and beside it */
  const starOf = (x, z, name, cls = '') => { const mk = add(h('div', 'pn-mark' + cls), h('b', null, '✦'), h('span', null, name)); pin(mk, x, z); return mk; };
  const pin = (e, x, z) => { add(marks, e); pins.push([e, x, z]); }, signOf = (x, z, kind, name) => { const mk = add(h('div', 'pn-mark pn-rest pn-rest-' + kind), h('b'), h('span', null, name)); mk.firstChild.innerHTML = SIGN[kind] || ''; pin(mk, x, z); return mk; };
  const shows = (region) => at.k === 'world' || at.k === 'isle' || (at.k === 'region' ? at.id === region : TOWNS[at.id].region === region), inView = (region, x, z) => shows(region) && (at.k !== 'town' || within(at, x, z));
  function fill() {
    const l = at, was = lit && lit.key; clear(marks); clear(errands); clear(line); pins.length = 0; kindsFound.clear(); things = []; lit = null; slip.hide(); for (const [e] of isleNames) e.remove(); isleNames = []; errands.scrollTop = 0;
    path(l).forEach((q, i, all) => { if (i) add(line, h('i', null, '›')); add(line, btn('pn-reg' + (i === all.length - 1 ? ' is-on' : ''), nameOf(q), () => { if (!same(q, at)) go(q); else glide(square(at)); })); });
    title.textContent = nameOf(l); sub.textContent = l.k === 'world' ? (G.seachart.on ? 'Three islands, and what has been found between them' : 'Three islands, and the sea between them') : l.k === 'isle' ? 'Four regions, and the roads that join them' : l.k === 'region' ? mapOf(l.id).sub || '' : TOWNS[l.id].say;
    const origin = (id) => REGIONS[id].origin, thing = (key, x, z, o) => { const t = { key, x, z, ...o }; things.push(t); return t; };
    /* the places to go in at, or to be told of */
    const into = (q, mid) => thing(q.k + ':' + q.id, mid[0], mid[1], { l: q, go: deep(q), slip: () => slipOf(q) });
    /* first, at sea, what has been found there: the chart's own places */
    const spots = (id, from) => { const [ox, oz] = id === 'sea' ? [0, 0] : origin(id); for (const q of G.mapSlip.spots(id)) { if (from && !from(q, ox, oz)) continue; const e = h('div', 'pn-spot' + (q.small ? ' is-small' : '')); e.dataset.spot = q.id; pin(e, q.x + ox, q.z + oz); thing('spot:' + q.id, q.x + ox, q.z + oz, { el: e, slip: q.slip }); } };
    if ((l.k === 'world' || l.k === 'isle') && G.seachart.on) spots('sea', (q) => l.k === 'world' || within(I, q.x, q.z));
    if (l.k === 'world') for (const id of LANDS) into({ k: 'isle', id }, SHAPES.mid['isle:' + id] || (id === 'home' ? [HOME.x, HOME.z] : NAMED[id]));
    if (l.k === 'isle') for (const id of OWN) { const mid = SHAPES.mid['region:' + id] || origin(id), mean = SHAPES.mean['region:' + id] || mid; into(R(id), mid); if (been(id)) { const e = h('span', 'pn-lab at-country', nameOf(R(id))); add(marks, e); isleNames.push([e, mean[0], mean[1] - HOME.span * 0.05]); } }
    if (l.k === 'region') for (const id in TOWNS) if (TOWNS[id].region === l.id) { const q = square(T(id)); into(T(id), [q.x, q.z]); }
    /* in a town, every door that opens, with its sign on it (ui/townmap.js) */
    early = l.k === 'town' && !drawable(l.id); kinds.clear(); if (l.k === 'town' && !early /* (until its region stands, no door says whether it is locked, nor whose it is) */) for (const q of placesIn(l.id)) { const [ox, oz] = origin(TOWNS[l.id].region), e = h('div', 'at-sign' + (q.back ? ' is-back' : '') + (q.open ? '' : ' is-shut')); e.innerHTML = townSign(q); e.dataset.spot = q.id; pin(e, q.x + ox, q.z + oz); if (!q.back) kinds.set(q.kind, q);
      thing('spot:' + q.id, q.x + ox, q.z + oz, { el: e, slip: () => ({ title: q.name, text: q.line ? q.line.replace(/([^.!?])$/, '$1.') : '', notes: q.been || q.back || !q.open || q.id.startsWith('house:') /* (nothing remembers those) */ ? [] : ['You have not been inside.'] }) }); }
    /* what there is to go toward: each with its star where it lies, or at the door of what it is behind; where something is to be found in an area, a ring round that area and no star in it (game/questmarks.js) */
    const stars = {}, aims = OWN.concat(REGIONS.sea ? 'sea' : []).flatMap((id) => (REGIONS[id] ? aimsOn(id) : [])).map((o) => ({ ...o, X: o.x + origin(o.region)[0], Z: o.z + origin(o.region)[1] })); rings.textContent = '';
    for (const o of aims) {
      if (!inView(o.region, o.X, o.Z)) continue; const near = square(at).span / 90, k = Math.round(o.X / near) + ',' + Math.round(o.Z / near), ring = o.on === 'area' && (l.k === 'region' || l.k === 'town') && o.r > square(at).span / 60; let mk = stars[k];
      if (!mk) { mk = stars[k] = starOf(o.X, o.Z, '', ring ? ' at-area' : ''); if (ring) { const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', o.X); c.setAttribute('cy', o.Z); c.setAttribute('r', o.r); if (o.story) c.setAttribute('class', 'is-story'); rings.appendChild(c); } }
      if (o.main) mk.classList.add('is-main'); if (o.story && !mk.classList.contains('is-story')) { mk.classList.add('is-story'); mk.firstChild.innerHTML = STORY; } if (o.key === 'asked') mk.dataset.asked = '1'; if (o.key.startsWith('told:')) mk.dataset.told = '1'; mk.lastChild.textContent += (mk.lastChild.textContent ? ' · ' : '') + o.name; o.mk = mk;
    }
    /* and the errands, beside it. One that is pressed is followed, and one that lies on another sheet takes you there */
    const act = active().filter((q) => objective(q)).map((q) => ({ key: q, name: QUESTS[q].name, obj: objective(q), story: !!QUESTS[q].story })), M = G.questmarks, lead = M && M.followed ? M.followed() : null; for (const o of aims) if (o.key === 'row') act.unshift(o);
    if (!act.length) add(errands, h('p', 'pn-none', 'No errand is marked.'));
    for (const q of act) {
      const o = aims.find((r) => r.key === q.key) || null, mk = o && o.mk, row = add(h('div', 'pn-errand' + (mk ? '' : ' is-far') + (lead === q.key ? ' is-main' : '') + (q.story ? ' is-story' : '')), h('span', 'pn-star', mk ? '✦' : '·'), add(h('div'), h('b', null, q.name), h('span', null, q.obj))); add(errands, row); if (q.story) row.firstChild.innerHTML = STORY;
      if (mk) { row.addEventListener('mouseenter', () => mk.classList.add('is-hot')); row.addEventListener('mouseleave', () => mk.classList.remove('is-hot')); }
      const away = o && !mk && been(o.region) && o.region !== 'sea'; if (away || (M && M.followable && M.followable(q.key))) { row.classList.add('is-door'); row.addEventListener('click', () => { if (M && M.followable && M.followable(q.key) && lead !== q.key) M.follow(q.key); say('ui_tick'); if (away) go(R(o.region)); else fill(); }); }
      thing('errand:' + q.key, o ? o.X : 0, o ? o.Z : 0, { el: mk, row });
    }
    for (const o of aims) if (o.mk && !act.some((q) => q.key === o.key)) thing('mark:' + o.key, o.X, o.Z, { el: o.mk });
    /* the map opened from the travel of a rest: every place one may go to is lit, on the island too, and going in at it is the going (game/rest.js) */
    const roads = travelling(); if (roads && l.k !== 'world') for (const g of roads) for (const q of g.points) { const r = G.rest.marks(g.region).find((m) => m.id === q.id); if (!r) continue; const [ox, oz] = origin(g.region), x = r.x + ox, z = r.z + oz; if (!inView(g.region, x, z)) continue;
      const mk = signOf(x, z, r.kind, r.name); mk.classList.add('is-road'); if (l.k === 'isle') mk.classList.add('is-small'); mk.dataset.rest = r.id; thing('to:' + r.id, x, z, { el: mk, slip: () => ({ title: r.name, text: 'Travel there' + (q.note ? ': ' + q.note : '') + '.', notes: [nameOf(R(g.region))] }), take: () => { G.Panels.close(); G.rest.travelTo(r.id); } }); }
    /* what each region adds: a wayshrine or a bed you have found, and your horse */
    if (l.k === 'region' || l.k === 'town') { const id = regionFor(l), [ox, oz] = origin(id), put = (o, make) => { if (!inView(id, o.x + ox, o.z + oz)) return null; const mk = make(o.x + ox, o.z + oz); thing('mark:' + o.name, o.x + ox, o.z + oz, { el: mk }); return mk; };
      if (!roads && l.k !== 'town') for (const r of G.rest ? G.rest.marks(id) : []) { const mk = put(r, (x, z) => signOf(x, z, r.kind, r.name)); if (mk) mk.dataset.rest = r.id; }
      { const o = G.ride && G.ride.onMap(id); if (o) put(o, (x, z) => signOf(x, z, 'horse', o.name)); }
      if (l.k === 'region' && !roads) for (const f of finds(id)) { const mk = add(h('div', 'pn-mark pn-find'), h('b'), h('span', null, f.name)); mk.firstChild.innerHTML = foundSvg(f.kind); mk.dataset.find = f.id; pin(mk, f.x + ox, f.z + oz); marks.prepend(mk); /* (under everything else there is) */ kindsFound.add(f.kind); }
      if (l.k === 'region') spots(id, (q, ox, oz) => !Object.keys(TOWNS).some((t) => TOWNS[t].region === id && within(T(t), q.x + ox, q.z + oz))); }
    /* and at sea your ship, and the wind that blows */
    else if (G.seachart.on) { const C = G.crossing, s = C && C.on ? C.sail : null, left = s ? (G.player.deck === s.ship.deck ? null : C.at()) : S.w.sea && S.w.sea.slice(2, 4); if (left) { const n = (G.oneTag && G.oneTag.shipName()) || 'Your ship', mk = signOf(left[0], left[1], 'ship', n); thing('mark:ship', left[0], left[1], { el: mk }); }
      if (s && l.k === 'world') { const [wx, wz] = s.wind(), mk = add(h('div', 'pn-wind'), h('b')); mk.innerHTML = SIGN.wind; mk.firstChild.style.transform = 'rotate(' + Math.atan2(wx, -wz).toFixed(3) + 'rad)'; pin(mk, CHART.x + (CHART.rose[0] - 0.5) * CHART.span, CHART.z + (CHART.rose[1] - 0.5) * CHART.span); } }
    if (aimed) { const reg = regionOf(aimed.zone), rm = aimed.zone === reg ? null : roomOf(reg, aimed.zone), [ox, oz] = origin(reg), x = (rm ? rm[0] : aimed.x) + ox, z = (rm ? rm[1] : aimed.z) + oz; if (inView(reg, x, z)) starOf(x, z, aimed.name, ' is-hot pn-jaim'); }
    where.textContent = whereabouts(); legend(); words(); glow(); lay(); if (was) { const t = things.find((q) => q.key === was); if (t && !trip) point(t); }
  }
  const kindsFound = new Set(), kinds = new Map(); let early = false;   /* `early`: this town was filled in before its streets stood */
  const travelling = () => (G.rest && G.rest.on && G.rest.page === 'travel' && G.rest.ways ? G.rest.ways() : null);
  /* a region's rows of that list */
  const aimsOn = (id) => (G.questmarks ? G.questmarks.marksOn(id) : []);
  function whereabouts() {
    const p = G.player; if (!p || !p.pos) return ''; const id = here(), m = mapOf(id), room = roomNow(), abroad = m.abroad || 'in ' + nameOf(R(id)); if (atSea()) return G.seachart.where() || 'You are ' + abroad + '.';
    if (room) return 'You are ' + room[2][0].toLowerCase() + room[2].slice(1) + '.'; if (EXTRA[id] && EXTRA[id].where) return EXTRA[id].where(p);
    let best = null, bd = 1e9; for (const k of m.marks) { if (!k.at) continue; const d = Math.hypot(p.pos.x - k.x, p.pos.z - k.z) / (k.near || 60); if (d < bd) { bd = d; best = k.at; } }
    return bd <= 1 ? 'You stand ' + best + '.' : 'You are abroad ' + abroad + '.';
  }
  function legend() {
    clear(keyEl); const sea = [['you', 'You, and the way you head'], ...(G.seachart.on ? [['ship', (G.oneTag && G.oneTag.shipName() ? 'The ' + G.oneTag.shipName().replace(/^the /i, '') : 'Your ship') + ', where you left her'], ['wind', 'The way the wind blows'], ['road', 'A way under sail'], ['told', 'Somebody has spoken of something here'], ['done', 'Nothing left to do here']] : [['story', 'The main quest'], ['mark', 'An errand']])], def = REGIONS[regionFor(at)];
    const land = def && [['you', 'You'], ['story', 'The main quest'], ['mark', 'An errand'], ['road', 'A road'], ['wood', 'Woodland'], ['water', 'Water'], ...(def.fields && def.fields.length ? [['crop', 'Tilled ground']] : []), ...(def.close ? [['deep', 'Deep wood']] : []), ['shrine', 'A wayshrine you have lit'], ['bed', 'A bed you have slept in'], ...(S.c.horse ? [['horse', 'Your horse']] : [])];
    if (at.k === 'town' && kinds.size) { for (const [c, text] of land.slice(0, 3)) { const i = h('i', 'pn-k-' + c, c === 'mark' ? '✦' : ''); if (c === 'story') i.innerHTML = STORY; add(keyEl, i, h('span', null, text)); } for (const [k, q] of kinds) { const i = h('i', 'at-k-sign'); i.innerHTML = townSign({ ...q, open: true }); add(keyEl, i, h('span', null, TOWN_SIGNS[k] || '')); } return; }
    for (const [c, text] of def ? land : sea) { const i = h('i', 'pn-k-' + c, c === 'mark' ? '✦' : c === 'done' ? '✓' : ''); if (c === 'story') i.innerHTML = STORY; if (SIGN[c]) i.innerHTML = SIGN[c]; add(keyEl, i, h('span', null, text)); }
    for (const k in KINDS) if (kindsFound.has(k)) { const i = h('i', 'pn-k-find'); i.innerHTML = foundSvg(k); add(keyEl, i, h('span', null, KINDS[k])); }
  }
  function words() { how.textContent = travelling() ? (Input.pad ? 'Up and down choose where to travel · A goes · X looks further out' : finger ? 'Tap a wayshrine or a bed to read of it, and again to travel there' : 'Click a wayshrine or a bed to travel there · right click looks further out') : Input.pad ? (at.k === 'town' ? 'Up and down point · X goes out · triggers look closer' : 'Up and down point · A goes in · X goes out · triggers look closer') : finger ? (at.k === 'town' ? 'Tap a sign to read of it · pinch looks closer, or goes out' : 'Tap a place to read of it, and again to go in · pinch goes out') : at.k === 'town' ? 'Wheel looks closer · right click goes out · drag moves the map' : 'Click or wheel goes in · right click goes out · ↑ ↓ and Enter do the same'; }

  /* ---- the keys and the pad */
  /* looked nearer at by a key or a trigger: at what is lit, or else at the middle */
  const litAt = () => { if (!lit || !lit.x) return [0.5, 0.5]; const u = (lit.x - cam.x) / cam.span + 0.5, v = (lit.z - cam.z) / cam.span + 0.5; return u < 0 || v < 0 || u > 1 || v > 1 ? [0.5, 0.5] : [u, v]; };
  const thingAt = () => things.indexOf(lit);
  function pointNext(d) { if (!things.length || trip) return; const n = things.length, i = thingAt(), t = things[((i < 0 ? (d > 0 ? -1 : 0) : i) + d + n) % n]; say('ui_tick'); if (cam.span < square(at).span * 0.99 && t.x) cam = hold({ span: cam.span, x: t.x, z: t.z }); lay(); point(t); t.held = true; if (t.row) t.row.scrollIntoView({ block: 'nearest' }); }
  function key(e) {
    if (isEnter(e)) { if (!e.repeat && !trip) { if (lit && lit.take) lit.take(); else if (lit && lit.go) go(lit.l); else pointNext(1); } return true; }
    if (e.code === 'Backspace') { if (!e.repeat && !trip) out(); return true; }
    if (e.code === 'Equal' || e.code === 'NumpadAdd') { if (!trip) nearer(1.25, ...litAt()); return true; } if (e.code === 'Minus' || e.code === 'NumpadSubtract') { if (!trip && !nearer(0.8) && !e.repeat) out(); return true; }
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { pointNext(e.code === 'ArrowDown' ? 1 : -1); return true; } return false;
  }
  function pad(dt) {
    if (!Input.pad || trip) return; if (Input.navUse) { out(); return; } const z = (Input._btn[7] ? 1 : 0) - (Input._btn[6] ? 1 : 0), [x, y] = Input.padLook; if (z) nearer(Math.exp(z * dt * 1.6), ...(z > 0 ? litAt() : [0.5, 0.5])); if (x || y) { const c = hold({ span: cam.span, x: cam.x + x * dt * cam.span * 0.9, z: cam.z + y * dt * cam.span * 0.9 }); if (c.x !== cam.x || c.z !== cam.z) { cam = c; still = 0; lay(); if (lit) point(null); } }
  }

  /* ---- a frame: the page's own, while it lies open, whatever the game under it does */
  let last = 0, running = false;
  function frame(t) {
    if (shut || el.hidden || !el.isConnected || !G.Panels.current) { running = false; return; } requestAnimationFrame(frame); const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t; size(); const moving = !!trip; step(dt); if (moving || [...sheets.values()].some((s) => s.came && t - s.came < 400)) lay(); work(); raise(dt);
  }
  /* the region of a town that is looked at is built, a few milliseconds a frame, so that its streets can be drawn (its land stands in until then) */
  function raise(dt) { const l = trip ? trip.to : at, C = G.crossing; if (l.k === 'town' && early && drawable(l.id)) fill(); /* (its doors are known only now, whoever built it) */ if (l.k !== 'town' || drawable(l.id) || !C || C.on || !canRaise(TOWNS[l.id].region)) return; C.ahead(TOWNS[l.id].region, 1e9, dt, 10); }
  const size = () => { const w = map.clientWidth, d = Math.min(3, window.devicePixelRatio || 1); if (w !== side || d !== dpr) { side = w; dpr = d; if (w) lay(); } };
  shapes();
  return {
    /* the book opened at the map: where you are, at the level that is of use there; or at what the journal points to; or at the chart */
    open(aim, chart) { shut = false; aimed = aim; broken.clear(); jobs.clear(); doing = null; if (towns()) shapes(); const ask = asked(), l = ask || (aim ? R(regionOf(aim.zone)) : chart && G.seachart.on ? W : travelling() && !atSea() ? R(here()) : level()); go(l, { now: true, quiet: true }); if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } },
    draw() { if (!shut) fill(); }, tick(dt) { size(); pad(dt); lay(); }, key, words, close() { shut = true; point(null); },
    /* for a check, and for whoever opens it at one place */
    get at() { return at.k + ':' + at.id; }, spot(key) { const t = things.find((q) => q.key === key); return t && [t.x, t.z]; }, get page() { return regionFor(at) || (at.k === 'world' ? 'sea' : null); }, get cam() { return { ...cam }; }, get busy() { return !!trip || !!next(); }, get lit() { return lit && lit.key; }, get things() { return things.map((t) => t.key); }, get sheets() { return [...sheets.values()].map((s) => ({ key: keyOf(s.l), up: s.up, cvs: s.cvs.map((c) => ({ f: c.f, w: c.w, whole: !!c.whole, key: c.key })) })); },
    to(k, id, now) { return go(k === 'world' ? W : k === 'isle' ? I : { k, id }, { now }); }, out,
  };
}
G.atlas = { make, SHAPES };
/* the book opened at a town's sheet */
G.openTown = (id) => { G.townAsked = id; G.Panels.open('map'); };
