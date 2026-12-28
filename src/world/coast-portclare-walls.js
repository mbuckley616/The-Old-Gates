/* Portclare's wall (Session 3723): 11 m of it, eight towers, the gate that looks down the street, a walk along the top that
   goes all the way round but for one breach. What is drawn is what is solid (coast-portclare-stone.js) */
import { heightAt } from './land.js';
import { lerp, rng } from '../core/util.js';
import { C, B, S, WD, Stone, yawOf, dirOf, lowest, door, sign } from './coast-portclare-stone.js';
import { TOWERS, TR, RUNS, HIGH, THICK, BREACH, GATE, gateAt, TOWN } from './coast-portclare-plan.js';
import { inPoly } from './coast-plan.js';

const TAU = Math.PI * 2, CAPPED = [1, 3, 4, 6];   /* the towers that have kept their roofs */
let Y = null;
/* the walk's height at each tower, and at the gate: from the ground, once the land is baked */
export const walkY = () => Y || (Y = Object.assign(TOWERS.map(([x, z]) => Math.round((heightAt(x, z) + HIGH) * 20) / 20), { gate: Math.round((heightAt(GATE.x, GATE.z) + HIGH + 0.4) * 20) / 20 }));
const doors = TOWERS.map(() => []);           // where each tower is entered from the walk: angles

/* one straight length of wall from a to b, its walk at ya to yb. `outN`: the way out of the town */
function run(M, a, b, ya, yb, more) {
  const [ux, uz, l] = dirOf(a, b), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], sg = inPoly(mid[0] - uz * 6, mid[1] + ux * 6, TOWN) ? -1 : 1, o = [-uz * sg, ux * sg], yaw = yawOf(a, b), n = Math.max(1, Math.ceil(l / 6)), zone = M.zone;
  const P = (t, k, y) => [a[0] + ux * l * t + o[0] * k, y, a[1] + uz * l * t + o[1] * k], face = (p, q, r, s, k0, k1) => (sg > 0 ? M.quad(p, q, r, s, k0, k0, k1, k1) : M.quad(q, p, s, r, k0, k0, k1, k1));
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, y0 = lerp(ya, yb, t0), y1 = lerp(ya, yb, t1), A = [P(t0, 0, 0)[0], P(t0, 0, 0)[2]], D = [P(t1, 0, 0)[0], P(t1, 0, 0)[2]], gl = lowest(A, D, 3.4) - 1.2, fy = gl + 3.6;
    /* outside: a battered foot, the face, and a string under the walk; inside: the face alone */
    M.ink(C.dark, B, 0.05); face(P(t0, THICK + 0.7, gl), P(t1, THICK + 0.7, gl), P(t1, THICK, fy), P(t0, THICK, fy), 0.7, 0.95);
    M.ink(C.wall, B, 0.05); face(P(t0, THICK, fy), P(t1, THICK, fy), P(t1, THICK, y1), P(t0, THICK, y0), 0.92, 1);
    face(P(t1, -THICK, gl), P(t0, -THICK, gl), P(t0, -THICK, y0), P(t1, -THICK, y1), 0.8, 1);
    M.ink(C.pale, S, 0.06); face(P(t0, THICK, y0), P(t1, THICK, y1), P(t1, -THICK, y1), P(t0, -THICK, y0), 1, 1);
    const m = [(A[0] + D[0]) / 2, (A[1] + D[1]) / 2], h = l / n / 2; if (zone) { zone.box(m[0], m[1], h + 0.02, THICK, yaw, gl, Math.min(y0, y1) - 0.02); zone.box(m[0] + o[0] * (THICK + 0.25), m[1] + o[1] * (THICK + 0.25), h, 0.3, yaw, gl, gl + 2.2); }
    M.ink(C.coping, S, 0.05).box(m[0] + o[0] * (THICK + 0.06), (y0 + y1) / 2 - 0.32, m[1] + o[1] * (THICK + 0.06), h, 0.12, 0.12, yaw);
  }
  if (zone) zone.floor(mid[0], mid[1], l / 2, THICK, yaw, (lx) => lerp(ya, yb, Math.max(0, Math.min(1, lx / l + 0.5))));
  M.ink(C.wall, B, 0.05); const e = THICK - 0.27; M.parapet([a[0] + o[0] * e, a[1] + o[1] * e], [b[0] + o[0] * e, b[1] + o[1] * e], [ya, yb], { gone: 0.06, ...more });
  return { o, u: [ux, uz], l, yaw };
}
/* a tower the walk goes through: solid to the walk, a room open at its doors, and a floor over it */
function tower(M, i) {
  const [x, z] = TOWERS[i], y = walkY()[i], N = 16, lo = Math.min(...Array.from({ length: 9 }, (_, k) => heightAt(x + Math.cos(k) * TR * (k ? 1 : 0), z + Math.sin(k) * TR * (k ? 1 : 0)))) - 1.5, ri = TR - 1.05, head = y + 2.75, top = y + 4.6, zone = M.zone, open = doors[i];
  M.ink(C.wall, B, 0.05).round(x, lo, y, z, TR, N, { batter: 1.13 });
  /* the room's wall, cut at its doors */
  const w = Math.asin(1.15 / TR), at = (a, r) => [x + Math.cos(a) * r, z + Math.sin(a) * r], ds = open.map((a) => ((a % TAU) + TAU) % TAU).sort((a, b) => a - b), arcs = ds.length ? ds.map((a, k) => { let e = ds[(k + 1) % ds.length] - w; if (e <= a + w) e += TAU; return [a + w, e, false]; }).concat(ds.map((a) => [a - w, a + w, true])) : [[0, TAU, false]];
  for (const [a0, a1, way] of arcs) {
    const n = Math.max(1, Math.round((a1 - a0) / (TAU / N))), da = (a1 - a0) / n, y0 = way ? head : y;
    for (let k = 0; k < n; k++) {
      const a = a0 + k * da, b = a + da, m = (a + b) / 2, [p, q] = [at(a, TR), at(b, TR)], [r, s] = [at(a, ri), at(b, ri)], V = (v, h) => [v[0], h, v[1]];
      M.ink(C.wall, B, 0.05).quad(V(q, y0), V(p, y0), V(p, top), V(q, top), 0.95, 0.95, 1, 1); M.ink(C.dark, B, 0.05).quad(V(r, y0), V(s, y0), V(s, top - 0.5), V(r, top - 0.5), 0.6, 0.6, 0.5, 0.5);
      if (way) M.quad(V(p, y0), V(q, y0), V(s, y0), V(r, y0), 0.6, 0.6, 0.6, 0.6); else { M.ink(C.coping, B, 0.05); if (!k) M.quad(V(p, y0), V(r, y0), V(r, head), V(p, head), 0.8, 0.8, 0.8, 0.8); if (k === n - 1) M.quad(V(s, y0), V(q, y0), V(q, head), V(s, head), 0.8, 0.8, 0.8, 0.8); }
      const mr = (TR + ri) / 2 * Math.cos(da / 2), c = at(m, mr); if (zone) zone.box(c[0], c[1], (TR - ri) / 2, TR * Math.sin(da / 2), -m, y0, top);
      if (!way && k % 2 && n > 2) { const f = at(m, TR * Math.cos(da / 2)); M.ink(C.black, 0, 0).box(f[0], y + 1.9, f[1], 0.03, 0.75, 0.1, -m); }
    }
  }
  /* its ceiling, its top, and the teeth or the tiles over them */
  M.ink(C.dark, B, 0.05); for (let k = 0; k < N; k++) { const p = at(k / N * TAU, ri), q = at((k + 1) / N * TAU, ri); M.tri([p[0], top - 0.5, p[1]], [q[0], top - 0.5, q[1]], [x, top - 0.5, z], 0.45, 0.45, 0.45); }
  M.ink(C.pale, B, 0.05).round(x, top - 0.5, top + 0.35, z, TR + 0.4, N, { high: true, sole: true });
  if (CAPPED.includes(i)) { M.ink(C.wall, B, 0.05).round(x, top + 0.35, top + 1.1, z, TR - 0.3, N, { floor: false, cap: false }); M.ink(C.tile, 0, 0.12).drum(x, top + 0.95, z, TR + 0.5, 0, 5.2, N, false, 0.8, true); M.ink(C.iron, 0).drum(x, top + 5.9, z, 0.07, 0.04, 1.5, 5); M.peak(x, z, TR + 0.5, top + 0.95, top + 6.15); }
  else for (let k = 0; k < N; k++) { const a = at(k / N * TAU, TR + 0.1), b = at((k + 1) / N * TAU, TR + 0.1); if (i === 7 && k > 8 && k < 13) continue; M.ink(C.wall, B, 0.05).parapet(a, b, top + 0.35, { pitch: 3 }); }
}
/* a point of the line a to b that is `r` from (cx, cz), going from b's side toward it */
const reach = (c, a, b, r) => { const [ux, uz, l] = dirOf(a, b); for (let t = 0; t < l; t += 0.05) if (Math.hypot(a[0] + ux * t - c[0], a[1] + uz * t - c[1]) > r) return [a[0] + ux * t, a[1] + uz * t]; return b; };

function gate(M, D, y) {
  const g = GATE, yaw = yawOf([0, 0], g.d), side = (g.half - g.way) / 2, lo = heightAt(g.x, g.z) - 2.5, y0 = heightAt(g.x, g.z), head = y0 + g.head;
  for (const s of [-1, 1]) { const [x, z] = gateAt(0, s * (g.way + side)); M.ink(C.wall, B, 0.05).block(x, lo, y, z, g.deep, side, yaw, { floor: false, foot: 0.75 }); }
  { M.ink(C.wall, B, 0.05).box(g.x, (head + y) / 2, g.z, g.deep, (y - head) / 2, g.way, yaw, 1); if (M.zone) { M.zone.box(g.x, g.z, g.deep, g.way, yaw, head, y - 0.01); M.zone.floor(g.x, g.z, g.deep, g.half, yaw, y, true); } M.ink(C.pale, S, 0.05).box(g.x, y + 0.01, g.z, g.deep, 0.012, g.half, yaw, 1, 2); }
  /* the round head of the passage at each mouth, its ring of stones, and the teeth of the grate hung in it */
  for (const f of [-1, 1]) for (let k = 0; k < 12; k++) {
    const a = k / 12 * Math.PI, b = (k + 1) / 12 * Math.PI, q = (t, r, off) => { const [x, z] = gateAt(f * (g.deep + off), Math.cos(t) * r); return [x, head - g.way + Math.sin(t) * r, z]; }, V = (p, h) => [p[0], h, p[2]], A = q(a, g.way, 0.03), E = q(b, g.way, 0.03), two = (p, r, s, t) => { M.quad(p, r, s, t); M.quad(r, p, t, s); };
    M.ink(C.wall, B, 0.05); two(A, E, V(E, head + 0.02), V(A, head + 0.02)); M.ink(C.coping, S, 0.08); two(q(a, g.way - 0.02, 0.09), q(b, g.way - 0.02, 0.09), q(b, g.way + 0.62, 0.09), q(a, g.way + 0.62, 0.09));
  }
  D.ink(C.grey, WD, 0.1); for (let k = -4; k <= 4; k++) { const [x, z] = gateAt(-g.deep + 1.1, k * 0.58); D.box(x, head - 0.45, z, 0.06, 0.75, 0.06, yaw); } for (const h of [-0.1, -0.7]) { const [x, z] = gateAt(-g.deep + 1.1, 0); D.box(x, head + h, z, 0.05, 0.06, g.way - 0.1, yaw); }
  /* its two leaves, stood open against the walls of the passage */
  for (const s of [-1, 1]) { const [x, z] = gateAt(-g.deep + 3.4, s * (g.way - 0.1)); D.ink(C.door, WD, 0.2).box(x, y0 + 1.7, z, 1.35, 1.8, 0.07, yaw); D.ink(C.iron, 0); for (const h of [0.5, 1.7, 2.9]) D.box(x, y0 + h, z, 1.3, 0.06, 0.09, yaw); }
  /* an anchor cut over the outer mouth: whose town it was */
  { const [x, z] = gateAt(-g.deep - 0.06, 0), Yt = head + 2.6, bx = (u, v, a, h) => D.box(x + g.n[0] * u, Yt + v, z + g.n[1] * u, 0.1, h, a, yaw); D.ink(C.coping, S, 0.05); bx(0, 0, 1.6, 1.7); D.ink(C.dark, S, 0.05); const w = 0.06, by = (u, v, a, h) => D.box(x + g.n[0] * u - g.d[0] * w, Yt + v, z + g.n[1] * u - g.d[1] * w, 0.1, h, a, yaw); by(0, 0, 0.13, 1.2); by(0, 0.75, 0.6, 0.12); by(0, -1.1, 0.95, 0.13); by(-0.9, -0.8, 0.13, 0.35); by(0.9, -0.8, 0.13, 0.35); by(0, 1.3, 0.28, 0.13); }
  /* two drums before the outer mouth, tiled: far enough out that the walk goes by behind the west one */
  for (const s of [-1, 1]) { const [x, z] = gateAt(-g.deep - 2.4, s * (g.half - 1.1)); M.ink(C.wall, B, 0.05).round(x, lo, y + 2.2, z, 2.7, 12, { batter: 1.12, floor: false, cap: false }); M.ink(C.coping, S, 0.05).round(x, y + 2.2, y + 2.6, z, 3, 12, { sole: true, high: true }); M.ink(C.tile, 0, 0.12).drum(x, y + 2.55, z, 3.15, 0, 3.8, 12, false, 0.8, true); M.peak(x, z, 3.15, y + 2.55, y + 6.35); M.ink(C.black, 0, 0); for (const h of [-4, -0.4]) { const [p, q] = gateAt(-g.deep - 5.12, s * (g.half - 1.1)); M.box(p, y + h, q, 0.05, 0.7, 0.11, yaw); } }
  /* the parapets of its top, left open where the walk comes in */
  const R = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => gateAt(a * (g.deep - 0.27), b * (g.half - 0.27)));
  for (let k = 0; k < 4; k++) M.ink(C.wall, B, 0.05).parapet(R[k], R[(k + 1) % 4], y, { pitch: 2.2, skip: (x, z) => Math.abs(z - (GATE.z + (x < GATE.x ? 0.035 * (GATE.x - x) : -0.052 * (x - GATE.x)))) < 3.5 && Math.abs(x - GATE.x) > 4.6 });
}
/* the breach: the wall's two broken ends, and what fell */
function breach(M, a, b, ya, yb) {
  const [ux, uz, l] = dirOf(a, b), t = (BREACH.x - a[0]) / (ux * l), c = [a[0] + ux * l * t, a[1] + uz * l * t], y = lerp(ya, yb, t), R = rng('coast:portclare:breach'), yaw = yawOf(a, b), g = heightAt(c[0], c[1]), sg = inPoly(c[0] - uz * 6, c[1] + ux * 6, TOWN) ? -1 : 1;
  const A = [c[0] - ux * BREACH.half, c[1] - uz * BREACH.half], D = [c[0] + ux * BREACH.half, c[1] + uz * BREACH.half], at = lerp(ya, yb, t - BREACH.half / l), bt = lerp(ya, yb, t + BREACH.half / l);
  const near = { gone: 0.35, skip: (x, z) => Math.hypot(x - c[0], z - c[1]) < 11 }; run(M, a, A, ya, at, near); run(M, D, b, bt, yb, near);
  /* the ends, stepped down into the gap a course or two at a time */
  M.ink(C.dark, B, 0.08); for (const [p, s, yy] of [[A, 1, at], [D, -1, bt]]) for (let k = 0; k < 6; k++) { const out = R.range(0.35, 1.15) * (0.45 + k * 0.14), top = yy - 0.8 - k * (HIGH - 1) / 6, w = THICK * R.range(0.55, 0.98), q = [p[0] + ux * s * (out / 2 - 0.2), p[1] + uz * s * (out / 2 - 0.2)]; M.block(q[0], top - (HIGH - 1) / 6 - 0.2, top, q[1], out / 2 + 0.2, w, yaw, { high: true }); }
  for (let k = 0; k < 34; k++) { const u = R.range(-3.2, 3.2), v = R.range(-6.5, 6.5) * (k < 14 ? 0.5 : 1), s = R.range(0.45, 1.15) * (k < 14 ? 1.2 : 0.8), x = c[0] + ux * u - uz * v * sg, z = c[1] + uz * u + ux * v * sg, h = heightAt(x, z), top = h + (k < 14 ? R.range(0.5, 1.7) : R.range(0.2, 0.7)); M.ink(k % 3 ? C.wall : C.dark, B, 0.15).block(x, h - 0.6, top, z, s, s * R.range(0.5, 0.85), R() * 3.1); }
  /* what tells of it from the gate and from the other side of the town: the frame that was put up to mend it, two poles higher
     than any tower's floor, with what is left of its cloth; and on the walk each side a bar across, with room to go by */
  const V = (u, v, h) => [c[0] + ux * u - uz * v * sg, h, c[1] + uz * u + ux * v * sg], out = V(0, 1, 0), O = (Math.hypot(out[0] - 380, out[2] - 720) > Math.hypot(c[0] - 380, c[1] - 720) ? 1 : -1) * (THICK + 1.5);
  M.ink(C.grey, WD, 0.12); for (const u of [-4.6, -0.2, 4.6]) { const p = V(u, O, 0), top = y + (u ? 11 : 6); M.bar([p[0], g - 1, p[2]], [p[0], top, p[2]], 0.13); if (M.zone) M.zone.circle(p[0], p[2], 0.15, g - 1, top); } for (const h of [y - 6, y - 2.4, y + 1.6, y + 5, y + 9.6]) M.bar(V(-5.4, O, h), V(5.4, O, h + 0.25), 0.08); M.bar(V(-4.6, O, y - 6), V(4.6, O, y + 1.6), 0.06); M.bar(V(4.6, O, y + 1.6), V(-4.6, O, y + 5), 0.06);
  M.ink(C.wood, WD, 0.2); for (const [u, w] of [[-2.9, 1.5], [2.4, 2]]) for (const s of [-0.28, 0.28]) M.bar(V(u - w, O + s, y - 2.24), V(u + w, O + s * 0.7, y - 2.2), 0.11);
  for (const [u, w, h, l] of [[-2.7, 1.8, 9.7, 5.4], [-0.1, 0.7, 5.1, 2.4], [2.7, 1.8, 9.75, 7]]) { const n = 5; for (let k = 0; k < n; k++) { const a0 = u - w + 2 * w * k / n, a1 = u - w + 2 * w * (k + 1) / n, d0 = l * (0.55 + 0.45 * Math.abs(Math.sin(k * 2.3 + u))), d1 = l * (0.55 + 0.45 * Math.abs(Math.sin((k + 1) * 2.3 + u))), q = [V(a0, O + 0.1, y + h), V(a1, O + 0.1, y + h), V(a1, O + 0.45 + 0.1 * (k % 2), y + h - d1), V(a0, O + 0.45 + 0.1 * ((k + 1) % 2), y + h - d0)]; M.ink(k % 3 ? 0x8f3a2a : 0x7c3426, 6, 0.1).quad(q[0], q[1], q[2], q[3]); M.quad(q[3], q[2], q[1], q[0]); } }
  for (const s of [-1, 1]) { const u = s * (BREACH.half + 6), yy = lerp(ya, yb, t + u / l), side = Math.sign(O); M.ink(C.wood, WD, 0.2); for (const v of [side * (THICK - 0.5), side * 0.95]) { const p = V(u, v, 0); M.bar([p[0], yy - 0.1, p[2]], [p[0], yy + 1.1, p[2]], 0.08); } M.bar(V(u, side * (THICK - 0.3), yy + 0.95), V(u, side * 0.75, yy + 0.85), 0.07); if (M.zone) { const p = V(u, side * 1.45, 0); M.zone.box(p[0], p[2], 0.1, 0.65, yaw, yy - 0.1, yy + 1); } }
  return { x: c[0], z: c[1], y, g };
}
/* the ways up to the walk, against the wall's inner face: [run, how far along it the head is, which way it climbs, 1 with the run] */
const STAIRS = [[2, 14, -1], [3, 40, 1], [5, 18.3, 1, 15], [0, 60, 1], [7, 41, -1]];

export function* buildWalls(g, zone) {
  Y = null; doors.forEach((d) => { d.length = 0; }); const y = walkY(), M = new Stone(3723, zone), D = new Stone(37231, zone), T = new Stone(37232, zone), made = [];
  RUNS.forEach((r, i) => {
    let P = r.pts.slice(); const [s, e] = r.t, cut = (c, a, b, k) => reach(c, a, b, k);
    const p0 = s >= 0 ? cut(TOWERS[s], P[0], P[1], TR - 0.5) : cut([GATE.x, GATE.z], P[0], P[1], 5.8), n = P.length, p1 = e >= 0 ? cut(TOWERS[e], P[n - 1], P[n - 2], TR - 0.5) : cut([GATE.x, GATE.z], P[n - 1], P[n - 2], 5.8);
    if (s >= 0) doors[s].push(Math.atan2(p0[1] - TOWERS[s][1], p0[0] - TOWERS[s][0])); if (e >= 0) doors[e].push(Math.atan2(p1[1] - TOWERS[e][1], p1[0] - TOWERS[e][0]));
    P[0] = p0; P[n - 1] = p1; const ys = s >= 0 ? y[s] : y.gate, ye = e >= 0 ? y[e] : y.gate;
    if (n === 3) { const l0 = dirOf(P[0], P[1])[2], l1 = dirOf(P[1], P[2])[2], ym = lerp(ys, ye, l0 / (l0 + l1)); run(M, P[0], P[1], ys, ym); run(M, P[1], P[2], ym, ye); M.ink(C.wall, B, 0.05).round(P[1][0], lowest(P[1], P[1]) - 1.2, ym - 0.02, P[1][1], THICK + 0.02, 12, { floor: false }); M.zone && M.zone.prism(Array.from({ length: 12 }, (_, k) => [P[1][0] + Math.cos(k / 12 * TAU) * THICK, P[1][1] + Math.sin(k / 12 * TAU) * THICK]), 0, 0, ym); made.push(null); }
    else if (i === 6) { made.push(breach(M, P[0], P[1], ys, ye)); } else made.push({ a: P[0], b: P[1], ya: ys, yb: ye, ...run(M, P[0], P[1], ys, ye) });
  });
  for (let i = 0; i < TOWERS.length; i++) { yield; tower(M, i); } yield; gate(M, D, y.gate); yield;
  for (const [i, s, way, run_ = 18.5] of STAIRS) {
    const r = made[i], [x, z] = [r.a[0] + r.u[0] * s, r.a[1] + r.u[1] * s], top = lerp(r.ya, r.yb, s / r.l), inn = THICK + 1.15, L = [2.2, 0.9], cx = x - r.o[0] * inn, cz = z - r.o[1] * inn, yaw = r.yaw + (way > 0 ? 0 : Math.PI), ux = Math.cos(yaw), uz = -Math.sin(yaw), fx = cx - ux * (run_ + L[1]), fz = cz - uz * (run_ + L[1]), gy = heightAt(fx, fz), lo = Math.min(gy, heightAt(cx, cz)) - 1.4;
    M.ink(C.pale, B, 0.05).block(cx, lo, top - 0.01, cz, L[1] + 0.02, 1.15, yaw); T.ink(C.pale, S, 0.08); M.stair(T, fx, fz, yaw, run_, 1.15, gy, top, { from: lo });
    r.foot = [fx, fz]; STAIR_FEET.push([fx, fz, cx, cz, top]);
  }
  yield; { const m = M.done('coast:portclare:walls'), d = D.done('coast:portclare:gate', true), t = T.done('coast:portclare:stair'); g.add(m, d, t); }
  return { breach: made[6], y };
}
export const STAIR_FEET = [];   /* [foot x, z, head x, z, its height], for whoever checks that they are climbed */
void door; void sign;
