// The Wildbloom Fens (the concept artist, 3 Dec 2026; backlog L5, "The Gatelands' country"; OG-099's fourth panel, "a maze of wetlands,
// islets, and ancient trees. The Fens teem with unique plant life, rare alchemical ingredients, and paths that shift with the seasons").
// A fen of the home island 1.4 km square at the water's level: open channels and pools between islets of sedge and peat, alders and
// willows on the higher islets, flowers in the wet margins, and a ruined tower house on a rise 430 m off in the haze. A metre a unit,
// the way's near end at the origin, looking north (-z) along it. Water at y = 0.
//
// What the question decides is how the fen is walked and how loud its flowers are (FN_MODES); the land, the water, the trees and the
// ruin are the same in every mode, keyed by place:
//   'togher'    (A) as the bogs have it: a togher, oak planks laid across two runners flat on the peat, at the water's skin, awash in
//                   the low places (Corlea, 148 BC). The flowers at a real fen's count: loosestrife along the drains, bog cotton, a few flags;
//   'boardwalk' (B) a boardwalk on posts, 1.5 m wide and 0.5 to 0.8 m over the water, a rail on one side, a resting platform with a bench
//                   at its bend; the flowers in drifts at their true size (purple loosestrife 0.9 to 1.4 m, yellow flag 0.8 m,
//                   meadowsweet 1.0 m, bog cotton 0.35 m) three times A's count;
//   'drawn'     (C) OG-099 as drawn: B's way forking at the platform, one arm sunk 0.12 m under the water for about 6 m (the paths that shift),
//                   the flowers at the art's density and colour (seven times A's, the loosestrife magenta), mist lying on the water.
// fens({ mode }) -> { group, ground(x, z), tris, draws, flowers (count), way ({ len, wide, over, sunk }), stand, view }.
// Everything that varies comes from a stream keyed by the place ('fens:<part>'), never Math.random.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm, treeKit, worldUV, mat, TEX } from './common.js';
import { stream } from './gatekit.js';
import { gatelandsTowerHouse } from './places.js';

export const FN_MODES = { togher: 'A, the togher: planks on the peat, a real fen\'s flowers', boardwalk: 'B, the boardwalk: posts and a rail, flowers in drifts', drawn: 'C, as drawn: the way forks and sinks, the art\'s flowers and mist' };
const FLOWERS = { togher: 1, boardwalk: 3, drawn: 7 };
// the way: a wandering line north from the origin, its points [x, z]; the fork (C) leaves it at the platform
const WAY = [[0, 30], [0, 0], [4, -30], [14, -60], [10, -92], [-4, -120], [-8, -150], [2, -182], [16, -210], [22, -240], [14, -270]];
const FORK = [[-4, -120], [-22, -134], [-44, -142], [-62, -160], [-70, -186]];
const RUIN = [44, -390];
function along(P, step) { const out = []; for (let i = 0; i < P.length - 1; i++) { const [x0, z0] = P[i], [x1, z1] = P[i + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / step));
  for (let k = 0; k < n; k++) { const t = k / n, pm = P[Math.max(0, i - 1)], pn = P[Math.min(P.length - 1, i + 2)];
    // a Catmull-Rom through the points, so the way bends rather than kinks
    const cr = (a, b, c, d) => .5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
    out.push([cr(pm[0], x0, x1, pn[0]), cr(pm[1], z0, z1, pn[1])]); } }
  out.push(P[P.length - 1]);
  // resampled to one point a metre along the curve, so the planks lie evenly however the spline runs
  const even = [out[0]]; let carry = 0; for (let i = 1; i < out.length; i++) { const [x0, z0] = out[i - 1], [x1, z1] = out[i], L = Math.hypot(x1 - x0, z1 - z0); let d = 1 - carry;
    while (d <= L) { even.push([x0 + (x1 - x0) * d / L, z0 + (z1 - z0) * d / L]); d += 1; } carry = L - (d - 1); }
  return even; }
const WAYPTS = along(WAY, 1), FORKPTS = along(FORK, 1);
const distTo = (pts, x, z) => { let d = 1e9; for (let i = 0; i < pts.length; i += 3) d = Math.min(d, Math.hypot(pts[i][0] - x, pts[i][1] - z)); return d; };

// ── the land: the fen's floor under the water, islets of peat breaking it, rising to dry land beyond 380 m and a knoll under the ruin ──
export function ground(x, z) {
  const isl = fbm(x / 38 + 3, z / 38 - 1, 4), fine = fbm(x / 7, z / 7, 3);
  let y = -.08 + (isl + .04) * 2.2 + fine * .3; if (y < 0) y = Math.max(-1.2, y * 2.2);
  const far = Math.hypot(x * .8, z + 120); y += Math.max(0, far - 380) * .03;
  const k = Math.hypot(x - RUIN[0], z - RUIN[1]); y += 12 * Math.exp(-(k * k) / (2 * 40 * 40));
  return y; }
// a channel the way follows in stretches: open water within 3 to 7 m of the way where the noise says so
function wayWater(x, z, y) { const d = distTo(WAYPTS, x, z); if (d > 9) return y; const open = fbm(z / 40, 2.2, 2) > -.08; return open ? Math.min(y, -.4 + Math.max(0, d - 3) * .14) : y; }
// A: the togher runs on a bank of peat and brushwood, so no channel follows it and the bog is a hand's breadth under its planks
let TOGHER = false;
function H(x, z) { const y = ground(x, z); if (!TOGHER) return wayWater(x, z, y); const d = distTo(WAYPTS, x, z); return d > 6 ? y : Math.max(y, .06 - Math.max(0, d - 1.4) * .09); }

// one flower stem: a stalk and a head of small cards; kinds as the fens have them
function plantGeo(kind) { const parts = [], col = c => g => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const stem = (h, c) => { const g = new THREE.CylinderGeometry(.006, .01, h, 3, 1); g.translate(0, h / 2, 0); parts.push(col(c)(g.toNonIndexed())); };
  const R = stream('fens:plant:' + kind);
  if (kind === 'loose') { // purple loosestrife: three to five spikes 0.9 to 1.4 m, the top 40 cm a spike of magenta whorls
    for (let s = 0; s < 4; s++) { const h = .9 + R() * .5, lx = (R() - .5) * .14, lz = (R() - .5) * .14; const g = new THREE.CylinderGeometry(.006, .01, h, 3, 1); g.translate(lx, h / 2, lz); parts.push(col([.24, .32, .14])(g.toNonIndexed()));
      for (let k = 0; k < 9; k++) { const y = h - .42 + k * .045, r = .045 - k * .003, b = new THREE.OctahedronGeometry(r, 0); b.scale(1, 1.3, 1); b.translate(lx, y, lz); parts.push(col([.78, .2, .58])(b.toNonIndexed())); }
      for (let k = 0; k < 4; k++) { const l = new THREE.PlaneGeometry(.025, .09); l.rotateY(R() * 6.3); l.rotateX(.6); l.translate(lx, h * (.2 + k * .14), lz); parts.push(col([.22, .34, .12])(l.toNonIndexed())); } } }
  if (kind === 'flag') { // yellow flag iris: a fan of sword leaves 0.8 m, two yellow heads
    for (let s = 0; s < 7; s++) { const h = .6 + R() * .35, l = new THREE.PlaneGeometry(.035, h, 1, 2); l.translate(0, h / 2, 0); l.rotateZ((R() - .5) * .35); l.rotateY(s * .45 + R() * .2); parts.push(col([.26, .42, .16])(l.toNonIndexed())); }
    for (let s = 0; s < 2; s++) { const h = .75 + R() * .12, x = (R() - .5) * .1; stem(h, [.28, .4, .16]); const f = new THREE.ConeGeometry(.05, .08, 5, 1, true); f.rotateX(Math.PI); f.translate(x, h + .03, 0); parts.push(col([.95, .78, .12])(f.toNonIndexed()));
      const p = new THREE.OctahedronGeometry(.035, 0); p.scale(1.6, .4, 1.6); p.translate(x, h, 0); parts.push(col([.98, .84, .18])(p.toNonIndexed())); } }
  if (kind === 'sweet') { // meadowsweet: a stem 1.0 m, a froth of cream heads
    for (let s = 0; s < 3; s++) { const h = .85 + R() * .3, x = (R() - .5) * .16, z = (R() - .5) * .16; const g = new THREE.CylinderGeometry(.006, .01, h, 3, 1); g.translate(x, h / 2, z); parts.push(col([.3, .32, .16])(g.toNonIndexed()));
      for (let k = 0; k < 6; k++) { const b = new THREE.IcosahedronGeometry(.035 + R() * .02, 0); b.scale(1, .6, 1); b.translate(x + (R() - .5) * .1, h + (R() - .3) * .06, z + (R() - .5) * .1); parts.push(col([.93, .9, .76])(b.toNonIndexed())); } } }
  if (kind === 'cotton') { // bog cotton: a sedge tuft, white tufts on 0.35 m stems
    for (let s = 0; s < 5; s++) { const h = .28 + R() * .14, x = (R() - .5) * .12, z = (R() - .5) * .12; const g = new THREE.CylinderGeometry(.003, .005, h, 3, 1); g.translate(x, h / 2, z); parts.push(col([.4, .42, .22])(g.toNonIndexed()));
      const b = new THREE.IcosahedronGeometry(.028, 0); b.scale(1, 1.3, 1); b.translate(x, h + .02, z); parts.push(col([.97, .97, .94])(b.toNonIndexed())); } }
  if (kind === 'sedge') { // a tussock of sedge and rush, 0.3 to 0.7 m
    for (let s = 0; s < 10; s++) { const h = .3 + R() * .4, g = new THREE.PlaneGeometry(.018, h, 1, 2); g.translate(0, h / 2, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h; p.setX(i, p.getX(i) + t * t * .12); }
      g.rotateY(R() * 6.3); g.translate((R() - .5) * .25, 0, (R() - .5) * .25); parts.push(col([.34 + R() * .14, .42 + R() * .1, .16])(g.toNonIndexed())); } }
  if (kind === 'reed') { // a clump of reed and sedge blades, 1.2 to 2.2 m, a brown plume on some
    for (let s = 0; s < 12; s++) { const h = 1.0 + R() * .8, g = new THREE.PlaneGeometry(.022, h, 1, 3); g.translate(0, h / 2, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h; p.setX(i, p.getX(i) + t * t * .2); }
      g.rotateY(R() * 6.3); g.translate((R() - .5) * .4, 0, (R() - .5) * .4); parts.push(col([.42 + R() * .12, .46 + R() * .08, .22])(g.toNonIndexed()));
      if (s % 5 === 0) { const b = new THREE.CylinderGeometry(.022, .022, .16, 5); const px = (R() - .5) * .4, pz = (R() - .5) * .4; b.translate(px, h * .82, pz); parts.push(col([.32, .2, .12])(b.toNonIndexed())); } } }
  if (kind === 'pad') { // lily pads and a white water lily
    for (let s = 0; s < 6; s++) { const r = .12 + R() * .1, g = new THREE.CircleGeometry(r, 9, .3, 5.98); g.rotateX(-Math.PI / 2); g.translate((R() - .5) * 1.2, .015, (R() - .5) * 1.2); parts.push(col([.2, .36, .14])(g.toNonIndexed())); }
    const f = new THREE.ConeGeometry(.06, .05, 7, 1, true); f.rotateX(Math.PI); f.translate(.1, .04, 0); parts.push(col([.98, .96, .92])(f.toNonIndexed())); }
  const g = mergeGeometries(parts); g.computeVertexNormals(); return g; }

export function fens(o = {}) {
  const mode = FN_MODES[o.mode] ? o.mode : 'boardwalk', group = new THREE.Group(); let tris = 0, draws = 0, flowers = 0; TOGHER = mode === 'togher';
  const add = (m, cast = true) => { m.castShadow = cast; m.receiveShadow = true; group.add(m); const g = m.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; tris += n * (m.count || 1); draws++; return m; };
  // the land, 1.4 km square: sedge green on the islets, sphagnum's rust and lime at the margins, dark peat under the water
  { const N = 280, g = new THREE.PlaneGeometry(1400, 1400, N, N); g.rotateX(-Math.PI / 2); g.translate(0, 0, -250); const P = g.attributes.position, c = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), y = H(x, z); P.setY(i, y); const t = Math.min(1, Math.max(0, fbm(x / 11, z / 11, 3) + .5)), sph = Math.max(0, fbm(x / 6 + 9, z / 6, 2) + .1) * 2;
      let col = y < -.05 ? [.10, .09, .06] : y < .25 ? [.30 + .08 * sph, .30 + .05 * t, .11] : [.24 + .08 * t, .30 + .08 * t, .12 + .03 * t];
      if (y > .25 && fbm(x / 21 - 3, z / 21, 3) > .22) col = [.40, .30, .34]; /* heather on the dry tops */ c.set(col, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .97, map: TEX.grass?.map || null, color: TEX.grass ? new THREE.Color(1.6, 1.6, 1.6) : new THREE.Color(1, 1, 1) })), false); }
  // the water: peat-dark, still, reflecting the sky (an envMap the view hands in)
  const water = new THREE.MeshStandardMaterial({ color: new THREE.Color(.06, .07, .05), roughness: .1, metalness: .85, envMapIntensity: .6 });
  { const g = new THREE.PlaneGeometry(1400, 1400, 1, 1); g.rotateX(-Math.PI / 2); g.translate(0, 0, -250); const m = add(new THREE.Mesh(g, water), false); m.name = 'water'; }
  // ── the way ──
  const wood = mat('wood', { ns: .8, color: new THREE.Color(.62, .52, .42) }), wet = mat('wood', { ns: .8, color: new THREE.Color(.34, .3, .24) });
  const P = { dry: [], wet: [] }, way = { len: 0, wide: 0, over: 0, sunk: 0 }, put = (g, k = 'dry') => P[k].push(g.index ? g.toNonIndexed() : g);
  const rp = stream('fens:way:' + mode);
  const laneTangents = pts => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; });
  function lay(pts, o = {}) { const T = laneTangents(pts);
    for (let s = 0; s < pts.length - 1; s++) way.len++;
    if (mode === 'togher') { // planks 1.6 m across two runners, laid on the peat at the water's skin; awash where the land falls
      way.wide = 1.6; way.over = .06;
      for (const side of [-.55, .55]) { for (let i = 0; i < pts.length - 4; i += 4) { const [x, z] = pts[i], [x2, z2] = pts[i + 4], mx = (x + x2) / 2, mz = (z + z2) / 2, [tx, tz] = T[i]; const g = new THREE.CylinderGeometry(.09, .1, Math.hypot(x2 - x, z2 - z) + .4, 6); g.rotateX(Math.PI / 2); g.rotateY(Math.atan2(tx, tz)); g.translate(mx + tz * side, Math.max(-.12, H(mx, mz)) - .04, mz - tx * side); put(worldUV(g, .5), 'wet'); } }
      for (let i = 0; i < pts.length; i += .42) { const k = Math.floor(i), [x, z] = pts[k], [tx, tz] = T[k], f = i - k, nx = pts[Math.min(k + 1, pts.length - 1)], X = x + (nx[0] - x) * f, Z = z + (nx[1] - z) * f;
        const y = Math.max(-.1, H(X, Z)) + .06, g = new THREE.BoxGeometry(1.6 + (rp() - .5) * .3, .07, .34 + rp() * .08); g.rotateZ((rp() - .5) * .05); g.rotateY(Math.atan2(tx, tz) + (rp() - .5) * .08); g.translate(X + (rp() - .5) * .08, y, Z); put(worldUV(g, .5), y < .03 ? 'wet' : 'dry'); }
      return; }
    // B and C: a deck of planks on bearers, posts in pairs every 2.4 m, a rail on the east side; C's sunk length lies under 0.12 m of water
    way.wide = 1.5; const deck = i => (o.sinkAt && Math.abs(i - o.sinkAt) < 7 ? -.12 : .55 + .25 * Math.sin(i / 37));
    for (let i = 0; i < pts.length; i += .3) { const k = Math.floor(i), [x, z] = pts[k], [tx, tz] = T[k], f = i - k, nx = pts[Math.min(k + 1, pts.length - 1)], X = x + (nx[0] - x) * f, Z = z + (nx[1] - z) * f, y = Math.max(deck(i), H(X, Z) + .2);
      const g = new THREE.BoxGeometry(1.5 + (rp() - .5) * .06, .05, .29); g.rotateZ((rp() - .5) * .03); g.rotateY(Math.atan2(tx, tz) + (rp() - .5) * .03); g.translate(X, y, Z); put(worldUV(g, .5), y < .05 ? 'wet' : 'dry'); way.over = Math.max(way.over, y); if (y < 0) way.sunk += .3 / 1; }
    for (let i = 0; i < pts.length; i += 2.4) { const k = Math.floor(i), [x, z] = pts[k], [tx, tz] = T[k], y = Math.max(deck(k), H(x, z) + .2);
      for (const side of [-.7, .7]) { const px = x + tz * side, pz = z - tx * side, bot = Math.min(H(px, pz), -.3) - .4, h = y - bot, g = new THREE.CylinderGeometry(.08, .09, h, 6); g.translate(px, bot + h / 2, pz); put(worldUV(g, .5), 'wet'); }
      const b = new THREE.BoxGeometry(1.7, .12, .12); b.rotateY(Math.atan2(tx, tz)); b.translate(x, y - .09, z); put(worldUV(b, .5), 'wet');
      if (o.rail !== false && !(o.sinkAt && Math.abs(i - o.sinkAt) < 9)) { const rx = x + tz * .74, rz = z - tx * .74, r = new THREE.CylinderGeometry(.045, .05, 1.0, 5); r.translate(rx, y + .5, rz); put(worldUV(r, .5));
        const n = Math.min(pts.length - 1, Math.floor(i + 2.4)), [x2, z2] = pts[n], [t2x, t2z] = T[n], y2 = Math.max(deck(n), H(x2, z2) + .2), r2x = x2 + t2z * .74, r2z = z2 - t2x * .74, len = Math.hypot(r2x - rx, r2z - rz);
        if (len > .5) { const h = new THREE.CylinderGeometry(.035, .035, len, 5); h.rotateZ(Math.PI / 2); h.rotateY(-Math.atan2(r2z - rz, r2x - rx)); h.rotateZ(0); h.translate((rx + r2x) / 2, (y + y2) / 2 + .95, (rz + r2z) / 2); put(worldUV(h, .5)); } } }
  }
  lay(WAYPTS);
  if (mode !== 'togher') { // the resting platform at the bend (-4, -120): 4 x 3.2 m, a bench of a split log on two stumps
    const [x, z] = [-4, -120], y = .62; const d = new THREE.BoxGeometry(4, .08, 3.2); d.translate(x - 1.8, y, z); put(worldUV(d, .5));
    for (const [ox, oz] of [[-3.6, -1.4], [-3.6, 1.4], [0, -1.4], [0, 1.4]]) { const g = new THREE.CylinderGeometry(.1, .1, 1.5, 6); g.translate(x - 1.8 + ox + 1.8, y - .75, z + oz); put(worldUV(g, .5), 'wet'); }
    const s = new THREE.CylinderGeometry(.18, .18, 1.6, 8, 1, false, 0, Math.PI); s.rotateZ(Math.PI / 2); s.rotateX(-Math.PI / 2); s.translate(x - 3.2, y + .44, z); put(worldUV(s, .5));
    for (const oz of [-.6, .6]) { const g = new THREE.CylinderGeometry(.14, .16, .42, 7); g.translate(x - 3.2, y + .25, z + oz); put(worldUV(g, .5)); } }
  if (mode === 'drawn') lay(FORKPTS, { sinkAt: 40 });
  for (const k of ['dry', 'wet']) if (P[k].length) { const clean = P[k].map(g => { for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); return g; }); add(new THREE.Mesh(mergeGeometries(clean), k === 'wet' ? wet : wood)); }
  way.sunk = Math.round(way.sunk); way.len = Math.round(way.len);
  // ── the plants: reeds and lily pads in every mode; the flowers by mode, in drifts at the wet margins (land within 0.3 m of the water) ──
  const plantMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide });
  const rf = stream('fens:plants'), drift = (x, z, sd) => fbm(x / 14 + sd, z / 14 - sd, 3), counts = {};
  const scatter = (kind, n, ok, sc = [.85, 1.2], tint, near = 0) => { const geo = plantGeo(kind), list = [];
    for (let i = 0; i < n * 30 && list.length < n; i++) { let x = (rf() - .5) * 420, z = 40 - rf() * 360; if (near && rf() < near) { const p = WAYPTS[Math.floor(rf() * 140)]; x = p[0] + (rf() - .5) * 50; z = p[1] + (rf() - .5) * 50; } if (!ok(x, z)) continue; if (distTo(WAYPTS, x, z) < 1.2) continue; list.push([x, z, sc[0] + rf() * (sc[1] - sc[0]), rf() * 6.3]); }
    if (!list.length) return; const im = new THREE.InstancedMesh(geo, plantMat, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    list.forEach(([x, z, s, ry], i) => { q.setFromAxisAngle(up, ry); M.compose(new THREE.Vector3(x, kind === 'pad' ? 0 : Math.max(-.08, H(x, z)) - .02, z), q, new THREE.Vector3(s, s, s)); im.setMatrixAt(i, M); if (tint) im.setColorAt(i, tint(rf)); });
    add(im, kind !== 'pad'); counts[kind] = list.length; return list.length; };
  const margin = (x, z) => { const y = H(x, z); return y > -.04 && y < .42; }, open = (x, z) => H(x, z) < -.3, dryish = (x, z) => H(x, z) > .05;
  scatter('reed', 3200, (x, z) => { const y = H(x, z); return y > -.4 && y < .04 && drift(x, z, 4) > -.1 && distTo(WAYPTS, x, z) > 3.5; }, [.8, 1.2], null, .4);
  scatter('sedge', 16000, (x, z) => H(x, z) > -.05, [.8, 1.3], null, .75);
  scatter('pad', 700, (x, z) => open(x, z) && drift(x, z, 8) > .05);
  const F = FLOWERS[mode], loud = mode === 'drawn';
  const magenta = loud ? r => new THREE.Color(1.25 + r() * .2, .95, 1.2) : r => new THREE.Color(.95 + r() * .1, .95 + r() * .1, 1);
  flowers += scatter('loose', 260 * F, (x, z) => margin(x, z) && drift(x, z, 1) > (mode === 'togher' ? .25 : -.05), [.85, 1.15], magenta, .6) || 0;
  flowers += scatter('flag', 110 * F, (x, z) => margin(x, z) && drift(x, z, 2) > (mode === 'togher' ? .3 : 0), [.9, 1.1], null, .6) || 0;
  flowers += scatter('sweet', (mode === 'togher' ? 30 : 90) * F, (x, z) => dryish(x, z) && drift(x, z, 3) > .05, [.85, 1.15]) || 0;
  flowers += scatter('cotton', (mode === 'togher' ? 900 : 300 * F), (x, z) => dryish(x, z) && drift(x, z, 5) > -.1, [.8, 1.2]) || 0;
  // ── the trees: alders and willows on the higher islets (the trees' kit, low and wide), birch-pale snags standing dead in the water ──
  { const T = treeKit(new THREE.Vector3(-.5, .42, .62).normalize()), list = [], rt = stream('fens:trees');
    for (let i = 0; i < 9000 && list.length < 260; i++) { const x = (rt() - .5) * 900, z = 60 - rt() * 640, y = H(x, z); if (y < .3) continue; if (distTo(WAYPTS, x, z) < 6) continue; if (Math.hypot(x - RUIN[0], z - RUIN[1]) < 40) continue;
      list.push([x, y, z, .45 + .35 * rt(), rt() * 6.3, new THREE.Color(.46 + .1 * rt(), .58, .4 + .08 * rt()), rt() < .6 ? 0 : 1]); }
    T.plant(group, list); group.userData.trees = list.length;
    const snag = [], bark = new THREE.MeshStandardMaterial({ color: new THREE.Color(.55, .52, .46), roughness: .95 });
    for (let i = 0; i < 400 && snag.length < 18; i++) { const x = (rt() - .5) * 300, z = 20 - rt() * 300, y = H(x, z); if (y > -.1 || distTo(WAYPTS, x, z) < 4) continue; const h = 3 + rt() * 5, g = new THREE.CylinderGeometry(.06, .18, h, 6, 2); g.translate(0, h / 2 - .5, 0); g.rotateZ((rt() - .5) * .25); g.translate(x, 0, z);
      const b = new THREE.CylinderGeometry(.03, .06, 1.6, 5); b.translate(0, .8, 0); b.rotateZ(.9); b.translate(x, h * .65, z); snag.push(g.toNonIndexed(), b.toNonIndexed()); }
    if (snag.length) add(new THREE.Mesh(mergeGeometries(snag.map(g => { g.deleteAttribute('uv'); return g; })), bark)); }
  // ── the ruin on its knoll: the Gatelands' tower house, empty (places.js), 430 m off, the art's castle in the haze ──
  { const A = gatelandsTowerHouse({ key: 'fens:ruin', held: false }, stream('fens:ruin')); A.group.position.set(RUIN[0], ground(RUIN[0], RUIN[1]) - .4, RUIN[1]); A.group.rotation.y = .5; group.add(A.group);
    A.group.traverse(m => { if (m.isMesh) { const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; draws++; } }); }
  // ── C: mist lying on the water, flat cards a metre or two up ──
  if (mode === 'drawn') { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c), mm = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: new THREE.Color(.9, .92, .95), opacity: .5, fog: true }), rm = stream('fens:mist'), gs = [];
    for (let i = 0; i < 160; i++) { const x = (rm() - .5) * 700, z = -40 - rm() * 520, s = 30 + rm() * 60, g = new THREE.PlaneGeometry(s, s * .5); g.rotateX(-Math.PI / 2 + .02); g.translate(x, .8 + rm() * 2.5, z); gs.push(g); }
    const m = new THREE.Mesh(mergeGeometries(gs), mm); m.renderOrder = 3; group.add(m); draws++; }
  const s0 = WAYPTS[24]; let mg = null; for (let r = 2.5; r < 30 && !mg; r += .5) for (let a = 0; a < 6.28 && !mg; a += .3) { const x = s0[0] + Math.cos(a) * r, z = s0[1] - 3 + Math.sin(a) * r; if (H(x, z) > .08 && distTo(WAYPTS, x, z) > 1.5) mg = [x, z]; }
  return { group, ground: H, tris: Math.round(tris), draws, flowers, counts, way, mode, water,
    stand: { way: { x: s0[0], z: s0[1], ry: Math.PI, y: mode === 'togher' ? Math.max(.03, H(s0[0], s0[1])) + .1 : .62 }, bench: { x: -6.2, z: -121.5, ry: Math.PI * .5, y: .66 }, margin: { x: mg[0], z: mg[1], ry: -2.4, y: null } },
    view: {
      wide: [0, 2.7, 27, 30, 2, -300],
      way: [WAYPTS[4][0], (mode === 'togher' ? .1 : .62) + 1.66, WAYPTS[4][1], WAYPTS[60][0], 1.2, WAYPTS[60][1]],
      flowers: [0, mode === 'togher' ? 1.75 : 2.27, 22, 12, .5, 8],
      scale: [s0[0] + 5, 1.7, s0[1] + 3.5, s0[0], 1.1, s0[1]],
      far: [-150, 60, 120, 20, 0, -240],
      fork: [-4, 2.6, -104, -50, .4, -150],
    } };
}
