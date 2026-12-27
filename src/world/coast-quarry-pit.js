/* The quarry's own stone (Session 3727): five ledges cut square out of the scarp, the saw's courses and the wedges' marks on
   their faces, blocks still fast to them, and the rubble ramps up. Every face and top here is solid where it is drawn */
import { Mesher, SURF } from './kit.js';
import { stoneMesh } from './coast-quarry-stone.js';
import { nearFar } from './ironhaven-outside-kit.js';
import { rng, lerp } from '../core/util.js';
import { F, STEP, WIDE, N, RAMPS, top, endX, DOOR } from './coast-quarry-plan.js';

export const WHITE = [0xe6dfcd, 0xdfd7c4, 0xeae4d4, 0xdad1bd, 0xe2dac8, 0xddd6c5], OLD = 0xcbc1ab;
/* the three arms of ledge k: how its face runs (x or z), where it stands, from and to, and which way is into the rock */
export const arms = (k) => { const d = k * WIDE; return [
  { ax: 'z', at: F.x0 - d, a: F.z0 - d, b: F.z1 + d, s: -1 }, { ax: 'x', at: F.z0 - d, a: F.x0 - d, b: endX(k), s: -1 }, { ax: 'x', at: F.z1 + d, a: F.x0 - d, b: endX(k), s: 1 }]; };

export function* buildPit(g, zone) {
  const R = rng('coast:quarry:pit'), M = new Mesher(3727), L = new Mesher(3728), Q = new Mesher(3729);   /* near, far, and what only near shows */
  for (const m of [M, L, Q]) m.at(0, 0, 0);
  const both = (hex, surf, jit, f) => { M.ink(hex, surf, jit); L.ink(hex, surf, jit); f(M); f(L); };
  for (let k = 0; k < N; k++) {
    yield; const y1 = top(k), y0 = y1 - STEP;
    arms(k).forEach((w, i) => {
      const put = (u, y, v, hu, hy, hv, m, foot = 0.95) => (w.ax === 'z' ? m.box(w.at + w.s * v, y, u, hv, hy, hu, 0, foot) : m.box(u, y, w.at + w.s * v, hu, hy, hv, 0, foot)), len = w.b - w.a;
      /* the face: great plain bays the whole bench high, one standing a hand before the next. Its drill grooves, picks' marks, beds
         and scars are its material's (coast-quarry-stone.js), so nothing on it is a joint */
      for (let u = w.a; u < w.b - 0.01;) {
        let l = 15 + R() * 17; if (w.b - u - l < 9) l = w.b - u; const off = (R() - 0.35) * 0.5, door = k === 0 && i === 1;
        const bit = (a, b, ya = y0, yb = y1) => { if (b - a > 0.05) both(WHITE[0], SURF.stone, 0.012, (m) => put((a + b) / 2, (ya + yb) / 2, 1.5 + off, (b - a) / 2, (yb - ya) / 2, 1.5, m, 0.86)); };
        if (door && u < DOOR.x + DOOR.w && u + l > DOOR.x - DOOR.w) { const a = Math.max(u, DOOR.x - DOOR.w), b = Math.min(u + l, DOOR.x + DOOR.w); bit(u, a); bit(b, u + l); bit(a, b, y0 + DOOR.h); } else bit(u, u + l);
        u += l;
      }
      /* what has come off it, lying in a drift along its foot */
      if (k < N) for (let u = w.a + 1; u < w.b - 4; u += 7) { if (busy(k, w, u + 3, 6) || (k === 0 && i === 1)) continue; drift(M, Q, R, (a, v, y) => (w.ax === 'z' ? [w.at - w.s * v, y0 + y, a] : [a, y0 + y, w.at - w.s * v]), u, 7); }
      /* its top, in the same lifts */
      for (let u = w.a - (i ? 0 : WIDE); u < w.b + (i ? 0 : WIDE) - 0.01;) { const e = w.b + (i ? 0 : WIDE), l = Math.min(e - u, 4 + R() * 5); let v = 0; while (v < WIDE - 0.01) { const q = Math.min(WIDE - v, 3 + R() * 3.5), t = WHITE[0];
        both(t, SURF.stone, 0.02, (m) => { const P = (a, b) => (w.ax === 'z' ? [w.at + w.s * b, y1, a] : [a, y1, w.at + w.s * b]), a = P(u, v), b = P(u + l, v), c = P(u + l, v + q), d = P(u, v + q), dk = v + q > WIDE - 0.1 ? 0.74 : 1, up = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]); if (up > 0) m.quad(a, b, c, d, 1, 1, dk, dk); else m.quad(d, c, b, a, dk, dk, 1, 1); }); v += q; } u += l; }
      /* solid: the face, and the ledge */
      const y9 = y1 - 0.05, mid = (a, b, d0, d1, yb = y9, ya = y0 - 1.2) => (w.ax === 'z' ? zone.box(w.at + w.s * (d0 + d1) / 2, (a + b) / 2, (d1 - d0) / 2, (b - a) / 2, 0, ya, yb) : zone.box((a + b) / 2, w.at + w.s * (d0 + d1) / 2, (b - a) / 2, (d1 - d0) / 2, 0, ya, yb));
      if (k === 0 && i === 1) { mid(w.a, DOOR.x - DOOR.w, 0, 4); mid(DOOR.x + DOOR.w, w.b, 0, 4); mid(DOOR.x - DOOR.w, DOOR.x + DOOR.w, 0, 4, y9, y0 + DOOR.h); mid(DOOR.x - DOOR.w, DOOR.x + DOOR.w, 2.6, 4); } else mid(w.a, w.b, 0, 4);
      if (w.ax === 'z') zone.floor(w.at - WIDE / 2, (w.a + w.b) / 2, WIDE / 2, len / 2 + WIDE, 0, y1); else zone.floor((w.a + w.b) / 2, w.at + w.s * WIDE / 2, len / 2, WIDE / 2, 0, y1);
      /* blocks not yet cut free */
      for (let j = 0, n = Math.floor(len / 34); j < n; j++) {
        const u = w.a + 6 + (len - 12) * (j + 0.2 + R() * 0.6) / n, hu = 1.4 + R() * 1.6, hv = 0.7 + R() * 0.8, hy = 1 + R() * 2.1; if (busy(k, w, u, hu + 1.5) || (k === 0 && i === 1 && Math.abs(u - DOOR.x) < 12)) continue;
        both(WHITE[Math.floor(R() * 6)], SURF.stone, 0.05, (m) => put(u, y0 + hy, -hv, hu, hy, hv, m, 0.85)); const x = w.ax === 'z' ? w.at - w.s * hv : u, z = w.ax === 'z' ? u : w.at - w.s * hv, a = w.ax === 'z' ? hv : hu, b = w.ax === 'z' ? hu : hv; zone.box(x, z, a, b, 0, y0 - 1, y0 + hy * 2 - 0.04); zone.floor(x, z, a, b, 0, y0 + hy * 2);
      }
    });
  }
  for (const r of RAMPS) ramp(r, zone, R, M, L, Q);
  const a = new THREE.Group(), b = stoneMesh(L, 'coast:quarry:far'); a.add(stoneMesh(M, 'coast:quarry:pit')); const q = stoneMesh(Q, 'coast:quarry:marks'); q.castShadow = false; a.add(q);
  nearFar(g, 'coast:quarry', [-530, 70, 392], a, b, 170);
}
/* a drift of chips and dust: a low skirt, high against the face and run out to nothing, with pieces on it. `P(along, out, up)` */
function drift(M, Q, R, P, u, len) {
  const n = 5, hs = [], ws = []; for (let i = 0; i <= n; i++) { const e = Math.sin(i / n * Math.PI); hs.push(0.05 + e * (0.35 + R() * 0.4)); ws.push(0.2 + e * (1.4 + R() * 1.6)); }
  for (let i = 0; i < n; i++) { const a = u + len * i / n, b = u + len * (i + 1) / n, q = [P(a, 0, hs[i]), P(b, 0, hs[i + 1]), P(b, ws[i + 1], 0.02), P(a, ws[i], 0.02)], e = [0, 1, 2].map((j) => q[1][j] - q[0][j]), f = [0, 1, 2].map((j) => q[3][j] - q[0][j]); M.ink(0xbdb39c, SURF.plain, 0.05); if (e[2] * f[0] - e[0] * f[2] > 0) M.quad(...q); else M.quad(q[3], q[2], q[1], q[0]); }
  for (let i = 0; i < 14; i++) { const v = R() * R() * 3.2, s = 0.07 + R() * R() * 0.4, p = P(u + R() * len, v, 0.02 + Math.max(0, 0.3 - v * 0.2) + s * 0.2); Q.ink(WHITE[i % 6], SURF.stone, 0.1).at(p[0], p[1], p[2], R() * 3).box(0, 0, 0, s, s * 0.6, s * 0.8, 0, 0.8); } Q.at(0, 0, 0);
}
/* is a ramp in the way there */
function busy(k, w, u, r) { const q = RAMPS[k]; return q.ax === w.ax && Math.abs(q.c[0] - w.at) < 1 && u > Math.min(q.a, q.b) - r && u < Math.max(q.a, q.b) + r + 5; }

/* rubble tipped against a face and trodden flat on top. It leans a little outward at its foot; its solid is as steep as its side */
function ramp(r, zone, R, M, L, Q) {
  const n = 12, face = r.c[0], lip = r.c[1], P = (u, v, y) => (r.ax === 'z' ? [v, y, u] : [u, y, v]), sg = Math.sign(lip - face), at = (t) => lerp(r.a, r.b, t), hy = (t) => lerp(r.y[0], r.y[1], t);
  const lay = (m, cnt, rough) => { for (let i = 0; i < cnt; i++) {
    const t0 = i / cnt, t1 = (i + 1) / cnt, y0 = hy(t0), y1 = hy(t1), w0 = (y0 - r.y[0]) * 0.2, w1 = (y1 - r.y[0]) * 0.2, tone = i % 3 ? 0xcfc6b0 : 0xc2b8a1;
    const q = (a, b, c, d, out) => { const e = [0, 1, 2].map((j) => b[j] - a[j]), f = [0, 1, 2].map((j) => d[j] - a[j]), nx = e[1] * f[2] - e[2] * f[1], ny = e[2] * f[0] - e[0] * f[2], nz = e[0] * f[1] - e[1] * f[0]; if (nx * out[0] + ny * out[1] + nz * out[2] > 0) m.quad(a, b, c, d); else m.quad(d, c, b, a); }, o = P(0, sg, 0);
    m.ink(tone, SURF.stone, 0.08); q(P(at(t0), face, y0), P(at(t1), face, y1), P(at(t1), lip, y1), P(at(t0), lip, y0), [0, 1, 0]);
    m.ink(0xb4aa94, SURF.plain, 0.1); q(P(at(t0), lip, y0), P(at(t1), lip, y1), P(at(t1), lip + sg * w1 * rough, r.y[0] - 0.3), P(at(t0), lip + sg * w0 * rough, r.y[0] - 0.3), o);
  } };
  lay(M, n, 1); lay(L, 3, 1);
  /* its head, out past the last of the slope, level with the ledge */
  const cu = r.b + Math.sign(r.b - r.a) * 1.6, cv = (face + lip) / 2, hh = r.y[1] - r.y[0], hx = r.ax === 'z' ? Math.abs(lip - face) / 2 : 1.6, hz = r.ax === 'z' ? 1.6 : Math.abs(lip - face) / 2, c = P(cu, cv, 0);
  for (const m of [M, L]) m.ink(0xc4baa4, SURF.stone, 0.08).box(c[0], r.y[0] + hh / 2 - 0.15, c[2], hx, hh / 2 + 0.15, hz, 0, 0.9);
  zone.box(c[0], c[2], hx, hz, 0, r.y[0] - 1, r.y[1] - 0.05); zone.floor(c[0], c[2], hx, hz, 0, r.y[1]);
  const mu = (r.a + r.b) / 2, hl = Math.abs(r.b - r.a) / 2, m = P(mu, cv, 0), t = (u) => (u - r.a) / (r.b - r.a);
  zone.floor(m[0], m[2], r.ax === 'z' ? hx : hl, r.ax === 'z' ? hl : hz, 0, r.ax === 'z' ? (lx, lz) => hy(t(mu + lz)) : (lx) => hy(t(mu + lx)));
  for (let i = 0; i < 14; i++) for (let l = 0; l < 3; l++) { const y = hy(i / 14) - 0.12, h = y - r.y[0], u = at((i + 0.5) / 14), w = h * 0.2 * (1 - (l + 0.6) / 3), p = P(u, cv + sg * w / 2, 0), hv = Math.abs(lip - face) / 2 + w / 2; if (h > 0.3) zone.box(p[0], p[2], r.ax === 'z' ? hv : hl / 14, r.ax === 'z' ? hl / 14 : hv, 0, r.y[0] + (l ? h * l / 3 : -1), r.y[0] + h * (l + 1) / 3); }
  /* loose stones along its foot and its edge, too small to stop anyone */
  for (let i = 0; i < 46; i++) { const f = R(), y = hy(f) - r.y[0], v = R(), p = P(at(f), lip + sg * (y * 0.2 * v + 0.06), r.y[0] + y * (1 - v)), s = 0.12 + R() * 0.3; Q.ink(WHITE[i % 6], SURF.stone, 0.12); Q.at(p[0], p[1], p[2], R() * 3).box(0, 0, 0, s, s * 0.7, s * 0.8, 0, 0.8); } Q.at(0, 0, 0);
}
