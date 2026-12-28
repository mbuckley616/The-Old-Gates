/* global THREE */
// The arch on the headland (Session 3714; the Gilded Coast's place 12, "the Weavers', 50 m tall on a 62 m cliff: the coast's
// landmark after the palace"). It is an old gate's kin and not a church's: two square towers with a tall slot between them, and
// against each of them ribs of stone, one outside another, that come up out of the ground and lean in (OG-037: "rings emerge
// from the hillside"). Nothing was ever behind it; one sees the sea through it. The north side has the hill still on it, and is
// nearly whole. The south stands bare, its inner rib broken to a horn and its tower two thirds down.
//   A way up it, for one who looks: over the hill on the north side, up fallen blocks onto the back of the inner rib, along that to
// a break in the tower, and in the tower a stair, with a piece gone from it, to the top; from there over the slot to the south tower.
//   Its writing is dark. At dusk and at first light a few of its signs are lit, and nobody knows why.
import { SURF } from './kit.js';
import { rng, lerp, sat } from '../core/util.js';
import { lambert } from '../render/shared.js';
import { heightAt } from './land.js';
import { RUIN } from './coast-plan.js';
import { nearFar } from './ironhaven-outside-kit.js';
import { Great, panel, rib, looseSolid, solid, floor, world, lay } from './coast-headland-stone.js';

export const F = { x: RUIN.x, y: 61, z: RUIN.z, yaw: 0.38 };
const IN = 5, OUT = 13.5, DEEP = 5.4, WALL = 1.5, C = 8;       // the slot's half width, a tower's outer face, half its depth, its walls; the height the ribs turn about
const DOOR = 26.9, TOP = 44.6;                                 // the break in the north tower, its floor; the top of its stair
const YS = [-4, ...lay(-4, DOOR, 14, 1), ...lay(DOOR, TOP, 9, 2), ...lay(TOP, 51, 3, 3)];
const n2 = (a, b) => { const q = Math.sin(a * 12.99 + b * 78.23) * 43758.5; return q - Math.floor(q); };

/* how high each tower's walls stand at a place on them: [face, along it] */
const HIGH = {
  n: (f, s) => (f === 'w' ? [50.9, 50.9, 48.8, 46.7][Math.min(3, Math.floor((s + 13.5) / 2.2))] : f === 'e' ? (s < -9.5 ? 46.7 : TOP) : f === 'out' ? (s < 0 ? 50.9 : 46.7) : (s < -2 ? 46.7 : TOP)),
  s: (f, s) => (f === 'w' ? [43, 43, 40.4, 36][Math.min(3, Math.floor((s - 5) / 2.2))] : f === 'e' ? [40.4, 38, 34, 29.5][Math.min(3, Math.floor((s - 5) / 2.2))] : f === 'in' ? (s < 1 ? 43 : 40.4) : (s < -1 ? 36 : 29.5)),
};
const HOLE = {
  n: (f, s, v0, v1) => (f === 'out' && Math.abs(s) < 1.25 && v0 >= DOOR - 0.1 && v1 < DOOR + 4.3) || (f === 'w' && Math.abs(s + 9.25) < 0.55 && v0 > 33 && v1 < 38.5) || (f === 'e' && s > -9.6 && s < -7.4 && v0 > 35 && v1 < 41.5) || (f === 'in' && s > -1.9 && s < 1.9 && v0 >= 42 && v1 <= 99),
  s: () => false,
};
function tower(side) {
  const n = side < 0, k = n ? 'n' : 's', a = n ? -OUT : IN, b = n ? -IN : OUT, hi = HIGH[k], h = HOLE[k], t = WALL / 2, is = (f) => (s, v0, v1) => (v0 + v1) / 2 < hi(f, s) && !h(f, s, v0, v1);
  return [
    panel({ id: k + ':w', dir: 'u', a, b, mid: -DEEP + t, t, ys: YS, len: 2.7, is: is('w') }), panel({ id: k + ':east', dir: 'u', a, b, mid: DEEP - t, t, ys: YS, len: 2.7, is: is('e') }),
    panel({ id: k + ':out:', dir: 'w', a: -DEEP + WALL, b: DEEP - WALL, mid: side * (OUT - t), t, ys: YS, len: 2.6, is: is('out') }), panel({ id: k + ':in', dir: 'w', a: -DEEP + WALL, b: DEEP - WALL, mid: side * (IN + t), t, ys: YS, len: 2.6, is: is('in') }),
  ];
}
/* over the slot: a round head, and wall above it to the way across */
const HEAD = { v: 33.6, r: IN, t: 1.1, d: 3.1, top: 43 };
const over = () => panel({ id: 'over', dir: 'u', a: -IN, b: IN, mid: 0, t: 2.7, ys: [HEAD.v, ...lay(HEAD.v, HEAD.top, 5, 9)], len: 2.2, is: (s, v0, v1) => Math.hypot(s, v0 - HEAD.v) > HEAD.r + 0.5 && !(v1 > HEAD.top - 0.1 && s > 1.2 && s < 3.4) });
const RIBS = [
  { id: 'n1', s: -1, r: 21, t: 2.2, d: 3.4, w: 0, end: Math.acos(OUT / 23.2) }, { id: 'n2', s: -1, r: 28, t: 1.9, d: 2.9, w: 0.7, end: Math.acos(OUT / 29.9) }, { id: 'n3', s: -1, r: 35, t: 1.7, d: 2.4, w: 1.4, end: 0.62 },
  { id: 's1', s: 1, r: 21, t: 2.2, d: 3.4, w: 0, end: 0.5 }, { id: 's2', s: 1, r: 28, t: 1.9, d: 2.9, w: 0.7, end: Math.acos(OUT / 29.9) }, { id: 's3', s: 1, r: 35, t: 1.7, d: 2.4, w: 1.4, end: 0.86 },
].map((o) => ({ ...o, c: C, low: -7 }));

/* the hill still on its north side: up a ridge from the north to the rib's back, and down through the tower's foot */
export const HILL = [628, 742, -968, -858];
export function hill(x, z, h) {
  const c = Math.cos(F.yaw), s = Math.sin(F.yaw), dx = x - F.x, dz = z - F.z, w = dx * c - dz * s, u = dx * s + dz * c;
  const a = u + OUT + 1, t = a < 0 ? 0.5 * (Math.sqrt(a * a + 36) - 6) : 1.9 * (Math.sqrt(a * a + 9) - 3), y = F.y + 17.4 - Math.hypot(t, 0.5 * (Math.sqrt(w * w + 81) - 9));   /* round over the top, and no steeper than grass will grow on but where it runs down through the slot */
  return y > h ? y : h;
}

/* [w, v, u, half sizes w v u, turn, tips]: what has come down, and the three stones that are a way up onto the inner rib */
const LOOSE = (() => {
  const B = []; for (const [u, top, w] of [[-22.9, 16.9, 0.7], [-21.4, 18.6, -0.6], [-20.0, 20.4, 0.3]]) B.push([w, top - 1.8, u, 1.7, 1.8, 0.95, 0, 0, 0]);
  /* the south tower's and its rib's, on the grass before and behind; most of a rib's horn lies in two pieces */
  B.push([-9, 1.0, 21, 2.6, 1.7, 3.6, 0.5, 0.12, 0.1], [-13.5, 0.7, 13, 2.4, 1.5, 3.1, 1.2, -0.1, 0.14], [-8, 0.6, 7.5, 1.5, 1.2, 1.7, 0.3, 0.16, -0.1], [-17, 0.4, 24, 1.3, 1.1, 1.6, 2.1, 0.2, 0.1], [9.5, 0.5, 9.8, 1.9, 1.4, 2.2, 0.8, -0.12, 0.12], [13, 0.3, 17, 1.4, 1.1, 1.5, 0.2, 0.1, 0.2], [8.6, 0.2, 27, 1.6, 1.2, 2.1, 1.7, 0.1, -0.16], [-7.4, 0.1, 31, 1.2, 1, 1.3, 0.9, 0.2, 0], [1.4, 0.2, 3.2, 1.3, 1.0, 1.2, 0.6, 0.12, 0.1], [-11, 0.1, -4, 1.1, 0.9, 1.4, 1.9, 0.1, 0.12]);
  /* the stones that stand off from it, leaning */
  B.push([-3, 5.6, 47, 1.5, 8.6, 1.1, 0.2, 0.1, 0.07], [5, 1.6, 56, 1.2, 6.0, 0.9, -0.3, -0.12, 0.05], [-6, 6.0, -52, 1.6, 9.4, 1.2, 0.1, 0.06, -0.08], [4, 2.6, -61, 1.3, 6.2, 1.0, 0.5, 0.05, 0.14]);
  return B;
})();

/* ---- the stair in the north tower: round the shaft, a landing in each corner. Each piece [w, u, half w, half u, from, to, the way it climbs] ---- */
const SW = DEEP - WALL, U0 = -OUT + WALL, U1 = -IN - WALL, T = 1.7;
export const STAIR = (() => {
  const L = [], long = 2 * SW - 2 * T, short = U1 - U0 - 2 * T, k = (TOP - DOOR) / (3 * long + 4 * short); let v = DOOR;
  const go = (w, u, hw, hu, run, dir) => { const a = v; v += run * k; L.push({ w, u, hw, hu, a, b: v, dir }); }, land = (w, u) => L.push({ w, u, hw: T / 2, hu: T / 2, a: v, b: v });
  const wa = -SW + T / 2, wb = SW - T / 2, ua = U0 + T / 2, ub = U1 - T / 2, um = (U0 + U1) / 2;
  /* it begins in the corner by the sea, clear of the break, and comes over the break's head the first time round */
  for (let i = 0; i < 2; i++) { if (i) { go(0, ua, long / 2, T / 2, long, 'w+'); land(wb, ua); } go(wb, um, T / 2, short / 2, short, 'u+'); land(wb, ub); go(0, ub, long / 2, T / 2, long, 'w-'); land(wa, ub); go(wa, um, T / 2, short / 2, short, 'u-'); land(wa, ua); }
  return L;
})();
const GAP = 6;                                               // the flight a piece is gone from: along the north wall, over the break
function stair(M, zone) {
  STAIR.forEach((s, i) => { const X = s.dir && s.dir[0] === 'w', sg = s.dir && s.dir[1] === '-' ? -1 : 1, len = s.dir ? 2 * (X ? s.hw : s.hu) : 0, n = s.dir ? Math.round((s.b - s.a) / 0.4) : 1;
    for (let j = 0; j < n; j++) { const t = (j + 0.5) / n; if (i === GAP && t > 0.36 && t < 0.56) continue; const o = s.dir ? sg * (t - 0.5) * len : 0, w = s.w + (X ? o : 0), u = s.u + (X ? 0 : o), hw = X ? len / n / 2 : s.hw, hu = !s.dir || X ? s.hu : len / n / 2, y = s.dir ? s.a + (s.b - s.a) * (j + 1) / n : s.a;
      M.tone(i * 3 + j).box(w, y - 0.28, u, hw, 0.28, hu, 0, 0.7); floor(zone, F, w, u, hw - (X ? 0 : 0.02), hu - (X ? 0.02 : 0), y); solid(zone, F, w, u, hw, hu, y - 0.56, y - 0.36); }
  });
  /* the floor it starts from; the ledge it ends on, half across the shaft */
  M.tone(2).box(0, DOOR - 0.3, (U0 + U1) / 2, SW, 0.3, (U1 - U0) / 2); floor(zone, F, 0, (U0 + U1) / 2, SW, (U1 - U0) / 2, DOOR); solid(zone, F, 0, (U0 + U1) / 2, SW, (U1 - U0) / 2, -4, DOOR - 0.05);
  /* the ledge runs along the sea wall and then across to the way over. It keeps clear of the last two flights: until Session 3795 a slab of it
     lay right over the last one, and a climber met its underside (his note, 27 Dec 2026) */
  [[(-SW + 1.9) / 2, U0 + T / 2, (SW + 1.9) / 2, T / 2], [0.65, (U0 + T + U1) / 2, 1.25, (U1 - U0 - T) / 2]].forEach(([w, u, hw, hu], i) => { M.tone(3 + i).box(w, TOP - 0.3, u, hw, 0.3, hu); floor(zone, F, w, u, hw, hu, TOP); solid(zone, F, w, u, hw, hu, TOP - 0.6, TOP - 0.36); });
  /* and four steps down through the doorway to the wall's top over the slot, so that one walks the whole way up and across */
  [[44.29, -6.33, 0.17], [43.98, -5.99, 0.17], [43.67, -5.65, 0.17], [43.36, -5.24, 0.24]].forEach(([v, u, hu], i) => { M.tone(5 + i).box(0.65, (v + 42.6) / 2, u, 1.2, (v - 42.6) / 2, hu); floor(zone, F, 0.65, u, 1.2, hu, v); solid(zone, F, 0.65, u, 1.2, hu, 42.5, v - 0.36); });   /* (the solid well under the tread: the treads are shorter than a body is thick, and the one after next would stop it) */
  /* the sill and the head of the break in its wall, and the south tower's rubble, which lies to within a man's height of its lowest side */
  floor(zone, F, 0, -OUT + WALL / 2, 1.25, WALL / 2 + 0.1, DOOR); const v = 28.4, um = -(U0 + U1) / 2; M.tone(1).box(0, v - 0.4, um, SW, 0.4, (U1 - U0) / 2); solid(zone, F, 0, um, SW, (U1 - U0) / 2, -4, v - 0.05); floor(zone, F, 0, um, SW, (U1 - U0) / 2, v);
}
function head(M) {
  const n = 9, H = HEAD; for (let i = 0; i < n; i++) { const a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n, m = (a0 + a1) / 2, r1 = H.r + 2 * H.t + (i % 2) * 0.2, p = (a, r, s) => [s * H.d, H.v + Math.sin(a) * r, -Math.cos(a) * r], up = [0, Math.sin(m), -Math.cos(m)]; M.tone(i * 2);
    for (const s of [-1, 1]) M.plate(p(a0, H.r, s), p(a1, H.r, s), p(a1, r1, s), p(a0, r1, s), [s, 0, 0], 0.12, 0.12); M.plate(p(a0, H.r, -1), p(a1, H.r, -1), p(a1, H.r, 1), p(a0, H.r, 1), up.map((q) => -q), 0.12, 0.05, 0.7); M.plate(p(a0, r1, -1), p(a1, r1, -1), p(a1, r1, 1), p(a0, r1, 1), up, 0.1, 0.03); }
}
function headSolid(zone) { const H = HEAD, n = 14, h = 2 * IN / n; for (let i = 0; i < n; i++) { const u = -IN + (i + 0.5) * h, lo = H.v + Math.sqrt(Math.max(0, H.r ** 2 - (Math.abs(u) + h / 2) ** 2)), hi = H.v + Math.sqrt((H.r + 2 * H.t) ** 2 - u * u); solid(zone, F, 0, u, H.d, h / 2, lo, Math.min(hi, H.top - 0.1)); } }

/* ---- the writing: a band up each tower's face to the land and to the sea, and one round the slot ---- */
export const LIT = { value: 0 };
let ink = null;
function writing() {
  return ink || (ink = lambert({ vertexColors: true }, { key: 'coast:weavers', uniforms: { uLit: LIT }, vpars: 'varying vec3 vWN;', vnormal: 'vWN = normal;',
    fpars: 'varying vec3 vWN; uniform sampler2D noiseTex; uniform float uLit; vec3 kEm;',
    fcolor: /* glsl */`{
      vec3 nn = normalize(vWN), wp = vWPos; vec2 tg = length(nn.xz) > 0.01 ? normalize(vec2(-nn.z, nn.x)) : vec2(1.0, 0.0), uv = vec2(dot(wp.xz, tg), wp.y);
      vec2 g = uv * 0.95, gc = floor(g), gf = fract(g); float r = texture2D(noiseTex, gc * 0.137).r, r2 = texture2D(noiseTex, gc * 0.071 + 0.5).g, r3 = texture2D(noiseTex, gc * 0.193 + 0.23).b;
      float glyph = step(0.16, gf.x) * step(gf.x, 0.84) * step(0.12, gf.y) * step(gf.y, 0.88) * step(0.2, r);
      glyph = min(1.0, glyph * (step(0.55, fract(r * 7.0 + gf.y * (1.0 + floor(r2 * 3.0)))) + step(abs(gf.x - 0.5), 0.07) * step(0.4, r2)));
      float n = texture2D(noiseTex, uv * 0.21).g, few = smoothstep(0.56, 0.62, texture2D(noiseTex, vec2(uv.x * 0.004, uv.y * 0.043) + 0.37).r) * (0.35 + 0.65 * r3);   /* a stretch of the writing together, never a sign here and there: those read as windows with a lamp behind */
      diffuseColor.rgb *= (0.78 + 0.3 * n) * mix(1.0, 0.34, glyph); kEm = vec3(1.0, 0.4, 0.07) * glyph * few * uLit * (1.0 + 0.3 * sin(uTime * 0.5 + r * 20.0));
    }`, flight: 'outgoingLight += kEm;' }));
}
function bands(M) {
  M.home().ink(0x6f716b, 0, 0.03); const g = 0.17;
  for (const s of [-1, 1]) for (const f of [-1, 1]) { const x = f * (DEEP + g), u = s * (IN + 1.7), v0 = s < 0 ? 8 : 2.4, v1 = s < 0 ? 41 : f < 0 ? 38 : 34, h = 0.62, n = 6; for (let i = 0; i < n; i++) { const a = lerp(v0, v1, i / n), b = lerp(v0, v1, (i + 1) / n), q = [[x, a, u - h], [x, a, u + h], [x, b, u + h], [x, b, u - h]]; if (f < 0) M.quad(q[0], q[1], q[2], q[3]); else M.quad(q[1], q[0], q[3], q[2]); } }
}

/* a thorn tree past the last ring, bent inland by the wind off the sea: a trunk in lengths, three boughs, and its leaf swept one way */
const THORN = [-5, 41.5];
function thorn(M, bush, R) {
  const [x, z] = world(F, ...THORN), v = heightAt(x, z) - F.y - 0.3, limb = (P, r0, r1) => { for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], ra = r0 + (r1 - r0) * i / (P.length - 1), rb = r0 + (r1 - r0) * (i + 1) / (P.length - 1); const ring = (p, r) => [0, 1, 2, 3, 4, 5].map((k) => [p[0] + Math.cos(k * 1.047) * r, p[1], p[2] + Math.sin(k * 1.047) * r]), A = ring(a, ra), B = ring(b, rb); M.ink(0x4b4136, SURF.block, 0.12); for (let k = 0; k < 6; k++) { const l = (k + 1) % 6; M.quad(A[k], B[k], B[l], A[l], 0.8, 0.8, 1, 1); } } };
  const at = (w, y, u) => [THORN[0] + w, v + y, THORN[1] + u];
  limb([at(0, 0, 0), at(-0.2, 1.2, 0.1), at(-0.9, 2.3, 0.1), at(-2.0, 3.2, 0.3), at(-3.4, 3.8, 0.4)], 0.34, 0.12); limb([at(-0.9, 2.3, 0.1), at(-1.6, 3.4, -0.8), at(-3.0, 4.3, -1.3)], 0.17, 0.06); limb([at(-0.6, 1.9, 0.1), at(-1.4, 2.6, 1.2), at(-2.7, 3.1, 1.9)], 0.15, 0.05);
  for (const [w, y, u, s] of [[-1.7, 3.5, 0.2, 1.1], [-2.7, 4.0, -1.0, 1.35], [-3.6, 4.0, 0.3, 1.45], [-4.7, 4.1, -0.4, 1.0], [-2.6, 3.2, 1.7, 1.15], [-4.0, 3.5, 1.5, 0.95]]) { const p = at(w, y, u); bush(p[0], p[1] - s * 0.3, p[2], s, 1); bush(p[0], p[1] - s * 0.3, p[2], s * 0.8, 2); }
}

/* what grows on it */
function* growth(M) {
  const R = rng('coast:headland:green'), S = SURF.cloth; M.home();
  const tuft = (w, v, u, s) => { M.ink([0x66793f, 0x73844a, 0x5a7038][Math.floor(R() * 3)], S, 0.25); for (let i = 0; i < 6; i++) { const a = R() * 6.283, l = s * R.range(0.6, 1.2), dx = Math.cos(a), dz = Math.sin(a), k = 0.05, p = [w + dx * 0.12, v, u + dz * 0.12], t = [w + dx * l * 0.55, v + l, u + dz * l * 0.55], A = [p[0] - dz * k, v, p[2] + dx * k], B = [p[0] + dz * k, v, p[2] - dx * k]; M.tri(A, B, t, 0.6, 0.6, 1.1); M.tri(B, A, t, 0.6, 0.6, 1.1); } };
  const pink = (w, v, u) => { M.ink(0xc98aa0, S, 0.2); const h = R.range(0.2, 0.36), r = 0.07; for (const [a, b] of [[r, 0], [0, r]]) { M.quad([w - a, v + h - r, u - b], [w + a, v + h - r, u + b], [w + a, v + h + r, u + b], [w - a, v + h + r, u - b]); M.quad([w + a, v + h - r, u + b], [w - a, v + h - r, u - b], [w - a, v + h + r, u - b], [w + a, v + h + r, u + b]); } };
  for (const o of RIBS) for (let i = 0; i < 26; i++) { const a = lerp(0.35, o.end, R()); if (a > o.end) continue; const r = o.r + o.t + 0.04, w = o.w + R.range(-1, 1) * (o.d - 0.2), v = C + Math.sin(a) * r, u = o.s * Math.cos(a) * r; tuft(w, v, u, R.range(0.35, 0.8)); if (R() < 0.4) pink(w, v, u); }
  yield; for (let i = 0; i < 22; i++) { const w = R.range(-2.5, 2.5), u = R.range(-IN, 1); tuft(w, HEAD.top + 0.04, u, R.range(0.3, 0.6)); if (i % 2) pink(w, HEAD.top + 0.04, u + 0.2); }
  /* where the rings go into the ground they are half overgrown: long grass and low bushes along their backs, and ivy over their sides */
  const bush = (w, v, u, s, tone = 0) => { const n = Math.round(34 * s); for (let i = 0; i < n; i++) { const a = R() * 6.283, e = R() * 1.35, r = s * (0.55 + 0.45 * R()), x = w + Math.cos(a) * Math.cos(e) * r, y = v + Math.sin(e) * r * 0.8, z = u + Math.sin(a) * Math.cos(e) * r, q = R.range(0.13, 0.26) * (0.7 + 0.5 * s), b = R() * 6.283, cx = Math.cos(b) * q, cz = Math.sin(b) * q, t = R.range(-0.6, 0.6) * q; M.ink([0x3f5426, 0x4d6430, 0x35481f, 0x5f7238][(i + tone) % 4], S, 0.2); const A = [x - cx, y - t, z - cz], B = [x + cz * 0.6, y - q * 0.7, z - cx * 0.6], D = [x + cx, y + t, z + cz], T = [x - cz * 0.6, y + q * 0.8, z + cx * 0.6]; M.quad(A, B, D, T, 0.7, 0.7, 1, 1).quad(T, D, B, A, 1, 1, 0.7, 0.7); } };
  const ivy = (w, v, u, along, s, wide, long) => { const n = Math.round(wide * long * 7); for (let i = 0; i < n; i++) { const y = R() ** 1.25, x = (R() - 0.5) * wide * (1 - y * 0.6) + Math.sin(y * 7 + u) * 0.4, q = R.range(0.17, 0.33), o = 0.24 + R() * 0.12, yy = v - y * long; M.ink([0x36491f, 0x445a2b, 0x2d401d, 0x55683a][i % 4], S, 0.2);
    const p = along ? (a, b, k = 0) => [w + s * (o + k), yy + b, u + x + a] : (a, b, k = 0) => [w + x + a, yy + b, u + s * (o + k)], A = p(-q, 0.04), B = p(0, -q * 1.2, 0.07), D = p(q, 0.05), T0 = p(0, q, 0.02); if (along ? s < 0 : s > 0) M.quad(A, B, D, T0); else M.quad(D, B, A, T0); } };
  for (const o of RIBS) { yield; const top = Math.min(o.end - 0.05, 0.95), low = o.s < 0 ? 0.42 : 0.04, r = o.r + o.t + 0.04, on = (a, w) => [o.w + w, C + Math.sin(a) * r, o.s * Math.cos(a) * r];
    for (let i = 0; i < 46; i++) tuft(...on(low + (top - low) * R() ** 1.7, R.range(-1, 1) * (o.d - 0.3)), R.range(0.6, 1.15));
    /* the bushes root at its two edges and hang over them; one ring is the way up, and is left clear along its middle */
    for (let i = 0; i < 15; i++) { const e = i % 2 ? 1 : -1; bush(...on(low + (top - low) * R() ** 1.9, e * (o.d - (o.id === 'n1' ? 0.05 : 0.35))), R.range(0.5, o.id === 'n1' ? 0.7 : 1.15), i); }
    for (let i = 0; i < 5; i++) { const a = low + 0.12 + (top - low) * R() * 0.8, e = i % 2 ? 1 : -1, p = on(a, 0); ivy(o.w + e * o.d, p[1] - 0.2, p[2] - o.s * 0.8, true, e, R.range(1.8, 3), R.range(2.4, 5)); } }
  /* and at the foot of the towers and the fallen stones */
  for (let i = 0; i < 26; i++) { const u = R.pick([IN + 0.4 + R() * 8, OUT + 0.3, 21, 28, 35]) + R.range(-0.5, 0.5), w = u > 20 ? R.pick([-1, 1]) * R.range(2.6, 4.2) : R.pick([-1, 1]) * (DEEP + R.range(0.3, 0.9)), [x, z] = world(F, w, u); if (u > IN + 0.8 && u < IN + 2.8) continue; bush(w, heightAt(x, z) - F.y - 0.1, u, R.range(0.4, 0.9), i); }
  yield; thorn(M, bush, R);
  ivy(-DEEP, 48.6, -11.4, true, -1, 4, 17); ivy(-DEEP, 40, 11.4, true, -1, 4, 14); ivy(DEEP, 44, -11.6, true, 1, 3.4, 16); ivy(DEEP, 34, 10.7, true, 1, 4.4, 19); ivy(DEEP, 47, -10.6, true, 1, 4.2, 24); ivy(0, 43, -OUT, false, -1, 5, 5); ivy(1, 29, OUT, false, 1, 6, 7); ivy(-HEAD.d + 0.3, 42.6, -2.2, true, -1, 4, 5); ivy(DEEP - 2, 22, -IN, false, 1, 3, 12); ivy(-3, 26, IN, false, -1, 4, 15);
}

export function* buildArch(g, zone) {
  /* the four that stand off are set by the ground each stands on */
  /* and a fallen one lies in the lowest ground under its corners, so that none hangs off the slope */
  LOOSE.forEach((b, i) => { if (i < 3 || b[4] > 5) return; const c = Math.cos(b[6]), q = Math.sin(b[6]); let lo = 1e9; for (const e of [-1, 1]) for (const f of [-1, 1]) { const [x, z] = world(F, b[0] + e * b[3] * c + f * b[5] * q, b[2] - e * b[3] * q + f * b[5] * c); lo = Math.min(lo, heightAt(x, z)); } b[1] = lo - F.y + b[4] * 0.62; });
  for (const b of LOOSE) if (b[4] > 5) { const [x, z] = world(F, b[0], b[2]); b[1] = heightAt(x, z) - F.y + b[4] - 1.6; }
  const parts = [...tower(-1), ...tower(1), over(), ...RIBS.map(rib)], near = new Great(3714, true, F), far = new Great(3714, false, F), steps = new Great(3715, true, F), sign = new Great(3716, true, F); sign.surfAt = null;
  yield; for (const M of [near, far]) { for (const p of parts) { p.draw(M); yield; } head(M); yield; LOOSE.forEach((b, i) => M.loose(b, i * 5)); }
  yield; for (const p of parts) p.solid(zone, F); headSolid(zone); for (const b of LOOSE) looseSolid(zone, F, b);
  solid(zone, F, THORN[0] - 0.1, THORN[1], 0.3, 0.3, -9, heightAt(...world(F, ...THORN)) - F.y + 1.7); stair(steps, zone); yield; yield* growth(near); yield; bands(sign); near.home();
  yield; const a = near.mesh('coast:headland:near'); nearFar(g, 'coast:headland:arch', [F.x, F.y + 22, F.z], a, far.mesh('coast:headland:far'), 170);
  g.add(steps.mesh('coast:headland:steps')); const s = sign.mesh('coast:headland:signs'); s.material = writing(); g.add(s);
}
/* how lit its signs are at an hour: nothing by day or in the dead of night, up at dusk and before sunrise */
export const litAt = (h) => Math.max(sat((h - 17.8) / 0.6) * sat((21.6 - h) / 1.4), sat((h - 4.4) / 0.8) * sat((6.6 - h) / 0.8));
