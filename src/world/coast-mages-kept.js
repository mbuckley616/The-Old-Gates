/* global THREE */
/* What the mages have hung up and left lying (Session 3731), for the three rooms of the court: blue hangings, slates and
   papers with diagrams on them, a chair with a coat over its back, cups, candle ends, chalk on the floor. They are away, not
   gone. The diagrams are figures and nothing else: not a letter, not a numeral, nothing that could be read as saying something */
import { P, TAU, HUE, lerp, yawOf } from './coast-mages-rooms-kit.js';
import { RoomMesher, surface, finish, SURF } from './ironhaven-rooms-light.js';

/* ---------------- one sheet of drawings: three hangings, four slates, four papers ---------------- */
const SIZE = 1024, CELL = {}; for (let k = 0; k < 3; k++) CELL['cloth' + k] = [k * 172, 0, 164, 660]; for (let k = 0; k < 4; k++) { CELL['slate' + k] = [520 + (k % 2) * 252, (k >> 1) * 332, 244, 322]; CELL['paper' + k] = [k * 256, 672, 248, 346]; }
let sheet = null;
function drawn() {
  if (sheet) return sheet; const cv = document.createElement('canvas'); cv.width = cv.height = SIZE; const c = cv.getContext('2d'); let sd = 3731; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const ring = (x, y, r, a = 0, b = TAU) => { c.beginPath(); c.arc(x, y, Math.max(0.5, r), a, b); c.stroke(); }, line = (...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); }, dot = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const poly = (x, y, r, n, t = 0) => line(...Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(t + i / n * TAU) * r, y + Math.sin(t + i / n * TAU) * r]).flat()), oval = (x, y, a, b, t) => { c.beginPath(); c.ellipse(x, y, a, b, t, 0, TAU); c.stroke(); };
  const FIG = [
    (x, y, r) => { for (const k of [1, 0.78, 0.5, 0.22]) ring(x, y, r * k); for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, q = i % 3 ? 0.93 : 0.86; line(x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a) * r * q, y + Math.sin(a) * r * q); } poly(x, y, r * 0.78, 3, -TAU / 4); poly(x, y, r * 0.78, 3, TAU / 4); dot(x, y, r * 0.05); },
    (x, y, r) => { for (let i = 0; i < 4; i++) oval(x, y, r, r * (0.3 + i * 0.12), i * 0.6); dot(x, y, r * 0.12); for (let i = 0; i < 4; i++) { const a = 1 + i * 1.7; dot(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.5, r * 0.05); } ring(x, y, r); },
    (x, y, r) => { for (let i = 0; i < 6; i++) ring(x + Math.cos(i / 6 * TAU) * r * 0.5, y + Math.sin(i / 6 * TAU) * r * 0.5, r * 0.5); ring(x, y, r); ring(x, y, r * 0.5); poly(x, y, r, 6); },
    (x, y, r) => { for (let i = 0; i < 7; i++) { c.beginPath(); for (let k = 0; k <= 40; k++) { const u = k / 40 * 2 - 1, v = (i - 3) * r * 0.26 + Math.sin(u * 7 + i * 0.7) * r * 0.09 * (1 - Math.abs(u)); c[k ? 'lineTo' : 'moveTo'](x + u * r, y + v); } c.stroke(); } line(x, y - r, x, y + r); ring(x, y, r * 0.42); },
    (x, y, r) => { line(x - r, y + r * 0.8, x + r, y + r * 0.8); line(x - r * 0.8, y + r * 0.8, x + r * 0.1, y - r * 0.9, x + r * 0.9, y + r * 0.8); ring(x + r * 0.1, y - r * 0.9, r * 0.35, 0.8, 2.3); line(x + r * 0.1, y - r * 0.9, x + r * 0.1, y + r * 0.8); for (let i = 1; i < 5; i++) line(x + r * 0.1 - i * r * 0.18, y + r * 0.8 - (5 - i) * r * 0.03, x + r * 0.1 + i * r * 0.16, y + r * 0.8 - (5 - i) * r * 0.03 - r * 0.3); },
    (x, y, r) => { c.beginPath(); for (let k = 0; k <= 160; k++) { const a = k / 160 * TAU * 3.5, q = r * k / 160; c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } c.stroke(); ring(x, y, r); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; line(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r); } },
  ];
  const moons = (x, y, r, n, g) => { for (let i = 0; i < n; i++) { const q = x + (i - (n - 1) / 2) * g; ring(q, y, r); c.save(); c.beginPath(); c.arc(q, y, r, 0, TAU); c.clip(); dot(q + (i / (n - 1) * 2 - 1) * r * 2, y, r); c.restore(); } };
  for (let k = 0; k < 3; k++) { const [x, y, w, h] = CELL['cloth' + k], m = x + w / 2; c.fillStyle = ['#24405e', '#1f4a52', '#2b3558'][k]; c.fillRect(x, y, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},0.03)`; c.fillRect(x + R() * w, y + R() * h, 2, 14); } c.strokeStyle = c.fillStyle = '#c79a4c'; c.lineWidth = 4; c.strokeRect(x + 9, y + 9, w - 18, h - 18); c.lineWidth = 1.5; c.strokeRect(x + 16, y + 16, w - 32, h - 32); c.lineWidth = 2.6; FIG[k * 2](m, y + 120, 58); FIG[(k * 2 + 1) % 6](m, y + 520, 54); moons(m, y + 222, 8, 5, 24); for (let i = 0; i < 3; i++) { ring(m, y + 330, 20 + i * 14, i, i + 4.2); dot(m + Math.cos(i + 4.2) * (20 + i * 14), y + 330 + Math.sin(i + 4.2) * (20 + i * 14), 5); } line(m, y + 384, m, y + 450); moons(m, y + 424, 8, 3, 34); }
  for (let k = 0; k < 4; k++) { const [x, y, w, h] = CELL['slate' + k]; c.fillStyle = '#2a3133'; c.fillRect(x, y, w, h); for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(200,210,210,0.035)'; c.save(); c.translate(x + 30 + R() * (w - 60), y + 30 + R() * (h - 60)); c.rotate(R() * 3); c.fillRect(-25, -8, 50, 16); c.restore(); } c.strokeStyle = c.fillStyle = 'rgba(226,230,222,0.82)'; c.lineWidth = 2.2; FIG[(k * 2 + 3) % 6](x + w * 0.46, y + h * 0.36, 68); FIG[(k + 4) % 6](x + w * 0.74, y + h * 0.8, 34); for (let i = 0; i < 4; i++) line(x + 26, y + h * 0.7 + i * 17, x + 60 + R() * 60, y + h * 0.7 + i * 17 - 4 + R() * 8); }
  for (let k = 0; k < 4; k++) { const [x, y, w, h] = CELL['paper' + k]; c.fillStyle = ['#d8c9a0', '#dfd3b0', '#d2c196', '#dccda6'][k]; c.fillRect(x, y, w, h); for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(120,85,40,0.03)'; dot(x + 20 + R() * (w - 40), y + 20 + R() * (h - 40), 4 + R() * 16); } c.strokeStyle = c.fillStyle = 'rgba(58,44,34,0.85)'; c.lineWidth = 1.7; FIG[(k + 1) % 6](x + w / 2, y + 130, 84); c.strokeStyle = c.fillStyle = 'rgba(134,52,34,0.8)'; FIG[(k + 3) % 6](x + w * 0.28, y + 274, 40); c.strokeStyle = c.fillStyle = 'rgba(48,74,96,0.85)'; moons(x + w * 0.68, y + 262, 9, 4, 25); line(x + w * 0.54, y + 300, x + w * 0.86, y + 292); }
  const t = new THREE.CanvasTexture(cv); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (sheet = t);
}
/* a room's drawings, all in one mesh. `on(corners, cell)`: the face's corners as one looks at it, from its lower left, round */
export class Drawings {
  constructor() { this.M = new RoomMesher(5, 0); this.uv = []; }
  on(a, b, c, d, cell, v0 = 0, v1 = 1) { const [x, y, w, h] = CELL[cell], u = (s, v) => [(x + 1 + s * (w - 2)) / SIZE, (y + 1 + v * (h - 2)) / SIZE], [A, B, C, D] = [u(0, v1), u(1, v1), u(1, v0), u(0, v0)]; this.M.ink(0xffffff, SURF.plain, 0).quad(a, b, c, d); this.uv.push(...A, ...B, ...C, ...A, ...C, ...D); return this; }
  done(name, Lk) { const mat = surface('mages-drawn'); mat.map = drawn(); const m = finish(this.M, name, Lk, mat); m.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); m.receiveShadow = true; return m; }
}
/* a place on the wall at angle `a`, `o` off a wall that stands at `r`: u to the right as one looks at it, v up */
const spot = (a, r) => (u, y, o) => { const c = Math.cos(a), s = Math.sin(a); return [c * (r - o) - s * u, y, s * (r - o) + c * u]; };
/* a hanging on its rod, its cloth a little off the wall and not quite flat */
export function hanging(R, D, a, r, y0, y1, w, k) {
  const q = spot(a, r), n = 7, o = (t) => 0.05 + 0.035 * Math.sin(t * 5 + k) * t; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, ya = lerp(y1, y0, t1), yb = lerp(y1, y0, t0); D.on(q(-w / 2, ya, o(t1)), q(w / 2, ya, o(t1 + 0.12)), q(w / 2, yb, o(t0 + 0.12)), q(-w / 2, yb, o(t0)), 'cloth' + k % 3, t0, t1); }
  R.ink(HUE.brass).tube(q(-w / 2 - 0.09, y1 + 0.02, 0.06), q(w / 2 + 0.09, y1 + 0.02, 0.06), 0.022, 0.022, 6); for (const s of [-1, 1]) { const b = q(s * (w / 2 + 0.1), y1 + 0.02, 0.06); R.ball(b[0], b[1], b[2], 0.04, 6, 4); } R.ink(HUE.wood).tube(q(-w / 2, y0, o(1)), q(w / 2, y0, o(1.1)), 0.02, 0.02, 5);
}
/* a slate or a paper in a frame */
export function framed(R, D, a, r, y0, y1, w, cell, hue = HUE.wood) {
  const q = spot(a, r), h = w / 2, e = 0.055, F = 0.05; D.on(q(-h, y0, 0.03), q(h, y0, 0.03), q(h, y1, 0.03), q(-h, y1, 0.03), cell); R.ink(hue, SURF.wood, 0.05); const m = (y0 + y1) / 2, box = (u, y, hx, hy) => { const c = q(u, y, F / 2); R.M.box(c[0], c[1], c[2], hx, hy, F / 2 + 0.01, yawOf(a), 1); };
  box(0, y1 + e / 2, h + e, e / 2 + 0.01); box(0, y0 - e / 2, h + e, e / 2 + 0.01); for (const s of [-1, 1]) box(s * (h + e / 2), m, e / 2 + 0.005, (y1 - y0) / 2);
}
/* a tall shallow panel set in the wall: its frame stands out, its field is a shade off the wall's */
export function panel(R, a, r, y0, y1, w, field = 0xc9d0cc, bead = HUE.light) {
  const q = spot(a, r), h = w / 2, f = (u0, u1, v0, v1, o, hue) => { R.ink(hue, SURF.plain, 0.02); R.K.Q(q(u0, v0, o), q(u1, v0, o), q(u1, v1, o), q(u0, v1, o), [-Math.cos(a), 0, -Math.sin(a)], 0.95, 0.95, 1, 1); }, box = (u, y, hx, hy) => { const c = q(u, y, 0.02); R.ink(bead, SURF.plain, 0.02); R.M.box(c[0], c[1], c[2], hx, hy, 0.025, yawOf(a), 1); };
  f(-h, h, y0, y1, 0.008, field); for (const y of [y0, y1]) box(0, y, h + 0.03, 0.03); for (const s of [-1, 1]) box(s * h, (y0 + y1) / 2, 0.03, (y1 - y0) / 2);
}

/* ---------------- small things: each at x, y, z, turned by `t` ---------------- */
const at = (R, x, y, z, t, fn) => { R.K.in(x, y, z, t, fn); };
/* a chair, its seat toward +z; with a coat over its back */
export function chair(R, x, y, z, t, coat = 0) {
  at(R, x, y, z, t, (K) => { R.ink(HUE.wood, SURF.wood, 0.06); for (const u of [-1, 1]) { K.B(u * 0.2 - 0.022, u * 0.2 + 0.022, 0, 0.45, 0.16, 0.204, 0.8); K.B(u * 0.2 - 0.022, u * 0.2 + 0.022, 0, 1.02, -0.22, -0.176, 0.8); } K.B(-0.24, 0.24, 0.43, 0.47, -0.23, 0.23, 1); for (const v of [0.62, 0.78, 0.94]) K.B(-0.18, 0.18, v, v + 0.06, -0.21, -0.185, 1); K.solid(-0.24, 0.24, 0, 0.9, -0.23, 0.23);
    if (coat) { R.ink(coat, SURF.cloth, 0.06); const s = R.M.cell; R.M.cell = 0; const fold = (o, y0, y1, w0, w1, d) => { for (let i = 0; i < 6; i++) { const p = (k, w, v) => [(k / 6 - 0.5) * w, v + (v < 0.6 ? 0.03 * Math.sin(k * 2.1) : 0), o + (k % 2 ? 0.02 : -0.005) * d]; K.Q(p(i, w0, y0), p(i + 1, w0, y0), p(i + 1, w1, y1), p(i, w1, y1), [0, 0, d], 0.7, 0.7, 1, 1); } }; fold(-0.255, 0.3, 1.05, 0.56, 0.48, -1); fold(-0.15, 0.55, 1.05, 0.5, 0.48, 1); K.Q([-0.24, 1.05, -0.255], [0.24, 1.05, -0.255], [0.24, 1.05, -0.15], [-0.24, 1.05, -0.15], [0, 1, 0]); for (const u of [-1, 1]) K.tube([u * 0.27, 1.0, -0.2], [u * 0.3, 0.42, -0.24], 0.05, 0.04, 6); R.M.cell = s; } });
}
export function cup(R, x, y, z, hue = 0x5f7f86) { R.ink(hue, SURF.plain, 0.05).turn(x, y, z, [[0.035, 0], [0.045, 0.02], [0.05, 0.09], [0.042, 0.09], [0.036, 0.03], [0, 0.028]], 9); }
/* what is left of a candle, in a puddle of itself */
export function stubs(R, x, y, z, n = 3) { for (let i = 0; i < n; i++) { const a = i * 2.3, h = 0.03 + 0.045 * ((i * 7) % 3), u = x + Math.cos(a) * 0.07 * (i ? 1 : 0), v = z + Math.sin(a) * 0.07 * (i ? 1 : 0); R.ink(0xe3d8bc, SURF.plain, 0.03).turn(u, y, v, [[0.05, 0], [0.04, 0.008], [0.022, 0.014], [0.021, h], [0.008, h - 0.008], [0, h - 0.008]], 8); R.ink(0x1c1712).tube([u, y + h - 0.01, v], [u + 0.004, y + h + 0.014, v], 0.003, 0.003, 4); } }
export function book(R, x, y, z, t) { at(R, x, y, z, t, (K) => { R.ink(0x5b3a2c, SURF.cloth, 0.05); K.B(-0.2, 0.2, 0, 0.012, -0.14, 0.14, 1); R.ink(0xe4d9bb, SURF.plain, 0.03); for (const s of [-1, 1]) { K.Q([0, 0.05, -0.13], [s * 0.19, 0.03, -0.13], [s * 0.19, 0.03, 0.13], [0, 0.05, 0.13], [0, 1, 0]); K.Q([0, 0.012, 0.13], [s * 0.19, 0.012, 0.13], [s * 0.19, 0.03, 0.13], [0, 0.05, 0.13], [0, 0, 1], 0.8, 0.8, 0.8, 0.8); } }); }
/* chalk on a floor: rings, a star of lines, half rubbed out where people walked */
export function chalk(R, x, y, z, r, n = 5, t = 0) {
  const s = R.M.cell; R.M.cell = 0; R.ink(0xf2efe6, SURF.plain, 0.25); const Y = y + 0.007, seg = (a, b, w = 0.012) => { const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d) || 1, u = [-d[1] / l * w, d[0] / l * w]; R.K.Q([a[0] - u[0], Y, a[1] - u[1]], [b[0] - u[0], Y, b[1] - u[1]], [b[0] + u[0], Y, b[1] + u[1]], [a[0] + u[0], Y, a[1] + u[1]], [0, 1, 0]); }, on = (a, q) => [x + Math.cos(a) * q, z + Math.sin(a) * q], gone = (a) => Math.sin(a * 1.7 + t * 3) > 0.72;
  for (const q of [r, r * 0.9, r * 0.36]) for (let i = 0; i < 44; i++) { const a = i / 44 * TAU; if (!gone(a + q)) seg(on(a, q), on(a + TAU / 44, q)); } for (let i = 0; i < n; i++) { const a = t + i / n * TAU, b = t + (i + 2) / n * TAU, p = on(a, r * 0.9), q = on(b, r * 0.9); for (let k = 0; k < 6; k++) if (!gone(i * 1.9 + k * 0.5)) seg([lerp(p[0], q[0], k / 6), lerp(p[1], q[1], k / 6)], [lerp(p[0], q[0], (k + 0.94) / 6), lerp(p[1], q[1], (k + 0.94) / 6)]); }
  R.M.box(x + r * 1.1, y + 0.012, z + 0.1, 0.045, 0.011, 0.011, 0.6, 1); R.M.box(x + r * 1.18, y + 0.01, z - 0.06, 0.022, 0.01, 0.01, 2, 1); R.M.cell = s;
}
export { P };
