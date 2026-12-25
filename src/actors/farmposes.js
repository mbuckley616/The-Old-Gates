// How the farm's animals stand and step (Session 3586). A pose is a row of small matrices, a bone's three rows each,
// written straight into the texture that the whole herd is drawn from (render/livestock.js): no scene graph, so thirty
// animals cost what thirty little sums cost. `Pose` holds one animal's own breath, chewing, ears and tail.
import { TAU, sat, smooth, lerp, damp } from '../core/util.js';

/* the bones of a kind as numbers: each one's parent and its rest */
export function skeleton(bones) {
  const ix = {}; bones.forEach((b, i) => (ix[b[0]] = i));
  return { ix, n: bones.length, parent: bones.map((b) => (b[1] === null ? -1 : ix[b[1]])), rest: bones.map((b) => [b[2], b[3], b[4]]) };
}
export const MAX_BONES = 18, ROW = MAX_BONES * 3 * 4;
const W = new Float64Array(MAX_BONES * 12);

/* the pose `a` (three angles and three shifts a bone) as skinning matrices, from `at` in `out`; turned z, then x, then y */
export function write(sk, a, out, at) {
  for (let i = 0; i < sk.n; i++) {
    const k = i * 6, cx = Math.cos(a[k]), sx = Math.sin(a[k]), cy = Math.cos(a[k + 1]), sy = Math.sin(a[k + 1]), cz = Math.cos(a[k + 2]), sz = Math.sin(a[k + 2]);
    const r0 = cy * cz + sy * sx * sz, r1 = -cy * sz + sy * sx * cz, r2 = sy * cx, r3 = cx * sz, r4 = cx * cz, r5 = -sx, r6 = -sy * cz + cy * sx * sz, r7 = sy * sz + cy * sx * cz, r8 = cy * cx;
    const R = sk.rest[i], p = sk.parent[i], w = i * 12; let tx = R[0] + a[k + 3], ty = R[1] + a[k + 4], tz = R[2] + a[k + 5];
    if (p < 0) { W[w] = r0; W[w + 1] = r1; W[w + 2] = r2; W[w + 3] = tx; W[w + 4] = r3; W[w + 5] = r4; W[w + 6] = r5; W[w + 7] = ty; W[w + 8] = r6; W[w + 9] = r7; W[w + 10] = r8; W[w + 11] = tz; }
    else {
      const Q = sk.rest[p], q = p * 12; tx -= Q[0]; ty -= Q[1]; tz -= Q[2];
      for (let r = 0; r < 3; r++) { const A = W[q + r * 4], B = W[q + r * 4 + 1], C = W[q + r * 4 + 2]; W[w + r * 4] = A * r0 + B * r3 + C * r6; W[w + r * 4 + 1] = A * r1 + B * r4 + C * r7; W[w + r * 4 + 2] = A * r2 + B * r5 + C * r8; W[w + r * 4 + 3] = A * tx + B * ty + C * tz + W[q + r * 4 + 3]; }
    }
    for (let r = 0; r < 3; r++) { const j = w + r * 4, o = at + j; out[o] = W[j]; out[o + 1] = W[j + 1]; out[o + 2] = W[j + 2]; out[o + 3] = W[j + 3] - W[j] * R[0] - W[j + 1] * R[1] - W[j + 2] * R[2]; }
  }
}

/* one leg's swing at `f` of its stride: planted and driven back for `duty` of it, then folded and carried forward */
function step(f, duty, amp, fold) {
  if (f < duty) return [amp * (1 - 2 * f / duty), 0];
  const t = (f - duty) / (1 - duty); return [-amp * Math.cos(Math.PI * t), Math.pow(Math.sin(Math.PI * t), 0.8) * fold];
}

/* what sets a sheep's step from a cow's. `leg`: from the shoulder to the ground; `stride` at a walk, a trot and a run,
   and the speeds between which one becomes the next; `graze`: how the neck goes down to the grass, and the head on it;
   `drop`: how far the body goes down to lie; `bob`: how much a trot lifts it (a sheep's is stiff, and jolts) */
const QUAD = {
  sheep: { leg: 0.52, stride: [0.62, 0.95, 1.7], at: [0.9, 1.8, 3.6, 4.6], graze: [-1.32, 0.92, -0.13, -0.035], drop: 0.255, bob: 0.022, fold: [0.8, 0.95, 1.5], lie: [0.95, -2.5, 0.9, -1.95], carry: [-0.3, 0.2], chew: 8.5, tail: 0.5 },
  cattle: { leg: 0.8, stride: [1.15, 1.9, 2.9], at: [1.1, 2.0, 3.4, 4.6], graze: [-1.4, 0.95, -0.1, -0.05], drop: 0.47, bob: 0.02, fold: [0.7, 0.9, 1.3], lie: [1.0, -2.55, 0.95, -2.0], carry: [-0.1, 0.05], chew: 6.2, tail: 1 },
};
/* the order the feet fall in: [walk, trot, run] for each leg, of a stride */
const FEET = [['fL', 'gL', 0.25, 0.5, 0.5, 0], ['fR', 'gR', 0.75, 1.0, 0.58, 0], ['hL', 'kL', 0, 0, 0, 1], ['hR', 'kR', 0.5, 0.5, 0.08, 1]];

/* One animal's pose. `s` is what its mind says of it this frame: v (its speed), graze, lie, chew, alert, look (a turn of
   the head, radians), fowl also peck, scratch, flap, sit. `R` is a stream of its own, for fidgets */
export class Pose {
  constructor(family, sk, R, size, sink = 0) { this.sink = sink; /* a lamb and a calf stand higher under the belly: so much further down to lie */ this.f = family; this.sk = sk; this.R = R; this.size = size; this.a = new Float32Array(sk.n * 6); this.ph = R(); this.t = R() * 40; this.gz = 0; this.ly = 0; this.ch = 0; this.lk = 0; this.up = 0; this.ear = [0, 0]; this.earTo = [0, 0]; this.et = R() * 3; this.ft = R() * 6; this.sw = 0; this.flap = 0; this.pk = 0; this.sc = 0; this.hold = 0; }
  /* at once as `s` has it, with nothing eased: one that has just come into view */
  snap(s) { this.gz = s.graze || 0; this.ly = s.lie || 0; this.lk = s.look || 0; }
  set(b, rx = 0, ry = 0, rz = 0) { const k = this.sk.ix[b] * 6, a = this.a; a[k] = rx; a[k + 1] = ry; a[k + 2] = rz; }
  move(b, x, y, z) { const k = this.sk.ix[b] * 6 + 3, a = this.a; a[k] = x; a[k + 1] = y; a[k + 2] = z; }
  update(dt, s) { this.t += dt; if (this.f === 'fowl') this.fowl(dt, s); else this.quad(dt, s, QUAD[this.f]); }
  quad(dt, s, Q) {
    const v = s.v / this.size, go = sat(v / 0.25), tr = smooth(Q.at[0], Q.at[1], v), rn = smooth(Q.at[2], Q.at[3], v), of3 = (a, b, c) => lerp(lerp(a, b, tr), c, rn);
    this.gz = damp(this.gz, s.graze || 0, 2.6, dt); this.ly = damp(this.ly, s.lie || 0, 1.5, dt); this.lk = damp(this.lk, s.look || 0, this.f === 'cattle' ? 1.7 : 3.4, dt); this.ch = damp(this.ch, s.chew || 0, 4, dt); this.up = damp(this.up, s.alert || 0, 5, dt);
    const len = of3(...Q.stride); if (v > 0.03) this.ph = (this.ph + dt * v / len) % 1;
    const duty = of3(0.66, 0.5, 0.34), amp = Math.min(0.62, Math.asin(Math.min(0.9, len * duty / 2 / Q.leg))) * go, fold = of3(...Q.fold) * go, L = smooth(0, 1, this.ly), g = this.gz * (1 - L), t = this.t;
    /* lying down, a beast folds its fore legs first and lets the hind end down after; it gets up hind end first */
    const front = smooth(0, 0.6, this.ly), rear = smooth(0.35, 1, this.ly), tilt = (front - rear) * 0.32;
    const bob = Math.abs(Math.sin(TAU * (this.ph + 0.12))) * Q.bob * tr * (1 - rn) * go + 0.07 * rn * Math.sin(TAU * (this.ph - 0.1)), rock = 0.065 * rn * Math.cos(TAU * (this.ph - 0.18));
    const breath = Math.sin(t * (1.6 + 0.8 * rn)) * 0.004;
    this.move('hips', 0, bob + breath - (Q.drop + this.sink) * (front * 0.45 + rear * 0.55), 0);
    const pitch = rock - tilt * 0.9 + g * Q.graze[3]; this.set('hips', pitch, 0, 0.02 * Math.sin(TAU * this.ph) * go * (1 - rn));
    const cp = g * Q.graze[2] - 0.08 * rn * Math.sin(TAU * (this.ph - 0.45)); this.set('chest', cp, 0, 0);
    for (const [u, l, w, tt, r, hind] of FEET) {
      const [sw, fo] = step((this.ph + of3(w, tt, r)) % 1, duty, amp, fold), k = hind ? rear : front, base = pitch + (hind ? 0 : cp);
      this.set(u, lerp(sw - base, Q.lie[hind ? 2 : 0], k), 0, (l === 'kL' || l === 'gL' ? -1 : 1) * 0.1 * k); this.set(l, lerp(-fo * (hind ? 0.8 : 1), Q.lie[hind ? 3 : 1], k), 0, 0);
    }
    // -- the neck: down to the grass, up when something is seen; at a trot it is held stiff, a shade high
    const nod = Math.sin(TAU * this.ph * (tr > 0.5 ? 2 : 2) + 0.6) * 0.035 * go * (1 - tr * 0.6), crop = g * Math.sin(t * 5.1) * 0.045, roam = g * Math.sin(t * 0.55) * 0.16;
    this.set('neck', Q.carry[0] * (1 - 0.5 * this.up) + g * Q.graze[0] - 0.1 * L + 0.16 * this.up * (1 - g) + 0.12 * tr * (1 - g) + nod - 0.5 * rock, this.lk * 0.45 * (1 - 0.5 * g) + roam, 0);
    this.set('head', Q.carry[1] + g * Q.graze[1] + crop - 0.12 * this.up * (1 - g) - 0.06 * tr, this.lk * 0.6 + roam * 0.4, this.lk * -0.08);
    const cw = Math.max(this.ch, g), jw = t * Q.chew; this.set('jaw', -(0.02 + 0.075 * (0.5 + 0.5 * Math.sin(jw))) * cw, 0.09 * Math.sin(jw + 1.1) * cw, 0);
    // -- the ears, each its own way, and the tail
    if ((this.et -= dt) <= 0) { this.et = 0.8 + this.R() * 3; this.earTo[this.R() < 0.5 ? 0 : 1] = (this.R() - 0.35) * (this.up > 0.5 ? 0.3 : 0.9); }
    for (let k = 0; k < 2; k++) { this.ear[k] = damp(this.ear[k], this.earTo[k], 10, dt); this.set(k ? 'earR' : 'earL', 0, (k ? -1 : 1) * (this.ear[k] - 0.5 * rn), (k ? -1 : 1) * (0.25 * this.up - 0.2 * L)); }
    if ((this.ft -= dt) <= 0) { this.ft = this.f === 'cattle' ? 1.5 + this.R() * 5 : 3 + this.R() * 9; this.sw = 1; } this.sw = Math.max(0, this.sw - dt * (this.f === 'cattle' ? 0.55 : 1.4));
    const beat = this.f === 'cattle' ? Math.sin((1 - this.sw) * 11) : Math.sin(this.sw * 26), sway = beat * Math.sin(Math.PI * this.sw) * Q.tail;
    this.set('tail', 0.14 * go + 0.5 * rn, 0, sway * 0.75); this.set('tail2', 0.1 * go - 0.7 * L * (this.f === 'cattle' ? 0.4 : 0), 0, sway * 0.6);
  }
  fowl(dt, s) {
    const v = s.v / this.size, go = sat(v / 0.12), run = smooth(0.7, 1.4, v), len = lerp(0.24, 0.5, run); this.up = damp(this.up, s.alert || 0, 8, dt); this.ly = damp(this.ly, s.lie || 0, 2, dt); this.lk = damp(this.lk, s.look || 0, 16, dt);
    this.flap = damp(this.flap, s.flap || 0, s.flap ? 12 : 5, dt); this.pk = damp(this.pk, s.peck || 0, 9, dt); this.sc = damp(this.sc, s.scratch || 0, 7, dt);
    if (v > 0.02) this.ph = (this.ph + dt * v / len) % 1;
    const duty = lerp(0.62, 0.45, run), amp = Math.min(0.75, len * duty / 2 / 0.165) * go, fold = lerp(1.1, 1.4, run) * go, L = smooth(0, 1, this.ly), t = this.t, legs = [['fL', 'gL', 'tL', 0], ['fR', 'gR', 'tR', 0.5]];
    /* a hen's head stays where it was while her body walks up to it, and then is put forward: twice a stride */
    const h = (this.ph * 2) % 1, hold = h < 0.62 ? lerp(-0.024, 0.024, h / 0.62) : lerp(0.024, -0.024, smooth(0, 1, (h - 0.62) / 0.38));
    /* the peck: three quick ones and a look up */
    const c = (t * 0.62) % 1, dab = this.pk * (c < 0.72 ? 0.62 + 0.38 * Math.max(0, Math.sin(c / 0.72 * Math.PI * 6)) : lerp(0.62, 0, Math.sin((c - 0.72) / 0.28 * Math.PI)));
    const dip = -0.52 * dab - 0.3 * this.sc, bob = Math.sin(TAU * this.ph * 2) * 0.004 * go;
    this.move('hips', 0, bob - 0.112 * L - 0.012 * dab, 0); this.set('hips', dip + 0.1 * this.up - 0.12 * run * go + 0.14 * this.flap, 0, Math.sin(TAU * this.ph) * 0.06 * go);
    legs.forEach(([u, l, q, off], i) => {
      const [sw, fo] = step((this.ph + off) % 1, duty, amp, fold), side = Math.floor(t * 0.5) % 2 === i, k = this.sc * (side ? Math.pow(Math.max(0, Math.sin(t * 9)), 0.7) : 0);
      const a = lerp(sw - dip * 0.9 + k * (0.7 * Math.sin(t * 9 + 1.2)), 1.25, L), b = lerp(-fo - k * 0.7, -2.3, L); this.set(u, a, 0, 0); this.set(l, b, 0, 0); this.set(q, lerp(-(a + b) - dip - fo * 0.5, 0.6, L), 0, 0);
    });
    this.move('neck', 0, -0.02 * L, hold * go * (1 - run * 0.7)); this.set('neck', -1.05 * dab + 0.22 * this.up - 0.55 * L * 0.3, this.lk * 0.3, 0); this.set('head', -0.15 * dab - dip * 0.4 - 0.1 * this.up, this.lk, this.lk * 0.12);
    this.set('tail', -0.12 * this.up + 0.1 * dab + 0.03 * Math.sin(t * 2.1), 0, 0);
    const beat = Math.sin(t * 44), open = this.flap * (1.25 + 0.65 * beat); this.set('wingL', 0, 0.5 * this.flap, open + 0.05 * run); this.set('wingR', 0, -0.5 * this.flap, -open - 0.05 * run);
  }
}
export const familyOf = (kind) => (kind === 'cow' || kind === 'calf' ? 'cattle' : kind === 'hen' || kind === 'cock' ? 'fowl' : 'sheep');
