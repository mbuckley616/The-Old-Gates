/* global THREE */
// The vale's small life (backlog 3.10; Session 3313): hares in the open grass, birds over the village, the fields, the
// woods and the water, and fish in An Dearg. None of it can be fought or taken, and none of it is saved: it is the vale
// being lived in. The deer of the glade are foes you can hunt (actors/foes.js) and are not here.
// - Hares sit and graze, hop a little way, and bolt from you in zigzag bounds when you come near (nearer if you creep).
//   One draw, moved on the CPU, only within reach of the eye.
// - Birds wheel in flocks: rooks over the village, the fields and the Greywood, gulls over the lake and the sea, and a
//   pair of buzzards high over the north wall and the watchtower. One draw, moved wholly in the shader. Gone at night,
//   fewer in rain.
// - Fish hold against the current in the river, a shadow under the water, and now and then one leaps. One draw, drawn
//   after the water, so a fish is dimmed by the water over it.
import * as Land from '../world/land.js';
import { HOUSES } from '../world/layout.js';
import { U, HEAD, FOG, lambert, mergeGeos, paint } from './shared.js';
import { rng, lerp, smooth } from '../core/util.js';

/* the numbers, each a first guess. A hare bolts at `fright` m from you (`creep` crouched), bounds `flee` m a hop
   until it is `safe` m off, and is moved only within `near` m of the eye. The grass is cropped `lawn` m round each one's home. */
export const LIFE = { lawn: 9, hares: 30, fright: 12, creep: 5.5, flee: 2.1, safe: 36, near: 240, fish: 48, leap: 7 };

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

// ---- shapes. Each faces −z, as a body does, and stands on y = 0.
function blob(rx, ry, rz, x, y, z, hex, ws = 8, hs = 6, rot = 0) {
  const g = new THREE.SphereGeometry(1, ws, hs); g.deleteAttribute('uv');
  g.scale(rx, ry, rz); if (rot) g.rotateX(rot); g.translate(x, y, z);
  return paint(g, hex);
}
function hareGeo() {
  const coat = 0x8a6840, dark = 0x2a221a;   // a brown hare's tawny, lighter than the grass it sits in (Session 3318; 0x5e4b37 was a dark speck)
  const ear = (s) => {
    const g = new THREE.CylinderGeometry(0.008, 0.02, 0.15, 5), t = new THREE.ConeGeometry(0.009, 0.03, 5);
    g.deleteAttribute('uv'); t.deleteAttribute('uv'); paint(g, coat); paint(t, dark); t.translate(0, 0.085, 0);
    const e = mergeGeos([g, t]); e.rotateX(0.35); e.rotateZ(s * 0.16); e.translate(s * 0.035, 0.38, -0.13); return e;
  };
  const leg = (s) => { const g = new THREE.BoxGeometry(0.03, 0.13, 0.035); g.deleteAttribute('uv'); g.translate(s * 0.05, 0.065, -0.13); return paint(g, coat); };
  return mergeGeos([
    blob(0.12, 0.12, 0.2, 0, 0.17, 0.0, coat), blob(0.135, 0.14, 0.14, 0, 0.15, 0.1, coat),
    blob(0.11, 0.06, 0.17, 0, 0.1, 0.03, 0xa8987e),                             // the pale belly
    blob(0.07, 0.075, 0.1, 0, 0.27, -0.18, coat, 7, 5, -0.3), blob(0.035, 0.03, 0.03, 0, 0.255, -0.27, dark, 5, 4),
    ear(1), ear(-1), leg(1), leg(-1),
    blob(0.04, 0.04, 0.035, 0, 0.21, 0.24, 0xe8e2d6, 5, 4),                    // the scut
  ]);
}
function fishGeo() {
  const back = 0x3c4630;
  const g = [blob(0.045, 0.055, 0.17, 0, 0, 0, back, 7, 5)];
  const tail = new THREE.BufferGeometry();
  tail.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.14, 0, 0.07, 0.27, 0, -0.07, 0.27], 3)); tail.computeVertexNormals();
  g.push(paint(tail, back));
  const fin = new THREE.BufferGeometry();
  fin.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.04, -0.03, 0, 0.09, 0.03, 0, 0.04, 0.07], 3)); fin.computeVertexNormals();
  g.push(paint(fin, back));
  return mergeGeos(g.map((x) => x.index ? x : x.setIndex([0, 1, 2])));
}

// ground a hare may stand on: open, dry, gentle, off the roads and out of the houses
export function open(x, z) {
  const h = Land.heightAt(x, z);
  if (Math.hypot(x - Land.PLACES.village.x, z - Land.PLACES.village.z) < 85) return false;
  if (h < 1.4 || h > 70 || Land.slopeAt(x, z) > 0.42 || Land.riverDist(x, z) < 12) return false;
  if (Land.forestAt(x, z) > 0.35 || Land.maskAt(x, z, 0) > 0.3 || Land.maskAt(x, z, 1) > 0.2) return false;
  for (const o of HOUSES) if (Math.abs(x - o.x) < 9 && Math.abs(z - o.z) < 9) return false;
  return true;
}

// ---- birds: every bird's flight is worked out in the shader from its flock and its seed
const BIRD_VERT = /* glsl */`
${HEAD}
uniform float uNightK;
attribute vec4 aFlock;   // centre x, centre z, height, radius
attribute vec4 aSeed;    // phase, speed (m/s), size, kind (0 rook, 1 gull, 2 buzzard)
attribute float aWing;   // 0 on the body, how far out along a wing (signed, m at size 1)
varying vec3 vW; varying float vK; varying float vShade;
void main(){
  float t = uTime, ph = aSeed.x * 6.2832, kind = aSeed.w;
  float r = aFlock.w * (0.45 + 0.55 * fract(aSeed.x * 7.13));
  vec2 c = aFlock.xy + vec2(sin(t * 0.021 + aFlock.x), cos(t * 0.017 + aFlock.y)) * aFlock.w * 0.6;
  float dir = kind == 1.0 && fract(aSeed.x * 3.7) < 0.5 ? -1.0 : 1.0;
  float a = dir * t * aSeed.y / r + ph;
  // each bird weaves a little in and out of its ring, and rises and falls
  float wr = r + sin(t * 0.31 + ph * 3.0) * r * 0.22;
  vec3 p = vec3(c.x + cos(a) * wr, aFlock.z + sin(t * 0.23 + ph * 5.0) * (3.0 + aFlock.w * 0.05), c.y + sin(a) * wr);
  vec2 fwd = normalize(vec2(-sin(a), cos(a)) * dir);
  float bank = (kind == 2.0 ? 0.35 : 0.22) * dir;
  // the wings: rooks beat steadily, gulls beat and glide, buzzards hold theirs out and soar
  float beat = kind == 0.0 ? sin(t * 11.0 + ph * 9.0) : kind == 1.0 ? sin(t * 7.0 + ph * 9.0) * step(0.45, fract(t * 0.18 + aSeed.x)) : sin(t * 0.6 + ph) * 0.12;
  vec3 v = position * aSeed.z;
  float reach = abs(aWing) * aSeed.z;
  float lift = beat * 0.55 + (kind == 2.0 ? 0.12 : 0.05);
  v.y += sin(lift) * reach; v.x = sign(v.x) * (abs(v.x) - reach * (1.0 - cos(lift)));
  // turn the bird to its way and into the bank
  float cb = cos(bank), sb = sin(bank);
  v = vec3(v.x * cb - v.y * sb, v.x * sb + v.y * cb, v.z);
  vec3 side = vec3(-fwd.y, 0.0, fwd.x);
  vec3 w = p + side * v.x + vec3(0.0, v.y, 0.0) - vec3(fwd.x, 0.0, fwd.y) * v.z;
  // none at night, and fewer in the rain
  float show = (1.0 - uNightK) * step(uRain * 0.8, fract(aSeed.x * 13.7));
  vW = w; vK = kind; vShade = 0.75 + 0.25 * sign(aWing) * sb + 0.25 * beat * step(0.01, abs(aWing));
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  if (show < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const BIRD_FRAG = /* glsl */`
${HEAD}
${FOG}
varying vec3 vW; varying float vK; varying float vShade;
void main(){
  vec3 alb = vK == 0.0 ? vec3(0.018, 0.017, 0.02) : vK == 1.0 ? vec3(0.46, 0.47, 0.47) : vec3(0.11, 0.075, 0.045);
  vec3 col = alb * (uSkyColor * 0.9 + uSunColor * 0.35) * vShade;
  gl_FragColor = vec4(applyFog(col, vW), 1.0);
}`;
// a few hares are always where a jump can show them: the meadow on An Dearg's north bank below the bridge (`hares`)
export const WARRENS = [{ x: 214, z: 89, n: 4 }];   // on the level top of the bank, in view of the jump (Session 3318; on its far brow before)
// the flocks: where, how high, how wide, how many, what kind (each a first guess)
const FLOCKS = [
  { x: -40, z: 150, y: 38, r: 34, n: 11, kind: 0 },     // rooks over Ashenmoor
  { x: 110, z: 270, y: 26, r: 44, n: 9, kind: 0 },      // over the farm's fields
  { x: 200, z: 120, y: 24, r: 30, n: 6, kind: 0 },      // over the meadow by the river
  { x: 235, z: -225, y: 48, r: 52, n: 8, kind: 0 },     // over the Greywood
  { x: 520, z: 360, y: 22, r: 46, n: 7, kind: 1 },      // gulls over the lake
  { x: 760, z: 140, y: 30, r: 70, n: 8, kind: 1 },      // and the sea
  { x: -60, z: -330, y: 95, r: 80, n: 2, kind: 2 },     // buzzards under the north wall
  { x: 540, z: -130, y: 72, r: 58, n: 2, kind: 2 },     // and over the watchtower
];

export class Life {
  constructor(scene) {
    const R = rng('life:3313');
    // -- hares
    this.hares = [];
    const add = (x, z, k) => this.hares.push({ x, z, y: Land.heightAt(x, z), yaw: R.range(0, 6.283), home: { x, z }, mode: 'sit', t: R.range(0, 6), hop: null, left: 0, pitch: 0, size: R.range(1.2, 1.4), R: rng('life:hare:' + k) });
    for (const w of WARRENS) for (let j = 0; j < w.n; j++) { const x = w.x + R.range(-5, 5), z = w.z + R.range(-5, 5); if (open(x, z)) add(x, z, this.hares.length); }
    // every other group within sight of a road, where a walker will meet it (Session 3318)
    const roads = Object.values(Land.ROADS), byRoad = (x, z) => { let d = 1e9; for (const r of roads) for (const q of r) d = Math.min(d, Math.hypot(x - q.x, z - q.z)); return d; };
    for (let k = this.hares.length, g = 0, tries = 0; k < LIFE.hares && tries < 6000; tries++) {
      const x = R.range(-620, 620), z = R.range(-360, 600);
      if (!open(x, z)) continue;
      if (g % 2 === 0) { const d = byRoad(x, z); if (d < 16 || d > 40) continue; }
      g++;
      // in twos and threes, about one spot of open ground
      const n = Math.min(LIFE.hares - k, R.int(1, 3));
      for (let j = 0; j < n; j++) {
        const hx = x + R.range(-6, 6), hz = z + R.range(-6, 6);
        if (!open(hx, hz)) continue;
        add(hx, hz, k); k++;
      }
    }
    this.graze();
    this.hareMesh = new THREE.InstancedMesh(hareGeo(), lambert({ vertexColors: true }, { key: 'hare' }), this.hares.length);
    this.hareMesh.castShadow = true; this.hareMesh.frustumCulled = false; this.hareMesh.name = 'hares';
    this.hares.forEach((h, i) => { this.hareMesh.setColorAt(i, _c.setScalar(R.range(0.82, 1.1))); this.pose(h, i); });
    scene.add(this.hareMesh);

    // -- fish: along the river, away from the falls' foot and the lake's mouth
    this.fish = [];
    const RV = Land.RIVER, F = rng('life:fish');
    for (let k = 0; k < LIFE.fish; k++) {
      const i = F.int(Math.floor(RV.length * 0.06), RV.length - 6), a = RV[i], b = RV[i + 1];
      const tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1, w = lerp(6, 11.5, a.t) * F.range(-0.5, 0.5);
      const x = a.x + (-tz / l) * w, z = a.z + (tx / l) * w;
      if (Land.heightAt(x, z) > -0.9) continue;
      this.fish.push({ x, z, bx: x, bz: z, tx: tx / l, tz: tz / l, deep: F.range(0.3, 0.75), ph: F.range(0, 6.283), dart: 0, dx: 0, leap: null, size: F.range(0.8, 1.35) });
    }
    const fm = lambert({ vertexColors: true, transparent: true, depthWrite: false }, {
      key: 'fish',
      vmain: 'transformed.x += sin(uTime * 9.0 + instanceMatrix[3].x * 3.1) * 0.05 * smoothstep(0.0, 0.27, position.z);',
      // under the water a fish is a shadow the colour of the water, dimmer the deeper it holds
      ffinal: `{ float d_ = clamp(-vWPos.y, 0.0, 1.5); gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.01, 0.05, 0.055) * (uSkyColor + uSunColor * 0.2), smoothstep(0.0, 0.9, d_) * 0.8); gl_FragColor.a = mix(1.0, 0.42, smoothstep(0.0, 0.9, d_)); }`,
    });
    this.fishMesh = new THREE.InstancedMesh(fishGeo(), fm, Math.max(1, this.fish.length));
    this.fishMesh.frustumCulled = false; this.fishMesh.renderOrder = 6; this.fishMesh.name = 'fish';
    scene.add(this.fishMesh);
    this.nextLeap = 4;

    // -- birds
    const wing = (s) => [s * 0.04, 0, -0.07, s * 0.04, 0, 0.07, s * 0.5, 0, 0.06, s * 0.04, 0, -0.07, s * 0.5, 0, 0.06, s * 0.46, 0, -0.03];
    const pos = [0, 0, -0.24, -0.05, 0, 0, 0.05, 0, 0, 0.05, 0, 0, -0.05, 0, 0, 0, 0, 0.14,       // the body
      0, 0, 0.1, -0.09, 0, 0.3, 0.09, 0, 0.3, ...wing(-1), ...wing(1)];
    const reach = []; for (let i = 0; i < pos.length; i += 3) reach.push(Math.abs(pos[i]) > 0.06 ? pos[i] : 0);
    const q = new THREE.InstancedBufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('aWing', new THREE.Float32BufferAttribute(reach, 1));
    const fl = [], sd = [], B = rng('life:birds');
    for (const f of FLOCKS) for (let i = 0; i < f.n; i++) {
      fl.push(f.x, f.z, f.y + B.range(-4, 4), f.r);
      sd.push(B(), f.kind === 2 ? B.range(6, 8) : B.range(8, 11), (f.kind === 0 ? 1.0 : f.kind === 1 ? 1.15 : 1.4) * B.range(0.9, 1.1), f.kind);
    }
    q.setAttribute('aFlock', new THREE.InstancedBufferAttribute(new Float32Array(fl), 4));
    q.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(sd), 4));
    q.instanceCount = sd.length / 4;
    const bu = { uNightK: { value: 0 } }; for (const k in U) bu[k] = U[k];
    this.birdMat = new THREE.ShaderMaterial({ vertexShader: BIRD_VERT, fragmentShader: BIRD_FRAG, uniforms: bu, side: THREE.DoubleSide });
    this.birds = new THREE.Mesh(q, this.birdMat);
    this.birds.frustumCulled = false; this.birds.name = 'birds';
    scene.add(this.birds);
  }

  // hares crop the grass short round where they live: mask B's alpha, which the grass reads (render/grass.js)
  graze() {
    const M = Land.maskB, n = Land.MASKB_N, cell = Land.SIZE / n, r = LIFE.lawn;
    if (!M) return;
    for (const h of this.hares) {
      const i0 = Math.floor((h.home.x - r + Land.HALF) / cell), i1 = Math.ceil((h.home.x + r + Land.HALF) / cell);
      const j0 = Math.floor((h.home.z - r + Land.HALF) / cell), j1 = Math.ceil((h.home.z + r + Land.HALF) / cell);
      for (let j = Math.max(0, j0); j <= Math.min(n - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(n - 1, i1); i++) {
        const x = (i + 0.5) * cell - Land.HALF, z = (j + 0.5) * cell - Land.HALF, d = Math.hypot(x - h.home.x, z - h.home.z);
        const k = (j * n + i) * 4 + 3, a = 255 * (1 - 0.9 * smooth(r, r * 0.45, d));
        M[k] = Math.min(M[k], a);
      }
    }
    if (U.maskB.value) U.maskB.value.needsUpdate = true;
  }

  // where a hare is drawn, from its place, its hop and its pitch
  pose(h, i) {
    let y = h.y, pitch = h.pitch;
    if (h.hop) {
      const s = h.hop.s, up = h.mode === 'flee' ? 0.38 : 0.13;
      y += Math.sin(Math.PI * s) * up; pitch = Math.cos(Math.PI * s) * (h.mode === 'flee' ? 0.4 : 0.22);
    }
    if (!h.hop && pitch > 0) y -= Math.sin(pitch) * 0.14 * h.size;      // sat up, the forefeet stay on the ground and the haunches settle
    _e.set(pitch, h.yaw, 0); _q.setFromEuler(_e); _p.set(h.x, y, h.z); _s.setScalar(h.size);
    this.hareMesh.setMatrixAt(i, _m.compose(_p, _q, _s));
  }

  // the next hop toward a heading: turned aside until the ground takes it, or none
  aim(h, yaw, len) {
    for (const d of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) {
      const a = yaw + d, x = h.x - Math.sin(a) * len, z = h.z - Math.cos(a) * len;
      if (open(x, z)) return { a, x, z };
    }
    return null;
  }

  updateHares(dt, eye, p) {
    const near2 = LIFE.near * LIFE.near;
    for (let i = 0; i < this.hares.length; i++) {
      const h = this.hares[i], ex = h.x - eye.x, ez = h.z - eye.z;
      if (ex * ex + ez * ez > near2) continue;
      const R = h.R, px = p ? h.x - p.pos.x : 1e9, pz = p ? h.z - p.pos.z : 1e9, pd = Math.hypot(px, pz);
      const fright = p && p.sneak ? LIFE.creep : LIFE.fright;
      if (p && h.mode !== 'flee' && pd < fright) { h.mode = 'flee'; h.left = 0; }
      if (h.hop) {
        const o = h.hop; o.s = Math.min(1, o.s + dt / o.dur);
        h.x = lerp(o.x0, o.x1, o.s); h.z = lerp(o.z0, o.z1, o.s); h.y = lerp(o.y0, o.y1, o.s);
        if (o.s >= 1) { h.hop = null; h.y = Land.heightAt(h.x, h.z); }
      }
      if (!h.hop) {
        h.t -= dt;
        if (h.mode === 'flee') {
          if (pd > LIFE.safe) { h.mode = 'sit'; h.t = R.range(2, 5); h.pitch = 0; }
          else {
            // away from you, swerving from bound to bound
            const away = Math.atan2(-px, -pz) + R.range(-0.45, 0.45), n = this.aim(h, away, LIFE.flee * R.range(0.85, 1.15));
            if (n) this.go(h, n, 0.24);
            else { h.mode = 'sit'; h.t = 1.5; }
          }
        } else if (h.t <= 0) {
          if (h.left > 0) {
            h.left--;
            const n = this.aim(h, h.yaw + R.range(-0.4, 0.4), R.range(0.5, 0.9));
            if (n) this.go(h, n, 0.3); else h.left = 0;
            h.t = R.range(0.05, 0.4);
          } else {
            // a few hops on, homeward when it has strayed; or sit up, or graze
            const hd = Math.hypot(h.home.x - h.x, h.home.z - h.z), r = R();
            if (r < 0.45) { h.left = R.int(1, 5); h.yaw = hd > 22 ? Math.atan2(h.x - h.home.x, h.z - h.home.z) : h.yaw + R.range(-1.4, 1.4); h.t = 0; h.pitch = 0; }
            else { h.pitch = r < 0.8 ? -0.28 : 0.16; h.t = R.range(1.5, 7); }
            h.mode = 'sit';
          }
        }
      }
      if (h.mode === 'sit' && pd < fright * 2.2 && !h.hop) h.pitch = 0.5;      // sat right up, ears high, watching you (0.2 before Session 3318)
      this.pose(h, i);
    }
    this.hareMesh.instanceMatrix.needsUpdate = true;
  }
  go(h, n, dur) {
    h.yaw = n.a;
    h.hop = { s: 0, dur, x0: h.x, z0: h.z, y0: h.y, x1: n.x, z1: n.z, y1: Land.heightAt(n.x, n.z) };
  }

  updateFish(dt, eye, fx, day) {
    const t = U.uTime.value;
    // a leap now and then, by a fish near enough to see it
    this.nextLeap -= dt;
    if (this.nextLeap <= 0 && day) {
      this.nextLeap = LIFE.leap * (0.5 + Math.random());
      const near = this.fish.filter((f) => !f.leap && Math.hypot(f.x - eye.x, f.z - eye.z) < 70);
      if (near.length) { const f = near[Math.floor(Math.random() * near.length)]; f.leap = { s: 0, x0: f.x, z0: f.z }; if (fx) fx.ripple(f.x, f.z, 0.5, 10); }
    }
    for (let i = 0; i < this.fish.length; i++) {
      const f = this.fish[i];
      let y = -f.deep, yaw = Math.atan2(f.tx, f.tz), pitch = 0;
      if (f.leap) {
        const L = f.leap; L.s += dt / 0.95;
        const s = Math.min(1, L.s);
        f.x = L.x0 - f.tx * 1.8 * s; f.z = L.z0 - f.tz * 1.8 * s;
        y = -0.25 + Math.sin(Math.PI * s) * 0.85; pitch = Math.cos(Math.PI * s) * 0.9;
        if (L.s >= 1) { f.leap = null; if (fx) fx.ripple(f.x, f.z, 0.7, 14); f.bx = f.x; f.bz = f.z; }
      } else {
        // it holds against the stream, drifts, and darts a few metres now and then
        f.dart -= dt;
        if (f.dart < -4 - (f.ph % 3) * 3) { f.dart = 0.6; f.dx = (Math.sin(t + f.ph * 7) > 0 ? 1 : -1) * (1.5 + (f.ph % 1) * 2); }
        const k = f.dart > 0 ? dt * 4 : 0;
        f.bx -= f.tx * f.dx * k; f.bz -= f.tz * f.dx * k;
        if (Land.heightAt(f.bx, f.bz) > -0.9) { f.bx += f.tx * f.dx * k; f.bz += f.tz * f.dx * k; }
        f.x = f.bx + Math.sin(t * 0.7 + f.ph) * 0.25 * -f.tz; f.z = f.bz + Math.sin(t * 0.7 + f.ph) * 0.25 * f.tx;
        yaw += Math.sin(t * 1.3 + f.ph) * 0.12;
      }
      _e.set(pitch, yaw, 0); _q.setFromEuler(_e); _p.set(f.x, y, f.z); _s.setScalar(f.size);
      this.fishMesh.setMatrixAt(i, _m.compose(_p, _q, _s));
    }
    this.fishMesh.instanceMatrix.needsUpdate = true;
  }

  /* shown: the vale is in view (not the gate, the crypt or the glass); p: the player, when the game has begun */
  update(dt, camera, p, shown, night, fx) {
    this.hareMesh.visible = this.fishMesh.visible = this.birds.visible = shown;
    if (!shown) return;
    this.birdMat.uniforms.uNightK.value = smooth(0.25, 0.8, night);
    const eye = camera.position;
    this.updateHares(dt, eye, p);
    if (Land.riverDist(eye.x, eye.z) < 160) this.updateFish(dt, eye, fx, night < 0.5);
    else this.fishMesh.visible = false;
  }
}
