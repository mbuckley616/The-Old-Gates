/* global THREE */
/* What the Crown's guards of Ironhaven wear and carry (Session 3561), and how they are drawn from far off.
   The look is the canon's Crown (crimson and gold; docs/art/thumbs OG-048, OG-059): the crimson coat and shoulder cape
   of a road post, with a kettle helm where the road's men wear a nose-bar, plate kept bright, a long crimson cloak, a
   halberd taller than the man and a crimson shield with the gold sun-cross of OG-059. The bodies are `buildHuman`'s own keys
   and nothing else; the halberd and the shield are made here and held as anything is (`HumanAnim.hold`). Which face a man has comes
   off a stream of his own, by his id. */
import { G } from '../game/ctx.js';
import { rng } from '../core/util.js';
import { buildHuman, heldItem } from '../actors/rig.js';
import { person } from '../actors/people.js';   /* which body a person has (Session 3610) */
import { HumanAnim } from '../actors/anim.js';
import { Cape } from '../actors/cape.js';
import { lambert, RIM } from '../render/shared.js';

const CRIMSON = 0x941d18, DEEP = 0x6f1713, GOLD = 0xc8a03c, STEEL = 0x9aa0a9, STEEL_D = 0x6b7078, ASH = 0x4c3826, WOOD = 0x3a2a1c, FIELD = 0x7e1814, GILT = 0xa07a2c;
const WEAR = { tunic: CRIMSON, surcoat: CRIMSON, mantle: DEEP, armour: 0x5b6068, sleeve: 0x4f545c, trousers: 0x2a2626, boots: 0x241a14, leather: 0x2a1c12, trim: GOLD,
  pauldron: STEEL, bracer: 0x4a3a28, glove: 0x3a2a1a, hood: 0x565b63, helm: 'kettle', helmC: STEEL, helmTrim: GOLD, gauntlet: STEEL_D, greaves: STEEL_D, greavesTrim: STEEL };
/* the canon's Gatelanders: fair to ruddy, freckled, dark hair or red */
const SKIN = [0xc09674, 0xcaa081, 0xb98a66, 0xb07f5c, 0xc59b7e], HAIR = [0x2a1c14, 0x6e3216, 0x4a3018, 0x8a4420, 0x3a2a1c];
export function guardLook(id) {
  const R = rng('guard:' + id), hair = HAIR[Math.floor(R() * HAIR.length)], look = { ...WEAR, skin: SKIN[Math.floor(R() * SKIN.length)], hair };
  if (R() < 0.45) look.beard = hair;
  look.bulk = 1 + R() * 0.07; look.shoulders = 1.02 + R() * 0.05;
  return { look, scale: 1.01 + R() * 0.035 };   /* picked men, near one height */
}

/* ---------------- shapes: lists of corners with a colour each, three to a face ---------------- */
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Color();
class Shape {
  constructor() { this.p = []; this.n = []; this.c = []; }
  tri(a, b, c, hex) { _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _b.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); _a.cross(_b).normalize(); _c.set(hex); for (const q of [a, b, c]) { this.p.push(q[0], q[1], q[2]); this.n.push(_a.x, _a.y, _a.z); this.c.push(_c.r, _c.g, _c.b); } return this; }
  quad(a, b, c, d, hex) { return this.tri(a, b, c, hex).tri(a, c, d, hex); }
  geo(g, hex) { const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position, N = q.attributes.normal; _c.set(hex); for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.c.push(_c.r, _c.g, _c.b); } return this; }
  box(sx, sy, sz, x, y, z, hex) { return this.geo(new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z), hex); }
  /* a flat plate in the y-z plane from its outline, which bulges everywhere, `t` thick either side */
  plate(P, t, hex) { const n = P.length, m = [0, P.reduce((s, q) => s + q[0], 0) / n, P.reduce((s, q) => s + q[1], 0) / n];
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], e = 0.25; this.tri([t, m[1], m[2]], [t * e, a[0], a[1]], [t * e, b[0], b[1]], hex).tri([-t, m[1], m[2]], [-t * e, b[0], b[1]], [-t * e, a[0], a[1]], hex); } return this; }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
}
let GEAR = null;
const gear = () => GEAR || (GEAR = lambert({ vertexColors: true, side: THREE.DoubleSide }, { key: 'guardgear', fpars: '#define RIM_K 0.7', flight: RIM }));
const made = {};
function thing(kind, make, extra) { if (!made[kind]) made[kind] = make(); const m = new THREE.Mesh(made[kind], gear()); m.castShadow = true; m.userData = { kind, len: 1.3, ...extra }; return m; }

/* the halberd: it lies along -Z from the fist as anything held does, its foot behind at +Z. `foot` is the shaft below the fist */
export const POLE = { foot: 1.02, head: 1.42 };
export const halberd = () => thing('halberd', () => {
  const S = new Shape();
  S.geo(new THREE.CylinderGeometry(0.017, 0.019, 2.06, 7).rotateX(Math.PI / 2).translate(0, 0, POLE.foot - 1.03), ASH);
  S.geo(new THREE.CylinderGeometry(0.023, 0.014, 0.12, 7).rotateX(-Math.PI / 2).translate(0, 0, POLE.foot - 0.06), STEEL_D);
  S.geo(new THREE.CylinderGeometry(0.026, 0.026, 0.3, 7).rotateX(Math.PI / 2).translate(0, 0, -0.93), STEEL_D);
  for (const z of [-0.77, -1.08]) S.geo(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 8).rotateX(Math.PI / 2).translate(0, 0, z), GOLD);
  S.geo(new THREE.ConeGeometry(0.05, 0.15, 7, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.7), CRIMSON);   /* a tassel under the head */
  S.plate([[0.02, -0.84], [0.13, -0.8], [0.235, -0.73], [0.265, -0.92], [0.235, -1.11], [0.13, -1.03], [0.02, -0.99]], 0.011, STEEL);
  S.plate([[-0.02, -0.86], [-0.17, -0.87], [-0.02, -0.98]], 0.011, STEEL);
  S.geo(new THREE.ConeGeometry(0.036, 0.36, 4).rotateX(-Math.PI / 2).translate(0, 0, -POLE.head + 0.16), STEEL);
  return S.done();
}, { staff: true });

/* the shield: its face is +X and it stands along Y (`HumanAnim._shield`); a heater, bowed, crimson with a gold rim and a sun-cross */
export const crownShield = () => thing('crownshield', () => {
  const S = new Shape(), H = 0.94, W = 0.27, wide = (v) => (v < 0.42 ? W : W * Math.sqrt(Math.max(0.0004, 1 - ((v - 0.42) / 0.58) ** 2))), bow = (z) => 0.05 - 0.75 * z * z;
  const at = (u, v, o = 0, k = 1) => { const z = u * wide(v) * k; return [bow(z) + o, H * (0.44 - v), z]; }, nu = 6, nv = 9;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const u0 = -1 + 2 * i / nu, u1 = -1 + 2 * (i + 1) / nu, v0 = j / nv, v1 = (j + 1) / nv;
    S.quad(at(u0, v1), at(u0, v0), at(u1, v0), at(u1, v1), FIELD); S.quad(at(u0, v0, -0.025), at(u0, v1, -0.025), at(u1, v1, -0.025), at(u1, v0, -0.025), WOOD);
  }
  /* the rim, down each side and over the top; and the cross, with the sun's round where its arms meet */
  for (const e of [-1, 1]) for (let j = 0; j < nv; j++) { const v0 = j / nv, v1 = (j + 1) / nv; S.quad(at(e, v0, 0.012, 1.02), at(e, v1, 0.012, 1.02), at(e * 0.88, v1, 0.012), at(e * 0.88, v0, 0.012), GILT); S.quad(at(e, v0, 0.012, 1.02), at(e, v1, 0.012, 1.02), at(e, v1, -0.03, 1.02), at(e, v0, -0.03, 1.02), GILT); }
  const bar = (z0, z1, v0, v1, o) => { const q = (z, v) => [bow(z) + o, H * (0.44 - v), z]; S.quad(q(z0, v0), q(z1, v0), q(z1, v1), q(z0, v1), GILT); };
  for (let i = 0; i < nu; i++) bar(-W + 2 * W * i / nu, -W + 2 * W * (i + 1) / nu, 0, 0.045, 0.014);
  for (let i = 0; i < 4; i++) bar(-0.2 + 0.1 * i, -0.1 + 0.1 * i, 0.345, 0.395, 0.016);
  bar(-0.02, 0.02, 0.12, 0.74, 0.016);
  S.geo(new THREE.TorusGeometry(0.1, 0.014, 4, 16).rotateY(Math.PI / 2).translate(0.062, H * 0.07, 0), GILT); S.geo(new THREE.SphereGeometry(0.05, 10, 6).scale(0.6, 1, 1).translate(0.06, H * 0.07, 0), GILT);
  return S.done();
});

/* ---------------- how they stand and walk ---------------- */
/* the halberd upright at the right side, its foot on the ground (carried a hand clear of it when he walks), the shield on
   the left arm; and a nod, begun at `w.nodT` */
export const bearing = (w) => (w.bear || (w.bear = (P) => {
  const v = Math.hypot(w.st.vx, w.st.vz), go = Math.min(1, v / 1.2);
  P.rw = 1; P.rh.set(0.34, 1.1 + 0.13 * go, -0.17 - 0.03 * go); P.rd.set(0, 1, -0.05 * go);
  if (w.anim.shield) { P.lw = 0.88; P.lh.set(-0.27, 1.02, -0.2); }
  const k = (G.t - w.nodT) / 0.9; if (k > 0 && k < 1) P.head = (P.head || 0) - 0.42 * Math.sin(k * Math.PI);
}));
export const items = (lit) => [halberd(), lit ? heldItem('torch') : crownShield()];

/* the cloak: hung from the shoulders under the short cape, and stirred by the wind. One who stands more than `near` metres off keeps
   it as it last hung */
export const CLOAK = { near: 45 };
export function cloak(w, group) {
  const c = new Cape(w.rig, { color: 0x7c1915, trim: GOLD, length: 0.98, width: 0.2 });
  c.mesh.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.7); c.mesh.frustumCulled = true; c.mesh.visible = false; group.add(c.mesh); w.cape = c; return c;
}
export function hang(w, dt, d, moving) {
  const c = w.cape; c.mesh.visible = w.rig.root.visible; if (!c.mesh.visible) return;
  c.mesh.geometry.boundingSphere.center.set(w.x, w.y + 1, w.z); c.floor = w.y;
  if (moving || d < CLOAK.near || !c.ready || c.settle > 0) { if (!c.ready) c.settle = 1.5; else c.settle -= dt; c.update(dt, G.t); }
}
/* one body: made the first time it is wanted, so that the region's load does not pay for it */
export function body(w, group) {
  w.rig = person(w.look); w.anim = new HumanAnim(w.rig, { scale: w.scale, r: rng('walk:guard:' + w.id) });
  w.rig.mesh.frustumCulled = true; w.rig.root.visible = false; group.add(w.rig.root); cloak(w, group);
}

/* ---------------- from far off ----------------
   Beyond `SEEN` metres a man is one of two hundred-odd triangles in one mesh, so that the rank before the gate is seen from the
   causeway's far end; and by night a spark for the torch he carries. Two draws, however many men there are */
export const SEEN = 85, FAR = 620, SPARK = 24;
export class Distant {
  constructor(n, group) {
    const S = new Shape();
    for (const e of [-1, 1]) S.box(0.13, 0.62, 0.17, 0.1 * e, 0.31, 0, 0x34343a);
    S.geo(new THREE.CylinderGeometry(0.2, 0.25, 0.52, 7).translate(0, 0.86, 0), CRIMSON); S.geo(new THREE.CylinderGeometry(0.24, 0.2, 0.36, 7).scale(1, 1, 0.75).translate(0, 1.28, 0), CRIMSON);
    S.geo(new THREE.CylinderGeometry(0.21, 0.21, 0.05, 7).translate(0, 1.09, 0), GOLD); S.geo(new THREE.CylinderGeometry(0.13, 0.31, 0.16, 7).scale(1, 1, 0.72).translate(0, 1.48, 0), DEEP);
    S.box(0.16, 0.2, 0.18, 0, 1.63, 0, 0xb98e6e); S.geo(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 9).translate(0, 1.76, 0), STEEL); S.geo(new THREE.SphereGeometry(0.125, 8, 4, 0, 6.2832, 0, 1.5708).translate(0, 1.76, 0), STEEL);
    S.quad([-0.22, 1.5, 0.15], [0.22, 1.5, 0.15], [0.3, 0.42, 0.3], [-0.3, 0.42, 0.3], 0x7c1915).quad([0.22, 1.5, 0.15], [-0.22, 1.5, 0.15], [-0.3, 0.42, 0.3], [0.3, 0.42, 0.3], 0x7c1915);
    S.box(0.08, 0.5, 0.1, 0.3, 1.25, -0.05, 0x5b6068); S.box(0.035, 2.1, 0.035, 0.37, 1.05, -0.2, ASH); S.box(0.03, 0.36, 0.3, 0.37, 2.05, -0.27, STEEL); S.geo(new THREE.ConeGeometry(0.04, 0.34, 4).translate(0.37, 2.4, -0.2), STEEL);
    S.geo(new THREE.BoxGeometry(0.46, 0.8, 0.05).rotateY(0.6).translate(-0.27, 1.02, -0.27), CRIMSON); S.geo(new THREE.BoxGeometry(0.05, 0.8, 0.06).rotateY(0.6).translate(-0.275, 1.02, -0.28), GOLD); S.geo(new THREE.BoxGeometry(0.46, 0.06, 0.06).rotateY(0.6).translate(-0.275, 1.1, -0.28), GOLD);
    this.n = n; this.men = new THREE.InstancedMesh(S.done(), lambert({ vertexColors: true }, { key: 'guardfar' }), n);
    this.sparks = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.17, 0).scale(1, 1.6, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.9, 0.5) }), n);
    for (const m of [this.men, this.sparks]) { m.frustumCulled = false; m.count = 0; m.visible = false; group.add(m); }
    this.men.name = 'guards afar'; this.sparks.name = 'guards’ torches afar'; this.k = this.t = 0; this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.p = new THREE.Vector3(); this.s = new THREE.Vector3();
  }
  begin() { this.k = this.t = 0; }
  add(x, y, z, yaw, scale, lit) {
    if (this.k >= this.n) return; this.q.setFromAxisAngle(_a.set(0, 1, 0), yaw); this.men.setMatrixAt(this.k++, this.m4.compose(this.p.set(x, y, z), this.q, this.s.setScalar(scale)));
    if (lit) this.sparks.setMatrixAt(this.t++, this.m4.compose(this.p.add(_a.set(-0.34, 1.9, -0.34).applyQuaternion(this.q)), this.q, this.s));
  }
  /* and the torch in the hand of a man near enough to be drawn as he is: past `SPARK` metres its own flame is a few specks */
  spark(v) { if (this.t < this.n) this.sparks.setMatrixAt(this.t++, this.m4.compose(this.p.copy(v), this.q.identity(), this.s.setScalar(0.8))); }
  end() { this.men.count = this.k; this.men.visible = this.k > 0; this.men.instanceMatrix.needsUpdate = true; this.sparks.count = this.t; this.sparks.visible = this.t > 0; this.sparks.instanceMatrix.needsUpdate = true; }
}
