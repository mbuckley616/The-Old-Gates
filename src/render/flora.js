/* global THREE */
// Trees, bushes and boulders. Near ones are leaf cards with rounded normals (a painter's canopy); far ones are a few
// low blobs. Each kind is two or three instanced draws, refilled when the eye has moved.
import * as Land from '../world/land.js';
import { U, lambert, mergeGeos, paint } from './shared.js';
import { rng, hash2, TAU, lerp, sat, fbm } from '../core/util.js';
import { G } from '../game/ctx.js';
import { makeGreat, GREAT, GREAT_LEAVES } from './greattree.js';   /* the Deepwood's great trees (Session 3426) */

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
    for (let i = 0, n = kind === 'sparse' ? 21 : 34; i < n; i++) {   /* `sparse`: what a great crown's shadow is cut from (Session 3426) */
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

// Two lengths of one trunk that leans more higher up. Each tube's end is square to its own line, so where the lines part
// the two rings stood open on one side and the field behind showed through a trunk cut in two (Session 3604): the ring
// they share is set half way between the two.
function joined(a, b, seg) {
  const p = a.attributes.position, q = b.attributes.position;
  for (let i = 0; i <= seg; i++) { const k = seg + 1 + i, x = (p.getX(i) + q.getX(k)) / 2, y = (p.getY(i) + q.getY(k)) / 2, z = (p.getZ(i) + q.getZ(k)) / 2; p.setXYZ(i, x, y, z); q.setXYZ(k, x, y, z); }
  return [a, b];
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
/* (a leaf made so sways with the square of its height in its own mesh (`hh`, below): lay the puffs about the mesh’s own origin and set
   the mesh at its place, or on high ground they blow metres from where they were put; Session 3720) */
export function crownGeo(puffs, r, cols, size = 0.6) {
  const g = cardGeo(puffCards(puffs, r, size)), c = g.attributes.color.array;
  for (let i = 0; i < c.length; i += 12) { const q = cols[Math.floor(r() * cols.length)]; for (let j = 0; j < 12; j += 3) { c[i + j] *= q[0]; c[i + j + 1] *= q[1]; c[i + j + 2] *= q[2]; } }
  return g;
}
const BARK = { oak: 0x4a3a2a, birch: 0xd9d6c8, pine: 0x3d2c20 };
function makeOak(r) {
  const H = 3.0 + r() * 1.6, R = 0.3 + r() * 0.14, lean = V3((r() - 0.5) * 1.2, 0, (r() - 0.5) * 1.2);
  const p0 = V3(0, -0.6, 0), p1 = V3(lean.x * 0.35, H * 0.55, lean.z * 0.35), p2 = V3(lean.x, H, lean.z);
  const trunk = joined(tube(p0, p1, R * 1.5, R, 7, BARK.oak, 0.35), tube(p1, p2, R, R * 0.78, 7, BARK.oak), 7);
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
  const trunk = joined(tube(p0, p1, R * 1.4, R, 6, BARK.birch, 0.3), tube(p1, p2, R, R * 0.5, 6, BARK.birch), 6);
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
#ifdef GREAT
  hh = sqrt(hh) * 2.4;   /* a great tree's top moves half a metre, not six (Session 3426) */
#endif
  transformed.xz += uWind.xy * (sin(uTime * 1.1 + ph) * 0.5 + 0.35) * hh * hh * 0.0028 * sw;
#ifdef LEAF
  transformed += normal * sin(uTime * 2.7 + ph * 7.0 + position.x * 2.3 + position.y * 1.7) * 0.05 * sw;
#endif
}`;
const LEAF_COLOR = /* glsl */`
{ float lg = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lg) * vec3(0.42, 0.38, 0.47), uCorrupt * 0.9);
  if (uBurnK > 0.0) { float bt = burnAt(vWPos.xz, 0.5, 0.5); float bn = fract(sin(dot(floor(vWPos * 4.0), vec3(12.9, 78.2, 37.7))) * 43758.5); if (bt > 0.3 + 0.7 * bn) discard; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lg) * vec3(1.0, 0.55, 0.2) + vec3(0.02, 0.01, 0.0), smoothstep(0.0, 0.3, bt)); } }   /* the burned village's trees: leaves gone in it, brown at its edge (Session 3687) */`;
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
  great: GREAT_LEAVES,
  /* and in a cold country (a region’s `flora.cold`; the Mark's; Session 4008) */
  coldPine: [[0.022, 0.05, 0.042], [0.03, 0.062, 0.05]], coldBush: [[0.035, 0.05, 0.035], [0.05, 0.05, 0.035]],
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
  /* great trees (Session 3426; render/greattree.js): `great(x, z)` is how likely one is to stand at a place, 0..1, and
     a region that has none leaves it out; `thin`, the share of its small trees that give way where great ones stand
     thickest; `bushFar`, metres beyond which a bush is not drawn at all (a dot of two pixels), 0 for never */
  cold: false,             // a cold country: every tree a pine, and dark (Session 4008)
  great: null, thin: 0, bushFar: 0, hide: 2, hideFar: 0,   // `hide`, `hideFar`: a small tree where `great` is over `hide` is not drawn from beyond `hideFar` metres: it is under a roof of crowns
};
/* the great trees' grid: one cell holds one at most, in its middle three fifths, so no two stand nearer than 6 m */
const GC = 15, cellKey = (i, j) => (i + 512) * 1024 + j + 512;
/* under them the light is greener (the frame's tint, render/post.js): `cast`, what is taken from red, green and blue
   at the most; how far a crown counts from, and how many crowns' worth is a closed roof. The dimness is the crowns'
   own shadow, which is deep, and with a low sun unbroken: so the frame is opened up by `open` at the most, as an eye
   opens under a roof, and a fight is seen; less as the sun climbs (`high`: from and to this height of it, down to
   this share), when the light comes down in flecks and the wood would be brighter than open ground. It is laid on before the film's curve (render/post.js),
   so a gap of sky or a sunlit ride seen from under the trees is bright and not burnt */
const SHADE = { cast: [0.04, 0, 0.14], open: 0.6, high: [0.5, 0.85, 0.1], reach: 45, full: 3.2, rate: 1.6, night: 0.6 };
/* a tree's three materials, near and far, a great tree's with `great` (and render/primer.js asks for one of each; Session 3669) */
export const trunkMaterial = (great) => { const m = lambert({ vertexColors: true }, { key: 'trunk', vpars: WIND_PARS, vmain: WIND, fcolor: 'if (uBurnK > 0.0) diffuseColor.rgb *= 1.0 - 0.85 * burnAt(vWPos.xz, 0.5, 0.5);' }); if (great) m.defines = { GREAT: 1 }; return m; };
export const farMaterial = (great) => { const m = lambert({ vertexColors: true }, { key: 'treelo', vpars: WIND_PARS, vmain: WIND, fcolor: LEAF_COLOR, flight: LEAF_LIGHT }); if (great) m.defines = { GREAT: 1 }; return m; };
export const rockMaterial = () => lambert({ vertexColors: true }, { key: 'rock', fcolor: 'if (uRust > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(0.34)) * vec3(2.15, 1.17, 0.74), 0.9 * uRust); if (uFrost > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(0.34)) * vec3(0.62, 0.68, 0.78), 0.9 * uFrost);' /* what has fallen from Ironhaven’s red cliffs is red (Session 3577) */ });
export function leafMaterial(map, great) {
  const m = lambert({ map, alphaTest: 0.45, alphaToCoverage: true, side: THREE.DoubleSide, vertexColors: true }, {
    key: 'leaf', vpars: WIND_PARS, vmain: WIND, fcolor: LEAF_COLOR, flight: LEAF_LIGHT,
    fnormal: '#ifdef DOUBLE_SIDED\n normal *= faceDirection;\n#endif\n normal = normalize(normal + (viewMatrix * vec4(uSunDir, 0.0)).xyz * 0.5);',
  });
  m.defines = great ? { LEAF: 1, GREAT: 1 } : { LEAF: 1 }; return m;
}
export class Flora {
  constructor(scene, quality = 1) {
    this.group = new THREE.Group(); this.group.name = 'flora'; scene.add(this.group);
    this.hiR = 150 * Math.sqrt(quality);
    const tex = { broad: leafTexture('broad'), small: leafTexture('small'), needle: leafTexture('needle') };
    const trunkMat = trunkMaterial(), loMat = farMaterial();
    /* a great tree's three are the same three, swaying as a great tree does; its leaf is the oak's, laid to repeat */
    const greatTrunk = trunkMaterial(true), greatLo = farMaterial(true);
    tex.great = tex.broad.clone(); tex.great.wrapS = tex.great.wrapT = THREE.RepeatWrapping; tex.great.needsUpdate = true;
    /* a great crown's shadow is cut from a thinner leaf than it is drawn with: a roof of them closed the ground off
       from the sun altogether, and the wood was too dark to fight in; so the light comes down in flecks */
    const sparse = leafTexture('sparse'); sparse.wrapS = sparse.wrapT = THREE.RepeatWrapping;
    const greatDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: sparse, alphaTest: 0.45, side: THREE.DoubleSide });
    const leafMats = {};
    for (const k in tex) leafMats[k] = leafMaterial(tex[k], k === 'great');
    const r = rng('flora-shapes');
    const shapes = { oak: [makeOak(r), makeOak(r), makeOak(r)], birch: [makeBirch(r), makeBirch(r)], pine: [makePine(r), makePine(r)], bush: [makeBush(r), makeBush(r)] };
    const rockGeos = [makeRock(r), makeRock(r), makeRock(r)], rockMat = rockMaterial();
    /* the great trees' four, off a stream of their own so that every other shape is what it was */
    { const gr = rng('great-shapes'), kit = { tube, cardGeo, puffCards, blobGeo }; shapes.great = [makeGreat(gr, kit), makeGreat(gr, kit), makeGreat(gr, kit), makeGreat(gr, kit)]; }
    this.made = { shapes, leafMats, trunkMat, loMat, greatTrunk, greatLo, greatDepth, rockGeos, rockMat };
    this.shade = 0; this.shadeNow = 0; this.shadeT = 0;
    this.grow();
  }
  /* scatter the loaded region's trees and rocks. The shapes and the materials are made once; a region's own are the
     instances of them, taken down when another region is loaded and kept (some 5 MB a region) for when it is loaded again */
  grow() {
    const id = Land.region().id, kept = this.grown || (this.grown = {});
    for (const m of [...this.group.children]) this.group.remove(m);
    if (kept[id]) { const { meshes, ...own } = kept[id]; Object.assign(this, own); for (const m of meshes) this.group.add(m); this.shade = 0; this.shadeNow = 0; this.lastX = 1e9; this.lastZ = 1e9; return; }
    for (const _ of this.growSteps());
  }
  /* the same in pieces, for a region being made ready (world/regions.js, `ahead`; Session 3873) */
  *growSteps() {
    const id = Land.region().id, kept = this.grown || (this.grown = {}), { shapes, leafMats, trunkMat, loMat, greatTrunk, greatLo } = this.made;
    this.rule = { ...RULES, ...(Land.region().flora || null) }; this.high = Land.region().high || 0;
    this.trees = []; this.greats = []; this.greatAt = new Map(); this.shade = 0; this.shadeNow = 0;
    const items = yield* this.scatter(shapes); yield;
    this.kinds = [];
    for (const sp in shapes) for (const [vi, sh] of shapes[sp].entries()) {
      const list = items.filter((t) => t.sp === sp && t.v === vi);
      if (!list.length) continue; yield;
      const n = list.length, hiCap = Math.min(n, sp === 'bush' ? 500 : 420);
      const k = { sp, list, mats: new Float32Array(n * 16), cols: new Float32Array(n * 3), xs: new Float32Array(n), zs: new Float32Array(n), hid: new Uint8Array(n) };
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      list.forEach((t, i) => {
        e.set(t.tx, t.rot, t.tz); q.setFromEuler(e);
        m4.compose(V3(t.x, t.y, t.z), q, V3(t.s, t.s * t.sy, t.s)); m4.toArray(k.mats, i * 16);
        k.cols.set(t.col, i * 3); k.xs[i] = t.x; k.zs[i] = t.z; k.hid[i] = t.hid ? 1 : 0;
      });
      const inst = (geo, mat, cap, color, shadow) => {
        const m = new THREE.InstancedMesh(geo, mat, cap);
        m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.count = 0; m.matrixAutoUpdate = false;
        if (color) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
        this.group.add(m); return m;
      };
      k.leaf = inst(sh.leaf, leafMats[sh.tex], hiCap, true, true); if (sh.great) k.leaf.customDepthMaterial = this.made.greatDepth;
      k.trunk = sh.trunk ? inst(sh.trunk, sh.great ? greatTrunk : trunkMat, hiCap, false, true) : null;
      k.lo = inst(sh.lo, sh.great ? greatLo : loMat, n, true, false);
      this.kinds.push(k);
    }
    yield; this.rocks = yield* this.scatterRocks();
    this.lastX = 1e9; this.lastZ = 1e9;
    kept[id] = { meshes: [...this.group.children], rule: this.rule, high: this.high, trees: this.trees, greats: this.greats, greatAt: this.greatAt, kinds: this.kinds, rocks: this.rocks, rockList: this.rockList };
  }
  *scatter(shapes) {
    const out = [], cell = 8, half = 1000, rule = this.rule, high = this.high, underRoof = rule.roofed;
    const place = (x, z, sp, h, hid) => {
      if (rule.cold && sp !== 'bush') sp = 'pine';
      const r = rng(`tree:${Math.round(x)}:${Math.round(z)}`);
      const v = Math.floor(r() * shapes[sp].length);
      let pal = rule.cold ? (sp === 'bush' ? LEAVES.coldBush : LEAVES.coldPine) : LEAVES[sp];
      if (sp === 'oak' && r() < rule.autumn(x, z)) pal = LEAVES.autumn;
      const c = r.pick(pal), j = 0.85 + r() * 0.3;
      const big = sp === 'great', s = big ? GREAT.s[0] + r() * GREAT.s[1] : sp === 'bush' ? 0.8 + r() * 0.9 : 0.8 + r() * 0.55, tilt = big ? GREAT.tilt : 0.08;
      const t = { x, y: h, z, sp, v, s, sy: big ? GREAT.sy[0] + r() * GREAT.sy[1] : 0.9 + r() * 0.25, rot: r() * TAU, tx: (r() - 0.5) * tilt, tz: (r() - 0.5) * tilt, col: [c[0] * j, c[1] * j, c[2] * j] };
      if (hid) t.hid = true;
      out.push(t);
      if (big) {
        /* solid as high as its trunk goes, and its flared foot as wide as it is drawn, to the knee (world/regions.js, `root`) */
        const sh = shapes.great[v], top = h + sh.tall * s * t.sy, g = { x, z, r: sh.flare * s, t, sh, top };   /* `t`, `sh`: where its trunk is at a height (world/nests.js, `trunkAt`; Session 3449) */
        this.trees.push({ x, z, r: sh.rad * s, y: h, top }, { x, z, r: sh.flare * s, y: h, top: h + GREAT.flareTop });
        this.greats.push(g); const key = cellKey(Math.floor(x / GC), Math.floor(z / GC)), at = this.greatAt.get(key); if (at) at.push(g); else this.greatAt.set(key, [g]);
      } else if (shapes[sp][v].rad) this.trees.push({ x, z, r: shapes[sp][v].rad * s + 0.12, y: h });
    };
    /* the great trees first (Session 3426), on a grid of their own: where the region's rule says, on ground that is
       wooded, dry, unpainted and near enough level for their roots */
    if (rule.great) for (let iz = Math.ceil(-half / GC); iz * GC < half; iz++) for (let ix = (iz % 6 || (yield), Math.ceil(-half / GC)); ix * GC < half; ix++) {
      const x = (ix + 0.2 + 0.6 * hash2(ix, iz, 31)) * GC, z = (iz + 0.2 + 0.6 * hash2(ix, iz, 32)) * GC, g = rule.great(x, z);
      if (g <= 0 || hash2(ix, iz, 33) >= g) continue;
      const h = Land.heightAt(x, z);
      if (h < 1.0 || Land.forestAt(x, z) < 0.5 || Land.slopeAt(x, z) > GREAT.steep || underRoof(x, z)) continue;
      if (Land.maskAt(x, z, 0) > 0.03 || Land.maskAt(x, z, 1) > 0.03 || Land.maskAt(x, z, 2) > 0.03) continue;
      place(x, z, 'great', h);
    }
    const greats = this.greats.length > 0;
    for (let gz = -half, n = 0; gz < half; gz += cell) for (let gx = (++n % 10 || (yield), -half); gx < half; gx += cell) {
      const ix = gx / cell, iz = gz / cell;
      const x = gx + hash2(ix, iz, 1) * cell, z = gz + hash2(ix, iz, 2) * cell, roll = hash2(ix, iz, 3);
      const h = Land.heightAt(x, z);
      if (h < 1.0 || h - high > 240) continue;
      /* a cell whose roll gives it nothing at any slope is left here, before its masks and its slope are asked: what
         grows is the same, and the scatter is a third quicker, which pays for the great trees' pass (Session 3426) */
      const f = Land.forestAt(x, z);
      if (roll >= f * 0.56 && roll <= 0.955 - f * 0.1) continue;
      if (Land.maskAt(x, z, 0) > 0.03 || Land.maskAt(x, z, 1) > 0.03 || Land.maskAt(x, z, 2) > 0.03) continue;
      const sl = Land.slopeAt(x, z);
      if (sl > rule.steep) continue;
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
      /* nothing small grows in a great tree's foot, and where they stand thick some of the small trees give way: the
         present wood is their understory, and the triangles they cost are found here (Session 3426) */
      const gd = sp && sp !== 'bush' && greats ? rule.great(x, z) : 0;
      if (sp && greats && (hash2(ix, iz, 7) < rule.thin * gd || this.greatNear(x, z, 1.3))) sp = null;
      if (sp) place(x, z, sp, h, gd > rule.hide);
    }
    return out;
  }
  /* is (x, z) within a great tree's foot, and `pad` metres more? */
  greatNear(x, z, pad) {
    const cx = Math.floor(x / GC), cz = Math.floor(z / GC);
    for (let j = cz - 1; j <= cz + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) { const L = this.greatAt.get(cellKey(i, j)); if (L) for (const g of L) if (Math.hypot(g.x - x, g.z - z) < g.r + pad) return true; }
    return false;
  }
  /* how much of a roof of great crowns is over (x, z), 0..1 */
  shadeAt(x, z) {
    if (!this.greats.length) return 0;
    const cx = Math.floor(x / GC), cz = Math.floor(z / GC), n = Math.ceil(SHADE.reach / GC); let sum = 0;
    for (let j = cz - n; j <= cz + n; j++) for (let i = cx - n; i <= cx + n; i++) { const L = this.greatAt.get(cellKey(i, j)); if (L) for (const g of L) sum += Math.max(0, 1 - Math.hypot(g.x - x, g.z - z) / SHADE.reach); }
    return sat(sum / SHADE.full);
  }
  *scatterRocks() {
    const geos = this.made.rockGeos, lists = [[], [], []], mat = this.made.rockMat, rule = this.rule, high = this.high;
    this.rockList = [];
    for (let gz = -1000, n = 0; gz < 1000; gz += 11) for (let gx = (++n % 24 || (yield), -1000); gx < 1000; gx += 11) {
      const ix = gx / 11, iz = gz / 11, x = gx + hash2(ix, iz, 21) * 11, z = gz + hash2(ix, iz, 22) * 11;
      const h = Land.heightAt(x, z); if (h < -1.5 || h - high > 300) continue;
      if (Land.maskAt(x, z, 0) > 0.02 || Land.maskAt(x, z, 1) > 0.02 || Land.maskAt(x, z, 2) > 0.05) continue;
      const sl = Land.slopeAt(x, z), rd = Land.riverDist(x, z);
      let p = 0.012 + sat((sl - 0.3) * 2) * 0.35 + (rd < 16 ? 0.14 : 0) + sat((h - high - 100) / 200) * 0.12;
      p += rule.scree(x, z);
      if (sl > 0.95 || rule.swept(x, z)) p = 0;   /* and none on a face: a rock is set by the ground at its middle, so on one the rest of it hangs in the air (3530 for Ironhaven's; every region since Session 3765) */
      if (hash2(ix, iz, 23) > p) continue;
      if (this.greats.length && this.greatNear(x, z, 0.6)) continue;   // no strewn rock in a great tree's foot
      const big = hash2(ix, iz, 24), s = big > 0.93 ? 1.6 + hash2(ix, iz, 25) * 2.6 : 0.3 + hash2(ix, iz, 25) * 0.8;
      const rock = { x, z, y: h - s * 0.25, s, rot: hash2(ix, iz, 26) * TAU };
      lists[Math.floor(hash2(ix, iz, 27) * 3)].push(rock);
      if (s > 1.1) this.rockList.push({ x, z, r: s * 0.8, y: h, top: h + s * 0.45 });
    }
    yield; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    return lists.map((list, i) => {
      const m = new THREE.InstancedMesh(geos[i], mat, list.length);
      list.forEach((k, j) => { q.setFromAxisAngle(UP, k.rot); m4.compose(V3(k.x, k.y, k.z), q, V3(k.s, k.s, k.s)); m.setMatrixAt(j, m4); });
      m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.matrixAutoUpdate = false;
      this.group.add(m); return m;
    });
  }
  update(cam) {
    const x = cam.position.x, z = cam.position.z;
    /* the light under the great trees: the frame's tint follows the roof over the eye, by the clock and not the frame */
    { const now = U.uTime.value, dt = Math.min(0.25, Math.max(0, now - this.shadeT)); this.shadeT = now;
      this.shadeNow += (this.shade - this.shadeNow) * (1 - Math.exp(-dt * SHADE.rate));
      const tint = G.post && G.post.final && G.post.final.uniforms.uTint, k = this.shadeNow * (1 - SHADE.night * U.uNight.value);
      /* opened up most under a low sun, whose light crosses many crowns; hardly at all at noon, when it comes down in flecks */
      const sy = U.uSunDir.value.y, hi = Math.min(1, Math.max(0, (sy - SHADE.high[0]) / (SHADE.high[1] - SHADE.high[0]))), gain = 1 + SHADE.open * k * (1 - (1 - SHADE.high[2]) * hi * hi * (3 - 2 * hi));
      if (tint) tint.value.setRGB((1 - SHADE.cast[0] * k) * gain, (1 - SHADE.cast[1] * k) * gain, (1 - SHADE.cast[2] * k) * gain); }
    if (Math.abs(x - this.lastX) + Math.abs(z - this.lastZ) < 9) return;
    this.lastX = x; this.lastZ = z; this.shade = this.shadeAt(x, z);
    const R2 = this.hiR * this.hiR, bushFar = this.rule.bushFar * this.rule.bushFar, H2 = this.rule.hideFar * this.rule.hideFar;
    for (const k of this.kinds) {
      const F2 = k.sp === 'bush' && bushFar ? bushFar : 1e12;
      let nh = 0, nl = 0;
      const hiCap = k.leaf.instanceMatrix.count, lm = k.leaf.instanceMatrix.array, lc = k.leaf.instanceColor.array, tm = k.trunk && k.trunk.instanceMatrix.array;
      const om = k.lo.instanceMatrix.array, oc = k.lo.instanceColor.array;
      for (let i = 0, n = k.list.length; i < n; i++) {
        const dx = k.xs[i] - x, dz = k.zs[i] - z, o = i * 16;
        if (dx * dx + dz * dz < R2 && nh < hiCap) {
          for (let j = 0; j < 16; j++) lm[nh * 16 + j] = k.mats[o + j];
          if (tm) for (let j = 0; j < 16; j++) tm[nh * 16 + j] = k.mats[o + j];
          lc[nh * 3] = k.cols[i * 3]; lc[nh * 3 + 1] = k.cols[i * 3 + 1]; lc[nh * 3 + 2] = k.cols[i * 3 + 2]; nh++;
        } else if (dx * dx + dz * dz < (k.hid[i] ? H2 : F2)) {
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
