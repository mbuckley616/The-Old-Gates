// The five waters of the wide sea (Session 4173; docs/regions/the-wide-sea.md): the Green Shoals, the Long Blue, the Drum, the Hush and the Floes. Where each lies, and how it is drawn.
//   A water is a round of the sea, long one way or the other, that comes on over `fade` metres from its edge inward: a minute's sailing. Outside them all the sea is as it was, to the bit.
// What is ON the sea (its colour, the sand under it, the ice) goes by the place looked at, so a water is seen lying ahead before one is in it: `WATERS_GL`, asked by render/water.js.
// What is OVER it (the light, the swell, what is heard) goes by where the player is: world/seawaters-live.js.
//   The floor of the Shoals is one sum said twice, here (`shoalBed`) and in the shader (`bedAt`): the sand that is seen through the water is the sand a diver lands on. A line changed in one is changed in both.
//   It is loaded with the start (the water is), so it imports nothing of the sea.
import { lerp, smooth } from '../core/util.js';

/* in the world's metres: the middle, how far it reaches east and west and north and south, and over how many metres it comes on */
export const WATERS = {
  green: { name: 'The Green Shoals', x: 7330, z: -7490, rx: 2130, rz: 1650, fade: 900 },
  blue: { name: 'The Long Blue', x: 1880, z: -8930, rx: 2200, rz: 2000, fade: 1000 },
  drum: { name: 'The Drum', x: -7116, z: -7650, rx: 2265, rz: 1990, fade: 900 },
  hush: { name: 'The Hush', x: -2100, z: -7700, rx: 1900, rz: 1800, fade: 850 },
  floes: { name: 'The Floes', x: 163, z: -16140, rx: 3090, rz: 1300, fade: 800 },
};
export const IDS = Object.keys(WATERS);
/* how much of a water there is at a place in the world, 0 to 1; `out`: begun this many metres sooner */
export function waterIn(id, x, z, out = 0) { const q = WATERS[id], r = Math.min(q.rx, q.rz); return smooth(0, 1, ((1 - Math.hypot((x - q.x) / q.rx, (z - q.z) / q.rz)) * r + out) / (q.fade + out)); }
/* metres to its edge, nothing inside it */
export function offEdge(id, x, z) { const q = WATERS[id], dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), k = Math.hypot(dx / q.rx, dz / q.rz); return k <= 1 ? 0 : d * (1 - 1 / k); }

/* the floor of the Shoals, metres (under 0): long bars of sand, and heads of reef that stand up out of it */
export const SHOAL = { deep: 9.2, reef: 5.2 };
const heads = (x, z) => smooth(0.32, 0.85, Math.sin(x * 0.011 + 1.7 * Math.sin(z * 0.007)) * Math.sin(z * 0.013 + 1.3 * Math.sin(x * 0.009 + 2)) + 0.45 * Math.sin(x * 0.031 + z * 0.017) * Math.sin(z * 0.037 - x * 0.011 + 1));
const bars = (x, z) => 1.5 * Math.sin(x * 0.021 + z * 0.034 + 1.4 * Math.sin(x * 0.008 - z * 0.005));
export function shoalBed(x, z, bed) { const w = waterIn('green', x, z); return w <= 0 ? bed : lerp(bed, -SHOAL.deep + bars(x, z) + SHOAL.reef * heads(x, z), smooth(0, 0.6, w)); }

/* what the shader is told each frame: the lights of the north in the sky, a flash of the Drum's, and how much of the Drum's wall there is to see */
export const WATERS_U = { uNorth: { value: 0 }, uFlash: { value: 0 }, uWall: { value: 0 } };
const f = (n) => n.toFixed(6), ell = (id) => { const q = WATERS[id], r = Math.min(q.rx, q.rz); return `smoothstep(0.0, 1.0, (1.0 - length((p - vec2(${f(q.x)}, ${f(q.z)})) * vec2(${f(1 / q.rx)}, ${f(1 / q.rz)}))) * ${f(r / q.fade)} + n)`; };
export const WATERS_GL = /* glsl */`
uniform float uNorth, uFlash, uWall;
/* n: a little of the noise, or the edge is a compass's */
float inGreen(vec2 p, float n){ return ${ell('green')}; }
float inBlue(vec2 p, float n){ return ${ell('blue')}; }
float inDrum(vec2 p, float n){ return ${ell('drum')}; }
float inHush(vec2 p, float n){ return ${ell('hush')}; }
float inFloes(vec2 p, float n){ return ${ell('floes')}; }
float headsAt(vec2 p){ return smoothstep(0.32, 0.85, sin(p.x * 0.011 + 1.7 * sin(p.y * 0.007)) * sin(p.y * 0.013 + 1.3 * sin(p.x * 0.009 + 2.0)) + 0.45 * sin(p.x * 0.031 + p.y * 0.017) * sin(p.y * 0.037 - p.x * 0.011 + 1.0)); }
float bedAt(vec2 p){ return -${f(SHOAL.deep)} + 1.5 * sin(p.x * 0.021 + p.y * 0.034 + 1.4 * sin(p.x * 0.008 - p.y * 0.005)) + ${f(SHOAL.reef)} * headsAt(p); }
/* how much of the Drum's wall is met from a place, looking along r: for the sea to give back */
float wallOn(vec2 p, vec3 r){ vec2 e = vec2(${f(1 / WATERS.drum.rx)}, ${f(1 / WATERS.drum.rz)}), d = normalize(r.xz + 1e-5) * e, o = (p - vec2(${f(WATERS.drum.x)}, ${f(WATERS.drum.z)})) * e; float A = dot(d, d), B = dot(o, d); return step(B, 0.0) * smoothstep(1.1, 0.8, sqrt(max(dot(o, o) - B * B / A, 0.0))) * smoothstep(2300.0, 1300.0, -B / A * r.y / max(length(r.xz), 1e-4)); }
/* the sand and the reef, as they are in the air: a, how much of it is reef */
vec4 bedInk(vec2 p, sampler2D tex){
  vec3 a = texture2D(tex, p * 0.019).rgb, b = texture2D(tex, p * 0.11).rgb; float h = headsAt(p), r = smoothstep(0.12, 0.5, h + (a.r - 0.5) * 0.7 + (b.g - 0.5) * 0.35), rip = sin(dot(p, vec2(0.9, 1.5)) + 5.0 * a.g + 2.0 * b.r);
  vec3 sand = vec3(0.74, 0.66, 0.48) * (0.9 + 0.08 * rip + 0.3 * (a.b - 0.5)), weed = mix(vec3(0.11, 0.1, 0.035), vec3(0.34, 0.21, 0.09), smoothstep(0.4, 0.65, b.b)); weed = mix(weed, vec3(0.42, 0.34, 0.26), smoothstep(0.6, 0.72, texture2D(tex, p * 0.27).g) * 0.7);
  float grass = smoothstep(0.56, 0.64, texture2D(tex, p * 0.0052 + 0.3).g + (a.r - 0.5) * 0.25 + (b.g - 0.5) * 0.12) * 0.72; sand = mix(sand, vec3(0.13, 0.2, 0.07) * (0.7 + 0.6 * b.r), grass);
  return vec4(mix(sand, weed, r), r);
}
/* broken ice: how far inside its own plate a place is, 0 at the crack, and the plate's own number */
vec2 plate(vec2 p){
  vec2 i = floor(p), q = p - i; float a = 9.0, b = 9.0, id = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = vec2(float(x), float(y)), k = i + c; vec2 h = fract(sin(vec2(dot(k, vec2(127.1, 311.7)), dot(k, vec2(269.5, 183.3)))) * 43758.5453); vec2 d = c + 0.12 + 0.76 * h - q; float l = dot(d, d); if (l < a) { b = a; a = l; id = h.x; } else b = min(b, l); }
  return vec2(sqrt(b) - sqrt(a), id);
}
`;
