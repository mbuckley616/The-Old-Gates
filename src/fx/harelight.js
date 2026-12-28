/* global THREE */
// The wind that has got into the ring fort's hare (Session 3827; Michael, 27 Dec 2026, of the chase: "I feel like this needs to be more mystical? Why is it
// just a regular hare? What makes that magical?"). She has lain beside an old stone for nine years, and what is in the stone is in her.
//   her coat     the gates' own script lies asleep in it, a paler hair and no more. As she runs it is lit, from her head back along her flanks, up her ears and
//                on her long feet, and the nearer she is to the stone the brighter (`windCoat`). When she looks at you her eyes have it.
//   her track    the grass lies down where she went and stands again (render/grass.js reads `HT`, render/track.js), and a line of light is left on the ground, broken into
//                signs, that fades in a few seconds: which is also how she is tracked (`Track`).
//   the stones   the old half of the maze has the same signs cut in it, dark until she goes by, and dark again behind her (`answering`).
// One list of where she has been feeds all three: `HT.uHT`, eight places a few metres apart, newest first, each with what is left of it. With `HT.uHN` at 0
// nothing asks. Only drawn: nothing here decides anything. The colour is the Wind gate's (world/glow.js). Every number is a first guess.
import { lambert, RIM, U } from '../render/shared.js';
import { GLOW } from '../world/glow.js';
import { hp } from '../actors/hare-body.js';
import { heightAt } from '../world/land.js';
import { SIGNS } from '../world/oldstone.js';
import { HT, HT_N as N, TRACK_GLSL } from '../render/track.js';
import { clamp } from '../core/util.js';
import { FRONT } from './lightbody.js';

const STEP = 4.5, KEEP = 3.4, LIFE = 6.5, MAX = 260, C = GLOW.wind;
/* the old stones' signs (`SIGNS`, world/oldstone.js) written along a line, a stem and the strokes on it, in twos and fives: `s` along it, a letter to each whole number; `v` across, the strokes
   reaching from -1 to 1 */
const LINE = /* glsl */`float hline(float s, float v) { float c = floor(s), f = fract(s) * 6.4, r = texture2D(noiseTex, vec2(c * 0.137, 0.31)).r, r2 = texture2D(noiseTex, vec2(c * 0.071, 0.77)).g;
  float n = 1.0 + floor(fract(r * 9.0) * 5.0), k = fract(r2 * 7.0), w = smoothstep(0.3, 0.16, abs(fract(f) - 0.5)) * step(f, n), side = k < 0.36 ? step(0.0, v) : k < 0.72 ? step(v, 0.0) : 1.0;
  return max(w * side * smoothstep(1.0, 0.86, abs(v)), smoothstep(0.17, 0.07, abs(v)) * 0.8); }`;

/* her coat: the body's own cloth of light and shade (actors/rig.js, `bodyMaterial`), and the signs in it. Its places are the ones she was built at, so they
   stay on her as she bends */
/* `lit`: how much of her is light and not a hare at all (fx/lightbody.js; Session 3849), which is not drawn here */
export function windCoat(lit = { value: 0 }) {
  const e = hp(0.27, 0.06, 0.197), u = { uRun: { value: 0 }, uNear: { value: 0 }, uLook: { value: 0 }, uFlow: { value: 0 }, uEye: { value: new THREE.Vector3(...e) }, uLit: lit };
  const m = lambert({ vertexColors: true }, {
    key: 'hare:wind', uniforms: { ...u, uTint: { value: new THREE.Color(1, 1, 1) } }, vpars: 'varying vec3 vBP; varying vec3 vBN;', vnormal: 'vBP = position; vBN = normal;',
    fpars: '#define RIM_K 0.28\nuniform sampler2D noiseTex; uniform float uRun; uniform float uNear; uniform float uLook; uniform float uFlow; uniform vec3 uEye; uniform vec3 uTint; varying vec3 vBP; varying vec3 vBN; uniform float uLit; float hSig; float hEye;\n' + FRONT + LINE,
    fcolor: /* glsl */`if (uLit > frontAt(vBP)) discard;
    { vec3 p = vBP; float out_ = abs(normalize(vBN).x);
      /* three lines along her side, rising over the loin and falling to the breast; one up the back of each ear; two over each long foot */
      float line = p.y - 0.13 * sin(p.z * 2.3 + 0.4) - 0.05 * sin(p.z * 5.0), q = (line - 1.02) / 0.17, row = floor(q + 0.5);
      hSig = step(-1.5, row) * step(row, 1.5) * hline(p.z * 3.3 + row * 7.3, (q - row) * 2.9) * smoothstep(0.3, 0.6, out_) * smoothstep(-1.05, -0.8, p.z) * smoothstep(1.0, 0.75, p.z);
      float ear = smoothstep(uEye.y + 0.3, uEye.y + 0.4, p.y); hSig = max(hSig, ear * hline(p.y * 3.6, (abs(p.x) - 0.125 - (p.y - uEye.y) * 0.17) * 16.0));
      float foot = smoothstep(0.24, 0.17, p.y); hSig = mix(hSig, hline(p.z * 5.0, (abs(p.x) - 0.2) * 14.0), foot * step(0.3, normalize(vBN).y));
      vec3 e = vec3(abs(p.x), p.yz) - uEye; float er = length(e.yz); hEye = smoothstep(0.028, 0.036, er) * smoothstep(0.056, 0.05, er) * step(-0.05, e.x);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.2 + 0.04, hSig * 0.5); }`,
    flight: RIM + /* glsl */`{ float wave = 0.45 + 0.55 * pow(0.5 + 0.5 * sin(vBP.z * 4.2 - vBP.y * 2.0 - uFlow), 2.0);
      outgoingLight += vec3(${C.map((v) => v.toFixed(2)).join(', ')}) * (hSig * wave * (uRun * (1.1 + 1.1 * uNear) + 0.32 * uNear + 0.03) + hEye * uLook * 0.9); }`,
  });
  m.userData = { flash: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) }, glow: { value: new THREE.Color(0, 0, 0) } }; m.wind = u; return m;
}

/* and what she wears, which goes and comes with the hare */
export const windTack = (lit) => lambert({ vertexColors: true }, { key: 'hare:tack', uniforms: { uLit: lit }, vpars: 'varying vec3 vBP;', vnormal: 'vBP = position;', fpars: '#define RIM_K 0.28\nuniform sampler2D noiseTex; uniform float uLit; varying vec3 vBP;\n' + FRONT, fcolor: 'if (uLit > frontAt(vBP)) discard;', flight: RIM });

/* the signs on the old stones: a mesh laid a finger off them, seen only where there is light in it. `awake`: how much they have of their own */
let old = null; export const AWAKE = { value: 0 };
export function answering() {
  return (old ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...HT, uAwake: AWAKE, uTime: U.uTime, noiseTex: U.noiseTex },
    vertexShader: 'attribute vec3 color; varying float vR; varying vec3 vP; varying vec3 vN; void main() { vR = color.r; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime; uniform float uAwake; uniform sampler2D noiseTex; varying float vR; varying vec3 vP; varying vec3 vN; ${TRACK_GLSL} ${SIGNS}
      void main() { vec3 n = abs(normalize(vN)); vec2 uv = vR > 9.5 ? vec2(vP.y * 3.3, vR - 10.0) : vec2(dot(vP.xz, vec2(-normalize(vN).z, normalize(vN).x)) * 3.9, vR); float k = uHN > 0.5 ? hareAt(vP.xz, 7.0).x : 0.0; k = k * k * k * (0.8 + 0.2 * sin(uTime * 7.0 + vP.y * 3.0));
        float e = clamp(fwidth(uv.x) * 0.7, 0.012, 0.3), s = mix(signAt(uv, e, floor(vP.x * 0.21) + floor(vP.z * 0.17)), 0.3, smoothstep(0.35, 0.9, fwidth(uv.x))), a = 0.035 + 1.7 * k + uAwake * (0.6 + 0.25 * sin(uTime * 1.3 + vP.x * 0.3)); gl_FragColor = vec4(vec3(${C.map((v) => v.toFixed(2)).join(', ')}) * a * (s + 0.12 * k), 1.0); }` }));
}

/* the line she leaves. A strip of places, each its own age; drawn as one, a hand over the ground */
export class Track {
  constructor() {
    const g = this.geo = new THREE.BufferGeometry(); this.p = []; this.on = false; this.last = null;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('info', new THREE.BufferAttribute(new Float32Array(MAX * 6), 3).setUsage(THREE.DynamicDrawUsage));
    const idx = []; for (let i = 0; i < MAX - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx); g.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, noiseTex: U.noiseTex },
      vertexShader: 'attribute vec3 info; varying vec3 vI; void main() { vI = info; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTime; uniform sampler2D noiseTex; varying vec3 vI; ${LINE} void main() { float e = 1.0 - abs(vI.x), s = hline(vI.y * 0.8, vI.x * 1.05), k = max(vI.z, 0.0), d = texture2D(noiseTex, vec2(vI.y * 0.05, uTime * 0.05)).r;
        float a = (s + pow(max(e, 0.0), 2.0) * 0.12) * smoothstep(1.0 - k - 0.25, 1.0 - k + 0.15, d) * k; gl_FragColor = vec4(vec3(${C.map((v) => v.toFixed(2)).join(', ')}) * a * 1.25, 1.0); }` }));
    this.mesh.frustumCulled = false; this.mesh.name = 'hare:track'; this.mesh.visible = false; this.mesh.renderOrder = 3; this.run = 0;
  }
  clear() { this.p.length = 0; this.mesh.visible = false; HT.uHN.value = 0; for (const v of HT.uHT.value) v.w = 0; }
  /* each frame she is about: where she is, which way, and how much light is in her */
  tick(dt, m, bright) {
    const P = this.p; for (const q of P) q.t -= dt / LIFE; while (P.length && P[P.length - 1].t <= 0) P.pop();
    const x = m.pos.x, z = m.pos.z, h = P[0], far = h ? Math.hypot(h.x - x, h.z - z) : 9; if (far > 0.4 && m.v > 2.5) { this.run += Math.min(far, 3); P.unshift({ x, z, y: m.grounded ? heightAt(x, z) + 0.16 : m.pos.y + 0.1, t: clamp(bright, 0, 1), d: this.run, s: far > 6 ? 0 : 1 }); if (P.length > MAX - 1) P.length = MAX - 1; }
    /* eight of them, spread, for the grass and the stones: with her own place first */
    const T = HT.uHT.value; for (const v of T) v.w = 0; let k = 0, dd = -99; if (P.length) { T[0].set(x, z, 0, m.v > 2.5 ? 1 : P[0].t > 0.6 ? 0.6 : Math.max(0, P[0].t)); k = 1; dd = this.run; for (const q of P) if (k < N && dd - q.d >= STEP) { T[k++].set(q.x, q.z, 0, clamp((q.t - 1) * LIFE / KEEP + 1, 0.001, 1)); dd = q.d; } }
    HT.uHN.value = P.length ? 1 : 0; this.mesh.visible = P.length > 1; if (P.length < 2) return;
    const a = this.geo.attributes.position, b = this.geo.attributes.info, n = P.length; for (let i = 0; i < n; i++) { const q = P[i], A = P[Math.max(0, i - 1)], B = P[Math.min(n - 1, i + 1)], dx = A.x - B.x, dz = A.z - B.z, l = Math.hypot(dx, dz) || 1, w = 0.34, nx = -dz / l * w, nz = dx / l * w; a.setXYZ(i * 2, q.x - nx, q.y, q.z - nz); a.setXYZ(i * 2 + 1, q.x + nx, q.y, q.z + nz); b.setXYZ(i * 2, -1, q.d, q.t * q.s); b.setXYZ(i * 2 + 1, 1, q.d, q.t * q.s); }
    a.needsUpdate = b.needsUpdate = true; this.geo.setDrawRange(0, (n - 1) * 6);
  }
}
