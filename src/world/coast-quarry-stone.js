/* What the quarry is drawn with (Session 3727): living rock, cut and never laid, so no joints in it. Beds lie level through all of it
   by height, the rain has run down its faces, and a lift near to shows the saw's fine scores. Wood and iron are here too, so that
   the works are one draw */
import { lambert } from '../render/shared.js';
const mats = [];
/* `thin`: stone that is not drawn where it stands between the eye and the player, along z (the tunnel's arches) */
export function quarryStone(thin = false) {
  if (mats[+thin]) return mats[+thin];
  return (mats[+thin] = lambert({ vertexColors: true }, {
    key: 'coast-quarry' + (thin ? '-thin' : ''), vpars: 'attribute vec2 aSurf; varying float vS; varying vec3 vWN;', vnormal: 'vS = aSurf.x; vWN = normal;',
    fpars: 'varying float vS; varying vec3 vWN; uniform sampler2D noiseTex;',
    fcolor: (thin ? '{ float way = sign(cameraPosition.z - uPlayer.z), in_ = (vWPos.z - uPlayer.z) * way, to = (cameraPosition.z - vWPos.z) * way; if (to > -1.0 && smoothstep(0.0, 1.0, in_) > fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) + 0.001) discard; }' : '') + /* glsl */`{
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
        /* a face: old cream and grey in great patches, with here and there a white scar where a piece has come away since */
        float up = 1.0 - lie, age = texture2D(noiseTex, vec2(u * 0.0085 + 0.2, wp.y * 0.013)).r; c = mix(c, c * mix(vec3(1.03, 0.97, 0.85), vec3(0.79, 0.8, 0.79), smoothstep(0.4, 0.64, age)), up * 0.85);
        float out_ = step(30.0, wp.y), sc = texture2D(noiseTex, vec2(floor(u * 0.9 + wp.y * 0.35) * 0.021, floor(wp.y * 0.55) * 0.037 + 0.6)).g * 0.45 + texture2D(noiseTex, vec2(u * 0.024, wp.y * 0.03)).r * 0.55; c = mix(c, c * 1.17 + 0.03, out_ * up * smoothstep(0.62, 0.7, sc) * 0.8);
        /* the drill: long upright half-round grooves, side by side, each patch of them its own height */
        float gx = u / 0.62, gi = floor(gx), gp = abs(fract(gx) - 0.5) * 2.0, zn = texture2D(noiseTex, vec2(gi * 0.0131, floor(wp.y / 14.0 - 0.2857) * 0.37)).r, bench = fract((wp.y - 46.0) / 14.0), hang = fract(sin(gi * 12.9898) * 43758.5453);
        float gr = out_ * up * smoothstep(0.47, 0.53, zn) * step(0.1 + hang * 0.28, bench), gw = clamp(fwidth(gx) * 1.6, 0.0, 1.0); c *= 1.0 - gr * (1.0 - gw) * (smoothstep(0.3, 0.12, gp) * 0.3 - smoothstep(0.3, 0.4, gp) * smoothstep(0.5, 0.4, gp) * 0.1); c *= 1.0 - gr * gw * 0.05;
        /* and the picks, between them: short slant strokes in rows */
        float px = u * 2.3 + wp.y * 1.55, py = wp.y * 1.7, pk = fract(px + floor(py) * 0.37), pw = clamp(fwidth(px) * 1.5, 0.0, 1.0); c *= 1.0 - up * (1.0 - gr) * (1.0 - pw) * smoothstep(0.42, 0.56, n1) * smoothstep(0.16, 0.04, abs(pk - 0.5)) * smoothstep(0.02, 0.2, fract(py)) * smoothstep(0.95, 0.7, fract(py)) * 0.2;
        /* underfoot: dust, and grit in the hollows */
        float n4 = texture2D(noiseTex, wp.xz * 0.043).g; c = mix(c, c * mix(vec3(0.7, 0.68, 0.63), vec3(0.93, 0.925, 0.9), smoothstep(0.34, 0.66, n4 * 0.6 + n2 * 0.4)) * (1.0 - 0.16 * smoothstep(0.55, 0.7, n3) * (1.0 - far)), lie);
      } else if (id == 4.0) { float g = texture2D(noiseTex, vec2((u + wp.x * 0.3) * 0.5, (wp.y + wp.z) * 3.1)).r; c *= 0.72 + 0.42 * g + 0.16 * n3; }
      else c *= 0.9 + 0.2 * n2;
      diffuseColor.rgb = c;
    }` }));
}
export function stoneMesh(M, name) { const m = M.mesh(name); if (m) m.material = quarryStone(); return m; }
