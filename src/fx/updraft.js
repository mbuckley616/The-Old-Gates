/* global THREE */
// How a column of rising air looks (backlog 1.14; Session 3388). His *Not right* of 22 Dec 2026 on the pale motes that
// stood in for it: "almost like a gentle tornado rather than a series of particles", the motes "too big" and "flat", and
// "the ground below it is plain". So a column is a slow whirl, drawn as one mesh in one draw call:
//   streaks  thin ribbons of pale air that go up and round on a helix, each a trace of where a breath of it has just
//            been, long in the tail and fainter the higher it is;
//   leaves   small ones lifted off the ground, turned round low for most of their time and now and then carried up;
//   wisps    arcs of dust that go round just over the grass, so the ring is found from the ground and from above.
// The grass under it leans round the ring and lies lower there (`uLift`, render/shared.js and render/grass.js), and the
// fine motes are still the game's own particles (game/lifts.js). Nothing here is additive and nothing is over one, so
// none of it reaches bloom: it is air, lit by the hour as the dust in the air is, and at night it is nearly gone.
// Every vertex is placed in the shader from the clock, so a column costs nothing each frame but its draw. A streak is
// never thinner on screen than about a pixel and a half (and is fainter for it), which is what shows one from 150 m.
import { U, HEAD, FOG } from '../render/shared.js';

export const DRAFT = { streaks: 30, segs: 36, leaves: 64, wisps: 14, wsegs: 20 };

const VERT = /* glsl */`
${HEAD}
uniform sampler2D heightTex;
attribute vec4 aA; attribute vec4 aB;
uniform vec4 uCol;      // the column: x, z, radius, height
uniform float uPx;      // 2 / the picture's height in pixels
varying float vA; varying vec2 vUV; varying float vKind; varying vec3 vTint; varying vec3 vW;
uniform float uFloor;   // where the column begins, if that is over the ground (floor, in LIFTS): the top of the sea, or of a rock
float ground(vec2 xz){ return max(texture2D(heightTex, landUV(xz)).r, uFloor); }
// a streak: aA = angle, share of the radius, phase, pace up (m/s); aB = length (m), width (m), twist (rad/m), strength
vec3 streak(float s, out float h){
  float head = fract(aA.z + uTime * aA.w / (uCol.w + aB.x)) * (uCol.w + aB.x);
  h = head - s * aB.x;
  float hc = clamp(h, 0.0, uCol.w), hn = hc / uCol.w;
  float ang = aA.x + aB.z * hc + uTime * 0.09;
  float rad = uCol.z * aA.y * (0.86 + 0.14 * smoothstep(0.0, 0.9, hn)) + 0.6 * sin(hc * 0.09 + aA.x * 7.0);
  return vec3(uCol.x + cos(ang) * rad, hc, uCol.y + sin(ang) * rad);
}
// a wisp: aA = angle, share of the radius, phase, pace round (rad/s); aB = arc (rad), width, height over the ground, strength
vec3 wisp(float s){
  float ang = aA.x + uTime * aA.w - s * aB.x;
  float rad = uCol.z * (aA.y - 0.16 * (1.0 - s) * aA.y);
  return vec3(uCol.x + cos(ang) * rad, aB.z + 0.15 * sin(ang * 3.0 + aA.z * 20.0), uCol.y + sin(ang) * rad);
}
void main(){
  vKind = position.z; vUV = position.xy; vTint = vec3(1.0);
  vec3 P; float a = 0.0;
  if (position.z < 0.5 || position.z > 1.5) {
    float s = position.x, h = 0.0; vec3 Q;
    if (position.z < 0.5) {
      P = streak(s, h); float h2; Q = streak(s + 0.03, h2);
      float hn = h / uCol.w;
      a = smoothstep(0.0, 0.22, s) * pow(max(1.0 - s, 0.0), 1.2) * smoothstep(0.0, 6.0, h) * (1.0 - smoothstep(uCol.w - 22.0, uCol.w, h)) * mix(1.0, 0.4, smoothstep(0.1, 0.8, hn)) * aB.w;
    } else {
      P = wisp(s); Q = wisp(s + 0.03);
      float beat = 0.5 + 0.5 * sin(uTime * 0.31 + aA.z * 40.0);
      a = sin(3.14159 * s) * sin(3.14159 * s) * smoothstep(0.1, 0.7, beat) * aB.w;
    }
    P.y += ground(P.xz); Q.y += ground(Q.xz);
    vec3 T = P - Q; T = dot(T, T) > 1e-8 ? normalize(T) : vec3(0.0, 1.0, 0.0); vec3 V = cameraPosition - P; float dist = length(V);
    vec3 side = normalize(cross(T, V));
    float px = dist * uPx / projectionMatrix[1][1], w = max(aB.y, px * 1.5);
    a *= max(aB.y / w, 0.5);
    /* nothing drawn across the eye of one who is inside it: a streak a metre off would be a bar over the picture */
    a *= smoothstep(1.5, 6.0, dist) * mix(0.6, 1.0, smoothstep(8.0, 50.0, dist)) * mix(1.0, 1.7, smoothstep(60.0, 160.0, dist));   /* fainter close to, where a veil fills the eye, and clearer across a field */
    P += side * position.y * w * 0.5;
  } else {
    // a leaf: aA = angle, share of the radius, phase, pace of its round (1/s); aB = size (m), how high it is carried, seed, tint
    float k = fract(aA.z + uTime * aA.w), up = k * k * k;
    float rad = uCol.z * aA.y * (1.0 - 0.25 * up);
    float ang = aA.x + uTime * (0.16 + 0.1 / aA.y) + 0.6 * sin(uTime * 0.7 + aB.z * 30.0) * 0.2;
    P = vec3(uCol.x + cos(ang) * rad, 0.0, uCol.y + sin(ang) * rad);
    P.y = ground(P.xz) + 0.35 + 0.5 * aB.z + aB.y * up + 0.22 * sin(uTime * (1.1 + aB.z) + aB.z * 50.0);
    float t1 = uTime * (1.6 + 2.4 * aB.z) + aB.z * 40.0, t2 = uTime * (0.9 + 1.3 * fract(aB.z * 7.0)) + aB.z * 17.0;
    vec3 ax = vec3(cos(t1) * cos(t2), sin(t1), cos(t1) * sin(t2));
    vec3 ay = normalize(cross(ax, vec3(sin(t2 * 0.7), cos(t2 * 0.7), 0.3)));
    P += (ax * position.x + ay * position.y * 0.55) * aB.x;
    vec3 n = cross(ax, ay);
    a = smoothstep(0.0, 0.05, k) * (1.0 - smoothstep(0.82, 1.0, k)) * smoothstep(0.6, 2.5, distance(cameraPosition, P));
    vec3 leaf = aB.w < 0.34 ? vec3(0.36, 0.2, 0.06) : aB.w < 0.67 ? vec3(0.5, 0.36, 0.08) : vec3(0.2, 0.27, 0.07);
    vTint = leaf * (0.62 + 0.38 * abs(dot(n, uSunDir)));
  }
  vA = a; vW = P;
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
}`;
const FRAG = /* glsl */`
${HEAD}
${FOG}
uniform vec3 uLit;
varying float vA; varying vec2 vUV; varying float vKind; varying vec3 vTint; varying vec3 vW;
void main(){
  float a = vA; vec3 c;
  if (vKind > 0.5 && vKind < 1.5) {
    /* a leaf's outline: pointed at both ends */
    float e = abs(vUV.y) - (1.0 - vUV.x * vUV.x) * 0.95; if (e > 0.0) discard;
    c = vTint * uLit * (0.9 - 0.25 * step(abs(vUV.y), 0.08));
  } else {
    float e = 1.0 - vUV.y * vUV.y; a *= e * e;
    /* never brighter than a cloud: the day's light is well over one, and a veil of that is a white bar */
    c = min((vKind > 1.5 ? vec3(0.86, 0.82, 0.7) : vec3(0.94, 0.96, 0.93)) * uLit, vec3(1.2));
  }
  if (a < 0.004) discard;
  gl_FragColor = vec4(applyFog(c, vW), a);
}`;

// a stream of its own, so two columns are not twins and a column is the same every time it is made
function stream(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

// the mesh of one column (`l` of LIFTS, game/lifts.js): placed by its uniforms, so it never needs the land when made
export function buildDraft(l, n = 0) {
  const D = DRAFT, rnd = stream(977 + n * 131), pos = [], A = [], B = [], idx = [];
  const strip = (kind, segs, a, b) => {
    const v0 = pos.length / 3;
    for (let i = 0; i <= segs; i++) for (const side of [-1, 1]) { pos.push(i / segs, side, kind); A.push(...a); B.push(...b); }
    for (let i = 0; i < segs; i++) { const k = v0 + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  };
  for (let i = 0; i < D.streaks; i++) {
    /* spread evenly round and through the radius, then shaken: no bare side, no bunch. Two in three are veils, broad
       and very faint, which give the column its body; the third is a thread, thin and a little clearer */
    const ang = (i / D.streaks) * 6.2832 * 3 + rnd() * 0.5, rf = 0.3 + 0.66 * ((i * 0.618) % 1), len = 30 + rnd() * 26, thread = i % 3 === 2 && !l.soft /* (over the open sea the threads were scratches on the picture: Session 3837) */;
    strip(0, D.segs, [ang, rf, rnd(), 5 + rnd() * 3.5], [len, thread ? 0.1 + rnd() * 0.08 : (0.6 + rnd() * 0.7) * (l.soft ? 3.2 : 1), 0.085 + rnd() * 0.045, (thread ? 0.17 + rnd() * 0.07 : 0.13 + rnd() * 0.07) * (l.soft ? l.soft * 0.5 : 1)]);
  }
  for (let i = 0; i < D.wisps; i++) {
    const rf = 0.45 + 0.55 * ((i * 0.618) % 1);
    strip(2, D.wsegs, [rnd() * 6.2832, rf, rnd(), (0.2 + rnd() * 0.12) / rf], [0.5 + rnd() * 0.7, 0.4 + rnd() * 0.35, 0.45 + rnd() * 0.45, 0.06 + rnd() * 0.04]);
  }
  for (let i = 0; i < D.leaves; i++) {
    const v0 = pos.length / 3, a = [rnd() * 6.2832, 0.25 + 0.75 * Math.sqrt(rnd()), rnd(), 0.035 + rnd() * 0.035];
    /* most are carried no higher than a man or a tree, one in five well up the column */
    const b = [0.11 + rnd() * 0.08, i % 5 === 0 ? 30 + rnd() * 40 : 1.5 + rnd() * 9, rnd(), rnd()];
    for (const c of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { pos.push(c[0], c[1], 1); A.push(...a); B.push(...b); }
    idx.push(v0, v0 + 1, v0 + 2, v0 + 1, v0 + 3, v0 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 4)); g.setIndex(idx);
  const u = { ...U, uCol: { value: new THREE.Vector4(l.x, l.z, l.r, l.tall) }, uFloor: { value: l.floor === undefined ? -1e9 : l.floor }, uPx: { value: 2 / 720 }, uLit: { value: new THREE.Color(1, 1, 1) } };
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.matrixAutoUpdate = false; mesh.name = 'updraft:' + l.id;
  mesh.userData.u = u;
  return mesh;
}

// each frame it is drawn: the hour's light, as the particles take it (fx/fx.js), and the picture's height
const _size = new THREE.Vector2();
export function lightDraft(mesh, renderer) {
  const u = mesh.userData.u, sun = U.uSunColor.value, sky = U.uSkyColor.value;
  u.uLit.value.setRGB(0.25 * sun.r + sky.r * 1.2 + 0.03, 0.25 * sun.g + sky.g * 1.2 + 0.03, 0.25 * sun.b + sky.b * 1.2 + 0.03);
  if (renderer) u.uPx.value = 2 / Math.max(renderer.getDrawingBufferSize(_size).y, 1);
}
