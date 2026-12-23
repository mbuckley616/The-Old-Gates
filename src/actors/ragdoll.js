/* global THREE */
// A body gone limp (backlog 1.9; Michael's note of 10 Dec on the falls of Session 3187: "The moment they are killed,
// they go fully limp"). At the death the skeleton is read as a handful of points, one at each joint, and from then on
// those points fall under their own weight, held together only by the bones between them and by how far a joint can
// bend. They strike the ground, slide, drape over a slope and come to rest; the bones are laid along them each frame.
// A body is pushed the way the killing blow went, harder at the chest than at the feet. Nothing reads where a body
// lies, so the few rolls in here are cosmetic (CLAUDE.md, the co-op rules); the steps are of a fixed length, so a frame
// of any length gives the same fall. Once still, a body costs nothing.
import { Zones, World } from '../world/collide.js';

const V3 = THREE.Vector3, QT = THREE.Quaternion;
const _a = new V3(), _b = new V3(), _c = new V3(), _x = new V3(), _y = new V3(), _z = new V3(), _f = new V3(), _up = new V3(), _sd = new V3();
const _m = new THREE.Matrix4(), _q = new QT(), _qp = new QT(), _qw = new QT(), _s = new V3(), _p = new V3();
const H = 1 / 90, G = 9.8, ITER = 10;

/* the people: a point at each joint, the head's middle and the fist. [name, bone, offset in the bone's own space,
   radius against the ground, weight] */
const HUMAN = {
  pts: [
    ['pel', 'hips', 0, 0.12, 3], ['hR', 'thighR', 0, 0.08, 1.5], ['hL', 'thighL', 0, 0.08, 1.5],
    ['kR', 'shinR', 0, 0.06, 1], ['kL', 'shinL', 0, 0.06, 1], ['aR', 'footR', 0, 0.05, 0.7], ['aL', 'footL', 0, 0.05, 0.7],
    ['tR', 'toeR', 0, 0.035, 0.3], ['tL', 'toeL', 0, 0.035, 0.3],
    ['ch', 'chest', 0, 0.13, 3], ['nk', 'neck', 0, 0.07, 1], ['hd', 'head', [0, 0.1, 0], 0.11, 1.4],
    ['sR', 'armR', 0, 0.075, 1.2], ['sL', 'armL', 0, 0.075, 1.2], ['eR', 'foreR', 0, 0.05, 0.8], ['eL', 'foreL', 0, 0.05, 0.8],
    ['wR', 'handR', [0, -0.07, 0], 0.045, 0.5], ['wL', 'handL', [0, -0.07, 0], 0.045, 0.5],
  ],
  /* held at their length: the pelvis and the shoulders are each one piece, and the spine does not stretch */
  stiff: [['pel', 'hR', 'hL'], ['ch', 'nk', 'sR', 'sL'], ['pel', 'ch'], ['nk', 'hd'],
    ['hR', 'kR'], ['kR', 'aR'], ['aR', 'tR'], ['hL', 'kL'], ['kL', 'aL'], ['aL', 'tL'],
    ['sR', 'eR'], ['eR', 'wR'], ['sL', 'eL'], ['eL', 'wL']],
  /* kept between a share of their standing length: how far a joint bends, and what may not pass through what */
  range: [
    ['hR', 'sL', 0.8, 1.08], ['hL', 'sR', 0.8, 1.08], ['hR', 'sR', 0.82, 1.06], ['hL', 'sL', 0.82, 1.06], ['pel', 'nk', 0.86, 1.02],
    ['ch', 'hd', 0.8, 1.04], ['sR', 'hd', 0.75, 1.12], ['sL', 'hd', 0.75, 1.12],
    ['hR', 'aR', 0.42, 1], ['hL', 'aL', 0.42, 1], ['kR', 'tR', 0.86, 1.1], ['kL', 'tL', 0.86, 1.1],
    ['kR', 'ch', 0.5, 9], ['kL', 'ch', 0.5, 9], ['kR', 'kL', 0.6, 9], ['aR', 'aL', 0.5, 9], ['kR', 'sR', 0.55, 9], ['kL', 'sL', 0.55, 9],
    ['sR', 'wR', 0.3, 1], ['sL', 'wL', 0.3, 1], ['eR', 'ch', 0.7, 9], ['eL', 'ch', 0.7, 9],
    ['wR', 'ch', 0.3, 9], ['wL', 'ch', 0.3, 9], ['wR', 'pel', 0.5, 9], ['wL', 'pel', 0.5, 9], ['eR', 'pel', 0.6, 9], ['eL', 'pel', 0.6, 9],
  ],
  /* a knee bends only forward and an elbow only back: [upper, joint, lower, the trunk it is read from, +1 front / -1 back] */
  hinge: [['hR', 'kR', 'aR', 0, 1], ['hL', 'kL', 'aL', 0, 1], ['sR', 'eR', 'wR', 1, -1], ['sL', 'eL', 'wL', 1, -1]],
  /* the trunk's two frames, from which front and side are read: [root, top, right, left] */
  trunk: [['pel', 'ch', 'hR', 'hL'], ['ch', 'nk', 'sR', 'sL']],
  /* each bone laid along [from, to], turned about it by [right, left] (or, where the bone runs along that, by the trunk's front) */
  drive: [
    ['hips', 'pel', 'ch', 'hR', 'hL', 0], ['spine', 'mix', 'hips', 'chest'], ['chest', 'ch', 'nk', 'sR', 'sL', 1],
    ['neck', 'nk', 'hd', 'sR', 'sL', 1], ['head', 'nk', 'hd', 'sR', 'sL', 1],
    ['thighR', 'hR', 'kR', 'hR', 'hL', 0], ['shinR', 'kR', 'aR', 'hR', 'hL', 0], ['footR', 'aR', 'tR', 'hR', 'hL', 0],
    ['thighL', 'hL', 'kL', 'hR', 'hL', 0], ['shinL', 'kL', 'aL', 'hR', 'hL', 0], ['footL', 'aL', 'tL', 'hR', 'hL', 0],
    ['armR', 'sR', 'eR', 'sR', 'sL', 1], ['foreR', 'eR', 'wR', 'sR', 'sL', 1], ['handR', 'eR', 'wR', 'sR', 'sL', 1],
    ['armL', 'sL', 'eL', 'sR', 'sL', 1], ['foreL', 'eL', 'wL', 'sR', 'sL', 1], ['handL', 'eL', 'wL', 'sR', 'sL', 1],
  ],
  root: 'pel',
};

/* the beasts on the wolf's bones (the wolf and the deer): the trunk is one piece with a keel under it, so a body does
   not rest on its belly but goes over onto a flank (the old game's answer, Session 427) */
export const BEAST = {
  pts: [
    ['hp', 'hips', 0, 0.1, 2], ['sp', 'spine', 0, 0.1, 2], ['cp', 'chest', 0, 0.11, 2], ['kl', 'spine', [0, -0.15, 0], 0.05, 1],
    ['hl', 'hlU', 0, 0.075, 1], ['hr', 'hrU', 0, 0.075, 1], ['fl', 'flU', 0, 0.075, 1], ['fr', 'frU', 0, 0.075, 1],
    ['nk', 'neck', 0, 0.07, 1], ['hd', 'head', 0, 0.08, 1], ['ns', 'head', [0, -0.02, -0.33], 0.04, 0.5],
    ['t1', 'tail', 0, 0.035, 0.3], ['t2', 'tail2', 0, 0.03, 0.2], ['te', 'tail2', [0, -0.1, 0.14], 0.02, 0.1],
    ['flk', 'flL', 0, 0.04, 0.5], ['flf', 'flL', 'foot', 0.035, 0.4], ['frk', 'frL', 0, 0.04, 0.5], ['frf', 'frL', 'foot', 0.035, 0.4],
    ['hlk', 'hlL', 0, 0.04, 0.5], ['hlf', 'hlL', 'foot', 0.035, 0.4], ['hrk', 'hrL', 0, 0.04, 0.5], ['hrf', 'hrL', 'foot', 0.035, 0.4],
  ],
  stiff: [['hp', 'sp', 'cp', 'kl', 'hl', 'hr', 'fl', 'fr'], ['cp', 'nk'], ['nk', 'hd'], ['hd', 'ns'], ['hp', 't1'], ['t1', 't2'], ['t2', 'te'],
    ['fl', 'flk'], ['flk', 'flf'], ['fr', 'frk'], ['frk', 'frf'], ['hl', 'hlk'], ['hlk', 'hlf'], ['hr', 'hrk'], ['hrk', 'hrf']],
  range: [
    ['cp', 'hd', 0.72, 1.04], ['nk', 'ns', 0.78, 1.04], ['sp', 'hd', 0.8, 1.08], ['hp', 't2', 0.75, 1], ['t1', 'te', 0.7, 1],
    ['fl', 'flf', 0.5, 1], ['fr', 'frf', 0.5, 1], ['hl', 'hlf', 0.5, 1], ['hr', 'hrf', 0.5, 1],
    ['flk', 'cp', 0.6, 9], ['frk', 'cp', 0.6, 9], ['flf', 'cp', 0.45, 9], ['frf', 'cp', 0.45, 9],
    ['hlk', 'hp', 0.6, 9], ['hrk', 'hp', 0.6, 9], ['hlf', 'hp', 0.45, 9], ['hrf', 'hp', 0.45, 9], ['flf', 'frf', 0.4, 9], ['hlf', 'hrf', 0.4, 9],
  ],
  hinge: [],
  trunk: [['hp', 'cp', 'hr', 'hl']],
  /* a beast's trunk runs along its length, so its frames are read along the body: from the hips to the chest */
  drive: [
    ['hips', 'hp', 'cp', 'hr', 'hl', 0], ['spine', 'hp', 'cp', 'hr', 'hl', 0], ['chest', 'hp', 'cp', 'hr', 'hl', 0],
    ['neck', 'nk', 'hd', 'hr', 'hl', 0], ['head', 'hd', 'ns', 'hr', 'hl', 0], ['tail', 't1', 't2', 'hr', 'hl', 0], ['tail2', 't2', 'te', 'hr', 'hl', 0],
    ['flU', 'fl', 'flk', 'hr', 'hl', 0], ['flL', 'flk', 'flf', 'hr', 'hl', 0], ['frU', 'fr', 'frk', 'hr', 'hl', 0], ['frL', 'frk', 'frf', 'hr', 'hl', 0],
    ['hlU', 'hl', 'hlk', 'hr', 'hl', 0], ['hlL', 'hlk', 'hlf', 'hr', 'hl', 0], ['hrU', 'hr', 'hrk', 'hr', 'hl', 0], ['hrL', 'hrk', 'hrf', 'hr', 'hl', 0],
  ],
  root: 'hp',
  /* a beast is tipped a little toward one side as it dies, so that more often than not it ends on a flank */
  tip: 2.2, size: 0.62,
};

/* where a bone stands with the body at rest, from its parents' offsets: the bones' own positions are their rest
   offsets, all but the root's */
function restOf(bone) { const v = new V3(); for (let b = bone; b && b.isBone; b = b.parent) v.add(b.position); return v; }

// a frame from a direction and a hint for its side; `prev` keeps the last good side where the two run together
function frame(dir, side, front, prev, out) {
  _y.copy(dir).normalize();
  _x.copy(side).addScaledVector(_y, -side.dot(_y));
  let l = _x.length();
  if (l < 0.35) { _f.copy(front).addScaledVector(_y, -front.dot(_y)); const k = (0.35 - l) / 0.35; _x.multiplyScalar(1 - k).addScaledVector(_f, k * Math.sign(_f.dot(prev) || 1)); l = _x.length(); }
  if (l < 1e-4) _x.copy(prev).addScaledVector(_y, -prev.dot(_y));
  _x.normalize(); prev.copy(_x); _z.crossVectors(_x, _y);
  return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}

export class Ragdoll {
  static human(rig, s) { return new Ragdoll(rig, s, HUMAN); }
  static beast(rig, s) { return new Ragdoll(rig, s, BEAST); }
  constructor(rig, s, spec) {
    const b = rig.bones, R = Math.random;
    this.rig = rig; this.spec = spec; this.zone = Zones[s.zone] || World.zone; this.t = 0; this.acc = 0; this.still = 0; this.asleep = false; this.u = s.u || 0;
    rig.root.updateMatrixWorld(true);
    /* a bigger beast on the same bones (the deer) has a thicker trunk: its points are made fatter by its height */
    const sc = rig.root.scale.x, fat = spec.size ? Math.sqrt(restOf(b.hips).y / spec.size) : 1;
    /* the points, where the joints are now and where they stand at rest */
    this.n = spec.pts.length; this.idx = {}; this.p = []; this.o = []; this.r = []; this.w = []; const rest = [];
    spec.pts.forEach(([name, bone, off, r, m], i) => {
      /* a foot is as far under its shin's top as that stands off the ground */
      const bn = b[bone], lo = off === 'foot' ? new V3(0, -restOf(bn).y, 0) : off ? new V3(...off) : new V3();
      this.idx[name] = i; this.p.push(lo.clone().applyMatrix4(bn.matrixWorld)); rest.push(restOf(bn).add(lo).multiplyScalar(sc));
      this.r.push(r * sc * fat); this.w.push(1 / m);
    });
    /* the push the blow left, strongest high on the body; a body that died with no push (a fall) goes as it leans */
    let vx = s.vx || 0, vz = s.vz || 0; const vy = Math.min(s.vy || 0, 2);
    if (Math.hypot(vx, vz) < 0.3) { const a = R() * Math.PI * 2; vx = Math.sin(a) * 0.4; vz = Math.cos(a) * 0.4; }
    const low = Math.min(...this.p.map((q) => q.y)), high = Math.max(...this.p.map((q) => q.y)) - low || 1, twist = (R() - 0.5) * 1.2;
    const cx = this.p.reduce((a, q) => a + q.x, 0) / this.n, cz = this.p.reduce((a, q) => a + q.z, 0) / this.n, cy = low + high * 0.6;
    const tip = (spec.tip || 0) * (R() < 0.5 ? -1 : 1), tx = Math.cos(s.yaw) * tip, tz = -Math.sin(s.yaw) * tip;
    this.p.forEach((q) => {
      const k = 0.25 + 0.95 * ((q.y - low) / high), dx = q.x - cx, dz = q.z - cz, up = q.y - cy;
      this.o.push(q.clone().sub(_a.set(vx * k - dz * twist + tx * up, vy, vz * k + dx * twist + tz * up).multiplyScalar(H)));
    });
    /* the bones between the points, and how far a joint may bend, measured on the body standing */
    const I = this.idx, D = (i, j) => rest[i].distanceTo(rest[j]);
    this.stiff = [];
    for (const g of spec.stiff) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) { const a = I[g[i]], c = I[g[j]]; this.stiff.push([a, c, this.p[a].distanceTo(this.p[c])]); }
    this.range = spec.range.map(([a, c, lo, hi]) => { const d = D(I[a], I[c]); return [I[a], I[c], d * lo, d * hi]; });
    this.hinge = spec.hinge.map(([a, j, c, tr, sg]) => [I[a], I[j], I[c], tr, sg]);
    this.trunk = spec.trunk.map((t) => t.map((n) => I[n])); this.fronts = this.trunk.map(() => new V3());
    /* each bone, as it lay at the death: its turn in the world and the frame it is read in, so the first frame lies
       exactly as the last frame of life did and the body never jumps */
    this.trunkFrames();
    this.drive = spec.drive.map(([bone, from, to, r, l, tr]) => {
      const bn = b[bone], q0 = new QT(); bn.matrixWorld.decompose(_p, q0, _s);
      if (from === 'mix') return { bone: bn, mix: [b[to], b[r]], q0, q: new QT() };
      const d = { bone: bn, a: I[from], c: I[to], ra: I[r], la: I[l], tr, prev: new V3(), q0, q: new QT(), f0: new QT() };
      d.prev.subVectors(this.p[d.ra], this.p[d.la]); this.frameOf(d, d.f0); d.f0.invert(); return d;
    });
    this.byBone = new Map(this.drive.map((d) => [d.bone, d]));
    this.rootPt = I[spec.root]; this.rootBone = b[spec.pts[0][1]];
  }
  trunkFrames() {
    this.trunk.forEach(([a, c, r, l], i) => { _up.subVectors(this.p[c], this.p[a]); _sd.subVectors(this.p[r], this.p[l]); this.fronts[i].crossVectors(_up, _sd).normalize(); });
  }
  frameOf(d, out) { _a.subVectors(this.p[d.c], this.p[d.a]); _b.subVectors(this.p[d.ra], this.p[d.la]); return frame(_a, _b, this.fronts[d.tr], d.prev, out); }
  // a dead body struck again gives a little
  kick(dx, dz, k = 1) { this.asleep = false; this.still = 0; for (let i = 0; i < this.n; i++) this.o[i].addScaledVector(_a.set(dx, 0.2, dz), -1.2 * k * H * this.w[i]); }
  /* a living body that is carried or thrown (actors/taken.js): one point is held where its bearer has it, `{ name, x, y,
     z, free }`, with `free` leaving its height to the fall. It goes there over the frame's steps, not in the first, and
     a body so held does not go to sleep */
  pinTo(pin) {
    if (!pin) { this.pin = null; return; }
    const i = this.idx[pin.name], p = this.p[i];
    if (!this.pin) this.pin = { i, from: p.clone(), to: p.clone(), free: false };
    const q = this.pin; q.i = i; q.from.copy(p); q.to.set(pin.x, pin.y, pin.z); q.free = !!pin.free; q.k = 0;
    this.asleep = false; this.still = 0; if (this.t > 6) { this.u += this.t - 6; this.t = 6; }
  }
  step(dt, s) {
    this.t += dt; if (s.zone) this.zone = Zones[s.zone] || this.zone;
    /* a body that has lain long enough is left where it lies, and sinks with the root that carries it */
    if (this.t > 12) this.asleep = true;
    if (this.asleep) return false;
    this.acc = Math.min(this.acc + dt, H * 9);
    const n = Math.floor(this.acc / H); let i = 0;
    while (this.acc >= H) { this.acc -= H; if (this.pin) this.pin.k = ++i / n; this.sub(); }
    this.pose();
    return true;
  }
  sub() {
    const P = this.p, O = this.o, W = this.w, n = this.n, z = this.zone, vale = !!z.open;
    let moved = 0;
    for (let i = 0; i < n; i++) {
      const p = P[i], o = O[i], vx = (p.x - o.x) * 0.995, vy = (p.y - o.y) * 0.995, vz = (p.z - o.z) * 0.995;
      o.copy(p); p.x += vx; p.y += vy - G * H * H; p.z += vz;
    }
    for (let it = 0; it < ITER; it++) {
      for (const [a, c, L] of this.stiff) this.hold(a, c, L, L, 1);
      for (const [a, c, lo, hi] of this.range) this.hold(a, c, lo, hi, 0.8);
      if (it % 3 === 0) { this.trunkFrames(); for (const h of this.hinge) this.bend(h); }
      if (this.pin) { const q = this.pin, p = P[q.i]; p.x = q.from.x + (q.to.x - q.from.x) * q.k; p.z = q.from.z + (q.to.z - q.from.z) * q.k; if (!q.free) p.y = q.from.y + (q.to.y - q.from.y) * q.k; }
      /* the ground, and whatever stands on it */
      for (let i = 0; i < n; i++) {
        const p = P[i], r = this.r[i];
        let g = z.groundAt(p.x, p.z, p.y + 0.3); if (vale && g < -1.25) g = -1.25;
        if (p.y < g + r) {
          p.y = g + r;
          /* friction: a body on the ground keeps little of its slide */
          const o = O[i]; o.x += (p.x - o.x) * 0.55; o.z += (p.z - o.z) * 0.55; if (o.y < p.y - 0.02) o.y = p.y - 0.02;
        }
        if (it === ITER - 1 && z.resolve(p, r, p.y - r, r * 2)) { const o = O[i]; o.x = p.x; o.z = p.z; }
      }
    }
    for (let i = 0; i < n; i++) moved = Math.max(moved, P[i].distanceToSquared(O[i]));
    /* still for half a second, it is down for good */
    if (moved < 1.2e-7) { if ((this.still += H) > 0.5) this.asleep = true; } else this.still = 0;
  }
  hold(a, c, lo, hi, k) {
    const P = this.p, pa = P[a], pc = P[c];
    _c.subVectors(pc, pa); const d = _c.length();
    if (d < 1e-6 || (d >= lo && d <= hi)) return;
    const L = d < lo ? lo : hi, wa = this.w[a], wc = this.w[c], f = (d - L) / (d * (wa + wc)) * k;
    pa.addScaledVector(_c, f * wa); pc.addScaledVector(_c, -f * wc);
  }
  bend([a, j, c, tr, sg]) {
    const P = this.p, F = this.fronts[tr];
    _c.addVectors(P[a], P[c]).multiplyScalar(0.5); const d = _c.subVectors(P[j], _c).dot(F) * sg;
    /* a little give, and only half the way each pass: a joint pressed against the ground by its own hinge otherwise
       trembles between the two for seconds */
    const e = d + 0.03;
    if (e < 0) { P[j].addScaledVector(F, -e * sg * 0.4); P[a].addScaledVector(F, e * sg * 0.1); P[c].addScaledVector(F, e * sg * 0.1); }
  }
  // the bones laid along the points: each bone turned as its frame has turned since the death, from the root down
  pose() {
    const rig = this.rig, root = this.rootBone, par = root.parent;
    rig.root.updateMatrixWorld(true);
    this.trunkFrames();
    for (const d of this.drive) if (!d.mix) { this.frameOf(d, d.q).multiply(d.f0).multiply(d.q0); }
    for (const d of this.drive) if (d.mix) { const A = this.byBone.get(d.mix[0]), B = this.byBone.get(d.mix[1]); d.q.copy(A.q).slerp(B.q, 0.5); }
    par.getWorldQuaternion(_qp);
    root.position.copy(this.p[this.rootPt]); par.worldToLocal(root.position);
    this.place(root, _qp);
    root.updateMatrixWorld(true);
  }
  place(bone, parentQ) {
    const d = this.byBone.get(bone), wq = new QT();
    if (d) { bone.quaternion.copy(parentQ).invert().multiply(d.q); wq.copy(d.q); } else wq.copy(parentQ).multiply(bone.quaternion);
    for (const ch of bone.children) if (ch.isBone) this.place(ch, wq);
  }
  // the lowest and highest a body lies, for the tests
  span() { let lo = 1e9, hi = -1e9; for (const p of this.p) { lo = Math.min(lo, p.y); hi = Math.max(hi, p.y); } return [lo, hi]; }
}
