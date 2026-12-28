/* global THREE */
/* Water's great gate, DRAWN FOR A CHOICE and seen on two test links only (Session 3712; docs/regions/vault-great-gate.md):
   what both drafts are made of. Nothing here is drawn, or solid, until a link's flag asks for it (`ironhaven-greatgate.js`).

   `Stone`   the gate's carved stone: blocks swept along a ring or up a pillar, with a channel sunk down the middle of their
             face for the writing, each block a little out of true. It carries its own measure (`uv`, metres along and
             across), so the courses follow a ring round
   `Script`  the writing: strips laid in the channels, on the hall's walls, or anywhere. The signs are the other gates'
             own (kit.js, `SURF.script`), and what is new is that they are at work: they run in rows with gaps, light goes
             along the rows, a bell sends a ring of it through the whole place, and it is brighter under water.
             One material, one mesh a place: relief and light, never a lamp */
import { U, HEAD, FOG, lambert } from '../render/shared.js';
import { GLOW } from './glow.js';
import { T } from './ironhaven-vault-plan.js';
import { VAULT_U, PARS, WETTED, LIGHTED } from './ironhaven-vault-stone.js';

export const LAKE_U = { uTide: { value: 215 }, uMove: { value: 0 }, uRing: { value: 0 } };   /* the lake's own top, for what stands out of doors */
export const BELL_U = { uFrom: { value: new THREE.Vector3(5, 60, -57) }, uPower: { value: 1 } };
/* a frame to draw in: u to the right as one looks at the face, y the height, d the depth into the rock. `n` is the way it looks */
export const frame = (x, z, nx, nz) => { const l = Math.hypot(nx, nz), a = nx / l, b = nz / l; const f = (u, y, d) => [x + b * u - a * d, y, z - a * u - b * d]; f.yaw = Math.atan2(a, b); f.n = [a, b]; return f; };

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export class Stone {
  constructor(seed = 3712, lit = 1) { this.lit = lit; this.p = []; this.n = []; this.c = []; this.u = []; this.s = seed >>> 0; this.col = [1, 1, 1]; this.k = 0; }
  rnd() { this.s = (Math.imul(this.s, 1664525) + 1013904223) >>> 0; return this.s / 4294967296; }
  ink(hex, kind = 0) { const c = new THREE.Color(hex); this.col = [c.r * this.lit, c.g * this.lit, c.b * this.lit]; this.k = kind; return this; }
  tri(a, b, c, ua, ub, uc, k = 1) {
    const e = sub(b, a), f = sub(c, a), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(n[0], n[1], n[2]); if (l < 1e-6) return;
    for (const [q, w] of [[a, ua], [b, ub], [c, uc]]) { this.p.push(q[0], q[1], q[2]); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.c.push(this.col[0] * k, this.col[1] * k, this.col[2] * k); this.u.push(w[0], w[1], this.k); }
  }
  quad(a, b, c, d, ua, ub, uc, ud, k = 1) { this.tri(a, b, c, ua, ub, uc, k); this.tri(a, c, d, ua, uc, ud, k); }
  /* a course of blocks along a path. `at(s, r, d)`: the place s metres along, r across, d deep. `prof`: the face's section, [r, d]
     from one side round the front to the other. `skip(s)`: gone. `each(i, s0, s1, jr, jd)`: told of every block that stands */
  sweep(at, s0, s1, step, prof, o = {}) {
    const n = Math.max(1, Math.round((s1 - s0) / step)), jit = o.jit === undefined ? 0.2 : o.jit; let last = null, run = [0]; for (let i = 1; i < prof.length; i++) run.push(run[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
    const row = (s, jr, jd) => prof.map(([r, d]) => at(s, r + jr, d + jd)), cap = (R, s) => { for (let i = 1; i < R.length - 1; i++) this.tri(R[0], R[i], R[i + 1], prof[0], prof[i], prof[i + 1], 0.92); void s; };
    for (let i = 0; i < n; i++) {
      const a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n; if (o.skip && o.skip((a + b) / 2)) { if (last) cap(last.R, a); last = null; continue; }
      const jr = (this.rnd() - 0.5) * jit, jd = (this.rnd() - 0.5) * jit * 1.4, k = 0.88 + 0.2 * this.rnd(), sub_ = o.fine || 1; let A = row(a, jr, jd);
      if (last) for (let q = 1; q < prof.length; q++) this.quad(last.R[q - 1], last.R[q], A[q], A[q - 1], [a, run[q - 1]], [a, run[q]], [a, run[q]], [a, run[q - 1]], 0.55); else cap(A, a);
      for (let m = 0; m < sub_; m++) { const u0 = a + (b - a) * m / sub_, u1 = a + (b - a) * (m + 1) / sub_, B = row(u1, jr, jd); for (let q = 1; q < prof.length; q++) this.quad(A[q - 1], A[q], B[q], B[q - 1], [u0, run[q - 1]], [u0, run[q]], [u1, run[q]], [u1, run[q - 1]], k * (prof[q][2] || 1)); A = B; }
      last = { R: A }; if (o.each) o.each(i, a, b, jr, jd);
    }
    if (last) cap(last.R, s1); return this;
  }
  /* a block by eight corners given by a frame: u0..u1, y0..y1, d0..d1 */
  block(f, u0, u1, y0, y1, d0, d1, k = 1) {
    const P = (u, y, d) => f(u, y, d), q = (a, b, c, d, ua, ub, uc, ud, s) => this.quad(a, b, c, d, ua, ub, uc, ud, s * k);
    q(P(u0, y0, d0), P(u1, y0, d0), P(u1, y1, d0), P(u0, y1, d0), [u0, y0], [u1, y0], [u1, y1], [u0, y1], 1);
    q(P(u0, y0, d1), P(u1, y0, d1), P(u1, y1, d1), P(u0, y1, d1), [u0, y0], [u1, y0], [u1, y1], [u0, y1], 0.8);
    q(P(u0, y0, d0), P(u1, y0, d0), P(u1, y0, d1), P(u0, y0, d1), [u0, d0], [u1, d0], [u1, d1], [u0, d1], 0.6);
    for (const [u, s] of [[u0, 0.9], [u1, 0.9]]) q(P(u, y0, d0), P(u, y0, d1), P(u, y1, d1), P(u, y1, d0), [d0, y0], [d1, y0], [d1, y1], [d0, y1], s);
    q(P(u0, y1, d0), P(u1, y1, d0), P(u1, y1, d1), P(u0, y1, d1), [u0, d0], [u1, d0], [u1, d1], [u0, d1], 1); return this;
  }
  mesh(name, material) {
    const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['aU', this.u, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    g.computeBoundingSphere(); const m = new THREE.Mesh(g, material); m.name = name; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.tris = this.p.length / 9; return m;
  }
}
/* aU.z: 0 the gate's stone, 1 the rock it stands in, 2 the dark behind and within */
const FACE = /* glsl */`
      vec3 nn = normalize(vWN) * (gl_FrontFacing ? 1.0 : -1.0), wp = vWPos; float up = abs(nn.y); vec2 uv = vU.xy;
      float n1 = texture2D(noiseTex, uv * 0.031 + wp.y * 0.004).r, n2 = texture2D(noiseTex, uv * 0.19).g, n3 = texture2D(noiseTex, uv * 0.83).b;
      if (vU.z < 0.5) {
        vec2 q = uv / vec2(2.9, 1.7); q.x += floor(q.y) * 0.41; vec2 f = fract(q), cell = floor(q); float tone = texture2D(noiseTex, cell * 0.0731 + 0.37).a, px = max(fwidth(q.x), fwidth(q.y)), w = max(0.02, px), k = clamp(0.03 / w, 0.2, 1.0);
        float joint = smoothstep(0.0, w, f.x) * smoothstep(1.0, 1.0 - w, f.x) * smoothstep(0.0, w * 1.7, f.y) * smoothstep(1.0, 1.0 - w * 1.7, f.y);
        diffuseColor.rgb *= (0.78 + 0.4 * tone) * mix(1.0 - 0.6 * k, 1.0, joint) * (0.86 + 0.24 * n3);
        diffuseColor.rgb *= 0.78 + 0.36 * texture2D(noiseTex, vec2((wp.x + wp.z) * 0.11, wp.y * 0.014)).r;
        float lich = smoothstep(0.66, 0.8, n2 + 0.2 * n3 - 0.06); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.22, 1.24, 1.1) + 0.03, lich * 0.45);
        MOSS
      } else if (vU.z < 1.5) {
        float bed = texture2D(noiseTex, vec2((wp.x - wp.z) * 0.006, wp.y * 0.09)).g; diffuseColor.rgb *= (0.7 + 0.6 * bed) * (0.82 + 0.3 * texture2D(noiseTex, vec2(wp.x + wp.y, wp.z) * 0.09).b);
        float gr = smoothstep(0.42, 0.62, nn.y + 0.25 * (texture2D(noiseTex, wp.xz * 0.05).r - 0.5)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.115, 0.036) * (0.75 + 0.6 * texture2D(noiseTex, wp.xz * 0.21).g), gr);
      } else diffuseColor.rgb *= 0.8 + 0.4 * n2;`;
const MOSS = `float moss = max(smoothstep(0.35, 0.8, nn.y) * smoothstep(0.22, 0.48, n2 + 0.2 * n1), smoothstep(0.62, 0.8, texture2D(noiseTex, wp.xy * 0.03 + wp.z * 0.021).r + 0.12 * n3) * smoothstep(0.35, 0.6, n2)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.145, 0.045) * (0.7 + 0.6 * n3), moss * 0.78);`;
const made = {};
/* `own`: a water height of its own, where it stands in water that is not the hall's (the last pool's) */
export function gateStone(where, own) {
  const id = where + (own ? ':own' : ''); if (made[id]) return made[id]; const hall = where === 'hall';
  return (made[id] = lambert({ vertexColors: true, side: THREE.DoubleSide }, {
    key: 'greatgate-' + id, uniforms: hall ? { ...VAULT_U, ...(own ? { uTide: own } : {}) } : LAKE_U,
    vpars: 'attribute vec3 aU; varying vec3 vU; varying vec3 vWN;', vnormal: 'vU = aU; vWN = normal;',
    fpars: (hall ? PARS : 'uniform float uTide; varying vec3 vWN; uniform sampler2D noiseTex;') + ' varying vec3 vU;',
    fcolor: `{${FACE.replace('MOSS', hall ? '' : MOSS)}
      ${hall ? `float over = wp.y - uTide; ${WETTED}` : `float w0 = wp.y - 216.5 + (n1 - 0.5) * 0.9, wet = 1.0 - smoothstep(-0.1, 0.35, w0), lime = smoothstep(-0.2, 0.2, w0) * (1.0 - smoothstep(0.3, 1.1, w0));
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * 0.42, vec3(0.05, 0.075, 0.035), 0.55 * n2), wet); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.52, 0.46), lime * 0.35);`}
    }`,
    flight: hall ? `{${LIGHTED}}` : '',
  }));
}

/* ---- the writing */
export class Script {
  constructor() { this.p = []; this.r = []; this.q = []; this.ix = []; this.m = 0; this.lane = 0; this.on = 1; this.lift = 1; }
  /* a strip: `at(s, w)` is the place s metres along and w across (−1 to 1). `hw`: half its width; `size`: how tall a sign is (0: a plain
     thread of light); `str`: how strong. Several strips may be one line that goes on: `from` is where its measure begins */
  strip(at, s0, s1, hw, size, str, o = {}) {
    const n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / (o.step || 3))), b = this.p.length / 3, lane = o.lane === undefined ? this.lane++ : o.lane; if (size) this.m += Math.abs(s1 - s0);
    for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; for (const w of [-1, 1]) { const P = at(s, w); this.p.push(P[0], P[1], P[2]); this.r.push(s + (o.from || 0), w * hw, hw, str); this.q.push(size, lane % 97); } if (i < n) { const k = b + i * 2; this.ix.push(k, k + 1, k + 3, k, k + 3, k + 2); } }
    return this;
  }
  /* a lane of signs between its two threads */
  lane3(at, s0, s1, hw, size, str, o = {}) {
    const inner = (lo, hi) => (s, w) => at(s, (lo + hi) / 2 + (hi - lo) / 2 * w), g = o.gap || 0.24, t = o.thread || Math.max(0.02, hw * 0.04), lane = this.lane++;
    this.strip(at, s0, s1, hw, size, str, { ...o, lane }); for (const e of [-1, 1]) { const c = e * (1 + g), h = t / hw; this.strip(inner(c - h, c + h), s0, s1, t, 0, str * 0.8, { ...o, lane: lane + 31 * e + 40 }); } return this;
  }
  mesh(name, where, k = 1, own = null) {
    if (!this.p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(this.r, 4)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(this.q, 2)); g.setIndex(this.ix); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, scriptMaterial(where, k, own)); m.name = name; m.matrixAutoUpdate = false; m.renderOrder = 6; m.castShadow = m.receiveShadow = false; m.userData.tris = this.ix.length / 3; m.userData.metres = Math.round(this.m); return m;
  }
}
export function scriptMaterial(where, power, own) {
  const hall = where === 'hall', c = GLOW.water;
  return new THREE.ShaderMaterial({
    uniforms: { ...U, ...(hall ? VAULT_U : LAKE_U), ...BELL_U, ...(own ? { uTide: own } : {}), uK: { value: power }, uCol: { value: new THREE.Vector3(c[0], c[1], c[2]) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
    vertexShader: 'attribute vec4 aR; attribute vec2 aQ; varying vec4 vR; varying vec2 vQ; varying vec3 vW; void main(){ vR = aR; vQ = aQ; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`${HEAD}\n${FOG}
uniform sampler2D noiseTex; uniform float uTide; uniform float uMove; uniform float uRing; uniform vec3 uFrom; uniform float uK; uniform vec3 uCol; uniform float uNight;${hall ? ' uniform vec4 uCall;' : ''} varying vec4 vR; varying vec2 vQ; varying vec3 vW;
void main(){
  float deep = uTide - vW.y, sunk = smoothstep(0.0, 0.3, deep); vec2 q = vec2(vR.y, vR.x);
  q += sunk * 0.07 * (texture2D(noiseTex, vW.xz * 0.11 + vW.y * 0.07 + uTime * 0.03).rg - 0.5);
  float lane = vQ.y, a = 0.0, k, run;
  if (vQ.x > 0.0) {
    /* rows of signs that go along the strip: as many as it is wide for */
    float rows = max(1.0, floor(vR.z * 2.0 / vQ.x + 0.5)); vec2 g = vec2((q.x / (vR.z * 2.0) + 0.5) * rows, q.y / vQ.x), gc = floor(g), gf = fract(g); gc.x += lane * 7.0;
    float r = texture2D(noiseTex, gc * 0.137).r, r2 = texture2D(noiseTex, gc * 0.071 + 0.5).g, fw = max(fwidth(g.y), fwidth(g.x)), e = clamp(fw, 0.02, 0.5);
    float cellK = smoothstep(0.18 - e, 0.18 + e, gf.x) * smoothstep(0.82 + e, 0.82 - e, gf.x) * smoothstep(0.1 - e, 0.1 + e, gf.y) * smoothstep(0.9 + e, 0.9 - e, gf.y);
    float glyph = min(step(0.5, fract(r * 7.0 + gf.y * (1.0 + floor(r2 * 3.0)))) + (1.0 - smoothstep(0.07, 0.07 + e, abs(gf.x - 0.5))) * step(0.4, r2), 1.0) * cellK;
    /* a row is written in lengths, with gaps, as a line of working is */
    float len = floor(g.y / 7.0), word = step(0.47, texture2D(noiseTex, vec2(gc.x * 0.173, len * 0.0917) + 0.2).a + 0.1 * step(fract(g.y / 7.0), 0.4));
    k = mix(glyph, 0.36, smoothstep(0.35, 0.9, fw)) * mix(0.05, 1.0, word); a = 0.3 * smoothstep(1.0, 0.9, abs(vR.y) / vR.z);
    float ph = fract(q.y / 26.0 - uTime * (0.16 + 0.12 * fract(gc.x * 0.37)) + fract(gc.x * 0.618)); run = smoothstep(0.0, 0.02, ph) * smoothstep(0.3, 0.0, ph);
  } else {
    float w = fwidth(vR.y) / vR.z; k = min(1.0, 1.4 / (1.0 + w)); float ph = fract(vR.x / 40.0 - uTime * 0.22 + lane * 0.618); run = smoothstep(0.0, 0.02, ph) * smoothstep(0.24, 0.0, ph); k *= 0.75;
  }
  float d = distance(vW, uFrom), front = (1.0 - uRing) * 190.0, bell = uRing > 0.002 ? exp(-pow((d - front) / 9.0, 2.0)) * 3.0 + 0.7 * step(d, front) * uRing : 0.0;
  float breath = 0.84 + 0.16 * sin(uTime * 0.6 + vW.x * 0.06 + vW.y * 0.13), str = vR.w * uK * breath * (0.62 + 1.5 * run + bell + 0.6 * abs(uMove));
  ${hall ? `/* called home (Session 3833): the front of it runs in to the gate's foot from the furthest line there is, and leaves each burning behind it; and once the gate is open, waves of it go on */
  if (uCall.z > 0.0 || uCall.w > 0.0) { float hd = distance(vW, vec3(${(T.heart.front - 1).toFixed(1)}, ${(T.deep.y + 1).toFixed(1)}, ${T.heart.z.toFixed(1)})), past = hd - uCall.x, trail = past > 0.0 ? 2.6 * exp(-past / 9.0) + 0.9 * exp(-past / 45.0) : 3.2 * exp(-past * past / 5.0); str = mix(str, vR.w * uK * (uCall.y * breath * (0.5 + 0.8 * run) + trail * (0.55 + 0.6 * run)), uCall.z);
    float wv = fract(hd / 30.0 + uTime * 0.34); str *= 1.0 + 1.5 * uCall.w * exp(-hd / 60.0) * smoothstep(0.0, 0.05, wv) * smoothstep(0.42, 0.05, wv); }` : ''}
  /* through the water: the way the light has come through it, and brighter there than in the air */
  vec3 V = cameraPosition - vW; float dist = length(V); float through = V.y > deep ? dist * max(deep, 0.0) / max(V.y, 0.01) : dist; float seen = exp(-max(through, 0.0) * ${hall ? '0.026' : '0.05'}); 
  float slant = mix(0.35, 1.0, smoothstep(0.02, 0.3, abs(V.y) / dist));
  str *= mix(1.0, ${hall ? '1.9' : '1.7'} * seen * (cameraPosition.y > uTide ? slant : 1.0), sunk); a *= 1.0 - sunk;
  ${hall ? '' : 'str *= mix(0.85, 1.0, uNight);   /* by day the sun is on the stone, and the writing is quieter than it is */'}
  /* the wet line: where the water stands on it, it flares */
  str *= 1.0 + 1.4 * exp(-pow(deep / 0.35, 2.0));
  vec3 col = mix(uCol, uCol * vec3(1.25, 1.04, 1.02) + 0.05, clamp(run + bell * 0.4, 0.0, 1.0)) * k * str; col = applyFog(col, vW) - applyFog(vec3(0.0), vW);
  gl_FragColor = vec4(max(col, 0.0), a); }`,
  });
}
