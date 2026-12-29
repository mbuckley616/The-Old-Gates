/* global THREE */
/* The Mark, piece 1: the house kit (docs/regions/the-mark-pieces.md; Session 4011, on the ground laid by piece 0). Every house of this country comes from here: timber halls on
   stone feet, steep roofs under snow, and the walls of the city's terraces. THE FILE IS FROZEN: a piece calls it and never changes it. If something is wanting, ask whoever runs
   the round. What follows is the contract; it is all a piece needs to read.

   ---- one worked example: the third terrace, east of the street ----
     import { begin } from './mark-kit.js';
     *build(g, zone) {
       const D = begin(g, zone, { id: 'east' });
       D.terrace({ k: 3, s: [100, 274] });                                    // its wall, parapet, paving and floor
       D.house({ kind: 'inn', s: 250, w: 'back', opens: true, id: 'inn' });   // by hand first: a row keeps off what stands
       D.row({ k: 3, s: [100, 274], kinds: { house: 5, tall: 3, hall: 2, store: 1 } });
       D.thing('boat', { s: 180, w: front(3) - 5, face: 'cliff' });
       return yield* D.done();
     }
   Drawn, solid as it is drawn, lit at night, smoking, and on the town's map by itself. What `done` returns is what `build` must: { fires, smokes, lamps, houses, lit }

   ---- begin(g, zone, { id }) -> D ----     `id` your piece's: it names the meshes (`mark:<id>:houses`, `:walls`, `:paving`, `:stair`, `:dressing`) and seeds every roll, so that the same call
                                             lays the same street every time. Call it once for a piece
   ---- where a thing goes ----
     s, w        by the line (mark-plan.js, `on`), or `x`, `z` in the region's metres. It is the MIDDLE of the house. In a terrace `w: 'back'` stands it against the wall behind, and
                 `w: 'back', k: 3` says which terrace, if `s` alone cannot
     face        where its front looks: 'water' (south, over the parapet; what is meant if you say nothing), 'cliff', 'in' (west, inland), 'out' (to the open sea), or `yaw`, in
                 radians, its front along (sin yaw, cos yaw)
     y           the ground it stands on, if not the city's (`cityY`) or the land's

   ---- D.house({ kind, ... where }) -> its sheet ----
     kind        'hall'    a long hall, one storey under a great roof, its gable to the front as a rule: carved boards, a beast's head or horns at the ridge, smoke out of the roof
                 'house'   a stone ground floor and a storey of logs or planks over it, a little out
                 'tall'    the same with two storeys over the stone: narrow, for a crowded place
                 'store'   a small storehouse on eight stone posts, wider above than below. Nobody lives in it
                 'inn'     long, side on, a gallery the length of its front that one can stand on, two chimneys, dormers, a sign
                 'smithy'  low, of stone, its front open under a lean-to roof: a forge that burns (and warms), an anvil. Its smoke is dark
                 'shed'    small and dark
                 'hull'    an old ship turned over on low stone walls, with a door in her side: Port Blackhand's
                 'tower'   a round watch tower of black stone (`w` across, `tall`; not to be called with `s`, `w: 'back'`)
     opens       true for a house with a room behind its door (piece 16): its door is carved and a lamp burns beside it, by day too. NOTHING ELSE HAS A LAMP AT ITS DOOR: a lit lamp means
                 one can go in. All the others are barred. Do not ask for one unless there is a room or will be
     id          a name to find it again by (`D.find(id)`; its whole name is `mark:<id>:<name>`). It seeds the house: the same name is the same house wherever it stands
     and, each rolled from the name if you do not say it: `front` 'gable' or 'side'; `width`, `depth`, in metres, as one looks at its front; `storeys` (stone one and all); `wood` 0 to 7 (tar,
                 brown, red, silver, new, green-black, dark, amber), `paint` 0 to 7 its doors' and shutters'; `up` how high its floor is over the ground; `door` metres from the middle of its front;
                 `porch` true or false; `crest` 0 horns, 1 a beast's head, 2 a spike, 3 none; `snow` how much of the roof it covers, 0 to 1.1; `lit` 0 to 1 the share of windows with a light;
                 `smoke`; `bare` true for nothing put out before it; `seed`
     its sheet   { id, kind, x, z, yaw, F (its floor's height), top, door: { x, z, y, yaw }, in, opens }. `door` is where one stands outside, the back to it, as a room's row wants it
                 (world/ironhaven-rooms.js). `top` is the ridge
   ---- D.row({ k, s: [from, to], ... }) -> [sheets] ----     houses along the back of terrace k, one deep, no two neighbours alike
     kinds       { kind: weight }; else { house: 5, tall: 3, hall: 3, store: 1.2 }
     gap         [0.7, 2.4] metres between two eaves; `alley` 0.16, how often it is a wide one instead, with things in it
     back        [1.4, 3.6] metres left between a house and the wall behind it
     clutter     0.5; 0 to 1: how much stands along the parapet (sheds, boats, racks of fish, hides, fires)
     keep        [[s0, s1], ...] left empty. The stairs, the bridges' ends, the ravine, the harbour, the river and the two roads out are kept clear without being asked, and so is whatever
                 this D has stood there already
   ---- D.terrace({ k, s: [from, to] }) ----     the wall under terrace k (from its own paving down to the one below), buttressed; the parapet with snow on it, open where a stair comes up;
                 the paving, snow trodden to the stone where people walk; and the floor over the three metres at the front that no land reaches. Left out by itself: the ravine, and the harbour's
                 span of the lowest two. `wall`, `parapet`, `paving`: false for one you do not want; `gaps: [[s0, s1], ...]` more openings in the parapet; `keep` spans of `s` left out whole
   ---- D.wall({ from: [s, w], to: [s, w], y0, y1, thick, snow }) ----     a stretch of the same wall anywhere, both sides drawn, solid, snow along its top. (`x`, `z` pairs with `line: false`)
   ---- D.stair({ s, w0, y0, w1, y1, half }) ----     a flight up the cliff (away from the water), from w0 at y0 to w1 at y1, `half` metres either side of s, walled at its sides: a row of
                 `STAIRS` (mark-plan.js) as it is. Its slope is carried to the treads by the list
   ---- D.thing(what, { ... where }) ----     'logs' (firewood), 'barrel', 'sacks', 'bench', 'skis', 'shield', 'antlers' (both hang on a wall: give `z`), 'sledge', 'fish' (cod on a rack), 'hides', 'nets',
                 'boat' (keel up), 'fire' (an iron basket: it WARMS), 'banner', 'heap' (of shovelled snow). Its back is at the place you say and it faces as a house does
   ---- D.shape({ ... where }, (K, r) => { ... }) ----     anything else a piece must build, cut from the houses' own stone, timber and snow, and drawn in the same meshes. `K` (mark-kit-house.js) stands at the place
                 you say, x along its front and z out of it, y up from the ground there; `K.b` and `K.t` are its two pens (mark-kit-mat.js: the body, and the trim that goes
                 with distance), `r` its stream of rolls. `K.block(K.b, x0, x1, y0, y1, z0, z1)` draws a block and makes it solid; `K.hard` is solid alone, `K.hold` a floor. `paved: true` puts what
                 `K.b` draws into the paving instead, so that it is stood on as it is drawn
   ---- D.free(x, z, r) ----     true if nothing of this D stands within r metres
   ---- D.done() ----     a generator: `return yield* D.done()`. Call it last, once
   ---- to know ----
     A house's floor is set by the highest ground under it, and its stone foot goes down to the lowest: and its steps go down to the ground before its door: on a slope that falls more than three metres under one it says so in `G.errs`. The eaves reach
     about a metre out past `width`; `D.house` never checks what it is put on. The body of a house is drawn at any distance and its trim within 120 m of the eye. One material draws it all.
     Lit windows are drawn by the hour and cost nothing; `lit`, in what `done` returns, is the lamps by the open doors, as rows for piece 18.
     A chimney's smoke is one of 64 in the whole region, the nearest first: about four houses in ten have it. Nothing outside this region may import this file (world/far.js) */
import { G } from '../game/ctx.js';
import { PARTS } from './mark.js';
import * as Land from './land.js';
import { CITY, level, front, on, off, cityY, STAIRS, BRIDGES } from './mark-plan.js';
import { M, Pen, kitMaterial } from './mark-kit-mat.js';
import { Kit, plan, oddPlan, raise, SNOW } from './mark-kit-house.js';
import { thing } from './mark-kit-things.js';
import { stream, hashStr } from './ironhaven-kit-house.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TRIM = 120, BODY = 128, BIT = 56;
const [ox, oz] = on(0, 0), [wx, wz] = on(0, 1), [ix, iz] = on(1, 0), WATER = Math.atan2(wx - ox, wz - oz), IN = Math.atan2(ix - ox, iz - oz), FACES = { water: WATER, cliff: WATER + Math.PI, in: IN, out: IN + Math.PI };
const KINDS_ = { house: 5, tall: 3, hall: 3, store: 1.2 }, deckOf = (k) => level(k) + 0.12;
/* what no row may stand on, by the line, of terrace k: from s0 to s1, the whole depth of it (or its front six metres alone: `edge`) */
function kept(k) {
  const out = [[CITY.ravine - 14, CITY.ravine + 14]]; if (k < 2) out.push([CITY.harbour[0] - 5, CITY.harbour[1] + 5]); else out.push([CITY.street - 31, CITY.river + 8]);
  for (const t of STAIRS) if (t.side && t.k === k) out.push([t.s - t.half - 0.9, t.s + t.half + 0.9]); if (k === 3) out.push([528, 1e9]); if (k === 6) out.push([-1e9, CITY.s0 + 34]); return out;
}
function keptEdge(k) { const out = kept(k); for (const t of STAIRS) if (t.k === k - 1) out.push([t.s - t.half - 3, t.s + t.half + 3]); for (const b of BRIDGES) if (b.k === k) out.push([b.s - b.long - 5, b.s + b.long + 5]); if (k === 6) out.push([CITY.s0, CITY.s0 + 60]); return out; }
const hits = (L, a, b) => L.some(([p, q]) => b > p && a < q), cut = (a, b, L) => { let R = [[a, b]]; for (const [p, q] of L) R = R.flatMap(([x, y]) => (q <= x || p >= y ? [[x, y]] : [[x, p], [q, y]])); return R.filter(([x, y]) => y - x > 0.25); };

export function begin(g, zone, { id }) {
  const base = hashStr('mark:' + id), jobs = [], houses = [], stood = [], names = new Map(), D = { id, houses }; let n = 0;
  /* a place as it was said, in metres and radians */
  const place = (p) => { let x = p.x, z = p.z; if (p.s !== undefined) [x, z] = on(p.s, p.w || 0); const yaw = p.yaw !== undefined ? p.yaw : FACES[p.face || 'water']; if (yaw === undefined) throw new Error(`mark: ${id}: no way to face called ${p.face}`); return { x, z, yaw }; };
  const ground = (x, z) => { const y = cityY(x, z); return y === null ? Land.heightAt(x, z) : y === level(0) || y > 5 ? y + 0.12 : y; };
  const bump = (h) => { const c = Math.cos(h.yaw), s = Math.sin(h.yaw), a = h.gw, f = h.gd + h.out, b = h.gd; h.pts = [[-a, -b], [a, -b], [a, f], [-a, f]].map(([u, v]) => [h.x + u * c + v * s, h.z - u * s + v * c]); stood.push(h); };

  D.house = (spec) => {
    const name = spec.id !== undefined ? String(spec.id) : 'h' + n++, full = `mark:${id}:${name}`; if (names.has(name)) throw new Error('mark: two houses called ' + full);
    const q = { ...spec, w: spec.width, d: spec.depth, seed: spec.seed !== undefined ? spec.seed : hashStr(full) }, odd = spec.kind === 'hull' || spec.kind === 'tower', h = odd ? oddPlan(q) : plan(q, spec.beside || null), p = spec;
    if (p.w === 'back') { const k = p.k !== undefined ? p.k : 0; h.s = p.s; const [x, z] = on(p.s, front(k) - CITY.deep + (p.back !== undefined ? p.back : 2) + h.gd); h.x = x; h.z = z; h.yaw = WATER; if (p.y === undefined) h.at = deckOf(k); } else Object.assign(h, place(p));
    h.id = full; h.name = name; const c = Math.cos(h.yaw), s = Math.sin(h.yaw); let hi = -1e9, lo = 1e9; if (p.y !== undefined) h.at = p.y; if (h.at !== undefined) hi = lo = h.at; else for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) { const y = ground(h.x + u * (h.gw - 0.8) * c + v * h.gd * s, h.z - u * (h.gw - 0.8) * s + v * h.gd * c); hi = Math.max(hi, y); lo = Math.min(lo, y); }
    if (hi - lo > 3) (G.errs || (G.errs = [])).push(`mark: ${full}: the ground falls ${(hi - lo).toFixed(1)} m under it`);
    const sill = h.kind === 'hull' || h.kind === 'tower' ? 0.7 : h.sill, before = (v) => [h.x + h.dx * c + v * s, h.z - h.dx * s + v * c];
    /* on a slope the ground before the door is not the ground under the house: its floor is over both, and its steps go down as far as they must */
    if (h.at === undefined) { h.ground = ground; hi = Math.max(hi, ground(...before(h.gd + sill)) - h.up + 0.05); if (h.kind !== 'tower') for (let i = 0; i < 4; i++) { h.fall = clamp(hi + h.up - ground(...before(h.gd + sill + h.steps * 0.34)), 0.05, 4); const m = h.posts ? 4 : Math.max(1, Math.round(h.fall / 0.19)); h.out += (m - h.steps) * 0.34; h.steps = m; } lo = Math.min(lo, ground(...before(h.gd + sill + h.steps * 0.34))); }
    h.F = hi + h.up; h.lo = lo - h.F - 0.6; h.a = h.yaw - (h.front ? Math.PI / 2 : 0); h.top += h.F; { const [X, Z] = before(h.gd + (h.posts ? 0.35 : sill) + 0.7 + h.steps * 0.34); h.door = { x: X, z: Z, y: h.at !== undefined ? h.at : ground(X, Z), yaw: h.yaw + Math.PI }; }
    delete h.beside; names.set(name, h); houses.push(h); bump(h); jobs.push(h); return h;
  };
  D.find = (name) => names.get(String(name)) || null;
  D.thing = (what, p) => { const q = place(p), t = { what, x: q.x, z: q.z, a: q.yaw, F: p.y !== undefined ? p.y : ground(q.x, q.z), seed: p.seed !== undefined ? p.seed : hashStr(`${id}:${what}:${n++}`) }; jobs.push(t); stood.push({ x: q.x, z: q.z, r: 1.6 }); return t; };
  D.shape = (p, fn) => { const q = place(p); jobs.push({ shape: fn, paved: !!p.paved, x: q.x, z: q.z, a: q.yaw, F: p.y !== undefined ? p.y : ground(q.x, q.z), seed: p.seed !== undefined ? p.seed : hashStr(`${id}:shape:${n++}`) }); if (p.r) stood.push({ x: q.x, z: q.z, r: p.r }); };
  D.free = (x, z, r) => !stood.some((h) => { if (h.r) return Math.hypot(h.x - x, h.z - z) < h.r + r; const c = Math.cos(h.yaw), s = Math.sin(h.yaw), dx = x - h.x, dz = z - h.z, u = dx * c - dz * s, v = dx * s + dz * c; return Math.abs(u) < h.gw + r && v > -h.gd - r && v < h.gd + h.out + r; });
  /* spans of a terrace that something of this D already stands on, within `near` metres of the wall behind or of the parapet */
  const taken = (k, w0, w1) => stood.flatMap((h) => { const P = (h.pts || [[h.x - h.r, h.z - h.r], [h.x + h.r, h.z + h.r], [h.x - h.r, h.z + h.r], [h.x + h.r, h.z - h.r]]).map(([x, z]) => off(x, z)), a = Math.min(...P.map((p) => p[1])), b = Math.max(...P.map((p) => p[1])); return b > w0 && a < w1 ? [[Math.min(...P.map((p) => p[0])) - 0.3, Math.max(...P.map((p) => p[0])) + 0.3]] : []; });

  D.row = ({ k, s: [s0, s1], kinds = KINDS_, gap = [0.7, 2.4], alley = 0.16, back = [1.4, 3.6], clutter = 0.5, keep = [] }) => {
    const r = stream(hashStr(`${id}:row:${k}:${s0}`)), out = [], w0 = front(k) - CITY.deep, no = [...kept(k), ...keep, ...taken(k, w0, w0 + 24)], W = Object.entries(kinds), sum = W.reduce((a, b) => a + b[1], 0); let s = s0 + lerp(0.4, 3, r()), beside = null, i = 0, last = '', halls = 0;
    while (s < s1 - 6) {
      let v = r() * sum, kind = W[0][0]; for (const [q, m] of W) { v -= m; if (v <= 0) { kind = q; break; } } if ((kind === 'store' && last === 'store') || (kind === 'hall' && halls > 1)) kind = kinds.house ? 'house' : W[0][0];
      const seed = hashStr(`mark:${id}:${k}:${s0}:${i}`), h = kind === 'hull' ? oddPlan({ kind, seed }) : plan({ kind, seed }, beside), c = s + h.gw, name = `${k}:${Math.round(s0)}:${i++}`; if (i > 200) break;
      if (c + h.gw > s1) { if (s1 - s < 9) break; s += 0; if (r() < 0.7 && i < 190) continue; break; }
      const bad = no.find(([p, q]) => c + h.gw > p && s < q); if (bad) { s = Math.max(s + 0.5, bad[1] + 0.2); beside = null; continue; }
      const H = D.house({ kind, seed, id: name, s: c, w: 'back', k, back: lerp(back[0], back[1], r()), beside }); out.push(H); beside = H; last = kind; halls = kind === 'hall' ? halls + 1 : 0; s = c + h.gw + lerp(gap[0], gap[1], r());
      if (r() < alley) { const a = lerp(4, 7, r()); if (s + a < s1 && !hits(no, s, s + a)) { const what = ['fish', 'hides', 'logs', 'boat', 'heap', 'banner'][Math.floor(r() * 6)]; D.thing(what, { s: s + a / 2, w: w0 + lerp(6, 12, r()), y: deckOf(k) }); } s += a; beside = null; }
    }
    /* along the parapet: what is left out in the wind there, its back to the wall and its face to the houses */
    const e = front(k), edge = [...keptEdge(k), ...keep, ...taken(k, e - 9, e)]; for (let q = s0 + 4 + r() * 6; q < s1 - 4 && clutter > 0;) { const go = r(), what = r(), wide = 3.2; if (go < clutter && !hits(edge, q - wide, q + wide)) {
      if (what < 0.16) { const seed = hashStr(`mark:${id}:shed:${k}:${Math.round(q * 10)}`); D.house({ kind: 'shed', seed, id: `shed:${k}:${Math.round(q * 10)}`, s: q, w: e - 4.1, y: deckOf(k), face: 'cliff', smoke: false }); q += 3; } else D.thing(what < 0.36 ? 'fire' : what < 0.5 ? 'fish' : what < 0.62 ? 'boat' : what < 0.7 ? 'hides' : what < 0.76 ? 'nets' : what < 0.82 ? 'logs' : what < 0.88 ? 'banner' : 'heap', { s: q, w: e - lerp(1.35, 1.9, r()), y: deckOf(k), face: 'cliff' }); } q += lerp(5, 11, r()); }
    return out;
  };

  D.terrace = (t) => { jobs.push({ terrace: { wall: true, parapet: true, paving: true, gaps: [], keep: [], ...t } }); };
  D.wall = (t) => { jobs.push({ stretch: t }); };
  D.stair = (t) => { jobs.push({ stair: t }); };

  D.done = function* () {
    const bodies = new Map(), trims = new Map(), walls = new Pen(false, 1 << 14), paving = new Pen(false, 1 << 12), steps = new Pen(false, 1 << 12), of = (Q, x, z, size, cap) => { const k = Math.floor(x / size) + ',' + Math.floor(z / size); let P = Q.get(k); if (!P) Q.set(k, (P = new Pen(false, cap))); return P; }, out = { fires: [], smokes: [], lamps: [], lit: [], houses };
    const S = [], tops = [], rounds = [], T = { walls, paving, steps, id, S, tops, zone };
    for (const j of jobs) {
      if (j.terrace) { terrace(T, j.terrace); yield; continue; } if (j.stair) { stair(T, j.stair); continue; } if (j.stretch) { const w = j.stretch, [a, b] = w.line === false ? [w.from, w.to] : [on(...w.from), on(...w.to)]; stretch(T, a, b, w.y0, w.y1, w.thick || 0.6, w.snow !== false); continue; }
      const K = new Kit(j.paved ? paving : of(bodies, j.x, j.z, BODY, 1 << 15), of(trims, j.x, j.z, BIT, 1 << 13)); if (j.shape) { K.home(j); j.shape(K, stream(j.seed)); } else if (j.what) { j.lo = -0.6; j.seed = j.seed >>> 0; K.home(j); K.at(0, 0, 0); thing(K, j.what, 0, 0, 0, stream(j.seed)); } else raise(K, j);
      S.push(...K.S); tops.push(...K.tops); rounds.push(...K.rounds); out.fires.push(...K.fires); out.smokes.push(...K.smokes); for (const p of K.lamps) { out.lamps.push(p); out.lit.push([p.x, p.y, p.z, 1, 0.62, 0.28, 8]); } yield;
    }
    for (const b of S) zone.box(...b); for (const c of rounds) zone.circle(...c); yield; for (const f of tops) zone.floor(...f); yield;
    const mat = kitMaterial(), add = (P, name, into = g) => { if (!P.ni) return null; const m = new THREE.Mesh(P.geometry(), mat); m.name = `mark:${id}:${name}`; m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = true; into.add(m); D.tris += m.geometry.index.count / 3; return m; };
    D.tris = 0; const whole = []; for (const P of bodies.values()) { const m = add(P, 'houses'); if (m) { m.userData.cut = widest(m.geometry); whole.push(m); } yield; } add(walls, 'walls'); { const m = add(paving, 'paving'); if (m) m.castShadow = false; } add(steps, 'stair'); yield;
    const near = new THREE.Group(); near.name = `mark:${id}:dressing`; near.matrixAutoUpdate = false; g.add(near); const bits = []; for (const P of trims.values()) { const m = add(P, 'dressing', near); yield; if (m) { m.visible = false; bits.push(m); } }
    /* asked as each frame is drawn: what is near enough for its trim to be seen */
    const eye = new THREE.Vector3(); near.updateMatrixWorld = () => { if (G.region !== 'mark' || !G.camera) return; eye.setFromMatrixPosition(G.camera.matrixWorld); for (const m of whole) { const s = m.geometry.boundingSphere, c = m.userData.cut, d = D.all ? 0 : eye.distanceTo(s.center) - s.radius; m.geometry.drawRange.count = d > THIN[1][1] ? c[1] : d > THIN[0][1] ? c[0] : c[2]; }
      for (const m of bits) { const s = m.geometry.boundingSphere; m.visible = D.all === undefined ? eye.distanceTo(s.center) < s.radius + TRIM : D.all; } };
    return Object.assign(out, { kit: D });
  };
  return D;
}

/* A house from across the water (Session 4038): its triangles are put in the order of how wide they are, and what is narrower than a third of a pixel at the distance is not asked for: [metres wide, from how
   far off]. Nothing is made anew and nothing is lost, only its order; `D.all = true` draws the whole at any distance, for a picture or a count */
const THIN = [[0.1, 200], [0.2, 400]];
function widest(g) {
  const I = g.index.array, A = g.attributes.position.array, n = I.length, k = new Uint8Array(n / 3), N = [0, 0, 0];
  for (let t = 0; t < n; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = A[b] - A[a], uy = A[b + 1] - A[a + 1], uz = A[b + 2] - A[a + 2], vx = A[c] - A[a], vy = A[c + 1] - A[a + 1], vz = A[c + 2] - A[a + 2], wx = vx - ux, wy = vy - uy, wz = vz - uz, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, w2 = (x * x + y * y + z * z) / Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, wx * wx + wy * wy + wz * wz);
    const q = w2 < THIN[0][0] ** 2 ? 2 : w2 < THIN[1][0] ** 2 ? 1 : 0; k[t / 3] = q; N[q] += 3; }
  const J = new I.constructor(n), at = [0, N[0], N[0] + N[1]]; for (let t = 0; t < n; t += 3) { const q = k[t / 3], o = at[q]; J[o] = I[t]; J[o + 1] = I[t + 1]; J[o + 2] = I[t + 2]; at[q] += 3; }
  I.set(J); return [N[0] + N[1], N[0], n];
}

/* ---------------- a terrace ----------------
   Its wall stands from the paving below it to a course under its own, and its last metre stops behind the head of a stair that comes up (a solid wall there catches the feet) */
function terrace(T, { k, s: [from, to], wall, parapet, paving, gaps, keep }) {
  const { walls: b, paving: p } = T, y = deckOf(k), w = front(k), r = stream(hashStr(`${T.id}:terrace:${k}:${from}`)), deep = CITY.deep, h = { x: 0, z: 0, F: 0, a: WATER, seed: hashStr(T.id + k) }, K = new Kit(b, b), s0 = -to, s1 = -from, neg = (L) => L.map(([p, q]) => [-q, -p]); b.ink(0x5b5f67, M.block, 0.03);
  /* a frame whose z comes out over the water, from the wall's face; its x is then s with the sign turned */
  [h.x, h.z] = on(0, w); K.home(h); p.home(h); K.at(0, 0, 0); p.frame(0, 0, 0);
  const none = neg([[CITY.ravine - 13, CITY.ravine + 13], ...keep, ...(k < 2 ? [[CITY.harbour[0] - 4, CITY.harbour[1] + 4]] : [])]), cave = k === 2 ? neg([CITY.harbour]) : [], up = STAIRS.filter((t) => t.k === k - 1), open = neg(up.map((t) => [t.s - t.half - 0.4, t.s + t.half + 0.4]));
  const lo = k ? level(k - 1) - 0.6 : -9;
  for (const [a, c] of cut(s0, s1, [...none, ...cave])) { if (!wall) break; const m = Math.max(1, Math.round((c - a) / 13)); for (let i = 0; i < m; i++) { const p0 = lerp(a, c, i / m), p1 = lerp(a, c, (i + 1) / m), tone = [0x5b5f67, 0x666a71, 0x53575f, 0x625f5b][Math.floor(r() * 4)]; b.ink(tone, M.block, 0.02).F(p0, p1, lo, lo + 6, 0, 0.66, 0.86).F(p0, p1, lo + 6, y - 0.55, 0, 0.86, 1); /* a course that stands out under the paving's edge */ b.ink(0x70747b, M.plain, 0.03).box(p0, p1, y - 0.55, y - 0.2, -0.3, 0.16, 53, 0.8); K.hard(p0, p1, lo - 1, y - 1.2, -3.0, 0); for (const [q0, q1] of cut(p0, p1, open)) K.hard(q0, q1, y - 1.2, y - 0.06, -3.0, 0.1);
      /* a buttress, and here and there a door to the cellars cut in behind, barred, or water that came out of the wall and froze */
      const mid = (p0 + p1) / 2 + lerp(-3, 3, r()), what = r(), stair = hits(open.map(([u, v]) => [u - 1.6, v + 1.6]), mid - 1.4, mid + 1.4); if (stair) continue; if (what < 0.42) { b.ink(tone, M.block, 0.02).box(mid - 1.2, mid + 1.2, lo, y - 5.4, 0, 1.3, 13, 0.7); b.quad(mid - 1.2, y - 5.4, 1.3, mid + 1.2, y - 5.4, 1.3, mid + 1.2, y - 3.4, 0, mid - 1.2, y - 3.4, 0, 1, 1).tri(mid + 1.2, y - 5.4, 1.3, mid + 1.2, y - 5.4, 0, mid + 1.2, y - 3.4, 0).tri(mid - 1.2, y - 5.4, 0, mid - 1.2, y - 5.4, 1.3, mid - 1.2, y - 3.4, 0); b.ink(SNOW, M.snow, 0).quad(mid - 1.15, y - 5.2, 1.22, mid + 1.15, y - 5.2, 1.22, mid + 1.15, y - 4.0, 0.42, mid - 1.15, y - 4.0, 0.42, 0.95, 1); K.hard(mid - 1.2, mid + 1.2, lo, y - 5.4, 0, 1.3); }
      else if (what < 0.56 && k > 0) { const f = level(k - 1) + 0.12; b.ink(0x75777c, M.rubble).box(mid - 1.25, mid - 0.75, f - 0.4, f + 2.3, 0, 0.3, 29).box(mid + 0.75, mid + 1.25, f - 0.4, f + 2.3, 0, 0.3, 29).box(mid - 1.35, mid + 1.35, f + 2.3, f + 2.75, 0, 0.38, 61); b.ink(0x3a2b20, M.board).F(mid - 0.75, mid + 0.75, f, f + 2.3, 0.08, 0.7, 0.9).ink(0x24262a, M.iron).box(mid - 0.75, mid + 0.75, f + 1.0, f + 1.12, 0.08, 0.17, 61); b.ink(SNOW, M.snow, 0).box(mid - 1.3, mid + 1.3, f + 2.75, f + 2.87, 0, 0.36, 29); K.hard(mid - 1.35, mid + 1.35, f - 0.4, f + 2.75, 0, 0.36); }
      else if (what < 0.7) { const top = y - lerp(3.5, 6, r()); for (let q = 0; q < 7; q++) { const X = mid + lerp(-1.1, 1.1, r()), l = lerp(2.2, 7.5, 1 - Math.abs(X - mid) / 1.3) * lerp(0.7, 1, r()), R = lerp(0.12, 0.34, r()), e = Math.max(lo + 0.6, top - l); b.ink(q & 1 ? 0xd4e6f2 : 0xa9cbe0, M.ice, 0.05); for (let v = 0; v < 5; v++) { const A = v / 5 * Math.PI, B = (v + 1) / 5 * Math.PI; b.tri(X + Math.cos(B) * R, top, Math.sin(B) * R, X, e, 0.05, X + Math.cos(A) * R, top, Math.sin(A) * R); } } b.ink(0x2b2d31, M.plain).F(mid - 0.45, mid + 0.45, top - 0.05, top + 0.55, 0.02); } } }
  if (parapet) for (const [a, c] of cut(s0, s1, [...none, ...open, ...neg(gaps), ...(k > 1 ? neg([[CITY.river - 5, CITY.river + 5]]) : []), ...cave])) { b.ink(0x6c7078, M.block, 0.03).box(a, c, y - 0.2, y + 0.98, -0.72, 0.02, 63, 0.86); K.hard(a, c, y - 0.2, y + 1.1, -0.72, 0.02); K.hold(a, c, -0.72, 0.02, y + 1.16); const m = Math.max(1, Math.round((c - a) / 1.7)); b.ink(SNOW, M.snow, 0.015); let q = 0.16; for (let i = 0; i < m; i++) { const x0 = lerp(a, c, i / m), x1 = lerp(a, c, (i + 1) / m), n = i === m - 1 ? 0.1 : lerp(0.1, 0.26, r()), t = y + 0.98; b.quad(x0, t, 0.06, x1, t, 0.06, x1, t + n, -0.12, x0, t + q, -0.12, 0.92, 1).quad(x0, t + q, -0.12, x1, t + n, -0.12, x1, t + n, -0.58, x0, t + q, -0.58).quad(x1, t, -0.76, x0, t, -0.76, x0, t + q, -0.58, x1, t + n, -0.58, 0.92, 1); q = n; } }
  const close = () => { T.S.push(...K.S); T.tops.push(...K.tops); }; if (!paving) return close(); const cells = [0, 1.2, 4.5, 9, 12.5, 16, 24, deep]; p.ink(SNOW, M.trod, 0);
  /* trodden: a lane along the terrace between the parapet's litter and the houses, and less of it the nearer the walls */
  const tread = (s, u) => { let v = Math.max(0, 1 - Math.abs(u - 8.6) / 6.2); for (const t of STAIRS) if (t.k === k - 1 || t.k === k) { const f = t.k === k - 1 ? Math.max(0, 1 - Math.abs(s + t.s) / (t.half + 2.5)) * Math.max(0, 1 - u / 13) : Math.max(0, 1 - Math.abs(s + t.s) / (t.half + 3)) * Math.max(0, 1 - Math.abs(u - 9.5) / 6); v = Math.max(v, Math.min(1, f * 1.6)); } return Math.round(250 * Math.min(1, v * 1.15)) || 1; };
  for (const [a, c] of cut(s0, s1, none)) { const m = Math.max(1, Math.round((c - a) / 4)); for (let i = 0; i < m; i++) for (let j = 0; j < cells.length - 1; j++) { const x0 = lerp(a, c, i / m), x1 = lerp(a, c, (i + 1) / m), u0 = cells[j], u1 = cells[j + 1], F = [tread(x0, u0), tread(x1, u0), tread(x1, u1), tread(x0, u1)], e = p.n; p.T(x0, x1, -u1, -u0, y); for (let q = 0; q < 4; q++) p.e[(e + q) * 2 + 1] = F[q]; }
    K.hold(a, c, -5.6, 0.05, y); }
  close();
}
/* a stretch of wall from one place to another, both its sides drawn */
function stretch(T, a, b, y0, y1, thick, snow) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), K = new Kit(T.walls, T.walls), h = { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, F: 0, a: yaw, seed: hashStr(T.id + l) }; K.home(h); K.at(0, 0, 0); const q = l / 2, t = thick / 2; T.walls.ink(0x666a71, M.block, 0.03).box(-q, q, y0, y1, -t, t, 63, 0.8); K.hard(-q, q, y0, y1, -t, t); K.hold(-q, q, -t, t, y1 + (snow ? 0.12 : 0)); if (snow) T.walls.ink(SNOW, M.snow, 0.01).box(-q, q, y1, y1 + 0.14, -t - 0.03, t + 0.03, 31, 0.93); T.S.push(...K.S); T.tops.push(...K.tops);
}

/* a flight of stone, up away from the water: steps swept to the stone in the middle, snow at their ends, and a wall either side whose top climbs with it */
function stair(T, { s, w0, w1, y0, y1, half }) {
  const P = T.steps, b = T.walls, len = w0 - w1, H = y1 - y0, n = Math.max(2, Math.round(H / 0.3)), h = { F: 0, a: WATER, seed: hashStr(T.id + s + y0) }, K = new Kit(P, b); [h.x, h.z] = on(s, w0); K.home(h); K.at(0, 0, 0); const go = len / n, up = H / n, e = 0.12;
  for (let i = 0; i < n; i++) { const y = y0 + up * (i + 1) + e - 0.02, z1 = -go * i, z0 = z1 - go; P.ink(i % 3 ? 0x767a81 : 0x6c7077, M.plain, 0.06).F(-half, half, y - up - 0.1, y, z1, 0.55, 0.8).T(-half, half, z0 - 0.02, z1, y); P.ink(SNOW, M.snow, 0.02); for (const q of [-1, 1]) { const a = 0.5 + 0.35 * Math.sin(i * 2.4 + q), x0 = q < 0 ? -half : half - a, x1 = q < 0 ? -half + a : half; P.F(x0, x1, y, y + 0.05, z1 - 0.03, 0.9, 0.95).T(x0, x1, z0, z1 - 0.03, y + 0.05); } }
  { const [x, z] = on(s, (w0 + w1) / 2); T.zone.floor(x, z, half, len / 2, WATER, (lx, lz) => y0 + e + H * (0.5 - lz / len)); }
  const m = Math.max(3, Math.round(len / 3.6)); for (const q of [-1, 1]) for (let i = 0; i < m; i++) { const z1 = -len * i / m, z0 = -len * (i + 1) / m, t = Math.min(y1 + 1.0, y0 + H * (i + 1) / m + 0.75), x0 = q < 0 ? -half - 0.75 : half + 0.02, x1 = q < 0 ? -half - 0.02 : half + 0.75; b.ink(0x666a71, M.block, 0.03).box(x0, x1, y0 - 1.5, t, z0, z1, 63, 0.75); K.hard(x0, x1, y0 - 1.5, t, z0, z1); K.hold(x0, x1, z0, z1, t + 0.14); b.ink(SNOW, M.snow, 0.01).box(x0 - 0.03, x1 + 0.03, t, t + 0.16, z0 - 0.02, z1 + 0.02, 31, 0.93); }
  T.S.push(...K.S); T.tops.push(...K.tops);
}

/* ---------------- the kit shown ---------------- on its own links alone: the city's terraces as these calls lay them if they are told nothing else, where the grey ones stand. Whichever half a piece has built
   for real is that piece's, and is not laid here */
const SHOWN = typeof location !== 'undefined' && /[?&]jump=mark-kit/.test(location.search), SIDES = { east: [CITY.s0, CITY.street], west: [CITY.street, CITY.s1] };
export const KIT = {
  id: 'kit', order: 1, replaces: [],
  *build(g, zone) {
    const mine = SHOWN ? Object.keys(SIDES).filter((q) => !PARTS.some((p) => p !== KIT && (p.replaces || []).includes(q))) : []; if (!mine.length) return {};
    KIT.replaces = mine; const D = begin(g, zone, { id: 'kit' });
    for (const q of mine) { const s = SIDES[q]; for (let k = 0; k < CITY.n; k++) { D.terrace({ k, s }); if (q === 'east' && k === 3) D.house({ kind: 'inn', id: 'inn', s: 258, w: 'back', k, opens: true }); if (q === 'west' && k === 4) D.house({ kind: 'smithy', id: 'smithy', s: 372, w: 'back', k }); D.row({ k, s }); }
      for (const t of STAIRS) if (t.side && t.s >= s[0] && t.s < s[1]) D.stair(t); yield; }
    for (const [s, k, w, tall] of [[106, 0, 11, 26], [108, 3, 10, 22], [544, 4, 9, 22]]) if (mine.includes(s < CITY.street ? 'east' : 'west')) D.house({ kind: 'tower', id: `tower:${k}`, s, w: front(k) - 7.2, y: deckOf(k), width: w, tall, face: 'cliff' });
    return yield* D.done();
  },
  jumps(kit) {
    const get = () => { kit.glider(200); }, spot = (s, w, s2, w2) => { const [x, z] = on(s, w), [a, b] = on(s2, w2); return [x, z, Math.atan2(-(a - x), -(b - z))]; };
    return {
      'mark-kit': { name: 'The Mark: its houses', what: 'on a terrace of the snowy city, on a cold morning, between a row of timber houses and the drop to the water. This is what the city’s houses will look like; the great stair and the keep are plain blocks yet. The leap and the glide are yours: go up on the roofs', hour: 9.6, zone: 'mark', say: 'Walk along the houses, or leap to a roof.', at: spot(196, front(3) - 8.6, 260, front(3) - 13), y: deckOf(3) + 0.02, pitch: -0.05, setup: get },
      'mark-kit-night': { name: 'The Mark: its houses by night', what: 'on the same terrace after dark, with the windows and the fires lit. A lamp by a door means one will be able to go in', hour: 21.5, zone: 'mark', say: 'The windows are lit.', at: spot(196, front(3) - 8.6, 260, front(3) - 13), y: deckOf(3) + 0.02, pitch: -0.05, setup: get },
    };
  },
};
