/* global THREE */
// Varek as the two concept sheets draw him (OG-013, OG-086 in docs/art/), beside the canon's plain man of
// actors/varek.js. Michael, 23 Dec 2026, on seeing that one: "I'd like to see a version of him that looks a lot closer
// to the concept art. Having him appear to be just a 'guy' feels kind of lame."
//
// So: a head taller than you, gaunt, bald, the skin grey-white, the eyes pale and sunk under the brow; a black robe in
// layers, torn at every edge, with a ragged standing collar and deep sleeves; and he does not stand on the ground. He
// hangs a hand's breadth over it and the rags of his hem trail on it. What stays his own from the canon: the grey eyes,
// the marks (pale raised lines, branching like veins), which here have climbed from the wrist over the back of the
// hand and up one side of his scalp, where the sheets draw scars; the list; and the patience. The sheets' own mood
// panel names other stories' villains: nothing of theirs is here. He keeps his nose, his face is a man's, he wears no
// helm, no armour and no hood.
//
// buildVarek({ art: true, ... }) makes him; everything else about him (poses, gestures, the list) is varek.js's.
import { Builder, HUMAN_BONES, bodyMaterial } from './rig.js';
import { lambert } from '../render/shared.js';

const V3 = THREE.Vector3;
const SKIN = 0xa4a4a4, SUNK = 0x7c7576, DEEP = 0x2c272b, BROW = 0x8b8989, PALE = 0xe9e6de, ROBE = 0x1f1e24, ROBE_L = 0x2e2d35, ROBE_D = 0x131217, INK = 0x09090b, SASH = 0x34303a, BRASS = 0x5a4f3a;
/* scale: how tall he is beside you (you are 1): two metres; float: how far his feet hang over the ground, in his own
   measure (about 0.3 m) */
export const ART = { scale: 1.12, float: 0.4, skin: SKIN, robe: ROBE, robeL: ROBE_L };
export const LOOK_ART = { skin: SKIN, hair: BROW, hairStyle: 'bald', eyes: DEEP, tunic: ROBE, sleeve: ROBE, trousers: ROBE_D, boots: INK, bootTop: 0.3, leather: ROBE, trim: ROBE,
  bulk: 0.8, shoulders: 0.95, skirt: null };

/* the robe's round at each height: [y, half-width, half-depth, z of its middle] */
const RB = [[1.5, 0.08, 0.072, 0.004], [1.478, 0.15, 0.095, 0.002], [1.44, 0.2, 0.105, 0], [1.36, 0.165, 0.115, 0], [1.26, 0.148, 0.108, 0], [1.16, 0.128, 0.098, 0], [1.08, 0.13, 0.098, 0],
  [1.0, 0.155, 0.118, 0], [0.86, 0.185, 0.142, 0], [0.62, 0.215, 0.168, 0.004], [0.42, 0.238, 0.19, 0.008], [0.18, 0.262, 0.212, 0.012], [-0.04, 0.275, 0.224, 0.014]];
const HEM = RB[RB.length - 1];

export function ownArt(rig) {
  const s = rig.spec, ax = 0.2 * s.shoulders, HS = s.headScale || 1.14, B = new Builder(HUMAN_BONES), H = ['head', 1];
  const line = (a, b, w, c = PALE, r = 0.0012) => { const dx = Math.abs(b[0] - a[0]), dy = Math.abs(b[1] - a[1]), dz = Math.abs(b[2] - a[2]), o = dy >= dx && dy >= dz ? {} : dz > dx ? { u: [1, 0, 0], v: [0, 1, 0] } : { u: [0, 1, 0], v: [0, 0, 1] };
    B.tube([{ p: a, ru: r, rv: r, w, c }, { p: b, ru: r, rv: r, w, c }], { seg: 4, ...o }); };

  // ---- the head: nothing on it, and not much under the skin
  B.xf = (x, y, z) => [x * HS, 1.548 + (y - 1.56) * HS, z * HS];
  /* little is laid on the face, and most of it drawn as lines: pieces set on a face this plain read as lumps. The brow
     is the common face's, in a shade under the skin's; the eyes are the canon's grey, far back under dark lids */
  const FR = [[1.565, 0.046, 0.056, -0.01], [1.6, 0.063, 0.076, -0.005], [1.645, 0.073, 0.088, 0], [1.69, 0.078, 0.095, 0.004], [1.74, 0.075, 0.092, 0.008]];
  const skinZ = (x, y) => { let i = 0; while (i < FR.length - 2 && y > FR[i + 1][0]) i++; const p = FR[i], q = FR[i + 1], t = Math.min(1, Math.max(0, (y - p[0]) / (q[0] - p[0]))), ru = p[1] + (q[1] - p[1]) * t, rv = p[2] + (q[2] - p[2]) * t; return p[3] + (q[3] - p[3]) * t - rv * Math.sqrt(Math.max(0.02, 1 - (x / ru) * (x / ru))); };
  const drawn = (sx, pts, c = 0x85807f, r = 0.001) => { for (let i = 0; i < pts.length - 1; i++) line([pts[i][0] * sx, pts[i][1], skinZ(pts[i][0], pts[i][1]) - 0.0012], [pts[i + 1][0] * sx, pts[i + 1][1], skinZ(pts[i + 1][0], pts[i + 1][1]) - 0.0012], H, c, r); };
  for (const sx of [1, -1]) {
    B.ellipsoid([0.031 * sx, 1.6895, -0.0872], [0.0054, 0.0052, 0.003], 0x7d8284, H, { ws: 8, hs: 5 });
    B.ellipsoid([0.031 * sx, 1.6895, -0.0892], [0.0021, 0.0022, 0.0014], INK, H, { ws: 6, hs: 4 });
    B.ellipsoid([0.031 * sx, 1.6948, -0.0815], [0.0148, 0.0062, 0.0098], 0x7b7676, H, { ws: 8, hs: 4 });
    B.ellipsoid([0.031 * sx, 1.6798, -0.0815], [0.0136, 0.0036, 0.0066], SUNK, H, { ws: 8, hs: 4 });
    /* under the cheekbone, the hollow; and a line from the nose down past the mouth */
    drawn(sx, [[0.058, 1.662], [0.05, 1.64], [0.04, 1.618]]); drawn(sx, [[0.064, 1.648], [0.056, 1.624]], 0x8d8888);
    drawn(sx, [[0.014, 1.642], [0.0225, 1.608]], 0x7d7776);
  }
  /* a long narrow nose with a high bridge; a thin mouth; a long chin */
  B.ellipsoid([0, 1.676, -0.0865], [0.0048, 0.028, 0.0105], SKIN, H, { ws: 6, hs: 7 });
  B.box([0, 1.61, -0.0772], [0.0195, 0.0032, 0.0045], SKIN, H); B.box([0, 1.6095, -0.0792], [0.0165, 0.0012, 0.004], 0x5f5052, H);
  B.ellipsoid([0, 1.574, -0.04], [0.025, 0.022, 0.029], SKIN, H, { ws: 8, hs: 6 });
  /* the marks, climbed: where the sheets draw scars on his scalp, pale raised lines that branch as the ones at his
     wrist do, up from his left temple and over the crown. A place on the skull by its turn round it and its height */
  const RING = [[1.66, 0.075, 0.09, 0.001], [1.69, 0.078, 0.095, 0.004], [1.74, 0.075, 0.092, 0.008], [1.782, 0.058, 0.074, 0.01], [1.805, 0.026, 0.034, 0.01]];
  const scalp = (a, y) => { let i = 0; while (i < RING.length - 2 && y > RING[i + 1][0]) i++; const p = RING[i], q = RING[i + 1], t = Math.min(1, Math.max(0, (y - p[0]) / (q[0] - p[0]))), ru = p[1] + (q[1] - p[1]) * t, rv = p[2] + (q[2] - p[2]) * t, zc = p[3] + (q[3] - p[3]) * t;
    return [Math.sin(a) * ru * 1.012, y + 0.0005, zc - Math.cos(a) * rv * 1.012]; };
  const run = (pts, r = 0.0013) => { for (let i = 0; i < pts.length - 1; i++) line(scalp(...pts[i]), scalp(...pts[i + 1]), H, PALE, r); };
  /* (a turn of 0 is his brow, a negative one his left) */
  run([[-0.95, 1.7], [-1.0, 1.725], [-0.9, 1.75], [-1.02, 1.772], [-0.92, 1.792]]);
  run([[-1.0, 1.725], [-1.22, 1.738], [-1.38, 1.76], [-1.62, 1.768], [-1.85, 1.785]]);
  run([[-0.9, 1.75], [-0.66, 1.764], [-0.5, 1.784]]);
  run([[-1.38, 1.76], [-1.42, 1.735], [-1.6, 1.715], [-1.66, 1.69]], 0.0011);
  run([[-1.62, 1.768], [-1.9, 1.752], [-2.15, 1.76]], 0.0011);
  run([[-0.95, 1.7], [-1.12, 1.692], [-1.2, 1.672]], 0.0011);
  run([[-1.02, 1.772], [-1.16, 1.776]], 0.001); run([[-0.66, 1.764], [-0.62, 1.746]], 0.001); run([[-1.22, 1.738], [-1.2, 1.718]], 0.001);
  B.xf = null;

  // ---- the robe, from the collarbone to under his feet
  const CW = ['chest', 0.65, 'neck', 0.35], yoke = (c) => (c > 0.75 ? ['chest', 0.75, 'armR', 0.25] : c < -0.75 ? ['chest', 0.75, 'armL', 0.25] : ['chest', 1]);
  const side = (h, t) => (c) => (Math.abs(c) < 0.3 ? ['hips', h, 'thighR', t / 2, 'thighL', t / 2] : c > 0 ? ['hips', h, 'thighR', t] : ['hips', h, 'thighL', t]);
  const shins = (t) => (c) => (Math.abs(c) < 0.3 ? ['shinR', 0.5 - t / 2, 'shinL', 0.5 - t / 2, 'thighR', t / 2, 'thighL', t / 2] : c > 0 ? ['shinR', 1 - t, 'thighR', t] : ['shinL', 1 - t, 'thighL', t]);
  const WT = [CW, yoke, yoke, ['chest', 1], ['spine', 0.4, 'chest', 0.6], ['spine', 1], ['hips', 0.5, 'spine', 0.5], ['hips', 1], side(0.6, 0.4), side(0.2, 0.8), shins(0.5), shins(0.15), shins(0)];
  B.tube([...RB.map((r, i) => ({ p: [0, r[0], r[3]], ru: r[1], rv: r[2], w: WT[i], c: i > 10 ? ROBE_D : ROBE })), { p: [0, HEM[0] + 0.004, HEM[3]], ru: HEM[1] - 0.012, rv: HEM[2] - 0.012, w: WT[12], c: INK, capC: INK }], { seg: 18, cap: 'end' });
  /* the folds it hangs in: ridges down it from the waist, light and dark by turns, none of them straight */
  const wAt = (i, c) => (typeof WT[i] === 'function' ? WT[i](c) : WT[i]);
  for (let f = 0; f < 9; f++) {
    const a0 = (f + 0.5) / 9 * Math.PI * 2 + ((f * 5) % 3) * 0.13, c = f % 3 ? ROBE_D : 0x26252c, rings = [];
    for (let i = 6 + (f % 3 === 0 ? 1 : 0); i < RB.length; i++) { const r = RB[i], a = a0 + Math.sin(i * 1.7 + f) * 0.035, wd = 0.008 + 0.03 * (i - 6) / 6;
      rings.push({ p: [Math.cos(a) * r[1] * 1.004, r[0], r[3] + Math.sin(a) * r[2] * 1.004], ru: wd, rv: wd, w: wAt(i, Math.cos(a)), c }); }
    B.tube(rings, { seg: 6 });
  }
  /* a sash wound twice at the waist, its ends left hanging at his left hip */
  B.tube([{ p: [0, 1.135, 0], ru: 0.133, rv: 0.103, w: ['spine', 1], c: SASH }, { p: [0, 1.105, 0], ru: 0.139, rv: 0.108, w: ['spine', 0.7, 'hips', 0.3], c: 0x3d3944 }, { p: [0, 1.075, 0], ru: 0.14, rv: 0.107, w: ['hips', 0.5, 'spine', 0.5], c: SASH }, { p: [0, 1.055, 0], ru: 0.142, rv: 0.108, w: ['hips', 0.6, 'spine', 0.4], c: 0x29262e }], { seg: 16, cap: false });
  B.tube([{ p: [-0.075, 1.09, -0.094], ru: 0.02, rv: 0.009, w: ['hips', 1], c: SASH }, { p: [-0.085, 0.9, -0.132], ru: 0.022, rv: 0.006, w: ['hips', 0.6, 'thighL', 0.4], c: 0x3d3944 }, { p: [-0.09, 0.66, -0.158], ru: 0.017, rv: 0.004, w: ['thighL', 1], c: SASH }, { p: [-0.092, 0.6, -0.163], ru: 0.006, rv: 0.003, w: ['thighL', 1], c: SASH }], { seg: 6 });
  B.tube([{ p: [-0.045, 1.09, -0.1], ru: 0.017, rv: 0.008, w: ['hips', 1], c: 0x3d3944 }, { p: [-0.045, 0.95, -0.132], ru: 0.018, rv: 0.005, w: ['hips', 0.7, 'thighL', 0.3], c: SASH }, { p: [-0.047, 0.8, -0.15], ru: 0.012, rv: 0.004, w: ['thighL', 1], c: SASH }, { p: [-0.047, 0.76, -0.152], ru: 0.004, rv: 0.002, w: ['thighL', 1], c: SASH }], { seg: 6 });

  // ---- over the shoulders, two short capes one on the other, each torn along its edge
  /* (the edge of each is drawn down unevenly, a tooth at a time, and not hung with pieces: pieces caught the light) */
  const cape = (R, c0, c1, len, seed) => {
    const e = R[R.length - 1], rag = (x, z) => { const a = Math.atan2(z, x) * 3 + seed; return len * (0.5 + 0.5 * Math.sin(a * 2.9) * Math.sin(a * 1.3 + 1) + 0.35 * Math.sin(a * 7.1)); };
    B.xf = (x, y, z) => (y < e[0] + 0.001 ? [x * 0.985, y - Math.max(-0.02, rag(x, z)), z * 0.985] : [x, y, z]);
    B.tube(R.map((r, i) => ({ p: [0, r[0], r[3]], ru: r[1], rv: r[2], rvF: r[2] * (i > 1 ? 0.88 : 1), w: i ? yoke : CW, c: i === R.length - 1 ? c1 : c0 })), { seg: 30, cap: false });
    B.xf = null;
  };
  cape([[1.512, 0.086, 0.08, 0.006], [1.492, 0.14, 0.104, 0.006], [1.462, 0.205, 0.124, 0.008], [1.42, 0.246, 0.138, 0.01], [1.34, 0.26, 0.146, 0.014], [1.24, 0.264, 0.15, 0.018]], ROBE, ROBE_D, 0.07, 1);
  cape([[1.522, 0.09, 0.084, 0.006], [1.503, 0.142, 0.107, 0.006], [1.474, 0.208, 0.128, 0.008], [1.435, 0.25, 0.142, 0.01], [1.39, 0.259, 0.148, 0.012]], 0x29282f, ROBE, 0.045, 3);
  /* the collar: blades of stiffened cloth standing round the back of the neck and the sides, tallest behind, open at the
     throat, no two the same height */
  for (let i = 0; i < 11; i++) {
    const a = Math.PI * (0.36 + 1.28 * i / 10), c = Math.sin(a), sn = -Math.cos(a), back = (sn + 1) / 2, h = 0.07 + 0.1 * back + (((i * 3) % 4) - 1.5) * 0.012;
    const at = (r, y, z0) => [c * r, y, z0 + sn * r * 0.96];
    B.tube([{ p: at(0.078, 1.498, 0.006), ru: 0.03, rv: 0.005, w: ['chest', 1], c: ROBE }, { p: at(0.09, 1.5 + h * 0.55, 0.012), ru: 0.031, rv: 0.004, w: ['chest', 1], c: ROBE_L }, { p: at(0.106, 1.5 + h * 0.9, 0.02), ru: 0.02, rv: 0.003, w: ['chest', 1], c: ROBE }, { p: at(0.114, 1.5 + h, 0.024), ru: 0.004, rv: 0.002, w: ['chest', 1], c: ROBE_D }],
      { seg: 4, u: [-sn, 0, c], v: [c, 0, sn] });
  }
  /* what holds the capes shut at the throat: a ring of dull brass, nothing that shines, and the cord through it */
  B.ellipsoid([0, 1.452, -0.131], [0.021, 0.021, 0.005], BRASS, ['chest', 1], { ws: 10, hs: 4 });
  B.ellipsoid([0, 1.452, -0.1345], [0.0125, 0.0125, 0.004], ROBE_D, ['chest', 1], { ws: 8, hs: 4 });
  B.tube([{ p: [0, 1.435, -0.134], ru: 0.004, rv: 0.003, w: ['chest', 1], c: SASH }, { p: [0.004, 1.34, -0.14], ru: 0.004, rv: 0.003, w: ['chest', 1], c: SASH }, { p: [0.006, 1.28, -0.141], ru: 0.007, rv: 0.004, w: ['chest', 1], c: BRASS }, { p: [0.006, 1.262, -0.14], ru: 0.002, rv: 0.002, w: ['chest', 1], c: BRASS }], { seg: 5 });

  // ---- the sleeves: deep, the mouth of each hanging well below the wrist; and the marks on the backs of his hands
  for (const sd of [1, -1]) {
    const S = sd > 0 ? 'R' : 'L', x0 = ax * sd, F = ['fore' + S, 1], W = ['fore' + S, 0.75, 'hand' + S, 0.25], Hn = ['hand' + S, 1];
    B.tube([{ p: [x0, 1.21, 0.002], ru: 0.047, rv: 0.05, w: ['arm' + S, 1], c: ROBE }, { p: [x0, 1.15, 0.008], ru: 0.052, rv: 0.058, w: ['arm' + S, 0.5, 'fore' + S, 0.5], c: ROBE }, { p: [x0, 1.06, 0.02], ru: 0.058, rv: 0.074, w: F, c: ROBE },
      { p: [x0, 0.97, 0.04], ru: 0.064, rv: 0.098, w: F, c: ROBE }, { p: [x0, 0.895, 0.06], ru: 0.068, rv: 0.122, w: W, c: ROBE_L }, { p: [x0, 0.889, 0.06], ru: 0.066, rv: 0.119, w: W, c: ROBE_D }, { p: [x0, 0.93, 0.05], ru: 0.05, rv: 0.095, w: W, c: INK }, { p: [x0, 1.0, 0.03], ru: 0.036, rv: 0.06, w: F, c: INK }], { seg: 12, cap: false });
    const xo = x0 + sd * 0.0215, fan = [[0, 0.905, 0, 0.826, -0.006], [0, 0.905, -0.012, 0.834, -0.027], [0, 0.905, 0.012, 0.838, 0.024], [0, 0.87, -0.004, 0.846, -0.016], [0, 0.866, 0.004, 0.842, 0.014]];
    for (const f of fan) line([xo, f[1], f[2]], [xo - sd * 0.002, f[3], f[4]], Hn, PALE, 0.0011);
    line([xo, 0.878, -0.016], [xo, 0.878, 0.014], Hn, PALE, 0.001); line([xo, 0.855, -0.02], [xo, 0.855, 0.004], Hn, PALE, 0.001);
  }
  const m = new THREE.SkinnedMesh(B.geometry(), bodyMaterial());
  m.bind(rig.mesh.skeleton, rig.mesh.bindMatrix); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
  return m;
}

/* The rags: strips of the robe's cloth hung from its hem, from the mouths of its sleeves and from under the capes, as
   the cloak's cloth is made (actors/cape.js): points in the world pulled by their weight, each strip pinned by its top
   to a bone. Each is two columns of points, tapering, and ends at a length of its own from a fixed list, so the same
   rags hang every time. They are slow: a swell goes up them as through cloth hung in water, they trail when he is
   carried, and the longest lie on the ground under him. */
const _p = new V3(), _h = new V3();
export class Rags {
  constructor(rig, scale) {
    this.rig = rig; this.scale = scale; this.sheets = []; this.ready = false; this.acc = 0; this.floor = undefined;
    const rest = rig.rest, ax = 0.2 * rig.spec.shoulders, root = (b, x, y, z, tx, tz) => ({ b, at: [x, y, z], t: [tx, tz] });
    const hem = Array.from({ length: 26 }, (_, i) => { const a = (i + 0.5) / 26 * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); return root(c > 0 ? 'shinR' : 'shinL', c * (HEM[1] - 0.006), HEM[0] + 0.02, HEM[3] + sn * (HEM[2] - 0.006), -sn, c); });
    const inner = Array.from({ length: 15 }, (_, i) => { const a = (i + 0.2) / 15 * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); return root(c > 0 ? 'shinR' : 'shinL', c * 0.2, HEM[0] + 0.05, HEM[3] + sn * 0.16, -sn, c); });
    const cuff = (sd) => Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (0.08 + 0.84 * i / 6), c = Math.cos(a), sn = Math.sin(a); return root('fore' + (sd > 0 ? 'R' : 'L'), ax * sd + c * 0.064, 0.9, 0.06 + sn * 0.118, -sn, c); });
    const back = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (0.14 + 0.72 * i / 8), c = Math.cos(a), sn = Math.sin(a); return root('chest', c * 0.256, 1.24, 0.018 + sn * 0.146, -sn, c); });
    const SHEETS = [{ roots: hem, H: 7, len: 0.5, w: 0.074, flare: 0.5 }, { roots: inner, H: 6, len: 0.4, w: 0.07, flare: 0.2 }, { roots: cuff(1), H: 6, len: 0.36, w: 0.05 }, { roots: cuff(-1), H: 6, len: 0.36, w: 0.05 }, { roots: back, H: 7, len: 0.62, w: 0.07, flare: 0.1 }];
    const top = new THREE.Color(ROBE), end = new THREE.Color(ROBE_D), _c = new THREE.Color();
    let n = 0, m0 = 0; const idx = [], cols = [];
    for (const d of SHEETS) {
      const pins = [], W = d.roots.length * 2;
      for (const r of d.roots) for (const sgn of [-1, 1]) pins.push({ b: rig.bones[r.b], at: new V3(r.at[0] + r.t[0] * sgn * d.w / 2 - rest[r.b].x, r.at[1] - rest[r.b].y, r.at[2] + r.t[1] * sgn * d.w / 2 - rest[r.b].z) });
      const sh = { ...d, W, o: n, m0, pins }, span = Math.max(1, Math.floor((d.H - 1) * 0.55));
      sh.ends = d.roots.map((_, m) => d.H - 1 - (((m + m0) * 7 + 3) % span));
      for (let j = 0; j < d.H; j++) for (let i = 0; i < W; i++) { const m = i >> 1, f = Math.min(1, j / sh.ends[m]); _c.copy(top).lerp(end, f); const shd = 0.8 + 0.5 * (((m + m0) * 5) % 4) / 3; cols.push(_c.r * shd, _c.g * shd, _c.b * shd); }
      for (let i = 0; i < W; i += 2) for (let j = 0; j < sh.ends[i >> 1]; j++) { const k = n + j * W + i; idx.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); }
      this.sheets.push(sh); n += W * d.H; m0 += d.roots.length;
    }
    this.n = n; this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx);
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.mesh = new THREE.Mesh(g, lambert({ vertexColors: true, side: THREE.DoubleSide }, { key: 'cape' }));
    this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true;
  }
  pin(s, i, out) { const p = s.pins[i]; return out.copy(p.at).applyMatrix4(p.b.matrixWorld); }
  reset() {
    for (const s of this.sheets) for (let j = 0; j < s.H; j++) for (let i = 0; i < s.W; i++) { this.pin(s, i, _p); const k = (s.o + j * s.W + i) * 3; this.p[k] = this.q[k] = _p.x; this.p[k + 1] = this.q[k + 1] = _p.y - j * s.len / (s.H - 1) * this.scale; this.p[k + 2] = this.q[k + 2] = _p.z; }
    this.ready = true;
  }
  link(a, b, rest, firm) {
    const p = this.p, i = a * 3, j = b * 3, dx = p[j] - p[i], dy = p[j + 1] - p[i + 1], dz = p[j + 2] - p[i + 2], d = Math.hypot(dx, dy, dz) || 1e-5, k = (d - rest) / d;
    if (firm) { p[j] -= dx * k; p[j + 1] -= dy * k; p[j + 2] -= dz * k; } else { const h = k * 0.5; p[i] += dx * h; p[i + 1] += dy * h; p[i + 2] += dz * h; p[j] -= dx * h; p[j + 1] -= dy * h; p[j + 2] -= dz * h; }
  }
  update(dt, t) {
    const p = this.p, q = this.q, sc = this.scale, s0 = this.sheets[0];
    this.pin(s0, 0, _p);
    if (!this.ready || Math.abs(p[0] - _p.x) + Math.abs(p[1] - _p.y) + Math.abs(p[2] - _p.z) > 3) this.reset();
    this.acc = Math.min(this.acc + dt, 0.05);
    _h.setFromMatrixPosition(this.rig.bones.hips.matrixWorld);
    while (this.acc >= 1 / 90) {
      const h = 1 / 90; this.acc -= h;
      for (const s of this.sheets) for (let j = 1; j < s.H; j++) for (let i = 0; i < s.W; i++) {
        const a = (s.o + j * s.W + i) * 3, m = s.m0 + (i >> 1), f = j / (s.H - 1);
        const vx = (p[a] - q[a]) * 0.975, vy = (p[a + 1] - q[a + 1]) * 0.975, vz = (p[a + 2] - q[a + 2]) * 0.975;
        q[a] = p[a]; q[a + 1] = p[a + 1]; q[a + 2] = p[a + 2];
        const ph = t * 1.1 - j * 0.6 + m * 2.3, dx = p[a] - _h.x, dz = p[a + 2] - _h.z, dl = Math.hypot(dx, dz) || 1, out = (s.flare || 0) + Math.sin(ph) * 0.9 * f, round = Math.cos(ph * 0.8 + 1.3) * 0.8 * f;
        p[a] += vx + (dx / dl * out - dz / dl * round) * h * h; p[a + 1] += vy + (-5.5 + Math.sin(ph * 0.6) * 0.8 * f) * h * h; p[a + 2] += vz + (dz / dl * out + dx / dl * round) * h * h;
      }
      for (let it = 0; it < 3; it++) for (const s of this.sheets) {
        const rv = s.len / (s.H - 1) * sc, rw = s.w * sc;
        for (let i = 0; i < s.W; i++) { this.pin(s, i, _p); const a = (s.o + i) * 3; p[a] = _p.x; p[a + 1] = _p.y; p[a + 2] = _p.z; }
        for (let j = 1; j < s.H; j++) for (let i = 0; i < s.W; i++) { const k = s.o + j * s.W + i; this.link(k - s.W, k, rv, j === 1); if (!(i & 1)) this.link(k, k + 1, rw * (1 - 0.7 * j / (s.H - 1)), false); }
      }
      const gy = this.floor; if (gy !== undefined) for (let k = 0; k < this.n; k++) { const a = k * 3 + 1; if (p[a] < gy + 0.025) p[a] = gy + 0.025; }
    }
    const g = this.mesh.geometry; g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  }
}
