// Where water that is poured out on a floor goes (Session 4006; The Spring, game/gatecast.js). It is worked out once, and the rule and the picture both read it: what is
// drawn is what it reaches. From where it rises it goes outward from one half metre of ground to the next, as far as its radius: up a step or down one, round a
// post, through a door; never through a wall, up a face or over an edge. The way round a thing counts against how far it goes, so what is poured in a house is not found behind it.
//   const s = new Spill(); s.pour(zone, x, y, z, r)   again wherever its middle goes: it does the work only when that is another half metre
//   s.at(x, z)        the water's height there, or null where there is none
//   s.meets(x, z, r)  whether any of it is within r
// For the picture: `n` cells a side of `CELL`, the first one's corner at `ox`, `oz`; `h` the height at each cell's middle (beyond the water, that of the water beside it);
// `mask`, 255 where there is water, `EDGE` the value at which it ends; `turn`, raised at each change.
import * as Land from './land.js';

export const CELL = 0.5, SIDE = 50, EDGE = 0.7;
const STEP = 0.6, FALL = 0.7, MOST = 4, LOOSE = 4, N = SIDE * SIDE;   /* the rise it climbs and the drop it goes down between two cells; how far up or down in all; the cells out of its way it may go for nothing (a post) */
const mid = SIDE / 2;

export class Spill {
  constructor() { this.h = new Float32Array(N); this.mask = new Uint8Array(N); this.n = SIDE; this.ox = 0; this.oz = 0; this.r = 0; this.x = 0; this.z = 0; this.turn = 0; this.key = ''; this.known = new Map(); this.queue = new Int32Array(N); this.way = new Int16Array(N); }
  /* the ground a cell away, from one whose water is at `y`: its height, or null for an edge or a face, or false for a wall */
  over(Z, x, z, px, pz, y) {
    let g = Z.groundAt(x, z, y); if (g - y > STEP || y - g > FALL) { return g > y ? false : null; }
    if (Z.open && !this.under) { const w = Land.waterAt(x, z); if (g < w - 0.3) return null; } if (this.under) g = Math.max(g, y);
    const m = Math.max(g, y) + 0.45; if (Z.blocked(x, m, z, 0.04) || Z.blocked((x + px) / 2, m, (z + pz) / 2, 0.13)) return false;
    return g;
  }
  pour(Z, x, y, z, r, fresh = false) {
    const ix = Math.floor(x / CELL), iz = Math.floor(z / CELL), key = (Z.name || Z.id) + ix + ',' + iz + ',' + r; this.x = x; this.z = z; this.r = r; if (key === this.key && !fresh) return; this.key = key; if (fresh || this.zone !== Z) this.known.clear(); this.zone = Z;
    const { h, mask, queue, known, way } = this, i0 = ix - mid, j0 = iz - mid, reach = (r + CELL * 1.5) ** 2; this.ox = i0 * CELL; this.oz = j0 * CELL; mask.fill(0); this.under = Z.open && Land.waterAt(x, z) > y + 0.3;
    let a = 0, b = 0; const s = mid * SIDE + mid; mask[s] = 255; h[s] = y; queue[b++] = s; way[s] = 0; const ends = [];
    while (a < b) {
      const c = queue[a++], i = c % SIDE, j = (c / SIDE) | 0, cx = this.ox + (i + 0.5) * CELL, cz = this.oz + (j + 0.5) * CELL, hy = h[c];
      for (let k = 0; k < 4; k++) {
        const di = k === 0 ? 1 : k === 1 ? -1 : 0, dj = k === 2 ? 1 : k === 3 ? -1 : 0, ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= SIDE || nj >= SIDE) continue; const q = nj * SIDE + ni; if (mask[q] === 255) continue;
        const nx = cx + di * CELL, nz = cz + dj * CELL, round = way[c] + 1 - Math.abs(ni - mid) - Math.abs(nj - mid) - LOOSE; if ((nx - x) ** 2 + (nz - z) ** 2 > reach || (round > 0 && Math.hypot(nx - x, nz - z) + round * CELL > r)) continue;
        /* what is known of a place is kept while the water moves: only the ground it comes to is asked for */
        const id = (i0 + ni + 1e5) * 2097152 + (j0 + nj + 1e5) * 4 + k; let was = known.get(id); if (!was || Math.abs(was[1] - hy) > 0.2) { was = [this.over(Z, nx, nz, cx, cz, hy), hy]; known.set(id, was); } const g = was[0];
        if (typeof g === 'number' && Math.abs(g - y) < MOST) { mask[q] = 255; h[q] = g; way[q] = way[c] + 1; queue[b++] = q; } else ends.push(c, q, g === false ? 1 : 0);
      }
    }
    /* where it stops: at a wall it is drawn on to just under its face; at an edge as far as the ground goes */
    for (let e = 0; e < ends.length; e += 3) {
      const c = ends[e], q = ends[e + 1]; if (mask[q] === 255) continue;
      const cx = this.ox + (c % SIDE + 0.5) * CELL, cz = this.oz + (((c / SIDE) | 0) + 0.5) * CELL, dx = (q % SIDE - c % SIDE) * CELL, dz = (((q / SIDE) | 0) - ((c / SIDE) | 0)) * CELL; let lo = 0, hi = 1;
      if (ends[e + 2]) { const m = h[c] + 0.45; lo = 0.1; while (lo < 0.9 && !Z.blocked(cx + dx * lo, m, cz + dz * lo, 0.04) && Z.groundAt(cx + dx * lo, cz + dz * lo, h[c]) - h[c] < STEP) lo += 0.1; lo += 0.08; }
      else for (let n = 0; n < 4; n++) { const t = (lo + hi) / 2; if (Math.abs(Z.groundAt(cx + dx * t, cz + dz * t, h[c]) - h[c]) < 0.4) lo = t; else hi = t; }
      const v = Math.max(1, Math.round(255 * (1 - (1 - EDGE) / Math.max(lo, 1 - EDGE)))); mask[q] = mask[q] ? Math.min(mask[q], v) : v; h[q] = h[c];
    }
    for (let q = 0; q < N; q++) if (!mask[q]) { const i = q % SIDE; h[q] = q > SIDE && mask[q - SIDE] ? h[q - SIDE] : q + SIDE < N && mask[q + SIDE] ? h[q + SIDE] : i && mask[q - 1] ? h[q - 1] : i < SIDE - 1 && mask[q + 1] ? h[q + 1] : y; }
    this.turn++;
  }
  cell(x, z) { const i = Math.floor((x - this.ox) / CELL), j = Math.floor((z - this.oz) / CELL); return i < 0 || j < 0 || i >= SIDE || j >= SIDE ? -1 : j * SIDE + i; }
  at(x, z) { if ((x - this.x) ** 2 + (z - this.z) ** 2 > this.r * this.r) return null; const c = this.cell(x, z); return c >= 0 && this.mask[c] === 255 ? this.h[c] : null; }
  meets(x, z, r) {
    const d = Math.hypot(x - this.x, z - this.z); if (d > this.r + r) return false; if (this.at(x, z) !== null) return true;
    for (let q = CELL / 2; q <= r; q += CELL / 2) for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; if (this.at(x + Math.cos(a) * q, z + Math.sin(a) * q) !== null) return true; } return false;
  }
}
