/* How the drowned find their way through a drowned town (Session 3969). Its houses stand in rows, ten and fifteen metres long, and one that swims straight at you, or feels its way round what it
   meets, ends against a wall with its face in it: nine of fourteen did, in the first trial of the chase. So the water of the place is looked at once, a little each step (`look`), in squares of
   `cell`: is one of them clear for a swimmer. From that: `line`, whether there is open water all the way from here to there, and `toward`, which way to go when there is not: down a count of how
   far each square is from you, made again as you move (`from`). One count serves all of them. Nothing here is drawn or saved, and nothing of it is rolled */
import { Zones } from './collide.js';

const NEAR = [[1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 3], [1, -1, 3], [-1, 1, 3], [-1, -1, 3]], FAR = 65535;
export class Waters {
  /* `edge` as in sea-dead.js: beyond `out` metres outside it there is only sea */
  constructor(edge, out = 45, cell = 2, half = 200) { this.edge = edge; this.out = out; this.c = cell; this.half = half; this.n = Math.ceil(half * 2 / cell); this.shut = new Uint8Array(this.n * this.n); this.d = new Uint16Array(this.n * this.n); this.q = new Int32Array(this.n * this.n); this.row = 0; this.gx = this.gz = 1e9; }
  /* the same water, to be counted from another place */
  twin() { const w = new Waters(this.edge, this.out, this.c, this.half); w.shut = this.shut; w.row = this.row; return w; }
  get ready() { return this.row >= this.n; }
  at(x) { return Math.max(1, Math.min(this.n - 2, Math.floor((x + this.half) / this.c))); }
  mid(i) { return (i + 0.5) * this.c - this.half; }
  /* a few rows of it. A wall of the sea's own at the rim, so that no count runs off it */
  look(rows = 4) {
    const Z = Zones.sea, n = this.n; for (; rows-- > 0 && this.row < n; this.row++) { const j = this.row, z = this.mid(j); for (let i = 0; i < n; i++) { const x = this.mid(i), e = this.edge(x, z); this.shut[j * n + i] = !i || !j || i === n - 1 || j === n - 1 ? 1 : e > this.out ? 2 /* open sea: swum over, and not counted */ : Z.blocked(x, -0.3, z, 0.6) || Z.blocked(x, -1, z, 0.6) ? 1 : 0; } }
    if (this.row === n && !this.whole) { this.whole = true; this.pockets(); }
  }
  /* water with no way to it from the sea (inside the tower, inside a house) is nobody's to swim in: counted from there, a count never got out, and all of them stood lost (Session 4073) */
  pockets() {
    const n = this.n, s = this.shut, seen = new Uint8Array(n * n), L = []; for (let k = 0; k < n * n; k++) if (s[k] === 2) { seen[k] = 1; L.push(k); } while (L.length) { const k = L.pop(); for (const m of [k + 1, k - 1, k + n, k - n]) if (m >= 0 && m < n * n && !seen[m] && !s[m]) { seen[m] = 1; L.push(m); } } for (let k = 0; k < n * n; k++) if (!s[k] && !seen[k]) s[k] = 1;
  }
  open(x, z) { return this.shut[this.at(z) * this.n + this.at(x)] !== 1; }
  line(ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), k = Math.ceil(l / (this.c * 0.6)); for (let i = 1; i < k; i++) if (!this.open(ax + dx * i / k, az + dz * i / k)) return false; return true; }
  /* counted outward from one place. If that is a roof or a rock, from the water all round it */
  from(x, z) {
    const n = this.n, i0 = this.at(x), j0 = this.at(z); if (i0 === this.gx && j0 === this.gz) return; this.gx = i0; this.gz = j0; const { d, q, shut } = this; d.fill(FAR); let a = 0, b = 0; const put = (k, v) => { d[k] = v; q[b++] = k; };
    if (!shut[j0 * n + i0]) put(j0 * n + i0, 0); else { const seen = new Set([j0 * n + i0]), L = [j0 * n + i0]; for (let m = 0; m < L.length && m < 500; m++) for (const [u, v] of NEAR.slice(0, 4)) { const k = L[m] + v * n + u; if (k < 0 || k >= n * n || seen.has(k)) continue; seen.add(k); if (shut[k]) L.push(k); else put(k, 0); } }
    /* (a square may be counted twice, the second time by a shorter way: the queue is as long as the place, and stops there) */
    while (a < b) { const k = q[a++], v = d[k]; for (const [u, w, c] of NEAR) { const m = k + w * n + u; if (shut[m] || d[m] <= v + c || (c === 3 && (shut[k + u] || shut[k + w * n]))) continue; const first = d[m] === FAR; d[m] = v + c; if (first && b < q.length) q[b++] = m; } }
  }
  /* which way from here, as a yaw; null where there is nothing better near. In a corner of a wall, in a square that counts as shut, `clear` is asked whether a body gets from here to there */
  toward(x, z, clear) {
    const n = this.n, i = this.at(x), j = this.at(z); let best = this.shut[j * n + i] ? FAR : this.d[j * n + i], to = null;
    for (let r = 1; r <= 3 && !to; r++) for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const I = i + u, J = j + v; if (I < 0 || J < 0 || I >= n || J >= n) continue; const k = J * n + I; if (this.d[k] < best && (this.shut[j * n + i] ? !clear || clear(x, z, this.mid(I), this.mid(J)) : this.line(x, z, this.mid(I), this.mid(J)))) { best = this.d[k]; to = [this.mid(I), this.mid(J)]; } }
    return to ? Math.atan2(-(to[0] - x), -(to[1] - z)) : null;
  }
}
