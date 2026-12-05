// The Veilwood (the concept artist, 5 Dec 2026; backlog L5, "The Gatelands' country"; OG-099's tenth panel, "a dark haunted wood with
// ruins"). An old wood of the home island 800 m square, oak close-crowned over bracken and holly, a faint track through it to a roofless
// chapel in a dell, a lone broken arch on the track and a ringed cross leaning by the door. A metre a unit, the chapel's middle at
// (0, -80), its altar to the east (+x), the track coming in from the south-west.
//
// What the question decides is how haunted the wood is, in a world the brief keeps pleasant and whose strangeness belongs to the gates
// (VW_MODES); the land, the track, the ruin and the wood are the same in every mode, keyed by place:
//   'old'   (A) an old wood and nothing more: dark by its trees alone (oaks to 20 m, a closed crown, holly under it), late afternoon sun in
//               shafts, the ruin's stone green with ivy. Haunted in its name only;
//   'wrong' (B) A, and one wrong thing and nothing lit (Michael's B on #1005, the Shattered Ridge's rule for a wonder): round the chapel
//               for 34 m the trees stand dead, grey and bare, and every one leans away from it, more the nearer it stands, as if something
//               in the dell had pushed them; no bracken grows in the ring, and a still mist lies in the dell and nowhere else. From above
//               the canopy it is a grey hole in the wood;
//   'drawn' (C) OG-099 as drawn: the wood at dusk in a cold blue-green haze, dead and twisted trees all through it, mist between the
//               trunks, wisps of pale light drifting at head height, and a cold light in the chapel's east window that lights its floor.
// veilwood({ mode }) -> { group, ground(x, z), tris, draws, trees ({ live, dead }), ring, lights, stand, view }.
// Everything that varies comes from a stream keyed by the place ('veilwood:<part>'), never Math.random.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm, treeKit, worldUV, mat } from './common.js';
import { stream } from './gatekit.js';

export const VW_MODES = { old: 'A, an old wood: dark by its trees alone', wrong: 'B, one wrong thing: the dead ring leaning from the chapel, nothing lit', drawn: 'C, as drawn: dusk, dead trees through the wood, wisps and a lit window' };
export const C = [0, -80];
const RING = 34, PAD = 13;
// the track: in from the south-west, past the lone arch, to the chapel's west door
const TRACK = [[-70, 160], [-58, 120], [-40, 84], [-44, 46], [-34, 10], [-22, -24], [-28, -52], [-20, -74], [-7.5, -80]];
const ARCH = [-27, -46];
function along(P, step) { const out = []; for (let i = 0; i < P.length - 1; i++) { const [x0, z0] = P[i], [x1, z1] = P[i + 1], n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / step));
  for (let k = 0; k < n; k++) { const t = k / n, pm = P[Math.max(0, i - 1)], pn = P[Math.min(P.length - 1, i + 2)];
    const cr = (a, b, c, d) => .5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
    out.push([cr(pm[0], x0, x1, pn[0]), cr(pm[1], z0, z1, pn[1])]); } }
  out.push(P[P.length - 1]); return out; }
const TPTS = along(TRACK, 1), VIEWAT = TPTS[TPTS.length - 44];
const inSight = (x, z) => { const ax = VIEWAT[0], az = VIEWAT[1], bx = C[0], bz = C[1], t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2))); return Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)) < 3.5 + 6 * t; };
const distTrack = (x, z) => { let d = 1e9; for (let i = 0; i < TPTS.length; i += 2) d = Math.min(d, Math.hypot(TPTS[i][0] - x, TPTS[i][1] - z)); return d; };

// ── the land: rolling wood floor, a dell 4 m deep round the chapel, its pad level ──
const raw = (x, z) => { const d = Math.hypot(x - C[0], z - C[1]); return fbm(x / 140 + 2, z / 140 - 4, 4) * 16 + fbm(x / 22, z / 22, 3) * 1.4 - 4 * Math.exp(-(d * d) / (2 * 32 * 32)); };
const PADY = raw(C[0], C[1]);
export function ground(x, z) { const d = Math.hypot(x - C[0], z - C[1]), y = raw(x, z); if (d > PAD + 8) return y; const w = Math.min(1, Math.max(0, (d - PAD) / 8)); return PADY + (y - PADY) * w * w * (3 - 2 * w); }

// ── undergrowth: bracken, holly, a fallen log; one geometry each, instanced ──
function colour(g, c) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; }
function plantGeo(kind) { const parts = [], R = stream('veilwood:plant:' + kind);
  if (kind === 'bracken') for (let s = 0; s < 9; s++) { // fronds 0.7 to 1.2 m on a stalk, arching out and down, a blade of pinnae narrowing to the tip
    const L = .7 + R() * .5, g = new THREE.PlaneGeometry(.5, L, 4, 5); g.translate(0, L / 2, 0); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = p.getY(i) / L, xx = p.getX(i) / .25, w = t < .3 ? .04 : Math.sin(Math.PI * (t - .3) / .7) * .95 + .05, pin = Math.abs(Math.sin(xx * 3.2 + t * 18)) * .4 + .6;
      const a = t * 1.9, r = L * .62; p.setX(i, xx * .25 * w * pin); p.setZ(i, r * (1 - Math.cos(a)) * .9); p.setY(i, r * Math.sin(a) * .95 - Math.abs(xx) * .04); }
    g.rotateY(s / 9 * 6.28 + R() * .4); parts.push(colour(g.toNonIndexed(), [.3 + R() * .1, .42 + R() * .08, .14])); }
  if (kind === 'holly') for (let s = 0; s < 6; s++) { // a dark bush 1.2 to 2 m, lumps of glossy leaf
    const r = .45 + R() * .3, g = new THREE.IcosahedronGeometry(r, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (R() - .5) * .25; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
    g.translate((R() - .5) * .8, .5 + s * .2 + R() * .2, (R() - .5) * .8); parts.push(colour(g.toNonIndexed(), [.06, .13 + R() * .04, .07])); }
  if (kind === 'ivy') for (let s = 0; s < 14; s++) { // a patch of ivy leaves, cards flat on a face (the face is xy, +z out)
    const g = new THREE.CircleGeometry(.06 + R() * .04, 5); g.translate((R() - .5) * .9, (R() - .5) * .9, .01 + R() * .03); parts.push(colour(g.toNonIndexed(), [.08, .17 + R() * .06, .07])); }
  if (kind === 'log') { const g = new THREE.CylinderGeometry(.28, .34, 7, 9, 3); g.rotateZ(Math.PI / 2); g.translate(0, .22, 0); parts.push(colour(g.toNonIndexed(), [.24, .2, .15]));
    for (let s = 0; s < 18; s++) { const m = new THREE.IcosahedronGeometry(.12 + R() * .1, 0); m.scale(1, .4, 1); m.translate((R() - .5) * 6.5, .46, (R() - .5) * .3); parts.push(colour(m.toNonIndexed(), [.18, .3, .1])); } }
  const g = mergeGeometries(parts); g.computeVertexNormals(); return g; }
// a dead tree: a grey trunk 9 to 13 m and two orders of bare branches, crooked
function deadGeo(v) { const R = stream('veilwood:dead:' + v), parts = [];
  const limb = (from, dir, len, r0, depth) => { const to = from.clone().addScaledVector(dir, len), g = new THREE.CylinderGeometry(r0 * .55, r0, len, depth ? 4 : 6, 1);
    g.translate(0, len / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)); g.translate(from.x, from.y, from.z); parts.push(g.toNonIndexed());
    if (depth < 2) { const n = depth ? 2 : 3 + Math.floor(R() * 3); for (let i = 0; i < n; i++) { const t = .45 + R() * .5, at = from.clone().addScaledVector(dir, len * t), a = R() * 6.28, d = dir.clone().multiplyScalar(.6).add(new THREE.Vector3(Math.cos(a), .3 + R() * .5, Math.sin(a))).normalize();
      limb(at, d, len * (.35 + R() * .25), r0 * .45, depth + 1); } } };
  const H = 9 + R() * 4; let at = new THREE.Vector3(0, -.4, 0), r = .42;
  for (let s = 0; s < 3; s++) { const d = new THREE.Vector3((R() - .5) * .25, 1, (R() - .5) * .25).normalize(), L = H / 3; limb(at, d, L, r, s === 2 ? 0 : 1); at = at.clone().addScaledVector(d, L); r *= .72; }
  const g = mergeGeometries(parts.map(p => { p.deleteAttribute('uv'); return p; })); g.computeVertexNormals(); return g; }

export function veilwood(o = {}) {
  const mode = VW_MODES[o.mode] ? o.mode : 'wrong', group = new THREE.Group(); let tris = 0, draws = 0;
  const add = (m, cast = true) => { m.castShadow = cast; m.receiveShadow = true; group.add(m); const g = m.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; tris += n * (m.count || 1); draws++; return m; };
  const ringed = mode !== 'old', drawn = mode === 'drawn', inRing = (x, z) => ringed && Math.hypot(x - C[0], z - C[1]) < RING;
  // ── the land, 800 m square: leaf litter and moss, the track worn to earth, the ring's floor bare and grey ──
  { const N = 320, g = new THREE.PlaneGeometry(800, 800, N, N); g.rotateX(-Math.PI / 2); const P = g.attributes.position, c = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, ground(x, z)); const m = fbm(x / 9, z / 9, 3) + .5, t = distTrack(x, z), d = Math.hypot(x - C[0], z - C[1]);
      let col = [.2 + .06 * m, .17 + .08 * m, .09]; if (fbm(x / 30 + 7, z / 30, 3) > .1) col = [.14, .22 + .05 * m, .08]; /* moss */
      if (t < 1.6) col = [.27, .21, .15]; else if (t < 2.6) col = col.map((v, k) => v * .6 + [.27, .21, .15][k] * .4);
      if (ringed && d < RING + 4) { const w = Math.min(1, (RING + 4 - d) / 8); const lit = [.17 + .05 * m, .14 + .04 * m, .11 + .02 * m]; col = col.map((v, k) => v * (1 - w) + lit[k] * w); } /* the ring's floor: old litter, no moss */
      if (d < PAD) col = [.24, .28, .14]; c.set(col, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })), false); }
  // ── the ruin: a roofless chapel, a lone arch on the track, a ringed cross leaning by the door ──
  const B = { stone: [], dressed: [] }, stone = mat('rock', { ns: 1.4, color: drawn ? 0x8e968e : 0xb4b2a4, rough: .95 }), dressed = mat('ashlar', { ns: .9, color: drawn ? 0x9aa098 : 0xc4bfb0 });
  const rr = stream('veilwood:ruin'), ph = Array.from({ length: 6 }, () => rr() * 9), rag = u => .18 * Math.sin(u * 2.1 + ph[0]) + .1 * Math.sin(u * 5.3 + ph[1]) + .06 * Math.sin(u * 11.9 + ph[2]);
  const Vv = (x, y) => new THREE.Vector2(x, y), put = (g, k = 'stone') => { g = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(g.attributes)) if (!['position', 'normal'].includes(a)) g.deleteAttribute(a); if (!g.attributes.normal) g.computeVertexNormals(); worldUV(g, .6); B[k].push(g); return g; };
  const arch = (uc, w, sill, spring) => { const h = [Vv(uc - w / 2, sill), Vv(uc + w / 2, sill)]; for (let s = 0; s <= 14; s++) { const a = s / 14 * Math.PI; h.push(Vv(uc + Math.cos(a) * w / 2, spring + Math.sin(a) * w / 2)); } return new THREE.Path(h); };
  // a wall in its own (u, y) plane from u 0 to L, its head top(u), T thick, set at (x, y0, z) turned ry (0 runs along +x, -pi/2 along +z)
  const wall = (L, T, top, holes, x, z, ry, base = PADY) => { const pts = [Vv(0, -.5), Vv(L, -.5)], n = Math.ceil(L / .3); for (let s = n; s >= 0; s--) { const u = L * s / n; pts.push(Vv(u, top(u))); }
    const sh = new THREE.Shape(pts); sh.holes.push(...holes); const g = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false, curveSegments: 14 });
    g.translate(0, 0, -T / 2); g.rotateY(ry); g.translate(x, base, z); return put(g); };
  const T = .85, NW = 2.8, NL = 5.0, WH = 4.6, x0 = C[0] - NL - T / 2, x1 = C[0] + NL + T / 2, zN = C[1] - NW - T / 2, zS = C[1] + NW + T / 2;
  const gable = (u, L, peak) => Math.min(WH + (peak - WH) * (1 - Math.abs(u - L / 2) / (L / 2)), peak) + rag(u * 1.3);
  wall(x1 - x0, T, u => WH + rag(u), [], x0, zN, 0); // north wall, whole
  wall(x1 - x0, T, u => (u > 4.2 && u < 8.0 ? 1.1 + rag(u) * .5 + Math.min(1, Math.min(u - 4.2, 8 - u)) * 1.2 : WH + rag(u + 3)), [], x0, zS, 0); // south wall, fallen to 1.1 m over 3.8 m
  wall(zS - zN - 2 * T, T, u => gable(u, zS - zN - 2 * T, 7.2) - (u > 3.4 ? 1.4 : 0), [arch((zS - zN - 2 * T) / 2, 1.3, 0, 2.1)], x0 + T / 2, zN + T, -Math.PI / 2); // the west gable, its north half fallen lower, the door
  wall(zS - zN - 2 * T, T, u => gable(u, zS - zN - 2 * T, 7.8), [arch((zS - zN - 2 * T) / 2, .9, 2.0, 3.5)], x1 - T / 2, zN + T, -Math.PI / 2); // the east gable and its window
  { const g = new THREE.BoxGeometry(1.4, 1, .8); g.translate(x1 - T - .9, PADY + .5, C[1]); put(g, 'dressed'); } // the altar
  for (let i = 0; i < 46; i++) { const a = rr(), g = new THREE.DodecahedronGeometry(.18 + rr() * .22, 0); g.scale(1.3, .7, 1); g.rotateY(rr() * 6); g.translate(x0 + 4.4 + rr() * 3.8, PADY + .08 + rr() * .2 * a, zS + .4 + Math.pow(rr(), 1.6) * 3.4); put(g); }
  // the lone arch on the track: a gateway left standing across it, 4.2 m wide, its arch 2.2 m, its south pier broken to 2.2 m
  let ai = 0; TPTS.forEach((p, i) => { if (Math.hypot(p[0] - ARCH[0], p[1] - ARCH[1]) < Math.hypot(TPTS[ai][0] - ARCH[0], TPTS[ai][1] - ARCH[1])) ai = i; });
  const AP = TPTS[ai], ay = ground(AP[0], AP[1]) - .1, atx = TPTS[ai + 3][0] - TPTS[ai - 3][0], atz = TPTS[ai + 3][1] - TPTS[ai - 3][1];
  { const L = 4.2, g = wall(L, .9, u => (u > 2.9 ? 2.2 + rag(u) * .4 : 4.6 + rag(u)), [arch(L / 2, 2.2, 0, 2.6)], 0, 0, 0, 0); g.translate(-L / 2, 0, 0); g.rotateY(Math.atan2(atx, atz)); g.translate(AP[0], ay, AP[1]); }
  // the ringed cross: 3.4 m on a stepped base, leaning 9 degrees to the south-east
  const CR = [x0 - 3.4, C[1] + 3.6]; { const parts = [], b1 = new THREE.BoxGeometry(1.3, .35, 1.1); b1.translate(0, .17, 0); const b2 = new THREE.BoxGeometry(.8, .35, .6); b2.translate(0, .52, 0); const sh = new THREE.BoxGeometry(.34, 2.6, .24); sh.translate(0, 1.99, 0);
    const arm = new THREE.BoxGeometry(1.3, .3, .22); arm.translate(0, 2.8, 0); const ring = new THREE.TorusGeometry(.42, .07, 6, 20); ring.translate(0, 2.8, 0); const head = new THREE.BoxGeometry(.3, .42, .22); head.translate(0, 3.45, 0);
    parts.push(b1, b2, sh, arm, ring, head); const g = mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p)); g.rotateY(.3); g.rotateZ(-.12); g.rotateX(.09); g.translate(CR[0], ground(...CR) - .15, CR[1]); put(g, 'dressed'); }
  for (const k of ['stone', 'dressed']) add(new THREE.Mesh(mergeGeometries(B[k]), k === 'stone' ? stone : dressed));
  const plantMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide });
  // ivy on the chapel's outer faces, patches by a noise: on the north wall, the gables and the standing ends of the south wall
  { const ivy = plantGeo('ivy'), L = [], ri = stream('veilwood:ivy');
    const face = (n, f) => { for (let i = 0; i < n; i++) { const r = f(ri()); if (r) L.push(r); } };
    face(200, u => { const x = x0 + u * (x1 - x0), y = PADY + ri() * WH * .95; return fbm(x / 2.5, y / 2.5, 2) > -.05 ? [x, y, zN - T / 2, Math.PI] : null; });
    face(140, u => { const x = x0 + u * (x1 - x0), y = PADY + ri() * WH * .9; return (x < x0 + 4 || x > x0 + 8.2) && fbm(x / 2.5 + 4, y / 2.5, 2) > 0 ? [x, y, zS + T / 2, 0] : null; });
    face(120, u => { const z = zN + u * (zS - zN), y = PADY + ri() * 5; return Math.abs(z - C[1]) > .9 && fbm(z / 2.5, y / 2.5 + 3, 2) > -.1 ? [x0 - .01, y, z, -Math.PI / 2] : null; });
    face(90, u => { const z = zN + u * (zS - zN), y = PADY + ri() * 5.5; return fbm(z / 2.5 + 8, y / 2.5, 2) > .05 ? [x1 + .01, y, z, Math.PI / 2] : null; });
    const im = new THREE.InstancedMesh(ivy, plantMat, L.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    L.forEach(([x, y, z, ry], i) => { q.setFromAxisAngle(up, ry); M.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, M); }); add(im, false); }
  // ── the wood: oaks close-crowned (the slices' tree kit, dark), holly under them; B's ring and C's wood hold the dead ──
  const rt = stream('veilwood:trees'), live = [], dead = [], seen = new Set();
  for (let i = 0; i < 80000 && live.length + dead.length < 4200; i++) { const x = (rt() - .5) * 480, z = 130 - rt() * 450, y = ground(x, z), d = Math.hypot(x - C[0], z - C[1]); const sc = .95 + rt() * .55, ry = rt() * 6.3, tk = rt();
    if (distTrack(x, z) < 4 || d < PAD + 2 || inSight(x, z)) continue;
    const cell = Math.floor(x / 6.5) + ',' + Math.floor(z / 6.5); if (seen.has(cell)) continue; seen.add(cell); /* one tree a 6.5 m cell */
    if (inRing(x, z) || (drawn && tk < .22)) dead.push([x, y, z, sc * .95, ry, d]); else live.push([x, y, z, sc, ry, new THREE.Color(drawn ? .32 + .06 * tk : .42 + .1 * tk, drawn ? .44 : .52, drawn ? .4 : .3 + .06 * tk), tk < .7 ? 0 : 1]); }
  const kit = treeKit(new THREE.Vector3(-.6, .3, .5).normalize()); kit.plant(group, live); draws += 4;
  { const gs = [0, 1, 2, 3].map(deadGeo), bark = new THREE.MeshStandardMaterial({ color: drawn ? new THREE.Color(.16, .17, .17) : new THREE.Color(.5, .49, .46), roughness: .95 }), by = [[], [], [], []];
    dead.forEach((t, i) => by[i % 4].push(t)); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    by.forEach((L, k) => { if (!L.length) return; const im = new THREE.InstancedMesh(gs[k], bark, L.length);
      L.forEach(([x, y, z, s, ry, d], i) => { q.setFromAxisAngle(up, ry); let lean = 0; if (inRing(x, z)) { lean = (6 + 14 * (1 - d / RING)) * Math.PI / 180; const dx = (x - C[0]) / d, dz = (z - C[1]) / d; q2.setFromAxisAngle(new THREE.Vector3(dz, 0, -dx), lean); q.premultiply(q2); }
        M.compose(new THREE.Vector3(x, y - .2, z), q, new THREE.Vector3(s, s, s)); im.setMatrixAt(i, M); }); add(im); }); }
  // holly and bracken under the trees; bracken keeps out of the ring (B, C) and off the track; fallen logs
  const ru = stream('veilwood:under'), scatter = (kind, n, ok, sc, R0 = 200, tint) => { const geo = plantGeo(kind), L = [];
    for (let i = 0; i < n * 20 && L.length < n; i++) { const p = TPTS[Math.floor(ru() * TPTS.length)], near = ru() < .7, x = near ? p[0] + (ru() - .5) * 90 : (ru() - .5) * R0 * 2, z = near ? p[1] + (ru() - .5) * 90 : C[1] + (ru() - .5) * R0 * 2;
      if (!ok(x, z) || (kind === 'holly' && inSight(x, z)) || distTrack(x, z) < 1.8 || Math.hypot(x - C[0], z - C[1]) < PAD + 1) continue; L.push([x, ground(x, z), z, sc[0] + ru() * (sc[1] - sc[0]), ru() * 6.3]); }
    const im = new THREE.InstancedMesh(geo, plantMat, L.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    L.forEach(([x, y, z, s, ry], i) => { q.setFromAxisAngle(up, ry); M.compose(new THREE.Vector3(x, y - .05, z), q, new THREE.Vector3(s, s, s * (tint ? .7 : 1))); im.setMatrixAt(i, M); if (tint) im.setColorAt(i, tint); }); add(im, kind !== 'bracken'); return L.length; };
  const counts = { bracken: scatter('bracken', 7000, (x, z) => !inRing(x, z) && fbm(x / 18, z / 18 + 5, 3) > -.12, [.8, 1.3]), deadBracken: ringed ? scatter('bracken', 500, (x, z) => inRing(x, z), [.6, 1], 60, new THREE.Color(1.5, .75, .45)) : 0, holly: scatter('holly', drawn ? 240 : 380, (x, z) => !inRing(x, z), [.9, 1.5]), log: scatter('log', 40, () => true, [.8, 1.2]) };
  // ── B and C: a still mist; B's only in the dell, C's all through the wood ──
  let mistCount = 0;
  if (ringed) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c), rm = stream('veilwood:mist'), gs = [];
    const card = (px, pz, s, h) => { if (Math.abs(px - C[0]) < 8 && Math.abs(pz - C[1]) < 6) return; const g = new THREE.PlaneGeometry(s, s * .5); g.rotateX(-Math.PI / 2 + .02); g.translate(px, ground(px, pz) + h, pz); gs.push(g); };
    for (let i = 0; i < 160; i++) { const a = rm() * 6.28, r = Math.sqrt(rm()) * (RING - 6); card(C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r, 7 + rm() * 10, .2 + rm() * 1.6); }
    if (drawn) for (let i = 0; i < 420; i++) card((rm() - .5) * 360, 100 - rm() * 380, 9 + rm() * 16, .3 + rm() * 3.2);
    mistCount = gs.length; const m = new THREE.Mesh(mergeGeometries(gs), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: drawn ? new THREE.Color(.5, .64, .64) : new THREE.Color(.8, .82, .8), opacity: drawn ? .24 : .17, fog: true })); m.renderOrder = 3; group.add(m); draws++; }
  // ── C: wisps at head height and a cold light in the east window ──
  const lights = [];
  if (drawn) { const rw = stream('veilwood:wisps'), gs = []; for (let i = 0; i < 60; i++) { const a = rw() * 6.28, r = 6 + rw() * 70, px = C[0] + Math.cos(a) * r - 20, pz = C[1] + Math.sin(a) * r + 20, g = new THREE.IcosahedronGeometry(.05 + rw() * .05, 1); g.translate(px, ground(px, pz) + 1.2 + rw() * 1.6, pz); gs.push(g); }
    const wm = new THREE.Mesh(mergeGeometries(gs), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 3.2, 3.0), fog: false })); group.add(wm); draws++;
    const pl = new THREE.PointLight(new THREE.Color(.55, .95, .9), 14, 16, 1.4); pl.position.set(x1 - T - .4, PADY + 2.9, C[1]); group.add(pl); lights.push('window');
    const g = new THREE.PlaneGeometry(.9, 1.5); g.rotateY(-Math.PI / 2); g.translate(x1 - T / 2 - .05, PADY + 2.75, C[1]); const glow = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 2.6, 2.4), side: THREE.DoubleSide, fog: false })); group.add(glow); draws++; }
  const tp = i => ({ x: TPTS[i][0], z: TPTS[i][1] });
  const N = TPTS.length, s0 = tp(N - 52), door = { x: x0 - 1.6, z: C[1] + .2, ry: -Math.PI / 2 }, cross = { x: CR[0] - 1.2, z: CR[1] + 1.4, ry: -2.4 };
  const ey = (x, z, h = 1.66) => ground(x, z) + h;
  return { group, ground, tris: Math.round(tris), draws, mode, ring: ringed ? RING : 0, lights, mist: mistCount, counts,
    trees: { live: live.length, dead: dead.length, leanMax: ringed ? 20 : 0 }, chapel: { x0, x1, zN, zS, wall: WH, gable: 7.8 },
    stand: { track: { ...s0, ry: Math.atan2(TPTS[N - 40][0] - s0.x, TPTS[N - 40][1] - s0.z) }, door, cross },
    view: {
      wide: [VIEWAT[0], ey(VIEWAT[0], VIEWAT[1]) + .9, VIEWAT[1], C[0] + 2, PADY + 3.2, C[1]],
      track: [tp(N - 75).x, ey(tp(N - 75).x, tp(N - 75).z), tp(N - 75).z, tp(N - 30).x, ey(tp(N - 30).x, tp(N - 30).z) - .3, tp(N - 30).z],
      ruin: [C[0] - 3.4, PADY + 1.66, C[1] + 1.6, x1, PADY + 2.6, C[1] - .4],
      scale: [CR[0] - 6, ey(CR[0] - 6, CR[1] + 4.6) - .1, CR[1] + 4.6, CR[0] + 1, PADY + 1.5, CR[1] - .4],
      far: [C[0] - 150, 95, C[1] + 170, C[0], PADY, C[1]],
    } };
}
