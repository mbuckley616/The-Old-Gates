/* global THREE */
/* The Vault of the Tide: the giant in the middle, that holds the bridge up on its two hands (Session 3649). His note of 26 Dec: "the
   structure in the middle that is holding the bridge should be made out of a different material. Stone feels very boring and simple - it
   should be marble or something more ornate / unique." So it is no longer blocks: a carved figure, its robe in folds, its face modelled,
   in a marble nothing else in the hall is made of, with inlaid bands at the hem, the knee and the belt, gilt on the edges of what it wears
   and on the fingers that bear the bridge, and the lake's stain on it up to the line where the water stands.

   It is where the plain one was, to the same numbers (`T.giant`, `T.cloak`), and it keeps the plain one's rule: its robe only narrows as
   it goes up, so nothing of it hangs over the water. What is drawn is sheets (`Sheets`): a grid of points laid by a function of two
   numbers, with its normals worked out from its neighbours. What is solid is the robe's own outline, slice by slice, and boxes above. */
import { lambert } from '../render/shared.js';
import { T } from './ironhaven-vault-plan.js';
import { VAULT_U, PARS, WETTED, LIGHTED } from './ironhaven-vault-stone.js';

const PI = Math.PI, TAU = PI * 2, { FLOOR } = T, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* what a surface is of: MARBLE, the ROBE (the same stone in draft a, the dark one in draft b), an inlaid BAND, GILT, and the DARK of an eye */
const MARBLE = 0, ROBE = 2, BAND = 3, GILT = 4, DARK = 5;

/* two marbles: 1, the robe a sea-green one and the rest pale, which is the one chosen of two drafts; 0, all of it the pale one with sea-green inlay */
export const MARBLES = { which: { value: 1 } };
let marble = null;
export function marbleMaterial() {
  return marble || (marble = lambert({ vertexColors: true, side: THREE.DoubleSide }, {
    key: 'vault-marble', uniforms: { ...VAULT_U, uDraft: MARBLES.which },
    vpars: 'attribute vec2 aSurf; attribute vec2 aBand; varying vec2 vSurf; varying vec3 vWN; varying vec2 vBand;', vnormal: 'vSurf = aSurf; vBand = aBand; vWN = normal;',
    fpars: PARS + /* glsl */`
      varying vec2 vBand; uniform float uDraft; float vGilt; float vGloss;
      vec3 warpM(vec3 p){ return vec3(texture2D(noiseTex, p.xy * 0.031 + p.z * 0.017).r, texture2D(noiseTex, p.zy * 0.027 + p.x * 0.019).g, texture2D(noiseTex, p.xz * 0.035 + p.y * 0.013).b) - 0.5; }
      float vein(vec3 p, vec3 d, float f, float w){ float v = abs(sin(dot(p, d) * f)); float px = fwidth(dot(p, d) * f) * 0.8; return (1.0 - smoothstep(w * 0.25, w + px, v)) * w / (w + px); }`,
    fcolor: /* glsl */`{
      vec3 nn = normalize(vWN) * (gl_FrontFacing ? 1.0 : -1.0), wp = vWPos; float up = abs(nn.y), kind = floor(vSurf.x + 0.5);
      vec2 tg = length(nn.xz) > 0.01 ? normalize(vec2(-nn.z, nn.x)) : vec2(1.0, 0.0); vec2 uv = up > 0.6 ? wp.xz : vec2(dot(wp.xz, tg), wp.y);
      float n1 = texture2D(noiseTex, uv * 0.021).r, n2 = texture2D(noiseTex, uv * 0.17).g, n3 = texture2D(noiseTex, uv * 0.9).b;
      /* the marble: clouds, and veins that run one way through the whole block, broad and soft, then fine and dark, broken where they thin */
      vec3 w1 = warpM(wp), w2 = warpM(wp * 3.7 + 11.0), q = wp + w1 * 9.0 + w2 * 1.6; float cloud = clamp(0.5 + w1.x * 1.3 + w2.y * 0.6, 0.0, 1.0);
      float broad = vein(q, vec3(0.31, 0.52, 0.22), 0.62, 0.3) * smoothstep(0.3, 0.75, cloud + 0.2), fine = vein(q + w2 * 2.2, vec3(-0.42, 0.66, 0.35), 1.25, 0.07) * smoothstep(0.35, 0.6, n1 + 0.1), hair = vein(q * 1.7, vec3(0.7, 0.3, -0.5), 1.5, 0.045) * smoothstep(0.45, 0.7, 1.0 - cloud);
      vec3 pale = mix(vec3(0.70, 0.71, 0.66), vec3(0.88, 0.87, 0.80), cloud); pale = mix(pale, vec3(0.42, 0.50, 0.48), broad * 0.55); pale = mix(pale, vec3(0.17, 0.25, 0.25), fine * 0.8); pale = mix(pale, vec3(0.52, 0.42, 0.22), hair * 0.7);
      vec3 sea = mix(vec3(0.065, 0.165, 0.145), vec3(0.18, 0.345, 0.29), cloud); sea = mix(sea, vec3(0.50, 0.70, 0.61), broad * 0.55); sea = mix(sea, vec3(0.88, 0.93, 0.84), min(1.0, fine * 1.15)); sea = mix(sea, vec3(0.66, 0.50, 0.20), hair * 0.8);
      vec3 gold = mix(vec3(0.30, 0.20, 0.08), vec3(0.56, 0.39, 0.17), n2 * 0.7 + n3 * 0.4), m = kind == 2.0 ? mix(pale, sea, uDraft) : pale; vGilt = kind == 4.0 ? 1.0 : 0.0; vGloss = 1.0;
      if (kind == 1.0) {   /* the bridge: slabs of it, close laid */
        vec2 s = up > 0.6 ? wp.xz / vec2(2.5, 3.0) : uv / vec2(3.0, 1.8), f = fract(s); float px = max(fwidth(s.x), fwidth(s.y)), w = max(0.008, px * 0.8), k = clamp(0.012 / w, 0.2, 1.0), j = smoothstep(0.0, w, f.x) * smoothstep(1.0, 1.0 - w, f.x) * smoothstep(0.0, w, f.y) * smoothstep(1.0, 1.0 - w, f.y); m *= mix(1.0 - 0.5 * k, 1.0, j) * (0.92 + 0.12 * texture2D(noiseTex, floor(s) * 0.0731 + 0.37).a);
      }
      if (kind == 3.0) {   /* a carved band: gilt at its two edges, and between them waves running round it, one marble let into the other */
        float v = vBand.y, u = vBand.x, px = max(fwidth(v), fwidth(u) * 0.6) + 1e-4; vec3 inlay = mix(sea * 0.6, pale, uDraft), bed = mix(pale, sea * 0.45, uDraft);
        float c = floor(u), fu = u - c - 0.5, r = length(vec2(fu, (v - 0.44) * 0.95)), an = atan(v - 0.44, fu), curl = abs(fract(r * 4.2 - an / 6.2832) - 0.5) * 2.0;
        float wave = smoothstep(0.42 + px * 2.0, 0.42 - px * 2.0, r) * smoothstep(0.5 - px * 5.0, 0.5 + px * 5.0, curl), foot = smoothstep(0.2 + px, 0.2, v), bead = smoothstep(0.08 + px, 0.08, abs(v - 0.93)) + smoothstep(0.08 + px, 0.08, abs(v - 0.07));
        float dia = abs(fract(u * 2.0) - 0.5) * 0.5 + abs(v - 0.8); float dm = smoothstep(0.1 + px, 0.1 - px, dia);
        m = mix(bed, inlay, clamp(wave + foot, 0.0, 1.0)); m = mix(m, gold, clamp(dm + bead, 0.0, 1.0)); vGilt = clamp(dm + bead, 0.0, 1.0); m *= 0.82 + 0.18 * smoothstep(0.0, 0.12, abs(curl - 0.5) + (1.0 - step(r, 0.42)));
      }
      if (kind == 4.0) { float worn = smoothstep(0.66, 0.86, 0.5 + w1.y * 0.7 + w2.x * 0.9); m = mix(gold, pale * 0.75, worn * 0.7); vGilt = 1.0 - worn; }   /* gilt, and rubbed through to the marble in places */
      if (kind == 5.0) { m = vec3(0.03, 0.05, 0.05); vGloss = 0.2; }
      /* what the lake has done to it: to the line where it stands, and no further: green and brown, most at the foot, in runs down the folds, a crust of lime at the line itself */
      float edge = wp.y - 58.0 - (n2 - 0.5) * 0.7, stain = 1.0 - smoothstep(-0.25, 0.2, edge), runs = smoothstep(0.35, 0.8, texture2D(noiseTex, vec2(uv.x * 0.55, wp.y * 0.02)).r), foot = 1.0 - smoothstep(4.0, 34.0, wp.y);
      vec3 weed = mix(vec3(0.50, 0.58, 0.44), vec3(0.20, 0.30, 0.22), clamp(foot * 0.8 + runs * 0.35, 0.0, 1.0)); m *= mix(vec3(1.0), weed + 0.22, stain * (0.1 + 0.55 * runs * (0.45 + 0.55 * foot) + 0.3 * foot) * (kind == 2.0 ? 1.0 - 0.45 * uDraft : 1.0)); vGilt *= 1.0 - stain * (0.35 + 0.4 * runs); m = mix(m, vec3(0.80, 0.82, 0.72), 0.75 * smoothstep(0.42, 0.08, abs(edge)) * (0.5 + 0.5 * n3)); vGloss *= 1.0 - 0.6 * stain;
      diffuseColor.rgb *= m; float over = wp.y - uTide;
      ` + WETTED + `}`,
    flight: `{` + LIGHTED + /* glsl */`
      /* polished: the eye's light and the hall's green stand in it, and the gilt has a warmth the hall has nowhere else */
      vec3 L1 = normalize(vec3(uEye.x, 96.0, uEye.y) - wp + vec3(4.0, 0.0, -9.0)), H1 = normalize(L1 + V), Rf = reflect(-V, nn); float air = exp(-vUnder * 0.2), key = max(dot(nn, normalize(vec3(0.62, 0.42, -0.66))), 0.0);
      outgoingLight += diffuseColor.rgb * vec3(0.72, 0.98, 0.90) * key * key * 0.42 * (0.2 + uEye.w) * air;   /* the side turned to the quay and the rim stair, from which it is mostly seen, has the more of the day */
      float  hi = pow(max(dot(nn, H1), 0.0), 60.0) * 0.5 + pow(max(dot(nn, H1), 0.0), 9.0) * 0.06, sky = smoothstep(-0.2, 1.0, Rf.y), fr = pow(max(1.0 - max(dot(nn, V), 0.0), 0.0), 3.0);
      outgoingLight += vec3(0.75, 1.0, 0.88) * (hi + fr * sky * 0.09) * vGloss * (1.0 - vGilt) * (0.12 + uEye.w) * air;
      outgoingLight += vec3(1.0, 0.72, 0.30) * vGilt * (0.035 + 0.26 * sky * sky + hi * 1.6 + 0.10 * fr) * (0.2 + uEye.w) * air;
    }`,
  }));
}

/* a figure made of sheets: `lay(nu, nv, at(u, v), as(u, v))`, u and v from 0 to 1, `at` a place and `as` what it is there
   ([kind, light, band u, band v]). The normal is the sheet's own, across its seam too where `round` is set */
class Sheets {
  constructor() { this.p = []; this.n = []; this.c = []; this.s = []; this.b = []; this.i = []; }
  lay(nu, nv, at, as = () => [MARBLE, 1, 0, 0], { round = false, out = 1 } = {}) {
    const o = this.p.length / 3, P = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(at(i / nu, j / nv)); const get = (i, j) => P[j * (nu + 1) + i], a = [0, 0, 0], b = [0, 0, 0];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const i0 = i ? i - 1 : round ? nu - 1 : 0, i1 = i < nu ? i + 1 : round ? 1 : nu, U0 = get(i0, j), U1 = get(i1, j), V0 = get(i, Math.max(0, j - 1)), V1 = get(i, Math.min(nv, j + 1)), q = get(i, j);
      for (let k = 0; k < 3; k++) { a[k] = U1[k] - U0[k]; b[k] = V1[k] - V0[k]; } let x = (a[1] * b[2] - a[2] * b[1]) * out, y = (a[2] * b[0] - a[0] * b[2]) * out, z = (a[0] * b[1] - a[1] * b[0]) * out; const h = Math.hypot(x, y, z), l = h < 1e-9 ? 1 : h; if (h < 1e-9) { const e = this.n.length - 3 * (nu + 1); if (j) { x = this.n[e]; y = this.n[e + 1]; z = this.n[e + 2]; } else { x = 0; y = 1; z = 0; } }   /* (a tip, where the sheet closes to a point, has the way of the ring under it) */
      const w = as(i / nu, j / nv); this.p.push(q[0], q[1], q[2]); this.n.push(x / l, y / l, z / l); this.c.push(w[1], w[1], w[1]); this.s.push(w[0], 0); this.b.push(w[2] || 0, w[3] || 0);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const A = o + j * (nu + 1) + i, B = A + 1, C = B + nu + 1, D = A + nu + 1; if (out > 0) this.i.push(A, B, C, A, C, D); else this.i.push(A, C, B, A, D, C); }
    return this;
  }
  mesh(name, X) {
    const p = this.p, n = this.n; for (let i = 0; i < p.length; i += 3) { [p[i], p[i + 2]] = X(p[i], p[i + 2]); const o = X(0, 0), d = X(n[i], n[i + 2]); n[i] = d[0] - o[0]; n[i + 2] = d[1] - o[1]; }
    const g = new THREE.BufferGeometry(), f = (k, v, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); f('position', p, 3); f('normal', n, 3); f('color', this.c, 3); f('aSurf', this.s, 2); f('aBand', this.b, 2); g.setIndex(this.i);
    const m = new THREE.Mesh(g, marbleMaterial()); m.name = name; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
}

/* the outline of the robe at a height: a rounded oblong, in folds that are deep at the foot and gone at the belt. `a` from its face round */
const g = T.giant, oblong = (a, hx, hz, e = 3) => { const c = Math.cos(a), s = Math.sin(a), r = 1 / Math.pow(Math.pow(Math.abs(c) / hx, e) + Math.pow(Math.abs(s) / hz, e), 1 / e); return [c * r, s * r]; };
const half = (y) => { const f = sm(0, 1, clamp((y - FLOOR) / 40, 0, 1)) * 0.35 + clamp((y - FLOOR) / 40, 0, 1) * 0.65; return [mix(g.half[0], g.waist[0], f), mix(g.half[1], g.waist[1], f)]; };
const foldAt = (a, y) => { const k = 1 - sm(30, 46, y) + 0.5 * sm(47, 50, y), t = a * 15 + Math.sin(a * 3 + 1.3) * 1.1 + y * 0.012 * Math.sin(a * 2); return -(0.12 + 0.5 * k) * Math.pow(0.5 - 0.5 * Math.cos(t), 1.6) - 0.16 * k * (0.5 - 0.5 * Math.cos(a * 41 + Math.sin(a * 5) * 2)); };
const robe = (a, y, more = 0, folds = 1) => { const [hx, hz] = half(y), [x, z] = oblong(a, hx, hz), l = Math.hypot(x, z), k = (l + foldAt(a, y) * folds + more) / l; return [x * k, y, z * k]; };

export function giant(k) {
  const Z = k.zone, S = new Sheets(), W = g.yaw, c = Math.cos(W), s = Math.sin(W), X = (x, z) => [g.x + x * c + z * s, g.z - x * s + z * c], shade = (d) => 1 - 0.45 * clamp(d, 0, 1);
  const box = (x, y0, y1, z, hx, hz, floor = false) => { const [a, b] = X(x, z); Z.box(a, b, hx, hz, W, y0 === FLOOR ? -50 : y0, y1 - 0.05); if (floor) Z.floor(a, b, hx, hz, W, y1); };
  /* the robe, foot to breast, and its three bands standing a hand out from it */
  const y0 = FLOOR - 0.1, top = 59.2, N = 168;
  S.lay(N, 32, (u, v) => robe(u * TAU, mix(y0, top, v)), (u, v) => [ROBE, shade(-foldAt(u * TAU, mix(y0, top, v)) * 1.1)], { round: true, out: -1 });
  const band = (a, b, more, n) => { const P = (u, y, m) => robe(u * TAU, y, m, 0.55); S.lay(N, 2, (u, v) => P(u, mix(a, b, v), more), (u, v) => [BAND, shade(-foldAt(u * TAU, a) * 0.6), u * n, v], { round: true, out: -1 }); for (const [y, o] of [[b, 1], [a, -1]]) S.lay(N, 1, (u, v) => P(u, y, v ? -0.5 : more), () => [GILT, 1], { round: true, out: -o }); };
  band(5.0, 10.0, 0.22, 12); band(25.4, 29.0, 0.22, 14); band(43.6, 47.2, 0.3, 13);
  /* the ends of the belt, that hang down before it, and the long fold of the mantle across its breast */
  for (const q of [-1, 1]) S.lay(4, 22, (u, v) => { const y = mix(44.2, q > 0 ? 15 : 19, v), w = (u - 0.5) * 2.1, r = robe(Math.atan2(q * 1.5 + w, 6), y, 0, 0.2); return [r[0] + 0.32 + 0.1 * Math.cos((u - 0.5) * PI), y, q * 1.5 + w]; }, (u, v) => v > 0.86 ? [BAND, 1, u * 2, (v - 0.86) / 0.14] : [u < 0.2 || u > 0.8 ? GILT : MARBLE, 1]);
  /* the cloak over its shoulders: one sloping fall from the neck to a gilt hem, in folds that begin at the neck and widen. `slope` is its
     outline, [height, half its depth, half its breadth]; where a sleeve comes out of it the two are drawn together (`near`, `swell`) */
  const slope = [[58.65, 5.0, 8.75], [59.5, 5.0, 8.7], [60.4, 4.75, 8.3], [61.2, 4.3, 7.2], [61.9, 3.75, 5.6], [62.5, 3.2, 4.2], [63.1, 2.75, 3.1], [63.6, 2.45, 2.5]], across = (y) => { let i = 0; while (i < slope.length - 2 && y > slope[i + 1][0]) i++; const a = slope[i], b = slope[i + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return [mix(a[1], b[1], t), mix(a[2], b[2], t)]; };
  const under = T.bridge.y - T.bridge.thick, zh = (g.hands[0] + g.hands[1]) / 2, back = (x, z) => { const dx = x - g.x, dz = z - g.z; return [dx * c - dz * s, dx * s + dz * c]; };
  const arm = (q) => { const w = back(g.x, g.z + q * zh), E = [1.5, 65.4, q * 11.3], H = [w[0], under - 1.5, w[1]]; return { E, H, line: [[0, 59.7, q * 4.6], [0.25, 60.6, q * 7], [0.95, 62.9, q * 9.5], E, E.map((v, i) => mix(v, H[i], 0.3))] }; }, arms = { [-1]: arm(-1), 1: arm(1) }, girth = (t) => mix(2.35, 1.7, sm(0, 0.6, t)) + 0.6 * sm(0.72, 1, t);
  const near = (p) => { const L = arms[p[2] < 0 ? -1 : 1].line; let best = 9; for (let i = 0; i < 3; i++) { const a = L[i], b = L[i + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, t = clamp(((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / l, 0, 1); best = Math.min(best, Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t, p[2] - a[2] - d[2] * t) - girth((i + t) / 4)); } return best; }, swell = (d) => (Math.abs(d) < 2 ? (2 - Math.abs(d)) ** 2 / 8 : 0);
  const fall = (a, v) => 0.6 * sm(0, 0.75, 1 - v) * Math.pow(0.5 - 0.5 * Math.cos(a * 17 + Math.sin(a * 3) * 1.2), 1.4), cloak = (u, v, m = 0) => { const a = u * TAU, k = v * (slope.length - 1), i = Math.min(slope.length - 2, Math.floor(k)), t = k - i, y = mix(slope[i][0], slope[i + 1][0], t), [x, z] = oblong(a, mix(slope[i][1], slope[i + 1][1], t), mix(slope[i][2], slope[i + 1][2], t), 2.5), l = Math.hypot(x, z), r = (l - fall(a, v) + m) / l, p = [x * r, y + 0.22 * Math.sin(a * 3 + 0.6) * (1 - v) ** 3, z * r], w = swell(near(p)); return [p[0] * (1 + w * 0.6 / l), p[1] + w * 0.75, p[2] * (1 + w * 0.6 / l)]; };
  const worn = [], wear = (fn) => { const a = S.p.length / 3; fn(); worn.push([a, S.p.length / 3]); };   /* (what one may stand on, for the footing below) */
  wear(() => S.lay(170, 22, (u, v) => cloak(u, v), (u, v) => [ROBE, shade(fall(u * TAU, v) * 1.5)], { round: true, out: -1 })); S.lay(170, 4, (u, v) => { const p = cloak(u, 0, 0.12 * Math.sin(v * PI) + 0.05); return [p[0], p[1] - 0.12 + 0.72 * v, p[2]]; }, () => [GILT, 1], { round: true, out: -1 });
  S.lay(170, 1, (u, v) => { const p = cloak(u, 0, 0.05); return v ? [p[0] * 0.8, 58.7, p[2] * 0.8] : [p[0], p[1] - 0.12, p[2]]; }, () => [ROBE, 0.4], { round: true });
  /* its head: a neck, a face carved on a rounded oblong, and a hood that stands off from it, open before, gilt at its edge */
  const bump = (v, m, w) => Math.exp(-(((v - m) / w) ** 2)), hy = 66, face = (a, y) => {
    const v = (y - 62.3) / 7.7, ov = Math.pow(Math.max(0, 1 - Math.abs((y - hy) / (y > hy ? 4.15 : 3.3)) ** 2.5), 0.45), jaw = mix(0.8, 1, sm(62.6, 65.2, y)); let r = 0; const z = Math.sin(a) * 2.15, f = Math.cos(a) > 0 ? sm(0.15, 0.6, Math.cos(a)) : 0, az = Math.abs(z);
    r += 0.2 * bump(y, 67.75, 0.34) * bump(az, 0.85, 0.75);                                                               /* the brows */
    r -= 0.42 * bump(y, 66.98, 0.42) * bump(az, 0.92, 0.5); { const e = 66.72 + 0.55 * (az - 0.92) ** 2; r += 0.36 * bump(y, 66.97, 0.25) * bump(az, 0.92, 0.42) - 0.13 * bump(y, e, 0.05) * bump(az, 0.92, 0.46) - 0.09 * bump(y, 67.3, 0.06) * bump(az, 0.92, 0.45); }       /* the eyes, lowered, in their sockets */
    r += (0.16 + 0.4 * sm(67.6, 65.9, y)) * bump(az, 0, 0.25 + 0.1 * sm(66.6, 65.7, y)) * sm(64.95, 65.85, y) * sm(68.3, 67.2, y); r += 0.13 * bump(y, 65.66, 0.27) * bump(az, 0, 0.27) + 0.16 * bump(y, 65.55, 0.2) * bump(az, 0.33, 0.16);   /* the nose, and its wings */
    r += 0.17 * bump(y, 65.7, 0.6) * bump(az, 1.25, 0.45); r -= 0.13 * bump(y, 64.7, 0.5) * bump(az, 1.2, 0.35);         /* cheekbones */
    { const m = 64.42 - 0.05 * (az / 0.7) ** 2; r += 0.21 * bump(y, m + 0.17 - 0.04 * bump(az, 0, 0.12), 0.13) * bump(az, 0, 0.6) + 0.27 * bump(y, m - 0.2, 0.16) * bump(az, 0, 0.46) - 0.09 * bump(y, m, 0.055) * bump(az, 0, 0.62) - 0.06 * bump(y, m, 0.12) * bump(az, 0.74, 0.12) - 0.05 * bump(y, 64.9, 0.16) * bump(az, 0, 0.1); } r += 0.3 * bump(y, 63.35, 0.42) * bump(az, 0, 0.6) - 0.12 * bump(y, 63.88, 0.16) * bump(az, 0, 0.6);   /* lips and chin */
    const [x, zz] = oblong(a, 2.35, 2.05, 2.3); return [0.35 + x * ov * jaw + r * f, y, zz * ov * jaw, v]; };
  S.lay(76, 76, (u, v) => face((u - 0.5) * PI * 1.25, mix(62.72, 70.1, v)).slice(0, 3), (u, v) => { const y = mix(62.72, 70.1, v), z = Math.abs(Math.sin((u - 0.5) * PI * 1.25) * 2.15); return [MARBLE, 1 - 0.4 * bump(y, 67.3, 0.2) * bump(z, 0.92, 0.5) - 0.6 * bump(y, 66.72, 0.07) * bump(z, 0.92, 0.42) - 0.32 * bump(y, 64.4, 0.05) * bump(z, 0, 0.6) - 0.18 * bump(y, 65.25, 0.1) * bump(z, 0, 0.32)]; }, { out: -1 });
  S.lay(28, 6, (u, v) => { const a = u * TAU; return [0.15 + 0.35 * v + (1.5 - 0.2 * Math.sin(v * PI)) * Math.cos(a), mix(62.3, 64.6, v), (1.45 - 0.2 * Math.sin(v * PI)) * Math.sin(a)]; }, (u, v) => [MARBLE, 1 - 0.55 * v], { round: true, out: -1 });
  /* a gilt round over its brow, and one stone in it */
  S.lay(60, 6, (u, v) => { const q = face((u - 0.5) * PI * 1.1, 68.75), a = v * TAU, l = Math.hypot(q[0], q[2]) || 1, m = (l + 0.07 + 0.09 * Math.cos(a)) / l; return [q[0] * m, 68.75 + 0.2 * Math.sin(a), q[2] * m]; }, () => [GILT, 1]);
  S.lay(14, 8, (u, v) => { const a = u * TAU, h = v * PI / 2, q = face(0, 68.75)[0]; return [q + 0.1 + 0.22 * Math.sin(h), 68.75 + 0.36 * Math.cos(h) * Math.sin(a), 0.28 * Math.cos(h) * Math.cos(a)]; }, () => [ROBE, 1], { round: true });
  /* and a round of bronze on its breast, where the mantle is pinned */
  S.lay(40, 5, (u, v) => { const a = u * TAU, d = (1 - v) * 1.5, y = 53.6 + d * Math.sin(a), z = d * Math.cos(a), x = robe(Math.atan2(z, 5), y, 0, 0)[0]; return [x + 0.12 + 0.3 * Math.sin(Math.min(1, v * 1.6) * PI / 2), y, z]; }, (u, v) => v < 0.25 ? [GILT, 1] : [BAND, 1, u * 8, clamp((v - 0.2) / 0.8, 0, 1)], { round: true });
  const hood = (u, y, m) => { const open = 0.9 * Math.pow(Math.max(0, 1 - clamp((y - 62.4) / 7.75, 0, 1) ** 3.2), 0.55), a = mix(open, TAU - open, u), v = clamp((y - 62.4) / 8.6, 0, 1), k = Math.pow(Math.max(0, 1 - Math.pow(clamp((v - 0.45) / 0.55, 0, 1), 2.4)), 0.5), [x, z] = oblong(a, 2.75, 2.95 + 0.35 * (1 - v), 2.4), l = Math.hypot(x, z) || 1, f = 0.12 * Math.sin(a * 11 + y * 0.5) * (1 - k * 0.4) + 0.55 * sm(0.16, 0, v) + m; return [(k * x * (l + f)) / l + 0.2 - 0.25 * v, y, (k * z * (l + f)) / l]; };
  S.lay(56, 24, (u, v) => hood(u, mix(62.4, 70.98, v), 0), (u, v) => [ROBE, u < 0.02 || u > 0.98 ? 0.8 : 1], { out: -1 }); S.lay(56, 24, (u, v) => hood(u, mix(62.4, 70.8, v), -0.32), () => [ROBE, 0.3]);
  for (const e of [0, 1]) S.lay(6, 40, (u, v) => { const p = hood(e, mix(62.4, 70.2, v), 0), a = u * TAU; return [p[0] + 0.24 * Math.cos(a), p[1], p[2] + (e ? 1 : -1) * 0.06 + 0.22 * Math.sin(a)]; }, () => [GILT, 1], { round: true, out: -1 });
  /* its arms: a sleeve that falls open at the elbow, the bare arm out of it, and the hand flat under the bridge */
  const tube = (P, R, as, nu = 20, nv = 20, wave = null) => { const V = P.map((p) => new THREE.Vector3(...p)), C = new THREE.CatmullRomCurve3(V, false, 'centripetal'), q = new THREE.Vector3(), t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), ref = Math.abs(V[V.length - 1].y - V[0].y) > 0.5 * V[0].distanceTo(V[V.length - 1]) ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0); S.lay(nu, nv, (u, v) => { C.getPoint(v, q); C.getTangent(v, t); a.crossVectors(ref, t).normalize(); b.crossVectors(t, a); const r = R(v) + (wave ? wave(u, v) : 0), x = Math.cos(u * TAU) * r, y = Math.sin(u * TAU) * r; return [q.x + a.x * x + b.x * y, q.y + a.y * x + b.y * y, q.z + a.z * x + b.z * y]; }, as, { round: true, out: 1 }); };
  for (const q of [-1, 1]) {
    const sh = X(0.2, q * 7.9), el = X(1.6, q * 11.4), wr = [g.x, g.z + q * zh], { E, H, line } = arms[q], lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
    { const C = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), o = new THREE.Vector3(), lift = (p) => { let y = 63.6; for (let i = 0; i < 18; i++) { const [hx, hz] = across(y); if (Math.abs(p[0] / hx) ** 2.5 + Math.abs(p[2] / hz) ** 2.5 < 1) break; y -= 0.3; } return p[1] < 58 ? 9 : (p[1] - y) * 0.75; };
      wear(() => S.lay(54, 24, (u, v) => { C.getPoint(v, o); const t = C.getTangent(v), a = new THREE.Vector3(1, 0, 0).cross(t).normalize(), b = t.clone().cross(a), f = 0.17 * Math.sin(u * TAU * 9 + v * 3) * (0.35 + v); let r = girth(v) + f; const at = (r) => [o.x + (a.x * Math.cos(u * TAU) + b.x * Math.sin(u * TAU)) * r, o.y + (a.y * Math.cos(u * TAU) + b.y * Math.sin(u * TAU)) * r, o.z + (a.z * Math.cos(u * TAU) + b.z * Math.sin(u * TAU)) * r]; return at(r + swell(lift(at(r))) * (1 - v)); }, (u, v) => (v > 0.92 ? [GILT, 1] : [ROBE, 1 - 0.25 * Math.cos(u * TAU * 9 + v * 3) ** 2]), { round: true })); }
    { const m = lerp(E, H, 0.3); tube([lerp(E, H, 0.05), m, lerp(E, H, 0.7), [H[0], H[1] + 0.9, H[2]]], (v) => 1.35 - 0.38 * v + 0.12 * Math.sin(v * PI), () => [MARBLE, 1], 22, 12); tube([lerp(E, H, 0.72), lerp(E, H, 0.76), lerp(E, H, 0.8), lerp(E, H, 0.84)], (v) => 1.2 + 0.12 * Math.sin(v * PI), (u, v) => [BAND, 1, 6 * u, v], 24, 6); }
    /* the hand, in the hall's own directions: the palm, four fingers up beside the bridge, and the thumb on the other side */
    const L = (x, y, z) => { const [a, b] = back(x, z); return [a, y, b]; };
    S.lay(26, 12, (u, v) => { const a = u * TAU, h = (v - 0.5) * PI, [x, z] = oblong(a, 2.95, 2.3, 3.4), k = Math.pow(Math.cos(h), 0.4); return L(wr[0] + x * k, under - 0.78 + 0.76 * Math.sign(Math.sin(h)) * Math.pow(Math.abs(Math.sin(h)), 0.7), wr[1] + z * k); }, () => [MARBLE, 1], { round: true, out: -1 });
    for (let i = 0; i < 4; i++) { const z = wr[1] - 1.8 + i * 1.2, u = [1.0, 1.7, 1.6, 0.9][i]; tube([L(2.2, under - 0.75, z), L(3.05, under - 0.6, z), L(3.42, under + 0.1, z), L(3.42, under + u * 0.6, z), L(3.3, under + u + 0.42, z), L(3.24, under + u + 0.5, z)], (v) => (0.55 - 0.13 * v + 0.05 * Math.cos(v * TAU * 2)) * Math.sqrt(Math.max(0, 1 - Math.pow(clamp((v - 0.86) / 0.14, 0, 1), 2))), (a, v) => [v > 0.42 ? GILT : MARBLE, 1], 14, 18); Z.box(3.42, z, 0.4, 0.46, 0, under - 1, under + 0.5 + u); }
    { const z = wr[1] - q * 0.9; tube([L(-2.0, under - 0.75, z), L(-3.0, under - 0.55, z), L(-3.4, under + 0.2, z), L(-3.38, under + 0.9, z), L(-3.3, under + 1.4, z), L(-3.26, under + 1.46, z)], (v) => (0.66 - 0.12 * v) * Math.sqrt(Math.max(0, 1 - Math.pow(clamp((v - 0.84) / 0.16, 0, 1), 2))), (a, v) => [v > 0.45 ? GILT : MARBLE, 1], 14, 16); Z.box(-3.4, z, 0.45, 0.6, 0, under - 1, under + 1.4); }
    /* and what of them is solid */
    const P3 = [[sh[0], 60.6, sh[1]], [el[0], 65.4, el[1]], [wr[0], under - 1.6, wr[1]]]; for (let a = 0; a < 2; a++) { const A = P3[a], B = P3[a + 1], m = 5; for (let i = 0; i < m; i++) { const t = (i + 0.5) / m, r = a ? 1.45 - 0.32 * t : 1.9 - 0.4 * t, y = A[1] + (B[1] - A[1]) * t, h = Math.abs(B[1] - A[1]) / m / 2 + 0.42; Z.box(mix(A[0], B[0], t), mix(A[2], B[2], t), r, r, W, y - h, y + h); } } Z.box(wr[0], wr[1], 2.7, 2.2, 0, under - 1.5, under - 0.02);
  }
  /* the cloak behind it, in the steps of the plan: each a fall of folds, with a band along its edge */
  const C = T.cloak; for (let i = 0; i < C.n; i++) {
    const y = g.top - C.rise * (i + 1), x1 = -g.waist[0] - C.run * i, x0 = x1 - C.run, hw = C.hw - i * 0.12; if (y <= FLOOR + 0.5) break; const n = 60, line = (u, m) => { const e = u * (2 * hw + 2 * C.run) - C.run, z = clamp(e, 0, 2 * hw) - hw, x = e < 0 ? x0 - e : e > 2 * hw ? x0 + (e - 2 * hw) : x0, f = 0.13 * Math.sin(e * 3.1 + i) ** 2; return e < 0 ? [x, -hw + f - m] : e > 2 * hw ? [x, hw - f + m] : [x + f - m, z]; };
    S.lay(n, 2, (u, v) => { const [x, z] = line(u, 0); return [x, mix(FLOOR - 0.1, y - 0.9, v), z]; }, (u) => [ROBE, 1 - 0.35 * Math.sin((u * (2 * hw + 2 * C.run) - C.run) * 3.1 + i) ** 2], { out: 1 });
    S.lay(n, 1, (u, v) => { const [x, z] = line(u, 0.1); return [x, mix(y - 0.95, y, v), z]; }, (u, v) => [BAND, 1, u * 12, v], { out: 1 }); S.lay(n, 1, (u, v) => { const [x, z] = line(u, 0.1); return v ? [x1 + 0.6, y, z] : [x, y, z]; }, () => [MARBLE, 0.95], { out: 1 });
    box((x0 + x1) / 2, FLOOR, y, 0, C.run / 2 + 0.01, hw, true);
  }
  /* what is solid: the robe by its own outline, in slices; the capes; the head with its hood */
  const ring = (y) => Array.from({ length: 20 }, (_, i) => { const a = i / 20 * TAU, [hx, hz] = half(y), [x, z] = oblong(a, hx, hz); return X(x * 0.975, z * 0.975); }); for (let i = 0; i < 14; i++) { const a = mix(FLOOR, 59.2, i / 14), b = mix(FLOOR, 59.2, (i + 1) / 14); Z.prism(ring((a + b) / 2), i ? a : -50, b); }
  /* the shoulders and the roots of the sleeves: tiles of footing at the height of what is drawn over each, read off the sheets themselves */
  { const W = 0.7, on = new Map(); for (const [a, b] of worn) for (let i = a; i < b; i++) { const x = S.p[i * 3], y = S.p[i * 3 + 1], z = S.p[i * 3 + 2]; if (S.n[i * 3 + 1] < 0.05 || Math.abs(z) > 8.6 || y < 58.9) continue; const id = Math.round(x / W) + ',' + Math.round(z / W); if (on.has(id)) on.get(id).push(y); else on.set(id, [y]); }
    for (const [id, all] of on) { const [x, z] = id.split(',').map((v) => v * W), high = Math.max(...all), up = all.filter((y) => y > high - 0.9), h = up.reduce((q, y) => q + y, 0) / up.length; if (Math.abs(x) < 2.4 && Math.abs(z) < 2.4) continue; box(x, 58.75, h, z, W / 2, W / 2, true); } box(0, 58.7, 63.2, 0, 2.4, 2.4, true); }
  box(-0.3, 63.2, 69.4, 0, 2.5, 2.7); box(-0.3, 69.4, 70.3, 0, 1.7, 1.8); box(-0.3, 70.3, 70.95, 0, 0.8, 0.9, true); box(2, 63.2, 69.4, 0, 0.9, 1.9);
  /* and along both sides of the bridge a band of the same inlay, under a gilt moulding */
  const B = T.bridge, D = new Sheets(); for (const q of [-1, 1]) for (const [za, zb] of [[B.z0, B.z1]]) { const x = q * (B.hw + 0.05), len = zb - za; D.lay(Math.round(len / 4), 1, (u, v) => [x, B.y - 1.5 + 1.2 * v, za + len * u], (u, v) => [BAND, 1, u * len / 1.2, v], { out: q > 0 ? -1 : 1 }); D.lay(1, 6, (u, v) => { const a = (v - 0.5) * PI; return [x + q * 0.13 * Math.cos(a), B.y - 0.18 + 0.13 * Math.sin(a), u ? zb : za]; }, () => [GILT, 1], { out: q > 0 ? 1 : -1 }); D.lay(1, 6, (u, v) => { const a = v * PI; return [q * (B.hw - 0.2) + 0.17 * Math.cos(a), B.y + 1.0 + 0.1 * Math.sin(a), u ? zb : za]; }, () => [GILT, 1]); }
  k.group.add(S.mesh('vault:giant', X)); k.group.add(D.mesh('vault:bridge-band', (x, z) => [x, z]));
}
