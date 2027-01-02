/* global THREE */
// One sheet of water at sea level. Its depth comes from the land's height texture, so shallows, foam and colour need no depth pass.
/* And a region's rivers that run at a height (Session 3340; backlog 4.1): a ribbon laid along each at its own level,
   wider than the water, drawn with the same shader as the sea, which measures depth from the surface it is drawn on
   and so leaves out whatever of the ribbon lies over ground. A river's ripples run down it with its flow, and its
   colour is its own (An Dearg's peat-brown, rust in the shallows: the canon's) */
import { U, HEAD, FOG } from './shared.js';
import { SHIP_HEAD, SHIP_U } from './gloom.js';
import { SWELL, SWELL_U, LAMP_U, STILL, WAVES, MAW, MAW_U, MAW_GL } from '../world/swell.js';
import { WATERS_GL, WATERS_U } from '../world/seawaters.js';   /* the five waters of the wide sea (Session 4173) */

const VERT = /* glsl */`varying vec3 vW;
#ifdef ROUGH
${SWELL}
attribute float cell;
#endif
#ifdef RIVER
attribute vec2 flow; attribute vec3 shallow; attribute vec3 deep; varying vec2 vFlow; varying vec3 vShallow; varying vec3 vDeep;
#endif
#ifdef MAW
${MAW_GL}
#endif
void main(){ vec4 w = modelMatrix * vec4(position, 1.0);
#ifdef MAW
  w.y += mawAt(w.xz);
#endif
#ifdef ROUGH
  /* the open sea (Session 3805): lifted to where the swell is. A wave shorter than the net can carry, far off, is left to the light on it */
  if (uSwell.x > 0.0) { float lee = leeAt(w.xz); for (int i = 0; i < 5; i++) { vec4 q = uWave[i]; float l = 6.2832 / length(q.xy); w.y += lee * q.w * (exp(sin(dot(q.xy, w.xz) - q.z) - 1.0) - 0.46576) * 2.31481 * (1.0 - smoothstep(l * 0.12, l * 0.28, cell)); } }
#endif
  vW = w.xyz;
#ifdef RIVER
  vFlow = flow; vShallow = shallow; vDeep = deep;
#endif
  gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = /* glsl */`
${HEAD}
${FOG}
uniform sampler2D heightTex; uniform sampler2D noiseTex; uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uAway; uniform float uBank; uniform float uNight; uniform vec2 uSea;
uniform float uGleam; varying vec3 vW;
#ifdef ROUGH
${SWELL}
uniform vec4 uLamp; uniform float uLampK;
${WATERS_GL}
#endif
${SHIP_HEAD}
#ifndef ROUGH
#ifndef RIVER
${MAW_GL}
#endif
#endif
#ifdef RIVER
varying vec2 vFlow; varying vec3 vShallow; varying vec3 vDeep;
#endif
vec2 ripple(vec2 xz){
  vec3 a = texture2D(noiseTex, xz * 0.043 + uTime * vec2(0.011, 0.017)).rgb;
  vec3 b = texture2D(noiseTex, xz * 0.127 - uTime * vec2(0.02, 0.008)).rgb;
  vec3 c = texture2D(noiseTex, xz * 0.41 + uTime * vec2(-0.03, 0.025)).rgb;
  return (a.rg - 0.5) * 0.9 + (b.gb - 0.5) * 0.6 + (c.rb - 0.5) * 0.35;
}
void main(){
  vec2 xz = vW.xz, huv = landUV(xz);
  vec2 at = xz + uSea;   /* where it is in the world: a ship at sea is kept near the middle of the numbers, and the ripples stay where they were (game/crossing.js; Session 3789) */
  /* none of it inside the ship, whose lower deck is under it: cut to her side as it is at that height (render/gloom.js; Session 3861) */
  if (uShipK > 0.0 && shipIn((uShipInv * vec4(vW, 1.0)).xyz) > 0.09) discard;
#ifndef ROUGH
#ifndef RIVER
#ifndef MAW
  if (uMawD > 0.0 && distance(xz, uMaw.xy) < uMaw.z - 0.06) discard;   /* the whirl's own sheet is there (Session 4014) */
#endif
#endif
#endif
  float inb = step(0.0, huv.x) * step(huv.x, 1.0) * step(0.0, huv.y) * step(huv.y, 1.0);
#ifdef ROUGH
  float ground = -24.0;
#else
  float ground = mix(-24.0, texture2D(heightTex, huv).r, inb) - vW.y;   // under the surface drawn, the sea's or a river's
#endif
  if (ground > 0.06) discard;
  float depth = max(-ground, 0.0);
#ifdef RIVER
  // carried down the river: two layers, each slid with the flow for half a cycle and faded out as the other comes in
  float ph0 = fract(uTime * 0.25), ph1 = fract(uTime * 0.25 + 0.5), wb = abs(ph0 - 0.5) * 2.0;
  vec2 o0 = vFlow * ph0 * 4.0, o1 = vFlow * ph1 * 4.0;
  vec2 dn = mix(ripple(xz - o0), ripple(xz - o1 + 17.0), wb) * 0.6;
#else
#ifdef ROUGH
  /* the wide drift of the bay's ripples would hide the waves: only the small ones ride on them */
  vec2 dn = (texture2D(noiseTex, at * 0.127 - uTime * vec2(0.02, 0.008)).gb - 0.5) * 0.4 + (texture2D(noiseTex, at * 0.41 + uTime * vec2(-0.03, 0.025)).rb - 0.5) * 0.45; dn = mix(ripple(at) * 0.7, dn, min(1.0, uSwell.x * 2.0));
#else
  vec2 dn = ripple(at) * 0.7;   // a little calmer: the full turn swung the sky's white across the bay in blotches (Session 3531)
#endif
#endif
  float dist = length(vW - cameraPosition);
#ifdef MAW
  /* a whirl (Session 4014; world/mark-shore-whirl.js): what is on it is carried round, faster the nearer the throat, so it is drawn out into streaks by itself. Two layers, as a river's: each
     turned with the stream for some seconds and faded out as the other comes in. band: arms of foam winding down into it */
  vec2 mc = xz - uMaw.xy; float mr = max(length(mc), 1.0), mt = mawIn(xz), turn = uMaw.z / mr * (0.05 + 0.3 * mt * mt), fz = 0.0, fw = 0.0; vec2 mn = vec2(0.0);
  for (int k = 0; k < 2; k++) { float ph = fract(uTime * 0.21 + 0.5 * float(k)), w = 1.0 - abs(ph * 2.0 - 1.0), a = turn * (ph - 0.5) * 3.2; vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * mc * (1.0 + 0.05 * (ph - 0.5) * mt) + 31.0 * float(k);
    fz += w * (0.6 * texture2D(noiseTex, q * 0.041).a + 0.4 * texture2D(noiseTex, q * 0.17).b); fw += w * texture2D(noiseTex, q * 0.43).g; mn += w * (texture2D(noiseTex, q * 0.15).gb - 0.5); }
  float ang = atan(-mc.y, mc.x), wind = log(mr), band = 0.5 + 0.5 * sin(3.0 * (ang + wind * 2.3) - uTime * 0.9 + 5.0 * (fz - 0.5)), thin = 0.5 + 0.5 * sin(8.0 * (ang + wind * 3.0) - uTime * 2.1 + 8.0 * (fw - 0.5));
  dn = mix(dn, mn * 1.5 + 0.35 * (band - 0.5) * mc / mr, smoothstep(0.02, 0.25, mt));
#endif
  // rain (render/weather.js): rings spreading where drops land, near the eye only
  if (uRain > 0.0 && dist < 60.0) {
    for (int k = 0; k < 2; k++) {
      vec2 q = xz * (k == 0 ? 1.7 : 2.9) + float(k) * 0.37, cell = floor(q), f = fract(q) - 0.5;
      float ph = fract(sin(dot(cell, vec2(12.9898, 78.233)) + float(k) * 3.1) * 43758.5453);
      vec2 jit = (vec2(fract(ph * 17.3), fract(ph * 31.7)) - 0.5) * 0.5; f -= jit;
      float r = fract(uTime * 1.1 + ph), l = length(f);
      float w = sin(clamp((l - r * 0.42) * 40.0, -3.1416, 3.1416)) * smoothstep(0.06, 0.0, abs(l - r * 0.42)) * (1.0 - r);
      dn += (f / max(l, 1e-3)) * w * 0.9 * uRain * smoothstep(60.0, 20.0, dist);
    }
  }
#ifdef ROUGH
  /* which of the five waters this is, by its place in the world (world/seawaters.js; Session 4173): all nothing in the sea between them, which is as it was */
  float wn = (texture2D(noiseTex, at * 0.00021).r - 0.5) * 0.9 + (texture2D(noiseTex, at * 0.0013).g - 0.5) * 0.3, wG = inGreen(at, wn), wB = inBlue(at, wn), wD = inDrum(at, wn), wH = inHush(at, wn), wF = inFloes(at, wn);
  dn *= 1.0 - 0.82 * wH - 0.3 * wF;
#endif
  vec3 N = normalize(vec3(dn.x, 2.2 + dist * 0.01, dn.y));
#ifdef MAW
  { float s = 2.0 * uMawD * mt / (uMaw.z - uMaw.w) * step(uMaw.w, mr); N = normalize(vec3(N.x / N.y - mc.x / mr * s, 1.0, N.z / N.y - mc.y / mr * s)); }   /* and it lies on the slope of it */
#endif
#ifdef ROUGH
  /* the swell's own slope, from the waves themselves and not from the net they are drawn on; top, how near a point is to being a crest upon a crest */
  float top = 0.0, high = 0.0, face = 0.0, lee = leeAt(xz);
  if (uSwell.x > 0.0) {
    vec2 sl = vec2(0.0); float set = 0.25 + 1.5 * smoothstep(0.3, 0.72, texture2D(noiseTex, at * 0.0043 + uTime * vec2(0.0012, 0.0009)).g);   /* the short ones run in sets, or they are corduroy to the horizon */
    for (int i = 0; i < 5; i++) { vec4 q = uWave[i]; float a = dot(q.xy, xz) - q.z, e = exp(sin(a) - 1.0), see = 1.0 - smoothstep(0.12, 0.42, fwidth(dot(q.xy, xz)) / 6.2832); sl += q.xy * (q.w * 2.31481 * e * cos(a)) * see * (i > 1 ? set : 1.0); float c = (e - 0.46576) * 2.31481; top += c * (i == 0 ? 0.42 : i == 1 ? 0.3 : i == 2 ? 0.34 : i == 3 ? 0.26 : 0.16) * mix(0.35, 1.0, see); high += c * q.w; }
    sl *= 1.5 * lee; top *= lee; high *= lee; face = -dot(sl, normalize(cameraPosition.xz - xz + 1e-4));   /* (over 0: a slope that looks at the eye) */ N = normalize(vec3(N.x / N.y * (1.0 + 0.5 * uSwell.y) - sl.x, 1.0, N.z / N.y * (1.0 + 0.5 * uSwell.y) - sl.y));
  }
#endif
  vec3 V = normalize(cameraPosition - vW);
  float fres = 0.025 + 0.975 * pow(max(1.0 - max(dot(N, V), 0.0), 0.0), 5.0);
  vec3 R = reflect(-V, N); R.y = abs(R.y);
  /* in a region with a light of its own the low sky away from the sun has its own colour (render/sky.js, away): the water gives back that one, and meets it
     at the horizon, or an evening's sea to the east was a mauve slab with a hard edge under a blue sky (Session 3758) */
  vec3 low = mix(uHorizon, mix(uAway, uHorizon, smoothstep(-0.75, 0.75, dot(normalize(-V.xz + 1e-5), normalize(uSunDir.xz + 1e-5)))), uBank);
  vec3 sky = mix(low, uZenith, pow(clamp(R.y, 0.0, 1.0), 0.45));
  vec3 lit = uSkyColor * 1.1 + uSunColor * max(uSunDir.y, 0.0) * 0.28;
#ifdef RIVER
  vec3 body = mix(vShallow, vDeep, 1.0 - exp(-depth * 2.2)) * lit;
#else
  /* the vale's water, toned down from a turquoise and a bright blue that read as glass beside the Deepwood's (his note,
     24 Dec 2026: "really fake and almost frutiger-aero style"; Session 3531): a greyer green in the shallows, a deep
     blue-green, and the deep reached sooner, so a river or the bay is not a band of cyan */
  vec3 body = mix(vec3(0.085, 0.235, 0.215), vec3(0.016, 0.06, 0.085), 1.0 - exp(-depth * 0.7)) * lit;
#endif
#ifdef ROUGH
  /* thin at the top, a crest lets the light through, greener; a trough is darker */
  body = mix(body, vec3(0.045, 0.16, 0.15) * lit, clamp(high * 0.2 + face * 0.6, 0.0, 0.6) * uSwell.x) * (1.0 + clamp(high * 0.14, -0.35, 0.3));
  float thinK = clamp(high * 0.16 + face * 0.7, 0.0, 1.0);
  if (wB > 0.0) body = mix(body, mix(vec3(0.0035, 0.021, 0.088), vec3(0.012, 0.13, 0.25), thinK * 0.75) * lit * (1.0 + clamp(high * 0.1, -0.35, 0.3)), wB);
  if (wD > 0.0) body = mix(body, mix(vec3(0.012, 0.023, 0.027), vec3(0.045, 0.1, 0.09), thinK * 0.8) * lit, wD);
  if (wH > 0.0) body = mix(body, vec3(0.055, 0.066, 0.068) * lit, wH);
  if (wF > 0.0) body = mix(body, vec3(0.008, 0.045, 0.06) * lit, wF);
  float reef = 0.0;
  if (wG > 0.0) {
    /* down through clear water to the sand (twice, for the reef's heads stand up out of it), with the sun's net moving on it; and the green that so much water is */
    vec3 dv = normalize(vW - cameraPosition), rf = refract(dv, normalize(vec3(N.x * 0.35, N.y, N.z * 0.35)), 0.75); float dn_ = max(-rf.y, 0.2), t = (vW.y - bedAt(at)) / dn_; t = (vW.y - bedAt(at + rf.xz * min(t, 26.0))) / dn_; vec2 b = at + rf.xz * min(t, 30.0); float deepness = vW.y - bedAt(b);
    vec4 ink = bedInk(b, noiseTex); reef = ink.a; float fine_ = 1.0 - smoothstep(120.0, 600.0, dist); float net = pow(max(1.0 - abs(texture2D(noiseTex, b * 0.1 + uTime * vec2(0.012, 0.008)).r - texture2D(noiseTex, b * 0.087 - uTime * vec2(0.009, 0.013)).g) * 4.0, 0.0), 3.0);
    vec3 thru = exp(-vec3(0.15, 0.032, 0.07) * (t * 0.75 + deepness * 0.5)), down = lit * (0.85 + 0.9 * net * fine_ * uSunDir.y * (1.0 - 0.8 * uNight));
    vec3 g = ink.rgb * down * thru + vec3(0.012, 0.15, 0.105) * lit * (1.0 - exp(-0.07 * t)) ; body = mix(body, g, wG);
  }
#endif
  // under cloud the water loses its blue and goes the grey-green of the sky over it (render/weather.js)
  body = mix(body, vec3(dot(body, vec3(0.3, 0.55, 0.15))) * vec3(0.85, 1.0, 0.98), uCloud * 0.55) * (1.0 - uCloud * 0.3);
#ifdef RIVER
  /* brown water under trees and banks gives back less of the sky, and that greyed and warmed toward the water's own
     colour: a blue sky laid at full colour over peat-dark water read violet, streaked where the ripples turned it
     (the critic, 24 Dec 2026; Session 3525) */
  fres *= 0.6; sky = mix(vec3(dot(sky, vec3(0.3, 0.55, 0.15))), sky, 0.7) * vec3(0.86, 0.92, 0.86);
#else
  // the sky the open water gives back is a little greyed and dimmed: at full colour it was a sheet of bright blue (Session 3531)
  fres *= 0.8; sky = mix(vec3(dot(sky, vec3(0.3, 0.55, 0.15))), sky, 0.6) * vec3(0.8, 0.85, 0.84);
#endif
#ifdef ROUGH
  sky = mix(sky, mix(uHorizon, uZenith, 0.3), 0.8 * wH); fres *= 1.0 + 0.25 * wH;   /* (in the Hush it is a sheet of the sky itself) */
  if (uNorth > 0.0) sky += uNorth * vec3(0.03, 0.3, 0.16) * smoothstep(0.02, 0.3, R.y) * (0.5 + texture2D(noiseTex, R.xz * 0.35 + uTime * 0.004).r);
  if (uWall > 0.0) sky *= 1.0 - 0.8 * uWall * wallOn(at, R);
  sky += uFlash * vec3(0.5, 0.56, 0.7);
#endif
  vec3 col = mix(body, sky, fres);
  col += uSunColor * pow(max(dot(R, uSunDir), 0.0), 180.0) * 1.6 * uGleam * (uMurk.w > 0.0 ? smoothstep(0.8, 1.05, length((cameraPosition - vec3(uMurk.x, 0.0, uMurk.y)) / vec3(uMurk.z, uMurkB.x, uMurk.z))) : 1.0);   /* (no sun on it to an eye in the fog that stays: Session 3817) */
#ifdef RIVER
  float fn = mix(texture2D(noiseTex, (xz - o0) * 0.31).a, texture2D(noiseTex, (xz - o1 + 17.0) * 0.31).a, wb);
#else
  float fn = texture2D(noiseTex, at * 0.31 + uTime * vec2(0.02, -0.014)).a;
#endif
  float foam = smoothstep(0.42, 0.0, depth + fn * 0.42 - 0.2 + 0.06 * sin(uTime * 1.4 + at.x * 0.5 + at.y * 0.3));
#ifdef RIVER
  foam *= smoothstep(0.35, 0.75, fn) * 0.6;   // a broken scum at the edge, not a line
#endif
#ifdef ROUGH
  /* white on the crests, where the short waves stand on the long ones: more of it in a wind. A solid lip, broken, and lace behind it */
  if (uSwell.x > 0.0) {
    vec2 run = vec2(dot(at, vec2(-0.6, 0.8)), dot(at, vec2(0.8, 0.6)));   /* along the crests, and across them the way the wind goes */
    float big = texture2D(noiseTex, run * vec2(0.008, 0.016) + uTime * vec2(0.0, -0.008)).r, mid = texture2D(noiseTex, run * vec2(0.022, 0.11) + uTime * vec2(0.004, -0.05)).g, fine = texture2D(noiseTex, at * 0.37 + uTime * vec2(0.03, 0.02)).b;
    float s = top + (big - 0.5) * 0.7 + (mid - 0.5) * 1.1, from = mix(1.2, 0.84, uSwell.y), near = 1.0 - smoothstep(60.0, 420.0, dist);
    float lip = smoothstep(from, from + 0.3, s) * mix(0.75, smoothstep(0.25, 0.6, fine + 0.25 * mid), near), lace = smoothstep(from - 0.45, from + 0.2, s) * smoothstep(0.5, 0.72, fine) * near * 0.45;
    foam = max(foam, clamp(lip + lace, 0.0, 1.0) * uSwell.x * 1.15 * smoothstep(0.32, 0.75, lee) /* none where it is calm: in the fog that stays (Session 3817) */ * (1.0 - wH) * (1.0 - 0.9 * wF) * (1.0 - 0.8 * wG) * (1.0 - 0.45 * wB) * (1.0 + 0.5 * wD));
    /* and where a reef's head comes near the top, a little surf that comes and goes with the swell */
    if (wG > 0.0) { float hd = headsAt(at) + (fine - 0.5) * 0.35, ring = smoothstep(0.62, 0.78, hd) * smoothstep(1.02, 0.84, hd) * smoothstep(0.35, 0.95, 0.5 + 0.5 * sin(uTime * 0.55 + big * 9.0 + high * 1.6)); foam = max(foam, wG * ring * smoothstep(0.42, 0.66, fine * 0.55 + mid * 0.5) * 0.9); }
  }
#endif
#ifdef MAW
  { float in_ = smoothstep(0.02, 0.5, mt), lace = smoothstep(0.42, 0.74, fw * 0.6 + fz * 0.4 + 0.2 * thin * in_);
    foam = max(foam, in_ * (0.9 * smoothstep(0.72, 1.02, band * 0.62 + fz * 0.72) + 0.22 * lace));   /* the arms, and the lace between them */
    foam = max(foam, smoothstep(0.03, 0.09, mt) * smoothstep(0.24, 0.1, mt) * 0.4 * smoothstep(0.4, 0.7, fz));   /* the lip, where it begins to go down: what is seen of it from a ship */
    foam = max(foam, smoothstep(0.93, 1.0, mt) * (0.45 + 0.7 * fw)); foam = clamp(foam, 0.0, 1.0); col *= 1.0 - 0.45 * smoothstep(0.1, 0.9, mt); }
#endif
  col = mix(col, vec3(0.82, 0.88, 0.9) * lit, foam * 0.7);
#ifdef ROUGH
  /* the lighthouse's light on it (Session 3814): the beam's own patch going over the waves, brighter on the faces that look back at the lamp; and the lamp in the water, broken by them */
  if (uLampK > 0.0) {
    vec2 q = xz - uLamp.xy; float l = max(length(q), 1.0), c = abs(dot(q, uLamp.zw)) / l; vec3 to = normalize(vec3(uLamp.x, 38.7, uLamp.y) - vW);
    float beam = smoothstep(0.9965, 0.9998, c) * smoothstep(25.0, 90.0, l) * exp(-l / 900.0), glit = pow(max(dot(R, to), 0.0), 90.0) * exp(-l / 1500.0);
    col += vec3(1.0, 0.72, 0.4) * uLampK * (beam * (0.05 + 0.32 * max(dot(N, to), 0.0) + 0.4 * foam) + glit * (0.5 + 2.2 * beam));
  }
#endif
  float alpha = clamp(0.3 + depth * 1.1 + fres + foam * 0.5, 0.0, 1.0);
#ifdef ROUGH
  if (wF > 0.0) {
    /* the Floes: great plates with black leads between them, and small broken ones in the leads. They draw apart before the ship and lie open behind her, and about one who swims */
    vec3 sl_ = (uShipInv * vec4(vW, 1.0)).xyz; float off = uShipK > 0.0 ? length(vec2(max(abs(sl_.x) - 3.6, 0.0), max(abs(sl_.z) - 13.0, 0.0))) : 1e3, aft = uShipK > 0.0 && sl_.z > 0.0 ? max(abs(sl_.x) - 3.6 - 0.035 * sl_.z, 0.0) + max(sl_.z - 60.0, 0.0) * 0.16 : 1e3; off = min(off, aft); off = min(off, (distance(xz, uPlayer.xz) + max(uPlayer.y - 1.2, 0.0) * 40.0) * 1.4);
    vec2 ip = at + 9.0 * (texture2D(noiseTex, at * 0.011).rg - 0.5) + 2.2 * (texture2D(noiseTex, at * 0.06).gb - 0.5); float px = max(length(fwidth(at)), 0.01), lead = abs(texture2D(noiseTex, at * 0.00085 + 0.4).r - 0.5), open = smoothstep(0.05, 0.015, lead) * 0.8;
    vec2 A = plate(ip / 64.0), B = plate(ip / 9.5 + 7.0), C = plate(ip / 19.0 + 3.0); float far1 = 1.0 - smoothstep(6.0, 40.0, px), far2 = 1.0 - smoothstep(1.0, 7.0, px), by = smoothstep(20.0, 95.0, off);
    float ca = mix(0.95, 0.045, smoothstep(0.1, 0.75, wF)) + open + 0.5 * (1.0 - by), cb = mix(1.0, 0.2, smoothstep(0.0, 0.6, wF)) + 0.35 * open + 0.8 * (1.0 - smoothstep(1.5, 26.0, off)), cc = mix(1.0, 0.14, smoothstep(0.05, 0.7, wF)) + 0.5 * open + 0.7 * (1.0 - smoothstep(8.0, 50.0, off));
    float a1 = smoothstep(ca, ca + 0.03 + px * 0.03, A.x), b1 = smoothstep(cb, cb + 0.1 + px * 0.2, B.x) * step(0.22, B.y), c1 = smoothstep(cc, cc + 0.06 + px * 0.1, C.x);
    float ice = max(a1, max(c1, b1)); ice = mix(clamp(smoothstep(0.05, 0.8, wF) * (1.0 - 0.9 * open), 0.0, 1.0), ice, max(far1, 0.15)) ;
    float rim = (1.0 - smoothstep(ca, ca + 0.11, A.x)) * a1 + (1.0 - a1) * max((1.0 - smoothstep(cc, cc + 0.2, C.x)) * c1, 0.0), sunk_ = max(smoothstep(ca - 0.05, ca, A.x), smoothstep(cb - 0.16, cb, B.x)) * (1.0 - ice) * far2;
    vec3 tx = texture2D(noiseTex, at * 0.021).rgb, ty = texture2D(noiseTex, at * 0.13).rgb; float ridge = smoothstep(0.06, 0.0, abs(tx.g - 0.5 + 0.12 * (ty.r - 0.5))) * far2, drift = (tx.r - 0.5) * 0.9 + (ty.b - 0.5) * 0.35;
    vec2 gs = vec2(texture2D(noiseTex, at * 0.021 + 0.004).r - tx.r, texture2D(noiseTex, at * 0.13 + 0.02).b - ty.b); vec3 iN = normalize(vec3(-gs.x * 5.0 - gs.y * 1.1, 1.0, gs.x * 3.0 + gs.y * 1.3));
    float sunOn = max(dot(iN, uSunDir), 0.0) * 1.15 + 0.16 * max(uSunDir.y, 0.0); vec3 snow = mix(vec3(0.84, 0.89, 0.95), vec3(0.62, 0.78, 0.88), clamp(0.5 - drift + 0.3 * (B.y - 0.5), 0.0, 1.0) * 0.6); snow = mix(snow, vec3(0.3, 0.6, 0.7), 0.55 * rim); snow *= mix(0.92 + 0.14 * A.y, 0.84, (1.0 - a1) * 0.6);
    vec3 iL = snow * (uSkyColor * (1.02 - 0.3 * ridge) + uSunColor * (0.3 * sunOn) + uNorth * vec3(0.01, 0.06, 0.035)); iL += uSunColor * vec3(1.0, 0.95, 0.9) * 0.5 * pow(max(dot(reflect(-V, iN), uSunDir), 0.0), 24.0) * 0.12;
    col = mix(col, col * 0.5 + vec3(0.02, 0.17, 0.2) * lit, sunk_ * 0.75 * wF); col = mix(col, iL, ice); alpha = max(alpha, ice);
  }
#endif
#ifdef ROUGH
  /* over the drowned town it is clear (Session 3818): what lies under it is drawn by its own stuff, already as deep water shows it (world/seatown-live.js), and here is only what the top gives back of the sky */
  float clear = (1.0 - smoothstep(CLEAR, DEEP, distance(xz, uStill))) * step(dist, 1500.0) * smoothstep(0.018, 0.05, V.y);
  if (clear > 0.0) { float a = clamp(fres * 0.85 + foam * 0.6, 0.0, 1.0); vec3 top = sky * fres * 0.85 + uSunColor * pow(max(dot(R, uSunDir), 0.0), 180.0) * 1.6 + vec3(0.82, 0.88, 0.9) * lit * foam * 0.6; float all = mix(alpha, a, clear); col = mix(col * alpha, top, clear) / max(all, 0.004); alpha = all; }
#endif
  col = applyFog(col, vW); if (uBank > 0.0) col = mix(col, mix(low * vec3(0.8, 0.9, 1.0), low, smoothstep(2500.0, 8000.0, dist)), uBank * (1.0 - uNight) * 0.95 * smoothstep(700.0, 5000.0, dist));
  gl_FragColor = vec4(col, alpha);
}`;

export class Water {
  constructor(scene, sky) {
    const u = { uZenith: sky.mat.uniforms.uZenith, uHorizon: sky.mat.uniforms.uHorizon, uAway: sky.mat.uniforms.uAway, uBank: sky.mat.uniforms.uBank, uSea: { value: new THREE.Vector2() }, uGleam: { value: 1 } /* how much of the sun or the moon is seen in it: all, but where the sea has its own light (world/seagarden.js; Session 4190) */, ...MAW_U };
    for (const k in U) u[k] = U[k]; u.uShipInv = SHIP_U.uShipInv; u.uShipK = SHIP_U.uShipK;
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true, depthWrite: false });
    const g = new THREE.PlaneGeometry(16000, 16000, 1, 1); g.rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
    scene.add(this.mesh);
    this.u = u; this.rivers = null;
  }
  /* the sheet of a whirl (`MAW`, world/swell.js; Session 4014): rings from its rim, where it meets the flat sheet, down to its throat. Whoever has one puts it in its own place's group */
  maw() {
    const A = 160, P = [], I = [], R = []; for (let r = MAW.r; r > MAW.bed - 5; r -= r > 34 ? 1.4 : 1) R.push(r); for (const r of R) for (let i = 0; i < A; i++) { const a = i / A * Math.PI * 2; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
    for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < A; i++) { const a = j * A + i, b = j * A + (i + 1) % A; I.push(a, a + A, b, b, a + A, b + A); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, defines: { MAW: 1 }, transparent: true, depthWrite: false, side: THREE.DoubleSide })); o.position.set(MAW.x, 0, MAW.z); o.name = 'water:maw'; o.renderOrder = 5; o.frustumCulled = false; return o;
  }
  /* the open sea's own sheet, that has waves on it (Session 3805; world/swell.js): made when a ship puts to sea, with its shader, so nothing is made on the way. A net of
     rings about the eye, each a twentieth further out than the last, to the horizon */
  rough(post, camera, scene) {
    if (this.sea) return; const P = [0, 0, 0], C = [0.8], I = [], A = 150; let r = 0, n = 0;
    while (r < 8000) { const s = Math.max(0.8, r * 0.05); r += s; for (let i = 0; i < A; i++) { const a = (i + (n & 1) * 0.5) / A * Math.PI * 2; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); C.push(s); } n++; }
    for (let i = 0; i < A; i++) I.push(0, 1 + (i + 1) % A, 1 + i);
    for (let j = 1; j < n; j++) for (let i = 0; i < A; i++) { const a = 1 + (j - 1) * A, b = a + A, k = (i + 1) % A, odd = !(j & 1); /* (the ring within begins half a step round, or this one does) */ if (odd) I.push(a + i, a + k, b + k, a + i, b + k, b + i); else I.push(a + i, a + k, b + i, a + k, b + k, b + i); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('cell', new THREE.Float32BufferAttribute(C, 1)); g.setIndex(I);
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...this.u, ...SWELL_U, ...LAMP_U, ...WATERS_U }, defines: { ROUGH: 1, CLEAR: STILL.clear.toFixed(1), DEEP: STILL.deep.toFixed(1) }, transparent: true, depthWrite: false });
    this.sea = { g, m, flat: this.mesh.geometry }; const o = new THREE.Mesh(g, m); for (const _ of post.warm(o, camera, scene));
  }
  /* the sheet is that one, or the flat one every other place has */
  swell(on) { const s = this.sea; if (!s) return; this.mesh.geometry = on ? s.g : s.flat; this.mesh.material = on ? s.m : this.mat; }
  /* the rivers of the region that is loaded, from its definition's `rivers()`: each a line of points at their level
     ({x, z, y, and `half` where it differs}), how far either side of its middle the ribbon reaches, its flow in metres
     a second and its colours (`shallow`, `deep`; each river its own, carried on the vertices).
     The ribbon hangs under the sea's sheet, so it is shown and hidden with it (game/play.js) */
  region(def) {
    if (this.rivers) { this.mesh.remove(this.rivers); this.rivers.geometry.dispose(); this.rivers.material.dispose(); this.rivers = null; }
    const m = (this.coming && this.coming.of === def && this.coming.mesh) || this.flow(def); this.coming = null; if (m) this.mesh.add((this.rivers = m));
  }
  /* the same for a region made ahead, to be drawn once before it is loaded (world/regions.js, `ahead`; Session 3802) */
  ahead(def) { this.coming = { of: def, mesh: this.flow(def) }; return this.coming.mesh; }
  flow(def) {
    const list = def.rivers ? def.rivers() : null; if (!list || !list.length) return null;
    const pos = [], flow = [], idx = [], sh = [], dp = [];
    for (const r of list) {
      const L = r.line, base = pos.length / 3, cs = new THREE.Color(r.shallow), cd = new THREE.Color(r.deep);   // each river its own colours (Session 3341)
      for (let i = 0; i < L.length; i++) {
        const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], tl = Math.hypot(b.x - a.x, b.z - a.z) || 1, tx = (b.x - a.x) / tl, tz = (b.z - a.z) / tl, p = L[i];
        const hw = p.half || r.half;   // a point may say how wide it is there (the Deepwood brook's pool and gorge)
        pos.push(p.x - tz * hw, p.y, p.z + tx * hw, p.x + tz * hw, p.y, p.z - tx * hw);
        flow.push(tx * r.speed, tz * r.speed, tx * r.speed, tz * r.speed); sh.push(cs.r, cs.g, cs.b, cs.r, cs.g, cs.b); dp.push(cd.r, cd.g, cd.b, cd.r, cd.g, cd.b);
        if (i) { const k = base + i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('flow', new THREE.Float32BufferAttribute(flow, 2));
    g.setAttribute('shallow', new THREE.Float32BufferAttribute(sh, 3)); g.setAttribute('deep', new THREE.Float32BufferAttribute(dp, 3)); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, defines: { RIVER: 1 }, transparent: true, depthWrite: false });
    const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 5; mesh.name = def.id + '-rivers'; return mesh;
  }
}
