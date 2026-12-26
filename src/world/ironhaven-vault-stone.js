/* global THREE */
/* The Vault of the Tide: the shell, plain, drawn and made solid part by part (Session 3619). Large pale blocks over dark, a round-headed
   arch where the plan has one, and nothing carved: each part is a later piece's to replace (`ironhaven-vault-parts.js`), and is a
   function of its own here under the name it is replaced by. The stone's own material knows the water: what lies under it goes
   into the dark, what it has left is dark and runs, and what it never reaches is dry. */
import { lambert } from '../render/shared.js';
import { rng } from '../core/util.js';
import { Mesher, SURF } from './kit.js';
import { T, RB, plates, arch as archOf, at, angle, ground, rimY, wayY, twinY, domeY, TWINS, RIM0, RIMR, RIM_LONG, rampS } from './ironhaven-vault-plan.js';

const PI = Math.PI, TAU = PI * 2, { R, FLOOR } = T;
const PALE = 0xa9b3a8, PALE2 = 0x98a49b, DARK = 0x5a6865, DEEP = 0x3f4b4b, BRONZE = 0x4f8a72;

/* the hall's light and water, as its stone and its sheet have them. `uTide`: the water's top; how long since it was still, how hard
   it is going (−1 out, 1 in); how wet what it left still runs. `uEye`: the light down through the eye */
export const VAULT_U = { uTide: { value: T.IN }, uMove: { value: 0 }, uRun: { value: 0 }, uDry: { value: 1 }, uEye: { value: new THREE.Vector4(0, 3, 14, 1) }, uRing: { value: 0 } };
let stone = null;
export function stoneMaterial() {
  if (stone) return stone;
  return (stone = lambert({ vertexColors: true, side: THREE.DoubleSide }, {   /* seen from both sides: the faces are laid along lines that bend either way */
    key: 'vault-stone', uniforms: VAULT_U,
    vpars: 'attribute vec2 aSurf; varying vec2 vSurf; varying vec3 vWN;', vnormal: 'vSurf = aSurf; vWN = normal;',
    fpars: `varying vec2 vSurf; varying vec3 vWN; uniform sampler2D noiseTex; uniform float uTide; uniform float uMove; uniform float uRun; uniform float uDry; uniform vec4 uEye; float vWetK; float vUnder; float vStreak;
    float n3k(float tide, vec3 wp){ return texture2D(noiseTex, vec2(atan(wp.x + 13.5, wp.z - 105.5) * 2.1, wp.y * 0.3 + tide * 0.06)).g; }`,
    fcolor: /* glsl */`{
      vec3 nn = normalize(vWN) * (gl_FrontFacing ? 1.0 : -1.0), wp = vWPos; float up = abs(nn.y);
      vec2 tg = length(nn.xz) > 0.01 ? normalize(vec2(-nn.z, nn.x)) : vec2(1.0, 0.0);
      float ang = atan(wp.x, -wp.z), rad = length(wp.xz), radial = step(0.985, abs(dot(normalize(wp.xz + 1e-4), normalize(nn.xz + 1e-4)))) * step(50.0, rad) * step(rad, 68.0);
      vec2 uv = up > 0.6 ? wp.xz : vec2(mix(dot(wp.xz, tg), ang * 62.0, radial), wp.y);
      float n1 = texture2D(noiseTex, uv * 0.021).r, n2 = texture2D(noiseTex, uv * 0.17).g, n3 = texture2D(noiseTex, uv * 0.9).b;
      if (vSurf.x > 0.5) {   /* laid in courses: great blocks, larger underfoot */
        vec2 sz = up > 0.6 ? vec2(3.2, 3.2) : vec2(3.4, 1.55); vec2 q = uv / sz; q.x += floor(q.y) * 0.43; vec2 f = fract(q), cell = floor(q);
        float tone = texture2D(noiseTex, cell * 0.0731 + 0.37).a, px = max(fwidth(q.x), fwidth(q.y)), w = max(0.012, px * 0.9), k = clamp(0.022 / w, 0.25, 1.0);
        float joint = smoothstep(0.0, w, f.x) * smoothstep(1.0, 1.0 - w, f.x) * smoothstep(0.0, w * 2.0, f.y) * smoothstep(1.0, 1.0 - w * 2.0, f.y);
        diffuseColor.rgb *= (0.82 + 0.3 * tone) * mix(1.0 - 0.55 * k, 1.0, joint);
      }
      diffuseColor.rgb *= (0.84 + 0.2 * n1 + 0.1 * n3);
      /* old water lines, over what it reaches: bands a hand high where it has stood */
      float over = wp.y - uTide, lines = smoothstep(0.62, 0.8, texture2D(noiseTex, vec2(wp.y * 0.11, 0.3)).r) * step(wp.y, 58.6) * (1.0 - step(0.6, up)); diffuseColor.rgb *= 1.0 - 0.16 * lines; if (length(wp.xz - vec2(-13.5, 105.5)) < 6.2) { float hb = abs(fract(wp.y / 5.8 + 0.06 * n1) - 0.5) * 5.8; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.48, 0.42), 0.55 * smoothstep(0.34, 0.1, hb) * (1.0 - step(0.6, up)) * step(wp.y, 57.0)); }   /* the well keeps pale rings of lime, one every storey, for the eye to count */
      /* below the tide’s height the stone is stained for good; and wet, for as long as it is */
      float reach = 1.0 - smoothstep(57.7, 58.5, wp.y); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.84, 0.78), reach * (0.55 + 0.45 * n2));
      vWetK = reach * uDry * step(0.0, over); vUnder = max(-over, 0.0);
      float fresh = exp(-max(over, 0.0) / 16.0); float run = reach * step(0.0, over) * uRun * mix(0.25, 1.0, fresh);
      float s1 = texture2D(noiseTex, vec2(uv.x * 0.33, wp.y * 0.018 + uTime * 0.16)).r, s2 = texture2D(noiseTex, vec2(uv.x * 0.9 + 0.3, wp.y * 0.045 + uTime * 0.41)).g;
      vStreak = (up > 0.6 ? 0.16 * smoothstep(0.5, 0.95, texture2D(noiseTex, uv * 0.13 + uTime * 0.02).g * 0.7 + 0.45 * texture2D(noiseTex, uv * 0.47 - uTime * 0.03).r) : smoothstep(0.52, 0.78, s1) * smoothstep(0.35, 0.75, s2)) * run;
      diffuseColor.rgb *= 1.0 - 0.52 * vWetK; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.62, 0.6), vStreak * 0.75);
    }`,
    flight: /* glsl */`{
      vec3 wp = vWPos, V = normalize(cameraPosition - wp), nn = normalize(vWN) * (gl_FrontFacing ? 1.0 : -1.0);
      /* the day through the eye lies in a round on what is under it, wider the further it has come */
      float dd = length(wp.xz - uEye.xy), rr = uEye.z + (90.0 - wp.y) * 0.09, pool = 1.0 - smoothstep(rr * 0.55, rr * 1.25, dd); float face = 0.35 + 0.65 * max(nn.y, 0.0);
      outgoingLight += diffuseColor.rgb * vec3(0.62, 0.95, 0.82) * pool * face * uEye.w * 1.5 * step(0.5, 90.5 - wp.y);
      /* and a lesser round over the pillar hall, in line with the passage, that never quite goes out: what is seen from the hall */
      float bd = length(wp.xz - vec2(${T.beacon.x.toFixed(2)}, ${T.beacon.z.toFixed(2)})); outgoingLight += diffuseColor.rgb * vec3(0.7, 1.05, 1.02) * exp(-bd * bd / 15.0) * step(wp.y, 13.05) * step(3.0, wp.y) * step(70.0, wp.z) * (0.4 + 0.6 * max(nn.y, 0.0)) * max(uEye.w, 0.4) * 2.6;
      /* the well has a round of the lake in its own roof: little of it comes down to the foot, and more the nearer you are carried */
      float wr = length(wp.xz - vec2(${T.well.x.toFixed(2)}, ${T.well.z.toFixed(2)})), shaft = (1.0 - smoothstep(5.75, 6.3, wr)) * step(wp.y, 68.1), wd = (68.0 - wp.y) / 15.0; outgoingLight += diffuseColor.rgb * vec3(0.5, 0.85, 0.92) * shaft * uEye.w * (0.07 + 1.25 / (1.0 + wd * wd * 2.2)) * (0.6 + 0.4 * max(nn.y, 0.0));
      /* and the wet line: where the water stood a moment ago, or stands now, the wall shines a hand's breadth or two over it */
      outgoingLight += vec3(0.055, 0.095, 0.1) * shaft * (1.0 - step(0.6, abs(nn.y))) * exp(-max(wp.y - uTide, 0.0) * 4.5) * step(uTide, wp.y) * (0.45 + 0.55 * n3k(uTide, wp)) * (0.25 + uEye.w * 0.75);
      float gl = pow(1.0 - max(dot(nn, V), 0.0), 4.0); outgoingLight += vec3(0.16, 0.24, 0.22) * gl * vWetK * (0.25 + uEye.w) + vec3(0.1, 0.14, 0.13) * vStreak * (0.3 + uEye.w);
      /* under the water: the red goes first, then all of it */
      vec3 gone = exp(-vUnder * vec3(0.3, 0.12, 0.13)); outgoingLight = outgoingLight * gone + vec3(0.002, 0.009, 0.0095) * (1.0 - gone) * (0.35 + uEye.w);
    }`,
  }));
}
/* a face two of whose corners meet (an arch's foot, a stair's end) is a triangle: as a face it has no side, and lights as a spark */
const same = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-3;
class Masons extends Mesher { quad(a, b, c, d, ka = 1, kb = 1, kc = 1, kd = 1, ...w) { if (same(a, d) || same(c, d)) return same(a, b) || same(b, c) ? this : this.tri(a, b, c, ka, kb, kc); if (same(a, b) || same(b, c)) return this.tri(a, c, d, ka, kc, kd); return super.quad(a, b, c, d, ka, kb, kc, kd, ...w); } }
export const mesher = (seed = 3619) => new Masons(seed);
export function meshOf(M, name, { cast = false } = {}) { if (!M.p.length) return null; const m = M.mesh('vault:' + name); m.material = stoneMaterial(); m.castShadow = cast; m.receiveShadow = true; return m; }

/* a wall seen from its open side, laid along a line that may bend: `map(u, y, d)` is the place u metres along, at height y and d metres
   back into the stone. A blind arch is a jamb, a round head and a dark back; one with `open` has no back */
const SEG = 7, BLIND = 0.4, BACK = R + T.inset + 0.1;   /* the arcades on the quay, the stairs and the landings are only cut into their faces, and closed: a body stops at the face (Session 3649) */
export function bay(M, map, u0, u1, y0, y1, arch, ink = PALE) {
  M.ink(ink, 1, 0.05); const q = (a, b, c, d) => M.quad(a, b, c, d);
  const flat = (a, b, lo, hi, d = 0) => { if (b - a < 0.02 || hi - lo < 0.02) return; const n = Math.max(1, Math.ceil((b - a) / 4)); for (let i = 0; i < n; i++) { const p = a + (b - a) * i / n, r = a + (b - a) * (i + 1) / n; q(map(p, lo, d), map(r, lo, d), map(r, hi, d), map(p, hi, d)); } };
  if (!arch) { flat(u0, u1, y0, y1); return; }
  const { c, hw, sill = y0, spring, deep = 1.3, open } = arch, L = c - hw, H = c + hw;
  flat(u0, L, y0, y1); flat(H, u1, y0, y1); flat(L, H, y0, sill);
  const pts = []; for (let i = 0; i <= SEG; i++) { const a = PI - PI * i / SEG; pts.push([c + Math.cos(a) * hw, spring + Math.sin(a) * hw]); }
  for (let i = 0; i < SEG; i++) { const [a, ya] = pts[i], [b, yb] = pts[i + 1]; q(map(a, ya, 0), map(b, yb, 0), map(b, y1, 0), map(a, y1, 0)); }
  M.ink(open ? PALE2 : DARK, 1, 0.05); const foot = 0.75;
  M.quad(map(L, sill, 0), map(L, spring, 0), map(L, spring, deep), map(L, sill, deep), 1, 1, foot, foot); M.quad(map(H, sill, deep), map(H, spring, deep), map(H, spring, 0), map(H, sill, 0), foot, foot, 1, 1);
  for (let i = 0; i < SEG; i++) { const [a, ya] = pts[i], [b, yb] = pts[i + 1]; M.quad(map(a, ya, deep), map(a, ya, 0), map(b, yb, 0), map(b, yb, deep), foot, 1, 1, foot); }
  if (sill > y0) M.quad(map(L, sill, 0), map(L, sill, deep), map(H, sill, deep), map(H, sill, 0));
  if (open) return;
  M.ink(DEEP, 1, 0.05); flat(L, H, sill, spring, deep); for (let i = 0; i < SEG; i++) { const [a, ya] = pts[i], [b, yb] = pts[i + 1]; q(map(a, spring, deep), map(b, spring, deep), map(b, yb, deep), map(a, ya, deep)); }
}
/* the wall's inside: u is metres round from angle a0 at radius r, seen from the middle; and a mass's outside, seen from the middle too */
const inside = (r, a0 = 0) => (u, y, d) => { const [x, z] = at(a0 + u / r, r + d); return [x, y, z]; };
const line = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l; return (u, y, d) => [x0 + ux * u - uz * d, y, z0 + uz * u + ux * d]; };   /* its back is on the right as one goes along… of (x, z): see `face` */
const face = (M, x0, z0, x1, z1, y0, y1, arch, ink) => bay(M, line(x0, z0, x1, z1), 0, Math.hypot(x1 - x0, z1 - z0), y0, y1, arch, ink);
/* a flat floor, up */
const slab = (M, x0, x1, z0, z1, y, ink = PALE2, k = 1) => { M.ink(ink, 1, 0.05); M.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], k, k, k, k); };
/* steps along an arc: the walked slope is `y(s)`; each tread stands a hair under it */
function treads(M, a0, dir, r0, r1, s0, s1, y, n) {
  M.ink(PALE2, 0, 0.06);
  for (let i = 0; i < n; i++) {
    const p = s0 + (s1 - s0) * i / n, q = s0 + (s1 - s0) * (i + 1) / n, h = Math.max(y(p + 1e-3), y(q - 1e-3)), l = Math.min(y(p + 1e-3), y(q - 1e-3)), ap = a0 + dir * p / RIMR, aq = a0 + dir * q / RIMR, top = (h + l) / 2 + (h - l) * 0.25;
    const A = at(ap, r0), B = at(ap, r1), C = at(aq, r1), D = at(aq, r0), V = (e, yy) => [e[0], yy, e[1]];
    if (dir > 0) M.quad(V(A, top), V(D, top), V(C, top), V(B, top)); else M.quad(V(A, top), V(B, top), V(C, top), V(D, top));
    if (h - l > 0.01) { const down = y(q - 1e-3) < y(p + 1e-3), e0 = down ? D : A, e1 = down ? C : B, lo = top - (h - l); if ((dir > 0) === down) M.quad(V(e0, lo), V(e1, lo), V(e1, top), V(e0, top), 0.6, 0.6, 1, 1); else M.quad(V(e1, lo), V(e0, lo), V(e0, top), V(e1, top), 0.6, 0.6, 1, 1); }
  }
}
/* steps down a straight way: from one end to the other, `ys` the height there */
function flight(M, x0, x1, z0, z1, y0, y1, n, ink = PALE2) {
  M.ink(ink, 0, 0.06); const dz = (z1 - z0) / n, dy = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { const a = z0 + dz * i, b = a + dz, t = Math.max(y0 + dy * i, y0 + dy * (i + 1)) - Math.abs(dy) * 0.25, lo = Math.min(a, b), hi = Math.max(a, b); M.quad([x0, t, hi], [x1, t, hi], [x1, t, lo], [x0, t, lo]); const e = dy < 0 ? b : a, l = t - Math.abs(dy); if ((dy < 0) === (dz > 0)) M.quad([x0, l, e], [x1, l, e], [x1, t, e], [x0, t, e], 0.6, 0.6, 1, 1); else M.quad([x1, l, e], [x0, l, e], [x0, t, e], [x1, t, e], 0.6, 0.6, 1, 1); }
}
const cut = (M, name, k, o) => { const m = meshOf(M, name, o); if (m) k.group.add(m); };

export const PARTS = {
  way(k) {
    const M = mesher(1), W = T.way, L = W.line, hw = W.hw, H = W.high;
    for (let i = 1; i < L.length; i++) {
      const [z0, y0] = L[i - 1], [z1, y1] = [Math.min(L[i][0], -R + 0.2), L[i][1]]; if (z1 <= z0) continue;
      if (y0 === y1) slab(M, -hw, hw, z0, z1, y0); else flight(M, -hw, hw, z0, z1, y0, y1, Math.round((y0 - y1) / 0.36));
      const spr = H - hw, n = 8; M.ink(PALE, 1, 0.05); const S = Math.max(1, Math.round((z1 - z0) / 5));
      for (let j = 0; j < S; j++) {
        const a = z0 + (z1 - z0) * j / S, b = z0 + (z1 - z0) * (j + 1) / S, ya = wayY(a), yb = wayY(b); M.ink(PALE, 1, 0.05);
        M.quad([-hw, ya, b], [-hw, ya - 0.6, a], [-hw, ya + spr, a], [-hw, yb + spr, b], 0.8, 0.8, 1, 1); M.quad([-hw, yb - 0.6, b], [-hw, ya, a], [-hw, ya, b], [-hw, yb, b]); M.quad([hw, ya - 0.6, a], [hw, yb - 0.6, b], [hw, yb + spr, b], [hw, ya + spr, a], 0.8, 0.8, 1, 1);
        for (let i2 = 0; i2 < n; i2++) { const p = PI * i2 / n, q = PI * (i2 + 1) / n, X = (t) => -Math.cos(t) * hw, Y = (t) => spr + Math.sin(t) * hw; M.quad([X(p), yb + Y(p), b], [X(p), ya + Y(p), a], [X(q), ya + Y(q), a], [X(q), yb + Y(q), b]); }
        /* a rib at each length, so that the slope is seen */
        M.ink(PALE2, 0, 0.05); for (const s of [-1, 1]) M.box(s * (hw - 0.12), ya + spr / 2, a, 0.14, spr / 2 + 0.3, 0.3); for (let i2 = 0; i2 < n; i2++) { const p = PI * (i2 + 0.5) / n; M.at(-Math.cos(p) * (hw - 0.1), ya + spr + Math.sin(p) * (hw - 0.1), a); M.m.multiply(new THREE.Matrix4().makeRotationZ(PI / 2 - p)); M.box(0, 0, 0, hw * PI / n / 2 + 0.05, 0.16, 0.3); M.at(0, 0, 0); }
      }
    }
    M.ink(DARK, 1, 0.05); M.quad([-hw, 106, L[0][0]], [hw, 106, L[0][0]], [hw, 115, L[0][0]], [-hw, 115, L[0][0]]); M.ink(BRONZE, 0, 0.05); for (const s of [-1, 1]) M.box(s * 1.35, 108.6, L[0][0] + 0.12, 1.28, 2.6, 0.12);
    cut(M, 'way', k);
  },
  wall(k) {   /* its arches are the plan's (`T.tiers`), and what of it is solid is in ironhaven-vault-solid.js */
    const M = mesher(2), C = TAU * R;
    T.tiers.forEach((q, t) => { for (let i = 0; i < q.n; i++) { const w = C / q.n, A = archOf(t, i), way = A !== q; bay(M, inside(R, (i + q.off) * w / R), -w / 2, w / 2, q.y0, q.y1, { c: 0, hw: A.hw, sill: A.sill, spring: A.spring, open: way, deep: way ? [1.6, 0, 0, i ? 1 : 0.4][t] : T.inset }); } });
    for (const p of plates()) { const [tx, tz] = [Math.cos(p.a), Math.sin(p.a)], c = (g, r, d) => [p.bx + tx * Math.cos(g) * r - Math.sin(p.a) * d, p.y + 1.55 + Math.sin(g) * r, p.bz + tz * Math.cos(g) * r + Math.cos(p.a) * d]; for (let i = 0; i < 12; i++) { const g = i / 12 * TAU, h = (i + 1) / 12 * TAU; M.ink(BRONZE, 0, 0.05); M.quad(c(g, 0.44, 0.05), c(h, 0.44, 0.05), c(h, 0.34, 0.12), c(g, 0.34, 0.12)); M.ink(0x5a8f76, 0, 0.05); M.tri(c(g, 0.34, 0.09), c(h, 0.34, 0.09), c(0, 0, 0.16)); } }
    M.ink(PALE, 0, 0.04); for (const [y0, y1, o] of T.bands) for (let i = 0; i < 96; i++) { const a = i / 96 * TAU, b = (i + 1) / 96 * TAU, p = at(a, R - o), q = at(b, R - o), P = at(a, R + 0.1), Q = at(b, R + 0.1); M.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]); M.quad([p[0], y1, p[1]], [q[0], y1, q[1]], [Q[0], y1, Q[1]], [P[0], y1, P[1]]); M.quad([q[0], y0, q[1]], [p[0], y0, p[1]], [P[0], y0, P[1]], [Q[0], y0, Q[1]], 0.6, 0.6, 0.6, 0.6); }
    cut(M, 'wall', k);
  },
  dome(k) {
    const M = mesher(3), E = T.eye, N = 72, K = 9, P = (i, j) => { const a = i / N * TAU, t = Math.sin(j / K * PI / 2), r = R + (E.r - R) * t, cz = E.z * t, x = r * Math.sin(a), z = cz - r * Math.cos(a); return [x, j === K ? E.y : domeY(x, z), z]; };
    M.ink(PALE, 1, 0.04); for (let j = 0; j < K; j++) for (let i = 0; i < N; i++) M.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1));
    M.ink(PALE2, 0, 0.04); for (let i = 0; i < N; i += 3) for (let j = 0; j < K; j++) { const a = P(i, j), b = P(i, j + 1), ang = i / N * TAU, tx = Math.cos(ang) * 0.55, tz = Math.sin(ang) * 0.55, D = 0.7; M.quad([a[0] - tx, a[1] - D, a[2] - tz], [a[0] + tx, a[1] - D, a[2] + tz], [b[0] + tx, b[1] - D, b[2] + tz], [b[0] - tx, b[1] - D, b[2] - tz]); M.quad([a[0] - tx, a[1], a[2] - tz], [a[0] - tx, a[1] - D, a[2] - tz], [b[0] - tx, b[1] - D, b[2] - tz], [b[0] - tx, b[1], b[2] - tz]); M.quad([a[0] + tx, a[1] - D, a[2] + tz], [a[0] + tx, a[1], a[2] + tz], [b[0] + tx, b[1], b[2] + tz], [b[0] + tx, b[1] - D, b[2] + tz]); }
    for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, b = (i + 1) / 48 * TAU, q = (g, r, y) => [E.x + r * Math.sin(g), y, E.z - r * Math.cos(g)]; M.ink(PALE, 0, 0.04); M.quad(q(a, E.r, E.y - 1), q(b, E.r, E.y - 1), q(b, E.r, 95), q(a, E.r, 95)); M.quad(q(b, E.r, E.y - 1), q(a, E.r, E.y - 1), q(a, E.r + 1.8, E.y - 1), q(b, E.r + 1.8, E.y - 1)); M.quad(q(b, E.r + 1.8, E.y - 1), q(a, E.r + 1.8, E.y - 1), q(a, E.r + 1.8, E.y + 0.6), q(b, E.r + 1.8, E.y + 0.6)); }
    cut(M, 'dome', k);
  },
  floor(k) {
    /* paving in rings, with the pools and the last pool cut out of it */
    const M = mesher(4), D = T.deep, N = 24, S = 2 * R / 60, hole = (x, z) => Math.hypot(x - D.x, z - D.z) < D.r || T.pools.some((q) => Math.hypot(x - q.x, z - q.z) < q.r);
    M.ink(PALE2, 1, 0.05); for (let i = -2; i < 62; i++) for (let j = -2; j < 62; j++) {   /* (past the wall’s line, into its arches) */
      const x0 = -R + i * S, z0 = -R + j * S, C = [[x0, z0 + S], [x0 + S, z0 + S], [x0 + S, z0], [x0, z0]], out = C.filter(([x, z]) => Math.hypot(x, z) > R + S).length; if (out > 3) continue; const h = C.filter(([x, z]) => hole(x, z)).length; if (h === 4) continue;
      if (h) { for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const s = S / 4, x = x0 + a * s, z = z0 + b * s; if (!hole(x + s / 2, z + s / 2)) M.quad([x, FLOOR, z + s], [x + s, FLOOR, z + s], [x + s, FLOOR, z], [x, FLOOR, z]); } } else M.quad(...C.map(([x, z]) => [x, FLOOR, z]));
    }
    /* a kerb hides the stepped edge */
    const kerb = (cx, cz, r, w) => { M.ink(PALE, 0, 0.05); const n = Math.round(r * 3); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, c = (g, q, y) => [cx + q * Math.sin(g), y, cz - q * Math.cos(g)]; M.quad(c(a, r + w, FLOOR + 0.03), c(a, r - 0.35, FLOOR + 0.03), c(b, r - 0.35, FLOOR + 0.03), c(b, r + w, FLOOR + 0.03)); M.quad(c(a, r - 0.35, FLOOR - 0.6), c(b, r - 0.35, FLOOR - 0.6), c(b, r - 0.35, FLOOR + 0.03), c(a, r - 0.35, FLOOR + 0.03), 0.7, 0.7, 1, 1); } };
    kerb(D.x, D.z, D.r + 0.35, 0.9);
    for (const q of T.pools) { kerb(q.x, q.z, q.r, 0.7); M.ink(DARK, 1, 0.05); const l = q.lip || 1.6, sy = q.shelf || q.y; for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, c = (g, r, y) => [q.x + r * Math.sin(g), y, q.z - r * Math.cos(g)]; if (q.shelf && Math.cos((a + b) / 2) < 0) { M.quad(c(a, q.r, FLOOR), c(a, q.r, q.y), c(b, q.r, q.y), c(b, q.r, FLOOR)); M.quad(c(a, q.r, q.y), [q.x, q.y, q.z], [q.x, q.y, q.z], c(b, q.r, q.y)); continue; } M.quad(c(a, q.r, FLOOR), c(a, q.r - l, sy), c(b, q.r - l, sy), c(b, q.r, FLOOR)); if (q.shelf) M.quad(c(a, q.r - l, sy), c(a, q.r - l, q.y), c(b, q.r - l, q.y), c(b, q.r - l, sy)); M.tri(c(a, q.r - l, q.y), [q.x, q.y, q.z], c(b, q.r - l, q.y)); } M.ink(DEEP, 0, 0.05); for (let i = -2; i <= 2; i++) { M.box(q.x + i * 0.55, q.y + 0.03, q.z, 0.09, 0.05, 1.4); M.box(q.x, q.y + 0.03, q.z + i * 0.55, 1.4, 0.05, 0.09); } }
    cut(M, 'floor', k);
  },
  deep(k) {
    const M = mesher(5), D = T.deep, N = 72, c = (g, r, y) => [D.x + r * Math.sin(g), y, D.z - r * Math.cos(g)], W = D.ramp;
    M.ink(DARK, 1, 0.05); for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU; M.quad(c(a, D.r, D.y - 0.3), c(b, D.r, D.y - 0.3), c(b, D.r, FLOOR), c(a, D.r, FLOOR), 0.6, 0.6, 1, 1); M.tri(c(a, D.r, D.y), [D.x, D.y, D.z], c(b, D.r, D.y)); }
    const n = 56; for (let i = 0; i < n; i++) { const s0 = W.run * i / n, s1 = W.run * (i + 1) / n, a = W.a + s0 / 20, b = W.a + s1 / 20, y = FLOOR + (D.y - FLOOR) * (i + 0.25) / n, h = (FLOOR - D.y) / n; M.ink(PALE2, 0, 0.06); M.quad(c(a, W.r0, y), c(b, W.r0, y), c(b, D.r, y), c(a, D.r, y)); M.quad(c(b, D.r, y - h), c(b, W.r0, y - h), c(b, W.r0, y), c(b, D.r, y), 0.6, 0.6, 1, 1); M.ink(DARK, 1, 0.05); M.quad(c(b, W.r0, D.y), c(a, W.r0, D.y), c(a, W.r0, y), c(b, W.r0, y), 0.6, 0.6, 1, 1); }
    /* the grate in its side: bars before a dark arch, where the pale light is when the water is out */
    const g = D.grate; M.ink(DEEP, 0, 0.04); M.box(g.x, g.y, g.z + 0.7, 3.4, 3.6, 0.2); M.ink(0x2c3634, 0, 0.04); for (let i = -4; i <= 4; i++) M.box(g.x + i * 0.72, g.y, g.z - 0.1, 0.11, 3.5, 0.11); for (const y of [-2, 0, 2]) M.box(g.x, g.y + y, g.z - 0.1, 3.3, 0.1, 0.12);
    cut(M, 'deep', k);
  },
  quay(k) {
    const M = mesher(6), Q = T.quay; slab(M, Q.x0, Q.x1, -BACK, Q.z, Q.y);
    for (const [y0, y1, h] of [[4, 23, 16], [25, 41, 13], [43, 57, 11]]) { const arcs = 3, w = (Q.x1 - Q.x0) / arcs; for (let i = 0; i < arcs; i++) face(M, Q.x1 - i * w, Q.z, Q.x1 - (i + 1) * w, Q.z, y0, y1, { c: w / 2, hw: 2.3, spring: y0 + h - 2.3, deep: BLIND }); }
    M.ink(PALE, 0, 0.05); for (const y of [23, 41, 57]) M.box(0, y + (y === 57 ? 1.5 : 1), Q.z + 0.15, 10.2, y === 57 ? 1.5 : 1, 0.3); for (const [y0, y1] of [[23, 25], [41, 43], [57, Q.y - 0.05]]) k.zone.box(0, Q.z + 0.15, 10.2, 0.3, 0, y0, y1); face(M, Q.x1, -BACK, Q.x1, Q.z, 4, 60); face(M, Q.x0, Q.z, Q.x0, -BACK, 4, 60);
    M.ink(PALE, 0, 0.05); M.box(0, Q.y + 0.06, Q.z - 0.3, 10, 0.06, 0.3); cut(M, 'quay', k);
  },
  rim(k) {
    const M = mesher(7), W = T.rim; let s = 0; const a = (v) => RIM0 + v / RIMR;
    for (let i = 0; i < W.n; i++) {
      treads(M, RIM0, 1, W.r0, BACK, s, s + W.flight, rimY, 40); const e = s + W.flight; if (i < W.n - 1) treads(M, RIM0, 1, W.r0, BACK, e, e + W.rest, rimY, 3);
      /* its side: tall blind arches between piers, each as high as the stair lets it be */
      for (let j = 0; j < 3; j++) { const p = s + W.flight * j / 3, q = s + W.flight * (j + 1) / 3, lo = rimY(q - 0.01), w = (q - p) * W.r0 / RIMR, top = lo - 1.2; side(M, a(p), a(q), W.r0, w, lo > 11 ? { c: w / 2, hw: 2, spring: top - 2, deep: BLIND } : null, lo, rimY(p + 0.01)); }
      if (i < W.n - 1) side(M, a(e), a(e + W.rest), W.r0, W.rest * W.r0 / RIMR, null, rimY(e + 1), rimY(e + 1)); s = e + W.rest;
    }
    /* the end of it, at the foot */
    M.ink(PALE, 0, 0.05); const n = 60; for (let i = 0; i <= n; i++) { const v = RIM_LONG * i / n; if (i % 6 === 0) { const [x, z] = at(a(v), W.r0 + 0.3); M.box(x, rimY(v) + 0.3, z, 0.25, 0.55, 0.25, -a(v)); } }
    cut(M, 'rim', k, { cast: false });
  },
  twins(k) {
    const M = mesher(8), L = T.lane;
    for (const t of TWINS) {
      const a = (s) => t.a + t.dir * s / RIMR, up = (s) => twinY(t, a(s), 63), over = (s) => twinY(t, a(s), 59);
      treads(M, t.a, t.dir, L.in1, BACK, 0, L.run, (s) => up(s) ?? L.mid, 20); treads(M, t.a, t.dir, L.in0, L.in1, 0, L.run, (s) => over(s) ?? L.mid, 20); treads(M, t.a, t.dir, L.in0, BACK, L.run, L.run + L.turn, () => L.mid, 3);
      const P = (s, r, y) => { const [x, z] = at(a(s), r); return [x, y, z]; }, n = 6; M.ink(PALE, 1, 0.05);
      for (let i = 0; i < n; i++) { const p = L.run * i / n, q = L.run * (i + 1) / n, A = [P(p, L.in1, 60), P(q, L.in1, 60), P(q, L.in1, over(q - 0.01)), P(p, L.in1, over(p + 0.01))]; if (t.dir > 0) M.quad(A[1], A[0], A[3], A[2]); else M.quad(...A); }
      /* its two open sides */
      const w = L.run + L.turn, tall = (s0, s1) => { const wd = (s1 - s0) * L.in0 / RIMR, lo = Math.min(over(s0 + 0.01) ?? L.mid, over(s1 - 0.01) ?? L.mid), hi0 = over(s0 + 0.01) ?? L.mid, hi1 = over(s1 - 0.01) ?? L.mid, ar = { c: wd / 2, hw: 1.9, spring: 54, deep: BLIND }; if (t.dir > 0) side(M, a(s0), a(s1), L.in0, wd, ar, lo, hi0, hi1); else side(M, a(s1), a(s0), L.in0, wd, ar, lo, hi1, hi0); };
      tall(0, w / 3); tall(w / 3, L.run); tall(L.run, w);
      const e = P(w, L.in0, 0), f = P(w, BACK, 0); if (t.dir > 0) face(M, e[0], e[2], f[0], f[2], 4, L.mid); else face(M, f[0], f[2], e[0], e[2], 4, L.mid);
      const b0 = P(0, L.in0, 0), b1 = P(0, L.in1, 0); if (t.dir > 0) face(M, b1[0], b1[2], b0[0], b0[2], 60, L.top); else face(M, b0[0], b0[2], b1[0], b1[2], 60, L.top);
      if (t.dir > 0) face(M, b0[0], b0[2], T.pier.x0, T.pier.z, 4, 60);
    }
    cut(M, 'twins', k);
  },
  pier(k) {
    const M = mesher(9), P = T.pier, S = P.steps; slab(M, P.x0, P.x1, P.z, BACK, P.y);
    for (const [x0, x1] of [[P.x0, S[0]], [S[1], P.x1]]) for (const [y0, y1, h] of [[4, 23, 16], [25, 41, 13], [43, 60, 13]]) { const w = x1 - x0, n = Math.max(1, Math.round(w / 6)); for (let i = 0; i < n; i++) face(M, x0 + w * i / n, P.z, x0 + w * (i + 1) / n, P.z, y0, y1, { c: w / n / 2, hw: Math.min(2.1, w / n / 2 - 0.6), spring: y0 + h - 2.1, deep: BLIND }); }
    M.ink(PALE, 0, 0.05); for (const [x0, x1] of [[P.x0, S[0]], [S[1], P.x1]]) for (const y of [24, 42]) { M.box((x0 + x1) / 2, y, P.z - 0.12, (x1 - x0) / 2, 1, 0.25); k.zone.box((x0 + x1) / 2, P.z - 0.12, (x1 - x0) / 2, 0.25, 0, y - 1, y + 1); }
    face(M, P.x1, P.z, P.x1, BACK, 4, 60); flight(M, S[0], S[1], P.z - S[2], P.z, S[3], P.y, 13); face(M, S[0], P.z - S[2], S[1], P.z - S[2], 4, S[3]);
    /* its two cheeks, as high as the steps */
    for (const [x, f] of [[S[0], 1], [S[1], 0]]) { M.ink(PALE, 1, 0.05); const A = [x, 4, P.z], B = [x, 4, P.z - S[2]], C = [x, S[3], P.z - S[2]], D = [x, P.y, P.z]; if (f) M.quad(A, B, C, D, 0.8, 0.8, 1, 1); else M.quad(B, A, D, C, 0.8, 0.8, 1, 1); }
    /* the parapet: nobody comes up out of the water here but by the gate */
    M.ink(PALE, 0, 0.05); const box = (x, z, hx, hz) => { M.box(x, P.y + 1.35, z, hx, 1.35, hz); k.zone.box(x, z, hx, hz, 0, P.y - 1, P.y + 2.7); };
    box((P.x0 + S[0]) / 2, P.z + 0.25, (S[0] - P.x0) / 2, 0.25); box((S[1] + P.x1) / 2, P.z + 0.25, (P.x1 - S[1]) / 2, 0.25); box(P.x1 - 0.25, (P.z + BACK) / 2, 0.25, (BACK - P.z) / 2);
    cut(M, 'pier', k);
  },
  bridge(k) {
    const M = mesher(10), B = T.bridge, Z = k.zone, deck = (x0, x1, z0, z1) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2; M.ink(PALE2, 1, 0.05); M.box(cx, B.y - B.thick / 2, cz, hx, B.thick / 2, hz, 0, 0.8); Z.floor(cx, cz, hx, hz, 0, B.y); Z.box(cx, cz, hx - 0.02, hz - 0.02, 0, B.y - B.thick, B.y - 0.1); };
    for (const l of [T.landing.near, T.landing.far]) deck(...l); const n = 18, l = (B.z1 - B.z0) / n; for (let i = 0; i < n; i++) deck(-B.hw, B.hw, B.z0 + l * i, B.z0 + l * (i + 1));
    M.ink(PALE, 0, 0.05); for (let i = 1; i < n; i++) for (const s of [-1, 1]) { const z = B.z0 + l * i; M.box(s * (B.hw - 0.2), B.y + 0.5, z, 0.2, 0.5, 0.2); Z.box(s * (B.hw - 0.2), z, 0.2, 0.2, 0, B.y - 0.2, B.y + 1); M.box(s * (B.hw - 0.2), B.y + 0.09, z + l / 2, 0.2, 0.09, l / 2); }
    /* the arches under it, from the giant’s hands to the two ends */
    const arch = (z0, z1, rise) => { const m = 12; for (let i = 0; i < m; i++) { const p = i / m, q = (i + 1) / m, Y = (t) => B.y - B.thick - rise * (2 * t - 1) ** 2 - 0.35, zp = z0 + (z1 - z0) * p, zq = z0 + (z1 - z0) * q; for (const s of [-1.7, 1.7]) { const t = 0.35; M.quad([s - t, Y(p) - 0.5, zp], [s - t, Y(q) - 0.5, zq], [s - t, B.y - B.thick, zq], [s - t, B.y - B.thick, zp]); M.quad([s + t, Y(q) - 0.5, zq], [s + t, Y(p) - 0.5, zp], [s + t, B.y - B.thick, zp], [s + t, B.y - B.thick, zq]); M.quad([s + t, Y(p) - 0.5, zp], [s + t, Y(q) - 0.5, zq], [s - t, Y(q) - 0.5, zq], [s - t, Y(p) - 0.5, zp], 0.7, 0.7, 0.7, 0.7); } } };
    const g = T.giant; arch(B.z0, g.z - g.hands[1], 3.4); arch(g.z + g.hands[1], B.z1, 6);
    /* a low rail round what of the landings is over nothing */
    const rail = (x0, z0, x1, z1) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = Math.max(0.18, Math.abs(x1 - x0) / 2), hz = Math.max(0.18, Math.abs(z1 - z0) / 2); M.box(cx, B.y + 0.5, cz, hx, 0.5, hz); Z.box(cx, cz, hx, hz, 0, B.y - 0.2, B.y + 1); };
    const N = T.landing.near, F = T.landing.far; rail(N[0], N[3] - 0.18, -B.hw, N[3] - 0.18); rail(N[1] - 0.18, N[2] + 2, N[1] - 0.18, N[3]); rail(F[0], F[2] + 0.18, -B.hw, F[2] + 0.18); rail(F[1] - 0.18, F[2], F[1] - 0.18, F[3] - 1);
    cut(M, 'bridge', k, { cast: true });
  },
  giant(k) {
    /* a standing figure of great blocks, turned toward the quay, the bridge on its two hands. Its robe only narrows as it goes up, so
       that nothing of it hangs over the water; its shoulders are over the highest water; its cloak goes down behind it in steps. All of
       it is set out about its own middle, its face to its own +x, and turned by `yaw` */
    const M = mesher(11), g = T.giant, Z = k.zone, n = 9, W = g.yaw, c = Math.cos(W), s = Math.sin(W), X = (x, z) => [g.x + x * c + z * s, g.z - x * s + z * c];
    const put = (x, y, z, hx, hy, hz, foot = 0.82) => { const [a, b] = X(x, z); M.box(a, y, b, hx, hy, hz, W, foot); };
    const box = (x, y0, y1, z, hx, hz, floor = false) => { put(x, (y0 + y1) / 2, z, hx, (y1 - y0) / 2, hz); const [a, b] = X(x, z); Z.box(a, b, hx, hz, W, y0 === FLOOR ? -50 : y0, y1 - 0.05); if (floor) Z.floor(a, b, hx, hz, W, y1); };
    for (let i = 0; i < n; i++) { const t = i / (n - 1), y0 = FLOOR + (g.top - FLOOR) * i / n, y1 = FLOOR + (g.top - FLOOR) * (i + 1) / n, f = Math.min(1, t * 1.5), hx = g.half[0] + (g.waist[0] - g.half[0]) * f, hz = g.half[1] + (g.waist[1] - g.half[1]) * f; M.ink(i === 6 ? PALE2 : PALE, 1, 0.05); box(0, y0, y1, 0, hx, hz, i === n - 1); if (i < 6) { M.ink(PALE2, 0, 0.05); for (let q = -3; q <= 3; q++) put(hx + 0.18, (y0 + y1) / 2, q * hz / 3.6, 0.22, (y1 - y0) / 2, 0.55); } }
    M.ink(DARK, 0, 0.05); put(0, 45.6, 0, g.waist[0] + 0.25, 0.7, g.waist[1] + 0.25);
    /* the shoulders, stepped down to each side as shoulders are, and the collar of the robe */
    M.ink(PALE, 1, 0.05); box(0.1, 58.9, 60.6, 0, 4.2, 9.2, true); box(0, 60.6, 61.7, 0, 3.4, 6.2, true); M.ink(PALE2, 0, 0.05); box(0.1, 61.7, 62.5, 0, 2.5, 3, true);
    /* the head, in a hood: the hood behind and to each side, the face set back in it, brow, eyes, nose, cheeks, mouth and chin */
    M.ink(PALE, 1, 0.05); box(-0.5, 62.5, g.head, 0, 2.6, 2.7, true); { const [a, b] = X(2, 0); Z.box(a, b, 1.6, 3.1, W, 62.5, 69.9); }   /* its face, and the hood to each side of it, as solid as they look */ M.ink(PALE, 0, 0.05); for (const q of [-1, 1]) { put(1.7, 66.1, q * 2.75, 1.5, 3.2, 0.42); put(1.6, 69.1, q * 1.9, 1.7, 0.45, 1.25); } put(1.9, 69.7, 0, 1.9, 0.42, 1.5);
    M.ink(PALE2, 0, 0.04); put(2.1, 68.3, 0, 0.75, 0.75, 1.95); put(2.55, 67.65, 0, 0.75, 0.3, 1.9);   /* forehead and brow */
    put(2.75, 66.35, 0, 0.62, 1.15, 0.34); put(3.05, 65.5, 0, 0.55, 0.3, 0.46);                          /* nose */
    for (const q of [-1, 1]) { put(2.05, 65.4, q * 1.35, 0.72, 0.85, 0.62); put(2.1, 66.62, q * 1.05, 0.42, 0.2, 0.5); }   /* cheeks, and the lids of its eyes, looking down */
    put(2.0, 64.0, 0, 0.7, 0.55, 1.35); put(2.3, 63.35, 0, 0.65, 0.5, 0.95); put(2.45, 64.42, 0, 0.42, 0.12, 0.8);          /* mouth and chin */
    M.ink(DEEP, 0, 0); for (const q of [-1, 1]) put(2.12, 67.05, q * 1.05, 0.12, 0.3, 0.62); put(2.72, 64.18, 0, 0.05, 0.07, 0.72);
    /* its arms: out and up to the elbow, then in and up to the wrist, each a run of blocks that taper; and an open hand under the bridge */
    const top = T.bridge.y - T.bridge.thick, zh = (g.hands[0] + g.hands[1]) / 2;
    for (const q of [-1, 1]) {
      const sh = X(0.2, q * 7.9), el = X(1.6, q * 11.4), wr = [g.x, g.z + q * zh], P3 = [[sh[0], 60.4, sh[1]], [el[0], 65.6, el[1]], [wr[0], top - 1.6, wr[1]]];
      for (let a = 0; a < 2; a++) { const A = P3[a], B = P3[a + 1], m = 5; for (let i = 0; i < m; i++) { const t = (i + 0.5) / m, r = a ? 1.45 - 0.32 * t : 1.9 - 0.4 * t, y = A[1] + (B[1] - A[1]) * t, h = Math.abs(B[1] - A[1]) / m / 2 + 0.42, x = A[0] + (B[0] - A[0]) * t, z = A[2] + (B[2] - A[2]) * t; M.ink(a || i > 1 ? PALE2 : PALE, a ? 0 : 1, 0.05); M.box(x, y, z, r, h, r, W, 0.88); Z.box(x, z, r, r, W, y - h, y + h); } }
      M.ink(PALE, 0, 0.05); M.box(wr[0], top - 0.75, wr[1], 2.7, 0.75, 2.2); Z.box(wr[0], wr[1], 2.7, 2.2, 0, top - 1.5, top - 0.02);
      /* four fingers that come up beside the bridge on the side its face looks to, and a thumb on the other */
      M.ink(PALE2, 0, 0.05); for (let i = 0; i < 4; i++) { const z = wr[1] - 1.8 + i * 1.2, up = [1.0, 1.7, 1.6, 0.9][i]; M.box(3.05, top - 0.55, z, 0.75, 0.5, 0.48); M.box(3.42, top + up / 2, z, 0.36, 0.5 + up / 2, 0.44); Z.box(3.42, z, 0.4, 0.46, 0, top - 1, top + 0.5 + up); } M.box(-3.0, top - 0.5, wr[1] - q * 0.9, 0.8, 0.5, 0.6); M.box(-3.4, top + 0.5, wr[1] - q * 0.9, 0.4, 0.9, 0.55); Z.box(-3.4, wr[1] - q * 0.9, 0.45, 0.6, 0, top - 1, top + 1.4);
    }
    const C = T.cloak; for (let i = 0; i < C.n; i++) { const y = g.top - C.rise * (i + 1), x1 = -g.waist[0] - C.run * i, x0 = x1 - C.run; if (y <= FLOOR + 0.5) break; M.ink(i % 2 ? DARK : PALE2, 1, 0.05); box((x0 + x1) / 2, FLOOR, y, 0, C.run / 2 + 0.01, C.hw - i * 0.12, true); }
    cut(M, 'giant', k, { cast: true });
  },
  pillars(k) {
    const M = mesher(12), P = T.pillars, H = T.pass, y1 = FLOOR + P.high, Z = k.zone; slab(M, H.x0, H.x1, R - 2.2, P.z0, FLOOR); slab(M, P.x0, P.x1, P.z0, P.z1, FLOOR); slab(M, T.well.x + 4, P.x0, T.well.z - T.well.door, T.well.z + T.well.door, FLOOR);
    /* the passage */
    { const cx = (H.x0 + H.x1) / 2, hw = 3.5, z0 = R - 2, S = 3; for (let j = 0; j < S; j++) { const a = z0 + (H.z1 - z0) * j / S, b = z0 + (H.z1 - z0) * (j + 1) / S; M.ink(PALE, 1, 0.05); M.quad([H.x0, 4, b], [H.x0, 4, a], [H.x0, 7.5, a], [H.x0, 7.5, b]); M.quad([H.x1, 4, a], [H.x1, 4, b], [H.x1, 7.5, b], [H.x1, 7.5, a]); for (let i = 0; i < 8; i++) { const p = PI * i / 8, q = PI * (i + 1) / 8, X = (t) => cx - Math.cos(t) * hw, Y = (t) => 7.5 + Math.sin(t) * hw; M.quad([X(p), Y(p), b], [X(p), Y(p), a], [X(q), Y(q), a], [X(q), Y(q), b]); } } }
    /* the hall’s four walls: the one with the passage in it, the one with the well’s door */
    const wall = (x0, z0, x1, z1, arch) => face(M, x0, z0, x1, z1, 4, y1, arch, PALE2); wall(P.x1, P.z0, P.x0, P.z0, { c: P.x1 - 11.3, hw: 3.5, spring: 7.5, open: true, deep: 0.1 }); wall(P.x0, P.z1, P.x1, P.z1); wall(P.x1, P.z1, P.x1, P.z0); wall(P.x0, P.z0, P.x0, P.z1, { c: T.well.z - P.z0, hw: T.well.door, spring: 9.5, open: true, deep: 2.6 });
    M.ink(PALE, 1, 0.05); M.quad([P.x0, y1, P.z0], [P.x1, y1, P.z0], [P.x1, y1, P.z1], [P.x0, y1, P.z1]);
    for (const x of P.xs) for (const z of P.zs) { M.ink(PALE, 1, 0.05); M.drum(x, FLOOR, z, P.r, P.r * 0.9, P.high - 1.2, 12, false); M.ink(PALE2, 0, 0.05); M.box(x, FLOOR + 0.25, z, P.r + 0.25, 0.25, P.r + 0.25); M.drum(x, y1 - 1.3, z, P.r * 0.9, P.r + 0.6, 0.9, 12, false); M.box(x, y1 - 0.2, z, P.r + 0.6, 0.2, P.r + 0.6); Z.box(x, z, P.r + 0.25, P.r + 0.25, 0, -50, FLOOR + 0.5); Z.floor(x, z, P.r + 0.25, P.r + 0.25, 0, FLOOR + 0.5); Z.circle(x, z, P.r, -50, 200); }
    for (const z of P.zs) { M.ink(PALE2, 1, 0.05); M.box((P.x0 + P.x1) / 2, y1 - 0.12, z, (P.x1 - P.x0) / 2, 0.14, 0.7); }
    cut(M, 'pillars', k);
  },
  well(k) {
    const M = mesher(13), W = T.well, n = 36, N = T.niche, c = (a, r, y) => [W.x + r * Math.sin(a), y, W.z - r * Math.cos(a)], y1 = FLOOR + T.pillars.high, YS = [W.low, 4, 13, 22, 30, 36, 45, 55.8, 60, W.top];
    const half = PI / n; for (let i = 0; i < n; i++) {
      const a = (i - 0.5) / n * TAU + 0, b = a + 2 * half, m = (a + b) / 2, east = Math.abs(((m - PI / 2 + PI) % TAU + TAU) % TAU - PI) < 0.6, south = Math.abs(((m - PI + PI) % TAU + TAU) % TAU - PI) < 0.48, north = Math.abs((m + PI) % TAU - PI) < 0.7;
      for (let j = 0; j < YS.length - 1; j++) { const lo = YS[j], hi = YS[j + 1]; if (east && lo >= 4 && hi <= y1 + 0.1) continue; if (south && lo >= 30 && hi <= 36) continue; if (north && lo >= 55 && hi <= 68) continue; M.ink(j % 2 ? PALE2 : DARK, 1, 0.05); const s = Math.ceil((hi - lo) / 6); for (let q = 0; q < s; q++) { const p0 = lo + (hi - lo) * q / s, p1 = lo + (hi - lo) * (q + 1) / s; M.quad(c(a, W.r, p0), c(b, W.r, p0), c(b, W.r, p1), c(a, W.r, p1)); } }
      M.ink(PALE2, 1, 0.05); M.quad(c(a, W.r, W.top), c(b, W.r, W.top), c(b, W.eye, W.top), c(a, W.eye, W.top)); M.ink(PALE, 0, 0.05); M.quad(c(a, W.eye, W.top), c(b, W.eye, W.top), c(b, W.eye, W.top + 1), c(a, W.eye, W.top + 1)); M.ink(DARK, 1, 0.05); M.tri(c(b, W.r, W.low), c(a, W.r, W.low), [W.x, W.low, W.z]);
    }
    /* the dry floor at its foot, its edge, and the slope up out of the water */
    const sx = W.shelf, dz = Math.sqrt(W.r ** 2 - (sx - W.x) ** 2); slab(M, sx, W.x + W.r + 0.2, W.z - dz - 1.4, W.z + dz + 1.4, FLOOR); face(M, sx, W.z + dz, sx, W.z - dz, W.low, FLOOR);
    const [r0, r1] = W.ramp; M.ink(PALE2, 0, 0.05); for (let i = 0; i < 12; i++) { const x1 = sx - W.run * i / 12, x0 = sx - W.run * (i + 1) / 12, y = FLOOR + (W.toe - FLOOR) * (i + 0.25) / 12; M.box((x0 + x1) / 2, (y + W.low) / 2, (r0 + r1) / 2, (x1 - x0) / 2 + 0.005, (y - W.low) / 2, (r1 - r0) / 2); }
    /* broken courses that stand out of the wall by a foot, with weed on them: too narrow to stand on, and there to be passed */
    const Q = rng('vault:weed'); W.weed.forEach((y, i) => { const a0 = i * 2.4 + 0.5, len = 0.5 + Q() * 0.5; for (let q = -3; q <= 3; q++) { const a = a0 + q * len / 6, off = Math.abs(((a - PI) % TAU + TAU + PI) % TAU - PI) < 0.55 && y > 27 && y < 37; if (off || (y < 14 && Math.abs(((a - PI / 2) % TAU + TAU + PI) % TAU - PI) < 0.75)) continue; const [x, , z] = c(a, W.r - 0.14, 0); M.ink(PALE2, 0, 0.08); M.box(x, y, z, len * W.r / 12 + 0.05, 0.16 + Q() * 0.06, 0.24, -a);
      for (let h = 0; h < 3; h++) { const b = a + (Q() - 0.5) * len / 6, w = 0.012 + Q() * 0.02, l = 0.5 + Q() * 2.1, r = W.r - 0.4 - Q() * 0.06; M.ink(Q() < 0.5 ? 0x2f5a3a : 0x46713f, 0, 0.12); M.quad(c(b - w, r, y + 0.1), c(b + w, r, y + 0.1), c(b + w * 0.7, r + 0.12, y - l * 0.6), c(b - w * 0.7, r + 0.12, y - l * 0.6)); M.tri(c(b - w * 0.7, r + 0.12, y - l * 0.6), c(b + w * 0.7, r + 0.12, y - l * 0.6), c(b + w, r + 0.2, y - l)); } } });
    /* the ledge half way up: a room of its own */
    const nz = W.z + Math.sqrt(W.r ** 2 - 2.5 ** 2), y2 = N.y + N.high; slab(M, N.x0, N.x1, nz - 0.6, N.z1, N.y); face(M, N.x0, nz - 0.4, N.x0, N.z1, N.y, y2); face(M, N.x0, N.z1, N.x1, N.z1, N.y, y2, { c: 2.5, hw: 1.5, spring: N.y + 3, deep: 0.5 }); face(M, N.x1, N.z1, N.x1, nz - 0.4, N.y, y2); M.ink(PALE2, 1, 0.05); M.quad([N.x0, y2, nz - 0.6], [N.x1, y2, nz - 0.6], [N.x1, y2, N.z1], [N.x0, y2, N.z1]);
    cut(M, 'well', k);
  },
  gallery(k) {
    const M = mesher(14), V = T.gallery, z0 = R - 1.6, zr = V.z1 - V.slope, y1 = V.y + V.high, cx = (V.x0 + V.x1) / 2, hw = (V.x1 - V.x0) / 2, S = 6; slab(M, V.x0, V.x1, z0, zr, V.y); flight(M, V.x0, V.x1, zr, V.z1 + 0.6, V.y, V.low, 12);
    for (let j = 0; j < S; j++) { const a = z0 + (V.z1 + 0.8 - z0) * j / S, b = z0 + (V.z1 + 0.8 - z0) * (j + 1) / S, lo = j === S - 1 ? 55 : V.y - 1.5; M.ink(PALE, 1, 0.05); M.quad([V.x0, lo, b], [V.x0, lo, a], [V.x0, y1 - hw, a], [V.x0, y1 - hw, b], 0.8, 0.8, 1, 1); M.quad([V.x1, lo, a], [V.x1, lo, b], [V.x1, y1 - hw, b], [V.x1, y1 - hw, a], 0.8, 0.8, 1, 1); for (let i = 0; i < 8; i++) { const p = PI * i / 8, q = PI * (i + 1) / 8, X = (t) => cx - Math.cos(t) * hw, Y = (t) => y1 - hw + Math.sin(t) * hw; M.quad([X(p), Y(p), b], [X(p), Y(p), a], [X(q), Y(q), a], [X(q), Y(q), b]); } M.ink(PALE2, 0, 0.05); for (const s of [-1, 1]) M.box(cx + s * (hw - 0.15), V.y + 1.7, a + 0.4, 0.17, 1.9, 0.35); }
    /* over its mouth on the well, up to the well’s roof */
    M.ink(PALE2, 1, 0.05); const e = V.z1 + 0.6; for (let i = 0; i < 8; i++) { const p = PI * i / 8, q = PI * (i + 1) / 8, X = (t) => cx - Math.cos(t) * hw, Y = (t) => y1 - hw + Math.sin(t) * hw; M.quad([X(q), Y(q), e], [X(p), Y(p), e], [X(p), T.well.top, e], [X(q), T.well.top, e]); }
    { const ex = T.well.r * Math.sin(PI / 4), ez = T.well.z - T.well.r * Math.cos(PI / 4); for (const s of [-1, 1]) M.quad([cx + s * hw, 55, V.z1 + 0.55], [cx + s * ex, 55, ez], [cx + s * ex, T.well.top, ez], [cx + s * hw, T.well.top, V.z1 + 0.55]); for (const s of [-1, 1]) M.quad([cx + s * 3.3, T.well.top - 0.02, 102], [cx + s * 4.2, T.well.top - 0.02, 102], [cx + s * 4.2, T.well.top - 0.02, 100.6], [cx + s * 3.3, T.well.top - 0.02, 100.6]).quad([cx + s * 2.6, T.well.top - 0.02, 101.4], [cx + s * 3.3, T.well.top - 0.02, 101.4], [cx + s * 3.3, T.well.top - 0.02, 100.6], [cx + s * 2.6, T.well.top - 0.02, 100.6]); }   /* and its jambs, to where the well’s own wall begins again */
    cut(M, 'gallery', k);
  },
};
/* a mass's side toward the middle of the hall, at radius r from angle a0 to a1 (going round by the east), its top sloping from y0 to y1 over `lo` */
function side(M, a0, a1, r, w, arch, lo, y0, y1 = lo) {
  const map = (u, y, d) => { const [x, z] = at(a0 + (a1 - a0) * u / w, r + d); return [x, y, z]; }; bay(M, map, 0, w, FLOOR, lo, arch);
  if (y0 > lo + 0.01 || y1 > lo + 0.01) { M.ink(PALE, 1, 0.05); M.quad(map(0, lo, 0), map(w, lo, 0), map(w, y1, 0), map(0, y0, 0)); }
}
/* what stands over a doorway between two places of different heights: the ground cannot say it, so a wall does */
/* the two falls that never stop come over a lip: a trough of stone from the wall, on a bracket, over the heads of whoever is on the stairs */
export function troughs(k) {
  const M = mesher(16); for (const f of T.falls) { const [ux, uz] = at(f.a, 1), yaw = PI - f.a, len = (R + 1.2 - f.r) / 2, r = f.r + len, y = T.FALL, box = (d, u, by, hx, hy, hz) => { const x = ux * d - uz * u, z = uz * d + ux * u; M.box(x, by, z, hx, hy, hz, yaw); k.zone.box(x, z, hx, hz, yaw, by - hy, by + hy); };
    M.ink(PALE2, 0, 0.05); box(r, 0, y - 0.55, f.w / 2 + 0.55, 0.3, len); for (const q of [-1, 1]) box(r, q * (f.w / 2 + 0.3), y - 0.02, 0.28, 0.55, len); M.ink(PALE, 0, 0.05); box(f.r + 0.3, 0, y - 0.98, f.w / 2 + 0.2, 0.16, 0.34); if (len > 3) box(R - 1.2, 0, y - 1.15, f.w / 2, 0.3, 2.2); }
  k.group.add(meshOf(M, 'troughs', { cast: true }));
}
export function lintels(Z) {
  const H = 300, chord = (a, hw, y) => { const [x0, z0] = at(a - hw / R, RB + 0.9), [x1, z1] = at(a + hw / R, RB + 0.9); Z.wall(x0, z0, x1, z1, 1.7, y, H); };
  chord(0, 4.4, 69); chord(PI - Math.asin(11.3 / R), 4, FLOOR + T.pass.high); chord(PI + Math.asin(13.5 / R), 4, 67);
  const P = T.pillars, y = FLOOR + P.high, W = T.well, N = T.niche;
  Z.box(11.3, P.z0 + 0.2, 4, 0.7, 0, FLOOR + T.pass.high, H); Z.box(P.x0 - 0.6, W.z, 0.9, W.door + 0.5, 0, y, H); Z.box((N.x0 + N.x1) / 2, W.z + W.r + 0.6, 2.9, 0.9, 0, N.y + N.high, H); Z.box(-13.5, T.gallery.z1 - 0.4, 4, 0.5, 0, 67, H);
}
export { PALE, PALE2, DARK, DEEP, BRONZE, angle, ground, rampS, SURF };
