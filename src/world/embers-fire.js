/* global THREE */
/* The Crypt of Embers, its first piece: THE FIRE (Session 3618). Rooms 1 to 3: the iron door and its stair, the last fire,
   the ash hall; and the way to room 4, shut by a fall of rock (`shut: 'chimney'`: a later piece names it in `opens`).
   The numbers are `E` in embers.js. The walls are drawn round the ground that `floor` and `roof` give, from the same
   functions, so what is seen and what holds a body cannot differ. What stands on a floor is a collider of its own */
import { RoomMesher, light, wall, headAt, SURF, DAY } from './ironhaven-rooms-light.js';
import { Mesher } from './kit.js';
import { E, ID, isShut, shutGroup, ROOMSOF } from './embers.js';
import { flames } from './ironhaven-rooms-furnace-fire.js';

const PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), D = E.door, S = E.stair, F = E.fire, L = E.link, A = E.ash;
export const noise = (x, z) => 0.5 + 0.25 * (Math.sin(x * 1.31 + z * 0.67) + Math.sin(x * 0.53 - z * 1.73 + 2.1)) + 0.18 * Math.sin(x * 2.9 + z * 2.3 + 0.7) * Math.sin(z * 3.1 - x * 1.1);
/* ---------------- the ground and the roof ---------------- */
const stairY = (x) => E.top * clamp((S.x1 - x) / (S.x1 - S.x0), 0, 1);
const WAY = { x: 0, y: 0, w: S.hz * 2, h: S.h, rise: S.rise }, LINK = { x: 0, y: 0, w: L.hz * 2, h: L.h, rise: L.rise }, DOOR = { x: 0, y: 0, w: D.w, h: D.h, rise: D.rise };
const rho = (x, z) => { const ax = Math.abs(x), az = Math.abs(z), c = (F.hx + F.hz - F.cut) / Math.SQRT2; return Math.max(ax / F.hx, az / F.hz, (ax + az) / Math.SQRT2 / c); };
const dome = (r) => F.spring + F.rise * Math.sqrt(Math.max(0, 1 - r * r));
const half = (x) => (x < A.taper ? A.hz : A.hz + (A.end - A.hz) * (x - A.taper) / (A.x1 - A.taper));
const vault = (x, z) => { const w = half(x), k = 0.62 + 0.38 * (w - A.end) / (A.hz - A.end); return A.spring + A.rise * k * Math.sqrt(Math.max(0, 1 - (z / w) ** 2)); };
/* the ash: to the ankle, deeper at the walls, a long fall of it at the chapel's wall, none on the sill you come in by */
const g2 = (x, z, cx, cz, sx, sz) => Math.exp(-(((x - cx) / sx) ** 2 + ((z - cz) / sz) ** 2));
export function ashAt(x, z) {
  const w = half(x), n = noise(x, z), e = clamp((Math.abs(z) / w - 0.62) / 0.38, 0, 1), inK = clamp((x - A.x0 - 0.2) / 2.2, 0, 1);
  const at = A.hearth, clear = 1 - 0.75 * g2(x, z, at.x - 0.9, at.z, 1.7, 1.7);
  return Math.max(0.012, (0.13 + 0.09 * n * clear + e * e * (0.16 + 0.24 * n) * (x > A.taper ? 0.4 : 1)) * inK + 1.35 * g2(x, z, A.chapel, 6.1, 2.1, 1.35));
}
/* which of its places somewhere is in (`pad`: how far behind their walls still counts) */
function where(x, z, pad) {
  const az = Math.abs(z), ax = Math.abs(x);
  if (x >= D.x - pad && x < S.x1 && az <= S.hz + pad) return 'stair';
  if (Math.max(ax - F.hx, az - F.hz, (ax + az - F.hx - F.hz + F.cut) / Math.SQRT2) <= pad) return 'last';
  if (x >= L.x0 && x < L.x1 && az <= L.hz + pad) return 'link';
  if (x >= A.x0 - pad && x < A.x1 + pad && az <= half(Math.min(x, A.x1)) + pad && (x < A.x1 || az > L.hz)) return 'ash';
  return x >= A.x1 && x <= E.shut.x1 && az <= E.shut.hz + pad ? 'on' : null;
}
const mouth = (x, z) => { const q = F.grille; return !isShut('grille') && Math.abs(x) < q.hx && z > q.z0 && z < q.z1; };   /* open, the grille's mouth is no floor of this piece's */
function floor(x, z, pad = 0) { if (mouth(x, z)) return null; const w = where(x, z, pad); return !w ? null : w === 'stair' ? stairY(x) : w === 'ash' ? Math.max(0, ashAt(x, z) - A.ankle) : 0; }
function roof(x, z, pad = 0) { const w = where(x, z, pad); return w === 'stair' ? stairY(x) + headAt(WAY, z) : w === 'last' ? dome(rho(x, z)) : w === 'ash' ? vault(Math.min(x, A.x1), z) : headAt(LINK, z); }
/* ---------------- drawing ---------------- */
export const INK = { wall: 0x77736c, deep: 0x5e5b57, trim: 0x8f897d, floor: 0x6d6963, mono: 0x7f7a72, ash: 0x8d8a86, ash2: 0x787572, dark: 0x0b0b0d, iron: 0x26272b, rust: 0x4a3526, cloth: 0x8e8774, bone: 0xb0a68c };
/* a frame against a wall: u along it, y up, v out of it into the room; faces turned to the side they are told */
export function frame(M, o, ax, n) {
  const W = (p) => [o[0] + ax[0] * p[0] + n[0] * p[2], p[1], o[1] + ax[1] * p[0] + n[1] * p[2]];
  const K = { M, solid() {}, floor() {}, w: (u, v) => { const p = W([u, 0, v]); return [p[0], p[2]]; },
    Q(a, b, c, d, q, ka = 1, kb = 1, kc = 1, kd = 1) {
      const P = [a, b, c, d].map(W), e = (i, j) => [P[j][0] - P[i][0], P[j][1] - P[i][1], P[j][2] - P[i][2]], r = [ax[0] * q[0] + n[0] * q[2], q[1], ax[1] * q[0] + n[1] * q[2]];
      let u = e(0, 1), v = e(0, 3); if (Math.hypot(...u) < 1e-5) u = e(3, 2); if (Math.hypot(...v) < 1e-5) v = e(1, 2);
      const s = (u[1] * v[2] - u[2] * v[1]) * r[0] + (u[2] * v[0] - u[0] * v[2]) * r[1] + (u[0] * v[1] - u[1] * v[0]) * r[2];
      if (s >= 0) M.quad(P[0], P[1], P[2], P[3], ka, kb, kc, kd); else M.quad(P[1], P[0], P[3], P[2], kb, ka, kd, kc); return K;
    },
    /* a block standing out of the wall */
    B(u0, u1, y0, y1, v0, v1, f = 0.85) { const c = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], q = [[0, -1], [1, 0], [0, 1], [-1, 0]]; for (let i = 0; i < 4; i++) { if (!i) continue; const a = c[i], b = c[(i + 1) % 4]; K.Q([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [q[i][0], 0, q[i][1]], f, f, 1, 1); } K.Q([u0, y1, v0], [u1, y1, v0], [u1, y1, v1], [u0, y1, v1], [0, 1, 0]); K.Q([u0, y0, v0], [u1, y0, v0], [u1, y0, v1], [u0, y0, v1], [0, -1, 0], f, f, f, f); return K; } };
  return K;
}
/* an opening's ring of wedge stones, proud of the wall */
export function arch(K, w, y0 = 0, out = 0.1, deep = 0.34) {
  const n = 9, hs = headAt(w, w.x + w.w / 2 - 1e-4), pts = []; for (let i = 0; i <= n; i++) { const a = PI * (1 - i / n), u = w.x + Math.cos(a) * w.w / 2; const h = i === 0 || i === n ? hs : headAt(w, u); pts.push([w.x + (u - w.x) * 1.035, h + (i === 0 || i === n ? 0 : 0.05)]); }   /* (set back a finger from the opening's edge, whose curve is finer than theirs) */
  const cx = w.x, cy = hs - 0.2;
  for (let i = 0; i < n; i++) {
    const k = i === (n - 1) / 2, g = 0.012, d = k ? deep * 1.35 : deep, o = k ? out * 1.7 : out, p = pts[i], q = pts[i + 1], far = (m) => { const l = Math.hypot(m[0] - cx, m[1] - cy) || 1; return [m[0] + (m[0] - cx) / l * d, m[1] + (m[1] - cy) / l * d]; }, P = far(p), R = far(q);
    K.M.ink(INK.trim, SURF.block, 0.2); const a = [p[0] + g, p[1]], b = [q[0] - g, q[1]];
    K.Q([a[0], a[1], o], [b[0], b[1], o], [R[0], R[1], o], [P[0], P[1], o], [0, 0, 1]); K.Q([P[0], P[1], 0], [R[0], R[1], 0], [R[0], R[1], o], [P[0], P[1], o], [(P[0] + R[0]) / 2 - cx, 1, 0]); K.Q([a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], o], [a[0], a[1], o], [cx - (p[0] + q[0]) / 2, -1, 0], 0.6, 0.6, 0.8, 0.8);
    K.Q([p[0], p[1], 0], [P[0], P[1], 0], [P[0], P[1], o], [p[0], p[1], o], [-1, 0.2, 0], 0.8, 0.8, 0.9, 0.9); K.Q([q[0], q[1], 0], [R[0], R[1], 0], [R[0], R[1], o], [q[0], q[1], o], [1, 0.2, 0], 0.8, 0.8, 0.9, 0.9);
  }
  for (const s of [-1, 1]) { K.M.ink(INK.trim, SURF.block, 0.16); let y = y0; for (let i = 0; y < hs - 0.05; i++) { const h = Math.min(hs - y, 0.42), l = i % 2 ? deep : deep * 1.45, a = w.x + s * w.w / 2, b = a + s * l; K.B(Math.min(a, b), Math.max(a, b), y + 0.008, y + h - 0.008, 0, out * (i % 2 ? 0.8 : 1)); y += h; } }
}
/* one who was laid in the wall, or what was left with them: `w` the niche, its floor at w.y */
function laid(K, w, i) {
  const M = K.M, d = w.deep, R = () => M.rnd(), y = w.y;
  const lump = (u, h, v, a, b, c, ink, surf) => { M.ink(ink, surf, 0.1); const n = 6; for (let j = 0; j < n; j++) { const t = (k) => [Math.cos(k / n * 2 * PI) * c, Math.sin(k / n * 2 * PI) * b], [v0, h0] = t(j), [v1, h1] = t(j + 1); K.Q([u - a, h + h0 * 0.7, v + v0 * 0.7], [u + a, h + h0, v + v0], [u + a, h + h1, v + v1], [u - a, h + h1 * 0.7, v + v1 * 0.7], [0, h0 + h1, v0 + v1]); } M.ink(ink, surf, 0.1); for (const s of [-1, 1]) K.Q([u + s * a, h - b, v], [u + s * a, h, v + c], [u + s * a, h + b, v], [u + s * a, h, v - c], [s, 0, 0]); };
  if (w.w > 1.2) {
    if (i % 5 === 4) { for (let j = 0; j < 5; j++) lump(w.x + (R() - 0.5) * w.w * 0.8, y + 0.05, -d * 0.5 + (R() - 0.5) * 0.3, 0.16, 0.03, 0.03, INK.bone, SURF.plain); return; }   /* one that is empty, but for some bones */
    lump(w.x - 0.08, y + 0.17, -d * 0.52, w.w * 0.33, 0.17, 0.2, INK.cloth, SURF.cloth); lump(w.x + w.w * 0.36, y + 0.15, -d * 0.52, 0.12, 0.12, 0.12, INK.cloth, SURF.cloth); M.ink(0x5a4f3c, SURF.cloth, 0.05); for (const u of [-0.3, 0.05, 0.36]) lump(w.x + u, y + 0.18, -d * 0.52, 0.025, 0.2, 0.225, 0x574b38, SURF.cloth);
  } else { const h = 0.24 + 0.12 * R(); lump(w.x, y + 0.1, -d * 0.5, 0.12, 0.1, 0.12, INK.trim, SURF.plain); M.ink([0x6a5a48, 0x55504a, 0x71604a][i % 3], SURF.plain, 0.08); const [x, z] = K.w(w.x, -d * 0.5); M.drum(x, y, z, 0.1, 0.17, h * 0.6, 8, false).drum(x, y + h * 0.6, z, 0.17, 0.08, h * 0.4, 8, false).drum(x, y + h, z, 0.11, 0.09, 0.05, 8, true); }
}
export const niche = (K, w, i) => { K.M.ink(0x3b3936, SURF.stone, 0.1); K.Q([w.x - w.w / 2, w.y, -w.deep], [w.x + w.w / 2, w.y, -w.deep], [w.x + w.w / 2, w.y + w.h, -w.deep], [w.x - w.w / 2, w.y + w.h, -w.deep], [0, 0, 1], 0.6, 0.6, 0.5, 0.5); laid(K, w, i); K.M.ink(INK.trim, SURF.block, 0.12); K.B(w.x - w.w / 2 - 0.08, w.x + w.w / 2 + 0.08, w.y - 0.1, w.y - 0.005, 0, 0.07); };
/* a stone that binds: upright, a little leaning in toward its head, two bands of writing cut round it. The rows of the kit's
   writing are 1 / 2.8 m high, so a band is one row */
const ROW = 1 / 2.8;
export function binding(M, x, z, a, b, h, y0 = 0, rows = [4, 6]) {
  const at = (y) => 1 - 0.16 * (y - y0) / h, C = (y, k = 1) => { const p = at(y) * a * k, q = at(y) * b * k; return [[x - p, y, z - q], [x + p, y, z - q], [x + p, y, z + q], [x - p, y, z + q]]; };
  const ys = [y0 - 0.3, ...rows.flatMap((r) => [r * ROW, (r + 1) * ROW]).filter((y) => y > y0), y0 + h - 0.16];
  for (let k = 0; k + 1 < ys.length; k++) { const cut = rows.some((r) => Math.abs(ys[k] - r * ROW) < 1e-6), p = C(ys[k], cut ? 0.965 : 1), q = C(ys[k + 1], cut ? 0.965 : 1); M.ink(INK.mono, cut ? SURF.etched : SURF.block, 0.05); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; M.quad(p[j], p[i], q[i], q[j], k ? 1 : 0.7, k ? 1 : 0.7, 1, 1); } if (cut) { M.ink(INK.trim, SURF.block, 0.04); for (const y of [ys[k], ys[k + 1]]) { const u = C(y - 0.03, 1.03), v = C(y + 0.03, 1.03); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; M.quad(u[j], u[i], v[i], v[j]); } M.quad(v[3], v[2], v[1], v[0]); M.quad(u[0], u[1], u[2], u[3]); } } }
  const p = C(y0 + h - 0.16), q = C(y0 + h, 0.86); M.ink(INK.mono, SURF.block, 0.05); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; M.quad(p[j], p[i], q[i], q[j]); } M.quad(q[3], q[2], q[1], q[0]);
}
/* a lump of fallen rock: an eight-faced thing knocked about, always bulging */
export function boulder(M, x, y, z, r, ink = INK.wall) {
  const R = () => 0.72 + 0.5 * M.rnd(), t = M.rnd() * 6, P = (a, h, k) => [x + Math.cos(a + t) * k, y + h, z + Math.sin(a + t) * k], n = 6, lo = [], mid = [], hi = [];
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; lo.push(P(a, -r * 0.55, r * 0.55 * R())); mid.push(P(a + 0.3, r * (M.rnd() - 0.5) * 0.4, r * R())); hi.push(P(a + 0.1, r * 0.55 * R(), r * 0.6 * R())); }
  M.ink(ink, SURF.block, 0.22); for (let i = 0; i < n; i++) { const j = (i + 1) % n; M.quad(lo[j], lo[i], mid[i], mid[j], 0.6, 0.6, 0.9, 0.9); M.quad(mid[j], mid[i], hi[i], hi[j], 0.9, 0.9, 1, 1); M.tri(hi[j], hi[i], [x, y + r * 0.7, z]); }
}
/* a round hearth on its stone foot: a step, a drum with a band of writing, a bowl, its coals */
export function hearth(M, h, foot, high) {
  M.ink(INK.trim, SURF.block, 0.1).drum(h.x, 0, h.z, h.r + foot, h.r + foot * 0.86, 0.16, 16, true, 0.7);
  if (high) { const y = ROW, r = h.r * 0.74; M.ink(INK.mono, SURF.block, 0.06).drum(h.x, 0.16, h.z, r * 1.12, r, y - 0.16, 16, false); M.ink(INK.mono, SURF.etched, 0).drum(h.x, y, h.z, r, r, ROW, 16, false); M.ink(INK.mono, SURF.block, 0.06).drum(h.x, 2 * y, h.z, r, h.r * 1.12, h.y - 2 * y - 0.08, 16, false).drum(h.x, h.y - 0.08, h.z, h.r * 1.2, h.r * 1.2, 0.16, 16, false); }
  else { M.ink(INK.mono, SURF.block, 0.14); for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * 2 * PI, r = h.r * 1.06; M.box(h.x + Math.cos(a) * r, 0.3, h.z + Math.sin(a) * r, 0.2, 0.2 + 0.03 * M.rnd(), 0.265, -a, 0.8); } }
  const y = h.y + (high ? 0.08 : -0.02), n = 16; if (high) { M.ink(INK.mono, SURF.block, 0.06); for (let i = 0; i < n; i++) { const p = (k, r, yy) => [h.x + Math.cos(k / n * 2 * PI) * r, yy, h.z + Math.sin(k / n * 2 * PI) * r]; M.quad(p(i, h.r * 1.2, y), p(i, h.r * 0.96, y), p(i + 1, h.r * 0.96, y), p(i + 1, h.r * 1.2, y)); M.quad(p(i, h.r * 0.96, y), p(i, h.r * 0.9, y - 0.2), p(i + 1, h.r * 0.9, y - 0.2), p(i + 1, h.r * 0.96, y)); } }
  M.ink(0x1b1917, SURF.plain, 0.2).drum(h.x, y - 0.24, h.z, h.r * 0.94, h.r * 0.94, 0.05, 14, true); for (let i = 0; i < 26; i++) { const a = M.rnd() * 6.28, r = h.r * 0.75 * Math.sqrt(M.rnd()); boulder(M, h.x + Math.cos(a) * r, y - 0.13 + 0.05 * M.rnd(), h.z + Math.sin(a) * r, 0.08 + 0.05 * M.rnd(), 0x211c18); }
}
export const put = (M, name, room, lk, kit, day) => { const a = light(M, lk); if (day) for (let i = 0; i < a.length; i += 2) { a[i + 1] = a[i]; a[i] = 0; } /* `day`: what falls on it is the sky's, and needs no hearth */ const m = M.mesh(name); m.geometry.setAttribute('aLamp', new THREE.BufferAttribute(a, 2)); m.material = kit.stone(room); m.castShadow = false; m.receiveShadow = true; m.updateMatrix(); return m; };

function build(g, zone, kit) {
  const out = { fires: [], glows: [], spots: [] }, last = ROOMSOF.last, ash = ROOMSOF.ash;
  /* its walls, solid */
  kit.hold(D.x, -S.hz, D.x, S.hz, 0, 0); for (const s of [-1, 1]) for (const [x0, z0, x1, z1, ix] of [[D.x, S.hz, S.x1, S.hz, -14], [-F.hx, S.hz, -F.hx, 3.5, 0], [-F.hx, 3.5, -4, F.hz, 0], [-4, F.hz, 4, F.hz, 0], [4, F.hz, F.hx, 3.5, 0], [F.hx, 3.5, F.hx, L.hz, 0], [L.x0, L.hz, L.x1, L.hz, 8], [A.x0, L.hz, A.x0, A.hz, 20], [A.x0, A.hz, A.taper, A.hz, 20], [A.taper, A.hz, A.x1, A.end, 20], [A.x1, A.end, A.x1, L.hz, 20], [A.x1, L.hz, E.shut.x1, L.hz, 37]]) kit.hold(x0, s * z0, x1, s * z1, ix, 0);
  /* ================ [1] the iron door and the stair, and [2] the last fire: one stone, always lit ================ */
  {
    const M = new RoomMesher(3618, 0.95), I = frame(M, [0, 0], [1, 0], [0, 1]), Q = I.Q;
    /* the stair: treads worn hollow down their middle */
    const n = S.n, dx = (S.x1 - S.x0) / n, dy = E.top / n, zs = [-2, -1.35, -0.6, 0, 0.6, 1.35, 2], dip = (z, i) => 0.055 * (1 - (z / 2) ** 2) * (0.6 + 0.4 * noise(i, 3));
    for (let i = 0; i < n; i++) { const x = S.x0 + i * dx, y = E.top - i * dy; M.ink(i % 3 ? INK.floor : INK.trim, SURF.block, 0.12);
      for (let k = 0; k + 1 < zs.length; k++) { const a = zs[k], b = zs[k + 1], ya = y - dip(a, i), yb = y - dip(b, i), y1 = y - dy; Q([x - 0.03, ya, a], [x + dx, ya, a], [x + dx, yb, b], [x - 0.03, yb, b], [0, 1, 0], 0.8, 1, 1, 0.8); Q([x + dx, ya, a], [x + dx, yb, b], [x + dx, y1 - 0.06, b], [x + dx, y1 - 0.06, a], [1, 0, 0], 0.95, 0.95, 0.55, 0.55); } }
    M.ink(INK.floor, SURF.slab, 0.1); Q([D.x - 1.2, E.top, -2], [S.x0, E.top, -2], [S.x0, E.top, 2], [D.x - 1.2, E.top, 2], [0, 1, 0]);
    /* its two walls, with the first of the dead beside you as you go down */
    for (const s of [-1, 1]) {
      const K = frame(M, [0, s * S.hz], [1, 0], [0, -s]), spring = headAt(WAY, S.hz), wins = [];
      for (const [i, x] of [-15.6, -12.3, -9.0].entries()) wins.push({ x: x + (s > 0 ? 0.9 : 0), y: +(stairY(x) + (s > 0 ? 0.5 : 0.95) + (i ? 0 : 0.05)).toFixed(3), w: 1.75, h: 0.62, rise: 0.26, deep: 0.62, open: true });
      wall(K, { u0: D.x, u1: S.x1, lo: -0.1, top: (u) => stairY(u) + spring, at: [S.x0], wins, ink: [INK.wall, SURF.ruin, 0.1], trim: [INK.trim, SURF.block, 0.1], solid: false, foot: 0.7 }); wins.forEach((w, i) => niche(K, w, i + (s > 0 ? 3 : 0)));
    }
    /* the low vault that follows the steps down, on five ribs */
    const zz = []; for (let i = 0; i <= 12; i++) zz.push(-Math.cos(i / 12 * PI) * S.hz); const xs = [D.x, S.x0]; for (let i = 1; i <= 10; i++) xs.push(S.x0 + (S.x1 - S.x0) * i / 10);
    const crown = (x, z) => stairY(x) + headAt(WAY, z); M.ink(INK.deep, SURF.stone, 0.08);
    for (let i = 0; i + 1 < xs.length; i++) for (let k = 0; k < 12; k++) Q([xs[i], crown(xs[i], zz[k]), zz[k]], [xs[i + 1], crown(xs[i + 1], zz[k]), zz[k]], [xs[i + 1], crown(xs[i + 1], zz[k + 1]), zz[k + 1]], [xs[i], crown(xs[i], zz[k + 1]), zz[k + 1]], [0, -1, -(zz[k] + zz[k + 1]) * 0.4]);
    for (const x of [-18.5, -14.5, -10.5]) rib(M, Q, (z) => crown(x, z), S.hz, x, 0.42, 0.2, 12, false);
    /* the door, standing open on the last of the day */
    { const K = frame(M, [D.x, 0], [0, 1], [1, 0]), w = { ...DOOR, y: E.top, deep: 1.1, open: true }; wall(K, { u0: -2, u1: 2, lo: E.top - 0.1, top: (u) => crown(D.x, u) + 0.05, at: zz.slice(1, -1), wins: [w], ink: [INK.wall, SURF.ruin, 0.1], trim: [INK.trim, SURF.block, 0.1], solid: false }); arch(K, w, E.top);
      for (const s of [-1, 1]) { M.at(D.x + 0.02, E.top, s * 1.36, s * 0.13); M.ink(INK.iron, SURF.plain, 0.05).box(0.66, 1.24, s * 0.1, 0.64, 1.22, 0.045); M.ink(INK.rust, SURF.plain, 0.1); for (const y of [0.35, 1.25, 2.12]) M.box(0.64, y, s * 0.1 - s * 0.06, 0.62, 0.055, 0.02); for (let i = 0; i < 5; i++) for (const y of [0.35, 1.25, 2.12]) M.ink(0x3a3b40, SURF.plain, 0.1).box(0.14 + i * 0.25, y, s * 0.1 - s * 0.09, 0.022, 0.022, 0.02); M.at(0, 0, 0); zone.box(D.x + 0.68, s * 1.48, 0.66, 0.1, s * 0.13, E.top - 1, E.top + 2.5); } }
    /* [2]: the floor, with the grille's mouth left in it */
    const gr = F.grille, hw = (z) => (Math.abs(z) < F.hz - F.cut ? F.hx : F.hx - (Math.abs(z) - F.hz + F.cut)); const cuts = [-6, -5.2, -4.35, -3.5, -2.4, -1.2, 0, 1.2, 2.2, gr.z0, 3.5, 4.35, gr.z1, 6];
    for (let i = 0; i + 1 < cuts.length; i++) { const a = cuts[i], b = cuts[i + 1], ha = hw(a), hb = hw(b), row = (l0, l1, r0, r1) => { const m = Math.max(1, Math.round((r0 - l0) / 1.5)); for (let k = 0; k < m; k++) { const f = (p, q, t) => p + (q - p) * t; M.ink(M.rnd() < 0.25 ? INK.deep : INK.floor, SURF.block, 0.16); const c = f(l0, r0, k / m), d = f(l0, r0, (k + 1) / m), e = f(l1, r1, (k + 1) / m), h = f(l1, r1, k / m), j = 0.012; Q([c + j, 0, a + j], [d - j, 0, a + j], [e - j, 0, b - j], [h + j, 0, b - j], [0, 1, 0]); } }; if (a >= gr.z0 && b <= gr.z1) { row(-ha, -hb, -gr.hx, -gr.hx); row(gr.hx, gr.hx, ha, hb); } else row(-ha, -hb, ha, hb); }
    M.ink(INK.dark, SURF.plain, 0); for (const [a, b, c, d] of [[-6.5, 6.5, -6, gr.z0], [-6.5, -gr.hx, gr.z0, gr.z1], [gr.hx, 6.5, gr.z0, gr.z1], [-6.5, 6.5, gr.z1, 6]]) Q([a, -0.05, c], [b, -0.05, c], [b, -0.05, d], [a, -0.05, d], [0, 1, 0]);   /* what is seen in the joints */
    /* under the grille, while it is shut: the head of a straight stair, going away down to the east, under the hall. The piece that opens it draws the whole */
    if (isShut('grille')) { M.ink(INK.deep, SURF.stone, 0.1); const y = -3.4; Q([-1.1, 0, gr.z0], [1.1, 0, gr.z0], [1.1, y, gr.z0], [-1.1, y, gr.z0], [0, 0, 1], 0.8, 0.8, 0.2, 0.2); Q([-1.1, 0, gr.z1], [1.1, 0, gr.z1], [1.1, y, gr.z1], [-1.1, y, gr.z1], [0, 0, -1], 0.8, 0.8, 0.2, 0.2); Q([-1.1, 0, gr.z0], [-1.1, 0, gr.z1], [-1.1, y, gr.z1], [-1.1, y, gr.z0], [1, 0, 0], 0.8, 0.8, 0.2, 0.2);
      Q([1.1, 0, gr.z0], [1.1, 0, gr.z1], [1.1, -1.2, gr.z1], [1.1, -1.2, gr.z0], [-1, 0, 0], 0.8, 0.8, 0.5, 0.5); M.ink(INK.dark, SURF.plain, 0); Q([1.1, -1.2, gr.z0], [1.1, -1.2, gr.z1], [1.1, y, gr.z1], [1.1, y, gr.z0], [-1, 0, 0]);
      for (let i = 0; i < 7; i++) { const x = -1.1 + i * 0.31, yy = -0.55 - i * 0.34; M.ink(INK.floor, SURF.block, 0.1); Q([x, yy, gr.z0], [x + 0.33, yy, gr.z0], [x + 0.33, yy, gr.z1], [x, yy, gr.z1], [0, 1, 0], 0.7, 0.7, 0.7, 0.7); Q([x + 0.32, yy, gr.z0], [x + 0.32, yy, gr.z1], [x + 0.32, yy - 0.34, gr.z1], [x + 0.32, yy - 0.34, gr.z0], [1, 0, 0], 0.5, 0.5, 0.3, 0.3); }
      M.ink(INK.iron, SURF.plain, 0.1); for (let i = 0; i < 9; i++) M.box(-0.96 + i * 0.24, -0.03, (gr.z0 + gr.z1) / 2, 0.028, 0.028, (gr.z1 - gr.z0) / 2 + 0.06); M.ink(INK.rust, SURF.plain, 0.1); for (const z of [gr.z0 + 0.06, 3.8, 4.5, gr.z1 - 0.06]) M.box(0, -0.035, z, gr.hx + 0.08, 0.035, 0.05); for (const s of [-1, 1]) M.box(s * (gr.hx - 0.02), -0.03, 4.15, 0.05, 0.04, 1.1);
      M.ink(INK.iron, SURF.plain, 0.1).box(-0.86, 0.05, 4.15, 0.11, 0.06, 0.15).box(-0.86, 0.115, 4.15, 0.05, 0.02, 0.09); }
    /* its eight sides */
    const c = F.cut, V = [[-4, -6], [4, -6], [6.5, -3.5], [6.5, 3.5], [4, 6], [-4, 6], [-6.5, 3.5], [-6.5, -3.5]]; void c;
    for (let i = 0; i < 8; i++) {
      const a = V[i], b = V[(i + 1) % 8], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ax = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], K = frame(M, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ax, [-ax[1], ax[0]]), wins = [];
      if (i === 2) wins.push({ ...LINK, deep: 0.5, open: true }); else if (i === 6) wins.push({ ...WAY, deep: 0.5, open: true });
      else if (i % 2) { wins.push({ x: 0, y: 0.75, w: 1.9, h: 0.72, rise: 0.3, deep: 0.7, open: true }, { x: 0, y: 1.85, w: 1.9, h: 0.72, rise: 0.3, deep: 0.7, open: true }); }
      else for (const u of [-2.3, 0, 2.3]) wins.push({ x: u, y: u ? 1.05 : 0.7, w: u ? 0.8 : 1.5, h: u ? 1.0 : 1.75, rise: u ? 0.5 : 0.8, deep: 0.55, open: true });
      wall(K, { u0: -l / 2, u1: l / 2, lo: 0, top: F.spring, wins, ink: [INK.wall, SURF.ruin, 0.1], trim: [INK.trim, SURF.block, 0.1], solid: false });
      if (i === 2 || i === 6) arch(K, wins[0]); else wins.forEach((w, k) => niche(K, w, i % 2 ? k * 4 + i : k + i));
      M.ink(INK.trim, SURF.block, 0.08); for (const [y, v] of [[F.spring - 0.2, 0.16]]) K.B(-l / 2, l / 2, y, y + 0.2, 0, v);
      /* the web of the dome over this side, ring over ring */
      const st = (j) => Math.cos(j / 7 * PI / 2 * 0.94); for (let j = 0; j < 7; j++) { const p = st(j), q = st(j + 1), y0 = dome(p), y1 = dome(q); M.ink(INK.deep, SURF.stone, 0.1); Q([a[0] * p, y0, a[1] * p], [b[0] * p, y0, b[1] * p], [b[0] * q, y1, b[1] * q], [a[0] * q, y1, a[1] * q], [-(a[0] + b[0]), -6, -(a[1] + b[1])]); }
      /* and the rib at its corner, down to a stone that binds */
      const r = Math.hypot(...a), tx = -a[1] / r, tz = a[0] / r, hw2 = 0.17; for (let j = 0; j < 7; j++) { const p = st(j), q = st(j + 1), y0 = dome(p) - 0.2, y1 = dome(q) - 0.2, P = (k, y, s) => [a[0] * k + tx * hw2 * s, y, a[1] * k + tz * hw2 * s]; M.ink(INK.trim, SURF.block, 0.12); Q(P(p, y0, -1), P(p, y0, 1), P(q, y1, 1), P(q, y1, -1), [-a[0], -5, -a[1]]); for (const s of [-1, 1]) Q(P(p, y0, s), P(q, y1, s), P(q, y1 + 0.24, s), P(p, y0 + 0.24, s), [tx * s, 0, tz * s], 0.8, 0.8, 0.6, 0.6); }
      const bx = a[0] * 0.945, bz = a[1] * 0.945; binding(M, bx, bz, 0.3, 0.3, 2.85, 0, [2, 5]); zone.box(bx, bz, 0.29, 0.29, 0, -1, 2.9);
    }
    M.ink(INK.trim, SURF.block, 0.1).drum(0, 4.62, 0, 0.75, 0.86, 0.35, 8, false); M.ink(INK.dark, SURF.plain, 0); Q([-0.8, 4.96, -0.8], [0.8, 4.96, -0.8], [0.8, 4.96, 0.8], [-0.8, 4.96, 0.8], [0, -1, 0]);
    hearth(M, F.hearth, 0.55, false); zone.circle(0, 0, F.hearth.r + 0.32, -1, 0.55);
    /* the stand of torches: a trough of stone, iron over it, seven standing in it. And a bench worn by whoever kept the fire */
    { const s = F.stand; M.at(s.x, 0, s.z, PI / 4); M.ink(INK.trim, SURF.block, 0.08).box(0, 0.22, 0, 0.78, 0.22, 0.24); M.ink(INK.iron, SURF.plain, 0.1).box(0, 0.86, 0.12, 0.76, 0.022, 0.022).box(0, 0.86, -0.12, 0.76, 0.022, 0.022); for (const u of [-0.76, 0.76]) M.box(u, 0.64, 0, 0.03, 0.24, 0.14); for (let i = 0; i < 7; i++) { const u = -0.6 + i * 0.2, t = (M.rnd() - 0.5) * 0.12; M.ink(0x4a3320, SURF.wood, 0.1).box(u + t * 0.2, 0.78, 0, 0.018, 0.36, 0.018, t); M.ink(0x2a1a10, SURF.cloth, 0.1).box(u + t * 0.4, 1.18, 0, 0.04, 0.085, 0.04, t + 0.4); } M.at(0, 0, 0); zone.box(s.x, s.z, 0.8, 0.27, PI / 4, -1, 1.0); }
    for (const [x, z, a] of [[-3.7, -3.6, -PI / 4], [-3.7, 3.6, PI / 4]]) { M.at(x, 0, z, a + PI / 2); M.ink(INK.trim, SURF.block, 0.1).box(0, 0.38, 0, 0.24, 0.07, 0.85).box(0, 0.16, -0.55, 0.18, 0.16, 0.12).box(0, 0.16, 0.55, 0.18, 0.16, 0.12); M.at(0, 0, 0); zone.box(x, z, 0.24, 0.85, a + PI / 2, -1, 0.45); }
    /* the short way on */
    M.ink(INK.floor, SURF.slab, 0.1); Q([L.x0, 0, -L.hz], [L.x1, 0, -L.hz], [L.x1, 0, L.hz], [L.x0, 0, L.hz], [0, 1, 0]); passage(M, Q, L.x0 + 0.45, L.x1 - 0.45, LINK);
    const pane = { x: 0, y: E.top, w: D.w * 0.92, h: D.h, d: 0.9, o: [D.x, 0], ax: [0, 1], nm: [1, 0], gain: 1.7 }, occ = [[-6.9, 3, -6, -6.5, 9, 6], [-6.9, 0, -6, -6.4, 9, -2.05], [-6.9, 0, 2.05, -6.4, 9, 6], [6.45, 0, 1.35, 6.9, 5, 6], [6.45, 0, -6, 6.9, 5, -1.35], [6.45, 2.9, -2, 6.9, 5, 2]];
    const lamps = [{ x: 0, y: 1.5, z: 0, p: 2.5, reach: 12 }, { x: 0, y: 2.6, z: 0, p: 0.8, reach: 9 }]; g.add(put(M, ID + ':last', last, { lamps, panes: [pane], occ, base: [0.012, 0.0] }, kit));
    /* what is seen through the door: the sky over the heath, with nothing in it */
    { const y = E.top, x = D.x - 1.08, P = new THREE.BufferGeometry(); P.setAttribute('position', new THREE.Float32BufferAttribute([x, y - 0.1, -1.5, x, y - 0.1, 1.5, x, y + 2.9, 1.5, x, y + 2.9, -1.5], 3)); P.setIndex([0, 1, 2, 0, 2, 3]);
      const m = new THREE.Mesh(P, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uDay: { value: DAY.col } }, vertexShader: 'varying float vY; void main(){ vY = position.y - 6.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 uDay; varying float vY; void main(){ gl_FragColor = vec4(uDay * mix(vec3(0.13, 0.13, 0.09), vec3(0.72, 0.74, 0.76), smoothstep(0.55, 0.95, vY)), 1.0); }' })); m.name = ID + ':day'; g.add(m); }
    build.day = { x: D.x + 0.6, y: E.top + 1.9, z: 0, r: 0.5, reach: 13, color: [0.8, 0.88, 1.0], dark: 1 }; out.glows.push(build.day);
    g.add(flames([[0, 0.42, 0, 1.0, 1.25, 1], [0.32, 0.42, 0.22, 0.7, 0.85, 0.9], [-0.34, 0.42, 0.1, 0.65, 0.95, 0.9], [0.05, 0.42, -0.36, 0.7, 0.8, 0.9]], ID + ':last:flames'));
  }
  /* ================ [3] the ash hall ================ */
  {
    const M = new RoomMesher(3619, 1.05), I = frame(M, [0, 0], [1, 0], [0, 1]), Q = I.Q, mid = (x) => { let i = 0; A.piers.forEach((p, k) => { if (x > p) i = k + 1; }); return i; }; void mid;
    const zz = (w, n = 16) => { const o = []; for (let i = 0; i <= n; i++) o.push(-Math.cos(i / n * PI) * w); return o; };
    /* the vault */
    const xs = [10, 11.5, 13, 14.5, 16.3, 18.2, 20, 21.8, 23.7, 25.5, 27.3, 29.2, 31, 32, 33.3, 34.7, 36]; M.ink(INK.deep, SURF.stone, 0.08);
    for (let i = 0; i + 1 < xs.length; i++) { const a = zz(half(xs[i])), b = zz(half(xs[i + 1])); for (let k = 0; k < 16; k++) Q([xs[i], vault(xs[i], a[k]), a[k]], [xs[i + 1], vault(xs[i + 1], b[k]), b[k]], [xs[i + 1], vault(xs[i + 1], b[k + 1]), b[k + 1]], [xs[i], vault(xs[i], a[k + 1]), a[k + 1]], [0, -1, -(a[k] + a[k + 1]) * 0.2]); }
    /* the long walls: two rows of the dead, bay by bay; and in the south wall's third bay an arch that was walled up, with a fall of ash against it */
    const bays = [[12.1, 1.7], [17.25, 2.15], [22.75, 2.15], [28.25, 2.15]];
    for (const s of [-1, 1]) {
      const K = frame(M, [0, s * A.hz], [1, 0], [0, -s]), wins = [], shutArch = { x: A.chapel, y: 0, w: 3.0, h: 2.5, rise: 1.3, deep: 0.34, open: true };
      bays.forEach(([x, r], i) => { if (s > 0 && i === 2) { wins.push(shutArch); return; } for (const u of [-r / 2, r / 2]) wins.push({ x: x + u, y: 0.62, w: r * 0.88, h: 0.74, rise: 0.3, deep: 0.75, open: true, k: 1 }); for (const u of i % 2 ? [-1.35, 0, 1.35] : [-0.75, 0.75]) wins.push({ x: x + u, y: 1.72, w: 0.72, h: 0.72, rise: 0.36, deep: 0.5, open: true, k: 2 }); });
      wall(K, { u0: A.x0, u1: A.taper, lo: -0.1, top: A.spring + 0.02, wins, ink: [INK.wall, SURF.ruin, 0.1], trim: [INK.trim, SURF.block, 0.1], solid: false });
      wins.forEach((w, i) => { if (w !== shutArch) niche(K, w, i + (s > 0 ? 2 : 0)); });
      if (s > 0) { const w = shutArch; arch(K, w); M.ink(0x6a6660, SURF.stone, 0.14); K.Q([w.x - 1.5, -0.1, -0.34], [w.x + 1.5, -0.1, -0.34], [w.x + 1.5, 2.6, -0.34], [w.x - 1.5, 2.6, -0.34], [0, 0, 1], 0.8, 0.8, 1, 1); for (let i = 0; i < 9; i++) { const [x, z] = K.w(w.x - 1.2 + 2.4 * M.rnd(), -0.25); boulder(M, x, 0.9 + 1.0 * M.rnd(), z, 0.14 + 0.1 * M.rnd()); } M.ink(INK.dark, SURF.plain, 0); K.Q([w.x - 0.16, 1.62, -0.33], [w.x + 0.24, 1.6, -0.33], [w.x + 0.2, 1.84, -0.33], [w.x - 0.1, 1.88, -0.33], [0, 0, 1]); }   /* a gap a hand could go in at: the draught goes in by it */
      M.ink(INK.trim, SURF.block, 0.08); K.B(A.x0, A.taper, A.spring - 0.16, A.spring + 0.04, 0, 0.14);
      /* and the two sides that close in behind the hearth */
      const l = Math.hypot(4, 3.4), N = frame(M, [34, s * 4.3], [4 / l, -s * 3.4 / l], [-3.4 / l, -s * 4 / l]), w = [{ x: 0, y: 0.75, w: 1.9, h: 1.5, rise: 0.9, deep: 0.6, open: true }];
      wall(N, { u0: -l / 2, u1: l / 2, lo: -0.1, top: A.spring + 0.02, wins: w, ink: [INK.wall, SURF.ruin, 0.1], trim: [INK.trim, SURF.block, 0.1], solid: false }); niche(N, { ...w[0] }, 1); arch(N, w[0], 0.75, 0.08, 0.22);
    }
    /* the stones that bind, and the ribs that go over from each to its fellow, a line of writing along each */
    for (const x of A.piers) { for (const s of [-1, 1]) { const z = s * (A.hz - 0.42); binding(M, x, z, 0.5, 0.46, 2.95); zone.box(x, z, 0.5, 0.46, 0, -1, 3); } rib(M, Q, (z) => vault(x, z), A.hz, x, 0.62, 0.3, 16, true); }
    /* its two ends */
    { const K = frame(M, [A.x0, 0], [0, 1], [1, 0]), w = { ...LINK, deep: 0.45, open: true }, us = zz(A.hz); wall(K, { u0: -A.hz, u1: A.hz, lo: -0.1, top: (u) => vault(A.x0, u) + 0.02, at: us.slice(1, -1), wins: [w], ink: [INK.wall, SURF.ruin, 0.1], trim: [INK.trim, SURF.block, 0.1], solid: false }); arch(K, w, 0, 0.12, 0.42);
      const e = frame(M, [A.x1, 0], [0, 1], [-1, 0]), v = { ...LINK, deep: 0.45, open: true }, ue = zz(A.end); wall(e, { u0: -A.end, u1: A.end, lo: -0.1, top: (u) => vault(A.x1 - 0.01, u) + 0.02, at: ue.slice(1, -1), wins: [v], ink: [INK.wall, SURF.ruin, 0.1], trim: [INK.trim, SURF.block, 0.1], solid: false }); arch(e, v, 0, 0.12, 0.42); }
    M.ink(INK.floor, SURF.slab, 0.1); Q([A.x1 - 0.1, 0, -L.hz], [E.shut.x1, 0, -L.hz], [E.shut.x1, 0, L.hz], [A.x1 - 0.1, 0, L.hz], [0, 1, 0]); passage(M, Q, A.x1 + 0.4, E.shut.x1, LINK);
    /* the ash */
    { const st = 0.5; for (let x = A.x0; x < A.x1 - 1e-6; x += st) { const n = 24, w0 = half(x), w1 = half(x + st); for (let k = 0; k < n; k++) { const p = (X, w, t) => { const z = -w + 2 * w * t; return [X, ashAt(X, z), z]; }; M.ink(INK.ash, SURF.plain, 0); const a = p(x, w0, k / n), b = p(x + st, w1, k / n), c = p(x + st, w1, (k + 1) / n), d = p(x, w0, (k + 1) / n), s = (q) => (0.7 + 0.75 * clamp(q[1] - 0.05, 0, 0.4)) * (0.8 + 0.3 * noise(q[0] * 1.9 + 3, q[2] * 1.7)); Q(a, b, c, d, [0, 1, 0], s(a), s(b), s(c), s(d)); } } }
    /* what sticks up out of it: broken stone, bones */
    for (let i = 0; i < 34; i++) { const x = 12 + 21 * M.rnd(), s = M.rnd() < 0.5 ? -1 : 1, z = s * (3.2 + 2.3 * M.rnd()); if (A.piers.some((q) => Math.abs(x - q) < 0.8) || Math.abs(z) > half(x) - 0.4) continue; const y = ashAt(x, z); if (i % 3) boulder(M, x, y - 0.03, z, 0.09 + 0.12 * M.rnd()); else { M.ink(INK.bone, SURF.plain, 0.1).log(x, y + 0.01, z, 0.022, 0.16 + 0.08 * M.rnd(), 5, M.rnd() * 6); if (i % 6 === 0) boulder(M, x + 0.3, y + 0.04, z, 0.095, INK.bone); } }
    hearth(M, A.hearth, 0.62, true); zone.circle(A.hearth.x, A.hearth.z, A.hearth.r + 0.18, -1, 1.1);
    const H = A.hearth, lamps = [{ x: H.x, y: 2.1, z: H.z, p: 7.5, reach: 24 }]; for (const x of A.piers) for (const s of [-1, 1]) lamps.push({ x, y: 2.5, z: s * 4.6, p: 0.9, reach: 8 }); lamps.push({ x: 21, y: 3.0, z: 0, p: 2.2, reach: 14 }, { x: 13, y: 2.8, z: 0, p: 1.5, reach: 10 });
    const occ = A.piers.flatMap((x) => [-1, 1].map((s) => [x - 0.42, -1, s * 5.58 - 0.38, x + 0.42, 2.9, s * 5.58 + 0.38])); g.add(put(M, ID + ':ash', ash, { lamps, panes: [], occ, base: [0.03, 0] }, kit));
    /* the way on, shut */
    const N = new RoomMesher(3620, 0); for (const [x, y, z, r] of [[36.0, 0.35, -0.7, 0.85], [36.1, 0.4, 0.75, 0.8], [35.4, 0.25, 0.05, 0.6], [36.2, 1.15, 0, 0.9], [36.3, 1.3, -1.0, 0.65], [36.3, 1.35, 0.95, 0.62], [36.3, 2.0, -0.5, 0.7], [36.35, 2.1, 0.5, 0.75], [36.4, 2.65, 0, 0.7], [36.5, 2.5, -1.0, 0.5], [36.5, 2.5, 1.0, 0.5], [35.2, 0.12, -1.0, 0.38], [35.1, 0.1, 1.05, 0.34], [34.8, 0.1, 0.35, 0.24], [34.7, 0.12, -0.5, 0.2], [36.9, 0.8, 0, 1.2], [37, 1.9, 0, 1.1]]) boulder(N, x, y, z, r, INK.mono);
    const block = put(N, ID + ':fall', ash, { lamps: [{ x: H.x, y: 2.1, z: H.z, p: 3.4, reach: 17 }], panes: [], occ: [], base: [0.03, 0] }, kit); shutGroup('chimney').add(block);
    const fl = flames([[H.x, H.y - 0.02, H.z, 0.85, 1.35, 1], [H.x + 0.24, H.y - 0.02, H.z + 0.2, 0.6, 0.9, 0.9], [H.x - 0.25, H.y - 0.02, H.z + 0.06, 0.6, 1.0, 0.9], [H.x, H.y - 0.02, H.z - 0.27, 0.6, 0.85, 0.9]], ID + ':ash:flames'); fl.visible = false; ash.flames = fl; g.add(fl);
  }
  return out;
}
/* an arch across a vault at `x`: its underside `d` below the vault, `w` wide; `cut`: a line of writing along it */
export function rib(M, Q, top, hz, x, w, d, n, cut) {
  const pts = []; for (let i = 0; i <= n; i++) { const z = -Math.cos(i / n * PI) * hz, k = (hz - d) / hz; pts.push([z * k, top(z) - (i === 0 || i === n ? 0 : d * Math.sin(i / n * PI)), z, top(z)]); }
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[i + 1], nn = [0, -1, -(a[0] + b[0]) * 0.15], S0 = x - w / 2, S1 = x + w / 2; M.ink(INK.trim, SURF.block, 0.14);
    if (cut) { const c0 = Math.round(x / ROW) * ROW - ROW / 2 + ROW / 2, r0 = Math.max(S0 + 0.05, c0 - ROW / 2), r1 = Math.min(S1 - 0.05, r0 + ROW); for (const [p, q, s] of [[S0, r0, 0], [r0, r1, 1], [r1, S1, 0]]) { M.ink(INK.trim, s ? SURF.etched : SURF.block, s ? 0 : 0.14); Q([p, a[1], a[0]], [q, a[1], a[0]], [q, b[1], b[0]], [p, b[1], b[0]], nn); } M.ink(INK.trim, SURF.block, 0.14); }
    else Q([S0, a[1], a[0]], [S1, a[1], a[0]], [S1, b[1], b[0]], [S0, b[1], b[0]], nn);
    for (const [X, s] of [[S0, -1], [S1, 1]]) Q([X, a[1], a[0]], [X, b[1], b[0]], [X, b[3] + 0.05, b[2]], [X, a[3] + 0.05, a[2]], [s, 0, 0], 1, 1, 0.7, 0.7); }
}
function passage(M, Q, x0, x1, w) {
  const hz = w.w / 2, n = 10, zz = []; for (let i = 0; i <= n; i++) zz.push(-Math.cos(i / n * PI) * hz); const hs = headAt(w, hz); M.ink(INK.wall, SURF.ruin, 0.1);
  for (const s of [-1, 1]) Q([x0, -0.1, s * hz], [x1, -0.1, s * hz], [x1, hs, s * hz], [x0, hs, s * hz], [0, 0, -s], 0.7, 0.7, 1, 1);
  M.ink(INK.deep, SURF.stone, 0.08); for (let i = 0; i < n; i++) Q([x0, headAt(w, zz[i]), zz[i]], [x1, headAt(w, zz[i]), zz[i]], [x1, headAt(w, zz[i + 1]), zz[i + 1]], [x0, headAt(w, zz[i + 1]), zz[i + 1]], [0, -1, -(zz[i] + zz[i + 1])]);
}
void Mesher;

export const FIRE = {
  id: 'fire', floor, roof, build,
  rooms: [
    { id: 'last', box: [D.x, L.x1, -6.6, 6.6], hearth: { ...F.hearth, always: true } },
    { id: 'ash', box: [A.x0, E.shut.x1, -6.6, 6.6], hearth: { ...A.hearth }, dead: A.dead },
  ],
  draughts: [A.draught],
  shut: [{ id: 'chimney', hold: (kit) => kit.hold(E.shut.x0, -A.end, E.shut.x0, A.end, 20, 0) }, { id: 'grille', hold: () => {} }],
  step: (x) => (x > A.x0 + 0.8 && x < A.x1 ? 'step_ash' : null),
  plan: [[D.x, -S.hz, S.x1, S.hz], [-F.hx, -F.hz + 1.2, F.hx, F.hz - 1.2], [-4, -F.hz, 4, F.hz], [L.x0, -L.hz, L.x1, L.hz], [A.x0, -A.hz, 33, A.hz], [33, -4.2, A.x1, 4.2]],
  /* the day at the door dims with the hour */
  tick() { const d = build.day; if (!d) return; d.color[0] = 0.12 + 0.8 * DAY.col.x; d.color[1] = 0.14 + 0.8 * DAY.col.y; d.color[2] = 0.18 + 0.82 * DAY.col.z; d.r = 0.12 + 0.5 * DAY.k; },
  jumps: ({ S: s, seasoned }) => {
    void s; const kit = (torch) => { seasoned(); EMBER_KIT(torch); };
    return {
      'ironhaven-embers': { name: 'The Crypt of Embers: its door', what: 'By day on the heath east of the road, in the old paved court before the iron door in the mound. It opens now. A stair goes down out of the daylight to a room where one fire still burns, with torches standing by it; past that is a long dark hall of ash, and what lies in it gets up again until its own fire is lit. A torch is in your bag, and a bow and a staff. This is the first part of the dungeon: beyond the hall the way is shut by fallen rock.', hour: 16.6, zone: 'ironhaven', say: 'Go in at the iron door. A torch is in your bag.', at: [521.6, 640.6, -Math.PI / 2 + 0.1], setup() { kit(false); } },
      'ironhaven-embers-ash': { name: 'The Crypt of Embers: the ash hall', what: 'Just inside the long hall of ash, a torch in your hand. The hall’s own fire is out: it stands on a stone foot at the far end, a thread of smoke over it. Whoever you put down gets up again after eight seconds until it burns. Fight your way to it, or run for it, and stand holding your torch to it until it catches: a blow that lands breaks it. Dying here begins it again.', hour: 16.6, zone: ID, say: 'The fire at the far end is out. Light it with your torch.', at: [10.9, 0, -Math.PI / 2], y: 0, setup() { kit(true); } },
    };
  },
};
/* what a jump-in's character carries, given by game/embers.js (this file changes nothing of the player's) */
let EMBER_KIT = () => {}; export const outfit = (fn) => { EMBER_KIT = fn; };
/* and for a later piece's: a torch in the hand, and the hearths of the rooms before it burning, their dead laid */
export const ready = (lit = []) => EMBER_KIT(true, lit);
