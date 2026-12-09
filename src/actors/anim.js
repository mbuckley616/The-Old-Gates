/* global THREE */
// How a person moves, with no stored clips: feet that plant where the body is going and legs solved to reach them,
// a spine that leans and counter-turns, arms that swing or are solved to a hand target, and moves given as a few keys
// of where the hand is and where the blade points.
import { clamp, lerp, damp, smooth, angDelta, TAU, sat } from '../core/util.js';
import { World } from '../world/collide.js';

const V3 = THREE.Vector3, QT = THREE.Quaternion;
const _d = new V3(), _e = new V3(), _u = new V3(), _l = new V3(), _x = new V3(), _y = new V3(), _z = new V3(), _mid = new V3();
const _p = new V3(), _s = new V3(), _t = new V3(), _hip = new V3(), _pole = new V3(), _face = new V3(), _fd = new V3(), _bd = new V3();
const _qh = new QT(), _qc = new QT(), _qa = new QT(), _qb = new QT(), _qf = new QT(), _q = new QT(), _qr = new QT(), _qi = new QT(), _ID = new QT();
const _m = new THREE.Matrix4(), _E = new THREE.Euler();
const ARM = 0.28, FORE = 0.26, THIGH = 0.43, SHIN = 0.425, ANKLE = 0.085, HIPY = 0.98;

// a turn whose -Y lies along dir and whose -Z leans toward face
function aim(out, dir, face) {
  _y.copy(dir).negate();
  _z.copy(face).negate().addScaledVector(_y, face.dot(_y));
  if (_z.lengthSq() < 1e-8) _z.set(_y.y, _y.z, _y.x).cross(_y);
  _z.normalize(); _x.crossVectors(_y, _z);
  return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}
// two bones of length a and b from root to target, bending toward pole; leaves the joint in _mid
function ik2(root, target, a, b, pole, face, qA, qB) {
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

const NUM = ['rw', 'lw', 'twist', 'lean', 'bend', 'crouch', 'curl', 'aR', 'aL', 'eR', 'eL', 'ab', 'spread', 'head'];
// turns a point about the line across the body at height `h`, upward by `a`
const tilt = (v, a, h) => { const y = v.y - h, z = v.z, c = Math.cos(a), sn = Math.sin(a); v.y = h + y * c - z * sn; v.z = y * sn + z * c; };
const mkPose = () => ({ rh: new V3(0.3, 1, -0.2), rd: new V3(0, 0, -1), lh: new V3(-0.3, 1, -0.2), rw: 0, lw: 0, twist: 0, lean: 0, bend: 0, crouch: 0, curl: 0, aR: 0, aL: 0, eR: 0.2, eL: 0.2, ab: 0.06, spread: 0, head: 0 });
const mkFoot = (side) => ({ side, pos: new V3(), from: new V3(), sw: -1, st: 0, yaw: 0, fromYaw: 0, pitch: 0, lift: 0 });

export class HumanAnim {
  constructor(rig, o = {}) {
    this.rig = rig; this.b = rig.bones; this.root = rig.root; this.scale = o.scale || 1;
    rig.root.scale.setScalar(this.scale);
    /* where its breath and its stride begin. The hands follow the breath and a blow follows the hands, so whoever can
       fight is given a stream of its own (o.r) and the same fight goes the same way twice */
    const r = o.r || Math.random;
    this.phase = r(); this.t = r() * 20; this.feet = [mkFoot(1), mkFoot(-1)];
    this.cur = mkPose(); this.tgt = mkPose(); this.pitch = 0; this.hipsY = HIPY; this.fw = 0; this.f0 = new V3(); this.f1 = new V3(); this.fspace = 0;
    this.flx = 0; this.flz = 0; this.flvx = 0; this.flvz = 0; this.hy = 0; this.hp = 0; this.yawRate = 0; this.lastYaw = null; this.acc = 0; this.lastV = 0;
    this.item = null; this.shield = null; this.torch = null; this.inHand = true; this.armed = 0; this.started = false; this.onStep = null;
    this.out = { twist: 0, lean: 0, crouch: 0 };
  }
  // what the right hand holds, and what the left: a shield on the forearm, or a torch in the fist
  hold(item, off) {
    if (this.item) this.item.parent?.remove(this.item);
    if (this.shield) this.shield.parent?.remove(this.shield);
    if (this.torch) this.torch.parent?.remove(this.torch);
    const lit = !!(off && off.userData.kind === 'torch'), shield = lit ? null : off || null;
    this.item = item || null; this.shield = shield; this.torch = lit ? off : null; this.inHand = null;
    if (item) this._place(true);
    if (shield) { this.b.foreL.add(shield); shield.position.set(-0.075, -0.13, 0); shield.rotation.set(0, 0, 0); }
    if (lit) { this.b.handL.add(off); off.position.set(0, -0.075, -0.005); }
  }
  // where a carried torch burns
  flame(out) { if (!this.torch) return false; this.torch.updateWorldMatrix(true, false); out.set(0, 0, -0.5).applyMatrix4(this.torch.matrixWorld); return true; }
  _place(hand) {
    if (!this.item || this.inHand === hand) return; this.inHand = hand; const it = this.item;
    /* a bow is carried in the left hand, where _bow turns it to what the hand is doing, and slung across the back */
    if (it.userData.bow) { if (hand) { this.b.handL.add(it); it.position.set(0, -0.075, -0.005); this.bowQ = null; } else { this.b.chest.add(it); it.position.set(0.03, 0.1, 0.135); it.quaternion.setFromEuler(_E.set(0, 0, 0.6, 'XYZ')); } return; }
    /* a staff is too long for the hip: it goes across the back, its head over the right shoulder */
    /* a two-hander goes across the back too, its hilt over the right shoulder */
    if (it.userData.great && !hand) { this.b.chest.add(it); it.position.set(0.2, 0.26, 0.16); it.quaternion.setFromUnitVectors(_x.set(0, 0, -1), _y.set(-0.5, -0.86, 0.06).normalize()); return; }
    if (it.userData.staff && !hand) { this.b.chest.add(it); it.position.set(0, -0.12, 0.16); it.quaternion.setFromUnitVectors(_x.set(0, 0, -1), _y.set(0.55, 0.82, 0.1).normalize()); return; }
    if (hand) { this.b.handR.add(it); it.position.set(0, -0.075, -0.005); it.quaternion.identity(); }
    else { this.b.hips.add(it); it.position.set(-0.18, 0.05, 0.03); it.quaternion.setFromUnitVectors(_x.set(0, 0, -1), _y.set(-0.12, -0.9, 0.42).normalize()); }
  }
  // a knock: the body gives way from a blow coming along (dx,dz) in the world, then springs back
  flinch(dx, dz, k = 1) { const sy = Math.sin(this.root.rotation.y), cy = Math.cos(this.root.rotation.y); this.flvx += (dx * cy - dz * sy) * 7 * k; this.flvz += (dx * sy + dz * cy) * 7 * k; }
  blade(base, tip) { if (!this.item) return false; this.item.updateWorldMatrix(true, false); base.set(0, 0, -0.14).applyMatrix4(this.item.matrixWorld); tip.set(0, 0, -(this.item.userData.len || 0.8)).applyMatrix4(this.item.matrixWorld); return true; }
  hand(side, out) { return out.setFromMatrixPosition((side > 0 ? this.b.handR : this.b.handL).matrixWorld); }
  head(out) { return out.setFromMatrixPosition(this.b.head.matrixWorld); }

  // s: { x,y,z,yaw, vx,vz,vy, mode:'move'|'air'|'roll'|'dead'|'stagger', u, armed, block, action:{keys,t,two}|null, look:V3|null, gesture, fall }
  update(dt, s) {
    const b = this.b, sc = this.scale, root = this.root, P = this.tgt, C = this.cur, zone = World.zone;
    this.t += dt;
    root.position.set(s.x, s.y, s.z); root.rotation.y = s.yaw;
    const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw);
    const v = Math.hypot(s.vx, s.vz) / sc, vf = (-s.vx * sy - s.vz * cy) / sc, vs = (s.vx * cy - s.vz * sy) / sc;
    if (this.lastYaw === null) this.lastYaw = s.yaw;
    if (dt > 0) { this.yawRate = damp(this.yawRate, angDelta(this.lastYaw, s.yaw) / dt, 10, dt); this.acc = damp(this.acc, (vf - this.lastV) / dt, 8, dt); }
    this.lastYaw = s.yaw; this.lastV = vf;
    if (!this.started) { this.started = true; for (const f of this.feet) { f.pos.set(s.x + cy * 0.1 * sc * f.side, s.y, s.z - sy * 0.1 * sc * f.side); f.yaw = s.yaw; } }

    // ---- what the body is asked to do
    const mode = s.mode || 'move', run = sat(v / 4.5), ph = this.phase * TAU;
    let pitch = 0, hipsY = HIPY, fw = 0, snap = 16;
    P.rw = 0; P.lw = 0; P.twist = 0; P.bend = 0; P.curl = 0; P.spread = 0; P.head = 0; P.ab = 0.06;
    P.lean = (0.02 + 0.034 * v) * (vf >= -0.2 ? 1 : -0.5) + clamp(this.acc * 0.012, -0.12, 0.2);
    P.crouch = 0.015 + 0.013 * v;
    const sw = (0.28 + 0.5 * run) * sat(v / 1.2);
    P.aR = Math.sin(ph) * sw; P.aL = -Math.sin(ph) * sw; P.eR = 0.32 + 1.05 * run + Math.max(0, Math.sin(ph)) * 0.3 * run; P.eL = 0.32 + 1.05 * run + Math.max(0, -Math.sin(ph)) * 0.3 * run;
    const breath = Math.sin(this.t * 1.6) * 0.012;
    const armed = s.armed ? 1 : 0, bow = !!(this.item && this.item.userData.bow), staff = !!(this.item && this.item.userData.staff), wand = !!(this.item && this.item.userData.wand), great = !!(this.item && this.item.userData.great); this.armed = damp(this.armed, armed, 12, dt);
    this._place(this.armed > 0.4 || !!s.action);
    if (armed) {
      const bob = Math.sin(ph * 2) * 0.02 * run;
      P.rw = 1; P.rh.set(0.3 - 0.04 * run, 1.0 + bob + 0.05 * run, -0.24 + Math.sin(ph) * 0.1 * run); P.rd.set(-0.18, 0.5 - 0.25 * run, -0.85);
      P.aL *= 0.7;
      if (this.shield) { P.lw = 0.85; P.lh.set(-0.3, 1.08 + bob, -0.24 - Math.sin(ph) * 0.06 * run); }
      /* a bow is carried low in the left hand, and the right swings free */
      if (bow) { P.rw = 0; P.lw = 0.9; P.lh.set(-0.29, 0.99 + bob, -0.2 - Math.sin(ph) * 0.07 * run); }
      /* a staff is carried upright at the side */
      if (staff) { P.rh.set(0.3 - 0.03 * run, 1.06 + bob, -0.2 + Math.sin(ph) * 0.06 * run); P.rd.set(0, 1, -0.2 - 0.15 * run); }
      /* a two-hander is carried before the body in both hands, its point up and a little over the left shoulder */
      if (great) { P.rh.set(0.2 - 0.03 * run, 1.0 + bob, -0.3 + Math.sin(ph) * 0.05 * run); P.rd.set(-0.22, 0.86, -0.46 + 0.2 * run); P.lw = 1; P.lh.copy(P.rh).addScaledVector(P.rd, -0.2 / P.rd.length()); }
    }
    if (s.block) {
      P.crouch += 0.07; P.lean += 0.06; snap = 24;
      if (bow) { P.lw = 1; P.lh.set(-0.05, 1.3, -0.44); P.rw = 1; P.rh.set(0.27, 1.4, -0.46); P.rd.set(0, 0.2, -1); P.twist = -0.2; }
      else if (staff) { P.rw = 1; P.rh.set(0.14, 1.04, -0.44); P.rd.set(-0.3, 1, 0.05); P.lw = 1; P.lh.set(0.054, 1.327, -0.426); P.twist = 0; }
      /* a two-hander is laid across before the face, both hands under it */
      else if (great) { P.rw = 1; P.rh.set(0.3, 1.22, -0.42); P.rd.set(-0.92, 0.38, -0.08); P.lw = 1; P.lh.copy(P.rh).addScaledVector(P.rd, -0.2 / P.rd.length()); P.twist = 0.1; }
      else if (this.shield) { P.lw = 1; P.lh.set(0.02, 1.33, -0.42); P.rw = 1; P.rh.set(0.34, 1.02, -0.05); P.rd.set(0.1, 0.35, -0.93); P.twist = -0.25; }
      /* a wand with no shield beside it: upright before the face, the open hand behind the ward */
      else if (wand) { P.rw = 1; P.rh.set(0.15, 1.3, -0.4); P.rd.set(-0.12, 1, -0.14); P.lw = 0.9; P.lh.set(-0.15, 1.2, -0.42); P.twist = 0.06; }
      else { P.rw = 1; P.rh.set(0.1, 1.24, -0.42); P.rd.set(-0.72, 0.66, -0.2); P.lw = 0.9; P.lh.set(-0.2, 1.3, -0.36); P.twist = 0.12; }
    }
    /* a torch is held up and out to the left whatever the other hand is doing, and never lowered */
    const torch = !!this.torch;
    if (torch) { P.lw = 0.95; P.lh.set(-0.34, 1.3 + Math.sin(ph * 2) * 0.012 * run, -0.3 + Math.sin(ph) * 0.03 * run); }
    if (s.gesture === 'hammer') { const k = (this.t * 0.9) % 1, up = k < 0.6 ? smooth(0, 0.6, k) : 1 - smooth(0.6, 0.72, k); P.rw = 1; P.rh.set(0.28, 0.98 + up * 0.55, -0.42 + up * 0.14); P.rd.set(0, 0.25 + up * 0.75, -0.95 + up * 0.5); P.lean = 0.16 - up * 0.08; P.lw = 0.9; P.lh.set(-0.16, 0.98, -0.42); P.head = -0.25; }
    else if (s.gesture === 'talk') { const k = Math.sin(this.t * 2.1) * 0.5 + 0.5, k2 = Math.sin(this.t * 1.3 + 1) * 0.5 + 0.5; P.rw = 0.8; P.rh.set(0.3 - k2 * 0.06, 1.02 + k * 0.14, -0.3 - k * 0.05); P.rd.set(0, 0.3, -1); P.twist = Math.sin(this.t * 0.7) * 0.06; }
    else if (s.gesture === 'pray') { P.rw = 1; P.lw = 1; P.rh.set(0.035, 1.28, -0.27); P.lh.set(-0.035, 1.28, -0.27); P.rd.set(0, 1, -0.2); P.head = -0.3; P.lean = 0.07; }
    else if (s.gesture === 'arms') { P.rw = 1; P.lw = 1; P.rh.set(-0.1, 1.2, -0.2); P.lh.set(0.1, 1.17, -0.21); P.rd.set(-1, 0.1, 0); }
    else if (s.gesture === 'warm') { P.rw = 1; P.lw = 1; P.rh.set(0.16, 1.08, -0.46); P.lh.set(-0.16, 1.08, -0.46); P.rd.set(0, 0.6, -0.8); P.lean = 0.1; }
    if (s.action) {
      const A = s.action;
      sampleMove(A.keys, A.t, P.rh, P.rd, this.out); P.rw = 1; P.twist = this.out.twist; P.lean += this.out.lean; P.crouch += this.out.crouch; snap = A.snap || 30;
      if (A.two && A.def && A.def.grip) { P.lw = 1; P.lh.copy(P.rh).addScaledVector(P.rd, A.def.grip / P.rd.length()); }
      else if (A.two) { P.lw = 1; P.lh.copy(P.rh).addScaledVector(P.rd, 0.16); P.lh.y -= 0.03; }
      else if (!this.shield) { P.lw = 0.6; P.lh.set(-0.34, 1.12, 0.02 + this.out.twist * 0.25); }
      else { P.lw = 0.85; P.lh.set(-0.3, 1.12, -0.2); }
      /* a hand that holds a torch keeps it: a flask is drunk and a word spoken with the torch still up */
      if (A.left && !torch) { P.lw = 1; P.lh.fromArray(A.left); }
      else if (torch && !A.two) { P.lw = 0.95; P.lh.set(-0.36, 1.3, -0.24 + this.out.twist * 0.08); }
      /* a shot is tilted whole about the shoulders to where it is pointed */
      if (s.aim) { tilt(P.rh, s.aim, 1.44); tilt(P.lh, s.aim, 1.44); tilt(P.rd, s.aim, 0); }
    }
    if (mode === 'glide') {
      // lying on the air: the arms out to hold the cloak wide, the legs trailing, the head up to see the way. Nothing
      // of it is held dead still (his note of 9 Dec): the legs and the arms drift a little on the air, each at a slow
      // pace of its own, and in a bank the inside knee is drawn up and the inside elbow bent
      const T = this.t, a = clamp(-this.yawRate * 0.5, -0.75, 0.75), kr = Math.max(0, a) / 0.6, kl = Math.max(0, -a) / 0.6;
      fw = 1; this.fspace = 1;
      this.f0.set(0.11 + a * 0.07 + Math.sin(T * 1.1) * 0.014, -0.84 + kr * 0.09 + Math.sin(T * 0.9 + 0.7) * 0.02, 0.04 + Math.sin(T * 1.7) * 0.04 - kr * 0.05);
      this.f1.set(-0.11 + a * 0.07 + Math.sin(T * 1.3 + 2) * 0.014, -0.8 + kl * 0.09 + Math.sin(T * 0.8 + 2.6) * 0.02, -0.05 - Math.sin(T * 1.7 + 0.5) * 0.04 - kl * 0.05);
      P.rw = 0; P.lw = 0; P.ab = 1.36; P.aR = 0.2 + Math.sin(T * 1.3 + 1) * 0.07; P.aL = 0.2 + Math.sin(T * 1.1 + 3.4) * 0.07;
      P.eR = 0.16 + Math.sin(T * 0.9 + 0.3) * 0.07 + kr * 0.22; P.eL = 0.16 + Math.sin(T * 1.0 + 2.2) * 0.07 + kl * 0.22; P.lean = 0; P.crouch = 0; P.head = 0.9; P.twist = 0; snap = 9;
    } else if (mode === 'air') {
      const up = clamp((s.vy || 0) / 6, -1, 1); fw = 1; this.fspace = 0;
      this.f0.set(0.1, 0.2 + up * 0.14, -0.2 - up * 0.06); this.f1.set(-0.1, 0.08 + up * 0.1, 0.14);
      P.ab = 0.45; P.lean += 0.08; P.eR = P.eL = 0.7; P.aR = -0.3; P.aL = 0.3; P.crouch = 0.04;
    } else if (mode === 'roll') {
      const u = s.u, k = smooth(0.03, 0.2, u) * (1 - smooth(0.72, 0.97, u));
      pitch = -TAU * smooth(0.0, 0.9, u); hipsY = lerp(HIPY, 0.52, Math.pow(Math.sin(Math.PI * Math.min(u * 1.08, 1)), 0.8));
      P.curl = 0.5 * k; P.rw *= 1 - k; P.lw *= 1 - k; P.aR = P.aL = 0.9 * k; P.eR = P.eL = 1.9 * k + 0.2; P.lean = 0; P.crouch = 0; snap = 30;
      fw = k; this.fspace = 1; this.f0.set(0.11, -0.4, -0.3); this.f1.set(-0.11, -0.37, -0.24);
    } else if (mode === 'dead') {
      /* a fall of its own (backlog 1.9): _fall keeps it, and here the limbs are given what it asks */
      const D = this._fall(dt, s), k = D.k, air = D.air;
      pitch = 0; hipsY = D.hy;
      P.rw = 0; P.lw = 0; P.lean = 0; P.crouch = 0; P.twist = D.twist * k; P.curl = D.curl * (1 - k * 0.6) - D.w * 0.05 * air;
      /* falling, the arms come up and out to catch the fall; down, they lie where they were flung */
      P.ab = lerp(0.15, D.ab, sat(k * 1.4)) + air * 0.35; P.aR = lerp(-0.1, D.aR, k) - air * 0.5; P.aL = lerp(-0.1, D.aL, k) - air * 0.4;
      P.eR = lerp(0.3, D.eR, k); P.eL = lerp(0.3, D.eL, k);
      /* the head lags the fall, then lies over to one side */
      P.head = -D.w * 0.16 * air * D.dz + D.head * sat((D.t - D.landT) * 3); snap = D.landed ? 7 : 11;
      fw = 1; this.fspace = 1;
      /* the knees go to the ground; as the body goes over them the legs straighten out behind it, and the feet stay down */
      const kn = D.knee * (1 - smooth(0.35, 1.3, D.th)), rx = D.legs;
      this.f0.set(0.12 + rx[0], -0.86 + kn * 0.42 + rx[1], kn * 0.38 + rx[2]); this.f1.set(-0.12 + rx[3], -0.86 + kn * 0.4 + rx[4], kn * 0.36 + rx[5]);
    } else if (mode === 'stagger') {
      const wob = Math.sin(this.t * 5) * 0.05;
      P.crouch = 0.4; P.lean = 0.5 + wob; P.head = -0.45; P.bend = wob; P.rw = 1; P.rh.set(0.3, 0.52, -0.3); P.rd.set(0.2, -0.55, -0.8); P.lw = 0.8; P.lh.set(-0.26, 0.42, -0.34); snap = 14;
    }

    // the glide's lie is eased, so the body tips into it and stands out of it
    this.gl = damp(this.gl || 0, mode === 'glide' ? 1 : 0, 6, dt);
    if (this.gl > 0.001) { pitch -= (1.36 + Math.sin(this.t * 0.9) * 0.03) * this.gl; hipsY = lerp(hipsY, 0.62 + Math.sin(this.t * 1.2 + 0.5) * 0.015, this.gl); }

    // ---- ease toward it
    const kk = 1 - Math.exp(-snap * dt);
    for (const n of NUM) C[n] += (P[n] - C[n]) * kk;
    const kh = 1 - Math.exp(-(s.action && s.action.swing ? 70 : snap * 1.3) * dt);
    C.rh.lerp(P.rh, kh); C.rd.lerp(P.rd, kh); C.lh.lerp(P.lh, kk);
    this.fw = damp(this.fw, fw, mode === 'move' ? 14 : 30, dt);
    // the knock's spring
    this.flvx += (-this.flx * 190 - this.flvx * 17) * dt; this.flvz += (-this.flz * 190 - this.flvz * 17) * dt; this.flx += this.flvx * dt; this.flz += this.flvz * dt;

    // ---- feet
    const T = clamp(0.92 - 0.047 * v, 0.5, 0.95), duty = clamp(0.66 - 0.085 * v, 0.24, 0.6), moving = v > 0.3 && mode !== 'dead', gait = this.fw < 0.99;
    if (moving && mode === 'move') this.phase = (this.phase + dt / T) % 1;
    let reach = 1e9;
    if (gait) for (let i = 0; i < 2; i++) {
      const f = this.feet[i], hw = 0.1 * sc * f.side * (1 + C.spread), hx = s.x + cy * hw, hz = s.z - sy * hw;
      if (moving && mode === 'move') {
        const p = (this.phase + i * 0.5) % 1;
        if (p >= duty) {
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
        f.sw += dt / 0.2; const u = Math.min(f.sw, 1), e = u * u * (3 - 2 * u);
        f.pos.x = lerp(f.from.x, hx, e); f.pos.z = lerp(f.from.z, hz, e); f.pos.y = zone.groundAt(f.pos.x, f.pos.z, s.y + 0.5) + Math.sin(Math.PI * u) * 0.06 * sc;
        f.yaw = lerpAng(f.fromYaw, s.yaw, e); f.pitch = 0;
        if (u >= 1) { f.sw = -1; if (this.onStep && mode === 'move') this.onStep(i, f.pos, 0.5); }
      } else {
        const dx = f.pos.x - hx, dz = f.pos.z - hz, lim = (s.action ? 0.34 : 0.17) * sc;
        if ((dx * dx + dz * dz > lim * lim || Math.abs(angDelta(f.yaw, s.yaw)) > 0.7) && this.feet[1 - i].sw < 0 && mode !== 'dead') { f.from.copy(f.pos); f.fromYaw = f.yaw; f.sw = 0; }
        f.pos.y = damp(f.pos.y, zone.groundAt(f.pos.x, f.pos.z, s.y + 0.5), 25, dt); f.pitch = damp(f.pitch, 0, 12, dt);
      }
      if (f.sw < 0 || f.lift < 0.04 * sc) {
        const hxj = s.x + cy * 0.095 * sc * f.side, hzj = s.z - sy * 0.095 * sc * f.side, h2 = (f.pos.x - hxj) ** 2 + (f.pos.z - hzj) ** 2, L = (THIGH + SHIN) * 0.985 * sc;
        reach = Math.min(reach, (f.pos.y + ANKLE * sc + Math.sqrt(Math.max(L * L - h2, 0.1 * sc * sc)) - s.y) / sc + 0.04);
      }
    }
    // ---- hips and spine
    const stride = -Math.sin(ph) * (0.1 + 0.07 * run) * sat(v / 1.5) * (1 - this.gl), bobA = Math.min(0.012 + 0.009 * v, 0.055) * sat(v / 0.8);
    let hy = hipsY - C.crouch - bobA * Math.cos(TAU * 2 * (this.phase - duty / 2)) + breath * 0.3;
    if (mode === 'move' || mode === 'stagger') hy = Math.max(Math.min(hy, reach), hy - 0.17);
    this.hy = this.hy ? damp(this.hy, hy, mode === 'roll' ? 60 : 22, dt) : hy;
    const gl = this.gl, bank = clamp(-this.yawRate * v * 0.014, -0.28, 0.28) * (1 - gl), lean = C.lean;
    b.hips.position.set(Math.sin(ph) * 0.018 * sat(v) - this.flx * 0.25, this.hy, -this.flz * 0.25 + lean * 0.12);
    b.hips.quaternion.setFromEuler(_E.set(-lean * 0.4 + pitch + this.flz * 0.5, stride + C.twist * 0.25, bank * 0.5 + Math.cos(ph) * 0.04 * sat(v) + this.flx * -0.4, 'YXZ'));
    /* a glider banks about its own length, a wing dipping into the turn, and the trunk curves into it a little; level, it
       rocks a hair from side to side */
    const roll = gl > 0.001 ? (clamp(-this.yawRate * 0.5, -0.75, 0.75) + Math.sin(this.t * 0.7 + 1.3) * 0.03) * gl : 0;
    if (gl > 0.001) b.hips.quaternion.multiply(_q.setFromAxisAngle(_y.set(0, 1, 0), roll));
    /* a falling body turns about where it went over: the feet, or the knees if it buckled. The hips are carried out along
       the fall, tipped over it, turned about the way down, and once down roll a little onto a side */
    if (mode === 'dead' && this.D) {
      const D = this.D, sn = Math.sin(D.th), cs = Math.cos(D.th);
      b.hips.position.x += D.dx * D.L * sn; b.hips.position.z += D.dz * D.L * sn;
      _q.setFromAxisAngle(_y.set(D.dz, 0, -D.dx), D.th); _qi.setFromAxisAngle(_x.set(0, 1, 0), D.spin * sat(D.th / 1.2));
      b.hips.quaternion.premultiply(_q).premultiply(_qi).multiply(_qa.setFromAxisAngle(_z.set(0, 1, 0), D.roll));
    }
    b.spine.quaternion.setFromEuler(_E.set(-lean * 0.3 - C.curl + this.flz * 0.7 + breath, -stride * 0.8 + C.twist * 0.35, C.bend * 0.5 + bank * 0.3 - this.flx * 0.6 - roll * 0.14, 'YXZ'));
    b.chest.quaternion.setFromEuler(_E.set(-lean * 0.3 - C.curl + this.flz * 0.6 - breath, -stride * 0.8 + C.twist * 0.4, C.bend * 0.5 + bank * 0.2 - this.flx * 0.5 - roll * 0.14, 'YXZ'));
    // the head keeps level, and turns to what it is looking at
    let ly = 0, lp = 0;
    if (s.look && mode !== 'dead') {
      b.head.getWorldPosition(_p); const dx = s.look.x - _p.x, dy = s.look.y - _p.y, dz = s.look.z - _p.z, dh = Math.hypot(dx, dz);
      ly = clamp(angDelta(s.yaw, Math.atan2(-dx, -dz)), -1.15, 1.15); lp = clamp(Math.atan2(dy, dh), -0.5, 0.5);
    }
    /* a glider looks into its turn */
    if (gl > 0.001) ly = clamp(ly + clamp(this.yawRate * 0.3, -0.45, 0.45) * gl, -1.15, 1.15);
    this.hyaw = damp(this.hyaw || 0, ly, 7, dt); this.hpitch = damp(this.hpitch || 0, lp, 7, dt);
    b.neck.quaternion.setFromEuler(_E.set(lean * 0.3 - C.curl * 0.7 + this.hpitch * 0.4 + C.head * 0.5, this.hyaw * 0.4 - C.twist * 0.4, 0, 'YXZ'));
    b.head.quaternion.setFromEuler(_E.set(lean * 0.3 - C.curl * 0.5 + this.hpitch * 0.6 + C.head * 0.5, this.hyaw * 0.6 - C.twist * 0.35, -bank * 0.4, 'YXZ'));
    root.updateMatrixWorld(true);
    b.hips.matrixWorld.decompose(_p, _qh, _s); b.chest.matrixWorld.decompose(_p, _qc, _s);

    // ---- legs
    const fmat = this.fspace ? b.hips.matrixWorld : root.matrixWorld;
    _pole.set(0, 0.25, -1).applyQuaternion(_qh);
    for (let i = 0; i < 2; i++) {
      const f = this.feet[i], R = i === 0, thigh = R ? b.thighR : b.thighL, shin = R ? b.shinR : b.shinL, foot = R ? b.footR : b.footL;
      _hip.setFromMatrixPosition(thigh.matrixWorld);
      _t.set(f.pos.x, f.pos.y + (ANKLE + Math.max(0, -f.pitch) * 0.1) * sc, f.pos.z);
      if (this.fw > 0.001) {
        _p.copy(R ? this.f0 : this.f1).applyMatrix4(fmat);
        _t.lerp(_p, this.fw);
        if (this.fw > 0.5) { f.pos.set(_p.x, zone.groundAt(_p.x, _p.z, s.y + 0.5), _p.z); f.sw = -1; f.yaw = s.yaw; f.lift = 0; }
      }
      ik2(_hip, _t, THIGH * sc, SHIN * sc, _pole, _pole, _qa, _qb);
      thigh.quaternion.copy(_qh).invert().multiply(_qa);
      shin.quaternion.copy(_qa).invert().multiply(_qb);
      _qf.setFromEuler(_E.set(f.pitch, f.yaw, 0, 'YXZ'));
      if (this.fw > 0.001) _qf.slerp(_qb, this.fw * 0.85);
      foot.quaternion.copy(_qb).invert().multiply(_qf);
    }
    // ---- arms
    _qr.setFromAxisAngle(_y.set(0, 1, 0), s.yaw);
    for (let i = 0; i < 2; i++) {
      const R = i === 0, arm = R ? b.armR : b.armL, fore = R ? b.foreR : b.foreL, hand = R ? b.handR : b.handL, w = R ? C.rw : C.lw, sd = R ? 1 : -1;
      /* gliding, the arm on the inside of a bank is swept back and the other a little forward, and each drifts */
      const sweep = gl > 0.001 ? (R ? -roll * (roll > 0 ? 0.22 : 0.1) : roll * (roll < 0 ? 0.22 : 0.1)) + Math.sin(this.t * 1.9 + (R ? 0 : 2.4)) * 0.04 * gl : 0;
      arm.quaternion.setFromEuler(_E.set(R ? C.aR : C.aL, 0, sd * (C.ab + sweep), 'XYZ'));
      fore.quaternion.setFromEuler(_E.set(R ? C.eR : C.eL, 0, 0, 'XYZ'));
      hand.quaternion.identity();
      if (w < 0.002) continue;
      _hip.setFromMatrixPosition(arm.matrixWorld);
      _t.copy(R ? C.rh : C.lh).applyMatrix4(root.matrixWorld);
      _pole.set(0.45 * sd, -0.62, 0.62).applyQuaternion(_qr); _face.copy(_pole).negate();
      ik2(_hip, _t, ARM * sc, FORE * sc, _pole, _face, _qa, _qb);
      _fd.copy(_l);
      if (R) {
        // the blade points where the move says; the fingers lie along the forearm as near as that allows
        _bd.copy(C.rd).normalize().applyQuaternion(_qr);
        _y.copy(_fd).addScaledVector(_bd, -_fd.dot(_bd));
        if (_y.lengthSq() < 0.03) _y.set(0, -1, 0).addScaledVector(_bd, _bd.y);
        _y.normalize().negate(); _z.copy(_bd).negate(); _x.crossVectors(_y, _z);
        _qf.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
      } else _qf.copy(_qb);
      _q.copy(_qc).invert().multiply(_qa); arm.quaternion.slerp(_q, w);
      _q.copy(_qa).invert().multiply(_qb); fore.quaternion.slerp(_q, w);
      _q.copy(_qb).invert().multiply(_qf); hand.quaternion.slerp(_q, w);
    }
    b.armR.updateMatrixWorld(true); b.armL.updateMatrixWorld(true); b.thighR.updateMatrixWorld(true); b.thighL.updateMatrixWorld(true);
    if (bow && this.inHand) this._bow(dt, s);
    /* the torch stands upright in the fist, leaning a little ahead, and goes over with the body when the body does */
    if (torch) { _bd.set(0, 1, -0.16).normalize().applyQuaternion(_qh); _q.setFromUnitVectors(_z.set(0, 0, -1), _bd); b.handL.getWorldQuaternion(_qi); this.torch.quaternion.copy(_qi).invert().multiply(_q); }

    this.lastMode = mode;
  }
  // A death is a fall of its own (backlog 1.9). The body goes over like a stick standing on its feet, pushed by the blow
  // that killed it: slowly at first, then fast, as a toppled thing does. Some buckle at the knees first and go over from
  // there. It strikes the ground, rebounds a little and settles, lying along the slope where it fell; the arms are flung
  // and lie where they land, and no two falls are the same. Nothing here is an outcome: the rolls are cosmetic.
  _fall(dt, s) {
    const sc = this.scale, R = Math.random, rr = (a, b) => a + (b - a) * R();
    let D = this.D;
    /* a new death: the mode has just turned, or the body was not drawn between one death and the next */
    if (!D || this.lastMode !== 'dead' || (s.u >= 0 && s.u < D.t - 0.25)) {
      /* the way the blow pushed, in the body's own frame (+z is backward); a body that died with no push goes where it leans */
      const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw), vx = s.vx || 0, vz = s.vz || 0, push = Math.hypot(vx, vz);
      let lx = vx * cy - vz * sy, lz = vx * sy + vz * cy;
      if (push < 0.3) { lx = rr(-0.6, 0.6); lz = (s.fall || 1) * rr(0.4, 1); }
      let a = Math.atan2(lx, lz) + rr(-0.45, 0.45);
      const fwd = Math.cos(a) < 0, buckle = R() < (fwd ? 0.7 : 0.3) ? rr(0.85, 1) : rr(0, 0.15);
      /* a buckled body that was hit from the front still pitches forward over its knees, more often than not */
      if (buckle > 0.5 && !fwd && R() < 0.6) a += Math.PI;
      const dx = Math.sin(a), dz = Math.cos(a);
      /* where the head will come down: the ground there tips the body to lie along the slope */
      const wx = dx * cy + dz * sy, wz = -dx * sy + dz * cy, reach = 1.45 * sc, zone = World.zone;
      const gy = zone && zone.groundAt ? zone.groundAt(s.x + wx * reach, s.z + wz * reach, s.y + 1.5) - s.y : 0;
      const side = R() < 0.5 ? -1 : 1;
      D = this.D = {
        t: 0, th: 0.03, w: rr(0.35, 0.9) + Math.min(push, 4) * 0.12, dx, dz, buckle, knee: 0, L: HIPY, hy: HIPY - 0.04,
        ground: clamp(Math.PI / 2 - Math.atan2(isFinite(gy) ? gy : 0, reach), 1.15, 1.95), landed: false, landT: 9, air: 0, k: 0,
        spin: rr(-0.8, 0.8), roll: 0, rollTo: side * rr(0.15, 0.7), twist: rr(-0.4, 0.4), curl: buckle > 0.5 ? 0.35 : rr(-0.1, 0.15),
        ab: rr(0.5, 1.35), aR: rr(-1.6, 0.4), aL: rr(-1.6, 0.4), eR: rr(0.1, 1.4), eL: rr(0.1, 1.4), head: side * rr(0.1, 0.5) + rr(-0.2, 0.3),
        legs: [rr(-0.02, 0.14), rr(0, 0.1), rr(-0.08, 0.18), rr(-0.14, 0.02), rr(0, 0.1), rr(-0.08, 0.18)],
        hold: buckle > 0.5 ? rr(0.18, 0.4) : rr(0, 0.12),
      };
    }
    D.t += dt;
    /* the knees go first, if they go; the hips drop with them, and the body turns over the knees from there */
    if (D.buckle > 0.5) D.knee = smooth(0, D.hold + 0.12, D.t) * D.buckle;
    D.L = HIPY * (1 - 0.5 * D.knee);
    if (!D.landed) {
      if (D.t > D.hold * 0.6) { D.w += (9.8 / Math.max(D.L, 0.45)) * Math.sin(D.th) * dt; D.th += D.w * dt; }
      if (D.th >= D.ground) {
        D.th = D.ground;
        /* a body does not bounce much: a little, once, and then it is down */
        if (D.w > 1.6 && D.landT > 8) { D.landT = D.t; D.w = -D.w * 0.16; const C = this.cur; C.ab += 0.3; C.head -= D.dz * 0.5; C.eR += 0.4; C.eL += 0.3; } else { D.landed = true; D.w = 0; if (D.landT > 8) D.landT = D.t; }
      }
    }
    if (D.landT < 8) {
      const u = D.t - D.landT; D.roll = D.rollTo * smooth(0, 0.6, u);
    }
    D.k = sat(D.th / D.ground); D.air = D.landed ? 0 : sat(D.k * 1.5) * (1 - sat((D.t - D.landT) * 4));
    /* the hips come down to the ground's height and a body's thickness above it, below the feet where it fell downhill */
    D.hy = Math.max(-1, D.L * Math.cos(D.th) + 0.17 * D.k);
    return D;
  }
  // The bow turns in the hand to what the hand is doing: upright and a little canted along the shot, across the body on
  // guard, low and level when carried. The string follows the drawing hand until the arrow leaves it. Called at the end
  // of update, while _qr is still the body's turn.
  _bow(dt, s) {
    const it = this.item, u = it.userData, A = s.action, shot = !!(A && A.def && A.def.shot), a = s.aim || 0;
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
