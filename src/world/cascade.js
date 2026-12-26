/* global THREE */
// The look of falling water, shared by every fall (Session 3341): the vale's falls off the north wall (world/build.js,
// Session 3221) and the brook's off the Deepwood's scarp (world/deepwood.js). A strand is a ribbon of three columns with
// uv (its part, how far down it has run); aSteep carries the part over four (0 the sheet, 1 to 4 the strands, 9 the
// foam) and how steeply it drops; aKick where it is thrown off a step. The material is made once and shared.
import { lambert } from '../render/shared.js';
let MAT = null;
export function fallsMaterial() {
  if (MAT) return MAT;
  MAT = makeFalls();
  return MAT;
}
export function makeFalls() {
  return lambert({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide }, {
    key: 'falls',
    vpars: 'attribute float aSteep; attribute float aKick; varying float vSteep; varying float vKick; varying vec2 vFuv;',
    vmain: 'vSteep = aSteep; vKick = aKick; vFuv = uv;',
    fpars: 'uniform sampler2D noiseTex; varying float vSteep; varying float vKick; varying vec2 vFuv;',
    fcolor: `{ float kk = floor(vSteep * 0.25 + 0.01), st = clamp(vSteep - kk * 4.0, 0.0, 1.0), t = uTime;
      if (kk > 8.5) {
        float r = vFuv.y, a = texture2D(noiseTex, vec2(vFuv.x * 0.7, r * 0.55 - t * 0.22)).g, b = texture2D(noiseTex, vec2(vFuv.x * 2.1 + 0.3, r * 1.4 - t * 0.5)).b;
        float f = smoothstep(0.28, 0.75, a * 0.55 + b * 0.5 + (1.0 - r) * 0.5);
        diffuseColor.rgb = mix(vec3(0.42, 0.6, 0.62), vec3(0.95, 0.97, 1.0), f);
        diffuseColor.a = smoothstep(1.0, 0.4, r) * mix(0.1, 0.92, f);
      } else {
        float sheet = 1.0 - step(0.5, kk), sd = kk * 0.137, sp = 0.45 + st * 1.2, u = vFuv.x - kk;
        // streaks drawn long down the fall and moving at its speed, about 3 m/s where it runs and 10 where it drops
        float a = texture2D(noiseTex, vec2(u * 0.9 + sd, vFuv.y * 0.01 - t * sp * 0.065)).r;
        float b = texture2D(noiseTex, vec2(u * 2.3 + sd * 3.0, vFuv.y * 0.025 - t * sp * 0.16)).g;
        float c = texture2D(noiseTex, vec2(u * 5.0 + sd * 5.0, vFuv.y * 0.05 - t * sp * 0.33)).b;
        float foam = smoothstep(0.3, 0.8, a * 0.4 + b * 0.4 + c * 0.3 - 0.02 + st * 0.18 + vKick * 0.5 - sheet * 0.15);
        diffuseColor.rgb = mix(vec3(0.16, 0.33, 0.37), vec3(0.94, 0.97, 1.0), foam) * (0.8 + 0.2 * c);
        float rag = 0.3 + 0.35 * b, edge = smoothstep(0.0, rag, u) * smoothstep(1.0, 1.0 - rag, u); edge *= edge;
        float brk = mix(smoothstep(0.15, 0.4, texture2D(noiseTex, vec2(sd * 2.0 + 0.11, vFuv.y * 0.008 - t * 0.03)).a), 1.0, sheet);
        diffuseColor.a = edge * brk * mix(mix(0.3, 0.22, sheet), mix(0.92, 0.72, sheet), foam);
      } }`,
  });
}
