/* global THREE */
/* The Gilded Coast, piece 12, the plain: what grows in its fields (Session 3724). From the cliff the plain is some fifteen
   thousand low triangles, one mesh, each strip its own crop; near by it is stalks one wades through. Two halves that hand over
   between 38 m and 60 m from the eye:
     the drape   a thin sheet over all the fields, standing as high as its corn, that sinks into the ground as the eye comes near;
     the stalks  two layers of blades in a tile that wraps round the eye, as the game's own grass is (render/grass.js). They read
                 what grows where from a map of one texel a metre, and are not drawn at all when no field is near: from the
                 cliff they cost nothing.
   The colours are one function that both halves ask, so nothing changes hue as it changes hands */
import * as Land from './land.js';
import { lambert } from '../render/shared.js';
import { Tiles, Growth } from '../render/tiles.js';
import { G } from '../game/ctx.js';
import { rng } from '../core/util.js';
import { STRIPS, TALL, CROP, outline, kept } from './coast-plain-plan.js';

const X0 = -332, Z0 = -748, W = 564, H = 1510, map = { data: null, tex: null }, cells = new Set(), CELL = 32;
/* what is sown at a place: 0, none */
export const cropAt = (x, z) => { const i = Math.floor(x - X0), j = Math.floor(z - Z0); return map.data && i >= 0 && j >= 0 && i < W && j < H && map.data[(j * W + i) * 4 + 1] > 127 ? Math.round(map.data[(j * W + i) * 4] / 16) : 0; };

/* the map: red the crop, green whether anything stands there, blue which way its rows run */
function* draw() {
  const D = map.data = new Uint8Array(W * H * 4);
  let n = 0; for (const s of STRIPS) {
    if (!(n++ & 3)) yield; const Q = outline(s), a = s.at(0.05, 0.5), b = s.at(0.95, 0.5), turn = Math.round(((Math.atan2(b[1] - a[1], b[0] - a[0]) / Math.PI + 1) % 1) * 255);
    const z0 = Math.max(0, Math.floor(Math.min(...Q.map((p) => p[1])) - Z0)), z1 = Math.min(H - 1, Math.ceil(Math.max(...Q.map((p) => p[1])) - Z0));
    for (let j = z0; j <= z1; j++) {
      if (!((j - z0 + 1) & 7)) yield; const z = Z0 + j + 0.5, cut = []; for (let i = 0, k = Q.length - 1; i < Q.length; k = i++) { const p = Q[i], q = Q[k]; if ((p[1] > z) !== (q[1] > z)) cut.push(p[0] + (z - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); } cut.sort((p, q) => p - q);
      for (let c = 0; c + 1 < cut.length; c += 2) for (let i = Math.max(0, Math.ceil(cut[c] - X0 - 0.5)), e = Math.min(W - 1, Math.floor(cut[c + 1] - X0 - 0.5)); i <= e; i++) { const o = (j * W + i) * 4, x = X0 + i + 0.5; D[o] = s.kind * 16; D[o + 2] = turn; if (!kept(x, z)) { D[o + 1] = 255; cells.add(((x / CELL) | 0) * 1000 + ((z / CELL) | 0)); } }
    }
  }
  const t = map.tex = new THREE.DataTexture(D, W, H, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
}

const COLOURS = /* glsl */`
uniform sampler2D cropTex;
vec2 cropUV(vec2 at){ return (at - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / vec2(${W.toFixed(1)}, ${H.toFixed(1)}); }
/* a crop's colour, linear: its head, and with t under 1 its stalk; n is the place's own noise, r the strip's or the stalk's */
vec3 cropCol(float k, float t, vec3 n, float r){
  vec3 top, low;
  if (k < 1.5) { top = mix(vec3(0.6, 0.39, 0.075), vec3(0.74, 0.52, 0.13), n.x); low = vec3(0.3, 0.23, 0.06); }
  else if (k < 2.5) { top = mix(vec3(0.62, 0.5, 0.19), vec3(0.74, 0.63, 0.29), n.x); low = vec3(0.3, 0.27, 0.09); }
  else if (k < 3.5) { top = mix(vec3(0.1, 0.19, 0.035), vec3(0.17, 0.25, 0.05), n.x); low = vec3(0.05, 0.11, 0.02); }
  else if (k < 4.5) { top = mix(vec3(0.13, 0.2, 0.1), vec3(0.27, 0.3, 0.34), smoothstep(0.3, 0.62, n.x)); low = vec3(0.09, 0.17, 0.06); }
  else if (k < 5.5) { top = mix(vec3(0.15, 0.085, 0.045), vec3(0.23, 0.135, 0.075), n.x); low = top * 0.6; }
  else if (k < 6.5) { top = mix(vec3(0.46, 0.34, 0.13), vec3(0.58, 0.45, 0.19), n.x); low = vec3(0.3, 0.22, 0.09); }
  else if (k < 7.5) { top = vec3(0.26, 0.16, 0.42); low = vec3(0.12, 0.17, 0.08); }
  else if (k < 8.5) { top = mix(vec3(0.095, 0.15, 0.04), vec3(0.17, 0.2, 0.06), n.x); low = vec3(0.07, 0.12, 0.03); }
  else { top = mix(vec3(0.07, 0.15, 0.03), vec3(0.12, 0.21, 0.04), n.x); low = vec3(0.035, 0.07, 0.015); }
  return mix(low, top, t) * (0.86 + 0.28 * r);
}
float gustAt(vec2 at, sampler2D tx){ return texture2D(tx, at * 0.011 - uTime * 0.03 * uWind.xy).r; }
`;
const shared = () => ({ cropTex: { value: map.tex } });

/* ---------------- far: the drape ---------------- */
const NN = {};
function* drape() {
  const pos = [], nor = [], aC = [], aM = [], idx = [], R = rng('coast:plain:drape');
  const put = (p, n, kind, tall, r, u, v) => { pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); aC.push(kind, tall, r); aM.push(u, v); return pos.length / 3 - 1; };
  let n_ = 0; for (const s of STRIPS) {
    if (!(++n_ & 15)) yield; const nu = Math.max(2, Math.round(s.long / 7)), nv = Math.max(2, Math.round(s.wide / 6)), r = R(), tall = TALL[s.kind], at = [], kind = s.kind;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const [x, z] = s.at(i / nu, j / nv), y = Land.heightAt(x, z), q = Land.normalAt(x, z, NN), N = [q.x, q.y, q.z]; at.push(put([x, y, z], N, kind, tall, r, i / nu * s.long, j / nv * s.wide)); }
    const A = (i, j) => at[i * (nv + 1) + j]; let flip = null;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = A(i, j), b = A(i + 1, j), c = A(i + 1, j + 1), d = A(i, j + 1); if (flip === null) { const P = (k) => [pos[k * 3], pos[k * 3 + 2]], p = P(a), q = P(b), w = P(d); flip = (q[1] - p[1]) * (w[0] - p[0]) - (q[0] - p[0]) * (w[1] - p[1]) < 0; } if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); }
    /* standing corn has a side one sees, darker toward its foot */
    if (tall > 0.3) { const rim = []; for (let i = 0; i <= nu; i++) rim.push([i, 0]); for (let j = 1; j <= nv; j++) rim.push([nu, j]); for (let i = nu - 1; i >= 0; i--) rim.push([i, nv]); for (let j = nv - 1; j >= 0; j--) rim.push([0, j]);
      for (let k = 0; k + 1 < rim.length; k++) { const a = A(...rim[k]), b = A(...rim[k + 1]), P = (q) => [pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]], p = P(a), q = P(b), l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, sg = flip ? -1 : 1, n = [-(q[2] - p[2]) / l * -sg * 0.8, 0.6, (q[0] - p[0]) / l * -sg * 0.8]; const a1 = put(p, n, kind, tall, r, -1, 1), b1 = put(q, n, kind, tall, r, -1, 1), a0 = put(p, n, kind, -0.1, r, -1, 0), b0 = put(q, n, kind, -0.1, r, -1, 0); idx.push(a0, b0, b1, a0, b1, a1); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(aC, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(aM, 2)); g.setIndex(idx); g.computeBoundingSphere();
  const m = lambert({ side: THREE.DoubleSide }, { key: 'plain-drape', uniforms: shared(),
    vpars: 'attribute vec3 aC; attribute vec2 aM; varying vec3 vC; varying vec2 vM;',
    vmain: `{ float dd = distance(cameraPosition, position); vC = aC; vM = aM; transformed.y += mix(-0.4, aC.y * 0.9 + dd * 0.0026, smoothstep(38.0, 60.0, dd)); }`,
    fpars: `varying vec3 vC; varying vec2 vM; uniform sampler2D noiseTex; ${COLOURS}`,
    fcolor: `{ if (texture2D(cropTex, cropUV(vWPos.xz)).g < 0.5 && vM.x >= 0.0) discard;
      vec3 n = vec3(texture2D(noiseTex, vWPos.xz * 0.012).r, texture2D(noiseTex, vWPos.xz * 0.06).g, texture2D(noiseTex, vWPos.xz * 0.33).b);
      float side = step(vM.x, -0.5), t = mix(1.0, vM.y * 0.8, side); vec3 c = cropCol(vC.x, t, vec3(n.x * 0.6 + n.y * 0.4), vC.z);
      /* the way it was sown: each pass of the plough or the scythe a little its own, and the rows themselves near enough to see */
      if (side < 0.5) { float w = fwidth(vM.y), pass = texture2D(noiseTex, vec2(floor(vM.y / 2.9) * 0.137, vM.x * 0.0021)).g; c *= 0.86 + 0.28 * pass; float deep = vC.x > 4.5 && vC.x < 5.5 ? 0.34 : (vC.x > 8.5 ? 0.42 : (vC.x > 5.5 && vC.x < 6.5 ? 0.22 : 0.1)); c *= 1.0 - deep * (0.5 + 0.5 * cos(vM.y * 6.2832 / 1.45)) * smoothstep(0.7, 0.2, w);
        float cart = abs(fract(vM.y / 11.6 + 0.5) - 0.5) * 11.6; c *= 1.0 - 0.25 * smoothstep(0.55, 0.2, abs(cart - 0.8)) * smoothstep(0.9, 0.3, w) * step(vC.x, 4.5); }
      c *= 0.84 + 0.32 * n.z * 0.6 + 0.1 * n.y;
      if (vC.y > 0.3) c *= 0.88 + 0.3 * gustAt(vWPos.xz, noiseTex);
      if (vC.x > 7.5 && vC.x < 8.5) c = mix(c, n.z > 0.62 ? vec3(0.62, 0.5, 0.1) : vec3(0.6, 0.6, 0.5), smoothstep(0.62, 0.88, n.y) * 0.16);
      diffuseColor.rgb = c * (1.0 - 0.2 * uWet); }`,
    fnormal: '#ifdef DOUBLE_SIDED\n normal *= faceDirection;\n#endif',
    flight: '{ vec3 Vd = normalize(vWPos - cameraPosition); float tr = pow(max(dot(Vd, uSunDir), 0.0), 3.0); outgoingLight += diffuseColor.rgb * uSunColor * tr * 0.16 * step(0.3, abs(vC.y)); }' });
  m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2;
  const mesh = new THREE.Mesh(g, m); mesh.name = 'coast:plain:crops'; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; return mesh;
}

/* ---------------- near: the stalks ---------------- */
/* does anything stand in this square? (a row's stalks are drawn up to half a metre from their place: a metre over) */
const CORN = new Growth((x, z, w) => { for (let j = -1; j <= w + 1; j++) for (let i = -1; i <= w + 1; i++) { const k = cropAt(x + i, z + j); if (k && k !== 5) return true; } return false; }, () => 'sown');
const ROWS = [0, 0.6, 0.79, 0.91];
function stalks(count, S, wide, inner, seed) {
  const p = [], idx = []; for (const y of ROWS) p.push(-0.5, y, 0, 0.5, y, 0); p.push(0, 1, 0); for (let i = 0; i < ROWS.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } idx.push(6, 7, 8);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.length), 3)); geo.setIndex(idx);
  const cell = new Float32Array(count * 4), R = rng('coast:plain:stalk' + seed); for (let i = 0; i < count; i++) { cell[i * 4] = R() * S; cell[i * 4 + 1] = R() * S; cell[i * 4 + 2] = R(); cell[i * 4 + 3] = R(); }
  const u = { ...shared(), uGCam: { value: new THREE.Vector2() }, uGS: { value: S }, uGW: { value: wide }, uGInner: { value: inner } };
  const mat = lambert({ side: THREE.DoubleSide }, { key: 'plain-stalks', uniforms: u,
    vpars: `attribute vec4 aCell; uniform sampler2D heightTex; uniform sampler2D normalTex; uniform sampler2D noiseTex; uniform vec2 uGCam; uniform float uGS; uniform float uGW; uniform float uGInner; varying vec3 vGCol; varying vec3 vGN; varying float vGT; ${COLOURS}`,
    vnormal: /* glsl */`
vec2 rel = mod(aCell.xy - uGCam, uGS) - 0.5 * uGS, wxz = uGCam + rel; vec4 cm = texelFetch(cropTex, ivec2(clamp(cropUV(wxz), 0.0, 0.9999) * vec2(${W.toFixed(1)}, ${H.toFixed(1)})), 0);
float k = floor(cm.r * 255.0 / 16.0 + 0.5), t = position.y;
if (k > 2.5 && k < 3.5 || k > 8.5) { float a = cm.b * 3.14159; vec2 ac = vec2(-sin(a), cos(a)); float c = dot(wxz, ac), gap = k > 8.5 ? 0.85 : 0.36; wxz += ac * ((floor(c / gap) + 0.5 + (aCell.w - 0.5) * 0.35) * gap - c); }
float gh = texture2D(heightTex, landUV(wxz)).r; vec2 nq = texture2D(normalTex, landUV(wxz)).rg * 2.0 - 1.0; float ny = sqrt(max(1.0 - dot(nq, nq), 0.0));
float n1 = texture2D(noiseTex, wxz * 0.012).r * 0.6 + texture2D(noiseTex, wxz * 0.06).g * 0.4, n3 = texture2D(noiseTex, wxz * 0.11).b, dist = length(rel);
float ok = step(0.5, cm.g) * step(0.5, k) * step(0.5, abs(k - 5.0)) * smoothstep(0.5 * uGS, 0.4 * uGS, dist) * smoothstep(uGInner * 0.7, uGInner, dist + 0.001) * smoothstep(74.0, 52.0, distance(cameraPosition, vec3(wxz.x, gh, wxz.y)));
float head = smoothstep(0.66, 0.78, t), poppy = k < 2.5 ? step(0.992, aCell.w) : 0.0, tall = k < 1.5 ? 1.02 : k < 2.5 ? 0.86 : k < 3.5 ? 0.56 : k < 4.5 ? 0.62 : k < 6.5 ? 0.2 : k < 8.5 ? 0.42 : 0.68;
float wd = poppy > 0.5 ? (t > 0.86 ? 2.1 * sqrt(max(1.0 - pow(abs(t - 0.93) / 0.07, 2.0), 0.0)) + 0.2 : 0.22) : k < 2.5 ? mix(0.42, t > 0.85 ? 0.95 : 1.2, head) : k < 3.5 ? 1.5 - 0.9 * t : k < 4.5 ? (t > 0.8 ? 1.7 : 0.36) : k < 6.5 ? 0.5 : k < 8.5 ? (t > 0.8 ? 1.5 : 0.26) : (t < 0.1 ? 0.5 : 2.9 - 1.3 * t);
if (k > 7.5 && k < 8.5) ok *= step(aCell.z, 0.08);
if (k > 5.5 && k < 6.5) ok *= step(aCell.z, 0.55);
float hgt = tall * mix(1.0, 0.9, poppy) * (0.78 + 0.36 * aCell.z) * (0.86 + 0.28 * n3) * ok, ang = aCell.z * 43.0 + aCell.w * 17.0; vec2 face = vec2(cos(ang), sin(ang));
float gust = gustAt(wxz, noiseTex), sway = ((gust - 0.35) * 1.3 + 0.08 * sin(uTime * 2.4 + aCell.z * 31.0)) * uWind.z;
vec2 lean = uWind.xy * sway * 0.42 + vec2(-face.y, face.x) * (aCell.w - 0.5) * 0.5, toP = wxz - uPlayer.xz; float pd = length(toP);
lean += toP / max(pd, 0.05) * smoothstep(1.25, 0.3, pd) * step(abs(gh - uPlayer.y), 1.6) * 1.5;
vec2 toL = wxz - uLift.xy; float press = liftRing(wxz).x; lean += vec2(-toL.y, toL.x) / max(length(toL), 0.05) * press * 0.9; hgt *= 1.0 - 0.35 * press;
float bend = t * t; vec3 gp = vec3(wxz.x, gh - 0.02, wxz.y); gp.xz += face * position.x * uGW * wd * (0.8 + 0.4 * aCell.w) + lean * bend * hgt; gp.y += t * hgt * (1.0 - 0.32 * min(dot(lean, lean), 1.4) * bend);
vec3 gN = normalize(vec3(nq.x, ny, nq.y) + vec3(lean.x, 0.0, lean.y) * 0.35 * t); objectNormal = gN; vGN = gN; vGT = t;
vGCol = cropCol(k, k > 2.5 && k < 3.5 || k > 8.5 ? t : head * 0.85 + t * 0.15, vec3(n1), aCell.w) * (0.88 + 0.3 * gust);
if (k > 7.5 && k < 8.5 && t > 0.7) vGCol = aCell.w < 0.4 ? vec3(0.75, 0.6, 0.08) : aCell.w < 0.75 ? vec3(0.72, 0.72, 0.66) : vec3(0.62, 0.05, 0.03);
if (poppy > 0.5) vGCol = mix(vec3(0.06, 0.12, 0.03), vec3(0.5, 0.03, 0.015), smoothstep(0.85, 0.87, t));`,
    vmain: 'transformed = gp;', fpars: 'varying vec3 vGCol; varying vec3 vGN; varying float vGT;', fcolor: 'diffuseColor.rgb = vGCol * (1.0 - 0.2 * uWet);', fnormal: 'normal = normalize((viewMatrix * vec4(vGN, 0.0)).xyz);',
    flight: '{ vec3 Vd = normalize(vWPos - cameraPosition); float tr = pow(max(dot(Vd, uSunDir), 0.0), 3.0); outgoingLight += vGCol * uSunColor * tr * 0.22 * vGT; }' });
  const m = new Tiles({ name: 'coast:plain:stalks', geo, cells: cell, S, mat, reach: 0.5 * S, near: 76, tall: 2, growth: CORN }); m.u = u; m.count = count; return m;
}

let LAYERS = null;
export function* sow(g) { if (!map.data) yield* draw(); yield; g.add(yield* drape()); yield; const near = stalks(105000, 40, 0.034, 0, 1); yield; LAYERS = [near, stalks(62000, 150, 0.14, 16, 2)]; LAYERS.forEach((m) => g.add(m.group)); }
/* only where a field is near the eye */
export function growing() {
  if (!LAYERS) return; const c = G.camera.position; let near = false; const a = (c.x / CELL) | 0, b = (c.z / CELL) | 0;
  if (c.y < 125) for (let i = -3; i <= 3 && !near; i++) for (let j = -3; j <= 3; j++) if (cells.has((a + i) * 1000 + b + j)) { near = true; break; }
  const q = [0.4, 0.7, 1][G.quality === undefined ? 2 : G.quality] || 1;
  for (const m of LAYERS) if (near) { m.u.uGCam.value.set(c.x, c.z); m.geometry.instanceCount = Math.round(m.count * q); m.update(c.x, c.y, c.z); } else m.still();
}
/* its ground: bare earth under all that stands (the game's own grass keeps off that), grass left in the hay meadows */
export function tilled(T) {
  for (const s of STRIPS) if (s.kind !== CROP.meadow) T.fill(outline(s), s.kind === CROP.plough ? '#a00000' : '#780000', 0);
}
