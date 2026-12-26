/* global THREE */
/* The Vault of the Tide: the deep, its stone (Session 3656). A round basin 44 across and 20 under the hall's floor, bare, a stair down its
   wall and a low wall round its rim, so that the way down is plain and the edge is not walked off. What is walked on is the plan's
   ground and is not changed here. The basin's stone has a water height of its own (`DEEP_U.uTide`), for once the great bell has been
   rung its water is not the hall's. */
import { lambert } from '../render/shared.js';
import { glowMesher, glowMesh } from './glow.js';
import { T } from './ironhaven-vault-plan.js';
import { VAULT_U, PARS, WETTED, LIGHTED, mesher, bay, PALE, PALE2, DARK, DEEP, BRONZE } from './ironhaven-vault-stone.js';

const PI = Math.PI, TAU = PI * 2, D = T.deep, FLOOR = T.FLOOR, W = D.ramp, BED = D.y;
/* where the carving stands and its chest, at the wall over against the stair's foot; the ice that shuts them off while the creature
   lives; and the grate the water comes by */
export const AT = { carving: PI * 0.5, chest: PI * 0.437, half: 0.075 * PI, face: 18.7, tall: 7.2, grate: PI * 0.8 };
export const spot = (a, r) => [D.x + r * Math.sin(a), D.z - r * Math.cos(a)];
export const DEEP_U = { uTide: { value: T.OUT }, uRun: { value: 0 }, uBoss: { value: new THREE.Vector4(0, -40, 0, 0) } };
const c3 = (a, r, y) => { const [x, z] = spot(a, r); return [x, y, z]; };

let stone = null;
export function deepStone() {
  if (stone) return stone;
  return (stone = lambert({ vertexColors: true, side: THREE.DoubleSide }, {
    key: 'vault-deep', uniforms: { ...VAULT_U, ...DEEP_U },
    vpars: 'attribute vec2 aSurf; varying vec2 vSurf; varying vec3 vWN;', vnormal: 'vSurf = aSurf; vWN = normal;', fpars: PARS + ' uniform vec4 uBoss;',
    fcolor: /* glsl */`{
      vec3 nn = normalize(vWN) * (gl_FrontFacing ? 1.0 : -1.0), wp = vWPos; float up = abs(nn.y); vec2 o = wp.xz - vec2(${D.x.toFixed(1)}, ${D.z.toFixed(1)}); float rad = length(o), ang = atan(o.x, -o.y);
      vec2 uv = up > 0.6 ? wp.xz : vec2(ang * 21.0, wp.y);
      float n1 = texture2D(noiseTex, uv * 0.021).r, n2 = texture2D(noiseTex, uv * 0.17).g, n3 = texture2D(noiseTex, uv * 0.9).b;
      if (vSurf.x > 0.5) {   /* the floor is laid in rings about its middle, the wall in courses */
        vec2 q; if (up > 0.6) { float ring = floor(rad / 2.2), many = max(6.0, floor(ring * 5.2 + 3.0)); q = vec2((ang / 6.28318 + 0.5) * many + ring * 0.37, rad / 2.2); } else { q = uv / vec2(3.1, 1.45); q.x += floor(q.y) * 0.43; }
        vec2 f = fract(q), cell = floor(q); float tone = texture2D(noiseTex, cell * 0.0731 + 0.37).a; vec2 px = vec2(length(vec2(dFdx(rad), dFdy(rad))) + 0.001) ; float w = max(0.014, (up > 0.6 ? px.x / 2.2 : max(fwidth(uv.x) / 3.1, fwidth(uv.y) / 1.45)) * 0.9), k = clamp(0.024 / w, 0.25, 1.0);
        float joint = smoothstep(0.0, w, f.x) * smoothstep(1.0, 1.0 - w, f.x) * smoothstep(0.0, w * 1.6, f.y) * smoothstep(1.0, 1.0 - w * 1.6, f.y);
        diffuseColor.rgb *= (0.8 + 0.34 * tone) * mix(1.0 - 0.6 * k, 1.0, joint);
      }
      diffuseColor.rgb *= (0.84 + 0.2 * n1 + 0.1 * n3); float over = wp.y - uTide;
      ${WETTED}
    }`,
    flight: `{${LIGHTED}}{ vec3 q = vWPos - uBoss.xyz; float d2 = dot(q, q), nl = max(dot(normalize(vWN) * (gl_FrontFacing ? 1.0 : -1.0), -q / sqrt(max(d2, 0.01))), 0.0); outgoingLight += diffuseColor.rgb * vec3(0.1, 0.62, 0.95) * uBoss.w * (0.25 + 0.75 * nl) * 2.4 / (1.0 + d2 / 34.0); }`,   /* the creature's own light on the wall */
  }));
}
const walls = [];   /* the solid of the ice, put out of the way when it goes */
export const iceShut = (on) => { for (const w of walls) w.dead = !on; };

export function basin(k) {
  const M = mesher(3656), Z = k.zone, dy = FLOOR - BED, n = 56, rampY = (s) => FLOOR - dy * Math.min(1, s / W.run);
  /* the wall: a tall ring of blind arches from the floor, a plain band, and a second smaller ring over it; the stair's wall is plain */
  const S0 = W.a - TAU, S1 = S0 + W.run / 20, map = (u, y, d) => c3(u / D.r, D.r + d, y), many = 18, wide = TAU * D.r / many;
  for (let i = 0; i < many; i++) { const u0 = S1 * D.r + (TAU - (S1 - S0)) * D.r * i / many, u1 = S1 * D.r + (TAU - (S1 - S0)) * D.r * (i + 1) / many, c = (u0 + u1) / 2, hw = (u1 - u0) / 2 - 0.75; bay(M, map, u0, u1, BED - 0.2, -6.4, { c, hw, sill: BED - 0.2, spring: -10.4, deep: 0.7 }, PALE2); bay(M, map, u0, u1, -5.4, FLOOR, { c, hw: hw * 0.72, sill: -4.4, spring: 0, deep: 0.5 }, PALE); }
  void wide; M.ink(DARK, 1, 0.05); for (let i = 0; i < 26; i++) { const a = S0 + (S1 - S0) * i / 26, b = S0 + (S1 - S0) * (i + 1) / 26; M.quad(c3(a, D.r, BED), c3(b, D.r, BED), c3(b, D.r, FLOOR), c3(a, D.r, FLOOR), 0.7, 0.7, 1, 1); }
  for (const [y0, y1, o] of [[-6.4, -5.4, 0.12], [BED, BED + 0.5, 0.14]]) for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, b = (i + 1) / 72 * TAU, r = D.r - o; M.ink(PALE, 0, 0.05); M.quad(c3(a, r, y0), c3(b, r, y0), c3(b, r, y1), c3(a, r, y1)); const up = y1 + 0.16; M.quad(c3(a, r, y1), c3(b, r, y1), c3(b, D.r, up), c3(a, D.r, up)); }
  /* the floor */
  M.ink(PALE2, 1, 0.03); for (let i = 0; i < 72; i++) M.tri(c3(i / 72 * TAU, D.r + 0.7, BED), [D.x, BED, D.z], c3((i + 1) / 72 * TAU, D.r + 0.7, BED));
  /* the stair: each tread, its riser, the wall under it, and a kerb on its open side that a foot does not cross */
  for (let i = 0; i < n; i++) {
    const s0 = W.run * i / n, s1 = W.run * (i + 1) / n, a = W.a + s0 / 20, b = W.a + s1 / 20, h = dy / n, y = FLOOR - h * i - h * 0.25, r = W.r0;
    M.ink(PALE2, 0, 0.09); M.quad(c3(a, r, y), c3(b, r, y), c3(b, D.r, y), c3(a, D.r, y)); M.quad(c3(b, D.r, y - h), c3(b, r, y - h), c3(b, r, y), c3(b, D.r, y), 0.55, 0.55, 0.9, 0.9);
    M.ink(DARK, 1, 0.05); M.quad(c3(b, r, BED), c3(a, r, BED), c3(a, r, y), c3(b, r, y), 0.6, 0.6, 1, 1);
    if (rampY(s1) > BED + 0.9) { const t = y + 0.62, r2 = r + 0.34; M.ink(PALE, 0, 0.04); M.quad(c3(b, r, y - h), c3(a, r, y - h), c3(a, r, t), c3(b, r, t - h)); M.quad(c3(a, r2, y - h), c3(b, r2, y - h), c3(b, r2, t - h), c3(a, r2, t)); M.quad(c3(a, r, t), c3(a, r2, t), c3(b, r2, t - h), c3(b, r, t - h)); }
  }
  for (let i = 0; i < 28; i++) { const s = W.run * (i + 0.5) / 28, y = rampY(s); if (y < BED + 0.9) continue; const a = W.a + s / 20, [x, z] = spot(a, W.r0 + 0.12); Z.box(x, z, W.r0 * W.run / 20 / 56 + 0.06, 0.2, -a, BED - 1, y + 0.75); }
  /* the stair's back, where it begins, and the low wall round the rim, open at the stair's head */
  { const a = W.a - 0.008, [x, z] = spot(a, (W.r0 + D.r) / 2); M.ink(PALE, 1, 0.04); M.box(x, (BED + FLOOR + 0.9) / 2, z, (D.r - W.r0) / 2 + 0.1, (FLOOR + 0.9 - BED) / 2, 0.16, -a); Z.box(x, z, (D.r - W.r0) / 2 + 0.1, 0.22, -a, BED - 1, FLOOR + 0.9); }
  const gap0 = W.a, gap1 = W.a + 3.9 / 20, posts = 60; M.ink(PALE, 0, 0.05);
  for (let i = 0; i < posts; i++) { const a = gap1 + (TAU - (gap1 - gap0)) * (i + 0.5) / posts, w = (TAU - (gap1 - gap0)) * 22.4 / posts / 2, [x, z] = spot(a, 22.36); M.box(x, FLOOR + 0.42, z, w + 0.02, 0.42, 0.26, -a); M.box(x, FLOOR + 0.9, z, w + 0.03, 0.07, 0.36, -a); Z.box(x, z, w + 0.04, 0.3, -a, FLOOR - 0.5, FLOOR + 0.95); }
  for (const a of [gap0 - 0.012, gap1 + 0.012]) { const [x, z] = spot(a, 22.4); M.box(x, FLOOR + 0.8, z, 0.42, 0.8, 0.42, -a); M.box(x, FLOOR + 1.68, z, 0.52, 0.09, 0.52, -a); M.drum(x, FLOOR + 1.77, z, 0.3, 0.06, 0.5, 8); Z.box(x, z, 0.44, 0.44, -a, FLOOR - 0.5, FLOOR + 2.1); }
  /* the grate the last of the water goes by, and comes by */
  { const a = AT.grate; M.ink(DEEP, 0, 0.04); const [x, z] = spot(a, 21.92); M.box(x, -12.4, z, 2.6, 2.6, 0.06, -a, 1); M.ink(0x2c3634, 0, 0.04); const [bx, bz] = spot(a, 21.72); for (let i = -4; i <= 4; i++) M.box(bx + Math.cos(a) * i * 0.6, -12.4, bz + Math.sin(a) * i * 0.6, 0.09, 2.6, 0.09, -a, 1); for (const y of [-1.5, 0, 1.5]) M.box(bx, -12.4 + y, bz, 2.6, 0.09, 0.11, -a, 1); }
  carving(M, Z, k);
  const m = k.mesh(M, 'deep'); m.material = deepStone(); ice(k); return m;
}
/* THE LAST CARVING: a slab let into the wall between two piers. A round of water with rings going out from its middle, and three small
   figures standing in it to the waist, their hands on one another's shoulders: no word, and nothing of whose they are */
function carving(M, Z, k) {
  const a = AT.carving, u = (x) => a + x / 21.4, put = (x, y, d) => c3(u(x), 21.75 - d, y), B = BED;
  M.ink(PALE, 0, 0.04); for (const s of [-1, 1]) { const b = a + s * AT.half, r = (AT.face + D.r) / 2, [x, z] = spot(b, r); M.box(x, B + AT.tall / 2, z, (D.r - AT.face) / 2 + 0.1, AT.tall / 2, 0.5, PI / 2 - b, 0.8); M.box(x, B + AT.tall + 0.15, z, (D.r - AT.face) / 2 + 0.2, 0.18, 0.64, PI / 2 - b); Z.box(x, z, (D.r - AT.face) / 2 + 0.15, 0.55, PI / 2 - b, B - 1, B + AT.tall + 0.33); }
  /* the slab and its sill */
  const [sx, sz] = spot(a, 21.86); M.ink(0xc2cabd, 0, 0.02); M.box(sx, B + 3.1, sz, 2.7, 2.7, 0.16, -a, 1); M.ink(PALE, 0, 0.03); M.box(sx, B + 0.3, sz, 3.1, 0.3, 0.5, -a, 1);
  /* the rings are cut clean through to the gate's own light, and are all the light there is on it */
  const W = glowMesher(3657), g = (r, t, y) => put(Math.cos(t) * r, B + 2.45 + Math.sin(t) * r * 0.4 + y, 0.06);
  for (let j = 0; j < 6; j++) { const r = 0.62 + j * 0.38, n = 40, w = 0.05 - j * 0.004; W.glow(0.62 - j * 0.075); for (let i = 0; i < n; i++) { const t = i / n * TAU, v = (i + 1) / n * TAU; W.quad(g(r + w, t, 0), g(r + w, v, 0), g(r - w, v, 0), g(r - w, t, 0)); } }
  /* a shape stood out from the slab: its outline, and how far */
  const shape = (pts, d) => { let mx = 0, my = 0; for (const q of pts) { mx += q[0] / pts.length; my += q[1] / pts.length; } pts.forEach((q, i) => { const e = pts[(i + 1) % pts.length]; const m = (v) => [mx + (v[0] - mx) * 0.86, my + (v[1] - my) * 0.93], qi = m(q), ei = m(e); M.tri(put(mx, my, d), put(qi[0], qi[1], d), put(ei[0], ei[1], d)); M.quad(put(q[0], q[1], 0.05), put(e[0], e[1], 0.05), put(ei[0], ei[1], d), put(qi[0], qi[1], d), 0.55, 0.55, 0.9, 0.9); }); };
  M.ink(0xd2d8cb, 0, 0.02);
  for (const [x, h, lean] of [[-0.8, 1.16, 0.05], [0, 1.36, 0], [0.8, 1.06, -0.05]]) {
    const y = B + 2.5, X = (u, v) => [x + u + lean * v, y + v * h]; shape([X(-0.27, 0), X(0.27, 0), X(0.24, 0.35), X(0.28, 0.72), X(0.21, 0.84), X(0.08, 0.9), X(-0.08, 0.9), X(-0.21, 0.84), X(-0.28, 0.72), X(-0.24, 0.35)], 0.2);
    shape(Array.from({ length: 10 }, (_, i) => { const t = i / 10 * TAU; return [x + lean * 1.1 + Math.cos(t) * 0.125, y + h * 0.9 + 0.17 + Math.sin(t) * 0.16]; }), 0.24);
    if (x < 0.5) { const y0 = y + h * 0.74, y1 = y + (x < -0.5 ? 1.36 : 1.06) * 0.78; shape([[x + 0.2, y0 - 0.09], [x + 0.6, y1 - 0.06], [x + 0.62, y1 + 0.07], [x + 0.2, y0 + 0.08]], 0.27); }
  }
  /* the same rings, small, on a plate of bronze on the landing's east rail by the great bell: they shine there, and one who goes over to
     look is standing where the last pool can be seen to its floor. It says nothing */
  const [, X1] = T.landing.near, px = X1 - 0.2, py = T.bridge.y + 1.13, pz = -57.1, tl = 0.6, on = (s, t, d) => [px - Math.cos(tl) * t - Math.sin(tl) * d, py + Math.sin(tl) * -t + Math.cos(tl) * d, pz + s];
  M.ink(BRONZE, 0, 0.05); const E = [[-0.62, -0.3], [0.62, -0.3], [0.62, 0.3], [-0.62, 0.3]]; M.quad(...E.map(([a_, b_]) => on(a_, b_, 0.05))); M.quad(...[...E].reverse().map(([a_, b_]) => on(a_, b_, -0.03)));
  E.forEach((e, i) => { const f = E[(i + 1) % 4]; M.quad(on(e[0], e[1], -0.03), on(f[0], f[1], -0.03), on(f[0], f[1], 0.05), on(e[0], e[1], 0.05)); }); for (const e of [-0.42, 0.42]) M.box(px, py - 0.12, pz + e, 0.05, 0.12, 0.05);
  for (let j = 0; j < 4; j++) { const r = 0.1 + j * 0.13, w = 0.016; W.glow(0.9 - j * 0.12); for (let i = 0; i < 28; i++) { const t = i / 28 * TAU, v = (i + 1) / 28 * TAU, e = (R_, q) => on(Math.cos(q) * R_, Math.sin(q) * R_ * 0.5, 0.06); W.quad(e(r - w, t), e(r - w, v), e(r + w, v), e(r + w, t)); W.quad(e(r + w, t), e(r + w, v), e(r - w, v), e(r - w, t)); } }
  k.group.add(glowMesh(W, 'vault:last-carving', 'water'));
}
let sheet = null;
/* THE ICE before it: a curtain of the creature's own, that goes when it does */
function ice(k) {
  const g = new THREE.IcosahedronGeometry(1, 0).toNonIndexed(), P = g.attributes.position, p = [], nor = [], col = []; const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], e1 = new THREE.Vector3(), e2 = new THREE.Vector3(); let seed = 7; const R = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 34; i++) { const s = (i + 0.5) / 34 * 2 - 1, a = AT.carving + s * AT.half * 0.94, r = AT.face + 0.35 + R() * 0.7, [x, z] = spot(a, r), h = 2.2 + R() * 1.6 + 1.2 * (1 - s * s), w = 0.34 + R() * 0.22, lean = (R() - 0.5) * 0.35, turn = R() * 6;
    for (let t = 0; t < P.count; t += 3) { for (let j = 0; j < 3; j++) { const X = P.getX(t + j) * w, Y = P.getY(t + j) * h, Z_ = P.getZ(t + j) * w, c = Math.cos(turn), q = Math.sin(turn); v[j].set(x + X * c - Z_ * q + Y * lean * Math.cos(a), BED + h * 0.82 + Y, z + X * q + Z_ * c + Y * lean * Math.sin(a)); } e1.subVectors(v[1], v[0]).cross(e2.subVectors(v[2], v[0])).normalize(); const b = 0.75 + R() * 0.3; for (const q of v) { p.push(q.x, q.y, q.z); nor.push(e1.x, e1.y, e1.z); col.push(0.42 * b, 0.6 * b, 0.68 * b); } } }
  const G_ = new THREE.BufferGeometry(); G_.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G_.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G_.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  sheet = new THREE.Mesh(G_, lambert({ vertexColors: true, transparent: true, opacity: 0.86 }, { key: 'vault-ice', fpars: 'uniform float uShown;', uniforms: { uShown: ICE_U.shown }, flight: '{ vec3 V = normalize(cameraPosition - vWPos), N = normalize(cross(dFdx(vWPos), dFdy(vWPos))); float f = pow(max(1.0 - abs(dot(V, N)), 0.0), 2.5); float hgt = clamp((vWPos.y + 16.0) / 6.0, 0.0, 1.0); outgoingLight = outgoingLight * mix(0.3, 0.12, hgt) + vec3(0.002, 0.012, 0.018) + vec3(0.05, 0.17, 0.22) * f * mix(0.3, 0.8, hgt);   /* duller than the creature, or its back is lost against it */ diffuseColor.a = uShown * mix(0.9, 0.6 + 0.35 * f, hgt); }' }));
  sheet.name = 'vault:ice'; sheet.matrixAutoUpdate = false; sheet.renderOrder = 1; k.group.add(sheet); walls.length = 0;
  for (let i = 0; i < 5; i++) { const a = AT.carving + ((i + 0.5) / 5 * 2 - 1) * AT.half, [x, z] = spot(a, AT.face + 0.7); walls.push(k.zone.box(x, z, AT.half * 19.4 / 5 + 0.1, 0.45, -a, BED - 1, BED + 6.5)); }
}
export const ICE_U = { shown: { value: 1 } };
export function showIce(q) { ICE_U.shown.value = q; if (sheet) sheet.visible = q > 0.02; }
