/* global THREE */
/* Portclare's rooms: what they are all built of (Session 3730). A town the sea has left behind: salt in the plaster, a dark
   band where the damp stands, boards mended with other boards, half the pegs empty. Poor and proud, not haunted.

   A room is written with its FRONT AT +z and its door in that wall, whichever way the house faces outside; `room(turn, row)` turns
   it, by quarters, to the way its house stands, so that the sun and the small map are nearly right. `Port` is the furnishing kit
   (`Joiner`, ironhaven-rooms-joinery.js) with that turn in it. Two rules for whoever writes with it:
     K.on(x, y, z, yaw)   sets the frame, in the room's own metres. Never `K.at`, which is the kit's and knows no turn
     K.pt(x, z)           a place of the room as its zone has it, for a chest, a spot, a light
   Nothing but Portclare's own rooms reads this file */
import { SURF, Mesher } from './kit.js';
import { Joiner, W } from './ironhaven-rooms-joinery.js';
import { G, say } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { DAY } from './roomkit.js';

/* the town's own colours, over the kit's */
export const P = { lime: 0x9f9a8c, limeLow: 0x73736a, limeMid: 0x86847a, salt: 0xb5b2a7, grey: 0x756d61, grey2: 0x655c50, grey3: 0x857b6d, patch: 0x857a69, old: 0x5b4d40, tar: 0x231d18, rope: 0x91845f, hemp: 0x857a5c, net: 0x5c6152, sail: 0xaca592, sail2: 0x928a78, tan: 0x6b4a38, tan2: 0x624434, blue: 0x415a63, green: 0x4e5c50, red: 0x6c3d33, rust: 0x4f3a30, fish: 0x8e979a, stone: 0x837d71, stone2: 0x6e685e, flag: 0x77705f };
/* one wood, silvered by salt: near enough the same tone, a paler board now and then where one was let in */
const BOARDS = [0x70685c, 0x6a6257, 0x766e62, 0x6d6559, 0x72695d, 0x665e53, 0x80776a];
const GREY = [P.grey, P.grey2, P.grey3], Q4 = Math.PI / 2;

export class Port extends Joiner {
  constructor(zone, seed, turn) { super(zone, seed); this.turn = turn; this.suns = []; this.wells = []; this.tc = Math.cos(turn); this.ts = Math.sin(turn); this.on(0, 0, 0); }
  pt(x, z) { return [x * this.tc + z * this.ts, -x * this.ts + z * this.tc]; }
  on(x, y, z, yaw = 0) { const q = this.pt(x, z); return this.at(q[0], y, q[1], yaw + this.turn); }
  /* the lamps and windows a room is lit in pools by: [x, y, z, reach] */
  pools(list, base = 0.42) { return this.lit(list.map(([x, y, z, r]) => { const q = this.pt(x, z); return { x: q[0], y, z: q[1], r }; }), base * 0.86); }
  glow(x, y, z, r = 0.4, reach = 7, o = {}) { const q = this.pt(x, z); this.glows.push({ x: q[0], y, z: q[1], r, reach, ...o }); return this; }
  lamp(x, y, z, drop = 0.5, reach = 7) { this.on(0, 0, 0).lantern(x, y, z, drop, 1.05); return this.glow(x, y + 0.1, z, 0.42, reach); }
  chest(id, x, z, y, yaw, o = {}) { const q = this.pt(x, z); return { id: 'coast:rooms-port:' + id, x: q[0], z: q[1], y, yaw: yaw + this.turn, ...o }; }
  spot(id, x, z, y, o) { const q = this.pt(x, z); return { id: 'coast:rooms-port:' + id, x: q[0], z: q[1], y, r: 1.5, ...o }; }
  /* a floor in the room's metres that comes and goes: `y()` its height, or null while it is not there */
  loose(x, z, hx, hz, y) { const q = this.pt(x, z); return this.zone.floor(q[0], q[1], hx, hz, this.turn, () => { const v = y(); return v === null ? -999 : v; }); }

  /* a stair, or a step out of a wall, is come at from below: its floor is not an upper storey's, which holds only what is on it already */
  flight(...a) { const n = this.zone.floors.length, r = super.flight(...a); this.zone.floors[n].high = false; return r; }
  tread(x0, x1, z0, z1, y, under) { const n = this.zone.floors.length; this.deck(x0, x1, z0, z1, y, under); this.zone.floors[n].high = false; return this; }
  /* the frame of one wall: 'n' the back, 's' the front, 'w', 'e'. In it x runs along the wall, z into the room; `u` gives the room's
     own coordinate along the wall (x, or z) as the frame's */
  side(s, at) { return s === 'n' ? this.on(0, 0, at) : s === 's' ? this.on(0, 0, at, Math.PI) : s === 'w' ? this.on(at, 0, 0, Q4) : this.on(at, 0, 0, -Q4); }
  /* FOUR WALLS, plastered or stone, solid, their windows cut and dressed. `o.win`: { n: [[a, b, y0, y1, 'open'|'shut'|'board'], …] } in
     the room's own metres along that wall; `o.door`: [side, middle, half, height]: its door drawn in it */
  walls({ x0, x1, z0, z1, y0 = 0, y1, th = 0.4, ink = P.lime, surf = SURF.plaster, win = {}, damp = 1.1, sides = 'nsew', floor = y0 }) {
    const A0 = this.pt(x0, z0), B0 = this.pt(x1, z1), box = [Math.min(A0[0], B0[0]), Math.min(A0[1], B0[1]), Math.max(A0[0], B0[0]), Math.max(A0[1], B0[1])];
    for (const s of sides) {
      const at = s === 'n' ? z0 : s === 's' ? z1 : s === 'w' ? x0 : x1, [a, b] = s === 'n' || s === 's' ? [x0, x1] : [z0, z1], f = s === 'n' || s === 'e' ? 1 : -1, W2 = (win[s] || []).map((h) => [Math.min(f * h[0], f * h[1]), Math.max(f * h[0], f * h[1]), h[2], h[3], h[4] || 'open']);
      const A = Math.min(f * a, f * b), B = Math.max(f * a, f * b); this.side(s, at); this.M.ink(ink, surf, 0); this.wall(A, B, y0, y1, 0, 1, W2.map((h) => h.slice(0, 4)), th, 1.2);
      for (const h of W2) this.shutter(h, th); if (damp) this.damp(A, B, y0, damp, W2, ink, surf); for (const h of W2) if (h[4] === 'open' || h[4] === 'slit') this.sunny(h[0], h[1], h[2], h[3], floor, box, h[4] === 'open' ? 1 : 0);
      this.solid(A - th, B + th, y0 - 0.5, y1 + 2.5, -th - 0.3, 0);   /* (on up past the eaves, or the view goes out over the wall of a room under a roof) */
    }
    return this.on(0, 0, 0);
  }
  /* the wet in a wall: dark at its foot and fading up, higher in the corners, and over it the salt it left, a pale bloom that comes
     and goes along the wall and is gone a hand higher. All in the wall's own colour, lighter and darker, so nothing has an edge.
     How high (`h`) is how low the house stands. In a wall's frame */
  damp(a, b, y0, h, holes = [], ink = P.lime, surf = SURF.plaster, z = 0.012) {
    const n = Math.max(3, Math.round((b - a) / 0.32)), q = this.o[0] * 3.1 + this.o[2] * 1.7, fr = (t) => t - Math.floor(t);
    const H = (x) => { const c = Math.min(x - a, b - x); return y0 + h * (0.74 + 0.1 * Math.sin((x + q) * 1.3) + 0.05 * Math.sin((x + q) * 3.1 + 1)) + (b - a > 2 ? 0.4 * h * Math.exp(-c * 2.6) : 0); };
    const B = (x) => { const v = 0.5 + 0.5 * Math.sin((x + q) * 0.9 + 2) * Math.sin((x + q) * 2.3); return 0.05 + 0.2 * v * v * (0.6 + 0.4 * fr(Math.sin(x * 12.99 + q) * 43758.5)); };
    this.M.ink(ink, surf, 0); const rows = [0, 0.3, 0.6, 0.86, 1.0, 1.14, 1.4], K = (x) => [0.7, 0.75, 0.83, 0.93, 1 + B(x), 1 + B(x) * 0.6, 1];
    for (let i = 0; i < n; i++) {
      const u = a + (b - a) * i / n, v = a + (b - a) * (i + 1) / n, hu = H(u) - y0, hv = H(v) - y0, ku = K(u), kv = K(v);
      for (let k = 0; k < rows.length - 1; k++) { const top = y0 + rows[k + 1] * Math.max(hu, hv); if (holes.some((w) => w[0] < v && w[1] > u && w[2] < top && w[3] > y0 + rows[k] * Math.min(hu, hv))) continue; const e = z + 0.0005 * k; this.M.quad(this.v3(u, y0 + rows[k] * hu, e), this.v3(v, y0 + rows[k] * hv, e), this.v3(v, y0 + rows[k + 1] * hv, e), this.v3(u, y0 + rows[k + 1] * hu, e), ku[k], kv[k], kv[k + 1], ku[k + 1]); }
    }
    return this;
  }
  v3(x, y, z) { return [x, y, z]; }
  /* where something hung for a hundred years and hangs no more: the wall as pale as it was new, and the nail. In a wall's frame */
  pale(x, y, w, h, ink = P.lime, surf = SURF.plaster) { const M = this.M, k = 1.24, e = 0.05, z = 0.02, X = [x - w - e, x - w, x + w, x + w + e], Y = [y - h - e, y - h, y + h, y + h + e], f = (i, j) => ((i === 1 || i === 2) && (j === 1 || j === 2) ? k : 1); M.ink(ink, surf, 0); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) M.quad([X[i], Y[j], z], [X[i + 1], Y[j], z], [X[i + 1], Y[j + 1], z], [X[i], Y[j + 1], z], f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)); M.ink(W.iron2, SURF.plain, 0).box(x, y + h * 0.8, 0.035, 0.012, 0.012, 0.02); return this; }
  /* a bench's top worn pale in the middle by who sat there; in the bench's own frame */
  worn(x, z, hw, hd, y) { const M = this.M; M.ink(W.oak3, SURF.wood, 0); for (const e of [-1, 1]) { const A = [x, y, z - hd], B = [x + e * hw, y, z - hd], C = [x + e * hw, y, z + hd], D = [x, y, z + hd]; if (e > 0) M.quad(D, C, B, A, 1.45, 1, 1, 1.45); else M.quad(C, D, A, B, 1, 1.45, 1.45, 1); } return this; }
  /* a window the sun comes in by: [x0, x1, y0, y1] in a wall's frame, the floor its light falls to, the room it falls in */
  sunny(x0, x1, y0, y1, floor, box, bars = 1) { const w = (x, y) => this.w3(x, y); this.suns.push({ p: [w(x0, y0), w(x1, y0), w(x1, y1), w(x0, y1)], n: this.dirIn(), floor, box, bars }); return this; }
  w3(x, y) { const [X, , Z, a] = this.o; return [X + x * Math.cos(a), y, Z - x * Math.sin(a)]; }
  dirIn() { const a = this.o[3]; return [Math.sin(a), Math.cos(a)]; }
  /* a hole in a floor, which sunlight does not lie on */
  well(x0, x1, z0, z1, y) { const a = this.pt(x0, z0), b = this.pt(x1, z1); this.wells.push([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), y]); return this; }
  /* what stands in a window here: four panes in a grey frame ('open'), a pair of board shutters shut with day in the cracks ('shut'),
     or a gap somebody nailed over ('board'). A slit has only its day ('slit') */
  shutter([x0, x1, y0, y1, how], th) {
    const { P: pane } = this, g = -(th - 0.07), w = x1 - x0, h = y1 - y0, q = (a, b, c, d, k = 1) => { pane.ink(0xffffff, 0, 0); pane.quad([a, c, g], [b, c, g], [b, d, g], [a, d, g], k, k, k, k); };
    if (how === 'open' || how === 'slit') q(x0, x1, y0, y1, how === 'slit' ? 0.9 : 1); this.ink(P.grey2, SURF.wood, 0.08);
    if (how === 'slit') return this;
    for (const e of [x0, x1]) this.b(e - 0.05, e + 0.05, y0, y1, g, g + 0.08); for (const e of [y0, y1]) this.b(x0, x1, e - 0.05, e + 0.05, g, g + 0.08); this.ink(P.grey3, SURF.wood, 0.06); this.b(x0 - 0.1, x1 + 0.1, y0 - 0.07, y0, -th + 0.1, 0.09);
    if (how === 'open') { this.b((x0 + x1) / 2 - 0.025, (x0 + x1) / 2 + 0.025, y0, y1, g + 0.01, g + 0.06); this.b(x0, x1, y0 + h * 0.6 - 0.025, y0 + h * 0.6 + 0.025, g + 0.01, g + 0.06); return this; }
    const n = Math.max(3, Math.round((how === 'board' ? h : w) / 0.2)); q(x0, x1, y0, y1, 0.8);
    for (let i = 0; i < n; i++) { const d = 0.008 + 0.02 * this.M.rnd(); this.ink(how === 'board' ? [P.patch, P.grey, P.grey3][i % 3] : P.grey, SURF.wood, 0.12); if (how === 'board') this.b(x0 - 0.12 * this.M.rnd(), x1 + 0.12 * this.M.rnd(), y0 + h * i / n + d, y0 + h * (i + 1) / n - d, g + 0.08, g + 0.11); else this.b(x0 + w * i / n + d / 2, x0 + w * (i + 1) / n - d / 2, y0, y1, g + 0.05, g + 0.08); }
    if (how === 'shut') { this.ink(P.grey2, SURF.wood, 0.05); for (const y of [y0 + h * 0.2, y0 + h * 0.8]) this.b(x0, x1, y - 0.05, y + 0.05, g + 0.08, g + 0.11); }
    return this;
  }
  /* the way out, in a wall's frame: a frame, one leaf of tarred boards, a bar, a worn step and a mat */
  way(x, h = 2.2, hw = 0.55, ink = P.blue, y = 0) { this.ink(P.grey2, SURF.wood, 0.06); for (const e of [-1, 1]) this.b(x + e * (hw + 0.09) - 0.09, x + e * (hw + 0.09) + 0.09, y, y + h + 0.16, 0, 0.12); this.b(x - hw - 0.18, x + hw + 0.18, y + h, y + h + 0.18, 0, 0.13); this.planks(x - hw, x + hw, y + 0.03, y + h, 0.01, ink, 0.18, 0.05); this.ink(ink, SURF.wood, 0.03); for (const q of [0.35, h - 0.4]) this.b(x - hw + 0.04, x + hw - 0.04, y + q - 0.07, y + q + 0.07, 0.06, 0.1); this.M.ink(W.iron, SURF.plain, 0.02).box(x + hw - 0.14, y + 1.05, 0.12, 0.05, 0.03, 0.03); for (const q of [0.35, h - 0.4]) this.M.box(x - hw + 0.26, y + q, 0.105, 0.25, 0.025, 0.008); this.M.ink(P.rope, SURF.thatch, 0.08); this.b(x - 0.5, x + 0.5, y, y + 0.02, 0.35, 0.95); return this; }
  /* old boards, some of them newer than others */
  deckBoards(x0, x1, z0, z1, y, along = 'z', wide = 0.24) { this.on(0, 0, 0); return this.boards(x0, x1, z0, z1, y, wide, along, BOARDS); }
  flags(x0, x1, z0, z1, y, ink = P.flag) { this.on(0, 0, 0); this.M.ink(ink, SURF.slab, 0); return this.sheet([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [0, 1, 0], 1.2); }
  /* the underside of a floor above: boards on joists, a few with a stain spreading */
  over(x0, x1, z0, z1, y, { along = 'x', gap = 0.9, d = 0.2, w = 0.13 } = {}) { this.on(0, 0, 0); this.M.ink(P.grey2, SURF.wood, 0); this.sheet([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [0, -1, 0], 1.2); const X = along === 'x', a = X ? z0 : x0, b = X ? z1 : x1, n = Math.max(1, Math.round((b - a) / gap)); for (let i = 0; i < n; i++) { const q = a + (b - a) * (i + 0.5) / n; this.ink(GREY[i % 3], SURF.wood, 0.08); if (X) this.beam([x0, y - d / 2, q], [x1, y - d / 2, q], w, d); else this.beam([q, y - d / 2, z0], [q, y - d / 2, z1], w, d); } return this; }
  /* a pitched roof from within: slopes of boards down to `eave` at ±hx from a ridge that runs along z, rafters, a ridge beam; `sky` a
     few places where a tile has gone and the day comes in */
  rafters(hx, z0, z1, eave, ridge, { gap = 1.1, sky = 0, seed = 1 } = {}) {
    this.on(0, 0, 0); for (const e of [-1, 1]) { this.M.ink(P.grey2, SURF.wood, 0); this.sheet([e * hx, eave, z0], [-e * hx, ridge - eave, 0], [0, 0, z1 - z0], [e * -(ridge - eave), -hx, 0], 1.3); }
    const n = Math.max(2, Math.round((z1 - z0) / gap)), L = Math.hypot(hx, ridge - eave), nx = (ridge - eave) / L, ny = hx / L; for (let i = 0; i <= n; i++) { const z = Math.min(z1 - 0.07, Math.max(z0 + 0.07, z0 + (z1 - z0) * i / n)); this.ink(GREY[i % 3], SURF.wood, 0.08); for (const e of [-1, 1]) this.beam([e * (hx - nx * 0.08), eave - ny * 0.08, z], [0, ridge - 0.08, z], 0.11, 0.16); } this.ink(P.grey2, SURF.wood, 0.05); this.beam([0, ridge - 0.12, z0], [0, ridge - 0.12, z1], 0.16, 0.2);
    for (let k = 0; k < sky; k++) { const e = k % 2 ? 1 : -1, t = 0.25 + 0.5 * ((k * 0.37 + seed * 0.21) % 1), i = (k * 5 + seed) % n, z = z0 + (z1 - z0) * (i + 0.5) / n, a = 0.16, c = [e * hx * (1 - t), eave + (ridge - eave) * t], u = [-e * ny * 0.15, nx * 0.15], d = [-e * nx * 0.02, -ny * 0.02]; this.P.ink(0xffffff, 0, 0); this.P.quad([c[0] + d[0] - u[0], c[1] + d[1] - u[1], z - a], [c[0] + d[0] - u[0], c[1] + d[1] - u[1], z + a], [c[0] + d[0] + u[0], c[1] + d[1] + u[1], z + a], [c[0] + d[0] + u[0], c[1] + d[1] + u[1], z - a]); }
    return this;
  }
  /* ladders, nets and rope */
  net(a, b, drop, ink = P.net, sag = 0.35) { const n = 9, m = Math.max(3, Math.round(drop / 0.22)), Pt = (i, j) => { const t = i / n, s = Math.sin(t * Math.PI); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * s - drop * j / m * (0.75 + 0.25 * s), a[2] + (b[2] - a[2]) * t + 0.03 * Math.sin(i * 2 + j)]; }; this.M.ink(ink, SURF.plain, 0.08); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { if (i < n) this.strand(Pt(i, j), Pt(i + 1, j), j ? 0.007 : 0.02); if (j < m) this.strand(Pt(i, j), Pt(i, j + 1), 0.007); } this.ink(0x8a5a30, SURF.wood, 0.1); for (let i = 1; i < n; i += 2) { const q = Pt(i, 0); this.M.box(q[0], q[1], q[2], 0.05, 0.03, 0.03); } return this; }
  /* a thin line seen from both sides: a flat ribbon, two of them crossed if it is a rope */
  strand(a, b, r) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], up = Math.abs(d[1]) > Math.hypot(d[0], d[2]) ? [Math.hypot(d[0], d[2]) < 1e-3 ? 1 : d[2], 0, Math.hypot(d[0], d[2]) < 1e-3 ? 0 : -d[0]] : [0, 1, 0], l = Math.hypot(...up), u = up.map((v) => v / l * r), q = (s, p) => [p[0] + s * u[0], p[1] + s * u[1], p[2] + s * u[2]], nn = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]; this.Q(q(-1, a), q(-1, b), q(1, b), q(1, a), nn); this.Q(q(-1, a), q(-1, b), q(1, b), q(1, a), nn.map((v) => -v)); return this; }
  rope(pts, r = 0.035, ink = P.rope) { this.M.ink(ink, SURF.thatch, 0.1); return this.bend(pts, r * 2, r * 2); }
  hang(a, b, sag, r = 0.03, ink = P.rope, n = 8) { return this.rope(Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; }), r, ink); }
  /* pegs along a wall (its frame), `full(i)` puts something on one of them. Most are empty */
  pegs(a, b, y, gap, full) { this.ink(P.grey2, SURF.wood, 0.06); this.b(a, b, y - 0.06, y + 0.06, 0, 0.05); const n = Math.max(1, Math.floor((b - a) / gap)); for (let i = 0; i < n; i++) { const x = a + (b - a) * (i + 0.5) / n; this.ink(P.grey3, SURF.wood, 0.05); this.b(x - 0.018, x + 0.018, y - 0.02, y + 0.02, 0.05, 0.2); if (full) full(i, x, y); } return this; }
  /* a crate, solid, stood on; a bale of hemp in its bands */
  crate(x, z, y, s = 0.4, h = 0.7, yaw = 0, ink = null) { return this.sub(x, y, z, yaw, () => { this.ink(ink || GREY[(this.M.rnd() * 3) | 0], SURF.wood, 0.14); this.b(-s, s, 0, h, -s, s); this.ink(P.grey2, SURF.wood, 0.06); for (const e of [-1, 1]) for (const f of [-1, 1]) this.b(e * s - 0.05, e * s + 0.05, 0, h + 0.015, f * s - 0.05, f * s + 0.05); for (const q of [0.07, h - 0.07]) { this.b(-s, s, q - 0.05, q + 0.05, -s - 0.02, s + 0.02); this.b(-s - 0.02, s + 0.02, q - 0.05, q + 0.05, -s, s); } this.top(-s, s, h, -s, s); }); }
  bale(x, z, y, hx = 0.6, hz = 0.45, h = 0.8, yaw = 0) { return this.sub(x, y, z, yaw, () => { this.M.ink(P.hemp, SURF.thatch, 0.12); this.b(-hx, hx, 0, h, -hz, hz, 0.8); this.ink(P.rope, SURF.thatch, 0.06); for (const e of [-0.5, 0.5]) this.b(e * hx - 0.03, e * hx + 0.03, 0, h + 0.015, -hz - 0.015, hz + 0.015); this.top(-hx, hx, h, -hz, hz); }); }
  /* a ladder that is climbed as a steep stair is not: it is for looking at. What is climbed is a `flight` or boxes */
  ladder(x, y0, y1, z0, z1, hw = 0.24) { this.ink(P.grey, SURF.wood, 0.08); for (const e of [-1, 1]) this.beam([x + e * hw, y0, z0], [x + e * hw, y1, z1], 0.05, 0.08); const n = Math.round((y1 - y0) / 0.3); for (let i = 1; i < n; i++) { const t = i / n; this.beam([x - hw, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t], [x + hw, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t], 0.035, 0.035); } return this; }
  /* a loose thing that moves: a mesh of its own, drawn by `fn(M, K)` about its own origin, hung in the room at (x, y, z) */
  part(g, name, x, y, z, yaw, fn) { const K = new Port(this.zone, 91 + name.length, 0); K.lights = []; K.M.lit = null; fn(K); const m = K.M.mesh(name), q = this.pt(x, z); m.position.set(q[0], y, q[1]); m.rotation.y = yaw + this.turn; m.matrixAutoUpdate = true; /* (the kit's meshes stand still) */ g.add(m); return m; }
}

/* A room's row, written front-to-+z and turned: `stand` [x, z, yaw, y], `leave`, `plan`, `roof(x, z)`, `step(x, z, y)` are all in the room's own
   metres and come out in its zone's */
export function room(turn, row) {
  const c = Math.cos(turn), s = Math.sin(turn), pt = (x, z) => [x * c + z * s, -x * s + z * c], inv = (X, Z) => [X * c - Z * s, X * s + Z * c], o = { ...row, turn };
  const [sx, sz, sy, y = 0] = row.stand, q = pt(sx, sz); o.stand = [q[0], q[1], sy + turn, y];
  if (row.leave) { const l = pt(row.leave.x, row.leave.z); o.leave = { ...row.leave, x: l[0], z: l[1] }; }
  o.plan = row.plan.map(([x0, z0, x1, z1]) => { const a = pt(x0, z0), b = pt(x1, z1); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; });
  if (typeof row.roof === 'function') o.roof = (X, Z) => row.roof(...inv(X, Z)); if (typeof row.step === 'function') o.step = (X, Z, h) => { const [x, z] = inv(X, Z); return row.step(x, z, h); };
  const build = row.build; o.build = (g, zone) => { const K = new Port(zone, row.seed || 3730, turn), out = build(K, g, zone) || {}, made = K.done(g, row.id); if (K.suns.length) sunlight(g, row.id, K.suns, K.wells); return { ...made, ...out, fires: [...made.fires, ...(out.fires || [])], glows: [...made.glows, ...(out.glows || [])] }; };
  o.light = { day: { amb: [0.62, 0.65, 0.66], ambI: 1.3, gnd: [0.27, 0.24, 0.2], fog: [0.06, 0.062, 0.06], fogD: 0.008, keyI: 0.7, sunI: 5, ...(row.light && row.light.day) }, night: { ambI: 0.75, ...(row.light && row.light.night) } };
  o.air = row.air ?? 0.55; o.inv = inv; o.pt = pt; return o;
}
/* where a jump-in stands in one: a room's own metres turned */
export const inside = (r, x, z, yaw) => { const q = r.pt(x, z); return [q[0], q[1], yaw + r.turn]; };

/* THE SUN ON THE FLOOR. Each window's four corners are carried down the sun's own line to the floor under it as the day goes, so the
   patch swings and lengthens and is gone from a window the sun has left. It is the floor made brighter (what is there, times), never
   paint over it; one mesh a room */
function sunlight(g, id, suns, wells) {
  const n = suns.length, pos = new Float32Array(n * 12), uv = new Float32Array(n * 8), nor = new Float32Array(n * 8), box = new Float32Array(n * 16), fl = new Float32Array(n * 8), idx = [];
  suns.forEach((s, i) => { for (let k = 0; k < 4; k++) { const v = i * 4 + k; pos.set(s.p[k], v * 3); uv.set([k === 1 || k === 2 ? 1 : 0, k > 1 ? 1 : 0], v * 2); nor.set(s.n, v * 2); box.set(s.box, v * 4); fl.set([s.floor, s.bars], v * 2); } idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
  const geo = new THREE.BufferGeometry(); for (const [k, a, m] of [['position', pos, 3], ['uv', uv, 2], ['aIn', nor, 2], ['aBox', box, 4], ['aFl', fl, 2]]) geo.setAttribute(k, new THREE.BufferAttribute(a, m)); geo.setIndex(idx);
  const N = Math.max(1, wells.length), mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor,
    uniforms: { uDir: { value: DAY.dir }, uSun: { value: 0 }, uWell: { value: wells.length ? wells.map((w) => new THREE.Vector4(w[0], w[1], w[2], w[3])) : [new THREE.Vector4(0, 0, 0, 0)] }, uWellY: { value: wells.length ? wells.map((w) => w[4]) : [-999] } },
    vertexShader: `uniform vec3 uDir; attribute vec2 aIn; attribute vec4 aBox; attribute vec2 aFl; varying vec3 vP; varying vec2 vUv; varying vec4 vBox; varying float vK; varying float vBars;
      void main() { float up = max(uDir.y, 0.12), face = dot(-uDir.xz, aIn); vec3 p = position - uDir * ((position.y - aFl.x) / up); p.y = aFl.x + 0.03; vP = p; vUv = uv; vBox = aBox; vBars = aFl.y; vK = smoothstep(0.03, 0.22, face); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float uSun; uniform vec4 uWell[${N}]; uniform float uWellY[${N}]; varying vec3 vP; varying vec2 vUv; varying vec4 vBox; varying float vK; varying float vBars;
      void main() { if (vP.x < vBox.x || vP.z < vBox.y || vP.x > vBox.z || vP.z > vBox.w) discard; for (int i = 0; i < ${N}; i++) if (abs(vP.y - uWellY[i]) < 0.2 && vP.x > uWell[i].x && vP.z > uWell[i].y && vP.x < uWell[i].z && vP.z < uWell[i].w) discard;
        vec2 w = max(fwidth(vUv) * 1.2, vec2(0.012)), e = smoothstep(vec2(0.0), w, vUv) * smoothstep(vec2(0.0), w, 1.0 - vUv); float a = e.x * e.y;
        vec2 b = smoothstep(vec2(0.018), vec2(0.018) + w, abs(vUv - vec2(0.5, 0.6))); a *= mix(1.0, b.x * b.y, vBars);
        gl_FragColor = vec4(vec3(2.9, 2.45, 1.75) * a * vK * uSun, 1.0); }` });
  const m = new THREE.Mesh(geo, mat); m.name = id + ':sun'; m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.renderOrder = 2; m.onBeforeRender = () => { mat.uniforms.uSun.value = DAY.sun; }; g.add(m);
}

/* still water in a cellar: a dark sheet that shows the day a little at its edges and moves. `mesh.position.y` is its top */
export function water(g, name, pt, x0, x1, z0, z1) {
  const a = pt(x0, z0), b = pt(x1, z1), geo = new THREE.PlaneGeometry(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uSky: { value: DAY.col } },
    vertexShader: 'varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime; uniform vec3 uSky; varying vec3 vP;
      void main() { vec2 p = vP.xz; vec2 d = vec2(cos(p.x * 2.1 + p.y * 1.3 + uTime * 0.8) + 0.5 * cos(p.x * 5.3 - p.y * 3.1 - uTime * 1.3), cos(p.y * 2.6 - p.x * 0.9 + uTime * 0.7) + 0.5 * cos(p.y * 6.1 + p.x * 2.7 + uTime * 1.1)) * 0.05;
        vec3 n = normalize(vec3(d.x, 1.0, d.y)), v = normalize(cameraPosition - vP); float f = pow(1.0 - clamp(abs(dot(n, v)), 0.0, 1.0), 3.0);
        vec3 c = mix(vec3(0.012, 0.024, 0.024), uSky * vec3(0.16, 0.2, 0.2) + vec3(0.02, 0.014, 0.008), f); gl_FragColor = vec4(c, mix(0.82, 0.96, f)); }` }));
  m.name = name; m.position.set((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2); m.renderOrder = 3; m.matrixAutoUpdate = true; m.castShadow = m.receiveShadow = false; g.add(m); return m;
}
export { SURF, W, Mesher, G, say, DAY };
