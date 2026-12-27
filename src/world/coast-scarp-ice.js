/* global THREE */
/* On from the room behind the Coast's great falls (Session 3811; docs/story/the-sitters.md, row 4): the way into the rock, wet, then
   dripping, then white with frost, then ice, and the long gallery a creature of ice holds, with an old stone in a small round
   chamber at its end. This file is the place: its plan, its rock and ice, what holds a body, its dark and its light. What happens
   there is coast-scarp-ice-run.js.

   The cave is one plan (`COMPS`: runs and rounds, each with its half width and its height), and all else is read off it: how far a
   place is from the nearest wall (`field`), the roof over it, the drawn rock, the walls a body meets, the dark. Change a number of the
   plan and the rest follows. It bends back on itself: the way in goes west from the room, turns in a round place (`ICE.meet`), and
   the gallery comes back east beside it to the cliff's face, forty metres from where it left it.
   Every number is a first guess */
import { rng, clamp, smooth, fbm, vnoise } from '../core/util.js';
import * as Land from './land.js';
import * as P from './coast-plan.js';
import { Mesher, SURF } from './kit.js';
import { under } from './under.js';
import { gloomMap } from '../render/gloom.js';
import { GLOWS } from './cavedark.js';
import { U, lambert } from '../render/shared.js';

const Y0 = P.FALLS.ledge + 0.2, SPRING = 1.5;
export const ICE = {
  y: Y0, door: { z: -77, hw: 0.9, h: 2.2 }, back: -589.95, face: -577,
  meet: { x: -633.2, z: -87, r: 3.1 }, z: -87, half: 1.25, x0: -630.4, x1: -590.8,
  room: { x: -587.7, z: -87, r: 3.2 }, wall: -583.7, stone: { x: -587.7, z: -89.45, r: 0.42 },
  /* the niches: where along the gallery, and which side (1 south) */
  niches: [[-622, 1], [-612.5, -1], [-602.5, 1]], deep: 1.25,
};
const I = ICE;
/* the floor falls 1.2 m from both ends to the turning place: what is thrown down the gallery slides toward the way out */
export const floorY = (x) => Y0 - 1.2 * smooth(-593, -629, x);
/* the way in: x, z, half width, height */
const WAY = [[-588.6, -77, 1.0, 2.6], [-591.6, -77, 1.1, 2.8], [-595.5, -76.4, 2.0, 3.7], [-600, -77.2, 1.45, 3.2], [-605.5, -78.6, 1.75, 3.9], [-611, -77.4, 1.3, 3.0], [-617, -78.2, 1.25, 2.9], [-623, -78.6, 1.05, 2.7], [-628, -81.2, 0.92, 2.5], [-631.6, -84.9, 0.95, 2.6]];
const COMPS = [];
for (let i = 0; i < WAY.length - 1; i++) COMPS.push({ a: WAY[i], b: WAY[i + 1], way: true });
COMPS.push({ a: [I.meet.x, I.meet.z, I.meet.r, 4.1], b: [I.meet.x + 0.01, I.meet.z, I.meet.r, 4.1] });
COMPS.push({ a: [I.meet.x, I.z, I.half, 3.15], b: [I.room.x, I.z, I.half, 3.15] });
for (const [x, s] of I.niches) COMPS.push({ a: [x, I.z + s * 0.4, 0.68, 2.5], b: [x, I.z + s * (I.half + I.deep - 0.68), 0.7, 2.4], niche: true });
COMPS.push({ a: [I.room.x, I.room.z, I.room.r, 4.5], b: [I.room.x + 0.01, I.room.z, I.room.r, 4.5] });
COMPS.push({ a: [I.room.x, I.z, 1.7, 3.4], b: [I.face + 3, I.z, 1.7, 3.4] });
/* a place of the plan: `d` how far inside the nearest wall (under nought it is rock), `h` the roof over the floor there */
const OUT = { d: -9, h: SPRING };
export function field(x, z, out = OUT) {
  let d = -9, h = SPRING;
  for (const c of COMPS) {
    const ax = c.a[0], az = c.a[1], dx = c.b[0] - ax, dz = c.b[1] - az, u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), w = c.a[2] + (c.b[2] - c.a[2]) * u, q = w - Math.hypot(x - ax - dx * u, z - az - dz * u);
    if (q > d) d = q; if (q > -0.2) { const t = clamp(q / w, 0, 1), H = c.a[3] + (c.b[3] - c.a[3]) * u; h = Math.max(h, SPRING + (H - SPRING) * (1 - Math.pow(1 - t, 2.5))); }
  }
  out.d = d; out.h = h; return out;
}
const isWay = (x, z) => z > -81.6 && x > -629.5;
/* how far gone to ice, and how wet */
const iceAt = (x, z) => (isWay(x, z) ? smooth(-603, -624, x + fbm(x * 0.5, z * 0.5, 2, 5) * 3) : 1);
const wetAt = (x, z) => (isWay(x, z) ? 1 - smooth(-606, -616, x) : 0);
const clip = (x, z) => (z > -82 ? I.back - x : I.face - x);
const rough = (x, z) => { const k = isWay(x, z) ? 0.3 : 0.1; return fbm(x * 0.7, z * 0.7, 3, 11) * k; };
export const inGallery = (x, z) => x > I.x0 - 0.6 && x < I.x1 + 0.8 && Math.abs(z - I.z) < I.half + I.deep + 0.4;
export const inRoom = (x, z) => x > I.x1 - 0.2 && x < I.wall + 0.6 && Math.abs(z - I.z) < 3.6;
export const inside = (x, y, z) => y > Y0 - 2.4 && y < Y0 + 5.2 && x < I.face + 0.6 && x > -637 && field(x, z).d > -0.6 && !(z > -82 && x > I.back);

/* ---- what it looks like. `ICE_U`: the day through the wall of ice, the stone's green light, and how much of the wall is left */
export const ICE_U = { uDayIn: { value: 1 }, uGreen: { value: 0 }, uGreenAt: { value: new THREE.Vector3(I.stone.x, Y0 + 1, I.stone.z) }, uOpen: { value: 0 } };
const LOOK = /* glsl */`
uniform sampler2D noiseTex; uniform float uDayIn, uGreen, uOpen; uniform vec3 uGreenAt; varying vec3 vIk; varying vec3 vIn;
float in3(vec3 p){ vec3 w = abs(vIn) + 0.001; w /= w.x + w.y + w.z; return texture2D(noiseTex, p.zy).r * w.x + texture2D(noiseTex, p.xz).r * w.y + texture2D(noiseTex, p.xy).r * w.z; }
/* cracks: the lines where a noise crosses its middle */
float crack(vec3 p, float w){ float n = in3(p); return 1.0 - smoothstep(0.0, w, abs(n - 0.5)); }
/* what is seen down in it: the same rock pushed away from the eye, twice */
vec3 iceTint(vec3 p, vec3 v, float k){
  float a = in3(p * 0.16), b = in3((p - v * 0.35) * 0.31 + 3.1), c = in3((p - v * 0.9) * 0.23 + 7.7);
  vec3 deep = mix(vec3(0.014, 0.05, 0.09), vec3(0.065, 0.17, 0.26), smoothstep(0.3, 0.7, c));
  vec3 col = mix(deep, vec3(0.20, 0.35, 0.46), smoothstep(0.45, 0.85, a) * 0.5);
  /* fine cracks, a few together and then none, and fainter ones deeper in */
  col += vec3(0.34, 0.44, 0.48) * (crack(p * 0.21 + 1.7, 0.009) * smoothstep(0.52, 0.66, b) + crack((p - v * 0.3) * 0.37, 0.012) * smoothstep(0.5, 0.7, a) * 0.5);
  return mix(col, vec3(0.6, 0.68, 0.72), smoothstep(0.62, 0.9, b) * 0.10 + k); }
`;
let caveMat = null, plugMat = null;
const cave = () => caveMat || (caveMat = lambert({ color: 0xffffff, side: THREE.FrontSide /* closed all round, and the eye is often in the rock: the rule for both sides (render/shared.js) opened gaps in it */ }, {
  key: 'falls-ice-cave', uniforms: ICE_U, vpars: 'attribute vec3 aIk; varying vec3 vIk; varying vec3 vIn;', vmain: 'vIk = aIk; vIn = normal;', fpars: LOOK,
  fcolor: `float ice_ = vIk.x, up_ = normalize(vIn).y; vec3 ev_ = normalize(vWPos - cameraPosition); float n1_ = in3(vWPos * 0.33), n2_ = in3(vWPos * 0.93 + 0.4), n3_ = in3(vWPos * 0.09 + 0.2), n4_ = in3(vWPos * 2.7 + 0.6), n5_ = in3(vWPos * 7.3);
    { vec3 rock = mix(vec3(0.15, 0.135, 0.115), vec3(0.33, 0.30, 0.25), smoothstep(0.25, 0.75, n1_ * 0.6 + n2_ * 0.4)) * (0.72 + 0.5 * n3_);
      rock *= mix(1.0, 0.56, vIk.y); rock = mix(rock, rock * vec3(0.72, 0.95, 0.66), vIk.y * smoothstep(0.5, 0.75, n3_) * 0.7);
      float f = smoothstep(0.0, 1.0, ice_ * 2.2 - (1.0 - n1_) * 1.1);   /* frost first, in the hollows and on what looks up */
      vec3 frost = mix(rock, vec3(0.6, 0.68, 0.72), f * (0.55 + 0.35 * up_) * (0.6 + 0.6 * n2_));
      float solid = smoothstep(0.55, 0.8, ice_ + (n3_ - 0.5) * 0.5);
      diffuseColor.rgb = mix(frost, iceTint(vWPos, ev_, max(up_, 0.0) * 0.03 + smoothstep(0.50, 0.66, n1_ * 0.35 + n4_ * 0.40 + n5_ * 0.25) * smoothstep(0.40, 0.7, n2_) * 0.34), solid); vIce_ = solid; }`,
  flight: `{ vec3 N = normalize(vIn), V = normalize(cameraPosition - vWPos); if (dot(N, V) < 0.0) N = -N; float fr = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0), sh = vIk.z;
      vec3 day = vec3(0.36, 0.66, 0.86) * uDayIn * 0.7;
      /* the day in the ice: it comes through the wall and runs on down the gallery inside the ice itself */
      outgoingLight += (diffuseColor.rgb * 1.1 + 0.05 * fr * vIce_) * day * sh * mix(0.35, 1.0, vIce_); outgoingLight += diffuseColor.rgb * (1.0 - vIce_) * vec3(0.034, 0.042, 0.045);
      outgoingLight += diffuseColor.rgb * vIce_ * vec3(0.024, 0.046, 0.056);   /* and never quite black */
      /* wet rock and ice give back a little of whatever light there is */
      outgoingLight += (vIce_ * 0.5 + vIk.y * 0.35) * fr * (outgoingLight * 1.6 + vec3(0.004, 0.009, 0.011));
      float g = uGreen * exp(-distance(vWPos, uGreenAt) * 0.13); outgoingLight += (diffuseColor.rgb + 0.12 * vIce_) * vec3(0.12, 1.0, 0.62) * g; }`,
}), caveMat.onBeforeCompile = ((was) => (sh, r) => { was(sh, r); sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'float vIce_ = 0.0;\nvoid main() {'); })(caveMat.onBeforeCompile), caveMat);
/* ice one sees into: the wall, the stone's skin, the icicles */
const plug = () => plugMat || (plugMat = lambert({ color: 0xffffff, transparent: true, side: THREE.DoubleSide }, {
  key: 'falls-ice-plug', uniforms: ICE_U, vpars: 'attribute vec3 aIk; varying vec3 vIk; varying vec3 vIn;', vmain: 'vIk = aIk; vIn = normal;', fpars: LOOK,
  fcolor: 'vec3 ev_ = normalize(vWPos - cameraPosition); diffuseColor.rgb = iceTint(vWPos * 1.3, ev_, 0.05); diffuseColor.a = vIk.x;',
  flight: `{ vec3 N = normalize(vIn), V = normalize(cameraPosition - vWPos); if (dot(N, V) < 0.0) N = -N; float fr = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.5), t = in3(vWPos * 0.4 + 0.3), c = crack(vWPos * 0.12 + 1.7, 0.022);
      outgoingLight += diffuseColor.rgb * vec3(0.03, 0.06, 0.075); outgoingLight += mix(vec3(0.12, 0.42, 0.5), vec3(0.62, 0.9, 0.95), smoothstep(0.35, 0.75, t)) * uDayIn * vIk.y * (0.55 + 0.45 * c) + vec3(0.4, 0.75, 0.85) * fr * 0.10 * (0.15 + uDayIn) * vIk.z;
      float g = uGreen * exp(-distance(vWPos, uGreenAt) * 0.16); outgoingLight += (diffuseColor.rgb * 0.7 + 0.3 * fr) * vec3(0.12, 1.0, 0.62) * g; diffuseColor.a = min(1.0, diffuseColor.a + fr * 0.3); }`,
}));

/* corners shared, three a face, and their own light from their faces */
class Skin {
  constructor() { this.p = []; this.k = []; this.i = []; }
  v(x, y, z, a, b, c) { this.p.push(x, y, z); this.k.push(a, b, c); return this.p.length / 3 - 1; }
  /* a face that looks toward the way (nx, ny, nz) */
  tri(a, b, c, nx, ny, nz) {
    const p = this.p, ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2];
    if ((uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz < 0) this.i.push(a, c, b); else this.i.push(a, b, c);
  }
  mesh(name, mat) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('aIk', new THREE.Float32BufferAttribute(this.k, 3)); g.setIndex(this.i); g.computeVertexNormals(); if (this.back) g.setIndex([...this.i, ...this.back]); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.name = name; m.matrixAutoUpdate = false; m.receiveShadow = false; m.castShadow = false; return m;
  }
}
/* how much of the day that comes through the wall of ice reaches a place */
const dayAt = (x, z) => (isWay(x, z) ? Math.exp((x - I.back) / 9) * 0.55 : x > I.wall ? 1 : Math.exp(-(I.wall - x) / 8.5) * 0.9);

const X0 = -637, X1 = I.face + 0.6, Z0 = -91.4, Z1 = -73.6, CELL = 0.3;
/* the outline and the floor and roof between, by the squares of a grid */
function shape() {
  const nx = Math.ceil((X1 - X0) / CELL), nz = Math.ceil((Z1 - Z0) / CELL), F = new Float32Array((nx + 1) * (nz + 1)), pts = [], tris = [], edges = [], ids = new Map(), q = { d: 0, h: 0 };
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + i * CELL, z = Z0 + j * CELL; const d = field(x, z, q).d; F[j * (nx + 1) + i] = Math.min(d > -1.5 ? d + rough(x, z) : d, clip(x, z)) || 1e-6; }
  const at = (key, x, z) => { let k = ids.get(key); if (k === undefined) { k = pts.length; pts.push([x, z]); ids.set(key, k); } return k; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], f = c.map(([a, b]) => F[b * (nx + 1) + a]); if (f.every((v) => v <= 0)) continue;
    const poly = [], cut = [];
    for (let k = 0; k < 4; k++) {
      const [a, b] = c[k], [a2, b2] = c[(k + 1) % 4], fa = f[k], fb = f[(k + 1) % 4];
      if (fa > 0) poly.push(at('c' + a + ',' + b, X0 + a * CELL, Z0 + b * CELL));
      if (fa > 0 !== fb > 0) { const t = fa / (fa - fb), lo = a < a2 || b < b2, id = at((a === a2 ? 'v' : 'h') + (lo ? a + ',' + b : a2 + ',' + b2), X0 + (a + (a2 - a) * t) * CELL, Z0 + (b + (b2 - b) * t) * CELL); poly.push(id); cut.push([id, fa > 0, poly.length - 1]); }
    }
    for (let k = 1; k < poly.length - 1; k++) tris.push([poly[0], poly[k], poly[k + 1]]);
    /* the outline: from where the ring leaves the open to where it comes back into it */
    for (let k = 0; k < cut.length; k++) if (cut[k][1]) edges.push([cut[k][0], cut[(k + 1) % cut.length][0]]);
  }
  /* the two open ends are no wall */
  const open = (k) => Math.abs(clip(pts[k][0], pts[k][1])) < 0.05;
  return { pts, tris, edges: edges.filter(([a, b]) => !(open(a) && open(b))) };
}
/* the outline as chains, each brought down to its long lines */
function lines({ pts, edges }) {
  const next = new Map(edges.map(([a, b]) => [a, b])), into = new Set(edges.map((e) => e[1])), out = [], left = new Set(next.keys());
  const thin = (L, e) => { if (L.length < 3) return L; const a = L[0], b = L[L.length - 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); let m = 0, w = 0; for (let i = 1; i < L.length - 1; i++) { const d = l < 1e-6 ? Math.hypot(L[i][0] - a[0], L[i][1] - a[1]) : Math.abs((L[i][0] - a[0]) * dz - (L[i][1] - a[1]) * dx) / l; if (d > w) { w = d; m = i; } } return w > e ? [...thin(L.slice(0, m + 1), e).slice(0, -1), ...thin(L.slice(m), e)] : [a, b]; };
  const walk = (s) => { const L = [pts[s]]; let k = s; while (left.has(k)) { left.delete(k); k = next.get(k); L.push(pts[k]); } out.push(thin(L, 0.07)); };
  for (const [a] of edges) if (!into.has(a)) walk(a);
  while (left.size) walk(left.values().next().value);
  return out;
}

function rock(S) {
  const K = new Skin(), q = { d: 0, h: 0 }, n = S.pts.length, R = rng('coast-ice-rock');
  const lump = (x, z) => fbm(x * 0.9, z * 0.9, 3, 21), k3 = (x, z) => [iceAt(x, z), wetAt(x, z), dayAt(x, z)];
  const roofAt = (x, z) => { field(x, z, q); const t = clamp(q.d / 1.2, 0, 1); return floorY(x) + q.h + (lump(x, z) * 0.34 + vnoise(x * 2.1, z * 2.1, 4) * 0.06) * t * (isWay(x, z) ? 1 : 0.5); };
  const base = [], top = [], foot = [];
  for (const [x, z] of S.pts) { const k = k3(x, z); field(x, z, q); base.push(K.v(x, floorY(x) + fbm(x * 1.3, z * 1.3, 2, 8) * 0.035 * (1 - iceAt(x, z) * 0.7), z, ...k)); }
  for (const [x, z] of S.pts) top.push(K.v(x, roofAt(x, z), z, ...k3(x, z)));
  for (const t of S.tris) { K.tri(base[t[0]], base[t[1]], base[t[2]], 0, 1, 0); K.tri(top[t[0]], top[t[1]], top[t[2]], 0, -1, 0); }
  /* the walls: from the floor up to where the roof springs, bellied out into the rock, and in the ice hung in folds */
  const rows = 6, col = new Map(), g2 = { d: 0, h: 0 };
  const post = (i) => {
    let c = col.get(i); if (c) return c; c = []; const [x, z] = S.pts[i], e = 0.15, dx = field(x + e, z, g2).d - field(x - e, z, g2).d, dz = field(x, z + e, g2).d - field(x, z - e, g2).d, l = Math.hypot(dx, dz) || 1, ox = -dx / l, oz = -dz / l, y0 = floorY(x), y1 = K.p[top[i] * 3 + 1], ic = iceAt(x, z), k = k3(x, z);
    for (let r = 0; r < rows; r++) { const v = r / rows, y = y0 - 0.05 + (y1 - y0 + 0.05) * v, s = x * oz - z * ox + (x + z) * 0.6, fold = Math.sin(s * 5 + fbm(s, y, 2, 3) * 4) * 0.07 * ic, b = Math.sin(v * Math.PI) * 0.16 + (fbm(s * 1.1, y * 1.1, 3, 31) * 0.24 * (1 - ic * 0.6) + fold) * Math.min(1, v * 4) - 0.02; c.push(K.v(x + ox * b, y, z + oz * b, ...k)); }
    c.push(top[i]); c.n = [-ox, -oz]; col.set(i, c); return c;
  };
  /* which way each faces is read from the outline, whose edges all run the same way round the open: the slope of the field turns too
     fast at a sharp corner, and a face wound by it was not drawn there and let the day in. One side only: the eye is often in the rock */
  let turn = 0; for (const [a, b] of S.edges) { const n = post(a).n; turn += (S.pts[a][1] - S.pts[b][1]) * n[0] + (S.pts[b][0] - S.pts[a][0]) * n[1]; }
  const P3 = K.p, face = (a, b, c, nx, nz) => {
    const o = turn < 0 ? [a, c, b] : [a, b, c], [i, j, k] = o.map((q) => q * 3); K.i.push(...o);
    const ux = P3[j] - P3[i], uy = P3[j + 1] - P3[i + 1], uz = P3[j + 2] - P3[i + 2], vx = P3[k] - P3[i], vy = P3[k + 1] - P3[i + 1], vz = P3[k + 2] - P3[i + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    if (x * nx + z * nz < 0.25 * Math.hypot(x, y, z)) { fold.push(o[0], o[2], o[1]); }   /* a face turned right over at a sharp corner is drawn from behind too, or the day shows through it */
  }, fold = [];
  for (const [a, b] of S.edges) { const A = post(a), B = post(b), k = Math.sign(turn), ex = S.pts[a][1] - S.pts[b][1], ez = S.pts[b][0] - S.pts[a][0], l = Math.hypot(ex, ez) || 1, nx = ex * k / l, nz = ez * k / l; for (let r = 0; r < rows; r++) { face(A[r], B[r], B[r + 1], nx, nz); face(A[r], B[r + 1], A[r + 1], nx, nz); } }
  K.back = fold;   /* laid after the normals are worked out, which they would spoil */
  /* icicles: along the walls where it is ice, and off the roof of the last of the way in; short in the gallery, whose middle something tall runs down */
  const cone = (x, y, z, r, h, k) => { const N = 5, tip = K.v(x + R.range(-0.03, 0.03), y - h, z + R.range(-0.03, 0.03), ...k), ring = []; for (let i = 0; i < N; i++) { const a = i / N * 6.283; ring.push(K.v(x + Math.cos(a) * r, y + 0.3, z + Math.sin(a) * r, ...k)); } for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * 6.283; K.tri(ring[i], ring[(i + 1) % N], tip, Math.cos(a), 0.2, Math.sin(a)); } };
  let made = 0;
  for (let i = 0; i < n && made < 420; i++) {
    const [x, z] = S.pts[i], ic = iceAt(x, z); if (ic < 0.35 || R() > (isWay(x, z) ? 0.3 : 0.24) || x > I.face - 1) continue; field(x, z, q); if (q.d < 0.22) continue; const mid = q.d > 0.8; if (mid && !(isWay(x, z) || q.h > 3.6)) continue; if (mid && R() < 0.5) continue;
    const long = R() * R(); cone(x + R.range(-0.1, 0.1), roofAt(x, z), z + R.range(-0.1, 0.1), 0.022 + long * 0.045, 0.14 + long * (mid ? 0.55 : 0.8), k3(x, z)); made++;
  }
  return K.mesh('coast:scarp:ice', cave());
}
/* the wall of ice across the way out, bellied toward the gallery; and the ring of rock the way out ends in, on the cliff's face */
function wallOf() {
  const K = new Skin(), nu = 16, nv = 11, grid = [[], []], q = { d: 0, h: 0 };
  for (const f of [0, 1]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const z = I.z + (i / nu * 2 - 1) * 1.85, h = field(I.wall, z, q).h + 0.12, y = Y0 - 0.06 + j / nv * h, u = i / nu * 2 - 1, v = j / nv, b = (1 - u * u) * 0.28, x = I.wall + (f ? 0.26 : -0.26) - (f ? 0.4 : 1) * b + fbm(z * 1.5 + f * 9, y * 1.5, 3, 61) * 0.3 + Math.sin(z * 9 + fbm(z, y, 2, 2) * 3) * 0.035;
    grid[f].push(K.v(x, y, z, f ? 0.62 : 0.8, 0.8 * (0.45 + 0.55 * v) * (f ? 0.35 : 1), 1));
  }
  for (const f of [0, 1]) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, g = grid[f], s = f ? 1 : -1; K.tri(g[a], g[a + 1], g[a + nu + 2], s, 0, 0); K.tri(g[a], g[a + nu + 2], g[a + nu + 1], s, 0, 0); }
  const m = K.mesh('coast:scarp:ice-wall', plug()); m.renderOrder = 1; return m;
}
function lip() {
  const K = new Skin(), N = 18, prof = [[-1.8, 0.9], [0.2, 0.96], [0.55, 1.2], [0.5, 1.6], [-0.4, 2.05], [-2.9, 2.35]], g = [];
  prof.forEach(([dx, r], k) => { for (let i = 0; i <= N; i++) { const a = Math.PI * (i / N) * 1.12 - 0.06 * Math.PI, w = 1.7, c = Math.cos(a), s = Math.sin(a), n = fbm(i * 0.55 + k * 3.3, k * 1.7, 3, 77), rr = r + (k > 1 ? n * 0.34 : n * 0.05), y = Math.max(-0.3, s > 0 ? 3.35 * Math.pow(s, 0.72) : s) * (k > 1 ? 1 + (rr - 1) * 0.5 : 1); g.push(K.v(I.face - 0.2 + dx + (k > 1 && k < 5 ? n * 0.4 : 0), Y0 + y, I.z + c * w * rr, 0.42 * smooth(4, 0, k), 0.25, 0)); } });
  for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < N; i++) { const a = k * (N + 1) + i, t = Math.PI * ((i + 0.5) / N), o = k < 1 ? -1 : k > 2 ? 1 : 0, nx = k > 0 && k < 4 ? 1 : 0; K.tri(g[a], g[a + 1], g[a + N + 2], nx, Math.sin(t) * o, Math.cos(t) * o); K.tri(g[a], g[a + N + 2], g[a + N + 1], nx, Math.sin(t) * o, Math.cos(t) * o); }
  return K.mesh('coast:scarp:ice-lip', cave());
}
/* the old stone: a hand taller than a man, worn round, a little leaning. `big` draws the same shape larger, for its skin of ice */
function stoneShape(K, big, k) {
  const N = 14, H = 1.95, g = [], rows = 10;
  for (let j = 0; j <= rows; j++) { const v = j / rows, y = v * H * (1 + big * 0.05), r = (0.44 - 0.1 * v) * Math.sqrt(Math.max(0, 1 - Math.pow(v, 7))) * (1 + big * 0.24) + big * 0.02; for (let i = 0; i < N; i++) { const a = i / N * 6.283, c = Math.cos(a), s = Math.sin(a), q = 1 + fbm(c * 1.4 + 5, s * 1.4 + y * 1.1, 3, 90) * (big ? 0.42 : 0.2); g.push(K.v(I.stone.x + c * r * 1.15 * q + v * 0.1, Y0 - 0.05 + y, I.stone.z + s * r * 0.72 * q, ...k)); } }
  for (let j = 0; j < rows; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N, t = (i + 0.5) / N * 6.283; K.tri(g[a], g[b], g[b + N], Math.cos(t), 0.2, Math.sin(t)); K.tri(g[a], g[b + N], g[a + N], Math.cos(t), 0.2, Math.sin(t)); }
}
/* the mark cut in it: three lines like water, which hold the stone's light */
function mark() {
  const K = new Skin(); for (let l = 0; l < 3; l++) { const y = Y0 + 1.42 - l * 0.17, n = 14; let pa = -1, pb = -1; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, x = I.stone.x + 0.07 + u * 0.21, yy = y + Math.sin(u * 5.2) * 0.035, w = 0.016 * (1 - u * u * 0.6), z = I.stone.z + 0.315 * Math.sqrt(1 - Math.min(0.9, (u * 0.5) ** 2)); const a = K.v(x, yy - w, z, 1, 1, 1), b = K.v(x, yy + w, z, 1, 1, 1); if (i) { K.tri(pa, a, b, 0, 0, 1); K.tri(pa, b, pb, 0, 0, 1); } pa = a; pb = b; } }
  const m = K.mesh('coast:scarp:ice-mark', new THREE.MeshBasicMaterial({ color: 0x000000, fog: false, side: THREE.DoubleSide })); return m;
}

/* what is left of somebody's camp, by the side of the chamber, out of the way of what runs into it: a chair cut out of the ice, a cold pot, and on the
   chair a loaf gone to stone (docs/story/the-sitters-lines.md). Nothing is said of it */
export const CAMP = { x: I.room.x - 0.5, z: I.room.z + 2.62, yaw: 0.12 };
function camp(g, zone) {
  const K = new Skin(), c = Math.cos(CAMP.yaw), s = Math.sin(CAMP.yaw), at = (x, z) => [CAMP.x + x * c + z * s, CAMP.z - x * s + z * c];
  const block = (x, y, z, hx, hy, hz, lean = 0) => { const V = [], w = (i) => 1 + fbm(x * 3 + i * 1.7, y * 5 + i, 2, 61) * 0.16; for (let i = 0; i < 8; i++) { const sx = i & 1 ? 1 : -1, sy = i & 2 ? 1 : -1, sz = i & 4 ? 1 : -1, q = at(x + sx * hx * w(i), z + sz * hz * w(i + 9) + (sy + 1) * lean); V.push([q[0], Y0 + y + sy * hy, q[1]]); }
    const face = (a, b, d, e, nx, ny, nz) => { const n = [nx * c + nz * s, ny, -nx * s + nz * c], v = [a, b, d, e].map((i) => K.v(...V[i], 1, 0, 0.9)); K.tri(v[0], v[1], v[2], ...n); K.tri(v[0], v[2], v[3], ...n); };
    face(0, 1, 3, 2, 0, 0, -1); face(4, 5, 7, 6, 0, 0, 1); face(0, 2, 6, 4, -1, 0, 0); face(1, 3, 7, 5, 1, 0, 0); face(2, 3, 7, 6, 0, 1, 0); };
  block(0, 0.2, 0, 0.3, 0.24, 0.25); block(0, 0.72, 0.24, 0.29, 0.34, 0.07, 0.04); for (const e of [-1, 1]) block(e * 0.29, 0.5, -0.01, 0.06, 0.12, 0.22);
  g.add(K.mesh('coast:scarp:ice-chair', cave()));
  const M = new Mesher(3811), [px, pz] = at(0.78, -0.12), [lx, lz] = at(0.02, -0.04);
  M.ink(0x2c2b2a, SURF.plain, 0.05).drum(px, Y0 + 0.02, pz, 0.15, 0.2, 0.2, 10, false).drum(px, Y0 + 0.06, pz, 0.165, 0.165, 0.015, 10).drum(px, Y0 + 0.2, pz, 0.215, 0.215, 0.03, 10, false);
  M.ink(0x8a8478, SURF.stone, 0.08).drum(lx, Y0 + 0.43, lz, 0.13, 0.145, 0.06, 9).drum(lx, Y0 + 0.49, lz, 0.145, 0.075, 0.06, 9);
  g.add(M.mesh('coast:scarp:ice-camp')); zone.box(CAMP.x, CAMP.z + 0.03, 0.36, 0.3, CAMP.yaw, Y0 - 1, Y0 + 1.05);
}

/* the cliff's skin taken away behind the ring of rock */
export const iceHoles = () => [{ x: -579, z: I.z, hx: 1.6, hz: 2.0, yaw: 0, top: Y0 + 3.5 }];

const near = (g) => { const p = U.uPlayer.value, d = Math.hypot(p.x - g.x, p.z - g.z); return 1 - smooth(g.reach * 0.75, g.reach * 1.15, d); };   /* the game lights the three that are nearest: each is out before another takes its place */
const lamp = (x, y, z, reach, r, color, dz = 0) => { const g = { zone: 'coast', x, y, z, glow: true, dark: 1, reach, color }; Object.defineProperty(g, 'r', { get: () => r() * near(g), enumerable: true }); GLOWS.push(g); return g; };

export function buildIceCave(g, zone) {
  const S = shape(), out = {}; const body = rock(S); g.add(body);
  const wall = wallOf(); g.add(wall); g.add(lip());
  { const K = new Skin(); stoneShape(K, 0, [0.28, 0.1, 0]); g.add(K.mesh('coast:scarp:ice-stone', cave())); }
  const skin = (() => { const K = new Skin(); stoneShape(K, 1, [0.55, 0.05, 1]); return K.mesh('coast:scarp:ice-skin', plug()); })(); skin.renderOrder = 1; g.add(skin);
  const marks = mark(); g.add(marks); camp(g, zone);
  /* what holds a body: walls on the outline, a roof in squares, and the floor, in pockets under the land */
  for (const L of lines(S)) for (let i = 0; i < L.length - 1; i++) { const [ax, az] = L[i], [bx, bz] = L[i + 1], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1; let nx = dz / l, nz = -dx / l; if (field((ax + bx) / 2 + nx * 0.2, (az + bz) / 2 + nz * 0.2).d > field((ax + bx) / 2 - nx * 0.2, (az + bz) / 2 - nz * 0.2).d) { nx = -nx; nz = -nz; } const T = 0.45; zone.box((ax + bx) / 2 + nx * T, (az + bz) / 2 + nz * T, l / 2 + 0.05, T, Math.atan2(-dz, dx), Y0 - 3, Y0 + 7); }
  const C = 1.2; for (let x = X0; x < I.face; x += C) for (let z = Z0; z < Z1; z += C) { const mx = x + C / 2, mz = z + C / 2, f = field(mx, mz); if (f.d < -0.6 || clip(mx, mz) < 0) continue; zone.box(mx, mz, C / 2, C / 2, 0, floorY(mx) + Math.max(2.0, f.h - 0.08), Y0 + 7); }
  const TOP = Y0 + 7, bed = Y0 - 2; const pit = (x, z, hx, hz, yaw = 0) => { zone.pit(x, z, hx, hz, yaw, bed).top = TOP; };
  for (let i = 0; i < WAY.length - 1; i++) { const a = WAY[i], b = WAY[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), w = Math.max(a[2], b[2]) + 0.6; pit((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, l / 2 + 0.7, w, Math.atan2(-dz, dx)); }
  pit(I.meet.x, I.meet.z, I.meet.r + 0.5, I.meet.r + 0.5); pit((I.meet.x + I.face) / 2, I.z, (I.face - I.meet.x) / 2, I.half + I.deep + 0.6); pit(I.room.x, I.room.z, I.room.r + 0.5, I.room.r + 0.5);
  zone.floor(-607, -83, 31, 9.2, 0, (lx, lz) => { const x = lx - 607, z = lz - 83; return (x > -579.4 && Math.abs(z - I.z) > 1.8) || (z > -82 && x > I.back + 0.6) ? -1e9 : floorY(x); });
  zone.circle(I.stone.x + 0.04, I.stone.z, I.stone.r, Y0 - 1, Y0 + 1.95);
  /* the ring of rock at the way out, either side of it */
  for (const s of [-1, 1]) zone.box(I.face + 0.1, I.z + s * 2.5, 0.75, 0.75, 0, Y0 - 2, Y0 + 3.4);
  out.solid = zone.box(I.wall - 0.05, I.z, 0.5, 2, 0, Y0 - 2, Y0 + 6);
  /* its dark, in its own shape. The day fails along the way in from the room's door; once the wall is down it comes in there instead */
  const q = { d: 0, h: 0 }, v = gloomMap({ zone: zone.name, x: (X0 + X1) / 2, z: (Z0 + Z1) / 2, hx: (X1 - X0) / 2, hz: (Z1 - Z0) / 2, dark: 0.965, mouth: [I.back + 1, -77], ramp: [-15, 8] }, (x, z) => { if (z > -82 ? clip(x, z) < -0.95 /* and the thickness of the doorway */ : x > I.face - 1.9) return null; field(x, z, q); return q.d < -1.7 ? null : floorY(x) + q.h + 0.6; });
  out.dark = v;
  /* what lights whoever stands there: the day in the wall, the ice down the gallery, the pale of the turning place */
  const day = () => 1 - U.uNight.value, blue = [0.4, 0.78, 0.95];
  out.lamps = [
    lamp(I.wall - 1.1, Y0 + 2.1, I.z, 15, () => 0.06 + 0.5 * ICE_U.uDayIn.value, [0.45, 0.88, 0.95]),
    lamp(-600, Y0 + 2.2, I.z, 11, () => 0.06 + 0.10 * ICE_U.uDayIn.value, blue), lamp(-612, Y0 + 1.9, I.z, 11, () => 0.08, blue), lamp(-623, Y0 + 1.6, I.z, 11, () => 0.08, blue),
    lamp(I.meet.x, Y0 + 1.6, I.meet.z, 11, () => 0.11, blue), lamp(-619, Y0 + 1.2, -78.2, 11, () => 0.085, [0.5, 0.75, 0.9]), lamp(-608, Y0 + 1.8, -78, 11, () => 0.05 + 0.04 * day(), [0.55, 0.8, 0.82]), lamp(-597, Y0 + 2.2, -77, 11, () => 0.03 + 0.11 * day(), [0.62, 0.9, 0.82]),
  ];
  Object.assign(out, { wall, skin, marks, body, pour: S });
  return out;
}
/* heard as under rock: the falls die behind you as you go in, and come back through the wall of ice, and whole when it is down */
under({ id: 'coast-falls-ice', zone: 'coast', kind: 'cave', size: 26, box: [X0, I.face, Z0, Z1],
  at(x, y, z) {
    if (!inside(x, y, z)) return null; const open = ICE_U.uOpen.value;
    if (isWay(x, z)) return { k: 1, keep: 'falls', kept: 0.75 * (1 - smooth(I.back, -616, x)) };
    return { k: open ? smooth(I.face + 0.5, I.face - 6, x) : 1, keep: 'falls', kept: open ? 0.7 * smooth(-618, -584, x) + 0.1 : 0.12 * smooth(-600, -584, x) };
  } });
/* the drips' places: over the wet of the way in */
export const DRIPS = [[-594.6, -75.6], [-596.4, -77.4], [-600.2, -77], [-604.4, -79.2], [-606.4, -78], [-608.5, -78.1], [-611.5, -77.2], [-614.6, -78]].map(([x, z]) => ({ x, z, y: floorY(x) + field(x, z).h - 0.2, f: floorY(x) }));
