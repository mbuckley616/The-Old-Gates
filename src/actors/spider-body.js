/* global THREE */
// The giant spider's body, and how it is moved (Session 3449). Michael, 23 Dec 2026: "Giant spiders that create spider
// webs should be creatures in the deepwood forest ... Spiders should be fast and deal high damage, but very weak to
// swords/arrows." What it does is actors/spider.js; this file is what it looks like doing it.
/* A hunting spider the size of a horse: the body two and a half metres from jaws to spinnerets, a metre off the ground,
   and the feet five metres apart. Two parts, as a spider has: the low plated fore-body that carries the eyes, the jaws
   and all eight legs, and the heavy hind-body behind a narrow waist. One skinned mesh along -z, about 4,800 triangles.
   Each leg is two stiff lengths, as a spider's reads from any distance: up from the hip to a knee that stands higher
   than its back, and down from the knee to the ground, with a bend baked into the lower one. Nothing of a leg is
   keyed. Every foot is a point in the world: it stays where it was put down until the body has left it behind, and
   then it is lifted and put down again ahead, four at a time (a spider walks on alternate fours), so the feet never
   slide and the gait quickens by itself with the pace. The same rule walks it up a trunk and head-down again: the
   feet are put on whatever `surface` says is there. In the air, on its line, rearing and dead, a foot is a place
   about the body instead (`POSES`). Every number is a first guess. */
import { G } from '../game/ctx.js';
import { Builder, makeSkeleton, bodyMaterial } from './rig.js';
import { keptAhead, keptShape } from './builder.js';
import { clamp, damp, lerp, sat, TAU, rng } from '../core/util.js';

const V3 = THREE.Vector3, Q = THREE.Quaternion;
const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _q = new Q(), _q2 = new Q(), _m = new THREE.Matrix4(), _inv = new THREE.Matrix4();
const YAX = new V3(0, 1, 0);

/* the legs, front to back: where the hip is on the fore-body (x to the left side's; mirrored), which way it reaches at
   rest (degrees forward of straight out), the two lengths, and how far out the foot stands at rest */
const LEGS = [
  { z: -0.62, x: 0.36, a: 56, lf: 1.5, lt: 1.95, r: 2.0 },
  { z: -0.3, x: 0.43, a: 20, lf: 1.35, lt: 1.7, r: 1.95 },
  { z: 0.02, x: 0.43, a: -20, lf: 1.3, lt: 1.65, r: 1.9 },
  { z: 0.3, x: 0.36, a: -54, lf: 1.55, lt: 2.05, r: 2.15 },
];
export const SIZE = { hip: 0.98, back: 1.5, long: 2.6, span: 5.2 };
const HIP_Y = SIZE.hip;
const BAND = 0x8f8062, RED = 0x5a1a10;
const DARK = 0x16110d, HIDE = 0x241b14, HAIR = 0x3b2a1b, RUST = 0x55351d, JOINT = 0x6a553a, PALE = 0x7d6a4c, FANG = 0x1a0605, FANG2 = 0x4c100a, BELLY = 0x120e0b, EYE = 0x050505;

/* the plane a leg lies in at rest, and its two lengths solved to its rest foot: all in the model's own space */
function restLeg(L, side) {
  const a = L.a * Math.PI / 180, o = [side * Math.cos(a), 0, -Math.sin(a)], H = [side * L.x, HIP_Y, L.z];
  const s = solve(L.lf, L.lt, L.r, -HIP_Y);
  const K = [H[0] + o[0] * s.kx, H[1] + s.ky, H[2] + o[2] * s.kx], F = [H[0] + o[0] * L.r, 0, H[2] + o[2] * L.r];
  return { o, n: [-o[2], 0, o[0]], H, K, F, e0: s.e, t0: s.t };
}
/* two lengths from the hip (the origin) to a foot `r` out and `y` up, the knee on the upper side: the upper length's
   angle over the level, the lower one's, and where the knee is */
const _s = { e: 0, t: 0, kx: 0, ky: 0 };
function solve(lf, lt, r, y, out = _s) {
  const d = clamp(Math.hypot(r, y), Math.abs(lf - lt) + 0.02, lf + lt - 0.02), base = Math.atan2(y, r);
  const A = Math.acos(clamp((lf * lf + d * d - lt * lt) / (2 * lf * d), -1, 1));
  out.e = base + A; out.kx = lf * Math.cos(out.e); out.ky = lf * Math.sin(out.e);
  const fx = d * Math.cos(base), fy = d * Math.sin(base);
  out.t = Math.atan2(fy - out.ky, fx - out.kx);
  return out;
}
const legName = (side, i) => (side > 0 ? 'L' : 'R') + i;
const BONES = (() => {
  const B = [['body', null, 0, 1.02, 0], ['thorax', 'body', 0, 1.02, -0.2], ['abdomen', 'body', 0, 1.08, 0.42], ['tail', 'abdomen', 0, 1.0, 1.9],
    ['chelL', 'thorax', 0.17, 0.98, -1.0], ['chelR', 'thorax', -0.17, 0.98, -1.0], ['fangL', 'chelL', 0.17, 0.62, -1.14], ['fangR', 'chelR', -0.17, 0.62, -1.14],
    ['palpL', 'thorax', 0.33, 0.92, -0.9], ['palpR', 'thorax', -0.33, 0.92, -0.9]];
  for (const side of [1, -1]) LEGS.forEach((L, i) => { const R = restLeg(L, side), n = legName(side, i); B.push([n + 'f', 'thorax', ...R.H], [n + 't', n + 'f', ...R.K]); });
  return B;
})();

const add = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/* a round length from a to b: radii along it, its rings square to it */
function limb(B, a, b, rs, w, cols, seg = 6, side = [0, 1, 0]) {
  const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); let u = norm(cross(d, side)); if (!isFinite(u[0]) || Math.hypot(...cross(d, side)) < 1e-4) u = [1, 0, 0]; const v = cross(d, u);
  B.tube(rs.map((r, i) => ({ p: mix(a, b, i / (rs.length - 1)), ru: r, rv: r, w, c: Array.isArray(cols) ? cols[Math.min(cols.length - 1, i)] : cols })), { u, v, seg });
}
/* a bristle: a thin cone standing off a point */
function hair(B, p, d, len, r, w, c) { const e = add(p, d, len), s = norm(cross(d, [0.3, 0.9, 0.2])), t = cross(d, s); B.tube([{ p, ru: r, rv: r, w, c }, { p: e, ru: 0.002, rv: 0.002, w, c }], { u: s, v: t, seg: 3, cap: false }); }

function spiderShape(look) {
  const B = new Builder(BONES), r = look.seed ? rng(look.seed) : Math.random, hide = look.hide || HIDE, hairC = look.hair || HAIR, mark = look.mark || RUST;
  const U = [1, 0, 0], V = [0, 1, 0], TH = ['thorax', 1], AB = ['abdomen', 1];
  /* the fore-body: a low shield, widest behind the eyes, rising to a hump where the leg muscles root, and the face
     falling away under the eye row */
  B.tube([
    { p: [0, 0.9, -1.02], ru: 0.16, rv: 0.12, w: TH, c: DARK },
    { p: [0, 0.99, -0.94], ru: 0.3, rv: 0.2, w: TH, c: hide },
    { p: [0, 1.06, -0.76], ru: 0.4, rv: 0.25, w: TH, c: hide },
    { p: [0, 1.1, -0.5], ru: 0.5, rv: 0.29, rvF: 0.2, w: TH, c: hairC },
    { p: [0, 1.1, -0.18], ru: 0.55, rv: 0.3, rvF: 0.2, w: TH, c: hide },
    { p: [0, 1.07, 0.12], ru: 0.5, rv: 0.27, rvF: 0.2, w: TH, c: hairC },
    { p: [0, 1.04, 0.34], ru: 0.33, rv: 0.2, w: TH, c: hide },
    { p: [0, 1.04, 0.46], ru: 0.14, rv: 0.12, w: ['thorax', 0.5, 'abdomen', 0.5], c: DARK },
  ], { u: U, v: V, seg: 12 });
  /* a darker groove down the shield, and the breast between the hips */
  B.box([0, 1.385, -0.2], [0.035, 0.012, 0.3], DARK, TH);
  B.ellipsoid([0, 0.9, -0.16], [0.3, 0.07, 0.46], BELLY, TH, { ws: 8, hs: 4 });
  /* the hind-body: heavy, higher than the back, widest two thirds along and drawn to the spinnerets; a dull mark down it */
  const ab = [[0.46, 1.06, 0.16, 0.14], [0.6, 1.16, 0.4, 0.36], [0.9, 1.25, 0.6, 0.52], [1.3, 1.3, 0.72, 0.62], [1.7, 1.27, 0.74, 0.62], [2.05, 1.18, 0.63, 0.54], [2.32, 1.06, 0.44, 0.38], [2.5, 0.96, 0.22, 0.2], [2.58, 0.9, 0.08, 0.08]];
  B.tube(ab.map(([z, y, ru, rv], i) => ({ p: [0, y, z], ru, rv, w: i > 6 ? ['abdomen', 0.4, 'tail', 0.6] : AB, c: i === 2 ? BAND : i % 2 ? hide : hairC, capC: DARK })), { u: U, v: V, seg: 14 });
  /* the mark: a row of dull rust patches along the top, narrowing to the spinnerets, and a paler fleck each side of
     each: what a hunting spider carries, seen plainly from behind and above */
  const topAt = (z) => { let k = 0; while (k < ab.length - 2 && ab[k + 1][0] < z) k++; const A = ab[k], C = ab[k + 1], f = sat((z - A[0]) / (C[0] - A[0])); return [lerp(A[1], C[1], f), lerp(A[2], C[2], f), lerp(A[3], C[3], f)]; };
  for (let i = 0; i < 6; i++) {
    const z = 0.8 + i * 0.29, [y, ru, rv] = topAt(z), w = 0.21 - i * 0.022; if (i > 0 && i < 4) continue;   /* the band and the red patch have the middle */
    B.ellipsoid([0, y + rv - 0.05, z], [w, 0.07, 0.11], mark, AB, { ws: 6, hs: 4 });
    for (const sx of [1, -1]) B.ellipsoid([sx * ru * 0.52, y + rv * 0.84 - 0.03, z + 0.12], [0.07, 0.05, 0.06], PALE, AB, { ws: 5, hs: 3 });
  }
  /* spinnerets */
  for (const sx of [1, -1]) limb(B, [0.07 * sx, 0.92, 2.5], [0.1 * sx, 0.8, 2.66], [0.05, 0.035, 0.012], ['tail', 1], DARK, 5);
  /* hair standing off the hind-body and the shield's edge: what gives it an outline that is not smooth */
  /* (the parent's note on the first picture, 23 Dec 2026: few, long and straight, it read as a sea urchin from behind.
     Now a pelt: short hairs, close, lying back along the body, and a few longer guard hairs over them) */
  const onAb = (t, th) => { const k = Math.min(ab.length - 2, Math.floor(t * (ab.length - 1))), f = t * (ab.length - 1) - k, A = ab[k], C = ab[k + 1]; return [lerp(A[0], C[0], f), lerp(A[1], C[1], f), lerp(A[2], C[2], f), lerp(A[3], C[3], f), Math.sin(th), Math.cos(th)]; };
  for (let i = 0; i < 560; i++) {
    const [z, y, ru, rv, nx, ny] = onAb(0.05 + r() * 0.92, (r() - 0.5) * 5.2);
    hair(B, [nx * ru * 0.96, y + ny * rv * 0.96, z], norm([nx * 0.55, ny * 0.55, 1.15]), 0.05 + r() * 0.07, 0.02, AB, Math.abs(z - 0.9) < 0.14 ? BAND : r() < 0.2 ? PALE : r() < 0.45 ? RUST : hairC);   /* (the band's hairs are the band's colour) */
  }
  for (let i = 0; i < 46; i++) {
    const [z, y, ru, rv, nx, ny] = onAb(0.1 + r() * 0.8, (r() - 0.5) * 3.6);
    hair(B, [nx * ru * 0.95, y + ny * rv * 0.95, z], norm([nx * 0.5, ny * 0.5, 1.3]), 0.2 + r() * 0.14, 0.016, AB, r() < 0.5 ? PALE : hairC);
  }
  /* a pale band across the hind-body a third of the way along (a ring of the hide itself, and its hairs), and a dull red patch over its widest part: a shape to it from far off */
  { const [z, y, , rv] = onAb(0.52, 0); B.ellipsoid([0, y + rv - 0.07, z + 0.05], [0.3, 0.09, 0.36], RED, AB, { ws: 8, hs: 4 }); B.ellipsoid([0, y + rv - 0.05, z + 0.05], [0.1, 0.085, 0.16], DARK, AB, { ws: 6, hs: 3 }); }
  for (let i = 0; i < 60; i++) { const th = (r() - 0.5) * 2.8, z = -0.8 + r() * 1.05; hair(B, [Math.sin(th) * 0.48, 1.1 + Math.cos(th) * 0.27, z], norm([Math.sin(th), Math.cos(th), 0.4]), 0.09 + r() * 0.1, 0.018, TH, r() < 0.3 ? RUST : hairC); }
  /* the jaws: two thick basal lengths hung under the face, and a fang folded in under each */
  for (const sx of [1, -1]) {
    const ch = [sx > 0 ? 'chelL' : 'chelR', 1], fg = [sx > 0 ? 'fangL' : 'fangR', 1], x = 0.17 * sx;
    limb(B, [x, 1.0, -0.98], [x, 0.62, -1.14], [0.17, 0.225, 0.21, 0.14], ch, [hide, RED, RUST, DARK], 8);   /* swollen, and dull red on the swell: seen from the front before anything else but the eyes */
    for (let i = 0; i < 10; i++) hair(B, [x + (r() - 0.5) * 0.24, 0.98 - i * 0.035, -1.15 - i * 0.012], norm([(r() - 0.5) * 0.8, -0.3, -1]), 0.09 + r() * 0.08, 0.016, ch, RUST);
    /* the fang: a curved hook, dark red at the root and black at the point, turned in toward the other */
    const f0 = [x, 0.63, -1.14], f1 = [x - 0.05 * sx, 0.38, -1.15], f2 = [x - 0.14 * sx, 0.16, -1.0];
    limb(B, f0, f1, [0.115, 0.085], fg, [FANG2, FANG2], 6); limb(B, f1, f2, [0.085, 0.05, 0.004], fg, [FANG2, FANG, 0x050303], 6);
    /* the feelers beside the jaws: two short jointed arms, carried forward */
    const pl = [sx > 0 ? 'palpL' : 'palpR', 1], p0 = [0.33 * sx, 0.93, -0.88], p1 = [0.42 * sx, 0.98, -1.28], p2 = [0.33 * sx, 0.6, -1.52];
    limb(B, p0, p1, [0.07, 0.06, 0.055], pl, [hide, hairC, JOINT], 6); limb(B, p1, p2, [0.055, 0.05, 0.03], pl, [JOINT, hairC, DARK], 6);
    B.ellipsoid(p1, [0.07, 0.07, 0.07], JOINT, pl, { ws: 6, hs: 4 });
    for (let i = 0; i < 4; i++) hair(B, mix(p1, p2, 0.2 + i * 0.2), norm([sx * 0.4, 0.2, -1]), 0.08, 0.01, pl, RUST);
  }
  /* the legs */
  const legs = [];
  for (const side of [1, -1]) LEGS.forEach((L, i) => {
    const R = restLeg(L, side), n = legName(side, i), wf = [n + 'f', 1], wt = [n + 't', 1], k = 1 + (i === 0 || i === 3 ? 0.06 : 0);
    const up = [0, 1, 0], dF = norm([R.K[0] - R.H[0], R.K[1] - R.H[1], R.K[2] - R.H[2]]);
    /* hip to knee: a short thick hip joint, the thigh swelling a little past it, the knee's knuckle paler */
    limb(B, add(R.H, R.o, -0.1), add(R.H, dF, 0.22), [0.175 * k, 0.19 * k, 0.15 * k], wf, [DARK, hide, hide], 6, R.n);   /* thick where it meets the body: strong, not spindly */
    limb(B, add(R.H, dF, 0.18), R.K, [0.15 * k, 0.165 * k, 0.14 * k, 0.11 * k, 0.09 * k], wf, [DARK, hide, RUST, hide, JOINT], 7, R.n);
    B.ellipsoid(R.K, [0.11 * k, 0.11 * k, 0.11 * k], JOINT, wf, { ws: 6, hs: 4 });
    /* knee to foot, in two lengths with the bend baked in: out and down, then nearly straight down to a small hooked foot */
    const M = add(mix(R.K, R.F, 0.52), add([0, 0, 0], R.o, 1), 0.2), Mu = add(M, up, 0.12);
    limb(B, R.K, Mu, [0.09 * k, 0.1 * k, 0.082 * k, 0.066 * k], wt, [JOINT, hide, DARK, RUST], 6, R.n);
    B.ellipsoid(Mu, [0.075 * k, 0.075 * k, 0.075 * k], JOINT, wt, { ws: 6, hs: 4 });
    limb(B, Mu, add(R.F, up, 0.05), [0.06 * k, 0.052 * k, 0.038 * k, 0.024 * k, 0.008], wt, [RUST, hide, DARK, DARK, 0x070605], 6, R.n);
    /* bristles along both lengths, outward and up */
    for (let j = 0; j < 12; j++) { const t = 0.16 + j * 0.068 + r() * 0.03, p = mix(R.H, R.K, t), d = norm([R.o[0] * 0.2 + (r() - 0.5) * 1.5, j % 3 ? 0.9 : -0.7, R.o[2] * 0.2 + (r() - 0.5) * 1.5]); hair(B, add(p, d, 0.08), d, 0.14 + r() * 0.14, 0.018, wf, r() < 0.4 ? RUST : hairC); }
    for (let j = 0; j < 14; j++) { const t = 0.05 + j * 0.062 + r() * 0.02, p = t < 0.5 ? mix(R.K, Mu, t * 2) : mix(Mu, R.F, t * 2 - 1), d = norm([R.o[0] * 0.9 + (r() - 0.5) * 0.7, 0.35 + (r() - 0.5) * 0.5, R.o[2] * 0.9 + (r() - 0.5) * 0.7]); hair(B, add(p, d, 0.04), d, 0.12 + r() * 0.12, 0.015, wt, r() < 0.4 ? RUST : hairC); }
    legs.push({ n, side, i, L, R });
  });
  return { geo: B.geometry(), legs };
}
/* `look.seed`: whose bristles they are, one spider's own */
export const spiderAhead = (look) => keptAhead(JSON.stringify(look), () => spiderShape(look));
export function buildSpider(look = {}) {
  const { geo, legs } = look.seed ? keptShape(JSON.stringify(look), () => spiderShape(look)) : spiderShape(look);
  const skel = makeSkeleton(BONES), mesh = new THREE.SkinnedMesh(geo, bodyMaterial());
  mesh.add(skel.root); mesh.bind(new THREE.Skeleton(skel.list)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  /* the eyes: eight, in two rows on the face, the middle pair of the front row large. Black beads that hold a point of
     light, as a spider's do: they are what is seen first of one waiting in the dark of a trunk */
  const eyes = new THREE.Group(), bead = new THREE.SphereGeometry(1, 10, 7), black = new THREE.MeshBasicMaterial({ color: EYE }), glint = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.35, 1.05) });
  /* (the parent's note: the face was nearly blank from the front.) Each eye has a lit ring in it, as an eye that throws
     light back does, amber and unlit by the world, so the eight of them are seen at twenty metres and in the dark; the
     two forward ones are large */
  const shine = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 0.42, 0.07) }), shine2 = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.2, 0.04) });
  const th = skel.rest.thorax;
  for (const [x, y, z, s, big] of [[0.1, 1.1, -0.985, 0.088, 1], [0.235, 1.085, -0.9, 0.05], [0.09, 1.215, -0.9, 0.044], [0.24, 1.195, -0.78, 0.042]]) for (const sx of [1, -1]) {
    const at = (m, k, fwd, up = 0) => { const e = new THREE.Mesh(bead, m); e.scale.setScalar(s * k); e.position.set(x * sx - th.x + s * 0.12 * sx * fwd, y - th.y + s * up, z - th.z - s * fwd); eyes.add(e); };
    at(black, 1, 0); at(big ? shine : shine2, 0.74, 0.42); at(black, 0.46, 0.76); at(glint, 0.2, 0.9, 0.42);
  }
  skel.bones.thorax.add(eyes);
  const root = new THREE.Group(); root.add(mesh); root.rotation.order = 'YXZ';
  return { root, mesh, bones: skel.bones, list: skel.list, rest: skel.rest, legs, eyes, glint, tris: geo.index.count / 3 };
}

/* Where a foot is about the body when it is not standing on anything: [out, up, forward] from its own hip, in the
   body's own space, for the four legs front to back. `spread`: flung wide, in the air and coming down on its line.
   `curl`: drawn in under it, as a dead spider's are. `tuck`: gathered close, waiting on a line. `rear`: the front two
   pairs thrown up before it, the threat a spider makes, and the back two braced (those stay on the ground: `null`) */
export const POSES = {
  spread: [[2.1, -0.2, 1.5], [2.5, -0.3, 0.5], [2.5, -0.3, -0.5], [2.0, -0.2, -1.6]],
  reach: [[1.2, -1.1, 1.9], [1.9, -1.0, 0.9], [2.3, -0.5, -0.3], [2.0, -0.2, -1.5]],
  curl: [[0.42, -1.0, 0.3], [0.5, -1.05, 0.1], [0.5, -1.05, -0.1], [0.42, -1.0, -0.3]],
  tuck: [[0.9, -0.9, 0.7], [1.1, -0.9, 0.25], [1.1, -0.9, -0.25], [0.9, -0.8, -0.8]],
  rear: [[1.0, 1.45, 1.7], [1.7, 0.85, 1.1], null, null],
};
/* how the body is carried: `h`, its height over its feet; `pitch`, nose up; `ab`, the hind-body lifted (down, under
   it, is negative); `jaw`, the jaws thrown open; `st`, the feet's stance (1 at rest, wider or narrower) */
const CARRY = {
  stand: { h: 0.84, pitch: -0.03, ab: 0.1, jaw: 0.12, st: 1.03 },
  run: { h: 0.8, pitch: -0.05, ab: 0.16, jaw: 0.1, st: 1.05 },
  low: { h: 0.52, pitch: -0.1, ab: 0.22, jaw: 0.45, st: 1.12 },
  rear: { h: 1.12, pitch: 0.55, ab: -0.75, jaw: 1, st: 0.9 },   /* the jaws thrown wide: a bite's tell */
  spit: { h: 1.18, pitch: 0.62, ab: -1.15, jaw: 0.3, st: 0.9 },
  bite: { h: 0.6, pitch: -0.42, ab: 0.3, jaw: 1, st: 1.05 },
  over: { h: 0.74, pitch: -0.3, ab: 0.25, jaw: 0.9, st: 1.1 },
  air: { h: 1.0, pitch: 0.1, ab: -0.1, jaw: 0.5, st: 1 },
  cling: { h: 0.6, pitch: 0, ab: 0.1, jaw: 0.1, st: 1.02 },
  haul: { h: 0.9, pitch: 0.06, ab: 0.2, jaw: 0, st: 1 },
  dead: { h: 0.55, pitch: 0, ab: -0.3, jaw: 0.2, st: 1 },
};
const KEYS = ['h', 'pitch', 'ab', 'jaw', 'st'];
const GROUP = (leg) => (leg.i + (leg.side > 0 ? 0 : 1)) % 2;

/* `f`: whose body it is. The body's place is `f.pos` (its feet's level on the ground; its belly's on a trunk or a
   line) and what it is doing is read from `f.sp` (actors/spider.js):
     pose    a row of CARRY
     feet    'plant' (stand on `surface`) or a row of POSES; `feetK`, 0 to 1, how far toward that row
     up, fwd the way its back and its head point, in the world (unit vectors); with none, its back is up and it faces `yaw`
     surface (p, out): the nearest point of what it stands on to the world point p, or nothing for the ground */
export class SpiderAnim {
  constructor(rig, f, r = Math.random, scale = 1) {
    this.rig = rig; this.b = rig.bones; this.root = rig.root; this.f = f; this.scale = scale; this.t = r() * 9; this.r = r;
    this.c = { ...CARRY.stand }; this.fl = 0; this.flv = 0; this.snap = 0; this.started = false; this.twitch = 0; this.twT = 2 + r() * 4; this.dead = 0; this.strike = 0;
    this.up = new V3(0, 1, 0); this.fwd = new V3(0, 0, -1); this.quat = new Q(); this.place = new V3();
    this.feet = rig.legs.map((leg) => ({ leg, p: new V3(), from: new V3(), to: new V3(), k: 1, step: false, air: new V3(), mode: 0, lift: 0, ph: r() }));
    this.restQ = {}; for (const k in this.b) this.restQ[k] = this.b[k].quaternion.clone();
    this.bodyY = this.b.body.position.y; this.onStep = null;
    this.root.scale.setScalar(scale);
  }
  flinch(dx, dz, k = 1) { this.flv += 3 * k; }
  head(out) { return out.setFromMatrixPosition(this.b.chelL.matrixWorld).lerp(_d.setFromMatrixPosition(this.b.chelR.matrixWorld), 0.5); }
  hand(side, out) { return this.head(out); }
  /* where the silk leaves it */
  tail(out) { return out.setFromMatrixPosition(this.b.tail.matrixWorld); }
  fangs(out) { return out.setFromMatrixPosition(this.b.fangL.matrixWorld).lerp(_d.setFromMatrixPosition(this.b.fangR.matrixWorld), 0.5); }
  /* where a foot would stand at rest, in the world, for the body as it is now placed and turned */
  homeOf(ft, st, out) { const F = ft.leg.R.F, sc = this.scale; return out.set(F[0] * st * sc, 0, (F[2] - 0.0) * (0.9 + 0.1 * st) * sc).applyQuaternion(this.quat).add(this.place); }
  update(dt, s) {
    const f = this.f, g = f.sp || {}, b = this.b, c = this.c, sc = this.scale, T = (this.t += dt), dead = f.dead;
    const P = CARRY[dead ? 'dead' : g.pose] || CARRY.stand, kk = 1 - Math.exp(-(g.poseK || 9) * dt);
    for (const k of KEYS) c[k] += (P[k] - c[k]) * kk;
    this.flv += (-this.fl * 90 - this.flv * 11) * dt; this.fl += this.flv * dt;
    this.dead = damp(this.dead, dead ? 1 : 0, 3.2, dt);
    /* the way it is turned: its back along `up`, its head along `fwd` */
    const up = _a.copy(g.up || YAX), fw = _b; if (g.fwd) fw.copy(g.fwd); else fw.set(-Math.sin(f.yaw), 0, -Math.cos(f.yaw));
    if (!g.up && f.grounded && !dead && G.Zones) { /* on the land its back leans a little with the slope */ }
    fw.addScaledVector(up, -fw.dot(up)).normalize(); const right = _c.crossVectors(fw, up).normalize();
    _m.makeBasis(right, up, _d.copy(fw).negate()); _q.setFromRotationMatrix(_m);
    if (!this.started) { this.quat.copy(_q); } else this.quat.slerp(_q, 1 - Math.exp(-(g.turnK || 12) * dt));
    this.up.set(0, 1, 0).applyQuaternion(this.quat); this.fwd.set(0, 0, -1).applyQuaternion(this.quat);
    /* dead, it goes over onto its back and its legs draw in */
    const roll = this.dead * this.dead * (3 - 2 * this.dead) * Math.PI * (f.fallDir || 1);
    this.place.set(f.pos.x, f.pos.y - (f.sink || 0), f.pos.z);
    const root = this.root; root.position.copy(this.place); root.quaternion.copy(this.quat);
    if (roll) { _q2.setFromAxisAngle(_d.set(0, 0, 1), roll); root.quaternion.multiply(_q2); root.position.addScaledVector(this.up, 0.48 * sc * Math.sin(Math.abs(roll) * 0.5) ** 2 * 2); }
    /* the body on its legs: its height, a breath, the tremor of a thing about to move, a blow felt */
    const sp = Math.hypot(f.vel.x, f.vel.y, f.vel.z), moving = sat(sp / 3);
    this.twT -= dt; if (this.twT <= 0) { this.twT = 2.5 + this.r() * 5; this.twitch = 1; } this.twitch = Math.max(0, this.twitch - dt * 5);
    const tw = (g.tense || 0) * Math.sin(T * 41) * 0.012 + this.twitch * Math.sin(T * 60) * 0.01;
    const breathe = Math.sin(T * 1.7) * 0.012, bob = moving * Math.sin(T * (9 + sp * 1.3)) * 0.02;
    b.body.position.y = this.bodyY + (c.h - 1) * HIP_Y - this.dead * 0.2 + breathe + bob + tw - Math.abs(this.fl) * 0.1;
    b.body.rotation.set(c.pitch + this.fl * 0.12, 0, moving * Math.sin(T * (4.5 + sp * 0.65)) * 0.035);
    b.thorax.rotation.set(-this.strike * 0.35, 0, 0);
    b.abdomen.rotation.set(-c.ab + Math.sin(T * 1.7 + 1) * 0.025 + (g.tense || 0) * Math.sin(T * 23) * 0.03, moving * Math.sin(T * (4.5 + sp * 0.65) + 1.2) * 0.07, 0);
    b.tail.rotation.set(c.ab < -0.4 ? -0.5 : 0, 0, 0);
    /* the jaws: thrown forward and apart, and the fangs swung out of their fold; a bite shuts them */
    this.strike = damp(this.strike, g.strike || 0, 30, dt);
    const jaw = c.jaw * (1 - this.strike * 0.8) + Math.sin(T * 2.3) * 0.03 + this.twitch * 0.15;
    for (const sx of [1, -1]) {
      const n = sx > 0 ? 'L' : 'R';
      b['chel' + n].rotation.set(jaw * 0.7 - this.strike * 0.45, 0, sx * jaw * 0.24);
      b['fang' + n].rotation.set(jaw * 1.15 - this.strike * 0.9, 0, sx * jaw * 0.4);
      b['palp' + n].rotation.set(Math.sin(T * 3.1 + sx) * 0.1 - jaw * 0.3 + (g.tense || 0) * Math.sin(T * 19 + sx) * 0.2, sx * (0.1 + Math.sin(T * 2.2 + sx * 2) * 0.08), 0);
    }
    /* the feet */
    const pose = dead ? POSES.curl : g.feet && g.feet !== 'plant' ? POSES[g.feet] : null, wantK = dead ? 1 : pose ? (g.feetK === undefined ? 1 : g.feetK) : 0;
    const surf = dead ? null : g.surface, zone = G.Zones ? G.Zones[f.zone] : null;
    const stepLen = (0.42 + sp * 0.055) * sc, stepDur = clamp(0.24 - sp * 0.014, 0.085, 0.24);
    let midA = false, midB = false; for (const ft of this.feet) if (ft.step && ft.k < 0.6) { if (GROUP(ft.leg)) midB = true; else midA = true; }
    root.updateMatrixWorld(true);
    _inv.copy(b.thorax.matrixWorld).invert();
    for (const ft of this.feet) {
      const leg = ft.leg, row = pose ? pose[leg.i] : null;
      /* where it would stand */
      const home = this.homeOf(ft, c.st, _a); home.x += f.vel.x * stepDur * 0.9; home.y += f.vel.y * stepDur * 0.9; home.z += f.vel.z * stepDur * 0.9;
      if (surf) surf(home, home); else if (zone) home.y = zone.groundAt(home.x, home.z, this.place.y + 1.2 * sc);
      if (!this.started) { ft.p.copy(home); ft.step = false; ft.k = 1; }
      const far = ft.p.distanceTo(home);
      if (far > 6 * sc) { ft.p.copy(home); ft.step = false; }
      if (!ft.step && far > stepLen && (far > stepLen * 2.2 || !(GROUP(leg) ? midA : midB))) { ft.step = true; ft.k = 0; ft.from.copy(ft.p); if (GROUP(leg)) midB = true; else midA = true; }
      if (ft.step) {
        ft.k = Math.min(1, ft.k + dt / stepDur); ft.to.copy(home);
        const e = ft.k * ft.k * (3 - 2 * ft.k); ft.p.lerpVectors(ft.from, ft.to, e).addScaledVector(this.up, Math.sin(ft.k * Math.PI) * (0.28 + sp * 0.02) * sc);
        if (ft.k >= 1) { ft.step = false; if (this.onStep) this.onStep(ft); }
      }
      /* in the air it is a place about the body instead: blended in and out, so a leg is never thrown */
      ft.mode = damp(ft.mode, row ? wantK : 0, 12, dt);
      let tx, ty, tz;
      _b.copy(ft.p).applyMatrix4(_inv);   /* the planted foot, as the fore-body sees it */
      if (ft.mode > 0.002 && (row || ft.mode > 0.002)) {
        const H = leg.R.H, th = this.rig.rest.thorax, rw = row || ft.last || POSES.spread[leg.i], wob = (dead ? 0 : Math.sin(T * 5 + ft.ph * TAU) * 0.06);
        ft.last = rw;
        const ax = H[0] - th.x + leg.side * rw[0], ay = H[1] - th.y + rw[1] + wob, az = H[2] - th.z - rw[2];
        tx = lerp(_b.x, ax, ft.mode); ty = lerp(_b.y, ay, ft.mode); tz = lerp(_b.z, az, ft.mode);
        if (ft.mode > 0.9) { ft.p.set(ax, ay, az).applyMatrix4(b.thorax.matrixWorld); ft.step = false; }
      } else { tx = _b.x; ty = _b.y; tz = _b.z; }
      /* two lengths to it, the knee on the back's side */
      const H = leg.R.H, th = this.rig.rest.thorax, vx = tx - (H[0] - th.x), vy = ty - (H[1] - th.y), vz = tz - (H[2] - th.z);
      const rr = Math.max(0.05, Math.hypot(vx, vz)), s2 = solve(leg.L.lf, leg.L.lt, rr, vy), o0 = leg.R.o;
      const phi = Math.atan2(o0[2] * vx - o0[0] * vz, o0[0] * vx + o0[2] * vz);
      const fem = b[leg.n + 'f'], tib = b[leg.n + 't'], n0 = _d.set(leg.R.n[0], 0, leg.R.n[2]);
      fem.quaternion.setFromAxisAngle(YAX, phi).multiply(_q2.setFromAxisAngle(n0, s2.e - leg.R.e0));
      tib.quaternion.setFromAxisAngle(n0, (s2.t - s2.e) - (leg.R.t0 - leg.R.e0));
    }
    this.started = true;
    root.updateMatrixWorld(true);
  }
}
