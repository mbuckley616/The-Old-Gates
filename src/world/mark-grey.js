/* global THREE */
/* The Mark's grey stand-ins (Session 4008): everything the region will hold, as plain blocks where it will stand, so that every view of it is whole from the first day. Each is
   taken down by the piece that builds it for real: the piece's row names it in `replaces`. NO PIECE EDITS THIS FILE.
   A stand-in is solid where it is drawn solid, or nearly: roofs, ships and ice are looked at only. All the city's stairs, bridges and terraces can be walked, on the numbers a piece
   will build to (`STAIRS`, `BRIDGES`, `QUAY`, world/mark-plan.js). `greyMesh(id)` hands a piece the same shape with nothing solid in it, to be its own far shape until it has a better.
   In here a thing's own x is along the strait, inward, and its own z is north (`mid`) */
import { lerp, rng } from '../core/util.js';
import * as Land from './land.js';
import * as L from './mark-plan.js';
import { Grey as Blocks } from './coast-grey.js';

const P = Math.PI, C = { log: 0x3a2a20, log2: 0x4a372a, shingle: 0x2b2c30, shingle2: 0x35343a, stone: 0x54565a, dark: 0x3b3d42, black: 0x25272b, snow: 0xdfe7f0, plank: 0x6d5a45, rope: 0x8a7a5e, iron: 0x2a2b2e, red: 0x7e2a20, bone: 0xd8d0bc, hide: 0x7a5c40, gate: 0x7c7f88, gate2: 0x9a9ea8, fire: 0xffa040 }, RIVER = 0xbfdcec;
const ground = (x, z) => Land.heightAt(x, z), K = L.CITY, X = K.street;
const _v = new THREE.Vector3();
class Grey extends Blocks {
  /* a fire that burns: it lights, and it warms one who is cold (game/coldland.js) */
  burn(x, y, z, r) { if (this.zone) { _v.set(x, y, z).applyMatrix4(this.m); (this.fires || (this.fires = [])).push({ x: _v.x, y: _v.y, z: _v.z, r }); } return this; }
  /* the place s metres in and w metres to the left of the line, at height y */
  mid(s, w, y = 0, a = 0) { const p = L.on(s, w); return this.at(p[0], y, p[1], L.YAW + a); }
  /* a slope to walk, rising along its own z (or x, with `end`): its middle, half sizes, and its height at either end */
  slope(x, z, hx, hz, y0, y1, end) { if (this.zone) { _v.set(x, 0, z).applyMatrix4(this.m); this.zone.floor(_v.x, _v.z, hx, hz, this.turn, end ? (lx) => lerp(y0, y1, (lx + hx) / 2 / hx) : (lx, lz) => lerp(y0, y1, (lz + hz) / 2 / hz)); } return this; }
  /* a hull turned over, lying along its own x */
  hull(l, w, h) { if (this.zone) for (const [a, b] of [[0, 1], [-0.5, 0.8], [0.5, 0.8]]) { _v.set(a * l, 0, 0).applyMatrix4(this.m); this.zone.box(_v.x, _v.z, l * 0.32, w * b * 0.9, this.turn, _v.y - 2, _v.y + h * 0.9); } }
}

/* a timber hall: a stone foot, tarred logs, a steep roof that sheds snow and keeps some, gable ends with crossed finials.
   Its own x is its length; the lit end looks along +z */
function hall(m, r, hl, hw, h, { snow = true, lit = 1, foot = 1.6 } = {}) {
  const t = r() < 0.5, rise = hw * 1.5; m.solid().ink(C.stone, 15).box(0, foot / 2 - 1, 0, hl + 0.3, foot / 2 + 1, hw + 0.3);
  m.ink(t ? C.log : C.log2, 4, 0.06).box(0, foot + h / 2, 0, hl, h / 2, hw).solid(false);
  m.ink(t ? C.shingle : C.shingle2, 0, 0.08).roof(0, foot + h, 0, hl + 0.9, hw + 1.1, rise, 0, t ? C.log : C.log2);
  if (snow) { m.ink(C.snow, 0, 0.03); for (const f of [-1, 1]) { const y0 = foot + h, a = 0.42, z0 = f * (hw + 1.1) * (1 - a), z1 = f * 0.02, y = (q) => y0 + rise * q + 0.32, A = [-hl - 0.9, y(a), z0], B = [hl + 0.9, y(a), z0], D = [hl + 0.9, y(1), z1], E = [-hl - 0.9, y(1), z1]; f > 0 ? m.quad(A, B, D, E) : m.quad(B, A, E, D); } }
  for (const e of [-1, 1]) for (const f of [-1, 1]) { m.ink(C.log2, 4); const x = e * (hl + 1), y0 = foot + h + rise; m.quad([x, y0 - 0.6, 0], [x, y0 - 0.2, 0.3 * f], [x, y0 + 2.4, 1.5 * f], [x, y0 + 2.1, 1.1 * f]); m.quad([x, y0 - 0.2, 0.3 * f], [x, y0 - 0.6, 0], [x, y0 + 2.1, 1.1 * f], [x, y0 + 2.4, 1.5 * f]); }
  if (lit) { const n = Math.max(2, Math.round(hl / 1.7)); for (const f of [-1, 1]) for (let i = 0; i < n; i++) if (r() < 0.72) { m.ink(C.fire, 5, 0.1).box(-hl + ((i + 0.5) * 2 * hl) / n, foot + h * 0.55, f * (hw + 0.07), 0.45, 0.62, 0.08); } }
  if (r() < 0.6) m.ink(C.stone, 15).box(hl * 0.4, foot + h + rise * 0.8, hw * 0.25, 0.7, rise * 0.5, 0.7);
}
function fire(m, x, y, z, k = 1) { m.burn(x, y + 1.1 * k, z, Math.min(1, 0.3 + 0.3 * k)); m.ink(C.iron, 0).drum(x, y, z, 0.5 * k, 1.1 * k, 1.1 * k, 8); m.ink(0xff8a2a, 9, 0.05).drum(x, y + 0.9 * k, z, 0.95 * k, 0, 2.2 * k, 7, false); }
/* a keep of the captains': squat, stone, no tower taller than it is wide */
function keep(m, r, x, y, z, hx, h, hz) { m.solid().ink(C.dark, 15, 0.05).box(x, y + h / 2 - 3, z, hx, h / 2 + 3, hz); m.solid(false).ink(C.stone, 15).box(x, y + h, z, hx + 0.8, 0.8, hz + 0.8); for (let i = -hx; i <= hx; i += 3) for (const f of [-1, 1]) m.box(x + i, y + h + 1.6, z + f * hz, 0.9, 1, 0.7); for (let i = -hz; i <= hz; i += 3) for (const f of [-1, 1]) m.box(x + f * hx, y + h + 1.6, z + i, 0.7, 1, 0.9); for (let i = -hx + 3; i < hx; i += 5) for (const f of [-1, 1]) if (r() < 0.8) { m.ink(C.fire, 5).box(x + i, y + h * 0.6, z + f * (hz + 0.06), 0.5, 1.2, 0.08); } }

const cone = (m, x, y, z, r0, h, hex) => m.ink(hex, 0, 0.05).drum(x, y, z, r0, 0, h, 9);
/* a round tower with a tall roof, and light in it */
function tower(m, r, x, y, z, R, h, foot = 10) { m.solid().ink(C.dark, 15, 0.05).drum(x, y - foot, z, R * 1.08, R, h + foot, 10).solid(false); m.ink(C.stone, 15).drum(x, y + h, z, R + 0.9, R + 0.9, 2, 10); cone(m, x, y + h + 2, z, R + 1.3, R * 3.1, C.shingle); m.ink(C.snow, 0, 0.02).drum(x, y + h + 2 + R * 1.4, z, (R + 1.3) * 0.58, 0, R * 1.75, 9); for (let i = 0; i < 10; i++) { const a = r() * P * 2; m.ink(C.fire, 5).box(x + Math.cos(a) * R, y + r.range(3, h - 2), z + Math.sin(a) * R, 0.55, 1, 0.55); } }
function hearth(m, x, y, z) { m.burn(x, y + 1.3, z, 1); m.solid().ink(C.stone, 15).drum(x, y, z, 4.6, 4.2, 1.1, 12); m.ink(0xff8a2a, 9, 0.05).drum(x, y + 1, z, 2.9, 0, 5.2, 8, false); m.ink(0xffc060, 9, 0.05).drum(x + 0.8, y + 1, z - 0.5, 1.5, 0, 3.4, 6, false); for (const a of [-1, 1]) for (const b of [-1, 1]) m.ink(C.log2, 4).box(x + a * 5.6, y + 4.6, z + b * 5.6, 0.45, 4.6, 0.45); m.solid(false).ink(C.shingle, 0, 0.06).roof(x, y + 9.2, z, 7, 7, 4.4, 0, C.log); m.ink(C.snow, 0, 0.02).box(x, y + 13.3, z, 7, 0.2, 0.7); }
/* ships of the Mark: long, low, one square sail in black and red */
function long(m, x, z, yaw, k = 1, sail = 1) {
  m.at(x, 0, z, yaw); const l = 14 * k, w = 2.7 * k, n = 14, hy = (t) => (1.5 + 3.4 * Math.abs(t) ** 3) * k, hb = (t) => w * (1 - Math.abs(t) ** 2.6) + 0.12; for (let i = 0; i < n; i++) { const a = -1 + (2 * i) / n, b = a + 2 / n; for (const s of [-1, 1]) { const A = [a * l, -0.4, s * hb(a) * 0.55], B = [b * l, -0.4, s * hb(b) * 0.55], D = [b * l, hy(b), s * hb(b)], E = [a * l, hy(a), s * hb(a)]; m.ink(C.log2, 4); s > 0 ? m.quad(A, B, D, E) : m.quad(B, A, E, D); m.quad(...(s > 0 ? [B, A, E, D] : [A, B, D, E])); if (Math.abs(a) < 0.72) m.ink(i % 2 ? C.red : C.black, 0).box((a + b) / 2 * l, hy(a) + 0.1, s * (hb(a) + 0.1), 0.62 * k, 0.62 * k, 0.09); } m.ink(C.plank, 4).quad([a * l, 0.8 * k, hb(a) * 0.8], [b * l, 0.8 * k, hb(b) * 0.8], [b * l, 0.8 * k, -hb(b) * 0.8], [a * l, 0.8 * k, -hb(a) * 0.8]); }
  m.ink(C.log2, 4).drum(0, 0.5, 0, 0.26 * k, 0.16 * k, 13 * k, 6); if (sail) for (let i = 0; i < 6; i++) { const z0 = lerp(-5.4, 5.4, i / 6) * k, z1 = lerp(-5.4, 5.4, (i + 1) / 6) * k, bx = (z, t) => -0.4 - 2 * k * Math.sin(t * P * 0.75) * (1 - (z / (7 * k)) ** 2); for (let j = 0; j < 4; j++) { const a = j / 4, b = (j + 1) / 4, y = (t) => lerp(12.4, 4, t) * k, A = [bx(z0, b), y(b), z0], B = [bx(z1, b), y(b), z1], D = [bx(z1, a), y(a), z1], E = [bx(z0, a), y(a), z0]; m.ink(i % 2 ? 0x8f3024 : 0x34312f, 6, 0.04); m.quad(A, B, D, E); m.quad(B, A, E, D, 0.8, 0.8, 0.8, 0.8); } }
}
/* an arch in a slab across z, its opening `span` wide and `rise` tall over y0; the slab hz wide, to y1; faces +x is inward, -x to the loch */
function arch(m, x, deep, span, rise, hz, y1, hex, seg = 18) {
  const R = span / 2, sp = rise - R * 1.25, pt = (k) => { const a = P * (k / seg); return [Math.cos(a) * R, sp + Math.sin(a) * R * 1.25]; }; m.ink(hex, 15, 0.05);
  m.solid(); for (const s of [-1, 1]) m.box(x + deep / 2, y1 / 2, s * (R + hz) / 2, deep / 2, y1 / 2, (hz - R) / 2, 0, 0.9); m.solid(false);
  for (let k = 0; k < seg; k++) { const a = pt(k), b = pt(k + 1); m.quad([x, a[1], a[0]], [x, b[1], b[0]], [x, y1, b[0]], [x, y1, a[0]]); m.quad([x, a[1], a[0]], [x + deep, a[1], a[0]], [x + deep, b[1], b[0]], [x, b[1], b[0]], 0.7, 0.7, 0.7, 0.7); m.quad([x + deep, a[1], a[0]], [x, a[1], a[0]], [x, b[1], b[0]], [x + deep, b[1], b[0]], 0.7, 0.7, 0.7, 0.7); }
}
function archBare(m, x, deep, span, rise, hz, y1, hex, seg = 18) {
  const R = span / 2, sp = rise - R * 1.25, pt = (k) => { const a = P * (k / seg); return [Math.cos(a) * R, sp + Math.sin(a) * R * 1.25]; }; m.ink(hex, 15, 0.05);
  for (const s of [-1, 1]) m.box(x + deep / 2, y1 / 2, s * (R + hz) / 2, deep / 2, y1 / 2, (hz - R) / 2, 0, 0.9);
  for (let k = 0; k < seg; k++) { const a = pt(k), b = pt(k + 1); m.quad([x, a[1], a[0]], [x, b[1], b[0]], [x, y1, b[0]], [x, y1, a[0]]); m.quad([x, a[1], a[0]], [x + deep, a[1], a[0]], [x + deep, b[1], b[0]], [x, b[1], b[0]], 0.7, 0.7, 0.7, 0.7); m.quad([x + deep, a[1], a[0]], [x, a[1], a[0]], [x, b[1], b[0]], [x + deep, b[1], b[0]], 0.7, 0.7, 0.7, 0.7); }
}

/* ---------------- Caer Slíge ---------------- */
const east = (s) => s < X, west = (s) => s >= X;   /* (inward is west) */
/* where nothing of a terrace may stand: the harbour, the ravine, the street and its river, and the lesser stairs */
const gone = (k, s, half = 0) => (k < 2 && s > K.harbour[0] - 6 - half && s < K.harbour[1] + 6 + half) || Math.abs(s - K.ravine) < 15 + half || (s > X - 30 - half && s < K.river + 9 + half) || L.STAIRS.some((t) => t.side && t.k === k && Math.abs(s - t.s) < t.half + 1 + half);
/* the terraces' walls, their paving and parapets */
function walls(m, mine) {
  const r = rng('mark:walls');
  for (let k = 0; k < K.n; k++) { const y = L.level(k), w = L.front(k);
    for (let s = K.s0; s < K.s1; s += 10) { const a = s + 5, d = r() < 0.5, j = r(), q = r.range(-3, 3); if (!mine(a)) continue; const open = L.STAIRS.find((t) => t.k === k - 1 && Math.abs(a - t.s) < 5 + t.half);
      if ((k < 2 && a > K.harbour[0] - 4 && a < K.harbour[1] + 4) || Math.abs(a - K.ravine) < 13) continue;
      if (!(k === 2 && a > K.harbour[0] && a < K.harbour[1])) { m.mid(a, w); m.solid().ink(d ? C.stone : 0x5d5f62, 15, 0.06).box(0, y - 8.9, 1.6, 5.05, 7.9, 1.6).solid(false).box(0, y - 0.5, 1.6, 5.05, 0.5, 1.6).solid(); if (j < 0.4 && !open) m.ink(C.dark, 15).box(q, y - 9, -0.6, 1.3, 9, 1.6); m.solid(false);
        /* the parapet, left open where a stair comes up */
        for (const [x0, x1] of cutBy(a - 5.05, a + 5.05, L.STAIRS.filter((t) => t.k === k - 1).map((t) => [t.s - t.half - 0.4, t.s + t.half + 0.4]).concat(k > 1 ? [[K.river - 5, K.river + 5]] : []))) { m.mid((x0 + x1) / 2, w); m.solid().ink(C.gate, 15, 0.06).box(0, y + 0.55, 0.7, (x1 - x0) / 2, 0.6, 0.5).solid(false); m.ink(C.snow, 0, 0.02).box(0, y + 1.22, 0.7, (x1 - x0) / 2, 0.1, 0.56); } }
      if (k === 2 && a > K.harbour[0] && a < K.harbour[1]) { m.mid(a, w - 1.5); m.floor(0, y + 0.12, 0, 5.05, 1.6); }
      m.mid(a, w - K.deep / 2); m.ink(d ? 0xaeb6bf : C.snow, 0, 0.05).box(0, y - 0.1, 0, 5.05, 0.22, K.deep / 2 - 0.05).floor(0, y + 0.12, 0, 5.05, K.deep / 2);
    } }
}
/* [a, b] less the stretches in `G` */
const cutBy = (a, b, G) => { let R = [[a, b]]; for (const [g0, g1] of G) R = R.flatMap(([x, y]) => (g1 <= x || g0 >= y ? [[x, y]] : [[x, g0], [g1, y]])); return R.filter(([x, y]) => y - x > 0.3); };
/* its houses: a stone foot, timber over it, a steep roof, most with their gable to the water */
function houses(m, mine) {
  for (let k = 0; k < K.n; k++) { const r = rng('mark:houses:' + k), y = L.level(k) + 0.1, w = L.front(k), k7 = k === 6;
    for (let s = K.s0 + 10 + r() * 6; s < K.s1 - 8;) { const end = r() < 0.66, hl = r.range(5.6, 8.2), hw = r.range(4, 5.3), run = end ? hw : hl, c = s + run, h = r.range(3.6, 6.4), foot = r.range(2.4, 4.6), seed = r(); s = c + run + (r() < 0.2 ? r.range(5, 11) : r.range(0.8, 2.6)); if (!mine(c) || gone(k, c, run) || (k7 && c < K.s0 + 34) /* the way north goes out there */) continue; m.mid(c, w - K.deep + 2.4 + (end ? hl : hw), y, end ? P / 2 : 0); hall(m, rng('h' + seed), hl, hw, h, { foot }); }
    if (k < 6) for (let i = 0; i < 9; i++) { const s = r.range(K.s0 + 12, K.s1 - 12), shed = r() < 0.5, hl = r.range(3.4, 4.6), seed = r(); if (!mine(s) || gone(k, s, 6)) continue; m.mid(s, w - 4.6, y); if (shed) hall(m, rng('s' + seed), hl, 2.5, 2.6, { foot: 0.6 }); else fire(m, 0, 0, 0, 0.8); } }
  for (const [s, k, R, h] of [[K.s0 + 4, 0, 6, 26], [K.s0 + 6, 3, 5.4, 22], [214, 2, 4.4, 20], [K.harbour[0] - 8, 2, 5.4, 27], [K.harbour[1] + 8, 2, 5.4, 27], [K.s1 - 4, 1, 6, 28], [K.s1 - 6, 4, 5, 24], [414, 4, 4.4, 22], [150, 5, 5, 26]]) if (mine(s)) { m.mid(s, L.front(k) - 3); tower(m, rng('t' + s), 0, L.level(k), 0, R, h, 18); }
}
/* a stair of stone: drawn as steps, walked as a slope */
function flight(m, t, n) {
  const len = t.w0 - t.w1; for (let i = 0; i < n; i++) { const q = (i + 0.5) / n; m.mid(t.s, lerp(t.w0, t.w1, q)); m.ink(i % 2 ? C.gate : C.stone, 0, 0.04).box(0, lerp(t.y0, t.y1, q) - 4, 0, t.half, 4 + (t.y1 - t.y0) / n / 2, len / n / 2 + 0.03); }
  m.mid(t.s, (t.w0 + t.w1) / 2); m.slope(0, 0, t.half, len / 2, t.y0 + 0.14, t.y1 + 0.14);
  /* its sides, which nobody falls off */
  for (const q of [-t.half - 0.55, t.half + 0.55]) for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6, y = lerp(t.y0, t.y1, a); m.mid(t.s + q, lerp(t.w0, t.w1, a)); m.solid().ink(C.stone, 15).box(0, y - 2.2, 0, 0.5, 5.1, len / 12 + 0.05).solid(false); m.ink(C.snow, 0, 0.02).box(0, y + 2.96, 0, 0.55, 0.1, len / 12 + 0.05); }
}
const lesser = (m, mine) => { for (const t of L.STAIRS) if (t.side && mine(t.s)) flight(m, t, 28); };
const side = (mine) => (m) => { walls(m, mine); houses(m, mine); lesser(m, mine); };
/* the one great street, its fires, and the river that falls beside it */
function street(m) {
  for (const t of L.STAIRS) if (!t.side) flight(m, t, t.k === 6 ? 40 : 34);
  for (const [s, w, y] of L.HEARTHS) { m.mid(s, w, y + 0.12); hearth(m, 0, 0, 0); m.mid(X, w, y + 0.12); for (const q of [-9.6, 9.6]) fire(m, q, 0, 10, 1.2); }
  for (const k of [2, 3, 4, 5, 6]) for (const q of [X - 24, X + 38]) { m.mid(q, L.front(k)); m.ink(q < X && k % 2 ? C.black : C.red, 6).box(0, L.level(k) - 6, -0.6, 2, 5, 0.12); }
  const R = K.river, w = 4.4, sheet = (w0, w1, y0, y1) => { m.mid(R, 0); const A = -w0, B = -w1; for (let i = -3; i < 3; i++) { m.ink([RIVER, 0xe6f3fa, 0x9cc6dc][(i + 3) % 3], 0, 0.05); const u = i * w / 3, v = (i + 1) * w / 3, b = 0.35 * (i % 2); m.quad([u, y0 + b, A], [v, y0 + b, A], [v, y1 + b, B], [u, y1 + b, B]); } };
  for (let k = 2; k < 7; k++) { const y = L.level(k) + 0.5, f = L.front(k), B = L.BRIDGES.find((b) => b.over === 'river' && b.k === k); sheet(f, f - K.deep, y, y + 0.2); if (k > 2) sheet(f + 2.4, f, y - K.rise, y);
    for (const q of [-5.4, 5.4]) for (const [a, b] of cutBy(f - K.deep, f, [[B.w - B.half, B.w + B.half]])) { m.mid(R + q, (a + b) / 2); m.solid().ink(C.stone, 15).box(0, L.level(k) + 0.7, 0, 0.7, 0.8, (b - a) / 2).solid(false); } }
  sheet(-83.6, -84.4, -1, 38.6); m.mid(R, -84); { const r = rng('mark:ice'); for (let i = 0; i < 12; i++) { const h = r.range(8, 25), sd = i % 2 ? 1 : -1; m.ink(i % 3 ? 0xd9ecf6 : 0xa9cfe2, 0, 0.04).drum(sd * r.range(3.6, 7.4), 38.6 - h, r.range(-0.6, 1.4), 0.1, r.range(0.5, 1.3), h, 6); } }
  for (const k of [3, 5]) { m.mid(R + 7.4, L.front(k) + 1.6); for (let i = 0; i < 14; i++) { const a = i / 14 * P * 2; m.ink(C.log2, 4).box(0, L.level(k) - 7 + Math.sin(a) * 5, Math.cos(a) * 5 - 5, 1.1, 0.9, 0.9); } }
  sheet(L.front(6) - K.deep, K.keep.w + 38, L.level(6) + 0.7, L.KEEP.y - 0.6);
}
/* the bridges: planks over the river on each terrace, stone over the ravine */
function bridges(m) {
  for (const b of L.BRIDGES) { const y = L.level(b.k) + 0.12; if (b.over === 'river') { m.mid(b.s, b.w); const n = 12, at = (x) => y + 1.75 * (1 - (x / b.long) ** 2); for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n * 2 - 1) * b.long; m.ink(C.plank, 4, 0.12).box(x, at(x) - 0.12, 0, b.long / n - 0.04, 0.12, b.half); } if (m.zone) { _v.set(0, 0, 0).applyMatrix4(m.m); m.zone.floor(_v.x, _v.z, b.long, b.half, m.turn, at); } for (const q of [-b.half, b.half]) m.solid().ink(C.log2, 4).box(0, y + 2.1, q, b.long * 0.66, 0.6, 0.12).solid(false); }
    else { m.mid(b.s, b.w, 0); m.solid().ink(C.gate, 0).box(0, y - 1, 0, b.long, 1, b.half).solid(false).floor(0, y, 0, b.long, b.half); for (const q of [-b.half, b.half]) m.solid().ink(C.gate, 15).box(0, y + 0.6, q, b.long, 0.6, 0.35).solid(false); m.mid(b.s, b.w, L.level(b.k) - 34, -P / 2); archBare(m, -b.half, b.half * 2, 22, 30, 15, 32, C.stone); } }
  /* the ravine's own water */
  m.mid(K.ravine, 0); for (let k = 0; k < 7; k++) { const a = -L.front(k), y = -5 + (a - K.shore) * 0.36; m.ink(RIVER, 0, 0.03); m.quad([-4, y + 1, a], [4, y + 1, a], [4, y + 9, a + 34], [-4, y + 9, a + 34]); m.quad([-3, y + 3, a + 4], [3, y + 3, a + 4], [3, y + 14, a + 5], [-3, y + 14, a + 5]); }
}
/* the harbour: three arches a ship goes in under, a deck of stone over them, a quay at the back and the stair up out of it */
function harbour(m) {
  const w0 = -90, H = L.QUAY, S = H.stair, y2 = L.level(2) + 0.12, b0 = L.front(2), mids = [-32, 0, 32];
  for (const x of [0, 27]) for (const q of mids) { m.mid(310 - q, w0, 0, -P / 2); arch(m, x, x ? 5 : 7, 26, 33, 16.05, 37.4, x ? C.dark : C.stone); if (!x) { m.ink(0xffb35a, 9, 0); for (let i = 1; i < 12; i++) { const a = P * i / 12; m.box(-0.15, 33 - 13 * 1.25 + Math.sin(a) * 14.6 * 1.25, Math.cos(a) * 14.6, 0.15, 0.5, 0.35); } } }
  /* the deck: up to the terrace behind it, but for the hole the stair comes up through */
  const hole = [S.s1, S.s1 + 13], slab = (s0, s1, a, b) => { m.mid((s0 + s1) / 2, (a + b) / 2); m.solid().ink(0xa4abb4, 0, 0.05).box(0, y2 - 0.9, 0, (s1 - s0) / 2, 0.9, (b - a) / 2).solid(false).floor(0, y2, 0, (s1 - s0) / 2, (b - a) / 2); };
  slab(261.4, 358.6, -145.6, -88); slab(261.4, hole[0], b0 - 0.2, -145.6); slab(hole[1], 358.6, b0 - 0.2, -145.6);
  for (const [a, b] of [[261.4, K.river - 5], [K.river + 5, 358.6]]) { m.mid((a + b) / 2, -88.6); m.solid().ink(C.stone, 15).box(0, y2 + 0.7, 0, (b - a) / 2, 0.8, 0.5).solid(false); m.ink(C.snow, 0, 0.02).box(0, y2 + 1.56, 0, (b - a) / 2, 0.08, 0.56); }
  for (const s of [hole[1] + 0.3]) { m.mid(s, S.w); m.solid().ink(C.stone, 15).box(0, y2 + 0.5, 0, 0.3, 0.6, S.half + 0.8).solid(false); } m.mid((hole[0] + hole[1]) / 2, -145.4); m.solid().ink(C.stone, 15).box(0, y2 + 0.5, 0, (hole[1] - hole[0]) / 2 + 0.6, 0.6, 0.3).solid(false);
  /* the river crosses the deck and goes over its edge */
  m.mid(K.river, 0); for (let i = -3; i < 3; i++) { m.ink([RIVER, 0xe6f3fa, 0x9cc6dc][(i + 3) % 3], 0, 0.05); const u = i * 1.47, v = u + 1.47, a = -b0, b = 88, y = y2 + 0.24, e = y2 + 0.12; m.quad([u, e, b], [v, e, b], [v, y, a], [u, y, a]); m.quad([u, -1, 83.6], [v, -1, 83.6], [v, e, 88], [u, e, 88]); }
  /* the quay, the wall behind it, and three fingers of plank for the ships */
  m.mid(310, (H.w0 + H.w1) / 2); m.solid().ink(C.gate, 0, 0.05).box(0, H.y - 5, 0, 48.6, 5, 8).solid(false).floor(0, H.y, 0, 48.6, 8); m.mid(310, H.w1 - 0.2); m.solid().ink(C.dark, 15).box(0, 18, 0, 48.6, 18.6, 1.3).solid(false);
  for (const s of [K.harbour[0], K.harbour[1]]) { m.mid(s, -120); m.solid().ink(C.dark, 15).box(0, 14, 0, 1.2, 22, 33).solid(false); }
  for (const s of [326, 294, 278]) { m.mid(s, -127); m.ink(C.plank, 4).box(0, H.y - 0.2, 0, 1.6, 0.2, 12).floor(0, H.y, 0, 1.6, 12); for (const q of [-10, -3, 4]) m.ink(C.log2, 4).drum(0, -10, q, 0.4, 0.4, 12, 6); }
  for (const s of [272, 296, 320, 346]) { m.mid(s, -141, H.y); fire(m, 0, 0, 0, 1.3); }
  { const n = 44, len = S.s0 - S.s1; for (let i = 0; i < n; i++) { const q = (i + 0.5) / n; m.mid(lerp(S.s0, S.s1, q), S.w); const y = lerp(S.y0, y2, q); m.ink(i % 2 ? C.gate : C.stone, 0, 0.04).box(0, (y + H.y) / 2 - 0.6, 0, len / n / 2 + 0.03, Math.max(0.3, (y - H.y) / 2 + 0.6), S.half); } m.mid((S.s0 + S.s1) / 2, S.w); m.slope(0, 0, len / 2, S.half, y2, S.y0 + 0.12, true);
    for (let i = 0; i < 8; i++) { const q = (i + 0.5) / 8, y = lerp(S.y0, y2, q); if (y > y2 - 3) continue; m.mid(lerp(S.s0, S.s1, q), S.w + S.half + 0.3); m.solid().ink(C.stone, 15).box(0, y / 2 + 1, 0, len / 16 + 0.05, Math.max(0.5, y / 2 + 0.6), 0.28).solid(false); } }
}
/* the captains' keep, on the crag: a great hall end on to the strait, towers round it, banners the height of a house */
function keepOf(m) {
  const r = rng('mark:keep'), q = L.KEEP, t = q.y; m.mid(q.s, q.w); m.solid().ink(C.dark, 15, 0.05).box(0, t - 14.5, 4, 50, 13.5, 40).solid(false).box(0, t - 0.6, 4, 50, 0.4, 40).ink(0xaeb6bf, 0, 0.04).box(0, t - 0.1, 4, 50, 0.1, 40).floor(0, t, 4, 50, 40);
  for (const [x0, x1] of [[-50, -9], [9, 50]]) m.solid().ink(C.stone, 15).box((x0 + x1) / 2, t + 0.7, -35.4, (x1 - x0) / 2, 0.8, 0.6).solid(false);
  m.solid().ink(C.stone, 15, 0.05).box(-4, t + 19, 8, 15, 19, 26).solid(false); m.mid(q.s - 4, q.w - 8, t + 38, P / 2); m.ink(C.shingle, 0, 0.06).roof(0, 0, 0, 27.5, 16.5, 25, 0, C.stone); m.ink(C.snow, 0, 0.02); for (const f of [-1, 1]) { const A = [-27.6, 11, f * 9.6], B = [27.6, 11, f * 9.6], D = [27.6, 25.4, 0.1 * f], E = [-27.6, 25.4, 0.1 * f]; f > 0 ? m.quad(A, B, D, E) : m.quad(B, A, E, D); } m.mid(q.s, q.w);
  for (let i = -2; i <= 2; i++) m.ink(C.fire, 5).box(-4 + i * 5.4, t + 21, -18.2, 1.2, 10 - Math.abs(i) * 2.2, 0.2); for (const x of [-17.6, 9.6]) { m.ink(C.dark, 15).box(x, t + 16, -18.6, 1.8, 20, 2); m.ink(C.red, 6).box(x, t + 15, -20.8, 2.6, 15, 0.14); } m.ink(C.black, 0).box(-4, t + 4, -18.15, 3.4, 4, 0.2);
  for (const [x, z, R, h] of [[-26, -20, 8.4, 60], [18, -22, 7, 46], [-30, 24, 7, 76], [24, 20, 9, 44], [42, -26, 5.6, 25], [-44, -28, 5.6, 21], [44, 26, 5.6, 28]]) tower(m, r, x, t, z, R, h, 6);
  m.solid().ink(C.dark, 15, 0.05).box(29, t + 8, 0, 11, 8, 14).solid(false); m.ink(C.shingle, 0).roof(29, t + 16, 0, 12, 15, 10, 0, C.stone); for (const x of [-10, 10]) fire(m, x, t, -31, 1.4);
}
/* the far shore: a landing, a few halls, an old watch tower with a fire on it */
function landing(m) {
  const r = rng('mark:landing'), q = L.PLAN.landing; for (const [s, w] of [[398, 128], [448, 122], [446, 142], [396, 148]]) { const p = L.on(s, w); m.at(p[0], ground(p[0], p[1]), p[1], L.YAW + r.range(-0.3, 0.3)); hall(m, r, 7, 4.2, 4); }
  m.mid(q.s, 82); m.ink(C.plank, 4).box(0, 1.3, 0, 2, 0.2, 12).floor(0, 1.5, 0, 2, 12); for (const z of [-9, 0, 9]) for (const x of [-2, 2]) m.ink(C.log2, 4).drum(x, -9, z, 0.3, 0.3, 11.6, 6); { const p = L.on(q.s - 8, 104); m.at(p[0], ground(p[0], p[1]), p[1]); fire(m, 0, 0, 0, 1.2); }
  { const p = L.on(K.s0 + 26, 118), y = ground(p[0], p[1]); m.at(p[0], y, p[1], L.YAW); keep(m, r, 0, 0, 0, 12, 17, 11); fire(m, 0, 19, 0, 4); }
}
/* ---------------- the gate of stone, outside ---------------- */
function gate(m) {
  const g = L.GATE, W = g.wide, H = g.high, St = L.PLAN.stair; m.mid(g.s, 0, g.foot); const N = 6; for (let i = 0; i < N; i++) arch(m, -i * 7 - 6, 7.2, W * (0.62 + i * 0.085), H * (0.76 + i * 0.052), 48 + i * 7.5, H * (1.02 + 0.05 * (N - i)) - (i > 3 ? (i - 3) * 16 : 0), i % 2 ? C.gate2 : C.gate);
  m.ink(0x0a0b0e, 0, 0).box(8, H * 0.42, 0, 1, H * 0.44, 40);
  m.solid().ink(C.dark, 0, 0.04).box(4, 48, 15.5, 2.4, 48, 13); m.box(2, 48, -17, 2.4, 48, 12.4, 0.1); m.box(7, 46, -0.8, 1, 46, 3).solid(false); m.ink(0xffb35a, 9, 0).box(5.6, 46, -0.8, 0.3, 45, 2.6);
  m.ink(0xffb35a, 9, 0); for (let i = 0; i < 24; i++) { const a = P * ((i + 0.5) / 24), R = W * 0.45; m.box(-20.4, H * 0.5 + Math.sin(a) * R * 1.25, Math.cos(a) * R, 0.2, 1.2, 0.7); }
  for (const s of [-1, 1]) for (const [z, hx, h] of [[76, 13, 168], [106, 11, 124], [130, 9, 86]]) { m.solid().ink(C.gate, 15, 0.05).box(-6, h / 2 - 8, s * z, hx, h / 2 + 8, hx).solid(false); m.ink(C.gate2, 15).box(-6, h, s * z, hx + 1.4, 1.6, hx + 1.4); m.box(-6, h + 7, s * z, hx * 0.7, 6, hx * 0.7); m.ink(C.snow, 0, 0.03).box(-6, h + 1.9, s * z, hx + 1.2, 0.35, hx + 1.2); m.box(-6, h + 13.4, s * z, hx * 0.72, 0.5, hx * 0.72); }
  /* the two who stand before it, as no more than their mass */
  for (const s of [-1, 1]) { m.mid(g.s - 62, -s * 56, g.foot + 9); m.solid().ink(C.gate2, 15).box(0, -8, 0, 13, 9, 13).box(0, 22, 0, 8, 21, 7).solid(false).box(0, 55, 0, 12, 12, 8).box(0, 74, 0, 4.6, 6.4, 5); for (const q of [-1, 1]) m.box(0, 48, q * 14, 4, 18, 3.4); }
  /* the ground before the door, which the land does not reach (it leans back from the stair), and a ramp up on to it for the road from the city */
  { const y = St.y1, s0 = St.s1 + 0.8, s1 = g.s - 2, h = (s1 - s0) / 2, w = 46; m.mid((s0 + s1) / 2, 0); m.solid().ink(C.gate2, 0, 0.03).box(0, y - 13, 0, h, 12, w).solid(false).box(0, y - 0.5, 0, h, 0.5, w).floor(0, y, 0, h, w);
    m.mid(s0 - 5, -37); for (let i = 0; i < 6; i++) m.ink(i % 2 ? C.gate : C.gate2, 0, 0.03).box((i + 0.5) / 6 * 10 - 5, lerp(43.5, y, (i + 0.5) / 6) - 3, 0, 0.86, 3, 5); m.slope(0, 0, 5.2, 5, 43.4, y + 0.04, true); }
  /* the stair from the water, in five flights with a level at the head of each, as wide as a street */
  const F = 5, len = (St.s1 - St.s0) / F, run = len * 0.72, up = (St.y1 - St.y0) / F;
  for (let f = 0; f < F; f++) { const s0 = St.s0 + f * len, y0 = St.y0 + f * up, y1 = y0 + up, hw = St.half - f * 2.4, n = 22; m.mid(0, 0); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, y = lerp(y0, y1, t); m.ink(i % 2 ? C.gate2 : 0x4c525c, 0, 0.03).box(s0 + t * run, y - 5, 0, run / n / 2 + 0.02, 5, hw); }
    m.slope(s0 + run / 2, 0, run / 2, hw, y0, y1 + 0.1, true); m.solid().ink(C.gate, 0, 0.03).box(s0 + (run + len) / 2, y1 - 5.5, 0, (len - run) / 2 + (f === F - 1 ? 1 : 0), 4.5, hw).solid(false).box(s0 + (run + len) / 2, y1 - 0.5, 0, (len - run) / 2 + (f === F - 1 ? 1 : 0), 0.5, hw).floor(s0 + (run + len) / 2, y1, 0, (len - run) / 2 + 1, hw);
    for (const w of [-1, 1]) { m.solid().ink(C.gate, 0).box(s0 + (run + len) / 2, y1 - 2, w * (hw - 2), 2.2, 4, 2.2).solid(false); fire(m, s0 + (run + len) / 2, y1 + 2, w * (hw - 2), 1.8); } }
}
/* ---------------- Port Blackhand: hulls drawn up on the black sand and turned over ---------------- */
function port(m) {
  const r = rng('blackhand'); let n = 0; const up = (x, z, yaw, l, w, h) => { const y = Math.max(0.6, ground(x, z)); m.at(x, y, z, yaw); m.ink(C.stone, 0).box(0, 0, 0, l * 0.62, 1.1, w * 0.8); m.hull(l, w, h); const N = 14, K = 6, pt = (i, k, s) => { const t = -1 + (2 * i) / N, b = w * (1 - Math.abs(t) ** 2.1), a = (k / K) * P / 2; return [t * l, 0.8 + Math.sin(a) * h * (1.12 - 0.42 * Math.abs(t) ** 2.4) + 1.5 * Math.abs(t) ** 4 * (1 - k / K), s * Math.cos(a) * b]; }; for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) for (const s of [-1, 1]) { m.ink(k > 3 && r() < 0.8 ? C.snow : k % 2 ? 0x2c2622 : 0x3a302a, k > 3 ? 0 : 4, 0.06); const A = pt(i, k, s), B = pt(i + 1, k, s), D = pt(i + 1, k + 1, s), E = pt(i, k + 1, s); s > 0 ? m.quad(A, B, D, E) : m.quad(B, A, E, D); } m.ink(C.log2, 4).box(0, 2.3 + h, 0, l * 0.96, 0.35, 0.3); for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) m.ink(C.fire, 5).box(i * l * 0.28, 3.4, s * (w * (1 - Math.abs(i * 0.28) ** 2.8) + 0.02), 0.6, 0.7, 0.12); m.ink(C.stone, 15).box(l * 0.3, 2 + h, 0.6, 0.6, 1.7, 0.6); n++; };
  up(496, 676, 0.5, 27, 8.5, 11); for (let i = 0; i < 34; i++) { const a = r() * P * 2, q = 30 + 66 * Math.sqrt(r()), x = L.PORT.x - 20 + Math.cos(a) * q, z = L.PORT.z - 6 + Math.sin(a) * q * 0.72; if (L.inland(x, z) < 12 || Math.hypot(x - 496, z - 676) < 32) continue; up(x, z, r() * P, r.range(7, 12), r.range(2.9, 4), r.range(3.6, 5)); }
  m.at(0, 0, 0); for (const [x, z, l] of [[540, 772, 34], [486, 780, 30]]) { m.ink(C.plank, 4).box(x, 2, z, 2, 0.25, l).floor(x, 2.25, z, 2, l); for (let i = -l; i <= l; i += 6) for (const f of [-2, 2]) m.ink(C.log2, 4).drum(x + f, -8, z + i, 0.3, 0.3, 12, 6); } return n;
}

/* ---------------- off the road ---------------- */
function whale(m) { { const { x, z } = L.WHALE, y = ground(x, z); m.at(x, y, z, 0.08); for (let i = 0; i < 17; i++) { const X = (i - 8) * 3.4, k = 1 - ((i - 7) / 11) ** 2 * 0.72, N = 9; for (const s of [-1, 1]) for (let j = 0; j < N; j++) { const p = (q) => { const a = (q / N) * P * 0.56; return [X, -1 + Math.sin(a) * 13 * k, s * (1.4 + Math.cos(a) * 6.6 * k)]; }, a = p(j), b = p(j + 1), w = lerp(0.5, 0.2, j / N); m.ink(C.bone, 0, 0.05); for (const o of [-w, w]) { const A = [X + o, a[1], a[2]], B = [X + o, b[1], b[2]]; m.quad([X - w, a[1], a[2] + o], [X + w, a[1], a[2] + o], [X + w, b[1], b[2] + o], [X - w, b[1], b[2] + o]); m.quad([X + w, a[1], a[2] + o], [X - w, a[1], a[2] + o], [X - w, b[1], b[2] + o], [X + w, b[1], b[2] + o]); } if (i > 3 && i < 13 && j > 1) { const c = p(j), d = p(j + 1); m.ink(j > 6 ? C.snow : C.hide, 6, 0.08); m.quad([X - 1.7, c[1] + 0.3, c[2]], [X + 1.7, c[1] + 0.3, c[2]], [X + 1.7, d[1] + 0.3, d[2]], [X - 1.7, d[1] + 0.3, d[2]]); m.quad([X + 1.7, c[1] + 0.3, c[2]], [X - 1.7, c[1] + 0.3, c[2]], [X - 1.7, d[1] + 0.3, d[2]], [X + 1.7, d[1] + 0.3, d[2]]); } } } m.ink(C.bone, 0).box(38, 2.2, 0, 8, 2.8, 4.4); m.box(48, 1.2, 0, 5, 1.6, 2.2); } }
function farm(m) { const r = rng('mark:farm'); { const [x, z] = L.STEAD.at; m.at(x, L.STEAD.y, z, L.YAW); hall(m, r, 9, 4.4, 3.6, { lit: 0 }); m.at(x + 17, L.STEAD.y, z + 2, L.YAW); hall(m, r, 4, 3, 2.6, { lit: 0 }); } }
function fall(m) { const r = rng('mark:fall'); { for (let i = 0; i < 26; i++) { const [x, z] = L.on(L.off(...L.FALL.at)[0] + r.range(-15, 15), -(L.half(900) + r.range(3, 9))); m.at(x, 0, z, 0); const h = r.range(60, 92); m.ink(i % 3 ? 0xa9cfe2 : 0xd4e8f2, 0, 0.05).drum(0, 92 - h, 0, 0.6, r.range(2, 4.6), h, 7); } } }
function mine(m) { const r = rng('mark:mine'); { const { x, z } = L.MINE; m.at(x, 58, z, 0.6); for (const a of [-4, 4]) for (const b of [-4, 4]) m.ink(C.log2, 4).box(a, 11, b, 0.5, 11, 0.5); m.box(0, 22, 0, 5.5, 0.6, 5.5); m.ink(C.iron, 0).drum(0, 23, 0, 3, 3, 0.8, 14); m.ink(C.black, 0).box(0, 0.1, 0, 3, 0.3, 3); m.at(x + 24, 58, z - 8, 0.4); hall(m, r, 11, 5, 5); m.at(x - 22, 58, z + 12, -0.3); hall(m, r, 8, 4.4, 4); } }
function boulders(m) { const r = rng('mark:boulders'); for (let i = 0; i < 40; i++) { const a = r() * P * 2, q = 60 * Math.sqrt(r()), x = L.BOULDERS.x + Math.cos(a) * q, z = L.BOULDERS.z + Math.sin(a) * q, k = r.range(1.2, 4); m.at(x, ground(x, z), z, r() * 3); m.solid().ink(C.stone, 15, 0.1).box(0, k * 0.5, 0, k, k * 0.8, k * 0.8).solid(false); m.ink(C.snow, 0, 0.02).box(0, k * 1.32, 0, k * 0.96, 0.12, k * 0.76); } }
const ships = (list) => (m) => { for (const [s, w, y, k, q, plain] of list) { const p = plain ? [s, w] : L.on(s, w); long(m, p[0], p[1], (plain ? 0 : L.YAW) + y, k, q); } };

/* ---------------- the list ----------------
   each by its name, with whose it is: that piece's row says `replaces: ['<name>']` when it has built it */
export const GREY = {
  street: { of: 'street', draw: street }, bridges: { of: 'street', draw: bridges }, west: { of: 'west', draw: side(west) }, east: { of: 'east', draw: side(east) }, keep: { of: 'keep', draw: keepOf },
  harbour: { of: 'harbour', draw: harbour }, 'harbour-ships': { of: 'harbour', draw: ships([[278, -112, -P / 2, 0.8, 0], [342, -116, P / 2, 0.8, 0]]) }, landing: { of: 'landing', draw: landing },
  port: { of: 'port', draw: port }, 'port-ships': { of: 'port', draw: ships([[556, 788, 1.6, 1, 0, true], [470, 796, 1.4, 0.9, 0, true]]) }, gate: { of: 'loch', draw: gate },
  farm: { of: 'heights', draw: farm }, fall: { of: 'heights', draw: fall }, whale: { of: 'shore', draw: whale }, mine: { of: 'mine', draw: mine }, boulders: { of: 'wild', draw: boulders },
  ships: { of: 'folk', draw: ships([[150, 40, 0.05, 1, 1], [410, 34, 0, 1.1, 1], [480, -20, P + 0.1, 0.9, 1], [760, 60, 0.5, 1, 1], [900, -70, 0.2, 0.8, 1]]) },
};
function drawn(id, zone) { const m = new Grey(9); m.zone = zone; m.at(0, 0, 0, 0); GREY[id].draw(m); const q = m.mesh('mark:grey:' + id); q.castShadow = q.receiveShadow = true; q.userData.fires = m.fires || []; return q; }
/* the shape alone, nothing solid */
export const greyMesh = (id) => drawn(id, null);
/* every stand-in no piece has replaced, up: one to a step; its fires are the region's while it stands */
export function* raiseGrey(g, zone, gone_ = []) { for (const id in GREY) { if (gone_.includes(id)) continue; const q = drawn(id, zone); g.add(q); yield q; } }
