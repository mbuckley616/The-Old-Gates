/* global THREE */
// How a body runs (Session 4094). Michael, 29 Dec 2026: "sprinting is really stiff, visually. Knees don't drive up very high, and the legs just reach outward more, which looks really goofy, especially when
// you have to pivot right/left quickly."
//
// The foot in the air went in a straight line from where it left the ground to where it came down, with a hop on it: the leg could only reach. Here the leg in the air has joints of its own, a thigh's angle and a knee's for each moment
// of the swing (`KEYS`), and is tied to the ground only as it leaves it and as it comes down. On the ground the foot stands still, rolls up on to its toe, and pushes off behind.
// What the body does with its weight comes from one thing, `ds` and `df`: how far its speed has got ahead of what it was a moment ago, to the side and forward. Setting off, it leans in to it; stopping, it sits back on its heels; turned, it leans in to the turn and the feet
// come down outside it.
//
//   runs(A, dt, s, v, vf, mode)     from HumanAnim.live, once a step: the stride of this body, or null where it walks, stands or does something else
//   RUN.way                         'driving', 'light' or 'heavy' (`WAYS`); 'old' is the way before Session 4094, for the look beside it (game/runlook.js) and nothing else
// Only the look: no speed, no distance and nothing spent is decided here. A walk is as it was (`FROM`).
import { clamp, damp, lerp, smooth, sat } from '../core/util.js';

const RAD = Math.PI / 180, TAU = Math.PI * 2, V3 = THREE.Vector3;
/* the leg in the air, from leaving the ground (0) to coming down (1): the thigh from hanging, forward; the knee's bend. Degrees */
const AT = [0, 0.16, 0.34, 0.52, 0.7, 0.86, 1];
const KEYS = { jog: { thigh: [-20, -15, 6, 27, 43, 38, 20], knee: [18, 48, 84, 86, 62, 32, 16] }, run: { thigh: [-26, -20, 14, 50, 77, 62, 26], knee: [16, 64, 119, 120, 95, 54, 22] } };
/* metres a second: from where a walk becomes a run, and from a jog to all there is */
const FROM = [2.5, 3.7], FULL = [4.9, 7.1];
export const WAYS = {
  driving: { name: 'driving', knee: 1, heel: 1, beat: 1, bob: 1, sink: 0, lean: 1, arm: 1, turn: 1, wide: 1 },
  light: { name: 'light', knee: 0.9, heel: 0.96, beat: 0.92, bob: 1.35, sink: -0.012, lean: 0.55, arm: 0.8, turn: 0.75, wide: 0.7 },
  heavy: { name: 'heavy', knee: 0.8, heel: 0.8, beat: 1.07, bob: 0.9, sink: 0.05, lean: 1.5, arm: 1.12, turn: 1.45, wide: 1.6 },
};
export const RUN = { way: 'driving' };
/* the length of a thigh and a shin, the ankle over the sole, and the toe before the ankle, on which the foot turns up (anim.js has the same) */
const THIGH = 0.43, SHIN = 0.425, ANKLE = 0.085, TOE = 0.165;
const _v = new V3();

const curve = (a, u) => { let i = 0; while (i < AT.length - 2 && AT[i + 1] < u) i++; const t = sat((u - AT[i]) / (AT[i + 1] - AT[i])), p = (k) => a[clamp(k, 0, a.length - 1)], h = AT[i + 1] - AT[i], m = (k) => (k <= 0 || k >= a.length - 1 ? 0.5 * (p(k + 1) - p(k - 1)) / h * 0.5 : (p(k + 1) - p(k - 1)) / (AT[k + 1] - AT[k - 1])), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p(i) + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * p(i + 1) + (t3 - t2) * h * m(i + 1); };

export class Stride {
  constructor() { this.k = 0; this.full = 0; this.vx = this.vz = 0; this.df = this.ds = 0; this.stop = 0; this.was = false; this.W = WAYS.driving; this.T = 0.6; this.duty = 0.24; this.land = 0.22; this.foot = [0, 1].map(() => ({ from: new V3(), an: new V3(), left: 0, k: 0, pf: 0 })); }
  step(A, dt, s, v, vf, mode) {
    const sc = A.scale, a = s.action, c = a && a.def && a.def.rush ? a : null, rush = !!c && c.held > 0 && !c.released, blow = !!a && !rush; this.rush = rush; this.ran = c ? this.ran || (rush && v > FROM[0]) : !a && this.ran && v < 0.3 && A.feet.some((f) => f.ak > 0.002); this.last = this.ran && blow;
    const W = (this.W = WAYS[RUN.way] || WAYS.driving), on = mode === 'move' && !s.skate && !s.rest && !s.sneak && !A.float && !blow /* a blow has the whole body, and lands as it was made to */, wind = s.swift || 0, off = blow ? 30 : 10;
    if (!(rush || this.last) || v < 0.3) this.off = false; else if (!this.off) { this.off = true; if (this.k < 0.3) this.sets(A, s); }
    if (!this.was) { this.was = true; this.vx = s.vx; this.vz = s.vz; }
    /* what the speed was: followed quickly enough that a start is over in three steps, and a turn in two */
    this.vx = damp(this.vx, s.vx, 5.5, dt); this.vz = damp(this.vz, s.vz, 5.5, dt);
    const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw), dx = (s.vx - this.vx) / sc, dz = (s.vz - this.vz) / sc, lim = 8 + 6 * wind, l = Math.hypot(dx, dz), q = l > lim ? lim / l : 1;
    this.df = on ? (-dx * sy - dz * cy) * q : damp(this.df, 0, off, dt); this.ds = on ? (dx * cy - dz * sy) * q : damp(this.ds, 0, off, dt);
    /* only forward, or nearly: one who goes sideways or back before an enemy steps as he did */
    const want = on && !s.block ? smooth(FROM[0], FROM[1], v) * smooth(0.45, 0.85, vf / Math.max(v, 0.1)) : 0;
    this.idle = v > 0.3 ? 0 : (this.idle || 0) + dt;   /* (one who turns right about is still for a moment, and has not stopped) */
    this.k = damp(this.k, !a && this.idle > 0 && this.idle < 0.1 ? this.k : want, blow ? 30 : rush && want > this.k ? 24 : 12, dt); if (this.k < 0.001) this.k = 0;
    this.full = damp(this.full, smooth(FULL[0], FULL[1], v), 9, dt); const F = this.full, go = sat(this.df / 6);
    this.go = go; this.brake = sat(-this.df / 6); this.stop = on && v < 2 ? this.brake : 0;
    /* a stride's time (the first steps are quicker), how much of it a foot is down for, and how far before the hips it comes down */
    this.T = lerp(0.68, 0.52, F) * W.beat * (1 - 0.32 * wind) * (1 - 0.14 * go); this.land = lerp(0.24, 0.21, F) - 0.13 * go + 0.16 * this.brake;
    this.duty = clamp(lerp(0.88, 0.8, F) * (1 + 0.18 * wind) / (Math.max(v, 2.5) * this.T), 0.13, 0.42);
    this.lean = (lerp(0.13, 0.2, F) + 0.1 * wind) * W.lean + 0.052 * this.df * (this.df > 0 ? 1 : 0.75); this.bank = clamp(this.ds * 0.058, -0.42, 0.42);
    if (blow && this.k < 0.02 && Math.abs(this.ds) + Math.abs(this.df) < 0.3) return this.last ? this : null;   /* what was left of the run is out of him: the blow is struck by the body it was made for */
    return this.k > 0 || this.ran || Math.abs(this.bank) > 0.002 || Math.abs(this.df) > 0.02 ? this : null;
  }
  /* a charge (`rush`, actors/player.js; Session 4167) is at its pace in a tenth of a second, from wherever the blow's own small step had the feet: the one that is in the air, or behind, goes first, and the other pushes off */
  sets(A, s) {
    const F = A.feet, w = (f) => (f.sw >= 0 ? 9 : 0) + (f.pos.x - s.x) * Math.sin(s.yaw) + (f.pos.z - s.z) * Math.cos(s.yaw); if (F[0].sw >= 0 && F[1].sw >= 0) return;
    A.phase = w(F[0]) > w(F[1]) ? 0.5 : 0;
  }
  /* a foot on the ground: how far it has come up on its toe, `p` of the way through its time there; and its ankle over it (`out`), where it stands at `f.pos` */
  down(p) { return -smooth(0.42, 1, p) * lerp(0.85, 1.12, this.full) + this.brake * 0.3 * (1 - smooth(0.1, 0.4, p)) - 0.12 * this.full * (1 - smooth(0, 0.25, p)); }
  ankle(f, sc, out) { const a = Math.max(0, -f.pitch), c = Math.cos(a), n = Math.sin(a), y = f.yaw, z = TOE - TOE * c + ANKLE * n; return out.set(f.pos.x - Math.sin(y) * z * sc, f.pos.y + (TOE * n + ANKLE * c) * sc, f.pos.z - Math.cos(y) * z * sc); }
  /* where a foot is to come down: `t` seconds from now */
  mark(s, sd, sc, t, out) {
    const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw), L = this.land * sc, side = (0.062 * this.W.wide + (this.bank * sd < 0 ? 0.05 : 0) * Math.min(1, Math.abs(this.bank) * 4)) * sd * sc - Math.sin(this.bank) * 0.5 * sc, lat = Math.max(side * sd, 0.02 * sc) * sd;
    return out.set(s.x + cy * lat + s.vx * t - sy * L, 0, s.z - sy * lat + s.vz * t - cy * L);
  }
  /* the ankle of a foot in the air, `u` of the way, into `f.run.an`; and the foot's own turn */
  swing(A, i, f, u, s, zone, left) {
    const sc = A.scale, R = this.foot[i], F = this.full, W = this.W, J = KEYS.jog, K = KEYS.run, sd = f.side, up = lerp(1, 0.72, this.go), th = lerp(curve(J.thigh, u), curve(K.thigh, u), F), kn = lerp(curve(J.knee, u), curve(K.knee, u), F), a = (th > 0 ? th * W.knee * up : th) * RAD, b = a - (kn * lerp(1, W.heel, smooth(0, 0.3, u) * (1 - smooth(0.7, 1, u)))) * RAD;
    const sy = Math.sin(s.yaw), cy = Math.cos(s.yaw), z = (THIGH * Math.sin(a) + SHIN * Math.sin(b)) * sc, y = (THIGH * Math.cos(a) + SHIN * Math.cos(b)) * sc, w = lerp(0.092, 0.075, F) * sd * sc, hy = s.y + (A.hy || 0.93) * sc;
    _v.set(s.x + cy * w - sy * z, hy - y, s.z - sy * w - cy * z);
    /* as it left the ground, and let go of soon */
    const e = 1 - smooth(0, 0.34, u); if (e > 0) _v.lerp(R.an.set(s.x + R.from.x, s.y + R.from.y, s.z + R.from.z), e);
    /* and down to its mark, drawn back as it comes, so that it is not thrown out before him */
    const h = smooth(0.7, 1, u); if (h > 0) { this.mark(s, sd, sc, left * 0.4, R.an); R.an.y = zone.groundAt(R.an.x, R.an.z, s.y + 0.6) + (ANKLE + 0.02 * F) * sc; _v.lerp(R.an, h); }
    R.pf = lerp(lerp(f.fromPitch || 0, b * 0.92 - 0.12, smooth(0, 0.3, u)), this.down(0), smooth(0.78, 1, u));
    /* over the ground; and in a charge, which is lower at its two ends, its toe as well */
    const g = zone.groundAt(_v.x, _v.z, s.y + 0.6), q = this.rush || this.last ? Math.max(0, -R.pf) : 0, lo = Math.max(ANKLE + 0.02, q < 2 ? TOE * Math.sin(q) + ANKLE * Math.cos(q) : 0) * sc; if (_v.y < g + lo) _v.y = g + lo;
    R.an.copy(_v); return R;
  }
  /* a foot in the air is eased round the leg that is down, when a hard turn has laid its way through it: `off`, how far to its own side it is held, comes and goes and is never a jump */
  clear(A, i, s, sc, dt) {
    const q = this.foot[i], O = A.feet[1 - i], x = q.an.x - O.an.x, z = q.an.z - O.an.z, sd = A.feet[i].side, cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), lat = (x * cy - z * sy) * sd, along = Math.abs(x * sy + z * cy), low = (q.an.y - O.an.y) / sc;
    const want = O.ak > 0.3 ? Math.max(0, 0.17 * sc - lat) * sat((0.34 * sc - along) / (0.2 * sc)) * sat((0.75 - low) / 0.3) * sat((Math.hypot(this.ds, this.df) - 4) / 4) : 0;
    q.off = damp(q.off || 0, Math.min(want, 0.3 * sc), 26, dt); q.an.x += cy * sd * q.off; q.an.z -= sy * sd * q.off;
  }
  /* where a foot stands of one who is stopping: one before him, on its heel, and the other a little behind, until his weight has come back over them. `out`: where it would stand */
  halt(A, i, s, sc, out) {
    const b = this.stop; if (b < 0.12) { this.front = -1; return; } if (!(this.front >= 0)) { const q = A.feet, w = (f) => -(f.pos.x - s.x) * Math.sin(s.yaw) - (f.pos.z - s.z) * Math.cos(s.yaw); this.front = w(q[0]) > w(q[1]) ? 0 : 1; }
    const d = (i === this.front ? 0.3 : -0.1) * Math.min(1, b * 1.6) * sc; out.x -= Math.sin(s.yaw) * d; out.z -= Math.cos(s.yaw) * d;
  }
  /* where the arms are: they answer the legs, the right with the left. The pose is eased after this at sixteen a second, so it is asked for that much sooner and that much larger */
  arms(P, ph, o) {
    const k = this.k; if (k <= 0) return; const F = this.full, W = this.W, w = TAU / this.T / 16, lead = Math.atan(w), g = Math.hypot(1, w), c = -Math.cos(ph + 0.35 + lead) * g /* the right arm forward, 1 */, A = lerp(0.52, 0.86, F) * W.arm, at = (q) => -0.2 - 0.06 * F + q * A, el = (q) => lerp(1.4, 1.62, F) + 0.3 * q, mix = (n, v) => { P[n] = lerp(P[n], v, k); };
    mix('aR', at(c)); mix('eR', el(c)); mix('aL', at(-c)); mix('eL', el(-c)); mix('ab', Math.max(P.ab, 0.13));
    if (!o.armed) return; const bob = -Math.cos(2 * (ph + lead * 0.7)) * 0.018, put = (h, x, y, z) => { h.x = lerp(h.x, x, k); h.y = lerp(h.y, y, k); h.z = lerp(h.z, z, k); };
    if (o.great) { /* a great blade across the breast, its point over the right shoulder, both hands to it */ put(P.rh, 0.07 - 0.02 * c, 1.11 + bob, -0.31); put(P.rd, 0.46, 0.86, -0.06 + 0.06 * c); P.lh.copy(P.rh).addScaledVector(P.rd, -0.2 / P.rd.length()); return; }
    /* a sword, an axe or a wand goes with the arm, low, its point ahead and up; a staff by its middle, level, at the hip */
    if (!o.bow) { put(P.rh, 0.27 - 0.03 * Math.max(0, c), 1.0 + 0.09 * Math.max(0, c) + bob, -0.12 - 0.19 * c * W.arm); if (o.staff) put(P.rd, 0.02, lerp(0.7, 0.3, F), -0.95); else put(P.rd, -0.1, 0.34 + 0.16 * c, -0.85); }
    if (o.bow || o.shield) { put(P.lh, -0.29, 1.03 + 0.05 * Math.max(0, -c) + bob, -0.17 + (o.bow ? 0.13 : 0.09) * c); }
  }
  /* the hips and the shoulders turn against each other: how far round the hips are (the right side forward), and the shoulders the other way */
  turn(ph) { const c = Math.cos(ph + 0.45), t = this.W.turn; return { hips: c * lerp(0.11, 0.17, this.full) * t, back: -c * lerp(0.15, 0.24, this.full) * t, drop: Math.cos(ph - 1.1) * -0.05 * t }; }
}
export function runs(A, dt, s, v, vf, mode) { if (RUN.way === 'old') { if (A.stride) { A.stride = null; for (const f of A.feet) f.ak = 0; } return null; } return (A.stride || (A.stride = new Stride())).step(A, dt, s, v, vf, mode); }
