/* The palace's rooms, what they are built with (Session 3729): Ironhaven's hall's own `Stage` (ironhaven-rooms-hall-stage.js: walls with
   holes in them, made solid by the same holes) and what this house has that no other in the game does: slender round pillars with gilt
   heads, cornices, coffered vaults, white balustrades, windows one can walk into, inlaid floors. Metres; each is drawn about where the
   stage was last `put` unless it takes its place itself. And THE GREAT STAIR, which the gallery and the great hall both begin with */
import { Stage, topOf } from './ironhaven-rooms-hall-stage.js';
import { SURF } from './kit.js';
import { laid, glass, backdrop, ships } from './coast-rooms-palace-light.js';
import { flames, contacts, shafts } from './ironhaven-rooms-hall-light.js';

export const K = { stone: 0xd8bd97, pale: 0xe8cba4, white: 0xf1dcbd, dress: 0xe4cba6, sky: 0x86acd4, shade: 0xb9aa8a, gilt: 0xa8763a, gilt2: 0x80562a, sea: 0x9fc3bd, sea2: 0x7ba9a8, deep: 0x2f6672, crimson: 0x86201f, wine: 0x6d1719, wood: 0x6b4527, wood2: 0x523319, walnut: 0x452a18, iron: 0x2f2d2b, copper: 0x9c5230, brass: 0xb08435, terra: 0xb8704e, night: 0x23395c, linen: 0xe9e0ca, soot: 0x3a332c, brick: 0x9c6446 };
const PI = Math.PI, P = SURF.plain;
export const G4 = (n) => Array.from({ length: n }, (_, i) => i);

export class House extends Stage {
  constructor(zone, seed) { super(zone); this.seed = seed; }
  /* a box by its corners; `hard` makes it solid too, and stood on */
  bx(x0, x1, y0, y1, z0, z1, hard, foot = 0.92, skip = 0) { this.b((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, 0, foot, skip); if (hard) this.solid((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, y0, y1); return this; }
  /* a long face cut small enough to take the light: a corner, its two sides, and a point it looks at */
  sheet(a, u, v, to, n = 1.3, each) { const nu = Math.max(1, Math.ceil(Math.hypot(...u) / n)), nv = Math.max(1, Math.ceil(Math.hypot(...v) / n)), Q = (i, j) => [0, 1, 2].map((k) => a[k] + u[k] * i / nu + v[k] * j / nv); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { if (each) each(i, j); this.q(Q(i, j), Q(i + 1, j), Q(i + 1, j + 1), Q(i, j + 1), to); } return this; }
  /* three corners, turned to look at a point */
  t(a, b, c, to) { const u = [0, 1, 2].map((k) => b[k] - a[k]), v = [0, 1, 2].map((k) => c[k] - a[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], w = [0, 1, 2].map((k) => to[k] - a[k]); if (n[0] * w[0] + n[1] * w[1] + n[2] * w[2] >= 0) this.M.tri(a, b, c); else this.M.tri(b, a, c); return this; }
  level(x0, x1, z0, z1, y, up = 1, n, each) { return this.sheet([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [(x0 + x1) / 2, y + 90 * up, (z0 + z1) / 2], n, each); }
  floorAt(x0, x1, z0, z1, y) { this.Z.floor((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y); return this; }
  /* a floor of two stones laid in squares with a border round it */
  tiles(x0, x1, z0, z1, y, t, a, b, edge = K.deep, w = 0.5) {
    this.ink(edge, P, 0.05); if (w) { this.level(x0, x1, z0, z0 + w, y, 1, 1.6).level(x0, x1, z1 - w, z1, y, 1, 1.6).level(x0, x0 + w, z0 + w, z1 - w, y, 1, 1.6).level(x1 - w, x1, z0 + w, z1 - w, y, 1, 1.6); }
    const X0 = x0 + w, Z0 = z0 + w, nx = Math.max(1, Math.round((x1 - x0 - 2 * w) / t)), nz = Math.max(1, Math.round((z1 - z0 - 2 * w) / t)), tx = (x1 - x0 - 2 * w) / nx, tz = (z1 - z0 - 2 * w) / nz;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { this.ink((i + j) % 2 ? a : b, P, 0.07); const x = X0 + i * tx, z = Z0 + j * tz; this.M.quad([x, y, z + tz], [x + tx, y, z + tz], [x + tx, y, z], [x, y, z]); } return this;
  }
  /* a star of `n` points let into a floor */
  star(x, y, z, r, n, a, b, back) { const q = (t, k) => [x + Math.cos(t) * k, y, z + Math.sin(t) * k], up = [x, y + 90, z]; if (back) { this.ink(back, P, 0.02); for (const i of G4(32)) this.t(q(0, 0), q(i / 16 * PI, r * 1.12), q((i + 1) / 16 * PI, r * 1.12), up); this.ink(K.gilt2, P, 0.03); for (const i of G4(32)) this.q(q(i / 16 * PI, r * 1.12), q(i / 16 * PI, r * 1.2), q((i + 1) / 16 * PI, r * 1.2), q((i + 1) / 16 * PI, r * 1.12), up); }
    for (const [k, off, h] of [[0.72, PI / n, 0.012], [1, 0, 0.022]]) for (const i of G4(n)) { const t = off + i / n * 2 * PI; for (const e of [-1, 1]) { this.ink(e < 0 ? a : b, P, 0.02); const o = [x, y + h, z], p = q(t, r * k), s = q(t + e * PI / n, r * k * 0.36); p[1] = s[1] = y + h; this.t(o, p, s, up); } } return this; }
  /* a round pillar with a base, a gilt ring and a gilt head */
  pillar(x, z, y, h, r = 0.4, seg = 14) { const n = Math.max(3, Math.round(h / 1.4)); this.ink(K.white, P, 0.03).b(x, y + 0.16, z, r * 1.55, 0.16, r * 1.55, 0, 0.9).d(x, y + 0.32, z, r * 1.4, r * 1.08, 0.3, seg, false, 1); const y0 = y + 0.62, H = h - 0.62 - 1.0; for (const i of G4(n)) this.d(x, y0 + H * i / n, z, r * (1 - 0.1 * i / n), r * (1 - 0.1 * (i + 1) / n), H / n, seg, false, 1);
    this.ink(K.gilt, P, 0.04).d(x, y0 + H - 0.06, z, r * 0.98, r * 0.98, 0.12, seg, false, 1).d(x, y0 + H + 0.06, z, r * 0.9, r * 1.5, 0.72, seg, false, 0.7); for (const i of G4(8)) { const a = (i + 0.5) / 8 * 2 * PI; this.d(x + Math.cos(a) * r * 1.16, y0 + H + 0.12, z + Math.sin(a) * r * 1.16, 0.07, 0.15, 0.5, 5, true, 0.8); } this.ink(K.white, P, 0.03).b(x, y0 + H + 0.89, z, r * 1.6, 0.11, r * 1.6, 0, 1);
    this.Z.circle(x, z, r * 1.02, y, y + h); this.Z.box(x, z, r * 1.5, r * 1.5, 0, y, y + 0.3); return this.shade0(x, y, z, r * 1.5); }
  shade0(x, y, z, r, k = 0.4) { this.under.push({ x, y, z, hx: r, hz: r, yaw: 0, k, s: 0.35 }); return this; }
  /* a cornice along a wall: `axis` as `wall` has it, coming out from `at` toward `face` */
  cornice(axis, at, face, u0, u1, y, k = 1, gold = true) { const o = (a, b, c, d, hex) => { this.ink(hex, P, 0.03); const n = Math.max(1, Math.round((u1 - u0) / 1.6)); for (const i of G4(n)) { const p = u0 + (u1 - u0) * i / n, q = u0 + (u1 - u0) * (i + 1) / n, w0 = at + face * c, w1 = at + face * d, lo = Math.min(w0, w1), hi = Math.max(w0, w1), s = d > 0.3 * k ? 0 : 1; if (axis === 'z') this.bx(p, q, a, b, lo, hi, false, 1, s); else this.bx(lo, hi, a, b, p, q, false, 1, s); } };
    o(y - 0.5 * k, y - 0.32 * k, 0, 0.1 * k, K.white); if (gold) o(y - 0.32 * k, y - 0.24 * k, 0, 0.15 * k, K.gilt); o(y - 0.24 * k, y - 0.08 * k, 0, 0.26 * k, K.white); o(y - 0.08 * k, y, 0, 0.38 * k, K.pale); return this; }
  /* a white balustrade from a to b (their feet), solid as high as it stands */
  rail(a, b, h = 1.0) { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(2, Math.round(L / 0.3)), at = (t, dy) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + dy, a[2] + (b[2] - a[2]) * t]; this.ink(K.white, P, 0.03).bar(at(0, h - 0.06), at(1, h - 0.06), 0.085).bar(at(0, 0.07), at(1, 0.07), 0.075); for (const i of G4(n)) { const q = at((i + 0.5) / n, 0.13); this.d(q[0], q[1], q[2], 0.045, 0.075, (h - 0.27) * 0.4, 6, false, 1).d(q[0], q[1] + (h - 0.27) * 0.4, q[2], 0.075, 0.04, (h - 0.27) * 0.6, 6, false, 1); }
    for (const t of [0, 1]) { const q = at(t, 0); this.b(q[0], q[1] + h / 2 + 0.05, q[2], 0.13, h / 2 + 0.05, 0.13, 0, 1).ink(K.gilt, P, 0.03).d(q[0], q[1] + h + 0.1, q[2], 0.05, 0.1, 0.1, 7, false, 1).d(q[0], q[1] + h + 0.2, q[2], 0.1, 0.02, 0.1, 7, false, 1).ink(K.white, P, 0.03); }
    const yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), m = Math.max(1, Math.ceil(Math.abs(b[1] - a[1]) / 0.5)); for (const i of G4(m)) { const p = at(i / m, 0), q = at((i + 1) / m, 0); this.Z.box((p[0] + q[0]) / 2, (p[2] + q[2]) / 2, L / m / 2, 0.1, yaw, Math.min(p[1], q[1]) - 0.1, Math.max(p[1], q[1]) + h); } return this; }
  /* a flight of stone steps from (at u0) y0 to (at u1) y1, along `axis`, v0 to v1 wide; what is under it is walled in */
  flight(axis, u0, u1, v0, v1, y0, y1, o = {}) { const n = Math.round((y1 - y0) / 0.17), L = (u1 - u0) / n, r = (y1 - y0) / n, foot = o.foot || 0, B = (a, b, c, d, e, f, hex, s = P) => { this.ink(hex, s, o.open ? 0.04 : 0); const lo = Math.min(a, b), hi = Math.max(a, b), k = o.open ? 0.95 : 1; if (axis === 'x') this.bx(lo, hi, c, d, e, f, false, k); else this.bx(e, f, c, d, lo, hi, false, k); };
    for (const i of G4(n)) { const a = u0 + L * i, b = a + L, y = y0 + r * (i + 1); B(a, b, o.open ? Math.max(foot, y - 0.45) : foot, y - 0.045, v0, v1, o.hex || K.pale, o.surf); B(a - L * 0.12, b, y - 0.045, y, v0 - 0.02, v1 + 0.02, o.tread || K.white, o.surf); if (o.runner) { const w = (v1 - v0) / 2 - 0.55, m = (v0 + v1) / 2; B(a - L * 0.17, b, y - 0.16, y + 0.012, m - w, m + w, o.runner, SURF.cloth); for (const e of [-1, 1]) B(a - L * 0.2, b, y - 0.16, y + 0.016, m + e * (w - 0.12) - 0.05, m + e * (w - 0.12) + 0.05, K.gilt, SURF.cloth); } }
    const hu = Math.abs(u1 - u0) / 2, mu = (u0 + u1) / 2, hv = (v1 - v0) / 2, mv = (v0 + v1) / 2, sg = Math.sign(u1 - u0), f = (t) => y0 + (y1 - y0) * (0.5 + sg * t / (2 * hu)); if (axis === 'x') this.Z.floor(mu, mv, hu, hv, 0, (lx) => f(lx)); else this.Z.floor(mv, mu, hv, hu, 0, (lx, lz) => f(lz));
    const m = Math.ceil((y1 - y0) / 0.6); for (const i of G4(m)) { const a = u0 + (u1 - u0) * i / m, b = u0 + (u1 - u0) * (i + 1) / m, y = y0 + (y1 - y0) * i / m, lo = o.open ? Math.max(foot, y - 0.5) : foot; if (y - 0.2 <= lo) continue; if (axis === 'x') this.Z.box((a + b) / 2, mv, Math.abs(b - a) / 2, hv, 0, lo, y - 0.2); else this.Z.box(mv, (a + b) / 2, hv, Math.abs(b - a) / 2, 0, lo, y - 0.2); } return this; }
  /* a wall, all of it: its face, the rest of it solid, its windows and doors. `holes` as the Stage has them; `win: {}` is a window (its
     glass `pane` back), and one with `sill` over its `y0` is walked into as far as a parapet of that height */
  side(axis, at, face, u0, u1, y0, y1, holes = [], o = {}) {
    const top = typeof y1 === 'function' ? Math.max(...G4(9).map((i) => y1(u0 + (u1 - u0) * i / 8))) : y1; if (o.hex !== 0) { this.ink(o.hex || K.pale, o.surf ?? P, 0.035); this.wall(axis, at, face, u0, u1, y0, y1, holes, { step: 1.5, rise: 1.6, tone: o.tone }); } this.mass(axis, at, face, o.thick || 1.2, u0 - (o.over || 0), u1 + (o.over || 0), y0, top, holes, o.occ !== false);
    for (const h of holes) { this.ink(h.in || K.white, P, 0.03); const d = h.deep || h.pane || o.thick || 1.2; this.reveal(axis, at, face, h, d, { cuts: 1 });
      /* an opening without a sill is one that is walked into: its floor is laid here, as deep as the opening, or the sea shows through at the
         door (his note, 27 Dec 2026; Session 3795). A finger's breadth under any floor that a room lays there itself */
      if (h.sill === false) { const e = at - face * (d + 0.12), lo = Math.min(at, e) - (face < 0 ? 0.02 : 0), hi = Math.max(at, e) + (face > 0 ? 0.02 : 0); this.ink(h.foot || K.shade, P, 0.04); if (axis === 'z') this.level(h.c - h.hw - 0.05, h.c + h.hw + 0.05, lo, hi, h.y0 - 0.006, 1, 0.7); else this.level(lo, hi, h.c - h.hw - 0.05, h.c + h.hw + 0.05, h.y0 - 0.006, 1, 0.7); }
      if (h.ring !== 0) this.ink(h.trim || K.white, P, 0.04).surround(axis, at, face, h, h.ring || 0.26, 0.09, { key: h.key });
      if (h.win) { const s = h.up || 0, g = s ? { ...h, y0: h.y0 + s, hs: h.hs - s } : h; this.window(axis, at, face, g, h.pane, { day: h.day || 1, reach: h.reach, bars: h.bars, rows: [0, 0.5, 1], clear: true, tint: h.tint });
        if (s) { const w = at - face * h.pane, B = (a, b, c, d2, e, f, hex) => { this.ink(hex, P, 0.03); const lo = Math.min(w + face * e, w + face * f), hi = Math.max(w + face * e, w + face * f); if (axis === 'z') this.bx(a, b, c, d2, lo, hi); else this.bx(lo, hi, c, d2, a, b); }; B(h.c - h.hw, h.c + h.hw, h.y0, h.y0 + s - 0.06, -0.1, 0.06, K.pale); B(h.c - h.hw, h.c + h.hw, h.y0 + s - 0.06, h.y0 + s, -0.1, 0.14, K.white); }
        if (h.y0 <= y0 + 0.02) { const m = at - face * h.pane / 2; if (axis === 'z') this.Z.floor(h.c, m, h.hw, h.pane / 2, 0, h.y0); else this.Z.floor(m, h.c, h.pane / 2, h.hw, 0, h.y0); } } }
    return this; }
  /* a barrel over a room that runs along z: half width `w`, from `y` up by `rise`, in square panels, a gilt boss in each, a rib each `bay` */
  barrel(x, w, y, rise, z0, z1, bay, field, o = {}) {
    const n = o.n || 12, X = (i) => x - w * Math.cos(PI * i / n), Y = (i) => y + rise * Math.sin(PI * i / n), nb = Math.round((z1 - z0) / bay), eye = (z) => [x, y - 2, z], per = o.per || 3;
    for (const b of G4(nb)) { const a = z0 + (z1 - z0) * b / nb, e = z0 + (z1 - z0) * (b + 1) / nb, rib = 0.32;
      for (const i of G4(n)) { const p = [X(i), Y(i)], q = [X(i + 1), Y(i + 1)], N = [-(q[1] - p[1]), q[0] - p[0]], l = Math.hypot(...N), nx = N[0] / l * 0.16, ny = N[1] / l * 0.16;
        for (const [za, zb] of [[a, a + rib], [e - rib, e]]) { this.ink(K.white, P, 0.02); this.q([p[0] - nx, p[1] - ny, za], [q[0] - nx, q[1] - ny, za], [q[0] - nx, q[1] - ny, zb], [p[0] - nx, p[1] - ny, zb], eye(a)); const zz = za === a ? zb : za; this.q([p[0] - nx, p[1] - ny, zz], [q[0] - nx, q[1] - ny, zz], [q[0], q[1], zz], [p[0], p[1], zz], [x, y, (a + e) / 2]); }
        for (const j of G4(per)) { const c = a + rib + (e - a - 2 * rib) * j / per, d = a + rib + (e - a - 2 * rib) * (j + 1) / per, F = 0.13, G = (u, v, k) => [p[0] + (q[0] - p[0]) * u + nx * k, p[1] + (q[1] - p[1]) * u + ny * k, c + (d - c) * v], to = eye((c + d) / 2);
          this.ink(K.white, P, 0.03); this.q(G(0, 0, 0), G(1, 0, 0), G(1 - F, F, 0), G(F, F, 0), to).q(G(1, 0, 0), G(1, 1, 0), G(1 - F, 1 - F, 0), G(1 - F, F, 0), to).q(G(1, 1, 0), G(0, 1, 0), G(F, 1 - F, 0), G(1 - F, 1 - F, 0), to).q(G(0, 1, 0), G(0, 0, 0), G(F, F, 0), G(F, 1 - F, 0), to);
          this.ink(K.gilt, P, 0.05); const f = F + 0.07; this.q(G(F, F, 0), G(1 - F, F, 0), G(1 - f, f, 1), G(f, f, 1), to).q(G(1 - F, F, 0), G(1 - F, 1 - F, 0), G(1 - f, 1 - f, 1), G(1 - f, f, 1), to).q(G(1 - F, 1 - F, 0), G(F, 1 - F, 0), G(f, 1 - f, 1), G(1 - f, 1 - f, 1), to).q(G(F, 1 - F, 0), G(F, F, 0), G(f, f, 1), G(f, 1 - f, 1), to);
          this.ink(field, P, 0.05); this.q(G(f, f, 1), G(1 - f, f, 1), G(1 - f, 1 - f, 1), G(f, 1 - f, 1), to); if (o.boss !== false) { this.ink(K.gilt, P, 0.05); const s = 0.14; this.q(G(0.5, 0.5 - s, 0.8), G(0.5 + s, 0.5, 0.8), G(0.5, 0.5 + s, 0.8), G(0.5 - s, 0.5, 0.8), to); } } } }
    return this; }
  /* a flat ceiling in deep square panels */
  coffers(x0, x1, z0, z1, y, t, field) { const nx = Math.max(1, Math.round((x1 - x0) / t)), nz = Math.max(1, Math.round((z1 - z0) / t)), a = (x1 - x0) / nx, b = (z1 - z0) / nz; this.ink(field, P, 0.04); this.level(x0, x1, z0, z1, y, -1, Math.max(a, b) / 1.99); this.ink(K.white, P, 0.02); for (const i of G4(nx + 1)) this.bx(x0 + i * a - 0.13, x0 + i * a + 0.13, y - 0.26, y, z0, z1, false, 1); for (const j of G4(nz + 1)) for (const i of G4(nx)) this.bx(x0 + i * a + 0.13, x0 + (i + 1) * a - 0.13, y - 0.24, y, z0 + j * b - 0.13, z0 + j * b + 0.13, false, 1);
    this.ink(K.gilt, P, 0.04); for (const i of G4(nx)) for (const j of G4(nz)) { const x = x0 + (i + 0.5) * a, z = z0 + (j + 0.5) * b; this.d(x, y - 0.14, z, 0.04, 0.24, 0.13, 8, false, 1); } return this; }
  /* a ring of candles in gilt, two tiers, hung from `top` over where it is put */
  crown(r, top, i = 9, reach = 17, seg = 20) { for (const [R, y, h, n] of [[r, 0, 0.11, 16], [r * 0.55, r * 0.5, 0.09, 8]]) { this.ink(K.gilt, P, 0.05); for (const k of G4(seg)) { const a = (k + 0.5) / seg * 2 * PI; this.b(Math.sin(a) * R, y, Math.cos(a) * R, R * Math.tan(PI / seg) + 0.01, h, 0.035, a, 1); } for (const k of G4(n)) { const a = k / n * 2 * PI, x = Math.sin(a) * (R + 0.1), z = Math.cos(a) * (R + 0.1); this.ink(K.gilt2, P, 0.05).d(x, y - 0.05, z, 0.02, 0.07, 0.12, 6, false); this.candle(x, y + 0.07, z, 0.26, 0.03); } for (const k of G4(6)) { const a = k / 6 * 2 * PI; this.ink(K.gilt2).bar([Math.sin(a) * R, y + h, Math.cos(a) * R], [0, r * 1.25, 0], 0.014); } }
    this.ink(K.gilt, P, 0.05).d(0, r * 1.2, 0, 0.05, 0.14, 0.12, 8, false).d(0, r * 1.2 + 0.12, 0, 0.14, 0.02, 0.2, 8, false).ink(K.gilt2).bar([0, r * 1.3, 0], [0, top, 0], 0.018); this.glow(0, 0.35, 0, r * 3.4, 0.9); this.lamp(0, 0.9, 0, i, reach).lamp(0, -0.5, 0, i * 0.7, reach); return this; }
  /* a gilt bracket with two candles, on the wall behind (+z is out of it) */
  bracket(x, y, z, i = 2.2, r = 7.5) { this.ink(K.gilt, P, 0.05).d(x, y - 0.22, z + 0.02, 0.05, 0.11, 0.34, 8, true).bar([x, y - 0.12, z + 0.05], [x - 0.17, y - 0.02, z + 0.24], 0.014).bar([x, y - 0.12, z + 0.05], [x + 0.17, y - 0.02, z + 0.24], 0.014); for (const e of [-1, 1]) { this.ink(K.gilt).d(x + e * 0.17, y - 0.03, z + 0.24, 0.03, 0.05, 0.04, 6); this.candle(x + e * 0.17, y + 0.01, z + 0.24, 0.17); } this.glow(x, y + 0.24, z + 0.24, 1.7, 0.9).lamp(x, y + 0.3, z + 0.5, i, r); return this; }
  /* a panel on a wall: a field of colour in a gilt line, and a line of white about that */
  panel(axis, at, face, u0, u1, y0, y1, field = K.sea) { const B = (a, b, c, d, t, hex) => { this.ink(hex, P, 0.03); const lo = Math.min(at, at + face * t), hi = Math.max(at, at + face * t); if (axis === 'z') this.bx(a, b, c, d, lo, hi, false, 1); else this.bx(lo, hi, c, d, a, b, false, 1); };
    this.ink(field, P, 0.03); const w = at + face * 0.02; if (axis === 'z') this.sheet([u0, y0, w], [u1 - u0, 0, 0], [0, y1 - y0, 0], [u0, y0, at + face * 90]); else this.sheet([w, y0, u0], [0, 0, u1 - u0], [0, y1 - y0, 0], [at + face * 90, y0, u0]);
    for (const [g, k, t, hex] of [[0, 0.14, 0.07, K.white], [0.14, 0.06, 0.05, K.gilt]]) { const a = u0 + g, b = u1 - g, c = y0 + g, d = y1 - g; B(a, b, c, c + k, t, hex); B(a, b, d - k, d, t, hex); B(a, a + k, c + k, d - k, t, hex); B(b - k, b, c + k, d - k, t, hex); } return this; }
  /* a pair of doors of wood and gilt, shut, in the frame of the last `put`, out of the wall toward +z */
  doors(hw, h, o = {}) { this.ink(0x2a1c10, SURF.wood, 0).bx(-0.03, 0.03, 0, h, -0.03, -0.002);   /* no daylight between the leaves */
    for (const s of [-1, 1]) { this.ink(o.hex || K.white, SURF.wood, 0.04).bx(s > 0 ? 0.012 : -hw, s > 0 ? hw : -0.012, 0, h, 0, 0.09); for (const [a, b] of [[0.08, 0.36], [0.4, 0.68], [0.72, 0.95]]) { const x0 = s > 0 ? 0.14 : -hw + 0.12, x1 = s > 0 ? hw - 0.12 : -0.14; this.ink(K.gilt, P, 0.04).bx(x0, x1, a * h, b * h, 0.09, 0.105); this.ink(o.panel || K.sea, P, 0.03).bx(x0 + 0.05, x1 - 0.05, a * h + 0.05, b * h - 0.05, 0.1, 0.115); } this.ink(K.gilt, P, 0.03).d(s * 0.09, h * 0.38, 0.13, 0.035, 0.035, 0.09, 7); } this.solid(0, 0.02, hw, 0.09, 0, h, true); return this; }
  /* everything into the room's group; answers what the room hands back */
  finish(g, id, o = {}) {
    const m = this.meshes || []; let shell = null; for (const [name, M, cell, pick] of m) { if (!M.p.length) continue; const q = laid(M, id + ':' + name, pick ? { lamps: this.lamps.filter(pick), panes: this.panes.filter(pick), occ: [] } : this, cell); g.add(q); if (name === 'shell') shell = q; }
    if (this.cards.length) g.add(flames(this.cards)); if (this.glass.length) g.add(glass(this.glass)); if (this.under.length) g.add(contacts(this.under)); if (o.shafts) g.add(shafts(o.shafts)); if (o.sea !== false) g.add(backdrop());
    return { shell, fires: this.fires, sail: o.ways ? ships(g, o.ways, o.up) : null }; }
  /* what is built from here on is one mesh; `pick` says which lights reach it, for one that nothing stands in the way of (a vault) */
  part(name, seed, cell, pick) { (this.meshes || (this.meshes = [])).push([name, this.open(seed), cell, pick]); return this; }
}
export { topOf, SURF, PI };

/* ---------------- the great stair ----------------
   The palace's two tall corner towers on the sea side each hold one: in from the court, up the sea wall, a turn, and up the back wall to a
   landing at y 10.6. `f` is which: -1 the north tower (the gallery), +1 the south (the great hall); its z runs from the court outward */
export const STAIR = { x0: 8.2, x1: 22.4, a: 10.2, b: 26.2, up: 10.6, ceil: 19.2, land: 21.8, mid: 6 };
export function greatStair(S, f, runner, ways) {
  const T = STAIR, Zf = (z) => f * z, lo = Math.min(Zf(T.a), Zf(T.b)), hi = Math.max(Zf(T.a), Zf(T.b)), box = (x0, x1, y0, y1, a, b, h) => S.bx(x0, x1, y0, y1, Math.min(Zf(a), Zf(b)), Math.max(Zf(a), Zf(b)), h), W = (c, y0, hs) => ({ c: Zf(c), hw: 1, y0, hs, rise: 1, n: 8, win: true, pane: 0.9, day: 1.1, reach: 26 });
  S.put(0, 0, 0, 0); const door = { c: Zf(13), hw: 1.25, y0: 0, hs: 3.1, rise: 1.25, n: 8, deep: 0.9, sill: false, ring: 0.34, trim: K.white, key: true };
  S.side('x', T.x0, 1, lo, hi, 0, T.ceil, [door, ...(ways.west || [])], { thick: 1.4, hex: K.pale }); S.side('x', T.x1, -1, lo, hi, 0, T.ceil, [W(14, 1.9, 5.7), W(18.6, 8.6, 5.7), W(14, 11, 4.6)], { hex: K.pale });
  S.side('z', Zf(T.a), f, T.x0, T.x1, 0, T.ceil, [{ c: 13.6, hw: 1.0, y0: 11, hs: 4, rise: 1, n: 8, win: true, pane: 0.5, day: 0.8 }], { hex: K.pale }); S.side('z', Zf(T.b), -f, T.x0, T.x1, 0, T.ceil, ways.end || [], { hex: K.pale, thick: ways.thick || 1.3 });
  /* the leaves of the door one came in by, stood open to a dark porch */
  S.put(T.x0 - 0.85, 0, Zf(13), PI / 2); S.doors(1.24, 4.3, { hex: K.wood, panel: K.wood2 }); S.put(0, 0, 0, 0);
  S.coffers(T.x0, T.x1, lo, hi, T.ceil, 2.3, K.sky); for (const [ax, at, fc, u, v] of [['x', T.x0, 1, lo, hi], ['x', T.x1, -1, lo, hi], ['z', lo, 1, T.x0, T.x1], ['z', hi, -1, T.x0, T.x1]]) S.cornice(ax, at, fc, u, v, T.ceil - 0.26, 1.3);
  /* the string of gilt at the landing's height, and the foot of the wall */
  S.ink(K.shade, P, 0.04); for (const [x, s] of [[T.x0, 1], [T.x1, -1]]) for (const i of G4(9)) { const a = lo + (hi - lo) * i / 9, b = lo + (hi - lo) * (i + 1) / 9; if (s > 0 && a < Zf(13) + 1.7 && b > Zf(13) - 1.7) continue; S.bx(Math.min(x, x + s * 0.06), Math.max(x, x + s * 0.06), 0, 0.5, a, b); }
  S.tiles(T.x0, T.x1, lo, hi, 0, 1.18, K.pale, K.sea, K.deep, 0.45); S.star(12.6, 0.006, Zf(16.4), 2.2, 8, K.terra, K.crimson, K.white);
  /* up the sea wall, the turn, and up the back wall */
  S.flight('z', Zf(11.6), Zf(T.land), 18.4, T.x1, 0, T.mid, { runner }); const L = (x0, x1, a, b, y) => { S.ink(K.pale, P, 0.03); box(x0, x1, 0, y - 0.02, a, b); S.solid((x0 + x1) / 2, Zf((a + b) / 2), (x1 - x0) / 2, Math.abs(b - a) / 2, 0, y - 0.05, true); S.tiles(x0, x1, Math.min(Zf(a), Zf(b)), Math.max(Zf(a), Zf(b)), y, 1.1, K.pale, K.sea, K.deep, 0.3); S.floorAt(x0, x1, Math.min(Zf(a), Zf(b)), Math.max(Zf(a), Zf(b)), y); };
  L(18.4, T.x1, T.land, T.b, T.mid); S.flight('x', 18.4, 10.8, Math.min(Zf(T.land), Zf(T.b)), Math.max(Zf(T.land), Zf(T.b)), T.mid, T.up, { runner }); L(T.x0, 10.8, T.land, T.b, T.up);
  S.rail([18.3, 0, Zf(11.7)], [18.3, T.mid, Zf(T.land)]); S.rail([18.3, T.mid, Zf(T.land - 0.05)], [10.9, T.up, Zf(T.land - 0.05)]); S.rail([10.8, T.up, Zf(T.land - 0.05)], [T.x0 + 0.12, T.up, Zf(T.land - 0.05)]);
  /* its walls: panels, and on the wall over the upper flight whatever the way hangs there (`ways.hang`) */
  { const z2 = (a, b) => [Math.min(Zf(a), Zf(b)), Math.max(Zf(a), Zf(b))]; S.panel('x', T.x0, 1, ...z2(11, 15), 6.6, 17.4); S.panel('x', T.x0, 1, ...z2(15.9, 20.9), 2.9, 9.4); S.panel('x', T.x0, 1, ...z2(15.9, 20.9), 10.2, 17.4); S.panel('z', Zf(T.a), f, 9.4, 11.6, 1.2, 9.6); S.panel('z', Zf(T.a), f, 12.4, 17.4, 1.2, 9.6); S.panel('z', Zf(T.b), -f, 12.2, 21.4, 12.3, 18.1); if (ways.hang) ways.hang(16.8, 15.2, Zf(T.b) - f * 0.09, f > 0 ? PI : 0); }
  /* light: a great ring of candles in the well, brackets by the way */
  S.put(13.2, 11.6, Zf(15.6), 0).crown(1.5, T.ceil - 11.6 - 0.2, 10, 18); S.put(T.x1, T.mid, Zf(24), -PI / 2).bracket(0, 2.3, 0); S.put(T.x0, 0, Zf(16.6), PI / 2).bracket(0, 2.3, 0); S.put(0, 0, 0, 0);
  return door;
}
