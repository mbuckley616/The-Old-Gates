/* global THREE */
// The hunters' lookout (Session 3403; backlog 4.2, and 1.14's "a place only moving well reaches"): in the close wood
// in the north of the Deepwood, well east of the road, a stand of four trees three times the height of anything the
// wood grows, and in them what hunters built to watch the wood from: plank stages round the trunks, three rope bridges
// between them that sag, ladders that have lost their rungs, and at the top, eighteen metres up the fourth tree, a
// hide with a roof. At the foot a cold fire and a lean-to. The land is not touched: everything stands on it.
//   The way up wants a jump and a pull onto a ledge, nothing more (heights are over the ground at the ladder's foot):
//     the ladder's rest board 2.3, the first stage 4.6 (tree A)          two jumps, two pulls
//     the first bridge's end 5.9, and over it to the second stage 7.9 (B)  a pull, a walk
//     the upper stage 10.2 (B)                                          a jump and a pull
//     the second bridge, four planks gone out of its middle, to 12.4 (C)  a jump across two metres
//     the upper stage 14.7 (C)                                          a jump and a pull
//     the third bridge to the porch 16.65 (D), and the hide 18.0        a walk, and the last pull
//   Off the second stage a bridge went on east to a stage on a dead trunk: its planks are gone and its ropes are not,
//   and a running jump across 2.4 m reaches the box left there. A stage is a floor; what you pull onto has a wall
//   under its lip, which is the ladder, so that nobody stands under the lip they are jumping for (a body going up is
//   stopped by what is over its middle: actors/actor.js, `ceilAt`). The bridges' hand ropes hold a walker in and stop
//   neither the eye nor an arrow (`soft`). The first stage has a rail all round, and a board across the ladder's head
//   that a foot is stopped by and a pull is not: the archer who keeps it stays on it. Every number is a first guess.
import { G } from '../game/ctx.js';
import { heightAt } from './land.js';
import { Mesher, SURF } from './kit.js';
import { crownGeo } from '../render/flora.js';
import { rng, lerp, smooth, TAU } from '../core/util.js';

/* where it stands, the Deepwood's own [x, z]; and its trees about that point: where, the trunk's radius above its
   flare, how tall, and the least height a living limb leaves it at */
export const LOOKOUT = { x: 300, z: -560, mid: [4, -7], foot: [0, 5.2], top: 18 };
const TREES = {
  A: { at: [0, 0], r: 1.2, tall: 37, lean: [0.5, -0.3], skip: Math.PI / 2 },
  B: { at: [14, -1], r: 1.05, tall: 32, lean: [-0.4, 0.5], limbs: 17 },
  C: { at: [10, -16], r: 1.12, tall: 34, lean: [0.3, 0.4], limbs: 19 },
  D: { at: [-8, -13], r: 1.1, tall: 36, lean: [-0.3, -0.2], limbs: 22.5 },
  E: { at: [21.7, 0.8], r: 0.42, tall: 10.5, lean: [0.5, 0.2], dead: true },
};
const O = LOOKOUT;
/* a trunk's radius `h` over its foot: flared at the ground, and tapering all the way up */
const rad = (t, h) => t.r * (1 + 0.9 * Math.exp(-Math.max(h, 0) / 1.3)) * (1 - 0.45 * Math.max(h, 0) / t.tall);
/* the lines the stages and bridges run along, for what is kept clear under them */
const LINES = [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A'], ['B', 'E']].map(([a, b]) => [TREES[a].at, TREES[b].at]);
function near(lx, lz) {
  let m = 1e9;
  for (const [a, b] of LINES) { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((lx - a[0]) * dx + (lz - a[1]) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(lx - a[0] - dx * t, lz - a[1] - dz * t)); }
  return Math.min(m, Math.hypot(lx - O.mid[0], lz - O.mid[1]) - 5, Math.hypot(lx - O.foot[0], lz - O.foot[1] - 1));
}
/* 0..1, where the wood's own trees do not grow: under the stages and the bridges and about the camp. Beyond that the
   wood stands as thick as anywhere (world/deepwood.js, `forest`) */
export function bare(x, z) { if (Math.abs(x - O.x - 5) > 40 || Math.abs(z - O.z + 6) > 40) return 0; return smooth(11, 7, near(x - O.x, z - O.z)); }
/* no strewn rock there either */
export const swept = (x, z) => Math.abs(x - O.x - 5) < 40 && Math.abs(z - O.z + 6) < 40 && near(x - O.x, z - O.z) < 6;
/* the ground worn to earth: about each great trunk's foot, and about the fire (the region's `paint`) */
export function paint(disc) {
  for (const k in TREES) { const t = TREES[k]; disc(O.x + t.at[0], O.z + t.at[1], rad(t, 0) + (t.dead ? 0.6 : 1.8), '#003800', 3); }
  disc(O.x + O.mid[0], O.z + O.mid[1], 3.2, '#003800', 3);
}
/* who keeps it: an archer on the first stage and an outlaw by the cold fire. Its tier is the close wood's */
export const FOES = [
  { id: 'dw-lookout:0', kind: 'archer', x: O.x + 0.2, z: O.z + 1.9, yaw: Math.PI },
  { id: 'dw-lookout:1', kind: 'bandit', x: O.x + 5.6, z: O.z - 4.6, yaw: Math.PI },
];

const PLANK = [0x6b5236, 0x5f4a31, 0x75593a, 0x54422d, 0x66553f], BEAM = 0x45341f, ROPE = 0x8d7c54, BARK = [0x4c3d2d, 0x45372a, 0x52422f], MOSS = [0x38401f, 0x3b4424, 0x333b1e];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

export function buildLookout(g, zone) {
  const R = rng('dw-lookout'), M = new Mesher(3403), fires = [];
  const gy = heightAt(O.x + O.foot[0], O.z + O.foot[1]);
  const W = (lx, lz) => [O.x + lx, O.z + lz], Y = (h) => gy + h, gl = (lx, lz) => heightAt(O.x + lx, O.z + lz) - gy;
  M.at(O.x, gy, O.z, 0);
  /* a face seen from outside, whichever way its corners were given: `o` is a point inside what it is a face of */
  const quad = (A, B, C, D, o, ka = 1, kb = 1, kc = 1, kd = 1) => {
    const u = sub(B, A), v = sub(D, A), w = sub(A, o);
    if ((u[1] * v[2] - u[2] * v[1]) * w[0] + (u[2] * v[0] - u[0] * v[2]) * w[1] + (u[0] * v[1] - u[1] * v[0]) * w[2] >= 0) M.quad(A, B, C, D, ka, kb, kc, kd); else M.quad(D, C, B, A, kd, kc, kb, ka);
  };
  /* a round timber, a limb or a rope from a to b, `r0` thick at a and `r1` at b */
  const tube = (a, b, r0, r1, n = 6, k0 = 1, k1 = 1) => {
    const d = sub(b, a), l = Math.hypot(...d) || 1; d[0] /= l; d[1] /= l; d[2] /= l;
    let u = Math.abs(d[1]) > 0.95 ? [0, d[2], -d[1]] : [-d[2], 0, d[0]]; const ul = Math.hypot(...u); u = [u[0] / ul, u[1] / ul, u[2] / ul];
    const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], o = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const P = (q, r, t) => [q[0] + (u[0] * Math.cos(t) + v[0] * Math.sin(t)) * r, q[1] + (u[1] * Math.cos(t) + v[1] * Math.sin(t)) * r, q[2] + (u[2] * Math.cos(t) + v[2] * Math.sin(t)) * r];
    for (let i = 0; i < n; i++) { const t0 = i / n * TAU, t1 = (i + 1) / n * TAU; quad(P(a, r0, t0), P(b, r1, t0), P(b, r1, t1), P(a, r0, t1), o, k0, k1, k1, k0); }
  };

  // ---- the great trees: a fluted trunk on six buttresses, roots running out from them, dead stubs, and high up the
  // limbs and the crown. A trunk is solid in four bands, each as thick as the trunk is at its foot
  const crowns = [];
  const tree = (t, key) => {
    const [cx, cz] = t.at, g0 = gl(cx, cz), N = 18, ph = R.range(0, TAU), ph2 = R.range(0, TAU), top = t.dead ? t.tall : t.tall * 0.8;
    const bark = R.pick(BARK);
    const hs = [-2.5, 0, 0.35, 0.8, 1.5, 2.5, 4, 6, 9, 12, 15, 18, 21, 24, 27].filter((h) => h < top - 1.5); hs.push(top);
    const ctr = (h) => { const u = Math.max(h, 0); return [cx + t.lean[0] * u / t.tall * 2 + Math.sin(u * 0.19 + ph) * 0.16 * Math.min(1, u / 7), g0 + h, cz + t.lean[1] * u / t.tall * 2 + Math.cos(u * 0.23 + ph2) * 0.16 * Math.min(1, u / 7)]; };
    const rr = (h, th) => rad(t, h) * (1 + 0.07 * Math.sin(5 * th + ph) + 0.045 * Math.sin(3 * th + ph2) + 0.34 * Math.exp(-Math.max(h, 0) / 1.1) * Math.cos(th * 3 + ph) ** 2) * (h >= top && !t.dead ? 0.8 : 1);
    const pt = (h, j) => { const th = j / N * TAU, c = ctr(h), r = rr(h, th); return [c[0] + Math.cos(th) * r, c[1], c[2] + Math.sin(th) * r]; };
    for (let i = 0; i + 1 < hs.length; i++) {
      const h0 = hs[i], h1 = hs[i + 1], o = ctr((h0 + h1) / 2), k0 = 0.66 + 0.34 * smooth(-1, 5, h0), k1 = 0.66 + 0.34 * smooth(-1, 5, h1);
      for (let j = 0; j < N; j++) {
        /* moss on the foot, thickest on the north side, and none on a dead trunk, which is grey */
        const th = (j + 0.5) / N * TAU, mossy = !t.dead && h1 < 4.5 && R() < (0.7 - h1 * 0.14) * (0.5 - 0.5 * Math.sin(th));
        M.ink(t.dead ? 0x696358 : mossy ? R.pick(MOSS) : bark, SURF.wood, 0.11);
        quad(pt(h0, j), pt(h1, j), pt(h1, j + 1), pt(h0, j + 1), o, k0, k1, k1, k0);
      }
    }
    for (const [a, b] of [[-2, 2.5], [2.5, 8], [8, 15], [15, top + 1]].filter((q) => q[0] < top)) { const c = ctr(Math.max(a, 0)); zone.circle(O.x + c[0], O.z + c[2], rad(t, Math.max(a, 0) + 0.4) * 1.04, Y(g0 + a), Y(g0 + b)); }
    if (t.dead) {
      /* a snag: its top broken off in splinters, and two stubs */
      const c = ctr(top); M.ink(0x5a544a, SURF.wood, 0.14);
      for (let i = 0; i < 5; i++) { const a = R.range(0, TAU), r = rad(t, top) * 0.6; tube([c[0] + Math.cos(a) * r, c[1] - 0.2, c[2] + Math.sin(a) * r], [c[0] + Math.cos(a) * r * 0.8, c[1] + R.range(0.5, 1.5), c[2] + Math.sin(a) * r * 0.8], 0.16, 0.02, 4); }
      for (const [h, a] of [[5.2, 2.4], [8.6, 5.1]]) { const p = ctr(h); tube(p, [p[0] + Math.cos(a) * 1.3, p[1] + 0.5, p[2] + Math.sin(a) * 1.3], 0.11, 0.03, 5); }
      return;
    }
    /* roots, one down each buttress but where the ladder stands: out along the ground and into it */
    for (let k = 0; k < 6; k++) {
      const th = (k * Math.PI - ph) / 3; if (t.skip !== undefined && Math.abs(Math.atan2(Math.sin(th - t.skip), Math.cos(th - t.skip))) < 0.62) continue;
      const len = R.range(2.0, 3.6), bend = R.range(-0.35, 0.35), r0 = rr(0.3, th) * 0.92, a = [cx + Math.cos(th) * r0 * 0.8, g0 + R.range(0.85, 1.25), cz + Math.sin(th) * r0 * 0.8];
      const m = [cx + Math.cos(th + bend * 0.4) * (r0 + len * 0.5), 0, cz + Math.sin(th + bend * 0.4) * (r0 + len * 0.5)], e = [cx + Math.cos(th + bend) * (r0 + len), 0, cz + Math.sin(th + bend) * (r0 + len)];
      m[1] = gl(m[0], m[2]) + 0.12; e[1] = gl(e[0], e[2]) - 0.3;
      M.ink(R.pick(BARK), SURF.wood, 0.14); tube(a, m, 0.48, 0.26, 6, 0.9, 0.8); tube(m, e, 0.26, 0.09, 6, 0.8, 0.7);
      M.ink(R.pick(MOSS), SURF.plain, 0.12).box(lerp(a[0], m[0], 0.6), lerp(a[1], m[1], 0.6) + 0.3, lerp(a[2], m[2], 0.6), 0.2, 0.03, 0.34, -th + Math.PI / 2);
      const q = [lerp(a[0], m[0], 0.45), lerp(a[2], m[2], 0.45)]; zone.circle(O.x + q[0], O.z + q[1], 0.4, Y(gl(q[0], q[1]) - 1), Y(lerp(a[1], m[1], 0.45) + 0.4));
    }
    /* dead stubs low on the trunk */
    for (let i = 0; i < 4; i++) { const h = R.range(6, (t.limbs || 20) - 3), a = R.range(0, TAU), p = ctr(h), r = rad(t, h), l = R.range(0.7, 1.6); M.ink(BARK[1], SURF.wood, 0.14); tube([p[0] + Math.cos(a) * r * 0.8, p[1], p[2] + Math.sin(a) * r * 0.8], [p[0] + Math.cos(a) * (r + l), p[1] + l * 0.45, p[2] + Math.sin(a) * (r + l)], 0.14, 0.035, 5); }
    /* the limbs, each kinked once, and the leaders the trunk ends in; and the crown's masses of leaf, at their ends
       and along them (the wood's own leaf cards: render/flora.js) */
    const base = Math.max(t.tall * 0.56, t.limbs || 0), puffs = [], V = (x, y, z) => new THREE.Vector3(x, y, z), n = 9, a0 = R.range(0, TAU), tip = ctr(top);
    const puff = (p, r) => puffs.push({ c: V(p[0] - cx, p[1] - g0, p[2] - cz), r: V(r, r * R.range(0.7, 0.85), r) });
    for (let i = 0; i < n; i++) {
      const h = lerp(base, top - 1, (i + R.range(0, 0.6)) / n), a = a0 + i * 2.4 + R.range(-0.3, 0.3), out = R.range(5.5, 8.5) * (1 - 0.3 * (h - base) / (top - base)), p = ctr(h);
      const m = [p[0] + Math.cos(a) * out * 0.5, p[1] + out * 0.14 + 0.4, p[2] + Math.sin(a) * out * 0.5], e = [p[0] + Math.cos(a + 0.25) * out, p[1] + out * R.range(0.3, 0.5), p[2] + Math.sin(a + 0.25) * out];
      M.ink(R.pick(BARK), SURF.wood, 0.14); tube(p, m, rad(t, h) * 0.42, 0.2, 6, 0.85, 0.9); tube(m, e, 0.2, 0.07, 5, 0.9, 1);
      puff(e, R.range(3.0, 3.9)); puff([lerp(m[0], e[0], 0.3), m[1] + 1.2, lerp(m[2], e[2], 0.3)], R.range(2.4, 3.1));
    }
    for (let i = 0; i < 3; i++) { const a = a0 + i * 2.1 + 1, l = R.range(5, 7), e = [tip[0] + Math.cos(a) * l * 0.42, tip[1] + l, tip[2] + Math.sin(a) * l * 0.42]; M.ink(R.pick(BARK), SURF.wood, 0.14); tube(tip, e, rad(t, top) * 0.55, 0.07, 6, 0.9, 1); puff(e, R.range(2.8, 3.5)); puff([lerp(tip[0], e[0], 0.5), lerp(tip[1], e[1], 0.5), lerp(tip[2], e[2], 0.5)], R.range(2.6, 3.2)); }
    puff([tip[0], tip[1] + 1.5, tip[2]], 3.6);
    crowns.push({ key, x: O.x + cx, y: gy + g0, z: O.z + cz, mid: (base + t.tall) / 2, puffs });
  };
  for (const k in TREES) tree(TREES[k], k);

  // ---- the timberwork
  /* a stage: boards on three joists on two bearers; its top is a floor */
  const deck = (x0, x1, z0, z1, h) => {
    const n = Math.round((z1 - z0) / 0.3), w = (z1 - z0) / n;
    for (let i = 0; i < n; i++) { const e0 = R.range(-0.05, 0.11), e1 = R.range(-0.05, 0.11); M.ink(R.pick(PLANK), SURF.wood, 0.1).box((x0 - e0 + x1 + e1) / 2, h - 0.035 - R.range(0, 0.01), z0 + (i + 0.5) * w, (x1 + e1 - x0 + e0) / 2, 0.035, w / 2 - 0.012, 0, 0.92); }
    M.ink(BEAM, SURF.wood, 0.08);
    for (const f of [0.07, 0.5, 0.93]) M.box(lerp(x0, x1, f), h - 0.16, (z0 + z1) / 2, 0.06, 0.09, (z1 - z0) / 2 + 0.06);
    for (const f of [0.14, 0.86]) M.box((x0 + x1) / 2, h - 0.33, lerp(z0, z1, f), (x1 - x0) / 2 + 0.14, 0.08, 0.07);
    zone.floor(...W((x0 + x1) / 2, (z0 + z1) / 2), (x1 - x0) / 2, (z1 - z0) / 2, 0, Y(h));
  };
  /* a strut from a trunk up to a point under a stage */
  const brace = (t, p, h, drop = 2.6) => { const [cx, cz] = t.at, d = Math.hypot(p[0] - cx, p[1] - cz) || 1, r = rad(t, h - drop) * 0.9, g0 = gl(cx, cz); M.ink(BEAM, SURF.wood, 0.1); tube([cx + (p[0] - cx) / d * r, h - drop, cz + (p[1] - cz) / d * r], [p[0], h - 0.4, p[1]], 0.085, 0.075, 4, 0.8, 1); return g0; };
  /* a post down to the ground */
  const post = (x, z, h, r = 0.08) => { M.ink(BEAM, SURF.wood, 0.1); tube([x, gl(x, z) - 0.4, z], [x, h, z], r * 1.15, r, 5, 0.75, 1); };
  /* a ladder up the face under a lip, from p to q along the lip: two rails and its rungs, `gone` of them broken out
     (a stub left on one rail); `skirt`, boards behind it for the lip's whole width. It is the wall under the lip */
  const ladder = (p, q, h0, h1, gone = [], skirt = null) => {
    const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), yaw = Math.atan2(-dz, dx), ux = dx / l, uz = dz / l, mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, hw = 0.36;
    M.ink(BEAM, SURF.wood, 0.1);
    for (const s of [-1, 1]) M.box(mx + ux * hw * s, (h0 + h1) / 2 - 0.02, mz + uz * hw * s, 0.04, (h1 - h0) / 2 - 0.02, 0.035, yaw, 0.8);
    for (let i = 0, h = h0 + 0.34; h < h1 - 0.12; i++, h += 0.31) {
      M.ink(R.pick(PLANK), SURF.wood, 0.1);
      if (gone.includes(i)) { if (R() < 0.75) { const s = R() < 0.5 ? -1 : 1, sl = R.range(0.06, 0.16); M.box(mx + ux * (hw - sl) * s, h - R.range(0, 0.05), mz + uz * (hw - sl) * s, sl, 0.02, 0.022, yaw + R.range(-0.2, 0.2)); } }
      else M.box(mx, h, mz, hw, 0.022, 0.024, yaw);
    }
    if (skirt) { const [a, b] = skirt, n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3); for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, drop = R.range(0, 0.5); M.ink(R.pick(PLANK), SURF.wood, 0.12).box(lerp(a[0], b[0], f) + uz * 0.045, (h0 + h1 + drop) / 2 - 0.04, lerp(a[1], b[1], f) - ux * 0.045, 0.14, (h1 - h0 - drop) / 2 - 0.05, 0.014, yaw, 0.75); } }
    const [a, b] = skirt || [[mx - ux * (hw + 0.24), mz - uz * (hw + 0.24)], [mx + ux * (hw + 0.24), mz + uz * (hw + 0.24)]];
    zone.wall(...W(a[0], a[1]), ...W(b[0], b[1]), 0.07, Y(h0 - 0.5), Y(h1 - 0.02));
  };
  /* a rope bridge from a to b: boards on two foot ropes, a hand rope each side on hangers, sagging in the middle.
     `gap` [t0, t1] is the part of it whose boards have fallen. Its hand ropes hold a walker in */
  const bridge = (a, b, ha, hb, sag, gap) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), ux = dx / L, uz = dz / L, nx = uz, nz = -ux, HW = 0.62;
    const prof = (t) => lerp(ha, hb, t) - sag * 4 * t * (1 - t), at = (t, s, up = 0) => [a[0] + dx * t + nx * s, prof(t) + up, a[1] + dz * t + nz * s];
    const n = Math.round(L / 0.4), out = (t) => gap && t > gap[0] && t < gap[1];
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, p = at(t, R.range(-0.03, 0.03), -0.03);
      if (!out(t)) { M.ink(R.pick(PLANK), SURF.wood, 0.1).box(p[0], p[1], p[2], HW + R.range(-0.03, 0.06), 0.03, 0.155, yaw + R.range(-0.03, 0.03)); continue; }
      /* at the gap's two ends a board broken off short, and one hanging by an end from a foot rope */
      const edge = !out((i - 0.5) / n) || !out((i + 1.5) / n);
      if (edge) { const s = R() < 0.5 ? -1 : 1, q = at(t, s * (HW - 0.2), -0.03); M.ink(R.pick(PLANK), SURF.wood, 0.1).box(q[0], q[1], q[2], 0.2, 0.03, 0.15, yaw + R.range(-0.1, 0.1)); }
      else if (i % 2) { const s = i % 4 === 1 ? -1 : 1, q = at(t, s * HW, -0.1); M.ink(R.pick(PLANK), SURF.wood, 0.1).box(q[0], q[1] - 0.5, q[2], 0.03, 0.5, 0.14, yaw + R.range(-0.3, 0.3), 0.7); }
    }
    const K = Math.max(4, Math.round(L / 0.9));
    for (const s of [-1, 1]) {
      const hand = (t) => at(t, s * (HW + 0.06), 1.02 - 0.14 * 4 * t * (1 - t)), foot = (t) => at(t, s * (HW - 0.08), -0.1);
      M.ink(ROPE, SURF.cloth, 0.1);
      for (let k = 0; k < K; k++) { const t0 = k / K, t1 = (k + 1) / K; tube(hand(t0), hand(t1), 0.026, 0.026, 4); tube(foot(t0), foot(t1), 0.034, 0.034, 4, 0.8, 0.8); }
      for (let k = 1; k < K; k++) { const t = k / K; if (!out(t) || k % 2) tube(foot(t), hand(t), 0.014, 0.014, 3); }
      /* the posts the ropes are made fast to, at each end */
      M.ink(BEAM, SURF.wood, 0.1);
      for (const t of [0, 1]) { const p = at(t, s * (HW + 0.06)); M.box(p[0], p[1] + 0.4, p[2], 0.05, 0.72, 0.05, yaw, 0.8); }
      for (let k = 0; k < K; k++) { const tm = (k + 0.5) / K, lo = Math.min(prof(k / K), prof((k + 1) / K)), hi = Math.max(prof(k / K), prof((k + 1) / K)), p = at(tm, s * (HW + 0.06)); zone.box(...W(p[0], p[2]), 0.04, L / K / 2 + 0.02, yaw, Y(lo + 0.3), Y(hi + 1.06)).soft = true; }
    }
    const floor = (t0, t1) => { const tc = (t0 + t1) / 2, p = at(tc, 0); zone.floor(...W(p[0], p[2]), HW + 0.05, (t1 - t0) * L / 2, yaw, (lx, lz) => Y(prof(tc + lz / L))); };
    if (gap) { floor(0, gap[0]); floor(gap[1], 1); } else floor(0, 1);
  };
  /* a rail along a stage's edge from p to q, `h` the stage: posts, a top bar and a mid bar. It holds a walker in */
  const rail = (p, q, h) => {
    const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), yaw = Math.atan2(-dz, dx), n = Math.max(1, Math.round(l / 1.3));
    M.ink(BEAM, SURF.wood, 0.1);
    for (let i = 0; i <= n; i++) M.box(lerp(p[0], q[0], i / n), h + 0.47, lerp(p[1], q[1], i / n), 0.045, 0.47, 0.045, yaw, 0.85);
    M.ink(PLANK[1], SURF.wood, 0.1).box((p[0] + q[0]) / 2, h + 0.93, (p[1] + q[1]) / 2, l / 2 + 0.05, 0.035, 0.04, yaw).box((p[0] + q[0]) / 2, h + 0.5, (p[1] + q[1]) / 2, l / 2, 0.03, 0.025, yaw);
    zone.wall(...W(p[0], p[1]), ...W(q[0], q[1]), 0.07, Y(h + 0.2), Y(h + 0.96));
  };
  const { A, B, C, D, E } = TREES;

  // ---- tree A: the ladder, its rest board, and the first stage
  {
    const h1 = 2.3, h2 = 4.6;
    deck(-0.62, 0.62, 3.0, 4.2, h1); post(-0.56, 4.14, h1 - 0.3); post(0.56, 4.14, h1 - 0.3); brace(A, [0, 3.3], h1, 1.5);
    ladder([-0.6, 4.24], [0.6, 4.24], gl(0, 4.3) - 0.3, h1, [0, 1, 2, 4, 5]);
    ladder([-0.6, 3.04], [0.6, 3.04], h1, h2, [1, 4]);
    deck(-3, 3, -3, 3, h2);
    for (const [x, z] of [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6], [0, -2.8], [-2.8, 0], [2.8, 0.9]]) brace(A, [x, z], h2);
    const e = 2.92;
    rail([-e, e], [-0.62, e], h2); rail([0.62, e], [e, e], h2); rail([-e, -e], [e, -e], h2); rail([-e, -e], [-e, e], h2); rail([e, -e], [e, -1.12], h2); rail([e, 0.32], [e, e], h2);
    /* the board across the ladder's head: it stops a foot and not a pull (it is lower than a pull asks to be clear) */
    M.ink(PLANK[3], SURF.wood, 0.1).box(0, h2 + 0.185, 2.9, 0.62, 0.185, 0.03);
    zone.wall(...W(-0.62, 2.9), ...W(0.62, 2.9), 0.06, Y(h2), Y(h2 + 0.37));
    /* what a watch leaves on a stage: a crate and a sheaf-barrel by the trunk's north side */
    M.ink(0x6b4f33, SURF.wood, 0.1).box(-2.2, h2 + 0.3, -2.2, 0.34, 0.3, 0.3, 0.3); zone.circle(...W(-2.2, -2.2), 0.42, Y(h2), Y(h2 + 0.6));
    M.ink(0x5b4630, SURF.wood, 0.1).drum(2.15, h2, -2.2, 0.27, 0.25, 0.7, 9, true); zone.circle(...W(2.15, -2.2), 0.3, Y(h2), Y(h2 + 0.7));
  }
  // ---- the first bridge, its end a pull above the stage (the step up to it is the ladder's last three rungs)
  ladder([3.0, -1.05], [3.0, 0.25], 4.6, 5.9, [1], [[2.97, -1.1], [2.97, 0.3]]);
  bridge([3.0, -0.4], [11.4, -0.8], 5.9, 7.9, 0.4);
  // ---- tree B: the second stage, its upper stage, and what is left of the bridge east
  {
    const h = 7.9, hu = 10.2;
    deck(11.4, 16.6, -3.6, 1.6, h);
    for (const [x, z] of [[11.8, -3.2], [16.2, -3.2], [11.8, 1.2], [16.2, 1.2], [14, 1.4], [16.4, -1]]) brace(B, [x, z], h);
    deck(12.4, 15.6, -5.8, -3.6, hu); brace(B, [12.8, -5.4], hu, 3.4); brace(B, [15.2, -5.4], hu, 3.4);
    ladder([13.4, -3.57], [14.6, -3.57], h, hu, [0, 3, 4], [[12.4, -3.57], [15.6, -3.57]]);
    /* a stool and a bucket */
    M.ink(0x6b4f33, SURF.wood, 0.1).box(12.1, h + 0.2, 1.0, 0.2, 0.2, 0.2, 0.5); zone.circle(...W(12.1, 1.0), 0.26, Y(h), Y(h + 0.4));
    /* east: the ropes still cross to the dead trunk's stage, and the boards do not */
    const q = 7.7; deck(19.0, 21.0, -0.4, 2.0, q); brace(E, [19.4, 0], q, 1.8); brace(E, [19.4, 1.6], q, 1.8); post(19.1, -0.3, q - 0.3, 0.06); post(19.1, 1.9, q - 0.3, 0.06);
    M.ink(ROPE, SURF.cloth, 0.1);
    for (const z of [0.15, 1.45]) {
      const hang = (t, up) => [lerp(16.6, 19.0, t), lerp(h, q, t) + up - 0.22 * 4 * t * (1 - t), z];
      for (let k = 0; k < 4; k++) { tube(hang(k / 4, 1.0), hang((k + 1) / 4, 1.0), 0.026, 0.026, 4); tube(hang(k / 4, -0.1), hang((k + 1) / 4, -0.1), 0.034, 0.034, 4); }
      M.ink(BEAM, SURF.wood, 0.1).box(16.55, h + 0.5, z, 0.05, 0.55, 0.05).box(19.05, q + 0.5, z, 0.05, 0.55, 0.05); M.ink(ROPE, SURF.cloth, 0.1);
    }
    M.ink(PLANK[2], SURF.wood, 0.1).box(16.85, h - 0.06, 0.4, 0.22, 0.03, 0.16, 0.2).box(18.8, q - 0.08, 1.2, 0.18, 0.03, 0.16, -0.15).box(17.7, h - 0.75, 0.15, 0.03, 0.5, 0.14, 0.3, 0.7);
  }
  // ---- the second bridge, the boards gone out of its middle
  bridge([13.6, -5.8], [11.2, -13.4], 10.2, 12.4, 0.35, [0.37, 0.63]);
  // ---- tree C: the third stage and its upper stage
  {
    const h = 12.4, hu = 14.7;
    deck(7.4, 12.8, -18.6, -13.4, h);
    for (const [x, z] of [[7.8, -18.2], [12.4, -18.2], [7.8, -13.8], [12.4, -13.8], [12.6, -16], [10, -18.4]]) brace(C, [x, z], h);
    deck(5.2, 7.4, -17.6, -14.4, hu); brace(C, [5.6, -17.2], hu, 3.6); brace(C, [5.6, -14.8], hu, 3.6);
    ladder([7.43, -16.6], [7.43, -15.4], h, hu, [2, 3, 5], [[7.43, -17.6], [7.43, -14.4]]);
    M.ink(0x6b4f33, SURF.wood, 0.1).box(12.2, h + 0.26, -18.0, 0.3, 0.26, 0.26, 0.2); zone.circle(...W(12.2, -18.0), 0.38, Y(h), Y(h + 0.52));
  }
  // ---- the third bridge, to the porch under the hide
  bridge([5.2, -16], [-2.8, -13.6], 14.7, 16.65, 0.4);
  // ---- tree D: the porch, and the hide: an open stage east of the trunk, and west of it a roof on four posts over
  // breast-high screens, the wood watched through the gap between
  const top = O.top, chest = [-10.45, -14.75];   /* in the hide’s north half with its back to the west screen, clear of the trunk (Session 3583; it stood behind the trunk, facing the screen) */
  {
    const hp = 16.65;
    deck(-5, -2.8, -14.6, -11.8, hp); brace(D, [-3.2, -14.2], hp, 3.4); brace(D, [-3.2, -12.2], hp, 3.4);
    ladder([-4.97, -13.8], [-4.97, -12.6], hp, top, [], [[-4.97, -14.6], [-4.97, -11.8]]);
    deck(-11, -5, -16, -10, top);
    for (const [x, z] of [[-10.6, -15.6], [-5.4, -15.6], [-10.6, -10.4], [-5.4, -10.4], [-8, -15.8], [-8, -10.2], [-10.8, -13], [-5.2, -13]]) brace(D, [x, z], top, 3.2);
    /* the screens: upright boards of uneven height on a rail, solid to the breast */
    const screen = (p, q) => {
      const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), yaw = Math.atan2(-dz, dx), n = Math.round(l / 0.24);
      for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, hh = R.range(1.0, 1.22); M.ink(R.pick(PLANK), SURF.wood, 0.12).box(lerp(p[0], q[0], f), top + hh / 2, lerp(p[1], q[1], f), 0.11, hh / 2, 0.018, yaw, 0.8); }
      zone.wall(...W(p[0], p[1]), ...W(q[0], q[1]), 0.08, Y(top), Y(top + 1.15));
    };
    screen([-10.95, -15.95], [-10.95, -10.05]); screen([-10.95, -15.95], [-8.6, -15.95]); screen([-10.95, -10.05], [-8.6, -10.05]);
    M.ink(BEAM, SURF.wood, 0.1);
    for (const [x, z] of [[-10.9, -15.9], [-10.9, -10.1], [-8.6, -15.9], [-8.6, -10.1]]) { M.box(x, top + 1.12, z, 0.07, 1.12, 0.07, 0, 0.8); zone.circle(...W(x, z), 0.09, Y(top), Y(top + 2.2)); }
    M.box(-9.75, top + 2.2, -15.9, 1.3, 0.07, 0.06).box(-9.75, top + 2.2, -10.1, 1.3, 0.07, 0.06).box(-10.9, top + 2.2, -13, 0.06, 0.07, 3.0).box(-8.6, top + 2.2, -13, 0.06, 0.07, 3.0);
    /* the roof: thatch on a ridge that runs north and south; and its top is a floor, for one who comes down on it */
    M.ink(0x7b6a45, SURF.thatch, 0.1).roof(-9.75, top + 2.3, -13, 3.5, 1.75, 0.95, Math.PI / 2, 0x4d3c28, 0.14);
    zone.floor(...W(-9.75, -13), 1.75, 3.5, 0, (lx) => Y(top + 2.3 + 0.95 * (1 - Math.abs(lx) / 1.75)), true);
    /* inside: a bench under the west screen's gap, and a bedroll */
    M.ink(PLANK[0], SURF.wood, 0.1).box(-10.55, top + 0.42, -11.2, 0.2, 0.03, 0.7).box(-10.55, top + 0.2, -11.7, 0.16, 0.2, 0.04).box(-10.55, top + 0.2, -10.7, 0.16, 0.2, 0.04);
    M.ink(0x5d4a33, SURF.cloth, 0.08).box(-9.4, top + 0.06, -10.65, 0.85, 0.06, 0.4, 0.1);
  }

  // ---- at the foot: a cold fire in its ring, and a lean-to with its back to the west
  {
    const [fx, fz] = O.mid, fy = gl(fx, fz);
    M.ink(0x5a564e, SURF.stone);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + R.range(-0.1, 0.1); M.box(fx + Math.cos(a) * 0.68, fy + 0.07, fz + Math.sin(a) * 0.68, R.range(0.12, 0.17), R.range(0.1, 0.14), 0.11, -a); }
    M.ink(0x2c2b29, SURF.plain, 0.2).drum(fx, fy - 0.02, fz, 0.56, 0.5, 0.07, 9, true);                                   /* ash */
    M.ink(0x17130f, SURF.wood, 0.1).log(fx - 0.1, fy + 0.11, fz, 0.06, 0.36, 6, 0.5).log(fx + 0.12, fy + 0.1, fz + 0.1, 0.055, 0.3, 6, 2.2);   /* charred ends */
    M.ink(0x8a8478, SURF.plain, 0.2).box(fx + 0.05, fy + 0.055, fz - 0.15, 0.16, 0.012, 0.12, 0.7);
    zone.circle(...W(fx, fz), 0.62, Y(fy - 1), Y(fy + 0.3));
    /* a log to sit on, and split wood stacked */
    { const x = fx + 1.5, z = fz + 0.9, y = gl(x, z); M.ink(BARK[0], SURF.wood, 0.14).log(x, y + 0.2, z, 0.22, 0.85, 8, -0.9); zone.circle(...W(x, z), 0.5, Y(y - 1), Y(y + 0.42)); }
    { const x = fx - 2.4, z = fz + 2.2, y = gl(x, z); for (let i = 0; i < 7; i++) M.ink(R.pick(PLANK), SURF.wood, 0.12).log(x, y + 0.09 + Math.floor(i / 3) * 0.17, z - 0.2 + (i % 3) * 0.19 + (i > 5 ? 0.1 : 0), 0.085, 0.4, 5, 0.05); zone.circle(...W(x, z), 0.5, Y(y - 1), Y(y + 0.55)); }
    const x = fx - 3.6, z = fz - 0.6, y = gl(x, z) - 0.05, yaw = -Math.PI / 2 + 0.2, c = Math.cos(yaw), s = Math.sin(yaw);
    const P = (u, v, w) => [x + u * c + w * s, y + v, z - u * s + w * c];   // across, up, and forward (toward the fire)
    M.ink(BEAM, SURF.wood, 0.1);
    for (const u of [-1.6, 1.6]) { const p = P(u, 0, 1.0); tube([p[0], p[1] - 0.3, p[2]], [p[0], p[1] + 2.0, p[2]], 0.06, 0.05, 5); }
    tube(P(-1.85, 1.93, 1.0), P(1.85, 1.93, 1.0), 0.055, 0.05, 5);
    for (const u of [-1.5, -0.75, 0, 0.75, 1.5]) tube(P(u, 1.97, 1.04), P(u * 1.04, -0.1, -1.45), 0.04, 0.035, 4);
    M.ink(0x6f5f44, SURF.cloth, 0.08).cloth(P(-1.7, 1.99, 1.07), P(-0.05, 1.99, 1.07), P(-0.05, 0.02, -1.42), P(-1.78, 0.02, -1.42), 0.25);
    M.ink(0x7a6a4c, SURF.cloth, 0.08).cloth(P(0.02, 2.0, 1.08), P(1.7, 2.0, 1.08), P(1.78, 0.03, -1.42), P(0.02, 0.03, -1.42), 0.25);
    M.ink(0x5d4a33, SURF.cloth, 0.08); { const p = P(0.3, 0.07, -0.1); M.box(p[0], p[1], p[2], 0.9, 0.06, 0.42, yaw); }
    { const a = P(-1.75, 0, -1.4), b = P(1.75, 0, -1.4); zone.wall(...W(a[0], a[2]), ...W(b[0], b[2]), 0.5, Y(y - 1), Y(y + 0.9)); }
  }
  const mesh = M.mesh('deepwood:lookout'); g.add(mesh);
  /* the crowns: one mesh a tree, about the crown's own middle (the leaves' sway grows with their height over it) */
  const mat = G.flora && G.flora.made.leafMats.broad;
  if (mat) for (const c of crowns) {
    for (const p of c.puffs) p.c.y -= c.mid;
    const m = new THREE.Mesh(crownGeo(c.puffs, rng('dw-lookout:' + c.key), [[0.085, 0.165, 0.04], [0.07, 0.145, 0.036], [0.105, 0.185, 0.042], [0.06, 0.125, 0.04]]), mat);
    m.name = 'deepwood:lookout:crown'; m.position.set(c.x, c.y + c.mid, c.z); m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); m.frustumCulled = false; g.add(m);
  }
  const [cx, cz] = W(...chest), [bx, bz] = W(20.75, 0.8);
  return { fires, chests: [
    /* in the hide, under its roof: up a hard climb (`reach`, game/loot.js, fills it by the close wood's tier) */
    { id: 'dw-lookout', x: cx, z: cz, yaw: -Math.PI / 2, reach: 2 },
    /* on the dead trunk's stage, across the gap */
    { id: 'dw-lookout-box', x: bx, z: bz, yaw: Math.PI / 2, small: true, reach: 2 }] };
}
