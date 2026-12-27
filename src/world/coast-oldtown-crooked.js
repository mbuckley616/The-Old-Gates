/* The old town made crooked (Session 3721). The kit's houses stand square and true; here some of them put their upper floors
   out over the lane, a few are ochre or faded red, and the whole quarter leans a little, this way and that, more the higher it
   goes: a smooth field over the ground, so that two houses that share a wall lean together and no crack opens. What is walked on
   is moved with what is drawn. Then the stone thrown across the lanes: arches, a room over an alley, buttresses between
   two walls */
import * as Land from './land.js';
import { laySteps, raise } from './coast-kit.js';
import { Mesher, SURF as S } from './kit.js';
import { lerp, smooth } from '../core/util.js';
import { LANES, SQUARES, outside } from './coast-oldtown-plan.js';

const HUES = [0xcd9c52, 0xc07b66, 0xd2a864, 0xb8705c].map((h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; });
const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x, z, k) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j + k), hash(i + 1, j + k), a), lerp(hash(i, j + 1 + k), hash(i + 1, j + 1 + k), a), b) * 2 - 1; };

/* how far what stands at a place is out of true at a height: x, y and z of it. Nothing for a door's height and none by the church */
const LEAN = 0.075, SAG = 0.06, out = [0, 0, 0];
function askew(x, y, z) {
  const u = Math.min(14, y - Land.heightAt(x, z) - 2.6); if (u <= 0) { out[0] = out[1] = out[2] = 0; return out; }
  const a = noise(x / 9, z / 9, 0), b = noise(x / 9, z / 9, 57), c = noise(x / 6, z / 6, 113); out[0] = LEAN * u * a * Math.abs(a); out[2] = LEAN * u * b * Math.abs(b); out[1] = -SAG * u * Math.max(0, c) ** 1.5; return out;
}
function bend(geo) { const P = geo.attributes.position, A = P.array; for (let i = 0; i < A.length; i += 3) { const q = askew(A[i], A[i + 1], A[i + 2]); A[i] += q[0]; A[i + 1] += q[1]; A[i + 2] += q[2]; } geo.computeBoundingSphere(); geo.computeBoundingBox(); }

/* one house's upper floors out over the street, and what follows from it. Its sheet is the kit's (`plan`) */
function jetty(h, r) {
  if (h.n < 2 || h.stair || h.A || h.hipL || h.hipR || h.dorm.length || h.awning || !['side', 'front'].includes(h.roof)) return false;
  const was = { zc: h.zc, dz: h.dz, rise: h.rise }; for (let k = 1; k < h.n; k++) h.zs[k] = Math.min(1.15, 0.65 + 0.15 * r + (k - 1) * 0.3);
  h.zt = h.zf + h.zs[h.n - 1]; h.zc = (h.zt + h.zb) / 2; h.dz = (h.zt - h.zb) / 2; if (h.roof === 'side') { h.hs = h.dz; h.rise = was.rise * h.dz / was.dz; }
  h.top = h.E + h.rise; for (const s of h.stacks) { s.z += h.zc - was.zc; s.y0 += Math.min(0, h.rise - was.rise); s.y1 += Math.max(0, h.rise - was.rise); } h.jetty = true; return true;
}

export function* town(g, zone, def) {
  const plain = yield* laySteps(new THREE.Group(), null, def), H = plain.houses; plain.dispose();
  H.forEach((h, i) => { const r = hash(h.seed % 9973, 3); if (r < 0.34) jetty(h, hash(i, 9)); if (hash(h.seed % 7919, 5) < 0.045) h.cWall = HUES[i % 4]; });
  yield; const D = raise(g, zone, H, def.id); yield; bend(D.far.geometry); const add = D.near.add; D.near.add = function (...m) { for (const o of m) if (o.geometry) bend(o.geometry); return add.apply(this, m); };
  for (const b of D.blocks) if (b.mesh) bend(b.mesh.geometry);
  /* the ground on the roofs, and the boxes over head height, moved the same */
  for (const f of D.handles.floors) { const y = f.y, has = f.in, q = [0, 0, 0], find = (lx, lz) => { let v = y(lx, lz); if (!(v > -Infinity)) return v; const p = askew(f.x + lx, v, f.z + lz), w = y(lx - p[0], lz - p[2]); q[1] = p[1]; if (w > -Infinity) v = w; return v + q[1]; }; let a = NaN, b = NaN, v = 0; f.y = (lx, lz) => { if (lx !== a || lz !== b) { a = lx; b = lz; v = find(lx, lz); } return v; }; f.in = has; }
  for (const b of D.handles.its) if (b.y0 > Land.heightAt(b.x, b.z) + 3) { const p = askew(b.x, (b.y0 + b.y1) / 2, b.z).slice(); b.x += p[0]; b.z += p[2]; b.y0 += p[1]; b.y1 += p[1]; }
  /* one balcony is so close under the eaves over it that whoever fell onto it could not climb its rail: the rail there stops nobody (Session 3748) */
  for (const b of D.handles.its) if (Math.hypot(b.x - 296.5, b.z - 92.6) < 1.2 && b.y0 > 48.9 && b.y1 < 50.1) b.dead = true;
  D.topAt = (x, z) => { let y = -Infinity; for (const f of D.handles.floors) { const lx = x - f.x, lz = z - f.z; if (f.in(lx, lz)) y = Math.max(y, f.y(lx, lz)); } return y; };
  return D;
}

/* where a lane runs between two walls close enough to be spanned */
function sites(D) {
  const L0 = [], n = Object.values(SQUARES); LANES.forEach((L, id) => { if (L.wide > 5) return; let run = 0; for (let i = 0; i < L.pts.length - 1; i++) { const [ax, az] = L.pts[i], [bx, bz] = L.pts[i + 1], l = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / l, tz = (bz - az) / l; for (let s = 5; s < l - 5; s += 1.5) {
    const x = ax + tx * s, z = az + tz * s; if (n.some((q) => outside(q, x, z) < 3)) continue; const R = [], top = []; let hi = -1e9; for (const d of [-1.6, 0, 1.6]) hi = Math.max(hi, Land.heightAt(x + tx * d, z + tz * d));
    for (const k of [-1, 1]) { let r = 1.2, far = 0, low = 1e9; for (; r < 5; r += 0.2) if ([-1.4, 0, 1.4].every((d) => D.roofAt(x - tz * k * (r + 0.5) + tx * d, z + tx * k * (r + 0.5) + tz * d) > hi + 5.6)) break; far = r; for (const d of [-1.4, 0, 1.4]) low = Math.min(low, D.roofAt(x - tz * k * (r + 0.5) + tx * d, z + tx * k * (r + 0.5) + tz * d)); R.push(far); top.push(low); }
    if (R[0] < 4 && R[1] < 4) L0.push({ id, x, z, tx, tz, y: hi, a: R[0], b: R[1], top: Math.min(...top), s: run + s }); } run += l; } }); return L0;
}
export function spans(g, zone, D) {
  const m = new Mesher(37211), done = [], all = sites(D), C = { stone: 0xcdb78f, plaster: [0xe2c9a4, 0xc98f4a, 0xd8a48c], tile: 0xb4623c, wood: 0x6b4a2e };
  all.sort((p, q) => hash(p.x, p.z) - hash(q.x, q.z)); let n = 0;
  for (const s of all) {
    if (n >= 13) break; if (done.some((q) => Math.hypot(q.x - s.x, q.z - s.z) < 17)) continue; done.push(s); const kind = ['arch', 'strut', 'room', 'strut', 'arch'][n++ % 5], yaw = Math.atan2(-s.tx, -s.tz), x0 = -s.a - 0.55, x1 = s.b + 0.55, w = x1 - x0, c = (x0 + x1) / 2;
    const put = (lx, lz) => [s.x + lx * Math.cos(yaw) + lz * Math.sin(yaw), s.z - lx * Math.sin(yaw) + lz * Math.cos(yaw)], solid = (lx, y0, y1, hx, hz, top) => { const [px, pz] = put(lx, 0); zone.box(px, pz, hx, hz, yaw, y0, y1); if (top !== undefined) zone.floor(px, pz, hx, hz, yaw, top); };
    const tall = kind === 'strut' ? 0.62 : 0.8, T = kind === 'strut' ? 0.26 : kind === 'room' ? 1.35 : 0.85, spring = s.y + 3.3, crown = Math.min(s.y + (kind === 'strut' ? 5 : 4.4), s.top - (kind === 'room' ? 3.4 : 1.4)), K = 10, U = (i) => x0 + (w * i) / K, Y = (i) => spring + (crown - spring) * Math.sqrt(Math.max(0, 1 - ((i / K) * 2 - 1) ** 2)), top = crown + tall;
    m.at(s.x, 0, s.z, yaw).ink(C.stone, S.stone, 0.05); for (let i = 0; i < K; i++) { const a = U(i), b = U(i + 1), p = Y(i), q = Y(i + 1); m.quad([a, p, T], [b, q, T], [b, top, T], [a, top, T]); m.quad([b, q, -T], [a, p, -T], [a, top, -T], [b, top, -T]); m.quad([a, p, -T], [b, q, -T], [b, q, T], [a, p, T], 0.6, 0.6, 0.6, 0.6); }
    m.quad([x0, top, T], [x1, top, T], [x1, top, -T], [x0, top, -T]); solid(c, crown - 0.3, top - 0.03, w / 2, T, top);
    if (kind === 'arch') for (const k of [-1, 1]) { m.ink(C.stone, S.slab, 0.04).box(c, top + 0.32, k * (T - 0.12), w / 2, 0.34, 0.12); const [px, pz] = put(c, k * (T - 0.12)); zone.box(px, pz, w / 2, 0.12, yaw, top, top + 0.66); }
    if (kind === 'room') { const h = 2.35, col = C.plaster[n % 3]; m.ink(col, S.plain, 0.05); for (const k of [-1, 1]) m.quad(...(k > 0 ? [[x0, top, T], [x1, top, T], [x1, top + h, T], [x0, top + h, T]] : [[x1, top, -T], [x0, top, -T], [x0, top + h, -T], [x1, top + h, -T]])); for (const k of [-1, 1]) { m.ink(C.wood, S.wood).box(c, top + 1.25, k * T, 0.62, 0.72, 0.06); m.ink(0x55606a, S.window).box(c, top + 1.25, k * (T + 0.03), 0.48, 0.58, 0.05); for (const u of [-1, 1]) m.ink(0x5f7f86, S.wood).box(c + u * 0.9, top + 1.25, k * (T + 0.04), 0.27, 0.68, 0.04); } m.ink(C.tile, S.stone, 0.06).roof(c, top + h, 0, w / 2, T + 0.3, 0.75); solid(c, top, top + h - 0.05, w / 2, T); const [px, pz] = put(c, 0); zone.floor(px, pz, w / 2, T + 0.3, yaw, (_, lz) => top + h + 0.75 * (1 - Math.abs(lz) / (T + 0.3))); }
  }
  /* the sacristans' bridge, from the north aisle's eaves over the lane to the roofs: it makes one way of them, from the bells
     down to the walk by the river, that a plain running jump can go. And the stone louvre on the aisle's roof is a step on it,
     between a flying buttress and the tiles */
  { const X = 335.6, T = 1.15, z0 = 103.7, z1 = 119.4, y0 = 61.75, y1 = 64.15, K = 14, at = (i) => z0 + ((z1 - z0) * i) / K, deck = (z) => lerp(y0, y1, (z - z0) / (z1 - z0)), low = (i) => 56.4 + 4.6 * Math.sqrt(Math.max(0, 1 - ((i / K) * 2 - 1) ** 2)) + (deck(at(i)) - 62.9) * 0.6; m.at(0, 0, 0).ink(C.stone, S.slab, 0.04);
    for (let i = 0; i < K; i++) { const a = at(i), b = at(i + 1), p = low(i), q = low(i + 1), u = deck(a), v = deck(b); for (const k of [-1, 1]) { const x = X + k * T, w = [[x, p, a], [x, q, b], [x, v + 0.5, b], [x, u + 0.5, a]]; m.quad(...(k < 0 ? w : [w[1], w[0], w[3], w[2]])); const xi = X + k * (T - 0.22), n = [[xi, u, a], [xi, v, b], [xi, v + 0.5, b], [xi, u + 0.5, a]]; m.quad(...(k > 0 ? n : [n[1], n[0], n[3], n[2]])); const l = Math.min(x, xi), r = Math.max(x, xi); m.quad([l, v + 0.5, b], [r, v + 0.5, b], [r, u + 0.5, a], [l, u + 0.5, a]); zone.box((l + r) / 2, (a + b) / 2, 0.11, (b - a) / 2, 0, Math.min(u, v) - 0.2, Math.min(u, v) + 0.48); }
      m.quad([X - T, v, b], [X + T, v, b], [X + T, u, a], [X - T, u, a]); m.quad([X - T, p, a], [X + T, p, a], [X + T, q, b], [X - T, q, b], 0.6, 0.6, 0.6, 0.6); zone.box(X, (a + b) / 2, T, (b - a) / 2, 0, Math.max(p, q) - 0.1, Math.min(u, v) - 0.05); }
    zone.floor(X, (z0 + z1) / 2, T, (z1 - z0) / 2, 0, (_, lz) => deck((z0 + z1) / 2 + lz));
    m.ink(C.stone, S.slab, 0.04).at(342, 67.6, 121.6).box(0, 0, 0, 0.75, 2.9, 0.75).ink(C.stone, S.plain, 0.02).box(0, 2.95, 0, 0.9, 0.12, 0.9); m.ink(C.wood, S.wood).box(0, 1.6, -0.74, 0.45, 0.7, 0.05).box(0.74, 1.6, 0, 0.05, 0.7, 0.45); zone.box(342, 121.6, 0.9, 0.9, 0, 64, 70.6); zone.floor(342, 121.6, 0.9, 0.9, 0, 70.67); }
  g.add(m.mesh('coast:oldtown:spans')); return done.length;
}
