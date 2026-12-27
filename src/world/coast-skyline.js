/* global THREE */
/* The Gilded Coast, piece 25: the budget and the skyline (Session 3747). Last, and alone; it may touch every piece, and only what is drawn.
   It builds nothing. When the pieces are up it goes over what they made, so that no place one can stand in draws what one cannot see:
     cut      a great mesh is drawn by the patch: what is behind one's back, or further than the sun's shadows are drawn, is left
              out. The same triangles, sorted by where they lie
     flock    the market's rafts and boats are a mesh each, since each rides the water by itself: from far off they are one, at rest
     chests   none drawn past 220 m, where one is four pixels
     specks   a duck, a ship's wheel, a barge's oar: not drawn from where one is under two pixels
   What it does with the grass, the corn and the land is in their own modules: render/tiles.js, render/terrain.js */
import { G } from '../game/ctx.js';
import { FLEET } from './coast-river-raft.js';
import { DAY } from '../render/sky.js';
import { region } from './land.js';

const { hypot, floor } = Math;
/* [the mesh's name, the patch's side in metres] */
const CUT = [['coast:hill:pine', 240], ['coast:hill:olive', 240], ['coast:hill:fine', 240], ['coast:gardens:fine', 90], ['coast:gardens:green', 100],
  ['coast:basins:life', 90], ['coast:basins:stone', 120], ['coast:basins:boats', 90], ['coast:river:gear:near', 120], ['coast:river:banks:near', 160]];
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

/* ---------------- its own light ----------------
   "the warmest in the game: high white noons, long gold evenings, a haze over the sea, no violet" (docs/regions/gilded-coast.md): the day of
   every region (render/sky.js, `KEYS`, by the sun's height), with a deeper blue overhead and gold where that one is violet; a thinner air, or the
   city was a grey shape a kilometre off; and clouds heaped round the horizon, as in the key frame (OG-077) */
const OWN = { '-0.1': { zen: [0.045, 0.075, 0.17], hor: [0.42, 0.235, 0.14], amb: [0.34, 0.31, 0.44], cl: [0.62, 0.34, 0.24], cd: [0.09, 0.075, 0.12] },
  0.03: { zen: [0.045, 0.22, 0.5], hor: [1.02, 0.58, 0.23], amb: [0.55, 0.48, 0.5], cl: [1.35, 0.82, 0.48], cd: [0.27, 0.19, 0.22] },
  0.2: { zen: [0.03, 0.24, 0.72], hor: [0.8, 0.64, 0.4] }, 0.55: { zen: [0.055, 0.22, 0.69], hor: [0.41, 0.62, 0.87] }, 1: { zen: [0.05, 0.2, 0.7], hor: [0.4, 0.62, 0.89] } };
const FAIR = { keys: DAY.map((k) => ({ ...k, ...OWN[k.e] })), fog: 0.62, bank: 1 };

let done = false; const specks = [], at = new THREE.Vector3();
function lean() {
  const g = G.builtOf.coast.group, by = new Map(CUT), L = []; g.traverse((o) => { if (o.isMesh && by.has(o.name)) L.push(o); }); for (const m of L) cut(m, by.get(m.name)); flock(g);
  /* what is small and by itself, and is shown or hidden by nobody else: each by the size it has across the eye */
  g.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.children.length && /^coast:(plain:duck|ships:barge:part)$/.test(o.name)) { o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); specks.push([o, o.geometry.boundingSphere.radius * 900]); } });
}
function tick() {
  if (!done && G.builtOf.coast) { done = true; lean(); }
  const c = G.camera.position; if (rest) rest(c); for (const [m, far] of specks) m.visible = at.setFromMatrixPosition(m.matrixWorld).add(m.geometry.boundingSphere.center).distanceTo(c) < far; for (const q of G.chests || []) if (q.zone === 'coast') { const on = hypot(q.group.position.x - c.x, q.group.position.z - c.z) < 220; for (const m of q.group.children) m.visible = on; }
}
/* the two dearest places one can stand in, found by asking eight ways round at every 24 m of the city and every 32 m of the rest: the most
   triangles (3.4 M) and the most draws (just under 400). The `budget` suite counts both */
export const SKYLINE = { id: 'skyline', order: 25, replaces: [], build: () => { region().fair = FAIR; }, tick,
  jumps: (kit) => ({
    'coast-north': { name: 'The Gilded Coast: the city from the north fields', what: 'in the long grass of the fields north of the city at ten in the morning, with the mages’ hill standing over you: their school and its turning rings on top, the villas along its side, pines down to the corn', hour: 10, zone: 'coast', say: 'The mages’ hill, from the fields behind it.', at: kit.facing(96, -720, 396, -420), setup() { kit.glider(200); } },
    'coast-hillside': { name: 'The Gilded Coast: from the mages’ hill', what: 'on the grass between the villas of the mages’ hill at ten in the morning, looking down past the houses to the palace, its terraced garden and the river', hour: 10, zone: 'coast', say: 'Step off and glide down to the city.', at: kit.facing(504, -512, 304, -312), setup() { kit.glider(200); } },
  }),
  views: [{ jump: 'coast-north', name: 'The mages’ hill from the north fields' }, { jump: 'coast-hillside', name: 'The capital from the mages’ hill' }] };
