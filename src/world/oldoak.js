/* global THREE */
// The old oak (Session 3560; backlog 1.14, "a land worth leaving the road for"): in the deep wood of the vale's south-west
// corner, under the mountains' foot, where nothing to find or fight stood within 240 m. The oldest tree in the vale, a
// pollard cut back by someone for its poles so long ago that the bole has gone on thickening for centuries under a crown
// of great limbs: four and a half metres through, eight metres to the bowl where the limbs spring, its foot flared into
// buttresses and its bark ridged and green with moss on the north. It has made its own clearing: nothing else grows
// under it but fern. Long ago one of its limbs came down and lies leaning against the bole, its broken end on the stub it
// tore from, three metres up; above the stub, bracket fungi as broad as tables stand out of the bark in a stair round the
// trunk, and from the last of them a jump reaches the bowl, where someone left a chest among the limbs. Glide off from
// there, over the wood. On the ground, its fallen deadwood and a ring of toadstools. Everything is built ON the land as
// it is: no height of the vale changes, and its paint only keeps other trees out (`oakPaint`). Every size, colour and
// place is a first guess. Nothing guards it yet: that is the systems builder's (backlog 1.14).
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng, smooth, lerp, fbm } from '../core/util.js';
import { crownGeo } from '../render/flora.js';
import { G } from '../game/ctx.js';

const TAU = Math.PI * 2;
/* `x`, `z`: the bole's middle; its ground `g` is the land's lowest there, so the flare is never in the air. The bole's
   radius over its foot is `rad(h)`: `top` at the bowl, `flare` more at the ground. A point round it is at angle `a`
   (radians, from + x toward + z, as the swallow hole's) and radius `r`. The way up: the fallen limb, from its foot on the
   ground `ramp.r` out at `ramp.a` to the stub at `stub.h`; then the brackets, each at its angle and height; then the bowl
   at `bowl` over the ground. The great limbs spring from the bowl's rim at their angles, leaving the way in from the last
   bracket open. `from`: where the jump-in at its foot stands */
export const OAK = {
  id: 'oldoak', reach: 2,
  x: -676, z: 864, top: 2.2, flare: 1.15, butt: 7,
  ramp: { a: 0.42, r: 10.2 }, stub: { a: 0.2, h: 2.9 },
  brackets: [{ a: -0.62, h: 4.2 }, { a: -1.5, h: 5.5 }, { a: -2.38, h: 6.8 }],
  bowl: 8.05,
  limbs: [{ a: -1.25, up: 0.62, L: 9.5 }, { a: -0.15, up: 0.5, L: 10.5 }, { a: 0.95, up: 0.7, L: 9 }, { a: 1.85, up: 0.55, L: 10 }, { a: 2.75, up: 0.66, L: 9.5 }],
  chest: { a: 0.35, r: 0.85 },
  ring: { a: 2.6, r: 12.5 },
  from: { a: 0.75, r: 15.5 },
};
const P0 = OAK;
export const oakAt = (a, r, P = P0) => [P.x + Math.cos(a) * r, P.z + Math.sin(a) * r];
/* the bole's radius `h` over the ground, and its skin at angle `a`: drawn out into buttresses at the foot */
export const oakRad = (h, P = P0) => P.top + P.flare * Math.exp(-Math.max(h, 0) / 1.3) - 0.22 * Math.sin(Math.PI * Math.min(1, Math.max(h, 0) / P.bowl)) + 0.3 * smooth(P.bowl - 2.6, P.bowl, h);   /* waisted between the flare and the swollen head a pollard grows where it was cut */
const skin = (h, a, P = P0) => oakRad(h, P) * (1 + 0.32 * Math.exp(-Math.max(h, 0) / 0.9) * Math.cos(a * P.butt / 2 + 0.4) ** 2 + 0.07 * Math.sin(3 * a + h * 0.55 + 1) + 0.045 * Math.sin(5 * a - h * 0.8) + 0.025 * Math.sin(11 * a - h * 1.7) + 0.1 * smooth(P.bowl - 2.2, P.bowl, h) * Math.cos(a * 5 + 0.7) ** 2);   /* lobed and wandering up its length, knobbed at the head
/* the ground under it: the lowest of the land round the foot, so no side of the flare stands in the air */
export const oakGround = (P = P0) => { let g = Land.heightAt(P.x, P.z); for (let i = 0; i < 12; i++) { const [x, z] = oakAt(i / 12 * TAU, P.top + P.flare + 0.4, P); g = Math.min(g, Land.heightAt(x, z)); } return g; };

/* What it does to the vale's paint (world/land.js, `valePaint`, which hands in its brushes): no other tree or strewn rock
   under its crown, and a deer's trail worn past it */
export function oakPaint(g, { stroke, disc }, P = P0) {
  disc(P.x, P.z, 19, '#300000', 4);
  const trail = [[-640, 820], [-660, 846], [-668, 878], [-690, 905], [-705, 930]].map(([x, z]) => ({ x, z }));
  stroke(trail, 1.2, '#380000', 1.2);
}

const BARK = [0x6a5b48, 0x726250, 0x645644, 0x6e5e4b], DEEP = 0x2e261e, MOSS = [0x4c5c28, 0x56652c, 0x445322], LICHEN = 0x737a5a;
const CONK = [0xa87a48, 0x9c6e3e, 0xb3874f], CONKTOP = [0x7a5634, 0x6c4b2d], CONKRIM = 0xd8c49a, DEAD = [0x6a5f50, 0x5f5547, 0x746856];
const CAP = [0xa8321e, 0xb43c22], STEM = 0xd9d0b8, FERN = [0x4d6b2e, 0x587532, 0x46622a, 0x5f7a36];

export function buildOak(scene, P = P0) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('oldoak'), M = new Mesher(3560);
  const g = oakGround(P), A = (a, r) => oakAt(a, r, P), V = (x, y, z) => new THREE.Vector3(x, y, z);
  M.m.identity();
  /* a quad seen from outside a body whose middle line is through `c`: the corners are turned if the face looks in */
  const _n = new THREE.Vector3(), _u = new THREE.Vector3(), _w = new THREE.Vector3();
  const face = (a, b, c, d, mid, k = [1, 1, 1, 1]) => {
    _u.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _w.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]); _n.crossVectors(_u, _w);
    const out = (a[0] + c[0]) / 2 - mid[0], up = (a[1] + c[1]) / 2 - mid[1], oz = (a[2] + c[2]) / 2 - mid[2];
    if (_n.x * out + _n.y * up + _n.z * oz >= 0) M.quad(a, b, c, d, ...k); else M.quad(b, a, d, c, k[1], k[0], k[3], k[2]);
  };
  /* a tube through points [x, y, z, r], `seg` round, its rings each square to the line where it is */
  const tube = (pts, seg = 8, col = BARK, jit = 0.1, cap = true) => {
    const rings = [], d = new THREE.Vector3(), ref = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
    pts.forEach((p, i) => {
      const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)]; d.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize();
      ref.set(0, 1, 0); if (Math.abs(d.y) > 0.9) ref.set(1, 0, 0); u.crossVectors(d, ref).normalize(); v.crossVectors(u, d).normalize();
      const ring = []; for (let j = 0; j <= seg; j++) { const t = (j % seg) / seg * TAU, c = Math.cos(t) * p[3], s = Math.sin(t) * p[3]; ring.push([p[0] + u.x * c + v.x * s, p[1] + u.y * c + v.y * s, p[2] + u.z * c + v.z * s]); }
      rings.push(ring);
    });
    for (let i = 0; i + 1 < rings.length; i++) {
      M.ink(Array.isArray(col) ? R.pick(col) : col, SURF.wood, jit);
      const mid = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2, (pts[i][2] + pts[i + 1][2]) / 2];
      for (let j = 0; j < seg; j++) face(rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j], mid, [0.9, 0.9, 1, 1]);
    }
    if (cap) { const L = rings[rings.length - 1], e = pts[pts.length - 1]; M.ink(DEAD[0], SURF.wood, 0.1); for (let j = 0; j < seg; j++) { const q = [L[j], L[j + 1], [e[0], e[1], e[2]]]; _u.set(q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]); _w.set(q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]); _n.crossVectors(_u, _w); const p0 = pts[pts.length - 2]; if (_n.x * (e[0] - p0[0]) + _n.y * (e[1] - p0[1]) + _n.z * (e[2] - p0[2]) >= 0) M.tri(...q); else M.tri(q[1], q[0], q[2]); } }
  };

  /* ---- the bole: rings lofted up from under the ground to the bowl, its skin furrowed, the buttresses at its foot. Dark
     low down and in the furrows, moss up the north side and in the buttresses' angles, grey lichen higher */
  const HS = [-1.2, 0, 0.35, 0.8, 1.4, 2.2, 3.0, 3.8, 4.6, 5.4, 6.2, 7.0, P.bowl - 0.5, P.bowl - 0.15, P.bowl];
  const NA = 44, ring = (h) => { const out = []; for (let j = 0; j <= NA; j++) { const a = (j % NA) / NA * TAU, r = skin(h, a, P) * (h >= P.bowl ? 0.9 : 1); const [x, z] = A(a, r); out.push([x, g + h, z]); } return out; };
  const rings = HS.map(ring), C3 = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  const cBark = BARK.map(C3), cMoss = MOSS.map(C3), cLich = C3(LICHEN);
  /* a corner's colour: bark, mossed up the north side, low down and in the buttresses' angles, lichened grey higher up,
     each blended across the faces so no face is a patch of its own; and darker low down and in every other furrow */
  const tint = (j, h) => {
    const a = (j % NA) / NA * TAU, north = Math.max(0, -Math.sin(a - 0.3)), n = fbm(Math.cos(a) * 1.6 + h * 0.35, Math.sin(a) * 1.6 - h * 0.28, 3, 31) * 0.5 + 0.5;
    const moss = sat01((north * smooth(6.5, 0.4, h) * (0.5 + 0.9 * n) + 0.55 * smooth(1.6, 0, h) * smooth(0.35, 0.05, Math.cos(a * P.butt / 2 + 0.4) ** 2) - 0.25) * 1.6);
    const lich = sat01((n - 0.55) * 3) * smooth(3, 5.5, h) * (1 - moss), b = cBark[j % cBark.length];
    const k = (0.7 + 0.3 * smooth(-0.6, 2.2, h)) * (j % 2 ? 0.84 : 1.04) * (0.9 + 0.2 * n);
    return [0, 1, 2].map((i) => (b[i] * (1 - moss - lich) + cMoss[0][i] * moss + cLich[i] * lich) * k);
  };
  for (let i = 0; i + 1 < HS.length; i++) for (let j = 0; j < NA; j++) {
    const a = rings[i][j], b = rings[i][j + 1], c = rings[i + 1][j + 1], d = rings[i + 1][j], ta = tint(j, HS[i]), tb = tint(j + 1, HS[i]), tc = tint(j + 1, HS[i + 1]), td = tint(j, HS[i + 1]);
    M.ink(0xffffff, SURF.wood, 0.06);
    /* outward is away from the axis, so the corners go the other way round from the rings' order */
    M.quadRGB(b, a, d, c, tb, ta, td, tc);
  }
  /* the bowl: the bole's top, where the poles were cut, gone to a dished floor of old wood and leaf mould between the limbs */
  const by = g + P.bowl;
  { const top = rings[rings.length - 1]; M.ink(0x4a3d2c, SURF.wood, 0.1); for (let j = 0; j < NA; j++) { const a = top[j], b = top[j + 1], c = [P.x, by - 0.08, P.z]; M.tri(b, a, c, 0.85, 0.85, 0.7); }
    M.ink(0x3f3a22, SURF.plain, 0.1); for (let k = 0; k < 14; k++) { const [x, z] = A(R.range(0, TAU), R.range(0, 1.4)); M.at(x, by - 0.06, z, R.range(0, 6)).box(0, 0, 0, R.range(0.2, 0.4), 0.03, R.range(0.15, 0.3), 0, 1); } M.m.identity(); }
  /* the cleft at its foot, where the heart rotted out: a dark split up the south-east side (it shows the hollow; it is not
     a way in) */
  { const a = 1.05, w = 0.16, mk = (aa, h) => { const r = skin(h, aa, P) + 0.04; const [x, z] = A(aa, r); return [x, g + h, z]; };
    M.ink(DEEP, SURF.plain, 0.05); for (const [h0, h1, k0, k1] of [[0, 0.8, 1, 0.9], [0.8, 1.7, 0.9, 0.6], [1.7, 2.5, 0.6, 0]]) {
      const pts = [mk(a - w * k0 * 2.2, h0), mk(a + w * k0 * 2.2, h0), mk(a + w * k1 * 2.2 + 0.001, h1), mk(a - w * k1 * 2.2 - 0.001, h1)];
      face(pts[0], pts[1], pts[2], pts[3], [P.x, g + h0, P.z], [0.6, 0.6, 0.6, 0.6]);
    } }
  /* burrs: knobbed swellings on the bole, as old oaks grow; and the root runs out from each buttress into the ground */
  for (let k = 0; k < 9; k++) { const a = R.range(0, TAU), h = R.range(1.2, 7.2), r = skin(h, a, P); const [x, z] = A(a, r - 0.15); M.ink(R.pick(BARK), SURF.wood, 0.12).at(x, g + h, z, -a).box(0, 0, 0, R.range(0.25, 0.4), R.range(0.25, 0.45), R.range(0.25, 0.4), 0, 0.8); }
  M.m.identity();
  for (let b = 0; b < P.butt; b++) {
    const a = (b * 2 * Math.PI - 0.8) / P.butt + R.range(-0.08, 0.08), r0 = skin(0.2, a, P) - 0.2, L = R.range(3, 5), pts = [];
    for (let k = 0; k <= 4; k++) { const t = k / 4, [x, z] = A(a + 0.12 * Math.sin(t * 3 + b), r0 + L * t); pts.push([x, H(x, z) + lerp(0.25, -0.05, t), z, lerp(0.42, 0.1, t)]); }
    tube(pts, 6, BARK, 0.12, false);
  }

  /* ---- the bole is solid as it stands: its flare low, its trunk to just under the bowl's floor; the bowl is stood in */
  Z.circle(P.x, P.z, oakRad(0.6, P) * 1.05, g - 1, g + 1.2);
  Z.circle(P.x, P.z, oakRad(2.2, P), g - 1, g + 2.6);
  Z.circle(P.x, P.z, oakRad(4.4, P) * 1.01, g - 1, by - 0.15);
  { const rb = oakRad(P.bowl, P) * 0.94 - 0.1; Z.floor(P.x, P.z, rb, rb, 0, (lx, lz) => by - 0.1 * (1 - Math.hypot(lx, lz) / rb)).in = (lx, lz) => Math.hypot(lx, lz) < rb; }

  /* ---- the fallen limb: torn from the stub three metres up, its foot in the ferns, its broken end over the stub. A great
     log with its bark half gone, a branch or two snapped short; stood on along its top, held from the sides where it is
     low */
  const [sx, sz] = A(P.stub.a, oakRad(P.stub.h, P) + 0.55), stubY = g + P.stub.h;
  const [fx, fz] = A(P.ramp.a, P.ramp.r), fy = H(fx, fz);
  { const L = Math.hypot(sx - fx, sz - fz), ux = (sx - fx) / L, uz = (sz - fz) / L, pts = [], top = (t) => lerp(fy + 0.32, stubY, t), rr = (t) => lerp(0.62, 0.48, t);
    for (let k = 0; k <= 8; k++) { const t = k / 8; pts.push([lerp(fx, sx, t) - ux * 0.3, top(t) - rr(t), lerp(fz, sz, t) - uz * 0.3, rr(t)]); }
    pts[0][0] -= ux * 0.6; pts[0][2] -= uz * 0.6; pts[0][1] -= 0.25;
    tube(pts, 10, DEAD, 0.1, true);
    for (const [t, sd, up, l] of [[0.35, 1, 0.5, 1.4], [0.62, -1, 0.9, 1.0]]) { const [x, y, z] = pts[Math.round(t * 8)], nx = -uz * sd, nz = ux * sd; tube([[x, y, z, 0.17], [x + nx * l * 0.7, y + up * l, z + nz * l * 0.7, 0.1]], 6, DEAD, 0.1, true); }
    /* the stub it tore from: a broken shoulder of wood on the bole, splintered, its top the first step */
    { const [cx, cz] = A(P.stub.a, oakRad(P.stub.h, P) - 0.2), [ox, oz] = A(P.stub.a, oakRad(P.stub.h, P) + 0.75);
      tube([[cx, stubY - 0.55, cz, 0.62], [ox, stubY - 0.45, oz, 0.55]], 10, BARK, 0.1, false);
      M.ink(0xb5a27e, SURF.wood, 0.1); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, [x, z] = [ox + Math.cos(a) * 0.35, oz + Math.sin(a) * 0.35]; M.at(x, stubY - 0.1, z, a).box(0, 0, 0, 0.06, R.range(0.12, 0.3), 0.04, 0, 0.9); } M.m.identity(); }
    const yaw = Math.atan2(-uz, ux), mx = (fx + sx) / 2, mz = (fz + sz) / 2;
    Z.floor(mx, mz, L / 2 + 0.35, 0.55, yaw, (lx) => top(sat01((lx + L / 2) / L)) + 0.02);
    for (let k = 0; k < 4; k++) { const t0 = k / 8, t1 = (k + 1) / 8, x = lerp(fx, sx, (t0 + t1) / 2), z = lerp(fz, sz, (t0 + t1) / 2); Z.box(x, z, L / 16 + 0.05, 0.5, yaw, H(x, z) - 1, Math.min(top(t0), top(t1)) - 0.4); }
    Z.floor(sx, sz, 0.55, 0.62, Math.atan2(-(sz - P.z), sx - P.x), stubY + 0.02);
  }

  /* ---- the brackets: shelf fungi as broad as a table standing out of the bark in a stair round the bole, each a fan of
     tiers, ochre under and brown on top with a pale rim; each stood on to the bark */
  const shelves = [];
  for (const b of P.brackets) {
    const by0 = g + b.h, rr = oakRad(b.h, P), [cx, cz] = A(b.a, rr + 0.55), yaw = Math.atan2(-(cz - P.z), cx - P.x);   /* its + x out from the bark */
    const tan = [-Math.sin(b.a), Math.cos(b.a)], out = [Math.cos(b.a), Math.sin(b.a)];
    for (let k = 0; k < 3; k++) {
      const y = by0 - k * 0.24, w = 1.05 - k * 0.18, d = 1.3 - k * 0.3, NS = 9, c0 = [P.x + out[0] * (rr - 0.25), P.z + out[1] * (rr - 0.25)];
      const rim = []; for (let s = 0; s <= NS; s++) { const t = (s / NS - 0.5) * Math.PI, ex = Math.cos(t) * d, ey = Math.sin(t) * w; rim.push([c0[0] + out[0] * (ex + 0.25) + tan[0] * ey * 1.1, y - 0.05 * Math.cos(t), c0[1] + out[1] * (ex + 0.25) + tan[1] * ey * 1.1]); }
      const mid = [c0[0], y, c0[1]];
      for (let s = 0; s < NS; s++) {
        const a = rim[s], c = rim[s + 1], lo = (q) => [q[0] - out[0] * 0.04, q[1] - 0.16, q[2] - out[1] * 0.04];
        M.ink(R.pick(CONKTOP), SURF.wood, 0.1).tri(c, a, [mid[0], y + 0.06, mid[2]], 1, 1, 0.9);   /* its top, rising a little to the bark */
        M.ink(R.pick(CONK), SURF.wood, 0.08).tri(lo(a), lo(c), [mid[0], y - 0.22, mid[2]], 0.9, 0.9, 0.7);   /* its underside */
        M.ink(CONKRIM, SURF.wood, 0.06); face(a, c, lo(c), lo(a), [mid[0], y - 0.08, mid[2]], [1, 1, 0.85, 0.85]);   /* the pale growing rim */
      }
    }
    Z.floor(cx, cz, 0.78, 0.95, yaw, by0 + 0.04).in = (lx, lz) => (lx + 0.78) ** 2 / 2.4 + lz * lz / 0.95 < 1;
    shelves.push({ x: cx, z: cz, y: by0 });
  }
  M.m.identity();

  /* ---- the great limbs, springing from the bowl's rim: up and out, bending over, each forking twice. Solid at their foot
     in the bowl, so one in it is not walked through them */
  const tips = [];
  for (const L of P.limbs) {
    const r0 = oakRad(P.bowl, P) * 0.72, [x0, z0] = A(L.a, r0), dx = Math.cos(L.a), dz = Math.sin(L.a), pts = [];
    for (let k = 0; k <= 6; k++) { const t = k / 6, out = r0 + L.L * t, up = L.L * L.up * Math.sin(t * Math.PI * 0.62) * 1.25 - 0.4, w = Math.sin(t * 4 + L.a) * 0.4; pts.push([P.x + dx * out - dz * w, by - 0.7 + up, P.z + dz * out + dx * w, lerp(0.95, 0.3, t ** 0.8)]); }
    tube(pts, 9, BARK, 0.12, false);
    for (const [k, turn, l, rise] of [[3, 0.7, 4.5, 0.55], [4, -0.6, 4, 0.45], [6, 0.3, 3.2, 0.3], [6, -0.45, 3, 0.4]]) {
      const [px, py, pz, pr] = pts[k], aa = L.a + turn, bx = px + Math.cos(aa) * l, bz = pz + Math.sin(aa) * l, mid = [(px + bx) / 2, py + l * rise * 0.7, (pz + bz) / 2, pr * 0.6];
      tube([[px, py, pz, pr * 0.8], mid, [bx, py + l * rise, bz, pr * 0.3]], 6, BARK, 0.12, true);
      tips.push([bx, py + l * rise, bz]);
    }
    tips.push(pts[6].slice(0, 3));
    /* solid along its length past the bowl's rim, so a glider meets it as it is drawn (its sub-branches are thin, and not) */
    for (let k = 1; k < 6; k++) { const a = pts[k], b = pts[k + 1], rr = (a[3] + b[3]) / 2 * 0.85; Z.box((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, Math.hypot(b[0] - a[0], b[2] - a[2]) / 2, rr, Math.atan2(-(b[2] - a[2]), b[0] - a[0]), Math.min(a[1], b[1]) - rr, Math.max(a[1], b[1]) + rr * 0.6); }
    Z.circle(x0 + dx * 0.25, z0 + dz * 0.25, 0.62, by - 1, by + 2.4);
  }

  /* ---- the chest, in the bowl against the limbs on the east side, its front to the way in from the last bracket */
  const [chx, chz] = A(P.chest.a, P.chest.r), last = P.brackets[P.brackets.length - 1], [lx0, lz0] = A(last.a, oakRad(last.h, P));
  const chest = { id: P.id, x: chx, z: chz, yaw: Math.atan2(-(lx0 - chx), -(lz0 - chz)), reach: P.reach };

  /* ---- deadwood the oak has dropped, mossed and going back to the ground; and fern under it all */
  for (const [a, r, turn, hl, rad] of [[2.0, 7.5, 0.9, 2.4, 0.28], [-2.2, 9.0, -0.4, 3.1, 0.34], [-0.4, 11.5, 1.6, 1.8, 0.22], [3.3, 6.5, -1.1, 1.6, 0.2]]) {
    const [x, z] = A(a, r), yaw = a + turn, gg = Math.min(H(x + Math.cos(yaw) * hl, z - Math.sin(yaw) * hl), H(x - Math.cos(yaw) * hl, z + Math.sin(yaw) * hl), H(x, z));
    M.ink(R.pick(DEAD), SURF.wood, 0.1).at(x, gg + rad * 0.6, z, yaw).log(0, 0, 0, rad, hl, 8);
    M.ink(R.pick(MOSS), SURF.plain, 0.1).box(0, rad * 0.75, 0, hl * 0.7, 0.04, rad * 0.55, 0, 1);
    M.ink(R.pick(CONK), SURF.wood, 0.1).box(hl * 0.3, 0.05, rad * 0.95, 0.14, 0.04, 0.12, 0, 0.9);
    Z.box(x, z, hl, rad, yaw, gg - 1, gg + rad * 1.5); Z.floor(x, z, hl, rad * 0.6, yaw, gg + rad * 1.5);
    M.m.identity();
  }
  for (let i = 0; i < 70; i++) {
    const a = R.range(0, TAU), r = R.range(oakRad(0, P) + 0.6, 16), [x, z] = A(a, r), y = H(x, z), s = R.range(0.35, 0.7), yaw = R.range(0, TAU);
    if (Math.hypot(x - fx, z - fz) < 1.5) continue;
    M.ink(R.pick(FERN), SURF.plain, 0.15);
    for (let f = 0; f < 5; f++) { const t = yaw + f / 5 * TAU, cx = Math.cos(t), cz = Math.sin(t), tip = [x + cx * s * 1.2, y + s * 0.55, z + cz * s * 1.2], sx2 = -cz * s * 0.22, sz2 = cx * s * 0.22;
      M.quad([x - sx2 * 0.3, y, z - sz2 * 0.3], [x + sx2 * 0.3, y, z + sz2 * 0.3], [tip[0] + sx2, tip[1] - 0.08, tip[2] + sz2], [tip[0] - sx2, tip[1] - 0.08, tip[2] - sz2], 0.7, 0.7, 1, 1, 0, 0, 0.3, 0.3);
      M.quad([x + sx2 * 0.3, y, z + sz2 * 0.3], [x - sx2 * 0.3, y, z - sz2 * 0.3], [tip[0] - sx2, tip[1] - 0.08, tip[2] - sz2], [tip[0] + sx2, tip[1] - 0.08, tip[2] + sz2], 0.6, 0.6, 0.85, 0.85, 0, 0, 0.3, 0.3); }
  }
  /* the toadstools, a ring of them in the leaf litter west of the bole */
  { const [rx, rz] = A(P.ring.a, P.ring.r);
    for (let i = 0; i < 17; i++) { const a = i / 17 * TAU + R.range(-0.1, 0.1), [x, z] = [rx + Math.cos(a) * 1.9, rz + Math.sin(a) * 1.9], y = H(x, z), h = R.range(0.1, 0.2), c = R.range(0.07, 0.12);
      M.ink(STEM, SURF.plain, 0.08).at(x, y - 0.02, z, 0).drum(0, 0, 0, 0.02, 0.018, h, 5, false, 0.9);
      M.ink(R.pick(CAP), SURF.plain, 0.1).drum(0, h - 0.02, 0, c, 0.01, c * 0.7, 7, false, 0.8); }
    M.m.identity(); }

  const mesh = M.mesh('oldoak'); scene.add(mesh);
  /* the crown: the wood's broad leaf on puffs of its own (as the swallow hole's ash is made), over the limbs' ends and
     high enough that one in the bowl is under it, not in it */
  const mat = G.flora && G.flora.made.leafMats.broad;
  if (mat) {
    const puffs = [{ c: V(0, P.bowl + 10.5, 0), r: V(7.5, 3.6, 7.5) }, { c: V(0, P.bowl + 13.5, 0), r: V(5, 2.6, 5) }];
    for (const [x, y, z] of tips) puffs.push({ c: V(x - P.x, Math.max(y - g + 1.2, P.bowl + 5.8), z - P.z), r: V(R.range(3.2, 4.2), R.range(2, 2.6), R.range(3.2, 4.2)) });
    const m = new THREE.Mesh(crownGeo(puffs, rng('oldoak:crown'), [[0.075, 0.14, 0.04], [0.065, 0.125, 0.036], [0.085, 0.15, 0.045], [0.06, 0.115, 0.035]], 0.5), mat);
    m.name = 'oldoak:crown'; m.position.set(P.x, g, P.z); m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m);
  }
  return { mesh, chest, shelves, bowl: by, ground: g };
}
const sat01 = (t) => Math.max(0, Math.min(1, t));
