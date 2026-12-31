/* global THREE */
/* What the Gilded Coast's own guards wear and carry (Session 3737), and how they are drawn from far off.
   They are the city's and not the Crown's, and this is a French and Norman court: the palace's guard (`palace`) has a red surcoat to the
   knee with a gilt star on it, a polished breastplate and gorget edged in old gilt, white sleeves slashed with red, white hose, black
   boots, white gloves, a kettle hat with one long white plume that falls behind, and a partisan. `officer` is the same with a short
   cape and a sword, `drummer` the same with a drum. A `quay` man has linen, a red sash, a red cap and a plain stave; `port`,
   Portclare's, what a quay's man is given, ten years on. The body is `person`'s (actors/people.js) and what is laid over it is in its own
   mesh, so a man is one draw and what he holds */
import { G } from '../game/ctx.js';
import { rng } from '../core/util.js';
import { Builder, HUMAN_BONES, heldItem } from '../actors/rig.js';
import { person } from '../actors/people.js';
import { yoked } from '../actors/figure-shape.js';   /* (what lies on the shoulders goes where they went; Session 4116) */
import { HumanAnim } from '../actors/anim.js';
import { lambert, RIM } from '../render/shared.js';

const STEEL = 0x9ba1a8, WHITE = 0xddd5c2, LINEN = 0xc9bd9f, RED = 0x9c2119, DEEP = 0x741812, GILT = 0x967a42, GILT_D = 0x6b5630, WOOD = 0x6a4a2c, ASH = 0x8a6c46, IRON = 0x565a60, BONE = 0xe9e2d0;
const WEAR = {
  palace: { tunic: WHITE, surcoat: RED, coat: GILT, skirt: 'tunic', sleeve: WHITE, trousers: 0xd8d1c2, boots: 0x17130f, leather: 0x3a261a, trim: GILT, glove: 0xe6e0d2, helm: 'kettle', helmC: STEEL, helmTrim: GILT },
  quay: { tunic: LINEN, sleeve: WHITE, trousers: 0x4a4238, boots: 0x33241a, leather: 0x4a3020, trim: RED, bracer: 0x5a4028, skirt: 'tunic' },
  port: { tunic: 0xa99e86, sleeve: 0xb5ab94, trousers: 0x4a4238, boots: 0x2c211a, leather: 0x43301f, trim: 0x7d3a2c, skirt: 'tunic', beard: 0x5a5048, hair: 0x5a5048 },
};
export const COURT = ['palace', 'officer', 'drummer'];
/* the coast's people: browner than Ironhaven's, dark hair */
const SKIN = [0xb07f5c, 0xa8784f, 0x96683f, 0xbc8a64, 0x8a5e3c], HAIR = [0x1c1512, 0x2a1c14, 0x3a2719, 0x241a16];
export function guardLook(kind, id) {
  const court = COURT.includes(kind), n = Math.floor(rng('coast:guard:' + id)() * 5), R = rng('coast:guard:' + kind + n), hair = HAIR[Math.floor(R() * HAIR.length)], look = { skin: SKIN[n], hair, hairStyle: 'short', ...WEAR[court ? 'palace' : kind] }; if (kind === 'officer') look.mantle = DEEP;
  if (kind !== 'port' && R() < 0.35) look.beard = hair; look.bulk = 0.98 + R() * 0.06; look.shoulders = 1.01 + R() * 0.04; look.kindOf = kind + n;   /* (five faces of each kind: men of one face share one mesh) */
  return { look, kind, scale: court ? 1.02 + n * 0.004 : 0.98 + n * 0.012 };
}

/* ---------------- laid on the body ---------------- */
const dark = (c, f) => new THREE.Color(c).multiplyScalar(f).getHex();
/* the figure's own trunk (actors/figure.js, `TK`): height, half width, how deep before and behind, its middle, how square */
const TRUNK = [[1.09, 0.134, 0.093, 0.088, 0.002, 2.3], [1.18, 0.148, 0.107, 0.097, 0.002, 2.4], [1.28, 0.172, 0.127, 0.115, 0.004, 2.5], [1.37, 0.19, 0.134, 0.124, 0.008, 2.5], [1.43, 0.195, 0.124, 0.122, 0.01, 2.4], [1.46, 0.193, 0.104, 0.11, 0.012, 2.3], [1.481, 0.17, 0.084, 0.097, 0.014, 2.2], [1.5, 0.148, 0.072, 0.088, 0.014, 2.1], [1.516, 0.124, 0.064, 0.081, 0.013, 2], [1.53, 0.098, 0.06, 0.075, 0.013, 2], [1.56, 0.066, 0.056, 0.064, 0.013, 2]];
/* its point at a height and an angle round from the front, `off` metres out */
function on(k, y, a, off) { let i = 0; while (i < TRUNK.length - 2 && TRUNK[i + 1][0] < y) i++; const p = TRUNK[i], q = TRUNK[i + 1], u = Math.max(0, Math.min(1, (y - p[0]) / (q[0] - p[0]))), t = p.map((v, n) => v + (q[n] - v) * u), pw = (v, n) => Math.sign(v) * Math.abs(v) ** n, c = Math.cos(a), s = Math.sin(a); return [pw(s, 2 / t[5]) * (t[1] * k + off), y, t[4] - pw(c, 2 / t[5]) * ((c > 0 ? t[2] : t[3]) * k + off)]; }
/* a sheet of corners, `f(i, j)` the place and the colour of each */
function sheet(B, nu, nv, w, f) { const n = B.pos.length / 3; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const [p, c] = f(i, j); B.vert(p[0], p[1], p[2], c, w); } for (let j = 1; j < nv; j++) for (let i = 1; i < nu; i++) { const d = n + j * nu + i, c = d - 1, b = d - nu, a = b - 1; B.ind.push(a, c, b, b, c, d); } }
/* the breastplate where the surcoat is cut away for it, round over the breast to a point, keeled; the gorget over it; both edged in gilt */
function plate(B, k, gorget) {
  const W = ['chest', 1], nu = 21, wide = 1.02, foot = (a) => 1.262 + 0.1 * (Math.abs(a) / wide) ** 1.6;
  const lit = (a, y) => dark(STEEL, 0.86 + 0.34 * Math.exp(-((a - 0.34) ** 2) / 0.03) + 0.2 * Math.exp(-(a * a) / 0.004) + 0.16 * (y - 1.3) / 0.14);
  if (!gorget) { const rows = [0, 0.055, 0.075, 0.3, 0.55, 0.8, 1]; sheet(B, nu, rows.length, W, (i, j) => { const a = -wide + 2 * wide * i / (nu - 1), y = foot(a) + (1.468 - foot(a)) * rows[j], edge = i === 0 || i === nu - 1 || j < 2; return [on(k, y, a, (edge && j !== 1 ? 0.004 : 0.0125) + 0.013 * Math.exp(-(a * a) / 0.02) * Math.sin(Math.PI * Math.min(1, rows[j] * 0.9 + 0.1))), edge || i === 1 || i === nu - 2 ? GILT : lit(a, y)]; }); }
  const G5 = [[1.462, 0.01, GILT_D], [1.464, 0.021, GILT], [1.476, 0.021, GILT], [1.478, 0.017, dark(STEEL, 0.8)], [1.505, 0.016, dark(STEEL, 1.1)], [1.53, 0.014, STEEL], [1.552, 0.016, dark(STEEL, 1.15)], [1.554, 0.02, GILT], [1.564, 0.02, GILT], [1.564, 0.006, 0x1a1410]];
  sheet(B, 25, G5.length, ['chest', 0.75, 'neck', 0.25], (i, j) => { const a = i / 24 * Math.PI * 2; return [on(k, G5[j][0] - 0.02 * Math.max(0, Math.cos(a)) * (j < 4 ? 1 : 0.3), a, G5[j][1]), G5[j][2]]; });
}
/* the coast's device, a star of eight points in a ring, sewn on the surcoat's skirt before and on its back */
function star(B, at, r, w) { const n = B.pos.length / 3; B.vert(...at(0, 0), dark(GILT, 1.25), w); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, q = i % 2 ? r * 0.36 : i % 4 ? r * 0.72 : r; B.vert(...at(Math.sin(a) * q, Math.cos(a) * q), i % 2 ? GILT_D : GILT, w); } for (let i = 0; i < 16; i++) B.ind.push(n, n + 1 + i, n + 1 + (i + 1) % 16); }
/* a full upper sleeve, white, slashed with red, gathered over the elbow */
function puff(B, k, sh, s) {
  const S = s > 0 ? 'R' : 'L', W = ['arm' + S, 1], x = 0.2 * sh * s, n = 9, P = [[1.44, 0.062], [1.425, 0.074], [1.39, 0.082], [1.35, 0.083], [1.31, 0.077], [1.275, 0.063], [1.262, 0.056]];
  for (let c = 0; c < n; c++) for (const [f0, f1, hex, out] of [[0, 0.62, 0xddd5c2, 0], [0.62, 1, RED, -0.005]]) sheet(B, 3, P.length, W, (i, j) => { const a = -(c + f0 + (f1 - f0) * i / 2) / n * Math.PI * 2, r = P[j][1] * k + out + (hex === RED ? 0 : 0.004 * (i === 1)); return [[x + s * 0.004 + Math.cos(a) * r, P[j][0], 0.004 + Math.sin(a) * r], j > 4 || j < 1 ? dark(hex, 0.74) : hex]; });
  B.tube([{ p: [x + s * 0.004, 1.268, 0.004], ru: 0.061 * k, rv: 0.061 * k, w: W, c: GILT_D }, { p: [x + s * 0.004, 1.25, 0.003], ru: 0.059 * k, rv: 0.059 * k, w: W, c: GILT }], { seg: 12, cap: false });
}
/* one long white plume from the hat's band, up a hand and falling behind to the shoulders */
function plume(B, HS) {
  const H = ['head', 1], P = (x, y, z) => [x * HS, 1.548 + (y - 1.56) * HS, z * HS], L = [[0.075, 1.775, 0.02, 0.008], [0.08, 1.83, 0.035, 0.026], [0.078, 1.868, 0.08, 0.04], [0.07, 1.87, 0.135, 0.047], [0.06, 1.835, 0.182, 0.05], [0.05, 1.775, 0.208, 0.049], [0.042, 1.71, 0.216, 0.044], [0.036, 1.65, 0.212, 0.034], [0.034, 1.605, 0.2, 0.012]];
  B.tube(L.map(([x, y, z, r], i) => ({ p: P(x, y, z), ru: r * 0.9, rv: r * 0.42, w: H, c: dark(BONE, i % 2 ? 0.94 : 1.04) })), { seg: 8, u: [1, 0, 0], v: [0, 0.6, 0.8] }); B.ellipsoid(P(0.078, 1.772, 0.015), [0.017, 0.02, 0.012], GILT, H, { ws: 6, hs: 4 });
}
function cap(B, HS, hex) { const H = ['head', 1]; B.xf = (x, y, z) => [x * HS, 1.548 + (y - 1.56) * HS, z * HS]; B.ellipsoid([0.014, 1.775, 0.02], [0.114, 0.056, 0.13], hex, H, { ws: 12, hs: 6 }); B.tube([{ p: [0, 1.735, 0.012], ru: 0.097, rv: 0.116, w: H, c: dark(hex, 0.62) }, { p: [0, 1.762, 0.012], ru: 0.101, rv: 0.12, w: H, c: dark(hex, 0.62) }], { seg: 12, cap: false }); B.xf = null; }
/* a sash round the waist, its two ends hanging at the left hip */
function sash(B, k, hex, fat) {
  const W = ['hips', 0.55, 'spine', 0.45], x = 0.168 * k + fat, z = 0.13 * k + fat;
  B.tube([{ p: [0, 1.03, 0], ru: x, rv: z, w: W, c: dark(hex, 0.8) }, { p: [0, 1.05, 0], ru: x + 0.012, rv: z + 0.012, w: W, c: hex }, { p: [0, 1.085, 0], ru: x + 0.006, rv: z + 0.006, w: W, c: dark(hex, 0.86) }, { p: [0, 1.11, 0], ru: x + 0.01, rv: z + 0.01, w: W, c: hex }, { p: [0, 1.13, 0], ru: x - 0.004, rv: z - 0.004, w: W, c: dark(hex, 0.8) }], { seg: 16, cap: false });
  B.ellipsoid([-0.115, 1.075, -z * 0.86], [0.034, 0.036, 0.026], hex, W, { ws: 7, hs: 5 });
  for (const [dx, l, s] of [[-0.022, 0.36, 1], [0.022, 0.28, 0.9]]) { const at = (y, w, c) => ({ p: [-0.115 + dx * (1 + (1.06 - y) * 2), y, -z * 0.86 - 0.012 - (1.06 - y) * 0.07], ru: w * s, rv: 0.008, w: y > 0.92 ? ['hips', 1] : ['hips', 0.45, 'thighL', 0.55], c }); B.tube([at(1.06, 0.018, hex), at(0.95, 0.032, dark(hex, 0.92)), at(1.06 - l * 0.72, 0.04, hex), at(1.06 - l, 0.044, dark(hex, 0.7))], { seg: 6 }); }
}
/* what each kind has over his clothes, by the bone it is mostly on: a body somebody else made is hung with the same, a bone at a time (`deck`) */
const court = { head: (B, l, HS) => plume(B, HS), chest: (B, l) => plate(B, l.bulk), hips(B, l) { const k = l.bulk, face = (z0) => (x, y) => { const a = Math.max(-0.95, Math.min(0.95, x / 0.2)); return [x, 0.86 + y, -(z0 * k * Math.sqrt(1 - a * a * 0.5))]; }; star(B, face(0.176), 0.082, ['hips', 1]); }, armR: (B, l) => puff(B, l.bulk, l.shoulders, 1), armL: (B, l) => puff(B, l.bulk, l.shoulders, -1) };
const plain = (hat, cloth) => ({ head: (B, l, HS) => cap(B, HS, hat), hips: (B, l) => sash(B, l.bulk, cloth, 0.012) });
const PARTS = { palace: court, officer: { ...court, chest: (B, l) => plate(B, l.bulk, true) } /* (his cape lies where the plate would be) */, drummer: court, quay: plain(RED, RED), port: plain(0x6e3226, 0x7d3528) };
function over(kind, look, HS, only) { const B = new Builder(HUMAN_BONES), P = PARTS[kind]; for (const n in P) if (!only || only === n) P[n](B, look, HS); return yoked(B, look); }
const under = (hs) => ({ c: [0.012 * hs, 1.548 + (1.735 - 1.56) * hs, 0.014 * hs], r: [0.086 * hs, 0.076 * hs, 0.103 * hs] });
/* one body: made the first time it is wanted */
export function body(w, group) {
  const kind = w.kind, l = w.look; w.rig = person(l, { id: 'coast:guard:' + l.kindOf, over: (hs) => over(kind, l, hs).geometry(), under: COURT.includes(kind) ? null : under }); w.anim = new HumanAnim(w.rig, { scale: w.scale, r: rng('walk:coast:' + w.id) });
  w.rig.mesh.frustumCulled = true; w.rig.root.visible = false; group.add(w.rig.root);
}
/* the same things hung on a body somebody else made (a man of a round, world/patrol.js; one who fights, actors/crown.js): a small mesh
   on each bone that has something */
export function deck(rig, kind, look) {
  if (rig.decked) return; rig.decked = true; const M = gear();
  for (const part in PARTS[kind]) { const key = part + kind, i = HUMAN_BONES.findIndex((b) => b[0] === part); if (!made[key]) { const g = over(kind, look, 0.98 * 1.12, part).geometry(); g.applyMatrix4(rig.mesh.skeleton.boneInverses[i]); for (const n of ['skinIndex', 'skinWeight']) g.deleteAttribute(n); made[key] = g; } const m = new THREE.Mesh(made[key], M); m.castShadow = true; rig.mesh.skeleton.bones[i].add(m); }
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
  S.blade([[0, -1.52], [0.072, -1.33], [0.112, -1.14], [0.06, -1.09], [0.17, -0.97], [0.05, -1.01], [0.02, -0.96], [-0.02, -0.96], [-0.05, -1.01], [-0.17, -0.97], [-0.06, -1.09], [-0.112, -1.14], [-0.072, -1.33]], 0.015, 0xa9aeb4); return S.done(); }, { staff: true });
export const stave = () => thing('guardstave', () => { const S = new Shape(); S.rod(0.02, 0.022, FOOT, -0.72, ASH, 8); for (const z of [FOOT - 0.05, -0.68]) S.rod(0.027, 0.027, z - 0.045, z + 0.045, IRON, 8); S.rod(0.025, 0.025, -0.1, 0.1, WOOD, 8); return S.done(); }, { staff: true });
/* a lantern on a short pole, in the left fist: held as a torch is, and its light is where a torch's flame would be */
let glass = null;
export const lantern = () => { const m = thing('guardlantern', () => { const S = new Shape(); S.rod(0.014, 0.014, 0.16, -0.4, WOOD).rod(0.05, 0.06, -0.4, -0.425, IRON, 6).rod(0.066, 0.012, -0.575, -0.63, IRON, 6); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; S.box(0.008, 0.008, 0.16, Math.cos(a) * 0.052, Math.sin(a) * 0.052, -0.5, IRON); } return S.done(); }, { kind: 'torch' }); glass || (glass = [new THREE.CylinderGeometry(0.04, 0.04, 0.13, 6).rotateX(Math.PI / 2).translate(0, 0, -0.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.05, 0.42) })]); m.add(new THREE.Mesh(...glass)); return m; };
/* a deep drum on a sling, at the drummer's left thigh, and the sticks in his fists */
export function sling(w) { const m = thing('guarddrum', () => { const S = new Shape(), cyl = (a, h, y, hex) => S.geo(new THREE.CylinderGeometry(a, a, h, 16).translate(0, y, 0), hex); cyl(0.19, 0.34, 0, RED); cyl(0.198, 0.045, 0.165, GILT); cyl(0.198, 0.045, -0.165, GILT); cyl(0.184, 0.012, 0.19, BONE); for (let i = 0; i < 10; i++) for (const e of [-1, 1]) { const a = (i + 0.25 * e) / 10 * Math.PI * 2; S.geo(new THREE.BoxGeometry(0.009, 0.31, 0.009).rotateZ(e * 0.17).translate(0, 0, 0.193).rotateY(a), BONE); } return S.done(); }); m.position.set(-0.14, -0.05, -0.3); m.rotation.set(0.22, 0, -0.2); w.rig.mesh.skeleton.bones[HUMAN_BONES.findIndex((b) => b[0] === 'hips')].add(m);
  const l = stick(); l.position.set(0, -0.075, -0.005); l.rotation.set(-0.5, -0.7, 0); w.rig.mesh.skeleton.bones[HUMAN_BONES.findIndex((b) => b[0] === 'handL')].add(l); return m; }
const stick = () => thing('drumstick', () => { const S = new Shape(); S.rod(0.009, 0.007, 0.05, -0.3, ASH, 6).geo(new THREE.SphereGeometry(0.014, 6, 4).translate(0, 0, -0.31), ASH); return S.done(); });
export const items = (kind, lit) => [kind === 'officer' ? heldItem('steelsword') : kind === 'drummer' ? stick() : COURT.includes(kind) ? partisan() : stave(), lit ? lantern() : null];

/* ---------------- how they stand ----------------
   The pole upright at the right side, its foot on the stone. In the changing `w.carry` (0 to 1) lifts it off the ground as they march,
   and `w.present` brings it up before the face in both hands. Portclare's man (`w.idle`) has both hands on top of his stave and his
   chin going down on them. The officer has his sword at the shoulder, and before his face to salute; the drummer's sticks go turn about with
   the march (`w.beat`, in steps, or nothing while the drum is still) */
export const bearing = (w) => (w.bear || (w.bear = (P) => {
  const go = Math.min(1, Math.hypot(w.st.vx, w.st.vz) / 1.2), k = w.present || 0, up = w.carry ?? go, L = (a, b) => a + (b - a) * k;
  if (w.idle && go < 0.1) { const T = (G.t * 0.045 + 0.3) % 1, nod = T < 0.72 ? T / 0.72 : Math.max(0, 1 - (T - 0.72) / 0.02), look = T > 0.76 ? Math.sin((T - 0.76) / 0.24 * Math.PI) : 0; P.rw = P.lw = 1; P.rh.set(0.07, 1.16, -0.3); P.rd.set(-0.06, 1, 0.1); P.lh.set(-0.02, 1.24, -0.31); P.lean = 0.1; P.bend = 0.08 + 0.05 * nod; P.head = (P.head || 0) - 0.1 - 0.42 * nod * nod + 0.2 * look; w.watch = look; return; }
  P.rw = 1;
  if (w.kind === 'drummer') { const b = w.beat, hit = (o) => (b === null || b === undefined ? 0 : Math.max(0, Math.cos(((b + o) % 2) * Math.PI)) ** 0.5); P.lw = 1; P.rh.set(0.08, 1.03 + 0.1 * (1 - hit(0)), -0.36); P.rd.set(-0.72, -0.35 + 0.5 * (1 - hit(0)), -0.55); P.lh.set(-0.3, 1.03 + 0.1 * (1 - hit(1)), -0.34); return; }
  if (w.kind === 'officer') { P.rh.set(L(0.3, 0.07), L(1.0, 1.34), L(-0.2, -0.3)); P.rd.set(L(0.1, 0), 1, L(0.28, -0.06)); return; }
  P.rh.set(L(0.34, 0.07), 1.1 + 0.13 * up + 0.2 * k, L(-0.17, -0.36) - 0.03 * up); P.rd.set(0, 1, -0.04 * up);
  if (k > 0.02) { P.lw = k; P.lh.set(L(-0.25, 0.02), L(0.85, 0.98), L(-0.05, -0.35)); }
  const n = (G.t - w.nodT) / 0.9; if (n > 0 && n < 1) P.head = (P.head || 0) - 0.42 * Math.sin(n * Math.PI);
}));

/* ---------------- from far off ----------------
   beyond `SEEN` metres a man is one of a hundred-odd triangles in one mesh, and by night a spark for a lantern */
export const SEEN = 80, FAR = 560, SPARK = 24;
export class Distant {
  constructor(n, group) {
    const S = new Shape(), cyl = (a, b, h, y, hex, sz = 1) => S.geo(new THREE.CylinderGeometry(a, b, h, 7).scale(1, 1, sz).translate(0, y, 0), hex);
    for (const e of [-1, 1]) S.box(0.13, 0.62, 0.17, 0.1 * e, 0.31, 0, 0x2a241e); cyl(0.2, 0.27, 0.52, 0.8, RED); cyl(0.21, 0.21, 0.06, 1.08, 0x3a261a); cyl(0.24, 0.2, 0.32, 1.28, RED, 0.75); S.box(0.26, 0.2, 0.06, 0, 1.38, -0.17, STEEL); cyl(0.13, 0.27, 0.14, 1.48, WHITE, 0.72); S.box(0.16, 0.2, 0.18, 0, 1.63, 0, 0x9a6c48);
    S.geo(new THREE.ConeGeometry(0.19, 0.16, 8).translate(0, 1.79, 0), STEEL); S.box(0.06, 0.24, 0.08, 0.04, 1.75, 0.2, BONE); S.box(0.08, 0.5, 0.1, 0.3, 1.25, -0.05, WHITE); S.box(0.08, 0.5, 0.1, -0.3, 1.2, 0, WHITE); S.box(0.035, 2.0, 0.035, 0.37, 1.02, -0.2, 0x5c3a24); S.geo(new THREE.ConeGeometry(0.07, 0.42, 4).scale(0.4, 1, 1).translate(0.37, 2.25, -0.2), 0xa9aeb4);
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
