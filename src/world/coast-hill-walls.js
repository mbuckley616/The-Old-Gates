/* global THREE */
/* The masonry of the mages’ hill (Session 3720): the walls that hold its terraces up, the way along their tops, the lanes’
   paving, and the great stair on the fountain’s line. Where all of it runs: coast-hill-plan.js. What cuts the stone: the
   gardens’ mason (coast-gardens-kit.js) */
import * as H from './coast-hill-plan.js';
import { SURF } from './kit.js';
import { C, look, lathe } from './coast-gardens-kit.js';
const UP = 0.06, BACK = 4.9;                                 /* the slab’s height over the land, and how far it covers behind a face */

/* a box between two points of the ground, `t` thick, its foot and head following them: drawn as four faces */
export function bar(M, a, b, t, h0, h1, ka = 0.85) {
  const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * t / 2, nz = dx / l * t / 2, P = (p, s, h) => [p[0] + s * nx, p[1] + h, p[2] + s * nz];
  for (const s of [-1, 1]) look(M, P(a, s, h0), P(b, s, h0), P(b, s, h1), P(a, s, h1), nx * s, 0, nz * s, ka, 1);
  look(M, P(a, -1, h1), P(b, -1, h1), P(b, 1, h1), P(a, 1, h1), 0, 1, 0);
  look(M, P(a, -1, h0), P(a, 1, h0), P(a, 1, h1), P(a, -1, h1), -dx, 0, -dz, ka, 1); look(M, P(b, -1, h0), P(b, 1, h0), P(b, 1, h1), P(b, -1, h1), dx, 0, dz, ka, 1);
}
/* a low wall one can lean on, along a line of [x, y, z]: solid, and one can stand on it. `open(x, z)`: left out there */
export function parapet(m, line, o = {}) {
  const S = m.s;
  for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i]; if (o.open && o.open((a[0] + b[0]) / 2, (a[2] + b[2]) / 2)) continue; const l = Math.hypot(b[0] - a[0], b[2] - a[2]), yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), cx = (a[0] + b[0]) / 2, cz = (a[2] + b[2]) / 2, y = (a[1] + b[1]) / 2;
    S.ink(C.stone, SURF.slab, 0.04); bar(S, a, b, 0.34, -0.3, 0.82); S.ink(C.light, SURF.plain, 0.05); bar(S, a, b, 0.5, 0.82, 0.94);
    m.zone.wall(a[0], a[2], b[0], b[2], 0.44, y - 0.6, y + 0.92); m.zone.floor(cx, cz, l / 2 + 0.1, 0.24, yaw, (lx) => H.lerp(a[1], b[1], H.sat(lx / l + 0.5)) + 0.94);
    if (o.pier && i % o.pier === 0) post(m, b[0], b[1], b[2], yaw, i % (o.pier * 2) === 0 ? 'ball' : null); }
}
export function post(m, x, y, z, yaw, on) { m.s.ink(C.light, SURF.plain, 0.05).box(x, y + 0.4, z, 0.3, 0.72, 0.3, yaw, 0.85, 2).box(x, y + 1.15, z, 0.36, 0.06, 0.36, yaw); m.zone.box(x, z, 0.32, 0.32, yaw, y - 0.5, y + 1.2); m.zone.floor(x, z, 0.32, 0.32, yaw, y + 1.21); if (on) m[on](x, y + 1.21, z); }

/* one wall of the plan: its face, its coping, and what covers the ground that leans behind it */
function raise(m, w) {
  const S = m.s, W = w.pts, gone = (a, b) => a.y - a.f < 0.5 && b.y - b.f < 0.5, first = W.findIndex((p) => p.y - p.f >= 0.5), last = W.length - 1 - [...W].reverse().findIndex((p) => p.y - p.f >= 0.5);
  const at = (p, o, y) => [p.x + p.nx * o, y, p.z + p.nz * o];
  for (let i = 1; i < W.length; i++) { const a = W[i - 1], b = W[i]; if (gone(a, b)) continue; const l = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(-(b.z - a.z), b.x - a.x), nx = (a.nx + b.nx) / 2, nz = (a.nz + b.nz) / 2, y = (a.y + b.y) / 2, f = Math.min(a.f, b.f), mid = (o) => [(a.x + b.x) / 2 + nx * o, (a.z + b.z) / 2 + nz * o], along = (lx) => H.lerp(a.y, b.y, H.sat(lx / l + 0.5));
    S.ink(C.stone, SURF.slab, 0.05); look(S, at(a, -0.18, a.f - 1.2), at(b, -0.18, b.f - 1.2), at(b, 0, b.y), at(a, 0, a.y), -nx, 0.05, -nz, 0.72, 1);
    S.ink(C.light, SURF.plain, 0.05); bar(S, at(a, 0.05, a.y), at(b, 0.05, b.y), 0.56, -0.16, UP + 0.02);
    /* the way along it is gravel; a wall behind a garden has a bed on it */
    if (w.walk) { m.p.ink(C.gravel, SURF.plain, 0.03); look(m.p, at(a, 0.3, a.y + UP), at(b, 0.3, b.y + UP), at(b, BACK, b.y + UP), at(a, BACK, a.y + UP), 0, 1, 0); }
    else { m.v.ink(0x55692f, 0, 0.1); look(m.v, at(a, 0.3, a.y + UP), at(b, 0.3, b.y + UP), at(b, BACK, b.y + UP), at(a, BACK, a.y + UP), 0, 1, 0); }
    const c = mid(0.3), q = mid(BACK / 2 - 0.05), r = mid(2.7); m.zone.box(c[0], c[1], l / 2 + 0.12, 0.45, yaw, f - 1.5, y - 0.12); m.zone.floor(q[0], q[1], l / 2 + 0.12, BACK / 2 + 0.1, yaw, (lx) => along(lx) + UP);
    m.zone.pit(r[0], r[1], l / 2 + 0.1, 2.25, yaw, y).top = y + 3;
    if (i % 3 === 0 && b.y - b.f > 1.6) { const p = at(b, -0.1, b.y); S.ink(C.light, SURF.plain, 0.05).box(p[0], (b.y + b.f) / 2 - 0.5, p[2], 0.42, (b.y - b.f) / 2 + 0.4, 0.22, yaw, 0.8); } }
  /* its ends: a pier, and a cheek of wall going back into the ground */
  for (const i of [first, last]) { const p = W[i]; if (!p) continue; const a = at(p, 0, p.f - 1.2), b = at(p, 5.1, p.f - 1.2), y = p.y - p.f + 1.24; S.ink(C.stone, SURF.slab, 0.05); bar(S, a, b, 0.5, 0, y); m.zone.wall(a[0], a[2], b[0], b[2], 0.5, p.f - 1.2, p.y - 0.1); post(m, p.x + p.nx * 0.05, p.y, p.z + p.nz * 0.05, Math.atan2(p.nx, p.nz), 'urn'); }
}

export function buildWalls(m) {
  const X = H.STAIR.x, gap = H.STAIR.half + 0.36;
  for (const w of H.WALLS) { raise(m, w);
    if (w.front !== undefined && w.front < 3) { const y = w.pts[0].y + UP, z = w.pts[0].z + 0.02, on = (i, n) => (i === 0 || i === n ? 'urn' : i % 2 ? null : 'ball'); m.rail(w.pts[0].x + 0.6, z, X - gap, z, y, { on }); m.rail(X + gap, z, w.pts[w.pts.length - 1].x - 0.6, z, y, { on }); }
    else if (w.walk) parapet(m, w.pts.filter((p) => p.y - p.f >= 0.5).map((p) => [p.x, p.y + UP, p.z]), { pier: 4, open: (x, z) => w.front === 3 && Math.abs(x - X) < 6.2 }); }
  /* the top of the great stair cuts the promenade’s parapet between two of its points: made good to the stair’s own cheeks */
  { const w = H.WALLS.find((q) => q.front === 3), y = (x) => { let i = 1; while (i < w.pts.length - 1 && w.pts[i].x < x) i++; const a = w.pts[i - 1], b = w.pts[i]; return H.lerp(a.y, b.y, (x - a.x) / (b.x - a.x)) + UP; }, z = w.pts[0].z, L = w.pts.filter((p) => p.x < X - 3.2).pop().x, R = w.pts.find((p) => p.x > X + 3.2).x;
    if (X - gap - L > 0.2) parapet(m, [[L, y(L), z], [X - gap, y(X - gap), z]]); if (R - X - gap > 0.2) parapet(m, [[X + gap, y(X + gap), z], [R, y(R), z]]); }
}

/* the lanes: gravel, with a band of setts down the middle of the ride */
export function buildLanes(m) {
  const ribbon = (L, o0, o1, up, hex, surf, i0 = 0, i1 = L.length - 1) => { m.p.ink(hex, surf, 0.04); for (let i = i0 + 1; i <= i1; i++) { const a = L[i - 1], b = L[i], P = (q, o) => [q.x - q.tz * o, q.y + up, q.z + q.tx * o]; look(m.p, P(a, o0), P(b, o0), P(b, o1), P(a, o1), 0, 1, 0); } };
  for (const L of [H.RIDE, H.CROWN, H.SHORE]) { const h = L.half, e = L === H.RIDE ? L.length - 2 : L.length - 1; for (const s of [-1, 1]) { ribbon(L, s * 1.5, s * (h - 0.3), 0.05, C.gravel, SURF.plain, 0, e); ribbon(L, s * (h - 0.3), s * h, 0.1, C.light, SURF.plain, 0, e); } ribbon(L, -1.5, 1.5, 0.06, C.flag, SURF.slab, 0, e); }
  for (const L of [H.DOWN, H.UPPATH]) ribbon(L, -1.1, 1.1, 0.05, C.gravel, SURF.plain);
}

/* the great stair: four flights between solid cheeks, and at the second landing two seats that look back at the fountain */
export function buildStair(m) {
  const { x, half, rise } = H.STAIR, F = H.FRONT;
  for (let k = 3; k >= 0; k--) { const y1 = (k === 3 ? H.STAIR.top : F.y[k]) + UP, y0 = k ? F.y[k - 1] + UP : 36.02; m.flight(x, F.z[k], 0, 1, half * 2, y1, y0); }
  for (let k = 0; k < 3; k++) { const y = F.y[k] + UP, z = F.z[k] - 1.75; m.pave(x - 6, x + 6, F.z[k] - 4.9, F.z[k] - 0.3, y + 0.012, C.flag, SURF.slab); for (const s of [-1, 1]) m.lantern(x + s * 6.6, y, z); }
  { const y = F.y[1] + UP, z = F.z[1] - 1.5; for (const s of [-1, 1]) for (const d of [9.5, 14]) m.bench(x + s * d, y, z, 0, 1); }
  /* a landing twice as broad at the head of the second flight, thrown out over the terrace below on either hand */
  for (const s of [-1, 1]) lathe(m.s.ink(C.light, SURF.plain, 0.04), x + s * 6.6, 36, F.z[0] + 10.9, [[0.7, 0], [0.7, 0.3], [0.5, 0.4], [0.5, 1.5], [0.66, 1.62], [0.66, 1.8], [0, 1.8]], 10), m.zone.circle(x + s * 6.6, F.z[0] + 10.9, 0.66, 35.5, 37.8), m.urn(x + s * 6.6, 37.8, F.z[0] + 10.9, 1.25);
}
