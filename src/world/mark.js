// The Mark: the first region of the island in the north, a strait between black cliffs, its city and the gate of stone (backlog stage 8, piece 0 of docs/regions/the-mark.md; Session 4008).
/* ONLY A LINK OPENS IT. It is on no list of the game's (`BYLINK`, world/regions.js): no ship goes there, no map or journal names it, nothing of it is made in spare time.
   Every number is in `world/mark-plan.js`; the pieces that will build on it, and the rule they keep, are at the head of `world/mark-parts.js` and on one page,
   docs/regions/the-mark-pieces.md. NO PIECE EDITS THIS FILE: what a piece gives the region is a field of its own row, and is gathered here from `PARTS`.
   What the day it is let into the game asks for: its row in `REGIONS`, its square in the sea's chart (`GATES`, world/seachart.js: it lies about `ORIGIN`, and Caer Slíge's place on the
   chart, `HARBOURS.slige`, is in it at (960, 420), the strait's mouth), the far shape of the city there (`THINGS`) taken down while the region is the one loaded, and a berth
   (`BERTHS`, world/gangway.js) at the harbour's quay */
import { G } from '../game/ctx.js';
import { rng, smooth, clamp, fbm } from '../core/util.js';
import * as Land from './land.js';
import * as P from './mark-plan.js';
import { DAY } from '../render/sky.js';
import { mapMark, mapOf } from './mapmarks.js';

export const PARTS = [];
export const part = (p) => { if (!PARTS.includes(p)) PARTS.push(p); return p; };
const all = (k) => PARTS.flatMap((p) => { const v = p[k]; return (typeof v === 'function' ? v() : v) || []; });
const live = (k) => PARTS.filter((p) => p[k]);

/* ---------------- the height ---------------- the plan's, and a piece's `land` laid over it last */
let LAID = [], WET = [];
function raw(x, z) {
  let h = P.raw(x, z);
  for (let i = 0; i < LAID.length; i++) { const l = LAID[i], b = l.box; if (x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3]) h = l.y(x, z, h); }
  return h;
}
/* once, when the pieces have come (mark-parts.js), before the land is baked */
export function settle() { LAID = all('land'); WET = live('water').map((p) => p.water); MARK.holes = all('holes'); MARK.names = [...NAMES, ...all('names')]; MARK.packs = all('packs'); MARK.early = all('early'); MARK.rooms = all('rooms'); CLEAR = all('clear'); nearClear(); }
const water = (x, z, y) => { let h = -1e9; for (let i = 0; i < WET.length; i++) h = Math.max(h, WET[i](x, z, y)); return h; };

/* ---------------- what grows ---------------- */
let CLEAR = [];
/* asked of every tree there might be: only the clearings near a place are looked at, by squares of `CS` metres, each with those that come within `REACH` of it (Session 4049) */
const CS = 64, REACH = 4, NONE = []; let NEAR = null;
const nearClear = () => { NEAR = new Map(); for (const c of CLEAR) { const [a, b, d, e] = c.box || [c.x - c.r, c.x + c.r, c.z - c.r, c.z + c.r]; for (let j = Math.floor((d - REACH) / CS); j <= Math.floor((e + REACH) / CS); j++) for (let i = Math.floor((a - REACH) / CS); i <= Math.floor((b + REACH) / CS); i++) { const k = j * 4096 + i, l = NEAR.get(k); if (l) l.push(c); else NEAR.set(k, [c]); } } };
const inClear = (x, z, wide) => (NEAR.get(Math.floor(z / CS) * 4096 + Math.floor(x / CS)) || NONE).some((c) => (c.box ? x > c.box[0] - wide && x < c.box[1] + wide && z > c.box[2] - wide && z < c.box[3] + wide : Math.hypot(x - c.x, z - c.z) < c.r + wide));
const forest = (x, z) => { const f = P.forest(x, z); return f > 0 && inClear(x, z, 4) ? 0 : f; };
/* metres to where people live */
const townD = (x, z) => Math.min(P.cityD(x, z), Math.hypot(x - P.PORT.x, z - P.PORT.z) - 100);

/* ---------------- the ground's paint ---------------- red is bare earth and road, green is paving and stony ground (no grass) */
const pts = (a) => a.map(([x, z]) => ({ x, z }));
function* paint(g, { X, Z, stroke, disc, cut }) {
  const fill = (Q, col, blur = 0) => { const xs = Q.map((p) => X(p[0])), zs = Q.map((p) => Z(p[1])); cut(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), blur * 4 + 4, () => { g.filter = blur ? `blur(${blur}px)` : 'none'; g.fillStyle = col; g.beginPath(); Q.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); g.fill(); g.filter = 'none'; }); };
  const C = P.CITY, box = (s0, s1, w0, w1) => [P.on(s0, w0), P.on(s1, w0), P.on(s1, w1), P.on(s0, w1)];
  for (const k in P.LINES) { stroke(P.LINES[k], 7, '#600000', 2); stroke(P.LINES[k], 3.4, '#900000', 0.8); yield; }
  fill(box(C.s0 - 4, C.s1 + 4, P.front(0) - 2, -424), '#00b800'); fill(box(P.LOCH.s1 - 14, P.GATE.s + 4, 70, -70), '#009000', 5); yield;
  disc(P.MINE.x, P.MINE.z, 26, '#700000', 5); disc(P.PORT.x, P.PORT.z, 80, '#600000', 12); disc(...P.on(P.PLAN.landing.s, 118), 22, '#700000', 4);
  const T = { g, X, Z, stroke, disc, cut, fill, pts, earth: (Q) => fill(Q, '#600000'), grass: (Q) => fill(Q, '#000000'),
    bare: (list, col = '#00c800') => { for (const s of list) { if (s.box) fill([[s.box[0], s.box[2]], [s.box[1], s.box[2]], [s.box[1], s.box[3]], [s.box[0], s.box[3]]], col); else if (s.poly) fill(s.poly, col); else stroke(pts(s.pts), s.wide, col, 0); } } };
  for (const p of live('paint')) { g.save(); const w = p.paint(T); if (w && w.next) yield* w; g.restore(); yield; }
}

/* ---------------- what is built ----------------
   the pieces in order, each in a group of its own; what one returns is what the game must know of it (the head of mark-parts.js). `finish` is the list's: the grey stand-ins and
   the rest. A step at a time, so that it can be made while another region is played in (world/regions.js, `raiseAhead`) */
let finish = null; export const setFinish = (f) => { finish = f; };
function* build(g, zone) {
  const made = {}, out = { made };
  for (const p of PARTS.slice().sort((a, b) => a.order - b.order)) if (p.build) { const q = new THREE.Group(), n = zone.floors.length; q.name = 'mark:' + p.id; g.add(q); let w = p.build(q, zone); if (w && w.next) w = yield* w; made[p.id] = w || {}; made[p.id].group = q; made[p.id].floors = zone.floors.slice(n); yield q; }
  if (finish) { const w = finish(g, zone, made); let r; while (!(r = w.next()).done) yield r.value; Object.assign(out, r.value); }
  for (const k of ['chests', 'spots', 'herbs', 'smokes', 'fires', 'lamps']) out[k] = [...(out[k] || []), ...Object.values(made).flatMap((m) => m[k] || [])];
  return out;
}

/* ---------------- its animals ---------------- gathered from the pieces' `life`, as the Coast's are (world/coast.js); of its own only gulls, and hares on the moor */
const moor = (x, z) => { const h = Land.heightAt(x, z); return h > 8 && h < 150 && Land.slopeAt(x, z) < 0.42 && townD(x, z) > 30 && P.waterD(x, z) > 20 && Land.forestAt(x, z) < 0.3 && Land.maskAt(x, z, 0) < 0.3; };
let LIFE = null;
function life() {
  if (LIFE) return LIFE; const a = P.on(200, 0), b = P.on(960, 40);
  LIFE = { seeds: { hares: 'marklife:hares', fish: 'marklife:fish', birds: 'marklife:birds', hare: 'marklife:hare:' }, hares: 10, warrens: [], area: [-300, 800, 330, 760], open: moor, roads: () => Object.values(P.LINES), ground: true,
    flocks: [{ x: a[0], z: a[1], y: 44, r: 90, n: 10, kind: 1 }, { x: b[0], z: b[1], y: 50, r: 110, n: 7, kind: 1 }, { x: 560, z: 780, y: 22, r: 60, n: 8, kind: 1 }, { x: 240, z: -300, y: 60, r: 80, n: 2, kind: 2 }],
    fish: { n: 30, min: 2, line: () => Array.from({ length: 24 }, (_, i) => { const [x, z] = P.on(20 + i * 56, 0); return { x, z }; }), span: (R) => [0, R.length - 2], half: () => 60, level: () => 0, dist: (x, z) => Math.max(0, P.waterD(x, z)) },
    water: { dir: () => [1, 0] }, where: (x, z) => (P.inland(x, z) < 40 || P.waterD(x, z) < 30 ? 'shore' : townD(x, z) < 20 ? null : 'plain'), calls: {} };
  for (const p of live('life')) { const t = p.life(); for (const k in t) LIFE[k] = Array.isArray(t[k]) ? [...(LIFE[k] || []), ...t[k]] : k === 'calls' ? { ...LIFE.calls, ...t.calls } : t[k]; }
  return LIFE;
}

/* ---------------- its light ---------------- a low white sun, blue shade, a sky pale at the foot and never warm */
const OWN = {
  0.03: { zen: [0.05, 0.13, 0.34], hor: [0.62, 0.5, 0.48], away: [0.22, 0.32, 0.5], sun: [1, 0.66, 0.42], sunI: 2.4, amb: [0.38, 0.5, 0.8], cl: [0.9, 0.72, 0.66], cd: [0.18, 0.2, 0.28] },
  0.2: { zen: [0.07, 0.18, 0.42], hor: [0.62, 0.7, 0.8], away: [0.36, 0.48, 0.66], sun: [1, 0.86, 0.7], sunI: 3.1, amb: [0.42, 0.56, 0.86], cl: [0.98, 0.98, 1.0], cd: [0.3, 0.35, 0.45] },
  0.55: { zen: [0.08, 0.21, 0.48], hor: [0.58, 0.7, 0.84], away: [0.42, 0.55, 0.72], sun: [1, 0.94, 0.86], sunI: 3.3, amb: [0.46, 0.6, 0.9] },
  1: { zen: [0.08, 0.21, 0.5], hor: [0.58, 0.7, 0.84], sun: [1, 0.96, 0.9], sunI: 3.3, amb: [0.46, 0.6, 0.9] },
};
const near = (d, reach) => clamp(1 - d / reach, 0, 1);

export const MARK = {
  id: 'mark', name: 'The Mark', late: true, paved: true /* no grass where its paving lies (world/laid.js) */, origin: P.ORIGIN, ways: [],
  raw, begin: P.begin, *tables() { yield* P.begin(); }, river: null, roads: P.LINES, fields: [], places: { arrive: (([x, z]) => ({ x, z }))(P.on(P.CITY.street, -130)) }, forest, holes: [], high: 100,
  cold: { air: 1, wind: 0.6, sea: true },   /* it wears you down everywhere, and the sea kills (his C, 28 Dec 2026; game/coldland.js) */
  frost: 1,   /* snow down to the shore, dark rock and black sand (render/terrain.js) */
  fair: { keys: DAY.map((k) => ({ ...k, ...OWN[k.e] })), fog: 0.62, bank: 0.5, sat: -0.1 },
  tier: () => 4, names: null, get foes() { return all('foes'); }, packs: [], early: [], rooms: [], life,
  music(x, z) { const h = G.sky ? G.sky.hour : 12; for (const p of live('music')) { const m = p.music(x, z, h); if (m) return m; } return 'wood-open'; },   /* (a stand-in: piece 17 writes its own) */
  heard: (x, z) => { const [s, w] = P.off(x, z), C = P.CITY; return { river: w < P.front(1) && w > C.keep.w ? near(Math.abs(s - C.river), 34) * 0.8 : 0, falls: near(Math.hypot(s - C.river, w + 88), 70) ** 2 }; },
  paint, water, build,
  flora: { cold: true, town: (x, z) => Math.max(0, townD(x, z)), scree: () => 0, autumn: () => 0, pines: () => true, swept: (x, z) => townD(x, z) < 8 || Land.slopeAt(x, z) > 0.95 || P.waterD(x, z) < 6 || P.roadD(x, z) < 6 || inClear(x, z, 3) },
};

/* the names on screen and the map's own marks: the canon's where it has one, the rest drafts. A piece adds its own (`names` in its row; `mapMark('mark', …)` in its module) */
const at = (q, r, name) => { const [x, z] = q.x === undefined ? P.on(q.s, q.w) : [q.x, q.z]; return [Math.round(x), Math.round(z), r, name]; };
const NAMES = [at(P.PLAN.keep, 70, 'The Captains’ Keep'), at({ s: 325, w: -210 }, 240, 'Caer Slíge'), at(P.PORT, 120, 'Port Blackhand'), at({ s: P.GATE.s - 40, w: 0 }, 120, 'The Gate of Stone'), at(P.PLAN.loch, 320, 'The Loch'), at({ ...P.MINE }, 70, 'The Iron Mine')];
MARK.names = NAMES;
Object.assign(mapOf('mark'), { sub: 'Caer Slíge over the strait, and the gate at the loch’s head', abroad: 'in the Mark' });
{ const put = (name, q, kind, o) => { const [x, z] = at(q, 0, ''); mapMark('mark', name, x, z, kind, o); };
  put('Caer Slíge', { s: 200, w: -230 }, 'town', { side: 'n', at: 'in Caer Slíge', near: 260 }); put('Port Blackhand', P.PORT, 'town', { side: 'e', at: 'in Port Blackhand', near: 120 });
  put('The Gate of Stone', { s: P.GATE.s, w: 0 }, 'gate', { side: 'n', at: 'before the Gate of Stone', near: 130 }); put('The strait', { s: 20, w: 0 }, 'water', { small: true }); put('The loch', P.PLAN.loch, 'water');
  put('The mine', P.MINE, 'cave', { side: 's', small: true, at: 'at the mine', near: 60 }); put('The black sands', { x: 180, z: 850 }, 'land', { small: true }); put('The pass north', { x: -330, z: -990 }, 'way', { yaw: 0, side: 'e', small: true, at: 'at the pass', near: 90 }); }
