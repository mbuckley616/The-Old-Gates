/* global THREE */
// The ship (Session 3698; docs/regions/the-sea.md, section 3): her hull, decks, masts, yards and what stands on her, as a
// `Deck` (world/deck.js) that is walked and fought on while she sails, and as what is drawn. A two-masted ship of 28 metres
// and seven and a half wide, after the brigantine of OG-072. She lies along z in her own space, her bow to -z, the water at
// y = 0. How she goes is game/sail.js's. What is under her decks is world/ship-below.js's (Session 3861), handed to `buildShip` for the
// one you sail: her hull is then a shell, her cabin's door a doorway and her windows holes. One built without it is shut, as she always was.
//   Her sails are three states, read from the shore: rolled up on their yards (stopped), the upper ones set (half), and all of
// them (full). They fill with the wind and slacken, and the yards are braced round to it, a little at a time.
import { Mesher, SURF, makeKitMaterial } from './kit.js';
import { Deck } from './deck.js';
import { line } from './hamlet.js';
import { clamp, damp, lerp, sat, smooth } from '../core/util.js';

const C = { oak: 0x6e4c2f, oak2: 0x5c3f28, dark: 0x33261b, tar: 0x231c16, deck: 0xa08257, sail: 0xe2d6ba, rope: 0x4a3c28, gilt: 0xa57c2e, band: 0x7a2c20, red: 0x8c2a1c, white: 0xe4dbc6 };
/* metres. `masts`: [z, the top of the pole over the water]; `helm`: the wheel; `step`: where the stairs up to the wheel begin; `ladder`:
   where the rungs are, on both her sides */
export const SHIP = { len: 28, beam: 7.6, waist: 2.1, quarter: 4.3, fore: 3.1, tq: 0.38, tf: -0.64, masts: [[-7.2, 20.2], [1.2, 24.2]], helm: [0, 4.3, 8.4], ladder: 3.4, rail: 0.8, draught: 1.9 };
const L = SHIP.len / 2, W = SHIP.waist, Q = SHIP.quarter, F = SHIP.fore, ZQ = SHIP.tq * L, ZF = SHIP.tf * L;
const STAIR = { x: 2.05, hx: 0.6, run: 2.9, frun: 1.3, fx: 1.35, fhx: 0.55 };
/* t runs from the stem (-1) to the stern (1): half her width, the top of her side, and her keel */
export const half = (t) => (t < 0 ? Math.pow(Math.max(0, 1 - Math.pow(-t, 2.6)), 0.72) : 1 - 0.3 * t * t) * SHIP.beam / 2;
const railY = (t) => 3.1 + (t < 0 ? 1.7 * Math.pow(-t, 3) : 0) + (t > 0.36 ? 2.1 * sat((t - 0.36) / 0.03) : 0) + 0.4 * t * t + (t < -0.62 ? 0.7 * sat((-0.62 - t) / 0.03) : 0);
const keel = (t) => -1.9 + (t < -0.6 ? 1.5 * Math.pow((-t - 0.6) / 0.4, 2) : 0) + (t > 0.7 ? 1.2 * ((t - 0.7) / 0.3) : 0);
/* half her width at a height over the water, as her side is drawn (render/gloom.js says the same sum to the shaders) */
const ROWS = [[0, 0.05], [0.13, 0.68], [0.47, 0.95], [0.62, 1], [0.8, 0.99], [1, 1]];
export function wide(z, y) { const t = clamp(z / L, -1, 1), f = clamp((y - keel(t)) / (railY(t) - keel(t)), 0, 1); let j = 1; while (j < 5 && f > ROWS[j][0]) j++; const a = ROWS[j - 1], b = ROWS[j]; return half(t) * lerp(a[1], b[1], (f - a[0]) / (b[0] - a[0])); }
/* what is cut in her for the rooms below: the doorway, the windows by it and those in her stern ([x, y, half wide, half high]), one in each side of the cabin
   ([from, to] along her, [from, to] up her) and the hatch ([x0, x1, z0, z1]) */
export const HOLES = { door: [0, W + 0.975, 0.5, 0.975], front: [-0.98, 0.98].map((x) => [x, W + 1.25, 0.2, 0.28]), stern: [-1.45, 0, 1.45].map((x) => [x, 3.2, 0.42, 0.58]), side: { seg: 26, u: [0.2, 0.8], v: [0.2, 0.78] }, hatch: [-0.94, 0.94, -3.84, -1.56] };
/* how far a point is outside her, under 0 within: her side is nearly straight up, so across and along are near enough */
export function outside(x, z) { const t = clamp(z / L, -1, 1), a = Math.abs(x) - half(t), b = Math.abs(z) - L; return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b); }
/* her outline, for what she might run into: [x, z] */
export const RING = (() => { const o = []; for (const t of [-0.98, -0.8, -0.55, -0.25, 0.05, 0.35, 0.65, 0.98]) for (const s of [-1, 1]) o.push([s * half(t), t * L]); o.push([0, -L], [0, L]); return o; })();
/* a locker along each side at the bow, to stand on and see out over the high side there, or go over it (Session 3861) */
/* the step inside her rail, on either side (she may lie at a quay by either: Session 3874), which is how one goes up to the plank at a quay and down from it (world/gangway.js; Session 3863) */
/* It stands where no rope comes down to the rail (Session 3937; his note, 28 Dec 2026: "doesn't make sense to walk through that rope"): between the foremast's last shroud (z -4.8) and the mainmast's first (1.35). `mast`, below, has them */
export const STEP = { x: -3.12, z: 0, hx: 0.34, hz: 0.5, h: 0.5 };
const LOCKER = { h: 0.8, ring: [[2.3, -10.9], [2.58, -9.8], [1.84, -9.8], [1.56, -10.9]] };
/* a mast's three yards: height, half its length, and the foot of the sail that hangs from it */
const YARDS = SHIP.masts.map(([z, h], i) => { const k = i ? 1 : 0.88, a = [[0.36 * h + 2.6, 5.7], [0.68 * h + 1.5, 4.5], [0.92 * h, 3.1]].map(([y, w]) => ({ y, w: w * k, z: z - 0.42 })); a.forEach((q, n) => { q.foot = n ? a[n - 1].y + 0.3 : (i ? Q + 0.9 : F + 1.9); q.fw = n ? a[n - 1].w * 0.93 : q.w * 1.0; q.mast = i; q.n = n; }); return a; }).flat();

function solids(d, below, less) {
  const b = d.body, n = 14, rail = SHIP.rail;
  /* her hull: solid from her keel to each deck, to the outline she has */
  const ring = (t0, t1) => { const a = []; for (let i = 0; i <= n; i++) { const t = lerp(t0, t1, i / n); a.push([half(t), t * L]); } for (let i = n; i >= 0; i--) { const t = lerp(t0, t1, i / n); a.push([-half(t), t * L]); } return a.filter((q, i) => !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 0.02); };
  b.prism(ring(-0.995, SHIP.tf), W, F); if (below) below.solids(b, ring); else if (less) { b.prism(ring(-0.995, 1), less.bilge, W); b.prism(ring(-0.995, 1).map(([x, z]) => [x * 0.6, z]), -3, less.bilge); b.prism(ring(SHIP.tq, 1), W, Q); } else { b.prism(ring(-0.995, 1), -3, W); b.prism(ring(SHIP.tq, 1), W, Q); }
  /* the planks, in strips as wide as she is there; they run on under the rails, which hold whoever is on them */
  for (let i = 0; i < 28; i++) { const t = -0.98 + (i + 0.5) * 1.98 / 28, y = t > SHIP.tq ? Q : t < SHIP.tf ? F : W; if (below && y === W) continue; b.floor(0, t * L, Math.max(half(t - 0.035), half(t + 0.035)) + 0.1, 0.99 / 28 * L + 0.02, 0, y); }
  b.floor(0, (ZQ + ZQ + 0.6) / 2, half(SHIP.tq), 0.3, 0, Q); b.floor(0, ZF - 0.3, half(SHIP.tf), 0.3, 0, F);
  if (below) for (let i = 0; i < 20; i++) { const z0 = lerp(ZF, ZQ, i / 20), z1 = lerp(ZF, ZQ, (i + 1) / 20); b.floor(0, (z0 + z1) / 2, Math.max(half(z0 / L), half(z1 / L)) + 0.1, (z1 - z0) / 2 + 0.005, 0, W); }   /* (to the cabin's door and no further) */
  /* the stairs: two up to the wheel, two up to the bow */
  for (const s of [-1, 1]) {
    b.floor(s * STAIR.x, ZQ - STAIR.run / 2, STAIR.hx, STAIR.run / 2, 0, (x, z) => W + (Q - W) * sat((z + STAIR.run / 2) / (STAIR.run - 0.25)));
    b.floor(s * STAIR.fx, ZF + STAIR.frun / 2, STAIR.fhx, STAIR.frun / 2, 0, (x, z) => W + (F - W) * sat((STAIR.frun / 2 - z) / (STAIR.frun - 0.2)));
    for (const e of [-1, 1]) b.box(s * STAIR.x + e * (STAIR.hx + 0.06), ZQ - STAIR.run * 0.3, 0.05, STAIR.run * 0.3, 0, W, W + 1.25).soft = true;
  }
  /* the rails: the outside of them is thicker than it is drawn, out over the water, so that nobody at a run goes through one in a
     long step; the top of one is narrow, and can be stood on */
  for (let i = 0; i < 24; i++) for (const s of [-1, 1]) {
    const t0 = -0.985 + i * 1.98 / 24, t1 = t0 + 1.98 / 24, a = [s * half(t0), t0 * L], c = [s * half(t1), t1 * L], dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz), nx = s * dz / l, nz = -s * dx / l, yaw = Math.atan2(-dz, dx), y = Math.min(railY(t0), railY(t1)), mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
    b.box(mx + nx * rail / 2, mz + nz * rail / 2, l / 2 + 0.05, rail / 2, yaw, W - 0.4, y).soft = mz > SHIP.tf * L;   /* (at the bow they stand higher than an eye behind a shoulder, which went out through them and saw nothing but her side) */
    b.floor(mx, mz, l / 2 + 0.03, 0.14, yaw, (railY(t0) + railY(t1)) / 2, true);
  }
  b.box(0, L + rail / 2, half(1), rail / 2, 0, W, railY(1)).soft = true; b.floor(0, L, half(1), 0.14, 0, railY(1), true); b.box(0, -L + 0.1, 1.3, 0.9, 0, F - 0.4, railY(-0.98));   /* (as wide as she is there and a metre back from the stem: where her two sides close on one another each pushed a runner out through the other; Session 3861) */
  for (const s of [-1, 1]) { const q = LOCKER.ring.map(([x, z]) => [s * x, z]); b.prism(s > 0 ? q : q.reverse(), F, F + LOCKER.h - 0.02); for (let i = 0; i < 4; i++) { const f = (i + 0.5) / 4; b.floor(s * lerp(1.93, 2.21, f), lerp(-10.9, -9.8, f), 0.41, 0.145, 0, F + LOCKER.h); } }
  /* the rail before the wheel, open at the head of each stair; and the one at the bow's step */
  const bar = (x0, x1, z, y) => { b.box((x0 + x1) / 2, z, (x1 - x0) / 2, 0.09, 0, y - 0.1, y + 0.95).soft = true; };
  const w = half(SHIP.tq), xi = STAIR.x - STAIR.hx, xo = STAIR.x + STAIR.hx; bar(-xi, xi, ZQ + 0.08, Q); bar(xo, w, ZQ + 0.08, Q); bar(-w, -xo, ZQ + 0.08, Q);
  /* the masts, their tops, the yards; none of them stops the view or an eye */
  SHIP.masts.forEach(([z, h], i) => { if (less && less.mast === i) return; b.circle(0, z, 0.32, W - 0.5, h).soft = true; b.floor(0, z, 0.8, 0.8, 0, TOPS[i], true); b.floor(0, z, 0.3, 0.3, 0, h, true); });
  d.yards = YARDS.filter((q) => !(less && less.mast === q.mast)).map((q) => b.floor(0, q.z, q.w, 0.22, 0, q.y + 0.12, true));
  /* what stands on her */
  b.box(SHIP.helm[0], SHIP.helm[2] - 0.05, 0.62, 0.2, 0, Q, Q + 1.65).soft = true; b.box(0, SHIP.helm[2] - 1.15, 0.32, 0.26, 0, Q, Q + 0.95).soft = true;
  b.box(0, -2.7, 1.0, 1.2, 0, W, W + 0.45); b.floor(0, -2.7, 1.0, 1.2, 0, W + 0.45);
  b.box(-2.15, -2.4, 0.72, 1.75, 0, W, W + 0.75); b.floor(-2.15, -2.4, 0.72, 1.75, 0, W + 0.75);
  for (const e of [-1, 1]) b.floor(e * STEP.x, STEP.z, STEP.hx, STEP.hz, 0, W + STEP.h);
  for (const [x, z, y, k] of CASKS) { b.circle(x, z, 0.36 * k, y, y + 0.95 * k); b.floor(x, z, 0.24 * k, 0.24 * k, 0, y + 0.95 * k); }
  b.box(0, -10.3, 0.55, 0.38, 0, F, F + 0.8); b.floor(0, -10.3, 0.55, 0.38, 0, F + 0.8);
}
const TOPS = SHIP.masts.map(([, h]) => h * 0.62 + 1.2), CASKS = [[2.75, -4.9, W, 1], [2.55, -5.75, W, 1], [2.8, 1.5, W, 1], [-2.75, 1.6, W, 0.9], [2.1, 12.4, Q, 0.85]];

function drawn(open, less = null) {
  const m = new Mesher(3698), n = 30; m.at(0, 0, 0);
  const V = [[1, 1], [0.99, 0.8], [1.0, 0.62], [0.95, 0.47], [0.68, 0.13], [0.05, 0]], ink = [C.band, C.oak, C.oak2, C.tar, C.tar];
  const pt = (t, j, s, inn = 0) => { const b = Math.max(0, half(t) - inn), r = railY(t), q = keel(t), y = lerp(q, r, V[j][1]), rake = t < -0.85 ? -1.1 * ((-t - 0.85) / 0.15) * V[j][1] : 0; return [s * b * V[j][0], y, t * L + rake]; };
  /* a length begun and ended where her rail steps up to the wheel's deck: drawn across that step, her side stood inside the shape her rooms are dark by, and was black there from a quay (Session 3863) */
  const T = []; for (let i = 0; i <= n; i++) { T.push([-1 + 2 * i / n, i]); for (const t of [-0.65, -0.635, -0.62, 0.36, 0.367, 0.375, 0.382, 0.39, 0.7]) if (i === Math.floor((t + 1) / 2 * n)) T.push([t, i]); }   /* (and at every place where her side bends, or her rooms and their dark came through the flat of it; Session 3973) */
  for (let k = 1; k < T.length; k++) {
    const [a, i] = T[k - 1], b = T[k][0];
    { m.ink(C.tar, SURF.wood, 0.09); m.quad(pt(a, 5, 1), pt(b, 5, 1), pt(b, 5, -1), pt(a, 5, -1), 0.8, 0.8, 0.8, 0.8); }   /* her keel, closed: it is seen from under her (Session 3904) */
    for (const s of [-1, 1]) {
      const gap = less && less.gap(i, s); for (let j = 0; j < 5; j++) { if (gap && (j === 2 || j === 3)) continue; m.ink(ink[j], SURF.wood, 0.09); if (open && j === 1 && i === HOLES.side.seg) { holed(m, [pt(a, 1, s), pt(b, 1, s), pt(b, 2, s), pt(a, 2, s)], HOLES.side.u, HOLES.side.v); continue; } const A = pt(a, j, s), B = pt(b, j, s), D = pt(b, j + 1, s), E = pt(a, j + 1, s); if (s > 0) m.quad(A, B, D, E); else m.quad(B, A, E, D); }
      /* the inside of her side, from the rail to the planks, and the rail's cap */
      const y = (t) => (t > SHIP.tq ? Q : t < SHIP.tf ? F : W) - 0.05, A = pt(a, 0, s, 0.1), B = pt(b, 0, s, 0.1), mid = (a + b) / 2, D = [B[0], y(mid), B[2]], E = [A[0], y(mid), A[2]];
      m.ink(C.oak2, SURF.wood, 0.08); if (s > 0) m.quad(B, A, E, D, 1, 1, 0.75, 0.75); else m.quad(A, B, D, E, 1, 1, 0.75, 0.75);
      const p = pt(a, 0, s), q = pt(b, 0, s), up = 0.05, u = (v, dx) => [v[0] + s * dx, v[1] + up, v[2]]; m.ink(C.dark, SURF.wood, 0.05);
      if (s > 0) m.quad(u(p, 0.07), u(p, -0.17), u(q, -0.17), u(q, 0.07)); else m.quad(u(p, -0.17), u(p, 0.07), u(q, 0.07), u(q, -0.17));
      const o = (v, h) => [v[0] + s * 0.07, v[1] + h, v[2]], ii = (v, h) => [v[0] - s * 0.17, v[1] + h, v[2]];
      if (s > 0) { m.quad(o(q, -0.1), o(p, -0.1), o(p, up), o(q, up)); m.quad(ii(p, -0.1), ii(q, -0.1), ii(q, up), ii(p, up)); } else { m.quad(o(p, -0.1), o(q, -0.1), o(q, up), o(p, up)); m.quad(ii(q, -0.1), ii(p, -0.1), ii(p, up), ii(q, up)); }
      for (const [j, r, c] of [[1, 0.09, C.gilt], [2, 0.12, C.dark]]) { if (gap && j === 2) continue; const A2 = pt(a, j, s), B2 = pt(b, j, s); m.ink(c, SURF.wood, 0.05); line(m, [A2[0] * 1.01, A2[1], A2[2]], [B2[0] * 1.01, B2[1], B2[2]], r); }
    }
  }
  /* the stern: three windows, a carved rail, a lantern; and its inside */
  { const zt = L + 0.02, w = half(1), y1 = railY(1), y0 = -0.9; m.ink(C.oak2, SURF.wood); if (!open) m.quad([-w * 0.8, y0, zt], [w * 0.8, y0, zt], [w, y1, zt], [-w, y1, zt]); else pierced(m, zt, y0, y1, (y) => w * lerp(0.8, 1, (y - y0) / (y1 - y0)), HOLES.stern); m.quad([w - 0.1, Q, L - 0.1], [-w + 0.1, Q, L - 0.1], [-w + 0.1, y1, L - 0.1], [w - 0.1, y1, L - 0.1]);
    m.ink(C.gilt, SURF.wood).box(0, y1, zt - 0.05, w + 0.08, 0.1, 0.12); m.box(0, 4.35, zt + 0.06, w * 0.95, 0.07, 0.08); m.box(0, 2.05, zt + 0.06, w * 0.9, 0.07, 0.08);
    for (const q of [-1, 0, 1]) { m.ink(C.white, SURF.wood); if (open) framed(m, q * 1.45, 3.2, zt - 0.03, 0.42, 0.58, 0.13, 0.1); else { m.box(q * 1.45, 3.2, zt + 0.03, 0.55, 0.72, 0.04); m.ink(0xffc766, SURF.window, 0).box(q * 1.45, 3.2, zt + 0.07, 0.42, 0.58, 0.03); } m.ink(C.dark, SURF.wood).box(q * 1.45, 3.2, zt + 0.1, 0.03, 0.58, 0.02).box(q * 1.45, 3.2, zt + 0.1, 0.42, 0.03, 0.02); }
    m.ink(C.dark, SURF.wood).drum(0, y1 + 0.1, zt, 0.05, 0.05, 0.7, 6).drum(0, y1 + 0.75, zt, 0.24, 0.24, 0.06, 8).drum(0, y1 + 1.2, zt, 0.26, 0.05, 0.22, 8); m.ink(0xffc766, SURF.window, 0).drum(0, y1 + 0.8, zt, 0.18, 0.2, 0.42, 8); }
  /* the decks */
  const deck = (t0, t1, y) => { const N = 12; for (let i = 0; i < N; i++) { const a = lerp(t0, t1, i / N), b = lerp(t0, t1, (i + 1) / N), A = half(a) - 0.04, B = half(b) - 0.04; m.ink(C.deck, SURF.wood, 0.08); if (open && y === W && b * L > HOLES.hatch[2] && a * L < HOLES.hatch[3]) { const [x0, x1, h0, h1] = HOLES.hatch, za = a * L, zb = b * L, at = (z) => lerp(A, B, (z - za) / (zb - za)); let p = za; for (const q of [h0, h1, zb].filter((v) => v > za && v <= zb)) { const m0 = (p + q) / 2; if (m0 < h0 || m0 > h1) m.quad([-at(q), y, q], [at(q), y, q], [at(p), y, p], [-at(p), y, p]); else { m.quad([-at(q), y, q], [x0, y, q], [x0, y, p], [-at(p), y, p]); m.quad([x1, y, q], [at(q), y, q], [at(p), y, p], [x1, y, p]); } p = q; } continue; } m.quad([-B, y, b * L], [B, y, b * L], [A, y, a * L], [-A, y, a * L]); } };
  deck(SHIP.tf, SHIP.tq, W); deck(SHIP.tq, 0.995, Q); deck(-0.99, SHIP.tf, F);
  m.ink(0x5e4630, SURF.wood, 0.1); for (let x = -3.4; x <= 3.41; x += 0.34) { const seam = (z0, z1, y) => { if (open && y === W && z0 < -5 && z1 > 0 && Math.abs(x) < 0.94) { seam(z0, HOLES.hatch[2], y); seam(HOLES.hatch[3], z1, y); return; } let a = null; for (let z = z0; z <= z1 + 0.01; z += 0.7) { const inn = Math.abs(x) < half(z / L) - 0.12; if (inn && a === null) a = z; if ((!inn || z + 0.7 > z1) && a !== null) { m.box(x, y + 0.003, (a + Math.min(z, z1)) / 2, 0.012, 0.004, (Math.min(z, z1) - a) / 2, 0, 1, 2); a = null; } } }; seam(ZF, ZQ, W); seam(ZQ, L - 0.3, Q); seam(-L + 0.6, ZF, F); }
  /* the cabin's front with its shut door, the step up to the bow with its own, and their stairs */
  { const w = half(SHIP.tq) - 0.08; m.ink(C.oak, SURF.wood); if (!open) m.quad([w, W, ZQ], [-w, W, ZQ], [-w, Q, ZQ], [w, Q, ZQ], 0.75, 0.75, 1, 1); else pierced(m, ZQ, W, Q, () => w, [HOLES.door, ...HOLES.front]); m.ink(C.gilt, SURF.wood).box(0, Q - 0.1, ZQ - 0.03, w, 0.07, 0.05); if (open) { m.ink(C.dark, SURF.wood); framed(m, 0, W + 0.975, ZQ + 0.03, 0.5, 0.975, 0.09, 0.09, 1); } else { m.ink(C.dark, SURF.wood).box(0, W + 0.95, ZQ - 0.04, 0.5, 0.95, 0.05); m.ink(C.oak2, SURF.wood).box(-0.2, W + 0.95, ZQ - 0.1, 0.17, 0.88, 0.02).box(0.2, W + 0.95, ZQ - 0.1, 0.17, 0.88, 0.02); m.ink(C.gilt, SURF.gilt).box(0.3, W + 0.95, ZQ - 0.14, 0.04, 0.04, 0.04); }
    if (open) for (const [x, y, a, b] of HOLES.front) { m.ink(C.dark, SURF.wood); framed(m, x, y, ZQ + 0.02, a, b, 0.05, 0.07); m.box(x, y, ZQ, 0.014, b, 0.014).box(x, y, ZQ, a, 0.014, 0.014); } else for (const s of [-1, 1]) m.ink(0xffc766, SURF.window, 0).box(s * 0.98, W + 1.25, ZQ - 0.03, 0.2, 0.28, 0.03); }
  { const w = half(SHIP.tf) - 0.06; m.ink(C.oak, SURF.wood).quad([-w, W, ZF], [w, W, ZF], [w, F, ZF], [-w, F, ZF], 0.75, 0.75, 1, 1); m.ink(C.dark, SURF.wood).box(0, W + 0.46, ZF + 0.04, 0.42, 0.44, 0.04); m.ink(C.gilt, SURF.gilt).box(0.26, W + 0.46, ZF + 0.1, 0.03, 0.03, 0.03); }
  for (const s of [-1, 1]) {
    const nq = 8; for (let i = 0; i < nq; i++) { const y1 = W + (Q - W) * (i + 1) / nq, z = ZQ - STAIR.run + (i + 0.5) * STAIR.run / nq; m.ink(C.deck, SURF.wood, 0.1).box(s * STAIR.x, y1 - 0.04, z, STAIR.hx, 0.04, STAIR.run / nq / 2 + 0.03); m.ink(C.oak2, SURF.wood).box(s * STAIR.x, (y1 + W) / 2 - 0.05, z + STAIR.run / nq / 2 - 0.02, STAIR.hx - 0.05, (y1 - W) / 2, 0.02); }
    for (const e of [-1, 1]) { const x = s * STAIR.x + e * (STAIR.hx + 0.06); m.ink(C.dark, SURF.wood); line(m, [x, W + 0.95, ZQ - STAIR.run + 0.1], [x, Q + 0.95, ZQ], 0.05); for (const f of [0.05, 0.5, 0.98]) { const y = lerp(W, Q, f), z = ZQ - STAIR.run * (1 - f); m.box(x, y + 0.45, z, 0.035, 0.5, 0.035); } line(m, [x, W + 0.1, ZQ - STAIR.run], [x, Q, ZQ], 0.1); }
    for (let i = 0; i < 4; i++) { const y1 = W + (F - W) * (i + 1) / 4, z = ZF + STAIR.frun - (i + 0.5) * STAIR.frun / 4; m.ink(C.deck, SURF.wood, 0.1).box(s * STAIR.fx, (y1 + W) / 2, z, STAIR.fhx, (y1 - W) / 2, STAIR.frun / 8); }
  }
  /* the rail before the wheel */
  { const w = half(SHIP.tq) - 0.1, xi = STAIR.x - STAIR.hx, xo = STAIR.x + STAIR.hx, z = ZQ + 0.08; for (const [a, b] of [[-xi, xi], [xo, w], [-w, -xo]]) { m.ink(C.dark, SURF.wood).box((a + b) / 2, Q + 0.95, z, (b - a) / 2, 0.05, 0.08); m.ink(C.oak, SURF.wood); const k = Math.max(1, Math.round((b - a) / 0.32)); for (let i = 0; i <= k; i++) m.drum(lerp(a + 0.05, b - 0.05, i / k), Q, z, 0.05, 0.035, 0.92, 5, false); } }
  /* the hatch, the boat on its chocks, casks, the bitts at the bow, the wheel's post and the compass box */
  if (!open) { m.ink(C.dark, SURF.wood).box(0, W + 0.2, -2.7, 1.0, 0.2, 1.2); m.ink(C.oak2, SURF.wood); for (let i = -2; i <= 2; i++) m.box(i * 0.38, W + 0.43, -2.7, 0.17, 0.03, 1.15); }
  /* over a hold there is a grating on it, which lets the day down */
  else { m.ink(C.dark, SURF.wood); for (const s of [-1, 1]) m.box(s * 0.97, W + 0.14, -2.7, 0.03, 0.28, 1.2).box(0, W + 0.14, -2.7 + s * 1.17, 1.0, 0.28, 0.03); m.ink(C.oak2, SURF.wood, 0.1); for (let i = -4; i <= 4; i++) m.box(i * 0.21, W + 0.4, -2.7, 0.035, 0.03, 1.15); for (let i = -5; i <= 5; i++) m.box(0, W + 0.385, -2.7 + i * 0.21, 0.95, 0.025, 0.03); }
  { const X = -2.15, Z0 = -2.4, sec = (t, s, inn) => { const b = (0.72 - inn) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.6)), 0.6); return [[X + s * b, W + 0.78 + 0.12 * t * t, Z0 + t * 1.75], [X + s * b * 0.75, W + 0.36, Z0 + t * 1.7], [X, W + 0.14 + inn, Z0 + t * 1.6]]; }; for (let i = 0; i < 8; i++) for (const s of [-1, 1]) for (const inn of [0, 0.06]) { const a = sec(-1 + i / 4, s, inn), b = sec(-1 + (i + 1) / 4, s, inn); for (let j = 0; j < 2; j++) { m.ink(j ? C.oak2 : C.white, SURF.wood, 0.08); if ((s > 0) !== (inn > 0)) m.quad(b[j], a[j], a[j + 1], b[j + 1]); else m.quad(a[j], b[j], b[j + 1], a[j + 1]); } } m.ink(C.deck, SURF.wood); for (const z of [-0.7, 0.1, 0.9]) m.box(X, W + 0.6, Z0 + z, 0.6, 0.025, 0.13); }
  for (const e of [-1, 1]) for (const s of [-1, 1]) m.ink(C.oak, SURF.wood, 0.1).box(e * STEP.x, W + STEP.h - 0.03, STEP.z + s * STEP.hz * 0.5, STEP.hx, 0.03, STEP.hz * 0.49).box(e * STEP.x, W + (STEP.h - 0.06) / 2, STEP.z + s * (STEP.hz - 0.08), STEP.hx * 0.9, (STEP.h - 0.06) / 2, 0.04);
  for (const [x, z, y, k] of CASKS) { m.ink(C.oak, SURF.wood).drum(x, y, z, 0.3 * k, 0.36 * k, 0.48 * k, 10, false).drum(x, y + 0.48 * k, z, 0.36 * k, 0.3 * k, 0.47 * k, 10); m.ink(0x2a2724).drum(x, y + 0.2 * k, z, 0.36 * k, 0.365 * k, 0.05, 10, false).drum(x, y + 0.7 * k, z, 0.365 * k, 0.35 * k, 0.05, 10, false); }
  m.ink(C.oak2, SURF.wood).box(0, F + 0.45, -10.3, 0.55, 0.12, 0.2); for (const s of [-1, 1]) m.box(s * 0.36, F + 0.4, -10.3, 0.12, 0.4, 0.14);
  for (const s of [-1, 1]) {
    const q = LOCKER.ring.map(([x, z]) => [s * x, z]), y = F + LOCKER.h, [a, b, c, d] = q, face = (p, r) => { const w = s > 0 ? [p, r] : [r, p]; m.quad([w[0][0], F, w[0][1]], [w[1][0], F, w[1][1]], [w[1][0], y - 0.05, w[1][1]], [w[0][0], y - 0.05, w[0][1]], 0.85, 0.85, 1, 1); };
    m.ink(C.oak, SURF.wood); face(b, c); face(c, d); face(d, a); m.ink(C.deck, SURF.wood, 0.1); const o = (p, k) => [p[0] + s * k[0], p[1] + k[1]], top = [o(a, [0.04, -0.04]), o(b, [0.04, 0.04]), o(c, [-0.04, 0.04]), o(d, [-0.04, -0.04])]; if (s < 0) top.reverse();
    m.quad(...top.map(([x, z]) => [x, y, z]).reverse()); for (let i = 0; i < 4; i++) { const p = top[i], r = top[(i + 1) % 4]; m.quad([r[0], y - 0.06, r[1]], [p[0], y - 0.06, p[1]], [p[0], y, p[1]], [r[0], y, r[1]]); }
    m.ink(C.gilt, SURF.gilt).box(s * 1.69, F + 0.5, -10.35, 0.03, 0.03, 0.08);
  }
  { const [, hy, hz] = SHIP.helm; m.ink(C.dark, SURF.wood).box(0, hy + 0.42, hz, 0.11, 0.42, 0.15).box(0, hy + 0.03, hz, 0.4, 0.03, 0.3); m.ink(C.oak2, SURF.wood).box(0, hy + 0.42, hz - 1.15, 0.3, 0.42, 0.24); m.ink(C.gilt, SURF.gilt).drum(0, hy + 0.84, hz - 1.15, 0.2, 0.16, 0.1, 10); }
  /* the bowsprit, the masts and their tops, the shrouds and their rungs, the stays */
  const bow = BOW; m.ink(C.oak2, SURF.wood); { const a = [0, F + 0.35, -L + 1.6]; for (let i = 0; i < 4; i++) { const p = a.map((v, k) => lerp(v, bow[k], i / 4)), q = a.map((v, k) => lerp(v, bow[k], (i + 1) / 4)); line(m, p, q, 0.19 - i * 0.03); } }
  SHIP.masts.forEach((_, i) => { if (!(less && less.mast === i)) mast(m, i); });
  /* the rungs up her side, both sides */
  for (const s of [-1, 1]) { const t = SHIP.ladder / L; for (let i = 0; i < 9; i++) { const y = -0.7 + i * 0.44, f = clamp((y + 1.9) / 5, 0, 1); m.ink(0xd6b980, SURF.wood).box(s * (half(t) * lerp(0.93, 1, f) + 0.12), y, SHIP.ladder, 0.05, 0.035, 0.3); } m.ink(0xd9cba4, 0) /* (pale, to be found from the water: Session 3937) */; for (const e of [-0.32, 0.32]) line(m, [s * (half(t) + 0.13), railY(t) + 0.02, SHIP.ladder + e], [s * (half(t) * 0.93 + 0.14), -0.9, SHIP.ladder + e], 0.03); }
  return m;
}
/* one mast, with its top, its shrouds and its stays (and with the main one, the stay to her stern); a mast that lies ashore is not drawn on her (Session 3902) */
const BOW = [0, railY(-1) + 1.5, -L - 5.6];
function mast(m, i) {
  const [mz, h] = SHIP.masts[i], bow = BOW;
    m.ink(C.oak, SURF.wood).drum(0, W - 0.2, mz, 0.31, 0.2, TOPS[i] - W + 0.2, 10).drum(0, TOPS[i], mz, 0.17, 0.09, h - TOPS[i], 8); m.ink(C.dark, SURF.wood).drum(0, TOPS[i] - 0.2, mz, 0.55, 0.88, 0.2, 12, true, 0.8, true).drum(0, h - 0.1, mz, 0.2, 0.24, 0.1, 8, true, 0.8, true);
    m.ink(C.rope, 0); const T = TOPS[i], X = (sd, q, f) => { const z = mz + 0.9 + q * 0.75, t = z / L; return [sd * lerp(half(t) + 0.02, 0.45, f), lerp(railY(t), T - 0.1, f), lerp(z, mz + 0.1, f)]; };
    for (const sd of [-1, 1]) { for (let q = -1; q <= 2; q++) line(m, X(sd, q, 0), X(sd, q, 1), 0.022); for (let r = 1; r < 15; r++) line(m, X(sd, -1, r / 15), X(sd, 2, r / 15), 0.013); line(m, [sd * 0.75, T, mz], [0, h - 0.5, mz], 0.018); }
    line(m, [0, h - 0.4, mz], i ? [0, TOPS[0], SHIP.masts[0][0]] : bow, 0.022); line(m, [0, TOPS[i], mz], i ? [0, F + 1.6, SHIP.masts[0][0] + 0.4] : [0, lerp(F, bow[1], 0.5), -L - 1.6], 0.028);
  if (i) line(m, [0, SHIP.masts[1][1] - 0.5, SHIP.masts[1][0]], [0, railY(1), L], 0.022);
}
/* a four-cornered face with a hole in it, by shares of it across and up; a flat wall at `z` with holes ([x, y, half wide, half high]); the four bars round one */
function holed(m, [A, B, D, E], [u0, u1], [v0, v1]) { const at = (u, v) => A.map((_, k) => lerp(lerp(A[k], B[k], u), lerp(E[k], D[k], u), v)), f = (a, b, c, d) => m.quad(at(a, c), at(b, c), at(b, d), at(a, d)); f(0, 1, 0, v0); f(0, 1, v1, 1); f(0, u0, v0, v1); f(u1, 1, v0, v1); }
export function pierced(m, z, y0, y1, w, holes) {
  const ys = [...new Set([y0, y1, ...holes.flatMap((h) => [h[1] - h[3], h[1] + h[3]])])].filter((y) => y >= y0 && y <= y1).sort((a, b) => a - b);
  for (let j = 1; j < ys.length; j++) { const a = ys[j - 1], b = ys[j], c = (a + b) / 2, cut = holes.filter((h) => Math.abs(c - h[1]) < h[3]).sort((p, q) => p[0] - q[0]); if (b - a < 0.002) continue; let x = null; const face = (l, r) => m.quad([l === null ? -w(a) : l, a, z], [r === null ? w(a) : r, a, z], [r === null ? w(b) : r, b, z], [l === null ? -w(b) : l, b, z]); for (const h of cut) { face(x, h[0] - h[2]); x = h[0] + h[2]; } face(x, null); }
}
function framed(m, x, y, z, a, b, t, d, open = 0) { for (const s of [-1, 1]) { m.box(x + s * (a + t / 2), y, z, t / 2, b + t, d); if (!(open && s < 0)) m.box(x, y + s * (b + t / 2), z, a, t / 2, d); } }
/* the wheel itself, turned about its own axle, and the rudder */
function wheelMesh() {
  const m = new Mesher(36980); m.at(0, 0, 0).ink(C.oak2, SURF.wood); const P = Math.PI * 2, at = (a, r) => [Math.cos(a) * r, Math.sin(a) * r, 0];
  for (let i = 0; i < 16; i++) line(m, at(i / 16 * P, 0.55), at((i + 1) / 16 * P, 0.55), 0.045);
  for (let i = 0; i < 8; i++) { m.ink(i ? C.oak2 : C.gilt, SURF.wood); line(m, at(i / 8 * P, 0.06), at(i / 8 * P, 0.78), 0.026); } m.ink(C.gilt, SURF.gilt).box(0, 0, 0, 0.09, 0.09, 0.09); return m;
}
/* the kit's own stuff, with its grain laid in her own space and not in the world's, or the planks' grain would run under the feet
   as she sails. Her canvas is asked one thing more: from the wheel, what of it stands between the eye and the horizon (`THIN`, 0 to 1,
   set by game/sail.js) is drawn as an open weave, as a body close to the lens is, so that he sees where she is going */
/* (and over 1, up to 2, all of it but a trace: looking back over the stern the eye is before the sails, and they were all it saw; Session 3789) */
export const THIN = { value: 0 };
/* (`thin`: whose number that is. The Coast's ships have one that is never set, and are the same shader; Session 3771) */
export function stuff(two, thin = THIN) {
  const mat = makeKitMaterial(), was = mat.onBeforeCompile, key = 'og-ship' + (two ? 2 : 1); if (two) mat.side = THREE.DoubleSide; mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (sh, r) => { was(sh, r); sh.vertexShader = sh.vertexShader.replace('varying vec3 vWN;', 'varying vec3 vWN; varying vec3 vOwn;').replace('vSurf = aSurf;', 'vSurf = aSurf; vOwn = position;'); sh.fragmentShader = sh.fragmentShader.replace('varying vec3 vWN;', 'varying vec3 vWN; varying vec3 vOwn;').replace('vec3 wp = vWPos;', 'vec3 wp = vOwn;');
    if (two) { sh.uniforms.uThin = thin; sh.fragmentShader = sh.fragmentShader.replace('varying vec3 vWN;', 'uniform float uThin; varying vec3 vWN;').replace('vec3 wp = vOwn;', `vec3 wp = vOwn; if (uThin > 0.0 && abs(vSurf.x - ${SURF.cloth.toFixed(1)}) < 0.4) { float e_ = normalize(vWPos - cameraPosition).y, k_ = mix(min(uThin, 1.0) * smoothstep(-0.42, -0.24, e_) * (1.0 - smoothstep(0.03, 0.1, e_)), 1.3, clamp(uThin - 1.0, 0.0, 1.0)); if (fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) < k_ * 0.8) discard; }`); } };
  return mat;
}

/* the sails, the yards they hang from and the pennant: one mesh, whose points are set as they move */
const GU = 6, GV = 5, PEN = 14;
class Canvas {
  constructor(mat) {
    const per = (GU + 1) * (GV + 1), n = YARDS.length * per + YARDS.length * 8 + 12 + (PEN + 1) * 2, p = this.p = new Float32Array(n * 3), col = new Float32Array(n * 3), sf = new Float32Array(n * 2), idx = [], c = new THREE.Color(), ink = (i, hex, s, k = 1) => { c.set(hex); col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k; sf[i * 2] = s; };
    YARDS.forEach((q, y) => { const o = y * per; for (let v = 0; v <= GV; v++) for (let u = 0; u <= GU; u++) { ink(o + v * (GU + 1) + u, C.sail, SURF.cloth, 0.9 + 0.1 * ((u * 7 + v * 3 + y) % 3) / 2); if (u < GU && v < GV) { const a = o + v * (GU + 1) + u, b = a + 1, d = a + GU + 1; idx.push(a, d, b, b, d, d + 1); } } });
    this.o1 = YARDS.length * per; YARDS.forEach((q, y) => { const o = this.o1 + y * 8; for (let i = 0; i < 8; i++) ink(o + i, C.oak2, SURF.wood); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; idx.push(o + i, o + 4 + i, o + j, o + j, o + 4 + i, o + 4 + j); } });
    this.o2 = this.o1 + YARDS.length * 8; for (let i = 0; i < 12; i++) ink(this.o2 + i, C.sail, SURF.cloth); for (let i = 0; i < 3; i++) { const o = this.o2 + i * 3; idx.push(o, o + 3, o + 1, o + 1, o + 3, o + 4, o + 1, o + 4, o + 2, o + 2, o + 4, o + 5); }
    this.o3 = this.o2 + 12; for (let i = 0; i < (PEN + 1) * 2; i++) { ink(this.o3 + i, C.red, SURF.cloth); if (i < PEN * 2 && !(i & 1)) { const o = this.o3 + i; idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSurf', new THREE.BufferAttribute(sf, 2)); g.setIndex(idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 12, -2), 24); this.mesh = new THREE.Mesh(g, mat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.name = 'ship:sails'; this.set = YARDS.map(() => 0); this.jib = 0; this.brace = 0; this.full = 0;
  }
  /* `want` 0 none, 1 half, 2 full; `fill` how hard the wind is in them, 0 to 1; `brace` the yards' turn; `wind` the way the wind blows, in her own space */
  update(dt, t, want, fill, brace, wx, wz) {
    const p = this.p, per = (GU + 1) * (GV + 1); this.brace = damp(this.brace, brace, 0.9, dt); this.full = damp(this.full, fill, 1.6, dt); let out = 0; const shake = 1 - smooth(0.25, 0.8, this.full);
    YARDS.forEach((q, y) => {
      const need = q.n === 0 ? want > 1.5 : q.n === 1 ? want > 0.5 : want > 1.5, go = dt / (1.7 + 0.35 * (y % 3)); this.set[y] = clamp(this.set[y] + (need ? go : -go), 0, 1); const k = this.set[y], e = k * k * (3 - 2 * k); out += e;
      const c = Math.cos(this.brace), s = Math.sin(this.brace), o = y * per, H = lerp(0.34, q.y - q.foot, e), mz = SHIP.masts[q.mast][0], belly = (q.n === 2 ? 0.75 : q.n ? 1.15 : 1.5) * this.full * e;
      for (let v = 0; v <= GV; v++) for (let u = 0; u <= GU; u++) {
        const f = v / GV, a = u / GU * 2 - 1, w = lerp(q.w * 0.95, q.fw, f * e), round = Math.sin(Math.min(1, f * 1.08) * Math.PI * 0.62), X = a * w, i = (o + v * (GU + 1) + u) * 3;
        const flap = e * shake * f * 0.22 * Math.sin(t * 6.1 + f * 3.4 + a * 2.2 + y) + e * 0.05 * f * Math.sin(t * 2.3 + a * 3 + y * 1.7), roll = (1 - e) * 0.24 * Math.sin(f * Math.PI * 2);
        const Z = q.z - mz - 0.13 - belly * round * (1 - 0.55 * a * a) + flap - roll, Y = q.y - f * H + (f > 0.99 ? 0.3 * (1 - a * a) * e : 0) * (0.4 + 0.6 * this.full);
        p[i] = X * c - Z * s * -1; p[i + 1] = Y; p[i + 2] = mz + Z * c - X * s;
      }
      const o1 = (this.o1 + y * 8) * 3; for (let i = 0; i < 8; i++) { const sd = i < 4 ? -1 : 1, a = (i % 4) * Math.PI / 2 + 0.785, r = 0.12, X = sd * q.w, Z = q.z - mz + Math.cos(a) * r; p[o1 + i * 3] = X * c + Z * s; p[o1 + i * 3 + 1] = q.y + Math.sin(a) * r; p[o1 + i * 3 + 2] = mz + Z * c - X * s; }
    });
    /* the jib, from the foremast's top to the end of the bowsprit */
    { this.jib = clamp(this.jib + (want > 0.5 ? dt : -dt) / 1.8, 0, 1); const e = this.jib, A = [0, TOPS[0] + 3.2, SHIP.masts[0][0] - 0.3], B = [0, railY(-1) + 1.7, -L - 5.1], D = [Math.sign(wx || 1) * 1.5, F + 2.2, SHIP.masts[0][0] - 1.6]; for (let i = 0; i < 4; i++) { const f = i / 3, a = A.map((v, k) => lerp(v, B[k], f)), b = A.map((v, k) => lerp(v, lerp(B[k], D[k], e), f)); for (let j = 0; j < 3; j++) { const g = j / 2, bl = Math.sin(g * Math.PI) * Math.sin(f * Math.PI) * 0.5 * this.full * e * Math.sign(wx || 1), n = (this.o2 + i * 3 + j) * 3; p[n] = lerp(a[0], b[0], g) + bl; p[n + 1] = lerp(a[1], b[1], g); p[n + 2] = lerp(a[2], b[2], g); } } }
    /* the pennant streams the way the wind blows, whatever she does */
    { const l = Math.hypot(wx, wz) || 1, ux = wx / l, uz = wz / l, y0 = SHIP.masts[1][1] + 0.05, z0 = SHIP.masts[1][0]; for (let i = 0; i <= PEN; i++) { const f = i / PEN, d = f * 7, w = Math.sin(t * 5.2 - f * 7) * 0.42 * f + Math.sin(t * 3.1 - f * 4) * 0.2 * f, h = 0.3 * (1 - f * 0.93), y = y0 - 0.5 * f + Math.sin(t * 4.1 - f * 6) * 0.14 * f, n = (this.o3 + i * 2) * 3; p[n] = p[n + 3] = ux * d - uz * w; p[n + 2] = p[n + 5] = z0 + uz * d + ux * w; p[n + 1] = y + h; p[n + 4] = y - h; } }
    this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals(); return out / YARDS.length;
  }
}

/* `below`: what is under her decks (world/ship-below.js), for the ship that is yours: `solids`, `floor` and `inside` */
/* `less`: her unfinished, on dry land (world/coast-portclare-yard.js; Session 3902): `mast`, the one that is out of her; `gap(i, s)`, the lengths of her side that are open; `bilge`, the height
   over which she is as wide as her deck, so that one can walk in under the turn of her side */
export function buildShip(zone, below = null, less = null) {
  const deck = new Deck('ship', zone, { out: outside, reach: 34, low: W, floor: below ? below.floor : W, inside: below ? below.inside : null }); solids(deck, below, less);
  const root = new THREE.Group(), mat = stuff(false), hull = drawn(!!below, less).mesh('ship:hull'); hull.material = mat; root.name = 'ship'; root.matrixAutoUpdate = false;
  const wheel = wheelMesh().mesh('ship:wheel'); wheel.material = mat; wheel.matrixAutoUpdate = true; wheel.position.set(0, SHIP.helm[1] + 0.95, SHIP.helm[2] + 0.22);
  const sails = new Canvas(stuff(true)); root.add(hull, wheel, sails.mesh);
  return { deck, root, hull, wheel, sails, mat, yards(b) { const c = Math.cos(b), s = Math.sin(b); deck.yards.forEach((f, i) => { const q = YARDS[i], mz = SHIP.masts[q.mast][0], Z = q.z - mz; f.c = c; f.s = s; f._x = Z * s; f._z = mz + Z * c; }); } };
}
/* a ship to be looked at and not stood on, her sails full (ui/loadshapes.js; Session 3961) */
export function modelShip() {
  const g = new THREE.Group(), hull = drawn(false).mesh('ship:model'), sails = new Canvas(stuff(true)); hull.material = stuff(false); for (let i = 0; i < 60; i++) sails.update(0.1, i * 0.1, 2, 0.8, 0.12, 0.2, -1);
  hull.matrixAutoUpdate = sails.mesh.matrixAutoUpdate = true; g.add(hull, sails.mesh); return g;
}
export { railY, keel, TOPS, YARDS, C as INK };
