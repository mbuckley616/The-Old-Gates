/* global THREE */
// Where something that leaves a track in the grass has just been (Session 3827; fx/harelight.js, which writes it, and render/grass.js, which reads it). A file
// of its own because the grass is of the game's start and the hare is not. `uHN` is 0 but on her links, and then no blade asks.
const N = 8;
export const HT_N = N;
export const HT = { uHN: { value: 0 }, uHT: { value: Array.from({ length: N }, () => new THREE.Vector4(0, 0, 0, 0)) },
  uHL: { value: new THREE.Vector4(0, 0, 0, 0) } /* and what light she gives: x, z, how much, y (fx/lightbody.js; Session 3849) */ };
/* how much of her there still is at a place: the nearest of her last few legs, by what is left of it. `R`: how wide, metres */
export const TRACK_GLSL = /* glsl */`uniform float uHN; uniform vec4 uHL; uniform vec4 uHT[${N}];
vec3 hareAt(vec2 p, float R) { vec3 best = vec3(0.0); for (int i = 0; i < ${N - 1}; i++) { vec4 a = uHT[i], b = uHT[i + 1]; if (a.w <= 0.0) break; vec2 d = b.xy - a.xy; float l = max(dot(d, d), 1e-4), t = clamp(dot(p - a.xy, d) / l, 0.0, 1.0); vec2 q = p - a.xy - d * t; float k = smoothstep(R, R * 0.4, length(q)) * mix(a.w, b.w, t); if (k > best.x) best = vec3(k, normalize(-d + q * 0.8 + 1e-4)); } return best; }`;
