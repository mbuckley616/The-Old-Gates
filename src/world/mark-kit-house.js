/* global THREE */
/* The Mark's house kit, the house itself (Session 4011). `world/mark-kit.js` is the contract. Any file of the Mark may import `Kit` and `SNOW` from here as well, to
   use and never to change (`mark-kit-mat.js` has an example); everything else in this file is the kit's own.
   A house is worked out once, by `plan(spec)`, into a sheet of plain numbers (`h`), and raised once, by `raise(K, h)`: what is drawn and what is solid are written by the same lines, so
   that they agree. `K` holds two pens, `b` (its body: walls, roof, snow, windows; drawn however far off) and `t` (its trim: what is lost at a hundred metres), and `S`, what is solid.
     A house's own frame has x along its RIDGE and z across it, y up from its floor. It is looked at a face at a time (`K.face`): 0 a long side, 1 a gable end, 2 and 3 their backs; in a
   face x runs along the wall and z comes out of it. `front` is the face the door is in, 0 or 1 */
import { M } from './mark-kit-mat.js';
import { stream } from './ironhaven-kit-house.js';
import { thing } from './mark-kit-things.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), PI = Math.PI;
const F_ = 1, K_ = 2, L_ = 4, R_ = 8, T_ = 16, U_ = 32, ROUND = F_ | L_ | R_, OUT = F_ | L_ | R_ | T_ | U_;
export const SNOW = 0xe3ebf4, IRON = 0x24262a, STONES = [0x75777c, 0x63666c, 0x827d74, 0x585d66, 0x6f747c];
/* what a household's timber is: tar, bare pine gone brown, red earth, silver, new wood, a green nearly black; and what it paints its doors and shutters */
const WOODS = [0x3a2b20, 0x6b4a32, 0x7d3627, 0x7c756b, 0x94714b, 0x37443c, 0x54392a, 0x8a5a38], FRAMES = [0x7a5638, 0x2e221a, 0x2c211b, 0x3a2f28, 0x4a3223, 0x8a6a48, 0x9b7a50, 0x33261d];
const PAINT = [0x7e2f26, 0x35566c, 0x46603f, 0x96703a, 0xaea48c, 0x28303a, 0x5c2a26, 0x35605c], ROOFS = [0x3b4048, 0x51443a, 0x63605a, 0x34383d, 0x4a3b36, 0x585f5c];

/* ---------------- the kinds ---------------- metres: `len` half the ridge's length, `wide` half the width across it */
export const KINDS = {
  hall: { front: 0.72, len: [6.6, 8.8], wide: [4.1, 5.2], foot: [0.8, 1.6], base: 0, walls: [[3.0, 3.8]], mat: ['log', 'log', 'board'], pitch: [1.25, 1.5], lift: [0.35, 0.9], over: 0.95, bays: 2.6, lit: 0.8, porch: 0.6, stack: 0.35, louvre: 0.8, crest: [0, 1, 1, 2], dormer: 0 },
  house: { front: 0.6, len: [4.4, 6.2], wide: [3.3, 4.2], foot: [0.2, 0.6], base: 2.7, walls: [[2.4, 2.9]], mat: ['board', 'log', 'board', 'log'], pitch: [1.2, 1.55], lift: [0, 0.25], over: 0.75, bays: 2.1, lit: 0.62, porch: 0.35, stack: 1, louvre: 0, crest: [0, 2, 3, 3], dormer: 0.5, jetty: [0, 0.45] },
  tall: { front: 0.85, len: [4.6, 6.2], wide: [3.1, 3.7], foot: [0.2, 0.5], base: 2.8, walls: [[2.4, 2.7], [2.3, 2.6]], mat: ['board', 'log', 'board'], pitch: [1.35, 1.7], lift: [0, 0.2], over: 0.7, bays: 2.0, lit: 0.6, porch: 0.25, stack: 1, louvre: 0, crest: [0, 2, 3], dormer: 0.3, jetty: [0.25, 0.45] },
  store: { front: 1, len: [3.0, 3.8], wide: [2.5, 3.0], foot: [1.0, 1.3], base: 0, walls: [[2.1, 2.4], [1.9, 2.2]], mat: ['log', 'log'], pitch: [1.15, 1.4], lift: [0, 0.4], over: 0.8, bays: 3.2, lit: 0.1, porch: 0, stack: 0, louvre: 0, crest: [1, 2, 0], dormer: 0, jetty: [0.5, 0.7], posts: true },
  inn: { front: 0, len: [8.0, 9.6], wide: [4.6, 5.2], foot: [0.3, 0.6], base: 3.0, walls: [[2.7, 3.0]], mat: ['board', 'log'], pitch: [1.2, 1.4], lift: [0.2, 0.6], over: 0.85, bays: 2.1, lit: 0.95, porch: 1, stack: 2, louvre: 0, crest: [1, 0], dormer: 1, gallery: 1.5, sign: true },
  smithy: { front: 0, len: [5.0, 6.2], wide: [3.4, 3.9], foot: [0.2, 0.3], base: 2.9, walls: [], mat: ['board'], pitch: [1.05, 1.25], lift: [0, 0], over: 0.6, bays: 2.6, lit: 0.4, porch: 0, stack: 1, louvre: 0, crest: [3, 2], dormer: 0, forge: 3.4 },
  shed: { front: 0.5, len: [2.4, 3.4], wide: [1.7, 2.1], foot: [0.1, 0.2], base: 0, walls: [[2.2, 2.5]], mat: ['board', 'board', 'log'], pitch: [0.95, 1.25], lift: [0, 0], over: 0.4, bays: 9, lit: 0, porch: 0, stack: 0, louvre: 0, crest: [3], dormer: 0 },
};

/* ---------------- the sheet ----------------
   `spec` is what the caller says (mark-kit.js); whatever it leaves out is rolled from `seed`. `not` is the sheet of the house beside it, whose colours it does not wear */
export function plan(spec, not = null) {
  const r = stream(spec.seed ^ 0x1f3d5b79), k = KINDS[spec.kind] || KINDS.house, R = (a) => lerp(a[0], a[1], r()), pick = (a) => a[Math.min(a.length - 1, Math.floor(r() * a.length))], other = (n, mine) => { let i = Math.floor(r() * n) % n; if (not && i === not[mine]) i = (i + 1 + Math.floor(r() * (n - 1))) % n; return i; };
  const h = { ...spec, kind: spec.kind || 'house', K: k };
  const f = r(); h.front = spec.front === 'gable' ? 1 : spec.front === 'side' ? 0 : f < k.front ? 1 : 0;
  h.hx = R(k.len); h.hz = R(k.wide); if (spec.w) h[h.front ? 'hz' : 'hx'] = spec.w / 2; if (spec.d) h[h.front ? 'hx' : 'hz'] = spec.d / 2;
  h.up = spec.up !== undefined ? spec.up : R(k.foot); h.wood = spec.wood !== undefined ? spec.wood : other(WOODS.length, 'wood'); h.paint = spec.paint !== undefined ? spec.paint : other(PAINT.length, 'paint'); h.tile = other(ROOFS.length, 'tile'); h.rock = other(STONES.length, 'rock');
  h.cWood = WOODS[h.wood]; h.cFrame = FRAMES[h.wood]; h.cPaint = PAINT[h.paint]; h.cRoof = ROOFS[h.tile]; h.cStone = STONES[h.rock];
  h.wall = pick(k.mat); if (not && not.wall === h.wall && r() < 0.4) h.wall = h.wall === 'log' ? 'board' : 'log';
  /* its storeys, from the floor up: { y0, y1, hx, hz, mat } */
  h.st = []; let y = 0, j = 0; const jet = k.jetty ? R(k.jetty) : 0; if (k.base) { h.st.push({ y0: 0, y1: k.base, hx: h.hx, hz: h.hz, mat: 'rubble' }); y = k.base; }
  const n = spec.storeys ? Math.max(1, spec.storeys - (k.base ? 1 : 0)) : k.walls.length; if (k.walls.length) for (let i = 0; i < n; i++) { const t = R(k.walls[Math.min(i, k.walls.length - 1)]); if (h.st.length) j += i > 0 && k.base ? jet * 0.5 : jet; h.st.push({ y0: y, y1: y + t, hx: h.hx + j, hz: h.hz + j, mat: i && k.walls.length > 1 && r() < 0.5 ? (h.wall === 'log' ? 'board' : 'log') : h.wall }); y += t; }
  const top = h.st[h.st.length - 1]; h.E = y; h.rx = top.hx; h.rz = top.hz; h.over = k.over; h.end = k.over * 0.8 + 0.15; h.pitch = R(k.pitch); h.rise = h.rz * h.pitch; h.lift = spec.kind === 'shed' ? 0 : R(k.lift); if (h.lift < 0.12) h.lift = 0;
  h.crest = spec.crest !== undefined ? spec.crest : pick(k.crest); h.cover = spec.snow !== undefined ? spec.snow : lerp(0.62, 1.12, r()); h.deep = lerp(0.16, 0.34, r());
  /* the wall the door is in: how wide, and where the door is along it */
  h.fw = h.front ? h.hz : h.hx; h.dw = h.kind === 'hall' || h.kind === 'inn' ? 1.7 : h.kind === 'shed' ? 1.6 : 1.1; h.dh = h.kind === 'shed' ? 1.95 : h.kind === 'store' ? 1.8 : 2.28; h.opens = !!spec.opens;
  h.dx = spec.door !== undefined ? spec.door : h.kind === 'hall' || h.kind === 'store' || h.kind === 'shed' ? 0 : h.kind === 'smithy' ? -h.fw + 1.5 : (h.kind === 'inn' ? 0 : (r() < 0.5 ? -1 : 1) * h.fw * lerp(0.1, 0.45, r()));
  const p = r(); h.porch = (spec.porch !== undefined ? spec.porch : h.opens || p < k.porch) && !k.gallery && !k.forge && !k.posts ? lerp(1.2, 1.7, r()) : 0;
  h.gallery = k.gallery || 0; h.forge = k.forge || 0; h.posts = !!k.posts; h.sign = !!k.sign;
  /* chimneys: { at: 'ridge' | 'wall', ... } */
  h.stacks = []; { const m = k.stack >= 1 ? k.stack : r() < k.stack ? 1 : 0; for (let i = 0; i < m; i++) { const s = m > 1 ? (i ? 1 : -1) : h.front ? -1 : r() < 0.5 ? -1 : 1; if (h.kind === 'smithy') h.stacks.push({ x: h.hx - 1.5, z: h.hz * 0.15, r: 0.72, over: 1.5 }); else if (r() < 0.4 && !h.front && m < 2) h.stacks.push({ x: s * (h.hx + 0.42), z: -h.hz * 0.2, r: 0.62, over: 1.1, wall: s }); else h.stacks.push({ x: s * h.rx * lerp(0.45, 0.72, r()), z: (r() < 0.5 ? -1 : 1) * h.rz * 0.16, r: lerp(0.42, 0.55, r()), over: lerp(0.8, 1.4, r()) }); } }
  h.louvre = !h.stacks.length && r() < k.louvre; h.dorm = []; if (h.st.length > 0 && r() < k.dormer) { const m = h.rx > 7 ? 3 : h.rx > 5.2 ? 2 : 1, a = h.front ? (r() < 0.5 ? 0 : 2) : 0; for (let i = 0; i < m; i++) h.dorm.push({ x: m === 1 ? h.rx * lerp(-0.25, 0.25, r()) : lerp(-0.6, 0.6, i / (m - 1)) * h.rx, a }); }
  h.dorm = h.dorm.filter((d) => h.stacks.every((s) => s.wall || Math.abs(s.x - d.x) > 1.8 || (d.a ? -1 : 1) * s.z < 0)); h.smoke = spec.smoke !== undefined ? spec.smoke : r() < 0.42; h.lit = spec.lit !== undefined ? spec.lit : k.lit; h.bare = !!spec.bare; h.roll = r();
  /* its size on the ground: half its front, half its depth, and how far out of its front its steps, porch or gallery come */
  h.gw = (h.front ? h.rz + h.over : h.rx + h.end); h.gd = (h.front ? h.hx : h.hz); h.steps = h.posts ? 4 : Math.max(0, Math.round(h.up / 0.19)); h.fall = h.up; h.sill = h.posts ? 0 : Math.max(h.porch, h.gallery, h.forge) || 0.72; h.out = h.sill + h.steps * 0.34; h.top = h.E + h.rise + h.lift;
  return h;
}

/* ---------------- the roof's height ---------------- over the house's own floor, at a place in its own frame */
const sag = (h, x) => (h.lift ? h.lift * Math.pow(Math.min(1.15, Math.abs(x) / h.rx), 2.2) : 0);
export const roofY = (h, x, z) => h.E + h.rise * (1 - Math.abs(z) / h.rz) + sag(h, x) * clamp(1.15 - Math.abs(z) / h.rz * 0.6, 0.4, 1.15);

/* ---------------- raising it ---------------- */
/* what is drawn and what is solid, in a frame on a frame: `face(turn, z)` stands on a wall whose plane is z from the middle */
export class Kit {
  constructor(b, t) { this.b = b; this.t = t; this.S = []; this.tops = []; this.rounds = []; this.fires = []; this.smokes = []; this.lamps = []; this.fx = this.fz = 0; this.ft = 0; }
  home(h) { this.h = h; h.cs = Math.cos(h.a); h.sn = Math.sin(h.a); this.b.home(h); this.t.home(h); this.at(0, 0, 0); return this; }
  at(x, z, turn) { this.fx = x; this.fz = z; this.ft = turn; this.b.frame(x, z, turn); this.t.frame(x, z, turn); return this; }
  face(turn, off) { const c = [0, 1, 0, -1][turn], s = [1, 0, -1, 0][turn]; return this.at(c * off, s * off, turn); }
  /* a place of the frame one is in, in the house's own; and in the world */
  own(x, z) { const c = [1, 0, -1, 0][this.ft], s = [0, 1, 0, -1][this.ft]; return [this.fx + x * c + z * s, this.fz - x * s + z * c]; }
  world(x, y, z) { const [a, b] = this.own(x, z), h = this.h; return { x: h.x + a * h.cs + b * h.sn, y: h.F + y, z: h.z - a * h.sn + b * h.cs }; }
  /* solid: a box by its spans; and what holds one up there, level or by a function of the house's own frame */
  hard(x0, x1, y0, y1, z0, z1) { const [ax, az] = this.own(x0, z0), [bx, bz] = this.own(x1, z1), h = this.h, mx = (ax + bx) / 2, mz = (az + bz) / 2; this.S.push([h.x + mx * h.cs + mz * h.sn, h.z - mx * h.sn + mz * h.cs, Math.abs(bx - ax) / 2, Math.abs(bz - az) / 2, h.a, h.F + y0, h.F + y1]); return this; }
  hold(x0, x1, z0, z1, y) { const [ax, az] = this.own(x0, z0), [bx, bz] = this.own(x1, z1), h = this.h, mx = (ax + bx) / 2, mz = (az + bz) / 2, F = h.F; this.tops.push([h.x + mx * h.cs + mz * h.sn, h.z - mx * h.sn + mz * h.cs, Math.abs(bx - ax) / 2, Math.abs(bz - az) / 2, h.a, typeof y === 'function' ? (lx, lz) => F + y(mx + lx, mz + lz) : F + y]); return this; }
  round(x, z, r, y0, y1) { const p = this.world(x, 0, z); this.rounds.push([p.x, p.z, r, this.h.F + y0, this.h.F + y1]); return this; }
  /* drawn and solid at once */
  block(P, x0, x1, y0, y1, z0, z1, m, k) { P.box(x0, x1, y0, y1, z0, z1, m, k); this.hard(x0, x1, y0, y1, z0, z1); return this; }
}
const MAT = { rubble: M.rubble, log: M.log, board: M.board };

export function raise(K, h) {
  if (h.kind === 'hull') return hull(K, h); if (h.kind === 'tower') return tower(K, h);
  K.home(h); const { b, t } = K, r = stream(h.seed ^ 0x77e1a3), base = h.st[0], lo = h.lo;
  const ink = (P, st) => (st.mat === 'rubble' ? P.ink(h.cStone, M.rubble, 0.04) : P.ink(h.cWood, MAT[st.mat], 0.05));
  /* the foot it stands on, down into the ground: stone all round, or, of a store, eight posts with a flat stone on each, that no rat climbs */
  if (h.posts) { for (const x of [-1, 0, 1]) for (const z of [-1, 1]) { const px = x * (h.hx - 0.35), pz = z * (h.hz - 0.35); K.at(px, pz, 0); b.ink(h.cStone, M.rubble).box(-0.34, 0.34, lo, -0.42, -0.34, 0.34, ROUND | K_); b.ink(h.cStone, M.plain).box(-0.6, 0.6, -0.42, -0.26, -0.6, 0.6, 63); K.hard(-0.5, 0.5, lo, -0.26, -0.5, 0.5); } K.at(0, 0, 0); b.ink(h.cFrame, M.grain).box(-h.hx - 0.1, h.hx + 0.1, -0.26, 0, -h.hz - 0.1, h.hz + 0.1, 63); K.hard(-h.hx, h.hx, -0.26, 0, -h.hz, h.hz); }
  else { K.at(0, 0, 0); const q = 0.14; b.ink(h.cStone, M.rubble, 0.04).box(-h.hx - q, h.hx + q, lo, 0.12, -h.hz - q, h.hz + q, ROUND | K_ | T_, 0.7); K.hard(-h.hx - q, h.hx + q, lo - 0.5, 0.1, -h.hz - q, h.hz + q); }
  /* its walls, a storey and a face at a time */
  for (const [i, s] of h.st.entries()) {
    K.at(0, 0, 0); K.hard(-s.hx, s.hx, s.y0, s.y1, -s.hz, s.hz); const under = h.st[i - 1];
    if (under && s.hx > under.hx + 0.02) { b.ink(h.cFrame, M.grain).box(-s.hx - 0.05, s.hx + 0.05, s.y0 - 0.02, s.y0 + 0.2, -s.hz - 0.05, s.hz + 0.05, OUT | K_, 0.7); for (const f of [0, 1, 2, 3]) { K.face(f, f & 1 ? under.hx : under.hz); const W = f & 1 ? s.hz : s.hx, m = Math.round(W * 2 / 1.1); t.ink(h.cFrame, M.grain); for (let q = 0; q <= m; q++) { const x = lerp(-W + 0.12, W - 0.12, q / m); t.box(x - 0.09, x + 0.09, s.y0 - 0.22, s.y0, -0.05, (s.hx - under.hx) + 0.14, OUT, 0.7); } } }
    for (let f = 0; f < 4; f++) face(K, h, s, i, f, r, ink);
    /* the corners: posts, and of a log wall the ends of the logs, crossed */
    if (s.mat !== 'rubble') { K.at(0, 0, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) { const X = x * s.hx, Z = z * s.hz; if (s.mat === 'board') b.ink(h.cFrame, M.grain).box(X - 0.13, X + 0.13, s.y0, s.y1, Z - 0.13, Z + 0.13, ROUND | K_); else { t.ink(h.cWood, M.grain, 0.12); for (let y = s.y0 + 0.02, q = 0; y < s.y1 - 0.2; y += 0.36, q++) if (q & 1) t.box(Math.min(X, X + x * 0.34), Math.max(X, X + x * 0.34), y + 0.03, y + 0.33, Z - z * 0.2 - 0.13, Z - z * 0.2 + 0.13, 63, 0.8); else if (i < h.st.length - 1 || y + 0.36 < h.E - 0.17 - 0.34 * h.pitch) t.box(X - x * 0.2 - 0.13, X - x * 0.2 + 0.13, y + 0.03, y + 0.33, Math.min(Z, Z + z * 0.34), Math.max(Z, Z + z * 0.34), 63, 0.8); } } }
  }
  roof(K, h, r); for (const s of h.stacks) stack(K, h, s); if (h.louvre) louvre(K, h); for (const d of h.dorm) dormer(K, h, d);
  front(K, h, r); if (!h.bare) dress(K, h, r);
  return h;
}

/* one storey of one face: the wall with its openings cut in it, and what is in them */
function face(K, h, s, i, f, r, ink) {
  const { b, t } = K, W = f & 1 ? s.hz : s.hx, isF = f === h.front, back = f === ((h.front + 2) & 3), Z = f & 1 ? s.hx : s.hz; K.face(f, Z);
  const y0 = s.y0, y1 = s.y1, door = isF && i === 0, open = []; if (door) open.push({ x0: h.dx - h.dw / 2, x1: h.dx + h.dw / 2, y0: 0, y1: h.dh, door: true });
  const nb = Math.max(1, Math.floor(W * 2 / h.K.bays)), bw = W * 2 / nb, stone = s.mat === 'rubble', ww = stone ? 0.62 : lerp(0.7, 0.95, h.roll), wh = stone ? 0.8 : lerp(0.85, 1.15, h.roll), sill = y0 + (h.kind === 'hall' ? 1.45 : 1.05);
  for (let q = 0; q < nb; q++) { const x = -W + (q + 0.5) * bw, there = r(), on = r(), sl = Math.floor(8 + r() * 210), sh = r(); if (h.kind === 'store' || h.kind === 'shed' || there < (back ? 0.62 : isF ? 0.06 : 0.3)) continue; if (door && Math.abs(x - h.dx) < h.dw / 2 + ww / 2 + 0.35) continue; if (h.forge && isF && x > -h.hx + 3) continue; if (h.stacks.some((c) => c.wall && f === (c.wall > 0 ? 1 : 3))) continue;
    open.push({ x0: x - ww / 2, x1: x + ww / 2, y0: sill, y1: Math.min(sill + wh, y1 - 0.3), lit: on < h.lit, sl, shut: h.st.length > 1 && !stone && sh < 0.8, stone }); }
  open.sort((p, q) => p.x0 - q.x0); let x = -W; const fill = (x1) => { if (x1 > x + 0.001) { ink(b, s).F(x, x1, y0, y1, 0, 0.82, 1); } x = x1; };
  for (const o of open) { fill(o.x0); ink(b, s); if (o.y0 > y0) b.F(o.x0, o.x1, y0, o.y0, 0, 0.82, 0.92); if (o.y1 < y1) b.F(o.x0, o.x1, o.y1, y1, 0, 0.92, 1); x = o.x1; const d = -0.2; b.ink(h.cFrame, M.grain, 0.03).R(d, 0, o.y0, o.y1, o.x0, 0.5, 0.6).L(d, 0, o.y0, o.y1, o.x1, 0.5, 0.6).U(o.x0, o.x1, d, 0, o.y1, 0.45).T(o.x0, o.x1, d, 0, o.door ? 0.02 : o.y0, 0.7); if (o.door) leaf(K, h, o, d); else window_(K, h, o, d); }
  fill(W);
  if (!stone && s.mat === 'board') { b.ink(h.cFrame, M.grain).box(-W, W, y1 - 0.2, y1, 0, 0.09, F_ | U_ | T_).box(-W, W, y0, y0 + 0.2, 0, 0.1, F_ | T_ | U_); /* struts from the corners to the plate */ if (W > 2) for (const q of [-1, 1]) t.ink(h.cFrame, M.grain).beam(q * (W - 0.1), y0 + 0.9, 0.05, q * (W - 1.15), y1 - 0.15, 0.05, 0.09, 0.06); }
}
function window_(K, h, o, d) {
  const { b, t } = K; b.flag = o.lit ? o.sl : 0; b.ink(o.lit ? 0xffa040 : 0x0a0c10, o.lit ? M.window : M.pane, 0).F(o.x0, o.x1, o.y0, o.y1, d + 0.03); b.flag = 0;
  const c = o.stone ? h.cFrame : h.cFrame, w = 0.09; b.ink(c, M.grain, 0.03).box(o.x0 - w, o.x1 + w, o.y1, o.y1 + 0.12, 0, 0.07, OUT).box(o.x0 - w - 0.04, o.x1 + w + 0.04, o.y0 - 0.1, o.y0, 0, 0.14, OUT); for (const [p, q] of [[o.x0 - w, o.x0], [o.x1, o.x1 + w]]) b.box(p, q, o.y0, o.y1, 0, 0.06, ROUND);
  b.ink(SNOW, M.snow, 0).box(o.x0 - w - 0.02, o.x1 + w + 0.02, o.y0, o.y0 + 0.05, -0.12, 0.13, ROUND | T_, 0.95);
  const m = (o.x0 + o.x1) / 2, my = lerp(o.y0, o.y1, 0.56); t.ink(c, M.grain).F(m - 0.025, m + 0.025, o.y0, o.y1, d + 0.055, 0.7, 0.7).F(o.x0, o.x1, my - 0.025, my + 0.025, d + 0.055, 0.7, 0.7);
  if (o.shut) { const u = (o.x1 - o.x0) / 2 + 0.02; b.ink(h.cPaint, M.board, 0.08); for (const [p, q] of [[o.x0 - w - u, o.x0 - w], [o.x1 + w, o.x1 + w + u]]) b.box(p, q, o.y0, o.y1, 0.01, 0.06, F_ | L_ | R_ | T_ | U_, 0.85); }
}
/* the door's leaf. One that opens is carved and has a lamp by it and its step swept; the rest are plank and bar */
function leaf(K, h, o, d) {
  const { b, t } = K, { x0, x1, y1 } = o, w = h.opens ? 0.26 : 0.16, z = 0.125, m = (x0 + x1) / 2; b.ink(h.cPaint, M.board, 0.03).F(x0, x1, 0, y1, d + 0.02, 0.8, 0.95);
  b.ink(h.cFrame, h.opens || h.kind === 'hall' ? M.carved : M.grain, 0.03); for (const [p, q] of [[x0 - w, x0], [x1, x1 + w]]) b.box(p, q, 0, y1 + 0.02, 0, z, ROUND); b.box(x0 - w - 0.1, x1 + w + 0.1, y1, y1 + 0.26, 0, z + 0.05, OUT);
  t.ink(IRON, M.iron); for (const y of [0.35, y1 - 0.45]) t.F(x0 + 0.03, x1 - 0.03, y - 0.05, y + 0.05, d + 0.04); if (x1 - x0 > 1.4) t.ink(0x120e0a, M.plain).F(m - 0.012, m + 0.012, 0, y1, d + 0.035);
  if (h.opens) { t.ink(0x8a8d92, M.iron).box(m + 0.1, m + 0.24, 1.0, 1.14, d + 0.03, d + 0.1, OUT); const p = K.world(m + (x1 - x0) / 2 + w + 0.3, 2.0, 0.35); K.lamps.push(p); lantern(K, m + (x1 - x0) / 2 + w + 0.3, 2.0, 0.35); } else t.ink(h.cFrame, M.grain).box(x0 + 0.02, x1 - 0.02, 1.05, 1.2, d + 0.04, d + 0.11, OUT);
}
export function lantern(K, x, y, z) { const { b, t } = K; t.ink(IRON, M.iron).box(x - 0.03, x + 0.03, y + 0.34, y + 0.4, -0.02 - 0.0, z + 0.03, OUT).box(x - 0.015, x + 0.015, y + 0.2, y + 0.36, z - 0.015, z + 0.015, ROUND | K_).box(x - 0.12, x + 0.12, y + 0.16, y + 0.22, z - 0.12, z + 0.12, 63).box(x - 0.11, x + 0.11, y - 0.18, y - 0.13, z - 0.11, z + 0.11, 63); b.ink(0xffb050, M.fire, 0).box(x - 0.09, x + 0.09, y - 0.13, y + 0.16, z - 0.09, z + 0.09, 15); }

/* ---------------- the roof ----------------
   shingle on both slopes, boards carved at its ends, and the snow that lies on it: thick, its lower edge ragged, sometimes right down over the eaves */
function roof(K, h, r) {
  const { b, t } = K, X = h.rx + h.end, zE = h.rz + h.over, th = 0.17, n = h.lift ? 8 : 1, Y = (x, z) => roofY(h, x, z); K.at(0, 0, 0);
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const a = lerp(-X, X, i / n), c = lerp(-X, X, (i + 1) / n), q = (P, x0, x1, z0, z1, dy, k0 = 1, k1 = 1) => (s > 0 ? P.quad(x0, Y(x0, z1) + dy, z1, x1, Y(x1, z1) + dy, z1, x1, Y(x1, z0) + dy, z0, x0, Y(x0, z0) + dy, z0, k0, k1) : P.quad(x1, Y(x1, z1) + dy, -z1, x0, Y(x0, z1) + dy, -z1, x0, Y(x0, z0) + dy, -z0, x1, Y(x1, z0) + dy, -z0, k0, k1));
    b.ink(h.cRoof, M.shingle, 0.03); q(b, a, c, 0, zE, 0, 0.92, 1);
    /* its underside, seen from the street, and the edge of the eaves */
    b.ink(h.cFrame, M.grain, 0.03); const e = s * zE, w = s * (h.rz - 0.1); if (s > 0) b.quad(a, Y(a, w) - th, w, c, Y(c, w) - th, w, c, Y(c, e) - th, e, a, Y(a, e) - th, e, 0.42, 0.5).quad(a, Y(a, e) - th, e, c, Y(c, e) - th, e, c, Y(c, e), e, a, Y(a, e), e, 0.8, 0.9); else b.quad(c, Y(c, w) - th, w, a, Y(a, w) - th, w, a, Y(a, e) - th, e, c, Y(c, e) - th, e, 0.42, 0.5).quad(c, Y(c, e) - th, e, a, Y(a, e) - th, e, a, Y(a, e), e, c, Y(c, e), e, 0.8, 0.9); }
  /* rafters' feet under the eaves */
  t.ink(h.cFrame, M.grain); for (const s of [-1, 1]) for (let x = -h.rx + 0.3; x < h.rx; x += 1.15) t.beam(x, Y(x, h.rz) - th - 0.06, s * h.rz, x, Y(x, zE) - th - 0.06, s * (zE - 0.04), 0.06, 0.08);
  /* the gables: planks up to the ridge with a frame on them, a light high up in the bigger ones; the boards along their edges, carved, and what crowns them */
  for (const f of [1, 3]) { K.face(f, h.rx); const W = h.rz, top = h.rise + sag(h, h.rx) * 1.15, G = (x) => h.E + top * (1 - Math.abs(x) / W) - 0.05, sm = top > 4.2 && f === (h.front ? h.front : f) && h.kind !== 'store';
    b.ink(h.cWood, h.kind === 'smithy' ? M.board : M.board, 0.04); if (sm) { const q = 0.36, y0 = h.E + 0.95, y1 = y0 + 0.85; b.tri(-W, h.E, 0, -q, h.E, 0, -q, G(q), 0, 0.9, 1).tri(q, h.E, 0, W, h.E, 0, q, G(q), 0, 0.9, 1).F(-q, q, h.E, y0, 0).quad(-q, y1, 0, q, y1, 0, q, G(q), 0, -q, G(q), 0).tri(-q, G(q), 0, q, G(q), 0, 0, G(0), 0); const o = { x0: -q, x1: q, y0, y1, lit: ((h.seed >>> (f + 3)) & 3) < 3 * h.lit, sl: 40 + ((h.seed >>> 5) & 127) }; b.ink(h.cFrame, M.grain).R(-0.15, 0, y0, y1, -q, 0.5, 0.6).L(-0.15, 0, y0, y1, q, 0.5, 0.6).U(-q, q, -0.15, 0, y1, 0.45); window_(K, h, o, -0.15); } else b.tri(-W, h.E, 0, W, h.E, 0, 0, G(0), 0, 0.88, 1);
    b.ink(h.cFrame, M.grain).box(-W, W, h.E - 0.14, h.E + 0.1, 0, 0.12, F_ | T_ | U_); t.ink(h.cFrame, M.grain); if (top > 2.6) { const y = h.E + top * 0.62, x = W * 0.36; t.box(-x, x, y, y + 0.16, 0, 0.1, F_ | T_ | U_).box(-0.09, 0.09, y, G(0), 0, 0.09, ROUND); for (const s of [-1, 1]) t.beam(s * W * 0.55, h.E + 0.13, 0.05, s * W * 0.3, y, 0.05, 0.08, 0.07); }
    const Z = X - h.rx, e = (s, z, w) => Y(h.rx + z, z * 0 + w) - 0; b.ink(h.cFrame, M.carved, 0.03);
    for (const s of [-1, 1]) { const y0 = Y(X, zE), y1 = Y(X, 0), wd = 0.34, P = [[s * zE, y0 + 0.1], [0, y1 + 0.12], [0, y1 + 0.12 - wd * 1.25], [s * (zE - 0.02), y0 + 0.1 - wd]]; const q = (A, B, C, D, z) => b.quad(A[0], A[1], z, B[0], B[1], z, C[0], C[1], z, D[0], D[1], z, 0.9, 1); if (s > 0) { q(P[3], P[0], P[1], P[2], Z + 0.07); q(P[0], P[3], P[2], P[1], Z); } else { q(P[0], P[3], P[2], P[1], Z + 0.07); q(P[3], P[0], P[1], P[2], Z); } b.quad(...(s > 0 ? [P[0][0], P[0][1], Z + 0.07, P[0][0], P[0][1], Z, P[1][0], P[1][1], Z, P[1][0], P[1][1], Z + 0.07] : [P[1][0], P[1][1], Z + 0.07, P[1][0], P[1][1], Z, P[0][0], P[0][1], Z, P[0][0], P[0][1], Z + 0.07])); }
    crest(K, h, Y(X, 0), Z + 0.035, zE); }
  /* the snow */
  K.at(0, 0, 0); const m = Math.max(4, Math.round(X * 2 / 1.25)), c = h.cover; h.edge = [[], []];
  for (const [k, s] of [[0, -1], [1, 1]]) { let v = r(); for (let i = 0; i <= m; i++) { v = lerp(v, r(), 0.7); h.edge[k].push(c <= 0 ? 0 : Math.min(1.015, clamp(c + (v - 0.5) * (c > 1.02 ? 0.1 : 0.34), 0.12, 1.2))); }
    if (c <= 0) continue; b.ink(SNOW, M.snow, 0.015); const D = h.deep * Math.hypot(1, h.pitch), in_ = X - 0.12, pts = []; for (let i = 0; i <= m; i++) { const x = lerp(-in_, in_, i / m), e = h.edge[k][i] * zE, g = Math.max(0, e - 0.45); pts.push([[x, Y(x, 0) + D * 0.8, 0], [x, Y(x, g * 0.5) + D * (0.92 + 0.2 * ((i * 7) % 3) / 2), s * g * 0.5], [x, Y(x, g) + D * 0.95, s * g], [x, Y(x, e) + (h.edge[k][i] > 1 ? D * 0.35 : 0.03), s * e], [x, Y(x, Math.min(e, zE)) - (h.edge[k][i] > 1 ? 0.06 : 0), s * (h.edge[k][i] > 1 ? zE + 0.025 : e)]]); }
    for (let i = 0; i < m; i++) for (let q = 0; q < 4; q++) { if (q === 3 && h.edge[k][i] <= 1 && h.edge[k][i + 1] <= 1) continue; const A = pts[i], B = pts[i + 1]; if (s > 0) b.quad(...A[q + 1], ...B[q + 1], ...B[q], ...A[q], q > 1 ? 0.9 : 1, 1); else b.quad(...B[q + 1], ...A[q + 1], ...A[q], ...B[q], q > 1 ? 0.9 : 1, 1); }
    for (const i of [0, m]) { const A = pts[i], x = A[0][0], lo = (z) => Y(x, Math.abs(z)), fwd = (i === 0) === (s > 0); for (let q = 0; q < 3; q++) { const [p, o] = [A[q], A[q + 1]], a = [x, lo(p[2]), p[2]], d = [x, lo(o[2]), o[2]]; if (fwd) b.quad(...a, ...d, ...o, ...p, 0.85, 0.95); else b.quad(...d, ...a, ...p, ...o, 0.85, 0.95); } }
    /* ice along the eaves, where the snow comes right down */
    if (!h.bare) for (let i = 0; i < m * 4; i++) { const x = lerp(-in_, in_, (i + r()) / (m * 4)), L = r(); if (L < 0.45 || c < 0.8) continue; const l = (L - 0.4) * 1.5; t.ink(0xb9d6e8, M.ice, 0.1); const y = Y(x, zE) - 0.05, z = s * (zE - 0.03), w = 0.035 + l * 0.03; t.tri(x - w, y, z, x, y - l, z, x + w, y, z).tri(x, y, z - w, x, y - l, z, x, y, z + w); } }
  /* what holds one up on it: the snow where it lies, the shingle where it does not; and under that, boxes one within another, so that nobody walks into it from a wall's head or the hill */
  const D = h.deep * Math.hypot(1, h.pitch) * 0.95; h.roofAt = (x, z) => { const E = h.edge[z < 0 ? 0 : 1], u = clamp((x / (X - 0.12) + 1) / 2, 0, 1) * m, i = Math.min(m - 1, Math.floor(u)), e = lerp(E[i], E[i + 1], u - i) * zE, a = Math.abs(z); return Y(x, z) + (e > 0 ? D * clamp((e - a) / 0.45, 0, 1) : 0); };
  K.hold(-X, X, -zE, zE, h.roofAt); const N = clamp(Math.ceil(h.rise / 0.75), 3, 10); for (let i = 0; i < N; i++) { const q = h.rz * (1 - (i + 1) / N * 0.985); K.hard(-h.rx, h.rx, i ? h.E + h.rise * i / N : h.E - 0.1, h.E + h.rise * (i + 1) / N * 0.985 - 0.04, -q, q); }
}
/* what crowns a gable: 0 its boards crossed over, like horns; 1 the head of a beast; 2 a carved spike; 3 nothing but the boards' meeting */
function crest(K, h, y, z, zE) {
  const { b } = K, p = h.pitch, l = Math.hypot(1, p); b.ink(h.cFrame, M.grain, 0.03);
  if (h.crest === 0) for (const s of [-1, 1]) { const L = 1.5, x = s * L / l, dy = L * p / l; b.beam(-s * 0.1, y - 0.1, z + s * 0.05, x * 0.72, y + dy * 0.8, z + s * 0.05, 0.05, 0.14).beam(x * 0.72, y + dy * 0.8, z + s * 0.05, x * 0.86, y + dy * 1.25, z + s * 0.05, 0.045, 0.09); }
  else if (h.crest === 1) { const P = [[0, y - 0.3, z - 0.3], [0, y + 0.5, z + 0.1], [0, y + 1.05, z + 0.5], [0, y + 1.15, z + 0.95], [0, y + 0.92, z + 1.35]], R = [0.17, 0.15, 0.13, 0.17, 0.07]; for (let i = 0; i < 4; i++) b.beam(...P[i], ...P[i + 1], R[i], R[i] * 1.25); b.beam(0, y + 1.2, z + 0.85, 0, y + 1.62, z + 0.5, 0.05, 0.08).beam(0, y + 0.98, z + 0.9, 0, y + 0.74, z + 1.2, 0.07, 0.04); }
  else if (h.crest === 2) b.box(-0.09, 0.09, y - 0.9, y + 0.55, z - 0.02, z + 0.12, OUT).beam(0, y + 0.5, z + 0.05, 0, y + 1.25, z + 0.05, 0.05).box(-0.17, 0.17, y + 0.3, y + 0.5, z - 0.1, z + 0.2, 63);
}
/* a chimney of field stone, a slab over it on four stones, and snow on the slab */
function stack(K, h, s) {
  const { b } = K, y1 = Math.max(roofY(h, clamp(s.x, -h.rx, h.rx), 0), h.E + h.rise * 0.9) + s.over, y0 = s.wall ? h.lo : h.E + h.rise * (1 - (Math.abs(s.z) + s.r) / h.rz) - 0.5, q = s.r, c = h.cStone; K.at(s.x, s.z, 0);
  if (s.wall) { const m = h.st[0].y1; b.ink(c, M.rubble, 0.04).box(-q, q, h.lo, m + 0.4, -q * 1.7, q * 1.7, ROUND | K_, 0.7); K.hard(-q, q, h.lo, m + 0.4, -q * 1.7, q * 1.7); for (const f of [-1, 1]) { const A = [q, m + 0.4, f * q * 1.7], B = [-q, m + 0.4, f * q * 1.7], C = [-q, m + 1.3, f * q], D = [q, m + 1.3, f * q]; if (f > 0) b.quad(...B, ...A, ...D, ...C); else b.quad(...A, ...B, ...C, ...D); } b.box(-q, q, m + 0.4, y1, -q, q, ROUND | K_, 0.9); K.hard(-q, q, m + 0.4, y1, -q, q); }
  else { b.ink(c, M.rubble, 0.04).box(-q, q, y0, y1, -q, q, ROUND | K_, 0.85); K.hard(-q, q, y0, y1, -q, q); }
  b.ink(0x0c0b0b, M.plain, 0).T(-q, q, -q, q, y1 - 0.02); b.ink(c, M.rubble, 0.04); for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(x * q * 0.72 - 0.11, x * q * 0.72 + 0.11, y1, y1 + 0.24, z * q * 0.72 - 0.11, z * q * 0.72 + 0.11, ROUND | K_); b.ink(c, M.plain).box(-q - 0.12, q + 0.12, y1 + 0.24, y1 + 0.36, -q - 0.12, q + 0.12, 63); b.ink(SNOW, M.snow, 0).box(-q - 0.08, q + 0.08, y1 + 0.36, y1 + 0.52, -q - 0.08, q + 0.08, ROUND | K_ | T_, 0.92);
  K.hard(-q - 0.1, q + 0.1, y1, y1 + 0.5, -q - 0.1, q + 0.1); K.hold(-q - 0.1, q + 0.1, -q - 0.1, q + 0.1, y1 + 0.52); if (h.smoke) { const p = K.world(0, y1 + 0.2, 0); K.smokes.push({ ...p, k: h.kind === 'smithy' ? 0.8 : 0.45, dark: h.kind === 'smithy' ? 0.6 : 0 }); }
}
/* a hall has no chimney but a little roof on its ridge, that the smoke of its long fire goes out under */
function louvre(K, h) {
  const { b } = K, y = h.E + h.rise, w = 0.95, l = 1.5; K.at(0, 0, 0); b.ink(h.cFrame, M.grain); for (const x of [-l, l]) for (const z of [-w * 0.7, w * 0.7]) b.box(x - 0.08, x + 0.08, y - 1.1, y + 0.75, z - 0.08, z + 0.08, ROUND | K_);
  const e = w + 0.35, Y = (z) => y + 0.75 + (w - Math.abs(z)) * h.pitch * 0.8; for (const s of [-1, 1]) { const A = [-l - 0.4, Y(e), s * e], B = [l + 0.4, Y(e), s * e], C = [l + 0.4, Y(0), 0], D = [-l - 0.4, Y(0), 0], up = (p, d) => [p[0], p[1] + d, p[2]]; const q = (P, d, k) => (s > 0 ? P.quad(...up(A, d), ...up(B, d), ...up(C, d), ...up(D, d), k, k) : P.quad(...up(B, d), ...up(A, d), ...up(D, d), ...up(C, d), k, k)); b.ink(h.cRoof, M.shingle); q(b, 0, 1); b.ink(SNOW, M.snow, 0); q(b, 0.18, 1); if (s > 0) b.quad(...A, ...B, ...up(B, 0.18), ...up(A, 0.18), 0.9, 0.9); else b.quad(...B, ...A, ...up(A, 0.18), ...up(B, 0.18), 0.9, 0.9); }
  for (const s of [-1, 1]) { const x = s * (l + 0.4), q = [[x, Y(e), e], [x, Y(e), -e], [x, Y(0) + 0.18, 0]]; b.ink(h.cWood, M.board); if (s > 0) b.tri(...q[0], ...q[1], ...q[2]); else b.tri(...q[1], ...q[0], ...q[2]); }
  b.ink(0x140f0c, M.plain, 0).box(-l + 0.05, l - 0.05, y - 1.0, y + 0.5, -0.4, 0.4, 15); K.hard(-l, l, y - 0.6, Y(e) + 0.1, -w * 0.75, w * 0.75); K.hold(-l - 0.4, l + 0.4, -e, e, (x, z) => Y(z) + 0.18); if (h.smoke) K.smokes.push({ ...K.world(0, y + 0.9, 0), k: 0.55 });
}
/* a window in the roof, under a roof of its own */
function dormer(K, h, d) {
  const { b } = K, q = 0.72, s = d.a ? -1 : 1, zf = h.rz * 0.72, y0 = roofY(h, d.x, zf) - 0.1, y1 = y0 + 1.35, rise = 0.95, zb = Math.max(0.05, h.rz * (1 - (y1 + rise - h.E) / h.rise)), ze = Math.max(0.05, h.rz * (1 - (y1 - h.E) / h.rise)); if (y1 + rise > h.E + h.rise - 0.1) return;
  K.at(s * d.x * s, 0, d.a); const o = { x0: -0.36, x1: 0.36, y0: y0 + 0.38, y1: y0 + 1.2, lit: ((h.seed >>> 9) & 7) < 8 * h.lit, sl: 30 + ((h.seed >>> 4) & 127) }, D = 0.15; b.ink(h.cWood, M.board).F(-q, o.x0, y0 - 0.2, y1, zf).F(o.x1, q, y0 - 0.2, y1, zf).F(o.x0, o.x1, y0 - 0.2, o.y0, zf).F(o.x0, o.x1, o.y1, y1, zf).tri(-q, y1, zf, q, y1, zf, 0, y1 + rise, zf);
  for (const [x, f] of [[-q, -1], [q, 1]]) { const A = [x, y0 - 0.2, zf], B = [x, y1, zf], C = [x, y1, ze]; if (f > 0) b.tri(...A, ...C, ...B); else b.tri(...A, ...B, ...C); }
  { const save = K.fz; K.at(d.x, s * zf, d.a); window_(K, h, o, -D); b.ink(h.cFrame, M.grain).R(-D, 0, o.y0, o.y1, o.x0, 0.5).L(-D, 0, o.y0, o.y1, o.x1, 0.5).U(o.x0, o.x1, -D, 0, o.y1, 0.45); K.at(d.x, 0, d.a); }
  const e = q + 0.25, yE = y1 - 0.25 * rise / q, z1 = zf + 0.35, bz = (y) => Math.max(0.05, h.rz * (1 - (y - h.E) / h.rise)); for (const dy of [0, 0.2]) { b.ink(dy ? SNOW : h.cRoof, dy ? M.snow : M.shingle, 0.02); const k = dy ? 0.05 : 0; b.quad(e - k, yE + dy, z1 - k, e - k, yE + dy, bz(yE + dy), 0, y1 + rise + dy, bz(y1 + rise + dy), 0, y1 + rise + dy, z1 - k).quad(-e + k, yE + dy, bz(yE + dy), -e + k, yE + dy, z1 - k, 0, y1 + rise + dy, z1 - k, 0, y1 + rise + dy, bz(y1 + rise + dy)); if (dy) b.quad(e - k, yE, z1 - k, e - k, yE, bz(yE), e - k, yE + dy, bz(yE + dy), e - k, yE + dy, z1 - k, 0.9).quad(-e + k, yE, bz(yE), -e + k, yE, z1 - k, -e + k, yE + dy, z1 - k, -e + k, yE + dy, bz(yE + dy), 0.9).quad(0, y1 + rise, z1 - k, e - k, yE, z1 - k, e - k, yE + dy, z1 - k, 0, y1 + rise + dy, z1 - k, 0.9).quad(-e + k, yE, z1 - k, 0, y1 + rise, z1 - k, 0, y1 + rise + dy, z1 - k, -e + k, yE + dy, z1 - k, 0.9); }
  b.ink(h.cFrame, M.grain); for (const f of [-1, 1]) b.beam(f * e, yE - 0.06, z1 + 0.03, 0, y1 + rise - 0.06, z1 + 0.03, 0.05, 0.09); K.hard(-q, q, y0 - 0.2, y1, zb, zf); K.hold(-e, e, zb, z1, (x, z) => Math.max(roofY(h, x, z), y1 + rise + 0.2 - Math.abs(x - d.x) * rise / q));
}

/* ---------------- before the door ---------------- its steps; its porch, or the inn's gallery, or the forge */
function front(K, h, r) {
  const { b, t } = K, Z = h.front ? h.hx : h.hz, n = h.steps, g = Math.max(h.porch, h.gallery, h.forge); K.face(h.front, Z); const S = 0.34, rise = n ? h.fall / n : 0, w = h.kind === 'inn' ? 2.2 : h.dw / 2 + (h.porch ? 0.75 : 0.45), x = h.dx;
  if (h.posts) { /* the store's steps stand a stride off from it */ for (let i = 0; i < 4; i++) { const y = -h.fall + (4 - i) * h.fall / 5; b.ink(h.cStone, M.plain).box(x - 0.7, x + 0.7, h.lo, y, 0.35 + i * S, 0.35 + (i + 1) * S, ROUND | T_ | K_); K.hold(x - 0.7, x + 0.7, 0.35 + i * S, 0.35 + (i + 1) * S, y); if (y + h.fall > 0.6) K.hard(x - 0.7, x + 0.7, h.lo, y - 0.32, 0.35 + i * S, 0.35 + (i + 1) * S); } return; }
  if (h.gallery || h.forge) { const G = g, W = h.fw; /* a floor of stone the whole length of the front, one steps up to */ K.at(0, Z, 0); b.ink(h.cStone, M.block, 0.04).box(-W, W, h.lo, 0, 0, G, ROUND | T_, 0.75); K.hold(-W, W, 0, G, 0); K.hard(-W, W, h.lo, -0.06, 0, G - 0.02);
    for (let i = 1; i < n; i++) { const y = -rise * i, z0 = G + S * (i - 1); b.box(x - w, x + w, h.lo, y, z0, z0 + S, ROUND | T_, 0.8); K.hold(x - w, x + w, z0, z0 + S, y); }
    const m = Math.max(2, Math.round(W * 2 / 3.2)); for (let i = 0; i <= m; i++) { const px = lerp(-W + 0.15, W - 0.15, i / m), y1 = h.gallery ? h.E - (G - 0.17) * 0.34 - 0.16 : h.st[0].y1 + 0.35 - (G - 0.17) * 0.22 - 0.16; b.ink(h.cFrame, M.grain).box(px - 0.13, px + 0.13, 0, y1, G - 0.3, G - 0.04, ROUND | K_); K.hard(px - 0.13, px + 0.13, 0, y1, G - 0.3, G - 0.04); for (const s of [-1, 1]) if (px + s * 0.8 > -W && px + s * 0.8 < W) t.ink(h.cFrame, M.grain).beam(px, (h.gallery ? h.st[1].y0 : y1) - 0.9, G - 0.17, px + s * 0.75, (h.gallery ? h.st[1].y0 : y1) - 0.12, G - 0.17, 0.07); }
    if (h.gallery) { const y = h.st[1].y0; b.ink(h.cFrame, M.grain).box(-W, W, y - 0.16, y + 0.04, 0, G, OUT, 0.7); K.hold(-W, W, 0, G, y + 0.04); K.hard(-W, W, y - 0.16, y, 0.02, G); b.box(-W, W, y + 0.92, y + 1.04, G - 0.12, G, 63).box(-W, W, y + 0.2, y + 0.3, G - 0.1, G - 0.03, 63); K.hard(-W, W, y, y + 1.04, G - 0.12, G); for (const s of [-1, 1]) { b.box(s * W - 0.06, s * W + 0.06, y + 0.92, y + 1.04, 0, G, 63); K.hard(s * W - 0.06, s * W + 0.06, y, y + 1.04, 0, G); } t.ink(h.cPaint, M.carved); for (let px = -W + 0.3; px < W - 0.2; px += 0.42) t.box(px - 0.1, px + 0.1, y + 0.3, y + 0.92, G - 0.1, G - 0.065, F_ | K_); lean(K, h, -W - 0.1, W + 0.1, G + 0.45, h.E, 0.34); }
    else { lean(K, h, -W - 0.2, W + 0.2, G + 0.5, h.st[0].y1 + 0.35, 0.22); forge(K, h, G); } return; }
  if (!h.porch) { b.ink(h.cStone, M.plain, 0.05).box(x - w, x + w, h.lo, 0, 0, h.sill, ROUND | T_, 0.8); K.hold(x - w, x + w, 0, h.sill, 0); if (h.fall > 0.4) K.hard(x - w, x + w, h.lo, -0.3, 0, h.sill); }
  for (let i = 0; i < n; i++) { const y = -rise * (i + 1), z0 = h.sill + S * i, y_ = h.lo; if (i === n - 1) break; /* (the last is the ground's own) */ b.ink(h.cStone, M.plain, 0.05).box(x - w, x + w, y_, y, z0, z0 + S, ROUND | T_, 0.8); K.hold(x - w, x + w, z0, z0 + S, y); if (h.fall + y > 0.55) K.hard(x - w, x + w, y_, y - 0.3, z0, z0 + S); }
  if (h.porch) { const p = h.porch; b.ink(h.cStone, M.block, 0.04).box(x - w, x + w, h.lo, 0, 0, p, ROUND | T_, 0.8); K.hold(x - w, x + w, 0, p, 0); if (h.fall > 0.4) K.hard(x - w, x + w, h.lo, -0.3, 0, p); const yE = Math.min(2.65, h.E - 0.2), up = w * 1.1, a = w - 0.12; for (const s of [-1, 1]) { b.ink(h.cFrame, M.carved).box(x + s * a - 0.11, x + s * a + 0.11, 0, yE, p - 0.24, p - 0.02, ROUND | K_); K.hard(x + s * a - 0.11, x + s * a + 0.11, 0, yE, p - 0.24, p - 0.02); b.ink(h.cFrame, M.grain).beam(x + s * a, yE - 0.06, -0.1, x + s * a, yE - 0.06, p + 0.1, 0.09); }
    b.beam(x - a - 0.2, yE, p - 0.13, x + a + 0.2, yE, p - 0.13, 0.09, 0.1); const e = w + 0.35, z1 = p + 0.4, yy = yE - (e - w) * up / w; for (const dy of [0, 0.2]) { const k = dy ? 0.05 : 0; b.ink(dy ? SNOW : h.cRoof, dy ? M.snow : M.shingle, 0.02); b.quad(x + e - k, yy + dy, z1 - k, x + e - k, yy + dy, 0, x, yE + up + dy, 0, x, yE + up + dy, z1 - k).quad(x - e + k, yy + dy, 0, x - e + k, yy + dy, z1 - k, x, yE + up + dy, z1 - k, x, yE + up + dy, 0); if (dy) { b.quad(x, yE + up, z1 - k, x + e - k, yy, z1 - k, x + e - k, yy + dy, z1 - k, x, yE + up + dy, z1 - k, 0.9).quad(x - e + k, yy, z1 - k, x, yE + up, z1 - k, x, yE + up + dy, z1 - k, x - e + k, yy + dy, z1 - k, 0.9).R(0, z1 - k, yy, yy + dy, x + e - k, 0.9).L(0, z1 - k, yy, yy + dy, x - e + k, 0.9); } }
    b.ink(h.cFrame, M.carved); for (const s of [-1, 1]) b.beam(x + s * e, yy - 0.08, z1 + 0.03, x, yE + up - 0.06, z1 + 0.03, 0.05, 0.13); t.ink(h.cWood, M.board).tri(x - w, yE, p - 0.1, x + w, yE, p - 0.1, x, yE + up - 0.1, p - 0.1).tri(x + w, yE, p - 0.12, x - w, yE, p - 0.12, x, yE + up - 0.1, p - 0.12); K.hold(x - e, x + e, 0, z1, (lx, lz) => { const v = h.front ? -lz : lx; return yE + up + 0.2 - Math.abs(v - x) * up / w; }); K.hard(x - w * 0.5, x + w * 0.5, yE + 0.2, yE + up * 0.5, 0, z1 - 0.1); }
}
/* a roof leaning on the front wall, under snow */
function lean(K, h, x0, x1, out, y, slope) {
  const { b } = K, y1 = y - out * slope, D = 0.2; b.ink(h.cRoof, M.shingle).quad(x0, y1, out, x1, y1, out, x1, y, 0, x0, y, 0, 0.9, 1).ink(h.cFrame, M.grain).quad(x0, y - 0.14, 0, x1, y - 0.14, 0, x1, y1 - 0.14, out, x0, y1 - 0.14, out, 0.45, 0.5).F(x0, x1, y1 - 0.14, y1, out, 0.85, 0.9); b.quad(x1, y1 - 0.14, out, x1, y - 0.14, 0, x1, y, 0, x1, y1, out).quad(x0, y - 0.14, 0, x0, y1 - 0.14, out, x0, y1, out, x0, y, 0);
  b.ink(SNOW, M.snow, 0).quad(x0 + 0.05, y1 + D, out - 0.06, x1 - 0.05, y1 + D, out - 0.06, x1 - 0.05, y + D, 0, x0 + 0.05, y + D, 0).F(x0 + 0.05, x1 - 0.05, y1, y1 + D, out - 0.06, 0.9, 0.95).quad(x1 - 0.05, y1, out - 0.06, x1 - 0.05, y, 0, x1 - 0.05, y + D, 0, x1 - 0.05, y1 + D, out - 0.06, 0.9).quad(x0 + 0.05, y, 0, x0 + 0.05, y1, out - 0.06, x0 + 0.05, y1 + D, out - 0.06, x0 + 0.05, y + D, 0, 0.9);
  const Z = h.hz; K.hold(x0, x1, 0, out, (lx, lz) => y + D - (lz - Z) * slope); K.hard(x0 + 0.1, x1 - 0.1, y1 - 0.14, y1 + 0.1, 0.05, out - 0.05);
}
/* under the smithy's roof: a raised hearth with its coals and its hood, the anvil on its block, a trough, a rack of tools */
function forge(K, h, G) {
  const { b, t } = K, x = h.hx - 1.5; b.ink(h.cStone, M.rubble); K.block(b, x - 0.95, x + 0.95, 0, 0.82, 0.02, 1.25, OUT); b.ink(0xff7a24, M.fire, 0.05).T(x - 0.62, x + 0.62, 0.25, 1.0, 0.85); b.ink(h.cStone, M.rubble).box(x - 0.95, x - 0.62, 0.82, 1.0, 0.02, 1.25, OUT).box(x + 0.62, x + 0.95, 0.82, 1.0, 0.02, 1.25, OUT); b.ink(IRON, M.iron); { const y = 2.0, a = 0.95, c = 0.35, z = 1.2, q = 3.0; b.quad(x - a, y, z, x + a, y, z, x + c, q, 0.4, x - c, q, 0.4).quad(x + a, y, z, x + a, y, 0, x + c, q, 0, x + c, q, 0.4).quad(x - a, y, 0, x - a, y, z, x - c, q, 0.4, x - c, q, 0); }
  K.fires.push({ ...K.world(x, 0.95, 0.62), r: 0.5 }); b.ink(0x4a3524, M.grain).drum(x - 2.0, 0, 1.5, 0.3, 0.27, 0.55, 8); b.ink(0x3a3d42, M.iron).box(x - 2.28, x - 1.76, 0.55, 0.72, 1.4, 1.6, 63).box(x - 2.4, x - 1.62, 0.72, 0.88, 1.36, 1.64, 63); K.hard(x - 2.35, x - 1.7, 0, 0.88, 1.2, 1.8); K.hold(x - 2.35, x - 1.7, 1.2, 1.8, 0.88);
  t.ink(h.cFrame, M.grain).box(x - 3.6, x - 2.9, 0, 0.5, 0.1, 0.75, OUT); K.hard(x - 3.6, x - 2.9, 0, 0.5, 0.1, 0.75); t.ink(0x2a3b46, M.plain).T(x - 3.52, x - 2.98, 0.18, 0.67, 0.52); t.ink(IRON, M.iron).box(x - 3.7, x - 1.4, 1.62, 1.68, 0.02, 0.07, OUT); for (let i = 0; i < 6; i++) t.box(x - 3.6 + i * 0.4, x - 3.56 + i * 0.4, 1.0 + (i % 3) * 0.12, 1.64, 0.05, 0.09, OUT);
}

/* how far below the floor the ground is, half a metre out from the wall: on a slope it is not the same all round */
const down = (K, h, x) => { if (!h.ground) return -h.up; const p = K.world(x, 0, 0.5); return h.ground(p.x, p.z) - h.F; };
/* ---------------- what a household puts out ---------------- by its door and along its walls: rolled, and never in the way of the door */
function dress(K, h, r) {
  const { t } = K, Z = h.front ? h.hx : h.hz, W = h.fw, small = h.kind === 'shed' || h.kind === 'store'; const clear = (x, w) => Math.abs(x - h.dx) > h.dw / 2 + (h.porch ? 0.9 : 0.5) + w;
  if (h.sign) { K.face(h.front, Z); const x = h.dx + 1.9, z = h.gallery + 0.1; t.ink(IRON, M.iron).box(x - 0.04, x + 0.04, h.st[1].y0 - 0.42, h.st[1].y0 - 0.34, z - 0.3, z + 1.0, 63); t.ink(h.cPaint, M.grain).box(x - 0.05, x + 0.05, h.st[1].y0 - 1.2, h.st[1].y0 - 0.5, z + 0.1, z + 0.95, 63); t.ink(0xd8b25a, M.plain).box(x - 0.07, x + 0.07, h.st[1].y0 - 1.0, h.st[1].y0 - 0.7, z + 0.35, z + 0.7, 63); }
  if (!h.gallery && !h.forge && !h.posts) { K.face(h.front, Z); for (const s of [-1, 1]) { const x = h.dx + s * lerp(h.dw / 2 + 1.0, W, r()), k = r(); if (Math.abs(x) > W - 0.5 || !clear(x, 0.55) || k < 0.3) continue; thing(K, small ? ['barrel', 'sacks', 'skis'][Math.floor(r() * 3)] : ['bench', 'barrel', 'skis', 'shield', 'sacks', 'sledge'][Math.floor(r() * 6)], x, down(K, h, x), 0.18, r); } }
  if (h.kind === 'hall' && h.front) { K.face(h.front, Z); for (const s of [-1, 1]) if (r() < 0.7) thing(K, 'shield', s * lerp(1.7, 2.4, r()), 0, 0, r); if (r() < 0.5) thing(K, 'antlers', 0, h.dh + 0.75, 0.05, r); }
  /* firewood under the eaves of a side */
  if (!h.posts && h.kind !== 'shed') { const f = h.front ? (r() < 0.5 ? 0 : 2) : r() < 0.5 ? 1 : 3; if (!h.stacks.some((c) => c.wall && f === (c.wall > 0 ? 1 : 3))) { K.face(f, f & 1 ? h.hx : h.hz); if (r() < 0.75) { const x = (f & 1 ? h.hz : h.hx) * lerp(-0.4, 0.4, r()); thing(K, 'logs', x, down(K, h, x), 0.16, r); } } }
}

/* ---------------- a ship turned over and lived in ---------------- its keel along x; `len` and `wide` half, `tall` from its walls' head to the keel */
function hull(K, h) {
  K.home(h); const { b, t } = K, r = stream(h.seed ^ 0x3c1f), { hx: l, hz: w } = h, H = h.tall, N = 16, Q = 7, y0 = h.E, B = (u) => w * (1 - Math.abs(u) ** 2.3) + 0.12, T = (u) => H * (1.1 - 0.4 * Math.abs(u) ** 2.4), rake = (u) => 0.9 * Math.abs(u) ** 4;
  const pt = (u, k, s, d = 0) => { const a = k * PI / 2; return [u * l * (1 + d * 0.02), y0 + rake(u) * (1 - k) + Math.sin(a) * (T(u) + d) , s * Math.cos(a) * (B(u) + d)]; };
  /* stone walls under it, in to the hull's own line */
  b.ink(h.cStone, M.rubble, 0.04); for (const s of [-1, 1]) for (let i = 1; i < N - 1; i++) { const a = -1 + 2 * i / N, c = -1 + 2 * (i + 1) / N, za = s * (B(a) - 0.25), zc = s * (B(c) - 0.25), xa = a * l * 0.97, xc = c * l * 0.97; if (s > 0) b.quad(xa, h.lo, za, xc, h.lo, zc, xc, y0 + 0.3, zc, xa, y0 + 0.3, za, 0.75, 0.9); else b.quad(xc, h.lo, zc, xa, h.lo, za, xa, y0 + 0.3, za, xc, y0 + 0.3, zc, 0.75, 0.9); K.at(0, 0, 0); const z = Math.min(B(a), B(c)) - 0.25; if (z > 0.3 && s > 0) K.hard(xa, xc, h.lo, y0 + 0.4, -z, z); }
  for (const s of [-1, 1]) { const u = 1 - 2 / N, x = s * u * l * 0.97, z = B(u) - 0.25; if (s > 0) b.quad(x, h.lo, z, x, h.lo, -z, x, y0 + 0.5, -z, x, y0 + 0.5, z, 0.75, 0.9); else b.quad(x, h.lo, -z, x, h.lo, z, x, y0 + 0.5, z, x, y0 + 0.5, -z, 0.75, 0.9); }
  /* her planking, tarred, a strake or two painted; and the snow along her keel */
  const cv = [], c = h.cover; for (let i = 0; i <= N; i++) cv.push(clamp(1 - c * 0.62 + (r() - 0.5) * 0.12, 0.25, 0.95));
  for (let i = 0; i < N; i++) { const a = -1 + 2 * i / N, d = -1 + 2 * (i + 1) / N; for (const s of [-1, 1]) for (let k = 0; k < Q; k++) { const A = pt(a, k / Q, s), Bx = pt(d, k / Q, s), C = pt(d, (k + 1) / Q, s), D = pt(a, (k + 1) / Q, s); b.ink(k === 1 && h.roll < 0.6 ? h.cPaint : h.cWood, M.grain, 0.14); if (s > 0) b.quad(...A, ...Bx, ...C, ...D, 0.8, 1); else b.quad(...Bx, ...A, ...D, ...C, 0.8, 1); }
    if (c > 0) for (const s of [-1, 1]) { const e0 = cv[i], e1 = cv[i + 1]; b.ink(SNOW, M.snow, 0.01); for (let q = 0; q < 3; q++) { const f = (e, v) => lerp(e, 1, v / 3), g = (v) => (v ? 0.2 : 0.02), A = pt(a, f(e0, q), s, g(q)), Bx = pt(d, f(e1, q), s, g(q)), C = pt(d, f(e1, q + 1), s, 0.2), D = pt(a, f(e0, q + 1), s, 0.2); if (s > 0) b.quad(...A, ...Bx, ...C, ...D, 0.94, 1); else b.quad(...Bx, ...A, ...D, ...C, 0.94, 1); } } }
  /* her gunwale, her keel and her stems */
  b.ink(h.cFrame, M.grain); for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const A = pt(-1 + 2 * i / N, 0, s), C = pt(-1 + 2 * (i + 1) / N, 0, s); b.beam(...A, ...C, 0.1, 0.13); } for (let i = 0; i < N; i++) { const A = pt(-1 + 2 * i / N, 1, 1), C = pt(-1 + 2 * (i + 1) / N, 1, 1); if (c <= 0 || i < 2 || i > N - 3) b.beam(A[0], A[1] + 0.05, 0, C[0], C[1] + 0.05, 0, 0.09, 0.2); }
  for (const s of [-1, 1]) { const A = pt(s, 0, 1), C = pt(s, 1, 1); b.beam(A[0], A[1] - 0.2, 0, C[0] + s * 0.3, C[1] + 0.2, 0, 0.13, 0.16).beam(C[0] + s * 0.3, C[1] + 0.1, 0, C[0] + s * 0.95, C[1] - 0.75, 0, 0.1, 0.12); }
  const dome = (x, z) => { const u = clamp(x / l, -0.995, 0.995), q = clamp(Math.abs(z) / B(u), 0, 1); return y0 + rake(u) * (1 - Math.sqrt(1 - q * q)) + T(u) * Math.sqrt(Math.max(0, 1 - q * q)) + (c > 0 ? 0.18 : 0); }; h.roofAt = dome; K.at(0, 0, 0); const f0 = K.tops.length; K.hold(-l, l, -w, w, (x, z) => (Math.abs(z) > B(clamp(x / l, -1, 1)) ? -1e9 : dome(x, z)));
  for (let i = 1; i < N - 1; i++) { const a = -1 + 2 * i / N, d = -1 + 2 * (i + 1) / N, u = Math.max(Math.abs(a), Math.abs(d)); for (let k = 0; k < 6; k++) { const q = (k + 1) / 6, z = B(u) * Math.sqrt(1 - q * q * 0.97) - 0.05; if (z > 0.15) K.hard(a * l, d * l, y0 + T(u) * k / 6, y0 + T(u) * q - 0.05, -z, z); } }
  /* the door, in a porch let into her side, and two windows; a chimney through her planking */
  const p = B(h.dx / l), D = 1.0, W = h.dw / 2 + 0.35, yE = 2.55, up = 1.0; K.at(h.dx, p + D - 0.35, 0); const z1 = 0, zb = -D - 1.1; b.ink(h.cWood, M.board).F(-W, -h.dw / 2, 0, yE, z1).F(h.dw / 2, W, 0, yE, z1).F(-h.dw / 2, h.dw / 2, h.dh, yE, z1).tri(-W, yE, z1, W, yE, z1, 0, yE + up, z1).L(zb, z1, h.lo, yE, -W).R(zb, z1, h.lo, yE, W); b.ink(h.cFrame, M.grain).R(-0.2, 0, 0, h.dh, -h.dw / 2, 0.5).L(-0.2, 0, 0, h.dh, h.dw / 2, 0.5).U(-h.dw / 2, h.dw / 2, -0.2, 0, h.dh, 0.4); leaf(K, { ...h }, { x0: -h.dw / 2, x1: h.dw / 2, y1: h.dh }, -0.2); K.hard(-W, W, h.lo, yE, zb, z1);
  { const e = W + 0.3, y = yE - 0.3 * up / W; for (const dy of [0, 0.18]) { b.ink(dy ? SNOW : h.cRoof, dy ? M.snow : M.shingle, 0.02).quad(e, y + dy, 0.35, e, y + dy, zb - 0.6, 0, yE + up + dy, zb - 0.6, 0, yE + up + dy, 0.35).quad(-e, y + dy, zb - 0.6, -e, y + dy, 0.35, 0, yE + up + dy, 0.35, 0, yE + up + dy, zb - 0.6); if (dy) b.quad(0, yE + up, 0.35, e, y, 0.35, e, y + dy, 0.35, 0, yE + up + dy, 0.35, 0.9).quad(-e, y, 0.35, 0, yE + up, 0.35, 0, yE + up + dy, 0.35, -e, y + dy, 0.35, 0.9); } b.ink(h.cFrame, M.carved); for (const s of [-1, 1]) b.beam(s * e, y - 0.05, 0.36, 0, yE + up - 0.05, 0.36, 0.05, 0.11); K.hold(-e, e, zb, 0.35, (lx) => yE + up + 0.18 - Math.abs(lx - h.dx) * up / W); }
  { const n = h.steps, S = 0.34, q = h.fall / Math.max(1, n); b.ink(h.cStone, M.plain); for (let i = 0; i < n - 1; i++) { b.box(-W, W, h.lo, -q * i, S * i, S * (i + 1), ROUND | T_, 0.8); K.hold(-W, W, S * i, S * (i + 1), -q * i); if (h.fall - q * i > 0.6) K.hard(-W, W, h.lo, -q * i - 0.3, S * i, S * (i + 1)); } if (n < 2) { b.box(-W, W, h.lo, 0, 0, S, ROUND | T_, 0.8); K.hold(-W, W, 0, S, 0); } }
  if (h.smoke !== null) { const x = -h.dx || l * 0.4, y = dome(x, 0.4); K.at(clamp(x, -l * 0.6, l * 0.6), 0.5, 0); b.ink(h.cStone, M.rubble).box(-0.42, 0.42, y - 1, y + 1.3, -0.42, 0.42, ROUND | K_ | T_); b.ink(SNOW, M.snow, 0).box(-0.36, 0.36, y + 1.3, y + 1.4, -0.36, -0.1, ROUND | T_); K.hard(-0.42, 0.42, y - 1, y + 1.3, -0.42, 0.42); if (h.smoke) K.smokes.push({ ...K.world(0, y + 1.4, 0), k: 0.45 }); }
  for (const s of [-1, 1]) { const x = clamp(h.dx + s * 3.0, -l * 0.72, l * 0.72); if (Math.abs(x - h.dx) < 1.6) continue; const lit = r() < h.lit, z = B(x / l); K.at(x, z, 0); b.ink(h.cFrame, M.grain).box(-0.5, 0.5, y0 + 0.25, y0 + 1.25, -0.9, 0.06, ROUND | T_); b.flag = 60 + (h.seed & 127); b.ink(lit ? 0xffa040 : 0x0a0c10, lit ? M.window : M.pane, 0).F(-0.36, 0.36, y0 + 0.38, y0 + 1.1, 0.07); b.flag = 0; t.ink(h.cFrame, M.grain).F(-0.03, 0.03, y0 + 0.38, y0 + 1.1, 0.085).F(-0.36, 0.36, y0 + 0.72, y0 + 0.77, 0.085); b.ink(SNOW, M.snow, 0).box(-0.5, 0.5, y0 + 1.25, y0 + 1.35, -0.8, 0.06, ROUND | T_); }
  if (!h.bare) { K.at(0, B(0) , 0); const s = h.dx > 0 ? -1 : 1; K.at(clamp(h.dx + s * 2.6, -l * 0.6, l * 0.6), B(0) + 0.05, 0); thing(K, ['barrel', 'nets', 'sacks'][Math.floor(r() * 3)], 0, down(K, h, 0), 0.1, r); }
  return h;
}

/* ---------------- a watch tower ---------------- round, of black stone, a room of planks hung out round its head, and a roof like a hat */
function tower(K, h) {
  K.home(h); K.at(0, 0, 0); const { b, t } = K, r = stream(h.seed ^ 0x51), n = 14, R = h.hx, H = h.tall, q = R + 0.75, h2 = 3.1, cone = R * 2.6, E = R + 1.45; b.ink(h.cStone, M.block, 0.03).drum(0, h.lo, 0, R * 1.12, R * 1.03, H * 0.35 - h.lo, n, false, 0.7).drum(0, H * 0.35, 0, R * 1.03, R, H * 0.65, n, false, 0.94).ink(h.cStone, M.plain).drum(0, H * 0.35 - 0.12, 0, R * 1.09, R * 1.03, 0.3, n, false);
  b.ink(h.cFrame, M.grain).drum(0, H - 0.5, 0, R, q, 0.5, n, false, 0.45).ink(h.cWood, M.board).drum(0, H, 0, q, q, h2, n, false, 0.9).ink(h.cFrame, M.grain).drum(0, H - 0.05, 0, q + 0.08, q + 0.08, 0.25, n).drum(0, H + 1.05, 0, q + 0.06, q + 0.06, 0.16, n, false);
  t.ink(h.cFrame, M.grain); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * PI * 2, c = Math.cos(a), s = Math.sin(a); t.beam(c * R * 0.98, H - 1.7, s * R * 0.98, c * q * 0.96, H - 0.1, s * q * 0.96, 0.1); }
  b.ink(h.cFrame, M.grain).drum(0, H + h2 - 0.25, 0, q, E, 0.05, n, false, 0.4); b.ink(h.cRoof, M.shingle).drum(0, H + h2 - 0.2, 0, E, 0, cone, n, false); b.ink(h.cFrame, M.grain).beam(0, H + h2 + cone - 0.8, 0, 0, H + h2 + cone + 1.1, 0, 0.09); if (h.cover > 0) { const e = clamp(h.cover, 0.4, 0.96); b.ink(SNOW, M.snow, 0.01).drum(0, H + h2 - 0.2 + cone * (1 - e) + 0.16, 0, E * e, 0, cone * e, n, false, 0.97).drum(0, H + h2 - 0.2 + cone * (1 - e) - 0.02, 0, E * e + 0.01, E * e, 0.18, n, false, 0.9); }
  /* its lights: slits up the stone, and openings all round the head */
  for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * PI * 2, u = q * Math.cos(PI / n) + 0.01, lit = r() < 0.6; ring(b, a, u, 0.42, H + 1.3, H + 2.4, lit, 20 + r() * 200); if (i % 3 === 0) { const y = 3 + ((i / 3) * H * 0.23) % (H - 6); ring(b, a, R * (y < H * 0.35 ? 1.12 - 0.09 * y / (H * 0.35) : 1.03 - 0.03 * (y - H * 0.35) / (H * 0.65)) * Math.cos(PI / n) + 0.03, 0.2, y, y + 1.5, r() < 0.7, 20 + r() * 200); } }
  for (const [r0, y0, y1] of [[R * 1.08, h.lo - 0.5, H * 0.35], [R * 1.01, H * 0.35, H], [q, H - 0.1, H + h2]]) K.round(0, 0, r0, y0, y1); for (let i = 0; i < 5; i++) K.round(0, 0, E * (1 - (i + 1) / 5 * 0.97), H + h2 - 0.2 + cone * i / 5, H + h2 - 0.2 + cone * (i + 1) / 5 - 0.1); h.roofAt = (x, z) => H + h2 + cone * (1 - Math.hypot(x, z) / E); K.hold(-E, E, -E, E, (x, z) => (Math.hypot(x, z) > E ? -1e9 : h.roofAt(x, z)));
  /* its door */
  K.at(0, R * 1.09, 0); b.ink(h.cStone, M.rubble).box(-1.0, -0.62, h.lo, 2.5, -0.6, 0.35, ROUND | T_).box(0.62, 1.0, h.lo, 2.5, -0.6, 0.35, ROUND | T_).box(-1.0, 1.0, 2.2, 2.8, -0.6, 0.35, OUT); leaf(K, h, { x0: -0.6, x1: 0.6, y1: 2.1 }, 0.05); K.hard(-1.0, 1.0, h.lo, 2.8, -0.6, 0.35); b.ink(h.cStone, M.plain).box(-1.0, 1.0, h.lo, 0, 0.35, 1.0, ROUND | T_); K.hold(-1, 1, 0.35, 1.0, 0); return h;
}
function ring(b, a, u, w, y0, y1, lit, sl) { const c = Math.cos(a), s = Math.sin(a), X = c * u, Z = s * u, dx = -s * w, dz = c * w; b.flag = lit ? Math.floor(sl) : 0; b.ink(lit ? 0xffa040 : 0x0a0c10, lit ? M.window : M.pane, 0).quad(X + dx, y0, Z + dz, X - dx, y0, Z - dz, X - dx, y1, Z - dz, X + dx, y1, Z + dz); b.flag = 0; }

/* the sheets of the two that are not halls */
export function oddPlan(spec) {
  const r = stream(spec.seed ^ 0x6d2b), h = { ...spec, front: 0, wood: Math.floor(r() * WOODS.length), rock: Math.floor(r() * STONES.length), paint: Math.floor(r() * PAINT.length), tile: Math.floor(r() * ROOFS.length), opens: !!spec.opens, bare: !!spec.bare, stacks: [], dorm: [], st: [], porch: 0, dw: 1.1, dh: 2.1, roll: r(), cover: spec.snow !== undefined ? spec.snow : lerp(0.6, 1, r()) };
  h.cWood = [0x2f2722, 0x3a302a, 0x46382e, 0x52493f][Math.floor(r() * 4)]; h.cFrame = 0x2a211b; h.cPaint = PAINT[h.paint]; h.cRoof = ROOFS[h.tile]; h.cStone = STONES[h.rock]; h.smoke = spec.smoke !== undefined ? spec.smoke : r() < 0.45; h.lit = spec.lit !== undefined ? spec.lit : 0.7;
  if (h.kind === 'tower') { h.hx = h.hz = spec.w ? spec.w / 2 : lerp(3.6, 5, r()); h.tall = spec.tall || lerp(16, 24, r()); h.up = 0.3; h.cStone = 0x4b4f57; h.cWood = WOODS[h.wood]; h.cFrame = FRAMES[h.wood]; h.steps = 1; h.gw = h.gd = h.hx + 1.5; h.out = 1; h.fall = h.up; h.E = h.tall; h.top = h.tall + 3 + h.hx * 2.6; h.dx = 0; h.fw = h.hx; return h; }
  h.hx = spec.w ? spec.w / 2 : lerp(7, 11, r()); h.hz = spec.d ? spec.d / 2 : lerp(2.9, 3.9, r()); h.tall = spec.tall || lerp(3.2, 4.4, r()); h.up = spec.up !== undefined ? spec.up : lerp(0.2, 0.6, r()); h.E = lerp(0.9, 1.5, r()); h.dx = spec.door !== undefined ? spec.door : (r() < 0.5 ? -1 : 1) * h.hx * lerp(0.05, 0.3, r()); h.steps = Math.max(1, Math.round(h.up / 0.19)); h.gw = h.hx + 1; h.gd = h.hz; h.fall = h.up; h.out = 1.2 + h.steps * 0.34; h.top = h.E + h.tall * 1.1; h.fw = h.hx; return h;
}
