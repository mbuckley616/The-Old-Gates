/* global THREE */
// How a mountain of ice is drawn (Session 3819; world/seaice.js, whose surface carries how much ice is between it and the sky each of seven ways).
//   Outside it is snow where it lies level and ice where it is steep: white where the weather has it, blue where it is shut in, wet and green at the sea. Within, no
// lamp and no fire lights it but what comes through: the sun's light, or the moon's, by the ice that lies that way (`uWa`, `uWb`: how much each way counts, worked
// out from where the sun is), and the sky's from over it. Ice takes the red first, then the green, so thin ice is white, thicker is green, and the deep of it blue, and
// nobody has to paint that.
//   And in the far wall there is something, a long way in. It is not a body: it is a shade in the light, set as deep behind the wall as `DEEP` says, so it
// slides behind the ice as one walks by, and shows when there is light behind it.
import { lambert, U } from './shared.js';
import { WAYS7 } from '../world/seaice.js';
import { lerp, smooth } from '../core/util.js';

/* what a metre of ice takes of red, green and blue; how far in the shape stands, and its nearest part */
export const TAKES = [0.125, 0.05, 0.027], DEEP = { far: 9.5, near: 4.2 };
/* where the pillars stand that can be broken, and how far up and down each is gone when it is (world/icebreak.js; Session 3840) */
export const FALLS = { at: [[-31, -25], [16, -31]], low: 6.2, high: 17 }, NH = 8, NS = 8;
const V4s = (n) => ({ value: Array.from({ length: n }, () => new THREE.Vector4()) }), V3s = (n) => ({ value: Array.from({ length: n }, () => new THREE.Vector3(0, 0, 1)) });
export const ICE_U = { uFight: { value: 0 }, uSA: V4s(NS), uSB: V4s(NS), uSharp: { value: 0 }, uMid: { value: new THREE.Vector4() }, uHole: V4s(NH), uLite: { value: new Array(NH).fill(0) }, uOpen: { value: new Array(NH + 2).fill(0) }, uCrk: V4s(3), uCrn: V3s(3), uMark: V4s(4), uFall: { value: new THREE.Vector2() }, uPool: { value: 0 }, uDim: { value: 0 },  uEyeL: { value: new THREE.Vector3() }, uWa: { value: new THREE.Vector4(1, 0, 0, 0) }, uWb: { value: new THREE.Vector4() }, uThru: { value: new THREE.Color() }, uOver: { value: new THREE.Color() }, uNite: U.uNight, uStirs: { value: 0 } };

const PARS = /* glsl */`varying vec3 vL; varying vec3 vNL; varying vec4 vTa; varying vec4 vTb; varying float vM; uniform vec3 uEyeL; uniform vec4 uWa; uniform vec4 uWb; uniform vec3 uThru; uniform vec3 uOver; uniform float uNite; uniform sampler2D noiseTex; uniform float uStirs;
const vec3 TAKES = vec3(${TAKES.map((v) => v.toFixed(4)).join(', ')});
/* the ice's own body, looked into: cracks and clouded sheets that lie under the surface and slide as the eye goes by */
float veins(vec3 p, vec3 d, float k){ vec3 q = p + d * k; vec2 a = q.xy * 0.045 + q.z * vec2(0.021, -0.034), b = q.zy * 0.05 + q.x * vec2(-0.027, 0.017); float n = abs(texture2D(noiseTex, a * 0.45).r - 0.5), m = abs(texture2D(noiseTex, b * 0.4 + 0.31).g - 0.5), o = smoothstep(0.5, 0.72, texture2D(noiseTex, a * 0.3 + 0.6).g); return max(1.0 - smoothstep(0.0, 0.02, n), 1.0 - smoothstep(0.0, 0.016, m)) * o; }
float limb(vec2 p, vec2 a, vec2 b, float r, float s){ vec2 e = b - a, q = p - a; float t = clamp(dot(q, e) / dot(e, e), 0.0, 1.0); return length(q - e * t) - mix(r, s, t); }
float melt(float a, float b, float k){ float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
/* what is shut in the wall: bowed, longer than the hall is high; and three long things that come nearer than the rest of it */
float bulk(vec2 p){ float d = length((p - vec2(3.0, 14.0)) * vec2(0.62, 1.0)) - 8.4; d = melt(d, length((p - vec2(-9.5, 19.0)) * vec2(0.8, 1.0)) - 6.2, 7.0); d = melt(d, limb(p, vec2(-13.0, 20.0), vec2(-20.0, 11.5), 3.7, 2.1), 5.0); d = melt(d, limb(p, vec2(12.0, 15.0), vec2(23.0, 6.0), 4.8, 2.2), 6.0); d = melt(d, limb(p, vec2(22.5, 6.5), vec2(12.0, 1.0), 2.3, 0.7), 4.0); return d; }
float reach(vec2 p){ float d = limb(p, vec2(-8.5, 16.0), vec2(-7.4, 6.6), 0.9, 0.22); d = min(d, limb(p, vec2(-6.0, 17.0), vec2(-3.4, 5.4), 1.0, 0.22)); return min(d, limb(p, vec2(-3.6, 17.0), vec2(1.1, 7.2), 0.9, 0.2)); }
`;
/* ---------------- the hall as it is fought in (Session 3840; actors/icebound.js, world/icebreak.js): `uFight` is 0 where nobody fights, and nothing here is then asked ----------------
   The thing is a few long shapes in the ice (`uSA` to `uSB`, a radius at each end) wherever they are: behind a wall or under the floor. A line of sight is followed into the ice, and how near it goes by them is how dark it is */
export const jag = (a, s) => 0.86 + 0.1 * Math.sin(a * 3 + s) + 0.09 * Math.sin(a * 7 + s * 2.3) + 0.06 * Math.sin(a * 13 + s * 4.1);
const HOLES = /* glsl */`uniform float uFight; uniform vec4 uHole[${NH}]; uniform float uLite[${NH}]; uniform vec2 uFall; uniform float uDim;
float jag(float a, float s){ return 0.86 + 0.1 * sin(a * 3.0 + s) + 0.09 * sin(a * 7.0 + s * 2.3) + 0.06 * sin(a * 13.0 + s * 4.1); }
vec2 inward(vec3 h){ return normalize(vec2(0.0, -14.0) - h.xz); }
/* how far out of a hole's edge a place is, in metres; under 0 in it */
float edgeOf(vec3 p, vec4 h, float s){ vec2 n = inward(h.xyz); vec3 e = p - h.xyz; float al = dot(e.xz, n); if (abs(al) > 3.0 + h.w) return 99.0; vec2 q = vec2(dot(e.xz, vec2(-n.y, n.x)), e.y); return length(q) - h.w * jag(atan(q.y, q.x), s); }
/* the day that comes in by them, on whatever is there */
vec3 letIn(vec3 p, vec3 n, float flat_){ vec3 o = vec3(0.0); for (int i = 0; i < ${NH}; i++) { if (uLite[i] < 0.01) continue; vec4 h = uHole[i]; vec2 w = inward(h.xyz); vec3 e = h.xyz + vec3(w.x, 0.0, w.y) * 1.5 - p; float d2 = dot(e, e), f = max(dot(n, normalize(e)) * 0.75 + 0.25, 0.0); o += uLite[i] * f * h.w * h.w * 0.62 / (16.0 + d2);
  vec2 g = p.xz - h.xz; float al = dot(g, w), la = abs(dot(g, vec2(-w.y, w.x))); o += uLite[i] * flat_ * 0.4 * (1.0 - smoothstep(h.w * 0.45, h.w * (0.8 + al * 0.05), la)) * smoothstep(-1.0, 2.0, al) * (1.0 - smoothstep(h.w * 1.6, h.w * 5.0, al)); } return o; }
`;
const FIGHT = HOLES + /* glsl */`uniform vec4 uSA[${NS}]; uniform vec4 uSB[${NS}]; uniform float uSharp; uniform vec4 uMid; uniform vec4 uCrk[3]; uniform vec3 uCrn[3]; uniform vec4 uMark[4]; uniform float uPool;
float gone(vec3 p, vec3 n){ if (uFight < 0.01) return 0.0;
  for (int i = 0; i < ${NH}; i++) if (uHole[i].w > 0.0 && edgeOf(p, uHole[i], float(i)) < 0.0) return 1.0;
  float w = (texture2D(noiseTex, p.xz * 0.11).r - 0.5) * 3.0; if (p.y > ${FALLS.low.toFixed(1)} + w && p.y < ${FALLS.high.toFixed(1)} + w) { ${FALLS.at.map(([x, z], i) => `{ vec2 q = p.xz - vec2(${x.toFixed(1)}, ${z.toFixed(1)}); if (uFall.${'xy'[i]} > 0.5 && dot(q, q) < 58.0 && dot(normalize(q), n.xz) > -0.15) return 1.0; }`).join(' ')} } return 0.0; }
float past(vec3 o, vec3 d, vec4 a, vec4 b){ vec3 u = b.xyz - a.xyz, w = o - a.xyz; float B = dot(d, u), C = max(dot(u, u), 1e-3), D = dot(d, w), E = dot(u, w), t = clamp((E - B * D) / max(C - B * B, 1e-3), 0.0, 1.0), s = max(B * t - D, 0.0); t = clamp(dot(o + d * s - a.xyz, u) / C, 0.0, 1.0); return length(o + d * s - a.xyz - u * t) - mix(a.w, b.w, t); }
/* ice struck: lines that run out from a place, and rings that join them, white; R is how far they have got */
float shatter(vec2 q, float R, float s){ float l = length(q); if (l > R) return 0.0; float a = atan(q.y, q.x), n = texture2D(noiseTex, q * 0.045 + s).r - 0.5, m = texture2D(noiseTex, q * 0.13 + s * 1.7).g, k = 1.0 - l / R, w = 0.03 + 0.10 * k;
  float f = abs(fract(a * 1.11408 + n * 2.6 + s) - 0.5) * 0.8976 * l, g = abs(fract(a * 2.7056 + n * 5.0) - 0.5) * 0.3696 * l, h = abs(fract(l * 0.5 + n * 2.4 + m * 0.5) - 0.5) * 2.0;
  float o = 1.0 - smoothstep(w * 0.4, w, f); o = max(o, (1.0 - smoothstep(w * 0.25, w * 0.6, g)) * step(0.5, m) * smoothstep(0.5, 1.6, l)); o = max(o, (1.0 - smoothstep(w * 0.3, w * 0.8, h)) * step(0.52, m) * 0.8); return o * smoothstep(0.0, 0.12, k) + 0.5 * exp(-l * l * 0.7) * smoothstep(0.0, 0.6, k); }
`;
const VERT = 'attribute vec4 aTa; attribute vec4 aTb; attribute float aM; varying float vM; varying vec3 vL; varying vec3 vNL; varying vec4 vTa; varying vec4 vTb;';
const VMAIN = 'vL = position; vNL = normal; vTa = aTa; vTb = aTb; vM = aM;';
/* the light that has come through to here */
const THRU = /* glsl */`
  vec3 eye_ = normalize(vL - uEyeL), nl_ = normalize(vNL); float tSun_ = dot(vTa, uWa) + dot(vTb.xyz, uWb.xyz), round_ = (vTa.y + vTa.z + vTa.w + vTb.x + vTb.y + vTb.z) / 6.0, open_ = 1.0 - vTb.w;
  float v1_ = veins(vL, eye_, 1.4), v2_ = veins(vL * 0.6 + 7.0, eye_, 4.5), cloud_ = texture2D(noiseTex, (vL.xy + eye_.xy * 3.0) * 0.021 + vL.z * 0.013).r;
  tSun_ *= 0.72 + 0.56 * cloud_; vec3 sun_ = exp(-tSun_ * TAKES), sky_ = 0.6 * exp(-vTa.x * TAKES) + 0.4 * exp(-min(round_, 60.0) * TAKES * 1.15);
`;
/* where the weather's ice ends and the inside's begins: a line drawn by the depth in the mountain (`aM`), and not by the corners of a mesh */
const EDGE = 'float e_ = vM - 1.7 - 1.3 * (texture2D(noiseTex, vec2(vL.y * 0.06, (vL.x + vL.z) * 0.05)).r - 0.5);';
/* Both skins are closed and rounded, so each names its side (Session 3846). Drawn from both, a square of one went missing where the lens came within 0.7 m of a
   corner's plane: `BOTH` (render/shared.js) lets a flat thing's back through there, and took a corner that leaned from the eye for one */
export function iceMaterials() {
  const shell = lambert({ color: 0xffffff, side: THREE.FrontSide }, { key: 'ice:shell', uniforms: ICE_U, vpars: VERT, vmain: VMAIN, fpars: PARS,
    fnormal: '{ vec3 f_ = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); if (dot(f_, normal) < 0.0) f_ = -f_; normal = normalize(mix(normal, f_, 0.4)); }',
    fcolor: EDGE + 'if (e_ > 0.0) discard;' + THRU + /* glsl */`{ float up_ = nl_.y, n_ = texture2D(noiseTex, vL.xz * 0.03).r, s_ = texture2D(noiseTex, vec2(vL.y * 0.09 + vL.x * 0.004, vL.z * 0.004 + 0.3)).g, snow_ = smoothstep(0.42, 0.78, up_ + (n_ - 0.5) * 0.5) * smoothstep(3.0, 7.0, vL.y), shut_ = smoothstep(0.44, 0.66, vTb.w);
      vec3 c_ = mix(vec3(0.20, 0.38, 0.49), vec3(0.50, 0.62, 0.68), smoothstep(0.35, 0.75, s_)); c_ = mix(c_, vec3(0.07, 0.25, 0.40), min(1.0, shut_ * 0.9 + smoothstep(0.0, -0.7, up_) * 0.6)); c_ = mix(c_, c_ * vec3(0.55, 0.85, 1.0), v1_ * 0.4 * (1.0 - snow_));
      c_ = mix(c_, vec3(0.10, 0.36, 0.42), smoothstep(4.2, 1.0, vL.y + n_ * 2.0) * (1.0 - smoothstep(0.7, 0.95, up_)) * 0.8); c_ *= 0.86 + 0.28 * texture2D(noiseTex, (vL.xz + vL.y * vec2(0.6, 0.8)) * 0.17).r; diffuseColor.rgb = mix(c_, vec3(0.74, 0.78, 0.83), snow_); }`,
    flight: '{ float k_ = (1.0 - smoothstep(0.42, 0.78, nl_.y)) * (0.5 + 0.5 * smoothstep(0.3, 0.7, vTb.w)); outgoingLight += (uThru * sun_ * 0.12 + uOver * sky_ * 0.06) * k_; }' });
  const inside = lambert({ color: 0xffffff, side: THREE.FrontSide }, { key: 'ice:inside', uniforms: ICE_U, vpars: VERT, vmain: VMAIN, fpars: PARS + FIGHT,
    fcolor: EDGE + 'if (e_ <= 0.0 || gone(vL, normalize(vNL)) > 0.5) discard;' + THRU + 'float floor_ = smoothstep(0.7, 0.95, nl_.y); diffuseColor.rgb = mix(vec3(0.05, 0.09, 0.11), vec3(0.10, 0.14, 0.16), floor_);',
    flight: /* glsl */`{
      float shade_ = 1.0, near_ = 0.0, base_ = 1.0;
      float far_ = smoothstep(-27.0, -33.0, vL.z) * smoothstep(-0.1, 0.55, nl_.z) * (1.0 - uFight), seen_ = 1.0;
      if (far_ > 0.0 && eye_.z < -0.05) {   /* the far wall, looked into */
        vec3 r_ = normalize(eye_ + vec3(eye_.xy * -0.35, 0.0)); vec2 a_ = vL.xy + r_.xy * (vL.z + ${(41 + DEEP.far).toFixed(1)}) / max(-r_.z, 0.3), b_ = vL.xy + r_.xy * (vL.z + ${(41 + DEEP.near).toFixed(1)}) / max(-r_.z, 0.3); a_.y -= 0.12 * sin(uTime * 0.11) * uStirs; vec2 w_ = (texture2D(noiseTex, vL.xy * 0.04).rg - 0.5) * 1.8;
        near_ = (1.0 - smoothstep(-0.35, 0.75, reach(b_ + w_ * 0.4))) * smoothstep(17.0, 12.5, b_.y); shade_ = 1.0 - 0.82 * (1.0 - smoothstep(-3.2, 2.6, bulk(a_ + w_))); shade_ = mix(1.0, shade_ * (1.0 - 0.6 * near_), far_);
        float back_ = 1.0 - smoothstep(0.0, 26.0, length((vL.xy - vec2(1.0, 14.0)) * vec2(0.8, 1.0))); back_ *= far_; sun_ += vec3(0.10, 0.30, 0.42) * back_; sky_ += vec3(0.03, 0.16, 0.24) * back_;   /* the ice is clearer there than anywhere */ }
      if (uFight > 0.0) {   /* wherever it is now */
        vec3 r_ = normalize(mix(eye_, -nl_, 0.22)), w_ = (texture2D(noiseTex, (vL.xy + vL.z) * 0.04).rgb - 0.5) * mix(1.6, 0.5, uSharp); float d_ = 99.0; for (int i = 0; i < ${NS}; i++) d_ = melt(d_, past(vL + w_, r_, uSA[i], uSB[i]), 1.4);
        float p_ = mix(3.2, 0.5, uSharp); seen_ = 1.0 - mix(0.78, 0.94, uSharp) * (1.0 - smoothstep(-p_ * 0.7, p_, d_)); seen_ = mix(1.0, seen_, uFight * min(uMid.w * 1.6, 1.0));
        vec4 m_ = vec4(uMid.xyz, 0.0); float h_ = past(vL, r_, m_, m_), back_ = (1.0 - smoothstep(4.0, 25.0, h_)) * uMid.w * uFight; sun_ += vec3(0.10, 0.30, 0.42) * back_; sky_ += vec3(0.03, 0.16, 0.24) * back_; }
      vec3 in_ = uThru * sun_ * (0.75 + 0.5 * open_) + uOver * sky_; in_ *= shade_; in_ *= (0.7 + 0.5 * cloud_) * (0.55 + 0.45 * smoothstep(0.75, 0.3, vTb.w)) * (0.8 + 0.3 * dot(nl_, vec3(0.45, 0.6, 0.66)));   /* (its folds: the hollows of them darker, the edges lit) */ in_ += in_ * (v1_ * 0.3 + v2_ * 0.2) * (1.0 - floor_ * 0.6);
      float rim_ = pow(max(1.0 - abs(dot(eye_, nl_)), 0.0), 3.0); in_ += (uThru * 0.10 + uOver * 0.22) * vec3(0.55, 0.85, 1.0) * rim_ * shade_;
      /* underfoot, and the pool above all, it gives back the vault: a smear of what is over it */
      if (floor_ > 0.0) { float r0_ = length(vL.xz - vec2(0.0, -14.0)), pool_ = 1.0 - smoothstep(10.0, 13.5, r0_ + (cloud_ - 0.5) * 5.0), f_ = 0.12 + 0.88 * pow(max(1.0 - abs(eye_.y), 0.0), 4.0); vec3 m_ = reflect(eye_, vec3(0.0, 1.0, 0.0)); vec2 h_ = vL.xz + m_.xz / max(m_.y, 0.12) * 14.0; float g_ = texture2D(noiseTex, h_ * 0.017).r, l_ = 1.0 - smoothstep(0.0, 5.0, abs(h_.x - 7.0 - (h_.y + 14.0) * 0.42)); vec2 u1_ = vL.xz + eye_.xz * 0.5, u2_ = vL.xz + eye_.xz * 1.9; float c1_ = abs(texture2D(noiseTex, u1_ * 0.031).r - 0.5), c2_ = abs(texture2D(noiseTex, u2_ * 0.047 + 0.4).g - 0.5), c3_ = abs(texture2D(noiseTex, u1_ * 0.013 + 0.7).b - 0.5), net_ = (1.0 - smoothstep(0.0, 0.012, c1_)) + 0.5 * (1.0 - smoothstep(0.0, 0.03, c2_)) + 1.2 * (1.0 - smoothstep(0.0, 0.006, c3_)); in_ = mix(in_, in_ * vec3(0.16, 0.36, 0.50) + (uThru + uOver) * vec3(0.10, 0.20, 0.24) * net_, pool_ * floor_ * 0.92); in_ *= 1.0 - floor_ * (1.0 - pool_) * 0.4 * smoothstep(0.45, 0.62, texture2D(noiseTex, vL.xz * 0.028 + 0.2).g); in_ = mix(in_, (uThru * vec3(0.05, 0.19, 0.27) * (0.2 + 1.1 * g_) + uOver * vec3(0.09, 0.22, 0.30) * (0.3 + 0.8 * g_) + (uThru + uOver) * vec3(0.7, 0.95, 1.0) * l_ * 0.8), f_ * (0.25 + 0.6 * pool_) * floor_); }
      in_ *= mix(0.92, 0.5, floor_); in_ = mix(in_, vec3(dot(in_, vec3(0.25, 0.55, 0.2))) * vec3(0.9, 1.0, 1.06), 0.2 + 0.14 * uNite + 0.4 * smoothstep(5.0, 0.0, e_));
      if (uFight > 0.0) { base_ = seen_ * (1.0 - uDim * 0.8); in_ *= seen_ * (1.0 - uDim * 0.86); in_ += uOver * vec3(0.004, 0.022, 0.036) * (1.0 - seen_); vec3 lit_ = uThru * 0.55 + uOver * 0.9 + 0.03; float c_ = 0.0;
        for (int i = 0; i < 3; i++) if (uCrk[i].w > 0.0) { vec3 n = uCrn[i], t = abs(n.y) > 0.5 ? vec3(1.0, 0.0, 0.0) : vec3(-n.z, 0.0, n.x), p = vL - uCrk[i].xyz; if (abs(dot(p, n)) < 5.0) c_ = max(c_, shatter(vec2(dot(p, t), dot(p, cross(n, t))), uCrk[i].w, float(i) * 0.37 + uCrk[i].x * 0.05)); }
        in_ += lit_ * c_ * vec3(0.5, 0.66, 0.72);
        for (int i = 0; i < 4; i++) if (uMark[i].w > 0.0 && floor_ > 0.0) { vec2 q = vL.xz - uMark[i].xz; float l = length(q) / uMark[i].w; if (l < 1.0) { float b = texture2D(noiseTex, q * 0.16 + float(i)).r; in_ = mix(in_, lit_ * vec3(0.6, 0.85, 1.0) * (0.04 + 0.14 * smoothstep(0.35, 0.65, b)), floor_ * (1.0 - smoothstep(0.55, 1.0, l + (b - 0.5) * 0.5))); in_ += lit_ * shatter(q, uMark[i].w * 1.3, float(i)) * 0.35 * floor_; } }
        if (uPool > 0.0 && floor_ > 0.0) { vec2 q = vL.xz - vec2(0.0, -14.0); float l = length(q), b = texture2D(noiseTex, q * 0.05).r, g = 1.0 - smoothstep(uPool - 2.0, uPool, l + (b - 0.5) * 5.0), y = smoothstep(0.50, 0.56, texture2D(noiseTex, q * 0.075 + 0.2).g); in_ = mix(in_, mix(lit_ * vec3(0.04, 0.115, 0.15) * (0.7 + 0.7 * b), vec3(0.0, 0.008, 0.014) + uOver * vec3(0.02, 0.06, 0.08) * pow(max(1.0 - abs(eye_.y), 0.0), 3.0), y), g * floor_); base_ *= 1.0 - g * floor_ * mix(0.8, 0.97, y); in_ += lit_ * 0.12 * g * floor_ * (1.0 - smoothstep(0.0, 0.05, abs(y - 0.5) - 0.42)); }
        float rag_ = 0.0; for (int i = 0; i < ${NH}; i++) if (uHole[i].w > 0.0) { float o = edgeOf(vL, uHole[i], float(i)); rag_ = max(rag_, (1.0 - smoothstep(0.0, 1.3, o)) * (0.4 + 0.6 * cloud_)); } in_ += lit_ * rag_ * 0.13;
        in_ += uThru * vec3(0.34, 0.58, 0.72) * letIn(vL, nl_, floor_) * mix(1.0, 0.55, floor_); }
      outgoingLight = outgoingLight * base_ + in_; }` });
  return { shell, inside };
}
/* the ice where it is broken (world/icebreak.js): what lies behind a hole (`aD`: how far one still is from the day at its end, 0 to 1), what has fallen at its foot, the ends of a pillar. `aH` says which, and it is there once that is broken */
export function brokenMat() {
  return lambert({ color: 0xffffff }, { key: 'ice:broken', uniforms: ICE_U, vpars: `attribute float aH; attribute float aD; uniform float uOpen[${NH + 2}]; varying float vOn; varying float vD; varying float vH; varying vec3 vL; varying vec3 vNL;`, vmain: 'vOn = uOpen[int(aH + 0.5)]; vD = aD; vH = aH; vL = position; vNL = normal; if (vOn < 0.01) transformed = vec3(0.0, -60.0, 0.0);',
    fpars: 'varying float vOn; varying float vD; varying float vH; varying vec3 vL; varying vec3 vNL; uniform vec3 uThru; uniform vec3 uOver; uniform sampler2D noiseTex;\n' + HOLES,
    fcolor: 'if (vOn < 0.01) discard; { float n_ = texture2D(noiseTex, vL.xy * 0.09 + vL.z * 0.07).r; diffuseColor.rgb = mix(vec3(0.05, 0.14, 0.19), vec3(0.32, 0.45, 0.52), smoothstep(0.35, 0.7, n_)); if (vD >= 0.0) diffuseColor.rgb *= 0.3; }',
    flight: `{ vec3 nl_ = normalize(vNL); float n_ = texture2D(noiseTex, vL.zy * 0.06 + vL.x * 0.05).r; vec3 in_ = uOver * vec3(0.16, 0.34, 0.42) * (0.5 + n_) * (0.6 + 0.4 * nl_.y);
      if (vD >= 0.0) { float l_ = 0.0; int h_ = int(vH + 0.5); for (int i = 0; i < ${NH}; i++) if (i == h_) l_ = uLite[i]; vec3 t_ = exp(-vD * vec3(5.2, 2.4, 1.5)); in_ = uOver * vec3(0.03, 0.09, 0.13) * (0.5 + n_) + uThru * t_ * (0.02 + 0.26 * l_ * l_) * (0.3 + 1.1 * n_); in_ *= mix(0.12, 1.0, smoothstep(0.0, 0.25, l_)); }
      else in_ = in_ * (1.0 - uDim * 0.7) + uThru * vec3(0.62, 0.88, 1.0) * letIn(vL, nl_, 0.0) * 0.8; outgoingLight += in_; }` });
}
const _d = new THREE.Vector3();
/* once a frame: `turn` is how the ice is set in the world */
export function lightIce(eye) {
  const s = U.uSunDir.value, w = []; let sum = 0; WAYS7.forEach(([x, y, z], i) => { const c = Math.max(0, _d.set(x, y, z).dot(ICE_U.uSunL.value)), k = Math.pow(c, 5) + 1e-4; w.push(k); sum += k; });
  ICE_U.uWa.value.set(w[0] / sum, w[1] / sum, w[2] / sum, w[3] / sum); ICE_U.uWb.value.set(w[4] / sum, w[5] / sum, w[6] / sum, 0); ICE_U.uEyeL.value.copy(eye);
  const n = U.uNight.value, c = U.uSunColor.value, low = smooth(0.5, 0.05, s.y) * (1 - n), k = lerp(0.85, 1.9, low) * lerp(1, 1.5, n); ICE_U.uThru.value.copy(c).multiplyScalar(k); ICE_U.uOver.value.copy(U.uSkyColor.value).multiplyScalar(lerp(0.85, 1.5, n));
}
ICE_U.uSunL = { value: new THREE.Vector3(0, 1, 0) };
