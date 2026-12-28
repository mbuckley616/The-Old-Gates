// How one who fights on a deck gets about on it (Session 3938; Michael, 28 Dec 2026, of the raiders who boarded him: "the benches made pathing essentially impossible for
// them - they were all stuck in their little slivers of the boat"). Every `Deck` has one of these (`deck.ways`, world/deck.js), whoever is aboard and whatever they are:
//   a map of every place on her a body can stand, a third of a metre a square, in her own space, read off her own floors and walls. Two that touch are joined if one can be
// stepped to from the other, so her stairs and her benches are ways like any other. It is read in pieces, a few rows a step, from when it is first wanted (`ready`).
//   `to(f, x, y, z)` is where one at `f` should make for first to come to a place on her; `round(f, tg)` the same for one who is after somebody (actors/foes.js asks it, for every
// enemy on a deck). The nearest comes straight. Each of the rest wants a side of the mark that nobody nearer has, and goes round to it, wide of the mark's blade and of his friends.
import { G } from '../game/ctx.js';
import { angDelta } from '../core/util.js';

const CELLS = 0.3, R = 0.4, TALL = 1.7, STEP = 0.62, MOST = 9000;
/* metres, seconds and radians, first guesses. `slot`: how far from the mark one waits who goes round; `apart`: how much of the ring each has to himself; `again`: how often a way is thought of afresh */
export const ROUND = { slot: 1.75, apart: 1.05, near: 9, again: 0.3, keep: 1.6, wide: 1.45 };
const D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

export class Ways {
  constructor(deck) {
    this.deck = deck; this.ready = false; this.none = false; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const f of deck.body.floors) { if (f.high) continue; const ex = Math.abs(f.c) * f.hx + Math.abs(f.s) * f.hz, ez = Math.abs(f.s) * f.hx + Math.abs(f.c) * f.hz; x0 = Math.min(x0, f.x - ex); x1 = Math.max(x1, f.x + ex); z0 = Math.min(z0, f.z - ez); z1 = Math.max(z1, f.z + ez); }
    this.nx = Math.ceil((x1 - x0) / CELLS) + 1; this.nz = Math.ceil((z1 - z0) / CELLS) + 1; this.x0 = x0; this.z0 = z0; if (!(x1 > x0) || this.nx * this.nz > MOST) { this.none = true; return; }
    this.at = Array.from({ length: this.nx * this.nz }, () => null); this.X = []; this.Y = []; this.Z = []; this.C = []; this.row = 0;
  }
  /* some of it, so many rows (and never by the clock: a slow machine would have another fight) */
  work(rows = 6) {
    if (this.ready || this.none) return this.ready; const b = this.deck.body, p = { x: 0, z: 0 };
    for (; this.row < this.nz; this.row++) {
      if (rows-- <= 0) return false; const j = this.row, z = this.z0 + j * CELLS;
      for (let i = 0; i < this.nx; i++) {
        const x = this.x0 + i * CELLS, ys = new Set(); let L = null;
        for (let k = 0; k < 2; k++) for (const f of b.floorsBy(x, z, k)) { if (f.high || f.gone) continue; const dx = x - f.x, dz = z - f.z, lx = dx * f.c - dz * f.s, lz = dx * f.s + dz * f.c; if (Math.abs(lx) > f.hx || Math.abs(lz) > f.hz || (f.in && !f.in(lx, lz))) continue; ys.add(Math.round((typeof f.y === 'function' ? f.y(lx, lz) : f.y) * 1000) / 1000); }
        for (const y of ys) {
          if (Math.abs(b.groundAt(x, z, y) - y) > 0.02) continue; let low = false; for (const q of ys) if (q > y + 0.7 && q < y + TALL + 0.1) low = true; if (low) continue;
          p.x = x; p.z = z; b.resolve(p, R, y, TALL); if (Math.hypot(p.x - x, p.z - z) > 0.05) continue; (L || (L = [])).push(this.X.length); this.X.push(x); this.Y.push(y); this.Z.push(z); this.C.push(j * this.nx + i);
        }
        this.at[j * this.nx + i] = L;
      }
    }
    const n = this.X.length; this.G = new Float32Array(n); this.F = new Float32Array(n); this.from = new Int32Array(n); this.mark = new Int32Array(n); this.shut = new Int32Array(n); this.turn = 0; this.heap = []; return (this.ready = true);
  }
  cell(i, j, y, far = STEP) { if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) return -1; const L = this.at[j * this.nx + i]; let b = -1, bd = far; if (L) for (const n of L) { const d = Math.abs(this.Y[n] - y); if (d < bd) { bd = d; b = n; } } return b; }
  /* the place that can be stood on nearest to a place, within `far` squares */
  node(x, y, z, far = 3) {
    const ci = Math.round((x - this.x0) / CELLS), cj = Math.round((z - this.z0) / CELLS); let b = -1, bd = 1e9;
    for (let r = 0; r <= far && b < 0; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const n = this.cell(ci + i, cj + j, y, 0.8); if (n < 0) continue; const d = (this.X[n] - x) ** 2 + (this.Z[n] - z) ** 2; if (d < bd) { bd = d; b = n; } } return b;
  }
  /* whether one can walk straight from one place to another */
  line(ax, ay, az, bx, by, bz) {
    const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 0.15); let y = ay;
    for (let i = 1; i < n; i++) { const u = i / n, c = this.cell(Math.round((ax + (bx - ax) * u - this.x0) / CELLS), Math.round((az + (bz - az) * u - this.z0) / CELLS), y); if (c < 0) { if (i / n * l < 0.35 || (1 - u) * l < 0.45) continue; return false; } y = this.Y[c]; }
    return Math.abs(y - by) < 0.75;
  }
  /* from one to another: a list of places, or null. `cost(x, z)`: what is better kept away from */
  path(a, b, cost) {
    if (a < 0 || b < 0) return null; if (a === b) return [b]; const T = ++this.turn, H = this.heap, X = this.X, Y = this.Y, Z = this.Z, h = (n) => Math.hypot(X[n] - X[b], Z[n] - Z[b]) / CELLS; H.length = 0; this.G[a] = 0; this.F[a] = h(a); this.from[a] = -1; this.mark[a] = T; this.push(a); let near = a, nd = h(a);
    const back = (b) => { const out = []; for (let q = b; q >= 0; q = this.from[q]) out.push(q); return out.reverse(); };
    while (H.length) {
      const n = this.pop(); if (n === b) return back(b); if (h(n) < nd) { nd = h(n); near = n; } if (this.shut[n] === T) continue; this.shut[n] = T; const c = this.C[n], i = c % this.nx, j = (c - i) / this.nx;
      for (const [di, dj, l] of D8) {
        const m = this.cell(i + di, j + dj, Y[n]); if (m < 0 || this.shut[m] === T || (di && dj && (this.cell(i + di, j, Y[n]) < 0 || this.cell(i, j + dj, Y[n]) < 0))) continue;
        const up = Math.abs(Y[m] - Y[n]), g = this.G[n] + l + (up > 0.3 ? 1 : 0) + (cost ? cost(X[m], Z[m]) : 0); if (this.mark[m] === T && g >= this.G[m]) continue; this.mark[m] = T; this.G[m] = g; this.F[m] = g + h(m); this.from[m] = n; this.push(m);
      }
    }
    return near === a ? null : back(near);   /* no way there at all (up on a cask): as near as there is */
  }
  push(n) { const H = this.heap, F = this.F; let i = H.length; H.push([F[n], n]); while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }
  pop() { const H = this.heap, t = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[i][0] <= H[c][0]) break; [H[i], H[c]] = [H[c], H[i]]; i = c; } } return t[1]; }

  /* the furthest place along a way that can be walked to straight */
  first(P, x, y, z) { let b = 0; for (let i = 1; i < P.length; i += i < 6 ? 1 : 2) { const n = P[i]; if (!this.line(x, y, z, this.X[n], this.Y[n], this.Z[n])) break; b = i; } return P[Math.min(P.length - 1, Math.max(b, 1))]; }
  /* where `f` should make for, in the world, to come to a place in her space, or null if there is none. `cost` as in `path` */
  to(f, x, y, z, out, cost = null) {
    if (!this.work()) return null; const l = this.deck.local(f.pos, f._wl || (f._wl = f.pos.clone())), w = f._way; const old = w && w.ways === this && G.t < w.until && Math.hypot(w.x - x, w.z - z) < 0.5; let P = old ? w.P : null;
    if (!P) { P = this.path(this.node(l.x, l.y, l.z), this.node(x, y, z), cost); if (!P) return null; f._way = { ways: this, P, x, z, until: G.t + ROUND.again }; }
    /* those behind him are done with */
    else { let k = 0, bd = 1e9; for (let i = 0; i < Math.min(P.length, 14); i++) { const n = P[i], d = Math.hypot(this.X[n] - l.x, this.Z[n] - l.z) + Math.abs(this.Y[n] - l.y); if (d < bd) { bd = d; k = i; } } if (k) P.splice(0, k); }
    /* and one who has been held up a moment goes square by square */
    const q = f._stop || (f._stop = { x: l.x, z: l.z, t: G.t, slow: -9 }); if (Math.hypot(q.x - l.x, q.z - l.z) > 0.25) { q.x = l.x; q.z = l.z; q.t = G.t; } else if (G.t - q.t > 0.35 && !f.act) { q.slow = G.t; q.t = G.t; }
    const n = G.t - q.slow < 1 && P.length > 1 ? P[1] : this.first(P, l.x, l.y, l.z), end = P.length < 3 || n === P[P.length - 1]; return this.deck.world(end ? x : this.X[n], this.Y[n], end ? z : this.Z[n], out);
  }
  /* for one who is after somebody on this same deck: null where he may simply come on */
  round(f, tg, out) {
    if (this.none || tg.deck !== this.deck || !this.work()) return null; const D = this.deck, t = D.local(tg.pos, this._t || (this._t = tg.pos.clone())), l = D.local(f.pos, this._l || (this._l = tg.pos.clone())), d = Math.hypot(t.x - l.x, t.z - l.z); if (t.y < -1 || (tg.wet || 0) > 0.05) return null;
    const plain = Math.abs(t.y - l.y) < 0.75 && this.line(l.x, l.y, l.z, t.x, t.y, t.z), at = Math.atan2(l.x - t.x, l.z - t.z);
    /* the sides nearer ones have */
    const has = [], pals = []; for (const o of G.foes) { if (o === f || o.dead || o.gone || o.deck !== D || o.ai !== 'fight' || o.team !== f.team || o.cross) continue; const q = D.local(o.pos, this._q || (this._q = tg.pos.clone())), e = Math.hypot(q.x - t.x, q.z - t.z); if (Math.abs(q.y - l.y) > 1.6) continue; pals.push([q.x, q.z]); if (e < d - 0.05 || (e < d + 0.05 && o.id < f.id)) has.push(o._side && o._side.until > G.t ? o._side.a : Math.atan2(q.x - t.x, q.z - t.z)); }
    const free = (a) => has.every((b) => Math.abs(angDelta(a, b)) > ROUND.apart); let side = f._side; if (side && (side.until < G.t || !free(side.a))) side = f._side = null;
    if (!side && d < ROUND.near && has.length && !free(at)) {
      let bd = 1e9; for (let i = 1; i < 16; i++) { const a = at + Math.ceil(i / 2) * (i & 1 ? 1 : -1) * Math.PI / 8; if (!free(a)) continue; const x = t.x + Math.sin(a) * ROUND.slot, z = t.z + Math.cos(a) * ROUND.slot, n = this.node(x, t.y, z, 1); if (n < 0 || !this.line(this.X[n], this.Y[n], this.Z[n], t.x, t.y, t.z)) continue; const c = Math.abs(angDelta(at, a)); if (c < bd) { bd = c; side = { a, until: G.t + ROUND.keep }; } } if (side) f._side = side;
    }
    const cost = (x, z) => { let c = 0; for (const [a, b] of pals) { const q = (a - x) ** 2 + (b - z) ** 2; if (q < 0.7) c += 1.6; } if (side) { const e = Math.hypot(x - t.x, z - t.z); if (e < ROUND.wide) c += 3 * (ROUND.wide - e) + 1; } return c; };
    if (side) { const x = t.x + Math.sin(side.a) * ROUND.slot, z = t.z + Math.cos(side.a) * ROUND.slot; if (Math.hypot(x - l.x, z - l.z) < 0.6 || Math.abs(angDelta(at, side.a)) < 0.35) { if (plain) return null; } else { const w = this.to(f, x, t.y, z, out, cost); if (w) { w.run = d > 4; return w; } } }
    if (plain) return null; const w = this.to(f, t.x, t.y, t.z, out, cost); if (w) w.run = d > 4; return w;
  }
}
