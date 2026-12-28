/* global THREE */
// The goats of the old road's pasture (world/oldroad.js; Session 3452). Michael, 23 Dec 2026, of the drawn ones that
// stood there: "the goats up there are entirely for show / cannot be interacted with, and also look unfinished."
// They are a kind of the game's own now, game as the deer are (`prey`): a blow lands, they bolt and the herd with
// them, and one that is killed leaves its meat and, most times, its hide.
//   the body   on the wolf's bones, so the beasts' ragdoll takes it, with a jaw and two ears of its own: a deep barrel
//              under a long coat laid in locks (the bear's `coat`), a skirt of it along the flanks, breeches, a beard,
//              horns swept back and ringed, a slotted eye. Four coats: a big dark billy, a white nanny, a pied one
//              (black before, white behind) and a kid.
//   alive      it grazes and nibbles, lifts its head and chews, ambles, flicks an ear and its tail, calls now and then.
//              It looks up at one who comes within `heed` metres and turns its head after them, trots off from one
//              inside `shy` (one who then stands quiet for `ease` seconds is got used to), and bolts from one inside `bolt`, from one who runs at it inside `rush`, and from a blow
//              to it or to another of the herd. One who is crouched gets `creep` times as near.
//   the edge   its whole world is the pasture's turf (`PASTURE`, in the road's own frame): every place it goes to is
//              chosen inside it and clear of what stands on it, and its body is held inside it besides (`fence`), so
//              that nothing, a blow least of all, puts one over the side. Cornered at the far end it stands at bay,
//              and breaks past along the other wall when it is come at.
// The mind is the kind's `think` (actors/foes.js asks it first), and the foe's own `ai` still says 'flee' while one
// bolts, so the eye on the page and a blow from hiding read a goat as they read a deer. Its name, what it leaves and
// every number are first guesses.
import { G, say } from '../game/ctx.js';
import { Builder, makeSkeleton, bodyMaterial } from './rig.js';
import { keptShape } from './builder.js';
import { Ragdoll } from './ragdoll.js';
import { coat, tuft, shade, mix } from './bear.js';
import { Zones } from '../world/collide.js';
import { ROAD, PASTURE, roadAt, roadOf, ROAD_YAW } from '../world/oldroad.js';
import { clamp, damp, dampAngle, angDelta, sat, rng, TAU } from '../core/util.js';

/* how near one may come: metres, and `creep` what crouching makes of them; `clear` and `secs` end a bolt; `trot` is the
   pace it shies at (it runs at the kind's `run`, quicker than a jog and slower than a sprint) */
export const GOAT = { heed: 12, shy: 5.5, bolt: 2.6, rush: 9, creep: 0.35, clear: 13, secs: 8, trot: 2.9, bay: 1.9, ease: 7 };
const GOAT_BONES = [
  ['hips', null, 0, 0.62, 0.3], ['spine', 'hips', 0, 0.62, 0.03], ['chest', 'spine', 0, 0.62, -0.24], ['neck', 'chest', 0, 0.7, -0.33], ['head', 'neck', 0, 0.93, -0.5],
  ['jaw', 'head', 0, 0.8805, -0.522], ['earL', 'head', 0.0506, 0.9465, -0.478], ['earR', 'head', -0.0506, 0.9465, -0.478],
  ['tail', 'hips', 0, 0.72, 0.43], ['tail2', 'tail', 0, 0.79, 0.47],
  ['flU', 'chest', 0.085, 0.55, -0.25], ['flL', 'flU', 0.085, 0.27, -0.25], ['frU', 'chest', -0.085, 0.55, -0.25], ['frL', 'frU', -0.085, 0.27, -0.25],
  ['hlU', 'hips', 0.095, 0.57, 0.3], ['hlL', 'hlU', 0.095, 0.29, 0.37], ['hrU', 'hips', -0.095, 0.57, 0.3], ['hrL', 'hrU', -0.095, 0.29, 0.37],
];
/* the four coats. `front` and `rear` are the coat before and behind the girth, `leg` the shins, `face` the muzzle's
   end; `horn` is [length of its arc's radius, how far round it goes, its root's thickness, how far it splays] */
const HORN = 0x4a4238, HORN2 = 0x70665a, HOOF = 0x241e1a;
export const LOOKS = {
  billy: { size: 1.2, front: 0x6e5a44, rear: 0x7c684e, belly: 0xa8977a, leg: 0x2e2620, face: 0x2c2520, blaze: 0xb7a688, horn: [0.3, 1.9, 0.027, 0.16], beard: 0.2, crest: 0x4e3f30, shag: 1.25, hp: 30 },
  white: { size: 1, front: 0xe6dfce, rear: 0xe2dbc9, belly: 0xd3cab4, leg: 0xcfc6b2, face: 0xcabfae, horn: [0.17, 1.35, 0.017, 0.07], beard: 0.11, udder: true, shag: 1 },
  pied: { size: 0.96, front: 0x2a2521, rear: 0xe4ddcb, belly: 0xd3cab4, leg: 0x26211d, legRear: 0xcfc6b2, face: 0x1c1816, horn: [0.2, 1.5, 0.018, 0.09], beard: 0.12, udder: true, shag: 1.1 },
  kid: { size: 0.58, front: 0xdcd0b8, rear: 0x94714c, belly: 0xd8ccb4, leg: 0x8a6a48, face: 0xcfc2aa, horn: [0.035, 0.7, 0.013, 0.01], beard: 0, shag: 0.7, hp: 8, radius: 0.24 },
};
const X = [1, 0, 0], Y = [0, 1, 0];

function goatShape(o, R) {
  const B = new Builder(GOAT_BONES), H = ['head', 1], J = ['jaw', 1], kid = !o.beard && !o.udder && o.size < 0.7;
  const dk = (c) => shade(c, 0.72);
  // ---- the barrel, rump to breast: deep, the belly hung under the spine, a sharp back
  const trunk = [
    { p: [0, 0.63, 0.47], ru: 0.05, rv: 0.065, w: ['hips', 1], c: dk(o.rear) },
    { p: [0, 0.625, 0.38], ru: 0.132, rv: 0.15, w: ['hips', 1], c: o.rear },
    { p: [0, 0.615, 0.2], ru: 0.163, rv: 0.172, rvF: 0.185, w: ['hips', 0.55, 'spine', 0.45], c: o.rear },
    { p: [0, 0.61, 0.03], ru: 0.172, rv: 0.178, rvF: 0.205, w: ['spine', 1], c: o.rear },
    { p: [0, 0.615, -0.12], ru: 0.16, rv: 0.176, rvF: 0.19, w: ['spine', 0.5, 'chest', 0.5], c: o.front },
    { p: [0, 0.625, -0.25], ru: 0.138, rv: 0.172, w: ['chest', 1], c: o.front },
    { p: [0, 0.64, -0.35], ru: 0.092, rv: 0.125, w: ['chest', 0.7, 'neck', 0.3], c: o.front },
    { p: [0, 0.65, -0.4], ru: 0.045, rv: 0.06, w: ['chest', 0.5, 'neck', 0.5], c: dk(o.front) },
  ];
  B.tube(trunk, { u: X, v: Y, seg: 11 });
  // ---- the neck, up and forward out of the breast, and the head on it: a long flat face and a narrow muzzle
  const NV = [0, 0.6, 0.8], neck = [
    { p: [0, 0.65, -0.3], ru: 0.104, rv: 0.135, w: ['chest', 0.6, 'neck', 0.4], c: o.front },
    { p: [0, 0.75, -0.37], ru: 0.08, rv: 0.1, w: ['neck', 1], c: o.front },
    { p: [0, 0.85, -0.44], ru: 0.066, rv: 0.08, w: ['neck', 0.6, 'head', 0.4], c: o.front },
    { p: [0, 0.93, -0.495], ru: 0.058, rv: 0.064, w: H, c: o.front },
  ];
  B.tube(neck, { u: X, v: NV, seg: 9 });
  /* the head is drawn about where its bone stood at first, a tenth larger, and set on the neck's end */
  B.xf = (x, y, z) => [x * 1.1, (y - 0.99) * 1.1 + 0.93, (z + 0.52) * 1.1 - 0.5];
  B.tube([
    { p: [0, 1.0, -0.455], ru: 0.044, rv: 0.05, w: H, c: o.front },
    { p: [0, 1.0, -0.53], ru: 0.058, rv: 0.06, w: H, c: o.front },
    { p: [0, 0.985, -0.6], ru: 0.05, rv: 0.05, w: H, c: o.blaze || o.front },
    { p: [0, 0.96, -0.67], ru: 0.039, rv: 0.038, w: H, c: o.face },
    { p: [0, 0.94, -0.725], ru: 0.032, rv: 0.029, w: H, c: o.face },
    { p: [0, 0.932, -0.752], ru: 0.022, rv: 0.019, w: H, c: 0x3a2e2a },
  ], { u: X, v: Y, seg: 9 });
  /* the lower jaw, a bone of its own: it chews, and opens to call */
  B.tube([
    { p: [0, 0.955, -0.555], ru: 0.036, rv: 0.02, w: J, c: o.front },
    { p: [0, 0.934, -0.65], ru: 0.03, rv: 0.019, w: J, c: o.face },
    { p: [0, 0.922, -0.724], ru: 0.022, rv: 0.013, w: J, c: o.face },
  ], { u: X, v: Y, seg: 7 });
  for (const sx of [1, -1]) {
    B.xf = (x, y, z) => [x * 1.1, (y - 0.99) * 1.1 + 0.93, (z + 0.52) * 1.1 - 0.5];
    /* the eye: amber, with the slot of a pupil lying level in it */
    B.box([0.0545 * sx, 1.014, -0.576], [0.006, 0.0085, 0.012], 0xc99a38, H); B.box([0.0596 * sx, 1.014, -0.576], [0.002, 0.003, 0.009], 0x0c0a09, H);
    /* the nostril, and the ear: a leaf held out level and a little down, on its own bone */
    B.box([0.014 * sx, 0.94, -0.757], [0.005, 0.005, 0.004], 0x120e0d, H);
    const E = [sx > 0 ? 'earL' : 'earR', 1], ec = dk(o.front);
    B.tube([{ p: [0.04 * sx, 1.008, -0.5], ru: 0.016, rv: 0.009, w: E, c: ec }, { p: [0.1 * sx, 1.0, -0.492], ru: 0.031, rv: 0.008, w: E, c: o.front }, { p: [0.15 * sx, 0.985, -0.486], ru: 0.022, rv: 0.006, w: E, c: o.front }, { p: [0.178 * sx, 0.972, -0.484], ru: 0.006, rv: 0.003, w: E, c: ec }], { u: Y, v: [0, 0, 1], seg: 6 });
    /* the horn: an arc up and back, splayed toward its tip and ringed, thick at the root */
    const [hr, ha, h0, splay] = o.horn, n = kid ? 3 : Math.round(6 + hr * 22), rings = [];
    for (let i = 0; i <= n; i++) { const t = i / n, a = t * ha, r = h0 * (1 - t) ** 0.75 + 0.0025; rings.push({ p: [sx * (0.026 + splay * t * t + Math.sin(a) * hr * 0.1), 1.045 + Math.sin(a) * hr, -0.505 + (1 - Math.cos(a)) * hr], ru: r * 0.82, rv: r * (i % 2 ? 1.12 : 0.96), w: H, c: i === n ? 0x8a8070 : i % 2 ? HORN : HORN2 }); }
    B.tube(rings, { u: X, v: [0, -0.62, 0.78], seg: 6 });
    B.xf = null;
    // ---- the legs: thin under the coat, a knob at the knee and the hock, a cloven foot
    const x = 0.085 * sx, fu = sx > 0 ? 'flU' : 'frU', fl = sx > 0 ? 'flL' : 'frL', hu = sx > 0 ? 'hlU' : 'hrU', hl = sx > 0 ? 'hlL' : 'hrL', lr = o.legRear || o.leg;
    B.tube([{ p: [x, 0.66, -0.25], ru: 0.05, rv: 0.072, w: ['chest', 0.5, fu, 0.5], c: o.front }, { p: [x, 0.5, -0.25], ru: 0.04, rv: 0.05, w: [fu, 1], c: o.front }, { p: [x, 0.3, -0.25], ru: 0.027, rv: 0.03, w: [fu, 0.7, fl, 0.3], c: mix(o.front, o.leg, 0.6) }, { p: [x, 0.265, -0.252], ru: 0.031, rv: 0.034, w: [fu, 0.5, fl, 0.5], c: o.leg }, { p: [x, 0.22, -0.25], ru: 0.022, rv: 0.024, w: [fl, 1], c: o.leg }, { p: [x, 0.09, -0.25], ru: 0.019, rv: 0.021, w: [fl, 1], c: o.leg }, { p: [x, 0.055, -0.255], ru: 0.026, rv: 0.03, w: [fl, 1], c: o.leg }, { p: [x, 0.04, -0.262], ru: 0.028, rv: 0.037, w: [fl, 1], c: HOOF }, { p: [x, 0, -0.267], ru: 0.024, rv: 0.035, w: [fl, 1], c: HOOF }], { seg: 7 });
    const xh = 0.095 * sx;
    B.tube([{ p: [xh, 0.67, 0.3], ru: 0.06, rv: 0.1, w: ['hips', 0.5, hu, 0.5], c: o.rear }, { p: [xh, 0.5, 0.31], ru: 0.05, rv: 0.076, w: [hu, 1], c: o.rear }, { p: [xh, 0.36, 0.35], ru: 0.03, rv: 0.04, w: [hu, 0.8, hl, 0.2], c: mix(o.rear, lr, 0.6) }, { p: [xh, 0.29, 0.372], ru: 0.027, rv: 0.036, w: [hu, 0.5, hl, 0.5], c: lr }, { p: [xh, 0.22, 0.362], ru: 0.021, rv: 0.024, w: [hl, 1], c: lr }, { p: [xh, 0.1, 0.345], ru: 0.019, rv: 0.021, w: [hl, 1], c: lr }, { p: [xh, 0.055, 0.336], ru: 0.026, rv: 0.03, w: [hl, 1], c: lr }, { p: [xh, 0.04, 0.33], ru: 0.028, rv: 0.037, w: [hl, 1], c: HOOF }, { p: [xh, 0, 0.325], ru: 0.024, rv: 0.035, w: [hl, 1], c: HOOF }], { seg: 7 });
    /* the cleft of each foot, a dark line down its front */
    B.box([x, 0.022, -0.3], [0.003, 0.022, 0.004], 0x0a0807, [fl, 1]); B.box([xh, 0.022, 0.292], [0.003, 0.022, 0.004], 0x0a0807, [hl, 1]);
    /* breeches: the long hair of the thigh, hung to the hock */
    const br = [{ p: [xh + 0.012 * sx, 0.64, 0.31], ru: 0.062, rv: 0.1, w: ['hips', 0.4, hu, 0.6] }, { p: [xh + 0.012 * sx, 0.44, 0.33], ru: 0.048, rv: 0.07, w: [hu, 1] }];
    coat(B, R, br, { n: Math.round(26 * o.shag), th: sx > 0 ? [-1.5, 1.5] : [1.64, 4.64], len: [0.1 * o.shag, 0.17 * o.shag], wid: 0.022, flow: [0, -1, 0.25], lift: 0.1, col: (y, r) => { const c = shade(o.rear, 0.86 + r() * 0.2); return [shade(c, 0.7), c]; } });
  }
  /* the tail: short, and carried up */
  B.tube([{ p: [0, 0.715, 0.425], ru: 0.03, rv: 0.03, w: ['hips', 0.5, 'tail', 0.5], c: o.rear }, { p: [0, 0.775, 0.462], ru: 0.028, rv: 0.022, w: ['tail', 1], c: o.rear }, { p: [0, 0.84, 0.482], ru: 0.01, rv: 0.009, w: ['tail2', 1], c: dk(o.rear) }], { u: X, v: [0, -0.45, 0.89], seg: 6 });
  for (let k = 0; k < 4; k++) { const a = (k - 1.5) * 0.5; tuft(B, [Math.sin(a) * 0.012, 0.79, 0.468], [Math.sin(a), 0, Math.cos(a)], [Math.sin(a) * 0.3, 0.85, 0.42], 0.07 * o.shag, 0.018, dk(o.rear), o.rear, ['tail2', 1]); }
  if (o.udder) B.ellipsoid([0, 0.44, 0.235], [0.05, 0.05, 0.062], 0xc9a392, ['hips', 1], { ws: 7, hs: 5 });
  // ---- the coat, laid in locks that run back and hang: thin on the back, long down the flanks, a ruff under the neck
  const locks = (rings, c, n, th, len, flow, droop, lift = 0.05, wid = 0.024) => coat(B, R, rings, { u: X, v: Y, n: Math.round(n * o.shag), th, len: [len[0] * o.shag, len[1] * o.shag], wid, flow, droop, lift, col: (y, r) => { const b = shade(c, (y < 0.52 ? 1.08 : 0.9) + r() * 0.2)   /* the hem a shade lighter than the coat, never another colour */; return [shade(b, 0.66), b]; } });
  const rear = trunk.slice(1, 5), front = trunk.slice(4, 7);
  /* the back: the locks start at the spine's ridge and lie over it, down each side and a little back, so the ridge is
     round and of the coat's own colour (the first drawing laid them all straight back, and a stripe of dark hair
     lifted over them: a flat plate along the spine, blue under the sky) */
  for (const sx of [1, -1]) { const th = sx > 0 ? [0.15, Math.PI / 2 + 0.12] : [Math.PI / 2 - 0.12, Math.PI - 0.15];
    locks(rear, o.rear, 80, th, [0.1, 0.16], [sx * 0.8, -0.5, 0.55], 0.5, 0.04);
    locks(front, o.front, 44, th, [0.09, 0.14], [sx * 0.8, -0.5, 0.55], 0.5, 0.04); }

  for (const th of [[-0.95, 0.3], [Math.PI - 0.3, Math.PI + 0.95]]) {                                 /* the skirt */
    locks(rear, o.rear, 80, th, [0.15, 0.25], [0, -1, 0.35], 0.6, 0.1, 0.026);
    locks(front, o.front, 46, th, [0.13, 0.22], [0, -1, 0.3], 0.6, 0.1, 0.026);
  }
  coat(B, R, neck.slice(0, 3), { u: X, v: NV, n: Math.round(60 * o.shag), th: [Math.PI - 0.5, TAU + 0.5], len: [0.08 * o.shag, 0.15 * o.shag], wid: 0.022, flow: [0, -1, 0.3], lift: 0.12, col: (y, r) => { const b = shade(o.front, 0.86 + r() * 0.24); return [shade(b, 0.66), b]; } });
  /* a billy's back: a narrow stripe a little darker along the ridge, its locks lying over it to each side as the coat's do */
  if (o.crest) for (const sx of [1, -1]) coat(B, R, trunk.slice(1, 7), { u: X, v: Y, n: 34, th: sx > 0 ? [Math.PI / 2 - 0.2, Math.PI / 2 + 0.03] : [Math.PI / 2 - 0.03, Math.PI / 2 + 0.2], len: [0.08, 0.12], wid: 0.02, flow: [sx * 0.7, -0.3, 0.7], lift: 0.05, droop: 0.4, col: (y, r) => { const c = shade(o.crest, 0.9 + r() * 0.2); return [shade(c, 0.75), c]; } });
  /* the beard, on the jaw, so that it wags when the jaw does; and a forelock between the horns */
  B.xf = (x, y, z) => [x * 1.1, (y - 0.99) * 1.1 + 0.93, (z + 0.52) * 1.1 - 0.5];
  if (o.beard) for (let k = 0; k < 7; k++) { const a = (k % 3 - 1) * 0.5, q = Math.floor(k / 3) * 0.022; tuft(B, [Math.sin(a) * 0.012, 0.926, -0.69 + q], [Math.sin(a) * 0.7, -0.7, k < 3 ? -0.3 : 0.2], [Math.sin(a) * 0.14, -0.96, 0.22 + q * 4], o.beard * (1 - Math.abs(a) * 0.35 - q * 3), 0.015, mix(o.face, o.belly, 0.35), mix(o.face, o.belly, 0.75), J); }
  if (!kid) for (let k = 0; k < 4; k++) tuft(B, [(k - 1.5) * 0.018, 1.052, -0.535], [0, 1, 0], [(k - 1.5) * 0.12, 0.35, -0.93], 0.055, 0.016, dk(o.front), o.front, H);
  B.xf = null;
  /* a lock's faces that look in at the body are left out. Under the belly the far flank's hem was seen from the near
     side by those faces, lit as the far side is: turned from the eye, so wholly in the sky's rim, pale scraps on a dark coat */
  { const drop = new Set(), P = B.pos;
    for (const [at, v] of B.lit || []) { const a = at * 3, ux = P[a + 3] - P[a], uy = P[a + 4] - P[a + 1], uz = P[a + 5] - P[a + 2], wx = P[a + 6] - P[a], wy = P[a + 7] - P[a + 1], wz = P[a + 8] - P[a + 2]; if ((uy * wz - uz * wy) * v[0] + (uz * wx - ux * wz) * v[1] + (ux * wy - uy * wx) * v[2] < 0) drop.add(at); }
    const ind = []; for (let i = 0; i < B.ind.length; i += 3) if (!drop.has(B.ind[i])) ind.push(B.ind[i], B.ind[i + 1], B.ind[i + 2]); B.ind = ind; }
  const geo = B.geometry(), nor = geo.attributes.normal;
  for (const [at, v] of B.lit || []) for (let i = 0; i < 3; i++) nor.setXYZ(at + i, v[0], v[1], v[2]);
  return geo;
}
/* `seed`: whose coat it is, one goat's own */
export function buildGoat(o, seed) {
  const geo = keptShape(seed + JSON.stringify(o), () => goatShape(o, rng(seed)));
  const skel = makeSkeleton(GOAT_BONES), mesh = new THREE.SkinnedMesh(geo, bodyMaterial());
  mesh.add(skel.root); mesh.bind(new THREE.Skeleton(skel.list)); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const root = new THREE.Group(); root.add(mesh); root.rotation.order = 'YXZ';
  return { root, mesh, bones: skel.bones, list: skel.list, tris: geo.index.count / 3 };
}

/* the wolf's gait under it (actors/foes.js, `WolfAnim`), and a goat's own head: down to the grass and nibbling, up and
   chewing with the jaw going sideways, turned after whoever it watches, lowered with the horns forward at bay. What is
   only seen (an ear's flick, the tail's wag, a kid's skip) is by the frame's own dice */
export class GoatAnim {
  constructor(rig, scale, r, foe) {
    this.rig = rig; this.b = rig.bones; this.root = rig.root; this.sc = scale; this.foe = foe; rig.root.scale.setScalar(scale);
    this.phase = r(); this.t = r() * 9; this.pitch = 0; this.fl = 0; this.flv = 0; this.gz = 1; this.hy = 0; this.np = 0; this.hp = 0; this.jaw = 0; this.cr = 0;
    this.ear = [0, 0]; this.earT = [1 + Math.random() * 4, 2 + Math.random() * 4]; this.wag = 0; this.wagT = 2 + Math.random() * 5; this.skip = 0; this.skipT = 3 + Math.random() * 6; this.stamp = 0;
    this.hipY = this.b.hips.position.y;
  }
  flinch(dx, dz, k = 1) { if (this.rag) return this.rag.kick(dx, dz, k); this.flv += 4 * k; }
  head(out) { return out.setFromMatrixPosition(this.b.head.matrixWorld); }
  update(dt, s) {
    const b = this.b, sc = this.sc, zone = Zones[s.zone || 'vale'], e = this.foe, g = e.goat; this.t += dt;
    if (!e.loose) fence(e);   /* (`loose`: one that is not the pasture's: world/roadside-wood.js; Session 3870) */
    s.x = e.pos.x; s.z = e.pos.z;
    if (s.mode === 'dead') {
      if (!this.rag) this.rag = Ragdoll.beast(this.rig, s);
      this.root.position.set(s.x, s.y, s.z); this.root.rotation.set(0, s.yaw, 0);
      this.rag.step(dt, s); return;
    }
    this.rag = null;
    const v = Math.hypot(s.vx, s.vz) / sc, run = sat((v - 2.4) / 3.5), still = v < 0.25;
    if (v > 0.2) this.phase = (this.phase + dt * (1.3 + v * 0.4)) % 1;
    const ph = this.phase * TAU, fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw);
    const yf = zone.groundAt(s.x + fx * 0.35 * sc, s.z + fz * 0.35 * sc, s.y + 1), yb = zone.groundAt(s.x - fx * 0.35 * sc, s.z - fz * 0.35 * sc, s.y + 1);
    this.pitch = damp(this.pitch, clamp(Math.atan2(yf - yb, 0.7 * sc), -0.4, 0.4), 8, dt);
    /* the head: how far down it is (1 at the grass), and what is added to the neck and the head for the rest */
    const stag = s.mode === 'stagger', bay = g.mode === 'bay', alert = s.alert || g.mode === 'wary' || g.mode === 'shy';
    const calling = sat(1 - Math.abs((G.t - g.bleat) - 0.3) / 0.3);
    const want = still && g.graze && !stag ? 1 : 0;
    this.gz = damp(this.gz, want, want ? 2.6 : 6, dt);
    let neck = 0, head = 0, crouch = 0, tail = 0.15;
    if (stag) { neck = -0.9; head = -0.5; crouch = 0.1; tail = -0.9; }
    else if (bay) { neck = -0.85; head = -0.75; crouch = 0.05; tail = 0.5; }
    else if (alert) { neck = 0.16; head = 0.06; tail = 0.55; }
    else if (!want) neck = Math.sin(this.t * 0.43) * 0.05;
    /* nibbling: the muzzle works at the grass, and every so often the head is pulled back with a mouthful */
    const nib = this.gz > 0.8 ? Math.sin(this.t * 8.2) * 0.045 + Math.max(0, Math.sin(this.t * 1.3 + this.phase * 9) - 0.82) * 1.6 : 0;
    this.np = damp(this.np, neck + run * -0.5 + calling * 0.22, 7, dt); this.hp = damp(this.hp, head + run * 0.35 - calling * 0.3, 7, dt); this.cr = damp(this.cr, crouch + this.gz * 0.07, 6, dt);
    /* which way it looks: at who it watches; and when it only stands with its head up, slowly about */
    let ly = 0;
    if (g.look && this.gz < 0.5) ly = clamp(angDelta(s.yaw, Math.atan2(-(g.look.x - s.x), -(g.look.z - s.z))), -1.5, 1.5);
    else if (still && !want && !bay) ly = Math.sin(this.t * 0.37 + this.phase * 20) * 0.75;
    this.hy = damp(this.hy, ly, 4.5, dt);
    /* chewing: with its head up and nothing to fear the jaw goes round, sideways as much as down; it opens to call */
    const chew = still && !alert && !bay && this.gz < 0.25 ? 1 : 0; this.jaw = damp(this.jaw, chew, 4, dt);
    b.jaw.rotation.set(-(0.5 + 0.5 * Math.sin(this.t * 6.4)) * 0.1 * this.jaw - calling * 0.6 - (this.gz > 0.8 ? (0.5 + 0.5 * Math.sin(this.t * 8.2)) * 0.16 : 0), 0, Math.sin(this.t * 3.2) * 0.2 * this.jaw);
    this.flv += (-this.fl * 160 - this.flv * 16) * dt; this.fl += this.flv * dt;
    /* a kid skips as it goes, now and then */
    let up = 0;
    if (g.kid) { this.skipT -= dt; if (this.skipT <= 0 && v > 0.3 && !alert) { this.skip = 0.42; this.skipT = 1.5 + Math.random() * 5; } if (this.skip > 0) { this.skip -= dt; const u = 1 - this.skip / 0.42; up = Math.sin(sat(u) * Math.PI) * 0.26 * sc; } }
    /* one at bay stamps a forefoot */
    this.stamp = bay ? (this.stamp + dt * 1.6) % 1 : 0; const st = bay ? Math.max(0, Math.sin(this.stamp * TAU)) ** 3 : 0;
    this.root.position.set(s.x, s.y + up, s.z); this.root.rotation.set(this.pitch + (this.skip > 0 ? Math.sin(this.skip * 15) * 0.2 : 0), s.yaw, 0);
    const bob = Math.sin(ph * 2) * (0.01 + 0.035 * run) * sat(v);
    b.hips.position.y = this.hipY - this.cr * 0.4 + bob - this.fl * 0.04;
    b.hips.rotation.x = Math.sin(ph) * 0.1 * run - this.fl * 0.2; b.spine.rotation.x = -Math.sin(ph) * 0.12 * run + this.cr * 0.6 + Math.sin(this.t * 1.1) * 0.006; b.chest.rotation.x = Math.sin(ph + 0.6) * 0.1 * run - this.cr * 1.4 - this.gz * 0.16;
    b.spine.rotation.y = Math.sin(ph) * 0.06 * sat(v) * (1 - run); b.chest.rotation.y = -Math.sin(ph) * 0.05 * sat(v) * (1 - run);
    const G0 = this.gz, hyK = 1 - G0;
    b.neck.rotation.set(this.np - G0 * 2.25 + this.fl * 0.3 + nib * 0.5, this.hy * 0.5 * hyK, 0);
    b.head.rotation.set(this.hp + G0 * 1.1 + nib * 0.5 + Math.sin(ph * 2) * 0.03 * sat(v), this.hy * 0.5 * hyK, this.hy * 0.12 * hyK);
    /* the ears: held out; pricked when it watches; and one or the other flicks */
    for (let i = 0; i < 2; i++) {
      this.earT[i] -= dt; if (this.earT[i] <= 0) { this.ear[i] = 1; this.earT[i] = 1.5 + Math.random() * (alert ? 3 : 6); }
      this.ear[i] = Math.max(0, this.ear[i] - dt * 5);
      const sx = i ? -1 : 1, f = Math.sin(this.ear[i] * Math.PI * 2) * 0.5, bn = i ? b.earR : b.earL;
      bn.rotation.set(0, sx * (alert ? 0.35 : 0) + sx * f * 0.6, sx * ((alert ? 0.3 : -0.12) + f * 0.3 - G0 * 0.15));
    }
    /* the tail: up, and wagged fast in short spells; flat down when it is hurt */
    this.wagT -= dt; if (this.wagT <= 0) { this.wag = 1; this.wagT = 2 + Math.random() * 7; } this.wag = Math.max(0, this.wag - dt * 1.1);
    b.tail.rotation.set(-tail * 0.8 + Math.sin(ph) * 0.1 * sat(v), 0, Math.sin(this.t * 24) * 0.7 * Math.min(1, this.wag * 2) * (alert ? 0.3 : 1)); b.tail2.rotation.x = -tail * 0.4;
    const amp = (0.4 + 0.42 * run) * sat(v / 0.6), legs = [['flU', 'flL', 0], ['frU', 'frL', Math.PI * (1 - run) + 0.5 * run], ['hlU', 'hlL', Math.PI], ['hrU', 'hrL', (Math.PI + 0.5) * run]];
    for (const [u, l, off] of legs) {
      const a = ph + off, hind = u[0] === 'h';
      b[u].rotation.x = Math.sin(a) * amp + (hind ? this.cr * 1.2 : -this.cr * 0.4) - b.hips.rotation.x * (hind ? 1 : 0) - (hind ? 0 : b.chest.rotation.x);
      b[l].rotation.x = -Math.max(0, Math.cos(a)) * amp * 1.5 * (hind ? 0.8 : 1) + (hind ? -this.cr * 1.6 : 0);
    }
    if (st) { b.flU.rotation.x -= st * 0.5; b.flL.rotation.x += st * 0.9; }
    this.root.updateMatrixWorld(true);
  }
}

// ---- the mind
/* is a place of the road's frame one a goat may stand: on the turf, inside `m` of its edge, and clear of what stands there */
const free = (s, v, m = 0) => { const P = PASTURE; if (s < P.s0 + m || s > P.s1 - m || Math.abs(v) > P.hv - m) return false; for (const k of P.keep) if (Math.hypot(s - k[0], v - k[1]) < k[2]) return false; return true; };
/* its body is held on the turf whatever moved it: a blow's push, a body shoving past, its own feet */
export function fence(e) {
  const P = PASTURE, [s, v] = roadOf(e.pos.x, e.pos.z), s1 = clamp(s, P.s0 - 1.2, P.s1 + 0.5), v1 = clamp(v, -P.hv - 0.5, P.hv + 0.5);
  if (s1 === s && v1 === v) return;
  const [x, z] = roadAt(s1, v1); e.pos.x = x; e.pos.z = z;
  /* and what carried it out is stopped, along the road or across it */
  const c = Math.cos(ROAD_YAW), sn = Math.sin(ROAD_YAW); let vs = -(e.vel.x * sn + e.vel.z * c), vv = e.vel.x * c - e.vel.z * sn;
  if (s1 !== s) vs = 0; if (v1 !== v) vv = 0;
  e.vel.x = vv * c - vs * sn; e.vel.z = -vv * sn - vs * c;
}
/* where to go to be away from one at [ps, pv]: the best of sixteen ways `L` metres long, by how far from them it ends
   and how wide of them it passes, and a little by keeping on as it goes. Nothing, if no way is better than standing */
function away(g, s, v, ps, pv, L, dash) {
  const d0 = Math.hypot(s - ps, v - pv); let best = null, top = dash ? -1e9 : d0 + 0.6;
  for (const len of [L, L * 0.55]) {
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * TAU, ts = s + Math.cos(a) * len, tv = v + Math.sin(a) * len;
      if (!free(ts, tv, 0.2) || !free((s + ts) / 2, (v + tv) / 2)) continue;
      /* how near the way passes to them */
      const u = clamp(((ps - s) * (ts - s) + (pv - v) * (tv - v)) / (len * len), 0, 1), pass = Math.hypot(s + (ts - s) * u - ps, v + (tv - v) * u - pv);
      let sc = Math.hypot(ts - ps, tv - pv) + Math.min(pass, 3) * 0.8 + (g.head !== null ? Math.cos(a - g.head) * 0.9 : 0);
      if (pass < (dash ? 0.9 : 1.5)) sc -= 12;
      if (sc > top) { top = sc; best = [ts, tv, a]; }
    }
    if (best) break;
  }
  return best;
}
function bleat(e, vol = 0.6, gap = 5) { const g = e.goat; if (G.t - g.bleat < gap) return; g.bleat = G.t; say('goat_bleat', e.pos, vol * (g.kid ? 0.8 : 1)); }
function stand(e, dt) { e.vel.x = damp(e.vel.x, 0, 8, dt); e.vel.z = damp(e.vel.z, 0, 8, dt); }
function go(e, g, sp, dt) { const [x, z] = roadAt(g.to[0], g.to[1]); return e.steer(x, z, sp, dt); }
function think(e, dt, tg, d) {
  const g = e.goat, k = e.k, T = e.turns;
  /* struck, it stands hurt as any body does, and the fence holds it */
  if (e.mode === 'hurt' || e.mode === 'stagger' || e.act) { g.to = null; g.graze = false; return false; }
  const [s, v] = roadOf(e.pos.x, e.pos.z), up = !!tg && Math.abs(tg.pos.y - e.pos.y) < 3.5, near = up ? d : 1e9;
  const [ps, pv] = up ? roadOf(tg.pos.x, tg.pos.z) : [0, 0], hush = up && tg.sneak ? GOAT.creep : 1, fast = up && (tg.sprinting || Math.hypot(tg.vel.x, tg.vel.z) > 6);
  g.t -= dt; g.pickT -= dt; g.look = null; g.graze = false;
  /* going somewhere and getting nowhere: something is in the way, and another way is chosen */
  if (g.to && Math.hypot(e.vel.x, e.vel.z) < 0.25) { g.stuck += dt; if (g.stuck > 0.5) { g.to = null; g.pickT = 0; g.head = g.head === null ? null : g.head + 1.6; g.stuck = 0; } } else g.stuck = 0;
  if (e.ai !== 'flee' && up && (near < GOAT.bolt * hush || (fast && near < GOAT.rush))) { e.aggro(true); bleat(e, 0.8, 2); }
  if (e.ai === 'flee') {
    /* bolting: until it is well clear, or has run long enough; with nobody up here to run from it soon settles */
    if (!up || (near > GOAT.clear && e.aiT > 1.2) || e.aiT > GOAT.secs) { e.ai = 'idle'; g.mode = 'look'; g.t = 2 + T() * 3; g.to = null; return true; }
    g.look = tg;
    if (g.pickT <= 0 || !g.to) { g.pickT = 0.35; const w = away(g, s, v, ps, pv, 8, false) || (near < GOAT.bay ? away(g, s, v, ps, pv, 9, true) : null); if (w) { g.to = w; g.head = w[2]; g.dash = near < GOAT.bay; } else if (!g.dash) g.to = null; }
    if (g.to) { g.mode = 'bolt'; if (go(e, g, k.run * (g.kid ? 0.9 : 1), dt) < 0.7) { g.to = null; g.dash = false; } }
    else { g.mode = 'bay'; stand(e, dt); e.yaw = dampAngle(e.yaw, e.yawTo(tg), e.turn, dt); }
    return true;
  }
  g.dash = false;
  if (near < GOAT.shy * hush) {
    /* too near: it trots off, as far as leaves it easy, and looks back */
    if (g.mode !== 'shy') { g.mode = 'shy'; g.to = null; g.pickT = 0; bleat(e, 0.5, 6); }
    g.look = tg;
    if (g.pickT <= 0 || !g.to) { g.pickT = 0.5; const w = away(g, s, v, ps, pv, 5, false); g.to = w; if (w) g.head = w[2]; }
    if (g.to) { if (go(e, g, GOAT.trot, dt) < 0.5) g.to = null; } else { stand(e, dt); e.yaw = dampAngle(e.yaw, e.yawTo(tg), 3, dt); }
    return true;
  }
  /* one who stands quiet a while is got used to: it goes back to the grass, and still shies if they come nearer */
  const slow = up && Math.hypot(tg.vel.x, tg.vel.z) < 2.4; g.ease = up && near < GOAT.heed * hush && slow ? g.ease + dt : Math.max(0, g.ease - dt * 3);
  if (near < GOAT.heed * hush && g.ease < GOAT.ease) {
    /* near enough to mind: it stops what it was at, lifts its head and watches, turning to keep them in its eye */
    if (g.mode !== 'wary') { if (g.mode !== 'shy') bleat(e, 0.45, 9); g.mode = 'wary'; g.to = null; }
    g.look = tg; stand(e, dt); g.head = null;
    if (Math.abs(angDelta(e.yaw, e.yawTo(tg))) > 1.2) e.yaw = dampAngle(e.yaw, e.yawTo(tg), 1.6, dt);
    return true;
  }
  if (g.mode === 'wary' || g.mode === 'shy' || g.mode === 'bolt' || g.mode === 'bay') { g.mode = 'look'; g.t = 2 + T() * 4; g.to = null; }
  g.head = null;
  /* left alone: it grazes a while, stands chewing with its head up, or ambles to another patch; the kid keeps by its dam */
  const dam = g.dam && G.foes.find((o) => o.id === g.dam && !o.dead && !o.gone), far = dam ? e.dist(dam) : 0;
  if (dam && far > 4.5 && g.mode !== 'walk') { const [ds, dv] = roadOf(dam.pos.x, dam.pos.z); for (let i = 0; i < 6; i++) { const a = T() * TAU, ts = ds + Math.cos(a) * 1.6, tv = dv + Math.sin(a) * 1.6; if (free(ts, tv, 0.3)) { g.to = [ts, tv]; g.mode = 'walk'; g.t = 9; break; } } }
  else if (g.t <= 0) {
    const r = T();
    if (g.mode === 'graze' && r < 0.4) { g.mode = 'look'; g.t = 3 + T() * 5; }
    else if (r < 0.72) { for (let i = 0; i < 6; i++) { const ts = s + (T() - 0.5) * 12, tv = v + (T() - 0.5) * 8; if (free(ts, tv, 0.4) && free((s + ts) / 2, (v + tv) / 2)) { g.to = [ts, tv]; g.mode = 'walk'; break; } } g.t = 9; }
    else { g.mode = 'graze'; g.t = 5 + T() * 10; }
  }
  if (g.mode === 'walk') { if (!g.to || g.t <= 0 || go(e, g, k.walk * (dam && far > 4.5 ? 2.2 : 1), dt) < 0.4) { g.to = null; g.mode = 'graze'; g.t = 4 + T() * 9; } }
  else { stand(e, dt); g.graze = g.mode === 'graze'; }
  /* and it calls, now and then, to nobody */
  g.callT -= dt; if (g.callT <= 0) { g.callT = 14 + T() * 30; if (up && near < 50 && g.mode !== 'graze') bleat(e, 0.3, 8); }
  return true;
}

/* game, as the deer are: no blow of its own, and it runs. Lighter than a deer and slower: a sprint runs one down */
export const GOAT_KIND = { hp: 18, power: 0, posture: 26, radius: 0.36, height: 1.05, nose: 0.4, mass: 0.6, walk: 0.8, run: 6.4, fight: 0, turn: 7, sight: 12, leash: 90, keep: 0, gap: [9, 9], moves: [], prey: true, loot: [['goat_meat', 1], ['goat_hide', 0.7]], idle: 'wander', cry: 'goat_bleat', dies: 'goat_bleat', think, name: 'Goat' };
/* a goat's body and mind on a foe (actors/foes.js makes it): `o.coat` is which of the four */
export function attachGoat(e, T, o) {
  const L = LOOKS[o.coat] || LOOKS.white;
  e.rig = buildGoat(L, 'goat:' + o.id); e.anim = new GoatAnim(e.rig, L.size, T, e);
  e.goat = { mode: 'graze', t: 2 + T() * 8, to: null, pickT: 0, head: null, dash: false, stuck: 0, ease: 0, look: null, graze: true, bleat: -9, callT: 6 + T() * 20, kid: o.coat === 'kid', dam: o.dam || null };
}
/* the four on the old road's pasture: ids of place and index */
export function goatRows() {
  return ROAD.goats.map(([s, v, yaw, c], i) => { const [x, z] = roadAt(s, v), L = LOOKS[c]; return { id: 'oldroad:goat:' + i, kind: 'goat', x, z, yaw: ROAD_YAW + yaw, coat: c, scale: L.size, hp: L.hp || GOAT_KIND.hp, radius: L.radius || GOAT_KIND.radius * Math.max(1, L.size), dam: c === 'kid' ? 'oldroad:goat:2' : null }; });
}
