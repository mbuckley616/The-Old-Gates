/* global THREE */
/* What the two rooms on the King's Square are built with (Session 3574): `ironhaven-rooms-herald.js` and
   `ironhaven-rooms-supplies.js`. A room is drawn and made solid by the same call, from the same numbers.
     const T = new Fit(zone, seed);
     T.at(x, y, z, yaw)          a frame: +z is the front of whatever is put in it
     T.d(x0, x1, y0, y1, z0, z1) a box, drawn        T.s(…) a box, solid and stood on      T.b(…) both
     T.wall({ … })               a wall with windows cut in it, its glass handed to the room's one sheet of panes
   What changes with the hour is three things, kept off the shared stone (`Light`): the glass, lit by the sky outside; the
   sun's shafts, which lean with it; and pools of lamplight on floors and walls, which come up as the day goes. The lamps
   themselves are the game's point lights, of which three burn at once, the nearest (game/play.js); a room of more than
   one storey says which storey's may be asked */
import { Mesher, SURF } from './kit.js';
import { tools, INK } from './ironhaven-kingsway-halls.js';
import { GLOWS } from './cavedark.js';

export const C = { ...INK, paper: 0xe6dbbe, paper2: 0xd6c6a0, wax: 0xe8dcc0, seal: 0x9a1e18, brass: 0xb8923e, felt: 0x274534, soot: 0x26221e, rope: 0xa88c5c, leather: 0x5e3c24, walnut: 0x4a2f1e, walnut2: 0x573824, pine: 0x8a6a42, pine2: 0x7a5c38, steel: 0x8d949c, flame: 0xffc070 };

export class Fit {
  constructor(zone, seed) { this.zone = zone; this.M = new Mesher(seed); this.seed = seed >>> 0; this.o = [0, 0, 0, 0, 1, 0]; this.panes = []; this.shafts = []; this.pools = []; this.K = tools(this.M); }
  /* go on in another mesh, in the same zone and with the same glass */
  mesh(name, g) { const m = this.M.mesh(name); g.add(m); this.M = new Mesher(++this.seed); this.K = tools(this.M); this.at(...this.o.slice(0, 4)); return m; }
  rnd() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return (this.seed >>> 4) / 268435456; }
  rng(a, b) { return a + (b - a) * this.rnd(); }
  pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
  at(x, y, z, yaw = 0) { this.o = [x, y, z, yaw, Math.cos(yaw), Math.sin(yaw)]; this.M.at(x, y, z, yaw); return this; }
  ink(h, s = 0, j = 0.05) { this.M.ink(h, s, j); return this; }
  W(x, y, z) { const o = this.o; return [o[0] + x * o[4] + z * o[5], o[1] + y, o[2] - x * o[5] + z * o[4]]; }
  d(x0, x1, y0, y1, z0, z1, foot = 0.9, skip = 0) { this.M.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, 0, foot, skip); return this; }
  s(x0, x1, y0, y1, z0, z1, top = true) { const w = this.W((x0 + x1) / 2, 0, (z0 + z1) / 2), o = this.o, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2; this.zone.box(w[0], w[2], hx, hz, o[3], o[1] + y0, o[1] + y1); if (top) this.zone.floor(w[0], w[2], hx, hz, o[3], o[1] + y1); return this; }
  b(x0, x1, y0, y1, z0, z1, foot, skip) { this.d(x0, x1, y0, y1, z0, z1, foot, skip); return this.s(x0, x1, y0, y1, z0, z1); }
  /* a round thing: solid as a circle, stood on to its rim */
  round(x, z, r, y0, y1) { const w = this.W(x, 0, z), o = this.o; this.zone.circle(w[0], w[2], r, o[1] + y0, o[1] + y1); this.zone.floor(w[0], w[2], r, r, 0, o[1] + y1).in = (lx, lz) => lx * lx + lz * lz <= r * r; return this; }
  drum(x, y, z, r0, r1, h, n = 10, cap = true, foot = 0.85, sole = false) { this.M.drum(x, y, z, r0, r1, h, n, cap, foot, sole); return this; }
  /* a bar from a to b, w thick: a rope, a rod, a spear's shaft */
  bar(a, b, w) {
    const V = (p) => new THREE.Vector3(...p), A = V(a), B = V(b), dir = B.clone().sub(A).normalize(), u = new THREE.Vector3(0, 1, 0); if (Math.abs(dir.y) > 0.9) u.set(1, 0, 0);
    const p = u.clone().cross(dir).normalize().multiplyScalar(w), q = dir.clone().cross(p).normalize().multiplyScalar(w), at = (o, i, j) => [o.x + p.x * i + q.x * j, o.y + p.y * i + q.y * j, o.z + p.z * i + q.z * j];
    for (const [i0, j0, i1, j1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) this.K.Q(at(A, i0, j0), at(A, i1, j1), at(B, i1, j1), at(B, i0, j0), [p.x * (i0 + i1) + q.x * (j0 + j1), p.y * (i0 + i1) + q.y * (j0 + j1), p.z * (i0 + i1) + q.z * (j0 + j1)]);
    for (const [o, s] of [[A, -1], [B, 1]]) this.K.Q(at(o, -1, -1), at(o, 1, -1), at(o, 1, 1), at(o, -1, 1), [dir.x * s, dir.y * s, dir.z * s]);
    return this;
  }
  /* a lamp that lights: a point light where it hangs, and its pools (`pool`: on the floor at y, r across) */
  lamp(list, x, y, z, r = 0.5, reach = 14) { const w = this.W(x, y, z); list.push({ x: w[0], y: w[1], z: w[2], r, reach }); return this; }
  pool(x, y, z, r, k = 1) { const w = this.W(x, y, z); this.pools.push({ p: w, r, k, n: [0, 1, 0] }); return this; }
  /* on a wall: a round of light facing the frame's +z */
  wallpool(x, y, z, r, k = 1) { const w = this.W(x, y, z); this.pools.push({ p: w, r, k, n: [this.o[5], 0, this.o[4]] }); return this; }

  /* a wall in the frame's plane z = 0, its face to +z, `t` thick behind. ops: { c, hw, y0, y1, arch, blind } windows (y1 is
     where an arch springs; `hole`: a doorway, no glass); `shaft`: the sun's shaft from it falls to this floor */
  wall({ x0, x1, y0, y1, t = 0.5, ops = [], ink, surf = SURF.plaster, trim = C.trim, shaft = null }) {
    const { K } = this, I = () => this.ink(ink, surf, 0.03), Q = K.Q; let cur = x0;
    for (const o of [...ops].sort((a, b) => a.c - b.c)) {
      const a = o.c - o.hw, b = o.c + o.hw; I(); if (a - cur > 0.01) this.b(cur, a, y0, y1, -t, 0, 0.94); cur = b;
      if (o.y0 > y0) this.b(a, b, y0, o.y0, -t, 0, 0.94);
      if (o.arch) {
        K.arch(o.c, o.hw, o.y1, y1, 0, 1, 10, t); K.arch(o.c, o.hw, o.y1, y1, -t, -1, 6); this.d(a, b, y1 - 0.02, y1, -t, 0);
        for (const f of [0.45, 0.78, 0.95]) { const yy = o.y1 + o.hw * Math.sqrt(1 - f * f); for (const e of [-1, 1]) this.s(Math.min(o.c + e * o.hw * f, o.c + e * o.hw), Math.max(o.c + e * o.hw * f, o.c + e * o.hw), yy, y1, -t, 0, false); } this.s(a, b, o.y1 + o.hw, y1, -t, 0, false);
      } else if (y1 - o.y1 > 0.01) this.b(a, b, o.y1, y1, -t, 0, 0.94);
      if (o.hole) continue;
      /* the glass, at the back of the reveal, its leads, and the stone round it */
      const zg = -t + 0.1, P = (x, y) => this.W(x, y, zg), n = this.W(0, 0, 1).map((v, i) => v - this.W(0, 0, 0)[i]);
      this.s(a, b, o.y0, o.y1 + (o.arch ? o.hw : 0), -t, zg + (o.door ? 0.12 : 0), false);
      if (o.door) {   /* a shut cart door under a fan of glass: two leaves of planks, strapped, a bar across them on hooks */
        const m = Math.round(o.hw * 2 / 0.3); this.ink(C.oak2, SURF.wood, 0.12); for (let i = 0; i < m; i++) this.d(a + (b - a) * i / m + 0.008, a + (b - a) * (i + 1) / m - 0.008, o.y0 + 0.03, o.y1 - 0.06, zg, zg + 0.09, 0.75);
        this.ink(C.iron, SURF.plain, 0.03); for (const f of [0.14, 0.5, 0.86]) this.d(a, b, o.y0 + (o.y1 - o.y0) * f - 0.06, o.y0 + (o.y1 - o.y0) * f + 0.06, zg + 0.09, zg + 0.12, 1); this.d(o.c - 0.035, o.c + 0.035, o.y0, o.y1, zg + 0.09, zg + 0.13, 1); this.ink(C.walnut2, SURF.wood, 0.08).d(a, b, o.y1 - 0.08, o.y1 + 0.08, zg, zg + 0.16);
        if (o.bar) { this.d(a + 0.1, b - 0.1, o.y0 + 1.25, o.y0 + 1.43, zg + 0.13, zg + 0.25); this.ink(C.iron, SURF.plain, 0.03); for (const e of [-1, 1]) this.d(o.c + e * o.hw * 0.6 - 0.04, o.c + e * o.hw * 0.6 + 0.04, o.y0 + 1.18, o.y0 + 1.5, zg + 0.12, zg + 0.29); }
      } else this.panes.push([P(a, o.y0), P(b, o.y0), P(b, o.y1), P(a, o.y1), n]);
      if (o.arch) for (let i = 0; i < 8; i++) { const g0 = Math.PI * i / 8, g1 = Math.PI * (i + 1) / 8; this.panes.push([P(o.c, o.y1), P(o.c + o.hw * Math.cos(g0), o.y1 + o.hw * Math.sin(g0)), P(o.c + o.hw * Math.cos(g1), o.y1 + o.hw * Math.sin(g1)), null, n]); }
      const sill = o.door ? o.y1 : o.y0; if (shaft !== null) this.shafts.push({ q: [P(a, sill), P(b, sill), P(b, o.y1 + (o.arch ? o.hw * 0.7 : 0)), P(a, o.y1 + (o.arch ? o.hw * 0.7 : 0))], n, y: shaft });
      this.ink(C.lead, SURF.plain, 0.03); const top = o.y1 + (o.arch ? o.hw : 0), nx = Math.max(2, Math.round(o.hw * 2 / 0.42)), ny = Math.max(2, Math.round((o.y1 - o.y0) / 0.5));
      for (let i = 1; i < nx; i++) { const x = a + (b - a) * i / nx, h = o.arch ? o.y1 + Math.sqrt(Math.max(0, o.hw * o.hw - (x - o.c) ** 2)) : o.y1; this.d(x - 0.012, x + 0.012, o.door ? o.y1 : o.y0, h, zg, zg + 0.03, 1, 3); }
      if (!o.door) for (let i = 1; i <= ny; i++) { const y = o.y0 + (o.y1 - o.y0) * i / ny; if (y < top - 0.02) this.d(a, b, y - 0.012, y + 0.012, zg, zg + 0.03, 1); }
      this.ink(C.iron, SURF.plain, 0.02); this.d(o.c - 0.03, o.c + 0.03, o.door ? o.y1 : o.y0, top, zg, zg + 0.05, 1); if (o.arch) this.d(a, b, o.y1 - 0.03, o.y1 + 0.03, zg, zg + 0.05, 1);
      if (trim !== null) {
        this.ink(trim, SURF.plain, 0.03); for (const e of [-1, 1]) this.d(o.c + e * (o.hw + 0.1) - 0.1, o.c + e * (o.hw + 0.1) + 0.1, o.y0, o.y1, 0, 0.07);
        if (o.arch) { K.ring(o.c, o.y1, o.hw, o.hw + 0.2, 0.07, 1, 12); this.d(o.c - 0.13, o.c + 0.13, o.y1 + o.hw - 0.02, o.y1 + o.hw + 0.34, 0, 0.12); } else this.d(a - 0.24, b + 0.24, o.y1, o.y1 + 0.18, 0, 0.1);
        if (!o.door) this.d(a - 0.26, b + 0.26, o.y0 - 0.14, o.y0, 0, 0.16);
      }
    }
    I(); if (x1 - cur > 0.01) this.b(cur, x1, y0, y1, -t, 0, 0.94); void Q; return this;
  }

  /* ---- what both rooms have ---- */
  candle(x, y, z, h = 0.16, lit = true) { this.ink(C.wax, SURF.plain, 0.03).drum(x, y, z, 0.025, 0.022, h, 6); if (lit) this.ink(C.flame, SURF.window, 0).drum(x, y + h, z, 0.016, 0, 0.055, 5, false, 1); return this; }
  stick(x, y, z, h = 0.16) { this.ink(C.brass, SURF.plain, 0.05).drum(x, y, z, 0.07, 0.06, 0.02, 8).drum(x, y + 0.02, z, 0.018, 0.018, 0.08, 6, false).drum(x, y + 0.1, z, 0.035, 0.04, 0.02, 8); return this.candle(x, y + 0.12, z, h); }
  /* a lantern of iron and glass, its top at y */
  lantern(x, y, z, s = 1) { this.ink(C.iron, SURF.plain, 0.03).drum(x, y - 0.12 * s, z, 0.17 * s, 0.03 * s, 0.12 * s, 6, true, 0.85, true).drum(x, y - 0.46 * s, z, 0.13 * s, 0.14 * s, 0.04 * s, 6, true, 0.85, true); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, c = Math.cos(a) * 0.12 * s, q = Math.sin(a) * 0.12 * s; this.d(x + c - 0.01, x + c + 0.01, y - 0.42 * s, y - 0.12 * s, z + q - 0.01, z + q + 0.01, 1, 3); } this.ink(C.lamp, SURF.window, 0).drum(x, y - 0.42 * s, z, 0.09 * s, 0.1 * s, 0.28 * s, 6); return this; }
  hung(x, y, z, top, s = 1) { this.ink(C.iron, SURF.plain, 0.02).d(x - 0.012, x + 0.012, y, top, z - 0.012, z + 0.012, 1, 3); return this.lantern(x, y, z, s); }
  bench(L = 2.2) { this.ink(C.walnut2, SURF.wood, 0.08).d(-L / 2, L / 2, 0.4, 0.46, -0.2, 0.2); for (const e of [-1, 1]) this.d(e * (L / 2 - 0.2) - 0.05, e * (L / 2 - 0.2) + 0.05, 0, 0.4, -0.17, 0.17); this.ink(C.walnut, SURF.wood, 0.08).d(-L / 2 + 0.25, L / 2 - 0.25, 0.14, 0.2, -0.03, 0.03); return this.s(-L / 2, L / 2, 0, 0.46, -0.2, 0.2); }
  chair(x = 0, z = 0, back = 1) { /* its back at z + back */
    this.ink(C.walnut, SURF.wood, 0.08); for (const i of [-1, 1]) for (const j of [-1, 1]) this.d(x + i * 0.2 - 0.025, x + i * 0.2 + 0.025, 0, j === back ? 1.02 : 0.42, z + j * 0.2 - 0.025, z + j * 0.2 + 0.025);
    this.ink(C.crimson, SURF.cloth, 0.05).d(x - 0.23, x + 0.23, 0.42, 0.47, z - 0.23, z + 0.23).d(x - 0.17, x + 0.17, 0.62, 0.92, z + back * 0.2 - 0.02, z + back * 0.2 + 0.02);
    this.s(x - 0.23, x + 0.23, 0, 0.47, z - 0.23, z + 0.23); return this.s(x - 0.23, x + 0.23, 0.47, 1.02, z + back * 0.2 - 0.03, z + back * 0.2 + 0.03); }
  stool(x, z) { this.ink(C.walnut2, SURF.wood, 0.08).drum(x, 0.4, z, 0.2, 0.2, 0.05, 10); for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.3; this.d(x + Math.cos(a) * 0.13 - 0.02, x + Math.cos(a) * 0.13 + 0.02, 0, 0.4, z + Math.sin(a) * 0.13 - 0.02, z + Math.sin(a) * 0.13 + 0.02); } return this.round(x, z, 0.2, 0, 0.45); }
  /* sheets, a book lying open, an ink pot and its quill, a book shut: on a top at y */
  sheets(x, y, z, n = 3) { for (let i = 0; i < n; i++) { const w = this.rng(0.1, 0.14), l = this.rng(0.15, 0.2), a = this.rng(-0.5, 0.5); this.ink(i % 2 ? C.paper : C.paper2, SURF.plain, 0.04); this.M.box(x + this.rng(-0.12, 0.12), y + 0.004 + i * 0.004, z + this.rng(-0.08, 0.08), w, 0.003, l, a, 1); } return this; }
  open(x, y, z, a = 0) { this.ink(C.leather, SURF.plain, 0.05); this.M.box(x, y + 0.012, z, 0.3, 0.012, 0.2, a, 1); this.ink(C.paper, SURF.plain, 0.03); const c = Math.cos(a) * 0.14, s = Math.sin(a) * 0.14; for (const e of [-1, 1]) this.M.box(x + e * c, y + 0.036, z - e * s, 0.135, 0.012, 0.185, a, 0.9); this.ink(0x6a5c44, SURF.plain, 0.1); for (const e of [-1, 1]) for (let k = 0; k < 6; k++) { const lz = -0.13 + k * 0.05; this.M.box(x + e * c + lz * Math.sin(a), y + 0.0485, z - e * s + lz * Math.cos(a), 0.1, 0.001, 0.006, a, 1); } return this; }
  pot(x, y, z) { this.ink(0x20262c, SURF.plain, 0.05).drum(x, y, z, 0.04, 0.03, 0.06, 8); this.ink(0xeee8dc, SURF.plain, 0.02).bar([x, y + 0.04, z], [x + 0.09, y + 0.28, z - 0.04], 0.008); return this; }
  books(x0, x1, y, z0, z1, h, dense = 0.93) { /* a run of books on a shelf */
    const inks = [0x5a2018, 0x2c3a4a, 0x3a4a30, 0x6a4a26, 0x7a6a4a, 0x3c2a3e, 0x8c1d19, 0x4a2f1e, 0xa08a5a]; let x = x0;
    while (x < x1 - 0.03) { const w = Math.min(this.rng(0.035, 0.085), x1 - x), hh = h * this.rng(0.66, 0.94); if (this.rnd() < dense) { this.ink(this.pick(inks), SURF.plain, 0.12).d(x, x + w - 0.006, y, y + hh, z0, z1 - this.rng(0, 0.05), 0.75, 2); if (w > 0.06) this.ink(C.brass, SURF.plain, 0.05).d(x + 0.004, x + w - 0.01, y + hh * 0.72, y + hh * 0.76, z1 - 0.05, z1 + 0.002, 1, 3); } x += w; } return this; }
  barrel(x, z, r = 0.36, h = 0.95, ink = C.pine2) { this.ink(ink, SURF.wood, 0.1).drum(x, 0, z, r * 0.82, r, h / 2, 12, false).drum(x, h / 2, z, r, r * 0.82, h / 2, 12, true, 1); this.ink(C.iron, SURF.plain, 0.04); for (const f of [0.1, 0.3, 0.7, 0.9]) { const q = r * (1 - 0.18 * Math.abs(f - 0.5) * 2) + 0.012; this.drum(x, h * f - 0.025, z, q, q, 0.05, 12, false, 1); } return this.round(x, z, r, 0, h); }
  crate(x0, x1, y0, y1, z0, z1, ink = C.pine) { this.ink(ink, SURF.wood, 0.1).b(x0 + 0.02, x1 - 0.02, y0, y1 - 0.02, z0 + 0.02, z1 - 0.02); this.ink(C.pine2, SURF.wood, 0.1);
    for (const y of [y0, y1 - 0.09]) { this.d(x0, x1, y, y + 0.09, z0, z0 + 0.03).d(x0, x1, y, y + 0.09, z1 - 0.03, z1).d(x0, x0 + 0.03, y, y + 0.09, z0, z1).d(x1 - 0.03, x1, y, y + 0.09, z0, z1); }
    for (const x of [x0, x1 - 0.09]) for (const z of [z0, z1 - 0.03]) this.d(x, x + 0.09, y0, y1, z, z + 0.03); return this; }
  /* a shut door of planks in the plane z = 0 */
  door(w, h, two = false) { this.ink(C.oak2, SURF.wood, 0.1); const n = Math.round(w / 0.22); for (let i = 0; i < n; i++) this.d(-w / 2 + w * i / n + 0.006, -w / 2 + w * (i + 1) / n - 0.006, 0.02, h, 0, 0.07, 0.8); this.ink(C.iron, SURF.plain, 0.03); for (const y of [0.35, h * 0.55, h - 0.45]) this.d(-w / 2, w / 2, y, y + 0.09, 0.07, 0.09, 1); if (two) this.d(-0.03, 0.03, 0, h, 0.07, 0.1); for (const e of two ? [-1, 1] : [1]) this.d(e * (two ? 0.16 : w / 2 - 0.16) - 0.03, e * (two ? 0.16 : w / 2 - 0.16) + 0.03, 1.0, 1.2, 0.09, 0.14);
    this.ink(C.trim, SURF.plain, 0.03).d(-w / 2 - 0.2, -w / 2, 0, h, 0, 0.14).d(w / 2, w / 2 + 0.2, 0, h, 0, 0.14).d(-w / 2 - 0.28, w / 2 + 0.28, h, h + 0.24, 0, 0.18); return this.s(-w / 2 - 0.2, w / 2 + 0.2, 0, h + 0.24, 0, 0.1); }
  /* a long banner down a wall, its top at y: the Crown's crimson with a gold foot, two horns crossed on it or two swords */
  banner(x, y, z, w, h, kind) { const Q = this.M; this.ink(C.brass, SURF.plain, 0.04).bar([x - w / 2 - 0.12, y, z + 0.03], [x + w / 2 + 0.12, y, z + 0.03], 0.025); this.ink(C.crimson, SURF.cloth, 0.04); Q.quad([x - w / 2, y - h, z + 0.03], [x + w / 2, y - h, z + 0.03], [x + w / 2, y, z + 0.03], [x - w / 2, y, z + 0.03], 0.8, 0.8, 1, 1);
    this.ink(C.gold, SURF.cloth, 0.04); Q.quad([x - w / 2, y - h - 0.22, z + 0.03], [x + w / 2, y - h - 0.22, z + 0.03], [x + w / 2, y - h, z + 0.03], [x - w / 2, y - h, z + 0.03]); this.ink(C.crimson, SURF.cloth, 0.04); Q.tri([x - w / 2, y - h - 0.22, z + 0.03], [x, y - h - 0.22 - w * 0.35, z + 0.03], [x + w / 2, y - h - 0.22, z + 0.03]);
    /* its back, for one who sees round it */ this.ink(0x5e1512, SURF.cloth, 0.04); Q.quad([x + w / 2, y - h - 0.22, z + 0.02], [x - w / 2, y - h - 0.22, z + 0.02], [x - w / 2, y, z + 0.02], [x + w / 2, y, z + 0.02], 0.8, 0.8, 1, 1); if (kind) this.sign(kind, x, y - h * 0.42, z + 0.05, w * 0.36, false); return this; }
  sign(kind, x, y, z, R, disc = true) { const { Q, T, fan, ring } = this.K, zz = z + 0.02, P = (u, v, a) => [x + (u * Math.cos(a) - v * Math.sin(a)) * R, y + (u * Math.sin(a) + v * Math.cos(a)) * R, zz], bar = (u0, u1, w0, w1, a) => Q(P(u0, -w0, a), P(u1, -w1, a), P(u1, w1, a), P(u0, w0, a), [0, 0, 1]);
    if (disc) { this.ink(C.crimson, 0, 0.03); fan(x, y, R, z, 1, 24, false); this.ink(C.gold, 0, 0.03); ring(x, y, R, R * 1.1, z + 0.01, 1, 24, false); } this.ink(C.gold, 0, 0.03);
    if (kind === 'horn') for (const a of [0.62, Math.PI - 0.62]) { bar(-0.78, 0.5, 0.035, 0.05, a); bar(0.5, 0.8, 0.05, 0.2, a); bar(-0.86, -0.78, 0.07, 0.07, a); }
    else for (const a of [Math.PI / 2 - 0.6, Math.PI / 2 + 0.6]) { bar(-0.5, 0.74, 0.05, 0.05, a); T(P(0.74, -0.05, a), P(0.74, 0.05, a), P(0.9, 0, a), [0, 0, 1]); bar(-0.52, -0.44, 0.2, 0.2, a); bar(-0.8, -0.52, 0.04, 0.04, a); } return this; }
  /* a stair along the frame's +x, from (0, 0) up (or down) `rise` over `run`, `w` wide about z = 0: a slope to walk (`floor`:
     laid in the zone; else the zone's own ground is the slope), and a block drawn for each tread */
  stair(run, rise, w, { ink, surf = SURF.slab, deep = 0.3, floor = true, solid = false } = {}) {
    const n = Math.round(Math.abs(rise) / 0.18), dx = run / n, dy = rise / n; if (ink !== undefined) this.ink(ink, surf, 0.06);
    for (let i = 0; i < n; i++) { const y = dy > 0 ? dy * (i + 1) : dy * i; this.d(dx * i, dx * (i + 1) + 0.02, solid ? 0 : y - Math.abs(dy) - deep, y, -w / 2, w / 2, 0.8); }
    if (floor) { const c = this.W(run / 2, 0, 0), o = this.o; this.zone.floor(c[0], c[2], run / 2, w / 2, o[3], (lx) => o[1] + rise * Math.max(0, Math.min(1, (lx + run / 2) / run)) + (dy > 0 ? 0.04 : -0.04)); if (solid) { const m = Math.round(run / 0.8); for (let i = 1; i < m; i++) this.s(run * i / m, run * (i + 1) / m, 0, rise * i / m - 0.1, -w / 2, w / 2, false); } }
    return this; }
}

/* what changes with the hour: the glass, the shafts, the pools. `DAY` is the rooms' own reading of the sky */
const basic = (o) => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, ...o });
const buf = (p, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (c) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeBoundingSphere(); return g; };
export class Light {
  constructor(id, T, g, levels, high = []) {
    this.high = high;
    this.id = id; this.levels = levels; this.level = -1; const add = (m, name) => { m.name = id + ':' + name; m.castShadow = m.receiveShadow = false; m.matrixAutoUpdate = false; g.add(m); return m; };
    { const p = [], c = []; let s = 7; for (const [a, b, d, e, n] of T.panes) { s = (s * 73 + 11) % 97; const k = 0.88 + s / 97 * 0.12; const tri = (x, y, z) => { const u = x.map((v, i) => y[i] - v), w = x.map((v, i) => z[i] - v), f = (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2]; for (const q of f >= 0 ? [x, y, z] : [x, z, y]) { p.push(...q); c.push(k, k, k * 0.96); } }; tri(a, b, d); if (e) tri(a, d, e); }
      this.pane = add(new THREE.Mesh(buf(p, c), basic({})), 'glass'); }
    { const p = [], c = [], q0 = new THREE.Vector3(), q1 = new THREE.Vector3(), N = new THREE.Vector3(); for (const o of T.pools) { N.set(...o.n); if (Math.abs(N.y) > 0.5) { q0.set(1, 0, 0); q1.set(0, 0, -1); } else { q0.set(N.z, 0, -N.x); q1.set(0, 1, 0); }
        const at = (r, a) => [0, 1, 2].map((i) => o.p[i] + o.n[i] * 0.015 + (q0.getComponent(i) * Math.cos(a) + q1.getComponent(i) * Math.sin(a)) * r), R = [[0, 1], [0.25, 0.8], [0.5, 0.4], [0.75, 0.12], [1, 0]];
        for (let i = 0; i < 20; i++) for (let j = 0; j < 4; j++) { const a0 = i * Math.PI / 10, a1 = (i + 1) * Math.PI / 10, [r0, k0] = R[j], [r1, k1] = R[j + 1], V = [[at(r0 * o.r, a0), k0], [at(r1 * o.r, a0), k1], [at(r1 * o.r, a1), k1], [at(r0 * o.r, a0), k0], [at(r1 * o.r, a1), k1], [at(r0 * o.r, a1), k0]]; for (const [v, k] of V) { p.push(...v); c.push(k * o.k, 0.56 * k * o.k, 0.24 * k * o.k); } } }
      this.pool = add(new THREE.Mesh(buf(p, c), basic({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), 'pools'); }
    { const p = [], e = [], n = [], f = []; for (const s of T.shafts) for (let i = 0; i < 4; i++) { const a = s.q[i], b = s.q[(i + 1) % 4]; for (const [v, k] of [[a, 0], [b, 0], [b, 1], [a, 0], [b, 1], [a, 1]]) { p.push(...v); e.push(k); n.push(...s.n); f.push(s.y); } }
      const geo = buf(p); geo.setAttribute('aEnd', new THREE.Float32BufferAttribute(e, 1)); geo.setAttribute('aN', new THREE.Float32BufferAttribute(n, 3)); geo.setAttribute('aY', new THREE.Float32BufferAttribute(f, 1));
      this.sh = add(new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uDir: { value: new THREE.Vector3(0, 1, 0) }, uCol: { value: new THREE.Vector3() } },
        vertexShader: 'attribute float aEnd; attribute vec3 aN; attribute float aY; uniform vec3 uDir; varying float vK; varying vec3 vP; void main(){ float f = -dot(aN, uDir); float t = min(16.0, (position.y - aY) / max(uDir.y, 0.06)); vK = smoothstep(0.02, 0.35, f) * (1.0 - 0.8 * aEnd); vP = position - uDir * t * aEnd; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }',
        fragmentShader: 'uniform vec3 uCol; varying float vK; varying vec3 vP; void main(){ gl_FragColor = vec4(uCol * vK * smoothstep(1.5, 8.0, distance(vP, cameraPosition)), 1.0); }' })), 'shafts'); this.sh.frustumCulled = false; }
    for (const [i, l] of levels.entries()) for (const q of l.lamps) { Object.assign(q, { zone: '', glow: true, dark: 1, level: i }); q.color = [1, 0.58, 0.26]; GLOWS.push(q); }
  }
  /* `day`: the rooms' DAY; `level`: the storey you are on */
  set(day, level, room) {
    for (const m of this.high) m.castShadow = day.sun > 0.02;   /* beams and columns: by lamplight they would lay the joists’ stripes on the floor */
    if (level !== this.level) { this.level = level; for (const [i, l] of this.levels.entries()) if (l.own) l.own.castShadow = i === level;   /* and a storey’s chairs throw no shadow on the one below */
      for (const [i, l] of this.levels.entries()) { for (const q of l.lamps) q.zone = i === level ? this.id : ''; for (const f of l.fires || []) f.zone = i === level ? this.id : ''; } }
    const L = this.levels[level], k = day.k, lit = L.always ? 1 : 1 - (L.dim ?? 0.62) * k; for (const q of L.lamps) { q.color[0] = lit; q.color[1] = 0.58 * lit; q.color[2] = 0.26 * lit; }
    this.pane.material.color.setRGB(day.col.x * 1.5, day.col.y * 1.5, day.col.z * 1.5); const o = 0.2 * (1 - 0.85 * k); this.pool.material.color.setRGB(o, o, o);
    const u = this.sh.material.uniforms; u.uDir.value.copy(day.dir); const s = 0.035 * day.sun * (L.shaft || 1), low = 1 - Math.min(1, Math.max(0, day.dir.y / 0.5)); u.uCol.value.set(s, s * (0.9 - 0.3 * low), s * (0.72 - 0.4 * low)); this.sh.visible = day.sun > 0.02;
    if (room && L.fill !== undefined) room.fill *= L.fill;
    if (room && L.amb) room.light.ambI *= 1 + (L.amb - 1) * k;   /* a storey the day reaches only by its windows */
  }
}
