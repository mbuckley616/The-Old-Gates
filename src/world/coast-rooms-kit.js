/* global THREE */
/* The Gilded Coast, piece 20 (Session 3734): what the capital's rooms are built and furnished with. `Port` is the rooms' own
   kit and its joinery (ironhaven-rooms-kit.js, -joinery.js) in a warm port's stuff: driftwood and paint for dark oak, limewash
   and tile for stone, and what lies about in such a town. Nothing here is a room, and nothing here knows of one.

     const K = new Port(zone, h, seed, 'sun');     `h` a house of coast-rooms-houses.js. Everything is drawn in the HOUSE'S metres:
                                                   x along its front, z out of its door, the ground floor at 0
     K.shell({ … });                               its four walls, storey by storey, with the windows the street has
     K.storey(y, [[x0, x1, z0, z1], …]);           a floor of boards over a limewashed ceiling, in as many pieces as its holes ask
     K.lamp(x, y, z, p);                           light that falls on things from here: a lantern's, a candle's
     const out = K.close(g, 'coast-inn', { … });   its meshes, its glass, its dust; answers what a room's `build` returns, and `tick`

   THE LIGHT is laid on every corner once (`light`, ironhaven-rooms-light.js) from the lamps and the windows, and the sun
   comes in at the windows as their shutters let it (coast-rooms-light.js) */
import { G } from '../game/ctx.js';
import { Joiner, W, SURF, roll } from './ironhaven-rooms-joinery.js';
import { faces } from './ironhaven-lowtown-draw.js';
import { RoomMesher, lightLater, hour, Motes, DAY, isle } from './ironhaven-rooms-light.js';
import { portSurface, setLeaves, outlook, PITCH } from './coast-rooms-light.js';
import { GLOWS } from './cavedark.js';
import { openings, spot } from './coast-rooms-houses.js';
export { SURF, W, roll, DAY };

/* the port's own colours; and what each oak of the northern rooms is here, by how well off the house is */
export const C = { lime: 0xd9ccb0, lime2: 0xcbbb9b, blush: 0xd3a98a, sea: 0x4d7180, sea2: 0x3b5a69, sage: 0x74866f, terra: [0x96644c, 0x8a5b46, 0xa06f55, 0x80533f], tile: 0xd6cfbd, tileblue: 0x3f5b78, lemon: 0xe0b52c, net: 0x8b7a58, sail: 0xd8ccb0, tar: 0x2a2420, stone: 0xb8a684, stone2: 0xa08e70, wet: 0x5c574b, rope: 0xa88f60, clay: 0xa06a4a, glass: 0x5f8d83, fish: 0x8fa0a6, salt: 0xe8e4da };
const WOODS = {
  sun: { oak: 0x786650, oak2: 0x62533f, oak3: 0x8b7960, board: 0x958267, board2: 0x877459, board3: 0xa28f73, dark: 0x3c3022, leather: 0x6b442a },
  tar: { oak: 0x5a4833, oak2: 0x463725, oak3: 0x6f5a40, board: 0x7b6547, board2: 0x6b573c, board3: 0x8a7250, dark: 0x231b13, leather: 0x4f3322 },
};

export class Port extends Joiner {
  constructor(zone, h, seed, wood = 'sun') {
    super(zone, seed); this.h = h; this.seed = seed; this.swap = new Map(Object.entries(WOODS[wood]).map(([k, v]) => [W[k], v]));
    this.L = { lamps: [], panes: [], occ: [], base: [0.03, 0.055] }; this.leaves = []; this.outs = []; this.ticks = [];
    this.M = this.mesher(seed); this.S = this.mesher(seed + 40); this.V = this.mesher(seed + 80); this.take(this.M); this.home();
  }
  mesher(seed) { const M = new RoomMesher(seed, 0), ink = M.ink.bind(M), swap = this.swap; M.ink = (hex, s, j) => ink(swap.has(hex) ? swap.get(hex) : hex, s, j);
    /* a board's grain runs along it: the kit's surface has it upright on a wall and along x on a floor, and 4.2 (coast-rooms-light.js) is the other way */
    const quad = M.quad.bind(M), l2 = (p, q) => [Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), Math.abs(p[2] - q[2])]; M.quad = (a, b, c, d, ...k) => { if (M.surf !== SURF.wood) return quad(a, b, c, d, ...k); const u = l2(a, b), v = l2(b, c), w = Math.hypot(...u) > Math.hypot(...v) ? u : v, e = M.m.elements, x = Math.abs(e[0]) * w[0] + Math.abs(e[8]) * w[2], z = Math.abs(e[2]) * w[0] + Math.abs(e[10]) * w[2], up = u[1] + v[1] < 0.6 * Math.max(u[0] + u[2], v[0] + v[2], 0.001) && Math.max(u[1], v[1]) < 0.5 * Math.min(Math.hypot(...u), Math.hypot(...v)); M.surf = (up ? z > x : w[1] < Math.max(x, z)) ? 4.2 : 4; quad(a, b, c, d, ...k); M.surf = SURF.wood; return M; };
    return M; }
  take(M) { const F = faces(M); this.M = M; this.Q = F.Q; this.T = F.T; this.whole(); if (this.o) this.at(...this.o); return this; }
  home() { return this.at(0, 0, 0, this.h.yaw); }
  /* what `fn` draws goes into the shell (which throws the sun's shadow) or into what throws none, in the frame it is called in */
  into(M, fn) { const was = this.M; this.take(M); fn(this); return this.take(was); }
  shellOf(fn) { return this.into(this.S, fn); }
  thin(fn) { return this.into(this.V, fn); }
  /* a box that stands in the light's way */
  dark(x0, x1, y0, y1, z0, z1) { const a = this.w(x0, z0), b = this.w(x1, z1), o = this.o[1]; this.L.occ.push([Math.min(a[0], b[0]), o + y0, Math.min(a[1], b[1]), Math.max(a[0], b[0]), o + y1, Math.max(a[1], b[1])]); return this; }
  lamp(x, y, z, p = 1, reach = 7, glow = true) { const q = this.w(x, z), l = { x: q[0], y: this.o[1] + y, z: q[1], p, reach }; this.L.lamps.push(l); if (glow) this.glows.push({ x: l.x, y: l.y, z: l.z, reach: 7, color: [1.0, 0.62, 0.3] }); return this; }

  /* ---- walls. In a wall's own frame `fn(K, side)` has u to the right along it from its middle, y up, and the room at +z */
  face(side, hx, hz, fn) { this.side = side; return side === 'F_' ? this.sub(0, 0, hz, Math.PI, fn) : side === 'B' ? this.sub(0, 0, -hz, 0, fn) : side === 'R' ? this.sub(hx, 0, 0, -Math.PI / 2, fn) : this.sub(-hx, 0, 0, Math.PI / 2, fn); }
  /* `ink(side, k)` a storey's wall: [colour, surface]; `mode(side, o, i)`: how that window's shutters stand ('half', 'shut', 'open', 'low', 'bars', 'none');
     `out(side, o)`: { out, low, wet, roofs } what lies outside it (coast-rooms-light.js, `outlook`); `skip(side, o)`: walled up inside; `more(side)`: ways through to a room beside
     this one, [{ u, w, sill, head, k, way: true, door: true }], which are walked through (Session 4057) */
  shell({ hx, hz, th = 0.3, top = this.h.E, y0 = 0, ink, mode = () => 'half', out = () => ({}), skip = () => false, sills = true, front0 = null, more = () => [] }) {
    this.hx = hx; this.hz = hz; const { h } = this, ys = [...h.sy, top]; this.openings = [];
    for (const side of ['F_', 'B', 'L', 'R']) {
      const half = side === 'F_' || side === 'B' ? hx : hz, wins = [...openings(h, side).filter((o) => !skip(side, o)), ...more(side)].map((o) => ({ ...o, u: Math.max(-half + o.w / 2 + 0.08, Math.min(half - o.w / 2 - 0.08, o.u)) }));
      /* over an arcade the ground floor's front stands back, at `front0`: that wall is laid by itself */
      for (const [k0, k1, at] of side === 'F_' && front0 !== null ? [[0, 1, front0], [1, ys.length - 1, hz]] : [[0, ys.length - 1, hz]]) this.face(side, hx, at, () => {
        const mine = wins.filter((o) => o.k >= k0 && o.k < k1), lo = k0 ? ys[k0] : y0, hi = ys[k1];
        this.shellOf(() => { for (let k = k0; k < k1; k++) { this.M.ink(...ink(side, k), 0); const a = k ? ys[k] : y0, b = ys[k + 1] - (k1 < ys.length - 1 && !k0 ? 0.1 : 0); this.wall(-half - (half === hx ? th : 0), half + (half === hx ? th : 0), a, b, 0, 1, wins.filter((o) => o.k === k).map((o) => [o.u - o.w / 2, o.u + o.w / 2, o.sill, o.arch ? o.head + o.w / 2 : o.head, o.door || o.hatch]), th, 0.9); } });
        /* solid: the piers, and over and under each window */
        const cuts = [-half - th, half + th]; for (const o of mine) cuts.push(o.u - o.w / 2, o.u + o.w / 2); cuts.sort((a, b) => a - b);
        for (let i = 0; i + 1 < cuts.length; i++) { const m = (cuts[i] + cuts[i + 1]) / 2, up = k1 === ys.length - 1 ? top + 0.4 : hi; let y = lo - 0.3; for (const o of mine.filter((o) => o.way && Math.abs(m - o.u) < o.w / 2).sort((p, q) => p.sill - q.sill)) { this.solid(cuts[i], cuts[i + 1], y, o.sill - 0.06, -th - 0.4, 0); y = o.head; } this.solid(cuts[i], cuts[i + 1], y, up, -th - 0.4, 0); }
        mine.forEach((o, i) => { const q = { ...o, side, i, mode: o.door ? 'door' : mode(side, o, i) }; this.openings.push(q); if (o.door) return; if (o.arch) this.shellOf(() => { this.M.ink(...ink(side, o.k), 0); this.head(o.u, o.w / 2, o.head, o.head + o.w / 2, 0, 1, th); }); this.light1(q, th, out(side, q) || {}, sills); });
      });
    }
    return this;
  }
  /* one window: its glass and what lies behind it, its shutters, what the sun is cut by */
  light1(o, th, out, sills) {
    const { u, w, sill, mode } = o, head = o.head + (o.arch ? w / 2 : 0), l = u - w / 2, r = u + w / 2, a = this.w(0, 0), x = this.w(1, 0), n = this.w(0, 1), y0 = this.o[1], pl = { o: a, ax: [x[0] - a[0], x[1] - a[1]], nm: [n[0] - a[0], n[1] - a[1]] };
    const back = (d) => [a[0] - pl.nm[0] * d, a[1] - pl.nm[1] * d], leaf = (u0, u1, a0, a1, k, d = th - 0.04) => this.leaves.push({ o: back(d), ax: pl.ax, u0, u1, y0: y0 + a0, y1: y0 + a1, k, sun: this.sunny(pl.nm) });
    const open = { half: 0.55, shut: 0.24, low: 0.6, open: 0.95, bars: 0.85, none: 1 }[mode] ?? 1; this.outs.push({ ...pl, o: back(th + 0.06), x: u, y: y0 + sill, w: w + 0.3, h: head - sill + 0.2, ...out });
    this.L.panes.push({ ...pl, x: u, y: y0 + sill, w, h: head - sill, d: th, gain: open * 1.5, flat: true });
    if (o.hatch) return this.hatch(o, th);
    if (o.shop || o.tall || mode === 'glass') {   /* a tall window: panes in thin bars, its leaves folded away or drawn to by `mode` */
      const n = Math.max(2, Math.round(w / 0.7)), z = -th + 0.06, m = Math.max(2, Math.round((head - sill) / 0.62)); this.thin(() => { this.ink(this.sash || this.paint || C.sea, SURF.wood, 0.03); for (let i = 0; i <= n; i++) { const x = l + 0.02 + (w - 0.04) * i / n, e = i && i < n ? 0.016 : 0.03; this.b(x - e, x + e, sill, head, z - 0.02, z + 0.02, 1); } for (let i = 0; i <= m; i++) { const y = sill + 0.02 + (head - sill - 0.04) * i / m; this.b(l, r, y - 0.014, y + 0.014, z - 0.016, z + 0.016, 1); } }); if (mode === 'glass') leaf(l, r, sill, head, 1);
    }
    this.thin(() => {
      const z = -th + 0.03, mid = u, half = w / 2 - 0.02;
      if (mode === 'half') { this.louvre(l + 0.02, mid - 0.005, sill, head, z); leaf(l, mid, sill, head, 0); this.ajar(r, sill, head, half, th, -1); }
      if (mode === 'shut') { this.louvre(l + 0.02, mid - 0.005, sill, head, z); this.louvre(mid + 0.005, r - 0.02, sill, head, z); leaf(l, mid, sill, head, 0); leaf(mid, r, sill, head, 0); }
      if (mode === 'low') { const m = sill + (head - sill) * 0.52; this.louvre(l + 0.02, mid - 0.005, sill, m, z); this.louvre(mid + 0.005, r - 0.02, sill, m, z); leaf(l, mid, sill, m, 0); leaf(mid, r, sill, m, 0); }
      if (mode === 'open') { this.ajar(l, sill, head, half, th, 1); this.ajar(r, sill, head, half, th, -1); }
      if (mode === 'bars') { this.ink(this.paint || C.sea, SURF.wood, 0.05); for (const e of [l + 0.025, mid, r - 0.025]) this.b(e - 0.025, e + 0.025, sill, head, z - 0.02, z + 0.02, 1); for (let i = 0; i <= 3; i++) { const y = sill + (head - sill) * i / 3; this.b(l, r, Math.max(sill, y - 0.022), Math.min(head, y + 0.022), z - 0.018, z + 0.018, 1); } leaf(l, r, sill, head, 1); }
    });
    if (sills) { this.M.ink(C.stone, SURF.plain, 0.05); this.b(l - 0.08, r + 0.08, sill - 0.05, sill + 0.012, -th + 0.08, 0.07, 0.9); }
    return this;
  }
  sunny(nm) { return nm[1] < 0 ? 2 : Math.abs(nm[0]) > 0.5 ? 1 : 0; }   /* a wall the sun can come in at: the south's most, the north's never */
  /* a louvred leaf in the wall's plane: a frame, and slats that lean out and down with light between them */
  louvre(x0, x1, y0, y1, z) {
    this.ink(this.paint || C.sea, SURF.wood, 0.05); for (const [a, b] of [[x0, x0 + 0.045], [x1 - 0.045, x1]]) this.b(a, b, y0, y1, z - 0.018, z + 0.018, 1); for (const y of [y0, (y0 + y1) / 2 - 0.03, y1 - 0.06]) this.b(x0, x1, y, y + 0.06, z - 0.018, z + 0.018, 1);
    this.ink(this.paint || C.sea, SURF.wood, 0.12); for (let y = y0 + PITCH * 0.5; y < y1 - 0.03; y += PITCH) this.Q([x0 + 0.04, y + 0.024, z + 0.022], [x1 - 0.04, y + 0.024, z + 0.022], [x1 - 0.04, y - 0.022, z - 0.022], [x0 + 0.04, y - 0.022, z - 0.022], [0, 0.6, 0.6]); return this;
  }
  /* a leaf folded back against the reveal at `x`, its edge to the room; `s` which way the opening lies from it */
  ajar(x, y0, y1, w, th, s) { this.ink(this.paint || C.sea, SURF.wood, 0.08); const a = x + s * 0.025; this.beam([a, y0 + 0.02, -th + 0.04], [a, y0 + 0.02, -th - w * 0.5], 0.035, 0.05); this.Q([a, y0, -th + 0.05], [a, y0, -th - w * 0.55], [a, y1, -th - w * 0.55], [a, y1, -th + 0.05], [s, 0, 0]); return this; }
  /* a warehouse's hatch over the street: two plank doors standing open, a bar across to lean on, the beam's rope before it */
  hatch(o, th) { const l = o.u - o.w / 2, r = o.u + o.w / 2; this.ink(W.oak, SURF.wood, 0.06); for (const y of [0.55, 1.05]) this.beam([l, o.sill + y, -th * 0.6], [r, o.sill + y, -th * 0.6], 0.06, 0.09); this.solid(l, r, o.sill, o.sill + 1.12, -th - 0.3, -th * 0.4);
    this.solid(l, r, o.sill + 1.1, o.head, -th - 0.5, -th - 0.25); this.ink(this.paint || C.sea, SURF.wood, 0.1); for (const [x, s] of [[l, 1], [r, -1]]) this.b(x, x + s * 0.05, o.sill + 0.02, o.head - 0.02, -th - 0.55, -th + 0.02, 1); this.M.ink(C.rope, SURF.thatch, 0.06); this.beam([o.u, o.sill - 0.3, -th - 0.45], [o.u, o.head + 0.6, -th - 0.45], 0.035, 0.035); return this; }

  /* ---- floors. `rects` [x0, x1, z0, z1]; the last storey's ceiling is `ceil` alone */
  storey(y, rects, { along = 'x', wide = 0.24, joist = 'z', under = 0.3, paint = C.lime, beams = W.oak3, gap = 0.62, floor = true, ceil = true, inks } = {}) {
    for (const [x0, x1, z0, z1] of rects) {
      if (floor) { this.boards(x0, x1, z0, z1, y, wide, along, inks); this.deck(x0, x1, z0, z1, y, under); this.dark(x0, x1, y - 0.12, y - 0.04, z0, z1); }
      if (ceil) this.ceiling(x0, x1, z0, z1, y - 0.13, { joist, paint, beams, gap, lid: !floor });
      this.ink(W.oak, SURF.wood, 0.05); if (floor) for (const [a, b, c, d] of [[x0, x1, z0, z0], [x0, x1, z1, z1], [x0, x0, z0, z1], [x1, x1, z0, z1]]) { const inn = (p, q) => Math.abs(p) < q - 0.05; if (a === b ? inn(a, this.hx) : inn(c, this.hz)) this.b(a - 0.025, b + 0.025, y - under, y - 0.004, c - 0.025, d + 0.025, 1); }
    }
    return this;
  }
  /* a lantern hangs from the ceiling over it, and its hook does not come up through the floor above */
  /* (`free`: the caller has measured the chain to what is over it: a roof pitched above the eaves, a beam) */
  lantern(x, y, z, drop = 0.6, s = 1, free = false) { if (free) return super.lantern(x, y, z, drop, s); const at = this.o[1] + y + 0.44 * s, over = [...this.h.sy, this.h.E].map((v) => v - 0.13).find((v) => v > at); return super.lantern(x, y, z, over != null && (at + drop > over || at + drop > over - 0.5) ? over - at : drop, s); }
  ceiling(x0, x1, z0, z1, y, { joist = 'z', paint = C.lime, beams = W.oak3, gap = 0.62, lid = true } = {}) {   /* `lid`: nothing is over it, so a sheet nobody sees keeps the sun off the joists' tops */
    this.shellOf(() => { this.M.ink(paint, SURF.plaster, 0); this.sheet([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [0, -1, 0], 0.7); if (lid) { const e = (v, h) => (Math.abs(v) > h - 0.05 ? Math.sign(v) * 0.25 : 0), a = x0 + e(x0, this.hx), b = x1 + e(x1, this.hx), c = z0 + e(z0, this.hz), d = z1 + e(z1, this.hz); this.sheet([a, y + 0.32, c], [b - a, 0, 0], [0, 0, d - c], [0, -1, 0], 2); } }); const X = joist === 'x', a = X ? z0 : x0, b = X ? z1 : x1, n = Math.max(1, Math.round((b - a) / gap));
    for (let i = 0; i < n; i++) { const q = a + (b - a) * (i + 0.5) / n; this.ink(beams, SURF.wood, 0.08); if (X) this.beam([x0, y - 0.075, q], [x1, y - 0.075, q], 0.1, 0.15); else this.beam([q, y - 0.075, z0], [q, y - 0.075, z1], 0.1, 0.15); } return this;
  }
  /* square clay tiles, each its own shade, on a floor at y */
  pavers(x0, x1, z0, z1, y = 0.004, size = 0.34, inks = C.terra, surf = SURF.plain) {
    const { M } = this, nx = Math.max(1, Math.round((x1 - x0) / size)), nz = Math.max(1, Math.round((z1 - z0) / size)), a = (x1 - x0) / nx, b = (z1 - z0) / nz, e = 0.008; M.ink(0x6b5a48, SURF.plain, 0); this.sheet([x0, y - 0.006, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [0, 1, 0], 1.2);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { M.ink(inks[(roll(i, j, this.seed) * inks.length) | 0], surf, 0); M.col.multiplyScalar(0.84 + 0.3 * roll(j, i, 5)); const x = x0 + i * a, z = z0 + j * b; this.Q([x + e, y, z + e], [x + a - e, y, z + e], [x + a - e, y, z + b - e], [x + e, y, z + b - e], [0, 1, 0]); } return this;
  }
  /* glazed tiles on a wall (in its frame), white and blue by turns, with a blue rail over them */
  tiles(u0, u1, y0, y1, z = 0.012, size = 0.19, a = C.tile, b = C.tileblue, skip = []) {
    const { M } = this, n = Math.max(1, Math.round((u1 - u0) / size)), m = Math.max(1, Math.round((y1 - y0) / size)), w = (u1 - u0) / n, h = (y1 - y0) / m, e = 0.004;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = u0 + i * w, y = y0 + j * h, c = x + w / 2, d = y + h / 2; if (skip.some((s) => c > s[0] && c < s[1] && d > s[2] && d < s[3])) continue; M.ink(a, SURF.plain, 0.07); this.Q([x + e, y + e, z], [x + w - e, y + e, z], [x + w - e, y + h - e, z], [x + e, y + h - e, z], [0, 0, 1]); M.ink(b, SURF.plain, 0.15); const r = w * 0.36, f = z + 0.0015;
      if ((i + j) % 2) this.Q([c - r, d, f], [c, d - r, f], [c + r, d, f], [c, d + r, f], [0, 0, 1]); else for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) this.T([c + p * w * 0.47, d + q * h * 0.47, f], [c + p * w * 0.47, d + q * h * 0.1, f], [c + p * w * 0.1, d + q * h * 0.47, f], [0, 0, 1]); }
    M.ink(b, SURF.plain, 0.04); let p = u0; for (const q of [...skip].filter((q) => q[2] < y1 && q[3] > y1).sort((q, r) => q[0] - r[0]).concat([[u1, u1]])) { if (q[0] > p + 0.01) this.b(p, Math.min(q[0], u1), y1, y1 + 0.04, 0, z + 0.012, 1); p = Math.max(p, q[1]); } return this;
  }
  /* the inside of the street door: its two leaves shut behind you, painted */
  leafDoor(o, { ink = this.paint || C.sea, arch = false } = {}) { this.sub(o.u, 0, 0, 0, () => { const hw = o.w / 2; this.door(0, 0, -0.16, hw - 0.02, o.head - 0.02, { leaves: o.w > 1.3 ? 2 : 1, ink, frame: W.oak }); }); return this; }

  /* ---- what lies about in a port */
  ball(x, y, z, r, ink, surf = SURF.plain, n = 8) { const { M } = this; M.ink(ink, surf, 0.06).drum(x, y - r, z, r * 0.45, r * 0.95, r * 0.6, n, false, 0.8).drum(x, y - r * 0.4, z, r * 0.95, r * 0.95, r * 0.7, n, false).drum(x, y + r * 0.3, z, r * 0.95, r * 0.3, r * 0.65, n, true, 1); return this; }
  lemon(x, y, z, s = 1) { return this.ball(x, y + 0.035 * s, z, 0.036 * s, C.lemon, SURF.plain, 6); }
  lemons(x, y, z, r = 0.16, n = 8) { const { M } = this; M.ink(C.sea, SURF.plain, 0.04).drum(x, y, z, r * 0.5, r, r * 0.5, 11, false).drum(x, y, z, r * 0.46, r * 0.95, r * 0.45, 11, true); for (let i = 0; i < n; i++) { const a = i * 2.4, q = r * 0.62 * Math.sqrt((i + 0.4) / n); this.lemon(x + Math.cos(a) * q, y + r * 0.34 + (n - i) * 0.007, z + Math.sin(a) * q, 1.1); } return this; }
  /* a bunch hung head down from a joist: thyme, bay, garlic, red peppers */
  bunch(x, y, z, kind = 0, s = 1) { const { M } = this, k = [[0x66743f, 0.09], [0x4e6b45, 0.08], [0xd8cdb4, 0.05], [0xa02c1c, 0.045], [0x8d7fa0, 0.08]][kind % 5]; M.ink(C.rope, SURF.plain, 0).box(x, y + 0.1, z, 0.004, 0.1, 0.004); if (kind % 5 > 1 && kind % 5 < 4) { for (let i = 0; i < 9; i++) { const a = i * 2.2, q = 0.05 * s; this.ball(x + Math.cos(a) * q, y - i * 0.035 * s, z + Math.sin(a) * q, k[1] * 0.75 * s, k[0], SURF.plain, 5); } return this; }
    M.ink(k[0], SURF.thatch, 0.14).drum(x, y - 0.3 * s, z, k[1] * 1.35 * s, 0.022 * s, 0.32 * s, 7, false).drum(x, y - 0.42 * s, z, k[1] * 0.4 * s, k[1] * 1.4 * s, 0.13 * s, 7, false); return this; }
  /* a net between two points, falling `drop`, its foot sagging out by `sag`; corks along its head */
  net(a, b, drop, { sag = 0.12, n = 14, m = 9, ink = C.net, corks = true, swag = 0.12, lean = 0 } = {}) {
    const { M } = this, l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / l, nz = (b[0] - a[0]) / l, P = (i, j) => { const t = i / n, v = j / m, s = Math.sin(t * Math.PI), o = sag * Math.sin(v * Math.PI) * (0.6 + 0.4 * Math.sin(t * 9 + v * 4)) + lean * v; return [a[0] + (b[0] - a[0]) * t + nx * o, a[1] + (b[1] - a[1]) * t - swag * s - drop * v * (1 - 0.18 * s), a[2] + (b[2] - a[2]) * t + nz * o]; };
    this.thin(() => { this.M.ink(ink, SURF.plain, 0.12); const w = 0.0035; const S = (p, q) => { this.Q([p[0], p[1] - w, p[2]], [q[0], q[1] - w, q[2]], [q[0], q[1] + w, q[2]], [p[0], p[1] + w, p[2]], [nx, 0, nz]); this.Q([p[0] - (b[0] - a[0]) / l * w, p[1], p[2] - (b[2] - a[2]) / l * w], [p[0] + (b[0] - a[0]) / l * w, p[1], p[2] + (b[2] - a[2]) / l * w], [q[0] + (b[0] - a[0]) / l * w, q[1], q[2] + (b[2] - a[2]) / l * w], [q[0] - (b[0] - a[0]) / l * w, q[1], q[2] - (b[2] - a[2]) / l * w], [nx, 0, nz]); };
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const c = P(i + 0.5, j + 0.5); for (const q of [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]]) S(P(...q), c); } });
    M.ink(C.rope, SURF.thatch, 0.08); for (let i = 0; i < n; i++) this.beam(P(i, 0), P(i + 1, 0), 0.02, 0.02); if (corks) for (let i = 1; i < n; i += 2) { const p = P(i, 0); this.ball(p[0], p[1], p[2], 0.045, 0xb78a50, SURF.plain, 6); } return this;
  }
  /* a glass float in its own net */
  float(x, y, z, r = 0.1, ink = C.glass) { this.ball(x, y, z, r, ink, SURF.plain, 10); this.M.ink(C.rope, SURF.plain, 0.05); for (let i = 0; i < 3; i++) { const a = i * 1.05; for (let k = 0; k < 8; k++) { const t = k / 8 * 6.283, u = (k + 1) / 8 * 6.283, q = r * 1.03; this.beam([x + Math.cos(a) * Math.cos(t) * q, y + Math.sin(t) * q, z + Math.sin(a) * Math.cos(t) * q], [x + Math.cos(a) * Math.cos(u) * q, y + Math.sin(u) * q, z + Math.sin(a) * Math.cos(u) * q], 0.008, 0.008); } } return this; }
  /* a cane cage hung from `drop` over it, and the finch in it */
  cage(x, y, z, drop = 0.4, bird = 0xc9a227) { const { M } = this, r = 0.17, h = 0.3, n = 14; M.ink(W.board3, SURF.wood, 0.05).drum(x, y, z, r * 1.06, r * 1.06, 0.025, n, true, 0.8, true); M.ink(0xb89a63, SURF.wood, 0.05); for (let i = 0; i < n; i++) { const a = i / n * 6.283, c = Math.cos(a), s = Math.sin(a); let p = [x + c * r, y + 0.02, z + s * r]; for (const [q, u] of [[1, h], [0.86, h + 0.09], [0.5, h + 0.16], [0.06, h + 0.19]]) { const e = [x + c * r * q, y + u, z + s * r * q]; this.beam(p, e, 0.007, 0.007); p = e; } } M.drum(x, y + h * 0.5, z, r * 1.01, r * 1.01, 0.012, n, false).drum(x, y + h, z, r * 1.01, r * 1.01, 0.012, n, false); this.beam([x - r, y + 0.13, z], [x + r, y + 0.13, z], 0.01, 0.01); M.ink(W.iron, SURF.plain, 0).box(x, y + h + 0.19 + drop / 2, z, 0.004, drop / 2, 0.004);
    this.sub(x, y + 0.13, z, 0.6, () => { this.ball(0, 0.045, 0, 0.032, bird, SURF.cloth, 7).ball(0.026, 0.085, 0, 0.021, bird, SURF.cloth, 7); this.M.ink(0x5a4020, SURF.plain, 0).box(0.052, 0.084, 0, 0.01, 0.005, 0.005); this.M.ink(0x7a5a1a, SURF.cloth, 0.05).box(-0.055, 0.03, 0, 0.034, 0.006, 0.012); }); return this; }
  /* a chart pinned to a wall (its frame): the three islands and the sea, with its fold lines */
  chart(x, y, z, hx, hy, { frame = true, lon = 0, lat = 3, span = 58 } = {}) { const { M } = this, n = Math.max(10, Math.round(hx * 34)), m = Math.max(8, Math.round(hy * 34)), pale = new THREE.Color(0xd8c79c); if (frame) { this.ink(W.oak, SURF.wood, 0.05); for (const e of [-1, 1]) { this.b(x - hx - 0.04, x + hx + 0.04, y + e * (hy + 0.02) - 0.02, y + e * (hy + 0.02) + 0.02, 0, z + 0.015); this.b(x + e * (hx + 0.02) - 0.02, x + e * (hx + 0.02) + 0.02, y - hy, y + hy, 0, z + 0.015); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u = (i + 0.5) / n * 2 - 1, v = (j + 0.5) / m * 2 - 1, land = isle(lon + u * span / 2, lat + v * span / 2 * hy / hx); M.ink(land, SURF.plain, 0.03); M.col.lerp(pale, 0.42); if (i % 8 === 0 || j % 8 === 0) M.col.multiplyScalar(0.88); const a = x + (i / n * 2 - 1) * hx, b = x + ((i + 1) / n * 2 - 1) * hx, c = y + (j / m * 2 - 1) * hy, d = y + ((j + 1) / m * 2 - 1) * hy; this.Q([a, c, z], [b, c, z], [b, d, z], [a, d, z], [0, 0, 1]); } return this; }
  /* a jar with two handles, `h` high; `lean` to lay it against its neighbour */
  amphora(x, y, z, h = 0.9, ink = C.clay, solid = true) { const { M } = this, r = h * 0.21; M.ink(ink, SURF.plain, 0.07).drum(x, y, z, r * 0.22, r * 0.8, h * 0.3, 11, false, 0.75).drum(x, y + h * 0.3, z, r * 0.8, r, h * 0.2, 11, false).drum(x, y + h * 0.5, z, r, r * 0.85, h * 0.15, 11, false).drum(x, y + h * 0.65, z, r * 0.85, r * 0.3, h * 0.13, 11, false, 1).drum(x, y + h * 0.78, z, r * 0.3, r * 0.3, h * 0.17, 9, false).drum(x, y + h * 0.95, z, r * 0.42, r * 0.42, h * 0.05, 9, true); for (const e of [-1, 1]) this.bend([[x + e * r * 0.28, y + h * 0.92, z], [x + e * r * 0.85, y + h * 0.88, z], [x + e * r * 0.85, y + h * 0.7, z], [x + e * r * 0.7, y + h * 0.62, z]], 0.022, 0.03); return solid ? this.round(x, z, r, y, y + h) : this; }
  /* a crate of slats, stood on; `ink` its paint, `y` what it stands on */
  crate(x, z, hx, hz, h, { y = 0, yaw = 0, ink = W.board2, bands = true } = {}) { return this.sub(x, y, z, yaw, () => { const { M } = this, n = Math.max(2, Math.round(h / 0.22)); M.ink(W.dark, SURF.plain, 0); this.b(-hx + 0.02, hx - 0.02, 0.02, h - 0.02, -hz + 0.02, hz - 0.02, 0.8); for (let i = 0; i < n; i++) { const a = h * i / n + 0.008, b = h * (i + 1) / n - 0.008; this.ink(ink, SURF.wood, 0.16); this.b(-hx, hx, a, b, -hz, -hz + 0.025); this.b(-hx, hx, a, b, hz - 0.025, hz); this.b(-hx, -hx + 0.025, a, b, -hz + 0.025, hz - 0.025); this.b(hx - 0.025, hx, a, b, -hz + 0.025, hz - 0.025); }
    const m = Math.max(2, Math.round(hz * 2 / 0.2)); for (let i = 0; i < m; i++) { this.ink(ink, SURF.wood, 0.16); this.b(-hx, hx, h - 0.025, h, -hz + 2 * hz * i / m + 0.006, -hz + 2 * hz * (i + 1) / m - 0.006, 1); } if (bands) { this.ink(W.oak, SURF.wood, 0.06); for (const a of [-1, 1]) for (const b of [-1, 1]) this.b(a * hx - (a > 0 ? 0.06 : 0.014), a * hx + (a > 0 ? 0.014 : 0.06), 0, h + 0.004, b * hz - (b > 0 ? 0.06 : 0.014), b * hz + (b > 0 ? 0.014 : 0.06)); } this.top(-hx, hx, h, -hz, hz); this.dark(-hx, hx, 0, h, -hz, hz); }); }
  /* a bale sewn in sacking and roped */
  bale(x, z, hx, hz, h, { y = 0, yaw = 0, ink = 0xb8a47c } = {}) { return this.sub(x, y, z, yaw, () => { this.ink(ink, SURF.cloth, 0.1); const e = 0.06, P = (a, b, c) => [a * hx, b, c * hz], q = 0.93; for (const s of [-1, 1]) { this.Q([-hx, e, s * hz], [hx, e, s * hz], [hx, h - e, s * hz], [-hx, h - e, s * hz], [0, 0, s], 0.8, 0.8); this.Q([s * hx, e, -hz], [s * hx, e, hz], [s * hx, h - e, hz], [s * hx, h - e, -hz], [s, 0, 0], 0.8, 0.8); this.Q([-hx, h - e, s * hz], [hx, h - e, s * hz], P(q, h, s * q), P(-q, h, s * q), [0, 1, s]); this.Q([s * hx, h - e, -hz], [s * hx, h - e, hz], P(s * q, h, q), P(s * q, h, -q), [s, 1, 0]); } this.Q(P(-q, h, -q), P(q, h, -q), P(q, h, q), P(-q, h, q), [0, 1, 0]); this.M.ink(C.rope, SURF.thatch, 0.08); for (const a of [-0.5, 0.5]) for (const s of [-1, 1]) this.beam([a * hx, 0.02, s * (hz + 0.01)], [a * hx, h, s * (hz + 0.01)], 0.03, 0.03); for (const a of [-0.5, 0.5]) this.beam([a * hx, h + 0.005, -hz], [a * hx, h + 0.005, hz], 0.03, 0.03); this.beam([-hx, h * 0.5, hz + 0.012], [hx, h * 0.5, hz + 0.012], 0.03, 0.03); this.beam([-hx, h * 0.5, -hz - 0.012], [hx, h * 0.5, -hz - 0.012], 0.03, 0.03); this.top(-hx, hx, h, -hz, hz); this.dark(-hx, hx, 0, h, -hz, hz); }); }
  /* a great cask on its side in a cradle, its head to +z: climbed onto. `r` its belly, `hl` half its length */
  tun(x, z, r, hl, { yaw = 0, y = 0 } = {}) { return this.sub(x, y, z, yaw, () => { this.cask(0, r + 0.16, 0, r, hl); this.ink(W.oak2, SURF.wood, 0.06); for (const e of [-0.55, 0.55]) { this.b(-r * 0.9, r * 0.9, 0, 0.2, e * hl - 0.1, e * hl + 0.1); for (const s of [-1, 1]) this.beam([s * r * 0.62, 0.18, e * hl], [s * r * 0.86, 0.55 * r, e * hl], 0.16, 0.12); } this.solid(-r * 0.9, r * 0.9, 0, r * 1.75, -hl * 0.97, hl * 0.97); const top = r * 2 + 0.16; this.top(-r * 0.45, r * 0.45, top - 0.02, -hl * 0.92, hl * 0.92, r); this.top(-r * 0.78, r * 0.78, top - r * 0.32, -hl * 0.92, hl * 0.92, r); this.dark(-r * 0.8, r * 0.8, 0.3, top - 0.1, -hl * 0.9, hl * 0.9); }); }
  /* an oar or a spar from a to b */
  oar(a, b, blade = true) { const d = [0, 1, 2].map((k) => b[k] - a[k]), P = (t) => [0, 1, 2].map((k) => a[k] + d[k] * t); this.ink(W.board3, SURF.wood, 0.08); this.beam(a, P(blade ? 0.74 : 1), 0.05, 0.05); if (blade) { this.ink(C.sail, SURF.wood, 0.05); this.beam(P(0.72), b, 0.15, 0.025); } return this; }
  /* a pot for lobsters: a half hoop of withies on a slatted board, netted */
  pot(x, y, z, yaw = 0, s = 1) { return this.sub(x, y, z, yaw, () => { const l = 0.34 * s, r = 0.22 * s; this.ink(W.oak3, SURF.wood, 0.1); for (const e of [-0.8, 0, 0.8]) this.b(-l, l, 0, 0.03, e * r - 0.03, e * r + 0.03); for (const e of [-1, -0.33, 0.33, 1]) this.bend(Array.from({ length: 7 }, (_, i) => { const a = i / 6 * Math.PI; return [e * l * 0.96, 0.03 + Math.sin(a) * r * 1.25, Math.cos(a) * r]; }), 0.018, 0.018); this.M.ink(C.net, SURF.plain, 0.1); for (let i = 1; i < 6; i++) { const a = i / 6 * Math.PI; this.beam([-l, 0.03 + Math.sin(a) * r * 1.26, Math.cos(a) * r], [l, 0.03 + Math.sin(a) * r * 1.26, Math.cos(a) * r], 0.008, 0.008); } }); }
  /* a fish hung by its tail, or laid along x at `y` with `flat` */
  fishOf(x, y, z, s = 1, flat = false, ink = C.fish) { const { M } = this, P = flat ? (l, w, d) => [x + l * s, y + d * s, z + w * s] : (l, w, d) => [x + d * s, y - l * s, z + w * s], up = flat ? [0, 1, 0] : [1, 0, 0], dn = flat ? [0, -1, 0] : [-1, 0, 0], B = [[0, 0.012], [0.07, 0.03], [0.2, 0.062], [0.34, 0.055], [0.44, 0.02]]; M.ink(ink, SURF.plain, 0.12); for (let i = 0; i < 4; i++) { const [a, p] = B[i], [b, q] = B[i + 1]; for (const [n, d] of [[up, 1], [dn, -1]]) for (const e of [-1, 1]) this.Q(P(a, 0, d * p * 0.4), P(b, 0, d * q * 0.4), P(b, e * q, 0), P(a, e * p, 0), n); } for (const [n] of [[up], [dn]]) this.T(P(0.02, 0, 0), P(-0.08, 0.06, 0), P(-0.08, -0.06, 0), n); return this; }
  /* a small ship hung from the ceiling on two threads, as sailors give one: `s` its length */
  ship(x, y, z, yaw, s = 0.8, drop = 0.4) { return this.sub(x, y, z, yaw, () => { const { M } = this, n = 10, H = (i, v) => { const t = i / n * 2 - 1, w = 0.13 * s * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t), 2.6))) * (0.25 + 0.75 * Math.sqrt(v)), y0 = 0.1 * s * t * t; return [t * s / 2, (v - 1) * 0.17 * s + y0 * v + 0.0, w]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) for (const e of [-1, 1]) { M.ink(j === 2 ? C.sea2 : 0x7a4a2a, SURF.wood, 0.08); const F = (a, b) => { const p = H(a, b / 3); return [p[0], p[1], p[2] * e]; }; this.Q(F(i, j), F(i + 1, j), F(i + 1, j + 1), F(i, j + 1), [0, -0.2, e]); } M.ink(W.board3, SURF.wood, 0.05); for (let i = 0; i < n; i++) { const a = H(i, 0.86), b = H(i + 1, 0.86); this.Q([a[0], a[1], -a[2]], [b[0], b[1], -b[2]], b, a, [0, 1, 0]); }
    for (const [m, h] of [[-0.22, 0.5], [0.08, 0.6], [0.32, 0.42]]) { this.ink(W.oak3, SURF.wood, 0.04); this.beam([m * s, -0.02 * s, 0], [m * s, h * s, 0], 0.014 * s + 0.004, 0.014 * s + 0.004); for (const [q, w] of [[0.36, 0.2], [0.7, 0.15]]) { const yy = h * s * q, t = h * s * (q + 0.26); this.beam([m * s, t, -w * s], [m * s, t, w * s], 0.008, 0.008); M.ink(C.sail, SURF.cloth, 0.04); for (const d of [1, -1]) this.Q([m * s + 0.035 * s, yy, -w * s], [m * s + 0.035 * s, yy, w * s], [m * s, t, w * s * 0.9], [m * s, t, -w * s * 0.9], [d, 0, 0]); } }
    M.ink(C.rope, SURF.plain, 0); for (const e of [-0.4, 0.4]) M.box(e * s, 0.03 + (drop + 0.03) / 2, 0, 0.003, (drop + 0.03) / 2, 0.003); }); }
  /* a hammock between two hooks, its cloth and the clews at its ends; one may lie on nothing here */
  hammock(a, b, sag = 0.55, ink = C.sail, w = 0.36) { const { M } = this, n = 12, l = Math.hypot(b[0] - a[0], b[2] - a[2]), nx = -(b[2] - a[2]) / l, nz = (b[0] - a[0]) / l, P = (i, e) => { const t = 0.14 + 0.72 * i / n, c = 1 - Math.pow(2 * t - 1, 2), q = w * Math.pow(Math.sin(Math.PI * i / n) * 0.9 + 0.1, 0.5) * e; return [a[0] + (b[0] - a[0]) * t + nx * q, a[1] + (b[1] - a[1]) * t - sag * c + Math.abs(e) * 0.16 * Math.sin(Math.PI * i / n), a[2] + (b[2] - a[2]) * t + nz * q]; };
    for (let i = 0; i < n; i++) { M.ink(ink, SURF.cloth, 0.05); if (i % 4 === 1) M.col.multiplyScalar(0.8); for (const [e, f] of [[-1, -0.45], [-0.45, 0.45], [0.45, 1]]) for (const d of [1, -1]) this.Q(P(i, e), P(i + 1, e), P(i + 1, f), P(i, f), [0, d, 0]); } M.ink(C.rope, SURF.plain, 0.05); for (const [p, i] of [[a, 0], [b, n]]) for (const e of [-1, -0.5, 0, 0.5, 1]) this.beam(p, P(i, e), 0.008, 0.008); return this; }
  /* a pulley block, its rope through it */
  block(x, y, z, s = 1) { const { M } = this; this.ink(W.oak2, SURF.wood, 0.06); this.b(x - 0.045 * s, x + 0.045 * s, y - 0.1 * s, y + 0.1 * s, z - 0.075 * s, z + 0.075 * s, 0.9); M.ink(W.iron2, SURF.plain, 0.02).box(x, y, z, 0.05 * s, 0.02 * s, 0.02 * s).box(x, y + 0.12 * s, z, 0.012 * s, 0.03 * s, 0.03 * s); return this; }
  /* a coil heaped as it is laid down: `n` turns high */
  fake(x, y, z, r, n = 4, ink = C.rope, th = 0.06) { const { M } = this, seg = 16; for (let k = 0; k < n; k++) { M.ink(ink, SURF.thatch, 0.12); const q = r - (k % 2) * th * 0.35, yy = y + th * (k * 0.86 + 0.5); for (let i = 0; i < seg; i++) { const a = i / seg * 6.2832, b = (i + 1) / seg * 6.2832; this.beam([x + Math.cos(a) * q, yy, z + Math.sin(a) * q], [x + Math.cos(b) * q, yy, z + Math.sin(b) * q], th, th * 0.95); } } return this; }
  /* a line of washing, or of flags: cloths by their inks */
  wash(a, b, inks, h = 0.7) { this.M.ink(C.rope, SURF.plain, 0); this.beam(a, b, 0.012, 0.012); const n = inks.length, P = (t) => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t); inks.forEach((c, i) => { if (c === null) return; this.hung(P((i + 0.08) / n), P((i + 0.92) / n), h * (0.75 + 0.4 * roll(i, 3, this.seed)), c, 3); }); return this; }

  /* a flight's hole in the floor over it is the caller's; the stair itself is painted on its risers with tiles */
  /* a stair is a floor like any other here, not a `high` one: those hold a foot only from a hand under them, and up a steep
     stair at a run the foot is further behind than that. So `groundAt(x, z, 1e9)` answers with the stair for what is under it */
  flight(x0, x1, z0, z1, y0, y1, n, o) { const Z = this.zone, own = Object.hasOwn(Z, 'floor') && Z.floor, lay = Z.floor; Z.floor = (...a) => lay.call(Z, ...a.slice(0, 6)); if (o && o.ladder) this.solid = () => this; /* a ship's ladder: so steep that the solid under its treads would stop the knees */ try { return super.flight(x0, x1, z0, z1, y0, y1, n, o); } finally { delete this.solid; if (own) Z.floor = own; else delete Z.floor; } }
  tread(x0, x1, z0, z1, y0, y1, n, o = {}) { const at = this.flight(x0, x1, z0, z1, y0, y1, n, { ink: W.board3, riser: C.tile, ...o }), go = (z1 - z0) / n, d = Math.sign(go), ri = (y1 - y0) / n; if (o.tiled !== false) { const m = Math.round((x1 - x0) / 0.2); for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = x0 + 0.06 + (x1 - x0 - 0.12) * (k + 0.5) / m, y = y0 + ri * (i + 0.42), z = z0 + go * i - d * 0.004, r = 0.055; this.M.ink(C.tileblue, SURF.plain, 0.12); this.Q([a - r, y, z], [a, y - r, z], [a + r, y, z], [a, y + r, z], [0, 0, -d]); } } return at; }

  /* ---- everything into the group. `sea`: { side, k, reach } the wall a canal lies beyond, how strong its light on the ceilings is.
     `sun`, `sky`, `lamps`: how strong each is */
  close(g, name, { sea = null, sky = 2.0, lamp = [0.22, 2.4], col, motes = 700, tick } = {}) {
    const mat = portSurface(), { L } = this; const leaves = this.leaves.filter((l) => l.sun); let level = 1e9, lit3 = null; const near = (y) => { if (Math.abs(y - level) < 1) return; level = y; setLeaves(mat, [...leaves].sort((a, b) => Math.abs((a.y0 + a.y1) / 2 - y - 1.5) - Math.abs((b.y0 + b.y1) / 2 - y - 1.5)).slice(0, 24)); }; near(0); if (sea) { const u = mat.userData.u.uSeaA.value; this.face(sea.side, this.hx, this.hz, () => { const a = this.w(0, 0), n = this.w(0, 1); u.set(a[0], a[1], n[0] - a[0], n[1] - a[1]); }); mat.userData.u.uSeaR.value = sea.reach || 3; }
    for (const M of [this.M, this.S, this.V]) { const raw = M.mesh.bind(M); M.mesh = (nm) => { const a = lightLater(M, L), m = raw(nm); m.geometry.setAttribute('aLamp', new THREE.BufferAttribute(a, 2)); m.material = mat; m.updateMatrix(); return m; }; }
    const out = this.done(g, name); if (this.V.size) { const v = this.V.mesh(name + ':thin'); v.castShadow = false; g.add(v); }
    const view = outlook(this.outs, name + ':view'); g.add(view); const lit = L.panes.filter((w) => this.sunny(w.nm)), c = [this.w(-this.hx, -this.hz), this.w(this.hx, this.hz)], dust = lit.length && motes ? new Motes(lit.map((w) => ({ ...w })), motes, [Math.min(c[0][0], c[1][0]), Math.min(c[0][1], c[1][1]), Math.max(c[0][0], c[1][0]), Math.max(c[0][1], c[1][1])], { seed: this.seed }) : null; if (dust) g.add(dust.mesh);
    out.tick = (p, dt) => { near(p.pos.y); if (!lit3) lit3 = GLOWS.filter((l) => l.zone === name).map((l) => [l, l.r]); for (const [l, r] of lit3) l.r = r * (1 - 0.8 * DAY.k); hour(mat, { lamp, col, sky }); mat.userData.u.uSeaK.value = sea ? sea.k * DAY.k * (0.18 + 0.82 * DAY.sun) : 0; view.userData.tick(); if (dust) dust.tick(G.renderer.domElement.height); if (tick) tick(p, dt); };
    out.mat = mat; return out;
  }
}
/* a room's row from its house: where one stands outside and in, turned as the house is. `y` the height of the street before its door */
export function rowOf(h, { door = [0.15], stand, leave, at = h.at, y = 3.06, ...row }) {
  const s = spot(h, stand[0], stand[1]), l = leave ? spot(h, leave[0], leave[1]) : s;
  return { sun: true, air: 0.4, step: 'step_wood', door: { x: at[0], z: at[1], y, yaw: (h.turn ?? h.yaw) + Math.PI }, stand: [s[0], s[1], h.yaw + (stand[2] || 0), stand[3] || 0], leave: { x: l[0], z: l[1], r: 1.5 }, ...row };
}
/* a rectangle of a house's metres as a room's small map has it */
export const planOf = (h, x0, z0, x1, z1) => { const a = spot(h, x0, z0), b = spot(h, x1, z1); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; };
export const LIGHT = { day: { amb: [0.72, 0.7, 0.66], ambI: 0.34, gnd: [0.5, 0.4, 0.28], fog: [0.09, 0.08, 0.065], fogD: 0.004, keyI: 0.2, sunI: 15, fill: 0.2 }, night: { amb: [0.5, 0.42, 0.36], ambI: 0.38, gnd: [0.26, 0.17, 0.1], fog: [0.02, 0.018, 0.018], fogD: 0.006, keyI: 0.22, fill: 0.4 } };
