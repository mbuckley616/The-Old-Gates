/* The slope that lets go (Session 4013; docs/regions/the-mark.md, section 5): the snow, as one sheet that is walked on as it is drawn, and what it does.

     set      it lies a metre deep. While somebody stands or walks on it, it is loaded (`load`, 0 to 1), and rock that stands through it, or any ground off it, takes the load off again
     warn     loaded past what it bears: a thump under the feet, cracks that open across it, balls of snow running down it. THE SIGN. `S.warn` seconds of it, always, wherever one stands
     run      it goes, from the top crack down, as one mass with a front; ahead of the front it still lies as it did. Whoever the mass reaches is carried down in it, and struck against what lies under it (KNOCK)
     rest     it lies in heaps at the foot. Whoever was carried is in it to the waist, and digs out by pressing attack. The slope is bare ice, and the hollow in it stands open
     settle   snow gathers again, over some minutes, and it is `set`

   WHAT IS FAIR, and is measured (tests: the session's devlog): one who runs for the nearest rock or edge when the sign comes is never reached, from any place on it. That is `warn`, the front's pace
   (`pace`, `gather`) and where the rocks stand (`S.rocks`), together: change one and measure again.
   WHAT IT COSTS (Session 4076; Michael, 29 Dec 2026: "Slope is cool, but needs to do damage as it carries you down"). Rock lies under the snow: every score of metres or so the one who is carried strikes it, is thrown
   over by it, and pays by how fast they go. A ride from the top is about half of a full bar, one from low down a blow or two, and somebody hurt already can die of it. The keys push across the slope while it carries:
   out over its side one is loose, and at a rock that stands through it one takes hold and is out of it. Nothing says so but the first blow.
   Timed by the game's clock (`dt` summed), never by frames. Nothing is saved: a world that is loaded finds the snow lying */
import { G, say } from '../game/ctx.js';
import { theirs } from '../game/challenge.js';
import { bind, canTake, free as drop, hold, loose, take } from '../actors/taken.js';
import { clamp, fbm, lerp, rng, sat, smooth, vnoise } from '../core/util.js';
import { lambert } from '../render/shared.js';
import { Input } from '../core/input.js';
import { Zones } from './collide.js';
import * as Land from './land.js';
import { S, natural, sillY } from './mark-heights-plan.js';

/* load: seconds of standing on it that it bears, and how soon a rock takes that off; the sign, seconds; the front, metres a second and how soon it has it; the mass, metres long and deep;
   how long it lies in heaps, and how long it takes to gather; digging out: how many seconds of quick presses, and after how long it lets go by itself */
const M4 = new THREE.Matrix4(), V_ = new THREE.Vector3(), W_ = new THREE.Vector3(), Q_ = new THREE.Quaternion(), E_ = new THREE.Euler();
export const RULE = { bears: 7.5, eases: 2.2, warn: 3.4, pace: 14, gather: 1.5, long: 40, deep: 2.5, rest: 60, settle: 150, dig: 3, most: 14 };
/* metres carried before the first blow, then from one to the next, about; what one costs at the front's full pace, as a share of a full bar, and at the least; how high it throws one, metres, and for how long; and how fast
   the keys push across, metres a second. First guesses, all but the whole, which was measured */
export const KNOCK = { first: 6, every: 23, hurt: 0.08, least: 0.035, up: 1.5, secs: 0.75, push: 5.5 };
/* its corners stand on the land's own, two metres apart, so that no land shows through where it lies thin */
const STEP = 2, U0 = -6, V0 = -54, NU = (S.run + 8 - U0) / STEP, NV = -V0 * 2 / STEP, LUMPS = 260, W = NU + 1;
const at = (u, v) => [S.x + u, S.z + v];
/* how much of the slab there is at a place: none past its edges, which wander */
export const cover = (u, v) => { const e = S.half + (fbm(u * 0.05, 3.1, 3, 841) - 0.5) * 9 - Math.abs(v), top = u - (fbm(v * 0.06, 8.4, 3, 843) - 0.5) * 9, low = S.long + (fbm(v * 0.05, 5.2, 3, 845) - 0.5) * 10 - u; return smooth(0, 5, e) * smooth(0, 1.6, top) * smooth(-4, 6, low); };
/* the heaps at the foot, as they lie after it has run */
const heap = (u, v) => smooth(S.long - 26, S.long + 4, u) * smooth(S.run + 1, S.run - 9, u + (fbm(v * 0.07, 2.2, 3, 847) - 0.5) * 12) * smooth(S.half + 5, S.half - 9, Math.abs(v)) * (1.0 + 1.5 * vnoise(u * 0.21, v * 0.21) + 0.5 * vnoise(u * 0.6 + 9, v * 0.6));
export const rockAt = (u, v, more = 0) => { for (const [a, b, r] of S.rocks) if ((u - a) ** 2 + (v - b) ** 2 < (r + more) ** 2) return true; return false; };

/* the front loses its pace over the last of its way */
const EASE = 24, ease = (F) => (F < S.run - EASE ? F : S.run - EASE * Math.exp(-(F - S.run + EASE) / EASE));

export class Snow {
  constructor(g) {
    this.state = 'set'; this.t = 0; this.load = 0; this.gone = 0; this.k = 1; this.front = -1; this.tail = -1; this.held = null; this.creak = 0; this.runs = 0; this.who = { id: 'mark:slide', kind: 'snow', name: '', zone: 'mark', dead: false, swingN: 0, pos: new THREE.Vector3() };
    const n = W * (NV + 1); this.land = new Float32Array(n); this.over = new Float32Array(n); this.slab = new Float32Array(n); this.pile = new Float32Array(n); this.y = new Float32Array(n);
    const H = S.hole;
    for (let j = 0; j <= NV; j++) for (let i = 0; i < W; i++) { const u = U0 + i * STEP, v = V0 + j * STEP, [x, z] = at(u, v), k = j * W + i; this.land[k] = Land.heightAt(x, z); const c = cover(u, v), near = u > H.u - 6 && u < H.u + 9 && Math.abs(v - H.v) < 7; this.over[k] = near ? Math.max(0, natural(x, z) - this.land[k]) : 0; this.slab[k] = c * S.deep * (0.86 + 0.28 * fbm(u * 0.08, v * 0.08, 3, 849)); this.pile[k] = heap(u, v); }
    const geo = new THREE.BufferGeometry(), P = this.P = new Float32Array(n * 3), N = this.N = new Float32Array(n * 3), C = this.C = new Float32Array(n * 3), I = [];
    for (let j = 0; j <= NV; j++) for (let i = 0; i < W; i++) { const k = j * W + i, [x, z] = at(U0 + i * STEP, V0 + j * STEP); P[k * 3] = x; P[k * 3 + 2] = z; N[k * 3 + 1] = 1; if (i < NU && j < NV) I.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); }
    for (const [name, a] of [['position', P], ['normal', N], ['color', C]]) geo.setAttribute(name, new THREE.BufferAttribute(a, 3)); geo.setIndex(I);
    this.mesh = new THREE.Mesh(geo, lambert({ vertexColors: true })); this.mesh.name = 'mark:heights:snow'; this.mesh.receiveShadow = true; this.mesh.castShadow = false; this.mesh.matrixAutoUpdate = false; g.add(this.mesh);
    this.lumps = this.makeLumps(); g.add(this.lumps); this.cracks = this.makeCracks(); g.add(this.cracks); this.lay(); geo.computeBoundingSphere(); geo.boundingSphere.radius += 8;
  }
  /* how deep it lies at a corner now. `less` and `more` (none till somebody asks) are a place's own that stands in it: how much of it comes there at all, and what is heaped there besides (mark-stones-wedge.js; Session 4046) */
  depth(k, u, v) { const d = this.lies(k, u, v); return this.less ? d * this.less[k] + this.more[k] : d; }
  lies(k, u, v) {
    const s = this.state; if (s === 'set' || s === 'warn') return this.slab[k] + this.over[k] * sat(this.slab[k] / 0.8) + this.pile[k] * 0.32;
    if (s === 'run') {
      if (u > this.front) return this.slab[k] + this.over[k] * sat(this.slab[k] / 0.8) + this.pile[k] * 0.32;
      const a = this.front - u, room = Math.max(smooth(S.half + 6, S.half - 6, Math.abs(v)), 0), mass = a < this.front - this.tail ? RULE.deep * smooth(-0.2, 4.5, a) * smooth(0, 13, this.front - this.tail - a) * (0.62 + 0.75 * vnoise((u - this.front * 0.8) * 0.28, v * 0.24)) * room * (rockNear(u, v)) : 0;
      return Math.max(mass, this.pile[k] * smooth(S.run - 34, S.run, this.front) * smooth(this.front + 1, this.front - 7, u), this.pile[k] * 0.32 * sat(1 - a / 4));
    }
    /* what has gathered again: the slope's own snow, last of all over the hollow's mouth; and the heaps sinking to what they were */
    const c = this.k; return this.slab[k] * smooth(0.05, 1, c) + this.over[k] * smooth(0.55, 1, c) * sat(this.slab[k] / 0.8) + this.pile[k] * lerp(1, 0.32, smooth(0, 1, c));
  }
  /* the sheet, laid as it is now */
  lay() {
    const { P, N, C, y } = this, bed = this.state === 'run' || this.state === 'rest' || this.k < 1;
    for (let j = 0, k = 0; j <= NV; j++) for (let i = 0; i < W; i++, k++) { const d = this.depth(k, U0 + i * STEP, V0 + j * STEP); y[k] = this.land[k] + (d < 0.04 ? -0.3 : d); P[k * 3 + 1] = y[k]; const old = d > 0.04 && this.pile[k] > 0.5 ? 0.93 : 1, blue = bed && d < 0.5 ? 0.9 : 1; const w = (d > 0.5 && this.state !== 'set' && this.state !== 'warn' && (this.state !== 'run' || U0 + i * STEP < this.front) ? 0.8 + 0.3 * vnoise(i * 0.9 + (this.state === 'run' ? this.front * 0.4 : 0), j * 0.9) : 1) * 0.95 + 0.07 * vnoise(i * 0.5 + j * 0.13, j * 0.09); C[k * 3] = 0.73 * old * blue * w; C[k * 3 + 1] = 0.82 * old * (0.5 + blue / 2) * w; C[k * 3 + 2] = 0.93 * old * w; }
    for (let j = 0, k = 0; j <= NV; j++) for (let i = 0; i < W; i++, k++) { const gx = (y[i < NU ? k + 1 : k] - y[i ? k - 1 : k]) / (STEP * (i && i < NU ? 2 : 1)), gz = (y[j < NV ? k + W : k] - y[j ? k - W : k]) / (STEP * (j && j < NV ? 2 : 1)), l = Math.hypot(gx, 1, gz); N[k * 3] = -gx / l; N[k * 3 + 1] = 1 / l; N[k * 3 + 2] = -gz / l; }
    for (const a of ['position', 'normal', 'color']) this.mesh.geometry.attributes[a].needsUpdate = true;
  }
  /* its top at a place, on the very triangle that is drawn there; nothing where none lies */
  top(x, z) {
    const a = (x - S.x - U0) / STEP, b = (z - S.z - V0) / STEP, i = Math.floor(a), j = Math.floor(b); if (i < 0 || j < 0 || i >= NU || j >= NV) return -1e9;
    const p = a - i, q = b - j, k = j * W + i, y = this.y, L = this.land, f = (A) => (p + q <= 1 ? A[k] + (A[k + 1] - A[k]) * p + (A[k + W] - A[k]) * q : A[k + W + 1] + (A[k + W] - A[k + W + 1]) * (1 - p) + (A[k + 1] - A[k + W + 1]) * (1 - q)), t = f(y); return t > f(L) + 0.02 ? t : -1e9;
  }
  /* what a foot finds: none for the one it is carrying */
  floor(x, z) { return this.held ? -1e9 : this.top(x, z); }

  /* the slab broken up: lumps of it that tumble in the mass, lie in the heaps, and go as the snow gathers */
  makeLumps() {
    const geo = new THREE.IcosahedronGeometry(0.62, 0), A = geo.attributes.position; for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i), z = A.getZ(i), k = 0.62 + 0.75 * vnoise(x * 3 + 7, y * 3 + z * 2); A.setXYZ(i, x * k * 1.25, y * k * 0.62, z * k); } geo.computeVertexNormals();
    const m = new THREE.InstancedMesh(geo, lambert({ color: 0xffffff }), LUMPS), c = new THREE.Color(), q = rng('mark:slide:lumps'); m.name = 'mark:heights:lumps'; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.visible = false;
    this.L = Array.from({ length: LUMPS }, (_, i) => { const w = q(); c.setRGB(0.66 + 0.1 * w, 0.76 + 0.08 * w, 0.9); m.setColorAt(i, c); return { a: 0.4 + 34 * q() ** 1.7, v: q.range(-1, 1) * (S.half - 5), s: 0.35 + 0.95 * q() ** 2.2, r: q() * 6.28, up: q.range(-0.1, 0.35), spin: q.range(0.5, 1.1) }; }); return m;
  }
  placeLumps() {
    const m = this.lumps; if ((m.visible = this.state === 'run' || this.state === 'rest' || (this.state === 'settle' && this.k < 0.9))) { const k = this.state === 'settle' ? 1 - this.k / 0.9 : 1;
      this.L.forEach((l, i) => { const u = this.front - l.a, [x, z] = at(u, l.v), y = u > 1 ? this.top(x, z) : -1e9, on = y > -1e8 && !rockAt(u, l.v, 0.6), s = on ? l.s * k * sat(u / 8) : 0.001, a = l.r + u * l.spin / Math.max(0.5, l.s); M4.compose(V_.set(x, on ? y + l.up * l.s * k : -50, z), Q_.setFromEuler(E_.set(l.r, l.r * 3, -a)), W_.set(s, s, s)); m.setMatrixAt(i, M4); }); m.instanceMatrix.needsUpdate = true; }
  }

  makeCracks() {
    /* one crack where it will break, all across the top; and three short ones lower. `w` widens them: a hair as it lies, a hand's breadth and more as the sign */
    this.lines = [[4.5, -0.93, 0.93, 1], [29, -0.8, -0.05, 0.6], [54, 0.05, 0.75, 0.6], [79, -0.6, 0.2, 0.5]].map(([u, a, b, k], n) => { const o = [], m = Math.round((b - a) * S.half / 1.6); for (let i = 0; i <= m; i++) { const v = lerp(a, b, i / m) * S.half; o.push([u + (fbm(v * 0.09, n * 7.7, 3, 851) - 0.5) * 9 + (i % 2 ? 0.35 : -0.35), v, k * Math.sin(Math.PI * i / m) ** 0.4]); } return o; });
    /* each is a step: the snow below it has sunk, so that a low blue face looks down the slope, and can be seen from the foot of it. Four corners to a place: the face's foot and head, and the white over it */
    let n = 0; const I = []; for (const L of this.lines) { for (let i = 0; i < L.length - 1; i++) { const a = n + i * 4; I.push(a, a + 1, a + 4, a + 4, a + 1, a + 5, a + 2, a + 3, a + 6, a + 6, a + 3, a + 7); } n += L.length * 4; }
    const geo = new THREE.BufferGeometry(), N = new Float32Array(n * 3), C = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const f = i % 4 < 2; N[i * 3] = f ? 0.8 : 0; N[i * 3 + 1] = f ? 0.6 : 1; C.set(i % 4 === 0 ? [0.05, 0.11, 0.22] : f ? [0.16, 0.28, 0.42] : [0.73, 0.82, 0.93], i * 3); }
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.setIndex(I);
    const m = new THREE.Mesh(geo, lambert({ vertexColors: true })); m.name = 'mark:heights:cracks'; m.frustumCulled = false; m.matrixAutoUpdate = false; this.wide = -1; return m;
  }
  open(w) {
    if (Math.abs(w - this.wide) < 0.004) return; this.wide = w; const A = this.cracks.geometry.attributes.position, P = A.array; let n = 0;
    for (const L of this.lines) for (const [u, v, k] of L) for (let q = 0; q < 4; q++) { const [x, z] = at(u + [w, -w * 0.3, -w * 0.3, -w * 0.3 - 1.9][q] * k, v), y = this.top(x, z), up = [0.03, 0.3 + w * 0.35, 0.3 + w * 0.35, -0.04][q]; P[n++] = x; P[n++] = y < -1e8 ? Land.heightAt(x, z) - 0.2 : y + (q % 3 ? up * k : up); P[n++] = z; }
    A.needsUpdate = true;
  }

  to(state) { this.state = state; this.t = 0; }
  /* the sign, and what follows it */
  start(p, v) { this.to('warn'); this.load = 0; this.creak = 0; this.quick = 1; const [x, z] = at(5, clamp(v, -30, 30)); say('snow_whumpf', p.pos, 1); G.cam?.shake(0.35); G.emit('slide', 'warn'); this.puff(x, this.top(x, z), z, 6, 1.4); }
  /* is this body's foot on the slab, and not on a rock */
  on(p) { const u = p.pos.x - S.x, v = p.pos.z - S.z; if (u < 2 || u > S.long + 2 || Math.abs(v) > S.half || !p.grounded || rockAt(u, v, 0.1)) return false; const t = this.top(p.pos.x, p.pos.z); return t > -1e8 && Math.abs(p.pos.y - t) < 0.5 && t > Land.heightAt(p.pos.x, p.pos.z) + 0.45; }
  update(dt, p) {
    const st = this.state, u = p.pos.x - S.x, v = p.pos.z - S.z, near = Math.hypot(u - 70, v) < 260; this.t += dt; if (!near && st === 'set' && !this.held) { this.load = 0; return; }
    if (st === 'set') {
      this.load = clamp(this.load + (this.on(p) ? dt * (p.sneak ? 0.5 : 1) / RULE.bears : -dt / RULE.eases), 0, 1); this.open(0.3 + 0.12 * this.load);
      const c = Math.floor(this.load * 3.99); if (c > this.creak) { say('snow_creak', p.pos, 0.45 + 0.15 * c); this.roll(2 + 2 * c, 0.5); } this.creak = c;
      if (this.load >= 1) this.start(p, v);
    } else if (st === 'warn') {
      this.open(0.42 + 0.9 * sat(this.t / RULE.warn)); if (Math.random() < dt * 14) this.roll(2, 1); if (this.t - dt < 1.6 && this.t >= 1.6) { say('snow_creak', p.pos, 0.9); G.cam?.shake(0.2); }
      if (this.t >= RULE.warn) { this.to('run'); this.front = 0; this.tail = -RULE.long; this.runs++; this.cracks.visible = false; say('snow_roar', this.who.pos.set(S.x + 10, natural(S.x + 10, S.z), S.z), 1); G.emit('slide', 'run'); }
    } else if (st === 'run') this.run(dt, p, u, v);
    else if (st === 'rest') { if (this.t > RULE.rest / (this.quick || 1)) this.to('settle'); }
    else if (st === 'settle') {
      /* it does not shut the hollow on anybody who is in it or before it */
      const inIt = Math.hypot(u - S.hole.u - 3, v - S.hole.v) < 12; if (!(inIt && this.k > 0.5)) this.k = Math.min(1, this.k + dt * (this.quick || 1) / RULE.settle); this.beat = (this.beat || 0) + dt;
      if (this.k >= 1) { this.to('set'); this.load = 0; this.cracks.visible = true; this.lay(); this.placeLumps(); this.wide = -1; this.open(0.3); } else if (this.beat > 0.5) { this.beat = 0; this.lay(); this.placeLumps(); }
    }
    this.carry(dt, p);
    /* nobody is left under it: whoever comes to be (a save made in the hollow, and the snow lying again) is stood on it */
    if (!this.held && p.grounded && !p.dead && (this.state === 'set' || this.state === 'warn')) { const t = this.top(p.pos.x, p.pos.z); if (t > p.pos.y + 0.8 && t < p.pos.y + 9 && !rockAt(u, v, 0.2)) p.pos.y = t; }
  }
  run(dt, p, u, v) {
    const R = RULE, t = this.t, F = R.pace * (t - R.gather * (1 - Math.exp(-t / R.gather))), slow = Math.exp(-Math.max(0, F - S.run + EASE) / EASE); this.front = ease(F); this.tail = Math.min(S.run - 6, ease(F - R.long * sat(t / 3))); this.speed = R.pace * (1 - Math.exp(-t / R.gather)) * slow; this.placeLumps();
    this.lay(); { const [x, z] = at(Math.min(this.front, S.run - 10), clamp(v, -S.half, S.half)); this.who.pos.set(x, natural(x, z) + 1, z); }
    /* the front, as white smoke that goes before it, and lumps thrown out of it */
    if (this.speed > 1) for (let i = 0; i < 7; i++) { const a = (Math.random() * 2 - 1) * (S.half - 3), f = this.front - Math.random() * 7, [x, z] = at(f, a), y = this.top(x, z); if (y > -1e8) this.puff(x, y + 0.8, z, 1, 3 + Math.random() * 3, this.speed * 0.8); }
    const d = Math.hypot(u - this.front, 0); if (this.speed > 2) G.cam?.shake(0.05 + 0.16 * smooth(60, 5, d));
    if ((this.roar = (this.roar || 0) + dt) > 1.5 && this.speed > 3) { this.roar = 0; say('snow_roar', this.who.pos, 0.9); }
    if (!this.held && u < this.front + 0.5 && u > this.tail + 3 && Math.abs(v) < S.half - 1 && !rockAt(u, v, 0.35) && p.zone === 'mark') { const y = this.top(p.pos.x, p.pos.z); if (y > Land.heightAt(p.pos.x, p.pos.z) + 0.7 && p.pos.y < y + 0.35 && canTake(p) && take(p, this.who, 'held')) { this.held = { u, v, u0: u, at: 0, down: 0, next: KNOCK.first, up: 9, hard: 0, blows: 0, lag: this.front - u, y: p.pos.y }; p.down.most = 60; this.caught = (this.caught || 0) + 1; say('body_land', p.pos, 0.8); G.emit('slide', 'caught'); } }
    if (F > S.run + R.long + EASE * 2.6) { this.to('rest'); this.k = 0; this.lay(); this.placeLumps(); }
  }
  /* one who is in it: borne along a little slower than its front, turned over as it goes, then held in the heap to the waist until they have dug themselves out */
  carry(dt, p) {
    const h = this.held; if (!h) return; const d = p.down; if (!d || d.by !== this.who || p.dead || G.zone !== 'mark') { this.held = null; return; }
    if (this.state === 'run' && !h.stop) { h.u = Math.min(S.run - 13, h.u + this.speed * 0.93 * dt); const w = p.dying ? 0 : this.across(p); h.v += w * KNOCK.push * dt; if (!w || Math.abs(h.v) < S.half - 6) h.v = clamp(h.v, -S.half + 6, S.half - 6);
      if (Math.abs(h.v) > S.half + 0.5) { const [x, z] = at(h.u, h.v); h.y = Math.max(this.top(x, z), Land.heightAt(x, z)); G.emit('slide', 'out'); this.free(p); return; }
      for (const [a, b, r] of S.rocks) { const e = Math.hypot(h.u - a, h.v - b); if (e > r + 0.9) continue;
        if (w && !p.dying) { const k = r * 0.62 / Math.max(e, 0.1), [x, z] = at(a + (h.u - a) * k, b + (h.v - b) * k); p.pos.x = x; p.pos.z = z; h.y = Zones.mark.groundAt(x, z, 1e9); say('body_land', p.pos, 0.9); G.cam?.shake(0.3); G.emit('slide', 'rock'); this.free(p); return; }
        /* one who does nothing is struck on it, and goes by it on the side they were on */
        if (h.rock !== a) { h.rock = a; if (h.up > 0.8) this.knock(p, h); } h.v = b + (h.v < b ? -1 : 1) * Math.max(Math.abs(h.v - b), Math.sqrt(Math.max(0, (r + 0.9) ** 2 - (h.u - a) ** 2))); }
      if (h.u - h.u0 > h.next) this.knock(p, h); if (h.u >= S.run - 13.01 || (this.speed < 1.2 && this.front > S.run - 20)) h.stop = true; } else h.stop = true;
    const [x, z] = at(h.u, h.v), y = Math.max(this.top(x, z), Land.heightAt(x, z)); h.at += dt; h.up += dt;
    if (!h.stop) { const k = sat(h.up / KNOCK.secs); hold(p, this.who, x, y + 0.28 + 0.28 * Math.sin(h.at * 5) + KNOCK.up * 4 * k * (1 - k) * h.hard, z); return; }
    if (p.dying) { this.held = null; h.y = y; drop(p, this.who); return; }   /* a death under it is a death where it lays them down */
    h.down += dt; if (!d.bound && h.down > 0.9) { bind(p, this.who, { secs: RULE.dig, rate: 6, drain: 0.08, idle: 0.6 }); G.emit('slide', 'buried'); }
    const v = d.bound ? d.bound.v : 0; h.y = y; if (d.bound && d.bound.n !== h.n) { h.n = d.bound.n; this.puff(x, y, z, 2, 0.7); if (h.n % 3 === 1) say('snow_dig', p.pos, 0.6); }
    hold(p, this.who, x, y + 0.18 + 0.42 * v, z); if (h.down > RULE.most) this.free(p);
  }
  /* the way the keys push, across the slope: the view's own way, as on foot */
  across(p) { const m = [0, 0]; if (!G.control || !Input.move(m)) return 0; const c = G.cam.yaw, w = -Math.cos(c) * m[1] - Math.sin(c) * m[0]; return Math.abs(w) > 0.3 ? clamp(w, -1, 1) : 0; }
  /* a blow against the rock beneath: seen, heard, and the body goes over it */
  knock(p, h) {
    const k = sat(this.speed / RULE.pace), q = rng('mark:slide:' + this.runs + ':' + h.blows); h.blows++; h.next = h.u - h.u0 + KNOCK.every * q.range(0.8, 1.2); h.up = 0; h.hard = 0.45 + 0.55 * k; const [x, z] = at(h.u, h.v), y = Math.max(this.top(x, z), Land.heightAt(x, z));
    say('rock_hit', p.pos, 0.5 + 0.4 * k); say('body_slam', p.pos, 0.6 + 0.3 * k); G.cam?.shake(0.35 + 0.3 * k); this.puff(x, y + 0.6, z, 9, 1.6, this.speed * 0.5);
    if (G.fx) for (let i = 0; i < 14; i++) G.fx.soft.emit(x + q.range(-0.5, 0.5), y + 0.7, z + q.range(-0.5, 0.5), this.speed * 0.6 + q.range(-3, 3), q.range(2, 6), q.range(-3.5, 3.5), q.range(0.6, 1.1), q.range(0.07, 0.2), 0.16, 0.17, 0.2, 1, 9, 0.1, 0.05);
    p.anim?.rag?.kick(q.range(-1, 1), q.range(-1, 1), 1); if (p.dying) return; p.hp -= p.hpMax * Math.max(KNOCK.least, KNOCK.hurt * k * q.range(0.88, 1.12)) * theirs(); p.combatT = G.t; G.emit('playerHurt'); if (p.hp <= 0) p.onDie(this.who, 0, 0); else say('hurt', p.pos);
  }
  free(p) { const h = this.held; this.held = null; if (h) p.pos.y = h.y + 0.05; loose(p, this.who); }
  /* powder */
  puff(x, y, z, n, size, along = 0) { if (!G.fx) return; for (let i = 0; i < n; i++) G.fx.soft.emit(x + (Math.random() - 0.5) * 2, y + Math.random() * 0.6, z + (Math.random() - 0.5) * 2, along + (Math.random() - 0.5) * 2, 1 + Math.random() * 2.4, (Math.random() - 0.5) * 3, 1.3 + Math.random() * 1.4, size * 0.5, 0.92, 0.95, 1, 0.5, 0.5, 0.9, size * 1.1); }
  /* balls of snow that run down it by themselves: the small slides that come before the great one */
  roll(n, k) { if (!G.fx) return; for (let i = 0; i < n; i++) { const [x, z] = at(4 + Math.random() * 60, (Math.random() * 2 - 1) * S.half * 0.8), y = this.top(x, z); if (y > -1e8) for (let j = 0; j < 3; j++) G.fx.soft.emit(x - j * 0.5, y + 0.25, z, 7 + Math.random() * 3 * k, -3.4, (Math.random() - 0.5), 1.8, 0.22 + 0.2 * Math.random(), 0.95, 0.97, 1, 0.9, 0, 0.1); } }
}
/* the mass parts round a rock: over none of them does it stand as high as their tops */
const rockNear = (u, v) => { let k = 1; for (const [a, b, r] of S.rocks) { const d = Math.hypot(u - a, v - b); if (d < r + 4) k = Math.min(k, lerp(0.3, 1, smooth(r + 0.5, r + 4, d))); } return k; };
G.on('loosed', (o, by) => { const s = G.markSnow; if (s && by === s.who && s.held) { const h = s.held; s.held = null; o.pos.y = h.y + 0.05; } });
export const sill = sillY;
