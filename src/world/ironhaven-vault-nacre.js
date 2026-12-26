/* global THREE */
/* The Vault of the Tide: what its low rooms, its well and its high gallery are made of (Session 3655). Michael, 26 Dec 2026, of the hall:
   "Stone feels very boring and simple - it should be marble or something more ornate / unique." So none of it is plain stone: a marble
   nearly black, with a green in it; a pale one for what frames it; bronze; and nacre, the inside of a shell, which the fish are let
   into the walls in. A run of salmon goes the way you are to go: along the passage, through the hall of pillars to the second bell,
   and up the well. They wake as the water comes to them (`NACRE.uWake`), and a bell sends one ring of light up the shaft (`uPulse`).

   `Carver` is the mesh builder: sheets laid by a function of two numbers, with smooth normals, and flat faces; each point is of a KIND.
   The water is known here as it is to the hall's own stone (PARS, WETTED and LIGHTED are that stone's). It imports nothing of a room's. */
import { lambert } from '../render/shared.js';
import { VAULT_U, PARS, WETTED, LIGHTED } from './ironhaven-vault-stone.js';

export const K = { DARK: 0, PALE: 1, NACRE: 2, BRONZE: 3, WAVE: 4, FLOOR: 5, TILE: 6, LAMP: 7, WEED: 8, SCRIPT: 9, SCALES: 10, TWIST: 11, WARM: 12, LINE: 13, CARVED: 14, LAKE: 15, EYE: 16 };
/* how awake the nacre is over the water's top; where the bell's ring of light is, and how strong it still is */
export const NACRE = { uWake: { value: 0 }, uPulse: { value: new THREE.Vector2(-99, 0) }, uRoom: { value: -99 } };   /* `uRoom`: how high the water stands in the room behind the flood door (ironhaven-vault-flooddoor.js) */
let mat = null;
/* `pose`: for a thing that turns on a post (x, z, and the cosine and sine of how far): what is drawn on it goes round with it */
export function nacreMaterial(pose = null) {
  if (!pose && mat) return mat; const made = lambert({ vertexColors: true, side: THREE.DoubleSide }, {
    key: pose ? 'vault-nacre-turned' : 'vault-nacre', uniforms: { ...VAULT_U, ...NACRE, ...(pose ? { uPose: { value: pose } } : null) },
    vpars: 'attribute vec2 aSurf; attribute vec2 aBand; varying vec2 vSurf; varying vec3 vWN; varying vec2 vBand;', vnormal: 'vSurf = aSurf; vBand = aBand; vWN = mat3(modelMatrix) * normal;',
    fpars: PARS + (pose ? 'uniform vec4 uPose;' : '') + /* glsl */`
      varying vec2 vBand; uniform float uWake; uniform vec2 uPulse; uniform float uRoom; float vGloss; float vGilt; vec3 vOwn;
      vec3 warpN(vec3 p){ return vec3(texture2D(noiseTex, p.xy * 0.031 + p.z * 0.017).r, texture2D(noiseTex, p.zy * 0.027 + p.x * 0.019).g, texture2D(noiseTex, p.xz * 0.035 + p.y * 0.013).b) - 0.5; }
      float veinN(vec3 p, vec3 d, float f, float w){ float v = abs(sin(dot(p, d) * f)), px = fwidth(dot(p, d) * f) * 0.8; return (1.0 - smoothstep(w * 0.25, w + px, v)) * w / (w + px); }
      /* rows of scales: how far from the edge of the nearest, 0 at its lip */
      vec2 scaleOf; float scaleN(vec2 p){ float r = floor(p.y), f = fract(p.y), x = fract(p.x + 0.5 * mod(r, 2.0)) - 0.5; float a = 1.0 - length(vec2(x, f * 0.72)) / 0.62; vec2 q = vec2(fract(p.x + 0.5 * mod(r + 1.0, 2.0)) - 0.5, (f - 1.0) * 0.72); float b = 1.0 - length(q) / 0.62; scaleOf = a > 0.0 ? vec2(floor(p.x + 0.5 * mod(r, 2.0)), r) : vec2(floor(p.x + 0.5 * mod(r + 1.0, 2.0)), r + 1.0); return a > 0.0 ? a : max(b, 0.0); }
      vec3 shellN(float t){ return 0.5 + 0.5 * cos(6.2832 * (t + vec3(0.02, 0.36, 0.62))); }`,
    fcolor: /* glsl */`{
      vec3 nn = normalize(vWN) * (gl_FrontFacing ? 1.0 : -1.0), wp = vWPos, EV = normalize(cameraPosition - wp); float up = abs(nn.y), kind = floor(vSurf.x + 0.5);
      vec2 tg = length(nn.xz) > 0.01 ? normalize(vec2(-nn.z, nn.x)) : vec2(1.0, 0.0); vec2 uv = up > 0.6 ? wp.xz : vec2(dot(wp.xz, tg), wp.y); bool well = length(wp.xz - vec2(-13.5, 105.5)) < 6.0 && up < 0.6; if (well) uv.x = atan(wp.x + 13.5, -(wp.z - 105.5)) * 5.5;${pose ? ' { vec2 d = wp.xz - uPose.xy; vec3 lp = vec3(d.x * uPose.z - d.y * uPose.w, wp.y, d.x * uPose.w + d.y * uPose.z); vec2 ln = abs(vec2(nn.x * uPose.z - nn.z * uPose.w, nn.x * uPose.w + nn.z * uPose.z)); uv = up > 0.6 ? lp.xz : vec2(ln.x > ln.y ? lp.z : lp.x, lp.y); }' : ''}
      float n1 = texture2D(noiseTex, uv * 0.021).r, n2 = texture2D(noiseTex, uv * 0.17).g, n3 = texture2D(noiseTex, uv * 0.9).b;
      vec3 w1 = warpN(wp * 1.6), w2 = warpN(wp * 5.3 + 11.0), q = wp * 1.7 + w1 * 9.0 + w2 * 1.6; float cloud = clamp(0.5 + w1.x * 1.3 + w2.y * 0.6, 0.0, 1.0);
      float broad = veinN(q, vec3(0.31, 0.52, 0.22), 0.62, 0.3) * smoothstep(0.3, 0.75, cloud + 0.2), fine = veinN(q + w2 * 2.2, vec3(-0.42, 0.66, 0.35), 1.25, 0.06) * smoothstep(0.3, 0.6, n1 + 0.1);
      vec3 pale = mix(vec3(0.56, 0.60, 0.55), vec3(0.80, 0.80, 0.73), cloud); pale = mix(pale, vec3(0.30, 0.38, 0.36), broad * 0.5); pale = mix(pale, vec3(0.15, 0.22, 0.22), fine * 0.6);
      vec3 dark = mix(vec3(0.070, 0.112, 0.118), vec3(0.135, 0.205, 0.200), cloud); dark = mix(dark, vec3(0.22, 0.36, 0.33), broad * 0.45); dark = mix(dark, vec3(0.62, 0.72, 0.66), fine * 0.75);
      vec3 bronze = mix(vec3(0.20, 0.36, 0.29), vec3(0.42, 0.29, 0.13), smoothstep(0.42, 0.66, n2 * 0.6 + n3 * 0.45)), m = dark; vGloss = 1.0; vGilt = 0.0; vOwn = vec3(0.0); float wakes = 0.0;
      /* nacre: its colour is the way it is looked at */
      float turn = dot(nn, EV) * 1.15 + w2.x * 1.1 + w1.y * 0.8 + wp.y * 0.03; vec3 shell = mix(vec3(0.54, 0.63, 0.61), shellN(turn) * vec3(0.8, 0.95, 0.95), vBand.x < -0.5 && kind == 2.0 ? 0.12 : 0.28);
      if (kind == 1.0) m = pale;
      if (vSurf.y > 0.5) {   /* laid in great polished slabs */
        vec2 sz = up > 0.6 ? vec2(3.0, 3.0) : vec2(2.88, 1.45); vec2 s = uv / sz; s.x += floor(s.y) * 0.5; vec2 f = fract(s); float px = max(fwidth(s.x), fwidth(s.y)); px = px > 0.4 ? 0.0 : px; float w = max(0.008, px * 0.9), k = clamp(0.014 / w, 0.2, 1.0), j = smoothstep(0.0, w, f.x) * smoothstep(1.0, 1.0 - w, f.x) * smoothstep(0.0, w * 2.0, f.y) * smoothstep(1.0, 1.0 - w * 2.0, f.y); m *= mix(1.0 - 0.6 * k, 1.0, j) * (0.8 + 0.42 * texture2D(noiseTex, floor(s) * 0.0731 + 0.37).a);
      }
      if (kind == 2.0) { m = shell; if (vBand.x > -0.5) { float px = max(fwidth(vBand.x), fwidth(vBand.y)), e = scaleN(vBand); m *= mix(0.8, 0.55 + 0.62 * smoothstep(0.0, 0.5, e), 1.0 - smoothstep(0.2, 0.7, px)); float back = smoothstep(4.6, 8.2, vBand.y); m = mix(m, m * vec3(0.20, 0.32, 0.34), back * 0.85); m *= 1.0 - 0.6 * back * step(0.66, texture2D(noiseTex, vBand * 0.061).r) * (1.0 - smoothstep(0.2, 0.7, px)); } else m *= 0.72 + 0.4 * abs(fract(vBand.y * 5.0) - 0.5) * 2.0; wakes = 1.0; }
      if (kind == 3.0) { m = bronze; vGilt = smoothstep(0.55, 0.7, n2 * 0.6 + n3 * 0.45) * 0.8; }
      if (kind == 4.0) {   /* a band of running waves, nacre let into the dark, between two beads of bronze */
        float v = vBand.y, u = vBand.x, px = max(fwidth(v), fwidth(u) * 0.6) + 1e-4, fu = fract(u) - 0.5, r = length(vec2(fu, (v - 0.46) * 0.95)), an = atan(v - 0.46, fu), curl = abs(fract(r * 3.6 - an / 6.2832) - 0.5) * 2.0;
        float wave = smoothstep(0.42 + px * 2.0, 0.42 - px * 2.0, r) * smoothstep(0.5 - px * 5.0, 0.5 + px * 5.0, curl), bead = smoothstep(0.07 + px, 0.07, abs(v - 0.94)) + smoothstep(0.07 + px, 0.07, abs(v - 0.06)); wave = clamp(wave + smoothstep(0.2 + px, 0.2, v), 0.0, 1.0);
        m = mix(dark * 0.55, shell * 0.92, wave); m = mix(m, bronze * 1.15, clamp(bead, 0.0, 1.0)); vGilt = clamp(bead, 0.0, 1.0) * 0.7; wakes = wave * 0.8 * (1.0 - clamp(bead, 0.0, 1.0));
      }
      if (kind == 5.0) {   /* underfoot: lozenges, dark and darker, a small pale one where four meet, worn dull along the way */
        vec2 s = vec2(wp.x + wp.z, wp.x - wp.z) / 2.4, f = fract(s), c = floor(s); float px = max(fwidth(s.x), fwidth(s.y)), w = max(0.012, px * 0.9), j = smoothstep(0.0, w, f.x) * smoothstep(1.0, 1.0 - w, f.x) * smoothstep(0.0, w, f.y) * smoothstep(1.0, 1.0 - w, f.y), odd = mod(c.x + c.y, 2.0);
        m = mix(dark * 0.8, mix(dark, pale, 0.42), odd) * (0.82 + 0.36 * texture2D(noiseTex, c * 0.0731 + 0.37).a); vec2 e = abs(fract(s + 0.5) - 0.5); float d = max(e.x, e.y); m = mix(m, pale * 0.8, smoothstep(0.13 + px, 0.13 - px, d)); m *= mix(0.6, 1.0, max(j, smoothstep(0.13 + px, 0.13 - px, d))); vGloss = 0.6;
      }
      if (kind == 6.0) {   /* a ceiling of small glazed tiles, blue going green, a bright one here and there */
        vec2 s = vBand * 5.0, c = floor(s), f = fract(s); float px = max(fwidth(s.x), fwidth(s.y)), t = texture2D(noiseTex, c * 0.0371 + 0.13).a, t2 = texture2D(noiseTex, c * 0.0913 + 0.57).r, near = 1.0 - smoothstep(0.35, 1.1, px); float j = smoothstep(0.0, 0.1, f.x) * smoothstep(1.0, 0.9, f.x) * smoothstep(0.0, 0.1, f.y) * smoothstep(1.0, 0.9, f.y);
        m = mix(vec3(0.020, 0.075, 0.125), vec3(0.045, 0.19, 0.205), clamp(n1 * 0.8 + t * 0.4, 0.0, 1.0)); m *= mix(1.0, (0.65 + 0.7 * t) * mix(0.55, 1.0, j), near); float star = step(0.80, t2) * step(0.52, t); m = mix(m, shell, star * near * j); m = mix(m, vec3(0.16, 0.24, 0.24), (1.0 - near) * 0.05); vGloss = 1.3;
      }
      if (kind == 7.0) { m = vec3(0.3, 0.5, 0.46); vOwn = vec3(0.36, 0.86, 0.74) * (0.85 + 0.1 * sin(uTime * 0.7 + wp.x)); vGloss = 0.0; }
      if (kind == 12.0) { m = vec3(0.6, 0.4, 0.2); vOwn = vec3(1.0, 0.56, 0.2) * (0.95 + 0.05 * sin(uTime * 5.0 + wp.x * 3.0)); vGloss = 0.0; }
      if (kind == 8.0) { m = mix(vec3(0.035, 0.085, 0.045), vec3(0.09, 0.17, 0.07), n3); vGloss = 0.4; }
      if (kind == 9.0) {   /* the gate's own writing, in water's colour */
        vec2 g = vBand * vec2(2.6, 1.0), gc = floor(g), gf = fract(g); float r = texture2D(noiseTex, gc * 0.137 + 0.21).r, r2 = texture2D(noiseTex, gc * 0.071 + 0.5).g, gl = step(0.18, gf.x) * step(gf.x, 0.82) * step(0.16, gf.y) * step(gf.y, 0.84) * step(0.2, r); gl *= step(0.5, fract(r * 7.0 + gf.y * (1.0 + floor(r2 * 3.0)))) + step(abs(gf.x - 0.5), 0.08) * step(0.4, r2);
        m = dark * 0.5; vOwn = vec3(0.34, 0.92, 0.78) * (0.10 + 0.62 * min(gl, 1.0)) * (0.8 + 0.2 * sin(uTime * 0.6 + wp.x * 0.3 + wp.y * 0.13));
      }
      if (kind == 10.0) { float px = max(fwidth(vBand.x), fwidth(vBand.y)), e = scaleN(vBand), near = 1.0 - smoothstep(0.2, 0.7, px); float lip = smoothstep(0.0, 0.22, e), some = step(0.74, texture2D(noiseTex, scaleOf * 0.0831).g); m = mix(m * mix(0.8, 0.42 + 0.85 * smoothstep(0.0, 0.6, e), near), shell * lip, some * near * 0.75 * step(0.02, e)); wakes = some * near * 0.5; }
      if (kind == 11.0) { float t = fract(vBand.x + vBand.y), px = fwidth(vBand.x + vBand.y), g = smoothstep(0.0, 0.34, abs(t - 0.5)); m *= 0.45 + 0.75 * g; float fil = smoothstep(0.05 + px, 0.05, min(t, 1.0 - t)); m = mix(m, shell * 0.9, fil * 0.85); wakes = fil * 0.6; }
      if (kind == 14.0) {   /* a fish cut in the stone itself: every scale has a lip and a hollow, and pearl is laid in some; its fins are ribbed */
        vec3 st = mix(dark * 1.9, pale * 0.62, 0.45 + 0.3 * cloud);
        if (vBand.x > -0.5) { float px = max(fwidth(vBand.x), fwidth(vBand.y)), e = scaleN(vBand), near = 1.0 - smoothstep(0.25, 0.8, px), f = fract(vBand.y), ray = 0.88 + 0.12 * sin(vBand.x * 75.0) * (1.0 - smoothstep(0.02, 0.07, px)), pearl = step(0.6, texture2D(noiseTex, scaleOf * 0.0831).g); vec3 sc = mix(st * ray, shell * 0.95, pearl * 0.8) * (0.7 + 0.5 * f); m = mix(st * 0.75, sc * mix(0.22, 1.0, smoothstep(0.02, 0.2 + px, e)) + shell * 0.18 * smoothstep(0.1, 0.2, e) * smoothstep(0.34, 0.24, e), near); m *= mix(1.0, 0.55, smoothstep(5.2, 8.6, vBand.y)); vGloss = 0.8; }
        else { m = st * (0.62 + 0.5 * smoothstep(0.25, 0.6, abs(fract(vBand.y * 6.0) - 0.5) * 2.0)); vGloss = 0.6; }
      }
      if (kind == 15.0) { m = shell; vOwn = vec3(0.30, 0.80, 0.72) * (vBand.x > -0.1 ? 0.85 : 0.35) * (0.72 + 0.28 * sin(wp.z * 1.9 - uTime * 0.8) * sin(wp.z * 0.7 + uTime * 0.45)); vGloss = 0.0; }   /* where the lake's surface is, on the stair down through it */
      if (kind == 16.0) { float a = texture2D(noiseTex, wp.xz * 0.05 + uTime * 0.012).r, b = texture2D(noiseTex, wp.xz * 0.11 - uTime * 0.017).g; m = vec3(0.0); vOwn = (vec3(0.10, 0.26, 0.30) + vec3(0.5, 0.72, 0.72) * pow(max(1.0 - abs(a - b), 0.0), 9.0)) * max(uEye.w, 0.4); vGloss = 0.0; }   /* the lake in the stair's own eye */
      if (nn.y > 0.7 && wp.z < -105.0 && wp.z > -122.0 && wp.y < 92.0) { float a = texture2D(noiseTex, wp.xz * 0.09 + uTime * 0.014).r, b = texture2D(noiseTex, wp.xz * 0.12 - uTime * 0.019).g, bd = length(wp.xz - vec2(0.0, -113.0)); vOwn += vec3(0.22, 0.42, 0.40) * m * (0.5 + 3.0 * pow(max(1.0 - 1.6 * abs(a - b), 0.0), 10.0)) * exp(-bd * bd / 11.0) * max(uEye.w, 0.4); }   /* and what it throws on the landing */
      if (kind == 13.0) { m = shell * 0.8; wakes = 0.7; }
      /* the low rooms keep an old line where water has stood: weed-brown under it, a crust of lime at it, and the dark clean over it */
      if (wp.y < 13.2 && wp.z > 66.0 && kind != 7.0 && kind != 9.0 && !well) { if (nn.y < 0.5) vGloss *= 0.25; float e = wp.y - 8.9 - (n2 - 0.5) * 0.5 - (n1 - 0.5) * 0.5, lo = 1.0 - smoothstep(-0.2, 0.15, e), run = smoothstep(0.35, 0.8, texture2D(noiseTex, vec2(uv.x * 0.55, wp.y * 0.03)).r); m *= mix(vec3(1.0), vec3(0.66, 0.74, 0.60), lo * (0.35 + 0.5 * run) * (1.0 - step(0.6, up) * 0.5)); m = mix(m, vec3(0.52, 0.56, 0.48), 0.62 * smoothstep(0.26, 0.05, abs(e)) * (0.45 + 0.55 * n3) * (1.0 - step(0.6, up))); }
      diffuseColor.rgb *= m; float over = wp.y - uTide; if (wp.y > 29.9 && wp.y < 36.1 && (wp.z > 111.41 || (wp.z > 111.37 && length(wp.xy - vec2(-13.5, 32.55)) < 2.29)) && abs(wp.x + 13.5) < 2.55) over = wp.y - uRoom;   /* (behind the flood door it is what has been let in, or none) */
      ${WETTED}
      if (wp.y < 13.2 && wp.z > 66.0 && !well) vWetK *= nn.y > 0.5 ? 0.5 : 0.16;   /* seen aslant, wet stone shines; in so dark a hall that shine was brighter than all else in it */
      /* and what wakes as the water comes up to it: brightest a man's height over the water, seen some nine metres on; and in the bell's own ring */
      float w0 = exp(-pow((over - 2.2) / 3.6, 2.0)) + 0.5 * exp(-pow((over + 1.5) / 3.0, 2.0)), ring = exp(-pow((wp.y - uPulse.x) / 2.6, 2.0)) * uPulse.y; vOwn += shell * vec3(0.34, 0.92, 0.80) * wakes * (0.72 * w0 * uWake + 1.25 * ring * step(length(wp.xz - vec2(-13.5, 105.5)), 6.2));
    }`,
    flight: `{` + LIGHTED + /* glsl */`
      vec3 Rf = reflect(-V, nn); float air = exp(-vUnder * 0.2), sky = smoothstep(-0.1, 1.0, Rf.y), fr = 0.45 * pow(max(1.0 - max(dot(nn, V), 0.0), 0.0), 3.0), lit = dot(outgoingLight, vec3(0.33));
      outgoingLight += (vec3(0.5, 0.8, 0.72) * (0.006 + 0.03 * uEye.w) * (sky * sky * 0.35 + fr * 0.8) + outgoingLight * fr * 0.5) * vGloss * air * (1.0 - vGilt); outgoingLight += vec3(1.0, 0.7, 0.32) * vGilt * (lit * 0.7 + 0.012);
      outgoingLight += vOwn * exp(-vUnder * vec3(0.2, 0.07, 0.08));
    }`,
  }); if (!pose) mat = made; return made;
}
/* sheets and faces. A point's kind, its light, and its two numbers for what is drawn on it. Both sides of a face are seen, so which way round it is laid is nobody's care */
export class Carver {
  constructor() { this.p = []; this.n = []; this.c = []; this.s = []; this.b = []; this.i = []; this.kind = 0; this.laid = 0; }
  of(kind, laid = 0) { this.kind = kind; this.laid = laid; return this; }
  _v(q, n, k, u = 0, v = 0) { this.p.push(q[0], q[1], q[2]); this.n.push(n[0], n[1], n[2]); this.c.push(k, k, k); this.s.push(this.kind, this.laid); this.b.push(u, v); return this.p.length / 3 - 1; }
  /* `at(u, v)` a place, `as(u, v)` [light, band u, band v]; u and v from 0 to 1 */
  lay(nu, nv, at, as = null, round = false) {
    const o = this.p.length / 3, P = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(at(i / nu, j / nv)); const g = (i, j) => P[j * (nu + 1) + i];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const A = g(i ? i - 1 : round ? nu - 1 : 0, j), B = g(i < nu ? i + 1 : round ? 1 : nu, j), C = g(i, Math.max(0, j - 1)), D = g(i, Math.min(nv, j + 1)), a = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], b = [D[0] - C[0], D[1] - C[1], D[2] - C[2]];
      const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0], l = Math.hypot(x, y, z), w = as ? as(i / nu, j / nv) : [1, 0, 0]; this._v(g(i, j), l > 1e-9 ? [x / l, y / l, z / l] : [0, 1, 0], w[0], w[1], w[2]);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const A = o + j * (nu + 1) + i, B = A + 1, C = B + nu + 1, D = A + nu + 1; this.i.push(A, B, C, A, C, D); } return this;
  }
  quad(a, b, c, d, ka = 1, kb = ka, kc = ka, kd = ka, uv = null) {
    const x1 = c[0] - a[0], y1 = c[1] - a[1], z1 = c[2] - a[2], x2 = d[0] - b[0], y2 = d[1] - b[1], z2 = d[2] - b[2], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2, l = Math.hypot(x, y, z); if (l < 1e-9) return this; const n = [x / l, y / l, z / l], U = uv || [0, 0, 1, 1];
    const A = this._v(a, n, ka, U[0], U[1]), B = this._v(b, n, kb, U[2], U[1]), C = this._v(c, n, kc, U[2], U[3]), D = this._v(d, n, kd, U[0], U[3]); this.i.push(A, B, C, A, C, D); return this;
  }
  tri(a, b, c, k = 1, uv = [0, 0, 1, 0, 0.5, 1]) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0], l = Math.hypot(x, y, z); if (l < 1e-9) return this; const n = [x / l, y / l, z / l]; this.i.push(this._v(a, n, k, uv[0], uv[1]), this._v(b, n, k, uv[2], uv[3]), this._v(c, n, k, uv[4], uv[5])); return this; }
  /* a box by its middle and half its sizes; `low`: its underside too */
  box(cx, cy, cz, hx, hy, hz, yaw = 0, foot = 0.8, low = false) {
    const c = Math.cos(yaw), s = Math.sin(yaw), P = (x, y, z) => [cx + x * c + z * s, cy + y, cz - x * s + z * c], f = foot, A = P(-hx, -hy, -hz), B = P(hx, -hy, -hz), C = P(hx, hy, -hz), D = P(-hx, hy, -hz), E = P(-hx, -hy, hz), F = P(hx, -hy, hz), G = P(hx, hy, hz), H = P(-hx, hy, hz);
    this.quad(B, A, D, C, f, f, 1, 1); this.quad(E, F, G, H, f, f, 1, 1); this.quad(A, E, H, D, f, f, 1, 1); this.quad(F, B, C, G, f, f, 1, 1); this.quad(H, G, C, D); if (low) this.quad(A, B, F, E, f); return this;
  }
  /* a round thing on its own middle: `prof` [[radius, height, light], …]; `wide`, `tall`: how many of its pattern go round it, and up it */
  turned(cx, cz, y0, prof, seg = 20, wide = 0, tall = 0) {
    const n = prof.length - 1, h = prof[n][1] - prof[0][1] || 1, way = (j) => Math.atan2(prof[j + 1][1] - prof[j][1], prof[j + 1][0] - prof[j][0]);
    for (let a = 0, b = 1; a < n; a = b, b++) {   /* where its outline turns sharply it has an edge, and is laid in two */
      while (b < n && Math.abs(way(b) - way(b - 1)) < 0.62) b++; const m = b - a, X = (u, v) => { const j = a + Math.round(v * m), g = u * Math.PI * 2, r = prof[j][0]; return [cx + r * Math.sin(g), y0 + prof[j][1], cz - r * Math.cos(g)]; };
      this.lay(seg, m, X, (u, v) => { const q = prof[a + Math.round(v * m)]; return [q[2] ?? 1, u * wide, (q[1] - prof[0][1]) / h * tall]; }, true);
    } return this;
  }
  /* the inside of a round shaft, laid in pieces: its normals are the shaft's own */
  round(cx, cz, from = 0) { for (let i = from; i < this.p.length; i += 3) { if (Math.abs(this.n[i + 1]) > 0.3) continue; const x = cx - this.p[i], z = cz - this.p[i + 2], l = (Math.hypot(x, z) || 1) * (x * this.n[i] + z * this.n[i + 2] < 0 ? -1 : 1); this.n[i] = x / l; this.n[i + 1] = 0; this.n[i + 2] = z / l; } return this; }
  mesh(name, cast = false) {
    const g = new THREE.BufferGeometry(), f = (k, v, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('aSurf', this.s, 2); f('aBand', this.b, 2); g.setIndex(this.i);
    const m = new THREE.Mesh(g, nacreMaterial()); m.name = 'vault:' + name; m.castShadow = cast; m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
}
/* A SALMON, let into a wall and standing a little out of it. `map(u, v, o)`: the place u metres along the wall, v up it, o out from it. It is
   `long`, swims `way` (0 along, a quarter turn straight up), bent by `bend` */
const PI = Math.PI;
export function salmon(C, map, x, y, long, way, bend = 0.06, light = 1, fine = false) {
  const c = Math.cos(way), s = Math.sin(way), sw = (t) => bend * Math.sin(t * 4.2 + 0.4), P = (a, b, o) => { const u = (a - 0.5) * long, v = (b + sw(a)) * long, e = c < 0 ? -v : v; return map(x + u * c - e * s, y + u * s + e * c, o * long); };
  const half = (t) => 0.021 + 0.09 * Math.pow(Math.sin(PI * Math.pow(t * 0.95 + 0.03, 1.22)), 0.8), body = (t, v, k = 1) => P(0.13 + 0.87 * t, half(t) * v, 0.018 + 0.075 * flat * k * Math.sqrt(Math.max(0, 1 - v * v)) * Math.pow(Math.sin(PI * (t * 0.9 + 0.08)), 0.6));
  /* one seen from close by is of the stone, and lies in a bed cut for it: the shade round its edge */
  if (fine) C.of(K.DARK).lay(12, 1, (t, v) => P(0.06 + 0.96 * t, (half(t) + 0.022) * (v * 2 - 1), 0.004), () => [0.18, 0, 0]);
  const flat = fine ? 0.62 : 1; C.of(fine ? K.CARVED : K.NACRE).lay(fine ? 11 : 8, fine ? 6 : 4, (t, v) => body(t, v * 2 - 1), (t, v) => [light * (0.75 + 0.25 * Math.sin(PI * v)) * (t > 0.86 ? 0.8 : 1), t > 0.84 ? -1 : t * 26, v * 9]);
  const f = (a, b, d, q = light) => C.tri(a, b, d, q, [-1, 0, -1, 0.6, -1, 1]); const root = P(0.14, 0, 0.03); f(root, P(-0.015, 0.105, 0.012), P(0.05, 0.012, 0.02)); f(root, P(-0.015, -0.105, 0.012), P(0.05, -0.012, 0.02));
  f(P(0.62, 0.1, 0.02), P(0.46, 0.098, 0.02), P(0.47, 0.158, 0.012)); f(P(0.3, 0.062, 0.015), P(0.24, 0.048, 0.015), P(0.225, 0.08, 0.01)); f(P(0.4, -0.082, 0.02), P(0.31, -0.06, 0.02), P(0.29, -0.118, 0.012)); f(P(0.8, -0.045, 0.085), P(0.72, -0.065, 0.08), P(0.65, -0.118, 0.03), light * 0.85);
  { const e = [], r = 0.016; for (let i = 0; i < 6; i++) e.push(P(0.925 + r * Math.cos(i / 6 * 2 * PI), 0.022 + r * Math.sin(i / 6 * 2 * PI), 0.062)); C.of(K.BRONZE).quad(e[0], e[1], e[2], e[3], 0.35).quad(e[3], e[4], e[5], e[0], 0.35); }   /* its eye */
  return C;
}
