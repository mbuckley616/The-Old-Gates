/* global THREE */
/* The great stair of the Mark: what its files draw with (Session 4024). The stone, timber and snow are the house kit's (world/mark-kit-mat.js); what is here is what a street wants and a house does not:
   a wall that climbs with a stair, open roofs on posts, beasts cut out of a plank, ice.
     THE FRAME of all of it: x is metres EAST of the stair's middle (s 306, so the open sea's side is over 0 and the river's under), z is `w` of world/mark-plan.js (the water is +z, up the hill is -z),
   and y is the height over the sea. `S` is a set of pens for one terrace: `S.b` is drawn at any distance, `S.t` within `NEAR` metres, `S.K` makes solid (world/mark-kit-house.js, `Kit`) */
import { on, CITY, level, front } from './mark-plan.js';
import { M, Pen, kitMaterial } from './mark-kit-mat.js';
import { Kit, SNOW } from './mark-kit-house.js';
import { hashStr, stream } from './ironhaven-kit-house.js';

export { M, SNOW, hashStr, stream };
const PI = Math.PI, [ox, oz] = on(0, 0), [wx, wz] = on(0, 1), [hx, hz] = on(CITY.street, 0);
export const WATER = Math.atan2(wx - ox, wz - oz), NEAR = 130;
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = (a, r) => a[Math.floor(r() * a.length) % a.length];
export const TIMBER = [0x3a2b20, 0x54392a, 0x6b4a32, 0x2c211b, 0x7a5638], STONE = [0x5b5f67, 0x666a71, 0x53575f, 0x6c7078], IRON = 0x24262a, ICE = [0xd4e6f2, 0xa9cbe0, 0xbfdcec], GOLD = 0xc08a35;
/* a place of the frame in the region's metres */
const C = Math.cos(WATER), N = Math.sin(WATER);
export const at = (x, z) => [hx + x * C + z * N, hz - x * N + z * C];
export const deck = (k) => level(k) + 0.12, edge = (k) => front(k);

export class Set_ {
  constructor(zone, name) { this.zone = zone; this.name = name; this.b = new Pen(false, 1 << 14); this.t = new Pen(false, 1 << 14); this.p = new Pen(false, 1 << 11); this.w = new Pen(false, 1 << 12); this.K = new Kit(this.b, this.t); this.r = stream(hashStr('mark:street:' + name)); this.home(this.K); this.p.home(this.K.h); this.w.home(this.K.h); }
  home(K) { K.home({ x: hx, z: hz, F: 0, a: WATER, seed: hashStr('street' + this.name) }); return K; }
  /* put into the world: `paving` lies on the land and is stood on as it is drawn, `stair` holds treads (world/mark-parts.js, FOOTING) */
  *into(g, near) {
    const { K, zone } = this; for (const b of K.S) zone.box(...b); for (const c of K.rounds) zone.circle(...c); yield; for (const f of K.tops) zone.floor(...f); yield;
    const mat = kitMaterial(); let tris = 0;
    for (const [P, id, to] of [[this.b, 'body', g], [this.p, 'paving', g], [this.w, 'stair', g], [this.t, 'dressing', near]]) { if (!P.ni) continue; const m = new THREE.Mesh(yield* P.geometrySteps(), mat); m.name = `mark:street:${this.name}:${id}`.replace(/:(paving|stair)$/, ':$1'); m.matrixAutoUpdate = false; m.castShadow = id !== 'paving'; m.receiveShadow = true; to.add(m); tris += m.geometry.index.count / 3; yield; }
    return tris;
  }
}

/* ---------------- floors and walls ---------------- */
/* level ground with snow trodden off it: `f(x, z)` 0 nobody walks there, 1 worn to the stone; in cells of about `c` metres */
export function trod(P, x0, x1, z0, z1, y, f, c = 2) {
  const nx = Math.max(1, Math.round((x1 - x0) / c)), nz = Math.max(1, Math.round((z1 - z0) / c)), F = (x, z) => Math.round(250 * clamp(f(x, z), 0, 1)) || 1; P.ink(SNOW, M.trod, 0);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = lerp(x0, x1, i / nx), b = lerp(x0, x1, (i + 1) / nx), d = lerp(z0, z1, j / nz), e = lerp(z0, z1, (j + 1) / nz), n = P.n; P.T(a, b, d, e, y); [F(a, e), F(b, e), F(b, d), F(a, d)].forEach((v, q) => { P.e[(n + q) * 2 + 1] = v; }); }
}
/* a wall whose top climbs in a straight line from (z0, y0) to (z1, y1), z0 the lower and nearer the water; its foot is level at `foot`. Coped, with snow along it, solid, and one can walk its top */
export function rake(S, x0, x1, z0, y0, z1, y1, foot, { cope = 0x7a7e86, snow = 0.13, tone = STONE[0], mat = M.block, solid = true } = {}) {
  const { b, K } = S, l = Math.hypot(z1 - z0, y1 - y0), ny = Math.abs(z1 - z0) / l, nz = (y1 - y0) / l;
  b.ink(tone, mat, 0.02).quad(x1, foot, z0, x1, foot, z1, x1, y1, z1, x1, y0, z0, 0.72, 1).quad(x0, foot, z1, x0, foot, z0, x0, y0, z0, x0, y1, z1, 0.72, 1).quad(x0, foot, z0, x1, foot, z0, x1, y0, z0, x0, y0, z0, 0.74, 1).quad(x1, foot, z1, x0, foot, z1, x0, y1, z1, x1, y1, z1, 0.74, 1);
  const slab = (a0, a1, h0, h1, col, m, jit) => { const A = (x, h, e) => (e ? [x, y1 + h * ny, z1 + h * nz] : [x, y0 + h * ny, z0 + h * nz]); b.ink(col, m, jit).quad(...A(a0, h1, 0), ...A(a1, h1, 0), ...A(a1, h1, 1), ...A(a0, h1, 1)).quad(...A(a1, h0, 0), ...A(a1, h0, 1), ...A(a1, h1, 1), ...A(a1, h1, 0), 0.8, 1).quad(...A(a0, h0, 1), ...A(a0, h0, 0), ...A(a0, h1, 0), ...A(a0, h1, 1), 0.8, 1).quad(...A(a0, h0, 0), ...A(a1, h0, 0), ...A(a1, h1, 0), ...A(a0, h1, 0), 0.8, 1).quad(...A(a1, h0, 1), ...A(a0, h0, 1), ...A(a0, h1, 1), ...A(a1, h1, 1), 0.8, 1); };
  slab(x0 - 0.09, x1 + 0.09, -0.02, 0.17, cope, M.plain, 0.03); if (snow) slab(x0 - 0.03, x1 + 0.03, 0.17, 0.17 + snow, SNOW, M.snow, 0);
  if (!solid) return; const n = Math.max(2, Math.round(Math.abs(z1 - z0) / 1.1)); for (let i = 0; i < n; i++) { const a = lerp(z0, z1, i / n), c = lerp(z0, z1, (i + 1) / n), t = lerp(y0, y1, (i + 0.5) / n); K.hard(x0, x1, foot - 0.5, t + 0.1, Math.min(a, c), Math.max(a, c)); }
  const zm = (z0 + z1) / 2, hl = Math.abs(z1 - z0) / 2; K.hold(x0, x1, Math.min(z0, z1), Math.max(z0, z1), (lx, lz) => lerp(y1, y0, clamp((lz - zm + hl) / 2 / hl, 0, 1)) + 0.17 + snow);
}

/* ---------------- timber ---------------- */
/* a squared post from y0 to y1, chamfered by a carved band near its head and foot, on a flat stone */
export function post(S, x, z, y0, y1, r = 0.2, { col = TIMBER[0], carved = true, stone = true } = {}) {
  const { b, t, K } = S; b.ink(col, M.grain, 0.05).box(x - r, x + r, y0, y1, z - r, z + r, 63); if (stone) b.ink(0x75777c, M.plain).box(x - r - 0.16, x + r + 0.16, y0 - 0.1, y0 + 0.22, z - r - 0.16, z + r + 0.16, 63);
  if (carved) { t.ink(TIMBER[4], M.carved, 0.04); const q = r + 0.035; for (const [a, c] of [[y0 + 0.9, y0 + 1.75], [y1 - 1.0, y1 - 0.3]]) if (c - a < y1 - y0) t.box(x - q, x + q, a, c, z - q, z + q, 63); }
  K.hard(x - r, x + r, y0 - 0.2, y1, z - r, z + r);
}
/* a shape cut out of a thick plank and stood up: `P` its outline in metres [across, up], one or several; `th` half how thick; it lies along `dir`, a turn from +x toward -z */
export function cutout(b, polys, x, y, z, { k = 1, dir = 0, th = 0.14, col = TIMBER[2], mat = M.carved, flip = 1, edge_ = null } = {}) {
  const c = Math.cos(dir), s = -Math.sin(dir), T = [-s, c], pt = (u, v, o) => [x + u * k * flip * c + T[0] * o, y + v * k, z + u * k * flip * s + T[1] * o];
  for (const P of polys) { const V = P.map(([a, e]) => new THREE.Vector2(a, e)); if (THREE.ShapeUtils.isClockWise(V)) V.reverse(); const F = THREE.ShapeUtils.triangulateShape(V, []);
    b.ink(col, mat, 0.03); for (const [i, j, q] of F) { const A = V[i], B = V[j], D = V[q], front = flip > 0; b.tri(...(front ? pt(A.x, A.y, th) : pt(B.x, B.y, th)), ...(front ? pt(B.x, B.y, th) : pt(A.x, A.y, th)), ...pt(D.x, D.y, th)).tri(...(front ? pt(B.x, B.y, -th) : pt(A.x, A.y, -th)), ...(front ? pt(A.x, A.y, -th) : pt(B.x, B.y, -th)), ...pt(D.x, D.y, -th)); }
    b.ink(edge_ || col, M.grain, 0.03); for (let i = 0; i < V.length; i++) { const A = V[i], B = V[(i + 1) % V.length]; if (flip > 0) b.quad(...pt(B.x, B.y, th), ...pt(A.x, A.y, th), ...pt(A.x, A.y, -th), ...pt(B.x, B.y, -th), 0.9, 0.9); else b.quad(...pt(A.x, A.y, th), ...pt(B.x, B.y, th), ...pt(B.x, B.y, -th), ...pt(A.x, A.y, -th), 0.9, 0.9);
      /* snow lies wherever the edge looks up */
      const dx = (B.x - A.x), dy = (B.y - A.y), l = Math.hypot(dx, dy); if (-dx / l > 0.55 && l * k > 0.12) { const n = 0.09 / k, up = (v, o) => pt(v.x, v.y + n, o); b.ink(SNOW, M.snow, 0); if (flip > 0) b.quad(...up(B, th * 0.92), ...up(A, th * 0.92), ...up(A, -th * 0.92), ...up(B, -th * 0.92)).quad(...pt(B.x, B.y, th * 0.92), ...pt(A.x, A.y, th * 0.92), ...up(A, th * 0.92), ...up(B, th * 0.92)).quad(...pt(A.x, A.y, -th * 0.92), ...pt(B.x, B.y, -th * 0.92), ...up(B, -th * 0.92), ...up(A, -th * 0.92)); else b.quad(...up(A, th * 0.92), ...up(B, th * 0.92), ...up(B, -th * 0.92), ...up(A, -th * 0.92)).quad(...pt(A.x, A.y, th * 0.92), ...pt(B.x, B.y, th * 0.92), ...up(B, th * 0.92), ...up(A, th * 0.92)).quad(...pt(B.x, B.y, -th * 0.92), ...pt(A.x, A.y, -th * 0.92), ...up(A, -th * 0.92), ...up(B, -th * 0.92)); b.ink(edge_ || col, M.grain, 0.03); } } }
}
/* the five beasts of the stair, one to a terrace, each looking along its own x; about two metres long and one tall */
export const BEASTS = {
  whale: [[[-1.0, 0.62], [-1.3, 0.98], [-0.98, 0.9], [-0.8, 1.1], [-0.76, 0.68], [-0.55, 0.46], [-0.1, 0.56], [0.4, 0.66], [0.85, 0.56], [1.08, 0.3], [1.0, 0.06], [0.6, -0.1], [0.16, -0.1], [-0.02, -0.36], [-0.2, -0.06], [-0.6, 0.12], [-0.86, 0.36]]],
  bear: [[[-1.0, 0.5], [-0.94, 0.82], [-0.56, 1.0], [-0.05, 0.96], [0.3, 1.14], [0.56, 1.1], [0.64, 1.26], [0.78, 1.12], [1.0, 0.96], [1.22, 0.82], [1.18, 0.68], [0.9, 0.66], [0.74, 0.52], [0.7, 0.14], [0.86, 0.0], [0.42, 0.0], [0.36, 0.42], [-0.18, 0.4], [-0.4, 0.14], [-0.26, 0.0], [-0.74, 0.0], [-0.8, 0.3]]],
  goat: [[[-0.86, 0.92], [-0.95, 1.08], [-0.72, 0.98], [-0.2, 0.96], [0.2, 1.0], [0.4, 1.34], [0.62, 1.42], [0.96, 1.18], [0.92, 1.06], [0.72, 1.08], [0.68, 0.86], [0.58, 1.04], [0.48, 0.72], [0.44, 0.0], [0.28, 0.0], [0.24, 0.5], [-0.36, 0.52], [-0.5, 0.3], [-0.46, 0.0], [-0.62, 0.0], [-0.72, 0.34], [-0.78, 0.66]], [[0.62, 1.4], [0.5, 1.72], [0.2, 1.84], [-0.1, 1.7], [-0.2, 1.4], [-0.08, 1.38], [0.04, 1.6], [0.22, 1.68], [0.38, 1.58], [0.46, 1.36]]],
  raven: [[[1.12, 1.0], [0.76, 1.18], [0.46, 1.24], [0.22, 1.1], [0.06, 0.86], [-0.32, 0.56], [-0.78, 0.24], [-1.24, -0.02], [-1.0, -0.08], [-1.1, -0.2], [-0.6, -0.04], [-0.16, 0.06], [-0.12, -0.24], [0.14, -0.24], [0.04, 0.08], [0.3, 0.24], [0.46, 0.52], [0.52, 0.84], [0.72, 0.96]]],
  ship: [[[-1.3, 0.92], [-1.18, 0.42], [-0.86, 0.12], [-0.4, 0.0], [0.4, 0.0], [0.86, 0.12], [1.18, 0.42], [1.3, 0.92], [1.06, 0.5], [0.7, 0.36], [0.06, 0.3], [0.06, 0.52], [0.72, 0.56], [0.62, 0.98], [0.72, 1.36], [0.06, 1.38], [0.06, 1.6], [-0.06, 1.6], [-0.06, 1.38], [-0.72, 1.36], [-0.62, 0.98], [-0.72, 0.56], [-0.06, 0.52], [-0.06, 0.3], [-0.7, 0.36], [-1.06, 0.5]]],
};
/* a head to end a beam with: neck, brow and open jaws, looking along its own x */
export const HEAD = [[[-0.9, -0.16], [-0.9, 0.16], [-0.35, 0.24], [-0.05, 0.52], [0.16, 0.46], [0.24, 0.62], [0.36, 0.42], [0.86, 0.3], [1.12, 0.36], [1.06, 0.12], [0.5, 0.1], [0.94, -0.06], [0.98, -0.18], [0.3, -0.16], [-0.2, -0.22]]];
export const OF = [null, null, 'whale', 'bear', 'goat', 'raven', 'ship'];

/* ---------------- roofs with nothing under them but posts ---------------- */
/* a roof of `n` sides round a place, by its rings from the eaves up, [radius, height]; `rot` turns it. Shingled over, boarded under, snow on it from `from` of the way up the lowest ring. The last ring may
   be a point (radius 0) or open */
export function spire(S, cx, cz, n, rings, { rot = 0, from = 0.3, col = 0x3b4048, under = TIMBER[1], snow = 0.2, hip = TIMBER[0], hold = true } = {}) {
  const { b, t, r, K } = S, P = (i, j, o = 0) => { const a = rot + i / n * PI * 2, R = rings[j][0]; return [cx + Math.cos(a) * R, rings[j][1] + o, cz + Math.sin(a) * R]; }, mix = (A, B, q) => A.map((v, i) => lerp(v, B[i], q));
  const lift = Array.from({ length: n }, () => lerp(from - 0.12, from + 0.16, r()));
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const A = P(i, j), B = P(i + 1, j), D = P(i + 1, j + 1), E = P(i, j + 1), tip = rings[j + 1][0] < 0.02, th = (q) => [q[0], q[1] - 0.16, q[2]];
    b.ink(col, M.shingle, 0.05); if (tip) b.tri(...B, ...A, ...E, 0.9, 1); else b.quad(...B, ...A, ...E, ...D, 0.9, 1); b.ink(under, M.board, 0.05); if (tip) b.tri(...th(A), ...th(B), ...th(E), 0.55, 0.5); else b.quad(...th(A), ...th(B), ...th(D), ...th(E), 0.55, 0.5);
    if (!j) b.ink(TIMBER[4], M.grain).quad(...th(B), ...th(A), ...A, ...B, 0.9, 1); if (j === rings.length - 2 && !tip) b.ink(TIMBER[4], M.grain).quad(...th(E), ...th(D), ...D, ...E, 0.7, 0.8);
    /* the snow: thicker toward the top, its lower edge ragged */
    const l0 = j ? 0 : lift[i], l1 = j ? 0 : lift[(i + 1) % n], s = snow * lerp(0.7, 1, j / rings.length), up = (q, h) => [q[0], q[1] + h, q[2]], a = mix(A, E, l0), c = mix(B, D, l1); b.ink(SNOW, M.snow, 0);
    if (tip) b.tri(...up(c, s * 0.8), ...up(a, s * 0.8), ...up(E, s), 0.95, 1); else b.quad(...up(c, s * 0.8), ...up(a, s * 0.8), ...up(E, s), ...up(D, s), 0.95, 1); if (!j) b.quad(...c, ...a, ...up(a, s * 0.8), ...up(c, s * 0.8), 0.85, 0.95);
    b.ink(hip, M.grain); if (!tip || true) b.beam(...th(A), ...th(E), 0.1); }
  if (hold) { const R0 = rings[0][0] * Math.cos(PI / n), top = (lx, lz) => { let d = 0; for (let i = 0; i < n; i++) { const a = rot + (i + 0.5) / n * PI * 2; d = Math.max(d, lx * Math.cos(a) + lz * Math.sin(a)); } d /= Math.cos(PI / n); for (let j = 0; j < rings.length - 1; j++) if (d >= rings[j + 1][0]) return lerp(rings[j][1], rings[j + 1][1], clamp((rings[j][0] - d) / (rings[j][0] - rings[j + 1][0] || 1), 0, 1)) + 0.16; return rings[rings.length - 1][1] + 0.16; }; K.hold(cx - R0, cx + R0, cz - R0, cz + R0, (x, z) => top(x - cx, z - cz)); K.tops[K.tops.length - 1][6] = true; }
}
/* a gabled roof, its ridge along x (or z, with `turn` 1) in the frame's own axes about (cx, cz): `L` half the ridge, `W` half the width, eaves at `E`, `R` more at the ridge. `hole` half the length of the gap in
   its ridge, a small roof of its own over it, where the smoke goes out */
export function gable(S, cx, cz, turn, L, W, E, R, { col = 0x3b4048, under = TIMBER[1], hole = 0, snow = 0.24, horns = true, lift = 0.7, barge = TIMBER[4], hold = true, from = 0.16 } = {}) {
  const { b, t, K, r } = S; K.at(cx, cz, turn); const prof = [[W, E], [W * 0.56, E + R * 0.36], [hole ? W * 0.2 : 0, E + R * (hole ? 0.76 : 1)], [0, E + R]], ends = [-L, -L * 0.5, ...(hole ? [-hole, hole] : [0]), L * 0.5, L], up = (x) => lift * Math.abs(x / L) ** 2.4;
  const face = (sd, x0, x1, p, q, o, colr, m, k = 1, o0 = o) => { const [z0, y0] = p, [z1, y1] = q, A = [x0, y0 + up(x0) + o0, sd * z0], B = [x1, y0 + up(x1) + o0, sd * z0], D = [x1, y1 + up(x1) + o, sd * z1], F = [x0, y1 + up(x0) + o, sd * z1]; b.ink(colr, m, m === M.snow ? 0 : 0.05); return sd > 0 ? b.quad(...A, ...B, ...D, ...F, k * 0.92, k) : b.quad(...B, ...A, ...F, ...D, k * 0.92, k); };
  const inside = (sd, x0, x1, p, q) => { const [z0, y0] = p, [z1, y1] = q, o = -0.17, A = [x0, y0 + up(x0) + o, sd * z0], B = [x1, y0 + up(x1) + o, sd * z0], D = [x1, y1 + up(x1) + o, sd * z1], F = [x0, y1 + up(x0) + o, sd * z1]; b.ink(under, M.board, 0.05); return sd > 0 ? b.quad(...B, ...A, ...F, ...D, 0.6, 0.5) : b.quad(...A, ...B, ...D, ...F, 0.6, 0.5); };
  const n = 3; for (const sd of [-1, 1]) for (let i = 0; i < ends.length - 1; i++) { const x0 = ends[i], x1 = ends[i + 1], gap = hole && x0 >= -hole - 0.01 && x1 <= hole + 0.01; for (let j = 0; j < n; j++) { if (gap && j === 2) continue; if (!hole && j === 2) continue; const p = prof[j], q = j === 1 && !hole ? prof[3] : prof[j + 1]; face(sd, x0, x1, p, q, 0, col, M.shingle); inside(sd, x0, x1, p, q);
      /* snow, slid a little from the eaves */ const lo = j ? p : [lerp(p[0], q[0], from + 0.14 * r()), 0]; if (!j) lo[1] = lerp(p[1], q[1], (p[0] - lo[0]) / (p[0] - q[0])); const o = snow * (j ? 1 : 0.7); face(sd, x0, x1, lo, q, snow, SNOW, M.snow, 1, o); if (!j) { const y = lo[1]; const A = [x0, y + up(x0), sd * lo[0]], B = [x1, y + up(x1), sd * lo[0]]; sd > 0 ? b.quad(...A, ...B, B[0], B[1] + o, B[2], A[0], A[1] + o, A[2], 0.85, 0.95) : b.quad(...B, ...A, A[0], A[1] + o, A[2], B[0], B[1] + o, B[2], 0.85, 0.95); } }
    /* the eaves' edge */ const y = E - 0.17; b.ink(TIMBER[4], M.grain); const A = [x0, y + up(x0), sd * W], B = [x1, y + up(x1), sd * W]; sd > 0 ? b.quad(...A, ...B, B[0], B[1] + 0.17, B[2], A[0], A[1] + 0.17, A[2]) : b.quad(...B, ...A, A[0], A[1] + 0.17, A[2], B[0], B[1] + 0.17, B[2]); }
  /* the ends: snow's thickness, and boards along the slope, carved, that cross over the ridge as horns */
  for (const e of [-1, 1]) for (const sd of [-1, 1]) { const x = e * (L + 0.06), y = up(L), P3 = [prof[0], prof[1], prof[3]]; b.ink(SNOW, M.snow, 0); for (let j = 0; j < 2; j++) { const [z0, y0] = P3[j], [z1, y1] = P3[j + 1]; b.two(e * L, y0 + y, sd * z0, e * L, y1 + y, sd * z1, e * L, y1 + y + snow, sd * z1, e * L, y0 + y + (j ? snow : 0.02), sd * z0); } b.ink(barge, M.carved, 0.03); for (let j = 0; j < 2; j++) b.beam(x, P3[j][1] + y - 0.02, sd * P3[j][0], x, P3[j + 1][1] + y - 0.02, sd * P3[j + 1][0], 0.2, 0.07); if (horns) b.beam(x, E + R + y - 0.02, 0, x + e * 0.35, E + R + y + 1.5, -sd * 1.25, 0.17, 0.07).beam(x + e * 0.35, E + R + y + 1.5, -sd * 1.25, x + e * 0.75, E + R + y + 2.15, -sd * 1.1, 0.12, 0.06); }
  if (hole) { const h = hole + 0.5, Y = E + R + 0.75, w = W * 0.34; for (const sd of [-1, 1]) { b.ink(col, M.shingle).quad(...(sd > 0 ? [-h, Y - w * 0.8, w, h, Y - w * 0.8, w, h, Y, 0, -h, Y, 0] : [h, Y - w * 0.8, -w, -h, Y - w * 0.8, -w, -h, Y, 0, h, Y, 0])); b.ink(TIMBER[1], M.board).quad(...(sd > 0 ? [h, Y - w * 0.8 - 0.1, w, -h, Y - w * 0.8 - 0.1, w, -h, Y - 0.1, 0, h, Y - 0.1, 0] : [-h, Y - w * 0.8 - 0.1, -w, h, Y - w * 0.8 - 0.1, -w, h, Y - 0.1, 0, -h, Y - 0.1, 0]), 0.6, 0.5); b.ink(SNOW, M.snow, 0).quad(...(sd > 0 ? [-h, Y - w * 0.62 + 0.14, w * 0.78, h, Y - w * 0.62 + 0.14, w * 0.78, h, Y + 0.2, 0, -h, Y + 0.2, 0] : [h, Y - w * 0.62 + 0.14, -w * 0.78, -h, Y - w * 0.62 + 0.14, -w * 0.78, -h, Y + 0.2, 0, h, Y + 0.2, 0])); for (const e of [-1, 1]) b.ink(TIMBER[0], M.grain).beam(e * hole, E + R * 0.7, sd * W * 0.2, e * hole, Y - w * 0.6, sd * W * 0.2, 0.08); } }
  if (hold) { K.hold(-L, L, -W, W, (x, z) => { const [ax, az] = K.own(0, 0), u = turn & 1 ? z - az : x - ax, v = Math.abs(turn & 1 ? x - ax : z - az), y = v > prof[1][0] ? lerp(prof[1][1], prof[0][1], (v - prof[1][0]) / (prof[0][0] - prof[1][0])) : lerp(prof[3][1], prof[1][1], v / prof[1][0]); return y + up(u) + snow * 0.8; }); K.tops[K.tops.length - 1][6] = true; }
  K.at(0, 0, 0);
}

/* ---------------- ice ---------------- */
/* water that froze as it ran down: a lumpy column from (x, y1, z) to y0, thick `r1` at its head and `r0` at its foot */
export function icicle(S, x, z, y0, y1, r0, r1, n = 7, rows = 5, tone = 0) {
  const { b, r } = S, q = Array.from({ length: rows + 1 }, () => lerp(0.8, 1.24, r())), lean = [lerp(-0.25, 0.25, r()), lerp(-0.1, 0.35, r())], P = (i, j) => { const a = i / n * PI * 2, t = j / rows, R = lerp(r0, r1, t) * q[j] * (1 + 0.16 * Math.sin(i * 2.1 + j)); return [x + lean[0] * (1 - t) + Math.cos(a) * R, lerp(y0, y1, t), z + lean[1] * (1 - t) + Math.sin(a) * R]; };
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { b.ink(ICE[(i + j + tone) % 3], M.ice, 0.08).quad(...P(i + 1, j), ...P(i, j), ...P(i, j + 1), ...P(i + 1, j + 1), 0.86 + 0.14 * j / rows, 0.9 + 0.1 * j / rows); } for (let i = 0; i < n; i++) b.ink(SNOW, M.snow, 0).tri(...P(i + 1, rows), ...P(i, rows), x, y1 + 0.12, z);
}
/* a shape's own banner: a long cloth on a yard, hung from (x, y, z) down, looking `dir` as a cut-out lies; a beast on it */
export function banner(S, x, y, z, w, h, col, beast, { sign = 0xcfc3a6, side = 0, pole = true } = {}) {
  const { b, t } = S, P = side ? (u, v, o) => [x + o * side, v, z - u * side] : (u, v, o) => [x + u, v, z + o]; b.flag = 0; const rows = 6; for (let i = 0; i < rows; i++) { const y0 = y - h * (i + 1) / rows, y1 = y - h * i / rows; const tail = i === rows - 1; b.ink(col, M.cloth, 0.02); if (!tail) b.two(...P(-w, y0, 0), ...P(w, y0, 0), ...P(w, y1, 0), ...P(-w, y1, 0)); else { b.two(...P(-w, y0, 0), ...P(-w * 0.1, y1 - 0.02, 0), ...P(-w * 0.1, y1, 0), ...P(-w, y1, 0)); b.two(...P(w * 0.1, y1 - 0.02, 0), ...P(w, y0, 0), ...P(w, y1, 0), ...P(w * 0.1, y1, 0)); } }
  b.ink(GOLD, M.cloth, 0.02); for (const s of [-1, 1]) b.quad(...P(s * w - 0.09 * (s > 0 ? 1 : 0), y - h * 0.82, 0.03), ...P(s * w + 0.09 * (s > 0 ? 0 : 1), y - h * 0.82, 0.03), ...P(s * w + 0.09 * (s > 0 ? 0 : 1), y, 0.03), ...P(s * w - 0.09 * (s > 0 ? 1 : 0), y, 0.03));
  if (beast) { const k = w * 0.74, Q = side ? { dir: side > 0 ? PI / 2 : -PI / 2 } : { dir: 0 }, o = P(0, y - h * 0.42 - k * 0.5, 0.05); const c = Math.cos(Q.dir), s = -Math.sin(Q.dir); b.ink(sign, M.cloth, 0); for (const poly of BEASTS[beast]) { const V = poly.map(([a, e]) => new THREE.Vector2(a, e)); if (THREE.ShapeUtils.isClockWise(V)) V.reverse(); for (const f of THREE.ShapeUtils.triangulateShape(V, [])) b.tri(...f.flatMap((i) => [o[0] + V[i].x * k * c, o[1] + V[i].y * k, o[2] + V[i].x * k * s])); } }
  if (pole) b.ink(TIMBER[0], M.grain).beam(...P(-w - 0.3, y + 0.06, 0), ...P(w + 0.3, y + 0.06, 0), 0.07);
}
/* the coals and logs of a fire on the ground, `r` metres across; what burns over it is a row of `fires` */
export function logs(S, x, y, z, R) { const { b, K, r } = S; b.ink(0xff6a1c, M.fire, 0.05).drum(x, y, z, R * 0.92, R * 0.5, 0.22 * R + 0.12, 10); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + r() * 0.5, l = R * lerp(0.8, 1.05, r()); b.ink(i % 3 ? 0x2a1a10 : 0x3d2817, M.grain, 0.1).beam(x + Math.cos(a) * l, y + 0.05, z + Math.sin(a) * l, x + Math.cos(a) * 0.12, y + R * lerp(0.75, 1.05, r()), z + Math.sin(a) * 0.12, 0.1 * R + 0.02); } }
