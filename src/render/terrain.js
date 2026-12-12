/* global THREE */
// The ground: 128 m chunks at four levels of detail, shaded from world position, and a far backdrop to the horizon.
import * as Land from '../world/land.js';
import { U, lambert, GRASS_TINT } from './shared.js';

const CH = 128, CN = Land.SIZE / CH, STEPS = [1, 2, 4, 8], RANGES = [230, 520, 1150];

const FPARS = /* glsl */`
uniform sampler2D normalTex; uniform sampler2D maskA; uniform sampler2D maskB; uniform sampler2D noiseTex;
varying vec3 vWN;
${GRASS_TINT}
// The face of a cliff (Session 3219): courses of rock about 3.4 m deep, each with a shelf on top that faces up and catches
// moss, an overhang under it in shadow, and joints between its blocks. The shelves and overhangs tilt the normal, so the
// sun finds ledges on a face the 2 m heightfield cannot hold; near only, since at a kilometre a course is four pixels.
struct Face { float shelf; float under; float joint; float near; };
Face cliffFace(vec3 P, inout vec3 N){
  Face F; float steep = smoothstep(0.4, 0.58, 1.0 - N.y);
  float d = length(P - cameraPosition);
  F.near = steep * smoothstep(620.0, 180.0, d);
  float b = P.y / 3.4 + texture2D(noiseTex, P.xz * 0.011).r * 3.6 + texture2D(noiseTex, P.xz * 0.047).b * 0.7
    + texture2D(noiseTex, vec2((P.x + P.z) * 0.0041, 0.37)).g * 3.0;
  float f = fract(b), course = floor(b);
  vec3 o = normalize(vec3(N.x, 0.0, N.z) + vec3(1e-4, 0.0, 0.0));
  float t = dot(P.xz, vec2(-o.z, o.x));
  // a course runs for some metres along the face and then fades into the rock: ledges come and go
  float run = smoothstep(0.38, 0.62, texture2D(noiseTex, vec2(t * 0.019, course * 0.211)).r);
  F.shelf = smoothstep(0.76, 0.9, f) * steep * run;
  F.under = smoothstep(0.16, 0.0, f) * steep * run;
  float jf = fract(t / (3.0 + 3.5 * texture2D(noiseTex, vec2(course * 0.137, 0.71)).r) + texture2D(noiseTex, vec2(course * 0.173, 0.29)).g);
  F.joint = smoothstep(0.42, 0.49, abs(jf - 0.5)) * steep * (1.0 - F.shelf) * (0.4 + 0.6 * run);
  vec3 up = vec3(0.0, 1.0, 0.0);
  N = normalize(N + F.near * (up * (1.5 * F.shelf - 0.8 * F.under + 0.5 * (f - 0.5) * run) + o * (0.35 * F.shelf - 2.0 * F.joint * (jf - 0.5))));
  return F;
}
vec3 terrainAlbedo(vec3 P, vec3 N, vec4 mA, vec4 mB, Face F){
  float n1 = texture2D(noiseTex, P.xz * 0.0031).r;
  float n2 = texture2D(noiseTex, P.xz * 0.017).g;
  float n3 = texture2D(noiseTex, P.xz * 0.11).b;
  float n4 = texture2D(noiseTex, P.xz * 0.53).a;
  vec3 g = grassTint(n1, n2) * (0.84 + 0.3 * n3);
  g = mix(g, vec3(0.045, 0.07, 0.03), mB.r * 0.7);
  float slope = 1.0 - N.y;
  vec3 earth = mix(vec3(0.20, 0.145, 0.085), vec3(0.28, 0.22, 0.13), n2);
  float strata = texture2D(noiseTex, vec2(P.y * 0.021 + n2 * 0.22, (P.x + P.z) * 0.0016)).r;
  vec3 rock = mix(vec3(0.11, 0.105, 0.09), vec3(0.29, 0.275, 0.24), strata);
  rock *= 0.66 + 0.68 * texture2D(noiseTex, vec2((P.x + P.z) * 0.021, P.y * 0.0027)).g;
  rock = mix(rock, vec3(0.24, 0.2, 0.15), n1 * 0.45) * (0.74 + 0.5 * n4);
  // the face's courses: overhangs and joints dark, the shelves and the wet streaks under them green with moss
  float fade = smoothstep(1100.0, 400.0, length(P - cameraPosition));
  float streak = texture2D(noiseTex, vec2((P.x + P.z) * 0.047, P.y * 0.0045)).b;
  float mossy = smoothstep(0.35, 0.65, n1 * 0.6 + n2 * 0.6);
  float moss = clamp(F.shelf * smoothstep(0.2, 0.5, n3) + smoothstep(0.55, 0.75, streak) * (1.0 - F.under) * mossy, 0.0, 1.0);
  moss = mix((0.2 + 0.35 * mossy) * smoothstep(0.4, 0.6, 1.0 - N.y), moss, fade);
  rock *= mix(1.0 - 0.22 * smoothstep(0.4, 0.6, 1.0 - N.y), (1.0 - 0.5 * F.under) * (1.0 - 0.45 * F.joint), fade);
  rock = mix(rock, mix(vec3(0.07, 0.1, 0.035), vec3(0.17, 0.22, 0.07), n4) * (0.8 + 0.4 * n3), moss);
  float rockAmt = smoothstep(0.22, 0.4, slope + (n3 - 0.5) * 0.14);
  float earthAmt = smoothstep(0.11, 0.22, slope + (n3 - 0.5) * 0.1) * (1.0 - rockAmt);
  vec3 c = mix(g, earth, earthAmt);
  c = mix(c, rock, rockAmt);
  float alt = P.y + (n2 - 0.5) * 34.0;
  c = mix(c, mix(vec3(0.24, 0.26, 0.11), rock, 0.35 + 0.65 * rockAmt), smoothstep(140.0, 225.0, alt));
  float snow = smoothstep(330.0, 400.0, alt + n3 * 40.0) * smoothstep(0.62, 0.36, slope);
  c = mix(c, vec3(0.86, 0.9, 0.97), snow);
  float shore = smoothstep(1.5, 0.3, P.y + (n3 - 0.5) * 0.6);
  c = mix(c, vec3(0.5, 0.42, 0.28) * (0.75 + 0.35 * n4), shore * (1.0 - rockAmt));
  c *= mix(1.0, 0.5, smoothstep(0.3, -0.7, P.y));
  vec3 dirt = mix(vec3(0.27, 0.20, 0.12), vec3(0.37, 0.295, 0.19), n3) * (0.82 + 0.34 * n4);
  c = mix(c, dirt, smoothstep(0.22, 0.62, mA.r + (n3 - 0.5) * 0.35));
  float cob = texture2D(noiseTex, P.xz * 0.93).g;
  vec3 stone = mix(vec3(0.23, 0.215, 0.2), vec3(0.4, 0.385, 0.35), smoothstep(0.3, 0.7, cob)) * (0.85 + 0.3 * n4);
  c = mix(c, mix(dirt, stone, 0.75), smoothstep(0.3, 0.62, mA.g + (n3 - 0.5) * 0.25));
  vec3 crop = mix(vec3(0.5, 0.39, 0.13), vec3(0.62, 0.5, 0.19), n3);
  c = mix(c, crop * 0.8, mA.b * 0.9);
  return c;
}
`;
const FCOLOR = /* glsl */`
#ifdef FAR
  vec3 nrmW = normalize(vWN); vec4 mA = vec4(0.0);
  vec4 mB = vec4(smoothstep(0.45, 0.62, texture2D(noiseTex, vWPos.xz * 0.0009).g) * smoothstep(230.0, 150.0, vWPos.y) * smoothstep(1.0, 6.0, vWPos.y), 0.0, 0.0, 0.0);
#else
  vec2 nq = texture2D(normalTex, landUV(vWPos.xz)).rg * 2.0 - 1.0;
  vec3 nrmW = vec3(nq.x, sqrt(max(1.0 - dot(nq, nq), 0.0)), nq.y);
  vec4 mA = texture2D(maskA, maskUV(vWPos.xz)); vec4 mB = texture2D(maskB, maskUV(vWPos.xz));
#endif
  vec3 nGeo = nrmW; Face F; F.shelf = 0.0; F.under = 0.0; F.joint = 0.0; F.near = 0.0;
#ifndef FAR
  F = cliffFace(vWPos, nrmW);
#endif
  diffuseColor.rgb = terrainAlbedo(vWPos, nGeo, mA, mB, F);
`;
const FNORMAL = /* glsl */`normal = normalize((viewMatrix * vec4(nrmW, 0.0)).xyz);`;

function material(far) {
  const m = lambert({ side: THREE.DoubleSide }, {
    key: far ? 'terrainFar' : 'terrain',
    vpars: 'varying vec3 vWN;', vnormal: 'vWN = normal;',
    fpars: FPARS, fcolor: FCOLOR, fnormal: FNORMAL,
  });
  if (far) m.defines = { FAR: 1 };
  return m;
}

const indexCache = {};
function indexFor(n) {
  if (indexCache[n]) return indexCache[n];
  const w = n + 1, idx = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = j * w + i, b = a + 1, c = a + w, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  // skirts: one strip a side, hanging from the edge vertices
  const base = w * w;
  const side = (get, o, flip) => {
    for (let i = 0; i < n; i++) {
      const a = get(i), b = get(i + 1), c = base + o + i, d = c + 1;
      if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
    }
  };
  side((i) => i, 0, false);
  side((i) => n * w + i, w, true);
  side((i) => i * w, 2 * w, true);
  side((i) => i * w + n, 3 * w, false);
  return (indexCache[n] = new THREE.BufferAttribute(new Uint16Array(idx), 1));
}

function chunkGeo(cx, cz, lod) {
  const step = STEPS[lod], n = (CH / Land.RES) / step, w = n + 1, H = Land.heightGrid(), GN = Land.N;
  const i0 = cx * (CH / Land.RES), j0 = cz * (CH / Land.RES);
  const pos = new Float32Array((w * w + 4 * w) * 3), nor = new Float32Array((w * w + 4 * w) * 3);
  let p = 0;
  const put = (gi, gj, drop) => {
    const k = gj * GN + gi;
    if (drop && (gi === 0 || gj === 0 || gi === GN - 1 || gj === GN - 1)) drop = 110;
    pos[p] = gi * Land.RES - Land.HALF; pos[p + 1] = H[k] - drop; pos[p + 2] = gj * Land.RES - Land.HALF;
    nor[p] = 0; nor[p + 1] = 1; nor[p + 2] = 0; p += 3;
  };
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) put(i0 + i * step, j0 + j * step, 0);
  const drop = step * Land.RES * 1.6 + 1;
  for (let i = 0; i < w; i++) put(i0 + i * step, j0, drop);
  for (let i = 0; i < w; i++) put(i0 + i * step, j0 + n * step, drop);
  for (let j = 0; j < w; j++) put(i0, j0 + j * step, drop);
  for (let j = 0; j < w; j++) put(i0 + n * step, j0 + j * step, drop);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(indexFor(n));
  g.computeBoundingSphere();
  return g;
}

function farGeo() {
  const n = 110, span = 15000, w = n + 1, pos = new Float32Array(w * w * 3), idx = [];
  const inner = Land.HALF;
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
    // denser near the middle: warp the grid so cells grow with distance
    const u = (i / n) * 2 - 1, v = (j / n) * 2 - 1;
    const x = Math.sign(u) * Math.pow(Math.abs(u), 1.7) * span * 0.5, z = Math.sign(v) * Math.pow(Math.abs(v), 1.7) * span * 0.5;
    const k = (j * w + i) * 3;
    const edge = Math.max(Math.abs(x), Math.abs(z));
    let y = Land.rawHeight(x, z);
    if (edge < inner) y -= 320 * Math.min(1, (inner - edge) / 80);
    pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export class Terrain {
  constructor(scene) {
    this.group = new THREE.Group(); this.group.name = 'terrain';
    this.mat = material(false);
    this.chunks = [];
    for (let cz = 0; cz < CN; cz++) for (let cx = 0; cx < CN; cx++) {
      const mesh = new THREE.Mesh(chunkGeo(cx, cz, 3), this.mat);
      mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
      this.group.add(mesh);
      this.chunks.push({ cx, cz, mesh, geos: [null, null, null, mesh.geometry], lod: 3, x: (cx + 0.5) * CH - Land.HALF, z: (cz + 0.5) * CH - Land.HALF });
    }
    this.far = new THREE.Mesh(farGeo(), material(true));
    this.far.matrixAutoUpdate = false; this.far.frustumCulled = false;
    this.group.add(this.far);
    scene.add(this.group);
    this.lastX = 1e9; this.lastZ = 1e9;
  }
  update(cam) {
    const x = cam.position.x, z = cam.position.z;
    if (Math.abs(x - this.lastX) + Math.abs(z - this.lastZ) < 6) return;
    this.lastX = x; this.lastZ = z;
    let built = 0, pending = false;
    for (const c of this.chunks) {
      const d = Math.max(Math.abs(c.x - x), Math.abs(c.z - z)) - CH * 0.5;
      const lod = d < RANGES[0] ? 0 : d < RANGES[1] ? 1 : d < RANGES[2] ? 2 : 3;
      if (lod === c.lod) continue;
      if (!c.geos[lod]) { if (built > 3 && lod > 0) { pending = true; continue; } c.geos[lod] = chunkGeo(c.cx, c.cz, lod); built++; }
      c.mesh.geometry = c.geos[lod]; c.lod = lod;
    }
    if (pending) this.lastX = 1e9;
  }
}
