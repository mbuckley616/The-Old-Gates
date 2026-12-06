// The Eldertree Vale (the concept artist, 6 Dec 2026; backlog L5, "The Gatelands' country"; OG-099's first panel, "a vast, ancient
// forest where trees older than any kingdom still stand… druidic circles, hidden shrines, and remnants of a pre-Gate civilization":
// an old forest with a mossy ruined arch and a standing stone). A vale of the home island 560 m square, an oak wood over a fern floor,
// a path running south through a ruined arch to a standing stone in a glade. A metre a unit, the arch's middle at the origin, its
// span along x, the path along z, the stone 26 m south (+z) of it, the afternoon sun beyond the stone.
//
// What the question decides is how old the wood is and how loud its "living magic" (ET_MODES); the land, the path, the arch, the stone
// and the common wood are the same in every mode, keyed by place:
//   'old'   (A) an old wood: the slices' oaks at their best (16 to 24 m), the arch's stone capped with moss, the stone lichened; the
//               floor ferns and litter. Old in its name and its ruin only;
//   'elder' (B) the oldest wood real oaks can make: ten veterans among the common oaks, squat boles 2.2 to 2.8 m across (7 to 9 m
//               round, as the oldest oaks of the islands we know), 19 to 25 m tall, low limbs, crowns 28 to 47 m across; moss on every face
//               that looks up, beards of it hanging from the limbs and the arch's soffit, a moss and fern floor, and one veteran
//               riding the arch's west wall, its roots down both faces to the ground. Shafts of sun in the glade, nothing lit;
//   'drawn' (C) OG-099 as drawn: the same veterans beyond nature, boles 4.0 to 5.0 m across and 33 to 45 m tall, a gold haze, the
//               shafts thick, and motes of light drifting in them: the "living magic".
// eldertree({ mode }) -> { group, ground(x, z), tris, draws, elders, counts, shafts, motes, stand, view }.
// Everything that varies comes from a stream keyed by the place ('eldertree:<part>'), never Math.random.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm, treeKit, worldUV, mat, leafTex, sstep } from './common.js';
import { stream } from './gatekit.js';

export const ET_MODES = { old: 'A, an old wood: the kit’s oaks, the arch and the stone', elder: 'B, the elders: veteran oaks at the oldest real size, moss on all, one riding the arch', drawn: 'C, as drawn: the elders beyond nature, gold haze, shafts and motes' };
export const SUNDIR = new THREE.Vector3(.3, .55, .78).normalize();
export const STONE = [3, 26];
const PATH = [[-6, -150], [-3, -100], [4, -60], [-2, -24], [0, -6], [0, 6], [1.5, 18], [1, 22]];
function along(P, step) { const out = []; for (let i = 0; i < P.length - 1; i++) { const [x0, z0] = P[i], [x1, z1] = P[i + 1], n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / step));
  for (let k = 0; k < n; k++) { const t = k / n, pm = P[Math.max(0, i - 1)], pn = P[Math.min(P.length - 1, i + 2)];
    const cr = (a, b, c, d) => .5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
    out.push([cr(pm[0], x0, x1, pn[0]), cr(pm[1], z0, z1, pn[1])]); } }
  out.push(P[P.length - 1]); return out; }
const PPTS = along(PATH, 1);
const distPath = (x, z) => { let d = 1e9; for (let i = 0; i < PPTS.length; i += 2) d = Math.min(d, Math.hypot(PPTS[i][0] - x, PPTS[i][1] - z)); return d; };
// the view down the path through the arch to the stone is kept clear of the common wood
const inSight = (x, z) => z > -40 && z < STONE[1] + 4 && Math.abs(x - z * .05) < 4 + Math.max(0, z + 40) * .05;
const GLADE = 15;

// ── the land: a vale, its sides rising east and west, the arch and the glade on level pads ──
const raw = (x, z) => fbm(x / 120 + 3, z / 120 - 1, 4) * 7 + 14 * (1 - Math.exp(-(x * x) / (2 * 90 * 90))) + fbm(x / 18, z / 18, 3) * .9;
const ARCHY = raw(0, 0) - .1, GLADEY = raw(...STONE);
export function ground(x, z) { let y = raw(x, z);
  const da = Math.max(Math.abs(x) / 14, Math.abs(z) / 5); if (da < 1.6) { const w = sstep(1, 1.6, da); y = ARCHY + (y - ARCHY) * w; }
  const dg = Math.hypot(x - STONE[0], z - STONE[1]); if (dg < GLADE + 6) { const w = sstep(GLADE - 4, GLADE + 6, dg); y = GLADEY + (y - GLADEY) * w; }
  const dp = distPath(x, z); if (dp < 2) y -= .06 * (1 - dp / 2); return y; }

function colour(g, c) { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; }
// moss by facing: green where a face looks up or stands near the ground, the base colour elsewhere, broken by a noise
function mossy(g, base, moss, k = 1, ox = 0, oz = 0) { g = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(g.attributes)) if (a !== 'position') g.deleteAttribute(a); g.computeVertexNormals(); const P = g.attributes.position, N = g.attributes.normal, c = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) + ox, y = P.getY(i), z = P.getZ(i) + oz, n = fbm(x / 1.7 + y / 2.3, z / 1.7 - y / 3.1, 2), up = sstep(.05, .55, N.getY(i) + n * .5);
    const m = Math.min(1, k * (up + sstep(1.6, .2, y) * .6) * (n > -.25 ? 1 : .3)), t = .85 + .3 * fbm(x * 2.1, z * 2.1 + y, 2);
    for (let j = 0; j < 3; j++) c[i * 3 + j] = (base[j] * (1 - m) + moss[j] * m) * t; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }

// ── undergrowth: ferns, moss pillows, fallen logs; one geometry each, instanced ──
function plantGeo(kind) { const parts = [], R = stream('eldertree:plant:' + kind);
  if (kind === 'fern') for (let s = 0; s < 11; s++) { // a shuttlecock of fronds 0.5 to 0.9 m, rising and arching out, pinnae narrowing to the tip
    const L = .5 + R() * .4, g = new THREE.PlaneGeometry(.28, L, 2, 4); g.translate(0, L / 2, 0); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = p.getY(i) / L, xx = p.getX(i) / .14, w = t < .15 ? .1 : Math.sin(Math.PI * (t - .1) / .9) * .9 + .1, pin = Math.abs(Math.sin(xx * 2.6 + t * 22)) * .35 + .65;
      const a = .35 + t * 1.25, r = L * .8; p.setX(i, xx * .14 * w * pin); p.setZ(i, r * (1 - Math.cos(a)) * .75); p.setY(i, r * Math.sin(a) * .9 - Math.abs(xx) * .03); }
    g.rotateY(s / 11 * 6.28 + R() * .35); parts.push(colour(g, [.24 + R() * .08, .44 + R() * .1, .12])); }
  if (kind === 'moss') for (let s = 0; s < 5; s++) { const r = .3 + R() * .35, g = new THREE.IcosahedronGeometry(r, 1); g.scale(1.3, .35, 1.1); g.translate((R() - .5) * 1.2, .02, (R() - .5) * 1.2); parts.push(colour(g, [.2 + R() * .06, .38 + R() * .08, .08])); }
  if (kind === 'log') { const g = new THREE.CylinderGeometry(.34, .42, 8, 10, 4); g.rotateZ(Math.PI / 2); g.translate(0, .3, 0); parts.push(mossy(g, [.27, .22, .17], [.22, .4, .09], 1.4));
    for (let s = 0; s < 14; s++) { const f = plantGeo('fernlet'); f.translate((R() - .5) * 7, .62, (R() - .5) * .3); parts.push(f); } }
  if (kind === 'fernlet') { for (let s = 0; s < 4; s++) { const g = new THREE.PlaneGeometry(.06, .25); g.translate(0, .12, 0); g.rotateX(-.5); g.rotateY(s * 1.57); parts.push(colour(g, [.25, .45, .12])); } }
  if (kind === 'beard') for (let s = 0; s < 9; s++) { // a beard of moss hanging from a limb: strands 0.3 to 1.2 m
    const L = .3 + R() * .9, g = new THREE.PlaneGeometry(.035 + R() * .03, L, 1, 3); g.translate((R() - .5) * .5, -L / 2, (R() - .5) * .3); g.rotateY(R() * 3); parts.push(colour(g, [.26 + R() * .06, .32 + R() * .06, .14])); }
  const g = mergeGeometries(parts); g.computeVertexNormals(); return g; }

// ── a veteran oak: a squat fluted bole flaring into roots, five to seven low limbs reaching out and crooking, crowns of leaf cards at
// their ends. S scales the whole tree (B 1, C 1.8). Returns bark (moss by facing), leaves (cards) and where the beards hang ──
function elderGeo(v, S, o = {}) { const R = stream('eldertree:elder:' + v), bark = [], cards = { pos: [], nor: [], uv: [], col: [], idx: [] }, beards = [], tips = [];
  const r0 = (1.2 + R() * .25) * S, h0 = (4 + R() * 1.5) * S, ph = [R() * 6, R() * 6, R() * 6];
  // the bole: a lathe of rings, fluted by three sines, flaring below 1.5 m
  { const nA = 28, nY = 10, g = new THREE.CylinderGeometry(1, 1, 1, nA, nY, true), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), t = P.getY(i) + .5, y = (o.base || 0) + t * (h0 + .6 * S) - .5;
      const flare = 1 + (o.roots ? .35 : .75) * Math.exp(-(y - (o.base || 0) + .5) / (1.1 * S)), flute = 1 + .13 * Math.sin(3 * a + ph[0]) + .08 * Math.sin(7 * a + ph[1]) + .05 * Math.sin(11 * a + ph[2] + t * 3);
      const r = r0 * (1 - t * .28) * flare * flute; P.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r); }
    bark.push(g); }
  // roots: buttresses out from the flare, down into the ground (or, on the arch, down its faces: o.roots gives their paths)
  const tube = (pts, r, seg = 18) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, seg, r, 7, false); const P = g.attributes.position;
    const n = P.count, ring = 8; for (let i = 0; i < n; i++) { const s = Math.floor(i / ring) / seg, k = 1 - s * .65; const cp = c.getPointAt(Math.min(1, s)); P.setXYZ(i, cp.x + (P.getX(i) - cp.x) * k, cp.y + (P.getY(i) - cp.y) * k, cp.z + (P.getZ(i) - cp.z) * k); } bark.push(g); };
  if (o.roots) o.roots.forEach(p => tube(p, .32 * S, 24));
  else for (let i = 0, n = 7 + Math.floor(R() * 3); i < n; i++) { const a = i / n * 6.28 + R() * .5, L = (2.6 + R() * 2.4) * S, c = Math.cos(a), s = Math.sin(a), b = o.base || 0;
    tube([[c * r0 * .9, b + 1 * S, s * r0 * .9], [c * (r0 + L * .35), b + .35 * S, s * (r0 + L * .35)], [c * (r0 + L * .7), b + .02, s * (r0 + L * .7)], [c * (r0 + L), b - .4, s * (r0 + L)]], (.42 + R() * .14) * S); }
  // limbs: each a run of crooked segments, splitting twice; the tips carry the crown
  const seg = (from, dir, len, ra, rb) => { const g = new THREE.CylinderGeometry(rb, ra, len, 9, 1, true); g.translate(0, len / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)); g.translate(from.x, from.y, from.z); bark.push(g);
    const k = new THREE.SphereGeometry(rb * 1.05, 9, 5); k.translate(from.x + dir.x * len, from.y + dir.y * len, from.z + dir.z * len); bark.push(k); };
  const limb = (from, dir, len, r, depth) => { let at = from.clone(), d = dir.clone(), rr = r;
    for (let s = 0; s < 4; s++) { const L = len / 4, r1 = rr * .83; seg(at, d, L, rr, r1); const end = at.clone().addScaledVector(d, L);
      if (depth === 0 && s > 0 && R() < .8) beards.push([end.x, end.y - r1, end.z]);
      at = end; rr = r1; d = d.clone().add(new THREE.Vector3((R() - .5) * .8, (R() - .35) * .5, (R() - .5) * .8)).normalize(); if (d.y < -.1) d.y = -.1, d.normalize(); }
    if (depth < 2) { const n = 2 + (R() < .4 ? 1 : 0); for (let i = 0; i < n; i++) { const a = R() * 6.28, nd = d.clone().multiplyScalar(.9).add(new THREE.Vector3(Math.cos(a) * .55, .25 + R() * .45, Math.sin(a) * .55)).normalize(); limb(at, nd, len * (.55 + R() * .15), rr * .72, depth + 1); } }
    else tips.push(at.clone()); };
  const top = new THREE.Vector3(0, (o.base || 0) + h0, 0);
  for (let i = 0, n = 5 + Math.floor(R() * 3); i < n; i++) { const a = i / n * 6.28 + R() * .6, el = .18 + R() * .5, d = new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
    limb(top.clone().add(new THREE.Vector3(Math.cos(a) * r0 * .35, -R() * 1.2 * S, Math.sin(a) * r0 * .35)), d, (7.5 + R() * 3.5) * S, r0 * (.42 + R() * .1), 0); }
  limb(top.clone(), new THREE.Vector3((R() - .5) * .3, 1, (R() - .5) * .3).normalize(), 7 * S, r0 * .45, 1);
  // the crown: a clump of cards at every tip, shaded darker toward the inside and the bottom
  const ctr = top.clone().add(new THREE.Vector3(0, 6 * S, 0)), q = new THREE.Quaternion(), e = new THREE.Euler(), vv = new THREE.Vector3(), nrm = new THREE.Vector3();
  for (const t of tips) { const cr = (2.6 + R() * 1.2) * Math.pow(S, .8), cc = t.clone().add(new THREE.Vector3(0, cr * .45, 0)), n = Math.round(30 * Math.pow(S, .9));
    for (let i = 0; i < n; i++) { const d = new THREE.Vector3(R() - .5, (R() - .5) * .8, R() - .5).normalize(), p = cc.clone().addScaledVector(d, cr * (.5 + .5 * Math.sqrt(R())));
      e.set(R() * 6.3, R() * 6.3, R() * 6.3); q.setFromEuler(e); const s = (2.1 + R() * 1.1) * Math.pow(S, .45), base = cards.pos.length / 3;
      for (const [a, b, uu, w] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) { vv.set(a * s * .5, b * s * .5, 0).applyQuaternion(q).add(p); cards.pos.push(vv.x, vv.y, vv.z);
        nrm.subVectors(vv, ctr).normalize().multiplyScalar(.6).add(new THREE.Vector3().subVectors(vv, cc).normalize().multiplyScalar(.4)).normalize(); cards.nor.push(nrm.x, nrm.y, nrm.z); cards.uv.push(uu, w);
        const ao = .4 + .6 * sstep(-cr, cr * .9, vv.y - cc.y + (vv.x * SUNDIR.x + vv.z * SUNDIR.z) * .25); cards.col.push(ao, ao, ao); }
      cards.idx.push(base, base + 1, base + 2, base, base + 2, base + 3); } }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(cards.pos, 3)); lg.setAttribute('normal', new THREE.Float32BufferAttribute(cards.nor, 3)); lg.setAttribute('uv', new THREE.Float32BufferAttribute(cards.uv, 2)); lg.setAttribute('color', new THREE.Float32BufferAttribute(cards.col, 3)); lg.setIndex(cards.idx);
  const bg = mergeGeometries(bark.map(g => { g = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(g.attributes)) if (a !== 'position') g.deleteAttribute(a); return g; }));
  let hi = 0; for (const t of tips) hi = Math.max(hi, t.y); let spread = 0; for (const t of tips) spread = Math.max(spread, Math.hypot(t.x, t.z));
  return { bark: bg, leaves: lg, beards, girth: r0 * 2 * Math.PI, across: r0 * 2, height: hi + 3 * Math.pow(S, .8), spread: spread * 2 + 5 };
}

export function eldertree(o = {}) {
  const mode = ET_MODES[o.mode] ? o.mode : 'elder', group = new THREE.Group(); let tris = 0, draws = 0;
  const add = (m, cast = true) => { m.castShadow = cast; m.receiveShadow = true; group.add(m); const g = m.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; tris += n * (m.count || 1); draws++; return m; };
  const elders = mode !== 'old', drawn = mode === 'drawn', S = drawn ? 1.8 : 1, MOSS = mode === 'old' ? .45 : 1;
  // ── the land, 560 m square: leaf litter, moss in drifts (B, C: most of the floor), the path worn to earth ──
  { const N = 280, g = new THREE.PlaneGeometry(560, 560, N, N); g.rotateX(-Math.PI / 2); g.translate(0, 0, -20); const P = g.attributes.position, c = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, ground(x, z)); const m = fbm(x / 9, z / 9, 3) + .5, t = distPath(x, z);
      let col = [.22 + .06 * m, .18 + .07 * m, .1]; if (fbm(x / 26 + 7, z / 26, 3) > (elders ? -.35 : .12)) col = [.15 + .04 * m, .27 + .07 * m, .07]; /* moss */
      if (t < 1.1) col = [.3, .24, .16]; else if (t < 2) col = col.map((v, k) => v * .55 + [.3, .24, .16][k] * .45);
      if (Math.hypot(x - STONE[0], z - STONE[1]) < GLADE - 3) col = col.map((v, k) => v * .5 + [.24, .36, .11][k] * .5); /* the glade's turf */
      c.set(col, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })), false); }
  // ── the arch: a gateway 23 m wide and 1.4 m thick across the path, its round arch 7 m across springing at 3.2 m, the wall beside
  // it fallen to 3.6 m on the west and to a stump on the east; the standing stone in the glade beyond ──
  const stoneM = mat('rock', { ns: 1.4, color: 0xffffff, rough: .95 }); stoneM.vertexColors = true; const B = [];
  const rr = stream('eldertree:ruin'), ph = Array.from({ length: 6 }, () => rr() * 9), rag = u => .2 * Math.sin(u * 2.1 + ph[0]) + .12 * Math.sin(u * 5.3 + ph[1]) + .07 * Math.sin(u * 11.9 + ph[2]);
  const Vv = (x, y) => new THREE.Vector2(x, y), STN = [1.35, 1.3, 1.18], MSS = [.5, .74, .2];
  const put = (g, base = STN) => { g = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(g.attributes)) if (a !== 'position') g.deleteAttribute(a); g = mossy(g, base, MSS, MOSS); worldUV(g, .55); B.push(g); return g; };
  const AL = 23, AT = 1.4, SPAN = 7, SPRING = 3.2, CROWN = SPRING + SPAN / 2, WEST = 3.6;
  const atop = u => { const x = u - AL / 2; if (x < -6.2) return WEST + rag(u); if (x > 6.2) return Math.max(.5, 2.1 - (x - 6.2) * .5 + rag(u) * .6); const w = sstep(6.2, 4.6, Math.abs(x)); return (x < 0 ? WEST : 2.1) * (1 - w) + (CROWN + 1.1 + rag(u) * .5) * w; };
  { const pts = [Vv(0, -.6), Vv(AL, -.6)], n = Math.ceil(AL / .25); for (let s = n; s >= 0; s--) { const u = AL * s / n; pts.push(Vv(u, atop(u))); }
    const sh = new THREE.Shape(pts), h = [Vv(AL / 2 - SPAN / 2, -.6), Vv(AL / 2 + SPAN / 2, -.6)]; for (let s = 0; s <= 24; s++) { const a = s / 24 * Math.PI; h.push(Vv(AL / 2 + Math.cos(a) * SPAN / 2, SPRING + Math.sin(a) * SPAN / 2)); }
    sh.holes.push(new THREE.Path(h)); const g = new THREE.ExtrudeGeometry(sh, { depth: AT, bevelEnabled: true, bevelThickness: .12, bevelSize: .12, bevelSegments: 1, curveSegments: 24 }); g.translate(-AL / 2, ARCHY, -AT / 2); put(g);
    // the voussoirs' ring proud of the face, and fallen blocks at the east stump's foot
    const ring = new THREE.TorusGeometry(SPAN / 2 + .35, .38, 5, 26, Math.PI); ring.scale(1, 1, (AT + .25) / .76); ring.translate(0, ARCHY + SPRING, 0); put(ring);
    for (let i = 0; i < 30; i++) { const g2 = new THREE.BoxGeometry(.5 + rr() * .4, .35 + rr() * .2, .4 + rr() * .3); g2.rotateY(rr() * 3); g2.rotateX((rr() - .5) * .6); const x = 7 + rr() * 5, z = (rr() - .5) * 6; g2.translate(x, ground(x, z) + .1, z); put(g2); } }
  // the standing stone: a slab 3.5 m tall, 1.3 m wide, 0.6 m thick, tapering, leaning 4 degrees, its edges worn and a line of notches up one edge
  { const g = new THREE.BoxGeometry(1.3, 3.9, .62, 5, 14, 3), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i) + 1.95, z = P.getZ(i), t = y / 3.9, k = 1 - t * .32 - Math.max(0, t - .85) * 1.6 * Math.abs(x) / .65;
      P.setXYZ(i, x * k + fbm(y * .8, z * 3, 2) * .08, y - .35 + fbm(x * 2, z * 2, 2) * .1 - (t > .95 ? Math.abs(x) * .4 : 0), z * (k * .9 + .1) + fbm(x * 2, y, 2) * .05); }
    const notch = []; for (let i = 0; i < 11; i++) { const n = new THREE.BoxGeometry(.12, .04, .5); n.translate(-.6 + i * .002, .5 + i * .2 + (i > 5 ? .2 : 0), 0); notch.push(colour(n, [.2, .2, .18])); }
    const strip = x => { for (const a of Object.keys(x.attributes)) if (a !== 'position') x.deleteAttribute(a); return x; }; const s = mergeGeometries([strip(g.toNonIndexed()), ...notch.map(strip)]); s.rotateY(.4); s.rotateZ(-.07); s.translate(STONE[0], GLADEY, STONE[1]); put(s, [1.4, 1.38, 1.3]); }
  add(new THREE.Mesh(mergeGeometries(B), stoneM));
  const plantMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide });
  // ── the elders (B, C): ten veteran oaks among the common wood; one rides the arch's west wall, its roots down both faces ──
  const SPOTS = [[-9, 0, 'arch'], [13, -9], [-15, -32], [17, -44], [-17, 14], [18, 12], [-13, 42], [15, 44], [-26, -74], [27, -86]];
  const leafMat = new THREE.MeshStandardMaterial({ map: leafTex(), alphaTest: .42, side: THREE.DoubleSide, vertexColors: true, roughness: .78, color: drawn ? new THREE.Color(1.05, 1.02, .78) : new THREE.Color(.92, 1, .86) });
  leafMat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);'); };
  const leafDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTex(), alphaTest: .42 });
  const barkM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }); const eld = [], beardPts = [];
  if (elders) SPOTS.forEach(([x, z, k], i) => { const ry = stream('eldertree:spot:' + i)() * 6.28; let o2 = {}, y = ground(x, z);
    if (k === 'arch') { /* on the wall: the bole stands on its head at 3.6 m, its roots run over the top and down both faces to the ground */
      y = ARCHY; const b = WEST, H = AT / 2 + .12, rs = []; for (let j = 0; j < 9; j++) { const side = j % 2 ? 1 : -1, ox = (j - 4) * .55 * S, g0 = (ground(x + ox, side * (H + 2.4)) - ARCHY);
        rs.push([[ox * .4, b + .9 * S, side * .5 * S], [ox * .8, b + .15, side * (H - .1)], [ox, b - .2, side * (H + .14)], [ox * 1.1, b * .5, side * (H + .2)], [ox * 1.15, .3 + g0 * .5, side * (H + .45)], [ox * 1.3, g0 - .2, side * (H + 1.4 + (j % 3) * .6 * S)]]); }
      o2 = { base: b, roots: rs }; }
    const e = elderGeo(i, S * (k === 'arch' ? .82 : 1), o2), cos = Math.cos(ry), sin = Math.sin(ry), turn = k === 'arch' ? 0 : ry;
    const bk = mossy(e.bark, [.3, .27, .22], [.21, .38, .08], 1.1, x, z); const m = add(new THREE.Mesh(bk, barkM)); m.position.set(x, y, z); m.rotation.y = turn;
    const lv = add(new THREE.Mesh(e.leaves, leafMat)); lv.position.copy(m.position); lv.rotation.y = turn; lv.customDepthMaterial = leafDepth;
    const ct = Math.cos(turn), st = Math.sin(turn); e.beards.forEach(([bx, by, bz]) => beardPts.push([x + bx * ct + bz * st, y + by, z - bx * st + bz * ct]));
    eld.push({ x, z, across: +e.across.toFixed(2), girth: +e.girth.toFixed(1), height: +e.height.toFixed(1), spread: +e.spread.toFixed(1), arch: !!k, R: e.spread / 2 }); });
  // ── the common wood: the slices' oaks, one a 7.5 m cell, kept off the path, the view, the glade and from under the elders' crowns ──
  const rt = stream('eldertree:trees'), live = [], seen = new Set();
  for (let i = 0; i < 60000 && live.length < 3600; i++) { const x = (rt() - .5) * 500, z = 200 - rt() * 470, y = ground(x, z), sc = (mode === 'old' ? 1.15 : 1) + rt() * .5, ry = rt() * 6.3, tk = rt();
    if (distPath(x, z) < 4.5 || inSight(x, z) || Math.hypot(x - STONE[0], z - STONE[1]) < GLADE + 3 || (Math.abs(x) < 13 && Math.abs(z) < 5) || eld.some(e => Math.hypot(x - e.x, z - e.z) < e.R * .8)) continue;
    const cell = Math.floor(x / 7.5) + ',' + Math.floor(z / 7.5); if (seen.has(cell)) continue; seen.add(cell);
    live.push([x, y, z, sc, ry, new THREE.Color(.42 + .1 * tk, .54, .28 + .06 * tk), tk < .72 ? 0 : 1]); }
  const kit = treeKit(SUNDIR); kit.plant(group, live); draws += 4;
  // ── the floor: ferns in drifts, moss pillows (B, C), fallen logs; beards of moss from the elders' limbs and the arch's soffit ──
  const ru = stream('eldertree:under'), scatter = (kind, n, ok, sc, flat) => { const geo = plantGeo(kind), L = [];
    for (let i = 0; i < n * 20 && L.length < n; i++) { const p = PPTS[Math.floor(ru() * PPTS.length)], x = p[0] + (ru() - .5) * 110, z = p[1] + (ru() - .5) * 90;
      if (!ok(x, z) || distPath(x, z) < 1.4 || (Math.abs(x) < 11.6 && Math.abs(z) < 1.4)) continue; L.push([x, ground(x, z), z, sc[0] + ru() * (sc[1] - sc[0]), ru() * 6.3]); }
    const im = new THREE.InstancedMesh(geo, plantMat, L.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    L.forEach(([x, y, z, s, ry], i) => { q.setFromAxisAngle(up, ry); M.compose(new THREE.Vector3(x, y - .04, z), q, new THREE.Vector3(s, s * (flat || 1), s)); im.setMatrixAt(i, M); }); add(im, kind === 'log'); return L.length; };
  const counts = { fern: scatter('fern', elders ? 7500 : 5000, (x, z) => fbm(x / 16, z / 16 + 5, 3) > (elders ? -.2 : -.05) && Math.hypot(x - STONE[0], z - STONE[1]) > 5, [.9, 1.5]),
    moss: elders ? scatter('moss', 2200, (x, z) => fbm(x / 11 + 3, z / 11, 2) > -.1, [.8, 1.6]) : 0, log: scatter('log', 34, (x, z) => !inSight(x, z), [.8, 1.25]) };
  if (elders) { const rb = stream('eldertree:beards'); for (let i = 0; i < 60; i++) { const a = rb() * Math.PI, r = SPAN / 2 + .05; beardPts.push([Math.cos(a) * r * (.9 + rb() * .1), ARCHY + SPRING + Math.sin(a) * r - .02, (rb() - .5) * AT]); }
    const geo = plantGeo('beard'), im = new THREE.InstancedMesh(geo, plantMat, beardPts.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), rb2 = stream('eldertree:beards2');
    beardPts.forEach(([x, y, z], i) => { q.setFromAxisAngle(up, rb2() * 6.3); const s = (.7 + rb2() * .7) * (drawn ? 1.4 : 1); M.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s)); im.setMatrixAt(i, M); }); add(im, false); counts.beards = beardPts.length; }
  // ── shafts of sun (B, C): crossed cards along the sun's line through the gaps over the glade and the arch, added light; C's motes in them ──
  let shafts = 0, motes = 0;
  if (elders) { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x2 = c.getContext('2d'), gr = x2.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x2.fillStyle = gr; x2.fillRect(0, 0, 64, 256);
    x2.globalCompositeOperation = 'destination-in'; const gv = x2.createLinearGradient(0, 0, 0, 256); gv.addColorStop(0, 'rgba(0,0,0,0)'); gv.addColorStop(.25, 'rgba(0,0,0,1)'); gv.addColorStop(.85, 'rgba(0,0,0,.8)'); gv.addColorStop(1, 'rgba(0,0,0,0)'); x2.fillStyle = gv; x2.fillRect(0, 0, 64, 256);
    const tex = new THREE.CanvasTexture(c), rs = stream('eldertree:shafts'), gs = [], mp = [], n = drawn ? 34 : 16, Lz = drawn ? 70 : 46;
    const qq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), SUNDIR);
    for (let i = 0; i < n; i++) { const bx = (rs() - .5) * 34 + STONE[0] * .6, bz = -8 + rs() * 46, by = ground(bx, bz), w = (drawn ? 1.6 : 1.1) + rs() * (drawn ? 2.6 : 1.6);
      for (const turn of [0, Math.PI / 2]) { const g = new THREE.PlaneGeometry(w, Lz); g.translate(0, Lz / 2, 0); g.rotateY(turn + rs() * .3); g.applyQuaternion(qq); g.translate(bx, by, bz); gs.push(g); }
      if (drawn) for (let k = 0; k < 26; k++) { const t = .3 + rs() * 14, j = new THREE.Vector3((rs() - .5) * w, 0, (rs() - .5) * w); mp.push(bx + SUNDIR.x * t + j.x, by + SUNDIR.y * t + .2, bz + SUNDIR.z * t + j.z); } }
    shafts = n; const m = new THREE.Mesh(mergeGeometries(gs), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: drawn ? new THREE.Color(1, .82, .5) : new THREE.Color(1, .92, .74), opacity: drawn ? .15 : .07, side: THREE.DoubleSide, fog: true }));
    m.renderOrder = 3; group.add(m); draws++;
    if (drawn) { const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(mp, 3)); motes = mp.length / 3;
      const pc = document.createElement('canvas'); pc.width = pc.height = 32; const px = pc.getContext('2d'), pr = px.createRadialGradient(16, 16, 0, 16, 16, 16); pr.addColorStop(0, 'rgba(255,255,255,1)'); pr.addColorStop(.35, 'rgba(255,255,255,.5)'); pr.addColorStop(1, 'rgba(255,255,255,0)'); px.fillStyle = pr; px.fillRect(0, 0, 32, 32);
      const pts = new THREE.Points(pg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(pc), size: .09, sizeAttenuation: true, color: new THREE.Color(3, 2.6, 1.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true })); pts.renderOrder = 4; group.add(pts); draws++; } }
  const pp = i => ({ x: PPTS[i][0], z: PPTS[i][1] }), N = PPTS.length, ai = PPTS.findIndex(p => p[1] >= 0);
  const ey = (x, z, h = 1.66) => ground(x, z) + h, w0 = pp(ai - 9), w1 = pp(ai - 6), c0 = pp(ai - 30), sc = eld.find(e => e.x > 0 && e.z < 0) || { x: 13, z: -9 };
  return { group, ground, tris: Math.round(tris), draws, mode, elders: eld, counts, shafts, motes, oaks: live.length,
    arch: { wide: AL, span: SPAN, crown: CROWN, wall: WEST, thick: AT }, stone: { x: STONE[0], z: STONE[1], h: 3.5 },
    stand: { walk1: { ...w0, ry: 0 }, walk2: { x: w1.x + 1.1, z: w1.z - 1.2, ry: .1 }, stone: { x: STONE[0] - 1.6, z: STONE[1] - .9, ry: 2.2 }, elder: { x: sc.x - 3.4, z: sc.z - 3.6, ry: 2.6 } },
    view: {
      wide: [c0.x + .4, ey(c0.x, c0.z) + .25, c0.z, 0, ARCHY + 4.2, 16],
      arch: [-6.5, ARCHY + 1.7, -9.5, -6, ARCHY + 3.4, 0],
      stone: [STONE[0] - 5.5, ey(STONE[0] - 5.5, STONE[1] - 6), STONE[1] - 6, STONE[0], GLADEY + 1.9, STONE[1]],
      scale: [sc.x - 10, ey(sc.x - 10, sc.z - 15) + .3, sc.z - 15, sc.x - 1, ground(sc.x, sc.z) + 5.5, sc.z],
      far: [-150, 120, -170, 0, ARCHY, 0],
    } };
}
