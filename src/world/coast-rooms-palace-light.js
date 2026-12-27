/* global THREE */
/* The palace's rooms, their light and what is seen from their windows (Session 3729). The light of each lamp and window is laid on the
   stone once, as the Keep's hall in Ironhaven has it (ironhaven-rooms-hall-light.js, `bake`), and one thing more: THE SEA'S LIGHT. The sun on
   the water throws a moving net of light up through the windows onto whatever looks down: a ceiling, a vault, the under side of an arch.
   What is out of doors is really there: the sky and the water are worked out by the eye's own line (`outside`), at the palace's own height
   over the sea, and ships go by on it. Nothing of the Coast is drawn while you are inside. Every number is a first guess */
import { U } from '../render/shared.js';
import { kitMaterial, Mesher, SURF } from './kit.js';
import { DAY } from './roomkit.js';
import { bake, LIT, light as hallLight } from './ironhaven-rooms-hall-light.js';

/* set for the room one is in: how far its floor's zero lies over the water */
const SEA = { uUp: { value: 44 }, uNet: { value: 1 }, uBounce: { value: new THREE.Vector3() } };
/* `up`: that height; `net`: how much of the sea's light its ceiling has; `bounce`: the day thrown back off its own floor and walls, warm as
   the stone is, which is what the wall round a bright window is lit by */
export function light(t, up = 44, net = 1, bounce = 0.12) { SEA.uUp.value = up; SEA.uNet.value = net; SEA.uBounce.value.set(bounce, bounce * 0.84, bounce * 0.58); return hallLight(t); }

const NET = 'float netAt(vec2 p, float t) { float a = texture2D(noiseTex, p * 0.052 + vec2(t * 0.0075, t * 0.004)).r, b = texture2D(noiseTex, p * 0.071 + vec2(-t * 0.006, t * 0.0083) + 0.37).r; float w = 1.0 - abs(a - b) * 5.5; return pow(max(w, 0.0), 3.0); }';
let mat = null;
function palaceMaterial() {
  if (mat) return mat; const kit = kitMaterial(); mat = kit.clone(); mat.customProgramCacheKey = () => 'og:palacerooms';
  mat.onBeforeCompile = (sh, r) => {
    kit.onBeforeCompile(sh, r); Object.assign(sh.uniforms, { uFire: LIT.uFire, uCandle: LIT.uCandle, uDay: LIT.uDay, uSunIn: LIT.uSunIn, uNet: SEA.uNet, uBounce: SEA.uBounce, uClock: U.uTime });
    sh.vertexShader = 'attribute vec3 aBake; varying vec3 vBake;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBake = aBake;');
    sh.fragmentShader = `uniform float uFire, uCandle, uSunIn, uNet, uClock; uniform vec3 uDay, uBounce; varying vec3 vBake;
` + sh.fragmentShader.replace('void main() {', NET + '\nvoid main() {').replace('#include <opaque_fragment>', `
      vec3 palace = vec3(1.0, 0.47, 0.17) * vBake.x * uFire + vec3(0.92, 0.56, 0.29) * vBake.y * uCandle + uDay * (vBake.z * vec3(0.44, 0.40, 0.32) + uBounce);
      { float down = smoothstep(0.1, 0.75, -normalize(vWN).y); if (down > 0.0) palace += uDay * vec3(1.0, 1.0, 0.92) * down * vBake.z * uNet * (0.25 + 2.6 * uSunIn * netAt(vWPos.xz + vWPos.y * 0.6, uClock)); }
      outgoingLight += diffuseColor.rgb * palace;
      #include <opaque_fragment>`);
  };
  return mat;
}
export function laid(M, name, S, cell) {
  const b = bake(M, S.lamps, S.panes, S.occ, cell), m = M.mesh(name); m.geometry.setAttribute('aBake', new THREE.BufferAttribute(b, 3)); m.material = palaceMaterial(); return m;
}

/* ---------------- what is out of doors ---------------- */
const COMMON = /* glsl */`
  float h1(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 hazeOf(vec3 d){ float east = smoothstep(-0.4, 0.6, d.x); return mix(uDay * vec3(1.0, 0.95, 0.86), uDay * vec3(0.72, 0.86, 0.98), east); }`;
const SKY = /* glsl */`
  vec3 skyOf(vec3 d){
    vec3 c = mix(uDay * vec3(0.24, 0.45, 0.78), hazeOf(d), exp(-max(d.y, 0.0) * 4.2));
    float n = texture2D(noiseTex, d.xz / (abs(d.y) + 0.16) * 0.055 + uTime * 0.0005).r; c = mix(c, uDay * 1.12, smoothstep(0.5, 0.78, n) * 0.75 * smoothstep(0.01, 0.12, d.y));
    return c + uDay * vec3(1.0, 0.8, 0.5) * pow(max(dot(d, uSun), 0.0), 60.0) * 0.5 * uSunIn; }
  vec3 seaOf(vec3 o, vec3 d){
    float t = -(o.y + uUp) / min(d.y, -1e-4); vec2 q = o.xz + d.xz * t + vec2(0.0, 0.0); float far = 1.0 - exp(-t / 2600.0);
    float a = texture2D(noiseTex, q * 0.021 + vec2(uTime * 0.006, uTime * 0.0035)).r, b = texture2D(noiseTex, q * 0.057 - vec2(uTime * 0.011, -uTime * 0.007)).g, big = texture2D(noiseTex, q * 0.0019 + 0.2).r;
    float river = smoothstep(-6.0, -40.0, q.x), w = (a - 0.5) * 0.6 + (b - 0.5) * 0.5; w *= exp(-t / 900.0);
    vec3 deep = mix(vec3(0.03, 0.13, 0.18), vec3(0.06, 0.22, 0.25), smoothstep(0.3, 0.7, big)); deep = mix(deep, vec3(0.1, 0.2, 0.17), river);
    float fres = pow(1.0 - clamp(-d.y, 0.0, 1.0), 4.0); vec3 c = uDay * deep * (1.0 + 1.3 * w); c = mix(c, hazeOf(d) * 0.9, clamp(fres * (0.65 + w), 0.0, 1.0));
    vec3 n = normalize(vec3((a - 0.5) * 0.7, 1.0, (b - 0.5) * 0.7)), r = reflect(d, n); c += uDay * vec3(1.0, 0.85, 0.6) * pow(max(dot(r, uSun), 0.0), 90.0) * 1.1 * uSunIn;
    c = mix(c, uDay * vec3(0.85, 0.92, 0.92), smoothstep(0.7, 0.9, b + 0.3 * w) * 0.3 * exp(-t / 300.0));
    return mix(c, hazeOf(d) * 0.97, far); }`;
/* the sky, the sea, the headland and the river's banks: a shell about the eye that only a window lets one see */
export function backdrop() {
  const g = new THREE.SphereGeometry(300, 24, 12), m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, noiseTex: U.noiseTex, uDay: { value: DAY.col }, uSun: { value: DAY.dir }, uSunIn: LIT.uSunIn, uUp: SEA.uUp, uNightOut: LIT.uNightOut }, side: THREE.BackSide, transparent: true, blending: THREE.NoBlending, fog: false, depthWrite: false,   /* `transparent`, and nothing shows through it: what fits a room's floors (ironhaven-treads.js) passes over such, and would else ask about six hundred metres of sea */
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww * vec4(1.0, 1.0, 0.99999, 1.0); }',
    fragmentShader: `uniform float uTime, uSunIn, uUp, uNightOut; uniform vec3 uDay, uSun; uniform sampler2D noiseTex; varying vec3 vD; ${COMMON} ${SKY}
      void main(){ vec3 d = normalize(vD), o = cameraPosition, c; float az = atan(d.x, -d.z);
        c = d.y < -0.0006 ? seaOf(o, d) : skyOf(d);
        /* the headland, south and east; the plain and the hills behind it, west */
        float e = d.y / max(length(d.xz), 1e-3), n1 = texture2D(noiseTex, vec2(az * 0.31, 0.21)).r, n2 = texture2D(noiseTex, vec2(az * 1.7, 0.63)).g;
        float head = smoothstep(1.95, 2.5, az) * (0.022 + 0.03 * n1); if (d.x > 0.0 && e > -0.006 && e < head) c = mix(uDay * vec3(0.3, 0.36, 0.3), hazeOf(d), 0.62);
        if (d.x < 0.0) { float hill = 0.02 + 0.075 * n1 + 0.01 * n2; if (e > -0.02 && e < hill) c = mix(uDay * mix(vec3(0.3, 0.36, 0.2), vec3(0.42, 0.42, 0.44), smoothstep(0.02, 0.09, e)), hazeOf(d), 0.55);
          /* the banks: fields and the two halves of the city, either side of the river */
          if (d.y < -0.004) { float t = -(o.y + uUp - 6.0) / d.y; vec2 q = o.xz + d.xz * t; float bend = 40.0 * sin(q.x * 0.0021), bank = min(abs(q.y - bend) - 168.0, 900.0); if (bank > 0.0 && q.x < -20.0) {
            float town = 1.0 - smoothstep(300.0, 620.0, -q.x); vec2 cell = q / vec2(13.0, 16.0), id = floor(cell), f = fract(cell); float r = h1(id);
            vec3 roof = mix(vec3(0.5, 0.2, 0.11), vec3(0.62, 0.32, 0.17), r) * (0.72 + 0.4 * step(0.5, f.x)); if (f.x < 0.1 || f.y < 0.12) roof = vec3(0.45, 0.4, 0.3); if (r > 0.86) roof = vec3(0.13, 0.22, 0.09);
            float strip = h1(floor(vec2(q.x * 0.008, q.y * 0.016))); vec3 field = mix(vec3(0.25, 0.32, 0.12), vec3(0.55, 0.46, 0.2), strip); vec3 land = uDay * mix(field, roof, town);
            land += vec3(1.5, 0.8, 0.28) * uNightOut * town * step(0.72, h1(id + 9.0)) * step(abs(f.x - 0.3), 0.05) * step(abs(f.y - 0.5), 0.05);
            if (bank < 5.0) land = uDay * vec3(0.55, 0.5, 0.4); c = mix(land, hazeOf(d), 1.0 - exp(-t / 2400.0)); } } }
        gl_FragColor = vec4(c, 1.0); }`,
  }));
  m.name = 'coast-palace:outside'; m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.renderOrder = -2; return m;
}

/* the ships: drawn once each, and moved along their way by the clock. A way: { from, to, secs, at, big, sail }, in the room's metres */
function shipMesh(M, sail) {
  const H = 0x5a3a22, D = 0x3d2718, n = 10, half = (t) => 4.1 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)), 0.55) * (t > 0.86 ? (1 - t) / 0.14 : 1), top = (t) => 4.6 + 2.6 * Math.pow(Math.abs(t - 0.45) * 1.8, 2);
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, za = 16 - 32 * a, zb = 16 - 32 * b; for (const s of [-1, 1]) { const q = [[s * half(a) * 0.7, -0.6, za], [s * half(b) * 0.7, -0.6, zb], [s * half(b), top(b), zb], [s * half(a), top(a), za]]; M.ink(H, SURF.plain, 0.05); if (s > 0) M.quad(...q); else M.quad(q[1], q[0], q[3], q[2]); const w = q.map((p, k) => [p[0] * 1.02, p[1] - (k < 2 ? -top(k ? b : a) - 0.4 : 0.05), p[2]]); w[0][1] = top(a) - 0.7; w[1][1] = top(b) - 0.7; w[0][0] = w[3][0]; w[1][0] = w[2][0]; M.ink(0xd9a53a, SURF.plain, 0); if (s > 0) M.quad(...w); else M.quad(w[1], w[0], w[3], w[2]); }
    M.ink(0x9a7748, SURF.plain, 0.06); M.quad([-half(a), top(a) - 1, za], [half(a), top(a) - 1, za], [half(b), top(b) - 1, zb], [-half(b), top(b) - 1, zb]); }
  M.ink(H).quad([-half(0), top(0), 16], [-half(0) * 0.7, -0.6, 16], [half(0) * 0.7, -0.6, 16], [half(0), top(0), 16]); M.ink(D).box(0, 7.4, 13.4, 2.6, 1.4, 2.4);
  for (const [z, h, w] of [[7, 26, 7.4], [-2.5, 31, 8.6], [-10.5, 24, 6.6]]) { M.ink(D).drum(0, 3, z, 0.36, 0.16, h, 6);
    for (const [y0, y1, k0, k1] of [[7.5, 17, 1, 0.86], [17.6, h - 2, 0.82, 0.56]]) { const m = 6; for (let i = 0; i < m; i++) for (let j = 0; j < 3; j++) { const P = (u, v) => { const x = -1 + 2 * u, k = k0 + (k1 - k0) * v; return [x * w * k, y0 + (y1 - y0) * v, z - 0.5 - 2.1 * (1 - x * x * 0.8) * Math.sin(Math.PI * (0.15 + v * 0.8))]; }; const a = P(i / m, j / 3), b = P((i + 1) / m, j / 3), c = P((i + 1) / m, (j + 1) / 3), d = P(i / m, (j + 1) / 3); M.ink(sail && (i === 2 || i === 3) ? sail : 0xf0e6cf, SURF.plain, 0.02); M.quad(b, a, d, c); M.quad(a, b, c, d); } M.ink(D).box(0, y1 + 0.2, z - 0.3, w * k1 + 0.3, 0.16, 0.16); } }
  M.ink(D).box(0, 7.6, -19, 0.22, 0.22, 5.5); M.ink(sail || 0x9a1f22).box(0, 34.6, -0.9, 0.05, 0.6, 1.7);
}
function boatMesh(M) {
  const n = 8, half = (t) => 1.15 * Math.sin(Math.PI * (0.08 + 0.84 * t)); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, za = 3.6 - 7.2 * a, zb = 3.6 - 7.2 * b; for (const s of [-1, 1]) for (const f of [1, -1]) { const q = [[s * half(a) * 0.6, -0.2, za], [s * half(b) * 0.6, -0.2, zb], [s * half(b), 0.75, zb], [s * half(a), 0.75, za]]; M.ink(f > 0 ? 0x2f5a6a : 0x7a5a38, SURF.plain, 0.05); if (s * f > 0) M.quad(...q); else M.quad(q[1], q[0], q[3], q[2]); } M.ink(0x6d5032).quad([-half(a) * 0.9, 0.12, za], [half(a) * 0.9, 0.12, za], [half(b) * 0.9, 0.12, zb], [-half(b) * 0.9, 0.12, zb]); }
  for (const z of [-1.6, 0.6, 2.3]) M.ink(0x8a6a42).box(0, 0.5, z, 1.02, 0.04, 0.14); for (const [x, z, c] of [[-0.35, -0.6, 0xc9b48a], [0.4, -0.4, 0xb89d6c], [0, -1.0, 0xa8432c], [0.3, 1.4, 0x6a4a2c], [-0.3, 1.5, 0x6a4a2c]]) M.ink(c, SURF.plain, 0.1).drum(x, 0.14, z, 0.34, 0.26, 0.55, 7);
}
let hull = null;
const seaMat = () => hull || (hull = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uDay: { value: DAY.col }, uSun: { value: DAY.dir }, uSunIn: LIT.uSunIn, uShade: { value: 1 } }, transparent: true, forceSinglePass: true, blending: THREE.NoBlending, fog: false,
  vertexShader: 'attribute vec3 color; varying vec3 vC, vN, vW; void main(){ vC = color; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform vec3 uDay, uSun; uniform float uSunIn; varying vec3 vC, vN, vW; ${COMMON} void main(){ vec3 d = vW - cameraPosition; float t = length(d); vec3 n = normalize(vN); float l = 0.42 + 0.14 * n.y + 0.75 * uSunIn * max(dot(n, uSun), 0.0) + 0.12 * (1.0 - uSunIn); gl_FragColor = vec4(mix(vC * uDay * l, hazeOf(d / t), 1.0 - exp(-t / 2300.0)), 1.0); }` }));
export function ships(g, ways, up) {
  const list = ways.map((w, i) => { const M = new Mesher(37290 + i); M.at(0, 0, 0, 0); if (w.boat) boatMesh(M); else shipMesh(M, w.sail); const m = M.mesh('coast-palace:ship'); m.material = seaMat(); m.castShadow = m.receiveShadow = false; m.matrixAutoUpdate = true; m.frustumCulled = false; m.renderOrder = -1; m.scale.setScalar(w.big || 1); g.add(m); return { w, m }; });
  const sail = (t) => { for (const { w, m } of list) { const u = ((t / w.secs + (w.at || 0)) % 1 + 1) % 1, a = w.from, b = w.to || a; m.position.set(a[0] + (b[0] - a[0]) * u, -up + 0.18 * Math.sin(t * 0.9 + a[1]), a[1] + (b[1] - a[1]) * u); m.rotation.set(0.02 * Math.sin(t * 0.7 + a[0]), w.to ? Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])) : w.yaw || 0, 0.025 * Math.sin(t * 0.8 + a[1])); } };
  sail(0); return sail;
}

/* clear panes: the leads and a little of the sky in the glass. `list` is what the Stage's `window` pushed */
export function glass(list) {
  const P = [], T = [], C = []; for (const p of list) for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...p.q[i]); T.push(...p.uv[i]); C.push(...(p.tint || [1, 1, 1])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uDay: { value: DAY.col }, noiseTex: U.noiseTex }, side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false,
    vertexShader: 'attribute vec3 aC; varying vec3 vC; varying vec2 vUv; void main(){ vUv = uv; vC = aC; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uDay; uniform sampler2D noiseTex; varying vec3 vC; varying vec2 vUv; void main(){ vec2 q = vUv / vec2(0.35, 0.52), f = abs(fract(q) - 0.5), w = fwidth(q) * 0.8; float lead = max(smoothstep(0.47 - w.x, 0.5, f.x), smoothstep(0.48 - w.y, 0.5, f.y)), near = clamp(1.0 - max(w.x, w.y) * 2.5, 0.0, 1.0);
      float n = texture2D(noiseTex, vUv * 0.3).r; float stain = 1.0 - min(vC.r, min(vC.g, vC.b)); vec3 c = uDay * vC * mix(0.7, 0.5, stain); float a = 0.05 + 0.06 * n + 0.75 * stain; gl_FragColor = vec4(mix(c, vec3(0.03), lead * near * 0.9), mix(a, 0.8, lead * near)); }` }));
  m.name = 'coast-palace:glass'; m.castShadow = m.receiveShadow = false; m.renderOrder = 5; return m;
}
export { LIT };
