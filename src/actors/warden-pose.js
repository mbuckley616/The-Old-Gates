/* global THREE */
// How the Warden stands, takes up his hammer, breathes, goes down on a knee and falls (Session 3832). His fight is not
// here and is not touched: the blow is read from the hammer in the right hand, and the right hand goes where the move's
// own keys send it (game/moves.js, actors/wardenchain.js). What is here is all that the blow is not read from:
//   waiting    the hammer's head on the floor before him, both hands on it, his feet apart and his face let down; it
//              comes up as one comes near
//   roused     he goes down to it, heaves it off the floor and has it in his guard. A blow that begins sooner is not kept
//   the left   it runs along the haft: far up it as he winds up, and down to the right hand as the blow comes through
//   the hips   go before the shoulders, over feet set wide; the trunk above them is left where it was, to the bit
//   the breath seen as it is heard before a chain (`boss_breath`): drawn in to his breast, and let out white
//   the knee   staggered he goes down on one, the hammer his prop; and his death is that knee first, the light going out of
//              him from the hammer down, and then nobody: the armour falls empty (warden-fall.js)
import { G, say } from '../game/ctx.js';
import { sat, lerp, smooth, clamp, damp } from '../core/util.js';
import { ik2, sampleMove } from './anim.js';
import { targetOf } from './foes.js';
import { U } from '../render/shared.js';
import { HINGE } from './warden-kit.js';
import { Fall } from './warden-fall.js';

const V3 = THREE.Vector3, QT = THREE.Quaternion, v = (x, y, z) => new V3(x, y, z);
const THIGH = 0.43, SHIN = 0.425, ARM = 0.28, FORE = 0.26, REACH = 0.525, PALM = 0.075;
/* `sees`: metres at which his face begins to come up, and at which it is up (he is roused at 27, his row's `sight`; a row may say its own `sees`: world/gate2.js). `up`: seconds he takes
   over his hammer. `apart`: how wide he stands, and how much wider for a blow. `slide`: how far up the haft the left hand goes, and how near the right it ends */
const WP = { sees: [44, 30], up: 1.3, apart: [0.8, 1.4], slide: [0.4, 0.15], lead: 0.5, knee: 0.34, rise: 0.6, falls: 0.95, holds: 2.8, laid: 0.45, blows: 0.13, far: [27, 24] };

/* `holds`: seconds from his death that what he carried is kept from the eye: until he is down. `laid`: how far the rings over his head (the
   armour's) lie back as he winds up, whatever the hammer does. `blows`: metres the wind of the place moves the end of his cloth, a unit of `uWind`. `far`: metres from the
   eye at which he is drawn rough, and nearer than which he is drawn whole again */

/* the hand, the way the hammer points, twist, lean, crouch, head: as he leans on it, and off the floor into his guard */
const LEAN = [0.27, 1.05, -0.34, 0.35, -0.75, -0.58, -0.12, 0.05, 0.02, -0.5];
const UP = [[0, ...LEAN.slice(0, 9), -0.1], [0.38, 0.30, 0.90, -0.24, 0.40, -0.72, -0.56, 0.12, 0.30, 0.16, 0.1], [0.72, 0.42, 1.06, -0.16, 0.74, -0.06, -0.66, -0.55, 0.06, 0.12, 0.12],
  [0.98, 0.36, 1.24, -0.22, 0.30, 0.74, -0.58, -0.30, -0.10, 0.02, 0.2], [WP.up, 0.30, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0.02, 0.02, 0]];
const lay = (P, k) => { P.rw = P.lw = 1; P.rh.set(k[0], k[1], k[2]); P.rd.set(k[3], k[4], k[5]); P.twist = k[6]; P.lean = k[7]; P.crouch += k[8]; P.head = k[9]; };
const held = Array(10).fill(0);
const rising = (t) => { let i = 0; while (i < UP.length - 2 && t > UP[i + 1][0]) i++; const a = UP[i], b = UP[i + 1], e = smooth(a[0], b[0], t); for (let j = 0; j < 10; j++) held[j] = lerp(a[j + 1], b[j + 1], e); return held; };

/* on one knee, the hammer's head on the floor before him and his weight on its haft (a pose of `s.rest`, actors/anim.js) */
function kneel(P, an, e, h, hipsY) {
  const br = Math.sin(an.t * 3.1), sw = Math.sin(an.t * 1.3);
  an.f0.set(0.13, 0.19, 0.36); an.f1.set(-0.19, 0.085, -0.3);
  P.rw = P.lw = 1; P.rh.set(0.2 + sw * 0.008, 0.88 + br * 0.008, -0.34); P.rd.set(0.2, -0.53, -0.82); P.twist = -0.1 * e; P.bend = 0.03 * sw; P.lean = lerp(P.lean, 0.36 + br * 0.03, e); P.head = lerp(P.head, -0.5 + br * 0.04, e);
  return lerp(hipsY, 0.5 + br * 0.004, e);
}

const _a = v(0, 0, 0), _b = v(0, 0, 0), _d = v(0, 0, 0), _j = v(0, 0, 0), _x = v(0, 0, 0), _y = v(0, 0, 0), _z = v(0, 0, 0), _pole = v(0, 0, 0), _hip = v(0, 0, 0), _s = v(0, 0, 0), _h = v(0, 0, 0), _dd = v(0, 0, 0);
const _q = new QT(), _qi = new QT(), _qh = new QT(), _qa = new QT(), _qb = new QT(), _q2 = new QT(), _m = new THREE.Matrix4(), _out = {}, _E = new THREE.Euler();
const turnOf = (o, q) => o.matrixWorld.decompose(_s, q, _dd.set(0, 0, 0));

/* the feet set apart, and the hips turned under a trunk that stays where it is: about the foot of the spine, the legs solved again.
   Both are laid on after the animator is done. A wider stance asked of it lets the hips down by a hand's breadth, and at the
   end of his arm's reach the hammer went with them: 2 cm, and one blow of a minute's fight struck where it had passed by */
function legs(an, k, W, dt) {
  /* the right hand as the move has it, kept: everything from here on moves under it */
  WR.setFromMatrixPosition(an.b.handR.matrixWorld); turnOf(an.b.handR, QR); A.set(0, -PALM, -0.005).applyMatrix4(an.b.handR.matrixWorld); D.set(0, 0, -1).applyQuaternion(QR);
  const b = an.b, sc = an.scale, H = b.hips, S = b.spine, feet = [v(0, 0, 0), v(0, 0, 0)], fq = [new QT(), new QT()], out = [v(0, 0, 0), v(0, 0, 0)];
  [b.footR, b.footL].forEach((f, i) => { const q = an.feet[i], w = W.feet[i]; feet[i].setFromMatrixPosition(f.matrixWorld); turnOf(f, fq[i]); out[i].set(Math.cos(q.yaw), 0, -Math.sin(q.yaw)).multiplyScalar(0.1 * sc * q.side * w.k * (1 - an.fw)); out[i].y = w.lift * sc * (1 - an.fw); });
  _qh.copy(H.quaternion); _j.copy(S.position).applyQuaternion(_qh).add(H.position);
  H.quaternion.premultiply(_q.setFromAxisAngle(_y.set(0, 1, 0), k)); H.position.copy(_j).sub(_a.copy(S.position).applyQuaternion(H.quaternion));
  S.quaternion.premultiply(_qh).premultiply(_qi.copy(H.quaternion).invert());
  H.updateMatrixWorld(true); giveWay(an, W, feet, dt); turnOf(H, _qh); _pole.set(0, 0.25, -1).applyQuaternion(_qh);
  [[b.thighR, b.shinR, b.footR], [b.thighL, b.shinL, b.footL]].forEach(([t, s, f], i) => {
    _hip.setFromMatrixPosition(t.matrixWorld); for (let e = 1; e > 0; e -= 0.25) { _a.copy(feet[i]).addScaledVector(out[i], e); if (_a.distanceTo(_hip) < (THIGH + SHIN) * 0.99 * sc) { feet[i].copy(_a); break; } }
    ik2(_hip, feet[i], THIGH * sc, SHIN * sc, _pole, _pole, _qa, _qb);
    t.quaternion.copy(_qh).invert().multiply(_qa); s.quaternion.copy(_qa).invert().multiply(_qb); f.quaternion.copy(_qb).invert().multiply(fq[i]); t.updateMatrixWorld(true);
  });
}

/* both hands on the haft. The right hand and what it holds stay where the move put them, to the bit; the shoulders are turned
   and let down as little as lets the left arm come to it, and both arms solved again. Without it the left fist closed on air a
   hand's breadth off the haft: these moves were made for one arm, and a trunk so broad */
const R1 = v(0, 0, 0), R2 = v(0, 0, 0), WR = v(0, 0, 0), QR = new QT(), A = v(0, 0, 0), D = v(0, 0, 0), J = v(0, 0, 0), RT = v(0, 0, 0), T1 = new QT(), T2 = new QT(), P1 = v(0, 0, 0), P2 = v(0, 0, 0), UPW = v(0, 1, 0);
const bend = (o, th, ph) => o.setFromAxisAngle(UPW, th).premultiply(T2.setFromAxisAngle(RT, -ph));
/* where along the haft a shoulder at `sh` can take it, nearest to `want`, and what it falls short by; `butt`: the short end behind the right hand */
function grasp(sh, want, sc, butt) {
  P2.subVectors(sh, A); const w = P2.dot(D), off = Math.sqrt(Math.max(0, P2.lengthSq() - w * w)) - PALM * sc, L = REACH * sc, half = off < L ? Math.sqrt(L * L - Math.max(0, off) ** 2) : 0;
  grasp.s = clamp(clamp((butt ? -0.22 : want) * sc, w - half, w + half), (butt ? -0.36 : 0.12) * sc, (butt ? -0.12 : 0.62) * sc); grasp.far = Math.max(0, Math.hypot(off, grasp.s - w) - L) / sc; return grasp;
}
const s0 = new QT(), c0 = new QT(), n0 = new QT();
/* he does not go through himself. The hammer is where the move has it and cannot give way, so he does: the trunk leans and turns off
   the haft, the elbows swing out about shoulder and hand, and the head leans off whatever is by it. How near two lengths come: */
const _u1 = v(0, 0, 0), _u2 = v(0, 0, 0), _w0 = v(0, 0, 0), C0 = v(0, 0, 0), C1 = v(0, 0, 0), H0 = v(0, 0, 0), H1 = v(0, 0, 0), B0 = v(0, 0, 0), B1 = v(0, 0, 0), X0 = v(0, 0, 0), X1 = v(0, 0, 0), EL = v(0, 0, 0);
function gap(a0, a1, b0, b1, at) {
  _u1.subVectors(a1, a0); _u2.subVectors(b1, b0); _w0.subVectors(a0, b0); const a = _u1.dot(_u1), e = _u2.dot(_u2), f = _u2.dot(_w0), c = _u1.dot(_w0), b = _u1.dot(_u2), den = a * e - b * b;
  let q = den > 1e-9 ? sat((b * f - c * e) / den) : 0, t = (b * q + f) / e; if (t < 0) { t = 0; q = sat(-c / a); } else if (t > 1) { t = 1; q = sat((b - c) / a); }
  _w0.addScaledVector(_u1, q).addScaledVector(_u2, -t); if (at) at.copy(_w0); return _w0.length();
}
const TRUNK = 0.18, HELM = 0.135, HAFT = 0.035, SLEEVE = 0.055;   /* half thick, in his own metres */
/* a haft that crosses his middle: the whole of him steps off it, over the feet he has, as far as his right arm and his legs allow */
function giveWay(an, W, feet, dt) {
  const b = an.b, sc = an.scale, H = b.hips; B0.copy(A).addScaledVector(D, -0.38 * sc); B1.copy(A).addScaledVector(D, 0.9 * sc); P2.set(0, 0, 0);
  const off = (a0, a1, th) => { const g = gap(a0, a1, B0, B1, _pole) / sc, o = th + HAFT - g; _pole.y = 0; if (o > 0 && _pole.lengthSq() > 1e-6) P2.addScaledVector(_pole.normalize(), o * sc); };
  off(C0.set(0, 0, 0).applyMatrix4(b.chest.matrixWorld), C1.set(0, 0.15, 0).applyMatrix4(b.chest.matrixWorld), TRUNK); off(X0.set(-0.07, 0, 0).applyMatrix4(H.matrixWorld), X1.set(0.07, 0, 0).applyMatrix4(H.matrixWorld), 0.16);
  if (P2.length() > 0.17 * sc) P2.setLength(0.17 * sc); W.give.x = damp(W.give.x, P2.x, 14, dt); W.give.z = damp(W.give.z, P2.z, 14, dt); if (W.give.lengthSq() < 1e-6) return;
  R1.setFromMatrixPosition(b.armR.matrixWorld); const r0 = Math.max(0.53 * sc, R1.distanceTo(WR)), hips = [b.thighR, b.thighL].map((t) => v(0, 0, 0).setFromMatrixPosition(t.matrixWorld)); let k = 1;
  for (; k > 0.01; k -= 0.1) if (P1.copy(R1).addScaledVector(W.give, k).distanceTo(WR) <= r0 && hips.every((h, i) => P1.copy(h).addScaledVector(W.give, k).distanceTo(feet[i]) <= Math.max(h.distanceTo(feet[i]), (THIGH + SHIN) * 0.985 * sc))) break;
  if (k <= 0.01) return; _pole.copy(W.give).multiplyScalar(k); turnOf(H.parent, _q); _pole.applyQuaternion(_q.invert()).divideScalar(sc); H.position.add(_pole); H.updateMatrixWorld(true);
}
/* the elbow of one arm: how far it swings from where it would hang so that the forearm is clear of the trunk and the helm, and the haft */
function elbow(W, k, sh, wr, sc, pole, back, dt, haft) {
  _x.subVectors(wr, sh).normalize(); let best = 9, th = 0; EL.copy(pole);
  for (let i = -6; i <= 6; i++) { const t = i * 0.25; _y.copy(EL).applyAxisAngle(_x, t); _z.copy(_y).negate(); ik2(sh, wr, ARM * sc, FORE * sc, _y, _z, _qa, _qb); X0.set(0, -ARM * sc, 0).applyQuaternion(_qa).add(sh); X1.copy(X0).lerp(wr, 0.92); _x.subVectors(wr, sh).normalize();
    let c = Math.abs(t) * 0.02 + Math.abs(t - W.el[k]) * 0.012; c += Math.max(0, TRUNK + SLEEVE - 0.015 - gap(X0, X1, C0, C1) / sc) * 2 + Math.max(0, HELM + SLEEVE - gap(X0, X1, H0, H1) / sc) * 2 + (haft ? Math.max(0, HAFT + SLEEVE - gap(X0, X1, B0, haft) / sc) : 0); if (c < best) { best = c; th = t; } }
  W.el[k] = damp(W.el[k], th, 15, dt); pole.applyAxisAngle(_x, W.el[k]); back.copy(pole).negate();
}
/* the head leans off the haft, the drum and the forearms, as far as a neck goes */
function duck(an, W, yaw, dt) {
  const b = an.b, sc = an.scale; H0.set(0, 0.02, 0).applyMatrix4(b.head.matrixWorld); H1.set(0, 0.3, 0).applyMatrix4(b.head.matrixWorld); P2.set(0, 0, 0); let worst = 0;
  const off = (a0, a1, th) => { const g = gap(H0, H1, a0, a1, _pole) / sc, o = HELM + th + 0.02 - g; if (o > worst) { worst = o; P2.copy(_pole).normalize(); } };
  off(B0, B1, HAFT); for (const [f, h] of [[b.foreR, b.handR], [b.foreL, b.handL]]) off(X0.setFromMatrixPosition(f.matrixWorld), X1.set(0, -0.07, 0).applyMatrix4(h.matrixWorld), SLEEVE);
  P2.y = 0; P2.multiplyScalar(Math.min(0.7, worst * 8)); W.duck.x = damp(W.duck.x, P2.x, 16, dt); W.duck.z = damp(W.duck.z, P2.z, 16, dt); const l = Math.hypot(W.duck.x, W.duck.z); if (l < 0.01) return;
  _x.set(W.duck.z / l, 0, -W.duck.x / l); turnOf(b.neck.parent, _q); T1.setFromAxisAngle(_x, l); b.neck.quaternion.premultiply(_q).premultiply(T1).premultiply(_q.invert()); b.neck.updateMatrixWorld(true);
}
function brace(an, W, yaw, dt, off) {
  const b = an.b, sc = an.scale;
  R1.setFromMatrixPosition(b.armR.matrixWorld); R2.setFromMatrixPosition(b.armL.matrixWorld); J.setFromMatrixPosition(b.spine.matrixWorld).lerp(_a.setFromMatrixPosition(b.chest.matrixWorld), 0.5); RT.set(Math.cos(yaw), 0, -Math.sin(yaw));
  B0.copy(A).addScaledVector(D, -0.38 * sc); B1.copy(A).addScaledVector(D, 0.9 * sc); C0.set(0, 0, 0).applyMatrix4(b.chest.matrixWorld); C1.set(0, 0.15, 0).applyMatrix4(b.chest.matrixWorld);
  const r0 = Math.max(0.53, R1.distanceTo(WR) / sc); let best = 1e9, th = 0, ph = 0, butt = W.butt;
  for (let i = -8; i <= 8; i++) for (let j = -4; j < 5; j++) {
    const t = i * 0.1, p = j * 0.09; bend(T1, t, p); const r = P1.subVectors(R1, J).applyQuaternion(T1).add(J).distanceTo(WR) / sc, sum = Math.max(0, r - r0) * 60 + Math.abs(t) * 0.22 + Math.abs(p) * (p < 0 ? 0.5 : 0.3) + Math.abs(t - W.th) * 0.05; P1.subVectors(R2, J).applyQuaternion(T1).add(J);
    X0.subVectors(C0, J).applyQuaternion(T1).add(J); X1.subVectors(C1, J).applyQuaternion(T1).add(J); const thru = Math.max(0, TRUNK + HAFT - gap(B0, B1, X0, X1) / sc) * 9;
    for (const k of [false, true]) { const g = grasp(P1, W.slide, sc, k), c = g.far * 12 + sum + thru + (k ? 0.1 : Math.abs(g.s / sc - W.slide) * 0.5) + (k === W.butt ? 0 : 0.3); if (c < best) { best = c; th = t; ph = p; butt = k; } }
  }
  W.butt = butt; W.th = damp(W.th, th, 13, dt); W.ph = damp(W.ph, ph, 13, dt);
  /* never so far that the right arm would come short of where it was: then the hammer would be somewhere else */
  s0.copy(b.spine.quaternion); c0.copy(b.chest.quaternion); n0.copy(b.neck.quaternion);
  for (let k = 1; k > -0.01; k -= 0.2) {
    b.spine.quaternion.copy(s0); b.chest.quaternion.copy(c0); b.spine.updateMatrixWorld(true);
    for (const o of [b.spine, b.chest]) { turnOf(o.parent, _q); bend(T1, W.th * 0.5 * k, W.ph * 0.5 * k); o.quaternion.premultiply(_q).premultiply(T1).premultiply(_q.invert()); o.updateMatrixWorld(true); }
    if (_a.setFromMatrixPosition(b.armR.matrixWorld).distanceTo(WR) / sc <= r0 + 0.0005) { turnOf(b.neck.parent, _q); bend(T1, W.th * 0.85 * k, W.ph * 0.85 * k).invert(); b.neck.quaternion.copy(n0).premultiply(_q).premultiply(T1).premultiply(_q.invert()); break; }
  }
  turnOf(b.chest, _qh); R1.setFromMatrixPosition(b.armR.matrixWorld); R2.setFromMatrixPosition(b.armL.matrixWorld);
  grasp(R2, W.slide, sc, W.butt); W.far = grasp.far; W.s = W.s === undefined ? grasp.s : damp(W.s, grasp.s, 24, dt);
  /* what cannot be reached is let go of for as long as it cannot, and the arm is thrown wide for the balance of it */
  W.on = damp(W.on, off || W.far > 0.05 ? 0 : 1, 16, dt);
  _j.copy(A).addScaledVector(D, W.s); P1.subVectors(R2, _j); P1.addScaledVector(D, -P1.dot(D)).normalize(); _j.addScaledVector(P1, (PALM + 0.1 * sat(1 - Math.abs(W.s) / (0.12 * sc))) * sc);
  C0.set(0, 0, 0).applyMatrix4(b.chest.matrixWorld); C1.set(0, 0.15, 0).applyMatrix4(b.chest.matrixWorld); H0.set(0, 0.02, 0).applyMatrix4(b.head.matrixWorld); H1.set(0, 0.3, 0).applyMatrix4(b.head.matrixWorld);
  T1.setFromAxisAngle(UPW, yaw);
  for (const sd of [1, -1]) {
    const Rt = sd > 0, arm = Rt ? b.armR : b.armL, fore = Rt ? b.foreR : b.foreL, hand = Rt ? b.handR : b.handL;
    _pole.set(0.45 * sd, -0.62, 0.62).applyQuaternion(T1); _hip.copy(_pole).negate(); elbow(W, Rt ? 0 : 1, Rt ? R1 : R2, Rt ? WR : _j, sc, _pole, _hip, dt); ik2(Rt ? R1 : R2, Rt ? WR : _j, ARM * sc, FORE * sc, _pole, _hip, _qa, _qb);
    if (Rt) _q2.copy(QR); else { _x.set(0, -1, 0).applyQuaternion(_qb); _y.copy(P1); if (_y.lengthSq() < 0.5) _y.copy(_x).negate(); _z.copy(D).negate(); _x.crossVectors(_y, _z); _q2.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); }
    if (!Rt && W.on < 0.995) { _pole.set(-0.5, -0.86, -0.12).normalize().applyQuaternion(_qh); T2.setFromUnitVectors(_hip.set(0, -1, 0).applyQuaternion(_qh), _pole).multiply(_qh); _qa.slerp(T2, 1 - W.on); T2.multiply(_qi.setFromAxisAngle(_x.set(1, 0, 0), 0.6)); _qb.slerp(T2, 1 - W.on); _q2.slerp(T2, 1 - W.on); }
    arm.quaternion.copy(_qh).invert().multiply(_qa); fore.quaternion.copy(_qa).invert().multiply(_qb); hand.quaternion.copy(_qb).invert().multiply(_q2); arm.updateMatrixWorld(true);
  }
  b.neck.updateMatrixWorld(true); duck(an, W, yaw, dt);
}

/* the rings over his head lie back, as a beast's ears do, as far as lets the hammer and the arms that lift it by. Asked of the haft, the drum and
   both forearms as they are this frame, of a turn from `least` to hanging down behind him: the first that is clear, or else the clearest */
const RINGS = [[0.22, -0.02], [0.284, 0], [0.356, 0.02]], SEG = [0, 1, 2, 3].map(() => [v(0, 0, 0), v(0, 0, 0), 0]), HM = new THREE.Matrix4();
const apart = (p, [a, b, r]) => { _x.subVectors(b, a); const t = sat(_y.subVectors(p, a).dot(_x) / _x.lengthSq()); return _y.copy(a).addScaledVector(_x, t).distanceTo(p) - r; };
/* how near anything comes to them, laid back by `th` (and drawn in as they go: warden-kit.js has the same sum) */
const SHIFT = v(0, 0, 0), OFF = v(0, 0, 0), HR = new THREE.Matrix4();
function clearAt(th) { let c = 9; const cs = Math.cos(th), sn = Math.sin(th), draw = 1 - 0.4 * smooth(0.9, 1.9, th); for (const [r0, z] of RINGS) for (let a = 0; a <= 12; a++) { const r = r0 * draw, y = Math.sin(a * 0.2618) * r; _pole.set(Math.cos(a * 0.2618) * r + SHIFT.x, HINGE[0] + y * cs - z * sn + SHIFT.y, HINGE[1] + y * sn + z * cs + SHIFT.z).applyMatrix4(HM); for (const q of SEG) { const e = apart(_pole, q); if (e < c) { c = e; OFF.subVectors(_pole, _y); } } } return c; }
function layBack(f, W, least, dt) {
  const an = f.anim, b = an.b, sc = an.scale, it = an.item, i = f.rig.list.indexOf(b.head); if (!it || i < 0) return;
  it.updateWorldMatrix(true, false); b.neck.updateMatrixWorld(true); HM.multiplyMatrices(b.head.matrixWorld, f.rig.mesh.skeleton.boneInverses[i]);
  SEG[0][0].set(0, 0, 0.38).applyMatrix4(it.matrixWorld); SEG[0][1].set(0, 0, -0.9).applyMatrix4(it.matrixWorld); SEG[0][2] = 0.045 * sc; SEG[1][0].copy(SEG[0][1]); SEG[1][1].set(0, 0, -1.45).applyMatrix4(it.matrixWorld); SEG[1][2] = 0.16 * sc;
  [[b.foreR, b.handR], [b.foreL, b.handL]].forEach(([p, q], k) => { SEG[2 + k][0].setFromMatrixPosition(p.matrixWorld); SEG[2 + k][1].set(0, -0.1, 0).applyMatrix4(q.matrixWorld); SEG[2 + k][2] = 0.06 * sc; });
  SHIFT.copy(W.shift); let best = 9, at = least; _pole.set(0, HINGE[0], HINGE[1]).applyMatrix4(HM);
  if (Math.min(...SEG.map((q) => apart(_pole, q))) < 0.42 * sc) { best = -9; for (let th = least; th < 2.5; th += 0.15) {
    const c = clearAt(th);
    if (c > best + 0.004) { best = c; at = th; } if (c > 0.05 * sc) break;
  } }
  W.clear = best; W.lay = damp(W.lay, at, at > W.lay ? 20 : 5, dt);
  /* and where no turn of them is clear they slide off what is there: nothing holds them but the air */
  { const c = clearAt(W.lay) / sc; _x.set(0, 0, 0); if (c < 0.03 && OFF.lengthSq() > 1e-8) _x.copy(OFF).normalize().transformDirection(HR.copy(HM).invert()).multiplyScalar(0.03 - c); W.shift.multiplyScalar(Math.exp(-dt * (c > 0.05 ? 5 : 0))).addScaledVector(_x, Math.min(1, dt * 28)); if (W.shift.length() > 0.22) W.shift.setLength(0.22); f.rig.mesh.material.userData.shift.value.copy(W.shift); }
  if (W.watch) W.watch(clearAt(W.lay) / sc, best / sc, at, W.lay); f.rig.mesh.material.userData.lay.value = W.lay;
}

export function wardenPose(f) {
  const an = f.anim, was = an.update.bind(an), u = f.rig.mesh.material.userData, b = an.b, W = { up: 9, near: 0, slide: 0.3, far: 0, on: 1, butt: false, th: 0, ph: 0, yaw: 0, knee: 0, feet: [0, 1].map(() => ({ k: 0.8, u: -1, lift: 0 })), thud: false, breath: 0, puff: 0, wake: 0, open: 0, lay: 0, clear: 9, el: [0, 0], give: v(0, 0, 0), duck: v(0, 0, 0), shift: v(0, 0, 0) };
  f.stance = W; f.holds = WP.holds;
  const thud = (k) => { say('boss_step', f.pos, 1.1); if (G.player && G.player.zone === f.zone) { const d = f.dist(G.player); if (d < 16) G.cam.shake(k * (1 - d / 16)); } if (G.fx) for (let i = 0; i < 3; i++) G.fx.dust(_a.set(f.pos.x + f.fx * (i - 1) * 0.5, f.pos.y, f.pos.z + f.fz * (i - 1) * 0.5), 5); };
  an.update = (dt, s) => {
    if (f.dead && f.deadT >= WP.falls) { if (!W.fall) { u.gut.value = 1; u.life.value = 0; u.shift.value.set(0, 0, 0); u.open.value = u.lay.value = u.wake.value = 0; u.glow.value.setRGB(0, 0, 0); W.fall = new Fall(f); } u.blow.value.set(0, 0, 0, G.t); W.fall.step(dt); return; }
    { const m = f.rig.mesh, d = G.camera ? G.camera.position.distanceTo(f.pos) : 0; if (m.geometry === f.rig.near ? d > WP.far[0] : d < WP.far[1]) m.geometry = m.geometry === f.rig.near ? f.rig.far : f.rig.near; }
    const a = f.act, d = a && a.def, idle = f.ai === 'idle' && !a && !f.dead && f.mode !== 'stagger', still = Math.hypot(f.vel.x, f.vel.z) < 0.3;
    const down = f.mode === 'stagger' || (f.dead && f.deadT < WP.falls);
    /* waiting, and taking the hammer up */
    if (idle && still) { W.up = 0; const p = targetOf(f), far = p && !p.sneak ? f.dist(p) : 99; W.near = damp(W.near, 1 - smooth((f.row.sees || WP.sees)[1], (f.row.sees || WP.sees)[0], far), 1.6, dt); if (W.near > 0.1 && p) s.look = p.headPos(_h); } else if (W.up < 9) { W.up += dt; W.near = 1; if (a || down || W.up > WP.up) W.up = 9; }
    const tell = d && d.hit ? d.hit[0] : 0, end = d && d.hit ? d.hit[1] : 0;
    const want = W.up < 9 ? 0.2 : !a ? 0.24 : a.t < tell ? lerp(0.24, WP.slide[0], smooth(0, tell * 0.7, a.t)) : WP.slide[1]; W.slide = damp(W.slide, want, a && a.t >= tell ? 22 : 9, dt);
    s.gesture = (P) => {
      if (W.up < 9) { lay(P, W.up > 0 ? rising(W.up) : LEAN); if (!W.up) { P.head = lerp(LEAN[9], -0.06, W.near); P.lean += Math.sin(an.t * 0.9) * 0.008; } }
      else if (P.rw > 0.5) { P.lw = 1; P.lh.copy(P.rh).addScaledVector(P.rd, 0.24); }
    };
    /* down on a knee: quicker down than up, and heard as it lands */
    W.knee = down ? (f.dead || f.mt > WP.rise ? Math.min(1, W.knee + dt / WP.knee) : clamp(f.mt / WP.rise, 0, W.knee)) : Math.max(0, W.knee - dt / 0.2);
    if (down && W.knee > 0.8 && !W.thud) { W.thud = true; thud(0.35); } if (!down) W.thud = false;
    if (f.dead) { s.mode = 'stagger'; u.gut.value = smooth(0.12, 0.92, f.deadT); leaves(f, dt); }
    s.rest = W.knee > 0.001 && (down || !f.dead) ? { kind: 'knee', k: W.knee, h: 0, pose: kneel } : null;
    /* what is lit in him, and how far his plates stand open */
    let w = 0, o = 0; const life = !f.dead;
    if (d && d.hit) { w = a.t < tell ? smooth(tell * 0.12, tell, a.t) : a.t < end ? 1 : Math.max(0, 1 - (a.t - end) * 1.6); o = a.t < tell ? 0.75 * smooth(0, tell, a.t) : a.t < end ? 0.75 - 0.75 * smooth(tell, tell + 0.02, a.t) : 0.35 * Math.exp(-(((a.t - end - 0.2) / 0.16) ** 2)); if (a.spent && a.t < d.rest) o = Math.max(o, 1.35 * smooth(end, end + 0.5, a.t)); }
    if (W.up > 0 && W.up < 9) { const k = Math.sin(Math.PI * sat(W.up / WP.up)); w = Math.max(w, k); o = Math.max(o, 0.8 * k); } if (down) o = 1.2;
    if (a && a.string && !a.string.i && a.t < 0.62) { o = Math.max(o, 1.1 * Math.sin(Math.PI * sat(a.t / 0.62))); breathe(f, W, a.t, dt); } if (f.rate > 1) w = Math.max(w, 0.42 + 0.1 * Math.sin(an.t * 3.4));
    const k = 1 - Math.exp(-dt * 14); W.wake = w > W.wake ? w : W.wake + (w - W.wake) * k; W.open += (o - W.open) * k;
    u.glow.value.setRGB(0, 0, 0); u.wake.value = life ? W.wake : 0; u.open.value = W.open * (life || down ? 1 : 0.4); u.life.value = life ? (f.row.sees && idle ? W.near /* (a row with its own `sees` is an empty suit until you are by him: Session 3934) */ : 1) * (a && a.spent && a.t < (d.rest || 0) ? 0.6 + 0.3 * Math.abs(Math.sin(an.t * 9) * Math.sin(an.t * 5.3)) : 1) : 1;
    /* the wind of the place in his cloth, and his own going against it */
    { const cy = Math.cos(f.yaw), sy = Math.sin(f.yaw), q = U.uWind.value, k = WP.blows * (0.6 + 0.4 * q.z), wx = q.x * k - f.vel.x * 0.035, wz = q.y * k - f.vel.z * 0.035, m = 1; u.blow.value.set((wx * cy - wz * sy) * m, 0.022 * m, (wx * sy + wz * cy) * m, G.t); }
    was(dt, s);
    /* the feet of one on a knee: the one behind on its toes, the one before flat */
    if (W.knee > 0.001) { const e = smooth(0.2, 0.85, W.knee); for (const [ft, sh, p] of [[b.footL, b.shinL, 0], [b.footR, b.shinR, -1.15]]) { turnOf(sh, _q); _qa.setFromEuler(_E.set(p, f.yaw, 0, 'YXZ')); ft.quaternion.slerp(_q.invert().multiply(_qa), e); ft.updateMatrixWorld(true); } }
    /* the hips go before */
    let y = 0; if (d && d.hit && a.keys && a.t < end + 0.1) { sampleMove(a.keys, a.t + 0.13, _x, _y, _out); y = clamp((_out.twist - an.cur.twist) * WP.lead, -0.42, 0.42); } W.yaw = damp(W.yaw, y, 16, dt);
    /* a foot goes out to its place by a step of its own, one and then the other, and is heard: as he comes to stand, and before he swings */
    const wide = d && d.hit && a.t < end ? WP.apart[1] : WP.apart[0];
    W.feet.forEach((q, i) => { const free = an.feet[i].sw >= 0; if (q.u < 0 && Math.abs(q.k - wide) > 0.1 && W.feet[1 - i].u < 0 && an.feet[1 - i].sw < 0) { q.u = 0; q.from = q.k; q.to = wide; }
      if (q.u >= 0) { q.u += dt / 0.22; const e = smooth(0, 1, q.u); q.k = lerp(q.from, q.to, e); q.lift = free ? 0 : 0.055 * Math.sin(Math.PI * sat(q.u)); if (q.u >= 1) { q.u = -1; q.lift = 0; if (!free && !idle && G.fx) G.fx.dust(_a.setFromMatrixPosition((i ? b.footL : b.footR).matrixWorld), 2); } } });
    legs(an, W.yaw, W, dt);
    brace(an, W, f.yaw, dt);
    /* a blow from over his head: they are down his back before the hammer is up there */
    if (a && W.of !== a) { W.of = a; W.over = false; if (d.hit && a.keys) for (const q of [0.5, 0.8, 1]) { sampleMove(a.keys, tell * q, _x, _y, _out); if (_x.y > 1.4) W.over = true; } }
    layBack(f, W, d && d.hit && a.t < end ? (W.over ? Math.max(WP.laid, 2.3 * smooth(0, 0.3, a.t)) : WP.laid * smooth(0, tell * 0.6, a.t)) : 0, dt);
  };
}
const R = () => Math.random() - 0.5;   /* (what is only seen) */
/* he dies: what lit him runs out of the joints of the armour, and is gone before it reaches the floor */
const OUT = [['chest', 0, -0.12], ['foreR', 0, 0], ['foreL', 0, 0], ['shinR', 0, 0], ['shinL', 0, 0], ['head', 0.05, -0.12]];
function leaves(f, dt) {
  const fx = G.fx; if (!fx || f.deadT > 0.9) return; f.stance.puff += dt * 170;
  while (f.stance.puff > 1) { f.stance.puff--; const [n, y, z] = OUT[Math.floor(Math.random() * OUT.length)]; _a.set(R() * 0.1, y, z).applyMatrix4(f.anim.b[n].matrixWorld); fx.glow.emit(_a.x, _a.y, _a.z, R() * 0.9 + f.fx * 0.4, -0.4 - Math.random(), R() * 0.9 + f.fz * 0.4, 0.5 + Math.random() * 0.4, 0.05, 0.9, 1.0, 1.1, 0.7); }
}
/* the breath, as long as it is heard: what hangs in the air goes in at his breast, and comes out of the visor white */
function breathe(f, W, t, dt) {
  const fx = G.fx; if (!fx) return; W.puff += dt * (t < 0.26 ? 90 : 130); f.anim.b.head.updateWorldMatrix(true, false);
  while (W.puff > 1) { W.puff--;
    if (t < 0.26) { _a.set(0, -0.28, -0.12).applyMatrix4(f.anim.b.head.matrixWorld); _b.set(f.fx + R() * 2.6, R() * 1.8, f.fz + R() * 2.6).normalize().multiplyScalar(1.3 + Math.random()); fx.glow.emit(_a.x + _b.x, _a.y + _b.y, _a.z + _b.z, -_b.x * 3.6, -_b.y * 3.6, -_b.z * 3.6, 0.26, 0.05, 0.5, 0.55, 0.6, 0.55); }
    else { _a.set(R() * 0.1, 0.06 + R() * 0.05, -0.17).applyMatrix4(f.anim.b.head.matrixWorld); const q = 2.6 + Math.random() * 2.2; fx.soft.emit(_a.x, _a.y, _a.z, f.fx * q + R() * 0.9, -1.0 + R() * 0.7, f.fz * q + R() * 0.9, 0.55 + Math.random() * 0.45, 0.1, 0.9, 0.93, 0.97, 0.1, -0.5, 2.2, 0.75); } }
}
