/* global THREE */
// The old stones: where a power is earned (Session 3826). Michael, 27 Dec 2026: "These Stones should all be VERY noticeable and distinct, and
// clearly magical in some way"; and of the gates, "Needs to look like it was carved out of stone, with glowing script / 'code' etched into it".
//
// WHAT ONE IS. A piece torn out of a great gate's face, and set up or fallen where it is. A spine: tall slabs split from top to bottom, a line of light
// down the split, and at the height of a hand the socket, the round thing the whole circle once turned about. And to one side of it what is left of the
// circle: lengths of its rings, broken at both ends, that touch neither the spine nor the ground nor one another, but stand in the air where they always
// stood. Script is cut deep in every face, in rows, and the light is in the bottom of the cut. The eye finishes the circle; so does fx/awaken.js.
// Asleep the rings have slipped out of line and lie closer, and a slow light goes through the script now and then: enough to be seen from a hundred metres.
// As you come near the script lights line by line from the outermost in toward the socket, and dust or drops lift from the ground. Awake the rings stand
// apart and in line, with light between them. Yours, it is lit for good, and quiet.
//
// THE FAMILY is `KIN`, one row a magic: its stone, its light, its rings, and how it moves. Wind's is tall and pale: the spine is most of it, split up its whole height, the
// rings thin, up one side like a wing, their ends blown off and hanging where they broke; the light is white and runs outward in gusts. Water's is low and
// dark and worn round: the rings come up out of the ground on one side and go over like a wave, each further than the one in it, with pieces falling off
// the lip; the light is pale sea-green, slow, and runs inward and gathers.
// ANOTHER SCHOOL IS A ROW: `light` from GLOW (world/glow.js), `ink` its stone dark and pale, `spine`, `rings`, `off` and `far` its shape (below), and `torn`,
// which side the light starts from; then its piece in tools/elementpieces.py for what its moment sounds like (all six are there; core/elementpiece.js), a branch in `air` and in `arrive`
// (fx/awaken.js) for what its element does. Without them it falls back on the wind's. Give it an outline of its
// own first: at a hundred metres a stone is its outline. What was in mind and was not built or drawn: stone's square and leaning together, nothing in the
// air; fire's burst outward from the socket on every side; shadow's with the socket gone and the rings round a hole; light's whole, and thin as glass.
// WHO BUILDS ON THIS, and what each needs (all through game/earned.js, whose head has every option):
//   open ground (the ring fort)   form 'great', `yaw` (its written face looks along local −z), `when`; nothing else
//   a tower's top, a small room   form 'small', and `size` where the roof is low (its rings reach `size` from a socket 1.3 m up); `grown: 0` where nothing grows (ice, the sea)
//   a slab that lies face down    form 'flat', `size`, `thick`, `grown: 0`, `reveal: false`; put `st.g` where it is to turn, and call `st.reveal()` as it is turned
//   a gate, with no stone at all  `lightInto({ zone, heart, floor, magic, into }, then)`, after its own flag is set
// In each the move is had from the touch, `then` comes about four seconds later, and a check must run on that long.
// THE FORMS are `FORMS`: great (open ground), small (a room, a stair), and flat (the same rings laid as a round slab, which turn in their bed).
// It is drawn by one material a stone (`stoneOf`), one mesh a ring and one a broken piece; the states are numbers handed to it (`tick`, from game/earned.js), and it keeps none.
import { G } from '../game/ctx.js';
import { lambert } from '../render/shared.js';
import { GLOW } from './glow.js';
import { Zones } from './collide.js';

const PI = Math.PI, TAU = PI * 2, D = PI / 180, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k);

/* rings: [from, to (of the whole's reach), its two ends in degrees (90 is straight up), how thick, how far it has slipped asleep (degrees)].
   `off`: pieces broken off an end, [ring, which end, how far, how long] in degrees; `open`: how far the rings stand apart awake, a ring; `rock`: how they
   move awake, degrees and how often; `drift`: how far, asleep, the broken pieces wander, and how fast; `run`: how the light goes: + outward, − inward; `flow`: the stripe's length and pace; `ink`: the stone, dark and pale; `worn`: how round */
export const KIN = {
  wind: { torn: 0.47, light: GLOW.wind, ink: [0xbab4a4, 0xe6e0ce], worn: 0.05, open: 0.02, rock: [0.4, 0.9], drift: [1, 0.42], run: 1, flow: [1.7, 0.62], seed: 5, damp: 0,
    spine: [[-0.175, -0.012, -0.36, 1.02, 0.62, 0], [0.012, 0.165, -0.36, 0.74, 0.6, 0.015], [0.016, 0.16, 0.8, 0.98, 0.56, -0.05]],
    rings: [[0.24, 0.37, -26, 52, 0.4, -9], [0.39, 0.54, -8, 60, 0.38, 8], [0.56, 0.72, 14, 66, 0.35, -7], [0.74, 0.9, 32, 70, 0.32, 6], [0.92, 1.1, 46, 73, 0.29, -5]],
    off: [[4, 0, 5, 6], [4, 0, 15, 3], [3, 0, 6, 5], [2, 0, 7, 5], [1, 0, 9, 5]], far: [[0.39, 0.54, 128, 158, 0.36, 10], [0.74, 0.9, 112, 126, 0.3, -8]] },
  water: { torn: 0.0, light: GLOW.water, ink: [0x718078, 0xacb8ab], worn: 0.11, open: 0.028, rock: [0.8, 0.42], drift: [0.55, 0.27], run: -1, flow: [2.6, 0.34], seed: 9, damp: 1,
    spine: [[-0.15, -0.012, -0.36, 0.33, 0.62, 0.05], [0.012, 0.15, -0.36, 0.46, 0.62, 0.02]],
    rings: [[0.21, 0.35, -34, 206, 0.52, 6], [0.37, 0.54, 4, 198, 0.52, 8], [0.56, 0.76, 34, 193, 0.5, 10], [0.79, 1.06, 58, 190, 0.48, 11]],
    off: [[3, 0, 4, 6], [3, 0, 13, 3.5], [3, 0, 21, 2], [2, 0, 6, 6], [2, 0, 17, 3], [1, 0, 9, 7]], far: [] },
  /* stone's: nothing of it in the air. Three square slabs grown together, the middle one highest, and the rings thick and close, coming up out of the ground on either side to lean on them (Session 4046) */
  stone: { torn: -0.06, light: GLOW.stone, ink: [0x54545a, 0x8d8a84], worn: 0.03, open: 0.004, rock: [0.12, 0.2], drift: [0, 0.2], run: -1, flow: [2.1, 0.16], seed: 13, damp: 0,
    spine: [[-0.33, -0.115, -0.36, 0.6, 0.8, -0.03], [-0.105, 0.115, -0.36, 0.86, 0.92, 0], [0.125, 0.35, -0.36, 0.5, 0.84, 0.035]],
    rings: [[0.37, 0.55, -44, 58, 0.72, 1.5], [0.57, 0.78, -30, 40, 0.8, -1.2], [0.8, 1.04, -22, 21, 0.88, 1]],
    off: [], far: [[0.37, 0.55, 128, 224, 0.72, 0], [0.57, 0.78, 146, 210, 0.8, 0], [0.8, 1.04, 163, 202, 0.88, 0]] },
};
export const kinOf = (magic) => KIN[magic] || KIN.wind;
/* how far the rings reach from the socket, and how high the socket is, metres */
export const FORMS = { great: { r: 5.3, up: 1.45 }, small: { r: 2.7, up: 1.3 }, flat: { r: 1.25, up: 0, thick: 0.4 } };

/* ---- the shape: corners, with their own measure (`aU`: metres along a ring, metres across it, what the surface is; `aV`: how far out, 0 to 1, and which ring) */
const hash = (a, b, c) => { let v = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1442695041); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
export class Cut {
  constructor(R) { this.R = R; this.p = []; this.n = []; this.u = []; this.v = []; }
  tri(a, b, c, k, n) { const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...m); if (l < 1e-7) return; m = m.map((q) => q / l);
    [a, b, c].forEach((q, i) => { this.p.push(q[0], q[1], q[2]); const w = n ? n[i] : m; this.n.push(w[0], w[1], w[2]); this.u.push(q[3] || 0, q[4] || 0, k); this.v.push(Math.hypot(q[0], q[1]) / this.R, this.ring || 0); }); }
  quad(a, b, c, d, k, n) { this.tri(a, b, c, k, n && [n[0], n[1], n[2]]); this.tri(a, c, d, k, n && [n[0], n[2], n[3]]); }
  /* a length of a ring: from r0 to r1, between two angles, `d` thick, both faces cut for the script, both ends torn */
  arc(r0, r1, a0, a1, d, seed, o = {}) {
    const W = r1 - r0, c = Math.min(o.worn || 0.05, W * 0.2, d * 0.3), m = c + W * 0.09, sunk = Math.min(0.055, d * 0.16), nr = Math.max(3, Math.round(W / 0.2)), h = d / 2, jag = o.jag ?? 0.32;
    const tear = (r, z, e) => (jag ? (hash(Math.floor(r * 3.1 + 40), Math.floor(z * 4.3 + 40), seed + e * 17) - 0.5) * jag * 1.5 + (hash(Math.floor(r * 9), Math.floor(z * 9 + 90), seed + e * 31) - 0.5) * jag * 0.45 : 0) / Math.max(r, 0.3);
    /* the section, round from the inner edge over the front (−z), the outer edge and the back: [r, z, what the stretch up to it is] */
    const L = [[r0, -h + c, 0], [r0 + c, -h, 0], [r0 + m, -h, 0], [r0 + m, -h + sunk, 0, 1]]; for (let i = 1; i <= nr; i++) L.push([r0 + m + (W - 2 * m) * i / nr, -h + sunk, 1]); L.push([r1 - m, -h, 0], [r1 - c, -h, 0], [r1, -h + c, 0], [r1, h - c, 3], [r1 - c, h, 0], [r1 - m, h, 0], [r1 - m, h - sunk, 0, 1]);
    for (let i = nr - 1; i >= 0; i--) L.push([r0 + m + (W - 2 * m) * i / nr, h - sunk, 1]); L.push([r0 + m, h, 0], [r0 + c, h, 0], [r0, h - c, 0], [r0, -h + c, 3]);
    const rm = (r0 + r1) / 2, wide = W - 2 * m, rows = Math.max(1, Math.round(wide / (o.sign || 0.23))), n = Math.max(!o.straight && a1 - a0 > 6 ? 48 : 2, Math.round((a1 - a0) * (o.straight ? 1 : (r0 + r1) / 2) / (o.straight ? 1.2 : this.R < 4 ? 0.17 : 0.3))), st = o.straight, T = (r, z, e) => tear(r, z, e) * (st ? Math.max(r, 0.3) : 1), at = (q, u) => { const a = mix(a0 - T(q[0], q[1], 0), a1 + T(q[0], q[1], 1), u); return [st ? q[0] : Math.cos(a) * q[0], st ? a : Math.sin(a) * q[0], q[1], st ? a : a * rm, q[2] === 1 || q[3] ? (q[0] - r0 - m) / wide * rows * (o.sign || 0.23) : q[0] - rm, a]; };
    for (let j = 1; j < L.length; j++) { const A = L[j - 1], B = L[j], dr = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dr, dz) || 1, nr_ = dz / l, nz = -dr / l, N = (a) => (st ? [nr_, 0, nz] : [Math.cos(a) * nr_, Math.sin(a) * nr_, nz]);
      for (let i = 0; i < n; i++) { const p = at(A, i / n), q = at(B, i / n), r = at(B, (i + 1) / n), s = at(A, (i + 1) / n), g = (w) => { const v = N(w[5]); return [v[0], v[1], v[2]]; }; this.quad(p, q, r, s, B[2], [g(p), g(q), g(r), g(s)]); } }
    /* the ends: the break itself, finer than the faces, darker in its hollows */
    for (const e of [0, 1]) { const zs = [-h, -h / 2, 0, h / 2, h], k = nr + 2, P = []; for (let i = 0; i <= k; i++) { const r = r0 + W * i / k; P.push(zs.map((z) => { const zz = clamp(z, -h + (i === 0 || i === k ? c : 0), h - (i === 0 || i === k ? c : 0)), edge = i === 0 || i === k || Math.abs(z) === h, t = T(r, zz, e) - (edge ? 0 : (hash(i, z * 40, seed + e) - 0.3) * jag * 0.35 / (st ? 1 : Math.max(r, 0.3))), a = e ? a1 + t : a0 - t; return [st ? r : Math.cos(a) * r, st ? a : Math.sin(a) * r, zz, r * 1.3, zz * 1.3]; })); }
      for (let i = 0; i < k; i++) for (let z = 0; z < 4; z++) e ? this.quad(P[i][z], P[i][z + 1], P[i + 1][z + 1], P[i + 1][z], 2) : this.quad(P[i][z], P[i + 1][z], P[i + 1][z + 1], P[i][z + 1], 2); }
    return this;
  }
  /* a rough block, half in the ground: x, y, z its middle; half sizes; how it is turned */
  block(x, y, z, a, b, c, ry, rz, seed) {
    const cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz), P = (i, j, k) => { const w = 0.82 + 0.3 * hash(i + 3, j * 5 + 7, seed + k * 11); let X = i * a * w, Y = j * b * w, Z = k * c * w; [X, Y] = [X * cz - Y * sz, X * sz + Y * cz]; return [x + X * cy + Z * sy, y + Y, z - X * sy + Z * cy, i * a + k * c, j * b]; };
    const F = [[[-1, -1, -1], [-1, 1, -1], [1, 1, -1], [1, -1, -1]], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]]];
    for (const f of F) this.quad(...f.map((q) => P(...q)), 2); return this;
  }
  mesh(name, material) { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['aU', this.u, 3], ['aV', this.v, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, material); m.name = name; m.castShadow = m.receiveShadow = true; return m; }
}

/* ---- how it is drawn. The script is cut: each sign has a wall and a floor, takes the sun on its edge, and the light is in the bottom of it.
   uSt: asleep to awake; how near you are; the moment's own light; yours. uFl: which way the light goes, a stripe's length, its pace, how round it is worn */
export const SIGNS = /* glsl */`
float hashS(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
/* one sign: a stem, and up to three bars off it, struck straight with a chisel. One of twenty-four, by its number, so that the same ones come round again */
float strokes(vec2 f, float n, float e){
  float h1 = hashS(vec2(n, 3.0)), h2 = hashS(vec2(n, 11.0)), h4 = hashS(vec2(n, 41.0)), x0 = h1 < 0.3 ? 0.5 : h1 < 0.75 ? 0.22 : 0.78, t = 0.1, y0 = h4 < 0.22 ? 0.45 : 0.06, y1 = h4 > 0.78 ? 0.6 : 0.94, k = smoothstep(t + e, t - e, abs(f.x - x0)) * smoothstep(y0 - e, y0 + e, f.y) * smoothstep(y1 + e, y1 - e, f.y);
  for (int i = 0; i < 3; i++) { float fi = float(i), hb = hashS(vec2(n, 60.0 + fi)), y = 0.86 - 0.36 * fi, sd = h1 < 0.3 ? (hb < 0.66 ? 1.0 : -1.0) : h1 < 0.75 ? 1.0 : -1.0, l = 0.3 + 0.36 * hashS(vec2(n, 80.0 + fi)), dx = (f.x - x0) * sd;
    k = max(k, step(0.4, hb) * smoothstep(-e, e, dx) * smoothstep(l + e, l - e, dx) * smoothstep(0.075 + e, 0.075 - e, abs(f.y - y - (h2 > 0.6 ? 0.25 * dx : 0.0)))); }
  return min(k, 1.0);
}
/* line ln, column col of a page cols wide: x how deep the cut is, y whether anything is written there at all. Lines go in blocks of six with a blank after: the
   head of a block stands out and begins with one of a few signs, what follows is set in, once or twice, no two lines are as long, and there are gaps in them */
vec2 lineAt(float ln, float cx, float fy, float cols, float seed, float e){
  float col = floor(cx), blk = floor(ln / 7.0), in_ = ln - blk * 7.0, hb = hashS(vec2(blk + 7.0, seed + 1.0)), hl = hashS(vec2(ln + 31.0, seed + 2.0)), step_ = cols > 9.5 ? 2.0 : 1.0;
  float dent = in_ < 0.5 ? 0.0 : step_ * (in_ < 5.5 ? 1.0 + step(0.5, hashS(vec2(floor(in_ * 0.5) + 3.0, blk + seed))) : 0.0), len = dent + 2.0 + floor((cols - dent - 1.0) * (0.3 + 0.75 * hl));
  float on = step(dent, col) * step(col, min(len, cols) - 0.5) * step(in_, 5.5) * step(0.0, cx); on *= 1.0 - step(hashS(vec2(col + 17.0, ln * 1.7 + seed)), 0.17) * step(dent + 1.5, col);
  float n = abs(col - dent) < 0.5 ? floor(hb * 4.0) : floor(hashS(vec2(col * 1.3 + 5.0, ln + seed * 3.0 + 9.0)) * 24.0); vec2 f = vec2((fract(cx) - 0.08) / 0.84, (fy - 0.13) / 0.74);
  return vec2(strokes(f, n, e * 1.4) * step(0.0, f.x) * step(f.x, 1.0) * step(0.0, f.y) * step(f.y, 1.0) * on, on);
}
/* along a course (a ring, the ground): p.x along it and p.y across, both in lines' heights; a page of it, then the next */
vec2 courseAt(vec2 p, float e, float lane){ float cx = p.x / 0.62 + lane * 9.0, pg = floor(cx / 21.0); return lineAt(6.0 - floor(p.y) + hashS(vec2(pg + 50.0, lane)) * 40.0 - fract(hashS(vec2(pg + 50.0, lane)) * 40.0), cx - pg * 21.0, fract(p.y), 19.0, lane + 4.0, e); }
float signAt(vec2 p, float e, float lane){ return courseAt(p, e, lane).x; }`;
export const FACE = /* glsl */`
  vec3 wn = normalize(vWN), wp = vWPos; vec2 q = vU.xy; float kind = vU.z, n1 = texture2D(noiseTex, q * 0.07 + vV.y * 0.31).r, n2 = texture2D(noiseTex, q * 0.31 + vV.y * 0.17).g, n3 = texture2D(noiseTex, q * 1.13).b;
  /* one block from the next, a course of them round each ring */
  float bx = q.x / 1.3 + vV.y * 0.37, f = fract(bx), tone = texture2D(noiseTex, vec2(floor(bx) * 0.137, vV.y * 0.219 + 0.1)).a, jw = max(0.012, fwidth(bx)), joint = kind < 1.5 ? smoothstep(0.0, jw, f) * smoothstep(1.0, 1.0 - jw, f) : 1.0;
  vec3 st = mix(uInk0, uInk1, clamp(0.25 + 0.5 * tone + 0.35 * (n1 - 0.5) + 0.3 * (n3 - 0.5), 0.0, 1.0)); st *= mix(1.0 - 0.5 * clamp(0.02 / jw, 0.2, 1.0), 1.0, joint);
  st *= 0.8 + 0.34 * texture2D(noiseTex, vec2((wp.x + wp.z) * 0.23, wp.y * 0.031)).r;                                               /* where the rain runs */
  st = mix(st, st * vec3(1.16, 1.18, 1.0) + 0.02, 0.5 * smoothstep(0.62, 0.8, n2 + 0.2 * n3)); 
  /* its age: grime that has gathered at the joints and along the edges of the sunk face, stains run down from them, lichen in patches, and warm where the sun has had it */
  float gr = texture2D(noiseTex, wp.xy * vec2(0.9, 0.11) + wp.z * 0.7).g, edge = kind > 0.5 && kind < 1.5 ? 0.0 : 1.0, nearJ = kind < 1.5 ? 1.0 - smoothstep(0.0, 0.16, min(f, 1.0 - f) - 0.1 * (n2 - 0.4)) : 0.0;
  st = mix(st, st * vec3(1.2, 1.03, 0.76), 0.75 * smoothstep(0.42, 0.62, n1 + 0.2 * (n3 - 0.5)));
  st *= 1.0 - uGrown * 0.55 * smoothstep(0.5, 0.72, gr + 0.16 * (n2 - 0.5)); st *= 1.0 - 0.4 * nearJ;
  st = mix(st, vec3(0.13, 0.15, 0.065) * (0.8 + 0.6 * n3), uGrown * clamp(nearJ * smoothstep(0.42, 0.62, n1 + 0.3 * n3), 0.0, 1.0) * 0.75);
  float lich = smoothstep(0.6, 0.68, texture2D(noiseTex, q * 0.43 + vV.y * 0.23 + 0.4).r) * smoothstep(0.35, 0.6, n3 + 0.2); st = mix(st, vec3(0.5, 0.47, 0.27) * (0.7 + 0.5 * n3), lich * 0.5 * uGrown * (0.45 + 0.55 * edge));
  if (kind > 1.5 && kind < 2.5) st *= 0.62 + 0.75 * n3 * n2 + 0.1;                                                                    /* the break */
  float moss = smoothstep(0.3, 0.75, wn.y) * smoothstep(0.35, 0.6, n1 + 0.25 * n2) + uDamp * smoothstep(1.7, 0.1, wp.y - uFoot - n1) * smoothstep(0.3, 0.6, n2); st = mix(st, vec3(0.11, 0.145, 0.05) * (0.7 + 0.6 * n3), clamp(moss * 1.25, 0.0, 1.0) * 0.85 * uGrown);
  cutK = 0.0; cutW = 0.0;
  if (kind > 0.5 && kind < 1.5) { float px = max(fwidth(q.x), fwidth(q.y)) / uSize, e = clamp(px * 0.7, 0.012, 0.3), lane = mod(floor(vV.y + 0.5), 20.0), cols = floor((vV.y + 0.5) / 20.0), far = smoothstep(0.2, 0.6, px); vec2 z = q / uSize;
    /* a slab of the spine is a page: lines across it, one under another. A ring's lines go round with it */
    vec2 w = cols > 0.5 ? lineAt(floor(-z.x) + 60.0, cols - z.y / 0.62, fract(z.x), cols, lane, e) : courseAt(z, e, lane);
    cutW = mix(w.x, 0.36 * w.y, far); cutK = cutW; st *= mix(0.94, 0.13, cutW); }
  diffuseColor.rgb = st;`;
export const BUMP = /* glsl */`
  if (vU.z > 0.5 && vU.z < 1.5) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); float hx = dFdx(cutW) * -0.022, hy = dFdy(cutW) * -0.022; vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 g = sign(det) * (hx * r1 + hy * r2); normal = normalize(max(abs(det), 1e-9) * normal - g); }`;
const LIGHT = /* glsl */`{
  float lane = mod(vV.y, 20.0), out_ = vV.x, night = 0.55 + 0.45 * uNight, far = smoothstep(14.0, 50.0, length(vViewPosition));
  /* the light that goes through it: always a little, slow; from the edge in as you come near; and all of it awake */
  float along = out_ * uReach * uFl.x + vU.x * 0.16 + lane * 0.6, ph = fract(along / uFl.y - uTime * uFl.z), run = smoothstep(0.0, 0.05, ph) * smoothstep(0.42, 0.0, ph);
  float dream = fract(out_ * 0.55 * uFl.x + 0.03 * vU.x - uTime * 0.125), sleep = smoothstep(0.0, 0.06, dream) * smoothstep(0.34, 0.04, dream);
  /* asleep its blocks of writing breathe one after another, so that a third of it or more is always lit, and a pulse goes through all of it every eight seconds */
  float bk = vU.x / (uSize * 7.0), breath = smoothstep(0.42, 0.86, 0.5 + 0.5 * sin(6.283 * (uTime * 0.1 + hashS(vec2(floor(bk) + 40.0, floor(lane + 0.5)))))), dist = smoothstep(40.0, 170.0, length(vViewPosition)); sleep = max(sleep, 0.62 * breath);
  float lit = smoothstep(0.0, 0.12, uSt.y * 1.15 - (1.0 - out_) * 0.92 - 0.05 * n3L(vU.xy));
  float asleep = (0.14 + 1.5 * sleep) * (1.0 - 0.45 * lit) * (1.0 + (0.7 + 2.6 * dist) * uNight) + lit * (0.12 + 0.62 * run) + far * (0.4 + 1.3 * sleep), awake = 0.42 + 3.4 * run + 0.6 * far, yours = 0.34 + 0.3 * run + 0.4 * far;
  float str = mix(mix(asleep, awake, uSt.x), yours, uSt.w) * mix(1.25, 1.0, uNight) + uSt.z * (1.6 + 2.6 * run);
  vec3 c = mix(uLight, uLight * 1.1 + 0.06, clamp(run + uSt.z, 0.0, 1.0));
  if (vU.z > 0.5 && vU.z < 1.5) outgoingLight += c * str * (cutK * 1.5 + 0.022 * (0.3 + uSt.x + uSt.z));
  else if (vU.z > 2.5) { float gap = mix(0.12 * lit, 0.75, uSt.x) * (1.0 - 0.6 * uSt.w) + uSt.z * 1.6; outgoingLight += c * gap * night * (0.35 + 0.4 * run) * uEdge; }
}`;
const col = (hex) => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b); };
export function stoneOf(K, o) {
  const u = { uSt: { value: new THREE.Vector4(0, 0, 0, 0) }, uFl: { value: new THREE.Vector4(K.run, K.flow[0], K.flow[1], K.worn) }, uLight: { value: new THREE.Vector3(...K.light) }, uInk0: { value: col(K.ink[0]) }, uInk1: { value: col(K.ink[1]) }, uSize: { value: o.size }, uReach: { value: o.r }, uFoot: { value: o.y }, uDamp: { value: K.damp }, uEdge: { value: o.form === 'flat' ? 0.22 : 1 }, uGrown: { value: o.grown ?? 1 } };
  const m = lambert({}, { key: 'oldstone', uniforms: u, vpars: 'attribute vec3 aU; attribute vec2 aV; varying vec3 vU; varying vec2 vV; varying vec3 vWN;', vnormal: 'vU = aU; vV = aV; vWN = mat3(modelMatrix) * normal;',
    fpars: `varying vec3 vU; varying vec2 vV; varying vec3 vWN; uniform sampler2D noiseTex; uniform vec4 uSt; uniform vec4 uFl; uniform vec3 uLight; uniform vec3 uInk0; uniform vec3 uInk1; uniform float uSize; uniform float uReach; uniform float uFoot; uniform float uDamp; uniform float uEdge; uniform float uGrown; uniform float uNight; float cutK; float cutW; float n3L(vec2 q){ return texture2D(noiseTex, q * 0.21).r; }\n${SIGNS}`,
    fcolor: `{${FACE}}`, fnormal: BUMP, flight: LIGHT });
  m.userData.u = u; return m;
}

/* ---- one of them, built. `o`: earnStone's own (game/earned.js). Its middle, its socket, is the group's own origin raised by `up` */
export function buildOldStone(o) {
  const K = kinOf(o.magic), F = FORMS[o.form || 'great'], flat = o.form === 'flat', r = o.size || F.r, up = F.up, g = new THREE.Group(), yaw = o.yaw || 0, y = o.y; g.name = o.id;
  g.position.set(o.x, y, o.z); g.rotation.y = yaw; const sign = flat ? 0.13 : r > 4 ? 0.23 : 0.155, mat = stoneOf(K, { form: o.form, size: sign, r, y, grown: o.grown }), list = [], turn = new THREE.Group(); turn.position.y = up; g.add(turn);
  if (flat) turn.rotation.x = -PI / 2;
  /* a piece broken off: a mesh of its own about its own middle, so that it can wander and tilt by itself */
  const loose = (C, i, a, rm, n, far) => { const m = C.mesh(o.id + ':piece' + list.length, mat), x = Math.cos(a) * rm, y = Math.sin(a) * rm; m.geometry.translate(-x, -y, 0); m.geometry.computeBoundingSphere(); turn.add(m); list.push({ m, i, dir: [Math.cos(a), Math.sin(a)], slip: 0, at: [x, y], n, far, w: hash(i, n * 10, 77) * 6.28 }); };
  const full = flat ? 1 / K.rings[K.rings.length - 1][1] : 1;
  K.rings.forEach((q, i) => {
    const C = new Cut(r); C.ring = i + 1; const seed = K.seed * 100 + i * 7, o2 = { worn: K.worn * Math.min(1, r / 4), sign }, d = (flat ? F.thick : q[4] * r / 5.3 * 1.25);
    if (flat) C.arc(q[0] * r * full, q[1] * r * full - (i < K.rings.length - 1 ? 0.02 : 0), 0, TAU, o.thick || F.thick, seed, { jag: 0, worn: 0.03, sign });
    else { C.arc(q[0] * r, q[1] * r, q[2] * D, q[3] * D, d, seed, { ...o2, jag: 0.34 * r / 5.3 + 0.1 }); for (const [n, e, gap, len] of K.off) if (n === i) { const s = e ? 1 : -1, a = (e ? q[3] : q[2]) + s * gap, b = a + s * len, k = 0.62 + 0.3 * hash(n, gap, 5), m = (q[0] + q[1]) / 2, w = (q[1] - q[0]) / 2 * k, C = new Cut(r); C.ring = i + 1; C.arc((m - w) * r, (m + w) * r, Math.min(a, b) * D, Math.max(a, b) * D, d * 0.8, seed + gap, { ...o2, jag: 0.4 * r / 5.3 }); loose(C, i, (a + b) / 2 * D, m * r, gap / 5, 0); } }
    if (!flat && i < K.far.length) { const w = K.far[i], C = new Cut(r); C.ring = i + 1; C.arc(w[0] * r, w[1] * r, w[2] * D, w[3] * D, w[4] * r / 5.3 * 1.25, seed + 3, { ...o2, jag: 0.4 * r / 5.3 }); loose(C, i, (w[2] + w[3]) / 2 * D, (w[0] + w[1]) / 2 * r, 1, 1); }
    const m = C.mesh(o.id + ':ring' + i, mat), mid = ((q[2] + q[3]) / 2) * D; turn.add(m); list.push({ m, q, i, dir: flat ? [0, 0] : [Math.cos(mid), Math.sin(mid)], slip: q[5] * D });
  });
  /* the socket, and the spine it is cut in: slabs split from top to bottom, with a line of light down the split */
  { const C = new Cut(r), k = flat ? K.rings[0][0] * r * full * 0.9 : 0.42 * Math.min(1, 0.45 + r / 9), d = flat ? o.thick || F.thick : 0.68 * r / 5.3 * 1.25 + 0.16; C.ring = 0; C.arc(k * 0.46, k, 0, TAU, d, 1, { jag: 0, worn: 0.03, sign: sign * 0.8 }); C.arc(0.001, k * 0.36, 0, TAU, d * 0.92, 1, { jag: 0, worn: 0.02 }); const m = C.mesh(o.id + ':socket', mat); turn.add(m);
    if (!flat) { const B = new Cut(r), s = Math.min(1, r / 4); K.spine.forEach(([x0, x1, y0, y1, th, lean], i) => { const C = new Cut(r); C.ring = 7 + i + 20 * Math.max(2, Math.round(Math.max(1, Math.round((x1 - x0) * r * 0.8 / sign)) / 0.62)); C.arc(x0 * r, x1 * r, y0 * r, y1 * r, th * r / 5.3 * 1.25, 40 + i, { straight: true, worn: K.worn, sign, jag: 0.8 * r / 5.3 }); const m = C.mesh(o.id + ':spine' + i, mat); m.rotation.z = lean; turn.add(m); });
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.5, w = (0.95 + 0.6 * hash(i, 3, K.seed)) * s; B.block(Math.cos(a) * w * 1.4, 0.02 * s, Math.sin(a) * w * 0.9, (0.2 + 0.2 * hash(i, 1, 4)) * s, (0.13 + 0.14 * hash(i, 2, 4)) * s, (0.18 + 0.12 * hash(i, 5, 4)) * s, a * 1.7, (hash(i, 6, 4) - 0.5) * 0.7, i + 20); } const f = B.mesh(o.id + ':foot', mat); g.add(f); } }
  (o.parent || G.scene).add(g); const solid = !flat && o.zone ? solids(o, K, r, up, yaw, y) : [];
  const u = mat.userData.u.uSt.value, st = { k: 0, m: 0 };
  return { g, turn, solid, rings: list, material: mat, kin: K, r, heart: [o.x, y + (flat ? 0.1 : up), o.z],
    /* near one that is not yet yours, dust or drops lift from the ground about it: slowly asleep, and more awake */
    stir(dt, s) {
      const F = G.fx, k = s.near * (0.35 + 0.65 * s.k); if (!F || !dt || s.had() || k < 0.03 || G.noDraw) return; const L = K.light, w = flat ? r * 1.4 : r * 0.8, c = Math.cos(yaw), n = Math.sin(yaw);
      for (let i = Math.random() < dt * 26 * k ? 1 : 0; i--;) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()), X = Math.cos(a) * w * d, Z = Math.sin(a) * w * 0.6 * d; F.glow.emit(o.x + X * c + Z * n, y + 0.05, o.z - X * n + Z * c, K.damp ? 0 : 0.35 * c, 0.25 + Math.random() * 0.4, K.damp ? 0 : -0.35 * n, 2.6, 0.022 + 0.02 * Math.random() * (1 + K.damp), L[0] * 0.7, L[1] * 0.7, L[2] * 0.7, 0.9, K.damp ? -0.05 : -0.12, 0.2); }
    },
    /* each frame: `s.k` asleep to awake, `s.near`, `s.glow` the moment's light (fx/awaken.js), `s.wide` how far the rings are thrown open by it */
    tick(dt, s) {
      this.stir(dt, s); const had = s.had(), t = G.t, open = ease(clamp(s.k)), wide = s.wide || 0; st.m += ((had ? 1 : 0) - st.m) * Math.min(1, dt * 0.7); u.set(open, s.near, s.glow || 0, s.glow > 0.01 ? st.m * (1 - Math.min(1, s.glow)) : st.m);
      for (const { m, i, dir, slip, at, n, w: ph } of list) {
        const w = Math.sin(t * K.rock[1] - i * 0.7), a = slip * 1.9 * (1 - open) + K.rock[0] * D * w * open * (0.4 + 0.2 * i) + (s.spin || 0) * (i % 2 ? -1 : 1) * (0.5 + i * 0.16), L = r * K.open * (i + 1) * (0.12 + 0.88 * open + 1.5 * wide) * (flat ? 0 : 1);
        if (at) {   /* adrift asleep, each at its own pace and a little out of the plane; drawn true and still as it wakes */
          const z = 1 - open, k = K.drift[0] * r / 5.3 * z, f = K.drift[1] * (0.8 + 0.4 * Math.sin(ph * 7)), A = K.rock[0] * D * w * open * (0.4 + 0.2 * i) + (s.spin || 0) * (i % 2 ? -1 : 1) * (0.5 + i * 0.16), c = Math.cos(A), q = Math.sin(A), v = 0.2 * k * n;
          m.position.set(at[0] * c - at[1] * q + dir[0] * L + k * 0.2 * Math.sin(t * f + ph) - v, at[0] * q + at[1] * c + dir[1] * L + k * 0.24 * Math.sin(t * f * 0.77 + ph * 2) - v * 0.35, k * (0.16 * Math.sin(t * f * 0.61 + ph * 3) + 0.12 * Math.cos(ph)));
          m.rotation.set(z * K.drift[0] * (0.16 * Math.cos(ph * 2) + 0.11 * Math.sin(t * f + 1)), z * K.drift[0] * (0.2 * Math.sin(ph * 3) + 0.13 * Math.cos(t * f * 0.8)), A + z * K.drift[0] * 0.12 * Math.sin(ph + t * f * 0.5)); continue;
        }
        m.rotation.z = flat ? slip * 4 * (1 - open) + (s.spin || 0) * (i % 2 ? -1 : 1) * 3 : a; m.position.set(dir[0] * L, dir[1] * L + (flat ? 0 : 0.02 * r * wide * w), flat ? 0.05 * wide * (i + 1) : 0);
      }
    } };
}
/* what stops a body: the foot, and each ring where it comes down to where one walks, in uprights */
function solids(o, K, r, up, yaw, y) {
  const Z = Zones[o.zone], out = [], put = (lx, y0, y1, w, d) => out.push(Z.box(o.x + lx * Math.cos(yaw), o.z - lx * Math.sin(yaw), w, d, yaw, y0, y1)); for (const w of K.spine) put((w[0] + w[1]) / 2 * r, Math.max(y - 1, y + up + w[2] * r), y + up + w[3] * r, (w[1] - w[0]) / 2 * r, w[4] * r / 5.3 * 0.62);
  for (const q of [...K.rings, ...K.far]) { const w = 0.28, d = q[4] * r / 5.3 * 0.62; for (let x = -r; x <= r; x += w * 2) { let lo = 1e9, hi = -1e9; for (let a = q[2]; a <= q[3]; a += 2) for (const k of [q[0], q[1]]) { const X = Math.cos(a * D) * k * r, Y = Math.sin(a * D) * k * r + up; if (Math.abs(X - x) < w) { lo = Math.min(lo, Y); hi = Math.max(hi, Y); } } if (hi > 0.1 && lo < hi) put(x, y + Math.max(lo, -1), y + hi + 0.1, w, d); } }
  return out;
}
