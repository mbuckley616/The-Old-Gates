/* global THREE */
/* Ironhaven, the farms outside the walls (Session 3562): what they are drawn and made solid with. Only
   `ironhaven-farms.js` reads this. The city's houses are its own kit's and the vale's cottages are the vale's: these are
   the country's, low and dark, and there are three of them.
   - `longhouse`: a thick dry-stone wall rounded at its corners, and set back on the wall's head a roof of thatch roped
     down with stones, or of turf. House and byre are under the one roof.
   - `cottage`: four square walls, gables that stand up through a roof of rough stone slates, a stack at the end. The great
     barn is one, five times the size.
   - `kiln`: a round tower where corn is dried, under a cone.
   Each is described in a frame of its own (x along its front, +z out of its door, y up from its doorstep) and drawn, made
   solid and made to stand on from the same numbers. It is drawn twice, fine near to and plain far off; `K.out` is there
   on the fine one alone, and takes its windows' lights and its smoke. */
import { drain } from '../core/util.js';
import { SURF } from './kit.js';
import { frame, roll } from './ironhaven-garrison-kit.js';
import { beam, rod } from './ironhaven-outside-kit.js';
import { U, HEAD, FOG, lambert } from '../render/shared.js';
import { G } from '../game/ctx.js';
import * as Land from './land.js';
export { roll };

export const INK = { stone: [0x6b6a67, 0x626364, 0x736f66, 0x5e5f63], quoin: 0x78766e, dark: 0x17171a, glass: 0x1b2026, thatch: [0x716549, 0x665c46, 0x7a6d50, 0x5c5340], turf: [0x4a5530, 0x565a35, 0x434d2b, 0x625c3a], slate: [0x474b53, 0x3f444c, 0x50535a, 0x494a4b],
  timber: 0x4a3a2a, timber2: 0x5b4934, grey: 0x6d675c, door: [0x3f3a35, 0x33424a, 0x4d3129, 0x3e4433], rope: 0x8a7b58, peat: [0x2e221a, 0x261c16, 0x35281e], hay: [0x85754b, 0x7a6b44, 0x918054], straw: 0x94804e, iron: 0x24262a, dung: 0x3a2d1f, water: 0x2b3840, wool: 0xb9b2a2, kale: [0x4c6238, 0x57704a, 0x3f5632] };
const pick = (a, s, i) => a[Math.floor(roll(s, 911, i) * a.length) % a.length];
/* ---------------- the farms' own surface ----------------
   The kit's stone is laid in even courses, as a city's is; a field wall is stones as they came. So these meshes take a
   material of their own, on the kit's own numbers: 2 dry stone, 3 straw (thatch, hay), 4 wood, 5 turf, 6 cloth, 8 rough
   slates, 11 one dressed stone, anything else plain. `finish` lays each face's own two directions on it (`aFace`: along it
   and up it, metres, so that a stone is as long on a wall of any bearing), and rounds what is straw or turf: where faces
   of it meet at less than sixty degrees they are lit as one */
export const TURF = 5;
let mat = null;
export function farmMaterial() {
  return mat || (mat = lambert({ vertexColors: true }, {
    key: 'farms',
    vpars: 'attribute vec2 aSurf, aFace; varying float vId; varying vec2 vF; varying vec3 vWN; uniform sampler2D noiseTex;', vnormal: 'vId = aSurf.x; vF = aFace; vWN = normal;',
    vmain: `if (aSurf.y > 0.0) { float ph = uTime * 2.6 + position.x * 0.9 + position.z * 0.7 + position.y * 1.3; float g = texture2D(noiseTex, position.xz * 0.02 - uTime * 0.04 * uWind.xy).r; transformed.xz += uWind.xy * (sin(ph) * 0.12 + (g - 0.3) * 0.5) * aSurf.y * uWind.z; transformed.y += cos(ph * 1.3) * 0.03 * aSurf.y; }`,
    fpars: /* glsl */`varying float vId; varying vec2 vF; varying vec3 vWN; uniform sampler2D noiseTex;
      vec2 fh(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.xx + p.yx) * p.xy); }`,
    fcolor: /* glsl */`{
      vec3 nn = normalize(vWN), c = diffuseColor.rgb; float far = smoothstep(25.0, 110.0, distance(cameraPosition, vWPos)), n1 = texture2D(noiseTex, vF * 0.06).r, n2 = texture2D(noiseTex, vF * 0.27 + 0.3).g, n3 = texture2D(noiseTex, vF * 1.3).b;
      if (vId > 1.5 && vId < 2.5) {   /* dry stone: cells a hand and a half long, dark between */
        vec2 q = vF / vec2(0.36, 0.17), i = floor(q), f = fract(q); float a = 9.0, b = 9.0; vec2 id = vec2(0.0);
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), h = fh(i + o + 200.0), r = o + 0.18 + 0.64 * h - f; float d = max(abs(r.x) * 0.92 + abs(r.y) * 0.25, abs(r.y) * 0.95 + abs(r.x) * 0.18); if (d < a) { b = a; a = d; id = i + o; } else if (d < b) b = d; }
        vec2 h = fh(id + 91.0); float j = smoothstep(0.0, 0.17, b - a);
        vec3 st = c * (0.66 + 0.5 * h.x) * mix(vec3(1.0), h.y > 0.72 ? vec3(1.12, 1.0, 0.84) : vec3(0.93, 0.98, 1.05), 0.7) * (0.86 + 0.26 * n3) * (1.0 - 0.18 * smoothstep(0.25, 0.6, a));
        st = mix(st, vec3(0.22, 0.225, 0.19), smoothstep(0.7, 0.9, n2 * 0.7 + 0.4 * n3) * 0.4);
        st = mix(st, vec3(0.06, 0.075, 0.03) * (0.7 + 0.6 * n3), smoothstep(0.55, 0.85, n1 + 0.18 * (1.0 - j)) * 0.4);
        c = mix(st * mix(0.34, 1.0, j), c * (0.86 + 0.28 * n2), far * 0.8);
      } else if (vId < 3.5 && vId > 2.5) { float s = texture2D(noiseTex, vec2(vF.x * 2.6, vF.y * 0.16)).r, s2 = texture2D(noiseTex, vec2(vF.x * 0.8, vF.y * 0.07 + 0.4)).g, lay = fract(vF.y * 1.25 + 0.35 * n1 + 0.1 * s);
        c *= mix((0.6 + 0.75 * s) * (0.75 + 0.3 * smoothstep(0.0, 0.22, lay)), 0.93, far * 0.7) * (0.84 + 0.3 * s2); c = mix(c, c * vec3(0.66, 0.72, 0.55), smoothstep(0.5, 0.72, n1) * 0.6);
      } else if (vId < 4.5 && vId > 3.5) c *= 0.7 + 0.5 * texture2D(noiseTex, vF.yx * vec2(0.12, 2.0)).g;
      else if (vId < 5.5 && vId > 4.5) { float b = texture2D(noiseTex, vF * vec2(2.4, 0.7)).r; c *= (0.66 + 0.6 * b) * (0.85 + 0.3 * n2); c = mix(c, vec3(0.12, 0.1, 0.045) * (0.7 + 0.6 * b), smoothstep(0.45, 0.75, n1) * 0.6); }
      else if (vId < 8.5 && vId > 7.5) { float s = texture2D(noiseTex, vF * 0.9).a; c *= 0.7 + 0.3 * s + 0.3 * n3; c = mix(c, vec3(0.17, 0.175, 0.15), smoothstep(0.7, 0.92, n2 * 0.7 + 0.4 * n3) * 0.35); c = mix(c, vec3(0.055, 0.07, 0.028), smoothstep(0.6, 0.85, n1) * 0.4); }
      else if (vId < 11.5 && vId > 10.5) { c *= 0.72 + 0.28 * n2 + 0.24 * n3; c = mix(c, vec3(0.26, 0.265, 0.22), smoothstep(0.68, 0.9, n2 * 0.7 + 0.4 * n3) * 0.35); }
      else c *= 0.88 + 0.22 * n2;
      diffuseColor.rgb = c;
    }`,
  }));
}
/* a panel of something round about (0, 0) of this frame, `m` the way it faces: `draw` lays it, and `finish` runs its
   courses and its light round the whole of it by angle and height, unbroken from panel to panel */
export function round(K, m, r, draw) {
  const M = K.M, from = M.p.length / 3, c = K.w(0, 0); draw(); (M.rounds || (M.rounds = [])).push({ from, to: M.p.length / 3, x: c[0], y: K.y, z: c[1], m: m + K.yaw, r });
}
export const finish = (M, name) => drain(finishSteps(M, name));
export function* finishSteps(M, name) {
  const p = M.p, n = M.n, s = M.s, N = p.length / 3, F = new Float32Array(N * 2), near = new Map(), round = new Map();
  for (const o of M.rounds || []) for (let i = o.from; i < o.to; i++) round.set(i, o);
  yield; for (let i = 0; i < N; i++) { if (i % 12000 === 11999) yield;
    const nx = n[i * 3], ny = n[i * 3 + 1], nz = n[i * 3 + 2], l = Math.hypot(nx, nz), x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
    if (l < 0.25) { F[i * 2] = x; F[i * 2 + 1] = z; } else { const tx = -nz / l, tz = nx / l; F[i * 2] = x * tx + z * tz; F[i * 2 + 1] = y * l - ny * (x * nx + z * nz) / l; }
    const o = round.get(i); if (o) { const a = Math.atan2(x - o.x, z - o.z) - o.m; F[i * 2] = (o.m + a - 6.28319 * Math.round(a / 6.28319)) * o.r; F[i * 2 + 1] = y - o.y; }
    const id = s[i * 2]; if (o || id === SURF.thatch || id === TURF) { const k = Math.round(x * 50) + ',' + Math.round(y * 50) + ',' + Math.round(z * 50); let a = near.get(k); if (!a) near.set(k, (a = [])); a.push(i); }
  }
  yield; const out = Float32Array.from(n); let q = 0;
  for (const a of near.values()) { if (++q % 4000 === 0) yield; for (const i of a) { let x = 0, y = 0, z = 0; for (const j of a) if (n[i * 3] * n[j * 3] + n[i * 3 + 1] * n[j * 3 + 1] + n[i * 3 + 2] * n[j * 3 + 2] > 0.5) { x += n[j * 3]; y += n[j * 3 + 1]; z += n[j * 3 + 2]; } const l = Math.hypot(x, y, z) || 1; out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l; } }
  yield; M.n = out; const m = yield* M.meshSteps(name); m.geometry.setAttribute('aFace', new THREE.BufferAttribute(F, 2)); m.material = farmMaterial(); return m;
}

export const H = (x, z) => Land.heightAt(x, z);

/* a frame that knows its floor's height and its place, so that a round outline can be handed to the zone */
export function plot(M, zone, fine, out) {
  const K = frame(M, zone, fine), at = K.at;
  K.at = (x, y, z, a = 0) => { K.y = y; K.yaw = a; return at(x, y, z, a); };
  K.on = (x, z, a = 0, up = 0) => K.at(x, H(x, z) + up, z, a);
  K.out = out; K.prism = (pts, y0, y1) => { if (zone) zone.prism(pts.map((p) => K.w(p[0], p[1])), K.y + y0, K.y + y1); };
  /* the land under a place of this frame, over its floor */
  K.land = (x, z) => { const w = K.w(x, z); return H(w[0], w[1]) - K.y; };
  return K;
}

/* ---------------- a wall with holes in it ----------------
   One long side: from x0 to x1 and -dn to h, its face at `z` at the head and `bat` further out at the foot, looking to
   `s` (+1 or -1). `open`: [{ x, w, y0, y1, kind }], left to right, `kind` a door, window, slit or cart */
function side(K, S, x0, x1, h, z, s, open = []) {
  const { dn, bat, seed } = S, M = K.M, f = (y) => s * (z + bat * (h - y) / (h + dn)), P = (x, y, d = 0) => [x, y, f(y) - s * d], want = [0, 0, s];
  const wall = (a, b, ya, yb) => { if (b - a < 0.01 || yb - ya < 0.01) return; const k = (y) => (y < 0.05 ? 0.72 : y > h - 0.05 ? 1 : 0.92); K.Q(P(a, ya), P(b, ya), P(b, yb), P(a, yb), want, k(ya), k(ya), k(yb), k(yb)); };
  const ink = (i) => M.ink(pick(INK.stone, seed, i), SURF.stone, 0.1); let at = x0;
  ink(1);
  for (const o of K.fine ? open : []) { const a = o.x - o.w / 2, b = o.x + o.w / 2; wall(at, a, -dn, 0.7); wall(at, a, 0.7, h); wall(a, b, -dn, o.y0); wall(a, b, o.y1, h); at = b; }
  wall(at, x1, -dn, K.fine ? 0.7 : h); if (K.fine) wall(at, x1, 0.7, h);
  open.forEach((o, i) => {
    const a = o.x - o.w / 2, b = o.x + o.w / 2, D = K.fine ? (o.kind === 'cart' ? 0.5 : 0.32) : -0.03;
    if (K.fine) {
      ink(2); for (const [x, e] of [[a, 1], [b, -1]]) K.Q(P(x, o.y0), P(x, o.y0, D), P(x, o.y1, D), P(x, o.y1), [e, 0, 0], 0.5, 0.4, 0.45, 0.6);
      K.Q(P(a, o.y1), P(b, o.y1), P(b, o.y1, D), P(a, o.y1, D), [0, -1, 0], 0.4, 0.4, 0.35, 0.35); K.Q(P(a, o.y0), P(b, o.y0), P(b, o.y0, D), P(a, o.y0, D), [0, 1, 0], 0.8, 0.8, 0.5, 0.5);
      /* the lintel: one long stone, or a baulk over a cart door */
      const l = o.kind === 'slit' ? 0.12 : 0.24, t = o.kind === 'cart' ? 0.36 : 0.2; M.ink(o.kind === 'cart' ? INK.timber : INK.quoin, o.kind === 'cart' ? SURF.wood : SURF.carved, 0.08);
      const y0 = o.y1, y1 = Math.min(h - 0.02, o.y1 + t), zz = f(y1); K.B(a - l, b + l, y0, y1, Math.min(zz + s * 0.07, zz - s * 0.1), Math.max(zz + s * 0.07, zz - s * 0.1), 0.85, 0);
      if (o.kind === 'window') { const q = f(o.y0); K.B(a - 0.12, b + 0.12, o.y0 - 0.12, o.y0, Math.min(q + s * 0.1, q - s * 0.05), Math.max(q + s * 0.1, q - s * 0.05), 0.85, 0); }
    }
    const back = (x, y, d = 0) => { const q = P(x, K.fine ? o.y0 : y, D + d); return [x, y, q[2]]; }, plate = (xa, xb, ya, yb, d = 0, k = 1) => K.Q(back(xa, ya, d), back(xb, ya, d), back(xb, yb, d), back(xa, yb, d), want, k * 0.85, k * 0.85, k, k);
    if (o.kind === 'slit') { M.ink(INK.dark); plate(a, b, o.y0, o.y1); return; }
    if (o.kind === 'window') {
      M.ink(INK.glass, SURF.plain, 0.02); plate(a, b, o.y0, o.y1);
      if (K.fine) { M.ink(INK.timber2, SURF.plain, 0.03); plate(o.x - 0.025, o.x + 0.025, o.y0, o.y1, -0.03); const m = (o.y0 + o.y1) / 2; plate(a, b, m - 0.025, m + 0.025, -0.03); plate(a, a + 0.05, o.y0, o.y1, -0.03); plate(b - 0.05, b, o.y0, o.y1, -0.03);
        if (K.out && !o.dim) { const w = K.w(o.x, back(o.x, o.y0)[2] + s * 0.05), n = K.w(o.x, back(o.x, o.y0)[2] + s); K.out.lights.push({ x: w[0], y: K.y + (o.y0 + o.y1) / 2, z: w[1], nx: (n[0] - w[0]) / 0.95, nz: (n[1] - w[1]) / 0.95, w: o.w, h: o.y1 - o.y0, bed: S.bed }); } }
      return;
    }
    /* a door of planks on two ledges; a cart door has two leaves with a brace on each */
    const tone = o.kind === 'cart' ? INK.timber2 : pick(INK.door, seed, 5 + i), n = K.fine ? Math.max(3, Math.round(o.w / 0.24)) : 1; M.ink(tone, SURF.wood, 0.16);
    for (let k = 0; k < n; k++) plate(a + o.w * k / n + (K.fine ? 0.008 : 0), a + o.w * (k + 1) / n - (K.fine ? 0.008 : 0), o.y0 + (K.fine ? 0.05 : 0), o.y1);
    if (!K.fine) return; M.ink(INK.dark); plate(a, b, o.y0, o.y1, 0.02);
    M.ink(tone, SURF.wood, 0.05); const T = o.y1 - o.y0; for (const v of [0.2, 0.8]) plate(a + 0.05, b - 0.05, o.y0 + T * v - 0.07, o.y0 + T * v + 0.07, -0.05, 0.85);
    M.ink(INK.iron); if (o.kind === 'cart') { plate(o.x - 0.02, o.x + 0.02, o.y0, o.y1, -0.03); plate(o.x - 0.5, o.x + 0.5, o.y0 + 1.3, o.y0 + 1.42, -0.08); } else { plate(b - 0.2, b - 0.13, o.y0 + 0.85, o.y0 + 1.0, -0.07); plate(a, b, o.y0 + 1.08, o.y0 + 1.1, -0.03); }
    /* the doorstep */
    M.ink(INK.quoin, SURF.carved, 0.06); if (o.kind === 'door') { const q = f(0); K.B(a - 0.1, b + 0.1, -0.5, o.y0, Math.min(q, q + s * 0.45), Math.max(q, q + s * 0.45), 0.7, 2); }
  });
}

/* ---------------- the longhouse ---------------- */
const PW = 2.7, sp = (v) => Math.sign(v) * Math.pow(Math.abs(v), 2 / PW);
const oval = (R, d, n) => { const o = []; for (const e of [1, -1]) for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n; o.push([e * (R + d * sp(Math.cos(a))), e * d * sp(Math.sin(a))]); } return o; };
const depth = (R, x, z) => { const q = Math.max(Math.abs(x) - R, 0), a = Math.abs(z); return q ? Math.pow(Math.pow(q, PW) + Math.pow(a, PW), 1 / PW) : a; };
/* o: { L, W: half its length and depth, h: the wall's head, rise, roof: 'thatch' or 'turf', open: { front, back }, stack: x or null, seed, bed, smoke } */
export function longhouse(K, o) {
  const S = { dn: 1.3, bat: 0.24, seed: o.seed, bed: o.bed || 22 }, M = K.M, { L, W, h, rise } = o, R = L - W, Wr = W - 0.34, th = 0.26, e = h + th, n = K.fine ? 7 : 4, turf = o.roof === 'turf', seed = o.seed;
  const top = (x, z) => { const d = depth(R, x, z); return d < Wr ? e + rise * (1 - d / Wr) : h; };
  /* the walls: the two long sides with their doors and windows, and the round ends between them */
  side(K, S, -R, R, h, W, 1, o.open.front || []); side(K, S, -R, R, h, W, -1, o.open.back || []);
  const band = (d0, y0, d1, y1, up, k0, k1, ink, all) => { const A = oval(R, d0, n), B = oval(R, d1, n), N = A.length; for (let i = 0; i < N; i++) { const j = (i + 1) % N, flat = i % (n + 1) === n; if (flat && !all) continue; if (ink) ink(i); const m = flat ? [0, up, Math.sign(A[i][1])] : [Math.sign(A[i][0]) * Math.cos(0) * Math.abs((A[i][0] + A[j][0]) / 2 - Math.sign(A[i][0]) * R) / d0, up, (A[i][1] + A[j][1]) / 2 / d0]; K.Q([A[i][0], y0, A[i][1]], [A[j][0], y0, A[j][1]], [B[j][0], y1, B[j][1]], [B[i][0], y1, B[i][1]], m, k0, k0, k1, k1); } };
  const stone = (i) => M.ink(pick(INK.stone, seed, 40 + i), SURF.stone, 0.12);
  if (K.fine) { const b = W + S.bat * (h - 0.7) / (h + S.dn); band(W + S.bat, -S.dn, b, 0.7, 0, 0.72, 0.92, stone); band(b, 0.7, W, h, 0, 0.92, 1, stone); } else band(W + S.bat, -S.dn, W, h, 0, 0.75, 1, stone);
  M.ink(turf ? INK.turf[2] : INK.quoin, turf ? TURF : SURF.carved, 0.1); band(W, h, Wr - 0.02, h + 0.02, 1, 0.95, 0.7, null, true);
  /* the roof: its thick edge, then up in bands, patched where it was mended */
  const set = turf ? INK.turf : INK.thatch, sf = turf ? TURF : SURF.thatch, tone = (b) => (i) => M.ink(roll(seed, b, i) < 0.3 ? pick(set, seed, b * 9 + i) : set[0], sf, 0.12), nb = K.fine ? 3 : 1;
  band(Wr, h, Wr, e, 0, 0.45, 0.75, tone(1), true);
  for (let b = 0; b < nb; b++) { const t0 = b / nb, t1 = (b + 1) / nb, d1 = Wr * (1 - t1); if (d1 > 0.01) band(Wr * (1 - t0), e + rise * t0, d1, e + rise * t1, 1, 0.8 + 0.2 * t0, 0.8 + 0.2 * t1, tone(2 + b), true);
    else { const A = oval(R, Wr * (1 - t0), n), y = e + rise * t0; for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length, flat = i % (n + 1) === n, r = Math.sign(A[i][0]) * R, k = 0.8 + 0.2 * t0; tone(2 + b)(i); if (flat) K.Q([A[i][0], y, A[i][1]], [A[j][0], y, A[j][1]], [-r, e + rise, 0], [r, e + rise, 0], [0, 1, Math.sign(A[i][1])], k, k, 1, 1); else K.T([A[i][0], y, A[i][1]], [A[j][0], y, A[j][1]], [r, e + rise, 0], [Math.sign(r), 1, 0]); } } }
  M.ink(turf ? INK.turf[3] : INK.thatch[3], sf, 0.1); K.B(-R - 0.1, R + 0.1, e + rise - 0.14, e + rise + 0.07, -0.16, 0.16, 0.9, 2);
  if (K.fine) {
    if (!turf) {   /* ropes of twisted straw over the thatch, each with a stone at its ends */
      const m = Math.max(3, Math.round(R * 2 / 0.95)), P = (x, t, s) => [x, e + rise * t + 0.03, s * Wr * (1 - t)];
      for (let i = 0; i <= m; i++) { const x = -R + 2 * R * i / m + (roll(seed, 60, i) - 0.5) * 0.2; for (const s of [-1, 1]) { M.ink(INK.rope, SURF.plain, 0.1); rod(M, P(x, 1, s), P(x, 0, s), 0.028); rod(M, P(x, 0, s), [x, h - 0.02, s * (Wr + 0.06)], 0.022); M.ink(pick(INK.stone, seed, 80 + i), SURF.stone, 0.14); const y = h + 0.12 + 0.05 * roll(seed, 61, i); M.box(x, y, s * (Wr + 0.14), 0.13, 0.1, 0.09, roll(seed, 62, i), 0.8); } }
      M.ink(INK.rope, SURF.plain, 0.08); for (const t of [0.18, 0.58]) for (const s of [-1, 1]) rod(M, [-R, e + rise * t + 0.05, s * Wr * (1 - t)], [R, e + rise * t + 0.05, s * Wr * (1 - t)], 0.024);
    } else for (let i = 0; i < 34; i++) {   /* what grows on a roof of turf */
      const x = (roll(seed, 70, i) * 2 - 1) * (R + W * 0.5), z = (roll(seed, 71, i) * 2 - 1) * Wr * 0.95; if (depth(R, x, z) > Wr * 0.96) continue; const y = top(x, z) - 0.03, t = 0.14 + 0.2 * roll(seed, 72, i), a = roll(seed, 73, i) * 3.1, c = Math.cos(a) * 0.12, s = Math.sin(a) * 0.12; M.ink(roll(seed, 74, i) < 0.25 ? 0x8c8250 : INK.turf[i % 4], SURF.plain, 0.15); M.tri([x - c, y, z - s], [x + c, y, z + s], [x + 0.05, y + t, z]); M.tri([x + c, y, z + s], [x - c, y, z - s], [x + 0.05, y + t, z]);
    }
  }
  if (o.stack !== null && o.stack !== undefined) stack(K, o.stack, e + rise - 0.5, e + rise + 0.62, 0, 0.42, seed, o.smoke);
  /* solid */
  if (K.zone) {
    K.prism(oval(R, W + 0.1, 5), -S.dn, h); for (const f of [0.12, 0.36, 0.6, 0.84]) K.prism(oval(R, Wr * (1 - f), 4), h - 0.1, e + rise * f - Math.max(0, rise / Wr * 0.4 - 0.3));
    K.floor(-L, L, -W, W, top, false, (x, z) => depth(R, x, z) < W);
  }
}
/* a squat stone stack, its flat stones on edge over the smoke */
function stack(K, x, y0, y1, z, r, seed, smoke) {
  const M = K.M; M.ink(pick(INK.stone, seed, 90), SURF.stone, 0.1); K.B(x - r, x + r, y0, y1, z - r * 0.8, z + r * 0.8, 0.8, 2); K.solid(x - r, x + r, y0 - 0.3, y1, z - r * 0.8, z + r * 0.8); K.floor(x - r, x + r, z - r * 0.8, z + r * 0.8, y1 + 0.06);
  M.ink(INK.quoin, SURF.carved, 0.08); K.B(x - r - 0.07, x + r + 0.07, y1 - 0.02, y1 + 0.08, z - r * 0.8 - 0.07, z + r * 0.8 + 0.07, 0.9);
  if (K.fine) { M.ink(INK.dark); K.B(x - r * 0.5, x + r * 0.5, y1 + 0.075, y1 + 0.09, z - r * 0.4, z + r * 0.4); M.ink(INK.stone[1], SURF.stone, 0.1); for (const e of [-1, 1]) K.B(x + e * r * 0.62 - 0.05, x + e * r * 0.62 + 0.05, y1 + 0.08, y1 + 0.34, z - r * 0.6, z + r * 0.6, 0.8); K.B(x - r * 0.85, x + r * 0.85, y1 + 0.34, y1 + 0.42, z - r * 0.7, z + r * 0.7, 0.8); }
  if (K.out && smoke) { const w = K.w(x, z); K.out.smokes.push({ x: w[0], y: K.y + y1 + 0.3, z: w[1], k: smoke }); }
}

/* ---------------- the cottage, and the great barn ----------------
   o: { L, W, h, rise, open: { front, back }, ends: [slits at -x, at +x], stacks: [x, ...], seed, bed, smoke, but: where its buttresses stand } */
export function cottage(K, o) {
  const S = { dn: 1.3, bat: 0.1, seed: o.seed, bed: o.bed || 22 }, M = K.M, { L, W, h, rise, seed } = o, big = L > 8, over = big ? 0.3 : 0.18, He = W + over, r = rise * He / W, e = h - (r - rise), t = big ? 0.3 : 0.24;
  side(K, S, -L, L, h, W, 1, o.open.front || []); side(K, S, -L, L, h, W, -1, o.open.back || []);
  const roofY = (z) => e + r * (1 - Math.abs(z) / He), up = 0.22;
  for (const s of [-1, 1]) {   /* the end walls, up through the roof, with flat stones laid down their slopes */
    M.ink(pick(INK.stone, seed, 3 + s), SURF.stone, 0.08); const b = S.bat, X = s * L; K.Q([X, -S.dn, -W - b], [X, -S.dn, W + b], [X, h, W], [X, h, -W], [s, 0, 0], 0.72, 0.72, 1, 1); K.T([X, h, -W], [X, h, W], [X, h + rise + up * 0.6, 0], [s, 0, 0]);
    M.ink(INK.quoin, SURF.carved, 0.1); const cop = K.fine ? 5 : 1;
    for (const q of [-1, 1]) for (let i = 0; i < cop; i++) { const z0 = He * (1 - i / cop), z1 = He * (1 - (i + 1) / cop), j = K.fine ? 0.03 * roll(seed, 20 + s, i) : 0; beam(M, [X - s * t / 2, roofY(z0) + up + j, q * z0], [X - s * t / 2, roofY(z1) + up + j, q * z1], t + 0.1, 0.3, { top: true }); }
    if (o.ends && o.ends[(s + 1) / 2]) { const v = o.ends[(s + 1) / 2]; M.ink(INK.dark); K.Q([X + s * 0.02, v[0], -v[2]], [X + s * 0.02, v[0], v[2]], [X + s * 0.02, v[1], v[2]], [X + s * 0.02, v[1], -v[2]], [s, 0, 0]); if (K.fine) { M.ink(INK.quoin, SURF.carved, 0.05); K.B(X - 0.05, X + 0.08, v[1], v[1] + 0.2, -v[2] - 0.2, v[2] + 0.2); K.B(X - 0.05, X + 0.08, v[0] - 0.14, v[0], -v[2] - 0.12, v[2] + 0.12); } }
  }
  /* rough slates of stone, large at the eaves and small at the ridge, each course over the one below */
  const x0 = -L + t, x1 = L - t, rows = K.fine ? (big ? 9 : 6) : 1; let u = 0;
  for (let i = 0; i < rows; i++) {
    const du = K.fine ? (1.45 - 0.9 * i / (rows - 1)) / rows : 1, u1 = Math.min(1, i === rows - 1 ? 1 : u + du), z0 = He * (1 - u), z1 = He * (1 - u1), y0 = roofY(z0) + (K.fine ? 0.05 : 0), y1 = roofY(z1), n = K.fine ? Math.max(3, Math.round((x1 - x0) / (big ? 1.9 : 1.15) * (1 + i * 0.05))) : 1;
    for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const a = x0 + (x1 - x0) * k / n, b = x0 + (x1 - x0) * (k + 1) / n, g = K.fine ? 0.02 * roll(seed + i, 30 + s, k) : 0, moss = roll(seed + i, 34 + s, k) < 0.07; M.ink(moss ? 0x4a5038 : pick(INK.slate, seed + i * 7 + s, k), SURF.slab, 0.14); K.Q([a, y0 + g, s * z0], [b, y0 + g, s * z0], [b, y1 + g, s * z1], [a, y1 + g, s * z1], [0, 1, s], 0.86, 0.86, 1, 1); if (K.fine) K.Q([a, y0 + g - 0.07, s * z0], [b, y0 + g - 0.07, s * z0], [b, y0 + g, s * z0], [a, y0 + g, s * z0], [0, 0, s], 0.5, 0.5, 0.6, 0.6); }
    u = u1;
  }
  M.ink(INK.timber, SURF.wood, 0.05); for (const s of [-1, 1]) K.Q([x0, e, s * He], [x1, e, s * He], [x1, h, s * W], [x0, h, s * W], [0, -1, 0], 0.4, 0.4, 0.3, 0.3);
  M.ink(INK.quoin, SURF.carved, 0.12); K.B(x0, x1, e + r - 0.06, e + r + 0.1, -0.17, 0.17, 0.9, 2);
  for (const x of o.stacks || []) stack(K, x, e + r - 0.4, e + r + 0.95, 0, 0.46, seed + 1, o.smoke && x === o.stacks[0] ? o.smoke : 0);
  for (const [i, x] of (o.but || []).entries()) for (const s of [-1, 1]) { M.ink(pick(INK.stone, seed, 50 + i), SURF.stone, 0.1); const q = (y, d) => s * (W + d), hh = h * 0.72;
    K.Q([x - 0.4, -S.dn, q(0, 0.95)], [x + 0.4, -S.dn, q(0, 0.95)], [x + 0.4, hh, q(0, 0.35)], [x - 0.4, hh, q(0, 0.35)], [0, 0, s], 0.7, 0.7, 1, 1); for (const f of [-1, 1]) K.Q([x + f * 0.4, -S.dn, q(0, 0.95)], [x + f * 0.4, -S.dn, q(0, 0)], [x + f * 0.4, hh, q(0, 0)], [x + f * 0.4, hh, q(0, 0.35)], [f, 0, 0], 0.7, 0.7, 1, 1); K.Q([x - 0.4, hh, q(0, 0.35)], [x + 0.4, hh, q(0, 0.35)], [x + 0.4, hh + 0.35, q(0, 0)], [x - 0.4, hh + 0.35, q(0, 0)], [0, 1, s]);
    K.solid(x - 0.4, x + 0.4, -S.dn, hh, Math.min(q(0, 0), q(0, 0.7)), Math.max(q(0, 0), q(0, 0.7))); K.floor(x - 0.4, x + 0.4, Math.min(q(0, 0), q(0, 0.6)), Math.max(q(0, 0), q(0, 0.6)), (lx, lz) => hh + 0.35 - Math.max(0, Math.abs(lz) - W)); }
  if (K.zone) {
    K.solid(-L, L, -S.dn, e + 0.1, -W - 0.04, W + 0.04); K.under(-L, L, -He, He, e, r, He, false, true);
    K.floor(-L, L, -He, He, (x, z) => roofY(z) + (Math.abs(x) > L - t ? up : 0));
    for (const s of [-1, 1]) for (const f of [0.15, 0.4, 0.65, 0.9]) K.solid(Math.min(s * L, s * (L - t)), Math.max(s * L, s * (L - t)), h - 0.2, roofY(He * (1 - f)) + up - 0.1, -He * (1 - f), He * (1 - f));
  }
}

/* ---------------- the corn kiln: a round tower under a cone, its fire let in at the side ---------------- */
export function kiln(K, o) {
  const M = K.M, r = o.r, h = o.h, R = r + 0.35, rise = o.rise, n = K.fine ? 18 : 10, seed = o.seed;
  const P = (a, q, y) => [Math.sin(a) * q, y, Math.cos(a) * q], lay = (q0, y0, q1, y1, k0, k1, ink, up = 0, wall = false) => { for (let i = 0; i < n; i++) { const a = i / n * 6.28319, b = (i + 1) / n * 6.28319, m = (a + b) / 2; ink(i); if (q1 < 0.01) K.T(P(a, q0, y0), P(b, q0, y0), [0, y1, 0], [Math.sin(m), up, Math.cos(m)]); else { const f = () => K.Q(P(a, q0, y0), P(b, q0, y0), P(b, q1, y1), P(a, q1, y1), [Math.sin(m), up, Math.cos(m)], k0, k0, k1, k1); if (wall) round(K, m, r + 0.2, f); else f(); } } };
  const st = () => M.ink(INK.stone[0], SURF.stone, 0);
  lay(r + 0.45, -1.3, r + 0.16, h * 0.45, 0.72, 0.9, st, 0, true); lay(r + 0.16, h * 0.45, r, h, 0.9, 1, st, 0, true);
  const sl = (b) => (i) => M.ink(pick(INK.slate, seed + b, i), SURF.slab, 0.14), nb = K.fine ? 5 : 1, top = 0.55;
  for (let b = 0; b < nb; b++) { const q = (u) => R + (top - R) * u, y = (u) => h - 0.12 + rise * u, u0 = b / nb, u1 = (b + 1) / nb; lay(q(u0) + (K.fine ? 0.05 : 0), y(u0), q(u1), y(u1), 0.85, 1, sl(b), 1); if (b) lay(q(u0) + 0.05, y(u0), q(u0) - 0.03, y(u0) + 0.02, 0.35, 0.35, sl(b), -1); }
  M.ink(INK.dark); lay(R, h - 0.14, r - 0.1, h - 0.1, 0.4, 0.4, () => 0, -1);
  /* the cowl the damp goes out by */
  M.ink(INK.timber2, SURF.wood, 0.1); const y = h + rise - 0.2; lay(top - 0.05, y, top - 0.1, y + 0.75, 0.6, 0.9, () => 0); M.ink(INK.slate[1], SURF.slab, 0.1); lay(top + 0.22, y + 0.72, 0, y + 1.35, 0.85, 1, () => 0, 1);
  /* the fire's mouth */
  M.ink(INK.stone[3], SURF.stone, 0.08); K.B(-0.95, 0.95, -0.9, 1.25, r - 0.1, r + 1.15, 0.75, 2); M.ink(INK.quoin, SURF.carved, 0.08); K.B(-1.05, 1.05, 1.25, 1.42, r - 0.1, r + 1.25, 0.9); M.ink(0x0d0c0c); K.Q([-0.42, 0.05, r + 1.16], [0.42, 0.05, r + 1.16], [0.42, 0.85, r + 1.16], [-0.42, 0.85, r + 1.16], [0, 0, 1]); if (K.fine) { M.ink(INK.quoin, SURF.carved, 0.08); K.B(-0.62, 0.62, 0.85, 1.05, r + 1.0, r + 1.24); }
  K.solid(-0.95, 0.95, -1, 1.42, r - 0.1, r + 1.15); K.floor(-1.05, 1.05, r - 0.1, r + 1.25, 1.42);
  if (K.zone) { const ring = (q) => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.28319; return [Math.sin(a) * q, Math.cos(a) * q]; }), f = (d) => h - 0.12 + rise * Math.min(1, (R - d) / (R - top));
    K.prism(ring(r + 0.2), -1.3, h - 0.1); for (const u of [0.1, 0.35, 0.6, 0.85]) K.prism(ring(R + (top - R) * u), h - 0.4, h - 0.12 + rise * u - Math.max(0, rise / (R - top) * 0.4 - 0.3)); K.prism(ring(top), h, y + 1.2);
    K.floor(-R, R, -R, R, (x, z) => { const d = Math.hypot(x, z); return d < top ? y + 1.2 : f(d); }, false, (x, z) => Math.hypot(x, z) < R); }
  if (K.out && o.smoke) { const w = K.w(0, 0); K.out.smokes.push({ x: w[0], y: K.y + y + 0.9, z: w[1], k: o.smoke }); }
}

/* ---------------- what stands about ---------------- */
/* a stack of hay, roped, with stones at the ropes' ends */
export function rick(K, r, h, seed) {
  const M = K.M, n = K.fine ? 12 : 7, A = [[r * 0.86, -0.3], [r, h * 0.42], [r * 0.82, h * 0.66], [r * 0.42, h * 0.9], [0, h]], P = (i, q, y) => { const a = i / n * 6.28319, k = K.fine && y < h * 0.7 ? 1 + (y < 0 ? 0.16 : 0.07) * (roll(seed, i % n, Math.round((y + 1) * 9)) - 0.35) : 1; return [Math.sin(a) * q * k, y, Math.cos(a) * q * k]; };
  /* its foot is ragged: tufts fallen out of it, and straws that stand off its side */
  if (K.fine) for (let i = 0; i < 64; i++) { const a = roll(seed, i, 71) * 6.28319, t = i % 4 ? 0 : roll(seed, i, 72) * h * 0.5, q = t ? r * 0.97 : r * (0.9 + 0.08 * roll(seed, i, 73)), l = 0.22 + 0.3 * roll(seed, i, 74), e = a + (roll(seed, i, 75) - 0.5) * 1.6, wd = t ? 0.02 : 0.06, y = t ? t : 0.28 * roll(seed, i, 76), dy = t ? -0.5 * l : -y - 0.02, X = Math.sin(a) * q, Z = Math.cos(a) * q, x2 = X + Math.sin(e) * l, z2 = Z + Math.cos(e) * l; M.ink(pick(INK.hay, seed + 9, i), SURF.thatch, 0.15); for (const f of [1, -1]) K.T([X - Math.cos(a) * wd, y + (t ? 0 : 0.1), Z + Math.sin(a) * wd], [X + Math.cos(a) * wd, y + (t ? 0 : 0.1), Z - Math.sin(a) * wd], [x2, Math.max(0.02, y + dy), z2], [Math.sin(a) * 0.4 * f, f, Math.cos(a) * 0.4 * f]); }
  for (let b = 0; b < 4; b++) for (let i = 0; i < n; i++) { M.ink(INK.hay[seed % INK.hay.length], SURF.thatch, 0); const m = (i + 0.5) / n * 6.28319, w = [Math.sin(m), b ? 0.6 : -0.1, Math.cos(m)], [q0, y0] = A[b], [q1, y1] = A[b + 1]; round(K, m, r, () => { if (b === 3) K.T(P(i, q0, y0), P(i + 1, q0, y0), [0, h, 0], w); else K.Q(P(i, q0, y0), P(i + 1, q0, y0), P(i + 1, q1, y1), P(i, q1, y1), w, b ? 0.95 : 0.6, b ? 0.95 : 0.6, 0.95, 0.95); }); }
  if (K.fine) for (let i = 0; i < 6; i++) { M.ink(INK.rope, SURF.plain, 0.1); const a = i / 6 * 6.28319, p = (k) => [Math.sin(a) * (A[k][0] + 0.03), A[k][1] + 0.03, Math.cos(a) * (A[k][0] + 0.03)]; for (let k = 4; k > 1; k--) rod(M, p(k), p(k - 1), 0.025); M.ink(INK.stone[i % 4], SURF.stone, 0.1); M.box(Math.sin(a) * (r + 0.06), h * 0.42 - 0.12, Math.cos(a) * (r + 0.06), 0.12, 0.1, 0.1, a, 0.8); }
  if (K.zone) { K.circle(0, 0, r * 0.97, -0.5, h * 0.5); K.circle(0, 0, r * 0.6, h * 0.4, h * 0.76); K.circle(0, 0, r * 0.25, h * 0.6, h * 0.92); K.floor(-r, r, -r, r, (x, z) => { const d = Math.hypot(x, z); for (let b = 3; b > 0; b--) { const [q0, y0] = A[b], [q1, y1] = A[b + 1]; if (d <= q0) return y0 + (y1 - y0) * (q0 - d) / (q0 - q1); } return A[1][1]; }, false, (x, z) => Math.hypot(x, z) < r); }
}
/* peats, cut and dried and stacked like a house of cards on edge */
export function peats(K, L, W, h, seed) {
  const M = K.M, rows = K.fine ? 5 : 1; for (let i = 0; i < rows; i++) { const n = K.fine ? Math.round(L * 2 / 0.7) : 1, y0 = i ? h * i / rows : -0.4, y1 = h * (i + 1) / rows, w = W * (1 - 0.35 * (i + 0.5) / rows); for (let k = 0; k < n; k++) { const j = K.fine ? 0.06 * roll(seed, i, k) : 0, a = -L + 2 * L * k / n + 0.1 * i, b = -L + 2 * L * (k + 1) / n - 0.1 * i * 0; M.ink(pick(INK.peat, seed + i, k), SURF.plain, 0.2); K.B(Math.max(-L + 0.08 * i, a), Math.min(L - 0.08 * i, b), y0, y1, -w - j, w + j, 0.75, 2); } }
  K.solid(-L, L, -0.5, h, -W * 0.92, W * 0.92); K.floor(-L, L, -W * 0.8, W * 0.8, h);
}
/* a farm cart, its shafts on the ground (`up`: on a prop, level); what is in it, `load` */
export function cart(K, seed, load) {
  const M = K.M, w = (hex) => M.ink(hex, SURF.wood, 0.1), T = INK.timber2; w(T); K.B(-0.68, 0.68, 0.78, 0.86, -1.35, 1.35, 0.7); w(INK.timber);
  for (const s of [-1, 1]) { w(INK.grey); K.B(s * 0.68 - 0.03, s * 0.68 + 0.03, 0.86, 1.3, -1.35, 1.35, 0.85); w(INK.timber); beam(M, [s * 0.5, 0.74, 1.35], [s * 0.42, 0.12, 3.1], 0.09, 0.09); if (K.fine) for (const z of [-1.2, 0, 1.2]) K.B(s * 0.68 - 0.06, s * 0.68 + 0.06, 0.7, 1.38, z - 0.04, z + 0.04); }
  w(INK.grey); K.B(-0.68, 0.68, 0.86, 1.3, -1.38, -1.32, 0.85); K.B(-0.68, 0.68, 0.86, 1.2, 1.32, 1.38, 0.85); w(INK.timber); K.B(-0.95, 0.95, 0.58, 0.68, -0.05, 0.05);
  for (const s of [-1, 1]) { const x = s * 0.86, r = 0.63, n = K.fine ? 14 : 8, P = (a, q, d) => [x + d, 0.63 + Math.cos(a) * q, Math.sin(a) * q]; for (let i = 0; i < n; i++) { const a = i / n * 6.28319, b = (i + 1) / n * 6.28319; w(INK.timber); for (const d of [-0.045, 0.045]) K.Q(P(a, r, d), P(b, r, d), P(b, r - 0.12, d), P(a, r - 0.12, d), [d, 0, 0]); M.ink(INK.iron); K.Q(P(a, r, -0.045), P(b, r, -0.045), P(b, r, 0.045), P(a, r, 0.045), [0, Math.cos((a + b) / 2), Math.sin((a + b) / 2)]); } w(INK.timber2); for (let i = 0; i < (K.fine ? 4 : 2); i++) { const a = i / (K.fine ? 4 : 2) * Math.PI + 0.3; beam(M, P(a, 0.55, 0), P(a, -0.55, 0), 0.05, 0.06); } M.box(x, 0.63, 0, 0.09, 0.1, 0.1); }
  if (load) { M.ink(load === 'peat' ? INK.peat[0] : INK.hay[0], load === 'peat' ? SURF.plain : SURF.thatch, 0.15); const y = load === 'hay' ? 1.95 : 1.35; const v = (x, yy, z) => [x, yy, z]; K.Q(v(-0.66, 1.2, 1.3), v(0.66, 1.2, 1.3), v(0.4, y, 0.8), v(-0.4, y, 0.8), [0, 0.5, 1]); K.Q(v(-0.66, 1.2, -1.3), v(0.66, 1.2, -1.3), v(0.4, y, -0.8), v(-0.4, y, -0.8), [0, 0.5, -1]); for (const s of [-1, 1]) K.Q(v(s * 0.66, 1.2, -1.3), v(s * 0.66, 1.2, 1.3), v(s * 0.4, y, 0.8), v(s * 0.4, y, -0.8), [s, 0.5, 0]); K.Q(v(-0.4, y, 0.8), v(0.4, y, 0.8), v(0.4, y, -0.8), v(-0.4, y, -0.8), [0, 1, 0]); }
  const t = load === 'hay' ? 1.95 : load ? 1.35 : 1.25; K.solid(-0.95, 0.95, -0.3, 1.2, -1.38, 1.38); if (load) K.solid(-0.45, 0.45, 1, t - 0.05, -0.85, 0.85); K.floor(-0.72, 0.72, -1.38, 1.38, load ? (x, z) => t - (t - 1.2) * Math.min(1, Math.max(0, (Math.abs(x) - 0.4) / 0.28, (Math.abs(z) - 0.8) / 0.55)) : t);
}
/* a run of hurdles (woven willow on stakes) through the points of the world [x, z], set on the land; with `gate` the last bay leans open */
export function hurdles(K, pts, seed, h = 1.15) {
  const M = K.M; M.at(0, 0, 0, 0);
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2.1));
    for (let k = 0; k < n; k++) {
      const p = [ax + (bx - ax) * k / n, az + (bz - az) * k / n], q = [ax + (bx - ax) * (k + 1) / n, az + (bz - az) * (k + 1) / n], ya = H(...p), yb = H(...q), lean = (roll(seed, i, k) - 0.5) * 0.12, dx = (q[0] - p[0]) / L * n, dz = (q[1] - p[1]) / L * n, nx = dz, nz = -dx;
      const V = (t, u, s = 0) => [p[0] + (q[0] - p[0]) * t + nx * (lean * u + s), ya + (yb - ya) * t + u * h, p[1] + (q[1] - p[1]) * t + nz * (lean * u + s)];
      M.ink(INK.timber, SURF.wood, 0.12); beam(M, V(0, -0.2), V(0, 1.12), 0.08, 0.08); if (k === n - 1) beam(M, V(1, -0.2), V(1, 1.12), 0.08, 0.08);
      const bands = K.fine ? 6 : 1; for (let b = 0; b < bands; b++) { const u0 = K.fine ? 0.1 + b * 0.15 : 0.12, u1 = K.fine ? u0 + 0.12 : 0.98, m = K.fine ? 3 : 1; for (let j = 0; j < m; j++) { const w0 = K.fine ? ((j + b) % 2 ? 0.04 : -0.04) : 0, w1 = -w0, a = V(j / m, u0, w0), c = V((j + 1) / m, u0, w1), d = V((j + 1) / m, u1, w1), e = V(j / m, u1, w0); M.ink(b % 2 ? 0x6e5b41 : 0x5f4e39, SURF.wood, 0.14); M.quad(a, c, d, e, 0.8, 0.8, 1, 1); M.quad(c, a, e, d, 0.8, 0.8, 1, 1); } }
      if (K.zone) K.zone.wall(p[0], p[1], q[0], q[1], 0.16, Math.min(ya, yb) - 0.4, Math.min(ya, yb) + h);
    }
  }
}
/* dry stone walls along lines of the world, up and down with the land: one finish, always drawn. `open(x, z)` true
   leaves a gap (a road, a gate), and where one is left the wall ends in a taller stone */
export function* dykes(M, zone, lines, open, seed) {
  M.at(0, 0, 0, 0); let n = 0;
  for (const [li, L] of lines.entries()) { yield;
    const P = []; for (let i = 0; i < L.pts.length - 1; i++) { const [ax, az] = L.pts[i], [bx, bz] = L.pts[i + 1], l = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.round(l / 3)); for (let j = 0; j < k; j++) P.push([ax + (bx - ax) * j / k, az + (bz - az) * j / k]); } P.push(L.pts[L.pts.length - 1]);
    const h = L.h || 1.15, w = 0.36, tw = 0.2;
    const S = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, y = H(p[0], p[1]), t = h * (0.86 + 0.24 * roll(seed + li, 1, i)) - (roll(seed + li, 2, i) < 0.07 ? 0.45 : 0); return { p, nx, nz, y, t, v: (s, up) => [p[0] + nx * s, y + up, p[1] + nz * s] }; });
    const shut = (i) => i >= 0 && i < S.length - 1 && !open((S[i].p[0] + S[i + 1].p[0]) / 2, (S[i].p[1] + S[i + 1].p[1]) / 2);
    for (let i = 0; i < S.length - 1; i++) {
      if (!(i & 7)) yield; if (!shut(i)) continue; const A = S[i], B = S[i + 1]; n++;
      M.ink(pick(INK.stone, seed + li, i), SURF.stone, 0.12); M.quad(B.v(w, -0.4), A.v(w, -0.4), A.v(tw, A.t), B.v(tw, B.t), 0.65, 0.65, 1, 1); M.quad(A.v(-w, -0.4), B.v(-w, -0.4), B.v(-tw, B.t), A.v(-tw, A.t), 0.65, 0.65, 1, 1);
      M.ink(roll(seed + li, 3, i) < 0.3 ? 0x6c7058 : INK.quoin, SURF.carved, 0.14); M.quad(B.v(tw, B.t), A.v(tw, A.t), A.v(-tw, A.t), B.v(-tw, B.t));
      for (const [E, e] of [[A, i - 1], [B, i + 1]]) if (!shut(e)) { M.ink(INK.quoin, SURF.carved, 0.1); M.box(E.p[0], E.y + h * 0.5, E.p[1], 0.3, h * 0.5 + 0.3, 0.24, Math.atan2(-(B.p[1] - A.p[1]), B.p[0] - A.p[0]), 0.7, 2); }
      if (zone) { const lo = Math.min(A.y, B.y), y1 = Math.min(A.y + A.t, B.y + B.t); zone.wall(A.p[0], A.p[1], B.p[0], B.p[1], 0.6, lo - 0.6, y1); const cx = (A.p[0] + B.p[0]) / 2, cz = (A.p[1] + B.p[1]) / 2, l = Math.hypot(B.p[0] - A.p[0], B.p[1] - A.p[1]) / 2; zone.floor(cx, cz, l, 0.26, Math.atan2(-(B.p[1] - A.p[1]), B.p[0] - A.p[0]), (lx) => { const t = 0.5 + lx / l / 2; return A.y + A.t + (B.y + B.t - A.y - A.t) * t; }); }
    }
  }
  return n;
}
/* small things: a trough of one stone, a well, a wood pile, a line of washing, a midden, a tether rail, straw hives, a stook, a scarecrow, a rack of nets, a bed of kale */
export const THINGS = {
  trough(K) { const M = K.M; M.ink(INK.stone[0], SURF.stone, 0.1); K.B(-1.1, 1.1, -0.3, 0.55, -0.38, 0.38, 0.75, 3); M.ink(INK.quoin, SURF.carved, 0.06); K.B(-1.1, 1.1, 0.53, 0.57, -0.38, 0.38); M.ink(INK.water, SURF.plain, 0.02); K.B(-0.95, 0.95, 0.56, 0.575, -0.25, 0.25); K.solid(-1.1, 1.1, -0.4, 0.57, -0.38, 0.38); K.floor(-1.1, 1.1, -0.38, 0.38, 0.57); },
  well(K) {
    const M = K.M, n = K.fine ? 14 : 8; M.ink(INK.stone[1], SURF.stone, 0.12); M.drum(0, -0.5, 0, 0.95, 0.88, 1.4, n, false, 0.7); M.ink(INK.quoin, SURF.carved, 0.12); for (let i = 0; i < n; i++) { const a = i / n * 6.28319, b = (i + 1) / n * 6.28319, P = (t, r) => [Math.sin(t) * r, 0.9, Math.cos(t) * r]; K.Q(P(a, 0.92), P(b, 0.92), P(b, 0.6), P(a, 0.6), [0, 1, 0]); } M.ink(0x101418); M.drum(0, 0.7, 0, 0.62, 0.62, 0.02, n, true);
    M.ink(INK.timber, SURF.wood, 0.1); for (const s of [-1, 1]) K.B(s * 0.95 - 0.07, s * 0.95 + 0.07, -0.3, 2.0, -0.07, 0.07, 0.8); M.log(0, 1.7, 0, 0.1, 0.9, 6); if (K.fine) { M.ink(INK.rope); rod(M, [0.1, 1.7, 0.08], [0.1, 1.05, 0.08], 0.02); M.ink(INK.timber2, SURF.wood, 0.1); M.drum(0.1, 0.92, 0.4, 0.14, 0.17, 0.3, 8, false); beam(M, [0.95, 1.7, 0], [1.2, 1.7, 0], 0.05, 0.05); beam(M, [1.18, 1.7, 0], [1.18, 1.35, 0], 0.05, 0.05); }
    M.ink(INK.slate[0], SURF.slab, 0.12); M.roof(0, 2.0, 0, 1.2, 0.75, 0.55, 0, INK.timber); K.circle(0, 0, 0.92, -0.5, 0.9); for (const s of [-1, 1]) K.solid(s * 0.95 - 0.08, s * 0.95 + 0.08, 0, 2, -0.08, 0.08); K.solid(-1.2, 1.2, 1.95, 2.3, -0.5, 0.5); K.floor(-1.2, 1.2, -0.75, 0.75, (x, z) => 2 + 0.55 * (1 - Math.abs(z) / 0.75), true); K.floor(-0.92, 0.92, -0.92, 0.92, 0.9, false, (x, z) => Math.hypot(x, z) < 0.92);
  },
  wood(K, seed) { const M = K.M, rows = K.fine ? 4 : 0; if (!rows) { M.ink(INK.grey, SURF.wood, 0.1); K.B(-1.4, 1.4, -0.3, 1, -0.35, 0.35, 0.75, 2); } for (let i = 0; i < rows; i++) for (let k = 0; k < 9 - (i % 2); k++) { const x = -1.24 + k * 0.31 + (i % 2) * 0.155, y = 0.13 + i * 0.25, r = 0.125 + 0.03 * roll(seed, i, k), l = 0.35 + 0.06 * roll(seed, i + 9, k); M.ink(k % 3 ? INK.grey : INK.timber2, SURF.wood, 0.2); for (const s of [-1, 1]) { const P = (t) => [x + Math.cos(t) * r, y + Math.sin(t) * r, s * l]; for (let t = 1; t < 5; t++) { const a = t * 1.0472, b = a + 1.0472; K.T(P(0), P(a), P(b), [0, 0, s]); } } for (let t = 0; t < 6; t++) { const a = t * 1.0472, b = a + 1.0472; K.Q([x + Math.cos(a) * r, y + Math.sin(a) * r, -l], [x + Math.cos(b) * r, y + Math.sin(b) * r, -l], [x + Math.cos(b) * r, y + Math.sin(b) * r, l], [x + Math.cos(a) * r, y + Math.sin(a) * r, l], [Math.cos(a + 0.5), Math.sin(a + 0.5), 0]); } } K.solid(-1.4, 1.4, -0.3, 1, -0.38, 0.38); K.floor(-1.4, 1.4, -0.38, 0.38, 1); },
  washing(K, seed) { const M = K.M, L = 3.2; M.ink(INK.timber2, SURF.wood, 0.1); for (const s of [-1, 1]) { beam(M, [s * L, K.land(s * L, 0) - 0.3, 0], [s * L, 2.1, 0], 0.09, 0.09); K.circle(s * L, 0, 0.09, -0.5, 2.1); } const y = (x) => 2.02 - 0.22 * (1 - (x / L) ** 2); M.ink(INK.rope); for (let i = 0; i < 6; i++) { const a = -L + i * L / 3, b = a + L / 3; rod(M, [a, y(a), 0], [b, y(b), 0], 0.016); } let x = -L + 0.35, i = 0; while (x < L - 0.7) { const w = 0.45 + 0.75 * roll(seed, 1, i), h = 0.55 + 0.6 * roll(seed, 2, i); M.ink([0xb8b1a1, 0x8b8f92, 0xa0937d, 0x6f7a80, 0x9a6e5c][Math.floor(roll(seed, 3, i) * 5)], SURF.cloth, 0.05); M.cloth([x, y(x), 0], [x + w, y(x + w), 0], [x + w, y(x + w) - h, 0.02], [x, y(x) - h, 0.02], 0.5); x += w + 0.12 + 0.3 * roll(seed, 4, i++); } },
  midden(K, seed) { const M = K.M, n = K.fine ? 11 : 7, r = 1.9, P = (i, q, y) => { const a = i / n * 6.28319, j = 1 + 0.16 * Math.sin(a * 3 + seed); return [Math.sin(a) * q * j, y, Math.cos(a) * q * j]; }; for (let i = 0; i < n; i++) { M.ink(i % 3 ? INK.dung : 0x4d3e28, SURF.thatch, 0.2); const m = (i + 0.5) / n * 6.28319, w = [Math.sin(m), 1, Math.cos(m)]; K.Q(P(i, r, -0.3), P(i + 1, r, -0.3), P(i + 1, r * 0.55, 0.75), P(i, r * 0.55, 0.75), w, 0.7, 0.7, 1, 1); K.T(P(i, r * 0.55, 0.75), P(i + 1, r * 0.55, 0.75), [0, 1, 0], w); } K.floor(-r, r, -r, r, (x, z) => { const d = Math.hypot(x, z); return d < r * 0.55 ? 0.75 + 0.25 * (1 - d / r / 0.55) : 0.75 - 1.05 * (d - r * 0.55) / (r * 0.45); }, false, (x, z) => Math.hypot(x, z) < r * 0.98); if (K.fine) { M.ink(INK.timber2, SURF.wood, 0.1); beam(M, [0.3, 0.7, 0.2], [0.75, 2.05, 0.1], 0.045, 0.045); } },
  rail(K) { const M = K.M; M.ink(INK.grey, SURF.wood, 0.1); for (const x of [-2.4, 0, 2.4]) { const y = K.land(x, 0); K.B(x - 0.08, x + 0.08, y - 0.4, y + 1.12, -0.08, 0.08, 0.8); } beam(M, [-2.6, K.land(-2.4, 0) + 1.02, 0], [2.6, K.land(2.4, 0) + 1.02, 0], 0.1, 0.11); K.solid(-2.6, 2.6, -0.5, 1.05, -0.07, 0.07); },
  skeps(K, seed) { const M = K.M; M.ink(INK.stone[2], SURF.stone, 0.1); K.B(-1.7, 1.7, -0.4, 0.5, -0.32, 0.32, 0.75, 2); K.solid(-1.7, 1.7, -0.4, 0.5, -0.32, 0.32); K.floor(-1.7, 1.7, -0.32, 0.32, 0.5); const s = K.fine ? 9 : 6; for (const x of [-1.15, 0, 1.15]) { M.ink(INK.straw, SURF.thatch, 0.12); let y = 0.5, r = 0.27; for (const [h, q] of [[0.17, 0.28], [0.15, 0.22], [0.1, 0.1]]) { M.drum(x, y, 0, r, q, h, s, q < 0.12, 0.8); y += h; r = q; } M.ink(INK.dark); if (K.fine) K.B(x - 0.05, x + 0.05, 0.5, 0.56, 0.26, 0.285); K.circle(x, 0, 0.27, 0.4, 0.9); } void seed; },
  stook(K, seed) { const M = K.M; for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * 0.42, s = i < 3 ? -1 : 1, b = [x + (roll(seed, 1, i) - 0.5) * 0.15, -0.05, s * 0.46], t = [x * 0.75, 1.0, s * 0.1], n = K.fine ? 6 : 4, R = (c, r, a) => [c[0] + Math.cos(a) * r, c[1], c[2] + Math.sin(a) * r]; for (let k = 0; k < n; k++) { const a = k / n * 6.28319, e = (k + 1) / n * 6.28319, w = [Math.cos((a + e) / 2), 0.2, Math.sin((a + e) / 2)]; M.ink(i % 2 ? INK.straw : 0xa38d52, SURF.thatch, 0.12); K.Q(R(b, 0.24, a), R(b, 0.24, e), R(t, 0.11, e), R(t, 0.11, a), w, 0.6, 0.6, 1, 1); const top = [t[0] + (roll(seed, 2, i) - 0.5) * 0.15, 1.3, t[2] + s * 0.02]; K.Q(R(t, 0.11, a), R(t, 0.11, e), R(top, 0.24, e), R(top, 0.24, a), [w[0], -0.3, w[2]], 0.8, 0.8, 1, 1); K.T(R(top, 0.24, a), R(top, 0.24, e), top, [0, 1, 0]); } } K.solid(-0.62, 0.62, -0.3, 1.15, -0.4, 0.4); K.floor(-0.6, 0.6, -0.3, 0.3, 1.2); },
  scarecrow(K) { const M = K.M; M.ink(INK.timber, SURF.wood, 0.1); beam(M, [0, -0.3, 0], [0.05, 1.95, 0], 0.07, 0.07); beam(M, [-0.75, 1.42, 0], [0.78, 1.5, 0], 0.06, 0.06); M.ink(0x5d5a50, SURF.cloth, 0.08); M.cloth([-0.6, 1.5, 0.05], [0.62, 1.56, 0.05], [0.4, 0.62, 0.1], [-0.38, 0.6, 0.1], 0.35); M.cloth([-0.6, 1.5, -0.05], [0.62, 1.56, -0.05], [0.4, 0.66, -0.1], [-0.38, 0.64, -0.1], 0.35); M.ink(INK.straw, SURF.thatch, 0.1); M.box(0.05, 1.82, 0, 0.13, 0.15, 0.13, 0.3); M.ink(0x3a332c); M.box(0.05, 1.95, 0, 0.24, 0.02, 0.24, 0.3); M.drum(0.05, 1.96, 0, 0.14, 0.08, 0.17, 7); K.circle(0, 0, 0.12, -0.3, 1.9); },
  nets(K) { const M = K.M; M.ink(INK.timber2, SURF.wood, 0.1); for (const x of [-1.8, 1.8]) { const y = K.land(x, 0); beam(M, [x, y - 0.3, -0.5], [x, 1.85, 0], 0.08, 0.08); beam(M, [x, y - 0.3, 0.5], [x, 1.85, 0], 0.08, 0.08); K.circle(x, 0, 0.3, -0.4, 1.6); } beam(M, [-2, 1.85, 0], [2, 1.85, 0], 0.07, 0.07); if (K.fine) { M.ink(0x5b4f3a, SURF.plain, 0.1); for (let i = 0; i < 13; i++) { const x = -1.7 + i * 0.283, s = i % 2 ? 1 : -1; rod(M, [x, 1.87, 0], [x + 0.14, 0.75 + 0.2 * Math.sin(i), s * 0.16], 0.014); rod(M, [x, 1.87, 0], [x - 0.16, 0.8, s * 0.14], 0.014); } for (const y of [1.55, 1.25, 0.98]) rod(M, [-1.75, y, 0.06], [1.75, y - 0.06, 0.06], 0.013); } else { M.ink(0x5b4f3a); for (const s of [-1, 1]) K.Q([-1.7, 1.8, 0], [1.7, 1.8, 0], [1.6, 0.9, s * 0.1], [-1.6, 0.9, s * 0.1], [0, 0, s]); } },
  kale(K, seed, w = 3.2, d = 2.4) { const M = K.M; if (!K.fine) return; for (let i = 0; i < 5; i++) for (let k = 0; k < 8; k++) { if (roll(seed, i, k) < 0.14) continue; const x = -w + 2 * w * (k + 0.5) / 8 + 0.12 * roll(seed, 5, i * 9 + k), z = -d + 2 * d * (i + 0.5) / 5, y = K.land(x, z) - 0.02, h = 0.24 + 0.16 * roll(seed, 6, i * 9 + k); M.ink(pick(INK.kale, seed, i * 9 + k), SURF.plain, 0.18); for (let q = 0; q < 4; q++) { const a = q * 1.57 + k, c = Math.cos(a), s = Math.sin(a), A = [x, y, z], B = [x + c * 0.24 - s * 0.12, y + h, z + s * 0.24 + c * 0.12], C = [x + c * 0.24 + s * 0.12, y + h, z + s * 0.24 - c * 0.12]; M.tri(A, B, C); M.tri(C, B, A); } } },
  churns(K, seed) { const M = K.M; for (let i = 0; i < 3; i++) { const x = -0.6 + i * 0.6, z = 0.15 * (i % 2), y = K.land(x, z); M.ink(i === 1 ? INK.grey : INK.timber2, SURF.wood, 0.1); const s = K.fine ? 10 : 6; M.drum(x, y - 0.1, z, 0.22, 0.26, 0.42, s, false).drum(x, y + 0.32, z, 0.26, 0.21, 0.36, s, true); M.ink(INK.iron); if (K.fine) for (const q of [0.1, 0.5]) M.drum(x, y + q, z, 0.262, 0.262, 0.04, s, false); K.circle(x, z, 0.25, y - 0.2, y + 0.68); } K.floor(-0.85, 0.85, -0.1, 0.3, 0.68); void seed; },
};

/* ---------------- the windows by night ----------------
   One mesh of every window of the farms, each lit from dusk until the hour its house goes to bed (`bed`), and one house in
   five up again before dawn. A pane is small, and half a kilometre off is less than a point of the screen: it is drawn
   larger the farther the eye is, dimmer by the same, so that from the city's wall a hamlet is a few lights */
export function windowLights(list) {
  const pos = [], cor = [], nrm = [], how = [], idx = [];
  list.forEach((l, i) => { for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(l.x, l.y, l.z); cor.push(u * l.w / 2, v * l.h / 2); nrm.push(l.nx, l.nz); how.push(l.bed, roll(i, 5, 3)); } const a = i * 4; idx.push(a, a + 1, a + 2, a, a + 2, a + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aCor', new THREE.Float32BufferAttribute(cor, 2)); g.setAttribute('aNrm', new THREE.Float32BufferAttribute(nrm, 2)); g.setAttribute('aHow', new THREE.Float32BufferAttribute(how, 2)); g.setIndex(idx);
  const uHour = { value: 12 }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, uHour }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`${HEAD}
      attribute vec2 aCor, aNrm, aHow; uniform float uHour, uNight; varying float vOn; varying vec2 vC; varying vec3 vW;
      void main() { vec3 P = position, n = vec3(aNrm.x, 0.0, aNrm.y), e = cameraPosition - P; float d = length(e), k = clamp(d * 0.0042, 1.0, 4.5);
        float late = 1.0 - smoothstep(aHow.x - 0.05, aHow.x + 0.02, uHour); if (uHour < 12.0) late = aHow.y < 0.2 ? step(4.6, uHour) : 0.0;
        vOn = late * smoothstep(0.12, 0.5, uNight) * smoothstep(-0.02, 0.15, dot(e / d, n)) / pow(k, 0.8); vC = sign(aCor);
        P += (vec3(aNrm.y, 0.0, -aNrm.x) * aCor.x + vec3(0.0, aCor.y, 0.0)) * k + e / d * d * 0.004; vW = P; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0); if (vOn < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: /* glsl */`${HEAD}
      ${FOG}
      varying float vOn; varying vec2 vC; varying vec3 vW;
      void main() { vec2 q = abs(vC); float bar = distance(cameraPosition, vW) < 60.0 ? step(0.07, q.x) * step(0.07, q.y) : 1.0; vec3 c = vec3(1.0, 0.52, 0.18) * (1.15 - 0.45 * dot(vC, vC) * 0.5) * vOn * bar; vec3 seen = applyFog(vec3(1.0), vW) - applyFog(vec3(0.0), vW); gl_FragColor = vec4(c * seen, 1.0); }` }));
  m.name = 'farms:lights'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 3; m.onBeforeRender = () => { uHour.value = G.sky ? G.sky.hour : 12; }; return m;
}
