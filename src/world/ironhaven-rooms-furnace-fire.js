/* global THREE */
/* Inside the Furnace House (Session 3584): its fire. Only the `ironhaven-rooms-furnace*` files call this.
   - `Hot`: everything that glows by its own heat, one mesh and one draw: iron that runs, iron that stands, the furnace's
     throat, a bar on the anvil. Each face has a heat, 0 (a crust, black) to 1 (white), and a kind: how it moves
   - `Flames`: cards of flame that face the eye, one draw
   - `Burn`: where a foot on the hot costs a little health, and never the last of it
   The numbers go into bloom, so they are small: the whitest iron is (2.2, 1.4, 0.9) and little of the picture is that */
import { G } from '../game/ctx.js';
import { U, HEAD } from '../render/shared.js';
import { strike } from '../game/combat.js';
import { theirs } from '../game/challenge.js';

/* what they share: how hard the bellows are blowing, 0 to 1, told by the works each frame */
export const BLOW = { value: 0.5 };
export const RUN = 0, STILL = 1, BRICK = 2, FALL = 3;

export class Hot {
  constructor() { this.P = []; this.A = []; this.I = []; }
  /* four corners in order; `w` and `l` how wide and long it is (metres), `v0` where along the run it begins */
  face(a, b, c, d, heat, kind = STILL, w = 1, l = 1, v0 = 0) {
    const n = this.P.length / 3; this.P.push(...a, ...b, ...c, ...d); for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) this.A.push(u * w / 2, v0 + v * l, heat, kind + 10 * Math.round(Math.min(9, w) * 10)); this.I.push(n, n + 1, n + 2, n, n + 2, n + 3); return this;
  }
  /* flat on the floor, from (x0, z0) to (x1, z1), run along x or z */
  flat(x0, x1, z0, z1, y, heat, kind, along = 'z', v0 = 0) {
    if (along === 'z') { const w = Math.abs(x1 - x0), l = Math.abs(z1 - z0), [a, b] = z0 > z1 ? [x0, x1] : [x1, x0]; return this.face([a, y, z0], [b, y, z0], [b, y, z1], [a, y, z1], heat, kind, w, l, v0); }
    const w = Math.abs(z1 - z0), l = Math.abs(x1 - x0), [a, b] = x1 > x0 ? [z0, z1] : [z1, z0]; return this.face([x0, y, a], [x0, y, b], [x1, y, b], [x1, y, a], heat, kind, w, l, v0);
  }
  disc(x, y, z, r, heat, kind = STILL, n = 14) { for (let i = 0; i < n; i++) { const p = (k) => [x + Math.cos(k / n * 6.28318) * r, y, z - Math.sin(k / n * 6.28318) * r], q = this.P.length / 3; this.P.push(x, y, z, ...p(i), ...p(i + 1)); const e = kind + 10 * Math.round(Math.min(9, 2 * r) * 10); this.A.push(0, 0, heat, e, r * 0.98, i, heat, e, r * 0.98, i + 1, heat, e); this.I.push(q, q + 1, q + 2); } return this; }
  tube(pts, r, heat, kind = FALL, n = 7) { let v = 0; for (let k = 0; k + 1 < pts.length; k++) { const a = pts[k], b = pts[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), R = (q) => (typeof r === 'function' ? r(q / (pts.length - 1)) : r); for (let i = 0; i < n; i++) { const p = (o, j, q) => [o[0] + Math.cos(j / n * 6.28318) * q, o[1], o[2] + Math.sin(j / n * 6.28318) * q]; this.face(p(a, i + 1, R(k)), p(a, i, R(k)), p(b, i, R(k + 1)), p(b, i + 1, R(k + 1)), heat, kind, 0.3, l, v); } v += l; } return this; }
  mesh(name) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(this.A, 4)); g.setIndex(this.I); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, hotMat()); m.name = name; m.castShadow = m.receiveShadow = false; m.matrixAutoUpdate = false; return m;
  }
}
let HOT = null;
function hotMat() {
  if (HOT) return HOT;
  HOT = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, noiseTex: U.noiseTex, uBlow: BLOW }, side: THREE.DoubleSide,
    vertexShader: 'attribute vec4 aH; varying vec4 vH; varying vec3 vP; void main() { vH = aH; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`uniform float uTime, uBlow; uniform sampler2D noiseTex; varying vec4 vH; varying vec3 vP;
      void main() {
        float wide = floor(vH.w / 10.0 + 0.001), kind = vH.w - 10.0 * wide, h = vH.z, t = 0.0; float w = max(0.1, wide * 0.1);
        float e = abs(vH.x) / (w * 0.5); vec2 q = vec2(vH.x * 0.9, vH.y * 0.32);
        float K = floor(kind + 0.5);
        if (K < 0.5) {           /* it runs: long streaks, quicker in the middle, a crust that drags along the banks */
          float a = texture2D(noiseTex, vec2(vH.x * 0.35, vH.y * 0.07 - uTime * 0.13)).r, b = texture2D(noiseTex, vec2(vH.x * 0.9 + 0.3, vH.y * 0.22 - uTime * 0.23)).g;
          t = h * (1.08 - 0.5 * smoothstep(0.45, 1.0, e)) - 0.55 * smoothstep(0.52, 0.8, a * 0.6 + b * 0.5 + 0.12 * e);
        } else if (K < 1.5) {    /* it stands: skin over it, bright in the cracks of the skin */
          float a = texture2D(noiseTex, vP.xz * 0.21 + vP.y * 0.1).r, b = texture2D(noiseTex, vP.xz * 0.6 + uTime * 0.004).g;
          float crack = 1.0 - smoothstep(0.0, 0.09, abs(a * 0.55 + b * 0.45 - 0.5)); t = h * (0.72 + 0.35 * b) + 0.3 * h * crack - 0.2 * smoothstep(0.75, 1.0, e);
        } else if (K < 2.5) {    /* brick and coal behind the fire: hottest at its heart, and it answers the bellows */
          float a = texture2D(noiseTex, vP.xy * 0.23 + vP.z * 0.2 + vec2(0.0, -uTime * 0.05)).r; t = h * (0.7 + 0.42 * a + 0.22 * uBlow - 0.11 * vH.y);
        } else { float a = texture2D(noiseTex, vec2(vH.x * 2.0, vH.y * 0.2 - uTime * 0.9)).r; t = h * (0.8 + 0.35 * a); }
        vec3 c = vec3(0.012, 0.009, 0.008) + vec3(0.62, 0.045, 0.006) * smoothstep(0.08, 0.45, t) + vec3(0.75, 0.33, 0.03) * smoothstep(0.38, 0.78, t) + vec3(0.85, 1.05, 0.85) * smoothstep(0.7, 1.12, t);
        gl_FragColor = vec4(c, 1.0);
      }` });
  return HOT;
}

/* list: [x, y (its foot), z, wide, high, how bright, how much the bellows lift it] */
export function flames(list, name) {
  const P = [], O = [], K = [], I = []; list.forEach(([x, y, z, w, h, k = 1, lift = 0], i) => { const n = P.length / 3; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(x, y, z); O.push(u * w / 2, v * h, u, v); K.push(i * 1.37, k, lift); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(O, 4)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeBoundingSphere(); g.boundingSphere.radius += 4;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, noiseTex: U.noiseTex, uBlow: BLOW }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'uniform float uBlow; attribute vec4 aO; attribute vec3 aK; varying vec2 vU; varying vec3 vK; void main() { vU = aO.zw; vK = aK; vec3 r = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])); vec3 p = position + r * aO.x + vec3(0.0, aO.y * (1.0 + aK.z * (uBlow - 0.5)), 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
    fragmentShader: /* glsl */`uniform float uTime; uniform sampler2D noiseTex; varying vec2 vU; varying vec3 vK;
      void main() {
        float y = vU.y, n = texture2D(noiseTex, vec2(vU.x * 0.045 + vK.x, y * 0.08 - uTime * 0.11 + vK.x)).r, n2 = texture2D(noiseTex, vec2(vU.x * 0.1 + vK.x * 2.0, y * 0.16 - uTime * 0.2)).g;
        float x = vU.x + (n - 0.5) * 1.1 * y, d = 1.0 - abs(x) / (0.92 - 0.7 * y); float f = smoothstep(0.0, 0.55, d) * smoothstep(1.0, 0.25, y + (n2 - 0.4) * 0.75) * smoothstep(0.0, 0.08, y);
        f *= f; vec3 c = mix(vec3(0.75, 0.13, 0.015), vec3(1.25, 0.62, 0.14), smoothstep(0.25, 0.95, f)) * f; gl_FragColor = vec4(c * vK.y, 1.0);
      }` }));
  m.name = name; m.castShadow = m.receiveShadow = false; m.matrixAutoUpdate = false; m.renderOrder = 5; return m;
}
void HEAD;

/* ---------------- a foot on the hot ----------------
   A patch is { x0, x1, z0, z1, y } or { x, z, r, y }: one whose feet are within a hand of `y` over it is burned soon after
   stepping in and every so often while they stay. A jump clears it and a roll goes through it. It leaves a fifth of
   anybody's health, always: a furnace is a thing to be stung by, not to die of */
export const SCORCH = { first: 0.15, every: 0.6, share: 0.045, leaves: 0.2 };
const DEF = { name: 'fe_burn', dmg: 1, post: 0, unblockable: true, parry: false, stop: 0.02 };
export class Burn {
  constructor(id) { this.patches = []; this.at = null; this.n = 0; this.fire = { id: id + ':fire', team: 'none', power: 1, pos: new THREE.Vector3(), onParried() {}, onHit() {} }; }
  add(p) { this.patches.push(p); return this; }
  under(o) { for (const m of this.patches) { if (o.pos.y < m.y - 0.3 || o.pos.y > m.y + 0.24) continue; if (m.r ? Math.hypot(o.pos.x - m.x, o.pos.z - m.z) < m.r : o.pos.x > m.x0 && o.pos.x < m.x1 && o.pos.z > m.z0 && o.pos.z < m.z1) return m; } return null; }
  tick(o) {
    const m = !o || o.dead ? null : this.under(o); if (!m) { this.at = null; return false; } if (this.at === null) { this.at = G.t + SCORCH.first; return false; } if (G.t < this.at || o.iframe) return false;
    this.at = G.t + SCORCH.every; const p = this.fire.pos.set(m.r ? m.x : (m.x0 + m.x1) / 2, o.pos.y, m.r ? m.z : Math.max(m.z0, Math.min(m.z1, o.pos.z))), room = o.hp - o.hpMax * SCORCH.leaves; if (Math.abs(p.x - o.pos.x) < 0.02) p.x += 0.05;
    if (G.fx) G.fx.burst({ x: o.pos.x, y: o.pos.y + 0.3, z: o.pos.z }, [1.6, 0.7, 0.16], 9, 2.6, 0.07); if (room <= 0.5) return true;
    this.fire.power = Math.min(room / 1.08 / theirs(), o.hpMax * SCORCH.share); /* the challenge is asked in `strike`: a harder step burned one below the fifth it leaves (Session 3604) */ strike(this.fire, o, DEF, { n: ++this.n, charge: 1 }, new THREE.Vector3(o.pos.x, o.pos.y + 0.5, o.pos.z), p.x, p.z); return true;
  }
}
