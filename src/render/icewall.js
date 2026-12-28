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
export const ICE_U = { uEyeL: { value: new THREE.Vector3() }, uWa: { value: new THREE.Vector4(1, 0, 0, 0) }, uWb: { value: new THREE.Vector4() }, uThru: { value: new THREE.Color() }, uOver: { value: new THREE.Color() }, uNite: U.uNight, uStirs: { value: 0 } };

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
export function iceMaterials() {
  const shell = lambert({ color: 0xffffff }, { key: 'ice:shell', uniforms: ICE_U, vpars: VERT, vmain: VMAIN, fpars: PARS,
    fnormal: '{ vec3 f_ = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); if (dot(f_, normal) < 0.0) f_ = -f_; normal = normalize(mix(normal, f_, 0.4)); }',
    fcolor: EDGE + 'if (e_ > 0.0) discard;' + THRU + /* glsl */`{ float up_ = nl_.y, n_ = texture2D(noiseTex, vL.xz * 0.03).r, s_ = texture2D(noiseTex, vec2(vL.y * 0.09 + vL.x * 0.004, vL.z * 0.004 + 0.3)).g, snow_ = smoothstep(0.42, 0.78, up_ + (n_ - 0.5) * 0.5) * smoothstep(3.0, 7.0, vL.y), shut_ = smoothstep(0.44, 0.66, vTb.w);
      vec3 c_ = mix(vec3(0.20, 0.38, 0.49), vec3(0.50, 0.62, 0.68), smoothstep(0.35, 0.75, s_)); c_ = mix(c_, vec3(0.07, 0.25, 0.40), min(1.0, shut_ * 0.9 + smoothstep(0.0, -0.7, up_) * 0.6)); c_ = mix(c_, c_ * vec3(0.55, 0.85, 1.0), v1_ * 0.4 * (1.0 - snow_));
      c_ = mix(c_, vec3(0.10, 0.36, 0.42), smoothstep(4.2, 1.0, vL.y + n_ * 2.0) * (1.0 - smoothstep(0.7, 0.95, up_)) * 0.8); c_ *= 0.86 + 0.28 * texture2D(noiseTex, (vL.xz + vL.y * vec2(0.6, 0.8)) * 0.17).r; diffuseColor.rgb = mix(c_, vec3(0.74, 0.78, 0.83), snow_); }`,
    flight: '{ float k_ = (1.0 - smoothstep(0.42, 0.78, nl_.y)) * (0.5 + 0.5 * smoothstep(0.3, 0.7, vTb.w)); outgoingLight += (uThru * sun_ * 0.12 + uOver * sky_ * 0.06) * k_; }' });
  const inside = lambert({ color: 0xffffff }, { key: 'ice:inside', uniforms: ICE_U, vpars: VERT, vmain: VMAIN, fpars: PARS,
    fcolor: EDGE + 'if (e_ <= 0.0) discard;' + THRU + 'float floor_ = smoothstep(0.7, 0.95, nl_.y); diffuseColor.rgb = mix(vec3(0.05, 0.09, 0.11), vec3(0.10, 0.14, 0.16), floor_);',
    flight: /* glsl */`{
      float shade_ = 1.0, near_ = 0.0;
      float far_ = smoothstep(-27.0, -33.0, vL.z) * smoothstep(-0.1, 0.55, nl_.z);
      if (far_ > 0.0 && eye_.z < -0.05) {   /* the far wall, looked into */
        vec3 r_ = normalize(eye_ + vec3(eye_.xy * -0.35, 0.0)); vec2 a_ = vL.xy + r_.xy * (vL.z + ${(41 + DEEP.far).toFixed(1)}) / max(-r_.z, 0.3), b_ = vL.xy + r_.xy * (vL.z + ${(41 + DEEP.near).toFixed(1)}) / max(-r_.z, 0.3); a_.y -= 0.12 * sin(uTime * 0.11) * uStirs; vec2 w_ = (texture2D(noiseTex, vL.xy * 0.04).rg - 0.5) * 1.8;
        near_ = (1.0 - smoothstep(-0.35, 0.75, reach(b_ + w_ * 0.4))) * smoothstep(17.0, 12.5, b_.y); shade_ = 1.0 - 0.82 * (1.0 - smoothstep(-3.2, 2.6, bulk(a_ + w_))); shade_ = mix(1.0, shade_ * (1.0 - 0.6 * near_), far_);
        float back_ = 1.0 - smoothstep(0.0, 26.0, length((vL.xy - vec2(1.0, 14.0)) * vec2(0.8, 1.0))); back_ *= far_; sun_ += vec3(0.10, 0.30, 0.42) * back_; sky_ += vec3(0.03, 0.16, 0.24) * back_;   /* the ice is clearer there than anywhere */ }
      vec3 in_ = uThru * sun_ * (0.75 + 0.5 * open_) + uOver * sky_; in_ *= shade_; in_ *= (0.7 + 0.5 * cloud_) * (0.55 + 0.45 * smoothstep(0.75, 0.3, vTb.w)) * (0.8 + 0.3 * dot(nl_, vec3(0.45, 0.6, 0.66)));   /* (its folds: the hollows of them darker, the edges lit) */ in_ += in_ * (v1_ * 0.3 + v2_ * 0.2) * (1.0 - floor_ * 0.6);
      float rim_ = pow(max(1.0 - abs(dot(eye_, nl_)), 0.0), 3.0); in_ += (uThru * 0.10 + uOver * 0.22) * vec3(0.55, 0.85, 1.0) * rim_ * shade_;
      /* underfoot, and the pool above all, it gives back the vault: a smear of what is over it */
      if (floor_ > 0.0) { float r0_ = length(vL.xz - vec2(0.0, -14.0)), pool_ = 1.0 - smoothstep(10.0, 13.5, r0_ + (cloud_ - 0.5) * 5.0), f_ = 0.12 + 0.88 * pow(max(1.0 - abs(eye_.y), 0.0), 4.0); vec3 m_ = reflect(eye_, vec3(0.0, 1.0, 0.0)); vec2 h_ = vL.xz + m_.xz / max(m_.y, 0.12) * 14.0; float g_ = texture2D(noiseTex, h_ * 0.017).r, l_ = 1.0 - smoothstep(0.0, 5.0, abs(h_.x - 7.0 - (h_.y + 14.0) * 0.42)); vec2 u1_ = vL.xz + eye_.xz * 0.5, u2_ = vL.xz + eye_.xz * 1.9; float c1_ = abs(texture2D(noiseTex, u1_ * 0.031).r - 0.5), c2_ = abs(texture2D(noiseTex, u2_ * 0.047 + 0.4).g - 0.5), c3_ = abs(texture2D(noiseTex, u1_ * 0.013 + 0.7).b - 0.5), net_ = (1.0 - smoothstep(0.0, 0.012, c1_)) + 0.5 * (1.0 - smoothstep(0.0, 0.03, c2_)) + 1.2 * (1.0 - smoothstep(0.0, 0.006, c3_)); in_ = mix(in_, in_ * vec3(0.16, 0.36, 0.50) + (uThru + uOver) * vec3(0.10, 0.20, 0.24) * net_, pool_ * floor_ * 0.92); in_ *= 1.0 - floor_ * (1.0 - pool_) * 0.4 * smoothstep(0.45, 0.62, texture2D(noiseTex, vL.xz * 0.028 + 0.2).g); in_ = mix(in_, (uThru * vec3(0.05, 0.19, 0.27) * (0.2 + 1.1 * g_) + uOver * vec3(0.09, 0.22, 0.30) * (0.3 + 0.8 * g_) + (uThru + uOver) * vec3(0.7, 0.95, 1.0) * l_ * 0.8), f_ * (0.25 + 0.6 * pool_) * floor_); }
      in_ *= mix(0.92, 0.5, floor_); in_ = mix(in_, vec3(dot(in_, vec3(0.25, 0.55, 0.2))) * vec3(0.9, 1.0, 1.06), 0.2 + 0.14 * uNite + 0.4 * smoothstep(5.0, 0.0, e_)); outgoingLight += in_; }` });
  return { shell, inside };
}
const _d = new THREE.Vector3();
/* once a frame: `turn` is how the ice is set in the world */
export function lightIce(eye) {
  const s = U.uSunDir.value, w = []; let sum = 0; WAYS7.forEach(([x, y, z], i) => { const c = Math.max(0, _d.set(x, y, z).dot(ICE_U.uSunL.value)), k = Math.pow(c, 5) + 1e-4; w.push(k); sum += k; });
  ICE_U.uWa.value.set(w[0] / sum, w[1] / sum, w[2] / sum, w[3] / sum); ICE_U.uWb.value.set(w[4] / sum, w[5] / sum, w[6] / sum, 0); ICE_U.uEyeL.value.copy(eye);
  const n = U.uNight.value, c = U.uSunColor.value, low = smooth(0.5, 0.05, s.y) * (1 - n), k = lerp(0.85, 1.9, low) * lerp(1, 1.5, n); ICE_U.uThru.value.copy(c).multiplyScalar(k); ICE_U.uOver.value.copy(U.uSkyColor.value).multiplyScalar(lerp(0.85, 1.5, n));
}
ICE_U.uSunL = { value: new THREE.Vector3(0, 1, 0) };
