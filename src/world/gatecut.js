/* global THREE */
/* The Wind gate's hand (Session 3831): what its hall is cut in and written with. world/gateornate.js says where each thing goes.

   Michael, 27 Dec 2026: "The Wind Gate should be updated to look more ornate / interesting on the inside ... It should look VERY
   ornate, but also oddly alien / otherworldly with the glowing 'code' script."

     windStone()   the stone, one material for the hall: pale, every block a little proud of its joint and worn at its edge, and in
                   the great walls bundles of lines sunk as if the air had cut them. It reads the kit's own surfaces (`SURF`), so
                   what the hall was built of (world/oldgate.js) is cut in it as well; `CUT` is what is cut to a shape already
     sweep()       a moulding carried along a path: ribs, rings, rails, the lines on the floor
     Code          the writing. Each piece is a LISTING, line under line, each with its indent, its signs and its gaps, in blocks with a
                   blank between; or a RUN, lines that go along a course. A sign is a stem with bars off it, one of twenty-four, so the
                   same ones come round again. Something reads it: a mark goes down a listing line by line, goes back, does the
                   same lines again and goes on. A gust lights it as it passes, up one wall, over the vault and down the other
                   (`GLOW_U.uGlowGust`, world/gatewind.js), and so does whoever goes by it (`CODE_U.uStirred`) */
import { U, HEAD, FOG, lambert } from '../render/shared.js';
import { GLOW, GLOW_U } from './glow.js';

export const CUT = 20, FLOW = 21, SKY = 22;   /* surfaces of this material's own, past the kit's */
export const SHAFTS = [[0, -92, 7], [-16, -130, 6], [12, -168, 7]];   /* the openings in the roof (OLDGATE.shafts) */
export const CODE_U = { uStirred: { value: 0 } };   /* how fast whoever is in here is going, 0 to 1 */

const TAU = Math.PI * 2, FLT = (n) => n.toFixed(3);
/* daylight that comes down a shaft lies where it falls: on the stone under the opening, never in the air */
const DAY = 'float dayIn(vec3 p){ float d = 0.0; ' + SHAFTS.map(([x, z, r]) => `d = max(d, 1.0 - smoothstep(${FLT(r * 0.55)}, ${FLT(r + 4.5)}, length(p.xz - vec2(${FLT(x)}, ${FLT(z)}) - vec2(0.1, 0.16) * (66.0 - p.y) * 0.35)));`).join(' ') + ' return d; }';

/* the hall is dark, and what is cut in it is found by the light there is (Session 3831): how much of it falls on a place that looks the way `n` does. It comes down the three
   openings, strong under them and at an edge further off; in at the east windows and hardly at all at the west; and from the hall's end, which is pale. Overhead it goes out */
const FOUND = 'float found(vec3 p, vec3 n, vec3 V){ float k = 0.13, rim = pow(1.0 - min(1.0, abs(dot(n, V))), 3.0); vec3 L; float r;' + SHAFTS.map(([x, z, q]) => ` L = vec3(${FLT(x)}, 84.0, ${FLT(z)}) - p; r = max(0.0, length(L.xz) - ${FLT(q)}); L = normalize(vec3(L.x * 1.7, L.y * 0.75, L.z * 1.7)); k += (1.25 * max(dot(n, L), 0.0) + 0.5 * rim) * exp(-r * r / 260.0) + 0.32 * max(dot(n, L), 0.0) * exp(-r / 26.0);`).join('')
  + ` float e = exp(-(p.y - 40.0) * (p.y - 40.0) / 1500.0); k += e * (0.85 * max(n.x * 0.94 + n.y * 0.34, 0.0) * exp(-(52.0 - p.x) / 34.0) + 0.2 * max(-n.x, 0.0) * exp(-(52.0 + p.x) / 20.0));
  k = max(k, 0.3 * smoothstep(0.5, 0.8, n.y)); k *= mix(1.0, 0.42, smoothstep(30.0, 78.0, p.y)); k += 1.15 * exp(-(p.z + 107.6) * (p.z + 107.6) / 16.0) * smoothstep(20.0, 34.0, p.y) * (0.25 + 0.75 * smoothstep(-0.2, 0.7, max(-sign(p.x) * n.x * step(p.y, 66.0), max(-n.y, n.z)))) * step(p.y, 66.0) + 1.5 * exp(-(p.z + 109.75) * (p.z + 109.75) / 40.0) * step(66.0, p.y);
  float end = smoothstep(-158.0, -194.0, p.z); k = min(k, 1.15);
  /* the ends (world/gatepass.js): the passage has the day of its door behind it and the hall's before; the keeper's ground one opening, over where he stands; the hidden room its crack */
  if (p.z > -56.05) { if (p.y > 40.0) return 0.3 + 0.6 * exp(-(p.z + 56.0) / 5.0); return 0.13 + 0.8 * exp(p.z / 12.0) * (0.45 + 0.55 * abs(n.y)) + 0.6 * exp(-(p.z + 56.0) / 5.0) * (0.5 + 0.5 * max(-n.z, 0.0)); }
  if (p.z < -196.05 && abs(p.x) < 13.5) { float q = length(p.xz - vec2(0.0, -214.0)); return 0.17 + 1.0 * exp(-q * q / 105.0) * max(n.y, 0.0) + 0.7 * rim * exp(-q * q / 260.0) + 0.16 * smoothstep(8.0, 20.0, p.y) * max(n.z, 0.0); }
  return k + end * (0.3 + 0.4 * max(n.z, 0.0)) * (0.55 + 0.45 * smoothstep(-46.0, 20.0, p.y)); }`;

/* the sky, seen through an opening: blue, with cloud going by, one bank behind another */
const SKYGL = /* glsl */`
vec3 openSky(vec2 q, vec3 V){
  vec2 p = q * 0.021 + V.xy * 0.16 + vec2(uTime * 0.0045, 0.0), w = vec2(texture2D(noiseTex, p * 0.7).r, texture2D(noiseTex, p * 0.7 + 0.31).g) - 0.5;
  float a = texture2D(noiseTex, p + w * 0.16).r * 0.62 + texture2D(noiseTex, p * 2.7 + w * 0.3).g * 0.27 + texture2D(noiseTex, p * 7.1 + uTime * 0.002).b * 0.11;
  float b = texture2D(noiseTex, p * 0.55 + vec2(0.4 - uTime * 0.0022, 0.13)).g, c = smoothstep(0.44, 0.63, a), far = smoothstep(0.45, 0.75, b);
  vec3 blue = mix(vec3(0.4, 0.62, 0.9), vec3(0.17, 0.37, 0.72), clamp(V.y * 0.8 + 0.35, 0.0, 1.0)), lit = mix(vec3(0.6, 0.67, 0.76), vec3(1.05, 1.02, 0.97), smoothstep(0.5, 0.8, a));
  return mix(mix(blue, vec3(0.7, 0.78, 0.88), far * 0.55), lit, c);
}`;

let stone = null;
export function windStone() {
  return stone || (stone = lambert({ vertexColors: true }, {
    key: 'windstone', uniforms: { ...GLOW_U },
    vpars: 'attribute vec2 aSurf; varying float vSf; varying vec3 vWN; varying vec3 vOP;',
    vnormal: 'vSf = aSurf.x; vWN = normal;', vmain: 'vOP = position;',
    vlast: 'if (aSurf.y < 0.0 && dot(transformedNormal, mvPosition.xyz) > 0.02) gl_Position.z = gl_Position.w * 2.0;',
    fpars: `varying float vSf; varying vec3 vWN; varying vec3 vOP; uniform sampler2D noiseTex; uniform vec4 uWake; float kH; vec3 kEm;\n${DAY}\n${FOUND}\n${SKYGL}
      float worn(float d, float w, float a){ return smoothstep(0.0, w + a, d); }`,
    fcolor: /* glsl */`{
      vec3 nn = normalize(vWN), wp = vOP; float id = vSf, up = abs(nn.y); kH = 0.0; kEm = vec3(0.0);
      vec2 uv = up > 0.6 ? wp.xz : (abs(nn.x) > abs(nn.z) ? wp.zy : wp.xy); vec3 V = normalize(vWPos - cameraPosition);
      float n1 = texture2D(noiseTex, uv * 0.045).r, n2 = texture2D(noiseTex, uv * 0.23).g, n3 = texture2D(noiseTex, uv * 1.1).b, aa = max(fwidth(uv.x), fwidth(uv.y)), fine = 1.0 - smoothstep(0.03, 0.16, aa);
      vec3 pale = diffuseColor.rgb * vec3(2.2, 2.08, 1.9);
      if (id > 21.5 || (id > 9.5 && id < 10.5)) {   /* an opening */
        kEm = mix(openSky(up > 0.6 ? uv : uv, V), vec3(0.32, 0.2, 0.5), uCorrupt * 0.7) * (id > 21.5 ? diffuseColor.r : 1.0); diffuseColor.rgb = vec3(0.0);
      } else if (id > 8.5 && id < 9.5) { kEm = mix(vec3(1.0, 0.42, 0.08), vec3(0.6, 0.35, 1.0), uCorrupt) * (1.6 + 0.8 * sin(uTime * 9.0 + wp.x * 3.0) * n3); diffuseColor.rgb *= 0.3; }
      else if (id > 3.5 && id < 4.5) { float gr = up > 0.6 ? texture2D(noiseTex, vec2(uv.x * 0.2, uv.y * 2.2)).g : texture2D(noiseTex, vec2(uv.x * 2.2, uv.y * 0.16)).g; diffuseColor.rgb *= 0.72 + 0.45 * gr; }
      else if (id < 0.5) diffuseColor.rgb *= 0.9 + 0.2 * n2;
      else {
        vec3 st = pale; if (id < 19.5) { float lu = dot(st, vec3(0.3, 0.55, 0.15)); st = mix(st, vec3(1.05, 1.0, 0.92) * lu, 0.7) * mix(1.9, 1.0, smoothstep(0.06, 0.32, lu)); } float joint = 1.0, deep = 0.0;
        if (id < 19.5) {
          bool floor_ = up > 0.6; vec2 sz = floor_ ? vec2(2.4, 2.4) : vec2(2.7, 1.25);
          vec2 q = uv / sz; float row = floor(q.y); q.x += floor_ ? mod(row, 2.0) * 0.5 : texture2D(noiseTex, vec2(row * 0.0137 + 0.11, 0.21)).a * 3.0; vec2 f = fract(q), cell = floor(q);
          vec4 t = texture2D(noiseTex, cell * 0.0731 + 0.37); vec2 e = min(f, 1.0 - f) * sz; float d = min(e.x, e.y) + (n3 - 0.5) * 0.03, a = aa * 1.2; if (floor_) st *= 1.32;
          joint = worn(d - 0.02, 0.06, a); st *= (0.8 + 0.34 * t.a); kH = 0.045 * joint * fine; deep = 1.0 - worn(d - 0.012, 0.02, a);
          if (floor_) {
            /* a flag is plain, or combed by the air one way or another, or has a whorl in it */
            vec2 c = (f - 0.5) * sz; float k = fract(t.r * 7.31 + t.g * 3.7), in_ = worn(d - 0.16, 0.05, a), r = length(c), h = 0.0, w = 0.0;
            if (k < 0.34) { float an = floor(t.b * 4.0) * 0.785; h = 0.5 + 0.5 * sin((c.x * cos(an) + c.y * sin(an) + 0.16 * sin(c.y * 2.2 * cos(an) - c.x * 2.2 * sin(an))) * 24.0); w = 24.0; }
            else if (k < 0.56) { float an = atan(c.y, c.x); h = 0.5 + 0.5 * sin(an * 3.0 + 9.0 * log(r + 0.12)); h *= smoothstep(1.06, 0.96, r); w = 14.0; }
            else if (k < 0.7) { h = 0.5 + 0.5 * sin(r * 26.0); h *= smoothstep(1.04, 0.98, r); w = 26.0; }
            float seen = 1.0 - smoothstep(0.9, 2.6, aa * w); h = mix(0.5, h, seen) * in_ * step(0.001, w); kH += 0.02 * h * seen; st *= 1.0 - 0.34 * in_ * step(0.001, w) * (1.0 - h) * (0.4 + 0.6 * seen);
          } else if (id < 7.5 && (abs(wp.x) > 51.0 || wp.z > -57.0 || wp.z < -195.0)) {
            /* the great walls: lines the air has cut, that run up together, part and close again. What a line is, is where it began: \`s\` */
            float s = uv.x + 9.0 * (texture2D(noiseTex, vec2(uv.x * 0.009, uv.y * 0.0062) + 0.17).r - 0.5) + 2.2 * (texture2D(noiseTex, uv * 0.021 + 0.6).g - 0.5);
            float band = smoothstep(0.5, 0.54, texture2D(noiseTex, vec2(s * 0.017, 0.37)).g), g = abs(fract(s / 1.7) - 0.5) * 2.0, wd = fwidth(s) / 0.85, seen = 1.0 - smoothstep(0.5, 1.6, wd);
            float ridge = mix(0.55, smoothstep(0.02, 0.42, g), seen); kH = mix(kH, 0.2 * ridge * seen + 0.02 * joint * fine, band); st *= mix(1.0, 0.34 + 0.72 * ridge, band); deep *= 1.0 - 0.6 * band;
          }
        } else if (id > 20.5) { float s = uv.x * 0.7 + 1.6 * (n1 - 0.5); st *= 0.9 + 0.2 * smoothstep(0.2, 0.8, abs(fract(s * 1.6) - 0.5) * 2.0); }
        st *= (0.86 + 0.2 * n3) * (0.86 + 0.26 * n1); kH += 0.004 * n3 * fine;
        st *= mix(1.0, 0.3, deep); float streak = up > 0.6 ? 0.6 : texture2D(noiseTex, vec2(uv.x * 0.4, uv.y * 0.013)).r; st *= 0.76 + 0.4 * streak;
        st = mix(st, st * vec3(1.2, 1.2, 1.1) + 0.02, smoothstep(0.7, 0.84, n2 + 0.2 * n3 - 0.05) * 0.4);
        /* the day, where it lies */
        float day = dayIn(vWPos) * (0.35 + 0.65 * max(nn.y, 0.0)) * (1.0 - uCorrupt); st *= 1.0 + 0.35 * day; kEm = st * vec3(0.5, 0.56, 0.62) * day * 0.3;
        diffuseColor.rgb = st;
      }
    }`,
    fnormal: /* glsl */`{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec2 dh = clamp(vec2(dFdx(kH), dFdy(kH)), -0.2, 0.2);
      vec3 g = sign(det) * (dh.x * r1 + dh.y * r2); normal = normalize(abs(det) * normal - g + 1e-7 * normal); }`,
    /* (a fire's light is whole: it is what is warm in what falls here) */
    flight: '{ float k = vSf < 19.5 && vSf > 0.5 || vSf > 19.5 ? found(vWPos, normalize(vWN), normalize(vWPos - cameraPosition)) : 0.5; k = mix(k, max(k, 0.5), uCorrupt); float wd = uWake.x - distance(vWPos, vec3(0.0, 1.0, -252.0)); k = k * mix(0.35 + 0.65 * uWake.y, 1.0, smoothstep(0.0, 8.0, wd)) + uWake.w * (wd > 0.0 ? 0.75 * exp(-wd / 16.0) : exp(-wd * wd / 24.0)) + 0.05 * uWake.z; float w = max(0.0, outgoingLight.r - outgoingLight.b * 1.4); outgoingLight = outgoingLight * k + (1.0 - min(k, 1.0)) * w * vec3(1.0, 0.62, 0.3) + kEm; }',
  }));
}

// ---- a moulding along a path
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const _c = new THREE.Color();
/* `P`: the path; `up`: the way the moulding's face looks, a vector or a rule (i) => vector; `prof`: its section, [side, out] from one side to the other
   (a third number shades a corner). `o`: loop, round (its section is smooth), closed, k(u) its size along the way, ends (its two ends are shut) */
export function sweep(M, P, up, prof, hex, o = {}) {
  const n = P.length, m = prof.length, R = [], E = []; _c.set(hex); const r = _c.r, g = _c.g, b = _c.b, id = o.surf || CUT, loop = !!o.loop, shut = !!o.closed;
  /* which way each side of the section looks */
  for (let j = 0; j < (shut ? m : m - 1); j++) { const p = prof[j], q = prof[(j + 1) % m], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; E.push([-dy / l, dx / l]); }
  if (o.turn) for (const e of E) { e[0] = -e[0]; e[1] = -e[1]; }
  for (let i = 0; i < n; i++) {
    const a = P[loop ? (i + n - 1) % n : Math.max(0, i - 1)], c = P[loop ? (i + 1) % n : Math.min(n - 1, i + 1)], T = unit(sub(c, a)); let B = typeof up === 'function' ? up(i) : up; const S = unit(cross(B, T)); B = cross(T, S);
    const k = typeof o.k === 'function' ? o.k(i / (n - 1)) : o.k || 1, ks = Array.isArray(k) ? k[0] : k, kb = Array.isArray(k) ? k[1] : k; R.push({ S, B, c: P[i], q: prof.map(([u, v]) => [P[i][0] + S[0] * u * ks + B[0] * v * kb, P[i][1] + S[1] * u * ks + B[1] * v * kb, P[i][2] + S[2] * u * ks + B[2] * v * kb]) });
  }
  const put = (X, j, e, t) => { const p = X.q[j], N = e, sh = (prof[j][2] === undefined ? 1 : prof[j][2]) * t; M.corner(p[0], p[1], p[2], X.S[0] * N[0] + X.B[0] * N[1], X.S[1] * N[0] + X.B[1] * N[1], X.S[2] * N[0] + X.B[2] * N[1], r * sh, g * sh, b * sh, id, 0); };
  const round = o.round ? prof.map((_, j) => { const a = E[(j + E.length - 1) % E.length], b2 = E[j % E.length]; return shut || (j > 0 && j < m - 1) ? unit([a[0] + b2[0], a[1] + b2[1], 0]) : j ? a : b2; }) : null;
  for (let i = 0; i < (loop ? n : n - 1); i++) {
    const A = R[i], C = R[(i + 1) % n], ta = o.tone ? o.tone(i / (n - 1)) : 1, tc = o.tone ? o.tone((i + 1) / (n - 1)) : 1;
    for (let j = 0; j < E.length; j++) { const w = (j + 1) % m, ea = round ? round[j] : E[j], eb = round ? round[w] : E[j]; put(A, j, ea, ta); put(C, j, ea, tc); put(C, w, eb, tc); put(A, j, ea, ta); put(C, w, eb, tc); put(A, w, eb, ta); }
  }
  if (o.ends) for (const [X, s, t] of [[R[0], -1, o.tone ? o.tone(0) : 1], [R[n - 1], 1, o.tone ? o.tone(1) : 1]]) { const T = unit(cross(X.S, X.B)), q = X.q; for (let j = 1; j + 1 < m; j++) for (const p of [q[0], q[j], q[j + 1]]) M.corner(p[0], p[1], p[2], -T[0] * s, -T[1] * s, -T[2] * s, r * 0.8 * t, g * 0.8 * t, b * 0.8 * t, id, 0); }
  return M;
}
export const rod = (r, n = 6) => Array.from({ length: n }, (_, i) => { const a = -i / n * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; });
/* half a round, for what lies on a face */
export const bead = (w, h, n = 5) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [-Math.cos(a) * w * -1, Math.sin(a) * h, 0.62 + 0.38 * Math.sin(a)]; });

// ---- the writing
export class Code {
  constructor() { this.p = []; this.r = []; this.q = []; this.ix = []; this.n = 0; }
  /* `at(s, w)`: the place s metres along and w across (-1 to 1). kind 1: a listing, its lines lie across the strip and follow one another
     along it; 2: a run, its lines go along; 3: the passage's one line; 0: a thread of light. Ten more, and it sleeps until the hall wakes (world/gateawake.js). `size`: how tall a line is, gap and all */
  strip(kind, at, s0, s1, hw, size, str, o = {}) {
    const n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / (o.step || 4))), b = this.p.length / 3, seed = o.seed === undefined ? (this.n++ * 7) % 89 : o.seed, f = o.from || 0;
    for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; for (const w of [-1, 1]) { const P = at(s, w); this.p.push(P[0], P[1], P[2]); this.r.push(s - s0 + f, w * hw, hw, str); this.q.push(size, seed, kind); } if (i < n) { const k = b + i * 2; this.ix.push(k, k + 1, k + 3, k, k + 3, k + 2); } }
    return this;
  }
  list(at, s0, s1, hw, size, str = 1, o) { return this.strip(1, at, s0, s1, hw, size, str, o); }
  run(at, s0, s1, hw, size, str = 1, o) { return this.strip(2, at, s0, s1, hw, size, str, o); }
  thread(at, s0, s1, hw, str = 1, o) { return this.strip(0, at, s0, s1, hw, 1, str, o); }
  mesh(name) {
    if (!this.p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(this.r, 4)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(this.q, 3)); g.setIndex(this.ix); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, codeMaterial()); m.name = name; m.matrixAutoUpdate = false; m.renderOrder = 6; m.castShadow = m.receiveShadow = false; return m;
  }
}
let ink = null;
export function codeMaterial() {
  if (ink) return ink; const c = GLOW.wind;
  return (ink = new THREE.ShaderMaterial({
    uniforms: { ...U, ...GLOW_U, ...CODE_U, uCol: { value: new THREE.Vector3(c[0], c[1], c[2]) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
    vertexShader: 'attribute vec4 aR; attribute vec3 aQ; varying vec4 vR; varying vec3 vQ; varying vec3 vW; void main(){ vR = aR; vQ = aQ; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`${HEAD}\n${FOG}
uniform sampler2D noiseTex; uniform vec4 uGlowGust; uniform vec3 uCol; uniform float uStirred; uniform vec4 uWake; varying vec4 vR; varying vec3 vQ; varying vec3 vW;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
/* one sign in its cell: a stem, and bars off it at three heights, by its number. How far inside a stroke, 0 to 1 */
float sign_(vec2 f, float n, float e){
  float h1 = hash(vec2(n, 3.0)), h2 = hash(vec2(n, 11.0)), h3 = hash(vec2(n, 23.0)), h4 = hash(vec2(n, 41.0)), x0 = h1 < 0.4 ? 0.5 : h1 < 0.72 ? 0.27 : 0.73, t = 0.085, k = 0.0;
  /* the stem is a reed, bowed by a wind; its bars bend with it, and half of them do not touch it */
  float bow = (h3 - 0.5) * 0.34, bx = bow * (4.0 * (f.y - 0.5) * (f.y - 0.5) - 0.5), box = smoothstep(0.08 - e, 0.08 + e, f.y) * smoothstep(0.92 + e, 0.92 - e, f.y);
  float gx = f.x - x0 - bx, stem = smoothstep(t + e, t - e, abs(gx)) * box; if (h4 > 0.8) stem *= smoothstep(0.42 - e, 0.42 + e, f.y); else if (h4 < 0.2) stem *= smoothstep(0.6 + e, 0.6 - e, f.y);
  k = stem; float had = 0.0;
  for (int i = 0; i < 3; i++) { float fi = float(i), hb = hash(vec2(n, 60.0 + fi)), y = 0.8 - 0.3 * fi, l = hb < 0.34 || had > 1.5 ? 0.0 : 0.22 + 0.24 * hash(vec2(n, 80.0 + fi)), sd = h1 < 0.4 ? (hash(vec2(n, 90.0 + fi)) < 0.5 ? -1.0 : 1.0) : h1 < 0.72 ? 1.0 : -1.0, free = step(0.5, hash(vec2(n, 70.0 + fi))) * 0.19;
    had += step(0.01, l); float dx = gx * sd, yb = y + (0.5 - h3) * 0.5 * dx + 0.55 * dx * dx * (hb > 0.66 ? 1.0 : -1.0); k = max(k, step(0.01, l) * smoothstep(-e, e, dx + t - free) * smoothstep(l + 0.04 + e, l + 0.04 - e, dx) * smoothstep(t + e, t - e, abs(f.y - yb))); }
  if (h2 > 0.72) k = max(k, smoothstep(0.1 + e, 0.1 - e, length((f - vec2(x0 + (x0 > 0.6 ? -0.36 : 0.36), h3 > 0.5 ? 0.2 : 0.5)) * vec2(0.8, 1.0))));   /* a seed, let go */
  return k;
}
float heft = 1.0;
/* what stands at a column of a line: x how much ink, y whether the line reaches so far */
vec2 ink_(float ln, float col, vec2 f, float cols, float e, float far){
  float seed = floor(vQ.y + 0.5), blk = floor(ln / 7.0), in_ = mod(ln, 7.0), hb = hash(vec2(blk, seed + 1.0)), hl = hash(vec2(ln, seed + 2.0));
  /* a block of lines: its head stands out, what follows is set in, once or twice, and the last comes back */
  float dent = floor(hb * 2.0) * 2.0 + (in_ < 0.5 ? 0.0 : in_ < 5.5 ? 2.0 + 2.0 * step(0.55, hash(vec2(floor(in_ * 0.5), blk + seed))) : 0.0); dent = min(dent, floor(cols * 0.4));
  float len = dent + 2.0 + floor((cols - dent - 1.0) * (0.25 + 0.75 * hl)), blank = in_ > 5.5 ? step(hb, 0.62) : step(hl, 0.06);
  float on = step(dent, col) * step(col, min(len, cols) - 0.5) * (1.0 - blank);
  float gap = step(hash(vec2(col, ln * 1.7 + seed)), 0.19) * step(dent + 1.5, col); on *= 1.0 - gap;
  float n = floor(hash(vec2(col * 1.3 + 5.0, ln + seed * 3.0)) * 24.0); if (abs(col - dent) < 0.5) n = floor(hb * 5.0);   /* a line begins with one of a few */
  heft = 0.6 + 4.4 * pow(hash(vec2(ln * 3.1, seed + 9.0)), 4.0);   /* some lines burn, most are banked */
  return vec2(on * mix(sign_(f, n, e), 0.3, far), on);
}
void main(){
  float slept = step(9.5, vQ.z), kind = vQ.z - 10.0 * slept, bright = 1.0, k = 0.0, a = 0.0, head = 0.0, seed = floor(vQ.y + 0.5);
  if (kind > 0.5) {
    float size = vQ.x, hw = floor(vR.z * 1000.0 + 0.5) / 1000.0, cw = size * 0.6, along = vR.x, over = vR.y + vR.z, lnf, cx, cols;
    if (kind < 1.5) { lnf = along / size; cols = floor(hw * 2.0 / cw + 0.001); cx = (over - (hw * 2.0 - cols * cw) * 0.5) / cw; }
    else { float rows = max(1.0, floor(hw * 2.0 / size + 0.5)), page = 26.0; float r = over / (vR.z * 2.0) * rows; cols = page; cx = along / cw; float pg = floor(cx / page); cx -= pg * page; lnf = (rows - 1.0 - floor(r)) + 1.0 - fract(r) + pg * 3.0 + seed; }
    float ln = floor(lnf), fy = fract(lnf), col = floor(cx); vec2 f = vec2(fract(cx), 1.0 - (fy - 0.12) / 0.76); float e = clamp(max(fwidth(cx), fwidth(lnf)) * 0.75, 0.015, 0.45), far = smoothstep(0.22, 0.5, max(fwidth(cx), fwidth(lnf)));
    float inside = step(0.0, cx) * step(cx, cols) * step(0.0, f.y) * step(f.y, 1.0); vec2 q = ink_(ln, col, f, cols, e, far) * inside; k = q.x; bright = heft;
    /* it is cut: the sign's upper edge is in shadow, and its lower catches */
    float cutAt = far < 0.5 ? ink_(ln, col, f + vec2(0.05, 0.075), cols, e, far).x * inside : 0.0; a = mix(clamp(max(k * 0.96, cutAt * 0.8), 0.0, 1.0), 0.5 * q.y, far);
    /* what reads it: ten lines, done over and over, then the next ten */
    float T = uTime * 5.0 + seed * 13.7, turn = floor(T / 40.0), ten = floor(hash(vec2(turn, seed)) * 7.0) * 10.0 + mod(floor(T), 10.0), m = mod(ln - (kind > 1.5 ? seed : 0.0), 80.0), back = mod(ten - m, 80.0);
    head = back < 0.5 ? smoothstep(fract(T) * cols * 1.3, fract(T) * cols * 1.3 - 3.0, col) * 1.6 : 0.8 * exp(-back * 0.55);
  } else { float w = fwidth(vR.y) / vR.z; k = min(1.0, 1.5 / (1.0 + w)); float ph = fract(vR.x / 34.0 - uTime * 0.16 + seed * 0.618); head = smoothstep(0.0, 0.02, ph) * smoothstep(0.2, 0.0, ph); a = 0.0; }
  /* the gust's path: up the west wall, over the vault, down the east; what stands between takes it as it passes */
  float wall = smoothstep(40.0, 50.0, abs(vW.x)) * step(vW.y, 70.0), path = mix(164.0 + vW.x + (vW.y - 10.0) * 0.35, vW.x < 0.0 ? vW.y + 46.0 : 282.0 - vW.y, wall), front = (uGlowGust.x + 80.0) / 160.0 * 328.0, d = (path - front) * uGlowGust.w, g = uGlowGust.y * (d > 0.0 ? exp(-d * d / 90.0) : exp(d / 30.0));
  float by = distance(vW, uPlayer + vec3(0.0, 1.0, 0.0)), stir = exp(-by * by / 42.0) * (0.35 + 1.3 * uStirred);
  float end = 0.62 + 0.75 * smoothstep(-70.0, -188.0, vW.z), breath = 0.86 + 0.14 * sin(uTime * 0.6 + vW.x * 0.06 + vW.y * 0.13 + vW.z * 0.045);
  /* the passage's one line: a light that sets out from whoever is there and runs on ahead of them, into the hall */
  if (kind > 2.5) { float on = uPlayer.z - vW.z, run = fract(uTime / 2.6) * 34.0, b = run - on; head = on > 0.0 && b > 0.0 ? 1.5 * exp(-b / 5.0) * smoothstep(34.0, 24.0, on) : 0.0; stir *= 0.4; bright = 1.4; }
  float str = bright * vR.w * end * breath * (0.34 + 0.8 * uWake.z + 4.5 * head + 44.0 * g + 15.0 * stir);
  /* the hall waking: all of it out, and then lit behind one front that goes out from the ring */
  { float wd = uWake.x - distance(vW, vec3(0.0, 1.0, -252.0)); str = str * mix(uWake.y, 1.0, smoothstep(0.0, 6.0, wd)) + vR.w * end * uWake.w * (wd > 0.0 ? 34.0 * exp(-wd / 7.0) + 9.0 * exp(-wd / 60.0) : 30.0 * exp(-wd * wd / 8.0));
    /* what sleeps is on the stone and cannot be seen until then */
    if (slept > 0.5) { float seen = clamp(uWake.z + uWake.w * step(0.0, wd), 0.0, 1.0); str = (str - vR.w * bright * end * breath * 0.34) * seen; a *= seen; k *= seen; } }
  vec3 col = mix(uCol, vec3(0.62, 0.3, 1.0), uCorrupt) * k * str; col = applyFog(col, vW) - applyFog(vec3(0.0), vW); 
  gl_FragColor = vec4(max(col, 0.0), a * 0.92); }`,
  }));
}
