/* global THREE */
// Everything brief: sparks, dust, smoke, embers, the blade's trail, the numbers a blow throws, motes in the air.
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { Post } from '../render/post.js';
import { warmScript } from '../actors/rig.js';
import { Smoke } from './smoke.js';
import { World, isOpen } from '../world/collide.js';

const RING = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
const N = 2600, V3 = THREE.Vector3;
const _a = new V3(), _b = new V3(), _v = new V3();
/* the enchanted feet's light (`feet`): the great jump's blue, given as HDR, so bloom takes it (a tenth over one, never ten) */
const FEET = [0.5, 1.1, 2.6];
const VERT = `attribute vec4 aCol; attribute float aSize; varying vec4 vCol; uniform float uScale;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(aSize * uScale / max(-mv.z, 0.1), 220.0); vCol = aCol; }`;
const FRAG = (add) => `varying vec4 vCol; uniform vec3 uLit;
void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, ${add ? '0.0' : '0.25'}, d); ${add ? 'a *= a; gl_FragColor = vec4(vCol.rgb * a * vCol.a, 0.0);' : 'gl_FragColor = vec4(vCol.rgb * uLit, a * vCol.a);'} }`;

class Cloud {
  constructor(add) {
    this.add = add; this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 4); this.size = new Float32Array(N);
    this.vel = new Float32Array(N * 3); this.life = new Float32Array(N); this.max = new Float32Array(N); this.par = new Float32Array(N * 4); this.a0 = new Float32Array(N); this.s0 = new Float32Array(N); this.i = 0;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(this.col, 4)); g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    this.u = { uScale: { value: 600 }, uLit: { value: new THREE.Color(1, 1, 1) } };
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG(add), uniforms: this.u, transparent: true, depthWrite: false, blending: add ? THREE.CustomBlending : THREE.NormalBlending });
    if (add) { m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneFactor; m.blendEquation = THREE.AddEquation; }
    this.mesh = new THREE.Points(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = add ? 6 : 5;
  }
  // grav: pull down; drag: slowing; grow: size gained per second
  emit(x, y, z, vx, vy, vz, life, size, r, g, b, a, grav = 0, drag = 0, grow = 0) {
    const i = this.i; this.i = (i + 1) % N;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z; this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    this.life[i] = this.max[i] = life; this.s0[i] = size; this.a0[i] = a; this.col[i * 4] = r; this.col[i * 4 + 1] = g; this.col[i * 4 + 2] = b;
    this.par[i * 4] = grav; this.par[i * 4 + 1] = drag; this.par[i * 4 + 2] = grow;
  }
  update(dt) {
    const p = this.pos, v = this.vel, L = this.life;
    for (let i = 0; i < N; i++) {
      if (L[i] <= 0) { if (this.size[i] !== 0) { this.size[i] = 0; this.col[i * 4 + 3] = 0; } continue; }
      L[i] -= dt; const k = Math.max(L[i] / this.max[i], 0), dr = Math.exp(-this.par[i * 4 + 1] * dt), j = i * 3;
      v[j] *= dr; v[j + 1] = v[j + 1] * dr - this.par[i * 4] * dt; v[j + 2] *= dr;
      p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt;
      this.size[i] = this.s0[i] + this.par[i * 4 + 2] * (this.max[i] - L[i]);
      this.col[i * 4 + 3] = this.a0[i] * (this.add ? k : Math.min(1, k * 2.2) * Math.min(1, (1 - k) * 8));
    }
    const g = this.mesh.geometry; g.attributes.position.needsUpdate = true; g.attributes.aCol.needsUpdate = true; g.attributes.aSize.needsUpdate = true;
  }
}

const rnd = (a = 1) => (Math.random() * 2 - 1) * a;
export class FX {
  constructor(scene, ui) {
    this.glow = new Cloud(true); this.soft = new Cloud(false); scene.add(this.soft.mesh, this.glow.mesh); this.smoke = new Smoke(scene);
    this.scene = scene; this.smokes = []; this.fires = []; this.lamps = []; this.t = 0; this.acc = 0; this.rings = []; this.bolts = [];
    // the blade's trail: a ribbon of where it has just been
    const TN = 14; this.TN = TN; this.tp = new Float32Array(TN * 2 * 3); this.ta = new Float32Array(TN * 2); this.tn = 0; this.tlive = 0;
    const g = new THREE.BufferGeometry(), idx = []; for (let i = 0; i < TN - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', new THREE.BufferAttribute(this.tp, 3)); g.setAttribute('aA', new THREE.BufferAttribute(this.ta, 1)); g.setIndex(idx);
    this.trailCol = { value: new THREE.Color(1.6, 1.5, 1.3) };
    this.trail = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uC: this.trailCol }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float aA; varying float vA; void main(){ vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float vA; uniform vec3 uC; void main(){ gl_FragColor = vec4(uC * vA * vA, 1.0); }' }));
    this.trail.frustumCulled = false; this.trail.renderOrder = 7; scene.add(this.trail);
    // the numbers
    this.nums = []; this.layer = document.createElement('div'); this.layer.className = 'nums'; ui.appendChild(this.layer);
    for (let i = 0; i < 14; i++) { const e = document.createElement('div'); e.className = 'num'; this.layer.appendChild(e); this.nums.push({ e, t: 0, p: new V3(), vy: 0 }); }
    this.ni = 0;
    this.ringGeo = new THREE.RingGeometry(0.86, 1, 40); this.ringGeo.rotateX(-Math.PI / 2);
    Post.keep(scene, new THREE.MeshBasicMaterial(RING));
  }
  spark(p, kind, n = 10, kx = 0, kz = 0) {
    const G_ = this.glow, S = this.soft;
    if (kind === 'parry' || kind === 'block') { const c = kind === 'parry' ? [3.2, 2.6, 1.4] : [2.2, 1.7, 0.9]; for (let i = 0; i < n; i++) G_.emit(p.x, p.y, p.z, rnd(5), rnd(4) + 2, rnd(5), 0.25 + Math.random() * 0.3, 0.07, c[0], c[1], c[2], 1, 12, 1.5); G_.emit(p.x, p.y, p.z, 0, 0, 0, 0.12, kind === 'parry' ? 1.6 : 0.9, c[0], c[1], c[2], 0.8); }
    else if (kind === 'dust') { for (let i = 0; i < n; i++) S.emit(p.x, p.y, p.z, kx * 2 + rnd(1.6), rnd(1.4) + 0.8, kz * 2 + rnd(1.6), 0.5 + Math.random() * 0.5, 0.14, 0.62, 0.6, 0.55, 0.7, 2, 2, 0.7); for (let i = 0; i < 4; i++) G_.emit(p.x, p.y, p.z, rnd(3), rnd(3) + 1, rnd(3), 0.3, 0.05, 2, 1.2, 0.5, 1, 9, 1); }
    else { for (let i = 0; i < n; i++) S.emit(p.x, p.y, p.z, kx * 3 + rnd(2), rnd(1.5) + 1.3, kz * 3 + rnd(2), 0.35 + Math.random() * 0.35, 0.07, 0.42, 0.03, 0.03, 0.95, 11, 1); for (let i = 0; i < 3; i++) G_.emit(p.x, p.y, p.z, rnd(2), rnd(2), rnd(2), 0.14, 0.3, 2.2, 1.6, 1.0, 0.7); }
  }
  /* the dust of one's own feet (Session 3767): a low scuff in the colour of the earth, that spreads and settles; on bare dry earth only, never
     off grass, stone or boards, nor ground the rain has wet. `n`: how much of it */
  footDust(p, n) {
    if (!isOpen(G.zone) || (G.weather && G.weather.now.wet > 0.3) || !G.surfaceAt || G.surfaceAt(p.x, p.z) !== 'step_dirt') return;
    for (let i = 0; i < n * 2; i++) { const a = Math.random() * 6.283, c = Math.cos(a), s = Math.sin(a), v = 0.2 + Math.random() * 0.75, o = Math.random() * 0.16, k = 0.9 + Math.random() * 0.2; this.soft.emit(p.x + c * o, p.y + 0.04, p.z + s * o, c * v, 0.1 + Math.random() * 0.3, s * v, 0.45 + Math.random() * 0.55, 0.07 + Math.random() * 0.06, 0.44 * k, 0.33 * k, 0.19 * k, 0.24, 0.35, 2, 0.5 + Math.random() * 0.3); }
  }
  dust(p, n = 4) { for (let i = 0; i < n; i++) this.soft.emit(p.x + rnd(0.2), p.y + 0.06, p.z + rnd(0.2), rnd(0.8), 0.3 + Math.random() * 0.5, rnd(0.8), 0.6 + Math.random() * 0.5, 0.16, 0.6, 0.55, 0.45, 0.4, 0.2, 1.5, 0.9); }
  heal(a) { for (let i = 0; i < 26; i++) { const an = Math.random() * 6.283, r = 0.3 + Math.random() * 0.4; this.glow.emit(a.pos.x + Math.cos(an) * r, a.pos.y + Math.random() * 0.6, a.pos.z + Math.sin(an) * r, 0, 0.9 + Math.random() * 1.2, 0, 0.8 + Math.random() * 0.6, 0.07, 0.9, 2.2, 0.9, 1, 0, 0.6); } }
  /* the blade of an answer leaves its light where it has been. Cosmetic, so by the frame */
  streak(a, dt) { if (!a.anim.blade(_a, _b)) return; const n = Math.max(1, Math.round(dt * 420)); for (let i = 0; i < n; i++) { _v.lerpVectors(_a, _b, 0.12 + Math.random() * 0.88); this.glow.emit(_v.x, _v.y, _v.z, 0, 0, 0, 0.17, 0.055, 3.2, 2.6, 1.4, 1); } }
  charge(a) { if (a.anim.blade(_a, _b)) for (let i = 0; i < 10; i++) { _v.lerpVectors(_a, _b, Math.random()); this.glow.emit(_v.x, _v.y, _v.z, rnd(0.6), rnd(0.6), rnd(0.6), 0.4, 0.08, 2.4, 1.8, 0.8, 1, 0, 2); } }
  burst(p, c, n = 24, sp = 4, size = 0.1) { for (let i = 0; i < n; i++) { _v.set(rnd(), rnd(), rnd()).normalize().multiplyScalar(sp * (0.4 + Math.random() * 0.6)); this.glow.emit(p.x, p.y, p.z, _v.x, _v.y, _v.z, 0.4 + Math.random() * 0.5, size, c[0], c[1], c[2], 1, 3, 2.5); } this.glow.emit(p.x, p.y, p.z, 0, 0, 0, 0.18, 2.2, c[0], c[1], c[2], 0.7); }
  ring(x, y, z, r, c = 0xffb060, dur = 0.5) {
    const m = new THREE.Mesh(this.ringGeo, new THREE.MeshBasicMaterial({ ...RING, color: c }));
    m.material.color.multiplyScalar(2.2); m.position.set(x, y + 0.08, z); this.scene.add(m); this.rings.push({ m, t: 0, r, dur });
    for (let i = 0; i < 30; i++) { const a = Math.random() * 6.283, d = Math.random() * r * 0.8; this.soft.emit(x + Math.cos(a) * d, y + 0.1, z + Math.sin(a) * d, Math.cos(a) * 3, 1 + Math.random() * 2, Math.sin(a) * 3, 0.9, 0.3, 0.5, 0.48, 0.45, 0.6, 1.5, 2, 1.2); }
  }
  number(p, v, kind) { const n = this.nums[this.ni]; this.ni = (this.ni + 1) % this.nums.length; n.p.copy(p); n.p.y += kind === 'head' ? 1 : 0.4; /* (a headshot's over the health bar, not under it) */ n.t = 0.9; n.vy = 1.5; n.e.textContent = v; n.e.className = 'num ' + kind; n.e.style.opacity = 1; n.off = rnd(14); }
  // a thrown word of power; onHit(target|null, position)
  bolt(from, dir, speed, color, hit) { this.bolts.push({ p: from.clone(), d: dir.clone(), sp: speed, c: color, hit, t: 0 }); }
  // a dart in flight leaves its light behind it (game/shots.js), and a staff's head holds a mote of it while a cast gathers
  wake(p, c, k = 1) { const g = this.glow; for (let i = 0; i < 2; i++) g.emit(p.x + rnd(0.04), p.y + rnd(0.04), p.z + rnd(0.04), rnd(0.3), rnd(0.3), rnd(0.3), 0.25, 0.14 * k, c[0], c[1], c[2], 1, 0, 1, -0.3); g.emit(p.x, p.y, p.z, 0, 0, 0, 0.05, 0.6 * k, c[0], c[1], c[2], 1); }
  /* the enchanted feet (his A on #2759, 20 Dec 2026; LEAP in actors/player.js). `k` is how full a charge being gathered
     is, or nothing; `fly` is a great leap under way. Gathering, light is drawn in off the ground from a ring a metre
     and more about you that closes on the feet, faster and thicker as the charge fills, and the feet kindle with it.
     In the leap each foot lays an unbroken trail from where it was the frame before, so it does not break into beads at
     forty metres a second; and where the leap comes down, the light runs out over the ground. Kept on the body (`a.fxf`).
     `run` is how much of the wind's run is under the feet (SWIFT, actors/player.js; Session 3352): the same trail
     along the ground, as bright as the run is fast, and nothing spilt where it ends */
  feet(a, k, fly, dt, run = 0) {
    const g = this.glow, C = FEET, f = a.fxf || (a.fxf = { was: false, p: [new V3(), new V3()], has: false });
    if (!k && !fly && !run) { if (f.was) { f.was = false; this.spill(a.pos); } f.has = false; return; }
    const b = a.anim.b;
    for (let i = 0; i < 2; i++) {
      _a.setFromMatrixPosition(b[i ? 'footL' : 'footR'].matrixWorld); _a.y -= 0.03;
      g.emit(_a.x, _a.y, _a.z, 0, 0, 0, 0.05, fly ? 0.7 : Math.max(k ? 0.2 + 0.5 * k : 0, 0.5 * run), C[0], C[1], C[2], 1);
      if ((fly || run > 0.15) && f.has) {
        const from = f.p[i], d = from.distanceTo(_a), n = Math.min(40, Math.ceil(d / (fly ? 0.1 : 0.05))), tk = fly ? 0.8 : 0.8 * run;
        for (let j = 0; j < n; j++) { _v.lerpVectors(from, _a, (j + Math.random()) / n); g.emit(_v.x + rnd(0.03), _v.y + rnd(0.03), _v.z + rnd(0.03), rnd(0.15), rnd(0.15), rnd(0.15), 0.45 + Math.random() * 0.25, 0.1, C[0] * tk, C[1] * tk, C[2] * tk, 1, 0, 1.5, -0.1); }
      }
      f.p[i].copy(_a);
    }
    f.has = true;
    if (fly) { f.was = true; return; }
    f.was = false; if (!k) return;
    /* drawn in off the ground: each mote set on the ring and sent at the feet, to arrive as it dies */
    let n = (14 + 60 * k) * dt; const p = a.pos;
    while (n > 0) {
      if (n < 1 && Math.random() > n) break; n -= 1;
      const an = Math.random() * 6.283, r = 0.9 + Math.random() * 0.6, life = 0.35 + 0.25 * (1 - k), x = Math.cos(an) * r, z = Math.sin(an) * r;
      const gy = World.zone.groundAt(p.x + x, p.z + z, p.y + 0.6), y = (gy > p.y - 1 && gy < p.y + 1 ? gy : p.y) + 0.04;
      g.emit(p.x + x, y, p.z + z, -x / life, (p.y + 0.1 - y) / life + 0.4, -z / life, life, 0.05 + 0.05 * k, C[0], C[1], C[2], 1, 0, 0, -0.05);
    }
    if (k > 0.99 && Math.random() < 0.5) this.mote(_v.set(p.x, p.y + 0.05, p.z), C, 0.4);
  }
  /* a great leap come down: its light runs out across the ground and is gone */
  spill(p) { const C = FEET; for (let i = 0; i < 36; i++) { const an = i / 36 * 6.283 + rnd(0.08), sp = 3 + Math.random() * 2.5; this.glow.emit(p.x, p.y + 0.06, p.z, Math.cos(an) * sp, 0.2 + Math.random() * 0.4, Math.sin(an) * sp, 0.45 + Math.random() * 0.3, 0.08, C[0], C[1], C[2], 1, 0.5, 3); } }
  mote(p, c, k) { const g = this.glow; g.emit(p.x, p.y, p.z, 0, 0, 0, 0.06, 0.3 + 0.8 * k, c[0], c[1], c[2], 0.9); if (Math.random() < 0.6) { const x = rnd(0.35), y = rnd(0.35), z = rnd(0.35); g.emit(p.x + x, p.y + y, p.z + z, -x * 3, -y * 3, -z * 3, 0.3, 0.05, c[0], c[1], c[2], 1); } }

  /* the player and the water (backlog 2.7): a splash where a body comes down into it, as hard as it came; and swimming,
     a wash at the chin and the shoulders, a ring spreading from where the head breaks the water, spray off the hands as
     they come in under the chin and shoot forward, and white water off the heels as they kick. The water's top is y 0.
     Only the look: `anim.sph` is how far round the stroke is (actors/anim.js) */
  water(dt, p) {
    const S = this.soft, vale = !!G.Zones[G.zone].open, h = this.wy = p.waterY || 0, y = p.pos.y - h, was = this.wasY === undefined ? y : this.wasY, fall = (was - y) / dt;
    this.wasY = y; /* feet over the water's top */
    if (!vale || p.dead) return;
    const W = [0.82, 0.88, 0.9];
    if (was > 0.02 && y <= 0.02 && fall > 2 && fall < 40 && G.Land.heightAt(p.pos.x, p.pos.z) < h - 0.4) {
      const k = Math.min(fall / 10, 1.6), n = Math.round(40 + 60 * k);
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.random() * 0.5, up = (2 + Math.random() * 5) * (0.5 + k * 0.6); S.emit(p.pos.x + Math.cos(a) * r, h + 0.05, p.pos.z + Math.sin(a) * r, Math.cos(a) * (0.6 + Math.random() * 1.6), up, Math.sin(a) * (0.6 + Math.random() * 1.6), 0.6 + Math.random() * 0.7, 0.04 + Math.random() * 0.05, W[0], W[1], W[2], 0.85, 9.8, 0.4, 0.05); }
      this.ripple(p.pos.x, p.pos.z, 1.2 + k, 26);
    }
    const a = p.anim;
    if (!p.swimming) { this.sph = -1; if (p.afloat && Math.random() < dt * 0.7) this.ripple(p.pos.x, p.pos.z, 0.6, 12); return; }
    const c = a.sph || 0, prev = this.sph < 0 ? c : this.sph, past = (t) => prev < t && c >= t || (prev > c && (t > prev || t <= c));
    this.sph = c;
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), sp = Math.hypot(p.vel.x, p.vel.z);
    a.head(_a);
    /* the wash: low white water at the chin, left behind as the body goes on */
    if (Math.random() < dt * (10 + 10 * (a.swLift || 0))) { const sx = (Math.random() - 0.5) * 0.5; S.emit(_a.x + fx * 0.25 - fz * sx, h + 0.04, _a.z + fz * 0.25 + fx * sx, fx * sp * 0.3 + rnd(0.15), 0.05, fz * sp * 0.3 + rnd(0.15), 0.9 + Math.random() * 0.6, 0.09, W[0], W[1], W[2], 0.35, 0, 1.5, 0.14); }
    /* the crawl (anim.crawl, with the sprint held): each hand goes in ahead with a splash and comes out at the hip
       dripping, half a turn apart, and the feet beat the top of the water white all the while */
    if (a.crawl) {
      for (const [sd, at] of [[1, 0], [-1, 0.5]]) {
        if (past(at)) { a.hand(sd, _b); for (let i = 0; i < 7; i++) S.emit(_b.x + rnd(0.1), h + 0.05, _b.z + rnd(0.1), fx * 0.5 + rnd(0.6), 0.8 + Math.random() * 1.4, fz * 0.5 + rnd(0.6), 0.45 + Math.random() * 0.3, 0.035 + Math.random() * 0.03, W[0], W[1], W[2], 0.8, 9.8, 0.6, 0.03); this.ripple(_b.x, _b.z, 0.5, 8); }
        if (past((at + 0.55) % 1)) { a.hand(sd, _b); for (let i = 0; i < 4; i++) S.emit(_b.x + rnd(0.05), Math.max(_b.y, h + 0.05), _b.z + rnd(0.05), rnd(0.3), 0.3 + Math.random() * 0.5, rnd(0.3), 0.4 + Math.random() * 0.3, 0.03, W[0], W[1], W[2], 0.7, 9.8, 0.5, 0.02); }
      }
      if (Math.random() < dt * 30) { const ft = Math.random() < 0.5 ? a.b.footR : a.b.footL; _b.setFromMatrixPosition(ft.matrixWorld); if (_b.y > h - 0.3) S.emit(_b.x + rnd(0.12), h + 0.05, _b.z + rnd(0.12), -fx * 0.4 + rnd(0.4), 0.6 + Math.random() * 1.2, -fz * 0.4 + rnd(0.4), 0.45 + Math.random() * 0.35, 0.04 + Math.random() * 0.04, W[0], W[1], W[2], 0.75, 9.8, 0.8, 0.05); }
      return;
    }
    if (past(0.3)) this.ripple(_a.x, _a.z, 0.9, 14);
    /* the hands coming in, and shooting forward */
    if (past(0.38) || past(0.5)) for (const sd of [1, -1]) { a.hand(sd, _b); for (let i = 0; i < 5; i++) S.emit(_b.x + rnd(0.08), h + 0.06, _b.z + rnd(0.08), fx * 0.8 + rnd(0.5), 0.9 + Math.random() * 1.2, fz * 0.8 + rnd(0.5), 0.45 + Math.random() * 0.3, 0.035 + Math.random() * 0.03, W[0], W[1], W[2], 0.8, 9.8, 0.6, 0.03); }
    /* the kick: white water a body's length behind */
    if (past(0.58)) for (let i = 0; i < 10; i++) { const r = rnd(0.3); S.emit(p.pos.x - fx * 1.2 - fz * r, h + 0.04, p.pos.z - fz * 1.2 + fx * r, -fx * 0.6 + rnd(0.3), 0.3 + Math.random() * 0.6, -fz * 0.6 + rnd(0.3), 0.7 + Math.random() * 0.5, 0.07, W[0], W[1], W[2], 0.5, 4, 1.2, 0.2); }
  }
  /* a ring of white spreading on the water from x, z out to about r metres, on the swimmer's water (`wy`, set by `water`) */
  /* (many small flecks: a third as many three times the size were a circle of white balls to a camera low on the water; Session 3607) */
  ripple(x, z, r, n) { n *= 3; for (let i = 0; i < n; i++) { const a = (i / n + Math.random() * 0.03) * 6.283, v = r * 1.6; this.soft.emit(x + Math.cos(a) * 0.15, (this.wy || 0) + 0.03, z + Math.sin(a) * 0.15, Math.cos(a) * v, 0, Math.sin(a) * v, 0.9, 0.022, 0.82, 0.88, 0.9, 0.34, 0, 1.6, 0.035); } }
  update(dt, cam, p) {
    this.t += dt; const t = this.t, G_ = this.glow, S = this.soft, cp = cam.position;
    /* a warm blade in the hand (the Warden's Brand, backlog 1.13): its script lit by how warm it is, and now and then a
       spark off it while it is out and warm */
    const it = p && p.glowBlade && p.anim && p.anim.item;
    if (it) { const k = p.warmth || 0; warmScript(it, k, t); if (k > 0 && p.anim.draw > 0.5 && Math.random() < dt * 2.5 * k && p.anim.blade(_a, _b)) { _v.lerpVectors(_a, _b, 0.1 + Math.random() * 0.7); G_.emit(_v.x, _v.y, _v.z, rnd(0.15), 0.3 + Math.random() * 0.4, rnd(0.15), 0.5 + Math.random() * 0.5, 0.03, 2.6, 1.3, 0.3, 1, -0.2, 0.6); } }
    if (p && p.anim && dt > 0) this.water(dt, p);
    const sc = G.renderer.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360));
    G_.u.uScale.value = sc; S.u.uScale.value = sc;
    const sun = U.uSunColor.value, sky = U.uSkyColor.value; S.u.uLit.value.setRGB(0.25 * sun.r + sky.r * 1.2 + 0.03, 0.25 * sun.g + sky.g * 1.2 + 0.03, 0.25 * sun.b + sky.b * 1.2 + 0.03);
    this.acc += dt; let ticks = 0; while (this.acc > 1 / 30 && ticks < 2) { this.acc -= 1 / 30; ticks++; }
    const vale = !!G.Zones[G.zone].open, wind = U.uWind.value, night = U.uNight.value;
    for (let k = 0; k < ticks; k++) {
      /* the wind off a region's edge, seen (Session 3335): pale motes carried past the player on it, more as it rises */
      const bl = G.player && G.player.blow, bs = bl ? Math.hypot(bl.x, bl.z) : 0;
      if (bs > 0.6 && vale) { const pp = G.player.pos, ux = bl.x / bs, uz = bl.z / bs; for (let i = Math.min(12, Math.ceil(bs)); i > 0; i--) { const al = -4 - Math.random() * 16, sd = rnd(11); S.emit(pp.x + ux * al - uz * sd, pp.y + 0.1 + Math.random() * 3.6, pp.z + uz * al + ux * sd, bl.x * 0.8 + ux * 9, rnd(0.4), bl.z * 0.8 + uz * 9, 0.7 + Math.random() * 0.6, 0.07 + Math.random() * 0.06, 0.86, 0.88, 0.82, 0.32, 0, 0.1, 0); } }
      for (const s of this.smokes) { if (!s.mist /* (smoke is a ribbon: fx/smoke.js) */ || s.zone !== G.zone || (s.x - cp.x) ** 2 + (s.z - cp.z) ** 2 > 150 * 150 || Math.random() > 0.3 * s.k) continue; { const m = s.s || 1; S.emit(s.x + rnd(2.2 * m), s.y + Math.random() * 1.5 * m, s.z + rnd(1.2 * m), rnd(0.5 * m), 0.35 + Math.random() * 0.5 * m, 0.5 + rnd(0.4 * m), 2.6 + Math.random() * 1.6, 0.7 * m, 0.62, 0.66, 0.7, 0.07, -0.01, 0.3, 0.8 * m); } }
      for (const f of this.fires) {
        if (f.ring || f.zone !== G.zone || (f.x - cp.x) ** 2 + (f.z - cp.z) ** 2 > 90 * 90) continue;
        const c = f.amber ? [2.6, 1.2, 0.3] : f.cold ? [0.7, 1.3, 2.6] : [2.8, 1.1, 0.25];
        /* a carried torch burns short: a hand of flame, and a spark now and then */
        const up = f.torch ? 0.42 : 1;
        G_.emit(f.x + rnd(0.18 * f.r), f.y, f.z + rnd(0.18 * f.r), rnd(0.15) + (f.vx || 0), (0.9 + Math.random() * 0.9) * up, rnd(0.15) + (f.vz || 0) /* (a flame that leans: game/embers.js) */, 0.35 + Math.random() * 0.3, 0.42 * f.r, c[0], c[1], c[2], 0.7, -0.6, 0.5, -0.5 * f.r);
        if (Math.random() < (f.torch ? 0.07 : 0.25)) G_.emit(f.x + rnd(0.2), f.y + 0.2, f.z + rnd(0.2), rnd(0.5) + wind.x * 0.3, 1.2 + Math.random() * 1.5, rnd(0.5) + wind.y * 0.3, 1 + Math.random(), 0.045, c[0], c[1] * 0.8, c[2], 1, -0.3, 0.4);
        if (f.forge && Math.random() < 0.1) for (let i = 0; i < 5; i++) G_.emit(f.x, f.y - 0.1, f.z, rnd(2.5), 1 + Math.random() * 2.5, rnd(2.5), 0.5, 0.05, 3, 1.6, 0.4, 1, 9, 0.5);
      }
      // what hangs in the air near you: pollen by day, fireflies by night, slow amber in the hall
      if (vale) {
        if (night < 0.5 && Math.random() < 0.5) S.emit(cp.x + rnd(14), cp.y + rnd(3) + 0.5, cp.z + rnd(14), wind.x * 0.6 + rnd(0.1), rnd(0.08), wind.y * 0.6 + rnd(0.1), 5, 0.035, 1.6, 1.5, 1.1, 0.5, 0, 0);
        if (night > 0.5 && Math.random() < 0.35) { const x = cp.x + rnd(22), z = cp.z + rnd(22), y = G.Land.heightAt(x, z); if (y > 0.4) G_.emit(x, y + 0.4 + Math.random() * 1.4, z, rnd(0.25), rnd(0.12), rnd(0.25), 3.5, 0.06, 1.6, 2.4, 0.5, 1, 0, 0); }
        if (U.uCorrupt.value > 0.2 && Math.random() < 0.4) S.emit(cp.x + rnd(18), cp.y + 4 + rnd(3), cp.z + rnd(18), wind.x + rnd(0.2), -0.35, wind.y + rnd(0.2), 7, 0.05, 0.5, 0.48, 0.5, 0.7, 0, 0);
      } else if (G.zone === 'gate' && Math.random() < 0.6) { const c = U.uCorrupt.value; G_.emit(cp.x + rnd(16), cp.y - 4 + Math.random() * 9, cp.z + rnd(16) - 6, rnd(0.05), 0.12 + Math.random() * 0.15, rnd(0.05), 7, 0.05, 1.5 - c * 0.3, 1.58 - c * 1.0, 1.64 + c * 0.6, 0.8, 0, 0); }   /* (the Old Gate's motes are its own magic's colour, wind's white, and hang about whoever is in it at any height: Session 3514; `GLOW.wind`, world/glow.js) */
      else if (!(G.rooms && G.rooms[G.zone] && G.rooms[G.zone].door) /* nothing magic hangs in the air of an inn (world/ironhaven-rooms.js) */ && Math.random() < 0.6) G_.emit(cp.x + rnd(16), Math.random() * 9, cp.z + rnd(16) - 6, rnd(0.05), 0.12 + Math.random() * 0.15, rnd(0.05), 7, 0.05, 2.0, 1.0 - U.uCorrupt.value * 0.5, 0.25 + U.uCorrupt.value * 2, 0.8, 0, 0);
    }
    // lamps breathe a halo once it is dark
    if (night > 0.05 && vale) for (const l of this.lamps) { if (l.zone !== G.zone || (l.x - cp.x) ** 2 + (l.z - cp.z) ** 2 > 130 * 130) continue; if (Math.random() < 0.5) G_.emit(l.x, l.y, l.z, 0, 0, 0, 0.09, l.size || (l.big ? 2.6 : 1.5), 1.5, 0.8, 0.3, 0.5 * night * (l.lit ?? 1)); }
    this.smoke.update(dt, cam, this.smokes, this.fires); G_.update(dt); S.update(dt);
    for (let i = this.rings.length - 1; i >= 0; i--) { const r = this.rings[i]; r.t += dt; const k = r.t / r.dur; r.m.scale.setScalar(Math.max(0.01, r.r * (1 - (1 - k) ** 2))); r.m.material.opacity = 1 - k; if (k >= 1) { this.scene.remove(r.m); r.m.material.dispose(); this.rings.splice(i, 1); } }
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i], step = b.sp * dt; b.t += dt; let done = b.t > 2.2, hit = null;
      b.p.addScaledVector(b.d, step);
      for (let k = 0; k < 3; k++) G_.emit(b.p.x + rnd(0.05), b.p.y + rnd(0.05), b.p.z + rnd(0.05), rnd(0.4), rnd(0.4), rnd(0.4), 0.3, 0.2, b.c[0], b.c[1], b.c[2], 1, 0, 1, -0.3);
      G_.emit(b.p.x, b.p.y, b.p.z, 0, 0, 0, 0.05, 0.9, b.c[0], b.c[1], b.c[2], 1);
      for (const o of G.foes) { if (o.dead || o.zone !== G.zone) continue; const dx = o.pos.x - b.p.x, dz = o.pos.z - b.p.z; if (o.within ? o.within(b.p.x, b.p.y, b.p.z, 0.3) : dx * dx + dz * dz < (o.radius + 0.35) ** 2 && b.p.y > o.pos.y - 0.2 && b.p.y < o.pos.y + o.height + 0.3) { hit = o; done = true; break; } }
      if (!done && G.Zones[G.zone].blocked(b.p.x, b.p.y, b.p.z, 0.1)) done = true;
      if (done) { b.hit(hit, b.p); this.burst(b.p, b.c, 26, 5, 0.12); this.bolts.splice(i, 1); }
    }
    // the trail follows the player's blade through a swing, then fades
    const a = p.act, sw = a && a.swing && p.anim.blade(_a, _b);
    if (sw) { const TN = this.TN; this.tp.copyWithin(6, 0, (TN - 1) * 6); this.ta.copyWithin(2, 0, (TN - 1) * 2); _a.lerp(_b, 0.35); this.tp.set([_a.x, _a.y, _a.z, _b.x, _b.y, _b.z], 0); this.ta[0] = 0; this.ta[1] = 0.85; this.tn = Math.min(this.tn + 1, TN); this.tlive = 0.14; this.trailCol.value.setRGB(1.5, 1.4, 1.2).multiplyScalar(a.charge > 1.15 ? 1.8 : 1); }
    else this.tlive -= dt;
    for (let i = 0; i < this.TN * 2; i++) this.ta[i] = Math.max(0, this.ta[i] - dt * (sw ? 4.5 : 9));
    if (!sw && this.tlive < -0.2) this.tn = 0;
    if (this.tn < 2 && !sw) { for (let i = 1; i < this.TN; i++) { this.tp.copyWithin(i * 6, 0, 6); } }
    this.trail.visible = this.tn >= 2; this.trail.geometry.attributes.position.needsUpdate = true; this.trail.geometry.attributes.aA.needsUpdate = true;
    // numbers rise and fade over their foe
    const w = innerWidth, h = innerHeight;
    for (const n of this.nums) { if (n.t <= 0) continue; n.t -= dt; n.p.y += n.vy * dt; n.vy *= 0.94; _v.copy(n.p).project(cam); if (n.t <= 0 || _v.z > 1) { n.e.style.opacity = 0; n.t = 0; continue; } n.e.style.transform = `translate(${((_v.x * 0.5 + 0.5) * w + n.off).toFixed(1)}px,${((-_v.y * 0.5 + 0.5) * h).toFixed(1)}px) translate(-50%,-50%)`; n.e.style.opacity = Math.min(1, n.t * 3); }
  }
}
