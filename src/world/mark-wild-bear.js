/* global THREE */
/* The white bear (Session 4016; one, and larger, since Session 4081; the Mark, piece 14): its body, how it carries itself and its row. How it hunts and what it fights with
   is mark-wild-hunt.js. After OG-031's, in this game's own drawing. It is a foe of actors/foes.js whose row brings its own mind (`own`), so no table of the game's hears of it. There are
   four, each alone and hundreds of metres from the next (`HOMES`, mark-wild.js). Every number is a first guess */
import { G } from '../game/ctx.js';
import { makeSkeleton, bodyMaterial } from '../actors/rig.js';
import { Builder, lay, shade, mix, norm, keptShape } from '../actors/builder.js';
import { BearAnim, BEAR } from '../actors/bear.js';
import { rng, smooth, TAU } from '../core/util.js';
import { walker } from './mark-wild-tracks.js';
import { lock, pelt } from './mark-wild-hair.js';
import { think, fresh, MIND, WALK } from './mark-wild-hunt.js';

const V3 = THREE.Vector3, _h = new V3();

/* ---------------- the body ----------------
   Not the brown bear in white: longer, with no hump but a great thickness through the shoulder and the forelegs (Session 4081), the rump the highest of it; a long neck and a small flat head with a bowed nose carried low at the
   end of it; ears set close; forepaws like snowshoes; and a coat that hangs in a skirt from its flanks and is iced at the ends */
const BONES = [
  ['hips', null, 0, 1.36, 0.86], ['spine', 'hips', 0, 1.36, 0.1], ['chest', 'spine', 0, 1.34, -0.66], ['neck', 'chest', 0, 1.36, -1.2], ['head', 'neck', 0, 1.36, -1.92], ['jaw', 'head', 0, 1.25, -1.98],
  ['tail', 'hips', 0, 1.4, 1.42], ['tail2', 'tail', 0, 1.32, 1.52],
  ['flU', 'chest', 0.48, 1.22, -0.8], ['flL', 'flU', 0.5, 0.62, -0.8], ['frU', 'chest', -0.48, 1.22, -0.8], ['frL', 'frU', -0.5, 0.62, -0.8],
  ['hlU', 'hips', 0.44, 1.24, 0.9], ['hlL', 'hlU', 0.46, 0.6, 1.0], ['hrU', 'hips', -0.44, 1.24, 0.9], ['hrL', 'hrU', -0.46, 0.6, 1.0],
];
const SHORT = 0.88, JOINTS = BONES.map(([n, up, x, y, z]) => [n, up, x, y, z * SHORT]);   /* drawn a tenth longer than it stands: a body too long for its depth read as an otter's in a leap */
/* two of them to look at: one old and yellowed, scarred over the nose; one whiter */
export const LOOKS = [{ fur: 0xd9cfb6, dark: 0x9a927f, ice: 0xf2f4f6, scar: true }, { fur: 0xe9e9e6, dark: 0xa7b0ba, ice: 0xffffff, scar: false }];
function* shape(o) {
  const { fur, dark, ice } = o, skin = 0x1a1818, claw = 0x2a2724, tooth = 0xe6dfc6, gum = 0x2c1a1e;
  const B = new Builder(JOINTS), U = [1, 0, 0], V = [0, 1, 0], H = ['head', 1], J = ['jaw', 1], R = rng('whitebear:' + fur);
  B.xf = (x, y, z) => [x, y, z * SHORT];
  /* blue and dirty low, the coat's own white above, and rime on what faces the sky */
  const body = (y) => mix(dark, fur, (y - 0.12) / 0.9), col = (y, r) => { const c = shade(body(y), 0.88 + r() * 0.2); return [shade(c, 0.74), y > 1.3 ? mix(c, ice, 0.35 + r() * 0.5) : shade(c, 1.1)]; };
  const trunk = [
    { p: [0, 1.2, 1.62], ru: 0.18, rv: 0.2, w: ['hips', 1], c: body(1.0) },
    { p: [0, 1.22, 1.46], ru: 0.44, rv: 0.42, w: ['hips', 1], c: body(1.2) },
    { p: [0, 1.26, 1.04], ru: 0.62, rv: 0.58, rvF: 0.54, w: ['hips', 1], c: body(1.3) },
    { p: [0, 1.22, 0.5], ru: 0.66, rv: 0.57, rvF: 0.6, w: ['hips', 0.4, 'spine', 0.6], c: body(1.3) },
    { p: [0, 1.2, -0.06], ru: 0.68, rv: 0.57, rvF: 0.66, w: ['spine', 0.6, 'chest', 0.4], c: body(1.3) },
    { p: [0, 1.22, -0.56], ru: 0.75, rv: 0.67, rvF: 0.7, w: ['chest', 1], c: body(1.3) },
    { p: [0, 1.24, -0.92], ru: 0.68, rv: 0.61, rvF: 0.62, w: ['chest', 1], c: body(1.3) },
    { p: [0, 1.28, -1.2], ru: 0.51, rv: 0.49, w: ['chest', 0.5, 'neck', 0.5], c: body(1.25) },
    { p: [0, 1.33, -1.5], ru: 0.37, rv: 0.38, w: ['neck', 1], c: body(1.25) },
    { p: [0, 1.35, -1.78], ru: 0.28, rv: 0.28, w: ['neck', 0.6, 'head', 0.4], c: body(1.25) },
    { p: [0, 1.36, -1.94], ru: 0.24, rv: 0.24, w: H, c: body(1.25) },
  ];
  B.tube(trunk, { u: U, v: V, seg: 14 }); yield;
  /* the head: long and flat, no stop between brow and nose, and the nose bowed */
  const HEAD = [
    { p: [0, 1.37, -1.86], ru: 0.25, rv: 0.23, w: H, c: fur }, { p: [0, 1.38, -2.04], ru: 0.25, rv: 0.215, rvF: 0.15, w: H, c: fur },
    { p: [0, 1.36, -2.2], ru: 0.2, rv: 0.2, rvF: 0.08, w: H, c: fur }, { p: [0, 1.33, -2.38], ru: 0.145, rv: 0.18, rvF: 0.05, w: H, c: mix(fur, dark, 0.15) },
    { p: [0, 1.3, -2.56], ru: 0.128, rv: 0.16, rvF: 0.045, w: H, c: mix(fur, dark, 0.3) }, { p: [0, 1.29, -2.68], ru: 0.1, rv: 0.115, rvF: 0.03, w: H, c: mix(fur, skin, 0.5) }, { p: [0, 1.3, -2.74], ru: 0.05, rv: 0.06, rvF: 0.02, w: H, c: skin },
  ];
  B.tube(HEAD, { u: U, v: V, seg: 12 });
  B.ellipsoid([0, 1.375, -2.72], [0.062, 0.05, 0.045], 0x080707, H, { ws: 8, hs: 5 }); B.box([0, 1.285, -2.42], [0.1, 0.012, 0.24], gum, H);
  B.tube([
    { p: [0, 1.27, -1.94], ru: 0.2, rv: 0.05, rvF: 0.14, w: ['head', 0.6, 'jaw', 0.4], c: shade(fur, 0.8) }, { p: [0, 1.255, -2.2], ru: 0.135, rv: 0.02, rvF: 0.09, w: J, c: shade(fur, 0.82) },
    { p: [0, 1.255, -2.46], ru: 0.105, rv: 0.02, rvF: 0.065, w: J, c: mix(fur, dark, 0.5) }, { p: [0, 1.26, -2.62], ru: 0.07, rv: 0.02, rvF: 0.04, w: J, c: mix(fur, skin, 0.5) },
  ], { u: U, v: V, seg: 10 });
  B.box([0, 1.273, -2.38], [0.078, 0.006, 0.2], gum, J); B.ellipsoid([0, 1.28, -2.38], [0.05, 0.016, 0.18], 0x4a3a48, J, { ws: 6, hs: 4 });   /* a blue tongue, as they have */
  const fang = (x, y, z, l, r, w, d) => B.tube([{ p: [x, y, z], ru: r, rv: r, w, c: tooth }, { p: [x * 1.02, y + d * l * 0.6, z - 0.012], ru: r * 0.6, rv: r * 0.6, w, c: tooth }, { p: [x * 1.03, y + d * l, z - 0.02], ru: 0.003, rv: 0.003, w, c: tooth }], { u: U, v: [0, 0, 1], seg: 5 });
  for (const s of [1, -1]) {
    fang(0.082 * s, 1.285, -2.6, 0.095, 0.022, H, -1); fang(0.06 * s, 1.27, -2.55, 0.09, 0.018, J, 1);
    for (let k = 0; k < 3; k++) { fang((0.014 + k * 0.02) * s, 1.285, -2.66 + k * 0.01, 0.022, 0.008, H, -1); fang((0.086 + k * 0.004) * s, 1.285, -2.46 + k * 0.06, 0.028, 0.013, H, -1); fang((0.066 + k * 0.005) * s, 1.27, -2.4 + k * 0.06, 0.024, 0.012, J, 1); }
    /* small ears set back and close, black eyes with no white to them, and a long cheek */
    B.ellipsoid([0.2 * s, 1.57, -1.88], [0.065, 0.075, 0.04], shade(fur, 0.95), H, { ws: 8, hs: 5 }); B.ellipsoid([0.2 * s, 1.565, -1.915], [0.034, 0.042, 0.012], shade(dark, 0.86), H, { ws: 6, hs: 4 });
    B.ellipsoid([0.17 * s, 1.28, -1.98], [0.11, 0.17, 0.18], shade(fur, 0.95), H, { ws: 8, hs: 5 });
    B.ellipsoid([0.163 * s, 1.475, -2.19], [0.042, 0.034, 0.045], 0x3a3432, H, { ws: 6, hs: 4 }); B.ellipsoid([0.172 * s, 1.468, -2.2], [0.026, 0.025, 0.026], 0x050404, H, { ws: 6, hs: 5 }); B.box([0.19 * s, 1.476, -2.212], [0.004, 0.004, 0.003], 0xe8eef6, H);
  }
  if (o.scar) for (let k = 0; k < 3; k++) B.tube([0, 1, 2, 3].map((i) => ({ p: [0.11 - k * 0.05 - i * 0.045, 1.55 - i * 0.012 - Math.abs(0.11 - k * 0.05 - i * 0.045) * 0.18, -2.24 - i * 0.075 - k * 0.02], ru: i % 3 ? 0.011 : 0.002, rv: 0.02, w: H, c: 0x6a4a48 })), { u: U, v: V, seg: 4 });
  B.ellipsoid([0, 1.36, 1.6], [0.08, 0.1, 0.09], fur, ['tail', 1], { ws: 6, hs: 4 }); yield;
  const legs = [];
  for (const s of [1, -1]) {
    const fu = s > 0 ? 'flU' : 'frU', fl = s > 0 ? 'flL' : 'frL', hu = s > 0 ? 'hlU' : 'hrU', hl = s > 0 ? 'hlL' : 'hrL', x = 0.5 * s, xh = 0.46 * s;
    const fore = [
      { p: [0.3 * s, 1.6, -0.72], ru: 0.21, rv: 0.34, w: ['chest', 1], c: body(1.4) }, { p: [0.45 * s, 1.44, -0.76], ru: 0.32, rv: 0.47, w: ['chest', 0.75, fu, 0.25], c: body(1.3) },
      { p: [0.53 * s, 1.16, -0.8], ru: 0.34, rv: 0.42, w: ['chest', 0.3, fu, 0.7], c: body(1.1) }, { p: [0.52 * s, 0.88, -0.8], ru: 0.285, rv: 0.33, w: [fu, 1], c: body(0.9) },
      { p: [x, 0.62, -0.8], ru: 0.25, rv: 0.28, w: [fu, 0.5, fl, 0.5], c: body(0.7) }, { p: [x, 0.3, -0.82], ru: 0.21, rv: 0.225, w: [fl, 1], c: body(0.4) },
      { p: [x, 0.13, -0.92], ru: 0.275, rv: 0.35, w: [fl, 1], c: body(0.35) }, { p: [x, 0, -0.94], ru: 0.27, rv: 0.35, w: [fl, 1], c: shade(dark, 0.7) } ];
    B.tube(fore, { seg: 10 }); legs.push([fore, 64, [0.18, 0.32]]);
    for (let k = 0; k < 5; k++) { const cx = x + (k - 2) * 0.098, cz = -1.2 + Math.abs(k - 2) * 0.035; B.ellipsoid([cx, 0.08, cz + 0.02], [0.058, 0.07, 0.09], body(0.4), [fl, 1], { ws: 6, hs: 4 }); B.tube([{ p: [cx, 0.09, cz - 0.03], ru: 0.022, rv: 0.026, w: [fl, 1], c: claw }, { p: [cx, 0.07, cz - 0.11], ru: 0.015, rv: 0.018, w: [fl, 1], c: claw }, { p: [cx, 0, cz - 0.18], ru: 0.002, rv: 0.002, w: [fl, 1], c: 0x5a544a }], { u: U, v: V, seg: 5 }); }
    const hind = [
      { p: [0.3 * s, 1.66, 0.9], ru: 0.16, rv: 0.32, w: ['hips', 1], c: body(1.4) }, { p: [0.42 * s, 1.44, 0.9], ru: 0.32, rv: 0.52, w: ['hips', 0.7, hu, 0.3], c: body(1.3) },
      { p: [0.48 * s, 1.08, 0.92], ru: 0.32, rv: 0.44, w: ['hips', 0.25, hu, 0.75], c: body(1.1) }, { p: [0.47 * s, 0.8, 0.96], ru: 0.26, rv: 0.31, w: [hu, 1], c: body(0.85) },
      { p: [xh, 0.6, 1.0], ru: 0.22, rv: 0.24, w: [hu, 0.5, hl, 0.5], c: body(0.7) }, { p: [xh, 0.28, 0.98], ru: 0.19, rv: 0.2, w: [hl, 1], c: body(0.4) },
      { p: [xh, 0.11, 0.86], ru: 0.22, rv: 0.36, w: [hl, 1], c: body(0.35) }, { p: [xh, 0, 0.84], ru: 0.21, rv: 0.35, w: [hl, 1], c: shade(dark, 0.7) } ];
    B.tube(hind, { seg: 10 }); legs.push([hind, 54, [0.18, 0.3]]);
    for (let k = 0; k < 5; k++) { const cx = xh + (k - 2) * 0.072; B.tube([{ p: [cx, 0.07, 0.54], ru: 0.018, rv: 0.022, w: [hl, 1], c: claw }, { p: [cx, 0, 0.42], ru: 0.002, rv: 0.002, w: [hl, 1], c: claw }], { u: U, v: V, seg: 5 }); }
  }
  /* the coat: long, and hung. Along the back it lies; from the flanks and the belly it falls in a skirt; the neck has a ruff on its under side */
  const back = [0, 0, 1], down = [0, -1, 0], T = trunk.slice(1, 9); yield;
  const white = { mat: 0.1, ice: 0.05, col }, short = (n, len, wid) => ({ n, len, wid, lift: 0.05, ...white, mat: 0.03 });
  pelt(B, R, T, { u: U, v: V, n: 620, th: [0.1, Math.PI - 0.1], len: [0.17, 0.28], wid: 0.042, lift: 0.04, droop: 0.3, flow: back, ...white }); yield;
  for (const th of [[-0.8, 0.45], [Math.PI - 0.45, Math.PI + 0.8]]) pelt(B, R, T, { u: U, v: V, n: 400, th, len: [0.26, 0.42], wid: 0.042, lift: 0.07, droop: 1.1, flow: back, ...white }); yield;
  pelt(B, R, T, { u: U, v: V, n: 330, th: [Math.PI + 0.5, TAU - 0.5], len: [0.28, 0.44], wid: 0.036, lift: 0.05, droop: 2, flow: back, ...white, ice: 0.3 });
  pelt(B, R, trunk.slice(0, 2), { u: U, v: V, n: 130, th: [0, TAU], len: [0.16, 0.26], wid: 0.038, lift: 0.05, droop: 0.7, flow: back, ...white });
  pelt(B, R, trunk.slice(6), { u: U, v: V, n: 420, th: [0, TAU], len: [0.14, 0.24], wid: 0.034, lift: 0.05, droop: 0.5, flow: back, ...white }); yield;
  pelt(B, R, HEAD.slice(0, 3), { u: U, v: V, n: 190, th: [0.1, Math.PI - 0.1], len: [0.06, 0.1], wid: 0.02, lift: 0.03, droop: 0.05, flow: back, col: (y, r) => { const c = shade(fur, 0.92 + r() * 0.16); return [shade(c, 0.86), c]; } });
  /* and down the face: short, lying back from the nose, thick at the cheek */
  const face = (y, r) => { const c = shade(fur, 0.9 + r() * 0.16); return [shade(c, 0.88), c]; };
  pelt(B, R, HEAD.slice(1, 6), { u: U, v: V, n: 420, th: [-0.15, Math.PI + 0.15], len: [0.035, 0.06], wid: 0.012, lift: 0.03, droop: 0.05, flow: back, col: face, skip: (p) => Math.hypot(Math.abs(p[0]) - 0.17, p[1] - 1.47, p[2] + 2.2) < 0.06 || (o.scar && p[2] < -2.2 && p[2] > -2.52 && Math.abs(p[0]) < 0.13 && p[1] > 1.45 && R() < 0.8) });
  for (let k = 0; k < 340; k++) { const s = k % 2 ? 1 : -1, a = R() * TAU, h = R() * 2 - 1, r = Math.sqrt(1 - h * h), n = norm([Math.abs(Math.cos(a)) * r * s + 0.2 * s, h, Math.sin(a) * r]), [c0, c1] = face(0, R); lock(B, [0.17 * s + n[0] * 0.105, 1.28 + n[1] * 0.165, -1.98 + n[2] * 0.175], n, lay(n, [0.1 * s, -0.45, 1], 0.08), 0.07 + R() * 0.09, 0.018, c0, c1, H, { side: (R() - 0.5) * 0.03 }); }
  yield;
  /* the limbs: short and flat over the shoulder, the haunch and the front of each leg, and long behind them, where it hangs */
  for (const [rings, n] of legs) { pelt(B, R, rings.slice(0, 4), { ...short(n * 5, [0.13, 0.2], 0.036), th: [0, TAU], droop: 0, flow: [0, -1, 0.35] }); pelt(B, R, rings.slice(2, 7), { ...short(n * 4, [0.1, 0.17], 0.03), th: [0, TAU], droop: 0, flow: down }); pelt(B, R, rings.slice(1, 7), { n: 90, th: [0.55, Math.PI - 0.55], len: [0.2, 0.34], wid: 0.034, lift: 0.1, droop: 0.5, flow: [0, -1, 0.5], ...white, ice: 0.25 }); yield; }
  for (let k = 0; k < 260; k++) { const t = R(), a = (R() - 0.5) * 2.1 - Math.PI / 2, z = -1.0 - t * 0.85, r = 0.47 - t * 0.16, n = [Math.cos(a), Math.sin(a), 0], c = shade(fur, 0.8 + R() * 0.25); lock(B, [n[0] * r, 1.27 + t * 0.09 + n[1] * r, z], n, lay(n, [n[0] * 0.2, -1, 0.35], 0.08), 0.18 + R() * 0.24, 0.036, shade(c, 0.72), mix(c, ice, 0.4), t < 0.4 ? ['chest', 0.4, 'neck', 0.6] : ['neck', 1], { side: (R() - 0.5) * 0.08 }); }
  /* ice, where the skirt has dragged: a bead at the end of a lock */
  for (const s of [1, -1]) for (let k = 0; k < 9; k++) { const z = 1.25 - R() * 2.3, l = 0.04 + R() * R() * 0.2, w = z > 0.6 ? ['hips', 1] : z > -0.2 ? ['spine', 1] : ['chest', 1]; B.tube([{ p: [(0.5 + R() * 0.08) * s, 0.74 + R() * 0.06, z], ru: 0.016, rv: 0.02, w, c: 0xbfd2e0 }, { p: [0.55 * s, 0.7 - l, z], ru: 0.003, rv: 0.003, w, c: 0xf4fbff }], { u: U, v: [0, 0, -1], seg: 4 }); }
  yield; const geo = B.geometry(), nor = geo.attributes.normal; for (const [at, v] of B.lit) for (let i = 0; i < 3; i++) nor.setXYZ(at + i, v[0], v[1], v[2]); return geo;
}
export function buildWhite(i = 0) {
  const o = LOOKS[i], skel = makeSkeleton(JOINTS), mesh = new THREE.SkinnedMesh(keptShape('whitebear4081:' + i, () => shape(o)), bodyMaterial());
  mesh.add(skel.root); mesh.bind(new THREE.Skeleton(skel.list)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const root = new THREE.Group(); root.add(mesh); root.rotation.order = 'YXZ'; return { root, mesh, bones: skel.bones, list: skel.list };
}

/* how it moves is the bear's (actors/bear.js), and three things of its own laid over it: `low`, belly to the snow, as it comes round; `lie`, all the way
   down with its chin out along the ground; `tall`, up on its hind legs with its arms hung and nothing said */
class Anim extends BearAnim {
  constructor(rig, sc, r) { super(rig, sc, r); this.nz = this.b.neck.position.z; this.low = 0; this.lie = 0; this.tall = 0; this.to = { low: 0, lie: 0, tall: 0 }; }
  update(dt, s) {
    super.update(dt, s); if (s.mode === 'dead') { this.b.neck.position.z = this.nz; return; } this.b.neck.position.z = this.nz;
    const k = 1 - Math.exp(-3.2 * dt), b = this.b; for (const n of ['low', 'lie', 'tall']) this[n] += ((s.action || s.mode === 'stagger' ? 0 : this.to[n]) - this[n]) * k;
    const A = s.action, d = A && A.def, t = A ? A.t : 0, leap = d && (d.pose === 'swipe' || d.pose === 'bite' ? 1 : d.pose === 'charge' && d.leap !== undefined && t > d.leap - 0.1 && t < d.land + 0.3 ? 1.3 : 0) || 0; this.tuck = (this.tuck || 0) + (leap - (this.tuck || 0)) * (1 - Math.exp(-14 * dt));
    /* its haunches come up under it as it strikes, and never trail right out behind */
    for (const n of ['hl', 'hr']) { const u = b[n + 'U'].rotation, l = b[n + 'L'].rotation; u.x = Math.max(u.x, -0.62) + 0.5 * this.tuck; l.x -= 0.62 * this.tuck; }
    if (d && (d.pose === 'haul' || d.pose === 'hauling' || d.pose === 'drift')) this.own(d, t);
    const { low, lie, tall } = this, down = Math.max(low * 0.36, lie * 0.72); if (down + tall < 0.01) return;
    b.hips.position.y -= down;
    for (const n of ['fl', 'fr']) { b[n + 'U'].rotation.x += down * 1.7 + lie * 0.35; b[n + 'L'].rotation.x -= down * 2.3 + lie * 0.1; }
    for (const n of ['hl', 'hr']) { b[n + 'U'].rotation.x += down * 1.9; b[n + 'L'].rotation.x -= down * 2.6; }
    b.neck.rotation.x -= 0.3 * low + 0.36 * lie; b.head.rotation.x += 0.26 * low + 0.36 * lie;
    if (tall > 0.01) { const r = tall * 1.12; b.hips.rotation.x += r; b.hips.position.y += tall * 0.12; b.hips.position.z -= tall * 0.45; b.neck.rotation.x -= r * 0.62; b.head.rotation.x -= r * 0.42; for (const n of ['hl', 'hr']) b[n + 'U'].rotation.x -= r; for (const [n, q] of [['fl', 1], ['fr', -1]]) { b[n + 'U'].rotation.x -= 0.25 * tall; b[n + 'U'].rotation.z += 0.16 * q * tall; b[n + 'L'].rotation.x -= 0.5 * tall; } }
    this.root.updateMatrixWorld(true);
  }
  /* the blows that are its own (mark-wild-hunt.js), laid over it as it stands braced */
  own(d, t) {
    const b = this.b, up = (a, c) => smooth(a, c, t); this.root.updateMatrixWorld(true);
    if (d.pose === 'haul') {
      /* down on its elbows with the neck drawn back into the shoulders and the head turned on its side; out, all of it, along the ground; and back slowly if there was nothing there */
      const w = up(0.05, 0.5) * (1 - up(0.72, 0.84)), o = up(0.72, 0.86) * (1 - up(1.15, 1.9)); b.hips.position.y -= 0.16 * w + 0.22 * o; b.hips.position.z += 0.34 * w - 0.42 * o; b.chest.rotation.x += -0.12 * w - 0.2 * o;
      b.neck.rotation.x += 0.42 * w - 0.3 * o; b.neck.position.z = this.nz + 0.14 * w - 0.34 * o; b.head.rotation.x += -0.5 * w + 0.3 * o; b.head.rotation.z += 0.62 * w + 0.9 * o * (1 - up(0.98, 1.2)); b.jaw.rotation.x = -0.72 * (up(0.3, 0.7) * (1 - up(0.9, 0.98)));
      for (const n of ['fl', 'fr']) { b[n + 'U'].rotation.x += 0.35 * w + 0.7 * o; b[n + 'L'].rotation.x -= 0.6 * w + 0.6 * o; }
    } else if (d.pose === 'hauling') {
      const h = 1 - up(d.off + 0.1, d.off + 0.6), th = up(d.back, d.off), sh = Math.sin(t * 17) * 0.13 * (1 - th) * h; b.hips.position.y -= 0.1 * h; b.neck.rotation.x += (0.1 + 0.5 * th) * h; b.neck.rotation.y += sh; b.head.rotation.x += 0.2 * h; b.head.rotation.y += sh * 2; b.head.rotation.z += 0.4 * h; b.chest.rotation.y += 0.5 * th * h; b.jaw.rotation.x = -0.24 * (t < d.off ? 1 : 1 - up(d.off, d.off + 0.3));
    } else { const w = up(0.04, 0.36) * (1 - up(0.4, 0.55)), g = up(0.4, 0.55) * (1 - up(0.75, 1.1)); b.hips.rotation.x += 0.42 * w; b.hips.position.y -= 0.1 * w; b.neck.rotation.x -= 0.3 * w + 0.35 * g; for (const n of ['hl', 'hr']) b[n + 'U'].rotation.x -= 0.42 * w; for (const n of ['fl', 'fr']) { b[n + 'U'].rotation.x += -0.5 * w + 1.25 * g; b[n + 'L'].rotation.x += -0.4 * w + 0.1 * g; } }
  }
}

/* ---------------- its row ---------------- */
export const SIZE = 1.3;   /* it was 1.14: a seventh and a little more */
function breath(dt) { const f = this; if (!G.fx || G.noDraw) return; f.airT2 = (f.airT2 || 1) - dt; if (f.airT2 > 0) return; f.airT2 = (f.ai === 'fight' ? 0.9 : 2.3) * (0.85 + Math.random() * 0.3); f.anim.head(_h); const s = f.fx, c = f.fz; for (let i = 0; i < 7; i++) { const q = 0.5 + i * 0.22; G.fx.soft.emit(_h.x + s * 0.8, _h.y, _h.z + c * 0.8, s * q + (Math.random() - 0.5) * 0.2, 0.18 + Math.random() * 0.2, c * q + (Math.random() - 0.5) * 0.2, 1.2 + Math.random() * 0.8, 0.11 + i * 0.024, 0.92, 0.95, 1, 0.5, 0, 1.2, 0.7); } }
function attach(f, T) {
  f.rig = buildWhite(f.row.coat || 0); f.anim = new Anim(f.rig, f.scale * SIZE, T); f.heavies = false; f.through = 0.6; f.foot = walker(1.05, 0.48, 0.74, 0.62); f.breath = breath; f.hunt = fresh();
  const rs = f.reset.bind(f); f.reset = (...q) => { rs(...q); const off = f.hunt.off; Object.assign(f.hunt, fresh(), { off }); f.gripped = null; f.rageDue = false; f.rate = 1; f.chargeT = f.haulT = undefined; };
}
/* until it comes at a walk nothing on the screen tells of it, and nor does anything while it is behind its own snow */
const hid = (f) => { const h = f.hunt; return !!h && !f.dead && (f.ai === 'fight' ? h.stage === 'gone' && !h.seen : h.stage === 'rest' || h.stage === 'trail'); };
const KIND = { ...BEAR, hid, hp: 600, power: 30, armor: 0.14, posture: 210, radius: 1.12, height: 2.25, nose: 2.95, mass: 7, walk: 1.5, sight: 85, leash: WALK.leash, turn: 6.2, keep: 3.9, gap: [0.4, 0.95], beast: MIND, think, attach, voice: '', gold: [0, 0], loot: [], idle: 'stand', name: 'White Bear' };
export const bear = (id, [x, z, yaw], coat = 0) => ({ kind: 'whitebear', id: 'mark:wild:bear:' + id, x, z, yaw, coat, zone: 'mark', own: KIND, alone: true, grade: 4, asIs: true });
