/* global THREE */
// How a body climbs (Session 3905). Michael, 28 Dec 2026: "left arm raises to reach higher while right arm stays anchored, right leg
// raises to complement left arm, and left leg stays anchored - switch to opposite arm/leg for next climbing movement".
//
// FOR ANY BODY ON THESE BONES THERE IS ONE CALL: put a WAY on the state its animator is handed, and move the body.
//
//     st.climb = wayOf({ p: [foot, head], out: [x, z], y0, step })      and then `anim.update(dt, st)` as ever; `st.climb = null` when it is off it
//
// The way is what is climbed; where the body is on it is read from where the body is (st.x, st.y, st.z), so nobody says how fast the hands go:
// they go as far as the body has gone, up or down, and one who stops hangs on both hands and both feet. A body whose maker does not use HumanAnim may
// call `climbBody(A, dt, s)` itself after its own pose: it asks of A only `b` (the bones), `scale`, `root`, `t` and `feet`.
//   p      the line its holds lie along, foot first: two points or more, [x, y, z]
//   out    which way is off it, toward the climber, [x, z]
//   frame  what it is fast to, if that moves: a Deck (world/deck.js). Then p and out are the deck's own
//   y0     the height of one of its rungs, and `step` from one to the next (the lowest is `lo`, or the line's foot; the highest `hi`, or its head)
//   kind   'rungs' (a ladder, a net, ratlines, a ship's side; the holds are `wide` either side of the line), 'rope' (hand over hand, the feet clasping it) or
//          'face' (rock or timber: holds a little out of true)
//   edge   what the hands go to at the top, [x, y, z]: a rail, a quay's lip. Without it the edge is looked for
// Near a way's `edge` the body goes over from hand under hand to a pull over a ledge, by how far there is left to go up; coming down it is the same, the other way.
// A ledge caught, or the last pull off a way's top, is `st.gesture = 'mantle'` with `st.u` (0 to 1 of the pull) and `st.reach` (how far the top is over the feet);
// `st.lip` says where its edge is, if that is known, and `st.deck` the Deck it is on. `st.climbOn` is a pull that ends still on the way.
// The player's are filled in from `p.man` (`way`, `on`, `lip`, `rise`: actors/player.js) and, for one who climbs at their own pace, `p.hung`.
//
// A hand or a foot that holds is a place on the way, and the arm and the leg are solved to it: it cannot slide. Nothing here decides anything: where the
// body is, how fast it goes and what it costs are its owner's.
import { clamp, lerp, sat, smooth, TAU } from '../core/util.js';
import { World } from '../world/collide.js';
import { waterAt } from '../world/land.js';
import { G } from '../game/ctx.js';
import { ik2 } from './anim.js';

const V3 = THREE.Vector3, QT = THREE.Quaternion, ARM = 0.28, FORE = 0.26, THIGH = 0.43, SHIN = 0.425, ANKLE = 0.085, HIPY = 0.98;
/* reach: how far over the feet a hand takes hold, and a foot. go: how far the body goes to a round of both pairs, about. swing: how much of a round a limb is off its hold.
   late: how much after the hand its foot sets off. hip: how far the hips hang from the holds. All by eye, of a body 1.8 m tall */
export const CLIMBS = { reach: 1.93, foot: 0.5, go: 0.86, swing: 0.42, late: 0.05, hip: 0.4, off: 0.07, settle: 0.17, into: 0.16, wide: [0.19, 0.13] };
const ROPE = { reach: 1.92, foot: 0.62, go: 0.74, hip: 0.27 };

/* how fast a way is gone up and down, in metres a second: a strong person with their gear on, who means to get there, `fast` with sprint held. One hand after another that is a move and
   three quarters a second on rungs and not quite one and a half on a rope (Michael, 28 Dec 2026: "too fast for all 3"; they had been four and a half; Session 3955). Whatever climbs asks here */
export const PACES = { rungs: { up: 0.75, fast: 1.25, down: 0.95, quick: 1.3 }, face: { up: 0.7, fast: 1.15, down: 0.85, quick: 1.15 }, rope: { up: 0.5, fast: 0.82, down: 0.7, quick: 0.7 } };   /* (`fast` a seventh more, and `quick`, down with sprint held where one cannot slide: his note of 28 Dec 2026; Session 3986) */
export const paceOf = (w, by = 1, run = false) => { const q = PACES[(w && w.kind) || 'rungs'] || PACES.rungs; return by < 0 ? -(run ? q.quick : q.down) : run ? q.fast : q.up; };
/* Down with sprint held is a slide, on a rope and on a ladder whose two poles can be held (a way's `rails`: how far each is from its middle; Session 3986, his word: "ropes and ladders, where you can
   slide down"). Battens, a net, the rungs of a rigging or a chain's links have nothing to run through the hands, and are climbed down quicker.
     slip(w, dt, on, left)   a step of it for whoever climbs at their own pace: `on`, is it asked for; `left`, how far there is to go. Hands back how far down one goes, or −1 when one is climbing.
                             `w.slip` is how fast, in metres a second, and 0 when it is no slide. It gathers, and it eases to `land` by the end of `left`; let go of, it brakes, and is a climb again
     room(p)                 how far down there is to go before the feet are on a floor, in the water, or over somebody's head (`room.floor`: it is not a head) */
export const SLIDE = { rope: { gain: 3.6, most: 3.4 }, rails: { gain: 4.6, most: 4 }, brake: 8, land: 0.9 };
export const slides = (w) => !!w && (w.kind === 'rope' || w.rails > 0);
export function slip(w, dt, on, left) {
  const was = w.slip || 0; if (!slides(w) || (!on && was <= 0)) { w.slip = 0; return -1; } if (left <= 0.002) { w.slip = 0; return 0; }
  const q = w.kind === 'rope' ? SLIDE.rope : SLIDE.rails, least = -paceOf(w, -1); let v = on ? Math.min(q.most, Math.max(was, least * 0.5) + q.gain * dt) : was - SLIDE.brake * dt;
  v = Math.min(v, Math.sqrt(SLIDE.land * SLIDE.land + 2 * SLIDE.brake * left)); if (!on && v <= least) { w.slip = 0; return -1; } w.slip = v; return Math.min(left, (was > 0 ? (was + v) / 2 : v) * dt);
}
/* down, and off it: the knees take it, and one stands a third of a second before one walks */
export function landed(p) { p.kneesT = G.t + 0.32; if (p.anim) p.anim.landK = 0.75; }
export function room(p) {
  const { x, y, z } = p.pos, sea = waterAt(x, z, y); let low = Math.max(World.zone.groundAt(x, z, y + 0.05), World.zone.land && y > sea - 0.6 ? sea - 0.6 : -1e9);
  room.floor = true;
  for (const L of [G.foes, G.folk, G.town, G.ally ? [G.ally] : null]) if (L) for (const f of L) { if (f === p || !f.pos || f.dead || f.away || (f.zone && f.zone !== p.zone)) continue; const h = f.pos.y + (f.height || 1.8) * (f.scale || 1); if (h > low && f.pos.y < y - 0.3 && Math.hypot(f.pos.x - x, f.pos.z - z) < 0.3 + (f.radius || 0.4)) { low = h; room.floor = false; } }
  return Math.max(0, y - low);
}
/* a body that is taken up a whole way at one asking (`p.man` with a `way`; actors/player.js), a step of it: at the way's pace until its feet are LAST.under below what it goes over, and then the pull, which
   takes LAST.secs whatever the climb was. `m.s` is how far it has come, so a deck may carry `m` along. Hands back how much of the pull is done, 0 to 1 */
export const LAST = { under: 0.45, secs: 0.95, u: 0.12 };
export function goUp(m, u, dt, run) {
  const h = m.y + (m.rise || 0) - m.y0; if (m.on) { const l = Math.hypot(m.x - m.x0, m.y - m.y0, m.z - m.z0); return u + dt * Math.abs(paceOf(m.way, m.y - m.y0, run)) / Math.max(l, 0.05); }
  const far = Math.max(0.001, h - LAST.under); m.s = m.s || 0; if (m.s < far) { m.k = Math.min(1, (m.k || 0) + dt / 0.3); m.s = Math.min(far, m.s + paceOf(m.way, 1, run) * m.k * dt); return LAST.u * m.s / far; }
  return Math.max(u, LAST.u) + dt * (1 - LAST.u) / LAST.secs;
}
/* one that is so low is a ledge, and as quick as a ledge */
export const tall = (m) => !!m.way && (m.on ? Math.abs(m.y - m.y0) > 0.5 * Math.hypot(m.x - m.x0, m.z - m.z0) : m.slow || m.y + (m.rise || 0) - m.y0 > 1.6) && !(m.secs > 1e4);

export function wayOf(o) {
  const l = Math.hypot(o.out[0], o.out[1]) || 1, p = o.p, step = o.step || 0.4, kind = o.kind || 'rungs';
  return { ...o, p, step, kind, out: [o.out[0] / l, o.out[1] / l], y0: o.y0 ?? p[0][1], lo: o.lo ?? p[0][1], hi: o.hi ?? p[p.length - 1][1], wide: o.wide || CLIMBS.wide, go: step * Math.max(1, Math.round((kind === 'rope' ? ROPE.go : CLIMBS.go) / step)) };
}

const _a = new V3(), _b = new V3(), _c = new V3(), _n = new V3(), _p = new V3(), _t = new V3(), _hip = new V3(), _pole = new V3(), _face = new V3(), _x = new V3(), _y = new V3(), _z = new V3(), _s = new V3(), _l = new V3();
const _q = new QT(), _qa = new QT(), _qb = new QT(), _qr = new QT(), _qh = new QT(), _qc = new QT(), _m = new THREE.Matrix4(), _E = new THREE.Euler();
const limb = () => ({ grip: 0, r: 0.026, ax: new V3(0, 1, 0), lay: new V3(0, 0, -1),   /* (`grip`: how far a hand is shut round something: its thickness `r`, the way it runs `ax`, thumb end first, and `lay`, the way the fingers go on to it if the arm has no better) */
  at: new V3(), dir: new V3(), pole: new V3(), w: 1 });
const posture = () => ({ x: 0, y: HIPY, z: 0, hx: 0, hy: 0, hz: 0, sx: 0, sy: 0, sz: 0, nx: 0, ny: 0, hand: [limb(), limb()], foot: [limb(), limb()] });
const NUMS = ['x', 'y', 'z', 'hx', 'hy', 'hz', 'sx', 'sy', 'sz', 'nx', 'ny'];
const W_ = posture(), L_ = posture();
const frac = (v) => v - Math.floor(v);
/* smooth(), read the other way */
const unsmooth = (v) => 0.5 - Math.sin(Math.asin(clamp(1 - 2 * v, -1, 1)) / 3);

/* the place on a way at height y of its own frame, `x` to the climber's right of its line, in the world */
function spot(w, y, x, out, lift = 0) {
  const P = w.p; let i = 0; while (i < P.length - 2 && P[i + 1][1] < y) i++;
  const a = P[i], b = P[i + 1], k = (y - a[1]) / ((b[1] - a[1]) || 1), X = lerp(a[0], b[0], k) + w.out[1] * x + w.out[0] * lift, Z = lerp(a[2], b[2], k) - w.out[0] * x + w.out[1] * lift;
  return w.frame ? w.frame.world(X, y, Z, out) : out.set(X, y, Z);
}
const rung = (w, y, up) => { const n = Math.floor((y - w.y0) / w.step + 0.36), h = w.y0 + n * w.step; return clamp(h, w.lo, up); };

// ---- on a way: hand over hand
function onWay(A, dt, s, w, C, P) {
  const sc = A.scale, rope = w.kind === 'rope', K = rope ? ROPE : CLIMBS, go = w.go, py = w.frame ? w.frame.local(_a.set(s.x, s.y, s.z), _b).y : s.y;
  /* how it is moving, and whether it has stopped: read off where it is */
  const v = C.py === null || !(dt > 0) ? 0 : (py - C.py) / dt; C.py = py; const still = Math.abs(v) < 0.12;
  C.dir += (clamp(v * 2, -1, 1) - C.dir) * (still ? 0 : 1 - Math.exp(-9 * dt)); C.r = clamp(C.r + (still ? dt : -dt) / CLIMBS.settle, 0, 1);
  /* how far round it is. The first pair's hold falls on a rung as it was laid */
  const f = rope ? 0.3 : CLIMBS.swing, s0 = w.y0 - K.reach * sc - go * f, ph = (py - s0) / go; C.ph = ph;
  const at = (k, off, sw, up, high, x, out, face, off2, side = 0) => {
    const q = ph - off, n = Math.floor(q), u = (q - n) / sw, hold = (j) => rung(w, s0 + go * (off + j + sw) + up, high);
    if (u >= 1) { C.pick[k] = -1; spot(w, hold(n), x, out, face); return 0; }
    /* off its hold: over from the last to the next, out from the face; and one who stops there puts it to the nearer */
    if (C.r <= 0) C.pick[k] = -1; else if (C.pick[k] < 0) C.pick[k] = u > 0.4 ? 1 : 0;
    const e = smooth(0, 1, u), r = C.pick[k] < 0 ? 0 : smooth(0, 1, C.r), g = lerp(e, C.pick[k] < 0 ? 0 : C.pick[k], r), h0 = hold(n - 1), h1 = hold(n), away = Math.sin(Math.PI * u) * (1 - r) * (h1 > h0 ? 1 : 0);
    spot(w, lerp(h0, h1, g), x + side * away * sc, out, face + off2 * away * sc); return away;
  };
  const shut = rope ? w.r : w.rails ? w.bar : 0; const hw = rope ? (w.r ? 0 : 0.012) : w.wide[0] * sc, fw = rope ? 0.045 : w.wide[1] * sc, j = (k) => (w.kind === 'face' ? [0.03, -0.02, -0.025, 0.02][k] * sc : 0), top = w.edge ? Math.min(w.hi, w.edge[1]) : w.hi, away = [0, 0, 0, 0];
  /* the left hand and the right foot, then the right hand and the left foot. On a rope one hand, the other, and both feet drawn up to clasp it again */
  away[1] = at(1, 0, f, K.reach * sc, top, -hw - j(1), P.hand[1].at, 0, rope ? 0.02 : CLIMBS.off, rope ? -0.13 : 0); away[0] = at(0, rope ? 0.32 : 0.5, f, K.reach * sc, top, hw + j(0), P.hand[0].at, 0, rope ? 0.02 : CLIMBS.off, rope ? 0.13 : 0);
  for (let i = 0; i < 2; i++) away[2 + i] = at(2 + i, rope ? 0.63 : (i ? 0.5 : 0) + CLIMBS.late, rope ? 0.35 : f, K.foot * sc, top - 0.9 * sc, (i ? -1 : 1) * (fw + j(2 + i)), P.foot[i].at, 0, rope ? 0.05 : CLIMBS.off * 1.3);
  /* sliding: both hands round it and the feet clasped to it, or on the poles and the insteps to the outsides of them; nothing is let go of and nothing is reached for */
  C.sl = clamp((C.sl || 0) + ((w.slip || 0) > 1.05 ? dt : -dt) / 0.16, 0, 1); const sl = smooth(0, 1, C.sl);
  if (sl > 0) {
    const R = w.rails || 0; for (let i = 0; i < 2; i++) { const e = i ? -1 : 1; spot(w, Math.min(top, py + (rope ? (i ? 1.5 : 1.76) : 1.4) * sc), rope ? e * hw : e * R, _t); P.hand[i].at.lerp(_t, sl); spot(w, py + (rope ? 0.4 + 0.05 * i : 0.2) * sc, rope ? e * fw : e * (R + 0.05), _t, 0); P.foot[i].at.lerp(_t, sl); away[i] *= 1 - sl; away[2 + i] *= 1 - sl; }
    C.dir = lerp(C.dir, -1, sl); C.r = Math.max(C.r, sl);
  }
  /* which pair is at it: 1 the left hand's, −1 the right's. Stopped, it hangs square */
  const live = 1 - 0.75 * smooth(0, 1, C.r), lean = Math.cos(TAU * (ph - f / 2)) * live, pulse = Math.cos(TAU * 2 * ph) * live, idle = smooth(0, 1, C.r), br = Math.sin(A.t * 1.7) * 0.007 * idle;
  /* the trunk: hung from the holds, over the side that holds */
  spot(w, py + 1.0 * sc, 0, _p); C.inv.copy(A.root.matrixWorld).invert(); _p.applyMatrix4(C.inv); spot(w, py + 1.45 * sc, 0, _c).applyMatrix4(C.inv);
  /* the side of a ship that stands out over the water: its rail is what the climb goes up to, and lower down the body is drawn in to where the holds are, the slower the further that is */
  C.wayOff = Math.max(0, Math.hypot(_p.x, _p.z) - 0.6);
  const slope = clamp(Math.atan2(_p.z - _c.z, 0.45), -0.35, 0.75);
  P.x = clamp(_p.x, -0.8, 0.8) + (rope ? 0.02 : 0.05) * lean * -1; P.y = HIPY + 0.022 * pulse + br - 0.03 * idle; P.z = clamp(_p.z + K.hip - 0.03 * pulse, -1.3, 0.6) + 0.03 * idle;
  P.hx = -slope - (rope ? 0.02 : 0.05); P.hy = (rope ? 0.06 : 0.15) * lean; P.hz = (rope ? 0.05 : 0.11) * lean;
  P.sx = -0.05 + 0.02 * pulse + br; P.sy = (rope ? -0.11 : -0.15) * lean; P.sz = (rope ? -0.08 : -0.125) * lean;
  /* the face to the next hold: up at it, or going down, past the shoulder at the foot */
  const up = C.dir; P.nx = lerp(0.16, up > 0 ? 0.42 : -0.5, Math.abs(up)) + slope * 0.4; P.ny = lerp(0, up > 0 ? 0.2 * lean : -0.42 * lean, Math.abs(up));
  if (sl > 0) { /* hung back from it, the knees bent, and the face past the right shoulder at what is under */ const q = Math.sin(A.t * 17) * 0.006 * sl; P.x += q; P.y -= (rope ? 0.03 : 0.09) * sl; P.z += (rope ? 0.03 : 0.05) * sl; P.hx += 0.1 * sl; P.sx += 0.05 * sl; P.sy = lerp(P.sy, -0.12, sl); P.nx = lerp(P.nx, -0.7, sl); P.ny = lerp(P.ny, -0.75, sl); }
  for (let i = 0; i < 2; i++) {
    const sd = i ? -1 : 1, H = P.hand[i], F = P.foot[i];
    /* a rope and a pole are held thumb up, a rung thumb inward; sliding, a hand goes from the rung to the pole */
    H.grip = shut ? 1 : 0; if (shut) { const k = rope ? 1 : sl, y = w.frame ? w.frame.local(H.at, _c).y : H.at.y; spot(w, y + 0.12, 0, _c); spot(w, y - 0.12, 0, _t); _c.sub(_t).normalize(); H.ax.set(w.out[1] * -sd, 0, w.out[0] * sd); if (w.frame) { w.frame.world(H.ax.x, 0, H.ax.z, H.ax).sub(w.frame.world(0, 0, 0, _t)); } H.ax.multiplyScalar(1 - k).addScaledVector(_c, k).normalize(); H.r = lerp(shut, rope ? shut : w.pole, k); H.lay.set(-0.3 * sd * k, 0.35 * (1 - k), -0.9); H.bar = 1 - k; }
    H.dir.set(rope ? -0.5 * sd : 0, 0.62, -0.78); H.pole.set(0.42 * sd, -0.85, 0.3); H.w = 1; H.air = away[i];
    F.dir.set(sd * (rope ? 0.5 : 0.16), rope ? -0.45 : 0.12 - 0.35 * away[2 + i], 0); F.pole.set((rope ? 0.5 : 0.62) * sd, 0.42, -0.72); F.w = 1; F.ball = rope ? 0.04 : 0.1;
  }
  return py;
}

// ---- over an edge: the hands on it, a pull, a press, a knee, a stand
function onEdge(A, dt, s, w, C, P, u, h) {
  const sc = A.scale, sy = Math.sin(s.yaw), cy = Math.cos(s.yaw);
  /* where the edge is, found once as it is taken: said by the way, or the first ground at the top's height going forward */
  if (!C.edge) {
    const E = C.edge = { x: 0, y: s.y + h, z: 0, l: null, f: null }, lip = w ? w.edge : s.lip;
    if (lip) { E.l = lip; E.f = w ? w.frame : s.deck; } else { let d = 0.75; for (let k = 0.1; k <= 0.8; k += 0.05) if (World.zone.groundAt(s.x - sy * k, s.z - cy * k, E.y + 0.15) > E.y - 0.12) { d = k; break; } E.x = s.x - sy * d; E.z = s.z - cy * d; }
    if (!lip && s.deck) { const q = s.deck.local(_a.set(E.x, E.y, E.z), _b); E.l = [q.x, q.y, q.z]; E.f = s.deck; }
    C.h0 = Math.max((lip ? (E.f ? E.f.world(lip[0], lip[1], lip[2], _p).y : lip[1]) : s.y + h) - s.y, 0.05);
  }
  const E = C.edge, D = E.f; if (E.l) { if (D) D.world(E.l[0], E.l[1], E.l[2], _p); else _p.set(...E.l); E.x = _p.x; E.y = _p.y; E.z = _p.z; }
  C.inv.copy(A.root.matrixWorld).invert(); _p.set(E.x, E.y, E.z).applyMatrix4(C.inv);
  const ex = _p.y, ez = Math.min(_p.z, 0.3), big = sat(C.h0 / 0.9), soft = smooth(0.1, 0.45, C.h0);   /* (in the body's own metres: how high the edge is over the feet, and how far on) */
  const pull = smooth(0.02, 0.3, u), press = smooth(0.26, 0.56, u), tip = smooth(0.1, 0.45, u) * (1 - smooth(0.6, 0.95, u)) * lerp(0.55, 1, big) * lerp(0.4, 1, soft), hold = (1 - smooth(0.62, 0.8, u)) * soft, drop = smooth(0.14, 0.58, u) * (1 - smooth(0.64, 0.98, u)) * lerp(0.6, 1, big) * lerp(0.35, 1, soft), stand = smooth(0.8, 1, u);
  P.x = 0.05 * smooth(0.3, 0.5, u) * (1 - smooth(0.7, 0.95, u)); P.y = HIPY - 0.44 * drop + 0.04 * pull * (1 - press); const near = clamp(-ez - 0.6, 0, 1.2) * sat(C.h0 / 0.5) * (1 - stand); P.z = 0.02 + 0.06 * (1 - pull) * big - near;   /* (drawn in to an edge that is further off than an arm) */
  P.hx = -0.8 * tip - 0.05; P.hz = 0.14 * smooth(0.2, 0.42, u) * (1 - smooth(0.55, 0.8, u)); P.hy = -0.1 * tip;
  P.sx = -0.03 - 0.15 * tip; P.sy = 0.09 * tip; P.sz = -0.05 * tip; P.nx = 0.3 * (1 - pull) * (1 - stand) + 0.42 * tip; P.ny = 0;
  for (let i = 0; i < 2; i++) {
    const sd = i ? -1 : 1, H = P.hand[i]; _t.set(sd * lerp(0.23, 0.2, press), ex + 0.012, ez - 0.05 - 0.04 * press); H.at.copy(_t).applyMatrix4(A.root.matrixWorld);
    /* the fingers over the lip and the wrist under it, then the palm flat on the top and the wrist over it */
    H.dir.set(-0.12 * sd, lerp(0.5, -0.12, press), -0.86); H.pole.set(lerp(0.6, 0.8, press) * sd, lerp(-0.75, 0.05, press), lerp(0.4, 0.62, press)); H.w = hold; H.grip = 0; H.air = 0; H.flat = press;
  }
  /* the right foot against the face, then over the lip and on to the top, where it stays; the left pushes off lower down, trails, and is brought up last */
  const knee = smooth(0.24, 0.42, u), over = smooth(0.38, 0.56, u), late = smooth(0.6, 0.86, u), R = P.foot[0], L = P.foot[1], front = Math.min(ez - 0.2, -0.14);
  const wall = ez + 0.13; R.at.set(0.13, lerp(Math.max(ex - 1.02, -0.05 + 0.1 * pull), ex + 0.02 + 0.1 * Math.sin(Math.PI * over), knee), lerp(wall, front, over));
  L.at.set(-0.11, lerp(Math.max(ex - 1.22, -0.14 + 0.12 * press), ex + 0.02 + 0.09 * Math.sin(Math.PI * late), late), lerp(Math.max(wall, 0.1 + 0.12 * press - near), Math.min(ez - 0.12, 0.03), smooth(0.66, 0.9, u)));
  /* the last of it is a body standing at the top, whatever the edge was */
  const down = smooth(0.84, 1, u); R.at.lerp(_t.set(0.1, h / sc, -0.02), down); L.at.lerp(_t.set(-0.1, h / sc, 0.02), down);
  R.dir.set(0.12, 0.15 * (1 - over), 0); L.dir.set(-0.1, lerp(-0.75 * press, 0, late), 0); R.pole.set(0.42, 0.3, -0.85); L.pole.set(-0.3, 0.2, -0.95);
  for (const F of P.foot) { F.at.applyMatrix4(A.root.matrixWorld); F.w = 1; F.ball = lerp(0.1, 0, F === R ? over : late); }
}

function mixed(P, Q, k) {
  for (const n of NUMS) P[n] += (Q[n] - P[n]) * k;
  for (let i = 0; i < 2; i++) {
    /* a hand at a time from the last hold to the edge */
    const e = smooth(i ? 0.35 : 0, i ? 1 : 0.65, k), H = P.hand[i], T = Q.hand[i], lift = Math.sin(Math.PI * e) * 0.06; H.at.lerp(T.at, e); H.at.y += lift; H.dir.lerp(T.dir, e); H.pole.lerp(T.pole, e); H.w = lerp(H.w, T.w, e); H.flat = (T.flat || 0) * e; H.grip *= 1 - smooth(0, 0.6, e);
    const g = smooth(i ? 0.2 : 0, i ? 1 : 0.8, k), F = P.foot[i], O = Q.foot[i]; F.at.lerp(O.at, g); F.dir.lerp(O.dir, g); F.pole.lerp(O.pole, g); F.ball = lerp(F.ball, O.ball, g);
  }
}

/* an arm or a leg is turned by the hinge it bends on: turned to face away from its elbow, one raised over the head has no answer, and the sleeve wrung itself thin.
   `_mid` of ik2 is not seen from here, so the joint is where its two turns say. (qa, qb: the two bones; e: 1 an elbow, −1 a knee) */
function hinge(qa, qb, from, to, pole, e) {
  _x.subVectors(to, from).cross(_l.copy(pole)).multiplyScalar(-e); if (_x.lengthSq() < 1e-8) return; _x.normalize();
  for (const q of [qa, qb]) { _y.set(0, 1, 0).applyQuaternion(q); _z.crossVectors(_x, _y).normalize(); _l.crossVectors(_y, _z); q.setFromRotationMatrix(_m.makeBasis(_l, _y, _z)); }
}
/* A hand shut round something (Session 4007; his note: "Hands while climbing the rope are a bit off"). It was laid beside the rope with its palm down and its wrist bent by up to 75 degrees. What is held goes through
   the hole the fingers make, which is where they say it is: PALM.on along them from the wrist, and its own half thickness off the palm. The hand is turned round it to lie with the forearm as near as a wrist can: `h` is
   the way the fingers go on to it, `e` how far they are raised along it, and the forearm's own way is not known until the arm is laid, so it is asked for a few times. `at` and `q`: where the wrist goes, and the hand's turn */
const PALM = { on: 0.084, off: 0.0085, most: 0.66, least: -0.3 };
/* how far shut the fingers are on a thing of that half thickness (actors/figure.js) */
const shutOn = (r) => clamp(0.63 - (r - 0.02) * 14.4, 0.3, 0.75);
const _gh = new V3(), _gn = new V3(), _gx = new V3(), _gf = new V3(), _gb = new V3(), _gq = new V3(), _ga = new QT(), _gc = new QT(), _gp = new V3(), _gr = new QT();
function gripOn(H, sd, sc, from, pole, at, q) {
  const T = H.ax, off = (H.r - PALM.off) * sc * sd, most = lerp(PALM.most, 0.25, H.bar || 0); _gb.copy(H.lay).applyQuaternion(_qr); _gf.subVectors(H.at, from).normalize();
  for (let n = 0; n < 5; n++) {
    const a = _gf.dot(T); _gh.copy(_gf).addScaledVector(T, -a); const l = _gh.length(); _gh.addScaledVector(_gb, 0.35).addScaledVector(T, -_gh.dot(T)).normalize();
    const f = Math.atan2(a, l), e = clamp(f - clamp(f * 0.55, -0.35, 0.6), PALM.least, most), c = Math.cos(e), s = Math.sin(e);
    _gn.copy(_gh).multiplyScalar(c).addScaledVector(T, s); _gq.copy(T).multiplyScalar(c).addScaledVector(_gh, -s); _gx.crossVectors(_gn, _gq); at.copy(H.at).addScaledVector(_gn, -PALM.on * sc).addScaledVector(_gx, off);
    ik2(from, at, ARM * sc, FORE * sc, pole, pole, _ga, _gc); _gf.lerp(_gb.set(0, -1, 0).applyQuaternion(_gc), 0.6).normalize(); _gb.copy(H.lay).applyQuaternion(_qr);
  }
  q.setFromRotationMatrix(_m.makeBasis(_gx, _gn.negate(), _gq.negate()));
}
// ---- the bones laid: the trunk, and then each limb solved to its place in the world
const list = (b) => [b.hips, b.spine, b.chest, b.neck, b.head, b.armR, b.foreR, b.handR, b.armL, b.foreL, b.handL, b.thighR, b.shinR, b.footR, b.thighL, b.shinL, b.footL];
function lay(A, s, P, C) {
  const b = A.b, sc = A.scale, B = C.bones, mv = C.k < 1; if (mv) for (let i = 0; i < B.length; i++) C.q[i].copy(B[i].quaternion); C.hp.copy(b.hips.position);
  b.hips.position.set(P.x, P.y, P.z); b.hips.quaternion.setFromEuler(_E.set(P.hx, P.hy, P.hz, 'YXZ'));
  b.spine.quaternion.setFromEuler(_E.set(P.sx, P.sy, P.sz, 'YXZ')); b.chest.quaternion.setFromEuler(_E.set(P.sx, P.sy, P.sz, 'YXZ'));
  b.neck.quaternion.setFromEuler(_E.set(P.nx * 0.45, P.ny * 0.5, 0, 'YXZ')); b.head.quaternion.setFromEuler(_E.set(P.nx * 0.55, P.ny * 0.5, 0, 'YXZ'));
  A.root.updateMatrixWorld(true); b.hips.matrixWorld.decompose(_p, _qh, _s); b.chest.matrixWorld.decompose(_p, _qc, _s); _qr.setFromAxisAngle(_y.set(0, 1, 0), s.yaw);
  for (let i = 0; i < 2; i++) {
    const F = P.foot[i], R = !i, th = R ? b.thighR : b.thighL, sh = R ? b.shinR : b.shinL, ft = R ? b.footR : b.footL;
    /* the ball of the foot is on the hold, the ankle behind it and over it */
    _qb.setFromEuler(_E.set(F.dir.y, s.yaw - F.dir.x, 0, 'YXZ')); _t.set(0, ANKLE + 0.012, F.ball).multiplyScalar(sc).applyQuaternion(_qb).add(F.at); _hip.setFromMatrixPosition(th.matrixWorld);
    _pole.copy(F.pole).applyQuaternion(_qr); C.foot.copy(_qb); ik2(_hip, _t, THIGH * sc, SHIN * sc, _pole, _pole, _qa, _qb); hinge(_qa, _qb, _hip, _t, _pole, -1); th.quaternion.copy(_qh).invert().multiply(_qa); sh.quaternion.copy(_qa).invert().multiply(_qb);
    /* a foot let down behind points along its shin and never past what an ankle has */
    ft.quaternion.copy(_qb).invert().multiply(C.foot); const an = 2 * Math.acos(clamp(Math.abs(ft.quaternion.w), 0, 1)); if (an > 0.85) ft.quaternion.copy(_q.identity().slerp(ft.quaternion, 0.85 / an));
    C.miss[2 + i] = Math.max(0, _hip.distanceTo(_t) - (THIGH + SHIN) * 0.998 * sc);
  }
  for (let i = 0; i < 2; i++) {
    const H = P.hand[i], R = !i, ar = R ? b.armR : b.armL, fo = R ? b.foreR : b.foreL, ha = R ? b.handR : b.handL, w = H.w; C.miss[i] = 0;
    if (w < 0.002) continue;
    /* the hand's own −y runs along the fingers and its −z is where the thumb is; the wrist is a palm back from the hold */
    _n.copy(H.dir).normalize().applyQuaternion(_qr); _t.copy(H.at).addScaledVector(_n, -0.075 * sc); _t.addScaledVector(_y.set(0, 0, 1).applyQuaternion(_qr), 0.02 * sc); if (H.flat) _t.y += 0.03 * sc * H.flat;
    _hip.setFromMatrixPosition(ar.matrixWorld); _pole.copy(H.pole).applyQuaternion(_qr); const gr = H.grip || 0; if (gr > 0) { gripOn(H, R ? 1 : -1, sc, _hip, _pole, _gp, _gr); _t.lerp(_gp, gr); } _face.copy(_pole).negate(); ik2(_hip, _t, ARM * sc, FORE * sc, _pole, _face, _qa, _qb); hinge(_qa, _qb, _hip, _t, _pole, 1); C.miss[i] = w > 0.95 ? Math.max(0, _hip.distanceTo(_t) - (ARM + FORE) * 0.998 * sc) : 0;
    /* the palm to the wall: its back is out behind, so the thumbs are inward and up */
    _y.copy(_n).negate(); _x.set(0, 0, 1).applyQuaternion(_qr); _x.lerp(_l.set(0, 1, 0), H.flat || 0); _x.multiplyScalar(R ? 1 : -1).addScaledVector(_y, -_x.dot(_y)); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0); _x.normalize(); _z.crossVectors(_x, _y);
    _q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); if (gr > 0) _q.slerp(_gr, gr); _face.set(0, 0, 0);
    const G = C.g; G.copy(_qc).invert().multiply(_qa); ar.quaternion.slerp(G, w); G.copy(_qa).invert().multiply(_qb); fo.quaternion.slerp(G, w); G.copy(_qb).invert().multiply(_q); ha.quaternion.slerp(G, w);
  }
  if (mv) { const e = smooth(0, 1, C.k); for (let i = 0; i < B.length; i++) { C.g.copy(B[i].quaternion); B[i].quaternion.copy(C.q[i]).slerp(C.g, e); } b.hips.position.lerpVectors(C.hp, C.v.copy(b.hips.position), e); }
  A.root.updateMatrixWorld(true);
}
/* both hands' fingers shut on what they hold (actors/figure.js asks `curl`) */
function fingers(A, P, on) { const c = A.rig && A.rig.curl; if (!c) return; for (let i = 0; i < 2; i++) { const k = i ? 'Lx' : 'Rx', t = i ? 'tL' : 'tR'; if (on && P.hand[i].grip) c[t] = (1 - (P.hand[i].air || 0)) * P.hand[i].grip; else delete c[t]; if (on) c[k] = P.hand[i].flat ? lerp(0.75, 0.05, P.hand[i].flat) : lerp(lerp(0.85, shutOn(P.hand[i].r), P.hand[i].grip || 0), 0.2, P.hand[i].air || 0); else delete c[k]; } }

/* after a body's own pose (actors/anim.js calls it each frame): lays it on what it climbs, or eases it off what it climbed. False when there is nothing to do */
export function climbBody(A, dt, s) {
  const w = s.climb || null, m = s.gesture === 'mantle'; let C = A.clb;
  if (!w && !m) {
    if (!C) return false; C.k = Math.min(C.k, 1) - dt / 0.13; if (C.k <= 0 || !(C.k <= 1)) { fingers(A, null, false); A.clb = null; return false; }
    /* off it: from how it was last laid to what it is now asked to do */
    const e = smooth(0, 1, C.k); C.bones.forEach((x, i) => { C.g.copy(C.end[i]); x.quaternion.slerp(C.g, e); }); A.b.hips.position.y += C.ey * e; A.root.updateMatrixWorld(true); return true;
  }
  if (!C) { const bones = list(A.b), q = () => bones.map((x) => x.quaternion.clone()); C = A.clb = { k: 0, r: 0, dir: 0, ph: 0, py: null, h0: 0, pick: [-1, -1, -1, -1], miss: [0, 0, 0, 0], edge: null, inv: new THREE.Matrix4(), foot: new QT(), g: new QT(), v: new V3(), hp: new V3(), ey: 0, bones, q: q(), end: q(), way: null }; }
  if (C.way !== w) { if (w) C.py = null; C.way = w; } if (!m && !w) C.edge = null; if (m && !w && s.u < C.u) C.edge = null; C.u = m ? s.u : 0;
  C.k = Math.min(1, Math.max(0, C.k) + dt / (w ? CLIMBS.into + 0.4 * (C.wayOff || 0) : 0.07)); const P = w ? W_ : L_; for (const H of P.hand) H.flat = 0;
  if (w) onWay(A, dt, s, w, C, P);
  C.over = 0; if (w ? w.edge : m) {
    /* near the top of a way it is the ledge's pull; how much of that is done is read from how much is left to go up, until the body goes on over */
    const h = s.reach || 0, high = 1.4 * A.scale, u0 = m && !s.climbOn ? clamp(s.u || 0, 0, 1) : 0, left = w ? w.edge[1] - C.py : h, u = w ? lerp(0.7 * unsmooth(sat(1 - left / high)), u0, smooth(0.55, 0.8, u0)) : u0, k = w ? smooth(high, high * 0.72, left) * (1 - smooth(0, 1, C.sl || 0)) : 1; C.over = k;
    if (k <= 0) C.edge = null; else { onEdge(A, dt, s, w, C, L_, u, h); if (w) mixed(P, L_, k); }
  }
  lay(A, s, P, C); fingers(A, P, true); C.bones.forEach((x, i) => C.end[i].copy(x.quaternion)); C.ey = A.b.hips.position.y - HIPY; if (Math.abs(C.ey) > 0.4) C.ey = 0;
  if (A.feet) for (let i = 0; i < 2; i++) { const f = A.feet[i], F = P.foot[i]; f.pos.copy(F.at); f.sw = -1; f.yaw = s.yaw; f.lift = 0; f.pitch = 0; }
  return true;
}
