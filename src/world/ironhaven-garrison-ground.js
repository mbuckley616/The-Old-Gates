/* global THREE */
/* Ironhaven, piece 8: the ground of the Garrison and the Close (Session 3553): the streets' lines and their paving, the
   lamps, the houses' rows, the Guild's walled garden, the churchyard, and what keeps grass out of the paving. */
import { G } from '../game/ctx.js';
import { rng } from '../core/util.js';
import { U } from '../render/shared.js';
import { crownGeo } from '../render/flora.js';
import * as Land from './land.js';
import { C, SURF, roll, insideWall } from './ironhaven-garrison-kit.js';
import { post } from './ironhaven-garrison-ramp.js';

/* every street of this piece: its points and its width between house fronts. `rows` false has no houses of its own.
   `laid` false is a neighbour's street along my edge (Low Town's, the King's Way's), that my houses front.
   These are the lines for the land's own paint (world/ironhaven.js), when it takes them */
export const STREETS = {
  garrison: [
    { id: 'avenue', pts: [[110, -198], [110, -296]], wide: 9, storeys: [2, 3] },
    { id: 'lane', pts: [[49, -198], [49, -300]], wide: 8, sides: 'right', storeys: [2, 3] },
    { id: 'row1', pts: [[53, -224], [231, -224]], wide: 8, storeys: [2, 3] },
    { id: 'row2', pts: [[53, -252], [231, -252]], wide: 8, storeys: [2, 3] },
    { id: 'row3', pts: [[53, -281], [231, -281]], wide: 7, sides: 'right', storeys: [2, 3] },
    { id: 'edge', pts: [[52, -198], [106, -198]], wide: 0.4, sides: 'left', storeys: [2, 3], laid: false },
    { id: 'edge2', pts: [[114.5, -198], [231, -198]], wide: 0.4, sides: 'left', storeys: [2, 3], laid: false },
    { id: 'edge3', pts: [[54, -300], [80, -300]], wide: 9, sides: 'right', storeys: [2, 3], laid: false },
    { id: 'cross', pts: [[80, -300], [239, -300]], wide: 9, sides: 'right', storeys: [3, 3] },
    { id: 'foot', pts: [[93, -300], [93, -376]], wide: 13, rows: false },
    { id: 'back', pts: [[101, -388], [223, -388]], wide: 8, sides: 'left', storeys: [2, 3] },
    { id: 'yard', pts: [[108, -413], [192, -413]], wide: 16, rows: false, lamps: 0 },
    { id: 'east', pts: [[222.5, -304], [222.5, -384]], wide: 6, rows: false },
    { id: 'north', pts: [[104, -441], [187, -441]], wide: 7, storeys: [2, 3] },
    { id: 'stables', pts: [[102.5, -384], [102.5, -441]], wide: 6, rows: false },
  ],
  close: [
    { id: 'close', pts: [[-62.5, -380], [-70, -402], [-82, -424]], wide: 8, rows: false },
    { id: 'middle', pts: [[-82, -424], [-133, -424]], wide: 8, sides: 'left', storeys: [2, 3] },
    { id: 'gate', pts: [[-133, -424], [-135, -462], [-147.5, -488]], wide: 7, rows: false },
    { id: 'under', pts: [[-91.2, -424], [-91.2, -500]], wide: 5.6, rows: false },
    { id: 'porch', pts: [[-133, -424], [-141, -412], [-180, -412]], wide: 6.5, rows: false },
    { id: 'west', pts: [[-176.5, -412], [-176.5, -452]], wide: 6, sides: 'left', storeys: [3, 3] },
    { id: 'court', pts: [[-131.5, -462.6], [-94, -462.6]], wide: 8.4, rows: false, lamps: 0 },
    { id: 'north', pts: [[-147, -500], [-88.5, -500]], wide: 5, rows: false, lamps: 0 },
  ],
};
export const GARDEN = { x0: -127.5, x1: -96.5, z0: -457, z1: -429.4 }, YARD = { x0: -172, x1: -140, z0: -486, z1: -418 };
const g = (x, z) => Land.heightAt(x, z);

/* a street laid in strips across it, its height the land's own at every corner */
export function pave(M, list, fine) {
  M.at(0, 0, 0, 0); let k = 0;
  /* on another street of the list: no flags and no kerb there, the setts go through */
  const crossed = (own, x, z) => { for (const s of list) if (s !== own && s.laid !== false) for (let i = 0; i < s.pts.length - 1; i++) { const [ax, az] = s.pts[i], [bx, bz] = s.pts[i + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); if (Math.hypot(x - ax - t * dx, z - az - t * dz) < s.wide / 2 - 0.3) return true; } return false; };
  for (const s of list) {
    if (s.laid === false) continue;
    /* each corner is mitred: how far, and which way, a line one metre to the right of the middle stands off it there */
    const P = s.pts, dir = P.slice(1).map((q, i) => { const L = Math.hypot(q[0] - P[i][0], q[1] - P[i][1]); return [(q[0] - P[i][0]) / L, (q[1] - P[i][1]) / L, L]; }), m = P.map((q, i) => { const a = dir[Math.max(0, i - 1)], b = dir[Math.min(dir.length - 1, i)], n = [-(a[1] + b[1]), a[0] + b[0]], l = Math.hypot(...n), k1 = 2 / (l * l); return [n[0] * k1, n[1] * k1]; }), lift = 0.075 + (k++ % 9) * 0.007;
    for (let i = 0; i < dir.length; i++) {
      const n = Math.max(1, Math.round(dir[i][2] / (fine ? 3.2 : 12))), h = s.wide / 2, at = (t, v) => { const x = P[i][0] + (P[i + 1][0] - P[i][0]) * t + v * (m[i][0] * (1 - t) + m[i + 1][0] * t), z = P[i][1] + (P[i + 1][1] - P[i][1]) * t + v * (m[i][1] * (1 - t) + m[i + 1][1] * t); return [x, g(x, z) + lift, z]; };
      const cuts = s.wide > 5.5 ? [-h, -h + 1.15, 0, h - 1.15, h] : [-h, 0, h];
      for (let j = 0; j < n; j++) { const u0 = j / n, u1 = (j + 1) / n; for (let c = 0; c < cuts.length - 1; c++) { let edge = cuts.length > 3 && (c === 0 || c === cuts.length - 2); if (edge) { const q = at((u0 + u1) / 2, (cuts[c] + cuts[c + 1]) / 2); if (crossed(s, q[0], q[2])) edge = false; else if (fine) { M.ink(C.trim2, SURF.plain, 0.05); const e = c ? -1 : 1, w = c ? cuts[c] : cuts[1], q4 = [at(u0, w), at(u1, w), at(u1, w + 0.15 * -e), at(u0, w + 0.15 * -e)]; for (const p of q4) p[1] += 0.025; if (e < 0) M.quad(q4[0], q4[3], q4[2], q4[1]); else M.quad(q4[0], q4[1], q4[2], q4[3]); } }
        M.ink(edge ? C.flag[(j + c) % 2] : C.sett[(j + c) % 2], edge ? SURF.slab : SURF.stone, 0.05); const a = at(u0, cuts[c]), b = at(u1, cuts[c]), e = at(u1, cuts[c + 1]), f = at(u0, cuts[c + 1]); M.quad(a, f, e, b); } }
    }
  }
}
export function streetLamps(K, list, lamps) {
  if (!K.fine) return; K.at(0, 0, 0, 0);
  for (const s of list) { if (s.lamps === 0 || s.laid === false) continue; for (let i = 0; i < s.pts.length - 1; i++) { const [ax, az] = s.pts[i], [bx, bz] = s.pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 24)), tx = (bx - ax) / L, tz = (bz - az) / L; for (let j = 0; j < n; j++) { const u = (j + 0.5) * L / n, v = (j % 2 ? 1 : -1) * (s.wide / 2 - 0.55), x = ax + tx * u - tz * v, z = az + tz * u + tx * v; post(K, x, g(x, z), z, lamps); } } }
}

/* a garden wall along a line, coped, stepping with the ground; `on` its height */
function wall(K, ax, az, bx, bz, on = 2.3, t = 0.5, ink = C.dark) {
  const { M, B } = K, L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 4)), yaw = Math.atan2(-(bz - az), bx - ax);
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u, hw = L / n / 2, y = Math.max(g(x - (bx - ax) / n / 2, z - (bz - az) / n / 2), g(x + (bx - ax) / n / 2, z + (bz - az) / n / 2)); K.in(x, y, z, yaw, () => { M.ink(ink, SURF.ruin, 0.07); B(-hw, hw, -1.2, on, -t / 2, t / 2, 0.8, 3); M.ink(C.trim2, SURF.plain, 0.05); B(-hw - 0.02, hw + 0.02, on, on + 0.18, -t / 2 - 0.1, t / 2 + 0.1, 1, 0); K.solid(-hw, hw, -1.2, on + 0.18, -t / 2, t / 2); K.floor(-hw, hw, -t / 2 - 0.05, t / 2 + 0.05, on + 0.18); if (K.fine && i) { M.ink(C.dark2, SURF.ruin, 0.06); B(-hw - 0.35, -hw + 0.35, -1.2, on + 0.45, -t / 2 - 0.14, t / 2 + 0.14, 0.85, 0); K.solid(-hw - 0.35, -hw + 0.35, -1.2, on + 0.45, -t / 2 - 0.14, t / 2 + 0.14); } }); }
}
/* a gate in one: two piers with balls on them and an iron arch over */
function gate(K, x, z, yaw, w = 1.6) {
  const { M, B, fine } = K, y = g(x, z); K.in(x, y, z, yaw, () => { for (const e of [-1, 1]) { M.ink(C.trim2, SURF.slab, 0.05); B(e * (w + 0.4) - 0.4, e * (w + 0.4) + 0.4, -1, 2.9, -0.45, 0.45, 0.85, 2); M.ink(C.trim, SURF.plain, 0.05); B(e * (w + 0.4) - 0.52, e * (w + 0.4) + 0.52, 2.9, 3.1, -0.57, 0.57, 1, 0); M.drum(e * (w + 0.4), 3.1, 0, 0.12, 0.3, 0.25, 8, false, 1); M.drum(e * (w + 0.4), 3.35, 0, 0.3, 0, 0.28, 8, false, 1); K.solid(e * (w + 0.4) - 0.45, e * (w + 0.4) + 0.45, -1, 3.1, -0.45, 0.45); }
    if (fine) { M.ink(C.iron, SURF.plain, 0.03); for (let i = 0; i < 10; i++) { const a = Math.PI * i / 10, b = Math.PI * (i + 1) / 10, p = (q, r) => [Math.cos(q) * r, 2.9 + Math.sin(q) * r * 0.62]; for (const r of [w, w - 0.4]) { const c = p(a, r), d = p(b, r); for (const s of [-1, 1]) K.Q([c[0], c[1], s * 0.03], [d[0], d[1], s * 0.03], [d[0], d[1] + 0.07, s * 0.03], [c[0], c[1] + 0.07, s * 0.03], [0, 0, s]); } } K.lantern(0, 3.2, 0, 1); } });
}
/* a tree of the city's gardens: the wood drawn here, its crown handed to `crowns` */
function tree(K, x, z, k, crowns, kind = 'broad') {
  const { M } = K, y = g(x, z), r = (i) => roll(Math.round(x * 7), Math.round(z * 5), i), H = (kind === 'yew' ? 1.0 : 3.4) * k; M.ink(kind === 'yew' ? 0x4a3024 : 0x4a3a2a, SURF.wood, 0.1); M.drum(x, y - 0.4, z, 0.34 * k, 0.24 * k, H + 0.8, 7, false, 0.75); K.circle(x, z, 0.32 * k, y - 0.4, y + H + 1);
  const puffs = [], n = kind === 'yew' ? 5 : 7; if (kind === 'yew') for (let i = 0; i < n; i++) puffs.push({ c: new THREE.Vector3(x + (r(i) - 0.5) * 0.8 * k, y + (1.4 + i * 1.05) * k, z + (r(i + 9) - 0.5) * 0.8 * k), r: new THREE.Vector3((1.7 - i * 0.24) * k, 1.1 * k, (1.7 - i * 0.24) * k), dense: 7 });
  else { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r(i), d = (1.35 + r(i + 20) * 0.6) * k, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, py = y + H + (0.6 + r(i + 30) * 1.1) * k; puffs.push({ c: new THREE.Vector3(px, py, pz), r: new THREE.Vector3(1.45 * k, 1.15 * k, 1.45 * k) }); if (K.fine && i % 2 === 0) { const m = 4; for (let j = 0; j < m; j++) { const f = j / m, q = (j + 1) / m; M.log(x + (px - x) * (f + q) / 2, y + H + (py - y - H) * (f + q) / 2, z + (pz - z) * (f + q) / 2, 0.09 * k, d / m / 2 + 0.05, 5, -Math.atan2(pz - z, px - x)); } } } puffs.push({ c: new THREE.Vector3(x, y + H + 2.2 * k, z), r: new THREE.Vector3(1.5 * k, 1.2 * k, 1.5 * k) }); }
  if (crowns) crowns.push({ puffs, kind });
}

const beds = () => { const P = GARDEN, cx = (P.x0 + P.x1) / 2, cz = (P.z0 + P.z1) / 2, gx = -122; return [[P.x0 + 2.6, gx - 2.4, P.z0 + 2.4, cz - 2.2, 1], [gx + 2.2, cx - 2.2, P.z0 + 2.4, cz - 3.6, 2], [cx + 2.2, P.x1 - 2.4, P.z0 + 2.4, cz - 3.6, 3], [P.x0 + 2.6, cx - 2.4, cz + 3.6, P.z1 - 2.6, 4], [cx + 2.4, P.x1 - 2.4, cz + 3.6, P.z1 - 2.6, 5]]; };
export function garden(K, crowns) {
  const { M, B, Q, fine } = K, P = GARDEN, cx = (P.x0 + P.x1) / 2, cz = (P.z0 + P.z1) / 2; K.at(0, 0, 0, 0);
  const gx = -122; wall(K, P.x0, P.z1, cx - 2.6, P.z1); wall(K, cx + 2.6, P.z1, P.x1, P.z1); wall(K, P.x1, P.z1, P.x1, P.z0); wall(K, P.x0, P.z0, P.x0, P.z1); wall(K, P.x0, P.z0, gx - 2.6, P.z0, 1.0); wall(K, gx + 2.6, P.z0, P.x1, P.z0, 1.0); gate(K, cx, P.z1, 0); gate(K, gx, P.z0, 0);
  const path = (pts, w) => { for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2.5)), tx = (bx - ax) / L * w / 2, tz = (bz - az) / L * w / 2; for (let j = 0; j < n; j++) { const f = j / n, q = (j + 1) / n, at = (t, s) => { const x = ax + (bx - ax) * t - tz * s, z = az + (bz - az) * t + tx * s; return [x, g(x, z) + 0.06 + i * 0.004, z]; }; M.ink(C.gravel[j % 2], SURF.plaster, 0.05); M.quad(at(f, -1), at(f, 1), at(q, 1), at(q, -1)); } } };
  path([[cx, P.z1], [cx, cz]], 2.6); path([[P.x0 + 2, cz], [P.x1 - 2, cz]], 2.6); path([[gx, P.z0], [gx, cz]], 2.6); path([[cx, cz], [cx, P.z0 + 2]], 2.4);
  /* the pool: an eight-sided basin, a stem and a bowl, still water in both */
  { const y = g(cx, cz) + 0.05; M.ink(C.trim2, SURF.slab, 0.05); M.drum(cx, y - 0.6, cz, 3.1, 3.0, 1.15, 8, false, 0.8); M.ink(C.trim, SURF.plain, 0.05); K.in(cx, y + 0.55, cz, 0, () => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, b = a + Math.PI / 4, p = (r, t, h) => [r * Math.cos(t), h, r * Math.sin(t)]; Q(p(2.65, a, 0.14), p(3.2, a, 0.14), p(3.2, b, 0.14), p(2.65, b, 0.14), [0, 1, 0]); Q(p(3.2, a, 0), p(3.2, b, 0), p(3.2, b, 0.14), p(3.2, a, 0.14), [Math.cos(a + 0.39), 0, Math.sin(a + 0.39)]); Q(p(2.65, a, -0.3), p(2.65, b, -0.3), p(2.65, b, 0.14), p(2.65, a, 0.14), [-Math.cos(a + 0.39), 0, -Math.sin(a + 0.39)]); } }); M.ink(0x2c4650, SURF.plain, 0.02); M.drum(cx, y, cz, 2.8, 2.8, 0.42, 8, true, 1); K.circle(cx, cz, 3.1, y - 0.5, y + 0.69); { const f = K.floor(cx - 3.1, cx + 3.1, cz - 3.1, cz + 3.1, y + 0.69, false, (a, b) => (a - cx) ** 2 + (b - cz) ** 2 < 9.4); void f; }
    M.ink(C.trim, SURF.plain, 0.05); M.drum(cx, y + 0.4, cz, 0.5, 0.28, 1.0, 8, false, 0.9).drum(cx, y + 1.4, cz, 0.28, 1.25, 0.5, 12, false, 0.8).drum(cx, y + 1.9, cz, 1.25, 1.25, 0.1, 12, false, 1); M.ink(0x35545e, SURF.plain, 0.02); M.drum(cx, y + 1.85, cz, 1.12, 1.12, 0.08, 12, true, 1); M.ink(C.copper, SURF.plain, 0.06); M.drum(cx, y + 1.9, cz, 0.12, 0.08, 0.9, 6, false, 1).drum(cx, y + 2.8, cz, 0.05, 0.3, 0.22, 8, false, 1).drum(cx, y + 3.02, cz, 0.3, 0.05, 0.22, 8, false, 1); K.circle(cx, cz, 1.2, y + 0.69, y + 1.95); K.floor(cx - 1.2, cx + 1.2, cz - 1.2, cz + 1.2, y + 1.95, false, (a, b) => (a - cx) ** 2 + (b - cz) ** 2 < 1.44); }
  /* beds of herbs edged in low clipped hedge, one to each quarter; a bench by the path */
  const herb = [0x5f7a3c, 0x7d8a58, 0x6d5a86, 0x8a9a4a, 0x4f6d3f, 0x9a7f3a];
  for (const [x0, x1, z0, z1, id] of beds()) {
    const nx = Math.max(1, Math.round((x1 - x0) / 2.6)); for (let i = 0; i < nx; i++) { const a = x0 + (x1 - x0) * i / nx, b = x0 + (x1 - x0) * (i + 1) / nx, seg = 4; for (let j = 0; j < seg; j++) { const c = z0 + (z1 - z0) * j / seg, d = z0 + (z1 - z0) * (j + 1) / seg, y = g((a + b) / 2, (c + d) / 2); M.ink(0x3a2d20, SURF.plaster, 0.08); B(a + 0.3, b - 0.1, y - 0.5, y + 0.13, c, d, 0.8, 2); if (fine) { M.ink(herb[(id * 2 + i) % herb.length], SURF.thatch, 0.25); for (let q = 0; q < 3; q++) { const px = a + 0.55 + (b - a - 0.9) * roll(id * 31 + i, j, q), pz = c + (d - c) * (q + 0.5) / 3; M.drum(px, y + 0.1, pz, 0.34, 0.08, 0.32 + 0.25 * roll(id, i, j + q), 5, false, 0.6); } } } }
    M.ink(C.hedge, SURF.thatch, 0.2); const hd = (a, b, c, d) => { const lx = b - a > d - c, n = Math.max(1, Math.round((lx ? b - a : d - c) / 3)); for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n, X0 = lx ? a + (b - a) * u0 : a, X1 = lx ? a + (b - a) * u1 : b, Z0 = lx ? c : c + (d - c) * u0, Z1 = lx ? d : c + (d - c) * u1, y = g((X0 + X1) / 2, (Z0 + Z1) / 2); B(X0, X1, y - 0.4, y + 0.55, Z0, Z1, 0.6, 2); K.solid(X0, X1, y - 0.4, y + 0.55, Z0, Z1); K.floor(X0, X1, Z0, Z1, y + 0.55); } }; hd(x0 - 0.2, x1 + 0.2, z0 - 0.5, z0 - 0.1); hd(x0 - 0.2, x1 + 0.2, z1 + 0.1, z1 + 0.5); hd(x0 - 0.2, x0 + 0.2, z0, z1); hd(x1 - 0.2, x1 + 0.2, z0, z1);
  }
  for (const [x, z, a] of [[cx - 4.6, cz + 2.0, 0], [cx + 4.6, cz + 2.0, 0], [cx + 4.6, cz - 2.0, Math.PI]]) K.in(x, g(x, z), z, a + Math.PI, () => { M.ink(C.trim2, SURF.slab, 0.05); for (const e of [-1, 1]) B(e * 0.8 - 0.14, e * 0.8 + 0.14, -0.2, 0.42, -0.22, 0.22); B(-1.1, 1.1, 0.42, 0.54, -0.28, 0.28); K.solid(-1.1, 1.1, 0, 0.54, -0.28, 0.28); K.floor(-1.1, 1.1, -0.28, 0.28, 0.54); });
  for (const [x, z, k] of [[P.x0 + 3.4, P.z1 - 3.4, 1.25], [P.x1 - 4.4, P.z1 - 4.2, 1.4], [P.x1 - 4, P.z0 + 5, 1.2], [-114.6, P.z1 - 4.4, 1.05], [-115.6, P.z0 + 4.4, 1.0]]) tree(K, x, z, k, crowns);
}
export function churchyard(K, crowns) {
  const { M, B } = K; K.at(0, 0, 0, 0); let n = 0;
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { const x = -171 + i * 3.6 + (roll(i, j, 1) - 0.5) * 1.1, z = -462 - j * 3.3 + (roll(i, j, 2) - 0.5) * 0.9; if (insideWall(x, z) < 7 || roll(i, j, 3) < 0.25 || x > -141 - (z < -470 ? (-470 - z) * 0.5 + 3 : 0) || Math.hypot(x + 146, z + 452) < 8.5) continue; n++; stoneAt(x, z, i * 11 + j); }
  for (let j = 0; j < 6; j++) for (let i = 0; i < 2; i++) { const x = -144.6 + i * 2.9, z = -420 - j * 3.6; if (roll(i, j, 8) < 0.2) continue; stoneAt(x, z, 70 + i * 7 + j); }
  function stoneAt(x, z, id) { const y = g(x, z), k = 0.8 + roll(id, 1) * 0.5, t = (roll(id, 2) - 0.5) * 0.24; K.in(x, y, z, t, () => { M.ink(id % 3 ? C.lime2 : C.flag[0], SURF.slab, 0.12); if (id % 5 === 0) { B(-0.1, 0.1, -0.3, 1.5 * k, -0.08, 0.08); B(-0.4, 0.4, 0.95 * k, 1.12 * k, -0.08, 0.08); B(-0.3, 0.3, -0.3, 0.16, -0.22, 0.22); } else { const h = 0.75 * k; B(-0.33 * k, 0.33 * k, -0.3, h, -0.08, 0.08, 0.8, 2); if (K.fine) { K.fan(0, h, 0.33 * k, 0.08, 1, 6); K.fan(0, h, 0.33 * k, -0.08, -1, 6); for (let i = 0; i < 6; i++) { const a = Math.PI * i / 6, b = Math.PI * (i + 1) / 6, r = 0.33 * k; K.Q([Math.cos(a) * r, h + Math.sin(a) * r, -0.08], [Math.cos(b) * r, h + Math.sin(b) * r, -0.08], [Math.cos(b) * r, h + Math.sin(b) * r, 0.08], [Math.cos(a) * r, h + Math.sin(a) * r, 0.08], [Math.cos(a), Math.sin(a), 0]); } } } K.solid(-0.33 * k, 0.33 * k, -0.3, 0.9 * k, -0.1, 0.1); }); }
  for (const [x, z, k] of [[-168.5, -462, 1.35], [-160, -478, 1.1], [-141.5, -441, 1.2], [-141.5, -417, 1.1], [-171.5, -455, 1.0]]) if (insideWall(x, z) > 6) tree(K, x, z, k, crowns, 'yew');
  return n;
}
/* all the crowns as one mesh, or nothing where the page has no leaves to draw with */
export function crownsMesh(crowns, y) {
  const mat = G.flora && G.flora.made && G.flora.made.leafMats.broad; if (!mat || !crowns.length) return null;
  const pos = new THREE.Vector3(-125, y, -445), parts = crowns.map((c, i) => { for (const p of c.puffs) p.c.sub(pos); return crownGeo(c.puffs, rng('ih-close:' + i), c.kind === 'yew' ? [[0.03, 0.07, 0.028], [0.038, 0.08, 0.03]] : [[0.085, 0.165, 0.04], [0.07, 0.145, 0.036], [0.105, 0.185, 0.042]]); });
  const g0 = new THREE.BufferGeometry(); let nv = 0; const idx = []; for (const q of parts) { for (const i of q.index.array) idx.push(i + nv); nv += q.attributes.position.count; }
  for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) { const a = new Float32Array(nv * n); let o = 0; for (const q of parts) { a.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } g0.setAttribute(k, new THREE.BufferAttribute(a, n)); } g0.setIndex(idx);
  const m = new THREE.Mesh(g0, mat); m.name = 'ironhaven:close:crowns'; m.position.copy(pos); m.castShadow = m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; return m;
}

/* no grass through what is laid: this piece's streets, courts and floors filled onto the land's mask, sharp-edged and
   at once (the kit's blurred stroke is a pass over the whole mask each) */
const FILL = [[104, 218.5, -378.5, -304.5], [-131.5, -95, -494, -459], [-170, -149, -458, -414.5], [-150, -142, -456, -448], [132, 215, -230, -210.5], [75, 99, -498.5, -484], [84, 99, -484, -376], [76, 86, -484, -450]];
G.on('region', () => {
  if (G.region !== 'ironhaven' || !Land.maskCanvas) return; const c = Land.maskCanvas.getContext('2d'), k = Land.MASK_N / Land.SIZE, X = (v) => (v + Land.HALF) * k;
  c.save(); c.filter = 'none'; c.lineCap = 'butt'; c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = '#00c800';
  for (const s of [...STREETS.garrison, ...STREETS.close]) { if (s.laid === false) continue; c.lineWidth = (s.wide + 0.6) * k; c.beginPath(); s.pts.forEach((q, i) => (i ? c.lineTo(X(q[0]), X(q[1])) : c.moveTo(X(q[0]), X(q[1])))); c.stroke(); }
  { const P = GARDEN, mx = (P.x0 + P.x1) / 2, mz = (P.z0 + P.z1) / 2, line = (w, ...q) => { c.lineWidth = w * k; c.beginPath(); q.forEach((p, i) => (i ? c.lineTo(X(p[0]), X(p[1])) : c.moveTo(X(p[0]), X(p[1])))); c.stroke(); }; line(3.2, [mx, P.z0 + 1.6], [mx, P.z1 + 1.5]); line(3.2, [P.x0 + 1.6, mz], [P.x1 - 1.6, mz]); line(3.2, [-122, P.z0 - 1.5], [-122, mz]); for (const [x0, x1, z0, z1] of beds()) c.fillRect(X(x0 - 0.3), X(z0 - 0.6), (x1 - x0 + 0.6) * k, (z1 - z0 + 1.2) * k); }
  for (const [x0, x1, z0, z1] of FILL) c.fillRect(X(x0), X(z0), (x1 - x0) * k, (z1 - z0) * k); c.restore(); if (U.maskA.value) U.maskA.value.needsUpdate = true;
});
