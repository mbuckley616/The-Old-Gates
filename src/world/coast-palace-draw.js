/* The palace that is the bridge (Session 3704): what it is drawn and made solid with. Only `coast-palace*.js` reads this.
   Everything is in the palace's own frame: x across (west -, sea +), y up from the water, z along (north -, south +), its
   middle over the great arch, which is (430, 0, -165) in the region; nothing is turned, so north is still -z.
   Every part is written once and run twice: `B.fine` true draws it as it is a few metres off and makes it solid; `B.fine`
   false draws the same shape plainly, for the far side of a level of detail, and touches nothing in the zone */
import { Mesher, SURF } from './kit.js';
import { PLAN } from './coast-plan.js';

export const AT = PLAN.palace, OX = AT.x, OZ = AT.z;
/* pale stone, red tile, and gilt where the sun finds it (matt gold: the kit's own gilt is lit from inside, for magic) */
export const C = { stone: 0xe2d2ae, pale: 0xf5e3bd, dress: 0xf1e3c2, dark: 0xb7a37f, wet: 0x7d7460, tile: 0xb65a36, tile2: 0xa34d2d, lead: 0x8f9694, gilt: 0xf2b53a, glass: 0x4a5a68, wood: 0x6b4527, iron: 0x33312f, pave: 0xd8c9a6, pave2: 0xb9a680, crimson: 0x9a1f22, green: 0x46632f, vault: 0xf2e9dc, sky: 0xb4cdf0 };
const S = SURF, PI = Math.PI, val = (f, a) => (typeof f === 'function' ? f(a) : f);
export const G4 = (n) => Array.from({ length: n }, (_, i) => i);

export class Pal {
  constructor(fine, zone, seed = 3704) { this.fine = fine; this.zone = fine ? zone : null; this.M = new Mesher(seed).at(OX, 0, OZ, 0); this.k = 1; this.lit = []; }
  ink(hex, surf = S.plain, jit = 0.03) { this.M.ink(hex, surf, jit); return this; }
  wall(hex = C.stone) { return this.ink(hex, S.slab, 0.02); }          /* great courses of dressed stone */
  dress(hex = C.dress) { return this.ink(hex, S.plain, 0.02); }        /* what is carved */
  mesh(name) { const m = this.M.mesh(name); return m; }

  /* ---- solid ---- */
  hard(x0, x1, y0, y1, z0, z1) { if (this.zone && x1 > x0 && z1 > z0 && y1 > y0) this.zone.box(OX + (x0 + x1) / 2, OZ + (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y0, y1); return this; }
  floor(x0, x1, z0, z1, y) { if (this.zone) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; this.zone.floor(OX + cx, OZ + cz, (x1 - x0) / 2, (z1 - z0) / 2, 0, typeof y === 'function' ? (lx, lz) => y(cx + lx, cz + lz) : y); } return this; }
  post(x, z, r, y0, y1) { if (this.zone) this.zone.circle(OX + x, OZ + z, r, y0, y1); return this; }

  /* ---- faces ---- */
  /* four corners, or three, turned to look the way `n` points */
  qn(a, b, c, d, n, ka = this.k, kb = ka, kc = ka, kd = ka) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], e = d || c, vx = c[0] - a[0] + (e[0] - b[0]) * 0, vy = c[1] - a[1], vz = c[2] - a[2];
    const s = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
    if (d) { if (s >= 0) this.M.quad(a, b, c, d, ka, kb, kc, kd); else this.M.quad(d, c, b, a, kd, kc, kb, ka); } else if (s >= 0) this.M.tri(a, b, c, ka, kb, kc); else this.M.tri(c, b, a, kc, kb, ka);
    return this;
  }
  /* a box by its corners. `skip`, letters: w e n s t b are left undrawn. `solid`: also a body's, and stood on */
  bx(x0, x1, y0, y1, z0, z1, skip = '', solid = false, foot = 1) {
    const k = this.k, f = k * foot, h = (c) => !skip.includes(c);
    if (h('w')) this.M.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], f, f, k, k);
    if (h('e')) this.M.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], f, f, k, k);
    if (h('s')) this.M.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], f, f, k, k);
    if (h('n')) this.M.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], f, f, k, k);
    if (h('t')) this.M.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], k, k, k, k);
    if (h('b')) this.M.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], k * 0.7, k * 0.7, k * 0.7, k * 0.7);
    if (solid) { this.hard(x0, x1, y0, y1, z0, z1); this.floor(x0, x1, z0, z1, y1); }
    return this;
  }
  /* a wall's face: side 'w' 'e' 'n' 's' at `at` (its x, or its z). A place on it is (a, y, d): along it by the real x or z,
     up, and out from it */
  face(side, at) {
    const X = side === 'w' || side === 'e', o = side === 'e' || side === 's' ? 1 : -1, n = X ? [o, 0, 0] : [0, 0, o];
    return { side, at, X, o, n, P: X ? (a, y, d = 0) => [at + o * d, y, a] : (a, y, d = 0) => [a, y, at + o * d], along: X ? [0, 0, 1] : [1, 0, 0] };
  }
  fq(F, a0, a1, y0, y1, d = 0, k0 = this.k, k1 = this.k) {
    if (a1 - a0 < 1e-4) return this; const A = val(y0, a0), Bq = val(y0, a1), Cq = val(y1, a1), D = val(y1, a0); if (Cq - Bq < 1e-4 && D - A < 1e-4) return this;
    return this.qn(F.P(a0, A, d), F.P(a1, Bq, d), F.P(a1, Cq, d), F.P(a0, D, d), F.n, k0, k0, k1, k1);
  }
  /* something standing out from a face: front, sides, top and under */
  out(F, a0, a1, y0, y1, d, d0 = 0, ends = true) {
    this.fq(F, a0, a1, y0, y1, d); const P = F.P, up = [0, 1, 0], dn = [0, -1, 0], k = this.k;
    this.qn(P(a0, y1, d0), P(a1, y1, d0), P(a1, y1, d), P(a0, y1, d), up); this.qn(P(a0, y0, d0), P(a1, y0, d0), P(a1, y0, d), P(a0, y0, d), dn, k * 0.62);
    if (ends) for (const [a, s] of [[a0, -1], [a1, 1]]) this.qn(P(a, y0, d0), P(a, y0, d), P(a, y1, d), P(a, y1, d0), F.along.map((q) => q * s));
    return this;
  }
  /* a cornice: three steps out (one, far off) */
  cornice(F, a0, a1, y, h = 1.1, d = 0.9, e = d) {
    this.dress(); if (!this.fine) return this.out(F, a0 - e, a1 + e, y - h * 0.7, y, d);
    this.out(F, a0 - e * 0.35, a1 + e * 0.35, y - h, y - h * 0.62, d * 0.35); this.out(F, a0 - e * 0.7, a1 + e * 0.7, y - h * 0.62, y - h * 0.3, d * 0.7);
    if (h >= 1.3) { const n = Math.round((a1 - a0) / 1.25), q = (a1 - a0) / n; for (let i = 0; i < n; i++) { const c = a0 + (i + 0.5) * q; this.fq(F, c - 0.24, c + 0.24, y - h * 0.62 - 0.34, y - h * 0.62, d * 0.66); for (const s of [-1, 1]) this.qn(F.P(c + s * 0.24, y - h * 0.62 - 0.34, d * 0.35), F.P(c + s * 0.24, y - h * 0.62 - 0.34, d * 0.66), F.P(c + s * 0.24, y - h * 0.62, d * 0.66), F.P(c + s * 0.24, y - h * 0.62, d * 0.35), F.along.map((v) => v * s)); this.qn(F.P(c - 0.24, y - h * 0.62 - 0.34, d * 0.35), F.P(c + 0.24, y - h * 0.62 - 0.34, d * 0.35), F.P(c + 0.24, y - h * 0.62 - 0.34, d * 0.66), F.P(c - 0.24, y - h * 0.62 - 0.34, d * 0.66), [0, -1, 0], this.k * 0.6); } }   /* the little blocks under it */
    return this.out(F, a0 - e, a1 + e, y - h * 0.3, y, d);
  }
  band(F, a0, a1, y, h = 0.4, d = 0.18) { this.dress(); return this.fine ? this.out(F, a0, a1, y, y + h, d, 0, false) : this; }
  /* a flat pillar on a face, with its foot and head */
  pil(F, a, y0, y1, w = 0.9, d = 0.35) {
    this.dress(); if (!this.fine) { if (w > 1.2) this.out(F, a - w / 2, a + w / 2, y0, y1, d); return this; }
    this.out(F, a - w / 2, a + w / 2, y0, y1 - 0.7, d); this.out(F, a - w / 2 - 0.12, a + w / 2 + 0.12, y0, y0 + 0.7, d + 0.12); return this.out(F, a - w / 2 - 0.16, a + w / 2 + 0.16, y1 - 0.7, y1, d + 0.16);
  }
  /* the curve over an opening: its points from left to right */
  curve(h, n) { const r = h.w / 2, rise = h.rise === undefined ? r : h.rise, sp = h.y1 - rise; return G4(n + 1).map((i) => { const t = PI - (i / n) * PI; return [h.c + Math.cos(t) * r, sp + Math.sin(t) * rise]; }); }

  /* a face with openings in it. holes: { c, w, y0, y1, rise (0: square-headed; left out: half round), kind: 'win' | 'open' |
     'blind' | 'door', dep }. A window is a pane at the back of its depth, and far off a painted one */
  /* the glass of one window: rooms run to about three windows, and a room is dark, lit, or lit low. By day all are alike */
  pane(o, along, y) {
    const r = Math.sin(Math.round(o) * 12.9 + Math.floor((along + 400) / 8.2) * 78.2 + Math.round(y / 3) * 37.7) * 43758.5, q = r - Math.floor(r);
    if (q < 0.5) this.ink(0x36424c, S.plain, 0.06); else { const s = r * 7.31 - Math.floor(r * 7.31); this.ink(C.glass, (q < 0.66 ? 5 : q < 0.85 ? 5.2 : 5.38) + 0.0005 + s * 0.018 /* when the room goes dark (world/kit.js; Session 3735) */, 0.06); } return this;
  }
  front(F, a0, a1, y0, y1, holes = [], o = {}) {
    /* an opening that lies partly under another was walled up by the other's own strip of wall: such a wall is laid in two courses, at a height no opening
       crosses (Session 3758: three doorways on the roof walks were drawn half filled) */
    { const H = holes.filter((h) => (this.fine || h.kind === 'open') && typeof h.y0 === 'number' && typeof h.y1 === 'number' && h.y1 > h.y0);
      for (const p of H) for (const q of H) if (p.y1 < q.y0 && Math.abs(p.c - q.c) < (p.w + q.w) / 2) { const Y = (p.y1 + q.y0) / 2; if (holes.some((h) => h.y0 < Y && h.y1 > Y)) continue;
        this.front(F, a0, a1, y0, Y, holes.filter((h) => h.y1 <= Y), o); return this.front(F, a0, a1, Y, y1, holes.filter((h) => h.y1 > Y), o); } }
    const hs = [...holes].sort((p, q) => p.c - q.c), n = o.seg || (this.fine ? 10 : 5), foot = o.foot || 1, cut = (h) => this.fine || h.kind === 'open'; let a = a0; const hex = o.hex, surf = o.surf !== undefined ? o.surf : typeof y0 === 'number' && (y0 >= 44 || o.smooth) ? S.plain : S.slab   /* cut in great blocks at the foot, smooth above */, ink = () => this.ink(hex === undefined ? C.stone : hex, surf, 0.02), k0 = this.k * foot, k1 = this.k;
    ink();
    for (const h of hs) {
      if (!cut(h)) continue; const l = h.c - h.w / 2, r = h.c + h.w / 2; this.fq(F, a, l, y0, y1, 0, k0, k1); a = r;
      this.fq(F, l, r, y0, h.y0, 0, k0, k1);
      if (h.rise === 0) { this.fq(F, l, r, h.y1, y1); continue; }
      const p = this.curve(h, n); for (let i = 0; i < n; i++) { const u = p[i], v = p[i + 1]; this.qn(F.P(u[0], u[1]), F.P(v[0], v[1]), F.P(v[0], val(y1, v[0])), F.P(u[0], val(y1, u[0])), F.n); }
    }
    this.fq(F, a, a1, y0, y1, 0, k0, k1);
    for (const h of hs) this.inset(F, h, n, ink);
    return this;
  }
  inset(F, h, n, ink) {
    const l = h.c - h.w / 2, r = h.c + h.w / 2, dep = h.dep === undefined ? 0.5 : h.dep, y0l = val(h.y0, l), y0r = val(h.y0, r), rise = h.rise === undefined ? h.w / 2 : h.rise, sp = h.y1 - rise, P = F.P, A = F.along, kind = h.kind || 'win', p = rise ? this.curve(h, n) : [[l, h.y1], [r, h.y1]];
    if (!this.fine && kind !== 'open') {   /* painted: a pale surround and a dark pane */
      if (kind === 'blind') return; this.dress(); this.shape(F, [[l - 0.35, y0l - 0.25], [r + 0.35, y0l - 0.25], [r + 0.35, sp], ...(rise ? this.curve({ ...h, w: h.w + 0.7, rise: rise + 0.35, y1: h.y1 + 0.35 }, 4).slice(1, -1).reverse() : []), [l - 0.35, rise ? sp : h.y1]].map((q) => (rise ? q : [q[0], q[1] === sp ? h.y1 + 0.3 : q[1] === h.y1 ? h.y1 + 0.3 : q[1]])), 0.06);
      if (kind === 'door') this.ink(C.wood, S.wood, 0.05); else this.pane(F.o, h.c, y0l); this.shape(F, [[l, y0l], [r, y0r], [r, sp], ...(rise ? this.curve(h, 4).slice(1, -1).reverse() : []), [l, sp]], 0.12); return;
    }
    if (kind === 'open' && !dep) return;
    ink(); const k = this.k * 0.86;
    this.qn(P(l, y0l, 0), P(l, y0l, -dep), P(l, sp, -dep), P(l, sp, 0), A, k); this.qn(P(r, y0r, 0), P(r, y0r, -dep), P(r, sp, -dep), P(r, sp, 0), A.map((q) => -q), k);
    if (!h.nosill) this.qn(P(l, y0l, 0), P(r, y0r, 0), P(r, y0r, -dep), P(l, y0l, -dep), [0, 1, 0], this.k);
    for (let i = 0; i + 1 < p.length; i++) { const u = p[i], v = p[i + 1], m = (u[0] + v[0]) / 2 - h.c; this.qn(P(u[0], u[1], 0), P(v[0], v[1], 0), P(v[0], v[1], -dep), P(u[0], u[1], -dep), [-A[0] * m, rise ? -Math.max(0.2, (u[1] + v[1]) / 2 - sp) : -1, -A[2] * m], k * 0.9); }
    if (kind === 'open') { if (h.ring) this.ring(F, h, n, h.ring); return; }
    const d = -dep; if (kind === 'blind') { this.shape(F, [[l, y0l], [r, y0r], [r, sp], ...p.slice(1, -1).reverse(), [l, sp]], d, k); return; }
    if (kind === 'door') { this.ink(C.wood, S.wood, 0.08); this.shape(F, [[l, y0l], [r, y0r], [r, sp], ...p.slice(1, -1).reverse(), [l, sp]], d); this.ink(C.iron); this.out(F, h.c - 0.03, h.c + 0.03, y0l, h.y1 - 0.05, d + 0.03, d); for (const t of [0.16, 0.5, 0.8]) { const y = y0l + (sp - y0l) * t; this.out(F, l + 0.08, r - 0.08, y, y + 0.13, d + 0.04, d, false); } this.ink(C.gilt); for (const s of [-1, 1]) this.out(F, h.c + s * 0.3 - 0.07, h.c + s * 0.3 + 0.07, y0l + 1.05, y0l + 1.25, d + 0.12, d); }
    else { this.pane(F.o, h.c, y0l); this.shape(F, [[l, y0l], [r, y0r], [r, sp], ...p.slice(1, -1).reverse(), [l, sp]], d); this.ink(0xcfc6b0); const bars = h.w > 1.6 ? 2 : 1; for (let i = 1; i <= bars; i++) { const x = l + (h.w * i) / (bars + 1); this.fq(F, x - 0.05, x + 0.05, y0l, sp + rise * 0.86, d + 0.06); } const m = Math.max(1, Math.round((sp - y0l) / 1.5)); for (let i = 1; i <= m; i++) { const y = y0l + ((sp - y0l) * i) / m; this.fq(F, l, r, y - 0.05, y + 0.05, d + 0.07); } }
    if (h.bare) return; this.ring(F, h, n, h.ring || 0.28);
    this.dress(); if (kind !== 'door') this.out(F, l - 0.45, r + 0.45, y0l - 0.3, y0l, 0.34);
    if (h.hood) { const y = h.y1 + 0.5; this.out(F, l - 0.55, r + 0.55, y, y + 0.28, 0.5); if (h.hood > 1) { const t = [P(l - 0.55, y + 0.28, 0.4), P(r + 0.55, y + 0.28, 0.4), P(h.c, y + 1.15, 0.4)], b = [P(l - 0.55, y + 0.28, 0), P(r + 0.55, y + 0.28, 0), P(h.c, y + 1.15, 0)]; this.qn(t[0], t[1], t[2], null, F.n); this.qn(t[0], t[2], b[2], b[0], [-A[0], 1, -A[2]]); this.qn(t[1], t[2], b[2], b[1], [A[0], 1, A[2]]); } }
  }
  /* the dressed stones round an opening, standing out by a hand */
  ring(F, h, n, w, d = 0.14) {
    this.dress(); const l = h.c - h.w / 2, r = h.c + h.w / 2, rise = h.rise === undefined ? h.w / 2 : h.rise, sp = h.y1 - rise, P = F.P, A = F.along;
    if (sp - val(h.y0, h.c) > 0.05 && !h.nojamb) { this.out(F, l - w, l, val(h.y0, l), rise ? sp : h.y1 + w, d); this.out(F, r, r + w, val(h.y0, r), rise ? sp : h.y1 + w, d); }
    if (!rise) return this.out(F, l, r, h.y1, h.y1 + w, d, 0, false);
    const p = this.curve(h, n), q = this.curve({ ...h, w: h.w + 2 * w, rise: rise + w, y1: h.y1 + w }, n);
    for (let i = 0; i < n; i++) { this.qn(P(p[i][0], p[i][1], d), P(p[i + 1][0], p[i + 1][1], d), P(q[i + 1][0], q[i + 1][1], d), P(q[i][0], q[i][1], d), F.n); if (this.fine) { const m = (q[i][0] + q[i + 1][0]) / 2 - h.c; this.qn(P(q[i][0], q[i][1], 0), P(q[i + 1][0], q[i + 1][1], 0), P(q[i + 1][0], q[i + 1][1], d), P(q[i][0], q[i][1], d), [A[0] * m, 1, A[2] * m]); this.qn(P(p[i][0], p[i][1], 0), P(p[i + 1][0], p[i + 1][1], 0), P(p[i + 1][0], p[i + 1][1], d), P(p[i][0], p[i][1], d), [-A[0] * m, -1, -A[2] * m], this.k * 0.8); } }
    if (this.fine && w > 0.25) this.out(F, h.c - w * 0.42, h.c + w * 0.42, h.y1 - 0.1, h.y1 + w * 1.35, d + 0.14);   /* the keystone */
    return this;
  }
  /* a flat shape on a face from its outline, fanned from its first corner */
  shape(F, pts, d = 0, k = this.k) { for (let i = 1; i + 1 < pts.length; i++) this.qn(F.P(...pts[0], d), F.P(...pts[i], d), F.P(...pts[i + 1], d), null, F.n, k); return this; }

  /* a wall with a thickness, seen from both sides and through its openings, and solid as drawn. ax 'x': it runs along z and
     is x lo to hi thick; ax 'z': it runs along x */
  screen(ax, lo, hi, a0, a1, y0, y1, holes, o = {}) {
    const F1 = this.face(ax === 'x' ? 'w' : 'n', lo), F2 = this.face(ax === 'x' ? 'e' : 's', hi), hs = [...holes].sort((p, q) => p.c - q.c), n = o.seg || (this.fine ? 10 : 5);
    if (o.one !== 2) this.front(F1, a0, a1, y0, y1, hs.map((h) => ({ ...h, kind: 'open', dep: hi - lo })), o);
    if (o.one !== 1) this.front(F2, a0, a1, y0, y1, hs.map((h) => ({ ...h, kind: 'open', dep: o.one === 2 ? hi - lo : 0 })), o);
    if (o.one === undefined) for (const h of hs) if (h.ring) this.ring(F2, h, n, h.ring);
    if (!this.zone) return this; const H = (a, b, ya, yb) => (ax === 'x' ? this.hard(lo, hi, ya, yb, a, b) : this.hard(a, b, ya, yb, lo, hi)), top = val(y1, a0); let a = a0 - (o.wide || 0);   /* `wide`: its ends run on into the masses beside it, so that nobody is caught between two solids */
    for (const h of hs) {
      const l = h.c - h.w / 2, r = h.c + h.w / 2, rise = h.rise === undefined ? h.w / 2 : h.rise; H(a, l, y0, top); a = r;
      const b0 = val(h.y0, l), b1 = val(h.y0, r); if (Math.abs(b0 - b1) < 0.01) H(l, r, y0, b0); else for (let i = 0; i < 4; i++) H(l + (h.w * i) / 4, l + (h.w * (i + 1)) / 4, y0, Math.min(b0, b1) + Math.abs(b1 - b0) * (b1 > b0 ? i : 3 - i) / 4);
      if (!rise) H(l, r, h.y1, top); else { const m = Math.min(30, Math.max(10, 2 * Math.ceil(h.w / 2))), p = this.curve(h, m); for (let i = 0; i < m; i++) H(p[i][0], p[i + 1][0], (p[i][1] + p[i + 1][1]) / 2, top); }
    }
    H(a, a1 + (o.wide || 0), y0, top); return this;
  }
  /* a barrel over a way: ax 'z' runs along z. Seen from under; solid above */
  vault(ax, c, w, spring, rise, a0, a1, top, o = {}) {
    const n = this.fine ? 12 : 6, p = this.curve({ c, w, y1: spring + rise, rise }, n), Q = ax === 'z' ? (u, y, a) => [u, y, a] : (u, y, a) => [a, y, u];
    for (let i = 0; i < n; i++) { this.ink(o.sky && Math.abs(i + 0.5 - n / 2) < n / 4 ? C.sky : o.hex || C.vault, S.plain, 0.02); const u = p[i], v = p[i + 1], m = (u[0] + v[0]) / 2 - c; this.qn(Q(u[0], u[1], a0), Q(v[0], v[1], a0), Q(v[0], v[1], a1), Q(u[0], u[1], a1), ax === 'z' ? [-m, -Math.max(0.3, (u[1] + v[1]) / 2 - spring), 0] : [0, -Math.max(0.3, (u[1] + v[1]) / 2 - spring), -m], this.k * 0.92); if (this.zone) { const y = (u[1] + v[1]) / 2; if (ax === 'z') this.hard(u[0], v[0], y, top, a0, a1); else this.hard(a0, a1, y, top, u[0], v[0]); } }
    /* its ribs */
    if (this.fine) { this.dress(); const rw = o.rib || 0.5, rd = 0.35, q = this.curve({ c, w: w - 2 * rd, y1: spring + rise - rd, rise: rise - rd * 0.5 }, n); for (const a of o.ribs || []) for (let i = 0; i < n; i++) { const u = q[i], v = q[i + 1], U = p[i], V = p[i + 1], m = (u[0] + v[0]) / 2 - c, dn = ax === 'z' ? [-m, -3, 0] : [0, -3, -m]; this.qn(Q(u[0], u[1], a - rw), Q(v[0], v[1], a - rw), Q(v[0], v[1], a + rw), Q(u[0], u[1], a + rw), dn, this.k * 0.95); for (const s of [-1, 1]) this.qn(Q(u[0], u[1], a + s * rw), Q(v[0], v[1], a + s * rw), Q(V[0], V[1], a + s * rw), Q(U[0], U[1], a + s * rw), ax === 'z' ? [0, 0, s] : [s, 0, 0], this.k * 0.85); } }
    return this;
  }
  /* a stone rail from A to B (either may be higher): solid, and stood on by whoever jumps up */
  rail(A, B, h = 1.05, o = {}) {
    const L = Math.hypot(B[0] - A[0], B[2] - A[2]), t = o.t || 0.2, X = Math.abs(B[2] - A[2]) > Math.abs(B[0] - A[0]), at = (u) => [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u];
    const bar = (u0, u1, y0, y1, w) => { const p = at(u0), q = at(u1), s = X ? [w, 0] : [0, w], c = (e, k, y) => [e[0] + s[0] * k, e[1] + y, e[2] + s[1] * k]; for (const k of [-1, 1]) this.qn(c(p, k, y0), c(q, k, y0), c(q, k, y1), c(p, k, y1), X ? [k, 0, 0] : [0, 0, k]); this.qn(c(p, -1, y1), c(q, -1, y1), c(q, 1, y1), c(p, 1, y1), [0, 1, 0]); };
    this.dress(); if (!this.fine) { this.ink(C.stone); bar(0, 1, 0, h, t * 0.8); return this; }
    bar(0, 1, 0, 0.2, t); bar(0, 1, h - 0.2, h, t + 0.04);
    const posts = Math.max(1, Math.round(L / (o.bay || 4.5))); for (let i = 0; i <= posts; i++) { const p = at(i / posts), w = 0.3; this.bx(p[0] - w, p[0] + w, p[1], p[1] + h + 0.12, p[2] - w, p[2] + w, 'b'); }
    if (!o.solid) for (let i = 0; i < posts; i++) { const m = Math.max(1, Math.round((L / posts - 0.6) / 0.62)); for (let j = 0; j < m; j++) { const p = at((i + 0.08 + ((j + 0.5) / m) * 0.84) / posts), w = 0.085; this.bx(p[0] - w, p[0] + w, p[1] + 0.18, p[1] + h - 0.18, p[2] - w, p[2] + w, 'tb'); } } else bar(0, 1, 0.2, h - 0.2, t * 0.8);
    if (this.zone) { const n = Math.abs(B[1] - A[1]) < 0.05 ? 1 : Math.ceil(L / 1.6); for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n), y = Math.min(p[1], q[1]); this.zone.wall(OX + p[0], OZ + p[2], OX + q[0], OZ + q[2], t * 2, y - 0.1, Math.max(p[1], q[1]) + h); this.floor(Math.min(p[0], q[0]) - (X ? t : 0), Math.max(p[0], q[0]) + (X ? t : 0), Math.min(p[2], q[2]) - (X ? 0 : t), Math.max(p[2], q[2]) + (X ? 0 : t), (p[1] + q[1]) / 2 + h); } }
    return this;
  }
  /* a roof whose four sides lean in to a flat top (or a point): `ix`, `iz` how far in. Walked on as drawn, solid within */
  hip(x0, x1, z0, z1, y, rise, ix, iz, o = {}) {
    const a = [x0, y, z0], b = [x1, y, z0], c = [x1, y, z1], d = [x0, y, z1], Y = y + rise, A = [x0 + ix, Y, z0 + iz], Bq = [x1 - ix, Y, z0 + iz], Cq = [x1 - ix, Y, z1 - iz], D = [x0 + ix, Y, z1 - iz], k = this.k;
    const slope = (p, q, r, s, n) => { const m = this.fine ? Math.max(1, Math.round(rise / 2.4)) : 1, L = (u, v, t) => [0, 1, 2].map((i) => u[i] + (v[i] - u[i]) * t); for (let i = 0; i < m; i++) { const t0 = i / m, t1 = (i + 1) / m; if (Math.hypot(r[0] - s[0], r[2] - s[2]) < 0.01 && i === m - 1) this.qn(L(p, s, t0), L(q, r, t0), r, null, n, k * 0.94); else this.qn(L(p, s, t0), L(q, r, t0), L(q, r, t1), L(p, s, t1), n, k * (0.9 + 0.1 * t0)); } };
    const ink = () => this.ink(o.hex || C.tile, S.stone, 0.05); ink(); if (iz) { slope(b, a, A, Bq, [0, 0.4, -1]); slope(d, c, Cq, D, [0, 0.4, 1]); } slope(c, b, Bq, Cq, [1, 0.4, 0]); slope(a, d, D, A, [-1, 0.4, 0]);
    if (Bq[0] - A[0] > 0.1) { this.ink(C.lead, S.plain, 0.05); this.qn(A, Bq, Cq, D, [0, 1, 0]); }
    if (o.crest !== false && Bq[0] - A[0] > 0.1) { this.ink(o.crest || C.dress); const w = 0.16, e = 0.32; for (const x of [A[0], Bq[0]]) this.bx(x - w, x + w, Y - 0.05, Y + e, A[2], D[2], 'b'); if (iz) for (const z of [A[2], D[2]]) this.bx(A[0], Bq[0], Y - 0.05, Y + e, z - w, z + w, 'b'); }
    /* the hips' own ridges */
    if (this.fine && iz) { this.ink(C.tile2, S.plain, 0.05); for (const [p, q] of [[a, A], [b, Bq], [c, Cq], [d, D]]) { const w = 0.16, sx = Math.sign(q[0] - p[0]), sz = Math.sign(q[2] - p[2]); this.qn([p[0] - sx * w, p[1], p[2] + sz * w * 2], [q[0] - sx * w, q[1], q[2] + sz * w * 2], [q[0], q[1] + 0.3, q[2]], [p[0], p[1] + 0.3, p[2]], [-sx, 0.6, 0]); this.qn([p[0] + sx * w * 2, p[1], p[2] - sz * w], [q[0] + sx * w * 2, q[1], q[2] - sz * w], [q[0], q[1] + 0.3, q[2]], [p[0], p[1] + 0.3, p[2]], [0, 0.6, -sz]); } }
    if (this.zone) {
      this.floor(x0, x1, z0, z1, (x, z) => { const u = Math.min((x - x0) / ix, (x1 - x) / ix, iz ? (z - z0) / iz : 9, iz ? (z1 - z) / iz : 9); return y + rise * Math.max(0, Math.min(1, u)); });
      const m = Math.max(2, Math.round(rise / 1.6)); for (let i = 0; i < m; i++) { const t = (i + 1) / m; this.hard(x0 + ix * t, x1 - ix * t, y + (rise * i) / m, y + rise * t - 0.15, z0 + iz * t, z1 - iz * t); }
    }
    return this;
  }
  /* a round tower from y0 to y1, faces and all, with rings; and its cone and gilt point */
  drum(x, z, r, y0, y1, o = {}) {
    const n = o.n || (this.fine ? 14 : 8); this.wall(o.hex); if (o.surf !== undefined) this.ink(o.hex || C.stone, o.surf, 0.02);
    if (o.corbel) { this.M.drum(x, y0 - o.corbel, z, r * 0.12, r, o.corbel, n, false, 0.7); if (this.zone) for (const t of [0.35, 0.7]) this.post(x, z, r * t, y0 - o.corbel * (1 - t + 0.2), y0); }
    this.M.drum(x, y0, z, r, r * (o.taper || 1), y1 - y0, n, true, o.foot || 0.9); this.post(x, z, r, y0, y1);
    this.dress(); for (const y of o.rings || []) this.M.drum(x, y, z, r + 0.3, r + 0.38, 0.55, n, true, 0.9, this.fine);
    if (this.fine) for (const [y, h, w] of o.wins || []) for (const a of o.at || [0, PI / 2, PI, -PI / 2]) { const ca = Math.cos(a), sa = Math.sin(a), R = r * Math.cos(PI / n) + 0.02, P = (u, v, d) => [x + ca * (R + d) - sa * u, v, z + sa * (R + d) + ca * u], nn = [ca, 0, sa]; this.dress(); this.qn(P(-w / 2 - 0.22, y - 0.22, 0.1), P(w / 2 + 0.22, y - 0.22, 0.1), P(w / 2 + 0.22, y + h + 0.25, 0.1), P(-w / 2 - 0.22, y + h + 0.25, 0.1), nn); this.pane(x + ca * 3, z + sa * 3, y); this.qn(P(-w / 2, y, 0.14), P(w / 2, y, 0.14), P(w / 2, y + h, 0.14), P(-w / 2, y + h, 0.14), nn); }
    if (o.cone) this.cone(x, z, r + (o.eave || 0.55), y1, o.cone, n, o.tile);
    return this;
  }
  cone(x, z, r, y, h, n = 12, hex = C.tile2) {
    this.ink(hex, S.stone, 0.05); this.M.drum(x, y, z, r, r * 0.34, h * 0.6, n, false, 0.88, this.fine); this.M.drum(x, y + h * 0.6, z, r * 0.34, 0, h * 0.4, n, false, 1);
    this.point(x, z, y + h - 0.7, Math.max(2, h * 0.16)); if (this.zone) for (let i = 0; i < 5; i++) this.post(x, z, Math.max(0.2, r * (1 - (i + 0.8) / 5.4)), y + (h * i) / 5, y + (h * (i + 1)) / 5);
    return this;
  }
  point(x, z, y, h) { this.ink(C.gilt); this.M.drum(x, y, z, 0.16, 0.05, h, 5, true, 1); if (this.fine) this.M.drum(x, y + h * 0.35, z, 0.1, 0.34, 0.3, 6, true, 1).drum(x, y + h * 0.35 + 0.3, z, 0.34, 0.1, 0.3, 6, true, 1); return this; }
  /* a dormer in a roof's slope looking the way of F: its front at F's face */
  dormer(F, a, y, w = 1.7, h = 2.4, back = 4) {
    const P = F.P, A = F.along, l = a - w / 2, r = a + w / 2, up = h * 0.42;
    this.front(F, l, r, y, y + h, [{ c: a, w: w * 0.56, y0: y + 0.45, y1: y + h - 0.3, rise: 0, dep: 0.3, bare: true }], { hex: C.pale, surf: S.plain });
    this.ink(C.pale); for (const [q, s] of [[l, -1], [r, 1]]) this.qn(P(q, y, 0), P(q, y + h, 0), P(q, y + h, -back), P(q, y, -back), A.map((v) => v * s));
    if (this.zone) { const p = P(l, y, 0), q = P(r, y, -back); this.hard(Math.min(p[0], q[0]), Math.max(p[0], q[0]), y, y + h + up * 0.6, Math.min(p[2], q[2]), Math.max(p[2], q[2])); }
    this.shape(F, [[l - 0.2, y + h], [r + 0.2, y + h], [a, y + h + up]], 0.05); this.ink(C.tile2, S.plain, 0.05);
    for (const s of [-1, 1]) { const e = a + s * (w / 2 + 0.3); this.qn(P(e, y + h - 0.12, 0.3), P(e, y + h - 0.12, -back), P(a, y + h + up + 0.12, -back), P(a, y + h + up + 0.12, 0.3), [A[0] * s, 1, A[2] * s]); }
    if (this.zone) { const p = P(l, 0, 0), q = P(r, 0, -back), x0 = Math.min(p[0], q[0]), x1 = Math.max(p[0], q[0]), z0 = Math.min(p[2], q[2]), z1 = Math.max(p[2], q[2]); this.hard(x0, x1, y, y + h, z0, z1); this.floor(x0, x1, z0, z1, F.X ? (x, z) => y + h + up * (1 - Math.abs(z - a) / (w / 2)) : (x) => y + h + up * (1 - Math.abs(x - a) / (w / 2))); }
    return this;
  }
  chimney(x, z, y, h = 5, long = 'z') { const a = long === 'z' ? 0.7 : 1.6, b = long === 'z' ? 1.6 : 0.7; this.wall(C.pale).bx(x - a, x + a, y - 1.5, y + h, z - b, z + b, 'b', true); this.dress().bx(x - a - 0.2, x + a + 0.2, y + h - 0.7, y + h - 0.2, z - b - 0.2, z + b + 0.2); if (this.fine) { this.ink(C.tile2); for (const s of [-1, 0, 1]) this.M.drum(x + (long === 'z' ? 0 : s), y + h, z + (long === 'z' ? s : 0), 0.26, 0.2, 0.7, 6); } return this; }
  /* the Crown's banner down a face: crimson, a gold head, border and foot, swallow-tailed (as on Ironhaven's Keep) */
  banner(F, a, y, w = 2.2, h = 8, d = 0.45) {
    const P = F.P; this.ink(C.crimson, S.cloth, 0.04); const M = this.M, L = (p, q, r, s, e) => (F.o > 0 === F.X ? M.cloth(q, p, s, r, e) : M.cloth(p, q, r, s, e));
    L(P(a - w / 2, y, d), P(a + w / 2, y, d), P(a + w / 2, y - h, d), P(a - w / 2, y - h, d), 0.5); const mid = P(a, y - h - 0.05, d); if (this.fine) for (const s of [-1, 1]) for (const f of [1, -1]) this.qn(P(a + s * w / 2, y - h, d), mid, P(a + s * w / 2, y - h - w * 0.5, d), null, F.n.map((q) => q * f));
    this.ink(C.gilt); this.out(F, a - w / 2 - 0.2, a + w / 2 + 0.2, y - 0.08, y + 0.1, d + 0.08, d - 0.1); if (this.fine) { this.ink(C.gilt, S.cloth, 0.03); for (const s of [-1, 1]) this.fq(F, a + s * (w / 2 - 0.16) - 0.07, a + s * (w / 2 - 0.16) + 0.07, y - h, y - 0.1, d + 0.03); this.shape(F, [[a, y - h * 0.3], [a - w * 0.24, y - h * 0.42], [a, y - h * 0.54], [a + w * 0.24, y - h * 0.42]].reverse(), d + 0.03); } return this;
  }
  /* the Crown's crown, in gilt, on a round of crimson: `r` how big */
  crest(F, a, y, r, d = 0.3) {
    const n = this.fine ? 16 : 8, round = (R) => G4(n).map((i) => [a + Math.cos((i / n) * PI * 2) * R, y + Math.sin((i / n) * PI * 2) * R]); this.ink(C.gilt); this.shape(F, round(r), d); const e = round(r); for (let i = 0; i < n; i++) { const p = e[i], q = e[(i + 1) % n], N = F.along.map((v) => v * ((p[0] + q[0]) / 2 - a)); N[1] = (p[1] + q[1]) / 2 - y; this.qn(F.P(...p, 0), F.P(...q, 0), F.P(...q, d), F.P(...p, d), N); }
    this.ink(C.crimson); this.shape(F, round(r * 0.86), d + 0.03); this.ink(C.gilt); const w = r * 0.56, b = y - r * 0.36, t = r * 0.3; this.fq(F, a - w, a + w, b, b + t * 0.7, d + 0.07); for (const i of [-1, 0, 1]) this.shape(F, [[a + i * w * 0.66 - w * 0.34, b + t * 0.7], [a + i * w * 0.66 + w * 0.34, b + t * 0.7], [a + i * w * (i ? 0.95 : 0), b + t * (i ? 2.7 : 3.2)]], d + 0.07); return this;
  }
  /* a lantern hung on a chain or stood on a bracket: dark by day, lit by night */
  lamp(x, y, z, chain = 0, s = 1) {
    if (this.fine) { const r = 0.24 * s; this.ink(C.iron); if (chain) this.bx(x - 0.025, x + 0.025, y + 0.5 * s, y + chain, z - 0.025, z + 0.025, 'tb'); this.M.drum(x, y + 0.35 * s, z, r * 1.5, 0.05, 0.3 * s, 6, false, 1, true).drum(x, y - 0.42 * s, z, 0.06, r * 1.15, 0.12 * s, 6); this.ink(0x98938a, S.window, 0); this.M.drum(x, y - 0.3 * s, z, r * 0.85, r * 1.15, 0.65 * s, 6, false, 1); this.lit.push([OX + x, y, OZ + z, 1.0, 0.72, 0.4, 11 * s]); }
    return this;
  }
  /* flights of steps round the inside of a square well, `w` wide, from the corner `c0` (0 the north-west, then with the sun:
     1 north-east, 2 south-east, 3 south-west), `n` of them, each a side long. The last corner is at y1. The slope one
     walks on runs through the middle of the treads; a low wall keeps the well's edge */
  stairs(x0, x1, z0, z1, w, c0, n, y0, y1) {
    const K = [[x0, z0], [x1 - w, z0], [x1 - w, z1 - w], [x0, z1 - w]], h = (y1 - y0) / n;
    for (let i = 0; i <= n; i++) { const c = K[(c0 + i) % 4], y = y0 + i * h; this.wall(C.pave); if (i) this.bx(c[0], c[0] + w, y - 0.3, y, c[1], c[1] + w, '', false); this.floor(c[0], c[0] + w, c[1], c[1] + w, y); }
    for (let i = 0; i < n; i++) {
      const s = (c0 + i) % 4, a = K[s], b = K[(s + 1) % 4], X = s % 2 === 0, dir = s < 2 ? 1 : -1, y = y0 + i * h, lo = X ? Math.min(a[0], b[0]) + w : Math.min(a[1], b[1]) + w, hi = X ? Math.max(a[0], b[0]) : Math.max(a[1], b[1]), L = hi - lo, m = Math.max(2, Math.round(h / 0.21));
      for (let j = 0; j < m; j++) { const t0 = dir > 0 ? lo + (L * j) / m : hi - (L * (j + 1)) / m, t1 = t0 + L / m, yt = y + (h * (j + 0.5)) / m; this.wall(j % 2 ? C.pave : C.pale); if (X) this.bx(t0, t1, yt - 0.42, yt, a[1], a[1] + w, this.fine ? '' : 'b'); else this.bx(a[0], a[0] + w, yt - 0.42, yt, t0, t1); }
      if (X) this.floor(lo, hi, a[1], a[1] + w, (x) => y + h * (dir > 0 ? (x - lo) / L : (hi - x) / L)); else this.floor(a[0], a[0] + w, lo, hi, (_, z) => y + h * (dir > 0 ? (z - lo) / L : (hi - z) / L));
      /* the kerb on the well's side */
      const e = s === 0 ? a[1] + w : s === 2 ? a[1] : s === 1 ? a[0] : a[0] + w, p = X ? [lo, y + (dir > 0 ? 0 : h), e] : [e, y + (dir > 0 ? 0 : h), lo], q = X ? [hi, y + (dir > 0 ? h : 0), e] : [e, y + (dir > 0 ? h : 0), hi]; this.rail(p, q, 0.95, { t: 0.13, solid: true, bay: 9 });
    }
    return this;
  }
}
