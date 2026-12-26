/* global THREE */
// What is seen of the wind in the Old Gate's hall (Session 3490; world/gatewind.js has the rule and the places). One
// mesh and one draw call, every vertex placed in the shader from the clock, as a column of rising air under the sky is
// (fx/updraft.js); but this is a room, so nothing here asks the land for its height. Three kinds of ribbon, each a thin
// trace of dust and grit where a breath of air has just been:
//   risers    go up and round on a helix inside a column of rising air, from its foot to its head: where to glide;
//   feeders   run low and nearly straight from where the air comes in (the passage's mouth, the slots in the walls,
//             under the viaduct's arches) to a column's foot, and from a column's head to a shaft in the roof: which
//             way the air goes;
//   gusts     long ones that cross the hall from wall to wall at the height of the bridges, faint until a gust's
//             front is passing them and then plain, and running the way that gust runs.
// Nothing is additive and nothing is over one, so none of it reaches bloom. A ribbon is never thinner on screen than
// about a pixel and a half (and is fainter for it). Every number is a first guess.
import { U, HEAD, FOG } from '../render/shared.js';

export const AIRFX = { risers: 20, rsegs: 30, feeders: 9, fsegs: 16, gusts: 22, gsegs: 22 };

const VERT = /* glsl */`
${HEAD}
attribute vec4 aA;      // phase, pace (m/s), length (m), width (m)
attribute vec4 aB;      // strength, wobble (m), seed, how much a gust's front shows it (0: always)
attribute vec4 aC;      // a riser: the column's x, foot, z, height.   a line: where it begins, xyz
attribute vec4 aD;      // a riser: radius, twist (rad/m), share of the radius, angle.   a line: where it ends, xyz
uniform vec4 uGust;     // the gust: its front's x, its strength, its width, its way (+1 east, -1 west)
uniform float uPx;      // 2 / the picture's height in pixels
varying float vA; varying float vV; varying vec3 vW;
vec3 riser(float s, out float fade){
  float span = aC.w + aA.z, head = fract(aA.x + uTime * aA.y / span) * span, h = head - s * aA.z;
  float hc = clamp(h, 0.0, aC.w), ang = aD.w + aD.y * hc + uTime * 0.21;
  float rad = aD.x * aD.z * (0.7 + 0.3 * smoothstep(0.0, 14.0, hc)) + 0.5 * sin(hc * 0.11 + aB.z * 30.0);
  fade = smoothstep(0.0, 5.0, h) * (1.0 - smoothstep(aC.w - 14.0, aC.w, h));
  return vec3(aC.x + cos(ang) * rad, aC.y + hc, aC.z + sin(ang) * rad);
}
vec3 line(float s, out float fade){
  vec3 S = aC.xyz, E = aD.xyz, D = E - S; float L = max(length(D), 1.0);
  float u = fract(aA.x + uTime * aA.y / (L + aA.z)) * (L + aA.z) - s * aA.z;
  float way = aB.w > 0.5 ? uGust.w : 1.0;
  float uu = clamp(u / L, 0.0, 1.0); if (way < 0.0) uu = 1.0 - uu;
  vec3 P = S + D * uu, side = normalize(vec3(-D.z, 0.0, D.x) + vec3(1e-4, 0.0, 0.0));
  float w = uu * L * 0.09 + aB.z * 40.0;
  P += side * sin(w + uTime * 0.3) * aB.y + vec3(0.0, sin(w * 1.7 + 1.0) * aB.y * 0.45, 0.0);
  fade = smoothstep(0.0, 0.08, u / L) * (1.0 - smoothstep(0.9, 1.0, u / L));
  if (aB.w > 0.5) { float d = (P.x - uGust.x) / uGust.z; fade *= 0.12 + 0.88 * uGust.y * exp(-d * d); }
  return P;
}
void main(){
  float s = position.x, f, f2; vec3 P, Q;
  if (position.z < 0.5) { P = riser(s, f); Q = riser(s + 0.03, f2); } else { P = line(s, f); Q = line(s + 0.03, f2); }
  float a = smoothstep(0.0, 0.2, s) * pow(max(1.0 - s, 0.0), 1.2) * f * aB.x;
  vec3 T = P - Q; T = dot(T, T) > 1e-8 ? normalize(T) : vec3(0.0, 1.0, 0.0); vec3 V = cameraPosition - P; float dist = length(V);
  vec3 side = normalize(cross(T, V) + vec3(0.0, 1e-5, 0.0));
  float px = dist * uPx / projectionMatrix[1][1], w = max(aA.w, px * 1.5);
  a *= max(aA.w / w, 0.45);
  /* nothing drawn across the eye of one who is inside it, and a little clearer across the hall than close to */
  a *= smoothstep(1.5, 6.0, dist) * mix(0.8, 1.0, smoothstep(8.0, 40.0, dist)) * mix(1.0, 1.5, smoothstep(50.0, 120.0, dist));
  P += side * position.y * w * 0.5;
  vA = a; vV = position.y; vW = P;
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
}`;
const FRAG = /* glsl */`
${HEAD}
${FOG}
uniform vec3 uLit;
varying float vA; varying float vV; varying vec3 vW;
void main(){
  float e = 1.0 - vV * vV, a = vA * e * e;
  if (a < 0.004) discard;
  gl_FragColor = vec4(applyFog(min(vec3(0.9, 0.93, 0.96) * uLit, vec3(1.1)), vW), a);
}`;

function stream(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

/* `columns`: the rows of GATE_LIFTS, each with `base` and `seen` (how far under its foot its ribbons begin, for one that
   begins in the air). `feeds`: [[from xyz], [to xyz]] lines. `hall`: { x0, x1, z0, z1, lo, hi } for the gusts' ribbons */
export function buildAir(columns, feeds, hall) {
  const D = AIRFX, rnd = stream(3490), pos = [], A = [], B = [], C = [], Dd = [], idx = [];
  const strip = (kind, segs, a, b, c, d) => {
    const v0 = pos.length / 3;
    for (let i = 0; i <= segs; i++) for (const side of [-1, 1]) { pos.push(i / segs, side, kind); A.push(...a); B.push(...b); C.push(...c); Dd.push(...d); }
    for (let i = 0; i < segs; i++) { const k = v0 + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  };
  /* a wisp: the hall's dust is short, soft and faint (Session 3528). The veils were sheets, and the threads that first
     took their place were hairlines that crossed half the view in one curve, like scratches or cobwebs. A wisp is a few
     metres long, half a metre wide and soft to nothing at its edges and both its ends, and every other one is left out.
     The rolls are made either way and nothing new is rolled, so the thread to the hidden place (a feed with `o`), which
     is drawn as it always was, has the numbers it had */
  const wisp = (i, a, b) => { if (i % 2) return null; a[2] = 4.5 + (a[2] % 4.5); a[3] = 0.38 + a[0] * 0.34; b[0] = 0.15 + b[2] * 0.07; return a; };
  for (const l of columns) {
    const foot = l.base - (l.seen || 0), tall = l.tall + (l.seen || 0);
    for (let i = 0; i < D.risers; i++) {
      const thread = i % 3 === 2, rf = 0.28 + 0.66 * ((i * 0.618) % 1);
      const a = [rnd(), l.rise * (0.55 + rnd() * 0.4), 26 + rnd() * 22, thread ? 0.09 + rnd() * 0.07 : 0.55 + rnd() * 0.6], b = [thread ? 0.46 + rnd() * 0.12 : 0.25 + rnd() * 0.1, 0, rnd(), 0], c = [l.x, foot, l.z, tall], d = [l.r, 0.07 + rnd() * 0.04, rf, (i / D.risers) * 6.2832 * 3 + rnd() * 0.5];
      if (wisp(i, a, b)) strip(0, D.rsegs, a, b, c, d);
    }
  }
  /* a feed may say how many ribbons it is (`n`) and how tightly they keep to its line (`tight`, 1 as the rest are): the
     thread that is drawn off to the crack (world/gatesecret.js; Session 3521) is few and close */
  for (const [S, E, o] of feeds) for (let i = 0, n = (o && o.n) || D.feeders; i < n; i++) {
    const j = () => (rnd() - 0.5) * 2, len = Math.hypot(E[0] - S[0], E[1] - S[1], E[2] - S[2]), sp = Math.min(5, len * 0.12) * ((o && o.tight) || 1);
    const a = [rnd(), 5 + rnd() * 4, Math.min(22, len * 0.5) * (0.6 + rnd() * 0.4), i % 3 === 2 ? 0.08 + rnd() * 0.06 : 0.4 + rnd() * 0.4], b = [i % 3 === 2 ? 0.26 : 0.15 + rnd() * 0.06, (0.6 + rnd() * 1.1) * ((o && o.tight) || 1), rnd(), 0],
      c = [S[0] + j() * sp, S[1] + rnd() * sp * 0.4, S[2] + j() * sp, 0], d = [E[0] + j() * sp * 0.6, E[1] + rnd() * sp * 0.3, E[2] + j() * sp * 0.6, 0];
    if (o || wisp(i, a, b)) strip(1, D.fsegs, a, b, c, d);   /* (the thread to the hidden place as it was) */
  }
  for (let i = 0; i < D.gusts; i++) {
    const z = hall.z0 + (hall.z1 - hall.z0) * ((i + 0.5 + (rnd() - 0.5) * 0.6) / D.gusts), y = hall.lo + (hall.hi - hall.lo) * ((i * 0.618) % 1);
    const a = [rnd(), 13 + rnd() * 8, 30 + rnd() * 24, i % 3 === 2 ? 0.1 + rnd() * 0.08 : 0.6 + rnd() * 0.7], b = [i % 3 === 2 ? 0.34 : 0.2 + rnd() * 0.08, 1.2 + rnd() * 1.6, rnd(), 1],
      c = [hall.x0, y, z, 0], d = [hall.x1, y + (rnd() - 0.5) * 6, z + (rnd() - 0.5) * 10, 0];
    if (wisp(i, a, b)) strip(1, D.gsegs, a, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  for (const [n, v] of [['aA', A], ['aB', B], ['aC', C], ['aD', Dd]]) g.setAttribute(n, new THREE.Float32BufferAttribute(v, 4));
  g.setIndex(idx);
  const u = { ...U, uGust: { value: new THREE.Vector4(0, 0, 20, 1) }, uPx: { value: 2 / 720 }, uLit: { value: new THREE.Color(1, 1, 1) } };
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.matrixAutoUpdate = false; mesh.name = 'gate:air';
  mesh.userData.u = u; mesh.userData.tris = idx.length / 3;
  return mesh;
}

/* each frame it is drawn: the hall's light as the dust takes it, the picture's height, and where the gust is */
const _size = new THREE.Vector2();
export function lightAir(mesh, renderer, gust) {
  const u = mesh.userData.u, sun = U.uSunColor.value, sky = U.uSkyColor.value;
  u.uLit.value.setRGB(0.2 * sun.r + sky.r * 1.1 + 0.05, 0.2 * sun.g + sky.g * 1.1 + 0.05, 0.2 * sun.b + sky.b * 1.1 + 0.05);
  if (renderer) u.uPx.value = 2 / Math.max(renderer.getDrawingBufferSize(_size).y, 1);
  if (gust) u.uGust.value.set(gust.x, gust.k, gust.wide, gust.way);
}
