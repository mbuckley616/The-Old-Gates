/* What the quarry is drawn with (Session 3727): living rock, cut and never laid, so no joints in it. Beds lie level through all of it
   by height, the rain has run down its faces, and a lift near to shows the saw's fine scores. Wood and iron are here too, so that
   the works are one draw */
import { lambert } from '../render/shared.js';
let mat = null;
export function quarryStone() {
  if (mat) return mat;
  mat = lambert({ vertexColors: true }, {
    key: 'coast-quarry', vpars: 'attribute vec2 aSurf; varying float vS; varying vec3 vWN;', vnormal: 'vS = aSurf.x; vWN = normal;',
    fpars: 'varying float vS; varying vec3 vWN; uniform sampler2D noiseTex;',
    fcolor: /* glsl */`{
      vec3 nn = normalize(vWN), wp = vWPos; float id = floor(vS + 0.5), lie = smoothstep(0.7, 0.85, abs(nn.y));
      vec2 tg = length(nn.xz) > 0.02 ? normalize(vec2(-nn.z, nn.x)) : vec2(1.0, 0.0); float u = dot(wp.xz, tg);
      vec2 uv = mix(vec2(u, wp.y), wp.xz, step(0.5, lie)); float far = clamp(max(fwidth(uv.x), fwidth(uv.y)) * 9.0, 0.0, 1.0);
      float n1 = texture2D(noiseTex, uv * 0.017).r, n2 = texture2D(noiseTex, uv * 0.11).g, n3 = texture2D(noiseTex, uv * 0.7).b; vec3 c = diffuseColor.rgb;
      if (id == 2.0) {
        /* beds, wandering a little; they are the same beds on every face at one height */
        float b = wp.y + (texture2D(noiseTex, wp.xz * 0.011).r - 0.5) * 2.4, bed = texture2D(noiseTex, vec2(b * 0.043, 0.37)).g, thin = texture2D(noiseTex, vec2(b * 0.31, 0.71)).r;
        c *= (0.82 + 0.2 * n1 + 0.13 * n2 + 0.08 * (n3 - 0.5) * (1.0 - far));
        c = mix(c * (0.86 + 0.28 * bed), c, lie); c = mix(c, c * vec3(1.05, 0.93, 0.74), smoothstep(0.52, 0.7, bed) * 0.55 * (1.0 - lie)); c *= 1.0 - (1.0 - lie) * smoothstep(0.62, 0.7, thin) * 0.13;
        /* what the rain has brought down it, from the lips */
        float run = texture2D(noiseTex, vec2(u * 0.13, wp.y * 0.006)).r, run2 = texture2D(noiseTex, vec2(u * 0.41, wp.y * 0.012 + 0.3)).g; c = mix(c, c * vec3(0.66, 0.66, 0.62), (1.0 - lie) * smoothstep(0.5, 0.85, run * 0.75 + run2 * 0.25) * 0.5);
        /* the saw: fine level scores, only near to */
        float s = sin((wp.y + n2 * 0.05) * 34.0) * 0.5 + 0.5; c *= 1.0 - (1.0 - lie) * (1.0 - far) * smoothstep(0.75, 1.0, s) * 0.1 * smoothstep(0.35, 0.6, n1);
        /* underfoot: dust, and grit in the hollows */
        c = mix(c, c * mix(vec3(0.9, 0.885, 0.85), vec3(1.0), smoothstep(0.25, 0.75, n2 * 0.6 + n1 * 0.4)), lie);
      } else if (id == 4.0) { float g = texture2D(noiseTex, vec2((u + wp.x * 0.3) * 0.5, (wp.y + wp.z) * 3.1)).r; c *= 0.72 + 0.42 * g + 0.16 * n3; }
      else c *= 0.9 + 0.2 * n2;
      diffuseColor.rgb = c;
    }` });
  return mat;
}
export function stoneMesh(M, name) { const m = M.mesh(name); if (m) m.material = quarryStone(); return m; }
