/* global THREE */
/* The white bears (Session 4016; the Mark, piece 14). docs/regions/the-mark.md: "White bears that hunt in pairs: one holds your eye while the
   other comes round." After OG-031's, in this game's own drawing. Two bodies, one hunt: everything the pair knows is in one object they share
   (`hunt`), and each is a foe of actors/foes.js whose row brings its own mind (`own`), so no table of the game's hears of them.

   THE HUNT, before a blow. The first (`:a`, the eye) stands in the open where it can be seen. Come within `SEE` metres and it stops, turns its whole
   front to you and stands up on its hind legs, without a sound, and it does not come. It is not threatening you, it is being looked at. The second
   (`:b`, the flank) has been lying in the snow off to one side; it gets up and comes round, low, to the side you have your back to. What gives it
   away, and any one is enough: the first keeps glancing past you at where it is; it leaves tracks; it breathes, and its breath stands in the air; and
   it huffs, `WARN` seconds before it runs. Go back beyond `LOSE` metres while it is only being looked at and they let you go.
   THE FIGHT. One is on you, with its paws; the other goes round at `RING` metres to your back, huffs, and runs in. When its run is over it is the one on
   you and the other goes round. Never two blows at once: the one waits for the other's to be done. Hurt one badly and it gives way, and the other comes
   between. Kill one and the other stands over it for a breath, which is the time to drink or to strike; then it is alone, and quicker.
   So the answer is to keep both in front of you: walk toward the side the second is on, and it has no back to come at. Every number is a first guess */
import { G, say } from '../game/ctx.js';
import { makeSkeleton, bodyMaterial } from '../actors/rig.js';
import { Builder, lay, shade, mix, norm, keptShape } from '../actors/builder.js';
import { BearAnim, BEAR, BEAR_MOVES } from '../actors/bear.js';
import { pressed, answered, clearingDue, cleared } from '../actors/clearing.js';
import { clamp, damp, dampAngle, angDelta, rng, TAU } from '../core/util.js';
import { walker } from './mark-wild-tracks.js';
import { lock, pelt } from './mark-wild-hair.js';

const V3 = THREE.Vector3, _h = new V3(), M = BEAR_MOVES;

/* ---------------- the body ----------------
   Not the brown bear in white: longer, with no hump, the rump the highest of it; a long neck and a small flat head with a bowed nose carried low at the
   end of it; ears set close; forepaws like snowshoes; and a coat that hangs in a skirt from its flanks and is iced at the ends */
const BONES = [
  ['hips', null, 0, 1.36, 0.86], ['spine', 'hips', 0, 1.36, 0.1], ['chest', 'spine', 0, 1.34, -0.66], ['neck', 'chest', 0, 1.36, -1.2], ['head', 'neck', 0, 1.36, -1.92], ['jaw', 'head', 0, 1.25, -1.98],
  ['tail', 'hips', 0, 1.4, 1.42], ['tail2', 'tail', 0, 1.32, 1.52],
  ['flU', 'chest', 0.48, 1.22, -0.8], ['flL', 'flU', 0.5, 0.62, -0.8], ['frU', 'chest', -0.48, 1.22, -0.8], ['frL', 'frU', -0.5, 0.62, -0.8],
  ['hlU', 'hips', 0.44, 1.24, 0.9], ['hlL', 'hlU', 0.46, 0.6, 1.0], ['hrU', 'hips', -0.44, 1.24, 0.9], ['hrL', 'hrU', -0.46, 0.6, 1.0],
];
const SHORT = 0.88, JOINTS = BONES.map(([n, up, x, y, z]) => [n, up, x, y, z * SHORT]);   /* drawn a tenth longer than it stands: a body too long for its depth read as an otter's in a leap */
/* the two: the eye is old and yellowed, scarred over the nose; the flank is whiter and lighter made */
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
    { p: [0, 1.2, -0.56], ru: 0.66, rv: 0.6, rvF: 0.66, w: ['chest', 1], c: body(1.3) },
    { p: [0, 1.22, -0.92], ru: 0.55, rv: 0.52, rvF: 0.56, w: ['chest', 1], c: body(1.3) },
    { p: [0, 1.28, -1.2], ru: 0.43, rv: 0.42, w: ['chest', 0.5, 'neck', 0.5], c: body(1.25) },
    { p: [0, 1.33, -1.5], ru: 0.34, rv: 0.35, w: ['neck', 1], c: body(1.25) },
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
      { p: [0.3 * s, 1.6, -0.72], ru: 0.16, rv: 0.28, w: ['chest', 1], c: body(1.4) }, { p: [0.4 * s, 1.44, -0.76], ru: 0.26, rv: 0.4, w: ['chest', 0.75, fu, 0.25], c: body(1.3) },
      { p: [0.49 * s, 1.16, -0.8], ru: 0.29, rv: 0.36, w: ['chest', 0.3, fu, 0.7], c: body(1.1) }, { p: [0.5 * s, 0.88, -0.8], ru: 0.25, rv: 0.29, w: [fu, 1], c: body(0.9) },
      { p: [x, 0.62, -0.8], ru: 0.225, rv: 0.25, w: [fu, 0.5, fl, 0.5], c: body(0.7) }, { p: [x, 0.3, -0.82], ru: 0.21, rv: 0.225, w: [fl, 1], c: body(0.4) },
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
  const o = LOOKS[i], skel = makeSkeleton(JOINTS), mesh = new THREE.SkinnedMesh(keptShape('whitebear' + i, () => shape(o)), bodyMaterial());
  mesh.add(skel.root); mesh.bind(new THREE.Skeleton(skel.list)); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const root = new THREE.Group(); root.add(mesh); root.rotation.order = 'YXZ'; return { root, mesh, bones: skel.bones, list: skel.list };
}

/* how it moves is the bear's (actors/bear.js), and three things of its own laid over it: `low`, belly to the snow, as it comes round; `lie`, all the way
   down with its chin out along the ground; `tall`, up on its hind legs with its arms hung and nothing said */
class Anim extends BearAnim {
  constructor(rig, sc, r) { super(rig, sc, r); this.low = 0; this.lie = 0; this.tall = 0; this.to = { low: 0, lie: 0, tall: 0 }; }
  update(dt, s) {
    super.update(dt, s); if (s.mode === 'dead') return;
    const k = 1 - Math.exp(-3.2 * dt), b = this.b; for (const n of ['low', 'lie', 'tall']) this[n] += ((s.action || s.mode === 'stagger' ? 0 : this.to[n]) - this[n]) * k;
    const A = s.action, d = A && A.def, t = A ? A.t : 0, leap = d && (d.pose === 'swipe' || d.pose === 'bite' ? 1 : d.pose === 'charge' && d.leap !== undefined && t > d.leap - 0.1 && t < d.land + 0.3 ? 1.3 : 0) || 0; this.tuck = (this.tuck || 0) + (leap - (this.tuck || 0)) * (1 - Math.exp(-14 * dt));
    /* its haunches come up under it as it strikes, and never trail right out behind */
    for (const n of ['hl', 'hr']) { const u = b[n + 'U'].rotation, l = b[n + 'L'].rotation; u.x = Math.max(u.x, -0.62) + 0.5 * this.tuck; l.x -= 0.62 * this.tuck; }
    const { low, lie, tall } = this, down = Math.max(low * 0.36, lie * 0.72); if (down + tall < 0.01) return;
    b.hips.position.y -= down;
    for (const n of ['fl', 'fr']) { b[n + 'U'].rotation.x += down * 1.7 + lie * 0.35; b[n + 'L'].rotation.x -= down * 2.3 + lie * 0.1; }
    for (const n of ['hl', 'hr']) { b[n + 'U'].rotation.x += down * 1.9; b[n + 'L'].rotation.x -= down * 2.6; }
    b.neck.rotation.x -= 0.3 * low + 0.36 * lie; b.head.rotation.x += 0.26 * low + 0.36 * lie;
    if (tall > 0.01) { const r = tall * 1.12; b.hips.rotation.x += r; b.hips.position.y += tall * 0.12; b.hips.position.z -= tall * 0.45; b.neck.rotation.x -= r * 0.62; b.head.rotation.x -= r * 0.42; for (const n of ['hl', 'hr']) b[n + 'U'].rotation.x -= r; for (const [n, q] of [['fl', 1], ['fr', -1]]) { b[n + 'U'].rotation.x -= 0.25 * tall; b[n + 'U'].rotation.z += 0.16 * q * tall; b[n + 'L'].rotation.x -= 0.5 * tall; } }
    this.root.updateMatrixWorld(true);
  }
}

/* ---------------- the hunt ---------------- */
export const HUNT = { see: 36, lose: 47, near: 13, warn: 0.85, ring: 11.5, swap: 0.24, most: 14, least: 5, found: 3.2, stand: 2.6, turn: 4.2, first: 3.4, back: 1.15, slow: 0.999 };
const mateOf = (f) => (f.mate && !f.mate.gone && G.foes.includes(f.mate) ? f.mate : (f.mate = G.foes.find((o) => o.id === f.row.mate) || null));
/* one object a pair, made by whichever thinks first */
function huntOf(f) { const m = mateOf(f); if (f.hunt && (!m || m.hunt === f.hunt)) return f.hunt; const h = (m && m.hunt) || f.hunt || { stage: 'rest', t: 0, on: null, onT: 0, took: 0, huff: 0, side: 1, over: 0, glance: 0 }; f.hunt = h; if (m) m.hunt = h; return h; }
const to = (h, s) => { h.stage = s; h.t = 0; };
const still = (f, dt) => { f.vel.x = damp(f.vel.x, 0, 7, dt); f.vel.z = damp(f.vel.z, 0, 7, dt); };
const face = (f, x, z, dt, k = 3) => { f.yaw = dampAngle(f.yaw, Math.atan2(f.pos.x - x, f.pos.z - z), k, dt); };
function breath(f, dt, k) {
  if (!G.fx || G.noDraw) return; f.airT2 = (f.airT2 || 1) - dt; if (f.airT2 > 0) return; f.airT2 = (f.ai === 'fight' ? 0.9 : 2.3) * (0.85 + Math.random() * 0.3); f.anim.head(_h); const s = f.fx, c = f.fz;
  for (let i = 0; i < 6; i++) { const q = 0.5 + i * 0.22; G.fx.soft.emit(_h.x + s * 0.7, _h.y, _h.z + c * 0.7, s * q + (Math.random() - 0.5) * 0.2, 0.18 + Math.random() * 0.2, c * q + (Math.random() - 0.5) * 0.2, 1.2 + Math.random() * 0.8, (0.1 + i * 0.02) * k, 0.92, 0.95, 1, 0.5, 0, 1.2, 0.7); }
}
const alive = (f) => !!f && !f.dead && !f.gone;
/* both turn on you: the one that runs in, and the one that was being looked at */
function spring(h, by, other, quick) { by.aggro(true); if (alive(other)) { other.aggro(true); other.cool = Math.max(other.cool, 1.4); } h.on = quick ? by : alive(other) ? other : by; h.onT = 0; h.took = 0; h.huff = 0; to(h, 'fight'); }

function think(f, dt, tg, d) {
  const h = huntOf(f), m = mateOf(f), eye = f.row.eye, A = f.anim, mine = !alive(m) || eye; if (mine) h.t += dt; f.foot(f.pos.x, f.pos.z, f.yaw, f.pos.y, f.grounded); breath(f, dt, 1);
  f.gaze = null;
  if (f.ai === 'fight') { if (h.stage !== 'fight' && h.stage !== 'over' && h.stage !== 'alone') { spring(h, f, m, true); } A.to.low = A.to.tall = A.to.lie = 0; return fight(f, h, m, dt, tg, d); }
  if (f.ai === 'return') { A.to.low = A.to.tall = A.to.lie = 0; if (h.stage !== 'rest') { h.stage = 'rest'; h.t = 0; } if (alive(m) && m.ai === 'fight') { m.ai = 'return'; m.release(); } return false; }
  if (f.mode !== 'move' || f.act) return false;
  /* ---- before a blow */
  const near = tg && !tg.dead ? d : 1e9;
  if (h.stage === 'fight' || h.stage === 'over' || h.stage === 'alone') to(h, 'rest');
  if (!alive(m)) { A.to.lie = 0; return false; }   /* one left by itself is a bear as any other */
  if (h.stage === 'rest') {
    A.to.tall = 0; A.to.low = 0; A.to.lie = eye ? 0 : 1;
    if (eye && near < HUNT.see && !(tg.sneak && near > HUNT.near)) { const c = (f.fx * (tg.pos.x - f.pos.x) + f.fz * (tg.pos.z - f.pos.z)) / (d || 1); if (c > -0.2 || near < 16) { h.look = (h.look || 0) + dt; if (h.look > 0.4) { h.look = 0; to(h, 'eye'); f.goal = null; const r = (m.pos.x - tg.pos.x) * -(tg.pos.z - f.pos.z) + (m.pos.z - tg.pos.z) * (tg.pos.x - f.pos.x); /* the side it is on already: never across your eyes */ h.side = r > 0 ? 1 : -1; h.huff = 0; } } else h.look = 0; }
    if (eye) return false; still(f, dt); f.yaw = dampAngle(f.yaw, f.home.yaw, 2, dt); if (f.distHome() > 1.5) { A.to.lie = 0; f.steer(f.home.x, f.home.z, 1.6, dt); }
    if (near < 5) { spring(h, f, m, true); }   /* walked on to it where it lay */
    return true;
  }
  /* 'eye': the one stands, the other goes round */
  if (!tg || near > HUNT.lose || tg.dead) { if (eye) to(h, 'rest'); return true; }
  if (eye) {
    still(f, dt); face(f, tg.pos.x, tg.pos.z, dt); A.to.tall = h.t > 0.5 ? 1 : 0; A.to.lie = A.to.low = 0;
    /* it holds your eye; and every so often its own goes past you */
    h.glance -= dt; if (h.glance <= -0.9) h.glance = 1.9; f.gaze = h.glance < 0 ? m.headPos(_g) : tg.headPos(_g);
    if (near < HUNT.near * 0.62) spring(h, f, m, true);
    return true;
  }
  /* the flank: a wide way round, to the side of you that is turned from the first */
  const bx = tg.pos.x - m.pos.x, bz = tg.pos.z - m.pos.z, bl = Math.hypot(bx, bz) || 1, sx = -bz / bl * h.side, sz = bx / bl * h.side, wx = tg.pos.x + sx * HUNT.near + bx / bl * 4, wz = tg.pos.z + sz * HUNT.near + bz / bl * 4;
  A.to.lie = 0; A.to.low = 1; const left = Math.hypot(wx - f.pos.x, wz - f.pos.z), seen = (tg.fx * (f.pos.x - tg.pos.x) + tg.fz * (f.pos.z - tg.pos.z)) / (d || 1) > 0.55 && d < 24;
  if (h.huff > 0) { still(f, dt); face(f, tg.pos.x, tg.pos.z, dt, 9); h.huff -= dt; if (h.huff <= 0) { spring(h, f, m, false); f.cool = 0; if (f.token()) { f.begin(M.CHARGE, tg, d); h.on = f; } } return true; }
  if (h.t < 0.9) { still(f, dt); face(f, wx, wz, dt); return true; }
  /* looked straight at, it stops where it is and lies flat: it is found out, and it knows it; look for long and it comes */
  if (seen && left > 5) { h.found = (h.found || 0) + dt; still(f, dt); face(f, tg.pos.x, tg.pos.z, dt); A.to.lie = 1; if (h.found < HUNT.found) return true; }
  const ready = left < 2.4 || h.t > HUNT.most || near < 8 || (h.found || 0) >= HUNT.found;
  if (ready && near < 26 && (h.t > HUNT.least || near < 8)) { h.huff = HUNT.warn; h.found = 0; say('bear_huff', f.pos, 1); return true; }
  if (!f.stepT || f.stepT < G.t) { f.stepT = G.t + 1.1; say('mw_creep', f.pos, 0.8); }
  /* never through you: the way round is kept outside `near` */
  let gx = wx, gz = wz; const px = f.pos.x - tg.pos.x, pz = f.pos.z - tg.pos.z, pl = Math.hypot(px, pz) || 1; if (left > 7) { const a = Math.atan2(pz, px), b = Math.atan2(wz - tg.pos.z, wx - tg.pos.x), q = clamp(angDelta(a, b), -0.5, 0.5), r = Math.max(HUNT.near, pl * 0.93); gx = tg.pos.x + Math.cos(a + q) * r; gz = tg.pos.z + Math.sin(a + q) * r; }
  f.steer(gx, gz, left > 9 ? 4.6 : 3, dt); return true;
}
const _g = new V3();
/* in the fight: true when it has seen to itself this frame */
function fight(f, h, m, dt, tg, d) {
  const both = alive(m); if (!tg) return false;
  if (!both) {
    /* the other is down. It goes to it, and stands; that is yours to use. Then it is alone */
    if (h.stage === 'fight') { to(h, 'over'); if (f.act && f.act.def !== M.MAUL && f.act.def !== M.MAUL2) { f.act = null; } f.release(); say('bear_groan', f.pos, 0.9); }
    if (h.stage === 'over') {
      if (f.act || f.mode !== 'move') return false; const dead = m && m.dead ? m : null, l = dead ? f.dist(dead) : 0;
      if (dead && l > 2.8 && l < 26 && h.t < 3) f.steer(dead.pos.x, dead.pos.z, 5, dt); else still(f, dt); if (dead) f.gaze = dead.pos; f.anim.to.low = 0.55; f.cool = 0.2; if (h.t < HUNT.stand + (dead ? Math.min(1.5, l * 0.1) : 0)) return true;
      to(h, 'alone'); f.rate = HUNT.back; f.turn = BEAR.turn; f.begin(M.RAGE, tg, d); return true;
    }
    return false;
  }
  if (f.ai !== 'fight' || m.ai !== 'fight') { if (m.ai === 'idle') m.aggro(true); return false; }
  if (f.row.eye) h.onT += dt;
  if (!alive(h.on)) h.on = f;
  if (h.on === f || f.act || f.mode !== 'move') return false;
  /* it goes round to your back, and it is not in a hurry; then it says so, and runs */
  const o = h.on, ax = tg.pos.x - o.pos.x, az = tg.pos.z - o.pos.z, al = Math.hypot(ax, az) || 1, gx = tg.pos.x + ax / al * HUNT.ring, gz = tg.pos.z + az / al * HUNT.ring, px = f.pos.x - tg.pos.x, pz = f.pos.z - tg.pos.z, a = Math.atan2(pz, px), b = Math.atan2(gz - tg.pos.z, gx - tg.pos.x), q = angDelta(a, b);
  if (h.huff > 0) { still(f, dt); face(f, tg.pos.x, tg.pos.z, dt, 9); h.huff -= dt; if (h.huff <= 0) { if (busy(o) || (tg.down && tg.down.by) || !f.token()) h.huff = 0.12; else { h.on = f; h.onT = 0; h.took = 0; f.begin(d < 5.5 ? M.SWIPE : M.CHARGE, tg, d); o.cool = Math.max(o.cool, 1.2); } } return true; }
  if (h.onT > HUNT.turn && Math.abs(q) < 0.7 && d > 6.5 && !busy(o) && !tg.down) { h.huff = HUNT.warn; say('bear_huff', f.pos, 1); f.anim.to.low = 1; return true; }
  if (d < 7 && Math.abs(q) < 1.2) { const l = d || 1; f.vel.x = damp(f.vel.x, px / l * 4, 7, dt); f.vel.z = damp(f.vel.z, pz / l * 4, 7, dt); face(f, tg.pos.x, tg.pos.z, dt); return true; }
  const st = clamp(q, -0.6, 0.6), r = Math.max(HUNT.ring, Math.min(d * 0.95, 16)); if (Math.abs(q) < 0.12 && Math.abs(d - HUNT.ring) < 1.5) { still(f, dt); face(f, tg.pos.x, tg.pos.z, dt, 5); } else { f.steer(tg.pos.x + Math.cos(a + st) * r, tg.pos.z + Math.sin(a + st) * r, 5.6, dt); } return true;
}
const busy = (o) => !!o.act && o.act.def.pose !== 'roar' && o.act.def.pose !== 'rage';
/* its blows are the bear's own; which, and when, is the pair's. A pair does not roar as it turns on you: one of them has been silent on purpose */
const MIND = {
  aggro() {}, after(f, a, tg) { const h = f.hunt; f.beast0.after(f, a, tg); if (h && h.on === f) h.onT = Math.max(h.onT, 0); },
  tick(f, dt, tg, d) { if (f.ai !== 'fight') { f.anim.to.low = f.anim.to.low || 0; } f.beast0.tick(f, dt, tg, d); if (f.hunt && f.hunt.stage !== 'alone') f.rageDue = false; },
  pace(f, sp, dir, d) { return f.beast0.pace(f, sp, dir, d); },
  pick(f, d, tg) {
    const h = f.hunt, m = mateOf(f); if (!alive(m)) return f.beast0.pick(f, d, tg);
    if (h.on !== f || tg.down || busy(m) || h.huff > 0) return null; const reach = d - tg.radius;
    if (d >= M.CHARGE.minRange) { const l = d || 1, flee = (tg.vel.x * (tg.pos.x - f.pos.x) + tg.vel.z * (tg.pos.z - f.pos.z)) / l; if (flee > 4) return reach <= 9 ? M.CHASE : null; return h.onT > 2.5 && reach <= M.CHARGE.range && G.t - (f.chargeT ?? -99) > 7 ? ((f.chargeT = G.t), M.CHARGE) : null; }
    if (reach > M.SWIPE.range * 0.94) return null; f.stopped = 0; const hit = pressed(f, M.PARKED); answered(f); if (f.last !== M.CRASH && clearingDue(f, M.PARKED)) { cleared(f); return M.CRASH; }
    return !hit && f.last !== M.SLAM && rng('ai:' + f.id + ':' + f.swingN).chance(0.35) ? M.SLAM : M.SWIPE;
  },
};
G.on('blocked', (tgt, att) => { if (att && att.k && att.k.beast === MIND && att.act && att.act.def.pose === 'swipe') att.stopped = 1; });
/* one hurt badly while it was the one on you gives way, and the other comes between */
function hurt(f) { const h = f.hunt, m = mateOf(f); if (!h || h.stage !== 'fight' || h.on !== f || !alive(m)) return; const was = f.hp0 ?? f.hpMax; h.took += Math.max(0, was - f.hp) / f.hpMax; f.hp0 = f.hp; if (h.took >= HUNT.swap && !busy(f)) { h.took = 0; h.on = m; h.onT = 0; h.huff = 0; m.cool = Math.min(m.cool, 0.4); f.release(); say('bear_groan', f.pos, 0.6); } }

function attach(f, T) {
  const i = f.row.eye ? 0 : 1; f.rig = buildWhite(i); f.anim = new Anim(f.rig, f.scale * (i ? 1.05 : 1.14), T); f.beast0 = BEAR.beast; f.heavies = false; f.through = 0.6; f.dmgMod = (o, def) => (def.name === 'bear_bite' ? 0.62 : 1.08); /* (held down by one of two is worse than by one: its teeth are given less) */ f.rate = HUNT.slow; f.foot = walker(0.95, 0.42, 0.62, 0.52);
  const reset = f.reset.bind(f); f.reset = (...q) => { reset(...q); f.rate = HUNT.slow; f.hp0 = f.hpMax; f.rageDue = false; if (f.hunt) { f.hunt.stage = 'rest'; f.hunt.t = 0; f.hunt.huff = 0; f.hunt.on = null; } };
}
const KIND = { ...BEAR, hp: 285, power: 20, armor: 0.12, posture: 130, radius: 1.0, height: 2.0, nose: 2.6, mass: 6, sight: 34, leash: 75, turn: 6.5, keep: 3.6, gap: [0.7, 1.3], beast: MIND, think, hurt, attach, voice: '', gold: [0, 0], loot: [], name: 'White Bear' };
/* the pair, by the place each keeps: `a` stands in the open, `b` lies off to one side of the way to it */
export const pair = (id, a, b) => [['a', a, 'b'], ['b', b, 'a']].map(([k, [x, z, yaw], other], i) => ({ kind: 'whitebear', id: `mark:wild:bear:${id}:${k}`, mate: `mark:wild:bear:${id}:${other}`, eye: i === 0, x, z, yaw, zone: 'mark', own: KIND, alone: true, grade: 4, asIs: true }));
