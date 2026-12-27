/* global THREE */
/* The Gilded Coast's house kit, the parts of a house (Session 3703): its openings, roof, balconies, stairs, arcade, and what
   is hung on it. Drawn into a `Pen` (coast-kit-mat.js) in the frame of the face they are on: x along it, z out of it, y up
   from the ground floor. Only the kit's own files import this one */
import { M } from './coast-kit-mat.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const F_ = 1, K_ = 2, L_ = 4, R_ = 8, T_ = 16, U_ = 32, SIDES = 15, ALL = 63;
const IRON = 0x25282b, LEAF = [0x5f7a35, 0x4f6a2e, 0x718a3e], POT = 0xb5653f, GLASS = [0.1, 0.125, 0.15], DARK = [0.045, 0.055, 0.065], GILT = 0xd9a441;

/* a round-headed opening in a face at z: the wall over its curve up to `top`, and the curve's own thickness back to z - deep.
   `back` draws the same wall from behind as well */
function archHead(P, x0, x1, y, top, z, deep, ink, N = 6, back = false, rise = 1) {
  const cx = (x0 + x1) / 2, R = (x1 - x0) / 2, p = (q) => [cx - Math.cos(q * Math.PI / N) * R, y + Math.sin(q * Math.PI / N) * R * rise];
  for (let q = 0; q < N; q++) { const a = p(q), b = p(q + 1); ink(); P.quad(a[0], a[1], z, b[0], b[1], z, b[0], top, z, a[0], top, z, 0.97, 1); if (back) P.quad(b[0], b[1], z - deep, a[0], a[1], z - deep, a[0], top, z - deep, b[0], top, z - deep, 0.7, 0.75); P.quad(a[0], a[1], z - deep, b[0], b[1], z - deep, b[0], b[1], z, a[0], a[1], z, 0.62, 0.72); }
}
/* a ring of dressed stone round such a head */
function archRing(P, cx, R, y, z, t, N = 6, rise = 1) { const p = (q, r) => [cx - Math.cos(q * Math.PI / N) * r, y + Math.sin(q * Math.PI / N) * (R * rise + r - R)]; for (let q = 0; q < N; q++) { const a = p(q, R), b = p(q + 1, R), c = p(q + 1, R + t), d = p(q, R + t); P.quad(a[0], a[1], z, b[0], b[1], z, c[0], c[1], z, d[0], d[1], z, 0.97, 1); } P.box(cx - 0.11, cx + 0.11, y + R * rise - 0.02, y + R * rise + t + 0.1, z - 0.04, z + 0.06, F_ | L_ | R_ | T_ | U_, 0.95); }

/* ---------------- windows ---------------- */
export function opening(P, h, o, walls, trim) {
  const { cx, u, sill, head, y1, z, lit, arch, full, tall, up, noble, attic, k, plain } = o, x0 = cx - u / 2, x1 = cx + u / 2, rv = 0.2, zi = z - rv, R = u / 2, great = h.great;
  if (plain) { /* a back's own window: a frame and a pane laid on the wall, a sill */ walls(k); P.F(x0, x1, sill, y1, z); trim(); P.F(x0 - 0.09, x1 + 0.09, sill - 0.09, head + 0.11, z + 0.02, 0.9, 1).box(x0 - 0.14, x1 + 0.14, sill - 0.14, sill - 0.06, z, z + 0.12, F_ | T_ | U_ | L_ | R_, 0.9); if (lit) P.flag = 32 + o.sleep; (lit ? P.ink(GLASS, M.window, 0) : P.ink(DARK, M.pane, 0.2)).F(x0, x1, sill, head, z + 0.035); P.flag = 0; trim(); P.F(cx - 0.03, cx + 0.03, sill, head, z + 0.05); shutters(P, h, o, x0, x1, z); return; }
  walls(k); if (arch) archHead(P, x0, x1, head, y1, z, rv, () => walls(k)); else P.F(x0, x1, head, y1, z);
  P.ink(h.cWall, M.plain, 0.02).R(zi, z, sill, head, x0, 0.55, 0.66).L(zi, z, sill, head, x1, 0.55, 0.66).T(x0, x1, zi, z, sill, 0.85); if (!arch) P.U(x0, x1, zi, z, head, 0.45);
  const glass = () => (lit ? P.ink(GLASS, M.window, 0) : P.ink(DARK, M.pane, 0.2));
  if (up) { P.ink(h.cDoor, M.wood, 0.05).F(x0, x1, sill, head, zi, 0.85, 1); P.ink(h.cDoor, M.plain, 0).F(cx - 0.01, cx + 0.01, sill, head, zi + 0.02, 0.5, 0.5); }
  else { if (lit) P.flag = 32 + o.sleep; glass().F(x0, x1, sill, head, zi); if (arch) for (let q = 0; q < 6; q++) { const a = q * Math.PI / 6, b = (q + 1) * Math.PI / 6; P.tri(cx, head, zi, cx - Math.cos(b) * -R * -1, head + Math.sin(b) * R, zi, cx - Math.cos(a) * R, head + Math.sin(a) * R, zi); }
    P.flag = 0; P.ink(h.cTrim, M.wood, 0.02).F(cx - 0.035, cx + 0.035, sill, head + (arch ? R : 0), zi + 0.03); const bars = tall ? 4 : attic ? 2 : 3; for (let q = 1; q < bars; q++) { const y = lerp(sill, head, q / bars); P.F(x0, x1, y - 0.022, y + 0.022, zi + 0.03); } if (arch) P.F(x0, x1, head - 0.03, head + 0.03, zi + 0.035); }
  /* what frames it: a moulded surround on the stone fronts, a painted band on the plaster ones */
  trim(); const t = great || h.store ? 0.15 : 0.11, p = great ? 0.07 : 0.035;
  P.box(x0 - t, x0, sill, head, z, z + p, F_ | L_ | R_, 0.95).box(x1, x1 + t, sill, head, z, z + p, F_ | R_ | L_, 0.95); if (arch) archRing(P, cx, R, head, z + p, t); else P.box(x0 - t, x1 + t, head, head + t + 0.03, z, z + p, F_ | T_ | L_ | R_ | U_, 0.96);
  if (!tall) P.box(x0 - t - 0.08, x1 + t + 0.08, sill - 0.12, sill, z, z + 0.15, F_ | T_ | U_ | L_ | R_, 0.92);
  if (great && k > 0 && !attic && !arch) { const y = head + 0.3, a = x0 - 0.3, b = x1 + 0.3, out = noble ? 0.32 : 0.2; P.box(a, b, y, y + 0.12, z, z + out, F_ | U_ | T_ | L_ | R_, 0.9); if (noble) { for (const s of [a + 0.02, b - 0.16]) corbel(P, s + 0.07, 0.07, z, z + out * 0.85, y, 0.34); if (h.hood === 'pediment') { const m = y + 0.52; P.tri(a, y + 0.12, z + out - 0.08, b, y + 0.12, z + out - 0.08, cx, m, z + out - 0.08, 0.86, 0.95); P.quad(a - 0.05, y + 0.1, z + out + 0.04, cx, m + 0.07, z + out + 0.04, cx, m + 0.07, z, a - 0.05, y + 0.1, z).quad(cx, m + 0.07, z + out + 0.04, b + 0.05, y + 0.1, z + out + 0.04, b + 0.05, y + 0.1, z, cx, m + 0.07, z); P.quad(a - 0.05, y + 0.1, z + out + 0.04, a + 0.14, y + 0.12, z + out + 0.04, cx, m - 0.05, z + out + 0.04, cx, m + 0.07, z + out + 0.04, 0.95, 1).quad(b - 0.14, y + 0.12, z + out + 0.04, b + 0.05, y + 0.1, z + out + 0.04, cx, m + 0.07, z + out + 0.04, cx, m - 0.05, z + out + 0.04, 0.95, 1); } } }
  if (h.store && k === 0 || (h.look === 'old' && k === 0)) { P.ink(IRON, M.plain, 0.02); for (let q = 1; q < 4; q++) { const x = lerp(x0, x1, q / 4); P.F(x - 0.016, x + 0.016, sill, head, z - 0.05); } P.F(x0, x1, (sill + head) / 2 - 0.02, (sill + head) / 2 + 0.02, z - 0.045); }
  shutters(P, h, o, x0, x1, z);
}
/* louvred leaves, painted: open against the wall, half to, or shut. Some houses shut theirs at dusk (`flag`, coast-kit-mat.js) */
function shutters(P, h, o, x0, x1, z) {
  if (!o.sh || o.up) return; const { sill, sh, arch, who } = o, w = (x1 - x0) / 2, head = o.head + (arch ? w * 0.55 : 0), ink = () => P.ink(h.cPaint, h.store ? M.wood : M.louvre, 0.07), shut = (zz) => { P.F(x0, x0 + w - 0.01, sill, head, zz, 0.92, 1).F(x0 + w + 0.01, x1, sill, head, zz, 0.92, 1); }, t = h.great ? 0.16 : 0.03, zo = z + (h.great ? 0.08 : 0.045);
  ink();
  if (sh === 3) shut(z - 0.03);
  else if (sh === 2) { const c = Math.cos(0.95) * w, s = Math.sin(0.95) * w; P.two(x0 - c, sill, z + s, x0, sill, z + 0.02, x0, head, z + 0.02, x0 - c, head, z + s, 0.92, 1); P.two(x1, sill, z + 0.02, x1 + c, sill, z + s, x1 + c, head, z + s, x1, head, z + 0.02, 0.92, 1); }
  else { const day = sh === 4; if (day) P.flag = 3 + who * 2; for (const [a, b, e] of [[x0 - t - w, x0 - t, L_], [x1 + t, x1 + t + w, R_]]) { if (day) P.F(a, b, sill, head, zo, 0.92, 1); else P.box(a, b, sill, head, z, zo, F_ | e | T_ | U_, 0.92); } if (day) { P.flag = 2 + who * 2; shut(z - 0.03); } P.flag = 0; }
}
export function pots(P, cx, sill, z, u) { P.ink(POT, M.plain, 0.1).box(cx - u * 0.42, cx + u * 0.42, sill, sill + 0.17, z + 0.02, z + 0.2, F_ | L_ | R_ | T_, 0.85); tuft(P, cx - u * 0.42, cx + u * 0.42, sill + 0.15, z + 0.11, 0.28, 5, true); }
/* a row of leaf and flower */
function tuft(P, x0, x1, y, z, tall, n, bloom) { for (let i = 0; i < n; i++) { const x = lerp(x0, x1, (i + 0.5) / n), t = tall * (0.7 + 0.5 * P.rnd()), q = Math.max(0.13, (x1 - x0) / n * 0.75); P.ink(LEAF[i % 3], M.leaf, 0.3); P.sway = 0; P.two(x - q, y, z - 0.04, x + q, y, z + 0.05, x + q * 0.8, y + t, z + 0.09, x - q * 0.7, y + t * 0.85, z, 0.75, 1.1); if (bloom && i % 2 === 0) P.ink([0xc8503f, 0xd9776a, 0xe8c26a][i % 3], M.plain, 0.15).box(x - 0.05, x + 0.05, y + t * 0.75, y + t * 0.75 + 0.09, z + 0.06, z + 0.14, F_ | T_ | L_ | R_, 1); } }

/* ---------------- doors ---------------- */
export function door(P, h, cx, z, y1, walls, trim) {
  const { dw, dh, great, store } = h, x0 = cx - dw / 2, x1 = cx + dw / 2, zi = z - 0.24, arch = store || great || h.look === 'hill' || (h.look === 'old' && h.crooked < 0.5), R = dw / 2, rise = store ? 0.35 : great ? 1 : h.look === 'old' ? 0.45 : 1, spr = arch ? Math.min(dh, y1 - 0.35 - R * rise) : dh;
  if (arch) archHead(P, x0, x1, spr, y1, z, 0.24, () => walls(0), 6, false, rise); else { walls(0); P.F(x0, x1, dh, y1, z); P.ink(h.cGround, M.plain, 0.02).U(x0, x1, zi, z, dh, 0.42); }
  P.ink(h.cGround, M.plain, 0.02).R(zi, z, 0, spr, x0, 0.5, 0.62).L(zi, z, 0, spr, x1, 0.5, 0.62);
  P.ink(h.cDoor, M.wood, 0.05).F(x0, x1, 0, spr, zi, 0.82, 1); if (arch) { if (great) P.ink(GLASS, M.window, 0); for (let q = 0; q < 6; q++) { const a = q * Math.PI / 6, b = (q + 1) * Math.PI / 6; P.tri(cx, spr, zi, cx + Math.cos(Math.PI - b) * R, spr + Math.sin(b) * R * rise, zi, cx + Math.cos(Math.PI - a) * R, spr + Math.sin(a) * R * rise, zi); } }
  P.ink(h.cDoor, M.plain, 0.03); if (great || h.look === 'hill') { for (const s of [-1, 1]) for (const [p, q] of [[0.25, 1.0], [1.15, spr - 0.25]]) P.F(cx + s * dw * 0.25 - dw * 0.17, cx + s * dw * 0.25 + dw * 0.17, p, q, zi + 0.012, 0.72, 0.8); P.F(cx - 0.015, cx + 0.015, 0, spr, zi + 0.02, 0.45, 0.45); P.ink(GILT, M.plain, 0).box(cx + 0.06, cx + 0.12, 1.02, 1.08, zi, zi + 0.07, F_ | T_ | L_ | R_ | U_); }
  else { P.ink(IRON, M.plain, 0.02); for (const y of [0.4, spr - 0.4]) P.F(x0, x1 - 0.1, y - 0.035, y + 0.035, zi + 0.02); P.box(x1 - 0.2, x1 - 0.13, spr * 0.47, spr * 0.47 + 0.08, zi, zi + 0.06, F_ | T_ | L_ | R_ | U_); }
  trim(); const t = great ? 0.22 : 0.14; P.box(x0 - t, x0, 0.02, spr, z, z + 0.07, F_ | L_ | R_, 0.9).box(x1, x1 + t, 0.02, spr, z, z + 0.07, F_ | L_ | R_, 0.9); if (arch) archRing(P, cx, R, spr, z + 0.07, t, 6, rise); else P.box(x0 - t, x1 + t, dh, dh + 0.2, z, z + 0.09, F_ | U_ | T_ | L_ | R_, 0.92);
}
/* a warehouse's door on an upper floor: two boarded leaves, a sill of oak worn by what is hauled over it */
export function hatch(P, h, cx, z, y0, y1, walls) {
  const x0 = cx - 0.85, x1 = cx + 0.85, hd = Math.min(y1 - 0.45, y0 + 2.15), zi = z - 0.2, open = ((h.seed >>> 9) + Math.round(y0)) % 4 === 0; walls(1); P.F(x0, x1, hd, y1, z); P.ink(h.cGround, M.plain, 0.02).R(zi, z, y0, hd, x0, 0.5, 0.6).L(zi, z, y0, hd, x1, 0.5, 0.6).U(x0, x1, zi, z, hd, 0.45);
  if (open) { P.ink(DARK, M.plain, 0).F(x0, x1, y0, hd, zi, 0.6, 0.5); P.ink(h.cPaint, M.wood, 0.06); for (const s of [-1, 1]) { const x = s < 0 ? x0 : x1, e = x + s * 0.3; P.two(Math.min(x, e), y0 + 0.08, s < 0 ? z + 0.78 : z + 0.02, Math.max(x, e), y0 + 0.08, s < 0 ? z + 0.02 : z + 0.78, Math.max(x, e), hd, s < 0 ? z + 0.02 : z + 0.78, Math.min(x, e), hd, s < 0 ? z + 0.78 : z + 0.02); } P.ink(0xb59a6a, M.cloth, 0.12).box(cx - 0.55, cx + 0.1, y0 + 0.08, y0 + 0.7, zi, z - 0.02, F_ | T_ | R_ | L_, 0.8); }
  else { P.ink(h.cPaint, M.wood, 0.06).F(x0, x1, y0, hd, zi, 0.85, 1); P.ink(IRON, M.plain, 0.02).F(cx - 0.012, cx + 0.012, y0, hd, zi + 0.02); for (const y of [y0 + 0.4, hd - 0.35]) P.F(x0, x1, y - 0.035, y + 0.035, zi + 0.02); }
  P.ink(0x5f4a32, M.wood, 0.05).box(x0 - 0.15, x1 + 0.15, y0 - 0.14, y0 + 0.06, z - 0.1, z + 0.2, F_ | T_ | U_ | L_ | R_, 0.85).box(x0 - 0.15, x1 + 0.15, hd, hd + 0.2, z, z + 0.05, F_ | U_ | T_ | L_ | R_, 0.9);
}

/* ---------------- the arcade ----------------
   The front stands on piers and round arches, and the ground floor is back behind a covered way. The piers are square, one at
   each bay's line; half of one at a party wall, so two houses share it. Its ceiling is a beam at each pier and boards */
export const PIER = { hx: 0.34, th: 0.62 };
export function arcade(P, h, walls, trim) {
  if (!h.A) return; const a = h.w / 2, { hx, th } = PIER, top = h.st[0], A = h.A, great = h.great, rise = great ? 1 : 0.8;
  const span = h.bw - 2 * hx, R = span / 2, spr = Math.max(1.9, top - 0.42 - R * rise), e = Math.min(rise, (top - 0.3 - spr) / R); h.spring = spr;
  for (let i = 0; i <= h.nb; i++) { const x = -a + i * h.bw, x0 = Math.max(-a, x - hx), x1 = Math.min(a, x + hx), free = (i === 0 && !h.pl) || (i === h.nb && !h.pr);
    walls(0); P.box(x0, x1, h.lo, top, -th, 0, F_ | K_ | (i > 0 || free ? L_ : 0) | (i < h.nb || free ? R_ : 0), 0.86); trim(); P.box(x0 - (i > 0 ? 0.07 : 0), x1 + (i < h.nb ? 0.07 : 0), spr - 0.2, spr, -th - 0.06, 0.07, ALL, 0.9); P.ink(h.L.base, M.ashlar, 0.04).box(x0 - (i > 0 ? 0.06 : 0), x1 + (i < h.nb ? 0.06 : 0), h.lo, 0.42, -th - 0.05, 0.06, SIDES | T_, 0.8);
    if (i < h.nb) { const q = x + hx, s = x + h.bw - hx; archHead(P, q, s, spr, top, 0, th, () => walls(0), 8, true, e); trim(); archRing(P, (q + s) / 2, R, spr, 0.05, 0.2, 8, e); }
    P.ink(0x6d533a, M.wood, 0.06).box(x0 + 0.12, Math.max(x0 + 0.2, x1 - 0.12), top - 0.3, top, -A, -th, L_ | R_ | U_, 0.7); }
  P.ink(0x8a6d4c, M.wood, 0.05).U(-a, a, -A, -th, top, 0.6); P.ink(0xcbbb98, M.flag, 0.03).T(-a, a, -A, 0.18, 0, 1); P.ink(h.L.base, M.ashlar, 0.05).F(-a, a, h.lo, 0, 0.18, 0.8, 0.95); if (!h.pl) P.L(-A, 0.18, h.lo, 0, -a, 0.8, 0.95); if (!h.pr) P.R(-A, 0.18, h.lo, 0, a, 0.8, 0.95);
}

/* ---------------- the roof ---------------- */
/* a sheet of tile with a thickness: its top, its underside and its four edges */
function slab(P, h, q, near) {
  const [a, b, c, d] = q, t = 0.11; P.ink(near ? h.cRoof : [h.cRoof[0] * 0.8, h.cRoof[1] * 0.8, h.cRoof[2] * 0.8], near ? M.tile : 0, 0.05); P.quad(...a, ...b, ...c, ...d, 0.94, 1); if (!near) return;
  const l = (p) => [p[0], p[1] - t, p[2]], A = l(a), Bq = l(b), C = l(c), D = l(d); P.ink(0x7d6448, M.wood, 0.05).quad(...Bq, ...A, ...D, ...C, 0.6, 0.6); P.ink(h.cRoof, M.plain, 0.08); for (const [p, r, p2, r2] of [[a, b, A, Bq], [b, c, Bq, C], [d, a, D, A]]) if (Math.hypot(p[0] - r[0], p[2] - r[2]) > 0.02) P.quad(...p2, ...r2, ...r, ...p, 0.72, 0.8);
}
export function roof(P, h, near) {
  const { w, E, rise, zc, dz, hs, ov, zt, zb } = h, a = w / 2; P.frame(0, 0, 0);
  if (h.roof === 'flat') { if (near) terrace(P, h); else P.ink([0.55, 0.44, 0.31], 0, 0.05).T(-a, a, zb, zt, E, 1); return; }
  const y1 = E + rise, dy = ov * rise / hs, gl = h.pl ? 0 : 0.2, gr = h.pr ? 0 : 0.2, put = (...q) => slab(P, h, q, near);
  if (h.roof === 'front') {
    const zF = zc + dz + ov * 0.7, zK = zc - dz - 0.2, ol = h.pl ? 0.02 : ov, or = h.pr ? 0.02 : ov, yl = E - ol * rise / hs, yr = E - or * rise / hs;
    put([-a - ol, yl, zK], [-a - ol, yl, zF], [0, y1, zF], [0, y1, zK]); put([a + or, yr, zF], [a + or, yr, zK], [0, y1, zK], [0, y1, zF]);
    P.ink(h.cWall, near ? h.L.surf : 0, 0.04).tri(-a, E, zc + dz, a, E, zc + dz, 0, y1 - 0.02, zc + dz, 0.94, 1).tri(a, E, zc - dz, -a, E, zc - dz, 0, y1 - 0.02, zc - dz, 0.94, 1);
    if (near) { ridge(P, h, 0, 0, zK, zF, y1, true); gableEnd(P, h, zc + dz); }
  } else {
    const rl = h.hipL ? -a + hs : -a - gl, rr = h.hipR ? a - hs : a + gr, rz = Math.max(0, dz - hs), el = h.hipL ? -a - ov : -a - gl, er = h.hipR ? a + ov : a + gr, of = h.rail ? -0.2 : ov, z1 = zc + dz + of, z0 = zc - dz - ov, e = E - dy, ef = E - of * rise / hs;
    put([el, ef, z1], [er, ef, z1], [rr, y1, zc + rz], [rl, y1, zc + rz]); put([er, e, z0], [el, e, z0], [rl, y1, zc - rz], [rr, y1, zc - rz]);
    if (h.hipR) put([er, e, z1], [er, e, z0], [rr, y1, zc - rz], [rr, y1, zc + rz]); if (h.hipL) put([el, e, z0], [el, e, z1], [rl, y1, zc + rz], [rl, y1, zc - rz]);
    if (rz > 0.01) P.ink(h.cRoof, near ? M.tile : 0, 0.05).T(rl, rr, zc - rz, zc + rz, y1, 1);
    P.ink(h.cWall, near ? h.L.surf : 0, 0.04); if (!h.hipR) P.quad(a, E, zc + dz, a, E, zc - dz, a, y1 - 0.02, zc - rz, a, y1 - 0.02, zc + rz, 0.92, 1); if (!h.hipL) P.quad(-a, E, zc - dz, -a, E, zc + dz, -a, y1 - 0.02, zc + rz, -a, y1 - 0.02, zc - rz, 0.92, 1);
    if (near) { if (h.hipL && h.hipR && rr - rl < 1) ridge(P, h, 0, 0, zc - rz, zc + rz, y1, true); else if (rz < 0.3) ridge(P, h, rl, rr, zc, zc, y1, false); else for (const s of [-1, 1]) ridge(P, h, rl, rr, zc + s * rz, zc + s * rz, y1, false);
      const hip = (x0, z, x1, zz) => { P.ink(h.cRoof, M.plain, 0.1); const o = 0.12, sx = Math.sign(x1 - x0), sz = Math.sign(zz - z) || 1; /* a line of round tiles down each hip */ P.quad(x0 - sx * 0.02, e + 0.05, z + sz * o * 1.4, x0 + sx * o * 1.4, e + 0.05, z, x1 + sx * o, y1 + 0.05, zz, x1, y1 + 0.05, zz + sz * o, 0.9, 1); P.quad(x0 + sx * o * 1.4, e + 0.05, z, x0 - sx * 0.02, e + 0.05, z + sz * o * 1.4, x1, y1 + 0.05, zz + sz * o, x1 + sx * o, y1 + 0.05, zz, 0.9, 1); };
      if (h.hipL) { hip(el, z1, rl, zc + rz); hip(el, z0, rl, zc - rz); } if (h.hipR) { hip(er, z1, rr, zc + rz); hip(er, z0, rr, zc - rz); } }
  }
  if (h.rail && near) railing(P, h, -a, a, zt, E);
}
function ridge(P, h, x0, x1, z0, z1, y, along) { P.ink(h.cRoof, M.plain, 0.08); const t = 0.14; if (along) P.quad(-t, y - 0.05, z0, -t, y - 0.05, z1, 0, y + 0.09, z1, 0, y + 0.09, z0, 0.85, 1).quad(t, y - 0.05, z1, t, y - 0.05, z0, 0, y + 0.09, z0, 0, y + 0.09, z1, 0.85, 1).tri(-t, y - 0.05, z1, t, y - 0.05, z1, 0, y + 0.09, z1); else P.quad(x0, y - 0.05, z0 + t, x1, y - 0.05, z0 + t, x1, y + 0.09, z0, x0, y + 0.09, z0, 0.85, 1).quad(x1, y - 0.05, z0 - t, x0, y - 0.05, z0 - t, x0, y + 0.09, z0, x1, y + 0.09, z0, 0.85, 1).tri(x1, y - 0.05, z0 + t, x1, y - 0.05, z0 - t, x1, y + 0.09, z0).tri(x0, y - 0.05, z0 - t, x0, y - 0.05, z0 + t, x0, y + 0.09, z0); }
/* what is in a gable to the street: a round window; on a warehouse the top door, and the beam it hauls by */
function gableEnd(P, h, z) {
  const { E, rise } = h; if (rise < 1.4) return; P.ink(h.cTrim, M.plain, 0.03); const y = E + rise * 0.4, R = 0.4, N = 8, p = (q, r) => [Math.cos(q / N * Math.PI * 2) * r, y + Math.sin(q / N * Math.PI * 2) * r];
  for (let q = 0; q < N; q++) { const a = p(q, R + 0.12), b = p(q + 1, R + 0.12); P.tri(0, y, z + 0.03, a[0], a[1], z + 0.03, b[0], b[1], z + 0.03, 1, 1); } P.ink(DARK, M.pane, 0.1); for (let q = 0; q < N; q++) { const a = p(q, R), b = p(q + 1, R); P.tri(0, y, z + 0.05, a[0], a[1], z + 0.05, b[0], b[1], z + 0.05, 1, 1); }
  if (h.store) { const by = E + rise * 0.72; P.ink(0x5f4a32, M.wood, 0.05).box(-0.13, 0.13, by, by + 0.26, z, z + 1.5, F_ | L_ | R_ | T_ | U_, 0.85); P.ink(IRON, M.plain, 0.02).box(-0.1, 0.1, by - 0.32, by - 0.04, z + 1.15, z + 1.35, SIDES | U_, 1); P.ink(0xa8956c, M.cloth, 0.05).box(-0.02, 0.02, h.sy[1] - 1.2, by - 0.3, z + 1.23, z + 1.27, SIDES, 1); P.ink(IRON, M.plain, 0.02).box(-0.05, 0.05, h.sy[1] - 1.42, h.sy[1] - 1.2, z + 1.2, z + 1.3, SIDES | U_, 1); }
}
/* a parapet along the front: a rail on turned posts between piers */
function railing(P, h, x0, x1, z1, y, along = true) {
  const W = x1 - x0, t = 0.24, m = Math.max(1, Math.round(W / 2.6)), n = Math.max(2, Math.round(W / m / 0.34)); P.ink(h.cTrim, M.plain, 0.03).box(x0, x1, y, y + 0.16, z1 - t, z1, F_ | K_ | T_ | L_ | R_, 0.95).box(x0, x1, y + 0.8, y + 0.95, z1 - t - 0.03, z1 + 0.03, ALL, 0.95);
  for (let i = 0; i <= m; i++) { const x = clamp(x0 + i * W / m, x0 + 0.17, x1 - 0.17); P.box(x - 0.17, x + 0.17, y, y + 0.99, z1 - t - 0.02, z1 + 0.05, F_ | K_ | L_ | R_ | T_, 0.95); if (i < m) for (let j = 1; j < n; j++) { const bx = x0 + (i + j / n) * W / m; P.box(bx - 0.055, bx + 0.055, y + 0.16, y + 0.8, z1 - 0.17, z1 - 0.07, SIDES, 0.95); } }
}
function terrace(P, h) {
  const { w, E, zt, zb } = h, a = w / 2, t = 0.24, y = E + 0.95; P.ink(0xc98f68, M.flag, 0.05).T(-a, a, zb, zt, E, 1);
  const low = (x0, x1, z0, z1) => { P.ink(h.cWall, h.L.surf === M.ashlar ? M.ashlar : M.plaster, 0.03).box(x0, x1, E - 0.02, y - 0.09, z0, z1, SIDES, 0.95); P.ink(h.look === 'avenue' ? h.cTrim : h.cRoof, M.plain, 0.05).box(x0 - 0.04, x1 + 0.04, y - 0.09, y, z0 - 0.04, z1 + 0.04, ALL, 0.9); };
  if (h.rail === 'balusters') railing(P, h, -a, a, zt, E); else low(-a, a, zt - t, zt); low(-a, a, zb, zb + t); low(-a, -a + t, zb + t, zt - t); low(a - t, a, zb + t, zt - t);
  if (h.hut) { const q = h.hut; P.ink(h.cWall, h.L.surf === M.ashlar ? M.ashlar : M.plaster, 0.03).box(q.x - q.hx, q.x + q.hx, E, E + q.tall, q.z - q.hz, q.z + q.hz, SIDES, 0.92); const o = 0.14, s = 0.32, b = q.z - q.hz, f = q.z + q.hz, top = E + q.tall; slab(P, h, [[q.x - q.hx - o, top, f + o], [q.x + q.hx + o, top, f + o], [q.x + q.hx + o, top + s, b - o], [q.x - q.hx - o, top + s, b - o]], true); P.ink(h.cWall, M.plaster, 0.03).tri(q.x + q.hx, top, f, q.x + q.hx, top, b, q.x + q.hx, top + s, b).tri(q.x - q.hx, top, b, q.x - q.hx, top, f, q.x - q.hx, top + s, b).K(q.x - q.hx, q.x + q.hx, top, top + s, b);
    P.ink(h.cDoor, M.wood, 0.05).F(q.x - 0.42, q.x + 0.42, E, E + 1.95, f + 0.02, 0.85, 1); }
  if (h.pergola) { const q = h.pergola, y1 = E + 2.25; P.ink(0x8a7050, M.wood, 0.08); for (const s of [-1, 1]) for (const e of [-1, 1]) P.box(q.x + s * q.hx - 0.06, q.x + s * q.hx + 0.06, E, y1, q.z + e * q.hz - 0.06, q.z + e * q.hz + 0.06, SIDES, 0.9); for (const e of [-1, 1]) P.box(q.x - q.hx - 0.3, q.x + q.hx + 0.3, y1, y1 + 0.12, q.z + e * q.hz - 0.05, q.z + e * q.hz + 0.05, ALL, 0.9); const m = Math.round(q.hx / 0.35); for (let i = 0; i <= m; i++) { const x = lerp(q.x - q.hx, q.x + q.hx, i / m); P.box(x - 0.035, x + 0.035, y1 + 0.12, y1 + 0.2, q.z - q.hz - 0.3, q.z + q.hz + 0.3, ALL, 0.9); }
    for (let i = 0; i < 16; i++) { const x = q.x + (P.rnd() * 2 - 1) * q.hx, z = q.z + (P.rnd() * 2 - 1) * q.hz, s = 0.35 + P.rnd() * 0.35; P.ink(LEAF[i % 3], M.leaf, 0.3).two(x - s, y1 + 0.2, z + s * 0.8, x + s, y1 + 0.26, z + s, x + s * 0.8, y1 + 0.3, z - s, x - s, y1 + 0.24, z - s * 0.7, 1, 1.1); } }
  else if (h.look === 'old' || h.look === 'sailor') laundry(P, -a + 0.5, zt - 1.1, a - 0.5, zt - 1.5, E + 1.9, E + 1.9, 4);
}
export function stack(P, h, s) {
  const { x, z, hx, hz, y0, y1 } = s; P.ink(h.cWall, h.L.surf === M.ashlar ? M.ashlar : M.plaster, 0.05).box(x - hx, x + hx, y0, y1, z - hz, z + hz, SIDES, 0.86); P.ink(h.cTrim, M.plain, 0.04).box(x - hx - 0.07, x + hx + 0.07, y1, y1 + 0.1, z - hz - 0.07, z + hz + 0.07, ALL, 0.9);
  P.ink(0x3a322b, M.plain, 0.1).box(x - hx * 0.7, x + hx * 0.7, y1 + 0.1, y1 + 0.32, z - hz * 0.7, z + hz * 0.7, SIDES, 0.6); const q = hx + 0.1, e = hz + 0.1, y = y1 + 0.3; P.ink(h.cRoof, M.tile, 0.08).two(x - q, y, z + e, x + q, y, z + e, x + q, y + 0.28, z, x - q, y + 0.28, z).two(x + q, y, z - e, x - q, y, z - e, x - q, y + 0.28, z, x + q, y + 0.28, z);
}
export const DORMER = { hw: 0.55, tall: 1.05, rise: 0.3 };
export function dormerAt(h, x) { const zF = h.zc + h.dz, t0 = h.rail ? 0.75 : 0.5, at = (t) => h.E + h.rise * Math.min(t, h.hs) / h.hs, yb = at(t0), yt = yb + DORMER.tall, yr = yt + DORMER.rise, back = (y) => zF - Math.min(h.dz, (y - h.E) * h.hs / h.rise); return { x, z1: zF - t0, yb, yt, yr, ze: back(Math.min(yt, h.E + h.rise)), zr: back(Math.min(yr, h.E + h.rise)) }; }
export function dormer(P, h, x, near) {
  const D = dormerAt(h, x), q = DORMER.hw, { z1, yb, yt, yr, ze, zr } = D, o = 0.14, zf = z1 + 0.18; P.frame(0, 0, 0); P.ink(h.cTrim, M.plain, 0.03).F(x - q, x + q, yb - 0.1, yt, z1, 0.92, 1).tri(x - q, yt, z1, x + q, yt, z1, x, yr, z1);
  if (near) { P.tri(x + q, yb - 0.1, z1, x + q, yt, ze, x + q, yt, z1, 0.85, 0.85).tri(x - q, yb - 0.1, z1, x - q, yt, z1, x - q, yt, ze, 0.85, 0.85); P.ink(DARK, M.pane, 0.1).F(x - q + 0.15, x + q - 0.15, yb + 0.14, yt - 0.1, z1 + 0.02); P.ink(h.cTrim, M.wood, 0.02).F(x - 0.025, x + 0.025, yb + 0.14, yt - 0.1, z1 + 0.04).F(x - q + 0.15, x + q - 0.15, yb + 0.56, yb + 0.6, z1 + 0.04); }
  const y = yt - 0.06; for (const s of near ? [slab] : [slab]) { s(P, h, [[x - q - o, y, ze], [x - q - o, y, zf], [x, yr + 0.06, zf], [x, yr + 0.06, zr]], near); s(P, h, [[x + q + o, y, zf], [x + q + o, y, ze], [x, yr + 0.06, zr], [x, yr + 0.06, zf]], near); }
}
/* the lantern room: four piers and a little roof over the house's own, to sit in out of the sun and see the ships come in */
export function altana(P, h, near) {
  const t = h.altana, q = t.hw, { x, z, y } = t, top = y + t.tall, wall = () => P.ink(h.cWall, near ? (h.L.surf === M.ashlar ? M.ashlar : M.plaster) : 0, 0.03); P.frame(0, 0, 0); wall(); P.box(x - q, x + q, h.E - 0.1, y, z - q, z + q, SIDES, 0.9);
  if (!near) { P.box(x - q + 0.25, x + q - 0.25, y, top, z - q + 0.25, z + q - 0.25, SIDES, 0.45); } else {
    P.ink(0xc98f68, M.flag, 0.04).T(x - q, x + q, z - q, z + q, y); P.ink(h.cTrim, M.plain, 0.03).box(x - q - 0.1, x + q + 0.1, y - 0.14, y + 0.02, z - q - 0.1, z + q + 0.1, SIDES | U_, 0.9); for (const s of [-1, 1]) for (const e of [-1, 1]) { wall(); const px = x + s * (q - 0.18), pz = z + e * (q - 0.18); P.box(px - 0.18, px + 0.18, y, top - 0.25, pz - 0.18, pz + 0.18, SIDES, 0.92); }
    for (let i = 0; i < 4; i++) { P.frame(i === 1 ? x + q : i === 3 ? x - q : x, i === 0 ? z + q : i === 2 ? z - q : z, i); const R = q - 0.36; archHead(P, -R, R, top - 0.3 - R * 0.55, top - 0.25, 0, 0.3, wall, 6, true, 0.55); } P.frame(0, 0, 0); wall(); P.box(x - q, x + q, top - 0.25, top, z - q, z + q, SIDES, 0.95); P.ink(0x8a6d4c, M.wood, 0.05).U(x - q, x + q, z - q, z + q, top - 0.25, 0.6); P.ink(h.cTrim, M.plain, 0.03).box(x - q - 0.12, x + q + 0.12, top - 0.02, top + 0.08, z - q - 0.12, z + q + 0.12, SIDES | U_, 0.9); }
  const o = q + 0.3, r = top + 0.95; for (const [p, s] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) slab(P, h, [[x + p[0] * o, top + 0.04, z + p[1] * o], [x + s[0] * o, top + 0.04, z + s[1] * o], [x, r, z], [x, r, z]], near);
  P.ink(GILT, 0, 0.02).box(x - 0.05, x + 0.05, r - 0.1, r + 0.5, z - 0.05, z + 0.05, SIDES | T_, 1); if (near) P.box(x - 0.13, x + 0.13, r + 0.5, r + 0.76, z - 0.13, z + 0.13, ALL, 0.9);
}

/* ---------------- what stands out over the street ---------------- */
export function corbel(P, x, t, z0, z1, y, tall) { P.tri(x + t, y, z0, x + t, y - tall, z0, x + t, y, z1, 0.8, 0.8).tri(x - t, y, z1, x - t, y - tall, z0, x - t, y, z0, 0.8, 0.8).quad(x - t, y - tall, z0, x + t, y - tall, z0, x + t, y, z1, x - t, y, z1, 0.62, 0.8); }
export function balcony(P, h, b, y, z) {
  const { x, hw, out, iron } = b, z1 = z + out, stone = () => P.ink(h.cTrim, M.plain, 0.03); stone(); P.box(x - hw, x + hw, y - 0.18, y, z, z1, F_ | L_ | R_ | T_ | U_, 0.9).box(x - hw - 0.05, x + hw + 0.05, y - 0.07, y, z, z1 + 0.05, F_ | L_ | R_ | U_, 0.95);
  const m = Math.max(2, Math.round(hw / 0.95) + 1); for (let i = 0; i < m; i++) corbel(P, x - hw + 0.22 + (2 * hw - 0.44) * i / (m - 1), 0.09, z, z + out * 0.75, y - 0.18, 0.5);
  if (iron) { P.ink(IRON, M.plain, 0.02); const top = y + 0.95, c = 0.018, n = Math.max(4, Math.round(hw * 2 / 0.16)); P.box(x - hw, x + hw, top - 0.045, top, z1 - 0.05, z1, F_ | K_ | T_ | U_, 1).box(x - hw, x + hw, y + 0.07, y + 0.1, z1 - 0.04, z1 - 0.01, F_ | K_ | T_ | U_, 1); for (let i = 0; i <= n; i++) { const q = x - hw + c + (2 * hw - 2 * c) * i / n; P.F(q - 0.011, q + 0.011, y, top, z1 - 0.02); P.K(q - 0.011, q + 0.011, y, top, z1 - 0.02); } for (const s of [-1, 1]) { const q = x + s * (hw - 0.02); P.box(q - 0.02, q + 0.02, top - 0.045, top, z, z1, L_ | R_ | T_ | U_, 1); for (let i = 1; i < 6; i++) { const e = lerp(z, z1, i / 6); P.R(e - 0.011, e + 0.011, y, top, q).L(e - 0.011, e + 0.011, y, top, q); } } }
  else { stone(); railing(P, h, x - hw, x + hw, z1, y); for (const s of [-1, 1]) { const x0 = s < 0 ? x - hw : x + hw - 0.2; P.box(x0, x0 + 0.2, y + 0.8, y + 0.95, z, z1 - 0.2, ALL, 0.95); for (let i = 1; i < 4; i++) { const e = lerp(z, z1 - 0.2, i / 4); P.box(x0 + 0.05, x0 + 0.15, y, y + 0.8, e - 0.05, e + 0.05, SIDES, 0.95); } } }
  if (h.pots && iron) { P.ink(POT, M.plain, 0.1).box(x - hw + 0.1, x - hw + 0.42, y, y + 0.3, z1 - 0.42, z1 - 0.1, SIDES | T_, 0.85); tuft(P, x - hw + 0.08, x - hw + 0.44, y + 0.28, z1 - 0.26, 0.45, 3, true); }
}
/* a flight up the front to the first floor's own door: plastered, with stone treads, a landing at its head carried on a pier */
export function stair(P, h) {
  const S = h.stair, W = S.wide, n = S.n, dx = (S.x0 - S.foot) / n, dy = (S.y - S.y0) / n, l0 = Math.min(S.x0, S.x1), l1 = Math.max(S.x0, S.x1), wall = () => P.ink(h.cWall, h.L.surf, 0.03);
  for (let i = 0; i < n; i++) { const p = S.foot + dx * i, q = p + dx, y = S.y0 + dy * (i + 1), x0 = Math.min(p, q), x1 = Math.max(p, q); P.ink(0xcdbd98, M.plain, 0.07).T(x0, x1, 0, W + 0.04, y).F(x0, x1, y - 0.07, y, W + 0.04, 0.9, 0.9); (S.s > 0 ? P.L(0, W + 0.04, y - dy, y, p, 0.8, 0.9) : P.R(0, W + 0.04, y - dy, y, p, 0.8, 0.9)); wall(); P.F(x0, x1, h.lo, y - 0.07, W, 0.8, 0.95); }
  wall(); (S.s > 0 ? P.R(0, W, h.lo, S.y - 0.16, S.x0, 0.6, 0.7) : P.L(0, W, h.lo, S.y - 0.16, S.x0, 0.6, 0.7)); P.ink(0xcdbd98, M.flag, 0.04).box(l0, l1, S.y - 0.16, S.y, 0, W + 0.04, ALL, 0.9);
  const e = S.x1 - S.s * 0.32; wall(); P.box(Math.min(S.x1, e), Math.max(S.x1, e), h.lo, S.y - 0.16, W - 0.3, W, SIDES, 0.85); archHead(P, Math.min(S.x0, e), Math.max(S.x0, e), S.y - 0.66, S.y - 0.16, W, 0.22, wall, 6, true, 0.4);
  P.ink(IRON, M.plain, 0.02); const rail = (x0, y0, x1, y1) => { const m = Math.max(2, Math.round(Math.abs(x1 - x0) / 0.45)), z = W - 0.04; for (let i = 0; i <= m; i++) { const x = lerp(x0, x1, i / m), y = lerp(y0, y1, i / m); P.box(x - 0.014, x + 0.014, y, y + 0.9, z - 0.014, z + 0.014, SIDES, 1); } const a = x0 < x1 ? [x0, y0, x1, y1] : [x1, y1, x0, y0]; P.two(a[0], a[1] + 0.87, z, a[2], a[3] + 0.87, z, a[2], a[3] + 0.93, z, a[0], a[1] + 0.93, z); }; rail(S.foot, S.y0 + 0.1, S.x0, S.y); rail(S.x0, S.y, S.x1, S.y); for (let i = 0; i < 4; i++) { const z = lerp(0.05, W - 0.04, i / 3); P.box(S.x1 - 0.014 - S.s * 0.03, S.x1 + 0.014 - S.s * 0.03, S.y, S.y + 0.9, z - 0.014, z + 0.014, SIDES, 1); } P.box(S.x1 - S.s * 0.03 - 0.02, S.x1 - S.s * 0.03 + 0.02, S.y + 0.87, S.y + 0.93, 0, W, ALL, 1);
}
export function awning(P, h) {
  const { y0, y1, out } = h.awning, z = h.zs[0], a = h.sx0, b = h.sx1, m = Math.max(3, Math.round((b - a) / 0.5)), pale = [0.8, 0.72, 0.56]; for (let i = 0; i < m; i++) { const p = lerp(a, b, i / m), q = lerp(a, b, (i + 1) / m); P.ink(i % 2 ? pale : h.cAwn, M.cloth, 0.04).two(p, y1, z + out, q, y1, z + out, q, y0, z + 0.05, p, y0, z + 0.05, 0.95, 1); P.sway = 0; P.two(p, y1 - 0.2, z + out, q, y1 - 0.2, z + out, q, y1, z + out, p, y1, z + out, 0.9, 0.95); }
  P.ink(IRON, M.plain, 0.02); for (const x of [a + 0.04, b - 0.04]) P.two(x, y1 - 0.62, z, x, y1 - 0.02, z + out, x, y1 + 0.03, z + out, x, y1 - 0.55, z, 1, 1);
}
/* what a shop sells, in crates below its window: the colours of it, no more */
export function wares(P, h, s0, s1, y, z) { const C = [0xc9803f, 0x7f9a4a, 0xb8483a, 0xe0c47a, 0x8a5a72, 0xd8cdb4]; const n = Math.min(3, Math.floor((s1 - s0) / 1.0)); for (let i = 0; i < n; i++) { const x = lerp(s0, s1, (i + 0.5) / n); P.ink(0x8d6b44, M.wood, 0.1).box(x - 0.36, x + 0.36, y - 0.22, y + 0.02, z + 0.14, z + 0.52, F_ | L_ | R_ | U_, 0.85); P.ink(C[(h.seed + i * 5) % 6], M.leaf, 0.25).quad(x - 0.33, y, z + 0.5, x + 0.33, y, z + 0.5, x + 0.33, y + 0.13, z + 0.14, x - 0.33, y + 0.13, z + 0.14); } }
/* a painted board hung end-on over the street, with a picture cut on it and no words: a loaf, a fish, a boot, a jug, a key, an anchor */
export function sign(P, h, x, y, z) {
  P.ink(IRON, M.plain, 0.02).box(x - 0.02, x + 0.02, y - 0.02, y + 0.02, z, z + 1.1, L_ | R_ | T_ | U_ | F_, 1); const z0 = z + 0.28, z1 = z + 1.02, y1 = y - 0.1, y0 = y - 0.76, cz = (z0 + z1) / 2, cy = (y0 + y1) / 2; P.ink(h.cPaint, M.wood, 0.03).box(x - 0.035, x + 0.035, y0, y1, z0, z1, ALL, 0.95).box(x - 0.012, x + 0.012, y1, y, z0 + 0.08, z0 + 0.1, SIDES).box(x - 0.012, x + 0.012, y1, y, z1 - 0.1, z1 - 0.08, SIDES);
  P.ink(0xf0dfae, M.plain, 0); const S = [[[-0.24, -0.1, 0.24, 0.06], [-0.18, 0.06, 0.18, 0.13]], [[-0.24, -0.07, 0.1, 0.09], [0.1, -0.02, 0.16, 0.04], [0.16, -0.12, 0.25, 0.14]], [[-0.06, -0.06, 0.1, 0.22], [-0.2, -0.2, 0.1, -0.06]], [[-0.13, -0.2, 0.11, 0.12], [-0.08, 0.12, 0.06, 0.2], [0.11, -0.08, 0.2, -0.03], [0.17, -0.03, 0.2, 0.08], [0.11, 0.05, 0.2, 0.1]], [[-0.24, -0.09, -0.06, 0.09], [-0.06, -0.025, 0.24, 0.025], [0.15, -0.12, 0.19, -0.025], [0.21, -0.1, 0.25, -0.025]], [[-0.02, -0.2, 0.02, 0.2], [-0.12, 0.1, 0.12, 0.14], [-0.2, -0.2, 0.2, -0.15], [-0.22, -0.18, -0.17, -0.05], [0.17, -0.18, 0.22, -0.05]]][h.sign % 6];
  for (const [a, b, c, d] of S) P.R(cz - c, cz - a, cy + b, cy + d, x + 0.042).L(cz + a, cz + c, cy + b, cy + d, x - 0.042);
}
/* an arm from the wall with a lantern under it */
export function lamp(P, h, [x, y, z]) {
  const w = h.zs[0], s = h.great ? 0.16 : 0.12, t = h.great ? 0.42 : 0.32, zl = z - 0.1; P.ink(IRON, M.plain, 0.02).box(x - 0.022, x + 0.022, y - 0.022, y + 0.022, w, z, L_ | R_ | T_ | U_ | F_, 1); P.two(x, y - 0.42, w, x, y - 0.03, z - 0.25, x, y + 0.01, z - 0.25, x, y - 0.36, w); const ly = y - 0.12 - t; P.box(x - 0.012, x + 0.012, ly + t, y, zl - 0.012, zl + 0.012, SIDES);
  P.ink([0.7, 0.62, 0.42], M.window, 0).box(x - s, x + s, ly, ly + t, zl - s, zl + s, SIDES, 1); P.ink(IRON, M.plain, 0.02).U(x - s, x + s, zl - s, zl + s, ly, 0.6); const c = s + 0.04, a = ly + t, b = a + 0.14; P.tri(x - c, a, zl + c, x + c, a, zl + c, x, b, zl).tri(x + c, a, zl + c, x + c, a, zl - c, x, b, zl).tri(x + c, a, zl - c, x - c, a, zl - c, x, b, zl).tri(x - c, a, zl - c, x - c, a, zl + c, x, b, zl);
}
/* a vine up one end of the front, thick at the foot and thinning, with its stem */
export function vine(P, h, r) {
  const a = h.w / 2, V = h.vine, x0 = V.s * (a - 0.35), top = h.E * V.up, z = (y) => { let k = 0; while (k < h.n - 1 && y > h.sy[k + 1]) k++; return h.zs[k]; }; P.ink(0x5d4a35, M.wood, 0.1).box(x0 - 0.05, x0 + 0.05, h.lo, top * 0.8, z(0.5), z(0.5) + 0.08, F_ | L_ | R_); const m = Math.round(16 + top * 5);
  for (let i = 0; i < m; i++) { const y = 0.5 + top * i / m, sp = 0.25 + 1.5 * Math.sin(Math.min(1, i / m * 1.15) * Math.PI) * r(), x = clamp(x0 - V.s * sp * r(), -a + 0.3, a - 0.3), s = 0.2 + 0.24 * r(), zz = z(y) + 0.09 + r() * 0.12; P.ink(LEAF[i % 3], M.leaf, 0.35); for (let k = 0; k < 5; k++) { const t = i * 1.7 + k * 2.4, d = s * (k ? 0.75 : 0), l = s * (0.62 + 0.16 * (k % 3)), n = l * 0.44, cx = x + Math.cos(t) * d, cy = y + Math.sin(t) * d * 0.9, q = zz - 0.03 * k + 0.05, c = Math.cos(t * 2 + 0.6), e = Math.sin(t * 2 + 0.6); /* a spray of five leaves, pointed at both ends: one square to each was a wall of blocks (Session 3763) */ P.quad(cx - c * l, cy - e * l, q - 0.03, cx + e * n, cy - c * n, q + 0.02, cx + c * l, cy + e * l, q, cx - e * n, cy + c * n, q + 0.04, 0.72 + 0.08 * k, 1.05); } }
}
/* washing on a line from (x0, y0, z0) to (x1, y1, z1) */
export function laundry(P, x0, z0, x1, z1, y0, y1, n) {
  const C = [0xe8e0cc, 0xd9d2c0, 0xa9bcc0, 0xe0c9a2, 0xc58f7a, 0xe8e0cc], sag = Math.hypot(x1 - x0, z1 - z0) * 0.045, at = (t) => [lerp(x0, x1, t), lerp(y0, y1, t) - sag * 4 * t * (1 - t), lerp(z0, z1, t)]; P.ink(0x8a7a5c, M.plain, 0.05); for (let i = 0; i < 6; i++) { const a = at(i / 6), b = at((i + 1) / 6); P.two(a[0], a[1] - 0.012, a[2], b[0], b[1] - 0.012, b[2], b[0], b[1] + 0.012, b[2], a[0], a[1] + 0.012, a[2]); }
  for (let i = 0; i < n; i++) { const t = (i + 0.5 + (P.rnd() - 0.5) * 0.3) / n, w = Math.min(0.42 / n * 1.6, 0.13) * (0.7 + P.rnd() * 0.6), a = at(t - w), b = at(t + w), d = 0.55 + P.rnd() * 0.65; P.ink(C[Math.floor(P.rnd() * 6)], M.cloth, 0.05); const n0 = P.n; P.two(a[0], a[1] - d, a[2], b[0], b[1] - d, b[2], b[0], b[1], b[2], a[0], a[1], a[2], 0.95, 1); for (const q of [0, 1, 4, 5]) P.e[(n0 + q) * 2 + 1] = 1; }
}

/* ---------------- the garden wall ---------------- */
export function yard(P, h, near) {
  const Y = h.yard, t = Y.th; P.frame(0, 0, 0); const box = (x0, x1, y0, y1, z0, z1, m) => P.box(Math.min(x0, x1), Math.max(x0, x1), y0, y1, Math.min(z0, z1), Math.max(z0, z1), m, 0.8);
  for (const [ax, az, bx, bz, y0, y1] of Y.segs) { const alongX = Math.abs(az - bz) < 0.01, X = alongX ? [ax, bx] : [ax - t, ax + t], Z = alongX ? [az - t, az + t] : [Math.min(az, bz) - t, Math.max(az, bz) + t]; P.ink(h.cWall, near ? (h.look === 'hill' ? M.plaster : M.worn) : 0, 0.04); box(X[0], X[1], y0, y1 - 0.12, Z[0], Z[1], SIDES | (near ? 0 : T_)); if (near) { P.ink(h.cRoof, M.plain, 0.12); const o = 0.09; if (alongX) { const l = Math.min(ax, bx), r = Math.max(ax, bx), z = az, w = t + o; P.quad(l, y1 - 0.12, z + w, r, y1 - 0.12, z + w, r, y1 + 0.06, z, l, y1 + 0.06, z, 0.85, 1).quad(r, y1 - 0.12, z - w, l, y1 - 0.12, z - w, l, y1 + 0.06, z, r, y1 + 0.06, z, 0.85, 1).tri(r, y1 - 0.12, z + w, r, y1 - 0.12, z - w, r, y1 + 0.06, z).tri(l, y1 - 0.12, z - w, l, y1 - 0.12, z + w, l, y1 + 0.06, z).U(l, r, z - w, z + w, y1 - 0.12, 0.5); } else { const l = Z[0], r = Z[1], x = ax, w = t + o; P.quad(x + w, y1 - 0.12, r, x + w, y1 - 0.12, l, x, y1 + 0.06, l, x, y1 + 0.06, r, 0.85, 1).quad(x - w, y1 - 0.12, l, x - w, y1 - 0.12, r, x, y1 + 0.06, r, x, y1 + 0.06, l, 0.85, 1).tri(x - w, y1 - 0.12, r, x + w, y1 - 0.12, r, x, y1 + 0.06, r).tri(x + w, y1 - 0.12, l, x - w, y1 - 0.12, l, x, y1 + 0.06, l).U(x - w, x + w, l, r, y1 - 0.12, 0.5); } } }
  const g = Y.gate; if (near) for (const s of [-1, 1]) { const x = g.x + s * (g.half + 0.24); P.ink(h.cTrim, M.ashlar, 0.03).box(x - 0.26, x + 0.26, g.y - 0.6, g.y + 2.35, g.z - 0.26, g.z + 0.26, SIDES, 0.88); P.ink(h.cTrim, M.plain, 0.03).box(x - 0.34, x + 0.34, g.y + 2.35, g.y + 2.5, g.z - 0.34, g.z + 0.34, ALL, 0.9); P.ink(POT, M.plain, 0.08).box(x - 0.17, x + 0.17, g.y + 2.5, g.y + 2.8, g.z - 0.17, g.z + 0.17, SIDES | T_, 0.9); tuft(P, x - 0.26, x + 0.26, g.y + 2.74, g.z, 0.34, 4, true); tuft(P, x - 0.24, x + 0.24, g.y + 2.74, g.z + 0.12, 0.26, 3, true); }
}
export function yardSolid(h, box, top) {
  const Y = h.yard, t = Y.th; for (const [ax, az, bx, bz, y0, y1] of Y.segs) { const X = [Math.min(ax, bx), Math.max(ax, bx)], Z = [Math.min(az, bz), Math.max(az, bz)], q = Math.abs(az - bz) < 0.01 ? [X[0], X[1], Z[0] - t, Z[1] + t] : [X[0] - t, X[1] + t, Z[0] - t, Z[1] + t]; box(...q, y0, y1 - 0.02); top(...q, y1, 1); }
  const g = Y.gate; for (const s of [-1, 1]) { const x = g.x + s * (g.half + 0.24); box(x - 0.26, x + 0.26, g.z - 0.26, g.z + 0.26, g.y - 0.6, g.y + 2.48); top(x - 0.3, x + 0.3, g.z - 0.3, g.z + 0.3, g.y + 2.5, 1); }
}
