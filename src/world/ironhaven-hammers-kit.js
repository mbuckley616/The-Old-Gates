/* Ironhaven, piece 7 (Session 3552): what the Hammers are drawn and made solid with. Only `ironhaven-hammers*.js` reads
   this. A thing is described in a frame of its own (x along it, +z out of its front, y up from its floor) and is
   drawn, made solid and made to stand on from the same numbers.
   What is stood on is kept in LAYERS, each one floor of the zone that answers from a grid of its own: the zone asks
   every floor it has at every step, and this district has some hundreds of roofs, planks, heaps and carts. A floor
   answers with one height at a place, so what lies over something else that is also stood on is in another layer:
   `low` (paving, steps, heaps, carts), `roof`, `high` (what stands on a roof: lanterns, stacks' caps, parapets; and the
   plank bridges) and `way` (the trestle) with `stair` its flights */
import { tools } from './ironhaven-kingsway-halls.js';
import { hotPatch } from './hotground.js';
import { beam, rod } from './ironhaven-outside-kit.js';
export { beam, rod };

export const INK = { stone: 0x55575c, stone2: 0x4c4e54, trim: 0x74757a, base: 0x3d3f44, brick: 0x4e3029, brick2: 0x442a25, iron: 0x1d1f23, iron2: 0x2e3137, rust: 0x523329, board: 0x4a3d32, board2: 0x3f342b, board3: 0x55473a,
  timber: 0x57483a, plank: 0x74675a, slate: 0x3a3f49, slate2: 0x434852, sheet: 0x503429, dark: 0x14120f, glow: 0x2c1a10, ember: 0xff8a30, ore: 0x4d3027, coal: 0x1b1b1d, sett: 0x55565a, sett2: 0x4b4c50, cinder: 0x3b3837, gold: 0x9a7634, crimson: 0x8c1d19, lamp: 0xffc070, ash: 0x6c6660 };

/* a bed of coals, sloping from `yf` at its front (z = zf) to `yb` at its back; `hot` how bright. Only noted here: they are
   all one mesh with a surface of its own (`coalbed`, ironhaven-hammers-fire.js), because the kit's `ember` is one
   brightness all over and by day a flat yellow. `out` is null for the far finish, which has none */
export function coals(K, out, x0, x1, zf, zb, yf, yb, hot = 1) {
  if (!out) return; const nx = Math.max(2, Math.round((x1 - x0) / 0.3)), nz = Math.max(2, Math.round(Math.hypot(zf - zb, yb - yf) / 0.3)), w = x1 - x0, d = Math.hypot(zf - zb, yb - yf);
  const P = (i, j) => { const u = i / nx, v = j / nz, e = Math.min(1, 5 * Math.min(u, 1 - u)), h = 0.1 * Math.sin(i * 2.7 + j * 1.9 + x0) * Math.sin(j * 3.1 - i * 1.3), q = K.W(x0 + w * u, zf + (zb - zf) * v); return [q[0], K.y + yf + (yb - yf) * v * (0.45 + 0.55 * e) + (j && j < nz ? h : 0), q[1], u * w, v * d, w, d, hot]; };
  out.coals.push({ nx, nz, P }); hotBed(K, x0, x1, zb, zf, (z) => yb + (yf - yb) * (z - zb) / (zf - zb || 1));
}
/* iron or coals that glow burn the foot that stands on them (`hotground.js`; Session 3685); `y` a height over the frame's floor, or a function of its z */
export function hotBed(K, x0, x1, z0, z1, y) { const w = K.W((x0 + x1) / 2, (z0 + z1) / 2), m = (z0 + z1) / 2; hotPatch(K.zone, { x: w[0], z: w[1], hx: Math.abs(x1 - x0) / 2, hz: Math.abs(z1 - z0) / 2, yaw: K.yaw, y: typeof y === 'function' ? (a, b) => K.y + y(m + b) : K.y + y }); }
const TC = 8;
export class Tops {
  constructor() { this.L = {}; }
  put(layer, x, z, hx, hz, yaw, y) {
    const c = Math.cos(yaw), s = Math.sin(yaw), t = { x, z, hx, hz, c, s, y, fn: typeof y === 'function' }, ex = Math.abs(c) * hx + Math.abs(s) * hz, ez = Math.abs(s) * hx + Math.abs(c) * hz;
    const M = this.L[layer] || (this.L[layer] = { grid: new Map(), b: [1e9, -1e9, 1e9, -1e9], n: 0 }), b = M.b; M.n++;
    b[0] = Math.min(b[0], x - ex); b[1] = Math.max(b[1], x + ex); b[2] = Math.min(b[2], z - ez); b[3] = Math.max(b[3], z + ez);
    for (let j = Math.floor((z - ez) / TC); j <= Math.floor((z + ez) / TC); j++) for (let i = Math.floor((x - ex) / TC); i <= Math.floor((x + ex) / TC); i++) { const k = i + ',' + j; let a = M.grid.get(k); if (!a) M.grid.set(k, (a = [])); a.push(t); }
  }
  at(layer, x, z) {
    const M = this.L[layer], a = M && M.grid.get(Math.floor(x / TC) + ',' + Math.floor(z / TC)); if (!a) return -Infinity; let y = -Infinity;
    for (const t of a) { const dx = x - t.x, dz = z - t.z, lx = dx * t.c - dz * t.s; if (Math.abs(lx) > t.hx) continue; const lz = dx * t.s + dz * t.c; if (Math.abs(lz) > t.hz) continue; const v = t.fn ? t.y(lx, lz) : t.y; if (v > y) y = v; }
    return y;
  }
  lay(zone) {
    for (const k in this.L) {
      const b = this.L[k].b, cx = (b[0] + b[1]) / 2, cz = (b[2] + b[3]) / 2; let px = NaN, pz = NaN, py = 0;
      const at = (lx, lz) => { if (lx !== px || lz !== pz) { px = lx; pz = lz; py = this.at(k, cx + lx, cz + lz); } return py; };
      const f = zone.floor(cx, cz, (b[1] - b[0]) / 2 + 0.5, (b[3] - b[2]) / 2 + 0.5, 0, at); f.in = (lx, lz) => at(lx, lz) > -Infinity;
    }
  }
}

/* a frame to draw one thing in. `zone` and `tops` are null for the plain (far) finish, which is only drawn */
export function frame(M, zone, tops, x, y, z, yaw = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw), K = tools(M); M.at(x, y, z, yaw);
  K.W = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c]; K.M = M; K.yaw = yaw; K.y = y; K.zone = zone; K.on = () => M.at(x, y, z, yaw);
  K.solid = (x0, x1, y0, y1, z0, z1) => { if (!zone) return; const w = K.W((x0 + x1) / 2, (z0 + z1) / 2); zone.box(w[0], w[1], Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2, yaw, y + y0, y + y1); };
  K.round = (lx, lz, r, y0, y1) => { if (!zone) return; const w = K.W(lx, lz); zone.circle(w[0], w[1], r, y + y0, y + y1); };
  /* stood on: `h` a height over the frame's floor, or a function of the frame's own x and z */
  K.top = (layer, x0, x1, z0, z1, h) => { if (!tops) return; const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, w = K.W(mx, mz); tops.put(layer, w[0], w[1], Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2, yaw, typeof h === 'function' ? (lx, lz) => y + h(mx + lx, mz + lz) : y + h); };
  /* a block that is drawn, solid and stood on at once */
  K.block = (x0, x1, y0, y1, z0, z1, layer = 'low', foot = 0.86, skip = 2) => { K.B(x0, x1, y0, y1, z0, z1, foot, skip); K.solid(x0, x1, y0, y1, z0, z1); if (layer) K.top(layer, x0, x1, z0, z1, y1); };
  /* a face in the plane z from x0 to x1 and y0 to y1 with round-headed openings in it, `deep` their reveals:
     openings [{ x, r, sp: where the arch springs, y0: its sill }] from left to right */
  K.face = (x0, x1, y0, y1, z, dir, open, deep, seg, k = 0.84) => {
    let at = x0; const wall = (a, b, ya, yb) => { if (b - a > 0.01) K.Q([a, ya, z], [b, ya, z], [b, yb, z], [a, yb, z], [0, 0, dir], ya <= y0 + 0.01 ? k : 0.95, ya <= y0 + 0.01 ? k : 0.95, 1, 1); };
    for (const o of open) {
      const s0 = o.y0 === undefined ? y0 : o.y0; wall(at, o.x - o.r, y0, y1); if (s0 > y0) wall(o.x - o.r, o.x + o.r, y0, s0);
      K.arch(o.x, o.r, o.sp, y1, z, dir, seg, deep);
      if (deep) for (const e of [-1, 1]) K.Q([o.x + e * o.r, s0, z], [o.x + e * o.r, s0, z - dir * deep], [o.x + e * o.r, o.sp, z - dir * deep], [o.x + e * o.r, o.sp, z], [-e, 0, 0], 0.7, 0.5, 0.55, 0.75);
      at = o.x + o.r;
    }
    wall(at, x1, y0, y1);
  };
  return K;
}
/* a pitched roof's solid: boxes under its slope, each narrower and taller, so that a body on the slope never meets the
   one above it over its knees; `hz` half its span at the eaves `e`, `over` how far the eaves stand out */
export function pitched(K, x0, x1, zc, hz, e, rise, over, layer = 'roof', steps = 5) {
  const h = (z) => e + rise * (1 - Math.abs(z - zc) / hz); K.top(layer, x0, x1, zc - hz - over, zc + hz + over, (x, z) => h(z));
  for (let i = 0; i < steps; i++) { const w = (hz + over) * (1 - i / steps), v = (hz + over) * (1 - (i + 1) / steps), y1 = h(zc + w); if (v < 0.01) K.solid(x0, x1, y1 - 0.35, y1, zc - w, zc + w); else for (const s of [-1, 1]) K.solid(x0, x1, y1 - 0.35, y1, s < 0 ? zc - w : zc + v, s < 0 ? zc - v : zc + w); }   /* two strips a step, never one box from eaves to eaves: that was a ceiling at the eaves' height, right across an open shed (Session 3795) */
  return h;
}
/* an iron pipe of six sides along a line of points */
export function pipe(M, pts, r, n = 6) {
  const V = (p, q) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d); return d.map((v) => v / l); };
  const rings = pts.map((p, i) => { const t = V(pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]); let a = [t[2], 0, -t[0]], l = Math.hypot(a[0], a[2]); a = l < 1e-3 ? [1, 0, 0] : [a[0] / l, 0, a[2] / l]; const b = [t[1] * a[2] - t[2] * a[1], t[2] * a[0] - t[0] * a[2], t[0] * a[1] - t[1] * a[0]];
    return Array.from({ length: n }, (_, k) => { const u = k / n * Math.PI * 2, c = Math.cos(u) * r, s = Math.sin(u) * r; return [p[0] + a[0] * c + b[0] * s, p[1] + a[1] * c + b[1] * s, p[2] + a[2] * c + b[2] * s]; }); });
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) { const j = (k + 1) % n; M.quad(rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k]); }
  return M;
}
