// The Shattered Ridge (the concept artist, 2 Dec 2026; backlog L5, "The Gatelands' country"; OG-099's eighth panel, "a surreal
// landscape of fractured stone, as if the land itself were broken… dangerous terrain, powerful artifacts, and unanswered questions").
// The home island's moor rising to a ridge, a track climbing to a pass on its crest, and the stone of the ridge stood up in spires
// among the heather. A metre a unit, the track's foot at the origin, the ridge's crest along z -160 (48 m over the moor, a pass 16 m
// lower where the track crosses), looking north up the track. 70 stacks keyed by place, most on the ridge's flanks.
//
// What the question decides is what broke the land (RG_MODES); the layout (where each stack stands, the track, the pass, the ruin) is
// the same in every mode, keyed by place:
//   'worn'   (A) weather's work: granite tors as the moors have them, stacks of two to five rounded slabs 4 to 20 m high with their clitter round
//                their feet; nothing is strange but how many there are. The Weaver arch on the pass is a ruin like any other;
//   'split'  (B) split, not worn: the same stacks stood up as one to four columns of 10 to 35 m, every one cut by planes that all lean the same way
//                (down to the north-east, where a gate lies under the ridge), each piece slid a little down its cut; cut faces flat
//                as dressed stone, fallen prisms at their feet you can climb. One impossible element, nothing lit (Michael's B on
//                #1005): the spire beside the track, 26 m, stands 0.3 m clear of its own stump, the moor seen through the gap at eye height;
//   'drawn'  (C) OG-099 at its size: B's stone at the art's scale, spires of 16 to 42 m, and a span of rock 59 m long, its crown
//                33 m over the pass, between the two tallest, a way across the sky for a player who climbs.
// ridge({ mode }) -> { group, ground(x, z), tris, draws, spires (count), tallest (m), span ({ len, top } or null), gap (m, or 0),
//   stand: { track, foot, crest } ({ x, z, ry }: where a person stands for the scale), view: { wide, track, gap, crest, far } }.
// Everything that varies comes from a stream keyed by the place ('ridge:<part>'), never Math.random.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TEX, worldUV, fbm, treeKit, texPair } from './common.js';
import { gatePiece, stream } from './gatekit.js';

export const RG_MODES = { worn: 'A, worn: tors as weather leaves them', split: 'B, split, not worn: one impossible element', drawn: 'C, as drawn: the art\'s size and the span' };
// the cut: every plane in B and C leans down toward the north-east (the gate under the ridge), 22 to 38 degrees
const CUT = new THREE.Vector2(.62, -.78).normalize();
const CREST = -160;
// ── the land: a moor rolling up to the ridge, a notch for the pass where the track crosses ──
export function ground(x, z) {
  const roll = fbm(x / 120, z / 120, 4) * 6 + fbm(x / 23, z / 23, 3) * .7;
  const rz = z - CREST - 18 * fbm(x / 260, 3.1, 2), ridge = 48 * Math.exp(-(rz * rz) / (2 * 70 * 70)) * (.8 + .45 * fbm(x / 210, 9.7, 3));
  const pass = 16 * Math.exp(-(x * x) / (2 * 42 * 42)) * Math.exp(-(rz * rz) / (2 * 70 * 70));
  const tx = trackX(z), track = z < 40 && z > CREST - 60 ? .25 * Math.exp(-((x - tx) ** 2) / 6) : 0;
  return roll + ridge - pass - track + Math.max(0, z - 60) * -.02;
}
// the land as its mesh draws it (1600 m in 260 squares from x -800, z -1000): what lies on the land follows this, not the true ground
const LN = 260, LS = 1600 / LN;
function landH(x, z) { const u = (x + 800) / LS, v = (z + 1000) / LS, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, X = k => -800 + k * LS, Z = k => -1000 + k * LS;
  const a = ground(X(i), Z(j)), b = ground(X(i + 1), Z(j)), c = ground(X(i), Z(j + 1)), d = ground(X(i + 1), Z(j + 1)); return Math.max((a * (1 - fu) + b * fu) * (1 - fv) + (c * (1 - fu) + d * fu) * fv, ground(x, z)); }
export const trackX = z => 9 * Math.sin(z / 55) + 6 * Math.sin(z / 23 + 1);

// a convex polygon of n sides, radius r, jittered; points [x, z]
function poly(r, n, R) { const a0 = R() * 6.28, out = []; for (let i = 0; i < n; i++) { const a = a0 + (i + (R() - .5) * .5) / n * 6.283, k = r * (.72 + .3 * R()); out.push([Math.cos(a) * k, Math.sin(a) * k]); } return out; }
// a prism between two planes: y = y0 + b·(x, z) at the foot, y = y1 + t·(x, z) at the head, the head's outline scaled by `taper`
// and moved by `shift`; flat-faced (non-indexed), so each face is one plane, as a cut face is
function prism(P, y0, b, y1, t, taper = 1, shift = [0, 0], at = [0, 0]) {
  const n = P.length, pos = [], push = (...v) => pos.push(...v);
  const lo = P.map(([x, z]) => [at[0] + x, y0 + b[0] * x + b[1] * z, at[1] + z]);
  const hi = P.map(([x, z]) => { const X = x * taper + shift[0], Z = z * taper + shift[1]; return [at[0] + X, y1 + t[0] * X + t[1] * Z, at[1] + Z]; });
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; push(...lo[i], ...hi[j], ...lo[j]); push(...lo[i], ...hi[i], ...hi[j]); }
  for (let i = 1; i < n - 1; i++) { push(...hi[0], ...hi[i + 1], ...hi[i]); push(...lo[0], ...lo[i], ...lo[i + 1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // the outline's angle runs from +x toward +z (clockwise seen from above), so the sides are wound lo, hi(next), lo(next) to face out
  g.computeVertexNormals(); return g;
}
// a rounded slab for the tors: an icosahedron pushed by noise and squashed, its faces kept soft
function slab(rx, ry, rz, seed) { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = fbm(v.x * 1.4 + seed, v.z * 1.4 - seed * .7 + v.y * .8, 3); v.multiplyScalar(1 + n * .35);
    const sq = Math.sign(v.y) * Math.pow(Math.abs(v.y), .55); p.setXYZ(i, v.x * rx, sq * ry, v.z * rz); }
  g.computeVertexNormals(); return g; }
// the stone's colour, by vertex: darker toward the ground and in the north faces, lichen in patches (sage and a little orange), wet
// streaks under a cut's lip; `fresh` (a cut face in B and C) a paler, cleaner grey
function paint(g, ground, o = {}) { const P = g.attributes.position, N = g.attributes.normal, c = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ny = N.getY(i), nz = N.getZ(i), h = y - ground(x, z);
    const ao = .55 + .45 * Math.min(1, Math.max(0, h / 3.5)), north = 1 - .12 * Math.max(0, -nz), lich = Math.max(0, fbm(x / 3.1 + 7, z / 3.1 + y / 4, 3) - .08) * 3.2, ora = Math.max(0, fbm(x / 1.7, y / 1.7 + z, 2) - .28) * 3;
    const flat = ny > .55 ? 1 : 0, fresh = o.fresh && ny > .3 && ny < .98 ? .12 : 0, streak = .9 + .1 * Math.sin(x * 1.7 + z * 2.3) * (1 - Math.abs(ny));
    let r = .62 + fresh, gg = .61 + fresh, b = .58 + fresh; const L = Math.min(.85, lich * (flat ? 1.4 : .7));
    r = r + (.56 - r) * L; gg = gg + (.62 - gg) * L; b = b + (.44 - b) * L; const O = Math.min(.5, ora * (o.fresh ? .3 : .6)); r += (.72 - r) * O; gg += (.5 - gg) * O; b += (.26 - b) * O;
    const k = ao * north * streak; c.set([r * k, gg * k, b * k], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }

// one stack: [x, z, height, radius, key]; the same list in every mode (the modes scale and shape it)
function layout() { const R = stream('ridge:layout'), out = [];
  // the hero beside the track (the gap's spire in B and C), the two that carry the span in C, then the field
  out.push([15, -52, 1, 1.0, 'hero'], [-34, CREST + 12, 1.55, 1.25, 'spanW'], [30, CREST - 4, 1.5, 1.2, 'spanE']);
  for (let i = 0; out.length < 70 && i < 4000; i++) { const x = (R() - .5) * 700, z = -10 - R() * 300, rz = z - CREST, onRidge = Math.exp(-(rz * rz) / (2 * 70 * 70));
    if (R() > .06 + .94 * onRidge) continue; if (Math.abs(x - trackX(z)) < 14) continue; if (out.some(s => Math.hypot(s[0] - x, s[1] - z) < 20 * Math.max(s[3], .6))) continue;
    out.push([x, z, .35 + .65 * R() * (.5 + .5 * onRidge), .55 + .5 * R(), 's' + i]); }
  return out; }

// the moor's grain at the foot: tussock and heather tufts in a 3 m tile (a mottle on the land's colour, with its own normal)
let _moor = null;
function tnz(x, y, f, sd) { const X = x * f, Y = y * f, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, hh = (a, b) => { a = ((a % f) + f) % f; b = ((b % f) + f) % f; let n = a * 374761393 + b * 668265263 + sd * 982451653; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v); return (hh(i, j) * (1 - su) + hh(i + 1, j) * su) * (1 - sv) + (hh(i, j + 1) * (1 - su) + hh(i + 1, j + 1) * su) * sv; }
function moorTex() { if (_moor) return _moor; const F = (x, y, f, o, sd) => { let a = 0, m = .5, t = 0; for (let k = 0; k < o; k++) { a += m * tnz(x, y, f, sd + k); t += m; f *= 2; m *= .5; } return a / t; };
  _moor = texPair(256, (x, y) => { const n = F(x, y, 4, 4, 3), k = F(x, y, 32, 2, 9), t = F(x, y, 8, 3, 17), tuft = Math.pow(k, 2.2);
    const v = .84 + .12 * n + .24 * tuft; return [n * .4 + tuft * .6, v * (1.0 + .06 * (t - .5)), v, v * (.88 + .1 * t)]; }, 2.6);
  for (const t of [_moor.map, _moor.normalMap]) t.repeat.set(400, 400); return _moor; }
const rockMat = () => new THREE.MeshStandardMaterial({ map: TEX.rock.map, normalMap: TEX.rock.normalMap, normalScale: new THREE.Vector2(1.1, 1.1), roughness: .93, vertexColors: true, color: new THREE.Color(1, 1, 1) });

export function ridge(o = {}) {
  const mode = RG_MODES[o.mode] ? o.mode : 'split', group = new THREE.Group(), G = { stone: [], cut: [], land: [] }, L = layout();
  let tallest = 0, gap = 0, span = null, spires = 0;
  // the land, 1.6 km square: moor grass, heather in drifts, bare stone and peat where it is steep or high
  { const N = 260, g = new THREE.PlaneGeometry(1600, 1600, N, N); g.rotateX(-Math.PI / 2); g.translate(0, 0, -200); const P = g.attributes.position, col = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), y = ground(x, z); P.setY(i, y);
      const t = Math.min(1, Math.max(0, fbm(x / 16, z / 16, 3) + .5)), hth = Math.max(0, fbm(x / 34 + 4, z / 34, 3) + .05 + y * .006) * 2.2, tx = Math.abs(x - trackX(z));
      let c = [.30 + .12 * t, .38 + .1 * t, .14 + .03 * t]; const H = Math.min(1, hth); c = [c[0] + (.36 - c[0]) * H, c[1] + (.26 - c[1]) * H, c[2] + (.28 - c[2]) * H];
      const brown = Math.min(.6, Math.max(0, fbm(x / 60, z / 60 + 3, 2) + .1)); c = c.map((v, k) => v + ([.46, .38, .2][k] - v) * brown * .5);
      if (z < 40 && z > CREST - 60 && tx < 1.4) c = [.36, .31, .24]; else if (z < 40 && z > CREST - 60 && tx < 2.2) c = c.map((v, k) => (v + [.36, .31, .24][k]) / 2);
      col.set(c, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const T = moorTex(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .97, map: T.map, normalMap: T.normalMap, normalScale: new THREE.Vector2(.8, .8) })); m.receiveShadow = true; group.add(m); }
  // the track: a worn ribbon 1.8 m wide from the near ground to over the pass, two ruts and a grass crown, laid 4 cm over the land
  { const pos = [], col = [], uv = [], idx = [], z0 = 60, z1 = CREST - 70, n = 420, half = .9;
    for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n, x = trackX(z), dx = (trackX(z + .5) - trackX(z - .5)), l = Math.hypot(dx, 1), sx = 1 / l, sz = -dx / l;
      for (let k = 0; k <= 4; k++) { const u = k / 4 - .5, w = u * 2 * half * (1.15 + .25 * fbm(z / 7, k, 2)), X = x + sx * w, Z = z + sz * w; pos.push(X, landH(X, Z) + .1 + (k === 2 ? .03 : 0), Z); uv.push(u * 2 * half / 4, z / 4);
        const rut = k === 1 || k === 3, e = k === 0 || k === 4; col.push(...(e ? [.36, .38, .2] : rut ? [.44, .36, .26] : [.38, .38, .22])); } }
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 5 + k, b = a + 5; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    const T = moorTex(), tm = new THREE.MeshStandardMaterial({ vertexColors: true, map: T.map, normalMap: T.normalMap, roughness: .98, color: new THREE.Color(1.05, .98, .9), polygonOffset: true, polygonOffsetFactor: -2 });
    const m = new THREE.Mesh(g, tm); m.receiveShadow = true; group.add(m); }
  // the stacks
  const R = stream('ridge:stone:' + mode), scale = mode === 'drawn' ? 1.6 : mode === 'split' ? 1 : .5;
  for (const [x, z, hk, rk, key] of L) {
    const r = stream('ridge:stack:' + key), gy = ground(x, z) - .6;
    if (mode === 'worn') { // a tor: three to six slabs, each a little off the one below, smaller up the stack; clitter round its foot
      const H = 4 + 10 * hk, n = 2 + Math.floor(r() * 4), w = 3.2 + 3 * rk; let y = gy, ox = 0, oz = 0;
      for (let k = 0; k < n; k++) { const th = H / n * (.6 + .8 * r()), sc = 1 - .45 * k / n, s = slab(w * sc * (.6 + .6 * r()), th * .55, w * sc * (.5 + .5 * r()), r() * 50);
        s.rotateZ((r() - .5) * .25); s.rotateX((r() - .5) * .25); s.rotateY(r() * 6.3); s.translate(x + ox, y + th * .5, z + oz); G.stone.push(paint(worldUV(s, .14), ground)); y += th * .9; ox += (r() - .5) * 1.8; oz += (r() - .5) * 1.8; }
      tallest = Math.max(tallest, y - gy); spires++;
      for (let k = 0; k < 5 + Math.floor(r() * 6); k++) { const a = r() * 6.3, d = w * (1 + r() * 1.8), bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d, s = slab(.4 + r() * 1.1, .3 + r() * .5, .4 + r() * .9, r() * 50);
        s.rotateY(r() * 6.3); s.translate(bx, ground(bx, bz) + .1, bz); G.stone.push(paint(worldUV(s, .14), ground)); }
      continue; }
    // B and C: a stack of one to four columns standing together as one block split along its height (OG-099's crowded spires), each
    // column a run of prisms: every cut a plane leaning down to the north-east by 22 to 38 degrees, each piece slid 0.3 to 1.6 m down its
    // cut, and the whole column leaning 2 to 7 degrees the same way (none for the hero, whose gap must read clean)
    let H = (10 + 16 * hk) * (mode === 'drawn' ? 1.6 : 1); if (key === 'spanW' || key === 'spanE') H = mode === 'drawn' ? 42 - (key === 'spanE' ? 3 : 0) : H;
    const rad = (2.2 + 2.2 * rk) * (mode === 'drawn' ? 1.35 : 1) * (key.startsWith('span') && mode === 'drawn' ? 1.3 : 1);
    const nc = key === 'hero' ? 2 : 1 + Math.floor(r() * 4), axis = new THREE.Vector3(-CUT.y, 0, CUT.x);
    for (let c = 0; c < nc; c++) { const a0 = key === 'hero' ? Math.PI * .92 + .2 * r() : r() * 6.28, cx = c ? x + Math.cos(a0) * rad * (.9 + .5 * r()) : x, cz = c ? z + Math.sin(a0) * rad * (.9 + .5 * r()) : z, cH = c ? H * (.35 + .5 * r()) : H, cr = c ? rad * (.5 + .3 * r()) : rad;
      const cg = ground(cx, cz) - .6, P0 = poly(cr, 5 + Math.floor(r() * 3), r), n = 2 + Math.floor(r() * 3) + (cH > 24 ? 1 : 0), cuts = []; for (let k = 1; k < n; k++) cuts.push(cH * (k / n + (r() - .5) * .12));
      const heroGap = key === 'hero' && !c && mode !== 'worn'; if (heroGap) cuts[0] = 2.15; /* the stump's head 1.55 m over the land (cg is 0.6 under it) */
      const lean = key === 'hero' && !c ? 0 : (2 + 5 * r()) * Math.PI / 180, rot = new THREE.Matrix4().makeRotationAxis(axis, lean);
      let y0 = cg, b = [0, 0], shift = [0, 0], scaleAcc = 1;
      for (let k = 0; k < n; k++) { const last = k === n - 1, ang = (heroGap && k === 0 ? 0 : 22 + 16 * r()) * Math.PI / 180, sl = Math.tan(ang), tl = Math.tan(.9 + .3 * r()), t = last ? [-CUT.x * tl, -CUT.y * tl] : [-CUT.x * sl, -CUT.y * sl];
        const y1 = last ? cg + cH : cg + cuts[k], tap = last ? .5 + .2 * r() : .86 + .07 * r(), Pk = P0.map(([px, pz]) => [px * scaleAcc + shift[0], pz * scaleAcc + shift[1]]);
        // the gap (B and C): above the hero's first cut, level at 1.55 m, the whole spire stands 0.3 m clear of its stump: the moor seen through at eye height
        const lift = heroGap && k === 1 ? .3 : 0; if (lift) gap = lift;
        const g = prism(Pk, y0 + lift, b, y1, t, tap); g.translate(0, -cg, 0); g.applyMatrix4(rot); g.translate(cx, cg, cz);
        G.stone.push(paint(worldUV(g, .12), ground, { fresh: true }));
        // the piece above takes this one's head plane as its foot, a little smaller (the cut's lip shows as a step), slid down it
        const slide = heroGap && k === 0 ? 0 : .3 + 1.3 * r(); shift = [shift[0] * tap + CUT.x * slide, shift[1] * tap + CUT.y * slide]; scaleAcc *= tap * (.97 + .03 * r()); y0 = y1 + lift; b = t; }
    }
    tallest = Math.max(tallest, H); spires++;
    // fallen prisms at the foot, lying along the cut's fall line, half sunk; one in three makes a step up (0.6 to 1.4 m)
    const nf = 2 + Math.floor(r() * 3);
    for (let k = 0; k < nf; k++) { const len = 2 + r() * 5 * (mode === 'drawn' ? 1.4 : 1), rr = rad * (.35 + .3 * r()), Pf = poly(rr, 5 + Math.floor(r() * 2), r), g = prism(Pf, -len / 2, [0, 0], len / 2, [CUT.x * .5, CUT.y * .5], .92);
      g.rotateX(Math.PI / 2 - .12 * r()); g.rotateY(Math.atan2(CUT.x, CUT.y) + (r() - .5) * 1.2); const d = rad + 1 + r() * rad * 1.4, a = Math.atan2(CUT.y, CUT.x) + (r() - .5) * 2, fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d;
      g.translate(fx, ground(fx, fz) + rr * .25, fz); G.stone.push(paint(worldUV(g, .12), ground, { fresh: true })); }
    // scree: small cut pieces round the foot
    for (let k = 0; k < 8 + Math.floor(r() * 8); k++) { const rr = .25 + r() * .7, Pf = poly(rr, 4 + Math.floor(r() * 3), r), h = rr * (.5 + r()), g = prism(Pf, 0, [0, 0], h, [(r() - .5) * .8, (r() - .5) * .8], .85);
      const a = r() * 6.3, d = rad * (.9 + r() * 2.2), fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d; g.rotateY(r() * 6.3); g.translate(fx, ground(fx, fz) - .1, fz); G.stone.push(paint(worldUV(g, .2), ground, { fresh: true })); }
  }
  // C: the span, a beam of the ridge's own stone between the two tallest, 31 m over the pass at its crown, flat on its back (a way across)
  if (mode === 'drawn') { const W = L[1], E = L[2], a = new THREE.Vector3(W[0] + 4, ground(W[0], W[1]) + 26, W[1]), e = new THREE.Vector3(E[0] - 4, ground(E[0], E[1]) + 24, E[1]);
    const mid = a.clone().lerp(e, .5); mid.y = Math.max(a.y, e.y) + 6; const curve = new THREE.QuadraticBezierCurve3(a, mid, e), segs = 36, rs = stream('ridge:span');
    let len = 0; { let p = curve.getPoint(0); for (let i = 1; i <= 40; i++) { const q = curve.getPoint(i / 40); len += p.distanceTo(q); p = q; } }
    const ringAt = t => { const p = curve.getPoint(t), d = curve.getTangent(t), sv = new THREE.Vector3(-d.z, 0, d.x).normalize(), up = new THREE.Vector3(0, 1, 0), e = Math.pow(Math.abs(t - .5) * 2, 2);
      const thick = 5.2 + 8 * e + 1.4 * fbm(t * 6, 1.3, 2), wide = 5.5 + 4 * e + 1.2 * fbm(t * 5, 4.1, 2), lip = .5 * fbm(t * 9, 7.7, 2);
      return [[-wide / 2, -thick], [-wide * .2, -thick - .6 - lip], [wide / 2, -thick + .4], [wide / 2 + .4 * lip, -.1], [wide * .2, .25], [-wide / 2 - .3 * lip, 0]].map(([u, v]) => p.clone().addScaledVector(sv, u).addScaledVector(up, v)); };
    const rings = []; for (let i = 0; i <= segs; i++) rings.push(ringAt(i / segs));
    { const pos = [], m = rings[0].length; for (let i = 0; i < segs; i++) { const A = rings[i], B2 = rings[i + 1]; for (let j = 0; j < m; j++) { const jj = (j + 1) % m; pos.push(...A[j].toArray(), ...B2[jj].toArray(), ...A[jj].toArray(), ...A[j].toArray(), ...B2[j].toArray(), ...B2[jj].toArray()); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); G.stone.push(paint(worldUV(g, .12), ground, { fresh: true })); }
    span = { len: Math.round(len), top: Math.round(mid.y * .5 + Math.max(a.y, e.y) * .5 - ground(0, CREST)) }; }
  const M = rockMat(); let tris = 0, draws = 0;
  { const clean = G.stone.map(g => { for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) g.deleteAttribute(a); return g.index ? g.toNonIndexed() : g; });
    const g = mergeGeometries(clean, false), m = new THREE.Mesh(g, M); m.castShadow = m.receiveShadow = true; group.add(m); tris += g.attributes.position.count / 3; draws++; }
  // the ruin on the pass: the gate kit's arch at 0.7 (12.6 m to its point), broken as a ruin is (gatekit's 'broken' with `ruin`: what
  // came loose lies fallen, the script dead); the same in every mode
  { const arch = gatePiece('arch', { cond: 'broken', ruin: true, cut: true, school: 'cloch', key: 'ridge:arch' }); arch.scale.setScalar(.7); const ax = trackX(CREST) + 2, az = CREST + 2;
    arch.position.set(ax, ground(ax, az) - .3, az); arch.rotation.y = .12; group.add(arch); arch.traverse(m => { if (m.isMesh) { tris += m.geometry.attributes.position.count / 3; draws++; } }); }
  // a few rowans and thorns in the lee of the stacks and down the track; the trees' kit at 0.55 to 0.8
  { const T = treeKit(new THREE.Vector3(-.5, .42, .62).normalize()), list = [], rt = stream('ridge:trees');
    for (let i = 0; i < 90; i++) { const x = (rt() - .5) * 700, z = 30 - rt() * 330; if (Math.abs(x - trackX(z)) < 30 || (z > -20 && Math.abs(x) < 80)) continue; if (L.some(s => Math.hypot(s[0] - x, s[1] - z) < 10)) continue; if (list.length >= 26) break;
      list.push([x, ground(x, z), z, .5 + .3 * rt(), rt() * 6.3, new THREE.Color(.85 + .1 * rt(), .95, .55 + .15 * rt()), rt() < .5 ? 0 : 1]); }
    T.plant(group, list); group.userData.trees = list.length; }
  const tk = { x: trackX(-30), z: -30 };
  return { group, ground, tris: Math.round(tris), draws, spires, tallest: Math.round(tallest * 10) / 10, span, gap, mode,
    stand: { track: { x: tk.x, z: tk.z, ry: Math.PI * .85 }, foot: { x: 8.5, z: -48, ry: -.6 }, crest: { x: trackX(CREST + 8) - 1.5, z: CREST + 8, ry: Math.PI } },
    view: {
      wide: [ -10, ground(-10, 45) + 2.2, 45, 0, 24, -140 ],
      track: [ trackX(-14) - 3, ground(trackX(-14) - 3, -14) + 1.65, -14, 10, ground(10, -80) + 8, -80 ],
      gap: [ 2, ground(15, -52) + 1.68, -34, 15, ground(15, -52) + 1.68, -52 ],
      crest: [ trackX(CREST + 60), ground(trackX(CREST + 60), CREST + 60) + 1.7, CREST + 60, 0, ground(0, CREST) + (mode === 'drawn' ? 24 : 9), CREST - 20 ],
      far: [ -260, ground(-260, 330) + 30, 330, 0, 10, -230 ],
    } };
}
