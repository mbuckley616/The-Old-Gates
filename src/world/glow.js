// What glows with a gate's own magic (Session 3514). Michael, 24 Dec 2026, of the Wind gate's carving and its amber
// script: "Can we make those carvings and the other glowing areas glow in the color of this magic? (For wind, should
// be a white or white-grey glow)."
//
// The kit's glowing surfaces (`SURF.script`, `etched`, `gilt`: world/kit.js) are amber wherever they are drawn. What
// is a gate's own is drawn here instead, into a mesh of its own with one material for each magic, whose colour is
// one line of `GLOW`. A second gate takes its own by naming it: `glowMesh(W, name, 'water')`.
//
//   const W = glowMesher(seed);            a Mesher: box, drum, quad and `m` as the kit's
//   W.glow(1).box(…)                       so strong (1 is the gates' writing; a relief's groove is a tenth of it)
//   W.glow(1, true).box(…)                 the gates' writing drawn on it, sign by sign, as `SURF.script` draws it
//   W.glow(1, true, 0.6).box(…)            and how pale the stone it is cut in shows by day (0, the dark of a hall)
//   W.glow(1, true, 0, 0.1).box(…)         and how much of the signs' light the band behind them gives (0.42 unless said:
//                                          a band must read as a line of light from across a hall, before its signs do)
//   group.add(glowMesh(W, 'gate:glow'))    one draw
//
// It breathes: each place swells and falls slowly on a phase of its own, and where the hall's gust is passing
// (`GLOW_U.uGlowGust`, which world/gatewind.js sets each frame: where its front is, how hard, how wide) it is
// brighter, so the light crosses the hall with the air. Glow goes into bloom as HDR: a strength of 1 is already
// bright, and ten of it is a flat white shape.
import { lambert, U } from '../render/shared.js';
import { Mesher } from './kit.js';

export const GLOW = {
  wind: [0.86, 0.9, 0.93],        /* white to white-grey, a breath cool; never blue, never an ember's warmth */
  /* the other gates', when each is built: one line here, and its name where its mesh is made
  fire: [1.0, 0.5, 0.1],          (the amber every gate's script had until this session)
  … */
  stone: [0.98, 0.7, 0.36],       /* old honey, and never a flame's red: the light in the bottom of a cut in grey rock (the gate of stone; Session 4012) */
  water: [0.34, 0.92, 0.78],      /* a pale sea-green (the Vault of the Tide's last carving; Session 3656) */
};
export const GLOW_U = { uGlowGust: { value: new THREE.Vector4(0, 0, 24, 1) }, uWake: { value: new THREE.Vector4(-99, 1, 0, 0) } /* the hall waking (world/gateawake.js): how far from the ring its front is, what is left of the light before it, whether it is awake, how bright the front is */ };   /* x of the gust's front, its strength, its width */

const mats = {};
/* `as`: a material of its own under another name, whose colour can be turned up and down without the rest (`userData.col`: world/act-stir.js, Session 3799) */
export function glowMaterial(kind = 'wind', as = kind) {
  if (mats[as]) return mats[as];
  const c = GLOW[kind], col = new THREE.Vector3(c[0], c[1], c[2]);
  return (mats[as] = lambert({ vertexColors: true, userData: { col } }, {
    key: 'glow:' + kind,
    uniforms: { ...GLOW_U, uGlowCol: { value: col } },
    vpars: 'varying vec3 vWN;',
    vnormal: 'vWN = normal;',
    fpars: 'varying vec3 vWN; uniform sampler2D noiseTex; uniform vec3 uGlowCol; uniform vec4 uGlowGust; uniform vec4 uWake; vec3 kEm;',
    fcolor: /* glsl */`{
      float str = vColor.r, sign = 1.0; vec3 nn = normalize(vWN), wp = vWPos;
      if (vColor.g > 0.5) {
        vec2 uv = abs(nn.y) > 0.6 ? wp.xz : (abs(nn.x) > abs(nn.z) ? wp.zy : wp.xy);
        vec2 g = uv * vec2(2.6, 2.6); vec2 gc = floor(g), gf = fract(g); float r = texture2D(noiseTex, gc * 0.137).r, r2 = texture2D(noiseTex, gc * 0.071 + 0.5).g;
        float glyph = step(0.2, gf.x) * step(gf.x, 0.8) * step(0.12, gf.y) * step(gf.y, 0.88) * step(0.25, r);
        glyph *= step(0.5, fract(r * 7.0 + gf.y * (1.0 + floor(r2 * 3.0)))) + step(abs(gf.x - 0.5), 0.07) * step(0.4, r2);
        float back = clamp((vColor.g - 0.55) / 0.45, 0.0, 1.0);   /* the band the signs are on gives light too: without it a band across a pale hall is a dark stripe with specks */
        sign = back + (1.0 - back) * min(glyph, 1.0);
      }
      float breath = 0.8 + 0.2 * sin(uTime * 0.6 + wp.x * 0.06 + wp.y * 0.13 + wp.z * 0.045);
      float d = (wp.x - uGlowGust.x) / uGlowGust.z, gust = uGlowGust.y * exp(-d * d);
      kEm = mix(uGlowCol, vec3(0.62, 0.3, 1.0), uCorrupt) * str * sign * (breath + 0.9 * gust) * mix(uWake.y, 1.0, smoothstep(0.0, 6.0, uWake.x - distance(wp, vec3(0.0, 1.0, -252.0))));
      diffuseColor.rgb = vec3(0.05, 0.052, 0.056) + vec3(0.36, 0.37, 0.34) * vColor.b;
    }`,
    flight: 'outgoingLight += kEm;',
  }));
}

export function glowMesher(seed = 3514) {
  const W = new Mesher(seed); W.at(0, 0, 0);
  W.glow = (str = 1, signs = false, stone = 0, back = 0.42) => { W.col.setRGB(str, signs ? 0.55 + 0.45 * back : 0, stone); W.surf = 0; W.jit = 0; return W; };
  return W.glow(1);
}
/* the mesh of what was drawn, or nothing if nothing was */
export function glowMesh(W, name, kind = 'wind') {
  if (!W.p.length) return null;
  const m = W.mesh(name); m.material = glowMaterial(kind); m.castShadow = false; m.receiveShadow = false; return m;
}
