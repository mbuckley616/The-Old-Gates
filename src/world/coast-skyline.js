/* global THREE */
/* The Gilded Coast, piece 25: the budget (Session 3753) and the skyline (Session 3758). Last, and alone; it may touch every piece, and only what is drawn.
   It builds nothing. When the pieces are up it goes over what they made, so that no place one can stand in draws what one cannot see:
     cut      a great mesh is drawn by the patch: what is behind one's back, or further than the sun's shadows are drawn, is left
              out. The same triangles, sorted by where they lie
     flock    the market's rafts and boats are a mesh each, since each rides the water by itself: from far off they are one, at rest
     chests   none drawn past 220 m, where one is four pixels
     specks   a duck, a ship's wheel, a barge's oar: not drawn from where one is under two pixels
   What it does with the grass, the corn and the land is in their own modules: render/tiles.js, render/terrain.js */
import { COMING } from '../core/idle.js';
import { G } from '../game/ctx.js';
import { FLEET } from './coast-river-raft.js';
import { DAY } from '../render/sky.js';
import { region } from './land.js';
import { TREES } from './coast-plain-plan.js';
import { U } from '../render/shared.js';
import { rng, sat, smooth } from '../core/util.js';
import { ORIGIN, HAMLETS } from './coast-plan.js'; import { ISLES } from './seachart.js';

const { hypot, floor } = Math;
/* [the mesh's name, the patch's side in metres] */
const CUT = [['coast:hill:pine', 170], ['coast:hill:olive', 240], ['coast:hill:fine', 240], ['coast:gardens:fine', 130], ['coast:gardens:green', 140],
  ['coast:basins:life', 90], ['coast:basins:stone', 120], ['coast:basins:boats', 90], ['coast:avenue:paving', 260], ['coast:river:gear:near', 120], ['coast:river:banks:near', 160]];
const like = (m, q) => { q.name = m.name; q.castShadow = m.castShadow; q.receiveShadow = m.receiveShadow; q.renderOrder = m.renderOrder; q.customDepthMaterial = m.customDepthMaterial; q.matrixAutoUpdate = false; m.add(q); return q; };
/* the first patch stays the mesh's own and the others hang under it, so whoever shows or hides it shows or hides them all */
function cut(m, side) {
  if (m.isInstancedMesh) {
    const by = new Map(), X = new THREE.Matrix4(), n = m.count; for (let i = 0; i < n; i++) { m.getMatrixAt(i, X); const k = floor(X.elements[12] / side) + ':' + floor(X.elements[14] / side); by.has(k) ? by.get(k).push(i) : by.set(k, [i]); }
    if (by.size < 2) return; const all = m.instanceMatrix.array.slice(), col = m.instanceColor && m.instanceColor.array.slice(); let first = true;
    for (const L of by.values()) { const q = first ? m : like(m, new THREE.InstancedMesh(m.geometry, m.material, L.length)); L.forEach((i, j) => { q.instanceMatrix.array.set(all.subarray(i * 16, i * 16 + 16), j * 16); if (col) q.setColorAt(j, new THREE.Color(col[i * 3], col[i * 3 + 1], col[i * 3 + 2])); }); q.count = L.length; q.instanceMatrix.needsUpdate = true; q.computeBoundingSphere(); first = false; } return;
  }
  const g = m.geometry, P = g.attributes.position.array, I = g.index ? g.index.array : null, n = I ? I.length : P.length / 3, by = new Map(), v = I ? (i) => I[i] * 3 : (i) => i * 3; if (g.groups.length || !g.attributes.position.isBufferAttribute) return;
  for (let i = 0; i < n; i += 3) { const a = v(i), b = v(i + 1), c = v(i + 2), k = floor((P[a] + P[b] + P[c]) / 3 / side) * 4096 + floor((P[a + 2] + P[b + 2] + P[c + 2]) / 3 / side); let L = by.get(k); if (!L) by.set(k, L = []); L.push(a / 3, b / 3, c / 3); }
  if (by.size < 2) return; let first = true;
  for (const L of by.values()) {
    const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(L, 1) : new THREE.Uint16BufferAttribute(L, 1));
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (const i of L) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    q.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), hypot(x1 - x0, y1 - y0, z1 - z0) / 2); if (first) m.geometry = q; else like(m, new THREE.Mesh(q, m.material)); first = false;
  }
}

/* the market from far off */
let rest = null; const FAR = 110, MARKET = [430, -285];
function flock(g) {
  const M = FLEET.map((f) => f.mesh).filter((m) => m.geometry.attributes.position); if (!M.length || M.some((m) => m.material !== M[0].material)) return;
  let V = 0, I = 0; for (const m of M) { V += m.geometry.attributes.position.count; I += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; }
  const q = new THREE.BufferGeometry(), A = M[0].geometry.attributes, X = new Uint32Array(I), p = new THREE.Vector3(), n3 = new THREE.Matrix3(); let v = 0, o = 0;
  for (const k in A) q.setAttribute(k, new THREE.BufferAttribute(new A[k].array.constructor(V * A[k].itemSize), A[k].itemSize, A[k].normalized));
  for (const m of M) { const G1 = m.geometry, c = G1.attributes.position.count; n3.getNormalMatrix(m.matrix);
    for (const k in A) { const s = G1.attributes[k], d = q.attributes[k]; d.array.set(s.array.subarray(0, c * s.itemSize), v * s.itemSize); if (k === 'position' || k === 'normal') for (let i = 0; i < c; i++) { p.fromBufferAttribute(s, i); if (k === 'position') p.applyMatrix4(m.matrix); else p.applyMatrix3(n3).normalize(); d.setXYZ(v + i, p.x, p.y, p.z); } }
    const ix = G1.index; for (let i = 0, e = ix ? ix.count : c; i < e; i++) X[o++] = (ix ? ix.getX(i) : i) + v; v += c; }
  q.setIndex(new THREE.BufferAttribute(X, 1)); q.computeBoundingSphere(); const one = new THREE.Mesh(q, M[0].material); let on; one.name = 'coast:river:fleet'; one.receiveShadow = true; one.matrixAutoUpdate = false; g.add(one);
  rest = (c) => { const far = hypot(c.x - MARKET[0], c.z - MARKET[1], c.y) > FAR; if (far !== on) { on = one.visible = far; for (const m of M) m.visible = !far; } };
}

/* ---------------- its own light (Session 3758) ----------------
   "the warmest in the game: high white noons, long gold evenings, a haze over the sea, no violet" (docs/regions/gilded-coast.md): every region's
   day (render/sky.js, `KEYS`, by the sun's height) with a deeper blue overhead, a warm sun against blue shade, gold low in the west at evening
   while the east stays blue (`away`), a thinner air, or the city was a grey shape a kilometre off, and clouds in heaps as in the key frame (OG-077) */
const OWN = { '-0.1': { zen: [0.035, 0.07, 0.19], hor: [0.42, 0.235, 0.14], away: [0.1, 0.14, 0.27], amb: [0.32, 0.32, 0.5], cl: [0.62, 0.34, 0.24], cd: [0.09, 0.085, 0.14] },
  0.03: { zen: [0.03, 0.13, 0.4], hor: [1.05, 0.56, 0.2], away: [0.34, 0.4, 0.56], sun: [1, 0.5, 0.18], sunI: 4, amb: [0.42, 0.46, 0.68], cl: [1.35, 0.82, 0.46], cd: [0.23, 0.2, 0.28] },
  0.2: { zen: [0.02, 0.15, 0.6], hor: [0.98, 0.74, 0.42], away: [0.4, 0.58, 0.82], sun: [1, 0.7, 0.36], sunI: 5.6, amb: [0.44, 0.56, 0.9], ambI: 1.45, cl: [1.3, 1.06, 0.78], cd: [0.33, 0.38, 0.52] },
  0.55: { zen: [0.012, 0.14, 0.64], hor: [0.52, 0.74, 0.98], away: [0.46, 0.7, 0.97], sun: [1, 0.88, 0.66], sunI: 4.2, amb: [0.46, 0.61, 0.98], ambI: 1.45 }, 1: { zen: [0.01, 0.13, 0.64], hor: [0.5, 0.73, 0.98], sun: [1, 0.92, 0.76], sunI: 4.2, amb: [0.48, 0.63, 0.98], ambI: 1.5 } };
const FAIR = { keys: DAY.map((k) => ({ ...k, ...OWN[k.e] })), fog: 0.6, bank: 1, sat: 0.1 };

/* ---------------- the shade of a tree far off ----------------
   The sun's own shadows are drawn to 62 m (render/sky.js). Past that a tree stood on the plain as if on glass. This is one mesh: under each of the
   plain's trees a strip laid on the ground away from the sun, as long as the sun is low. None inside the square the sun’s own are drawn in */
const shadeU = { uDir: { value: new THREE.Vector3() }, uDark: { value: 0 }, uR: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uAt: { value: new THREE.Vector3() }, uBox: { value: 62 }, heightTex: U.heightTex, uFogC: U.uFogColor };
function shades(g) {
  const n = TREES.length, L = 5, p = [], ix = []; for (let j = 0; j <= L; j++) for (const s of [-1, 1]) p.push(s, 0, j / L); for (let j = 0; j < L; j++) { const a = j * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const q = new THREE.InstancedBufferGeometry(), T = new Float32Array(n * 4); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.instanceCount = n;
  TREES.forEach((t, i) => { const tall = t[2] === 'poplar'; T.set([t[0], t[1], tall ? 1.5 * t[3] : t[2] === 'ash' ? 2.6 * t[3] : 3.9 * t[3], tall ? 13 * t[3] : 8.5 * t[3]], i * 4); }); q.setAttribute('aT', new THREE.InstancedBufferAttribute(T, 4));
  const m = new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: shadeU, vertexShader: `attribute vec4 aT; uniform vec3 uDir, uR, uUp, uAt; uniform sampler2D heightTex; varying vec2 vQ, vB; varying float vK;
    void main(){ float len = min(aT.w * uDir.z, 70.0) + aT.z; vec2 at = aT.xy + uDir.xy * (position.z * len - aT.z * 0.4) + vec2(-uDir.y, uDir.x) * position.x * aT.z; float y = texture2D(heightTex, (at + 1025.0) / 2050.0).r + 1.1;
      vQ = vec2(position.x, position.z * 2.0 - 1.0); float d = distance(cameraPosition, vec3(at.x, y, at.y)); vB = vec2(dot(vec3(at.x, y, at.y) - uAt, uR), dot(vec3(at.x, y, at.y) - uAt, uUp)); vK = (1.0 - 0.75 * smoothstep(500.0, 2200.0, d)); gl_Position = vK > 0.0 ? projectionMatrix * viewMatrix * vec4(at.x, y, at.y, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `uniform float uDark, uBox; varying vec2 vQ, vB; varying float vK; void main(){ if (max(abs(vB.x), abs(vB.y)) < uBox) discard; float r = length(vQ); float a = smoothstep(1.0, 0.55, r); if (a <= 0.0) discard; gl_FragColor = vec4(0.012, 0.03, 0.05, a * vK * uDark); }` }));
  m.name = 'coast:skyline:shade'; m.frustumCulled = false; m.renderOrder = 1; m.matrixAutoUpdate = false; g.add(m); return m;
}

/* ---------------- land over the water ----------------
   Aurenne, by the sea's own chart (world/seachart.js): nine kilometres out to the north, and low for it, a line of hills. Not more than that: what stands on
   it is not settled. One mesh with no light of its own, the haze's colour and a little darker, whatever the hour */
let isle = null; const isleC = { value: new THREE.Color() }, isleF = { value: new THREE.Color() };
function faraway(g) {
  const p = [], h = [], ix = [], A = ISLES.find((q) => q.id === 'aurenne').pts, mid = [0, 1].map((k) => A.reduce((s, q) => s + q[k], 0) / A.length - ORIGIN[k]), to = Math.atan2(mid[1], mid[0]), D = hypot(mid[0], mid[1]) * 0.86, off = 5340 / D /* (what it was drawn for, over what it is) */, R = rng('coast:aurenne'), ph = Array.from({ length: 6 }, () => R() * 6.283);
  for (const [back, tall, wide, seed] of [[1, 1, 0.33, 0], [0.9, 0.5, 0.26, 2.4]]) { const o = p.length / 3, n = 90;
    for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, a = to + u * wide * off + (back < 1 ? 0.1 * off : 0), end = Math.pow(Math.max(0, 1 - u * u), 0.55), y = end * tall * (150 + 95 * Math.sin(u * 3.1 + ph[0] + seed) + 60 * Math.sin(u * 7.3 + ph[1] + seed) + 26 * Math.sin(u * 17 + ph[2]) + 11 * Math.sin(u * 41 + ph[3]));
      const x = Math.cos(a) * D * back, z = Math.sin(a) * D * back; p.push(x, -4, z, x, Math.max(0, y), z); h.push(back, 0, back, 1); if (i < n) ix.push(o + i * 2, o + i * 2 + 1, o + i * 2 + 2, o + i * 2 + 1, o + i * 2 + 3, o + i * 2 + 2); } }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('aH', new THREE.Float32BufferAttribute(h, 2)); q.setIndex(ix); q.computeBoundingSphere();
  isle = new THREE.Mesh(q, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uC: isleC, uF: isleF }, vertexShader: 'attribute vec2 aH; varying vec2 vH; void main(){ vH = aH; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uC; uniform vec3 uF; varying vec2 vH; void main(){ gl_FragColor = vec4(mix(uF, uC, (vH.x < 0.95 ? 0.5 : 0.36) * (0.25 + 0.75 * vH.y)), 1.0); }' })); isle.name = 'coast:skyline:aurenne'; isle.matrixAutoUpdate = false; g.add(isle);
}
/* ---------------- smoke over the roofs ----------------
   a thread of it from a hearth here and there in the city, the harbour town and the hamlets, seen from 160 m and further: near by the chimneys
   that smoke are the pieces' own. One mesh, each a strip that turns to the eye and leans on the wind; [x, z, over the ground, how much] */
const HEARTHS = [[322, -545, 15, 1], [372, -612, 13, 0.8], [250, -452, 17, 0.9], [184, -372, 17, 1], [306, -300, 15, 0.7], [300, 60, 15, 1], [352, 178, 14, 0.9], [420, 150, 14, 1], [268, 128, 14, 0.7], [470, 220, 14, 0.8], [372, 700, 13, 1], [430, 672, 13, 0.8], [330, 716, 13, 0.7], [560, 160, 15, 0.8], ...HAMLETS.map(([x, z]) => [x + 6, z - 5, 8, 0.75])];
const smokeU = { uTime: U.uTime, uWind: U.uWind, heightTex: U.heightTex, noiseTex: U.noiseTex, uC: { value: new THREE.Color() }, uK: { value: 0 } };
function smoke(g) {
  const p = [], ix = [], L = 8, q = new THREE.InstancedBufferGeometry(); for (let j = 0; j <= L; j++) for (const s of [-1, 1]) p.push(s, j / L, 0); for (let j = 0; j < L; j++) { const a = j * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.instanceCount = HEARTHS.length; q.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(HEARTHS.flat()), 4));
  const m = new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: smokeU, vertexShader: `attribute vec4 aS; uniform float uTime; uniform vec3 uWind; uniform sampler2D heightTex; varying vec3 vS;
    void main(){ float t = position.y, h = 46.0 * aS.w * t; vec3 b = vec3(aS.x, texture2D(heightTex, (aS.xy + 1025.0) / 2050.0).r + aS.z, aS.y); b.y += h; b.xz += uWind.xy * (t * t * 26.0 + sin(uTime * 0.25 - t * 4.0 + aS.x) * t * 1.6);
      vec3 to = cameraPosition - b; float d = length(to); vec2 s = normalize(vec2(to.z, -to.x) + 1e-5); b.xz += s * position.x * (0.7 + 6.0 * t) * aS.w; vS = vec3(position.x, t, smoothstep(160.0, 230.0, d) * (1.0 - 0.55 * smoothstep(700.0, 2400.0, d))); gl_Position = projectionMatrix * viewMatrix * vec4(b, 1.0); }`,
    fragmentShader: `uniform vec3 uC; uniform float uK, uTime; uniform sampler2D noiseTex; varying vec3 vS; void main(){ float n = texture2D(noiseTex, vec2(vS.x * 0.09 + 0.3, vS.y * 0.55 - uTime * 0.012)).g; float a = pow(max(1.0 - vS.x * vS.x, 0.0), 1.4) * smoothstep(0.0, 0.05, vS.y) * pow(max(1.0 - vS.y, 0.0), 1.2) * (0.35 + 0.95 * n) * vS.z * uK; gl_FragColor = vec4(uC, a); }` }));
  m.name = 'coast:skyline:smoke'; m.frustumCulled = false; m.renderOrder = 3; m.matrixAutoUpdate = false; g.add(m);
}
const sunward = new THREE.Vector3();
function light() {
  const s = G.sky; sunward.copy(s.sunDir); const f = hypot(sunward.x, sunward.z) || 1e-4; shadeU.uDir.value.set(-sunward.x / f, -sunward.z / f, f / Math.max(sunward.y, 0.09));
  shadeU.uR.value.copy(s._r); shadeU.uUp.value.copy(s._u); shadeU.uAt.value.copy(s.sun.target.position); shadeU.uBox.value = s.sun.castShadow ? s.range : 0;   /* the sun's own shadows are drawn inside this square, and these from its edge */
  shadeU.uDark.value = 0.6 * smooth(0, 0.09, sunward.y) * (1 - (G.weather && G.weather.now ? sat(G.weather.now.cloud + G.weather.now.mist) : 0));
  smokeU.uC.value.copy(U.uFogColor.value).lerp(U.uSunColor.value, 0.12).multiplyScalar(1.05); smokeU.uK.value = 0.45;
  isleF.value.copy(U.uFogColor.value).lerp(s.mat.uniforms.uAway.value, 0.85 * s.mat.uniforms.uBank.value).multiplyScalar(1.04); isleC.value.copy(U.uFogColor.value).multiply(BLUE);
}
const BLUE = new THREE.Color(0.3, 0.42, 0.6);

let done = false, leaning = null; const FAINT = { 'coast:portclare:tufts': 420, 'coast:portclare:harbour:things': 800, 'coast:portclare:town:things': 800 }, faint = [], specks = [], at = new THREE.Vector3();
/* done once: a mesh at a time while one sails toward it (core/idle.js, `COMING`; Session 3880), or what is left of it on the first step ashore */
COMING.push(function* skyline(id) { if (id === 'coast' && !done && G.builtOf.coast) yield* (leaning || (leaning = lean())); });
function* lean() {
  const g = G.builtOf.coast.group, by = new Map(CUT), L = []; g.traverse((o) => { if (o.isMesh && by.has(o.name)) L.push(o); }); for (const m of L) { cut(m, by.get(m.name)); yield; } flock(g); yield;
  /* the harbour town's barrels, nets and tufts, from where a barrel is under a pixel */
  g.traverse((o) => { const d = FAINT[o.name]; if (d && o.isMesh) faint.push([o, d]); });
  /* what is small and by itself, and is shown or hidden by nobody else: each by the size it has across the eye */
  g.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.children.length && /^coast:(plain:duck|ships:barge:part)$/.test(o.name)) { o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); specks.push([o, o.geometry.boundingSphere.radius * 900]); } });
}
function tick() {
  if (!done && G.builtOf.coast) { const w = leaning || (leaning = lean()); while (!w.next().done); done = true; leaning = null; }
  light(); const c = G.camera.position; if (faint.length) { const d = hypot(c.x - 420, c.z - 715); for (const [m, far] of faint) m.visible = d < far; } if (rest) rest(c); for (const [m, far] of specks) m.visible = at.setFromMatrixPosition(m.matrixWorld).add(m.geometry.boundingSphere.center).distanceTo(c) < far; for (const q of G.chests || []) if (q.zone === 'coast') { const on = hypot(q.group.position.x - c.x, q.group.position.z - c.z) < 220; for (const m of q.group.children) m.visible = on; }
}
/* the two dearest places one can stand in, found by asking eight ways round at every 24 m of the city and every 32 m of the rest: the most
   triangles (3.4 M) and the most draws (just under 400). The `budget` suite counts both */
export const SKYLINE = { id: 'skyline', order: 25, replaces: [], build(g) { region().fair = FAIR; shades(g); faraway(g); smoke(g); }, tick,
  jumps: (kit) => ({
    'coast-north': { name: 'The Gilded Coast: the city from the north fields', what: 'in the long grass of the fields north of the city at ten in the morning, with the mages’ hill standing over you: their school and its turning rings on top, the villas along its side, pines down to the corn', hour: 10, zone: 'coast', say: 'The mages’ hill, from the fields behind it.', at: kit.facing(96, -720, 396, -420), setup() { kit.glider(200); } },
    'coast-hillside': { name: 'The Gilded Coast: from the mages’ hill', what: 'on the grass between the villas of the mages’ hill at ten in the morning, looking down past the houses to the palace, its terraced garden and the river', hour: 10, zone: 'coast', say: 'Step off and glide down to the city.', at: kit.facing(504, -512, 304, -312), setup() { kit.glider(200); } },
    'coast-lip': { name: 'The Gilded Coast: the view, by day', what: 'at the edge of the great cliff at ten in the morning, with the whole country below you: the farmland and its trees, the river, the capital and the sea, and an island faint on the horizon', hour: 10, zone: 'coast', say: 'Look first. Then step off and glide down.', at: kit.facing(-648, -345, 300, -330), setup() { kit.glider(200); }, open() { G.cam.pitch = 0.3; } },
    'coast-lip-evening': { name: 'The Gilded Coast: the view, at evening', what: 'the same cliff’s edge just before sunset, the low sun behind you gold on the city and long shadows behind the trees', hour: 17.4, zone: 'coast', say: 'Look first. Then step off and glide down.', at: kit.facing(-648, -345, 300, -330), setup() { kit.glider(200); }, open() { G.cam.pitch = 0.3; } },
  }),
  views: [{ jump: 'coast-north', name: 'The mages’ hill from the north fields' }, { jump: 'coast-hillside', name: 'The capital from the mages’ hill' }] };
