/* The Vault of the Tide, V3: the high gallery and the far landing (Session 3655). Here the water has never stood. The walls are the same
   dark marble, polished and dry, under a barrel of blue glazed tile on pale ribs; the oil lamps burn; and the salmon that have come all
   the way up are as long as a man, and swim out with you to the light. At its end is the gate with its bar, the landing over the hall,
   the stair behind the falls to the bridge, and a way down into the water. */
import { T } from './ironhaven-vault-plan.js';
import { K, salmon } from './ironhaven-vault-nacre.js';
import { wall, shoal } from './ironhaven-vault-pillarhall.js';
import { lights } from './ironhaven-vault-lamplight.js';

const PI = Math.PI, V = T.gallery, W = T.well, cx = (V.x0 + V.x1) / 2, hw = (V.x1 - V.x0) / 2, SPR = V.y + V.high - hw, arc = (x) => W.z - Math.sqrt(W.r ** 2 - (x - W.x) ** 2), END = W.z - Math.sqrt(W.r ** 2 - hw ** 2);
const LONG = [1.02, 1.42, 1.18, 1.52, 0.94, 1.3, 1.1];   /* how long its salmon are: no two that swim together are of a size */
const BAYS = [66.2, 72.4, 78.6, 84.8, 91];   /* where its ribs stand */
export function gallery(k, C, out) {
  const Z = k.zone, z0 = T.R - 1.6, zr = V.z1 - V.slope, sill = V.low - 0.02; void out;
  C.of(K.FLOOR).quad([V.x0, V.y, zr], [V.x1, V.y, zr], [V.x1, V.y, z0], [V.x0, V.y, z0]);
  /* a strip of pale marble down its middle, and a border */
  C.of(K.PALE); for (const [a, b] of [[V.x0, V.x0 + 0.36], [V.x1 - 0.36, V.x1]]) C.quad([a, V.y + 0.012, zr], [b, V.y + 0.012, zr], [b, V.y + 0.012, z0], [a, V.y + 0.012, z0]);
  /* the steps out of the water */
  { const n = 14, d = V.slope / n, h = (V.y - V.low) / n; for (let i = 0; i < n; i++) { const a = zr + d * i, y = V.y - h * i; C.of(K.PALE).quad([V.x0, y - h, a], [V.x1, y - h, a], [V.x1, y, a], [V.x0, y, a], 0.6, 0.6, 0.95, 0.95); if (i < n - 1) C.of(i % 2 ? K.PALE : K.DARK).quad([V.x0, y - h, a + d], [V.x1, y - h, a + d], [V.x1, y - h, a], [V.x0, y - h, a]); } C.of(K.PALE).lay(14, 1, (u, v) => { const x = V.x0 + 2 * hw * u, a = V.z1 - d; return [x, V.low, a + (arc(x) - a) * v]; }); }
  /* its sides: dark slabs from the water's edge to the springing, a band of waves at eye height where the floor is level, the pale foot */
  const west = wall(C, V.x0, END, V.x0, z0, 1, 0, V.y, SPR, { band: SPR - 0.62, high: 0.5, foot: 0.42, cove: false }), east = wall(C, V.x1, END, V.x1, z0, -1, 0, V.y, SPR, { band: SPR - 0.62, high: 0.5, foot: 0.42, cove: false });
  for (const x of [V.x0, V.x1]) C.of(K.DARK, 1).quad([x, sill, END], [x, sill, zr], [x, V.y, zr], [x, V.y, END]);
  /* the barrel over it, to the well's own curve, and what closes the corners over its mouth */
  const X = (u, o = 0) => [cx - Math.cos(u * PI) * (hw - o), SPR + Math.sin(u * PI) * (hw - o)]; C.of(K.TILE).lay(14, 2, (u, v) => { const [x, y] = X(u); return [x, y, z0 + (arc(x) - z0) * v]; }, (u, v) => [1, u * hw * PI, v * (END - z0)]);
  C.of(K.PALE).lay(16, 1, (u, v) => { const [x, y] = X(u); return [x, v ? V.y + V.high + 0.02 : y, arc(x) + 0.03]; });
  /* its ribs, on half columns that stand out of the wall: solid ones */
  for (const z of BAYS) {
    C.of(K.PALE).lay(16, 1, (u, v) => [...X(u, 0.2), z - 0.3 + 0.6 * v]); for (const s of [-1, 1]) C.lay(16, 1, (u, v) => [...X(u, 0.2 * v), z + s * 0.3]); C.of(K.BRONZE).lay(16, 1, (u, v) => [...X(u, 0.22), z - 0.07 + 0.14 * v]);
    for (const x of [V.x0, V.x1]) { C.of(K.PALE).turned(x, z, V.y, [[0.42, 0, 0.75], [0.42, 0.26], [0.3, 0.36], [0.28, 0.5]], 14); C.of(K.TWIST).turned(x, z, V.y + 0.5, [[0.28, 0], [0.26, SPR - V.y - 1.0]], 14, 5, 0.9); C.of(K.BRONZE).turned(x, z, SPR - 0.5, [[0.27, 0], [0.33, 0.05], [0.3, 0.12], [0.44, 0.44], [0.44, 0.54], [0, 0.54]], 14); Z.circle(x, z, 0.4, V.y - 60, SPR + 0.1); }
  }
  /* over the way out to the landing a great shell fills the round of the arch, on a beam of waves: what one walks toward. It hangs clear of any head */
  { const z = BAYS[0], n = 15; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const g0 = PI * i / n, g1 = PI * (i + 1) / n; C.of(K.NACRE).lay(4, 4, (u, v) => { const a = g0 + (g1 - g0) * u, q = 0.34 + (hw - 0.5) * v; return [cx - Math.cos(a) * q, SPR + Math.sin(a) * q, z + s * (0.05 + 0.17 * v * Math.sin(u * PI))]; }, (u, v) => [0.42 + 0.5 * Math.sin(u * PI), -1, v * 1.5]); }
    C.of(K.BRONZE).turned(cx, z, SPR - 0.02, [[0.4, 0], [0.4, 0.2], [0.26, 0.36], [0, 0.42]], 16).box(cx, SPR - 0.22, z, hw - 0.2, 0.2, 0.24, 0, 0.8, true); C.of(K.WAVE); for (const s of [-1, 1]) C.quad([V.x0 + 0.2, SPR - 0.4, z + s * 0.25], [V.x1 - 0.2, SPR - 0.4, z + s * 0.25], [V.x1 - 0.2, SPR - 0.04, z + s * 0.25], [V.x0 + 0.2, SPR - 0.04, z + s * 0.25], 1, 1, 1, 1, [0, 0, 19, 1]); Z.box(cx, z, hw, 0.25, 0, SPR - 0.42, V.y + V.high + 0.3); }
  /* the end of the run: great salmon between the ribs, two and two, going out to the light with you */
  for (const [q, s] of [[west, 0], [east, 1]]) for (let i = 0; i < BAYS.length; i++) { const zb = BAYS[i], za = i + 1 < BAYS.length ? BAYS[i + 1] : 97.4, u = END - (za + zb) / 2, w = za - zb, tilt = i === BAYS.length - 1 ? 0.34 : 0.06; for (let j = 0; j < 2; j++) salmon(C, (a, b, o) => q(a, b, o + 0.02), u + (j - 0.5) * w * 0.42 + (s ? 0.3 : -0.2), V.y + 1.2 + (j ? 0.42 : -0.05) + ((i + s) % 2) * 0.16, LONG[(i * 2 + j + s * 5) % LONG.length], tilt, 0.05 + 0.012 * j, 1, true); shoalLines(C, q, u - w / 2 + 0.5, u + w / 2 - 0.5, V.y + 1.35); }
  for (const [x, z] of [[-16.4, 76], [-10.6, 90], [-17.4, 62.4], [1.6, 62.6]]) lights.push({ x, y: V.y + 1.65, z, warm: true });
}
const shoalLines = (C, q, u0, u1, y) => { for (const e of [-0.72, 0.1, 0.86]) C.of(K.LINE).lay(8, 1, (a, b) => { const t = u0 + (u1 - u0) * a; return q(t, y + e + 0.1 * Math.sin(t * 1.5 + e * 5) + (b - 0.5) * 0.036, 0.015); }); };

/* the far landing, and the steps from it into the water. Its front is fifty-six metres of wall over the hall's floor */
export function pier(k, C) {
  const Z = k.zone, P = T.pier, S = P.steps, F = T.FLOOR, back = T.R + T.inset, zs = P.z - S[2]; C.of(K.FLOOR).quad([P.x0, P.y, back], [P.x1, P.y, back], [P.x1, P.y, P.z], [P.x0, P.y, P.z]);
  const tall = (ax, az, bx, bz, nx, nz, up, seed, sense) => {
    const l = Math.hypot(bx - ax, bz - az), q = wall(C, ax, az, bx, bz, nx, nz, F, P.y, { band: 23.2, high: 1.6, foot: 1.1, cove: false }), n = Math.max(1, Math.round(l / 5.2));
    C.of(K.WAVE).quad(q(0, 41.2, 0.05), q(l, 41.2, 0.05), q(l, 42.8, 0.05), q(0, 42.8, 0.05), 1, 1, 1, 1, [0, 0, l / 1.52, 1]); C.of(K.PALE); for (const y of [41.05, 42.8, 58.9]) C.quad(q(0, y, 0.07), q(l, y, 0.07), q(l, y + (y > 58 ? 1.1 : 0.15), 0.07), q(0, y + (y > 58 ? 1.1 : 0.15), 0.07));
    for (let i = 0; i <= n; i++) { const u = Math.min(l - 0.35, Math.max(0.35, l * i / n)), o = 0.12, h = 0.34; for (const [y0, y1] of [[F, 23.08], [24.92, 41.05], [42.95, 58.9]]) C.of(K.PALE).quad(q(u - h, y0, o), q(u + h, y0, o), q(u + h, y1, o), q(u - h, y1, o)).quad(q(u - h, y0, 0), q(u - h, y0, o), q(u - h, y1, o), q(u - h, y1, 0), 0.7).quad(q(u + h, y0, 0), q(u + h, y0, o), q(u + h, y1, o), q(u + h, y1, 0), 0.7); }
    if (up) for (const [y0, y1, w] of [[6, 22, 1.8], [26, 40, 2.0], [44, 57.5, 2.2]]) for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const u = l * (i + 0.5) / n + ((j % 2) - 0.5) * 0.8, y = y0 + (y1 - y0) * (j + 0.5) / 3 + (i % 2) * 1.2; salmon(C, (a, b, o) => q(a, b, o + 0.02), u, y, w, PI / 2 + sense * 0.35 * ((i + j) % 2 ? 1 : 0.4), 0.06, 1); }
    void seed; return q;
  };
  tall(P.x0, P.z, S[0], P.z, 0, -1, true, 'a', -1); tall(S[1], P.z, P.x1, P.z, 0, -1, true, 'b', 1); tall(P.x1, P.z, P.x1, back, 1, 0, true, 'c', -1); tall(S[0], zs, S[1], zs, 0, -1, false, 'd', 1);
  for (const [x, s] of [[S[0], -1], [S[1], 1]]) { C.of(K.DARK, 1).quad([x, F, P.z], [x, F, zs], [x, S[3], zs], [x, P.y, P.z]); C.of(K.PALE).quad([x + s * 0.06, S[3] - 0.5, zs], [x + s * 0.06, P.y - 0.5, P.z], [x + s * 0.06, P.y, P.z], [x + s * 0.06, S[3], zs]); }
  { const n = 14, d = S[2] / n, h = (P.y - S[3]) / n; for (let i = 0; i < n; i++) { const a = P.z - d * i, y = P.y - h * i; C.of(K.PALE).quad([S[1], y - h, a], [S[0], y - h, a], [S[0], y, a], [S[1], y, a], 0.6, 0.6, 0.95, 0.95); C.of(i % 2 ? K.PALE : K.DARK).quad([S[0], y - h, a], [S[1], y - h, a], [S[1], y - h, a - d], [S[0], y - h, a - d]); } }
  /* the parapet: nobody comes up out of the water here but by the gate. Waves along both its sides, a pale rail over */
  const rail = (x0, z0, x1, z1) => { const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, X = Math.abs(x1 - x0) > Math.abs(z1 - z0), l = X ? x1 - x0 : z1 - z0, hx = X ? l / 2 : 0.2, hz = X ? 0.2 : l / 2, y = P.y; C.of(K.DARK, 1).box(mx, y + 1.25, mz, hx, 1.25, hz, 0, 0.8); C.of(K.PALE).box(mx, y + 2.6, mz, hx + (X ? 0 : 0.06), 0.1, hz + (X ? 0.06 : 0), 0, 0.85, true); C.box(mx, y + 0.16, mz, hx + (X ? 0 : 0.05), 0.16, hz + (X ? 0.05 : 0)); C.of(K.WAVE); for (const s of [-1, 1]) { const q = (u, v) => (X ? [x0 + l * u, y + v, mz + s * 0.225] : [mx + s * 0.225, y + v, z0 + l * u]); C.quad(q(0, 1.3), q(1, 1.3), q(1, 2.2), q(0, 2.2), 1, 1, 1, 1, [0, 0, l / 0.86, 1]); } Z.box(mx, mz, X ? hx : 0.25, X ? 0.25 : hz, 0, y - 1, y + 2.7); };
  rail(P.x0, P.z + 0.25, S[0], P.z + 0.25); rail(S[1], P.z + 0.25, P.x1, P.z + 0.25); rail(P.x1 - 0.25, P.z, P.x1 - 0.25, back);
}
void shoal;
