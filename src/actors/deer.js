/* global THREE */
// The deer's body and what is a deer's own in how it moves (Session 3513): the one body for the herds that are only
// drawn (render/wildlife.js) and for the deer that are hunted (actors/foes.js). It stands on the wolf's bones, as it
// did, with three more: a jaw and two ears.
//   buildDeer({ fur, dark, kind })   kind: 'stag' (antlers, a thick neck, a deep chest), 'doe', 'fawn' (a big head and
//                                    ears on a small body, spotted). `antlers: true` is a stag, as it was
//   deerPose(anim, dt, s)            called by the gait (WolfAnim, `post`) when it has set the bones: the legs in a
//                                    walk, a trot and a bounding run, each foot planted through its stance and folded
//                                    through its swing; the ears, each turning on its own; the tail, which goes up
//                                    white when it runs; the jaw, which chews (`s.chew`); and the reach to the grass
import { Builder, makeSkeleton, bodyMaterial } from './rig.js';
import { clamp, damp, smooth, sat, lerp, TAU } from '../core/util.js';

export const DEER_BONES = [
  ['hips', null, 0, 1.0, 0.36], ['spine', 'hips', 0, 1.01, 0.03], ['chest', 'spine', 0, 1.0, -0.3], ['neck', 'chest', 0, 1.1, -0.44], ['head', 'neck', 0, 1.33, -0.55],
  ['tail', 'hips', 0, 1.04, 0.52], ['tail2', 'tail', 0, 0.98, 0.58],
  ['flU', 'chest', 0.1, 0.92, -0.32], ['flL', 'flU', 0.1, 0.48, -0.31], ['frU', 'chest', -0.1, 0.92, -0.32], ['frL', 'frU', -0.1, 0.48, -0.31],
  ['hlU', 'hips', 0.1, 0.94, 0.36], ['hlL', 'hlU', 0.1, 0.5, 0.45], ['hrU', 'hips', -0.1, 0.94, 0.36], ['hrL', 'hrU', -0.1, 0.5, 0.45],
  ['jaw', 'head', 0, 1.325, -0.6], ['earL', 'head', 0.058, 1.42, -0.5], ['earR', 'head', -0.058, 1.42, -0.5],
];

const _a = new THREE.Color(), _b = new THREE.Color();
const mix = (a, b, t) => _a.set(a).lerp(_b.set(b), t).getHex();
/* a tube whose rings may be taller above their middle than below (`rt`, `rb`) and whose colour may go round the ring:
   `c` is a colour, or a function of where on the ring a corner is (cos, sin: sin 1 is the side `v` points to) */
function tube(B, rings, o = {}) {
  const u = o.u || [1, 0, 0], v = o.v || [0, 1, 0], seg = o.seg || 10, first = [];
  const a = rings[0].p, b = rings[rings.length - 1].p;
  const cx = u[1] * v[2] - u[2] * v[1], cy = u[2] * v[0] - u[0] * v[2], cz = u[0] * v[1] - u[1] * v[0];
  const flip = cx * (b[0] - a[0]) + cy * (b[1] - a[1]) + cz * (b[2] - a[2]) < 0;
  const colOf = (r, c, s) => (typeof r.c === 'function' ? r.c(c, s) : r.c);
  rings.forEach((r, ri) => {
    first.push(B.pos.length / 3);
    for (let k = 0; k < seg; k++) {
      const th = (k / seg) * TAU, c = Math.cos(th), s = Math.sin(th), rv = s < 0 ? (r.rb ?? r.rt ?? r.rv) : (r.rt ?? r.rv);
      B.vert(r.p[0] + u[0] * c * r.ru + v[0] * s * rv, r.p[1] + u[1] * c * r.ru + v[1] * s * rv, r.p[2] + u[2] * c * r.ru + v[2] * s * rv, colOf(r, c, s), r.w);
    }
    if (ri > 0) {
      const p0 = first[ri - 1], p1 = first[ri];
      for (let k = 0; k < seg; k++) { const k1 = (k + 1) % seg, A = p0 + k, Bq = p0 + k1, C = p1 + k, D = p1 + k1; if (flip) B.ind.push(A, C, Bq, Bq, C, D); else B.ind.push(A, Bq, C, Bq, D, C); }
    }
  });
  const cap = (ri, rev) => {
    const r = rings[ri], c = B.vert(r.p[0], r.p[1], r.p[2], r.capC ?? colOf(r, 0, 0), r.w), p = first[ri];
    for (let k = 0; k < seg; k++) { const k1 = (k + 1) % seg; if (rev) B.ind.push(c, p + k1, p + k); else B.ind.push(c, p + k, p + k1); }
  };
  if (o.cap !== false) { cap(0, !flip); cap(rings.length - 1, flip); }
}

/* the trunk's rings, tail to breast: where along the body, how high its middle, half its width, and how far it stands
   above and hangs below its middle. The belly is tucked up before the haunch and deepest behind the elbow */
const TRUNK = [
  [0.57, 1.03, 0.05, 0.07, 0.1, 'hips'], [0.49, 1.035, 0.13, 0.14, 0.2, 'hips'], [0.32, 1.035, 0.17, 0.165, 0.235, 'hips'], [0.08, 1.02, 0.165, 0.15, 0.215, 'spine'],
  [-0.16, 1.0, 0.18, 0.165, 0.285, 'mid'], [-0.36, 0.995, 0.172, 0.19, 0.32, 'chest'], [-0.49, 0.99, 0.125, 0.16, 0.26, 'chest'], [-0.57, 0.985, 0.06, 0.09, 0.13, 'chest'],
];
const W_OF = { hips: ['hips', 1], spine: ['spine', 1], mid: ['spine', 0.5, 'chest', 0.5], chest: ['chest', 1] };

export function buildDeer(o = {}) {
  const kind = o.kind || (o.antlers ? 'stag' : 'doe'), stag = kind === 'stag', fawn = kind === 'fawn';
  const B = new Builder(DEER_BONES), fur = o.fur ?? 0x8a623c, dark = o.dark ?? 0x5a3e26;
  const back = mix(fur, dark, 0.7), belly = mix(fur, 0xe2d6bc, 0.72), white = 0xf1ecdf, sock = mix(dark, 0x1c1512, 0.25), hoof = 0x17110e, nose = 0x15100e, horn = 0x8f7a5c;
  const chestK = stag ? 1.1 : 1, neckK = stag ? 1.32 : fawn ? 0.88 : 1, legK = fawn ? 0.86 : stag ? 1.08 : 1, headK = fawn ? 1.16 : stag ? 1.04 : 1, earK = fawn ? 1.2 : 1;
  const H = ['head', 1];
  /* the coat goes round the body: dark along the back, the flank its own colour, pale under the belly */
  const coat = (c, s) => (s > 0 ? mix(fur, back, smooth(0.25, 0.9, s)) : mix(fur, belly, smooth(0.3, 0.8, -s)));

  // -- the trunk, and the white of the rump at its end
  tube(B, TRUNK.map(([z, y, ru, rt, rb, w], i) => {
    const k = i >= 4 ? chestK : 1;
    return { p: [0, y, z], ru: ru * (i >= 4 ? 1 + (chestK - 1) * 0.6 : 1), rt: rt * k, rb: rb * k, w: W_OF[w], c: i === 0 ? white : i === 1 ? (c, s) => (s < 0.45 && s > -0.7 && Math.abs(c) < 0.75 ? white : coat(c, s)) : coat };
  }), { seg: 14 });

  // -- the neck: its rings lie across it. The nape is the back's colour and the throat is pale
  const nv = [0, 0.3, 0.954], throat = (k, a = 1) => (c, s) => (s > 0 ? mix(fur, back, smooth(0.3, 0.95, s) * 0.8) : mix(fur, belly, smooth(k, 1, -s) * a));   /* `a`: how pale; it fades out toward the chest, so the bib has no edge */
  tube(B, [
    { p: [0, 1.03, -0.4], ru: 0.1 * neckK, rt: 0.15 * neckK, rb: 0.16 * neckK, w: ['chest', 0.65, 'neck', 0.35], c: throat(0.5, 0.3) },
    { p: [0, 1.13, -0.45], ru: 0.08 * neckK, rt: 0.105 * neckK, rb: 0.115 * neckK, w: ['neck', 1], c: throat(0.45, 0.65) },
    { p: [0, 1.25, -0.49], ru: 0.062 * neckK, rt: 0.075 * neckK, rb: 0.082 * neckK, w: ['neck', 0.65, 'head', 0.35], c: throat(0.35) },
    { p: [0, 1.365, -0.5], ru: 0.052, rt: 0.055, rb: 0.065, w: H, c: throat(0.2) },
  ], { v: nv, seg: 10 });

  // -- the head, built about its bone so that a fawn's can be made bigger. Brow to nose, pale under the chin
  const hb = [0, 1.33, -0.55], hp = (x, y, z) => [hb[0] + (x - hb[0]) * headK, hb[1] + (y - hb[1]) * headK, hb[2] + (z - hb[2]) * headK * (fawn ? 0.86 : 1)];
  const face = (c, s) => (s > -0.35 ? mix(fur, back, 0.3 * sat(s)) : mix(fur, belly, smooth(0.35, 0.8, -s)));
  tube(B, [
    { p: hp(0, 1.375, -0.455), ru: 0.042 * headK, rt: 0.046 * headK, rb: 0.05 * headK, w: H, c: face },
    { p: hp(0, 1.385, -0.535), ru: 0.074 * headK, rt: 0.068 * headK, rb: 0.078 * headK, w: H, c: face },
    { p: hp(0, 1.375, -0.63), ru: 0.066 * headK, rt: 0.054 * headK, rb: 0.07 * headK, w: H, c: face },
    { p: hp(0, 1.355, -0.74), ru: 0.046 * headK, rt: 0.04 * headK, rb: 0.05 * headK, w: H, c: face },
    { p: hp(0, 1.338, -0.83), ru: 0.037 * headK, rt: 0.033 * headK, rb: 0.038 * headK, w: H, c: (c, s) => (s > -0.3 ? mix(fur, dark, 0.35) : white) },
    { p: hp(0, 1.33, -0.872), ru: 0.027 * headK, rt: 0.025 * headK, rb: 0.026 * headK, w: H, c: nose },
  ], { seg: 10 });
  /* the jaw, on a bone of its own, so that it chews: it lies within the muzzle and shows when it drops */
  tube(B, [
    { p: hp(0, 1.325, -0.62), ru: 0.03 * headK, rt: 0.01, rb: 0.016, w: ['jaw', 1], c: belly },
    { p: hp(0, 1.315, -0.74), ru: 0.026 * headK, rt: 0.01, rb: 0.014, w: ['jaw', 1], c: belly },
    { p: hp(0, 1.31, -0.83), ru: 0.018 * headK, rt: 0.008, rb: 0.01, w: ['jaw', 1], c: belly },
  ], { seg: 6 });
  for (const sx of [1, -1]) {
    /* the eye: large, dark, set at the side of the brow, with a pale ring before it */
    B.ellipsoid(hp(0.062 * sx, 1.395, -0.585), [0.014 * headK, 0.017 * headK, 0.02 * headK], 0x0d0907, H, { ws: 6, hs: 4 });
    B.ellipsoid(hp(0.056 * sx, 1.39, -0.625), [0.012 * headK, 0.014 * headK, 0.016 * headK], belly, H, { ws: 5, hs: 3 });
    /* the ear: a leaf as long as the head is deep, pale within and dark at the tip, on a bone of its own */
    const eb = [0.058 * sx, 1.42, -0.5], ax = [0.52 * sx, 0.84, 0.16], eu = [0.85, -0.52 * sx, 0], ev = [0.1 * sx, 0.12, -0.99], L = 0.17 * earK, E = [sx > 0 ? 'earL' : 'earR', 1];
    const ep = (t) => [eb[0] + ax[0] * L * t, eb[1] + ax[1] * L * t, eb[2] + ax[2] * L * t], ear = (tip) => (c, s) => (s > 0.1 ? mix(belly, 0xd9a892, 0.35) : mix(fur, dark, tip));
    tube(B, [
      { p: ep(0), ru: 0.02 * earK, rv: 0.016, w: ['head', 0.5, E[0], 0.5], c: ear(0.2) },
      { p: ep(0.4), ru: 0.046 * earK, rv: 0.013, w: E, c: ear(0.3) },
      { p: ep(0.75), ru: 0.034 * earK, rv: 0.009, w: E, c: ear(0.6) },
      { p: ep(1), ru: 0.008, rv: 0.004, w: E, c: ear(1) },
    ], { u: eu, v: ev, seg: 6 });

    // -- the legs. Fore: a shoulder laid on the chest, the forearm, a knee, the cannon bone, a fetlock and a cloven hoof
    const x = 0.105 * sx, fu = sx > 0 ? 'flU' : 'frU', fl = sx > 0 ? 'flL' : 'frL', hu = sx > 0 ? 'hlU' : 'hrU', hl = sx > 0 ? 'hlL' : 'hrL', lz = [0, 0, 1];
    const leg = (c, s) => mix(fur, belly, 0.5 * sat(-c * sx * 1.4));    // paler on the inside
    tube(B, [
      { p: [x * 0.9, 1.06, -0.33], ru: 0.07 * legK, rv: 0.13 * legK, w: ['chest', 0.7, fu, 0.3], c: leg },
      { p: [x, 0.88, -0.33], ru: 0.062 * legK, rv: 0.105 * legK, w: ['chest', 0.3, fu, 0.7], c: leg },
      { p: [x, 0.73, -0.325], ru: 0.052 * legK, rv: 0.078 * legK, w: [fu, 1], c: leg },
      { p: [x, 0.53, -0.315], ru: 0.035 * legK, rv: 0.044 * legK, w: [fu, 0.8, fl, 0.2], c: leg },
      { p: [x, 0.475, -0.315], ru: 0.034 * legK, rv: 0.04 * legK, w: [fu, 0.5, fl, 0.5], c: mix(fur, sock, 0.3) },
      { p: [x, 0.42, -0.31], ru: 0.026 * legK, rv: 0.03 * legK, w: [fl, 1], c: mix(fur, sock, 0.5) },
      { p: [x, 0.15, -0.31], ru: 0.022 * legK, rv: 0.025 * legK, w: [fl, 1], c: sock },
      { p: [x, 0.105, -0.312], ru: 0.027 * legK, rv: 0.031 * legK, w: [fl, 1], c: sock },
      { p: [x, 0.05, -0.33], ru: 0.025 * legK, rv: 0.036 * legK, w: [fl, 1], c: hoof },
      { p: [x, 0, -0.34], ru: 0.022 * legK, rv: 0.034 * legK, w: [fl, 1], c: hoof },
    ], { v: lz, seg: 8 });
    /* hind: a haunch, the stifle forward of it, the gaskin back to a hock that stands behind, and the cannon down */
    tube(B, [
      { p: [x * 0.8, 1.08, 0.34], ru: 0.08 * legK, rv: 0.17 * legK, w: ['hips', 0.7, hu, 0.3], c: leg },
      { p: [x * 0.95, 0.9, 0.325], ru: 0.075 * legK, rv: 0.16 * legK, w: ['hips', 0.3, hu, 0.7], c: leg },
      { p: [x * 1.05, 0.75, 0.33], ru: 0.062 * legK, rv: 0.11 * legK, w: [hu, 1], c: leg },
      { p: [x, 0.62, 0.39], ru: 0.046 * legK, rv: 0.078 * legK, w: [hu, 1], c: leg },
      { p: [x, 0.52, 0.45], ru: 0.031 * legK, rv: 0.044 * legK, w: [hu, 0.6, hl, 0.4], c: mix(fur, sock, 0.3) },
      { p: [x, 0.46, 0.455], ru: 0.027 * legK, rv: 0.036 * legK, w: [hl, 1], c: mix(fur, sock, 0.5) },
      { p: [x, 0.16, 0.435], ru: 0.022 * legK, rv: 0.026 * legK, w: [hl, 1], c: sock },
      { p: [x, 0.11, 0.43], ru: 0.027 * legK, rv: 0.031 * legK, w: [hl, 1], c: sock },
      { p: [x, 0.05, 0.41], ru: 0.025 * legK, rv: 0.036 * legK, w: [hl, 1], c: hoof },
      { p: [x, 0, 0.4], ru: 0.022 * legK, rv: 0.034 * legK, w: [hl, 1], c: hoof },
    ], { v: lz, seg: 8 });

    // -- a stag's antlers: a beam up, out and back that comes forward at its top, with a brow tine and two more
    if (stag) {
      const P = (x0, y, z) => [x0 * sx, y, z], tine = (pts, r0) => tube(B, pts.map((p, i) => ({ p, ru: r0 * (1 - i / (pts.length - 1) * 0.8), rv: r0 * (1 - i / (pts.length - 1) * 0.8), w: H, c: i === pts.length - 1 ? 0xd9ccae : mix(horn, 0x4f4030, 0.5 * (1 - i / pts.length)) })), { u: [1, 0, 0], v: [0, 0, 1], seg: 5 });
      tine([P(0.04, 1.425, -0.52), P(0.075, 1.53, -0.49), P(0.135, 1.68, -0.45), P(0.185, 1.83, -0.46), P(0.18, 1.96, -0.54), P(0.15, 2.04, -0.63)], 0.025);
      tine([P(0.055, 1.47, -0.51), P(0.075, 1.52, -0.6), P(0.085, 1.6, -0.68)], 0.016);
      tine([P(0.135, 1.68, -0.45), P(0.17, 1.76, -0.56), P(0.18, 1.87, -0.62)], 0.015);
      tine([P(0.185, 1.83, -0.46), P(0.23, 1.93, -0.4), P(0.24, 2.03, -0.38)], 0.015);
    }
  }
  /* the tail: short, brown above and white beneath, on the white of the rump. Hanging, the white is hidden against the
     body; thrown up, it is what is seen from behind */
  tube(B, [
    { p: [0, 1.085, 0.555], ru: 0.04, rv: 0.03, w: ['hips', 0.5, 'tail', 0.5], c: (c, s) => (s > 0.35 ? mix(fur, dark, 0.45) : white) },
    { p: [0, 0.99, 0.6], ru: 0.058, rv: 0.024, w: ['tail', 0.5, 'tail2', 0.5], c: (c, s) => (s > 0.82 ? mix(fur, white, 0.35) : white) },
    { p: [0, 0.9, 0.6], ru: 0.044, rv: 0.018, w: ['tail2', 1], c: white },
    { p: [0, 0.84, 0.59], ru: 0.01, rv: 0.008, w: ['tail2', 1], c: white },
  ], { v: [0, 0, 1], seg: 8 });
  /* a fawn's spots: two rows along each side of the back */
  if (fawn) {
    for (let i = 0; i < 9; i++) for (const sx of [1, -1]) for (const [a, o2] of [[1.05, 0], [0.55, 0.04]]) {
      const z = 0.4 - i * 0.1 - o2, k = TRUNK.findIndex((r) => r[0] < z), r0 = TRUNK[Math.max(0, k - 1)], r1 = TRUNK[Math.max(0, k)], t = r0 === r1 ? 0 : (z - r0[0]) / (r1[0] - r0[0]);
      const y = lerp(r0[1], r1[1], t), ru = lerp(r0[2], r1[2], t), rt = lerp(r0[3], r1[3], t);
      B.ellipsoid([Math.cos(a) * ru * sx, y + Math.sin(a) * rt, z], [0.016, 0.014, 0.02], 0xf4ecd8, z > 0.2 ? ['hips', 1] : z > -0.05 ? ['spine', 1] : ['chest', 1], { ws: 5, hs: 3 });
    }
  }
  const skel = makeSkeleton(DEER_BONES), mesh = new THREE.SkinnedMesh(B.geometry(), bodyMaterial());
  mesh.add(skel.root); mesh.bind(new THREE.Skeleton(skel.list)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const root = new THREE.Group(); root.add(mesh); root.rotation.order = 'YXZ';
  return { root, mesh, bones: skel.bones, list: skel.list, kind };
}

/* how a leg goes through one stride: `f` is where in the stride it is (0 to 1), `duty` how much of the stride its foot
   is on the ground. Planted, the leg swings back at an even rate, which is the ground going by under a foot that does
   not slide; lifted, it comes forward with the lower leg folded. Returns [the upper leg's swing, the fold] */
function stride(f, duty, amp, fold) {
  if (f < duty) return [amp * (1 - 2 * f / duty), 0];
  const t = (f - duty) / (1 - duty);
  return [-amp * Math.cos(Math.PI * t), Math.sin(Math.PI * t) ** 0.8 * fold];
}
const LEGS = [['flU', 'flL', [0.25, 0.5, 0.5], 0], ['frU', 'frL', [0.75, 1.0, 0.58], 0], ['hlU', 'hlL', [0, 0, 0], 1], ['hrU', 'hrL', [0.5, 0.5, 0.07], 1]];
/* first guesses: how far a stride carries it at a walk, a trot and a bound, and the speeds (in body lengths, as the
   gait counts them) at which it changes */
export const GAIT = { stride: [0.95, 1.55, 3.3], trot: [1.7, 2.6], bound: [4.0, 5.4] };

export function deerPose(A, dt, s) {
  const b = A.b, X = A.deer || (A.deer = { ph: Math.random(), ear: [0, 0], earTo: [0, 0], back: 0, et: 0, flag: 0, flick: 0, ft: 3 + Math.random() * 6, gz: 0, chew: 0, t: Math.random() * 9 });
  const v = Math.hypot(s.vx || 0, s.vz || 0) / A.sc, go = sat(v / 0.45), trot = smooth(GAIT.trot[0], GAIT.trot[1], v), bound = smooth(GAIT.bound[0], GAIT.bound[1], v);
  X.t += dt;
  // -- the legs
  const len = lerp(lerp(GAIT.stride[0], GAIT.stride[1], trot), GAIT.stride[2], bound);
  if (v > 0.12) X.ph = (X.ph + dt * v / len) % 1;
  const duty = lerp(lerp(0.62, 0.46, trot), 0.3, bound), amp = lerp(lerp(0.3, 0.42, trot), 0.72, bound) * go, fold = lerp(lerp(0.85, 1.1, trot), 1.55, bound) * go;
  for (const [u, l, off, hind] of LEGS) {
    const f = (X.ph + lerp(lerp(off[0], off[1], trot), off[2], bound)) % 1, [sw, fo] = stride(f, duty, amp, fold);
    b[u].rotation.x = sw + (hind ? 0.1 * bound : -0.05 * bound) - (hind ? b.hips.rotation.x : 0);
    b[l].rotation.x = -fo * (hind ? 0.8 : 1);
  }
  /* bounding, the whole body goes up off the hind feet and comes down on the fore, and rocks as it does */
  if (bound > 0.01) {
    b.hips.position.y += 0.1 * bound * Math.sin(TAU * (X.ph - 0.1));
    A.root.rotation.x += 0.12 * bound * Math.cos(TAU * (X.ph - 0.18));
    b.spine.rotation.x += 0.1 * bound * Math.sin(TAU * (X.ph - 0.45));
  }
  // -- the reach to the grass: the neck's root let down, so that the nose is in it
  X.gz = damp(X.gz, s.graze ? 1 : 0, 2.5, dt);
  const rest = A.neckY ?? (A.neckY = b.neck.position.y);
  b.neck.position.y = rest - 0.1 * X.gz;
  if (X.gz > 0.3) { b.head.rotation.x += Math.sin(X.t * 5.3) * 0.05 * X.gz; b.head.rotation.y += Math.sin(X.t * 0.9) * 0.12 * X.gz; }
  // -- the jaw: it chews with the head up, a little sideways, and works at the grass with the head down
  X.chew = damp(X.chew, s.chew || X.gz > 0.6 ? 1 : 0, 5, dt);
  b.jaw.rotation.set(-(0.015 + 0.06 * (0.5 + 0.5 * Math.sin(X.t * 8.2))) * X.chew, 0, Math.sin(X.t * 8.2 + 1.1) * 0.1 * X.chew);
  // -- the ears: each turns on its own, now and then; both forward at what it watches; laid back when it runs
  const flee = s.flee || bound > 0.5;
  if ((X.et -= dt) <= 0) {
    X.et = s.alert ? 0.5 + Math.random() * 1.4 : 0.7 + Math.random() * 2.6;
    const k = Math.random() < 0.5 ? 0 : 1;
    if (s.alert) { X.earTo[0] = (Math.random() - 0.5) * 0.25; X.earTo[1] = (Math.random() - 0.5) * 0.25; if (Math.random() < 0.3) X.earTo[k] = (k ? -1 : 1) * 1.1; }
    else X.earTo[k] = (Math.random() - 0.35) * 1.7 * (k ? -1 : 1);
  }
  X.back = damp(X.back, flee ? 1 : 0, 6, dt);
  for (let k = 0; k < 2; k++) { X.ear[k] = damp(X.ear[k], X.earTo[k], 11, dt); (k ? b.earR : b.earL).rotation.set(0.95 * X.back - 0.12 * (s.alert ? 1 : 0), X.ear[k] * (1 - X.back), (k ? 1 : -1) * 0.25 * X.back); }
  // -- the tail: up and white when it runs; at rest it hangs, and flicks now and then
  X.flag = damp(X.flag, flee ? 1 : s.alert ? 0.35 : 0, flee ? 9 : 3, dt);
  if ((X.ft -= dt) <= 0) { X.ft = 2.5 + Math.random() * 7; X.flick = 0.5; }
  X.flick = Math.max(0, X.flick - dt);
  b.tail.rotation.x = lerp(b.tail.rotation.x * 0.5, -2.45 + Math.sin(X.t * 10) * 0.12, X.flag);
  b.tail2.rotation.x = lerp(b.tail2.rotation.x, -0.25, X.flag);
  b.tail.rotation.y = Math.sin(X.t * 21) * 0.55 * sat(X.flick * 4) * (1 - X.flag);
  A.root.updateMatrixWorld(true);
}
