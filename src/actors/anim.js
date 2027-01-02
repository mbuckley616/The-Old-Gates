/* global THREE */
// How a person moves, with no stored clips: feet that plant where the body is going and legs solved to reach them,
// a spine that leans and counter-turns, arms that swing or are solved to a hand target, and moves given as a few keys
// of where the hand is and where the blade points.
import { skatePose } from './skating.js';
import { clamp, lerp, damp, smooth, angDelta, TAU, sat } from '../core/util.js';
import { runs } from './stride.js';
import { World } from '../world/collide.js';
import { G } from '../game/ctx.js';
import { Ragdoll } from './ragdoll.js';
import { boundPose, unbound, bracedPose } from './bound.js';   /* one bound in a web is rigid, not limp (Session 3463), on a line of its own */
import { Air } from './glide-pose.js';   /* how loose a glider's body is (Session 3677) */
import { Hang } from './hang.js';   /* what hangs at the hip and on the back (Session 3686) */
import { carrierFor, strapFor, tie, fill, CASE } from './scabbard.js';   /* and what a weapon is carried in (Session 3688) */
import { climbBody } from './climb.js';   /* hand over hand, and over an edge (Session 3905) */
import { faced, turnOf, swungAbout, newRoll, rolled, gripped } from './facefirst.js';   /* and a weapon's face before the rest of it (Session 4019) */
import { forging } from './hammering.js';   /* a hammer brought down square (Session 3973) */
import { HAND, bare, ownOf, layBare, cutOf, outOf, before, joinAt, lapOf, easyCurl } from './emptyhand.js';   /* a hand with nothing in it, and what is worn beside it (Session 4204) */
import { swimBody, Flow } from './underwater-pose.js';   /* (Sessions 3614 and 3648) */

const V3 = THREE.Vector3, QT = THREE.Quaternion;
const _d = new V3(), _e = new V3(), _u = new V3(), _l = new V3(), _x = new V3(), _y = new V3(), _z = new V3(), _mid = new V3();
const _kp = new V3(), _p = new V3(), _s = new V3(), _t = new V3(), _hip = new V3(), _pole = new V3(), _face = new V3(), _fd = new V3(), _bd = new V3();
const _qh = new QT(), _qc = new QT(), _qa = new QT(), _qb = new QT(), _qf = new QT(), _q = new QT(), _qr = new QT(), _qi = new QT(), _ID = new QT();
const _m = new THREE.Matrix4(), _E = new THREE.Euler();
const _cp = new V3(), _hp = new V3(), _hw = new V3(), _ha = new V3(), _hm = new V3(), _cq = new QT(), _hq = new QT();
/* where the shoulders stand, the pair's middle in the body's own space, when it stands at ease: a crouch carries the hands
   down and forward by as far as the shoulders have gone from here (Session 3268) */
const SHOULDER_Y = 1.417, SHOULDER_Z = -0.006;
const MOST = 1.45;   /* how far a hand is turned about a haft from where its forearm lays it, for the face of what it holds to go first (radians) */
const ARM = 0.28, FORE = 0.26, THIGH = 0.43, SHIN = 0.425, ANKLE = 0.085, HIPY = 0.98;

// a turn whose -Y lies along dir and whose -Z leans toward face
function aim(out, dir, face) {
  _y.copy(dir).negate();
  _z.copy(face).negate().addScaledVector(_y, face.dot(_y));
  if (_z.lengthSq() < 1e-8) _z.set(_y.y, _y.z, _y.x).cross(_y);
  _z.normalize(); _x.crossVectors(_y, _z);
  return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}
/* Seated at a wayshrine or a fire (Michael, 24 Dec 2026: "seated with both legs bent, leaning forward a bit, with the
   crook of each arm resting on each corresponding knee"). In the body's own metres, forward −z: the seat on the ground,
   both feet flat before it with the knees up, the back a little forward of upright and rounded, each forearm across its
   own knee with the hand hanging loose inside it, the face a little down. `pole` is where the elbows are carried.
   First guesses, by eye */
export const SIT = { pitch: -0.04, hips: 0.135, lean: 0.28, curl: 0.05, foot: [0.2, 0.02, -0.5], stagger: 0.03, hand: [0.1, 0.3, -0.44], dir: [-0.4, -0.7, -0.6], head: 0, pole: [0.6, 0.35, -0.5], knee: [0.18, 1, -0.2], blade: [-0.85, -0.14, 0.5] };
/* a hand at rest on a thigh: how far along it the wrist is, how far off its bone, where the elbow is carried, and how much the wrist may bend (the cosine) */
export const LAP = { at: 0.56, off: 0.112, pole: [0.42, -0.5, 0.75], wrist: 0.7, lie: 0.022 };
const _leg = () => ({ hx: 0, hy: 0, hz: 0, kx: 0, ky: 0, kz: 0, set(a, b, c, d, e, f) { this.hx = a; this.hy = b; this.hz = c; this.kx = d; this.ky = e; this.kz = f; } }), _legR = _leg(), _legL = _leg(), _pa = new THREE.Vector3(), _pn = new THREE.Vector3(), _pi = new THREE.Vector3();
// two bones of length a and b from root to target, bending toward pole; leaves the joint in _mid
export function ik2(root, target, a, b, pole, face, qA, qB) {
  _d.subVectors(target, root); let d = _d.length();
  if (d < 1e-5) { _d.set(0, -1, 0); d = 1e-5; } else _d.multiplyScalar(1 / d);
  d = clamp(d, Math.abs(a - b) + 0.02 * a, (a + b) * 0.998);
  const cosA = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  _e.copy(pole).addScaledVector(_d, -pole.dot(_d)); if (_e.lengthSq() < 1e-8) _e.set(_d.y, _d.z, _d.x).cross(_d); _e.normalize();
  _u.copy(_d).multiplyScalar(cosA).addScaledVector(_e, sinA);
  _mid.copy(root).addScaledVector(_u, a);
  _l.copy(root).addScaledVector(_d, d).sub(_mid).normalize();
  aim(qA, _u, face); aim(qB, _l, face);
}
const lerpAng = (a, b, t) => a + angDelta(a, b) * t;

// a move's keys: [t, hx,hy,hz, dx,dy,dz, twist, lean, crouch]; the hand rides a smooth curve through them
export function sampleMove(keys, t, hand, dir, o) {
  const n = keys.length; let i = 0;
  while (i < n - 1 && keys[i + 1][0] <= t) i++;
  const a = keys[i], b = keys[Math.min(i + 1, n - 1)];
  if (t <= a[0] || a === b) { hand.set(a[1], a[2], a[3]); dir.set(a[4], a[5], a[6]); o.twist = a[7] || 0; o.lean = a[8] || 0; o.crouch = a[9] || 0; return; }
  let u = (t - a[0]) / (b[0] - a[0]); const z = keys[Math.max(i - 1, 0)], c = keys[Math.min(i + 2, n - 1)];
  const u2 = u * u, u3 = u2 * u;
  for (let k = 0; k < 3; k++) {
    const p0 = z[1 + k], p1 = a[1 + k], p2 = b[1 + k], p3 = c[1 + k];
    const v = 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (3 * p1 - p0 - 3 * p2 + p3) * u3);
    if (k === 0) hand.x = v; else if (k === 1) hand.y = v; else hand.z = v;
  }
  dir.set(lerp(a[4], b[4], u), lerp(a[5], b[5], u), lerp(a[6], b[6], u)).normalize();
  u = u * u * (3 - 2 * u);
  o.twist = lerp(a[7] || 0, b[7] || 0, u); o.lean = lerp(a[8] || 0, b[8] || 0, u); o.crouch = lerp(a[9] || 0, b[9] || 0, u);
}

const NUM = ['rw', 'lw', 'twist', 'lean', 'bend', 'crouch', 'curl', 'aR', 'aL', 'eR', 'eL', 'ab', 'spread', 'head', 'foldR', 'foldL', 'tuck', 'fk', 'er', 'el', 'cr', 'cl', 'kr', 'kl'];
/* A weapon comes out and goes back in the sight of whoever is watching (his note of 9 Dec: "less like the sword is
   teleporting to the hand"). DRAW and SHEATH are how long that takes when nothing hurries it: the hand goes to the hilt
   where the weapon rides (until REACH of the way), the weapon passes into the fist (over GRIP), and the rest is the
   pull and the bringing round. QUICK is how long it takes when a guard, a knock or a leap cannot wait; a blow takes
   it out inside its own wind-up. None of it is a rule of play: the weapon is drawn, for every rule, the moment it is
   asked for, as it was. First guesses, all */
const DRAW = 0.5, SHEATH = 0.7, QUICK = 0.12, REACH = 0.42, GRIP = [0.3, 0.44], TURN = [0.44, 0.9], SLUNG = [0.3, 0.84], THREAD = [0.76, 0.85], ROLL = [0.34, 0.54, 0.7, 0.9], LEAVE = [0.56, 0.72];
/* How a two-hander lies on the back, on the chest's own axes (x to the right hand, y up, z out behind): the blade down
   and across from the right shoulder, and the flat of it to the back, so the cross lies along the shoulders. (His note
   of 10 Dec: "The blade is not flat against the back, its at an angle". The lie had been made from the blade's line
   alone, which left the flat wherever the shortest turn put it: a third of the way round, the cross standing out
   behind.) GREAT_BACK is where the grip rides and the way the point goes; a cloak is held under it (actors/cape.js) */
export const GREAT_BACK = { at: [0.2, 0.26, 0.16], dir: [-0.5, -0.86, 0.045] };
/* and its hanger alone, with the weapon out: OFF farther from the back, on a cloak that has let itself out by as much (`cut`: how far the body gives way under it; actors/cape.js) (Session 3688) */
const OFF = 0.035;
export const STRAP_BACK = { at: [GREAT_BACK.at[0], GREAT_BACK.at[1], GREAT_BACK.at[2] + OFF], dir: GREAT_BACK.dir, cut: 0.05 };
const GREAT_LIE = (() => {
  const z = new V3(...GREAT_BACK.dir).normalize().negate(), out = new V3(0, 0, 1), x = out.addScaledVector(z, -out.dot(z)).normalize();
  return new QT().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, new V3().crossVectors(z, x), z));
})();
// turns one unit direction toward another by `t` of the angle between them
const veer = (out, a, b, t) => { _q.setFromUnitVectors(a, b); _qi.identity().slerp(_q, t); return out.copy(a).applyQuaternion(_qi); };
// turns a point about the line across the body at height `h`, upward by `a`
const tilt = (v, a, h) => { const y = v.y - h, z = v.z, c = Math.cos(a), sn = Math.sin(a); v.y = h + y * c - z * sn; v.z = y * sn + z * c; };
const _ld = new V3(), _lc = new V3();
const FOLDS = { qc: new QT(), qi: new QT(), qa: [new QT(), new QT()], qb: [new QT(), new QT()] }; for (const n of ['sr', 'sl', 'er', 'el', 'wr', 'wl', 'fr', 'fl', 'pr', 'pl', 'mid', 'ax', 'n', 'up']) FOLDS[n] = new V3();
const mkPose = () => ({ rh: new V3(0.3, 1, -0.2), rd: new V3(0, 0, -1), lh: new V3(-0.3, 1, -0.2), rw: 0, lw: 0, twist: 0, lean: 0, bend: 0, crouch: 0, curl: 0, aR: 0, aL: 0, eR: 0.2, eL: 0.2, ab: 0.06, spread: 0, head: 0, foldR: 0, foldL: 0, tuck: 0, face: new V3(0, -1, 0), fk: 0, /* `er`, `el`: that hand is empty, and its palm looks along `pr`, `pl`, `cr`, `cl` shut; `kr`, `kl`: laid on its thigh; `join`: one hand in the other (emptyhand.js) */ er: 0, el: 0, pr: new V3(-1, 0, 0), pl: new V3(1, 0, 0), cr: 0.36, cl: 0.36, kr: 0, kl: 0, join: 0 });
/* Arms folded (Session 3983; it was one line copied into six files, in which neither forearm lay along the chest, one fist stood thumb up at the elbow and the other hand pointed straight out).
   No pose says where a hand is: each is laid by measure on the other arm as that arm lies this frame (`_fold`, below), so it is right on any build, seated or leaning. `foldR` and `foldL` are how far
   each arm is in it. The right hand is on the outside of the left arm, just over the elbow; with `tuck` the left hand is in between the right arm and the ribs */
export function folded(P) { P.foldR = P.foldL = P.tuck = 1; P.curl = (P.curl || 0) + 0.05; P.lean = (P.lean || 0) + 0.02; }
/* one who holds himself: each hand shut on the other sleeve; `one`: the left alone, the right being busy */
export function clutched(P, one = false) { P.foldL = 1; P.tuck = 0; if (one) return; P.foldR = 1; }
const FUR = 0.172;   /* what stands so far out before the breast is a cape or a fur (metres) */
/* how thick an arm is over the elbow, a forearm, and how far the front of the chest stands before the shoulders: read off the body as it is dressed, sleeve, mail and all, once for each shape;
   by the look where there is no such body (or not yet) */
const GIRTH = new WeakMap(); export const girthOf = (rig) => {
  const m = rig.person && rig.person.near, s = rig.spec, g = m && m.isSkinnedMesh && m.geometry; if (!g) { const k = s ? (s.bulk || 1) * (s.woman ? 0.94 : 1) : 1; return { arm: 0.054 * k, fore: 0.046 * k, chest: 0.12 * k }; }
  let o = GIRTH.get(g); if (o) return o; const B = m.skeleton.bones, at = B.findIndex((b) => b.name === 'armL'), fo = B.findIndex((b) => b.name === 'foreL'), tr = B.map((b) => b.name === 'chest' || b.name === 'spine'), P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, v = new V3();
  const A = new THREE.Matrix4().multiplyMatrices(m.skeleton.boneInverses[at], m.bindMatrix), F = new THREE.Matrix4().multiplyMatrices(m.skeleton.boneInverses[fo], m.bindMatrix), a = [], f = [], c = [];
  for (let i = 0; i < P.count; i++) { let b = 0; for (let q = 1; q < 4; q++) if (W.getComponent(i, q) > W.getComponent(i, b)) b = q; b = I.getComponent(i, b); v.fromBufferAttribute(P, i);
    if (b === at) { v.applyMatrix4(A); if (v.y < -ARM * 0.5 && v.y > -ARM * 0.86) a.push(Math.hypot(v.x, v.z)); } else if (b === fo) { v.applyMatrix4(F); if (v.y < -FORE * 0.15 && v.y > -FORE * 0.7) f.push(Math.hypot(v.x, v.z)); } else if (tr[b]) { v.applyMatrix4(A); if (v.y < -0.1 && v.y > -0.3) c.push(-v.z); } }
  const top = (l, d, k = 0.85) => (l.length > 5 ? l.sort((x, y) => x - y)[Math.floor(l.length * k)] : d); GIRTH.set(g, o = { arm: clamp(top(a, 0.054), 0.035, s && s.mass ? 0.12 : 0.1), fore: clamp(top(f, 0.046), 0.03, 0.075), chest: clamp(top(c, 0.12, 0.97), 0.09, s && s.mass ? 0.25 : 0.19) }); return o;
};
/* which way an empty palm looks (emptyhand.js): up and to whoever is spoken to, at the other, and to a fire */
const OPEN = [-0.72, 0.5, -0.4], IN = [-1, 0, 0], OUT = [1, 0, 0], FIRE = [0, -0.3, -1];
const mkFoot = (side) => ({ side, pos: new V3(), from: new V3(), sw: -1, st: 0, yaw: 0, fromYaw: 0, pitch: 0, lift: 0, ak: 0, an: new V3(), rn: false, fromPitch: 0 });

export class HumanAnim {
  constructor(rig, o = {}) {
    this.rig = rig;  this.b = rig.bones; this.root = rig.root; this.scale = o.scale || 1;
    rig.root.scale.setScalar(this.scale);
    /* where its breath and its stride begin. The hands follow the breath and a blow follows the hands, so whoever can
       fight is given a stream of its own (o.r) and the same fight goes the same way twice */
    const r = o.r || Math.random;
    this.phase = r(); this.t = r() * 20; this.feet = [mkFoot(1), mkFoot(-1)];
    this.cur = mkPose(); this.tgt = mkPose(); this.pitch = 0; this.hipsY = HIPY; this.fw = 0; this.f0 = new V3(); this.f1 = new V3(); this.fspace = 0;
    this.flx = 0; this.flz = 0; this.flvx = 0; this.flvz = 0; this.hy = 0; this.hp = 0; this.yawRate = 0; this.lastYaw = null; this.acc = 0; this.lastV = 0;
    this.item = null; this.shield = null; this.torch = null; this.inHand = true; this.started = false; this.wasX = this.wasZ = 0; this.onStep = null;
    /* draw: how far out the weapon is, 0 where it rides and 1 in the hand. grip and turn: how far its place and its lie
       have passed from where it rides to the fist. hilt, hdir, hout, goff: where its grip is as it rides, the way it
       lies, which way it is drawn, and where the fist's middle is from the wrist, all in the body's own space */
    this.draw = 0; this.grip = 0; this.turn = 0; this.fresh = true; this.hilt = new V3(-0.18, 1.03, 0.03); this.hdir = new V3(0, -1, 0); this.hout = new V3(); this.goff = new V3(); this.rel = new QT(); this.relOn = false;
    this.out = { twist: 0, lean: 0, crouch: 0 };
    /* sk: how far into a sneak's crouch the hands have gone, 0 to 1; shd, how far the shoulders stand from where they stand
       at ease, which is how far the hands are carried with them */
    this.sk = 0; this.shd = new V3();
    /* cm: where the chest stands and how it is turned, in the body's own space, as the last frame left it: a hand that is
       asked for beside the chest (the off hand in a blow) is carried with it into a lunge, a crouch or a turn of the
       shoulders. loff: seconds for which the off hand is still eased slowly, as a free arm follows a blow and does not
       snap to it. shk: how far a shield has come up on guard, 0 to 1 */
    this.cm = null; this.loff = 0; this.shk = 0;
    /* float: a body that hangs that many metres over the ground it stands on and does not walk it (the gate's Wraith,
       backlog 1.11): the whole of it is raised, it rises and falls a little with its breath, and its hips are not held
       to what its legs could reach (it has none drawn) */
    this.float = o.float || 0;
    this.own = ownOf(this.phase); this.wide = [0, 0]; this.up = [[0, 0], [0, 0]]; this.jn = 0; this.joins = 0;   /* (its own hands, and how far what it wears holds them off: emptyhand.js) */
  }
  // what the right hand holds, and what the left: a shield on the forearm, or a torch in the fist
  hold(item, off) {
    if (this.item) this.item.parent?.remove(this.item);
    if (this.shield) this.shield.parent?.remove(this.shield);
    if (this.torch) this.torch.parent?.remove(this.torch);
    const lit = !!(off && off.userData.kind === 'torch'), shield = lit ? null : off || null;
    if (this.case) this.case.parent?.remove(this.case); if (this.strap) { this.strap.parent?.remove(this.strap); this.strap.geometry.dispose(); this.strap = null; }
    this.item = item || null; this.case = item && !this.rig.spec?.skull && !this.rig.dead ? carrierFor(item) : null; this.thr = 0; if (this.hangC) this.hangC.on = false; this.shield = shield; this.torch = lit ? off : null; this.inHand = null; this.fresh = true;
    if (item) this._place(true);
    if (this.case) { if (this.case.userData.carrier === 'quiver') this._quiver().add(this.case); else this._stow(item).add(this.case); this.case.position.copy(_cp); this.case.quaternion.copy(_cq); }
    if (shield) { this.b.foreL.add(shield); shield.position.set(-0.075, -0.13, 0); shield.rotation.set(0, 0, 0); }
    if (lit) { this.b.handL.add(off); off.position.set(0, -0.075, -0.005); }
  }
  // where a carried torch burns
  flame(out) { if (!this.torch) return false; this.torch.updateWorldMatrix(true, false); out.set(0, 0, -0.5).applyMatrix4(this.torch.matrixWorld); return true; }
  // where a weapon rides when it is not in the hand: the bone, with its place and its lie on that bone left in _cp, _cq
  _stow(it) {
    const u = it.userData;
    /* a bow is slung across the back */
    if (u.bow) { _cp.set(0.03, 0.1, 0.135); _cq.setFromEuler(_E.set(0, 0, 0.6, 'XYZ')); return this.b.chest; }
    /* a two-hander goes across the back too, its hilt over the right shoulder and its flat against the back */
    if (u.great) { _cp.set(...GREAT_BACK.at); _cq.copy(GREAT_LIE); return this.b.chest; }
    /* a staff is too long for the hip: it goes across the back, its head over the right shoulder */
    if (u.staff) { _cp.set(0, -0.12, 0.16); _cq.setFromUnitVectors(_x.set(0, 0, -1), _y.set(0.55, 0.82, 0.1).normalize()); return this.b.chest; }
    /* at the hip, hanging down and back; crouched, the thigh pushes the hilt down and the point swings back off the ground */
    const k = this.sk;
    /* (seated on the ground the scabbard lies back along it beside the hip, where hanging it would stand in the earth) */
    const g = this.spole || 0; _y.set(-0.12, -0.9 + 0.5 * k, 0.42 + 0.48 * k).normalize(); if (g > 0.001) _y.lerp(_z.set(SIT.blade[0], SIT.blade[1], SIT.blade[2]).normalize(), g).normalize();
    _cp.set(-0.18, 0.05, 0.03); _cq.setFromUnitVectors(_x.set(0, 0, -1), _y); return this.b.hips;
  }
  /* and a quiver, whatever its bow does: at the right hip, hanging down and back as a blade does at the left */
  _quiver() {
    const k = this.sk, g = this.spole || 0; _y.set(0.14, -0.9 + 0.5 * k, 0.4 + 0.5 * k).normalize(); if (g > 0.001) _y.lerp(_z.set(-SIT.blade[0], SIT.blade[1], SIT.blade[2]).normalize(), g).normalize();
    _cp.set(0.185, 0.03, 0.06); _cq.setFromUnitVectors(_x.set(0, 0, -1), _y); return this.b.hips;
  }
  /* what the weapon is carried in: it hangs, and sways, whether the weapon is in it or not. A weapon that rides in it is
     laid where it is; while a blade is drawn from a scabbard, the scabbard is tipped to it (_carry, below) */
  _case(dt, s) {
    const C = this.case, u = C.userData, q = u.carrier === 'quiver', bone = q ? this._quiver() : this._stow(this.item), e = G.camera && G.camera.position;
    C.visible = !this.bound && !(e && (e.x - s.x) ** 2 + (e.z - s.z) ** 2 > CASE.far ** 2); if (q && this.arrows !== undefined) fill(C, this.arrows - (this.item.userData.nocked && this.item.userData.nocked.visible ? 1 : 0));   /* (its owner says how many; one on the string is not in the quiver) */
    if (C.parent !== bone) return false;
    if (u.great) {
      /* its strap, laid on the body the first time it is carried, by when the cloak is on; and the case turned on it as the blade is pulled */
      if (!this.strap && u.sling) { const yoke = (this.rig.mesh.parent || this.root).children.find((c) => c.name === 'cloak-yoke'); this.cloaked = !!yoke; this.strap = strapFor(this.rig, yoke, C, GREAT_BACK.at, GREAT_BACK.dir); if (this.strap) this.b.chest.add(this.strap); else u.sling = null; }
      /* it lies on a cloak's shoulders, not under them */
      if (this.strap) this.strap.visible = C.visible && !(s.rest && s.rest.kind === 'lie' && s.rest.k > 0.5) /* abed the weapon is out of sight in the bed, and its strap with it */;
      const r = u.slit && this.inHand ? smooth(ROLL[0], ROLL[1], this.draw) * (1 - smooth(ROLL[2], ROLL[3], this.draw)) : 0;
      _cp.z += OFF * (this.cloaked ? 1 : this.inHand ? Math.max(u.slit ? 0 : this.turn, r) : 0); if (r > 0) _cq.multiply(_qa.setFromAxisAngle(_x.set(0, 0, 1), -1.45 * r));
    }
    C.position.copy(_cp); C.quaternion.copy(_cq);
    const free = q ? 1 : this.inHand ? smooth(TURN[0], 1, this.turn) : 1 - smooth(0, GRIP[0], this.draw);
    (this.hangC || (this.hangC = new Hang())).step(this, dt, s, C, bone, _cp, _cq, free * (1 - (this.spole || 0))); if (u.great && s.rest && s.rest.kind !== 'lie') this._lift(C, bone, s.y + 0.04);
    if (this.strap) tie(this.strap, C); return !q;
  }
  /* a bow is carried in the left hand, where _bow turns it to what the hand is doing; all else in the right */
  _place(hand) {
    if (!this.item || this.inHand === hand) return; this.inHand = hand; const it = this.item;
    if (hand) { (it.userData.bow ? this.b.handL : this.b.handR).add(it); it.position.set(0, -0.075, -0.005); it.quaternion.identity(); this.bowQ = null; }
    else { this._stow(it).add(it); it.position.copy(_cp); it.quaternion.copy(_cq); }
  }
  // how far out the weapon is this frame. want: it is asked for. full: nothing hurries it. A: the move under way, if any.
  // slow: how much longer than a sword it takes (a two-hander has farther to come, and a bow is lifted over the shoulder)
  _draw(dt, want, full, A, bow, slow) {
    const it = this.item; if (!it) { this.draw = this.grip = this.turn = 0; return; }
    if (this.fresh) { this.fresh = false; this.draw = this.grip = this.turn = want ? 1 : 0; }
    this.draw = clamp(this.draw + (want ? dt : -dt) / (full ? (want ? DRAW : SHEATH) * slow : QUICK), 0, 1);
    /* its place passes to the fist as the hand closes on it. What is left of its lie, the roll it had where it rode, is
       let go over the pull, so a blade is not spun where it hangs; a bow, which no hand turns, is turned over most of
       the way. Hurried, both go straight over. Neither is ever moved faster than the quick way moves it, whatever is
       asked in the middle of what */
    const lim = dt / QUICK, T = bow ? SLUNG : TURN, g = full ? smooth(GRIP[0], GRIP[1], this.draw) : want ? 1 : 0, t = full ? smooth(T[0], T[1], this.draw) : want ? 1 : 0;
    this.grip += clamp(g - this.grip, -lim, lim); this.turn += clamp(t - this.turn, -lim, lim);
    /* a blow does not wait: the weapon is in the fist before the blow can land, well inside its wind-up */
    if (A) { const d = A.def || A, at = d.hit ? d.hit[0] : d.loose ?? d.fire ?? 0.16, k = sat(A.t / Math.min(0.14, at * 0.85)); if (k > this.grip) this.grip = k; if (k > this.turn) this.turn = k; if (k >= 1) this.draw = 1; }
    /* how far a blade is threaded through the mouth of its scabbard: wholly while nothing hurries it, and not at all by the time a blow can land */
    this.thr = clamp((this.thr || 0) + clamp((full && !A ? 1 : 0) - (this.thr || 0), -lim, lim), 0, A ? sat(1 - 1.25 * this.turn) : 1);
    this._place(this.grip > 0);
    if (this.inHand) { it.position.set(0, -0.075, -0.005); if (!bow) it.quaternion.identity(); if (it.userData.across) it.quaternion.setFromAxisAngle(_y.set(0, 0, 1), Math.PI / 2); /* (a head that was made across the hand is held with its face before the knuckles; Session 4019) */ }
  }
  /* after the arms are solved: where the weapon rides is found afresh for the hand to reach next frame, and while it is
     passing between there and the fist it is set between the two, so nothing of it jumps */
  _carry(bow, dt, s) {
    const it = this.item, root = this.root, hb = bow ? this.b.handL : this.b.handR, u = it.userData, sc = this.scale;
    const bone = this._stow(it);
    /* where it rides can move with the body (a crouch swings a hip blade back): kept up to date while it rides there */
    const cased = this.case && this._case(dt, s); if (this.case) this._stow(it);
    if (!this.inHand && cased) { it.position.copy(this.case.position); it.quaternion.copy(this.case.quaternion); if (this.hang) this.hang.on = false; }
    else if (!this.inHand) { it.position.copy(_cp); it.quaternion.copy(_cq); (this.hang || (this.hang = new Hang())).step(this, dt, s, it, bone, _cp, _cq, (1 - smooth(0, GRIP[0], this.draw)) * (1 - (this.spole || 0))); }
    else if (this.hang) this.hang.on = false;
    bone.matrixWorld.decompose(_p, _q, _s); _cq.premultiply(_q); _cp.applyMatrix4(bone.matrixWorld);
    /* where the hand takes hold of it: by its grip, but a slung bow by its stave where that stands over the left
       shoulder, and the grip comes to the hand as the bow is lifted */
    this.hilt.copy(_cp); if (u.bow) this.hilt.add(_x.set(0, 0.45 * sc, 0).applyQuaternion(_cq)); root.worldToLocal(this.hilt);
    _bd.set(0, 0, -1).applyQuaternion(_cq); this.hdir.copy(_bd).applyQuaternion(_qi.copy(_qr).invert());
    /* which way it is drawn: a blade along its own length, out of what holds it; a staff out round the side; a bow up
       and over the shoulder, which keeps the arm clear of the one line its elbow cannot be solved along */
    if (u.bow) this.hout.set(-0.16, 0.08, -0.45); else if (u.staff) this.hout.set(0.34, 0.04, 0.02);
    else if (u.great) this.hout.copy(this.hdir).multiplyScalar(-0.4).add(_x.set(0.04, 0, -0.06));
    else if (this.case && this.case.userData.mouth) this.hout.copy(this.hdir).multiplyScalar(-Math.min(0.9, u.len * 0.95)).add(_x.set(0.09, 0.02, -0.08));   /* (out of a scabbard, as far as its length asks; Session 3688) */
    else this.hout.copy(this.hdir).multiplyScalar(-0.3).add(_x.set(0.08, 0.02, -0.14));
    _hw.setFromMatrixPosition(hb.matrixWorld); _hp.set(0, -0.075, -0.005).applyMatrix4(hb.matrixWorld);
    this.goff.copy(_hp); root.worldToLocal(this.goff); root.worldToLocal(_hw); this.goff.sub(_hw);
    if (!this.inHand || (this.grip >= 1 && this.turn >= 1)) { this.relOn = false; return; }
    hb.matrixWorld.decompose(_p, _qi, _s); _hq.copy(_qi).multiply(it.quaternion);
    if (!bow && this.turn < 1) {
      /* how it would lie in a fist closed on it where it rides: the arm is solved to there, and the hand laid along the
         blade as the hand is. What is left over is a roll about the blade, and that is what the pull lets go */
      _hip.setFromMatrixPosition(this.b.armR.matrixWorld); _t.copy(this.hilt).sub(this.goff).applyMatrix4(root.matrixWorld);
      _pole.set(0.45, -0.62, 0.62).applyQuaternion(_qr); _face.copy(_pole).negate();
      ik2(_hip, _t, ARM * sc, FORE * sc, _pole, _face, _qa, _qb);
      _y.copy(_l).addScaledVector(_bd, -_l.dot(_bd)); if (_y.lengthSq() < 0.03) _y.set(0, -1, 0).addScaledVector(_bd, _bd.y);
      _y.normalize().negate(); _z.copy(_bd).negate(); _x.crossVectors(_y, _z);
      _qf.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)).invert().multiply(_cq).slerp(_ID, this.turn);
      _hq.multiply(_qf);
    }
    /* from where it rides to the fist: the short way round when it sets out, and after that the same way round as the
       frame before even where the other has become the shorter, since a weapon that turned back on itself between
       two frames would be seen to jump */
    const k = bow ? this.turn : this.grip;
    if (k >= 1) { this.relOn = false; _cq.copy(_hq); }
    else {
      _q.copy(_cq).invert().multiply(_hq);
      if (this.relOn ? _q.dot(this.rel) < 0 : _q.w < 0) _q.set(-_q.x, -_q.y, -_q.z, -_q.w);
      this.rel.copy(_q); this.relOn = true;
      const sn = Math.hypot(_q.x, _q.y, _q.z);
      if (sn > 1e-6) _cq.multiply(_qa.setFromAxisAngle(_x.set(_q.x / sn, _q.y / sn, _q.z / sn), 2 * Math.atan2(sn, _q.w) * k));
    }
    _cp.lerp(_hp, this.grip);
    if (this.thr > 0 && this.case && this.case.userData.mouth) this._thread(); else if (this.thr > 0 && this.case && this.case.userData.slit) this._slip();
    it.position.copy(_cp); hb.worldToLocal(it.position); it.quaternion.copy(_qi).invert().multiply(_cq);
  }
  /* a blade on its way out of a scabbard, or into one, goes through the mouth of it: until its point is nearly clear it is
     laid from the fist to the mouth, whatever the wrist would have of it, and the scabbard is tipped to lie along it, as a
     hand that draws tips it. What is left is the point's own last hand's breadth. (_cp, _cq: the blade, in the world) */
  _thread() {
    const C = this.case, bone = C.parent, k = this.thr * (1 - smooth(THREAD[0], THREAD[1], this.draw)); if (k <= 0 || !bone) return;
    _ha.set(0, 0, C.userData.mouth).applyQuaternion(C.quaternion).add(C.position); _hm.copy(_ha).applyMatrix4(bone.matrixWorld);
    _fd.copy(_hm).sub(_cp); const l = _fd.length(); if (l < 1e-4) return; _fd.divideScalar(l);
    /* the scabbard as it would lie along that line, the flat of it where it was; the blade is laid in it, roll and all. (Close by the mouth the line says nothing) */
    const near = smooth(0.05, 0.16, l / this.scale); bone.matrixWorld.decompose(_p, _qb, _s); _qf.copy(_qb).multiply(C.quaternion); _bd.set(0, 0, -1).applyQuaternion(_qf);
    const an = _bd.angleTo(_fd), lay = k * near * Math.min(1, 0.75 / Math.max(an, 1e-3)); _q.setFromUnitVectors(_bd, _fd);
    _hq.copy(_q).multiply(_qf); if (_cq.dot(_hq) < 0) _hq.set(-_hq.x, -_hq.y, -_hq.z, -_hq.w); _cq.slerp(_hq, k * (near + (1 - near) * 0.5));
    _qa.identity().slerp(_q, lay).multiply(_qf); C.quaternion.copy(_qb.invert()).multiply(_qa); C.position.set(0, 0, -C.userData.mouth).applyQuaternion(C.quaternion).add(_ha); C.updateMatrixWorld(true);
  }
  /* sitting down with a two-hander on the back, its point went through the ground on the way: it is slewed round behind the left side, across the back, by as much as keeps it over `floor` */
  _lift(C, bone, floor) {
    bone.matrixWorld.decompose(_p, _qb, _s); _ha.copy(C.position).applyMatrix4(bone.matrixWorld); _bd.set(0, 0, -1).applyQuaternion(_qf.copy(_qb).multiply(C.quaternion));
    const L = (C.userData.len + 0.03) * _s.x, y = clamp((floor - _ha.y) / L, -1, 0.95); if (_bd.y >= y) return;
    _fd.set(-0.9, 0, 0.1).applyQuaternion(_qr); _fd.x += _bd.x; _fd.z += _bd.z; const h = Math.hypot(_fd.x, _fd.z) || 1, w = Math.sqrt(1 - y * y) / h; _fd.set(_fd.x * w, y, _fd.z * w);
    C.quaternion.copy(_qb).invert().multiply(_q.setFromUnitVectors(_bd, _fd)).multiply(_qf);
  }
  /* a two-hander on its way out of its case, or into it (Session 3696): it slides along the case, laid in it, until the case has turned its open
     edge outward, and then leaves by that edge into the lie the wrist has for it. (_cp, _cq: the blade, in the world) */
  _slip() {
    const C = this.case, k = Math.min(1, this.thr * 2) * (1 - smooth(LEAVE[0], LEAVE[1], this.draw)); if (k <= 0) return;
    C.updateWorldMatrix(false, false); C.matrixWorld.decompose(_p, _qb, _s); _bd.set(0, 0, 1).applyQuaternion(_qb);
    const l = _fd.copy(_cp).sub(_p).dot(_bd); _cp.lerp(_fd.copy(_p).addScaledVector(_bd, l), k);
    if (_cq.dot(_qb) < 0) _qb.set(-_qb.x, -_qb.y, -_qb.z, -_qb.w); _cq.slerp(_qb, k);
  }
  // a knock: the body gives way from a blow coming along (dx,dz) in the world, then springs back
  flinch(dx, dz, k = 1) { if (this.rag) return this.rag.kick(dx, dz, k); const sy = Math.sin(this.root.rotation.y), cy = Math.cos(this.root.rotation.y); this.flvx += (dx * cy - dz * sy) * 7 * k; this.flvz += (dx * sy + dz * cy) * 7 * k; }
  blade(base, tip) { if (!this.item) return false; this.item.updateWorldMatrix(true, false); base.set(0, 0, -0.14).applyMatrix4(this.item.matrixWorld); tip.set(0, 0, -(this.item.userData.len || 0.8)).applyMatrix4(this.item.matrixWorld); return true; }
  hand(side, out) { return out.setFromMatrixPosition((side > 0 ? this.b.handR : this.b.handL).matrixWorld); }
  head(out) { return out.setFromMatrixPosition(this.b.head.matrixWorld); }

  // s: { x,y,z,yaw, vx,vz,vy, mode:'move'|'air'|'roll'|'dead'|'stagger', u, armed, block, action:{keys,t,two}|null, look:V3|null, gesture, fall }
  update(dt, s) {
    /* a blow in which the whole body goes round once (`spin`, moves.js; Session 4078): only the drawing of it turns, feet and all, and where the body faces stays the player's */
    const w = turnOf(s.action); if (w) { s.yaw += w; this.live(dt, s); s.yaw -= w; } else this.live(dt, s);
    /* getting up (actors/taken.js): from how the limp body lay to what the body is now asked to do, bone by bone */
    const f = this.from; if (!f) return;
    if (!(s.rise >= 0 && s.rise < 1) || this.rag) { this.from = null; return; }
    const e = 1 - smooth(0, 1, s.rise), e2 = 1 - smooth(0, 0.7, s.rise);
    f.list.forEach((bn, i) => { _q.copy(bn.quaternion); bn.quaternion.copy(f.q[i]).slerp(_q, 1 - e); });
    this.b.hips.position.lerp(f.hips, e2); this.root.updateMatrixWorld(true);
  }
  live(dt, s) {
    const b = this.b, sc = this.scale, root = this.root, P = this.tgt, C = this.cur, zone = World.zone;
    this.t += dt; const wet = s.mode === 'swim' || s.mode === 'under'; if (wet ? !this.flow : this.flow && (s.limp || s.mode === 'dead')) this.flow = wet ? new Flow(this) : null;   /* (actors/underwater-pose.js) */
    /* alive and limp: held, thrown or lying (actors/taken.js). The same limp body as the dead have, hung by one point
       on where the body is (`pin`), so it is carried and thrown with it. A death out of it keeps the body as it lies */
    /* pinned and braced under a spider (actors/bound.js; Session 3496): struggling, never limp; getting up blends from it as from the limp body */
    if (s.limp && s.limp.braced && (s.limp.phase === 'pinned' || s.limp.phase === 'lying') && s.mode !== 'dead') { this.rag = null; bracedPose(this, dt, s); this.lastMode = 'braced'; return; }
    if (this.lastMode === 'braced') { if (s.mode !== 'dead') { const list = Object.values(b).filter((x) => x && x.isBone); this.from = { list, q: list.map((x) => x.quaternion.clone()), hips: b.hips.position.clone() }; this.started = false; } this.lastMode = null; }
    /* bound and held (actors/bound.js; Session 3463): one piece that strains, never the limp body */
    if (s.limp && s.limp.bound && s.limp.phase === 'held' && s.mode !== 'dead') { this.rag = null; this.from = null; boundPose(this, dt, s); this.lastMode = 'bound'; return; }
    if (this.lastMode === 'bound') { unbound(this, s); this.lastMode = null; }
    if (s.limp && s.mode !== 'dead') {
      if (!this.rag || this.lastMode !== 'limp') { const pu = s.limp.push; this.rag = Ragdoll.human(this.rig, pu ? { ...s, vx: pu.x, vz: pu.z, vy: pu.y || 0, u: 0 } : { ...s, u: 0 }); }
      root.position.set(s.x, s.y, s.z); root.rotation.y = s.yaw;
      this.rag.pinTo(s.limp.pin); this.rag.step(dt, s); this.lastMode = 'limp'; return;
    }
    if (s.mode === 'dead' && this.rag && this.lastMode === 'limp') { this.rag.pinTo(null); this.rag.u = s.u - this.rag.t; this.lastMode = 'dead'; }
    if (this.rag && this.lastMode === 'limp') { const list = Object.values(b).filter((x) => x && x.isBone); this.from = { list, q: list.map((x) => x.quaternion.clone()), hips: b.hips.position.clone() }; this.started = false; }
    /* dead, the body is limp (backlog 1.9; actors/ragdoll.js): read where the joints are as it dies, before the root
       moves, and from then on the ragdoll lays the bones. A body dead again with no frame between is a new death */
    if (s.mode === 'dead') {
      if (!this.rag || this.lastMode !== 'dead' || (s.u >= 0 && s.u < this.rag.u + this.rag.t - 0.25)) this.rag = Ragdoll.human(this.rig, s);
      root.position.set(s.x, s.y, s.z); root.rotation.y = s.yaw;
      this.rag.step(dt, s); this.lastMode = 'dead'; return;
    }
    this.rag = null;
    root.position.set(s.x, s.y + (this.float ? (this.float + Math.sin(this.t * 1.3) * 0.03) * sc : 0), s.z); root.rotation.y = s.yaw;
    if (!this.cm) { root.updateMatrixWorld(true); this.cm = new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(b.chest.matrixWorld); }
    const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw);
    const v = Math.hypot(s.vx, s.vz) / sc, vf = (-s.vx * sy - s.vz * cy) / sc, vs = (s.vx * cy - s.vz * sy) / sc;
    if (this.lastYaw === null) this.lastYaw = s.yaw;
    if (dt > 0) { this.yawRate = damp(this.yawRate, angDelta(this.lastYaw, s.yaw) / dt, 10, dt); this.acc = damp(this.acc, (vf - this.lastV) / dt, 8, dt); }
    this.lastYaw = s.yaw; this.lastV = vf;
    /* a body set down somewhere else between one step and the next (the shadow's step, a lift, a tunnel's end) stands on its feet there. Left
       where they were planted, they were stepped after it one at a time, and the legs trailed folded behind it for 0.4 s (Session 3815).
       Nothing goes at twenty-five metres a second of itself */
    if (this.started && Math.hypot(s.x - this.wasX, s.z - this.wasZ) > 0.5 + 25 * dt) { this.started = false; for (const f of this.feet) { f.sw = -1; f.lift = 0; } }
    this.wasX = s.x; this.wasZ = s.z;
    if (!this.started) { this.started = true; for (const f of this.feet) { f.pos.set(s.x + cy * 0.1 * sc * f.side, s.y, s.z - sy * 0.1 * sc * f.side); f.yaw = s.yaw; } }

    // ---- what the body is asked to do
    const sk8 = s.skate && (s.mode || 'move') === 'move' ? s.skate : null; if (sk8) this.phase = sk8.ph;   /* on the schools' ice (actors/skating.js) */
    const mode = s.mode || 'move', run = sat(v / 4.5) * (sk8 ? 0.25 : 1), ph = this.phase * TAU;
    let pitch = 0, hipsY = HIPY, fw = 0, snap = 16; const RN = runs(this, dt, s, v, vf, mode), rk = RN ? RN.k : 0;   /* how a run is run (actors/stride.js; Session 4094) */
    P.rw = 0; P.lw = 0; P.twist = 0; P.bend = 0; P.curl = 0; P.spread = 0; P.head = 0; P.ab = 0.06; P.out = 0; const heavy = (this.rig.spec && this.rig.spec.mass) || 0; if (heavy) { P.ab += 0.13 * heavy; P.spread = 0.22 * heavy; }   /* (a heavy body stands wider, and its arms hang clear of its sides; Session 4063) */  P.foldR = P.foldL = P.tuck = 0; P.fk = 0; P.er = P.el = P.kr = P.kl = P.join = 0; P.cr = P.cl = HAND.rest;
    P.lean = (0.02 + 0.034 * v) * (vf >= -0.2 ? 1 : -0.5) + clamp(this.acc * 0.012, -0.12, 0.2);
    P.crouch = 0.015 + 0.013 * v;
    if (RN) { P.lean = lerp(P.lean, RN.lean, Math.max(rk, sat(Math.abs(RN.df) / 3))); P.crouch = lerp(P.crouch, 0.03 + 0.012 * RN.full + RN.W.sink + 0.035 * RN.go, rk) + 0.1 * RN.brake; }
    /* sneaking: the hips come down a third of a metre and the back goes over them; the head stays level of itself. A
       blow by hand is struck rising out of it; a shot is made from it, the back a little straighter for the draw */
    const low = !!s.sneak && !(s.action && !s.action.def.shot);
    if (low) { P.crouch += 0.33; P.lean += s.action ? 0.3 : 0.6; }
    /* what the hands hold goes down with the shoulders, so the arms keep the shape they have standing: a blade low before
       the knees, a bow at the hip, a guard before a lowered face, a shot drawn from the crouch (his "weapons are held
       awkwardly while sneaking", 16 Dec 2026). Every place a hand is asked for below is still a standing body's; the
       shoulders' fall is added where the arms are solved */
    this.ga = damp(this.ga || 0, mode === 'move' ? s.gather || 0 : 0, 7, dt);
    this.sk = damp(this.sk, low || this.ga > 0.05 ? 1 : 0, 10, dt);
    const sw = (0.28 + 0.5 * run) * sat(v / 1.2);
    P.aR = Math.sin(ph) * sw; P.aL = -Math.sin(ph) * sw; P.eR = 0.32 + 1.05 * run + Math.max(0, Math.sin(ph)) * 0.3 * run; P.eL = 0.32 + 1.05 * run + Math.max(0, -Math.sin(ph)) * 0.3 * run;
    const breath = Math.sin(this.t * 1.6) * 0.012;
    const armed = s.armed ? 1 : 0, bow = !!(this.item && this.item.userData.bow), staff = !!(this.item && this.item.userData.staff), wand = !!(this.item && this.item.userData.wand), great = !!(this.item && this.item.userData.great);
    /* nothing hurries a weapon out or away when its bearer is on their feet with no blow, guard or errand under way */
    const full = mode === 'move' && !s.action && !s.block && !s.gesture;
    const up = !!s.climb || s.gesture === 'mantle'; this.stow = clamp((this.stow || 0) + (up ? dt : -dt) / QUICK, 0, 1);   /* both hands are wanted for a climb: what is in them is put by, and comes back after (Session 3905) */
    this._draw(dt, !!(armed || s.action) && !up, full && !s.strike, s.action, bow, great ? 1.3 : bow ? 1.4 : 1);
    const du = this.draw, passing = !!this.item && full && du > 0 && du < 1 && !(bow && this.torch);
    if (armed || passing) {
      const bob = Math.sin(ph * 2) * 0.02 * run;
      P.rw = 1; P.rh.set(0.3 - 0.04 * run, 1.0 + bob + 0.05 * run, -0.24 + Math.sin(ph) * 0.1 * run); P.rd.set(-0.18, 0.5 - 0.25 * run, -0.85);
      P.aL *= 0.7;
      if (this.shield) { P.lw = 0.85; P.lh.set(-0.3, 1.08 + bob, -0.24 - Math.sin(ph) * 0.06 * run); }
      /* a bow is carried low in the left hand, and the right swings free */
      if (bow) { P.rw = 0; P.lw = 0.9; P.lh.set(-0.29, 0.99 + bob, -0.2 - Math.sin(ph) * 0.07 * run); }
      /* a staff is carried upright at the side */
      if (staff) { P.rh.set(0.3 - 0.03 * run, 1.06 + bob, -0.2 + Math.sin(ph) * 0.06 * run); P.rd.set(0, 1, -0.2 - 0.15 * run); }
      /* crouched, a staff would go into the ground at the side: it is held a little higher and slanted ahead, its foot
         trailing; a blade's point comes down to the level of the eyes it is kept from */
      if (this.sk > 0.001) {
        const k = this.sk;
        if (staff) { P.rh.y += 0.2 * k; P.rh.z -= 0.06 * k; P.rd.lerp(_fd.set(0.05, 0.62, -0.78), k); }
        else if (!bow && !great) P.rd.lerp(_fd.set(-0.16, 0.2, -0.96), k * 0.7);
      }
      /* a two-hander is carried before the body in both hands, its point up and a little over the left shoulder */
      if (great) { P.rh.set(0.2 - 0.03 * run, 1.0 + bob, -0.3 + Math.sin(ph) * 0.05 * run); P.rd.set(-0.22, 0.86, -0.46 + 0.2 * run); P.lw = 1; P.lh.copy(P.rh).addScaledVector(P.rd, -0.2 / P.rd.length()); }
    }
    if (rk) RN.arms(P, ph, { armed: armed || passing, shield: !!this.shield, bow, staff, great });
    if (passing) {
      /* the hand goes to the hilt where the weapon rides and takes it; then the weapon is drawn the way it lies and
         brought round to where it is carried. Putting it away is the same road back */
      const hnd = bow ? P.lh : P.rh, k = smooth(REACH, 1, du), w = smooth(0, 0.22, du), near = w * (1 - smooth(REACH, 0.8, du));
      _ha.copy(this.hilt).sub(this.goff).addScaledVector(this.shd, -this.sk); _hm.copy(_ha).add(this.hout);
      hnd.multiplyScalar(k * k).addScaledVector(_hm, 2 * k * (1 - k)).addScaledVector(_ha, (1 - k) * (1 - k));
      /* the bow's hand is solved the whole way to where it is asked, or a turn of the elbow would shake it */
      if (bow) P.lw = w;
      else {
        const kd = smooth(REACH + 0.05, 0.96, du); _bd.copy(P.rd).normalize();
        /* a blade is not turned the short way round, which would lay it along the forearm, where the wrist has no way to
           lie and turns over. One on the back comes over the shoulder point last, by way of straight behind; one at
           the hip swings its point out to the left and up, and round to the front */
        if (great) _fd.set(0, 0.2, 1).normalize(); else if (staff) _fd.copy(this.hdir).add(_bd).normalize(); else _fd.set(-0.8, 0.5, 0.2).normalize();
        if (kd < 0.5) veer(P.rd, this.hdir, _fd, kd * 2); else veer(P.rd, _fd, _bd, kd * 2 - 1);
        P.rw = w;
        if (great) { P.lw = smooth(0.8, 1, du); P.lh.copy(P.rh).addScaledVector(P.rd, -0.2); P.twist -= 0.22 * near; P.lean -= 0.05 * near; }
        else if (staff) P.twist -= 0.3 * near;
        else { P.twist += 0.3 * near; if (this.shield) P.lw *= smooth(0, 0.5, du); }
      }
    }
    if (s.block) {
      P.crouch += 0.07; P.lean += 0.06; snap = 24;
      if (bow) { P.lw = 1; P.lh.set(-0.05, 1.3, -0.44); P.rw = 1; P.rh.set(0.27, 1.4, -0.46); P.rd.set(0, 0.2, -1); P.twist = -0.2; }
      else if (staff) { P.rw = 1; P.rh.set(0.14, 1.04, -0.44); P.rd.set(-0.3, 1, 0.05); P.lw = 1; P.lh.set(0.054, 1.327, -0.426); P.twist = 0; }
      /* a two-hander is laid across before the face, both hands under it */
      else if (great) { P.rw = 1; P.rh.set(0.3, 1.22, -0.42); P.rd.set(-0.92, 0.38, -0.08); P.lw = 1; P.lh.copy(P.rh).addScaledVector(P.rd, -0.2 / P.rd.length()); P.twist = 0.1; }
      else if (this.shield) { P.lw = 1; P.lh.set(-0.05, 1.17, -0.38); P.rw = 1; P.rh.set(0.34, 1.02, -0.05); P.rd.set(0.1, 0.35, -0.93); P.twist = -0.25; }
      /* a wand with no shield beside it: upright before the face, the open hand behind the ward */
      else if (wand) { P.rw = 1; P.rh.set(0.15, 1.3, -0.4); P.rd.set(-0.12, 1, -0.14); P.lw = 0.9; P.lh.set(-0.15, 1.2, -0.42); P.twist = 0.06; }
      else { P.rw = 1; P.rh.set(0.1, 1.24, -0.42); P.rd.set(-0.72, 0.66, -0.2); P.lw = 0.9; P.lh.set(-0.2, 1.3, -0.36); P.twist = 0.12; }
    }
    /* a torch is held up and out to the left whatever the other hand is doing, and never lowered */
    const torch = !!this.torch;
    if (torch) { P.lw = 0.95; P.lh.set(-0.34, 1.3 + Math.sin(ph * 2) * 0.012 * run, -0.3 + Math.sin(ph) * 0.03 * run); }
    if (s.gesture === 'hammer') { forging(P, (this.t * 0.9) % 1, s.mark, s.iron); }
    else if (s.gesture === 'talk') { const k = Math.sin(this.t * 2.1) * 0.5 + 0.5, k2 = Math.sin(this.t * 1.3 + 1) * 0.5 + 0.5; P.rw = 0.8; P.rh.set(0.3 - k2 * 0.06, 1.02 + k * 0.14, -0.3 - k * 0.05); P.rd.set(0, 0.3, -1); bare(P, OPEN, null, 0.28); P.twist = Math.sin(this.t * 0.7) * 0.06; }
    else if (s.gesture === 'pray') { P.rw = 1; P.lw = 1; P.rh.set(0.001, 1.28, -0.27); P.lh.set(-0.001, 1.28, -0.27); P.rd.set(0, 1, -0.2); bare(P, IN, OUT, 0.03); P.head = -0.3; P.lean = 0.07; }
    else if (s.gesture === 'arms') { folded(P); }
    /* the townsfolk at work (Session 3314): a hoe raised and brought down into the ground in both hands, every 1.7 s, the
       back bent into it; and washing, bent low over the well's rim with both hands working */
    else if (s.gesture === 'hoe') { const k = (this.t * 0.6) % 1, up = k < 0.7 ? smooth(0, 0.7, k) : 1 - smooth(0.7, 0.82, k); P.rw = 1; P.rh.set(0.12, 1.0 + up * 0.32, -0.24 + up * 0.04); P.rd.set(0, -0.62 + up * 1.2, -0.78 + up * 0.25); P.lw = 1; P.lh.copy(P.rh).addScaledVector(P.rd, 0.42 / P.rd.length()); P.lean = 0.28 - up * 0.16; P.head = -0.35; }
    else if (s.gesture === 'scrub') { const k = Math.sin(this.t * 4.2), k2 = Math.sin(this.t * 4.2 + 1.7); P.rw = 1; P.lw = 1; P.rh.set(0.13, 0.86, -0.46 + k * 0.06); P.lh.set(-0.13, 0.86, -0.46 + k2 * 0.06); P.rd.set(0, -0.3, -1); P.lean = 0.42; P.head = -0.4; }
    /* a pose a scene asks for by itself (game/feast.js, Session 3431): a function that sets the hands */
    else if (typeof s.gesture === 'function') s.gesture(P, this.t);
    else if (s.gesture === 'warm') { P.rw = 1; P.lw = 1; P.rh.set(0.16, 1.08, -0.46); P.lh.set(-0.16, 1.08, -0.46); P.rd.set(0, 0.6, -0.8); bare(P, FIRE, FIRE, 0.12); P.lean = 0.1; }
    if (s.action) {
      const A = s.action;
      sampleMove(A.keys, A.stay ? Math.min(A.t, A.stay.key[0]) : A.t /* the last stroke of a chain, held (below) */, P.rh, P.rd, this.out); P.rw = 1; P.twist = this.out.twist; const ch = RN && RN.rush ? rk : 0 /* a charge runs as he runs (actors/stride.js; Session 4167) */; P.lean += this.out.lean + (A.pace || 0) * 0.022 * (1 - ch) /* into the charge (`rush`, actors/player.js) */; P.crouch += this.out.crouch * (1 - ch); P.rh.y += (this.out.crouch + 0.05) * ch /* (he runs at his height, and the weapon is held where it was before his shoulder) */; snap = A.snap || 30;
      if (A.low) { const k = A.low * smooth(0.02, 0.14, A.t); P.rh.y -= 0.34 * k; P.rh.z -= 0.05 * k; P.rd.y -= 0.42 * k; P.lean += 0.3 * k; P.crouch += 0.14 * k; }   /* bent down to what lies low before it (`lowAt`, actors/player.js; Session 4067) */
      if (A.two && A.def && A.def.grip) { P.lw = 1; P.lh.copy(P.rh).addScaledVector(P.rd, A.def.grip / P.rd.length()); }
      else if (A.two) { P.lw = 1; P.lh.copy(P.rh).addScaledVector(P.rd, 0.16); P.lh.y -= 0.03; }
      else {
        /* the off hand in a one-handed blow (his note of 18 Dec 2026: it "twitches and jolts in random directions").
           It was asked for at one place over the ground, so it stayed up there while the body went down into a lunge,
           and four parts in ten of it were still the walking arm, which a lunge's speed swings hard. Now it is asked
           for beside the chest, whole, and goes where the chest goes; and it answers the weapon: back as the weapon
           hand goes forward, out as that hand crosses the body, up a little as it is raised. A shield is kept before
           the left side and does not swing */
        const dx = P.rh.x - 0.3, dy = P.rh.y - 1.0, dz = P.rh.z + 0.24;
        if (this.shield) _lc.set(-0.1, -0.33, -0.22);
        else _lc.set(-0.12 + clamp(0.3 * dx, -0.16, 0.04), -0.4 + clamp(0.16 * dy, -0.04, 0.12), -0.06 + clamp(-0.4 * dz, -0.14, 0.26));
        P.lw = 1; P.lh.copy(b.armL.position).add(_lc).applyMatrix4(this.cm).addScaledVector(this.shd, -this.sk); this.loff = 0.3;
      }
      /* a hand that holds a torch keeps it: a flask is drunk and a word spoken with the torch still up */
      if (A.left && !torch) { P.lw = 1; P.lh.fromArray(A.left); this.loff = 0; }
      else if (torch && !A.two) { P.lw = 0.95; P.lh.set(-0.36, 1.3, -0.24 + this.out.twist * 0.08); this.loff = 0; }
      /* a shot is tilted whole about the shoulders to where it is pointed */
      if (s.aim) { tilt(P.rh, s.aim, 1.44); tilt(P.lh, s.aim, 1.44); tilt(P.rd, s.aim, 0); }
    }
    /* its blow turned: for as long as the answer may be taken the weapon is thrown up and wide of the body, the other
       arm out for its balance, and it is rocked back with its chest bared (Session 3203). The look only */
    else if (s.open && mode === 'move') { P.rw = 1; P.rh.set(0.68, 1.4, 0.14); P.rd.set(0.55, 0.75, 0.35); P.lw = 0.85; P.lh.set(-0.52, 0.98, 0.04); P.twist = -0.4; P.lean -= 0.22; P.crouch += 0.1; snap = 20; }
    /* the breath after a chain (END, game/moves.js; Session 4077): `s.breath` is what is left of it, 1 to 0. The last stroke is held where it ended (`s.stay`; Session 4120), sinking a little, the chest
       fills over it and drops, and the weapon comes up to where it is carried as the next blow may begin, and at no time before: so it can be seen when that is. A stroke that ends over the head (a mace's,
       the sword's fourth) is held a third of the time and then falls to the side by its weight, or it looks like the start of another.
       On the move there is less of it. The look only */
    else if (s.breath > 0 && mode === 'move' && !s.block && !passing) {
      const k = 1 - s.breath, q = s.stay && s.stay.key, w = (q ? 1 : smooth(0.12, 0.42, k)) * (1 - smooth(0.74, 0.98, k)) * (1 - (q ? 0.3 : 0.55) * run), full = smooth(0.2, 0.5, k) * (1 - smooth(0.52, 0.78, k)) * (1 - 0.5 * run);
      if (q) {
        const o = q[2] > 1.45 ? smooth(0.32, 0.6, k) : 0; P.rw = Math.max(P.rw, w);
        P.rh.lerp(_fd.set(lerp(q[1], 0.4, o), lerp(q[2] - 0.05 * smooth(0.1, 0.6, k), 0.84, o), lerp(q[3], 0, o)), w); P.rd.lerp(_fd.set(lerp(q[4], 0.34, o), lerp(q[5], -0.52, o), lerp(q[6], -0.78, o)), w);
        P.twist = lerp(P.twist, q[7], w * (1 - o)); P.lean += q[8] * w; P.crouch += (q[9] + 0.05) * w;
        if (s.stay.grip) { P.lw = 1; P.lh.copy(P.rh).addScaledVector(P.rd, s.stay.grip / P.rd.length()); }
      }
      else if (staff || bow) { P.rh.y -= 0.05 * w; }
      else if (great) { P.rh.lerp(_fd.set(0.24, 0.86, -0.24), w); P.rd.lerp(_fd.set(-0.16, -0.5, -0.85), w); P.lw = 1; P.lh.copy(P.rh).addScaledVector(P.rd, -0.2 / P.rd.length()); }
      else { P.rw = Math.max(P.rw, w); P.rh.lerp(_fd.set(0.4, 0.84, 0.0), w); P.rd.lerp(_fd.set(0.34, -0.52, -0.78), w); }
      P.lean += 0.07 * w - 0.17 * full; P.crouch += 0.05 * w * (1 - full); P.head += 0.1 * full - 0.12 * w * (1 - full); snap = Math.min(snap, 16);
    }
    /* gathering the great jump (actors/player.js, LEAP; `s.gather`, a tenth to one as the charge fills). Not a sneak's
       crouch: the feet go wide and the hips sink deep with the back kept straight over them, the free arms are drawn
       down and back past the hips, the head comes up to where the leap will go, and full, the body shivers with what it
       holds. A hand with a weapon in it keeps it, low */
    const ga = this.ga;
    if (ga > 0.002) {
      const full = (s.gather || 0) > 0.99 ? 1 : 0, sh = full * Math.sin(this.t * 41) * 0.035;
      P.crouch += (0.16 + 0.22 * ga) * ga + Math.abs(sh) * 0.3; P.lean = lerp(P.lean, 0.3 + 0.1 * ga, ga); P.spread += 1.1 * ga; P.head += 0.32 * ga; P.bend += sh;
      if (P.rw < 0.5) { P.aR = lerp(P.aR, -0.62, ga); P.eR = lerp(P.eR, 0.3, ga); }
      if (P.lw < 0.5) { P.aL = lerp(P.aL, -0.62, ga); P.eL = lerp(P.eL, 0.3, ga); }
      P.ab += 0.22 * ga;
      if (P.rw >= 0.5) { P.rh.y -= 0.12 * ga; P.rh.x += 0.06 * ga; }
    }
    /* a great leap's landing: down on one knee's worth of crouch with the free hand to the ground, and up out of it in
       half a second; less of it the faster the feet are going on */
    if (mode === 'glide') this.leapt = 0;
    if (this.leapt && mode !== 'air') { this.landK = this.leapt > 14 ? clamp((this.leapt - 14) / 16, 0.35, 1) : 0; this.leapt = 0; }
    if (mode === 'air' && s.leap) this.leapt = Math.max(0, -(s.vy || 0));
    if (this.landK > 0.002) {
      const k = this.landK * smooth(0, 0.12, this.landK) * (1 - 0.6 * sat(v / 9));
      if (mode === 'move') { P.crouch += 0.42 * k; P.lean += 0.55 * k; P.spread += 0.6 * k; P.head += 0.25 * k; if (!P.lw || P.lw < 0.5) { P.lw = k; P.lh.set(-0.28, 0.12, -0.42); } P.aR = lerp(P.aR, -0.4, k); P.ab += 0.35 * k; snap = 22; }
      this.landK = Math.max(0, this.landK - dt / 0.55);
    }
    if (mode === 'glide') {
      // lying on the air: the arms out to steer by, the hands open, the legs trailing, the head up to see the way. Nothing
      // of it is held dead still (his note of 9 Dec): the legs and the arms drift a little on the air, each at a slow
      // pace of its own, and in a bank the inside knee is drawn up and the inside elbow bent
      const T = this.t, a = this.air ? this.air.roll : 0, kr = Math.max(0, a) / 0.6, kl = Math.max(0, -a) / 0.6;
      fw = 1; this.fspace = 1;
      this.f0.set(0.11 + a * 0.07 + Math.sin(T * 1.1) * 0.014, -0.84 + kr * 0.09 + Math.sin(T * 0.9 + 0.7) * 0.02, 0.04 + Math.sin(T * 1.7) * 0.04 - kr * 0.05);
      this.f1.set(-0.11 + a * 0.07 + Math.sin(T * 1.3 + 2) * 0.014, -0.8 + kl * 0.09 + Math.sin(T * 0.8 + 2.6) * 0.02, -0.05 - Math.sin(T * 1.7 + 0.5) * 0.04 - kl * 0.05);
      P.rw = 0; P.lw = 0; /* the arms are glide-pose.js's */
      P.lean = 0; P.crouch = 0; P.head = 0.9; P.twist = 0; snap = 9;
      /* standing on the air, going nowhere (Session 3664): upright, the legs
         hanging loose and swinging a hair, one knee a little bent, the head level */
      const V = s.hover || 0; if (V > 0.001) {
        P.head = lerp(P.head, 0.05, V);   /* the arms and the legs are actors/glide-pose.js's: the arms scull */
        this.f0.set(lerp(this.f0.x, 0.1 + Math.sin(T * 0.9) * 0.02, V), lerp(this.f0.y, -0.8 + Math.sin(T * 1.1) * 0.025, V), lerp(this.f0.z, -0.05 + Math.sin(T * 1.25) * 0.08, V)); this.f1.set(lerp(this.f1.x, -0.1 + Math.sin(T * 1.0 + 2) * 0.02, V), lerp(this.f1.y, -0.7 + Math.sin(T * 1.25 + 3.4) * 0.03, V), lerp(this.f1.z, 0.1 + Math.sin(T * 1.25 + 2.4) * 0.08, V));
      }
      /* a missile's flight (game/schools.js; its test links alone): the arms laid back along the body and the legs together */
      if (s.missile) { P.ab = 0.16; P.aR = P.aL = -0.12; P.eR = P.eL = 0.06; this.f0.set(0.06, -0.88, 0.02); this.f1.set(-0.06, -0.88, -0.02); snap = 16; }
    } else if (mode === 'swim' || mode === 'under') {
      /* on the water and under it (actors/underwater-pose.js, which lays the whole body out itself, after the limbs below). On it: the breaststroke, or with
         the sprint held the crawl (his note of 16 Dec 2026), begun by the sprint's pace and ended by a slower one (a little
         between, so it does not flicker at the edge). `this.sph` is how far round the stroke is, for the splash (fx/fx.js); once round
         the crawl is both arms, and each hand goes in once a stroke heard (SWIM.stroke, actors/player.js) */
      if (mode === 'swim') {
        if (this.lastMode !== 'swim') { this.sph = 0; this.crawl = v > 3.3; }
        const cr = this.crawl = v > 3.3 ? true : v < 2.9 ? false : !!this.crawl; if (!s.tread || (this.sph > 0.02 && this.sph < 0.98)) this.sph = (this.sph + dt / (cr ? 1.64 : 1.15)) % 1;
      }
      P.rw = P.lw = 0; P.lean = P.crouch = P.twist = P.bend = P.curl = P.head = 0; P.aR = P.aL = 0; fw = 1; this.fspace = 1; this.f0.set(0.1, -0.88, 0); this.f1.set(-0.1, -0.88, 0);
    } else if (mode === 'air' && s.gesture === 'mantle') {
      /* a ledge being taken (actors/player.js, MANTLE): `s.u` of the way through, its top `s.reach` over the feet. The whole body is
         laid after the limbs below (actors/climb.js; Session 3905. It was drawn here since Session 3283, and its hands were eased after the edge) */
      P.rw = P.lw = 0; fw = 1; this.fspace = 1; this.f0.set(0.1, -0.88, 0); this.f1.set(-0.1, -0.88, 0);
    } else if (mode === 'air' && s.leap) {
      /* the great jump in flight (LEAP): `s.leap` how great it was. Going up fast the body is long, the right arm
         thrown up over the head and the left down and back, one leg trailing straight and the other knee drawn up, the
         face up into it. Over the top the arms go wide and the knees come up a little; coming down, arms wide for the
         balance, the legs together and bent under for the ground, the head down to find it */
      const vy = s.vy || 0, rise = sat(vy / 16), fall = sat(-vy / 14), top = 1 - Math.max(rise, fall), T = this.t;
      fw = 1; this.fspace = 1; snap = 7;
      this.f0.set(0.1, lerp(lerp(-0.62, -0.66, fall), -0.86, rise), lerp(lerp(-0.12, -0.04, fall), 0.14, rise));
      this.f1.set(-0.1, lerp(lerp(-0.7, -0.62, fall), -0.52, rise), lerp(lerp(0.02, -0.1, fall), -0.24, rise));
      P.rw *= 0.15 * (1 - rise); P.lw = 0;
      P.aR = lerp(lerp(0.5, 0.35, fall), 2.75, rise) + Math.sin(T * 1.7) * 0.05; P.aL = lerp(lerp(0.4, 0.35, fall), -0.55, rise) + Math.sin(T * 1.3 + 2) * 0.05;
      P.ab = lerp(1.05 + 0.15 * fall, 0.3, rise); P.eR = lerp(0.45, 0.15, rise); P.eL = lerp(0.45, 0.25, rise);
      P.lean = 0.06 + 0.12 * fall - 0.1 * rise; P.crouch = 0; P.head = 0.4 * rise - 0.45 * fall + 0.1 * top; P.twist = 0.12 * rise;
    } else if (mode === 'air') {
      const up = clamp((s.vy || 0) / 6, -1, 1); fw = 1; this.fspace = 0;
      this.f0.set(0.1, 0.2 + up * 0.14, -0.2 - up * 0.06); this.f1.set(-0.1, 0.08 + up * 0.1, 0.14);
      P.ab = 0.45; P.lean += 0.08; P.eR = P.eL = 0.7; P.aR = -0.3; P.aL = 0.3; P.crouch = 0.04;
    } else if (mode === 'roll') {
      const u = s.u, k = smooth(0.03, 0.2, u) * (1 - smooth(0.72, 0.97, u));
      pitch = -TAU * smooth(0.0, 0.9, u); hipsY = lerp(HIPY, 0.52, Math.pow(Math.sin(Math.PI * Math.min(u * 1.08, 1)), 0.8));
      P.curl = 0.5 * k; P.rw *= 1 - k; P.lw *= 1 - k; P.aR = P.aL = 0.9 * k; P.eR = P.eL = 1.9 * k + 0.2; P.lean = 0; P.crouch = 0; snap = 30;
      fw = k; this.fspace = 1; this.f0.set(0.11, -0.4, -0.3); this.f1.set(-0.11, -0.37, -0.24);
    } else if (mode === 'stagger') {
      const wob = Math.sin(this.t * 5) * 0.05;
      P.crouch = 0.4; P.lean = 0.5 + wob; P.head = -0.45; P.bend = wob; P.rw = 1; P.rh.set(0.3, 0.52, -0.3); P.rd.set(0.2, -0.55, -0.8); P.lw = 0.8; P.lh.set(-0.26, 0.42, -0.34); snap = 14;
    }

    // the glide's lie is eased, so the body tips into it and stands out of it
    this.gl = damp(this.gl || 0, mode === 'glide' ? 1 : 0, 6, dt);
    if (this.gl > 0.001) { const V = s.hover || 0; pitch -= ((1.36 + Math.sin(this.t * 0.9) * 0.03) * (1 - 0.93 * V) + (s.missile ? s.dive : 0)) * this.gl; hipsY = lerp(hipsY, lerp(0.62, 0.95, V) + (Math.sin(this.t * 1.2 + 0.5) * 0.015 * (1 - V) + (this.air ? this.air.rise * V : 0)), this.gl); }
    /* the lean into a drift, and what trails behind it (actors/glide-pose.js; Session 3677) */
    const air = this.gl > 0.001 ? this.air || (this.air = new Air(this)) : this.air = null; if (air) air.step(this, dt, s, mode === 'glide', -pitch);
    // how far on the water and how far under it, for the cloak (actors/cape.js)
    this.sw = damp(this.sw || 0, mode === 'swim' ? s.tread ? 0.35 : 1 : 0, 5, dt); this.rig.swim = this.sw; this.ud = damp(this.ud || 0, mode === 'under' ? 1 : 0, 7, dt); this.rig.deep = this.ud > 0.001 ? this.ud : 0;
    this.epole = damp(this.epole || 0, P.out, 12, dt); if (Math.abs(this.epole) < 0.001) this.epole = 0;   /* `P.out`: a pose that lifts an elbow out to its side, the right for more than nothing, the left for less (game/ride.js, the whistle; Session 3620) */

    /* at rest (game/rest.js; Session 3459): `s.rest` is { kind, k, h }, `k` how far down into it the body is (0 on its
       feet, 1 settled) and `h` how high what it rests on stands over where the body is. Seated ('sit'): on the ground,
       both knees up and the feet flat, the back a little forward, a forearm across each knee (`SIT`, above; his word of
       24 Dec 2026: until then it leaned back on both hands). Lying ('lie'): on
       the back, the legs out, a hand at the side and a hand on the belly, the head a little to one side. The way down
       is the same way read forward, and the way up is it read back: the knees give first, then the seat goes down and the arms come
       forward onto the knees, or the back goes down onto the bed */
    const rs = s.rest; let sit = 0, lap = 0;
    if (rs && rs.k > 0.001 && mode !== 'dead') {
      const k = rs.k, h = (rs.h || 0) / sc, e = smooth(0, 1, k), back = smooth(0.4, 1, k), slow = Math.sin(this.t * 0.9);
      fw = Math.max(fw, smooth(0.2, 0.85, k)); this.fspace = 0; snap = 12; P.crouch *= 1 - e; P.lean *= 1 - e; P.twist = 0;
      /* a seat, a bench, a ladder or a knee of somebody else's making (world/ironhaven-roomfolk-poses.js; Session 3579): it sets the feet
         (`f0`, `f1`) and the hands, and answers how high the hips are */
      if (rs.pose) { hipsY = rs.pose(P, this, e, h, hipsY); if (rs.kind !== 'lie') lap = back; }
      else if (rs.kind === 'lie') {
        pitch += (1.5 + slow * 0.008) * back; hipsY = lerp(hipsY, h + 0.13 + slow * 0.006, e);
        this.f0.set(0.1, h + 0.03, -0.93); this.f1.set(-0.11, h + 0.03, -0.9);
        P.rw = back; P.lw = back; P.rh.set(0.3, h + 0.1, 0.06); P.rd.set(0, 0, -1); P.lh.set(-0.07, h + 0.29 + slow * 0.01, 0.2);
        P.head = -0.12 * back; P.bend = 0.05 * back;
        if (rs.feet) { this.f0.z = -rs.feet; this.f1.z = 0.05 - rs.feet; P.rw = P.lw = 0; }   /* in a bed no longer than he is: the knees up a little and the arms at the sides (Session 3579) */
        if (rs.hands) rs.hands(P, this.t, h);   /* or at something of their own (actors/sitting.js; Session 3962) */
      } else {
        const T = SIT;
        pitch += (T.pitch + slow * 0.008) * back; hipsY = lerp(hipsY, h + T.hips, e); P.lean = (T.lean + slow * 0.012) * back; P.curl = T.curl * back;
        this.f0.set(T.foot[0], h + T.foot[1], T.foot[2]); this.f1.set(-T.foot[0], h + T.foot[1], T.foot[2] + T.stagger);
        P.rw = back; P.lw = back; P.rh.set(T.hand[0], h + T.hand[1] + slow * 0.004, T.hand[2]); P.rd.set(T.dir[0], T.dir[1], T.dir[2]); P.lh.set(-T.hand[0], h + T.hand[1] + slow * 0.004, T.hand[2] + T.stagger);
        P.head = T.head * back + slow * 0.015; sit = back;
      }
    }

    if (sk8 && !(s.rest)) { snap = skatePose(this, s, P, (x, z, y) => zone.groundAt(x, z, y)); fw = 1; }
    /* one seated whose hands are given nothing to do lays them on their own thighs, palms down (his note, 28 Dec 2026: "Player's hands phase through the bench"): until then the arms
       hung as one stands, through whatever was sat on. It is where a hand starts from: a pose that places one lifts it from there, and one that lets go of it puts it back (Session 3957) */
    this.lap = damp(this.lap || 0, lap, 9, dt);
    this.spole = sit;   /* (how far the elbows are carried as one seated carries them: forward and out, over the knees) */
    // ---- ease toward it
    const kk = 1 - Math.exp(-snap * dt), lw0 = C.lw, er0 = C.er, el0 = C.el;
    for (const n of NUM) C[n] += (P[n] - C[n]) * kk;
    /* a hammer's blow (`fk`; actors/hammering.js) is where it is asked to be as it lands, once the arm has come to it: eased as the rest is, the face would be a hand's breadth off the nail when the nail is heard */
    const ham = this.ham = damp(this.ham || 0, P.fk, 7, dt), kh = 1 - Math.exp(-(s.action && s.action.swing ? 70 : lerp(snap * 1.3, 110, ham * ham)) * dt);
    /* the off hand in a blow, and for a moment after it, follows more slowly than the rest of the body: it trails the
       blow. And a hand that was not being placed at all starts from where it is asked for, not from wherever it was last
       asked for, which might be anywhere */
    const kl = this.loff > 0 ? 1 - Math.exp(-13 * dt) : kk; this.loff = Math.max(0, this.loff - dt);
    if (kl !== kk) C.lw = lw0 + (P.lw - lw0) * kl;
    C.rh.lerp(P.rh, kh); C.rd.lerp(P.rd, kh); if (er0 < 0.03) C.pr.copy(P.pr); else C.pr.lerp(P.pr, kh); if (el0 < 0.03) C.pl.copy(P.pl); else C.pl.lerp(P.pl, kh); if (P.fk) C.face.lerp(P.face, kh); if (lw0 < 0.03) C.lh.copy(P.lh); else C.lh.lerp(P.lh, kl);
    this.fw = damp(this.fw, fw, mode === 'move' ? 14 : 30, dt);
    // the knock's spring
    this.flvx += (-this.flx * 190 - this.flvx * 17) * dt; this.flvz += (-this.flz * 190 - this.flvz * 17) * dt; this.flx += this.flvx * dt; this.flz += this.flvz * dt;

    // ---- feet
    /* in the wind's run (`s.swift`; SWIFT, actors/player.js) the stride is quicker and the foot is down for less of it:
       at eighteen metres a second a sprint's stride left each foot a metre ahead of the body and a metre behind */
    const wr = s.swift || 0, rf = RN && (RN.rush || RN.last) ? 1 : rk /* the last step of a charge is the run's, with the blow's body over it */, T = lerp(clamp(0.92 - 0.047 * v, 0.5, 0.95) * (1 - 0.36 * wr), RN ? RN.T : 0, rf), duty = lerp(clamp(0.66 - 0.085 * v, 0.24, 0.6) * (1 - 0.33 * wr), RN ? RN.duty : 0, rf), moving = (v > 0.3 || (rk > 0.3 && RN.idle < 0.1)) && mode !== 'dead', gait = this.fw < 0.99;
    if (moving && mode === 'move') this.phase = (this.phase + dt / T) % 1;
    let reach = 1e9;
    /* a scene that says where each foot stands ({ at, yaw, lift, pitch }, in the world), for as long as it holds the body by its pose (world/coast-fountain-turn.js; Session 3828) */
    const soles = typeof s.gesture === 'function' && mode === 'move' ? this.soles : null;
    if (gait) for (let i = 0; i < 2; i++) {
      const f = this.feet[i], hw = 0.1 * sc * f.side * (1 + C.spread), hx = s.x + cy * hw, hz = s.z - sy * hw;
      if (soles) { const q = soles[i]; f.pos.set(q.at.x, zone.groundAt(q.at.x, q.at.z, s.y + 0.5) + q.lift, q.at.z); f.yaw = q.yaw; f.pitch = q.pitch; f.lift = q.lift; f.sw = -1; } else if (moving && mode === 'move') {
        const p = (this.phase + i * 0.5) % 1;
        const ran = (rf > 0.02 || (RN && f.rn)) && this._runFoot(RN, i, f, p, duty, T, s, zone, v, dt); if (!ran && (f.rn || f.ak)) { f.rn = false; f.ak = f.ak < 0.002 ? 0 : damp(f.ak, 0, 14, dt); }   /* (a run cut short, by a blow: the foot goes over to its own step) */
        if (ran) { /* (that is all of it) */ } else if (p >= duty) {
          const u = (p - duty) / (1 - duty), e = u * u * (3 - 2 * u), ahead = (1 - u) * (1 - duty) * T + duty * T * 0.42;
          if (f.sw < 0) { f.from.copy(f.pos); f.fromYaw = f.yaw; }
          f.sw = u; f.pos.x = lerp(f.from.x, hx + s.vx * ahead, e); f.pos.z = lerp(f.from.z, hz + s.vz * ahead, e);
          f.lift = Math.sin(Math.PI * u) * Math.min(0.045 + 0.042 * v, 0.27) * sc;
          f.pos.y = zone.groundAt(f.pos.x, f.pos.z, s.y + 0.5) + f.lift; f.yaw = lerpAng(f.fromYaw, s.yaw, e);
          f.pitch = lerp(-0.7 * sat(v / 2.5), 0.28 * sat(v / 2), smooth(0.15, 0.85, u));
        } else {
          if (f.sw >= 0) { f.sw = -1; f.lift = 0; f.pos.y = zone.groundAt(f.pos.x, f.pos.z, s.y + 0.5); if (this.onStep) this.onStep(i, f.pos, v); }
          f.pitch = -smooth(0.55, 1, p / duty) * 0.55 * sat(v / 2.5);
        }
      } else if (f.sw >= 0) {
        if (f.rn) { f.rn = false; f.from.copy(f.pos); f.fromYaw = f.yaw; f.sw = 0; const o = this.feet[1 - i]; f.here = !!(RN && RN.ran) && o.sw >= 0 && !o.here && (f.pos.x - o.pos.x) * sy + (f.pos.z - o.pos.z) * cy < 0; /* (both in the air as a charge's blow falls: the one before him comes down where it is) */ } if (RN) RN.halt(this, i, s, sc, _p.set(hx, 0, hz)); else _p.set(hx, 0, hz); const hx1 = f.here ? f.from.x : _p.x, hz1 = f.here ? f.from.z : _p.z;
        f.ak = damp(f.ak, 0, 11, dt); f.sw += dt / (f.here ? 0.1 : 0.2); const u = Math.min(f.sw, 1), e = u * u * (3 - 2 * u); if (RN && RN.ran) f.ak = Math.min(f.ak, 1 - u); /* (what is left of the run is out of it before it is down) */
        f.pos.x = lerp(f.from.x, hx1, e); f.pos.z = lerp(f.from.z, hz1, e); f.pos.y = zone.groundAt(f.pos.x, f.pos.z, s.y + 0.5) + Math.sin(Math.PI * u) * 0.06 * sc;
        f.yaw = lerpAng(f.fromYaw, s.yaw, e); f.pitch = f.ak > 0.002 ? damp(f.pitch, 0, 16, dt) : 0;
        if (u >= 1) { f.sw = -1; f.here = false; if (this.onStep && mode === 'move') this.onStep(i, f.pos, 0.5); }
      } else {
        f.rn = false; const set = RN && RN.ran && f.ak > 0.002 && f.pitch < -0.02; /* (a charge's last foot goes down on its heel about its toe, where it stands) */ if (!set) f.ak = damp(f.ak, 0, 14, dt); if (RN) RN.halt(this, i, s, sc, _p.set(hx, 0, hz)); else _p.set(hx, 0, hz); const dx = f.pos.x - _p.x, dz = f.pos.z - _p.z, lim = (s.action ? 0.34 : 0.17) * sc;
        if ((dx * dx + dz * dz > lim * lim || Math.abs(angDelta(f.yaw, s.yaw)) > 0.7) && this.feet[1 - i].sw < 0 && mode !== 'dead') { f.from.copy(f.pos); f.fromYaw = f.yaw; f.sw = 0; }
        f.pos.y = damp(f.pos.y, zone.groundAt(f.pos.x, f.pos.z, s.y + 0.5), 25, dt); f.pitch = damp(f.pitch, 0, 12, dt); if (set) RN.ankle(f, sc, f.an);
      }
      if (f.sw < 0 || f.lift < 0.04 * sc) {
        const hxj = s.x + cy * 0.095 * sc * f.side, hzj = s.z - sy * 0.095 * sc * f.side, h2 = (lerp(f.pos.x, f.an.x, f.ak) - hxj) ** 2 + (lerp(f.pos.z, f.an.z, f.ak) - hzj) ** 2, L = (THIGH + SHIN) * 0.985 * sc;
        reach = Math.min(reach, (lerp(f.pos.y + ANKLE * sc, f.an.y, f.ak) + Math.sqrt(Math.max(L * L - h2, 0.1 * sc * sc)) - s.y) / sc + 0.04);
      }
    }
    // ---- hips and spine
    const stride = -Math.sin(ph) * (0.1 + 0.07 * run) * sat(v / 1.5) * (1 - this.gl), bobA = lerp(Math.min(0.012 + 0.009 * v, 0.055) * sat(v / 0.8), RN ? 0.032 * RN.W.bob : 0, rk), tn = rk ? RN.turn(ph) : null, pel = tn ? lerp(stride, tn.hips, rk) : stride, tru = tn ? lerp(-stride * 0.8, (tn.back * (RN.rush || RN.last ? 0.4 : 1) - tn.hips) / 2, rk) : -stride * 0.8;
    let hy = hipsY - C.crouch - bobA * Math.cos(TAU * 2 * (this.phase - duty / 2)) + breath * 0.3;
    if ((mode === 'move' || mode === 'stagger') && !this.float) hy = Math.max(Math.min(hy, reach), hy - 0.17);
    /* standing easy (`s.easy`: one who is looked at and has nothing to do, on the glass; Session 4102): the weight on the right leg, the other knee let go, and the shoulders leaning back over it */
    const ez = (this.ez = damp(this.ez || 0, (s.easy || 0) * (1 - sat(v)), 5, dt)); hy -= 0.02 * ez;
    this.hy = this.hy ? damp(this.hy, hy, mode === 'roll' ? 60 : lerp(22, 55, rk), dt) : hy;
    const gl = this.gl, bank = RN ? -RN.bank : clamp(-this.yawRate * v * 0.014, -0.28, 0.28) * (1 - gl), lean = C.lean, tip = RN ? lerp(0.4, 0.62, rk) : 0.4, bend = (1 - tip) / 2 /* running, one leans from the ankles, and the back is nearly straight */;
    b.hips.position.set((s.rest || C.tuck < 0.01 ? 0 : 0.03 * C.tuck * (1 - sat(v))) /* (folded, the weight is on one leg) */ + Math.sin(ph) * 0.018 * sat(v) - this.flx * 0.25 + (RN ? Math.sin(RN.bank) * 0.36 : 0) + 0.05 * ez, this.hy, -this.flz * 0.25 + lean * 0.12);
    b.hips.quaternion.setFromEuler(_E.set(-lean * tip + pitch + this.flz * 0.5, pel + C.twist * 0.25, bank * (RN ? 0.62 : 0.5) + (tn ? lerp(Math.cos(ph) * 0.04, tn.drop, rk) : Math.cos(ph) * 0.04 * sat(v)) + this.flx * -0.4 + 0.085 * ez, 'YXZ'));
    /* a glider banks about its own length, a wing dipping into the turn, and the trunk curves into it a little; level, it
       rocks a hair from side to side */
    const roll = air ? (air.roll + Math.sin(this.t * 0.7 + 1.3) * 0.03) * gl * (1 - (s.hover || 0)) /* upright, its own length is no way to bank */ : 0;
    if (gl > 0.001) b.hips.quaternion.multiply(_q.setFromAxisAngle(_y.set(0, 1, 0), roll));
    b.spine.quaternion.setFromEuler(_E.set(-lean * bend - C.curl + this.flz * 0.7 + breath, tru + C.twist * 0.35, C.bend * 0.5 + bank * 0.3 - this.flx * 0.6 - roll * 0.14 - 0.05 * ez, 'YXZ'));
    b.chest.quaternion.setFromEuler(_E.set(-lean * bend - C.curl + this.flz * 0.6 - breath, tru + C.twist * 0.4, C.bend * 0.5 + bank * 0.2 - this.flx * 0.5 - roll * 0.14 - 0.085 * ez, 'YXZ'));
    if (air) air.trunk(this, gl);
    // the head keeps level, and turns to what it is looking at
    let ly = 0, lp = 0;
    if (s.look && mode !== 'dead') {
      b.head.getWorldPosition(_p); const dx = s.look.x - _p.x, dy = s.look.y - _p.y, dz = s.look.z - _p.z, dh = Math.hypot(dx, dz);
      ly = clamp(angDelta(s.yaw, Math.atan2(-dx, -dz)), -1.15, 1.15); lp = clamp(Math.atan2(dy, dh), -0.5, 0.5);
    }
    /* a glider looks into its turn */
    if (gl > 0.001) { const V = s.hover || 0; ly = clamp(ly + clamp(this.yawRate * 0.3, -0.45, 0.45) * gl * (1 - V), -1.15, 1.15); if (!s.look && s.gazeYaw !== undefined) { ly = lerp(ly, clamp(s.gazeYaw, -1.1, 1.1), gl * V); lp = lerp(lp, clamp(s.gazePitch, -0.45, 0.35), gl * V); } }
    if (RN && !s.look) ly = clamp(ly - RN.ds * 0.1 * Math.max(rk, 0.4), -0.8, 0.8);   /* one who turns looks first where they are going */ const still = tn ? -tn.back * rk * 0.5 : 0;
    this.hyaw = damp(this.hyaw || 0, ly, RN && !s.look ? 14 : 7, dt); this.hpitch = damp(this.hpitch || 0, lp, 7, dt);
    b.neck.quaternion.setFromEuler(_E.set(lean * 0.3 - C.curl * 0.7 + this.hpitch * 0.4 + C.head * 0.5, this.hyaw * 0.4 - C.twist * 0.4 + still, 0, 'YXZ'));
    b.head.quaternion.setFromEuler(_E.set(lean * 0.3 - C.curl * 0.5 + this.hpitch * 0.6 + C.head * 0.5, this.hyaw * 0.6 - C.twist * 0.35 + still, -bank * (RN ? 0.8 : 0.4), 'YXZ'));
    if (air) air.head(this, gl);
    root.updateMatrixWorld(true);
    _p.setFromMatrixPosition(b.armR.matrixWorld).add(_t.setFromMatrixPosition(b.armL.matrixWorld)).multiplyScalar(0.5); root.worldToLocal(_p);
    this.shd.set(0, _p.y - SHOULDER_Y, _p.z - SHOULDER_Z);
    this.cm.copy(root.matrixWorld).invert().multiply(b.chest.matrixWorld);
    b.hips.matrixWorld.decompose(_p, _qh, _s); b.chest.matrixWorld.decompose(_p, _qc, _s);

    // ---- legs
    const fmat = this.fspace ? b.hips.matrixWorld : root.matrixWorld;
    _pole.set(0, 0.25, -1).applyQuaternion(_qh);
    for (let i = 0; i < 2; i++) {
      const f = this.feet[i], R = i === 0, thigh = R ? b.thighR : b.thighL, shin = R ? b.shinR : b.shinL, foot = R ? b.footR : b.footL;
      _hip.setFromMatrixPosition(thigh.matrixWorld);
      _t.set(f.pos.x, f.pos.y + (ANKLE + Math.max(0, -f.pitch) * 0.1) * sc, f.pos.z);
      if (f.ak > 0.002) _t.lerp(f.an, f.ak);
      if (this.fw > 0.001) {
        _p.copy(R ? this.f0 : this.f1).applyMatrix4(fmat);
        _t.lerp(_p, this.fw);
        if (this.fw > 0.5) { f.pos.set(_p.x, zone.groundAt(_p.x, _p.z, s.y + 0.5), _p.z); f.sw = -1; f.yaw = s.yaw; f.lift = 0; }
      }
      /* seated, the knee is up over the foot and a little out, where a knee bent forward from a seat on the ground
         has nowhere to go (the foot is straight ahead of the hip, and forward is no way to bend) */
      if (this.spole > 0.001) { _kp.set(SIT.knee[0] * (R ? 1 : -1), SIT.knee[1], SIT.knee[2]).applyQuaternion(root.quaternion).lerp(_pole, 1 - this.spole);
        ik2(_hip, _t, THIGH * sc, SHIN * sc, _kp, _kp, _qa, _qb); }
      else ik2(_hip, _t, THIGH * sc, SHIN * sc, _pole, _pole, _qa, _qb);
      (R ? _legR : _legL).set(_hip.x, _hip.y, _hip.z, _mid.x, _mid.y, _mid.z);
      thigh.quaternion.copy(_qh).invert().multiply(_qa);
      shin.quaternion.copy(_qa).invert().multiply(_qb);
      _qf.setFromEuler(_E.set(f.pitch, f.yaw + (sk8 && this.toes ? this.toes[i] * this.fw : 0), 0, 'YXZ'));
      if (this.fw > 0.001 && !sk8) _qf.slerp(_qb, this.fw * 0.85);
      foot.quaternion.copy(_qb).invert().multiply(_qf); if (air) air.foot(foot, i, gl);
    }
    // ---- arms
    const face = this.item && this.inHand && C.fk < 0.01 ? faced(this.item) : 0, act = face && s.action && s.action.def ? s.action : null, own = act ? swungAbout(act, this.axis || (this.axis = new V3())) : 0;
    const rl = face && (act || this.fist && this.fist.on) ? this.fist || (this.fist = newRoll()) : null; if (!rl && this.fist) this.fist.on = false;
    _qr.setFromAxisAngle(_y.set(0, 1, 0), s.yaw);
    /* hands with nothing in them (emptyhand.js; Session 4204): how far what is worn holds each arm off, what one hand in the other asks, and how far each is turned in and dropped as it hangs */
    const mine = this.own, calm = mode === 'move' && !air ? 1 - rk : 0, upright = !s.rest && calm > 0 && this.hy > HIPY - 0.2, cut = calm > 0 ? cutOf(this.rig) : null;
    if (this.lap > 0.98 && Math.abs(this.hy - (this.lapY || 0)) < 0.002) { const o = lapOf(this.rig, [_legR, _legL], sc); if (o) this.laid = o; } this.lapY = this.hy;
    const jn = P.join ? 1 : 0; if (jn) this.joins = P.join; this.jn = damp(this.jn, jn, 9, dt); const jk = this.jn > 0.004 && (this.joins > 2 ? this.laid && this.laid.lap[0] > 0 : cut) ? joinAt(this.joins, cut, this.laid && this.laid.lap, 0.97) : null;
    for (let i = 0; i < 2; i++) {
      const R = i === 0, arm = R ? b.armR : b.armL, fore = R ? b.foreR : b.foreL, hand = R ? b.handR : b.handL, w = R ? C.rw : C.lw, sd = R ? 1 : -1;
      /* gliding, the arm on the inside of a bank is swept back and the other a little forward, and each drifts */
      const sweep = gl > 0.001 ? (R ? -roll * (roll > 0 ? 0.22 : 0.1) : roll * (roll < 0 ? 0.22 : 0.1)) + Math.sin(this.t * 1.9 + (R ? 0 : 2.4)) * 0.04 * gl : 0;
      const busy = R ? !!this.item && this.inHand && !bow : !!this.shield || torch || (bow && this.inHand), eb = R ? C.eR : C.eL, loose = busy ? 0 : calm;
      this.wide[i] = damp(this.wide[i], cut && upright && !busy ? lerp(cut.hang[i], cut.swing[i], sat(v)) * sat(1.6 - eb) : 0, 6, dt);
      arm.quaternion.setFromEuler(_E.set((R ? C.aR : C.aL) + mine.sw[i] * loose, 0, sd * (Math.max(C.ab, this.wide[i]) + mine.ab[i] * loose + sweep), 'XYZ'));
      const turn = (HAND.roll + mine.roll[i]) * loose; fore.quaternion.setFromEuler(_E.set(eb + mine.el[i] * loose, sd * turn * 0.5, 0, 'XYZ'));
      hand.quaternion.setFromEuler(_E.set(0, sd * turn * 0.5, -sd * (HAND.drop + mine.drop[i]) * loose, 'XYZ')); if (air) air.arm(arm, fore, hand, i, gl, s.hover || 0);
      const kn = Math.max(this.lap, R ? C.kr : C.kl), e = busy ? 0 : R ? C.er : C.el; if (kn > 0.004) this._onThigh(R, arm, fore, hand, kn, sc);
      this._fingers(R, busy ? 0 : 1 - w * (1 - e), lerp(lerp(easyCurl(mine, i, this.t), 0.15, kn), (R ? C.cr : C.cl) + mine.curl[i] * 0.5, w), lerp(0.06, -0.3, Math.max(kn * (1 - w), this.jn)));
      if (w < 0.002) continue;
      _hip.setFromMatrixPosition(arm.matrixWorld);
      _t.copy(R ? C.rh : C.lh); if (e > 0.01 && cut && upright) { _x.copy(_t); outOf(cut, _x); _t.lerp(_x, e); } if (jk) _t.lerp(jk.at[i], this.jn); if (this.sk > 0.001) _t.addScaledVector(this.shd, this.sk); _t.applyMatrix4(root.matrixWorld);
      _pole.set(0.45 * sd, -0.62, 0.62);
      if (this.epole * sd > 0) _pole.lerp(_y.set(0.95 * sd, -0.5, 0.2), Math.abs(this.epole));
      /* seated with the forearms across the knees, the elbow is out over its own knee, the crook of it on the knee's top */
      if (this.spole > 0.001) _pole.lerp(_y.set(SIT.pole[0] * sd, SIT.pole[1], SIT.pole[2]), this.spole);
      _pole.applyQuaternion(_qr);
      if (this.clear) this.clear(this, R, _hip, _t, _pole, C, _qr, dt);   /* a body broader than the poses were made for carries its arms clear of itself (actors/chief.js; Session 3537) */
      _face.copy(_pole).negate();
      ik2(_hip, _t, ARM * sc, FORE * sc, _pole, _face, _qa, _qb);
      _fd.copy(_l);
      if (R) {
        // the blade points where the move says; the fingers lie along the forearm as near as that allows
        _bd.copy(C.rd).normalize().applyQuaternion(_qr);
        _y.copy(_fd).addScaledVector(_bd, -_fd.dot(_bd));
        if (_y.lengthSq() < 0.03) _y.set(0, -1, 0).addScaledVector(_bd, _bd.y);
        _y.normalize();
        /* a hammer's face goes first, whatever the forearm would have (actors/hammering.js) */
        if (C.fk > 0.002) { _d.copy(C.face).applyQuaternion(_qr); _d.addScaledVector(_bd, -_d.dot(_bd)); if (_d.lengthSq() > 1e-4) _y.lerp(_d.normalize(), Math.min(1, C.fk)).normalize(); }
        _y.negate(); _z.copy(_bd).negate(); _x.crossVectors(_y, _z);
        _qf.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
        /* in a blow the face goes first: the hand is turned about the haft, and the wrist goes round with it, so that the haft lies where it lay (actors/facefirst.js; Session 4019) */
        if (rl) {
          _y.negate(); _qi.copy(_qr).invert(); const k = rolled(rl, act, own, this.axis, _d.copy(_y).applyQuaternion(_qi), _e.copy(_bd).applyQuaternion(_qi), face, dt);
          if (rl.on) {
            _p.set(0, -0.075, -0.005).applyQuaternion(_qf); let h = clamp(k, -MOST, MOST); /* (the wrist gives so much, and no more than leaves the hand within the arm's reach; the haft turns in the fist for the rest) */
            _cp.copy(_mid).addScaledVector(_l, FORE * sc).sub(_hip); const far = Math.max((ARM + FORE) * 0.997 * sc, _cp.length()) + 0.003, out = (q) => _e.copy(_p).applyAxisAngle(_bd, q).multiplyScalar(-sc).addScaledVector(_p, sc).add(_cp).length() > far;
            if (out(h)) { let a = 0; for (let n = 0, st = h / 2; n < 8; n++, st /= 2) if (!out(a + st)) a += st; h = a; }
            const g = gripped(rl, h, dt); h = k - g;
            this.item.quaternion.premultiply(_q.setFromAxisAngle(_z.set(0, 0, -1), g)); _q.setFromAxisAngle(_bd, h); _qf.premultiply(_q);
            _p.sub(_e.set(0, -0.075, -0.005).applyQuaternion(_qf)).multiplyScalar(sc); _t.copy(_mid).addScaledVector(_l, FORE * sc).add(_p); ik2(_hip, _t, ARM * sc, FORE * sc, _pole, _face, _qa, _qb);
          }
        }
        if (tn && great && this.inHand && C.lw > 0.5) { this.haft = (this.haft || new V3()).set(0, -0.075, -0.005).applyQuaternion(_qf).multiplyScalar(sc).add(_mid).addScaledVector(_l, FORE * sc).addScaledVector(_bd, -0.21 * sc); this.along = (this.along || new V3()).copy(_bd); this.onHaft = rk; } else this.onHaft = 0;
      } else if (this.onHaft > 0) {
        /* running with a great blade, the left hand is on the grip where the grip is, and shut round it (Session 4094) */
        const k = this.onHaft; for (let n = 0; n < 2; n++) { _e.copy(this.haft).addScaledVector(_l, -0.075 * sc); _t.lerp(_e, n ? 1 : k); ik2(_hip, _t, ARM * sc, FORE * sc, _pole, _face, _qa, _qb); }
        _y.copy(_l).addScaledVector(this.along, -_l.dot(this.along)); if (_y.lengthSq() > 0.05) { _y.normalize().negate(); _z.copy(this.along).negate(); _x.crossVectors(_y, _z); _qf.copy(_qb).slerp(_q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)), k); } else _qf.copy(_qb);
      } else _qf.copy(_qb);
      if (e > 0.002) { _hq.copy(_qb); layBare(R, _fd, _x.copy(R ? C.pr : C.pl).applyQuaternion(_qr), _hq, _cq); _qb.slerp(_hq, e); _qf.slerp(_cq, e); }
      if (jk) { _hq.copy(_qb); _e.copy(jk.f[i]).applyQuaternion(_qr); layBare(R, _fd, _x.copy(jk.n[i]).applyQuaternion(_qr), _hq, _cq, _e); _qb.slerp(_hq, this.jn); _qf.slerp(_cq, this.jn); }
      _q.copy(_qc).invert().multiply(_qa); arm.quaternion.slerp(_q, w);
      _q.copy(_qa).invert().multiply(_qb); fore.quaternion.slerp(_q, w);
      _q.copy(_qb).invert().multiply(_qf); hand.quaternion.slerp(_q, w);
    }
    if (C.foldR > 0.002 || C.foldL > 0.002) this._fold(C, sc); else if (this.curls) { this.curls = false; const F = this.rig.person && this.rig.person.fig && this.rig.person.fig.F; if (F && F.curl) F.curl.Rx = F.curl.Lx = F.curl.Rt = F.curl.Lt = undefined; }
    /* an empty hand is half shut in a run (Session 4094) */
    if (rk > 0.05 || this.fists) { const F = this.rig.person && this.rig.person.fig && this.rig.person.fig.F || this.rig, on = rk > 0.05 && C.foldR < 0.01 && C.foldL < 0.01; if (F && F.curl && (on || this.fists)) { this.fists = on; const R = on && !(this.item && this.inHand && !bow) && C.rw < 0.4, L = on && !this.shield && !this.torch && !(bow && this.inHand) && C.lw < 0.4, two = on && great && this.inHand && C.lw > 0.6; F.curl.Rx = R ? 0.62 * rk : undefined; F.curl.Rt = R ? 0.45 * rk : undefined; F.curl.Lx = two ? 1 : L ? 0.62 * rk : undefined; F.curl.Lt = L ? 0.45 * rk : undefined; } }
    b.armR.updateMatrixWorld(true); b.armL.updateMatrixWorld(true); b.thighR.updateMatrixWorld(true); b.thighL.updateMatrixWorld(true);
    /* swimming, and for a moment after it (actors/underwater-pose.js; Session 3648) */
    if (this.flow) { if (wet) swimBody(this, dt, s); if (this.flow.step(this, dt, wet, !!s.action || s.block || mode === 'roll' || mode === 'stagger', !s.action && (mode === 'air' || mode === 'glide'))) this.flow = null; }
    /* and climbing (actors/climb.js; Session 3905) */
    if ((s.climb || s.gesture === 'mantle' || this.clb) && climbBody(this, dt, s)) { b.hips.matrixWorld.decompose(_p, _qh, _s); b.chest.matrixWorld.decompose(_p, _qc, _s); }
    if (bow && this.inHand) this._bow(dt, s);
    if (this.item) this._carry(bow, dt, s);
    /* the torch stands upright in the fist, leaning a little ahead, and goes over with the body when the body does */
    if (torch) { _bd.set(0, 1, -0.16).normalize().applyQuaternion(_qh); _q.setFromUnitVectors(_z.set(0, 0, -1), _bd); b.handL.getWorldQuaternion(_qi); this.torch.quaternion.copy(_qi).invert().multiply(_q); this._belt(); }

    if (this.shield) this._shield(dt, s);

    this.lastMode = mode; this.lastGesture = s.gesture;
  }
  /* one foot of a run, `p` of the way through its own round (actors/stride.js; Session 4094). In the air its ankle is where the leg's joints put it; down, it does not move until it leaves */
  _runFoot(RN, i, f, p, duty, T, s, zone, v, dt) {
    const sc = this.scale, q = RN.foot[i], ch = RN.rush || RN.last, was = f.ak; f.ak = ch ? 1 : f.rn || f.sw < 0 ? Math.max(RN.k, f.ak) : RN.k;   /* (in a charge, and for its last step, the feet are the run's from the first) */
    let up = p >= duty; if (!up && f.rn && f.sw >= 0 && (p > duty * 0.6 || (ch && q.left < duty && p >= q.left))) up = true;   /* (it was let go of early, and its round has not come about yet) */
    if (!up && f.sw < 0) { const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), x = f.pos.x - s.x, z = f.pos.z - s.z, lat = (x * cy - z * sy) * f.side; if (p > duty * 0.25 && (lat < -0.09 * sc || x * x + z * z > (0.8 * sc) ** 2)) up = true; }   /* turned off it, or left behind: it does not stay to be crossed */
    if (ch && !up && f.sw < 0 && p < duty * 0.6) { RN.ankle(f, sc, _t); const y = s.y + (this.hy - 0.04) * sc - _t.y; if ((_t.x - s.x) ** 2 + (_t.z - s.z) ** 2 + y * y > ((THIGH + SHIN) * sc) ** 2) up = true; }   /* (and a blow's step may have left it further off than the leg is long) */
    if (up && !f.rn && f.sw < 0 && p > 0.78) up = false;   /* too late in its round to be swung in what is left of it: it goes with the next */
    if (up) {
      const p0 = f.rn ? q.left : (q.left = p); const u = sat((p - p0) / (1 - p0));
      if (!f.rn) { f.rn = true; if (ch) q.from.copy(f.pos).setY(f.pos.y + ANKLE * sc).lerp(f.an, was); else if (f.sw >= 0 || f.ak < 0.5) q.from.copy(f.pos).setY(f.pos.y + ANKLE * sc); else q.from.copy(f.an); q.from.x -= s.x; q.from.y -= s.y; q.from.z -= s.z; f.fromPitch = f.pitch; f.fromYaw = f.yaw; }
      RN.swing(this, i, f, u, s, zone, (1 - p) * T); RN.clear(this, i, s, sc, dt); f.sw = u; f.an.copy(q.an); f.pos.set(q.an.x, zone.groundAt(q.an.x, q.an.z, s.y + 0.5), q.an.z); f.lift = Math.max(0.05 * sc, q.an.y - ANKLE * sc - f.pos.y); f.pos.y += f.lift;
      f.yaw = lerpAng(f.fromYaw, s.yaw, smooth(0, 0.6, u)); f.pitch = q.pf; return true;
    }
    if (f.sw >= 0) { f.sw = -1; f.rn = false; f.lift = 0; f.pos.y = zone.groundAt(f.pos.x, f.pos.z, s.y + 0.5); if (this.onStep) this.onStep(i, f.pos, v); }
    f.pitch = RN.down(p / duty); const d = angDelta(f.yaw, s.yaw); if (Math.abs(d) > 0.55) f.yaw += d - Math.sign(d) * 0.55;   /* (it turns on its ball, and does not slide) */
    RN.ankle(f, sc, f.an); return true;
  }
  /* Arms folded, or a body held (`folded`, `clutched`; Session 3983). All in the chest's own frame: x to the right, y up, z behind. The left forearm lies along the ribs and the right over it and higher;
     the elbows hang. A hand that holds is put where the arm it holds is: its palm a sleeve's thickness off the middle of that arm, its fingers going round the outside of it */
  _fold(C, sc) {
    const b = this.b, g = girthOf(this.rig), W = FOLDS, hold = (C.foldR < 0.5 ? 1 : 0), cut = C.tuck > 0.5 && !hold ? cutOf(this.rig) : null, low = !!cut && g.chest > FUR /* (a fur or a cape hangs over the arms he would take hold of: they are folded under its edge and before it; Session 4204) */, deep = cut ? before(cut) : 0, breast = Math.max(g.chest, Math.min(deep, FUR + 0.01)); W.qc.copy(_qc); W.qi.copy(_qc).invert();
    const at = (v, o) => o.copy(v).applyQuaternion(W.qi).multiplyScalar(1 / sc), SR = at(_hip.setFromMatrixPosition(b.armR.matrixWorld), W.sr), SL = at(_hip.setFromMatrixPosition(b.armL.matrixWorld), W.sl);
    W.mid.addVectors(SR, SL).multiplyScalar(0.5); SR.sub(W.mid); SL.sub(W.mid);
    const solve = (R, w, pole) => { ik2(R ? SR : SL, w, ARM, FORE, pole, _face.copy(pole).negate(), W.qa[R ? 0 : 1], W.qb[R ? 0 : 1]); (R ? W.er : W.el).copy(_mid); };
    /* where a hand is that holds the other arm at `u` of the way to its elbow: its fingers' way into `f`, its wrist into `w` */
    const grip = (R, u, w, f) => {
      const sd = R ? 1 : -1, S = R ? SL : SR, E = R ? W.el : W.er; W.ax.subVectors(E, S).normalize(); w.copy(S).addScaledVector(W.ax, ARM * u);
      f.set(-0.9 * sd, 0.12, 0.42); f.addScaledVector(W.ax, -f.dot(W.ax)).normalize(); W.n.crossVectors(f, W.ax).multiplyScalar(R ? -1 : 1).normalize(); if (W.n.z > 0) W.n.negate();
      w.addScaledVector(W.n, g.arm + 0.004).addScaledVector(f, -0.092);
    };
    const arms = () => {
      if (low) {
        W.wl.set(0, -0.3, -(deep + 0.03)); W.fl.set(0.97, 0.16, 0.16).normalize(); solve(false, W.wl, W.pl.set(-0.75, -0.62, 0.1).normalize());
        W.wr.set(0.035, -0.255, -(deep + 0.05 + g.fore * 1.7)); W.fr.copy(W.el).lerp(W.wl, 0.35).sub(W.wr); W.fr.z -= g.fore; W.fr.normalize(); solve(true, W.wr, W.pr.set(0.75, -0.62, 0.1).normalize()); return;
      }
      if (C.tuck > 0.5) { const big = Math.max(0, breast - 0.125); /* (a deep chest stands the hand out before the arm it is behind: it goes in sooner and higher) */ W.wl.set(-1.1 * big, -0.262 + 0.9 * big, -(breast + 0.03)); W.fl.set(0.8, 0.5, 0.3).normalize(); W.pl.set(-0.62, -0.78, 0.1); }
      else { grip(false, hold ? 0.72 : 0.62, W.wl, W.fl); W.pl.set(-0.62, -0.72, -0.1); if (!hold) W.wl.y -= 0.02; W.wl.z = Math.min(W.wl.z, -(g.chest + g.fore * 0.8)); }
      solve(false, W.wl, W.pl.normalize());
      if (hold) return; W.pr.set(0.5, -0.5, -0.8).normalize();   /* (forward of the ribs, which leaves the left hand room under it; Session 4204) */
      /* the right hand as low on the arm as lets one forearm clear the other, over it or before it */
      const u0 = C.tuck > 0.5 ? 0.78 : 0.6; for (let q0 = 0; q0 < 6; q0++) { grip(true, u0 - 0.04 * q0, W.wr, W.fr); solve(true, W.wr, W.pr); let d = 9; for (let q = 0; q <= 8; q++) { _x.lerpVectors(W.er, W.wr, q / 8); _y.subVectors(W.wl, W.el); const t = sat(_z.subVectors(_x, W.el).dot(_y) / _y.lengthSq()); d = Math.min(d, _x.distanceTo(_y.multiplyScalar(t).add(W.el))); } if (d >= g.fore * 1.45) break; }
    };
    if (hold) { W.er.setFromMatrixPosition((b.foreR.updateWorldMatrix(true, false), b.foreR.matrixWorld)); at(W.er, W.er).sub(W.mid); } else W.er.copy(SR).add(_y.set(0.02, -0.26, -0.1));
    arms(); arms();
    for (const R of [true, false]) {
      const k = R ? C.foldR : C.foldL; if (k < 0.002) continue; const i = R ? 0 : 1, arm = R ? b.armR : b.armL, fore = R ? b.foreR : b.foreL, hand = R ? b.handR : b.handL, f = R ? W.fr : W.fl, qa = W.qa[i], qb = W.qb[i];
      /* the forefinger's side up along the arm that is held; and a hand's own frame from the two */
      _bd.copy(low ? _x.set(0, 1, -0.1) : C.tuck > 0.5 && !R ? _x.set(-0.6, 1, -0.1) : W.up.subVectors(R ? SL : SR, R ? W.el : W.er)).normalize(); _bd.addScaledVector(f, -_bd.dot(f)).normalize(); _y.copy(f).negate(); _z.copy(_bd).negate(); _x.crossVectors(_y, _z); _qf.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
      /* (the forearm goes a part of the way over with the hand) */
      _fd.set(0, -1, 0).applyQuaternion(qb); aim(_qi, _fd, _bd); qb.slerp(_qi, 0.5);
      /* the upper arm turns on itself as little as may be: a sleeve turned round at the shoulder comes up through a cape (tools/cloth.mjs) */
      _fd.set(0, -1, 0).applyQuaternion(qa); qa.slerp(_q.setFromUnitVectors(_x.set(0, -1, 0), _fd), R ? 0.8 : 0.6);   /* (more of it on the raised arm: a cape's edge breaks open over the shoulder otherwise) */
      arm.quaternion.slerp(qa, k); fore.quaternion.slerp(_q.copy(qa).invert().multiply(qb), k); hand.quaternion.slerp(_q.copy(qb).invert().multiply(_qf), k);
    }
    /* its fingers, round the sleeve */
    const F = this.rig.person && this.rig.person.fig && this.rig.person.fig.F; if (F && F.curl) { this.curls = true; const c = clamp(0.0165 / g.arm, 0.16, 0.42); F.curl.Rx = C.foldR > 0.4 ? c : undefined; F.curl.Rt = low ? 0.9 : -0.2; F.curl.Lt = low ? 0.4 : C.tuck > 0.5 ? 0.1 : -0.2; F.curl.Lx = C.foldL > 0.4 ? (C.tuck > 0.5 ? (low ? 0.25 : 0.06) : c) : undefined; }
  }
  /* how far shut an empty hand is, where the near body is there to show it: `k`, how far it is empty (figure.js) */
  _fingers(R, k, c, t) { const q = this.rig.person, F = q ? q.near && q.fig && q.fig.F : this.rig; if (!F || !F.curl) return; F.curl[R ? 'Re' : 'Le'] = k; F.curl[R ? 'Rc' : 'Lc'] = c; F.curl[R ? 'Rh' : 'Lh'] = t; }
  /* a hand laid on the thigh under it, `k` of the way: the wrist over the middle of it, the fingers along it and a little in, the palm down, the elbow behind and out. Where the thigh is,
     is asked of the leg as it lies this frame, so it is right on any seat; how thick, of the body (`bulk`) and of a plate on it */
  _onThigh(R, arm, fore, hand, k, sc) {
    const L = R ? _legR : _legL, sd = R ? 1 : -1, kk = ((this.rig.spec && this.rig.spec.bulk) || 1) * (1 + 0.3 * ((this.rig.spec && this.rig.spec.mass) || 0)); _hip.setFromMatrixPosition(arm.matrixWorld);
    const up = this.up[R ? 0 : 1], q = this.laid && this.laid.up[R ? 0 : 1]; for (let j = 0; j < 2; j++) up[j] = damp(up[j], q ? q[j] + LAP.lie : 0, 8, 1 / 60);   /* (what lies over the leg, as it was measured: a skirt, an apron, a coat's skirts; Session 4204) */
    _pa.set(L.kx - L.hx, L.ky - L.hy, L.kz - L.hz).normalize(); _pn.set(0, 1, 0).addScaledVector(_pa, -_pa.y).normalize(); _pi.crossVectors(_pn, _pa).multiplyScalar(sd);   /* along the thigh, up off it, and in toward the other */
    _t.set(L.hx + (L.kx - L.hx) * LAP.at, L.hy + (L.ky - L.hy) * LAP.at, L.hz + (L.kz - L.hz) * LAP.at).addScaledVector(_pn, (Math.max(LAP.off * kk, up[0]) + ((R ? this.upR : this.upL) || 0)) * sc)   /* (`upR`, `upL`: what lies under a hand, a loaf or a book) */
     .addScaledVector(_pi, -0.012 * sc);
    _pole.set(LAP.pole[0] * sd, LAP.pole[1], LAP.pole[2]).applyQuaternion(_qr); _face.copy(_pole).negate(); ik2(_hip, _t, ARM * sc, FORE * sc, _pole, _face, _qa, _qb);
    /* the forearm goes half of the way over with the hand, as one does */
    _fd.copy(_l); aim(_qi, _fd, _pi); _qb.slerp(_qi, 0.6);
    _bd.copy(_pa).addScaledVector(_pi, 0.22).addScaledVector(_pn, clamp((up[1] - up[0]) / 0.13, -0.35, 0.3)).normalize(); const c = _bd.dot(_fd); if (c < LAP.wrist) _bd.lerp(_fd, sat((LAP.wrist - c) / (1 - c + 1e-4))).normalize();   /* (a wrist gives so far and no further) */
    _y.copy(_bd).negate(); _z.copy(_pi).negate().addScaledVector(_y, _pi.dot(_y)).normalize(); _x.crossVectors(_y, _z); _qf.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
    _q.copy(_qc).invert().multiply(_qa); arm.quaternion.slerp(_q, k); _q.copy(_qa).invert().multiply(_qb); fore.quaternion.slerp(_q, k); _q.copy(_qb).invert().multiply(_qf); hand.quaternion.slerp(_q, k);
  }
  /* a torch, while its bearer climbs, is stuck in the belt behind the left hip, burning, its head out from the shoulder (Session 3905) */
  _belt() {
    const e = smooth(0, 1, this.stow || 0), t = this.torch; if (e <= 0) { t.position.set(0, -0.075, -0.005); return; }
    this.b.handL.worldToLocal(_p.set(-0.2, 0.12, 0.13).applyMatrix4(this.b.hips.matrixWorld)); t.position.set(0, -0.075, -0.005).lerp(_p, e);
    _bd.set(-0.5, 0.8, 0.42).normalize().applyQuaternion(_qr); _q.setFromUnitVectors(_z.set(0, 0, -1), _bd); this.b.handL.getWorldQuaternion(_qi); t.quaternion.slerp(_qi.invert().multiply(_q), e);
  }
  // A shield shows its face where it is told to, whatever the forearm behind it is doing (his note of 18 Dec 2026: it
  // "doesn't rotate forward to face the attacker, it just awkwardly slides in front"). It was fixed to the forearm, so
  // its face went wherever the forearm's roll took it: half forward on guard standing still, and turned inside out on
  // guard while stepping. Now its face is chosen: out to the left while the arm hangs, forward and left while it is
  // carried ready, and straight ahead on guard, turning from the one to the next as the arm comes up. It is held by a
  // grip behind its boss, before the fist. Carried, it turns with the chest; on guard it faces the way the body faces. Called at
  // the end of update, while _qc is the chest's turn and _qr the body's.
  _shield(dt, s) {
    const sh = this.shield, k = this.shk = damp(this.shk, s.block ? 1 : 0, 14, dt);
    _z.set(-1, 0, -0.1).lerp(_x.set(-0.6, 0.05, -0.8), sat(this.cur.lw)).lerp(_x.set(0.05, 0.12, -1), k).normalize();
    /* its own +X is its face, the side the boss stands proud of, and its own Y stands up */
    _x.copy(_z); _y.set(0, 1, 0).addScaledVector(_x, -_x.y).normalize(); _z.crossVectors(_x, _y);
    _qf.copy(_qc).slerp(_qr, k).multiply(_q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)));
    this.b.foreL.getWorldQuaternion(_qi).invert(); sh.quaternion.copy(_qi).multiply(_qf);
    /* held by a grip behind the boss: its middle is before the fist, far enough off that the fist does not come through */
    sh.position.set(0, -0.3, 0).addScaledVector(_p.set(1, 0, 0).applyQuaternion(sh.quaternion), 0.09);
    /* climbing, it is slung on the back (Session 3905) */
    const slung = Math.max(this.stow, this.sling || 0) /* (`sling`: both hands are at some work; world/hull.js, Session 3973) */; if (slung > 0) { const e = smooth(0, 1, slung); this.b.foreL.worldToLocal(_p.set(0, 0.0, 0.24).applyMatrix4(this.b.chest.matrixWorld)); sh.position.lerp(_p, e); sh.quaternion.slerp(_q.copy(_qi).multiply(_qc).multiply(_qa.setFromAxisAngle(_y.set(0, 1, 0), -Math.PI / 2)), e); }
    /* seated at a rest it is laid by, flat on the ground at the left hand, its face up (Session 3872: it stood on the sitter's shin, and lay over a sleeper's face); abed it is put away */
    const r = s.rest, by = r ? r.kind === 'lie' ? 1 : smooth(0.25, 0.8, r.k) : 0; sh.visible = !(r && r.kind === 'lie');
    if (by > 0 && sh.visible) { this.b.foreL.worldToLocal(_p.set(-0.78, 0.09, 0.12).applyMatrix4(this.rig.root.matrixWorld)); sh.position.lerp(_p, by); _q.setFromAxisAngle(_y.set(0, 0, 1), Math.PI / 2); sh.quaternion.slerp(_qi.multiply(_qr).multiply(_q), by); }
  }
  // The bow turns in the hand to what the hand is doing: upright and a little canted along the shot, across the body on
  // guard, low and level when carried. The string follows the drawing hand until the arrow leaves it. Called at the end
  // of update, while _qr is still the body's turn.
  _bow(dt, s) {
    const it = this.item, u = it.userData, wet = s.strike && s.strike.def && s.strike.def.shot ? s.strike : null /* drawn under water (Session 3920) */, A = wet || s.action, shot = !!(A && A.def && A.def.shot), a = wet ? Math.asin(wet.dir.y) : s.aim || 0;
    /* in the body's space: _z is the bow's back, toward the archer, and _y the way its stave runs */
    if (shot) { _z.set(0, -Math.sin(a), Math.cos(a)); _y.set(0.2, 1, 0); } else if (s.block) { _z.set(0.1, -0.3, 1); _y.set(1, 0.45, 0); } else { _z.set(0.55, 0.8, 0.1); _y.set(0, 0.28, -1); }
    _z.normalize(); _x.crossVectors(_y, _z).normalize(); _y.crossVectors(_z, _x); _q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
    if (!this.bowQ) this.bowQ = _q.clone(); else this.bowQ.slerp(_q, 1 - Math.exp(-(shot ? 22 : 10) * dt));
    this.b.handL.getWorldQuaternion(_qi); it.quaternion.copy(_qi).invert().multiply(_qr).multiply(this.bowQ);
    const on = shot && !A.fired; let pull = u.back;
    if (on) { it.updateWorldMatrix(true, false); _p.set(0, -0.07, 0).applyMatrix4(this.b.handR.matrixWorld); it.worldToLocal(_p); pull = clamp(_p.z, u.back, 0.8); }
    u.pull = on ? pull : damp(u.pull, u.back, 60, dt);
    const g = u.string.geometry.attributes.position; g.setZ(1, u.pull); g.needsUpdate = true;
    u.nocked.visible = on; if (on) u.nocked.position.set(0.016, 0.012, u.pull - u.nocked.userData.len);
  }
}
