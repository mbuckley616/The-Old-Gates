/* global THREE */
// How a giant hare stands and goes (Session 3808). Its body is actors/hare-body.js; who rides one is game/ride.js, and what
// is its own under a rider game/hares.js. `HareAnim` is told what a horse's animator is told, and a little more.
//   the bound   the whole of a hare: both hind feet come down together, well in front of where the fore feet stood, and
//               throw her; she flies stretched flat; the fore feet come down one after the other and she vaults over them
//               with her back bent double; and the hind feet land first again. One pattern from a hop to flat out: what
//               changes with the pace is how long she is in the air, how far the back bends and how low the head goes.
//   the feet    are put where they stand and the legs are worked out to reach them (`hind`, `fore`), so that a planted
//               foot stays on its ground, up a slope and in every pose.
//   at rest     `s.act`: 'stand', 'graze', 'up' (on her haunches, the fore paws hanging, looking about), 'wash' (an ear
//               drawn down between the paws), 'scratch' (a hind foot at the neck), 'flat' (crouched, the ears laid back).
//   the ears    each turns by itself, to what it last heard (`hear`) or to nothing much; laid back as she runs.
//   the saddle  `saddle(out)`: the frame the saddle's own measures are true in, for the rider.
// Everything here is only seen. Every number is a first guess.
import { AT } from './hare-body.js';
import { Zones } from '../world/collide.js';
import { clamp, damp, angDelta, sat, smooth, lerp, TAU } from '../core/util.js';

const V3 = THREE.Vector3, _m = new THREE.Matrix4();
const ang = (v) => Math.atan2(v[1], v[0]), sub = (a, b) => [a[1] - b[1], a[2] - b[2]], len = (v) => Math.hypot(v[0], v[1]);   /* (in the plane she runs in: [up, back]) */
const turn = (v, t) => { const c = Math.cos(t), s = Math.sin(t); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
/* the legs' own lengths and lines, as built */
const LEG = {
  h: { root: sub(AT.hip, AT.hips), a: sub(AT.knee, AT.hip), b: sub(AT.hock, AT.knee), f: sub(AT.ball, AT.hock), side: 1 },
  f: { root: sub(AT.shoulder, AT.chest), a: sub(AT.elbow, AT.shoulder), b: sub(AT.wrist, AT.elbow), f: sub(AT.paw, AT.wrist), side: -1 },
};
for (const k in LEG) { const L = LEG[k]; L.la = len(L.a); L.lb = len(L.b); L.pa = ang(L.a); L.pb = ang(L.b); }

/* the poses at rest. y, z, p: the saddle's place against where it stands, and its tilt (nose up); l, h, c: the loin, the hips
   and the chest bent on it; n1, n2: the neck; hw: the head's own tilt, whatever carries it; fy, fz, fp: the fore paws (from
   the ground, along her, and how far they are folded); hz, hp: the hind feet along her and the heel's lift; ear: laid back; tl: the tail */
const K = ['y', 'z', 'p', 'l', 'h', 'c', 'n1', 'n2', 'hw', 'fy', 'fz', 'fp', 'hz', 'hp', 'ear', 'tl'];
const POSE = {
  stand: { y: -0.12, z: 0.02, p: 0.08, l: 0.1, h: 0.14, n1: -0.06, hw: 0.02, fz: -0.6, hz: 0.14, ear: -0.02 },
  watch: { y: -0.02, z: 0.03, p: 0.16, l: 0.1, h: 0.12, n1: 0.08, n2: 0.08, hw: 0.1, fz: -0.56, hz: 0.16, ear: -0.12 },
  graze: { y: -0.3, z: 0.05, p: -0.2, l: 0.22, h: 0.25, c: -0.25, n1: -1.0, n2: -0.5, hw: -0.55, fz: -0.78, hz: 0.12, ear: 0.25 },
  up: { y: 0.0, z: 0.42, p: 0.86, l: 0.1, h: 0.1, c: 0.1, n1: -0.36, n2: -0.4, hw: 0.16, fy: 1.0, fz: -0.36, fp: 1.7, hz: 0.12, hp: 0, ear: -0.05, tl: -0.6 },
  wash: { y: -0.08, z: 0.4, p: 0.72, l: 0.15, h: 0.15, c: -0.05, n1: -0.5, n2: -0.5, hw: -0.35, fy: 1.5, fz: -0.75, fp: 1.2, hz: 0.12, ear: 0.1, tl: -0.6 },
  scratch: { y: -0.12, z: 0.12, p: 0.3, l: 0.15, h: 0.15, n1: 0.0, n2: 0.0, hw: -0.1, fz: -0.5, hz: 0.2, ear: 0.35, tl: -0.3 },
  flat: { y: -0.52, z: 0.05, p: 0.0, l: 0.16, h: 0.2, c: 0.06, n1: -0.85, n2: -0.25, hw: 0.2, fz: -0.85, hz: -0.02, ear: 1.5 },
};
for (const k in POSE) for (const q of K) POSE[k][q] = POSE[k][q] || 0;
export const HARE_ACTS = Object.keys(POSE);
export const hareGait = (v) => (v < 3 ? 'hop' : v < 6 ? 'lope' : v < 11 ? 'run' : 'bound');

export class HareAnim {
  constructor(rig, r = Math.random) {
    this.rig = rig; this.b = rig.bones; this.root = rig.root; this.sc = rig.size || 1; this.t = r() * 20; this.phase = r(); this.go = 0; this.r = 0; this.duty = [0.5, 0.45];
    this.c = { ...POSE.stand }; this.pitch = 0; this.roll = 0; this.hy = 0; this.air = 0; this.fall = 0; this.jk = 0; this.tw = 0; this.sway = 0;
    this.ear = [0, 0]; this.earTo = [0, 0]; this.earT = [1 + r() * 2, 1.5 + r() * 2]; this.lag = 0; this.lagV = 0; this.was = [0, 0, 0, 0]; this.onStep = null; this.nose = 0; this.blink = 0;
    this.o = { bob: 0, rock: 0, w: 0, tr: 0, ca: 0, ga: 0, p2: 0, k: 0 }; this.rnd = r;
    this.feet = [0, 1, 2, 3].map(() => ({ y: 0.05, z: 0, p: 0, down: 1 }));
  }
  head(out) { return out.setFromMatrixPosition(this.b.head.matrixWorld); }
  /* something was heard at (x, z): an ear goes round to it, and the other after it */
  hear(x, z) { this.heard = { x, z, t: 2.4 }; }
  /* the saddle's own frame: a place on it as it was built is there in the world */
  saddle(out) { const a = AT.back; return out.multiplyMatrices(this.b.back.matrixWorld, _m.makeTranslation(-a[0], -a[1], -a[2])); }
  update(dt, s) {
    const b = this.b, sc = this.sc, zone = Zones[s.zone || 'vale'], v = Math.abs(s.v || 0) / sc, back = (s.v || 0) < 0, tn = Math.abs(s.turn || 0); this.t += dt; const t = this.t, c = this.c;
    const moving = v > 0.12 || tn > 0.5, act = moving ? 'stand' : POSE[s.act] ? s.act : s.alert ? 'watch' : 'stand', P = POSE[act], q = 1 - Math.exp(-(act === 'flat' || moving ? 9 : 4.5) * dt); for (const k of K) c[k] += (P[k] - c[k]) * q;
    this.act = act; this.go = damp(this.go, moving ? 1 : 0, moving ? 12 : 7, dt); this.r = damp(this.r, smooth(1.5, 13, v), 7, dt);
    const swf = smooth(17, 27, v) /* past the pace she was first drawn for she is longer in the air, so that a foot on the ground still stands on it (Session 4004) */, go = this.go, r = this.r * go, hz = v > 0.12 ? 1.25 + 0.07 * v : 1.5, d = this.duty; d[0] = damp(d[0], lerp(0.55, 0.21, smooth(1, 10, v)) - 0.045 * swf, 8, dt); d[1] = damp(d[1], lerp(0.5, 0.17, smooth(1, 10, v)) - 0.035 * swf, 8, dt);
    if (moving) this.phase = (this.phase + dt * hz) % 1; const p = this.phase, w2 = (a) => Math.cos(TAU * (p - a));
    // ---- the ground under her, fore and aft; her lean into a turn
    const fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw), yf = zone.groundAt(s.x + fx * 0.7 * sc, s.z + fz * 0.7 * sc, s.y + 1), yb = zone.groundAt(s.x - fx * 0.7 * sc, s.z - fz * 0.7 * sc, s.y + 1);
    this.air = damp(this.air, s.air ? 1 : 0, s.air ? 16 : 11, dt); const air = this.air, up = clamp((s.vy || 0) / 11, -1, 1); this.fall = damp(this.fall, up, 12, dt);
    this.pitch = damp(this.pitch, s.air ? 0 : clamp(Math.atan2(yf - yb, 1.4 * sc), -0.6, 0.6), 8, dt);
    this.jk = damp(this.jk, s.jink || 0, 20, dt); this.tw = damp(this.tw, clamp((s.turn || 0) * 0.11, -0.5, 0.5), 10, dt);
    this.roll = damp(this.roll, clamp((s.turn || 0) * v * 0.018, -0.24, 0.24) + this.jk * 0.42, 12, dt);
    // ---- the back: bent double as the hind feet come through, flat as she flies
    const still = 1 - go, breath = Math.sin(t * 2.1) * 0.006 * still, f0 = lerp(0.22, 1, this.r) * w2(0.93) - 0.12 * this.r, flex = lerp(f0 * go, -0.85 * this.fall + 0.25, air);
    const tilt = lerp(go * lerp(0.05, 0.17, this.r) * w2(0.19), 0.36 * this.fall, air), rise = lerp(go * (this.r * (0.07 * w2(0.34) + 0.11 * Math.cos(2 * TAU * (p - 0.35)) - 0.1) + (1 - this.r) * 0.05 * w2(0.34)), 0.05, air), low = Math.abs(this.jk) * 0.1;
    const thB = c.p * still + tilt, thL = thB + c.l * still + flex * 0.32 + breath, thH = thL + c.h * still + flex * (flex > 0 ? 0.42 : 0.24), thC = thB + c.c * still - flex * 0.26 - breath;
    const by = AT.back[1] + c.y * still + rise - low, bz = AT.back[2] + c.z * still + flex * 0.05;
    b.back.position.set(0, by, bz); b.back.rotation.set(thB, 0, 0); b.loin.rotation.set(thL - thB, -this.tw * 0.5, 0); b.hips.rotation.set(thH - thL, -this.tw * 0.5, 0); b.chest.rotation.set(thC - thB, this.tw * 0.6, 0);
    this.root.position.set(s.x, s.y, s.z); this.root.rotation.set(this.pitch, s.yaw, this.roll);
    // ---- the feet
    const at = (o, th, k, from) => { const u = turn(sub(AT[k], AT[from]), th); return [o[0] + u[0], o[1] + u[1]]; }, B0 = [by, bz], L0 = at(B0, thB, 'loin', 'back'), H0 = at(L0, thL, 'hips', 'loin'), C0 = at(B0, thB, 'chest', 'back');
    const OFF = [0, lerp(0.42, 0.47, this.r), 0.05, lerp(0.56, 0.6, this.r)], ZC = [lerp(0.22, 0.38, this.r), lerp(-0.58, -0.74, this.r)];
    const step = [0, 0, 0, 0];
    for (let i = 0; i < 4; i++) {
      const hind = i % 2 === 0, F = this.feet[i], k = hind ? 0 : 1, D = d[k], ph = (p - OFF[i] + 1) % 1, L = Math.min(v * D / hz, hind ? 1.55 : 1.3) * (back ? -1 : 1), z0 = ZC[k] - L / 2, z1 = ZC[k] + L / 2; let y = hind ? AT.ball[1] : AT.paw[1], z, fp, down = 1;
      if (ph < D) { const u = ph / D; z = lerp(z0, z1, u); fp = hind ? 1.35 * smooth(0.35, 1, u) * lerp(0.7, 1, this.r) : 0.9 * smooth(0.55, 1, u); }
      else { const u = (ph - D) / (1 - D), e = u * u * (3 - 2 * u); z = lerp(z1, z0, e) + (hind ? 0.5 : -0.12) * this.r * Math.sin(Math.PI * sat(hind ? u * 2.2 : u * 1.6 - 0.6)); down = 0; const h = hind ? lerp(0.16, 0.4, this.r) : lerp(0.16, 0.42, this.r); y += h * Math.sin(Math.PI * Math.pow(u, hind ? 0.75 : 0.9)); fp = hind ? lerp(1.35, 0.05, smooth(0.3, 0.72, u)) + this.r * 0.9 * Math.sin(Math.PI * sat(u * 2.1)) : lerp(0.9, -0.35, smooth(0.5, 1, u)) + 1.1 * Math.sin(Math.PI * sat(u * 1.5)); }
      if (this.was[i] > ph + 0.5 && moving && !s.air) step[i] = 1; this.was[i] = ph;
      /* standing: where the pose has it */
      const ry = (hind ? AT.ball[1] : AT.paw[1] + c.fy), rz = hind ? c.hz : c.fz, rp = hind ? c.hp : c.fp;
      y = lerp(ry, y, go); z = lerp(rz, z, go); fp = lerp(rp, fp, go); down = lerp(hind || c.fy < 0.05 ? 1 : 0, down, go);
      /* in the air: the hind feet trail as she goes up and come through under her as she comes down, the fore feet tucked and then reaching */
      if (air > 0.01) { const fl = 0.5 - 0.5 * this.fall, side = i > 1 ? 0.08 : 0; y = lerp(y, hind ? lerp(0.42, 0.3, fl) : lerp(0.72, 0.18, fl), air); z = lerp(z, hind ? lerp(1.78, 0.12, smooth(0.35, 1, fl)) + side : lerp(-0.92, -1.12, fl) - side, air); fp = lerp(fp, hind ? lerp(2.3, 0.5, smooth(0.3, 1, fl)) : lerp(1.5, -0.2, fl), air); down *= 1 - air; }
      F.y = y; F.z = z; F.p = fp; F.down = down;
    }
    /* one act moves a foot of its own: she draws an ear down through her paws, or gets a hind foot up to her neck */
    let earPull = 0; if (act === 'wash' && still > 0.6) { const u = (t * 0.55) % 1, e = u < 0.75 ? smooth(0, 0.75, u) : 1 - smooth(0.75, 1, u); this.pull = damp(this.pull || 0, 1, 5, dt); earPull = this.pull * (1 - 0.55 * e); for (const i of [1, 3]) { const F = this.feet[i]; F.y += 0.42 - 0.62 * e; F.z -= 0.16 - 0.12 * e; F.p = 0.4 + 0.6 * e; } } else this.pull = 0;
    this.scr = damp(this.scr || 0, act === 'scratch' && still > 0.6 ? 1 : 0, 6, dt); if (this.scr > 0.02) { const F = this.feet[0], j = Math.sin(t * 34) * 0.07; F.y = lerp(F.y, 1.36 + j, this.scr); F.z = lerp(F.z, -0.5 - j, this.scr); F.p = lerp(F.p, -0.75, this.scr); F.down *= 1 - this.scr; }
    const SIDE = ['l', 'l', 'r', 'r'];
    for (let i = 0; i < 4; i++) {
      const hind = i % 2 === 0, g = LEG[hind ? 'h' : 'f'], n = (hind ? 'h' : 'f') + SIDE[i], th = hind ? thH : thC, o = hind ? H0 : C0, F = this.feet[i], r0 = turn(g.root, th), A = [o[0] + r0[0], o[1] + r0[1]];
      let foot = turn(g.f, -F.p), e = [F.y - foot[0] - A[0], F.z - foot[1] - A[1]];
      /* a hock is never brought up so near the hip that the stifle would stand over her back: the heel gives first */
      if (hind && F.down < 0.5) for (let k = 0; k < 24 && len(e) < 0.7 && F.p > -0.4; k++) { F.p -= 0.07; foot = turn(g.f, -F.p); e = [F.y - foot[0] - A[0], F.z - foot[1] - A[1]]; }
      const l0 = len(e), l = clamp(l0, Math.abs(g.la - g.lb) + 0.06, (g.la + g.lb) * 0.992); if (l0 > 1e-4) e = [e[0] * l / l0, e[1] * l / l0];
      const cosA = clamp((g.la * g.la + l * l - g.lb * g.lb) / (2 * g.la * l), -1, 1), pa = ang(e) + g.side * Math.acos(cosA), kn = [Math.cos(pa) * g.la, Math.sin(pa) * g.la], pb = ang([e[0] - kn[0], e[1] - kn[1]]);
      const t1 = pa - g.pa, t2 = pb - g.pb, sx = i > 1 ? -1 : 1, out = hind ? 0.1 * r + 0.1 * air + (i === 0 ? 0.32 * this.scr : 0) : -0.03 * r;
      if (hind) { b[n + 'U'].rotation.set(t1 - th, 0, sx * out); b[n + 'M'].rotation.x = t2 - t1; b[n + 'L'].rotation.x = -F.p - t2; b[n + 'P'].rotation.x = F.down * clamp(F.p, 0, 1.45) - (1 - F.down) * 0.25; }
      else { b[n + 'U'].rotation.set(t1 - th, 0, sx * (out - this.pull * 0.22)); b[n + 'L'].rotation.x = t2 - t1; b[n + 'P'].rotation.x = -F.p - t2; }
    }
    // ---- the neck and the head: low and stretched as she runs, the head level whatever the back does
    let ly = 0; if (s.look && act !== 'graze' && act !== 'wash') ly = clamp(angDelta(s.yaw, Math.atan2(-(s.look.x - s.x), -(s.look.z - s.z))), -1.35, 1.35); else if (moving) ly = clamp((s.turn || 0) * 0.14, -0.5, 0.5); else if (act === 'up' || act === 'watch' || act === 'stand') { const u = t * 0.23 + this.earT[1] * 0; ly = Math.sin(Math.round(u) * 2.4 + 0.5) * (act === 'up' ? 0.85 : 0.4); }
    this.hy = damp(this.hy, ly, act === 'up' ? 6 : 4, dt); const nib = act === 'graze' ? Math.sin(t * 7) * 0.03 + Math.max(0, Math.sin(t * 0.9) - 0.8) * 1.2 : 0;
    const n1 = c.n1 * still - 0.42 * r + flex * 0.1 * go + air * 0.05 + nib * 0.4, n2 = c.n2 * still - 0.3 * r + air * 0.05 + nib * 0.3, hw = c.hw * still + 0.05 * r - (this.scr * 0.1) + nib * 0.2 - this.pitch * 0.5 * go;
    b.neck1.rotation.set(n1, this.hy * 0.35, 0); b.neck2.rotation.set(n2, this.hy * 0.3, 0); b.head.rotation.set(hw - thC - n1 - n2, this.hy * 0.35, this.hy * 0.08 + this.scr * 0.4);
    /* the nose is never still, and she chews what she crops */
    this.nose += dt * (act === 'graze' ? 9 : 5); b.jaw.rotation.x = -(0.5 + 0.5 * Math.sin(this.nose * (act === 'graze' ? 2.4 : 2))) * (act === 'graze' || (act === 'stand' && Math.sin(t * 0.31) > 0.5) ? 0.09 : 0.02) - r * 0.06;
    // ---- the ears
    if (this.heard) { this.heard.t -= dt; if (this.heard.t <= 0) this.heard = null; }
    const flat = (this.led = damp(this.led ?? 1, s.ridden ? 0.55 : 1, 5, dt)) /* (with someone on her back they are not laid into them) */ * lerp(c.ear * still + go * lerp(0.12, 1.12, this.r), 0.95, air * 0.8), acc = clamp(((rise - (this.y0 || 0)) / Math.max(dt, 1e-3)) * 0.16, -0.5, 0.5); this.y0 = rise; this.lagV += ((acc - this.lag) * 90 - this.lagV * 9) * Math.min(dt, 0.033); this.lag = clamp(this.lag + this.lagV * Math.min(dt, 0.033), -0.5, 0.5);
    for (let i = 0; i < 2; i++) {
      const sx = i ? -1 : 1; this.earT[i] -= dt;
      if (this.heard && (i === (this.heard.first ??= angDelta(s.yaw, Math.atan2(-(this.heard.x - s.x), -(this.heard.z - s.z))) > 0 ? 0 : 1) || this.heard.t < 1.9)) { this.earTo[i] = clamp(angDelta(s.yaw + this.hy, Math.atan2(-(this.heard.x - s.x), -(this.heard.z - s.z))), -2.4, 2.4); this.earT[i] = 1.2 + this.rnd(); }
      else if (this.earT[i] <= 0) { this.earT[i] = 0.7 + this.rnd() * (act === 'up' || act === 'watch' ? 1.6 : 4); this.earTo[i] = sx * (this.rnd() * 1.5 - 0.35); }
      this.ear[i] = damp(this.ear[i], this.earTo[i] * (1 - 0.75 * r) * (1 - 0.8 * sat(c.ear) * still), 9, dt);
      const e = i ? b.earR : b.earL, e2 = i ? b.earR2 : b.earL2, pl = i ? 0 : earPull; e.rotation.set(flat + Math.sin(t * 1.3 + i * 2) * 0.02 - pl * 1.35, this.ear[i], sx * (-0.1 - 0.12 * r + pl * 0.3)); e2.rotation.set(0.07 + flat * 0.1 + this.lag * (0.5 + r) - pl * 0.7 + r * 0.1, 0, 0);
    }
    // ---- the scut: up and white as she runs
    b.tail.rotation.set(c.tl * still - 0.5 * go * (0.4 + r) - air * 0.3 + Math.sin(TAU * p) * 0.12 * go, 0, this.tw * 0.6);
    { const o = this.o; o.bob = rise; o.rock = thB; o.w = go * (1 - smooth(2.5, 4, v)); o.tr = 0; o.ca = go * smooth(2.5, 5, v); o.ga = go * smooth(9, 13, v); o.p2 = p * TAU; o.k = this.r; }
    this.root.updateMatrixWorld(true);
    if (this.onStep) { const nm = hareGait(v); if (step[1]) this.onStep(1, nm); if (step[0]) this.onStep(0, nm); }
  }
}
