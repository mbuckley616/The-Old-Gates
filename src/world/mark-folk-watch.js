/* global THREE */
/* The Mark, piece 17: the watch (Session 4044). Markmen who have the turn of it, and no soldiers: the same wool and fur as everybody, an iron cap, a round shield with the paint knocked off it, and a spear.
   They have no uniform and no law. They stand where a stranger comes in (the harbour, the gate at the great stair's foot, the captains' own gate, the keep's court and its wall, the port's road, the
   two ends of the top street), look at whoever passes, nod, and are not walked through. No name and no line.
     STANDING: `WATCH`, a row each: a place's id, where, facing, by day, by night ('t': with a torch), and about how high the floor is. A body is made within `SEEN` metres; beyond it they are among the
   crowd's own small far figures (`Watch.afar`, called by mark-folk-crowd.js), so the whole watch costs no drawing of its own from far off.
     WALKING: rounds of world/patrol.js. `G.patrolOff` stills the fighting side of them for a check, as everywhere */
import './mark-ways.js';   /* the places one may ask the way to (Session 4102) */
import { G } from '../game/ctx.js';
import { heldItem, HUMAN_BONES, Builder } from '../actors/rig.js';
import { HumanAnim } from '../actors/anim.js';
import { yoked, massed, figureBones } from '../actors/figure-shape.js';
import { halfway } from '../actors/figure-lay.js';
import { lambert, RIM } from '../render/shared.js';
import { Zones } from './collide.js';
import { addRound, Patrol, PATROL } from './patrol.js';
import { LOOKS, WORE, dressed, inks, lookOf, newLook } from './ironhaven-folk-body.js';
import { bare } from '../actors/emptyhand.js'; import { lookName } from './mark-folk-body.js';
import { front, level, on, QUAY } from './mark-plan.js';
import { at as street } from './mark-street-draw.js';
import { angDelta, dampAngle, rng } from '../core/util.js';

const SEEN = 62, FAR = 280, _v = new THREE.Vector3();

/* ---------------- what they wear ---------------- an iron cap, riveted in four, with a bar down over the nose; the rest is `mark-folk-body.js`'s */
const dark = (c, f) => new THREE.Color(c).multiplyScalar(f).getHex();
function ironCap(B, hex, head) {
  const H = ['head', 1], was = B.xf; B.xf = head; const R = [[1.728, 0.107, 0.127, 0.8], [1.752, 0.112, 0.132, 1.15], [1.756, 0.106, 0.126, 0.9], [1.8, 0.1, 0.119, 1], [1.842, 0.076, 0.092, 1.1], [1.872, 0.036, 0.044, 1.25], [1.884, 0.006, 0.008, 1.3]];
  B.tube(R.map(([y, u, v, f]) => ({ p: [0, y, 0.01], ru: u, rv: v, w: H, c: dark(hex, f) })), { seg: 14 }); B.box([0, 1.7, -0.128], [0.011, 0.055, 0.008], dark(hex, 1.1), H);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; for (let k = 0; k < 4; k++) { const t = k / 3, r = 1 - t * t * 0.62; B.box([Math.sin(a) * 0.108 * r, 1.765 + 0.1 * t, 0.01 - Math.cos(a) * 0.128 * r], [0.012, 0.018, 0.012], dark(hex, 1.3), H); } }
  for (const s of [-1, 1]) B.ellipsoid([s * 0.102, 1.675, 0.02], [0.012, 0.06, 0.042], 0x3a2c20, H, { ws: 6, hs: 5 }); B.xf = was;
}
WORE.iron = (B, hex, { head }) => ironCap(B, hex, head);
/* a coat of rings to the hip, under the fur: a second skin of the trunk, grey, its foot in points */
const GUARDS = [['hand2', 0x5a3e2a, 0x3f4247], ['handw4', 0x6d665c, 0x4a4d52], ['hand1', 0x3d2a1e, 0x3f4247], ['hand5', 0x7a7266, 0x45484d], ['handw1', 0x4a3324, 0x4a4d52], ['hand4', 0x5a5348, 0x3a3d42]];
GUARDS.forEach(([of, fur, iron], i) => { const o = LOOKS[lookName(of)], { sash, cap, rim, ruff, scarf, hood, ...wear } = o.wear || {}; void cap; void rim; void ruff; void scarf; void hood; LOOKS['mark:guard' + i] = { ...o, bald: false, bare: false, rolled: false, wool: [0x2c2f30, 0x33302a, 0x2a2622, 0x26303a, 0x35291f, 0x2f332c][i], tunic: [0x2c2f30, 0x33302a, 0x2a2622, 0x26303a, 0x35291f, 0x2f332c][i], wear: { ...wear, ...(sash ? { sash } : {}), cap: 0x2a241e, iron, fur: fur, shawl: dark(fur, 0.6) } }; });

/* ---------------- what they hold ---------------- each lies along -z from the fist, as `heldItem` has it */
let MAT = null; const GEO = {}; const mat = () => MAT || (MAT = lambert({ vertexColors: true, side: THREE.DoubleSide }, { key: 'guardgear', fpars: '#define RIM_K 0.7', flight: RIM }));
function joined(parts) { const p = [], n = [], c = [], q = new THREE.Color(); for (const [g0, hex] of parts) { const g = g0.index ? g0.toNonIndexed() : g0; q.set(hex); p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) c.push(q.r, q.g, q.b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; }
const thing = (k, make, extra) => { const m = new THREE.Mesh(GEO[k] || (GEO[k] = make()), mat()); m.castShadow = true; m.userData = { kind: k, len: 1.2, ...extra }; return m; };
const rod = (a, b, z0, z1, n = 7) => new THREE.CylinderGeometry(a, b, Math.abs(z1 - z0), n).rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2);
const spear = () => thing('markspear', () => joined([[rod(0.016, 0.018, 1.02, -1.0), 0x6a5236], [rod(0.021, 0.008, 1.02, 1.14), 0x3a3d42], [rod(0.02, 0.026, -0.96, -1.1), 0x3a3d42], [new THREE.ConeGeometry(0.05, 0.38, 4).scale(0.26, 1, 1).rotateX(-Math.PI / 2).rotateZ(Math.PI / 2).translate(0, 0, -1.28), 0x9aa0a6], [new THREE.ConeGeometry(0.05, 0.1, 4).scale(0.26, 1, 1).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, 0, -1.06), 0x868c92], [rod(0.024, 0.024, -0.9, -0.96), 0x7a2f26]]), { staff: true });
/* a round shield of planks, its face in quarters of two colours; five of them, so that no two together are alike */
const PAINT = [[0x5e201a, 0x9c927a], [0x20303e, 0x8a7c50], [0x24221e, 0x7a2a20], [0x9a8f78, 0x2f4038], [0x6a4a2a, 0x24282c]];
const shield = (i) => thing('markshield' + i % 5, () => { const [a, b] = PAINT[i % 5], L = [], face = (h, r0, r1, t0, t1, hex, x) => L.push([new THREE.CylinderGeometry(r1, r0, h, 6, 1, false, t0, t1 - t0).rotateZ(-Math.PI / 2).translate(x, 0, 0), hex]); for (let k = 0; k < 4; k++) face(0.03, 0.39, 0.385, k * Math.PI / 2, (k + 1) * Math.PI / 2, k % 2 ? a : b, 0); L.push([new THREE.TorusGeometry(0.39, 0.017, 5, 22).rotateY(Math.PI / 2), 0x35383d], [new THREE.SphereGeometry(0.085, 10, 6).scale(0.8, 1, 1).translate(0.02, 0, 0), 0x6a6f75]); for (let k = 0; k < 8; k++) { const t = k / 8 * Math.PI * 2 + 0.2; L.push([new THREE.BoxGeometry(0.02, 0.022, 0.022).translate(0.016, Math.cos(t) * 0.36, Math.sin(t) * 0.36), 0x6a6f75]); } return joined(L); }, { len: 0 });
const items = (i, lit) => [spear(), lit ? heldItem('torch') : shield(i)];
/* three of them have a great axe on the shoulder and neither shield nor torch: the two at the door of the keep's hall, and one at the captains' by day (Session 4078) */
const GREAT = new Set(['door:0', 'door:1', 'hall:1']), greatAxe = () => [heldItem('steelgreataxe'), null];
const shouldered = (w) => (w.bear || (w.bear = (P) => {
  const t = G.t * 0.11 + w.ph, k = Math.sin(t); P.rw = 1; P.rh.set(0.27, 1.13 + 0.008 * k, -0.27); P.rd.set(0.12, 0.8, 0.52); P.lw = 0.85; P.lh.set(-0.27, 0.98, -0.12); bare(P, null, [1, -0.1, 0.25], 0.4); P.twist = 0.05 * Math.sin(t * 0.7); P.lean = -0.02; P.head = P.head || 0;
  const n = (G.t - w.nodT) / 0.9; if (n > 0 && n < 1) P.head -= 0.4 * Math.sin(n * Math.PI);
}));

/* ---------------- how they stand ---------------- the spear upright at the right side, its foot on the stone; at ease against it, and now and then the weight goes over */
const bearing = (w) => (w.bear || (w.bear = (P) => {
  const go = Math.min(1, Math.hypot(w.st.vx, w.st.vz) / 1.2), t = G.t * 0.11 + w.ph, ease = (1 - go) * (Math.sin(t) > 0.1 ? 1 : 0), k = w.easeK = (w.easeK || 0) + (ease - (w.easeK || 0)) * 0.03;
  P.rw = 1; P.rh.set(0.33 - 0.1 * k, 1.12 + 0.12 * go + 0.1 * k, -0.2 - 0.05 * go - 0.06 * k); P.rd.set(-0.05 * k, 1, 0.06 * k - 0.04 * go); P.lean = 0.05 * k; P.twist = 0.06 * Math.sin(t * 0.7) * (1 - go); P.head = (P.head || 0) - 0.02;
  if (!w.lit) { P.lw = 0.85; P.lh.set(-0.31, 0.98 + 0.03 * go, -0.1); } const n = (G.t - w.nodT) / 0.9; if (n > 0 && n < 1) P.head -= 0.4 * Math.sin(n * Math.PI);
}));

/* ---------------- where ---------------- */
const deck = (k) => level(k) + 0.12, turn = (a, b) => Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]));
const at = (id, x, z, y, x2, z2, day = 1, night = 't') => { const a = street(x, z); return [id, a[0], a[1], turn(a, street(x2, z2)), day, night, y]; };
const T = (id, k, s, u, s2, u2, day = 1, night = 't') => { const a = on(s, front(k) - 34 + u), b = on(s2, front(k) - 34 + u2); return [id, a[0], a[1], turn(a, b), day, night, deck(k)]; };
const D = deck(2);
export const WATCH = [
  /* the harbour: where a boat ties up, the head of the back stair, the deck's lip over the water */
  at('quay:0', -13, -139.6, QUAY.y, -13, -120), at('quay:1', 30.4, -139.4, QUAY.y, 30.4, -120, 1, 1), at('head:0', 27.4, -143.4, D, 27.4, -150), at('lip:0', 4, -90.4, D, 4, -70), at('lip:1', -28, -90.6, D, -28, -70, 1, 0),
  /* the gate at the foot of the great stair, and the one where the captains' own flight begins */
  at('foot:0', -8.2, -152.2, D, -8.2, -120), at('foot:1', 8.2, -152.2, D, 8.2, -120), at('high:0', -7.8, -290.4, deck(6), -8.4, -260), at('high:1', 7.8, -290.4, deck(6), 8.4, -260),
  /* the keep: the stair's head, the hall's door, the wall over the loch */
  at('court:0', -13.6, -343.4, 141.4, -10.8, -330), at('court:1', 13.6, -343.4, 141.4, 10.8, -330), at('door:0', -5.6, -353, 141.4, -5.6, -340), at('door:1', 5.6, -353, 141.4, 5.6, -340), at('wall:0', 44, -351.4, 146.8, 60, -345, 1, 1), at('wall:1', 44, -404, 146.8, 44, -420, 1, 't'),
  /* the top street's two ends */
  T('east:0', 6, 118.6, 14.2, 100, 14.2), T('east:1', 6, 118.6, 21.8, 100, 21.8, 1, 1), T('north:0', 6, 541.6, 14.4, 560, 14.4), T('north:1', 6, 540.4, 10.2, 560, 10.2, 1, 1),
  /* Port Blackhand: the road's gate, the captains' hall, the jetty's end by night */
  ['port:0', 492, 650, 1.1, 1, 't', 18], ['port:1', 488.4, 641.6, 1.1, 1, 1, 18], ['hall:0', 542.1, 673.9, 0 + Math.PI, 1, 't', 9], ['hall:1', 546.9, 673.9, 0 + Math.PI, 1, 0, 9], ['jetty:0', 540.6, 796, Math.PI, 0, 't', 3.4],
];
const isDay = (h) => h >= 6.6 && h < 19.4;

class Sentry {
  constructor([id, x, z, yaw, day, night, y], i, group) {
    Object.assign(this, { id: 'mark:watch:' + id, short: id, i, x, z, home: yaw, yaw, day: !!day, night: !!night, great: GREAT.has(id), torch: night === 't' && !GREAT.has(id), near0: y, y: null, group, on: null, away: false, near: false, lit: null, rig: null, nodT: -9 }); this.kind = 'mark:guard' + (i * 5 + 2) % GUARDS.length;
    this.q = lookOf(this.id, this.kind); this.look = this.q.L; this.scale = this.q.h; this.ink = inks(this.q, newLook(this.id, this.q)); this.ph = rng(this.id)() * 9; this.pos = new THREE.Vector3(x, y, z);
    this.st = { x, y: 0, z, yaw, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0, armed: true, block: false, action: null, gesture: null, look: null }; this.fire = { x: 0, y: 0, z: 0, r: 0.2, zone: 'mark', torch: true };
  }
  douse() { const F = G.fx && G.fx.fires, k = F ? F.indexOf(this.fire) : -1; if (k >= 0) F.splice(k, 1); }
  hide() { if (this.rig) this.rig.root.visible = false; this.near = false; this.afar = false; this.douse(); }
  show(onIt, sol, st) { this.away = !onIt; if (!onIt && st.sol && st.sol !== this.sol) { this.sol = st.sol; arm(st.sol, this); } if (onIt) this.sol = null; }
  update(dt, hour, p, leapt) {
    if (this.y === null) { this.y = Zones.mark.groundAt(this.x, this.z, this.near0 + 1); this.pos.y = this.y; }
    const dx = p.pos.x - this.x, dz = p.pos.z - this.z, d = Math.hypot(dx, dz), due = isDay(hour) ? this.day : this.night; if (this.on !== due && (this.on === null || leapt || d > 75)) this.on = due;
    if (!this.on || this.away || d > FAR || !Watch.on) { this.hide(); return; } const wait = !this.rig && !leapt && Watch.made > 0; if (!this.rig && d <= SEEN && !wait) Watch.made++;
    if (d > SEEN || wait) { this.hide(); this.afar = true; return; } this.afar = false;
    if (!this.rig) { this.rig = dressed(this.id, this.kind).rig; this.anim = new HumanAnim(this.rig, { scale: this.scale, r: rng('walk:' + this.id) }); this.rig.mesh.frustumCulled = true; this.group.add(this.rig.root); }
    const lit = this.torch && (hour >= PATROL.dusk || hour < PATROL.dawn); if (lit !== this.lit) { this.lit = lit; this.anim.hold(...(this.great ? greatAxe() : items(this.i, lit))); }
    const flat = Math.abs(p.pos.y - this.y) < 2.5 && !p.dead, close = d < 3.6 && flat; if (close && !this.near) this.nodT = G.t + 0.25; this.near = close;
    const off = angDelta(this.home, Math.atan2(-dx, -dz)), want = close ? this.home + Math.max(-0.7, Math.min(0.7, off)) : this.home; this.yaw = dt > 0 && !leapt ? dampAngle(this.yaw, want, 2.6, dt) : want;
    if (d < 0.75 && d > 1e-3 && flat && p.mode !== 'roll') { const k = (0.75 - d) / d; _v.set(p.pos.x + dx * k, p.pos.y, p.pos.z + dz * k); if (!Zones.mark.resolve(_v, 0.3, p.pos.y, 1.8)) { p.pos.x = _v.x; p.pos.z = _v.z; } }
    const s = this.st; s.x = this.x; s.y = this.y; s.z = this.z; s.yaw = this.yaw; s.gesture = this.great ? shouldered(this) : bearing(this); s.look = d < 9 && flat && Math.abs(off) < 2.2 ? p.headPos(_v) : null; this.rig.root.visible = true; this.anim.update(dt, s); if (this.rig.detail) this.rig.detail(d);
    const F = G.fx && G.fx.fires; if (F) { if (lit && this.anim.flame(_v)) { this.fire.x = _v.x; this.fire.y = _v.y; this.fire.z = _v.z; if (F.indexOf(this.fire) < 0) F.push(this.fire); } else this.douse(); }
  }
}

/* ---------------- those who walk, and one who has to fight ---------------- the same things hung bone by bone on a body somebody else made (world/patrol.js, actors/crown.js) */
const made = {}, UP = new THREE.Vector3(1, 1, 1);
/* the cap is iron, one stiff thing on the head. The fur is skinned, and goes with the arms (Session 4163: it was hung on the chest in one piece, and an arm that was raised came out through it). Its bones are
   the wearer's own, and two of its own for the shoulders, which go half way with the arm as the body's do (`capR`, `capL`, figure.js): a body that is undressed loses those, and the fur stays on */
function shoulder(arm, sx) {
  const b = new THREE.Bone(), d = new THREE.Vector3(); b.name = 'fur' + (sx > 0 ? 'R' : 'L');
  b.updateMatrix = function () { d.set(0, -1, 0).applyQuaternion(arm.quaternion); const h = halfway(d.x, d.y, d.z, sx); this.quaternion.setFromUnitVectors(DOWN, d.fromArray(h)); this.position.copy(arm.position); this.matrix.compose(this.position, this.quaternion, UP); this.matrixWorldNeedsUpdate = true; };
  arm.parent.add(b); return b;
}
const DOWN = new THREE.Vector3(0, -1, 0), SPHERE = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.6);
function cut(l, draw) { const B = new Builder(HUMAN_BONES); draw(B); yoked(B, l); if (l.mass) massed(B, l);   /* (as `worn` does; Session 4116) */ return B.geometry(); }
/* it follows by how far out it lies: the chest's at the neck, and the shoulder's at the point of it, its hem a little with the arm itself (all of it, and the hem turned over when an arm was raised). The coat under it goes the same way and is drawn in there (`cloak` on the look, `stowed` in figure-shape.js), and the fur stands a finger's breadth further off it. `N`: where its own two bones come in the list */
function hung(g, N) {
  const P = g.attributes.position, O = g.attributes.normal, X = g.attributes.skinIndex, W = g.attributes.skinWeight, sm = THREE.MathUtils.smoothstep, B = (n) => HUMAN_BONES.findIndex((b) => b[0] === n), C = B('chest'), R = B('armR'), L = B('armL');
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), a = sm(Math.abs(x), 0.06, 0.27), q = 0.4 * (1 - sm(P.getY(i), 1.34, 1.5)); X.setXYZW(i, C, x < 0 ? L : R, x < 0 ? N + 1 : N, 0); W.setXYZW(i, 1 - a, a * q, a * (1 - q), 0); P.setXYZ(i, x + 0.014 * O.getX(i), P.getY(i) + 0.014 * O.getY(i), P.getZ(i) + 0.014 * O.getZ(i)); }
  g.userData.own = true;
}
function deckOut(rig, l, key) {
  if (rig.decked) return; rig.decked = true; const bones = rig.mesh.skeleton.bones, H = HUMAN_BONES.findIndex((b) => b[0] === 'head');
  if (!made['head' + key]) { const hs = 1.1, g = made['head' + key] = cut(l, (B) => ironCap(B, l.iron, (x, y, z) => [x * hs, 1.548 + (y - 1.56) * hs, z * hs])); g.applyMatrix4(rig.mesh.skeleton.boneInverses[H]); for (const n of ['skinIndex', 'skinWeight']) g.deleteAttribute(n); }
  const cap = new THREE.Mesh(made['head' + key], mat()); cap.castShadow = true; bones[H].add(cap);
  /* where the bones stood when it was cut, which for a woman is not where the old body has them (`inX`, people.js) */
  const defs = figureBones((l.shoulders || 1) * (l.span || 1)), fur = made['fur' + key] || (made['fur' + key] = cut(l, (B) => WORE.fur(B, l.fur, { L: l }))), at = {}; defs.forEach((d, i) => { at[d[0]] = i; });
  const N = HUMAN_BONES.length; if (!fur.userData.own) hung(fur, N);
  const stood = (i) => new THREE.Matrix4().makeTranslation(-defs[i][2], -defs[i][3], -defs[i][4]), sk = new THREE.Skeleton([...HUMAN_BONES.map((d) => rig.bones[d[0]]), shoulder(rig.bones.armR, 1), shoulder(rig.bones.armL, -1)], [...HUMAN_BONES.map((d, i) => stood(i)), stood(at.capR), stood(at.capL)]);
  const m = new THREE.SkinnedMesh(fur, rig.mesh.material); m.bind(sk, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true; m.boundingSphere = SPHERE; m.name = 'fur'; rig.root.add(m);
  rig.mesh.material.addEventListener('dispose', () => sk.dispose());   /* (whoever lets the body go lets its stuff go: `dispose`, actor.js) */
}
const plain = (i, id) => { const g = GUARDS[i], q = lookOf('mark:round:' + id, 'mark:guard' + i), { mantle, hood, ...L } = q.L; void mantle; void hood; return { look: { ...L, iron: g[2], fur: dark(g[1], 0.62), cloak: true, kindOf: 'mark' + i }, scale: q.h }; };
function arm(sol, m) { if (!sol || !sol.rig) return; const l = plain(+m.kind.slice(10), m.id).look; deckOut(sol.rig, l, 'mark' + m.kind.slice(10)); sol.anim.hold(...(m.great ? greatAxe() : [heldItem('axe'), shield(m.i)])); }
const man = (i, id, torch) => { const { look, scale } = plain(i, id); return { look, scale, torch, armed: true, items: (lit) => items(i, lit), pose(w) { w.ph = w.ph || i * 1.7; w.nodT = w.nodT || -9; return bearing(w); }, after(w) { deckOut(w.rig, look, 'mark' + i); w.rig.mesh.frustumCulled = true; } }; };
/* a day of there and back, as many times as fit, a halt at each end */
function there(P, faceA, faceB) { let len = 0; for (let i = 1; i < P.length; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); const go = len / (PATROL.pace * 100), n = Math.max(1, Math.floor(24 / (2 * (go + 0.1)))), wait = (24 - 2 * n * go) / (2 * n), back = P.slice().reverse(), out = [{ go: [P[0]] }]; for (let i = 0; i < n; i++) out.push({ go: P }, { wait, yaw: faceB }, { go: back }, { wait: i === n - 1 ? Math.max(0, wait - 0.001) : wait, yaw: faceA }); return out; }
const round = (id, P, y, men, o) => { addRound('mark-' + id, { zone: 'mark', steps: there(P, turn(P[0], P[1]) + Math.PI, turn(P[P.length - 2], P[P.length - 1])), men, right: 0, seen: SEEN, says: [], title: 'On watch', level: typeof y === 'function' ? y : () => y, ...o }); return 'mark-' + id; };
const Tp = (k, s, u) => on(s, front(k) - 34 + u), WHARF = [[504, 756.4], [592, 756.4]];
export const ROUNDS = [
  round('deck', [street(-6, -107), street(41, -107)], D, [man(0, 'deck:a', true), man(4, 'deck:b')], { abreast: 1.3, right: 0.65 }),
  round('baths', [Tp(3, 262, 20), Tp(3, 134, 20)], deck(3), [man(2, 'baths', true)], { when: (h) => h > 17 || h < 7 }),
  round('dyers', [Tp(5, 262, 20.6), Tp(5, 122, 20.6)], deck(5), [man(5, 'dyers', true)], { when: (h) => h > 18 || h < 6.5 }),
  round('wall', [street(44, -402), street(44, -354)], 146.7, [man(3, 'wall', true)], { hold: true }),
  round('wharf', WHARF, 3.4, [man(1, 'wharf', true)], { when: (h) => h > 16 || h < 8 }),
];

export const Watch = {
  zone: 'mark', men: [], on: true, made: 0, hour: undefined,
  update(dt, hour, p) { if (!p || G.opening) return; const leapt = this.hour === undefined || Math.abs(hour - this.hour) > 0.25; this.hour = hour; this.made = 0; for (const m of this.men) m.update(dt, hour, p, leapt); },
  /* those too far off to have a body, put among the crowd's far figures */
  afar(F) {
    if (!this.on) return; for (const m of this.men) if (m.afar) F.put(m.x, m.y, m.z, m.home, m.ph, 0, m.ink, false);
    const p = G.player.pos; for (const id of ROUNDS) for (const w of Patrol.pairs[id] || []) { const d = Math.hypot(p.x - w.x, p.z - w.z); if (w.out && w.seen && !w.away && d >= SEEN && d < FAR && this.men.length) F.put(w.x, w.y, w.z, w.yaw, (w.sp || 0) > 0.2 ? G.t * 5 : 0, (w.sp || 0) > 0.2 ? 0.7 : 0, this.men[0].ink, false); }
  },
  talkers() { return []; },
};
export function raiseWatch(g) {
  Watch.men = WATCH.map((r, i) => new Sentry(r, i, g));
  const by = {}; for (const m of Watch.men) { const k = m.short.split(':')[0]; (by[k] = by[k] || []).push(m); }
  /* the city is one street over another: a post answers what is on its own, never what is over or under it */
  const def = {}, level_ = (m) => (def[m.short.split(':')[0]].alarm || []).some((f) => Math.abs(f.pos.y - m.y) < 5);
  for (const k in by) { const men = by[k], n = men.length, list = men.map((m) => { const st = { id: m.short, look: plain(+m.kind.slice(10), m.id).look, scale: m.scale, weapon: m.great ? 'greataxe' : 'axe', shield: !m.great, hp: PATROL.hp, power: PATROL.power, where: () => (G.patrolOff || !m.on || m.y === null ? null : { x: m.x, z: m.z, yaw: m.home, y: m.y, hold: k === 'wall' || !level_(m) }), show: (onIt, sol) => m.show(onIt, sol, st) }; return st; }); def[k] = { sight: 28, id: 'mark-' + k, zone: 'mark', x: men.reduce((s, m) => s + m.x, 0) / n, z: men.reduce((s, m) => s + m.z, 0) / n, rooms: null, stations: () => list }; if (G.crownPost) G.crownPost(def[k]); }
  if (!Patrol.posts.includes(Watch)) Patrol.posts.push(Watch); G.markwatch = Watch;
}
