// The Gilded Coast: the fourth region, east of Ironhaven: its land, and what holds its pieces together (backlog 6.1, piece 0 of docs/regions/gilded-coast.md; Session 3697).
/* The drawing he said yes to (his A on each of its three questions, 27 Dec 2026) as a landform: the High Down in the west,
   the great scarp and the falls, the plain under it, the capital on both banks of the river's mouth, the harbour town of
   Portclare, the cliffs. Every number is in `world/coast-plan.js`; the pieces that build on it, and the rule they keep,
   are at the head of `world/coast-parts.js` and on one page, docs/regions/gilded-coast-pieces.md.
   NO PIECE EDITS THIS FILE. What a piece gives the region (enemies, animals, its ground's paint, names, music, rooms, a
   shrine) is a field of its own row, and is gathered here from `PARTS`.
   This file and the plan are in the start, since the map, travel and Ironhaven's horizon ask for them; the pieces come
   after it (world/far.js), and nothing in the start may import one.
   The road in is shut on both sides until Ironhaven's story opens it (his A on #3205) */
import { G } from '../game/ctx.js';
import { rng, lerp, smooth, spline, fbm, clamp } from '../core/util.js';
import * as Land from './land.js';
import * as P from './coast-plan.js';
import { IRONHAVEN } from './ironhaven.js';
import { mapMark, mapOf } from './mapmarks.js';

export const PARTS = [];
export const part = (p) => { if (!PARTS.includes(p)) PARTS.push(p); return p; };
const all = (k) => PARTS.flatMap((p) => { const v = p[k]; return (typeof v === 'function' ? v() : v) || []; });
const live = (k) => PARTS.filter((p) => p[k]);

/* ---------------- worked out beside the game ----------------
   For a start that is made here (main.js; Session 3771) the plan's own height at every corner of the land, its woods at every square of
   the mask and its two grids are asked of three threads (world/coastworker.js) while the pieces' files are on the way: a second's
   work, and it needs the plan alone. They are kept by where they were asked, so whoever asks there is told, and anywhere else, or
   where a thread has not answered, it is worked out as it always was: the same code, and the same number to the bit. Let go when the
   region is up. `aside` resolves when they are in, or as soon as it is known that they will not be */
const N = Land.N, WN = Land.MASKB_N, OWN = [null, null], SPLIT = N >> 1; let WOOD = null;
const own = (x, z) => { const i = (x + Land.HALF) / 2, j = (z + Land.HALF) / 2, A = OWN[j < SPLIT ? 0 : 1]; return A && i >= 0 && j >= 0 && i < N && j < N && Number.isInteger(i) && Number.isInteger(j) ? A[(j < SPLIT ? j : j - SPLIT) * N + i] : P.own(x, z); };
const wood = (x, z) => { const i = (x + Land.HALF) / 4 - 0.5, j = (z + Land.HALF) / 4 - 0.5; return WOOD && i >= 0 && j >= 0 && i < WN && j < WN && Number.isInteger(i) && Number.isInteger(j) ? WOOD[j * WN + i] : P.forest(x, z); };
/* (a thread fetches the plan's file for itself, and for ten minutes after a new build that may be another copy than this page's: some hundreds of its numbers are asked again here, and all must agree) */
const right = (what, a, A) => { for (let k = 0; k < A.length; k += 1999) { const i = k % (what === 'own' ? N : WN), j = a + Math.floor(k / (what === 'own' ? N : WN)); if (A[k] !== (what === 'own' ? P.own(i * 2 - Land.HALF, j * 2 - Land.HALF) : P.forest((i + 0.5) * 4 - Land.HALF, (j + 0.5) * 4 - Land.HALF))) return false; } return true; };
export const aside = () => Promise.all([['own', 0, SPLIT], ['own', SPLIT, N], ['wood', 0, WN]].map(([what, a, b]) => new Promise((done) => {
  let w; const over = () => { clearTimeout(late); if (w) w.terminate(); done(); }, late = setTimeout(over, 4000);
  try { w = new Worker(new URL(`./coastworker.js?${what},${a},${b},${what === 'own' ? N : WN}`, import.meta.url), { type: 'module' }); w.onmessage = ({ data: d }) => { if (!right(what, a, d.A)) console.warn('coast', what, a, 'not taken'); else if (what === 'own') OWN[a ? 1 : 0] = d.A; else { WOOD = d.A; P.take(d.grids); } over(); }; w.onerror = over; } catch (e) { over(); }
})));

/* ---------------- the height ----------------
   In the strip the two regions share, and 40 m on, it is Ironhaven's own land asked at the same place; by 200 m in it is
   the down. South of Ironhaven's square there is nothing to agree with. A piece's `land` is laid over it last */
function raw(x, z) {
  /* (in the far north its mountains come down slowly, and beyond this square their end draws back west in spurs) */
  let j = z > -690 ? smooth(-760, -964, x) : 0;
  if (z <= -690) { const n = smooth(-690, -940, z), off = z < -1040 ? (-1040 - z) * 0.6 - fbm(z * 0.0016, 2.7, 3, 941) * 420 * smooth(-1040, -1500, z) : 0; j = smooth(lerp(-760, -430, n) - off, -964 - off, x); }
  j *= smooth(1000, 860, z);
  if (j >= 1) return IRONHAVEN.raw(x + P.IRON[0], z + P.IRON[1], true);
  let h = own(x, z); if (j > 0) h = lerp(h, IRONHAVEN.raw(x + P.IRON[0], z + P.IRON[1], true), j);
  const near = x > -T1 && x < T1 && z > -T1 && z < T1 ? TILES[(Math.floor(z / TILE) + TN) * 2 * TN + Math.floor(x / TILE) + TN] : LAID;
  for (let i = 0; i < near.length; i++) { const l = near[i], b = l.box; if (x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3]) h = l.y(x, z, h); }
  return h;
}
let LAID = [], TILES = [], WET = [];   /* and the pieces that have water of their own (Session 3727) */
/* once, when the pieces have come (coast-parts.js), before the land is baked */
const TILE = 64, TN = 20, T1 = TILE * TN;   /* the pieces' ground by squares: a place asks only those whose box may hold it, in the same order (Session 3771) */
export function settle() { LAID = all('land'); TILES = Array.from({ length: 4 * TN * TN }, (_, k) => { const x = (k % (2 * TN) - TN) * TILE, z = (Math.floor(k / (2 * TN)) - TN) * TILE; return LAID.filter(({ box: b }) => b[0] <= x + TILE && b[1] >= x && b[2] <= z + TILE && b[3] >= z); }); WET = PARTS.filter((p) => p.water).map((p) => p.water); COAST.holes = all('holes'); COAST.names = [...NAMES, ...all('names')]; COAST.packs = all('packs'); COAST.early = all('early'); }

/* ---------------- what grows ---------------- */
const clearIn = (x, z, c, wide) => (c.box ? x > c.box[0] - wide && x < c.box[1] + wide && z > c.box[2] - wide && z < c.box[3] + wide : c.poly ? P.polyD(x, z, c.poly, wide + 0.01) < wide : Math.hypot(x - c.x, z - c.z) < c.r + wide);
/* the clearings by squares, as the ground is: those that may lie within 4 m of a place in one (Session 3771) */
const CLEAR = new Map(); let cleared = false;
function clears(x, z) {
  if (!cleared) { cleared = true; for (const c of all('clear')) { const X = c.poly && c.poly.map((p) => p[0]), Z = c.poly && c.poly.map((p) => p[1]), b = c.box || (X ? [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)] : [c.x - c.r, c.x + c.r, c.z - c.r, c.z + c.r]); for (let j = Math.floor((b[2] - 4.01) / TILE); j <= Math.floor((b[3] + 4.01) / TILE); j++) for (let i = Math.floor((b[0] - 4.01) / TILE); i <= Math.floor((b[1] + 4.01) / TILE); i++) { const k = (j + 512) * 1024 + i + 512; const L = CLEAR.get(k); if (L) L.push(c); else CLEAR.set(k, [c]); } } }
  return CLEAR.get((Math.floor(z / TILE) + 512) * 1024 + Math.floor(x / TILE) + 512) || NONE;
}
const NONE = [], inClear = (x, z, wide) => { const L = clears(x, z); for (let i = 0; i < L.length; i++) if (clearIn(x, z, L[i], wide)) return true; return false; };
function forest(x, z) { const f = wood(x, z); return f > 0 && inClear(x, z, 4) ? 0 : f; }
const townD = (x, z) => Math.min(P.polyD(x, z, P.NORTH), P.polyD(x, z, P.SOUTH), P.polyD(x, z, P.PORT));

/* ---------------- the ground's paint ----------------
   red is bare earth and road, green is paving and stony ground (no grass), blue is a crop */
const pts = (a) => a.map(([x, z]) => ({ x, z }));
function paint(g, { X, Z, stroke, disc, cut }) {
  const line = (Q) => { g.beginPath(); Q.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); };
  const fill = (Q, col, blur = 1.2) => { const xs = Q.map((p) => X(p[0])), zs = Q.map((p) => Z(p[1])); cut(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), blur * 4 + 4, () => { g.filter = blur ? `blur(${blur}px)` : 'none'; g.fillStyle = col; line(Q); g.fill(); g.filter = 'none'; }); };
  /* a field's edge wanders and its corners are round, as a plough leaves them */
  const soft = (F) => { const Q = [], cx = F.reduce((s, p) => s + p[0], 0) / F.length, cz = F.reduce((s, p) => s + p[1], 0) / F.length; for (let i = 0; i < F.length; i++) { const a = F[i], b = F[(i + 1) % F.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6); for (let j = 0; j < n; j++) { const t = j / n, c = Math.min(t, 1 - t) * n * 6, x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t), l = Math.hypot(cx - x, cz - z), w = 9 * Math.max(0, 1 - c / 22) ** 2 + fbm(x * 0.05, z * 0.05, 3, 71) * 11; Q.push([x + (cx - x) / l * w, z + (cz - z) / l * w]); } } return Q; };
  /* the Coast's own grass, for all of it under the cliff: a crop's gold laid thin over the green, so that a meadow is
     sunlit and dry and not a wood's; paler where hay stands, and green again in the damp hollows (Session 3724) */
  fill([[-575, -1016], [1016, -1016], [1016, 1016], [-575, 1016]], '#000040', 0);
  { const R = rng('coast:meadows'); for (let i = 0; i < 150; i++) { const x = i < 120 ? R.range(-560, 640) : R.range(-520, -300), z = R.range(-880, 860), r = R.range(16, 52), k = R.range(0.45, 0.9), a = R() * 3.14, hay = R() < 0.62, Q = Array.from({ length: 14 }, (_, j) => { const t = j / 14 * 6.2832, q = r * R.range(0.8, 1.15), u = Math.cos(t) * q, v = Math.sin(t) * q * k; return [x + u * Math.cos(a) - v * Math.sin(a), z + u * Math.sin(a) + v * Math.cos(a)]; }); fill(Q, hay ? '#000078' : '#000018', hay ? 3 : 7); } }
  /* (the plain draws its own fields: Session 3724) */
  if (!live('paint').some((p) => p.id === 'plain')) for (const F of P.FIELDS) fill(soft(F), '#0000ff'); for (const V of P.VINES) fill(V, '#500000');
  /* the strand between the city and the harbour town */
  { g.save(); g.beginPath(); g.rect(X(420), Z(300), X(920) - X(420), Z(620) - Z(300)); P.PORT.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); g.clip('evenodd'); g.lineCap = 'butt'; stroke(pts(P.SHORE.filter((p) => p[1] > 285 && p[1] < 635).map(([x, z]) => [x - 20, z])), 100, '#a00000', 0); g.restore(); g.lineCap = 'round'; }
  for (const k in P.ROADS) { const big = k === 'royale' || k === 'plain'; stroke(ROADS[k], big ? 8 : 5, '#700000', 2); stroke(ROADS[k], big ? 5 : 2.6, '#900000', 0.8); }
  stroke(pts(P.ZIG), 8, '#700000', 1.5); stroke(pts(P.ZIG), 5, '#900000', 0.8);
  /* the city: all of it paved but the gardens and the hill, whose streets alone are */
  const stone = '#00b800', G0 = P.GARDENS;
  g.save(); g.beginPath(); g.rect(X(-10), Z(-474), X(480) - X(-10), Z(-240) - Z(-474)); g.rect(X(480), Z(-474), X(700) - X(480), Z(G0.z0) - Z(-474)); g.rect(X(480), Z(G0.z1), X(700) - X(480), 22); g.clip(); fill(P.NORTH, stone, 0); g.restore();
  g.save(); line(P.NORTH); g.clip(); g.beginPath(); g.rect(X(100), Z(-690), X(700) - X(100), Z(-474) - Z(-690)); g.clip(); for (const s of P.STREETS.hill) stroke(pts(s.pts), s.wide + 5, stone, 0); g.restore(); disc(P.MAGES.x, P.MAGES.z, 42, stone, 1);
  fill(P.SOUTH, stone, 0); fill(P.PORT, stone, 0);
  disc(P.QUARRY.x, P.QUARRY.z, 70, '#00b000', 5);
  /* and what each piece paints for itself */
  const T = { g, X, Z, stroke, disc, cut, fill, pts,
    bare: (list, col = '#00c800') => { g.save(); g.filter = 'none'; g.lineCap = 'butt'; g.lineJoin = 'round'; for (const s of list) { if (s.box) fill([[s.box[0], s.box[2]], [s.box[1], s.box[2]], [s.box[1], s.box[3]], [s.box[0], s.box[3]]], col, 0); else if (s.poly) fill(s.poly, col, 0); else stroke(pts(s.pts), s.wide, col, 0); } g.restore(); },
    crops: (Q) => fill(soft(Q), '#0000ff'), earth: (Q) => fill(Q, '#600000'),
    /* the grass brought back where the land's own paint had paved it: a square, a court or a street's end you make a garden of */
    grass: (Q) => { g.save(); g.globalCompositeOperation = 'source-over'; fill(Q, '#000000', 0); g.restore(); } };
  for (const p of live('paint')) { g.save(); p.paint(T); g.restore(); }
}
const ROADS = Object.fromEntries(Object.entries(P.ROADS).map(([k, v]) => [k, spline(v, 3)])); ROADS.scarp = spline(P.ZIG.map((p) => [p[0], p[1]]), 3);

/* ---------------- the water that is not at the sea's level ---------------- */
const U = P.UP, L = U.ledge, upD = (x, z) => P.seg(x, z, P.UPPER);
function rivers() {
  const line = spline([[U.from, P.UPPER[0][1] + 3], ...P.UPPER], 6).filter((p) => p.x < U.to).map((p) => ({ x: p.x, z: p.z, y: U.river, half: P.upHalf(p.x) + 1 })), pool = [];
  for (let x = -20; x <= 23; x += 2) pool.push({ x: L.x + x, z: L.z, y: L.y, half: x > 11 ? 9 - (x - 11) * 0.25 : 18 });
  return [{ line, half: U.half, speed: 1.5, shallow: 0x6a8478, deep: 0x16302c }, { line: pool, half: 24, speed: 0.8, shallow: 0x7d9a92, deep: 0x1c3a38 }];
}
/* the level where the upper river or the ledge's pool lies, or a piece's own water; the sea's (0) everywhere else */
function water(x, z, y) { let h = upper(x, z, y); for (let i = 0; i < WET.length; i++) h = Math.max(h, WET[i](x, z, y)); return h; }
function upper(x, z, y) {
  if (x > -500 || x < -800 || z < -110 || z > -20) return -1e9;
  if (x < U.to && upD(x, z) < P.upHalf(x) + 1.5) return y < 130 ? -1e9 : U.river;   /* (the room in the rock is under it) */
  return Math.hypot(x - L.x, (z - L.z) * 0.92) < L.r || (x > L.x && x < P.FALLS.edge && Math.abs(z - L.z) < 8) ? L.y : -1e9;
}

/* ---------------- what is built ----------------
   the pieces in order, each in a group of its own; what one returns is what the game must know of it (the head of
   coast-parts.js). `finish` is the list's: the grey stand-ins, the footing, the shrines, the rooms' doors */
let finish = null; export const setFinish = (f) => { finish = f; };
function build(g, zone) {
  const made = {}, out = { made };
  for (const p of PARTS.slice().sort((a, b) => a.order - b.order)) if (p.build) { const q = new THREE.Group(), n = zone.floors.length; q.name = 'coast:' + p.id; g.add(q); made[p.id] = p.build(q, zone) || {}; made[p.id].group = q; made[p.id].floors = zone.floors.slice(n); G.post.soon(q, G.camera, G.scene); }
  if (finish) Object.assign(out, finish(g, zone, made));
  OWN.fill(null); WOOD = null;
  for (const k of ['chests', 'spots', 'herbs', 'smokes', 'fires', 'lamps']) out[k] = [...(out[k] || []), ...Object.values(made).flatMap((m) => m[k] || [])];
  return out;
}

/* ---------------- its animals ----------------
   one table a region (render/life.js), so it is gathered: a piece's `life` hands over lists (`flocks`, `deer`, `herons`,
   `pigeons`, `stock`, `warrens`, `squirrels` …), which are laid end to end, and nothing else */
const meadow = (x, z) => { const h = Land.heightAt(x, z); return h > 6 && x > -420 && Land.slopeAt(x, z) < 0.42 && townD(x, z) > 20 && Land.forestAt(x, z) < 0.3 && Land.maskAt(x, z, 0) < 0.3 && Land.maskAt(x, z, 1) < 0.2; };
let LIFE = null;
function life() {
  if (LIFE) return LIFE;
  LIFE = { seeds: { hares: 'coastlife:hares', fish: 'coastlife:fish', birds: 'coastlife:birds', hare: 'coastlife:hare:' }, hares: 18, warrens: [], area: [-400, 220, -720, 740], open: meadow, roads: () => Object.values(ROADS), ground: true,
    flocks: [{ x: 430, z: -165, y: 24, r: 70, n: 8, kind: 1 }, { x: 610, z: 720, y: 20, r: 60, n: 9, kind: 1 }, { x: -600, z: -260, y: 40, r: 60, n: 2, kind: 2 }],
    fish: { n: 60, min: 1.2, line: () => P.RIVER.map(([x, z]) => ({ x, z })), span: (R) => [0, R.length - 2], half: () => 30, level: () => 0, dist: (x, z) => Math.max(0, P.riverD(x, z)) },
    water: { dir: () => [1, 0] }, where: (x, z) => (P.inland(x, z) < 40 || P.riverD(x, z) < 30 ? 'shore' : townD(x, z) < 20 ? null : 'plain'), calls: {} };
  for (const p of live('life')) { const t = p.life(); for (const k in t) LIFE[k] = Array.isArray(t[k]) ? [...(LIFE[k] || []), ...t[k]] : k === 'calls' ? { ...LIFE.calls, ...t.calls } : t[k]; }
  return LIFE;
}
const near = (d, reach) => clamp(1 - d / reach, 0, 1);

export const COAST = {
  id: 'coast', name: 'The Gilded Coast', late: true /* its pieces come after the start (world/far.js) */, origin: P.ORIGIN,
  ways: [{ id: 'royale', to: 'ironhaven', edge: 'w', at: -300, half: 100, shut: true }],
  raw, begin: P.begin, river: null, roads: ROADS, fields: [], places: { arrive: { x: -800, z: -315 }, lip: P.PLAN.lip, court: { x: P.COURT.x, z: P.COURT.z }, port: { x: 430, z: 700 } },
  forest, holes: [], high: 60, lawn: { x: 430, z: -200, hx: 330, hz: 500 },
  /* the road and the farmed plain are the third tier, what lies off them the fourth; nobody fights in the streets */
  scarp: true,   /* its cliffs are drawn as great ones (render/terrain.js, `cliffFace`) */
  mead: 1,      /* its pasture is warm, and of many greens (render/shared.js, `grassTint`; Session 3758) */
  haze: 0.96,   /* a breath of haze where the sea meets the sky, low down and far off (render/shared.js, `applyFog`) */
  tier: (x, z) => (P.seg(x, z, P.ROADS.royale) < 70 || (x > -430 && x < 280 && z > -640 && z < 480) || townD(x, z) < 60 ? 3 : 4),
  names: null, get foes() { return all('foes'); }, packs: [], early: [], life,
  music(x, z) { const h = G.sky ? G.sky.hour : 12; for (const p of live('music')) { const m = p.music(x, z, h); if (m) return m; } return 'vale'; },
  heard: (x, z) => ({ river: Math.max(near(P.riverD(x, z), 40) * 0.5, x < -560 && x > -790 ? near(upD(x, z) - P.upHalf(x), 40) : 0), falls: near(Math.hypot(x + 540, z + 74), 230) ** 2 }),
  paint, rivers, water, build,
  flora: { town: (x, z) => Math.max(0, Math.min(townD(x, z), P.riverD(x, z))), scree: () => 0, autumn: () => 0.12,
    swept: (x, z) => townD(x, z) < 8 || P.riverD(x, z) < 4 || Land.slopeAt(x, z) > 0.95 || inClear(x, z, 3) },
};

/* the names on screen and the map's own marks: the canon's where it has one, the rest drafts. A piece adds its own
   (`names` in its row; `mapMark('coast', …)` in its module) */
const NAMES = [[430, -165, 60, 'The Palace on the Bridge'], [360, -480, 270, 'Coeur de Vie'], [430, 120, 180, 'Coeur de Vie'], [430, 720, 150, 'Portclare'], [-600, -330, 90, 'The Scarp Road'], [-720, -330, 90, 'The High Down']];
COAST.names = NAMES;
Object.assign(mapOf('coast'), { sub: 'Coeur de Vie at the river’s mouth, and Portclare to the south', abroad: 'on the Gilded Coast' });
mapMark('coast', 'Coeur de Vie', 400, -420, 'town', { side: 'w', at: 'in Coeur de Vie', near: 330 });
mapMark('coast', 'Portclare', 430, 720, 'town', { side: 'w', at: 'in Portclare', near: 170 });
mapMark('coast', 'The palace', 430, -330, 'bridge', { to: [430, 0], side: 'w', small: true, at: 'on the palace bridge', near: 60 });
mapMark('coast', 'The High Down', -860, 260, 'land');
mapMark('coast', 'The falls', P.FALLS.x, P.FALLS.z, 'falls', { side: 'e', small: true, at: 'by the falls', near: 80 });
mapMark('coast', 'The plain', -120, 120, 'land', { small: true });
mapMark('coast', 'La Route Royale', -860, -270, 'road', { small: true });
mapMark('coast', 'From Ironhaven', -990, -300, 'way', { yaw: Math.PI / 2, side: 'e', small: true, at: 'on the road from Ironhaven', near: 120 });
