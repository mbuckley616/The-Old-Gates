/* global THREE */
// What every world material shares: the uniforms, the fog, the patch that adds them to three's materials.
import { COMING } from '../core/idle.js';
import * as Land from '../world/land.js';
import './bounds.js';   /* a mesh's box, ball and normals, worked out on the bare numbers (Session 3771) */
import { GLOOM_U, GLOOM_HEAD, gloomLights } from './gloom.js';   /* under rock the day does not reach (Session 3443) */
import { LAMP_U, LAMP_HEAD, LAMP_ADD } from './lamplight.js';   /* a city's lamps, by night (Session 3567) */

export const U = {
  uTime: { value: 0 },
  uSunDir: { value: new THREE.Vector3(0.5, 0.7, 0.4).normalize() },
  uSunColor: { value: new THREE.Color(1, 0.95, 0.85) },
  uSkyColor: { value: new THREE.Color(0.4, 0.6, 1) },
  uFogColor: { value: new THREE.Color(0.6, 0.7, 0.85) },
  uFogSun: { value: new THREE.Color(1, 0.85, 0.6) },
  uFogDensity: { value: 0.0005 },
  uFogHeight: { value: new THREE.Vector2(0, 0.012) }, uFogFlat: { value: 0.22 },
  uWind: { value: new THREE.Vector3(0.8, 0.6, 1) },
  uSunk: { value: new THREE.Vector4(0, 0, 0, 0) } /* a mountain's head let down: where it is, how far, and how much of that (world/mark-sunk.js) */,
  uCorrupt: { value: 0 }, uNight: { value: 0 }, uWet: { value: 0 }, uRain: { value: 0 }, uCloud: { value: 0 },
  uPlayer: { value: new THREE.Vector3() },
  uLift: { value: new THREE.Vector4(0, 0, 1, 0) },   // the column of rising air the grass leans round: x, z, radius, and 1 or 0 (game/lifts.js; Session 3388)
  uPull: { value: new THREE.Vector4(0, 0, 1, 0) },   // the grass drawn toward a place, or thrown from it where it is under 0: x, z, how far out, how hard (fx/awaken.js; Session 3826)
  uRime: { value: 0 },   // the rime on your own body and clothes, 0 to 1 (FROST below; game/coldland.js; Session 3988)
  uHigh: { value: 0 }, uNear: { value: 0 }, uYou: { value: new THREE.Vector2() },   // how near the lens a body is seen through (NEAR below): 0, and none is
  uAir: { value: new THREE.Vector4(0, 0, 0, 1) }, uAirGlow: { value: new THREE.Vector4(0, 0, 1, 0) },   // the loaded region's `air` (Ironhaven's; Session 3555): haze that stands at the foot of its mountains, all 0 elsewhere (`applyFog`)
  uRust: { value: 0 }, uHeath: { value: 0 }, uMead: { value: 0 }, uFrost: { value: 0 } /* its `frost`: snow lying down to the shore, dark rock and black sand (the Mark's; Session 4008) */, uTown: { value: new THREE.Vector4(0, 0, 1, 1) },   // the loaded region's `rust` and `heath`: its rock red-brown with iron, its grass broken by heather (Ironhaven's; Session 3530); 0 changes nothing; uTown, its `lawn`: where there is none (Session 3555)   // the loaded region's `high` (world/land.js): how far up its scrub, bare flank and snow begin
  uBurn: { value: new THREE.Vector4(0, 0, 1, 1) }, uBurnK: { value: 0 }, uSmoke: { value: new THREE.Vector4(0, 0, 1, 0) }, uSmokeB: { value: new THREE.Vector4(0, 0, 0, 1) },   // the burned village (world/burned.js; Session 3687): the ground it scorched, and the smoke that lies in it; 0, and nothing is asked
  uStir: { value: new THREE.Vector4(0, 0, 0, 0) }, uStirNear: { value: 0 },   // the great gate stirring (world/act-stir.js; Session 3799): where it is, how far its wave of light has run over the land and how strong it is; and the light that stands before it. 0, and nothing is asked
  uMurk: { value: new THREE.Vector4(0, 0, 1, 0) }, uMurkB: { value: new THREE.Vector4(1, 0, 0, 0) }, uMurkC: { value: new THREE.Color(0, 0, 0) },   // a bank of fog that stands in one place (MURK below; world/fogbank.js; Session 3817); uMurk.w 0, and nothing is asked
  uTrod: { value: new THREE.Vector4(0, 0, 0, 0) },   // the loaded region's `trod` (trodAt below; Session 3770)
  heightTex: { value: null }, normalTex: { value: null }, maskA: { value: null }, maskB: { value: null }, noiseTex: { value: null },
  laidTex: { value: null },   // where a city's paving lies (world/laid.js; Session 3887); none, and nothing is
};

export const HEAD = /* glsl */`
uniform float uTime; uniform vec3 uSunDir; uniform vec3 uSunColor; uniform vec3 uSkyColor; uniform vec3 uWind; uniform float uCorrupt; uniform vec3 uPlayer; uniform vec4 uLift; uniform float uWet; uniform float uRain; uniform float uCloud; uniform float uHigh; uniform float uRust; uniform float uHeath; uniform float uMead; uniform float uFrost; uniform vec4 uTown; uniform vec4 uTrod; uniform vec4 uBurn; uniform float uBurnK;
/* how scorched a place is, 0 to 1: whole in the village's middle, broken into tongues toward its edge (Session 3687) */
float burnAt(vec2 at, float a, float b){ if (uBurnK <= 0.0) return 0.0; float r = length((at - uBurn.xy) * uBurn.zw); return uBurnK * smoothstep(1.0, 0.5, r + (a - 0.5) * 0.7 + (b - 0.5) * 0.75); }
vec2 landUV(vec2 xz){ return (xz + 1025.0) / 2050.0; }
vec2 maskUV(vec2 xz){ return xz / 2048.0 + 0.5; }
// under a column of rising air (uLift): x, how hard the grass is pressed round its ring, nothing at its still middle;
// y, the pale of the swirl that turns in it, the sheen of grass laid over (Session 3388)
vec2 liftRing(vec2 xz){
  if (uLift.w <= 0.0) return vec2(0.0);
  vec2 d = xz - uLift.xy; float ld = length(d) / max(uLift.z, 1.0);
  float ring = uLift.w * smoothstep(0.16, 0.5, ld) * smoothstep(1.1, 0.88, ld);
  float arms = 0.5 + 0.5 * sin(atan(d.y, d.x) * 3.0 + ld * 13.0 - uTime * 0.35);
  return vec2(ring, ring * (0.25 + 0.75 * arms * arms));
}
`;
/* A bank of fog that stands in one round place on the water (Session 3817; world/fogbank.js): a wall seen from outside, and all there is to see from within. It is
   no sheet and no mesh: what of it lies between the eye and a thing is summed along the line of sight, thickest in the middle and thinning to nothing at its edge
   (one less the square of how far out a place is), so there is no edge to come up against. Seen from outside its top and sides are heaped by `heapAt`, and lit where they
   face the sun. uMurk: its middle (x, z), how wide, how thick a metre; uMurkB: how high, how it drifts; uMurkC: its colour. Answers how much of what lies `dist` off it
   hides, and its colour there */
export const MURK = /* glsl */`
uniform vec4 uMurk; uniform vec4 uMurkB; uniform vec3 uMurkC;
float lump(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 a = fract(sin(vec4(0.0, 57.0, 113.0, 170.0) + i.x + i.y * 57.0 + i.z * 113.0) * 43758.5453), b = fract(sin(vec4(1.0, 58.0, 114.0, 171.0) + i.x + i.y * 57.0 + i.z * 113.0) * 43758.5453), c = mix(a, b, f.x); vec2 d = mix(c.xz, c.yw, f.y); return mix(d.x, d.y, f.z); }
float heapAt(vec3 p){ vec3 q = p * vec3(0.016, 0.024, 0.016) + vec3(uMurkB.y, 0.0, uMurkB.z); float a = lump(q), b = lump(q * 2.3 + 3.1), c = lump(q * 5.1 + 7.7); return a * 0.55 + b * 0.29 + c * 0.16; }
vec4 murkOn(vec3 V, float dist, vec3 sun){
  vec3 o = cameraPosition - vec3(uMurk.x, 0.0, uMurk.y), S = vec3(1.0 / uMurk.z, 1.0 / uMurkB.x, 1.0 / uMurk.z), a = o * S, b = V * S;
  float A = dot(b, b), B = dot(a, b), C = dot(a, a) - 1.0, h = B * B - A * C, n = 0.5, off = smoothstep(0.0, 0.5, C); if (h <= 0.0) return vec4(0.0);
  float s = sqrt(h), t0 = max((-B - s) / A, 0.0), t1 = (-B + s) / A; if (t1 <= 0.0 || t0 >= dist) return vec4(0.0);
  float thin = 1.0, rise = 0.0;
  if (off > 0.0) {   /* from outside it is heaped: how near this line comes to the middle of it is moved in and out by the heaps where it goes in */
    vec3 p = o + V * (t0 + 0.35 * s / A); n = heapAt(p); float in_ = h / A;   /* 1 through the middle, 0 at the rim */
    thin = mix(1.0, smoothstep(0.0, 0.16, in_ - (1.0 - n) * 0.62 + 0.14), off);
    rise = (n - heapAt(p + sun * 16.0)) * off;
  }
  t1 = min(t1, dist); float tau = uMurk.w * -(C * (t1 - t0) + B * (t1 * t1 - t0 * t0) + A * (t1 * t1 * t1 - t0 * t0 * t0) / 3.0);
  float k = (1.0 - exp(-pow(max(tau, 0.0), 1.6))) * thin; vec3 c = uMurkC * mix(1.0, 0.8 + 0.34 * n + 1.7 * rise, off);
  return vec4(c, clamp(k, 0.0, 1.0));
}
`;
export const FOG = MURK + /* glsl */`
uniform vec3 uFogColor; uniform vec3 uFogSun; uniform float uFogDensity; uniform vec2 uFogHeight; uniform float uFogFlat; uniform vec4 uAir; uniform vec4 uAirGlow; uniform vec4 uSmoke; uniform vec4 uSmokeB; uniform vec4 uStir; uniform float uStirNear;
/* the great gate's light on whatever it crosses (Session 3799): a front that is sharp before and long behind, thinner the further it has
   run, and what stands about the gate itself. Most of it is the thing's own colour lit up, so a wood stays a wood */
vec3 stirLight(vec3 col, vec3 w){
  float d = length(w.xz - uStir.xy), a = d - uStir.z;
  float f = uStir.w * (a > 0.0 ? exp(-a * a / 160.0) : exp(a / 85.0)) * (0.35 + 0.65 * exp(-d / 700.0)) + uStirNear * exp(-d / 95.0);
  return col * (1.0 + 3.4 * f) + vec3(0.86, 0.92, 0.97) * f * (0.05 + 0.1 * dot(col, vec3(0.3, 0.6, 0.1)));
}
/* smoke lying low in one round place (Session 3687): thick at its foot, a third of it each uSmokeB.w up, worked out along the line of sight between where that enters the round and where it leaves it */
vec3 lowSmoke(vec3 col, vec3 w, vec3 V, float dist){
  vec2 o = cameraPosition.xz - uSmoke.xy; float a = dot(V.xz, V.xz), b = dot(o, V.xz), c = dot(o, o) - uSmoke.z * uSmoke.z, q = b * b - a * c;
  if (q <= 0.0 || a < 1e-5) return col;
  float s = sqrt(q), t0 = max((-b - s) / a, 0.0), t1 = min((-b + s) / a, dist); if (t1 <= t0) return col;
  float h0 = cameraPosition.y - uSmokeB.x - dot(uSmokeB.yz, o), k = (V.y - dot(uSmokeB.yz, V.xz)) / uSmokeB.w, g = 0.0;
  for (int i = 0; i < 6; i++) { float t = t0 + (t1 - t0) * (float(i) + 0.5) / 6.0; vec2 p = o + V.xz * t; float r = length(p) / uSmoke.z;
    float wave = 0.72 + 0.4 * sin(p.x * 0.11 + uTime * 0.13) * sin(p.y * 0.13 - uTime * 0.09) + 0.2 * sin(p.x * 0.31 - p.y * 0.23 + uTime * 0.21);
    g += exp(-max(h0 / uSmokeB.w + k * t, 0.0)) * smoothstep(1.0, 0.45, r) * wave; }
  float amt = 1.0 - exp(-g / 6.0 * (t1 - t0) * uSmoke.w);
  return mix(col, dot(uFogColor, vec3(0.3, 0.55, 0.15)) * vec3(0.99, 0.86, 0.72) + uFogSun * 0.08, min(amt, 0.9));
}
/* Haze that stands at the foot of the mountains behind a city (Session 3555): beyond the line z = uAir.y, thick at the
   height uAir.z and a third of it every uAir.w metres up, uAir.x a metre. Dark stone and slate stood against dark red
   rock with no air between them, and from the Brow the two were one. Only what is far is taken (nothing within 200 m of
   the eye, whole at 700), so one who walks under the cliff sees the cliff. By night it holds the city's own light, about
   uAirGlow.x along the line and uAirGlow.z wide, uAirGlow.w strong. The band is wide enough to have no edge */
vec3 standingAir(vec3 col, vec3 w, vec3 V, float dist, vec3 haze){
  float in0 = uAir.y - w.z, inC = uAir.y - cameraPosition.z;
  if (in0 <= 0.0 && inC <= 0.0) return col;
  float run = in0 > 0.0 && inC > 0.0 ? dist : max(in0, inC) / max(abs(V.z), 0.02);
  float h = max(w.y - uAir.z, 0.0);
  float a = (1.0 - exp(-min(run, 420.0) * uAir.x)) * exp(-h / uAir.w) * smoothstep(200.0, 700.0, dist);
  float gx = (w.x - uAirGlow.x) / uAirGlow.z;
  haze += vec3(1.0, 0.5, 0.2) * uAirGlow.w * exp(-gx * gx) * exp(-h / (uAir.w * 0.55));
  return mix(col, haze, a);
}
vec3 applyFog(vec3 col, vec3 wpos){
  vec3 d = wpos - cameraPosition; float dist = length(d); vec3 V = d / max(dist, 1e-4);
  if (uStir.w + uStirNear > 0.0) col = stirLight(col, wpos);
  float b = uFogHeight.y;
  float c = uFogDensity * exp(clamp(-(cameraPosition.y - uFogHeight.x) * b, -8.0, 8.0));
  float t = b * d.y;
  float f = abs(t) > 1e-3 ? (1.0 - exp(-t)) / t : 1.0;
  float amt = 1.0 - exp(-c * dist * f);
  // a floor of haze that does not thin with height: less of it in mist, which lies low (render/weather.js)
  amt = max(amt, 1.0 - exp(-dist * uFogDensity * uFogFlat));
  float sea = uAirGlow.y > 0.0 ? uAirGlow.y * smoothstep(1500.0, 6000.0, dist) * exp(-max(wpos.y, 0.0) / 90.0) : 0.0; amt = max(amt, sea);   /* a sea's horizon, softened (a region's haze; Session 3697) */
  float s = pow(max(dot(V, uSunDir), 0.0), 5.0);
  vec3 haze = mix(uFogColor, uFogSun, s * 0.7);
  if (sea > 0.0) haze *= mix(vec3(1.0), vec3(1.13, 1.08, 1.04), sea);   /* up to the sky's own colour where they meet: the haze is a little of the zenith's */
  if (uAir.x > 0.0) col = standingAir(col, wpos, V, dist, haze);
  if (uSmoke.w > 0.0) col = lowSmoke(col, wpos, V, dist);
  col = mix(col, haze, clamp(amt, 0.0, 1.0));
  if (uMurk.w > 0.0) { vec4 m = murkOn(V, dist, uSunDir); if (m.a > 0.0) { float far_ = 1.0 - exp(-uFogDensity * length(cameraPosition.xz - uMurk.xy)); col = mix(col, mix(m.rgb, haze, far_ * 0.75), m.a); } }
  return col;
}
`;
// The grass's colour at a place, shared by the ground and the blades so they meet without a seam.
export const GRASS_TINT = /* glsl */`
// no heather in a town's grass: 0 inside the rounded box uTown names (its middle, and one over its half sides), 1 outside
/* 1 on the one floor of a region that feet keep bare though its paint has it as grass (the region's trod: a middle and half sides): Bram's porch; Session 3770 */
float trodAt(vec2 at){ vec2 q = abs(at - uTrod.xy) * uTrod.zw; return uTrod.z > 0.0 ? 1.0 - smoothstep(0.86, 1.08, max(q.x, q.y)) : 0.0; }
/* how far a place is under snow where a region has frost (Session 4008): the noise it lies by, less with every step the ground is steeper and more with every metre it is
   higher; none on the shore. Asked by the ground and by the grass, so that no blade stands in a drift */
float frostAt(float y, float slope, float n1, float n2, float n3){ float up = y + (n2 - 0.5) * 60.0, lie = 0.5 * n2 + 0.3 * n3 + 0.2 * n1; return smoothstep(0.62, 0.34, slope + (n3 - 0.5) * 0.2) * smoothstep(0.6, 0.42, lie - 0.0013 * up + 0.06) * smoothstep(1.5, 5.0, y); }
float heathAt(vec2 at){ vec2 q = (at - uTown.xy) * uTown.zw; q *= q; return smoothstep(0.96, 1.0, dot(q, q)); }
vec3 grassTint(float n1, float n2, vec2 at){
  vec3 g = mix(vec3(0.046,0.088,0.027), vec3(0.078,0.112,0.034), smoothstep(0.3, 0.72, n1));
  g = mix(g, vec3(0.14,0.13,0.05), smoothstep(0.58, 0.86, n2) * 0.4);
  if (uHeath > 0.0) { g = mix(g, vec3(0.105,0.1,0.04), 0.35 * uHeath); g = mix(g, vec3(0.105,0.05,0.075), smoothstep(0.5, 0.8, n1 * 0.55 + n2 * 0.6) * 0.75 * uHeath * heathAt(at)); }   /* heath: the grass paler and drier, and heather in drifts */
  /* a farmed country's pasture (the Gilded Coast's; Session 3758): warmer, and another green every hundred metres or so: cropped pale, clover, a drift of buttercups */
  if (uMead > 0.0) {
    float k = uMead * heathAt(at), a = texture2D(noiseTex, at * 0.0021 + 0.13).g, b = texture2D(noiseTex, at * 0.0047 + 0.57).r;
    vec3 m = mix(vec3(0.088, 0.142, 0.026), vec3(0.128, 0.168, 0.034), smoothstep(0.3, 0.7, n1));
    m = mix(m, vec3(0.04, 0.112, 0.024), smoothstep(0.54, 0.6, a) * 0.85); m = mix(m, vec3(0.225, 0.22, 0.075), smoothstep(0.42, 0.36, a) * 0.8);
    m = mix(m, vec3(0.27, 0.225, 0.028), smoothstep(0.58, 0.68, b) * (0.35 + 0.65 * smoothstep(0.35, 0.6, n2)) * 0.8);
    g = mix(g, m, k);
  }
  if (uFrost > 0.0) g = mix(g, mix(vec3(0.105, 0.09, 0.06), vec3(0.055, 0.052, 0.04), smoothstep(0.35, 0.7, n1)), 0.85 * uFrost);   /* a winter moor: bleached grass, and dark heath in drifts */
  float c = uCorrupt;
  g *= 1.0 - 0.22 * uWet;
  if (uBurnK > 0.0) { float b = burnAt(at, n1, n2); g = mix(g, vec3(0.115, 0.088, 0.04), smoothstep(0.0, 0.3, b)); g = mix(g, mix(vec3(0.026, 0.0225, 0.0185), vec3(0.125, 0.117, 0.107), smoothstep(0.42, 0.72, n2 * 0.7 + n1 * 0.3)), smoothstep(0.25, 0.7, b)); }   /* singed, then black, with grey ash lying in it */
  return mix(g, vec3(dot(g, vec3(0.3,0.5,0.2))) * vec3(0.8,0.78,0.9), c * 0.75);
}
`;
const WPOS = /* glsl */`
vec4 wp_ = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  wp_ = instanceMatrix * wp_;
#endif
vWPos = (modelMatrix * wp_).xyz;
`;

/* A body close against the lens is seen through (Session 3665): while the camera has no room (uNear metres, set by `Cam` in
   actors/player.js; 0 anywhere else, and then nothing is asked), what of a body, its clothes or what it carries lies nearer than
   that is drawn in a fine weave, so you look through your own shoulders and see where your feet stand. The weave is as open at
   the back of a head as at its front, so a dot shows the outside of you or what is beyond you: when it was more open the
   nearer, one's own eyes and mouth were seen through the back of the head (Session 3684).
   It is in these materials from the start, so nothing is compiled when it first happens.
   What is yours is asked by itself (Session 3923): `uYou` is how far from the lens it is let through (x, metres) and how openly (y, 0 to 1), set by
   `Cam` from where the eye really stands off you, and `uOwn` says that a material is of your own body, your things or your horse (`yours`, below). uNear is for
   everybody else, as it was. A dot asks one number of a face and of the back behind it, so a hole goes right through whatever the openness */
const NEAR = new Set(['body', 'metal', 'dull', 'cape', 'cape-map', 'cape-cut', 'cloak-yoke', 'script', 'thing', 'scabbard']);
const NEAR_HEAD = 'uniform float uNear; uniform vec2 uYou; uniform float uOwn; uniform float uRime; uniform sampler2D rimeTex; varying vec3 vRime;\n', nearCut = (both) => /* glsl */`
{ float reach_ = uOwn > 0.5 ? uYou.x : uNear, nd_ = length(vViewPosition);
  if (reach_ > 0.0 && nd_ < reach_) {
    float dot_ = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))), open_ = uOwn > 0.5 ? uYou.y : 1.0;
    ${both ? 'if (!gl_FrontFacing) { if (uOwn < 0.5 || dot_ > 1.0 - 0.7 * open_) discard; } else   /* and never the inside of its far half (Session 3784) */' : ''}
    if (dot_ > 1.0 - 0.7 * open_ * (1.0 - smoothstep(reach_ * 0.8, reach_, nd_))) discard; } }
`;
/* Rime on one who is cold: on what faces up and along the edges first, in the grain of the cloth and not of the world, so it goes with the body. Asked of your own materials
   alone, and of them only while there is any */
const FROST = /* glsl */`
if (uOwn > 0.5 && uRime > 0.0) { float up_ = dot(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), rim_ = 1.0 - abs(dot(normal, normalize(vViewPosition)));
  float n_ = texture2D(rimeTex, vRime.xy * 0.9 + vRime.z * 0.7).r * 0.6 + texture2D(rimeTex, vRime.zy * 3.7 + vRime.x * 2.1).g * 0.4;
  float on_ = smoothstep(1.0 - uRime * 0.85, 1.25 - uRime * 0.6, 0.45 * n_ + 0.35 * max(up_, 0.0) + 0.45 * rim_ * rim_ + 0.12);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.86, 0.94), on_ * 0.82); }
`;
/* What is under `root` is the player's own, or (`on` false) no longer is. A body's materials are its own and are told so. A thing that is held or carried is drawn
   in the one its whole kind shares, an enemy's with it: yours takes a copy, which runs the same program and compiles nothing */
const SHARED = new Set(['metal', 'dull', 'thing', 'scabbard']), copies = new WeakMap();
const copied = (mat) => {
  let c = copies.get(mat); if (c) return c; const u = mat.userData; mat.userData = {}; c = mat.clone(); c.userData = mat.userData = u;
  c.own = { value: 1 }; c.customProgramCacheKey = mat.customProgramCacheKey; c.onBeforeCompile = (sh) => { mat.onBeforeCompile(sh); sh.uniforms.uOwn = c.own; };
  copies.set(mat, c); copies.set(c, c); return c;
};
export function yours(root, on = true) { root.traverse((o) => { const m = o.material; if (!m || !m.own) return; if (m.sharedKind) { if (on) o.material = copied(m); } else m.own.value = on ? 1 : 0; }); }
/* Both sides of every face (Session 3784; Michael, 27 Dec 2026: "a LOT of instances of meshes being invisible from one side").
   A face used to be drawn from its front alone, so whatever was not closed all round (an awning, a roof's underside, the back of
   a wall) was seen through from behind. Now what `lambert` makes is drawn from both sides unless its maker names a side, its
   light falling on the side that is looked at. What this keeps as it was:
   - of two faces back to back in one plane, as cloths were made, the one that faces the eye is seen: a back is drawn a
     two-thousandth of its distance further off, or the two would flicker in one another;
   - a shadow is cast by the faces it always was (`shadowSide`), and one that falls on a back is asked for on the side looked at;
   - what is closed on every side says so (kit.js, `box`), and its backs are thrown away before they are drawn: nobody sees them, and
     a view that has no room and stands inside a post is not shown the inside of the post;
   - where the view itself has gone through a wall or a banner, by a step, and the player is on its other side, that one face is
     let through as it always was. Asked of the pixel, and only of a back (`THRU`; Session 3856): asked at a face's corners, as it was at first, a
     rounded skin was asked by normals that lean from the eye while the face itself does not, and squares of it near the lens were not drawn */
const BOTH = /* glsl */`
#ifdef DOUBLE_SIDED
{ vec3 face_ = normalize(transformedNormal); float back_ = dot(face_, mvPosition.xyz);
  if (back_ > 0.0) gl_Position.z -= projectionMatrix[3][2] * 0.0005;
#ifdef USE_SKINNING
  if (back_ > 0.2 * length(mvPosition.xyz))
#else
  if (back_ > 0.0)
#endif
    transformedNormal = -transformedNormal; }
#endif
`;
/* by the plane of the face this pixel is of: the eye is less than 0.7 m from it, and the player on its other side. (Never of a body that bends) */
const THRU = /* glsl */`
/*THRU*/ if (!gl_FrontFacing) { vec3 n_ = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); if (abs(dot(n_, vViewPosition)) < 0.7 && dot(n_, vViewPosition) * dot(n_, (viewMatrix * vec4(uPlayer + vec3(0.0, 1.2, 0.0), 1.0)).xyz + vViewPosition) < 0.0) discard; }
`;
/* `&sides=one` on a link draws them from the front alone, as it was before Session 3784, to feel on a graphics card what the backs cost. To turn it down for good: `ONE = true` */
const ONE = new URLSearchParams(location.search).get('sides') === 'one';
export const bothSides = (mat) => { if (ONE) return mat; mat.side = THREE.DoubleSide; mat.shadowSide = THREE.BackSide; mat.forceSinglePass = true; return mat; };
/* and who is never asked it: whatever is drawn in many copies (trees, crowns, rocks, birds), and these, the widest things built. None is a thin wall one could stand behind, and
   a `discard` in a material stops a graphics card writing depth early for all of it, which costs most where most of the screen is (the land, the grass and the leaves name their own side, and were never asked).
   `&thru=off` on a link leaves it out of everything, to feel on a graphics card what the rest of it costs */
const WIDE = new Set(['treelo', 'gardens-green', 'coastpave', 'sea:isle']), NO_THRU = new URLSearchParams(location.search).get('thru') === 'off';
let keyN = 0;
// Adds the shared uniforms, a world position and the fog to one of three's lit materials, with hooks for more.
//   vpars/vnormal/vmain: vertex declarations; after the normal is begun; after `transformed` is begun
//   vlast: after the place on the screen is worked out
//   fpars/fcolor/fnormal/flight/ffinal: fragment declarations; albedo; normal; after lighting (outgoingLight); last
/* a name a material declares that every material has already: its shader does not compile, and what it is on is not drawn at all. The creature in the ice had a `uFrost` of its own when the
   Mark's snow became everybody's, and was gone from the game for an hour with every suite green (Session 4029). `TWICE` holds such a one as it is made, and the three `links` suites ask it */
export const TWICE = []; let taken = null;
const namesIn = (t) => [...(t || '').matchAll(/\b(?:uniform|varying|attribute)\s+(?:(?:high|medium|low)p\s+)?\w+\s+([^;()]+);/g)].flatMap((m) => m[1].split(',').map((n) => n.replace(/\[.*/, '').trim()));
function twice(o, near) {
  if (!taken) taken = { v: new Set([...namesIn(HEAD), 'vWPos']), f: new Set([...namesIn(HEAD + GLOOM_HEAD + LAMP_HEAD + FOG), 'vWPos']), near: new Set(namesIn(NEAR_HEAD)) };
  for (const [t, had] of [[o.vpars, taken.v], [o.fpars, taken.f]]) for (const n of namesIn(t)) if (had.has(n) || (near && taken.near.has(n))) TWICE.push((o.key || 'a material') + ': ' + n);
}
export function patch(mat, o = {}) {
  const both = mat.side === THREE.DoubleSide && mat.shadowSide === THREE.BackSide, key = 'og' + (o.key || keyN++) + (both ? ':2' : '');
  const turned = (t) => (both && t ? t.replace(/normalize\(vWN\)(?! \* \(gl_FrontFacing)/g, '(gl_FrontFacing ? normalize(vWN) : -normalize(vWN))') : t || '');   /* what a surface is drawn by is the side looked at */
  mat.customProgramCacheKey = () => key; const near = NEAR.has(o.key); twice(o, near); if (near) { mat.own = { value: 0 }; mat.sharedKind = SHARED.has(o.key); }
  mat.onBeforeCompile = (sh) => {
    for (const k in U) sh.uniforms[k] = U[k];
    for (const k in GLOOM_U) sh.uniforms[k] = GLOOM_U[k];
    for (const k in LAMP_U) sh.uniforms[k] = LAMP_U[k];
    if (near) { sh.uniforms.uOwn = mat.own; sh.uniforms.rimeTex = U.noiseTex; } if (o.uniforms) Object.assign(sh.uniforms, o.uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + HEAD + 'varying vec3 vWPos;\n' + (near ? 'varying vec3 vRime;\n' : '') + (o.vpars || ''))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (o.vnormal || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (near ? 'vRime = position;\n' : '') + (o.vmain || ''))
      .replace('#include <project_vertex>', WPOS + '#include <project_vertex>\n' + (o.vlast || '') + (both ? '\n#define TIED\n' + BOTH : ''));
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + HEAD + 'varying vec3 vWPos;\n' + GLOOM_HEAD + LAMP_HEAD + FOG + (near ? NEAR_HEAD : '') + (o.fpars || ''))
      .replace('#include <lights_fragment_begin>', gloomLights(THREE.ShaderChunk.lights_fragment_begin) + LAMP_ADD)
      .replace('#include <color_fragment>', (both && !sh.skinning && !sh.instancing && !WIDE.has(o.key) && !NO_THRU ? THRU : '') + '#include <color_fragment>\n' + (near ? nearCut(both) : '') + turned(o.fcolor))
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + turned(o.fnormal) + (near ? FROST : ''))
      .replace('#include <opaque_fragment>', turned(o.flight) + '\n#include <opaque_fragment>')
      .replace('#include <fog_fragment>', turned(o.ffinal) + '\ngl_FragColor.rgb = mix(applyFog(gl_FragColor.rgb, vWPos), gl_FragColor.rgb, gloomAt(vWPos, 0.0));');   /* no haze of the day's colour on what lies in the dark (Session 3464) */
  };
  return mat;
}
export const lambert = (opts, o) => { const m = new THREE.MeshLambertMaterial(opts); return patch(opts.side === undefined && !opts.transparent ? bothSides(m) : m, o); };

// A rim of sky light on the edge facing away from the eye: lifts figures and props off the ground behind them.
export const RIM = /* glsl */`
{ vec3 Vr = normalize(vViewPosition); float rim_ = pow(max(1.0 - max(dot(normal, Vr), 0.0), 0.0), 3.0);
  float up_ = dot(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz) * 0.5 + 0.5;
  outgoingLight += uSkyColor * rim_ * RIM_K * (0.3 + 0.7 * up_) * (1.0 - gloomAt(vWPos, up_ * 2.0 - 1.0)); }
`;

function tileNoise(n, period, oct, seed) {
  const out = new Float32Array(n * n);
  const h = (x, y, p, s) => {
    x = ((x % p) + p) % p; y = ((y % p) + p) % p;
    let v = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1442695041);
    v = Math.imul(v ^ (v >>> 13), 1274126177); v ^= v >>> 16;
    return (v >>> 0) / 4294967296;
  };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let s = 0, a = 0.5, f = 1, norm = 0;
    for (let o = 0; o < oct; o++) {
      const p = period * f, x = (i / n) * p, y = (j / n) * p;
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const A = h(xi, yi, p, seed + o), B = h(xi + 1, yi, p, seed + o), C = h(xi, yi + 1, p, seed + o), D = h(xi + 1, yi + 1, p, seed + o);
      s += a * (A + (B - A) * u + (C - A) * v + (A - B - C + D) * u * v); norm += a; a *= 0.5; f *= 2;
    }
    out[j * n + i] = s / norm;
  }
  // stretch to the full range
  let lo = 1, hi = 0; for (const v of out) { if (v < lo) lo = v; if (v > hi) hi = v; }
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo);
  return out;
}

export function buildSharedTextures() {
  const n = 256, data = new Uint8Array(n * n * 4);
  const ch = [tileNoise(n, 4, 5, 1), tileNoise(n, 8, 4, 2), tileNoise(n, 16, 4, 3), tileNoise(n, 32, 3, 4)];
  for (let i = 0; i < n * n; i++) for (let c = 0; c < 4; c++) data[i * 4 + c] = ch[c][i] * 255;
  const noise = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping; noise.magFilter = THREE.LinearFilter; noise.minFilter = THREE.LinearMipmapLinearFilter;
  noise.generateMipmaps = true; noise.needsUpdate = true;
  U.noiseTex.value = noise;
  landTextures();
}
/* the heights and the normals as those textures hold them; and the same for a region one is coming to, kept until it is loaded (core/idle.js, `COMING`; Session 3880) */
let ready = null;
function* landRows(H, hd, nd, N) {
  const toH = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < N; j++) for (let i = (j % 32 || (yield), 0); i < N; i++) {
    const k = j * N + i; hd[k] = toH(H[k]);
    const l = H[j * N + Math.max(i - 1, 0)], r = H[j * N + Math.min(i + 1, N - 1)];
    const u = H[Math.max(j - 1, 0) * N + i], d = H[Math.min(j + 1, N - 1) * N + i];
    const dx = (r - l) / (2 * Land.RES), dz = (d - u) / (2 * Land.RES), len = Math.hypot(dx, 1, dz);
    nd[k * 2] = (-dx / len * 0.5 + 0.5) * 255; nd[k * 2 + 1] = (-dz / len * 0.5 + 0.5) * 255;
  }
}
COMING.push(function* land() { const N = Land.N, H = Land.heightGrid(), q = { H, hd: new Uint16Array(N * N), nd: new Uint8Array(N * N * 2) }; yield* landRows(H, q.hd, q.nd, N); ready = q; });
/* The land's own textures: its heights, its normals and its two masks, read from the grids of the region that is loaded
   (world/land.js). Made once; when another region is loaded the same four are filled again, in place (Session 3331) */
export function landTextures() {
  const N = Land.N, H = Land.heightGrid(), had = U.heightTex.value;
  const hd = had ? had.image.data : new Uint16Array(N * N), nd = had ? U.normalTex.value.image.data : new Uint8Array(N * N * 2);
  U.uHigh.value = Land.region().high || 0; U.uRust.value = Land.region().rust || 0; U.uHeath.value = Land.region().heath || 0; U.uMead.value = Land.region().mead || 0; U.uFrost.value = Land.region().frost || 0; { const t = Land.region().lawn; if (t) U.uTown.value.set(t.x, t.z, 1 / t.hx, 1 / t.hz); else U.uTown.value.set(0, 0, 1, 1); const f = Land.region().trod; if (f) U.uTrod.value.set(f.x, f.z, 1 / f.hx, 1 / f.hz); else U.uTrod.value.set(0, 0, 0, 0); }
  { const a = Land.region().air; if (a) { U.uAir.value.set(a.thick, a.z, a.y, a.tall); U.uAirGlow.value.set(a.glow.x, 0, a.glow.wide, 0); } else { U.uAir.value.set(0, 0, 0, 1); U.uAirGlow.value.set(0, 0, 1, 0); } U.uAirGlow.value.y = Land.region().haze || 0; }
  if (had && ready && ready.H === H) { hd.set(ready.hd); nd.set(ready.nd); } else for (const _ of landRows(H, hd, nd, N));
  ready = null;
  if (had) { U.maskB.value.image.data = Land.maskB;   /* each region's own (world/land.js, `use`) */
    for (const k of ['heightTex', 'normalTex', 'maskA', 'maskB']) U[k].value.needsUpdate = true; return; }
  const ht = new THREE.DataTexture(hd, N, N, THREE.RedFormat, THREE.HalfFloatType);
  ht.magFilter = ht.minFilter = THREE.LinearFilter; ht.needsUpdate = true;
  const nt = new THREE.DataTexture(nd, N, N, THREE.RGFormat);
  nt.magFilter = nt.minFilter = THREE.LinearFilter; nt.needsUpdate = true;
  U.heightTex.value = ht; U.normalTex.value = nt;

  const ma = new THREE.CanvasTexture(Land.maskCanvas);
  ma.flipY = false; ma.minFilter = THREE.LinearMipmapLinearFilter; ma.magFilter = THREE.LinearFilter; ma.generateMipmaps = true; ma.anisotropy = 4;
  const mb = new THREE.DataTexture(Land.maskB, Land.MASKB_N, Land.MASKB_N, THREE.RGBAFormat);
  mb.magFilter = mb.minFilter = THREE.LinearFilter; mb.needsUpdate = true;
  U.maskA.value = ma; U.maskB.value = mb;
}

// Merge geometries that share attributes (position, normal, color[, uv]) into one. Small, so we need no addon.
export function mergeGeos(list) {
  const names = Object.keys(list[0].attributes);
  let nv = 0, ni = 0;
  for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const out = new THREE.BufferGeometry();
  const arrays = {};
  for (const nm of names) arrays[nm] = new Float32Array(nv * list[0].attributes[nm].itemSize);
  const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let vo = 0, io = 0;
  for (const g of list) {
    const c = g.attributes.position.count;
    for (const nm of names) {
      const a = g.attributes[nm];
      if (!a) continue;
      arrays[nm].set(a.array.subarray(0, c * a.itemSize), vo * a.itemSize);
    }
    if (g.index) { for (let i = 0; i < g.index.count; i++) idx[io++] = g.index.array[i] + vo; }
    else { for (let i = 0; i < c; i++) idx[io++] = i + vo; }
    vo += c;
  }
  for (const nm of names) out.setAttribute(nm, new THREE.BufferAttribute(arrays[nm], list[0].attributes[nm].itemSize));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}
// Give a geometry one flat colour (linear), optionally shaded darker toward its foot.
export function paint(geo, hex, opt = {}) {
  const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  const pos = geo.attributes.position;
  let y0 = 1e9, y1 = -1e9;
  if (opt.ao) for (let i = 0; i < n; i++) { const y = pos.getY(i); if (y < y0) y0 = y; if (y > y1) y1 = y; }
  for (let i = 0; i < n; i++) {
    let k = 1;
    if (opt.ao) k = 1 - opt.ao * (1 - (pos.getY(i) - y0) / Math.max(y1 - y0, 1e-3));
    if (opt.jitter) k *= 1 - opt.jitter * Math.random();
    a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}
