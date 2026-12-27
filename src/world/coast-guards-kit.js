/* global THREE */
/* What the Gilded Coast's own guards wear and carry (Session 3737), and how they are drawn from far off.
   They are the city's and not the Crown's: white and red with old gilt, where Ironhaven's watch is crimson, steel and a long
   cloak. Three kinds of man: `palace` (the Court, the palace's gates and roofs, the arch, the mages' stair: a white coat over gilt, a
   short red cape, a plumed helmet, a partisan with a gilded blade), `quay` (linen, a red sash, a red cap and a plain stave), and
   `port` (Portclare's: what a quay's man is given, ten years on). The body is `person`'s (actors/people.js) and the sash and
   the plume are laid into its own mesh, so a man is one draw and what he holds */
import { G } from '../game/ctx.js';
import { rng } from '../core/util.js';
import { Builder, HUMAN_BONES } from '../actors/rig.js';
import { person } from '../actors/people.js';
import { HumanAnim } from '../actors/anim.js';
import { lambert, RIM } from '../render/shared.js';

const WHITE = 0xddd5c2, LINEN = 0xc9bd9f, RED = 0x9c2119, DEEP = 0x741812, GILT = 0x967a42, GILT_D = 0x6b5630, WOOD = 0x6a4a2c, ASH = 0x8a6c46, IRON = 0x565a60, BONE = 0xe9e2d0;
const WEAR = {
  palace: { tunic: WHITE, surcoat: WHITE, mantle: RED, armour: GILT_D, sleeve: RED, trousers: 0xcfc6b2, boots: 0x2a1c14, leather: 0x4a3020, trim: GILT, bracer: 0x6b4a2a, glove: WHITE, gauntlet: GILT, greaves: GILT, greavesTrim: GILT_D, helm: 'nasal', helmC: GILT, helmTrim: GILT_D },
  quay: { tunic: LINEN, sleeve: WHITE, trousers: 0x4a4238, boots: 0x33241a, leather: 0x4a3020, trim: RED, bracer: 0x5a4028, skirt: 'tunic' },
  port: { tunic: 0xa99e86, sleeve: 0xb5ab94, trousers: 0x4a4238, boots: 0x2c211a, leather: 0x43301f, trim: 0x7d3a2c, skirt: 'tunic', beard: 0x5a5048, hair: 0x5a5048 },
};
/* the coast's people: browner than Ironhaven's, dark hair */
const SKIN = [0xb07f5c, 0xa8784f, 0x96683f, 0xbc8a64, 0x8a5e3c], HAIR = [0x1c1512, 0x2a1c14, 0x3a2719, 0x241a16];
export function guardLook(kind, id) {
  const n = Math.floor(rng('coast:guard:' + id)() * 5), R = rng('coast:guard:' + kind + n), hair = HAIR[Math.floor(R() * HAIR.length)], look = { skin: SKIN[n], hair, hairStyle: 'short', ...WEAR[kind] };
  if (kind !== 'port' && R() < 0.35) look.beard = hair; look.bulk = 0.98 + R() * 0.06; look.shoulders = 1.01 + R() * 0.04; look.kindOf = kind + n;   /* (five faces of each kind: men of one face share one mesh) */
  return { look, kind, scale: kind === 'palace' ? 1.02 + n * 0.004 : 0.98 + n * 0.012 };
}

/* ---------------- laid on the body ---------------- */
const dark = (c, f) => new THREE.Color(c).multiplyScalar(f).getHex();
function plume(B, HS) {   /* white feathers with red among them, up from the helmet's point and over behind */
  const H = ['head', 1], P = (x, y, z) => [x * HS, 1.548 + (y - 1.56) * HS, z * HS];
  B.tube([{ p: P(0, 1.845, 0.02), ru: 0.017, rv: 0.017, w: H, c: GILT_D }, { p: P(0, 1.905, 0.02), ru: 0.012, rv: 0.012, w: H, c: GILT }], { seg: 6 });
  for (const [dx, dz, up, hex] of [[0, 0, 0.17, BONE], [-0.035, 0.01, 0.13, RED], [0.035, 0.01, 0.13, RED], [0, 0.03, 0.12, BONE]]) {
    const rings = []; for (let i = 0; i <= 6; i++) { const t = i / 6, a = t * 2.35, y = 1.89 + up * Math.sin(a) * 1.05, z = 0.02 + dz + (0.05 + up * 0.62) * (1 - Math.cos(a)), r = 0.008 + 0.042 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.86)); rings.push({ p: P(dx * (1 + t * 1.3), y, z), ru: r * 0.62, rv: r, w: H, c: dark(hex, i % 2 ? 0.92 : 1) }); }
    B.tube(rings, { seg: 6 });
  }
}
function cap(B, HS, hex) { const H = ['head', 1]; B.xf = (x, y, z) => [x * HS, 1.548 + (y - 1.56) * HS, z * HS]; B.ellipsoid([0.014, 1.775, 0.02], [0.114, 0.056, 0.13], hex, H, { ws: 12, hs: 6 }); B.tube([{ p: [0, 1.735, 0.012], ru: 0.097, rv: 0.116, w: H, c: dark(hex, 0.62) }, { p: [0, 1.762, 0.012], ru: 0.101, rv: 0.12, w: H, c: dark(hex, 0.62) }], { seg: 12, cap: false }); B.xf = null; }
/* a sash round the waist, its two ends hanging at the left hip */
function sash(B, k, hex, fat) {
  const W = ['hips', 0.55, 'spine', 0.45], x = 0.168 * k + fat, z = 0.13 * k + fat;
  B.tube([{ p: [0, 1.03, 0], ru: x, rv: z, w: W, c: dark(hex, 0.8) }, { p: [0, 1.05, 0], ru: x + 0.012, rv: z + 0.012, w: W, c: hex }, { p: [0, 1.085, 0], ru: x + 0.006, rv: z + 0.006, w: W, c: dark(hex, 0.86) }, { p: [0, 1.11, 0], ru: x + 0.01, rv: z + 0.01, w: W, c: hex }, { p: [0, 1.13, 0], ru: x - 0.004, rv: z - 0.004, w: W, c: dark(hex, 0.8) }], { seg: 16, cap: false });
  B.ellipsoid([-0.115, 1.075, -z * 0.86], [0.034, 0.036, 0.026], hex, W, { ws: 7, hs: 5 });
  for (const [dx, l, s] of [[-0.022, 0.36, 1], [0.022, 0.28, 0.9]]) { const at = (y, w, c) => ({ p: [-0.115 + dx * (1 + (1.06 - y) * 2), y, -z * 0.86 - 0.012 - (1.06 - y) * 0.07], ru: w * s, rv: 0.008, w: y > 0.92 ? ['hips', 1] : ['hips', 0.45, 'thighL', 0.55], c }); B.tube([at(1.06, 0.018, hex), at(0.95, 0.032, dark(hex, 0.92)), at(1.06 - l * 0.72, 0.04, hex), at(1.06 - l, 0.044, dark(hex, 0.7))], { seg: 6 }); }
}
/* what each kind has over his clothes. `only`: that much of it, for a body that is hung with it from outside (`deck`) */
function over(kind, look, HS, only) {
  const B = new Builder(HUMAN_BONES), k = look.bulk || 1;
  if (only !== 'sash') { if (kind === 'palace') plume(B, HS); else cap(B, HS, kind === 'port' ? 0x6e3226 : RED); }
  if (only !== 'head') sash(B, k, kind === 'port' ? 0x7d3528 : RED, kind === 'palace' ? 0.026 : 0.012);
  return B;
}
const under = (hs) => ({ c: [0.012 * hs, 1.548 + (1.735 - 1.56) * hs, 0.014 * hs], r: [0.086 * hs, 0.076 * hs, 0.103 * hs] });
/* one body: made the first time it is wanted */
export function body(w, group) {
  const kind = w.kind, l = w.look; w.rig = person(l, { id: 'coast:guard:' + l.kindOf, over: (hs) => over(kind, l, hs).geometry(), under: kind === 'palace' ? null : under }); w.anim = new HumanAnim(w.rig, { scale: w.scale, r: rng('walk:coast:' + w.id) });
  w.rig.mesh.frustumCulled = true; w.rig.root.visible = false; group.add(w.rig.root);
}
/* the same things hung on a body somebody else made (a man of a round, world/patrol.js; one who fights, actors/crown.js): two small
   meshes, on the head's bone and the hips' */
export function deck(rig, kind, look) {
  if (rig.decked) return; rig.decked = true; const M = gear();
  for (const [part, bone] of [['head', 'head'], ['sash', 'hips']]) { const key = part + kind, i = HUMAN_BONES.findIndex((b) => b[0] === bone); if (!made[key]) { const g = over(kind, look, 0.98 * 1.12, part).geometry(); g.applyMatrix4(rig.mesh.skeleton.boneInverses[i]); for (const n of ['skinIndex', 'skinWeight']) g.deleteAttribute(n); made[key] = g; } const m = new THREE.Mesh(made[key], M); m.castShadow = true; rig.mesh.skeleton.bones[i].add(m); }
}

/* ---------------- what they hold ---------------- */
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Color();
class Shape {
  constructor() { this.p = []; this.n = []; this.c = []; }
  tri(a, b, c, hex) { _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _b.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); _a.cross(_b).normalize(); _c.set(hex); for (const q of [a, b, c]) { this.p.push(...q); this.n.push(_a.x, _a.y, _a.z); this.c.push(_c.r, _c.g, _c.b); } return this; }
  geo(g, hex) { const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position, N = q.attributes.normal; _c.set(hex); for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.c.push(_c.r, _c.g, _c.b); } return this; }
  box(sx, sy, sz, x, y, z, hex) { return this.geo(new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z), hex); }
  rod(r0, r1, z0, z1, hex, n = 7) { return this.geo(new THREE.CylinderGeometry(r0, r1, Math.abs(z1 - z0), n).rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2), hex); }
  /* a blade in the y-z plane from its outline, thick down the middle */
  blade(P, t, hex) { const n = P.length, m = [0, P.reduce((s, q) => s + q[0], 0) / n, P.reduce((s, q) => s + q[1], 0) / n]; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; this.tri([t, m[1], m[2]], [t * 0.2, ...a], [t * 0.2, ...b], hex).tri([-t, m[1], m[2]], [-t * 0.2, ...b], [-t * 0.2, ...a], hex); } return this; }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
}
let GEAR = null;
const gear = () => GEAR || (GEAR = lambert({ vertexColors: true, side: THREE.DoubleSide }, { key: 'guardgear', fpars: '#define RIM_K 0.7', flight: RIM })), made = {};
function thing(kind, make, extra) { if (!made[kind]) made[kind] = make(); const m = new THREE.Mesh(made[kind], gear()); m.castShadow = true; m.userData = { kind, len: 1.3, ...extra }; return m; }
/* each lies along -Z from the fist, its foot behind. The partisan: a broad gilded blade with two small wings, a red tassel under it */
export const FOOT = 1.02;
export const partisan = () => thing('partisan', () => { const S = new Shape(); S.rod(0.017, 0.019, FOOT, -1.02, 0x5c2018).rod(0.022, 0.014, FOOT, FOOT - 0.12, GILT_D).rod(0.026, 0.026, -0.84, -1.04, GILT_D); S.geo(new THREE.ConeGeometry(0.055, 0.2, 8, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.76), RED); S.rod(0.034, 0.034, -0.84, -0.87, GILT, 9);
  S.blade([[0, -1.5], [0.055, -1.3], [0.085, -1.12], [0.05, -1.08], [0.15, -0.98], [0.045, -1.01], [0.02, -0.96], [-0.02, -0.96], [-0.045, -1.01], [-0.15, -0.98], [-0.05, -1.08], [-0.085, -1.12], [-0.055, -1.3]], 0.013, 0xb59c5e); return S.done(); }, { staff: true });
export const stave = () => thing('guardstave', () => { const S = new Shape(); S.rod(0.02, 0.022, FOOT, -0.72, ASH, 8); for (const z of [FOOT - 0.05, -0.68]) S.rod(0.027, 0.027, z - 0.045, z + 0.045, IRON, 8); S.rod(0.025, 0.025, -0.1, 0.1, WOOD, 8); return S.done(); }, { staff: true });
/* a lantern on a short pole, in the left fist: held as a torch is, and its light is where a torch's flame would be */
let glass = null;
export const lantern = () => { const m = thing('guardlantern', () => { const S = new Shape(); S.rod(0.014, 0.014, 0.16, -0.4, WOOD).rod(0.05, 0.06, -0.4, -0.425, IRON, 6).rod(0.066, 0.012, -0.575, -0.63, IRON, 6); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; S.box(0.008, 0.008, 0.16, Math.cos(a) * 0.052, Math.sin(a) * 0.052, -0.5, IRON); } return S.done(); }, { kind: 'torch' }); glass || (glass = [new THREE.CylinderGeometry(0.04, 0.04, 0.13, 6).rotateX(Math.PI / 2).translate(0, 0, -0.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.05, 0.42) })]); m.add(new THREE.Mesh(...glass)); return m; };
export const items = (kind, lit) => [kind === 'palace' ? partisan() : stave(), lit ? lantern() : null];

/* ---------------- how they stand ----------------
   The pole upright at the right side, its foot on the stone. `w.present` (0 to 1) brings it up before the face in both hands: the salute of
   the changing. Portclare's man (`w.idle`) has both hands on top of his stave and his chin going down on them */
export const bearing = (w) => (w.bear || (w.bear = (P) => {
  const go = Math.min(1, Math.hypot(w.st.vx, w.st.vz) / 1.2), k = w.present || 0, L = (a, b) => a + (b - a) * k;
  if (w.idle && go < 0.1) { const T = (G.t * 0.045 + 0.3) % 1, nod = T < 0.72 ? T / 0.72 : Math.max(0, 1 - (T - 0.72) / 0.02), look = T > 0.76 ? Math.sin((T - 0.76) / 0.24 * Math.PI) : 0; P.rw = P.lw = 1; P.rh.set(0.07, 1.16, -0.3); P.rd.set(-0.06, 1, 0.1); P.lh.set(-0.02, 1.24, -0.31); P.lean = 0.1; P.bend = 0.08 + 0.05 * nod; P.head = (P.head || 0) - 0.1 - 0.42 * nod * nod + 0.2 * look; w.watch = look; return; }
  P.rw = 1; P.rh.set(L(0.34, 0.07), 1.1 + 0.13 * go + 0.2 * k, L(-0.17, -0.36) - 0.03 * go); P.rd.set(0, 1, -0.04 * go);
  if (k > 0.02) { P.lw = k; P.lh.set(L(-0.25, 0.02), L(0.85, 0.98), L(-0.05, -0.35)); }
  const n = (G.t - w.nodT) / 0.9; if (n > 0 && n < 1) P.head = (P.head || 0) - 0.42 * Math.sin(n * Math.PI);
}));

/* ---------------- from far off ----------------
   beyond `SEEN` metres a man is one of a hundred-odd triangles in one mesh, and by night a spark for a lantern */
export const SEEN = 80, FAR = 560, SPARK = 24;
export class Distant {
  constructor(n, group) {
    const S = new Shape(), cyl = (a, b, h, y, hex, sz = 1) => S.geo(new THREE.CylinderGeometry(a, b, h, 7).scale(1, 1, sz).translate(0, y, 0), hex);
    for (const e of [-1, 1]) S.box(0.13, 0.62, 0.17, 0.1 * e, 0.31, 0, 0x8a7f6a); cyl(0.2, 0.25, 0.46, 0.83, WHITE); cyl(0.21, 0.21, 0.1, 1.08, RED); cyl(0.24, 0.2, 0.32, 1.28, WHITE, 0.75); cyl(0.13, 0.29, 0.16, 1.48, RED, 0.72); S.box(0.16, 0.2, 0.18, 0, 1.63, 0, 0x9a6c48);
    S.geo(new THREE.SphereGeometry(0.125, 8, 4, 0, 6.2832, 0, 1.5708).translate(0, 1.74, 0), RED); S.box(0.08, 0.5, 0.1, 0.3, 1.25, -0.05, WHITE); S.box(0.035, 2.0, 0.035, 0.37, 1.02, -0.2, 0x5c3a24); S.geo(new THREE.ConeGeometry(0.07, 0.42, 4).scale(0.4, 1, 1).translate(0.37, 2.25, -0.2), GILT);
    this.n = n; this.men = new THREE.InstancedMesh(S.done(), lambert({ vertexColors: true }, { key: 'guardfar' }), n);
    this.sparks = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.13, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.9, 0.7) }), n);
    for (const m of [this.men, this.sparks]) { m.frustumCulled = false; m.count = 0; m.visible = false; group.add(m); }
    this.men.name = 'coast:guards:afar'; this.sparks.name = 'coast:guards:lanterns'; this.k = this.t = 0; this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.p = new THREE.Vector3(); this.s = new THREE.Vector3();
  }
  begin() { this.k = this.t = 0; }
  add(x, y, z, yaw, scale, lit) { if (this.k >= this.n) return; this.q.setFromAxisAngle(_a.set(0, 1, 0), yaw); this.men.setMatrixAt(this.k++, this.m4.compose(this.p.set(x, y, z), this.q, this.s.setScalar(scale))); if (lit) this.sparks.setMatrixAt(this.t++, this.m4.compose(this.p.add(_a.set(-0.34, 1.75, -0.34).applyQuaternion(this.q)), this.q, this.s)); }
  spark(v) { if (this.t < this.n) this.sparks.setMatrixAt(this.t++, this.m4.compose(this.p.copy(v), this.q.identity(), this.s.setScalar(0.7))); }
  end() { this.men.count = this.k; this.men.visible = this.k > 0; this.men.instanceMatrix.needsUpdate = true; this.sparks.count = this.t; this.sparks.visible = this.t > 0; this.sparks.instanceMatrix.needsUpdate = true; }
}
