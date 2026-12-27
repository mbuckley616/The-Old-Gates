/* global THREE */
// How the Sky Leviathan finds its way about the Old Gate's hall (Session 3709): from anywhere in it to anywhere in it, round
// the piers and the hanging stone, under the bridges and over them. The hall's air is cut into cubes of `C` metres, each
// one open or not (what is solid there is asked of the zone the first time a way comes to it, never all at once), and a
// way is the shortest through the open ones, then pulled straight wherever nothing stands between two of its points.
import { Zones } from '../world/collide.js';

const V3 = THREE.Vector3, C = 4, X0 = -50, Y0 = -43, Z0 = -194, NX = 26, NY = 27, NZ = 35, N = NX * NY * NZ;
const known = new Int8Array(N), cost = new Float32Array(N), from = new Int32Array(N), mark = new Uint32Array(N), shut = new Uint32Array(N); let turn = 0;
/* what stands in the hall can change (the bridge that is let down): asked afresh when it wakes */
export const forget = () => known.fill(0);
export const clear = (x, y, z, r) => !Zones.gate.blocked(x, y, z, r);
const at = (i, j, k) => i + NX * (j + NY * k), xOf = (n) => X0 + (n % NX) * C, yOf = (n) => Y0 + (Math.floor(n / NX) % NY) * C, zOf = (n) => Z0 + Math.floor(n / (NX * NY)) * C;
/* a cube is open if a body as thick as its ribs could be anywhere up or down the middle of it: no floor is thinner than the gaps */
function openAt(n) { let v = known[n]; if (!v) { const x = xOf(n), y = yOf(n), z = zOf(n); v = 1; for (const d of [-2, -1.2, -0.4, 0.4, 1.2, 2]) if (!clear(x, y + d, z, 1.4)) { v = -1; break; } known[n] = v; } return v > 0; }
export function straight(a, b, r = 1) { const l = a.distanceTo(b), n = Math.max(1, Math.ceil(l / 0.7)); for (let i = 1; i <= n; i++) { const u = i / n; if (!clear(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, a.z + (b.z - a.z) * u, r)) return false; } return true; }
/* the open cube nearest a point, or -1 */
function near(p) {
  const i = Math.round((p.x - X0) / C), j = Math.round((p.y - Y0) / C), k = Math.round((p.z - Z0) / C); let best = -1, bd = 1e9;
  for (let r = 0; r <= 3 && best < 0; r++) for (let c = Math.max(0, k - r); c <= Math.min(NZ - 1, k + r); c++) for (let b = Math.max(0, j - r); b <= Math.min(NY - 1, j + r); b++) for (let a = Math.max(0, i - r); a <= Math.min(NX - 1, i + r); a++) {
    if (Math.max(Math.abs(a - i), Math.abs(b - j), Math.abs(c - k)) !== r) continue; const n = at(a, b, c), d = (xOf(n) - p.x) ** 2 + (yOf(n) - p.y) ** 2 + (zOf(n) - p.z) ** 2; if (d < bd && openAt(n)) { bd = d; best = n; }
  }
  return best;
}
/* the nearest place to a point that it could be */
export function room(p) { if (clear(p.x, p.y, p.z, 1.4)) return p; const n = near(p); return n < 0 ? null : new V3(xOf(n), yOf(n), zOf(n)); }
const heap = [], keys = [];
const push = (n, k) => { let i = heap.length; heap.push(n); keys.push(k); while (i) { const p = (i - 1) >> 1; if (keys[p] <= k) break; heap[i] = heap[p]; keys[i] = keys[p]; i = p; } heap[i] = n; keys[i] = k; };
const pop = () => { const top = heap[0], n = heap.pop(), k = keys.pop(), l = heap.length; if (l) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= l) break; if (c + 1 < l && keys[c + 1] < keys[c]) c++; if (keys[c] >= k) break; heap[i] = heap[c]; keys[i] = keys[c]; i = c; } heap[i] = n; keys[i] = k; } return top; };
/* the points of a way from a to b, b the last of them and a not among them; null if there is none */
export function route(a, b) {
  if (straight(a, b)) return [b.clone()]; const s = near(a), g = near(b); if (s < 0 || g < 0) return null;
  turn++; heap.length = keys.length = 0; const gx = g % NX, gy = Math.floor(g / NX) % NY, gz = Math.floor(g / (NX * NY)); let left = 9000, found = s === g;
  cost[s] = 0; mark[s] = turn; from[s] = -1; push(s, 0);
  while (heap.length && left-- > 0) {
    const n = pop(); if (shut[n] === turn) continue; shut[n] = turn; if (n === g) { found = true; break; } const i = n % NX, j = Math.floor(n / NX) % NY, k = Math.floor(n / (NX * NY));
    for (let c = -1; c <= 1; c++) for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
      if (!u && !v && !c) continue; const p = i + u, q = j + v, w = k + c; if (p < 0 || q < 0 || w < 0 || p >= NX || q >= NY || w >= NZ) continue; const m = at(p, q, w); if (shut[m] === turn || !openAt(m)) continue;
      const d = cost[n] + Math.sqrt(u * u + v * v + c * c); if (mark[m] === turn && cost[m] <= d) continue; mark[m] = turn; cost[m] = d; from[m] = n; push(m, d + Math.hypot(p - gx, q - gy, w - gz));
    }
  }
  if (!found) return null; const back = []; for (let n = g; n >= 0; n = from[n]) back.push(new V3(xOf(n), yOf(n), zOf(n))); back.reverse(); back.push(b.clone());
  const out = []; let p = a, i = 0; while (i < back.length) { let j = Math.min(back.length - 1, i + 14); while (j > i && !straight(p, back[j])) j--; out.push(back[j]); p = back[j]; i = j + 1; } return out;
}
