/* global THREE */
// The island that breathes, drawn (Session 3854; world/seaisle.js has its shape, world/seaisle-live.js moves it, world/seaisle-grown.js is what stands on it).
//   All of it hangs in one group that is laid where the floor is laid, so what is drawn is what is stood on. The sea's own sheet hides whatever lies under it, so what
// is seen of the island through the water is painted on that sheet's top by a second one round it (`shoals`): the weed under the shallows, the foam where they meet, the white water
// that comes up it as it goes, and the dark length of it going down.
//   The one numbers' table all of this asks is `uShape`: how high it is at a place, and how much turf there is; and of the water there, how the sea breaks on it and how still it lies (Session 3918).
import { G } from '../game/ctx.js';
import { FOG, HEAD, U, lambert } from '../render/shared.js';
import { clamp, lerp, rng, smooth } from '../core/util.js';
import { SWELL, SWELL_U } from './swell.js';
import { CLEFT, G0, GIRTH, H, LOW, N, PLANTS, POOL, SHELF, SURF, calmAt, heightAt, on, turfAt } from './seaisle.js';
import { Grown } from './seaisle-grown.js';

const V3 = THREE.Vector3, _v = new V3(), _m = new THREE.Matrix4(), TURF = new Float32Array(N);
export const ISLE_U = { uShape: { value: null }, uLean: { value: 0 }, uShut: { value: 0 }, uRun: { value: 0 }, uOpen: { value: 0 }, uPitch: { value: 0 }, uLift: U.uLift };
const SHAPE = /* glsl */`uniform sampler2D uShape; vec4 shapeAll(vec2 p){ return texture2D(uShape, ((p - vec2(${G0.x.toFixed(1)}, ${G0.z.toFixed(1)})) / ${G0.cell.toFixed(2)} + 0.5) / vec2(${G0.nx.toFixed(1)}, ${G0.nz.toFixed(1)})); } vec2 shapeAt(vec2 p){ return shapeAll(p).rg; }`;
/* What keeps it from reading as a lawn (Session 3926; the critic, 28 Dec 2026: "in a still frame it reads as a lawn, not an island"). Three things wild turf by the sea has and a
   kept one has not, worked out by the ground's shader and the blades' alike from the same noise, so that the blades stand where the ground is green and nowhere else:
   `wildAt`, the bare back showing through the turf in scars ten to thirty metres long, combed the same way, crusted with the yellow lichen of rock by the sea; `burnAt`, turf the
   salt has scorched tawny in broad drifts; `bloomAt`, patches where a few blades end in a white flower. None of it comes within a few metres of what grows to be picked or of a
   tree (`KEEP`, filled as it is built). Drawn only: nothing stood on, grown or picked moves */
let KEEP = '';
const WILD = () => /* glsl */`
float wildAt(vec2 q){ float a = texture2D(noiseTex, vec2(q.x * 0.019, q.y * 0.0085) + vec2(0.41, 0.17)).g, b = texture2D(noiseTex, vec2(q.x * 0.07, q.y * 0.03) + vec2(0.13, 0.66)).r;
  float w = smoothstep(0.66, 0.74, a * 0.7 + b * 0.4); vec2 k; ${KEEP} return w; }
float burnAt(vec2 q){ return smoothstep(0.46, 0.64, texture2D(noiseTex, vec2(q.x * 0.013, q.y * 0.0072) + vec2(0.7, 0.21)).b * 0.68 + texture2D(noiseTex, q * 0.045 + 0.5).a * 0.4); }
float bloomAt(vec2 q){ return smoothstep(0.62, 0.74, texture2D(noiseTex, q * 0.021 + vec2(0.29, 0.83)).r * 0.8 + texture2D(noiseTex, q * 0.09).g * 0.3); }`;

/* ---------------- the ground of it ---------------- */
function ground() {
  const S = G0.cell, P = new Float32Array(N * 3), Nn = new Float32Array(N * 3), A = new Float32Array(N * 2), I = [], at = (i, j) => H[clamp(j, 0, G0.nz - 1) * G0.nx + clamp(i, 0, G0.nx - 1)];
  for (let j = 0, k = 0; j < G0.nz; j++) for (let i = 0; i < G0.nx; i++, k++) { P[k * 3] = G0.x + i * S; P[k * 3 + 1] = H[k]; P[k * 3 + 2] = G0.z + j * S; const a = (at(i - 1, j) - at(i + 1, j)) / (2 * S), b = (at(i, j - 1) - at(i, j + 1)) / (2 * S), l = Math.hypot(a, 1, b); Nn[k * 3] = a / l; Nn[k * 3 + 1] = 1 / l; Nn[k * 3 + 2] = b / l; A[k * 2] = GIRTH[k]; A[k * 2 + 1] = TURF[k]; }
  for (let j = 0; j < G0.nz - 1; j++) for (let i = 0; i < G0.nx - 1; i++) { const a = j * G0.nx + i, b = a + 1, c = a + G0.nx, d = c + 1; if (Math.max(H[a], H[b], H[c], H[d]) > -17) I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); g.setAttribute('aIs', new THREE.BufferAttribute(A, 2)); g.setIndex(I); g.computeBoundingSphere();
  const m = lambert({ color: 0xffffff }, { key: 'sea:isle', uniforms: ISLE_U, vpars: 'attribute vec2 aIs; varying vec2 vIs; varying vec3 vL; varying float vSide;', vmain: 'vIs = aIs; vL = position; vSide = abs(normal.x) / (abs(normal.x) + abs(normal.z) + 1e-4);',
    fpars: `uniform sampler2D noiseTex; uniform float uRun; varying vec2 vIs; varying vec3 vL; varying float vSide; ${WILD()}`,
    fcolor: /* glsl */`
      vec2 q_ = vL.xz; float y_ = vL.y, n1 = texture2D(noiseTex, q_ * 0.0131).r, n2 = texture2D(noiseTex, q_ * 0.067 + 0.3).g, n3 = texture2D(noiseTex, q_ * 0.31).b, far_ = smoothstep(260.0, 60.0, length(vViewPosition));
      /* it is all combed one way, along its length: long lines, close set, that wander a little together */
      float w_ = (n1 - 0.5) * 5.0 + (n2 - 0.5) * 0.3, comb = texture2D(noiseTex, vec2((q_.x + w_) * 0.17, q_.y * 0.0125)).g, fine = texture2D(noiseTex, vec2((q_.x + w_) * 0.62, q_.y * 0.041)).b;
      float turf = smoothstep(0.32, 0.62, vIs.y + (n2 - 0.5) * 0.7 + (fine - 0.5) * 0.35 * far_);
      vec3 grass = mix(vec3(0.045, 0.074, 0.03), vec3(0.088, 0.116, 0.044), smoothstep(0.32, 0.7, n1 * 0.6 + comb * 0.5)); grass = mix(grass, vec3(0.135, 0.128, 0.062), smoothstep(0.52, 0.8, comb * 0.6 + n2 * 0.5) * 0.55); grass *= 0.74 + 0.52 * mix(0.5, fine, 0.4 + 0.6 * far_);
      /* the scars, the scorch and the lichen (Session 3926) */
      float wild_ = wildAt(q_), burn_ = burnAt(q_); turf *= 1.0 - wild_ * smoothstep(1.2, 2.2, y_); grass = mix(grass, mix(vec3(0.15, 0.122, 0.058), vec3(0.2, 0.17, 0.09), n3) * (0.8 + 0.4 * comb), burn_ * 0.72);
      /* where nothing grows: furrows side by side the length of it, each as wide as a man is tall, that look like beds of old stone */
      float g_ = abs(vIs.x), lane = g_ * mix(17.0, 24.0, step(vIs.x, 0.0)) + (n1 - 0.5) * 0.7, f_ = fract(lane), fur = smoothstep(0.0, 0.24, f_) * smoothstep(1.0, 0.72, f_), bare = 1.0 - turf;
      vec3 back = mix(vec3(0.026, 0.029, 0.029), vec3(0.082, 0.08, 0.071), smoothstep(0.25, 0.8, n2 * 0.6 + n3 * 0.45)) * mix(0.34, 1.0, mix(0.7, fur, smoothstep(0.45, 0.12, fwidth(lane))));
      back = mix(back, vec3(0.052, 0.062, 0.05), smoothstep(0.45, 0.7, n1) * 0.6);
      { float up_s = wild_ * smoothstep(1.2, 2.2, y_); back = mix(back, mix(vec3(0.07, 0.07, 0.064), vec3(0.125, 0.12, 0.108), n3) * mix(0.55, 1.0, mix(0.75, fur, smoothstep(0.45, 0.12, fwidth(lane)))), up_s * 0.85);
        float li_ = smoothstep(0.58, 0.7, texture2D(noiseTex, q_ * 0.43 + 0.2).r * 0.6 + n2 * 0.5) * up_s; back = mix(back, mix(vec3(0.34, 0.26, 0.05), vec3(0.3, 0.3, 0.18), n1), li_ * mix(0.55, 0.9, far_)); }
      /* what sits on it: barnacles in crusts, thickest about the water; weed over the shallow side, brown and long, laid the same way */
      float crust = smoothstep(0.56, 0.72, n2 * 0.55 + n3 * 0.55 + 0.1 * smoothstep(3.0, 0.0, abs(y_ + 0.4))) * smoothstep(5.5, 2.0, y_) * smoothstep(-9.0, -4.0, y_); float dots = smoothstep(0.46, 0.62, texture2D(noiseTex, q_ * 1.9).a);
      back = mix(back, vec3(0.33, 0.315, 0.27), crust * mix(0.55, dots, far_) * 0.85);
      float weed = smoothstep(2.1, 1.1, y_ + (n2 - 0.5) * 1.6) * smoothstep(-7.0, -2.5, y_) * smoothstep(0.36, 0.54, n1 * 0.5 + comb * 0.42 + (vIs.x < 0.0 ? 0.16 : -0.06));
      vec3 kelp = mix(vec3(0.043, 0.036, 0.013), vec3(0.092, 0.082, 0.024), smoothstep(0.3, 0.75, fine)); kelp = mix(kelp, vec3(0.042, 0.082, 0.02), smoothstep(0.6, 0.75, n3 * 0.5 + n1 * 0.5) * 0.7); back = mix(back, kelp, weed);
      /* a little drift of broken shell where the water leaves it */
      float shell = smoothstep(0.55, 0.7, n1 * 0.4 + n3 * 0.35 + n2 * 0.25 + 0.22 * smoothstep(0.7, 0.0, abs(y_ - 1.0)) + 0.24 * smoothstep(1.1, 0.0, abs(y_ - ${(POOL.y + 0.3).toFixed(2)})) * step(length(q_ - vec2(${POOL.x.toFixed(1)}, ${POOL.z.toFixed(1)})), 23.0)) * smoothstep(0.0, 0.5, y_) * (1.0 - weed); back = mix(back, vec3(0.27, 0.25, 0.2) * (0.7 + 0.6 * n3), shell * 0.8);
      /* and the one strand there is, where the sea lets go of what it carries: broken shell, pale from a long way off, up as far as the sea has thrown it */
      float strand = smoothstep(17.0, 11.0, abs(q_.y - ${SHELF.z.toFixed(1)}) + (n1 - 0.5) * 9.0 + (n2 - 0.5) * 4.0) * smoothstep(23.0, 32.0, q_.x + (n2 - 0.5) * 9.0) * smoothstep(0.0, 1.0, y_); back = mix(back, vec3(0.5, 0.465, 0.375) * (0.72 + 0.5 * n3), strand * (0.72 + 0.28 * n2)); turf *= 1.0 - strand;
      vec3 col_ = mix(back, grass, turf);
      /* wet where the sea has been: to a man's height over it always, and all of what comes up out of it, with the water running off in threads and in sheets */
      float up_ = vWPos.y - 0.2, wet_ = max(max(smoothstep(1.7, 0.5, y_), uRun * smoothstep(3.6, 1.0, y_)), uWet) * step(0.0, up_ + 0.6), run = 0.0;
      if (uRun > 0.0 && y_ < 1.4) { vec2 v1 = vec2(n1 * 0.2, vWPos.y * 0.055 + uTime * 0.52), v2 = vec2(0.0, vWPos.y * 0.12 + uTime * 0.85); float sd_ = smoothstep(0.35, 0.65, vSide);   /* it runs down: so it is laid across the side on the sides, and across the end at the end */
        float t1 = mix(texture2D(noiseTex, vec2(q_.x * 0.21, 0.0) + v1).r, texture2D(noiseTex, vec2(q_.y * 0.21, 0.0) + v1).r, sd_), t2 = mix(texture2D(noiseTex, vec2(q_.x * 0.55, 0.0) + v2).g, texture2D(noiseTex, vec2(q_.y * 0.55, 0.0) + v2).g, sd_); run = uRun * smoothstep(1.4, 0.2, y_) * smoothstep(0.0, 0.5, up_) * smoothstep(0.47, 0.66, t1 * 0.6 + t2 * 0.5 - 0.02 * max(up_, 0.0)); }
      col_ *= mix(1.0, 0.62, wet_ * bare); diffuseColor.rgb = mix(col_, vec3(0.62, 0.68, 0.7), run * 0.8);
      float bump_ = (bare * (fur * 0.09 * smoothstep(0.3, 0.08, fwidth(lane)) + 0.1 * n3 + crust * dots * 0.05) + turf * (0.08 * comb + 0.03 * fine) + weed * 0.12 * fine) * far_;`,
    fnormal: /* glsl */`{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 gr = sign(det) * (dFdx(bump_) * r1 + dFdy(bump_) * r2); normal = normalize(max(abs(det), 1e-6) * normal - gr); }`,
    flight: /* glsl */`{ vec3 V_ = normalize(vViewPosition), S_ = (viewMatrix * vec4(uSunDir, 0.0)).xyz; float sh = pow(max(dot(normal, normalize(V_ + S_)), 0.0), 28.0), fr = min(pow(max(1.0 - max(dot(normalize(vNormal), V_), 0.0), 0.0), 4.0), 0.6); sh = min(sh, 0.5); float gloss_ = wet_ * bare * (1.0 - run); outgoingLight += (uSunColor * sh * 0.11 + uSkyColor * fr * 0.3) * gloss_; }` });
  const o = new THREE.Mesh(g, m); o.name = 'sea:isle:ground'; o.castShadow = o.receiveShadow = true; return o;
}

/* ---------------- the water about it ---------------- */
/* a sheet a little over the sea's, on the same swell. It knows how deep the island lies under each place by the same table as its ground, turned and tipped as it is */
const SHOAL = { uBase: { value: new THREE.Vector4() } /* its middle's place and height, and its lean */, uTurn: { value: new THREE.Vector2(1, 0) }, uGo: { value: 0 }, uAfter: { value: 0 } };
function shoals() {
  const X = 250, Z = 520, nx = 50, nz = 104, P = [], I = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) P.push(-X / 2 - 14 + X * i / nx, 0, -Z / 2 + 10 + Z * j / nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, c = a + nx + 1; I.push(a, c, a + 1, a + 1, c, c + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, ...SWELL_U, ...SHOAL, uShape: ISLE_U.uShape, uNight: U.uNight },
    vertexShader: `${SWELL} uniform vec4 uBase; uniform vec2 uTurn; varying vec3 vW; varying vec2 vL; void main(){ vL = position.xz; vec2 w = uBase.xz + vec2(vL.x * uTurn.x + vL.y * uTurn.y, vL.y * uTurn.x - vL.x * uTurn.y); vW = vec3(w.x, swellAt(w), w.y); vec4 q = viewMatrix * vec4(vW, 1.0); vW.y += 0.05 + 0.0006 * -q.z; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: `${HEAD}
${FOG}
uniform sampler2D noiseTex; uniform vec4 uBase; uniform float uGo, uAfter, uNight; varying vec3 vW; varying vec2 vL; ${SHAPE}
void main(){
  /* the place on it that is under this one, found by two guesses: it leans, and what is high on it leans further */
  vec2 p = vL; float c = cos(uBase.w), s = sin(uBase.w); float h = shapeAt(p).r; for (int i = 0; i < 2; i++) { p.y = (vL.y - h * s) / c; h = shapeAt(p).r; } if (abs(p.x) > 108.0 || p.y < -236.0 || p.y > 300.0) h = -40.0;
  float D = vW.y - (uBase.y + h * c - p.y * s);
  float a1 = texture2D(noiseTex, vW.xz * 0.045 + uTime * 0.008).r, a2 = texture2D(noiseTex, vW.xz * 0.19 - uTime * 0.013).g, a3 = texture2D(noiseTex, vW.xz * 0.52 + 0.7).r, a4 = texture2D(noiseTex, vec2(p.x * 0.09, p.y * 0.011)).g;
  vec3 lit = uSkyColor * 1.1 + uSunColor * max(uSunDir.y, 0.0) * 0.28; vec3 V = normalize(cameraPosition - vW); float fres = 0.02 + 0.98 * pow(max(1.0 - max(V.y, 0.0), 0.0), 5.0);
  /* what is seen of it through the water: weed and the pale crusts between, and then a length of dark */
  float thin = exp(-max(D, 0.0) * 0.34); vec3 under = mix(vec3(0.05, 0.085, 0.045), vec3(0.115, 0.165, 0.115), smoothstep(0.42, 0.66, a4 * 0.6 + a2 * 0.45)); under = mix(vec3(0.012, 0.045, 0.055), under, thin) * lit;
  float al = max(thin * 0.92, 0.42 * exp(-max(D, 0.0) * 0.075) * smoothstep(-2.0, 1.0, D)) * (1.0 - fres * 0.75) * smoothstep(-0.4, 0.05, D) * smoothstep(-26.0, -15.0, h);
  /* where they meet: a thin broken line that comes and goes with the swell, thicker to the wind; and as it goes down, the sea running up it, white */
  float run = 0.5 + 0.5 * sin(uTime * 0.8 + a1 * 6.0 + vL.y * 0.05), reach = 0.16 + 0.34 * run + uGo * 5.5; float edge = smoothstep(reach, reach * 0.15, D) * smoothstep(-0.5, 0.0, D);
  vec2 q = vW.xz + 0.9 * vec2(a1, a3) + uTime * vec2(0.12, -0.09) * (1.0 + 5.0 * uGo); float l1 = abs(texture2D(noiseTex, q * 0.085).r - 0.5) * 2.0, l2 = abs(texture2D(noiseTex, q * 0.21 + 0.37).g - 0.5) * 2.0, l3 = abs(texture2D(noiseTex, q * 0.52 + 0.71).r - 0.5) * 2.0;
  float dv_ = length(cameraPosition - vW); l3 = mix(l3, 0.8, smoothstep(30.0, 90.0, dv_)); l2 = mix(l2, 0.7, smoothstep(60.0, 170.0, dv_)); l1 = abs(texture2D(noiseTex, q * 0.037).r + texture2D(noiseTex, q.yx * 0.0531 + 0.2).g - 1.0) * 1.7; float wide = 0.1 + 0.34 * edge + 0.22 * uGo * edge; float lace = max(max(1.0 - smoothstep(wide * 0.4, wide, l1), 1.0 - smoothstep(wide * 0.35, wide * 0.9, l2)), 0.7 * (1.0 - smoothstep(wide * 0.3, wide * 0.8, l3)));
  float big = texture2D(noiseTex, vW.xz * 0.023 + uTime * 0.01).r;
  float foam = edge * mix(lace, 1.0, 0.25 * smoothstep(0.3, 0.0, D) + 0.3 * uGo * smoothstep(1.1, 0.0, D)) * mix(1.0, smoothstep(0.28, 0.6, big + a2 * 0.25 + 0.35 * smoothstep(1.4, 0.0, D)), uGo);
  /* and what is left: a long slick of it with the foam drawn out in it, that opens and goes */
  if (uAfter > 0.0) { vec2 o = vec2(vL.x / 74.0, (vL.y + 20.0) / 205.0); float slick = smoothstep(1.12, 0.6, length(o) + (a1 - 0.5) * 0.4); foam = max(foam, slick * uAfter * lace * (0.4 + 0.6 * uAfter) * smoothstep(0.36, 0.6, texture2D(noiseTex, vW.xz * 0.0071 + 0.3).g + big * 0.2)); al = max(al, slick * uAfter * 0.3 * (1.0 - fres)); under = mix(under, vec3(0.035, 0.12, 0.115) * lit, (1.0 - thin) * uAfter); }
  /* the sea breaking on the brim: it heaps, goes white along a length of it and drains, never all at once. And the one place where it does not: laid flat, as a mirror is, with less of the wind on it */
  vec2 sc = shapeAll(p).ba; if (sc.x > 0.01) { float br = pow(0.5 + 0.5 * sin(uTime * 0.62 + p.y * 0.043 + a1 * 6.5 + big * 5.0), 2.0), far = smoothstep(60.0, 220.0, dv_), w2 = (0.3 + 0.7 * br) * smoothstep(0.34, 0.62, big * 0.45 + a2 * 0.5 + 0.24 * br); foam = max(foam, sc.x * smoothstep(-0.7, -0.1, D) * smoothstep(3.6, 1.1, D) * mix(max(lace * (0.45 + 0.4 * br), w2), 0.22 + 0.78 * w2, far)); }
  if (sc.y > 0.01) { float still = sc.y * smoothstep(-0.2, 0.3, D) * (1.0 - clamp(foam, 0.0, 1.0)); under = mix(under, mix(vec3(0.02, 0.075, 0.08) * lit, uSkyColor * 1.12, clamp(fres * 1.2, 0.0, 1.0)), still * (1.0 - thin * 0.6)); al = max(al, still * mix(0.34, 0.6, fres)); }
  float A = clamp(max(al, foam * 0.92), 0.0, 1.0); if (A < 0.01) discard; vec3 col = mix(under, vec3(0.82, 0.88, 0.9) * lit, clamp(foam, 0.0, 1.0)); gl_FragColor = vec4(applyFog(col, vW), A);
}` });
  const o = new THREE.Mesh(g, m); o.name = 'sea:isle:shoals'; o.renderOrder = 6; o.frustumCulled = false; return o;
}

/* ---------------- the turf ---------------- */
/* blades in a square that goes with the eye, most of it before the eye; long, soft and laid over, all one way */
function turf(count, S, tall, wide, inner, seed, k = 3) {
  const g = new THREE.InstancedBufferGeometry(), p = [], I = []; for (let i = 0; i < k; i++) { const y = i / k, w = 0.5 * (1 - y * 0.65); p.push(-w, y, 0, w, y, 0); } p.push(0, 1, 0); for (let i = 0; i < k - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } I.push(k * 2 - 2, k * 2 - 1, k * 2);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(I); const R = rng('sea:isle:turf' + seed), C = new Float32Array(count * 4); for (let i = 0; i < C.length; i += 4) { C[i] = R() * S; C[i + 1] = R() * S; C[i + 2] = R(); C[i + 3] = R(); } g.setAttribute('aCell', new THREE.InstancedBufferAttribute(C, 4)); g.instanceCount = count;
  const u = { uEye: { value: new THREE.Vector2() }, uMid: { value: new THREE.Vector2() }, uHero: { value: new V3() } };
  const m = lambert({ side: THREE.DoubleSide }, { key: 'sea:isle:turf' + seed, uniforms: { ...ISLE_U, ...u }, vpars: `attribute vec4 aCell; uniform sampler2D noiseTex; uniform vec2 uEye; uniform vec2 uMid; uniform vec3 uHero; uniform float uLean; varying vec3 vGC; varying float vGT; ${SHAPE} ${WILD()}`,
    vnormal: /* glsl */`
      vec2 at_ = uMid + mod(aCell.xy - uMid, ${S.toFixed(1)}) - ${(S / 2).toFixed(1)}; vec2 sh_ = shapeAt(at_); float hx_ = shapeAt(at_ + vec2(0.9, 0.0)).r - shapeAt(at_ - vec2(0.9, 0.0)).r, hz_ = shapeAt(at_ + vec2(0.0, 0.9)).r - shapeAt(at_ - vec2(0.0, 0.9)).r; vec3 gn_ = normalize(vec3(-hx_ / 1.8, 1.0, -hz_ / 1.8));
      float d_ = distance(at_, uEye), g1 = texture2D(noiseTex, at_ * 0.0131).r, g2 = texture2D(noiseTex, at_ * 0.067 + 0.3).g, w2 = (g1 - 0.5) * 5.0 + (g2 - 0.5) * 0.3, cb = texture2D(noiseTex, vec2((at_.x + w2) * 0.17, at_.y * 0.0125)).g;
      float ok = smoothstep(${(S * 0.72).toFixed(1)}, ${(S * 0.5).toFixed(1)}, d_) * smoothstep(${(inner * 0.7).toFixed(1)}, ${(inner + 0.01).toFixed(2)}, d_) * smoothstep(0.38, 0.7, sh_.g + (g2 - 0.5) * 0.7 + (aCell.w - 0.5) * 0.3); float wl_ = wildAt(at_); ok *= smoothstep(0.75, 0.15, wl_ * smoothstep(1.2, 2.2, sh_.r)); float hg = ${tall.toFixed(2)} * (0.45 + 0.9 * aCell.z) * (0.6 + 0.8 * cb) * (0.75 + 0.6 * burnAt(at_ * 1.7)) * ok, t_ = position.y;
      float gust = texture2D(noiseTex, at_ * 0.011 - uTime * 0.03 * uWind.xy).r, an = aCell.w * 6.283; vec2 fc = vec2(cos(an), sin(an) * 0.4);
      /* toward the high end, always; more of it as the water comes */
      vec2 ln = vec2((aCell.z - 0.5) * 0.55 + w2 * 0.1, -1.05 - 0.55 * aCell.w - 0.9 * uLean) + uWind.xy * (gust - 0.4) * 0.9 * uWind.z; vec2 toP = at_ - uHero.xz; float pd = length(toP); ln += toP / max(pd, 0.05) * smoothstep(0.95, 0.2, pd) * step(abs(sh_.r - uHero.y), 1.5) * 1.6;
      float ll = length(ln), lay = 1.0 / sqrt(1.0 + ll * ll); vec3 gp = vec3(at_.x, sh_.r - 0.02, at_.y); float b_ = t_ * (0.45 + 0.55 * t_); gp.xz += fc * position.x * ${wide.toFixed(3)} * (0.7 + 0.6 * aCell.w) + ln * lay * b_ * hg; gp.y += (t_ * lay * 1.15 - (hx_ * ln.x + hz_ * ln.y) / 1.8 * -lay * b_) * hg;
      objectNormal = normalize(gn_ + vec3(ln.x, 0.0, ln.y) * 0.25 * t_); vGT = t_; vec3 c1 = mix(vec3(0.045, 0.074, 0.03), vec3(0.088, 0.116, 0.044), smoothstep(0.32, 0.7, g1 * 0.6 + cb * 0.5)); c1 = mix(c1, vec3(0.135, 0.128, 0.062), smoothstep(0.52, 0.8, cb * 0.6 + g2 * 0.5) * 0.55); c1 = mix(c1, mix(vec3(0.15, 0.122, 0.058), vec3(0.2, 0.17, 0.09), g2) * (0.8 + 0.4 * cb), burnAt(at_) * 0.72); vGC = mix(c1 * 0.8, c1 * vec3(1.35, 1.28, 1.15) + vec3(0.016, 0.018, 0.008), t_) * (0.8 + 0.4 * aCell.z); vGC = mix(vGC, vec3(0.62, 0.6, 0.55), bloomAt(at_) * step(0.93, fract(aCell.z * 17.0)) * smoothstep(0.7, 0.95, t_));`,
    vmain: 'transformed = gp;', fpars: 'varying vec3 vGC; varying float vGT;', fcolor: 'diffuseColor.rgb = vGC;', fnormal: 'normal = normalize(vNormal);', flight: '{ vec3 Vd = normalize(vWPos - cameraPosition); outgoingLight += vGC * uSunColor * pow(max(dot(Vd, uSunDir), 0.0), 3.0) * 0.22 * vGT; }' });
  const o = new THREE.Mesh(g, m); o.name = 'sea:isle:turf'; o.frustumCulled = false; o.receiveShadow = true; o.userData = { S, u }; return o;
}

/* ---------------- its pool ---------------- */
const POOL_U = { uDeep: { value: POOL.deep }, uSuck: { value: 0 } };
function pool() {
  const g = new THREE.CircleGeometry(POOL.r * 1.5, 40); g.rotateX(-Math.PI / 2); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, ...POOL_U, uShape: ISLE_U.uShape },
    vertexShader: 'varying vec3 vW, vL; void main(){ vL = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${HEAD}
${FOG}
uniform sampler2D noiseTex; uniform float uDeep, uSuck; varying vec3 vW, vL; ${SHAPE}
void main(){ vec2 p = vL.xz + vec2(${POOL.x.toFixed(1)}, ${POOL.z.toFixed(1)}); float D = ${(POOL.y - POOL.deep).toFixed(2)} + uDeep - shapeAt(p).r; if (D < 0.0) discard; vec3 V = normalize(cameraPosition - vW); float sw = 1.0 + 7.0 * uSuck; vec2 a = texture2D(noiseTex, p * 0.16 + uTime * vec2(0.011, 0.017) * sw).rg - 0.5, b = texture2D(noiseTex, p * 0.5 - uTime * vec2(0.02, 0.013) * sw).rg - 0.5; vec3 N = normalize(vec3(a.x + b.x * 0.5, 7.0 / sw + 1.0, a.y + b.y * 0.5));
  float f = 0.025 + 0.975 * pow(max(1.0 - max(dot(N, V), 0.0), 0.0), 5.0); vec3 R = reflect(-V, N); vec3 sky = uSkyColor * mix(1.15, 0.7, clamp(R.y, 0.0, 1.0)); vec3 lit = uSkyColor * 0.9 + uSunColor * max(uSunDir.y, 0.0) * 0.2; vec3 deep = mix(vec3(0.09, 0.13, 0.09), vec3(0.008, 0.017, 0.016), 1.0 - exp(-D * 4.2)) * lit;
  vec3 col = mix(deep, sky, f) + uSunColor * pow(max(dot(R, uSunDir), 0.0), 220.0) * 1.3; gl_FragColor = vec4(applyFog(col, vW), clamp(0.25 + D * 2.4 + f, 0.0, 0.97) * smoothstep(0.0, 0.05, D)); }` });
  const o = new THREE.Mesh(g, m); o.position.set(POOL.x, POOL.y, POOL.z); o.renderOrder = 4; o.name = 'sea:isle:pool'; return o;
}

export const Look = {
  group: null, front: 0, spray: 0,
  build(root, trees) {
    for (let j = 0, k = 0; j < G0.nz; j++) for (let i = 0; i < G0.nx; i++, k++) TURF[k] = H[k] > 1 ? turfAt(G0.x + i * G0.cell, G0.z + j * G0.cell, H[k]) : 0;
    const D = new Uint16Array(N * 4), h = THREE.DataUtils.toHalfFloat; for (let k = 0; k < N; k++) { D[k * 4] = h(H[k]); D[k * 4 + 1] = h(TURF[k]); D[k * 4 + 2] = h(SURF[k]); D[k * 4 + 3] = h(calmAt(G0.x + (k % G0.nx) * G0.cell, G0.z + Math.floor(k / G0.nx) * G0.cell)); } const T = new THREE.DataTexture(D, G0.nx, G0.nz, THREE.RGBAFormat, THREE.HalfFloatType); T.minFilter = T.magFilter = THREE.LinearFilter; T.needsUpdate = true; ISLE_U.uShape.value = T;
    KEEP = [...PLANTS, ...trees].map((p) => `k = q - vec2(${p.x.toFixed(1)}, ${p.z.toFixed(1)}); w *= smoothstep(${p.great ? 12 : 4}.0, ${p.great ? 17 : 8}.0, length(k));`).join(' ');
    const g = this.group = new THREE.Group(); g.name = 'sea:isle'; g.matrixAutoUpdate = false; root.add(g); g.add(this.land = ground(), this.pool = pool()); this.near = new THREE.Group(); this.near.name = 'sea:isle:near'; g.add(this.near);
    this.near.add(this.blades = turf(14500, 34, 0.46, 0.08, 0, 1), this.tufts = turf(9000, 110, 0.6, 0.26, 15, 2, 2)); root.add(this.shoals = shoals()); this.grown = Grown; Grown.build(g, this.near, root, trees);
  },
  turf: (x, z) => on(TURF, x, z, 0),
  show(v) { if (this.group) { this.group.visible = v && !this.under; this.shoals.visible = v; if (!v) Grown.show(false); } },
  pull(p, isle) { Grown.pull(p, isle); }, strew(l) { Grown.strew(l); },
  draw(dt, I) {
    const g = this.group, e = G.camera.position, st = I.state, t = I.t, go = st === 'going'; if (!g) return; this.under = st === 'gone'; g.visible = !this.under; g.matrix.copy(I.deck.m); g.matrixWorldNeedsUpdate = true; const l = I.deck.local(e, _v).clone(), out = Math.hypot(Math.max(0, Math.abs(l.x) - 70), Math.max(0, Math.abs(l.z) - 215)); this.near.visible = g.visible && out < 160;
    ISLE_U.uLean.value = st === 'warn' ? smooth(4, 9, t) * 0.55 : go ? 0.55 + 0.45 * smooth(0, 8, t) : 0; ISLE_U.uShut.value = st === 'up' ? 0 : st === 'warn' ? smooth(1, 6, t) : 1; ISLE_U.uRun.value = go ? smooth(1, 5, t) : 0; ISLE_U.uOpen.value = st === 'up' ? (I.phase > 0.48 && I.phase < 0.8 ? smooth(0.48, 0.54, I.phase) * smooth(0.8, 0.7, I.phase) : 0) : 0;
    { const b = SHOAL.uBase.value, p = I.deck.pos; b.set(p.x, p.y, p.z, I.pitch); SHOAL.uTurn.value.set(Math.cos(I.yaw), Math.sin(I.yaw)); SHOAL.uGo.value = go ? smooth(1, 7, t) * smooth(40, 30, t) : 0; SHOAL.uAfter.value = go ? smooth(23, 32, t) : st === 'gone' && t < 90 ? smooth(80, 8, t) : 0; }
    { const d = POOL.deep - I.pool, m = this.pool; m.visible = d > 0.02 && out < 700; m.position.y = POOL.y - I.pool; POOL_U.uDeep.value = Math.max(0, d); POOL_U.uSuck.value = st === 'warn' ? smooth(2, 5, t) : 0; }
    if (this.near.visible) { const q = G.camera.getWorldDirection(new V3()).transformDirection(I.deck.inv), h = Math.hypot(q.x, q.z) || 1, hero = I.deck.local(G.player.pos).clone(); for (const b of [this.blades, this.tufts]) { const { S, u } = b.userData; u.uEye.value.set(l.x, l.z); u.uMid.value.set(l.x + q.x / h * S * 0.4, l.z + q.z / h * S * 0.4); u.uHero.value.copy(hero); } }
    Grown.draw(dt, I, l, out);
  },
};
