/* global THREE */
// Trees, bushes and boulders. Near ones are leaf cards with rounded normals (a painter's canopy); far ones are a few
// low blobs. Each kind is two or three instanced draws, refilled when the eye has moved.
import * as Land from '../world/land.js';
import { U, lambert, mergeGeos, paint } from './shared.js';
import { rng, hash2, TAU, lerp, sat, fbm } from '../core/util.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V3(0, 1, 0);

function leafTexture(kind) {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'), r = rng('leaf' + kind);
  if (kind === 'needle') {
    g.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      const a = r() * TAU, r0 = r() * 40, r1 = 70 + r() * 52, l = 150 + r() * 100;
      g.strokeStyle = `rgb(${l},${l},${l * 0.95})`; g.lineWidth = 5 + r() * 5;
      g.beginPath(); g.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0); g.lineTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1); g.stroke();
    }
  } else {
    for (let i = 0; i < 34; i++) {
      const a = r() * TAU, rad = Math.sqrt(r()) * 94, x = 128 + Math.cos(a) * rad, y = 128 + Math.sin(a) * rad;
      const l = 135 + (rad / 94) * 70 + r() * 50;
      g.fillStyle = `rgb(${l},${l},${l * 0.93})`;
      g.save(); g.translate(x, y); g.rotate(a + (r() - 0.5) * 1.4);
      g.beginPath(); g.ellipse(0, 0, kind === 'small' ? 17 : 25, kind === 'small' ? 10 : 13, 0, 0, TAU); g.fill(); g.restore();
    }
  }
  const d = g.getImageData(0, 0, n, n).data, out = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const a = d[i * 4 + 3];
    if (a < 10) { out[i * 4] = 190; out[i * 4 + 1] = 190; out[i * 4 + 2] = 178; out[i * 4 + 3] = 0; }
    else { out[i * 4] = d[i * 4]; out[i * 4 + 1] = d[i * 4 + 1]; out[i * 4 + 2] = d[i * 4 + 2]; out[i * 4 + 3] = a; }
  }
  const t = new THREE.DataTexture(out, n, n, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

function tube(p0, p1, r0, r1, seg, hex, ao) {
  const d = p1.clone().sub(p0), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, true);
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  g.translate(p0.x, p0.y, p0.z);
  g.deleteAttribute('uv');
  return paint(g, hex, ao ? { ao } : {});
}

// Leaf cards on the skins of a few ellipsoids. Normals lean toward "out from the canopy's heart" so the whole reads as one soft mass.
function cardGeo(list) {
  const n = list.length, pos = new Float32Array(n * 12), nor = new Float32Array(n * 12), col = new Float32Array(n * 12), uv = new Float32Array(n * 8), idx = [];
  list.forEach((c, i) => {
    const o = i * 12, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    q.forEach(([a, b], j) => {
      pos[o + j * 3] = c.p.x + c.t.x * a * c.sx + c.b.x * b * c.sy; pos[o + j * 3 + 1] = c.p.y + c.t.y * a * c.sx + c.b.y * b * c.sy; pos[o + j * 3 + 2] = c.p.z + c.t.z * a * c.sx + c.b.z * b * c.sy;
      nor[o + j * 3] = c.n.x; nor[o + j * 3 + 1] = c.n.y; nor[o + j * 3 + 2] = c.n.z;
      col[o + j * 3] = col[o + j * 3 + 1] = col[o + j * 3 + 2] = c.k;
      uv[i * 8 + j * 2] = (a + 1) / 2; uv[i * 8 + j * 2 + 1] = (b + 1) / 2;
    });
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
function puffCards(puffs, r, size) {
  let y0 = 1e9, y1 = -1e9; const cen = V3();
  for (const p of puffs) { y0 = Math.min(y0, p.c.y - p.r.y); y1 = Math.max(y1, p.c.y + p.r.y); cen.add(p.c); }
  cen.divideScalar(puffs.length);
  const out = [];
  for (const p of puffs) {
    const count = Math.round(p.r.x * (p.dense || 4.6));
    for (let i = 0; i < count; i++) {
      const y = lerp(-0.5, 1, r()), a = r() * TAU, rr = Math.sqrt(1 - y * y);
      const d = V3(Math.cos(a) * rr, y, Math.sin(a) * rr);
      const P = p.c.clone().add(V3(d.x * p.r.x, d.y * p.r.y, d.z * p.r.z).multiplyScalar(0.8));
      const nrm = d.clone().add(V3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.7)).normalize();
      const t0 = V3().crossVectors(nrm, Math.abs(nrm.y) > 0.9 ? V3(1, 0, 0) : UP).normalize(), b0 = V3().crossVectors(nrm, t0);
      const roll = r() * TAU, t = t0.clone().multiplyScalar(Math.cos(roll)).addScaledVector(b0, Math.sin(roll)), b = V3().crossVectors(nrm, t);
      const s = size * p.r.x * (0.8 + 0.5 * r());
      const sn = P.clone().sub(cen); sn.y *= 1.2; sn.normalize().multiplyScalar(0.78).addScaledVector(nrm, 0.22).normalize();
      out.push({ p: P, t, b, n: sn, sx: s, sy: s, k: (0.42 + 0.58 * sat((P.y - y0) / (y1 - y0))) * (0.82 + 0.3 * r()) });
    }
  }
  return out;
}
function blobGeo(puffs, max, kmul = 0.86) {
  let y0 = 1e9, y1 = -1e9; const cen = V3();
  for (const p of puffs) { y0 = Math.min(y0, p.c.y - p.r.y); y1 = Math.max(y1, p.c.y + p.r.y); cen.add(p.c); }
  cen.divideScalar(puffs.length);
  const big = puffs.slice().sort((a, b) => b.r.x - a.r.x).slice(0, max), parts = [];
  for (const p of big) {
    const g = new THREE.IcosahedronGeometry(1, 0);
    g.deleteAttribute('uv'); g.scale(p.r.x * 1.12, p.r.y * 1.12, p.r.z * 1.12); g.translate(p.c.x, p.c.y, p.c.z);
    const pos = g.attributes.position, nor = g.attributes.normal, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const v = V3(pos.getX(i), pos.getY(i), pos.getZ(i)), sn = v.clone().sub(cen); sn.y *= 1.2; sn.normalize();
      nor.setXYZ(i, sn.x, sn.y, sn.z);
      col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = (0.42 + 0.58 * sat((v.y - y0) / (y1 - y0))) * kmul;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parts.push(g);
  }
  return parts;
}

/* the leaf cards of a crown that is built somewhere else (the great trees of the hunters' lookout, world/lookout.js;
   Session 3403): the same cards on the same puffs as an oak's, with the leaf's colour in the corners, since such a
   tree is one mesh and has no colour of its own as an instance has. `cols` are linear, one picked a card */
export function crownGeo(puffs, r, cols, size = 0.6) {
  const g = cardGeo(puffCards(puffs, r, size)), c = g.attributes.color.array;
  for (let i = 0; i < c.length; i += 12) { const q = cols[Math.floor(r() * cols.length)]; for (let j = 0; j < 12; j += 3) { c[i + j] *= q[0]; c[i + j + 1] *= q[1]; c[i + j + 2] *= q[2]; } }
  return g;
}
const BARK = { oak: 0x4a3a2a, birch: 0xd9d6c8, pine: 0x3d2c20 };
function makeOak(r) {
  const H = 3.0 + r() * 1.6, R = 0.3 + r() * 0.14, lean = V3((r() - 0.5) * 1.2, 0, (r() - 0.5) * 1.2);
  const p0 = V3(0, -0.6, 0), p1 = V3(lean.x * 0.35, H * 0.55, lean.z * 0.35), p2 = V3(lean.x, H, lean.z);
  const trunk = [tube(p0, p1, R * 1.5, R, 7, BARK.oak, 0.35), tube(p1, p2, R, R * 0.78, 7, BARK.oak)];
  const puffs = [{ c: p2.clone().add(V3(0, 2.3, 0)), r: V3(3.1, 2.5, 3.1) }];
  const nb = 4 + Math.floor(r() * 2), a0 = r() * TAU;
  for (let i = 0; i < nb; i++) {
    const a = a0 + (i / nb) * TAU + (r() - 0.5) * 0.6, rad = 2.4 + r() * 1.1, pr = 1.9 + r() * 0.8;
    const c = p2.clone().add(V3(Math.cos(a) * rad, 0.5 + r() * 1.5, Math.sin(a) * rad));
    puffs.push({ c, r: V3(pr, pr * 0.82, pr) });
    trunk.push(tube(p2.clone().add(V3(0, -0.5, 0)), c, R * 0.42, R * 0.16, 5, BARK.oak));
  }
  puffs.push({ c: p2.clone().add(V3((r() - 0.5) * 1.5, 4.2, (r() - 0.5) * 1.5)), r: V3(2.0, 1.6, 2.0) });
  return { trunk: mergeGeos(trunk), leaf: cardGeo(puffCards(puffs, r, 0.6)), lo: mergeGeos([tube(p0, p2, R * 1.3, R * 0.8, 5, BARK.oak), ...blobGeo(puffs, 3)]), rad: R * 1.15, tex: 'broad' };
}
function makeBirch(r) {
  const H = 6.5 + r() * 2.5, R = 0.13 + r() * 0.05, lean = V3((r() - 0.5) * 1.4, 0, (r() - 0.5) * 1.4);
  const p0 = V3(0, -0.5, 0), p1 = V3(lean.x * 0.4, H * 0.55, lean.z * 0.4), p2 = V3(lean.x, H, lean.z);
  const trunk = [tube(p0, p1, R * 1.4, R, 6, BARK.birch, 0.3), tube(p1, p2, R, R * 0.5, 6, BARK.birch)];
  // the bark's dark lenticels, as jitter on the colour
  const col = trunk[0].attributes.color; for (let i = 0; i < col.count; i++) if (r() < 0.3) col.setXYZ(i, 0.1, 0.09, 0.08);
  const puffs = [], nb = 6 + Math.floor(r() * 2);
  for (let i = 0; i < nb; i++) {
    const t = 0.5 + (i / nb) * 0.55, a = r() * TAU, rad = (1.5 - t) * 1.5 * (0.6 + r() * 0.6), pr = 1.1 + r() * 0.55;
    const base = p1.clone().lerp(p2, (t - 0.5) / 0.5);
    const c = base.clone().add(V3(Math.cos(a) * rad, r() * 0.6, Math.sin(a) * rad));
    puffs.push({ c, r: V3(pr, pr * 0.9, pr), dense: 6 });
    trunk.push(tube(base, c, R * 0.3, R * 0.12, 4, BARK.birch));
  }
  return { trunk: mergeGeos(trunk), leaf: cardGeo(puffCards(puffs, r, 0.62)), lo: mergeGeos([tube(p0, p2, R * 1.4, R * 0.6, 5, BARK.birch), ...blobGeo(puffs, 3)]), rad: R * 1.3, tex: 'small' };
}
function makePine(r) {
  const H = 11 + r() * 6, R = 0.26 + r() * 0.1;
  const p0 = V3(0, -0.6, 0), p2 = V3((r() - 0.5) * 0.5, H, (r() - 0.5) * 0.5);
  const trunk = [tube(p0, p2, R * 1.3, R * 0.25, 6, BARK.pine, 0.3)];
  const cards = [], tiers = 7, lo = [];
  for (let i = 0; i < tiers; i++) {
    const f = i / (tiers - 1), y = H * (0.26 + 0.72 * f), rad = lerp(3.4, 0.7, f) * (0.9 + r() * 0.2), n = Math.round(lerp(9, 5, f)), a0 = r() * TAU;
    for (let j = 0; j < n; j++) {
      const a = a0 + (j / n) * TAU + (r() - 0.5) * 0.4, out = V3(Math.cos(a), 0, Math.sin(a));
      const P = out.clone().multiplyScalar(rad * 0.56); P.y = y - rad * 0.2;
      const nrm = out.clone().multiplyScalar(0.55).add(V3(0, 0.83, 0)).normalize();
      const t = V3().crossVectors(UP, out).normalize(), b = V3().crossVectors(nrm, t);
      cards.push({ p: P, t, b, n: out.clone().multiplyScalar(0.8).add(V3(0, 0.6, 0)).normalize(), sx: rad * 0.62, sy: rad * 0.7, k: (0.5 + 0.5 * f) * (0.85 + 0.25 * r()) });
    }
  }
  for (let j = 0; j < 2; j++) {
    const a = j * 1.57, t = V3(Math.cos(a), 0, Math.sin(a));
    cards.push({ p: V3(p2.x, H + 0.2, p2.z), t, b: UP.clone(), n: V3(0, 1, 0), sx: 0.9, sy: 1.5, k: 1 });
  }
  for (let i = 0; i < 2; i++) {
    const g = new THREE.ConeGeometry(lerp(3.3, 2.0, i), H * 0.5, 6, 1, true); g.deleteAttribute('uv'); g.translate(0, H * (0.42 + i * 0.3), 0);
    const col = new Float32Array(g.attributes.position.count * 3), pos = g.attributes.position;
    for (let k = 0; k < pos.count; k++) col[k * 3] = col[k * 3 + 1] = col[k * 3 + 2] = (0.5 + 0.5 * sat(pos.getY(k) / H)) * 0.8;
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); lo.push(g);
  }
  return { trunk: mergeGeos(trunk), leaf: cardGeo(cards), lo: mergeGeos([tube(p0, V3(p2.x, H * 0.4, p2.z), R * 1.3, R, 5, BARK.pine), ...lo]), rad: R * 1.2, tex: 'needle' };
}
function makeBush(r) {
  const puffs = [], nb = 2 + Math.floor(r() * 2);
  for (let i = 0; i < nb; i++) { const pr = 0.7 + r() * 0.5; puffs.push({ c: V3((r() - 0.5) * 1.3, pr * 0.55, (r() - 0.5) * 1.3), r: V3(pr, pr * 0.8, pr), dense: 9 }); }
  return { trunk: null, leaf: cardGeo(puffCards(puffs, r, 0.72)), lo: mergeGeos(blobGeo(puffs, 2)), rad: 0, tex: 'small' };
}
function makeRock(r) {
  const g = new THREE.IcosahedronGeometry(1, 1); g.deleteAttribute('uv');
  const pos = g.attributes.position, seed = Math.floor(r() * 1000), col = new Float32Array(pos.count * 3);
  const sq = V3(0.8 + r() * 0.6, 0.55 + r() * 0.4, 0.8 + r() * 0.6);
  for (let i = 0; i < pos.count; i++) {
    const v = V3(pos.getX(i), pos.getY(i), pos.getZ(i));
    const d = 1 + fbm(v.x * 1.3 + seed, v.y * 1.3 + v.z * 1.7, 2, seed) * 0.34;
    v.multiplyScalar(d).multiply(sq); pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  const nor = g.attributes.normal, c0 = new THREE.Color(0x6c665e), c1 = new THREE.Color(0x4a5a2c);
  for (let i = 0; i < pos.count; i++) {
    const m = sat((nor.getY(i) - 0.55) * 3) * 0.6, k = 0.75 + 0.3 * sat(pos.getY(i) + 0.5);
    col[i * 3] = lerp(c0.r, c1.r, m) * k; col[i * 3 + 1] = lerp(c0.g, c1.g, m) * k; col[i * 3 + 2] = lerp(c0.b, c1.b, m) * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

const WIND_PARS = /* glsl */`uniform sampler2D noiseTex;`;
const WIND = /* glsl */`
#ifdef USE_INSTANCING
  vec3 torg = instanceMatrix[3].xyz;
#else
  vec3 torg = modelMatrix[3].xyz;
#endif
{ float ph = torg.x * 0.13 + torg.z * 0.17;
  float gust = texture2D(noiseTex, torg.xz * 0.004 - uTime * 0.02 * uWind.xy).r;
  float hh = max(transformed.y, 0.0), sw = (0.3 + gust) * uWind.z;
  transformed.xz += uWind.xy * (sin(uTime * 1.1 + ph) * 0.5 + 0.35) * hh * hh * 0.0028 * sw;
#ifdef LEAF
  transformed += normal * sin(uTime * 2.7 + ph * 7.0 + position.x * 2.3 + position.y * 1.7) * 0.05 * sw;
#endif
}`;
const LEAF_COLOR = /* glsl */`
{ float lg = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lg) * vec3(0.42, 0.38, 0.47), uCorrupt * 0.9); }`;
const LEAF_LIGHT = /* glsl */`
{ vec3 Vd = normalize(vWPos - cameraPosition); float tr = pow(max(dot(Vd, uSunDir), 0.0), 2.5);
  outgoingLight += diffuseColor.rgb * (uSunColor * tr * 0.14 + uSkyColor * 0.22); }`;

// leaf colours, linear
const LEAVES = {
  oak: [[0.105, 0.2, 0.045], [0.085, 0.17, 0.04], [0.14, 0.22, 0.045]],
  autumn: [[0.5, 0.3, 0.035], [0.52, 0.17, 0.03], [0.4, 0.075, 0.035], [0.42, 0.36, 0.05]],
  birch: [[0.22, 0.3, 0.06], [0.28, 0.33, 0.06], [0.45, 0.4, 0.07]],
  pine: [[0.035, 0.095, 0.05], [0.045, 0.11, 0.05]],
  bush: [[0.09, 0.17, 0.04], [0.13, 0.19, 0.05], [0.07, 0.14, 0.05]],
};

/* What is scattered goes by the land that is loaded (its heights, its woods, its roads) and by a few rules that are a
   region's own, its definition's `flora` (world/land.js): any it leaves out is the plain one here (Session 3331) */
const RULES = {
  roofed: () => false,     // under a roof you can walk in under: no tree
  autumn: () => 0.16,      // the share of oaks that have turned
  pines: () => false,      // pines whatever the height
  town: () => 1e9,         // metres from the middle of a settlement: few trees close in, and no lone ones
  scree: () => 0,          // more strewn rock, added to its chance
  swept: () => false,      // no strewn rock at all
  steep: 0.62,             // no tree roots on ground steeper than this, in metres a metre
};
export class Flora {
  constructor(scene, quality = 1) {
    this.group = new THREE.Group(); this.group.name = 'flora'; scene.add(this.group);
    this.hiR = 150 * Math.sqrt(quality);
    const tex = { broad: leafTexture('broad'), small: leafTexture('small'), needle: leafTexture('needle') };
    const trunkMat = lambert({ vertexColors: true }, { key: 'trunk', vpars: WIND_PARS, vmain: WIND });
    const loMat = lambert({ vertexColors: true }, { key: 'treelo', vpars: WIND_PARS, vmain: WIND, fcolor: LEAF_COLOR, flight: LEAF_LIGHT });
    const leafMats = {};
    for (const k in tex) {
      const m = lambert({ map: tex[k], alphaTest: 0.45, alphaToCoverage: true, side: THREE.DoubleSide, vertexColors: true }, {
        key: 'leaf', vpars: WIND_PARS, vmain: WIND, fcolor: LEAF_COLOR, flight: LEAF_LIGHT,
        fnormal: '#ifdef DOUBLE_SIDED\n normal *= faceDirection;\n#endif\n normal = normalize(normal + (viewMatrix * vec4(uSunDir, 0.0)).xyz * 0.5);',
      });
      m.defines = { LEAF: 1 }; leafMats[k] = m;
    }
    const r = rng('flora-shapes');
    const shapes = { oak: [makeOak(r), makeOak(r), makeOak(r)], birch: [makeBirch(r), makeBirch(r)], pine: [makePine(r), makePine(r)], bush: [makeBush(r), makeBush(r)] };
    const rockGeos = [makeRock(r), makeRock(r), makeRock(r)], rockMat = lambert({ vertexColors: true }, { key: 'rock' });
    this.made = { shapes, leafMats, trunkMat, loMat, rockGeos, rockMat };
    this.grow();
  }
  /* scatter the loaded region's trees and rocks. The shapes and the materials are made once; a region's own are the
     instances of them, let go when another region is loaded and grown again from its land */
  grow() {
    const { shapes, leafMats, trunkMat, loMat } = this.made;
    for (const m of [...this.group.children]) { this.group.remove(m); m.dispose(); }
    this.rule = { ...RULES, ...(Land.region().flora || null) }; this.high = Land.region().high || 0;
    this.trees = [];
    const items = this.scatter(shapes);
    this.kinds = [];
    for (const sp in shapes) shapes[sp].forEach((sh, vi) => {
      const list = items.filter((t) => t.sp === sp && t.v === vi);
      if (!list.length) return;
      const n = list.length, hiCap = Math.min(n, sp === 'bush' ? 500 : 420);
      const k = { list, mats: new Float32Array(n * 16), cols: new Float32Array(n * 3), xs: new Float32Array(n), zs: new Float32Array(n) };
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      list.forEach((t, i) => {
        e.set(t.tx, t.rot, t.tz); q.setFromEuler(e);
        m4.compose(V3(t.x, t.y, t.z), q, V3(t.s, t.s * t.sy, t.s)); m4.toArray(k.mats, i * 16);
        k.cols.set(t.col, i * 3); k.xs[i] = t.x; k.zs[i] = t.z;
      });
      const inst = (geo, mat, cap, color, shadow) => {
        const m = new THREE.InstancedMesh(geo, mat, cap);
        m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.count = 0; m.matrixAutoUpdate = false;
        if (color) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
        this.group.add(m); return m;
      };
      k.leaf = inst(sh.leaf, leafMats[sh.tex], hiCap, true, true);
      k.trunk = sh.trunk ? inst(sh.trunk, trunkMat, hiCap, false, true) : null;
      k.lo = inst(sh.lo, loMat, n, true, false);
      this.kinds.push(k);
    });
    this.rocks = this.scatterRocks();
    this.lastX = 1e9; this.lastZ = 1e9;
  }
  scatter(shapes) {
    const out = [], cell = 8, half = 1000, rule = this.rule, high = this.high, underRoof = rule.roofed;
    const place = (x, z, sp, h) => {
      const r = rng(`tree:${Math.round(x)}:${Math.round(z)}`);
      const v = Math.floor(r() * shapes[sp].length);
      let pal = LEAVES[sp];
      if (sp === 'oak' && r() < rule.autumn(x, z)) pal = LEAVES.autumn;
      const c = r.pick(pal), j = 0.85 + r() * 0.3;
      const s = sp === 'bush' ? 0.8 + r() * 0.9 : 0.8 + r() * 0.55;
      const t = { x, y: h, z, sp, v, s, sy: 0.9 + r() * 0.25, rot: r() * TAU, tx: (r() - 0.5) * 0.08, tz: (r() - 0.5) * 0.08, col: [c[0] * j, c[1] * j, c[2] * j] };
      out.push(t);
      if (shapes[sp][v].rad) this.trees.push({ x, z, r: shapes[sp][v].rad * s + 0.12, y: h });
    };
    for (let gz = -half; gz < half; gz += cell) for (let gx = -half; gx < half; gx += cell) {
      const ix = gx / cell, iz = gz / cell;
      const x = gx + hash2(ix, iz, 1) * cell, z = gz + hash2(ix, iz, 2) * cell, roll = hash2(ix, iz, 3);
      const h = Land.heightAt(x, z);
      if (h < 1.0 || h - high > 240) continue;
      if (Land.maskAt(x, z, 0) > 0.03 || Land.maskAt(x, z, 1) > 0.03 || Land.maskAt(x, z, 2) > 0.03) continue;
      const sl = Land.slopeAt(x, z);
      if (sl > rule.steep) continue;
      const f = Land.forestAt(x, z);
      const vd = rule.town(x, z);
      let sp = null;
      if (roll < f * 0.56) {
        const k = hash2(ix, iz, 4), rd = Land.riverDist(x, z);
        if (h - high > 105 + k * 40 || rule.pines(x, z)) sp = k < 0.85 ? 'pine' : 'birch';
        else if (rd < 55) sp = k < 0.55 ? 'birch' : 'oak';
        else sp = k < 0.7 ? 'oak' : k < 0.87 ? 'birch' : 'pine';
      } else if (roll > 0.992 && vd > 96 && sl < 0.35 && h - high < 120) sp = hash2(ix, iz, 5) < 0.7 ? 'oak' : 'birch';
      else if (roll > 0.955 - f * 0.1 && roll < 0.99 && vd > 60 && h - high < 150) sp = 'bush';
      if (sp && sp !== 'bush' && underRoof(x, z)) sp = null;
      if (sp) place(x, z, sp, h);
    }
    return out;
  }
  scatterRocks() {
    const geos = this.made.rockGeos, lists = [[], [], []], mat = this.made.rockMat, rule = this.rule, high = this.high;
    this.rockList = [];
    for (let gz = -1000; gz < 1000; gz += 11) for (let gx = -1000; gx < 1000; gx += 11) {
      const ix = gx / 11, iz = gz / 11, x = gx + hash2(ix, iz, 21) * 11, z = gz + hash2(ix, iz, 22) * 11;
      const h = Land.heightAt(x, z); if (h < -1.5 || h - high > 300) continue;
      if (Land.maskAt(x, z, 0) > 0.02 || Land.maskAt(x, z, 1) > 0.02 || Land.maskAt(x, z, 2) > 0.05) continue;
      const sl = Land.slopeAt(x, z), rd = Land.riverDist(x, z);
      let p = 0.012 + sat((sl - 0.3) * 2) * 0.35 + (rd < 16 ? 0.14 : 0) + sat((h - high - 100) / 200) * 0.12;
      p += rule.scree(x, z);
      if (rule.swept(x, z)) p = 0;
      if (hash2(ix, iz, 23) > p) continue;
      const big = hash2(ix, iz, 24), s = big > 0.93 ? 1.6 + hash2(ix, iz, 25) * 2.6 : 0.3 + hash2(ix, iz, 25) * 0.8;
      const rock = { x, z, y: h - s * 0.25, s, rot: hash2(ix, iz, 26) * TAU };
      lists[Math.floor(hash2(ix, iz, 27) * 3)].push(rock);
      if (s > 1.1) this.rockList.push({ x, z, r: s * 0.8, y: h, top: h + s * 0.45 });
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    return lists.map((list, i) => {
      const m = new THREE.InstancedMesh(geos[i], mat, list.length);
      list.forEach((k, j) => { q.setFromAxisAngle(UP, k.rot); m4.compose(V3(k.x, k.y, k.z), q, V3(k.s, k.s, k.s)); m.setMatrixAt(j, m4); });
      m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.matrixAutoUpdate = false;
      this.group.add(m); return m;
    });
  }
  update(cam) {
    const x = cam.position.x, z = cam.position.z;
    if (Math.abs(x - this.lastX) + Math.abs(z - this.lastZ) < 9) return;
    this.lastX = x; this.lastZ = z;
    const R2 = this.hiR * this.hiR;
    for (const k of this.kinds) {
      let nh = 0, nl = 0;
      const hiCap = k.leaf.instanceMatrix.count, lm = k.leaf.instanceMatrix.array, lc = k.leaf.instanceColor.array, tm = k.trunk && k.trunk.instanceMatrix.array;
      const om = k.lo.instanceMatrix.array, oc = k.lo.instanceColor.array;
      for (let i = 0, n = k.list.length; i < n; i++) {
        const dx = k.xs[i] - x, dz = k.zs[i] - z, o = i * 16;
        if (dx * dx + dz * dz < R2 && nh < hiCap) {
          for (let j = 0; j < 16; j++) lm[nh * 16 + j] = k.mats[o + j];
          if (tm) for (let j = 0; j < 16; j++) tm[nh * 16 + j] = k.mats[o + j];
          lc[nh * 3] = k.cols[i * 3]; lc[nh * 3 + 1] = k.cols[i * 3 + 1]; lc[nh * 3 + 2] = k.cols[i * 3 + 2]; nh++;
        } else {
          for (let j = 0; j < 16; j++) om[nl * 16 + j] = k.mats[o + j];
          oc[nl * 3] = k.cols[i * 3]; oc[nl * 3 + 1] = k.cols[i * 3 + 1]; oc[nl * 3 + 2] = k.cols[i * 3 + 2]; nl++;
        }
      }
      k.leaf.count = nh; k.leaf.instanceMatrix.needsUpdate = true; k.leaf.instanceColor.needsUpdate = true;
      if (k.trunk) { k.trunk.count = nh; k.trunk.instanceMatrix.needsUpdate = true; }
      k.lo.count = nl; k.lo.instanceMatrix.needsUpdate = true; k.lo.instanceColor.needsUpdate = true;
    }
  }
}
